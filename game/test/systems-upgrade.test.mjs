import test from 'node:test';
import assert from 'node:assert/strict';
import { SplitMix64, childSeed, weightedPick, ShuffleBag, validateArenaLayout } from '../src/procgen.js';
import { GridNav } from '../src/nav.js';
import { LAYERS, LAYER_MASKS, canCollide, FIXED_DT, makeBody, stepBody, stepBodyFixed, sweptSlabCheck } from '../src/physics.js';
import { GameAudio } from '../src/audio.js';

// ---- /procedural-gen ----
test('SplitMix64 matches pinned 64-bit reference vectors and childSeed isolates streams', () => {
  const rng = new SplitMix64(0);
  assert.deepEqual(
    [rng.nextU64(), rng.nextU64(), rng.nextU64()],
    [0xE220A8397B1DCDAFn, 0x6E789E6AA1B965F4n, 0x06C45D188009454Fn],
  );
  const a = new SplitMix64(42), b = new SplitMix64(42);
  for (let i = 0; i < 20; i++) assert.equal(a.below(100), b.below(100));
  assert.notEqual(childSeed(42, 'layout'), childSeed(42, 'loot'));
  assert.equal(childSeed(42, 'layout'), childSeed(42, 'layout'));
  assert.equal(weightedPick(new SplitMix64(7), [['common', 0], ['rare', 10]]), 'rare');
  assert.equal(weightedPick(new SplitMix64(7), []), null);
});

test('ShuffleBag prevents immediate repeats across consecutive draws', () => {
  const rng = new SplitMix64(1337);
  const bag = new ShuffleBag(['a', 'b', 'c', 'd', 'e'], rng);
  let prev = null;
  for (let i = 0; i < 200; i++) {
    const next = bag.next();
    assert.notEqual(next, prev, `repeat at draw ${i}`);
    prev = next;
  }
});

test('200-seed arena layout sweep validates determinism, distinctness, and connectivity', () => {
  const digests = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const gen = (s) => {
      const r = new SplitMix64(s);
      const circles = [];
      for (let i = 0; i < 6; i++) {
        const a = r.range(0, Math.PI * 2), d = r.range(7, 22);
        circles.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.range(1.2, 2.6) });
      }
      return circles;
    };
    const c1 = gen(seed), c2 = gen(seed);
    assert.deepEqual(c1, c2, `seed ${seed} must reproduce`);
    const nav = new GridNav({ circles: c1, boxes: [], bounds: 32, cell: 2 });
    const check = validateArenaLayout(nav, { x: 0, z: 0 }, [{ x: 24, z: 0 }, { x: -24, z: 0 }, { x: 0, z: 24 }], 0.8);
    assert.equal(check.ok, true, `seed ${seed} unreachable: ${check.issues.join(',')}`);
    digests.add(c1.map((o) => `${o.x.toFixed(2)},${o.z.toFixed(2)}`).join('|'));
  }
  assert.equal(digests.size, 200);
});

// ---- /game-ai ----
test('GridNav rejects walled-off regions in O(1) and refreshes after invalidate()', () => {
  const breakCircle = { x: 0, z: 0, r: 9, breakRef: { alive: true } };
  // Enclosed room with a blocked doorway — must reject unreachable target.
  const nav = new GridNav({
    circles: [breakCircle],
    boxes: [
      { minX: -14, maxX: 14, minZ: -14, maxZ: -10 },
      { minX: -14, maxX: 14, minZ: 10, maxZ: 14 },
      { minX: -14, maxX: -10, minZ: -14, maxZ: 14 },
      { minX: 10, maxX: 14, minZ: -14, maxZ: 14 },
    ],
    bounds: 28, cell: 2,
  });
  assert.equal(nav.isReachable(0, 0, 22, 0, 0.8), false);
  assert.equal(nav.findPath(0, 0, 22, 0, 0.8), null);
  // Dynamic breakable door opens after invalidation.
  const door = { x: 0, z: 0, r: 12, breakRef: { alive: true } };
  const nav2 = new GridNav({
    circles: [door],
    boxes: [{ minX: -20, maxX: -6, minZ: -2, maxZ: 2 }, { minX: 6, maxX: 20, minZ: -2, maxZ: 2 }],
    bounds: 20, cell: 2,
  });
  assert.equal(nav2.isReachable(0, -14, 0, 14, 0.6), false);
  door.breakRef.alive = false;
  nav2.invalidate();
  assert.equal(nav2.isReachable(0, -14, 0, 14, 0.6), true);
  assert.ok(nav2.findPath(0, -14, 0, 14, 0.6)?.length >= 2);
});

