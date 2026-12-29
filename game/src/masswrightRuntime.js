import * as T from 'three';
import {MISSIONS} from './story.js';
import {MasswrightEngineAdapter,selectMasswrightEpisode,M11_SOURCE} from './prototypes/masswright/mobile/masswright-engine-adapter.mjs';
const issuedM11Source=new WeakSet();
export const M11_LABELS=Object.freeze({flight:'PRISM INTERCEPT',boss:'CONVERGENCE WARDEN'});
export function m11Receipt(mi,pi,ph,token){
 if(mi!==10||pi!==0||ph!==MISSIONS[10].phases[0]||ph.type!=='crossing'||ph.mode!=='dogfight'||ph.label!==M11_LABELS.flight||!Number.isSafeInteger(token)||token<0)return null;
 const receipt=Object.freeze({source:'M11.C01',token,label:ph.label});issuedM11Source.add(receipt);return receipt;
}
export function m11Gate(search,mi,pi,ph,token,receipt,finished){
 if(finished||mi!==10||pi!==1||ph!==MISSIONS[10].phases[1]||!Number.isSafeInteger(token)||!issuedM11Source.has(receipt)||receipt.source!=='M11.C01'||receipt.token!==token||receipt.label!==M11_LABELS.flight||ph.name!==M11_LABELS.boss||!selectMasswrightEpisode(search,mi,pi,ph.type))return null;
 return {search,missionIdx:mi,phaseIdx:pi,phaseType:ph.type,resolution:new URLSearchParams(search).get('m11MasswrightResolve')==='1'};
}
export function makeMasswrightView(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.05,280);scene.background=new T.Color(0x152330);scene.fog=new T.FogExp2(0x152330,.008);scene.add(new T.HemisphereLight(0xd2e2ec,0x48404a,2.0));
 const k=new T.DirectionalLight(0xf3d5ad,2.6),f=new T.DirectionalLight(0x95b5d8,1.1);k.position.set(15,24,12);f.position.set(-20,8,-30);scene.add(k,f);let closed=false;
 return {scene,camera,dispose(){if(closed)return;closed=true;scene.clear();}};
}
export function createMasswrightAdapter({view,claimExclusive,reducedMotion=false}){
 const hero={pos:new T.Vector3(),vel:new T.Vector3(),yaw:0,grounded:false};
 return new MasswrightEngineAdapter({scene:view.scene,camera:view.camera,hero,host:{claimExclusive},reducedMotion,assist:true});
}
const cl=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;
export function masswrightInput(input){
 const has=k=>input.pressed?.has(k)??false;
 return {controls:{x:cl(input.moveX),z:-cl(input.moveY),hop:has('jump'),jet:has('dash'),interact:has('confirm')||has('melee')},select:has('lock'),skip:has('fire')||has('swap'),pause:has('pause'),held:!!(input.firing||input.aim||input.heavyHeld||input.padHeavy)};
}
function neutral(c){const i=c.controls;return !c.skip&&!c.select&&!c.pause&&!c.held&&!i.hop&&!i.jet&&!i.interact&&Math.abs(i.x)<.05&&Math.abs(i.z)<.05;}
const resolutionReceipts=new WeakSet();
export const M11_DIALOGUE=Object.freeze([
 [['MASSWRIGHT','The last people who opened every road scattered their world into these stones.'],['VERRIN',"The people down there weren't given a road at all."]],
 [['MASSWRIGHT','One hand on the mechanism. One will. No collapse.'],['VERRIN','I know what one hand can cost.']],
 [['MASSWRIGHT','If you lose the third route, the others will follow.'],['VERRIN',"Then make sure they don't need the same hand."]],
 [['MASSWRIGHT','You would trust strangers with the ring?'],['VERRIN','I would give them a way to leave it.']],
 [['JORA / PUBLIC RECORD','The emergency diversion was my order. And the renewal was mine too. Both records stay.'],['CAEL','North station is stable.'],['LIRA','South is holding.'],['VERRIN',"Don't close any road."]]
]);
export function claimMasswrightResolution(runtime,h,phase,token){if(!h||!resolutionReceipts.has(h)||h.phase!==phase||h.sourceToken!==token||runtime.phase!==phase||runtime.token!==token||!runtime.handed)return false;try{const s=runtime.adapter.snapshot(),c=s.core;if(!s.active||!s.grounded||!c.resolution||!c.completed||c.current!==3||c.activated.length!==2||!c.activated.includes(1)||!c.activated.includes(2)||!c.thirdRelay||c.guardianDialogue!==2||!runtime.adapter.bundle.probe.floor(3,c.position))return false;resolutionReceipts.delete(h);return true;}catch{return false;}}
export class MasswrightRuntime {
 constructor({adapter,token,phase,resolution=false}){Object.assign(this,{adapter,token,phase,resolution,handed:false,wait:0,snapshot:null,paused:false,neutralRequired:true});}
 tick(dt,c,token){
  if(this.handed||token!==this.token)return null;
  if(this.resolution&&this.paused)return null;
  if(c.skip){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial bypass'};}
  if(this.adapter.busy)return null;
  if(!this.adapter.active){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial fallback'};}
  if(this.resolution&&this.neutralRequired){if(neutral(c))this.neutralRequired=false;else return null;}
  if(c.select){const s=this.adapter.sim;const next=s.neighbours().find(i=>i!==s.selected);if(next!==undefined)this.adapter.select(next);}
  this.snapshot=this.adapter.tick(dt,c.controls);
  if(!this.snapshot?.active){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial fallback'};}
  if(this.snapshot.core.completed){
   this.wait+=Math.max(0,Number.isFinite(dt)?dt:0);
   if(this.resolution){if(!neutral(c))return null;this.handed=true;const h=Object.freeze({phase:this.phase,sourceToken:token,currencyDelta:0,completeSourcePhase:true,reason:'verified Masswright nonlethal resolution'});resolutionReceipts.add(h);return h;}
   if(neutral(c)||this.wait>=.75){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional resonance resolved'};}
  }
  return null;
 }
 pause(){this.paused=true;this.neutralRequired=true;this.adapter.pause(true);}resume(){this.paused=false;this.neutralRequired=true;this.adapter.pause(false);}retry(){this.adapter.restart();this.neutralRequired=true;}
 drainDialogue(){if(!this.resolution)return[];const out=[];for(const e of this.adapter.takeEvents()){const i=e.type==='anchor-scanned'?e.anchor-1:e.type==='guardian-dialogue'?e.index+2:e.type==='third-relay-open'?4:-1;if(i>=0)out.push(...M11_DIALOGUE[i]);}return out;}

 setReducedMotion(v){this.adapter.setReducedMotion(v);}
}
export {M11_SOURCE};
/** After optional rock scene only: suppress carried movement/attack triggers until fresh neutral.
 * Explicit pause/mute remains available, source boss simulation still advances. */
export function groundHandoffNeutral(input){
 return Math.abs(input.moveX||0)<.12&&Math.abs(input.moveY||0)<.12&&!input.firing&&!input.aim&&!input.heavyHeld&&!input.padFire&&!input.padAim&&!input.padHeavy&&![...input.pressed].some(k=>!['pause','mute'].includes(k));
}
export function quarantineGroundInput(input){
 if(groundHandoffNeutral(input))return false;
 const pause=input.pressed.has('pause'),mute=input.pressed.has('mute');
 input.clearHeld();input.keys.clear();input.pressed.clear();input.moveX=0;input.moveY=0;
 for(const key of ['fireHeld','aimHeld','heavyHeld','padFire','padAim','padHeavy','padSprint','sprint','cruise'])input[key]=false;
 if(pause)input.pressed.add('pause');if(mute)input.pressed.add('mute');
 return true;
}
