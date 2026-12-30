import test from 'node:test';
import { MISSIONS } from '../src/story.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PROTOTYPES, enabledRuntimeFlag, resolvePreviewSearch, PREVIEW_FLAGS } from '../src/prototypeRegistry.js';
import { M16_ASSET_SHA256 } from '../src/m16AssetHashes.js';
import {
  M16_FLAG, M16_SOURCE_EVIDENCE, M16_SPAWN, M16_EXIT, M16_SEALS, M16_GATE_CENTER,
  M16_INITIAL_RING_ANGLES, M16_DWELL_SECONDS,
  useM16LastGate, verifyM16Asset, loadM16LastGateBundle,
  compileM16Collision, m16GroundHeight, resolveM16XZ, needsM16Recovery,
  createM16LastGateFlow, createM16LastGateWorld,
} from '../src/m16LastGate.js';
import {
  recordM16SourceCrossing, canMountM16LastGate, claimM16StockWorld,
  stepM16BeforeHero, stepM16AfterHero, resetM16LastGateTrial,
} from '../src/m16LastGateRuntime.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const webDir = join(root, 'web');

// Minimal FileReader polyfill for Node GLTFLoader texture/image parsing if invoked.
const fetchWeb = async name => {
  const buf = readFileSync(join(webDir, name));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
};

// Stub GLTFLoader image decode in headless Node (textures decode in browser; geometry/nodes/bones remain exact).
function makeNodeLoader() {
  const loader = new GLTFLoader();
  // Ensure embedded image URIs/buffers never stall on missing browser Image/createImageBitmap.
  loader.parseAsync = (data, path) => new Promise((resolve, reject) => {
    const orig = globalThis.createImageBitmap;
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
    loader.parse(data, path, gltf => {
      globalThis.createImageBitmap = orig;
      resolve(gltf);
    }, err => {
      globalThis.createImageBitmap = orig;
      reject(err);
    });
  });
  return loader;
}

const makePress = (...keys) => {
  const set = new Set(keys);
  return { pressed: set };
};

const M16_CROSSING_PHASE = MISSIONS[15].phases[0];
const M16_REACH_PHASE = MISSIONS[15].phases[1];

test('default off, preset false, and strict crossing receipt gating', () => {
  assert.equal(PROTOTYPES.m16LastGate.flag, M16_FLAG);
  assert.equal(PROTOTYPES.m16LastGate.preset, false);
  assert.equal(PROTOTYPES.m16LastGate.phase, 'M16.C02');
  assert.equal(PREVIEW_FLAGS.includes('m16LastGate'), false);
  assert.equal(enabledRuntimeFlag('m16LastGate', ''), false);
  assert.equal(enabledRuntimeFlag('m16LastGate', '?shatteredOrbitPreview=1'), false);
  assert.equal(enabledRuntimeFlag('m16LastGate', resolvePreviewSearch('?shatteredOrbitPreview=1')), false);
  assert.equal(enabledRuntimeFlag('m16LastGate', '?m16LastGate=1'), true);

  assert.equal(recordM16SourceCrossing(14, 0, M16_CROSSING_PHASE, 7), null);
  assert.equal(recordM16SourceCrossing(15, 1, M16_CROSSING_PHASE, 7), null);
  assert.equal(recordM16SourceCrossing(15, 0, { ...M16_CROSSING_PHASE, mode: 'race' }, 7), null);
  assert.equal(recordM16SourceCrossing(15, 0, { ...M16_CROSSING_PHASE, label: 'OTHER' }, 7), null);
  const receipt = recordM16SourceCrossing(15, 0, M16_CROSSING_PHASE, 7);
  assert.equal(receipt.evidence, M16_SOURCE_EVIDENCE);
  assert.equal(receipt.token, 7);
  assert.equal(recordM16SourceCrossing(15,0,{...M16_CROSSING_PHASE},7),null);
  assert.equal(canMountM16LastGate('?m16LastGate=1',15,1,M16_REACH_PHASE,7,{mode:'m16LastGateV001'},{...receipt}),false);

  const prepared = { mode: 'm16LastGateV001' };
  assert.equal(canMountM16LastGate('?m16LastGate=1', 15, 1, M16_REACH_PHASE, 7, prepared, receipt, false), true);
  assert.equal(canMountM16LastGate('', 15, 1, M16_REACH_PHASE, 7, prepared, receipt, false), false);
  assert.equal(canMountM16LastGate('?shatteredOrbitPreview=1', 15, 1, M16_REACH_PHASE, 7, prepared, receipt, false), false);
  assert.equal(canMountM16LastGate('?m16LastGate=1', 15, 1, M16_REACH_PHASE, 8, prepared, receipt, false), false);
  assert.equal(canMountM16LastGate('?m16LastGate=1', 15, 1, M16_REACH_PHASE, 7, prepared, receipt, true), false);
  assert.equal(canMountM16LastGate('?m16LastGate=1', 15, 0, M16_REACH_PHASE, 7, prepared, receipt, false), false);
  assert.equal(canMountM16LastGate('?m16LastGate=1', 15, 1, { ...M16_REACH_PHASE, pos: [0, 0] }, 7, prepared, receipt, false), false);
  assert.equal(useM16LastGate('?m16LastGate=1', 15, 1, 'reach', prepared, 'bad'), false);
});

