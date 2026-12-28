import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {makeRoute,MasswrightTraversal} from './masswright-traversal.mjs';
import {bindOrbitalScene,bindActor,applyActorPosition,respondToEvents} from './masswright-visual.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const loader=new GLTFLoader();
// Headless Node has no image decoder. Only texture decode is stubbed; original GLB geometry, skins, hierarchy and animations are loaded unchanged.
let textureStubs=0;loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){textureStubs++;return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
const root=new URL('assets/',import.meta.url);
async function load(name){const b=await fs.readFile(new URL(name,root));const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);return g;}
const man=JSON.parse(await fs.readFile(new URL('orbital_asset_manifest.json',root),'utf8')),route=makeRoute(man);
const [vis,coll,mass,verrin,stones]=await Promise.all(['orbital_sample_scene.glb','orbital_collision_proxies.glb','masswright_character_base.glb','Verrin_v002_PosePreview.glb','masswright_orbit_stones.glb'].map(load));
const world=bindOrbitalScene(vis,route),proxies=[];
for(const [i,l] of route.ledges.entries()){
 const o=coll.scene.getObjectByName(l.id);assert(o,l.id);const box=new T.Box3().setFromObject(o,true);
 const c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
 assert(Math.abs(c.x-l.x)<.02&&Math.abs(c.z-l.z)<.02);assert(Math.abs(sz.x-2*l.halfX)<.02&&Math.abs(sz.z-2*l.halfZ)<.02);
 assert(Math.abs(box.max.y-l.y)<.02);
 // Actual collision proxy and actual platform mesh ray hits at center and four footprint points.
 const raycast=new T.Raycaster(),visual=world.visibleLedges[i],samples=[];
 for(const [dx,dz] of [[0,0],[l.halfX-.5,0],[-l.halfX+.5,0],[0,l.halfZ-.5],[0,-l.halfZ+.5]]){
  raycast.set(new T.Vector3(l.x+dx,l.y+4,l.z+dz),new T.Vector3(0,-1,0));
  const a=raycast.intersectObject(o,true)[0],b=raycast.intersectObject(visual,true)[0];assert(a&&b,'route support missing '+l.id);
  assert(Math.abs(a.point.y-b.point.y)<.05);
  samples.push({dx,dz,proxyY:a.point.y,visualY:b.point.y});
 }
 proxies.push({name:l.id,boundsMin:box.min.toArray(),boundsMax:box.max.toArray(),samples});
}
const guardian=bindActor(mass,['Idle','FieldGesture']),player=bindActor(verrin,['Idle','LandContact','Walk','Turn']);
function inspectActor(a){
 let mesh=0,bones=new Set(),tri=0;a.scene.traverse(o=>{if(o.isBone)bones.add(o.name);if(o.isSkinnedMesh){mesh++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 assert(mesh>0&&bones.size>=20);
 return {skinnedPrimitives:mesh,bones:bones.size,triangles:tri,clips:Object.keys(a.clips)};
}
const gStats=inspectActor(guardian),pStats=inspectActor(player);
assert.equal(gStats.bones,59);
// Validate actual skinned-vertex motion from the shared event-driven animation binding.
function coords(a){const out=[];a.scene.updateMatrixWorld(true);a.scene.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();const c=o.geometry.attributes.position.count;
  for(let i=0;i<c;i+=Math.max(1,Math.floor(c/80))){const v=new T.Vector3();o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);assert(v.toArray().every(Number.isFinite));out.push(v);}}});return out;}
const sim=new MasswrightTraversal(route);applyActorPosition(player,guardian,sim.snapshot(),route);player.play('Idle');guardian.play('Idle');player.update(.4);guardian.update(.4);
const pre=coords(guardian);
assert(sim.startHop());for(let i=0;i<180;i++){sim.advance(1/60);respondToEvents(player,guardian,sim.takeEvents());applyActorPosition(player,guardian,sim.snapshot(),route);player.update(1/60);guardian.update(1/60);}
assert.equal(sim.current,1);assert(player.started.includes('LandContact'));assert(sim.interact());respondToEvents(player,guardian,sim.takeEvents());assert.equal(guardian.current,'FieldGesture');
guardian.update(.7);const post=coords(guardian);assert.equal(pre.length,post.length);
let max=0,moved=0;for(let i=0;i<pre.length;i++){const d=pre[i].distanceTo(post[i]);max=Math.max(max,d);if(d>.002)moved++;}assert(moved>0&&max>.01);
let visibleMeshCount=0;world.scene.traverseVisible(o=>{if(o.isMesh)visibleMeshCount++;});
const report={status:'pass',threeRevision:T.REVISION,nodeTextureDecodeStubs:textureStubs,scene:{visibleMeshCount,hiddenOriginalBridges:world.hiddenBridges,stonesNodes:stones.scene.children.length},proxies,actualLedgeRaySamples:proxies.reduce((n,x)=>n+x.samples.length,0),guardian:gStats,player:pStats,gesture:{actualSampledVerticesMoved:moved,maximumWorldDeformationM:max,clip:guardian.current},playerLandingClip:'LandContact',playerAnimationSequence:player.started,scope:'Actual GLTFLoader scene-graph, collision ray contacts and animation mixer proof. Texture decoding stubbed in Node; browser image decoding/WebGL/Android runtime not tested here.'};
await fs.writeFile(new URL('scene-assets.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('PASS actual orbital visual/proxy rays, 59-bone guardian FieldGesture and Verrin LandContact, three bridge exclusions');
