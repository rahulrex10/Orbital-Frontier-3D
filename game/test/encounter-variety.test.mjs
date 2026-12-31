import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {buildSentinel,loadSentinels,sentinelFiles} from '../src/ancientSentinels.js';
import {MISSIONS} from '../src/story.js';
import {react} from '../src/sentinels.js';

const read=async file=>new Response(await readFile(new URL(
  '../../production/assets/Shattered_Orbit_Ancient_Sentinel_Character_Bases_v001/'+file,import.meta.url)));
const packs=await loadSentinels(new GLTFLoader(),read);
const assignments=MISSIONS.flatMap((m,i)=>m.phases.filter(p=>p.kind==='brute'&&sentinelFiles[p.name]).map(p=>[i+1,p.name]));
test('only the approved three brute encounters use the new rigs',()=>{
  assert.deepEqual(assignments,[[4,'RELAY WARDEN'],[7,'GATE SENTINEL'],[14,'CHOIR WARDEN']]);
  assert.equal(packs.size,3);
  for(const name of ['ROADKEEPER','CONVERGENCE WARDEN','THE HOLLOW WARDEN','S-9 VAYAN — THE SKYSHACKLE'])
    assert.equal(buildSentinel(name,packs),null);
});
for(const [mission,name] of assignments)test('M'+mission+' actual GLB animates a tell, tracks the core and restarts independently',()=>{
  const model=buildSentinel(name,packs),other=buildSentinel(name,packs);
  const bone=mission===14?'Shutter0':'ShoulderL';
  const joint=model.group.getObjectByName(bone),copy=other.group.getObjectByName(bone);
  assert.notEqual(joint,copy);
  const original=copy.quaternion.clone();
  const state={speed:0,attack:'idle',attackT:-1,deadT:-1};
  const e={model,yaw:0,animState:state};
  for(let i=0;i<60;i++)react(e,1/60);
  const idle=joint.quaternion.clone(),core=model.parts.core.getWorldPosition(new T.Vector3());
  assert.ok(core.y>2&&core.y<3);
  if(mission!==14)assert.ok(core.z>.5,'chest seal faces forward');
  state.attack='charge';
  for(let i=0;i<39;i++)react(e,1/60);
  assert.ok(joint.quaternion.angleTo(idle)>.35);
  assert.ok(copy.quaternion.angleTo(original)<.001);
  state.attack='idle';state.speed=3;
  for(let i=0;i<180;i++)react(e,1/60);
  assert.ok(joint.quaternion.angleTo(idle)<.1);
  state.stunned=true;
  for(let i=0;i<30;i++)react(e,1/30);
  assert.ok(joint.quaternion.angleTo(idle)>.35);
  state.deadT=.8;model.animate(1/60,state);
  model.group.updateMatrixWorld(true);
  model.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  const skeletons=new Set();
  model.group.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});
  assert.ok(skeletons.size);
  for(const s of skeletons)s.computeBoneTexture();
  model.dispose();other.dispose();
  for(const s of skeletons)assert.equal(s.boneTexture,null);
});
test('missing and corrupt files fall back separately without losing other actors',async()=>{
  const warnings=[],warn=console.warn;
  try{
    console.warn=(...args)=>warnings.push(args.join(' '));
    const subset=await loadSentinels(new GLTFLoader(),file=>file==='choir_base.glb'?new Response(null,{status:404}):
      file==='guardian_base.glb'?new Response('invalid'):read(file));
    assert.equal(subset.size,1);assert.ok(subset.has('GATE SENTINEL'));
    assert.equal(buildSentinel('CHOIR WARDEN',subset),null);
    assert.equal(buildSentinel('RELAY WARDEN',subset),null);
    assert.equal(warnings.length,2);
  }finally{console.warn=warn;}
});

import {buildDrone,buildWalker,buildTurret} from '../src/enemies.js';
import {dressEnemy} from '../src/sentinels.js';
import {patrolRole,walkerRange,droneSteering,turretShot} from '../src/patrols.js';
import {ENEMIES,clamp,damp} from '../src/tuning.js';

test('authored patrols replay by phase, wave and slot and leave other branches alone',()=>{
  const changed=[],signatures=new Set();
  MISSIONS.forEach((mission,i)=>{
    const roles=[];
    mission.phases.forEach((phase,p)=>phase.groups?.forEach(([kind,count],g)=>{
      for(let slot=0;slot<count;slot++){
        const key=[i+1,p,g,slot,kind],role=patrolRole(...key);
        if(!role)continue;
        assert.equal(patrolRole(...key),role);
        roles.push(role);
      }
    }));
    if(roles.length){changed.push(i+1);signatures.add(roles.join(','));}
  });
  assert.deepEqual(changed,[1,2,3,4,5,6,7,8,9,10,12,13,14,17,18]);
  assert.equal(signatures.size,changed.length);
  assert.equal(patrolRole(1,0,0,0,'walker'),null,'tutorial guard');
  assert.equal(patrolRole(7,0,0,undefined,'drone'),null,'ambient spawn');
  assert.notEqual(patrolRole(14,1,0,0,'drone'),patrolRole(14,1,2,0,'drone'));
  assert.notEqual(patrolRole(17,0,0,0,'drone'),patrolRole(18,0,0,0,'drone'));
});

