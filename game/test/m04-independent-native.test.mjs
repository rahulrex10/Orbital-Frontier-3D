import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM04ChapterAssets,createM04GateWorld,restoredM04Choice} from '../src/m04ChapterWorld.js';
import {restoredM03Choice} from '../src/m03ChapterWorld.js';import {PALETTES} from '../src/world.js';
import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {cover} from '../src/combat.js';
import {Input} from '../src/input.js';import {cameraRelative,touchOrbitDelta,orbitStep} from '../src/groundOrbit.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),v=(x,y,z)=>new T.Vector3(x,y,z);
const load=(args={})=>loadM04ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const assets=await load(),scene=new T.Scene(),w=createM04GateWorld(scene,assets,{}),m=MISSIONS[3];

test('Independent dense standing-band terrain raycasts preserve the true central aperture',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checks=0;
 for(let x=-32;x<=32;x++)for(let z=-35;z<=35;z++){if(w.nav.clearance(x,z)<.65)continue;ray.set(v(x,1.2,z),v(0,-1,0));const hit=ray.intersectObject(w.group,true)[0];assert.ok(hit&&Math.abs(hit.point.y-.17)<.05,[x,z,hit?.point.y]);checks++;}
 assert.equal(checks,2707);assert.equal(w.boxes.filter(b=>b.ringContact).length,2);assert.ok(w.nav.clearance(0,-15)>=1.8);
 for(const x of [-4,4])for(const z of [-16,-15])assert.ok(w.nav.clearance(x,z)<.45,[x,z]);
});
test('Independent path samples to each native branch and Warden remain on actual deck',()=>{
 const ray=new T.Raycaster();for(const target of [m.choice.zoneA,m.choice.zoneB,[0,-26]]){const path=w.nav.findPath(0,11,...target,.65);assert.ok(path?.length>1);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.2;j++){const t=j*.2/d,p=v(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),orig=p.clone();w.resolveXZ(p,.45,p.y);assert.ok(orig.distanceTo(p)<.06);ray.set(v(p.x,1.2,p.z),v(0,-1,0));const h=ray.intersectObject(w.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05);}}}
});
test('Native host installs exact geometry; missing, corrupt, disabled fallbacks clean prior ownership',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');const section=src.slice(src.indexOf('function loadMissionWorld'),src.indexOf('function resetHero'));
 const host=new Function('T','MISSIONS','PALETTES','createM04GateWorld','chapterWorldReview','chapterGeographyReport','assets',`
 let world=null,chapterGeographyFailure=null,m04GateAssets=assets,previewSearch='?qaMissionSelect=1&chapterWorlds=1',enemies=[],pendingBooms=[],lockedTarget=null,run={},marker={},templates={},threatNow=0;
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),sunDirV=new T.Vector3(),input={isTouch:true},save={settings:{ps2:false}},effects={clearBolts(){},clearTrail(){}};
 const removeEnemy=()=>{},clearPickups=()=>{},threatForMission=()=>0,applyEnvironment=()=>{},console={warn(){}};
 const buildWorld=()=>({group:new T.Group(),setReflections(){},dispose(){}});
 ${section}
 return {scene,load:()=>loadMissionWorld(3),get world(){return world},get report(){return chapterGeographyReport(previewSearch,3,world,{asset:m04GateAssets,reason:m04GateAssets?null:'chapter assets unavailable'},true,chapterGeographyFailure,true)},assets:x=>m04GateAssets=x,query:x=>previewSearch=x};`)(T,MISSIONS,PALETTES,createM04GateWorld,chapterWorldReview,chapterGeographyReport,assets);
 host.load();const first=host.world;assert.equal(first.chapterId,'M04.prismGateCauseway');assert.equal(first.gravPads.length,5);host.assets(null);host.load();assert.equal(first.group.parent,null);assert.equal(host.report.status,'fallback');assert.equal(host.report.reason,'chapter assets unavailable');host.assets({...assets,gate:[]});host.load();assert.equal(host.report.status,'fallback');assert.equal(host.report.reason,'native world construction failed');
 host.query('');host.assets(assets);host.load();assert.equal(host.report.status,'active');
 host.query('?chapterWorlds=0');host.load();assert.equal(host.report.status,'disabled');
 assert.equal(host.world.chapterId,undefined);
});
test('Native late parse cancellation retires resource; disposal observers cannot strand subsequent owned items',async()=>{
 const ctl=new AbortController();let release;const pending=new Promise(r=>release=r);let arrived;const reached=new Promise(r=>arrived=r);let disposed=0;const promise=load({signal:ctl.signal,loader:{async parseAsync(b){const g=await new GLTFLoader().parseAsync(b,'');g.scene.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});arrived();await pending;return g;}}});await reached;ctl.abort();release();await assert.rejects(promise,/cancelled/);assert.ok(disposed>0);
 const world=createM04GateWorld(new T.Scene(),assets,{});world.setGravPads(m.gravPads);const old=world.gravPads.slice();let later=0;old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer');});old.at(-1).ring.geometry.addEventListener('dispose',()=>later++);world.setGravPads(m.gravPads);assert.equal(later,1);assert.equal(world.gravPads.length,5);assert.ok(old.every(p=>p.group.parent===null));
 const owned=world.group.children.filter(o=>o.name.startsWith('M04NativeBatch'));let n=0;owned[0].geometry.addEventListener('dispose',()=>{throw Error('observer');});owned.at(-1).geometry.addEventListener('dispose',()=>n++);world.group.addEventListener('removed',()=>{throw Error('observer');});world.dispose();world.dispose();assert.equal(n,1);
});
test('Actual native startPhase, physical branch, retry, Warden and settlement preserve exactly-once native results',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM04Choice','restoredM03Choice',`
 let missionIdx=3,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=true, combatFeelEnabled=false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
 const missionRank=()=> 'S', RANK_BONUS={S:180},RANK_ORDER={S:4};
 let settlements=0; const missionComplete=()=>{const out=settle({deferPresentation:true});if(out)settlements++;};
  ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle').replace('function missionComplete','function settle')}
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);

 const runPath=(h,world,target)=>{const path=world.nav.findPath(h.hero.pos.x,h.hero.pos.z,...target,.65);assert.ok(path?.length>1);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.123;j++){const t=j*.123/d;h.hero.pos.set(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t);world.resolveXZ(h.hero.pos,.45,.17);h.update(1/60);}}};
 for(const branch of ['A','B']) {
  const world=createM04GateWorld(new T.Scene(),assets,{}),h=factory(world,MISSIONS,T,restoredM04Choice,restoredM03Choice);
  h.start();assert.equal(h.enemies.length,2);runPath(h,world,m.choice['zone'+branch]);assert.equal(h.save.credits,m.choice['reward'+branch]);h.retry();assert.ok(h.run.choice.resolved);h.choose(branch==='A'?'B':'A');assert.equal(h.save.credits,m.choice['reward'+branch]);
  for(const n of [2,4]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
  assert.equal(h.run.phaseIdx,1);assert.equal(h.run.bossRef.pos.z,-26);h.retry();h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.persists,2);assert.equal(h.save.credits,m.choice['reward'+branch]+60+m.reward+180);world.dispose();
 }
});
test('Actual fast-clear native wave cannot silently skip M04 choice; stock behavior unchanged',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM04Choice','restoredM03Choice',`
 let missionIdx=3,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=true, combatFeelEnabled=false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
 const missionRank=()=> 'S', RANK_BONUS={S:180},RANK_ORDER={S:4};
 let settlements=0; const missionComplete=()=>{const out=settle({deferPresentation:true});if(out)settlements++;};
  ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle').replace('function missionComplete','function settle')}
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);

 for(const native of [true,false]){
 const world=createM04GateWorld(new T.Scene(),assets,{});if(!native)world.chapterId='legacy-shared-arena';const h=factory(world,MISSIONS,T,restoredM04Choice,restoredM03Choice);h.start();
 for(const n of [2,4]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 if(native){assert.equal(h.run.phaseIdx,0);assert.equal(h.run.groupIdx,1);assert.equal(h.save.credits,0);const path=world.nav.findPath(0,11,...m.choice.zoneB,.65);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.123;j++){const t=j*.123/d;h.hero.pos.set(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t);world.resolveXZ(h.hero.pos,.45,.17);h.update(1/60);}}assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,m.choice.rewardB+30);}
 else {assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);}world.dispose();
 }
});
