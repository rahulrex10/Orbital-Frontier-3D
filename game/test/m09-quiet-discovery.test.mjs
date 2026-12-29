import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import { MISSIONS } from '../src/story.js';
import { Input } from '../src/input.js';
import { PROTOTYPES, PREVIEW_FLAGS, enabledRuntimeFlag, resolvePreviewSearch } from '../src/prototypeRegistry.js';
import { groundBox, needsM02Recovery } from '../src/m02Canyon.js';
import {
  M09_QUIET_FLAG,
  M09_QUIET_SOURCE_PHASE,
  M09_QUIET_EVIDENCE,
  M09_QUIET_ANCHORS,
  m09QuietGate,
  m09QuietInput,
  M09QuietFlow,
  M09QuietHandoff,
  ringDirectionHint,
  makeM09QuietView,
  mountM09QuietDiscovery,
} from '../src/m09QuietDiscovery.js';

class NodeLoader extends GLTFLoader {
  constructor() {
    super();
    this.register(() => ({
      name: 'NODE_TEXTURE_DECODE_STUB',
      loadTexture() { return Promise.resolve(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); },
    }));
  }
}

const fetchLocal = name => fs.readFile(new URL('../../web/' + name, import.meta.url));
const m09p0 = MISSIONS[8].phases[0];
const m09p1 = MISSIONS[8].phases[1];
const m09p2 = MISSIONS[8].phases[2];

function stepWalkTo(rt, targetXZ, fps, opts = {}) {
  const dt = 1 / fps;
  const maxSteps = fps * 25;
  const stairs = new Set();
  for (let i = 0; i < maxSteps; i++) {
    const snap = rt.snapshot();
    const dx = targetXZ[0] - snap.position[0];
    const dz = targetXZ[2] - snap.position[2];
    const dist = Math.hypot(dx, dz);
    if (dist < (opts.tol ?? 0.25)) return { steps: i, stairs, arrived: true };
    // Convert desired world delta (dx, dz) into camera-relative moveX/moveY with yaw = PI (right=+X, forward=-Z)
    const inv = 1 / Math.max(dist, 1e-9);
    const moveX = dx * inv;
    const moveY = -dz * inv;
    const ticket = rt.step(dt, { moveX, moveY, lookDX: 0, lookDY: 0, action: false, cycle: false, skip: false }, opts.token ?? rt.gate.token);
    const after = rt.snapshot();
    const floor = groundBox(rt.bundle.geometry, after.position[0], after.position[2], after.position[1]);
    if (floor && /^COL_M09_Stair_[0-7]$/.test(floor.name)) stairs.add(floor.name);
    assert.equal(needsM02Recovery(rt.bundle.geometry, new T.Vector3(...after.position)), false, 'fell off walkable geometry at ' + after.position.join(','));
    if (ticket) return { steps: i, stairs, arrived: true, ticket };
  }
  return { steps: maxSteps, stairs, arrived: false };
}

function clearNeutral(rt, dt = 1 / 60) {
  rt.step(dt, { moveX: 0, moveY: 0, action: false, cycle: false, skip: false });
}

function alignRingManually(rt, idx, fps) {
  const dt = 1 / fps;
  let safety = 0;
  while (rt.snapshot().activeRing !== idx && safety++ < 6) {
    rt.step(dt, { cycle: true });
    rt.step(dt, {});
  }
  assert.equal(rt.snapshot().activeRing, idx);
  for (let tries = 0; tries < 8; tries++) {
    const s = rt.snapshot();
    if (s.ringLocked[idx]) break;
    const hint = ringDirectionHint(idx, s.ringValues[idx]);
    if (hint.direction === 'aligned') {
      rt.step(dt, { action: true });
      rt.step(dt, {});
      break;
    }
    const turn = hint.direction === 'right' ? 1 : -1;
    rt.step(dt, { moveX: turn });
    rt.step(dt, {});
  }
  assert.equal(rt.snapshot().ringLocked[idx], true, `ring ${idx} should lock after manual turns`);
}

