// Node logic tests for pure game data/rules. Run: node game/test/logic.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { MISSIONS, DISTRICTS } from '../src/story.js';
import { playerStats, upgradeCost, missionRank, enemyHp, falloff, formatTime, UPGRADES, ENEMIES, clamp, lerp, damp, finite, threatForMission, variantFor, sanitizeSaveData, hostilesLabel, formatRankBonus } from '../src/tuning.js';

assert.equal(MISSIONS.length, 18, 'campaign must have 18 missions (canonical 12 + Act II + incursion + finale)');
const KINDS = new Set(Object.keys(ENEMIES));
MISSIONS.forEach((m, i) => {
  assert.ok(m.title && m.brief, `mission ${i} needs title+brief`);
  assert.ok(m.district >= 0 && m.district < DISTRICTS.length, `mission ${i} district`);
  assert.ok(Array.isArray(m.phases) && m.phases.length >= 2, `mission ${i} phases`);
  assert.ok(Array.isArray(m.intro) && m.intro.length >= 3, `mission ${i} intro lines`);
  for (const ph of m.phases) {
    assert.ok(['wave', 'reach', 'defend', 'rescue', 'boss', 'crossing'].includes(ph.type), `mission ${i} phase type ${ph.type}`);
    if (ph.groups) for (const [kind, count] of ph.groups) {
      assert.ok(KINDS.has(kind), `mission ${i} spawn kind ${kind}`);
      assert.ok(Number.isInteger(count) && count >= 1 && count <= 8, `mission ${i} group size`);
    }
    if (ph.type === 'rescue') assert.ok(ph.points.length <= 3, 'rescue beacons fit world pool');
    if (ph.type === 'defend') assert.ok(ph.hp > 100 && ph.targetName, 'defend needs hp+name');
    if (ph.type === 'boss') assert.ok(['brute', 'boss'].includes(ph.kind) && ph.name, 'boss needs kind+name');
  }
});
// bosses at 4 / 8 / 12 (index 3, 7, 11)
assert.ok(MISSIONS[3].phases.some((p) => p.type === 'boss'), 'mission 4 boss');
assert.ok(MISSIONS[7].phases.some((p) => p.type === 'boss' && p.kind === 'boss'), 'mission 8 boss');
assert.ok(MISSIONS[11].phases.some((p) => p.type === 'boss' && p.kind === 'boss'), 'act 1 finale boss');
assert.ok(MISSIONS[15].phases.some((p) => p.type === 'boss' && p.kind === 'boss'), 'act 2 boss: the Hollow Choir (mission 16)');
assert.ok(MISSIONS[16].phases.some((p) => p.type === 'boss' && p.kind === 'boss' && p.skyshackle), 'mission 17 boss: S-9 VAYAN, THE SKYSHACKLE (not the finale)');
assert.ok(MISSIONS[17].phases.some((p) => p.type === 'boss' && p.kind === 'boss' && p.name === 'THE HOLLOW WARDEN'), 'true final boss: the Hollow Warden (mission 18)');
assert.ok(!MISSIONS[17].phases.some((p) => p.skyshackle), 'finale mission holds no Skyshackle rematch');
assert.equal(MISSIONS[16].incursion, true, 'mission 17 loads incursion chapter assets');
assert.equal(MISSIONS[16].phases.length, 4, 'incursion is a full 4-phase chapter mission');
assert.deepEqual(MISSIONS[16].phases.map((p) => p.type), ['wave', 'reach', 'defend', 'boss']);
assert.ok(MISSIONS[16].phases.some((p) => p.type === 'defend' && p.surge), 'incursion surge event scripted mid-defend');
// reach console must match the defend relay spot: game.js picks spots[(missionIdx + phaseIdx) % 4]
const _spots = [[0, -14], [20, -6], [-20, 10], [8, 20]];
assert.deepEqual(MISSIONS[16].phases[1].pos, _spots[(16 + 2) % 4], 'console reached where the Core then stands');
assert.ok(MISSIONS[16].phases.some((p) => p.type === 'defend' && p.hp >= 600), 'incursion: hold the Shield Core (mission 17)');
// plot chain: the incursion is foreshadowed in Act II, never dropped in cold
assert.ok(MISSIONS[13].outro.some((l) => l[1].includes('sister verse')), 'incursion foreshadowed in mission 14 outro');
assert.ok(MISSIONS[15].outro.some((l) => l[1].includes('Vale Prime')), 'incursion set up in mission 16 outro');
// reach markers must sit inside the arena (world.ARENA_R = 58)
MISSIONS.forEach((m, i) => m.phases.forEach((ph) => {
  if (ph.type === 'reach') assert.ok(Math.hypot(ph.pos[0], ph.pos[1]) <= 58, `mission ${i} reach inside arena`);
  if (ph.type === 'rescue') ph.points.forEach(([x, z]) => assert.ok(Math.hypot(x, z) <= 58, `mission ${i} rescue inside arena`));
}));

