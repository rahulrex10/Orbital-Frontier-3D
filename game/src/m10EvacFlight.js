/** M10 airlift, after the actual physical rover transfer. No stock flight or economy changes. */
import * as T from 'three';
import {Crossing} from './crossing.js';
import {MISSIONS} from './story.js';
import {issuedRoverTransfer} from './m10RoverDrive.js';
export const FLAG='m10EvacFlight';
const pins={
 Kestrel:'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4',
 Freighter:'3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549',
 Meridian:'c20701049b1ba939d61122b33b1de01afe31eda5e2ca6199d710687d11a5f999',
};
const names={Kestrel:'Kestrel_base_v001.glb',Freighter:'m05_freighter.glb',Meridian:'meridian_mobile_batched.glb'};
const gates=new WeakSet(),claimedTransfers=new WeakSet(),issued=new WeakMap();
const safe=f=>{try{f()}catch{}},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=x=>Number.isFinite(x)?x:0;
const STEP=1/120, END=280, LEAD=8, SPACING=14, SPEED=24, PLAYER_R=2.9,FREIGHTER_R=4.1;
export const CHECKPOINTS=Object.freeze([42,110,172,218]);
export const DEBRIS=Object.freeze([{x:0,y:0,s:65,r:5},{x:0,y:0,s:136,r:4.6},{x:0,y:0,s:185,r:4.8}].map(Object.freeze));
export function evacGate(search,mi,pi,phase,token,receipt,qa,finished){
 const q=new URLSearchParams(search);if(finished||q.get(FLAG)!=='1'||q.get('m10RoverDrive')!=='1'||mi!==9||pi!==0||phase!==MISSIONS[9].phases[0]||!issuedRoverTransfer(receipt,phase,token)||claimedTransfers.has(receipt))return null;
 const gate=Object.freeze({phase,token,qa:!!qa,count:receipt.count});claimedTransfers.add(receipt);gates.add(gate);return gate;
}
export function evacInput(i){const has=k=>!!i?.pressed?.has(k);return{x:num(i?.moveX),y:num(i?.moveY),boost:!!i?.firing,brake:!!(i?.heavyHeld||i?.padHeavy||i?.aimHeld),choice:has('lock')?'upper':has('melee')?'lower':null,confirm:has('confirm')||has('jump'),skip:has('dash'),pause:has('pause'),held:!!(i?.padAim||i?.padFire||i?.aim)};}
const neutral=c=>Math.hypot(num(c.x),num(c.y))<.05&&!c.boost&&!c.brake&&!c.choice&&!c.confirm&&!c.skip&&!c.pause&&!c.held;
export function evacPath(lane,s){
 const sign=lane==='upper'?1:-1,A=sign*12,B=sign*2.5;
 const pts=[[0,0,0],[36,A,B],[78,A,B],[116,A*.82,B+sign*1.5],[158,A,B],[204,A,B],[232,0,0],[END,0,0]];
 if(s<=0)return{x:0,y:0,s};for(let j=1;j<pts.length;j++)if(s<=pts[j][0]){const a=pts[j-1],b=pts[j],t=(s-a[0])/(b[0]-a[0]);return{x:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t,s};}return{x:0,y:0,s};
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.s-q.s);
const collision=(p,r)=>DEBRIS.some(o=>dist(p,o)<r+o.r);
function fresh(lane){const s=new Crossing(9,{mode:'transit',biome:0,label:'EVACUATION AIRLIFT'});s.raiders=[];s.mines=[];s.wells=[];s.rivals=[];s.gates=CHECKPOINTS.map(n=>({...evacPath(lane,n),kind:'ring',taken:false}));s.courseLen=END;s.boundX=22;s.boundY=11;s.baseSpeed=SPEED;s.maxBoostSpeed=30;s.speed=SPEED;return s;}
export class EvacFlight{
 #gate;#terminal=null;#acc=0;#checkpoint=null;
 constructor(gate){if(!gates.has(gate))throw Error('invalid M10 airlift gate');this.#gate=gate;this.lane=null;this.status='choose';this.paused=false;this.awaitNeutral=true;this.fleet=[];this.captured=0;this.cleared=0;this.reason='';this.clock=0;}
 choose(lane){if(this.status!=='choose'||!['upper','lower'].includes(lane))return false;this.lane=lane;this.sim=fresh(lane);this.fleet=[-10,-24,-38].map((s,i)=>({id:i,...evacPath(lane,s)}));this.status='fly';this.awaitNeutral=true;this.#acc=0;this.saveCheckpoint();return true;}
 saveCheckpoint(){const s=this.sim;this.#checkpoint={x:s.x,y:s.y,s:s.s,vx:s.vx,vy:s.vy,speed:s.speed,captured:s.captured,fleet:this.fleet.map(p=>({...p})),cleared:this.cleared};}
 pause(){this.paused=true;this.awaitNeutral=true;this.#acc=0;}
 resume(){this.paused=false;this.awaitNeutral=true;this.#acc=0;}
 retry(){if(this.#terminal)return false;if(this.lane&&this.#checkpoint){const c=this.#checkpoint,s=this.sim=fresh(this.lane);for(const k of ['x','y','s','vx','vy','speed','captured'])s[k]=c[k];s.gates.forEach((g,i)=>g.taken=i<c.captured);this.fleet=c.fleet.map(p=>({...p}));this.captured=c.captured;this.cleared=c.cleared;this.status='fly';this.reason='';}else this.status='choose';this.resume();return true;}
 fault(reason){this.status='retry';this.reason=reason;this.#acc=0;this.awaitNeutral=true;}
 snapshot(){const s=this.sim;return{lane:this.lane,status:this.status,reason:this.reason,awaitNeutral:this.awaitNeutral,paused:this.paused,clock:this.clock,x:s?.x??0,y:s?.y??0,s:s?.s??0,vx:s?.vx??0,vy:s?.vy??0,speed:s?.speed??0,captured:this.captured,cleared:this.cleared,fleet:this.fleet.map(p=>({...p})),passengers:this.#gate.count};}
 step(dt,c={},token=this.#gate.token){
 if(token!==this.#gate.token||this.#terminal||this.paused)return null;
 const finish=(ok,reason)=>{const h=Object.freeze({ok,reason,phase:this.#gate.phase,token,qa:this.#gate.qa});issued.set(h,this);this.#terminal=h;return h;};
 if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}if(c.skip)return finish(false,'airlift bypass');
 if(this.status==='choose'){if(c.choice)this.choose(c.choice);return null;}
 if(this.status==='retry'){if(c.confirm)this.retry();return null;}if(this.status==='arrival'){if(c.confirm)return finish(true,'three physical freighters cleared all checkpoints');return null;}
 if(this.status!=='fly')return null;
 this.#acc+=Math.min(.1,Math.max(0,num(dt)));let loops=0;
 while(this.#acc+1e-10>=STEP&&this.status==='fly'){
  this.#acc=Math.max(0,this.#acc-STEP);this.clock+=STEP;loops++;
  const s=this.sim,prev=s.s;s.baseSpeed=c.brake?15:c.boost?30:SPEED;s.tick(clamp(num(c.x),-1,1),clamp(num(c.y),-1,1),false);
  if(collision(s,PLAYER_R)){this.fault('Kestrel struck drifting debris — retry last cleared checkpoint');break;}
  for(const g of s.gates)if(prev<g.s&&s.s>=g.s&&!g.taken){this.fault('Missed evacuation waypoint — retry last cleared checkpoint');break;}
  if(this.status!=='fly')break;this.captured=s.captured;
  let leader=s.s;
  for(let i=0;i<this.fleet.length;i++){const f=this.fleet[i],limit=leader-(i===0?LEAD:SPACING),next=Math.min(f.s+26*STEP,limit);if(next>f.s)Object.assign(f,evacPath(this.lane,next));leader=f.s;if(collision(f,FREIGHTER_R)){this.fault('Freighter contact — retry last cleared checkpoint');break;}}
  if(this.status!=='fly')break;
  // A pilot who outruns the lead or leaves the corridor cannot abandon the convoy.
  const head=this.fleet[0];if(s.s-head.s>38||dist(s,head)>45){this.fault('Convoy out of range — maintain escort spacing');break;}
  if(this.cleared<this.captured&&this.fleet.every(f=>f.s>=CHECKPOINTS[this.cleared])){this.cleared++;if(this.cleared===this.captured)this.saveCheckpoint();}
  if(s.done){if(this.captured===CHECKPOINTS.length&&this.cleared===CHECKPOINTS.length&&this.fleet.every(f=>f.s>=CHECKPOINTS.at(-1))){this.status='arrival';this.awaitNeutral=true;this.reason='All three freighters through the evacuation checkpoint';}else this.fault('Fleet incomplete — retry last cleared checkpoint');break;}
 }
 return null;
 }
 claim(h,phase,token,qa){if(h!==this.#terminal||issued.get(h)!==this||!h.ok||phase!==this.#gate.phase||token!==this.#gate.token||!!qa!==this.#gate.qa||this.status!=='arrival'||this.cleared!==CHECKPOINTS.length||this.captured!==CHECKPOINTS.length||!this.fleet.every(f=>f.s>=CHECKPOINTS.at(-1)))return false;issued.delete(h);return true;}
}
function disposeRoot(root,seen){if(!root)return;safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!seen.has(r)){seen.add(r);safe(()=>r.dispose?.());}}));for(const child of [...root.children])safe(()=>root.remove(child));}
export function makeEvacView(roots){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,450),owned=new Set(),seen=new Set();scene.background=new T.Color(0x202b36);scene.fog=new T.FogExp2(0x202b36,.003);
 scene.add(new T.HemisphereLight(0xd4dce2,0x77664e,2));const key=new T.DirectionalLight(0xffdfbc,2.4);key.position.set(-8,13,6);scene.add(key);
 const standalone=new Set();let closedView=false;
 const dispose=()=>{if(closedView)return;closedView=true;for(const o of owned)disposeRoot(o,seen);for(const r of standalone)if(!seen.has(r)){seen.add(r);safe(()=>r.dispose());}for(const child of [...scene.children])safe(()=>scene.remove(child));};
 try{
 const add=(g,m,x,y,s)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,-s);scene.add(mesh);owned.add(mesh);return mesh;};
 const pilot=roots.Kestrel.clone(true);pilot.name='M10_Airlift_Kestrel';pilot.scale.setScalar(.6);scene.add(pilot);
 const ships=Array.from({length:3},(_,i)=>{const hull=roots.Freighter.clone(true),ship=new T.Group();ship.name='M10_EvacFreighter_'+(i+1);hull.scale.setScalar(.8);hull.rotation.y=Math.PI/2;ship.add(hull);scene.add(ship);return ship;});
 const depot=roots.Meridian.clone(true);depot.name='M10_Meridian_Departure_Landmark';depot.scale.setScalar(.72);depot.position.set(0,-18,10);scene.add(depot);
 // Exact RescuePad_116 coordinate from the matching named Meridian source
 // [8.6, 0, -12] transformed with the batched landmark instance.
 const landmark=add(new T.TorusGeometry(2.25,.10,6,24),new T.MeshBasicMaterial({color:0xf2c572}),8.6*.72,-17.7,-(10-12*.72));
 landmark.rotation.x=-Math.PI/2;landmark.name='M10_Actual_RescuePad_116_AirborneMarker';
 for(const o of DEBRIS){const rock=add(new T.IcosahedronGeometry(o.r,0),new T.MeshStandardMaterial({color:0x746b61,roughness:.97,flatShading:true}),o.x,o.y,o.s);rock.name='M10_Inert_Debris_'+o.s;}
 const ringMat=new T.MeshStandardMaterial({color:0x85b8b1,emissive:0x385b53,emissiveIntensity:.45,roughness:.55}),doneMat=new T.MeshStandardMaterial({color:0x8b9c76,roughness:.8});
 standalone.add(ringMat);standalone.add(doneMat);
 const rings=CHECKPOINTS.map((n,i)=>{const r=add(new T.TorusGeometry(5.1,.16,6,32),ringMat,0,0,n);r.name='M10_Evac_Checkpoint_'+i;r.visible=false;return r;});
 const pose=(s,aspect)=>{if(closedView)return;camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();pilot.position.set(s.x,s.y,-s.s);pilot.rotation.set(clamp(s.vy*.018,-.2,.2),-Math.atan2(s.vx,Math.max(15,s.speed))*.45,clamp(-s.vx*.028,-.3,.3),'YXZ');ships.forEach((o,i)=>{const f=s.fleet[i]??{x:0,y:0,s:-10-i*14};o.position.set(f.x,f.y,-f.s);const next=s.lane?evacPath(s.lane,f.s+.3):{x:f.x,y:f.y};o.rotation.set(Math.atan2(next.y-f.y,.3),-Math.atan2(next.x-f.x,.3),0,'YXZ');});
 rings.forEach((r,i)=>{r.visible=!!s.lane;if(s.lane){const p=evacPath(s.lane,CHECKPOINTS[i]);r.position.set(p.x,p.y,-p.s);r.material=i<s.cleared?doneMat:ringMat;}});
 const tail=s.fleet.at(-1)??{s:-38};camera.position.set(s.x*.6,s.y+12,-tail.s+(camera.aspect<1?25:20));camera.lookAt(s.x*.65,s.y,-s.s-10);};
 return{scene,camera,pose,dispose};
 }catch(err){dispose();throw err;}
}
export async function mountEvacFlight({gate,loader,fetchAsset,signal,timeoutMs=9000,subtle=globalThis.crypto?.subtle}){
 if(!gates.has(gate)||!subtle)return{active:false,reason:'airlift source gate'};const ac=new AbortController(),roots={},owned=new Set(),seen=new Set();let closed=false,view,timer,abort;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>view?.dispose());for(const r of owned)disposeRoot(r,seen);owned.clear();};
 const load=async key=>{const raw=await fetchAsset(names[key],ac.signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(closed||ac.signal.aborted)throw Error('airlift cancelled');const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');if(hash!==pins[key]||closed||ac.signal.aborted)throw Error('airlift SHA mismatch '+key);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('airlift scene absent');if(closed||ac.signal.aborted){disposeRoot(g.scene,seen);throw Error('late airlift decode');}roots[key]=g.scene;owned.add(g.scene);};
 try{await Promise.race([Promise.all(Object.keys(pins).map(load)),new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('airlift cancel'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('airlift deadline'));},timeoutMs);})]);if(signal?.aborted||closed)throw Error('airlift cancelled');
 // Every authored freighter body sphere, continuous path and distinct spacing are preflighted.
 for(const lane of ['upper','lower'])for(let s=-38;s<=END;s+=.12)if(collision(evacPath(lane,s),FREIGHTER_R))throw Error('airlift unsupported convoy path '+lane+' '+s);
 for(const [key,root] of Object.entries(roots)){let meshes=0;root.traverse(o=>{if(o.isMesh)meshes++;});const bounds=new T.Box3().setFromObject(root,true),size=bounds.getSize(new T.Vector3());if(!meshes||!Number.isFinite(size.length())||size.length()<=0)throw Error('airlift model geometry '+key);
 if(key==='Kestrel'&&(bounds.getBoundingSphere(new T.Sphere()).radius+bounds.getCenter(new T.Vector3()).length())*.6>PLAYER_R)throw Error('airlift player collision envelope');
 if(key==='Freighter'&&(bounds.getBoundingSphere(new T.Sphere()).radius+bounds.getCenter(new T.Vector3()).length())*.8>FREIGHTER_R)throw Error('airlift convoy collision envelope');
 }
 view=makeEvacView(roots);const runtime=new EvacFlight(gate);view.pose(runtime.snapshot(),1.6);return{active:true,runtime,view,detach};
 }catch(e){detach();return{active:false,reason:e.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