test('gate is strictly explicit ?m09QuietDiscovery=1 at M09.C01, never preset or default', () => {
  assert.equal(PROTOTYPES.m09QuietDiscovery.preset, false);
  assert.equal(PROTOTYPES.m09QuietDiscovery.phase, M09_QUIET_SOURCE_PHASE);
  assert.equal(PREVIEW_FLAGS.includes(M09_QUIET_FLAG), false);
  assert.equal(enabledRuntimeFlag(M09_QUIET_FLAG, ''), false);
  assert.equal(enabledRuntimeFlag(M09_QUIET_FLAG, resolvePreviewSearch('?shatteredOrbitPreview=1')), false);
  assert.equal(enabledRuntimeFlag(M09_QUIET_FLAG, '?m09QuietDiscovery=1'), true);
  assert.equal(m09QuietGate('', 8, 0, m09p0, 1), null);
  assert.equal(m09QuietGate('?m09QuietDiscovery=0', 8, 0, m09p0, 1), null);
  assert.equal(m09QuietGate('?m09QuietDiscovery=1', 7, 0, m09p0, 1), null);
  assert.equal(m09QuietGate('?m09QuietDiscovery=1', 8, 1, m09p1, 1), null);
  assert.equal(m09QuietGate('?m09QuietDiscovery=1', 8, 2, m09p2, 1), null);
  assert.equal(m09QuietGate('?m09QuietDiscovery=1', 8, 0, m09p0, 1, true), null);
  const g = m09QuietGate('?m09QuietDiscovery=1', 8, 0, m09p0, 7);
  assert.ok(g);
  assert.equal(g.noncombat, true);
  assert.equal(g.noSaveMutation, true);
  assert.equal(g.sourcePhase, 'M09.C01');
});

test('pure state enforces real interaction sequence: no timer-only completion, no premature star-map or departure', () => {
  const f = new M09QuietFlow('pure-test');
  // Waiting 600s without interaction does nothing
  for (let i = 0; i < 600; i++) f.tick(0.1, new T.Vector3(...M09_QUIET_ANCHORS.spawn), true);
  assert.equal(f.stage, 'explore');
  assert.equal(f.completed, false);
  assert.equal(f.tryDepart(new T.Vector3(...M09_QUIET_ANCHORS.departure), true), null);

  // Attempting star map before evidence is denied with hint
  assert.equal(f.inspect(new T.Vector3(...M09_QUIET_ANCHORS.starMapStand), true), false);
  assert.equal(f.stage, 'explore');

  // Inspecting ungrounded fails
  assert.equal(f.inspect(new T.Vector3(...M09_QUIET_EVIDENCE[0].stand), false), false);

  // Collect all 3 evidence readings
  for (const ev of M09_QUIET_EVIDENCE) {
    assert.equal(f.inspect(new T.Vector3(...ev.stand), true), true);
    assert.equal(f.inspect(new T.Vector3(...ev.stand), true), false); // once-only
  }
  assert.equal(f.allEvidenceFound(), true);

  // Now star map engages; locking misaligned fails cleanly and increments counter with directional hint
  assert.equal(f.inspect(new T.Vector3(...M09_QUIET_ANCHORS.starMapStand), true), true);
  assert.equal(f.stage, 'starmap');
  assert.equal(f.lockActiveRing(), false);
  assert.equal(f.misalignedAttempts, 1);

  // Manually rotate and lock all 3 rings
  for (let r = 0; r < 3; r++) {
    while (f.ringValues[f.activeRing] !== 0) f.rotateActiveRing(1);
    assert.equal(f.lockActiveRing(), true);
  }
  assert.equal(f.stage, 'contact');
  assert.equal(f.allRingsLocked(), true);

  // Departure blocked until Astronomer contact
  assert.equal(f.tryDepart(new T.Vector3(...M09_QUIET_ANCHORS.departure), true), null);
  assert.equal(f.meetAstronomer('keep_roads_open'), true);
  assert.equal(f.returnChoice, 'keep_roads_open');
  assert.equal(f.stage, 'depart');

  // Final departure succeeds once
  const ticket = f.tryDepart(new T.Vector3(...M09_QUIET_ANCHORS.departure), true);
  assert.ok(ticket?.completed);
  assert.equal(ticket.noncombat, true);
  assert.equal(ticket.evidenceCount, 3);
  assert.equal(ticket.ringsLocked, 3);
  assert.equal(f.tryDepart(new T.Vector3(...M09_QUIET_ANCHORS.departure), true), null);

  // Handoff is strictly one-shot and rejects fake completion claims
  const ho = new M09QuietHandoff(12, m09p0);
  const bad = ho.claim(12, { completed: true, evidenceCount: 1, ringsLocked: 3, astronomerMet: true, noncombat: true });
  assert.equal(bad.completed, false);
  assert.equal(bad.resumeStockWave, true);
  assert.equal(ho.claim(12, ticket), null); // cannot reuse
});