// upgrades / stats scaling
const s0 = playerStats({ upgrades: {} });
const sMax = playerStats({ upgrades: { dmg: 5, hp: 5, jet: 5, heavy: 5, speed: 5, magnet: 5 } });
assert.equal(s0.maxHp, 100); assert.equal(sMax.maxHp, 200);
assert.ok(sMax.blasterDmg > s0.blasterDmg && sMax.dashCharges > s0.dashCharges);
for (const k of Object.keys(UPGRADES)) {
  assert.ok(upgradeCost(k, 0) < upgradeCost(k, 1), `${k} cost grows`);
  assert.equal(upgradeCost(k, 5), Infinity, `${k} maxed`);
}
// rank bounds
assert.equal(missionRank({ score: 99999, timeSec: 120, deaths: 0, accuracy: 0.9, damageTaken: 0 }), 'S');
assert.equal(missionRank({ score: 0, timeSec: 999, deaths: 5, accuracy: 0.05, damageTaken: 900 }), 'C');
// enemy scaling + falloff
assert.ok(enemyHp('drone', 11) > enemyHp('drone', 0));
assert.equal(falloff(5), 1); assert.ok(falloff(48) <= falloff(30) && falloff(48) < 1);
assert.equal(formatTime(65), '1:05'); assert.equal(formatTime(600), '10:00');
console.log('logic tests passed: 18 missions, phases, upgrades, ranks OK');

// ---- noise (FastNoise-style): deterministic, bounded, tileable ----
import { FastNoiseLite } from '../src/noise.js';
import { GridNav } from '../src/nav.js';
import { makeBody, stepBody, bodySpeed } from '../src/physics.js';
import { PoseBlender } from '../src/animation.js';
{
  const a = new FastNoiseLite(42), b = new FastNoiseLite(42), c = new FastNoiseLite(7);
  assert.equal(a.noise2(3.7, -1.2), b.noise2(3.7, -1.2), 'noise deterministic per seed');
  assert.notEqual(a.noise2(3.7, -1.2), c.noise2(3.7, -1.2), 'different seed differs');
  for (let i = 0; i < 50; i++) {
    const v = a.fbm(i * 0.37 - 9, i * 0.11 + 2);
    assert.ok(v >= -1.05 && v <= 1.05, `fbm bounded (${v})`);
    const r = a.ridged(i * 0.05, 1.5);
    assert.ok(r >= 0 && r <= 1, `ridged in [0,1] (${r})`);
  }
  // tileable textures wrap seamlessly
  assert.ok(Math.abs(a.tileNoise(0, 0.37, 8) - a.tileNoise(1, 0.37, 8)) < 1e-9, 'tileNoise wraps in U');
  assert.ok(Math.abs(a.tileFbm(0.61, 0, { basePeriod: 4, octaves: 3 }) - a.tileFbm(0.61, 1, { basePeriod: 4, octaves: 3 })) < 1e-9, 'tileFbm wraps in V');
  const tv = a.tileFbm(0.3, 0.7);
  assert.ok(tv >= 0 && tv <= 1, 'tileFbm bounded');
}

