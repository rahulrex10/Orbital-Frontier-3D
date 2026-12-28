import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import './nodeImageShim.mjs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  M17_ESCAPE_FLAG,
  M17_MISSION_INDEX,
  M17_FINAL_PHASE_INDEX,
  M17_ESCAPE_ASSETS,
  M17_SPAWN,
  M17_EXIT_POS,
  M17_RELAYS,
  EXIT_DWELL_SEC,
  TRANSITION_SEC,
  isM17EscapeFlagOn,
  canStartM17Escape,
  loadM17EscapeAssets,
  compileM17Collisions,
  findFloor,
  buildBatchedM17Visual,
  makeM17EscapeView,
  M17EscapeController,
  translateM17EscapeInput,
} from '../src/m17EscapeRuntime.js';
import { SOURCE } from '../src/prototypes/encounter/final/encounter_state.mjs';
import { canStartFinalEncounter } from '../src/finalEncounterRuntime.js';
import { PREVIEW_FLAGS, resolvePreviewSearch, enabledRuntimeFlag } from '../src/prototypeRegistry.js';

const loader = new GLTFLoader();
const fetchAsset = name => fs.readFile(new URL('../../web/' + name, import.meta.url));
const assets = await loadM17EscapeAssets({ fetchAsset, loader });
const fullReceipts = SOURCE.M17.required.slice();

const neutral = () => ({
  moveX: 0, moveY: 0, lookDX: 0, lookDY: 0,
  interact: false, reroute: false, sprint: false, skip: false, pause: false, held: false,
});

function releaseNeutral(ctrl) {
  ctrl.tick(1 / 60, neutral());
  assert.equal(ctrl.awaitNeutral, false);
}

