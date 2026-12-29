import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {selectOnFootEpisode,loadOnFootBundle,OnFootEngineAdapter} from './onfoot-engine-adapter.mjs';
import {SOURCE_CHOICES} from './onfoot-missions.mjs';
const load=async(n)=>fs.readFile(new URL('assets/'+n,import.meta.url)),opts={fetchAsset:load,loader:new GLTFLoader(),timeoutMs:15000};
const ctx=(m,search='?onfootRoute=1')=>({search,missionIdx:m==='M05'?4:13,phaseIdx:0,phaseType:'wave'});
assert.equal(selectOnFootEpisode('',4,0,'wave'),null);assert.equal(selectOnFootEpisode('?onfootRoute=1',4,1,'crossing'),null);assert.equal(selectOnFootEpisode('?onfootRoute=1',13,2,'boss'),null);assert.equal(selectOnFootEpisode('?onfootRoute=1',4,0,'wave'),'M05');
function fixture(){
 const scene=new T.Scene(),hero={pos:new T.Vector3(12,3,-9),vel:new T.Vector3(.2,0,.4),yaw:.2,grounded:false},cam=new T.PerspectiveCamera(60,1,.1,100);cam.position.set(4,5,6);cam.lookAt(0,0,0);
 const input={keys:new Set(['KeyW']),pressed:new Set(['fire']),fireIds:new Set([2]),moveY:1,moveX:0,fireHeld:true,cruise:true,clearHeld(){this.fireHeld=false;this.cruise=false;}};
 let claims=0,releases=0,legacyCounter=0;const host={async claimExclusive(x){claims++;assert(x.noLegacyRewards);return {release(o){releases++;assert(o?.legacyUnchanged??true);}};}};
 const original={pos:hero.pos.clone(),vel:hero.vel.clone(),cam:cam.position.clone(),yaw:hero.yaw};const e=new OnFootEngineAdapter({scene,hero,camera:cam,input,host});
 return {scene,hero,cam,input,host,original,e,counts:()=>({claims,releases,legacyCounter})};
}
const close=(a,b,d=1e-8)=>assert(Math.abs(a-b)<d,a+' vs '+b);
function advance(e,sec,fps,i={}){for(let k=0;k<Math.round(sec*fps);k++){const v=e.tick(1/fps,i);assert(v?.active,'adapter runtime fallback '+JSON.stringify(v));}return e.snapshot();}
function until(e,predicate,fps,i={},max=65){for(let k=0;k<max*fps&&!predicate(e.snapshot());k++){const v=e.tick(1/fps,i);assert(v?.active,'adapter runtime fallback '+JSON.stringify(v));}assert(predicate(e.snapshot()));return e.snapshot();}
const results={};
let defaultCalls=0;const df=fixture();assert(!(await df.e.start(ctx('M05',''),{...opts,fetchAsset:async()=>{defaultCalls++;}})).active);assert.equal(defaultCalls,0);assert.equal(df.counts().claims,0);
for(const fps of [30,60]){
 const f=fixture(),st=await f.e.start(ctx('M05'),opts);assert(st.active,JSON.stringify(st));assert.equal(f.scene.children.length,1);assert.equal(f.input.keys.size,0);assert.equal(f.input.pressed.size,0);assert.equal(f.input.fireHeld,false);
 assert(f.e.chooseRoute('pursuit'));advance(f.e,0.1,fps);
 // Deliberately miss the witness, then recover clue on source floor. At trim, actual physical contact .46.
 advance(f.e,7,fps);assert.equal(f.e.core.state,'clue-travel');
 let maxFoot=0;for(let i=0;i<1000&&f.e.core.state!=='clue-ready';i++){let a=f.e.tick(1/fps,{move:1,run:true});assert(a.active);maxFoot=Math.max(maxFoot,f.hero.pos.y);}assert.equal(f.e.core.state,'clue-ready');maxFoot=f.e.snapshot().contactStats.maxY;assert(maxFoot>=.455&&maxFoot<=.465);assert(f.e.snapshot().contactStats.nodes.some(n=>n.startsWith('ADD_M05_ArchiveTrimEast')));
 assert(f.e.interact());assert(!f.e.interact());until(f.e,s=>s.core.state==='console-ready',fps,{move:1,run:true});assert(f.e.interact());assert(f.e.choose('sealed_vault'));assert(!f.e.choose('sealed_vault'));assert.equal(f.e.core.completed,true);assert.equal(f.e.core.flags.sealed_vault,true);assert.equal(f.e.core.score,225);
 const result=f.e.snapshot();f.e.pause(true);const pos=f.hero.pos.clone();advance(f.e,1,fps,{move:1,action:true});assert(pos.distanceTo(f.hero.pos)<1e-9);
 f.e.stop();assert.equal(f.scene.children.length,0);assert(f.hero.pos.distanceTo(f.original.pos)<1e-9);assert(f.cam.position.distanceTo(f.original.cam)<1e-9);assert.equal(f.counts().releases,1);assert.equal(f.counts().legacyCounter,0);(results.M05??=[]).push({fps,result,maxFoot,checks:st.stats.checks,lease:f.counts()});
}
for(const fps of [30,60]){
 const f=fixture(),st=await f.e.start(ctx('M14'),opts);assert(st.active,JSON.stringify(st));assert(f.e.chooseRoute('lower-stairs'));advance(f.e,.1,fps);
 let minFoot=999;for(let i=0;i<3000&&f.e.lower?.state!=='worker-ready';i++){let a=f.e.tick(1/fps,{move:1,run:true});assert(a.active);assert(f.e.lower,'lower fallback '+JSON.stringify(f.e.takeEvents()));minFoot=Math.min(minFoot,f.hero.pos.y);}assert.equal(f.e.lower.state,'worker-ready');assert(minFoot<-1.98);
 assert(f.e.interact());assert(!f.e.interact());assert(f.e.core.workerHelped);assert.equal(f.e.core.score,120);
 until(f.e,s=>s.lower===null,fps,{move:1,run:true},40);assert.equal(f.e.core.routeChoice,'upper');assert.equal(f.e.core.workerHelped,true);advance(f.e,.1,fps);
 until(f.e,s=>s.core.state==='sentinel-ready',fps,{move:1,run:true});assert(f.e.interact());
 until(f.e,s=>s.core.state==='choice',fps,{move:1,run:true});assert(f.e.choose('archived_choir'));assert(!f.e.choose('broadcast_choir'));assert.equal(f.e.core.score,360);assert(f.e.core.completed);assert.equal(f.e.core.flags.archived_choir,true);
 const result=f.e.snapshot();f.e.stop();assert.equal(f.scene.children.length,0);assert.equal(f.counts().releases,1);assert.equal(f.counts().legacyCounter,0);(results.M14??=[]).push({fps,result,minFoot,checks:st.stats.checks,lease:f.counts()});
}
for(const m of ['M05','M14']){close(results[m][0].result.core.score,results[m][1].result.core.score);assert.deepEqual(results[m][0].result.core.flags,results[m][1].result.core.flags);for(let i=0;i<3;i++)close(results[m][0].result.actualHeroPosition[i],results[m][1].result.actualHeroPosition[i]);}
// Explicit upper bypass remains available ahead of stair, pause, restart, recover and stock input cleanup.
const b=fixture();assert((await b.e.start(ctx('M14'),opts)).active);assert(b.e.chooseRoute('lower-stairs'));advance(b.e,.1,60);advance(b.e,.5,60,{move:1,run:true});const p=b.hero.pos.clone();b.e.pause(true);advance(b.e,1,60,{move:1,action:true});assert(p.distanceTo(b.hero.pos)<1e-8);b.e.pause(false);assert(b.e.recover());assert.equal(b.e.lower,null);assert.equal(b.e.core.routeChoice,'upper');assert(b.e.restart());assert.equal(b.e.core.state,'route-select');b.e.stop();
// Forced attach failure after exclusive claim: both group and actor restored, lease released.
const fallback=fixture(),origAdd=fallback.scene.add.bind(fallback.scene);
fallback.scene.add=(o)=>{origAdd(o);throw Error('forced setup failure after attach');};
const failed=await fallback.e.start(ctx('M05'),opts);assert(!failed.active);assert.equal(fallback.scene.children.length,0);assert.equal(fallback.counts().releases,1);assert(fallback.hero.pos.distanceTo(fallback.original.pos)<1e-9);
// Hash/corrupt and timeout fallback before host lease; no live scene changes.
const corrupt=fixture();const bad=await corrupt.e.start(ctx('M05'),{...opts,fetchAsset:async n=>{const b=await load(n);b[0]^=255;return b;}});assert(!bad.active&&/hash/.test(bad.reason));assert.equal(corrupt.counts().claims,0);assert.equal(corrupt.scene.children.length,0);
const timeout=fixture();let aborted=false;const late=await timeout.e.start(ctx('M05'),{...opts,timeoutMs:20,fetchAsset:(n,signal)=>new Promise(resolve=>signal.addEventListener('abort',()=>{aborted=true;resolve(Buffer.alloc(0));},{once:true}))});assert(!late.active&&aborted);assert.equal(timeout.counts().claims,0);
const refused=fixture();refused.host.claimExclusive=async()=>null;const rejected=await refused.e.start(ctx('M05'),opts);assert(!rejected.active);assert.equal(refused.scene.children.length,0);
const report={status:'pass',threeRevision:T.REVISION,results,defaultOff:'no load/no lease',fallback:{forcedSetup:failed.reason,corrupt:bad.reason,timeout:late.reason,exclusiveLeaseRefused:rejected.reason},pauseRestartRecovery:'pass',scope:'Actual Three.js loaded geometry, injected deterministic input and mocked exclusive engine host; no actual game.js/Android or browser runtime verification.'};
await fs.writeFile(new URL('onfoot-engine-adapter.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('PASS actual M05/M14 additive GLBs, physical floor sampling, 30/60fps choice parity, safe lower stair rescue, cleanup and failover');
