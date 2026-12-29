/* Opt-in M02 physical terrace exploration, glider retrieval, repair and return prelude.
 * Reuses verified m02Canyon collisions, m02GliderMode GLB loader/prop extraction,
 * native 59-bone Verrin rig and native 23-bone adult Taro rig (never Glider Child).
 * No save, reward, or source phase authority changes; explicit ?m02Terrace=1 only.
 * Paper-glider release uses an authored prop glide preview — no simulated flight claim. */
import * as T from 'three';
import { enabledRuntimeFlag } from './prototypeRegistry.js';
import { groundBox, groundHeight, resolveM02XZ, needsM02Recovery } from './m02Canyon.js';
import { loadM02GliderBundle } from './m02GliderMode.js';
import { loadTaroVisual } from './taroVisual.mjs';
import { bindActor } from './prototypes/masswright/mobile/masswright-visual.mjs';
import { M11_HASHES } from './prototypes/masswright/mobile/m11AssetHashes.mjs';
import { HUMAN_ASSETS } from './verrinHumanFamily.js';

export const M02_TERRACE_FLAG = 'm02Terrace';
export const M02_TERRACE_ID = 'm02.terraceGlider.physical.v001';
export const M02_GLIDER_PROP_NAME = 'M02_Glider_Interaction';

const STEP = 1 / 60;
const WALK_SPEED = 4.2;
const HERO_RADIUS = 0.42;
const FOOT_OFFSET = 0.20;
const MAX_STEP_DELTA = 0.31;
const INTERACT_RADIUS_TARO = 2.25;
const INTERACT_RADIUS_GLIDER = 1.35;
const INTERACT_RADIUS_OVERLOOK = 2.0;
const INSPECT_MIN_ANGLE = Math.PI / 6;
const REPAIR_DURATION = 1.2;
const RELEASE_DURATION = 2.2;

// All waypoints verified against actual m02_sunstone_collisions.glb + m02_glider_extension_collision_v002.glb.
export const M02_TERRACE_ROUTES = Object.freeze({
  outbound: Object.freeze([
    Object.freeze([9.65, 13.9]),
    Object.freeze([9.65, 19.5]),
    Object.freeze([1.91, 19.5]),
    Object.freeze([-5.5, 19.5]),
    Object.freeze([-5.5, 12.95]),
    Object.freeze([-5.5, 7.5]),
    Object.freeze([-5.5, 4.5]),
    Object.freeze([-5.5, 2.86]),
    Object.freeze([-5.5, -0.5]),
    Object.freeze([-6.35, -0.5]),
  ]),
  return: Object.freeze([
    Object.freeze([-6.35, -0.5]),
    Object.freeze([-5.5, -0.5]),
    Object.freeze([-5.5, 2.86]),
    Object.freeze([-5.5, 7.5]),
    Object.freeze([-5.5, 19.5]),
    Object.freeze([1.91, 19.5]),
    Object.freeze([9.65, 19.5]),
    Object.freeze([9.65, 13.9]),
  ]),
  overlook: Object.freeze([
    Object.freeze([9.65, 13.9]),
    Object.freeze([9.65, 8.95]),
    Object.freeze([9.65, 3.75]),
    Object.freeze([9.8, 0.63]),
    Object.freeze([9.8, -3.53]),
    Object.freeze([9.9, -6.25]),
    Object.freeze([9.9, -9.5]),
  ]),
});

// Verbatim dialogue from Shattered Orbit Game Bible v3 Part II (M02 — The Paper Glider).
export const M02_TERRACE_DIALOGUE = Object.freeze({
  arrive: Object.freeze([
    Object.freeze(['TARO', 'It goes straight down.']),
    Object.freeze(['VERRIN', "You folded it like something you didn't want to lose."]),
    Object.freeze(['TARO', "I don't."]),
    Object.freeze(['VERRIN', "Let's give it somewhere to go."]),
  ]),
  repair: Object.freeze([
    Object.freeze(['VERRIN', 'Less weight here. Leave both wings open.']),
    Object.freeze(['TARO / RADIO', 'Is that how a ship works?']),
    Object.freeze(['VERRIN', 'Sometimes. The hard part is knowing what not to add.']),
  ]),
  release: Object.freeze([
    Object.freeze(['JORA / RADIO', 'I sent you to survey one terrace. You repaired the next one as well.']),
    Object.freeze(['VERRIN', 'They needed it.']),
    Object.freeze(['JORA / RADIO', 'Keep that instinct. And take this. Three notches, three ways home.']),
    Object.freeze(['TARO', 'Look. It flies now.']),
  ]),
});

const safe = f => { try { f(); } catch {} };
const finite = Number.isFinite;
const V = (x, y, z) => new T.Vector3(x, y, z);

export function m02TerraceGate(search, missionIdx, phaseIdx, phase, token, finished = false) {
  if (finished || missionIdx !== 1) return null;
  if (phaseIdx === 1 && phase?.type === 'wave' && phase.groups?.length === 2 && phase.groups[0]?.[0]==='drone' && phase.groups[0]?.[1]===4 && phase.groups[1]?.[0]==='walker' && phase.groups[1]?.[1]===1 && enabledRuntimeFlag('m02QuietSurvey', search)) return { mission:'M02', phase:'M02.C02', sourcePhase:phase, sourceToken:token, quietSurvey:true };
  if (!enabledRuntimeFlag(M02_TERRACE_FLAG, search)) return null;
  if (finished || missionIdx !== 1 || phaseIdx !== 2 || phase?.type !== 'reach') return null;
  return { mission: 'M02', phase: 'M02.C03', sourcePhase: phase, sourceToken: token };
}

