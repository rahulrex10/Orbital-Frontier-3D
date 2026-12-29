import './nodeImageShim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MISSIONS} from '../src/story.js';
import {loadM17EscapeAssets} from '../src/m17EscapeRuntime.js';
import {coreGate,corePrior,carryCorePrior,M17CoreController,makeM17CoreView,coreInput,STATIONS} from '../src/m17CoreStabilization.js';
const read=n=>readFile(new URL('../../web/'+n,import.meta.url));
const assets=await loadM17EscapeAssets({fetchAsset:read,loader:new GLTFLoader(),human:true});
const phase=MISSIONS[16].phases[1],prior=corePrior(16,0,MISSIONS[16].phases[0],7,false),flag='?m17CoreStabilization=1';
const gate=()=>coreGate(flag,16,1,phase,7,prior,false,false);
test.after(()=>assets.dispose());
test('strict original phase/issued prior/QA gate and retry',()=>{
 assert(gate());assert.equal(coreGate('',16,1,phase,7,prior,false,false),null);
 assert.equal(coreGate(flag,16,1,phase,7,{...prior},false,false),null);
 assert.equal(coreGate(flag,16,1,{...phase},7,prior,false,false),null);
 assert.equal(coreGate(flag,16,1,phase,7,prior,true,false),null);
 assert.equal(carryCorePrior({...prior},7,8,false),null);assert(coreGate(flag,16,1,phase,8,carryCorePrior(prior,7,8,false),false,false));
 const qa=corePrior(16,0,MISSIONS[16].phases[0],9,true);assert(coreGate(flag,16,1,phase,9,qa,true,false));
});
function route(hz,view=null){
 const d=1/hz,c=new M17CoreController(assets.world,gate());
 function tick(input={}){const r=c.step(d,input,7);if(view)view.pose(c.snapshot(),.6,d,false);return r;}
 tick();let result;
 for(let i=0;i<3;i++){
   const s=STATIONS[i];
   for(let j=0;j<1000&&c.pos.z>s.pos[2]+.77;j++)tick({moveY:1});
   assert(!c.near,'outside station '+i);tick({action:true});assert.equal(c.stage,'walk');tick();
   for(let j=0;j<1000&&!c.near;j++)tick({moveY:1});assert(c.near,'station '+i+' '+c.pos.toArray());
   // neutral motion then two separate deliberate actions with dwell
   tick();tick({action:true});assert.equal(c.stage,'charging');
   for(let j=0;j<Math.round(.4*hz);j++)tick();c.pause();const before=c.charge;
   tick({action:true});assert.equal(c.charge,before);c.resume();tick({action:true});assert.equal(c.charge,before);tick();
   for(let j=0;j<Math.round(1.0*hz);j++)tick();assert.equal(c.stage,'ready');
   result=tick({action:true});assert.equal(c.index,i+1);
   if(i<2){assert.equal(result,null);const checkpoint=c.pos.clone();tick();tick({moveY:1});c.pause();c.retry();assert(c.pos.distanceTo(checkpoint)<1e-8);tick();}
 }
 assert(result?.ok);assert(!c.claim({...result},phase,7,false));assert(!c.claim(result,phase,7,true));
 assert(c.claim(result,phase,7,false));assert(!c.claim(result,phase,7,false));assert.equal(tick({action:true}),null);
 return c.snapshot();
}
test('real Vale collision, actual 30/60 manual route, pause/retry and genuine one-use handoff',()=>{
 const a=route(30),b=route(60);assert(a.index===3&&b.index===3);assert(Math.abs(a.position[2]-b.position[2])<.15);
});
test('both sides of threshold and wrong support; movement cancels charge, skip no success',()=>{
 const c=new M17CoreController(assets.world,gate());c.step(1/60,{},7);
 for(let j=0;j<1000&&c.pos.z>STATIONS[0].pos[2]+.62;j++)c.step(1/120,{moveY:1},7);
 assert(!c.near);c.step(1/60,{action:true},7);assert.equal(c.stage,'walk');c.step(1/60,{},7);
 while(!c.near)c.step(1/120,{moveY:1},7);c.step(1/60,{},7);c.step(1/60,{action:true},7);assert.equal(c.stage,'charging');c.step(1/60,{moveY:-1},7);assert.equal(c.stage,'walk');assert.equal(c.charge,0);
 c.step(1/60,{},7);const skip=c.step(1/60,{skip:true},7);assert(skip&&!skip.ok);assert(!c.claim(skip,phase,7,false));
 assert(!c.support(new T.Vector3(4.25,2.5,13.7)));assert(!c.support(new T.Vector3(8,2,13.7)));
});
test('actual rig and scene camera, disposal only owned resources',()=>{
 let view=makeM17CoreView(assets);const seen=new Set();assets.verrin.scene.traverse(o=>{if(o.skeleton)seen.add(o.skeleton);if(o.geometry)seen.add(o.geometry);});
 let disposals=0;for(const r of seen)if(r.addEventListener)r.addEventListener('dispose',()=>disposals++);
 const c=new M17CoreController(assets.world,gate());view.pose(c.snapshot(),.6,1/60,false);
 const ownSkeletons=new Set();view.scene.getObjectByName('M17_Core_Verrin').traverse(o=>{if(o.skeleton)ownSkeletons.add(o.skeleton);});
 assert(ownSkeletons.size>0);let skDisposed=0;for(const sk of ownSkeletons){const original=sk.dispose.bind(sk);sk.dispose=()=>{skDisposed++;return original();};}
 assert(view.scene.getObjectByName('M17_Core_Verrin'));assert(Number.isFinite(view.camera.position.z));
 assert(view.scene.getObjectByName('M17_Core_Service_0'));view.pose(c.snapshot(),1.78,1/60,true);
 view.dispose();view.dispose();assert.equal(disposals,0);assert.equal(skDisposed,ownSkeletons.size);
 assert.throws(()=>makeM17CoreView({...assets,verrin:{...assets.verrin,animations:[]}}),/motion missing/);
});
test('native input edges',()=>{const c=coreInput({pressed:new Set(['melee']),moveX:.3,lookDX:.08});assert(c.action);assert.equal(c.moveX,.3);assert.equal(c.lookDX,.08);});
const game=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const body=game.slice(game.indexOf('function clearM17CoreTrial(){'),game.indexOf('function exitCourse(){'));
const phaseBody=game.slice(game.indexOf('function completePhase(){')>=0?game.indexOf('function completePhase(){'):game.indexOf('function completePhase() {'),game.indexOf('function updatePhase('));
function host({qa=false,custom=false,loadFailure=false,renderFailure=false,hold=null}={}){
 let fallback=0,dispose=0,viewDisposed=0,next=0,loadCalls=0;
 const el=()=>({style:{},append(){},setAttribute(){},remove(){}});
 const ctx={m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,m17CoreTrial:null,m17CoreUsed:null,m17CorePrior:corePrior(16,0,MISSIONS[16].phases[0],7,qa),qaMissionSelect:qa,heroModel:custom?{skinUpdate:()=>{}}:{},
  coreGate,coreInput,M17CoreController,makeM17CoreView:a=>{const v=makeM17CoreView(a),fn=v.dispose;v.dispose=()=>{viewDisposed++;fn();};return v;},M17_CORE_STATIONS:STATIONS,
  GLTFLoader:class{setMeshoptDecoder(){}},MeshoptDecoder:{},loadM17EscapeAssets:async()=>{loadCalls++;if(hold)await hold;if(loadFailure)throw Error('test load fault');return {...assets,dispose:()=>{dispose++;}};},
  AbortController,setTimeout,clearTimeout,console,missionIdx:16,runToken:7,run:{phaseIdx:1,finished:false,creditsEarned:0},previewSearch:flag,MISSIONS,humanVisualFamily:true,
  document:{createElement:el,body:{append(){},classList:{add(){},remove(){}}},querySelectorAll:()=>[]},
  camera:{aspect:.65},renderer:{setRenderTarget(){},render(){if(renderFailure)throw Error('renderer fault');}},motionReduced:()=>false,
  input:{pressed:new Set(),poll(){},requestLock(){},moveX:0,moveY:0},clearDockInput(){},clearRadio(){},clearHitArcs(){},state:'playing',showScreen(){},show(){},$(){return el()},updateTouchVisibility(){},
  groundHandoffGuard:false,startStockReach(p){assert.equal(p,phase);fallback++;},openPause(){ctx.state='paused';ctx.m17CoreTrial.runtime?.pause();},
  enabledRuntimeFlag:k=>k==='m17CoreStabilization',encounterMission:()=>null,missionLab:null,save:{credits:100},audio:{sfx(){}},banner(){},
  finalEncounter:null,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,bikeTrial:null,moonTrial:null,
  moonEnabled:()=>false,startPhase(i){assert.equal(i,2);assert.equal(MISSIONS[16].phases[i].type,'defend');ctx.run.phaseIdx=i;next++;}};
 const h=Function('ctx',`with(ctx){${body}\n${phaseBody};return {enterM17CoreTrial,tickM17CoreTrial,clearM17CoreTrial,completePhase}}`)(ctx);
 return {ctx,h,count:()=>({fallback,dispose,viewDisposed,next,loadCalls})};
}
const flush=()=>new Promise(r=>setTimeout(r,5));
test('actual host owner routes C02 once via native completePhase, next actual defense preserved, QA temporary only',async()=>{
 for(const qa of [false,true]){
  const {ctx,h,count}=host({qa});assert(h.enterM17CoreTrial(phase));assert(!h.enterM17CoreTrial(phase));await flush();assert(ctx.m17CoreTrial.runtime);
  h.completePhase();assert.equal(ctx.save.credits,100); // direct racing callback cannot advance owner
  h.tickM17CoreTrial(1/60);
  for(let i=0;i<3;i++){
    const c=ctx.m17CoreTrial.runtime;
    ctx.input.moveY=1;
    for(let j=0;j<1000&&!c.near;j++)h.tickM17CoreTrial(1/60);
    assert(c.near);ctx.input.moveY=0;h.tickM17CoreTrial(1/60);ctx.input.pressed.add('melee');h.tickM17CoreTrial(1/60);ctx.input.pressed.clear();
    for(let j=0;j<60;j++)h.tickM17CoreTrial(1/60);
    ctx.input.pressed.add('melee');h.tickM17CoreTrial(1/60);ctx.input.pressed.clear();
  }
  assert.deepEqual(count(),{fallback:0,dispose:1,viewDisposed:1,next:1,loadCalls:1});assert.equal(ctx.run.creditsEarned,30);assert.equal(ctx.save.credits,130);assert.equal(ctx.m17CoreTrial,null);
 }
});
test('native host skip/failure/custom/stale late assets fallback once or no wrong-owner handoff',async()=>{
 for(const opts of [{loadFailure:true},{renderFailure:true},{}]){
  const {ctx,h,count}=host(opts);assert(h.enterM17CoreTrial(phase));await flush();h.tickM17CoreTrial(1/60);if(!opts.loadFailure&&!opts.renderFailure){ctx.input.pressed.add('dash');h.tickM17CoreTrial(1/60);}
  h.tickM17CoreTrial(1/60);assert.equal(count().fallback,1);assert.equal(ctx.save.credits,100);assert.equal(count().next,0);
 }
 const custom=host({custom:true});assert(!custom.h.enterM17CoreTrial(phase));
 let release;const hold=new Promise(r=>release=r),stale=host({hold});assert(stale.h.enterM17CoreTrial(phase));stale.ctx.runToken++;stale.h.tickM17CoreTrial(1/60);release();await flush();assert.equal(stale.count().dispose,1);assert.equal(stale.count().fallback,0);
});
test('actual core view teardown releases every batched and local geometry despite injected detach/dispose faults',()=>{
 const view=makeM17CoreView(assets),env=view.scene.children[0],borrowed=new Set(),owned=new Set();
 assets.scene.traverse(o=>{if(o.geometry)borrowed.add(o.geometry);});assets.verrin.scene.traverse(o=>{if(o.geometry)borrowed.add(o.geometry);});
 view.scene.traverse(o=>{if(o.geometry&&!borrowed.has(o.geometry))owned.add(o.geometry);});
 const counts=new Map([...owned].map(g=>[g,0]));for(const g of owned)g.addEventListener('dispose',()=>counts.set(g,counts.get(g)+1));
 env.addEventListener('removed',()=>{throw Error('injected environment detach listener');});
 const local=view.scene.getObjectByName('M17_Core_Service_0');local.addEventListener('removed',()=>{throw Error('injected local detach listener');});
 [...owned][0].addEventListener('dispose',()=>{throw Error('injected geometry dispose listener');});
 view.dispose();view.dispose();assert(owned.size>=23);assert([...counts.values()].every(n=>n===1));assert.equal(view.scene.children.length,0);assert.equal(env.children.length,0);console.log('M17 core actual disposal with injected failures',owned.size);
});
test('actual pinned Vale scene offers direct unobstructed LOS from every sampled eligible supported panel stand',()=>{
 const c=new M17CoreController(assets.world,gate()),view=makeM17CoreView(assets);assets.scene.updateMatrixWorld(true);view.scene.updateMatrixWorld(true);
 try{const ray=new T.Raycaster();let total=0;for(let i=0;i<3;i++){c.index=i;const station=STATIONS[i],wheel=view.scene.getObjectByName('M17_Core_Service_'+i).children[2],target=wheel.getWorldPosition(new T.Vector3());let n=0;
 for(let x=station.pos[0]-.6;x<=station.pos[0]+.601;x+=.04)for(let z=station.pos[2]-.6;z<=station.pos[2]+.601;z+=.04){c.pos.set(x,2,z);if(!c.near)continue;n++;const start=c.pos.clone().add(new T.Vector3(0,1.2,0)),dir=target.clone().sub(start);ray.set(start,dir.clone().normalize());ray.far=dir.length()-.07;assert.equal(ray.intersectObject(assets.scene,true).length,0);}
 assert(n>500);total+=n;}console.log('M17 actual direct LOS supported stands',total);assert.equal(total,1644);}finally{view.dispose();}
});
test('actual source paused failing mount retains owner until resume, then original reach exactly once',async()=>{
 const {ctx,h,count}=host({loadFailure:true});assert(h.enterM17CoreTrial(phase));ctx.state='paused';await flush();assert(ctx.m17CoreTrial.failed);h.tickM17CoreTrial(1/60);assert.equal(count().fallback,0);assert.equal(ctx.save.credits,100);
 ctx.state='playing';h.tickM17CoreTrial(1/60);h.tickM17CoreTrial(1/60);assert.equal(count().fallback,1);assert.equal(count().next,0);assert.equal(ctx.save.credits,100);assert.equal(ctx.m17CoreTrial,null);
});
test('actual native C01 phase completion issues prior, then core earns native C02 only, C03 defense unchanged',async()=>{
 const {ctx,h,count}=host();ctx.corePrior=corePrior;ctx.run.phaseIdx=0;ctx.m17CorePrior=null;
 const start=ctx.startPhase;ctx.startPhase=i=>{if(i===1){ctx.run.phaseIdx=1;assert(h.enterM17CoreTrial(phase));}else start(i);};
 h.completePhase();assert.equal(ctx.save.credits,130);assert.equal(ctx.run.creditsEarned,30);assert.equal(ctx.run.phaseIdx,1);assert(ctx.m17CorePrior);h.completePhase();assert.equal(ctx.save.credits,130);
 await flush();assert(ctx.m17CoreTrial.runtime);h.tickM17CoreTrial(1/60);
 for(let i=0;i<3;i++){let c=ctx.m17CoreTrial.runtime;ctx.input.moveY=1;for(let j=0;j<1000&&!c.near;j++)h.tickM17CoreTrial(1/60);assert(c.near);ctx.input.moveY=0;h.tickM17CoreTrial(1/60);ctx.input.pressed.add('melee');h.tickM17CoreTrial(1/60);ctx.input.pressed.clear();for(let j=0;j<60;j++)h.tickM17CoreTrial(1/60);ctx.input.pressed.add('melee');h.tickM17CoreTrial(1/60);ctx.input.pressed.clear();}
 assert.equal(ctx.save.credits,160);assert.equal(ctx.run.creditsEarned,60);assert.equal(ctx.run.phaseIdx,2);assert.equal(MISSIONS[16].phases[2].type,'defend');assert.deepEqual(count(),{fallback:0,dispose:1,viewDisposed:1,next:1,loadCalls:1});h.tickM17CoreTrial(1/60);assert.equal(ctx.save.credits,160);
});
