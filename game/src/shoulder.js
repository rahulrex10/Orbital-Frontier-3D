import {Vector3, MathUtils, Raycaster} from 'three';
import {cover,sphere} from './combat.js';

const {damp,clamp}=MathUtils;
// Right shoulder offset, eye height, boom length, vertical lens, time to 95%.
export const shots={
  hip:[.75,1.70,3.8,70,.2], ads:[.65,1.60,2.3,52,.165],
  air:[.95,1.95,4.8,76,.21],
  boost:[.55,1.55,4.1,81,.22], melee:[.85,1.7,3.9,73,.18]
};

// Preserve comfortable horizontal framing on narrow portrait phone screens
// while keeping exact reference vertical FOV on landscape/desktop viewports.
export function adaptiveFov(baseFov, aspect) {
  if (aspect >= 1) return baseFov;
  const hRad = 2 * Math.atan(Math.tan((baseFov * Math.PI) / 360) * 1.12);
  return clamp((2 * Math.atan(Math.tan(hRad / 2) / Math.max(0.42, aspect)) * 180) / Math.PI, baseFov, 92);
}

export class Shoulder {
  constructor(){
    this.anchor=new Vector3();
    this.pivot=new Vector3();
    this.eye=new Vector3();
    this.right=new Vector3();
    this.reset();
  }
  reset(){
    [this.x,this.y,this.z,this.fov]=shots.hip;
    this.ready=false;
    this.length=this.z;
    this.punch=0;
    this.jolt=0;
  }
  step(dt,mode,feet,dir,world,aspect=1){
    const [x,y,z,fov,time]=shots[mode],rate=3/time;
    // Reserve the centre of a narrow screen for the reticle. Keep the head
    // visible while retaining physical shoulder clearance in tight quarters.
    const narrow=clamp((.93-aspect)/.45,0,1);
    const reach=z+narrow*(mode==='ads'?1.18:.72);
    const targetFov=adaptiveFov(fov,aspect);
    const offset=Math.min(x+(mode==="ads"?.18*narrow:0),reach*Math.tan(targetFov*Math.PI/360)*aspect*.57);
    this.x=damp(this.x,offset,rate,dt);
    this.y=damp(this.y,y,rate,dt);
    this.z=damp(this.z,reach,rate,dt);
    this.fov=damp(this.fov,targetFov,rate,dt);
    this.punch*=Math.exp(-13*dt);
    this.jolt*=Math.exp(-18*dt);
    this.right.set(-dir.z,0,dir.x).normalize();
    const chest=this.pivot.copy(feet);chest.y+=this.y;
    if(!this.ready||this.anchor.distanceToSquared(feet)>9)this.anchor.copy(feet);
    this.ready=true;
    this.anchor.lerp(feet,1-Math.exp(-26*dt));
    // Sweep to the shoulder first so side walls can't put the pivot outside.
    this.eye.copy(this.anchor).addScaledVector(this.right,this.x);
    this.eye.y+=this.y;
    const side=cover(chest,this.eye,world,null,false,.25).t;
    // Back off the side hit by the same clearance used for the boom. An
    // exact padded-box boundary counts as inside on a parallel second sweep.
    const sideLength=this.pivot.distanceTo(this.eye);
    const sideFraction=side<=1&&sideLength>0?Math.max(0,side-.015/sideLength):1;
    this.pivot.lerp(this.eye,sideFraction);
    this.eye.copy(this.pivot).addScaledVector(dir,-this.z);
    const fraction=cover(this.pivot,this.eye,world,null,false,.25).t;
    const allowed=Math.max(0,Math.min(this.z,fraction*this.z-.015));
    this.length=Math.min(allowed,damp(this.length,this.z,10,dt));
    this.eye.copy(this.pivot).addScaledVector(dir,-this.length);
  }
}

// Apply the angular budget after muzzle parallax has been accounted for.
export function bend(direction,desired,angle){
  const arc=direction.angleTo(desired);
  if(arc<=angle)return direction.copy(desired);
  if(arc>=Math.PI/2)return direction;
  const w=Math.sin(angle)/(Math.sin(arc-angle)+Math.sin(angle));
  return direction.lerp(desired,w).normalize();
}

const center=new Vector3(),delta=new Vector3();
export function findAssist(eye,dir,origin,targets,world,previous,side=0,locked=null){
  let best=null,score=Infinity,error=0;
  const right=new Vector3(-dir.z,0,dir.x).normalize();
  let reference=0;
  if(side&&locked){
    delta.subVectors(locked.pos,eye);
    reference=Math.atan2(delta.dot(right),delta.dot(dir));
  }
  for(const e of targets){
    if(e.dead||e===locked)continue;
    center.copy(e.pos);center.y+=e.centerY;
    delta.subVectors(center,eye);
    const d=delta.length(),depth=delta.dot(dir);
    if(depth<=0||d>60)continue;
    const offset=Math.acos(clamp(depth/d,-1,1));
    const angle=Math.max(0,offset-Math.min(.13,e.hitR*.58/d));
    const dx=Math.atan2(delta.dot(right),depth)-reference;
    if(side?dx*side<.02||offset>1.35:angle>(previous===e?.195:.165))continue;
    const rank=(side?Math.abs(dx)+.25*offset:angle)+d*.00038-(e===previous?.016:0);
    if(rank>=score||cover(origin,center,world).t<=1||cover(eye,center,world).t<=1)continue;
    best=e;score=rank;error=angle;
  }
  return {target:best,slow:best?.35*(1-MathUtils.smoothstep(error,.03,.17)):0,inner:!!best&&error<.079};
}

// Use the rendered lens (including recoil and shake) and the same collision
// volumes as moving bolts. Scenery behind the first solid surface is irrelevant.
const sightRay=new Raycaster(),screenCenter={x:0,y:0},end=new Vector3();
export function sightPoint(camera,world,enemies,out,hit){
  if(hit)hit.enemy=null;
  camera.updateMatrixWorld();
  sightRay.setFromCamera(screenCenter,camera);
  const ray=sightRay.ray;
  ray.at(100,end);
  const solid=cover(ray.origin,end,world);
  let t=Math.min(1,solid.t);
  for(const e of enemies){
    if(e.dead)continue;
    center.copy(e.pos);center.y+=e.centerY;
    const entry=sphere(ray.origin,end,center,e.hitR);
    if(entry<t){
      t=entry;
      if(hit)hit.enemy=e;
    }
  }
  return ray.at(100*t,out);
}