export function m02TerraceInput(input) {
  const has = k => !!input?.pressed?.has?.(k);
  return {
    x: finite(input?.moveX) ? input.moveX : 0,
    z: finite(input?.moveY) ? input.moveY : 0,
    look: finite(input?.lookDX) ? input.lookDX : 0,
    pitch: finite(input?.lookDY) ? input.lookDY : 0,
    action: has('confirm') || has('melee'),
    assist: has('lock'),
    skip: has('dash'),
    pause: has('pause'),
    held: !!(input?.firing || input?.aim || input?.heavyHeld || input?.padHeavy),
  };
}

function makeAabb(b) {
  const ex = Math.abs(b.c) * b.w / 2 + Math.abs(b.s) * b.d / 2;
  const ez = Math.abs(b.s) * b.w / 2 + Math.abs(b.c) * b.d / 2;
  return { minX: b.x - ex, maxX: b.x + ex, minZ: b.z - ez, maxZ: b.z + ez, bottom: b.bottom, top: b.top };
}

function rayAabbT(ox, oy, oz, dx, dy, dz, box, maxT) {
  let tmin = 0, tmax = maxT;
  const slabs = [
    [ox, dx, box.minX, box.maxX],
    [oy, dy, box.bottom, box.top],
    [oz, dz, box.minZ, box.maxZ],
  ];
  for (const [o, d, lo, hi] of slabs) {
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return Infinity;
    } else {
      let t1 = (lo - o) / d, t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
  }
  return tmin > 0.02 ? tmin : Infinity;
}

export function createM02TerraceSurface(geometry) {
  const camBoxes = [...geometry.barriers, ...geometry.floors].map(makeAabb);
  function support(x, z, feetY = 999) {
    if (!finite(x) || !finite(z) || !finite(feetY)) return null;
    const f = groundBox(geometry, x, z, feetY);
    if (!f) return null;
    const p = V(x, f.top, z);
    resolveM02XZ(geometry, p, HERO_RADIUS, p.y);
    const f2 = groundBox(geometry, p.x, p.z, feetY);
    if (!f2) return null;
    p.y = f2.top;
    // Foot-contact corner check: ensure at least 3 of 4 small foot corners remain supported within step tolerance.
    let okCorners = 0;
    for (const [dx, dz] of [[FOOT_OFFSET, 0], [-FOOT_OFFSET, 0], [0, FOOT_OFFSET], [0, -FOOT_OFFSET]]) {
      const cf = groundBox(geometry, p.x + dx, p.z + dz, p.y);
      if (cf && Math.abs(cf.top - p.y) <= MAX_STEP_DELTA) okCorners++;
    }
    if (okCorners < 3) return null;
    return p;
  }
  function stepTo(from, nx, nz) {
    if (!finite(nx) || !finite(nz)) return null;
    const p = V(nx, from.y, nz);
    resolveM02XZ(geometry, p, HERO_RADIUS, from.y);
    const f = groundBox(geometry, p.x, p.z, from.y);
    if (!f || Math.abs(f.top - from.y) > MAX_STEP_DELTA) return null;
    // Keep character from stepping halfway off unrailed terrace voids.
    let okCorners = 0;
    for (const [dx, dz] of [[FOOT_OFFSET, 0], [-FOOT_OFFSET, 0], [0, FOOT_OFFSET], [0, -FOOT_OFFSET]]) {
      const cf = groundBox(geometry, p.x + dx, p.z + dz, f.top);
      if (cf && Math.abs(cf.top - f.top) <= MAX_STEP_DELTA) okCorners++;
    }
    if (okCorners < 2) return null;
    p.y = f.top;
    return p;
  }
  function camera(target, wanted) {
    const dx = wanted.x - target.x, dy = wanted.y - target.y, dz = wanted.z - target.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return wanted.clone();
    let best = len;
    for (const box of camBoxes) {
      const t = rayAabbT(target.x, target.y, target.z, dx / len, dy / len, dz / len, box, len);
      if (t < best) best = t;
    }
    const clamped = Math.max(0.9, best - 0.35);
    const out = V(target.x + (dx / len) * clamped, target.y + (dy / len) * clamped, target.z + (dz / len) * clamped);
    const floorY = groundHeight(geometry, out.x, out.z, out.y + 0.5);
    if (floorY > -20 && out.y < floorY + 0.45) out.y = floorY + 0.45;
    return out;
  }
  return {
    geometry,
    support,
    stepTo,
    camera,
    groundHeight: (x, z, feetY = 999) => groundHeight(geometry, x, z, feetY),
    needsRecovery: p => needsM02Recovery(geometry, p),
    spawn: geometry.spawn.slice(),
    upper: geometry.upper.slice(),
  };
}

export function validateM02TerraceRoutes(surface) {
  const counts = {};
  let total = 0, minY = Infinity, maxY = -Infinity;
  for (const [name, pts] of Object.entries(M02_TERRACE_ROUTES)) {
    let checks = 0;
    let prev = surface.support(pts[0][0], pts[0][1], 6.5);
    if (!prev) throw Error('M02 terrace route start unsupported: ' + name);
    minY = Math.min(minY, prev.y); maxY = Math.max(maxY, prev.y);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const next = surface.stepTo(prev, x, z);
        if (!next) throw Error(`M02 terrace route blocked/unsupported: ${name} seg=${i} k=${k} (${x.toFixed(2)},${z.toFixed(2)})`);
        prev = next;
        checks++; total++;
        minY = Math.min(minY, prev.y); maxY = Math.max(maxY, prev.y);
      }
    }
    counts[name] = checks;
  }
  return { total, counts, minY, maxY };
}

