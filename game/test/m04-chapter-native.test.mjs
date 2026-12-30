import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM04ChapterAssets,createM04GateWorld,restoredM04Choice} from '../src/m04ChapterWorld.js';
import {chapterWorldReview} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {cover} from '../src/combat.js';
import {Input} from '../src/input.js';import {cameraRelative,touchOrbitDelta,orbitStep} from '../src/groundOrbit.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),v=(x,y,z)=>new T.Vector3(x,y,z);
const load=(args={})=>loadM04ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const assets=await load(),scene=new T.Scene(),w=createM04GateWorld(scene,assets,{}),m=MISSIONS[3];
test('native geography enabled only in QA, with explicit off and prior chapter coverage',()=>{
 for(const mi of [2,3,11])assert.equal(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',mi),true);
 assert.equal(chapterWorldReview('?qaMissionSelect=1&chapterWorlds=1',3),true);
 for(const q of ['','?chapterWorlds=1','?shatteredOrbitPreview=1','?qaMissionSelect=1&chapterWorlds=0&shatteredOrbitPreview=1'])assert.equal(chapterWorldReview(q,3),false);
});
test('original named Lumen gate parts, physical distinct bridge, exact choices/pads and boss anchors',()=>{
 assert.equal(w.chapterId,'M04.prismGateCauseway');assert.equal(w.stats.gateParts,5);assert.ok(w.stats.spots>=120);assert.ok(w.group.getObjectByName('M04_Actual_Authored_PrismGate'));assert.ok(w.group.getObjectByName('P_LumenPrismGateRing_016'));
 assert.equal(w.group.getObjectByName('Citadel'),undefined);
 w.setGravPads(m.gravPads);assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 w.gravPads[0].cd=1;w.update(.4);assert.equal(w.gravPads[0].cd,.6);
 for(const [x,z] of [[0,11],m.choice.zoneA,m.choice.zoneB,...m.gravPads.map(a=>a.slice(0,2)),...Array.from({length:25},(_,i)=>[i-12,-26])])assert.ok(w.nav.clearance(x,z)>=1.2,[x,z]);
 // Actual visual triangles under each source coordinate; exact floor within 2 cm.
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();
 for(const [x,z]of [[0,11],m.choice.zoneA,m.choice.zoneB,[0,-26],[0,-14],[-20,4],[20,4]]){ray.set(v(x,.8,z),v(0,-1,0));const hit=ray.intersectObject(w.group,true)[0];assert.ok(hit&&Math.abs(hit.point.y-w.groundHeight(x,z))<.025,[x,z,hit?.point.y]);}
});
test('all source groups retain full spawn count and safe cells, including both native branch choices',()=>{
 let checked=0;for(let x=-28;x<=28;x+=4)for(let z=-32;z<=32;z+=4){if(w.nav.clearance(x,z)<.8)continue;
 for(const [kind,n]of m.phases[0].groups){const p=w.spawnPoints(n,kind==='turret'?16:18,46,[[x,z]]);assert.equal(p.length,n);for(const [a,b]of p){assert.ok(w.nav.clearance(a,b)>=1.8);assert.ok(Math.hypot(a-x,b-z)>=10);}checked++;}}
 assert.ok(checked>250);
});
test('native nav through the actual gate aperture to Warden and both branches; capsule remains on rendered deck',()=>{
 for(const [x,z]of [m.choice.zoneA,m.choice.zoneB,[0,-26]]){const path=w.nav.findPath(0,11,x,z,.65);assert.ok(path?.length>=2,[x,z]);for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.08;j++){const t=j*.08/d,p=v(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t),orig=p.clone();w.resolveXZ(p,.45,p.y);assert.ok(orig.distanceTo(p)<.06);}}}
 const q=v(30,7,30);w.resolveXZ(q,.45,q.y);assert.ok(Math.abs(q.x)<15||q.z<10);
 const b=w.boxes.find(o=>o.top>2&&o.minX>6&&o.maxX<13&&o.minZ<-14&&o.maxZ>-17);assert.ok(b);
 assert.ok(cover(v(b.minX-3,1,(b.minZ+b.maxZ)/2),v(b.maxX+3,1,(b.minZ+b.maxZ)/2),w).t<1);
 assert.equal(cover(v(0,1,-11),v(0,1,-20),w).t,Infinity);
});
test('actual keyboard/touch input normalization drives both branch decks and camera rotation',()=>{
 const axis=(device,x,y)=>{const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];};
 for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
 for(const device of ['keyboard','touch'])for(const side of [-1,1]){
   const p=v(0,.17,11);const step=(a,yaw)=>{const d=cameraRelative(yaw,...a);p.x+=d.x*7.4/120;p.z+=d.z*7.4/120;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z,p.y);};
   for(let i=0;i<180;i++)step(axis(device,0,1),Math.PI);
   for(let i=0;i<290;i++)step(axis(device,side,0),Math.PI);
   assert.ok(Math.abs(p.x)>16&&p.z<2,[device,side,p.toArray()]);assert.ok(w.nav.clearance(p.x,p.z)>=.44);
   const cam=orbitStep(Math.PI,-.06,...touchOrbitDelta(45,0));for(let i=0;i<80;i++)step(axis(device,0,1),cam.yaw);assert.ok(Number.isFinite(p.x)&&w.nav.clearance(p.x,p.z)>=.44);
 }
});
test('asset corruption, abort during load, and repeat entry release owned resources only',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await get(n);b[80]^=1;return b;}}),/SHA/);
 const ctl=new AbortController();const seen=[];const loader={async parseAsync(b){const g=await new GLTFLoader().parseAsync(b,'');seen.push(g.scene);g.scene.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>o.userData.released=true)});ctl.abort();return g;}};
 await assert.rejects(load({loader,signal:ctl.signal}),/cancelled/);assert.equal(seen.length,1);seen[0].traverse(o=>{if(o.geometry)assert.ok(o.userData.released);});
 const s=new T.Scene(),a=createM04GateWorld(s,assets,{});let owned=0,borrowed=0;a.group.children.find(o=>o.name.startsWith('M04NativeBatch')).geometry.addEventListener('dispose',()=>owned++);
 assets.gate[0].traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));a.dispose();a.dispose();assert.equal(owned,1);assert.equal(borrowed,0);assert.equal(s.children.length,0);
 const b=createM04GateWorld(s,assets,{});assert.deepEqual(b.stats,a.stats);b.dispose();
});
test('source retry validates exact M04 choice, rejects stale/out-of-scope receipt',()=>{
 for(const k of ['A','B']){const c=m.choice,r={id:c.id,flag:c['flag'+k],title:c['title'+k],reward:c['reward'+k]};assert.equal(restoredM04Choice(w,3,0,c,r,{[c.id]:r.flag}),true);assert.equal(restoredM04Choice(w,3,0,c,{...r,reward:r.reward+1},{[c.id]:r.flag}),false);assert.equal(restoredM04Choice(w,3,1,c,r,{[c.id]:r.flag}),false);}
 const c=m.choice;assert.equal(restoredM04Choice({chapterId:'legacy'},3,0,c,{id:c.id,flag:c.flagA,title:c.titleA,reward:c.rewardA},{[c.id]:c.flagA}),false);
});
test('exact source wave/choice/boss/retry functions execute without duplicate choice reward',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM04Choice',`
 let missionIdx=3,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{}},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let settlements=0;const missionComplete=()=>{run.finished=true;settlements++;};
 const startPhase=(i,g=0)=>{run.phaseIdx=i;run.groupIdx=g;run.relayRetry=0;run.phaseStartPos.copy(hero.pos);const c=MISSIONS[3].choice;run.choice=i===0?(restoredM04Choice(world,3,i,c,run.choiceOutcome,save.choices)?{...c,leftT:0,resolved:true}:{...c,leftT:c.timeoutSec,resolved:false}):null;if(i===0)startStockWave(MISSIONS[3].phases[i]);else startStockBoss(MISSIONS[3].phases[i]);};
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startStockWave','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},start:()=>startPhase(0),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);
 for(const branch of ['A','B']){
  const world=createM04GateWorld(new T.Scene(),assets,{}),h=factory(world,MISSIONS,T,restoredM04Choice);
  h.start();assert.equal(h.enemies.length,2);h.hero.pos.set(m.choice['zone'+branch][0],.17,m.choice['zone'+branch][1]);h.update(1/60);
  assert.equal(h.save.credits,m.choice['reward'+branch]);h.retry();assert.equal(h.token,8);assert.ok(h.run.choice.resolved);h.choose(branch==='A'?'B':'A');assert.equal(h.save.credits,m.choice['reward'+branch]);
  for(const n of [2,4]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
  assert.equal(h.run.phaseIdx,1);assert.equal(h.hud.objective.label,'RELAY WARDEN');assert.equal(h.run.bossRef.pos.z,-26);assert.ok(world.nav.clearance(h.run.bossRef.pos.x,-26)>=1.8);
  assert.equal(h.save.credits,m.choice['reward'+branch]+30);h.retry();assert.equal(h.token,9);assert.equal(h.enemies.length,1);h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);
  assert.equal(h.settlements,1);assert.equal(h.save.credits,m.choice['reward'+branch]+60);h.update(1/60);assert.equal(h.settlements,1);world.dispose();
 }
});
test('host installs real native world and exposes fallback diagnostics while retaining stock phases',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
 const build=src.slice(src.indexOf('function loadMissionWorld'),src.indexOf('function resetHero'));
 assert.match(build,/idx===3&&m04GateAssets\)world=createM04GateWorld/);
 assert.match(build,/chapterGeographyFailure='native world construction failed'/);
 assert.match(build,/if\(!world\)world = buildWorld/);
 assert.match(src,/restoredM04Choice\(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices\)/);
 assert.match(src,/chapterGeography:chapterGeographyReport\(previewSearch,missionIdx,world,chapterGeographyPreload\[missionIdx\]/);
 assert.match(src,/3:signal=>loadM04ChapterAssets/);
 assert.match(src,/m04GateAssets=chapterGeographyPreload\[3\]\?\.asset\?\?null/);
});
