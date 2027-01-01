import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolveControlContext, shapeStickInput, applyControlContextDom, resetControlContextCache, CONTROL_CONTEXTS } from '../src/controlContext.js';
import { preloadLevelAssets, validateRenderable, safeAttach } from '../src/levelPreloader.js';
import { WORLD_PROP_MANIFEST, CHAPTER_PROP_SETS, propsForChapter, loadWorldProp } from '../src/worldProps.js';
import { GridSession, GRID_FIXED_STEP } from '../src/gridOverdrive.js';

const drive = (s, seconds, input) => { for (let i = 0; i < Math.round(seconds / GRID_FIXED_STEP); i++) s.step(GRID_FIXED_STEP, input); };

// ---- Dynamic environment-aware joystick ----
test('resolveControlContext distinguishes combat, racing, flight, explore, side, and rescue', () => {
  assert.equal(resolveControlContext({ gridZone: 'race' }).id, 'racing');
  assert.equal(resolveControlContext({ gridZone: 'side' }).id, 'side');
  assert.equal(resolveControlContext({ gridZone: 'combat' }).id, 'combat');
  assert.equal(resolveControlContext({ gridZone: 'explore' }).id, 'explore');
  assert.equal(resolveControlContext({ inCarOrBike: true }).id, 'racing');
  assert.equal(resolveControlContext({ inFlight: true }).id, 'flight');
  assert.equal(resolveControlContext({ inRescue: true }).id, 'rescue');
  assert.equal(resolveControlContext({ exploring: true }).id, 'explore');
  assert.equal(resolveControlContext({}).id, 'combat');
  const ids = new Set(Object.values(CONTROL_CONTEXTS).map((c) => c.stickLabel));
  assert.equal(ids.size, 6, 'every context has a distinct joystick label');
});

test('shapeStickInput enforces deadzone, NaN safety, and racing steering curve', () => {
  assert.deepEqual(shapeStickInput('combat', 0.03, 0.03), [0, 0]);
  assert.deepEqual(shapeStickInput('racing', NaN, Infinity), [0, 0]);
  const [rx, ry] = shapeStickInput('racing', 0.6, 0.08);
  assert.ok(rx > 0.5 && ry === 0, 'racing mode softens tiny vertical wobble during steering');
  const [cx, cy] = shapeStickInput('combat', 2, 2);
  assert.ok(Math.hypot(cx, cy) <= 1.00001, 'clamped inside unit circle');
});

test('applyControlContextDom updates only on change and preserves lock button label', () => {
  resetControlContextCache();
  const stick = { dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const fireSpan = { textContent: 'FIRE' };
  const lockSpan = { textContent: 'LOCK' };
  const fireBtn = { attrs: {}, querySelector: () => fireSpan, setAttribute(k, v) { this.attrs[k] = v; } };
  const lockBtn = { attrs: {}, querySelector: () => lockSpan, setAttribute(k, v) { this.attrs[k] = v; } };
  const props = {};
  const doc = {
    body: { dataset: {}, style: { setProperty(k, v) { props[k] = v; } } },
    getElementById: (id) => (id === 'stickBase' ? stick : null),
    querySelectorAll: (sel) => (sel.includes('"fire"') ? [fireBtn] : sel.includes('"lock"') ? [lockBtn] : []),
  };
  assert.equal(applyControlContextDom('racing', doc, { updateButtons: true }), true);
  assert.equal(doc.body.dataset.ctrlCtx, 'racing');
  assert.equal(stick.dataset.stickLabel, 'STEER');
  assert.equal(fireSpan.textContent, 'BOOST');
  assert.equal(lockSpan.textContent, 'LOCK', 'lock button contract untouched');
  assert.equal(props['--ctrl-accent'], '#00e5ff');
  assert.equal(applyControlContextDom('racing', doc, { updateButtons: true }), false, 'no redundant DOM writes');
});

// ---- Level-aware pre-render asset loader ----
test('preloadLevelAssets bounds concurrency, isolates failures, retries, and applies fallbacks', async () => {
  let active = 0, maxActive = 0, flakyTries = 0;
  const items = Array.from({ length: 7 }, (_, i) => ({
    key: 'item' + i,
    required: false,
    load: async () => {
      active++; maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 15));
      active--;
      if (i === 2) { flakyTries++; if (flakyTries < 2) throw new Error('transient'); }
      if (i === 5) throw new Error('missing');
      return { id: i };
    },
    fallback: i === 5 ? () => ({ fallback: true }) : null,
  }));
  const progress = [];
  const res = await preloadLevelAssets(items, { maxConcurrent: 3, timeoutMs: 2000, retries: 1, onProgress: (p) => progress.push(p) });
  assert.ok(maxActive <= 3, `max concurrency exceeded: ${maxActive}`);
  assert.equal(res.ready, true);
  assert.equal(res.total, 7);
  assert.equal(res.done, 7);
  assert.equal(progress.length, 7);
  assert.equal(flakyTries, 2, 'transient error retried once');
  assert.deepEqual(res.fallbacks, ['item5']);
  assert.deepEqual(res.loaded.get('item5'), { fallback: true });

  const reqFail = await preloadLevelAssets([{ key: 'req', required: true, load: async () => { throw new Error('boom'); } }], { retries: 0 });
  assert.equal(reqFail.ready, false, 'required asset failure marks level not ready');
});

