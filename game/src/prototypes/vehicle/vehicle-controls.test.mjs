import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {ArcadeVehicle,InputLatch,MODES,MERIDIAN,makeTrack} from './vehicle-controls.mjs';
const close=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,`${a} vs ${b}`);
const tick=(v,sec,fps,input={})=>{for(let i=0;i<Math.round(sec*fps);i++){v.setInput(input);v.advance(1/fps);}return v.snapshot();};
const run=(mode,fps)=>{const v=new ArcadeVehicle(mode);
 tick(v,1.5,fps,{throttle:1});tick(v,.3,fps,{throttle:1,steer:.3,drift:true});tick(v,.3,fps,{throttle:1,steer:-.3,drift:true});
 tick(v,1.5,fps,{throttle:1});tick(v,.6,fps,{brake:1});tick(v,1.8,fps,{throttle:1});
 return v.snapshot();};
const parity=[];
for(const mode of Object.keys(MODES)){const a=run(mode,30),b=run(mode,60);for(const k of ['progress','lateral','speed','elapsed','wheel','lean','slip','driftTime'])close(a[k],b[k]);assert.equal(a.checkpoint,b.checkpoint);assert.equal(a.recoveries,b.recoveries);parity.push({mode,fps30:a,fps60:b});}
const controls={};
for(const mode of Object.keys(MODES)){const x=new ArcadeVehicle(mode);tick(x,1,60,{throttle:1});
 controls[mode]={accelerationSpeed:x.speed};tick(x,.2,60,{steer:.7,throttle:1,drift:true});
 controls[mode].lean=x.lean;controls[mode].driftTime=x.driftTime;controls[mode].lateral=x.lateral;
 const speed=x.speed;tick(x,.3,60,{throttle:1,brake:1});controls[mode].brakeDrop=speed-x.speed;}
assert(controls.bike.accelerationSpeed>controls.car.accelerationSpeed&&controls.car.accelerationSpeed>controls.rover.accelerationSpeed);
assert(Math.abs(controls.bike.lean)>.1);assert(controls.car.driftTime>.1);assert(controls.rover.driftTime===0);assert(controls.rover.brakeDrop>controls.rover.accelerationSpeed*.4);
const recover=new ArcadeVehicle('bike');tick(recover,3,60,{throttle:1});
 const cp=recover.checkpoint.s;let tries=0;while(recover.state==='running'&&tries++<500){recover.setInput({steer:1,throttle:1});recover.advance(1/60)}
 assert.equal(recover.state,'recovering');assert.equal(recover.recoveries,1);
 recover.setInput({throttle:1,steer:1});tick(recover,.8,60,{});close(recover.s,cp);close(recover.speed,0);close(recover.input.steer,0);
 const offtrack={...recover.snapshot(),events:recover.takeEvents()};
 // Force missed explicit branch, auto recover to CP1, then pick alternate branch and finish.
const v=new ArcadeVehicle('car');v.selectBranch('left');for(let i=0;i<2000&&v.state==='running';i++){v.setInput({throttle:1});v.advance(1/60);}
 assert.equal(v.state,'recovering');assert(v.events.some(e=>e.type==='missed-checkpoint'));assert.equal(v.next,1);
 tick(v,.8,60,{});assert.equal(v.next,1);assert(v.selectBranch('right'));
 // Enter right lane using controlled input. Then cease steering after reaching central-right lane.
 for(let i=0;i<5000&&v.state!=='complete';i++){
  const target=v.next===1?1.15:0;const steer=Math.max(-1,Math.min(1,(target-v.lateral)*.8));
  v.setInput({throttle:1,steer});v.advance(1/60);
 }
 assert.equal(v.state,'complete');assert.equal(v.branchPassed,'right');assert.equal(v.next,4);assert.equal(v.recoveries,1);
 const branch={...v.snapshot(),events:v.takeEvents()};tick(v,2,60,{throttle:1});close(branch.elapsed,v.elapsed);close(branch.progress,v.s);
 const pause=new ArcadeVehicle('rover');tick(pause,1,60,{throttle:1});pause.setPaused(true);const before=pause.snapshot();tick(pause,10,60,{throttle:1,steer:1});const after=pause.snapshot();close(before.progress,after.progress);close(before.elapsed,after.elapsed);pause.setPaused(false);assert.equal(pause.input.throttle,0);
 let stuck=new InputLatch();stuck.key('KeyW',true);stuck.pointer(101,'left',true);stuck.pointer(102,'brake',true);assert.equal(stuck.sample().throttle,1);assert.equal(stuck.sample().steer,-1);stuck.pointer(101,'left',false);assert.equal(stuck.sample().steer,0);
 stuck.clear();assert.deepEqual(stuck.sample(),{steer:0,throttle:0,brake:0,drift:false});
 stuck.setGamepad({connected:true,axes:[.5],buttons:[{pressed:true}]});assert.equal(stuck.sample().steer,.5);stuck.setGamepad({connected:false});assert.equal(stuck.sample().steer,0);
 pause.setInput({throttle:NaN,steer:Infinity,brake:-9});pause.advance(NaN);assert.deepEqual(pause.input,{steer:0,throttle:0,brake:0,drift:false});
 const reduce=new ArcadeVehicle('bike',makeTrack(),{reducedMotion:true});tick(reduce,1,60,{throttle:1,steer:.2});assert.equal(reduce.snapshot().lean,0);assert.equal(reduce.snapshot().slip,0);
 const track=makeTrack();for(let i=0;i<track.pieces.length-1;i++){const s=track.pieces[i+1].s,a=track.pose(s-.00001),b=track.pose(s+.00001);assert(Math.hypot(a.x-b.x,a.z-b.z)<.001);}
 for(const cfg of Object.values(MODES))assert(cfg.width<MERIDIAN.laneWidth);
 // Rescue rover earns an optional speed-controlled rescue checkpoint, guarded against duplicate reward.
 const rr=new ArcadeVehicle('rover');for(let i=0;i<12000&&rr.state!=='complete';i++){const closeTo=rr.s>86&&rr.s<94.5;rr.setInput({throttle:closeTo&&rr.speed>=6?0:1,brake:closeTo&&rr.speed>6.5?1:0});rr.advance(1/60);}
 assert.equal(rr.state,'complete');assert.equal(rr.rescueReward,true);assert.equal(rr.events.filter(e=>e.type==='rescue').length,1);
 const result={status:'pass',fixedStep:1/120,parity,controls,offtrack,branch,pauseResume:{before,after},inputClear:'Pass keyboard/pointer release, gamepad disconnect and invalid input',reducedMotion:'pass',rescue:rr.snapshot(),track:{width:MERIDIAN.width,trackLength:track.length,continuous:true},scope:'Pure deterministic fictional arcade state tests; not device gameplay or real-world vehicle simulation'};
 await fs.writeFile(new URL('vehicle-controls.test.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log('PASS vehicle controls 30/60fps, handling, recovery, alternate branch, pause/resume, inputs, reduced motion, rescue');
