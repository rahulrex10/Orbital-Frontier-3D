import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {webcrypto} from 'node:crypto';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM04ChapterAssets,createM04GateWorld,restoredM04Choice} from '../src/m04ChapterWorld.js';
import {restoredM03Choice} from '../src/m03ChapterWorld.js';import {PALETTES} from '../src/world.js';
import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {cover} from '../src/combat.js';
import {Input} from '../src/input.js';import {cameraRelative,touchOrbitDelta,orbitStep} from '../src/groundOrbit.js';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),v=(x,y,z)=>new T.Vector3(x,y,z);
const load=(args={})=>loadM04ChapterAssets({loader:new GLTFLoader(),fetchAsset:get,signal:new AbortController().signal,subtle:webcrypto.subtle,...args});
const assets=await load(),scene=new T.Scene(),w=createM04GateWorld(scene,assets,{}),m=MISSIONS[3];

import {resolvePreviewSearch} from '../src/prototypeRegistry.js';
import {M04GateCalibration,m04CalibrationRequested,M04_GATE_POINTS} from '../src/m04GateCalibration.js';
test('Actual native calibration, genuine source branch, physical shutter passage, Warden retry and settlement',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM04Choice','restoredM03Choice','M04GateCalibration','m04CalibrationRequested','profileSearch',`
 let missionIdx=3,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100},grounded:true,flight:false,deadT:-1};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch=profileSearch,input={device:'touch',isTouch:true};const document={querySelector(){return null}};
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const V=(x,y,z)=>new T.Vector3(x,y,z),setText=(id,t)=>$(id).textContent=t;
 const choiceMarkers=[0,1].map(()=>({group:{position:new T.Vector3()},dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:V(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};
 let persists=0; const marker={position:new T.Vector3()}, qaMissionSelect=new URLSearchParams(profileSearch).get('qaMissionSelect')==='1', combatFeelEnabled=false;
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterM04Trial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false;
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
 return {hero,run,save,hud,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get persists(){return persists},start:(group=0)=>startPhase(0,group),retry:()=>restartPhase(true),update:(dt)=>updatePhase(dt),choose:resolveChoice};`);


 for(const profileSearch of ['?qaMissionSelect=1&chapterWorlds=1',resolvePreviewSearch('?campaignProfile=production')])for(const branchName of ['A','B','timeout']){const branch=branchName==='timeout'?m.choice.defaultBranch:branchName,reward=m.choice['reward'+branch];
 const world=createM04GateWorld(new T.Scene(),assets,{}),h=factory(world,MISSIONS,T,restoredM04Choice,restoredM03Choice,M04GateCalibration,m04CalibrationRequested,profileSearch);
 const step=(action=false,dt=1/60)=>{if(h.run.m04Gate)h.run.m04Gate.pendingAction=action;h.update(dt)};
 const approach=(target)=>{const path=world.nav.findPath(h.hero.pos.x,h.hero.pos.z,...target,.55);assert.ok(path?.length>=2,['path',h.hero.pos.toArray(),target]);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);for(let j=0;j<=Math.ceil(d/.1);j++){const t=Math.min(1,j*.1/d),p=v(a.x+(b.x-a.x)*t,.17,a.z+(b.z-a.z)*t);const before=p.clone();world.resolveXZ(p,.45,p.y);assert.ok(before.distanceTo(p)<.1,[before.toArray(),p.toArray()]);h.hero.pos.copy(p);step();}}};
 const inspect=(key)=>{approach(M04_GATE_POINTS[key]);step(true);step(false);};
 h.start();assert.equal(h.enemies.length,0);assert.equal(h.run.m04Gate.stage,'beacon');assert.equal(h.save.credits,0);h.choose(branch==='A'?'B':'A');assert.equal(h.save.credits,0);for(let i=0;i<100;i++)step(false,.1);assert.equal(h.run.choice.leftT,14);
 inspect('beacon');inspect('chart');assert.equal(h.run.m04Gate.stage,'choice');if(branchName==='timeout'){for(let i=0;i<150;i++)step(false,.1);}else approach(m.choice['zone'+branch]);assert.equal(h.save.choices.ch04_chart,m.choice['flag'+branch]);assert.equal(h.save.credits,reward);step();assert.equal(h.run.m04Gate.stage,'relay1');
 h.retry();assert.ok(h.run.choice.resolved);assert.equal(h.save.credits,reward);h.choose(branch==='A'?'B':'A');assert.equal(h.save.credits,reward);inspect('beacon');inspect('chart');step();assert.equal(h.run.m04Gate.branch,branch);inspect('relay1');inspect('relay'+branch);inspect('relay3');assert.equal(h.run.m04Gate.stage,'gate');assert.equal(h.run.phaseIdx,0);
 // Move through original ring center only during visible open window. Before it opens the real blocker resolves the capsule.
 const closed=v(0,.17,-15.5);world.resolveXZ(closed,.45,.17);assert.ok(Math.abs(closed.z+15.5)>.4);
 approach(M04_GATE_POINTS.entry);while(!h.run.m04Gate.open)step(false,.1);for(let z=-12;z>=-19&&h.run.m04Gate;z-=.08){const p=v(0,.17,z);world.resolveXZ(p,.45,.17);h.hero.pos.copy(p);step();}assert.equal(h.run.phaseIdx,1);assert.equal(h.save.credits,reward+30);assert.equal(h.run.m04Gate,null);assert.equal(world.group.getObjectByName('M04_NativeChartGateMechanisms'),undefined);assert.equal(h.enemies.length,1);assert.equal(h.run.bossRef.pos.z,-26);h.retry();h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.persists,2);assert.equal(h.save.credits,reward+60+m.reward+180);world.dispose();}
});
test('Real geometry alternate lane, token, held action, timing, early exit and cleanup',()=>{
 const world=createM04GateWorld(new T.Scene(),assets,{}),base=world.boxes.length,g=new M04GateCalibration(world,4);const hero={pos:v(0,.17,11),grounded:true,flight:false,deadT:-1};const frame=(action=false,choice=null,token=4)=>g.tick(.05,hero,action,choice,token);const move=(k)=>hero.pos.set(M04_GATE_POINTS[k][0],.17,M04_GATE_POINTS[k][1]);
 assert.equal(world.boxes.length,base+5);assert.equal(m04CalibrationRequested('?qaMissionSelect=1&chapterWorlds=1',world,3,0,0),true);for(const q of ['', '?chapterWorlds=1','?qaMissionSelect=1&chapterWorlds=1&m04GateCalibration=0'])assert.equal(m04CalibrationRequested(q,world,3,0,0),false);assert.equal(m04CalibrationRequested('?qaMissionSelect=1&chapterWorlds=1',world,3,0,1),false);
 move('beacon');hero.grounded=false;frame(true);assert.equal(g.stage,'beacon');hero.grounded=true;frame(false);frame(true,null,3);assert.equal(g.stage,'beacon');frame(true);assert.equal(g.stage,'chart');move('chart');frame(true);assert.equal(g.stage,'chart');frame(false);frame(true);assert.equal(g.stage,'choice');frame(false,'locked_standard');assert.equal(g.branch,'B');for(const k of ['relay1','relayB','relay3']){move(k);frame(true);frame(false);}assert.equal(g.stage,'gate');move('exit');assert.equal(frame(),false);move('entry');while(!g.open)frame();frame();move('exit');assert.equal(frame(),false);assert.equal(g.done,false);
 g.dispose();g.dispose();assert.equal(world.boxes.length,base);assert.equal(world.group.getObjectByName('M04_NativeChartGateMechanisms'),undefined);world.dispose();
});
test('raised actual shutter blocks native high capsule and camera/ray, ground path remains clear; swept ascent exact at 30/60/120',()=>{
 const world=createM04GateWorld(new T.Scene(),assets,{}),g=new M04GateCalibration(world,12),hero={pos:v(0,.17,-12),grounded:true,flight:false,deadT:-1};
 g.stage='gate';g.open=true;g.visual.update(g);world.group.updateMatrixWorld(true);const b=world.overhead.find(b=>b.m04RaisedShutter);assert(b);assert(!world.boxes.some(b=>b.m04Shutter));
 const ray=new T.Raycaster(v(0,3.5,-13),v(0,0,-1),0,5);assert(ray.intersectObject(world.group,true).some(h=>h.object.name==='M04_Physical_Prism_Shutter'));
 assert(cover(v(0,3.5,-13),v(0,3.5,-18),world).t<1);assert.equal(cover(v(0,1,-13),v(0,1,-18),world).t,Infinity);
 const p=v(0,3.5,-15.5);world.resolveXZ(p,.45,p.y);assert(Math.abs(p.z+15.5)>=.579999);const ground=v(0,.17,-15.5);world.resolveXZ(ground,.45,ground.y);assert.equal(ground.z,-15.5);
 for(const hz of [30,60,120]){const pos=v(0,b.bottom-1.7-.02,-15.5),vel=v(0,8,0),old=pos.y;pos.addScaledVector(vel,1/hz);world.resolveHeroVertical(pos,vel,old);world.resolveXZ(pos,.45,pos.y);assert(pos.y+1.7<b.bottom);assert.equal(vel.y,0);assert.equal(pos.z,-15.5);}
 // Reverse-side body may keep physical panel from crushing; no false crossing receipt.
 hero.pos.set(0,.17,-15.45);g.clock=3.29;g.entered=false;g.previous=null;g.tick(.05,hero,false,null,12);assert(g.open);assert(!g.crossed);assert(!g.done);hero.pos.z=-18.6;g.tick(.05,hero,false,null,12);assert(!g.open);assert(world.boxes.some(b=>b.m04Shutter));assert(!world.overhead.some(b=>b.m04RaisedShutter));
 g.dispose();assert(!world.boxes.some(b=>b.m04Shutter));assert(!world.overhead.some(b=>b.m04RaisedShutter));world.dispose();
});
test('dense native supported capsule through entire causeway and moving shutter states; no high jet footprint beyond actual edge',()=>{
 const world=createM04GateWorld(new T.Scene(),assets,{}),g=new M04GateCalibration(world,12);let n=0;
 for(const open of [false,true]){g.stage='gate';g.open=open;g.visual.update(g);
 for(const y of [.17,1,3.5,9])for(let x=-35;x<=35;x+=.65)for(let z=-37;z<=37;z+=.65){const p=v(x,y,z);world.resolveXZ(p,.45,y);assert(world.supports(p.x,p.z,.45),[x,y,z,p.toArray()]);if(y===.17)assert(world.nav.clearance(p.x,p.z)>=.449999,[x,z,p.toArray()]);n++;}}
 assert(n>95000);console.log('M04 exact full-height shutter closed/open probes',n);g.dispose();world.dispose();
});
test('pagehide cleanup order, actual removal observer fault still restores native dynamic collision and source assets',async()=>{
 const world=createM04GateWorld(new T.Scene(),assets,{}),g=new M04GateCalibration(world,12),base=world.boxes.length-5,root=world.group.getObjectByName('M04_NativeChartGateMechanisms');g.stage='gate';g.open=true;g.visual.update(g);
 let retire=0;root.getObjectByName('M04_Physical_Prism_Shutter').geometry.addEventListener('dispose',()=>retire++);root.addEventListener('removed',()=>{throw Error('observer')});g.dispose();g.dispose();assert.equal(retire,1);assert.equal(world.boxes.length,base);assert(!world.overhead.some(b=>b.m04RaisedShutter));assert(!root.parent);world.dispose();
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),line=src.split('\n').find(l=>l.includes("if(m04GateAssets)window.addEventListener('pagehide'")),calls=[],ctx={clearM04Calibration:()=>calls.push('gate'),world:{chapterId:'M04.prismGateCauseway',dispose:()=>calls.push('world')},m04GateAssets:{dispose:()=>calls.push('bundle')},window:{addEventListener(n,f){ctx.cb=f}}};
 Function('ctx','with(ctx){'+line+'}')(ctx);ctx.cb({persisted:true});assert.deepEqual(calls,[]);ctx.cb({persisted:false});assert.deepEqual(calls,['gate','world','bundle']);assert.equal(ctx.m04GateAssets,null);
});
