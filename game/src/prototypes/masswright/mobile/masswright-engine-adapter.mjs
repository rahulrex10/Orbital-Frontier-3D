import {HUMAN_ASSETS,verifyHumanAsset} from '../../../verrinHumanFamily.js';
// Engine-facing opt-in fictional M11 traversal. No actual stock game.js changes or legacy reward authority.
import * as T from 'three';
import {M11_HASHES} from './m11AssetHashes.mjs';
import {selectArtRevision} from '../../../artRevision.js';
import {makeRoute,MasswrightTraversal,insideLedge,FIXED_STEP,PHASES} from './masswright-traversal.mjs';
import {bindOrbitalScene,bindActor,applyActorPosition,respondToEvents} from './masswright-visual.mjs';
export const MASSWRIGHT_FLAG='masswrightRoute';
export const M11_SOURCE=Object.freeze({missionIdx:10,phaseIdx:1,phaseType:'boss',source:'M11.P01',proposal:'floating_rock_traversal_masswright_encounter'});
const finite=Number.isFinite,clean=x=>finite(x)?Math.max(-1,Math.min(1,x)):0,vec=p=>new T.Vector3(p.x,p.y,p.z);
export function selectMasswrightEpisode(search,missionIdx,phaseIdx,phaseType){return new URLSearchParams(search).get(MASSWRIGHT_FLAG)==='1'&&missionIdx===10&&phaseIdx===1&&phaseType==='boss';}
const assets=Object.keys(M11_HASHES),models=['orbital_m11_mobile.glb','orbital_collision_proxies.glb','Verrin_v002_PosePreview.glb','masswright_character_base.glb','masswright_orbit_stones.glb'];
function bytes(v){if(v instanceof ArrayBuffer)return new Uint8Array(v);if(ArrayBuffer.isView(v))return new Uint8Array(v.buffer,v.byteOffset,v.byteLength);throw Error('invalid binary asset');}
async function verify(n,x,subtle){const b=bytes(x),a=M11_HASHES[n];if(!a||b.byteLength!==a.bytes||!subtle)throw Error('M11 missing asset length/hash '+n);const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),e=>e.toString(16).padStart(2,'0')).join('');if(h!==a.sha256)throw Error('M11 asset hash mismatch '+n);return b;}
function dispose(root,seen=new Set()){
 if(!root)return;try{root.removeFromParent();}catch{}const one=r=>{if(r&&!seen.has(r)){seen.add(r);try{r.dispose?.();}catch{}}};try{root.traverse(o=>{one(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){for(const v of Object.values(m))if(v?.isTexture)one(v);one(m);}if(o.isSkinnedMesh)one(o.skeleton);});}catch{}
}
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
function surfaceProbe(route,world,collision){
 const visibleMeshes=[];world.scene.traverseVisible(o=>{if(o.isMesh)visibleMeshes.push(o);});
 const floors=route.ledges.map(l=>{let n=collision.getObjectByName(l.id);if(!n)throw Error('missing M11 ledge collision '+l.id);return n;});
 const ray=new T.Raycaster();
 function hit(p,dir,objects,far,recursive=true){ray.set(p,dir);ray.far=far;return ray.intersectObjects(objects,recursive)[0]||null;}
 function floor(index,p){const l=route.ledges[index];if(!l||!insideLedge(l,p,route.radius))return null;const h=hit(vec(p).add(new T.Vector3(0,.42,0)),down,[floors[index]],.65);return h?{y:h.point.y,node:h.object.name}:null;}
 function clearance(p){return !hit(vec(p).add(new T.Vector3(0,.14,0)),up,visibleMeshes,1.70,false);}
 function camera(target,wanted){const d=wanted.clone().sub(target),len=d.length();if(len<.2)return wanted.clone();const h=hit(target,d.clone().normalize(),visibleMeshes,len,false);return h?target.clone().addScaledVector(d.normalize(),Math.max(.18,h.distance-.18)):wanted.clone();}
 const rayProof=[];for(const [i,l] of route.ledges.entries()){
  const b=new T.Box3().setFromObject(floors[i],true),c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3());
  if(Math.abs(c.x-l.x)>.02||Math.abs(c.z-l.z)>.02||Math.abs(b.max.y-l.y)>.02||Math.abs(d.x-2*l.halfX)>.03||Math.abs(d.z-2*l.halfZ)>.03)throw Error('ledge bounds mismatch '+l.id);
  for(const [x,z] of [[0,0],[l.halfX-.5,0],[-l.halfX+.5,0],[0,l.halfZ-.5],[0,-l.halfZ+.5]]){
   const p={x:l.x+x,y:l.y,z:l.z+z},a=floor(i,p),v=hit(vec(p).add(new T.Vector3(0,2,0)),down,[world.visibleLedges[i]],2.25);
   if(!a||!v||Math.abs(a.y-v.point.y)>.05)throw Error('M11 actual landing support mismatch '+l.id);
   rayProof.push({ledge:i,x:p.x,z:p.z,visualY:v.point.y,proxyY:a.y});
  }
 }
 // Only verify central intended scripted path against visible geometry. Airborne drift checked at runtime as clearance smoke,
 // never assert swept capsule or real physics. If route blocked source remains untouched.
 const sim=new MasswrightTraversal(route),airChecks=[];
 for(let i=1;i<4;i++){sim.select(i);sim.startHop();while(sim.state==='airborne'){
   sim.advance(1/60);const p=sim.snapshot().position;
   if(sim.state==='airborne'){if(!clearance(p))throw Error('M11 central hop obstructed '+i);airChecks.push({to:i,fraction:sim.flight.t/sim.flight.duration});}
  }if(sim.current!==i)throw Error('M11 central route miss');if(i<3)sim.interact();
 }
 return {floor,clearance,camera,rayProof,airChecks,visibleMeshes};
}
async function compile(loaded,raw){
 const manifest=JSON.parse(new TextDecoder().decode(raw.orbital_asset_manifest_json)),route=makeRoute(manifest);
 const [environment,collision,playerGLTF,guardianGLTF,stones]=loaded;
 const world=bindOrbitalScene(environment,route),player=bindActor(playerGLTF,['Idle','LandContact','Walk','Turn']),guardian=bindActor(guardianGLTF,['Idle','FieldGesture']);
 const probe=surfaceProbe(route,world,collision.scene);
 const relayNodes=[1,2].map(i=>{const o=world.scene.getObjectByName('Anchor_'+i);if(!o)throw Error('missing actual relay Anchor_'+i);const p=o.getWorldPosition(new T.Vector3());const source=manifest.scene.proxies.find(x=>x.name==='COL_Beacon_'+i);if(!source||Math.abs(p.x-source.center_xyz_m[0])>.03||Math.abs(p.z+source.center_xyz_m[1])>.03)throw Error('relay anchor mismatch '+i);return {index:i,node:o.name,position:p};});
 const group=new T.Group();group.name='M11_Masswright_OptIn';group.add(world.scene,player.scene,guardian.scene,stones.scene);group.updateMatrixWorld(true);
 const count=g=>{let triangles=0,primitives=0;g.traverseVisible(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return{triangles,primitives};};
 return {route,world,player,guardian,stones:stones.scene,group,collision:collision.scene,probe,relays:relayNodes,stats:{landingRays:probe.rayProof.length,centralAirClearanceSamples:probe.airChecks.length,environment:count(world.scene),allVisible:count(group),hiddenOriginalBridges:world.hiddenBridges,hiddenDecorCount:world.hiddenDecor.length,relays:relayNodes.map(x=>({index:x.index,node:x.node,position:x.position.toArray()}))},disposed:false,dispose(){if(this.disposed)return;this.disposed=true;try{player.reset();}catch{}try{guardian.reset();}catch{}const seen=new Set();dispose(group,seen);dispose(collision.scene,seen);}};
}
export async function loadMasswrightBundle({fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=18000,search='',human=false,signal}){
 if(typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!finite(timeoutMs)||timeoutMs<=0)throw Error('invalid M11 loader');
 const controller=new AbortController(),seen=new Set();let expired=false,timer,abort,loaded=[];
 function cleanup(){for(const g of loaded)dispose(g.scene,seen);loaded=[];}
 const timeout=new Promise((_,rej)=>{abort=()=>{expired=true;controller.abort();cleanup();rej(Error('M11 asset timeout or cancellation'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(abort,timeoutMs);});
 const work=(async()=>{const revision=await selectArtRevision('M11',{search,fetchAsset,subtle,signal:controller.signal});if(expired)throw Error('expired M11 revision');const raw={};for(const n of assets){const b=human&&n==='Verrin_v002_PosePreview.glb'?await verifyHumanAsset('pose',await fetchAsset(HUMAN_ASSETS.pose.name,controller.signal),subtle):revision?.get(n)??await verify(n,await fetchAsset(n,controller.signal),subtle);if(expired)throw Error('expired M11 fetch');raw[n.replaceAll('.','_')]=b;}
  for(const n of models){const b=raw[n.replaceAll('.','_')],g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(expired){dispose(g.scene,seen);throw Error('expired M11 parse');}loaded.push(g);}
  const result=await compile(loaded,raw);result.stats.visualRevision=revision?'v003':'v002';loaded=[];return result;
 })();
 try{return await Promise.race([work,timeout]);}catch(e){expired=true;controller.abort();cleanup();throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
function clearInput(i){if(!i)return;try{i.clearHeld?.();}catch{}i.keys?.clear?.();i.pressed?.clear?.();i.fireIds?.clear?.();for(const k of ['moveX','moveY','lookDX','lookDY','flick'])if(k in i)i[k]=0;for(const k of ['cruise','sprint','fireHeld','heavyHeld','aimHeld','padFire','padAim','padHeavy','padSprint'])if(k in i)i[k]=false;if(i._stick){i._stick.x=0;i._stick.y=0;i._stick.id=null;}}
function stockInput(i){const out={x:clean(i?.moveX),z:-clean(i?.moveY),hop:!!i?.pressed?.has?.('jump'),jet:!!i?.pressed?.has?.('dash'),interact:!!(i?.pressed?.has?.('confirm')||i?.pressed?.has?.('melee'))};i?.pressed?.clear?.();return out;}
function capture(hero,camera){const p=hero.pos.clone(),vel=hero.vel?.clone?.(),yaw=hero.yaw,grounded=hero.grounded,cp=camera?.position?.clone(),cq=camera?.quaternion?.clone(),cu=camera?.up?.clone();return()=>{hero.pos.copy(p);if(vel&&hero.vel)hero.vel.copy(vel);hero.yaw=yaw;hero.grounded=grounded;if(cp){camera.position.copy(cp);camera.quaternion.copy(cq);camera.up.copy(cu);}};}
export class MasswrightEngineAdapter{
 constructor({scene,hero,camera,input,host,onEvent=()=>{},reducedMotion=false,assist=true}){
  if(!scene?.add||!hero?.pos?.copy||!host?.claimExclusive)throw Error('M11 needs exclusive engine host');
  Object.assign(this,{scene,hero,camera,input,host,onEvent,reducedMotion,assist,active:false,busy:false,generation:0,acc:0,events:[],neutralRequired:true,actions:{hop:false,jet:false,interact:false}});
 }
 async start(context,opts){
  if(!selectMasswrightEpisode(context.search,context.missionIdx,context.phaseIdx,context.phaseType)||this.active||this.busy)return {active:false,reason:'default-off-or-running'};
  this.busy=true;const gen=++this.generation;let bundle,lease,restore;
  try{
   this.loadAbort=new AbortController();bundle=await loadMasswrightBundle({...opts,signal:this.loadAbort.signal});if(gen!==this.generation){bundle.dispose();return {active:false,reason:'cancelled'};}
   restore=capture(this.hero,this.camera);
   lease=await this.host.claimExclusive({sourcePhase:M11_SOURCE.source,proposal:M11_SOURCE.proposal,proposed:true,noLegacyRewards:true,ownsPlayerVisual:true,hideLegacyActorVisual:true});
   if(!lease||typeof lease.release!=='function')throw Error('M11 exclusive lease declined');
   if(gen!==this.generation){bundle.dispose();const staleLease=lease;lease=null;try{staleLease.release({reason:'cancelled',legacyUnchanged:true});}catch{}return {active:false,reason:'cancelled'};}
   this.scene.add(bundle.group);this.bundle=bundle;this.lease=lease;this.restore=restore;this.sim=new MasswrightTraversal(bundle.route,{reducedMotion:this.reducedMotion,assist:this.assist,resolution:!!context.resolution});
   this.active=true;this.busy=false;this.acc=0;this.events=[];this.contactNodes=new Set();this.contacts=0;this.lastSupportFault=null;this.neutralRequired=true;this.actions={hop:false,jet:false,interact:false};clearInput(this.input);
   if(this.sim.resolution){bundle.relayMarkers=[];for(const [i,p] of [...bundle.relays.map(r=>[r.index,r.position]),[3,new T.Vector3(bundle.route.ledges[3].x,bundle.route.ledges[3].y,bundle.route.ledges[3].z)]]){const l=bundle.route.ledges[i],ring=new T.Mesh(new T.RingGeometry(.72,.84,24),new T.MeshBasicMaterial({color:0xc8a65f,side:T.DoubleSide}));ring.name='M11_Relay_Status_'+i;ring.rotation.x=-Math.PI/2;ring.position.set(p.x,l.y+.04,p.z);bundle.group.add(ring);bundle.relayMarkers.push({i,ring});}const field=new T.Mesh(new T.RingGeometry(1.28,1.36,40),new T.MeshBasicMaterial({color:0xc8a65f,side:T.DoubleSide}));field.name='M11_Field_Window_Status';field.rotation.x=-Math.PI/2;field.visible=false;bundle.group.add(field);bundle.fieldMarker=field;}
   bundle.player.play('Idle');bundle.guardian.play('Idle');if(!this.positionActor(true))throw Error('M11 initial ledge missing contact');this.renderActor(0,true);
   return {active:true,stats:bundle.stats};
  }catch(e){if(bundle)bundle.dispose();if(lease)try{lease.release({reason:'setup-failure',legacyUnchanged:true});}catch{}else try{this.host.rollbackFailedClaim?.({reason:e.message});}catch{}if(gen!==this.generation)return{active:false,reason:'cancelled'};if(restore)restore();clearInput(this.input);this.active=false;this.busy=false;this.bundle=null;this.lease=null;this.restore=null;return {active:false,reason:e.message,fallback:'legacy-unchanged'};}
 }
 emit(e){const out={...e,sourcePhase:M11_SOURCE.source,proposed:true,localPrototypeOnly:true,noLegacyRewards:true};this.events.push(out);try{this.onEvent(out);}catch{}}
 eventPump(){const es=this.sim.takeEvents();respondToEvents(this.bundle.player,this.bundle.guardian,es);for(const e of es){if(['recovering','recovered','landed','resonance-resolved'].includes(e.type)){this.neutralRequired=true;clearInput(this.input);}this.emit(e);}}
 select(index){if(!this.active)return false;const b=this.sim.select(index);this.eventPump();return b;}
 hop(){if(!this.active)return false;const b=this.sim.startHop();this.eventPump();return b;}
 jet(){if(!this.active)return false;const b=this.sim.jetHop();this.eventPump();return b;}
 interact(){
  if(!this.active||this.sim.paused||this.sim.state!=='grounded'||!this.hero.grounded)return false;
  const i=this.sim.current;if(i===1||i===2){const a=this.bundle.relays.find(x=>x.index===i);if(!a||Math.hypot(this.hero.pos.x-a.position.x,this.hero.pos.z-a.position.z)>(this.sim.resolution?1.65:3.15)||(this.sim.resolution&&!this.bundle.probe.floor(i,this.sim.pos))){this.emit({type:'approach-verified-relay',node:a?.node});return false;}}
  if(this.sim.resolution&&i===3){const g=this.bundle.route.guardian;if(Math.hypot(this.hero.pos.x-g.x,this.hero.pos.z-g.z)>2.8||!this.bundle.probe.floor(i,this.sim.pos)){this.emit({type:'approach-guardian'});return false;}}
  const b=this.sim.interact();this.eventPump();return b;
 }
 recover(reason='manual'){if(!this.active)return false;const b=this.sim.requestRecovery(reason);this.eventPump();return b;}
 positionActor(snap=false){
  const s=this.sim.snapshot(),p=s.position;
  if(s.state==='grounded'||s.state==='resolved'){
   // Keep a minimal personal-space buffer around original guardian on last ledge: no character overlap intended.
   if(s.current===3){const g=this.bundle.route.guardian,dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);if(d<.83){const ux=d>.001?dx/d:0,uz=d>.001?dz/d:1;this.sim.pos.x=g.x+ux*.83;this.sim.pos.z=g.z+uz*.83;p.x=this.sim.pos.x;p.z=this.sim.pos.z;}}
   if(this.sim.resolution&&(s.current===1||s.current===2)){const a=this.bundle.relays.find(x=>x.index===s.current)?.position;if(a){const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);if(d<.95){const ux=d>.001?dx/d:1,uz=d>.001?dz/d:0;this.sim.pos.x=a.x+ux*.95;this.sim.pos.z=a.z+uz*.95;p.x=this.sim.pos.x;p.z=this.sim.pos.z;}}}
   const f=this.bundle.probe.floor(s.current,p);if(!f){if(this.sim.state==='resolved'||this.lastSupportFault===s.current)throw Error('M11 recovered checkpoint remains unsupported: '+s.current);this.lastSupportFault=s.current;this.recover('missing landing proxy contact');return false;}
   this.lastSupportFault=null;
   this.hero.pos.set(p.x,f.y,p.z);this.hero.grounded=true;this.contacts++;this.contactNodes.add(f.node);
  }else{
   this.hero.pos.set(p.x,p.y,p.z);this.hero.grounded=false;
   if(s.state==='airborne'&&!this.bundle.probe.clearance(p)){this.recover('visible obstacle clearance');return false;}
  }
  if(this.hero.vel?.set)this.hero.vel.set(0,0,0);
  const dst=this.bundle.route.ledges[s.flight?.to??s.selected];if(dst){const dx=dst.x-p.x,dz=dst.z-p.z;if(Math.hypot(dx,dz)>.05)this.hero.yaw=Math.atan2(dx,dz);}
  return true;
 }
 renderActor(dt=0,snap=false){
  const st=this.sim.snapshot(),p={...st.position,x:this.hero.pos.x,y:this.hero.pos.y,z:this.hero.pos.z};
  applyActorPosition(this.bundle.player,this.bundle.guardian,{...st,position:p},this.bundle.route);
  for(const {i,ring} of this.bundle.relayMarkers||[]){const active=i===3?st.thirdRelay:st.activated.includes(i),scanned=st.scanned.includes(i);ring.material.color.setHex(active?0x83c79d:scanned?0x78aebf:0xc8a65f);}
  if(this.bundle.fieldMarker){const ring=this.bundle.fieldMarker,l=this.bundle.route.ledges[st.current];ring.visible=st.state==='grounded'&&st.current>0&&st.current<3&&st.activated.includes(st.current)&&st.selected>st.current;ring.position.set(l.x,l.y+.045,l.z);ring.material.color.setHex(st.fieldOpen?0x83c79d:0xc8a65f);}
  this.bundle.stones.position.set(this.bundle.route.guardian.x,this.bundle.route.guardian.y+.10,this.bundle.route.guardian.z);this.bundle.stones.rotation.y=this.reducedMotion?0:.25*Math.sin(st.fieldPhase*2*Math.PI);
  if(!st.paused){this.bundle.player.update(dt);this.bundle.guardian.update(dt);}
  if(this.camera){const target=this.hero.pos.clone().add(new T.Vector3(0,1.18,0)),wanted=target.clone().add(new T.Vector3(2.25,2.8,5.6));
   const safe=this.bundle.probe.camera(target,wanted);if(snap||this.reducedMotion)this.camera.position.copy(safe);else this.camera.position.lerp(safe,.23);this.camera.position.copy(this.bundle.probe.camera(target,this.camera.position));this.camera.up.set(0,1,0);this.camera.lookAt(target.clone().add(new T.Vector3(0,0,-1.1)));}
 }
 tick(dt,injected){
  if(!this.active)return null;if(this.sim.paused){clearInput(this.input);return this.snapshot();}
  const raw=injected??stockInput(this.input);let x=clean(raw.x),z=clean(raw.z);
  if(this.neutralRequired){if(Math.abs(x)<.05&&Math.abs(z)<.05&&!raw.hop&&!raw.jet&&!raw.interact)this.neutralRequired=false;else{x=0;z=0;}}
  const edges={hop:!!raw.hop&&!this.actions.hop&&!this.neutralRequired,jet:!!raw.jet&&!this.actions.jet&&!this.neutralRequired,interact:!!raw.interact&&!this.actions.interact&&!this.neutralRequired};
  this.actions={hop:!!raw.hop,jet:!!raw.jet,interact:!!raw.interact};
  try{
   if(edges.hop)this.hop();if(edges.jet)this.jet();if(edges.interact)this.interact();
   if(finite(dt)&&dt>0)this.acc+=Math.min(.1,dt);
   while(this.acc+1e-9>=FIXED_STEP){this.acc=Math.max(0,this.acc-FIXED_STEP);this.sim.setInput(this.neutralRequired?0:x,this.neutralRequired?0:z);this.sim.advance(FIXED_STEP);this.eventPump();this.positionActor();}
   // The existing Verrin preview has no dedicated jet-hop clip; Idle in air, actual LandContact on landing.
   if(this.sim.state==='grounded'&&this.bundle.player.current!=='LandContact')this.bundle.player.play(Math.abs(x)+Math.abs(z)>.08&&!this.neutralRequired?'Walk':'Idle');
   this.renderActor(finite(dt)?Math.min(.1,dt):0);return this.snapshot();
  }catch(e){this.stop('runtime-fallback');return {active:false,reason:e.message,fallback:'legacy-unchanged'};}
 }
 pause(v){if(!this.active)return;this.sim.setPaused(v);this.acc=0;this.neutralRequired=true;this.actions={hop:false,jet:false,interact:false};clearInput(this.input);}
 setReducedMotion(v){this.reducedMotion=!!v;this.sim?.setReducedMotion(v);}
 setAssist(v){this.assist=!!v;this.sim?.setAssist(v);}
 skipResolution(){if(!this.active)return false;const ok=this.sim.skipResolution();this.eventPump();return ok;}
 restart(){if(!this.active)return false;if(this.sim.resolution){if(this.sim.completed)return false;this.sim.setPaused(false);if(this.sim.state!=='recovering')this.sim.requestRecovery('retry current active anchor');this.eventPump();this.neutralRequired=true;this.actions={hop:false,jet:false,interact:false};this.acc=0;clearInput(this.input);return true;}this.sim.reset();this.bundle.player.reset();this.bundle.guardian.reset();this.bundle.player.play('Idle');this.bundle.guardian.play('Idle');this.neutralRequired=true;this.actions={hop:false,jet:false,interact:false};this.acc=0;this.contacts=0;this.contactNodes.clear();this.lastSupportFault=null;this.events=[];clearInput(this.input);this.positionActor(true);this.renderActor(0,true);return true;}
 snapshot(){if(!this.active)return {active:false};return {active:true,sourcePhase:M11_SOURCE.source,proposal:M11_SOURCE.proposal,core:this.sim.snapshot(),actualHero:this.hero.pos.toArray(),grounded:this.hero.grounded,physicalContacts:this.contacts,contactNodes:[...this.contactNodes],animations:{verrin:this.bundle.player.current,masswright:this.bundle.guardian.current,verrinStarted:[...this.bundle.player.started],masswrightStarted:[...this.bundle.guardian.started]},noLegacyRewards:true};}
 takeEvents(){const e=this.events.slice();this.events.length=0;return e;}
 stop(reason='explicit exit'){++this.generation;try{this.loadAbort?.abort();}catch{}this.loadAbort=null;this.active=false;this.busy=false;clearInput(this.input);if(this.bundle)this.bundle.dispose();if(this.restore)try{this.restore();}catch{}if(this.lease)try{this.lease.release({reason,legacyUnchanged:true});}catch{}this.bundle=null;this.lease=null;this.restore=null;this.sim=null;return {active:false,reason,legacyUnchanged:true};}
}
