/** M11.C01: navigate the fractured ring, tune three drifting relays and repel
 * the original VXShip briefly before the native Masswright C02 handoff. */
import * as T from 'three';
import {Crossing} from './crossing.js';
import {makeFlightGuide} from './flightGuide.js';
import {MISSIONS} from './story.js';
export const FLAG='m11PrismRelay';
const gates=new WeakSet(),issued=new WeakMap();
const PIN={
 Kestrel:['Kestrel_base_v001.glb','b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'],
 Fleet:['frontier-v2.glb','f6489497d31efe28f28d8ec1de9e967b3d6611e2093381ae57ef7e73cada895a'],
 Stone:['masswright_orbit_stones.glb','28baaa03c7f497d18f317ec930a2f54680caef2749e2624a98f7ebe42aab0d94'],
 Ring:['orbital_m11_mobile_v003.glb','f7302acf3b871bfbf26e1946f9259067803951cd7367cf7b0bfc14e6a530aab3'],
};
const STEP=1/120,END=280,PLAYER_R=2.9, num=n=>Number.isFinite(n)?n:0,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),safe=f=>{try{f()}catch{}};
export const RELAYS=Object.freeze([{s:48,x:7,y:1.5,name:'North'},{s:138,x:-6,y:-1.5,name:'South'},{s:226,x:9,y:2,name:'Middle approach'}].map(Object.freeze));
export const WELL=Object.freeze([{s:85,x:-14,y:1,r:6.2,strength:3900},{s:181,x:15,y:-3,r:6.2,strength:4300}].map(Object.freeze));
export function relayAt(i,t){const r=RELAYS[i];return{...r,x:r.x+1.25*Math.sin(t*.8+i*1.7),y:r.y+.65*Math.cos(t*.65+i),s:r.s};}
export function prismGate(search,mi,pi,phase,token,qa,finished){if(finished||new URLSearchParams(search).get(FLAG)!=='1'||mi!==10||pi!==0||phase!==MISSIONS[10].phases[0]||!Number.isSafeInteger(token)||token<0)return null;const g=Object.freeze({phase,token,qa:!!qa});gates.add(g);return g;}
export function prismInput(i){const has=k=>!!i?.pressed?.has(k);return{x:num(i?.moveX),y:num(i?.moveY),fire:!!i?.firing,heavy:!!(i?.heavyHeld||i?.padHeavy),brake:!!(i?.aimHeld||i?.padAim||i?.aim),tune:has('confirm')||has('jump')||has('lock'),skip:has('dash'),pause:has('pause'),held:!!i?.aim};}
const neutral=c=>Math.hypot(num(c.x),num(c.y))<.05&&!c.fire&&!c.heavy&&!c.brake&&!c.tune&&!c.skip&&!c.pause&&!c.held;
function fresh(){const s=new Crossing(10,{mode:'dogfight',biome:2,label:'PRISM RELAY INTERCEPT'});s.courseLen=END;s.baseSpeed=22;s.maxBoostSpeed=28;s.speed=22;
 s.gates=RELAYS.map((_,i)=>({...relayAt(i,0),kind:'ring',taken:false}));s.wells=WELL.map(w=>({...w,slingshotR:17.5,cooled:0,bendRad:0}));s.mines=[];s.rivals=[];
 s.raiders=[{id:'vx-rival',x:0,y:0,s:119,baseX:0,baseY:0,life:4,maxLife:4,cool:1.4,phase:0,kind:'raider',vx:0,vy:0}];s.targetKills=1;return s;}
