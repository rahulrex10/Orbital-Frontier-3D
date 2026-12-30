import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {webcrypto} from 'node:crypto';
import {loadM01ChapterAssets,createM01NocturneDistrict} from '../src/m01ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';
import {recordDockSourcePhase,canStartDockTrial} from '../src/dockingRuntime.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(args={})=>loadM01ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
const bundle=await load(),scene=new T.Scene(),world=createM01NocturneDistrict(scene,bundle,{}),m=MISSIONS[0],q='?qaMissionSelect=1&shatteredOrbitPreview=1';
const vec=(x,y,z)=>new T.Vector3(x,y,z);


test('Actual Nocturne archive district QA-only, source opening guard, gate and deliberate urban dogleg',()=>{
 assert.equal(chapterWorldReview(q,0),true);for(const s of ['', '?shatteredOrbitPreview=1','?chapterWorlds=1',q+'&chapterWorlds=0'])assert.equal(chapterWorldReview(s,0),false);
 assert.equal(world.chapterId,'M01.nocturneArchiveEscape');assert.deepEqual([world.stats.streetLinks,world.stats.districtTowers,world.stats.gatePosts,world.stats.gantries],[11,8,2,3]);assert.ok(world.group.getObjectByName('M01_Original_North_Archive_Gate'));assert.ok(world.group.getObjectByName('M01_Archive_Records_Terminal'));assert.ok(world.group.getObjectByName('M01_Dock_Three_Distant_Original_Collar'));assert.equal(world.group.getObjectByName('Citadel'),undefined);assert.equal(world.stats.nocturneLandmarks,1);assert.ok(world.group.getObjectByName('M01_Original_Distant_Nocturne_City_Landmark'));
 for(const [x,z]of [[0,11],m.phases[0].openingGuard,m.phases[1].pos,...m.gravPads.map(p=>p.slice(0,2))])assert.ok(world.nav.clearance(x,z)>=1.4);
 assert.ok(world.nav.clearance(0,-11)<0);const route=world.nav.findPath(0,11,...m.phases[1].pos,.65);assert.ok(route.length>=4);assert.ok(route.some(p=>Math.abs(p.x)>7));assert.equal(cover(vec(0,1,7),vec(0,1,-17),world).t<1,true);
});
test('Actual standing floor raycasts and both physically navigable service alleys; no fictitious gate or floor',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checked=0;for(let x=-30;x<=30;x++)for(let z=-43;z<=35;z++){if(world.nav.clearance(x,z)<.65)continue;ray.set(vec(x,1.2,z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05,[x,z,h?.point.y]);checked++;}assert.equal(checked,3016);
 for(const target of [[-14,0],[14,0],[-12,-24],[14,-17],[0,-38]]){const path=world.nav.findPath(0,11,...target,.65);assert.ok(path?.length>=2);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.12;j++){const t=j*.12/d,p=vec(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),orig=p.clone();world.resolveXZ(p,.45,p.y);assert.ok(orig.distanceTo(p)<.06);ray.set(vec(p.x,1.2,p.z),vec(0,-1,0));const h=ray.intersectObject(world.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.17)<.05);}}}
});
test('Native exact 1/2/3 wave capacity and source pads unchanged; actual gate opening standing clearance',()=>{
 let n=0;for(let x=-28;x<=28;x+=4)for(let z=-40;z<=32;z+=4)if(world.nav.clearance(x,z)>=.8)for(const [k,c]of m.phases[0].groups){const pts=world.spawnPoints(c,k==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,c);for(const p of pts){assert.ok(world.nav.clearance(...p)>=1.8);assert.ok(Math.hypot(p[0]-x,p[1]-z)>=10);}n++;}assert.equal(n,543);
 world.setGravPads(m.gravPads);assert.deepEqual(world.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);world.gravPads[0].cd=1;world.update(.4);assert.equal(world.gravPads[0].cd,.6);
 assert.ok(world.nav.clearance(0,-38)>2.5);for(const b of world.boxes.filter(x=>x.gatePost)){const p=vec((b.minX+b.maxX)/2,.17,-38);world.resolveXZ(p,.45,p.y);assert.ok(world.nav.clearance(p.x,p.z)>=.44);}
});
test('206416 legal capsule microsteps converge and actual keyboard/touch source input moves around terminal at 30/60Hz',()=>{
 let cnt=0;for(let x=-29;x<=29;x+=.5)for(let z=-42;z<=34;z+=.5){if(world.nav.clearance(x,z)<.45)continue;for(let a=0;a<16;a++){const theta=a*Math.PI/8,p=vec(x+.25*Math.cos(theta),.17,z+.25*Math.sin(theta));world.resolveXZ(p,.45,p.y);assert.ok(world.nav.clearance(p.x,p.z)>=.44,[x,z,p.toArray()]);cnt++;}}assert.equal(cnt,206416);
 function axis(device,x,y){const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];}
 for(const device of ['keyboard','touch'])for(const hz of [30,60]){const p=vec(0,.17,11);function step(x,y,seconds){const d=cameraRelative(Math.PI,...axis(device,x,y));for(let i=0;i<seconds*hz;i++){p.x+=d.x*7.4/hz;p.z+=d.z*7.4/hz;world.resolveXZ(p,.45,p.y);}}step(0,1,4);assert.ok(p.z>-7);step(1,0,1.8);assert.ok(Math.abs(p.x)>6);step(0,1,2);assert.ok(p.z<-12,[device,hz,p.toArray()]);assert.ok(world.nav.clearance(p.x,p.z)>=.44);}
});
test('Pinned input, late cancellation, repeated entry and throwing disposal observers',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await read(n);b[80]^=1;return b;}}),/SHA/);
 let got,release;const reached=new Promise(r=>got=r),held=new Promise(r=>release=r),ac=new AbortController();let disposed=0;const pending=load({signal:ac.signal,loader:{async parseAsync(bytes){const g=await new GLTFLoader().parseAsync(bytes,'');g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));got();await held;return g;}}});await reached;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.ok(disposed);
 const s=new T.Scene(),w=createM01NocturneDistrict(s,bundle,{});w.setGravPads(m.gravPads);const old=w.gravPads.slice();let pad=0;old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>pad++);w.setGravPads(m.gravPads);assert.equal(pad,1);assert.ok(old.every(p=>!p.group.parent));
 let borrowed=0;bundle.nodes[Object.keys(bundle.nodes)[0]].traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));const meshes=w.group.children.filter(o=>o.name.startsWith('M01NativeStreetBatch'));let n=0;meshes[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});meshes.at(-1).geometry.addEventListener('dispose',()=>n++);w.group.addEventListener('removed',()=>{throw Error('observer')});w.dispose();w.dispose();assert.equal(n,1);assert.equal(borrowed,0);assert.equal(s.children.length,0);const w2=createM01NocturneDistrict(s,bundle,{});assert.deepEqual(w2.stats,w.stats);w2.dispose();assert.equal(borrowed,0);
});
test('Actual native loadMissionWorld installs M01; missing/corrupt/disabled fallback and switch cleanup',async()=>{
 const preload=await preloadChapterGeography(q,{0:signal=>load({signal})});assert.ok(preload[0].asset);
 const host=new Function('T','MISSIONS','PALETTES','createM01NocturneDistrict','chapterWorldReview','asset',`
 let world=null,chapterGeographyFailure=null,m01DistrictAssets=asset,previewSearch='?qaMissionSelect=1&shatteredOrbitPreview=1',enemies=[],pendingBooms=[],lockedTarget=null,run={},marker={},templates={},threatNow=0;
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),sunDirV=new T.Vector3(),input={isTouch:true},save={settings:{ps2:false}},effects={clearBolts(){},clearTrail(){}};
 const removeEnemy=()=>{},clearPickups=()=>{},threatForMission=()=>0,applyEnvironment=()=>{},console={warn(){}};
 const buildWorld=()=>({group:new T.Group(),setReflections(){},dispose(){}});
 ${section('loadMissionWorld','resetHero')}
 return {scene,load:()=>loadMissionWorld(0),get world(){return world},get failure(){return chapterGeographyFailure},assets:x=>m01DistrictAssets=x,query:x=>previewSearch=x};`)(T,MISSIONS,PALETTES,createM01NocturneDistrict,chapterWorldReview,preload[0].asset);
 host.load();const w=host.world;assert.equal(w.chapterId,'M01.nocturneArchiveEscape');assert.equal(w.gravPads.length,2);assert.equal(chapterGeographyReport(q,0,w,preload[0]).status,'active');host.assets(null);host.load();assert.equal(w.group.parent,null);assert.equal(chapterGeographyReport(q,0,host.world,{reason:'unavailable'}).status,'fallback');host.assets({nodes:{}});host.load();assert.equal(host.failure,'native world construction failed');
 host.query('');host.assets(preload[0].asset);host.load();
 assert.equal(host.world.chapterId,'M01.nocturneArchiveEscape');
 assert.equal(chapterGeographyReport('',0,host.world,preload[0],true,null,true).status,'active');
 host.query('?chapterWorlds=0');host.load();assert.equal(host.failure,null);
 assert.equal(host.world.chapterId,undefined);
 assert.equal(chapterGeographyReport('?chapterWorlds=0',0,host.world,preload[0],true,null,true).status,'disabled');
 preload[0].asset.dispose();
 assert.match(src,/0:signal=>loadM01ChapterAssets/);assert.match(src,/m01DistrictAssets=chapterGeographyPreload\[0\]/);
});


