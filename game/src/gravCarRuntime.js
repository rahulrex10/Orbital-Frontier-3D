import * as T from 'three';
import {nativeCarRaceEnabled,issueNativeCarReceipt} from './m13CarRace.js';
import {GravCarAdapter,eligible,SOURCE} from './prototypes/gravcar/grav-car-adapter.mjs';
export const CAR_ASSETS=Object.freeze({'orbital_vehicle_manifest.json':'M13_orbital_vehicle_manifest.json','AethelGravCar_collision.glb':'M13_AethelGravCar_collision.glb','AethelGravCar_base.glb':'M13_AethelGravCar_base.glb','meridian_modular_kit.glb':'M08_meridian_modular_kit.glb','M13_AethelGravCar_base_v002.glb':'M13_AethelGravCar_base_v002.glb','M13_meridian_modular_kit_v002.glb':'M13_meridian_modular_kit_v002.glb'});
export function carGate(search,mi,pi,ph,token,finished){
 const g={search,missionIdx:mi,phaseIdx:pi,type:ph?.type,mode:ph?.mode,runId:'m13-campaign-'+token};
 return !finished&&Number.isInteger(token)&&ph?.label===SOURCE.label&&eligible(g)?g:null;
}
export function makeCarView(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.1,450);scene.background=new T.Color(0x192932);scene.fog=new T.FogExp2(0x192932,.006);scene.add(new T.HemisphereLight(0xc4d6e6,0x4e453b,2.0));
 const key=new T.DirectionalLight(0xf4d7af,2.7),fill=new T.DirectionalLight(0x86aac9,1.1);key.position.set(22,38,15);fill.position.set(-35,12,-30);scene.add(key,fill);let closed=false;
 return {scene,camera,dispose(){if(closed)return;closed=true;scene.clear();}};
}
export function createCarAdapter({view,claimExclusive,reducedMotion=false}){return new GravCarAdapter({scene:view.scene,camera:view.camera,host:{claimExclusive},reducedMotion});}
export function carFetch(fetchAsset){return (name,signal)=>{const file=CAR_ASSETS[name];if(!file)throw Error('unknown car asset');return fetchAsset(file,signal);};}
const cl=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;
export function carInput(input,native=false){
 const has=k=>input.pressed?.has(k)??false,x=cl(input.moveX),fire=!!input.firing,aim=!!input.aim,heavy=!!(input.heavyHeld||input.padHeavy);
 const y=native?cl(input.moveY):0,controls={steer:x,throttle:Math.max(fire?1:0,y),brake:Math.max(aim?1:0,-y),drift:heavy};
 return {controls,lane:has('lock')?'left':has('jump')?'right':null,skip:has('dash'),pause:has('pause'),held:fire||aim||heavy||Math.abs(y)>.05,...(native?{lookDX:Number.isFinite(input.lookDX)?input.lookDX:0,lookDY:Number.isFinite(input.lookDY)?input.lookDY:0}: {})};
}
const neutral=c=>!c.skip&&!c.pause&&!c.held&&!c.lane&&!c.controls.drift&&!(c.controls.throttle>.05)&&!(c.controls.brake>.05)&&Math.abs(c.controls.steer)<.12;
export class CarRuntime{
 constructor({adapter,token,opts,search='',phase=null}){Object.assign(this,{adapter,token,opts:{...opts},phase,native:nativeCarRaceEnabled(search),handed:false,wait:0,snapshot:null});}
 tick(dt,c,token){
  if(this.handed||token!==this.token)return null;
  if(c.skip){this.handed=true;return {opts:{...this.opts},currencyDelta:0,reason:'optional bypass'};}
  if(this.adapter.loading)return null;
  if(!this.adapter.active){this.handed=true;return {opts:{...this.opts},currencyDelta:0,reason:'optional car fallback'};}
  if(c.lane)this.adapter.chooseLane(c.lane);
  if(this.native)this.adapter.look?.(c.lookDX,c.lookDY);
  this.snapshot=this.adapter.step(dt,c.controls);
  if(!this.snapshot?.active){this.handed=true;return {opts:{...this.opts},currencyDelta:0,reason:'optional car fallback'};}
  const ticket=this.adapter.peekHandoff();
  if(ticket){
   if(ticket.currencyDelta!==0||ticket.completeSourcePhase!==false||ticket.resumeOriginalPhase!==true||ticket.source.label!==SOURCE.label||ticket.source.phaseIdx!==SOURCE.phaseIdx)throw Error('invalid M13 car handoff');
   this.wait+=Math.max(0,Number.isFinite(dt)?dt:0);
   if(neutral(c)||this.wait>=.75){if(this.native){const receipt=issueNativeCarReceipt(this.adapter,token,this.phase,'m13-campaign-'+token);this.handed=true;return receipt?{receipt,currencyDelta:0,reason:'native grav-car race complete'}:{opts:{...this.opts},currencyDelta:0,reason:'invalid native race receipt fallback'};}if(!this.adapter.acknowledge(ticket.id))throw Error('car handoff already settled');this.handed=true;return{opts:{...this.opts},currencyDelta:0,reason:'grav-car approach complete'};}
  }
  return null;
 }
 pause(){this.adapter.pause(true);}resume(){this.adapter.pause(false);}retry(){this.adapter.recover();}
 setReducedMotion(v){this.adapter.setReducedMotion(v);}
}
export {SOURCE};
