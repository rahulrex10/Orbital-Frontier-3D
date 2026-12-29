import {orbitStep,orbitWanted} from '../../../groundOrbit.js';
import {HUMAN_ASSETS,verifyHumanAsset} from '../../../verrinHumanFamily.js';
import {GAIT_TABLES as HUMAN_GAITS,GAIT_SHA as HUMAN_GAIT_SHA} from './locomotion-contact-tables-human.mjs';
// Opt-in engine-facing isolated adapter. Host must supply an exclusive lease; no stock game.js changes.
import * as T from 'three';
import {ONFOOT_HASHES} from './onfootAssetHashes.mjs';
import {compileMeridian,compileChoir,EvidencePursuit,ChoirTraversal,polyline,STEP,SOURCE_CHOICES} from './onfoot-missions.mjs';
import {GAIT_SHA} from './locomotion-contact-tables.mjs';
import {ChoirMovement} from './locomotion-controller.mjs';
import {STAIR,stairRegion} from './stair-locomotion.mjs';
import {HOP,hopPlan,hopPosition,checkHopSample,verifyHop,bindHopActor} from './choir-hop.mjs';
export const ONFOOT_FLAG='onfootRoute';
export const EPISODES=Object.freeze({M05:{missionIdx:4,phaseIdx:0,type:'wave',source:'M05.P00',proposal:'timestamp_evidence'},M14:{missionIdx:13,phaseIdx:0,type:'wave',source:'M14.P00',proposal:'choir_traversal_rescue'}});
const names={
 M05:['meridian_asset_manifest.json','meridian_contact_validation.json','meridian_mobile_batched.glb','meridian_collision_proxies.glb','m05_archive_trim_additive_colliders.glb','route_extension_manifest.json','route_extension_validation.json'],
 M14:['environment_catalog.json','collision_path_qa.json','m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb','route_extension_manifest.json','route_extension_validation.json']
};
const finite=Number.isFinite,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),vec=p=>new T.Vector3(p.x,p.y,p.z),pt=(x,y,z)=>({x,y,z});
export function selectOnFootEpisode(search,missionIdx,phaseIdx,phaseType){
 if(new URLSearchParams(search).get(ONFOOT_FLAG)!=='1')return null;
 return Object.entries(EPISODES).find(([,p])=>p.missionIdx===missionIdx&&p.phaseIdx===phaseIdx&&p.type===phaseType)?.[0]||null;
}
function binary(raw){if(raw instanceof ArrayBuffer)return new Uint8Array(raw);if(ArrayBuffer.isView(raw))return new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);throw Error('Invalid asset bytes');}
async function exact(name,raw,subtle){const b=binary(raw),expected=ONFOOT_HASHES[name];if(!expected||b.byteLength!==expected.bytes||!subtle)throw Error('asset length/hash unavailable '+name);const sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==expected.sha256)throw Error('asset hash mismatch '+name);return b;}
function data(b){return JSON.parse(new TextDecoder().decode(b));}
function meshStats(root){let triangles=0,primitives=0;root.traverse(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return {triangles,primitives};}
function disposeTree(root,seen=new Set()){
 if(!root)return;const safe=f=>{try{f();}catch{}};safe(()=>root.removeFromParent());
 safe(()=>root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&!seen.has(o.skeleton)){seen.add(o.skeleton);safe(()=>o.skeleton.dispose());}if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);safe(()=>o.geometry.dispose());}
 const materials=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
 for(const m of materials){for(const v of Object.values(m)){if(v?.isTexture&&!seen.has(v)){seen.add(v);safe(()=>v.dispose());}}if(!seen.has(m)){seen.add(m);safe(()=>m.dispose());}}
 }));
}
function supportNodes(root,ids){return ids.map(id=>{const node=root.getObjectByName(id);if(!node)throw Error('missing collision node '+id);let count=0;node.traverse(o=>{if(o.isMesh)count++;});if(count!==1)throw Error('expected one collision mesh '+id);return node;});}
function combine(...roots){const g=new T.Group();for(const r of roots)if(r)g.add(r);g.updateMatrixWorld(true);return g;}
export function buildSurfaceSampler(floors,visual){
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
 function hit(p,dir,roots,far){ray.set(p,dir);ray.far=far;return ray.intersectObjects(roots,true)[0]||null;}
 function floor(p,stepY=.32){
  if(![p.x,p.y,p.z].every(finite))return null;
  const probe=(x,z)=>hit(new T.Vector3(x,p.y+stepY,z),down,floors,stepY*2+.05);const a=probe(p.x,p.z);if(a)return {y:a.point.y,node:a.object.name,edgeFallback:false};
  // A mathematically exact shared tread boundary can miss both indexed faces by floating-point epsilon.
  // Four 1cm offsets are smaller than the character's footprint. Only used when exact ray misses.
  const neighbors=[[.01,0],[-.01,0],[0,.01],[0,-.01]].map(([dx,dz])=>probe(p.x+dx,p.z+dz)).filter(Boolean).sort((a,b)=>b.point.y-a.point.y);
  if(!neighbors.length)return null;return {y:neighbors[0].point.y,node:neighbors[0].object.name,edgeFallback:true};
 }
 function bodyClear(p,h=1.63){return !hit(new T.Vector3(p.x,p.y+.22,p.z),up,[visual],h);}
 function camera(target,wanted){
  const v=wanted.clone().sub(target),len=v.length();if(len<.12)return wanted.clone();
  const obs=hit(target,v.clone().normalize(),[visual],len);if(!obs)return wanted.clone();
  return target.clone().addScaledVector(v.normalize(),Math.max(.20,obs.distance-.18));
 }
 return {floor,bodyClear,camera};
}
function routePath(points){return polyline(points);}
function lowerPath(ext){
 const anchor=Object.fromEntries(ext.M14.anchors.map(a=>[a.node,pt(...a.gltf_xyz_m)]));
 const get=n=>{const a=anchor['ANCHOR_M14_'+n];if(!a)throw Error('missing lower route anchor '+n);return a;};
 const path=routePath([pt(0,2,15),pt(0,2,17.45),get('UpperRoute_Entry'),get('StairTop'),pt(2.95,2,17),pt(2.95,-2,10.30),get('LowerCross'),get('WorkerAssist')]);
 return {path,worker:get('WorkerAssist'),ladder:{base:get('LadderBase'),top:get('LadderTop'),exit:get('LadderExit')},anchors:anchor};
}
function samplePath(path,sampler,label){
 const n=Math.ceil(path.length/.16);let max=0;
 for(let i=0;i<=n;i++){const p=path.pose(path.length*i/n),f=sampler.floor(p,.33);if(!f)throw Error(label+' unsupported at '+i);max=Math.max(max,Math.abs(p.y-f.y));if(!sampler.bodyClear({...p,y:f.y}))throw Error(label+' obstructed '+i);}
 return {sampleCount:n+1,maxStepOffsetM:max};
}
function compileBundle(mode,b,loaded){
 const ext=data(b.route_extension_manifest_json),qa=data(b.route_extension_validation_json);
 if(qa.status!=='pass'||qa.failures?.length)throw Error('additive geometry QA not passed');
 const baseVisual=loaded[0],baseCollision=loaded[1],addVisual=mode==='M14'?loaded[2]:null,addCollision=loaded.at(-1);
 const visual=combine(baseVisual,addVisual);visual.name='ONFOOT_'+mode+'_ADD_VISUAL';
 const collision=combine(baseCollision,addCollision);collision.name='ONFOOT_'+mode+'_COLLISION_NOT_RENDERED';
 let world,lower=null,ids;
 if(mode==='M05'){
  world=compileMeridian(data(b.meridian_asset_manifest_json),data(b.meridian_contact_validation_json));
  ids=world.supports.map(s=>s.id).concat(ext.source_patches.M05.colliders.map(s=>s.node));
 }else{
  world=compileChoir(data(b.environment_catalog_json),data(b.collision_path_qa_json));lower=lowerPath(ext);
  ids=world.supports.map(s=>s.id).concat(ext.M14.colliders.filter(s=>s.role==='walkable'||s.role==='walkable_step').map(s=>s.node));
  for(const a of ext.M14.anchors){const o=visual.getObjectByName(a.node);if(!o||o.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...a.gltf_xyz_m))>.001)throw Error('anchor mismatch '+a.node);}
 }
 const floors=supportNodes(collision,ids),sampler=buildSurfaceSampler(floors,visual),checks=[];
 if(mode==='M05'){checks.push(samplePath(world.chase,sampler,'M05 chase'),samplePath(world.quiet,sampler,'M05 quiet'));}
 else{checks.push(samplePath(world.line,sampler,'M14 upper'),samplePath(lower.path,sampler,'M14 lower stairs'));}
 return {mode,world,lower,visual,collision,sampler,ext,stats:{visual:meshStats(visual),collision:meshStats(collision),floors:ids.length,checks},disposed:false,dispose(){if(this.disposed)return;this.disposed=true;const seen=new Set();disposeTree(visual,seen);disposeTree(collision,seen);}};
}
export async function loadOnFootBundle(mode,{fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=12000,hopEnabled=false,movementEnabled=false,human=false}){
 if(!names[mode]||typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!finite(timeoutMs)||timeoutMs<=0)throw Error('invalid onfoot asset loader');
 let expired=false,timer,loaded=[];const controller=new AbortController(),seen=new Set();
 function cleanup(){for(const o of loaded)disposeTree(o,seen);loaded=[];}
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;controller.abort();cleanup();reject(Error('on-foot asset timeout'));},timeoutMs);});
 const work=(async()=>{
  const b={};for(const n of names[mode]){const bytes=await exact(n,await fetchAsset(n,controller.signal),subtle);if(expired)throw Error('expired asset fetch');b[n.replaceAll('.','_')]=bytes;}
  const glbs=mode==='M05'?['meridian_mobile_batched.glb','meridian_collision_proxies.glb','m05_archive_trim_additive_colliders.glb']:['m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb'];
  for(const n of glbs){const v=b[n.replaceAll('.','_')];const g=await loader.parseAsync(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength),'');if(expired){disposeTree(g.scene,seen);throw Error('expired parse');}loaded.push(g.scene);}
  const result=compileBundle(mode,b,loaded);
  if(mode==='M14'&&hopEnabled){const actorFile=human?HUMAN_ASSETS.motion.name:movementEnabled?'Verrin_v004_Locomotion.glb':'Verrin_v003_HopAir.glb';if(movementEnabled&&(human?HUMAN_ASSETS.motion.sha256!==HUMAN_GAIT_SHA:ONFOOT_HASHES[actorFile]?.sha256!==GAIT_SHA))throw Error('locomotion contact table source mismatch');const raw=await fetchAsset(actorFile,controller.signal),bytes=human?await verifyHumanAsset('motion',raw,subtle):await exact(actorFile,raw,subtle);if(expired)throw Error('expired Verrin fetch');const actor=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');if(expired){disposeTree(actor.scene,seen);throw Error('expired Verrin parse');}loaded.push(actor.scene);result.hopActor=bindHopActor(actor,movementEnabled,false,human?HUMAN_GAITS:undefined);result.actorSha256=human?HUMAN_ASSETS.motion.sha256:ONFOOT_HASHES[actorFile].sha256;const dispose=result.dispose.bind(result);result.dispose=()=>{if(!result.disposed){try{result.hopActor.clear();}catch{}try{disposeTree(result.hopActor.scene);}catch{}finally{dispose();}}};}
  loaded=[];return result;
 })();
 try{return await Promise.race([work,timeout]);}catch(err){expired=true;controller.abort();cleanup();throw err;}finally{clearTimeout(timer);}
}
function clearStockInput(input){
 if(!input)return;
 try{input.clearHeld?.();}catch{}
 input.keys?.clear?.();input.pressed?.clear?.();input.fireIds?.clear?.();
 for(const k of ['lookDX','lookDY','flick','moveX','moveY'])if(k in input)input[k]=0;
 for(const k of ['cruise','sprint','fireHeld','heavyHeld','aimHeld','padFire','padAim','padHeavy','padSprint'])if(k in input)input[k]=false;
 if(input._stick){input._stick.x=0;input._stick.y=0;input._stick.id=null;}
}
function readStockInput(input,separateJump=false){
 const move=finite(input?.moveY)?clamp(input.moveY,-1,1):0;
 const quiet=!!input?.keys?.has?.('KeyC');
 const run=!!(input?.sprint||input?.cruise||input?.padSprint||input?.keys?.has?.('ControlLeft'));
 // Existing Space/jet and E/melee edge names are reinterpreted ONLY under exclusive noncombat lease.
 const jump=!!input?.pressed?.has?.('jump');const action=!!(input?.pressed?.has?.('confirm')||input?.pressed?.has?.('melee')||(!separateJump&&jump));
 // Do not let an optional episode fire/cut/jet through to stock systems. Host owns stock loop suspension.
 input?.pressed?.clear?.();return {move,quiet,run,action,jump:separateJump&&jump};
}
function capture(hero,camera){
 const data={heroPos:hero.pos.clone(),heroYaw:hero.yaw,grounded:hero.grounded,velocity:hero.vel?.clone?.(),cameraPos:camera?.position?.clone(),cameraQuaternion:camera?.quaternion?.clone(),cameraUp:camera?.up?.clone()};
 return ()=>{hero.pos.copy(data.heroPos);hero.yaw=data.heroYaw;hero.grounded=data.grounded;if(data.velocity&&hero.vel)hero.vel.copy(data.velocity);if(camera&&data.cameraPos){camera.position.copy(data.cameraPos);camera.quaternion.copy(data.cameraQuaternion);if(data.cameraUp)camera.up.copy(data.cameraUp);}};
}
class LowerStairExcursion{
 constructor(lower,movementEnabled=false){this.lower=lower;this.movementEnabled=movementEnabled;this.s=0;this.state='outbound';this.worker=false;this.recoveries=0;this.acc=0;this.paused=false;this.elapsed=0;}
 get position(){return this.lower.path.pose(this.s);}
 step(h,input){
  if(this.paused||this.state==='complete')return;this.elapsed+=h;
  const path=this.lower.path,spd=this.movementEnabled&&stairRegion(this.position)?STAIR.pace:input.quiet?1.2:input.run?2.5:1.8;
  if(this.state==='outbound'){this.s=clamp(this.s+Math.max(0,input.move)*spd*h,0,path.length);if(this.s>=path.length-1e-8)this.state='worker-ready';}
  else if(this.state==='return'){this.s=clamp(this.s-Math.max(0,input.move)*spd*h,0,path.length);if(this.s<=1e-8)this.state='complete';}
 }
 advance(dt,input){if(this.paused||!finite(dt)||dt<=0)return;this.acc+=Math.min(.1,dt);while(this.acc+1e-9>=STEP){this.acc=Math.max(0,this.acc-STEP);this.step(STEP,input);}}
 assist(){if(this.state!=='worker-ready'||this.worker)return false;this.worker=true;this.state='return';return true;}
 setPaused(v){this.paused=!!v;this.acc=0;}
}
export class OnFootEngineAdapter{
 constructor({scene,hero,camera,input,host,onEvent=()=>{},reducedMotion=false}){
  if(!scene?.add||!hero?.pos?.copy||!host?.claimExclusive)throw Error('adapter needs explicit engine host lease');
  this.scene=scene;this.hero=hero;this.camera=camera;this.input=input;this.host=host;this.onEvent=onEvent;this.reducedMotion=reducedMotion;this.active=false;this.busy=false;this.generation=0;this.localEvents=[];this.actionHeld=false;this.neutralRequired=true;this.acc=0;this.contactStats={minY:Infinity,maxY:-Infinity,nodes:new Set(),edgeFallbacks:0};
 }
 async start(context,opts){
  const mode=selectOnFootEpisode(context.search,context.missionIdx,context.phaseIdx,context.phaseType);
  if(!mode||this.active||this.busy)return {active:false,reason:mode?'already-active':'default-off'};
  this.busy=true;const generation=++this.generation;let bundle=null,lease=null,restore=null;
  try{
   const hopEnabled=mode==='M14'&&new URLSearchParams(context.search).get('choirHop')==='1';
   const movementEnabled=hopEnabled&&new URLSearchParams(context.search).get('choirMovement')==='1';bundle=await loadOnFootBundle(mode,{...opts,hopEnabled,movementEnabled});
   if(generation!==this.generation){bundle.dispose();return {active:false,reason:'cancelled'};}
   restore=capture(this.hero,this.camera);
   // Required separate host ownership claim: pause/suppress source phase updates and combat. No mission completion/reward callback accepted.
   lease=await this.host.claimExclusive({mode,sourcePhase:EPISODES[mode].source,proposed:true,sourceDefaultOff:true,noLegacyRewards:true,...(hopEnabled?{ownsPlayerVisual:true,hideLegacyActorVisual:true,requiresVisualOwnershipConfirmation:true}:{})});
   if(!lease||typeof lease.release!=='function')throw Error('exclusive host lease declined');
   if(hopEnabled&&lease.visualOwnershipConfirmed!==true)throw Error('M14 hop visual lease unconfirmed');
   if(generation!==this.generation){bundle.dispose();try{lease.release({reason:'cancelled',legacyUnchanged:true});}catch{}return {active:false,reason:'cancelled'};}
   this.scene.add(bundle.visual);if(hopEnabled)this.scene.add(bundle.hopActor.scene);this.bundle=bundle;this.lease=lease;this.restoreActor=restore;this.mode=mode;
   this.core=mode==='M05'?new EvidencePursuit(bundle.world,{reducedMotion:this.reducedMotion}):new ChoirTraversal(bundle.world,{reducedMotion:this.reducedMotion});
   this.lower=null;this.active=true;this.busy=false;this.localEvents=[];this.acc=0;this.contactStats={minY:Infinity,maxY:-Infinity,nodes:new Set(),edgeFallbacks:0};this.neutralRequired=true;this.actionHeld=false;clearStockInput(this.input);
   this.hopEnabled=hopEnabled;this.movementEnabled=movementEnabled;this.hop=null;this.landLock=0;this.jumpHeld=false;this.hopCount=0;this.orbit=null;this.updateActor(this.core.snapshot().position,true);if(bundle.hopActor){bundle.hopActor.play('Idle');bundle.hopActor.pose(this.hero,0);}
   this.movement=movementEnabled?new ChoirMovement(bundle.hopActor,this.hero):null;
   return {active:true,mode,hopEnabled,movementEnabled,stats:bundle.stats};
  }catch(e){if(bundle)try{bundle.dispose();}catch{}if(lease)try{lease.release();}catch{}else try{this.host.rollbackFailedClaim?.({mode,reason:e.message});}catch{}if(generation!==this.generation)return {active:false,reason:'cancelled'};if(restore)restore();clearStockInput(this.input);this.active=false;this.busy=false;this.bundle=null;this.lease=null;this.restoreActor=null;return {active:false,reason:e.message,fallback:'legacy-unchanged'};}
 }
 updateActor(p,snap=false,cameraNow=true,clearance=true){
  const f=this.bundle.sampler.floor(p,.34);
  if(!f||Math.abs(f.y-p.y)>.30||(clearance&&!this.bundle.sampler.bodyClear({...p,y:f.y})))throw Error('route support/clearance unavailable '+JSON.stringify({p,f}));
  const last=this.hero.pos.clone();this.hero.pos.set(p.x,f.y,p.z);this.hero.grounded=true;if(this.hero.vel?.set)this.hero.vel.set(0,0,0);
  this.contactStats.minY=Math.min(this.contactStats.minY,f.y);this.contactStats.maxY=Math.max(this.contactStats.maxY,f.y);this.contactStats.nodes.add(f.node);if(f.edgeFallback)this.contactStats.edgeFallbacks++;
  const dir=this.hero.pos.clone().sub(last);dir.y=0;if(dir.lengthSq()>.00001)this.hero.yaw=Math.atan2(dir.x,dir.z);
  if(cameraNow)this.updateCamera(snap);
 }
 updateCamera(snap=false,dt=1/60){
  if(!this.camera)return;
  const yaw=finite(this.hero.yaw)?this.hero.yaw:Math.PI;const ahead=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const target=this.hero.pos.clone().add(new T.Vector3(0,1.25,0)),wanted=target.clone().addScaledVector(ahead,-4).add(new T.Vector3(.65,.75,0));
  const desired=this.orbit?orbitWanted(target,this.orbit.yaw,this.orbit.pitch,4.2,.65):wanted;
  const safe=this.bundle.sampler.camera(target,desired);if(snap||this.reducedMotion)this.camera.position.copy(safe);else this.camera.position.lerp(safe,1-Math.exp(Math.log(.76)*60*Math.max(0,Math.min(dt,.1))));
  this.camera.position.copy(this.bundle.sampler.camera(target,this.camera.position));this.camera.up.set(0,1,0);this.camera.lookAt(target);
 }
 chooseRoute(route){
  if(!this.active||this.core.paused||this.hop||this.landLock>0)return false;
  if(this.mode==='M14'&&route==='lower-stairs'){
   if(this.core.state!=='route-select'||!this.bundle.lower)return false;
   this.lower=new LowerStairExcursion(this.bundle.lower,this.movementEnabled);this.neutralRequired=true;clearStockInput(this.input);this.emit('lower-route-selected',{ladderEnabled:false,vaultPhysicalEnabled:false});return true;
  }
  if(this.lower){if(route==='upper'){this.bypassLower('explicit upper bypass');return true;}return false;}
  return this.core.selectRoute(route);
 }
 emit(type,data={}){const e={type,...data,proposed:true,sourcePhase:EPISODES[this.mode]?.source,noLegacyRewards:true};this.localEvents.push(e);try{this.onEvent(e);}catch{}}
 forwardCoreEvents(){for(const e of this.core.takeEvents())this.emit(e.type,{...e,semanticSourcePhase:e.phase??this.core.phase,localPrototypeOnly:true});}
 commitWorker(){
  if(this.core.workerHelped)return false;
  this.core.workerHelped=true;this.core.phase='M14.P01';this.core.done.add('worker');this.core.award('worker_assisted',120);this.emit('worker-assisted-lower',{semanticSourcePhase:'M14.P01',choice:SOURCE_CHOICES.M14.id,physicalControllerVerified:false});return true;
 }
 interact(){
  if(!this.active||this.core.paused||this.hop||this.landLock>0)return false;
  if(this.lower){
   if(this.lower.state!=='worker-ready')return false;const worker=this.bundle.lower.worker;
   if(this.hero.pos.distanceTo(vec(worker))>.12||!this.hero.grounded)return false;
   if(!this.lower.assist())return false;this.commitWorker();return true;
  }
  const ok=this.core.interact();this.forwardCoreEvents();return ok;
 }
 choose(flag){if(!this.active||this.lower||this.hop||this.landLock>0)return false;const ok=this.core.choose(flag);this.forwardCoreEvents();return ok;}
 bypassLower(reason){
  if(!this.lower)return false;this.lower=null;this.core.selectRoute('upper');this.neutralRequired=true;clearStockInput(this.input);this.updateActor(this.core.snapshot().position,true);this.emit('lower-safe-upper-fallback',{reason});return true;
 }
 beginHop(input){
  if(!this.hopEnabled||(this.movement&&Math.abs(Math.atan2(Math.sin(this.movement.yaw-Math.PI),Math.cos(this.movement.yaw-Math.PI)))>.12)||this.lower||this.hop||this.landLock>0||this.neutralRequired||input.move<.2||!this.hero.grounded)return false;
  const plan=hopPlan(this.bundle.world,this.core);
  if(!plan||!verifyHop(this.bundle.sampler,this.bundle.world,plan,this.movementEnabled?.65:.55)){this.emit('hop-blocked',{reason:'upper route headroom/support or story gate'});return false;}
  this.hop=plan;this.core.clearInput();this.bundle.hopActor.play('HopAir');this.emit('hop-start',{height:HOP.height,distance:HOP.distance,animation:'HopAir original authored clip'});return true;
 }
 hopStep(){
  const p=this.hop,t=Math.min(HOP.duration,p.t+STEP),q=hopPosition(this.bundle.world,p,t),land=q.u>=1-1e-8;
  // Real authored deck contact and head clearance rechecked throughout arc. No free air motion.
  const f=this.bundle.sampler.floor({...q,y:q.groundY},.30);
  if(!f||f.edgeFallback||Math.abs(f.y-q.groundY)>.026||!this.bundle.sampler.bodyClear(q,HOP.clearance)||(land&&!checkHopSample(this.bundle.sampler,q,true,this.movementEnabled?.65:.55))){
   this.hop=null;this.landLock=0;this.bundle.hopActor.play('Idle');this.core.recover('unsupported hop footprint');this.neutralRequired=true;this.emit('hop-recovery',{reason:'runtime support or clearance changed'});return;
  }
  p.t=t;this.core.elapsed+=STEP;this.hero.pos.set(q.x,q.y,q.z);this.hero.yaw=Math.PI;this.hero.grounded=false;if(this.hero.vel?.set)this.hero.vel.set(0,0,0);
  if(land){this.core.s=q.s;this.core.position=this.bundle.world.line.pose(q.s);this.updateActor(this.core.position,false,false);this.hop=null;this.hopCount++;this.landLock=this.bundle.hopActor.landDuration;this.bundle.hopActor.play('LandContact');this.emit('hop-landed',{groundY:this.hero.pos.y,animation:'LandContact',noReward:true});}
 }
 tick(dt,injected){
  if(!this.active)return null;
  const raw=injected??readStockInput(this.input,this.hopEnabled);let input={move:finite(raw.move)?clamp(raw.move,-1,1):0,run:!!raw.run,quiet:!!raw.quiet};if(this.movementEnabled&&input.move<0&&!this.lower)input.run=false;
  if(this.core.paused){clearStockInput(this.input);return this.snapshot();}
  if(this.neutralRequired){if(Math.abs(input.move)<.05&&!raw.action&&!raw.jump)this.neutralRequired=false;else input={move:0,run:false,quiet:false};}
  if((Math.abs(raw.lookDX||0)>0||Math.abs(raw.lookDY||0)>0)&&!this.neutralRequired){const current=this.orbit??{yaw:this.hero.yaw,pitch:-.18};this.orbit=orbitStep(current.yaw,current.pitch,raw.lookDX,raw.lookDY);}
  const jump=!!raw.jump&&!this.jumpHeld&&!this.neutralRequired;this.jumpHeld=!!raw.jump;
  const act=!!raw.action&&!this.actionHeld&&!this.neutralRequired;this.actionHeld=!!raw.action;if(act)this.interact();
  try{
   if(jump)this.beginHop(input);
   if(finite(dt)&&dt>0)this.acc+=Math.min(.1,dt);
   while(this.acc+1e-9>=STEP){
    this.acc=Math.max(0,this.acc-STEP);
    // Exact physical contact is sampled at every fixed step, not only render FPS:
    // a 0.11m trim must not be skipped at a low display rate.
    const before=this.hero.pos.clone(),turning=this.movement&&!this.hop&&this.landLock<=0&&this.movement.turning(this.core,this.lower,input,STEP);
    if(turning){this.core.elapsed+=STEP;}
    else if(this.hop){this.hopStep();}
    else if(this.landLock>0){this.landLock=Math.max(0,this.landLock-STEP);this.core.elapsed+=STEP;}
    else if(this.lower){this.lower.advance(STEP,input);this.updateActor(this.lower.position,false,false,false);if(this.lower.state==='complete'){this.lower=null;this.core.selectRoute('upper');this.neutralRequired=true;clearStockInput(this.input);input={move:0,run:false,quiet:false};this.emit('lower-returned-to-upper');}}
    else{this.core.setInput(input);this.core.advance(STEP);this.updateActor(this.core.snapshot().position,false,false,false);this.forwardCoreEvents();}
    if(this.movement){this.movement.update({hero:this.hero,before,core:this.core,lower:this.lower,input,dt:STEP,hop:this.hop,landLock:this.landLock,sampler:this.bundle.sampler,ext:this.bundle.ext,turning});}
    else if(this.bundle.hopActor){const m=this.bundle.hopActor;if(!this.hop&&this.landLock<=0&&m.current!=='LandContact')m.play(Math.abs(input.move)>.05&&(this.lower||this.core.state==='walk')?'Walk':'Idle');else if(this.landLock<=0&&!this.hop&&m.current==='LandContact')m.play('Idle');m.pose(this.hero,STEP);}
   }
   // Preflight sampled 1.75m centerline clearance for static scene. Recheck current visual clearance once per rendered frame.
   if(!this.hop&&!this.bundle.sampler.bodyClear({x:this.hero.pos.x,y:this.hero.pos.y,z:this.hero.pos.z}))throw Error('current route clearance unavailable '+JSON.stringify(this.hero.pos.toArray()));
   this.updateCamera(false,dt);
   return this.snapshot();
  }catch(e){
   if(this.lower){try{this.bypassLower('geometry contact failure: '+e.message);return this.snapshot();}catch{}}
   this.stop('runtime-fallback');return {active:false,reason:e.message,fallback:'legacy-unchanged'};
  }
 }
 setReducedMotion(v){this.reducedMotion=!!v;if(this.core)this.core.setReducedMotion(v);}
 setAssist(v){if(this.core)this.core.setAssist(v);}
 pause(v){if(!this.active)return;this.core.setPaused(v);this.lower?.setPaused(v);this.acc=0;this.neutralRequired=true;this.actionHeld=false;this.jumpHeld=false;clearStockInput(this.input);}
 recover(){if(!this.active||this.core.paused)return false;this.orbit=null;this.hop=null;this.landLock=0;this.bundle.hopActor?.play('Idle');this.neutralRequired=true;clearStockInput(this.input);if(this.lower)return this.bypassLower('manual recovery');const ok=this.core.recover();this.forwardCoreEvents();return ok;}
 restart(){if(!this.active)return false;this.orbit=null;this.core.reset();this.lower=null;this.hop=null;this.landLock=0;this.hopCount=0;this.jumpHeld=false;this.bundle.hopActor?.clear();this.bundle.hopActor?.play('Idle');this.acc=0;this.contactStats={minY:Infinity,maxY:-Infinity,nodes:new Set(),edgeFallbacks:0};this.neutralRequired=true;this.actionHeld=false;this.localEvents=[];clearStockInput(this.input);this.updateActor(this.core.snapshot().position,true);this.bundle.hopActor?.pose(this.hero,0);if(this.movementEnabled)this.movement=new ChoirMovement(this.bundle.hopActor,this.hero);return true;}
 snapshot(){if(!this.active)return {active:false};return {active:true,mode:this.mode,sourcePhase:EPISODES[this.mode].source,core:this.core.snapshot(),lower:this.lower?{state:this.lower.state,position:this.lower.position,progress:this.lower.s,worker:this.lower.worker,ladderEnabled:false}:null,actualHeroPosition:this.hero.pos.toArray(),hop:this.hop?{...this.hop}:null,hopCount:this.hopCount??0,landingLock:this.landLock??0,hopEnabled:!!this.hopEnabled,movementEnabled:!!this.movementEnabled,movement:this.movement?.snapshot()??null,actualAnimation:this.bundle.hopActor?.current??null,actualGrounded:this.hero.grounded,contactStats:{minY:this.contactStats.minY,maxY:this.contactStats.maxY,nodes:[...this.contactStats.nodes],edgeFallbacks:this.contactStats.edgeFallbacks},noLegacyRewards:true};}
 takeEvents(){const e=this.localEvents.slice();this.localEvents.length=0;return e;}
 stop(reason='explicit exit'){
  ++this.generation;this.busy=false;this.active=false;clearStockInput(this.input);
  if(this.bundle)try{this.bundle.dispose();}catch{}if(this.restoreActor)try{this.restoreActor();}catch{}
  if(this.lease)try{this.lease.release({reason,legacyUnchanged:true});}catch{}
  this.bundle=null;this.restoreActor=null;this.lease=null;this.core=null;this.lower=null;this.hop=null;this.landLock=0;this.movement=null;return {active:false,reason,legacyUnchanged:true};
 }
}
