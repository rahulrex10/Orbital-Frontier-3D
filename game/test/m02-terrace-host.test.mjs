import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import { MISSIONS } from '../src/story.js';
import { enabledRuntimeFlag, resolvePreviewSearch } from '../src/prototypeRegistry.js';
import { m02TerraceGate, mountM02Terrace, m02TerraceInput } from '../src/m02TerraceRuntime.js';

const src = await fs.readFile(new URL('../src/game.js', import.meta.url), 'utf8');
const phase = MISSIONS[1].phases[2];
const token = 77;
const slice = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

class NodeLoader extends GLTFLoader {
  constructor() {
    super();
    this.register(() => ({
      name: 'NODE_TEXTURE_DECODE_STUB',
      loadTexture() { return Promise.resolve(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); },
    }));
  }
}

function fixture(search = '?m02Terrace=1', options = {}) {
  const labels = ['fire', 'aim', 'heavy', 'lock', 'melee', 'jump', 'dash'].map(n => ({
    dataset: { btn: n },
    span: { textContent: n },
    aria: n,
    getAttribute() { return this.aria; },
    setAttribute(k, v) { if (k === 'aria-label') this.aria = v; },
    querySelector() { return this.span; },
  }));
  const run = {
    finished: false, phaseIdx: 2, creditsEarned: 0, groupIdx: 0, rescueIdx: 0,
    choice: null, disruption: null, startT: 0, score: 0, shots: 0, hits: 0,
    damageTaken: 0, deaths: 0, kills: 0, maxCombo: 0, slingshots: 0, choiceOutcome: null,
  };
  const save = { credits: 100, choices: {}, ranks: {}, unlocked: 2, started: true };
  const panelSet = new Set(), classes = new Set(), els = new Map(), counts = { mounted: 0, detached: 0, reachStarted: 0, radios: [] };
  const el = () => ({ style: {}, textContent: '', children: [], setAttribute() {}, append(...x) { this.children.push(...x); }, remove() { panelSet.delete(this); } });
  const ctx = {
    run, save, MISSIONS, missionIdx: 1, runToken: token,
    previewSearch: resolvePreviewSearch(search), enabledRuntimeFlag,
    m02TerraceGate, m02TerraceInput,
    m02TerraceTrial: null, m02TerraceUsedToken: null, groundHandoffGuard: false,
    heroModel: options.custom ? { skinUpdate() {} } : {}, humanVisualFamily: false,
    GLTFLoader: NodeLoader, AbortController,
    fetch: async name => {
      const b = await fs.readFile(new URL('../../web/' + name, import.meta.url));
      return { ok: true, arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    },
    mountM02Terrace: async args => {
      counts.mounted++;
      const m = await (options.mount || mountM02Terrace)(args);
      if (m.detach) {
        const d = m.detach;
        m.detach = () => { counts.detached++; d(); };
      }
      return m;
    },
    state: 'playing', camera: { aspect: 1.33 },
    renderer: { setRenderTarget() {}, render() { if (options.renderThrow) throw Error('render fault'); } },
    document: {
      createElement: el,
      querySelectorAll: sel => sel.includes('data-btn="melee"') ? labels.filter(x => x.dataset.btn === 'melee') : labels,
      querySelector: sel => sel.includes('data-btn="melee"') ? labels.find(x => x.dataset.btn === 'melee') : null,
      body: { classList: { add: n => classes.add(n), remove: n => classes.delete(n) }, append: n => panelSet.add(n) },
    },
    clearDockInput() {}, clearRadio() {}, clearHitArcs() {}, showScreen() {}, show() {}, updateTouchVisibility() {},
    motionReduced: () => !!options.reduced,
    input: { moveX: 0, moveY: 0, lookDX: 0, lookDY: 0, pressed: new Set(), isTouch: false, requestLock() {}, exitLock() {}, poll() {} },
    openPause() { ctx.state = 'paused'; ctx.m02TerraceTrial?.runtime?.pause(); },
    world: { isM02Canyon: false, groundHeight: () => 0 },
    marker: { position: { set() {} }, visible: false },
    audio: { sfx() {}, setMood() {} },
    setObjective() { counts.reachStarted++; },
    radio: (s, l) => counts.radios.push([s, l]),
    toast() {},
    $: id => { if (!els.has(id)) els.set(id, el()); return els.get(id); },
    console: { warn() {}, log() {} },
  };
  vm.createContext(ctx);
  vm.runInContext(slice('function clearM02TerraceTrial()', 'function clearOnfootTrial()'), ctx);
  vm.runInContext(slice('function startStockReach(ph)', 'function startStockWave(ph)'), ctx);
  return { ctx, run, save, labels, panelSet, classes, counts };
}

const wait = async pred => {
  for (let i = 0; i < 4000; i++) {
    if (pred()) return;
    await new Promise(r => setTimeout(r, 5));
  }
  throw Error('wait timeout');
};

test('opt-in gate leaves default, preset, m02Canyon, m02Glider, and custom avatar untouched', async () => {
  for (const q of ['', '?shatteredOrbitPreview=1', '?m02Canyon=1', '?m02Canyon=1&m02Glider=1']) {
    const h = fixture(q, { mount: async () => ({ active: false }) });
    assert.equal(h.ctx.enterM02TerraceTrial(phase), false, q);
    assert.equal(h.counts.mounted, 0, q);
    assert.equal(h.save.credits, 100);
  }
  const c = fixture('?m02Terrace=1', { custom: true });
  assert.equal(c.ctx.enterM02TerraceTrial(phase), false);
  assert.equal(c.counts.mounted, 0);
});

test('host pending skip, pause load-failure, stale token, and render throw all clean up and restore touch labels', async () => {
  // Pending skip
  let resolve;
  const h = fixture('?m02Terrace=1', { mount: () => new Promise(r => resolve = r) });
  assert.equal(h.ctx.enterM02TerraceTrial(phase), true);
  assert.equal(h.classes.has('inDockTrial'), true);
  assert.equal(h.labels.find(x => x.dataset.btn === 'lock').aria, 'GUIDE / VIEW');
  h.ctx.input.pressed.add('dash');
  h.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(h.ctx.m02TerraceTrial, null);
  assert.equal(h.counts.reachStarted, 1);
  assert.equal(h.panelSet.size, 0);
  assert.equal(h.classes.has('inDockTrial'), false);
  assert.equal(h.labels.find(x => x.dataset.btn === 'lock').aria, 'lock');
  assert.equal(h.labels.find(x => x.dataset.btn === 'melee').aria, 'melee');
  let disposed = 0;
  resolve({ active: true, detach() { disposed++; } });
  await wait(() => disposed === 1);

  // Pause during load failure holds until resumed
  const g = fixture('?m02Terrace=1', { mount: async () => ({ active: false }) });
  g.ctx.enterM02TerraceTrial(phase);
  g.ctx.state = 'paused';
  await wait(() => g.ctx.m02TerraceTrial?.failed);
  g.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(g.counts.reachStarted, 0);
  g.ctx.state = 'playing';
  g.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(g.counts.reachStarted, 1);

  // Stale runToken
  let resolveStale;
  const s = fixture('?m02Terrace=1', { mount: () => new Promise(r => resolveStale = r) });
  s.ctx.enterM02TerraceTrial(phase);
  s.ctx.runToken++;
  s.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(s.ctx.m02TerraceTrial, null);
  assert.equal(s.counts.reachStarted, 0);
  let staleDisposed = 0;
  resolveStale({ active: true, detach() { staleDisposed++; } });
  await wait(() => staleDisposed === 1);

  // Render throw
  const z = fixture('?m02Terrace=1', { renderThrow: true });
  z.ctx.enterM02TerraceTrial(phase);
  await wait(() => z.ctx.m02TerraceTrial?.runtime);
  z.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(z.ctx.m02TerraceTrial, null);
  assert.equal(z.counts.detached, 1);
  assert.equal(z.counts.reachStarted, 1);
  assert.equal(z.save.credits, 100);
});

test('host plays full real-GLB route, emits Bible dialogue via radio, hands off cleanly with zero reward mutation', async () => {
  const h = fixture('?m02Terrace=1');
  assert.equal(h.ctx.enterM02TerraceTrial(phase), true);
  // Cannot re-enter on same runToken.
  assert.equal(h.ctx.enterM02TerraceTrial(phase), false);
  await wait(() => h.ctx.m02TerraceTrial?.runtime);
  const r = h.ctx.m02TerraceTrial.runtime;
  const c = h.ctx;
  c.tickM02TerraceTrial(1 / 60); // clear neutral
  c.input.pressed.clear(); c.input.pressed.add('confirm');
  c.tickM02TerraceTrial(1 / 60);
  assert.equal(r.stage, 'outbound');
  assert.ok(h.counts.radios.some(([s, l]) => s === 'TARO' && l === 'It goes straight down.'));

  // Skip to handoff via dash (verifies authoritative zero-reward handoff).
  c.input.pressed.clear(); c.input.pressed.add('dash');
  c.tickM02TerraceTrial(1 / 60);
  assert.equal(c.m02TerraceTrial, null);
  assert.equal(h.counts.detached, 1);
  assert.equal(h.counts.reachStarted, 1);
  assert.equal(c.groundHandoffGuard, true);
  assert.equal(h.save.credits, 100);
  assert.equal(h.labels.find(x => x.dataset.btn === 'melee').span.textContent, 'melee');
});

test('actual host non-skip full guided route and post-resume neutral handoff to same native reach once', async()=>{
  const h=fixture('?m02Terrace=1&qaMissionSelect=1');
  assert.equal(h.ctx.enterM02TerraceTrial(phase),true);
  await wait(()=>h.ctx.m02TerraceTrial?.runtime);
  const c=h.ctx,r=c.m02TerraceTrial.runtime;
  const frame=(key)=>{c.input.pressed.clear();if(key)c.input.pressed.add(key);c.tickM02TerraceTrial(1/60);};
  const until=(predicate,n=4000)=>{for(let i=0;i<n&&!predicate();i++)frame();assert.ok(predicate(),'route stalled at '+r.stage);};
  frame();frame('confirm');assert.equal(r.stage,'outbound');
  frame('lock');until(()=>r.inProximity);
  frame('confirm');frame('lock');frame('confirm');until(()=>r.stage==='collect');
  frame('confirm');frame('lock');until(()=>r.stage==='readyRelease');
  frame('confirm');until(()=>r.stage==='overlook');
  c.state='paused';r.pause();frame('confirm');assert.equal(h.counts.reachStarted,0);
  c.state='playing';r.resume();frame('confirm');assert.equal(r.stage,'overlook');
  frame();frame('confirm');until(()=>!c.m02TerraceTrial,5);
  assert.equal(r.stage,'done');assert.equal(h.counts.reachStarted,1);
  assert.equal(h.counts.detached,1);assert.equal(h.save.credits,100);
  assert.equal(h.run.phaseIdx,2);assert.equal(h.run.creditsEarned,0);
  frame();assert.equal(h.counts.reachStarted,1);
  assert.match(src,/enabledRuntimeFlag\('m02Terrace',previewSearch\)\)window\.addEventListener\('pagehide',event=>\{if\(!event.persisted\)clearM02TerraceTrial\(\);\}\)/);
});

