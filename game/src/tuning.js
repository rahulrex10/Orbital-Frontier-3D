// Pure tuning helpers + upgrade/rank rules. No DOM, no three.js — node-testable.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const TAU = Math.PI * 2;

export function angleLerp(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}
export function angleDelta(a, b) {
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
  hp:     { name: 'Plating',         desc: '+20 max hull per level',            max: 5, base: 120, growth: 1.65 },
  jet:    { name: 'Jetpack Cells',   desc: '+dash charge, faster recharge',     max: 5, base: 140, growth: 1.7 },
  heavy:  { name: 'Pulse Cannon',    desc: '+25% heavy-shot damage & radius',   max: 5, base: 160, growth: 1.75 },
  speed:  { name: 'Servo Legs',      desc: '+6% move speed, lower dash cooldown', max: 5, base: 110, growth: 1.6 },
  magnet: { name: 'Salvage Magnet',  desc: 'Wider pickup tractor radius',       max: 5, base: 90,  growth: 1.55 },
};
export function upgradeCost(track, level) {
  const u = UPGRADES[track];
  if (!u || level >= u.max) return Infinity;
  return Math.round(u.base * Math.pow(u.growth, level) / 5) * 5;
}
export function playerStats(save) {
  const u = (k) => clamp((save.upgrades && save.upgrades[k]) || 0, 0, 5);
  return {
    maxHp: 100 + 20 * u('hp'),
    blasterDmg: 9 * (1 + 0.15 * u('dmg')),
    fireRate: 8 + 0.5 * u('dmg'),
    maxEnergy: 100 + 20 * u('jet'),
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
  brute:  { hp: 650, speed: 2.6, dmg: 22, score: 1500, credits: 90, radius: 1.7, height: 4.2 },
  boss:   { hp: 1250, speed: 2.8, dmg: 26, score: 4000, credits: 260, radius: 2.0, height: 5.0 },
};
export function enemyHp(kind, missionIndex) {
  const b = ENEMIES[kind].hp;
  return Math.round(b * (1 + missionIndex * 0.09));
}
// Damage falloff with range for the blaster (full up close, 60% at 45m).
export function falloff(dist) {
  if (dist <= 18) return 1;
  if (dist >= 48) return 0.6;
  return 1 - 0.4 * ((dist - 18) / 30);
}
// Motion-blur (afterimage) amount: speed-proportional streaking that ramps
// up past sprint speed, full during dashes, strong on boost launches.
export function speedBlurDamp(speed, { dashing = false, boost = 0 } = {}) {
  let d = 0;
  if (speed > 9) d = Math.min(0.45, (speed - 9) * 0.03);
  if (dashing) d = Math.max(d, 0.9);
  if (boost > 8.5) d = Math.max(d, 0.8);
  return Math.min(0.92, d);
}
export function formatTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
