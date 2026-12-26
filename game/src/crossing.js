// Flight corridor. Positive s is distance along the flight path. Lateral
// thrusters work against drag and softened gravity in a bounded arcade course.
import {sphere} from './combat.js';
import { clamp } from './tuning.js';
export class Crossing {
  constructor(route=0){
    this.route=route;
    this.t=0;this.x=0;this.y=0;this.s=0;
    this.vx=0;this.vy=0;this.speed=24;
    this.hull=100;this.cells=100;this.boost=0;this.fire=0;this.hurt=0;
    this.captured=0;this.kills=0;this.events=[];
    this.gates=Array.from({length:9},(_,i)=>({
      s:64+i*57,x:i?10*Math.sin(i*1.7+route):0,y:i?5.5*Math.cos(i*1.2+route):0
    }));
    this.wells=[{x:-18,y:2,s:148},{x:17,y:-4,s:294},{x:-14,y:10,s:431}];
    this.raiders=this.gates.slice(1).map((g,i)=>({...g,s:g.s-21,life:3,cool:0,phase:i}));
    this.bursts=[];
    this.mines=[[-12,1,53],[-16,2,57],[13,0,136],[-13,1,245],[14,2,379],[-14,0,491]]
      .map(([x,y,s])=>({x,y,s,alive:true}));
    this.bolts=[];
    this.step=1/120;this.lag=0;
  }
  damage(n){
    if(this.hurt>0||this.boost>0)return;
    this.hurt=.55;this.hull=Math.max(0,this.hull-n);this.events.push('hurt');
  }
  burst(at,size){
    this.bursts.push({x:at.x,y:at.y,s:at.s,size,age:0});
    if(this.bursts.length>16)this.bursts.shift();
    if(size>1)this.events.push('explosion');
  }
  detonate(m){
    if(!m.alive)return;
    m.alive=false;
    this.burst(m,2.7);
    const dist=o=>Math.hypot(o.x-m.x,o.y-m.y,o.s-m.s);
    if(dist(this)<6)this.damage(19);
    for(const e of this.raiders)if(e.life>0&&dist(e)<6){
      e.life=0;this.kills++;this.events.push('kill');this.burst(e,2.1);
    }
    for(const n of this.mines)if(n.alive&&dist(n)<6.5)this.detonate(n);
  }
  // The corridor scrolls forward. Deflect around the near hemisphere without
  // pushing the ship outside its lateral bounds or rewinding scored gates.
  resolveMoons(){
    for(const w of this.wells){
      const dz=this.s-w.s, limit=5.9;
      if(Math.abs(dz)>=limit)continue;
      const dx=this.x-w.x,dy=this.y-w.y,r=Math.hypot(dx,dy);
      const min=Math.sqrt(limit*limit-dz*dz);
      if(r>=min)continue;
      let nx=r?dx/r:-Math.sign(w.x),ny=r?dy/r:0;
      if(Math.abs(w.x+nx*min)>20||Math.abs(w.y+ny*min)>11){
        nx=-Math.sign(w.x);ny=0;
      }
      this.x=w.x+nx*min;this.y=w.y+ny*min;
      const impulse=Math.max(0,-(this.vx*nx+this.vy*ny))*1.38;
      this.vx+=nx*impulse;this.vy+=ny*impulse;
      if(!w.struck){
        w.struck=true;
        this.vx+=nx*11;this.vy+=ny*11;
        this.speed*=.64;this.damage(23);this.burst(this,2.3);
      }
    }
  }
  advance(dt,x,y,fire,dash){
    if(dash&&this.cells>=28&&this.boost<=0){
      this.cells-=28;this.boost=.73;this.events.push('jet');
    }
    this.lag+=dt;
    while(this.lag>=this.step&&!this.done){
      this.tick(x,y,fire);
      this.lag-=this.step;
    }
  }
  tick(x,y,fire){
    const dt=this.step;
    this.t+=dt;
    for(const b of this.bursts)b.age+=dt;
    while(this.bursts[0]?.age>.6)this.bursts.shift();
    this.hurt-=dt;this.boost-=dt;this.fire-=dt;
    this.cells=Math.min(100,this.cells+dt*6);
    this.speed+=((this.boost>0?52:24)-this.speed)*(1-Math.exp(-5*dt));
    const prev=this.s;
    this.s+=this.speed*dt;
    let ax=0,ay=0;
    for(const w of this.wells){
      const dx=w.x-this.x,dy=w.y-this.y,ds=w.s-this.s;
      const r2=dx*dx+dy*dy+ds*ds;
      const g=4100/(r2+36)**1.5;
      ax+=g*dx;ay+=g*dy;

    }
    this.vx+=dt*(x*91-5*this.vx+ax);
    this.vy+=dt*(y*76-5*this.vy+ay);
    this.x=clamp(this.x+this.vx*dt,-20,20);this.y=clamp(this.y+this.vy*dt,-11,11);
    this.resolveMoons();
    for(const m of this.mines)if(m.alive&&Math.hypot(m.x-this.x,m.y-this.y,m.s-this.s)<2.35)this.detonate(m);
    for(const g of this.gates)if(prev<g.s&&g.s<=this.s){
      g.taken=Math.hypot(g.x-this.x,g.y-this.y)<5.1;
      if(g.taken){this.captured++;this.cells=Math.min(100,this.cells+16);this.events.push('pickup');}
    }
    let target=null;
    for(const e of this.raiders){
      if(e.life<=0)continue;
      const ds=e.s-this.s;
      if(ds<0||ds>92)continue;
      const dx=e.x-this.x,dy=e.y-this.y;
      if(!target&&Math.hypot(dx,dy)<13&&!this.wells.some(w=>
        sphere({x:this.x,y:this.y,z:this.s},{x:e.x,y:e.y,z:e.s},{x:w.x,y:w.y,z:w.s},5)<=1))target=e;
      e.cool-=dt;
      if(e.cool<=0&&ds>14){
        e.cool=1.5;
        const intercept=ds/(this.speed+25);
        this.bolts.push({x:e.x,y:e.y,s:e.s,dx:-dx/intercept,dy:-dy/intercept,ds:-25});
      }
      if(ds<2&&Math.hypot(dx,dy)<2.7)this.damage(15);
    }
    if(fire&&this.fire<=0){
      this.fire=.116;
      const travel=target?Math.max(.05,(target.s-this.s)/127):1;
      this.bolts.push({x:this.x,y:this.y,s:this.s,dx:target?(target.x-this.x)/travel:0,dy:target?(target.y-this.y)/travel:0,ds:127});
      this.events.push('shoot');
    }
    this.bolts=this.bolts.filter(b=>{
      const start={x:b.x,y:b.y,z:b.s};
      b.x+=b.dx*dt;b.y+=b.dy*dt;b.s+=b.ds*dt;
      const end={x:b.x,y:b.y,z:b.s};
      let victim=null,first=Infinity;
      const test=(obj,r)=>{
        if(Math.abs(obj.s-b.s)>r+Math.abs(b.ds*dt))return;
        const t=sphere(start,end,{x:obj.x,y:obj.y,z:obj.s},r);
        if(t<first){first=t;victim=obj;}
      };
      for(const w of this.wells)test(w,5);
      for(const mine of this.mines)if(mine.alive)test(mine,1.23);
      if(b.ds<0)test(this,1.95);
      else for(const e of this.raiders)if(e.life>0)test(e,2.2);
      if(victim){
        if(victim===this)this.damage(11);
        else if(victim.alive)this.detonate(victim);
        else if(victim.life>0){
          if(--victim.life===0){this.kills++;this.events.push('kill');this.burst(victim,2.2);}
          else this.events.push('hit');
        }
        const offset=(first-1)*dt;
        this.burst({x:b.x+b.dx*offset,y:b.y+b.dy*offset,s:b.s+b.ds*offset},victim.life===undefined?.93:.52);
        return false;
      }
      if(b.s-this.s< -4||b.s-this.s>115)return false;
      return true;
    });
    this.done=this.s>550||this.hull<=0;
    this.won=this.done&&this.hull>0&&this.captured>=3;
  }
}
