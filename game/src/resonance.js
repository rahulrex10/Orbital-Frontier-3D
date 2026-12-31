import * as T from 'three';
import {cover} from './combat.js';
const V=(...a)=>new T.Vector3(...a);
const {smoothstep,clamp}=T.MathUtils;
const center=e=>e.pos.clone().add(V(0,e.centerY+(e.vortexLift||0),0));
const chest=h=>h.pos.clone().add(V(0,1.1+(h.resonance?.pose?.rise||0),0));
export function clearance(world,pos,radius,height){
  let space=Infinity;
  for(const roof of world.overhead??[]){
    if(roof.bottom>=pos.y&&pos.x+radius>=roof.minX&&pos.x-radius<=roof.maxX&&
       pos.z+radius>=roof.minZ&&pos.z-radius<=roof.maxZ)space=Math.min(space,roof.bottom-pos.y-height);
  }
  return Math.max(0,space);
}
const facing=y=>V(Math.sin(y),0,Math.cos(y));
export const skills=[
  // seconds, energy, cooldown and individual damage windows
  {id:'staff',name:'Polearm',duration:3.65,cost:32,cd:5,
    beats:[[.20,4,19,0],[.64,4.6,23,.28],[1.18,5,24,-1],[1.83,12,27,.95],[2.45,5,24,-1],[3.18,6.5,49,-1]]},
  {id:'cleave',name:'Cinder',duration:.91,cost:24,cd:3,beats:[[.21,6,48,0]]},
  {id:'solar',name:'Solar lance',duration:1.55,cost:42,cd:6,beats:[[.87,3.5,92,-1]]},
  {id:'ash',name:'Ashfall',duration:2.6,cost:55,cd:8,beats:[[.85,3,38,-1],[1.43,3,38,-1],[2.01,3,38,-1]]},
  {id:'burst',name:'Overdrive',duration:4.35,cost:68,cd:10,
    beats:[[.37,5,20,-1],[.83,6,14,-1],[1.5,11,25,-1],[2.23,5,36,-1],[3.1,10,34,.65],[4,8,53,-1]]},
  {id:'storm',name:'Cyclone',duration:3.99,cost:45,cd:8,
    beats:[[.28,5,12,-1],[1.4,8,12,-1],[2.1,8,21,-1],[2.52,8,20,-1],[2.99,7,32,-1],[3.6,9,42,-1]]}
];
export function poseAt(id,t){
  const s=(a,b)=>smoothstep(t,a,b),pulse=(a,b,c)=>s(a,b)*(1-s(b,c)),tau=Math.PI*2;
  let yaw=0,flip=0,rise=0,twist=0,tilt=0,bank=0,drive=0,throwT=0,wind=0,lateral=0;
  if(id==='staff'){
    // The chest leads the shaft. Short acceleration, long deceleration.
    twist=-.84*s(0,.15)+1.62*s(.15,.24)-1.34*s(.38,.59)+1.08*s(.59,.68)-.52*s(.73,1);
    tilt=1.36*s(.34,.58)-1.98*s(.61,.69)+.62*s(.69,.96);
    yaw=tau*(s(.88,1.47)+s(2.19,2.64));
    // Vault around the lowered end of the weapon. Resolve both axes in the
    // existing movement slices so the pilot cannot pivot through a wall.
    const pivot=Math.PI*s(.89,1.39);
    lateral=.82*Math.sin(pivot);
    tilt+=.69*pulse(.79,1.08,1.44);
    drive=1.45*s(.15,.31)+.825*(1-Math.cos(pivot))+1.8*s(2.25,2.58);
    throwT=pulse(1.54,1.87,2.35);
    rise=1.58*pulse(1.72,2.07,2.48)+2.9*pulse(2.48,2.91,3.22);
    flip=tau*(s(1.78,2.27)+s(2.72,3.21));
    bank=-.39*pulse(.88,1.15,1.48);
    tilt+=1.28*s(2.48,3.06)-2.1*s(3.10,3.2)+.82*s(3.22,3.6);
    wind=pulse(.74,1.13,1.69)+pulse(1.85,2.5,3.5);
  }else if(id==='storm'){
    yaw=tau*4*s(.22,3.54);rise=1.65*pulse(.4,2.6,3.02);
    wind=pulse(.23,2.2,3.65);bank=.22*wind;
  }else if(id==='burst'){
    rise=1.35*pulse(0,.15,.39);yaw=tau*s(1.9,2.45);wind=pulse(1.75,2.19,2.63);
    drive=.85*s(2.88,3.14);
  }else if(id==='cleave'){twist=-1.05*s(0,.16)+2.1*s(.16,.27)-1.05*s(.27,.82);drive=1.1*s(.15,.34);}
  return {id,t,yaw,flip,rise,twist,tilt,bank,drive,throwT,wind,lateral};
}
export class Resonance {
  constructor(){this.selected=0;this.reset();}
  reset(){
    this.waitForRelease=false;this.feedback=null;this.action=null;this.ward=60;this.capacity=60;this.lockout=0;this.held=0;
    this.guarding=false;this.eye=null;this.cool=skills.map(()=>0);this.time=0;
    this.flash=0;this.broken=0;this.travel=0;this.strafe=0;this.pose=null;this.cancelInput();
  }
  // A down/up pair can fit entirely between two Android WebView frames.
  tapBlock(){
    if(!this.guarding&&!this.lockout&&!this.action)this.tapTime=.22;
  }
  canAct(h){return !this.action&&h.deadT<0&&h.meleeT<0&&!h.duel&&h.dashT<=0&&!h.charge;}
  cancelInput(){this.tapTime=0;this.pressed=false;this.held=0;this.guarding=false;this.request=false;}
  cycle(){this.selected=(this.selected+1)%(skills.length-1);}
  get counter(){return this.action?.skill.id==='burst'&&this.action.t>.52&&this.action.t<1.42;}
  get dome(){return this.ward>0&&(this.guarding&&this.held>=.45||this.counter||
    this.action?.skill.id==='storm'&&this.action.t<1.85);}
  protects(source,h){
    if(!source||this.ward<=0)return false;
    if(this.dome)return true;
    const d=source.clone().sub(h.pos);d.y=0;
    return this.guarding&&d.normalize().dot(facing(h.yaw))>=.14;
  }
  block(source,h,damage){
    if(!this.protects(source,h))return null;
    const parry=this.counter||this.guarding&&this.held<=.18;
    this.flash=.19;
    this.ward=Math.max(0,this.ward-damage*(parry?.35:1));
    if(this.ward<=0){this.lockout=3;this.broken=.55;this.cancelInput();}
    this.waitForRelease=this.ward<=0;
    this.feedback=parry?'Parry':'Blocked';
    return parry?'parry':'block';
  }
  step(dt,ctx){
    const {h,enemies,world,focus,yaw,level,emit}=ctx;
    this.time+=dt;this.flash=Math.max(0,this.flash-dt);this.broken=Math.max(0,this.broken-dt);
    this.lockout=Math.max(0,this.lockout-dt);
    this.cool.forEach((v,i)=>this.cool[i]=Math.max(0,v-dt));
    const cap=60+level.hp*8;
    if(this.capacity!==cap){this.ward*=cap/this.capacity;this.capacity=cap;}
    const free=this.canAct(h);
    // Do not rebuild a new dome under a thumb still held after shattering.
    if(!this.pressed)this.waitForRelease=false;
    const release=this.guarding&&!this.pressed&&this.held>=.95;
    // A deliberate cast can interrupt a completed tap, never a held block.
    if(!free||this.request||this.lockout)this.tapTime=0;
    this.guarding=free&&!this.waitForRelease&&(this.pressed||this.tapTime>0)&&!this.lockout&&this.ward>0;
    this.tapTime=Math.max(0,this.tapTime-dt);
    this.held=this.guarding?this.held+dt:0;
    if(!this.guarding&&!this.lockout&&!this.dome)this.ward=Math.min(cap,this.ward+dt*12);
    if(this.request||release){
      const i=release?skills.length-1:this.selected,skill=skills[i];
      this.request=false;
      if(!free||this.guarding)emit('denied',this.guarding?'Release Block first':'Finish the current move first');
      else {
        if(this.cool[i]>0||h.energy<skill.cost)emit('denied',this.cool[i]>0?'Refit cooling':'Need '+skill.cost+' energy');
        else {
          this.cool[i]=skill.cd;h.energy-=skill.cost;
          const origin=chest(h);
          const visible=enemies.filter(e=>!e.dead&&e.pos.distanceTo(h.pos)<25&&cover(origin,center(e),world).t>1);
          visible.sort((a,b)=>a.pos.distanceTo(h.pos)-b.pos.distanceTo(h.pos));
          const first=visible.includes(focus)?focus:visible[0];
          const dir=first?Math.atan2(first.pos.x-h.pos.x,first.pos.z-h.pos.z):yaw;
          const targets=[first,...visible.filter(e=>e!==first)].filter(Boolean);
          const marks=Array.from({length:3},(_,j)=>{
            const p=targets[j%targets.length]?.pos.clone()||h.pos.clone().addScaledVector(facing(dir+j*.23),5);
            p.y=world.groundHeight(p.x,p.z,p.y+.5)+.07;return p;
          });
          this.action={skill,t:0,next:0,yaw:dir,marks,damage:1+.09*level.heavy};
          emit('cast',skill.id);
        }
      }
    }
    this.travel=0;this.strafe=0;this.pose=null;
    const a=this.action;
    if(a){
      const old=poseAt(a.skill.id,a.t);
      a.t+=dt;this.pose=poseAt(a.skill.id,a.t);this.travel=this.pose.drive-old.drive;
      this.strafe=this.pose.lateral-old.lateral;
      if(a.t>=a.skill.duration){this.action=null;this.pose=null;}
    }
  }
  resolve(ctx,dt){
    const {h,world,enemies,emit,hit}=ctx,a=this.action;
    if(!a)return;
    const id=a.skill.id,dir=facing(a.yaw),start=chest(h);
    if(id==='storm'&&a.t>.58&&a.t<2.95){
      for(const e of enemies){
        if(e.dead||!['drone','walker'].includes(e.kind)||e.targetRelay)continue;
        const delta=h.pos.clone().sub(e.pos);delta.y=0;
        const d=delta.length();
        if(d>9||cover(start,center(e),world).t<=1)continue;
        const lift=smoothstep(a.t,.62,1.52)*(1-smoothstep(a.t,2.52,2.95));
        e.vortexLift=Math.min(lift*(e.kind==='drone'?.76:1.32),clearance(world,e.pos,e.radius,e.centerY+e.hitR));
        e.stagger=Math.max(e.stagger||0,.13);
        if(d<1.8)continue;
        const next=e.pos.clone().addScaledVector(delta,Math.min(d-1.75,dt*7)/d);
        world.resolveXZ(next,e.radius,e.pos.y);
        if(Math.abs(world.groundHeight(next.x,next.z,e.pos.y)-e.pos.y)<.65){
          e.pos.copy(next);
        }
      }
    }
    while(a.next<a.skill.beats.length&&a.t>=a.skill.beats[a.next][0]){
      const i=a.next++,[,radius,power,arc]=a.skill.beats[i];
      const point=['ash','solar'].includes(id)?a.marks[i]:h.pos;
      const origin=point===h.pos?start:point.clone().add(V(0,.75,0));
      emit('beat',{id,i,point:point.clone(),radius});
      for(const e of [...enemies]){
        if(e.dead)continue;
        const at=center(e),delta=at.clone().sub(origin);
        if(Math.abs(delta.y)>6)continue;
        delta.y=0;
        if(delta.length()>radius+e.hitR||delta.normalize().dot(dir)<arc-1e-6)continue;
        if(cover(origin,at,world).t<=1)continue;
        hit(e,power*a.damage,at,delta,i===a.skill.beats.length-1,id==='burst'&&[2,4].includes(i)||id==='storm'&&[2,3].includes(i));
      }
    }
  }
  triEye(dt,boss,ctx){
    if(!boss||boss.dead){this.eye=null;return;}
    const {h,world,emit,beam}=ctx;
    if(this.eye?.boss!==boss)this.eye={boss,t:-2,origins:[V(),V(),V()],ends:[],target:V()};
    const eye=this.eye;eye.t+=dt;
    if(eye.t>1.96){eye.t=-4.5;eye.ends=[];}
    if(eye.t<0&&boss.state!=='chase')eye.t=Math.min(eye.t,-.25);
    const side=V(Math.cos(boss.yaw),0,-Math.sin(boss.yaw));
    if(!eye.ends.length){
      eye.origins.forEach((o,i)=>{
        const r=i*2*Math.PI/3+.12*Math.sin(this.time);
        o.copy(center(boss)).addScaledVector(side,Math.sin(r)*2.45);
        o.y+=1.85+Math.cos(r)*1.48+.12*Math.sin(3*this.time+i);
      });
      if(eye.t<1.02)eye.target.copy(chest(h));
      if(eye.t>=1.4){
        let clear=0;
        eye.ends=eye.origins.map(o=>{
          const t=cover(o,eye.target,world).t;
          if(t>1)clear++;
          return o.clone().lerp(eye.target,clamp(t,0,1));
        });
        const connected=clear&&chest(h).distanceTo(eye.target)<.98&&h.iframesT<=0&&h.dashT<=0;
        if(connected)beam(10*clear,boss);
        eye.impact=(clear?eye.target:eye.ends[0]).clone();emit('eclipse',eye.impact);
      }
    }
  }
}
