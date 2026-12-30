// Bible p88, native Choir vault: guide the original generic worker across the
// supported upper catwalk, then descend the accessible west ramp and confirm.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {MISSIONS} from './story.js';
import {bindFactionActor,makeFactionWalker} from './prototypes/shelter/native/faction-motion.mjs';
import {HUMAN_PROFILES} from './prototypes/shelter/native/human-motion-faction.mjs';
export const FLAG='m14WorkerRescue';
export const PIN=Object.freeze({name:'Basin_Civilian_Preview.glb',sha:'3c48be73537958eebd46647ab43a8e3b45b6599e97f368242ce7d9bb2e518efc'});
export const START=Object.freeze([-.8,4.17,-4]),SAFE=Object.freeze([-.8,4.17,-14]),EXIT=Object.freeze([-12.5,.15,-16.7]);
const V=a=>new T.Vector3(...a),gates=new WeakSet(),issued=new WeakMap(),safe=f=>{try{f()}catch{}},validHero=h=>h?.grounded&&!h.flight&&!(h.takeoff>0)&&!(h.deadT>=0)&&h.pos?.toArray().every(Number.isFinite);
export function workerRequested(search){const q=new URLSearchParams(search);return q.get(FLAG)==='1'&&q.get('chapterWorlds')!=='0';}
export function workerGate(search,mi,pi,phase,token,group,qa,finished,w){
 if(!workerRequested(search)||mi!==13||pi!==0||phase!==MISSIONS[13].phases[0]||!Number.isSafeInteger(token)||token<0||group!==0||finished||w?.chapterId!=='M14.choirVaultGallery')return null;
 const g=Object.freeze({phase,token,qa:!!qa});gates.add(g);return g;
}
const resources=root=>{const out=new Set();root?.traverse(o=>{if(o.geometry)out.add(o.geometry);if(o.skeleton)out.add(o.skeleton);for(const m of [o.material].flat())if(m){out.add(m);for(const t of Object.values(m))if(t?.isTexture)out.add(t);}});return out;};
export async function loadWorker({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 let g;try{if(signal.aborted||!subtle)throw Error('worker cancelled');const raw=await fetchAsset(PIN.name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);const sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==PIN.sha||signal.aborted)throw Error('worker SHA/abort');g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(signal.aborted)throw Error('worker late decode');let closed=false;return{g,dispose(){if(closed)return;closed=true;for(const r of resources(g.scene))safe(()=>r.dispose?.());}};}catch(e){if(g)for(const r of resources(g.scene))safe(()=>r.dispose?.());throw e;}
}
export function catwalk(w){
 const top=START[1],ray=new T.Raycaster(),down=V([0,-1,0]);w.group.updateMatrixWorld(true);const staticRoots=[...w.group.children];
 const floor=(x,z,verify=false)=>{if(x< -1.5||x>1.2||z< -15.5||z> -3||Math.abs(w.groundHeight(x,z,top)-top)>.002)return null;if(!verify)return{name:'M14_Upper_Catwalk',top};ray.set(V([x,top+.10,z]),down);ray.far=.20;const h=ray.intersectObjects(staticRoots,true)[0];return h&&Math.abs(h.point.y-top)<.025?{name:'M14_Upper_Catwalk',top}:null;};
 return {level:top,floor,clear(p,verify=false){const q=p.clone();w.resolveXZ(q,.45,p.y);return q.distanceTo(p)<.005&&[[-.32,-.32],[.32,.32],[-.32,.32],[.32,-.32],[0,0]].every(([x,z])=>floor(p.x+x,p.z+z,verify));}};
}
export function mountWorker(g,w,bundle){
 if(!gates.has(g)||w?.chapterId!=='M14.choirVaultGallery'||w.m14WorkerRescue||!bundle?.g?.scene||!w.group?.parent)throw Error('worker source unavailable');
 const root=clone(bundle.g.scene),borrowed=resources(bundle.g.scene),owned=new Set([...resources(root)].filter(r=>!borrowed.has(r))),prior=w.dispose;
 const terrain=catwalk(w),a=V(START),b=V(SAFE),n=Math.ceil(a.distanceTo(b)/.32),plan={centers:Array.from({length:n+1},(_,i)=>a.clone().lerp(b,i/n)),yaw:Array(n+1).fill(0)};
 let actor,walker,closed=false,paused=false,neutral=true,command=null,state='locate',terminal=null,line=null,mark;
 const close=()=>{if(closed)return;closed=true;safe(()=>walker?.dispose());safe(()=>actor?.mixer.stopAllAction());safe(()=>root.removeFromParent());safe(()=>mark?.removeFromParent());for(const r of owned)safe(()=>r.dispose?.());if(w.m14WorkerRescue===api){delete w.m14WorkerRescue;w.dispose=prior;}};
 const point=()=>state==='locate'?START:state==='guide'?[0,START[1],Math.max(SAFE[2]-1.05,walker.pose.position[2]-1.05)]:EXIT;
 const near=(h,p,r=1.25)=>validHero(h)&&h.pos.distanceTo(V(p))<=r;
 const api={token:g.token,close,capture(i,touch=false){const edge=!!(i?.pressed?.has('lock')||i?.pressed?.has('confirm')),released=!touch&&!i?.padPrev?.[11]&&!i?.keys?.has('KeyQ')&&!i?.keys?.has('Enter')&&!i?.keys?.has('Tab')&&!i?.keys?.has('KeyF2')&&!i?.firing&&!i?.aim&&!i?.heavyHeld&&!i?.padHeavy&&Math.hypot(i?.moveX??0,i?.moveY??0)<.08&&!edge;i?.pressed?.delete('lock');i?.pressed?.delete('confirm');command={edge,released};},
 pause(){paused=true;neutral=true;command=null;walker.pause(true);},resume(){paused=false;neutral=true;command=null;walker.pause(false);},
 status(h){return {state,point:[...point()],worker:[...walker.pose.position],workerGrounded:walker.pose.grounded,near:near(h,point()),neutral,paused,line};},
 tick(h,token,dt){if(closed||terminal||paused||token!==g.token)return null;const c=command;command=null;if(!c)return null;if(neutral){if(c.released)neutral=false;return null;}
 if(state==='locate'&&c.edge&&near(h,START)&&terrain.clear(h.pos)){state='guide';neutral=true;line='I was told to turn the recording off years ago. I turned the indicator off. Lead me to the safe landing.';return null;}
 if(state==='guide'){const p=walker.pose.position,lead=validHero(h)&&Math.abs(h.pos.y-p[1])<.05&&h.pos.z<p[2]-.35&&h.pos.distanceTo(V(p))<2.25&&terrain.clear(h.pos);walker.advance(dt,lead);if(walker.fault)throw Error(walker.fault);if(walker.pose.done){state='exit';neutral=true;line='Worker safe. Take the west ramp down to the relay access.';mark.material.color.setHex(0x80b59e);}return null;}
 if(state==='exit'&&c.edge&&near(h,EXIT)){state='confirmPending';line='Relay access clear. Lira can record the Choir.';return null;}
 if(state==='confirmPending'){if(!near(h,EXIT)){state='exit';neutral=true;return null;}if(c.released){state='completed';terminal=Object.freeze({phase:g.phase,token,qa:g.qa});issued.set(terminal,api);return terminal;}}return null;},
 claim(r,p,t,qa){if(closed||!r||r!==terminal||issued.get(r)!==api||p!==g.phase||t!==g.token||!!qa!==g.qa||!walker.pose.done)return false;issued.delete(r);return true;}
 };
 try{for(let i=0;i<=Math.ceil(a.distanceTo(b)/.25);i++)if(!terrain.clear(a.clone().lerp(b,i/Math.ceil(a.distanceTo(b)/.25)),true))throw Error('worker catwalk support failed');actor=bindFactionActor({scene:root,animations:bundle.g.animations},HUMAN_PROFILES['Basin-59-native-v001']);walker=makeFactionWalker(actor,terrain,plan,{sampleHz:30});w.group.add(root);root.name='M14_Original_Worker_Variant';const geo=new T.TorusGeometry(.65,.04,6,28),mat=new T.MeshBasicMaterial({color:0xe2b875});owned.add(geo);owned.add(mat);mark=new T.Mesh(geo,mat);mark.rotation.x=-Math.PI/2;mark.position.copy(V(SAFE));mark.position.y+=.04;w.group.add(mark);w.m14WorkerRescue=api;w.dispose=function(){try{close();}finally{prior.call(w);}};return api;}catch(e){close();throw e;}
}