test('Actual C01 opening guard and 1/2/3 source waves → C02 native movement to extraction and retry → original C03 dock or stock transit handoff',async()=>{
 const factory=new Function('world','MISSIONS','T','recordDockSourcePhase','canStartDockTrial','opt',`
 let missionIdx=0,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={};let finalSourceReceipts=[];const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch=opt?'?m01Dock=1':'',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){},burst(){}},hud={};const _v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=k=>opt&&k==='m01Dock',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=true, combatFeelEnabled=false;
 const restoredM03Choice=()=>false,restoredM04Choice=()=>false;let dockGate=false,dockSourceReceipts=[],stockCourse=null;const dockAssets={};
 const m07DistributionTrial=null,m07DistributionEnabled=()=>false,enterM07DistributionTrial=()=>false;
 const enterM02QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
 const enterDockTrial=(opts,ph)=>{dockGate=canStartDockTrial(previewSearch,missionIdx,run.phaseIdx,ph.type,dockAssets,dockSourceReceipts);return dockGate;},enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false,launchCourse=(training,opts)=>{stockCourse=opts;};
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
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get receipt(){return dockSourceReceipts},get dockGate(){return dockGate},get stockCourse(){return stockCourse},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);




 for(const opt of [true,false]){
 const w=createM01NocturneDistrict(new T.Scene(),bundle,{}),h=factory(w,MISSIONS,T,recordDockSourcePhase,canStartDockTrial,opt);
 h.start();assert.equal(h.enemies.length,1);assert.deepEqual(h.enemies[0].pos.toArray(),[0,.17,5]);h.hero.pos.set(-14,.17,0);h.hero.hp=0;h.retry();assert.equal(h.token,8);assert.equal(h.hero.hp,100);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.save.credits,0);
 for(const n of [1,2,3]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive){assert.ok(w.nav.clearance(e.pos.x,e.pos.z)>=1.8);e.dead=true;}h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(h.receipt.length,opt?1:0);assert.equal(h.hud.objective.label,'OBJECTIVE — EXTRACTION');h.retry();assert.equal(h.token,9);assert.equal(h.save.credits,30);
 const path=w.nav.findPath(h.hero.pos.x,h.hero.pos.z,...m.phases[1].pos,.65);assert.ok(path.length>=4);
 for(const node of path.slice(1)){const p=h.hero.pos,d=Math.hypot(node.x-p.x,node.z-p.z);for(let i=0;i<Math.ceil(d/.12)&&h.run.phaseIdx===1;i++){const s2=Math.min(.12,Math.hypot(node.x-p.x,node.z-p.z)),a=Math.atan2(node.z-p.z,node.x-p.x);p.x+=Math.cos(a)*s2;p.z+=Math.sin(a)*s2;w.resolveXZ(p,.45,p.y);h.update(1/60);}}
 assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);assert.equal(h.receipt.length,opt?2:0);assert.equal(h.dockGate,opt);if(!opt)assert.equal(h.stockCourse.mode,'transit');else assert.equal(h.stockCourse,null);w.dispose();
 }
});

test('Actual raised Nocturne gantry hero swept contact at 30/60/120 preserves underpass and roof support',()=>{
 const b=world.overhead[0],x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert.equal(b.bottom,6);assert(world.nav.clearance(x,z)>4);
 for(const hz of [30,60,120]){const y=b.bottom-1.7-.008,p=vec(x,y,z),v=vec(0,6,0);p.addScaledVector(v,1/hz);world.resolveHeroVertical?.(p,v,y,.45);world.resolveXZ(p,.45,p.y);assert(Math.hypot(p.x-x,p.z-z)<1e-8,JSON.stringify({hz,x,z,actual:p.toArray()}));assert(p.y+1.7<=b.bottom&&v.y===0);}
 const r=world.overhead[2],rx=r.minX+.7,rz=r.minZ+.7;assert(world.nav.clearance(rx,rz)>.45);for(const hz of [30,60,120]){const y=r.top+.008,p=vec(rx,y,rz),v=vec(0,-6,0);p.addScaledVector(v,1/hz);world.resolveHeroVertical?.(p,v,y,.45);world.resolveXZ(p,.45,p.y);assert(Math.hypot(p.x-rx,p.z-rz)<1e-8);assert(Math.abs(p.y-r.top)<1e-8);assert.equal(v.y,0);assert.equal(world.heroGroundHeight(rx,rz,p.y),r.top);}
 assert.equal(world.groundHeight(x,z,8),.17);assert.equal(world.heroGroundHeight(x,z,.17),.17);assert.equal(world.heroGroundHeight(0,11,8),.17);
 assert.equal(cover(vec(x,2,z),vec(x,3,z),world,null,true).t,Infinity);assert(cover(vec(x,3,z),vec(x,7,z),world,null,true).t<1);
 assert.match(src,/world\.resolveHeroVertical\?\.\(hero\.pos,hero\.vel,prevFeetY,\.45\);\s*world\.resolvePlatformStep\?\.\(hero\.pos,\.45,prevFeetY,prevVy\);\s*world\.resolveXZ/);
});

test('Actual malformed placement failure retires allocated owned geometry without touching borrowed source',()=>{
 const s=new T.Scene(),id='P_MeridianCityHall',bad={...bundle,nodes:{...bundle.nodes,[id]:{traverse(){},clone(){throw Error('injected actual hall clone failure')}}}};
 let disposed=0,borrowed=0;const original=T.BoxGeometry.prototype.dispose,root=bundle.nodes.Nocturne;root.traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));T.BoxGeometry.prototype.dispose=function(){disposed++;return original.call(this);};
 try{assert.throws(()=>createM01NocturneDistrict(s,bad,{}),/injected actual hall clone failure/);assert.equal(s.children.length,0);assert(disposed>0,`allocated geometry disposed ${disposed}`);assert.equal(borrowed,0);}
 finally{T.BoxGeometry.prototype.dispose=original;}
});
test('Actual M01 non-BFCache pagehide releases active view then borrowed bundle; BFCache retained',()=>{
 const line=src.split('\n').find(l=>l.includes("if(m01DistrictAssets)window.addEventListener('pagehide'"));assert(line);const calls=[],ctx={world:{chapterId:'M01.nocturneArchiveEscape',dispose(){calls.push('world')}},m01DistrictAssets:{dispose(){calls.push('bundle')}},window:{addEventListener(_,fn){ctx.cb=fn}}};Function('ctx',`with(ctx){${line}}`)(ctx);ctx.cb({persisted:true});assert.deepEqual(calls,[]);ctx.cb({persisted:false});assert.deepEqual(calls,['world','bundle']);assert.equal(ctx.m01DistrictAssets,null);
});
