// Native original faction Idle/Walk upper-body, measured local skin/leg IK for flat guided corridor.
// Uses exact explicit human profile registration, no source game/reward callbacks.
import * as T from '../human_locomotion_recovery/verrin/adapter/vendor/package/build/three.module.js';
import {groundBox,resolveM02XZ,needsM02Recovery} from '../human_locomotion_recovery/taro/source/m02Canyon.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=f=>f*f*(3-2*f),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),lerpAngle=(a,b,t)=>a+wrap(b-a)*t;
const flatNode=n=>/^COL_Walkable_(StartA|StartB|PreStair)$/.test(n),STEP=1/120;
function floor(w,x,z,y=4.08){let g=groundBox(w,x,z,y);return g&&flatNode(g.name)&&Math.abs(g.top-y)<.002?g:null}
function heading(a,b){return Math.atan2(-(b.x-a.x),-(b.z-a.z));}
export function bindFactionActor(gltf,profile){
 const scene=gltf.scene,bones={},skins=[],rest={};scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){skins.push(o);o.skeleton.update();}});
 if(Object.keys(bones).length!==59||skins.length!==profile.skinPrimitives)throw Error('faction native rig/skin mismatch');
 for(const [n,b] of Object.entries(bones))rest[n]={p:b.position.clone(),q:b.quaternion.clone(),world:b.getWorldQuaternion(new T.Quaternion()),wp:b.getWorldPosition(V()),s:b.scale.clone()};
 const soles={L:[],R:[]},lower={L:[],R:[]},bounds=new T.Box3(),v=V();
 for(const skin of skins)for(let i=0;i<skin.geometry.attributes.position.count;i++){skin.localToWorld(skin.getVertexPosition(i,v));bounds.expandByPoint(v);if(Math.abs(v.x)>.025&&Math.abs(v.x)<.35){let side=v.x<0?'L':'R';if(v.y<.025)soles[side].push([skin,i]);if(v.y<.22)lower[side].push([skin,i]);}}
 if(soles.L.length<20||soles.R.length<20)throw Error('original faction soles unavailable');
 const clip=Object.fromEntries(['Idle','Walk'].map(n=>{let c=gltf.animations.find(a=>a.name===n);if(!c)throw Error('missing native '+n);return[n,c]})),mixer=new T.AnimationMixer(scene);
 const ankle={},sideX={};for(let s of ['L','R']){let min=Infinity;for(let [o,i] of soles[s])min=Math.min(min,o.localToWorld(o.getVertexPosition(i,V())).y);ankle[s]=rest['Foot'+s].wp.y-min;sideX[s]=rest['Foot'+s].wp.x;}
 return{scene,bones,skins,rest,soles,lower,clip,mixer,ankle,sideX,bounds,current:null};
}
function nativePose(a,name,t){if(a.current!==name){a.mixer.stopAllAction();const n=a.mixer.clipAction(a.clip[name]);n.reset().setLoop(T.LoopRepeat,Infinity).play();a.current=name;}a.mixer.setTime(t%a.clip[name].duration);}
function sync(a){a.scene.updateMatrixWorld(true);for(const skin of a.skins)skin.skeleton.update()}
function setWorld(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));b.updateMatrixWorld(true);}
function aim(a,name,child,target,yaw){const b=a.bones[name],origin=b.getWorldPosition(V()),ref=a.rest[name].world.clone().premultiply(new T.Quaternion().setFromAxisAngle(Y,yaw)),base=a.rest[child].p.clone().normalize().applyQuaternion(ref),goal=target.clone().sub(origin).normalize();setWorld(b,new T.Quaternion().setFromUnitVectors(base,goal).multiply(ref));}
function leg(a,s,target,footYaw,bodyYaw){
 const thigh='Thigh'+s,shin='Shin'+s,foot='Foot'+s,toe='Toe'+s,hip=a.bones[thigh].getWorldPosition(V()),u=target.clone().sub(hip),d=u.length(),l1=a.rest[shin].p.length(),l2=a.rest[foot].p.length(),D=clamp(d,Math.abs(l1-l2)+1e-5,l1+l2-1e-5);if(Math.abs(D-d)>.002)return false;
 u.normalize();let pole=V(0,0,-1).applyAxisAngle(Y,bodyYaw);pole.addScaledVector(u,-pole.dot(u)).normalize();let along=(l1*l1+D*D-l2*l2)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-along*along)),knee=hip.clone().addScaledVector(u,along).addScaledVector(pole,h);
 aim(a,thigh,shin,knee,bodyYaw);aim(a,shin,foot,target,bodyYaw);setWorld(a.bones[foot],a.rest[foot].world.clone().premultiply(new T.Quaternion().setFromAxisAngle(Y,footYaw)));a.bones[toe].quaternion.copy(a.rest[toe].q);return a.bones[foot].getWorldPosition(V()).distanceTo(target)<.003;
}
export function planFactionRoute(world,verifiedRoutes){
 if(!Array.isArray(verifiedRoutes)||verifiedRoutes.length<1||verifiedRoutes.some(r=>!r.ok||r.stock.stairs.length||r.stock.samples.some(p=>Math.abs(p[1]-4.08)>.002)))return null;
 const centers=[];for(let r of verifiedRoutes){for(let j=1;j<r.path.length;j++){let [x,_,z]=r.path[j-1],[x2,__,z2]=r.path[j],a=V(x,4.08,z),b=V(x2,4.08,z2);if(!centers.length)centers.push(a);else if(centers.at(-1).distanceTo(a)>.03)return null;let n=Math.ceil(a.distanceTo(b)/.36);for(let i=1;i<=n;i++)centers.push(a.clone().lerp(b,i/n));}}
 if(centers.length<3)return null;
 const yaw=centers.map((p,i)=>heading(centers[Math.max(0,i-1)],centers[Math.min(centers.length-1,i+1)]));
 for(let i=0;i<centers.length;i++){let p=centers[i],c=p.clone();if(!floor(world,p.x,p.z))return null;resolveM02XZ(world,c,.45,p.y);if(c.distanceTo(p)>1e-5||needsM02Recovery(world,p))return null;
  for(let x of [-.23,.23])for(let z of [-.23,.23]){let q=V(x,0,z).applyAxisAngle(Y,yaw[i]).add(p);if(!floor(world,q.x,q.z))return null;}
  if(i&&Math.abs(wrap(yaw[i]-yaw[i-1]))>.45)return null; // route heading only; sharp turns require an authored turn gait.
 }return{centers,yaw};
}
function poseAt(a,w,plan,time,stepSec,mode='Walk'){
 const last=plan.centers.length-1,u=clamp(time/stepSec,0,last+1),k=Math.min(last,Math.floor(u)),f=clamp(u-k,0,1),s=ease(f),stance=k%2===0?'L':'R',swing=stance==='L'?'R':'L';
 const index=i=>clamp(i,0,last),at=i=>plan.centers[index(i)],angle=i=>plan.yaw[index(i)],mid=(a,b)=>a.clone().lerp(b,.5);
 const from=at(k-1),support=at(k),to=at(k+1),root=mid(from,support).lerp(mid(support,to),f),bodyYaw=lerpAngle(lerpAngle(angle(k-1),angle(k),.5),lerpAngle(angle(k),angle(k+1),.5),f);
 let ground=floor(w,root.x,root.z);if(!ground)return null;root.y=ground.top;const check=root.clone();resolveM02XZ(w,check,.45,root.y);if(check.distanceTo(root)>1e-5||needsM02Recovery(w,root))return null;
 const targets={};for(let side of ['L','R']){
  let isStance=side===stance,fy=isStance?angle(k):lerpAngle(angle(k-1),angle(k+1),s);
  const offset=(p,yaw)=>p.clone().add(V(a.sideX[side],0,0).applyAxisAngle(Y,yaw));
  let p=isStance?offset(support,fy):offset(from,angle(k-1)).lerp(offset(to,angle(k+1)),s);
  let same=from.distanceTo(to)<1e-8,lift=isStance||same?0:.105*Math.sin(Math.PI*f);
  for(let x of [-.095,.095])for(let z of [-.16,.15]){let q=V(x,0,z).applyAxisAngle(Y,fy).add(p);if(!floor(w,q.x,q.z))return null;}
  p.y=ground.top+a.ankle[side]+lift;targets[side]={p,fy,lift,stance:isStance||same};
 }
 // Preserve native Idle/Walk upper-body motion, but do not let its visibly sliding lower body drive translation.
 // Existing original leg bone offsets/scale and rest rotations are kept and transformed by local original IK.
 if(u>=last+1)mode='Idle';nativePose(a,mode,time);
 for(const s of ['L','R'])for(const n of ['Thigh','Shin','Foot','Toe']){let b=a.bones[n+s],r=a.rest[n+s];b.position.copy(r.p);b.quaternion.copy(r.q);b.scale.copy(r.s)}
 const h=a.bones.Hips;h.position.copy(a.rest.Hips.p);h.quaternion.copy(a.rest.Hips.q);h.scale.copy(a.rest.Hips.s);
 let pelvis=ground.top+.87;for(let side of ['L','R']){let hip=V(a.rest['Thigh'+side].p.x,0,0).applyAxisAngle(Y,bodyYaw).add(root),t=targets[side].p,L=a.rest['Shin'+side].p.length()+a.rest['Foot'+side].p.length()-.025,dh=Math.hypot(t.x-hip.x,t.z-hip.z);pelvis=Math.min(pelvis,t.y+Math.sqrt(Math.max(0,L*L-dh*dh)));}
 if(pelvis-root.y<.61)return null;
 a.scene.position.set(root.x,pelvis-a.rest.Hips.p.y,root.z);a.scene.rotation.y=bodyYaw;sync(a);
 for(let side of ['L','R'])if(!leg(a,side,targets[side].p,targets[side].fy,bodyYaw))return null;
 sync(a);
 // Measure actual skin-specific low vertices and apply bounded ankle Y correction (not root/collision).
 // The guard boot/shin differs from both civilian costumes, so no shared table assumes identical clearance.
 for(let side of ['L','R']){
  let min=Infinity;for(let[o,i]of a.lower[side])min=Math.min(min,o.localToWorld(o.getVertexPosition(i,V())).y);let wanted=ground.top+targets[side].lift,dy=wanted-min;
  if(Math.abs(dy)>.055)return null;
  if(Math.abs(dy)>.0005){targets[side].p.y+=dy;if(!leg(a,side,targets[side].p,targets[side].fy,bodyYaw))return null;sync(a);}
 }
 return {position:root.toArray(),heading:bodyYaw+Math.PI,grounded:true,contact:{node:ground.name,y:ground.top,edgeFallback:false},stair:null,mode:u>=last+1?'Arrived':mode==='Idle'?'Hold':'Walk',animation:mode+' native upper + measured flat-route IK',done:u>=last+1,stance,swing,targets,step:k,fraction:f};
}
export function makeFactionWalker(actor,world,plan){
 const stepSec=actor.clip.Walk.duration/2;let t=0,acc=0,paused=false,disposed=false,fault=null,stopAt=null,held=true;
 let p=poseAt(actor,world,plan,t,stepSec,'Idle');if(!p)throw Error('initial faction pose rejected');
 const snapshot=()=>({p:actor.scene.position.clone(),q:actor.scene.quaternion.clone(),bones:Object.values(actor.bones).map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()])});
 let stable=snapshot();function restore(){actor.scene.position.copy(stable.p);actor.scene.quaternion.copy(stable.q);for(let[b,x,q,s]of stable.bones){b.position.copy(x);b.quaternion.copy(q);b.scale.copy(s);}sync(actor);}
 function doPose(next,mode){try{let result=poseAt(actor,world,plan,next,stepSec,mode);if(!result)throw Error('unverified faction foot/body support');p=result;t=next;stable=snapshot();return true;}catch(e){restore();fault=e.message;acc=0;return false;}}
 return {get pose(){return p},get time(){return t},get fault(){return fault},stepSec,
 advance(dt,guide){if(disposed||paused||fault||p.done)return;if(!Number.isFinite(dt)||dt<0){acc=0;return;}
  if(guide){held=false;stopAt=null;}else if(!held&&stopAt===null)stopAt=Math.ceil((t-1e-9)/stepSec)*stepSec;
  if(held&&!guide)return;
  acc+=Math.min(dt,.1);while(acc>=STEP-1e-9){acc=Math.max(0,acc-STEP);
   let next=t+STEP;
   if(stopAt!==null&&next>=stopAt-1e-9){if(doPose(stopAt,'Idle')){held=true;stopAt=null;}acc=0;break;}
   if(!doPose(next,'Walk')||p.done){acc=0;break;}
  }
 },pause(v){paused=!!v;acc=0;held=true;stopAt=null;},recover(){if(fault)return false;held=true;stopAt=null;acc=0;return true;},dispose(){if(disposed)return;disposed=true;actor.scene.removeFromParent();acc=0;}};
}
export function factionDriver(a,walker,profile,hash){
 let disposed=false;return{descriptor:{species:'human',rigBones:Object.keys(a.bones).length,skinPrimitives:a.skins.length,assetSha256:hash},driver:{
 read(){if(disposed||walker.fault)throw Error(walker.fault||'detached faction actor');let {targets,...pub}=walker.pose;return pub;},advance(dt,i){walker.advance(dt,i.guide);if(walker.fault)throw Error(walker.fault);},pause:v=>walker.pause(v),recover:()=>walker.recover(),dispose(){disposed=true;walker.dispose();}}};
}
