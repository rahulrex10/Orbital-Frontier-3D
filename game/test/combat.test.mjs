import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {acquire,cover,cylinder,lead,prime,Recoil,sphere,vent} from '../src/combat.js';
import {Crossing} from '../src/crossing.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const a=new V(0,1,0),b=new V(0,1,20);
near(sphere(a,b,new V(0,1,10),2),.4);
near(sphere(a,b,a,2),0);
assert.equal(sphere(a,a,b,1),Infinity);
assert.equal(sphere(a,b,new V(0,1,22),1),Infinity);
near(cylinder(new V(0,6,0),new V(0,-2,0),a,.4,4),.25);
const crate={alive:true};
const scene={circles:[{x:0,z:4,r:.55,topY:1.21,breakRef:crate}],
  boxes:[{minX:-1,maxX:1,minZ:5,maxZ:6,top:2}]};
near(cover(a,b,scene).t,3.45/20);
assert.equal(cover(a,b,scene).object.breakRef,crate);
crate.alive=false;
near(cover(a,b,scene).t,.25);
near(cover(new V(0,2,0),new V(0,0,0),scene).t,.915);
const enemy=(x,z)=>({pos:new V(x,0,z),centerY:1,hitR:.6});
const off=enemy(2,10),on=enemy(.55,14),alt=enemy(.52,14);
const dir=new V(0,0,1);
assert.equal(acquire(a,dir,a,[on],scene,.07),null);
scene.boxes=[];
assert.equal(acquire(a,dir,a,[off],scene,.07),null);
assert.equal(acquire(a,dir,a,[off,on,alt],scene,.07),alt);
assert.equal(acquire(a,dir,a,[off,on,alt],scene,.07,on),on);
assert.equal(acquire(a,dir,a,[enemy(0,-2),enemy(0,61)],scene,.2),null);
const predicted=lead(a,b,new V(7,0,0),80);
near(predicted.x/7,a.distanceTo(predicted)/80);
const ads=new Recoil(),hip=new Recoil();
ads.fire(true,false);hip.fire(false,false);
assert.ok(ads.y<hip.y && ads.bloom<hip.bloom);
for(let i=0;i<120;i++)ads.step(1/120);
assert.ok(ads.y<.0001&&ads.x<.0001);
const h={heat:100,overheated:true};
for(let i=0;i<120;i++)vent(h,1/60,i/60);
assert.ok(!h.overheated&&h.heat<30);
const queue=[],m={alive:true};
prime(queue,m,.03);prime(queue,m,.11);
assert.equal(queue.length,1);assert.equal(m.alive,true);
for(const fps of [30,60,120]){
  const c=new Crossing();
  c.s=141;c.x=-18;c.y=2;
  for(let i=0;i<fps*.6;i++){
    c.advance(1/fps,0,0,false,false);
    assert.ok(Math.hypot(c.x+18,c.y-2,c.s-148)>=5.89999);
  }
  assert.equal(c.hull,77);
}
const flight=new Crossing();
flight.s=118;
flight.bolts.push({x:-18,y:2,s:142.6,dx:0,dy:0,ds:127});
flight.tick(0,0,false);
assert.equal(flight.bolts.filter(o=>o.ds>0).length,0);
near(flight.bursts[0].s,143);
const swarm=new Crossing();
swarm.bolts.push({x:-12,y:1,s:51.5,dx:0,dy:0,ds:127});
swarm.tick(0,0,false);
assert.equal(swarm.mines.filter(o=>!o.alive).length,2);
swarm.advance(.7,0,0,false,false);
assert.equal(swarm.bursts.length,0);
console.log('Cover, aim, lead, heat, recoil, barrel, moon and mine tests passed');

// Load the same rig as the app, without a renderer or test-only joint stubs.
import {readFileSync} from 'node:fs';
import {Group} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {equipPilot} from '../src/wayfinder.js';
const bytes=readFileSync(new URL('../../web/wayfinder.glb',import.meta.url));
const pack=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
const pilot={group:new Group(),parts:{}};
const rig=pack.scene.getObjectByName('Root');
equipPilot(pilot,rig);
const pose={grounded:true,speed:0,meleeT:-1,deadT:-1,aiming:true,aimPitch:.32,fireNow:true};
pilot.animate(1/60,pose);
const gun=rig.getObjectByName('Sidearm');
const axis=gun.localToWorld(new V(0,-1,0)).sub(gun.getWorldPosition(new V())).normalize();
near(axis.y,Math.sin(pose.aimPitch));
near(axis.z,Math.cos(pose.aimPitch));
const atRest=pilot.parts.muzzle.getWorldPosition(new V());
assert.ok(atRest.z>.6&&atRest.y>1.5);
for(let combo=0;combo<3;combo++){
  let min=Infinity,max=-Infinity;
  for(let frame=0;frame<=24;frame++){
    pilot.animate(1/60,{...pose,aiming:false,fireNow:false,meleeT:frame/24,combo});
    const tip=pilot.parts.tip.getWorldPosition(new V());
    if(frame===10&&combo<2)assert.ok(tip.z>1.7,'blade reaches forward through centre');
    const base=pilot.parts.guard.getWorldPosition(new V());
    assert.ok(tip.distanceTo(base)>1);
    min=Math.min(min,tip.x);max=Math.max(max,tip.x);
  }
  assert.ok(max>1&&min< -1,'blade crosses both sides of pilot');
}
for(const [speed,grounded] of [[2,true],[7.4,true],[12,false],[0,true]]){
  for(let i=0;i<60;i++){
    pilot.animate(1/60,{speed,grounded,distance:speed/60,jetting:!grounded,deadT:-1,meleeT:-1});
    pilot.group.updateMatrixWorld(true);
    pilot.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
  }
}
console.log('Live Blender rig, pistol, three sword sweeps and locomotion transforms passed');
const second=rig.getObjectByName('Offhand'),sabre=rig.getObjectByName('Sabre');
for(const weapon of [0,1,2,0]){
  pilot.animate(1/60,{...pose,weapon});
  assert.equal(second.visible,weapon===1);
  assert.equal(gun.visible,weapon!==2);
  assert.equal(sabre.visible,weapon===2);
  if(weapon===1){
    const left=pilot.parts.leftMuzzle.getWorldPosition(new V());
    const right=pilot.parts.muzzle.getWorldPosition(new V());
    assert.ok(left.x*right.x<0&&Math.abs(left.x-right.x)>.26);
    assert.ok(left.z>.6&&right.z>.6);
  }
}
