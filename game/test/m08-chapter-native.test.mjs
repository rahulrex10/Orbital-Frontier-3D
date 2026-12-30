import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {webcrypto} from 'node:crypto';
import {loadM08ChapterAssets,createM08ObservatoryStation} from '../src/m08ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';
import {recordM08Phase,carryM08WaveOnRetry,m08Gate} from '../src/loyaltyRuntime.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(args={})=>loadM08ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
const bundle=await load(),scene=new T.Scene(),world=createM08ObservatoryStation(scene,bundle,{}),m=MISSIONS[7],q='?qaMissionSelect=1&shatteredOrbitPreview=1';
const vec=(x,y,z)=>new T.Vector3(x,y,z);

test('QA-only actual M08 observatory station, open aperture and authored dock references',()=>{
 assert.equal(chapterWorldReview(q,7),true);for(const s of ['', '?shatteredOrbitPreview=1','?chapterWorlds=1',q+'&chapterWorlds=0'])assert.equal(chapterWorldReview(s,7),false);
 assert.equal(world.chapterId,'M08.nocturneObservatoryDock');assert.deepEqual([world.stats.deckSides,world.stats.aperture,world.stats.upperArcs,world.stats.realDockPieces],[8,8.5,4,7]);assert.ok(world.group.getObjectByName('M08_Original_Dock_Collar_And_Six_Latches'));assert.ok(world.group.getObjectByName('M08_Original_Kestrel_Dock_Three_Backdrop'));assert.equal(world.group.getObjectByName('Citadel'),undefined);assert.ok(world.nav.clearance(0,-1)<0);
});
test('Actual standing deck raycasts and route samples across channels retain physical floor',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checked=0;for(let x=-30;x<=30;x++)for(let z=-35;z<=35;z++){if(world.nav.clearance(x,z)<.65)continue;ray.set(vec(x,1.2,z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05,[x,z,h?.point.y]);checked++;}assert.equal(checked,3078);
 for(const target of [[-18,-8],[18,-8],[0,22],[0,-26]]){const path=world.nav.findPath(0,11,...target,.65);assert.ok(path?.length>=2);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.1;j++){const t=j*.1/d,p=vec(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),orig=p.clone();world.resolveXZ(p,.45,p.y);assert.ok(orig.distanceTo(p)<.06);ray.set(vec(p.x,1.2,p.z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05);}}}
 assert.ok(cover(vec(-15,.5,-1),vec(15,.5,-1),world).t<1);
});
test('Native spawn counts, boss locations, exact source pad vectors and cooldowns preserved',()=>{
 let checks=0;for(let x=-24;x<=24;x+=4)for(let z=-32;z<=32;z+=4)if(world.nav.clearance(x,z)>=.8)for(const [kind,n]of m.phases[0].groups){const pts=world.spawnPoints(n,kind==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,n);for(const p of pts){assert.ok(world.nav.clearance(...p)>=1.8);assert.ok(Math.hypot(p[0]-x,p[1]-z)>=10);}checks++;}assert.equal(checks,336);
 for(let x=-12;x<=12;x++)assert.ok(world.nav.clearance(x,-26)>1.5);
 world.setGravPads(m.gravPads);assert.deepEqual(world.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);world.gravPads[0].cd=1;world.update(.4);assert.equal(world.gravPads[0].cd,.6);
});

