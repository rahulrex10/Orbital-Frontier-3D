import './nodeImageShim.mjs';import {loadWorker,workerGate,mountWorker,START,SAFE,EXIT} from '../src/m14WorkerRescue.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM14ChapterAssets,createM14VaultWorld,restoredM14Choice} from '../src/m14ChapterWorld.js';import {pulseRequested,pulseGate,mountRelayPulse,verifyPulseStands,STANDS,RETURN} from '../src/m14RelayPulse.js';import {MISSIONS} from '../src/story.js';import {Input} from '../src/input.js';import {cameraRelative} from '../src/groundOrbit.js';import {chapterWorldReview} from '../src/chapterWorld.js';import {enabledRuntimeFlag} from '../src/prototypeRegistry.js';import {missionRank,RANK_BONUS} from '../src/tuning.js';import {qaPhasePlan,freshQaCampaign} from '../src/qaMissionSelect.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),bundle=await loadM14ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal}),world=()=>createM14VaultWorld(new T.Scene(),bundle,{}),m=MISSIONS[13],phase=m.phases[1],query='?m14RelayPulse=1',V=(x,y,z)=>new T.Vector3(x,y,z),gate=(w,qa=false,t=7)=>pulseGate(query,13,1,phase,t,0,qa,false,w);
const workerAssets=await loadWorker({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal});test.after(()=>{workerAssets.dispose();bundle.dispose();});
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),part=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
function makeHost(w,{qa=false,search=query,lower=false}={}){
 const opts={w,qa,search,lower,MISSIONS,T,restoredM14Choice,pulseGate,mountRelayPulse,enabledRuntimeFlag,qaPhasePlan,freshQaCampaign,missionRank,RANK_BONUS,workerGate,mountWorker,m14WorkerAssets:workerAssets};
 return Function('o',`
 const {w:world,qa:qaMissionSelect,search:previewSearch,MISSIONS,T,restoredM14Choice,pulseGate,mountRelayPulse,enabledRuntimeFlag,qaPhasePlan,freshQaCampaign,missionRank,RANK_BONUS,workerGate,mountWorker,m14WorkerAssets}=o;const RANK_ORDER={C:0,B:1,A:2,S:3};
 let missionIdx=13,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(...(o.lower?[-12.5,.15,-16.7]:[0,4.17,11])),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100},grounded:true,deadT:-1};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set(),startT:0,shots:0,hits:0,score:0,deaths:0,damageTaken:0};
 const base=()=>({credits:0,choices:{},settings:{},ranks:{},unlocked:1}),plan=qaPhasePlan(MISSIONS,13,1),save=qaMissionSelect?freshQaCampaign(base,MISSIONS,plan):{credits:100,choices:{},settings:{},ranks:{},unlocked:14},missionLab=null,input={device:'touch'},combatFeelEnabled=false;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={},writes=[],SAVE_KEY='campaign';const localStorage={setItem(k,v){writes.push([k,JSON.parse(v)])}};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const workerLines=[];const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},radio=(speaker,line)=>workerLines.push(line),clearDockInput=()=>{};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,marker=new T.Object3D();
 const encounterMission=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const V=(x,y,z)=>new T.Vector3(x,y,z),choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};let settlements=0;const missionComplete=()=>{if(run.finished)return;settlements++;return nativeMissionComplete({deferPresentation:true});};
 ${part('resolveChoice','spawnGroup')}
 ${part('spawnGroup','startPhase')}
 ${part('startPhase','startStockReach')}
 ${part('enterM14RelayPulse','startStockWave')}
 ${part('startStockWave','startStockRescue')}
 ${part('startStockBoss','enemiesLeftText')}
 ${part('enemiesLeftText','completePhase')}
 ${part('completePhase','updatePhase')}
 ${part('updatePhase','restartPhase')}
 ${part('restartPhase','startMission')}
 ${part('missionComplete','failMissionToTitle').replace('function missionComplete','function nativeMissionComplete')}
 ${src.split('\n').find(line=>line.startsWith('function persist()'))}
 return {hero,run,save,hud,marker,writes,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},start:(i=0,g=0)=>startPhase(i,g),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),choose:resolveChoice,complete:completePhase,persist,stale(){runToken++}};`)(opts);
}
function capture(d,edge=false,held=false){d?.capture({pressed:new Set(edge?['lock']:[]),keys:new Set(),moveX:0,moveY:0,padPrev:[]},held);}
function tick(w,h,hz=60,edge=false,held=false){capture(w.m14RelayPulse||w.m14WorkerRescue,edge,held);h.update(1/hz);}
function walk(w,h,p,hz,device){const target=[...p],hero=h.hero;for(let i=0;i<hz*20&&Math.hypot(target[0]-hero.pos.x,target[1]-hero.pos.z)>.025;i++){const dx=target[0]-hero.pos.x,dz=target[1]-hero.pos.z,d=Math.hypot(dx,dz),ctx={keys:new Set(device==='keyboard'?['KeyW']:[]),_stick:{x:0,y:device==='touch'?-1:0,id:device==='touch'?1:null},gamepad:()=>null,cruise:false};Input.prototype.poll.call(ctx,1/hz);const c=cameraRelative(Math.atan2(dx,dz),ctx.moveX,ctx.moveY),dt=Math.min(1/hz,d/7.4);hero.pos.x+=c.x*7.4*dt;hero.pos.z+=c.z*7.4*dt;w.resolveXZ(hero.pos,.45,hero.pos.y);hero.pos.y=w.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y);(w.m14RelayPulse||w.m14WorkerRescue)?.capture(ctx);h.update(1/hz);}assert(Math.hypot(target[0]-hero.pos.x,target[1]-hero.pos.z)<.12,[target,hero.pos.toArray()]);}
function route(w,h,p,hz,device){const path=w.nav.findPath(h.hero.pos.x,h.hero.pos.z,...p,.72);assert(path?.length>=2,[h.hero.pos.toArray(),p]);for(const n of path.slice(1))walk(w,h,[n.x,n.z],hz,device);}
function waitMode(w,h,mode,hz){for(let i=0;i<hz*6&&!(w.m14RelayPulse.status(h.hero).mode===mode&&w.m14RelayPulse.status(h.hero).remaining>.25);i++)tick(w,h,hz);assert.equal(w.m14RelayPulse.status(h.hero).mode,mode);}
test('exact explicit C02 gate and real source stand/collision proof; no C01 or C03/default change',()=>{const w=world();w.createRelay(-20,10,'Archive Relay');assert(gate(w));assert(!pulseGate(query,13,0,m.phases[0],7,0,false,false,w));assert(!pulseGate(query,13,2,m.phases[2],7,0,false,false,w));assert(!pulseGate(query,13,1,phase,7,1,true,false,w));assert(!pulseRequested(query+'&chapterWorlds=0'));assert(!enabledRuntimeFlag('m14RelayPulse','?shatteredOrbitPreview=1'));assert(enabledRuntimeFlag('m14RelayPulse','?campaignProfile=production'));assert(!enabledRuntimeFlag('m14RelayPulse','?campaignProfile=production&m14RelayPulse=0'));assert(chapterWorldReview(query,13));verifyPulseStands(w);let p=[-12.5,-16.7],checks=0;for(const q of [...STANDS,RETURN]){let path=w.nav.findPath(...p,...q,.72);assert(path?.length>=2);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);for(let j=0;j<=n;j++){let x=T.MathUtils.lerp(a.x,b.x,j/n),z=T.MathUtils.lerp(a.z,b.z,j/n),y=w.groundHeight(x,z,.15),v=V(x,y,z),c=v.clone();w.resolveXZ(c,.45,y);const r=new T.Raycaster(V(x,y+1.8,z),V(0,-1,0),0,2),hit=r.intersectObject(w.group,true)[0];assert(hit&&Math.abs(hit.point.y-y)<.08&&Math.abs(y-.15)<.08&&c.distanceTo(v)<.02,[x,z,y,hit?.point.y]);checks++;}}p=q;}assert(checks>150);w.dispose();});
for(const [hz,device,branch] of [[30,'keyboard','A'],[60,'touch','B']])test('actual native C01 prior or direct QA, choice '+branch+', physical pulse/relay C02 then C03 '+hz+'Hz',()=>{const qa=hz===60,w=world(),h=makeHost(w,{qa,lower:qa});if(!qa){h.start();for(const n of [2,5,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/hz);}}else h.start(1);assert.equal(h.run.phaseIdx,1);const d=w.m14RelayPulse;assert(d);assert.equal(h.run.relayHp,520);const initial=qa?0:130;assert.equal(h.save.credits,initial);h.complete();assert.equal(h.save.credits,initial);
 // Normal enters from prior C01 upper checkpoint; QA direct fixture mirrors the
 // proposed independently developed worker C01 lower-ramp exit. Both use native movement.
 if(!qa){walk(w,h,[0,-16.7],hz,device);walk(w,h,[-12.5,-16.7],hz,device);}
 const choice=m.choice['zone'+branch];route(w,h,choice,hz,device);assert.equal(h.run.choice.resolved,true);assert.equal(h.save.choices.ch14_choir,m.choice['flag'+branch]);assert.equal(h.save.credits,initial+m.choice['reward'+branch]);
 route(w,h,STANDS[0],hz,device);tick(w,h,hz);waitMode(w,h,'closed',hz);tick(w,h,hz,true);assert.equal(h.run.relayHp,440);assert.equal(d.status(h.hero).index,0);tick(w,h,hz,false,true);assert(d.status(h.hero).neutral);tick(w,h,hz);waitMode(w,h,'open',hz);const p=d.status(h.hero).t;d.pause();for(let i=0;i<10;i++)d.tick(h.hero,1/hz,7,true);assert.equal(d.status(h.hero).t,p);d.resume();tick(w,h,hz,true);assert.equal(d.status(h.hero).index,0);tick(w,h,hz);waitMode(w,h,'open',hz);h.hero.grounded=false;tick(w,h,hz,true);assert.equal(d.status(h.hero).index,0);h.hero.grounded=true;tick(w,h,hz);waitMode(w,h,'open',hz);tick(w,h,hz,true);assert.equal(d.status(h.hero).index,1);
 for(const stand of STANDS.slice(1)){route(w,h,stand,hz,device);tick(w,h,hz);waitMode(w,h,'open',hz);tick(w,h,hz,true);}
 assert.equal(d.status(h.hero).index,3);route(w,h,RETURN,hz,device);tick(w,h,hz);tick(w,h,hz,true);assert.equal(d.status(h.hero).state,'confirmPending');tick(w,h,hz,false,true);assert.equal(h.run.phaseIdx,1);tick(w,h,hz);assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,initial+m.choice['reward'+branch]+30);assert(!w.m14RelayPulse);assert.equal(w.relay,null);assert.equal(h.run.bossRef.pos.z,-26);assert.equal(h.enemies.filter(e=>!e.dead).length,1);assert.equal(h.run.creditsEarned,qa?m.choice['reward'+branch]+30:m.choice['reward'+branch]+60);const prior=h.save.credits;h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/hz);assert.equal(h.settlements,1);assert(h.run.finished);const rank=h.save.ranks[13];assert.equal(h.save.credits,prior+30+m.reward+RANK_BONUS[rank]);h.update(1/hz);assert.equal(h.settlements,1);assert.equal(h.writes.length,qa?0:2);if(!qa)assert.equal(h.writes.at(-1)[1].credits,h.save.credits);w.dispose();});