const STAGE_LABELS = Object.freeze({
  arrive: 'Talk to Taro at the terrace railing',
  outbound: 'Cross the canal bridge to the far glider terrace',
  inspect: 'Inspect the tightly folded glider — rotate view, then confirm',
  repair: 'Refolding wings — paper-glider check',
  collect: 'Pick up the refolded glider',
  return: 'Return across the bridge to Taro',
  readyRelease: 'Return the glider to Taro for a glide preview',
  release: 'Prop glide preview (authored arc — no simulated flight)',
  overlook: 'Walk up the east stairs to the canyon overlook, or confirm to continue',
  done: 'Proceeding to the east survey beacon',
  bypassed: 'Skipping optional terrace route',
});

const STAGE_PROMPTS = Object.freeze({
  arrive: 'TALK TO TARO',
  outbound: 'INSPECT GLIDER',
  inspect: 'CONFIRM FOLD',
  repair: 'REFOLDING…',
  collect: 'PICK UP GLIDER',
  return: 'RETURN TO TARO',
  readyRelease: 'RELEASE PREVIEW',
  release: 'WATCHING PREVIEW',
  overlook: 'CONTINUE TO BEACON',
});

export class TerraceGliderWalk {
  constructor({ surface, view, actor, taro, prop, addendum, helperAnchor, phase, token, reducedMotion = false }) {
    this.surface = surface;
    this.view = view;
    this.actor = actor;
    this.taro = taro;
    this.prop = prop;
    this.addendum = addendum;
    this.helperAnchor = helperAnchor.slice();
    this.phase = phase;
    this.token = token;
    this.reducedMotion = !!reducedMotion;

    this.entry = addendum.return_gltf.slice();
    this.gliderStand = addendum.target_gltf.slice();
    this.gliderHome = addendum.glider_prop_gltf.slice();
    this.upper = surface.upper.slice();

    this.propHomeQuat = prop.quaternion.clone();
    this.propHomeScale = prop.scale.clone();

    const start = surface.support(this.entry[0], this.entry[2], this.entry[1] + 0.35) ?? V(...surface.spawn);
    this.p = start.clone();
    this.checkpoint = start.clone();
    this.yaw = Math.PI;
    this.pitch = 0.0;
    this.facing = Math.PI;

    this.stage = 'arrive';
    this.assist = false;
    this.way = 1;
    this.paused = false;
    this.neutral = true;
    this.handed = false;
    this.acc = 0;

    this.inspection = 0;
    this.repairClock = 0;
    this.releaseClock = 0;
    this.releaseOrigin = V(this.entry[0] - 0.25, this.entry[1] + 1.25, this.entry[2] - 0.15);
    this.repaired = false;
    this.collected = false;
    this.released = false;
    this.recoveries = 0;
    this.taroWaveT = 0;

    this.events = [];
    this.emitted = new Set();

    this.actor.play('Idle');
    this.pose(0, 0);
  }

  emit(kind, lines = null) {
    if (this.emitted.has(kind)) return false;
    this.emitted.add(kind);
    if (lines) {
      for (const [speaker, line] of lines) {
        this.events.push({ id: `${M02_TERRACE_ID}.${kind}`, kind, speaker, line, proposed: true });
      }
    } else {
      this.events.push({ id: `${M02_TERRACE_ID}.${kind}`, kind, proposed: true });
    }
    return true;
  }

  drainEvents() {
    return this.events.splice(0);
  }

  activeRoute() {
    if (this.stage === 'outbound') return M02_TERRACE_ROUTES.outbound;
    if (this.stage === 'return') return M02_TERRACE_ROUTES.return;
    if (this.stage === 'overlook') return M02_TERRACE_ROUTES.overlook;
    return null;
  }

  goalPos() {
    if (['outbound', 'inspect', 'repair', 'collect'].includes(this.stage)) return this.gliderStand;
    if (this.stage === 'overlook') return this.upper;
    return this.entry;
  }

  near(target, radius) {
    return Math.hypot(this.p.x - target[0], this.p.z - target[2]) <= radius && Math.abs(this.p.y - target[1]) <= 0.45;
  }

  get inProximity() {
    if (this.stage === 'arrive' || this.stage === 'readyRelease') return this.near(this.entry, INTERACT_RADIUS_TARO);
    if (['outbound', 'collect'].includes(this.stage)) return this.near(this.gliderStand, INTERACT_RADIUS_GLIDER);
    if (this.stage === 'inspect') return this.inspection >= INSPECT_MIN_ANGLE || this.reducedMotion;
    if (this.stage === 'overlook') return true;
    return false;
  }

  get prompt() {
    if (this.stage === 'inspect') {
      return (this.inspection >= INSPECT_MIN_ANGLE || this.reducedMotion) ? 'CONFIRM FOLD' : 'ROTATE VIEW (Q / LOOK)';
    }
    if (this.stage === 'repair' || this.stage === 'release') return STAGE_PROMPTS[this.stage];
    return this.inProximity ? (STAGE_PROMPTS[this.stage] || 'INTERACT') : '';
  }

  get status() {
    return {
      id: M02_TERRACE_ID,
      stage: this.stage,
      label: STAGE_LABELS[this.stage] || '',
      prompt: this.prompt,
      inProximity: this.inProximity,
      assist: this.assist,
      repaired: this.repaired,
      collected: this.collected,
      released: this.released,
      inspection: this.inspection,
      repairProgress: Math.min(1, this.repairClock / REPAIR_DURATION),
      releaseProgress: Math.min(1, this.releaseClock / RELEASE_DURATION),
      recoveries: this.recoveries,
      position: this.p.toArray(),
      target: this.goalPos().slice(),
      done: this.stage === 'done' || this.stage === 'bypassed',
      flightClaimed: false, // explicitly honest: prop preview animation only
    };
  }

