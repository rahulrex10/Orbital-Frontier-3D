import {resolvePreviewSearch,enabledRuntimeFlag} from '../src/prototypeRegistry.js';import {recordDockSourcePhase} from '../src/dockingRuntime.js';import {recordM09SourcePhase} from '../src/m09Runtime.js';import {recordM13SourceRace} from '../src/m13ChartRuntime.js';import {recordM16SourceCrossing} from '../src/m16LastGateRuntime.js';import {recordM08Phase} from '../src/loyaltyRuntime.js';import {homecomingReceipt} from '../src/roverWorkshopRuntime.js';import {shelterReceipt} from '../src/shelterDamRuntime.js';import {m11Receipt} from '../src/masswrightRuntime.js';
import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM03ChapterAssets,createM03RoadWorld,restoredM03Choice} from '../src/m03ChapterWorld.js';import {loadM03GroundAssets,createM03GroundOperation,m03GroundGate,takeM03GroundAction,recordM03GroundCrossing,carryM03GroundCrossingOnRetry} from '../src/m03GroundOperations.js';import {MISSIONS} from '../src/story.js';import {GridNav} from '../src/nav.js';import {cameraRelative} from '../src/groundOrbit.js';import * as finale from '../src/finalePostRuntime.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),loader=new GLTFLoader();loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));const a=await loadM03ChapterAssets({loader,fetchAsset:get,signal:new AbortController().signal}),b=await loadM03GroundAssets({loader,fetchAsset:get}),ph=MISSIONS[2].phases[1],c=MISSIONS[2].choice,q='?qaMissionSelect=1&m03GroundOperations=1',v=(x,y,z)=>new T.Vector3(x,y,z);
test.after(()=>{a.dispose();b.dispose();});
const receipt=k=>({id:c.id,flag:c['flag'+k],title:c['title'+k],reward:c['reward'+k]});
const save=k=>({[c.id]:c['flag'+k]});
function fixture(token=1){const s=new T.Scene(),w=createM03RoadWorld(s,a,{});w.createRelay(8,20,'Relay');const gate=m03GroundGate(q,2,1,ph,w,b,token,false,0,true),o=createM03GroundOperation(w,b,gate),hero={pos:v(0,.17,11),grounded:true,flight:false,deadT:-1};return{s,w,o,hero,token,end(){o.dispose();w.dispose();}};}
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Actual native camera-relative motion, small contact-backed steps, no
// position teleport between mechanic anchors. A* only supplies waypoints.
function walker(f,hz,advance=()=>f.o.step(1/hz,f.hero,f.token)){
 const {hero,w}=f,p=hero.pos;
 function move(target){const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);if(d<=.015)return true;const yaw=Math.atan2(dx,dz)+Math.PI,k=cameraRelative(yaw,0,-1),s=Math.min(d,4.2/hz);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z);advance();return D(target,p)<.1;}
 function to(x,z){w.nav.invalidate();const path=w.nav.findPath(p.x,p.z,x,z,.64);assert(path?.length>=2,[p.toArray(),x,z]);for(const q of path.slice(1)){let n=0;while(!move(q)&&n++<hz*25);assert(n<hz*25,[p.toArray(),q]);}}
 function follow(veh,stage){let history=[],last=null,path=[];for(let i=0;i<hz*130;i++){
    const snap=f.o.snapshot(hero);if(snap.stage!==stage)return snap;
    const pos={x:veh.c.x,z:veh.c.z};if(!last||D(last,pos)>.17){history.push(pos);last=pos;}
    // Follow the verified breadcrumb path, maintaining radius separation.
    if(D(hero.pos,pos)>veh.c.r+1.6){let goal=null;for(let j=history.length-1;j>=0;j--)if(D(history[j],pos)>veh.c.r+.85){goal=history[j];break;}
      if(i%Math.max(1,Math.round(hz*.25))===0||!path.length){w.nav.invalidate();
       if(goal&&w.nav.clearance(goal.x,goal.z)>=.65){const p=w.nav.findPath(hero.pos.x,hero.pos.z,goal.x,goal.z,.65);path=p?.slice(1)||[];}
       else path=[];
      }
      if(path.length){if(move(path[0]))path.shift();}else if(goal&&D(hero.pos,goal)>.15)move(goal);else advance();
    }else {path=[];advance();}
  }throw Error('M03 escort did not reach next physical stop '+JSON.stringify(f.o.snapshot(hero)));
 }
 return{move,to,follow,advance};
}
function play(branch,hz){const f=fixture(),{w,o,hero,token}=f,k=walker(f,hz);try{
 assert(!o.select({...receipt(branch),reward:999},save(branch)));assert(o.select(receipt(branch),save(branch)));assert(!o.select(receipt(branch==='A'?'B':'A'),save(branch==='A'?'B':'A')));
 assert(!o.action(hero));const veh=o.vehicles[branch],start=veh.config.start;
 k.to(...(branch==='A'?[-16,-5.4]:[16,-12]));assert(o.action(hero));assert(!o.action(hero));
 if(branch==='A'){
  assert.equal(o.snapshot(hero).stage,'boarding');let n=0;while(o.snapshot(hero).stage==='boarding'&&n++<hz*10)k.advance();assert.equal(o.snapshot(hero).boarded,2);assert.equal(o.snapshot(hero).stage,'escort');assert(o.crew.every(p=>p.boarded&&!p.g.visible&&p.mixer));
 }
 const before=o.snapshot(hero);o.step(1,hero,token+1);assert.deepEqual(o.snapshot(hero),before);
 let snap=k.follow(veh,'escort');
 if(branch==='B'){
  assert.equal(snap.stage,'relink',JSON.stringify({snap,hero:hero.pos.toArray()}));assert.equal(snap.stops,0);assert.equal(snap.boarded,0);
  // Walk to a physically supported side of the stopped east buoy.
  k.to(24,6.5);assert(o.action(hero));assert.equal(o.snapshot(hero).stops,1);snap=k.follow(veh,'escort');
 }
 assert.equal(snap.stage,'manifest',JSON.stringify(snap));assert(snap.distanceTravelled>30);assert(!o.claim(token,ph,receipt(branch),save(branch)));assert(!o.action(hero));
 k.to(11.5,18);assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'manifestRead');assert.equal(o.claim(token,ph,receipt(branch),save(branch)),null);assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'done');
 assert.equal(o.claim(token+1,ph,receipt(branch),save(branch)),null);const r=o.claim(token,ph,receipt(branch),save(branch));assert(r&&r.currencyDelta===0&&r.completeSourcePhase);assert.equal(r.branch,c['flag'+branch]);assert.equal(r.boarded,branch==='A'?2:0);assert.equal(r.stops,branch==='B'?1:0);assert.equal(o.claim(token,ph,receipt(branch),save(branch)),null);return{branch,hz,distance:r.distanceTravelled,elapsed:o.snapshot(hero).elapsed,end:o.snapshot(hero).vehicle};
 }finally{f.end();}}
