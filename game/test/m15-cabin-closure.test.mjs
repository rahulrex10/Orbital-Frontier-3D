import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM15NativeAssets,createM15NativeCommunity} from '../src/m15ChapterWorld.js';import {loadM15CabinAssets,createM15CabinClosure,m15CabinGate,recordM15CabinPrior,carryM15CabinPrior,takeM15CabinInput,M15_CABIN_STANDS} from '../src/m15CabinClosure.js';import {MISSIONS} from '../src/story.js';import {cameraRelative} from '../src/groundOrbit.js';import {cover} from '../src/combat.js';import * as finale from '../src/finalePostRuntime.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),loader=new GLTFLoader();loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
const a=await loadM15NativeAssets({loader,fetchAsset:get}),b=await loadM15CabinAssets({loader,fetchAsset:get}),m=MISSIONS[14],ph=m.phases[2],q='?qaMissionSelect=1&shatteredOrbitPreview=1&m15CabinClosure=1',v=(x,y,z)=>new T.Vector3(x,y,z);
test.after(()=>{a.dispose();b.dispose();});
function make(token=7,physical=false,start=[6,34]){const scene=new T.Scene(),w=createM15NativeCommunity(scene,a,{}),prior=recordM15CabinPrior(14,1,m.phases[1],token,physical?0:3,physical),gate=m15CabinGate(q,14,2,ph,token,prior,w,b,false,true),hero={pos:v(start[0],.17,start[1]),grounded:true,flight:false,deadT:-1},o=createM15CabinClosure(w,b,gate,hero.pos);scene.updateMatrixWorld(true);return{scene,w,o,hero,token,prior,end(){o.dispose();w.dispose();}};}
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function walker(f,hz,advance=()=>f.o.step(1/hz,f.hero,f.token)){const {hero,w}=f,p=hero.pos;
 function to(x,z){w.nav.invalidate();const path=w.nav.findPath(p.x,p.z,x,z,.64);assert(path?.length>=2,[p.toArray(),x,z]);for(const goal of path.slice(1)){let n=0;while(D(p,goal)>.075&&n++<hz*45){const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,k=cameraRelative(yaw,0,-1),step=Math.min(d,4.2/hz);p.x+=k.x*step;p.z+=k.z*step;w.resolveXZ(p,.45,p.y);p.y=w.groundHeight(p.x,p.z);assert(w.supports(p.x,p.z,.45));advance();}assert(n<hz*45,[p.toArray(),goal]);}}
 return{to,advance};
}
function play(hz,physical){const f=make(7,physical,physical?[0,11]:[6,34]),{o,w,hero,prior,token,scene}=f,k=walker(f,hz);try{
 assert(o.actors.length===2&&o.routes.length===3);assert(!o.action(hero));k.to(...M15_CABIN_STANDS.lira);assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'window');k.to(...M15_CABIN_STANDS.window);hero.flight=true;assert(!o.action(hero));hero.flight=false;assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'rest');
 const snap=o.snapshot(hero);o.step(1,hero,token+1);assert.deepEqual(o.snapshot(hero),snap);assert(!o.action(hero));
 // Actual seated-height camera ray passes through the real open window.
 scene.updateMatrixWorld(true);const view=snap.view,eye=v(...view.eye),t=v(...view.target),ray=new T.Raycaster();ray.set(eye,t.clone().sub(eye).normalize());ray.far=6.0;assert.equal(ray.intersectObject(o.group,true).length,0);
 for(let i=0;i<hz;i++)k.advance();assert(o.action(hero));
 if(physical){assert.equal(o.snapshot(hero).stage,'observed');assert(o.snapshot(hero).priorFarewell);assert(!o.snapshot(hero).releaseStarted);assert.equal(o.snapshot(hero).glider,null);assert(!o.gliderRoot.visible);}
 else{assert.equal(o.snapshot(hero).stage,'release');assert(!o.action(hero));let n=0,maxZ=-Infinity,minZ=Infinity;while(o.snapshot(hero).stage==='release'&&n++<hz*6){k.advance();const p=o.snapshot(hero).glider;minZ=Math.min(minZ,p[2]);maxZ=Math.max(maxZ,p[2]);}assert.equal(o.snapshot(hero).stage,'observed');assert(o.snapshot(hero).releaseDone);assert(minZ<-45&&maxZ>-28);}assert.equal(o.claim(token,ph,prior),null);assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'depart');assert(!o.action(hero));k.to(...M15_CABIN_STANDS.depart);assert(o.action(hero));assert.equal(o.snapshot(hero).stage,'done');assert.equal(o.claim(token+1,ph,prior),null);const handoff=o.claim(token,ph,prior);assert(handoff&&handoff.completeSourcePhase&&handoff.currencyDelta===0);assert.equal(handoff.priorKind,physical?'verified-community':'native-shelters');assert.equal(o.claim(token,ph,prior),null);return{hz,physical,glider:o.snapshot(hero).glider,end:hero.pos.toArray(),elapsed:o.snapshot(hero).elapsed};
 }finally{f.end();}}