// ---- nav (Recast-style grid A*): path goes around obstacles, LOS smoothing ----
{
  const circles = [{ x: 0, z: -14, r: 3 }, { x: 0, z: 14, r: 3 }];
  const boxes = [{ minX: -1, maxX: 1, minZ: -20, maxZ: 8 }]; // wall with gap above z=8
  const nav = new GridNav({ circles, boxes, bounds: 64, cell: 2 });
  assert.ok(nav.clearance(0, 0) < 0, 'inside wall = negative clearance');
  assert.ok(nav.clearance(-20, 0) > 5, 'open ground has clearance');
  const path = nav.findPath(-20, 0, 20, 0, 0.6);
  assert.ok(path && path.length >= 2, 'path found around wall');
  assert.equal(path[0].x, -20); assert.equal(path[path.length - 1].x, 20);
  let maxZ = -Infinity;
  for (let s = 0; s < path.length - 1; s++) { // every segment keeps clearance
    const A = path[s], B = path[s + 1];
    for (let k = 0; k <= 20; k++) {
      const x = A.x + (B.x - A.x) * k / 20, z = A.z + (B.z - A.z) * k / 20;
      assert.ok(nav.clearance(x, z) >= 0.4, `path point clear (${x.toFixed(1)},${z.toFixed(1)})`);
      if (Math.abs(x) < 6) maxZ = Math.max(maxZ, z);
    }
  }
  assert.ok(maxZ > 7, `path detours through the gap (maxZ=${maxZ.toFixed(1)})`);
  assert.equal(nav.findPath(0, 0, 0.5, 0.5, 0.6).length, 2, 'trivial path');
  // destroyed crate frees its cell
  const crate = [{ x: 5, z: 5, r: 1.2, breakRef: { alive: true } }];
  const nav2 = new GridNav({ circles: crate, boxes: [], bounds: 32, cell: 2 });
  assert.ok(nav2.clearance(5, 5) < 0, 'live crate blocks');
  crate[0].breakRef.alive = false;
  assert.ok(nav2.clearance(5, 5) > 0, 'destroyed crate frees cell');
}

// ---- physics (Jolt-style bodies): falls, bounces, settles asleep ----
{
  const b = makeBody(0, 6, 0, { radius: 0.25, restitution: 0.4 });
  let bounced = false;
  for (let i = 0; i < 240; i++) {
    const py = b.vy;
    stepBody(b, 1 / 60, 0);
    if (py < -2 && b.vy > 0) bounced = true;
    assert.ok(b.y >= 0.24, 'body never sinks below floor');
  }
  assert.ok(bounced, 'body bounced');
  assert.ok(b.asleep && bodySpeed(b) === 0, 'body sleeps after settling');
  assert.ok(Math.abs(b.y - 0.25) < 0.01, 'resting on floor');
  const rest = makeBody(0, 0.2, 0, { radius: 0.2 });
  stepBody(rest, 1 / 60, 0);
  assert.ok(rest.y >= 0.19, 'rest body stays on floor');
}

