import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM18ChapterAssets,createM18ChapterWorld,M18_VOIDS} from '../src/m18ChapterWorld.js';
import {chapterWorldReview,chapterGeographyReport,preloadChapterGeography} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {cameraRelative} from '../src/groundOrbit.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM18ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM18ChapterWorld(scene,a,PALETTES[0]),m=MISSIONS[17];
const q='?qaMissionSelect=1&shatteredOrbitPreview=1';
test.after(()=>{w.dispose();a.dispose();});
test('native geography QA/default resolver, ordinary/explicit optout, actual source objectives unchanged',()=>{
 assert(chapterWorldReview(q,17));assert(chapterWorldReview('?qaMissionSelect=1&chapterWorlds=1',17));for(const s of ['', '?shatteredOrbitPreview=1','?qaMissionSelect=1&chapterWorlds=0&shatteredOrbitPreview=1'])assert(!chapterWorldReview(s,17));
 assert.equal(w.chapterId,'M18.wayfinderTerrace');assert.equal(w.stats.tileCount,190);assert.equal(w.stats.batches,9);assert(w.group.getObjectByName('M18_HollowGate_OriginalSectors'));
 assert.deepEqual(m.phases[0].groups,[['drone',6],['walker',3],['turret',2]]);assert.deepEqual(m.phases[1].pos,[0,-42]);assert.equal(m.phases[2].type,'boss');assert.equal(m.reward,1500);
 assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 assert.equal(chapterGeographyReport(q,17,w,null).status,'active');assert.equal(chapterGeographyReport(q,17,{}, {reason:'decode fault'}).reason,'decode fault');
});
test('native all real wave counts at every sampled legal hero location, safe connected enemy paths',()=>{
 let samples=0;
 for(let x=-29;x<=29;x+=3)for(let z=-44;z<=29;z+=3){if(w.nav.clearance(x,z)<.6||!w.supports(x,z,.45))continue;
  for(const [kind,n] of m.phases[0].groups){const p=w.spawnPoints(n,kind==='turret'?16:18,46,[[x,z]]);assert.equal(p.length,n);
   for(const [px,pz]of p){assert.ok(w.nav.clearance(px,pz)>=2);assert(w.supports(px,pz,2));assert(Math.hypot(px-x,pz-z)>=10);}
   samples++;
  }
 }
 assert(samples>1000);for(const p of w.spawnPoints(6,18,46,[[0,11]]))assert(w.nav.findPath(...p,0,11,.8)?.length>=2);
 for(const x of [-12,-6,0,6,12])assert(w.nav.findPath(x,-26,0,-42,1.6)?.length>=2);
 console.log('Spawn samples',samples);
});
test('actual floor mesh ray matches supported decks, both voids have no hidden walk surface, gate goal unchanged',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster(),meshes=[];w.group.traverse(o=>{if(o.isMesh)meshes.push(o);});
 let hit=0,miss=0;
 for(let x=-29.5;x<=29.5;x+=2)for(let z=-45.5;z<=29.5;z+=2){
  ray.set(new T.Vector3(x,1.5,z),new T.Vector3(0,-1,0));ray.far=1.5;
  const i=ray.intersectObjects(meshes,false)[0];
  if(w.supports(x,z,.50)&&w.nav.clearance(x,z)>.6){assert(i,'missing actual deck at '+x+','+z);assert(Math.abs(i.point.y-.17)<.11,'deck height '+i.point.y);hit++;}
  else if(M18_VOIDS.slice(0,2).some(v=>x>v.minX+.5&&x<v.maxX-.5&&z>v.minZ+.5&&z<v.maxZ-.5)){assert(!i,'invisible floor over shaft '+x+','+z);miss++;}
 }
 assert(hit>700&&miss>30);console.log('Deck ray samples',hit,'void samples',miss);
});
test('manual native camera-relative movement follows real nav from spawn to exact gate at 30/60, prevents edges and rail crossings',()=>{
 for(const hz of [30,60]){
  const p=new T.Vector3(0,.17,11),path=w.nav.findPath(p.x,p.z,0,-42,.7);assert(path?.length>=2);
  for(const target of path.slice(1)){
   for(let i=0;i<2000&&Math.hypot(target.x-p.x,target.z-p.z)>.08;i++){
    const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),yaw=Math.PI;
    // invert the native cameraRelative mapping for wanted world direction
    const inputX=-Math.cos(yaw)*dx/d+Math.sin(yaw)*dz/d,inputY=Math.sin(yaw)*dx/d+Math.cos(yaw)*dz/d;
    const v=cameraRelative(yaw,inputX,inputY),s=Math.min(d,4.2/hz);p.x+=v.x*s;p.z+=v.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));
   }
   assert(Math.hypot(target.x-p.x,target.z-p.z)<.1);
  }
  assert(Math.hypot(p.x,p.z+42)<.1);
 }
 for(const v of M18_VOIDS){const p=new T.Vector3((v.minX+v.maxX)/2,.17,(v.minZ+v.maxZ)/2);w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));}
 const p=new T.Vector3(-10,.17,0);for(let i=0;i<200;i++){p.x-=.05;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));}assert(p.x>-12);
 assert(cover(new T.Vector3(-10,.62,0),new T.Vector3(-15,.62,0),w,null,false,.05).t<1);
});
test('repeated source world/pad disposal exact once, no borrowed material/geometry destruction',()=>{
 const own=new Set(),borrowed=new Set();for(const o of Object.values(a.nodes))o.traverse(n=>{if(n.geometry)borrowed.add(n.geometry);for(const m of [n.material].flat())if(m)borrowed.add(m);});
 let sharedDisposed=0;for(const r of borrowed)r.addEventListener?.('dispose',()=>sharedDisposed++);
 const s=new T.Scene(),v=createM18ChapterWorld(s,a,PALETTES[0]);assert.equal(s.children.length,1);
 v.group.traverse(o=>{if(o.geometry&&!borrowed.has(o.geometry))own.add(o.geometry);for(const m of [o.material].flat())if(m&&!borrowed.has(m))own.add(m);});
 let count=0;for(const r of own)r.addEventListener('dispose',()=>count++);
 const old=v.gravPads[0].ring.geometry;let pad=0;old.addEventListener('dispose',()=>pad++);v.setGravPads(m.gravPads);assert.equal(pad,1);
 v.dispose();v.dispose();assert.equal(s.children.length,0);assert.equal(sharedDisposed,0);assert.equal(count,own.size);assert.equal(pad,1);
 const v2=createM18ChapterWorld(s,a,PALETTES[0]);v2.dispose();assert.equal(s.children.length,0);
 assert.throws(()=>createM18ChapterWorld(s,{nodes:{}},PALETTES[0]),/incomplete/);assert.equal(s.children.length,0);
});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
test('actual native loadMissionWorld switches to M18 only QA, fallback and old scene cleanup',()=>{
 const s=new T.Scene(),section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));
 const ctx={world:null,scene:s,m18ChapterAssets:a,chapterWorldReview,createM18ChapterWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';s.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const fn=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 fn(17);assert.equal(ctx.world.chapterId,'M18.wayfinderTerrace');assert.equal(s.children.length,1);assert.equal(ctx.world.pal.skyMid,0x20344d);fn(17);assert.equal(s.children.length,1);
 ctx.previewSearch=q+'&chapterWorlds=0';fn(17);assert.equal(ctx.world.group.name,'stock');assert.equal(s.children.length,1);
 ctx.previewSearch=q;ctx.m18ChapterAssets={nodes:{}};fn(17);assert.equal(ctx.world.group.name,'stock');assert.equal(ctx.chapterGeographyFailure,'native world construction failed');
 ctx.world.dispose();assert.equal(s.children.length,0);
});
test('loader actual corrupt sibling and late cancellation retire source roots exactly once',async()=>{
 const real=new GLTFLoader();let resources=[];const loader={parseAsync:async(b,p)=>{const g=await real.parseAsync(b,p);const set=new Set();g.scene.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m)set.add(m);});const r={count:0,size:set.size};for(const x of set)x.addEventListener('dispose',()=>r.count++);resources.push(r);return g;}};
 await assert.rejects(load({loader,fetchAsset:n=>n.includes('collisions')?new Uint8Array(3):read(n)}),/SHA/);assert(resources[0].size>0);assert.equal(resources[0].count,resources[0].size);
 resources=[];const ac=new AbortController();let finish,ready;const decoded=new Promise(r=>ready=r);const held=new Promise(r=>finish=r);
 const pending=load({signal:ac.signal,loader:{parseAsync:async(b,p)=>{const g=await loader.parseAsync(b,p);ready();await held;return g;}}});await decoded;ac.abort();finish();await assert.rejects(pending,/cancelled/);assert.equal(resources[0].count,resources[0].size);
});
test('actual source wave/retry/reach use native geography and native +30 then +30, C03 untouched',()=>{
 const section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const f=new Function('world','MISSIONS','T',`
 let missionIdx=17,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false};
 const save={credits:100},missionLab=null,previewSearch='',input={device:'touch'};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){}},hud={};
 const marker={visible:false,position:new T.Vector3()},_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const spawnEnemy=(kind,x,z)=>{const p=new T.Vector3(x,world.groundHeight(x,z),z);const e={kind,pos:p,dead:false,flashT:0};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const startPhase=(i,g=0)=>{run.phaseIdx=i;run.groupIdx=g;if(i===0)startStockWave(MISSIONS[17].phases[i]);if(i===1)startStockReach(MISSIONS[17].phases[i]);};
 ${section('spawnGroup','startPhase')}
 ${section('startStockReach','startStockRescue')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 return {run,save,hero,hud,marker,get enemies(){return enemies},get token(){return runToken},start:()=>startPhase(0),update:()=>updatePhase(1/60),retry:()=>restartPhase(true)};`);
 const h=f(w,MISSIONS,T);h.start();assert.equal(h.enemies.length,6);assert.equal(h.hud.objective.text,m.phases[0].text);
 h.hero.pos.set(25,.17,12);h.hero.hp=0;h.retry();assert.equal(h.token,8);assert.deepEqual(h.hero.pos.toArray(),[0,.17,11]);assert.equal(h.hero.hp,100);assert.equal(h.enemies.length,6);assert.equal(h.save.credits,100);
 for(const count of [6,3,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,count);for(const e of alive){assert(w.supports(e.pos.x,e.pos.z,2));e.dead=true;}h.update();}
 assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert.deepEqual(h.marker.position.toArray(),[0,2.57,-42]);assert(h.marker.visible);
 h.hero.pos.set(0,.17,-38);h.update();assert.equal(h.save.credits,130);
 for(let i=0;i<120;i++){h.hero.pos.z-=4.2/60;w.resolveXZ(h.hero.pos,.45,h.hero.pos.y);h.update();if(h.run.phaseIdx===2)break;}
 assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,160);assert.equal(h.run.creditsEarned,60);assert.equal(h.marker.visible,false);h.update();assert.equal(h.save.credits,160);
});
test('actual native Input.poll keyboard/touch drive identical corridor movement and blocked shaft',async()=>{
 const {Input}=await import('../src/input.js');
 const axis=(device,x,y)=>{const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};
  if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};
  Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];};
 for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
 for(const dev of ['keyboard','touch']){
  const p=new T.Vector3(-10,.17,0),step=(x,y)=>{const d=cameraRelative(Math.PI,...axis(dev,x,y));p.x+=d.x*4.2/120;p.z+=d.z*4.2/120;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));};
  for(let i=0;i<250;i++)step(-1,0);assert(p.x>-12);
  for(let i=0;i<650;i++)step(0,1);assert(p.z<-17);
  for(let i=0;i<280;i++)step(-1,0);assert(p.x<-18);
 }
});
