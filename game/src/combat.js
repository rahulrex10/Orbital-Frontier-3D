import {Vector3} from 'three';

// Fractions along [a,b]. Infinity always means a miss, including parallel rays.
function entry(aa, ab, cc, lo=0, hi=1) {
  if (lo>hi) return Infinity;
  if (aa<1e-14) return cc<=0?lo:Infinity;
  const disc=ab*ab-aa*cc;
  if (disc<0) return Infinity;
  const d=Math.sqrt(disc);
  const first=Math.max(lo,(-ab-d)/aa);
  return first<=Math.min(hi,(-ab+d)/aa)?first:Infinity;
}
export function sphere(a,b,c,r){
  const x=a.x-c.x,y=a.y-c.y,z=a.z-c.z;
  const u=b.x-a.x,v=b.y-a.y,w=b.z-a.z;
  return entry(u*u+v*v+w*w,x*u+y*v+z*w,x*x+y*y+z*z-r*r);
}
export function cylinder(a,b,c,r,top,bottom=0){
  const x=a.x-c.x,z=a.z-c.z,u=b.x-a.x,w=b.z-a.z,v=b.y-a.y;
  if(v===0 && (a.y<bottom || a.y>top))return Infinity;
  const p=v?(bottom-a.y)/v:0,q=v?(top-a.y)/v:1;
  return entry(u*u+w*w,x*u+z*w,x*x+z*z-r*r,Math.max(0,Math.min(p,q)),Math.min(1,Math.max(p,q)));
}
function box(a,b,c,pad,bottom=0){
  let lo=0,hi=1;
  for(const axis of ['x','y','z']){
    const d=b[axis]-a[axis];
    const min=(axis==='x'?c.minX:axis==='y'?bottom:c.minZ)-a[axis]-pad;
    const max=(axis==='x'?c.maxX:axis==='y'?c.top:c.maxZ)-a[axis]+pad;
    if(!d){if(min>0||max<0)return Infinity;continue;}
    lo=Math.max(lo,Math.min(min/d,max/d));
    hi=Math.min(hi,Math.max(min/d,max/d));
    if(hi<lo)return Infinity;
  }
  return lo;
}
const origin={x:0,z:0};
export function cover(a,b,world,ignore=null,solidOnly=false,pad=0){
  let t=a.y<=pad?0:b.y<=pad?(a.y-pad)/(a.y-b.y):Infinity, object=null;
  if(Math.min(a.y,b.y)<=.17+pad)t=Math.min(t,cylinder(a,b,origin,13+pad,.17+pad));
  for(const c of world.boxes)t=Math.min(t,box(a,b,c,pad));
  // Optional native raised structures: test the actual vertical interval,
  // never turn a roof into a ground obstruction or change legacy worlds.
  for(const c of world.overhead??[])t=Math.min(t,box(a,b,c,pad,c.bottom??0));
  for(const c of world.circles){
    if(c.breakRef && (solidOnly||!c.breakRef.alive||ignore===c.breakRef))continue;
    const fraction=cylinder(a,b,c,c.r+pad,(c.topY??99)+pad,(c.bottom??0)-pad);
    if(fraction<t){t=fraction;object=c;}
  }
  return {t,object};
}
export function acquire(eye,forward,source,enemies,world,cone,sticky=null,range=60){
  const center=new Vector3(),delta=new Vector3();
  let best=null,score=Infinity;
  for(const e of enemies){
    if(e.dead)continue;
    center.copy(e.pos);center.y+=e.centerY;
    delta.subVectors(center,eye);
    const d=delta.length(),along=delta.dot(forward);
    if(d>range||along<=0)continue;
    const error=Math.sqrt(Math.max(0,d*d-along*along))/along;
    const limit=cone*(e===sticky?1.32:1)+Math.min(.12,e.hitR*.5/d);
    const rank=error/limit+.16*d/range-(e===sticky?.16:0);
    if(error>limit||rank>=score)continue;
    if(cover(eye,center,world).t<=1||cover(source,center,world).t<=1)continue;
    best=e;score=rank;
  }
  return best;
}
// Positive solution of |offset + velocity*t| = speed*t, with a short horizon
// so a target that reverses direction won't pull shots far off the reticle.
export function lead(from,center,velocity,speed){
  const r=center.clone().sub(from),k=speed*speed-velocity.lengthSq(),v=r.dot(velocity);
  if(k<=0)return center.clone();
  const t=(v+Math.sqrt(v*v+k*r.lengthSq()))/k;
  return center.clone().addScaledVector(velocity,Math.min(.55,t));
}
export class Recoil {
  constructor(){this.reset();}
  reset(){this.x=this.y=this.kick=this.bloom=this.index=0;}
  fire(ads,heavy){
    const impulse=heavy?.071:ads?.014:.021;
    this.y=Math.min(.115,this.y+impulse);
    this.x+=impulse*[.19,-.31,.11,.27,-.15,-.28][this.index++%6];
    this.bloom=Math.min(1,this.bloom+(ads?.18:.32));
    this.kick=heavy?1.45:1;
  }
  step(dt){
    this.x*=Math.exp(-9*dt);this.y*=Math.exp(-5.1*dt);
    this.kick*=Math.exp(-20*dt);this.bloom*=Math.exp(-3*dt);
    if(this.bloom<.01)this.index=0;
  }
}
export function vent(hero,dt,since){
  if(since>.28)hero.heat=Math.max(0,hero.heat-dt*(hero.overheated?53:38));
  if(hero.heat<=30)hero.overheated=false;
}
export function prime(queue,prop,t){
  if(!prop.alive||prop.primed)return;
  prop.primed=true;
  queue.push({t,x:prop.x,y:prop.y,z:prop.z,scale:1.5,barrel:prop});
}
