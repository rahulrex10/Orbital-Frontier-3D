import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {decorateM07Interaction} from '../src/prototypes/encounter/effects/m07ResonanceFx.mjs';
const checkout=path.resolve(new URL('../../',import.meta.url).pathname);
const url=p=>pathToFileURL(path.resolve(checkout,p)).href;
const T=await import(url('node_modules/three/build/three.module.js'));
const {GLTFLoader}=await import(url('node_modules/three/examples/jsm/loaders/GLTFLoader.js'));
const {makeFinalEncounterView,mountFinalEncounter,loadFinalEncounterAssets,FinalEncounterInteraction,SOURCE,anchors}=await import(url('game/src/finalEncounterRuntime.js'));
const {attachEncounter,MAPPING}=await import(url('game/src/prototypes/encounter/final/scene_adapter.mjs'));
globalThis.ProgressEvent??=class{};
const assets={};for(const mission of ['M07','M17'])assets[mission]=await loadFinalEncounterAssets(mission,{subtle:webcrypto.subtle,loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(path.resolve(checkout,'web',n))});
const tests=[],eq=assert.deepEqual;
async function check(n,f){await f();tests.push(n);console.log('PASS',n)}
const neutral={rotate:0,moveY:false,confirm:false,assist:false,jump:false,skip:false,pause:false,held:false};
async function make({mission='M07',fx=true,reduced=false,checkpoint}={}){
 const search='?'+MAPPING[mission].flag+'=1'+(fx?'&m07ResonanceFx=1':'');
 const view=makeFinalEncounterView(mission),receipts=SOURCE[mission].required,runId='test';
 const mounted=checkpoint?{active:true,controller:await attachEncounter({mission,search,phase:MAPPING[mission].phase,sourceCompleted:receipts,runId,scene:view.scene,loadScene:async n=>assets[mission][n],anchors,checkpoint})}:await mountFinalEncounter({mission,search,receipts,runId,view,assets:assets[mission]});
 assert(mounted.controller.active);let rm=reduced;
 const d=decorateM07Interaction({THREE:T,mounted,Interaction:FinalEncounterInteraction,search,motionReduced:()=>rm});
 const tick=(c={},dt=1/60)=>d.interaction.tick(dt,{...neutral,...c});
 tick();return {...d,mounted,tick,rm:x=>{rm=x},close:()=>{d.dispose();mounted.controller.detach();view.dispose()},state:()=>mounted.controller.status().snapshot};
}
await check('disabled and M17 ignored, actual original GLBs digest/anchor checked',async()=>{for(const opts of [{fx:false},{mission:'M17'}]){const a=await make(opts);assert.equal(a.effect,null);a.close()}});
await check('bad confirm, rotate, assist alone: no effect; accepted lock exact anchor and no source reward',async()=>{const a=await make();a.tick({confirm:true});assert.equal(a.effect.active.size,0);a.tick({rotate:1});a.tick({assist:true});assert.equal(a.effect.active.size,0);a.tick({confirm:true});assert.equal(a.effect.active.size,1);const e=[...a.effect.active.values()][0];eq(e.group.position.toArray(),[0,4.820000171661377,-7.25]);assert.equal(a.state().puzzle.locked[0],true);assert.equal(a.mounted.controller.status().currencyDelta,0);assert.equal(a.mounted.controller.status().rewardAuthority,'stock-only');a.close()});
await check('stock state parity and 30/60 effect timing',async()=>{async function run(f,fx){const a=await make({fx});a.tick({assist:true,confirm:true},1/f);for(let i=0;i<f/2-1;i++)a.tick({},1/f);const s=a.state(),v=a.effect?.snapshot();a.close();return {s,v}}const a=await run(30,true),b=await run(60,true);eq(a.v,b.v);eq(a.s,(await run(30,false)).s)});
await check('retry and restored checkpoint do not replay accepted ring; next ring gets unique ID',async()=>{const a=await make();a.tick({assist:true,confirm:true});const ck=a.mounted.controller.checkpoint();a.interaction.retry();assert.equal(a.effect.active.size,0);a.tick();a.tick({confirm:true});assert.equal(a.effect.active.size,0);a.close();const b=await make({checkpoint:ck});assert.equal(b.effect.active.size,0);b.tick({assist:true,confirm:true});assert.equal(b.effect.active.size,1);assert([...b.effect.active.keys()][0].endsWith('middle'));b.close()});
await check('pause freezes, live reduced-motion hides dust and rings, skip disposes without state mutation',async()=>{const a=await make();a.tick({assist:true,confirm:true});a.interaction.pause();let s=a.effect.snapshot();a.tick({},.05);eq(a.effect.snapshot(),s);a.rm(true);a.interaction.resume();a.tick();assert.equal([...a.effect.active.values()][0].dust.visible,false);a.tick({skip:true});assert.equal(a.effect.active.size,0);const r=a.tick();assert(r.settle);assert(a.effect.disposed);assert.equal(a.state().stage,'align');a.close()});
await check('failure listener does not suppress source confirmation, all effect-owned resources disposed',async()=>{const a=await make();a.tick({assist:true,confirm:true});const e=[...a.effect.active.values()][0];let n=0;for(const r of e.resources)r.addEventListener('dispose',()=>{n++;if(n===1)throw Error('listener')});a.dispose();assert.equal(n,6);a.tick({assist:true,confirm:true});assert.equal(a.state().puzzle.locked[1],true);a.close()});
await check('two effect concurrency cap, all three actual lock states and normal exit unchanged',async()=>{const a=await make();for(let i=0;i<3;i++)a.tick({assist:true,confirm:true});assert.equal(a.effect.active.size,2);assert.equal(a.state().stage,'gate-open');a.tick({confirm:true});assert.equal(a.state().stage,'complete');assert.equal(a.mounted.controller.status().currencyDelta,0);a.close()});
