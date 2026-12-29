import {moonEnabled} from '../src/moonSurveyRuntime.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MISSIONS} from '../src/story.js';import {shelterGate,shelterReceipt,makeShelterView} from '../src/shelterDamRuntime.js';import {m06WalkGate,mountM06Walk,makeM06WalkView,m06WalkInput} from '../src/m06ShelterWalk.js';import {enabledRuntimeFlag,resolvePreviewSearch} from '../src/prototypeRegistry.js';
import './nodeImageShim.mjs';import {loadM06NativeAssets,createM06NativeGantry} from '../src/m06ChapterWorld.js';import {PALETTES} from '../src/world.js';
const nativeAssets=await loadM06NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))}),nativeWorlds=[];
test.after(()=>{for(const w of nativeWorlds)w.dispose();nativeAssets.dispose();});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),phase=MISSIONS[5].phases[1],token=30;
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
class NodeLoader extends GLTFLoader{constructor(){super();this.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));}}
function fixture(search='?m06ShelterWalk=1',options={}){
 const physicalWorld=createM06NativeGantry(new T.Scene(),nativeAssets,PALETTES[0]);nativeWorlds.push(physicalWorld);const actualSetBeacon=physicalWorld.setBeacon;
 const labels=['fire','aim','heavy','lock','melee','jump','dash'].map(n=>({dataset:{btn:n},span:{textContent:n},aria:n,getAttribute(){return this.aria;},setAttribute(k,v){this.aria=v;},querySelector(){return this.span;}}));
 const run={finished:false,phaseIdx:0,creditsEarned:0,groupIdx:0,rescueIdx:0,choice:null,disruption:null,startT:0,score:20,shots:0,hits:0,damageTaken:0,deaths:0,kills:2,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:90,choices:{ch03_shuttle:'saved_shuttle'},ranks:{},unlocked:6,started:true},panelSet=new Set(),classes=new Set(),beacons=[],writes=[],timers=[],els=new Map(),rendered=[],counts={physical:0,survey:0,clear:0,detached:0};
 const el=()=>({style:{},textContent:'',children:[],setAttribute(){},append(...x){this.children.push(...x);},remove(){panelSet.delete(this);}});
 const ctx={run,save,MISSIONS,missionIdx:5,runToken:token,previewSearch:resolvePreviewSearch(search),enabledRuntimeFlag,shelterReceipt,shelterGate,m06WalkGate,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,bikeTrial:null,shelterSourceReceipt:null,shelterUsedToken:null,groundHandoffGuard:false,heroModel:options.custom?{skinUpdate(){}}:{},humanVisualFamily:false,
  makeM06WalkView,makeShelterView,GLTFLoader:NodeLoader,AbortController,fetch:async name=>{const b=await fs.readFile(new URL('../../web/'+name,import.meta.url));return{ok:true,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};},
  mountM06Walk:async args=>{counts.physical++;const m=await (options.mount||mountM06Walk)(args);if(m.detach){const detach=m.detach;m.detach=()=>{counts.detached++;detach();};}return m;},mountShelter:async()=>{counts.survey++;return{active:false};},ShelterInteraction:class{},
  m06WalkInput,finalEncounterInput:()=>({skip:true}),state:'playing',camera:{aspect:1.2},renderer:{setRenderTarget(){},render(s){rendered.push(s);if(options.renderThrow)throw Error('render fault');}},
  document:{createElement:el,querySelectorAll:()=>labels,body:{classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)},append:n=>panelSet.add(n)}},
  clearDockInput(){counts.clear++;},clearRadio(){},clearHitArcs(){},showScreen(){},show(){},updateTouchVisibility(){},motionReduced:()=>false,
  input:{moveX:0,moveY:0,pressed:new Set(),requestLock(){},exitLock(){},poll(){}},openPause(){ctx.state='paused';ctx.shelterTrial?.runtime?.pause();},
  world:Object.assign(physicalWorld,{setBeacon(...x){actualSetBeacon(...x);beacons.push(x);assert.equal(physicalWorld.beacons[x[0]].group.visible,!!x[3]);assert.deepEqual(physicalWorld.beacons[x[0]].group.position.toArray(),[x[1],.17,x[2]]);}}),audio:{sfx(){},setMood(){}},setObjective(){},radio(){},toast(){},enemies:[],hero:{pos:new T.Vector3()},_v1:new T.Vector3(),effects:{burst(){}},elapsed:42,
  $:id=>{if(!els.has(id))els.set(id,el());return els.get(id);},hideChoiceUI(){},missionRank:()=> 'A',RANK_BONUS:{A:180},RANK_ORDER:{A:3},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),missionLab:null,persist:()=>writes.push(JSON.stringify(save)),pendingBooms:[],formatTime:String,formatRankBonus:(a,b)=>a+' '+b,playCutscene(){},setTimeout:f=>timers.push(f),
  finalEncounter:null,m04Trial:null,onfootTrial:null,moonTrial:null,moonEnabled,encounterMission:()=>null,canStartFinalEncounter:()=>false,m18SourceReceipts:[],finalEncounterAssets:{},finalSourceReceipts:[],banner(){},startPhase:i=>{run.phaseIdx=i;if(!ctx.enterShelterTrial(MISSIONS[5].phases[i]))ctx.startStockRescue(MISSIONS[5].phases[i]);},console:{warn(){},log(){}}
 };
 vm.createContext(ctx);for(const [a,b] of [['function clearShelterTrial()','function clearWorkshopTrial()'],['function startStockRescue(ph)','function startStockBoss(ph)'],['function completePhase()','function startMission(idx,'],['function missionComplete(','function failMissionToTitle()']])vm.runInContext(slice(a,b),ctx);
 return{ctx,run,save,labels,panelSet,classes,beacons,writes,timers,counts,rendered};
}
const wait=async pred=>{for(let i=0;i<1000;i++){if(pred())return;await new Promise(r=>setTimeout(r,5));}throw Error('wait timeout');};
test('actual source receipt before entry; explicit physical branch owns only M06, default/native and old marker unchanged',async()=>{
 for(const [search,path] of [['','native'],['?shatteredOrbitPreview=0','native'],['?m06ShelterWalk=0&m06Shelter=1','survey'],['?m06ShelterWalk=1&m06Shelter=1&m12Dam=1&m12Physical=1','physical']]){
  const h=fixture(search,{mount:async()=>({active:false})}),c=h.ctx;c.run.phaseIdx=1;assert.equal(c.enterShelterTrial(phase),false);c.run.phaseIdx=0;c.completePhase();assert.equal(h.save.credits,120);assert.equal(h.run.phaseIdx,1);
  assert.equal(h.counts.physical,path==='physical'?1:0);assert.equal(h.counts.survey,path==='survey'?1:0);
  if(path!=='native'){await wait(()=>c.shelterTrial?.failed);c.tickShelterTrial(1/60);}assert.equal(h.beacons.length,3);assert.equal(h.run.rescueIdx,0);assert.equal(h.writes.length,0);assert.equal(h.save.credits,120);assert.equal(h.panelSet.size,0);
 }
 const h=fixture('?m06ShelterWalk=1',{custom:true});h.ctx.completePhase();assert.equal(h.counts.physical,0);assert.equal(h.beacons.length,3);
 assert(!enabledRuntimeFlag('m06ShelterWalk','?shatteredOrbitPreview=1'));assert(enabledRuntimeFlag('m06ShelterWalk','?m06ShelterWalk=1'));
});
test('actual live host real GLBs, guide all survivors, no phase/reward until original three source locations, one result',async()=>{
 const h=fixture(),c=h.ctx;c.completePhase();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,120);assert(h.ctx.shelterTrial.physical);assert.equal(h.beacons.length,0);c.completePhase();assert.equal(h.save.credits,120);
 await wait(()=>c.shelterTrial?.runtime);const d=c.shelterTrial,r=d.runtime;assert.equal(d.mounted.stats.bones,59);assert.equal(h.labels.find(x=>x.dataset.btn==='lock').aria,'GUIDE ASSIST');
 c.tickShelterTrial(1/60);c.input.pressed.add('lock');c.tickShelterTrial(1/60);c.input.pressed.clear();
 for(let i=0;i<60*90&&c.shelterTrial;i++)c.tickShelterTrial(1/60);assert.equal(r.status.count,3);assert.equal(c.shelterTrial,null);assert.equal(h.beacons.length,3);assert(c.groundHandoffGuard);assert.equal(h.counts.detached,1);assert.equal(h.panelSet.size,0);assert.equal(h.classes.size,0);assert.equal(h.labels.find(x=>x.dataset.btn==='lock').aria,'lock');assert.equal(h.save.credits,120);assert.equal(h.run.rescueIdx,0);assert.equal(h.writes.length,0);
 c.tickShelterTrial(1/60);assert.equal(h.beacons.length,3);c.hero.pos.set(0,0,0);c.updatePhase(.1);assert.equal(h.run.rescueIdx,0);
 for(const [x,z] of phase.points){c.hero.pos.set(x,0,z);c.updatePhase(1/60);}assert.equal(h.run.rescueIdx,3);assert.equal(h.run.finished,true);assert.equal(h.save.credits,90+30+30+260+180);assert.equal(h.writes.length,1);assert.equal(h.save.unlocked,7);assert.equal(h.save.choices.ch03_shuttle,'saved_shuttle');c.completePhase();assert.equal(h.writes.length,1);
});
test('pending skip, failed load while paused, stale source and late decode all release once without source reward',async()=>{
 let resolve;const h=fixture('?m06ShelterWalk=1',{mount:()=>new Promise(r=>resolve=r)}),c=h.ctx;c.completePhase();c.input.pressed.add('dash');c.tickShelterTrial(.016);assert.equal(h.beacons.length,3);assert.equal(h.run.rescueIdx,0);let disposed=0;resolve({active:true,detach(){disposed++;}});await wait(()=>disposed===1);assert.equal(c.shelterTrial,null);assert.equal(h.save.credits,120);assert.equal(h.writes.length,0);
 const g=fixture('?m06ShelterWalk=1',{mount:async()=>({active:false})}),k=g.ctx;k.completePhase();k.state='paused';await wait(()=>k.shelterTrial?.failed);k.tickShelterTrial(.016);assert.equal(g.beacons.length,0);k.state='playing';k.tickShelterTrial(.016);assert.equal(g.beacons.length,3);k.tickShelterTrial(.016);assert.equal(g.beacons.length,3);
 let complete;const stale=fixture('?m06ShelterWalk=1',{mount:()=>new Promise(r=>complete=r)}),u=stale.ctx;u.completePhase();u.runToken++;u.tickShelterTrial(.016);assert.equal(stale.beacons.length,0);assert.equal(u.shelterTrial,null);let late=0;complete({active:true,detach(){late++;}});await wait(()=>late===1);assert.equal(stale.save.credits,120);
});
test('actual mounted pause/retry/skip and render fault preserve source state and clean scene',async()=>{
 const h=fixture(),c=h.ctx;c.completePhase();await wait(()=>c.shelterTrial?.runtime);const r=c.shelterTrial.runtime;const p=r.p.clone();c.input.pressed.add('pause');c.tickShelterTrial(.016);assert.equal(c.state,'paused');c.input.pressed.clear();c.input.moveY=1;c.tickShelterTrial(1);assert(r.p.equals(p));r.retry();r.resume();c.state='playing';c.tickShelterTrial(.016);assert(r.p.equals(p));c.input.pressed.add('dash');c.tickShelterTrial(.016);assert.equal(h.beacons.length,3);assert.equal(h.writes.length,0);assert.equal(h.counts.detached,1);
 const z=fixture('?m06ShelterWalk=1',{renderThrow:true});z.ctx.completePhase();await wait(()=>z.ctx.shelterTrial?.runtime);z.ctx.tickShelterTrial(.016);assert.equal(z.beacons.length,3);assert.equal(z.counts.detached,1);assert.equal(z.save.credits,120);
});
test('actual frame branch is exclusive and source clock excluded; physical only enables orbit; restart pause delegates',()=>{
 assert(src.includes('if(shelterTrial){tickShelterTrial(dt);input.postUpdate();return;}'));
 assert(src.includes('(!shelterTrial||shelterTrial.physical)'));assert(src.includes('!!shelterTrial?.physical||!!workshopTrial?.physical||!!m02TerraceTrial||!!m07DistributionTrial||!!onfootTrial'));
 assert(src.includes('!!shelterTrial||!!workshopTrial'));assert(src.includes('shelterTrial?.runtime?.pause()'));assert(src.includes('shelterTrial?.runtime?.resume()'));assert(src.includes('shelterTrial.runtime?.retry()'));assert(src.includes('clearShelterTrial();clearWorkshopTrial()'));
});
test('actual M06 source gate optional native civilian quality consumes real receipt and asset mount; skip returns original rescue once',async()=>{
 const h=fixture('?m06ShelterWalk=1&m06CivilianNative=1'),c=h.ctx;c.completePhase();assert.equal(h.save.credits,120);assert.equal(h.run.phaseIdx,1);assert.equal(h.beacons.length,0);c.completePhase();assert.equal(h.save.credits,120);
 await wait(()=>c.shelterTrial?.runtime);assert.deepEqual(c.shelterTrial.mounted.stats.native.map(x=>x.native),[true,true,true]);assert.equal(c.shelterTrial.runtime.status.count,0);
 c.input.pressed.add('dash');c.tickShelterTrial(.016);assert.equal(h.beacons.length,3);assert.equal(h.run.rescueIdx,0);assert.equal(h.save.credits,120);assert.equal(h.writes.length,0);assert.equal(h.counts.detached,1);c.tickShelterTrial(.016);assert.equal(h.beacons.length,3);assert(c.groundHandoffGuard);
 for(const [x,z] of phase.points){c.hero.pos.set(x,0,z);c.updatePhase(1/60);}assert.equal(h.run.finished,true);assert.equal(h.save.credits,90+30+30+260+180);assert.equal(h.writes.length,1);c.completePhase();assert.equal(h.writes.length,1);
});
