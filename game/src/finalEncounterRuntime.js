/** Local optional post-source-boss interaction. Existing source completion remains sole authority.
 * M07 = actual ring pivots; M17 = authored 3D route-marker interaction, NOT physical traversal. */
import * as T from 'three';
import {attachEncounter,MAPPING} from './prototypes/encounter/final/scene_adapter.mjs';
import {SOURCE,ROUTE} from './prototypes/encounter/final/encounter_state.mjs';
import anchors from './prototypes/encounter/final/anchor_map.json' with {type:'json'};
const names={M07:6,M17:16};
export function encounterMission(mi){return Object.keys(names).find(k=>names[k]===mi)??null;}
export function recordFinalSourcePhase(receipts,mi,pi){
 const mission=encounterMission(mi);if(!mission||!Array.isArray(receipts)||pi!==receipts.length||pi>=SOURCE[mission].required.length)return receipts;
 return [...receipts,SOURCE[mission].required[pi]];
}
export function canStartFinalEncounter(search,mi,pi,assets,receipts){
 const mission=encounterMission(mi);return !!mission&&pi===SOURCE[mission].required.length-1&&new URLSearchParams(search).get(MAPPING[mission].flag)==='1'&&!!assets?.[mission]&&Array.isArray(receipts)&&receipts.length===SOURCE[mission].required.length&&receipts.every((v,i)=>v===SOURCE[mission].required[i]);
}
export async function loadFinalEncounterAssets(mission,{fetchAsset,loader,subtle=globalThis.crypto?.subtle}){
 if(!MAPPING[mission]||!subtle)throw Error('Encounter asset gate missing');
 const map=MAPPING[mission],result={};
 await Promise.all([map.visual,map.collision].map(async name=>{
  const pin=anchors.files['vale_prototype/'+name],raw=await fetchAsset(name),bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  if(!pin||bytes.byteLength!==pin.bytes)throw Error('Encounter asset size '+name);
  const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==pin.sha256)throw Error('Encounter asset SHA '+name);
  const parsed=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  if(!parsed?.scene)throw Error('Encounter scene missing '+name);result[name]=parsed.scene;
 }));
 return result;
}
export class FinalSourceSettlement{
 constructor(token,missionIdx){this.token=token;this.missionIdx=missionIdx;this.settled=false;}
 claim(token,mi,settle){
  if(this.settled||this.token!==token||this.missionIdx!==mi)return false;
  this.settled=true;settle();return true;
 }
 presentAfterCleanup(token,mi,cleanup,present,onError=()=>{}){
  return this.claim(token,mi,()=>{try{cleanup();}catch(err){try{onError(err);}catch{}}finally{present();}});
 }
}
export function makeFinalEncounterView(mission){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.1,250);
 const color=mission==='M07'?0x172832:0x31313c;scene.background=new T.Color(color);scene.fog=new T.FogExp2(color,.009);
 scene.add(new T.HemisphereLight(0xd4e1e6,0x493b36,2.0));
 const k=new T.DirectionalLight(0xf9dbad,2.6),f=new T.DirectionalLight(0x92accf,1.1);k.position.set(15,32,20);f.position.set(-28,5,-20);scene.add(k,f);
 let disposed=false;
 return {scene,camera,pose(state,aspect,reduced=false){
  if(disposed)return;
  if(mission==='M07'){camera.position.set(12,8,15);camera.lookAt(0,4.82,-9);}
  else if(reduced||state.stage==='stabilize'){camera.position.set(24,31,32);camera.lookAt(0,2,-5);}
  else{const z=anchors.anchors.M17.routeCollision[state.route]?.position[2]??18;camera.position.set(20,11,z+19);camera.lookAt(4.25,2,z-4);}
  camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();
 },dispose(){if(disposed)return;disposed=true;scene.clear();}};
}
export async function mountFinalEncounter({mission,search,receipts,runId,view,assets,signal,onError}){
 let inputLease=false,cameraLease=false;
 const controller=await attachEncounter({mission,search,phase:MAPPING[mission]?.phase,sourceCompleted:receipts,runId,scene:view.scene,loadScene:async name=>assets[name],anchors,signal,
  acquireInput:()=>{if(inputLease)throw Error('duplicate input ownership');inputLease=true;return ()=>{inputLease=false;};},
  acquireCamera:()=>{if(cameraLease)throw Error('duplicate camera ownership');cameraLease=true;return ()=>{cameraLease=false;};},onError});
 if(!controller.active)return controller;
 return {controller,active:true,leases:()=>({input:inputLease,camera:cameraLease}),detach:()=>controller.detach()};
}
export function finalEncounterInput(input){
 const has=k=>input.pressed?.has(k)??false,x=Number.isFinite(input.moveX)?input.moveX:0,y=Number.isFinite(input.moveY)?input.moveY:0;
 return {rotate:Math.abs(x)>.35?Math.sign(x):0,moveY:Math.abs(y)>.2,confirm:has('confirm')||has('melee'),assist:has('lock'),jump:has('jump'),skip:has('dash'),pause:has('pause'),held:!!(input.firing||input.aim||input.heavyHeld||input.padHeavy)};
}
function neutral(c){return !c.rotate&&!c.moveY&&!c.confirm&&!c.assist&&!c.jump&&!c.skip&&!c.pause&&!c.held;}
export class FinalEncounterInteraction{
 constructor(controller){this.controller=controller;this.awaitNeutral=true;this.rotateClock=0;this.prevRotate=0;this.msFraction=0;this.departure=false;}
 pause(){this.controller.pause();this.awaitNeutral=true;this.rotateClock=0;this.prevRotate=0;}
 resume(){this.controller.resume();this.awaitNeutral=true;this.rotateClock=0;this.prevRotate=0;}
 retry(){this.resume();this.controller.reset();this.departure=false;}
 tick(dt,c){
  const q=this.controller;if(!q.active)return {settle:true,reason:'optional scene fallback'};
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  if(this.departure){return neutral(c)?{settle:true,reason:'optional action complete'}:null;}
  if(c.skip){this.departure=true;return null;}
  const s=q.status().snapshot,mission=s.mission;
  if(mission==='M07'){
   if(s.stage==='align'){
    if(c.assist)q.input({type:'AUTO_ALIGN'});
    if(c.jump)q.input({type:'SELECT_RING',index:(s.puzzle.selected+1)%3});
    this.rotateClock=Math.max(0,this.rotateClock-dt);
    if(c.rotate&&(c.rotate!==this.prevRotate||this.rotateClock<=0)){q.input({type:'ROTATE_RING',direction:c.rotate});this.rotateClock=.20;}
    this.prevRotate=c.rotate;
    if(c.confirm)q.input({type:'CONFIRM_RING'});
   }else if(s.stage==='gate-open'&&c.confirm)q.input({type:'EXIT_CHAMBER'});
  }else if(s.stage==='stabilize'){
   const index=s.core.findIndex(x=>!x);
   if(c.assist)q.input({type:'AUTO_STABILIZE'});else if(c.confirm)q.input({type:'STABILIZE_CORE',index});
  }else if(s.stage==='escape'){
   if(c.assist)q.input({type:'SAFE_REROUTE'});
   if(c.jump)q.input({type:'RESCUE'});
   if(c.confirm)q.input({type:s.route===ROUTE.length-1?'EXTRACT':'NEXT_LEDGE'});
  }
  this.msFraction+=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0))*1000;
  const ms=Math.floor(this.msFraction+1e-8);this.msFraction-=ms;if(ms>0)q.tick(ms);
  if(!q.active)return {settle:true,reason:'optional scene fallback'};
  if(q.status().snapshot.stage==='complete')this.departure=true;
  return null;
 }
}
export {SOURCE,ROUTE,anchors};