test('Dense capsule hull/well/obstacle collision has no residual standing overlaps; true upper service deck has exact surface',()=>{
 let checks=0;for(let x=-35;x<=35;x+=.5)for(let z=-40;z<=40;z+=.5){const p=vec(x,.17,z);world.resolveXZ(p,.45,p.y);assert.ok(world.nav.clearance(p.x,p.z)>=.44,[x,z,p.toArray()]);checks++;}assert.equal(checks,22701);
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();for(const p of world.platforms){const x=(p.minX+p.maxX)/2,z=(p.minZ+p.maxZ)/2;assert.equal(world.groundHeight(x,z,.17),.17);assert.equal(world.groundHeight(x,z,2.65),2.65);ray.set(vec(x,4,z),vec(0,-1,0));assert.ok(Math.abs(ray.intersectObject(world.group,true)[0].point.y-2.65)<.035);}
});
test('Actual native normalized movement routes around aperture, 30/60Hz keyboard and touch',()=>{
 function axis(device,x,y){const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];}
 for(const device of ['keyboard','touch'])for(const hz of [30,60]){const p=vec(0,.17,11);function step(x,y,seconds){const d=cameraRelative(Math.PI,...axis(device,x,y));for(let i=0;i<seconds*hz;i++){p.x+=d.x*7.4/hz;p.z+=d.z*7.4/hz;world.resolveXZ(p,.45,p.y);}}step(0,1,2);assert.ok(p.z>8);step(1,0,2.5);assert.ok(p.x>12);step(0,1,4);assert.ok(p.z< -12);assert.ok(world.nav.clearance(p.x,p.z)>=.44);}
});
test('Pinned input, late cancellation, repeated entry and throwing disposal observers',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await read(n);b[80]^=1;return b;}}),/SHA/);
 let got,release;const reached=new Promise(r=>got=r),held=new Promise(r=>release=r),ac=new AbortController();let disposed=0;const pending=load({signal:ac.signal,loader:{async parseAsync(bytes){const g=await new GLTFLoader().parseAsync(bytes,'');g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));got();await held;return g;}}});await reached;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.ok(disposed);
 const s=new T.Scene(),w=createM08ObservatoryStation(s,bundle,{});w.setGravPads(m.gravPads);const old=w.gravPads.slice();let pad=0;old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>pad++);w.setGravPads(m.gravPads);assert.equal(pad,1);assert.ok(old.every(p=>!p.group.parent));
 let borrowed=0;bundle.nodes[Object.keys(bundle.nodes)[0]].traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));const meshes=w.group.children.filter(o=>o.name.startsWith('M08NativeBatch'));let n=0;meshes[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});meshes.at(-1).geometry.addEventListener('dispose',()=>n++);w.group.addEventListener('removed',()=>{throw Error('observer')});w.dispose();w.dispose();assert.equal(n,1);assert.equal(borrowed,0);assert.equal(s.children.length,0);const w2=createM08ObservatoryStation(s,bundle,{});assert.deepEqual(w2.stats,w.stats);w2.dispose();assert.equal(borrowed,0);
});
test('Actual native loadMissionWorld installs M08; missing/corrupt/disabled fallback and switch cleanup',async()=>{
 const preload=await preloadChapterGeography(q,{7:signal=>load({signal})});assert.ok(preload[7].asset);
 const host=new Function('T','MISSIONS','PALETTES','createM08ObservatoryStation','chapterWorldReview','asset',`
 let world=null,chapterGeographyFailure=null,m08StationAssets=asset,previewSearch='?qaMissionSelect=1&shatteredOrbitPreview=1',enemies=[],pendingBooms=[],lockedTarget=null,run={},marker={},templates={},threatNow=0;
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),sunDirV=new T.Vector3(),input={isTouch:true},save={settings:{ps2:false}},effects={clearBolts(){},clearTrail(){}};
 const removeEnemy=()=>{},clearPickups=()=>{},threatForMission=()=>0,applyEnvironment=()=>{},console={warn(){}};
 const buildWorld=()=>({group:new T.Group(),setReflections(){},dispose(){}});
 ${section('loadMissionWorld','resetHero')}
 return {scene,load:()=>loadMissionWorld(7),get world(){return world},get failure(){return chapterGeographyFailure},assets:x=>m08StationAssets=x,query:x=>previewSearch=x};`)(T,MISSIONS,PALETTES,createM08ObservatoryStation,chapterWorldReview,preload[7].asset);
 host.load();const w=host.world;assert.equal(w.chapterId,'M08.nocturneObservatoryDock');assert.equal(w.gravPads.length,3);assert.equal(chapterGeographyReport(q,7,w,preload[7]).status,'active');host.assets(null);host.load();assert.equal(w.group.parent,null);assert.equal(chapterGeographyReport(q,7,host.world,{reason:'unavailable'}).status,'fallback');host.assets({nodes:{}});host.load();assert.equal(host.failure,'native world construction failed');
 // An ordinary campaign now requests native terrain. Corrupt input must
 // fall back visibly, a restored asset must recover, and opt-out must unload.
 host.query('');
 host.load();
 assert.equal(host.failure,'native world construction failed');
 assert.equal(chapterGeographyReport('',7,host.world,preload[7],true,host.failure,true).status,'fallback');
 host.assets(preload[7].asset);
 host.load();
 assert.equal(host.failure,null);
 const ordinary=host.world;
 assert.equal(chapterGeographyReport('',7,ordinary,preload[7],true,null,true).status,'active');
 const optOut='?chapterWorlds=0';
 host.query(optOut);
 host.load();
 assert.equal(ordinary.group.parent,null);
 assert.equal(host.failure,null);
 assert.equal(host.world.chapterId,undefined);
 assert.equal(chapterGeographyReport(optOut,7,host.world,preload[7],true,null,true).status,'disabled');
 preload[7].asset.dispose();
 assert.match(src,/7:signal=>loadM08ChapterAssets/);assert.match(src,/m08StationAssets=chapterGeographyPreload\[7\]/);
});

