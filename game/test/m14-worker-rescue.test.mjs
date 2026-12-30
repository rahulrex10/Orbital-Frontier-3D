import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM14ChapterAssets,createM14VaultWorld} from '../src/m14ChapterWorld.js';import {catwalk,workerRequested,workerGate,loadWorker,mountWorker,START,SAFE,EXIT} from '../src/m14WorkerRescue.js';import {MISSIONS} from '../src/story.js';import {chapterWorldReview} from '../src/chapterWorld.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const asset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),args={loader:new GLTFLoader(),fetchAsset:asset,signal:new AbortController().signal},vault=await loadM14ChapterAssets(args),worker=await loadWorker(args),phase=MISSIONS[13].phases[0],query='?m14WorkerRescue=1',V=a=>new T.Vector3(...a),world=()=>createM14VaultWorld(new T.Scene(),vault,{}),gate=(w,qa=false,token=7)=>workerGate(query,13,0,phase,token,0,qa,false,w);
const command=(d,h,dt=1/60,edge=false,held=false,token=7)=>{d.capture({pressed:new Set(edge?['lock']:[]),keys:new Set(),moveX:0,moveY:0},held);return d.tick(h,token,dt);};
function step(w,h,target,hz,device){const dx=target[0]-h.pos.x,dz=target[1]-h.pos.z,len=Math.hypot(dx,dz);if(len<.008)return;const a={keys:new Set(device==='keyboard'?['KeyW']:[]),_stick:{x:0,y:device==='touch'?-1:0,id:device==='touch'?1:null},gamepad:()=>null,cruise:false};Input.prototype.poll.call(a,1/hz);const c=cameraRelative(Math.atan2(dx,dz),a.moveX,a.moveY),dt=Math.min(1/hz,len/7.4);h.pos.x+=c.x*7.4*dt;h.pos.z+=c.z*7.4*dt;w.resolveXZ(h.pos,.45,h.pos.y);h.pos.y=w.groundHeight(h.pos.x,h.pos.z,h.pos.y);}
function walk(w,h,t,hz,device){for(let i=0;i<hz*20&&Math.hypot(t[0]-h.pos.x,t[1]-h.pos.z)>.025;i++)step(w,h,t,hz,device);assert(Math.hypot(t[0]-h.pos.x,t[1]-h.pos.z)<.09,[t,h.pos.toArray()]);}
test('explicit M14 flag only and exact gate; stock groups and C02 unaffected',()=>{const w=world();assert(gate(w));assert(chapterWorldReview(query,13));assert(!workerRequested(query+'&chapterWorlds=0'));assert(!enabledRuntimeFlag('m14WorkerRescue','?shatteredOrbitPreview=1'));assert(!workerGate(query,13,1,phase,7,0,false,false,w));assert(!workerGate(query,13,0,phase,7,1,true,false,w));assert(!workerGate(query,13,0,{...phase},7,0,false,false,w));assert.equal(MISSIONS[13].phases[1].hp,520);w.dispose();});

const source=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),part=(a,b)=>source.slice(source.indexOf('function '+a),source.indexOf('function '+b));
function nativeHost(w,h,qa){const run={phaseIdx:0,groupIdx:0,finished:false,creditsEarned:0},save={credits:qa?0:100,choices:{}},events=[],context={world:w,hero:h,run,save,qaMissionSelect:qa,missionIdx:13,runToken:7,MISSIONS,previewSearch:query,workerGate,mountWorker,m14WorkerAssets:worker,marker:{position:new T.Vector3(),visible:true},groundHandoffGuard:false,clearDockInput(){},clearRadio(){},setText(){},setObjective(){},radio(){},startStockWave(){events.push('fallback')},startPhase(i){run.phaseIdx=i;events.push(i)},finalEncounter:null,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,bikeTrial:null,moonTrial:null,m09QuietTrial:null,m07DistributionEnabled:()=>false,encounterMission:()=>null,moonEnabled:()=>false,enabledRuntimeFlag:()=>false,missionLab:null,audio:{sfx(){}},banner(){},console:{warn(){}},localStorage:{setItem(){events.push('persist')}},SAVE_KEY:'stock'};
 const f=Function('ctx',`with(ctx){${part('enterM14WorkerRescue','startStockWave')};${part('completePhase','updatePhase')};${part('updatePhase','restartPhase')};${source.split('\n').find(line=>line.startsWith('function persist()'))};return {enterM14WorkerRescue,tickM14WorkerRescue,completePhase,updatePhase,persist}}`)(context);
 return {f,context,run,save,events};}

