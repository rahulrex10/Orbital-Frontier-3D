import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {M09_ASSET_SHA256} from '../src/m09AssetHashes.js';
import {M09_SOURCE_EVIDENCE,loadM09ObservatoryBundle,tryLoadM09ObservatoryBundle,useM09Observatory,createM09ObservatoryWorld,createM09GroundFlow,clipM09Camera,verifyM09Asset} from '../src/m09Observatory.js';
import {groundBox,resolveM02XZ,needsM02Recovery} from '../src/m02Canyon.js';import {jetStep} from '../src/hover.js';
const loader=new GLTFLoader(),asset=async n=>fs.readFile(new URL('../../web/'+n,import.meta.url));
const prepared=await loadM09ObservatoryBundle({fetchAsset:asset,loader,timeoutMs:1000});
const add=prepared.addendum,evidence=M09_SOURCE_EVIDENCE,v=a=>new T.Vector3(...a),hero=(a,grounded=true)=>({pos:v(a),grounded});
const options={addendum:add,sourceEvidence:evidence,runId:'test-run'};
const input=(...x)=>({pressed:new Set(x)});
test('source gate: only M09 optional final reach after real prior source evidence, no synthetic flight completion',()=>{
 const q='?m09Observatory=1';assert.equal(useM09Observatory(q,8,2,'reach',prepared,evidence),true);
 for(const [f,mi,pi,t,e] of [['',8,2,'reach',evidence],[q,7,2,'reach',evidence],[q,8,1,'crossing',evidence],[q,8,2,'reach',[]],[q,8,2,'reach',[evidence[1],evidence[0]]]])assert.equal(useM09Observatory(f,mi,pi,t,prepared,e),false);
 assert.throws(()=>createM09GroundFlow({...options,sourceEvidence:[]}),/evidence/);
 const f=createM09GroundFlow(options);assert.deepEqual(f.story.sourceCompleted,evidence);assert.equal(f.story.land.mode,'assist');assert.equal(f.reward,0);
 const events=f.drainEvents();assert.equal(events.length,1);assert.equal(events[0].key,'ground-arrival');assert.equal(events[0].actualFlightTouchdown,false);
});
test('real SHA-pinned raw and batched visual assets; original pad module, named route/map/armillary and collision transforms verified',()=>{
 assert.equal(prepared.verifiedProxies,42);assert.equal(prepared.stats.totalTriangles,12736+720);
 assert.equal(prepared.stats.rawPrimitives,443);assert.equal(prepared.stats.batchedPrimitives,56);
 assert.equal(prepared.anchorNodes.route.length,7);assert.equal(prepared.anchorNodes.pad,'M09_V002_LandingPad');
 assert.equal(prepared.anchorNodes.map,'P_LumenStarMap_014');assert.equal(prepared.anchorNodes.armillary,'P_LumenArmillary_013');
 assert.equal(prepared.actorIdle.name,'Idle');assert.ok(prepared.actor);
 console.log('Actual M09 scene',prepared.stats.totalTriangles,prepared.stats.rawPrimitives,'→',prepared.stats.batchedPrimitives,'plus addon',prepared.stats.addonPrimitives,'=',prepared.stats.totalRenderPrimitives,'primitives; colliders',prepared.verifiedProxies,'original astronaut rig present',!!prepared.actor);
});
test('hash check and bounded timeouts fall back on missing/corrupt core, optional Astronomer missing still permits route',async()=>{
 for(const n of Object.keys(M09_ASSET_SHA256))assert.equal((await verifyM09Asset(n,await asset(n))).byteLength,M09_ASSET_SHA256[n].bytes);
 let called=0;const fake={async parseAsync(){called++;throw Error('should not parse')}};
 const bad=await tryLoadM09ObservatoryBundle({fetchAsset:async n=>{const b=await asset(n);if(n==='m09_arrival_visual_v002.glb')b[50]^=1;return b;},loader:fake},()=>{});
 assert.equal(bad,null);assert.equal(called,0);
 let t=Date.now(),aborted=false;
 const missing=await tryLoadM09ObservatoryBundle({fetchAsset:(n,s)=>{s.addEventListener('abort',()=>aborted=true);return new Promise(()=>{});},loader:fake,timeoutMs:30},()=>{});
 assert.equal(missing,null);assert.ok(Date.now()-t<500);assert.ok(aborted);assert.equal(called,0);
 const noActor=await loadM09ObservatoryBundle({fetchAsset:async n=>{if(n==='AlienAstronomer_base_v001.glb')throw Error('optional model missing');return asset(n);},loader,timeoutMs:1000});
 assert.equal(noActor.actor,null);assert.equal(noActor.verifiedProxies,42);
});
function visit(f){ // use actual source-named ground waypoints, no fake prior flight
 for(const p of add.route_points_gltf.slice(3))f.tick(.016,hero(p));
 assert.equal(f.story.route,6);assert.equal(f.story.discovered.observatory,true);
}
test('existing standalone source-bridge story state: grounded map + contact, translated lines optional, source reach pending',()=>{
 const f=createM09GroundFlow(options);f.drainEvents();visit(f);const map=hero(add.map_interaction_stand_gltf),astr=hero(add.astronomer_stand_gltf);
 assert.ok(f.prompt(map).includes('STAR MAP'));assert.equal(f.interact(hero(add.map_interaction_stand_gltf,false)),false);
 const ed=input('melee','confirm','dash');assert.ok(f.input(ed,map));assert.deepEqual([...ed.pressed],['dash']);assert.equal(f.interact(map),false);
 assert.ok(f.prompt(astr).includes('ASTRONOMER'));assert.ok(f.interact(astr));assert.equal(f.story.stage,'contact');
 assert.equal(f.allowStockReach(v(add.map_interaction_stand_gltf),true),false);
 assert.equal(f.allowStockReach(v(add.legacy_reach_mapped_safe_target_gltf),false),false);
 assert.equal(f.allowStockReach(v(add.legacy_reach_mapped_safe_target_gltf),true),true);
 assert.equal(f.story.stage,'source-reach');assert.deepEqual(f.story.sourceCompleted,evidence);
 assert.equal(f.reward,0);const events=f.drainEvents();assert.ok(events.some(e=>e.key==='story-discover-starMap'));assert.ok(events.some(e=>e.key==='story-astronomer-contact'));assert.ok(events.some(e=>e.key==='story-observatory-departure'));
 assert.ok(events.every(e=>e.currencyDelta===0));assert.equal(f.allowStockReach(v(add.legacy_reach_mapped_safe_target_gltf),true),true);assert.deepEqual(f.drainEvents(),[]);
});
test('optional discoveries can be bypassed by physical old reach, even missing all interaction hooks',()=>{
 const scene=new T.Scene(),w=createM09ObservatoryWorld(scene,prepared,{}, {sourceEvidence:evidence,runId:'bypass',astronomerFactory:()=>null});
 assert.equal(w.isM02Canyon,false);assert.equal(w.isM09Observatory,true);assert.equal(w.astronomerPresent,false);
 const skip=input('lock','dash');assert.equal(w.applyM09Input(skip,hero(add.arrival_spawn_gltf)),true);assert.deepEqual([...skip.pressed],['dash']);assert.deepEqual(w.target,add.legacy_reach_mapped_safe_target_gltf);
 assert.equal(w.reachedObjective(v(add.legacy_reach_mapped_safe_target_gltf),true),true);assert.equal(w.reachedObjective(v(add.legacy_reach_mapped_safe_target_gltf),true),true);
 assert.equal(w.storyFlow.story.discovered.astronomer,false);assert.deepEqual(w.storyFlow.story.sourceCompleted,evidence);assert.equal(w.drainM09Events().filter(e=>e.key==='optional-bypass').length,1);w.dispose();assert.equal(scene.children.length,0);
});
test('checkpoint and pause/recovery preserve event IDs and supported anchor, invalid optional snapshot never blocks exit',()=>{
 let f=createM09GroundFlow(options);f.drainEvents();
 f.setPaused(true);f.tick(5,hero(add.route_points_gltf[4]));assert.equal(f.story.route,0);f.setPaused(false);
 for(const p of add.route_points_gltf.slice(3,7))f.tick(.016,hero(p));
 const anchor=f.recover();assert.ok(groundBox(prepared.geometry,anchor[0],anchor[2],anchor[1]));let resumed=createM09GroundFlow({...options,checkpoint:f.snapshot()});
 assert.deepEqual(resumed.drainEvents(),[]);assert.equal(resumed.story.route,f.story.route);
 let bad=createM09GroundFlow({...options,checkpoint:{runId:'test-run',story:'invalid',anchor:[0,99,99],seen:[],lateMap:false,bypassed:false}});assert.ok(bad.warning);assert.ok(bad.allowStockReach(v(add.legacy_reach_mapped_safe_target_gltf),true));
});
test('camera fallback clips actual tall armillary, preserves clear ray, reports unsafe pivot',()=>{
 const b=prepared.cameraBoxes[0];assert.ok(b.top>9);
 const result=clipM09Camera(v([2.7,5.6,-10]),v([-2.7,5.6,-10]),[b]);assert.equal(result.safe,true);assert.equal(result.clipped,true);assert.ok(result.position.x>b.maxX);
 const clear=clipM09Camera(v([2.7,5.6,-10]),v([2.7,6,-6]),[b]);assert.equal(clear.safe,true);assert.equal(clear.clipped,false);
 assert.equal(clipM09Camera(v([0,5.6,-10]),v([2.7,6,-6]),[b]).safe,false);
});
test('actual optional astronaut rig clone when available; original independent source, missing source harmless',()=>{
 const scene=new T.Scene(),w=createM09ObservatoryWorld(scene,prepared,{}, {sourceEvidence:evidence,runId:'realactor'});
 assert.equal(w.astronomerPresent,true);const actor=w.group.getObjectByName('M09_Astronomer_Optional');assert.ok(actor.position.distanceTo(v(add.astronomer_position_gltf))<1e-8);assert.notEqual(actor,prepared.actor);
 w.updateM09(.1,hero(add.arrival_spawn_gltf));w.dispose();assert.equal(scene.children.length,0);
 const source=new T.Group(),parent=new T.Group();parent.add(source);source.position.set(4,5,6);
 const w2=createM09ObservatoryWorld(scene,prepared,{}, {sourceEvidence:evidence,astronomerFactory:()=>source});assert.equal(source.parent,parent);assert.deepEqual(source.position.toArray(),[4,5,6]);w2.dispose();
 assert.throws(()=>createM09ObservatoryWorld(scene,prepared,{}, {sourceEvidence:[]}),/source phase/);assert.equal(scene.children.length,0);
});
function walk(pts,fps,speed=4){
 const w=prepared.geometry,p={pos:v(pts[0]),vel:v([0,0,0]),flight:false,takeoff:0,grounded:true,energy:120,jetT:0};let stairs=new Set();const h=1/120;
 for(const target of pts.slice(1)){
  let done=false;for(let frame=0;frame<fps*20&&!done;frame++)for(let i=0;i<120/fps;i++){
   let dx=target[0]-p.pos.x,dz=target[2]-p.pos.z,d=Math.hypot(dx,dz);
   if(d<.03&&p.grounded){done=true;break;}
   const q=Math.min(speed,d/h);p.vel.x=d>1e-9?dx/d*q:0;p.vel.z=d>1e-9?dz/d*q:0;jetStep(p,0,h);p.pos.addScaledVector(p.vel,h);resolveM02XZ(w,p.pos,.45,p.pos.y);
   const f=groundBox(w,p.pos.x,p.pos.z,p.pos.y),gh=f?.top??-30;if(p.pos.y<=gh&&p.vel.y<=.5){p.pos.y=gh;p.vel.y=0;p.grounded=true;if(/^COL_M09_Stair_[0-7]$/.test(f?.name??''))stairs.add(f.name);}else if(p.pos.y>gh+.03)p.grounded=false;
   assert.equal(needsM02Recovery(w,p.pos),false);
  }assert.ok(done,'blocked '+target+' pos '+JSON.stringify(p.pos));
 }return{p,stairs};
}
test('actual controller vertical steps from authored pad to disk, all eight stairs, mapped exit and optional interaction stands both frame rates',()=>{
 for(const fps of [30,60]){
  const a=walk(add.route_points_gltf,fps);assert.equal(a.stairs.size,8);assert.ok(a.p.pos.distanceTo(v(add.route_points_gltf.at(-1)))<.08);
  assert.ok(walk(add.exit_waypoints_gltf,fps).p.pos.distanceTo(v(add.legacy_reach_mapped_safe_target_gltf))<.1);
  assert.ok(walk([add.route_points_gltf.at(-1),add.map_interaction_stand_gltf],fps).p.pos.distanceTo(v(add.map_interaction_stand_gltf))<.1);
  assert.ok(walk([add.route_points_gltf.at(-1),add.astronomer_stand_gltf],fps).p.pos.distanceTo(v(add.astronomer_stand_gltf))<.1);
 }
});
test('actual optional actor disable leaves tested ground and authoritative original mapped reach, no stale group',()=>{
 const scene=new T.Scene(),w=createM09ObservatoryWorld(scene,prepared,null,{sourceEvidence:evidence,runId:'fault'});
 assert.equal(w.m09OptionalActive,true);w.disableM09();w.disableM09();assert.equal(w.m09OptionalActive,false);
 assert.deepEqual(w.target,prepared.geometry.upper);assert.equal(w.reachedObjective(v(prepared.geometry.upper),true),true);
 assert.equal(w.group.getObjectByName('M09_Astronomer_Optional'),undefined);w.dispose();assert.equal(scene.children.length,0);
});
test('forced optional story exit exception cannot strand actual GLB grounded source reach',()=>{
 const scene=new T.Scene(),w=createM09ObservatoryWorld(scene,prepared,null,{sourceEvidence:evidence,runId:'forced-exit-fault'});let calls=0;
 w.storyFlow.allowStockReach=()=>{calls++;throw Error('forced optional story exit fault');};
 assert.equal(w.reachedObjective(v(prepared.geometry.spawn),true),false);assert.equal(calls,0);
 assert.equal(w.reachedObjective(v(w.legacyTarget),true),true);assert.equal(calls,1);assert.equal(w.m09OptionalActive,false);assert.deepEqual(w.target,w.legacyTarget);
 assert.equal(w.reachedObjective(v(w.legacyTarget),true),true);assert.equal(calls,1);w.dispose();
});