test('active wrong pulse failure, native retry, original choice once, stale and fault fallback none awarded',()=>{const w=world(),h=makeHost(w,{qa:true,lower:true});h.start(1);h.choose('B');const choice=h.save.credits,old=w.m14RelayPulse;route(w,h,STANDS[0],60,'touch');tick(w,h);for(let i=0;i<7;i++){waitMode(w,h,'closed',60);tick(w,h,60,true);if(i<6)tick(w,h);}assert.equal(h.run.relayHp,0);assert.equal(h.run.relayRetry,.9);assert(!w.m14RelayPulse);assert.equal(h.save.credits,choice);h.update(.91);assert.equal(h.token,8);assert(w.m14RelayPulse);assert.notEqual(w.m14RelayPulse,old);assert.equal(h.run.relayHp,520);assert(h.run.choice.resolved);assert.equal(h.save.credits,choice);assert.equal(old.tick(h.hero,1/60,7,true),null);const current=w.m14RelayPulse;current.tick=()=>{throw Error('injected fault')};h.update(1/60);assert(!w.m14RelayPulse);assert.equal(h.enemies.filter(e=>!e.dead).length,6);assert.equal(h.save.credits,choice);w.dispose();});
test('wrong step, stale source and exact cleanup; fallback group checkpoint uses original native wave',()=>{const w=world(),h=makeHost(w,{qa:true,lower:true});h.start(1,1);assert(!w.m14RelayPulse);assert.equal(h.enemies.filter(e=>!e.dead).length,2);w.dispose();const w2=world(),h2=makeHost(w2,{qa:true,lower:true});h2.start(1);let count=0,geo=0;const root=w2.group.getObjectByName('M14_Native_Relay_Pulse_Markers');for(const x of root.children){x.geometry.addEventListener('dispose',()=>{geo++;throw Error('geo')});x.material.addEventListener('dispose',()=>{count++;throw Error('mat')});}h2.stale();h2.update(1/60);assert(!w2.m14RelayPulse);assert.equal(h2.enemies.filter(e=>!e.dead).length,6);assert.equal(geo,3);assert.equal(count,3);assert.equal(h2.save.credits,0);w2.dispose();});
test('initial occupied source choice circle requires actual exit/re-entry, but original timeout and flag-off behavior remain',()=>{const w=world(),h=makeHost(w,{qa:true,lower:true});h.start(1);assert.equal(w.m14RelayPulse.status(h.hero).entryZone,'A');h.update(.016);assert(!h.run.choice.resolved);assert.equal(h.save.credits,0);walk(w,h,[-12.5,-18.1],60,'touch');assert.equal(w.m14RelayPulse.status(h.hero).entryZone,null);walk(w,h,[-12.5,-16.7],60,'touch');assert.equal(h.save.choices.ch14_choir,'broadcast_choir');assert.equal(h.save.credits,120);w.dispose();
 const a=world(),k=makeHost(a,{qa:true,lower:true});k.start(1);k.update(14.9);assert(!k.run.choice.resolved);k.update(.11);assert.equal(k.save.choices.ch14_choir,'broadcast_choir');assert.equal(k.save.credits,120);k.persist();assert.equal(k.writes.length,0);a.dispose();
 const b=world(),j=makeHost(b,{qa:true,lower:true,search:''});j.start(1);assert(!b.m14RelayPulse);j.update(.016);assert.equal(j.save.choices.ch14_choir,'broadcast_choir');assert.equal(j.enemies.filter(e=>!e.dead).length,6);b.dispose();});

