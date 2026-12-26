// Flight corridor. Positive s is distance along the flight path. Lateral
// thrusters work against drag and softened gravity in a bounded arcade course.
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
    this.bolts=[];
    this.step=1/120;this.lag=0;
  }
  damage(n){
    if(this.hurt>0||this.boost>0)return;
    this.hurt=.55;this.hull=Math.max(0,this.hull-n);this.events.push('hurt');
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
      if(r2<27)this.damage(23);
    }
    this.vx+=dt*(x*91-5*this.vx+ax);
    this.vy+=dt*(y*76-5*this.vy+ay);
    this.x=clamp(this.x+this.vx*dt,-20,20);this.y=clamp(this.y+this.vy*dt,-11,11);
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
      if(!target&&Math.hypot(dx,dy)<13)target=e;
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
      b.x+=b.dx*dt;b.y+=b.dy*dt;b.s+=b.ds*dt;
      const ds=b.s-this.s;
      if(ds< -4||ds>115)return false;
      if(b.ds<0){
        if(Math.hypot(ds,b.x-this.x,b.y-this.y)<1.95){this.damage(11);return false;}
      }else for(const e of this.raiders)if(e.life>0&&Math.hypot(e.s-b.s,e.x-b.x,e.y-b.y)<2.2){
        if(--e.life===0){this.kills++;this.events.push('kill');}
        else this.events.push('hit');
        return false;
      }
      return true;
    });
    this.done=this.s>550||this.hull<=0;
    this.won=this.done&&this.hull>0&&this.captured>=3;
  }
}