export class PrismRelayFlight{
 #gate;#terminal=null;#acc=0;#prev=false;#checkpoint=null;#tuneBuffer=0;
 constructor(gate){if(!gates.has(gate))throw Error('invalid prism source gate');this.#gate=gate;this.sim=fresh();this.status='fly';this.paused=false;this.awaitNeutral=true;this.index=0;this.tuned=false;this.reason='';this.clock=0;this.saveCheckpoint();}
 get next(){return this.sim.gates[this.index]??null;}
 get near(){const g=this.next,s=this.sim;return !!g&&g.s-s.s>=-.1&&g.s-s.s<=18&&Math.hypot(g.x-s.x,g.y-s.y)<=4.6;}
 saveCheckpoint(){
  const s=this.sim;
  // Restore every native dynamic state that can alter the next fixed tick.
  // Bolt target references are stored by ID so retry never retains the prior
  // simulation's mutable enemy object or silently drops an in-flight event.
  const fields=['x','y','s','vx','vy','speed','baseSpeed','t','hull','cells','captured','kills','boost','hurt','fire','missileCd','slingshotTimer','slingshotSpeed','slingshotChain','finishTime','done','won','aceSpawned','_prevLockId'];
  const sim=Object.fromEntries(fields.map(k=>[k,s[k]]));
  this.#checkpoint={sim,wells:s.wells.map(w=>({...w})),raiders:s.raiders.map(e=>({...e})),index:this.index,
   bolts:s.bolts.map(b=>{const {target,...rest}=b;return{...rest,targetId:target?.id??null,hadTarget:target!==undefined};}),
   bursts:s.bursts.map(b=>({...b})),events:[...s.events],lockIds:s.lockedTargets.map(e=>e.id),primaryId:s.primaryLock?.id??null,inWell:s.inWell?s.wells.indexOf(s.inWell):-1};
 }
 pause(){this.paused=true;this.awaitNeutral=true;this.#acc=0;this.#prev=false;this.#tuneBuffer=0;}
 resume(){this.paused=false;this.awaitNeutral=true;this.#acc=0;this.#prev=false;this.#tuneBuffer=0;}
 retry(){
  if(this.#terminal)return false;const c=this.#checkpoint,s=this.sim=fresh();Object.assign(s,c.sim);s.wells=c.wells.map(w=>({...w}));s.raiders=c.raiders.map(e=>({...e}));
  const target=id=>s.raiders.find(e=>e.id===id)??null;
  s.bolts=c.bolts.map(({targetId,hadTarget,...b})=>hadTarget?{...b,target:target(targetId)}:b);
  s.bursts=c.bursts.map(b=>({...b}));s.events=[...c.events];s.lockedTargets=c.lockIds.map(target).filter(Boolean);s.primaryLock=target(c.primaryId);s.inWell=c.inWell>=0?s.wells[c.inWell]??null:null;
  this.index=c.index;this.tuned=false;s.gates.forEach((g,i)=>Object.assign(g,relayAt(i,s.t),{taken:i<this.index}));this.status='fly';this.reason='';this.resume();return true;
 }
 fault(reason){this.status='retry';this.reason=reason;this.awaitNeutral=true;this.#acc=0;this.#prev=false;this.#tuneBuffer=0;}
 snapshot(){const s=this.sim,e=s.raiders[0];return{status:this.status,reason:this.reason,paused:this.paused,awaitNeutral:this.awaitNeutral,index:this.index,tuned:this.tuned,near:this.near,x:s.x,y:s.y,s:s.s,vx:s.vx,vy:s.vy,speed:s.speed,t:s.t,clock:this.clock,hull:s.hull,cells:s.cells,kills:s.kills,locked:s.primaryLock===e,rival:{x:e.x,y:e.y,s:e.s,life:e.life,max:e.maxLife},markers:s.gates.map(g=>({...g})),bolts:s.bolts.map(b=>({x:b.x,y:b.y,s:b.s,ds:b.ds})),well:s.inWell?true:false};}
 step(dt,c={},token=this.#gate.token){
  if(token!==this.#gate.token||this.#terminal||this.paused||!Number.isFinite(dt)||dt<=0)return null;
  const finish=(ok,reason)=>{const h=Object.freeze({ok,reason,phase:this.#gate.phase,token,qa:this.#gate.qa});issued.set(h,this);this.#terminal=h;return h;};
  if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}
  if(c.skip)return finish(false,'prism bypass');
  if(this.status==='retry'){if(c.tune)this.retry();return null;}
  if(this.status==='arrival'){if(c.tune)return finish(true,'three physical relay passes and native rival defeated');return null;}
  if(this.status!=='fly')return null;
  const tune=!!c.tune&&!this.#prev;this.#prev=!!c.tune;
  if(tune)this.#tuneBuffer=.35;
  // A single authored opponent uses existing native firing, no new weapon mechanics.
  if(c.heavy&&this.sim.missileCd<=0)this.sim.fireSalvo();
  this.#acc+=Math.min(.1,Math.max(0,num(dt)));
  while(this.#acc+1e-10>=STEP&&this.status==='fly'){
   this.#acc=Math.max(0,this.#acc-STEP);this.clock+=STEP;const s=this.sim,prev=s.s;
   s.gates.forEach((g,i)=>Object.assign(g,relayAt(i,s.t+STEP)));
   if(this.#tuneBuffer>0&&this.near){this.tuned=true;this.#tuneBuffer=0;}
   this.#tuneBuffer=Math.max(0,this.#tuneBuffer-STEP);
   s.baseSpeed=c.brake?8:22;s.tick(clamp(num(c.x),-1,1),clamp(num(c.y),-1,1),!!c.fire);
   if(s.wells.some(w=>w.struck)||s.hull<=0){this.fault('Gravity-stone contact or hull failure — retry last tuned relay');break;}
   const g=s.gates[this.index];if(g&&prev<g.s&&s.s>=g.s){
    if(!this.tuned||!g.taken){this.fault(!this.tuned?'Relay passed without a tune — retry last tuned relay':'Relay missed — retry last tuned relay');break;}
    this.index++;this.tuned=false;this.saveCheckpoint();
   }
   if(s.raiders[0].life>0&&s.s>s.raiders[0].s+3){this.fault('VXShip still blocks the road — retry the last tuned relay');break;}
   if(s.done){if(this.index===3&&s.captured===3&&s.kills===1&&s.raiders[0].life<=0&&s.won){this.status='arrival';this.awaitNeutral=true;this.reason='Three relays oriented; the blocked third route requires Verrin on foot';}else this.fault('Prism approach incomplete — retry');break;}
  }
  return null;
 }
 claim(h,phase,token,qa){if(!h||h!==this.#terminal||issued.get(h)!==this||!h.ok||phase!==this.#gate.phase||token!==this.#gate.token||!!qa!==this.#gate.qa||this.status!=='arrival'||this.index!==3||!this.sim.done||!this.sim.won||this.sim.captured!==3||this.sim.kills!==1||this.sim.raiders.some(e=>e.life>0))return false;issued.delete(h);return true;}
}
function disposeRoot(root,seen){if(!root)return;safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!seen.has(r)){seen.add(r);safe(()=>r.dispose?.());}}));for(const child of [...root.children])safe(()=>root.remove(child));}
function centered(src,scale){const root=src.clone(true);root.position.set(0,0,0);root.scale.multiplyScalar(scale);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true),c=b.getCenter(new T.Vector3());root.position.sub(c);return root;}
function centeredActor(src,scale){const pivot=new T.Group();pivot.add(centered(src,scale));return pivot;}
function exactOne(root,name){const a=root.getObjectsByProperty('name',name);if(a.length!==1)throw Error('Prism source anchor '+name);return a[0];}
function fitted(src,radius){const clone=centered(src,1);clone.updateMatrixWorld(true);const b=new T.Box3().setFromObject(clone,true),r=b.getBoundingSphere(new T.Sphere()).radius;if(r<=0||!Number.isFinite(r))throw Error('Prism stone envelope');const g=new T.Group();g.scale.setScalar(radius/r);g.add(clone);return g;}
export function makePrismView(roots){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.1,430),owned=new Set(),standalone=new Set(),seen=new Set();scene.background=new T.Color(0x161e32);scene.fog=new T.FogExp2(0x161e32,.004);scene.add(new T.HemisphereLight(0xd7e3f1,0x69594b,2.15));const key=new T.DirectionalLight(0xfbe3ba,2.3);key.position.set(-7,9,-4);scene.add(key);let closed=false;
 const dispose=()=>{if(closed)return;closed=true;for(const o of owned)disposeRoot(o,seen);for(const r of standalone)if(!seen.has(r)){seen.add(r);safe(()=>r.dispose());}for(const child of [...scene.children])safe(()=>scene.remove(child));};
 const make=(geo,mat)=>{const m=new T.Mesh(geo,mat);owned.add(m);scene.add(m);return m;};
 try{
  const facing=centeredActor(roots.Kestrel,.6);facing.rotation.y=Math.PI/2;const pilot=new T.Group();pilot.add(facing);pilot.name='M11_Prism_Kestrel';scene.add(pilot);
  const rival=centeredActor(exactOne(roots.Fleet,'VXShip'),.52);rival.name='M11_Actual_VXShip';rival.rotation.y=-Math.PI/2;scene.add(rival);
  for(const [i,w] of WELL.entries()){const stone=fitted(exactOne(roots.Stone,'P_MasswrightOrbitStone_0'+(i+1)),w.r-PLAYER_R);stone.name='M11_GravityRock_'+i;stone.position.set(w.x,w.y,-w.s);scene.add(stone);const field=make(new T.TorusGeometry(w.r,.065,5,48),new T.MeshBasicMaterial({color:0x9c7558,transparent:true,opacity:.7}));field.position.copy(stone.position);field.name='M11_GravityBoundary_'+i;}
  for(const side of [-1,1]){const ring=roots.Ring.clone(true);ring.name='M11_ShatteredRingBackdrop_'+side;ring.position.set(side*62,-6,-130);scene.add(ring);}
  const guide=makeFlightGuide([{x:0,y:0,s:0},RELAYS[0],{x:0,y:0,s:119},RELAYS[1],RELAYS[2],{x:0,y:0,s:END}],{name:'M11_RelayFlightRibbon'});scene.add(guide.root);owned.add(guide.root);
  const gateSrc=exactOne(roots.Fleet,'OrbitalGate'),markMat=new T.MeshBasicMaterial({color:0xe5b76b}),tunedMat=new T.MeshBasicMaterial({color:0x88cbc7}),doneMat=new T.MeshBasicMaterial({color:0x6d9374});for(const m of [markMat,tunedMat,doneMat])standalone.add(m);
  const markers=RELAYS.map((r,i)=>{const group=new T.Group();group.name='M11_DriftingRelay_'+i;const model=centered(gateSrc,1.25),baseX=model.position.x;model.name='M11_Outboard_Relay_Hardware_'+i;group.add(model);const halo=new T.Mesh(new T.TorusGeometry(5.1,.12,6,32),markMat);owned.add(halo);group.add(halo);scene.add(group);return{group,halo,model,baseX};});
  const boltMat=new T.MeshBasicMaterial({color:0x91cfc4}),rivalMat=new T.MeshBasicMaterial({color:0xc78069});standalone.add(boltMat);standalone.add(rivalMat);const bolts=Array.from({length:48},()=>{const b=make(new T.BoxGeometry(.08,.08,.85),boltMat);b.visible=false;return b;});
  const lockGeo=new T.BufferGeometry().setFromPoints([[-3,1,-.5],[-3,2,-.5],[-3,2,-.5],[-2,2,-.5],[2,2,-.5],[3,2,-.5],[3,2,-.5],[3,1,-.5],[-3,-1,-.5],[-3,-2,-.5],[-3,-2,-.5],[-2,-2,-.5],[2,-2,-.5],[3,-2,-.5],[3,-2,-.5],[3,-1,-.5]].map(p=>new T.Vector3(...p)));
  const lock=new T.LineSegments(lockGeo,new T.LineBasicMaterial({color:0xffd494}));lock.name='M11_VX_Lock';scene.add(lock);owned.add(lock);
  function pose(s,aspect){if(closed)return;camera.aspect=Number.isFinite(aspect)&&aspect>0?aspect:1;camera.fov=camera.aspect<1?74:56;camera.updateProjectionMatrix();pilot.position.set(s.x,s.y,-s.s);pilot.rotation.set(clamp(s.vy*.018,-.2,.2),-Math.atan2(s.vx,Math.max(14,s.speed))*.45,clamp(-s.vx*.025,-.35,.35),'YXZ');rival.position.set(s.rival.x,s.rival.y,-s.rival.s);rival.visible=s.rival.life>0;lock.position.copy(rival.position);lock.visible=rival.visible&&s.locked&&s.rival.s>s.s;
   markers.forEach((m,i)=>{const p=s.markers[i];m.group.position.set(p.x,p.y,-p.s);/* The authored solid gate model is outboard of the playable envelope; the open drifting ring is a navigation signal, not a rigid gate. */m.model.position.x=m.baseX+Math.sign(RELAYS[i].x)*36-p.x;m.halo.material=i<s.index?doneMat:i===s.index&&s.tuned?tunedMat:markMat;});
   bolts.forEach((b,i)=>{const v=s.bolts[i];b.visible=!!v;if(v){b.position.set(v.x,v.y,-v.s);b.material=v.ds>0?boltMat:rivalMat;}});
   camera.position.set(s.x*.9,s.y+4.2,-s.s+16);camera.lookAt(s.x,s.y,-s.s-22);
  }
  return{scene,camera,pose,dispose};
 }catch(err){dispose();throw err;}
}
export async function mountPrismRelay({gate,loader,fetchAsset,signal,timeoutMs=10000,subtle=globalThis.crypto?.subtle}){
 if(!gates.has(gate)||!subtle)return{active:false,reason:'prism source gate'};
 const ac=new AbortController(),roots={},owned=new Set(),seen=new Set();let closed=false,view,timer,abort;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>view?.dispose());for(const root of owned)disposeRoot(root,seen);owned.clear();};
 const load=async(key,[name,sha])=>{const raw=await fetchAsset(name,ac.signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(closed||ac.signal.aborted)throw Error('prism cancelled');const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');if(hash!==sha||closed||ac.signal.aborted)throw Error('prism SHA mismatch '+name);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('prism scene missing '+name);if(closed||ac.signal.aborted){disposeRoot(g.scene,seen);throw Error('late prism decode');}roots[key]=g.scene;owned.add(g.scene);};
 try{await Promise.race([Promise.all(Object.entries(PIN).map(([k,p])=>load(k,p))),new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('prism cancel'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('prism deadline'));},timeoutMs);})]);if(closed||signal?.aborted)throw Error('prism cancelled');for(const root of Object.values(roots)){let meshes=0;root.traverse(o=>{if(o.isMesh)meshes++;});if(!meshes)throw Error('prism model unavailable');}
 view=makePrismView(roots);const runtime=new PrismRelayFlight(gate);view.pose(runtime.snapshot(),1.6);return{active:true,view,runtime,detach};
 }catch(err){detach();return{active:false,reason:err.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
