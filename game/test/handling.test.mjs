import assert from 'node:assert/strict';
import {Vector3 as V,MathUtils} from 'three';
import {Shoulder,bend,findAssist} from '../src/shoulder.js';
import {stick} from '../src/input.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const world={boxes:[],circles:[]},feet=new V(),forward=new V(0,0,-1);
const frames=[30,60,120].map(hz=>{
  const cam=new Shoulder();
  cam.step(1/hz,'hip',feet,forward,world);
  near(cam.eye.x,.65);
  near(cam.eye.z,3.2);
  for(let i=0;i<hz/6;i++)cam.step(1/hz,'ads',feet,forward,world);
  assert.ok(cam.fov>=48&&cam.fov<49.2);
  return cam;
});
for(const frame of frames.slice(1)){
  near(frame.fov,frames[0].fov);
  near(frame.eye.distanceTo(frames[0].eye),0);
}
const cam=frames[0];
world.boxes.push({minX:0,maxX:2,minZ:1,maxZ:1.2,top:3});
cam.step(1/60,'hip',feet,forward,world);
assert.ok(cam.eye.z<.75&&cam.eye.z>.7);
world.boxes.length=0;
cam.step(1/60,'hip',feet,forward,world);
assert.ok(cam.eye.z>.75&&cam.eye.z<1.5);
for(let i=0;i<60;i++)cam.step(1/60,'boost',feet,forward,world);
assert.ok(cam.fov>80.9&&cam.length>4);
const target=x=>({pos:new V(x,0,-10),centerY:1.5,hitR:.5});
const center=target(0),right=target(5),left=target(-5);
const eye=new V(0,1.5,0);
const assist=side=>findAssist(eye,forward,eye,[left,center,right],world,null,side,side?center:null);
assert.equal(assist(0).target,center);
near(assist(0).slow,.43);
assert.equal(assist(1).target,right);
assert.equal(assist(-1).target,left);
world.circles.push({x:0,z:-3,r:.4,topY:2});
assert.equal(assist(0).target,null);
const budget=MathUtils.degToRad(3);
near(forward.angleTo(bend(forward.clone(),new V(.35,0,-1).normalize(),budget)),budget);
assert.deepEqual(stick(.05,-.1,2.1),[0,0]);
near(stick(-.56,0,2.1)[0],-(.5**2.1));
near(Math.hypot(...stick(1,1)),1);
console.log('Shoulder easing, camera collision, reticle assist, flick selection and stick response passed');

import {PerspectiveCamera} from 'three';
import {sightPoint} from '../src/shoulder.js';
import {motion} from '../src/avatar.js';
for(const aspect of [390/844,16/9]){
  const camera=new PerspectiveCamera(48,aspect,.1,300);
  camera.position.set(.61,1.5,3.2);
  camera.lookAt(.25,1.82,-10);
  const empty={boxes:[],circles:[]};
  const point=sightPoint(camera,empty,[],new V());
  near(point.distanceTo(camera.position),100);
  const enemy={pos:camera.position.clone().lerp(point,.14),centerY:0,hitR:.66};
  const hit=sightPoint(camera,empty,[enemy],new V());
  near(hit.distanceTo(camera.position),13.34);
  near(hit.clone().project(camera).x,0);
  near(hit.clone().project(camera).y,0);
  empty.boxes.push({minX:-2,maxX:2,minZ:-4,maxZ:-3,top:4});
  near(sightPoint(camera,empty,[enemy],new V()).z,-3);
}
const run={speed:6,grounded:true,forward:1,sideways:0};
for(const [state,expected] of [[{},'RunForward'],[{forward:-1},'RunBack'],[{sideways:-1,forward:0},'StrafeRight'],
  [{meleeT:.3,combo:2},'MeleeCombo3'],[{speed:0,aiming:true},'AimFire'],[{dashing:true},'Dash'],
  [{speed:0},'Idle'],[{grounded:false},'JetHover'],[{hurtT:.3},'HitReact']]){
  assert.equal(motion({...run,...state}),expected);
}
console.log('Reticle ray, cover depth, portrait projection and clip selection passed');
