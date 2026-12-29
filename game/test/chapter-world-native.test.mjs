import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {webcrypto} from 'node:crypto';
import {chapterWorldReview,loadChapterWorldAssets,createM12TerraceWorld} from '../src/chapterWorld.js';
import {cover} from '../src/combat.js';
import {MISSIONS} from '../src/story.js';
const path=n=>new URL('../../web/'+n,import.meta.url);
const get=async n=>fs.readFile(path(n));
const load=()=>loadChapterWorldAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle});
const bundle=await load();
const scene=new T.Scene(),world=createM12TerraceWorld(scene,bundle,{});
const vec=(x,y,z)=>new T.Vector3(x,y,z);
test('QA review only, explicit opt-out, exact M12 chapter index',()=>{
 assert.equal(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',11),true);
 assert.equal(chapterWorldReview('?qaMissionSelect=1&chapterWorlds=1',11),true);
 for(const s of ['','?chapterWorlds=1','?shatteredOrbitPreview=1','?qaMissionSelect=1','?qaMissionSelect=1&chapterWorlds=0&shatteredOrbitPreview=1'])assert.equal(chapterWorldReview(s,11),false,s);
 for(let i=0;i<18;i++)if(i!==11&&i!==2&&i!==3&&i!==9&&i!==6&&i!==7&&i!==13&&i!==17&&i!==14&&i!==0)assert.equal(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',i),false);
});
test('pinned actual two GLBs; corrupted or aborted input refused',async()=>{
 await assert.rejects(loadChapterWorldAssets({loader:new GLTFLoader(),fetchAsset:async n=>{const b=await get(n);b[80]^=1;return b;},signal:new AbortController().signal,subtle:webcrypto.subtle}),/SHA/);
 const ctl=new AbortController();ctl.abort();
 await assert.rejects(loadChapterWorldAssets({loader:new GLTFLoader(),fetchAsset:get,signal:ctl.signal,subtle:webcrypto.subtle}),/cancelled/);
});
test('new native geography owns scene, 52 authored kit placements, actual dam landmarks',()=>{
 assert.equal(scene.children.length,1);assert.equal(scene.children[0],world.group);assert.equal(world.chapterId,'M12.rebuiltTerrace');
 assert.equal(world.stats.authoredPlacements,52);assert.equal(world.stats.boxes,42);
 assert.ok(world.group.getObjectByName('DamPier0'));assert.ok(world.group.getObjectByName('RingSector0'));assert.ok(world.group.getObjectByName('SluicePanel3'));
 assert.equal(world.group.getObjectByName('Citadel'),undefined);
 const names=world.group.children.map(o=>o.name);
 assert.ok(names.some(n=>n.includes('P_CanalEdge'))&&names.some(n=>n.includes('P_MarketCanopy'))&&names.some(n=>n.includes('P_CanyonCliff')));
});
test('native spawn and phase checkpoints lie on real floor, all source wave counts preserved',()=>{
 for(const ph of MISSIONS[11].phases) if(ph.groups)for(const [kind,n]of ph.groups)for(let z=-30;z<=30;z+=3)for(let x=-21;x<=21;x+=3){
  if(world.nav.clearance(x,z)<1)continue;
  const pts=world.spawnPoints(n,kind==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,n);
  for(const p of pts){assert.ok(world.nav.clearance(...p)>=1.7);assert.equal(world.groundHeight(...p),.17);assert.ok(Math.hypot(p[0]-x,p[1]-z)>=10);}
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)assert.ok(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])>=5);
 }
 assert.ok(world.nav.clearance(0,11)>1.5);for(let x=-12;x<=12;x++)assert.ok(world.nav.clearance(x,-26)>1.5);
});
test('native move collision blocks bank and world boundary; nav path crosses a real opening',()=>{
 const p=vec(4,.17,-19);world.resolveXZ(p,.45,p.y);assert.ok(world.nav.clearance(p.x,p.z)>=.44);
 const q=vec(33,.17,48);world.resolveXZ(q,.45,q.y);assert.ok(Math.abs(q.x)<24&&Math.abs(q.z)<35);
 const path=world.nav.findPath(-12,19,12,-17,.7);assert.ok(path?.length>=3);
 let checks=0;
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.08;j++){const t=j*.08/d,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const p=vec(x,.17,z);world.resolveXZ(p,.45,p.y);assert.ok(Math.hypot(x-p.x,z-p.z)<.05);checks++;}}
 assert.ok(checks>300);
});
test('native combat occlusion and camera use same enclosing obstacle boxes',()=>{
 const b=world.boxes.find(o=>o.top>2&&o.minX>12&&o.maxX<24);
 const a=vec(b.minX-2,1.5,(b.minZ+b.maxZ)/2),c=vec(b.maxX+2,1.5,(b.minZ+b.maxZ)/2);
 assert.ok(cover(a,c,world).t<1);assert.ok(cover(a,c,world,null,false,.25).t<1);
 assert.equal(cover(vec(0,1,4),vec(0,1,12),world).t,Infinity);
});
test('source grav pads preserve directions/powers and have safe real floor',()=>{
 world.setGravPads(MISSIONS[11].gravPads);assert.equal(world.gravPads.length,3);
 for(let i=0;i<3;i++){const p=world.gravPads[i],s=MISSIONS[11].gravPads[i];assert.deepEqual([p.dirX,p.dirZ,p.power],s.slice(2));assert.ok(world.nav.clearance(p.x,p.z)>1);p.cd=1.5;}
 world.update(.5);assert.equal(world.gravPads[0].cd,1);
});
test('repeat entry and cleanup release owned geometry, but never dispose pinned source kit',()=>{
 const source=bundle.nodes.P_CanalEdge;let borrowed=0;source.traverse(o=>{o.geometry?.addEventListener('dispose',()=>borrowed++);});
 const scene2=new T.Scene();const a=createM12TerraceWorld(scene2,bundle,{});const owned=a.group.children.find(o=>o.isMesh&&o.name.startsWith('NativeTerraceBatch')).geometry;let disposed=0;owned.addEventListener('dispose',()=>disposed++);
 a.dispose();a.dispose();assert.equal(disposed,1);assert.equal(borrowed,0);assert.equal(scene2.children.length,0);
 const b=createM12TerraceWorld(scene2,bundle,{});assert.deepEqual(a.stats,b.stats);b.dispose();assert.equal(borrowed,0);
});
test('runtime wiring invokes actual source world replacement and retains native wave objective, completion/retry',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');const start=src.slice(src.indexOf('function loadMissionWorld'),src.indexOf('function resetHero'));
 assert.match(start,/createM12TerraceWorld\(scene,chapterWorldAssets/);assert.match(start,/if\(!world\)world = buildWorld/);
 assert.match(src,/world\.spawnPoints\(count/);assert.match(src,/world\.resolveXZ\(hero\.pos/);assert.match(src,/world\.groundHeight\(hero\.pos/);
 assert.match(src,/world\.chapterId|world\?\.chapterId/);
 assert.equal(MISSIONS[11].phases[0].text,'Clear the rebuilt terrace');
 assert.match(src,/startPhase\(run.phaseIdx \+ 1\)/);assert.match(src,/hero\.pos\.copy\(run.phaseStartPos\)/);assert.match(src,/startPhase\(run.phaseIdx,run.qaGroup\)/);
 // No direct invocation of source completion by the new world module.
 const worldSrc=await fs.readFile(new URL('../src/chapterWorld.js',import.meta.url),'utf8');
 assert.doesNotMatch(worldSrc,/completePhase\(|save\.credits|localStorage/);
});
test('native wave controller actual source executes 6/2/2, emits one +30 and native retry resets checkpoint',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
 const section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 // Run unchanged source functions with instrumented actor/HUD/other-engine
 // boundaries. Hostile deaths are fixtures, not a simulated user fight.
 const factory=new Function('world','MISSIONS','T',`
 let missionIdx=11, runToken=7, elapsed=0, enemies=[], pendingBooms=[],lockedTarget=null,
     camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false};
 const save={credits:0},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k;
 const spawnEnemy=(kind,x,z)=>{const p=new T.Vector3(x,world.groundHeight(x,z),z);const e={kind,pos:p,dead:false,flashT:0};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const startPhase=(i,g=0)=>{run.phaseIdx=i;run.groupIdx=g;if(i===0)startStockWave(MISSIONS[11].phases[i]);};
 ${section('spawnGroup','startPhase')}
 ${section('startStockWave','startStockRescue')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {run,save,hero,hud,get enemies(){return enemies},get token(){return runToken},start:()=>startPhase(0),update:()=>updatePhase(1/60),retry:()=>restartPhase(true)};`);
 const h=factory(world,MISSIONS,T);
 h.start();assert.equal(h.enemies.length,6);assert.equal(h.hud.objective.text,'Clear the rebuilt terrace');
 h.hero.pos.set(22,.17,25);h.hero.hp=0;h.retry();
 assert.equal(h.token,8);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.hero.hp,100);assert.equal(h.enemies.length,6);assert.equal(h.save.credits,0);
 for(const n of [6,2,2]){
  const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);
  for(const e of alive){assert.ok(world.nav.clearance(e.pos.x,e.pos.z)>=1.7);e.dead=true;}
  h.update();
 }
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,30);assert.equal(h.run.creditsEarned,30);
 h.update();assert.equal(h.save.credits,30);
});
test('actual keyboard/touch input poll drives same native movement basis and collision contact',async()=>{
 const {Input}=await import('../src/input.js');
 const {cameraRelative,touchOrbitDelta,orbitStep}=await import('../src/groundOrbit.js');
 const axis=(device,x,y)=>{
  const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};
  if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}
  else ctx._stick={x,y:-y,id:1};
  Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];
 };
 const step=(p,a,yaw)=>{const d=cameraRelative(yaw,...a);p.x+=d.x*7.4/120;p.z+=d.z*7.4/120;world.resolveXZ(p,.45,p.y);p.y=world.groundHeight(p.x,p.z,p.y);};
 for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
 for(const d of ['keyboard','touch']){
  const p=vec(0,.17,8);
  // East movement directly hits an authored canal bank, and is stopped.
  for(let i=0;i<180;i++)step(p,axis(d,1,0),Math.PI);
  assert.ok(p.x<3);assert.ok(world.nav.clearance(p.x,p.z)>=.44);
  // Moving forward into the real center crossing gap opens eastward passage.
  for(let i=0;i<130;i++)step(p,axis(d,0,1),Math.PI);
  for(let i=0;i<180;i++)step(p,axis(d,1,0),Math.PI);
  assert.ok(p.x>9);assert.equal(p.y,.17);
  const o=orbitStep(Math.PI,-.06,...touchOrbitDelta(45,0));
  for(let i=0;i<60;i++)step(p,axis(d,0,1),o.yaw);
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));assert.ok(world.nav.clearance(p.x,p.z)>=.44);
 }
});
