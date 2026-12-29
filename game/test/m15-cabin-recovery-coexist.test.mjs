import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM15NativeAssets,createM15NativeCommunity} from '../src/m15ChapterWorld.js';import {loadM15CabinAssets,createM15CabinClosure,m15CabinGate,recordM15CabinPrior,carryM15CabinPrior,takeM15CabinInput,M15_CABIN_STANDS} from '../src/m15CabinClosure.js';import {MISSIONS} from '../src/story.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';import {homecomingReceipt,workshopGate} from '../src/roverWorkshopRuntime.js';import {m15CommunityGate,mountM15Community,m15Input,claimM15Recovery,ROUTES} from '../src/m15CommunityRuntime.js';import {enabledRuntimeFlag,resolvePreviewSearch} from '../src/prototypeRegistry.js';import * as finale from '../src/finalePostRuntime.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),loader=new GLTFLoader();loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
const a=await loadM15NativeAssets({loader,fetchAsset:get}),b=await loadM15CabinAssets({loader,fetchAsset:get}),m=MISSIONS[14],ph=m.phases[2],q='?qaMissionSelect=1&chapterWorlds=1&m15CabinClosure=1&m15Community=1&m15CommunityRecovery=1',v=(x,y,z)=>new T.Vector3(x,y,z);
test.after(()=>{a.dispose();b.dispose();});
function make(token=7,physical=false,start=[6,34]){const scene=new T.Scene(),w=createM15NativeCommunity(scene,a,{}),prior=recordM15CabinPrior(14,1,m.phases[1],token,physical?0:3,physical),gate=m15CabinGate(q,14,2,ph,token,prior,w,b,false,true),hero={pos:v(start[0],.17,start[1]),grounded:true,flight:false,deadT:-1},o=createM15CabinClosure(w,b,gate,hero.pos);scene.updateMatrixWorld(true);return{scene,w,o,hero,token,prior,end(){o.dispose();w.dispose();}};}
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function walker(f,hz,advance=()=>f.o.step(1/hz,f.hero,f.token)){const {hero,w}=f,p=hero.pos;
 function to(x,z){w.nav.invalidate();const path=w.nav.findPath(p.x,p.z,x,z,.64);assert(path?.length>=2,[p.toArray(),x,z]);for(const goal of path.slice(1)){let n=0;while(D(p,goal)>.075&&n++<hz*45){const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,k=cameraRelative(yaw,0,-1),step=Math.min(d,4.2/hz);p.x+=k.x*step;p.z+=k.z*step;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z);assert(w.supports(p.x,p.z,.45));advance();}assert(n<hz*45,[p.toArray(),goal]);}}
 return{to,advance};
}
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const workshopHost=src.slice(src.indexOf('function clearWorkshopTrial('),src.indexOf('function clearM02TerraceTrial('));
const cabinHost=src.slice(src.indexOf('function noteM15CabinRecovery('),src.indexOf('// ---------------- world / mission loading'));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','m15CabinAssets','m15CabinGate','createM15CabinClosure','takeM15CabinInput','recordM15CabinPrior','carryM15CabinPrior','homecomingReceipt','workshopGate','m15CommunityGate','mountM15Community','m15Input','claimM15Recovery','enabledRuntimeFlag','GLTFLoader','fetch',`
 let m15CabinTrial=null,m15CabinPrior=null,m15CabinRecoveryToken=null,m15CabinCommittedToken=null,m15CabinBypassed=false,workshopTrial=null,workshopSourceReceipt=null,workshopUsedToken=null; let missionIdx=14,runToken=7,elapsed=60,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null,m07ResolvedToken=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100},grounded:true,deadT:-1,flight:false};
 const heroModel={skinUpdate:false,removeSkin:false};const camera=new T.PerspectiveCamera(),humanVisualFamily=false,scene=new T.Scene(),motionReduced=()=>false,renderer={setRenderTarget(){},render(){}};
 const el=()=>({style:{},textContent:'',setAttribute(){},append(){},remove(){}}),document={createElement:el,querySelectorAll:()=>[],body:{classList:{add(){},remove(){}},append(){}}};
 const clearDockInput=()=>{input.pressed.clear();input.moveX=0;input.moveY=0;input.lookDX=0;};const openPause=()=>{state='paused';workshopTrial?.runtime?.pause();};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false,startT:0,score:10,kills:1,shots:0,hits:0,damageTaken:0,deaths:0,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:100,choices:{},ranks:{},unlocked:15,started:true},missionLab=null,input={device:'touch',pressed:new Set(),moveX:0,moveY:0,lookDX:0,exitLock(){},requestLock(){},poll(){}},qaMissionSelect=true,combatFeelEnabled=false;let state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showScreen=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=()=>{},updateTouchVisibility=()=>{},formatTime=String,formatRankBonus=String,playCutscene=()=>{},setTimeout=()=>{};
 let launches=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterMoonTrial=()=>false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const RANK_BONUS={A:180},RANK_ORDER={A:3},missionRank=()=>'A';let writes=0;const persist=()=>writes++;let mounts=0,postMounts=0,receiptOnMount=null;
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
 ${workshopHost}
 ${cabinHost}
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockReach','startStockRescue')}
 ${section('startStockRescue','startStockBoss')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle')}

 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get writes(){return writes},get o(){return m15CabinTrial?.runtime},get workshop(){return workshopTrial},tickWorkshop:tickWorkshopTrial,get prior(){return m15CabinPrior},get launches(){return launches},input,action:()=>{input.pressed.add('melee');stepM15CabinBeforeHero();input.pressed.clear();},skip:()=>{input.pressed.add('lock');stepM15CabinBeforeHero();input.pressed.clear();},clear:()=>{clearWorkshopTrial();clearM15CabinClosure();},start:(i=0)=>startPhase(i),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),complete:completePhase};
 `);





class NodeLoader extends GLTFLoader{constructor(){super();this.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));}}
const wait=async pred=>{for(let i=0;i<2000;i++){if(pred())return;await new Promise(r=>setTimeout(r,5));}throw Error('wait timeout');};
function source(w){return factory(w,MISSIONS,T,finale,resolvePreviewSearch(q),b,m15CabinGate,createM15CabinClosure,takeM15CabinInput,recordM15CabinPrior,carryM15CabinPrior,homecomingReceipt,workshopGate,m15CommunityGate,mountM15Community,m15Input,claimM15Recovery,enabledRuntimeFlag,NodeLoader,async name=>{const b=await get(name);return{ok:true,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};});}

test('actual accepted corrected C02 manual physical recovery + genuine source claim enters native C03 window and departure without repeating farewell; one original result',async()=>{
 const w=createM15NativeCommunity(new T.Scene(),a,{}),h=source(w);try{
  h.start();assert.equal(h.launches,1);h.complete();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert(h.workshop?.recovery);assert(w.beacons.every(x=>!x.group.visible));
  await wait(()=>h.workshop?.runtime||h.workshop?.failed);assert(h.workshop.runtime);const r=h.workshop.runtime,dt=1/60;
  function tick(c={}){const i=h.input;i.moveX=c.x??0;i.moveY=c.z??0;i.lookDX=c.look??0;i.pressed.clear();if(c.action)i.pressed.add('melee');if(c.assist)i.pressed.add('lock');h.tickWorkshop(dt);i.pressed.clear();}
  function walk(x,z){for(let i=0;i<60*40&&Math.hypot(x-r.p.x,z-r.p.z)>.012;i++){let dx=x-r.p.x,dz=z-r.p.z;const d=Math.hypot(dx,dz),s=Math.min(1,d/(2.35*dt));dx*=s/d;dz*=s/d;tick({x:-Math.cos(r.yaw)*dx+Math.sin(r.yaw)*dz,z:Math.sin(r.yaw)*dx+Math.cos(r.yaw)*dz});}assert(Math.hypot(x-r.p.x,z-r.p.z)<=.012,[r.stage,r.p.toArray()]);}
  tick();
  for(let stage=0;stage<5;stage++){
   assert.equal(r.stage,stage);for(const p of ROUTES[stage])walk(...p);assert(r.arrived);tick({action:true});
   if(stage===1){assert.equal(r.mode,'inspect');tick({look:.6});tick({action:true});}
   if(stage===2){for(let i=0;i<120&&r.mode==='repair';i++)tick();assert(r.repaired);}
   if(stage===3){assert.equal(r.mode,'refit');tick({action:true});assert.equal(r.mode,'refit');tick({assist:true});assert(r.refitViewed);tick({action:true});}
   if(stage===4){assert.equal(r.mode,'farewell');for(let i=0;i<180&&!r.done;i++)tick();assert(r.done);}
  }
  for(let i=0;i<6&&h.workshop;i++)tick();
  assert.equal(h.workshop,null);assert.equal(h.run.phaseIdx,2);assert.equal(h.run.rescueIdx,0);assert.equal(h.save.credits,160);assert(h.o);assert.equal(h.prior.kind,'verified-community');assert(!h.o.gliderRoot.visible);assert(w.beacons.every(x=>!x.group.visible));assert.equal(h.enemies.length,0);
  const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));
  k.to(...M15_CABIN_STANDS.lira);h.action();h.update(1/60);k.to(...M15_CABIN_STANDS.window);h.action();h.update(1/60);for(let i=0;i<60;i++)h.update(1/60);h.action();h.update(1/60);
  const s=h.o.snapshot(h.hero);assert.equal(s.stage,'observed');assert(s.priorFarewell);assert(!s.releaseStarted);assert.equal(s.glider,null);h.action();h.update(1/60);k.to(...M15_CABIN_STANDS.depart);h.action();h.update(1/60);
  assert(h.run.finished);assert.equal(h.o,undefined);assert.equal(h.save.credits,1190);assert.equal(h.writes,1);h.complete();assert.equal(h.writes,1);
 }finally{h.clear();w.dispose();}
});
test('forged C02 owner result cannot authorize C03 or pretend farewell done; real stock rescue fallback can subsequently issue distinct prior',async()=>{
 const w=createM15NativeCommunity(new T.Scene(),a,{}),h=source(w);try{
  h.start();h.complete();await wait(()=>h.workshop?.runtime||h.workshop?.failed);assert(h.workshop.runtime);h.workshop.runtime.tick=()=>({phase:m.phases[1],sourceToken:h.token,currencyDelta:0,completeSourcePhase:true,reason:'forged'});
  h.tickWorkshop(1/60);assert.equal(h.workshop,null);assert.equal(h.run.phaseIdx,1);assert.equal(h.prior,null);assert.equal(h.o,undefined);assert.equal(h.save.credits,130);assert(w.beacons.every(x=>x.group.visible));
  const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));for(const point of m.phases[1].points)k.to(...point);assert(h.o);assert.equal(h.prior.kind,'native-shelters');assert(h.o.gliderRoot.visible);assert.equal(h.save.credits,160);
 }finally{h.clear();w.dispose();}
});