test('default, preview preset, and m17Incursion parity: m17Escape stays strictly explicit opt-in', () => {
  assert.equal(isM17EscapeFlagOn(''), false);
  assert.equal(isM17EscapeFlagOn('?m17Incursion=1'), false);
  assert.equal(isM17EscapeFlagOn('?shatteredOrbitPreview=1'), false);
  assert.equal(isM17EscapeFlagOn('?m17Escape=1'), true);
  assert.equal(PREVIEW_FLAGS.includes(M17_ESCAPE_FLAG), false);
  assert.equal(enabledRuntimeFlag('m17Escape', ''), false);
  assert.equal(enabledRuntimeFlag('m17Escape', resolvePreviewSearch('?shatteredOrbitPreview=1')), false);
  assert.equal(enabledRuntimeFlag('m17Escape', '?m17Escape=1'), true);

  // Source gate requires exact 4 ordered M17 receipts, mission 16, phase 3, and verified assets.
  assert.equal(canStartM17Escape('?m17Escape=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, assets, fullReceipts), true);
  assert.equal(canStartM17Escape('', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, assets, fullReceipts), false);
  assert.equal(canStartM17Escape('?m17Incursion=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, assets, fullReceipts), false);
  assert.equal(canStartM17Escape('?m17Escape=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX - 1, assets, fullReceipts), false);
  assert.equal(canStartM17Escape('?m17Escape=1', 6, M17_FINAL_PHASE_INDEX, assets, fullReceipts), false);
  assert.equal(canStartM17Escape('?m17Escape=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, assets, fullReceipts.slice(0, 3)), false);
  assert.equal(canStartM17Escape('?m17Escape=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, assets, [fullReceipts[1], fullReceipts[0], fullReceipts[2], fullReceipts[3]]), false);
  assert.equal(canStartM17Escape('?m17Escape=1', M17_MISSION_INDEX, M17_FINAL_PHASE_INDEX, null, fullReceipts), false);

  // Existing m17Incursion gate remains untouched.
  assert.equal(canStartFinalEncounter('?m17Incursion=1', 16, 3, { M17: {} }, fullReceipts), true);
  assert.equal(canStartFinalEncounter('?m17Escape=1', 16, 3, { M17: {} }, fullReceipts), false);
});

test('SHA-pinned asset verification rejects corruption and gracefully degrades optional actor/ships', async () => {
  await assert.rejects(
    loadM17EscapeAssets({ loader, fetchAsset: async () => new Uint8Array(8) }),
    /size|SHA/i,
  );
  // Corrupt only optional Verrin/Kestrel/Shuttle while keeping valid scene+collisions.
  const degraded = await loadM17EscapeAssets({
    loader,
    fetchAsset: async name => (name.includes('m17_vale_prime_') ? fetchAsset(name) : new Uint8Array(4)),
  });
  assert.ok(degraded.scene);
  assert.ok(degraded.collisions);
  assert.equal(degraded.verrin, null);
  assert.equal(degraded.kestrel, null);
  assert.equal(degraded.shuttle, null);
  const view = makeM17EscapeView({ assets: degraded, reducedMotion: true });
  assert.ok(view.scene.getObjectByName('M17_Kestrel_StandIn'));
  assert.ok(view.scene.getObjectByName('M17_Shuttle_StandIn'));
  view.dispose();
  assert.equal(view.scene.children.length, 0);
});

test('compiled collision world verifies 48m zero-gap corridor, barriers, and honest exit arch gap', () => {
  const w = compileM17Collisions(assets.collisions);
  assert.equal(w.floors.length, 8);
  assert.equal(w.bounds.length, 48);
  assert.ok(Math.abs(w.bounds.width - 3.6) < 0.01);
  assert.equal(w.bounds.top, 2.0);
  assert.equal(w.bounds.minZ, -27);
  assert.equal(w.bounds.maxZ, 21);
  assert.equal(w.barriers.length, 33); // 8 rails + 18 cliffs + 5 beacons + 2 arch legs
  assert.equal(w.gates.length, 3);
  assert.ok(w.probeCount >= 300);
  assert.ok(Math.abs(w.exitArchGapMeters - 4.29) < 0.02);
  assert.ok(findFloor(w.floors, M17_SPAWN[0], M17_SPAWN[2], 2.0));
  assert.ok(findFloor(w.floors, M17_EXIT_POS[0], M17_EXIT_POS[2], 2.0));
  assert.equal(findFloor(w.floors, M17_EXIT_POS[0], -29.0, 2.0), null); // No fake floor across gap!
});

test('static batching reduces draw calls by >80% with exact triangle count and untouched template', () => {
  const beforeChildren = assets.scene.children.length;
  const batched = buildBatchedM17Visual(assets.scene);
  assert.equal(batched.stats.sourceTriangles, 24374);
  assert.equal(batched.stats.totalTriangles, batched.stats.sourceTriangles);
  assert.equal(batched.stats.batchedTriangles, 22262);
  assert.equal(batched.stats.dynamicTriangles, 2112);
  assert.equal(batched.stats.sourcePrimitives, 341);
  assert.equal(batched.stats.staticBatchedPrimitives, 10);
  assert.equal(batched.stats.dynamicPrimitives, 45);
  assert.equal(batched.stats.totalDrawCalls, 55);
  assert.equal(batched.coreSegments.length, 6);
  assert.equal(batched.debrisPanels.length, 3);
  assert.equal(assets.scene.children.length, beforeChildren);
  batched.dispose();
});

test('full genuine 48m evacuation walkthrough: gate blocking, 3 relays, safe exit, chapter transition, zero currency delta', () => {
  const ctrl = new M17EscapeController(assets.world, { runId: 'full-walk' });
  releaseNeutral(ctrl);

  // Walk north straight into Surge Gate 0 without stabilizing -> physically blocked south of z=3.1!
  for (let i = 0; i < 300; i++) ctrl.tick(1 / 60, { ...neutral(), moveY: 1, sprint: true });
  const blocked0 = ctrl.snapshot();
  assert.equal(blocked0.relays[0], false);
  assert.ok(blocked0.position[2] > M17_RELAYS[0].gateZ + 0.5, `Expected blocked before gate 0, got z=${blocked0.position[2]}`);

  // Walk slightly east toward Relay 0 console & press INTERACT -> stabilizes relay 0 and opens Gate 0.
  for (let i = 0; i < 40; i++) ctrl.tick(1 / 60, { ...neutral(), moveX: 0.7, moveY: -0.3 });
  assert.ok(ctrl.snapshot().nearRelay === 0, `Expected near relay 0, got ${JSON.stringify(ctrl.snapshot())}`);
  ctrl.tick(1 / 60, { ...neutral(), interact: true });
  ctrl.tick(1 / 60, neutral());
  assert.equal(ctrl.snapshot().relays[0], true);

  // Center and walk north to Relay 1 -> blocked -> stabilize.
  for (let i = 0; i < 180; i++) ctrl.tick(1 / 60, { ...neutral(), moveY: 1, sprint: true });
  assert.equal(ctrl.snapshot().relays[1], false);
  assert.ok(ctrl.snapshot().position[2] > M17_RELAYS[1].gateZ + 0.5);
  ctrl.tick(1 / 60, { ...neutral(), interact: true });
  ctrl.tick(1 / 60, neutral());
  assert.equal(ctrl.snapshot().relays[1], true);

  // Walk north to Relay 2 -> blocked -> stabilize.
  for (let i = 0; i < 180; i++) ctrl.tick(1 / 60, { ...neutral(), moveY: 1, sprint: true });
  assert.equal(ctrl.snapshot().relays[2], false);
  assert.ok(ctrl.snapshot().position[2] > M17_RELAYS[2].gateZ + 0.5);
  ctrl.tick(1 / 60, { ...neutral(), interact: true });
  ctrl.tick(1 / 60, neutral());
  assert.equal(ctrl.snapshot().relays[2], true);

  // Walk onto verified Extraction Ring on Walk_07 and dwell -> triggers chapter transition.
  for (let i = 0; i < 140; i++) {
    const p = ctrl.snapshot().position;
    if (p[2] <= M17_EXIT_POS[2] + 0.25) break;
    ctrl.tick(1 / 60, { ...neutral(), moveY: 1, moveX: p[0] > 4.4 ? -0.5 : p[0] < 4.1 ? 0.5 : 0 });
  }
  const atExit = ctrl.snapshot();
  assert.ok(Math.hypot(atExit.position[0] - M17_EXIT_POS[0], atExit.position[2] - M17_EXIT_POS[2]) <= 1.45);
  // Hold at exit until dwell triggers transition.
  for (let i = 0; i < Math.ceil(EXIT_DWELL_SEC * 60) + 5; i++) {
    ctrl.tick(1 / 60, neutral());
    if (ctrl.snapshot().stage === 'transition') break;
  }
  assert.equal(ctrl.snapshot().stage, 'transition');
  assert.match(ctrl.snapshot().objective, /M18/);

  // Advance chapter transition timer to completion -> waits for neutral -> settles once!
  for (let i = 0; i < Math.ceil(TRANSITION_SEC * 60) + 5; i++) {
    ctrl.tick(1 / 60, neutral());
  }
  assert.equal(ctrl.snapshot().stage, 'complete');
  const settle = ctrl.tick(1 / 60, neutral());
  assert.deepEqual(settle, { settle: true, reason: 'escape-complete' });
  assert.equal(ctrl.snapshot().currencyDelta, 0);
  const events = ctrl.drainEvents().map(e => e.key);
  assert.ok(events.includes('relay-0'));
  assert.ok(events.includes('relay-1'));
  assert.ok(events.includes('relay-2'));
  assert.ok(events.includes('core-stabilized'));
  assert.ok(events.includes('safe-exit-reached'));
  assert.ok(events.includes('chapter-transition-complete'));
});

test('failure, safe edge-fall recovery, retry(partial vs full), accessible reroute, pause/resume, and skip', () => {
  const ctrl = new M17EscapeController(assets.world, { runId: 'recovery-test' });
  // Held input quarantined until neutral.
  ctrl.tick(1 / 60, { ...neutral(), interact: true, skip: true });
  assert.equal(ctrl.awaitNeutral, true);
  assert.equal(ctrl.stage, 'escape');
  releaseNeutral(ctrl);

  // Walk off unrailed east edge of Walk_00 (x > 6.05) -> safe recovery back to checkpoint, no softlock!
  for (let i = 0; i < 60; i++) {
    ctrl.tick(1 / 60, { ...neutral(), moveX: 1 });
    if (ctrl.snapshot().fallCount >= 1) break;
  }
  assert.equal(ctrl.snapshot().fallCount, 1);
  assert.ok(Math.hypot(ctrl.snapshot().position[0] - M17_SPAWN[0], ctrl.snapshot().position[2] - M17_SPAWN[2]) < 0.05);

  // Approach Relay 0 and use accessible Q / REROUTE bypass instead of interact.
  for (let i = 0; i < 200; i++) ctrl.tick(1 / 60, { ...neutral(), moveY: 1, sprint: true });
  ctrl.tick(1 / 60, { ...neutral(), reroute: true });
  ctrl.tick(1 / 60, neutral());
  assert.equal(ctrl.snapshot().relays[0], true);
  assert.equal(ctrl.snapshot().rerouteCount, 1);

  // Pause freezes elapsed clock and position completely.
  ctrl.pause();
  const frozen = ctrl.snapshot();
  ctrl.tick(0.5, { ...neutral(), moveY: 1, skip: true });
  assert.deepEqual(ctrl.snapshot().position, frozen.position);
  assert.equal(ctrl.snapshot().elapsed, frozen.elapsed);
  ctrl.resume();
  assert.equal(ctrl.awaitNeutral, true);
  releaseNeutral(ctrl);

  // Partial retry preserves cleared relays and restores to checkpoint.
  ctrl.retry(false);
  releaseNeutral(ctrl);
  assert.equal(ctrl.snapshot().relays[0], true);
  assert.equal(ctrl.snapshot().retryCount, 1);

  // Full retry resets relays and re-enables all 3 gates.
  ctrl.retry(true);
  releaseNeutral(ctrl);
  assert.deepEqual(ctrl.snapshot().relays, [false, false, false]);
  assert.equal(ctrl.gates.every(g => g.active), true);

  // Explicit skip settles cleanly after neutral release with zero currency delta.
  ctrl.tick(1 / 60, { ...neutral(), skip: true });
  assert.equal(ctrl.snapshot().stage, 'complete');
  assert.equal(ctrl.snapshot().skipped, true);
  assert.deepEqual(ctrl.tick(1 / 60, neutral()), { settle: true, reason: 'explicit-skip' });
  assert.equal(ctrl.snapshot().currencyDelta, 0);
});

test('30 / 60 / 120 Hz fixed-step simulation rate parity', () => {
  function runAtRate(hz) {
    const dt = 1 / hz;
    const ctrl = new M17EscapeController(assets.world, { runId: `rate-${hz}` });
    releaseNeutral(ctrl);
    // Run exact 4.0s of sprint forward, 1.0s slight right, 2.0s sprint left -> check position & relay distance parity.
    for (let t = 0; t < Math.round(4.0 * hz); t++) ctrl.tick(dt, { ...neutral(), moveY: 1, sprint: true });
    for (let t = 0; t < Math.round(1.0 * hz); t++) ctrl.tick(dt, { ...neutral(), moveX: 0.4, moveY: 0.2 });
    ctrl.tick(dt, { ...neutral(), interact: true });
    ctrl.tick(dt, neutral());
    return ctrl.snapshot();
  }
  const s30 = runAtRate(30);
  const s60 = runAtRate(60);
  const s120 = runAtRate(120);
  for (const [label, a, b] of [['30 vs 60', s30, s60], ['60 vs 120', s60, s120]]) {
    const dist = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1], a.position[2] - b.position[2]);
    assert.ok(dist < 0.002, `${label} position drift ${dist.toFixed(6)}m`);
    assert.deepEqual(a.relays, b.relays, `${label} relay state mismatch`);
    assert.equal(a.stage, b.stage, `${label} stage mismatch`);
  }
});

test('view pose, reduced motion, idempotent disposal, and mobile touch input translation', () => {
  const c = translateM17EscapeInput({
    moveX: 2.5, moveY: -0.5, lookDX: 4, lookDY: -2,
    pressed: new Set(['melee', 'lock', 'jump', 'dash']), firing: true,
  });
  assert.deepEqual(c, {
    moveX: 1, moveY: -0.5, lookDX: 4, lookDY: -2,
    interact: true, reroute: true, sprint: true, skip: true, pause: false, held: true,
  });

  const view = makeM17EscapeView({ assets, reducedMotion: true });
  const ctrl = new M17EscapeController(assets.world, { runId: 'view-test', reducedMotion: true });
  view.pose(ctrl.snapshot(), 9 / 16, 1 / 60, false, true); // portrait mobile aspect!
  assert.equal(view.camera.aspect, 9 / 16);
  assert.ok(view.camera.position.toArray().every(Number.isFinite));
  assert.ok(view.scene.getObjectByName('M17_Escape_Verrin'));
  assert.ok(view.stats.totalDrawCalls <= 60);

  // Transition pose frames Exit Arch & Kestrel cleanly.
  ctrl.stage = 'transition';
  ctrl.transitionT = 1.4;
  view.pose(ctrl.snapshot(), 16 / 9, 1 / 60, false, true);
  assert.ok(view.camera.position.z < -10);

  // Idempotent teardown.
  view.dispose();
  view.dispose();
  assert.equal(view.scene.children.length, 0);
});
