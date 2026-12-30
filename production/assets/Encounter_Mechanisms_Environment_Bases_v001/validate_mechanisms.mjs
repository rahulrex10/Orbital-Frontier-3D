import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const base=new URL('./',import.meta.url);
async function load(n){let b=await fs.readFile(new URL(n,base));return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
const result={status:'pass',engineRevision:T.REVISION,models:{}};
for(const n of ['Vale_Anomaly','Hollow_Choir_Obstruction','Roadkeeper_Bridge_Obstruction']){
 const m=JSON.parse(await fs.readFile(new URL(n+'_manifest.json',base)));
 const g=await load(m.files.base),c=await load(m.files.collision_reference);assert.equal(g.animations.length,Object.keys(m.pivots).length);
 const mixer=new T.AnimationMixer(g.scene);for(const a of g.animations){assert.ok(Math.abs(a.duration-2)<1e-4);mixer.clipAction(a).play();}
 const meshes=[];g.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
 const cmeshes=[];c.scene.traverse(o=>{if(o.isMesh)cmeshes.push(o)});
 let tris=meshes.reduce((v,o)=>v+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);assert.equal(tris,Object.entries(m.counts).filter(([k])=>!k.startsWith('REF_')).reduce((v,[k,a])=>v+a.triangles,0));
 let ctris=cmeshes.reduce((v,o)=>v+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);assert.equal(ctris,Object.entries(m.counts).filter(([k])=>k.startsWith('REF_')).reduce((v,[k,a])=>v+a.triangles,0));
 function sample(t){mixer.setTime(t);g.scene.updateMatrixWorld(true);const v=new T.Vector3(),res={};for(const k of Object.keys(m.pivots)){const p=g.scene.getObjectByName(k);assert.ok(p);res[k]=p.getWorldPosition(v).clone();assert.ok(res[k].toArray().every(Number.isFinite));}return res;}
 const a=sample(0),b=sample(1),d=sample(2),stats={};for(const k in a){const move=a[k].distanceTo(b[k]),err=a[k].distanceTo(d[k]);assert.ok(move>.02&&err<.0001);assert.ok(Math.abs(move-m.pivots[k].mid_displacement_m)<.001);stats[k]={move,err}}
 const bnd=()=>{const b=new T.Box3().setFromObject(g.scene,true);return [b.min.toArray(),b.max.toArray()]};sample(0);const rest=bnd();sample(1);const mid=bnd();c.scene.updateMatrixWorld(true);const colbox=new T.Box3().setFromObject(c.scene,true);const cb=[colbox.min.toArray(),colbox.max.toArray()];
 let extra={};
 if(n==='Roadkeeper_Bridge_Obstruction'){
  const p=g.scene.getObjectByName('P_DamSluicePanel');assert.ok(p);
  const objBounds=()=>{let box=new T.Box3().setFromObject(p,true);return [box.min.toArray(),box.max.toArray()]};
  sample(0);const closed=objBounds();sample(1);const open=objBounds();const deck=g.scene.getObjectByName('P_RebuiltBridgeDeck');assert.ok(deck);let db=new T.Box3().setFromObject(deck,true);assert.ok(open[0][1]>2.7&&open[0][1]-closed[0][1]>2.79);
  const cp=c.scene.getObjectByName('REF_Roadkeeper_ClosedPanel');assert.ok(cp);const pb=new T.Box3().setFromObject(cp,true);extra={closedPanelBounds:closed,raisedPanelBounds:open,closedReferenceBounds:[pb.min.toArray(),pb.max.toArray()],deckBounds:[db.min.toArray(),db.max.toArray()],centralClearanceY:open[0][1]};
 }
 result.models[n]={triangles:tris,renderablePrimitives:meshes.length,collisionTriangles:ctris,collisionPrimitives:cmeshes.length,clips:g.animations.map(a=>({name:a.name,seconds:a.duration})),stats,restBounds:rest,midBounds:mid,collisionRefBounds:cb,...extra};
}
await fs.writeFile(new URL('mechanisms_three_qa.json',base),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
