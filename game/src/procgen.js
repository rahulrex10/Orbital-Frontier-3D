// Pure deterministic procedural-generation helpers (zero DOM / Three.js).
// Same seed reproduces the same sequences across JS runtimes and versions.

const MASK64 = (1n << 64n) - 1n;

export class SplitMix64 {
  constructor(seed = 0) {
    this.state = BigInt.asUintN(64, typeof seed === 'bigint' ? seed : BigInt(Math.trunc(Number(seed) || 0)));
  }

  nextU64() {
    this.state = (this.state + 0x9E3779B97F4A7C15n) & MASK64;
    let z = this.state;
    z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & MASK64;
    z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & MASK64;
    return z ^ (z >> 31n);
  }

  // Uniform integer in [0, n) without modulo bias.
  below(n) {
    const count = Math.trunc(Number(n));
    if (!Number.isFinite(count) || count <= 0) throw new RangeError('SplitMix64.below requires n > 0');
    const bn = BigInt(count);
    const limit = MASK64 - ((MASK64 + 1n) % bn);
    let x = this.nextU64();
    while (x > limit) x = this.nextU64();
    return Number(x % bn);
  }

  // Uniform float in [0, 1) using the top 53 bits.
  float() {
    return Number(this.nextU64() >> 11n) / 9007199254740992;
  }

  range(min, max) {
    return min + this.float() * (max - min);
  }

  fork(label) {
    return new SplitMix64(childSeed(this.state, label));
  }
}

// FNV-1a 64-bit derived seed so adding rolls in one system never shifts another.
export function childSeed(parentSeed, label = '') {
  let h = 0xCBF29CE484222325n ^ BigInt.asUintN(64, typeof parentSeed === 'bigint' ? parentSeed : BigInt(Math.trunc(Number(parentSeed) || 0)));
  const str = String(label);
  for (let i = 0; i < str.length; i++) {
    h ^= BigInt(str.charCodeAt(i));
    h = (h * 0x100000001B3n) & MASK64;
  }
  return h;
}

// Relative-weight random draw with safe float-boundary fallback.
export function weightedPick(rng, table) {
  if (!Array.isArray(table) || table.length === 0) return null;
  let total = 0;
  for (const [, w] of table) if (Number.isFinite(w) && w > 0) total += w;
  if (!(total > 0)) return null;
  const roll = (typeof rng === 'function' ? rng() : rng.float()) * total;
  let upto = 0;
  for (const [item, w] of table) {
    if (!(Number.isFinite(w) && w > 0)) continue;
    upto += w;
    if (roll < upto) return item;
  }
  for (let i = table.length - 1; i >= 0; i--) {
    if (Number.isFinite(table[i][1]) && table[i][1] > 0) return table[i][0];
  }
  return null;
}

// Streak-free shuffle bag avoiding immediate repeats across consecutive draws.
export class ShuffleBag {
  constructor(items, rng = Math.random) {
    if (!Array.isArray(items) || items.length === 0) throw new RangeError('ShuffleBag requires non-empty items');
    this.items = [...items];
    this.rng = rng;
    this.bag = [];
    this.last = undefined;
  }

  _rand(n) {
    if (typeof this.rng === 'function') return Math.floor(this.rng() * n) % n;
    return this.rng.below(n);
  }

  _refill() {
    this.bag = [...this.items];
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = this._rand(i + 1);
      [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
    }
    if (this.bag.length > 1 && this.bag[this.bag.length - 1] === this.last) {
      [this.bag[0], this.bag[this.bag.length - 1]] = [this.bag[this.bag.length - 1], this.bag[0]];
    }
  }

  next() {
    if (!this.bag.length) this._refill();
    const pick = this.bag.pop();
    this.last = pick;
    return pick;
  }
}

// Validates spawn safety and reachability to every target on a GridNav instance.
export function validateArenaLayout(nav, spawn, targets = [], agentR = 0.8) {
  const issues = [];
  if (!nav || !spawn || !Number.isFinite(spawn.x) || !Number.isFinite(spawn.z)) {
    return { ok: false, issues: ['invalid-spawn'], reachable: [] };
  }
  if (nav.clearance(spawn.x, spawn.z) < agentR - 0.05) issues.push('spawn-blocked');
  const reachable = [];
  for (let idx = 0; idx < targets.length; idx++) {
    const t = targets[idx];
    if (!t || !Number.isFinite(t.x) || !Number.isFinite(t.z)) {
      issues.push(`target-${idx}-invalid`);
      reachable.push(false);
      continue;
    }
    const ok = typeof nav.isReachable === 'function'
      ? nav.isReachable(spawn.x, spawn.z, t.x, t.z, agentR)
      : !!nav.findPath(spawn.x, spawn.z, t.x, t.z, agentR);
    if (!ok) issues.push(`target-${idx}-unreachable`);
    reachable.push(ok);
  }
  return { ok: issues.length === 0, issues, reachable };
}
