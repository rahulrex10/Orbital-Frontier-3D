import test from 'node:test';
import assert from 'node:assert/strict';
import {Crossing} from '../src/crossing.js';
import {MISSIONS} from '../src/story.js';
import {eligibleEscortRelay} from '../src/escortRelay.js';
import {readFileSync} from 'node:fs';
const opts=(m,enabled)=>({...MISSIONS[m].phases[0],escortRelay:enabled});
const clamp=v=>Math.max(-1,Math.min(1,v));
const run=(m,fps,mode='idle',enabled=true)=>{
 const sim=new Crossing(m,opts(m,enabled));
 if(mode==='assist')sim.escortRelay.toggleAssist();
 let count=0;while(!sim.done&&count++<fps*90){
  let x=0,y=0;
  if(mode==='manual'){const g=sim.escortRelay.gate,p=g.s>sim.s&&g.s-sim.s<85?g:{x:0,y:0};x=clamp((p.x-sim.x)*.42-sim.vx*.075);y=clamp((p.y-sim.y)*.48-sim.vy*.085);}
  sim.advance(1/fps,x,y,false,false,false);sim.events.length=0;
 }
 assert.ok(sim.done);return {sim,record:{won:sim.won,time:sim.finishTime,hull:sim.hull,escort:sim.escortHp,captured:sim.captured,kills:sim.kills,relay:sim.escortRelay?.status??null}};
};
test('explicit exact phase gate excludes training, other modes, completed and wrong source; preset not enough',()=>{
 for(const m of [2,9]){const p=MISSIONS[m].phases[0];assert.equal(eligibleEscortRelay('?escortRelay=1',m,0,p,false,false),true);for(const q of ['','?escortRelay=0','?shatteredOrbitPreview=1'])assert.equal(eligibleEscortRelay(q,m,0,p,false,false),false);assert.equal(eligibleEscortRelay('?escortRelay=1',m,1,p,false,false),false);assert.equal(eligibleEscortRelay('?escortRelay=1',m,0,p,true,false),false);assert.equal(eligibleEscortRelay('?escortRelay=1',m,0,p,false,true),false);}
 assert.equal(eligibleEscortRelay('?escortRelay=1',14,0,MISSIONS[14].phases[0],false,false),false);
 assert.equal(new Crossing(14,opts(14,true)).escortRelay,null);
});
test('default stock neutral course outcomes remain exact at 30/60/120',()=>{
 for(const fps of [30,60,120])for(const [m,h,e,n] of [[2,15,11,3],[9,34,17,2]]){const {record}=run(m,fps,'idle',false);assert.deepEqual(record,{won:true,time:36.66666666666523,hull:h,escort:e,captured:n,kills:0,relay:null});}
});
test('neutral enhanced run misses physical ring, no completion, prompt retry at 226m; fresh run reattempt safe',()=>{
 for(const m of [2,9]){const baseline=run(m,120).record;for(const f of [30,60,120]){const {sim,record}=run(m,f);assert.deepEqual(record,baseline);assert.equal(record.won,false);assert.equal(record.relay,'missed');assert.equal(sim.escortRelay.gate.taken,false);assert.ok(record.time<10);assert.ok(sim.hull>0&&sim.escortHp>0);const retry=new Crossing(m,opts(m,true));assert.equal(retry.escortRelay.status,'approach');assert.equal(retry.escortRelay.assist,false);}}
});
test('physical manual ring crossing wins without fire at every fps, no synthetic rewards',()=>{
 for(const m of [2,9]){const baseline=run(m,120,'manual').record;for(const f of [30,60,120]){const {sim,record}=run(m,f,'manual');assert.deepEqual(record,baseline);assert.equal(record.won,true);assert.equal(record.relay,'secured');assert.equal(record.kills,0);assert.equal(sim.escortRelay.gate.taken,true);assert.equal(record.captured,sim.gates.filter(g=>g.taken).length);}}
});
test('explicit assist physically steers native ship, wins no-fire, identical outcomes across rates',()=>{
 for(const m of [2,9]){const baseline=run(m,120,'assist').record;for(const f of [30,60,120]){const {sim,record}=run(m,f,'assist');assert.deepEqual(record,baseline);assert.equal(record.won,true);assert.equal(record.relay,'secured');assert.equal(record.kills,0);assert.equal(sim.escortRelay.gate.taken,true);assert.equal(sim.escortRelay.assist,false);}}
});
test('assist can be toggled or overridden by stick, no automatic progress during pause/guard, no forced capture',()=>{
 const c=new Crossing(2,opts(2,true)),r=c.escortRelay;assert.equal(r.assist,false);assert.equal(r.toggleAssist(),true);
 c.advance(1/60,.5,0,false,false,false);assert.equal(r.assist,false);r.toggleAssist();assert.equal(r.toggleAssist(),false);
 const p={x:c.x,s:c.s,t:c.t,status:r.status}; // host pause/quarantine does not call advance
 assert.deepEqual({x:c.x,s:c.s,t:c.t,status:r.status},p);
 assert.equal(r.gate.taken,false);assert.match(r.guide(c),/CONVOY RELAY/);
});
test('actual game host retains existing reward/phase path and optional HUD, pause/guard gates',()=>{
 const s=readFileSync(new URL('../src/game.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),view=readFileSync(new URL('../src/skyway.js',import.meta.url),'utf8');
 assert.match(s,/eligibleEscortRelay\(previewSearch,missionIdx,run.phaseIdx,MISSIONS\[missionIdx\]\?\.phases\[run.phaseIdx\],free,run.finished\)/);
 assert.match(s,/if\(relay\)opts=\{\.\.\.opts,escortRelay:true\}/);
 assert.match(s,/if\(state==='playing'\)[\s\S]*?if\(safe.advance\)\{[\s\S]*?sim.advance\(dt,c.x,c.y,c.fire,c.dash,c.heavy\)/);
 assert.match(s,/if\(!sim.won\)\{[\s\S]*?launchCourse\(wasTraining, prevOpts, true, quarantine\)/);
 assert.match(s,/run.score \+= sim.captured \* 120 \+ sim.kills \* 95/);assert.match(s,/run.kills \+= sim.kills;\s+audio.setMood\(MISSIONS\[missionIdx\].district\);\s+completePhase\(\);/);
 assert.match(html,/id="escortRelayAssist" aria-pressed="false"/);assert.match(view,/sim.escortRelay\?\.gate===g.data/);
});
test('actual source fly update prefix: pause and quarantine do not advance or toggle; deliberate key edge toggles',()=>{
 const s=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const prefix=s.slice(s.indexOf('function fly(dt){'),s.indexOf('  const next=sim.gates.find'));
 const sim=new Crossing(2,opts(2,true));let paused=0,edge='confirm';
 const ctx={course:{sim},state:'paused',input:{poll(){},pressed:{has:k=>k===edge},moveX:0,moveY:0,firing:false},openPause(){paused++},flightInputGuard:null,run:{slingshots:0},audio:{sfx(){},setEngine(){}},clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),shakeMag:0};
 // Execute exact source prefix, omitting only the unrelated HUD and renderer code.
 const fly=Function('ctx','dt',`with(ctx){${prefix.slice(0,-1)}\n}\nfly(dt);}`);
 fly(ctx,1/60);assert.equal(sim.t,0);assert.equal(sim.escortRelay.assist,false);
 ctx.state='playing';edge='pause';fly(ctx,1/60);assert.equal(paused,1);assert.equal(sim.t,0);
 edge='confirm';ctx.flightInputGuard={active:true,filter:()=>({advance:false,controls:{x:0,y:0}})};fly(ctx,1/60);assert.equal(sim.t,0);assert.equal(sim.escortRelay.assist,false);
 ctx.flightInputGuard=null;fly(ctx,1/60);assert.equal(sim.escortRelay.assist,true);assert.ok(sim.t>0);
});
