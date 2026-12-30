// M16.C03 only. The Choir echoes player movement before the native boss is exposed.
// No reward or campaign authority; source completion still requires native death/removal.
import {MISSIONS} from './story.js';
const phases=MISSIONS[15].phases;
const first=ph=>ph===phases[0]&&ph?.type==='crossing'&&ph.mode==='dogfight'&&ph.label==='HOLLOW RIFT SCREEN';
const second=ph=>ph===phases[1]&&ph?.type==='reach'&&ph.marker==='The Last Gate'&&ph.pos?.[0]===-30&&ph.pos?.[1]===-30;
const third=ph=>ph===phases[2]&&ph?.type==='boss'&&ph.kind==='boss'&&ph.name==='THE HOLLOW CHOIR';
// Session-local, immutable receipts. No saved or structurally similar object
// can become authority. Advance and retry retire the predecessor identity.
const issued=new WeakSet();
const isIssued=r=>issued.has(r);
const tokenValid=t=>Number.isSafeInteger(t)&&t>=0;
const issue=(token,stage,qa)=>{const r=Object.freeze({token,stage,qa});issued.add(r);return r;};
const matches=(r,token,stage,qa)=>isIssued(r)&&r.token===token&&r.stage===stage&&r.qa===qa;
export function recordChoirPhase(prior, mi, pi, ph, token, qa=false){
  const current=isIssued(prior)?prior:null;
  if(mi!==15||!tokenValid(token)||typeof qa!=='boolean')return current;
  if(pi===0&&first(ph)){
    if(current&&token<=current.token)return current; // no sequence downgrade or same-token QA conversion
    if(current)issued.delete(current);
    return issue(token,1,qa);
  }
  if(pi===1&&second(ph)&&matches(current,token,1,qa)){
    issued.delete(current);return issue(token,2,qa);
  }
  if(pi===2&&third(ph)&&matches(current,token,2,qa)){
    issued.delete(current);return null; // source result has consumed the route
  }
  return current;
}
export function retryChoirReceipt(prior,mi,pi,previous,next){
  if(mi!==15||!tokenValid(previous)||!tokenValid(next)||next!==previous+1||!isIssued(prior)||prior.token!==previous||!((pi===1&&prior.stage===1)||(pi===2&&prior.stage===2)))return null;
  issued.delete(prior);return issue(next,prior.stage,prior.qa);
}
export function mayEnterChoir(receipt,mi,pi,ph,token,qa,finished){
  return !finished&&mi===15&&pi===2&&tokenValid(token)&&typeof qa==='boolean'&&third(ph)&&matches(receipt,token,2,qa);
}
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const point=p=>({x:p.x,z:p.z});
const displacement=(a,b)=>({x:b.x-a.x,z:b.z-a.z});
const len=v=>Math.hypot(v.x,v.z);
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const LABELS=['REVERSE','STILLNESS','CROSS'];
export class ChoirEcho {
  constructor(token,p){
    if(!Number.isInteger(token)||!valid(p))throw Error('invalid Choir encounter');
    this.token=token;this.voice=0;this.state='record';this.anchor=point(p);this.direction=null;this.left=0;this.hold=0;this.misses=0;this.pulseState='rest';this.pulseLeft=3;this.pulseAnchor=null;
  }
  get open(){return this.state==='open';}
  get hint(){
    if(this.open)return this.pulseState==='warning'?'Move 3m off the echo point · '+Math.ceil(this.pulseLeft)+'s':'Free voices · core exposed · keep moving';
    if(this.state==='record')return 'Move 2m in any direction to reveal the echo';
    if(this.voice===0)return 'Retrace your steps · '+Math.ceil(this.left)+'s';
    if(this.voice===1)return 'Stand still for 1.5s · '+Math.ceil(this.left)+'s';
    return 'Turn sideways from your last path · '+Math.ceil(this.left)+'s';
  }
  get label(){return this.open?'VOICES FREE 3/3':'VOICE '+(this.voice+1)+'/3 · '+LABELS[this.voice];}
  step(dt,p,token,playing){
    if(token!==this.token||!playing||!valid(p)||!Number.isFinite(dt)||dt<=0)return null;
    dt=Math.min(dt,.1); // simulation time; no wall-clock catch-up
    if(this.open){
      this.pulseLeft=Math.max(0,this.pulseLeft-dt);
      if(this.pulseLeft>0)return null;
      if(this.pulseState==='rest'){
        this.pulseState='warning';this.pulseAnchor=point(p);this.pulseLeft=2.5;return 'pulseWarning';
      }
      const hit=len(displacement(this.pulseAnchor,p))<3;
      this.pulseState='rest';this.pulseLeft=3.5;
      return hit?'pulseHit':'pulseAvoided';
    }
    const v=displacement(this.anchor,p), distance=len(v);
    if(this.state==='record'){
      if(distance<2)return null;
      this.direction={x:v.x/distance,z:v.z/distance};this.anchor=point(p);
      this.left=8;this.hold=0;this.state='counter';
      return 'echo';
    }
    this.left=Math.max(0,this.left-dt);
    const along=dot(v,this.direction), sideways=Math.abs(v.x*this.direction.z-v.z*this.direction.x);
    let pass=false;
    if(this.voice===0)pass=along<=-1.65&&sideways<=1.25;
    else if(this.voice===1){
      if(distance>.65){this.anchor=point(p);this.hold=0;}
      else this.hold+=dt;
      pass=this.hold>=1.5;
    }else pass=sideways>=1.65&&Math.abs(along)<=1.25;
    if(pass){
      this.voice++;this.anchor=point(p);this.direction=null;
      this.state=this.voice===3?'open':'record';
      return this.open?'open':'release';
    }
    if(this.left===0){this.misses++;this.state='record';this.anchor=point(p);this.direction=null;return 'miss';}
    return null;
  }
}