test('unavailable native stand falls back to exact 6/2/6 defense without optional reward',()=>{const w=world(),h=makeHost(w,{qa:true,lower:true});const old=w.nav.findPath;w.nav.findPath=()=>null;h.start(1);w.nav.findPath=old;assert(!w.m14RelayPulse);assert.equal(h.enemies.filter(e=>!e.dead).length,6);assert.equal(h.save.credits,0);assert.equal(h.run.relayHp,520);w.dispose();});

for(const [hz,device,branch] of [[30,'keyboard','A'],[60,'touch','B']])test('genuine worker C01 receipt into C02 original choice '+branch+' then rhythm success '+hz+'Hz',()=>{const qa=hz===60,w=world(),h=makeHost(w,{qa,search:query+'&m14WorkerRescue=1'});h.start(0);let worker=w.m14WorkerRescue;assert(worker);assert.equal(h.enemies.filter(e=>!e.dead).length,0);const initial=qa?0:100;assert.equal(h.save.credits,initial);
 walk(w,h,[0,START[2]],hz,device);tick(w,h,hz);tick(w,h,hz,true);assert.equal(worker.status(h.hero).state,'guide');tick(w,h,hz);
 for(let i=0;i<hz*100&&worker.status(h.hero).state==='guide';i++){const p=worker.status(h.hero).worker;walk(w,h,[0,p[2]-1.05],hz,device);tick(w,h,hz);}
 assert.equal(worker.status(h.hero).state,'exit');assert(worker.status(h.hero).workerGrounded);walk(w,h,[0,-16.7],hz,device);walk(w,h,[EXIT[0],EXIT[2]],hz,device);tick(w,h,hz);tick(w,h,hz,true);tick(w,h,hz,false,true);assert.equal(h.run.phaseIdx,0);tick(w,h,hz);assert(!w.m14WorkerRescue);assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,initial+30);assert(w.m14RelayPulse);assert.equal(w.m14RelayPulse.status(h.hero).entryZone,'A');tick(w,h,hz);assert(!h.run.choice.resolved);assert.equal(h.save.credits,initial+30);
 if(branch==='A'){walk(w,h,[-12.5,-18.1],hz,device);assert.equal(w.m14RelayPulse.status(h.hero).entryZone,null);walk(w,h,[-12.5,-16.7],hz,device);}else route(w,h,m.choice.zoneB,hz,device);assert.equal(h.save.choices.ch14_choir,m.choice['flag'+branch]);assert.equal(h.save.credits,initial+30+m.choice['reward'+branch]);
 for(const stand of STANDS){route(w,h,stand,hz,device);tick(w,h,hz);waitMode(w,h,'open',hz);tick(w,h,hz,true);}assert.equal(w.m14RelayPulse.status(h.hero).index,3);route(w,h,RETURN,hz,device);tick(w,h,hz);tick(w,h,hz,true);tick(w,h,hz);assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,initial+60+m.choice['reward'+branch]);assert(!w.m14RelayPulse);assert.equal(h.run.bossRef.pos.z,-26);const prior=h.save.credits;h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/hz);assert.equal(h.settlements,1);assert(h.run.finished);const rank=h.save.ranks[13];assert.equal(h.save.credits,prior+30+m.reward+RANK_BONUS[rank]);h.update(1/hz);assert.equal(h.settlements,1);assert.equal(h.writes.length,qa?0:2);if(!qa)assert.equal(h.writes.at(-1)[1].credits,h.save.credits);w.dispose();});

