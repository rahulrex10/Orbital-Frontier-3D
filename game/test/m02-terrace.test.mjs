import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import {
  M02_TERRACE_FLAG,
  M02_TERRACE_ROUTES,
  M02_TERRACE_DIALOGUE,
  m02TerraceGate,
  m02TerraceInput,
  mountM02Terrace,
  validateM02TerraceRoutes,
  createM02TerraceSurface,
} from '../src/m02TerraceRuntime.js';
import { PREVIEW_FLAGS, enabledRuntimeFlag } from '../src/prototypeRegistry.js';
import { MISSIONS } from '../src/story.js';
import { loadM02GliderBundle } from '../src/m02GliderMode.js';

const loader = new GLTFLoader();
const fetchAsset = async n => {
  const b = await fs.readFile(new URL('../../web/' + n, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const phase = MISSIONS[1].phases[2];

test('explicit opt-in gate: off by default, excluded from preset, M02.C03 reach only', () => {
  assert.equal(PREVIEW_FLAGS.includes(M02_TERRACE_FLAG), false);
  for (const q of ['', '?m02Terrace=0', '?m02Terrace=true', '?m02Canyon=1', '?m02Canyon=1&m02Glider=1', '?shatteredOrbitPreview=1']) {
    assert.equal(enabledRuntimeFlag(M02_TERRACE_FLAG, q), false, q);
    assert.equal(m02TerraceGate(q, 1, 2, phase, 7, false), null, q);
  }
  assert.ok(m02TerraceGate('?m02Terrace=1', 1, 2, phase, 7, false));
  assert.equal(m02TerraceGate('?m02Terrace=1', 1, 2, phase, 7, true), null);
  assert.equal(m02TerraceGate('?m02Terrace=1', 1, 1, MISSIONS[1].phases[1], 7, false), null);
  assert.equal(m02TerraceGate('?m02Terrace=1', 0, 2, phase, 7, false), null);
  assert.equal(m02TerraceGate('?m02Terrace=1', 1, 2, { type: 'wave' }, 7, false), null);
});

test('m02TerraceInput maps keyboard, gamepad, and touch actions cleanly', () => {
  const c = m02TerraceInput({ moveX: 0.5, moveY: -0.25, lookDX: 0.1, lookDY: -0.05, pressed: new Set(['confirm', 'lock', 'dash', 'pause']), heavyHeld: true });
  assert.deepEqual(c, { x: 0.5, z: -0.25, look: 0.1, pitch: -0.05, action: true, assist: true, skip: true, pause: true, held: true });
  const m = m02TerraceInput({ moveX: NaN, moveY: Infinity, pressed: new Set(['melee']) });
  assert.equal(m.x, 0);
  assert.equal(m.z, 0);
  assert.equal(m.action, true);
  assert.equal(m.assist, false);
});

test('actual SHA-pinned GLB swept route probes cover outbound, return, and east stairs with zero gaps', async () => {
  const prep = await loadM02GliderBundle({ fetchAsset, loader });
  const surface = createM02TerraceSurface(prep.geometry);
  const stats = validateM02TerraceRoutes(surface);
  assert.ok(stats.total > 1500, 'Expected dense 0.05m swept probes');
  assert.ok(stats.counts.outbound > 600);
  assert.ok(stats.counts.return > 600);
  assert.ok(stats.counts.overlook > 400);
  assert.ok(stats.minY >= 4.0 && stats.maxY <= 6.2);
  // Parapet blocks sideways step off entry shelf.
  const entry = surface.support(9.65, 13.9, 4.5);
  const blocked = surface.stepTo(entry, 7.66, 12.7);
  assert.ok(blocked === null || Math.abs(blocked.x - 7.65) >= 0.42);
  // Canal void triggers safe recovery.
  assert.equal(surface.needsRecovery(new T.Vector3(0, 0.2, 0)), true);
  assert.equal(surface.needsRecovery(new T.Vector3(NaN, 4, 14)), true);
  assert.equal(surface.needsRecovery(entry), false);
  console.log('M02 terrace swept route validation:', stats);
});

test('full physical mount, Bible v3 dialogue, inspect/repair/retrieve/return/release/overlook flow at 30 and 60 fps', async () => {
  async function runAt(fps) {
    const gate = m02TerraceGate('?m02Terrace=1', 1, 2, phase, 42, false);
    const m = await mountM02Terrace({ gate, fetchAsset, loader, timeoutMs: 20000 });
    assert.equal(m.active, true, m.reason);
    assert.equal(m.stats.heroBones, 59);
    assert.equal(m.stats.taroBones, 23);
    assert.equal(m.stats.verifiedProxies, 58);
    assert.equal(m.stats.wholeTriangles, 127059);
    assert.equal(m.view.scene.getObjectsByProperty('name', 'M02_Glider_Interaction').length, 1);
    assert.equal(m.view.scene.getObjectsByProperty('name', 'GliderChild_base_v001').length, 0);
    assert.ok(m.view.scene.getObjectByName('M02_Taro_Helper'));
    const r = m.runtime;
    assert.equal(r.status.flightClaimed, false);

    const neutral = { x: 0, z: 0, look: 0, pitch: 0, action: false, assist: false, skip: false, pause: false, held: false };
    const dt = 1 / fps;
    const events = [];
    let handoff = null;
    const step = (ctrl = neutral) => {
      const h = r.tick(dt, ctrl, 42);
      events.push(...r.drainEvents());
      if (h) handoff = h;
      return h;
    };
    // Clear initial awaitNeutral.
    step();
    assert.equal(r.stage, 'arrive');
    assert.equal(r.inProximity, true);

    // Pause / resume guard: held input while paused and right after resume cannot trigger action.
    r.pause();
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'arrive');
    r.resume();
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'arrive');
    step(); // neutral release

    // Talk to Taro (Bible v3 M02.canyon).
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'outbound');

    // Walk physically outbound across CrossCanalBridge & WestStair_1..4 with guide assist.
    step({ ...neutral, assist: true });
    for (let i = 0; i < fps * 45 && !r.inProximity; i++) step();
    assert.equal(r.inProximity, true, 'Should arrive physically at glider terrace');
    assert.ok(r.p.y >= 4.95 && r.p.y <= 5.05);

    // Enter inspect, rotate view, confirm -> repair -> collect.
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'inspect');
    assert.equal(r.inProximity, false); // must rotate view first
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'inspect');
    step({ ...neutral, assist: true }); // rotate view +pi/4
    assert.equal(r.inProximity, true);
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'repair');
    for (let i = 0; i < fps * 3 && r.stage === 'repair'; i++) step();
    assert.equal(r.stage, 'collect');
    assert.equal(r.repaired, true);
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'return');
    assert.equal(r.collected, true);

    // Simulate canal fall mid-return -> recovers to glider terrace checkpoint without losing repair/collect!
    r.p.set(0, 0.2, 0);
    step();
    assert.equal(r.recoveries, 1);
    assert.equal(r.repaired, true);
    assert.equal(r.collected, true);
    assert.ok(Math.hypot(r.p.x - (-6.35), r.p.z - (-0.5)) < 1.4);

    // Walk physically back across bridge to Taro.
    step(); // clear awaitNeutral from recover
    step({ ...neutral, assist: true });
    for (let i = 0; i < fps * 45 && r.stage === 'return'; i++) step();
    assert.equal(r.stage, 'readyRelease');

    // Return & play authored prop glide preview (not claimed as simulated flight).
    step({ ...neutral, action: true });
    assert.equal(r.stage, 'release');
    assert.equal(r.status.flightClaimed, false);
    for (let i = 0; i < fps * 4 && r.stage === 'release'; i++) step();
    assert.equal(r.stage, 'overlook');
    assert.equal(r.released, true);

    // Walk physically up all 8 east stairs to the upper overlook beacon!
    step({ ...neutral, assist: true });
    for (let i = 0; i < fps * 30 && r.stage === 'overlook'; i++) step();
    assert.equal(r.stage, 'done');
    assert.ok(r.p.y >= 6.0);
    // Wait for neutral handoff.
    for (let i = 0; i < 4 && !handoff; i++) step();
    assert.ok(handoff);
    assert.equal(handoff.currencyDelta, 0);
    assert.equal(handoff.completeSourcePhase, false);
    assert.equal(handoff.phase, phase);

    // Verify exact Bible v3 dialogue emitted verbatim and exactly once.
    const spoken = events.filter(e => e.line).map(e => [e.speaker, e.line]);
    const expected = [...M02_TERRACE_DIALOGUE.arrive, ...M02_TERRACE_DIALOGUE.repair, ...M02_TERRACE_DIALOGUE.release].map(x => [...x]);
    assert.deepEqual(spoken, expected);

    const finalPos = r.p.toArray();
    m.detach();
    m.detach(); // idempotent
    return { finalPos, stats: m.stats };
  }

  const a = await runAt(30);
  const b = await runAt(60);
  const dist = Math.hypot(a.finalPos[0] - b.finalPos[0], a.finalPos[1] - b.finalPos[1], a.finalPos[2] - b.finalPos[2]);
  assert.ok(dist < 0.05, `30/60fps final position parity drift too large: ${dist}`);
  console.log('M02 terrace 30/60fps parity drift:', dist.toFixed(5), 'stats:', a.stats);
});