test('actual west shuttle two humanoid boarding and escort vs east Atlas re-link route, manual 30/60 input and source receipt parity',()=>{
 const results=[];for(const branch of ['A','B'])for(const hz of [30,60])results.push(play(branch,hz));console.log('M03 physical branch results',JSON.stringify(results));assert(Math.abs(results[0].distance-results[1].distance)<1e-6);assert(Math.abs(results[2].distance-results[3].distance)<1e-6);assert.notDeepEqual(results[0].end,results[2].end);
});
test('grounded contact/action, waiting and abandonment are real failure, no timer-only progress; pause/stale token do not move',()=>{
 const f=fixture(9),{hero,o,w}=f,k=walker(f,60);try{
 assert(o.select(receipt('B'),save('B')));k.to(16,-4.1);hero.flight=true;assert(!o.action(hero));hero.flight=false;assert(o.action(hero));
 const before=o.snapshot(hero);for(let i=0;i<600;i++)o.step(1/60,hero,10);assert.deepEqual(o.snapshot(hero),before);
 // Walk away from Atlas instead of advancing it by elapsed time.
 k.to(0,15);for(let i=0;i<1200;i++)k.advance();const end=o.snapshot(hero);assert.equal(end.stage,'failed');assert.equal(end.integrity,0);assert(end.distanceTravelled<16);assert.equal(o.claim(9,ph,receipt('B'),save('B')),null);
 }finally{f.end();}});
