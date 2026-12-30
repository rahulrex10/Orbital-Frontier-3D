import {MISSIONS} from '../src/story.js';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {recordM08Phase,m08Gate,makeM08View,loyaltyInput,M08Runtime,createM08Adapter,SOURCE,ART} from '../src/loyaltyRuntime.js';
const ph=MISSIONS[7].phases,token=19,fetchAsset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),parseGLB=b=>new GLTFLoader().parseAsync(b,''),opts={mode:'race',biome:1,label:'NOCTURNE BREAKOUT'};
function receipt(){let r=recordM08Phase(null,7,0,ph[0],token);return recordM08Phase(r,7,1,ph[1],token);}
const gate=()=>m08Gate('?m08Bike=1',7,2,ph[2],receipt(),token);
const empty=()=>({controls:{x:0,y:0,steer:0,throttle:0,brake:0,drift:false,interact:false},held:false,skip:false,pause:false});
test('exact real wave and Warden boss ordered receipts, current-token and explicit M08.C03 flag only',()=>{assert.equal(recordM08Phase(null,7,1,ph[1],token),null);assert.equal(recordM08Phase(null,7,0,{...ph[0],text:'false'},token),null);const r=receipt();assert.equal(r.receipt.name,"WARDEN PRIME — CAEL'S GUARD");assert.equal(m08Gate('',7,2,ph[2],r,token),null);assert.equal(m08Gate('?m08Bike=1',7,2,ph[2],r,token+1),null);assert.equal(m08Gate('?m08Bike=1',7,2,{...ph[2],mode:'dogfight'},r,token),null);assert.ok(gate());});
test('actual 18-module authored track, bike pivots and source handoff through control adapter, no stock currency',async()=>{const view=makeM08View(),adapter=createM08Adapter({view,gate:gate(),fetchAsset,parseGLB});assert.equal((await adapter.mount()).ok,true);assert.equal(adapter.trackModules.length,18);const run=new M08Runtime({adapter,token,opts});const tick=c=>run.tick(1/60,{...empty(),controls:{...empty().controls,...c}},token);let s;
 for(let i=0;i<60&&adapter.sim.state.stage==='conversation';i++){tick({interact:true});tick({});}
 assert.equal(adapter.sim.state.stage,'bike_route');assert.ok(adapter.sim.state.wardenReceipt.sourceWaveReceipt);
 const clamp=x=>Math.max(-1,Math.min(1,x));
 for(let i=0;i<60*120&&!adapter.sim.state.done;i++){
  s=adapter.sim.snapshot();let c={};
  if(!s.awaitNeutral){if(s.stage==='bike_route')c={branch:'left',steer:clamp((-1.45-s.bike.lateral)*1.3-s.bike.vlat*.18),throttle:1};
   else if(s.stage==='bike_parked')c={interact:true,side:'left'};
   else if(s.stage==='walk_ramp'){const dx=-s.walkX,dy=ART.rampTarget[1]-s.walkY;c={x:clamp(dx*.55-s.walkVX*.19),y:clamp(dy*.55-s.walkVY*.19),interact:Math.hypot(dx,dy)<.6&&Math.hypot(s.walkVX,s.walkVY)<1.6};}
   else if(s.stage==='dawn_departure')c={x:clamp(-s.flightX*.4-s.flightVX*.1),y:clamp(-s.flightY*.4-s.flightVY*.1),throttle:.8};
  }tick(c);
 }
 assert.equal(adapter.sim.state.done,true);assert.equal(adapter.sim.state.bikeBranch,'left');assert.equal(adapter.sim.state.boarded,true);assert.equal(adapter.peekHandoff()?.currencyDelta,0);
 const h=run.tick(.02,empty(),token);assert.equal(h.reason,'bike boarding and dawn departure');assert.deepEqual(h.opts,opts);assert.equal(h.currencyDelta,0);assert.equal(run.tick(.02,empty(),token),null);
 adapter.close();view.dispose();assert.equal(view.scene.children.length,0);
});
test('source handoff held-controls bounded .75s then quarantined downstream; stale token and duplicate ignored',()=>{let ack=0;const ticket={id:'receipt',currencyDelta:0,completeSourcePhase:false,resumeOriginalPhase:true,sourceLabel:opts.label,sourceMode:'race',sourcePhaseIndex:2};const a={state:'active',step:()=>({}),peekHandoff:()=>ticket,acknowledge:()=>++ack===1};const d=new M08Runtime({adapter:a,token,opts});assert.equal(d.tick(.05,empty(),token+1),null);const held={...empty(),held:true};for(let i=0;i<14;i++)assert.equal(d.tick(.05,held,token),null);assert.equal(d.tick(.05,held,token).currencyDelta,0);assert.equal(d.tick(.05,empty(),token),null);assert.equal(ack,1);});
test('optional skip even while asset loading hands unchanged race once without simulated source completion',()=>{const d=new M08Runtime({adapter:{state:'loading'},token,opts});assert.equal(d.tick(.01,empty(),token),null);const r=d.tick(.01,{...empty(),skip:true},token);assert.equal(r.currencyDelta,0);assert.deepEqual(r.opts,opts);assert.equal(d.tick(.01,empty(),token),null);});
test('source input mapping actual handheld labels and neutral',()=>{const c=loyaltyInput({moveX:.5,moveY:.8,firing:true,aim:true,padHeavy:true,pressed:new Set(['lock','melee'])});assert.deepEqual(c.controls,{x:.5,y:.8,steer:.5,throttle:1,brake:1,drift:true,interact:true,branch:'left',side:'right'});assert.equal(c.held,true);assert.equal(loyaltyInput({pressed:new Set(['jump'])}).controls.branch,'right');});
test('actual M08 forced first resource dispose listener exception still clears all other resources and closed state',async()=>{
 const view=makeM08View(),adapter=createM08Adapter({view,gate:gate(),fetchAsset,parseGLB});assert.equal((await adapter.mount()).ok,true);
 const geometries=[...adapter.owned].filter(x=>x.isBufferGeometry);assert.ok(geometries.length>2);let thrown=0,other=0;
 geometries[0].addEventListener('dispose',()=>{thrown++;throw Error('forced listener');});
 geometries[1].addEventListener('dispose',()=>other++);adapter.close();adapter.close();
 assert.equal(thrown,1);assert.equal(other,1);assert.equal(adapter.state,'closed');assert.equal(adapter.owned.size,0);assert.equal(adapter.root.parent,null);view.dispose();
});
