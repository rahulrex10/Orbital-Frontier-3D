// Shattered Orbit: reusable visual contact + game-feel policy.
// Pure math/clock, no DOM or Three.js dependency. Timings are seconds, not frames.
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, finite(n, lo)));
const p = v => ({x: finite(v?.x), y: finite(v?.y), z: finite(v?.z)});
const sub = (a,b) => ({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot = (a,b) => a.x*b.x+a.y*b.y+a.z*b.z;
const lerp = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const validPoint = v => v && ['x','y','z'].every(k=>Number.isFinite(v[k]));

// Exact fractional-frame integration: a hitch or expiration mid-frame does not
// extend the visual freeze. A paused sim never consumes its pending impact timer.
export class HitStopClock {
  constructor(maxSeconds = .16) { this.maxSeconds=clamp(maxSeconds,0,.25); this.reset(); }
  reset() { this.remaining=0; this.scale=1; }
  trigger(duration, slow=.08, reduced=false) {
    if(reduced) { this.reset(); return false; }
    const d=clamp(duration,0,this.maxSeconds);
    if(d<=0)return false;
    this.remaining=Math.max(this.remaining,d);
    this.scale=Math.min(this.scale,clamp(slow,0,1));
    return true;
  }
  advance(realSeconds,{running=true,reduced=false}={}) {
    const dt=Math.max(0,finite(realSeconds));
    if(reduced){this.reset();return dt;}
    if(!running)return dt;
    const slowPart=Math.min(dt,this.remaining);
    const result=dt-slowPart+slowPart*this.scale;
    this.remaining-=slowPart;
    if(this.remaining<=1e-9)this.reset();
    return result;
  }
}

export function impactProfile(kind='kick', {reduced=false,shake=true}={}) {
  // Artistic defaults for a close-range arcade game, not a universal 40/10-frame rule.
  // No camera impulse, expanding ring, or slow-time when reduced-motion is set.
  const base={
    light:{stop:.035,slow:.12,sparks:8,ring:0,shake:.065,fov:.65},
    heavy:{stop:.072,slow:.08,sparks:15,ring:2.1,shake:.14,fov:1.65},
    kick:{stop:.058,slow:.10,sparks:14,ring:1.9,shake:.12,fov:1.1},
  }[kind]||{stop:0,slow:1,sparks:6,ring:0,shake:0,fov:0};
  return {...base, ...(reduced?{stop:0,slow:1,sparks:Math.min(base.sparks,5),ring:0,shake:0,fov:0}:!shake?{shake:0,fov:0}:{})};
}

// One-shot per attack, based on the swept displayed contact bone, not a distance-only
// event. Clip the segment to the authored contact interval. Target motion is swept
// too. This is a gameplay character capsule proxy, not skinned-mesh intersection.
export class ContactWindow {
  constructor({anticipate=.075,opens=.16,closes=.39,maxSweep=3}={}) {
    if(!(anticipate>=0&&opens>=anticipate&&closes>=opens&&maxSweep>0))
      throw new RangeError('Invalid animation contact window');
    this.anticipate=anticipate;this.opens=opens;this.closes=closes;this.maxSweep=maxSweep;
    this.reset();
  }
  reset(){this.previous=null;this.cued=false;this.contacted=false;}
  sample({time,source,target,radius,permit=()=>true}={}) {
    const events={anticipation:false,contact:null};
    if(!Number.isFinite(time)||time<0||!validPoint(source)||!validPoint(target)||!(radius>0)||!Number.isFinite(radius))return events;
    const now={time,source:p(source),target:p(target)};
    const prev=this.previous||now;
    if(now.time<prev.time){this.reset();this.previous=now;return events;}
    this.previous=now;
    if(!this.cued&&time>=this.anticipate&&time<this.closes){this.cued=true;events.anticipation=true;}
    if(this.contacted||prev.time>this.closes||time<this.opens)return events;
    const span=now.time-prev.time;
    const lo=span>0?clamp((this.opens-prev.time)/span,0,1):0;
    const hi=span>0?clamp((this.closes-prev.time)/span,0,1):1;
    if(hi<lo || (span===0&&(time<this.opens||time>this.closes)))return events;
    const a=sub(prev.source,prev.target), b=sub(now.source,now.target);
    // Reject discontinuous bone teleport; do not produce a ghost hit across a scene.
    const sourceMotion=sub(now.source,prev.source),targetMotion=sub(now.target,prev.target);
    if(dot(sourceMotion,sourceMotion)>this.maxSweep**2||dot(targetMotion,targetMotion)>this.maxSweep**2)return events;
    const ap=lerp(a,b,lo), bp=lerp(a,b,hi), q=sub(bp,ap);
    // Earliest segment/sphere intersection in the clipped active window.
    const A=dot(q,q), B=dot(ap,q), C=dot(ap,ap)-radius*radius;
    let u;
    if(C<=0)u=0;
    else if(A>1e-12) {
      const disc=B*B-A*C;
      if(disc>=0)u=(-B-Math.sqrt(disc))/A;
    }
    if(u===undefined||u<0||u>1)return events;
    const t=lo+(hi-lo)*u;
    const at=lerp(prev.source,now.source,t);
    if(!permit(at))return events; // real line of sight; may try again within window
    this.contacted=true;
    events.contact={position:at,time:prev.time+span*t};
    return events;
  }
}
