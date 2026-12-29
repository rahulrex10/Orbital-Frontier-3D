// Standalone fictional arcade mission variety preparation. Read-only source baseline:
// game/src/story.js + game/src/crossing.js @ cb443892f4c947bdf0bbefca613dbf1e9610ee4e
// No combat, real guidance, weapons, or source game modification.
export const SOURCE=Object.freeze({
 M03:{title:'Sunstone Pass',reward:180,phases:[{phaseIdx:0,type:'crossing',mode:'escort',biome:0,label:'ATLAS CONVOY RUN'},{phaseIdx:1,type:'defend',targetName:'Relay',hp:420}],choice:{id:'ch03_shuttle',phaseIdx:1,titleA:'Save Stranded Shuttle',titleB:'Boost Atlas Freighter',flagA:'saved_shuttle',flagB:'boosted_atlas',zoneA:[-16,-4],zoneB:[16,-4],timeoutSec:15,defaultBranch:'A',rewardA:75,rewardB:90},disruption:{kind:'canyon_gust',phaseIdx:1,intervalSec:16,warnSec:2.5,label:'CANYON UPDRAFT'}},
 M16:{title:'The Last Blank Spot',reward:1000,phases:[{phaseIdx:0,type:'crossing',mode:'dogfight',biome:4,label:'HOLLOW RIFT SCREEN'},{phaseIdx:1,type:'reach',pos:[-30,-30],marker:'The Last Gate'},{phaseIdx:2,type:'boss',kind:'boss',name:'THE HOLLOW CHOIR'}]}
});
export const STEP=1/120,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
const sm=x=>x*x*(3-2*x);
const clone=s=>JSON.parse(JSON.stringify(s));
const d2=(x,y,a,b)=>Math.hypot(x-a,y-b);
function swept(a,b,o){const d=[b.x-a.x,b.y-a.y,b.s-a.s],p=[a.x-o.x,a.y-o.y,a.s-o.s],vv=d.reduce((acc,x)=>acc+x*x,0),t=vv?clamp(-p.reduce((acc,x,i)=>acc+x*d[i],0)/vv,0,1):0;return Math.hypot(...p.map((e,i)=>e+t*d[i]));}
class Simulation {
 constructor(runId,initial,{reducedMotion=false}={}){
  this.runId=String(runId);this.state=clone(initial);this.saved=clone(initial);this.paused=false;this.reducedMotion=!!reducedMotion;this.lag=0;this.ticks=0;this.recoveries=0;this.events=[];this.claimed=new Set();this.result=null;this.minClearance=Infinity;
 }
 setPaused(v){this.paused=!!v;this.lag=0;return this.paused}
 setReducedMotion(v){this.reducedMotion=!!v;return this.reducedMotion}
 notify(type,detail){this.events.push({type,detail,tick:this.ticks,phaseIdx:this.state.phaseIdx,attempt:this.recoveries});if(this.events.length>160)this.events.shift()}
 checkpoint(name,patch={}){this.state.checkpoint=name;this.saved=clone({...this.state,...patch});this.notify('checkpoint',name)}
 recover(reason){if(this.state.done)return false;const t=this.state.t;this.recoveries++;this.state={...clone(this.saved),t,done:false};this.notify('recovery',reason);return true}
 advance(dt,input={}){if(this.paused||this.state.done)return this.snapshot();if(!Number.isFinite(dt)||dt<=0)return this.snapshot();this.lag+=Math.min(dt,.25);const count=Math.floor((this.lag+1e-10)/STEP);this.lag=Math.max(0,this.lag-count*STEP);for(let i=0;i<count&&!this.state.done;i++){let c=typeof input==='function'?input(this.snapshot()):input;this.ticks++;this.state.t+=STEP;this.tick(c||{})}return this.snapshot()}
 claimReward(){if(!this.state.done||!this.result||this.claimed.has(this.result.id))return null;this.claimed.add(this.result.id);return this.result}
 snapshot(){return {...clone(this.state),ticks:this.ticks,recoveries:this.recoveries,paused:this.paused,reducedMotion:this.reducedMotion,minClearance:this.minClearance,result:this.result?clone(this.result):null}}
 flight(input,obstacles,{boundX=23,boundY=12,base=10,max=33,wells=[]}={}){
  const p=this.state,prev={x:p.x,y:p.y,s:p.s},u=clamp(finite(input.x),-1,1),v=clamp(finite(input.y),-1,1),throttle=clamp(finite(input.throttle,.60),0,1);
  // Same basic fixed step course convention as Crossing. Local visible fictional obstacle drift,
  // softened and capped; not a physical gravity simulation.
  let ax=0,ay=0;
  for(const w of wells){
   const dx=w.x-p.x,dy=w.y-p.y,ds=w.s-p.s,r=Math.hypot(dx,dy,ds);
   if(r<w.radius && r>.001){const g=w.force*sm(clamp((w.radius-r)/9,0,1));ax+=g*dx/r;ay+=g*dy/r}
  }
  const amag=Math.hypot(ax,ay);if(amag>7){ax*=7/amag;ay*=7/amag}
  p.vx+=STEP*(u*91-5*p.vx+ax);p.vy+=STEP*(v*76-5*p.vy+ay);
  p.speed+=(base+throttle*(max-base)-p.speed)*(1-Math.exp(-5*STEP));
  p.x=clamp(p.x+p.vx*STEP,-boundX,boundX);p.y=clamp(p.y+p.vy*STEP,-boundY,boundY);p.s+=p.speed*STEP;
  if(Math.abs(p.x)>=boundX-1e-6&&Math.sign(p.vx)===Math.sign(p.x))p.vx=0;
  if(Math.abs(p.y)>=boundY-1e-6&&Math.sign(p.vy)===Math.sign(p.y))p.vy=0;
  for(const o of obstacles){const d=swept(prev,p,o);this.minClearance=Math.min(this.minClearance,d-o.r-.85);if(d<o.r+.85){this.recover('Debris or mirror surface contact; safe checkpoint restored.');return null}}
  return prev
 }
 ground(input,bound=34){const p=this.state;let x=clamp(finite(input.x),-1,1),y=clamp(finite(input.y),-1,1);let n=Math.hypot(x,y);if(n>1){x/=n;y/=n}
  p.vx+=STEP*(x*65-5*p.vx);p.vy+=STEP*(y*65-5*p.vy);p.x=clamp(p.x+p.vx*STEP,-bound,bound);p.y=clamp(p.y+p.vy*STEP,-bound,bound);
  if(Math.abs(p.x)>=bound-1e-6&&Math.sign(p.vx)===Math.sign(p.x))p.vx=0;if(Math.abs(p.y)>=bound-1e-6&&Math.sign(p.vy)===Math.sign(p.y))p.vy=0;
 }
}
export const CONVOY_ROUTE=Object.freeze({courseLength:180,laneX:16,obstacles:[{id:'canyon_shard_a',x:0,y:0,s:68,r:7},{id:'canyon_shard_b',x:0,y:1,s:124,r:7.5}],driftWells:[{x:0,y:0,s:68,radius:25,force:5.2},{x:0,y:1,s:124,radius:26,force:6}],checkpoints:[48,108],relayHoldSec:3,relayRadius:7,craftRadius:.85});
export class ConvoyChoiceFlight extends Simulation{
 constructor({runId='M03-local',reducedMotion=false}={}){super(runId,{mission:'M03',phaseIdx:0,stage:'crossing',mode:'proposed_convoy_rescue_route',x:0,y:0,s:0,vx:0,vy:0,speed:18,t:0,checkpoint:'start',done:false,choice:null,flags:{saved_shuttle:false,boosted_atlas:false},choiceElapsed:0,choiceDwell:0,choiceDwellBranch:null,crewSaved:0,boostedAtlas:false,escortSeconds:0,relayProgress:0,relayHP:420,relayIdle:0,relayBoostVisual:false},{reducedMotion})}
 convoy(){const p=this.state;let s=p.s+13;return {x:16*sm(clamp((s-18)/30,0,1)),y:2,s}}
 resolveChoice(branch,reason='zone'){
  let p=this.state;if(p.stage!=='choice'||p.choice||!['A','B'].includes(branch))return false;
  if(reason==='timeout'){if(p.choiceElapsed<SOURCE.M03.choice.timeoutSec||branch!==SOURCE.M03.choice.defaultBranch)return false;}
  else if(reason!=='zone'||d2(p.x,p.y,...SOURCE.M03.choice['zone'+branch])>=3.8)return false;
  p.choice={id:SOURCE.M03.choice.id,phaseIdx:1,branch,reason,flag:SOURCE.M03.choice['flag'+branch],bonus:SOURCE.M03.choice['reward'+branch]};
  p.flags[p.choice.flag]=true;p.crewSaved=branch==='A'?2:0;p.boostedAtlas=branch==='B';p.relayBoostVisual=p.boostedAtlas;
  p.stage='relay_sync';p.relayIdle=0;this.checkpoint('choice_locked',{x:0,y:0,vx:0,vy:0});this.notify('choice',p.choice.flag);return true
 }
 tick(input){
  let p=this.state;
  if(p.stage==='crossing'){
   const prev=this.flight(input,CONVOY_ROUTE.obstacles,{boundX:22,boundY:11,wells:CONVOY_ROUTE.driftWells});if(!prev)return;
   const cv=this.convoy();if(Math.hypot(p.x-cv.x,p.y-cv.y,p.s-cv.s)<18)p.escortSeconds+=STEP;
   for(const ck of CONVOY_ROUTE.checkpoints)if(prev.s<ck&&p.s>=ck){this.checkpoint('crossing_'+ck,{s:ck,x:p.x<0?-16:16,y:0,vx:0,vy:0,speed:18})}
   if(p.s>=CONVOY_ROUTE.courseLength){p.phaseIdx=1;p.stage='choice';p.mode='proposed_relay_choice';p.x=0;p.y=0;p.vx=0;p.vy=0;p.s=CONVOY_ROUTE.courseLength;p.speed=0;p.choiceElapsed=0;p.choiceDwell=0;this.checkpoint('relay_choice');this.notify('phase','Source phase 1: hold relay / choose shuttle or Atlas')}
  }else if(p.stage==='choice'){
   this.ground(input,21);p.choiceElapsed+=STEP;
   const ca=d2(p.x,p.y,...SOURCE.M03.choice.zoneA)<3.8,cb=d2(p.x,p.y,...SOURCE.M03.choice.zoneB)<3.8;
   const selected=ca?'A':cb?'B':null;
   if(selected&&selected===p.choiceDwellBranch)p.choiceDwell+=STEP;else{p.choiceDwell=0;p.choiceDwellBranch=selected}
   if(selected&&(p.choiceDwell>=.25||input.choice===selected)){this.resolveChoice(selected,'zone');return}
   if(p.choiceElapsed>=SOURCE.M03.choice.timeoutSec){this.resolveChoice(SOURCE.M03.choice.defaultBranch,'timeout');return}
  }else if(p.stage==='relay_sync'){
   this.ground(input,21);
   const onRelay=d2(p.x,p.y,0,0)<CONVOY_ROUTE.relayRadius;
   if(onRelay){p.relayProgress=Math.min(CONVOY_ROUTE.relayHoldSec,p.relayProgress+STEP);p.relayIdle=0}
   else p.relayIdle+=STEP;
   // Return to the local relay after prolonged inaction, preserving selected flag and progress.
   // No source combat/actual siege is implemented by this synchronization abstraction.
   if(p.relayIdle>=12){this.saved={...clone(p),x:0,y:0,vx:0,vy:0,relayIdle:0,checkpoint:'choice_locked'};this.recover('Relay stall; synchronization checkpoint restored.');return}
   if(p.relayProgress>=CONVOY_ROUTE.relayHoldSec){p.done=true;p.stage='complete';this.result=Object.freeze({id:this.runId+':m03-local-completion',mission:'M03',sourceReward:SOURCE.M03.reward,sourceChoiceBonus:p.choice.bonus,localSalvage:SOURCE.M03.reward+p.choice.bonus,choice:clone(p.choice),flags:clone(p.flags),crewSaved:p.crewSaved,mode:'local prototype only',productionGrant:false});this.notify('complete','Relay synchronization proof complete')}
  }
 }
 snapshot(){const p=super.snapshot();return {...p,convoy:this.convoy(),sourceReward:SOURCE.M03.reward,sourcePhase:SOURCE.M03.phases[p.phaseIdx]}}
}
// M16 true/mirror lanes are authored puzzle gates; the visual echo replays a previous player sample
// mirrored in local X only, not a target controller/AI weapon system.
export const MIRROR_ROUTE=Object.freeze({
 courseLength:265,craftRadius:.85,gateRadius:5.1,
 gates:[{id:'mirror_truth_1',s:78,x:-16,y:2},{id:'mirror_truth_2',s:149,x:16,y:-3},{id:'mirror_truth_3',s:221,x:-16,y:3}],
 obstacles:[{id:'mirror_false_left_1',s:78,x:16,y:2,r:4.5},{id:'mirror_false_right_2',s:149,x:-16,y:-3,r:4.5},{id:'mirror_false_left_3',s:221,x:16,y:3,r:4.5},{id:'floating_mirror_a',s:112,x:0,y:0,r:5},{id:'floating_mirror_b',s:184,x:0,y:0,r:5}],
 driftWells:[{x:0,y:0,s:112,radius:20,force:4.8},{x:0,y:0,s:184,radius:22,force:5.6}],
 reachTarget:[-30,-30],reachR:4.4
});
export class MirrorAcePursuit extends Simulation{
 constructor({runId='M16-local',reducedMotion=false}={}){super(runId,{mission:'M16',phaseIdx:0,stage:'mirror_pursuit',mode:'proposed_spatial_pursuit_noncombat',x:0,y:0,s:0,vx:0,vy:0,speed:18,t:0,checkpoint:'start',done:false,opened:[],crewProtected:0,exitOpen:false,mirrorEcho:{x:0,y:0,s:-8},history:[],gateFailures:0,reachIdle:0},{reducedMotion})}
 routeGate(){return MIRROR_ROUTE.gates.find(g=>!this.state.opened.includes(g.id))||null}
 gateAssist(){return Math.min(2.9,this.state.gateFailures*.7)}
 recover(reason){const failed=this.state.gateFailures;const wasPursuit=this.state.stage==='mirror_pursuit';const v=super.recover(reason);if(v&&wasPursuit){this.state.gateFailures=failed+1;this.state.history=[];this.state.mirrorEcho={x:-this.state.x,y:this.state.y,s:this.state.s-8}}return v}
 tick(input){
  let p=this.state;
  if(p.stage==='mirror_pursuit'){
   const prev=this.flight(input,MIRROR_ROUTE.obstacles,{boundX:23,boundY:12,base:8,max:30,wells:MIRROR_ROUTE.driftWells});if(!prev)return;
   p.history.push({x:p.x,y:p.y,s:p.s});if(p.history.length>61)p.history.shift();let old=p.history[0];p.mirrorEcho={x:-old.x,y:old.y,s:old.s-8};
   const g=this.routeGate();if(g&&prev.s<g.s&&p.s>=g.s){
    const u=(g.s-prev.s)/(p.s-prev.s),x=prev.x+u*(p.x-prev.x),y=prev.y+u*(p.y-prev.y);
    if(d2(x,y,g.x,g.y)>MIRROR_ROUTE.gateRadius+this.gateAssist()){this.recover('True mirror beacon missed; follow the marked alternative lane on retry.');return}
    if(!p.opened.includes(g.id)){p.opened.push(g.id);p.crewProtected=p.opened.length;this.notify('truth_beacon',g.id);p.gateFailures=0;this.checkpoint('truth_'+p.opened.length,{s:g.s+.7,x:g.x,y:g.y,vx:0,vy:0,speed:18,history:[],mirrorEcho:{x:-g.x,y:g.y,s:g.s-8}})}
   }
   if(p.s>=MIRROR_ROUTE.courseLength){
    if(p.opened.length!==3){this.recover('Not all mirror beacons are open.');return}
    p.exitOpen=true;p.phaseIdx=1;p.stage='reach_gate';p.mode='proposed_gate_walk';p.x=0;p.y=0;p.vx=0;p.vy=0;p.speed=0;p.reachIdle=0;this.checkpoint('gate_reach');this.notify('phase','Source phase 1: step through the Last Gate')
   }
  }else if(p.stage==='reach_gate'){
   let old=d2(p.x,p.y,...MIRROR_ROUTE.reachTarget);this.ground(input,34);let now=d2(p.x,p.y,...MIRROR_ROUTE.reachTarget);
   if(now>=old-.001)p.reachIdle+=STEP;else p.reachIdle=0;
   if(p.reachIdle>18){this.recover('Gate approach stalled; return to the safe marker.');return}
   if(now<=MIRROR_ROUTE.reachR){p.phaseIdx=2;p.stage='handoff';p.done=true;this.result=Object.freeze({id:this.runId+':m16-phase0-1-handoff',mission:'M16',completedSourcePhases:[0,1],nextSourcePhase:2,nextSourceBoss:SOURCE.M16.phases[2].name,sourceMissionReward:SOURCE.M16.reward,localSalvage:0,deferredReward:SOURCE.M16.reward,crewProtected:p.crewProtected,exitOpen:p.exitOpen,productionGrant:false});this.notify('handoff','The Hollow Choir encounter remains production phase 2; mission reward deferred.')}
  }
 }
 snapshot(){const p=super.snapshot();delete p.history;return {...p,nextGate:this.routeGate(),retryRadius:MIRROR_ROUTE.gateRadius+this.gateAssist(),sourceReward:SOURCE.M16.reward,sourcePhase:SOURCE.M16.phases[p.phaseIdx]}}
}
