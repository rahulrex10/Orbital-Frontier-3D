import './nodeImageShim.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MoonRuntime,loadMoonAssets,moonGate} from '../src/moonSurveyRuntime.js';
import {MISSIONS} from '../src/story.js';
const phase=MISSIONS[8].phases[1],receipt=['M09/P0/wave:observatory approach'],search='?m09SurveyFlyby=1';
const asset=async(name)=>{const b=await readFile(new URL('../../web/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const loader=new GLTFLoader(),parseGLB=b=>loader.parseAsync(b,'');
const assets=()=>loadMoonAssets({fetchAsset:asset,parseGLB,timeoutMs:20000});
test('genuine P0 receipt, exact P1 source mode, explicit flag off on preset',()=>{
 assert.ok(moonGate(search,8,1,phase,receipt,5,false));assert.equal(moonGate('',8,1,phase,receipt,5,false),null);
 for(const vals of [[search,8,1,phase,[],5,false],[search,8,2,phase,receipt,5,false],[search,8,1,{...phase,mode:'race'},receipt,5,false],[search,8,1,phase,receipt,5,true],['?shatteredOrbitPreview=1',8,1,phase,receipt,5,false]])assert.equal(moonGate(...vals),null);
});
test('actual GLBs and real native both manual routes exact 30/60/120, pause/retry, single original neutral handoff',async()=>{
 const a=await assets();assert(a);
 for(const choice of ['inner','outer']){
  let baseline;
  for(const fps of [30,60,120]){
   const r=new MoonRuntime({THREE:T,assets:{...a,dispose(){}},token:7,opts:phase});
   assert.equal(r.step(1/fps,{choice},8),null);assert.equal(r.snapshot.status,'choose');
   r.step(1/fps,{choice},7);assert(r.view);r.pause();const p=r.snapshot;r.step(1,{x:1},7);assert.deepEqual(r.snapshot,p);r.resume();
   for(let i=0;i<fps*30&&r.snapshot.status==='fly';i++){const t=i/fps;r.step(1/fps,{x:choice==='outer'&&t<2.2?.255:choice==='inner'&&t>=8&&t<9?.1:0},7);}
   const s=r.snapshot;assert.equal(s.status,'arrival');assert.equal(s.scans,3);assert.equal(s.contacts,0);if(!baseline)baseline=s;else assert.deepEqual(s,baseline);
   let draw=0;r.view.draw({render(scene,camera){draw++;assert(scene.children.length>1);assert(camera.position.toArray().every(Number.isFinite))}},.5,true);assert.equal(draw,1);
   assert.equal(r.step(1/fps,{},7),null);const ticket=r.step(1/fps,{confirm:true},7);assert.deepEqual(ticket,{opts:phase,token:7,currencyDelta:0,sourceComplete:false});assert.equal(r.step(1/fps,{skip:true},7),null);r.close();
  }
  assert.equal(baseline.chain,choice==='inner'?2:0);
 }
 a.dispose();
});
test('missed outer ring retry and skip, original options unchanged',async()=>{
 const a=await assets(),r=new MoonRuntime({THREE:T,assets:a,token:5,opts:phase});
 r.step(.01,{choice:'outer'},5);for(let i=0;i<2000&&r.snapshot.status==='fly';i++)r.step(1/60,{},5);
 assert.equal(r.snapshot.status,'retry');r.step(.01,{confirm:true},5);assert.equal(r.snapshot.status,'choose');assert.equal(r.view,null);
 const result=r.step(.01,{skip:true},5);assert.equal(result.sourceComplete,false);assert.deepEqual(result.opts,phase);assert.equal(r.step(.01,{skip:true},5),null);r.close();
});
test('bad hash rejects before parse and late real parse after cancellation disposes',async()=>{
 let calls=0;assert.equal(await loadMoonAssets({fetchAsset:async()=>new ArrayBuffer(4),parseGLB(){calls++}}),null);assert.equal(calls,0);
 const ac=new AbortController();let ready,release,disposed=0;
 const waiting=new Promise(r=>{ready=r}),hold=new Promise(r=>{release=r});
 const p=loadMoonAssets({fetchAsset:asset,signal:ac.signal,timeoutMs:20000,parseGLB:async b=>{const d=await parseGLB(b);d.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++));ready();await hold;return d;}});
 await waiting;ac.abort();assert.equal(await p,null);release();await new Promise(r=>setTimeout(r,0));assert(disposed>0);
});
test('actual source owner early return, original source authority, fallback and optional time excluded',async()=>{
 const s=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(s,/if\(moonTrial\)return;/);
 assert.match(s,/moonGate\(previewSearch,missionIdx,run.phaseIdx,ph,m09SourceReceipts,runToken,run.finished\)/);
 assert.match(s,/if\(moonTrial\)\{input.groundOrbit=false;tickMoonTrial\(dt\);input.postUpdate\(\);return;\}/);
 assert.match(s,/clearMoonTrial\(\);launchCourse\(false,handoff.opts,false,true\)/);
 assert.match(s,/\|\|!!moonTrial\|\|!!\(flightInputGuard/);
 assert.match(s,/if\(enabledRuntimeFlag\('m09Observatory',previewSearch\)\|\|moonEnabled\(previewSearch\)\)m09SourceReceipts=recordM09SourcePhase/);
});