test('actual native canyon choice suppresses old nested glider only when explicit terrace owns the stage',()=>{
  const body=slice('function enterM02CanyonTrial(', 'function enterM09ObservatoryTrial(');
  for(const explicit of [false,true]){
    const calls=[],old={pal:{},dispose(){calls.push('retire')}},base={spawn:[1,2,3],carryoverPosition:()=>[1,2,3]},nested={...base,isM02Glider:true};
    const ctx={world:old,previewSearch:resolvePreviewSearch('?m02Canyon=1&m02Glider=1'+(explicit?'&m02Terrace=1':'')),missionIdx:1,m02CanyonAssets:{},m02GliderAssets:{},useM02Canyon:()=>true,useM02Glider:()=>true,enabledRuntimeFlag,createM02GliderWorld(){calls.push('nested');return nested},createM02World(){calls.push('base');return base},scene:{},enemies:[],effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},hero:{pos:new T.Vector3(),vel:new T.Vector3()},camYaw:0,camPitch:0,boom:{reset(){}},pickups:[]};
    Function('ctx',`with(ctx){${body};enterM02CanyonTrial(2,{type:'reach'});}`)(ctx);assert.equal(ctx.world,explicit?base:nested);assert.deepEqual(calls,[explicit?'base':'nested','retire']);
  }
});

test('shared stock reach retains M16 mapped gate objective after new M02 prelude owner',()=>{
  const actual=MISSIONS[15].phases[1],marker={position:new T.Vector3(),visible:false},calls=[];
  const ctx={MISSIONS,missionIdx:15,world:{isM16LastGate:true,m16OptionalActive:true,target:[0,1,-15],m16Objective:()=>({text:'Align three seals'})},marker,audio:{setMood(){}},setObjective(...a){calls.push(a)}};
  Function('ctx','ph',`with(ctx){${slice('function startStockReach(ph)','function startStockWave(ph)')};startStockReach(ph);}`)(ctx,actual);
  assert.deepEqual(marker.position.toArray(),[0,3.4,-15]);assert(marker.visible);assert.equal(calls[0][2],'Align three seals');ctx.world.m16OptionalActive=false;
  Function('ctx','ph',`with(ctx){${slice('function startStockReach(ph)','function startStockWave(ph)')};startStockReach(ph);}`)(ctx,actual);assert.equal(calls[1][2],'Step through the open Last Gate');
});
