import * as T from 'three';
import {attachShelterDam,MAP} from './prototypes/shelter/runtime/scene_adapter.mjs';
import {BINDINGS} from './prototypes/shelter/runtime/asset_bindings.mjs';
import {PHASES} from './prototypes/shelter/runtime/shelter_dam.mjs';
export const SOURCE=Object.freeze({M06:{mi:5,prior:'Clear the terrace guards',type:'rescue',target:'Reach each survivor shelter'},M12:{mi:11,prior:'Clear the rebuilt terrace',type:'boss',target:'THE HOLLOW WARDEN'}});
export const missionFor=mi=>Object.keys(SOURCE).find(m=>SOURCE[m].mi===mi)??null;
export function shelterReceipt(mi,pi,ph,token){const m=missionFor(mi);if(!m||pi!==0||!Number.isInteger(token)||ph?.type!=='wave'||ph.text!==SOURCE[m].prior)return null;return Object.freeze({phase:MAP[m].completed,runToken:token});}
export function shelterGate(search,mi,pi,phase,token,receipt,finished){const m=missionFor(mi);if(!m||finished||pi!==1||!Number.isInteger(token)||receipt?.runToken!==token||receipt.phase!==MAP[m].completed||phase?.type!==SOURCE[m].type||(phase.type==='boss'?phase.name:phase.text)!==SOURCE[m].target||new URLSearchParams(search).get(MAP[m].flag)!=='1')return null;return {mission:m,search,phase:MAP[m].fallback,receipt,runToken:token};}
const safe=f=>{try{f();}catch{}};
function dispose(root){const set=new Set();safe(()=>root.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){set.add(m);for(const x of Object.values(m))if(x?.isTexture)set.add(x);}}));for(const x of set)safe(()=>x.dispose?.());safe(()=>root.clear());}
export function makeShelterView(mission,environment=null){const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.1,300);scene.background=new T.Color(mission==='M06'?0x403b37:0x354e59);scene.fog=new T.FogExp2(scene.background,.007);if(environment){scene.environment=environment;scene.environmentIntensity=0.35;}scene.add(new T.HemisphereLight(0xd4dae0,0x54413b,1.9));const k=new T.DirectionalLight(0xf3d1ad,2.4);k.position.set(18,30,8);scene.add(k);const r=new T.DirectionalLight(0x8ecae6,0.95);r.position.set(-16,14,-18);scene.add(r);return{scene,camera,pose(root,aspect,reduced){const p=root?.getObjectByName('Checked_Location_Marker')?.position??new T.Vector3(0,1,0);camera.position.set(p.x+13,p.y+18,p.z+14);camera.lookAt(p.x,p.y,p.z);camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();},dispose(){scene.environment=null;scene.clear();}};}
async function pinned(name,{fetchAsset,loader,signal,subtle}){if(signal.aborted||!BINDINGS.file_hashes[name]||!subtle)throw Error('shelter asset unavailable');const raw=await fetchAsset(name,signal);const b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);const sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==BINDINGS.file_hashes[name]||signal.aborted)throw Error('shelter asset hash/abort');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene||signal.aborted){if(g?.scene)dispose(g.scene);throw Error('shelter scene missing/aborted');}return g.scene;}
export async function mountShelter({gate,view,fetchAsset,loader,signal,timeoutMs=8000,subtle=globalThis.crypto?.subtle,onError}){
 if(!gate)return{active:false,reason:'source gate'};let controller,closed=false,il=false,cl=false;const owned=new Set();
 const detach=()=>{if(closed)return;closed=true;safe(()=>controller?.detach());for(const root of owned)dispose(root);owned.clear();};
 controller=await attachShelterDam({...gate,scene:view.scene,signal,timeoutMs,onError,loadScene:async(name,inner)=>{const root=await pinned(name,{fetchAsset,loader,signal:inner,subtle});if(closed||signal?.aborted||inner.aborted){dispose(root);throw Error('late shelter decode');}owned.add(root);return root;},acquireInput:()=>{if(il)throw Error('input busy');il=true;return()=>il=false;},acquireCamera:()=>{if(cl)throw Error('camera busy');cl=true;return()=>cl=false;}});
 if(!controller.active||signal?.aborted){detach();return{active:false,reason:controller.reason||'cancelled'};}return{active:true,controller,detach,leases:()=>({input:il,camera:cl})};
}
const graphs={M06:{},M12:{}};const edge=(g,a,b)=>{(g[a]??=[]).push(b);(g[b]??=[]).push(a);};for(let i=0;i<5;i++)edge(graphs.M06,'walk'+i,'walk'+(i+1));for(let i=0;i<3;i++){edge(graphs.M06,BINDINGS.m06.shelters[i].junction,'spur'+i);edge(graphs.M06,'spur'+i,'refuge'+i);}for(let i=0;i<2;i++){edge(graphs.M12,'deck'+i,'bridge'+i);edge(graphs.M12,'bridge'+i,'deck'+(i+1));}
function nextToward(g,from,to){if(from===to)return null;const q=[[from]],seen=new Set([from]);while(q.length){const p=q.shift();for(const n of g[p.at(-1)]??[]){if(seen.has(n))continue;const path=[...p,n];if(n===to)return path[1];seen.add(n);q.push(path);}}return null;}
export function routePrompt(mission,s){
 const p=s.run.checkpoint.payload,g=graphs[mission],pos=p.location,neighbors=g[pos]??[];let goal,action=null,label='';
 if(s.run.status==='complete')return{neighbors,pos,goal:null,action:null,label:'Original source objective follows'};
 if(mission==='M06'){
 const i=p.activeEscort??p.shelters.findIndex(x=>x.outcome==='pending'),all=i<0,at=all?'walk5':p.activeEscort!==null?BINDINGS.m06.shelters[i].junction:'refuge'+i;
 goal=at;if(pos===at){if(all){action=s.phase===PHASES.M06.outro?{type:'FAREWELL',action:'leave_with_record'}:{type:'COMPLETE_OBJECTIVE'};label='Review shelter record';}else if(p.activeEscort!==null){action={type:'SHELTER',index:i,action:'arrive_safe'};label='Confirm survey return marker';}else{const sh=p.shelters[i];action={type:'SHELTER',index:i,action:!sh.discovered?'discover':!sh.evidence?'record_evidence':'assist',mode:sh.crew.needs};label=!sh.discovered?'Locate shelter marker':!sh.evidence?'Read shelter evidence':'Plan '+sh.crew.needs+' return';}}
 }else{
 const i=p.channels.findIndex(v=>!v),all=i<0;goal=all?'deck1':'deck'+i;if(pos===goal){if(all){action=s.phase===PHASES.M12.outro?{type:'FAREWELL',action:p.farewell==='pending'?'observe_glider':'depart'}:{type:'COMPLETE_OBJECTIVE'};label='Review return marker before Warden';}else{action={type:'RESTORE_CHANNEL',index:i};label='Restore channel '+(i+1);}}
 }
 return{neighbors,goal,next:nextToward(g,pos,goal),action,label:label||'Move survey marker toward '+goal,pos};
}
const neutral=c=>!c.rotate&&!c.moveY&&!c.confirm&&!c.assist&&!c.jump&&!c.skip&&!c.pause&&!c.held;
export class ShelterInteraction{
 constructor(mission,controller,token,sourcePhase){Object.assign(this,{mission,controller,token,sourcePhase,awaitNeutral:true,handed:false,selected:null,wait:0});}
 get prompt(){const p=routePrompt(this.mission,this.controller.status());return {...p,selected:p.neighbors.includes(this.selected)?this.selected:p.next??p.neighbors[0]};}
 pause(){this.controller.pause();this.awaitNeutral=true;}
 resume(){this.controller.resume();this.awaitNeutral=true;}
 // Retry retains verified local checkpoint; never restarts source or claims reward.
 retry(){this.resume();this.selected=null;}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;const finish=reason=>{this.handed=true;return{phase:this.sourcePhase,currencyDelta:0,reason};};if(!this.controller.active)return finish('optional survey fallback');if(c.skip)return finish('optional survey bypass');if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}const s=this.controller.status();if(s.run.status==='complete'){this.wait+=Math.max(0,dt);return neutral(c)||this.wait>=.75?finish('optional survey complete'):null;}const p=this.prompt;if(c.assist&&p.neighbors.length)this.selected=p.neighbors[(p.neighbors.indexOf(p.selected)+1)%p.neighbors.length];else if(c.jump&&p.selected){this.controller.input({type:'MOVE',target:p.selected});this.selected=null;}else if(c.confirm&&p.action){this.controller.input(p.action);this.selected=null;}return null;}
}