for(const [hz,device] of [[30,'keyboard'],[60,'touch']])test('actual original worker skin and native catwalk/ramp rescue '+hz+'Hz',()=>{const w=world(),d=mountWorker(gate(w,hz===60),w,worker),h={grounded:true,pos:V([0,4.17,11]),deadT:-1};
 command(d,h,1/hz);command(d,h,1/hz,true);assert.equal(d.status(h).state,'locate');walk(w,h,[0,-4],hz,device);assert(d.status(h).near);command(d,h,1/hz);command(d,h,1/hz,true);assert.equal(d.status(h).state,'guide');command(d,h,1/hz);
 const start=d.status(h).worker;for(let i=0;i<hz;i++)command(d,h,1/hz);assert.deepEqual(d.status(h).worker,start);
 let maxStep=0,last=start,frames=0;
 for(let i=0;i<hz*100&&d.status(h).state==='guide';i++){const p=d.status(h).worker;step(w,h,[0,p[2]-1.05],hz,device);command(d,h,1/hz);const now=d.status(h).worker;maxStep=Math.max(maxStep,V(now).distanceTo(V(last)));last=now;assert(d.status(h).workerGrounded);if(i===hz*2){d.pause();const paused=d.status(h).worker;for(let j=0;j<5;j++)command(d,h,1/hz,true);assert.deepEqual(d.status(h).worker,paused);d.resume();command(d,h,1/hz,true);assert(d.status(h).neutral);command(d,h,1/hz);}frames++;}
 assert.equal(d.status(h).state,'exit');assert(V(d.status(h).worker).distanceTo(V(SAFE))<.001);assert(maxStep<.09&&frames>hz*5);
 walk(w,h,[0,-16.7],hz,device);walk(w,h,[EXIT[0],EXIT[2]],hz,device);assert(Math.abs(h.pos.y-EXIT[1])<.04);command(d,h,1/hz);command(d,h,1/hz,true);assert.equal(d.status(h).state,'confirmPending');assert.equal(command(d,h,1/hz,false,true),null);assert.equal(command(d,h,1/hz,false,false,8),null);const host=nativeHost(w,h,hz===60);host.f.completePhase();assert.equal(host.save.credits,hz===60?0:100);d.capture({pressed:new Set(),keys:new Set()});host.f.updatePhase(1/hz);assert.equal(host.run.phaseIdx,1);assert.equal(host.run.creditsEarned,30);assert.equal(host.save.credits,hz===60?30:130);assert.deepEqual(host.events,[1]);assert(!w.m14WorkerRescue);if(hz===60){host.f.persist();assert(!host.events.includes('persist'));}assert.equal(command(d,h,1/hz),null);d.close();w.dispose();
});
test('exact worker load rejection, late decode ownership and repeated native clone disposal',async()=>{await assert.rejects(loadWorker({...args,fetchAsset:async n=>{const b=await asset(n);b[100]^=1;return b}}),/SHA/);const ctl=new AbortController(),r=new Set(),counts=new Map();await assert.rejects(loadWorker({...args,signal:ctl.signal,loader:{async parseAsync(b){const g=await args.loader.parseAsync(b,'');g.scene.traverse(o=>{for(const x of [o.geometry,o.skeleton,...[o.material].flat()].filter(Boolean)){if(r.has(x))continue;r.add(x);counts.set(x,0);if(x.addEventListener)x.addEventListener('dispose',()=>{counts.set(x,counts.get(x)+1);throw Error('listener')});else {const old=x.dispose.bind(x);x.dispose=()=>{counts.set(x,counts.get(x)+1);old();throw Error('listener')}}}});ctl.abort();return g;}}}),/late decode/);assert([...counts.values()].every(v=>v===1));const w=world();assert.throws(()=>mountWorker(gate(w),w,{}),/unavailable/);const d=mountWorker(gate(w),w,worker),root=w.group.getObjectByName('M14_Original_Worker_Variant');assert(root);d.close();d.close();assert(!root.parent);w.dispose();});

test('actual source fallback on missing or faulted worker, no reward and no duplicate stock wave',()=>{const w=world(),h={pos:V([0,4.17,11]),grounded:true},host=nativeHost(w,h,false);host.context.m14WorkerAssets=null;assert(!host.f.enterM14WorkerRescue(phase));assert.equal(host.save.credits,100);host.context.m14WorkerAssets=worker;assert(host.f.enterM14WorkerRescue(phase));w.m14WorkerRescue.tick=()=>{throw Error('fault')};host.f.updatePhase(1/60);assert(!w.m14WorkerRescue);assert.equal(host.save.credits,100);assert.deepEqual(host.events,['fallback']);w.dispose();});
test('actual native phase restart retires worker/old token and returns to supported upper checkpoint without reward',()=>{const w=world(),h={pos:V([0,4.17,11]),vel:new T.Vector3(),grounded:true,deadT:-1,stats:{maxHp:100,maxEnergy:100}},host=nativeHost(w,h,false);Object.assign(host.run,{qaGroup:0,phaseStartPos:h.pos.clone()});assert(host.f.enterM14WorkerRescue(phase));const old=w.m14WorkerRescue;Object.assign(host.context,{T,camYaw:0,camPitch:0,enemies:[],pendingBooms:[],lockedTarget:null,bikeSourceRecord:null,m18SourceReceipts:[],resetCombat(){},clearHitArcs(){},clearRadio(){},hideChoiceUI(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},removeEnemy(){},show(){},$(){return{}},toast(){},startPhase(i,g){assert.equal(i,0);assert.equal(g,0);w.m14WorkerRescue?.close();assert(host.f.enterM14WorkerRescue(phase));}});const restart=Function('ctx',`with(ctx){${part('restartPhase','startMission')};return restartPhase}`)(host.context);walk(w,h,[0,-4],60,'touch');command(old,h);command(old,h,1/60,true);assert.equal(old.status(h).state,'guide');restart(true);assert.equal(host.context.runToken,8);assert.deepEqual(h.pos.toArray(),[0,4.17,11]);assert.equal(h.hp,100);assert.equal(host.save.credits,100);assert.notEqual(w.m14WorkerRescue,old);assert.equal(w.m14WorkerRescue.status(h).state,'locate');assert.equal(command(old,h),null);w.dispose();});

