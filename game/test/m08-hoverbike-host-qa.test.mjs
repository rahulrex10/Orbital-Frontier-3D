import * as T from 'three';
import {loadM08ChapterAssets,createM08ObservatoryStation} from '../src/m08ChapterWorld.js';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MISSIONS} from '../src/story.js';import {recordM08Phase,carryM08WaveOnRetry,m08Gate,makeM08View,M08Runtime,loyaltyInput,createM08Adapter} from '../src/loyaltyRuntime.js';import {m08HoverbikeEnabled,m08HoverbikeInput,M08HoverbikeRuntime,createM08HoverbikeAdapter,M08_MEDIAN,M08_BOARDING} from '../src/m08Hoverbike.js';import {resolvePreviewSearch,enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),token=15,phase=MISSIONS[7].phases[2],opts={mode:'race',biome:1,label:'NOCTURNE BREAKOUT',proof:'exact'};
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
class NodeLoader extends GLTFLoader{constructor(){super();this.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));}}
function fixture(search='?m08Bike=1&m08Hoverbike=1',o={}){
 const run={finished:false,phaseIdx:0,creditsEarned:0,choiceOutcome:null,startT:0,score:20,shots:0,hits:0,damageTaken:0,deaths:0,kills:2,maxCombo:1,slingshots:0};const save={credits:90,choices:{ch03_shuttle:'saved_shuttle'},ranks:{},unlocked:8,started:true},els=new Map(),writes=[],panels=new Set(),classes=new Set(),launches=[],timers=[],counts={actual:0,old:0,closed:0};
 const labels=['fire','aim','heavy','lock','melee','jump','dash','swap'].map(n=>({dataset:{btn:n},span:{textContent:n},aria:n,getAttribute(){return this.aria;},setAttribute(k,v){this.aria=v;},querySelector(){return this.span;}}));const el=()=>({style:{},textContent:'',children:[],setAttribute(){},append(...x){this.children.push(...x);},remove(){panels.delete(this);}});
 const c={T,run,save,MISSIONS,missionIdx:7,runToken:token,previewSearch:resolvePreviewSearch(search),enabledRuntimeFlag,bikeTrial:null,bikeSourceRecord:null,recordM08Phase,m08Gate,makeM08View,M08Runtime,loyaltyInput,m08HoverbikeEnabled,m08HoverbikeInput,M08HoverbikeRuntime,heroModel:o.custom?{skinUpdate(){}}:{},humanVisualFamily:false,qaMissionSelect:o.qa===true,elapsed:42,
 GLTFLoader:NodeLoader,AbortController,fetch:async name=>{const b=await fs.readFile(new URL('../../web/'+name,import.meta.url));return{ok:true,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};},
 createM08HoverbikeAdapter:a=>{counts.actual++;const m=(o.make||createM08HoverbikeAdapter)(a);const close=m.close.bind(m);m.close=()=>{if(!m.closed)counts.closed++;close();};return m;},createM08Adapter:a=>{counts.old++;return createM08Adapter(a);},
 state:'playing',camera:{aspect:1.8},renderer:{setRenderTarget(){},render(){if(o.renderThrow)throw Error('render failure');}},document:{createElement:el,querySelectorAll:()=>labels,body:{append:n=>panels.add(n),classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)}}},clearDockInput(){},clearRadio(){},clearHitArcs(){},showScreen(){},show(){},updateTouchVisibility(){},motionReduced:()=>false,input:{moveX:0,moveY:0,keys:new Set(),pressed:new Set(),requestLock(){},exitLock(){},poll(){}},openPause(){c.state='paused';c.bikeTrial?.runtime.pause();},
 launchCourse:(...a)=>launches.push(a),$:id=>{if(!els.has(id))els.set(id,el());return els.get(id);},hideChoiceUI(){},missionRank:()=> 'A',RANK_BONUS:{A:180},RANK_ORDER:{A:3},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),missionLab:null,persist:()=>{if(!o.qa)writes.push(JSON.stringify(save));},pendingBooms:[],hero:{pos:{x:0,y:0,z:0}},audio:{sfx(){}},finalEncounter:null,m04Trial:null,onfootTrial:null,moonTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,m09QuietTrial:null,moonEnabled:()=>false,encounterMission:()=>null,canStartFinalEncounter:()=>false,m18SourceReceipts:[],finalEncounterAssets:{},finalSourceReceipts:[],banner(){},formatTime:String,formatRankBonus:(a,b)=>a+' '+b,playCutscene(){},setTimeout:(f,m)=>timers.push(f),
 startPhase:i=>{run.phaseIdx=i;if(i===2){if(!c.enterBikeTrial(opts,phase))c.launchCourse(false,opts);}},console:{warn(){},log(){}}
 };vm.createContext(c);for(const [a,b] of [['function clearBikeTrial()','function clearCarTrial()'],['function completePhase()','function updatePhase('],['function missionComplete(','function failMissionToTitle()']])vm.runInContext(slice(a,b),c);return{c,run,save,labels,panels,classes,writes,launches,timers,counts};
}
const wait=async p=>{for(let i=0;i<3000;i++){if(p())return;await new Promise(r=>setTimeout(r,5));}throw Error('wait timeout');};
function earn(h){h.c.completePhase();assert.equal(h.save.credits,120);h.c.completePhase();assert.equal(h.save.credits,150);assert.equal(h.run.phaseIdx,2);}
test('actual source ordered wave/boss and optional physical route via native input, no optional reward, original race handoff and result once',async()=>{const h=fixture(),c=h.c;earn(h);assert(c.bikeTrial.hoverbike);c.completePhase();assert.equal(h.save.credits,150);await wait(()=>c.bikeTrial?.adapter.state==='active');const d=c.bikeTrial,sim=d.adapter.sim;assert(h.classes.has('inM08Hoverbike'));
 for(let i=0;i<60*100&&c.bikeTrial;i++){const s=sim.snapshot(),p=c.input.pressed;p.clear();c.input.keys.clear();c.input.moveX=c.input.moveY=0;
 if(!s.awaitNeutral){
  if(s.stage==='conversation'&&i%2===0)p.add('confirm');
  else if(s.stage==='bike_route'){const b=s.bike;let target=1.55;if(b.progress<22)target=-.9;else if(b.progress>M08_MEDIAN.sStart-4&&b.progress<M08_MEDIAN.sEnd)target=1.18;else if(b.progress>125)target=.6;c.input.moveX=c.clamp((target-b.lateral)*1.4-b.vlat*.22,-1,1);c.input.moveY=1;c.input.keys.add('KeyW');}
  else if(s.stage==='bike_parked'){c.input.moveX=.5;p.add('confirm');}
  else if(s.stage==='walk_ramp'){const dx=M08_BOARDING.rampTarget[0]-s.walkX,dy=M08_BOARDING.rampTarget[1]-s.walkY;c.input.moveX=c.clamp(dx*.6-s.walkVX*.2,-1,1);c.input.moveY=c.clamp(dy*.6-s.walkVY*.2,-1,1);if(Math.hypot(dx,dy)<.55&&Math.hypot(s.walkVX,s.walkVY)<1.8)p.add('confirm');}
  else if(s.stage==='dawn_departure'){c.input.keys.add('KeyW');c.input.moveY=1;}
 }c.tickBikeTrial(1/60);}
 assert.equal(c.bikeTrial,null,JSON.stringify(sim.snapshot()));assert(sim.state.done);assert.equal(sim.state.dawnDeparted,true);assert.equal(h.launches.length,1);assert.deepEqual(h.launches[0],[false,opts,false,true]);assert.equal(h.save.credits,150);assert.equal(h.writes.length,0);assert.equal(h.counts.closed,1);assert.equal(h.panels.size,0);assert(!h.classes.has('inM08Hoverbike'));assert.equal(h.labels.find(x=>x.dataset.btn==='swap').aria,'swap');c.tickBikeTrial(.016);assert.equal(h.launches.length,1);
 c.completePhase();assert.equal(h.run.finished,true);assert.equal(h.save.credits,700);assert.equal(h.writes.length,1);assert.equal(h.save.unlocked,9);c.completePhase();assert.equal(h.writes.length,1);
});
test('stale token/finished source during load cleans without launch, paused load failure waits, pending skip and late mount clean once; QA remains transient',async()=>{
 const fake=()=>{let complete;const a={closed:false,state:'loading',sim:{reducedMotion:false,state:{stage:'conversation'}},mount:()=>new Promise(r=>complete=r),close(){this.closed=true;this.state='closed';},pause(){},step(){},peekHandoff(){return null}};return {a,finish:()=>complete({ok:true}),fail:()=>complete({ok:false})};};
 let f=fake(),h=fixture('?m08Bike=1&m08Hoverbike=1',{make:()=>f.a});earn(h);h.c.runToken++;h.c.tickBikeTrial(.016);assert.equal(h.c.bikeTrial,null);assert.equal(h.launches.length,0);f.finish();await new Promise(r=>setTimeout(r,0));assert(f.a.closed);
 f=fake();h=fixture('?m08Bike=1&m08Hoverbike=1',{make:()=>f.a});earn(h);h.c.state='paused';f.fail();await wait(()=>h.c.bikeTrial?.failed);h.c.tickBikeTrial(.016);assert.equal(h.launches.length,0);h.c.state='playing';h.c.tickBikeTrial(.016);assert.equal(h.launches.length,1);
 f=fake();h=fixture('?m08Bike=1&m08Hoverbike=1&qaMissionSelect=1',{make:()=>f.a,qa:true});earn(h);h.c.input.pressed.add('dash');h.c.tickBikeTrial(.016);assert.equal(h.launches.length,1);f.finish();await new Promise(r=>setTimeout(r,0));assert(f.a.closed);assert.equal(h.writes.length,0);assert.equal(h.save.credits,150);
 const custom=fixture('?m08Bike=1&m08Hoverbike=1',{custom:true});earn(custom);assert.equal(custom.counts.actual,0);assert.equal(custom.counts.old,1);custom.c.clearBikeTrial();
});

