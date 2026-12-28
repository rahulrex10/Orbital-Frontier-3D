import {orbitStep,cameraRelative,orbitWanted} from './groundOrbit.js';
import {HUMAN_ASSETS,verifyHumanAsset} from './verrinHumanFamily.js';
/* Local noncombat chart observation before stock M04 P00; original source choices, wave, boss and reward untouched. */
import * as T from 'three';
import {compileCollision,groundBox,resolveM02XZ,verifyCollisionScene} from './m02Canyon.js';
import {M04_ASSET_HASHES} from './m04AssetHashes.js';
export const M04_FLAG='m04Prelude', M04_SOURCE='M04.P00';
const fixed=1/120,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
const stand=Object.freeze([{id:'old-branch-observation',position:[-.95,4.3,2.3],node:'P_LumenPrismPylon_018',label:'Old branch signal'},{id:'standard-branch-observation',position:[.95,4.3,2.3],node:'P_LumenPrismPylon_020.001',label:'Standard chart signal'},{id:'prism-arch-observation',position:[0,4.3,-5.5],node:'P_LumenPrismGateRing_016',label:'Prism gate aperture'}]);
const target=[0,4.3,-9.4],spawn=[0,4.3,14],v=a=>new T.Vector3(...a);
const close=(p,a,r=.82)=>Math.hypot(p.x-a[0],p.z-a[2])<=r&&Math.abs(p.y-a[1])<.32;
export function m04PreludeGate(search,missionIdx,phaseIdx,ph,token,finished=false){
 if(new URLSearchParams(search).get(M04_FLAG)!=='1'||missionIdx!==3||phaseIdx!==0||ph?.type!=='wave'||ph.text!=='Drive off the platform sentries'||finished||!Number.isInteger(token))return null;
 return {mission:'M04',sourcePhase:M04_SOURCE,token,phase:ph,proposed:true,noLegacyRewards:true};
}
function validGate(g){return g?.mission==='M04'&&g.sourcePhase===M04_SOURCE&&g.phase?.type==='wave'&&g.phase.text==='Drive off the platform sentries'&&Number.isInteger(g.token)&&g.noLegacyRewards===true;}
const rawBytes=x=>x instanceof ArrayBuffer?new Uint8Array(x):ArrayBuffer.isView(x)?new Uint8Array(x.buffer,x.byteOffset,x.byteLength):null;
async function verify(n,r,subtle){const a=M04_ASSET_HASHES[n],b=rawBytes(r);if(!a||!b||b.byteLength!==a.bytes||!subtle)throw Error('M04 asset length/hash unavailable '+n);const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sha256)throw Error('M04 hash mismatch '+n);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
const stats=root=>{let triangles=0,primitives=0;root.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;primitives++;}});return {triangles,primitives};};
const bestEffort=f=>{try{f();}catch(_){}};
function disposeTree(root,seen=new Set()){
 if(!root)return;bestEffort(()=>root.removeFromParent());
 // Each owned resource is attempted once. A throwing listener must not block siblings or lease release.
 const one=o=>{if(o&&!seen.has(o)){seen.add(o);bestEffort(()=>o.dispose());}};
 bestEffort(()=>root.traverse(o=>{if(o.isMesh){one(o.geometry);one(o.skeleton);for(const m of [o.material].flat())if(m){for(const t of Object.values(m))if(t?.isTexture)one(t);one(m);}}}));
}
function exactNode(root,name){let found=[];root.traverse(o=>{if(o.name===name||o.userData?.name===name)found.push(o);});if(found.length!==1)throw Error('M04 actual node missing or duplicate '+name);return found[0];}
const ray=new T.Raycaster();
function rayHit(root,from,dir,far){ray.set(from,dir);ray.far=far;return ray.intersectObject(root,true)[0]||null;}
function sampler(visual,geometry){
 const bodyClear=p=>!rayHit(visual,p.clone().add(new T.Vector3(0,.075,0)),new T.Vector3(0,1,0),1.72);
 const floorAt=p=>{const f=groundBox(geometry,p.x,p.z,p.y);if(!f)return null;const hit=rayHit(visual,new T.Vector3(p.x,f.top+.085,p.z),new T.Vector3(0,-1,0),.17);return hit&&Math.abs(hit.point.y-f.top)<.075?f.top:null;};
 const camera=(p,wanted)=>{const d=wanted.clone().sub(p),len=d.length();if(len<.15)return wanted.clone();const obs=rayHit(visual,p,d.clone().normalize(),len);return obs?p.clone().addScaledVector(d.normalize(),Math.max(.18,obs.distance-.16)):wanted.clone();};
 return {bodyClear,floorAt,camera};
}
function compile(manifest,raw,batch,col,actor){
 const src=manifest.scenes.M04_PrismGate,w=compileCollision({spawn_gltf:spawn,upper_path_target_gltf:target,glider_target_gltf:stand[0].position,collision:{proxies:src.collision_proxies.map(p=>({name:p.node,kind:p.type==='static'?'barrier':p.type,gltf_center:p.gltf_center,gltf_size_xyz:p.gltf_size_xyz,rotation_about_y:p.rotation_about_y}))}});
 const names=new Set(w.boxes.map(p=>p.name));col.traverse(o=>{if(typeof o.userData?.name==='string'&&names.has(o.userData.name))o.name=o.userData.name;});
 const colliders=verifyCollisionScene(w,col);
 for(const n of stand.map(x=>x.node).concat('P_LumenLandingPad_065'))exactNode(raw,n);
 const a=stats(raw),b=stats(batch);if(a.triangles!==src.triangles||a.triangles!==b.triangles)throw Error('M04 geometry triangle mismatch');
 raw.updateMatrixWorld(true);batch.updateMatrixWorld(true);const boundsA=new T.Box3().setFromObject(raw,true),boundsB=new T.Box3().setFromObject(batch,true);if(boundsA.min.distanceTo(boundsB.min)>.005||boundsA.max.distanceTo(boundsB.max)>.005)throw Error('M04 batched bounds mismatch');
 const s=sampler(batch,w);let checks=0;
 for(let z=14;z>=-9.4;z-=.16)for(const x of [-.95,0,.95]){
  const p=v([x,4.3,z]);if(s.floorAt(p)===null||!s.bodyClear(p))throw Error('M04 actual walk probe blocked '+p.toArray());checks++;
 }
 for(const a of [...stand.map(x=>x.position),target]){const p=v(a);if(s.floorAt(p)===null||!s.bodyClear(p))throw Error('M04 observation clearance');checks++;}
 let skin=null,clips=[];
 if(actor?.scene){let bones=0;actor.scene.traverse(o=>{if(o.isSkinnedMesh)bones=Math.max(bones,o.skeleton.bones.length);});if(bones===59&&actor.animations?.some(a=>a.name==='Idle')&&actor.animations?.some(a=>a.name==='Walk')){skin=actor.scene;clips=actor.animations;}else disposeTree(actor.scene);}
 disposeTree(raw);disposeTree(col);
 return {visual:batch,geometry:w,sampler:s,actor:skin,clips,stats:{rawPrimitives:a.primitives,batchedPrimitives:b.primitives,triangles:b.triangles,colliders,checks,actualActor:!!skin},dispose(){const seen=new Set();disposeTree(batch,seen);disposeTree(skin,seen);}};
}
async function load({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle,timeoutMs=12000,human=false}){
 const control=new AbortController();let timer,expired=false,owned=[];const abort=()=>{expired=true;control.abort();};
 if(signal?.aborted)throw Error('M04 aborted');signal?.addEventListener('abort',abort,{once:true});
 const timed=new Promise((_,reject)=>{timer=setTimeout(()=>{abort();reject(Error('M04 asset timeout'));},timeoutMs);});
 const work=(async()=>{
  const core=['lumen_asset_manifest.json','m04_prism_gate_scene.glb','m04_prism_gate_batched.glb','m04_prism_gate_collisions.glb'];
  const b=Object.fromEntries(await Promise.all(core.map(async n=>[n,await verify(n,await fetchAsset(n,control.signal),subtle)])));
  if(expired)throw Error('M04 aborted');
  const roots=[];for(const n of core.slice(1)){const g=await loader.parseAsync(b[n],'');if(expired){disposeTree(g.scene);throw Error('M04 expired parse');}owned.push(g.scene);roots.push(g.scene);}
  let actor=null;try{const n=human?HUMAN_ASSETS.pose.name:'Verrin_v002_PosePreview.glb';const raw=await fetchAsset(n,control.signal);const b=human?await verifyHumanAsset('pose',raw,subtle):null;const a=human?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):await verify(n,raw,subtle);const g=await loader.parseAsync(a,'');if(expired){disposeTree(g.scene);throw Error('M04 aborted actor');}actor=g;owned.push(g.scene);}catch(e){if(expired||human)throw e;}
  const result=compile(JSON.parse(new TextDecoder().decode(b[core[0]])),...roots,actor);owned=[];if(human&&!result.actor){result.dispose();throw Error('Human M04 actor unavailable');}return result;
 })();
 try{return await Promise.race([work,timed]);}catch(e){abort();for(const o of owned)disposeTree(o);owned=[];throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export function makeM04View(){
 const scene=new T.Scene();scene.background=new T.Color(0x172330);scene.add(new T.HemisphereLight(0xc6e4ff,0x514835,2));
 const light=new T.DirectionalLight(0xffd4a5,2.25);light.position.set(8,15,12);scene.add(light);
 const camera=new T.PerspectiveCamera(58,1,.05,150),group=new T.Group();scene.add(group);
 return {scene,camera,group,dispose(){for(const o of [...group.children])disposeTree(o);scene.clear();}};
}
function dummy(){const g=new T.Group(),body=new T.Mesh(new T.CapsuleGeometry(.27,.78,4,8),new T.MeshStandardMaterial({color:0xe1d4b4,roughness:.8}));body.position.y=.84;g.add(body);const head=new T.Mesh(new T.SphereGeometry(.20,12,8),new T.MeshStandardMaterial({color:0x233c48}));head.position.y=1.55;g.add(head);return g;}
class M04Local{
 constructor(bundle,view,gate,reducedMotion=false){
  this.bundle=bundle;this.view=view;this.gate=gate;this.position=v(spawn);this.anchor=this.position.clone();this.reducedMotion=!!reducedMotion;this.active=true;this.paused=false;this.neutral=true;this.held=false;this.acc=0;this.observed=new Set();this.events=[];this.result=null;this.orbit={yaw:Math.PI,pitch:-Math.atan2(1.05,4.5)};
  view.group.add(bundle.visual);this.actor=bundle.actor??dummy();this.actor.name='M04_LocalVerrin';view.group.add(this.actor);this.actor.position.copy(this.position);
  if(bundle.actor){for(const n of ['Helmet','Sidearm','Sabre']){const o=this.actor.getObjectByName(n);if(o)o.visible=false;}for(const n of ['Crown','Unmasked']){const o=this.actor.getObjectByName(n);if(o)o.visible=true;}}
  this.mixer=bundle.actor?new T.AnimationMixer(this.actor):null;this.idle=this.mixer?.clipAction(bundle.clips.find(c=>c.name==='Idle'));this.walk=this.mixer?.clipAction(bundle.clips.find(c=>c.name==='Walk'));this.current=this.idle;this.current?.play();
  this.pose(0,false,true);
 }
 emit(key,extra={}){this.events.push({id:'M04/'+this.gate.token+'/'+key,key,proposed:true,currencyDelta:0,sourceChoiceWritten:false,...extra});}
 pose(dt,moving,snap=false){
  this.actor.position.copy(this.position);const a=moving?this.walk:this.idle;if(a&&a!==this.current){this.current?.stop();a.reset().play();this.current=a;}this.mixer?.update(dt);
  const focus=this.position.clone().add(new T.Vector3(0,1.2,0)),wanted=orbitWanted(focus,this.orbit.yaw,this.orbit.pitch,Math.hypot(4.5,1.05),.75),safe=this.bundle.sampler.camera(focus,wanted);
  if(snap||this.reducedMotion)this.view.camera.position.copy(safe);else this.view.camera.position.lerp(safe,1-Math.exp(-10*Math.max(dt,0)));this.view.camera.position.copy(this.bundle.sampler.camera(focus,this.view.camera.position));this.view.camera.lookAt(focus);
 }
 handoff(reason){
  if(this.result)return null;this.result={sourcePhase:M04_SOURCE,phase:this.gate.phase,token:this.gate.token,reason,observed:[...this.observed],sourcePhaseCompleted:false,sourceAward:0,localSalvage:0,sourceChoiceWritten:false,resumeOriginalWave:true};return this.result;
 }
 snapshot(){const near=stand.find(a=>!this.observed.has(a.id)&&close(this.position,a.position));return {active:this.active,position:this.position.toArray(),observed:[...this.observed],prompt:near?'Inspect '+near.label:close(this.position,target,1.25)?'Continue to original sentry wave':'Walk through the prism causeway; optional three observations',near:near?.id??null,paused:this.paused,neutral:this.neutral,sourcePhase:M04_SOURCE,localSalvage:0,sourcePhaseCompleted:false,stats:this.bundle.stats};}
 tick(dt,c={},token=this.gate.token){
  if(!this.active||this.paused||this.result)return null;
  if(token!==this.gate.token)return null;
  if(c.skip)return this.handoff('explicit-skip');
  if(c.retry){this.recover();return null;}
  let x=clamp(finite(c.x)?c.x:finite(c.moveX)?c.moveX:0,-1,1),z=clamp(finite(c.move)?c.move:finite(c.moveY)?c.moveY:0,-1,1);let action=!!c.action||!!c.confirm;
  if(this.neutral){if(Math.abs(x)<.05&&Math.abs(z)<.05&&!action){this.neutral=false;}else{x=z=0;action=false;}}
  this.orbit=orbitStep(this.orbit.yaw,this.orbit.pitch,c.lookDX,c.lookDY);
  const relative=cameraRelative(this.orbit.yaw,x,z);x=relative.x;z=-relative.z;
  let moved=false;
  const n=Math.hypot(x,z);if(n>1){x/=n;z/=n;}
  if(finite(dt)&&dt>0)this.acc+=Math.min(dt,.1);
  while(this.acc+1e-9>=fixed){this.acc=Math.max(0,this.acc-fixed);const q=this.position.clone(),speed=c.run?3.2:2.1;q.x+=x*speed*fixed;q.z-=z*speed*fixed;resolveM02XZ(this.bundle.geometry,q,.45,q.y);const f=groundBox(this.bundle.geometry,q.x,q.z,q.y);if(f){q.y=f.top;if(q.distanceTo(this.position)>1e-7){this.position.copy(q);moved=true;}}}
  if(!this.bundle.sampler.bodyClear(this.position)||this.bundle.sampler.floorAt(this.position)===null){this.recover();return null;}
  // Stable authored checkpoint along route, not impossible falls or teleports.
  for(const a of [spawn,[0,4.3,6.2],[0,4.3,-5.5],target])if(close(this.position,a,.55))this.anchor.copy(v(a));
  if(action&&!this.held){const a=stand.find(a=>!this.observed.has(a.id)&&close(this.position,a.position));if(a){this.observed.add(a.id);this.emit(a.id,{physicalObservation:true});}}
  this.held=action;
  if(moved){if(Math.abs(x)>1e-5||Math.abs(z)>1e-5)this.actor.rotation.y=Math.atan2(-x,z);}
  this.pose(Math.max(0,Math.min(dt,.1)),moved);
  if(close(this.position,target,1.10))return this.handoff('physical-grounded-exit');
  return null;
 }
 pause(v=true){this.paused=!!v;this.neutral=true;this.held=false;this.acc=0;}
 resume(){this.pause(false);}
 recover(){this.orbit={yaw:Math.PI,pitch:-Math.atan2(1.05,4.5)};this.position.copy(this.anchor);this.neutral=true;this.held=false;this.acc=0;this.pose(0,false,true);}
 setReducedMotion(v){this.reducedMotion=!!v;}
 drainEvents(){return this.events.splice(0);}
 dispose(){if(!this.active)return;this.active=false;bestEffort(()=>this.mixer?.stopAllAction());bestEffort(()=>this.mixer?.uncacheRoot(this.actor));if(!this.bundle.actor)disposeTree(this.actor);bestEffort(()=>this.bundle.dispose());}
}
export async function mountM04Prelude({gate,view,loader,fetchAsset,signal,claimExclusive,timeoutMs=12000,reducedMotion=false,human=false}){
 if(!validGate(gate)||!view?.scene||typeof claimExclusive!=='function'||typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!finite(timeoutMs)||timeoutMs<1||timeoutMs>60000)return {active:false,reason:'gate/host unavailable',detach(){}};
 let bundle,lease,adapter;try{
  bundle=await load({loader,fetchAsset,signal,timeoutMs,human});if(signal?.aborted)throw Error('M04 stale');
  lease=await claimExclusive({mode:'M04',sourcePhase:M04_SOURCE,token:gate.token,proposed:true,noLegacyRewards:true});
  if(typeof lease?.release!=='function'||signal?.aborted)throw Error('M04 exclusive lease declined/stale');
  adapter=new M04Local(bundle,view,gate,reducedMotion);let detached=false;
  return {active:true,adapter,view,stats:bundle.stats,detach(){if(detached)return;detached=true;try{adapter.dispose();}finally{bestEffort(()=>lease.release({legacyUnchanged:true}));}}};
 }catch(e){adapter?.dispose();if(!adapter)bundle?.dispose();try{lease?.release?.({legacyUnchanged:true});}catch{}return {active:false,reason:e.message,detach(){}};}
}
