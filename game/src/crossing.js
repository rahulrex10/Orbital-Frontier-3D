// Orbital flight, gravitational slingshot racing, dogfight & convoy escort.
// Positive s is distance along the course path. Lateral thrusters work against
// drag and softened gravity in a bounded 3D corridor. Pure JS, node-testable.
import { deployWing, advanceWing, withinSight } from './interceptWing.js';
import { applyFlightSector } from './flightSectors.js';
import { sphere } from './combat.js';
import { clamp, mulberry } from './tuning.js';
import {createEscortRelay} from './escortRelay.js';

export const FLIGHT_MODES = {
  transit: { label: 'KESTREL TRANSIT', length: 550, gates: 9 },
  race: { label: 'GRAV RACE', length: 1120, gates: 14 },
  dogfight: { label: 'DOGFIGHT', length: 980, gates: 10 },
  escort: { label: 'CONVOY ESCORT', length: 880, gates: 11 },
};

const RIVAL_NAMES = ['VEX', 'KAI', 'NYX'];
const RIVAL_COLORS = [0xff5e7e, 0x9b7cff, 0x5ee6a8];

export class Crossing {
  constructor(route = 0, opts = {}) {
    this.route = route;
    this.mode = opts.mode && FLIGHT_MODES[opts.mode] ? opts.mode : 'transit';
    this.biome = Number.isInteger(opts.biome) ? opts.biome : (route % 3);
    this.label = opts.label || FLIGHT_MODES[this.mode].label;
    this.rng = mulberry(711 + route * 97 + this.mode.length * 31);

    const cfg = FLIGHT_MODES[this.mode];
    this.courseLen = cfg.length;
    this.t = 0; this.x = 0; this.y = 0; this.s = 0;
    this.vx = 0; this.vy = 0;
    this.baseSpeed = this.mode === 'race' ? 36 : this.mode === 'dogfight' ? 28 : 24;
    this.maxBoostSpeed = this.mode === 'race' ? 70 : 54;
    this.speed = this.baseSpeed;
    this.boundX = this.mode === 'dogfight' ? 25 : this.mode === 'race' ? 23 : 20;
    this.boundY = this.mode === 'dogfight' ? 13 : this.mode === 'race' ? 12 : 11;

    this.hull = 100;
    this.maxHull = 100;
    this.cells = 100;
    this.boost = 0;
    this.fire = 0;
    this.missileCd = 0;
    this.hurt = 0;
    this.captured = 0;
    this.kills = 0;
    this.events = [];
    this.bursts = [];
    this.bolts = [];

    // Gravitational slingshot state
    this.slingshotTimer = 0;
    this.slingshotChain = 0;
    this.slingshotSpeed = 0;
    this.inWell = null;

    // Auto-lock state (detected continuously ahead)
    this.lockedTargets = [];
    this.primaryLock = null;
    this._prevLockId = null;

    // Race / Dogfight / Escort specific state
    this.rivals = [];
    this.place = 1;
    this.totalRacers = 1;
    this.escortHp = 100;
    this.escortMaxHp = 100;
    this.escortPos = { x: 0, y: 2, s: 28 };
    this.targetKills = this.mode === 'dogfight' ? 7 : 0;
    this.aceSpawned = false;
    this.lastPlace = 1;
    this.finishTime = 0;

    if (this.mode === 'transit') {
      // Legacy deterministic layout for training and routes outside the opening chapters
      this.gates = Array.from({ length: 9 }, (_, i) => ({
        s: 64 + i * 57,
        x: i ? 10 * Math.sin(i * 1.7 + route) : 0,
        y: i ? 5.5 * Math.cos(i * 1.2 + route) : 0,
        kind: 'ring',
      }));
      if (opts.campaign) applyFlightSector(this);
      this.wells = [
        { x: -18, y: 2, s: 148, r: 5.9, slingshotR: 15.5, strength: 4100, cooled: 0, bendRad: 0 },
        { x: 17, y: -4, s: 294, r: 5.9, slingshotR: 15.5, strength: 4100, cooled: 0, bendRad: 0 },
        { x: -14, y: 10, s: 431, r: 5.9, slingshotR: 15.5, strength: 4100, cooled: 0, bendRad: 0 },
      ];
      this.raiders = this.gates.slice(1).map((g, i) => ({
        id: 'r' + i, ...g, s: g.s - 21, life: 3, maxLife: 3, cool: 0, phase: i, kind: 'raider',
        vx: 0, vy: 0,
      }));
      this.mines = [[-12, 1, 53], [-16, 2, 57], [13, 0, 136], [-13, 1, 245], [14, 2, 379], [-14, 0, 491]]
        .map(([x, y, s], i) => ({ id: 'm' + i, x, y, s, alive: true, kind: 'mine' }));
      // Keep the survey leg focused on steering and gravity. Training
      // retains its original hazards. The three-ring threshold is unchanged.
      if (this.sector?.quiet) {
        this.raiders=[];
        this.mines=[];
      }
    } else if (this.mode === 'race') {
      const n = cfg.gates;
      this.gates = Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1);
        const s = 76 + i * ((this.courseLen - 120) / (n - 1));
        const x = i === 0 ? 0 : Math.sin(i * 1.15 + route * 0.8) * (11 + 4 * Math.sin(f * Math.PI));
        const y = i === 0 ? 0 : Math.cos(i * 0.92 + route * 1.3) * 6.2;
        return { s, x, y, kind: i === n - 1 ? 'finish' : i % 3 === 1 ? 'boost' : 'ring', taken: false };
      });
      if (opts.campaign) applyFlightSector(this);
      this.wells = Array.from({ length: 5 }, (_, i) => {
        const g = this.gates[Math.min(this.gates.length - 1, 1 + i * 2)];
        const side = i % 2 === 0 ? -1 : 1;
        return {
          x: clamp(g.x + side * 12.5, -20, 20),
          y: clamp(g.y + (i % 3 - 1) * 3.5, -9, 9),
          s: g.s + 26,
          r: 5.2,
          slingshotR: 18.5,
          strength: 5200,
          cooled: 0,
          bendRad: 0,
        };
      });
      // 3 AI rival racers competing on the gravity course
      this.totalRacers = 4;
      this.rivals = RIVAL_NAMES.map((name, i) => ({
        id: 'rv' + i,
        name,
        color: RIVAL_COLORS[i],
        s: 8 + i * 10,
        x: (i - 1) * 6.5,
        y: (i % 2 ? 2.2 : -1.5),
        vx: 0,
        vy: 0,
        speed: this.baseSpeed + 2.5 + i * 1.9,
        baseSpeed: this.baseSpeed + 2.2 + i * 1.8,
        stun: 0,
        life: 99,
        maxLife: 99,
        kind: 'rival',
        phase: i * 2.1,
      }));
      // Sparse tactical disruptor drones & mines near bends
      this.raiders = this.gates.slice(2, -1).filter((_, i) => i % 2 === 0).map((g, i) => ({
        id: 'r' + i, x: g.x + (i % 2 ? -8 : 8), y: g.y + 2, s: g.s - 28,
        life: 2, maxLife: 2, cool: 1.4, phase: i, kind: 'raider', vx: 0, vy: 0,
      }));
      this.mines = this.wells.map((w, i) => ({
        id: 'm' + i, x: clamp(w.x - Math.sign(w.x || 1) * 9, -18, 18), y: w.y, s: w.s - 18,
        alive: true, kind: 'mine',
      }));
    } else if (this.mode === 'dogfight') {
      const n = cfg.gates;
      this.gates = Array.from({ length: n }, (_, i) => ({
        s: 85 + i * ((this.courseLen - 140) / (n - 1)),
        x: i === 0 ? 0 : Math.sin(i * 1.45 + route) * 14,
        y: i === 0 ? 0 : Math.cos(i * 1.05 + route * 0.7) * 7,
        kind: i % 2 === 0 ? 'boost' : 'ring',
        taken: false,
      }));
      if (opts.campaign) applyFlightSector(this);
      this.wells = Array.from({ length: 4 }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (15 + (i % 3) * 2),
        y: (i % 3 - 1) * 5,
        s: 165 + i * 205,
        r: 5.6,
        slingshotR: 18,
        strength: 4700,
        cooled: 0,
        bendRad: 0,
      }));
      this.raiders = [];
      for (let i = 0; i < 12; i++) {
        const heavy = i % 3 === 2;
        this.raiders.push({
          id: 'd' + i,
          x: Math.sin(i * 2.1 + route) * 15,
          y: Math.cos(i * 1.7 + route) * 7.5,
          s: 78 + i * 68,
          life: heavy ? 5 : 3,
          maxLife: heavy ? 5 : 3,
          cool: 0.9 + (i % 3) * 0.45,
          phase: i * 1.3,
          kind: heavy ? 'heavy' : 'raider',
          vx: 0, vy: 0,
          baseX: Math.sin(i * 2.1 + route) * 14,
          baseY: Math.cos(i * 1.7 + route) * 7,
        });
      }
      // Squadron Ace mini-boss near the end of the sector
      this.raiders.push({
        id: 'ace0',
        x: 0, y: 2, s: this.courseLen - 170,
        life: 14, maxLife: 14, cool: 1.0, phase: 0,
        kind: 'ace', vx: 0, vy: 0, baseX: 0, baseY: 2,
      });
      this.mines = Array.from({ length: 8 }, (_, i) => ({
        id: 'm' + i,
        x: Math.cos(i * 2.3 + route) * 14,
        y: Math.sin(i * 1.8) * 6,
        s: 115 + i * 102,
        alive: true, kind: 'mine',
      }));
    } else { // escort
      const n = cfg.gates;
      this.gates = Array.from({ length: n }, (_, i) => ({
        s: 74 + i * ((this.courseLen - 120) / (n - 1)),
        x: i === 0 ? 0 : Math.sin(i * 1.2 + route) * 11,
        y: i === 0 ? 0 : Math.cos(i * 0.85 + route) * 5,
        kind: i === n - 1 ? 'finish' : 'ring',
        taken: false,
      }));
      if (opts.campaign) applyFlightSector(this);
      this.wells = Array.from({ length: 3 }, (_, i) => ({
        x: (i % 2 ? -1 : 1) * 17.5,
        y: (i - 1) * 4,
        s: 210 + i * 235,
        r: 5.7,
        slingshotR: 16.5,
        strength: 4200,
        cooled: 0,
        bendRad: 0,
      }));
      this.raiders = Array.from({ length: 11 }, (_, i) => ({
        id: 'e' + i,
        x: (i % 2 ? 1 : -1) * (10 + (i % 3) * 3.5),
        y: Math.cos(i * 1.5) * 6.5,
        s: 88 + i * 68,
        life: i % 4 === 3 ? 4 : 3,
        maxLife: i % 4 === 3 ? 4 : 3,
        cool: 1.0 + (i % 2) * 0.4,
        phase: i,
        kind: i % 4 === 3 ? 'heavy' : 'raider',
        vx: 0, vy: 0,
      }));
      this.mines = Array.from({ length: 8 }, (_, i) => ({
        id: 'm' + i,
        x: Math.sin(i * 1.9 + route) * 9,
        y: Math.cos(i * 1.2) * 4,
        s: 120 + i * 86,
        alive: true, kind: 'mine',
      }));
    }

    if(this.mode==='dogfight')deployWing(this);
    this.escortRelay=createEscortRelay(this,opts.escortRelay);
    this.step = 1 / 120;
    this.lag = 0;
    this.done = false;
    this.won = false;
  }

  damage(n) {
    if (this.hurt > 0 || this.boost > 0) return;
    this.hurt = 0.55;
    this.hull = Math.max(0, this.hull - n);
    this.events.push('hurt');
  }

  burst(at, size) {
    this.bursts.push({ x: at.x, y: at.y, s: at.s, size, age: 0 });
    if (this.bursts.length > 20) this.bursts.shift();
    if (size > 1) this.events.push('explosion');
  }

  detonate(m) {
    if (!m.alive) return;
    m.alive = false;
    this.burst(m, 2.7);
    const dist = (o) => Math.hypot(o.x - m.x, o.y - m.y, o.s - m.s);
    if (dist(this) < 6) this.damage(19);
    if (this.mode === 'escort' && dist(this.escortPos) < 8) {
      this.escortHp = Math.max(0, this.escortHp - 14);
      this.events.push('hurt');
    }
    for (const e of this.raiders) {
      if (e.life > 0 && dist(e) < 6.5) {
        e.life = 0; this.kills++; this.events.push('kill'); this.burst(e, 2.1);
      }
    }
    for (const rv of this.rivals) {
      if (dist(rv) < 7) { rv.stun = 1.6; this.burst(rv, 1.5); }
    }
    for (const n of this.mines) {
      if (n.alive && dist(n) < 6.5) this.detonate(n);
    }
  }

  // Auto-detect targets in a generous forward cone for lock-on UI & homing missiles.
  updateAutoLock() {
    const candidates = [];
    const maxRange = this.mode === 'race' ? 120 : 108;
    const maxLateral = this.mode === 'dogfight' ? 24 : 18;
    for (const e of this.raiders) {
      if (e.life <= 0) continue;
      const ds = e.s - this.s;
      if (ds < 4 || ds > maxRange) continue;
      const lat = Math.hypot(e.x - this.x, e.y - this.y);
      if (lat > maxLateral || !withinSight(this,e,ds,lat)) continue;
      if (this.wells.some((w) => sphere({ x: this.x, y: this.y, z: this.s }, { x: e.x, y: e.y, z: e.s }, { x: w.x, y: w.y, z: w.s }, 5) <= 1)) continue;
      const priority = ds + lat * 2.1 - (e.kind === 'ace' ? 35 : e.kind === 'heavy' ? 12 : 0);
      candidates.push({ obj: e, priority });
    }
    if (this.mode === 'race') {
      for (const rv of this.rivals) {
        const ds = rv.s - this.s;
        if (ds < 6 || ds > maxRange || rv.stun > 0.2) continue;
        const lat = Math.hypot(rv.x - this.x, rv.y - this.y);
        if (lat > 18) continue;
        candidates.push({ obj: rv, priority: ds + lat * 1.8 });
      }
    }
    for (const m of this.mines) {
      if (!m.alive) continue;
      const ds = m.s - this.s;
      if (ds < 4 || ds > 82) continue;
      const lat = Math.hypot(m.x - this.x, m.y - this.y);
      if (lat > 12 || !withinSight(this,m,ds,lat)) continue;
      candidates.push({ obj: m, priority: ds + lat * 2.5 + 14 });
    }
    candidates.sort((a, b) => a.priority - b.priority);
    this.lockedTargets = candidates.slice(0, 3).map((c) => c.obj);
    this.primaryLock = this.lockedTargets[0] || null;
    const newId = this.primaryLock ? this.primaryLock.id : null;
    if (newId && newId !== this._prevLockId && this.mode !== 'transit') {
      this.events.push('lockChirp');
    }
    this._prevLockId = newId;
  }

  resolveMoons() {
    for (const w of this.wells) {
      const dz = this.s - w.s;
      const limit = w.r ?? 5.9;
      if (Math.abs(dz) >= limit) continue;
      const dx = this.x - w.x, dy = this.y - w.y, r = Math.hypot(dx, dy);
      const min = Math.sqrt(limit * limit - dz * dz);
      if (r >= min) continue;
      let nx = r ? dx / r : -Math.sign(w.x || 1), ny = r ? dy / r : 0;
      if (Math.abs(w.x + nx * min) > this.boundX || Math.abs(w.y + ny * min) > this.boundY) {
        nx = -Math.sign(w.x || 1); ny = 0;
      }
      this.x = w.x + nx * min;
      this.y = w.y + ny * min;
      const impulse = Math.max(0, -(this.vx * nx + this.vy * ny)) * 1.38;
      this.vx += nx * impulse;
      this.vy += ny * impulse;
      if (!w.struck) {
        w.struck = true;
        this.vx += nx * 11;
        this.vy += ny * 11;
        this.speed *= 0.64;
        this.damage(23);
        this.burst(this, 2.3);
      }
    }
  }

  fireSalvo() {
    if (this.missileCd > 0 || this.cells < 22) return false;
    this.updateAutoLock();
    if(this.wing&&!this.lockedTargets.length)return false;
    const targets = this.lockedTargets.length ? this.lockedTargets : [null];
    this.cells -= 22;
    this.missileCd = 0.9;
    targets.forEach((tgt, i) => {
      const spread = (i - (targets.length - 1) / 2) * 1.3;
      this.bolts.push({
        x: this.x + spread * 0.6,
        y: this.y - 0.3,
        s: this.s + 1.5,
        dx: spread * 8,
        dy: -2,
        ds: this.speed + 68,
        homing: true,
        target: tgt,
        age: 0,
        dmg: 3,
      });
    });
    this.events.push('missile');
    return true;
  }

  _triggerOberth(w, dashBonus = false) {
    if (!w || w.cooled > 0) return false;
    w.cooled = 2.4;
    w.triggered = true;
    this.slingshotChain = Math.min(9, this.slingshotChain + 1);
    const d = Math.hypot(w.x - this.x, w.y - this.y, w.s - this.s);
    const coreR = w.r || 5.5;
    const slingR = w.slingshotR || 17;
    const prox = clamp(1 - (d - coreR) / Math.max(1, slingR - coreR), 0, 1);
    const mult = dashBonus ? 1.25 : (1 + 0.15 * prox);
    const baseSling = Math.min(24, 12 + this.slingshotChain * 2.4);
    this.slingshotTimer = dashBonus ? 2.0 : 1.6;
    this.slingshotSpeed = Math.min(30, baseSling * mult);
    this.cells = Math.min(100, this.cells + 24);
    this.events.push('slingshot');
    return true;
  }

  advance(dt, x, y, fire, dash, missile = false) {
    if (dash && this.cells >= 28 && this.boost <= 0) {
      this.cells -= 28;
      this.boost = 0.73;
      this.events.push('jet');
      if (this.mode !== 'transit') {
        const w = this.inWell || this.wells.find((wl) => {
          const d = Math.hypot(wl.x - this.x, wl.y - this.y, wl.s - this.s);
          return d < (wl.slingshotR || 17) && d > (wl.r || 5.5) + 0.8;
        });
        if (w && w.cooled <= 0) {
          this.inWell = w;
          this._triggerOberth(w, true);
        }
      }
    }
    if (missile && !this.sector?.quiet) this.fireSalvo();
    this.lag += dt;
    while (this.lag >= this.step && !this.done) {
      this.tick(x, y, fire);
      this.lag -= this.step;
    }
  }

  tick(x, y, fire) {
    if(this.escortRelay)[x,y]=this.escortRelay.controls(this,x,y);
    const dt = this.step;
    this.t += dt;
    for (const b of this.bursts) b.age += dt;
    while (this.bursts[0]?.age > 0.6) this.bursts.shift();
    this.hurt -= dt;
    this.boost -= dt;
    this.fire -= dt;
    this.missileCd -= dt;
    this.slingshotTimer = Math.max(0, this.slingshotTimer - dt);
    this.slingshotSpeed *= Math.exp(-1.15 * dt);
    this.cells = Math.min(100, this.cells + dt * (this.mode === 'race' ? 9 : 6));

    const targetSpeed = (this.boost > 0 ? this.maxBoostSpeed : this.baseSpeed) + this.slingshotSpeed;
    this.speed += (targetSpeed - this.speed) * (1 - Math.exp(-5 * dt));

    const prev = this.s;
    this.s += this.speed * dt;

    // Gravity wells + Slingshot boost band
    let ax = 0, ay = 0;
    this.inWell = null;
    if (this.mode === 'transit') {
      // Preserved exact radial gravity for legacy transit tests
      for (const w of this.wells) {
        w.cooled = Math.max(0, (w.cooled || 0) - dt);
        const dx = w.x - this.x, dy = w.y - this.y, ds = w.s - this.s;
        const r2 = dx * dx + dy * dy + ds * ds;
        const g = (w.strength ?? 4100) / Math.pow(r2 + 36, 1.5);
        ax += g * dx;
        ay += g * dy;
      }
      this.vx += dt * (x * 91 - 5 * this.vx + ax);
      this.vy += dt * (y * 76 - 5 * this.vy + ay);
    } else {
      // Softened pure-centripetal deflection perpendicular to 3D velocity (no stalls)
      const vMag = Math.max(1e-4, Math.hypot(this.vx, this.vy, this.speed));
      const vhx = this.vx / vMag, vhy = this.vy / vMag, vhs = this.speed / vMag;
      for (const w of this.wells) {
        w.cooled = Math.max(0, (w.cooled || 0) - dt);
        const dx = w.x - this.x, dy = w.y - this.y, ds = w.s - this.s;
        const r2 = dx * dx + dy * dy + ds * ds;
        const r = Math.sqrt(r2);
        const coreR = w.r || 5.5;
        const slingR = w.slingshotR || 17;

        if (r < slingR) {
          // Hermite smoothstep entry weight across outer 25% of slingshotR
          const outerBand = Math.max(0.01, slingR * 0.25);
          const tEntry = clamp((slingR - r) / outerBand, 0, 1);
          const entryW = tEntry * tEntry * (3 - 2 * tEntry);

          const gMag = ((w.strength ?? 4100) / Math.pow(r2 + 36, 1.5)) * entryW;
          const gx = gMag * dx, gy = gMag * dy, gs = gMag * ds;
          const gDotV = gx * vhx + gy * vhy + gs * vhs;
          ax += gx - gDotV * vhx;
          ay += gy - gDotV * vhy;

          // Soft outward repulsion cushion inside coreR + 2.2
          const cushionR = coreR + 2.2;
          if (r < cushionR) {
            const cFrac = clamp((cushionR - r) / 2.2, 0, 1);
            const rxy = Math.hypot(dx, dy);
            const outX = rxy > 1e-4 ? -dx / rxy : -Math.sign(w.x || 1);
            const outY = rxy > 1e-4 ? -dy / rxy : 0;
            const repulse = 300 * cFrac * cFrac;
            ax += outX * repulse;
            ay += outY * repulse;
          }

          // Track cumulative orbital angular bend around the well
          if (!w.entered) {
            w.entered = true;
            w.triggered = false;
            w.bendRad = 0;
            const p0x = this.x - w.x, p0y = this.y - w.y, p0s = prev - w.s;
            const p0L = Math.max(1e-4, Math.hypot(p0x, p0y, p0s));
            w._ux = p0x / p0L; w._uy = p0y / p0L; w._us = p0s / p0L;
          }
          const px = this.x - w.x, py = this.y - w.y, ps = this.s - w.s;
          const pL = Math.max(1e-4, Math.hypot(px, py, ps));
          const ux = px / pL, uy = py / pL, us = ps / pL;
          w.bendRad += Math.acos(clamp(w._ux * ux + w._uy * uy + w._us * us, -1, 1));
          w._ux = ux; w._uy = uy; w._us = us;

          if (r > coreR + 0.6) {
            this.inWell = w;
            const radialVel = px * this.vx + py * this.vy + ps * this.speed;
            if (!w.triggered && w.cooled <= 0 && w.bendRad >= 0.314 && (this.s > w.s || radialVel > 0)) {
              this._triggerOberth(w, false);
            }
          }
        } else if (w.entered) {
          if (!w.triggered && w.cooled <= 0 && w.bendRad >= 0.314) {
            this._triggerOberth(w, false);
          }
          w.entered = false;
        }
      }
      const latGain = this.mode === 'race' ? 105 : 91;
      const vertGain = this.mode === 'race' ? 88 : 76;
      const latDrag = this.inWell ? 3.2 : 5;
      this.vx += dt * (x * latGain - latDrag * this.vx + ax);
      this.vy += dt * (y * vertGain - latDrag * this.vy + ay);
    }
    this.x = clamp(this.x + this.vx * dt, -this.boundX, this.boundX);
    this.y = clamp(this.y + this.vy * dt, -this.boundY, this.boundY);
    this.resolveMoons();

    // Update convoy escort position
    if (this.mode === 'escort') {
      this.escortPos.s = this.s + 28;
      this.escortPos.x = Math.sin(this.t * 0.45) * 6.5;
      this.escortPos.y = 2.2 + Math.cos(this.t * 0.65) * 2.1;
      for (const m of this.mines) {
        if (m.alive && Math.hypot(m.x - this.escortPos.x, m.y - this.escortPos.y, m.s - this.escortPos.s) < 6.2) {
          this.detonate(m);
        }
      }
    }

    // Update AI rival racers (smooth gate following + slingshot surges + stun)
    if (this.mode === 'race') {
      let ahead = 0;
      for (const rv of this.rivals) {
        rv.stun = Math.max(0, rv.stun - dt);
        const rubber = clamp((this.s - rv.s) * 0.09, -4.5, 5.5);
        const wantSpeed = rv.stun > 0 ? rv.baseSpeed * 0.42 : rv.baseSpeed + rubber + Math.sin(this.t * 1.1 + rv.phase) * 3;
        rv.speed += (wantSpeed - rv.speed) * (1 - Math.exp(-3.2 * dt));
        rv.s += rv.speed * dt;
        const g = this.gates.find((gt) => gt.s > rv.s) || this.gates[this.gates.length - 1];
        const tx = g.x + Math.sin(this.t * 1.4 + rv.phase) * 3.8;
        const ty = g.y + Math.cos(this.t * 1.1 + rv.phase) * 2.2;
        rv.vx = (tx - rv.x) * 2.1;
        rv.vy = (ty - rv.y) * 2.1;
        rv.x = clamp(rv.x + rv.vx * dt, -this.boundX + 2, this.boundX - 2);
        rv.y = clamp(rv.y + rv.vy * dt, -this.boundY + 2, this.boundY - 2);
        if (rv.s > this.s) ahead++;
      }
      this.place = ahead + 1;
      if (this.place !== this.lastPlace) {
        if (this.place < this.lastPlace) this.events.push('rivalPass');
        this.lastPlace = this.place;
      }
    }

    // Mines collision with player
    for (const m of this.mines) {
      if (m.alive && Math.hypot(m.x - this.x, m.y - this.y, m.s - this.s) < 2.35) this.detonate(m);
    }

    // Gates / boost rings
    for (const g of this.gates) {
      if (prev < g.s && g.s <= this.s) {
        const hitR = this.mode === 'race' ? 6.4 : 5.1;
        g.taken = Math.hypot(g.x - this.x, g.y - this.y) < hitR;
        if (g.taken) {
          this.captured++;
          this.cells = Math.min(100, this.cells + (g.kind === 'boost' ? 28 : 16));
          if (g.kind === 'boost') this.slingshotSpeed = Math.max(this.slingshotSpeed, 14);
          if (this.mode === 'escort') this.escortHp = Math.min(this.escortMaxHp, this.escortHp + 8);
          this.events.push(g.kind === 'boost' ? 'gate' : 'pickup');
        }
      }
    }

    if(this.wing)advanceWing(this,dt);
    // Update auto-lock detection
    this.updateAutoLock();
    const target = this.primaryLock;

    // Legacy encounters retain their existing movement and fire timing.
    if(!this.wing)for (const e of this.raiders) {
      if (e.life <= 0) continue;
      const ds = e.s - this.s;
      if (this.mode === 'dogfight' && ds < 60 && ds > 10) {
        // Dynamic weaving & Ace pacing so dogfights feel alive
        if (e.kind === 'ace') {
          e.s = this.s + 44 + Math.sin(this.t * 1.3) * 8;
          e.x = clamp(Math.sin(this.t * 1.15) * 14, -this.boundX + 3, this.boundX - 3);
          e.y = clamp(Math.cos(this.t * 1.6) * 6.5, -this.boundY + 3, this.boundY - 3);
          this.aceSpawned = true;
        } else {
          e.x = clamp((e.baseX ?? e.x) + Math.sin(this.t * 2.1 + e.phase) * 5.2, -this.boundX + 2, this.boundX - 2);
          e.y = clamp((e.baseY ?? e.y) + Math.cos(this.t * 1.7 + e.phase) * 3.1, -this.boundY + 2, this.boundY - 2);
        }
      }
      if (ds < 0 || ds > 92) continue;
      const aimX = (this.mode === 'escort' && e.phase % 2 === 0) ? this.escortPos.x : this.x;
      const aimY = (this.mode === 'escort' && e.phase % 2 === 0) ? this.escortPos.y : this.y;
      const aimS = (this.mode === 'escort' && e.phase % 2 === 0) ? this.escortPos.s : this.s;
      const dx = e.x - aimX, dy = e.y - aimY, dAim = Math.max(8, e.s - aimS);
      e.cool -= dt;
      if (e.cool <= 0 && ds > 14) {
        e.cool = e.kind === 'ace' ? 0.95 : e.kind === 'heavy' ? 1.2 : 1.5;
        const intercept = dAim / (this.speed + 25);
        const shots = e.kind === 'ace' ? 3 : e.kind === 'heavy' ? 2 : 1;
        for (let k = 0; k < shots; k++) {
          const sp = (k - (shots - 1) / 2) * 3.5;
          this.bolts.push({
            x: e.x, y: e.y, s: e.s,
            dx: -dx / intercept + sp,
            dy: -dy / intercept,
            ds: -25,
            dmg: e.kind === 'ace' ? 12 : 11,
          });
        }
      }
      if (ds < 2 && Math.hypot(e.x - this.x, e.y - this.y) < 2.7) this.damage(15);
    }

    // Primary blaster fire (auto-leads primary lock)
    if (fire && !this.sector?.quiet && this.fire <= 0) {
      this.fire = this.mode === 'dogfight' ? 0.095 : 0.116;
      const aim = target && target.s > this.s ? target : null;
      const travel = aim ? Math.max(0.05, (aim.s - this.s) / 127) : 1;
      const vx = aim ? (aim.x - this.x) / travel : this.vx * 0.12;
      const vy = aim ? (aim.y - this.y) / travel : this.vy * 0.12;
      this.bolts.push({
        x: this.x, y: this.y, s: this.s,
        dx: vx, dy: vy, ds: 127,
        homing: this.mode !== 'transit' && !!aim,
        target: this.mode !== 'transit' ? aim : null,
        age: 0,
        dmg: 1,
      });
      this.events.push('shoot');
    }

    // Bolt & homing missile integration
    this.bolts = this.bolts.filter((b) => {
      let wellCurve = 1;
      let nearWell = null;
      if (this.mode !== 'transit' && b.ds > 0) {
        let bestD = Infinity;
        for (const w of this.wells) {
          const slingR = (w.slingshotR || 17) * 1.25;
          const d = Math.hypot(w.x - b.x, w.y - b.y, w.s - b.s);
          if (d < slingR && d < bestD) { bestD = d; nearWell = w; }
        }
        if (nearWell) {
          const coreR = nearWell.r || 5.2;
          const outerR = (nearWell.slingshotR || 17) * 1.25;
          const prox = clamp(1 - (bestD - coreR) / Math.max(1, outerR - coreR), 0, 1);
          wellCurve = Math.min(3.65, 1 + 2.65 * prox);
        }
      }
      const tgt = b.target || (nearWell ? (this.primaryLock || this.lockedTargets[0]) : null);
      if ((b.homing || nearWell) && tgt) {
        const alive = tgt.alive !== false && (tgt.life === undefined || tgt.life > 0);
        if (alive && tgt.s > b.s) {
          const travel = Math.max(0.06, (tgt.s - b.s) / Math.max(40, b.ds));
          const wantX = (tgt.x - b.x) / travel;
          const wantY = (tgt.y - b.y) / travel;
          const baseRate = b.dmg > 1 ? 14 : 7.5;
          const steer = 1 - Math.exp(-baseRate * Math.min(3.65, wellCurve) * dt);
          b.dx += (wantX - b.dx) * steer;
          b.dy += (wantY - b.dy) * steer;
        }
      } else if (nearWell && b.ds > 0) {
        // Unguided forward bolts near a well bend centripetally around the moon
        const dxw = nearWell.x - b.x, dyw = nearWell.y - b.y, dsw = nearWell.s - b.s;
        const r2w = dxw * dxw + dyw * dyw + dsw * dsw;
        const bwMag = Math.max(1e-4, Math.hypot(b.dx, b.dy, b.ds));
        const bvhx = b.dx / bwMag, bvhy = b.dy / bwMag, bvhs = b.ds / bwMag;
        const gB = Math.min(3.65, wellCurve) * ((nearWell.strength ?? 4100) / Math.pow(r2w + 36, 1.5));
        const gxB = gB * dxw, gyB = gB * dyw, gsB = gB * dsw;
        const gDotB = gxB * bvhx + gyB * bvhy + gsB * bvhs;
        b.dx = clamp(b.dx + (gxB - gDotB * bvhx) * dt, -160, 160);
        b.dy = clamp(b.dy + (gyB - gDotB * bvhy) * dt, -160, 160);
      }
      if (b.age !== undefined) b.age += dt;
      const start = { x: b.x, y: b.y, z: b.s };
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      b.s += b.ds * dt;
      const end = { x: b.x, y: b.y, z: b.s };
      let victim = null, first = Infinity;
      const test = (obj, r) => {
        if (Math.abs(obj.s - b.s) > r + Math.abs(b.ds * dt)) return;
        const t = sphere(start, end, { x: obj.x, y: obj.y, z: obj.s }, r);
        if (t < first) { first = t; victim = obj; }
      };
      for (const w of this.wells) test(w, 5);
      for (const mine of this.mines) if (mine.alive) test(mine, 1.35);
      if (b.ds < 0) {
        test(this, 1.95);
        if (this.mode === 'escort') test(this.escortPos, 3.6);
      } else {
        for (const e of this.raiders) if (e.life > 0) test(e, e.kind === 'ace' ? 3.2 : 2.3);
        if (this.mode === 'race') for (const rv of this.rivals) test(rv, 2.4);
      }
      if (victim) {
        const dmg = b.dmg || 1;
        if (victim === this) this.damage(b.dmg || 11);
        else if (victim === this.escortPos) {
          this.escortHp = Math.max(0, this.escortHp - 7);
          this.events.push('hit');
        } else if (victim.kind === 'rival') {
          victim.stun = 1.9;
          this.burst(victim, 1.4);
          this.events.push('hit');
        } else if (victim.alive) this.detonate(victim);
        else if (victim.life > 0) {
          victim.life -= dmg;
          if (victim.life <= 0) {
            victim.life = 0;
            this.kills++;
            this.events.push('kill');
            this.burst(victim, victim.kind === 'ace' ? 3.2 : 2.2);
          } else this.events.push('hit');
        }
        const offset = (first - 1) * dt;
        this.burst({ x: b.x + b.dx * offset, y: b.y + b.dy * offset, s: b.s + b.ds * offset }, victim.life === undefined ? 0.93 : 0.62);
        return false;
      }
      if (b.s - this.s < -4 || b.s - this.s > 130) return false;
      return true;
    });

    if(this.wing&&this.lockedTargets.some(e=>e.life===0||e.alive===false))this.updateAutoLock();

    // The optional native convoy relay must actually be crossed. A miss uses
    // the existing retry/result path immediately instead of waiting at finish.
    this.escortRelay?.observe(this);
    const relayMissed=this.escortRelay?.status==='missed';
    // Mode-specific completion rules
    const escDead = this.mode === 'escort' && this.escortHp <= 0;
    this.done = this.s > this.courseLen || this.hull <= 0 || escDead || !!relayMissed;
    if (this.done) {
      this.finishTime = this.t;
      if (this.mode === 'transit') this.won = this.hull > 0 && this.captured >= 3;
      else if (this.mode === 'race') this.won = this.hull > 0 && (this.place <= 2 || this.captured >= 5);
      else if (this.mode === 'dogfight') this.won = this.hull > 0 && this.kills >= Math.min(this.targetKills, this.raiders.length - 1);
      else if (this.mode === 'escort') this.won = this.hull > 0 && this.escortHp > 0 && !relayMissed;
    }
  }
}
