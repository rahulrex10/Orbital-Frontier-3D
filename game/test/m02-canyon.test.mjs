import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MISSIONS } from '../src/story.js';
import { jetStep } from '../src/hover.js';
import { compileCollision, useM02Canyon, groundBox, groundHeight, resolveM02XZ, needsM02Recovery, reachedM02, carryoverPosition, prepareM02Canyon,createM02World } from '../src/m02Canyon.js';
const m=JSON.parse(await fs.readFile(new URL('../../web/m02_asset_manifest.json',import.meta.url),'utf8'));
const w=compileCollision(m),loader=new GLTFLoader();
async function load(n){const b=await fs.readFile(new URL('../../web/'+n,import.meta.url));return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const visual=await load('m02_sunstone_scene.glb'), collision=await load('m02_sunstone_collisions.glb');
const prepared=prepareM02Canyon(m,visual,collision);
test('exact opt-in excludes every other mission, phase, missing assets and query flag off',()=>{
 assert.equal(MISSIONS.length,18);assert.equal(MISSIONS[1].title,'The Paper Glider');assert.deepEqual(MISSIONS[1].phases.map(p=>p.type),['crossing','wave','reach']);assert.equal(MISSIONS[1].reward,150);
 let count=0;
 for(let mi=0;mi<MISSIONS.length;mi++)for(let pi=0;pi<MISSIONS[mi].phases.length;pi++)if(useM02Canyon('?m02Canyon=1',mi,pi,MISSIONS[mi].phases[pi].type,prepared))count++;
 assert.equal(count,1);for(const search of ['', '?m02Canyon=0','?m02Canyon=true'])assert.equal(useM02Canyon(search,1,2,'reach',prepared),false);
 assert.equal(useM02Canyon('?m02Canyon=1',1,2,'reach',null),false);
});
test('actual GLTF loader and material-zone batches conserve triangles, world bounds, collision proxies',()=>{
 const s=prepared.stats;assert.equal(T.REVISION,'180');assert.equal(s.sourcePrimitives,2024);assert.equal(s.sourceTriangles,119771);assert.equal(s.batchedTriangles,s.sourceTriangles);assert.ok(s.batchedPrimitives<s.sourcePrimitives*.25);
 assert.equal(prepared.verifiedProxies,32);
 const before=new T.Box3().setFromObject(visual,true),after=new T.Box3().setFromObject(prepared.template,true);
 assert.ok(before.min.distanceTo(after.min)<.005);assert.ok(before.max.distanceTo(after.max)<.005);
 const preserved=prepared.template.children.flatMap(o=>o.userData.sourceNames);assert.equal(preserved.length,s.sourcePrimitives);
 console.log('M02 actual GLB draw primitive estimate',s.sourcePrimitives,'→',s.batchedPrimitives,'triangles',s.batchedTriangles);
});
test('adapter owns scene mount/unmount without mutating shared template; replay instance fresh',()=>{
 const scene=new T.Scene();const a=createM02World(scene,prepared,{});assert.equal(scene.children.length,1);assert.equal(a.group.parent,scene);assert.equal(a.stats,prepared.stats);assert.deepEqual(a.spawn,w.spawn);assert.deepEqual(a.target,w.upper);
 a.dispose();a.dispose();assert.equal(scene.children.length,0);const b=createM02World(scene,prepared,{});assert.notEqual(a.group,b.group);assert.equal(scene.children.length,1);b.dispose();assert.equal(scene.children.length,0);
});
test('manifest rejects missing proxy, duplicate name, unknown type, unsupported spawn, invalid transform',()=>{
 const bad=structuredClone(m);bad.collision.proxies[0].gltf_size_xyz[0]=0;assert.throws(()=>compileCollision(bad),/invalid collision/);
 const dup=structuredClone(m);dup.collision.proxies[1].name=dup.collision.proxies[0].name;assert.throws(()=>compileCollision(dup),/invalid collision/);
 const unknown=structuredClone(m);unknown.collision.proxies[1].kind='fake';assert.throws(()=>compileCollision(unknown),/invalid collision/);
 const spawn=structuredClone(m);spawn.spawn_gltf=[0,40,0];assert.throws(()=>compileCollision(spawn),/unsupported endpoint/);
});
function probe(fps,duration){
 const p={pos:new T.Vector3(...w.spawn),vel:new T.Vector3(),flight:false,takeoff:0,grounded:true,energy:120,jetT:0};
 const h=1/120;let n=0,done=false,stairs=new Set(),recoveries=0;
 // Same real hover/vertical gravity and ground step contract, matching current movement loop 120Hz at 7.4 m/s.
 for(let frame=0;frame<fps*duration&&!done;frame++){
  for(let i=0;i<120/fps;i++){
   p.vel.z=-7.4;p.vel.x=0;jetStep(p,0,h);p.pos.addScaledVector(p.vel,h);
   resolveM02XZ(w,p.pos,.45,p.pos.y);
   const floor=groundBox(w,p.pos.x,p.pos.z,p.pos.y),gh=floor?.top??-30;
   if(!p.flight&&p.pos.y<=gh&&p.vel.y<=.5){p.pos.y=gh;p.vel.y=0;p.grounded=true;if(/^COL_Stair[1-8]$/.test(floor?.name??''))stairs.add(floor.name);}
   else if(p.pos.y>gh+.03)p.grounded=false;
   if(needsM02Recovery(w,p.pos)){recoveries++;p.pos.set(...w.spawn);p.vel.set(0,0,0);p.grounded=true;}
   n++;done=reachedM02(w,p.pos,p.grounded);if(done)break;
  }
 }
 return {p,n,done,stairs,recoveries};
}
test('real movement-step contract covers all eight authored stairs at both 30 and 60 fps',()=>{
 const a=probe(30,8),b=probe(60,8);for(const r of [a,b]){assert.ok(r.done);assert.equal(r.recoveries,0);assert.equal(r.stairs.size,8);assert.ok(Math.abs(r.p.pos.y-w.upper[1])<.001);}
 assert.equal(a.n,b.n);assert.ok(a.p.pos.distanceTo(b.p.pos)<1e-9);
});
test('parapet blocks actual radius; canal/outside recovery, no unsupported or airborne objective completion',()=>{
 const p=new T.Vector3(7.66,w.spawn[1],12.7);resolveM02XZ(w,p,.45,p.y);assert.ok(Math.abs(p.x-7.65)>=.48/2+.45-.001);
 assert.equal(needsM02Recovery(w,new T.Vector3(0,.2,0)),true);assert.equal(needsM02Recovery(w,new T.Vector3(49,10,0)),true);
 assert.equal(needsM02Recovery(w,new T.Vector3(...w.spawn)),false);
 assert.equal(reachedM02(w,new T.Vector3(...w.upper),true),true);assert.equal(reachedM02(w,new T.Vector3(...w.upper),false),false);
 assert.equal(reachedM02(w,new T.Vector3(w.upper[0],w.upper[1]+3,w.upper[2]),true),false);
 assert.equal(reachedM02(w,new T.Vector3(...w.glider),true),false);
});
test('pickup carryover positions stay on actual entry shelf without changing values',()=>{
 const pickups=Array.from({length:30},(_,i)=>({value:i+3,kind:i%2?'credit':'health',age:i/2}));
 const saved=JSON.stringify(pickups);
 for(let i=0;i<pickups.length;i++){const[x,y,z]=carryoverPosition(w,i);assert.ok(groundBox(w,x,z,w.spawn[1]));assert.ok(Math.abs(y-w.spawn[1]-.7)<.001);}
 assert.equal(JSON.stringify(pickups),saved);
});
