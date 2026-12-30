// Pure tuning helpers + upgrade/rank rules. No DOM, no three.js — node-testable.
// NaN/Infinity firewall: a single poisoned value (corrupt save, bad touch
// delta, div-by-zero in a collider) must never propagate into game state.
export const finite = (v, fb = 0) => (typeof v === 'number' && Number.isFinite(v)) ? v : fb;
export const clamp = (v, a, b) => { v = finite(v, a); return v < a ? a : v > b ? b : v; };
export const lerp = (a, b, t) => finite(a) + (finite(b) - finite(a)) * clamp(finite(t), 0, 1);
export const damp = (a, b, lambda, dt) => {
  a = finite(a); b = finite(b); lambda = finite(lambda, 0); dt = clamp(finite(dt), 0, 0.25);
  if (dt <= 0 || lambda <= 0) return a;
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
};
export const TAU = Math.PI * 2;

export function angleLerp(a, b, t) {
  a = finite(a); b = finite(b); t = clamp(finite(t), 0, 1);
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}
export function angleDelta(a, b) {
  a = finite(a); b = finite(b);
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
// Deterministic RNG for arena layout / scatter (stable across reloads).
export function mulberry(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const randRange = (rng, a, b) => a + rng() * (b - a);

// ---- Player stats derived from upgrade levels (0..5 each) ------------------
export const UPGRADES = {
  dmg:    { name: 'Blaster Power',   desc: '+15% bolt damage per level',        max: 5, base: 120, growth: 1.65 },
  hp:     { name: 'Plating',         desc: '+20 max hull and +8 Ward per level',  max: 5, base: 120, growth: 1.65 },
  jet:    { name: 'Jetpack Cells',   desc: '+dash charge, faster recharge',     max: 5, base: 140, growth: 1.7 },
  heavy:  { name: 'Pulse Cannon',    desc: '+25% heavy damage & radius, +9% skill damage', max: 5, base: 160, growth: 1.75 },
  speed:  { name: 'Servo Legs',      desc: '+6% move speed, lower dash cooldown', max: 5, base: 110, growth: 1.6 },
  magnet: { name: 'Salvage Magnet',  desc: 'Wider pickup tractor radius',       max: 5, base: 90,  growth: 1.55 },
};
export function upgradeCost(track, level) {
  const u = UPGRADES[track];
  if (!u || level >= u.max) return Infinity;
  return Math.round(u.base * Math.pow(u.growth, level) / 5) * 5;
}
// Lore-archive milestones (Hangar): one-time salvage grants per shard-count
// tier; the top tier's Archivist Sigil permanently boosts hull + energy.
export const SHARD_TIERS = [
  { shards: 3, credits: 150, name: 'Echo Listener' },
  { shards: 6, credits: 300, name: 'Relic Runner' },
  { shards: 10, credits: 500, name: 'Archive Hand' },
  { shards: 15, credits: 800, name: 'Shard Shepherd' },
  { shards: 24, credits: 1500, name: 'Archivist Sigil', sigil: true },
];
export function playerStats(save) {
  save = save && typeof save === 'object' ? save : {};
  const u = (k) => clamp(Math.round(finite(save.upgrades && save.upgrades[k])), 0, 5);
  const sigil = Array.isArray(save.shardRewards) && save.shardRewards.includes(SHARD_TIERS.length - 1);
  return {
    maxHp: 100 + 20 * u('hp') + (sigil ? 25 : 0),
    blasterDmg: 9 * (1 + 0.15 * u('dmg')),
    fireRate: 8 + 0.5 * u('dmg'),
    maxEnergy: 100 + 20 * u('jet') + (sigil ? 15 : 0),
    dashCharges: 1 + (u('jet') >= 3 ? 1 : 0) + (u('jet') >= 5 ? 1 : 0),
    dashRecharge: Math.max(0.55, 1.25 - 0.13 * u('jet') - 0.06 * u('speed')),
    heavyDmg: 70 * (1 + 0.25 * u('heavy')),
    heavyRadius: 4.2 * (1 + 0.08 * u('heavy')),
    speedMul: 1 + 0.06 * u('speed'),
    magnetR: 3.2 + 1.1 * u('magnet'),
  };
}

// ---- Mission rank: S / A / B / C from score, time, deaths, accuracy --------
export function missionRank({ score, timeSec, deaths, accuracy, damageTaken }) {
  let pts = 0;
  pts += clamp(score / 6000, 0, 3);                 // up to 3 pts from score
  pts += accuracy >= 0.55 ? 2 : accuracy >= 0.4 ? 1.4 : accuracy >= 0.25 ? 0.8 : 0.3;
  pts += deaths === 0 ? 2 : deaths === 1 ? 1.2 : deaths === 2 ? 0.5 : 0;
  pts += timeSec <= 240 ? 2 : timeSec <= 360 ? 1.4 : timeSec <= 540 ? 0.8 : 0.3;
  pts += damageTaken <= 60 ? 1 : damageTaken <= 160 ? 0.6 : damageTaken <= 320 ? 0.3 : 0;
  const total = pts; // max 10
  return total >= 8.5 ? 'S' : total >= 6.8 ? 'A' : total >= 4.8 ? 'B' : 'C';
}
export const RANK_BONUS = { S: 300, A: 180, B: 90, C: 40 };

// Enemy base stats. hpMul scales with mission index.
export const ENEMIES = {
  drone:  { hp: 30,  speed: 5.2, dmg: 7,  score: 100, credits: 6,  radius: 0.7, height: 1.6 },
  walker: { hp: 95,  speed: 3.4, dmg: 13, score: 250, credits: 14, radius: 1.0, height: 2.4 },
  turret: { hp: 65,  speed: 0,   dmg: 9,  score: 200, credits: 12, radius: 0.8, height: 2.2 },
  // district variants (same rigs, different tempo — see variantFor)
  hunter: { hp: 22,  speed: 7.2, dmg: 6,  score: 120, credits: 8,  radius: 0.7, height: 1.6 },
  siege:  { hp: 170, speed: 2.5, dmg: 18, score: 350, credits: 20, radius: 1.05, height: 2.4 },
  brute:  { hp: 650, speed: 2.6, dmg: 22, score: 1500, credits: 90, radius: 1.7, height: 4.2 },
  boss:   { hp: 1250, speed: 2.8, dmg: 26, score: 4000, credits: 260, radius: 2.0, height: 5.0 },
};
export function enemyHp(kind, missionIndex) {
  const base = ENEMIES[kind];
  const b = base ? base.hp : 30; // unknown kind must never throw mid-spawn
  const i = clamp(finite(missionIndex), 0, 40);
  return Math.max(1, Math.round(b * (1 + i * 0.09)));
}
// Progressive threat curve (the "toughens as you progress" ramp): damage,
// speed and fire-rate pressure grow with mission index but are all capped so
// late missions stay beatable with maxed upgrades — hard, never impossible.
export function threatForMission(missionIndex) {
  const i = clamp(finite(missionIndex), 0, 40);
  return {
    dmgMul: 1 + Math.min(0.38, i * 0.024),
    speedMul: 1 + Math.min(0.14, i * 0.009),
    aggression: 1 + Math.min(0.32, i * 0.02),
    eliteChance: i < 6 ? 0 : Math.min(0.24, 0.05 + (i - 6) * 0.016),
  };
}
// District enemy variants, rolled per spawn: Lumen drones may roll fast
// Hunters, Nocturne walkers may roll tanky Sieges — variety without new rigs.
export function variantFor(district, kind, roll = 0.5) {
  roll = finite(roll, 0.5);
  if (district === 2 && kind === 'drone' && roll < 0.3) return 'hunter';
  if (district === 1 && kind === 'walker' && roll < 0.3) return 'siege';
  return kind;
}
const SAFE_CHOICE_RE = /^[a-z0-9_]{1,32}$/;
const MAX_CHOICES = 64;
const DEFAULT_SAVE_FALLBACK = {
  unlocked: 1, credits: 0,
  upgrades: { dmg: 0, hp: 0, jet: 0, heavy: 0, speed: 0, magnet: 0 },
  ranks: {}, best: {}, choices: {},
  shards: [], explored: {}, shardRewards: [], mini: { stashes: {}, talks: {}, done: {} },
  settings: { volume: 0.64, music: 0.36, fx: 0.73, helmet: false, gyro: 0, claw: false, sens: 1, assist: true, autoLock: true, autoFire: false, invert: false, shake: true, shadows: true, ps2: false, scan: false, bloom: false, grade: true },
  started: false,
};

// Validate untrusted save JSON into a known-good shape (corrupt/old saves
// fall back per-field instead of crashing boot or poisoning stats with NaN).
export function sanitizeSaveData(raw, dflt = DEFAULT_SAVE_FALLBACK, maxUnlocked = 16) {
  if (typeof dflt === 'number') { maxUnlocked = dflt; dflt = DEFAULT_SAVE_FALLBACK; }
  const base = (dflt && typeof dflt === 'object') ? dflt : DEFAULT_SAVE_FALLBACK;
  const out = JSON.parse(JSON.stringify(base));
  const cleanChoices = {};
  const mergeChoices = (src) => {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    for (const [k, v] of Object.entries(src)) {
      if (Object.keys(cleanChoices).length >= MAX_CHOICES) break;
      if (typeof k === 'string' && SAFE_CHOICE_RE.test(k) && typeof v === 'string' && SAFE_CHOICE_RE.test(v)) {
        cleanChoices[k] = v;
      }
    }
  };
  mergeChoices(out.choices);
  out.choices = cleanChoices;
  // Exploration progress: lore-shard ids ("d{district}-{n}", max 18) and the
  // set of districts ever visited in Explore mode — both untrusted input.
  const cleanShards = (v) => {
    const cleaned = [], seen = new Set();
    if (Array.isArray(v)) for (const s of v) {
      if (typeof s === 'string' && /^d[012]-\d{1,2}$/.test(s) && !seen.has(s) && cleaned.length < 27) { seen.add(s); cleaned.push(s); }
    }
    return cleaned;
  };
  const cleanExplored = (v) => {
    const cleaned = {};
    if (v && typeof v === 'object') for (const k of ['0', '1', '2']) if (v[k] === true) cleaned[k] = true;
    return cleaned;
  };
  // Hangar shard-tier claims (tier indices) + Explore mini-objective state.
  const cleanShardRewards = (v) => {
    const cleaned = [], seen = new Set();
    if (Array.isArray(v)) for (const n of v) {
      const i = Math.round(finite(n, -1));
      if (i >= 0 && i < SHARD_TIERS.length && !seen.has(i) && cleaned.length < SHARD_TIERS.length) { seen.add(i); cleaned.push(i); }
    }
    return cleaned;
  };
  const cleanCountMap = (v) => {
    const cleaned = {};
    if (v && typeof v === 'object') for (const k of ['0', '1', '2']) {
      const n = Math.round(finite(v[k], 0));
      if (n > 0) cleaned[k] = clamp(n, 1, 99);
    }
    return cleaned;
  };
  const cleanMini = (v) => {
    const src = v && typeof v === 'object' ? v : {};
    const done = {};
    if (src.done && typeof src.done === 'object') for (const k of ['0', '1', '2']) {
      const ids = [], seen = new Set();
      if (Array.isArray(src.done[k])) for (const id of src.done[k]) {
        if (typeof id === 'string' && /^[a-z]{1,12}$/.test(id) && !seen.has(id) && ids.length < 8) { seen.add(id); ids.push(id); }
      }
      if (ids.length) done[k] = ids;
    }
    return { stashes: cleanCountMap(src.stashes), talks: cleanCountMap(src.talks), done };
  };
  out.shards = cleanShards(out.shards);
  out.explored = cleanExplored(out.explored);
  out.shardRewards = cleanShardRewards(out.shardRewards);
  out.mini = cleanMini(out.mini);
  if (!raw || typeof raw !== 'object') return out;
  out.shards = cleanShards(raw.shards);
  out.explored = cleanExplored(raw.explored);
  out.shardRewards = cleanShardRewards(raw.shardRewards);
  out.mini = cleanMini(raw.mini);
  out.unlocked = clamp(Math.round(finite(raw.unlocked, 1)), 1, Math.max(1, Math.floor(finite(maxUnlocked, 16))));
  out.credits = clamp(Math.floor(finite(raw.credits)), 0, 999999);
  out.started = raw.started === true;
  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const k of Object.keys(UPGRADES)) out.upgrades[k] = clamp(Math.round(finite(raw.upgrades[k])), 0, UPGRADES[k].max);
  }
  if (raw.ranks && typeof raw.ranks === 'object') {
    for (const [k, v] of Object.entries(raw.ranks)) if (['S', 'A', 'B', 'C'].includes(v)) out.ranks[k] = v;
  }
  if (raw.best && typeof raw.best === 'object') {
    for (const [k, v] of Object.entries(raw.best)) { const n = finite(v); if (n > 0) out.best[k] = Math.floor(n); }
  }
  mergeChoices(raw.choices);
  if (raw.settings && typeof raw.settings === 'object') {
    const s = raw.settings, d = out.settings;
    s.volume !== undefined && (d.volume = clamp(finite(s.volume, d.volume), 0, 1));
    s.music !== undefined && (d.music = clamp(finite(s.music, d.music), 0, 1));
    s.sens !== undefined && (d.sens = clamp(finite(s.sens, d.sens), 0.2, 2.5));
    if(Number.isFinite(s.fx))d.fx=clamp(s.fx,0,1);
    if([0,1,2].includes(s.gyro))d.gyro=s.gyro;
    for (const k of ['helmet','claw','assist','autoLock','autoFire', 'invert', 'shake', 'shadows', 'ps2', 'scan', 'bloom', 'grade']) {
      if (typeof s[k] === 'boolean') d[k] = s[k];
    }
  }
  return out;
}
export function hostilesLabel(n) {
  const count = Math.floor(finite(n, 0));
  if (count <= 0) return '';
  return count === 1 ? '1 hostile remains' : `${count} hostiles remain`;
}
export function formatRankBonus(rank, bonus) {
  const r = (typeof rank === 'string' && rank.trim()) ? rank.trim().toUpperCase() : 'C';
  const b = Math.max(0, Math.round(finite(bonus, 0)));
  return `${r}-Rank Bonus: +${b} Salvage`;
}
// Damage falloff with range for the blaster (full up close, 60% at 45m).
export function falloff(dist) {
  dist = finite(dist, 999);
  if (dist <= 18) return 1;
  if (dist >= 48) return 0.6;
  return 1 - 0.4 * ((dist - 18) / 30);
}
// Motion-blur (afterimage) amount: speed-proportional streaking that ramps
// up past sprint speed, full during dashes, strong on boost launches.
export function speedBlurDamp(speed, { dashing = false, boost = 0 } = {}) {
  speed = finite(speed); boost = finite(boost);
  let d = 0;
  if (speed > 9) d = Math.min(0.45, (speed - 9) * 0.03);
  if (dashing) d = Math.max(d, 0.9);
  if (boost > 8.5) d = Math.max(d, 0.8);
  return Math.min(0.92, d);
}
export function formatTime(sec) {
  sec = Math.max(0, finite(sec));
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