test('reduced motion completes inspect/repair cleanly with no Taro wave or prop arc lift', async () => {
  const gate = m02TerraceGate('?m02Terrace=1', 1, 2, phase, 9, false);
  const m = await mountM02Terrace({ gate, fetchAsset, loader, reducedMotion: true, timeoutMs: 20000 });
  assert.equal(m.active, true);
  const r = m.runtime;
  const neutral = { x: 0, z: 0, look: 0, pitch: 0, action: false, assist: false, skip: false, pause: false, held: false };
  r.tick(1 / 60, neutral, 9);
  r.tick(1 / 60, { ...neutral, action: true }, 9);
  assert.equal(r.taroWaveT, 0);
  // Teleport inside test to glider terrace to verify reduced-motion inspect/repair.
  r.p.set(-6.35, 5.0, -0.5);
  r.tick(1 / 60, { ...neutral, action: true }, 9);
  assert.equal(r.stage, 'inspect');
  assert.equal(r.inProximity, true); // instant confirm allowed under reducedMotion
  r.tick(1 / 60, { ...neutral, action: true }, 9);
  assert.equal(r.stage, 'collect'); // repair finishes immediately on single step
  assert.equal(r.repaired, true);
  m.detach();
});

test('corrupt asset, missing asset, and aborted/cancelled load fail cleanly with no dangling state', async () => {
  const gate = m02TerraceGate('?m02Terrace=1', 1, 2, phase, 11, false);
  const corrupt = await mountM02Terrace({
    gate,
    loader,
    fetchAsset: async n => {
      const b = new Uint8Array(await fetchAsset(n));
      if (n === 'TaroVance_base_v001.glb') b[40] ^= 1;
      return b.buffer;
    },
  });
  assert.equal(corrupt.active, false);

  const missing = await mountM02Terrace({
    gate,
    loader,
    fetchAsset: async n => {
      if (n.includes('glider_extension')) throw Error('404');
      return fetchAsset(n);
    },
  });
  assert.equal(missing.active, false);

  const ac = new AbortController();
  ac.abort();
  const aborted = await mountM02Terrace({ gate, loader, fetchAsset, signal: ac.signal });
  assert.equal(aborted.active, false);
});
