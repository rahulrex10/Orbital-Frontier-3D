// Fictional arcade track control prototype, no real-vehicle engineering, no game source imports.
const finite=Number.isFinite;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const clean=(x,l,h)=>finite(x)?clamp(x,l,h):0;
const smooth=(cur,target,rate,h)=>cur+(target-cur)*(1-Math.exp(-rate*h));
export const FIXED_STEP=1/120;
export const MERIDIAN=Object.freeze({width:7.2,laneWidth:3.6,straightModule:8,curveRadius:24,curveAngle:Math.PI/12,deckHeight:.36});
export const MODES=Object.freeze({
 bike:Object.freeze({mission:'M08',name:'Magrail Runner',file:'AethelMagBike_base.glb',width:.98,top:23,accel:10,brake:15,coast:1.9,steerRate:7.4,lateral:5.7,lean:.45,drift:0,groundY:.05,wheelRadius:.33}),
 car:Object.freeze({mission:'M13',name:'Grav-car',file:'AethelGravCar_base.glb',width:2.353,top:22,accel:8.1,brake:12,coast:1.4,steerRate:6.3,lateral:4.4,lean:.05,drift:1,groundY:-.0085,wheelRadius:.42}),
 rover:Object.freeze({mission:'M10',name:'Rescue rover',file:'BasinRescueRover_base.glb',width:2.613,top:15,accel:5.7,brake:18,coast:2.2,steerRate:5.7,lateral:3.0,lean:.025,drift:0,groundY:-.0085,wheelRadius:.49})
});
export function makeTrack(){
 // Path is original playable test loop fragment. Turns comprise three R24 15-degree modules each.
 const specs=[{len:32,k:0},{len:MERIDIAN.curveRadius*Math.PI/4,k:1/MERIDIAN.curveRadius},{len:40,k:0},{len:MERIDIAN.curveRadius*Math.PI/4,k:-1/MERIDIAN.curveRadius},{len:24,k:0}];
 let s=0,x=0,z=0,heading=0;const pieces=[];
 function offset(k,h,l){if(Math.abs(k)<1e-9)return [Math.sin(h)*l,-Math.cos(h)*l];return [(Math.cos(h)-Math.cos(h+k*l))/k,-(Math.sin(h+k*l)-Math.sin(h))/k];}
 for(const p of specs){pieces.push({...p,s,x,z,heading});const [dx,dz]=offset(p.k,heading,p.len);x+=dx;z+=dz;heading+=p.k*p.len;s+=p.len;}
 const length=s;
 function pose(progress,lateral=0){const ss=clamp(progress,0,length);const p=pieces.find(p=>ss<=p.s+p.len+1e-8)||pieces.at(-1);const u=ss-p.s;const [dx,dz]=offset(p.k,p.heading,u);const theta=p.heading+p.k*u;return {x:p.x+dx+Math.cos(theta)*lateral,z:p.z+dz+Math.sin(theta)*lateral,y:MERIDIAN.deckHeight,heading:theta};}
 return {pieces,length,pose,checkpoints:[{id:'CP1',s:24},{id:'FORK',s:60,branch:true},{id:'CP3',s:94},{id:'FINISH',s:length}]};
}
export class InputLatch{
 constructor(){this.keys=new Set();this.pointers=new Map();this.gamepad=null;}
 key(code,down){if(down)this.keys.add(code);else this.keys.delete(code);}
 pointer(id,action,down){if(down)this.pointers.set(id,action);else this.pointers.delete(id);}
 setGamepad(p){this.gamepad=p?.connected===false?null:p;}
 clear(){this.keys.clear();this.pointers.clear();this.gamepad=null;}
 sample(){
  const pressed=(keys,action)=>keys.some(k=>this.keys.has(k))||[...this.pointers.values()].includes(action);
  let steer=(pressed(['KeyD','ArrowRight'],'right')?1:0)-(pressed(['KeyA','ArrowLeft'],'left')?1:0);
  let throttle=pressed(['KeyW','ArrowUp'],'throttle')?1:0,brake=pressed(['KeyS','ArrowDown'],'brake')?1:0,drift=pressed(['Space'],'drift');
  const p=this.gamepad;if(p){const a=clean(p.axes?.[0],-1,1);if(Math.abs(a)>.14&&Math.abs(steer)<.1)steer=a;
   throttle=Math.max(throttle,clean(p.buttons?.[7]?.value,0,1),p.buttons?.[0]?.pressed?1:0);
   brake=Math.max(brake,clean(p.buttons?.[6]?.value,0,1),p.buttons?.[1]?.pressed?1:0);drift=drift||!!p.buttons?.[2]?.pressed;}
  return {steer,throttle,brake,drift};
 }
}
export class ArcadeVehicle{
 constructor(mode='bike',track=makeTrack(),opts={}){if(!MODES[mode])throw Error('Unknown vehicle');
  this.mode=mode;this.config=MODES[mode];this.track=track;this.reducedMotion=!!opts.reducedMotion;this.reset();}
 reset(){
  this.s=0;this.lateral=0;this.speed=0;this.vlat=0;this.lean=0;this.slip=0;this.wheel=0;this.steerVisual=0;
  this.acc=0;this.elapsed=0;this.next=0;this.checkpoint={s:0,lateral:0,next:0,branchPassed:null};this.paused=false;
  this.state='running';this.recoveryTimer=0;this.recoveries=0;this.branch='auto';this.branchPassed=null;this.score=0;this.rescueReward=false;this.driftTime=0;this.events=[];this.clearInput();
 }
 clearInput(){this.input={steer:0,throttle:0,brake:0,drift:false};}
 setInput(i={}){if(this.paused||this.state!=='running'){this.clearInput();return;}this.input={steer:clean(i.steer,-1,1),throttle:clean(i.throttle,0,1),brake:clean(i.brake,0,1),drift:!!i.drift};}
 setPaused(v){this.paused=!!v;this.acc=0;this.clearInput();}
 setReducedMotion(v){this.reducedMotion=!!v;}
 selectBranch(b){if(!['auto','left','right'].includes(b)||this.next>=2)return false;this.branch=b;return true;}
 event(type,data={}){this.events.push({type,time:this.elapsed,s:this.s,...data});if(this.events.length>128)this.events.shift();}
 takeEvents(){const e=this.events.slice();this.events.length=0;return e;}
 requestRecovery(reason='manual'){
  if(this.state==='complete'||this.state==='recovering')return false;
  this.state='recovering';this.recoveryTimer=.65;this.recoveries++;this.speed=0;this.vlat=0;this.lean=0;this.slip=0;this.steerVisual=0;this.clearInput();this.event('recovering',{reason});
  return true;
 }
 restore(){
  const c=this.checkpoint;this.s=c.s;this.lateral=c.lateral;this.next=c.next;this.branchPassed=c.branchPassed;this.speed=0;this.vlat=0;this.slip=0;this.lean=0;this.steerVisual=0;this.wheel=0;this.clearInput();this.state='running';this.event('recovered',{checkpoint:c.next});
 }
 step(h){
  if(this.state==='complete')return;
  this.elapsed+=h;
  if(this.state==='recovering'){this.recoveryTimer-=h;if(this.recoveryTimer<=0)this.restore();return;}
  const cfg=this.config,i=this.input;const previous=this.s;
  // Brake wins over throttle. Longitudinal progress cannot reverse past prior checkpoint.
  const a=i.brake>.02?-cfg.brake*i.brake:i.throttle>.02?cfg.accel*i.throttle:-cfg.coast;
  this.speed=clamp(this.speed+a*h,0,cfg.top);
  const drift=!!(cfg.drift&&i.drift&&this.speed>5&&Math.abs(i.steer)>.08&&!i.brake);
  const lateralTarget=i.steer*cfg.lateral*clamp(this.speed/6,0,1)*(drift?1.35:1);
  this.vlat=smooth(this.vlat,lateralTarget,drift?2.5:cfg.steerRate,h);
  this.lateral+=this.vlat*h;
  const limit=(MERIDIAN.width-cfg.width)*.5;
  // A small edge buffer intentionally recovers rather than trapping players outside the lane.
  if(Math.abs(this.lateral)>limit+.09){this.requestRecovery('off-track');return;}
  this.s=clamp(this.s+this.speed*h,0,this.track.length);
  this.wheel=(this.wheel + this.speed*h/cfg.wheelRadius)%(Math.PI*2);
  this.steerVisual=smooth(this.steerVisual,-i.steer*.35,7,h);
  this.lean=smooth(this.lean,-i.steer*cfg.lean*clamp(this.speed/10,0,1),7,h);
  this.slip=smooth(this.slip,drift?-i.steer*.34:-this.vlat*.035,drift?2.8:5.5,h);
  if(drift)this.driftTime+=h;
  while(this.next<this.track.checkpoints.length){
   const cp=this.track.checkpoints[this.next];if(previous>=cp.s||this.s+1e-8<cp.s)break;
   if(cp.branch){
    // Explicit branch must cross its lane. Auto is always valid and chooses the nearest legal path.
    let chosen=this.branch==='auto'?(this.lateral<=0?'left':'right'):this.branch;
    const valid=this.branch==='auto'||(chosen==='left'?this.lateral<=-.65:this.lateral>=.65);
    if(!valid){this.event('missed-checkpoint',{id:cp.id,chosen});this.requestRecovery('missed-branch');return;}
    this.branchPassed=chosen;this.event('branch',{chosen});this.score+=100;
   }
   if(cp.id==='CP3'&&this.mode==='rover'&&!this.rescueReward&&this.speed<=7){this.rescueReward=true;this.score+=150;this.event('rescue',{reward:150});}
   this.next++;this.score+=100;
   this.checkpoint={s:cp.s,lateral:clamp(this.lateral,-limit+.12,limit-.12),next:this.next,branchPassed:this.branchPassed};
   this.event('checkpoint',{id:cp.id,index:this.next,score:this.score});
   if(cp.id==='FINISH'){this.state='complete';this.speed=0;this.vlat=0;this.lean=0;this.clearInput();this.event('complete',{score:this.score});break;}
  }
 }
 advance(dt){
  if(this.paused||!finite(dt)||dt<=0)return this.snapshot();
  this.acc+=Math.min(dt,.1);while(this.acc+1e-9>=FIXED_STEP){this.acc=Math.max(0,this.acc-FIXED_STEP);this.step(FIXED_STEP);}return this.snapshot();
 }
 snapshot(){
  const pose=this.track.pose(this.s,this.lateral);
  return {mode:this.mode,mission:this.config.mission,state:this.state,paused:this.paused,progress:this.s,trackLength:this.track.length,lateral:this.lateral,speed:this.speed,vlat:this.vlat,elapsed:this.elapsed,checkpoint:this.next,branch:this.branch,branchPassed:this.branchPassed,recoveries:this.recoveries,score:this.score,rescueReward:this.rescueReward,driftTime:this.driftTime,wheel:this.wheel,steerVisual:this.steerVisual,lean:this.reducedMotion?0:this.lean,slip:this.reducedMotion?0:this.slip,...pose};
 }
}
// Exact asset pivot names. Use only with the supplied v001 GLBs, not a wheel controller.
export const PIVOTS=Object.freeze({
 bike:{spin:['BikeFrontRotor','BikeRearRotor'],steer:['BikeSteering']},
 car:{spin:['CarFrontL_Spin','CarFrontR_Spin','CarRearL_Spin','CarRearR_Spin'],steer:['CarFrontL_Steer','CarFrontR_Steer']},
 rover:{spin:['RoverFrontL_Spin','RoverFrontR_Spin','RoverRearL_Spin','RoverRearR_Spin'],steer:['RoverFrontL_Steer','RoverFrontR_Steer']}
});
