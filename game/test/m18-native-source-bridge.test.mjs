// Exercise actual native phase functions against the real geography. On v054
// this also exercises the corrected real receipt issuance/rotation and C03
// nonlethal-owner failure fallback. Rendering/actor death and mount outcomes
// are explicit fixtures; no source completion is synthesized.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM18ChapterAssets,createM18ChapterWorld} from '../src/m18ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';
import * as finale from '../src/finalePostRuntime.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
const corrected=typeof finale.canStartNonlethalFinale==='function'&&typeof finale.carryM18ReceiptsOnRetry==='function';
const assets=await loadM18ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),m=MISSIONS[17];
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','allowNonlethal',`
 let missionIdx=17,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const heroModel={skinUpdate:false,removeSkin:false};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false};
 const save={credits:0,choices:{}},missionLab=null,input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false,state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let settlements=0,presentations=0,mounts=0,postMounts=0,receiptOnMount=null;
 const missionComplete=opts=>{run.finished=true;settlements++;if(opts?.deferPresentation)return ()=>presentations++;presentations++;return null;};
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];if(!allowNonlethal)return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockReach','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${corrected?section('tickFinalEncounter','clearBikeTrial'):''}
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get presentations(){return presentations},get receipts(){return m18SourceReceipts},get mounts(){return mounts},get postMounts(){return postMounts},get receiptOnMount(){return receiptOnMount},get finalEncounter(){return finalEncounter},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),forceComplete:completePhase,failMount:()=>{if(finalEncounter)finalEncounter.failed=true;${corrected?'tickFinalEncounter(0.016);':''}}};
 `);
function waves(h){h.start();for(const count of [6,3,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,count);for(const e of alive)e.dead=true;h.update(1/60);}assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert(h.marker.visible);assert.deepEqual(h.marker.position.toArray(),[0,2.57,-42]);}
function gate(h,w){h.hero.pos.set(0,.17,-38);h.update(1/60);assert.equal(h.run.phaseIdx,1);for(let i=0;i<140&&h.run.phaseIdx===1;i++){h.hero.pos.z-=4.2/60;w.resolveXZ(h.hero.pos,.45,h.hero.pos.y);assert(w.supports(h.hero.pos.x,h.hero.pos.z,.45));h.update(1/60);}assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);assert.equal(h.marker.visible,false);}
test('exact corrected native geography with original C01 6/3/2, gate and C03 stock fallback settles once',()=>{
 const w=createM18ChapterWorld(new T.Scene(),assets,PALETTES[0]),h=factory(w,MISSIONS,T,finale,'',false);
 try{waves(h);h.retry();assert.equal(h.token,8);assert.equal(h.save.credits,30);gate(h,w);assert.equal(h.hud.objective.label,'THE HOLLOW WARDEN');assert.equal(h.run.bossRef.pos.z,-26);assert.ok(w.supports(h.run.bossRef.pos.x,-26,1.6));h.retry();assert.equal(h.token,9);assert.equal(h.enemies.length,1);assert.equal(h.save.credits,60);
 h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.presentations,1);assert.equal(h.save.credits,90);
 }finally{w.dispose();}
});
test('v054 actual native geography issues genuine source receipts, rotates on C02/C03 retry, no false C03 completion and native fallback', {skip:!corrected},()=>{
 const w=createM18ChapterWorld(new T.Scene(),assets,PALETTES[0]),q='?qaMissionSelect=1&shatteredOrbitPreview=1&m18Finale=1&m18FinaleWalk=1&m18Nonlethal=1';
 const h=factory(w,MISSIONS,T,finale,q,true);
 try{
  waves(h);assert.equal(h.receipts.length,1);assert.equal(h.receipts[0].token,7);const old=h.receipts;
  h.retry();assert.equal(h.token,8);assert.equal(h.receipts.length,1);assert.equal(h.receipts[0].token,8);assert.notEqual(h.receipts[0],old[0]);assert.equal(finale.canStartNonlethalFinale(q,17,2,h.token,h.receipts,m.phases[2]),false);
  gate(h,w);assert.equal(h.mounts,1);assert.equal(h.receipts.length,2);assert.equal(h.receiptOnMount.length,2);assert.equal(h.receipts[1].token,8);assert.ok(finale.canStartNonlethalFinale(q,17,2,h.token,h.receipts,m.phases[2]));assert.equal(h.run.bossRef,undefined);assert.equal(h.save.credits,60);assert.equal(h.settlements,0);
  h.forceComplete();assert.equal(h.save.credits,60);assert.equal(h.settlements,0); // optional scene cannot award source completion
  h.failMount();assert.equal(h.finalEncounter,null);assert.equal(h.hud.objective.label,'THE HOLLOW WARDEN');assert.equal(h.run.bossRef.pos.z,-26);assert.ok(w.supports(h.run.bossRef.pos.x,-26,1.6));assert.equal(h.receipts.length,2);assert.equal(h.save.credits,60);
  const old2=h.receipts;h.retry();assert.equal(h.token,9);assert.equal(h.receipts.length,2);assert(h.receipts.every(r=>r.token===9));assert.notEqual(h.receipts[0],old2[0]);assert.equal(h.mounts,1);assert.equal(h.enemies.length,1);
  h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.update(1/60);assert.equal(h.receipts.length,3);assert(finale.canStartPostFinale(q,17,2,9,h.receipts));assert.equal(h.settlements,1);assert.equal(h.presentations,1);assert.equal(h.postMounts,1);assert.equal(h.save.credits,90);
 }finally{w.dispose();}
});
