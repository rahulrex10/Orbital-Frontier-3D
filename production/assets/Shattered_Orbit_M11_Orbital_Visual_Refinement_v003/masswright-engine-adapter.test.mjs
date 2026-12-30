import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {MasswrightEngineAdapter,selectMasswrightEpisode,M11_SOURCE} from './masswright-engine-adapter.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const load=n=>fs.readFile(new URL('assets/'+n,import.meta.url));
let textureStubs=0;
function loader(){const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){textureStubs++;return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));return l;}
const opts=()=>({fetchAsset:load,loader:loader(),timeoutMs:15000});
const ctx={search:'?masswrightRoute=1',missionIdx:10,phaseIdx:1,phaseType:'boss'};
function fixture(options={}){
 const scene=new T.Scene(),hero={pos:new T.Vector3(7,3,9),vel:new T.Vector3(.2,.4,.6),yaw:.23,grounded:false},cam=new T.PerspectiveCamera(60,1,.1,100);cam.position.set(4,5,6);cam.lookAt(0,0,0);
 const inp={keys:new Set(['KeyW']),pressed:new Set(['fire']),fireIds:new Set([1]),moveX:.2,moveY:1,fireHeld:true,clearHeld(){this.fireHeld=false;}};
 let claims=0,releases=0,legacyRewards=0;const host={claimExclusive(req){claims++;assert(req.noLegacyRewards&&req.hideLegacyActorVisual);assert.equal(req.sourcePhase,'M11.P01');return {release(){releases++;}};}};
 const original={p:hero.pos.clone(),v:hero.vel.clone(),c:cam.position.clone(),q:cam.quaternion.clone(),yaw:hero.yaw};const e=new MasswrightEngineAdapter({scene,hero,camera:cam,input:inp,host,...options});
 return {scene,hero,cam,inp,host,original,e,counts:()=>({claims,releases,legacyRewards})};
}
assert(!selectMasswrightEpisode('',10,1,'boss'));assert(!selectMasswrightEpisode('?masswrightRoute=1',10,0,'crossing'));assert(!selectMasswrightEpisode('?masswrightRoute=1',11,1,'boss'));assert(selectMasswrightEpisode('?masswrightRoute=1',10,1,'boss'));
const blank=fixture();let fetched=0;assert(!(await blank.e.start({...ctx,search:''},{...opts(),fetchAsset:async n=>{fetched++;return load(n);}})).active);assert.equal(fetched,0);assert.equal(blank.counts().claims,0);
function tick(e,sec,fps,i={}){for(let k=0;k<Math.round(sec*fps);k++){const a=e.tick(1/fps,i);assert(a?.active,JSON.stringify(a));}return e.snapshot();}
const runs=[];
for(const fps of [30,60]){
 const f=fixture();const start=await f.e.start(ctx,opts());assert(start.active,JSON.stringify(start));assert.equal(f.scene.children.length,1);assert.equal(f.inp.keys.size,0);assert.equal(f.inp.pressed.size,0);assert.equal(f.inp.fireHeld,false);
 assert(!f.e.select(3));const stops=[];
 for(let i=1;i<4;i++){
  tick(f.e,.1,fps);assert(f.e.select(i));assert(f.e.hop());tick(f.e,3,fps);const staged=f.e.snapshot();assert.equal(staged.core.current,i,JSON.stringify(staged));assert(staged.grounded);assert.equal(staged.core.checkpoint,i);assert(Math.abs(staged.actualHero[1])<.025);stops.push(staged);
  if(i<3)assert(!f.e.hop());assert(f.e.interact());assert(!f.e.interact());
 }
 const final=f.e.snapshot();assert(final.core.completed);assert.equal(final.core.score,450);assert.equal(final.core.rewards.length,3);assert(final.animations.verrinStarted.includes('LandContact'));assert(final.animations.masswrightStarted.filter(x=>x==='FieldGesture').length===2);
 assert.equal(new Set(final.contactNodes).size,4);assert(f.e.skipResolution());assert(f.e.skipResolution());assert.equal(f.e.snapshot().core.score,450);
 f.e.stop();assert.equal(f.scene.children.length,0);assert(f.hero.pos.distanceTo(f.original.p)<1e-8);assert(f.hero.vel.distanceTo(f.original.v)<1e-8);assert(f.cam.position.distanceTo(f.original.c)<1e-8);assert.equal(f.counts().releases,1);assert.equal(f.counts().legacyRewards,0);
 runs.push({fps,stats:start.stats,stops,final,lease:f.counts()});
}
for(let i=0;i<3;i++){const a=runs[0].stops[i],b=runs[1].stops[i];for(let k=0;k<3;k++)assert(Math.abs(a.actualHero[k]-b.actualHero[k])<1e-8);assert(Math.abs(a.core.elapsed-b.core.elapsed)<1e-8);}
const f=fixture({assist:false});const loaded=await f.e.start(ctx,opts());assert(loaded.active,JSON.stringify(loaded));tick(f.e,.05,60);assert(f.e.hop());tick(f.e,.4,60,{x:1});
 f.e.pause(true);const pre=f.e.snapshot();tick(f.e,1,60,{x:1,hop:true,jet:true});assert.deepEqual(f.e.snapshot().actualHero,pre.actualHero);assert.equal(f.e.snapshot().core.elapsed,pre.core.elapsed);f.e.pause(false);tick(f.e,.1,60,{x:1});assert.equal(f.e.sim.input.x,0);tick(f.e,.05,60,{});tick(f.e,3,60,{x:1});tick(f.e,1,60,{});assert.equal(f.e.sim.current,0);assert.equal(f.e.sim.recoveries,1);assert.equal(f.e.sim.state,'grounded');assert(f.e.snapshot().grounded);
 assert(f.e.hop());tick(f.e,.55,60,{x:.8});assert(f.e.jet());assert(!f.e.jet());tick(f.e,3,60);assert.equal(f.e.sim.current,1);assert(f.e.interact());assert.equal(f.e.sim.score,100);
 const recovery=f.e.snapshot();assert(f.e.restart());assert.equal(f.e.sim.score,0);assert.equal(f.e.sim.current,0);f.e.stop();
