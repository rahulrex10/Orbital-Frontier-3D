import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM10ChapterAssets,createM10DepotWorld} from '../src/m10ChapterWorld.js';
import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';
import {Input} from '../src/input.js';import {cameraRelative,touchOrbitDelta,orbitStep} from '../src/groundOrbit.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),v=(x,y,z)=>new T.Vector3(x,y,z);
const load=(args={})=>loadM10ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const assets=await load(),scene=new T.Scene(),w=createM10DepotWorld(scene,assets,{}),m=MISSIONS[9],q='?qaMissionSelect=1&shatteredOrbitPreview=1';
test('M10 native QA only; exact disabled, active/hidden and fallback diagnostics; C01 original owner remains',()=>{
 for(const mi of [2,9,11])assert.ok(chapterWorldReview(q,mi));assert.ok(chapterWorldReview('?qaMissionSelect=1&chapterWorlds=1',9));
 for(const s of ['','?chapterWorlds=1','?shatteredOrbitPreview=1',q+'&chapterWorlds=0'])assert.equal(chapterWorldReview(s,9),false);
 assert.equal(chapterGeographyReport(q,9,w,null,false).status,'active');assert.equal(chapterGeographyReport(q,9,w,null,false).displayed,false);
 assert.equal(chapterGeographyReport(q,9,null,{reason:'corrupt asset'}).reason,'corrupt asset');
 assert.equal(m.phases[0].type,'crossing');assert.equal(m.phases[0].mode,'escort');
});
test('actual original rover and transfer pad; native Alpha/Bravo landmarks, real deck ray contacts + exact pad vectors',()=>{
 assert.equal(w.chapterId,'M10.meridianRescueDepot');assert.equal(w.stats.persistentShelters,2);assert.ok(w.stats.roverArrival);assert.ok(w.stats.spots>150);
 assert.ok(w.group.getObjectByName('M10_Original_Basin_Rescue_Rover'));assert.ok(w.group.getObjectByName('BasinRescueRoverRoot'));
 assert.ok(w.group.getObjectByName('RescuePad_116'));assert.ok(w.group.getObjectByName('M10_Shelter_Alpha_Original_Truss'));assert.ok(w.group.getObjectByName('M10_Shelter_Bravo_Loading_Bay'));
 assert.equal(w.group.getObjectByName('Citadel'),undefined);w.setGravPads(m.gravPads);assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);w.gravPads[0].cd=1;w.update(.5);assert.equal(w.gravPads[0].cd,.5);
 scene.updateMatrixWorld(true);const ray=new T.Raycaster();let checked=0;
 for(const [x,z]of [[0,11],[-20,10],[8,20],[-20,0],[20,0],[0,-26],[-3.6,4],[0,6.8],[-3.6,1.2],[9,12],[17,-28],[15,-20],[19,-12]]){ray.set(v(x,.8,z),v(0,-1,0));const hit=ray.intersectObject(w.group,true)[0];assert.ok(hit&&Math.abs(hit.point.y-w.groundHeight(x,z))<.04,[x,z,hit?.point.y]);checked++;}
 assert.equal(checked,13);
});
test('exact native both relay anchors, same persistent depot and no collision/resource accumulation on Alpha/Bravo repeat',()=>{
 const depot=w.group,alpha=depot.getObjectByName('M10_Shelter_Alpha_Original_Truss'),bravo=depot.getObjectByName('M10_Shelter_Bravo_Loading_Bay');
 let r=w.createRelay(-20,10,'Shelter Alpha');assert.deepEqual(r.group.position.toArray(),[-20,.17,10]);assert.equal(w.circles.length,1);assert.equal(w.nav.clearance(-20,10),-2.05);
 let disposed=0;r.core.geometry.addEventListener('dispose',()=>disposed++);w.update(.2);assert.ok(r.ring1.rotation.x>0);
 r=w.createRelay(8,20,'Shelter Bravo');assert.equal(disposed,1);assert.deepEqual(r.group.position.toArray(),[8,.17,20]);assert.equal(w.circles.length,1);assert.equal(w.nav.clearance(8,20),-2.05);
 assert.equal(depot.getObjectByName(alpha.name),alpha);assert.equal(depot.getObjectByName(bravo.name),bravo);
 w.removeRelay();w.removeRelay();assert.equal(w.circles.length,0);assert.ok(w.nav.clearance(-20,10)>=2.3&&w.nav.clearance(8,20)>=2.3);
 assert.throws(()=>w.createRelay(0,0,'fake'),/unsafe/);
});
test('all native 5/1 and 6/2 groups spawn safely for all sampled hero positions and active shelter states',()=>{
 let cases=0;for(const [i,x,z]of [[1,-20,10],[2,8,20]]){
  w.createRelay(x,z,m.phases[i].targetName);
  for(let hx=-32;hx<=32;hx+=4)for(let hz=-32;hz<=32;hz+=4){if(w.nav.clearance(hx,hz)<.8)continue;for(const [kind,n]of m.phases[i].groups){const pts=w.spawnPoints(n,kind==='turret'?16:18,46,[[x,z],[hx,hz]]);assert.equal(pts.length,n);
   for(const [px,pz]of pts){assert.ok(w.nav.clearance(px,pz)>=1.8);assert.ok(Math.hypot(px-hx,pz-hz)>=10);assert.ok(Math.hypot(px-x,pz-z)>=10);}cases++;}}
 }
 w.removeRelay();assert.ok(cases>700);
});
test('continuous accessible shelter-to-shelter route detours around real service island, physical rover and obstacles block capsule/camera',()=>{
 let checks=0;for(const [a,b]of [[[0,11],[-17,10]],[[-17,10],[8,17]],[[0,11],[8,17]]]){
  const path=w.nav.findPath(...a,...b,.7);assert.ok(path?.length>=2,[a,b]);for(let i=1;i<path.length;i++){const A=path[i-1],B=path[i],d=Math.hypot(A.x-B.x,A.z-B.z);
   for(let j=0;j<=d/.08;j++){const t=j*.08/d,p=v(A.x+(B.x-A.x)*t,.17,A.z+(B.z-A.z)*t),s=p.clone();w.resolveXZ(p,.45,p.y);assert.ok(s.distanceTo(p)<.06);checks++;}}
 }
 assert.ok(checks>400);
 // Visible parked rover blocks native player and camera, without hiding a fake unloaded asset.
 const p=v(-.7,.17,4);w.resolveXZ(p,.45,p.y);assert.ok(Math.hypot(p.x+.7,p.z-4)>1.3);
 assert.ok(cover(v(-5,1.1,4),v(5,1.1,4),w).t<1);
 assert.ok(cover(v(-12,1.2,22),v(0,1.2,22),w,null,false,.25).t<1);
 assert.equal(cover(v(-16,1.1,10),v(-11,1.1,10),w).t,Infinity);
 // Covered bays constrain the native shoulder camera and shots only at roof height.
 assert.ok(cover(v(8,2,20),v(8,8,20),w,null,false,.25).t<1);
 assert.equal(cover(v(6,1.1,20),v(10,1.1,20),w).t,Infinity);
});
test('native hero underside/roof swept contact avoids multi-metre side ejection at 30/60/120',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');assert.match(src,/const prevVy=hero.vel.y,prevFeetY=hero.pos.y;\s*hero.pos.addScaledVector\(hero.vel,h\);\s*world.resolveHeroVertical\?\.\(hero.pos,hero.vel,prevFeetY,.45\);\s*world.resolvePlatformStep\?\.\(hero.pos,.45,prevFeetY,prevVy\);\s*world.resolveXZ\(hero.pos,.45,hero.pos.y\);/);
 assert.match(src,/const gh=world.heroGroundHeight\?\.\(hero.pos.x,hero.pos.z,hero.pos.y\)\?\?world.groundHeight/);
 const roof=w.overhead.at(-1),ceiling=roof.bottom-1.7;
 let ups=[],downs=[];
 for(const hz of [30,60,120]){
  const p=v(5.3,ceiling-.02,18),vel=v(0,6,0),dt=1/hz;
  const step=()=>{const y=p.y;p.addScaledVector(vel,dt);w.resolveHeroVertical(p,vel,y,.45);w.resolveXZ(p,.45,p.y);};
  step();assert.ok(Math.abs(p.x-5.3)<1e-8&&Math.abs(p.z-18)<1e-8);assert(p.y<=ceiling);assert.equal(vel.y,0);ups.push(p.y);
  p.set(5.3,roof.top+.02,18);vel.set(0,-6,0);step();assert.ok(Math.abs(p.y-roof.top)<1e-8);assert.equal(vel.y,0);assert.equal(w.heroGroundHeight(p.x,p.z,p.y),roof.top);assert.equal(w.groundHeight(p.x,p.z,999),.17);downs.push(p.y);
  p.set(5.3,.17,18);vel.set(0,0,1);step();assert.equal(p.y,.17);assert.equal(w.heroGroundHeight(p.x,p.z,p.y),.17);
  p.set(5.3,roof.top,14.0);assert.equal(w.heroGroundHeight(p.x,p.z,p.y),.17,'deck support must return beyond roof edge');
 }
 assert(Math.max(...ups)-Math.min(...ups)<1e-8);assert(Math.max(...downs)-Math.min(...downs)<1e-8);
 console.log('M10 roof vertical contacts:',ups,downs,'no lateral displacement, native ground spawn unchanged');
});
test('keyboard and touch actually poll movement then camera-relative input through continuous depot',()=>{
 const axis=(device,x,y)=>{const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];};
 for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
 for(const device of ['keyboard','touch']){
  const p=v(0,.17,11);const step=(a,yaw)=>{const d=cameraRelative(yaw,...a);p.x+=d.x*7.4/120;p.z+=d.z*7.4/120;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z,p.y);};
  // Orient toward west and enter Alpha approach; turn camera and travel to Bravo.
  for(let i=0;i<260;i++)step(axis(device,-1,0),Math.PI);
  assert.ok(p.x< -14,[device,p.toArray()]);assert.ok(w.nav.clearance(p.x,p.z)>=.44);
  for(let i=0;i<400;i++)step(axis(device,1,0),Math.PI);
  assert.ok(p.x>7,[device,p.toArray()]);const cam=orbitStep(Math.PI,-.06,...touchOrbitDelta(30,0));
  for(let i=0;i<100;i++)step(axis(device,0,-1),cam.yaw);
  assert.ok(p.z>15&&w.nav.clearance(p.x,p.z)>=.44,[device,p.toArray()]);
 }
});
test('actual corrupt and aborted assets refused; late decode and repeated entry safely disposed, borrowed roots retained',async()=>{
 await assert.rejects(load({fetchAsset:async n=>{const b=await get(n);b[80]^=1;return b;}}),/SHA/);
 const ctl=new AbortController(),seen=[];const loader={async parseAsync(b){const g=await new GLTFLoader().parseAsync(b,'');seen.push(g.scene);g.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>o.userData.disposed=true));ctl.abort();return g;}};
 await assert.rejects(load({loader,signal:ctl.signal}),/cancelled/);assert.equal(seen.length,1);seen[0].traverse(o=>{if(o.geometry)assert.ok(o.userData.disposed);});
 const s=new T.Scene();assert.throws(()=>createM10DepotWorld(s,{nodes:{}},{}),/incomplete/);assert.equal(s.children.length,0);
 let borrow=0;assets.rover.traverse(o=>o.geometry?.addEventListener('dispose',()=>borrow++));const a=createM10DepotWorld(s,assets,{}),geo=a.group.children.find(x=>x.name.startsWith('M10NativeDepotBatch')).geometry;let closed=0;geo.addEventListener('dispose',()=>closed++);
 a.dispose();a.dispose();assert.equal(closed,1);assert.equal(borrow,0);assert.equal(s.children.length,0);const b=createM10DepotWorld(s,assets,{});assert.deepEqual(a.stats,b.stats);b.dispose();
});
test('exact host loadMissionWorld script selects real M10 and diagnostics, handles failure and opt out without duplicates',async()=>{
 const s=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=s.slice(s.indexOf('function loadMissionWorld('),s.indexOf('function resetHero('));
 const r=await preloadChapterGeography(q,{9:signal=>load({signal})});assert.ok(r[9].asset);
 const s2=new T.Scene(),ctx={world:null,scene:s2,chapterWorldAssets:null,m03RoadAssets:null,m10DepotAssets:r[9].asset,chapterWorldReview,createM10DepotWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';s2.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const host=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 try{host(9);assert.equal(ctx.world.chapterId,'M10.meridianRescueDepot');assert.equal(s2.children.length,1);host(9);assert.equal(s2.children.length,1);
 ctx.previewSearch=q+'&chapterWorlds=0';host(9);assert.equal(ctx.world.group.name,'stock');
 ctx.previewSearch=q;ctx.m10DepotAssets=null;host(9);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,9,ctx.world,{reason:'asset timeout'}).reason,'asset timeout');
 ctx.m10DepotAssets={nodes:{}};host(9);assert.equal(ctx.chapterGeographyFailure,'native world construction failed');assert.equal(s2.children.length,1);
 }finally{ctx.world?.dispose();r[9].asset.dispose();}
 assert.match(s,/9:signal=>loadM10ChapterAssets/);
 assert.match(s,/enterM10RoverTrial\(opts,ph,roverGate\)/);
});
test('actual stock phase controller executes continuous Alpha 5/1 + Bravo 6/2, retry HP and exact phase credits',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T',`
 let missionIdx=9,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:1,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false};
 const save={credits:0,choices:{}},missionLab=null,previewSearch='',input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},marker=new T.Object3D();
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let settlements=0;const missionComplete=()=>{run.finished=true;settlements++;};
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},start:()=>startPhase(1),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt)};`);
 const a=createM10DepotWorld(new T.Scene(),assets,{}),h=factory(a,MISSIONS,T),persistent=a.group;
 h.start();assert.equal(h.run.relayHp,380);assert.equal(h.enemies.length,5);assert.deepEqual(a.relay.group.position.toArray(),[-20,.17,10]);assert.equal(h.hud.objective.label,'DEFEND — SHELTER ALPHA');
 h.hero.pos.set(-15,.17,10);h.run.relayHp=0;h.update(1/60);assert.equal(h.run.relayRetry,.9);h.update(.4);assert.equal(h.token,7);h.update(.51);assert.equal(h.token,8);assert.equal(h.run.relayHp,380);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.enemies.length,5);assert.equal(h.save.credits,0);
 for(const n of [5,1]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.run.phaseIdx,2);assert.equal(h.run.relayHp,420);assert.equal(h.save.credits,30);assert.equal(a.group,persistent);assert.equal(a.circles.length,1);assert.deepEqual(a.relay.group.position.toArray(),[8,.17,20]);assert.equal(h.hud.objective.label,'DEFEND — SHELTER BRAVO');
 h.retry();assert.equal(h.token,9);assert.equal(h.enemies.length,6);assert.equal(h.run.relayHp,420);assert.equal(h.save.credits,30);
 for(const n of [6,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.settlements,1);assert.equal(h.save.credits,60);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.save.credits,60);a.dispose();
});
