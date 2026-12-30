import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM15NativeAssets,createM15NativeCommunity} from '../src/m15ChapterWorld.js';
import {chapterWorldReview,chapterGeographyReport,preloadChapterGeography} from '../src/chapterWorld.js';
import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cameraRelative} from '../src/groundOrbit.js';import {Input} from '../src/input.js';import {cover} from '../src/combat.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM15NativeAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM15NativeCommunity(scene,a,PALETTES[0]),m=MISSIONS[14],q='?shatteredOrbitPreview=1&qaMissionSelect=1',vec=(x,y,z)=>new T.Vector3(x,y,z);
test.after(()=>{w.dispose();a.dispose();});
test('actual native community geography opt-in only, original source anchors, physical C01/optional C02 owners untouched',()=>{
 assert(chapterWorldReview(q,14));for(const s of ['', '?shatteredOrbitPreview=1','?chapterWorlds=1',q+'&chapterWorlds=0'])assert(!chapterWorldReview(s,14));
 assert.equal(w.chapterId,'M15.restoredCommunity');assert.equal(w.stats.streets,3);assert.equal(w.stats.bridges,4);assert(w.group.getObjectByName('M15_Original_Clean_Irrigation_Water'));assert.equal(m.phases[0].mode,'escort');
 assert.deepEqual(m.phases[1].points,[[30,-28],[-32,6],[6,34]]);assert.equal(m.phases[2].name,'ROADKEEPER');
 for(const [i,[x,z]]of m.phases[1].points.entries()){assert(w.supports(x,z,1.5));assert(w.nav.clearance(x,z)>=1.5);w.setBeacon(i,x,z,true);assert.deepEqual(w.beacons[i].group.position.toArray(),[x,.17,z]);assert(w.beacons[i].group.visible);w.setBeacon(i,x,z,false);assert(!w.beacons[i].group.visible);}
 assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);assert.equal(chapterGeographyReport(q,14,w,null).status,'active');
});
test('real deck rays and actual accessible headroom, water channel has no phantom floor; every source path collision supported',()=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster(),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.beacons.some(b=>o.parent===b.group))meshes.push(o);});
 let checked=0;for(let x=-37;x<=37;x++)for(let z=-38;z<=38;z++){if(w.nav.clearance(x,z)<.65)continue;
  ray.set(vec(x,1.2,z),vec(0,-1,0));ray.far=1.3;const h=ray.intersectObjects(meshes,false)[0];assert(h&&Math.abs(h.point.y-.17)<.05,[x,z,h?.point.y]);
  ray.set(vec(x,.4,z),vec(0,1,0));ray.far=4;assert.equal(ray.intersectObjects(meshes,false).length,0,[x,z]);checked++;
 }
 assert.equal(checked,4518);
 for(const z of [-36,-16,0,20,37]){ray.set(vec(-13,1.2,z),vec(0,-1,0));ray.far=1.2;assert.equal(ray.intersectObjects(meshes,false).length,0,[z]);assert(!w.supports(-13,z,.45));}
 let start=[0,11];for(const target of m.phases[1].points){const path=w.nav.findPath(...start,...target,.75);assert(path?.length>=2);
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=d/.1;j++){const t=j*.1/d,p=vec(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t);const before=p.clone();w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));assert(before.distanceTo(p)<.06);}}
  start=target;
 }
 for(let x=-12;x<=12;x++){assert(w.nav.clearance(x,-26)>=1.5);assert(w.nav.findPath(0,11,x,-26,1.4)?.length>=2);}
 assert(cover(vec(-18,.55,-15),vec(-7,.55,-15),w,null,false,.05).t<1);console.log('Native floor/headroom samples',checked);
});
test('dense grounded/elevated support and native keyboard/touch 30/60 routes to all three shelter points',()=>{
 let count=0;for(const y of [.17,1.3,7])for(let x=-40;x<=40;x+=.5)for(let z=-41;z<=41;z+=.5){const p=vec(x,y,z);w.resolveXZ(p,.45,y);assert(w.supports(p.x,p.z,.45));if(y===.17)assert(w.nav.clearance(p.x,p.z)>=.44999,[x,z,p.toArray(),w.nav.clearance(p.x,p.z)]);count++;}assert(count>79000);
 const axis=(device,x,y)=>{const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return [ctx.moveX,ctx.moveY];};
 for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
 for(const hz of [30,60]){const p=vec(0,.17,11);for(const target of m.phases[1].points){const path=w.nav.findPath(p.x,p.z,...target,.75);assert(path?.length>=2);
  for(const t of path.slice(1)){for(let i=0;i<3000&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),v=cameraRelative(Math.PI,dx/d,-dz/d),s=Math.min(d,4.2/hz);p.x+=v.x*s;p.z+=v.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));}assert(Math.hypot(t.x-p.x,t.z-p.z)<.1);}
  assert(Math.hypot(p.x-target[0],p.z-target[1])<.1);
 }}
 console.log('Native footprint probes',count);
});
test('native source world construction, resource cleanup and actual pad/beacon toggle remain idempotent',()=>{
 const own=new Set(),borrowed=new Set();for(const o of Object.values(a.nodes))o.traverse(n=>{if(n.geometry)borrowed.add(n.geometry);for(const m of [n.material].flat())if(m)borrowed.add(m);});
 let shared=0;for(const r of borrowed)r.addEventListener?.('dispose',()=>shared++);
 const s=new T.Scene(),v=createM15NativeCommunity(s,a,PALETTES[0]);v.group.traverse(o=>{if(o.geometry&&!borrowed.has(o.geometry))own.add(o.geometry);for(const m of [o.material].flat())if(m&&!borrowed.has(m))own.add(m);});
 let released=0;for(const r of own)r.addEventListener('dispose',()=>released++);
 v.setGravPads(m.gravPads);v.setBeacon(0,30,-28,true);v.setBeacon(0,30,-28,false);v.dispose();v.dispose();assert.equal(s.children.length,0);assert.equal(shared,0);assert.equal(released,own.size);
 const v2=createM15NativeCommunity(s,a,PALETTES[0]);v2.dispose();assert.equal(s.children.length,0);
 const bad={...a,nodes:{...a.nodes,IrrigationCanal:{traverse(){},clone(){throw Error('injected');}}}};let n=0;const old=T.BoxGeometry.prototype.dispose;T.BoxGeometry.prototype.dispose=function(){n++;return old.call(this);};
 try{assert.throws(()=>createM15NativeCommunity(s,bad,PALETTES[0]),/injected/);assert(n>=6);assert.equal(s.children.length,0);}finally{T.BoxGeometry.prototype.dispose=old;}
});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
test('actual native loadMissionWorld installs M15 only QA and retires old world on fallback',()=>{
 const s=new T.Scene(),section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));
 const ctx={world:null,scene:s,m15NativeAssets:a,chapterWorldReview,createM15NativeCommunity,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';s.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const fn=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);fn(14);assert.equal(ctx.world.chapterId,'M15.restoredCommunity');assert.equal(s.children.length,1);fn(14);assert.equal(s.children.length,1);
 ctx.previewSearch=q+'&chapterWorlds=0';fn(14);assert.equal(ctx.world.group.name,'stock');assert.equal(s.children.length,1);ctx.previewSearch=q;ctx.m15NativeAssets={nodes:{}};fn(14);assert.equal(ctx.world.group.name,'stock');assert.equal(ctx.chapterGeographyFailure,'native world construction failed');ctx.world.dispose();
 const line=src.split('\n').find(l=>l.includes("if(m15NativeAssets)window.addEventListener('pagehide'"));const calls=[],p={world:{chapterId:'M15.restoredCommunity',dispose(){calls.push('world')}},m15NativeAssets:{dispose(){calls.push('bundle')}},window:{addEventListener(_,fn){p.cb=fn}}};Function('ctx',`with(ctx){${line}}`)(p);p.cb({persisted:true});assert.deepEqual(calls,[]);p.cb({persisted:false});assert.deepEqual(calls,['world','bundle']);
});
test('actual pinned loader rejects corrupt sibling, retires late root once',async()=>{
 const real=new GLTFLoader();let resources=[];const loader={parseAsync:async(b,p)=>{const g=await real.parseAsync(b,p),set=new Set();g.scene.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m)set.add(m);});const r={count:0,size:set.size};for(const x of set)x.addEventListener('dispose',()=>r.count++);resources.push(r);return g;}};
 await assert.rejects(load({loader,fetchAsset:n=>n.includes('collisions')?new Uint8Array(3):read(n)}),/SHA/);assert(resources[0].size>0);assert.equal(resources[0].count,resources[0].size);
 resources=[];const ac=new AbortController();let finish,ready;const decoded=new Promise(r=>ready=r),held=new Promise(r=>finish=r);
 const pending=load({signal:ac.signal,loader:{parseAsync:async(b,p)=>{const g=await loader.parseAsync(b,p);ready();await held;return g;}}});await decoded;ac.abort();finish();await assert.rejects(pending,/cancelled/);assert.equal(resources[0].count,resources[0].size);
});
test('actual native phase owner preserves escort and exact C02 beacon rescue/retry, actual C03 ROADKEEPER + original result once',()=>{
 const cut=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b)),world=createM15NativeCommunity(new T.Scene(),a,PALETTES[0]);
 const factory=new Function('world','MISSIONS','T',`
 let missionIdx=14,runToken=7,elapsed=60,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,state='playing';
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),startT:0,score:10,kills:1,shots:0,hits:0,damageTaken:0,deaths:0,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:100,choices:{},ranks:{},unlocked:15},missionLab=null,previewSearch='',input={device:'touch',exitLock(){}};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){}},hud={};const marker={visible:false,position:new T.Vector3()},_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=()=>{},updateTouchVisibility=()=>{},formatTime=String,formatRankBonus=String,playCutscene=()=>{},setTimeout=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>String(n),variantFor=(d,k)=>k,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[],qaMissionSelect=false,combatFeelEnabled=false,restoredM03Choice=()=>false;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,hp:100,maxHp:100,flashT:0};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{};
 const enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false,enterShelterTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterM02TerraceTrial=()=>false,enterM09QuietTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false;
 const RANK_BONUS={A:180},RANK_ORDER={A:3},missionRank=()=> 'A';let writes=0,launches=[];const persist=()=>writes++;const launchCourse=(training,opts)=>launches.push({training,opts});
 ${cut('resolveChoice','spawnGroup')}
 ${cut('spawnGroup','startPhase')}
 ${cut('startPhase','startStockRescue')}
 ${cut('startStockRescue','startStockBoss')}
 ${cut('startStockBoss','enemiesLeftText')}
 ${cut('enemiesLeftText','completePhase')}
 ${cut('completePhase','updatePhase')}
 ${cut('updatePhase','restartPhase')}
 ${cut('restartPhase','startMission')}
 ${cut('missionComplete','failMissionToTitle')}
 return {run,save,hero,hud,launches,get token(){return runToken},get writes(){return writes},start:()=>startPhase(0),complete:completePhase,update:(dt)=>updatePhase(dt),retry:()=>restartPhase(true)};`);
 try{
  const h=factory(world,MISSIONS,T);h.start();assert.equal(h.launches.length,1);assert.equal(h.launches[0].opts.mode,'escort');assert.equal(h.save.credits,100);
  h.complete();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);assert(world.beacons.every(b=>b.group.visible));
  h.hero.pos.set(30,.17,-28);h.update(1/60);assert.equal(h.run.rescueIdx,1);assert(!world.beacons[0].group.visible);assert.equal(h.save.credits,130);
  h.retry();assert.equal(h.token,8);assert.equal(h.run.rescueIdx,0);assert(world.beacons.every(b=>b.group.visible));assert.equal(h.save.credits,130);
  for(const target of m.phases[1].points){const p=h.hero.pos,path=world.nav.findPath(p.x,p.z,...target,.75);assert(path?.length>=2);
   for(const t of path.slice(1))for(let i=0;i<3000&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),s=Math.min(d,4.2/60);p.x+=dx/d*s;p.z+=dz/d*s;world.resolveXZ(p,.45,p.y);assert(world.supports(p.x,p.z,.45));h.update(1/60);}
  }
  assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,160);assert(world.beacons.every(b=>!b.group.visible));assert.equal(h.run.bossRef.kind,'brute');assert.equal(h.hud.objective.label,'ROADKEEPER');
  h.retry();assert.equal(h.token,9);assert.equal(h.save.credits,160);assert(world.supports(h.run.bossRef.pos.x,h.run.bossRef.pos.z,1.5));
  h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);assert(h.run.finished);assert.equal(h.save.credits,1190);assert.equal(h.run.creditsEarned,1090);assert.equal(h.writes,1);h.complete();assert.equal(h.writes,1);assert.equal(h.save.credits,1190);
 }finally{world.dispose();}
});
