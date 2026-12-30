/** Optional post-source-victory finale. All three real source receipts and existing durable
 * missionComplete transaction are prerequisites. No source state, reward or save writes. */
import * as T from 'three';
import {attachFinale,GATE,ASSETS} from './prototypes/encounter/wayfinder/finale_adapter.mjs';
import {SOURCE,CHANNELS,CHOICES} from './prototypes/encounter/wayfinder/story_state.mjs';
import anchors from './prototypes/encounter/wayfinder/story_asset_anchors.json' with {type:'json'};
export const M18_SOURCE=Object.freeze(SOURCE.M18.phases.slice());
const nativeM18Receipts=new WeakSet();
const issueM18Receipt=(token,id)=>{const receipt=Object.freeze({token,id});nativeM18Receipts.add(receipt);return receipt;};
export function recordM18Receipt(receipts,mi,pi,ph,token){
 if(mi!==17||!Number.isInteger(token)||pi!==receipts.length||pi<0||pi>2||receipts.some((r,i)=>r.token!==token||r.id!==M18_SOURCE[i]))return receipts;
 if(pi===0&&(ph?.type!=='wave'||ph.text!=='Clear the gate-wardens from the rebuilt terrace')||pi===1&&(ph?.type!=='reach'||ph.marker!=='The Hollow Gate')||pi===2&&(ph?.type!=='boss'||ph.name!=='THE HOLLOW WARDEN'))return receipts;
 return [...receipts,issueM18Receipt(token,M18_SOURCE[pi])];
}
// Rotate only the actual completed source prefix at a native current-phase retry.
export function carryM18ReceiptsOnRetry(receipts,mi,pi,phase,oldToken,newToken){
 if(mi!==17||(pi!==1&&pi!==2)||!Number.isInteger(oldToken)||newToken!==oldToken+1||!Array.isArray(receipts)||receipts.length!==pi||!receipts.every((r,i)=>nativeM18Receipts.has(r)&&r.token===oldToken&&r.id===M18_SOURCE[i]))return receipts;
 if(pi===1&&(phase?.type!=='reach'||phase.marker!=='The Hollow Gate')||pi===2&&(phase?.type!=='boss'||phase.name!=='THE HOLLOW WARDEN'||phase.text!=='Destroy the Hollow Warden — the last guard of the choice'))return receipts;
 return receipts.map(r=>issueM18Receipt(newToken,r.id));
}
export function canStartPostFinale(search,mi,pi,token,receipts){return new URLSearchParams(search).get('m18Finale')==='1'&&mi===17&&pi===2&&Number.isInteger(token)&&receipts.length===3&&receipts.every((r,i)=>r.token===token&&r.id===M18_SOURCE[i]);}
// A distinct alternate C03 route: two genuine live source receipts, never a boss-victory receipt.
export function canStartNonlethalFinale(search,mi,pi,token,receipts,phase){const q=new URLSearchParams(search);return q.get('m18Finale')==='1'&&q.get('m18FinaleWalk')==='1'&&q.get('m18Nonlethal')==='1'&&mi===17&&pi===2&&Number.isInteger(token)&&Array.isArray(receipts)&&receipts.length===2&&receipts.every((r,i)=>r.token===token&&r.id===M18_SOURCE[i])&&phase?.type==='boss'&&phase.name==='THE HOLLOW WARDEN'&&phase.text==='Destroy the Hollow Warden — the last guard of the choice';}
export function choiceFlags(choices){return Object.entries(CHOICES).map(([k,allowed])=>allowed.includes(choices?.[k])?choices[k]:null).filter(Boolean);}
const safe=f=>{try{f();}catch{}};
function disposeTemplate(g){const set=new Set();safe(()=>g.scene.traverse(o=>{if(o.geometry)set.add(o.geometry);if(o.skeleton)set.add(o.skeleton);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){set.add(m);for(const x of Object.values(m))if(x?.isTexture)set.add(x);}}));for(const x of set)safe(()=>x.dispose?.());safe(()=>g.scene.clear());}
export function makePostFinaleView(){const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,220);scene.background=new T.Color(0x293642);scene.fog=new T.FogExp2(0x293642,.008);scene.add(new T.HemisphereLight(0xd3e3ea,0x4b3d4d,2.2));const k=new T.DirectionalLight(0xf6d0a0,2.6),f=new T.DirectionalLight(0x8ab6df,1.1);k.position.set(10,22,18);f.position.set(-16,5,-15);scene.add(k,f);let closed=false;return{scene,camera,pose(s,aspect,reduced){if(closed)return;if(!reduced&&['epilogue','departure','complete'].includes(s.stage)){camera.position.set(8,6,16);camera.lookAt(.6,1.5,9);}else{camera.position.set(15,11,15);camera.lookAt(0,2,-7);}camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();},dispose(){if(closed)return;closed=true;scene.clear();}};}
async function loadPinned(name,{fetchAsset,loader,signal,subtle}){const pin=Object.entries(anchors.files).find(([k])=>k.endsWith('/'+name))?.[1];if(!pin||!subtle||signal.aborted)throw Error('Finale missing pin/aborted');const raw=await fetchAsset(name,signal);const b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(b.length!==pin.bytes)throw Error('Finale size '+name);const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==pin.sha256||signal.aborted)throw Error('Finale hash/abort '+name);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene||signal.aborted){if(g?.scene)disposeTemplate(g);throw Error('Finale cancelled or scene missing');}return g;}
export async function mountPostFinale({search,mi,pi,token,receipts,sourceResultCommitted,nonlethal=false,phase,choices,view,fetchAsset,loader,signal,timeoutMs=8000,onError,subtle=globalThis.crypto?.subtle}){
 if(nonlethal?(sourceResultCommitted!==false||!canStartNonlethalFinale(search,mi,pi,token,receipts,phase)):(!sourceResultCommitted||!canStartPostFinale(search,mi,pi,token,receipts)))return {active:false,reason:'source result gate'};
 let closed=false,inputLease=false,cameraLease=false,controller;const templates=new Set();
 const detach=()=>{if(closed)return;closed=true;safe(()=>controller?.detach());for(const g of templates)disposeTemplate(g);templates.clear();};
 controller=await attachFinale({search,phase:GATE.phase,sourceCompleted:GATE.sourceRequired,runId:(nonlethal?'nonlethal-':'post-boss-')+token,nonlethal,choiceFlags:choiceFlags(choices),scene:view.scene,anchors,signal,timeoutMs,
 loadAsset:async(name,inner)=>{const g=await loadPinned(name,{fetchAsset,loader,signal:inner,subtle});if(closed||signal?.aborted||inner.aborted){disposeTemplate(g);throw Error('Finale late decode');}templates.add(g);return g;},
 acquireInput:()=>{if(inputLease)throw Error('input lease');inputLease=true;return()=>{inputLease=false;};},
 acquireCamera:()=>{if(cameraLease)throw Error('camera lease');cameraLease=true;return()=>{cameraLease=false;};},onError});
 if(!controller.active||signal?.aborted){detach();return {active:false,reason:controller.reason||'cancelled'};}
 return {active:true,controller,detach,leases:()=>({input:inputLease,camera:cameraLease})};
}
const neutral=c=>!c.rotate&&!c.moveY&&!c.confirm&&!c.assist&&!c.jump&&!c.skip&&!c.pause&&!c.held;
export class PostFinaleInteraction {
 constructor(controller){this.controller=controller;this.awaitNeutral=true;this.departure=false;this.selected=0;this.clock=0;this.prevRotate=0;this.frac=0;}
 pause(){this.controller.pause();this.awaitNeutral=true;}
 resume(){this.controller.resume();this.awaitNeutral=true;}
 retry(){this.resume();this.controller.reset();this.departure=false;}
 tick(dt,c){const q=this.controller;if(!q.active)return{settle:true};if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}if(this.departure)return neutral(c)?{settle:true}:null;if(c.skip){this.departure=true;return null;}
 const s=q.status().snapshot;const channel=s.channels.locked[this.selected]?s.channels.locked.findIndex(x=>!x):this.selected;if(channel>=0)this.selected=channel;
 if(s.stage==='resonance'){
  if(c.jump){const next=[1,2,3].map(n=>(this.selected+n)%3).find(i=>!s.channels.locked[i]);if(next!==undefined)this.selected=next;}
  if(c.assist)q.input({type:'ASSIST_CHANNEL',index:this.selected});
  this.clock=Math.max(0,this.clock-dt);if(c.rotate&&(c.rotate!==this.prevRotate||!this.clock)){q.input({type:'ADJUST_CHANNEL',index:this.selected,direction:c.rotate});this.clock=.20;}this.prevRotate=c.rotate;
  if(c.confirm)q.input({type:'LOCK_CHANNEL',index:this.selected});
 }else if(s.stage==='release'&&c.confirm)q.input({type:'RELEASE_VOICES'});
 else if(s.stage==='epilogue'&&(c.confirm||c.jump))q.input({type:c.jump?'SKIP_EPILOGUE':'VIEW_GLIDER'});
 else if(s.stage==='departure'&&c.confirm)q.input({type:'FREE_DEPARTURE',heading:'beyond'});
 this.frac+=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0))*1000;const ms=Math.floor(this.frac+1e-8);this.frac-=ms;if(ms>0)q.tick(ms);
 if(!q.active)return{settle:true};if(q.status().snapshot.stage==='complete')this.departure=true;return null;
 }
}
export {ASSETS,CHANNELS};
