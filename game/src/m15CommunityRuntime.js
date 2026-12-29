/** M15 optional physical community route; source rescue, reward and upgrades remain native. */
import * as T from 'three';
import {workshopGate} from './roverWorkshopRuntime.js';
import {loadAssets} from './prototypes/rover-workshop/adapter.mjs';
import {buildSurfaceSampler} from './prototypes/onfoot/runtime/onfoot-engine-adapter.mjs';
import {bindActor} from './prototypes/masswright/mobile/masswright-visual.mjs';
import {M11_HASHES} from './prototypes/masswright/mobile/m11AssetHashes.mjs';
import {HUMAN_ASSETS} from './verrinHumanFamily.js';
export const FLAG='m15Community';
export const ROUTES=[
 [[-5,-3.5],[7.25,-2],[7.25,-.5],[8,0],[13,.5]],
 [[13,.5],[4.75,3.5],[4.75,7],[4.5,7]],
 [[4.5,7],[4.5,8.75]],
 [[4.5,8.75],[4.75,3.5],[10.75,3]],
 [[10.75,3],[12.5,2.5],[13.5,2.5],[13.5,5.25],[10.5,10.5]]
];
const safe=f=>{try{f();}catch{}}, V=(x,y,z)=>new T.Vector3(x,y,z),step=1/60;
export function m15CommunityGate(search,mi,pi,phase,token,prior,finished){const q=new URLSearchParams(search);if(q.get(FLAG)!=='1'||mi!==14)return null;q.set('roverWorkshopLab','1');const gate=workshopGate('?'+q,mi,pi,phase,token,prior,finished);return gate?{...gate,sourcePhase:phase,sourceToken:token}:null;}
export function m15Input(i){const has=k=>i.pressed?.has(k)??false;return{x:Number.isFinite(i.moveX)?i.moveX:0,z:Number.isFinite(i.moveY)?i.moveY:0,look:Number.isFinite(i.lookDX)?i.lookDX:0,action:has('confirm')||has('melee'),assist:has('lock'),skip:has('dash'),pause:has('pause'),held:!!(i.firing||i.aim||i.heavyHeld||i.padHeavy)};}
export function createM15Surface(world,col){
 world.updateMatrixWorld(true);col.updateMatrixWorld(true);
 const floors=[];col.traverse(o=>{if(o.isMesh&&/^COL_/.test(o.name))floors.push(o);});if(floors.length!==6)throw Error('M15 support count');
 const sampler=buildSurfaceSampler(floors,world),ray=new T.Raycaster(),boxes=['RepairPlate','Bench','ToolRack'].map(n=>{const o=world.getObjectByName(n);if(!o)throw Error('missing '+n);return new T.Box3().setFromObject(o);});
 const cache=new Map();function pose(x,z){const key=x.toFixed(4)+','+z.toFixed(4);if(cache.has(key))return cache.get(key)?.clone()??null;
 let p=null;const f=sampler.floor({x,y:1.92,z},.24);if(f){const q=V(x,f.y,z);
 if(!boxes.some(b=>x>b.min.x-.30&&x<b.max.x+.30&&z>b.min.z-.30&&z<b.max.z+.30)&&sampler.bodyClear(q,1.65)&&[[.28,0],[-.28,0],[0,.28],[0,-.28]].every(([dx,dz])=>{const g=sampler.floor({x:x+dx,y:q.y,z:z+dz},.21);return g&&Math.abs(g.y-q.y)<.15;})){
 let clear=true;for(const h of [.32,.88,1.45])for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){ray.set(V(x,q.y+h,z),V(Math.cos(angle),0,Math.sin(angle)));ray.far=.28;if(ray.intersectObject(world,true).length)clear=false;}if(clear)p=q;}}
 if(cache.size>30000)cache.clear();cache.set(key,p);return p?.clone()??null;
 }return {pose,camera:sampler.camera, floors:floors.length};
}
export function validateM15Routes(surface){let checks=0,min=Infinity,max=-Infinity;for(const route of ROUTES)for(let j=1;j<route.length;j++){const a=route[j-1],b=route[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);for(let i=0;i<=n;i++){const t=i/n,p=surface.pose(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);if(!p)throw Error('Unsupported M15 route: '+j+'/'+i);checks++;min=Math.min(min,p.y);max=Math.max(max,p.y);}}return {checks,min,max};}
function corridor(p,route){return route.slice(1).some((b,i)=>{const a=route[i],dx=b[0]-a[0],dz=b[1]-a[1],t=T.MathUtils.clamp(((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(p.x-a[0]-dx*t,p.z-a[1]-dz*t)<=.60;});}
const labels=['Cross the restored bridge to the market','Walk beside the rover. Inspect it from two angles','Walk to the rear service stand. Check the rover','Walk to the bench. Compare cosmetic refits','Walk to the quiet terrace. Return to shelter rescue'];
export class CommunityWalk{
 constructor({surface,view,actor,rover,ramp,displays,phase,opts,token,reducedMotion}){Object.assign(this,{surface,view,actor,rover,ramp,displays,phase,opts,token,reducedMotion});this.p=surface.pose(...ROUTES[0][0]);this.stage=0;this.way=1;this.yaw=Math.PI;this.facing=Math.PI;this.mode='walk';this.assist=false;this.neutral=true;this.paused=false;this.handed=false;this.acc=0;this.inspection=0;this.selected=0;this.repaired=false;this.ramp0=ramp.rotation.x;this.repairClock=0;this.checkpoint=this.p.clone();this.actor.play('Idle');this.pose(0,0);}
 get goal(){return ROUTES[this.stage].at(-1);}
 get arrived(){return Math.hypot(this.p.x-this.goal[0],this.p.z-this.goal[1])<.42;}
 get status(){return{label:this.mode==='inspect'?'Rotate the actual rover view, then confirm':this.mode==='repair'?'Local service check…':this.mode==='refit'?'Compare display options. Confirm visual preview only':labels[this.stage],stage:this.stage+1,mode:this.mode,arrived:this.arrived,repaired:this.repaired,option:this.displays[this.selected]?.name??'baseline',position:this.p.toArray(),assist:this.assist,done:this.done===true};}
 next(){if(this.stage===4){this.done=true;this.neutral=true;return;}this.stage++;this.checkpoint.copy(this.p);this.way=1;this.mode='walk';this.assist=false;}
 pause(){this.paused=true;this.neutral=true;this.acc=0;}
 resume(){this.paused=false;this.neutral=true;this.acc=0;}
 retry(){this.p.copy(this.checkpoint);this.way=1;this.mode='walk';this.done=false;this.assist=false;this.ramp.rotation.x=this.ramp0;this.resume();this.pose(0,0);}
 action(){if(this.mode==='walk'&&this.arrived){if(this.stage===1){this.mode='inspect';this.inspection=0;}else if(this.stage===2){this.mode='repair';this.repairClock=0;}else if(this.stage===3)this.mode='refit';else this.next();}else if(this.mode==='inspect'&&this.inspection>=Math.PI/6)this.next();else if(this.mode==='refit')this.next();}
 pose(dt,speed){this.actor.scene.position.copy(this.p);this.actor.scene.rotation.y=this.facing+Math.PI;this.actor.play(speed>.02?'Walk':'Idle');this.actor.mixer.timeScale=speed>.02?speed/2.1:1;this.actor.update(dt);this.displays.forEach((o,i)=>{o.root.visible=i===this.selected;});
 const target=this.mode==='inspect'?this.rover.position.clone().add(V(0,.8,0)):this.p.clone().add(V(0,1.04,0)),r=this.mode==='inspect'?4.2:4.5,wanted=target.clone().add(V(-Math.sin(this.yaw)*r,2,-Math.cos(this.yaw)*r));this.view.camera.position.copy(this.surface.camera(target,wanted));this.view.camera.lookAt(target);const [x,z]=this.goal;const g=this.surface.pose(x,z);this.view.marker.position.copy(g);this.view.marker.position.y+=.06;this.view.marker.visible=this.mode==='walk';this.view.marker.material.color.set(this.arrived?0x83d6a2:0xe1c06b);}
 tick(dt,c,token){if(this.handed||token!==this.token)return null;const finish=reason=>{this.handed=true;return{phase:this.phase,opts:this.opts,currencyDelta:0,completeSourcePhase:false,reason};};if(c.skip)return finish('optional community bypass');if(this.paused)return null;const neutral=!c.x&&!c.z&&!c.action&&!c.assist&&!c.held&&!c.look;if(this.neutral){if(neutral)this.neutral=false;return null;}if(this.done)return neutral?finish('optional community completed'):null;
 if(c.assist){if(this.mode==='inspect'){this.yaw+=Math.PI/4;this.inspection+=Math.PI/4;}else if(this.mode==='refit')this.selected=(this.selected+1)%this.displays.length;else this.assist=!this.assist;}
 this.yaw-=c.look||0;if(this.mode==='inspect')this.inspection+=Math.abs(c.look||0);if(c.action)this.action();this.acc+=Math.min(.1,Math.max(0,dt||0));let n=0,speed=0;
 while(this.acc+1e-8>=step){this.acc-=step;n++;if(this.mode==='repair'){this.repairClock+=step;this.ramp.rotation.x=this.ramp0+(this.reducedMotion?0:Math.sin(Math.PI*Math.min(1,this.repairClock/1.2))*.32);if(this.repairClock>=1.2||this.reducedMotion){this.ramp.rotation.x=this.ramp0;this.repaired=true;this.next();}continue;}if(this.mode!=='walk'||this.done)continue;
 let dx=-Math.cos(this.yaw)*c.x+Math.sin(this.yaw)*c.z,dz=Math.sin(this.yaw)*c.x+Math.cos(this.yaw)*c.z;
 const route=ROUTES[this.stage];if(this.assist){let g=route[this.way],v=V(g[0]-this.p.x,0,g[1]-this.p.z);if(v.length()<.045&&this.way<route.length-1){this.way++;g=route[this.way];v=V(g[0]-this.p.x,0,g[1]-this.p.z);}if(this.arrived){dx=dz=0;}else{v.multiplyScalar(Math.min(1,v.length()/(2.35*step))/Math.max(v.length(),1e-8));dx=v.x;dz=v.z;}}
 const d=V(dx||0,0,dz||0);if(d.length()>1)d.normalize();d.multiplyScalar(2.35*step);const p=this.surface.pose(this.p.x+d.x,this.p.z+d.z);if(p&&corridor(p,route)){speed=p.distanceTo(this.p)/step;if(speed>.02)this.facing=Math.atan2(p.x-this.p.x,p.z-this.p.z);this.p.copy(p);} }
 this.pose(n*step,speed);return null;
 }
}
function dispose(root){const seen=new Set();safe(()=>root?.removeFromParent());safe(()=>root?.traverse(o=>{for(const x of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(v=>v?.isTexture)])])if(x&&!seen.has(x)){seen.add(x);safe(()=>x.dispose?.());}}));}
export async function mountM15Community({gate,fetchAsset,loader,signal,opts={},choices={},human=false,reducedMotion=false,timeoutMs=9000,subtle=globalThis.crypto?.subtle}){
 if(gate?.mission!=='M15'||!gate.sourcePhase||!subtle)return{active:false,reason:'source gate'};
 let assets,actorRoot,actor,view,abortTimer,abortFn,closed=false;const ac=new AbortController();
 const detach=()=>{if(closed)return;closed=true;ac.abort();safe(()=>actor?.reset());dispose(actorRoot);safe(()=>view?.marker.geometry.dispose());safe(()=>view?.marker.material.dispose());safe(()=>view?.scene.clear());safe(()=>assets?.dispose());};
 function stage(){const pin=human?HUMAN_ASSETS.pose:{name:'Verrin_v002_PosePreview.glb',...M11_HASHES['Verrin_v002_PosePreview.glb']};
 const a=loadAssets({mission:'M15',fetchAsset,loader,signal:ac.signal,timeoutMs:1500,cosmetics:['FinKit','Plating','FluxCell']}).then(v=>{if(closed||ac.signal.aborted){v.dispose();throw Error('late community assets');}assets=v;return v;});
 const b=(async()=>{const raw=await fetchAsset(pin.name,ac.signal),bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==pin.sha256||ac.signal.aborted)throw Error('community actor SHA/abort');const g=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');if(closed||ac.signal.aborted){dispose(g.scene);throw Error('late community actor');}actorRoot=g.scene;return g;})();return Promise.all([a,b]);}
 try{const [a,g]=await Promise.race([stage(),new Promise((_,reject)=>{abortFn=()=>{ac.abort();reject(Error('community cancelled'));};signal?.addEventListener('abort',abortFn,{once:true});if(signal?.aborted)abortFn();abortTimer=setTimeout(()=>{ac.abort();reject(Error('community deadline'));},timeoutMs);})]);
 const {world,beauty,col,rover,kestrel}=a.roots,surface=createM15Surface(world,col),stats=validateM15Routes(surface);if(ac.signal.aborted||signal?.aborted)throw Error('community aborted');
 const bones=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b));});if(bones.size!==59)throw Error('community actor bones');actor=bindActor(g,['Idle','Walk']);
 const plate=new T.Box3().setFromObject(world.getObjectByName('RepairPlate'));rover.position.set(7,plate.max.y,6.9);rover.updateMatrixWorld(true);const rb=new T.Box3().setFromObject(rover);if(rb.min.x<plate.min.x||rb.max.x>plate.max.x||rb.min.z<plate.min.z||rb.max.z>plate.max.z)throw Error('rover plate fit');const ramp=rover.getObjectByName('RoverRearRampPivot');if(!ramp)throw Error('rover ramp');
 const bench=new T.Box3().setFromObject(world.getObjectByName('Bench'));function display(o,x,z,scale){const b=new T.Box3().setFromObject(o),s=b.getSize(V(0,0,0));o.scale.multiplyScalar(scale/Math.max(s.x,s.y,s.z));o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o);o.position.add(V(x-(bb.min.x+bb.max.x)/2,bench.max.y-bb.min.y,z-(bb.min.z+bb.max.z)/2));return o;}
 display(kestrel,10.4,4.6,.9);const displays=[{name:'baseline',root:new T.Group()}];for(const id of ['FinKit','Plating','FluxCell'])if(a.roots[id])displays.push({name:id,root:display(a.roots[id],11.2,4.6,.56)});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.05,140);scene.background=new T.Color(0x776855);scene.fog=new T.FogExp2(0x776855,.012);scene.add(new T.HemisphereLight(0xe1e6d9,0x51443b,2));const light=new T.DirectionalLight(0xffdab0,2.3);light.position.set(8,18,13);scene.add(light);
 const marker=new T.Mesh(new T.RingGeometry(.33,.43,24),new T.MeshBasicMaterial({color:0xe1c06b,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;view={scene,camera,marker};scene.add(beauty,rover,kestrel,g.scene,marker,...displays.map(x=>x.root));
 const runtime=new CommunityWalk({surface,view,actor,rover,ramp,displays,phase:gate.sourcePhase,opts,token:gate.sourceToken,reducedMotion});return{active:true,runtime,view,detach,stats:{...stats,bones:bones.size,geometry:a.stats}};
 }catch(e){detach();return{active:false,reason:e.message};}finally{clearTimeout(abortTimer);signal?.removeEventListener('abort',abortFn);}
}
