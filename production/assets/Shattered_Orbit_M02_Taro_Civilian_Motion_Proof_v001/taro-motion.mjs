// Isolated, scripted noncombat visitor route. Original actor/rig unchanged.
import * as T from 'three';
import {groundBox,resolveM02XZ,needsM02Recovery} from './source/m02Canyon.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>x*x*(3-2*x);
const ANKLE=.13530016, SIDE=.11102, MAXREACH=.710;
const yawFor=(a,b)=>Math.atan2(-(b.x-a.x),-(b.z-a.z));
const floor=(w,x,z,y=999)=>groundBox(w,x,z,y);
function pointOn(points,z){for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i];if(z>=Math.min(a[2],b[2])-1e-7&&z<=Math.max(a[2],b[2])+1e-7){let t=(z-a[2])/(b[2]-a[2]);return V(a[0]+(b[0]-a[0])*t,0,z)}}throw Error('path not Z monotonic');}
function anchor(w,points,z){let p=pointOn(points,z),f=floor(w,p.x,z);if(!f)throw Error('unsupported anchor');p.y=f.top;return p;}
export function planRoute(w,r){
 if(!r?.ok||r.path.length!==2)return null; // only exact verified monotonic corridor; no general path claims
 let points=r.path,dir=Math.sign(points[1][2]-points[0][2]);if(!dir)return null;
 let starts=points[0][2],ends=points[1][2],yaw=yawFor(anchor(w,points,starts),anchor(w,points,ends));
 let stairs=w.floors.filter(b=>/^COL_Stair[1-8]$/.test(b.name)).sort((a,b)=>(a.z-b.z)*dir);
 let near=stairs[0].z-dir*.52,far=stairs.at(-1).z+dir*.52;if((near-starts)*dir<0||(ends-far)*dir<0)return null;
 let steps=[starts];function addFlat(to){let from=steps.at(-1),n=Math.ceil(Math.abs(to-from)/.40);for(let j=1;j<=n;j++)steps.push(from+(to-from)*j/n);}
 addFlat(near);for(let s of stairs)steps.push(s.z+(s.name==='COL_Stair8'?(dir<0?.13:.045):0));steps.push(far);addFlat(ends);
 let centers=steps.map(z=>anchor(w,points,z));
 // Both feet have supported sole-width and fore/aft footprint at each anchor.
 for(let c of centers){let b=floor(w,c.x,c.z);for(let x of [-.18,.18])for(let f of [-.08,.18]){let v=V(x,0,-f).applyAxisAngle(V(0,1,0),yaw).add(c);let h=floor(w,v.x,v.z,c.y);if(!h||Math.abs(h.top-c.y)>.001){console.error('anchor rejected',c.toArray(),v.toArray(),h?.name,h?.top);return null;}}let p=c.clone();resolveM02XZ(w,p,.45,c.y);if(p.distanceTo(c)>1e-5||needsM02Recovery(w,p))return null;}
 return {centers,yaw,stepSec:.72,route:r};
}
export function bindActor(gltf){
 const scene=gltf.scene,bones={},skins=[];scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){skins.push(o);o.skeleton.update();}});
 if(Object.keys(bones).length!==23||skins.length!==16)throw Error('actor mismatch');
 const rest={};for(let [n,b] of Object.entries(bones))rest[n]={q:b.quaternion.clone(),world:b.getWorldQuaternion(new T.Quaternion()),p:b.position.clone(),s:b.scale.clone()};
 const soles={Left:[],Right:[]};for(let skin of skins)for(let i=0;i<skin.geometry.attributes.position.count;i++){let p=skin.localToWorld(skin.getVertexPosition(i,V()));if(p.y<.018)soles[p.x<0?'Left':'Right'].push([skin,i]);}
 if(soles.Left.length<20||soles.Right.length<20)throw Error('missing original sole vertices');
 return {scene,bones,skins,rest,soles,animations:gltf.animations};
}
function setWorld(b,q){let p=b.parent.getWorldQuaternion(new T.Quaternion()).invert();b.quaternion.copy(p.multiply(q));b.updateMatrixWorld(true);}
function rotateRest(actor,name,axis,angle,yaw){let b=actor.bones[name],r=actor.rest[name],q=new T.Quaternion().setFromAxisAngle(axis,angle).multiply(r.world);q.premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw));setWorld(b,q);}
function aim(actor,name,child,target,yaw){let b=actor.bones[name],origin=b.getWorldPosition(V()),ref=actor.rest[name].world.clone().premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw)),base=actor.rest[child].p.clone().normalize().applyQuaternion(ref),goal=target.clone().sub(origin).normalize(),q=new T.Quaternion().setFromUnitVectors(base,goal).multiply(ref);setWorld(b,q);}
function poseLeg(a,side,target,yaw){let b=a.bones,hip=b[side+'UpLeg'].getWorldPosition(V()),u=target.clone().sub(hip),d=u.length(),l1=a.rest[side+'Leg'].p.length(),l2=a.rest[side+'Foot'].p.length(),D=clamp(d,Math.abs(l1-l2)+1e-5,l1+l2-1e-5);if(Math.abs(D-d)>.003){console.error('reach',side,d,D);return false;}
 u.normalize();let pole=V(0,0,-1).applyAxisAngle(V(0,1,0),yaw);pole.addScaledVector(u,-pole.dot(u)).normalize();let along=(l1*l1+D*D-l2*l2)/(2*D),height=Math.sqrt(Math.max(0,l1*l1-along*along)),knee=hip.clone().addScaledVector(u,along).addScaledVector(pole,height);aim(a,side+'UpLeg',side+'Leg',knee,yaw);aim(a,side+'Leg',side+'Foot',target,yaw);setWorld(b[side+'Foot'],a.rest[side+'Foot'].world.clone().premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw)));return b[side+'Foot'].getWorldPosition(V()).distanceTo(target)<.005;
}
function footprint(w,p,yaw){let h=-Infinity;for(let x of [-.065,.065])for(let z of [-.176,.07]){let q=V(x,0,z).applyAxisAngle(V(0,1,0),yaw).add(p);let f=floor(w,q.x,q.z);if(!f)return null;h=Math.max(h,f.top);}return h;}
export function poseAt(a,w,plan,t){
 const c=plan.centers,last=c.length-1,u=clamp(t/plan.stepSec,0,last+1),k=Math.min(last,Math.floor(u)),f=Math.min(1,u-k),s=smooth(f),stance=k%2===0?'Left':'Right',swing=stance==='Left'?'Right':'Left';
 const at=i=>c[clamp(i,0,last)],mid=(a,b)=>a.clone().lerp(b,.5);
 let from=at(k-1),to=at(k+1),support=at(k),root=mid(from,support).lerp(mid(support,to),f);
 let y=floor(w,root.x,root.z);if(!y)return null;let physical=V(root.x,y.top,root.z),check=physical.clone();resolveM02XZ(w,check,.45,y.top);if(check.distanceTo(physical)>1e-5||needsM02Recovery(w,physical))return null;
 let targets={};for(let side of ['Left','Right']){let p=side===stance?support.clone():from.clone().lerp(to,s);p.add(V(side==='Left'?-SIDE:SIDE,0,0).applyAxisAngle(V(0,1,0),plan.yaw));let h=footprint(w,p,plan.yaw);if(h===null)return null;
  if(side===swing&&f>1e-8&&f<1-1e-8) p.y=Math.max(p.y+.12*Math.sin(Math.PI*f),h+.035*Math.sin(Math.PI*f));else if(Math.abs(h-p.y)>.001)return null;p.y+=ANKLE;targets[side]=p;
 }
 let pelvis= Math.min(...Object.values(targets).map(p=>p.y+Math.sqrt(Math.max(0,MAXREACH**2-(Math.hypot(p.x-root.x,p.z-root.z))**2))-.018));pelvis=Math.min(pelvis,root.y+.81);
 if(!Number.isFinite(pelvis)||pelvis-root.y<.43){console.error('pelvis',k,f,pelvis-root.y);return null;}
 a.scene.position.set(root.x,pelvis-a.rest.Hips.p.y,root.z);a.scene.rotation.y=plan.yaw;
 for(let [n,b] of Object.entries(a.bones)){b.quaternion.copy(a.rest[n].q);b.position.copy(a.rest[n].p);b.scale.copy(a.rest[n].s);}
 a.scene.updateMatrixWorld(true);
 // Upper body stays restrained. No attack, no targeting, no actor retargeting.
 let phase=Math.cos(Math.PI*(k+f)),factor=(k===0?f:k===last?1-f:1),lean=Math.abs(to.y-from.y)>.1?-.06:-.025;
 rotateRest(a,'Spine',V(1,0,0),lean,plan.yaw);rotateRest(a,'Spine2',V(0,1,0),phase*.035*factor,plan.yaw);
 for(let side of ['Left','Right'])rotateRest(a,side+'Arm',V(1,0,0),phase*.20*factor*(side==='Left'?1:-1),plan.yaw);
 for(let side of ['Left','Right'])if(!poseLeg(a,side,targets[side],plan.yaw))return null;
 a.scene.updateMatrixWorld(true);for(let skin of a.skins)skin.skeleton.update();
 return {physical,stance,swing,targets,step:k,progress:f,done:u>=last+1};
}
export function makeWalker(actor,world,plan){
 let time=0,acc=0,paused=false,disposed=false,fault=null,pose=poseAt(actor,world,plan,0);if(!pose)throw Error('initial actor unsupported');
 const snap=()=>({p:actor.scene.position.clone(),q:actor.scene.quaternion.clone(),bones:Object.values(actor.bones).map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()])});
 const restore=s=>{actor.scene.position.copy(s.p);actor.scene.quaternion.copy(s.q);for(let[b,p,q,scale]of s.bones){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(scale)}actor.scene.updateMatrixWorld(true);for(let s of actor.skins)s.skeleton.update();};
 let safe=snap();
 return {get time(){return time},get pose(){return pose},get done(){return pose.done},get fault(){return fault},
 pause(v){paused=!!v;acc=0},
 tick(dt){if(disposed||paused||fault||pose.done)return pose;if(!Number.isFinite(dt)||dt<0){acc=0;return pose;}acc+=clamp(dt,0,.1);
 while(acc>=1/120-1e-10){acc-=1/120;let next=time+1/120,p;
 try{p=poseAt(actor,world,plan,next);}catch(e){fault='pose-error';}
 if(!p){restore(safe);fault ||= 'unsupported-route';acc=0;return pose;}
 time=next;pose=p;safe=snap();if(p.done){acc=0;break}
 }return pose;},
 dispose(){if(disposed)return;disposed=true;acc=0;actor.scene.removeFromParent();}
 };
}
