import * as T from 'three';
import {MissionVariantAdapter,eligible} from './prototypes/mission-variant/mission-adapter.mjs';
import {SOURCE} from './prototypes/mission-variant/dependencies/mission-variants.mjs';
const filenames={'Kestrel_base_v001.glb':'m01_dock_kestrel.glb','Freighter_ArtBase_v001.glb':'m05_freighter.glb','Shuttle_ArtBase_v001.glb':'m05_shuttle.glb','m03_convoy_scene.glb':'m03_convoy_scene.glb','m13_m16_orbital_crystals_batched.glb':'m13_m16_orbital_crystals_batched.glb','lumen_modular_kit.glb':'lumen_modular_kit.glb','RiftShip_base_v001.glb':'RiftShip_base_v001.glb'};
export function variantGate(search,mi,pi,ph,token,finished){
 const mission=mi===2?'M03':mi===15?'M16':null,flag=mission==='M03'?'m03Convoy':'m16Mirror';if(!mission||finished||!Number.isInteger(token)||ph?.label!==SOURCE[mission].phases[0].label)return null;
 const g={enabled:new URLSearchParams(search).get(flag)==='1',hostAccepted:true,phaseIndex:pi,type:ph.type,missionIndex:mi,mode:ph.mode,runId:mission+'-campaign-'+token};
 return eligible(g)?g:null;
}
export function makeVariantView(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.1,430);scene.background=new T.Color(0x192633);scene.fog=new T.FogExp2(0x192633,.006);scene.add(new T.HemisphereLight(0xd2dee6,0x4a4036,2.1));const k=new T.DirectionalLight(0xffd7a0,2.5),f=new T.DirectionalLight(0x89a6be,1.1);k.position.set(20,35,18);f.position.set(-30,9,-27);scene.add(k,f);let closed=false;return {scene,camera,dispose(){if(closed)return;closed=true;scene.clear();}};
}
export function createVariantAdapter({view,gate,fetchAsset,parseGLB,reducedMotion=false,timeoutMs=8000}){
 return new MissionVariantAdapter({THREE:T,scene:view.scene,camera:view.camera,gate,readAsset:(name,signal)=>{if(!filenames[name])throw Error('unknown mission variant asset');return fetchAsset(filenames[name],signal);},parseGLB,timeoutMs,reducedMotion});
}
const cl=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0;
export function variantInput(input,m3,stage){
 const has=k=>input.pressed?.has(k)??false,fire=!!input.firing,aim=!!input.aim;
 const ground=['choice','relay_sync','reach_gate'].includes(stage);
 return {controls:{x:cl(input.moveX),y:cl(input.moveY)*(ground?-1:1),throttle:aim?.12:fire?1:m3?.64:.34,choice:has('lock')?'A':has('melee')?'B':null},skip:has('dash'),pause:has('pause'),held:fire||aim||!!input.heavyHeld||!!input.padHeavy};
}
const neutral=c=>!c.skip&&!c.pause&&!c.held&&!c.controls.choice&&Math.abs(c.controls.x)<.12&&Math.abs(c.controls.y)<.12;
export class VariantRuntime{
 constructor({adapter,token,opts,mi}){Object.assign(this,{adapter,token,opts:{...opts},mi,handed:false,wait:0,snapshot:null,awaitNeutral:true});}
 tick(dt,c,token){
  if(this.handed||token!==this.token)return null;
  if(c.skip){this.handed=true;return{opts:{...this.opts},currencyDelta:0,reason:'optional rehearsal bypass'};}
  if(this.adapter.status==='loading'||this.adapter.status==='idle')return null;
  if(this.adapter.status!=='active'){this.handed=true;return{opts:{...this.opts},currencyDelta:0,reason:'optional variant fallback'};}
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  this.snapshot=this.adapter.step(dt,c.controls);
  const ticket=this.adapter.peekHandoff();
  if(ticket){if(ticket.currencyDelta!==0||ticket.completeSourcePhase!==false||ticket.resumeOriginalPhase!==true||ticket.missionIndex!==this.mi||ticket.sourcePhaseIndex!==0||ticket.sourceMode!==this.opts.mode)throw Error('variant ticket mismatch');
   this.wait+=Math.max(0,Number.isFinite(dt)?dt:0);
   if(neutral(c)||this.wait>=.75){if(!this.adapter.acknowledge(ticket.id))throw Error('variant ticket already settled');this.handed=true;return{opts:{...this.opts},currencyDelta:0,reason:'optional approach completed'};}
  }
  return null;
 }
 pause(){this.adapter.pause(true);this.awaitNeutral=true;}
 resume(){this.adapter.pause(false);this.awaitNeutral=true;}
 retry(){this.adapter.retry('Optional approach checkpoint');this.awaitNeutral=true;}
 setReducedMotion(v){this.adapter.setReducedMotion(v);}
}
export {SOURCE};
