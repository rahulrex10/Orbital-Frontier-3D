import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Shoulder} from '../src/shoulder.js';

const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const world=(...boxes)=>({boxes,circles:[]});
const side={minX:.7,maxX:1.7,minZ:-10,maxZ:10,top:5};
const rear={minX:-10,maxX:10,minZ:2,maxZ:3,top:5};
const dir=V(0,0,-1);
function frame(boom,frames,w,feet=V(),heading=dir,mode='hip',aspect=1.8){
  for(let i=0;i<frames;i++)boom.step(1/frames,mode,feet,heading,w,aspect);
}
for(const fps of [30,60,120])test(`parallel side wall retains unobstructed rear boom and physical side clearance at ${fps}fps`,()=>{
  const boom=new Shoulder();
  frame(boom,fps,world(side));
  near(boom.pivot.x,.435);near(boom.eye.x,.435);assert(boom.length>3.7);
  near(boom.eye.z,boom.length);
});
test('open space unchanged at native hip and narrow portrait ADS',()=>{
  const a=new Shoulder();frame(a,60,world());near(a.pivot.x,.75);near(a.length,3.8);
  const b=new Shoulder();frame(b,120,world(),V(),dir,'ads',.5);
  assert(b.length>2.3);assert(b.eye.x>0);assert(b.fov>=52&&b.fov<=92);
});
test('rear wall remains blocked with and without side wall at all rates',()=>{
  for(const fps of [30,60,120])for(const w of [world(rear),world(side,rear)]){
    const a=new Shoulder();frame(a,fps,w);
    near(a.eye.z,1.735);assert(a.length<=1.75);
  }
});
test('wall removal recovers shoulder and away-facing turn remains finite',()=>{
  const a=new Shoulder();frame(a,60,world(side));
  const before=a.length;
  frame(a,60,world());near(a.pivot.x,.75);assert(a.length>=before);near(a.length,3.8);
  frame(a,120,world(side),V(),V(1,0,0));assert([a.eye.x,a.eye.y,a.eye.z,a.length].every(Number.isFinite));
});