test('real pinned GLBs load, verify all 21 collision proxies, keep templates immutable, and handle optional asset failures', async () => {
  const bundle = await loadM16LastGateBundle({ fetchAsset: fetchWeb, loader: makeNodeLoader(), timeoutMs: 20000 });
  try {
    assert.equal(bundle.mode, 'm16LastGateV001');
    assert.equal(bundle.stats.verifiedProxies, 21);
    assert.ok(bundle.stats.visualTriangles > 0);
    assert.equal(bundle.stats.hasCrystals, true);
    assert.equal(bundle.stats.hasAstronomer, true);

    const scene = new T.Scene();
    const w = createM16LastGateWorld(scene, bundle, { sourceEvidence: M16_SOURCE_EVIDENCE, runId: 't-immutable' });
    // Shared visual template must NOT have pivot groups injected into it.
    assert.equal(bundle.visualTemplate.getObjectByName('M16_RingPivot_Outer'), undefined);
    assert.equal(bundle.visualTemplate.getObjectByName('M16_RingPivot_Middle'), undefined);
    assert.equal(bundle.visualTemplate.getObjectByName('M16_RingPivot_Inner'), undefined);
    // Cloned world HAS all three ring pivots and Astronomer witness.
    assert.ok(w.group.getObjectByName('M16_RingPivot_Outer'));
    assert.ok(w.group.getObjectByName('M16_RingPivot_Middle'));
    assert.ok(w.group.getObjectByName('M16_RingPivot_Inner'));
    assert.ok(w.group.getObjectByName('M16_GateSeal_Veil'));
    assert.equal(w.astronomerPresent, true);

    // Every deck sample from z = +17.9 to -17.9 has continuous Walk_00..05 floor support at y = 1.00.
    for (let z = -17.9; z <= 17.91; z += 0.5) {
      const h = w.groundHeight(0, z, 1.5);
      assert.ok(Math.abs(h - 1.0) < 0.02, `Missing deck floor at z=${z}: got ${h}`);
    }
    // Off-bridge void returns recovery trigger.
    assert.equal(w.groundHeight(5.0, 0, 1.5), -30);
    assert.equal(w.needsRecovery({ x: 0, y: 0.1, z: 0 }), true);
    assert.equal(w.needsRecovery({ x: 0, y: 1.0, z: 0 }), false);
    assert.equal(w.needsRecovery({ x: NaN, y: 1.0, z: 0 }), true);

    w.dispose();
    assert.equal(scene.children.length, 0);
  } finally {
    bundle.dispose();
  }

  // Optional asset corruption/missing must NOT block the core Last Gate bundle.
  const warnings = [];
  const coreOnly = await loadM16LastGateBundle({
    fetchAsset: async name => {
      if (!M16_ASSET_SHA256[name].required) throw Error('simulated optional miss ' + name);
      return fetchWeb(name);
    },
    loader: makeNodeLoader(),
    timeoutMs: 20000,
    onOptionalWarn: err => warnings.push(err.message),
  });
  try {
    assert.equal(coreOnly.stats.hasCrystals, false);
    assert.equal(coreOnly.stats.hasAstronomer, false);
    assert.equal(warnings.length, 2);
  } finally {
    coreOnly.dispose();
  }
});

