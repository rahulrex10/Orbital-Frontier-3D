import {Vector3, MathUtils} from 'three';
import {cover} from './combat.js';

const {damp,clamp}=MathUtils;
// Right shoulder offset, eye height, boom length, vertical lens, time to 95%.
export const shots={
  hip:[.65,1.6,3.4,70,.2], ads:[.55,1.55,1.6,49,.165],
  boost:[.55,1.55,4.1,81,.22], melee:[.85,1.7,3.9,73,.18]
};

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
  step(dt,mode,feet,dir,world){
    const [x,y,z,fov,time]=shots[mode],rate=3/time;
    this.x=damp(this.x,x,rate,dt);
    this.y=damp(this.y,y,rate,dt);
    this.z=damp(this.z,z,rate,dt);
    this.fov=damp(this.fov,fov,rate,dt);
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
    this.pivot.lerp(this.eye,Math.min(1,side));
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
  return {target:best,slow:best?.43*(1-MathUtils.smoothstep(error,.03,.17)):0,inner:!!best&&error<.079};
}
