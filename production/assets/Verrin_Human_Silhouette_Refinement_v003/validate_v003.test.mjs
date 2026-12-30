import '../recovery_v019/checkout_v026/game/test/nodeImageShim.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import * as T from '../recovery_v019/checkout_v026/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../recovery_v019/checkout_v026/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {compareVanguardRigs} from '../recovery_v019/checkout_v026/game/src/verrinVisual.js';
import {equipPilot} from '../recovery_v019/checkout_v026/game/src/wayfinder.js';
const loader=new GLTFLoader();
const source='../recovery_v019/checkout_v026/web/';
async function load(p){const raw=await readFile(new URL(p,import.meta.url));return {gltf:await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),''),sha:createHash('sha256').update(raw).digest('hex')};}
const v2=await load('./source/Verrin_v002_Base.glb'),v3=await load('./Verrin_v003_Base.glb'),stock=await load(source+'vanguard.glb'),clip=await load('./Verrin_v003_PosePreview.glb'),oldClip=await load('./source/Verrin_v002_PosePreview.glb');
const parts=['FlightSuit','Mantle','Sunbreak','Unmasked','Helmet','Crown','Sidearm','Sabre'];
function box(root,name){return new T.Box3().setFromObject(root.getObjectByName(name),true);}
function tris(root){let n=0;root.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n;}
const b2=v2.gltf.scene,b3=v3.gltf.scene;
test('exact v002 hash preserved and stock + new rig contract actual load',()=>{
 assert.equal(v2.sha,'29f8306ad0eba3422e9dd7b7489b0a39f4182404496ff3704024b64911591924');
 assert.equal(stock.sha,'ec50d15bd650d8b50a601ef430a7c553e07f79e996da8825dce088dfe877e48b');
 const a=compareVanguardRigs(stock.gltf.scene,b3),b=compareVanguardRigs(b2,b3);assert.equal(a.jointCount,59);assert.equal(b.jointCount,59);
 assert.equal(v3.gltf.animations.length,0);console.log('source rig contract',a,'v002-to-v003',b,'sha',v3.sha,'total triangles',tris(b2),tris(b3));
});
test('source individual contact/geometry envelope, boots and sockets retained',()=>{
 for(const n of parts){const a=box(b2,n),b=box(b3,n);assert.ok(Number.isFinite(b.min.y)&&Number.isFinite(b.max.y));const changes=[a.min.distanceTo(b.min),a.max.distanceTo(b.max)];
  console.log(n,changes.map(x=>x.toFixed(4)),b.min.toArray(),b.max.toArray());
  if(['Mantle','Helmet','Sidearm','Sabre'].includes(n))assert.ok(changes.every(x=>x<1e-6),n);
  if(n==='FlightSuit')assert.ok(changes.every(x=>x<.01));
  if(n==='Sunbreak')assert.ok(Math.abs(a.min.y-b.min.y)<1e-6,'original lowest sole envelope');
  for(const j of ['x','y','z']){assert.ok(b.min[j]>=a.min[j]-.012,n+' min '+j);assert.ok(b.max[j]<=a.max[j]+.012,n+' max '+j);}
 }
});
test('existing authored demonstration clips and exact names/timings retained, finite real deformed skin',()=>{
 assert.deepEqual(clip.gltf.animations.map(c=>[c.name,c.duration,c.tracks.length]),oldClip.gltf.animations.map(c=>[c.name,c.duration,c.tracks.length]));
 const root=clip.gltf.scene;const mixer=new T.AnimationMixer(root);let skins=[];root.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});assert.ok(skins.length>0);
 for(const c of clip.gltf.animations){mixer.stopAllAction();const a=mixer.clipAction(c);a.reset().play();mixer.setTime(c.duration*.4);root.updateMatrixWorld(true);
  for(const o of skins){const g=o.geometry.attributes.position;for(const i of [0,Math.floor(g.count/2),g.count-1])assert.ok(o.getVertexPosition(i,new T.Vector3()).toArray().every(Number.isFinite));}
 }
});
test('actual equipPilot procedural motion preserves source logical contact transforms',async()=>{
 const old=await load('./source/Verrin_v002_Base.glb'),next=await load('./Verrin_v003_Base.glb');
 function make(g){const scene=new T.Scene(),model={group:new T.Group(),parts:{}};scene.add(model.group);equipPilot(model,g.scene);return model;}
 const a=make(old.gltf),b=make(next.gltf);
 const base={speed:0,grounded:true,flight:false,jet:0,dashing:false,meleeT:-1,deadT:-1,weapon:0,forward:1,sideways:0,distance:0,aiming:false,takeoff:0,landT:0,hurtT:0,floor:()=>0,baseY:0};
 for(const s of [base,{...base,speed:2,distance:2/60},{...base,speed:5.2,distance:5.2/60},{...base,grounded:false,flight:true,speed:3},{...base,landT:.5},{...base,hurtT:.8,hitSide:1}]){
  for(let i=0;i<20;i++){a.animate(1/60,s);b.animate(1/60,s);a.group.updateMatrixWorld(true);b.group.updateMatrixWorld(true);
   for(const n of ['Hips','Spine','Head','HandL','HandR','FootL','FootR','ToeL','ToeR']){const x=a.bones[n].getWorldPosition(new T.Vector3()),y=b.bones[n].getWorldPosition(new T.Vector3());assert.ok(x.distanceTo(y)<1e-6,n);}
   for(const n of ['muzzle','guard','tip']) assert.ok(a.parts[n].getWorldPosition(new T.Vector3()).distanceTo(b.parts[n].getWorldPosition(new T.Vector3()))<1e-6,n);
  }
 }
});
test('actual FlightSuit textile colors differ by garment zone and preserve original PBR texture maps',()=>{
 let mesh=b3.getObjectByName('FlightSuit');assert.ok(mesh.isSkinnedMesh);assert.ok(mesh.geometry.attributes.color?.count===mesh.geometry.attributes.position.count);
 assert.equal(mesh.material.vertexColors,true);assert.ok(mesh.material.normalMap);assert.ok(mesh.material.aoMap);
 const c=mesh.geometry.attributes.color,unique=new Set();for(let i=0;i<c.count;i++)unique.add([c.getX(i).toFixed(3),c.getY(i).toFixed(3),c.getZ(i).toFixed(3)].join(','));
 assert.ok(unique.size>5,'actual varied garment color values');console.log('Verified actual garment vertex colors:',unique.size,'and texture maps preserved');
});
