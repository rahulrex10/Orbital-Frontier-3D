import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM05ChapterAssets,createM05ChapterWorld,restoredM05Choice} from '../src/m05ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';
import * as finale from '../src/finalePostRuntime.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
import {m05PhaseReceipt} from '../src/anomalyRuntime.js';
const assets=await loadM05ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),m=MISSIONS[4];
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','restoredM05Choice','m05PhaseReceipt',`
 let anomalySourceReceipt=null; let missionIdx=4,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const heroModel={skinUpdate:false,removeSkin:false};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false};
 const save={credits:0,choices:{}},missionLab=null,input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false,state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 let launches=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let settlements=0,presentations=0,mounts=0,postMounts=0,receiptOnMount=null;
 const missionComplete=opts=>{run.finished=true;settlements++;if(opts?.deferPresentation)return ()=>presentations++;presentations++;return null;};
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockReach','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get launches(){return launches},get receipt(){return anomalySourceReceipt},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),choose:resolveChoice,crossingComplete:completePhase};
 `);

for(const b of ['A','B'])test('source native M05 '+b+' choice, retry, exact wave 3/4, crossing receipt and physical archive reach',()=>{
 const w=createM05ChapterWorld(new T.Scene(),assets,PALETTES[1]),h=factory(w,MISSIONS,T,finale,'?m05Anomaly=1',restoredM05Choice,m05PhaseReceipt);
 try{
 h.start();assert.equal(h.enemies.length,3);h.choose(b);assert.equal(h.save.credits,m.choice['reward'+b]);assert(h.run.choice.resolved);
 h.retry();assert.equal(h.token,8);assert.equal(h.enemies.length,3);assert(h.run.choice.resolved);h.choose(b==='A'?'B':'A');assert.equal(h.save.credits,m.choice['reward'+b]);
 for(const count of [3,4]){const es=h.enemies.filter(e=>!e.dead);assert.equal(es.length,count);for(const e of es)e.dead=true;h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.launches,1);assert.deepEqual(h.receipt,m05PhaseReceipt(4,0,h.run.choiceOutcome));assert(h.receipt);assert.equal(h.save.credits,m.choice['reward'+b]+30);
 // A single source crossing completion callback is an explicit fixture:
 // pursuit and dogfight runtime belong to their separate owner.
 h.crossingComplete();assert.equal(h.run.phaseIdx,2);assert.deepEqual(h.marker.position.toArray(),[0,2.57,-40]);h.retry();assert.equal(h.token,9);assert.equal(h.save.credits,m.choice['reward'+b]+60);
 h.hero.pos.set(0,.17,-36);h.update(1/60);assert.equal(h.run.finished,false);
 for(let j=0;j<100&&!h.run.finished;j++){h.hero.pos.z-=4.2/60;w.resolveXZ(h.hero.pos,.45,h.hero.pos.y);assert(w.supports(h.hero.pos.x,h.hero.pos.z,.45));h.update(1/60);}
 assert.equal(h.settlements,1);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.save.credits,m.choice['reward'+b]+90);
 }finally{w.dispose();}
});
