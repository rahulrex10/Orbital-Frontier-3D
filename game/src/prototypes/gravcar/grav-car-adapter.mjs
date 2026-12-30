import * as T from 'three';
import {ArcadeVehicle,MODES,MERIDIAN,FIXED_STEP,InputLatch,PIVOTS} from './vehicle-controls.mjs';
import {applyVehicleVisuals,bindVehicleVisuals} from './vehicle-visual.mjs';
import {HASHES} from './asset-hashes.mjs';
import {seamFrames,boundedSeamSupport} from './seam-support.mjs';
import {makeNativeScoutRace,nativeCarRaceEnabled} from '../../m13CarRace.js';
import {selectArtRevision} from '../../artRevision.js';
export const SOURCE=Object.freeze({mission:'M13',missionIdx:12,phaseIdx:0,type:'crossing',mode:'race',label:'CRYSTAL GRAND PRIX',proposal:'M13 optional grav-car orbital approach',stockPhaseComplete:false});
export function eligible(g){return new URLSearchParams(g?.search).get('gravCarRoute')==='1'&&g.missionIdx===12&&g.phaseIdx===0&&g.type==='crossing'&&g.mode==='race'&&typeof g.runId==='string'&&g.runId.length>0;}
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export function makeCarTrack(){
 const a=MERIDIAN.curveRadius*MERIDIAN.curveAngle;
 // Distinct S-bend reverse orientation from M08; 25 valid units of shared kit, no fabricated road split.
 const specs=[[24,0],[2*a,-1/24],[32,0],[4*a,1/24],[40,0],[2*a,-1/24],[24,0]];
 const pieces=[];let s=0,x=0,z=0,heading=0;
 const offset=(k,h,l)=>k===0?[Math.sin(h)*l,-Math.cos(h)*l]:[(Math.cos(h)-Math.cos(h+k*l))/k,-(Math.sin(h+k*l)-Math.sin(h))/k];
 for(const [len,k] of specs){pieces.push({s,x,z,heading,len,k});const [dx,dz]=offset(k,heading,len);x+=dx;z+=dz;heading+=k*len;s+=len;}
 function pose(progress,lateral=0){const ss=clamp(progress,0,s);const p=pieces.find(p=>ss<=p.s+p.len+1e-8)||pieces.at(-1),u=ss-p.s,h=p.heading+p.k*u,[dx,dz]=offset(p.k,p.heading,u);return{x:p.x+dx+Math.cos(h)*lateral,z:p.z+dz+Math.sin(h)*lateral,y:MERIDIAN.deckHeight,heading:h};}
 return {pieces,length:s,pose,checkpoints:[{id:'CP1',s:20},{id:'FORK',s:68,branch:true},{id:'CP3',s:117},{id:'FINISH',s}]};
}
const down=new T.Vector3(0,-1,0),zero={steer:0,throttle:0,brake:0,drift:false};
const neutral=i=>Math.abs(i?.steer||0)<.05&&(i?.throttle||0)<.05&&(i?.brake||0)<.05&&!i?.drift;
function cleanInput(i){try{i?.clearHeld?.()}catch{}i?.keys?.clear?.();i?.pressed?.clear?.();i?.fireIds?.clear?.();if(i)for(const k of ['moveX','moveY','lookDX','lookDY'])if(k in i)i[k]=0;if(i)for(const k of ['fireHeld','aimHeld','cruise','sprint','padSprint','padFire'])if(k in i)i[k]=false;}
function dispose(root,seen){try{root?.removeFromParent();}catch{}const one=r=>{if(r&&!seen.has(r)){seen.add(r);try{r.dispose?.();}catch{}}};try{root?.traverse(o=>{one(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){for(const v of Object.values(m))if(v?.isTexture)one(v);one(m);}});}catch{}}
async function verified(n,fetch,signal,subtle){const b=await fetch(n,signal);const bytes=b instanceof ArrayBuffer?new Uint8Array(b):new Uint8Array(b.buffer,b.byteOffset,b.byteLength);const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==HASHES[n].sha256||bytes.length!==HASHES[n].bytes)throw Error('asset hash '+n);return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);}
export class GravCarAdapter {
 constructor({scene,camera,host,input,onEvent=()=>{},reducedMotion=false}){if(!scene?.add||typeof host?.claimExclusive!=='function')throw Error('exclusive host required');Object.assign(this,{scene,camera,host,input,onEvent,reducedMotion});this.generation=0;this.active=false;this.loading=false;this.latch=new InputLatch();this.events=[];}
 async start(g,{fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=16000}){
  if(!eligible(g)||this.active||this.loading)return{active:false,reason:'default-off or wrong phase'};
  const gen=++this.generation,ctl=new AbortController();this.controller=ctl;this.loading=true;const loaded=[],seen=new Set();let expired=false,lease,group,restore,timer;
  const cleanup=()=>{dispose(group,seen);loaded.forEach(x=>dispose(x,seen));};
  const work=(async()=>{const revision=await selectArtRevision('M13',{search:g.search,fetchAsset,subtle,signal:ctl.signal});if(expired||gen!==this.generation)throw Error('cancelled');const sceneMap={visualRevision:revision?'v002':'v001'};for(const n of Object.keys(HASHES)){const alt=revision?.get(n);const b=alt?alt.buffer.slice(alt.byteOffset,alt.byteOffset+alt.byteLength):await verified(n,fetchAsset,ctl.signal,subtle);if(expired||gen!==this.generation)throw Error('cancelled');if(!n.endsWith('.glb'))continue;const gltf=await loader.parseAsync(b,'');if(expired||gen!==this.generation){dispose(gltf.scene,seen);throw Error('cancelled');}loaded.push(gltf.scene);sceneMap[n]=gltf.scene;}return sceneMap;})();
  const timeout=new Promise((_,r)=>{timer=setTimeout(()=>{expired=true;ctl.abort();r(Error('asset timeout'));},timeoutMs);});
  try{const a=await Promise.race([work,timeout]);clearTimeout(timer);if(gen!==this.generation)throw Error('cancelled');
   const kit=a['meridian_modular_kit.glb'],car=a['AethelGravCar_base.glb'],proxy=a['AethelGravCar_collision.glb'];
   const get=(r,n)=>{const x=r.getObjectByName(n);if(!x)throw Error('missing node '+n);return x;};
   for(const n of ['AethelGravCarRoot','CarSeat_Driver','CarSeat_Passenger','CarBoard_Left','CarBoard_Right','CarDoor_L','CarDoor_R',...PIVOTS.car.spin,...PIVOTS.car.steer])get(car,n);
   get(proxy,'AethelGravCarCollisionRoot');
   group=new T.Group();group.name='M13_Optional_GravCar_Approach';const road=new T.Group(),vehicle=new T.Group();group.add(road,vehicle);vehicle.add(car);this.track=makeCarTrack();this.seams=seamFrames(this.track,MERIDIAN);this.seamStats={bridged:0};this.modules=[];
   const add=(name,p,mirrored=false)=>{const o=get(kit,name).clone(true);o.position.set(p.x,0,p.z);o.rotation.set(0,-p.heading,0);if(mirrored)o.scale.x*=-1;road.add(o);this.modules.push(o);};
   for(const piece of this.track.pieces){const curved=piece.k!==0,len=curved?MERIDIAN.curveRadius*MERIDIAN.curveAngle:8;for(let i=0;i<Math.round(piece.len/len);i++)add(curved?'P_MeridianCurvedTrack15':'P_MeridianStraightTrack',this.track.pose(piece.s+(i+.5)*len),piece.k<0);}
   const p0=this.track.pose(0),end=this.track.pose(this.track.length);add('P_MeridianStraightTrack',{...p0,x:p0.x-Math.sin(p0.heading)*4,z:p0.z+Math.cos(p0.heading)*4});add('P_MeridianStraightTrack',{...end,x:end.x+Math.sin(end.heading)*4,z:end.z-Math.cos(end.heading)*4});
   this.ray=new T.Raycaster();group.updateMatrixWorld(true);this.road=road;this.vehicle=vehicle;this.car=car;this.pivots=bindVehicleVisuals(car,'car');this.proxy=proxy;
   const map=[];for(let s=0;s<=this.track.length;s+=.5)for(const lane of [-2.5,0,2.5]){const p=this.track.pose(s,lane);const y=this.support(p.x,p.z);if(y===null)throw Error('road contact gap '+s);map.push(y);}
   if(this.camera){const p=this.camera.position.clone(),q=this.camera.quaternion.clone();restore=()=>{this.camera.position.copy(p);this.camera.quaternion.copy(q);};}
   lease=await this.host.claimExclusive({source:SOURCE,runId:g.runId,noLegacyRewards:true,hideLegacyActorVisual:true,stopLegacyUpdates:true});
   if(!lease?.release)throw Error('exclusive host declined');if(gen!==this.generation)throw Error('cancelled');
   this.scene.add(group);this.group=group;this.loaded=loaded;this.seen=seen;this.lease=lease;this.restore=restore;this.runId=g.runId;this.visualRevision=a.visualRevision;this.sim=new ArcadeVehicle('car',this.track,{reducedMotion:this.reducedMotion});this.nativeRace=nativeCarRaceEnabled(g.search)?makeNativeScoutRace({group,car,kit,track:this.track,support:(x,z)=>this.support(x,z)}):null;this.orbitYaw=0;this.orbitPitch=0;this.active=true;this.loading=false;this.neutralRequired=true;this.lastFault=null;this.ticket=null;this.acked=false;this.events=[];this.contacts=0;this.latch.clear();cleanInput(this.input);if(!this.render())throw Error('initial wheel contact absent');
   return{active:true,visualRevision:this.visualRevision,roadRays:map.length,modules:this.modules.length,roadHeightRange:[Math.min(...map),Math.max(...map)]};
  }catch(e){expired=true;ctl.abort();cleanup();if(lease)try{lease.release({legacyUnchanged:true,reason:e.message});}catch{}else try{this.host.rollbackFailedClaim?.();}catch{}try{restore?.();}catch{}try{cleanInput(this.input);}catch{}if(gen===this.generation){this.active=false;this.loading=false;this.group=null;this.lease=null;}return{active:false,fallback:'legacy-unchanged',reason:e.message};}finally{clearTimeout(timer);}
 }
 rawSupport(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return null;this.ray.set(new T.Vector3(x,2,z),down);this.ray.far=2;const h=this.ray.intersectObjects(this.modules,true).find(x=>x.point.y>=.30&&x.point.y<=.58);return h?h.point.y:null;}
 support(x,z){return boundedSeamSupport((a,b)=>this.rawSupport(a,b),this.seams,x,z,this.seamStats);}
 render(){const s=this.sim.snapshot();this.vehicle.position.set(s.x,s.y+MODES.car.groundY,s.z);this.vehicle.rotation.y=-s.heading;applyVehicleVisuals(this.car,this.pivots,s);this.group.updateMatrixWorld(true);
  const foot=this.pivots.spin.map(o=>o.getWorldPosition(new T.Vector3())).map(p=>({p,y:this.support(p.x,p.z)}));
  if(foot.some(f=>f.y===null||Math.abs(f.p.y-MODES.car.wheelRadius-f.y)>.16))return false;
  this.contacts+=4;this.wheelContact=foot.map(f=>({position:f.p.toArray(),roadY:f.y,error:f.p.y-MODES.car.wheelRadius-f.y}));
  if(this.camera){const p=this.track.pose(s.progress,s.lateral);const yaw=p.heading+(this.nativeRace?this.orbitYaw:0),height=4.7+(this.nativeRace?this.orbitPitch:0);this.camera.position.set(p.x-9*Math.sin(yaw),p.y+height,p.z+9*Math.cos(yaw));this.camera.lookAt(p.x+7*Math.sin(p.heading),p.y+1,p.z-7*Math.cos(p.heading));}
  return true;
 }
 emit(e){const r={...e,source:SOURCE,localOnly:true,currencyDelta:0};this.events.push(r);try{this.onEvent(r);}catch{}}
 step(dt,i){if(!this.active)return null;const raw=i??(this.input?{steer:this.input.moveX||0,throttle:Math.max(0,this.input.moveY||0),brake:Math.max(0,-(this.input.moveY||0)),drift:!!(this.input.sprint||this.input.padSprint||this.input.keys?.has('Space'))}:this.latch.sample());if(this.neutralRequired){if(neutral(raw))this.neutralRequired=false;i=zero;}else i=raw;
  try{this.sim.setInput(i);this.sim.advance(dt);for(const e of this.sim.takeEvents()){if(e.type==='recovered'||e.type==='recovering'){this.neutralRequired=true;this.latch.clear();cleanInput(this.input);}this.emit(e);}
   if(this.sim.state!=='recovering'){if(!this.render()){if(this.nativeRace&&this.sim.state==='complete')throw Error('M13 native finish wheel contact lost');if(this.lastFault===this.sim.checkpoint.next)throw Error('persistent unsupported checkpoint');this.lastFault=this.sim.checkpoint.next;this.sim.requestRecovery('wheel-contact-lost');this.neutralRequired=true;}else this.lastFault=null;}
   let s=this.sim.snapshot();if(this.nativeRace){const race=this.nativeRace.step(s);if(race.blocked&&this.sim.requestRecovery('scout-contact')){this.neutralRequired=true;this.latch.clear();cleanInput(this.input);s=this.sim.snapshot();}}if(s.state==='complete'&&!this.ticket)this.ticket=Object.freeze({id:this.runId+':M13:grav-car-prelude',source:SOURCE,currencyDelta:0,completeSourcePhase:false,resumeOriginalPhase:true,localLane:s.branchPassed});return this.snapshot();
  }catch(e){this.stop('runtime fallback');return{active:false,reason:e.message,fallback:'legacy-unchanged'};}
 }
 look(dx,dy){if(!this.nativeRace||this.neutralRequired)return;this.orbitYaw=clamp(this.orbitYaw-(Number.isFinite(dx)?dx:0),-.75,.75);this.orbitPitch=clamp(this.orbitPitch+(Number.isFinite(dy)?dy*3:0),-1.0,2.2);}
 pause(v=true){if(!this.active)return;this.sim.setPaused(v);this.neutralRequired=true;this.latch.clear();cleanInput(this.input);}
 setReducedMotion(v){this.reducedMotion=!!v;this.sim?.setReducedMotion(v);}
 chooseLane(b){return this.active&&this.sim.selectBranch(b);}
 recover(){if(!this.active)return false;this.neutralRequired=true;this.latch.clear();cleanInput(this.input);return this.sim.requestRecovery('manual');}
 peekHandoff(){return !this.acked?this.ticket:null;}
 acknowledge(id){if(this.acked||!this.ticket||this.ticket.id!==id)return false;this.acked=true;return true;}
 snapshot(){return this.active?{active:true,localOnly:true,car:this.sim.snapshot(),wheelContact:this.wheelContact,contactSamples:this.contacts,seamBrackets:this.seamStats?.bridged??0,visualRevision:this.visualRevision,...(this.nativeRace?{race:this.nativeRace.snapshot()}: {})}: {active:false};}
 stop(reason='exit'){this.nativeRace?.invalidate();this.nativeRace=null;++this.generation;this.active=false;this.loading=false;this.controller?.abort();this.latch.clear();cleanInput(this.input);const seen=this.seen||new Set();dispose(this.group,seen);this.loaded?.forEach(x=>dispose(x,seen));try{this.restore?.();}catch{}try{this.lease?.release({legacyUnchanged:true,reason});}catch{}this.group=null;this.lease=null;this.restore=null;this.loaded=[];return {active:false,legacyUnchanged:true};}
}