test('corrupt required asset SHA and abort signal reject cleanly', async () => {
  await assert.rejects(() => verifyM16Asset('m07_hollow_gate_scene.glb', new Uint8Array(10)), /mismatch/);
  const bad = new Uint8Array(await fetchWeb('m07_hollow_gate_scene.glb'));
  bad[42] ^= 0xff;
  await assert.rejects(() => verifyM16Asset('m07_hollow_gate_scene.glb', bad), /SHA mismatch/);

  const ac = new AbortController();
  ac.abort();
  await assert.rejects(() => loadM16LastGateBundle({ fetchAsset: fetchWeb, loader: makeNodeLoader(), signal: ac.signal }), /cancelled/);
});

test('sealed gate blocks passage physically and opens immediately when aligned or skipped', async () => {
  const bundle = await loadM16LastGateBundle({ fetchAsset: fetchWeb, loader: makeNodeLoader(), timeoutMs: 20000 });
  const scene = new T.Scene();
  const w = createM16LastGateWorld(scene, bundle, { sourceEvidence: M16_SOURCE_EVIDENCE, runId: 't-collision' });
  try {
    // Sealed gate MUST reject walking past z = -8.5 along center lane.
    const pos = new T.Vector3(0, 1.0, M16_GATE_CENTER[2] + 0.1);
    w.resolveXZ(pos, 0.45, 1.0);
    assert.ok(pos.z >= M16_GATE_CENTER[2] + 0.45 + 0.44, `Expected sealed barrier ejection, got z=${pos.z}`);
    // Premature reach beyond gate while sealed MUST be rejected.
    assert.equal(w.reachedObjective(new T.Vector3(...M16_EXIT), true), false);

    // Side arch jamb remains permanently solid even after gate opens.
    for (let i = 0; i < 3; i++) assert.equal(w.lastGateFlow.alignVoice(i, 'interact'), true);
    assert.equal(w.lastGateFlow.gateOpen, true);

    const through = new T.Vector3(0, 1.0, M16_GATE_CENTER[2]);
    w.resolveXZ(through, 0.45, 1.0);
    assert.equal(through.z, M16_GATE_CENTER[2], 'Open portal center must be unobstructed');

    const jamb = new T.Vector3(3.0, 1.0, M16_GATE_CENTER[2]);
    w.resolveXZ(jamb, 0.45, 1.0);
    assert.ok(jamb.z > M16_GATE_CENTER[2] || jamb.x < 1.6, 'Side gate jamb must remain solid');

    // Grounded arrival at M16_EXIT succeeds cleanly once gate is open.
    assert.equal(w.reachedObjective(new T.Vector3(...M16_EXIT), false), false);
    assert.equal(w.reachedObjective(new T.Vector3(...M16_EXIT), true), true);
  } finally {
    w.dispose();
    bundle.dispose();
  }
});

