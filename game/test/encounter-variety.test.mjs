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