  setCheckpoint(pos) {
    this.checkpoint.copy(pos);
  }

  recover() {
    this.recoveries++;
    this.p.copy(this.checkpoint);
    this.facing = this.yaw;
    this.way = 1;
    this.assist = false;
    this.neutral = true;
    this.acc = 0;
    this.actor.play('LandContact', false);
    this.events.push({ id: `${M02_TERRACE_ID}.recover`, kind: 'recover', recoveries: this.recoveries });
    this.pose(0, 0);
  }

  pause() {
    this.paused = true;
    this.neutral = true;
    this.acc = 0;
  }

  resume() {
    this.paused = false;
    this.neutral = true;
    this.acc = 0;
  }

  retry() {
    this.p.copy(this.checkpoint);
    this.way = 1;
    this.assist = false;
    if (this.stage === 'inspect') this.inspection = 0;
    if (this.stage === 'repair') this.repairClock = 0;
    if (this.stage === 'release') this.releaseClock = 0;
    if (this.stage === 'done' || this.stage === 'bypassed') this.stage = 'overlook';
    this.resume();
    this.pose(0, 0);
  }

  triggerTaroWave() {
    if (this.taro && !this.reducedMotion) {
      this.taroWaveT = this.taro.waveDuration || 2.54;
      this.taro.playWave();
    }
  }

  action() {
    if (this.stage === 'arrive' && this.near(this.entry, INTERACT_RADIUS_TARO)) {
      this.setCheckpoint(this.p);
      this.stage = 'outbound';
      this.way = 1;
      this.assist = false;
      this.triggerTaroWave();
      this.emit('arrive', M02_TERRACE_DIALOGUE.arrive);
      return true;
    }
    if (this.stage === 'outbound' && this.near(this.gliderStand, INTERACT_RADIUS_GLIDER)) {
      this.setCheckpoint(this.p);
      this.stage = 'inspect';
      this.inspection = 0;
      this.assist = false;
      this.emit('reachGlider');
      return true;
    }
    if (this.stage === 'inspect' && (this.inspection >= INSPECT_MIN_ANGLE || this.reducedMotion)) {
      this.stage = 'repair';
      this.repairClock = 0;
      this.emit('repairStart', M02_TERRACE_DIALOGUE.repair);
      return true;
    }
    if (this.stage === 'collect' && this.near(this.gliderStand, INTERACT_RADIUS_GLIDER)) {
      this.collected = true;
      this.setCheckpoint(this.p);
      this.stage = 'return';
      this.way = 1;
      this.assist = false;
      this.emit('collect');
      return true;
    }
    if (this.stage === 'readyRelease' && this.near(this.entry, INTERACT_RADIUS_TARO)) {
      this.setCheckpoint(this.p);
      this.stage = 'release';
      this.releaseClock = 0;
      this.releaseOrigin.set(this.p.x - 0.25, this.p.y + 1.25, this.p.z - 0.15);
      this.triggerTaroWave();
      this.emit('release', M02_TERRACE_DIALOGUE.release);
      return true;
    }
    if (this.stage === 'overlook') {
      this.stage = 'done';
      this.neutral = true;
      this.emit('complete');
      return true;
    }
    return false;
  }

  carryPosition() {
    const yaw = finite(this.facing) ? this.facing : Math.PI;
    return V(
      this.p.x + 0.34 * Math.cos(yaw) + 0.15 * Math.sin(yaw),
      this.p.y + 1.15,
      this.p.z - 0.34 * Math.sin(yaw) + 0.15 * Math.cos(yaw)
    );
  }