test('30 FPS and 60 FPS full physical walk on real GLBs: pad -> 3 evidence -> 8 stairs -> star map -> Astronomer -> departure', async () => {
  for (const fps of [30, 60]) {
    const gate = m09QuietGate('?m09QuietDiscovery=1', 8, 0, m09p0, 100 + fps);
    const view = makeM09QuietView();
    const mounted = await mountM09QuietDiscovery({ gate, view, loader: new NodeLoader(), fetchAsset: fetchLocal, timeoutMs: 8000 });
    assert.equal(mounted.active, true, 'mount should succeed: ' + mounted.reason);
    const rt = mounted.runtime;
    assert.equal(rt.snapshot().astronomerPresent, true);
    assert.equal(rt.snapshot().verrinRigPresent, true);
    assert.equal(rt.snapshot().kestrelPresent, true);

    clearNeutral(rt, 1 / fps);
    const seenStairs = new Set();

    // Walk to each evidence station and interact with fresh press
    for (const ev of M09_QUIET_EVIDENCE) {
      const w = stepWalkTo(rt, ev.stand, fps);
      assert.equal(w.arrived, true, `walked to ${ev.id} at ${fps}fps`);
      for (const s of w.stairs) seenStairs.add(s);
      rt.step(1 / fps, { action: true });
      rt.step(1 / fps, {});
      assert.equal(rt.snapshot().evidence.includes(ev.id), true, `inspected ${ev.id}`);
    }
    assert.equal(seenStairs.size, 8, `all 8 crystal stairs traversed at ${fps}fps`);
    assert.equal(rt.snapshot().evidenceCount, 3);

    // Walk to star map pedestal & engage
    const ws = stepWalkTo(rt, M09_QUIET_ANCHORS.starMapStand, fps);
    assert.equal(ws.arrived, true);
    rt.step(1 / fps, { action: true });
    rt.step(1 / fps, {});
    assert.equal(rt.snapshot().stage, 'starmap');

    // Step back from console with Shift/dash without cancelling route
    rt.step(1 / fps, { skip: true });
    assert.equal(rt.snapshot().stage, 'explore');
    clearNeutral(rt, 1 / fps);
    // Re-engage star map
    rt.step(1 / fps, { action: true });
    rt.step(1 / fps, {});
    assert.equal(rt.snapshot().stage, 'starmap');

    // Manually align and lock all 3 rings
    for (let i = 0; i < 3; i++) alignRingManually(rt, i, fps);
    assert.equal(rt.snapshot().stage, 'contact');
    assert.equal(rt.snapshot().ringsLocked, 3);

    // Walk to Astronomer stand and speak (test both choices across 30/60 FPS)
    const wa = stepWalkTo(rt, M09_QUIET_ANCHORS.astronomerStand, fps);
    assert.equal(wa.arrived, true);
    if (fps === 30) rt.step(1 / fps, { cycle: true });
    else rt.step(1 / fps, { action: true });
    rt.step(1 / fps, {});
    assert.equal(rt.snapshot().astronomerMet, true);
    assert.equal(rt.snapshot().returnChoice, fps === 30 ? 'keep_roads_open' : 'turn_back');
    assert.equal(rt.snapshot().stage, 'depart');

    // Walk to departure beacon -> verified completion ticket
    const wd = stepWalkTo(rt, M09_QUIET_ANCHORS.departure, fps, { tol: 0.4 });
    assert.equal(wd.arrived, true);
    assert.ok(wd.ticket, `expected completion ticket at ${fps}fps`);
    assert.equal(wd.ticket.completed, true);
    assert.equal(wd.ticket.noncombat, true);
    assert.equal(wd.ticket.evidenceCount, 3);
    assert.equal(wd.ticket.ringsLocked, 3);
    assert.equal(wd.ticket.astronomerMet, true);

    // Ensure full scene & asset cleanup
    mounted.detach();
    assert.equal(view.scene.children.length, 0);
  }
});