test('actual M15 native player walk, Lira and Taro rigs, physical cabin window POV, original glider release and departure at 30/60',()=>{
 const r=[play(30,false),play(60,false),play(30,true),play(60,true)];console.log('M15 cabin results',JSON.stringify(r));for(const x of r)if(x.physical)assert.equal(x.glider,null);else assert(v(...x.glider).distanceTo(v(.6,6.2,-46))<1e-8);assert(Math.abs(r[0].end[0]-r[1].end[0])<.12);
});
test('actual source prior only, no QA direct C03 fabricated proof; exact native retry rotates and invalidates old receipt',()=>{
 assert.equal(recordM15CabinPrior(14,1,m.phases[1],7,2),null);assert.equal(recordM15CabinPrior(14,2,ph,7,3),null);
 const f=make();try{assert.equal(m15CabinGate(q,14,2,ph,7,null,f.w,b,false,true),null);assert.equal(m15CabinGate(q,14,2,ph,7,{...f.prior},f.w,b,false,true),null);assert.equal(m15CabinGate(q,14,2,ph,7,f.prior,f.w,b,false,false),null);assert.equal(m15CabinGate(q,14,2,ph,7,f.prior,f.w,b,false,true,true),null);
 const next=carryM15CabinPrior(f.prior,14,2,ph,7,8);assert(next);assert.equal(m15CabinGate(q,14,2,ph,7,f.prior,f.w,b,false,true),null);assert(m15CabinGate(q,14,2,ph,8,next,f.w,b,false,true));assert.equal(carryM15CabinPrior(f.prior,14,2,ph,7,8),null);
 }finally{f.end();}
});
test('native doorway and walls have actual floor/camera collision; skip/abort returns resources and native geometry unchanged',async()=>{
 const f=make(),{w,o,scene}=f;try{
  const ray=new T.Raycaster(v(2,1.3,-20),v(0,0,-1),0,3.4);assert.equal(ray.intersectObject(o.group,true).length,0);
  // Actual side wall blocks capsule and native camera/cover; raised lintel
  // does not block a grounded capsule through the door.
  const p=v(5.05,.17,-25),old=p.clone();w.resolveXZ(p,.45,p.y);assert(p.distanceTo(old)>.1);assert(w.nav.clearance(p.x,p.z)>=.44);
  assert(cover(v(3,1.5,-25),v(7,1.5,-25),w,null,false,.1).t<1);
  const low=v(2,.17,-22),lp=low.clone();w.resolveXZ(low,.45,low.y);assert(low.distanceTo(lp)<.001);
  const high=v(2,2.8,-22),hp=high.clone();w.resolveXZ(high,.45,high.y);assert(high.distanceTo(hp)>.1);
  const baseCount=w.boxes.length-o.solids.length,navCount=w.nav.boxes.length-o.solids.length;assert(o.skip());assert.equal(o.claim(f.token,ph,f.prior),null);o.dispose();o.dispose();assert.equal(w.boxes.length,baseCount);assert.equal(w.nav.boxes.length,navCount);assert.equal(o.group.parent,null);
 }finally{f.end();}
 let resolve,start;const hold=new Promise(r=>resolve=r),started=new Promise(r=>start=r),ctl=new AbortController();let decoded;
 const pending=loadM15CabinAssets({signal:ctl.signal,fetchAsset:get,loader:{parseAsync:async(b,p)=>{decoded=await loader.parseAsync(b,p);start();await hold;return decoded;}}});await started;let disposed=0;decoded.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));ctl.abort();resolve();await assert.rejects(pending,/cancelled/);assert(disposed>0);
 await assert.rejects(loadM15CabinAssets({loader,fetchAsset:async n=>{const raw=await get(n);raw[45]^=1;return raw;}}),/SHA/);
 const input={pressed:new Set(['melee','confirm','lock','dash']),moveX:.6,lookDX:.1};assert.deepEqual(takeM15CabinInput(input),{action:true,skip:true,lookX:.1,lookY:0});assert.deepEqual([...input.pressed],['dash']);assert.equal(input.moveX,.6);
});

