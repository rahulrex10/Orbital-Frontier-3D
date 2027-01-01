import {Vector3, MathUtils} from 'three';
import {cover} from './combat.js';

// One shared clock drives the boss, projected sights, damage and HUD.
// The last 380 ms belong to the pilot. Neither end of a locked ray tracks.
export const LOCK=1.02, FIRE=1.4, FADE=1.96, RADIUS=.98;
const triple=()=>[new Vector3(),new Vector3(),new Vector3()];
const outcomeText={
  parry:'PARRY · CORE OPEN', deflect:'DEFLECTED', block:'BLOCKED',
  cover:'COVER HELD', dodge:'EVADED', hurt:'BEAM HIT'
};

export class TriEye {
  constructor(boss){
    this.boss=boss;
    this.t=-2;
    this.origins=triple();
    this.preview=triple();
    this.target=new Vector3();
    this.side=new Vector3();
    this.ends=[];
    this.reset(-2);
  }
  reset(delay){
    this.t=delay;
    this.locked=false;
    this.clear=0;
    this.outcome=null;
    this.ends.length=0;
    this.impact=null;
  }
  get busy(){return this.t>=0&&this.t<FADE;}
  get cue(){
    if(this.outcome==='parry'&&this.boss.state==='stunned')return outcomeText.parry;
    if(!this.busy)return '';
    if(this.outcome)return outcomeText[this.outcome];
    if(!this.clear)return 'IN COVER';
    if(this.locked)return 'LOCKED · MOVE';
    return 'TRI-EYE '+this.clear+'/3 · GUARD';
  }
  track(time,point){
    const b=this.boss;
    this.side.set(Math.cos(b.yaw),0,-Math.sin(b.yaw));
    for(let i=0;i<3;i++){
      const r=i*2*Math.PI/3+.12*Math.sin(time);
      const o=this.origins[i].copy(b.pos).addScaledVector(this.side,Math.sin(r)*2.45);
      o.y+=b.centerY+(b.vortexLift||0)+1.85+Math.cos(r)*1.48+.12*Math.sin(3*time+i);
    }
    this.target.copy(point);
  }
  trace(world){
    this.clear=0;
    for(let i=0;i<3;i++){
      const o=this.origins[i],t=cover(o,this.target,world).t;
      if(t>1)this.clear++;
      this.preview[i].lerpVectors(o,this.target,MathUtils.clamp(t,0,1));
    }
  }
  step(dt,time,point,{h,world,beam,emit}){
    if(dt<=0)return;
    const b=this.boss;
    const interrupted=b.state!=='chase'||b.shieldT>0||b.stagger>0||h.duel?.enemy===b;
    if(this.outcome){
      this.t+=dt;
      if(this.t>=FADE){
        if(this.outcome==='parry'&&b.state==='stunned')return;
        this.reset(-4.5);
      }
      return;
    }
    // Don't queue a shot behind another attack, or resume halfway through
    // a cancelled warning. A recovered boss must show a full new warning.
    if(interrupted){
      this.reset(Math.min(-.25,this.t+dt));
      this.track(time,point);
      return;
    }
    this.t+=dt;
    if(!this.locked){
      this.track(time,point);
      if(this.t>=LOCK-1e-8)this.locked=true;
    }
    if(this.t<0)return;
    this.trace(world);
    if(this.t<FIRE-1e-8)return;
    this.ends=this.preview.slice();
    this.impact=this.clear?this.target:this.ends[0];
    if(!this.clear)this.outcome='cover';
    else if(point.distanceTo(this.target)>=RADIUS||h.iframesT>0||h.dashT>0)this.outcome='dodge';
    else {
      // One combined hit, including one shield debit and one reflection.
      const result=beam(10*this.clear,b);
      this.outcome=result==='block'||result==='parry'?result:'hurt';
      if(this.outcome==='parry'){
        const core=this.side.copy(b.pos);
        core.y+=b.centerY+(b.vortexLift||0);
        if(b.dead||cover(point,core,world).t<=1)this.outcome='deflect';
        else {
          b.state='stunned';
          b.stateT=1.4;
          b.attack='idle';
          b.attackT=-1;
          b.charging=false;
          b.vel.set(0,0,0);
        }
      }
    }
    emit('eclipse',this.impact);
  }
}
