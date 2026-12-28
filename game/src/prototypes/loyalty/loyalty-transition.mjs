// Local fictional story/vehicle transition prep. No combat, weapon systems, or production repo edits.
// Source game/src/story.js @ cb443892f4c947bdf0bbefca613dbf1e9610ee4e. Shared authored car/bike controller reused verbatim.
import {ArcadeVehicle,makeTrack,MERIDIAN,FIXED_STEP} from './dependencies/vehicle-controls.mjs';
export const STEP=FIXED_STEP,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,d=0)=>Number.isFinite(x)?x:d,copy=s=>JSON.parse(JSON.stringify(s));
export const SOURCE=Object.freeze({
 mission:'M08',title:'The Price of Loyalty',reward:340,
 phases:[{phaseIdx:0,type:'wave',text:'Break through the observatory deck guards'},{phaseIdx:1,type:'boss',kind:'boss',name:"WARDEN PRIME — CAEL'S GUARD"},{phaseIdx:2,type:'crossing',mode:'race',biome:1,label:'NOCTURNE BREAKOUT',text:'Outrun the pursuit squad through the gravity wells'}],
 disruption:{kind:'observatory_sweep',phaseIdx:1,intervalSec:14,warnSec:2.5,label:'WARDEN SWEEP'},
 intro:[['JORA','I read your first record. You were right about the time. Then publish it.'],['CAEL','If the board removes me now, we lose the migration.'],['VERRIN','Give the board both records.'],['JORA',"Stay. Take the upper deck. You won't answer to him."],['VERRIN','What happens the next time?'],['JORA','The record belongs here.'],['VERRIN','The record belongs to what happened. I know the price.']],
 outro:[['LIRA / RADIO',"Dock three. Light's on. Move, Verrin."],['VERRIN','Moving.']],
 m01Recollection:[['JORA','The record belongs here, Verrin.'],['VERRIN','The record belongs to what happened.'],['JORA',"If you take it, I can't protect you."],['VERRIN','I know.']]
});
export const BEATS=Object.freeze([
 ...SOURCE.intro.slice(0,6).map(([speaker,line],i)=>({id:'m08_source_'+i,speaker,line,kind:'source_m08'})),
 ...SOURCE.m01Recollection.slice(0,2).map(([speaker,line],i)=>({id:'m08_memory_'+i,speaker,line,kind:'m01_source_recollection'})),
 {id:'m08_refusal',speaker:SOURCE.intro[6][0],line:SOURCE.intro[6][1],kind:'fixed_canon_refusal'},
 ...SOURCE.outro.map(([speaker,line],i)=>({id:'m08_dawn_'+i,speaker,line,kind:'source_m08_outro'}))
]);
export const ART=Object.freeze({
 bike:'VEH.AETHELMAGBIKE@v001',bikeRoot:'AethelMagBikeRoot',bikeSeat:'BikeSeat_Rider',dismountLeft:'BikeBoard_Left',dismountRight:'BikeBoard_Right',
 trackStraight:'ENV.MERIDIAN.TRACK.STRAIGHT_8M@v001',trackCurve:'ENV.MERIDIAN.TRACK.CURVE_R24_A15@v001',trackNodes:['P_MeridianStraightTrack','P_MeridianCurvedTrack15'],
 rampVisual:'ENV.MERIDIAN.ARCH.SERVICE_BRIDGE@v001',rampNode:'P_MeridianServiceBridge',dockVisual:'ENV.MERIDIAN.DOCK.COLLAR@v001',dockNode:'P_MeridianDockingCollar',
 kestrelRoot:'Kestrel_Anchor_RootPivot',kestrelCockpit:'Kestrel_Anchor_Cockpit_or_Lens',
 // Actual bike glTF board-anchor X from validated source; walk coordinates are proposed local parking/ramp.
 dismountXs:{left:-.69,right:.69},rampTarget:[0,5.1],rampHalfWidth:3.45,rampFront:6.0,rampBack:-1.1,boardRadius:.8,departureLength:28,departureAlignment:3.3
});
const REFUSAL_INDEX=BEATS.findIndex(b=>b.kind==='fixed_canon_refusal');
const init=()=>({mission:'M08',phaseIdx:0,stage:'conversation',mode:'proposed_conversation',lineIndex:0,refused:false,memorySeen:false,flags:{prototype_m08_refused_offer:false},wardenReceipt:null,bikeBranch:null,bikeDismounted:false,dismountSide:null,boarded:false,dawnDeparted:false,walkX:0,walkY:0,walkVX:0,walkVY:0,flightX:0,flightY:0,flightVX:0,flightVY:0,flightS:0,flightSpeed:0,t:0,checkpoint:'conversation',done:false,awaitNeutral:false});
const neutral=input=>['x','y','steer','throttle','brake'].every(k=>Math.abs(finite(input[k]))<.05)&&!input.interact&&!input.drift;
export class LoyaltyTransition{
 constructor({runId='M08-local',reducedMotion=false}={}){this.runId=String(runId);this.state=init();this.saved=copy(this.state);this.paused=false;this.reducedMotion=!!reducedMotion;this.ticks=0;this.lag=0;this.recoveries=0;this.events=[];this.claimed=new Set();this.result=null;this.bike=null;this.bikeRecoveries=0;this.interactHeld=false;}
 notify(type,detail){this.events.push({type,detail,tick:this.ticks,stage:this.state.stage});if(this.events.length>160)this.events.shift()}
 checkpoint(name,patch={}){this.state.checkpoint=name;this.saved=copy({...this.state,...patch});this.notify('checkpoint',name)}
 setPaused(v){const was=this.paused;this.paused=!!v;this.lag=0;this.interactHeld=false;if(this.bike)this.bike.setPaused(this.paused);if(was&&!this.paused)this.state.awaitNeutral=true;return this.paused}
 setReducedMotion(v){this.reducedMotion=!!v;if(this.bike)this.bike.setReducedMotion(this.reducedMotion);return this.reducedMotion}
 advance(dt,input={}){if(this.paused||this.state.done||!Number.isFinite(dt)||dt<=0)return this.snapshot();this.lag+=Math.min(dt,.25);const n=Math.floor((this.lag+1e-10)/STEP);this.lag=Math.max(0,this.lag-n*STEP);for(let i=0;i<n&&!this.state.done;i++){const c=typeof input==='function'?input(this.snapshot()):input;this.ticks++;this.state.t+=STEP;this.tick(c||{})}return this.snapshot()}
 currentBeat(){const p=this.state;if(p.stage==='conversation')return BEATS[p.lineIndex];if(p.stage==='dawn_departure')return BEATS[REFUSAL_INDEX+1];return null}
 confirmRefusal(){const p=this.state;if(p.stage!=='conversation'||p.lineIndex!==REFUSAL_INDEX||!p.memorySeen||this.paused||p.awaitNeutral)return false;
  p.refused=true;p.flags.prototype_m08_refused_offer=true;p.phaseIdx=1;p.stage='source_warden_handoff';p.mode='source_boss_pending';this.checkpoint('refusal_fixed');this.notify('fixed_refusal','Cannot accept the offer: refusal is the original canon. Source wave and Warden Prime remain external prerequisites.');return true}
 advanceLine(){const p=this.state;if(p.stage!=='conversation'||this.paused||p.awaitNeutral)return false;if(p.lineIndex===REFUSAL_INDEX)return this.confirmRefusal();if(BEATS[p.lineIndex]?.kind==='m01_source_recollection')p.memorySeen=true;p.lineIndex=Math.min(REFUSAL_INDEX,p.lineIndex+1);this.notify('dialogue',BEATS[p.lineIndex].id);return true}
 // Adapter boundary only, not proof of actual combat: production owner must verify authoritative source receipt.
 acceptSourceWardenReceipt(r){let p=this.state;if(p.stage!=='source_warden_handoff'||p.wardenReceipt||!p.refused||this.paused)return false;
  if(r?.mission!=='M08'||r.phaseIdx!==1||r.name!==SOURCE.phases[1].name||r.waveComplete!==true||r.bossComplete!==true||typeof r.id!=='string'||!r.id.length)return false;
  p.wardenReceipt={id:r.id,mission:'M08',phaseIdx:1,name:r.name,sourceWaveReceipt:true,sourceBossReceipt:true,localAdapterOnly:true};
  p.phaseIdx=2;p.stage='bike_route';p.mode='proposed_meridian_hoverbike';p.awaitNeutral=true;this.bike=new ArcadeVehicle('bike',makeTrack(),{reducedMotion:this.reducedMotion});this.bikeRecoveries=0;this.checkpoint('bike_start');this.notify('transition','Begin short Meridian hoverbike chase.');return true
 }
 selectBranch(branch){if(this.state.stage!=='bike_route'||this.paused||!this.bike)return false;return this.bike.selectBranch(branch)}
 interactDismount(side){let p=this.state;if(p.stage!=='bike_parked'||p.awaitNeutral||this.paused||!this.bike||this.bike.state!=='complete'||this.bike.speed!==0||!['left','right'].includes(side))return false;
  p.bikeDismounted=true;p.dismountSide=side;p.stage='walk_ramp';p.mode='proposed_short_boarding_walk';p.walkX=ART.dismountXs[side];p.walkY=0;p.walkVX=0;p.walkVY=0;p.awaitNeutral=true;
  this.checkpoint('bike_dismounted');this.notify('dismount',side);return true
 }
 interactBoard(){let p=this.state;if(p.stage!=='walk_ramp'||p.awaitNeutral||this.paused||!p.bikeDismounted||Math.hypot(p.walkX-ART.rampTarget[0],p.walkY-ART.rampTarget[1])>ART.boardRadius||Math.hypot(p.walkVX,p.walkVY)>2)return false;
  p.boarded=true;p.stage='dawn_departure';p.mode='proposed_short_departure';p.flightX=0;p.flightY=0;p.flightVX=0;p.flightVY=0;p.flightS=0;p.flightSpeed=0;p.awaitNeutral=true;
  this.checkpoint('kestrel_boarded');this.notify('boarded','Kestrel cockpit/lens marker reached. Brief dawn departure follows; no second M01 docking sequence.');return true
 }
 recover(reason){let p=this.state;if(p.done)return false;if(p.stage==='bike_route'&&this.bike){const ok=this.bike.requestRecovery(reason);if(ok){p.awaitNeutral=true;this.bike.clearInput();this.bikeRecoveries=this.bike.recoveries;this.recoveries++;this.notify('bike_recovery_requested',reason)}return ok}
  if(!['walk_ramp','dawn_departure'].includes(p.stage))return false;
  const t=p.t;this.recoveries++;this.state={...copy(this.saved),t,done:false,awaitNeutral:true};this.interactHeld=false;this.notify('recovery',reason);return true
 }
 tick(input){
  const p=this.state;const press=!!input.interact&&!this.interactHeld;this.interactHeld=!!input.interact;
  if(p.awaitNeutral){
   // Existing recovery timer elapses with no controls. Require a genuine neutral input only after recovery ends.
   if(p.stage==='bike_route'&&this.bike.state==='recovering'){this.bike.clearInput();this.bike.advance(STEP);return}
   if(neutral(input))p.awaitNeutral=false;return
  }
  if(p.stage==='conversation'){if(press)this.advanceLine();return}
  if(p.stage==='source_warden_handoff')return;
  if(p.stage==='bike_route'){
   if(input.branch)this.selectBranch(input.branch);
   this.bike.setInput({steer:clamp(finite(input.steer),-1,1),throttle:clamp(finite(input.throttle),0,1),brake:clamp(finite(input.brake),0,1),drift:!!input.drift});
   const s=this.bike.advance(STEP);
   if(s.recoveries>this.bikeRecoveries){this.bikeRecoveries=s.recoveries;this.recoveries++;p.awaitNeutral=true;this.bike.clearInput();this.notify('bike_recovered_pending',this.bike.events.at(-1)?.reason||'retry')}
   if(s.state==='complete'){p.bikeBranch=s.branchPassed;p.stage='bike_parked';p.mode='proposed_parked_dismount';p.awaitNeutral=true;this.checkpoint('bike_parked');this.notify('bike_arrival','Bike stopped. Dismount onto marked parking deck.')}
  }else if(p.stage==='bike_parked'){if(press)this.interactDismount(['left','right'].includes(input.side)?input.side:'left')}
  else if(p.stage==='walk_ramp'){
   let x=clamp(finite(input.x),-1,1),y=clamp(finite(input.y),-1,1),n=Math.hypot(x,y);if(n>1){x/=n;y/=n}
   p.walkVX+=STEP*(x*24-5*p.walkVX);p.walkVY+=STEP*(y*24-5*p.walkVY);p.walkX+=STEP*p.walkVX;p.walkY+=STEP*p.walkVY;
   if(Math.abs(p.walkX)>ART.rampHalfWidth||p.walkY<ART.rampBack||p.walkY>ART.rampFront){this.recover('Left safe boarding deck. Restore dismount anchor.');return}
   if(press)this.interactBoard();
  }else if(p.stage==='dawn_departure'){
   const x=clamp(finite(input.x),-1,1),y=clamp(finite(input.y),-1,1),th=clamp(finite(input.throttle),0,1);
   p.flightVX+=STEP*(x*40-5*p.flightVX);p.flightVY+=STEP*(y*36-5*p.flightVY);p.flightSpeed+=(th*19-p.flightSpeed)*(1-Math.exp(-4*STEP));
   p.flightX+=STEP*p.flightVX;p.flightY+=STEP*p.flightVY;p.flightS+=STEP*p.flightSpeed;
   if(Math.hypot(p.flightX,p.flightY)>ART.departureAlignment+.8){this.recover('Brief dawn departure alignment missed. Restore boarded checkpoint.');return}
   if(p.flightS>=ART.departureLength){if(Math.hypot(p.flightX,p.flightY)>ART.departureAlignment){this.recover('Dawn departure marker missed.');return}
    p.dawnDeparted=true;p.done=true;p.stage='source_flight_handoff';this.result=Object.freeze({id:this.runId+':m08-source-race-handoff',mission:'M08',phaseIdx:2,nextSourceMode:SOURCE.phases[2].mode,nextSourceLabel:SOURCE.phases[2].label,sourceReward:SOURCE.reward,deferredReward:SOURCE.reward,localSalvage:0,productionGrant:false,flags:copy(p.flags),bikeBranch:p.bikeBranch,dismountSide:p.dismountSide,boarded:p.boarded,dawnDeparted:p.dawnDeparted,externalSourcePrerequisiteReceipt:copy(p.wardenReceipt)});this.notify('handoff','Nocturne Breakout source race remains production phase 2; source 340 reward deferred.')
   }
  }
 }
 claimReward(){if(!this.state.done||!this.result||this.claimed.has(this.result.id))return null;this.claimed.add(this.result.id);return this.result}
 snapshot(){const p=this.state,bike=this.bike?this.bike.snapshot():null;return {...copy(p),ticks:this.ticks,recoveries:this.recoveries,paused:this.paused,reducedMotion:this.reducedMotion,bike,currentBeat:this.currentBeat(),sourcePhase:SOURCE.phases[p.phaseIdx],result:this.result?copy(this.result):null}}
}
