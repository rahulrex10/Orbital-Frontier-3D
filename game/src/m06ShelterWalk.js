/** Optional M06 physical shelter approach/guide prototype. No source state or reward writes. */
import * as T from 'three';
import {shelterGate} from './shelterDamRuntime.js';
import {BINDINGS} from './prototypes/shelter/runtime/asset_bindings.mjs';
import {buildSurfaceSampler} from './prototypes/onfoot/runtime/onfoot-engine-adapter.mjs';
import {bindActor} from './prototypes/masswright/mobile/masswright-visual.mjs';
import {M11_HASHES} from './prototypes/masswright/mobile/m11AssetHashes.mjs';
import {HUMAN_ASSETS} from './verrinHumanFamily.js';
import {batchStaticCanyon} from './m02Canyon.js';
import {CREW_PINS,nativeCrewRequested,mountNativeCrewSlot} from './prototypes/shelter/native/m06NativeCrew.mjs';
export const RESCUE_FLAG='m06ResidentRescue';
export const FLAG='m06ShelterWalk',START=[0,5,15],EXIT=[0,5,-16],REFUGES=[[7,5,9.1],[-7,5,-2.7],[7,5,-14.5]],JUNCTIONS=REFUGES.map(p=>[0,5,p[2]]);
const MODEL='Verrin_v002_PosePreview.glb',STEP=1/60,EPS=.0001;
const safe=f=>{try{f();}catch{}},vec=p=>new T.Vector3(...p),near=(a,b,r)=>a.distanceTo(b)<=r;
export function m06WalkGate(search,mi,pi,phase,token,receipt,finished){
 const q=new URLSearchParams(search);if(q.get(FLAG)!=='1'||mi!==5)return null;q.set('m06Shelter','1');const g=shelterGate('?'+q.toString(),mi,pi,phase,token,receipt,finished);return g?{...g,sourcePhase:phase,rescue:q.get(RESCUE_FLAG)==='1'&&q.get('m06CivilianNative')==='1'&&phase.points?.length===3}:null;
}
export function m06WalkInput(i){const has=k=>i.pressed?.has(k)??false;return{x:Number.isFinite(i.moveX)?i.moveX:0,z:Number.isFinite(i.moveY)?i.moveY:0,lookDX:Number.isFinite(i.lookDX)?i.lookDX:0,lookDY:Number.isFinite(i.lookDY)?i.lookDY:0,action:has('confirm')||has('melee'),assist:has('lock'),skip:has('dash'),pause:has('pause'),held:!!(i.firing||i.aim||i.heavyHeld||i.padHeavy)};}
function dispose(root,seen){safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{for(const x of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(x&&!seen.has(x)){seen.add(x);safe(()=>x.dispose?.());}}));safe(()=>root.clear());}
function makeContactDisc(radius = 0.46){const g=new T.CircleGeometry(radius,16),c=globalThis.document?.createElement?.('canvas');let mat;if(c){c.width=c.height=64;const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,0.48)');gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,64,64);const tex=new T.CanvasTexture(c);mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});}else{mat=new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.32,depthWrite:false});}const m=new T.Mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.y=0.025;m.renderOrder=1;return m;}
function crewVisual(color){const g=new T.Group();const material=new T.MeshStandardMaterial({color,roughness:.88});const dark=new T.MeshStandardMaterial({color:0x333335,roughness:.9});const light=new T.MeshStandardMaterial({color:0xc3ab91,roughness:1});const make=(geom,mat,x,y,z)=>{const o=new T.Mesh(geom,mat);o.position.set(x,y,z);g.add(o);return o;};make(new T.CapsuleGeometry(.23,.35,3,6),material,0,1.03,0);make(new T.SphereGeometry(.17,8,6),light,0,1.55,0);make(new T.BoxGeometry(.38,.42,.18),dark,0,1.0,.19);const legs=[-.13,.13].map(x=>make(new T.CapsuleGeometry(.085,.44,2,5),dark,x,.33,0));const arms=[-.31,.31].map(x=>make(new T.CapsuleGeometry(.065,.43,2,5),material,x,1.02,0));g.add(makeContactDisc(0.42));return{group:g,pose(t,speed){const m=speed>.01?Math.sin(t*8)*.32:0;legs[0].rotation.x=m;legs[1].rotation.x=-m;arms[0].rotation.x=-m;arms[1].rotation.x=m;}};}
export function makeM06WalkView(environment=null){const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.05,160);scene.background=new T.Color(0x403b37);scene.fog=new T.FogExp2(0x403b37,.009);if(environment){scene.environment=environment;scene.environmentIntensity=0.35;}scene.add(new T.HemisphereLight(0xd4dae0,0x54413b,1.9));const k=new T.DirectionalLight(0xf3d1ad,2.4);k.position.set(18,30,8);scene.add(k);return{scene,camera,dispose(){scene.environment=null;scene.clear();}};}
// The review alternate records actual completed native followers, not marker visits.
export class ShelterWalk{
 #rescued=new Set(); #issued=null; #used=false; #recorded=false;
 consumeCompletion(h,token,phase){if(!h||this.#issued!==h||this.#used||token!==this.token||phase!==this.phase||this.#rescued.size!==3||!this.#recorded)return false;this.#used=true;return true;}

 constructor({sampler,view,actor,crew,phase,token,reducedMotion=false,rescue=false,props=null}){Object.assign(this,{sampler,view,actor,crew,phase,token,reducedMotion,rescue,props});this.paper=false;this.fault=null;this.p=vec(START);this.checkpoint=this.p.clone();this.people=REFUGES.map((p,i)=>({p:vec(p),refuge:vec(p),junction:vec(JUNCTIONS[i]),state:'waiting',trail:[],speed:i===1?1.45:2.15}));this.native=[];this.activeIndex=null;this.dwell=0;this.clock=0;this.acc=0;this.yaw=Math.PI;this.pitch=-.15;this.facing=Math.PI;this.awaitNeutral=true;this.paused=false;this.handed=false;this.assist=false;this.actionPending=false;this.complete=false;this.actorShadow=makeContactDisc(0.48);this.rimLight=new T.DirectionalLight(0x8ecae6,0.95);this.rimLight.position.set(-16,14,-18);this.view.scene.add(this.actorShadow,this.rimLight);this.actor.play('Idle');this.pose(0,0);}
 support(p){if(!this.sampler.bodyClear(p))return false;for(const [x,z] of [[0,0],[.23,0],[-.23,0],[0,.23],[0,-.23]])if(!this.sampler.floor({x:p.x+x,y:p.y,z:p.z+z},.22))return false;return true;}
 advance(p,d){let q=p.clone().add(d);if(this.support(q)){p.copy(q);return true;}return false;}
 pose(dt,speed){this.actor.scene.position.copy(this.p);this.actor.scene.rotation.y=this.facing+Math.PI;this.actorShadow.position.set(this.p.x,this.p.y+.025,this.p.z);this.actor.play(speed>.02?'Walk':'Idle');this.actor.mixer.timeScale=speed>.02?Math.max(.6,Math.min(1.5,speed/2.1)):1;this.actor.update(dt);if(this.props){this.props.paper.visible=!this.paper;this.props.ledger.visible=this.#rescued.size===3;}for(let i=0;i<3;i++){const a=this.people[i],c=this.crew[i];const n=this.native[i];if(n){n.setVisible(a.state!=='safe');c.group.visible=false;}else{c.group.visible=a.state!=='safe';c.group.position.copy(a.p);c.pose(this.clock,a.speedNow||0);}}const target=this.p.clone().add(new T.Vector3(0,1.05,0)),r=4.5,wanted=target.clone().add(new T.Vector3(-Math.sin(this.yaw)*r,Math.max(1.65,-Math.sin(this.pitch)*r+1.5),-Math.cos(this.yaw)*r));this.view.camera.position.copy(this.sampler.camera(target,wanted));this.view.camera.lookAt(target);}
 pause(){this.paused=true;this.awaitNeutral=true;this.acc=0;this.actionPending=false;for(const n of this.native)n?.pause(true);}
 resume(){this.paused=false;this.awaitNeutral=true;this.acc=0;for(const n of this.native)n?.pause(false);}
 retry(){this.p.copy(this.checkpoint);if(this.activeIndex!==null){const a=this.people[this.activeIndex];a.state='waiting';a.p.copy(a.refuge);a.trail=[];const n=this.native[this.activeIndex];if(n&&!n.reset()){this.native[this.activeIndex]=null;if(this.rescue)this.fault='native survivor retry failed';}}this.activeIndex=null;this.dwell=0;this.complete=false;this.#recorded=false;this.resume();this.pose(0,0);}
 detachNative(){for(const n of this.native)safe(()=>n?.detach());this.native=[];}
 get status(){const count=this.people.filter(a=>a.state==='safe').length;let label='Walk to any occupied shelter. Interact when close.';if(this.activeIndex!==null){const a=this.people[this.activeIndex];label=a.state==='checking'?'Stay beside the survivor while they prepare.':this.activeIndex===1?'Guide the injured crew member slowly to the central walkway.':'Guide the survivor back to the central walkway. Wait if they fall behind.';}else if(count===3)label='Follow the central walkway to the far exit.';if(this.rescue){if(this.activeIndex!==null&&this.people[this.activeIndex].state==='handover')label='Resident at supported walkway. Interact beside them to record safe arrival.';
 else if(this.activeIndex===1&&this.people[1].state==='paper')label='Pilot: The upper log says our shift ended. Take the paper glider beside the debris, then guide me slowly.';
 else if(count===3)label=near(this.p,vec(EXIT),.55)?'Lira: All three shelters. Every name we found is here. Interact to record the evacuation ledger.':'Three residents secured. Follow the central walkway to the evacuation ledger.';
 else if(this.activeIndex===null)label='Locate an occupied shelter and interact with the resident.';
 }return{count,active:this.activeIndex,label,complete:this.complete,paper:this.paper,recorded:this.#recorded,fault:this.fault,position:this.p.toArray(),crew:this.people.map(a=>({state:a.state,position:a.p.toArray()})),assist:this.assist};}
 guideTarget(){if(this.activeIndex!==null){const a=this.people[this.activeIndex];return ['checking','paper','handover'].includes(a.state)?this.p.clone():a.junction.clone();}const available=this.people.filter(a=>a.state==='waiting');if(!available.length)return vec(EXIT);const a=available.sort((a,b)=>this.p.distanceTo(a.p)-this.p.distanceTo(b.p))[0];return Math.abs(this.p.z-a.p.z)>.30?new T.Vector3(0,5,Math.abs(this.p.x)>.3?this.p.z:a.p.z):a.p.clone();}
 step(c){this.clock+=STEP;const before=this.p.clone(),a=this.activeIndex===null?null:this.people[this.activeIndex];
 let dx=(Math.cos(this.yaw)*-c.x+Math.sin(this.yaw)*c.z),dz=(Math.sin(this.yaw)*c.x+Math.cos(this.yaw)*c.z);
 if(this.assist){let delta=this.guideTarget().sub(this.p);if(delta.length()>.12){delta.normalize();dx=delta.x;dz=delta.z;}else{dx=dz=0;if(!a&&!this.rescue)this.actionPending=true;}}
 let d=new T.Vector3(dx,0,dz);if(d.length()>1)d.normalize();const native=a?this.native[this.activeIndex]:null;let speed=a?.state==='guiding'?(native?native.pin.leaderSpeed:Math.min(2.25,a.speed+.3)):2.5;
 if(['checking','paper','handover'].includes(a?.state)||a?.state==='guiding'&&this.p.distanceTo(a.p)>(native?1.6:2.2))speed=0;
 this.advance(this.p,d.multiplyScalar(STEP*speed));if(this.p.distanceTo(before)>EPS)this.facing=Math.atan2(this.p.x-before.x,this.p.z-before.z);
 if(this.actionPending){
  if(!a){const i=this.people.findIndex(o=>o.state==='waiting'&&near(this.p,o.p,.82));if(i>=0){this.activeIndex=i;this.people[i].state=this.rescue&&i===1&&!this.paper?'paper':'checking';this.dwell=0;}
   else if(this.rescue&&this.#rescued.size===3&&near(this.p,vec(EXIT),.55)&&this.support(this.p)){this.#recorded=true;this.complete=true;}}
  else if(this.rescue&&a.state==='paper'&&near(this.p,a.p,.82)&&this.support(this.p)){this.paper=true;a.state='checking';this.dwell=0;}
  else if(this.rescue&&a.state==='handover'&&near(this.p,a.junction,.55)&&near(a.p,a.junction,.9)&&this.native[this.activeIndex]?.status?.done&&this.support(this.p)){this.#rescued.add(this.activeIndex);a.state='safe';this.checkpoint.copy(a.junction);this.activeIndex=null;a.trail=[];}
 }this.actionPending=false;
 if(a?.state==='checking'){if(!near(this.p,a.p,1.0)){a.state='waiting';this.activeIndex=null;this.dwell=0;}else if((this.dwell+=STEP)>=.75){a.state='guiding';a.trail=[this.p.clone()];}}
 if(a?.state==='guiding'){
  const i=this.activeIndex,old=a.p.clone();let nativeDone=false,n=this.native[i];
  if(n){const next=n.step(STEP,this.p);if(next.fault){n.detach();this.native[i]=null;n=null;a.trail=[this.p.clone()];if(this.rescue){this.fault='native survivor contact lost';return 0;}}else{a.p.fromArray(next.position);nativeDone=!!next.done;}}
  // Native selected slot is sole position/skin owner. Proxy fallback retains last validated local contact.
  if(!n){if(!a.trail.length||a.trail.at(-1).distanceTo(this.p)>.12)a.trail.push(this.p.clone());
   let goal=a.trail[0];if(goal&&a.p.distanceTo(this.p)>.5){const v=goal.clone().sub(a.p),d=v.length();if(d<.04)a.trail.shift();else this.advance(a.p,v.multiplyScalar(Math.min(d,STEP*a.speed)/d));}}
  a.speedNow=a.p.distanceTo(old)/STEP;
  if(!n&&a.speedNow>.02)this.crew[i].group.rotation.y=Math.atan2(a.p.x-old.x,a.p.z-old.z);
  if(near(this.p,a.junction,.55)&&near(a.p,a.junction,.9)&&(!n||nativeDone)){if(this.rescue){a.state='handover';}else{a.state='safe';a.trail=[];this.activeIndex=null;this.checkpoint.copy(a.junction);}}
 }
 if(!this.rescue&&this.people.every(o=>o.state==='safe')&&near(this.p,vec(EXIT),.55))this.complete=true;
 return this.p.distanceTo(before)/STEP;}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;const finish=reason=>{this.handed=true;return{phase:this.phase,currencyDelta:0,reason};};if(this.paused&&this.rescue)return null;if(c.skip)return finish('optional shelter walk bypass');if(this.paused)return null;if(this.fault)return finish(this.fault);const neutral=!c.x&&!c.z&&!c.action&&!c.assist&&!c.held&&!c.skip&&!c.pause&&(!this.rescue||(!c.lookDX&&!c.lookDY));if(this.awaitNeutral){if(neutral){this.awaitNeutral=false;for(const n of this.native)n?.neutral();}return null;}if(c.assist)this.assist=!this.assist;if(c.action)this.actionPending=true;this.yaw-=Number.isFinite(c.lookDX)?c.lookDX:0;this.pitch=Math.max(-.5,Math.min(.35,this.pitch-(Number.isFinite(c.lookDY)?c.lookDY:0)));this.acc+=Math.min(.1,Math.max(0,dt||0));let speed=0,n=0;while(this.acc+1e-8>=STEP){this.acc-=STEP;speed=this.step(c);n++;}this.pose(n*STEP,speed);if(this.complete&&(neutral||(!this.rescue&&this.assist))){const h=finish('optional physical shelter route completed');if(this.rescue&&this.#recorded&&this.#rescued.size===3&&!this.fault)this.#issued=Object.freeze(h);return h;}return null;}
}
export async function mountM06Walk({gate,view,fetchAsset,loader,signal,timeoutMs=8000,subtle=globalThis.crypto?.subtle,human=false,reducedMotion=false}){
 if(!gate||!subtle)return{active:false,reason:'source gate'};const ac=new AbortController(),owned=new Set(),seen=new Set();let closed=false,timer,abort,actor,runtime;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>runtime?.detachNative());safe(()=>actor?.reset());for(const o of owned)dispose(o,seen);owned.clear();};
 async function load(name,hash,bytes){const raw=await fetchAsset(name,ac.signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(closed||ac.signal.aborted||bytes&&b.length!==bytes)throw Error('asset size/abort');const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==hash||closed||ac.signal.aborted)throw Error('M06 asset SHA/abort');const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(closed||ac.signal.aborted){dispose(g.scene,seen);throw Error('late M06 decode');}owned.add(g.scene);return g;}
 try{const pin=human?HUMAN_ASSETS.pose:{name:MODEL,...M11_HASHES[MODEL]};const work=Promise.all([load(BINDINGS.m06.named,BINDINGS.file_hashes[BINDINGS.m06.named]),load(BINDINGS.m06.collision,BINDINGS.file_hashes[BINDINGS.m06.collision]),load(pin.name,pin.sha256,pin.bytes)]);
 const [v,c,g]=await Promise.race([work,new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('M06 cancel'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('M06 deadline'));},timeoutMs);})]);
 // Three decorative cliff groups intruded into the authored spur walking volume. Move only these owned
 // optional-scene visual instances outside the existing walkable corridor; no source asset/collider changes.
 for(const [name,dx] of [['Cliff_1_2001',6.5],['Cliff_-1_4001',-7],['Cliff_1_5001',5]]){const o=v.scene.getObjectByName(name);if(!o)throw Error('M06 trim node mismatch');o.position.x+=dx;}
 if(ac.signal.aborted||signal?.aborted||closed)throw Error('M06 mount cancelled');
 v.scene.updateMatrixWorld(true);c.scene.updateMatrixWorld(true);const floors=[];c.scene.traverse(o=>{if(o.isMesh&&/^COL_(Walk|RescueSpur|Refuge)/.test(o.name))floors.push(o);});if(floors.length!==12)throw Error('M06 support count');const batch=batchStaticCanyon(v.scene);batch.group.name='M06_Underbelly_Batched';owned.add(batch.group);
 // Keep fine-grained source bounds for CPU ray queries; the batched copy is render-only.
 const sampler=buildSurfaceSampler(floors,v.scene),batchSampler=buildSurfaceSampler(floors,batch.group);const bones=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size!==59)throw Error('actor skeleton mismatch');actor=bindActor(g,['Idle','Walk']);
 const crew=[0x9ca98a,0xa37a55,0x72969c].map(crewVisual);for(const a of crew)owned.add(a.group);let props=null;if(gate.rescue){const paper=new T.Group(),mat=new T.MeshStandardMaterial({color:0xdacaa4,side:T.DoubleSide,roughness:1});const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([0,.08,-.23,-.22,0,.12,0,.025,.025,0,.08,-.23,0,.025,.025,.22,0,.12],3));geometry.computeVertexNormals();paper.add(new T.Mesh(geometry,mat));paper.position.set(-6.6,5.03,-2.7);const ledger=new T.Group();const book=new T.Mesh(new T.BoxGeometry(.42,.06,.30),new T.MeshStandardMaterial({color:0x9c7550,roughness:1}));book.position.y=.12;ledger.add(book);ledger.position.set(.55,5,-16);ledger.visible=false;props={paper,ledger};owned.add(paper);owned.add(ledger);view.scene.add(paper,ledger);}
 runtime=new ShelterWalk({sampler,view,actor,crew,phase:gate.sourcePhase||gate.phase,token:gate.runToken,reducedMotion,rescue:!!gate.rescue,props});owned.add(runtime.actorShadow);owned.add(runtime.rimLight);let checks=0;
 for(const [a,b] of [[START,EXIT],...REFUGES.map((p,i)=>[JUNCTIONS[i],p])]){const va=vec(a),vb=vec(b),n=Math.ceil(va.distanceTo(vb)/.12);for(let i=0;i<=n;i++){const pos=va.clone().lerp(vb,i/n);if(!runtime.support(pos)||!batchSampler.bodyClear(pos))throw Error('M06 unsupported authored route '+i);checks++;}}
 if(ac.signal.aborted||signal?.aborted||closed)throw Error('M06 mount cancelled');
 view.scene.add(batch.group,g.scene,...crew.map(a=>a.group));
 // Optional native crew quality gets its own bounded deadline. A failed slot does not fail the M06 base scene.
 let nativeStats;
 if(nativeCrewRequested(gate.search)){
  clearTimeout(timer);
  const slots=await Promise.all(CREW_PINS.map((pin,i)=>mountNativeCrewSlot({pin,scene:view.scene,sampler,proxy:crew[i].group,fetchAsset,loader,signal:ac.signal,timeoutMs:Math.min(timeoutMs,5500),subtle})));
  runtime.native=slots.map(n=>n.active?n:null);
  if(ac.signal.aborted||signal?.aborted||closed){runtime.detachNative();throw Error('M06 mount cancelled');}
  if(gate.rescue&&slots.some(n=>!n.active))throw Error('resident native asset unavailable');
  nativeStats=slots.map((n,i)=>({slot:i,native:!!n.active,profile:n.active?n.pin.profile:null,reason:n.active?null:n.reason}));
  runtime.pose(0,0);
 }
 return{active:true,runtime,controller:runtime,detach,stats:{floors:12,checks,bones:bones.size,visual:batch.stats,...(nativeStats?{native:nativeStats}:{})},view};
 }catch(err){detach();return{active:false,reason:err.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