test('worker fault clears queued local rescue line before native stock fallback, retry line bypasses stale cooldown',()=>{
 const w=world(),h={pos:V(START),grounded:true,deadT:-1},host=nativeHost(w,h,false),q=[],cooldowns=new Map();
 Object.assign(host.context,{clearRadio(){q.length=0;},radio(n,t,_d,opt={}){if(cooldowns.has(n+t)&&opt.cooldown!==0)return;cooldowns.set(n+t,true);q.push(t);}});
 assert(host.f.enterM14WorkerRescue(phase));let d=w.m14WorkerRescue;
 d.capture({pressed:new Set(),keys:new Set()});host.f.updatePhase(1/60);
 d.capture({pressed:new Set(['lock']),keys:new Set()});host.f.updatePhase(1/60);
 assert.equal(d.status(h).state,'guide');assert.equal(q.length,1);assert.match(q[0],/recording/);
 d.tick=()=>{throw Error('fault after actual worker line')};host.f.updatePhase(1/60);
 assert.deepEqual(q,[]);assert.deepEqual(host.events,['fallback']);assert.equal(host.save.credits,100);
 assert(host.f.enterM14WorkerRescue(phase));d=w.m14WorkerRescue;
 d.capture({pressed:new Set(),keys:new Set()});host.f.updatePhase(1/60);
 d.capture({pressed:new Set(['lock']),keys:new Set()});host.f.updatePhase(1/60);
 assert.equal(d.status(h).state,'guide');assert.equal(q.length,1);assert.match(q[0],/recording/);
 w.dispose();
});

for(const fps of [30,60])test('full forward input lets the worker finish without joystick feathering at '+fps+' Hz',()=>{
 const w=world(),d=mountWorker(gate(w,true),w,worker);
 const h={grounded:true,pos:V([0,4.17,11]),deadT:-1};
 try{
  assert.equal(d.guideSpeed(h,-7.4),-7.4);
  walk(w,h,[0,-4],fps,'touch');
  command(d,h);command(d,h,1/fps,true);command(d,h);
  assert.equal(d.status(h).state,'guide');
  assert.equal(d.guideSpeed(h,0),0);
  assert.equal(d.guideSpeed(h,7.4),7.4);
  let vz=0;
  for(let i=0;i<fps*30&&d.status(h).state==='guide';i++){
   for(let j=0;j<120/fps;j++){
    vz+=(d.guideSpeed(h,-7.4)-vz)*(1-Math.exp(-14/120));
    h.pos.z+=vz/120;
    w.resolveXZ(h.pos,.45,h.pos.y);
    h.pos.y=w.groundHeight(h.pos.x,h.pos.z,h.pos.y);
   }
   d.capture({pressed:new Set(),keys:new Set(),moveY:1});
   d.tick(h,7,1/fps);
   assert.ok(h.pos.distanceTo(V(d.status(h).worker))<2.25);
  }
  assert.equal(d.status(h).state,'exit',JSON.stringify([h.pos.toArray(),d.status(h)]));
  assert.equal(d.guideSpeed(h,-7.4),-7.4);
 }finally{d.close();w.dispose();}
});

test('numeric foot height uses the supported floor, explicit preflight still verifies the mesh',()=>{
 const group=new T.Group();
 let rays=0;
 const mesh=new T.Mesh();
 mesh.raycast=()=>{rays++};
 group.add(mesh);
 const w={group,groundHeight:x=>x>0?0:4.17};
 const t=catwalk(w);
 assert.equal(t.floor(-.8,-4,t.level).top,t.level);
 assert.equal(t.floor(.8,-4,t.level),null);
 assert.equal(t.floor(-.8,0,t.level),null);
 assert.equal(rays,0);
 assert.equal(t.floor(-.8,-4,true),null);
 assert.equal(rays,1);
 mesh.geometry.dispose();mesh.material.dispose();
});