test('gate rejects wrong source phase, missing assets, normal campaign, invalid token, native group skip; input consumption preserves movement',()=>{
 const f=fixture();try{for(const args of [[q,2,0,MISSIONS[2].phases[0],f.w,b,1,false,0,true],[q,2,1,ph,f.w,null,1,false,0,true],[q,2,1,ph,f.w,b,1,false,1,true],[q,2,1,ph,f.w,b,1,false,0,false],['?shatteredOrbitPreview=1',2,1,ph,f.w,b,1,false,0,true],[q,2,1,{...ph},f.w,b,1,false,0,true]])assert.equal(m03GroundGate(...args),null);const input={pressed:new Set(['melee','confirm','dash','fire']),moveX:.5,moveY:-.6};assert(takeM03GroundAction(input));assert.deepEqual([...input.pressed],['dash','fire']);assert.equal(input.moveX,.5);assert(!takeM03GroundAction(input));}finally{f.end();}
});
test('actual borrow/dispose ownership, late abort and invalid hash, repeated native world fallback safe',async()=>{
 const f=fixture(),old=f.w.circles.slice(),borrow=b.assets.shuttle.scene;let removed=0,owned=0,borrowed=0;borrow.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>borrowed++);});
 const cue=f.o.root.children.find(o=>o.isMesh);cue.geometry.addEventListener('dispose',()=>{owned++;throw Error('observer');});f.o.root.addEventListener('removed',()=>{removed++;throw Error('observer');});f.o.dispose();f.o.dispose();assert.equal(removed,1);assert.equal(owned,1);assert.equal(borrowed,0);assert.equal(f.w.circles.length,1);assert.equal(f.o.root.parent,null);assert(old.filter(c=>c.operationVehicle).every(c=>!f.w.circles.includes(c)));f.w.dispose();
 let first,started,resolve;const hold=new Promise(r=>resolve=r),begin=new Promise(r=>started=r),ctl=new AbortController(),pending=loadM03GroundAssets({signal:ctl.signal,fetchAsset:get,loader:{parseAsync:async(buf,path)=>{const g=await loader.parseAsync(buf,path);first=g;started();await hold;return g;}}});await begin;let disposed=0;first.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));ctl.abort();resolve();await assert.rejects(pending,/cancelled/);assert(disposed>0);
 await assert.rejects(loadM03GroundAssets({loader,fetchAsset:async n=>{const raw=await get(n);raw[60]^=1;return raw;}}),/SHA/);
});