test('the live relay marker skirts the west gravity pad without adding a required sync',()=>{
 const w=world(),h=makeHost(w,{qa:true,lower:true});
 try{
  w.setGravPads(m.gravPads);
  h.start(1);
  h.choose('A');
  route(w,h,STANDS[0],60,'keyboard');
  tick(w,h);
  waitMode(w,h,'open',60);
  tick(w,h,60,true);
  tick(w,h);
  const d=w.m14RelayPulse,p=h.hero.pos;
  let steps=0;
  for(;steps<300;steps++){
   const s=d.status(h.hero);
   assert.equal(s.index,1);
   if(s.near)break;
   const [x,z]=s.point,dist=Math.hypot(x-p.x,z-p.z);
   assert.ok(dist>0);
   p.x+=.08*(x-p.x)/dist;
   p.z+=.08*(z-p.z)/dist;
   const q=p.clone();
   w.resolveXZ(q,.45,p.y);
   assert.ok(q.distanceTo(p)<.001,'marker leads through a wall');
   for(const pad of w.gravPads)assert.ok(Math.hypot(p.x-pad.x,p.z-pad.z)>pad.radius+.35,'marker leads into slingshot');
  }
  assert.ok(steps>0 && steps<300);
  assert.equal(d.status(h.hero).detour,false);
  assert.deepEqual(d.status(h.hero).point,STANDS[1]);
  assert.equal(h.run.relayHp,phase.hp);
 }finally{w.dispose();}
});

