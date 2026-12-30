import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {OnFootEngineAdapter} from './onfoot-engine-adapter.mjs';
const opts={fetchAsset:n=>fs.readFile(new URL('assets/'+n,import.meta.url)),loader:new GLTFLoader()};
const ctx=m=>({search:'?onfootRoute=1',missionIdx:m==='M05'?4:13,phaseIdx:0,phaseType:'wave'});
const fixture=()=>{const scene=new T.Scene(),hero={pos:new T.Vector3(8,4,3),vel:new T.Vector3(),yaw:0},input={moveY:0,moveX:0,pressed:new Set(),keys:new Set(),fireHeld:false,clearHeld(){}};
 let claims=0,releases=0;const host={claimExclusive(){claims++;return {release(){releases++;}};}};
 const e=new OnFootEngineAdapter({scene,hero,input,host});return {scene,hero,input,host,e,counts:()=>({claims,releases})};};
const f=fixture();assert((await f.e.start(ctx('M05'),opts)).active);
assert(f.e.chooseRoute('quiet'));f.e.tick(1/60);f.input.moveY=1;f.input.keys.add('ControlLeft');for(let i=0;i<60;i++)f.e.tick(1/60);
const moved=f.e.core.s;assert(moved>.5);f.e.pause(true);f.input.moveY=1;f.e.tick(1/60);assert.equal(f.e.core.s,moved);f.e.pause(false);f.e.tick(1/60);assert.equal(f.e.core.s,moved);f.input.moveY=0;f.e.tick(1/60);f.input.moveY=1;f.e.tick(1/60);assert(f.e.core.s>moved);f.input.pressed.add('fire');f.e.tick(1/60);assert.equal(f.input.pressed.size,0);f.e.stop();
const b=fixture();assert((await b.e.start(ctx('M14'),opts)).active);assert(b.e.chooseRoute('lower-stairs'));b.e.tick(1/60,{});
const own=b.e.bundle.sampler.floor.bind(b.e.bundle.sampler);b.e.bundle.sampler.floor=p=>p.z>15.05?null:own(p);
for(let i=0;i<120&&b.e.lower;i++)b.e.tick(1/60,{move:1,run:true});assert.equal(b.e.lower,null);assert.equal(b.e.core.routeChoice,'upper');assert(b.e.active);assert(b.e.takeEvents().some(x=>x.type==='lower-safe-upper-fallback'));b.e.stop();
// Stop during slow asset loading: late fetch must not claim host or add scene.
const c=fixture();let releaseFetch;const pending=c.e.start(ctx('M05'),{...opts,fetchAsset:n=>releaseFetch?opts.fetchAsset(n):new Promise(resolve=>{releaseFetch=()=>resolve(opts.fetchAsset(n));})});await new Promise(r=>setTimeout(r,2));c.e.stop();releaseFetch();const canceled=await pending;assert(!canceled.active);assert.equal(c.counts().claims,0);assert.equal(c.scene.children.length,0);
const report={status:'pass',stockInputShape:'moveY/control sprint, neutral gate after pause, consumed pressed fire',runtimeSafeUpperFallback:'pass',lateCancelledLoad:'no claim or scene attach',scope:'Mock host input/event shape, actual loader assets. Production input polling and exclusive hook not integrated.'};
await fs.writeFile(new URL('adapter-extra.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('PASS stock-style neutral input, lower runtime contact safe upper fallback, late load cancellation');