const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const groundHost=src.slice(src.indexOf('function clearM03GroundOperation('),src.indexOf('// ---------------- world / mission loading'));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','m03GroundAssets','m03GroundGate','createM03GroundOperation','takeM03GroundAction','restoredM03Choice','helpers',`
 let m03GroundTrial=null,m03GroundCommittedToken=null,m03GroundCrossingReceipt=null;let m15CabinTrial=null;const {recordM03GroundCrossing,carryM03GroundCrossingOnRetry,recordDockSourcePhase,recordM09SourcePhase,recordM13SourceRace,recordM16SourceCrossing,recordM08Phase,homecomingReceipt,shelterReceipt,m11Receipt}=helpers||{};let dockSourceReceipts=[],m09SourceReceipts=[]; let missionIdx=2,runToken=7,elapsed=60,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null,m07ResolvedToken=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100},grounded:true,deadT:-1,flight:false};
 const heroModel={skinUpdate:false,removeSkin:false};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false,startT:0,score:10,kills:1,shots:0,hits:0,damageTaken:0,deaths:0,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:100,choices:{},ranks:{},unlocked:3,started:true},missionLab=null,input={device:'touch',pressed:new Set(),exitLock(){}},qaMissionSelect=new URLSearchParams(previewSearch).get('qaMissionSelect')==='1',combatFeelEnabled=false;let state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=()=>{},updateTouchVisibility=()=>{},formatTime=String,formatRankBonus=String,playCutscene=()=>{},setTimeout=()=>{};
 let launches=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const RANK_BONUS={A:180},RANK_ORDER={A:3},missionRank=()=>'A';let writes=0;const SAVE_KEY='orbital-frontier-shattered-orbit-v1',localStorage={setItem(k,value){if(k===SAVE_KEY){JSON.parse(value);writes++;}}};${src.match(/function persist\(\) \{[^\n]+\}/)[0]}let mounts=0,postMounts=0,receiptOnMount=null;
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
 ${groundHost}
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
 
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get writes(){return writes},get o(){return m03GroundTrial?.runtime},get launches(){return launches},input,action:()=>{input.pressed.add('melee');stepM03GroundBeforeHero();input.pressed.clear();},clear:clearM03GroundOperation,start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),complete:completePhase};
 `);



test('actual source host starts original C01 escort, records paid choice, retires branch before source reward, real retry preserves choice and missing-asset stock fallback',()=>{
 for(const query of [q,resolvePreviewSearch('?campaignProfile=production')]){const qa=new URLSearchParams(query).get('qaMissionSelect')==='1';const w=createM03RoadWorld(new T.Scene(),a,{}),h=factory(w,MISSIONS,T,finale,query,b,m03GroundGate,createM03GroundOperation,takeM03GroundAction,restoredM03Choice,{recordM03GroundCrossing,carryM03GroundCrossingOnRetry,recordDockSourcePhase,recordM09SourcePhase,recordM13SourceRace,recordM16SourceCrossing,recordM08Phase,homecomingReceipt,shelterReceipt,m11Receipt});
 try{
  h.start();assert.equal(h.run.phaseIdx,0);assert.equal(h.launches,1);assert.equal(h.o,undefined);
  // Existing C01 flight success boundary, not a synthetic ship flight test.
  h.complete();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert(h.o);assert.equal(h.enemies.length,0);
  const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));
  k.to(...c.zoneA);assert.equal(h.save.choices[c.id],c.flagA);assert.equal(h.save.credits,205);assert.equal(h.o.snapshot(h.hero).selected,'A');
  h.complete();assert.equal(h.save.credits,205);assert(!h.run.finished);const old=h.o;h.retry();assert.equal(h.token,8);assert.notEqual(h.o,old);assert.equal(h.save.credits,205);assert(h.run.choice.resolved);assert.equal(w.circles.length,5);
  h.update(1/60);assert.equal(h.o.snapshot(h.hero).selected,'A');k.to(-16,-5.4);h.action();h.update(1/60);assert.equal(h.o.snapshot(h.hero).stage,'boarding');for(let i=0;i<600&&h.o.snapshot(h.hero).stage==='boarding';i++)h.update(1/60);assert.equal(h.o.snapshot(h.hero).boarded,2);
  const snap=k.follow(h.o.vehicles.A,'escort');assert.equal(snap.stage,'manifest');k.to(11.5,18);h.action();h.update(1/60);assert.equal(h.o.snapshot(h.hero).stage,'manifestRead');assert(!h.run.finished);h.action();h.update(1/60);
  assert(!h.run.finished,'manifest final dialogue read hold must precede native result');assert.match(h.hud.objSub.textContent,/TARO.*keep the name/);h.complete();assert(!h.run.finished);for(let i=0;i<60;i++)h.update(1/60);assert(!h.run.finished);for(let i=0;i<60&&h.o;i++)h.update(1/60);
  assert(h.run.finished);assert.equal(h.o,undefined);assert.equal(w.circles.length,1);assert.equal(h.save.credits,100+30+75+30+180+180);assert.equal(h.run.creditsEarned,495);const before=h.save.credits;h.complete();assert.equal(h.save.credits,before);assert.equal(h.writes,qa?0:2);
 }finally{h.clear();w.dispose();}}
 const stockW=createM03RoadWorld(new T.Scene(),a,{}),stock=factory(stockW,MISSIONS,T,finale,q,null,m03GroundGate,createM03GroundOperation,takeM03GroundAction,restoredM03Choice);
 try{stock.start();stock.complete();assert.equal(stock.o,undefined);assert.equal(stock.enemies.length,4);assert.equal(stock.run.relayHp,420);}finally{stock.clear();stockW.dispose();}
});
test('actual Atlas source choice, separation failure and single retry, physical capacitor stop and one native settlement',()=>{
 const w=createM03RoadWorld(new T.Scene(),a,{}),h=factory(w,MISSIONS,T,finale,q,b,m03GroundGate,createM03GroundOperation,takeM03GroundAction,restoredM03Choice);
 try{
  h.start();h.complete();const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));
  k.to(...c.zoneB);assert.equal(h.save.choices[c.id],c.flagB);assert.equal(h.save.credits,220);assert.equal(h.o.snapshot(h.hero).selected,'B');
  k.to(16,-4.1);h.action();h.update(1/60);assert.equal(h.o.snapshot(h.hero).stage,'escort');
  k.to(0,15);for(let i=0;i<1800&&h.o;i++)h.update(1/60);assert.equal(h.o,undefined);assert(h.run.relayRetry>0);assert.equal(h.token,7);assert.equal(h.save.credits,220);
  h.update(.4);assert.equal(h.token,7);h.update(.51);assert.equal(h.token,8);assert(h.o);assert.equal(h.save.credits,220);assert(h.run.choice.resolved);
  h.update(1/60);assert.equal(h.o.snapshot(h.hero).selected,'B');k.to(16,-12);h.action();h.update(1/60);
  assert.equal(k.follow(h.o.vehicles.B,'escort').stage,'relink');k.to(24,6.5);h.action();h.update(1/60);assert.equal(h.o.snapshot(h.hero).stops,1);assert.equal(k.follow(h.o.vehicles.B,'escort').stage,'manifest');
  k.to(11.5,18);h.action();h.update(1/60);assert.equal(h.o.snapshot(h.hero).stage,'manifestRead');h.action();h.update(1/60);assert(!h.run.finished);assert.match(h.hud.objSub.textContent,/TARO.*keep the name/);for(let i=0;i<120&&h.o;i++)h.update(1/60);assert(h.run.finished);assert.equal(h.o,undefined);assert.equal(w.circles.length,1);assert.equal(h.save.credits,100+30+90+30+180+180);assert.equal(h.run.creditsEarned,510);h.complete();assert.equal(h.save.credits,610);
 }finally{h.clear();w.dispose();}
});

test('actual runtime fault falls back to one stock wave, preserving already-paid original choice',()=>{
 const w=createM03RoadWorld(new T.Scene(),a,{}),h=factory(w,MISSIONS,T,finale,q,b,m03GroundGate,createM03GroundOperation,takeM03GroundAction,restoredM03Choice);
 try{
  h.start();h.complete();const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));k.to(...c.zoneA);assert.equal(h.save.credits,205);h.o.step=()=>{throw Error('injected geometry fault');};h.update(1/60);assert.equal(h.o,undefined);assert.equal(w.circles.length,1);assert.equal(h.enemies.length,4);assert.equal(h.save.credits,205);assert.equal(h.save.choices[c.id],c.flagA);assert.equal(h.run.disruption.kind,'canyon_gust');assert.equal(h.run.disruption.cd,16);assert.equal(h.run.disruption.warnT,0);h.update(1/60);assert.equal(h.enemies.length,4);
 }finally{h.clear();w.dispose();}
});

test('actual cloned human skeleton bone textures release exactly once on optional operation retry/dispose, borrowed template untouched',()=>{
 const f=fixture(23),clones=new Set(),templates=new Set();for(const c of f.o.crew)c.actor.traverse(o=>{if(o.isSkinnedMesh)clones.add(o.skeleton)});for(const id of ['crewA','crewB'])b.assets[id].scene.traverse(o=>{if(o.isSkinnedMesh)templates.add(o.skeleton)});assert(clones.size>=2);assert([...clones].every(s=>!templates.has(s)));let cloneDisposed=0,templateDisposed=0;const callbacks=[];for(const s of clones){s.computeBoneTexture();const t=s.boneTexture;t.addEventListener('dispose',()=>cloneDisposed++);}for(const s of templates){s.computeBoneTexture();const t=s.boneTexture,fn=()=>templateDisposed++;t.addEventListener('dispose',fn);callbacks.push([t,fn]);}try{f.o.dispose();f.o.dispose();assert.equal(cloneDisposed,clones.size);assert.equal(templateDisposed,0);}finally{for(const [t,fn]of callbacks)t.removeEventListener('dispose',fn);f.end();}
});

test('normal production M03 gate requires real C01 brand, current token and exact native world; QA direct remains separate',()=>{const f=fixture(40),query=resolvePreviewSearch('?campaignProfile=production');try{const source=MISSIONS[2].phases[0],r=recordM03GroundCrossing(2,0,source,40);assert(!m03GroundGate(query,2,1,ph,f.w,b,40,false,0,false));assert(!m03GroundGate(query,2,1,ph,f.w,b,40,false,0,false,{...r}));assert(!m03GroundGate(query,2,1,ph,f.w,b,41,false,0,false,r));assert(m03GroundGate(query,2,1,ph,f.w,b,40,false,0,false,r));assert(!m03GroundGate(resolvePreviewSearch('?campaignProfile=production&m03GroundOperations=0'),2,1,ph,f.w,b,40,false,0,false,r));const next=carryM03GroundCrossingOnRetry(r,2,1,ph,40,41);assert(!m03GroundGate(query,2,1,ph,f.w,b,40,false,0,false,r));assert(m03GroundGate(query,2,1,ph,f.w,b,41,false,0,false,next));assert(!carryM03GroundCrossingOnRetry(next,2,0,source,41,42));assert(m03GroundGate(q,2,1,ph,f.w,b,40,false,0,true));}finally{f.end();}});