// Actual stock-shaped edge conversion (source loop must be suspended by lease).
const key=fixture();assert((await key.e.start(ctx,opts())).active);key.e.tick(1/60);key.inp.pressed.add('jump');key.inp.pressed.add('fire');key.e.tick(1/60);assert.equal(key.e.sim.state,'airborne');assert.equal(key.inp.pressed.size,0);key.e.pause(true);key.e.pause(false);assert.equal(key.inp.moveY,0);key.e.stop();
// Atomic attach exception after scene.add: actor restored, group and lease removed.
const forced=fixture(),add=forced.scene.add.bind(forced.scene);forced.scene.add=o=>{add(o);throw Error('forced post-attach error');};const bad=await forced.e.start(ctx,opts());assert(!bad.active);assert.equal(forced.scene.children.length,0);assert.equal(forced.counts().releases,1);assert(forced.hero.pos.distanceTo(forced.original.p)<1e-8);
const wrong=fixture();const corrupt=await wrong.e.start(ctx,{...opts(),fetchAsset:async n=>{const b=await load(n);b[0]^=255;return b;}});assert(!corrupt.active&&/hash/.test(corrupt.reason));assert.equal(wrong.counts().claims,0);
const timeout=fixture();let aborted=false;const late=await timeout.e.start(ctx,{...opts(),timeoutMs:25,fetchAsset:(n,signal)=>new Promise(resolve=>signal.addEventListener('abort',()=>{aborted=true;resolve(Buffer.alloc(0));},{once:true}))});assert(!late.active&&aborted);assert.equal(timeout.counts().claims,0);
const refuse=fixture();refuse.host.claimExclusive=()=>null;const rejected=await refuse.e.start(ctx,opts());assert(!rejected.active);assert.equal(refuse.scene.children.length,0);
const canceled=fixture();let release;const pending=canceled.e.start(ctx,{...opts(),fetchAsset:n=>release?load(n):new Promise(resolve=>{release=()=>resolve(load(n));})});await new Promise(r=>setTimeout(r,2));canceled.e.stop();release();const cancel=await pending;assert(!cancel.active);assert.equal(canceled.counts().claims,0);assert.equal(canceled.scene.children.length,0);
const report={status:'pass',threeRevision:T.REVISION,source:M11_SOURCE,nodeTextureDecodeStubs:textureStubs,runs,recovery,pause:'pass',stockShapedInput:'pass',fallback:{forcedSetup:bad.reason,hash:corrupt.reason,timeout:late.reason,refused:rejected.reason,lateCanceled:cancel.reason},scope:'Actual GLTFLoader scene hierarchy, landing/collision samples and animation bindings; Node texture decoding explicitly stubbed, host lease mocked, no production gameplay/stock movement or Android verification.'};
await fs.writeFile(new URL('masswright-engine-adapter.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log('PASS M11 actual route/rig binding, 30/60fps, failed hop and jet correction, nonviolent resonance, cleanup and opt-in fallback');
