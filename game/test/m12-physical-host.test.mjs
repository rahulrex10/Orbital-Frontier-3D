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
  MISSIONS,heroModel:{},humanVisualFamily:false,m06WalkGate,makeM06WalkView,mountM06Walk,m06WalkInput,enabledRuntimeFlag,shelterGate,makeShelterView,mountShelter,ShelterInteraction,mountM12Physical,m12PhysicalInput,SHELTER_BINDINGS,bindShelterActor,GLTFLoader,AbortController,console:{warn(){}},clearDockInput,clearRadio(){},clearHitArcs(){},showScreen(){},show(){},$(){return element();},updateTouchVisibility(){},input,finalEncounterInput,openPause(){ctx.state='paused';ctx.shelterTrial?.runtime?.pause();},
  camera:{aspect:.61},motionReduced:()=>false,renderer:{setRenderTarget(){},render(){}},startStockBoss:p=>handoffs.push(['boss',p]),startStockRescue:p=>handoffs.push(['rescue',p]),
  document:{body:docBody,createElement:element,querySelectorAll:()=>buttons},fetch:fetcher??(async n=>{const b=await fs.readFile(new URL('../../web/'+n,import.meta.url));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};})});
 vm.runInContext(block,ctx);return{ctx,phase,token,handoffs,classes,buttons,input,start:()=>ctx.enterShelterTrial(phase),tick(dt=1/fps,move=0,action){input.moveY=move;input.pressed.clear();if(action)input.pressed.add(action);ctx.tickShelterTrial(dt);},async ready(){for(let i=0;i<300;i++){if(ctx.shelterTrial?.runtime||ctx.shelterTrial?.failed)return;await wait(10);}throw Error('mount did not settle');}};
}
test('source default and unrelated mission unchanged; M12 physical nested explicit flag, signed input neutral mapping',async()=>{
 assert(!enabledRuntimeFlag('m12Physical',''));assert(!enabledRuntimeFlag('m12Physical','?m12Physical=1'));assert(!enabledRuntimeFlag('m12Physical','?shatteredOrbitPreview=1'));assert(enabledRuntimeFlag('m12Physical','?m12Dam=1&m12Physical=1'));
 assert.equal(m12PhysicalInput({moveY:-.85,pressed:new Set(['melee'])}).move,-.85);assert(m12PhysicalInput({pressed:new Set(['melee'])}).confirm);assert.equal(m12PhysicalInput({moveY:.03}).move,0);
 for(const search of ['', '?m12Physical=1']){let h=harness(search);assert.equal(h.start(),false);assert.equal(h.ctx.shelterTrial,null);}
 const legacy=harness('?m12Dam=1');assert(legacy.start());await legacy.ready();assert(legacy.ctx.shelterTrial.runtime instanceof ShelterInteraction);assert.equal(legacy.ctx.shelterTrial.physical,false);legacy.ctx.clearShelterTrial();
 const m06=harness('?m06Shelter=1&m12Dam=1&m12Physical=1',5);assert(m06.start());await m06.ready();assert(m06.ctx.shelterTrial.runtime instanceof ShelterInteraction);assert.equal(m06.ctx.shelterTrial.physical,false);m06.ctx.clearShelterTrial();
});
for(const [fps,human] of [[30,false],[60,false],[30,true],[60,true]])test('execute actual patched game.js host at '+fps+'fps '+(human?'human family':'legacy family')+' with real pinned GLBs: source phase, movement, gate lift, pause/cancel/retry, all channels, single Warden handoff',async()=>{
 const h=harness('?m06ShelterWalk=1&m12Dam=1&m12Physical=1',11,undefined,fps);h.ctx.humanVisualFamily=human;const fetch=h.ctx.fetch,requested=[];h.ctx.fetch=async n=>{requested.push(n);return fetch(n);};assert(h.start());await h.ready();const d=h.ctx.shelterTrial;assert(d.runtime&&!d.failed);assert(d.physical);assert(d.physicalM12&&!d.physicalM06);assert(requested.includes(human?'Verrin_v003_PosePreview.glb':'Verrin_v002_PosePreview.glb'));assert(!requested.includes(human?'Verrin_v002_PosePreview.glb':'Verrin_v003_PosePreview.glb'));assert.equal(d.mounted.actor.current,'Idle');assert.equal(h.buttons.find(b=>b.dataset.btn==='melee').querySelector().textContent,'OPERATE');
 h.tick();h.tick(1/fps,0,'melee');for(let i=0;i<fps/3;i++)h.tick();assert(d.runtime.operation);assert.match(d.marks.textContent,/OPENING/);h.tick(1/fps,0,'pause');assert.equal(h.ctx.state,'paused');assert(!d.runtime.operation);assert.deepEqual(d.runtime.data.channels,[false,false,false]);h.tick(1/fps,1,'melee');assert.deepEqual(d.runtime.data.channels,[false,false,false]);
 d.runtime.retry();h.ctx.state='playing';h.tick(1/fps,1);assert.equal(d.runtime.s,0);h.tick();h.tick(1/fps,0,'melee');h.tick(1/fps,1);assert(!d.runtime.operation);assert.equal(d.runtime.data.channels[0],false);h.tick(1/fps,0,'melee');for(let i=0;i<Math.ceil(fps*1.34);i++)h.tick();assert(d.runtime.data.channels[0]);assert.match(d.marks.textContent,/CHANNELS 1\/3/);
 function go(goal){let i=0;while(Math.abs(d.runtime.s-goal)>.02&&i++<fps*30){const delta=goal-d.runtime.s;h.tick(1/fps,Math.sign(delta)*Math.min(1,Math.abs(delta)/(2.1/fps)));assert.equal(h.handoffs.length,0,d.runtime.fault);}assert(Math.abs(d.runtime.s-goal)<.02);h.tick();}
 for(let i=1;i<=2;i++){go(STATIONS[i]);h.tick(1/fps,0,'melee');for(let j=0;j<Math.ceil(fps*1.34);j++)h.tick();assert(d.runtime.data.channels[i]);}
 assert.deepEqual(d.runtime.data.channels,[true,true,true]);go(STATIONS[1]);h.tick(1/fps,0,'melee');h.tick(1/fps,0,'melee');h.tick(1/fps,0,'melee');assert.equal(h.ctx.shelterTrial,null);assert.equal(h.handoffs.length,1);assert.equal(h.handoffs[0][0],'boss');assert.equal(h.handoffs[0][1],h.phase);assert.equal(d.mounted.controller.status().currencyDelta,0);assert.deepEqual(d.mounted.leases(),{input:false,camera:false});assert(!h.classes.has('inDockTrial'));assert.equal(h.buttons.find(b=>b.dataset.btn==='melee').querySelector().textContent,'stock');h.tick();assert.equal(h.handoffs.length,1);assert.equal(h.start(),false);
});
test('actual host failure and skip once; pending-load cancellation drops late setup without source writes',async()=>{
 const bad=harness('?m12Dam=1&m12Physical=1',11,async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(3)}));assert(bad.start());await bad.ready();assert(bad.ctx.shelterTrial.failed);bad.tick();assert.equal(bad.handoffs.length,1);assert.equal(bad.handoffs[0][1],bad.phase);bad.tick();assert.equal(bad.handoffs.length,1);
 const skip=harness('?m12Dam=1&m12Physical=1');assert(skip.start());await skip.ready();skip.tick(1/30,0,'dash');assert.equal(skip.handoffs.length,1);skip.tick();assert.equal(skip.handoffs.length,1);
 let unblock;const pending=harness('?m12Dam=1&m12Physical=1',11,()=>new Promise(r=>{unblock=()=>r({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});}));assert(pending.start());await wait(5);pending.ctx.clearShelterTrial();unblock?.();await wait(20);assert.equal(pending.ctx.shelterTrial,null);assert.equal(pending.handoffs.length,0);assert(!pending.classes.has('inDockTrial'));
});

