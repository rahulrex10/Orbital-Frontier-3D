import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {webcrypto} from 'node:crypto';
import {loadM07ChapterAssets,createM07ChannelWorld} from '../src/m07ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';
import {encounterMission,recordFinalSourcePhase} from '../src/finalEncounterRuntime.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(args={})=>loadM07ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
const bundle=await load(),scene=new T.Scene(),world=createM07ChannelWorld(scene,bundle,{}),m=MISSIONS[6],q='?qaMissionSelect=1&shatteredOrbitPreview=1';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
test('M07 QA native district opt-in, actual original geometry and blocked physical shafts',()=>{
 assert.equal(chapterWorldReview(q,6),true);for(const s of ['', '?shatteredOrbitPreview=1','?chapterWorlds=1',q+'&chapterWorlds=0'])assert.equal(chapterWorldReview(s,6),false);
 assert.equal(world.chapterId,'M07.copperChannels');assert.deepEqual([world.stats.channels,world.stats.shafts,world.stats.sourceRingPieces,world.stats.sourceDeckSections,world.stats.sourcePillars],[3,4,13,33,6]);assert.ok(world.group.getObjectByName('P_ValeShaftRib_outer'));assert.ok(world.group.getObjectByName('M07_Original_HollowGate_13_Pieces'));assert.equal(world.group.getObjectByName('Citadel'),undefined);
 for(const x of [-11,11])for(const z of [-13,13]){assert.ok(world.nav.clearance(x,z)<0);const p=vec(x,.17,z);world.resolveXZ(p,.45,p.y);assert.ok(world.nav.clearance(p.x,p.z)>=.44,[x,z,p.toArray()]);}
});
test('Actual standing deck raycasts and route samples across channels retain physical floor',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checked=0;for(let x=-28;x<=28;x++)for(let z=-35;z<=35;z++){if(world.nav.clearance(x,z)<.65)continue;ray.set(vec(x,1.2,z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05,[x,z,h?.point.y]);checked++;}assert.equal(checked,2851);
 for(const target of [[-22,0],[22,0],[0,-24],[-22,-24],[22,-24]]){const path=world.nav.findPath(0,11,...target,.65);assert.ok(path?.length>=2);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.1;j++){const t=j*.1/d,p=vec(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),orig=p.clone();world.resolveXZ(p,.45,p.y);assert.ok(orig.distanceTo(p)<.06);ray.set(vec(p.x,1.2,p.z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05);}}}
 assert.ok(cover(vec(0,.5,13),vec(22,.5,13),world).t<1);assert.equal(cover(vec(0,1,0),vec(22,1,0),world).t,Infinity);
});
test('Native spawn counts, boss locations, exact source pad vectors and cooldowns preserved',()=>{
 let checks=0;for(let x=-24;x<=24;x+=4)for(let z=-32;z<=32;z+=4)if(world.nav.clearance(x,z)>=.8)for(const [kind,n]of m.phases[0].groups){const pts=world.spawnPoints(n,kind==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,n);for(const p of pts){assert.ok(world.nav.clearance(...p)>=1.8);assert.ok(Math.hypot(p[0]-x,p[1]-z)>=10);}checks++;}assert.equal(checks,468);
 for(let x=-12;x<=12;x++)assert.ok(world.nav.clearance(x,-26)>1.5);
 world.setGravPads(m.gravPads);assert.deepEqual(world.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);world.gravPads[0].cd=1;world.update(.4);assert.equal(world.gravPads[0].cd,.6);
});
test('Actual normalized keyboard and touchscreen movement must use crosswalk, 30/60 Hz',()=>{
 function axis(device,x,y){const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];}
 for(const device of ['keyboard','touch'])for(const hz of [30,60]){const p=vec(0,.17,13);function step(x,y,seconds){const a=axis(device,x,y),d=cameraRelative(Math.PI,...a);for(let i=0;i<seconds*hz;i++){p.x+=d.x*7.4/hz;p.z+=d.z*7.4/hz;world.resolveXZ(p,.45,p.y);}}step(1,0,2);assert.ok(Math.abs(p.x)<6);step(0,1,1.75);assert.ok(Math.abs(p.z)<1);step(1,0,3);assert.ok(Math.abs(p.x)>19&&Math.abs(p.x)<28,[device,hz,p.toArray()]);}
});
test('Pinned input, late cancellation, repeated entry and throwing disposal observers',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await read(n);b[80]^=1;return b;}}),/SHA/);
 let got,release;const reached=new Promise(r=>got=r),held=new Promise(r=>release=r),ac=new AbortController();let disposed=0;const pending=load({signal:ac.signal,loader:{async parseAsync(bytes){const g=await new GLTFLoader().parseAsync(bytes,'');g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));got();await held;return g;}}});await reached;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.ok(disposed);
 const s=new T.Scene(),w=createM07ChannelWorld(s,bundle,{});w.setGravPads(m.gravPads);const old=w.gravPads.slice();let pad=0;old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>pad++);w.setGravPads(m.gravPads);assert.equal(pad,1);assert.ok(old.every(p=>!p.group.parent));
 let borrowed=0;bundle.nodes[Object.keys(bundle.nodes)[0]].traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));const meshes=w.group.children.filter(o=>o.name.startsWith('M07NativeBatch'));let n=0;meshes[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});meshes.at(-1).geometry.addEventListener('dispose',()=>n++);w.group.addEventListener('removed',()=>{throw Error('observer')});w.dispose();w.dispose();assert.equal(n,1);assert.equal(borrowed,0);assert.equal(s.children.length,0);const w2=createM07ChannelWorld(s,bundle,{});assert.deepEqual(w2.stats,w.stats);w2.dispose();assert.equal(borrowed,0);
});
test('Actual native loadMissionWorld installs M07; missing/corrupt/disabled fallback and switch cleanup',async()=>{
 const preload=await preloadChapterGeography(q,{6:signal=>load({signal})});assert.ok(preload[6].asset);
 const host=new Function('T','MISSIONS','PALETTES','createM07ChannelWorld','chapterWorldReview','asset',`
 let world=null,chapterGeographyFailure=null,m07ChannelAssets=asset,previewSearch='?qaMissionSelect=1&shatteredOrbitPreview=1',enemies=[],pendingBooms=[],lockedTarget=null,run={},marker={},templates={},threatNow=0;
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),sunDirV=new T.Vector3(),input={isTouch:true},save={settings:{ps2:false}},effects={clearBolts(){},clearTrail(){}};
 const removeEnemy=()=>{},clearPickups=()=>{},threatForMission=()=>0,applyEnvironment=()=>{},console={warn(){}};
 const buildWorld=()=>({group:new T.Group(),setReflections(){},dispose(){}});
 ${section('loadMissionWorld','resetHero')}
 return {scene,load:()=>loadMissionWorld(6),get world(){return world},get failure(){return chapterGeographyFailure},assets:x=>m07ChannelAssets=x,query:x=>previewSearch=x};`)(T,MISSIONS,PALETTES,createM07ChannelWorld,chapterWorldReview,preload[6].asset);
 host.load();const w=host.world;assert.equal(w.chapterId,'M07.copperChannels');assert.equal(w.gravPads.length,3);assert.equal(chapterGeographyReport(q,6,w,preload[6]).status,'active');host.assets(null);host.load();assert.equal(w.group.parent,null);assert.equal(chapterGeographyReport(q,6,host.world,{reason:'unavailable'}).status,'fallback');host.assets({nodes:{}});host.load();assert.equal(host.failure,'native world construction failed');
 // An ordinary campaign now requests native terrain. Corrupt input must
 // fall back visibly, a restored asset must recover, and opt-out must unload.
 host.query('');
 host.load();
 assert.equal(host.failure,'native world construction failed');
 assert.equal(chapterGeographyReport('',6,host.world,preload[6],true,host.failure,true).status,'fallback');
 host.assets(preload[6].asset);
 host.load();
 assert.equal(host.failure,null);
 const ordinary=host.world;
 assert.equal(chapterGeographyReport('',6,ordinary,preload[6],true,null,true).status,'active');
 const optOut='?chapterWorlds=0';
 host.query(optOut);
 host.load();
 assert.equal(ordinary.group.parent,null);
 assert.equal(host.failure,null);
 assert.equal(host.world.chapterId,undefined);
 assert.equal(chapterGeographyReport(optOut,6,host.world,preload[6],true,null,true).status,'disabled');
 preload[6].asset.dispose();
 assert.match(src,/6:signal=>loadM07ChapterAssets/);assert.match(src,/m07ChannelAssets=chapterGeographyPreload\[6\]/);
});
test('Actual native C01 wave groups, retry, exact receipt and C02 handoff preserve source authority',async()=>{
 const distribution=src.includes('recordM07Source(')?await import('../src/m07Distribution.js'):null;
 const factory=new Function('world','MISSIONS','T','encounterMission','recordFinalSourcePhase','distribution',`
 let missionIdx=6,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={};let finalSourceReceipts=[];const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch=distribution?'?m07Resonance=1&m07Distribution=1':'?m07Resonance=1',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const enabledRuntimeFlag=k=>k==='m07Resonance',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=true, combatFeelEnabled=false;
 const restoredM03Choice=()=>false,restoredM04Choice=()=>false;let m07DistributionTrial=null,m07SourceReceipt=null,m07UsedToken=null;const m07DistributionEnabled=distribution?.m07DistributionEnabled??(()=>false),recordM07Source=distribution?.recordM07Source??(()=>null);const enterM07DistributionTrial=ph=>{const gate=distribution?.m07Gate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,m07SourceReceipt,run.finished);if(gate){m07DistributionTrial={gate};return true;}return false;};const enterM02QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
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
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get receipt(){return finalSourceReceipts},get distributionReceipt(){return m07SourceReceipt},get distributionOwner(){return m07DistributionTrial},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);


 const w=createM07ChannelWorld(new T.Scene(),bundle,{}),h=factory(w,MISSIONS,T,encounterMission,recordFinalSourcePhase,distribution);
 h.start();assert.equal(h.enemies.length,5);h.hero.pos.set(-22,.17,0);h.hero.hp=0;h.retry();assert.equal(h.token,8);assert.equal(h.hero.hp,100);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.save.credits,0);
 for(const n of [5,2,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive){assert.ok(w.nav.clearance(e.pos.x,e.pos.z)>=1.8);e.dead=true;}h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(h.run.creditsEarned,30);assert.equal(h.receipt.length,1);
 if(distribution){assert.equal(h.distributionReceipt.token,8);assert.ok(h.distributionOwner?.gate);assert.equal(h.run.bossRef,undefined);}
 else {assert.equal(h.run.bossRef.pos.z,-26);assert.equal(h.hud.objective.label,'GATE SENTINEL');}
 w.dispose();
});
test('Independent dense footprint sweep corrects residual crystal/rail overlap and avoids elevated shaft edges',()=>{
 let count=0;
 for(const y of [.17,.7,1.25,8])for(let x=-30;x<=30;x+=.3)for(let z=-37;z<=37;z+=.3){
   const p=vec(x,y,z);world.resolveXZ(p,.45,y);assert(world.supports(p.x,p.z,.45),[x,y,z,p.toArray()]);
   if(y===.17)assert.ok(world.nav.clearance(p.x,p.z)>=.449999,[x,y,z,p.toArray(),world.nav.clearance(p.x,p.z)]);
   count++;
 }
 assert(count>190000);
 // Previously residual .4167m clearance after projection between crystal and rail.
 for(const z of [-32,32]){const p=vec(26.2,.17,z);world.resolveXZ(p,.45,p.y);assert(world.nav.clearance(p.x,p.z)>=.449999);}
 for(const x of [-5.95,5.95,-16.05,16.05])for(const z of [-13,13]){
  const p=vec(x,1.25,z);world.resolveXZ(p,.45,p.y);assert(world.supports(p.x,p.z,.45));
 }
 console.log('Independent exact footprint probes',count);
});
test('Independent head clearance and actual shaft absence, no invisible overhead collider omission',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let count=0;
 for(let x=-27;x<=27;x++)for(let z=-34;z<=34;z++){if(world.nav.clearance(x,z)<.65)continue;ray.set(vec(x,.4,z),vec(0,1,0));ray.far=3;
  assert.equal(ray.intersectObject(world.group,true).length,0,[x,z]);count++;
 }
 assert.equal(count,2851);
 for(const x of [-11,11])for(const z of [-13,13]){ray.set(vec(x,1.2,z),vec(0,-1,0));ray.far=1.2;assert.equal(ray.intersectObject(world.group,true).length,0);}
});
test('Independent malformed placement construction fault disposes previously allocated actual owned floor geometry',()=>{
 const s=new T.Scene(),id='P_WayfinderDeck_HollowGate_00',old=bundle.nodes[id],bad={...bundle,nodes:{...bundle.nodes,[id]:{traverse(){},clone(){throw Error('injected deck clone failure');}}}};
 let disposed=0;const original=T.BoxGeometry.prototype.dispose;T.BoxGeometry.prototype.dispose=function(){disposed++;return original.call(this);};
 try{assert.throws(()=>createM07ChannelWorld(s,bad,{}),/injected deck clone failure/);assert.equal(s.children.length,0);assert(disposed>=12);}
 finally{T.BoxGeometry.prototype.dispose=original;}
 assert.equal(bundle.nodes[id],old);
});
test('Exact M07 pagehide retires native view before session bundle and preserves BFCache',()=>{
 const line=src.split('\n').find(l=>l.includes("if(m07ChannelAssets)window.addEventListener('pagehide'"));
 assert(line);const calls=[],ctx={world:{chapterId:'M07.copperChannels',dispose(){calls.push('world')}},m07ChannelAssets:{dispose(){calls.push('bundle')}},window:{addEventListener(_,fn){ctx.cb=fn}}};
 Function('ctx',`with(ctx){${line}}`)(ctx);ctx.cb({persisted:true});assert.deepEqual(calls,[]);ctx.cb({persisted:false});assert.deepEqual(calls,['world','bundle']);assert.equal(ctx.m07ChannelAssets,null);
});
