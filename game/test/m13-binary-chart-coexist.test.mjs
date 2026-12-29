import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {createM13ChartWorld,loadM13ChartBundle} from '../src/m13Chart.js';import {recordM13SourceRace,canMountM13Chart,claimM13StockWorld} from '../src/m13ChartRuntime.js';import {recordChartReach,binarySurveyEligible,ChapterFlight} from '../src/chapterFlight.js';
const asset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),loader=new GLTFLoader(),chart=await loadM13ChartBundle({loader,fetchAsset:asset}),src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),phase=MISSIONS[12].phases[1],query='?m13Chart=1&m13BinarySurvey=1',slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a))),v=(x,y,z)=>new T.Vector3(x,y,z);
test.after(()=>{chart.dispose?.();});
function fixture(q=query){
 const scene=new T.Scene(),group=new T.Group();scene.add(group);const world={group,pal:PALETTES[2],groundHeight:()=>.17,beacons:[],relay:null,setReflections(){},setBeacon(){},dispose(){group.removeFromParent();}},p={pos:v(0,.17,11),vel:v(0,0,0)},hero={pos:v(0,.17,11),vel:v(0,0,0),grounded:true},run={phaseIdx:0,groupIdx:0,creditsEarned:0,finished:false,phaseStartPos:hero.pos.clone()},save={credits:0,choices:{},settings:{ps2:false}},launches=[],els=new Map(),counts={waves:0,results:0};
 const ctx={world,scene,pickups:[p],hero,run,save,missionIdx:12,runToken:45,MISSIONS,m13ChartAssets:chart,m13SourceReceipt:null,m13ChartReceipt:null,previewSearch:q,enemies:[],pendingBooms:[],lockedTarget:null,canMountM13Chart,claimM13StockWorld,createM13ChartWorld,recordM13SourceRace,recordChartReach,binarySurveyEligible,enabledRuntimeFlag:(k,s)=>new URLSearchParams(s).get(k)==='1',URLSearchParams,
 audio:{sfx(){},setMood(){}},effects:{clearBolts(){},clearTrail(){},burst(){}},camYaw:0,camPitch:0,boom:{reset(){}},groundHandoffGuard:false,console,marker:{visible:false,position:v()},_v1:new T.Vector3(),qaMissionSelect:false,combatFeelEnabled:false,missionLab:null,show(){},banner(){},hideChoiceUI(){},radio(){},setObjective(){},enemiesLeftText:()=>'',choiceMarkers:[],
 $:id=>{if(!els.has(id))els.set(id,{textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});return els.get(id);},input:{device:'touch'},m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,bikeTrial:null,moonTrial:null,m09QuietTrial:null,finalEncounter:null,encounterMission:()=>null,moonEnabled:()=>false,canStartFinalEncounter:()=>false,finalEncounterAssets:{},finalSourceReceipts:[],
 enterM02CanyonTrial(){},enterM09ObservatoryTrial(){},enterM16LastGateTrial(){},enterM09QuietTrial(){return false},enterM02TerraceTrial(){return false},enterM04Trial(){return false},enterOnfootTrial(){return false},spawnGroup(){counts.waves++;},launchCourse(free,opts,relaunch,quarantine){launches.push({free,opts,relaunch,quarantine});},exitCourse(){ctx.course=null},missionComplete(){if(!run.finished){run.finished=true;counts.results++;}}};
 vm.createContext(ctx);vm.runInContext(slice('function enterM13ChartTrial(','function enterM16LastGateTrial(')+slice('function startPhase(','function startStockRescue(')+slice('function completePhase()','function restartPhase('),ctx);
 return{ctx,world,scene,p,hero,run,save,launches,counts};
}
test('corrected binary survey and actual source chart lease coexist: genuine C02 chart inspection produces native receipt, real lease restored before C03 alternate',()=>{
 const h=fixture(),c=h.ctx;try{c.completePhase();assert.equal(h.save.credits,30);assert(c.world.isM13Chart);assert(!h.world.group.visible);
 const child=c.world,m=chart.manifest;c.hero.pos.set(...child.legacyTarget);c.updatePhase(1/60);assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(c.m13ChartReceipt,null);
 for(const p of m.route.slice(1,-1)){c.hero.pos.set(...p);child.chartFlow.tick(.1,c.hero);}
 c.hero.pos.set(...m.chart_stand);for(let i=0;i<36;i++)child.chartFlow.tick(1/60,c.hero);assert(child.m13Objective().chart);
 c.hero.pos.set(...child.legacyTarget);c.updatePhase(1/60);
 assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);assert.equal(c.world,h.world);assert(h.world.group.visible);assert.equal(child.group.parent,null);assert.deepEqual(c.hero.pos.toArray(),[0,.17,-42]);assert.deepEqual(h.p.pos.toArray(),[0,.17,11]);assert.equal(h.launches.length,1);assert.equal(h.launches[0].opts.mode,'binarySurvey');assert(h.launches[0].quarantine);assert(binarySurveyEligible(query,12,2,MISSIONS[12].phases[2],45,c.m13ChartReceipt,chart.moons));
 // No source reward while alternative flight owns C03.
 const sim=new ChapterFlight();Object.assign(c,{course:{sim,draw(){},projectLocks(){return {locks:[],gate:null}}},state:'playing',input:{poll(){},pressed:new Set(),moveX:0,moveY:0,firing:false,heavyHeld:false,exitLock(){}},flightInputGuard:null,training:false,courseOpts:{mode:'binarySurvey'},audio:{sfx(){},setEngine(){},setMood(){}},renderer:{},camera:{aspect:1.6},frameRealDt:1/60,shakeMag:0,motionReduced:()=>false,_ord:x=>String(x),window:{innerWidth:800,innerHeight:500},clamp:(x,a=-1,b=1)=>Math.max(a,Math.min(b,x))});vm.runInContext(slice('function fly(dt){','let world = null;'),c);c.completePhase();assert.equal(h.save.credits,60);assert.equal(h.run.finished,false);
 let frames=0;while(!sim.done&&frames++<60*120){const target=sim.target??{x:-10,y:0,s:20},dx=target.x-sim.x,dy=target.y-sim.y,ds=target.s-sim.s;c.input.moveX=c.clamp(dx*.5-sim.vx*.1);c.input.moveY=c.clamp(dy*.5-sim.vy*.1);c.input.firing=ds>Math.max(1,sim.speed*sim.speed/50+.75);c.input.heavyHeld=!c.input.firing&&!!sim.path;c.fly(1/60);}assert(sim.won);assert.equal(sim.scans.length,3);assert.equal(h.save.credits,90);assert.equal(h.counts.results,1);c.completePhase();assert.equal(h.counts.results,1);assert.equal(h.save.credits,90);
 }finally{c.world?.dispose();}
});
test('invalid/missing alternate receipt keeps original native C03 upload available and does not award optional completion',()=>{
 const h=fixture('?m13Chart=1'),c=h.ctx;try{c.completePhase();assert(c.world.isM13Chart);const child=c.world;c.hero.pos.set(...child.legacyTarget);c.updatePhase(1/60);assert.equal(c.world,h.world);assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);assert.equal(h.launches.length,0);assert.equal(h.counts.waves,1);assert.deepEqual(c.hero.pos.toArray(),[0,.17,-42]);}finally{c.world?.dispose();}
});