test('Actual C01 wave → C02 retry → source boss receipt → actual C03 hoverbike owner gate',async()=>{
 const factory=new Function('world','MISSIONS','T','recordM08Phase','carryM08WaveOnRetry','m08Gate',`
 let missionIdx=7,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={};let finalSourceReceipts=[];const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch='?m08Bike=1',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=k=>k==='m08Bike',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=true, combatFeelEnabled=false;
 const restoredM03Choice=()=>false,restoredM04Choice=()=>false;let bikeGate=null;
 const m07DistributionTrial=null,m07DistributionEnabled=()=>false,enterM07DistributionTrial=()=>false;
 const enterM02QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
 const enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=(opts,ph)=>{bikeGate=m08Gate(previewSearch,missionIdx,run.phaseIdx,ph,bikeSourceRecord,runToken);return !!bikeGate;};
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
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get receipt(){return bikeSourceRecord},get bikeGate(){return bikeGate},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);



 const w=createM08ObservatoryStation(new T.Scene(),bundle,{}),h=factory(w,MISSIONS,T,recordM08Phase,carryM08WaveOnRetry,m08Gate);
 h.start();assert.equal(h.enemies.length,2);h.hero.pos.set(18,.17,-8);h.hero.hp=0;h.retry();assert.equal(h.token,8);assert.equal(h.hero.hp,100);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.save.credits,0);
 for(const n of [2,5]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive){assert.ok(w.nav.clearance(e.pos.x,e.pos.z)>=1.8);e.dead=true;}h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(h.receipt.waveToken,8);assert.equal(h.receipt.receipt,null);assert.equal(h.run.bossRef.pos.z,-26);h.retry();assert.equal(h.token,9);assert.equal(h.receipt.waveToken,9);assert.equal(h.receipt.receipt,null);h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);assert.ok(h.bikeGate);assert.equal(h.receipt.receipt.token,9);assert.equal(h.bikeGate.sourceReceipt,h.receipt.receipt);w.dispose();
});
test('Independent legal standing headroom and actual well hole; low bridge underside physically blocked',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checks=0;
 for(let x=-29;x<=29;x++)for(let z=-34;z<=34;z++){if(world.nav.clearance(x,z)<.65)continue;ray.set(vec(x,.4,z),vec(0,1,0));ray.far=10;assert.equal(ray.intersectObject(world.group,true).length,0,[x,z]);checks++;}
 assert.equal(checks,3078);
 // Sample the open well well away from its visible armillary instruments.
 for(const [x,z]of [[-6,-1],[6,-1],[0,-7],[0,5]]){ray.set(vec(x,1.2,z),vec(0,-1,0));ray.far=1.2;const h=ray.intersectObject(world.group,true)[0];assert(!h||Math.abs(h.point.y-.17)>.05);}
 for(const p of world.platforms){const x=(p.minX+p.maxX)/2,z=(p.minZ+p.maxZ)/2;assert(world.nav.clearance(x,z)<0);const q=vec(x,.17,z);world.resolveXZ(q,.45,q.y);assert(world.nav.clearance(q.x,q.z)>=.449999);}
});
test('Independent native jet/platform step lands from above, rejects upward tunnelling and edge pseudo-ground',()=>{
 for(const p of world.platforms){
  const x=(p.minX+p.maxX)/2,z=(p.minZ+p.maxZ)/2;
  assert.equal(world.groundHeight(x,z,2.05),.17);assert.equal(world.groundHeight(x,z,2.65),2.65);assert.equal(world.groundHeight(p.minX+.1,z,2.65),.17);
  let q=vec(x,2.4,z);world.resolvePlatformStep(q,.45,2.9,-25);world.resolveXZ(q,.45,q.y);assert.deepEqual(q.toArray(),[x,2.65,z]);assert.equal(world.groundHeight(q.x,q.z,q.y),2.65);
  q=vec(x,2.8,z);world.resolvePlatformStep(q,.45,2.4,25);world.resolveXZ(q,.45,q.y);assert(Math.hypot(q.x-x,q.z-z)>2);assert.equal(world.groundHeight(q.x,q.z,q.y),.17);
  q=vec(p.minX+.1,2.4,z);world.resolvePlatformStep(q,.45,2.9,-25);assert.equal(q.y,2.4);world.resolveXZ(q,.45,q.y);assert.equal(world.groundHeight(q.x,q.z,q.y),.17);
 }
 assert.match(src,/world\.resolvePlatformStep\?\.\(hero\.pos,\.45,prevFeetY,prevVy\);\s*world\.resolveXZ/);
});
test('Independent dense floor and high-elevation hull/well footprint with actual supported landing constraints',()=>{
 let checks=0;for(const y of [.17,.7,1.5,2.65,8])for(let x=-35;x<=35;x+=.3)for(let z=-40;z<=40;z+=.3){const p=vec(x,y,z);world.resolveXZ(p,.45,y);assert(world.supports(p.x,p.z,.45),[x,y,z,p.toArray()]);if(y===.17)assert(world.nav.clearance(p.x,p.z)>=.449999,[x,y,z,p.toArray()]);checks++;}
 assert(checks>300000);console.log('Independent M08 footprint probes',checks);
});
test('Independent malformed placement retires actual owned geometry; exact native pagehide cleanup',()=>{
 const s=new T.Scene(),id='P_MeridianRailing4',bad={...bundle,nodes:{...bundle.nodes,[id]:{traverse(){},clone(){throw Error('injected placement failure');}}}};
 let n=0;const old=T.CylinderGeometry.prototype.dispose;T.CylinderGeometry.prototype.dispose=function(){n++;return old.call(this);};
 try{assert.throws(()=>createM08ObservatoryStation(s,bad,{}),/injected placement failure/);assert.equal(s.children.length,0);assert(n>=24);}finally{T.CylinderGeometry.prototype.dispose=old;}
 const line=src.split('\n').find(l=>l.includes("if(m08StationAssets)window.addEventListener('pagehide'"));assert(line);const calls=[],ctx={world:{chapterId:'M08.nocturneObservatoryDock',dispose(){calls.push('world')}},m08StationAssets:{dispose(){calls.push('bundle')}},window:{addEventListener(_,fn){ctx.cb=fn}}};Function('ctx',`with(ctx){${line}}`)(ctx);ctx.cb({persisted:true});assert.deepEqual(calls,[]);ctx.cb({persisted:false});assert.deepEqual(calls,['world','bundle']);assert.equal(ctx.m08StationAssets,null);
});
test('Independent native M08 provenance rejects forged/copied/retired wave and boss receipts; exact retry carries no boss',()=>{
 const p=m.phases,t=41,search='?m08Bike=1&m08Hoverbike=1',fake={waveComplete:true,waveToken:t,receipt:null};
 assert.equal(recordM08Phase(fake,7,1,p[1],t),fake);assert.equal(carryM08WaveOnRetry(fake,7,1,p[1],t,t+1),fake);assert(!m08Gate(search,7,2,p[2],fake,t));
 assert.equal(recordM08Phase(null,7,0,{...p[0]},t),null);
 const w=recordM08Phase(null,7,0,p[0],t);assert.equal(recordM08Phase(w,7,1,{...p[1]},t),w);assert.equal(recordM08Phase({...w},7,1,p[1],t).receipt,null);
 const retry=carryM08WaveOnRetry(w,7,1,p[1],t,t+1);assert.equal(retry.waveToken,t+1);assert.equal(retry.receipt,null);
 assert.equal(recordM08Phase(w,7,1,p[1],t),w);assert.equal(carryM08WaveOnRetry(w,7,1,p[1],t,t+1),w);
 const full=recordM08Phase(retry,7,1,p[1],t+1);assert(full.receipt);assert(m08Gate(search,7,2,p[2],full,t+1));assert(!m08Gate(search,7,2,{...p[2]},full,t+1));assert(!m08Gate(search,7,2,p[2],{...full},t+1));assert(!m08Gate(search,7,2,p[2],{...full,receipt:{...full.receipt}},t+1));assert(!m08Gate(search,7,2,p[2],full,t));assert.equal(recordM08Phase(retry,7,1,p[1],t+1),retry);
});