  pose(dt, speed) {
    // Native 59-bone hero grounded on actual slab top.
    this.actor.scene.position.copy(this.p);
    this.actor.scene.rotation.y = this.facing + Math.PI;
    if (speed > 0.04) {
      this.actor.play('Walk');
      this.actor.mixer.timeScale = Math.max(0.65, Math.min(1.35, speed / 2.2));
    } else if (this.actor.current === 'Walk') {
      this.actor.play('Idle');
      this.actor.mixer.timeScale = 1;
    }
    this.actor.update(dt);

    // Native 23-bone adult Taro grounded on entry shelf railing (never Glider Child).
    if (this.taro) {
      if (this.taroWaveT > 0) {
        this.taroWaveT = Math.max(0, this.taroWaveT - dt);
        if (this.taroWaveT === 0 || this.reducedMotion) this.taro.playIdle();
      }
      this.taro.update(dt);
    }

    // Single unique M02_Glider_Interaction prop — no duplication.
    this.prop.visible = true;
    this.prop.quaternion.copy(this.propHomeQuat);
    this.prop.scale.copy(this.propHomeScale);
    if (['arrive', 'outbound', 'inspect', 'repair', 'collect'].includes(this.stage)) {
      this.prop.position.set(...this.gliderHome);
      if (this.stage === 'repair' && !this.reducedMotion) {
        const w = Math.sin(Math.PI * Math.min(1, this.repairClock / REPAIR_DURATION));
        this.prop.position.y += 0.14 * w;
        this.prop.rotateZ(0.22 * w);
      } else if (this.stage === 'inspect' && !this.reducedMotion) {
        this.prop.position.y += 0.08;
      }
    } else if (['return', 'readyRelease'].includes(this.stage)) {
      this.prop.position.copy(this.carryPosition());
      this.prop.rotateY(this.facing - Math.PI);
    } else if (this.stage === 'release') {
      // Authored prop glide preview arc — explicitly NOT simulated aerodynamics.
      const t = Math.min(1, this.releaseClock / RELEASE_DURATION);
      const lift = this.reducedMotion ? 0 : 1.15 * Math.sin(Math.PI * t);
      this.prop.position.set(
        this.releaseOrigin.x - 6.8 * t,
        this.releaseOrigin.y + lift - 0.65 * t,
        this.releaseOrigin.z - 3.6 * t
      );
      if (!this.reducedMotion) this.prop.rotateY(0.18 * Math.sin(Math.PI * t));
    } else {
      this.prop.visible = false;
    }

    // Shoulder / inspect camera with conservative canyon barrier & floor clearance.
    const isInspect = this.stage === 'inspect' || this.stage === 'repair';
    const target = isInspect
      ? V(this.gliderHome[0], this.gliderHome[1] + 0.15, this.gliderHome[2])
      : this.p.clone().add(V(0, 1.32, 0));
    const dist = isInspect ? 2.4 : 4.6;
    const height = isInspect ? 0.95 : 1.85 + Math.max(-0.5, Math.min(1.0, this.pitch * 1.4));
    const wanted = target.clone().add(V(-Math.sin(this.yaw) * dist, height, -Math.cos(this.yaw) * dist));
    this.view.camera.position.copy(this.surface.camera(target, wanted));
    this.view.camera.lookAt(target);

    // Subtle grounded objective ring marker (no floating menu).
    if (this.view.marker) {
      const g = this.goalPos();
      const gy = this.surface.groundHeight(g[0], g[2], g[1] + 0.4);
      this.view.marker.position.set(g[0], (gy > -20 ? gy : g[1]) + 0.06, g[2]);
      this.view.marker.visible = !isInspect && this.stage !== 'release' && this.stage !== 'done' && this.stage !== 'bypassed';
      this.view.marker.material.color.set(this.inProximity ? 0x83d6a2 : 0xe8c468);
    }
  }

  tick(dt, c, token) {
    if (this.handed || token !== this.token) return null;
    const finish = reason => {
      this.handed = true;
      return { phase: this.phase, currencyDelta: 0, completeSourcePhase: false, reason };
    };
    if (c?.skip) {
      this.stage = 'bypassed';
      this.emit('bypass');
      return finish('optional M02 terrace bypassed');
    }
    if (this.paused) return null;

    const neutral = !c.x && !c.z && !c.action && !c.assist && !c.held && !c.look && !c.pitch;
    if (this.neutral) {
      if (neutral) this.neutral = false;
      this.pose(0, 0);
      return null;
    }
    if (this.stage === 'done') return neutral ? finish('optional M02 terrace completed') : null;

    // Look & assist/rotate handling.
    if (c.assist) {
      if (this.stage === 'inspect') {
        this.yaw += Math.PI / 4;
        this.inspection += Math.PI / 4;
      } else if (this.activeRoute()) {
        this.assist = !this.assist;
      }
    }
    if (finite(c.look) && c.look !== 0) {
      this.yaw -= c.look;
      if (this.stage === 'inspect') this.inspection += Math.abs(c.look);
    }
    if (finite(c.pitch) && c.pitch !== 0) {
      this.pitch = Math.max(-0.55, Math.min(0.65, this.pitch + c.pitch));
    }
    if (c.action) this.action();

    const clampedDt = Math.min(0.1, Math.max(0, finite(dt) ? dt : 0));
    this.acc += clampedDt;
    let steps = 0, lastSpeed = 0;
    while (this.acc + 1e-8 >= STEP) {
      this.acc -= STEP;
      steps++;
      if (this.stage === 'repair') {
        this.repairClock += STEP;
        if (this.repairClock >= REPAIR_DURATION || this.reducedMotion) {
          this.repaired = true;
          this.stage = 'collect';
          this.emit('repaired');
        }
        continue;
      }
      if (this.stage === 'release') {
        this.releaseClock += STEP;
        if (this.releaseClock >= RELEASE_DURATION) {
          this.released = true;
          this.stage = 'overlook';
          this.way = 1;
          this.assist = false;
          this.emit('released');
        }
        continue;
      }
      if (['inspect', 'done', 'bypassed'].includes(this.stage)) continue;

      // Camera-relative planar movement (with optional path-guide steering when assist toggled).
      let dx = -Math.cos(this.yaw) * c.x + Math.sin(this.yaw) * c.z;
      let dz = Math.sin(this.yaw) * c.x + Math.cos(this.yaw) * c.z;
      const route = this.activeRoute();
      if (this.assist && route) {
        const wIdx = Math.min(this.way, route.length - 1);
        let targetPt = route[wIdx];
        let vx = targetPt[0] - this.p.x, vz = targetPt[1] - this.p.z;
        if (Math.hypot(vx, vz) < 0.25 && this.way < route.length - 1) {
          this.way++;
          targetPt = route[this.way];
          vx = targetPt[0] - this.p.x;
          vz = targetPt[1] - this.p.z;
        }
        const dlen = Math.hypot(vx, vz);
        if (dlen > 0.05) {
          const s = Math.min(1, dlen / (WALK_SPEED * STEP));
          dx = (vx / dlen) * s;
          dz = (vz / dlen) * s;
        } else {
          dx = 0; dz = 0;
        }
      }
      const mag = Math.hypot(dx, dz);
      if (mag > 1) { dx /= mag; dz /= mag; }
      if (mag > 0.01) {
        const nx = this.p.x + dx * WALK_SPEED * STEP;
        const nz = this.p.z + dz * WALK_SPEED * STEP;
        const next = this.surface.stepTo(this.p, nx, nz);
        if (next) {
          lastSpeed = next.distanceTo(this.p) / STEP;
          if (lastSpeed > 0.04) {
            this.facing = Math.atan2(next.x - this.p.x, next.z - this.p.z);
            if (this.assist && !c.look && !this.reducedMotion) {
              const targetYaw = this.facing + Math.PI;
              const diff = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
              this.yaw += diff * Math.min(1, STEP * 3.5);
            }
          }
          this.p.copy(next);
        }
      }

      // Automatic proximity stage transitions on physical arrival.
      if (this.stage === 'return' && this.near(this.entry, INTERACT_RADIUS_TARO)) {
        this.setCheckpoint(this.p);
        this.stage = 'readyRelease';
        this.assist = false;
        this.emit('returned');
      } else if (this.stage === 'overlook' && this.near(this.upper, INTERACT_RADIUS_OVERLOOK)) {
        this.stage = 'done';
        this.neutral = true;
        this.emit('complete');
        break;
      }

      // Safe recovery on canal fall, void, or poisoned NaN coordinate.
      if (this.surface.needsRecovery(this.p)) {
        this.recover();
        break;
      }
    }

    this.pose(steps * STEP, lastSpeed);
    return null;
  }
}

