// M05 standalone fictional arcade flight-rescue mechanics; not a physical black-hole model.
// Adapts crossing.js course convention x/y lateral, positive s forward, fixed 1/120 s,
// softened and bounded lateral influence, exponential speed smoothing, player control.
export const CFG=Object.freeze({step:1/120,centerS:125,forbiddenR:16,shipR:.85,cautionR:21,influenceR:36,boundX:36,boundY:13,laneX:26,entryCheckpointS:52,laneLockS:55,exitCheckpointS:166,finishS:202,exitGateRadius:8,baseReward:100,rescueReward:35,escortReward:25,rescueSeconds:.70});
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sm=t=>t*t*(3-2*t);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.s-b.s);
const center={x:0,y:0,s:CFG.centerS};
const initial=()=>({x:0,y:0,s:0,vx:0,vy:0,speed:18,t:0,phase:'approach',lane:'left',locked:false,convoyX:0,shuttleStatus:'awaiting',rescueHeld:0,rescueCount:0,escortSeconds:0,escortStatus:'forming',checkpoint:'start',notice:'Choose a lane before the relay. Left has the stranded shuttle.',noticeUntil:2,done:false,won:false});
export class RelayAnomalyFlight {
 constructor({runId='M05-local-run',reducedMotion=false}={}) {
  this.runId=String(runId);this.reducedMotion=!!reducedMotion;this.paused=false;this.lag=0;this.recoveries=0;this.events=[];this.rewardLedger=new Set();this.result=null;this.state=initial();this.saved={...this.state};this.minRadius=Infinity;this.maxInfluence=0;this.minConvoyRadius=Infinity;this.ticks=0;
 }
 chooseLane(lane){if(this.state.done||this.state.locked||!['left','right'].includes(lane))return false;this.state.lane=lane;return true}
 setPaused(v){this.paused=!!v;this.lag=0;return this.paused}
 setReducedMotion(v){this.reducedMotion=!!v;return this.reducedMotion}
 notify(type,text,seconds=2){this.events.push({type,text,attempt:this.recoveries,atS:this.state.s});if(this.events.length>128)this.events.shift();this.state.notice=text;this.state.noticeUntil=this.state.t+seconds}
 radius(){return dist(this.state,center)}
 convoyPosition(){
  const p=this.state;return {x:p.convoyX,y:2,s:p.s+13};
 }
 shuttlePosition(){const p=this.state;if(p.shuttleStatus==='secured'){const c=this.convoyPosition();return {x:c.x+2,y:c.y-2,s:c.s-6}}return {x:-CFG.laneX,y:1,s:94}}
 advance(dt,controls={}){
  if(this.paused||this.state.done)return this.snapshot();
  if(!Number.isFinite(dt)||dt<=0)return this.snapshot();
  // Large hidden-tab deltas are discarded instead of causing loss of control.
  this.lag+=Math.min(dt,.25);
  const n=Math.floor((this.lag+1e-10)/CFG.step);this.lag=Math.max(0,this.lag-n*CFG.step);
  for(let i=0;i<n&&!this.state.done;i++){const c=typeof controls==='function'?controls(this.snapshot()):controls;this.tick(c||{})}
  return this.snapshot();
 }
 checkpoint(name){
  const p=this.state;
  p.checkpoint=name;
  const saved={...p};
  if(name==='exit'){saved.x=p.lane==='left'?-CFG.laneX:CFG.laneX;saved.y=1;saved.vx=0;saved.vy=0;saved.speed=18;saved.s=CFG.exitCheckpointS;saved.convoyX=saved.x;}
  else if(name==='entry'){saved.vx=0;saved.vy=0;saved.speed=18;saved.s=CFG.entryCheckpointS;}
  this.saved=saved;
  this.notify('checkpoint',name==='exit'?'Exit corridor secured. Checkpoint saved.':'Relay approach checkpoint saved.',1.6);
 }
 recover(reason){
  if(this.state.done)return false;
  this.recoveries++;
  // Snapshot restores provisional objectives, not accumulated reward. Preserve total event counters
  // and mission clock across retries; reset only local state. Saved state never lies inside hazard.
  const t=this.state.t;
  this.state={...this.saved,t,done:false,won:false};
  this.notify('recovery',reason+' — restored '+this.state.checkpoint+' checkpoint.',3);
  return true
 }
 tick(input){
  if(this.state.done||this.paused)return;
  const p=this.state,dt=CFG.step;this.ticks++;p.t+=dt;
  if(input.lane)this.chooseLane(input.lane);
  const x=clamp(Number.isFinite(input.x)?input.x:0,-1,1),y=clamp(Number.isFinite(input.y)?input.y:0,-1,1);
  const throttle=clamp(Number.isFinite(input.throttle)?input.throttle:.55,0,1);
  const prev={x:p.x,y:p.y,s:p.s},r=dist(prev,center);
  const dx=-p.x,dy=-p.y,ds=CFG.centerS-p.s;
  let ax=0,ay=0;
  // Purely fictional visual hazard, no astrophysics. Smooth and cap lateral drift;
  // velocity-parallel component is removed just like Crossing non-transit mode.
  if(r<CFG.influenceR && r>0){
   const w=sm(clamp((CFG.influenceR-r)/10,0,1));
   const g=9*w;const vx=p.vx,vy=p.vy,vs=p.speed,vm=Math.max(.001,Math.hypot(vx,vy,vs));
   const gx=g*dx/r,gy=g*dy/r,gs=g*ds/r,dot=(gx*vx+gy*vy+gs*vs)/vm;
   ax=gx-dot*vx/vm;ay=gy-dot*vy/vm;
   const lat=Math.hypot(dx,dy);
   if(r<CFG.cautionR&&lat>.01){const cushion=6*sm(clamp((CFG.cautionR-r)/(CFG.cautionR-CFG.forbiddenR),0,1));ax+=-dx/lat*cushion;ay+=-dy/lat*cushion}
   const m=Math.hypot(ax,ay);if(m>9){ax*=9/m;ay*=9/m}
   this.maxInfluence=Math.max(this.maxInfluence,Math.hypot(ax,ay))
  }
  // Same input space at every instant; no hidden autopilot, no forced cutscene.
  const drag=r<CFG.influenceR?3.4:5;
  p.vx+=dt*(x*91-drag*p.vx+ax);p.vy+=dt*(y*76-drag*p.vy+ay);
  const target=8+throttle*23;
  p.speed+=dt*(target-p.speed)*5;
  p.x=clamp(p.x+p.vx*dt,-CFG.boundX,CFG.boundX);p.y=clamp(p.y+p.vy*dt,-CFG.boundY,CFG.boundY);p.s+=p.speed*dt;
  if(Math.abs(p.x)>=CFG.boundX-1e-8&&Math.sign(p.vx)===Math.sign(p.x))p.vx=0;
  if(Math.abs(p.y)>=CFG.boundY-1e-8&&Math.sign(p.vy)===Math.sign(p.y))p.vy=0;
  // Continuous segment distance to forbidden sphere, including craft radius.
  const a=[prev.x,prev.y,prev.s-CFG.centerS],v=[p.x-prev.x,p.y-prev.y,p.s-prev.s];
  const vv=v.reduce((q,e)=>q+e*e,0),u=vv?clamp(-a.reduce((q,e,i)=>q+e*v[i],0)/vv,0,1):0;
  const swept=Math.hypot(...a.map((e,i)=>e+u*v[i]));this.minRadius=Math.min(this.minRadius,swept);
  if(swept<CFG.forbiddenR+CFG.shipR){this.recover('Forbidden anomaly boundary reached');return}
  // Non-combat convoy follows the authored lane continuously; no lane snap when player chooses.
  const targetConvoy=(p.lane==='left'?-1:1)*CFG.laneX*sm(clamp((p.s+13-38)/36,0,1));
  p.convoyX+=dt*clamp((targetConvoy-p.convoyX)*5,-32,32);
  if(prev.s<CFG.entryCheckpointS&&p.s>=CFG.entryCheckpointS)this.checkpoint('entry');
  if(!p.locked&&p.s>=CFG.laneLockS){p.locked=true;p.phase='encounter';this.notify('lane',p.lane==='left'?'Left lane: slow beside the stranded shuttle.':'Right lane: stay with the convoy.',2.5)}
  if(p.locked) {
   const convoy=this.convoyPosition();this.minConvoyRadius=Math.min(this.minConvoyRadius,dist(convoy,center));
   // Escort proximity is a meaningful optional score without making a missed escort a softlock.
   if(p.s>72&&p.s<178&&dist(p,convoy)<18){p.escortSeconds+=dt;p.escortStatus='assisting'}else if(p.s<178)p.escortStatus='in_transit';
  }
  if(p.shuttleStatus==='awaiting'){
   const sh=this.shuttlePosition(),eligible=p.lane==='left'&&p.locked&&dist(p,sh)<5.8&&p.speed<=17.5;
   if(eligible){p.rescueHeld+=dt;if(p.rescueHeld>=CFG.rescueSeconds){p.shuttleStatus='secured';p.rescueCount=1;this.notify('rescue','Shuttle secured. Stay outside the warning boundary.',3)}}
   else p.rescueHeld=0;
   if(p.s>104&&p.shuttleStatus==='awaiting'){p.shuttleStatus='missed';this.notify('shuttle_missed','Shuttle window passed. Complete the safe exit.',2.8)}
  }
  if(prev.s<CFG.exitCheckpointS&&p.s>=CFG.exitCheckpointS){p.phase='exit';p.escortStatus=p.escortSeconds>=2.5?'assisted':'transited';this.checkpoint('exit')}
  if(p.s>=CFG.finishS){
   const laneX=p.lane==='left'?-CFG.laneX:CFG.laneX;
   if(Math.hypot(p.x-laneX,p.y)>CFG.exitGateRadius){this.recover('Exit marker missed');return}
   p.phase='complete';p.done=true;p.won=true;
   p.escortStatus=p.escortSeconds>=2.5?'assisted':'transited';
   this.result=Object.freeze({id:this.runId+':completion',salvage:CFG.baseReward+(p.rescueCount?CFG.rescueReward:0)+(p.escortStatus==='assisted'?CFG.escortReward:0),rescued:p.rescueCount,escort:p.escortStatus,lane:p.lane,recoveries:this.recoveries});
   this.notify('complete','Relay passage complete. '+(p.rescueCount?'Shuttle rescued.':'Convoy clear.'),999)
  }
 }
 claimReward(){if(!this.state.done||!this.result||this.rewardLedger.has(this.result.id))return null;this.rewardLedger.add(this.result.id);return this.result}
 snapshot(){
  const p=this.state,r=this.radius();
  const warning=r<CFG.cautionR?'DANGER':r<CFG.influenceR?'DRIFT':'CLEAR';
  return {...p,ticks:this.ticks,recoveries:this.recoveries,paused:this.paused,reducedMotion:this.reducedMotion,warning,radius:r,convoy:this.convoyPosition(),shuttle:this.shuttlePosition(),minRadius:this.minRadius,minConvoyRadius:this.minConvoyRadius,maxInfluence:this.maxInfluence,result:this.result};
 }
}