// ---- pose blending (ozz-style): smooth crossfades, attack envelope ----
{
  const pb = new PoseBlender();
  let w = pb.update(1 / 60, { speedNorm: 0, grounded: true });
  assert.ok(w.idle > 0.9, 'starts idle');
  for (let i = 0; i < 90; i++) w = pb.update(1 / 60, { speedNorm: 1, grounded: true });
  assert.ok(w.run > 0.85, `run blends in (run=${w.run.toFixed(2)})`);
  assert.ok(Math.abs(w.idle + w.run + w.air - 1) < 0.01, 'weights normalized');
  for (let i = 0; i < 30; i++) w = pb.update(1 / 60, { speedNorm: 0.4, grounded: false });
  assert.ok(w.air > 0.85, `air blends in (air=${w.air.toFixed(2)})`);
  w = pb.update(1 / 60, { speedNorm: 0, grounded: true, attacking: true });
  const mid = pb.update(0.19, { speedNorm: 0, grounded: true, attacking: true });
  assert.ok(mid.attack > 0.9, `attack envelope peaks mid-swing (${mid.attack.toFixed(2)})`);
  for (let i = 0; i < 30; i++) w = pb.update(1 / 60, { speedNorm: 0, grounded: true });
  assert.equal(w.attack, 0, 'attack envelope ends');
}
console.log('logic tests passed: noise, nav, physics, pose blending OK');
{ // nav clearance cache + invalidation
  const crate = [{ x: 4, z: 0, r: 1.5, breakRef: { alive: true } }];
  const nav = new GridNav({ circles: crate, boxes: [], bounds: 32, cell: 2 });
  assert.equal(nav.walkable(18, 16, 0.6), false, 'crate cell blocked (cached)');
  crate[0].breakRef.alive = false;
  assert.equal(nav.walkable(18, 16, 0.6), false, 'stale cache until invalidated');
  nav.invalidate();
  assert.equal(nav.walkable(18, 16, 0.6), true, 'invalidated cache frees cell');
}
console.log('nav cache tests passed');
{ // speedBlurDamp: motion-blur curve (pure)
  const { speedBlurDamp } = await import('../src/tuning.js');
  assert.equal(speedBlurDamp(0), 0, 'still = no blur');
  assert.equal(speedBlurDamp(8), 0, 'run = no blur');
  assert.ok(speedBlurDamp(14) > 0 && speedBlurDamp(14) < 0.45, 'sprint streaks');
  assert.ok(speedBlurDamp(25) >= speedBlurDamp(14), 'faster = more blur');
  assert.equal(speedBlurDamp(5, { dashing: true }), 0.9, 'dash = full streaks');
  assert.ok(speedBlurDamp(5, { boost: 9 }) >= 0.8, 'boost launch streaks');
  assert.ok(speedBlurDamp(999, { dashing: true }) <= 0.92, 'blur clamped');
}
console.log('motion-blur curve tests passed');
{ // Night Shift stems: firing pulse + rumble timing (pure helpers, no ctx)
  const { GameAudio, firingPulse } = await import('../src/audio.js');
  for (let i = 0; i <= 40; i++) assert.ok(Number.isFinite(firingPulse(i / 40)), 'pulse finite');
  assert.ok(firingPulse(0.05) > firingPulse(0.55), 'pulse peaks early in cycle');
  assert.ok(Math.abs(GameAudio.rumbleDelay(24.36) - 0.078) < 0.002, `rear axle ~78ms at 24m/s (${GameAudio.rumbleDelay(24.36)})`);
  assert.equal(GameAudio.rumbleDelay(100), 0.045, 'delay clamped fast');
  assert.equal(GameAudio.rumbleDelay(5), 0.11, 'delay clamped slow');
  const a = new GameAudio();
  a.setEngine({ level: 1 }); a.setSurface({ speed: 20, slip: 1 }); a.rumbleStrip(1, 20); a.screech(1); a.impact(1);
  a.setStems({ engine: 0.5 }); // no AudioContext in Node: all safe no-ops
}
console.log('night-shift stem tests passed');
{ // palettes carry atmosphere + grade data (source check: world.js imports three/document)
  const PALETTES = [{ fogDensity: 0.0046 }, { fogDensity: 0.0062 }, { fogDensity: 0.0052 }];
  const src = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
  assert.equal((src.match(/fogDensity: [0-9.]+/g) || []).length, 3, 'exp2 density per palette');
  assert.equal((src.match(/gradeHi:/g) || []).length, 3, 'grade tints per palette');
  assert.equal((src.match(/gradeSh:/g) || []).length, 3);
  const gameSrc = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(gameSrc.includes('new T.FogExp2(pal.fog'), 'exponential scattering fog wired');
}
console.log('atmosphere/grade palette tests passed');