test('pause/resume, retry/recover, explicit skip, reduced motion and failure recovery work cleanly', async () => {
  const gate = m09QuietGate('?m09QuietDiscovery=1', 8, 0, m09p0, 303);
  const view = makeM09QuietView();
  const mounted = await mountM09QuietDiscovery({ gate, view, loader: new NodeLoader(), fetchAsset: fetchLocal, reducedMotion: true, timeoutMs: 8000 });
  assert.equal(mounted.active, true);
  const rt = mounted.runtime;
  clearNeutral(rt);

  // Move partway onto Terrace 0, then pause and verify zero drift
  stepWalkTo(rt, M09_QUIET_EVIDENCE[0].stand, 60);
  const beforePause = rt.snapshot().position;
  rt.pause();
  for (let i = 0; i < 30; i++) rt.step(1 / 60, { moveY: 1, action: true, skip: true });
  assert.deepEqual(rt.snapshot().position, beforePause);
  assert.equal(rt.snapshot().paused, true);
  rt.resume();
  clearNeutral(rt);

  // Recover returns to safe supported anchor
  const rec = rt.recover();
  assert.ok(groundBox(rt.bundle.geometry, rec[0], rec[2], rec[1]));
  clearNeutral(rt);

  // Explicit skip outside starmap returns completed:false handoff
  const skipped = rt.step(1 / 60, { skip: true });
  assert.ok(skipped);
  assert.equal(skipped.completed, false);
  assert.equal(skipped.reason, 'explicit-skip');

  mounted.detach();
  assert.equal(view.scene.children.length, 0);

  // Corrupt GLB fails closed without throwing
  const badView = makeM09QuietView();
  const bad = await mountM09QuietDiscovery({
    gate,
    view: badView,
    loader: new NodeLoader(),
    timeoutMs: 2000,
    fetchAsset: async n => {
      const b = await fetchLocal(n);
      if (n === 'm09_arrival_visual_v002.glb') {
        const copy = Buffer.from(b);
        copy[40] ^= 0xff;
        return copy;
      }
      return b;
    },
  });
  assert.equal(bad.active, false);
  assert.equal(badView.scene.children.length, 0);

  // Abort/cancel during load cleans up cleanly
  const ac = new AbortController();
  ac.abort();
  const abortedView = makeM09QuietView();
  const ab = await mountM09QuietDiscovery({ gate, view: abortedView, loader: new NodeLoader(), fetchAsset: fetchLocal, signal: ac.signal, timeoutMs: 2000 });
  assert.equal(ab.active, false);
  assert.equal(abortedView.scene.children.length, 0);

  // Input translation sanity
  const mapped = m09QuietInput({ moveX: -1, moveY: 1, pressed: new Set(['confirm', 'lock', 'dash', 'pause']) });
  assert.equal(mapped.action, true);
  assert.equal(mapped.cycle, true);
  assert.equal(mapped.skip, true);
  assert.equal(mapped.pause, true);
});


