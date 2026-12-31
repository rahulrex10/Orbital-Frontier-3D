// The three chapter sentinels share hit, reward and navigation ownership with
// other enemies. Only their attack decisions and warning geometry live here.
import {Vector3} from 'three';
import {cover} from './combat.js';

const patterns = {
  'RELAY WARDEN': {move:'relay', range:30, delay:1.25, radius:3.2, damage:19, tint:0x56dfff},
  'GATE SENTINEL': {move:'rush', range:20, delay:1.1, radius:2.56, damage:20, tint:0xffac46},
  'CHOIR WARDEN': {move:'echo', range:27, delay:1, radius:2.35, damage:10, tint:0xe39aff}
};
const slam = {move:'slam',delay:.82,radius:4.6,damage:24,tint:0xff7744};
const flatDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clear=(boss,hero,world)=>{
  const from=boss.pos.clone(),to=hero.pos.clone();
  from.y+=boss.centerY;
  to.y+=1+(hero.resonance?.pose?.rise||0);
  return cover(from,to,world).t>1;
};

export function sentinelDuel(name){
  return Object.hasOwn(patterns,name)?new Duel(name,patterns[name]):null;
}

class Duel {
  constructor(name,pattern){
    this.name=name;
    this.pattern=pattern;
    this.mark=new Vector3();
    this.start=new Vector3();
    this.dir=new Vector3();
    this.wave=0;
    this.move=null;
    this.result=null;
  }
  get label(){
    if(!this.move)return this.result||this.name;
    switch(this.move.move){
      case 'rush':return 'RUSH · SIDESTEP';
      case 'echo':return 'ECHO '+this.wave+'/3 · MOVE';
      case 'relay':return 'PULSE · MOVE';
      case 'slam':return 'SLAM · BLOCK';
    }
  }
  tell(b,h,world,move,wave=1){
    this.move=move;
    this.wave=wave;
    this.duration=wave>1?.78:move.delay;
    b.state=move===slam?'slam':'chargeTele';
    b.stateT=this.duration;
    b.attack=move===slam?'slam':'charge';
    b.attackT=0;
    b.charging=true;
    b.vel.set(0,0,0);
    this.start.copy(b.pos);
    this.dir.subVectors(h.pos,b.pos).setY(0).normalize();
    if(this.dir.lengthSq())b.yaw=Math.atan2(this.dir.x,this.dir.z);
    if(move===slam)this.mark.copy(b.pos);
    else if(move.move==='rush'){
      this.length=Math.min(move.range+1,flatDistance(b.pos,h.pos)+2);
      this.mark.copy(b.pos).addScaledVector(this.dir,this.length);
    }else{
      // Freeze the footprint at the start of each note. Never follow a dodge.
      this.mark.copy(h.pos);
      this.mark.y=world.groundHeight(h.pos.x,h.pos.z,h.pos.y+.2);
    }
  }
  recover(b,result){
    this.move=null;
    this.result=result==='parry'?'PARRY · CORE OPEN':'CORE OPEN';
    b.state='stunned';
    b.stateT=result==='parry'?1.85:1.12;
    b.attack='idle';b.attackT=-1;b.charging=false;b.vel.set(0,0,0);
  }
  step(b,h,world,dt,grace,fx){
    if(dt<=0||b.dead||h.deadT>=0)return false;
    if(b.state==='stunned'){
      b.stateT-=dt;
      if(b.stateT<=0){
        b.state='chase';this.result=null;
        b.attackCd=b.enraged?1.05:1.68;
      }
      return false;
    }
    if(b.state==='chase'){
      const d=flatDistance(b.pos,h.pos);
      const near=d<=4.4;
      const ready=!grace&&b.attackCd<=0;
      if(d>this.pattern.range||(!near&&!ready))return true;
      if(!clear(b,h,world))return true;
      if(ready){
        this.tell(b,h,world,near?slam:this.pattern);
        fx.warn();
      }
      return false;
    }
    if(!this.move)return false;
    if(b.state==='charging')return false;
    b.charging=true;
    b.stateT-=dt;
    b.attackT=Math.min(1,1-b.stateT/this.duration);
    if(b.stateT>1e-8)return false;
    if(this.move.move==='rush'){
      b.state='charging';b.stateT=this.length/18;
      fx.rush();
      return false;
    }
    const move=this.move;
    fx.impact(this.mark,move);
    const altitude=h.pos.y+(h.resonance?.pose?.rise||0)-this.mark.y;
    let result;
    if(Math.abs(altitude)<2.2&&flatDistance(h.pos,this.mark)<=move.radius&&
      h.dashT<=0&&clear(b,h,world)){
      result=fx.hit(move.damage*b.dmgMul,b);
      if(result==='hurt'&&move===slam){
        const dir=h.pos.clone().sub(b.pos).setY(0).normalize();
        h.vel.addScaledVector(dir,9);
        h.vel.y=Math.max(h.vel.y,7);
      }
    }
    if(b.dead)return false;
    if(move.move==='echo'&&this.wave<3&&result!=='parry'&&h.deadT<0&&clear(b,h,world)){
      this.tell(b,h,world,move,this.wave+1);
      fx.warn();
    }else this.recover(b,result);
    return false;
  }
  // Integrate the committed rush in small collision-resolved slices. A
  // blocked lane ends the rush instead of sliding the body around a wall.
  rush(b,h,world,dt,fx){
    let left=Math.min(dt,b.stateT);
    while(left>1e-8){
      const step=Math.min(left,1/90);
      const next=b.pos.clone().addScaledVector(this.dir,18*step);
      const resolved=next.clone();
      world.resolveXZ(resolved,b.radius*.8,b.pos.y);
      resolved.y=world.groundHeight(resolved.x,resolved.z,b.pos.y);
      const wall=flatDistance(resolved,next)>.001||Math.abs(resolved.y-b.pos.y)>.65;
      if(!wall)b.pos.copy(resolved);
      b.stateT-=step;left-=step;
      const height=h.pos.y+(h.resonance?.pose?.rise||0)-b.pos.y;
      const contact=height<b.height&&height> -1.87&&h.deadT<0&&h.dashT<=0&&
        flatDistance(b.pos,h.pos)<=this.move.radius&&clear(b,h,world);
      const result=contact?fx.hit(this.move.damage*b.dmgMul,b):null;
      if(result||wall||b.stateT<=1e-8){
        fx.impact(b.pos,this.move);
        if(!b.dead)this.recover(b,result);
        break;
      }
    }
  }
}