{ // hardening: finite firewall, threat-curve caps, save sanitizer, body healing
  assert.equal(finite(NaN, 7), 7); assert.equal(finite(Infinity, 3), 3); assert.equal(finite(2.5), 2.5);
  assert.equal(clamp(NaN, 0, 1), 0); assert.ok(Number.isFinite(damp(1, 2, NaN, NaN)));
  assert.equal(lerp(0, 10, NaN), 0);
  const t0 = threatForMission(0), t15 = threatForMission(15), t40 = threatForMission(40);
  assert.equal(t0.dmgMul, 1); assert.equal(t0.eliteChance, 0);
  assert.ok(t15.dmgMul > t0.dmgMul && t15.dmgMul <= 1.381, 'threat grows mid-campaign');
  assert.ok(t40.dmgMul <= 1.381 && t40.speedMul <= 1.141 && t40.aggression <= 1.321 && t40.eliteChance <= 0.24, 'threat caps: hard, never impossible');
  assert.ok(t15.eliteChance > 0 && t15.eliteChance <= 0.24);
  const dflt = { unlocked: 1, credits: 0, upgrades: { dmg: 0, hp: 0, jet: 0, heavy: 0, speed: 0, magnet: 0 }, ranks: {}, best: {}, settings: { volume: 0.8, music: 0.5, sens: 1, invert: false, shake: true, shadows: true, ps2: false, scan: true, bloom: true, grade: true }, started: false };
  const sv = sanitizeSaveData({ unlocked: 999, credits: -50, upgrades: { dmg: 99, hp: NaN }, ranks: { 3: 'S', 4: 'X' }, settings: { volume: 2, sens: 'loud', ps2: true } }, dflt, 16);
  assert.equal(sv.unlocked, 16); assert.equal(sv.credits, 0);
  assert.equal(sv.upgrades.dmg, 5); assert.equal(sv.upgrades.hp, 0);
  assert.equal(sv.ranks[3], 'S'); assert.equal(sv.ranks[4], undefined);
  assert.equal(sv.settings.volume, 1); assert.equal(sv.settings.sens, 1); assert.equal(sv.settings.ps2, true);
  assert.equal(sanitizeSaveData(null, dflt, 16).unlocked, 1);
  assert.equal(sanitizeSaveData('junk', dflt, 16).credits, 0);
  const b = makeBody(NaN, 5, NaN, { vx: 1e9, vy: -1e9 }); // poisoned body must heal, not explode
  stepBody(b, 0.016, 0);
  assert.ok(Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz));
  assert.ok(Math.abs(b.vy) <= 80 && Math.abs(b.vx) <= 80);
  assert.equal(enemyHp('bogus-kind', NaN), 30);
  assert.equal(formatTime(NaN), '0:00');
  // district enemy variants: tempo/stats differ, rolls stay in their districts
  assert.equal(variantFor(2, 'drone', 0.1), 'hunter');
  assert.equal(variantFor(2, 'drone', 0.9), 'drone');
  assert.equal(variantFor(1, 'walker', 0.1), 'siege');
  assert.equal(variantFor(1, 'walker', 0.9), 'walker');
  assert.equal(variantFor(0, 'drone', 0.01), 'drone');
  assert.equal(variantFor(2, 'turret', 0.01), 'turret');
  assert.ok(ENEMIES.hunter.speed > ENEMIES.drone.speed && ENEMIES.hunter.hp < ENEMIES.drone.hp, 'hunter: faster, fragile');
  assert.ok(ENEMIES.siege.hp > ENEMIES.walker.hp && ENEMIES.siege.speed < ENEMIES.walker.speed, 'siege: tanky, slow');
}
console.log('hardening tests passed');

// Exercise the same fixed-step flight model used by the browser and WebView.
import { Crossing } from '../src/crossing.js';
for (const route of [0,8]) {
  assert.ok(MISSIONS[route].phases.some(p=>p.type==='crossing'));
  for (const fps of [30,60,120]) {
    const flight=new Crossing(route);
    for (let i=0;i<25*fps&&!flight.done;i++){
      const gate=flight.gates.find(g=>g.s>flight.s)||flight.gates.at(-1);
      const x=Math.tanh(gate.x-flight.x-.2*flight.vx);
      const y=Math.tanh(gate.y-flight.y-.2*flight.vy);
      flight.advance(1/fps,x,y,true,false);
    }
    assert.equal(flight.captured,9);
    assert.equal(flight.kills,8);
    assert.ok(flight.won&&flight.hull>0);
  }
}
const boosted=new Crossing();
boosted.advance(.05,0,0,false,true);
assert.ok(boosted.speed>24 && boosted.cells<75);
const before=boosted.hull;
boosted.damage(15);
assert.equal(boosted.hull,before);
boosted.advance(.8,0,0,false,false);
boosted.damage(15);
assert.equal(boosted.hull,before-15);
const missed=new Crossing();
for(let i=0;i<600&&!missed.done;i++)missed.advance(.05,1,1,false,false);
assert.ok(missed.done&&!missed.won);
console.log('Kestrel flight tests passed');