test('actual native C02 death checkpoint retries carry genuine C01 only; original boss completion and C03 handoff remain once',async()=>{
 for(const qa of [false,true]){
  const h=fixture('?m08Bike=1&m08Hoverbike=1'+(qa?'&qaMissionSelect=1':''),{qa}),c=h.c;
  if(qa){c.run.phaseIdx=1;c.bikeSourceRecord=recordM08Phase(null,7,0,MISSIONS[7].phases[0],c.runToken);}else c.completePhase();
  const before=h.save.credits;assert.equal(c.run.phaseIdx,1);assert.equal(c.bikeSourceRecord.waveToken,c.runToken);
  Object.assign(c,{carryM08WaveOnRetry,resetCombat(){},enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},lockedTarget:null,world:{groundHeight:()=>0},camYaw:0,camPitch:0,toast(){},hero:{stats:{maxHp:100,maxEnergy:100},pos:new T.Vector3(),vel:new T.Vector3()},});c.run.phaseStartPos=new T.Vector3();
  vm.runInContext(slice('function restartPhase(','// ---------------- mission flow'),c);
  for(let i=0;i<2;i++){const old=c.runToken,previous=c.bikeSourceRecord;c.restartPhase(true);assert.equal(c.runToken,old+1);assert.equal(c.bikeSourceRecord.waveToken,c.runToken);assert.equal(c.bikeSourceRecord.receipt,null);assert.equal(previous.waveToken,old);assert.equal(h.save.credits,before);assert.equal(h.launches.length,0);}
  c.completePhase();assert.equal(c.run.phaseIdx,2);assert.equal(h.save.credits,before+30);assert.equal(c.bikeSourceRecord.receipt.token,c.runToken);assert(c.bikeTrial?.hoverbike);c.completePhase();assert.equal(h.save.credits,before+30);c.input.pressed.add('dash');c.tickBikeTrial(.016);assert.equal(h.launches.length,1);assert.equal(h.save.credits,before+30);assert.equal(h.writes.length,0);c.tickBikeTrial(.016);assert.equal(h.launches.length,1);
 }
 const phase=MISSIONS[7].phases[1],record=recordM08Phase(null,7,0,MISSIONS[7].phases[0],15),full=recordM08Phase(record,7,1,phase,15);
 for(const [r,mi,pi,p,a,b] of [[record,6,1,phase,15,16],[record,7,0,phase,15,16],[record,7,1,{...phase,name:'wrong'},15,16],[record,7,1,phase,16,17],[record,7,1,phase,15,17],[full,7,1,phase,15,16],[null,7,1,phase,15,16]])assert.equal(carryM08WaveOnRetry(r,mi,pi,p,a,b),r);
});