// Bible v3 p75: physically inspect the terrace irrigation and restore the dead survey beacon
// BEFORE the existing C03 Taro glider prelude. No new source phase, no local currency.
const surveyReceipts = new WeakSet();
export const M02_QUIET_SURVEY_ROUTES = Object.freeze({
  surveyCanal: Object.freeze([[9.65,13.9],[9.65,8.95]]),
  surveyBeacon: Object.freeze([[9.65,8.95],[9.65,3.75],[9.8,0.63],[9.8,-3.53],[9.9,-6.25],[9.9,-9.5]]),
  surveyReturn: Object.freeze([[9.9,-9.5],[9.9,-6.25],[9.8,-3.53],[9.8,0.63],[9.65,3.75],[9.65,8.95],[9.65,13.9]]),
});
const surveyLabels = {surveyCanal:'Survey the irrigation channel from the east terrace',surveyBeacon:'Climb the terrace stairs and restore the dead survey beacon',surveyReturn:'Return your survey report to the lower terrace',done:'Survey report received'};
const surveyPrompts = {surveyCanal:'RECORD CHANNEL',surveyBeacon:'RESTORE BEACON',surveyReturn:'SEND REPORT'};
export function claimM02QuietSurvey(runtime, receipt, phase, token) {
  if (!(runtime instanceof QuietSurveyWalk) || !receipt || receipt.phase!==phase || receipt.sourceToken!==token || runtime.phase!==phase || runtime.token!==token || !runtime.handed || runtime.stage!=='done' || runtime.surveyEvidence!==3 || !surveyReceipts.has(receipt)) return false;
  surveyReceipts.delete(receipt);return true;
}
export class QuietSurveyWalk extends TerraceGliderWalk {
  constructor(options) {
    super(options);
    this.surveyEvidence=0;this.stage='surveyCanal';this.way=1;this.taro.root.visible=false;
    this.surveyProps=new T.Group();this.surveyProps.name='M02_QuietSurvey_ProposedProps';
    // Dedicated small local survey instrument; no invented existing asset identity.
    const floor=this.surface.support(8.7,-9.5,999);
    if(!floor || Math.hypot(floor.x-8.7,floor.z+9.5)>.15) throw Error('M02 survey beacon support unavailable');
    const base=new T.Mesh(new T.CylinderGeometry(.18,.27,.18,8),new T.MeshStandardMaterial({color:0x6a6658,roughness:.9}));
    const stem=new T.Mesh(new T.CylinderGeometry(.055,.085,.63,8),new T.MeshStandardMaterial({color:0x8b7048,roughness:.85}));
    this.beaconLight=new T.Mesh(new T.SphereGeometry(.12,10,8),new T.MeshStandardMaterial({color:0x514b43,emissive:0x000000,roughness:.6}));
    base.position.y=.09;stem.position.y=.43;this.beaconLight.position.y=.82;
    this.surveyProps.add(base,stem,this.beaconLight);this.surveyProps.position.copy(floor);const oldStep=this.surface.stepTo;this.surface.stepTo=(from,x,z)=>{const next=oldStep(from,x,z);return next&&Math.hypot(next.x-floor.x,next.z-floor.z)>=HERO_RADIUS+.27?next:null;};this.view.scene.getObjectByName('M02_Terrace_World').add(this.surveyProps);
    this.pose(0,0);
  }
  activeRoute(){return M02_QUIET_SURVEY_ROUTES[this.stage]||null;}
  goalPos(){
    const route=this.activeRoute();const point=route?.at(-1)||[this.entry[0],this.entry[2]];
    const y=this.surface.groundHeight(point[0],point[1],999);
    return [point[0],y,point[1]];
  }
  get inProximity(){return !!surveyPrompts[this.stage]&&this.near(this.goalPos(),1.1);}
  get prompt(){return this.inProximity?surveyPrompts[this.stage]:'';}
  get status(){return {...super.status,label:surveyLabels[this.stage]||'Survey bypassed',surveyEvidence:this.surveyEvidence,quietSurvey:true};}
  action(){
    if(!this.inProximity)return false;
    this.setCheckpoint(this.p);this.assist=false;this.way=1;
    if(this.stage==='surveyCanal'){this.surveyEvidence=1;this.stage='surveyBeacon';this.emit('surveyChannel',[['VERRIN / RADIO','The channel is flowing. Checking the outlying beacon.']]);}
    else if(this.stage==='surveyBeacon'&&this.surveyEvidence===1){this.surveyEvidence=2;this.stage='surveyReturn';this.beaconLight.material.color.setHex(0x8fcabe);this.beaconLight.material.emissive.setHex(0x2d7162);this.emit('surveyRestored',[['VERRIN / RADIO','The beacon was dark. It is working now.']]);}
    else if(this.stage==='surveyReturn'&&this.surveyEvidence===2){this.surveyEvidence=3;this.stage='done';this.neutral=true;this.emit('surveyReported',[['VERRIN / RADIO','Survey sent. I am returning to Taro.']]);}
    else return false;
    return true;
  }
  retry(){if(this.stage==='done'||this.stage==='bypassed')return;super.retry();}
  tick(dt,c,token){
    const h=super.tick(dt,c,token);
    if(h&&this.stage==='done'&&this.surveyEvidence===3){
      const receipt=Object.freeze({phase:this.phase,sourceToken:token,currencyDelta:0,completeSourcePhase:true,reason:'verified physical M02 survey report'});surveyReceipts.add(receipt);return receipt;
    }
    return h;
  }
}
function disposeObjectTree(root, seen = new WeakSet()) {
  if (!root) return;
  safe(() => root.removeFromParent());
  safe(() => root.traverse(o => {
    const items = [o.geometry, o.skeleton];
    for (const m of [o.material].flat().filter(Boolean)) {
      items.push(m);
      for (const v of Object.values(m)) if (v?.isTexture) items.push(v);
    }
    for (const x of items) if (x && !seen.has(x)) { seen.add(x); safe(() => x.dispose?.()); }
  }));
}

