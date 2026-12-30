import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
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
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false,state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 let launches=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let settlements=0,presentations=0,mounts=0,postMounts=0,receiptOnMount=null,persists=0;const missionRank=()=> 'S',RANK_BONUS={S:180},RANK_ORDER={S:4};
 const missionComplete=()=>{const result=settle({deferPresentation:true});if(result)settlements++;};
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
 
 ${section('missionComplete','failMissionToTitle').replace('function missionComplete','function settle')}
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get persists(){return persists},get launches(){return launches},get receipt(){return anomalySourceReceipt},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),choose:resolveChoice,crossingComplete:completePhase};
 `);


test('Independent actual raised beam contacts are small and physically block a jet-height capsule, open center remains passable',()=>{
 const w=createM05ChapterWorld(new T.Scene(),assets,PALETTES[1]);assert.equal(w.overhead.length,48);
 const ray=new T.Raycaster(),v=(x,y,z)=>new T.Vector3(x,y,z);w.group.updateMatrixWorld(true);
 let count=0;for(const b of w.overhead){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,y=(b.bottom+b.top)/2,p=v(x,y,z),orig=p.clone();
  // Mid-beam actual vertical ray and capsule contact at its measured height.
  ray.set(v(x,b.top+.1,z),v(0,-1,0));ray.far=.5+(b.top-b.bottom);const hit=ray.intersectObject(w.group,true)[0];assert.ok(hit&&hit.point.y>=b.bottom-.01,[b,hit?.point.y]);
  w.resolveXZ(p,.45,y);assert.ok(p.distanceTo(orig)>.02,[b,p.toArray()]);count++;
 }assert.equal(count,48);
 const p=v(0,5.2,-25),old=p.clone();w.resolveXZ(p,.45,p.y);assert.ok(p.distanceTo(old)<.001);const ground=v(0,.17,-25);w.resolveXZ(ground,.45,ground.y);assert.equal(ground.z,-25);w.dispose();
});
test('Legal ground microsteps and actual visible floor/edge footprint remain safe after overhead separation',()=>{
 const w=createM05ChapterWorld(new T.Scene(),assets,PALETTES[1]);let n=0;for(let x=-27;x<=27;x+=.5)for(let z=-45;z<=31;z+=.5){if(w.nav.clearance(x,z)<.45||!w.supports(x,z,.45))continue;for(let i=0;i<16;i++){const a=i*Math.PI/8,p=new T.Vector3(x+.25*Math.cos(a),.17,z+.25*Math.sin(a));w.resolveXZ(p,.45,p.y);assert.ok(w.nav.clearance(p.x,p.z)>=.44);assert.ok(Math.hypot(p.x-x,p.z-z)<1);n++;}}assert.equal(n,173376);w.dispose();
});
test('Throwing pad/scene observers cannot strand owned geometry or stale pad state',()=>{
 const s=new T.Scene(),w=createM05ChapterWorld(s,assets,PALETTES[1]),old=w.gravPads.slice();let later=0;old[0].group.addEventListener('removed',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>later++);w.setGravPads(m.gravPads);assert.equal(later,1);assert.equal(w.gravPads.length,4);assert.ok(old.every(p=>!p.group.parent));
 const meshes=w.group.children.filter(o=>o.name.startsWith('M05_NativeBatch'));let end=0;meshes[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});meshes.at(-1).geometry.addEventListener('dispose',()=>end++);w.group.addEventListener('removed',()=>{throw Error('observer')});w.dispose();w.dispose();assert.equal(end,1);assert.equal(s.children.length,0);
});
test('Actual native fast-clear waits original timestamp choice, physical route records exact branch and advances archive once; stock unchanged',()=>{
 for(const branch of ['A','B']){
 const w=createM05ChapterWorld(new T.Scene(),assets,PALETTES[1]),h=factory(w,MISSIONS,T,finale,'?m05Anomaly=1',restoredM05Choice,m05PhaseReceipt);h.start();
 for(const n of [3,4]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.run.phaseIdx,0);assert.equal(h.run.groupIdx,1);assert.equal(h.save.credits,0);
 const path=w.nav.findPath(0,11,...m.choice['zone'+branch],.65);assert.ok(path?.length>1);for(const node of path.slice(1)){const p=h.hero.pos,d=Math.hypot(node.x-p.x,node.z-p.z);for(let i=0;i<Math.ceil(d/.12)&&h.run.phaseIdx===0;i++){const step=Math.min(.12,Math.hypot(node.x-p.x,node.z-p.z)),q=Math.atan2(node.z-p.z,node.x-p.x);p.x+=Math.cos(q)*step;p.z+=Math.sin(q)*step;w.resolveXZ(p,.45,p.y);h.update(1/60);}}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.choices[m.choice.id],m.choice['flag'+branch]);assert.deepEqual(h.receipt,m05PhaseReceipt(4,0,h.run.choiceOutcome));assert.ok(h.receipt);assert.equal(h.save.credits,m.choice['reward'+branch]+30);
 // Source crossing remains separate: actual verified native result callback.
 h.crossingComplete();assert.equal(h.run.phaseIdx,2);h.retry();assert.equal(h.save.credits,m.choice['reward'+branch]+60);
 const route=w.nav.findPath(h.hero.pos.x,h.hero.pos.z,...m.phases[2].pos,.65);assert.ok(route?.length>=2);for(const node of route.slice(1)){const p=h.hero.pos,d=Math.hypot(node.x-p.x,node.z-p.z);for(let i=0;i<Math.ceil(d/.12)&&!h.run.finished;i++){const step=Math.min(.12,Math.hypot(node.x-p.x,node.z-p.z)),q=Math.atan2(node.z-p.z,node.x-p.x);p.x+=Math.cos(q)*step;p.z+=Math.sin(q)*step;w.resolveXZ(p,.45,p.y);h.update(1/60);}}
 assert.equal(h.settlements,1);assert.equal(h.save.credits,m.choice['reward'+branch]+90+m.reward+180);assert.equal(h.persists,2);h.update(1/60);assert.equal(h.settlements,1);w.dispose();
 }
 const w=createM05ChapterWorld(new T.Scene(),assets,PALETTES[1]);w.chapterId='legacy-shared-arena';const h=factory(w,MISSIONS,T,finale,'',restoredM05Choice,m05PhaseReceipt);h.start();for(const n of [3,4]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);w.dispose();
});
