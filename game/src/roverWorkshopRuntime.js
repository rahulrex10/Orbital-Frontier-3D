import * as T from 'three';
import {MISSIONS} from './story.js';
import {BASE,SOURCES,canStart,loadAssets,createController,makeView} from './prototypes/rover-workshop/adapter.mjs';
const homecomingReceipts=new WeakSet();
export function homecomingReceipt(mi,pi,ph,token){if(mi!==14||pi!==0||ph?.type!=='crossing'||ph.mode!=='escort'||ph.label!=='HOMECOMING ESCORT'||!Number.isInteger(token))return null;const receipt=Object.freeze({phase:'M15.C01',token});if(ph===MISSIONS[14].phases[0])homecomingReceipts.add(receipt);return receipt;}
export const issuedHomecomingReceipt=(receipt,token)=>homecomingReceipts.has(receipt)&&receipt.token===token&&receipt.phase==='M15.C01';
export function workshopGate(search,mi,pi,ph,token,prior,finished){const m=mi===9?'M10':mi===14?'M15':null;if(!m||finished||!Number.isInteger(token)||new URLSearchParams(search).get('roverWorkshopLab')!=='1')return null;
 if(m==='M10'&&(pi!==0||ph?.type!=='crossing'||ph.mode!=='escort'||ph.label!=='EVACUATION CORRIDOR')||m==='M15'&&(pi!==1||ph?.type!=='rescue'||ph.text!=='Guide each shelter home'||prior?.token!==token||prior.phase!=='M15.C01'))return null;
 const receipt={hostAccepted:true,base:BASE,runToken:'stock-'+token,phaseId:SOURCES[m].phaseId,completedSourcePhases:[...SOURCES[m].prior]};
 return {mission:m,mi,pi,type:ph.type,mode:ph.mode??null,query:search,receipt,runToken:receipt.runToken};
}
const safe=f=>{try{f();}catch{}};
export async function mountWorkshop({gate,fetchAsset,loader,signal,opts,choices,timeoutMs=10000}){
 if(!gate)return{active:false,reason:'source gate'};const abort=new AbortController();let timer,aborted,assets,view,controller,closed=false;
 const detach=()=>{if(closed)return;closed=true;abort.abort();safe(()=>controller?.close());safe(()=>view?.dispose());safe(()=>assets?.dispose());};
 try{
  const pending=loadAssets({mission:gate.mission,fetchAsset,loader,signal:abort.signal,timeoutMs:Math.min(3500,timeoutMs)}).then(a=>{if(closed||abort.signal.aborted){a.dispose();throw Error('expired workshop bundle');}return a;});
  assets=await Promise.race([pending,new Promise((_,reject)=>{aborted=()=>{abort.abort();reject(Error('workshop cancelled'));};signal?.addEventListener('abort',aborted,{once:true});if(signal?.aborted)aborted();timer=setTimeout(()=>{abort.abort();reject(Error('workshop deadline'));},timeoutMs);})]);
  if(!canStart(gate.query,gate.mi,gate.pi,gate.type,gate.mode,assets,gate.receipt)||abort.signal.aborted)throw Error('real source gate closed');
  controller=createController({...gate,assets,opts,choices});view=makeView(assets,T);return{active:true,controller,view,assets,detach};
 }catch(e){detach();return{active:false,reason:e.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',aborted);}
}
const steps10=[['Mark driver seat','boardDriver','RoverBoard_Left'],['Mark loading ramp open','setRamp',true],['Mark passenger A1 seat','loadPassenger','a1'],['Mark passenger A2 seat','loadPassenger','a2'],['Mark loading ramp closed','setRamp',false],['Mark Bravo route blocked','setObstruction','bravo',true],['Plan alternate waiting zone','rerouteWaiting','bravo','alpha'],['Mark loading ramp open','setRamp',true],['Mark passenger B1 seat','loadPassenger','b1'],['Mark passenger B2 seat','loadPassenger','b2'],['Note C1 deferred','deferOptional','c1'],['Mark ramp closed','setRamp',false],['Finish loading plan','completeLoading'],['Mark transfer ramp open','setRamp',true],['Record planned A1 transfer','transferPassenger','a1'],['Record planned A2 transfer','transferPassenger','a2'],['Record planned B1 transfer','transferPassenger','b1'],['Record planned B2 transfer','transferPassenger','b2'],['Mark transfer ramp closed','setRamp',false],['Review transfer plan','completeTransfer'],['Return to original flight escort','requestEscort']];
const steps15=[['Inspect repair plate','moveWorkshop','repair_plate'],['Inspect rover miniature','inspectRover'],['Record repair plan','repairRover'],['Return to workshop','moveWorkshop','workshop'],['View model bench','moveWorkshop','bench'],['Preview cosmetic only','previewCosmetic','FinKit'],['Return to baseline','previewCosmetic','baseline'],['Return to workshop','moveWorkshop','workshop'],['Return to original rescue','completeWorkshop']];
const neutral=c=>!c.rotate&&!c.moveY&&!c.confirm&&!c.assist&&!c.jump&&!c.skip&&!c.pause&&!c.held;
export class WorkshopInteraction {
 constructor({mounted,gate,phase,opts,token}){Object.assign(this,{mounted,gate,phase,opts,token,index:0,handed:false,wait:0,steps:gate.mission==='M10'?steps10.flatMap(step=>step[1]==='deferOptional'&&mounted.controller.snapshot().data.passengers.find(p=>p.id==='c2')?.status==='waiting'?[step,['Note C2 deferred','deferOptional','c2']]:[step]):steps15});}
 get label(){return this.steps[this.index]?.[0]??'Original source objective follows';}
 pause(){this.mounted.controller.pause();}
 resume(){this.mounted.controller.resume();}
 retry(){this.resume();}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;const finish=reason=>{this.handed=true;return{phase:this.phase,opts:this.opts,currencyDelta:0,reason};};if(c.skip)return finish('optional miniature bypass');const a=this.mounted.controller,s=a.snapshot();let h=null;
 if(s.closed)return finish('optional miniature fallback');if(s.done){this.wait+=Math.max(0,dt);if(neutral(c)||this.wait>=.75)h=a.tick(dt,{},this.gate.runToken);}
 else if(c.confirm&&s.neutral){const step=this.steps[this.index];if(step){a.tick(dt,{action:step[1],args:step.slice(2)},this.gate.runToken);if(a.snapshot().last?.ok)this.index++;}}
 else if(neutral(c))h=a.tick(dt,{},this.gate.runToken);
 if(h){if(!a.acknowledge(h.id)||h.currencyDelta!==0||h.completeSourcePhase)return finish('optional miniature fallback');return finish('optional miniature complete');}
 return null;}
}
export {SOURCES};