test('30 / 60 / 120 Hz parity for dwell and interact routes, zero duplicate events/rewards', () => {
  const runDwellAtHz = hz => {
    const flow = createM16LastGateFlow({ sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'parity' });
    const dt = 1 / hz;
    const allEvents = flow.drainEvents();
    for (const seal of M16_SEALS) {
      const hero = { pos: new T.Vector3(...seal.pos), grounded: true };
      const steps = Math.ceil((M16_DWELL_SECONDS + 0.05) * hz);
      for (let i = 0; i < steps; i++) {
        flow.tick(dt, hero);
        allEvents.push(...flow.drainEvents());
      }
    }
    // Settle animation envelope.
    for (let i = 0; i < hz * 4; i++) flow.tick(dt, { pos: new T.Vector3(...M16_EXIT), grounded: true });
    assert.equal(flow.allowStockReach(new T.Vector3(...M16_EXIT), true), true);
    allEvents.push(...flow.drainEvents());
    assert.equal(flow.reward, 0);
    assert.ok(allEvents.every(e => e.currencyDelta === 0));
    return {
      snapshot: flow.snapshot(),
      keys: allEvents.map(e => e.key),
      angles: flow.visualState().ringAngles.map(a => Number(a.toFixed(3))),
      aperture: Number(flow.visualState().apertureOpen.toFixed(3)),
    };
  };

  const r30 = runDwellAtHz(30);
  const r60 = runDwellAtHz(60);
  const r120 = runDwellAtHz(120);
  assert.deepEqual(r30, r60);
  assert.deepEqual(r60, r120);
  assert.equal(r30.snapshot.gateOpen, true);
  assert.deepEqual(r30.snapshot.voices, [true, true, true]);
  assert.deepEqual(r30.angles, [0, 0, 0]);
  assert.equal(r30.aperture, 1);
  assert.deepEqual(r30.keys, ['gate-arrival', 'voice-first_road', 'voice-signal_record', 'voice-open_chorus', 'gate-opened', 'stock-reach-ready']);

  // Out-of-order alignment via direct interact (E / melee / confirm) works cleanly too.
  const f = createM16LastGateFlow({ sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'ooo' });
  for (const idx of [2, 0, 1]) {
    const inp = makePress('melee');
    assert.equal(f.input(inp, { pos: new T.Vector3(...M16_SEALS[idx].pos), grounded: true }), true);
    assert.equal(inp.pressed.has('melee'), false);
  }
  assert.equal(f.gateOpen, true);
  assert.equal(f.input(makePress('melee'), { pos: new T.Vector3(...M16_SEALS[0].pos), grounded: true }), false);
});

test('skip, recovery preserves progress, retry resets cleanly, pause freezes, reducedMotion snaps, checkpoints validate', () => {
  const flow = createM16LastGateFlow({ sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'state-test' });
  // Align seal 0, verify recovery preserves it.
  assert.equal(flow.input(makePress('confirm'), { pos: new T.Vector3(...M16_SEALS[0].pos), grounded: true }), true);
  assert.deepEqual(flow.recover(), [...M16_SEALS[0].pos]);
  assert.deepEqual(flow.snapshot().voices, [true, false, false]);

  // Pause freezes dwell & easing.
  flow.setPaused(true);
  const before = flow.visualState();
  flow.tick(0.5, { pos: new T.Vector3(...M16_SEALS[1].pos), grounded: true });
  assert.deepEqual(flow.visualState().ringAngles, before.ringAngles);
  assert.deepEqual(flow.visualState().dwell, before.dwell);
  assert.equal(flow.input(makePress('melee'), { pos: new T.Vector3(...M16_SEALS[1].pos), grounded: true }), false);
  flow.setPaused(false);

  // Reduced motion snaps aligned rings & aperture instantly.
  flow.setReducedMotion(true);
  flow.tick(0.016, { pos: new T.Vector3(...M16_SPAWN), grounded: true });
  assert.equal(flow.visualState().ringAngles[0], 0);
  assert.equal(flow.visualState().ringAngles[1], M16_INITIAL_RING_ANGLES[1]);

  // Checkpoint round-trip preserves exact state.
  const snap = flow.snapshot();
  const restored = createM16LastGateFlow({ sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'state-test', checkpoint: snap });
  assert.deepEqual(restored.snapshot(), snap);
  assert.equal(restored.warning, null);

  // Corrupt checkpoint warns safely and starts clean.
  const corrupt = createM16LastGateFlow({ sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'state-test', checkpoint: { runId: 'wrong' } });
  assert.ok(corrupt.warning);
  assert.deepEqual(corrupt.snapshot().voices, [false, false, false]);

  // Optional skip (Q / lock) unseals gate immediately.
  const skipInp = makePress('lock');
  assert.equal(flow.input(skipInp, { pos: new T.Vector3(...M16_SPAWN), grounded: true }), true);
  assert.equal(flow.gateOpen, true);
  assert.equal(flow.snapshot().bypassed, true);
  assert.equal(flow.visualState().apertureOpen, 1);

  // Retry resets everything cleanly.
  flow.reset();
  assert.equal(flow.gateOpen, false);
  assert.equal(flow.snapshot().bypassed, false);
  assert.deepEqual(flow.snapshot().voices, [false, false, false]);
  assert.deepEqual(flow.visualState().ringAngles, [...M16_INITIAL_RING_ANGLES]);
  assert.equal(flow.visualState().apertureOpen, 0);
});

