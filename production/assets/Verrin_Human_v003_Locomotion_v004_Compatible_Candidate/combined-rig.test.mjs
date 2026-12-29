import '../recovery_v019/checkout_v026/game/test/nodeImageShim.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import * as T from '../recovery_v019/checkout_v026/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../recovery_v019/checkout_v026/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {compareVanguardRigs} from '../recovery_v019/checkout_v026/game/src/verrinVisual.js';import {equipPilot} from '../recovery_v019/checkout_v026/game/src/wayfinder.js';
const loader=new GLTFLoader(),visual='../verrin_character_v003/Verrin_v003_Base.glb',combo='./Verrin_v003_Visual_Locomotion_v004.glb',stock='../recovery_v019/checkout_v026/web/vanguard.glb';
const load=async path=>{const b=await readFile(new URL(path,import.meta.url));return {gltf:await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),''),sha:createHash('sha256').update(b).digest('hex')};};
test('actual combined GLB, exact 59 rig and same visual geometry/texture, all 8 original motion clips',async()=>{
 const s=await load(stock),v=await load(visual),c=await load(combo);
 assert.equal(c.sha,'c07832e071ba27a1248d2fb6069ec70b69e4d1a7fd616726e8dcaa4e7a62b94c');
 assert.equal(compareVanguardRigs(s.gltf.scene,c.gltf.scene).jointCount,59);
 const q=compareVanguardRigs(v.gltf.scene,c.gltf.scene);assert.equal(q.jointCount,59);assert.equal(q.changedWeightLayouts.length,0);assert.equal(q.sourceSkinnedTriangles,q.candidateSkinnedTriangles);
 assert.deepEqual(c.gltf.animations.map(x=>x.name),['Idle','LandContact','Turn','Walk','HopAir','Run','Backpedal','WalkForward']);
 const m=c.gltf.scene.getObjectByName('FlightSuit');assert.equal(m.material.vertexColors,true);assert.ok(m.material.normalMap&&m.material.aoMap);console.log(q);
});
test('same new visual mesh retains actual stock procedural owner logical rig contact positions without invoking imported animations',async()=>{
 const v=await load(visual),c=await load(combo);
 function make(g){const scene=new T.Scene(),model={group:new T.Group(),parts:{}};scene.add(model.group);equipPilot(model,g.scene);return model;}
 const a=make(v.gltf),b=make(c.gltf);
 const base={speed:0,grounded:true,meleeT:-1,deadT:-1,weapon:0,forward:1,sideways:0,distance:0,aiming:false,takeoff:0,landT:0,hurtT:0,floor:()=>0,baseY:0};
 for(const s of [base,{...base,speed:2.1,distance:2.1/60},{...base,speed:4.2,distance:4.2/60},{...base,grounded:false,flight:true,speed:3},{...base,landT:.5},{...base,hurtT:.7,hitSide:1}]){
  for(let i=0;i<14;i++){a.animate(1/60,s);b.animate(1/60,s);a.group.updateMatrixWorld(true);b.group.updateMatrixWorld(true);
   for(const n of ['Hips','Spine','Head','HandL','HandR','FootL','FootR','ToeL','ToeR'])assert.ok(a.bones[n].getWorldPosition(new T.Vector3()).distanceTo(b.bones[n].getWorldPosition(new T.Vector3()))<1e-6,n);
   for(const n of ['muzzle','guard','tip'])assert.ok(a.parts[n].getWorldPosition(new T.Vector3()).distanceTo(b.parts[n].getWorldPosition(new T.Vector3()))<1e-6,n);
  }
 }
});
