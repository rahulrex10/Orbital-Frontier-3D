import {mountM12PeacefulFarewell} from '../src/m12PeacefulFarewell.js';
import {m06WalkGate,makeM06WalkView,mountM06Walk,m06WalkInput} from '../src/m06ShelterWalk.js';
import './nodeImageShim.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MISSIONS} from '../src/story.js';
import {shelterReceipt,shelterGate,makeShelterView,mountShelter,ShelterInteraction} from '../src/shelterDamRuntime.js';
import {mountM12Physical,m12PhysicalInput} from '../src/prototypes/shelter/runtime/m12PhysicalHost.mjs';
import {STATIONS} from '../src/prototypes/shelter/runtime/m12Physical.mjs';
import {BINDINGS as SHELTER_BINDINGS} from '../src/prototypes/shelter/runtime/asset_bindings.mjs';
import {bindActor as bindShelterActor} from '../src/prototypes/masswright/mobile/masswright-visual.mjs';
import {enabledRuntimeFlag,resolvePreviewSearch} from '../src/prototypeRegistry.js';
import {finalEncounterInput} from '../src/finalEncounterRuntime.js';
const source=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),block=source.slice(source.indexOf('function clearShelterTrial()'),source.indexOf('function clearWorkshopTrial()'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const element=()=>({children:[],style:{},textContent:'',attrs:{},append(...a){this.children.push(...a);},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},remove(){this.removed=true;},querySelector(){return this.span??={textContent:'stock'};}});
function harness(search,mi=11,fetcher,fps=30){
 const docBody=element(),classes=new Set(),buttons=['fire','aim','heavy','lock','melee','jump','dash'].map(btn=>({...element(),dataset:{btn}}));docBody.classList={add:c=>classes.add(c),remove:c=>classes.delete(c)};
 const token=51,phase=MISSIONS[mi].phases[1],orig=MISSIONS[mi].phases[0],handoffs=[],input={pressed:new Set(),keys:new Set(),moveX:0,moveY:0,isTouch:true,poll(){},requestLock(){}};
 const clearDockInput=()=>{input.pressed.clear();input.keys.clear();input.moveX=input.moveY=0;};
 const ctx=vm.createContext({shelterTrial:null,shelterUsedToken:null,previewSearch:resolvePreviewSearch(search),missionIdx:mi,run:{phaseIdx:1,finished:false},runToken:token,shelterSourceReceipt:shelterReceipt(mi,0,orig,token),state:'playing',groundHandoffGuard:false,
  MISSIONS,heroModel:{},humanVisualFamily:false,m06WalkGate,makeM06WalkView,mountM06Walk,m06WalkInput,enabledRuntimeFlag,shelterReceipt,shelterGate,makeShelterView,mountShelter,ShelterInteraction,mountM12Physical,mountM12PeacefulFarewell,m12PhysicalInput,SHELTER_BINDINGS,bindShelterActor,GLTFLoader,AbortController,console:{warn(){}},clearDockInput,clearRadio(){},clearHitArcs(){},showScreen(){},show(){},$(){return element();},updateTouchVisibility(){},input,finalEncounterInput,openPause(){ctx.state='paused';ctx.shelterTrial?.runtime?.pause();},
  camera:{aspect:.61},motionReduced:()=>false,renderer:{setRenderTarget(){},render(){}},startStockBoss:p=>handoffs.push(['boss',p]),startStockRescue:p=>handoffs.push(['rescue',p]),
  document:{body:docBody,createElement:element,querySelectorAll:()=>buttons},fetch:fetcher??(async n=>{const b=await fs.readFile(new URL('../../web/'+n,import.meta.url));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};})});
 const writes=[],save={credits:100,ranks:{},unlocked:12,started:true,choices:{}},timers=[];
 Object.assign(ctx,{save,elapsed:42,run:{phaseIdx:1,finished:false,startT:10,score:99,shots:4,hits:3,deaths:0,damageTaken:0,creditsEarned:0,kills:2,maxCombo:3,slingshots:0,choiceOutcome:null},missionRank:()=> 'A',RANK_BONUS:{A:180},RANK_ORDER:{A:3},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),missionLab:null,hideChoiceUI(){},hero:{pos:{x:0,y:0,z:0}},pendingBooms:[],formatTime:x=>String(x),formatRankBonus:(a,b)=>a+' '+b,persist:()=>writes.push(JSON.stringify(save)),audio:{sfx(){}},setTimeout:(f,ms)=>timers.push([f,ms]),playCutscene(){},finalEncounter:null,m04Trial:null,onfootTrial:null,moonTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,bikeTrial:null,encounterMission:()=>null,moonEnabled:()=>false,canStartFinalEncounter:()=>false,finalEncounterAssets:{},finalSourceReceipts:[],banner(){},startPhase:i=>{ctx.run.phaseIdx=i;ctx.enterShelterTrial(MISSIONS[mi].phases[i]);}});
 ctx.input=input;input.exitLock=()=>{};
 vm.runInContext(block,ctx);vm.runInContext(source.slice(source.indexOf('function completePhase()'),source.indexOf('function updatePhase(')),ctx);vm.runInContext(source.slice(source.indexOf('function missionComplete('),source.indexOf('function failMissionToTitle()')),ctx);
 return{ctx,phase,token,handoffs,classes,buttons,input,writes,save,timers,start:()=>ctx.enterShelterTrial(phase),tick(dt=1/fps,move=0,action){input.moveY=move;input.pressed.clear();if(action)input.pressed.add(action);ctx.tickShelterTrial(dt);},async ready(){for(let i=0;i<300;i++){if(ctx.shelterTrial?.runtime||ctx.shelterTrial?.failed)return;await wait(10);}throw Error('mount did not settle');}};
}

