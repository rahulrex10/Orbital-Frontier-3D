import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM03ChapterAssets,createM03RoadWorld,restoredM03Choice} from '../src/m03ChapterWorld.js';
import {chapterWorldReview} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {cover} from '../src/combat.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url));
const load=()=>loadM03ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle});
const assets=await load(),scene=new T.Scene(),w=createM03RoadWorld(scene,assets,{}),m=MISSIONS[2];
test('same QA resolver native M03 only in QA, M12 remains enabled; stock path unchanged',()=>{
 assert.equal(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',2),true);
 assert.equal(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',11),true);
 for(const s of ['','?chapterWorlds=1','?shatteredOrbitPreview=1','?qaMissionSelect=1&chapterWorlds=0&shatteredOrbitPreview=1'])assert.equal(chapterWorldReview(s,2),false);
});
test('pinned authored convoy and kit; actual dynamic relay and exact marker coordinates',()=>{
 assert.equal(w.chapterId,'M03.canyonDepot');assert.equal(w.stats.backdropBatches,69);assert.equal(w.stats.boxes,29);assert.ok(w.stats.spots>200);
 const r=w.createRelay(8,20,'Relay');assert.deepEqual(r.group.position.toArray(),[8,.17,20]);
 assert.equal(w.circles.length,1);assert.equal(w.nav.clearance(8,20),-2.1);
 assert.ok(w.group.getObjectByName('M03_Atlas_Relay'));
 for(const [x,z] of [m.choice.zoneA,m.choice.zoneB])assert.ok(w.nav.clearance(x,z)>1.2);
 w.setGravPads(m.gravPads);assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
});
test('all native 4/2/5 groups receive full safe count for every tested hero position around intact relay',()=>{
 let tests=0;for(let x=-32;x<=32;x+=4)for(let z=-32;z<=32;z+=4){if(w.nav.clearance(x,z)<.8)continue;
 for(const [,n]of m.phases[1].groups){const p=w.spawnPoints(n,18,46,[[8,20],[x,z]]);assert.equal(p.length,n);
 for(const [px,pz]of p){assert.ok(w.nav.clearance(px,pz)>=1.8);assert.ok(Math.hypot(px-8,pz-20)>=10);assert.ok(Math.hypot(px-x,pz-z)>=10);}tests++;}
 }assert.ok(tests>500);
});
test('both exact decision zones accessible from entry via source nav; barrier blocks native movement and camera',()=>{
 for(const [x,z]of [m.choice.zoneA,m.choice.zoneB]){
  const path=w.nav.findPath(0,11,x,z,.65);assert.ok(path?.length>=2);
  for(let j=1;j<path.length;j++){const a=path[j-1],b=path[j],d=Math.hypot(b.x-a.x,b.z-a.z);for(let i=0;i<d/.07;i++){const t=i*.07/d,px=a.x+(b.x-a.x)*t,pz=a.z+(b.z-a.z)*t,p=new T.Vector3(px,.17,pz);w.resolveXZ(p,.45,p.y);assert.ok(Math.hypot(px-p.x,pz-p.z)<.06);}}
 }
 const b=w.boxes.find(b=>b.top>4),p=new T.Vector3((b.minX+b.maxX)/2,.17,(b.minZ+b.maxZ)/2);w.resolveXZ(p,.45,p.y);assert.ok(w.nav.clearance(p.x,p.z)>=.44);
 assert.ok(cover(new T.Vector3(b.minX-2,1.5,(b.minZ+b.maxZ)/2),new T.Vector3(b.maxX+2,1.5,(b.minZ+b.maxZ)/2),w,null,false,.25).t<1);
});
test('relay remove/recreate does not accumulate collision/meshes or dispose shared source geometry',()=>{
 const old=w.relay,geo=old.core.geometry;let n=0;geo.addEventListener('dispose',()=>n++);
 w.removeRelay();assert.equal(w.relay,null);assert.equal(w.circles.length,0);assert.equal(n,1);
 const r=w.createRelay(8,20,'Relay');assert.equal(w.circles.length,1);assert.notEqual(old,r);
 const s=new T.Scene(),x=createM03RoadWorld(s,assets,{});x.dispose();x.dispose();assert.equal(s.children.length,0);
 const y=createM03RoadWorld(s,assets,{});assert.equal(y.stats.spots,w.stats.spots);y.dispose();
});
test('choice retry retains exact already-paid branch; stale/out-of-scope receipts rejected',()=>{
 const c=m.choice;
 for(const branch of ['A','B']){const flag=c['flag'+branch],title=c['title'+branch],reward=c['reward'+branch],receipt={id:c.id,flag,title,reward};
 assert.equal(restoredM03Choice(w,2,1,c,receipt,{[c.id]:flag}),true);
 assert.equal(restoredM03Choice(w,2,1,c,{...receipt,reward:reward+1},{[c.id]:flag}),false);
 assert.equal(restoredM03Choice(w,2,1,c,receipt,{}),false);
 assert.equal(restoredM03Choice(w,2,0,c,receipt,{[c.id]:flag}),false);
 assert.equal(restoredM03Choice({chapterId:'legacy'},2,1,c,receipt,{[c.id]:flag}),false);}
});
test('source owns native relay HP, coordinates, choice markers, retry, and untouched convoy',async()=>{
 const s=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(s,/idx===2&&m03RoadAssets\)world=createM03RoadWorld/);
 assert.match(s,/restoredM03Choice\(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices\)/);
 assert.match(s,/world\.createRelay\(s\[0\], s\[1\], ph.targetName\)/);
 assert.match(s,/run\.relayMax = ph\.hp; run\.relayHp = ph\.hp/);
 assert.match(s,/cm\.group\.position\.set\(zx, world\.groundHeight\(zx, zz, 999\), zz\)/);
 assert.match(s,/run\.relayRetry = 0.9/);assert.match(s,/restartPhase\(true\)/);
 assert.equal(m.phases[0].mode,'escort');assert.equal(m.phases[1].hp,420);
});
test('actual source defence/retry runs 4/2/5 and exact once-only choice + phase credits',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM03Choice',`
 let missionIdx=2,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:1,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false};
 const save={credits:0,choices:{}},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0};enemies.push(e);return e;};
 let settlements=0;const missionComplete=()=>{run.finished=true;settlements++;};
 const startPhase=(i,g=0)=>{run.phaseIdx=i;run.groupIdx=g;run.relayRetry=0;const c=MISSIONS[2].choice;run.choice=restoredM03Choice(world,2,i,c,run.choiceOutcome,save.choices)?{...c,leftT:0,resolved:true}:{...c,leftT:c.timeoutSec,resolved:false};world.createRelay(8,20,'Relay');run.relayMax=run.relayHp=MISSIONS[2].phases[1].hp;spawnGroup(g);};
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {hero,run,save,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},start:()=>startPhase(1),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);
 const world=createM03RoadWorld(new T.Scene(),assets,{});const h=factory(world,MISSIONS,T,restoredM03Choice);
 h.start();assert.equal(h.run.relayHp,420);assert.equal(h.enemies.length,4);h.hero.pos.set(-16,.17,-4);h.update(1/60);
 assert.equal(h.save.credits,75);assert.equal(h.save.choices.ch03_shuttle,'saved_shuttle');assert.ok(h.run.choice.resolved);
 h.run.relayHp=0;h.update(1/60);assert.equal(h.run.relayRetry,.9);h.update(.4);assert.equal(h.token,7);h.update(.51);
 assert.equal(h.token,8);assert.equal(h.run.relayHp,420);assert.equal(h.enemies.length,4);assert.equal(world.circles.length,1);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);
 assert.equal(h.save.credits,75);assert.ok(h.run.choice.resolved);h.choose('B');assert.equal(h.save.credits,75);
 for(const n of [4,2,5]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
 assert.equal(h.settlements,1);assert.equal(h.save.credits,105);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.save.credits,105);world.dispose();
});
