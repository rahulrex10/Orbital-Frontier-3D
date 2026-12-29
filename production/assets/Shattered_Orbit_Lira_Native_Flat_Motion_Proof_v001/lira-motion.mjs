import * as T from 'three';
import {compileCollision,verifyCollisionScene,groundBox,resolveM02XZ,needsM02Recovery} from './m02Canyon.js';
export {compileCollision,verifyCollisionScene};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>x*x*(3-2*x);
const SIDES=['Left','Right'],FLOOR='COL_Walkable_StartA',HEEL=.006999872,ANKLE=.149999872-HEEL,WIDTH=.1219999868;
const roty=(p,a)=>p.clone().applyAxisAngle(Y,a);
const centerFoot=(c,side,a)=>c.clone().add(roty(V(side==='Left'?-WIDTH:WIDTH,0,0),a));
export function bindLira(gltf){
 const scene=gltf.scene,bones={},skins=[];scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){skins.push(o);o.skeleton.update();}});
 if(Object.keys(bones).length!==23||skins.length!==25||gltf.animations.map(a=>a.name).sort().join('|')!=='Gesture|Idle')throw Error('Lira native rig mismatch');
 const rest={};for(let[n,b]of Object.entries(bones))rest[n]={q:b.quaternion.clone(),world:b.getWorldQuaternion(new T.Quaternion()),p:b.position.clone(),s:b.scale.clone()};
 const soles={Left:[],Right:[]};for(let skin of skins)for(let i=0;i<skin.geometry.attributes.position.count;i++){const p=skin.localToWorld(skin.getVertexPosition(i,V()));if(p.y<.02)soles[p.x<0?'Left':'Right'].push([skin,i,p]);}
 if(soles.Left.length!==16||soles.Right.length!==16)throw Error('Lira source boot geometry mismatch');return {scene,bones,skins,rest,soles,animations:gltf.animations};
}
const foot=(p,yaw)=>({p:p.clone(),yaw}),copyFeet=fs=>Object.fromEntries(SIDES.map(s=>[s,foot(fs[s].p,fs[s].yaw)]));
export function planLiraFlat(w) {
 const start=V(9.65,4.08,15.25),end=V(9.65,4.08,13.50);let feet=Object.fromEntries(SIDES.map(s=>[s,foot(centerFoot(start,s,0),0)])),yaw=0,t=0,segments=[];
 function add(s,goal,newFootYaw,newBodyYaw,duration,type){
 const from=copyFeet(feet),next=copyFeet(feet);next[s]=foot(goal,newFootYaw);segments.push({t,duration,type,from,next,swing:s,stance:s==='Left'?'Right':'Left',yaw0:yaw,yaw1:newBodyYaw});feet=next;yaw=newBodyYaw;t+=duration;
 }
 function settle(d,type){segments.push({t,duration:d,type,from:copyFeet(feet),next:copyFeet(feet),swing:null,stance:null,yaw0:yaw,yaw1:yaw});t+=d;}
 settle(.40,'Idle');
 // Four alternating forward steps, then close stance. Original native rig only.
 for(let [s,z]of [['Right',14.90],['Left',14.55],['Right',14.20],['Left',13.85],['Right',13.50],['Left',13.50]])add(s,centerFoot(V(9.65,4.08,z),s,0),0,0,.56,'Walk');
 settle(.18,'Hold');
 // 90 degree step-turn with separate swing-foot placement. Planted foot yaw remains constant.
 for(let theta of [Math.PI/4,Math.PI/2]){
  add('Right',centerFoot(end,'Right',theta),theta,yaw+(theta-yaw)*.5,.48,'Turn');
  add('Left',centerFoot(end,'Left',theta),theta,theta,.48,'Turn');
 }settle(.50,'Stop');
 return{segments,total:t,start,end,sourceFloor:FLOOR,turn:Math.PI/2};
}
function worldRot(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));b.updateMatrixWorld(true);}
function rotateRest(a,n,ax,angle,yaw){worldRot(a.bones[n],new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(new T.Quaternion().setFromAxisAngle(ax,angle)).multiply(a.rest[n].world));}
function aim(a,n,next,target,yaw){const b=a.bones[n],origin=b.getWorldPosition(V()),ref=new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(a.rest[n].world),src=a.rest[next].p.clone().normalize().applyQuaternion(ref),dir=target.clone().sub(origin).normalize();worldRot(b,new T.Quaternion().setFromUnitVectors(src,dir).multiply(ref));}
function solveLeg(a,side,target,bodyYaw,footYaw){
 const b=a.bones,h=b[side+'UpLeg'].getWorldPosition(V()),u=target.clone().sub(h),d=u.length(),l1=a.rest[side+'Leg'].p.length(),l2=a.rest[side+'Foot'].p.length(),D=clamp(d,Math.abs(l1-l2)+1e-7,l1+l2-1e-7);if(Math.abs(D-d)>.001)return false;
 u.normalize();const pole=roty(V(0,0,-1),bodyYaw);pole.addScaledVector(u,-pole.dot(u)).normalize();const along=(l1*l1+D*D-l2*l2)/(2*D),knee=h.clone().addScaledVector(u,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)));aim(a,side+'UpLeg',side+'Leg',knee,bodyYaw);aim(a,side+'Leg',side+'Foot',target,bodyYaw);worldRot(b[side+'Foot'],new T.Quaternion().setFromAxisAngle(Y,footYaw).multiply(a.rest[side+'Foot'].world));return b[side+'Foot'].getWorldPosition(V()).distanceTo(target)<.002;
}
function restoreRest(a){for(let[n,b]of Object.entries(a.bones)){b.quaternion.copy(a.rest[n].q);b.position.copy(a.rest[n].p);b.scale.copy(a.rest[n].s);}}
function checkFlat(w,p){const h=groundBox(w,p.x,p.z,p.y);return h&&h.name===FLOOR&&Math.abs(h.top-p.y)<1e-6;}
export function poseLira(a,w,plan,t){
 const seg=plan.segments.find(s=>t<s.t+s.duration-1e-9)??plan.segments.at(-1),f=clamp((t-seg.t)/seg.duration,0,1),s=smooth(f),yaw=seg.yaw0+(seg.yaw1-seg.yaw0)*s;let targets={},footYaw={};
 for(let side of SIDES){let o=seg.from[side],n=seg.next[side],p=o.p.clone().lerp(n.p,s),fy=o.yaw+(n.yaw-o.yaw)*s;
  for(let x of [-.10,.10])for(let z of [-.22,.10])if(!checkFlat(w,p.clone().add(roty(V(x,0,z),fy))))return null;
  p.y+=ANKLE+(seg.swing===side?.075*Math.sin(Math.PI*f):0);targets[side]=p;footYaw[side]=fy;}
 const mid=targets.Left.clone().lerp(targets.Right,.5),physical=V(mid.x,4.08,mid.z);if(!checkFlat(w,physical))return null;
 const test=physical.clone();resolveM02XZ(w,test,.55,physical.y);if(test.distanceTo(physical)>1e-6||needsM02Recovery(w,test))return null;
 // Actual proxy headroom: consider every overhead box overlapping the conservative radius.
 let headroom=Infinity;for(const b of w.boxes){if(b.kind==='reset_volume'||b.bottom<physical.y+.03)continue;let dx=physical.x-b.x,dz=physical.z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz;let ex=Math.max(0,Math.abs(u)-b.w/2),ez=Math.max(0,Math.abs(v)-b.d/2);if(Math.hypot(ex,ez)<.55)headroom=Math.min(headroom,b.bottom-physical.y);}
 if(headroom<1.9)return null;
 restoreRest(a);a.scene.rotation.y=yaw;
 const neutral=!seg.swing&&Math.abs(seg.from.Left.p.distanceTo(seg.from.Right.p)-2*WIDTH)<1e-6;
 let hip=physical.y+.94-HEEL;
 if(!neutral){
  hip-=.045*clamp((Math.hypot(targets.Left.x-targets.Right.x,targets.Left.z-targets.Right.z)-2*WIDTH)/.4,0,1)+.025*Math.sin(Math.PI*f);for(let side of SIDES){let p=targets[side],off=roty(V(side==='Left'?-.111:.111,0,0),yaw).add(physical);let l=a.rest[side+'Leg'].p.length()+a.rest[side+'Foot'].p.length()-1e-7;let d=Math.hypot(p.x-off.x,p.z-off.z);if(d>=l)return null;hip=Math.min(hip,p.y+Math.sqrt(l*l-d*d));}
 }
 a.scene.position.set(physical.x,hip-a.rest.Hips.p.y,physical.z);a.scene.updateMatrixWorld(true);
 if(seg.swing){let amp=Math.sin(Math.PI*f),sgn=seg.swing==='Left'?1:-1;rotateRest(a,'Spine',V(1,0,0),seg.type==='Walk'?-.035*amp:0,yaw);rotateRest(a,'Spine2',V(0,1,0),sgn*.045*amp,yaw);for(let side of SIDES)rotateRest(a,side+'Arm',V(1,0,0),(side===seg.swing?-.18:.18)*amp,yaw);}
 // Neutral rest is exact. Stance IK for all moving poses.
 if(!neutral)for(let side of SIDES)if(!solveLeg(a,side,targets[side],yaw,footYaw[side]))return null;
 a.scene.updateMatrixWorld(true);for(let sk of a.skins)sk.skeleton.update();
 return{physical,targets,footYaw,bodyYaw:yaw,headroom,stage:seg.type,stance:seg.stance,swing:seg.swing,done:t>=plan.total-1e-8,t};
}
export function walker(a,w,plan){
 let t=0,acc=0,pause=false,dead=false,fault=null,pose=poseLira(a,w,plan,0);if(!pose)throw Error('no initial floor');
 function snap(){return {p:a.scene.position.clone(),q:a.scene.quaternion.clone(),b:Object.values(a.bones).map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()])};}
 function restore(s){a.scene.position.copy(s.p);a.scene.quaternion.copy(s.q);for(let[b,p,q,z]of s.b){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(z)}a.scene.updateMatrixWorld(true);for(let sk of a.skins)sk.skeleton.update();}
 let safe=snap();
 return {get time(){return t},get pose(){return pose},get done(){return pose.done},get fault(){return fault},
 pause(v){pause=!!v;acc=0},tick(dt){if(dead||pause||fault||pose.done)return pose;if(!Number.isFinite(dt)||dt<0||dt>.1){acc=0;return pose;}acc+=dt;while(acc>=1/120-1e-10){acc-=1/120;let next=Math.min(plan.total,t+1/120),p;
 try{p=poseLira(a,w,plan,next);}catch(e){fault='pose-error';}
 if(!p){restore(safe);fault||='unsupported-floor';acc=0;break;}t=next;pose=p;safe=snap();if(pose.done){acc=0;break}}return pose},
 dispose(){if(dead)return;dead=true;acc=0;a.scene.removeFromParent();}};
}
