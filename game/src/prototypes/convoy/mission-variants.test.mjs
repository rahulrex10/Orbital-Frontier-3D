import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {ConvoyChoiceFlight,MirrorAcePursuit,SOURCE,STEP,CONVOY_ROUTE,MIRROR_ROUTE,clamp} from './mission-variants.mjs';
const correction=(s,x,y)=>({x:clamp((x-s.x)*.20-s.vx*.048,-1,1),y:clamp((y-s.y)*.22-s.vy*.045,-1,1)});
function m3policy(branch,lane=1){
 return s=>{if(s.stage==='crossing')return {...correction(s,lane*16,1),throttle:.64};if(s.stage==='choice'){
  if(branch==='timeout')return{ x:0,y:0 };
  return {...correction(s,...SOURCE.M03.choice['zone'+branch]),choice:branch}
 }if(s.stage==='relay_sync')return correction(s,0,0);return{}};
}
function m16policy(s){
 if(s.stage==='mirror_pursuit'){
  let g=s.nextGate||MIRROR_ROUTE.gates.at(-1);
  // test driver only: route clearly marked; change lanes early enough, keep above/below center slabs.
  let y=g.y;
  if(s.s>84&&s.s<129)y=8.5;
  if(s.s>154&&s.s<201)y=-8.5;
  return {...correction(s,g.x,y),throttle:.34}
 }
 if(s.stage==='reach_gate')return correction(s,...MIRROR_ROUTE.reachTarget);
 return{};
}
const run=(sim,fps,policy,max=120)=>{for(let n=0;n<fps*max&&!sim.state.done;n++)sim.advance(1/fps,policy);assert.ok(sim.state.done,'did not finish '+sim.state.stage);return sim};
const rows=[];
for(const [branch,lane] of [['A',1],['B',-1],['timeout',1]]){
 let a=run(new ConvoyChoiceFlight({runId:'m03-'+branch}),30,m3policy(branch,lane)),b=run(new ConvoyChoiceFlight({runId:'m03-'+branch}),60,m3policy(branch,lane));
 assert.deepEqual(a.snapshot(),b.snapshot());assert.equal(a.recoveries,0);assert.equal(a.state.flags.saved_shuttle,branch!=='B');assert.equal(a.state.flags.boosted_atlas,branch==='B');
 assert.equal(a.state.choice.id,'ch03_shuttle');assert.equal(a.state.choice.phaseIdx,1);assert.equal(a.state.choice.reason,branch==='timeout'?'timeout':'zone');assert.equal(a.claimReward().localSalvage,branch==='B'?270:255);assert.equal(a.claimReward(),null);assert.equal(a.resolveChoice('B'),false);
 rows.push({scenario:'M03_'+branch,phaseIds:[0,1],ticks:a.ticks,minObstacleClearance:a.minClearance,result:a.result});
}
// M03 collision on center line; recovery keeps safe alternate route selectable.
let c=new ConvoyChoiceFlight({runId:'m03-collision'});for(let i=0;i<60*30&&!c.recoveries;i++)c.advance(1/60,{x:0,y:0,throttle:1});assert.equal(c.recoveries,1);assert.equal(c.state.checkpoint,'crossing_48');assert.equal(c.claimReward(),null);run(c,60,m3policy('B'));assert.equal(c.state.flags.boosted_atlas,true);rows.push({scenario:'M03_collision_recover',result:c.result,recoveries:c.recoveries});
let spoof=new ConvoyChoiceFlight();for(let i=0;i<60*50&&spoof.state.stage==='crossing';i++)spoof.advance(1/60,m3policy('A'));assert.equal(spoof.state.stage,'choice');assert.equal(spoof.resolveChoice('B','zone'),false);assert.equal(spoof.resolveChoice('A','timeout'),false);
// Choice persistence across relay recovery and stall; repeat choice cannot duplicate or change.
let locked=new ConvoyChoiceFlight({runId:'m03-lock'});for(let i=0;i<60*90&&!locked.state.choice;i++)locked.advance(1/60,m3policy('A'));assert.equal(locked.state.choice.branch,'A');assert.equal(locked.claimReward(),null);locked.recover('local retry');assert.equal(locked.state.choice.branch,'A');assert.equal(locked.resolveChoice('B'),false);for(let i=0;i<60*16&&locked.recoveries<2;i++)locked.advance(1/60,{x:1,y:1});assert.equal(locked.recoveries,2);assert.equal(locked.state.flags.saved_shuttle,true);run(locked,60,m3policy('A'));assert.equal(locked.claimReward().localSalvage,255);assert.equal(locked.claimReward(),null);rows.push({scenario:'M03_choice_persistence_and_stall_recovery',result:locked.result,recoveries:locked.recoveries});
// Actual proposed M16 puzzle pursuit, then source reach phase and defer boss reward.
let a=run(new MirrorAcePursuit({runId:'m16'}),30,m16policy),b=run(new MirrorAcePursuit({runId:'m16'}),60,m16policy);
assert.deepEqual(a.snapshot(),b.snapshot());assert.equal(a.recoveries,0);assert.equal(a.state.phaseIdx,2);assert.equal(a.state.opened.length,3);assert.equal(a.state.crewProtected,3);assert.equal(a.state.exitOpen,true);assert.equal(a.result.nextSourceBoss,'THE HOLLOW CHOIR');assert.equal(a.claimReward().localSalvage,0);assert.equal(a.claimReward(),null);assert.equal(a.result.deferredReward,1000);rows.push({scenario:'M16_true_gates_and_handoff',ticks:a.ticks,minObstacleClearance:a.minClearance,result:a.result});
// False gate collision/miss recovers; each opened gate persists exactly once.
let m=new MirrorAcePursuit({runId:'m16-retry'});for(let i=0;i<60*30&&!m.recoveries;i++)m.advance(1/60,s=>({...correction(s,16,2),throttle:.68}));assert.equal(m.recoveries,1);assert.equal(m.state.opened.length,0);
for(let i=0;i<60*45&&m.state.opened.length<1;i++)m.advance(1/60,m16policy);assert.equal(m.state.opened.length,1);m.recover('retry after first gate');assert.equal(m.state.opened.length,1);
run(m,60,m16policy);assert.equal(new Set(m.state.opened).size,3);assert.equal(m.result.crewProtected,3);assert.equal(m.claimReward().deferredReward,1000);assert.equal(m.claimReward(),null);rows.push({scenario:'M16_false_gate_recovery_progress_dedup',result:m.result,recoveries:m.recoveries});
// pause, hidden-tab time discard and reduced-motion do not change simulation.
for(const [klass,p] of [[ConvoyChoiceFlight,m3policy('B')],[MirrorAcePursuit,m16policy]]){
 let x=new klass();for(let i=0;i<100;i++)x.advance(1/60,p);x.setPaused(true);let snap=x.snapshot();x.advance(40,p);assert.deepEqual(x.snapshot(),snap);x.setReducedMotion(true);x.setPaused(false);x.advance(1/60,p);assert.ok(x.state.t-snap.t<.02);const r1=run(new klass({runId:'rm'}),30,p),r2=run(new klass({runId:'rm',reducedMotion:true}),60,p);assert.deepEqual(r1.snapshot(),{...r2.snapshot(),reducedMotion:false});rows.push({scenario:x.state.mission+'_pause_reduced_motion',status:'PASS'});
}
const report={status:'PASS',sourceCommit:'cb443892f4c947bdf0bbefca613dbf1e9610ee4e',step:STEP,scope:'Actual deterministic independent local fictional arcade state-machine/route tests; no game integration, source combat encounter, physical vehicle operation or Android benchmark',scenarios:rows};
await fs.writeFile(new URL('./mission_variants_validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