function resourceTracker(){
  const counts=new Map();
  function observe(root){
    root?.traverse(o=>{
      const add=r=>{if(!r||typeof r.dispose!=='function'||counts.has(r))return;counts.set(r,0);const original=r.dispose;r.dispose=function(...args){counts.set(r,counts.get(r)+1);return original.apply(this,args);}};
      add(o.geometry);add(o.skeleton);
      for(const m of [].concat(o.material||[])){add(m);for(const v of Object.values(m||{}))if(v?.isTexture)add(v);}
    });
  }
  return {counts,observe};
}
test('exact shared GLB ownership: success retires all parsed originals, runtime clones and shared resources once',async()=>{
  const tr=resourceTracker(),loader=new NodeLoader();
  const orig=loader.parseAsync.bind(loader);loader.parseAsync=async(...args)=>{let g=await orig(...args);tr.observe(g.scene);return g;};
  const view=makeM09QuietView();const gate=m09QuietGate('?m09QuietDiscovery=1',8,0,m09p0,404);
  const m=await mountM09QuietDiscovery({gate,view,loader,fetchAsset:fetchLocal});
  assert.equal(m.active,true,m.reason);tr.observe(view.scene);assert.ok(tr.counts.size>200);
  m.detach();m.detach();assert.equal(view.scene.children.length,0);
  assert.deepEqual([...tr.counts].filter(([r,n])=>n!==1).map(([r,n])=>[r.type||r.constructor.name,n]),[]);
});

test('abort during real GLB decode retires resolved siblings and late actual scene exactly once',async()=>{
  const tr=resourceTracker(),loader=new NodeLoader(),ac=new AbortController();
  const gate=m09QuietGate('?m09QuietDiscovery=1',8,0,m09p0,405),view=makeM09QuietView();
  let first=true,release,startedResolve;const started=new Promise(r=>startedResolve=r),wait=new Promise(r=>release=r);
  const orig=loader.parseAsync.bind(loader);let pending=0;
  loader.parseAsync=async(...args)=>{const later=first;first=false;pending++;try{let g=await orig(...args);tr.observe(g.scene);if(later){startedResolve();await wait;}return g;}finally{pending--;}};
  const work=mountM09QuietDiscovery({gate,view,loader,fetchAsset:fetchLocal,signal:ac.signal,timeoutMs:5000});
  await started;ac.abort();const r=await work;assert.equal(r.active,false);release();
  for(let i=0;i<200&&pending;i++)await new Promise(r=>setTimeout(r,5));
  await new Promise(r=>setTimeout(r,20));assert.equal(pending,0);assert.ok(tr.counts.size>200);
  assert.deepEqual([...tr.counts].filter(([r,n])=>n!==1).map(([r,n])=>[r.type||r.constructor.name,n]),[]);
});

test('missing mandatory native Astronomer or Verrin fails closed rather than invisible interaction',async()=>{
  for(const missing of ['AlienAstronomer_base_v001.glb','Verrin_v002_PosePreview.glb']){
    const view=makeM09QuietView();
    const result=await mountM09QuietDiscovery({gate:m09QuietGate('?m09QuietDiscovery=1',8,0,m09p0,406),view,loader:new NodeLoader(),fetchAsset:async n=>{if(n===missing)throw Error('not found');return fetchLocal(n)}});
    assert.equal(result.active,false);assert.equal(view.scene.children.length,0);
  }
});