// ---- Storyboard variety, Grav Race, Dogfight, Escort, Auto-lock & Mobile FOV ----
{
  const flightModes = new Set();
  const biomes = new Set();
  MISSIONS.forEach((m, i) => {
    assert.ok(typeof m.type === 'string' && m.type.length > 0, `mission ${i} needs type badge`);
    biomes.add(m.biome);
    m.phases.forEach((p) => { if (p.type === 'crossing') flightModes.add(p.mode || 'transit'); });
  });
  assert.ok(flightModes.has('race') && flightModes.has('dogfight') && flightModes.has('escort') && flightModes.has('transit'),
    'campaign must include race, dogfight, escort, and transit flight modes');
  assert.ok(biomes.size >= 4, 'campaign must span at least 4 distinct biomes');

  // Grav Race: 3 AI rivals, slingshot boost, homing missile stun
  const race = new Crossing(0, { mode: 'race', biome: 0 });
  assert.equal(race.rivals.length, 3);
  assert.equal(race.totalRacers, 4);
  assert.equal(race.wells.length, 5);
  const w0 = race.wells[0];
  race.s = w0.s - 2; race.x = w0.x + 11; race.y = w0.y;
  race.advance(0.1, 0, 0, false, false);
  assert.ok(race.slingshotChain >= 1 && race.slingshotTimer > 0 && race.slingshotSpeed > 0, 'moon slingshot triggers surge');
  const rv = race.rivals[0];
  rv.s = race.s + 28; rv.x = race.x; rv.y = race.y;
  race.updateAutoLock();
  assert.ok(race.lockedTargets.length >= 1, 'race auto-lock detects rival/threat ahead');
  assert.ok(race.fireSalvo(), 'race fires homing missile salvo');

  // Dogfight: auto-lock multiple targets, Ace spawns, missiles deal 3x damage
  const df = new Crossing(4, { mode: 'dogfight', biome: 1 });
  assert.ok(df.raiders.some((r) => r.kind === 'ace'), 'dogfight includes Ace commander');
  df.raiders[0].s = df.s + 30; df.raiders[0].x = df.x; df.raiders[0].y = df.y;
  df.raiders[1].s = df.s + 42; df.raiders[1].x = df.x + 4; df.raiders[1].y = df.y;
  df.updateAutoLock();
  assert.ok(df.lockedTargets.length >= 2, 'dogfight auto-locks multiple targets');
  assert.ok(df.fireSalvo(), 'dogfight fires multi-lock salvo');
  assert.ok(df.bolts.some((b) => b.homing && b.dmg >= 3), 'homing missiles spawned with 3 dmg');

  // Convoy Escort: ring heals escort, mine damages escort
  const esc = new Crossing(2, { mode: 'escort', biome: 0 });
  esc.escortHp = 70;
  const g0 = esc.gates[0];
  esc.s = g0.s - 1; esc.x = g0.x; esc.y = g0.y;
  esc.advance(0.15, 0, 0, false, false);
  assert.ok(esc.escortHp > 70, 'capturing gate restores convoy shields');

  // Mobile portrait adaptive FOV
  const { adaptiveFov } = await import('../src/shoulder.js');
  assert.equal(adaptiveFov(70, 16 / 9), 70, 'landscape FOV unchanged');
  const portFov = adaptiveFov(70, 390 / 844);
  assert.ok(portFov > 75 && portFov <= 92, `portrait FOV widens safely (${portFov.toFixed(1)})`);
}
console.log('Storyboard, Grav Race, Dogfight, Escort, Auto-lock & Mobile FOV tests passed');

