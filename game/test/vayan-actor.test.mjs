import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {VAYAN_FILE,buildVayan,loadVayan} from '../src/vayanActor.js';
import {react} from '../src/sentinels.js';

const sourcePath=new URL('../../production/assets/S9_Vayan_Skyshackle_Character_Base_v001/'+VAYAN_FILE,import.meta.url);
const read=async file=>new Response(await readFile(file===VAYAN_FILE?sourcePath:new URL('./missing',import.meta.url)));

test('S-9 Vayan GLB matches production manifest SHA-256 and loads with required bones/clip',async()=>{
  const bytes=await readFile(sourcePath);
  const sha=createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha,'e0115e6aff7737499531408eeb2af781d008723c742c921795597a5d39be0dd0');
  const pack=await loadVayan(new GLTFLoader(),read);
  assert.ok(pack);
  const model=buildVayan(pack),other=buildVayan(pack);
  assert.equal(model.vayan,true);
  assert.equal(model.group.name,'Boss:S-9 Vayan');
  const arm=model.group.getObjectByName('ArmR_Sh'),otherArm=other.group.getObjectByName('ArmR_Sh');
  const ring=model.group.getObjectByName('MagRing_A'),otherRing=other.group.getObjectByName('MagRing_A');
  assert.notEqual(arm,otherArm);
  assert.notEqual(ring,otherRing);
  const armRest=arm.quaternion.clone(),ringRest=ring.quaternion.clone(),otherRingRest=otherRing.quaternion.clone();
  const state={speed:0,attack:'idle',attackT:-1,deadT:-1,enraged:false};
  const e={model,yaw:0,animState:state};
  for(let i=0;i<60;i++)react(e,1/60);
  const core=model.parts.core.getWorldPosition(new T.Vector3());
  assert.ok(core.y>3.0&&core.y<3.8,'core tracks chest height');
  assert.ok(core.z>0.3,'core faces forward +Z');
  assert.ok(ring.quaternion.angleTo(ringRest)>0.2,'magnetic rings spin during idle');
  assert.ok(otherRing.quaternion.angleTo(otherRingRest)<0.001,'clone remains isolated');
  // Casting raises arms and speeds magnetic ring spin without compounding tilt.
  state.attack='charge';
  for(let i=0;i<40;i++)react(e,1/60);
  assert.ok(arm.quaternion.angleTo(armRest)>0.4,'arms animate during charge');
  // Verify 30/60/120 Hz finiteness and collapse pose.
  for(const hz of [30,60,120]){
    state.attack='idle';state.speed=4;state.deadT=-1;
    for(let i=0;i<hz;i++)react(e,1/hz);
  }
  state.deadT=0.85;model.animate(1/60,state);
  model.group.updateMatrixWorld(true);
  model.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  const skins=new Set();
  model.group.traverse(o=>{if(o.isSkinnedMesh)skins.add(o.skeleton);});
  assert.ok(skins.size>0);
  for(const s of skins)s.computeBoneTexture();
  model.dispose();other.dispose();
  for(const s of skins)assert.equal(s.boneTexture,null);
});

test('missing or corrupt S-9 Vayan GLB falls back cleanly to null',async()=>{
  const warn=console.warn;const notes=[];
  try{
    console.warn=(...args)=>notes.push(args.join(' '));
    assert.equal(await loadVayan(new GLTFLoader(),async()=>new Response(null,{status:404})),null);
    assert.equal(await loadVayan(new GLTFLoader(),async()=>new Response('corrupt')),null);
    assert.equal(buildVayan(null),null);
    assert.equal(notes.length,2);
  }finally{console.warn=warn;}
});