function nativeTouch(){
 const listeners=new Map(),nodes={};
 const node=(dataset={})=>{const capture=new Set(),classes=new Set();const n={dataset,style:{},offsetWidth:100,offsetParent:{},capture,classes,
  addEventListener(k,f){const m=listeners.get(n)||new Map();listeners.set(n,m);const a=m.get(k)||[];m.set(k,a);a.push(f);},
  setPointerCapture(id){capture.add(id)},hasPointerCapture(id){return capture.has(id)},releasePointerCapture(id){capture.delete(id)},removeAttribute(k){if(k==='style')n.style={}},getBoundingClientRect(){return {bottom:12}},
  classList:{add(...a){a.forEach(x=>classes.add(x))},remove(...a){a.forEach(x=>classes.delete(x))},toggle(k,b){b?classes.add(k):classes.delete(k)}}};return n;};
 const dispatch=(n,type,props={})=>{const e={pointerId:1,pointerType:'touch',clientX:100,clientY:100,timeStamp:100,preventDefault(){},...props};for(const f of listeners.get(n)?.get(type)||[])f(e)};
 const win=node(),doc=node(),canvas=node(),field=node();
 for(const id of ['stickBase','stickKnob','bottomLeft','padHints'])nodes[id]=node();nodes.moveZone=field;
 const buttons=Object.fromEntries(['melee','jump','lock','dash','fire','aim','heavy','swap'].map(btn=>[btn,node({btn})]));
 win.ontouchstart=true;doc.body={dataset:{}};doc.getElementById=id=>nodes[id];doc.querySelectorAll=()=>Object.values(buttons);
 const descriptors={};for(const [key,value] of Object.entries({window:win,document:doc,navigator:{getGamepads:()=>[]},innerHeight:740})){descriptors[key]=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});}
 const input=new Input(canvas);
 const restore=()=>{for(const [key,desc] of Object.entries(descriptors)){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];}};
 return {input,field,buttons,dispatch,restore};
}

test('actual native pointer/touch handlers operate the star-map left/right steps, lock, back and contact choice',async()=>{
 const view=makeM09QuietView();const m=await mountM09QuietDiscovery({gate:m09QuietGate('?m09QuietDiscovery=1',8,0,m09p0,407),view,loader:new NodeLoader(),fetchAsset:fetchLocal});
 assert.equal(m.active,true);const rt=m.runtime;clearNeutral(rt);
 for(const ev of M09_QUIET_EVIDENCE){assert(stepWalkTo(rt,ev.stand,60).arrived);rt.step(1/60,{action:true});rt.step(1/60,{});}
 assert(stepWalkTo(rt,M09_QUIET_ANCHORS.starMapStand,60).arrived);
 const q=nativeTouch();const {input,field,buttons,dispatch,restore}=q;const step=()=>{input.poll(1/60);const result=rt.step(1/60,m09QuietInput(input));input.postUpdate();return result;};
 const press=btn=>{dispatch(buttons[btn],'pointerdown',{pointerId:2});step();dispatch(buttons[btn],'pointerup',{pointerId:2});step();};
 const turn=dir=>{dispatch(field,'pointerdown',{pointerId:1});dispatch(field,'pointermove',{pointerId:1,clientX:100+dir*41.5,timeStamp:116});step();dispatch(field,'pointerup',{pointerId:1});step();};
 try{
  press('melee');assert.equal(rt.snapshot().stage,'starmap');
  press('dash');assert.equal(rt.snapshot().stage,'explore');press('jump');assert.equal(rt.snapshot().stage,'starmap');
  for(let r=0;r<3;r++){assert.equal(rt.snapshot().activeRing,r);let n=0;while(rt.snapshot().ringValues[r]!==0&&n++<6){const hint=ringDirectionHint(r,rt.snapshot().ringValues[r]);turn(hint.direction==='right'?1:-1);}press('melee');assert.equal(rt.snapshot().ringLocked[r],true);}
  assert.equal(rt.snapshot().stage,'contact');assert.equal(rt.snapshot().ringsLocked,3);
  assert(stepWalkTo(rt,M09_QUIET_ANCHORS.astronomerStand,60).arrived);
  press('lock');assert.equal(rt.snapshot().returnChoice,'keep_roads_open');assert.equal(rt.snapshot().stage,'depart');
  const w=stepWalkTo(rt,M09_QUIET_ANCHORS.departure,60);assert(w.ticket?.departureReached);assert.equal(w.ticket.returnChoice,'keep_roads_open');
 }finally{restore();m.detach();}
});
