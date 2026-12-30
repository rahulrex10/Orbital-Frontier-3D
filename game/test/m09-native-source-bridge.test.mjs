import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM09NativeAssets,createM09NativeWorld} from '../src/m09ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';
import * as finale from '../src/finalePostRuntime.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
import {recordM09SourcePhase} from '../src/m09Runtime.js';import {M09_SOURCE_EVIDENCE,useM09Observatory} from '../src/m09Observatory.js';import {moonGate,moonEnabled} from '../src/moonSurveyRuntime.js';import {m09QuietGate,m09QuietRetryToken} from '../src/m09QuietDiscovery.js';
const assets=await loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),m=MISSIONS[8];
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','recordM09SourcePhase','moonEnabled','m09QuietRetryToken','moonGate','m09QuietGate',`
 let m09SourceReceipts=[],m09QuietCompletedToken=null; let missionIdx=8,runToken=7,elapsed=60,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null,m07ResolvedToken=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const heroModel={skinUpdate:false,removeSkin:false};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false,startT:0,score:10,kills:1,shots:0,hits:0,damageTaken:0,deaths:0,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:100,choices:{},ranks:{},unlocked:9,started:true},missionLab=null,input={device:'touch',exitLock(){}},qaMissionSelect=false,combatFeelEnabled=false;let state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=()=>{},updateTouchVisibility=()=>{},formatTime=String,formatRankBonus=String,playCutscene=()=>{},setTimeout=()=>{};
 let launches=0,flyby=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=(opts,ph)=>{const g=moonGate(previewSearch,missionIdx,run.phaseIdx,ph,m09SourceReceipts,runToken,run.finished);if(g){flyby++;return true;}return false;};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const RANK_BONUS={A:180},RANK_ORDER={A:3},missionRank=()=>'A';let writes=0;const persist=()=>writes++;let mounts=0,postMounts=0,receiptOnMount=null;
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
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
 
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get writes(){return writes},get receipt(){return m09SourceReceipts},get launches(){return launches},get flyby(){return flyby},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),complete:completePhase};
 `);


test('actual source C01 5/2 waves, retry, real C02 receipt and native C03 physical return to observatory',()=>{
 const w=createM09NativeWorld(new T.Scene(),assets,PALETTES[2]),h=factory(w,MISSIONS,T,finale,'?m09SurveyFlyby=1',recordM09SourcePhase,moonEnabled,m09QuietRetryToken,moonGate,m09QuietGate);
 try{
 h.start();assert.equal(h.enemies.length,5);h.retry();assert.equal(h.token,8);assert.equal(h.enemies.length,5);assert.equal(h.save.credits,100);
 for(const count of [5,2]){const es=h.enemies.filter(e=>!e.dead);assert.equal(es.length,count);for(const e of es){assert(w.supports(e.pos.x,e.pos.z,.45));e.dead=true;}h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert.deepEqual(h.receipt,[M09_SOURCE_EVIDENCE[0]]);assert.equal(h.flyby,1);assert.equal(h.launches,0);
 // Flight input and success remain tested in actual moon-survey-runtime
 // suite. This boundary injects its existing source completion only once.
 h.complete();assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,160);assert.deepEqual(h.receipt,M09_SOURCE_EVIDENCE);assert.deepEqual(h.marker.position.toArray(),[0,2.57,-42]);
 function walk(tx,tz){const p=h.hero.pos,path=w.nav.findPath(p.x,p.z,tx,tz,.8);assert(path?.length>=2);for(const t of path.slice(1))for(let i=0;i<3000&&Math.hypot(t.x-p.x,t.z-p.z)>.07&&!h.run.finished;i++){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),s=Math.min(d,4.2/60);p.x+=dx/d*s;p.z+=dz/d*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));h.update(1/60);}}
 walk(-15,-3);assert.equal(h.save.credits,160);h.retry();assert.equal(h.token,9);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.save.credits,160);
 walk(-15,-3);walk(-15,-19);walk(-15,-28);walk(0,-42);assert(h.run.finished);assert.equal(h.save.credits,100+90+380+180);assert.equal(h.writes,1);h.complete();assert.equal(h.writes,1);
 assert(useM09Observatory('?m09Observatory=1',8,2,'reach',{mode:'m09GroundProofV002'},h.receipt));
 }finally{w.dispose();assets.dispose();}
});