test('validateRenderable and safeAttach reject corrupt objects and invoke fallback', () => {
  assert.equal(validateRenderable({ position: { x: NaN, y: 0, z: 0 } }).ok, false);
  assert.equal(validateRenderable({ position: { x: 0, y: 0, z: 0 }, scale: { x: 0, y: 1, z: 1 } }).ok, false);
  const corrupt = { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, traverse(fn) { fn({ isMesh: true, geometry: { attributes: { position: { count: 3, array: [0, NaN, 1] } } } }); } };
  assert.equal(validateRenderable(corrupt).ok, false);
  const added = [];
  const parent = { add(o) { added.push(o); } };
  const attached = safeAttach(parent, corrupt, () => ({ ok: true }));
  assert.equal(attached.ok, true);
  assert.equal(attached.usedFallback, true);
  assert.equal(added.length, 1);
});

// ---- Production world props manifest & hashes ----
test('all 15 WORLD_PROP_MANIFEST GLBs match exact production byte size and SHA-256', async () => {
  const entries = Object.entries(WORLD_PROP_MANIFEST);
  assert.equal(entries.length, 15);
  for (const [key, meta] of entries) {
    const buf = await readFile(new URL(`../../${meta.dir}/${meta.file}`, import.meta.url));
    assert.equal(buf.length, meta.bytes, `${key} byte size mismatch`);
    const digest = createHash('sha256').update(buf).digest('hex');
    assert.equal(digest, meta.sha256, `${key} sha256 mismatch`);
  }
  assert.equal(CHAPTER_PROP_SETS.length, 18);
  for (let i = 0; i < 18; i++) {
    const set = propsForChapter(i);
    assert.equal(set.length, 3);
    for (const key of set) assert.ok(WORLD_PROP_MANIFEST[key], `chapter ${i} unknown prop ${key}`);
  }
  assert.equal(await loadWorldProp('Firewing', { loadAsync: async () => { throw new Error('404'); } }), null);
});

// ---- Tron racing rivals, boost pads, arena barrels & terminals ----
test('Tron circuit race spawns AI rivals, tracks live rank, and boost pads increase speed', () => {
  const s = new GridSession();
  s.startRace();
  assert.equal(s.rivals.length, 2);
  drive(s, 0.5, { moveX: 0, moveY: 1, actions: new Set() });
  assert.ok(s.trails.length > 0, 'player leaves light trail');
  assert.ok(s.rivals[0].trail.length > 0, 'rivals leave light trails');
  assert.ok(s.rank >= 1 && s.rank <= 3);
  // Trigger first boost pad directly
  const pad = s.track.boostPads[0];
  s.s = pad.s - 0.5; s.lateral = pad.lateral; s.speed = 30;
  drive(s, 0.2, { moveX: 0, moveY: 1, actions: new Set() });
  assert.ok(s.takeEvents().some((e) => e.type === 'boost-pad'), 'boost pad event emitted');
  assert.ok(s.boostPadT > 0);
});

test('combat arena energy barrels detonate and damage drones; scan/relay terminals sync once', () => {
  const s = new GridSession();
  const scanT = s.layout.terminals.find((t) => t.kind === 'scan');
  s.px = scanT.x; s.pz = scanT.z;
  const before = s.score;
  s.step(GRID_FIXED_STEP, { moveX: 0, moveY: 0, actions: new Set(['melee']) });
  assert.equal(scanT.synced, true);
  assert.equal(s.score, before + 150);
  s.step(GRID_FIXED_STEP, { moveX: 0, moveY: 0, actions: new Set() });
  s.step(GRID_FIXED_STEP, { moveX: 0, moveY: 0, actions: new Set(['melee']) });
  assert.equal(s.score, before + 150, 'synced terminal does not double-award');

  s.startCombat();
  assert.equal(s.barrels.length, 3);
  const b = s.barrels[0];
  s.enemies = [{ x: b.x + 3, z: b.z, hp: 3, flash: 0 }];
  s.px = b.x; s.pz = b.z;
  s.step(GRID_FIXED_STEP, { moveX: 0, moveY: 0, actions: new Set(['heavy']) });
  assert.equal(b.alive, false, 'PULSE detonates nearby barrel');
  assert.equal(s.enemies.length, 0, 'barrel explosion defeats nearby drone');
  assert.ok(s.takeEvents().some((e) => e.type === 'barrel-boom'));
});
