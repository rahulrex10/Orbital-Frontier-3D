import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {RelayAnomalyFlight,CFG,clamp} from './anomaly-flight.mjs';
function policy(lane,slow=false){
 const side=lane==='left'?-1:1;return s=>{
  let target=side*26;
  // continuous thumb-like corrective input, only for deterministic test driver, NOT gameplay autopilot
  const x=clamp((target-s.x)*.17-s.vx*.04,-1,1),y=clamp((1-s.y)*.20-s.vy*.04,-1,1);
  let throttle=slow&&s.s>76&&s.s<101?.12:.68;
  return {x,y,throttle,lane};
 }
}
function run(fps,lane,slow=false,reducedMotion=false){const sim=new RelayAnomalyFlight({runId:'test-'+lane,reducedMotion});let n=0;while(!sim.state.done&&n<fps*60){sim.advance(1/fps,policy(lane,slow));n++}assert.ok(sim.state.done&&sim.state.won);assert.equal(sim.recoveries,0);assert.ok(sim.minRadius>=CFG.forbiddenR+CFG.shipR);assert.ok(sim.minConvoyRadius>CFG.forbiddenR+2);assert.ok(sim.maxInfluence<=9.000001);assert.equal(sim.state.rescueCount,slow&&lane==='left'?1:0);let reward=sim.claimReward();assert.ok(reward);assert.equal(sim.claimReward(),null);const snap=sim.snapshot();sim.advance(1,{x:0,y:0,throttle:1});assert.equal(sim.snapshot().t,snap.t);return {snapshot:snap,reward}}
const out=[];
for(const [lane,slow] of [['left',true],['right',false],['left',false]]) {
 const a=run(30,lane,slow),b=run(60,lane,slow),r=run(60,lane,slow,true);assert.deepEqual(a,b);assert.deepEqual({...r.snapshot,reducedMotion:false},b.snapshot);assert.deepEqual(r.reward,b.reward);out.push({scenario:lane+(slow?'_rescue':'_exit'),fps:[30,60],ticks:a.snapshot.ticks,s:a.snapshot.s,x:a.snapshot.x,y:a.snapshot.y,minRadius:a.snapshot.minRadius,minConvoyRadius:a.snapshot.minConvoyRadius,escortSeconds:a.snapshot.escortSeconds,reward:a.reward});
}
// Forbidden center approach must recover to valid entry checkpoint with no earned reward.
const danger=new RelayAnomalyFlight({runId:'recovery'});for(let i=0;i<60*30&&!danger.recoveries;i++)danger.advance(1/60,{x:0,y:0,throttle:.7,lane:'right'});
assert.equal(danger.recoveries,1);assert.equal(danger.state.checkpoint,'entry');assert.ok(danger.state.s<CFG.centerS-CFG.forbiddenR);assert.equal(danger.claimReward(),null);assert.equal(danger.state.rescueCount,0);
// recover and complete from checkpoint with manual control policy (driver only).
for(let i=0;i<60*60&&!danger.state.done;i++)danger.advance(1/60,policy('right'));
assert.ok(danger.state.done);assert.equal(danger.recoveries,1);assert.equal(danger.claimReward().rescued,0);
out.push({scenario:'forbidden_region_recovery_then_safe',recoveries:danger.recoveries,result:danger.result});
// Rescue, invoke deterministic recovery before exit checkpoint, repeat rescue: no accumulated double count/reward.
const duplicate=new RelayAnomalyFlight({runId:'dedup'});for(let i=0;i<60*60&&!duplicate.state.rescueCount;i++)duplicate.advance(1/60,policy('left',true));
assert.equal(duplicate.state.rescueCount,1);assert.equal(duplicate.claimReward(),null);duplicate.recover('test recovery');
assert.equal(duplicate.state.rescueCount,0);
for(let i=0;i<60*60&&!duplicate.state.done;i++)duplicate.advance(1/60,policy('left',true));
assert.equal(duplicate.state.rescueCount,1);assert.equal(duplicate.claimReward().rescued,1);assert.equal(duplicate.claimReward(),null);
out.push({scenario:'rescue_then_retry_reward_dedup',result:duplicate.result});
// Miss exit gate after passing anomaly; checkpoint recovery restores rescue state.
const missed=new RelayAnomalyFlight({runId:'missed_gate'});let i=0;for(;i<60*60&&!missed.recoveries;i++){missed.advance(1/60,s=>s.s>172?{x:clamp(-s.x*.4-s.vx*.05,-1,1),y:0,throttle:1}:policy('left',true)(s))}
assert.equal(missed.recoveries,1);assert.equal(missed.state.checkpoint,'exit');assert.equal(missed.state.rescueCount,1);
for(let i=0;i<60*60&&!missed.state.done;i++)missed.advance(1/60,policy('left',true));
assert.ok(missed.state.done);assert.equal(missed.claimReward().rescued,1);assert.equal(missed.claimReward(),null);
out.push({scenario:'missed_exit_recovery_preserves_rescue',result:missed.result});
// Pause, paused inputs, reduced motion don't alter physics, resume does not catch up.
const pause=new RelayAnomalyFlight();for(let i=0;i<90;i++)pause.advance(1/60,policy('left'));pause.setPaused(true);const before=pause.snapshot();pause.advance(30,{x:1,throttle:1});assert.deepEqual(pause.snapshot(),before);assert.equal(pause.chooseLane('right'),true);assert.equal(pause.state.s,before.s);assert.equal(pause.state.t,before.t);assert.equal(pause.chooseLane('left'),true);pause.setReducedMotion(true);pause.setPaused(false);pause.advance(1/60,policy('left'));assert.ok(pause.state.s>before.s&&pause.state.s-before.s<1);out.push({scenario:'pause_resume_reduced_motion',pausedSecondsDiscarded:30,deltaS:pause.state.s-before.s});
const late=new RelayAnomalyFlight({runId:'late_choice'});let previousX=0,maxJump=0;for(let i=0;i<120*30&&!late.state.done;i++){late.advance(1/120,s=>{const lane=s.s<50?'left':'right';return {...policy('left')(s),lane,throttle:1}});const v=late.convoyPosition().x;maxJump=Math.max(maxJump,Math.abs(v-previousX));previousX=v;if(late.recoveries||late.state.s>186)break;}assert.ok(maxJump<=32*CFG.step+1e-6);assert.ok(late.minConvoyRadius>CFG.forbiddenR+2);out.push({scenario:'late_lane_change_continuous_convoy',maxConvoyStepMeters:maxJump,minConvoyRadius:late.minConvoyRadius});
const report={status:'PASS',scope:'Deterministic fictional arcade controller tests, no real astrophysics, no production game integration or device performance',step:CFG.step,scenarios:out};
await fs.writeFile(new URL('./flight_validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