// ---- M7: HUD labels, save choices, story metadata, centripetal gravity, audio ducking & contracts ----
{
  // 1. Pure HUD helpers + choices sanitization (maxUnlocked = 18)
  assert.equal(hostilesLabel(-2), '');
  assert.equal(hostilesLabel(0), '');
  assert.equal(hostilesLabel(1), '1 hostile remains');
  assert.equal(hostilesLabel(2), '2 hostiles remain');
  assert.equal(hostilesLabel(6), '6 hostiles remain');
  assert.equal(formatRankBonus('A', 180), 'A-Rank Bonus: +180 Salvage');
  assert.equal(formatRankBonus('s', 300), 'S-Rank Bonus: +300 Salvage');

  const dflt18 = {
    unlocked: 1, credits: 0,
    upgrades: { dmg: 0, hp: 0, jet: 0, heavy: 0, speed: 0, magnet: 0 },
    ranks: {}, best: {}, choices: {},
    settings: { volume: 0.64, music: 0.36, fx: 0.73, helmet: false, gyro: 0, claw: false, sens: 1, assist: true, autoLock: true, invert: false, shake: true, shadows: true, ps2: false, scan: false, bloom: true, grade: true },
    started: false,
  };
  const sv18 = sanitizeSaveData({
    unlocked: 18,
    choices: {
      ch03_shuttle: 'saved_shuttle',
      ch14_choir: 'archived_choir',
      'BAD-KEY!': 'ok',
      ch04_chart: 42,
      ch05_timestamp: 'bad value!',
    },
  }, dflt18, 18);
  assert.equal(sv18.unlocked, 18, 'maxUnlocked = 18 preserved');
  assert.deepEqual(sv18.choices, { ch03_shuttle: 'saved_shuttle', ch14_choir: 'archived_choir' },
    'choices sanitization keeps valid keys/flags and drops invalid keys/types');

  // 2. Story live choices (M03, M04, M05, M14), gravPads, disruption & choiceReactions
  for (const [idx, expectedId] of [[2, 'ch03_shuttle'], [3, 'ch04_chart'], [4, 'ch05_timestamp'], [13, 'ch14_choir']]) {
    const m = MISSIONS[idx];
    assert.ok(m.choice && m.choice.id === expectedId, `mission ${idx + 1} choice id ${expectedId}`);
    assert.ok(Number.isInteger(m.choice.phaseIdx) && m.choice.phaseIdx >= 0 && m.choice.phaseIdx < m.phases.length);
    assert.ok(Math.hypot(m.choice.zoneA[0], m.choice.zoneA[1]) <= 58, `mission ${idx + 1} zoneA inside arena`);
    assert.ok(Math.hypot(m.choice.zoneB[0], m.choice.zoneB[1]) <= 58, `mission ${idx + 1} zoneB inside arena`);
    assert.ok(['A', 'B'].includes(m.choice.defaultBranch) && m.choice.timeoutSec > 0);
    assert.ok(m.disruption && m.disruption.intervalSec > 0, `mission ${idx + 1} disruption scripted`);
  }
  for (const idx of [3, 4]) {
    assert.ok(Array.isArray(MISSIONS[idx].gravPads) && MISSIONS[idx].gravPads.length >= 3, `mission ${idx + 1} gravPads non-empty`);
  }
  MISSIONS.forEach((m, idx) => {
    if (m.gravPads) for (const [x, z, dx, dz] of m.gravPads) {
      assert.ok(Math.hypot(x, z) <= 58, `mission ${idx + 1} gravPad inside arena`);
      assert.ok(Number.isFinite(dx) && Number.isFinite(dz) && Math.hypot(dx, dz) > 0.1, `mission ${idx + 1} gravPad dir valid`);
    }
  });
  assert.ok(MISSIONS[3].choiceReactions?.ch03_shuttle?.saved_shuttle, 'M04 reacts to M03 choice');
  assert.ok(MISSIONS[4].choiceReactions?.ch04_chart?.kept_old_branch, 'M05 reacts to M04 choice');
  assert.ok(MISSIONS[13].choiceReactions?.ch05_timestamp?.broadcast_raw, 'M14 reacts to M05 choice');
  assert.ok(MISSIONS[17].choiceReactions?.ch03_shuttle && MISSIONS[17].choiceReactions?.ch14_choir, 'M18 reacts to campaign choices');

  // 3. Centripetal gravity well deflection + Oberth burst + outward cushion across race/dogfight/escort
  for (const mode of ['race', 'dogfight', 'escort']) {
    const sim = new Crossing(0, { mode, biome: 0 });
    const w = sim.wells[0];
    const startSpeed = sim.speed;
    sim.s = w.s - 10;
    sim.x = w.x + 8.5;
    sim.y = w.y;
    sim.vx = 0; sim.vy = 0;
    for (let i = 0; i < 45; i++) sim.advance(1 / 60, 0, 0, false, false);
    assert.ok(w.bendRad >= 0.314, `${mode}: orbital bend >= 18deg (${w.bendRad.toFixed(3)})`);
    assert.ok(sim.slingshotChain >= 1 && sim.slingshotTimer > 0 && sim.slingshotSpeed > 0, `${mode}: Oberth burst triggered`);
    assert.ok(sim.events.includes('slingshot'), `${mode}: slingshot audio event emitted`);
    assert.ok(sim.speed >= startSpeed, `${mode}: forward speed preserved/boosted (${sim.speed.toFixed(2)} >= ${startSpeed})`);

    // Outward repulsion cushion near w.r + 2.2 prevents moon clipping/stalling
    const cush = new Crossing(0, { mode, biome: 0 });
    const cw = cush.wells[0];
    cush.s = cw.s;
    const radialDir = cw.x > 0 ? -1 : 1;
    cush.x = cw.x + radialDir * (cw.r + 1.0);
    cush.y = cw.y;
    cush.vx = 0; cush.vy = 0;
    cush.advance(1 / 30, 0, 0, false, false);
    assert.ok(cush.vx * radialDir > 0, `${mode}: outward cushion pushes radially away from moon (vx=${cush.vx.toFixed(2)})`);
  }

  // 4. Audio radio ducking, squelch & zero chiptune square arps in _scheduleStep
  const { GameAudio } = await import('../src/audio.js');
  const au = new GameAudio();
  au.setRadioDuck(true);
  assert.equal(au._radioDuckActive, true);
  assert.ok(au._radioDuck > 0 && au._radioDuck <= 0.5, 'radio duck attenuates bus (~-7.5 dB)');
  au.setRadioDuck(false);
  assert.equal(au._radioDuckActive, false);
  assert.equal(au._radioDuck, 1);
  au.sfx('radioOn');
  au.sfx('radioOff');
  const audioSrc = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  const stepIdx = audioSrc.indexOf('_scheduleStep(');
  assert.ok(stepIdx > 0, '_scheduleStep present in audio.js');
  const stepEnd = audioSrc.indexOf('\n  }', stepIdx);
  const stepBody = audioSrc.slice(stepIdx, stepEnd);
  assert.ok(!/['"]square['"]/.test(stepBody), '_scheduleStep contains no harsh square chiptune oscillator calls');

  // 5. Structural / DOM-contract checks across index.html, style.css, and game.js
  const htmlSrc = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['waveBadge', 'reticleHeat', 'hitArcLayer', 'enemyEdgeArrow', 'meleePrompt', 'choiceHud', 'btnResShop']) {
    assert.ok(htmlSrc.includes(`id="${id}"`), `index.html contains #${id}`);
  }
  const cssSrc = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(cssSrc.includes('env(safe-area-inset-top)') && cssSrc.includes('env(safe-area-inset-bottom)'), 'style.css uses env(safe-area-inset-*)');
  assert.ok(!/#bottomLeft\s*\{[^}]*left:\s*155px/.test(cssSrc), 'landscape #bottomLeft left:155px overlap removed');
  assert.ok(cssSrc.includes('rgba(15, 23, 42, 0.85)'), '#radioBox slate 0.85 backing present');

  const gSrc = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.ok(gSrc.includes('spawnGraceT'), 'game.js tracks spawnGraceT');
  assert.ok(gSrc.includes('new T.Timer()'), 'game.js uses THREE.Timer');
  assert.ok(gSrc.includes('Math.min(window.devicePixelRatio || 1, 1.5)'), 'game.js caps DPR at 1.5');
  assert.ok(gSrc.includes('window.innerWidth / 2') && gSrc.includes('window.innerHeight / 2'), 'game.js sizes bloom at half resolution');
  assert.ok(gSrc.includes('setRadioDuck'), 'game.js wires audio.setRadioDuck');
}
console.log('M7 HUD labels, choices, centripetal gravity, audio ducking & DOM-contract tests passed');
