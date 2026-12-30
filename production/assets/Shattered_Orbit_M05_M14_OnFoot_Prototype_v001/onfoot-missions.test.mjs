import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {compileMeridian,compileChoir,EvidencePursuit,ChoirTraversal,OnFootInput,SOURCE_CHOICES,supported} from './onfoot-missions.mjs';
const load=async n=>JSON.parse(await fs.readFile(new URL('assets/'+n,import.meta.url),'utf8'));
const m=compileMeridian(await load('meridian_asset_manifest.json'),await load('meridian_contact_validation.json'));
const c=compileChoir(await load('environment_catalog.json'),await load('collision_path_qa.json'));
const close=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,a+' != '+b);
function tick(v,sec,fps,input={}){for(let i=0;i<Math.round(sec*fps);i++){v.setInput(input);v.advance(1/fps);}return v.snapshot();}
function until(v,state,fps,input={},max=20){for(let i=0;i<max*fps&&v.state!==state;i++){v.setInput(input);v.advance(1/fps);}assert.equal(v.state,state);return v.snapshot();}
const reports={};
for(const route of ['pursuit','quiet']){
 const runs=[];
 for(const fps of [30,60]){
  const v=new EvidencePursuit(m);assert(v.selectRoute(route));
  if(route==='pursuit'){until(v,'witness-contact',fps,{move:1,run:true});assert(v.interact());assert(!v.interact());}
  until(v,'console-ready',fps,{move:1,run:true});assert(v.interact());assert(!v.interact());assert(v.choose('broadcast_raw'));assert(!v.choose('sealed_vault'));
  assert(v.completed&&v.evidence&&v.trace);assert.equal(v.flags.broadcast_raw,true);assert.equal(v.ledger.size,3);assert.equal(v.score,route==='pursuit'?250:230);const t=v.elapsed;tick(v,2,fps,{move:1});close(v.elapsed,t);runs.push(v.snapshot());
 }
 for(const key of ['x','y','z'])close(runs[0].position[key],runs[1].position[key]);close(runs[0].score,runs[1].score);close(runs[0].elapsed,runs[1].elapsed,1/30);
 reports['M05_'+route]=runs;
}
const missed=new EvidencePursuit(m);missed.selectRoute('pursuit');tick(missed,7,60);assert.equal(missed.state,'clue-travel');assert(missed.events.some(e=>e.type==='witness-missed'));
 until(missed,'clue-ready',60,{move:1,run:true});assert(missed.interact());assert(missed.trace);const score=missed.score;assert(!missed.interact());assert(missed.recover());tick(missed,1,60);
 assert.equal(missed.state,'evidence-return');assert.equal(missed.score,score);until(missed,'console-ready',60,{move:1,run:true});assert(missed.interact());assert(missed.choose('sealed_vault'));assert.equal(missed.score,225);assert(missed.flags.sealed_vault);reports.missedWitness={...missed.snapshot(),events:missed.takeEvents()};
const pause=new EvidencePursuit(m);pause.selectRoute('quiet');tick(pause,1,60,{move:1});pause.setPaused(true);const pre=pause.snapshot();tick(pause,5,60,{move:1,run:true});const post=pause.snapshot();close(pre.progress,post.progress);close(pre.elapsed,post.elapsed);pause.setPaused(false);assert.deepEqual(pause.input,{move:0,run:false,quiet:false});
reports.pause={pre,post};
for(const r of ['parkour','upper']){
 const results=[];
 for(const fps of [30,60]){
  const v=new ChoirTraversal(c);assert(!v.selectRoute('lower'));assert(v.selectRoute(r));
  if(r==='parkour'){
   until(v,'vault-ready',fps,{move:1,run:true});assert(v.interact());tick(v,1,fps);assert.equal(v.state,'walk');assert(v.done.has('vault'));assert(supported(v.position,c.supports));
   until(v,'climb-ready',fps,{move:1,run:true});assert(v.interact());tick(v,1.5,fps);assert(v.done.has('climb'));assert(supported(v.position,c.supports));
  }
  until(v,'worker-ready',fps,{move:1,run:true});assert(v.interact());assert(!v.interact());
  assert(v.workerHelped);assert(v.recover());tick(v,1,fps);assert.equal(v.workerHelped,true);assert(v.ledger.has('worker_assisted'));assert(!v.interact());
  until(v,'sentinel-ready',fps,{move:1,run:true});assert(v.interact());assert(!v.interact());
  until(v,'choice',fps,{move:1,run:true});assert(v.choose('archived_choir'));assert(!v.choose('broadcast_choir'));assert(v.completed);assert(v.flags.archived_choir);assert.equal(v.score,r==='parkour'?420:360);
  results.push(v.snapshot());
 }
 close(results[0].score,results[1].score);close(results[0].progress,results[1].progress);close(results[0].elapsed,results[1].elapsed,1/30);
 reports['M14_'+r]=results;
}
const fail=new ChoirTraversal(c,{assist:false});fail.selectRoute('parkour');until(fail,'vault-ready',60,{move:1,run:true});while(fail.timingOpen())tick(fail,1/60,60);assert(!fail.interact());assert.equal(fail.state,'recovering');tick(fail,1,60);assert.equal(fail.state,'vault-ready');close(fail.s,c.gates.vaultStart);assert(fail.selectRoute('upper'));until(fail,'worker-ready',60,{move:1,run:true});assert(fail.interact());until(fail,'sentinel-ready',60,{move:1,run:true});while(fail.timingOpen())tick(fail,1/60,60);assert(!fail.interact());assert.equal(fail.state,'sentinel-ready');while(!fail.timingOpen())tick(fail,1/60,60);assert(fail.interact());until(fail,'choice',60,{move:1,run:true});assert(fail.choose('broadcast_choir'));assert.equal(fail.recoveries,1);assert.equal(fail.score,340);reports.failedVaultAlternate={...fail.snapshot(),events:fail.takeEvents()};
const reduced=new ChoirTraversal(c,{reducedMotion:true});reduced.selectRoute('parkour');until(reduced,'vault-ready',60,{move:1,run:true});reduced.interact();tick(reduced,.3,60);assert(reduced.action);assert.equal(reduced.snapshot().visualArc,0);
const latch=new OnFootInput();latch.key('KeyW',true);latch.pointer(4,'run',true);assert.equal(latch.sample().move,1);assert(latch.sample().run);latch.pointer(4,'run',false);assert(!latch.sample().run);latch.clear();assert.deepEqual(latch.sample(),{move:0,quiet:false,run:false});latch.setGamepad({connected:true,axes:[0,-.75],buttons:[]});assert.equal(latch.sample().move,.75);latch.setGamepad({connected:false});assert.equal(latch.sample().move,0);
const result={status:'pass',scope:'Route-based fictional game state, no free-world geometry/climb simulation or production integration.',choices:SOURCE_CHOICES,meridian:{anchors:m.anchors,supports:m.supports},choir:{gates:c.gates,supports:c.supports},reports,reducedMotion:'visual arc disabled',input:'pause/release/gamepad disconnect pass'};
await fs.writeFile(new URL('onfoot-missions.test.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log('PASS M05 pursuit/quiet/missed witness fallback and M14 parkour/upper/failed vault recovery, worker assistance, safe window, idempotent choices at 30/60fps.');