const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
const section=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('));
const cabinHost=src.slice(src.indexOf('function noteM15CabinRecovery('),src.indexOf('// ---------------- world / mission loading'));
const factory=new Function('world','MISSIONS','T','finale','previewSearch','m15CabinAssets','m15CabinGate','createM15CabinClosure','takeM15CabinInput','recordM15CabinPrior','carryM15CabinPrior',`
 let m15CabinTrial=null,m15CabinPrior=null,m15CabinRecoveryToken=null,m15CabinCommittedToken=null,m15CabinBypassed=false; let missionIdx=14,runToken=7,elapsed=60,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false,finalEncounter=null,m18SourceReceipts=[];
 const finalEncounterAssets={},finalSourceReceipts=[],m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,bikeTrial=null,moonTrial=null,m09QuietTrial=null,m07DistributionTrial=null,m07ResolvedToken=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100},grounded:true,deadT:-1,flight:false};
 const heroModel={skinUpdate:false,removeSkin:false};const camera=new T.PerspectiveCamera();
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),m18NonlethalResolved:false,m18NonlethalAttempted:false,startT:0,score:10,kills:1,shots:0,hits:0,damageTaken:0,deaths:0,maxCombo:1,slingshots:0,choiceOutcome:null};
 const save={credits:100,choices:{},ranks:{},unlocked:15,started:true},missionLab=null,input={device:'touch',pressed:new Set(),exitLock(){}},qaMissionSelect=true,combatFeelEnabled=false;let state='playing';
 const {recordM18Receipt,carryM18ReceiptsOnRetry,canStartNonlethalFinale,canStartPostFinale}=finale;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},burst(){},starburst(){},shockwave(){}},hud={},marker=new T.Object3D(),_v1=new T.Vector3();
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const V=(x,y,z)=>new T.Vector3(x,y,z);const choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=()=>{},updateTouchVisibility=()=>{},formatTime=String,formatRankBonus=String,playCutscene=()=>{},setTimeout=()=>{};
 let launches=0;const launchCourse=()=>{launches++;},enterDockTrial=()=>false,enterAnomalyTrial=()=>false,enterBikeTrial=()=>false,enterCarTrial=()=>false,enterVariantTrial=()=>false,enterWorkshopTrial=()=>false,enterMoonTrial=()=>false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterOnfootTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,enterM02TerraceTrial=()=>false,enterM07DistributionTrial=()=>false,m07DistributionEnabled=()=>false;
 const encounterMission=()=>false,enabledRuntimeFlag=(key,search)=>new URLSearchParams(search).get(key)==='1',moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinaleFallback=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 const RANK_BONUS={A:180},RANK_ORDER={A:3},missionRank=()=>'A';let writes=0;const persist=()=>writes++;let mounts=0,postMounts=0,receiptOnMount=null;
 const closeFinalEncounter=()=>{finalEncounter=null;};
 const enterFinalEncounter=(present,ph=null)=>{if(ph){mounts++;receiptOnMount=[...m18SourceReceipts];return false;finalEncounter={nonlethal:true,failed:false,phase:ph,settlement:{token:runToken}};return true;}postMounts++;return false;};
 ${cabinHost}
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockReach','startStockRescue')}
 ${section('startStockRescue','startStockBoss')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle')}

 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get writes(){return writes},get o(){return m15CabinTrial?.runtime},get prior(){return m15CabinPrior},get launches(){return launches},input,action:()=>{input.pressed.add('melee');stepM15CabinBeforeHero();input.pressed.clear();},skip:()=>{input.pressed.add('lock');stepM15CabinBeforeHero();input.pressed.clear();},clear:clearM15CabinClosure,start:(i=0)=>startPhase(i),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),complete:completePhase};
 `);




function source(w,assets=b){return factory(w,MISSIONS,T,finale,q,assets,m15CabinGate,createM15CabinClosure,takeM15CabinInput,recordM15CabinPrior,carryM15CabinPrior);}
test('actual native C01/C02 source route, three real shelter beacons, genuine closure gate, retry and one original C03 reward',()=>{
 const w=createM15NativeCommunity(new T.Scene(),a,{}),h=source(w);try{
  h.start();assert.equal(h.launches,1);assert.equal(h.run.phaseIdx,0);h.complete();assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,130);
  const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));
  assert(w.beacons.every(x=>x.group.visible));for(const point of m.phases[1].points)k.to(...point);
  assert.equal(h.run.phaseIdx,2);assert(h.o);assert.equal(h.save.credits,160);assert.equal(h.prior.kind,'native-shelters');assert.equal(h.enemies.length,0);
  h.complete();assert.equal(h.save.credits,160);const old=h.o,prior=h.prior;h.retry();assert.equal(h.token,8);assert.notEqual(h.o,old);assert.notEqual(h.prior,prior);assert.equal(h.prior.token,8);assert.equal(h.save.credits,160);
  k.to(...M15_CABIN_STANDS.lira);h.action();h.update(1/60);k.to(...M15_CABIN_STANDS.window);h.action();h.update(1/60);for(let i=0;i<60;i++)h.update(1/60);h.action();h.update(1/60);for(let i=0;i<300&&h.o.snapshot(h.hero).stage==='release';i++)h.update(1/60);assert.equal(h.o.snapshot(h.hero).stage,'observed');h.action();h.update(1/60);k.to(...M15_CABIN_STANDS.depart);h.action();h.update(1/60);
  assert(h.run.finished);assert.equal(h.o,undefined);assert.equal(h.save.credits,100+90+820+180);assert.equal(h.writes,1);h.complete();assert.equal(h.writes,1);
 }finally{h.clear();w.dispose();}
});
test('actual source direct QA C03 without preceding receipt retains Roadkeeper, and explicit closure skip returns stock once',()=>{
 const directW=createM15NativeCommunity(new T.Scene(),a,{}),d=source(directW);try{d.start(2);assert.equal(d.o,undefined);assert.equal(d.enemies.length,1);assert.equal(d.enemies[0].kind,'brute');assert.equal(d.save.credits,100);}finally{d.clear();directW.dispose();}
 const w=createM15NativeCommunity(new T.Scene(),a,{}),h=source(w);try{h.start();h.complete();const f={w,hero:h.hero,get o(){return h.o},get token(){return h.token}},k=walker(f,60,()=>h.update(1/60));for(const point of m.phases[1].points)k.to(...point);assert(h.o);h.skip();h.update(1/60);assert.equal(h.o,undefined);assert.equal(h.enemies.length,1);assert.equal(h.save.credits,160);assert.equal(h.enemies[0].kind,'brute');h.update(1/60);assert.equal(h.enemies.length,1);h.retry();assert.equal(h.o,undefined);assert.equal(h.enemies.length,1);assert.equal(h.save.credits,160);}finally{h.clear();w.dispose();}
});