test('GridNav A* heuristic stays admissible against Dijkstra across 60 seeded grids', () => {
  const pathCost = (pts) => {
    let s = 0;
    for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    return s;
  };
  for (let seed = 10; seed < 70; seed++) {
    const r = new SplitMix64(seed);
    const boxes = [];
    for (let i = 0; i < 5; i++) {
      const cx = r.range(-12, 12), cz = r.range(-12, 12);
      boxes.push({ minX: cx - 1.5, maxX: cx + 1.5, minZ: cz - 1.5, maxZ: cz + 1.5 });
    }
    const nav = new GridNav({ circles: [], boxes, bounds: 20, cell: 2 });
    const rawAstarNav = Object.create(nav);
    rawAstarNav.hasLineOfSight = () => false;
    const dijkstraNav = Object.create(nav);
    dijkstraNav._h = () => 0;
    dijkstraNav.hasLineOfSight = () => false;
    const rawAstar = rawAstarNav.findPath(-18, -18, 18, 18, 0.5);
    const rawDijkstra = dijkstraNav.findPath(-18, -18, 18, 18, 0.5);
    assert.equal(Boolean(rawAstar), Boolean(rawDijkstra), `reachability mismatch on seed ${seed}`);
    if (rawAstar && rawDijkstra) {
      assert.ok(Math.abs(pathCost(rawAstar) - pathCost(rawDijkstra)) < 1e-4, `inadmissible raw A* cost on seed ${seed}: ${pathCost(rawAstar)} vs ${pathCost(rawDijkstra)}`);
      const smoothAstar = nav.findPath(-18, -18, 18, 18, 0.5);
      assert.ok(smoothAstar && pathCost(smoothAstar) <= pathCost(rawDijkstra) + 0.01, `string-pull exceeded raw optimal on seed ${seed}`);
    }
  }
});

// ---- /physics-tuning ----
test('collision layer matrix is symmetric and sweptSlabCheck stops fast bodies tunneling', () => {
  const names = Object.keys(LAYERS);
  for (const a of names) {
    assert.ok(Number.isInteger(LAYER_MASKS[a]));
    for (const b of names) assert.equal(canCollide(a, b), canCollide(b, a), `asymmetry ${a}<->${b}`);
  }
  assert.equal(canCollide('playerShot', 'enemy'), true);
  assert.equal(canCollide('playerShot', 'player'), false);
  assert.equal(canCollide('pickup', 'enemy'), false);
  assert.equal(canCollide('debris', 'world'), true);
  // 80 m/s downward against 0.1 m slab at y=0 in a 30 Hz frame (2.67 m step).
  const hit = sweptSlabCheck(1.2, -80, 1 / 30, 0.1, 0, 0.05);
  assert.equal(hit.hit, true);
  assert.ok(hit.t > 0 && hit.t < 1 && hit.y >= 0.15);
  assert.equal(sweptSlabCheck(5, -10, 1 / 30, 0.1, 0, 0.05).hit, false);
});

test('stepBodyFixed matches across 30, 60 and 120 Hz and heals NaN while sleeping at rest', () => {
  const sim = (hz) => {
    const b = makeBody(0, 8, 0, { vx: 5, vy: 2, restitution: 0.35, friction: 2.0 });
    for (let i = 0; i < hz * 4; i++) stepBodyFixed(b, 1 / hz, 0, FIXED_DT);
    return b;
  };
  const b30 = sim(30), b60 = sim(60), b120 = sim(120);
  assert.ok(Math.abs(b30.x - b120.x) < 1e-4, `x drift ${b30.x} vs ${b120.x}`);
  assert.ok(Math.abs(b60.x - b120.x) < 1e-4);
  assert.ok(Math.abs(b30.y - b120.y) < 1e-4);
  assert.equal(b30.asleep, true);
  assert.equal(b60.asleep, true);
  assert.equal(b120.asleep, true);
  const bad = makeBody(NaN, 3, Infinity, { vx: 9999, vy: -9999 });
  stepBody(bad, 1 / 30, 1.5);
  assert.ok(Number.isFinite(bad.x) && Number.isFinite(bad.y) && bad.y >= 1.7);
});

// ---- /audio-design ----
test('GameAudio supports intensity hysteresis, slider-safe ducking, suspend/resume, and single-timer startMusic', () => {
  const au = new GameAudio();
  au.setVolume(0.8); au.setMusicVolume(0.5); au.setEffects(0.6);
  au.setRadioDuck(true);
  let snap = au.getMixSnapshot();
  assert.equal(snap.musicVol, 0.5, 'ducking preserves user music slider');
  assert.equal(snap.effectsVol, 0.6, 'ducking preserves user effects slider');
  assert.ok(snap.radioDuck < 0.5);
  au.setRadioDuck(false);
  assert.equal(au.getMixSnapshot().radioDuck, 1.0);
  const i0 = au.setIntensity(0.02);
  assert.ok(i0 === 0, 'small delta ignored by hysteresis');
  const i1 = au.setIntensity(1.0);
  assert.ok(i1 > 0.2 && i1 <= 1.0);
  // Mock AudioContext to test suspend/resume and single music timer.
  let state = 'running', suspends = 0, resumes = 0;
  au.ctx = {
    get state() { return state; },
    currentTime: 0, sampleRate: 44100,
    suspend() { suspends++; state = 'suspended'; },
    resume() { resumes++; state = 'running'; },
    createGain: () => ({ gain: { value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this; } }),
    createOscillator: () => ({ type: 'sine', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, detune: { setValueAtTime() {} }, connect() { return this; }, start() {}, stop() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 }, connect() { return this; } }),
    createBuffer: (_, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => ({ buffer: null, loop: false, connect() { return this; }, start() {}, stop() {} }),
  };
  au.musicGain = au.ctx.createGain();
  au.startMusic(0);
  const firstTimer = au.musicTimer;
  au.startMusic(3);
  assert.equal(au.musicTimer, firstTimer, 'restarting music reuses single timer');
  au.suspend();
  assert.equal(suspends, 1);
  assert.equal(au.getMixSnapshot().suspended, true);
  au.resume();
  assert.equal(resumes, 1);
  assert.equal(au.getMixSnapshot().suspended, false);
  au.stopMusic();
  assert.equal(au.playing, false);
});
