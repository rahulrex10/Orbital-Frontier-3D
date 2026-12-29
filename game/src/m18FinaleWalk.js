/** Post-source M18 physical approach and peaceful release. Never replaces the source boss or its result. */
import * as T from 'three';
import {mountPostFinale,canStartPostFinale,canStartNonlethalFinale,CHANNELS} from './finalePostRuntime.js';
import {buildSurfaceSampler} from './prototypes/onfoot/runtime/onfoot-engine-adapter.mjs';
import {bindActor} from './prototypes/masswright/mobile/masswright-visual.mjs';
import {M11_HASHES} from './prototypes/masswright/mobile/m11AssetHashes.mjs';
import {HUMAN_ASSETS} from './verrinHumanFamily.js';
export const FLAG='m18FinaleWalk';
export const POINTS=Object.freeze([[-.65,12],[.65,6],[-.65,1],[.65,-1.8],[-.75,9],[0,15]]);
const safe=f=>{try{f();}catch{}},v=(x,y,z)=>new T.Vector3(x,y,z),STEP=1/60;
export function m18WalkEnabled(search){const q=new URLSearchParams(search);return q.get('m18Finale')==='1'&&q.get(FLAG)==='1';}
export function m18WalkInput(i){const has=k=>i.pressed?.has(k)??false;return{x:Number.isFinite(i.moveX)?i.moveX:0,z:Number.isFinite(i.moveY)?i.moveY:0,lookX:Number.isFinite(i.lookDX)?i.lookDX:0,lookY:Number.isFinite(i.lookDY)?i.lookDY:0,action:has('confirm')||has('melee'),assist:has('lock'),jump:has('jump'),skip:has('dash'),pause:has('pause'),held:!!(i.firing||i.aim||i.heavyHeld||i.padHeavy)};}
function collect(root){const all=new Set();safe(()=>root.traverse(o=>{for(const x of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(x)all.add(x);}));return all;}
function dispose(root){if(!root)return;safe(()=>root.removeFromParent());for(const x of collect(root))safe(()=>x.dispose?.());safe(()=>root.clear());}
export function makeM18Surface(visual,collision){
 visual.updateMatrixWorld(true);collision.updateMatrixWorld(true);const floors=[];collision.traverse(o=>{if(o.isMesh&&/^COL_Wayfinder_Walk_/.test(o.name))floors.push(o);});if(floors.length!==5)throw Error('M18 floor count');
 const sampler=buildSurfaceSampler(floors,visual),ray=new T.Raycaster(),cache=new Map();
 function pose(x,z){if(!(x>=-1&&x<=1&&z>=-5&&z<=17))return null;const k=x.toFixed(4)+','+z.toFixed(4);if(cache.has(k))return cache.get(k)?.clone()??null;
 const f=sampler.floor({x,y:1,z},.25);let p=null;if(f&&Math.abs(f.y-1)<.02){const q=v(x,f.y,z);if(sampler.bodyClear(q,1.65)&&[[.28,0],[-.28,0],[0,.28],[0,-.28]].every(([dx,dz])=>{const n=sampler.floor({x:x+dx,y:1,z:z+dz},.25);return n&&Math.abs(n.y-q.y)<.04;})){
 let clear=true;for(const h of [.3,.8,1.45])for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){ray.set(v(x,q.y+h,z),v(Math.cos(angle),0,Math.sin(angle)));ray.far=.28;if(ray.intersectObject(visual,true).length)clear=false;}if(clear)p=q;}}
 if(cache.size>16000)cache.clear();cache.set(k,p);return p?.clone()??null;
 }return{pose,camera:sampler.camera,floors:floors.length};
}
export function validateM18Walk(surface){let checks=0;for(let z=-5;z<=17+.00001;z+=.1)for(const x of [-1,-.5,0,.5,1]){if(!surface.pose(x,Math.min(17,z)))throw Error('M18 path clearance '+x+' '+z);checks++;}return checks;}
function makeStations(){
 const group=new T.Group(),stations=[],palette={wait:0x9b927c,near:0xe2c17c,aligned:0x7ebaa4,locked:0x4b9b8c};
 for(let i=0;i<3;i++){
  const [x,z]=POINTS[i],base=new T.Mesh(new T.CylinderGeometry(.21,.29,.66,8),new T.MeshStandardMaterial({color:0x4e555b,roughness:.85}));base.position.set(x<0?-1.38:1.38,1.33,z);
  const face=new T.Group();face.position.set(base.position.x,1.83,z);face.rotation.y=x<0?Math.PI/2:-Math.PI/2;
  const rim=new T.Mesh(new T.TorusGeometry(.23,.045,6,20),new T.MeshStandardMaterial({color:palette.wait,roughness:.65}));face.add(rim);
  const dial=new T.Group();const hand=new T.Mesh(new T.BoxGeometry(.055,.23,.055),new T.MeshBasicMaterial({color:0xd7bc80}));hand.position.y=.1;dial.add(hand);face.add(dial);
  // Stable physical reference notch, no flashing/glow or fabricated source technology.
  const ref=new T.Mesh(new T.BoxGeometry(.085,.09,.07),new T.MeshBasicMaterial({color:0xd8ddd0}));ref.position.y=.28;face.add(ref);group.add(base,face);stations.push({rim,dial});
 }
 const marker=new T.Mesh(new T.RingGeometry(.31,.40,24),new T.MeshBasicMaterial({color:palette.near,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;group.add(marker);
 return {group,marker,stations,palette};
}
export class M18WalkInteraction{
 constructor({controller,actor,surface,view,stations,token,nonlethal=false}){Object.assign(this,{controller,actor,surface,view,stations,token,nonlethal});this.resolutionTicket=null;this.resolutionConsumed=false;this.p=surface.pose(0,16);this.checkpoint=this.p.clone();this.yaw=Math.PI;this.pitch=-.12;this.facing=Math.PI;this.mode='walk';this.awaitNeutral=true;this.departure=false;this.handed=false;this.assist=false;this.paused=false;this.acc=0;this.msFrac=0;this.dialTime=0;this.prevRotate=0;this.selected=0;this.actor.play('Idle');this.pose(0,0);}
 get stage(){return this.controller.status().snapshot.stage;}
 get index(){const s=this.controller.status().snapshot;if(s.stage==='resonance')return Math.max(0,s.channels.locked.findIndex(x=>!x));return s.stage==='release'?3:s.stage==='epilogue'?4:5;}
 goal(){return POINTS[this.index];}
 get near(){const [x,z]=this.goal();return Math.hypot(this.p.x-x,this.p.z-z)<.47;}
 get status(){const s=this.controller.status(),i=this.index;return {stage:s.snapshot.stage,index:i,position:this.p.toArray(),near:this.near,mode:this.mode,locked:s.snapshot.channels.locked.filter(Boolean).length,guide:this.assist,done:this.departure,objective:this.awaitNeutral||this.departure?'Release controls to continue':s.snapshot.stage==='resonance'?(this.mode==='align'?'Rotate '+CHANNELS[i]+' · '+s.hints[i].text:'Walk to the '+CHANNELS[i]+' console. Interact when near.'):s.snapshot.stage==='release'?'Approach the guardian. Release the stored voices without another fight.':s.snapshot.stage==='epilogue'?'Walk to the child. View the glider, or skip the epilogue here.':'Walk to the open-road departure marker. Confirm to finish.',hint:s.hints[i]??null};}
 pause(){this.paused=true;this.awaitNeutral=true;this.acc=0;this.controller.pause();}
 resume(){this.paused=false;this.awaitNeutral=true;this.acc=0;this.controller.resume();}
 retry(){if(this.handed)return;if(this.stage==='complete'){this.departure=true;this.resume();return;}this.resume();this.controller.reset();this.p.copy(this.checkpoint);this.mode='walk';this.assist=false;this.departure=false;this.prevRotate=0;this.dialTime=0;this.msFrac=0;this.pose(0,0);}
 stageAdvance(){this.checkpoint.copy(this.p);this.mode='walk';this.assist=false;this.awaitNeutral=true;}
 pose(dt,speed){this.actor.scene.position.copy(this.p);this.actor.scene.rotation.y=this.facing+Math.PI;this.actor.play(speed>.02?'Walk':'Idle');this.actor.mixer.timeScale=speed>.02?Math.max(.6,Math.min(1.5,speed/2.1)):1;this.actor.update(dt);const s=this.controller.status(),idx=this.index;for(const o of this.controller.root.children)if(o.name.startsWith('Channel_Cue_'))o.visible=false;
 this.stations.stations.forEach((station,i)=>{const lock=s.snapshot.channels.locked[i],aligned=s.hints[i]?.direction==='aligned',angle=s.snapshot.channels.values[i]-[3,7,10][i];station.dial.rotation.z=-angle*Math.PI/6;const sector=this.controller.root.getObjectByName('Channel_'+CHANNELS[i]);if(!sector)throw Error('M18 channel pivot missing');sector.rotation.set(0,0,-angle*Math.PI/180*4);sector.position.z=-7;station.rim.material.color.set(lock?this.stations.palette.locked:aligned?this.stations.palette.aligned:idx===i?this.stations.palette.near:this.stations.palette.wait);});
 const [x,z]=this.goal();this.stations.marker.position.set(x,1.05,z);this.stations.marker.visible=this.mode==='walk'&&!this.departure;this.stations.marker.material.color.set(this.near?this.stations.palette.aligned:this.stations.palette.near);
 const target=this.p.clone().add(v(0,1.05,0)),r=4.25,wanted=target.clone().add(v(-Math.sin(this.yaw)*r,2.1-this.pitch*2,-Math.cos(this.yaw)*r));this.view.camera.position.copy(this.surface.camera(target,wanted));this.view.camera.lookAt(target);
 }
 consumeResolution(ticket,token){if(!this.nonlethal||this.resolutionConsumed||token!==this.token||ticket!==this.resolutionTicket||!ticket||!this.controller.active)return false;const s=this.controller.status().snapshot;if(s.stage!=='complete'||!s.channels.locked.every(Boolean)||!s.voicesReleased||!['viewed','skipped'].includes(s.epilogue)||s.departure!=='beyond'||!this.near)return false;this.resolutionConsumed=true;return true;}
 tick(dt,c,token=this.token){if(token!==this.token||this.handed)return null;const finish=()=>{this.handed=true;const s=this.controller.status().snapshot;const resolved=this.nonlethal&&this.controller.active&&s.stage==='complete'&&s.channels.locked.every(Boolean)&&s.voicesReleased&&['viewed','skipped'].includes(s.epilogue)&&s.departure==='beyond'&&this.near;const ticket=Object.freeze({settle:true,...(resolved?{resolution:'nonlethal'}:{})});if(resolved)this.resolutionTicket=ticket;return ticket;};if(!this.controller.active)return finish();if(this.paused)return null;const neutral=!c.x&&!c.z&&!c.lookX&&!c.lookY&&!c.action&&!c.assist&&!c.jump&&!c.skip&&!c.held;
 if(this.awaitNeutral){if(neutral)this.awaitNeutral=false;return null;}if(this.departure)return neutral?finish():null;if(c.skip){this.departure=true;return null;}
 const before=this.stage,idx=this.index;this.yaw-=c.lookX||0;this.pitch=T.MathUtils.clamp(this.pitch-(c.lookY||0),-.5,.35);
 if(this.mode==='align'){
  if(c.assist)this.controller.input({type:'ASSIST_CHANNEL',index:idx});const rotate=Math.abs(c.x)>.35?Math.sign(c.x):0;this.dialTime=Math.max(0,this.dialTime-Math.max(0,Math.min(dt,.1)));if(rotate&&(rotate!==this.prevRotate||!this.dialTime)){this.controller.input({type:'ADJUST_CHANNEL',index:idx,direction:rotate});this.dialTime=.2;}this.prevRotate=rotate;
  if(c.action){this.controller.input({type:'LOCK_CHANNEL',index:idx});if(this.controller.status().snapshot.channels.locked[idx])this.stageAdvance();}
 }else{
  if(c.assist)this.assist=!this.assist;if(this.near){if(before==='resonance'&&c.action){this.mode='align';this.assist=false;this.prevRotate=0;this.dialTime=0;this.awaitNeutral=true;}
  else if(before==='release'&&c.action){this.controller.input({type:'RELEASE_VOICES'});this.stageAdvance();}
  else if(before==='epilogue'&&(c.action||c.jump)){this.controller.input({type:c.jump?'SKIP_EPILOGUE':'VIEW_GLIDER'});this.stageAdvance();}
  else if(before==='departure'&&c.action){this.controller.input({type:'FREE_DEPARTURE',heading:'beyond'});this.departure=true;this.awaitNeutral=true;}}
 }
 this.acc+=Math.min(.1,Math.max(0,dt||0));let speed=0,n=0;while(this.acc+1e-8>=STEP){this.acc-=STEP;n++;if(this.mode==='walk'&&!this.departure&&!this.awaitNeutral){
 let dx=-Math.cos(this.yaw)*c.x+Math.sin(this.yaw)*c.z,dz=Math.sin(this.yaw)*c.x+Math.cos(this.yaw)*c.z;if(this.assist){const [x,z]=this.goal(),d=v(x-this.p.x,0,z-this.p.z);if(this.near)dx=dz=0;else{d.normalize();dx=d.x;dz=d.z;}}
 const d=v(dx||0,0,dz||0);if(d.length()>1)d.normalize();d.multiplyScalar(STEP*2.3);const p=this.surface.pose(this.p.x+d.x,this.p.z+d.z);if(p){speed=p.distanceTo(this.p)/STEP;if(speed>.02)this.facing=Math.atan2(p.x-this.p.x,p.z-this.p.z);this.p.copy(p);}
 }}
 this.msFrac+=n*STEP*1000;const ms=Math.floor(this.msFrac+1e-8);this.msFrac-=ms;if(ms>0)this.controller.tick(ms);this.pose(n*STEP,speed);if(!this.controller.active)return finish();return null;
 }
}
async function loadActor({fetchAsset,loader,signal,subtle,human}){const pin=human?HUMAN_ASSETS.pose:{name:'Verrin_v002_PosePreview.glb',...M11_HASHES['Verrin_v002_PosePreview.glb']};const raw=await fetchAsset(pin.name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==pin.sha256||signal.aborted)throw Error('M18 actor pin');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(signal.aborted){dispose(g.scene);throw Error('M18 late actor');}return g;}
export async function mountM18Walk(args){const {search,mi,pi,token,receipts,sourceResultCommitted,view,signal,timeoutMs=10000,subtle=globalThis.crypto?.subtle}=args;if(!m18WalkEnabled(search)||!subtle||(args.nonlethal?(sourceResultCommitted!==false||!canStartNonlethalFinale(search,mi,pi,token,receipts,args.phase)):(!sourceResultCommitted||!canStartPostFinale(search,mi,pi,token,receipts))))return{active:false,reason:'M18 physical exact source gate'};
 const ac=new AbortController();let closed=false,mounted,actor,actorRoot,stations,timer,abort;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>actor?.reset());dispose(actorRoot);dispose(stations?.group);safe(()=>mounted?.detach());};
 try{const pending=Promise.all([mountPostFinale({...args,signal:ac.signal,timeoutMs}).then(m=>{if(closed||ac.signal.aborted){m.detach?.();throw Error('M18 late finale');}mounted=m;if(!m.active)throw Error(m.reason);return m;}),loadActor({...args,signal:ac.signal,subtle}).then(g=>{if(closed||ac.signal.aborted){dispose(g.scene);throw Error('M18 late actor');}actorRoot=g.scene;return g;})]);
 const [m,g]=await Promise.race([pending,new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('M18 cancelled'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('M18 deadline'));},timeoutMs);})]);
 const roots=m.controller.surfaceRoots(),surface=makeM18Surface(roots.visual,roots.collision),checks=validateM18Walk(surface),bones=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size!==59||ac.signal.aborted||signal?.aborted)throw Error('M18 native actor mismatch or abort');actor=bindActor(g,['Idle','Walk']);stations=makeStations();for(const o of m.controller.root.children)if(o.name.startsWith('Channel_Cue_'))o.visible=false;
 // Controller owns gate, guardian and child; this wrapper owns only its actor/station scene.
 view.scene.add(actorRoot,stations.group);const interaction=new M18WalkInteraction({controller:m.controller,actor,surface,view,stations,token,nonlethal:!!args.nonlethal});return{active:true,controller:m.controller,interaction,detach,stats:{checks,bones:bones.size,floors:surface.floors}};
 }catch(err){detach();return{active:false,reason:err.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
