import * as T from 'three';
import {MISSIONS} from './story.js';
import {LoyaltySceneAdapter,FILES,eligible} from './prototypes/loyalty/loyalty-adapter.mjs';
import {SOURCE,ART} from './prototypes/loyalty/loyalty-transition.mjs';
export const M08_FILES=Object.freeze({[FILES.bike[0]]:'M08_AethelMagBike_base.glb',[FILES.kit[0]]:'M08_meridian_modular_kit.glb',[FILES.ship[0]]:'m01_dock_kestrel.glb'});
// Native receipt identity stays private and retired records cannot cross a
// retry. QA seeds through the same functions on its isolated temporary run.
const sourceRecords=new WeakSet(),sourceReceipts=new WeakSet(),retiredRecords=new WeakSet();
const issued=r=>!!r&&sourceRecords.has(r)&&!retiredRecords.has(r);
const makeRecord=o=>{const r=Object.freeze(o);sourceRecords.add(r);return r;};
const isSourcePhase=(mi,pi,ph)=>mi===7&&ph===MISSIONS[7].phases[pi];
export function recordM08Phase(record,mi,pi,ph,token){
 if(!isSourcePhase(mi,pi,ph)||!Number.isSafeInteger(token)||token<0)return record;
 if(pi===0&&ph.type==='wave'&&ph.text===SOURCE.phases[0].text){
  if(issued(record)){if(record.waveToken===token)return record;retiredRecords.add(record);}
  return makeRecord({waveComplete:true,waveToken:token,receipt:null});
 }
 if(pi===1&&issued(record)&&record.waveComplete&&record.waveToken===token&&ph.type==='boss'&&ph.name===SOURCE.phases[1].name&&!record.receipt){
  const receipt=Object.freeze({mission:'M08',phaseIdx:1,name:ph.name,waveComplete:true,bossComplete:true,id:'M08-source-'+token,token});
  sourceReceipts.add(receipt);retiredRecords.add(record);return makeRecord({...record,receipt});
 }
 return record;
}
// Only the authoritative native C02 checkpoint restart may carry a completed C01
// wave proof into the newly allocated callback token. It never grants a boss receipt.
export function carryM08WaveOnRetry(record,mi,pi,ph,oldToken,newToken){
 if(!isSourcePhase(mi,pi,ph)||pi!==1||ph.type!=='boss'||ph.name!==SOURCE.phases[1].name||!Number.isSafeInteger(oldToken)||newToken!==oldToken+1||!issued(record)||record.waveComplete!==true||record.waveToken!==oldToken||record.receipt!==null)return record;
 retiredRecords.add(record);return makeRecord({...record,waveToken:newToken});
}
export function m08Gate(search,mi,pi,ph,record,token){
 if(!isSourcePhase(mi,pi,ph)||pi!==2||!issued(record))return null;
 const receipt=record.receipt;if(!sourceReceipts.has(receipt)||receipt.token!==token||record.waveToken!==token||ph.label!==SOURCE.phases[2].label)return null;
 const gate={enabled:new URLSearchParams(search).get('m08Bike')==='1',hostAccepted:true,missionIndex:mi,phaseIndex:pi,type:ph.type,mode:ph.mode,runId:'m08-campaign-'+token,sourceReceipt:receipt};
 return eligible(gate)?gate:null;
}
export function makeM08View(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.1,450);
 scene.background=new T.Color(0x172532);scene.fog=new T.FogExp2(0x172532,.006);
 scene.add(new T.HemisphereLight(0xc4d5e6,0x51423a,2.0));
 const key=new T.DirectionalLight(0xffdbad,2.7),fill=new T.DirectionalLight(0x8eaccf,1.2);key.position.set(20,38,16);fill.position.set(-35,12,-30);scene.add(key,fill);
 let disposed=false;return{scene,camera,dispose(){if(disposed)return;disposed=true;scene.clear();}};
}
const cl=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;
export function loyaltyInput(input){
 const has=k=>input.pressed?.has(k)??false,x=cl(input.moveX),y=cl(input.moveY),fire=!!input.firing,aim=!!input.aim,heavy=!!(input.heavyHeld||input.padHeavy);
 return {controls:{x,y,steer:x,throttle:fire?1:0,brake:aim?1:0,drift:heavy,interact:has('confirm')||has('melee'),branch:has('lock')?'left':has('jump')?'right':null,side:x>.2?'right':'left'},skip:has('dash'),pause:has('pause'),held:fire||aim||heavy};
}
const neutral=c=>!c.skip&&!c.pause&&!c.held&&!c.controls.interact&&!c.controls.branch&&!c.controls.drift&&!(c.controls.throttle>.05)&&!(c.controls.brake>.05)&&Math.abs(c.controls.x)<.12&&Math.abs(c.controls.y)<.12;
export class M08Runtime {
 constructor({adapter,token,opts}){this.adapter=adapter;this.token=token;this.opts={...opts};this.handed=false;this.wait=0;this.snapshot=null;}
 tick(dt,input,token){
  if(this.handed||token!==this.token)return null;
  if(input.skip){this.handed=true;return {opts:{...this.opts},currencyDelta:0,reason:'optional bypass'};}
  if(this.adapter.state!=='active')return null;
  this.snapshot=this.adapter.step(dt,input.controls);
  const ticket=this.adapter.peekHandoff();
  if(ticket){
   if(ticket.currencyDelta!==0||ticket.completeSourcePhase!==false||ticket.resumeOriginalPhase!==true||ticket.sourceLabel!==SOURCE.phases[2].label||ticket.sourceMode!=='race'||ticket.sourcePhaseIndex!==2)throw Error('M08 invalid source handoff');
   this.wait+=Math.max(0,dt);
   if(neutral(input)||this.wait>=.75){
    if(!this.adapter.acknowledge(ticket.id))throw Error('M08 handoff already settled');
    this.handed=true;return{opts:{...this.opts},currencyDelta:0,reason:'bike boarding and dawn departure'};
   }
  }
  return null;
 }
 pause(){this.adapter.pause(true);}
 resume(){this.adapter.pause(false);}
 retry(){this.adapter.retry('Optional bike/boarding checkpoint retry');}
 setReducedMotion(v){this.adapter.setReducedMotion(v);}
}
export function createM08Adapter({view,gate,fetchAsset,parseGLB,timeoutMs=8000,reducedMotion=false}){
 return new LoyaltySceneAdapter({THREE:T,scene:view.scene,camera:view.camera,gate,readAsset:(name,signal)=>{const file=M08_FILES[name];if(!file)throw Error('Unexpected M08 asset');return fetchAsset(file,signal);},parseGLB,timeoutMs,reducedMotion});
}
export {SOURCE,ART};