const search='?m12Dam=1&m12Physical=1&m12PeacefulFarewell=1';
for(const qa of [false,true])test('actual source C01 reward then physical farewell, explicit proof settles C02 + original result exactly once; '+(qa?'temporary QA, no persistent save':'normal persisted result'),async()=>{
 const h=harness(search+(qa?'&qaMissionSelect=1':''));const c=h.ctx;Object.assign(c,{qaMissionSelect:qa,SAVE_KEY:'native-campaign',localStorage:{setItem(_k,v){h.writes.push(v);}}});vm.runInContext(source.slice(source.indexOf('function persist()'),source.indexOf('// ---------------- DOM helpers')),c);c.run.phaseIdx=0;c.shelterSourceReceipt=null;c.completePhase();assert.equal(h.save.credits,130);assert.equal(c.run.phaseIdx,1);assert.equal(h.writes.length,0);await h.ready();const d=c.shelterTrial,r=d.runtime;assert(d.peaceful&&r);
 const hz=30,dt=1/hz;h.tick();const go=goal=>{let i=0;while(Math.abs(r.s-goal)>.02&&i++<hz*60){const delta=goal-r.s;h.tick(dt,Math.sign(delta)*Math.min(1,Math.abs(delta)/(2.1*dt)));assert.equal(h.writes.length,0);assert.equal(h.handoffs.length,0);}assert(Math.abs(r.s-goal)<.02);h.tick();};
 for(let i=0;i<3;i++){go(STATIONS[i]);h.tick(dt,0,'melee');for(let j=0;j<Math.ceil(hz*1.35);j++)h.tick();assert(r.data.channels[i]);}
 go(STATIONS[1]);h.tick(dt,0,'melee');assert.equal(r.stage,'jora');h.tick();go(STATIONS[0]);for(let i=0;i<4;i++){h.tick(dt,0,'melee');for(let j=0;j<hz;j++)h.tick();}
 go(STATIONS[2]);h.tick(dt,0,'melee');for(let i=0;i<hz*2;i++)h.tick();h.tick(dt,0,'melee');h.tick();go(STATIONS[1]);h.tick(dt,0,'melee');h.tick();
 assert.equal(h.save.credits,130);assert.equal(h.writes.length,0);h.tick(dt,0,'melee');assert.equal(c.shelterTrial,null);assert.equal(c.run.finished,true);assert.equal(c.run.m12PeacefulFarewell,true);assert.equal(h.save.credits,940);assert.equal(h.writes.length,qa?0:1);assert.equal(h.save.unlocked,13);assert.equal(h.handoffs.length,0);assert.equal(h.timers.length,0);c.completePhase();assert.equal(h.save.credits,940);assert.equal(h.writes.length,qa?0:1);
});
test('actual host skip or bad asset falls back to original boss without peaceful source reward or save',async()=>{
 for(const mode of ['skip','bad']){const h=harness(search,11,mode==='bad'?async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(3)}):undefined);assert(h.start());await h.ready();h.tick(1/30,0,mode==='skip'?'dash':undefined);assert.equal(h.handoffs.length,1);assert.equal(h.handoffs[0][0],'boss');assert.equal(h.save.credits,100);assert.equal(h.writes.length,0);assert(!h.ctx.run.finished);h.tick();assert.equal(h.handoffs.length,1);}
});
test('actual host throwing receipt checker still releases owner and falls back once without credits',async()=>{
 const h=harness(search);assert(h.start());await h.ready();const d=h.ctx.shelterTrial;assert(d?.runtime);d.runtime.consumeCompletion=()=>{throw Error('faulty receipt checker');};
 h.tick(1/30,0,'dash');assert.equal(h.ctx.shelterTrial,null);assert.equal(h.handoffs.length,1);assert.equal(h.handoffs[0][0],'boss');assert.equal(h.save.credits,100);assert.equal(h.writes.length,0);h.tick();assert.equal(h.handoffs.length,1);
});

test('actual host refuses wrong, stale or malformed C01 receipt, and both parent flags are mandatory',()=>{
 for(const receipt of [null,{phase:'M12.C01',runToken:50},{phase:'M06.C01',runToken:51},{phase:'M12.C02',runToken:51}]){const h=harness(search);h.ctx.shelterSourceReceipt=receipt;assert.equal(h.start(),false);assert.equal(h.ctx.shelterTrial,null);assert.equal(h.save.credits,100);assert.equal(h.writes.length,0);}
 for(const query of ['', '?m12PeacefulFarewell=1','?m12Dam=1&m12PeacefulFarewell=1'])assert(!enabledRuntimeFlag('m12PeacefulFarewell',query));
});