import {Input} from '../src/input.js';
import {carGate,makeCarView,createCarAdapter,carFetch,carInput,CarRuntime} from '../src/gravCarRuntime.js';
import {consumeNativeCarReceipt} from '../src/m13CarRace.js';
test('actual native car manual keyboard/touch polling → actual chart inspection/lease → actual binary survey, exact three native credits and one result',async()=>{
 for(const [hz,qa] of [[30,false],[60,true]]){
  const q=query+'&gravCarRoute=1&m13NativeCarRace=1'+(qa?'&qaMissionSelect=1':''),h=fixture(q),c=h.ctx,phase0=MISSIONS[12].phases[0],view=makeCarView(),token=c.runToken;
  let releases=0;const adapter=createCarAdapter({view,claimExclusive:()=>({release(){releases++;}})}),opts={mode:'race',biome:phase0.biome,label:phase0.label};
  const runtime=new CarRuntime({adapter,token,opts,search:q,phase:phase0});let stockLaunches=0;
  const input=Object.assign(Object.create(Input.prototype),{keys:new Set(),pressed:new Set(),_stick:{x:0,y:0,id:null},lookDX:0,lookDY:0,fireIds:new Set(),fireHeld:false,aimHeld:false,heavyHeld:false,_touchBtns:{},gamepad:()=>null,padPrev:[],device:qa?'touch':'keyboard',isTouch:qa,cruise:false});
  Object.assign(c,{qaMissionSelect:qa,state:'playing',input,carInput,consumeNativeCarReceipt,carTrial:{phase:phase0,native:true,sourceToken:token,opts,runtime,adapter,view,failed:false,caption:{},objective:{},marks:{},controls:{},labels:[],panel:{style:{},remove(){}}},runToken:token,elapsed:0,motionReduced:()=>false,camera:{aspect:1.6},renderer:{setRenderTarget(){},render(){}},document:{body:{classList:{remove(){}}}},clearDockInput(){input.keys.clear();input.pressed.clear();input._stick={x:0,y:0,id:null};},openPause(){c.state='paused';runtime.pause();}});
  Object.assign(h.run,{score:0,kills:0});const launch=c.launchCourse;c.launchCourse=(free,options,...rest)=>{if(options.mode==='race')stockLaunches++;launch(free,options,...rest);};
  vm.runInContext(slice('function clearCarTrial(','function clearMasswrightTrial('),c);
  try{
   const started=await adapter.start(carGate(q,12,0,phase0,token,false),{loader:new GLTFLoader(),fetchAsset:carFetch(asset)});assert(started.active);
   c.completePhase();assert.equal(h.save.credits,0);assert.equal(h.run.phaseIdx,0);
   let last,frames=0,driftSeen=false;
   while(c.carTrial&&frames++<hz*90){
    const s=adapter.snapshot(),p=s.car;last=s;
    const neutral=p.state!=='running'||adapter.neutralRequired,goal=p.progress>28&&p.progress<39?1.15:1.85,delta=goal-p.lateral,near=s.race.scouts.some(r=>!r.finished&&r.lane>0&&r.progress-p.progress<10&&r.progress>p.progress);
    input.keys.clear();input.pressed.clear();input._stick={x:0,y:0,id:null};input.heavyHeld=false;
    if(!neutral){
     if(qa){input._stick={id:1,x:Math.max(-.7,Math.min(.7,delta*.7)),y:near?.25:-1};}
     else{if(delta>.20)input.keys.add('KeyD');else if(delta<-.20)input.keys.add('KeyA');input.keys.add(near?'KeyS':'KeyW');}
     if(p.progress>28&&p.progress<38&&Math.abs(delta)>.15){input.heavyHeld=true;driftSeen=true;}
    }
    c.tickCarTrial(1/hz);input.postUpdate();
   }
   assert(frames<hz*90,'manual native input stalled');assert.equal(stockLaunches,0);assert.equal(releases,1);assert.equal(h.save.credits,30);assert.equal(h.run.phaseIdx,1);assert(c.world.isM13Chart);assert(c.m13SourceReceipt);assert(!h.world.group.visible);assert(last.car.progress>169);assert.equal(last.car.checkpoint,4);assert(driftSeen&&last.car.driftTime>0);
   const child=c.world;c.hero.pos.set(...child.legacyTarget);c.updatePhase(1/hz);assert.equal(h.save.credits,30);assert.equal(c.m13ChartReceipt,null);
   for(const p of chart.manifest.route.slice(1,-1)){c.hero.pos.set(...p);child.chartFlow.tick(.1,c.hero);}
   c.hero.pos.set(...chart.manifest.chart_stand);for(let i=0;i<Math.ceil(hz*.65);i++)child.chartFlow.tick(1/hz,c.hero);
   assert(child.m13Objective().chart);c.hero.pos.set(...child.legacyTarget);c.updatePhase(1/hz);assert.equal(h.save.credits,60);assert.equal(c.world,h.world);assert(h.world.group.visible);assert.equal(child.group.parent,null);assert.equal(h.launches.length,1);assert.equal(h.launches[0].opts.mode,'binarySurvey');assert(binarySurveyEligible(q,12,2,MISSIONS[12].phases[2],token,c.m13ChartReceipt,chart.moons));
   const sim=new ChapterFlight();Object.assign(c,{course:{sim,draw(){},projectLocks(){return {locks:[],gate:null}}},state:'playing',input:{poll(){},pressed:new Set(),moveX:0,moveY:0,firing:false,heavyHeld:false,exitLock(){}},flightInputGuard:null,training:false,courseOpts:{mode:'binarySurvey'},audio:{sfx(){},setEngine(){},setMood(){}},renderer:{},camera:{aspect:1.6},frameRealDt:1/hz,shakeMag:0,motionReduced:()=>false,_ord:x=>String(x),window:{innerWidth:800,innerHeight:500},clamp:(x,a=-1,b=1)=>Math.max(a,Math.min(b,x))});
   vm.runInContext(slice('function fly(dt){','let world = null;'),c);c.completePhase();assert.equal(h.save.credits,60);
   let flightFrames=0;while(!sim.done&&flightFrames++<hz*120){const target=sim.target??{x:-10,y:0,s:20},dx=target.x-sim.x,dy=target.y-sim.y,ds=target.s-sim.s;c.input.moveX=c.clamp(dx*.5-sim.vx*.1);c.input.moveY=c.clamp(dy*.5-sim.vy*.1);c.input.firing=ds>Math.max(1,sim.speed*sim.speed/50+.75);c.input.heavyHeld=!c.input.firing&&!!sim.path;c.fly(1/hz);}
   assert(sim.won);assert.equal(sim.scans.length,3);assert.equal(h.save.credits,90);assert.equal(h.counts.results,1);c.completePhase();assert.equal(h.save.credits,90);console.log('M13 composed native proof',JSON.stringify({hz,qa,carFrames:frames,distance:last.car.progress,checkpoints:last.car.checkpoint,scoutCount:last.race.scouts.length,driftSeen,chart:true,scanCount:sim.scans.length,sourceRewards:90,stockLaunches}));
  }finally{if(c.carTrial)c.clearCarTrial();adapter.stop();view.dispose();c.world?.dispose();}
 }
});
