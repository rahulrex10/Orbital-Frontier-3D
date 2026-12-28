/** Opt-in shadow observer, NOT canonical save authority. No localStorage, no gameplay writes,
 * no actual physics/camera or user input capture. All shadow receipts and proposal state are in memory.
 * Live stock game continues on its existing controllers, rewards and saves. */
import {MissionState} from './prototypes/mission/mission_state.mjs';
import {legacyAlias} from './prototypes/mission/mission_catalog.mjs';
import {createDocking,dispatch as dockDispatch,SOURCE as DOCK_SOURCE,getIndicators} from './prototypes/docking/docking_state.mjs';
import {RelayAnomalyFlight} from './prototypes/anomaly/anomaly-flight.mjs';
const copy=o=>JSON.parse(JSON.stringify(o));
const mid=i=>Number.isInteger(i)&&i>=0&&i<18?'M'+String(i+1).padStart(2,'0'):null;
export class MissionLabBridge {
  constructor(){this.engineToken=null;this.missionIndex=null;this.shadow=null;this.proposal=null;this.events=[];this.serial=0;}
  note(event,code,data={}){this.events.push({event,code,...data});if(this.events.length>128)this.events.shift();return {ok:code==='ok',code};}
  // An observer cannot throw into stock game flow. Diagnostics remain local.
  safely(event,fn){try{return fn();}catch(e){return this.note(event,'observer-error',{error:String(e).slice(0,200)});}}
  same(mi,t){return this.shadow&&mi===this.missionIndex&&t===this.engineToken;}
  begin(mi,t,stockSave){return this.safely('begin',()=>{
    if(!mid(mi)||!Number.isInteger(t))return this.note('begin','invalid-source');
    // Deliberately zero shadow credits. Only stock unlock permission copied; no full save or persistence.
    const unlock=Number.isInteger(stockSave?.unlocked)?stockSave.unlocked:1;
    this.shadow=new MissionState({legacy:{unlocked:unlock,credits:0},persist:()=>true,cleanup:()=>{}});
    this.engineToken=t;this.missionIndex=mi;this.proposal=null;this.serial++;
    const r=this.shadow.begin(mid(mi),{route:'legacy'});
    if(!r.ok){this.shadow=null;return this.note('begin',r.code);}
    if(mi===0)this.proposal={kind:'docking',state:createDocking('shadow-'+this.serial)};
    return this.note('begin','ok',{mission:mid(mi)});
  });}
  phaseEntered(mi,pi,t){return this.safely('phase-enter',()=>{
    if(!this.same(mi,t)||this.shadow.phase?.id!==legacyAlias(mi,pi))return this.note('phase-enter','stale-or-phase-mismatch');
    if(mi===4&&pi===1&&(!this.proposal||this.proposal.kind!=='anomaly'))this.proposal={kind:'anomaly',controller:new RelayAnomalyFlight({runId:'shadow-'+this.serial}),completeSource:false};
    return this.note('phase-enter','ok',{phase:this.shadow.phase.id});
  });}
  choice(mi,pi,t,choiceId,branch){return this.safely('choice',()=>{
    if(!this.same(mi,t)||this.shadow.phase?.id!==legacyAlias(mi,pi))return this.note('choice','stale-or-phase-mismatch');
    const r=this.shadow.choose(this.shadow.token,choiceId,branch);
    return this.note('choice',r.ok?'ok':r.code,{choiceId,branch,shadowCredited:r.credited??0});
  });}
  phaseComplete(mi,pi,t){return this.safely('phase-complete',()=>{
    const phase=legacyAlias(mi,pi);
    if(!this.same(mi,t)||this.shadow.phase?.id!==phase)return this.note('phase-complete','stale-or-phase-mismatch');
    const pendingChoice=this.shadow.phase.choice;
    if(pendingChoice&&!Object.hasOwn(this.shadow.snapshot.run.choices,pendingChoice.id))this.note('phase-complete','shadow-default-only',{choiceId:pendingChoice.id});
    const r=this.shadow.completePhase(this.shadow.token,phase,{observedSourcePhase:phase});
    if(!r.ok)return this.note('phase-complete',r.code);
    // Docking is only a shadow proposal after source P1. Stock transit neither waits nor awards it.
    if(mi===0&&this.proposal?.kind==='docking'){
      this.proposal.state=dockDispatch(this.proposal.state,{type:'SOURCE_PHASE_DONE',id:DOCK_SOURCE.phases[pi]});
      if(pi===2&&this.proposal.state.stage!=='complete')this.note('docking','source-transit-finished-before-independent-proposal');
    }
    if(mi===4&&pi===1&&this.proposal?.kind==='anomaly')this.proposal.completeSource=true;
    return this.note('phase-complete','ok',{phase});
  });}
  retry(mi,pi,newT,sourceRelaunch=false){return this.safely('retry',()=>{
    if(!this.shadow||mi!==this.missionIndex||!Number.isInteger(newT)||newT<this.engineToken||this.shadow.phase?.id!==legacyAlias(mi,pi))return this.note('retry','stale-or-phase-mismatch');
    if(newT===this.engineToken&&!sourceRelaunch&&this.shadow.snapshot.run.status!=='paused')return this.note('retry','duplicate-or-stale');
    const r=this.shadow.retry(this.shadow.token);if(!r.ok)return this.note('retry',r.code);this.engineToken=newT;
    if(this.proposal?.kind==='anomaly'&&mi===4&&pi===1){this.proposal.controller.recover('source retry');this.proposal.controller.setPaused(false);}
    if(this.proposal?.kind==='docking'){const s=dockDispatch(this.proposal.state,{type:'RESUME'});this.proposal.state=dockDispatch(s,{type:'FAIL_RETRY'});}
    return this.note('retry','ok',{phase:legacyAlias(mi,pi)});
  });}
  pause(mi,t){return this.lifecycle('pause',mi,t);}
  resume(mi,t){return this.lifecycle('resume',mi,t);}
  lifecycle(kind,mi,t){return this.safely(kind,()=>{
    if(!this.same(mi,t))return this.note(kind,'stale-or-no-run');const r=this.shadow[kind](this.shadow.token);if(!r.ok)return this.note(kind,r.code);
    if(this.proposal?.kind==='anomaly')this.proposal.controller.setPaused(kind==='pause');
    if(this.proposal?.kind==='docking')this.proposal.state=dockDispatch(this.proposal.state,{type:kind.toUpperCase()});return this.note(kind,'ok');
  });}
  courseLaunched(mi,pi,t,free,sourceRelaunch=false){return this.safely('course-launch',()=>{
    if(free||!this.same(mi,t)||this.shadow.phase?.id!==legacyAlias(mi,pi))return this.note('course-launch','training-or-stale');
    // Stock course Restart from pause recreates course without source runToken increment.
    if(sourceRelaunch||this.shadow.snapshot.run.status==='paused')return this.retry(mi,pi,t,sourceRelaunch);
    return this.note('course-launch','ok');
  });}
  finish(mi,t,rank){return this.safely('finish',()=>{
    if(!this.same(mi,t))return this.note('finish','stale-or-no-run');const r=this.shadow.finishMission(this.shadow.token,rank);return this.note('finish',r.ok?'ok':r.code,{rank});
  });}
  abandon(mi,t){return this.safely('abandon',()=>{
    if(!this.same(mi,t))return this.note('abandon','stale-or-no-run');const r=this.shadow.abandon(this.shadow.token);this.proposal=null;return this.note('abandon',r.ok?'ok':r.code);
  });}
  // Explicit dev-console input only; no coupling to actual gameplay controls, currency or objectives.
  proposalStep(action){return this.safely('proposal-step',()=>{
    if(this.shadow?.snapshot.run?.status!=='running'||!this.proposal)return this.note('proposal-step','not-active');
    const p=this.proposal;
    if(p.kind==='docking'){
      if(this.shadow.phase?.id!=='M01.C03'||!action||!['INPUT','ASSIST','TICK','FAIL_RETRY','RECOVER','CONFIRM_LATCH','SHOW_MEMORY','SKIP_MEMORY','END_MEMORY','UNLATCH_AND_DEPART'].includes(action.type))return this.note('proposal-step','not-allowed');
      // Never manufacture SOURCE_PHASE_DONE from diagnostic console.
      if(action.type==='TICK'&&(!Number.isInteger(action.ms)||action.ms<0||action.ms>250))return this.note('proposal-step','invalid-tick');
      p.state=dockDispatch(p.state,action);return this.note('proposal-step','ok',{stage:p.state.stage});
    }
    if(p.kind==='anomaly'){
      if(this.shadow.phase?.id!=='M05.C02'||p.completeSource||!action||action.type!=='ADVANCE'||!Number.isFinite(action.dt)||action.dt<0||action.dt>.25)return this.note('proposal-step','not-allowed');
      const c=action.controls||{};p.controller.advance(action.dt,{x:c.x,y:c.y,throttle:c.throttle,lane:c.lane});return this.note('proposal-step','ok',{phase:p.controller.snapshot().phase});
    }
    return this.note('proposal-step','not-allowed');
  });}
  snapshot(){const p=this.proposal;return copy({scope:'observer and diagnostic proposals only; no stock save or reward writes',missionIndex:this.missionIndex,engineToken:this.engineToken,shadow:this.shadow?.snapshot??null,proposal:p?.kind==='docking'?{kind:p.kind,state:p.state,indicators:getIndicators(p.state)}:p?.kind==='anomaly'?{kind:p.kind,state:p.controller.snapshot(),completeSource:p.completeSource}:null,events:this.events});}
}
