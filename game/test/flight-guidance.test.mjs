import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeFlightGuide} from '../src/flightGuide.js';
import {PrismRelayFlight,prismGate,RELAYS} from '../src/m11PrismRelay.js';
import {BINARY_ROUTE} from '../src/chapterFlight.js';
import {MISSIONS} from '../src/story.js';
const create=()=>new PrismRelayFlight(prismGate('?m11PrismRelay=1',10,0,MISSIONS[10].phases[0],7,true,false));
const steer=r=>{const s=r.snapshot(),g=s.markers[s.index];return{x:T.MathUtils.clamp((g.x-s.x)*.3-s.vx*.035,-1,1),y:T.MathUtils.clamp((g.y-s.y)*.3-s.vy*.035,-1,1)}};
for(const hz of [30,60,120])test('a slightly early tune is buffered through physical approach at '+hz+' Hz',()=>{
  const r=create(),dt=1/hz;r.step(dt,{});let pressed=false;
  for(let i=0;i<hz*6&&r.index===0&&r.status==='fly';i++){
    const c=steer(r),ahead=r.next.s-r.sim.s;
    if(!pressed&&ahead<23&&ahead>18){c.tune=true;pressed=true;assert(!r.near);}
    r.step(dt,c);
  }
  assert(pressed);assert.equal(r.status,'fly');assert.equal(r.index,1);assert.equal(r.sim.captured,1);
});
test('pause cancels a pending tune, invalid dt cannot advance and retry retains neutral quarantine',()=>{
  const r=create();r.step(1/60,{});
  while(r.next.s-r.sim.s>23)r.step(1/60,steer(r));
  r.step(1/60,{...steer(r),tune:true});r.pause();r.resume();r.step(1/60,{});
  const before=r.snapshot();for(const dt of [NaN,Infinity,-1,0])r.step(dt,{x:1,tune:true});assert.deepEqual(r.snapshot(),before);
  for(let i=0;i<600&&r.status==='fly';i++)r.step(1/60,steer(r));
  assert.equal(r.status,'retry');assert.match(r.reason,/without a tune/);assert.equal(r.index,0);
  r.retry();const checkpoint=r.snapshot();r.step(1/60,{tune:true,x:1});assert.deepEqual(r.snapshot(),checkpoint);
});
test('braking offers a usable alignment window without completing or awarding a relay',()=>{
  const r=create();r.step(1/60,{});let nearTime=0;
  for(let i=0;i<1200&&r.status==='fly';i++){if(r.near)nearTime+=1/60;r.step(1/60,{...steer(r),brake:true});}
  assert(nearTime>1.5,nearTime);assert.equal(r.status,'retry');assert.equal(r.index,0);
});
test('route ribbons preserve authored waypoints, have finite geometry and retire once',()=>{
  for(const points of [[{x:0,y:0,s:0},...RELAYS],...['close','safe'].map(key=>[BINARY_ROUTE.launch,...BINARY_ROUTE[key]])]){
    const guide=makeFlightGuide(points),seen=new Map();
    guide.root.traverse(o=>{if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});
    for(const r of guide.resources){seen.set(r,0);r.addEventListener('dispose',()=>seen.set(r,seen.get(r)+1));}
    const scene=new T.Scene();scene.add(guide.root);guide.dispose();guide.dispose();
    assert.equal(scene.children.length,0);assert([...seen.values()].every(n=>n===1));
  }
  assert.throws(()=>makeFlightGuide([{x:0,y:0,s:0},{x:NaN,y:0,s:10}]),/Invalid/);
});

test('ribbon cleanup continues after a resource listener throws and rejects degenerate routes',()=>{
 const guide=makeFlightGuide([{x:0,y:0,s:0},{x:3,y:1,s:20}]);let retired=0;
 guide.resources[0].addEventListener('dispose',()=>{throw Error('listener failed')});
 guide.resources.at(-1).addEventListener('dispose',()=>retired++);
 assert.doesNotThrow(()=>guide.dispose());guide.dispose();assert.equal(retired,1);
 assert.throws(()=>makeFlightGuide([{x:0,y:0,s:0},{x:0,y:0,s:0}]),/Invalid/);
});

import fs from 'node:fs/promises';
import vm from 'node:vm';
test('source flight cleanup releases ownership and controls even when a disposal listener throws',async()=>{
 const source=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function exitCourse()'),source.indexOf('function launchCourse('));
 let retired=0,warnings=0,engine=false;const classes=new Set(['inFlight','inBinarySurvey']);
 const ctx={course:{sim:{mode:'binarySurvey'},dispose(){retired++;throw Error('GPU resource dispose listener');}},hero:{},document:{body:{classList:{remove(...names){names.forEach(n=>classes.delete(n));}}},querySelector(){return {textContent:''}}},updateTouchLockLabel(){},show(){},$(){return {innerHTML:''}},audio:{setEngine(){engine=true}},console:{warn(){warnings++;}}};
 for(const name of code.matchAll(/\b(clear\w+)\(/g))ctx[name[1]]=()=>{};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 assert.doesNotThrow(()=>ctx.exitCourse());assert.equal(ctx.course,null);assert.equal(classes.size,0);assert(engine);assert.equal(warnings,1);
 ctx.exitCourse();assert.equal(retired,1);
});