test('combined physical ownership selects exact mission and custom avatar or failed human family never downgrades',async()=>{
 const custom=harness('?m12Dam=1&m12Physical=1');custom.ctx.heroModel.skinUpdate=()=>{};assert.equal(custom.start(),false);
 const h=harness('?m12Dam=1&m12Physical=1');h.ctx.humanVisualFamily=true;const orig=h.ctx.fetch,seen=[];h.ctx.fetch=async n=>{seen.push(n);return n==='Verrin_v003_PosePreview.glb'?{ok:true,arrayBuffer:async()=>new ArrayBuffer(3)}:orig(n)};
 assert(h.start());await h.ready();assert(h.ctx.shelterTrial.failed);assert(seen.includes('Verrin_v003_PosePreview.glb'));assert(!seen.includes('Verrin_v002_PosePreview.glb'));h.ctx.state='paused';h.tick();assert.equal(h.handoffs.length,0);h.ctx.state='playing';h.tick();assert.equal(h.handoffs.length,1);assert.equal(h.handoffs[0][1],h.phase);
 const stale=harness('?m12Dam=1&m12Physical=1');assert(stale.start());await stale.ready();stale.ctx.runToken++;stale.tick(1/30,0,'dash');assert.equal(stale.ctx.shelterTrial,null);assert.equal(stale.handoffs.length,0);
});
