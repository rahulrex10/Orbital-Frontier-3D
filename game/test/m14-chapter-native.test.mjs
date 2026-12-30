import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM14ChapterAssets,createM14VaultWorld,restoredM14Choice} from '../src/m14ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';
import {Input} from '../src/input.js';import {cameraRelative,touchOrbitDelta,orbitStep} from '../src/groundOrbit.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),v=(x,y,z)=>new T.Vector3(x,y,z);
const load=(args={})=>loadM14ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const assets=await load(),scene=new T.Scene(),w=createM14VaultWorld(scene,assets,{}),m=MISSIONS[13],q='?qaMissionSelect=1&shatteredOrbitPreview=1';
const ray=new T.Raycaster(),down=v(0,-1,0);
function surface(x,z,feet=999){const y=w.groundHeight(x,z,feet);ray.set(v(x,y+.13,z),down);return {y,hit:ray.intersectObject(w.group,true)[0]?.point.y};}
function inputAxis(device,x,y){const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];}
const step=(p,a,yaw)=>{const d=cameraRelative(yaw,...a);p.x+=d.x*7.4/120;p.z+=d.z*7.4/120;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z,p.y);};
test('M14 native geography QA-only; exact disabled, active/hidden and fallback diagnostics',()=>{
 assert.equal(chapterWorldReview(q,13),true);assert.equal(chapterWorldReview('?qaMissionSelect=1&chapterWorlds=1',13),true);
 for(const s of ['','?chapterWorlds=1','?shatteredOrbitPreview=1',q+'&chapterWorlds=0'])assert.equal(chapterWorldReview(s,13),false);
 assert.deepEqual(chapterGeographyReport(q,13,w,null,false),{status:'active',expected:'M14.choirVaultGallery',active:'M14.choirVaultGallery',displayed:false,reason:null});
 assert.equal(chapterGeographyReport(q,13,null,{reason:'asset failed'}).reason,'asset failed');
});
test('original upper and lower Choir assemblies, actual floors and exact source native anchors',()=>{
 assert.equal(w.chapterId,'M14.choirVaultGallery');assert.equal(w.stats.treads,24);assert.equal(w.stats.ramps,2);assert.ok(w.stats.removedAlcoveTriangles>700);assert.ok(w.stats.spots>=90);assert.ok(w.group.getObjectByName('M14_Authored_Choir_Vault_Assembly'));
 assert.ok(w.group.getObjectByName('M14_West_Accessible_Ramp'));assert.ok(w.group.getObjectByName('M14_East_Accessible_Ramp'));assert.equal(w.group.getObjectByName('Citadel'),undefined);
 scene.updateMatrixWorld(true);assert.equal(w.groundHeight(0,11),4.17);assert.equal(w.groundHeight(0,11,.15),.15);
 for(const [x,z]of [[0,11],[-20,10],m.choice.zoneA,m.choice.zoneB,...m.gravPads.map(a=>a.slice(0,2)),...Array.from({length:25},(_,i)=>[i-12,-26])]){
  const {y,hit}=surface(x,z);assert.ok(Number.isFinite(hit)&&Math.abs(hit-y)<.04,[x,z,y,hit]);assert.ok(w.nav.clearance(x,z)>=1,[x,z]);
 }
 w.setGravPads(m.gravPads);assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 w.gravPads[0].cd=1;w.update(.5);assert.equal(w.gravPads[0].cd,.5);
});
test('all native C01 2/5/2 and C02 6/2/6 waves retain safe complete lower spawn groups, avoid exact relay',()=>{
 let checks=0;const used=new Set();for(const phase of [0,1]){if(phase)w.createRelay(-20,10,'Archive Relay');for(let x=-20;x<=20;x+=4)for(let z=-32;z<=32;z+=4){if(w.nav.clearance(x,z)<.8)continue;
 for(const [kind,n]of m.phases[phase].groups){const avoid=phase?[[-20,10],[x,z]]:[[x,z]],pts=w.spawnPoints(n,kind==='turret'?16:18,46,avoid);assert.equal(pts.length,n);
 for(const [a,b]of pts){used.add(a+','+b);assert.ok(w.nav.clearance(a,b)>=1.8);assert.ok(w.groundHeight(a,b)<.23);for(const c of avoid)assert.ok(Math.hypot(a-c[0],b-c[1])>=10);}checks++;}
 }}
 w.removeRelay();assert.ok(checks>400);
 // Every candidate cell in the final lower spawn lattice has an unobstructed
 // real visual floor at standing height, not merely AABB navigation clearance.
 let actual=0;const ray=new T.Raycaster();
 for(let x=-21;x<=21;x+=3)for(let z=-33;z<=33;z+=3){if(w.nav.clearance(x,z)<1.8||w.groundHeight(x,z)>.23)continue;const y=w.groundHeight(x,z);ray.set(v(x,y+1.9,z),down);ray.far=2;const h=ray.intersectObject(w.group,true)[0];assert.ok(h&&Math.abs(h.point.y-y)<.14,[x,z,y,h?.point.y]);actual++;}
 assert.equal(actual,w.stats.spots);assert.ok(used.size>15);assert.equal(w.stats.derivedLowerBoxes,50);
});
test('both broad accessible ramps descend and ascend with source keyboard/touch input and real surface rays',()=>{
 for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(inputAxis('keyboard',x,y),inputAxis('touch',x,y));
 for(const device of ['keyboard','touch'])for(const side of [-1,1]){
  const p=v(0,4.17,11);let maxChange=0,checks=0;
  function apply(x,y,n,yaw=Math.PI){for(let i=0;i<n;i++){let old=p.y;step(p,inputAxis(device,x,y),yaw);maxChange=Math.max(maxChange,Math.abs(p.y-old));if(i%6===0&&Math.abs(p.x)>3.45&&Math.abs(p.x)<11.45){const r=surface(p.x,p.z,p.y);assert.ok(Math.abs(r.y-r.hit)<.04,[p.toArray(),r]);checks++;}}}
  apply(0,1,449);assert.ok(Math.abs(p.z+16.688)<.08);apply(side,0,202);assert.ok(Math.abs(p.x)>12&&Math.abs(p.y-.15)<.02,[p.toArray()]);apply(-side,0,202);assert.ok(Math.abs(p.x)<.15&&Math.abs(p.y-4.17)<.02,[p.toArray()]);assert.ok(maxChange<.22&&checks>25,{maxChange,checks});
  const cam=orbitStep(Math.PI,-.06,...touchOrbitDelta(28,0));apply(0,-1,20,cam.yaw);assert.ok(Number.isFinite(p.x)&&p.y>=.15);
 }
});
test('actual original 24 treads descend/ascend in the native world without unsupported inversion or teleport',()=>{
 for(const device of ['keyboard','touch']){
  const p=v(6.49,4.17,32.1);let changes=0,max=0,rays=0;
  const travel=dir=>{for(let i=0;i<188;i++){const old=p.y;step(p,inputAxis(device,0,dir),Math.PI);const dy=Math.abs(p.y-old);if(dy>.03)changes++;max=Math.max(max,dy);
   if(i%5===0){const {y,hit}=surface(p.x,p.z,p.y);assert.ok(Math.abs(y-hit)<.035,[p.toArray(),y,hit]);rays++;}}};
  travel(1);assert.ok(Math.abs(p.y-.17)<.02);travel(-1);assert.ok(Math.abs(p.y-4.17)<.02);assert.equal(changes,48);assert.ok(max<.18&&rays>=70);
 }
});
test('lower choices link via actual nav, camera and cover respect raised floor intervals rather than phantom lower walls',()=>{
 for(const [x,z]of [m.choice.zoneA,m.choice.zoneB,[0,-26]])assert.ok(w.nav.findPath(-20,10,x,z,.65)?.length>=2,[x,z]);
 assert.equal(cover(v(-2,1.1,11),v(2,1.1,11),w).t,Infinity);
 assert.ok(cover(v(0,1.1,11),v(0,6,11),w,null,false,.25).t<1);
 // The native Warden sits before the actual ornamental vault back wall.
 const sight=new T.Raycaster(v(0,1.2,-23.8),v(0,0,-1));sight.far=3.7;
 assert.equal(sight.intersectObject(w.group,true).length,0);
 for(let x=-12;x<=12;x++){const r=new T.Raycaster(v(x,4,-26),down);r.far=4;const h=r.intersectObject(w.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.15)<.035,[x,h?.point.y]);}
 // Full height of the actual relay core/rings has space inside the bounded
 // visual alcove, with real back wall behind. Exact source anchor not moved.
 for(const y of [1,2,3.2,4.6])for(const z of [8,10,12]){
  const r=new T.Raycaster(v(-16.5,y,z),v(-1,0,0));r.far=10;const h=r.intersectObject(w.group,true)[0];assert.ok(h&&h.point.x<-22.9,[y,z,h?.point.x]);}
 
 
 // Native actor cannot cross a visible lower cover pylon even if navigation is bypassed.
 const p=v(-21.9,.15,5.7);w.resolveXZ(p,.45,p.y);assert.ok(Math.hypot(p.x+21.9,p.z-5.7)>.5);
});
test('source archive relay retains exact HP anchor and collision lifecycle; repeat/dispose and corrupted/aborted assets safe',async()=>{
 const r=w.createRelay(-20,10,'Archive Relay');assert.deepEqual(r.group.position.toArray(),[-20,.15,10]);assert.equal(w.circles.length,1);let geoDisposed=0;r.core.geometry.addEventListener('dispose',()=>geoDisposed++);w.removeRelay();w.removeRelay();assert.equal(geoDisposed,1);assert.equal(w.circles.length,0);
 await assert.rejects(load({fetchAsset:async n=>{const b=await get(n);b[80]^=1;return b;}}),/SHA/);
 const ctl=new AbortController(),seen=[];const loader={async parseAsync(b){const g=await new GLTFLoader().parseAsync(b,'');seen.push(g.scene);g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>o.userData.disposed=true));ctl.abort();return g;}};
 await assert.rejects(load({loader,signal:ctl.signal}),/cancelled/);assert.equal(seen.length,1);seen[0].traverse(o=>{if(o.geometry)assert.ok(o.userData.disposed);});
 const s=new T.Scene();assert.throws(()=>createM14VaultWorld(s,{floors:[]},{}),/incomplete/);let borrowed=0;assets.beauty.traverse(o=>o.geometry?.addEventListener('dispose',()=>borrowed++));
 const a=createM14VaultWorld(s,assets,{});let done=0;a.group.children.find(o=>o.name.startsWith('M14NativeVaultBatch')).geometry.addEventListener('dispose',()=>done++);a.dispose();a.dispose();assert.equal(done,1);assert.equal(borrowed,0);assert.equal(s.children.length,0);const b=createM14VaultWorld(s,assets,{});assert.deepEqual(a.stats,b.stats);b.dispose();
});
test('already-paid exact native M14 receipt prevents duplicate branch reward on retry only',()=>{
 for(const k of ['A','B']){const c=m.choice,r={id:c.id,flag:c['flag'+k],title:c['title'+k],reward:c['reward'+k]};assert.ok(restoredM14Choice(w,13,1,c,r,{[c.id]:r.flag}));assert.equal(restoredM14Choice(w,13,1,c,{...r,reward:r.reward+1},{[c.id]:r.flag}),false);assert.equal(restoredM14Choice(w,13,0,c,r,{[c.id]:r.flag}),false);assert.equal(restoredM14Choice(w,13,1,c,r,{}),false);}
});
test('actual source loadMissionWorld selects the native vault only in QA; fallback no scene duplication and optional route untouched',async()=>{
 const s=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=s.slice(s.indexOf('function loadMissionWorld('),s.indexOf('function resetHero('));
 const rr=await preloadChapterGeography(q,{13:signal=>load({signal})});assert.ok(rr[13].asset);
 const s2=new T.Scene(),ctx={world:null,scene:s2,chapterWorldAssets:null,m03RoadAssets:null,m14VaultAssets:rr[13].asset,chapterWorldReview,createM14VaultWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';s2.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const host=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 try{host(13);assert.equal(ctx.world.chapterId,'M14.choirVaultGallery');assert.equal(s2.children.length,1);host(13);assert.equal(s2.children.length,1);ctx.previewSearch=q+'&chapterWorlds=0';host(13);assert.equal(ctx.world.group.name,'stock');ctx.previewSearch=q;ctx.m14VaultAssets=null;host(13);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,13,ctx.world,{reason:'asset failed'}).reason,'asset failed');ctx.m14VaultAssets={};host(13);assert.equal(ctx.chapterGeographyFailure,'native world construction failed');assert.equal(s2.children.length,1);}
 finally{ctx.world?.dispose();rr[13].asset.dispose();}
 assert.match(s,/13:signal=>loadM14ChapterAssets/);assert.match(s,/enterOnfootTrial\(ph\)/);assert.match(s,/restoredM14Choice\(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices\)/);
});
test('actual source C01 2/5/2, C02 520HP 6/2/6 and both choice rewards with retry, then original Warden boss exactly once',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM14Choice',`
 let missionIdx=13,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,world.groundHeight(0,11),11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{}},missionLab=null,previewSearch='',input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,marker=new T.Object3D();
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const V=(x,y,z)=>new T.Vector3(x,y,z),choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};let settlements=0;const missionComplete=()=>{run.finished=true;settlements++;};
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockWave','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),choose:resolveChoice};`);
 for(const branch of ['A','B']){
 const a=createM14VaultWorld(new T.Scene(),assets,{}),h=factory(a,MISSIONS,T,restoredM14Choice);
 h.start();for(const n of [2,5,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.run.relayHp,520);assert.equal(h.save.credits,30);assert.deepEqual(a.relay.group.position.toArray(),[-20,.15,10]);assert.equal(h.hud.objective.label,'DEFEND — ARCHIVE RELAY');
 const [x,z]=m.choice['zone'+branch];h.hero.pos.set(x,.15,z);h.update(1/60);assert.equal(h.save.credits,30+m.choice['reward'+branch]);h.run.relayHp=0;h.update(1/60);assert.equal(h.run.relayRetry,.9);h.update(.4);assert.equal(h.token,7);h.update(.51);assert.equal(h.token,8);assert.equal(h.run.relayHp,520);assert.deepEqual(h.hero.pos.toArray(),[0,4.17,11]);assert.equal(h.enemies.length,6);assert.ok(h.run.choice.resolved);h.choose(branch==='A'?'B':'A');assert.equal(h.save.credits,30+m.choice['reward'+branch]);
 for(const n of [6,2,6]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.run.phaseIdx,2);assert.equal(a.relay,null);assert.equal(h.hud.objective.label,'CHOIR WARDEN');assert.equal(h.run.bossRef.pos.z,-26);assert.equal(h.save.credits,60+m.choice['reward'+branch]);h.retry();assert.equal(h.token,9);assert.equal(h.enemies.length,1);
 h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.save.credits,90+m.choice['reward'+branch]);h.update(1/60);assert.equal(h.settlements,1);a.dispose();
 }
});