test('claimM16StockWorld borrows stock arena, preserves surviving pickups, and abandons safely on forced source disposal throw', async () => {
  const bundle = await loadM16LastGateBundle({ fetchAsset: fetchWeb, loader: makeNodeLoader(), timeoutMs: 20000 });
  const scene = new T.Scene();
  let sourceDisposed = 0;
  const sourceGroup = new T.Group();
  sourceGroup.name = 'Stock_Arena';
  scene.add(sourceGroup);
  const source = { group: sourceGroup, dispose() { sourceDisposed++; } };
  const p1 = { pos: new T.Vector3(3, 1.2, -5), vel: new T.Vector3(1, 0, -2) };
  const p2 = { pos: new T.Vector3(-4, 0.8, 2), vel: new T.Vector3(0, 0.5, 0) };
  const pickups = [p1, p2];

  const cand = createM16LastGateWorld(scene, bundle, { sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'lease-1' });
  const lease = claimM16StockWorld(source, cand, pickups, { marker: 'env' });
  assert.equal(sourceGroup.visible, false);
  assert.notEqual(p1.pos.x, 3);

  // Simulate player collecting p2 while inside M16 Last Gate.
  const back = lease.restore([p1]);
  assert.equal(back, source);
  assert.equal(sourceGroup.visible, true);
  assert.equal(sourceDisposed, 0);
  assert.equal(p1.pos.x, 3);
  assert.equal(p1.vel.z, -2);
  assert.equal(cand.group.parent, null);

  // Second restore is a safe no-op.
  assert.equal(lease.restore([p1]), null);

  // Abandon path when source.dispose() throws must still detach both groups once.
  const s2Group = new T.Group();
  scene.add(s2Group);
  let throwCount = 0;
  const s2 = { group: s2Group, dispose() { throwCount++; throw Error('boom'); } };
  const c2 = createM16LastGateWorld(scene, bundle, { sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'lease-2' });
  const l2 = claimM16StockWorld(s2, c2, []);
  c2.dispose();
  c2.dispose();
  assert.equal(throwCount, 1);
  assert.equal(s2Group.parent, null);
  assert.equal(c2.group.parent, null);
  assert.equal(l2.ended, true);

  // Runtime step callbacks handle arrival, voice events, radio, toast, audio, and retry cleanly.
  const c3 = createM16LastGateWorld(scene, bundle, { sourceEvidence: M16_SOURCE_EVIDENCE, runId: 'rt-1' });
  const logs = [];
  stepM16AfterHero(c3, 0.016, { pos: new T.Vector3(...M16_SPAWN), grounded: true }, {
    radio: (sp, ln) => logs.push(`radio:${sp}`),
    toast: t => logs.push(`toast:${t}`),
    audio: { sfx: k => logs.push(`sfx:${k}`) },
  });
  assert.ok(logs.some(x => x.startsWith('radio:ASTRONOMER')));
  assert.equal(stepM16BeforeHero(c3, makePress('melee'), { pos: new T.Vector3(...M16_SEALS[0].pos), grounded: true }), true);
  stepM16AfterHero(c3, 0.016, { pos: new T.Vector3(...M16_SEALS[0].pos), grounded: true }, {
    radio: (sp) => logs.push(`radio:${sp}`),
    toast: t => logs.push(`toast:${t}`),
    audio: { sfx: k => logs.push(`sfx:${k}`) },
  });
  assert.ok(logs.includes('sfx:pickup'));
  assert.equal(resetM16LastGateTrial(c3), true);
  assert.deepEqual(c3.lastGateFlow.snapshot().voices, [false, false, false]);
  c3.dispose();
  bundle.dispose();
});