async function verifyActorBytes(pin, fetchAsset, signal, subtle) {
  const raw = await fetchAsset(pin.name, signal);
  const bytes = raw instanceof ArrayBuffer ? new Uint8Array(raw) : new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  if (bytes.byteLength !== pin.bytes) throw Error('M02 terrace hero size mismatch');
  const h = Array.from(new Uint8Array(await subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
  if (h !== pin.sha256 || signal?.aborted) throw Error('M02 terrace hero SHA/abort');
  return bytes;
}

export async function mountM02Terrace({
  gate,
  fetchAsset,
  loader,
  signal,
  search = '',
  human = false,
  reducedMotion = false,
  timeoutMs = 10000,
  subtle = globalThis.crypto?.subtle,
}) {
  if (gate?.mission !== 'M02' || !gate.sourcePhase || !subtle) {
    return { active: false, reason: 'M02 terrace source gate inactive' };
  }
  if (typeof fetchAsset !== 'function' || typeof loader?.parseAsync !== 'function') {
    return { active: false, reason: 'M02 terrace loader unavailable' };
  }

  let closed = false, worldGroup = null, propObj = null, actorRoot = null, actor = null, taroBundle = null, taroRoot = null, taroMixer = null, view = null, abortTimer, abortFn;
  const ac = new AbortController();
  // The terrace owns fresh decoded roots, including collision/source geometry
  // omitted by batching. Clones share resources; retire each exactly once.
  const gliderRoots = new Set(), disposed = new WeakSet();
  const own = root => { if (closed) disposeObjectTree(root, disposed); else gliderRoots.add(root); return root; };
  // Native host uses a raw GLTFLoader (no meshopt decoder configured). Keep this
  // scoped loader distinct from the transport's independent disposal ownership.
  const gliderLoader = { async parseAsync(...args) {
    const g = await loader.parseAsync(...args);
    own(g.scene);
    if (closed || ac.signal.aborted) throw Error('late M02 glider decode');
    return g;
  } };

  const detach = () => {
    if (closed) return;
    closed = true;
    ac.abort();
    safe(() => actor?.reset());
    safe(() => { taroMixer?.stopAllAction(); if (taroRoot) taroMixer?.uncacheRoot(taroRoot); });
    disposeObjectTree(actorRoot, disposed);
    // Taro's validated bundle owns its original root; do not dispose it twice.
    safe(() => taroRoot?.removeFromParent());
    safe(() => taroBundle?.dispose?.());
    disposeObjectTree(propObj, disposed);
    disposeObjectTree(worldGroup, disposed);
    for (const root of gliderRoots) disposeObjectTree(root, disposed);
    gliderRoots.clear();
    safe(() => view?.marker?.geometry?.dispose());
    safe(() => view?.marker?.material?.dispose());
    safe(() => view?.scene?.clear());
  };

  const work = async () => {
    const heroPin = human
      ? HUMAN_ASSETS.pose
      : { name: 'Verrin_v002_PosePreview.glb', ...M11_HASHES['Verrin_v002_PosePreview.glb'] };
    const [gliderPrep, heroGltf, taroLoaded] = await Promise.all([
      loadM02GliderBundle({ search, fetchAsset, loader: gliderLoader, subtle, signal: ac.signal }).then(b => {
        own(b.template); own(b.dynamicTemplate);
        if (closed || ac.signal.aborted) throw Error('late M02 glider bundle');
        return b;
      }),
      (async () => {
        const bytes = await verifyActorBytes(heroPin, fetchAsset, ac.signal, subtle);
        const g = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
        if (closed || ac.signal.aborted) { disposeObjectTree(g.scene, disposed); throw Error('late M02 hero'); }
        actorRoot = g.scene;
        return g;
      })(),
      loadTaroVisual({ fetchAsset, loader, subtle, signal: ac.signal, timeoutMs: Math.min(timeoutMs, 8000) }).then(b => {
        if (closed || ac.signal.aborted) { b.dispose(); throw Error('late M02 taro'); }
        taroBundle = b;
        return b;
      }),
    ]);
    if (closed || ac.signal.aborted) throw Error('M02 terrace aborted');

    // Guard canon explicitly: never load or substitute Glider Child for Taro.
    const taroId = String(taroLoaded.root?.name ?? '');
    if (/glider.?child|epilogue.?child/i.test(taroId)) throw Error('Glider Child cannot replace Taro in M02');

    // Verify 59-bone native human rig.
    const bones = new Set();
    heroGltf.scene.traverse(o => { if (o.isSkinnedMesh) o.skeleton.bones.forEach(b => bones.add(b)); });
    if (bones.size !== 59) throw Error('M02 terrace hero rig bone mismatch: ' + bones.size);
    actor = bindActor(heroGltf, ['Idle', 'Walk', 'Turn', 'LandContact']);

    const surface = createM02TerraceSurface(gliderPrep.geometry);
    const routeStats = validateM02TerraceRoutes(surface);

    // Clone world template and single unique glider prop.
    worldGroup = gliderPrep.template.clone(true);
    worldGroup.name = 'M02_Terrace_World';
    propObj = gliderPrep.dynamicTemplate.clone(true);
    propObj.name = M02_GLIDER_PROP_NAME;

    // Ground native adult Taro beside the terrace entry railing, facing Verrin.
    taroRoot = taroLoaded.root;
    taroRoot.name = 'M02_Taro_Helper';
    const [hx, hy, hz] = gliderPrep.helperAnchor;
    const hGround = surface.groundHeight(hx, hz, hy + 0.4);
    taroRoot.position.set(hx, hGround > -20 ? hGround : hy, hz);
    taroRoot.rotation.y = Math.atan2(hx - gliderPrep.addendum.return_gltf[0], hz - gliderPrep.addendum.return_gltf[2]);
    taroMixer = new T.AnimationMixer(taroRoot);
    const tIdle = taroMixer.clipAction(taroLoaded.idle);
    const tWave = taroMixer.clipAction(taroLoaded.gesture);
    tWave.setLoop(T.LoopOnce, 1);
    tWave.clampWhenFinished = true;
    tIdle.play();
    const taro = {
      root: taroRoot,
      waveDuration: taroLoaded.gesture.duration,
      playIdle() { tWave.fadeOut(0.16); tIdle.reset().fadeIn(0.16).play(); },
      playWave() { tIdle.fadeOut(0.12); tWave.reset().fadeIn(0.12).play(); },
      update(dt) { taroMixer.update(Math.max(0, dt)); taroRoot.updateMatrixWorld(true); },
    };

    // Warm dawn Sunstone Canyon scene lighting.
    const scene = new T.Scene();
    const skyColor = 0xe6be93;
    scene.background = new T.Color(skyColor);
    scene.fog = new T.FogExp2(0xdab087, 0.0085);
    scene.add(new T.HemisphereLight(0xffebd0, 0x5c6e73, 1.85));
    const sun = new T.DirectionalLight(0xffe0b2, 2.35);
    sun.position.set(-18, 22, 16);
    scene.add(sun);
    const fill = new T.DirectionalLight(0x7fd1c9, 0.55);
    fill.position.set(16, 8, -14);
    scene.add(fill);

    const marker = new T.Mesh(
      new T.RingGeometry(0.38, 0.52, 28),
      new T.MeshBasicMaterial({ color: 0xe8c468, side: T.DoubleSide })
    );
    marker.rotation.x = -Math.PI / 2;

    view = { scene, camera: new T.PerspectiveCamera(56, 1, 0.05, 220), marker };
    scene.add(worldGroup, propObj, heroGltf.scene, taroRoot, marker);

    const Runtime = gate.quietSurvey ? QuietSurveyWalk : TerraceGliderWalk;
    const runtime = new Runtime({
      surface,
      view,
      actor,
      taro,
      prop: propObj,
      addendum: gliderPrep.addendum,
      helperAnchor: gliderPrep.helperAnchor,
      phase: gate.sourcePhase,
      token: gate.sourceToken,
      reducedMotion,
    });

    return {
      active: true,
      runtime,
      view,
      detach,
      stats: {
        ...gliderPrep.stats,
        verifiedProxies: gliderPrep.verifiedProxies,
        routeChecks: routeStats.total,
        routeMinY: routeStats.minY,
        routeMaxY: routeStats.maxY,
        heroBones: bones.size,
        taroBones: taroLoaded.stats.bones,
        taroTriangles: taroLoaded.stats.triangles,
        visualRevision: gliderPrep.visualRevision,
        materialPool: gliderPrep.materialPool,
        visualTransport: gliderPrep.visualTransport,
      },
    };
  };

  try {
    return await Promise.race([
      work(),
      new Promise((_, reject) => {
        abortFn = () => { ac.abort(); reject(Error('M02 terrace cancelled')); };
        signal?.addEventListener('abort', abortFn, { once: true });
        if (signal?.aborted) abortFn();
        abortTimer = setTimeout(() => { ac.abort(); reject(Error('M02 terrace deadline')); }, timeoutMs);
      }),
    ]);
  } catch (err) {
    detach();
    return { active: false, reason: String(err?.message ?? err) };
  } finally {
    clearTimeout(abortTimer);
    signal?.removeEventListener('abort', abortFn);
  }
}