test('actual clone ownership on Taro missing clip and post-clone mixer failure; original pinned resources remain live',()=>{
 const borrowed=new Set();for(const id of ['lira','taro'])b.roots[id].scene.traverse(o=>{if(o.skeleton)borrowed.add(o.skeleton);});
 const clone0=T.Skeleton.prototype.clone,dispose0=T.Skeleton.prototype.dispose,clip0=T.AnimationMixer.prototype.clipAction;
 const originalAnimations=b.roots.taro.animations,allocated=new Set(),retired=new Map();
 T.Skeleton.prototype.clone=function(){const c=clone0.call(this);allocated.add(c);return c;};
 T.Skeleton.prototype.dispose=function(){retired.set(this,(retired.get(this)||0)+1);return dispose0.call(this);};
 try{
  for(const mode of ['missing','mixer']){
   allocated.clear();retired.clear();
   const w=createM15NativeCommunity(new T.Scene(),a,{}),before=w.boxes.length,prior=recordM15CabinPrior(14,1,m.phases[1],7,3),gate=m15CabinGate(q,14,2,ph,7,prior,w,b,false,true);
   try{
    b.roots.taro.animations=mode==='missing'?originalAnimations.filter(x=>x.name!=='Wave'):originalAnimations;
    T.AnimationMixer.prototype.clipAction=function(clip,...args){if(mode==='mixer'&&clip?.name==='Wave')throw Error('injected mixer failure');return clip0.call(this,clip,...args);};
    assert.throws(()=>createM15CabinClosure(w,b,gate,v(6,.17,34)),mode==='missing'?/actor contract taro/:/injected mixer failure/);
    assert(allocated.size>0);for(const sk of allocated)assert.equal(retired.get(sk),1);for(const sk of borrowed)assert(!retired.has(sk));assert.equal(w.boxes.length,before);assert(!w.group.getObjectByName('M15_Native_Cabin_Window_Closure'));
   }finally{b.roots.taro.animations=originalAnimations;T.AnimationMixer.prototype.clipAction=clip0;w.dispose();}
  }
 }finally{T.Skeleton.prototype.clone=clone0;T.Skeleton.prototype.dispose=dispose0;T.AnimationMixer.prototype.clipAction=clip0;b.roots.taro.animations=originalAnimations;}
});