test('role armour changes actual geometry without new batches or moving the muzzle',()=>{
  for(const [build,kind,roles] of [[buildDrone,'drone',['dart','anchor','sail','fork']],
    [buildWalker,'walker',['vanguard','sentry']],[buildTurret,'turret',['fan','tracker']]]){
    const outlines=new Set();let meshes;
    for(const role of roles){
      const model=build(),socket=model.parts.muzzle.getWorldPosition(new T.Vector3());
      dressEnemy(model,kind,role);
      assert.equal(model.group.name,'Patrol:'+role);
      let count=0;model.group.traverse(o=>{if(o.isMesh)count++});
      meshes??=count;assert.equal(count,meshes);
      const bounds=new T.Box3().setFromObject(model.group,true);
      outlines.add(bounds.getSize(new T.Vector3()).toArray().map(x=>x.toFixed(3)).join(','));
      assert.ok(socket.distanceTo(model.parts.muzzle.getWorldPosition(new T.Vector3()))<1e-6);
    }
    assert.equal(outlines.size,roles.length);
  }
});

test('drone lanes close, circle, brake and break without exceeding the original speed',()=>{
  const v=new T.Vector3();
  for(const role of ['dart','sail','fork','anchor',null]){
    const e={role,strafeDir:1,strafeT:1,chargeWarn:0,fireCd:.2};
    for(const d of [0,1,9,12,15,25,39]){
      const move=droneSteering(v,e,0,d,d);
      assert.ok(move.length()<=1.000001);
      if(d===39)assert.ok(move.z>0);
    }
    e.targetRelay=true;
    assert.equal(droneSteering(v,e,0,11,11).z,0);
  }
  const steer=(role,extra={})=>droneSteering(v,{role,strafeDir:1,fireCd:.1,strafeT:.5,...extra},0,14,14).clone();
  assert.ok(steer('dart').z>.8);
  assert.equal(steer('sail').z,0);
  assert.ok(steer('anchor').z<0);
  assert.ok(steer('anchor',{chargeWarn:.4}).length()<.1);
  assert.ok(steer('fork').z>.95&&steer('fork',{strafeT:2}).z===0);
  assert.ok(walkerRange('sentry',false)>walkerRange('vanguard',false));
  assert.equal(walkerRange('vanguard',true),9);
});

// Exercise the shipped controller with a fixed target and clock. The same
// source extraction pattern is used in the native Choir encounter tests.
const source=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
const tickCode=source.slice(source.indexOf('function updateEnemy('),source.indexOf('// ---------------- lock-on & auto-detect'));
test('three-shot bursts retain full warning, correct barrel and damage at 30, 60 and 120 Hz',()=>{
  for(const role of ['fan','tracker',null])for(const hz of [30,60,120]){
    const V=(...v)=>new T.Vector3(...v),shots=[],model=buildTurret();
    const e={model,kind:'turret',role,animState:{},pos:V(),vel:V(),yaw:0,mats:[],hurtT:0,flashT:0,
      attackCd:0,fireCd:0,burstLeft:0,strafeT:10,dmgMul:1,touchCd:0};
    let frame=0;
    const ctx={runToken:1,run:{spawnGraceT:1},world:{groundHeight:()=>0},enemies:[e],
      hero:{pos:V(0,0,20),vel:V(),deadT:-1},faceToward(){},ENEMIES,turretShot,threatNow:{aggression:1},
      enemyFireBolt(enemy,target,opts){shots.push({frame,x:target.x,port:model.parts.muzzles.indexOf(model.parts.muzzle),dmg:opts.dmg});},
      _v2:V(),randRange:()=>2.5,clamp,damp,react};
    const tick=Function(...Object.keys(ctx),tickCode+';return updateEnemy')(...Object.values(ctx));
    for(let i=0;i<hz;i++)tick(e,1/hz);
    assert.equal(shots.length,0);ctx.run.spawnGraceT=0;
    for(;frame<2*hz;frame++)tick(e,1/hz);
    assert.equal(shots.length,3);assert.equal(e.chargeWarn,0);
    assert.ok(shots[0].frame>=.65*hz-1);
    assert.deepEqual(shots.map(s=>s.port),role?[0,1,0]:[0,0,0]);
    assert.ok(shots.every(s=>s.dmg===ENEMIES.turret.dmg));
    if(role==='fan')assert.ok(shots[0].x<0&&shots[1].x===0&&shots[2].x>0);
    if(role==='tracker')assert.ok(shots[1].frame-shots[0].frame>=hz*.28);
  }
});
