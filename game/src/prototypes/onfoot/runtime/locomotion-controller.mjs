// Original M14 optional movement state: route-constrained, no free lateral steering.
import {STAIR,stairRegion,makeStairPose,applyStairPose} from './stair-locomotion.mjs';
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class ChoirMovement{
 constructor(actor,hero){this.actor=actor;this.yaw=hero.yaw;this.state='Idle';this.modes=new Set(['Idle']);this.stairContacts={up:new Set(),down:new Set()};this.stairSamples={up:0,down:0};this.maxFootError=0;this.turnFrames=0;this.lastStair=null;}
 target(core,lower,input){if(lower){if(stairRegion(lower.position))return lower.state==='return'?0:Math.PI;const d=lower.state==='return'?-1:1,s=lower.s,path=lower.lower.path;
  const p=path.pose(s),q=path.pose(clamp(s+d*.035,0,path.length));if(Math.hypot(q.x-p.x,q.z-p.z)>.0001)return Math.atan2(q.x-p.x,q.z-p.z);
  return this.yaw;}return Math.PI;}
 turning(core,lower,input,dt){
  if(Math.abs(input.move)<.05)return false;
  if(core.state!=='walk'&&!lower)return false;if(lower&&!['outbound','return'].includes(lower.state))return false;
  const target=this.target(core,lower,input),d=angle(this.yaw,target);
  if(Math.abs(d)>.12){this.yaw+=clamp(d,-9*dt,9*dt);this.mode('Turn');this.actor.play('Turn');this.turnFrames++;return true;}
  this.yaw=target;return false;
 }
 mode(s){this.state=s;this.modes.add(s);}
 update({hero,before,core,lower,input,dt,hop,landLock,sampler,ext,turning}){
  const speed=Math.hypot(hero.pos.x-before.x,hero.pos.z-before.z)/dt;
  if(hop||landLock>0){this.yaw=hero.yaw;this.mode(hop?'HopAir':'LandContact');this.actor.pose({...hero,yaw:this.yaw},dt);return;}
  if(turning){this.actor.pose({...hero,yaw:this.yaw},dt);return;}
  if(lower&&stairRegion(lower.position)&&['outbound','return'].includes(lower.state)){
   const direction=lower.state==='return'?'up':'down',plan=makeStairPose({position:lower.position,hero,direction,ext,sampler});
   if(!plan)throw Error('verified stair pose support unavailable');
   this.yaw=plan.facing;this.mode(direction==='up'?'StairUp':'StairDown');this.actor.play('Idle');this.actor.pose({...hero,yaw:this.yaw},dt);
   const proof=applyStairPose(this.actor,hero,plan);if(!proof||proof.stance.error>.025||proof.swing.error>.03||proof.clampError>.025)throw Error('stair limb reach rejected');
   this.stairContacts[direction].add(proof.stance.node);this.stairSamples[direction]++;this.maxFootError=Math.max(this.maxFootError,proof.stance.error,proof.swing.error);this.lastStair={direction,index:plan.index,fraction:plan.fraction,stance:proof.stance.node,stanceError:proof.stance.error,swingError:proof.swing.error};return;
  }
  this.lastStair=null;
  // Backpedal keeps the upper-route forward heading, not a turn and forward-run disguise.
  if(!lower&&input.move<-.05){this.yaw=Math.PI;hero.yaw=Math.PI;}
  if(speed>.05){const m=!lower&&input.move<-.05?'Backpedal':speed>2.8?'Run':'WalkForward';this.mode(m);this.actor.play(m,speed/(m==='Run'?4.2:2.1));}
  else{this.mode('Idle');this.actor.play('Idle');}
  this.actor.pose({...hero,yaw:this.yaw},dt);
 }
 snapshot(){return{state:this.state,modes:[...this.modes],turnFrames:this.turnFrames,visualYaw:this.yaw,stairSamples:{...this.stairSamples},stairContacts:{up:[...this.stairContacts.up],down:[...this.stairContacts.down]},maxFootError:this.maxFootError,lastStair:this.lastStair};}
}
