/** Explicit M16.C01 alternate: a delayed rival and a protected civilian flight lane.
 * Native lateral inertial movement and source progression remain the authority. */
import * as T from 'three';
import {Crossing} from './crossing.js';
import {MISSIONS} from './story.js';
export const FLAG='m16MirrorPursuit';
const PIN={
 Kestrel:['Kestrel_base_v001.glb','b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4'],
 Fleet:['frontier-v2.glb','f6489497d31efe28f28d8ec1de9e967b3d6611e2093381ae57ef7e73cada895a'],
 Crystal:['m13_m16_orbital_crystals_batched.glb','05fc943b6e11f59241a70b2614f9a2e2260ec144e229a3c15e5a6f2db36a1bd6'],
 Freighter:['m05_freighter.glb','3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549']
};
const gates=new WeakSet(),issued=new WeakMap(),STEP=1/120,END=288,PLAYER_R=2.9,FLEET_R=4.1;
const num=n=>Number.isFinite(n)?n:0,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),safe=f=>{try{f()}catch{}};
export const PLANES=Object.freeze([54,132,208,246]);
export const PARTITIONS=Object.freeze([{s:90,x:0,y:0,r:4},{s:178,x:0,y:0,r:4.4}].map(Object.freeze));
export function path(lane,s){const sign=lane==='left'?-1:1;const pts=[[0,0,0],[40,sign*11,2],[80,sign*11,2],[100,sign*11,2],[132,-sign*11,2],[178,-sign*11,2],[208,-sign*11,2],[246,0,0],[END,0,0]];if(s<0)return{x:0,y:0,s};for(let j=1;j<pts.length;j++)if(s<=pts[j][0]){const a=pts[j-1],b=pts[j],t=(s-a[0])/(b[0]-a[0]);return{x:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t,s};}return{x:0,y:0,s};}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.s-q.s);
const contact=(p,r)=>PARTITIONS.some(q=>distance(p,q)<r+q.r);
export function mirrorGate(search,mi,pi,phase,token,qa,finished){if(finished||new URLSearchParams(search).get(FLAG)!=='1'||mi!==15||pi!==0||phase!==MISSIONS[15].phases[0]||!Number.isSafeInteger(token)||token<0)return null;const g=Object.freeze({phase,token,qa:!!qa});gates.add(g);return g;}
export function mirrorInput(i){const has=k=>!!i?.pressed?.has(k);return{x:num(i?.moveX),y:num(i?.moveY),boost:!!i?.firing,brake:!!(i?.aim||i?.aimHeld||i?.padAim||i?.heavyHeld||i?.padHeavy),choice:has('lock')?'left':has('melee')?'right':null,confirm:has('confirm')||has('jump'),skip:has('dash'),pause:has('pause'),held:!!i?.aim};}
const neutral=c=>Math.hypot(num(c.x),num(c.y))<.05&&!c.boost&&!c.brake&&!c.choice&&!c.confirm&&!c.skip&&!c.pause&&!c.held;
function fresh(lane){const s=new Crossing(15,{mode:'transit',biome:4,label:'MIRROR PURSUIT'});s.courseLen=END;s.baseSpeed=22;s.maxBoostSpeed=28;s.speed=22;s.gates=PLANES.map(n=>({...path(lane,n),kind:'ring',taken:false}));s.raiders=[];s.wells=[];s.mines=[];s.rivals=[];return s;}
export class MirrorPursuit{
 #gate;#checkpoint;#terminal=null;#acc=0;
 constructor(g){if(!gates.has(g))throw Error('M16 source gate');this.#gate=g;this.status='choose';this.awaitNeutral=true;this.paused=false;this.lane=null;this.cleared=0;this.history=[];this.ship={x:0,y:0,s:-12};this.rival={x:0,y:0,s:18};this.reason='';this.clock=0;this.evaded=false;}
 choose(lane){if(this.status!=='choose'||!['left','right'].includes(lane))return false;this.lane=lane;this.sim=fresh(lane);this.status='fly';this.awaitNeutral=true;this.save();return true;}
 save(){const s=this.sim;this.#checkpoint={state:Object.fromEntries(['x','y','s','vx','vy','speed','t','hull','cells','captured'].map(k=>[k,s[k]])),ship:{...this.ship},rival:{...this.rival},history:this.history.map(x=>({...x})),cleared:this.cleared,evaded:this.evaded,clock:this.clock};}
 pause(){this.paused=true;this.awaitNeutral=true;this.#acc=0;}
 resume(){this.paused=false;this.awaitNeutral=true;this.#acc=0;}
 retry(){if(this.#terminal)return false;if(this.#checkpoint){const c=this.#checkpoint,s=this.sim=fresh(this.lane);Object.assign(s,c.state);s.gates.forEach((g,i)=>g.taken=i<c.state.captured);this.ship={...c.ship};this.rival={...c.rival};this.history=c.history.map(x=>({...x}));this.cleared=c.cleared;this.evaded=c.evaded;this.clock=c.clock;this.status='fly';this.reason='';}else this.status='choose';this.resume();return true;}
 fault(reason){this.status='retry';this.reason=reason;this.awaitNeutral=true;this.#acc=0;}
 snapshot(){const s=this.sim;return{status:this.status,reason:this.reason,lane:this.lane,awaitNeutral:this.awaitNeutral,paused:this.paused,cleared:this.cleared,captured:s?.captured??0,x:s?.x??0,y:s?.y??0,s:s?.s??0,vx:s?.vx??0,vy:s?.vy??0,speed:s?.speed??0,hull:s?.hull??100,ship:{...this.ship},rival:{...this.rival},evaded:this.evaded,clock:this.clock};}
 step(dt,c={},token=this.#gate.token){
 if(this.#terminal||this.paused||token!==this.#gate.token)return null;
 const finish=(ok,reason)=>{const h=Object.freeze({ok,reason,phase:this.#gate.phase,token,qa:this.#gate.qa});issued.set(h,this);this.#terminal=h;return h;};
 if(this.awaitNeutral){if(neutral(c))this.awaitNeutral=false;return null;}if(c.skip)return finish(false,'original crossing requested');
 if(this.status==='choose'){if(c.choice)this.choose(c.choice);return null;}if(this.status==='retry'){if(c.confirm)this.retry();return null;}if(this.status==='arrival'){if(c.confirm)return finish(true,'civilian transport through breach, rival evaded');return null;}if(this.status!=='fly')return null;
 this.#acc+=Math.min(.1,Math.max(0,num(dt)));
 while(this.#acc+1e-10>=STEP&&this.status==='fly'){
 this.#acc=Math.max(0,this.#acc-STEP);this.clock+=STEP;const s=this.sim,p=s.s;s.baseSpeed=c.brake?15:c.boost?28:22;s.tick(clamp(num(c.x),-1,1),clamp(num(c.y),-1,1),false);
 if(contact(s,PLAYER_R)){this.fault('Mirror crystal contact — retry cleared route');break;}
 for(const g of s.gates)if(p<g.s&&s.s>=g.s&&!g.taken){this.fault('True passage missed — retry last cleared route');break;}
 if(this.status!=='fly')break;
 // The real earlier Kestrel route, not a scripted mirrored sprite: rival ahead mirrors recorded lateral decisions with a 3s delay.
 this.history.push({t:s.t,x:s.x,y:s.y,s:s.s});while(this.history.length>1&&this.history[1].t<=s.t-3)this.history.shift();const old=this.history[0];this.rival={x:old.x,y:old.y,s:s.s+18};
 // Preserve delayed decisions outside the collision envelope; divert the physical rival around solid crystals.
 for(const q of PARTITIONS){const dz=Math.abs(this.rival.s-q.s),clear=q.r+2.6+.35,zone=clear+20;const t=clamp((zone-dz)/20,0,1),weight=t*t*(3-2*t),sign=this.lane==='left'?-1:1;const safeX=q.x+sign*(clear+.1);this.rival.x+=(safeX-this.rival.x)*weight;}
 const next=Math.min(this.ship.s+25*STEP,s.s-12);if(next>this.ship.s)Object.assign(this.ship,path(this.lane,next));
 if(contact(this.ship,FLEET_R)||distance(s,this.ship)>43){this.fault('Civilian lane unsafe — retry cleared route');break;}
 // The delayed pursuer must still be in the first lane when pilot reaches opposite second checkpoint.
 if(p<PLANES[1]&&s.s>=PLANES[1]){if(Math.sign(this.rival.x)===Math.sign(s.x)||Math.abs(this.rival.x-s.x)<9){this.fault('Rival anticipated the passage — retry and cross to the opposite lane');break;}this.evaded=true;}
 if(this.cleared<s.captured&&this.ship.s>=PLANES[this.cleared]){this.cleared++;if(this.cleared===s.captured)this.save();}
 if(s.done){if(this.evaded&&this.cleared===PLANES.length&&s.captured===PLANES.length&&this.ship.s>=PLANES.at(-1)){this.status='arrival';this.reason='Civilian transport cleared breach';this.awaitNeutral=true;}else this.fault('Civilian transport not yet clear');break;}
 }return null;
 }
 claim(h,ph,token,qa){if(!h||h!==this.#terminal||issued.get(h)!==this||!h.ok||ph!==this.#gate.phase||token!==this.#gate.token||!!qa!==this.#gate.qa||this.status!=='arrival'||!this.evaded||this.cleared!==4||this.ship.s<PLANES.at(-1))return false;issued.delete(h);return true;}
}
function disposeRoot(root,seen){if(!root)return;safe(()=>root.removeFromParent());safe(()=>root.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!seen.has(r)){seen.add(r);safe(()=>r.dispose?.());}}));for(const child of [...root.children])safe(()=>root.remove(child));}
function centered(src,scale){const root=src.clone(true);root.position.set(0,0,0);root.scale.multiplyScalar(scale);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true),c=b.getCenter(new T.Vector3());root.position.sub(c);return root;}
function fit(src,r){const m=centered(src,1);m.updateMatrixWorld(true);const a=new T.Box3().setFromObject(m,true),rad=a.getBoundingSphere(new T.Sphere()).radius;if(!Number.isFinite(rad)||rad<=0)throw Error('M16 source geometry');const g=new T.Group();g.add(m);g.scale.setScalar(r/rad);return g;}
export function makeMirrorView(roots){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,450),owned=new Set(),seen=new Set(),standalone=new Set();scene.background=new T.Color(0x211a2b);scene.fog=new T.FogExp2(0x211a2b,.003);
 scene.add(new T.HemisphereLight(0xe1d4ef,0x624843,2.1));const key=new T.DirectionalLight(0xe3c4af,2.2);key.position.set(-10,12,8);scene.add(key);let closed=false;
 const dispose=()=>{if(closed)return;closed=true;for(const o of owned)disposeRoot(o,seen);for(const r of standalone)if(!seen.has(r)){seen.add(r);safe(()=>r.dispose());}for(const c of [...scene.children])safe(()=>scene.remove(c));};
 const add=(geo,mat)=>{const o=new T.Mesh(geo,mat);owned.add(o);scene.add(o);return o;};
 try{const player=fit(roots.Kestrel,PLAYER_R-.12),ship=fit(roots.Freighter,FLEET_R-.12),vx=roots.Fleet.getObjectsByProperty('name','VXShip');if(vx.length!==1)throw Error('M16 original VXShip absent');const rival=fit(vx[0],2.6);player.name='M16_Kestrel';ship.name='M16_Civilian_Freighter';rival.name='M16_Actual_VXShip';scene.add(player,ship,rival);
 for(const side of [-1,1]){const w=roots.Crystal.clone(true);w.name='M16_Crystal_Outer_'+side;w.updateMatrixWorld(true);const b=new T.Box3().setFromObject(w,true);w.position.set(side===1?36-b.min.x:-36-b.max.x,-4,-145);scene.add(w);}
 for(const q of PARTITIONS){const m=add(new T.IcosahedronGeometry(q.r,1),new T.MeshStandardMaterial({color:0x81657c,roughness:.78,metalness:.14,flatShading:true}));m.position.set(q.x,q.y,-q.s);m.name='M16_MirrorCrystal_'+q.s;}
 const trueMat=new T.MeshBasicMaterial({color:0x8ad1c6}),ghostMat=new T.MeshBasicMaterial({color:0xb46e93,transparent:true,opacity:.43}),doneMat=new T.MeshBasicMaterial({color:0x778f77});for(const m of [trueMat,ghostMat,doneMat])standalone.add(m);
 const rings=PLANES.map((n,i)=>{const a=add(new T.TorusGeometry(8.3,.13,6,32),trueMat),b=add(new T.TorusGeometry(8.3,.07,6,32),ghostMat);a.name='M16_TruePassage_'+i;b.name='M16_Decoy_'+i;return{a,b,n};});
 function pose(s,aspect){if(closed)return;camera.aspect=aspect>0?aspect:1;camera.updateProjectionMatrix();player.position.set(s.x,s.y,-s.s);player.rotation.set(clamp(s.vy*.018,-.2,.2),-Math.atan2(s.vx,Math.max(15,s.speed))*.45,clamp(-s.vx*.025,-.3,.3),'YXZ');ship.position.set(s.ship.x,s.ship.y,-s.ship.s);rival.position.set(s.rival.x,s.rival.y,-s.rival.s);rings.forEach(({a,b,n},i)=>{const p=path(s.lane??'left',n);a.position.set(p.x,p.y,-n);a.material=i<s.cleared?doneMat:trueMat;b.position.set(-p.x,p.y,-n-1.7);b.visible=!!s.lane&&i<3&&Math.abs(p.x)>1;});const cx=(Math.min(s.x,s.ship.x,s.rival.x)+Math.max(s.x,s.ship.x,s.rival.x))*.5;camera.position.set(cx,s.y+10,-s.ship.s+(camera.aspect<1?38:24));camera.lookAt(cx,s.y,-s.s-9);}
 return{scene,camera,pose,dispose};
 }catch(e){dispose();throw e;}
}
export async function mountMirrorPursuit({gate,loader,fetchAsset,signal,timeoutMs=10000,subtle=globalThis.crypto?.subtle}){
 if(!gates.has(gate)||!subtle)return{active:false,reason:'mirror source gate'};
 const ac=new AbortController(),roots={},owned=new Set(),seen=new Set();let closed=false,view,timer,abort;
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>view?.dispose());for(const root of owned)disposeRoot(root,seen);owned.clear();};
 const load=async(key,[name,sha])=>{const raw=await fetchAsset(name,ac.signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(closed||ac.signal.aborted)throw Error('mirror cancelled');const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');if(hash!==sha||closed||ac.signal.aborted)throw Error('mirror SHA mismatch '+name);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('mirror scene missing '+name);if(closed||ac.signal.aborted){disposeRoot(g.scene,seen);throw Error('late mirror decode');}roots[key]=g.scene;owned.add(g.scene);};
 try{await Promise.race([Promise.all(Object.entries(PIN).map(([k,p])=>load(k,p))),new Promise((_,reject)=>{abort=()=>{ac.abort();reject(Error('mirror cancel'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{ac.abort();reject(Error('mirror deadline'));},timeoutMs);})]);if(closed||signal?.aborted)throw Error('mirror cancelled');for(const root of Object.values(roots)){let meshes=0;root.traverse(o=>{if(o.isMesh)meshes++;});if(!meshes)throw Error('mirror model unavailable');}
 for(const lane of ['left','right'])for(let s=-12;s<=END;s+=.1)if(contact(path(lane,s),FLEET_R))throw Error('M16 unsupported civilian route at '+s);view=makeMirrorView(roots);const runtime=new MirrorPursuit(gate);view.pose(runtime.snapshot(),1.6);return{active:true,view,runtime,detach};
 }catch(err){detach();return{active:false,reason:err.message};}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
