// Original noncombat visual two-bone stair adaptation for exact M14 authored 24 treads.
// Physical route/hero contacts remain exclusive adapter authority; no new collision/ladder.
import * as T from './vendor/package/build/three.module.js';
export const STAIR=Object.freeze({x:2.95,topZ:17,bottomZ:10.30,run:6.7/24,rise:4/24,count:24,pace:.8,ankle:.094,footHalf:.105});
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a)),smooth=u=>u*u*(3-2*u);
export function stairRegion(p){return Math.abs(p.x-STAIR.x)<.03&&p.z<=STAIR.topZ+1e-5&&p.z>=STAIR.bottomZ-1e-5;}
export function stairTarget(ext,direction,k){const m=ext.M14;let physical=direction==='down'?k:23-k;if(physical>=0&&physical<24){
 const name='COL_ADD_M14_Stair_'+String(physical).padStart(2,'0'),r=m.colliders.find(x=>x.node===name);if(!r)throw Error('missing authored tread '+name);return{z:-r.center_blender_xyz_m[1]-(direction==='up'?.075:0),y:r.top_m,name};
 }const upper=physical<0;return{z:(upper?STAIR.topZ+STAIR.run/2:STAIR.bottomZ-STAIR.run/2)-(direction==='up'?.075:0),y:upper?2:-2,name:upper?'upper-landing':'lower-landing'};
}
function legalSupport(sampler,x,tar){const q=sampler.floor({x,y:tar.y,z:tar.z},.14);if(!q||q.edgeFallback||Math.abs(q.y-tar.y)>.015)return null;if(tar.name.startsWith('COL_')&&q.node!==tar.name&&!(tar.name==='COL_ADD_M14_Stair_23'&&q.node==='COL_ADD_M14_StairSeamPlate'))return null;return q;}
export function makeStairPose({position,hero,direction,ext,sampler}){
 if(!stairRegion(position)||!['up','down'].includes(direction))return null;
 const dir=direction==='down'?-1:1,progress=direction==='down'?(STAIR.topZ-position.z)/STAIR.run:(position.z-STAIR.bottomZ)/STAIR.run,u=clamp(progress,0,STAIR.count-1e-6),k=Math.floor(u),f=u-k;
 const facing=direction==='down'?Math.PI:0,stanceSide=k%2===0?'L':'R',swingSide=stanceSide==='L'?'R':'L',s0=stairTarget(ext,direction,k),s1=stairTarget(ext,direction,k-1),s2=stairTarget(ext,direction,k+1);
 const sides={L:direction==='down'?-STAIR.footHalf:STAIR.footHalf,R:direction==='down'?STAIR.footHalf:-STAIR.footHalf};
 const stanceX=position.x+sides[stanceSide],swingX=position.x+sides[swingSide];
 const support=legalSupport(sampler,stanceX,s0),from=legalSupport(sampler,swingX,s1),to=legalSupport(sampler,swingX,s2);
 if(!support||!from||!to)return null;
 // Real toe/heel stance footprint, not simply a center support assumption.
 for(const dz of direction==='up'?[.04,.18]:[-.10,.10]){const q=legalSupport(sampler,stanceX,{...s0,z:s0.z+dz});if(!q)return null;}
 const v=direction==='up'?smooth(clamp((f-.18)/.67,0,1)):smooth(f),swingZ=s1.z+(s2.z-s1.z)*v,baseY=s1.y+(s2.y-s1.y)*v;const lift=direction==='up'?.20*(f<.18?smooth(f/.18):f>.85?smooth((1-f)/.15):1):.18*Math.sin(Math.PI*f);let swingY=baseY+lift;
 // Validate actual highest underlying deck surface across toe/heel. Raise swinging foot just enough for riser,
 // but never modify the physical hero or create support; endpoints are exact proven tread centers.
 if(f>.0001&&f<.9999){
  let peak=-Infinity;for(const dz of direction==='up'?[-.17,0,.202]:[-.202,0,.17]){const hit=sampler.floor({x:swingX,y:baseY,z:swingZ+dz},.34);if(!hit)return null;peak=Math.max(peak,hit.y);}
  swingY=Math.max(swingY,peak+.045*Math.sin(Math.PI*f));
 }
 const targets=[{side:stanceSide,z:s0.z,y:support.y+STAIR.ankle,stance:true,node:support.node,x:stanceX},{side:swingSide,z:swingZ,y:swingY+STAIR.ankle,stance:false,x:swingX}];
 // Choose visual pelvis in reachable envelope. Exact rest leg sagittal lengths ~0.435+0.410.
 let pelvis=position.y+.735;
 for(const t of targets){const distance=(t.z-position.z)*dir;const lim=.835;const vMax=Math.sqrt(Math.max(0,lim*lim-distance*distance));pelvis=Math.min(pelvis,t.y+vMax-.004);}
 if(!Number.isFinite(pelvis)||pelvis<Math.min(...targets.map(t=>t.y))+.35||pelvis-hero.pos.y<.45||pelvis-hero.pos.y>1.05)return null;
 return {direction,facing,stanceSide,swingSide,index:k,fraction:f,pelvis,targets,groundY:hero.pos.y};
}
const aq=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));const rad=d=>d*Math.PI/180;
export function applyStairPose(actor,hero,plan){
 const b=actor.bonesByName;if(!b||!plan)return null;const hips=b.Hips;hips.position.set(0,plan.pelvis-hero.pos.y,0);hips.quaternion.identity();
 const dir=plan.direction==='down'?-1:1;const clampErrors=[];
 for(const t of plan.targets){const side=t.side,th=b['Thigh'+side],sh=b['Shin'+side],ft=b['Foot'+side];
  const u=sh.position,v=ft.position; // original local rest translations preserved by locomotion clips.
  const l1=Math.hypot(u.y,u.z),l2=Math.hypot(v.y,v.z),a1=Math.atan2(-u.z,-u.y),a2=Math.atan2(-v.z,-v.y);
  const fw=(t.z-hero.pos.z)*dir,dy=t.y-plan.pelvis;let r=Math.hypot(fw,dy),safe=clamp(r,Math.abs(l1-l2)+1e-5,l1+l2-1e-5);clampErrors.push(Math.abs(r-safe));
  const a=Math.atan2(fw,-dy),c1=Math.acos(clamp((l1*l1+safe*safe-l2*l2)/(2*l1*safe),-1,1)),c2=Math.acos(clamp((l2*l2+safe*safe-l1*l1)/(2*l2*safe),-1,1));
  const hip=a+c1-a1,knee=a-c2-a2-hip;th.quaternion.copy(aq(hip));sh.quaternion.copy(aq(knee));ft.quaternion.copy(aq(-hip-knee));b['Toe'+side]?.quaternion.identity();
 }
 const swing=Math.cos(Math.PI*(plan.index+plan.fraction));
 b.Spine.quaternion.copy(aq(rad(plan.direction==='up'?-7:3)));b.Spine1.quaternion.copy(aq(rad(plan.direction==='up'?-3:0)));b.Chest.quaternion.copy(aq(rad(plan.direction==='up'?-2:0),rad(2*swing)));
 b.Head.quaternion.copy(aq(rad(plan.direction==='up'?5:-2)));b.UpperArmL.quaternion.copy(aq(rad(-18*swing),0,rad(-4)));b.UpperArmR.quaternion.copy(aq(rad(18*swing),0,rad(4)));b.ForearmL.quaternion.copy(aq(rad(25)));b.ForearmR.quaternion.copy(aq(rad(25)));
 actor.scene.position.copy(hero.pos);actor.scene.rotation.y=plan.facing+Math.PI;actor.scene.updateMatrixWorld(true);
 const proof=plan.targets.map(t=>{const q=b['Foot'+t.side].getWorldPosition(new T.Vector3());return{...t,actual:q.toArray(),error:Math.hypot(q.y-t.y,q.z-t.z)};});
 return {stance:proof.find(p=>p.stance),swing:proof.find(p=>!p.stance),clampError:Math.max(...clampErrors)};
}