test('final SYNC hint waits for the story decision and stays actionable after timeout',()=>{
 const w=world(),h=makeHost(w,{qa:true,lower:true});
 try{
  h.start(1);
  tick(w,h);
  // Isolate the fast-arrival prompt by placing the fixture on each actual stand.
  // The clock, station confirmations and choice timeout use the host implementation.
  for(const [x,z] of STANDS){
   h.hero.pos.set(x,.15,z);
   tick(w,h);
   waitMode(w,h,'open',60);
   tick(w,h,60,true);
   tick(w,h);
  }
  h.hero.pos.set(RETURN[0],.15,RETURN[1]);
  tick(w,h);
  assert.equal(w.m14RelayPulse.status(h.hero).index,3);
  assert.ok(!h.run.choice.resolved);
  assert.match(h.hud.objSub.textContent,/Choose Broadcast or Archive/);
  tick(w,h,60,true);
  assert.equal(h.run.phaseIdx,1);
  for(let i=0;i<930&&!h.run.choice.resolved;i++)tick(w,h);
  assert.equal(h.save.choices.ch14_choir,'broadcast_choir');
  assert.equal(h.hud.objSub.textContent,'SYNC to verify relay access');
  tick(w,h,60,true);
  tick(w,h);
  assert.equal(h.run.phaseIdx,2);
  assert.equal(h.writes.length,0);
 }finally{w.dispose();}
});
