import test from 'node:test';
import assert from 'node:assert/strict';
import { ContactWindow, HitStopClock, impactProfile } from '../src/impactfeel.js';
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const vector=(x,y=0,z=0)=>({x,y,z});

test('hit-stop expires at real seconds, not frames (30,60,120Hz)',()=>{
  for(const fps of [30,60,120]){
    const clock=new HitStopClock();clock.trigger(.058,.10);
    let simulated=0;
    for(let i=0;i<fps;i++)simulated+=clock.advance(1/fps);
    near(simulated,1-.058*.9);
    near(clock.remaining,0);near(clock.scale,1);
  }
});
test('overlapping stop never shortens deadline or speeds existing stop',()=>{
  const c=new HitStopClock();c.trigger(.12,.1);c.advance(.03);
  c.trigger(.02,.5);near(c.remaining,.09);near(c.scale,.1);
  c.trigger(.5,.02);near(c.remaining,.16);near(c.scale,.02);
  near(c.advance(.2),.04+.16*.02);near(c.remaining,0);
});
test('pause retains timer, reset cleans stale scene, reduced-motion cancels stop',()=>{
  const c=new HitStopClock();c.trigger(.08,.1);
  near(c.advance(.06,{running:false}),.06);near(c.remaining,.08);
  near(c.advance(.02),.002);near(c.remaining,.06);
  near(c.advance(.1,{reduced:true}),.1);near(c.remaining,0);
  assert.equal(c.trigger(.06,.1,true),false);near(c.scale,1);
  c.trigger(.1,.25);c.reset();near(c.advance(.03),.03);
  assert.equal(c.trigger(NaN),false);
});
test('identical contact time and one anticipation/impact at 30 and 60 fps',()=>{
  for(const fps of [30,60]){
    const track=new ContactWindow(),events=[];
    let cues=0;
    for(let i=0;i<=fps;i++){
      const t=i/fps;
      const s=track.sample({time:t,source:vector(-1+4*t),target:vector(0),radius:.1});
      cues+=Number(s.anticipation);if(s.contact)events.push(s.contact);
    }
    assert.equal(cues,1);assert.equal(events.length,1);
    near(events[0].time,.225);near(events[0].position.x,-.1);
    track.reset();assert.equal(track.contacted,false);assert.equal(track.cued,false);
  }
});
test('sweep catches a single crossing even when endpoints miss',()=>{
  const tr=new ContactWindow();
  tr.sample({time:.19,source:vector(-.5),target:vector(.1),radius:.1});
  const s=tr.sample({time:.29,source:vector(.5),target:vector(-.1),radius:.1});
  assert.ok(s.contact);near(s.contact.time,.19+(.5/1.2)*.10);
  assert.equal(tr.sample({time:.31,source:vector(0),target:vector(0),radius:.1}).contact,null);
});
test('before/after window, out-of-reach, blocked and discontinuous motion are not hits',()=>{
  for(const t of [.01,.45]){
    const tr=new ContactWindow();
    assert.equal(tr.sample({time:t,source:vector(0),target:vector(0),radius:.1}).contact,null);
  }
  const tr=new ContactWindow();
  tr.sample({time:.17,source:vector(-2),target:vector(0),radius:.25});
  assert.equal(tr.sample({time:.23,source:vector(-1),target:vector(0),radius:.25}).contact,null);
  assert.equal(tr.sample({time:.29,source:vector(0),target:vector(0),radius:.25,permit:()=>false}).contact,null);
  assert.ok(tr.sample({time:.31,source:vector(0),target:vector(0),radius:.25}).contact);
  const teleport=new ContactWindow();
  teleport.sample({time:.19,source:vector(-4),target:vector(0),radius:.25});
  assert.equal(teleport.sample({time:.23,source:vector(4),target:vector(0),radius:.25}).contact,null);
});
test('active window clips a crossing that occurs before the contact frame',()=>{
  const tr=new ContactWindow();
  tr.sample({time:.10,source:vector(-.5),target:vector(0),radius:.03});
  assert.equal(tr.sample({time:.20,source:vector(.9),target:vector(0),radius:.03}).contact,null);
});
test('reduced-motion and shake setting policies cap effect amplitude',()=>{
  const normal=impactProfile('kick');assert.ok(normal.stop>0&&normal.ring>0&&normal.shake<=.14);
  const reduced=impactProfile('kick',{reduced:true});
  for(const key of ['stop','ring','shake','fov'])assert.equal(reduced[key],0);
  assert.ok(reduced.sparks<=5);
  const off=impactProfile('kick',{shake:false});assert.equal(off.shake,0);assert.equal(off.fov,0);assert.ok(off.stop>0);
});
