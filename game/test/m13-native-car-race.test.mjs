import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MISSIONS,DISTRICTS} from '../src/story.js';
import {carGate,createCarAdapter,makeCarView,carFetch,carInput,CarRuntime} from '../src/gravCarRuntime.js';
import {nativeCarRaceEnabled,consumeNativeCarReceipt,issueNativeCarReceipt} from '../src/m13CarRace.js';
import {recordM13SourceRace} from '../src/m13ChartRuntime.js';
import {resolvePreviewSearch,enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),phase=MISSIONS[12].phases[0],token=27,opts={mode:'race',biome:phase.biome,label:phase.label},flag='?gravCarRoute=1&m13NativeCarRace=1&m13Chart=1';
const fetchAsset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=()=>({fetchAsset:carFetch(fetchAsset),loader:new GLTFLoader()});
const c=(input={})=>carInput(input,true),gate=(search=flag)=>carGate(search,12,0,phase,token,false);
async function setup(search=flag,override=load()){
 const view=makeCarView();let claim=0,release=0;
 const a=createCarAdapter({view,claimExclusive:()=>{claim++;return{release(){release++;}}}});
 const started=await a.start(gate(search),override),rt=new CarRuntime({adapter:a,token,opts,search,phase});
 return {view,a,rt,started,counts:()=>[claim,release],close(){a.stop();view.dispose();}};
}
function drive(s,dt,step,{target=1.85,max=1,brakeNear=true,changeLane=false}={}){
 let selected=false,oldState='',drift=0,rank=4,maxProgress=0,brakes=0;
 for(let i=0;i<90/dt;i++){
  const v=s.a.snapshot();assert(v.active,'unexpected fallback');
  const car=v.car;
  let control=c();
  if(car.state==='running'&&!s.a.neutralRequired){
   let lane=target;
   if(changeLane&&car.progress>28&&car.progress<39)lane=target-.7;
   const near=brakeNear&&v.race.scouts.some(r=>!r.finished&&Math.sign(r.lane)===Math.sign(target)&&r.progress-car.progress<10&&r.progress>car.progress);
   if(near)brakes++;
   const moveX=Math.max(-.7,Math.min(.7,(lane-car.lateral)*.7));
   const branch=!selected&&car.progress<1?new Set([target<0?'lock':'jump']):new Set();
   if(branch.size)selected=true;
   control=c({moveX,moveY:near?-.25:max,heavyHeld:changeLane&&car.progress>28&&car.progress<39,pressed:branch});
  }
  const result=step(dt,control),after=s.a.snapshot();
  if(after.active){maxProgress=Math.max(maxProgress,after.car.progress);drift=Math.max(drift,after.car.driftTime);rank=Math.min(rank,after.race.place);oldState=after.car.state;}
  if(result)return{result,last:v,after,drift,rank,maxProgress,brakes};
 }
 throw Error('route timeout '+oldState);
}
test('explicit dependent flag and actual native input remain separate from default and QA flags',()=>{
 assert(!nativeCarRaceEnabled('?gravCarRoute=1'));assert(!nativeCarRaceEnabled('?m13NativeCarRace=1'));assert(nativeCarRaceEnabled(resolvePreviewSearch('?campaignProfile=production')));assert(!nativeCarRaceEnabled(resolvePreviewSearch('?campaignProfile=production&gravCarRoute=0')));assert(!nativeCarRaceEnabled(resolvePreviewSearch('?campaignProfile=production&m13NativeCarRace=0')));assert(!nativeCarRaceEnabled(resolvePreviewSearch('?campaignProfile=production&qaMissionSelect=1')));
 assert(nativeCarRaceEnabled(flag));assert(enabledRuntimeFlag('m13NativeCarRace',flag));assert(nativeCarRaceEnabled(flag+'&qaMissionSelect=1'));
 assert(!enabledRuntimeFlag('m13NativeCarRace','?gravCarRoute=0&m13NativeCarRace=1'));assert.equal(issueNativeCarReceipt({active:true,snapshot:()=>({race:{physicalFinish:true}}),peekHandoff:()=>({source:{label:phase.label}})},token,phase,'m13-campaign-'+token),null);assert(!carGate(flag,12,1,MISSIONS[12].phases[1],token,false));
 assert.deepEqual(c({moveX:-.4,moveY:.8,lookDX:.2,padHeavy:true}).controls,{steer:-.4,throttle:.8,brake:0,drift:true});
 assert.equal(c({moveY:-1,firing:true}).controls.brake,1);assert.equal(c({moveY:NaN,lookDX:Infinity}).lookDX,0);
});
test('actual GLBs, four-wheel contact, scouts, gate props, independent steering/braking/drift and clean 30/60 physical routes',async()=>{
 const evidence=[];
 for(const fps of [30,60]){
  const s=await setup(flag+(fps===60?'&qaMissionSelect=1':''));try{
   assert(s.started.active);assert.equal(s.started.roadRays,1023);assert.equal(s.started.modules,25);assert.equal(s.a.snapshot().race.gateLandmarks,8);assert.equal(s.a.snapshot().race.scouts.length,3);
   assert(s.a.group.getObjectByName('M13 Scout VEX'));assert(s.a.group.getObjectByName('M13 Gate FINISH 1'));
   s.rt.tick(1/fps,c(),token);const startCam=s.view.camera.position.clone();
   for(let i=0;i<fps/2;i++)s.rt.tick(1/fps,c({moveX:.4,moveY:.6,lookDX:.1,lookDY:.03}),token);
   assert(s.a.snapshot().car.speed>0);assert(s.a.snapshot().car.lateral>0);assert(s.view.camera.position.distanceTo(startCam)>1);assert(s.a.orbitYaw<-.1);
   const before=s.a.snapshot();s.rt.pause();for(let i=0;i<fps;i++)s.rt.tick(1/fps,c({moveY:1}),token);assert.equal(s.a.snapshot().car.progress,before.car.progress);assert.deepEqual(s.a.snapshot().race.scouts,before.race.scouts);s.rt.resume();s.rt.tick(1/fps,c(),token);
   const run=drive(s,1/fps,(dt,input)=>s.rt.tick(dt,input,token),{changeLane:true});
   assert(run.result.receipt);assert.equal(run.after.car.checkpoint,4);assert.equal(run.after.race.physicalFinish,true);assert.equal(run.after.car.branchPassed,'right');assert(run.drift>0);assert(run.brakes>0);assert(run.after.race.scoutWheelSamples>100);assert.equal(run.after.wheelContact.length,4);
   assert(run.after.wheelContact.every(w=>Math.abs(w.error)<.16));assert.equal(consumeNativeCarReceipt({...run.result.receipt},s.a,phase,token),false);
   assert.equal(consumeNativeCarReceipt(run.result.receipt,s.a,phase,token+1),false);assert.equal(consumeNativeCarReceipt(run.result.receipt,s.a,phase,token),true);assert.equal(consumeNativeCarReceipt(run.result.receipt,s.a,phase,token),false);
   assert.equal(s.rt.tick(.05,c(),token),null);evidence.push({fps,distance:run.after.car.progress,elapsed:run.result.receipt.elapsed,place:run.result.receipt.place,drift:run.drift,collisions:run.after.race.collisions,playerWheels:run.after.contactSamples,scoutWheels:run.after.race.scoutWheelSamples});
  }finally{s.close();assert.deepEqual(s.counts(),[1,1]);}
 }
 console.log('ACTUAL NATIVE M13 EVIDENCE',JSON.stringify(evidence));assert.equal(evidence[0].distance,evidence[1].distance);assert(Math.abs(evidence[0].elapsed-evidence[1].elapsed)<.25);
});
test('native race uses actual production-revision assets and late canceled GLB cannot leak a scout scene',async()=>{
 const s=await setup(flag+'&m13MaterialV002=1');try{assert(s.started.active);assert.equal(s.started.visualRevision,'v002');s.rt.tick(1/60,c(),token);const run=drive(s,1/60,(dt,input)=>s.rt.tick(dt,input,token));assert(run.result.receipt);assert.equal(run.after.race.physicalFinish,true);}finally{s.close();}
 const view=makeCarView();let release=0,parsed=null,disposed=0;let unblock;const pending=new Promise(r=>unblock=r),real=new GLTFLoader();
 const a=createCarAdapter({view,claimExclusive:()=>({release(){release++;}})});
 const loading=a.start(gate(),{fetchAsset:carFetch(fetchAsset),loader:{async parseAsync(bytes){parsed=await real.parseAsync(bytes,'');let first;parsed.scene.traverse(o=>{if(!first&&o.geometry)first=o.geometry;});first.addEventListener('dispose',()=>disposed++);await pending;return parsed;}},timeoutMs:3000});
 for(let i=0;i<100&&!parsed;i++)await new Promise(r=>setTimeout(r,5));assert(parsed);a.stop('cancel loading');unblock();const result=await loading;assert(!result.active);assert.equal(disposed,1);assert.equal(release,0);assert.equal(a.active,false);assert(!view.scene.getObjectByName('M13 Scout VEX'));view.dispose();
});
test('slow safe route remains valid at P4, recovery requires released controls; rival contact cannot complete phase',async()=>{
 const s=await setup();try{
  assert(s.started.active);s.rt.tick(1/60,c(),token);
  // Neutral release after a missed lane: explicit left and hold center until gate.
  let recovered=false,held=false;
  for(let i=0;i<1800;i++){const before=s.a.snapshot().car;
   if(before.state==='recovering'||s.a.neutralRequired){s.rt.tick(1/60,c({moveY:1}),token);held=true;if(s.a.snapshot().car.state==='running'){assert.equal(s.a.snapshot().car.speed,0);assert(s.a.neutralRequired);recovered=true;break;}}
   else s.rt.tick(1/60,c({moveY:1,pressed:i===0?new Set(['lock']):new Set()}),token);
  }
  assert(recovered&&held);assert(s.a.snapshot().car.recoveries>0);assert.equal(s.a.peekHandoff(),null);assert(s.a.snapshot().race.collisions>=1||s.a.snapshot().car.checkpoint<2);
  s.rt.tick(1/60,c(),token);s.a.chooseLane('auto');
  // Let all scouts clear, then use safe lane and finish physically; no rank gate.
  for(let i=0;i<1200;i++)s.rt.tick(1/60,c({moveY:-1}),token);
  const run=drive(s,1/60,(dt,input)=>s.rt.tick(dt,input,token),{target:-1.85,brakeNear:false});
  assert(run.result.receipt);assert.equal(run.result.receipt.place,4);assert.equal(run.result.receipt.score,200);assert(run.after.race.physicalFinish);
 }finally{s.close();}
});
test('skip, stale token, missing raw asset and throwing disposal never mint a native receipt',async()=>{
 const missing=await setup(flag,{...load(),fetchAsset:async()=>{throw Error('missing GLB');}});assert(!missing.started.active);assert.equal(missing.rt.tick(.1,c(),token).receipt,undefined);missing.close();
 const s=await setup();try{
  assert(s.started.active);const before=s.a.snapshot().car.progress;assert.equal(s.rt.tick(.1,c({moveY:1}),token+1),null);assert.equal(s.a.snapshot().car.progress,before);
  const group=s.a.group,geoms=new Set();group.traverse(o=>{if(o.geometry)geoms.add(o.geometry);});const [first,second]=geoms;let n=0;first.addEventListener('dispose',()=>{throw Error('dispose listener');});second.addEventListener('dispose',()=>n++);
  const skip=s.rt.tick(.1,c({pressed:new Set(['dash'])}),token);assert(!skip.receipt);assert.deepEqual(skip.opts,opts);s.a.stop();assert.equal(n,1);assert.equal(group.parent,null);assert.deepEqual(s.counts(),[1,1]);assert.equal(s.rt.tick(.1,c(),token),null);
 }finally{s.close();}
});
function host(s,search,qa=false){
 const save={credits:100,unlocked:13,choices:{ch03_shuttle:'saved'},ranks:{},settings:{ps2:true}},run={phaseIdx:0,finished:false,creditsEarned:0,score:10,kills:2},state={launches:0,entries:[],persist:0,clear:0,mounts:0};
 const noop=()=>{};const input={moveX:0,moveY:0,pressed:new Set(),poll(){},clearHeld(){this.moveX=this.moveY=0;},keys:new Set()};
 const d={phase,native:true,sourceToken:token,opts,runtime:s.rt,adapter:s.a,view:s.view,failed:false,caption:{},objective:{},marks:{},controls:{},labels:[],panel:{style:{},remove(){state.clear++;}}};
 const ctx={carTrial:d,missionIdx:12,runToken:token,MISSIONS,DISTRICTS,run,save,qaMissionSelect:qa,state:'playing',previewSearch:search,elapsed:0,input,carInput,consumeNativeCarReceipt,recordM13SourceRace,m13SourceReceipt:null,groundHandoffGuard:false,
 motionReduced:()=>false,openPause:noop,camera:{aspect:1},renderer:{setRenderTarget:noop,render:noop},document:{body:{classList:{remove:noop}}},clearDockInput:noop,launchCourse:()=>state.launches++,audio:{sfx:noop,setMood:noop},
 world:null,finalEncounter:null,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,bikeTrial:null,moonTrial:null,m09QuietTrial:null,m07DistributionEnabled:()=>false,encounterMission:()=>false,enabledRuntimeFlag,moonEnabled:()=>false,missionLab:null,banner:noop,startPhase:i=>{run.phaseIdx=i;state.entries.push(i);},console};
 vm.createContext(ctx);vm.runInContext(src.slice(src.indexOf('function clearCarTrial('),src.indexOf('function clearMasswrightTrial('))+src.slice(src.indexOf('function completePhase('),src.indexOf('function updatePhase(')),ctx);
 return {ctx,state,save,run,step(dt,v){Object.assign(input,{moveX:v.controls.steer,moveY:v.controls.throttle-v.controls.brake,heavyHeld:v.controls.drift,pressed:new Set(v.lane?[v.lane==='left'?'lock':'jump']:v.skip?['dash']:[])});vm.runInContext('tickCarTrial('+dt+')',ctx);return ctx.carTrial===null?{done:true}:null;}};
}
test('exact source tickCarTrial and completePhase native authority advances C02 once in ordinary and QA; no duplicate reward or flight launch',async()=>{
 for(const qa of [false,true]){
  const search=flag+(qa?'&qaMissionSelect=1':''),s=await setup(search);try{assert(s.started.active);const h=host(s,search,qa);h.step(1/60,c());
   for(let i=0;i<60*45&&h.ctx.carTrial;i++){const v=s.a.snapshot();const car=v.car;
    const near=v.race.scouts.some(r=>!r.finished&&r.lane>0&&r.progress-car.progress<10&&r.progress>car.progress);
    h.step(1/60,car.state==='complete'||car.state==='recovering'||s.a.neutralRequired?c():c({moveX:Math.max(-.7,Math.min(.7,(1.85-car.lateral)*.7)),moveY:near?-.25:1}));
   }
   assert.equal(h.ctx.carTrial,null);assert.deepEqual(h.state.entries,[1]);assert.equal(h.state.launches,0);assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert.equal(h.run.creditsEarned,30);assert(h.run.score>10);assert.equal(h.run.kills,2);assert.deepEqual(h.save.choices,{ch03_shuttle:'saved'});assert.deepEqual(h.ctx.m13SourceReceipt,recordM13SourceRace(12,0,phase,token));
   h.step(1/60,c());assert.equal(h.save.credits,130);assert.equal(h.state.clear,1);assert.deepEqual(s.counts(),[1,1]);
  }finally{s.close();}
 }
});
test('exact native host stale phase, pending pause/failure and skip are safe stock fallback, no reward',async()=>{
 const s=await setup();try{const h=host(s,flag);h.ctx.carTrial.failed=true;h.ctx.state='paused';h.step(.1,c());assert(h.ctx.carTrial);assert.equal(h.state.launches,0);h.ctx.state='playing';h.step(.1,c());assert.equal(h.ctx.carTrial,null);assert.equal(h.state.launches,1);assert.equal(h.save.credits,100);assert.equal(h.state.entries.length,0);}finally{s.close();}
 const t=await setup();try{const h=host(t,flag);h.ctx.runToken++;h.step(.1,c());assert.equal(h.ctx.carTrial,null);assert.equal(h.state.launches,0);assert.equal(h.save.credits,100);}finally{t.close();}
});
test('live native car C01 rejects premature source settlement, stale completion does not award or launch',async()=>{
 const s=await setup();try{
  const h=host(s,flag);assert(s.started.active&&h.ctx.carTrial);assert.equal(s.a.snapshot().car.checkpoint,0);
  h.ctx.completePhase();assert.equal(h.save.credits,100);assert.equal(h.run.phaseIdx,0);assert.equal(h.state.entries.length,0);assert.equal(h.state.launches,0);
  h.step(.1,c({pressed:new Set(['dash'])}));assert.equal(h.ctx.carTrial,null);assert.equal(h.state.launches,1);assert.equal(h.save.credits,100);
 }finally{s.close();}
});
test('actual partially cloned scout tint owner retires material on interrupted mount, keeps stock fallback',async()=>{
 const {Material}=await import('three'),originalClone=Material.prototype.clone,originalDispose=Material.prototype.dispose,retired=new Map(),cloned=[];
 Material.prototype.clone=function(){
  if(new Error().stack.includes('m13CarRace.js')){
   if(cloned.length===1)throw Error('injected second scout material failure');
   const n=originalClone.call(this);cloned.push(n);return n;
  }
  return originalClone.call(this);
 };
 Material.prototype.dispose=function(){retired.set(this,(retired.get(this)||0)+1);return originalDispose.call(this);};
 let s;
 try{s=await setup();assert(!s.started.active);assert.equal(cloned.length,1);assert.equal(retired.get(cloned[0]),1);assert(!s.view.scene.getObjectByName('M13 Scout VEX'));assert.deepEqual(s.counts(),[1,1]);assert(!s.rt.tick(.1,c(),token).receipt);}
 finally{try{s?.close();}finally{Material.prototype.clone=originalClone;Material.prototype.dispose=originalDispose;}}
});
