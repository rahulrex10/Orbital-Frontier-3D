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

test('Independent lower-plane dense real visual rays also sample under upper gallery and ramps',()=>{
 scene.updateMatrixWorld(true);let checks=0;for(let x=-23;x<=23;x++)for(let z=-34;z<=34;z++){if(w.nav.clearance(x,z)<.65||w.groundHeight(x,z,.15)>.23)continue;ray.set(v(x,2.05,z),down);ray.far=2;const h=ray.intersectObject(w.group,true)[0];assert.ok(h&&Math.abs(h.point.y-.15)<=.14,[x,z,h?.point.y]);checks++;}assert.ok(checks>1850);ray.far=Infinity;
});
test('Previously reproduced legal .25m capsule steps converge without residual penetration',()=>{
 const cols=[...w.boxes,...w.overhead.filter(b=>!b.name?.startsWith('COL_'))],clear=(x,z)=>Math.min(...cols.filter(b=>.15<b.top-.4&&.15+1.7>=(b.bottom??0)).map(b=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ))));
 for(const [x,z]of [[3,22],[7.5,20]])for(let i=0;i<16;i++){if(clear(x,z)<.45)continue;const a=i*Math.PI/8,p=v(x+Math.cos(a)*.25,.15,z+Math.sin(a)*.25);w.resolveXZ(p,.45,p.y);assert.ok(clear(p.x,p.z)>=.44,[x,z,i,p.toArray(),clear(p.x,p.z)]);}
});
test('Native relay, pad and scene teardown remain one-shot despite throwing disposal listeners',()=>{
 const s=new T.Scene(),a=createM14VaultWorld(s,assets,{});const relay=a.createRelay(-20,10,'Archive Relay');let later=0;relay.group.children[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});relay.group.children.at(-1).geometry.addEventListener('dispose',()=>later++);a.removeRelay();a.removeRelay();assert.equal(a.relay,null);assert.equal(later,1);assert.equal(a.circles.length,0);
 a.setGravPads(m.gravPads);const old=a.gravPads.slice();let laterPad=0;old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>laterPad++);a.setGravPads(m.gravPads);assert.equal(laterPad,1);assert.equal(a.gravPads.length,3);assert.ok(old.every(p=>!p.group.parent));
 const mesh=a.group.children.filter(o=>o.name.startsWith('M14NativeVaultBatch'));let last=0;mesh[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});mesh.at(-1).geometry.addEventListener('dispose',()=>last++);a.group.addEventListener('removed',()=>{throw Error('observer')});a.dispose();a.dispose();assert.equal(last,1);assert.equal(s.children.length,0);
});
test('Actual C02 fast-clear retains source choice, native reward, retry and rank once; stock behavior unchanged',async()=>{
 const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),section=(a,b)=>src.slice(src.indexOf('function '+a),src.indexOf('function '+b));
 const factory=new Function('world','MISSIONS','T','restoredM14Choice',`
 let missionIdx=13,runToken=7,elapsed=0,enemies=[],pendingBooms=[],lockedTarget=null,camYaw=0,camPitch=0,bikeSourceRecord=null,groundHandoffGuard=false;
 const finalEncounterAssets={},finalSourceReceipts=[],finalEncounter=null,m04Trial=null,onfootTrial=null,shelterTrial=null,workshopTrial=null,m02TerraceTrial=null,m07DistributionTrial=null,m07ResolvedToken=null,m07DistributionEnabled=()=>false,bikeTrial=null,moonTrial=null,m09QuietTrial=null;
 const hero={pos:new T.Vector3(0,world.groundHeight(0,11),11),vel:new T.Vector3(),stats:{maxHp:100,maxEnergy:100}};
 const run={phaseIdx:0,groupIdx:0,qaGroup:0,phaseStartPos:hero.pos.clone(),creditsEarned:0,finished:false,bossBarks:new Set()};
 const save={credits:0,choices:{},ranks:{},unlocked:1},missionLab=null,previewSearch='',input={device:'touch'},qaMissionSelect=true,combatFeelEnabled=false;
 const audio={setMood(){},sfx(){}},effects={clearBolts(){},clearTrail(){},starburst(){}},hud={};
 const $=id=>hud[id]??(hud[id]={textContent:'',style:{},classList:{add(){},remove(){}},replaceChildren(){}});
 const toast=()=>{},show=()=>{},showWaveBadge=()=>{},banner=()=>{},clearPickups=()=>{},clearHitArcs=()=>{},clearRadio=()=>{},hideChoiceUI=()=>{},resetCombat=()=>{},removeEnemy=()=>{},persist=()=>{persists++;},radio=()=>{};
 const enterM02CanyonTrial=()=>{},enterM09ObservatoryTrial=()=>{},enterM13ChartTrial=()=>{},enterM16LastGateTrial=()=>{},enterM04Trial=()=>false,enterM09QuietTrial=()=>false,enterM02TerraceTrial=()=>false,enterOnfootTrial=()=>false,enterM07DistributionTrial=()=>false,enterMasswrightTrial=()=>false,enterShelterTrial=()=>false,marker=new T.Object3D();
 const encounterMission=()=>false,enabledRuntimeFlag=()=>false,moonEnabled=()=>false,canStartFinalEncounter=()=>false,canStartPostFinale=()=>false;
 const hostilesLabel=n=>n+' hostiles remain',variantFor=(d,k)=>k,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),setText=(id,t)=>$(id).textContent=t;
 const V=(x,y,z)=>new T.Vector3(x,y,z),choiceMarkers=[0,1].map(()=>({group:new T.Object3D(),dia:{rotation:{y:0}},ring:{rotation:{z:0}}}));
 const spawnEnemy=(kind,x,z)=>{const e={kind,pos:new T.Vector3(x,world.groundHeight(x,z),z),dead:false,flashT:0,hp:100,maxHp:100};enemies.push(e);return e;};
 const setObjective=(label,text,hint)=>{hud.objective={label,text,hint};};let settlements=0,persists=0;const missionRank=()=> 'S', RANK_BONUS={S:180},RANK_ORDER={S:4};const missionComplete=()=>{const present=settle({deferPresentation:true});if(present)settlements++;};
 ${section('resolveChoice','spawnGroup')}
 ${section('spawnGroup','startPhase')}
 ${section('startPhase','startStockReach')}
 ${section('startStockWave','startStockRescue')}
 ${section('startStockBoss','enemiesLeftText')}
 ${section('enemiesLeftText','completePhase')}
 ${section('completePhase','updatePhase')}
 ${section('updatePhase','restartPhase')}
 ${section('restartPhase','startMission')}
 ${section('missionComplete','failMissionToTitle').replace('function missionComplete','function settle')}
 return {hero,run,save,hud,marker,get enemies(){return enemies},get token(){return runToken},get settlements(){return settlements},get persists(){return persists},start:()=>startPhase(0),retry:()=>restartPhase(true),update:dt=>updatePhase(dt),choose:resolveChoice};`);

 // C01 may complete on the lower deck under a real upper bridge. The
 // native C02 checkpoint must restore that exact support, not the roof.
 {const a=createM14VaultWorld(new T.Scene(),assets,{}),h=factory(a,MISSIONS,T,restoredM14Choice);
 h.start();h.hero.pos.set(0,.15,11);for(const n of [2,5,2]){const living=h.enemies.filter(e=>!e.dead);assert.equal(living.length,n);for(const e of living)e.dead=true;h.update(1/60);}assert.equal(h.run.phaseIdx,1);assert.deepEqual(h.run.phaseStartPos.toArray(),[0,.15,11]);h.retry();assert.deepEqual(h.hero.pos.toArray(),[0,.15,11]);assert.equal(h.save.credits,30);a.dispose();}
 for(const branch of ['A','B']){
  const a=createM14VaultWorld(new T.Scene(),assets,{}),h=factory(a,MISSIONS,T,restoredM14Choice);
  h.start();for(const n of [2,5,2]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
  assert.equal(h.run.phaseIdx,1);
  for(const n of [6,2,6]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}
  assert.equal(h.run.phaseIdx,1);assert.equal(h.run.groupIdx,2);assert.equal(h.save.credits,30);
  // Actually descend the same native ramp, then follow native lower navigation.
  const sign=branch==='A'?-1:1;
  const move=(x,z)=>{const p=h.hero.pos,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);for(let j=0;j<Math.ceil(d/.12);j++){const f2=Math.min(.12,Math.hypot(x-p.x,z-p.z)),angle=Math.atan2(z-p.z,x-p.x);p.x+=Math.cos(angle)*f2;p.z+=Math.sin(angle)*f2;a.resolveXZ(p,.45,p.y);p.y=a.groundHeight(p.x,p.z,p.y);h.update(1/60);}};
  move(0,-16.7);move(sign*12.2,-16.7);assert.ok(h.hero.pos.y<.25);
  const path=a.nav.findPath(h.hero.pos.x,h.hero.pos.z,...m.choice['zone'+branch],.65);assert.ok(path?.length>=2);for(const n of path.slice(1))move(n.x,n.z);
  assert.equal(h.save.choices[m.choice.id],m.choice['flag'+branch]);assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,m.choice['reward'+branch]+60);
  h.retry();h.run.bossRef.dead=true;h.run.bossRef.removeMe=true;h.update(1/60);h.update(1/60);assert.equal(h.settlements,1);assert.equal(h.persists,2);assert.equal(h.save.credits,m.choice['reward'+branch]+90+m.reward+180);a.dispose();
 }
 const a=createM14VaultWorld(new T.Scene(),assets,{});a.chapterId='legacy-shared-arena';const h=factory(a,MISSIONS,T,restoredM14Choice);h.start();for(const n of [2,5,2,6,2,6]){const alive=h.enemies.filter(e=>!e.dead);assert.equal(alive.length,n);for(const e of alive)e.dead=true;h.update(1/60);}assert.equal(h.run.phaseIdx,2);assert.equal(h.save.credits,60);a.dispose();
});
