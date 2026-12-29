/* M17.C02 — Shield Core service channels before the original live defense.
 * Explicit preview only; original wreckage, defense, Vayan and escape stay authoritative.
 * Actual Vale scene/collision/rig pinned by the existing loader; no rescue or escape result claimed. */
import * as T from 'three';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {buildBatchedM17Visual,findFloor,resolveM17Barriers,PLAYER_RADIUS} from './m17EscapeRuntime.js';
import {orbitStep,cameraRelative,orbitWanted} from './groundOrbit.js';
import {MISSIONS} from './story.js';
export const FLAG='m17CoreStabilization';
export const STATIONS=Object.freeze([
 Object.freeze({name:'Outer feed',pos:Object.freeze([4.25,2,13.7])}),
 Object.freeze({name:'Distribution coupling',pos:Object.freeze([4.25,2,1.5])}),
 Object.freeze({name:'Shield Core input',pos:Object.freeze([4.25,2,-11.7])}),
]);
export const SPAWN=Object.freeze([4.25,2,19.2]);
const priorIssued=new WeakSet(), gates=new WeakSet(), terminals=new WeakMap(), consumed=new WeakSet();
const tokenValid=t=>Number.isSafeInteger(t)&&t>=0;
export function corePrior(idx,pi,phase,token,qa=false){
 if(idx!==16||pi!==0||phase!==MISSIONS[16].phases[0]||!tokenValid(token))return null;
 const p=Object.freeze({token,phase,qa:!!qa});priorIssued.add(p);return p;
}
export function carryCorePrior(p,token,next,qa){
 if(!priorIssued.has(p)||p.token!==token||p.qa!==!!qa||next!==token+1)return null;
 return corePrior(16,0,p.phase,next,qa);
}
export function coreGate(search,idx,pi,phase,token,prior,qa,finished){
 if(finished||new URLSearchParams(search).get(FLAG)!=='1'||idx!==16||pi!==1||phase!==MISSIONS[16].phases[1]||!tokenValid(token)||!priorIssued.has(prior)||prior.token!==token||prior.qa!==!!qa)return null;
 const gate=Object.freeze({phase,token,qa:!!qa});gates.add(gate);return gate;
}
const f=n=>Number.isFinite(n)?n:0;
const neutral=c=>Math.hypot(f(c.moveX),f(c.moveY))<.05&&!c.action&&!c.skip&&!c.pause&&!c.held;
const distance=(p,a)=>Math.hypot(p.x-a[0],p.z-a[2]);
const safe=f=>{try{f()}catch{}};
export function coreInput(input){
 const has=k=>!!input?.pressed?.has(k);
 return {moveX:f(input?.moveX),moveY:f(input?.moveY),lookDX:f(input?.lookDX),lookDY:f(input?.lookDY),action:has('confirm')||has('melee'),skip:has('dash'),pause:has('pause'),held:!!(input?.firing||input?.aim||input?.heavyHeld||input?.padHeavy)};
}
const STEP=1/120, RADIUS=.58, SPEED=4.2, WAIT=.9;
export class M17CoreController{
 #gate; #terminal=null; #acc=0; #previous=false;
 constructor(world,gate){
  if(!gates.has(gate)||!world?.floors?.length)throw Error('Invalid M17 core owner');
  this.#gate=gate;
  // Service panels are new local props; their complete wheel/body volume is
  // an actual blocker, not an invisible walk-through interaction.
  this.world={...world,barriers:[...world.barriers,...STATIONS.map(s=>({minX:4.98,maxX:5.56,minY:s.pos[1],maxY:s.pos[1]+.96,minZ:s.pos[2]-.28,maxZ:s.pos[2]+.28}))]};
  this.pos=new T.Vector3(...SPAWN);this.checkpoint=this.pos.clone();
  this.index=0;this.stage='walk';this.charge=0;this.paused=false;this.awaitNeutral=true;
  this.orbit={yaw:Math.PI,pitch:-.24};this.yaw=Math.PI;this.elapsed=0;this.moving=false;
  for(const a of [SPAWN,...STATIONS.map(s=>s.pos)])if(!this.support(new T.Vector3(...a)))throw Error('M17 core station unsupported');
 }
 support(p){
  // Every sample beneath the footprint must agree; no edge or wrong deck interaction.
  const floor=findFloor(this.world.floors,p.x,p.z,p.y);
  if(!floor||Math.abs(floor.top-p.y)>.06)return false;
  for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){const g=findFloor(this.world.floors,p.x+dx,p.z+dz,p.y);if(!g||Math.abs(g.top-floor.top)>.025)return false;}
  const q=p.clone();resolveM17Barriers(this.world,q,PLAYER_RADIUS,[]);return q.distanceTo(p)<.005;
 }
 get near(){const s=STATIONS[this.index];return !!s&&distance(this.pos,s.pos)<=RADIUS&&this.support(this.pos)&&Math.abs(this.pos.y-s.pos[1])<.05;}
 pause(){this.paused=true;this.awaitNeutral=true;this.#acc=0;this.#previous=false;this.moving=false;}
 resume(){this.paused=false;this.awaitNeutral=true;this.#acc=0;this.#previous=false;}
 retry(){if(this.#terminal)return;this.resume();this.pos.copy(this.checkpoint);this.charge=0;this.stage='walk';this.moving=false;this.orbit={yaw:Math.PI,pitch:-.24};this.yaw=Math.PI;}
 snapshot(){return {position:this.pos.toArray(),index:this.index,stage:this.stage,near:this.near,charge:this.charge,paused:this.paused,awaitNeutral:this.awaitNeutral,orbitYaw:this.orbit.yaw,orbitPitch:this.orbit.pitch,yaw:this.yaw,elapsed:this.elapsed,moving:this.moving};}
 #finish(ok,reason){if(this.#terminal)return null;const r=Object.freeze({ok,reason,phase:this.#gate.phase,token:this.#gate.token,qa:this.#gate.qa});terminals.set(r,this);this.#terminal=r;return r;}
 claim(receipt,phase,token,qa){
  if(!receipt||receipt!==this.#terminal||terminals.get(receipt)!==this||consumed.has(receipt)||phase!==this.#gate.phase||token!==this.#gate.token||!!qa!==this.#gate.qa)return false;
  consumed.add(receipt);return receipt.ok===true&&this.index===3&&this.stage==='complete'&&this.support(this.pos)&&distance(this.pos,STATIONS[2].pos)<=RADIUS;
 }
 step(dt,c={},token=this.#gate.token){
  if(token!==this.#gate.token||this.#terminal||this.paused)return null;
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  if(c.skip)return this.#finish(false,'skip');
  this.orbit=orbitStep(this.orbit.yaw,this.orbit.pitch,c.lookDX,c.lookDY);
  const move=cameraRelative(this.orbit.yaw,f(c.moveX),f(c.moveY));
  const len=Math.hypot(move.x,move.z);this.moving=len>.05;
  if(len>1){move.x/=len;move.z/=len;}
  const action=!!c.action&&!this.#previous;this.#previous=!!c.action;
  if(this.moving){this.stage='walk';this.charge=0;this.yaw=Math.atan2(move.x,move.z);}
  this.#acc+=Math.min(.1,Math.max(0,f(dt)));
  while(this.#acc+1e-9>=STEP){
   this.#acc-=STEP;this.elapsed+=STEP;
   if(this.moving){
    const q=this.pos.clone().add(new T.Vector3(move.x*SPEED*STEP,0,move.z*SPEED*STEP));
    resolveM17Barriers(this.world,q,PLAYER_RADIUS,[]);
    if(this.support(q))this.pos.copy(q);
    // Also reject backing through an unsupported edge; no snap forward.
   }else if(this.stage==='charging'){
    if(!this.near){this.stage='walk';this.charge=0;}
    else{this.charge=Math.min(WAIT,this.charge+STEP);if(this.charge>=WAIT-1e-8)this.stage='ready';}
   }
  }
  if(action&&!this.moving&&this.near){
   if(this.stage==='walk'){this.stage='charging';this.charge=0;}
   else if(this.stage==='ready'){
    this.checkpoint.copy(this.pos);this.index++;this.charge=0;this.stage='walk';
    if(this.index===3){this.stage='complete';return this.#finish(true,'three-physical-service-channels');}
   }
  }
  return null;
 }
}
export function makeM17CoreView(assets){
 if(!assets?.verrin?.scene)throw Error('M17 core native actor absent');
 const idle=assets.verrin.animations?.find(c=>c.name==='Idle'),walk=assets.verrin.animations?.find(c=>c.name==='Walk');
 if(!idle||!walk)throw Error('M17 core native motion missing');
 const scene=new T.Scene();scene.background=new T.Color(0x24384d);scene.fog=new T.FogExp2(0x24384d,.012);
 const camera=new T.PerspectiveCamera(55,1,.1,210),geo=[],mat=[],skeletons=new Set(),borrowed=new Set();
 let env,actor,mixer,idleAct,walkAct,active,closed=false;
 assets.verrin.scene.traverse(o=>{if(o.isSkinnedMesh)borrowed.add(o.skeleton);});
 const dispose=()=>{
  if(closed)return;closed=true;
  safe(()=>mixer?.stopAllAction());safe(()=>mixer?.uncacheRoot(actor));
  // The shared batch disposer removes its root before releasing owned geometry.
  // A user/renderer removal listener must not stop that resource release.
  safe(()=>env?.root.removeFromParent());
  for(const child of [...(env?.root.children??[])])safe(()=>env.root.remove(child));
  safe(()=>env?.dispose());
  for(const r of [...geo,...mat,...skeletons])safe(()=>r.dispose());
  for(const child of [...scene.children])safe(()=>scene.remove(child));
 };
 const mesh=(g,m)=>{geo.push(g);mat.push(m);return new T.Mesh(g,m);};
 try{
  env=buildBatchedM17Visual(assets.scene);scene.add(env.root);
  actor=cloneSkinned(assets.verrin.scene);
  actor.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&!borrowed.has(o.skeleton))skeletons.add(o.skeleton);});
  if(!skeletons.size)throw Error('M17 core actor not rigged');
  for(const n of ['Helmet','Sidearm','Sabre']){const o=actor.getObjectByName(n);if(o)o.visible=false;}
  for(const n of ['Crown','Unmasked']){const o=actor.getObjectByName(n);if(o)o.visible=true;}
  mixer=new T.AnimationMixer(actor);idleAct=mixer.clipAction(idle);walkAct=mixer.clipAction(walk);active=idleAct;active.play();
  actor.name='M17_Core_Verrin';scene.add(actor);
  const h=new T.HemisphereLight(0xcfe8f6,0x3a302a,2),key=new T.DirectionalLight(0xffe2b8,2);key.position.set(10,24,12);scene.add(h,key);
  const core=new T.PointLight(0xffa54a,14,32);core.position.set(0,6.65,-12);scene.add(core);
  // Continuous readable amber line on the actual contiguous 48m deck.
  const guide=mesh(new T.BoxGeometry(.09,.022,SPAWN[2]-STATIONS[2].pos[2]),new T.MeshBasicMaterial({color:0xc79549}));
  guide.name='M17_Core_AmberServiceLine';guide.position.set(4.25,2.022,(SPAWN[2]+STATIONS[2].pos[2])*.5);scene.add(guide);
  const stations=STATIONS.map((s,i)=>{
   const root=new T.Group();root.name='M17_Core_Service_'+i;root.position.set(5.35,s.pos[1],s.pos[2]);
   // Tucked against the authored rail, away from interaction and walking lane.
   const body=mesh(new T.BoxGeometry(.42,.96,.48),new T.MeshStandardMaterial({color:0x46596b,metalness:.45,roughness:.5}));body.position.y=.48;
   const diode=mesh(new T.BoxGeometry(.25,.14,.12),new T.MeshBasicMaterial({color:0xf4ad55}));diode.position.set(-.25,.78,0);
   const wheel=mesh(new T.TorusGeometry(.19,.045,6,16),new T.MeshStandardMaterial({color:0xe3ab5a,metalness:.6}));wheel.rotation.y=Math.PI/2;wheel.position.set(-.26,.54,0);
   const strip=mesh(new T.BoxGeometry(.24,.023,.8),new T.MeshBasicMaterial({color:0xc79549}));strip.position.set(-1.10,.023,0);
   root.add(body,diode,wheel,strip);scene.add(root);return {diode,wheel,strip};
  });
  const ray=new T.Raycaster(),focus=new T.Vector3(),dir=new T.Vector3();
  const pose=(s,aspect,dt,reduced)=>{
   if(closed)return;camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();
   actor.position.fromArray(s.position);actor.rotation.y=s.yaw;
   const target=s.moving?walkAct:idleAct;if(target!==active){active.stop();target.reset().play();active=target;}if(!s.paused)mixer.update(Math.min(.1,Math.max(0,dt)));
   stations.forEach((r,i)=>{const done=i<s.index,current=i===s.index,col=done?0x8be5a8:current?0xf4ad55:0x546476;r.diode.material.color.setHex(col);r.strip.material.color.setHex(col);r.wheel.rotation.x=done?Math.PI:current?s.charge/.9*Math.PI:0;});
   core.color.setHex(s.index>=3?0x77d2ef:0xffa54a);core.intensity=10+s.index*2;
   env.corePivot.rotation.z=s.index*Math.PI/6;
   focus.set(s.position[0],s.position[1]+1.35,s.position[2]);const wanted=orbitWanted(focus,s.orbitYaw,s.orbitPitch,4.7,.38);
   dir.copy(wanted).sub(focus);const len=dir.length();ray.set(focus,dir.normalize());ray.far=len;
   env.root.updateMatrixWorld(true);const hit=ray.intersectObject(env.root,true)[0];if(hit)wanted.copy(focus).addScaledVector(dir,Math.max(.75,hit.distance-.2));
   camera.position.copy(wanted);camera.lookAt(focus);
  };
  return {scene,camera,pose,dispose};
 }catch(err){dispose();throw err;}
}
