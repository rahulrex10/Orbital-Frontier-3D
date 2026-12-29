import * as T from 'three';
import {MasswrightEngineAdapter,selectMasswrightEpisode,M11_SOURCE} from './prototypes/masswright/mobile/masswright-engine-adapter.mjs';
export const M11_LABELS=Object.freeze({flight:'PRISM INTERCEPT',boss:'CONVERGENCE WARDEN'});
export function m11Receipt(mi,pi,ph,token){
 if(mi!==10||pi!==0||ph?.type!=='crossing'||ph?.mode!=='dogfight'||ph?.label!==M11_LABELS.flight||!Number.isInteger(token))return null;
 return Object.freeze({source:'M11.C01',token,label:ph.label});
}
export function m11Gate(search,mi,pi,ph,token,receipt,finished){
 if(finished||!Number.isInteger(token)||receipt?.source!=='M11.C01'||receipt.token!==token||receipt.label!==M11_LABELS.flight||ph?.name!==M11_LABELS.boss||!selectMasswrightEpisode(search,mi,pi,ph.type))return null;
 return {search,missionIdx:mi,phaseIdx:pi,phaseType:ph.type};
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
export class MasswrightRuntime {
 constructor({adapter,token,phase}){Object.assign(this,{adapter,token,phase,handed:false,wait:0,snapshot:null});}
 tick(dt,c,token){
  if(this.handed||token!==this.token)return null;
  if(c.skip){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial bypass'};}
  if(this.adapter.busy)return null;
  if(!this.adapter.active){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial fallback'};}
  if(c.select){const s=this.adapter.sim;const next=s.neighbours().find(i=>i!==s.selected);if(next!==undefined)this.adapter.select(next);}
  this.snapshot=this.adapter.tick(dt,c.controls);
  if(!this.snapshot?.active){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional rock trial fallback'};}
  if(this.snapshot.core.completed){
   this.wait+=Math.max(0,Number.isFinite(dt)?dt:0);
   if(neutral(c)||this.wait>=.75){this.handed=true;return{phase:this.phase,currencyDelta:0,reason:'optional resonance resolved'};}
  }
  return null;
 }
 pause(){this.adapter.pause(true);}resume(){this.adapter.pause(false);}retry(){this.adapter.restart();}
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