test('actual physical M08 pagehide closes only physical owner; BFCache and old bike unchanged',()=>{
 const stmt=src.split('\n').find(x=>x.includes('m08HoverbikeEnabled(previewSearch)')&&x.includes("'pagehide'"));assert(stmt);
 let callback,retired=0;const c={m08HoverbikeEnabled,previewSearch:'?m08Bike=1&m08Hoverbike=1',bikeTrial:{hoverbike:true},window:{addEventListener(name,f){assert.equal(name,'pagehide');callback=f;}},clearBikeTrial(){retired++;c.bikeTrial=null;}};
 vm.runInNewContext(stmt,c);callback({persisted:true});assert.equal(retired,0);callback({persisted:false});assert.equal(retired,1);callback({persisted:false});assert.equal(retired,1);c.bikeTrial={hoverbike:false};callback({persisted:false});assert.equal(retired,1);
});

test('Independent actual native geography C01 waves, C02 boss retry then mounted C03 hoverbike, exactly one native race handoff',async()=>{
 const a=await loadM08ChapterAssets({loader:new NodeLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),w=createM08ObservatoryStation(new T.Scene(),a,{});
 const h=fixture(),c=h.c,originalStart=c.startPhase;
 try{
  Object.assign(c,{world:w,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},lockedTarget:null,camYaw:0,camPitch:0,toast(){},resetCombat(){},radio(){},carryM08WaveOnRetry,variantFor:(d,k)=>k,hostilesLabel:n=>String(n),showWaveBadge(){},setObjective(){},hero:{stats:{maxHp:100,maxEnergy:100},pos:new T.Vector3(0,.17,11),vel:new T.Vector3()},});
  c.run.phaseStartPos=c.hero.pos.clone();c.run.groupIdx=0;c.run.qaGroup=0;c.run.bossBarks=new Set();c.audio.setMood=()=>{};
  c.spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,w.groundHeight(x,z),z),hp:100,maxHp:100,dead:false,flashT:0};c.enemies.push(e);return e;};
  for(const [a,b]of [['function spawnGroup(','function startPhase('],['function startStockWave(','function startStockRescue('],['function startStockBoss(','function enemiesLeftText('],['function enemiesLeftText(','function completePhase('],['function updatePhase(','function restartPhase('],['function restartPhase(','// ---------------- mission flow']])vm.runInContext(slice(a,b),c);
  c.startPhase=(i,g=0)=>{c.run.phaseIdx=i;c.run.groupIdx=g;if(i===0)c.startStockWave(MISSIONS[7].phases[0]);else if(i===1)c.startStockBoss(MISSIONS[7].phases[1]);else originalStart(i);};
  c.startPhase(0);assert.equal(c.enemies.length,2);c.hero.pos.set(18,.17,-8);c.restartPhase(true);assert.equal(c.runToken,token+1);assert.equal(h.save.credits,90);assert.deepEqual(c.hero.pos.toArray(),[0,.17,11]);
  for(const n of [2,5]){const alive=c.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive){assert(w.supports(e.pos.x,e.pos.z,1));e.dead=true;}c.updatePhase(1/60);}
  assert.equal(c.run.phaseIdx,1);assert.equal(h.save.credits,120);assert.equal(c.run.bossRef.pos.z,-26);const wave=c.bikeSourceRecord;
  c.restartPhase(true);assert.equal(c.runToken,token+2);assert.equal(c.bikeSourceRecord.waveToken,c.runToken);assert.equal(c.bikeSourceRecord.receipt,null);assert.notEqual(c.bikeSourceRecord,wave);assert.equal(h.save.credits,120);
  c.run.bossRef.dead=true;c.run.bossRef.removeMe=true;c.updatePhase(1/60);assert.equal(c.run.phaseIdx,2);assert.equal(h.save.credits,150);assert.equal(c.bikeSourceRecord.receipt.token,c.runToken);assert(c.bikeTrial?.hoverbike);
  await wait(()=>c.bikeTrial?.adapter.state==='active');assert.equal(h.counts.actual,1);assert.equal(h.counts.old,0);c.completePhase();assert.equal(h.save.credits,150);
  // Deliberately exercise genuine actual native bike path rather than a forged
  // receipt or invoking source race completion from the optional route.
  const sim=c.bikeTrial.adapter.sim;for(let i=0;i<60*100&&c.bikeTrial;i++){const s=sim.snapshot(),p=c.input.pressed;p.clear();c.input.keys.clear();c.input.moveX=c.input.moveY=0;if(!s.awaitNeutral){
   if(s.stage==='conversation'&&i%2===0)p.add('confirm');else if(s.stage==='bike_route'){const b=s.bike;let target=1.55;if(b.progress<22)target=-.9;else if(b.progress>M08_MEDIAN.sStart-4&&b.progress<M08_MEDIAN.sEnd)target=1.18;else if(b.progress>125)target=.6;c.input.moveX=c.clamp((target-b.lateral)*1.4-b.vlat*.22,-1,1);c.input.moveY=1;c.input.keys.add('KeyW');}
   else if(s.stage==='bike_parked'){c.input.moveX=.5;p.add('confirm');}else if(s.stage==='walk_ramp'){const dx=M08_BOARDING.rampTarget[0]-s.walkX,dy=M08_BOARDING.rampTarget[1]-s.walkY;c.input.moveX=c.clamp(dx*.6-s.walkVX*.2,-1,1);c.input.moveY=c.clamp(dy*.6-s.walkVY*.2,-1,1);if(Math.hypot(dx,dy)<.55&&Math.hypot(s.walkVX,s.walkVY)<1.8)p.add('confirm');}else if(s.stage==='dawn_departure'){c.input.keys.add('KeyW');c.input.moveY=1;}}
   c.tickBikeTrial(1/60);}
  assert(sim.state.done);assert(sim.state.dawnDeparted);assert.equal(c.bikeTrial,null);assert.equal(h.launches.length,1);assert.equal(h.save.credits,150);assert.equal(h.writes.length,0);assert.equal(h.counts.closed,1);c.tickBikeTrial(.016);assert.equal(h.launches.length,1);
 }finally{c.clearBikeTrial();w.dispose();a.dispose();}
});
