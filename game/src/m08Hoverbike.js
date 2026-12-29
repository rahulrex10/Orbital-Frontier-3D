// Opt-in M08 actual hoverbike traversal and physical Kestrel boarding extension.
// Requires ?m08Bike=1&m08Hoverbike=1 (preset: false). Default and stock M08 remain untouched.
// Preserves original story, ordered wave/boss receipts, source race handoff, and currencyDelta: 0.
import * as T from 'three';
import { SOURCE, BEATS, ART } from './prototypes/loyalty/loyalty-transition.mjs';
import { MERIDIAN, MODES, FIXED_STEP, PIVOTS } from './prototypes/loyalty/dependencies/vehicle-controls.mjs';
import { eligible, FILES as LOYALTY_FILES } from './prototypes/loyalty/loyalty-adapter.mjs';
import { bindActor } from './prototypes/masswright/mobile/masswright-visual.mjs';
import { HUMAN_ASSETS } from './verrinHumanFamily.js';

export const FLAG = 'm08Hoverbike';
export const STEP = FIXED_STEP;
const REFUSAL_INDEX = BEATS.findIndex(b => b.kind === 'fixed_canon_refusal');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const finite = (x, d = 0) => (Number.isFinite(x) ? x : d);
const smooth = (cur, target, rate, h) => cur + (target - cur) * (1 - Math.exp(-rate * h));
const copy = s => JSON.parse(JSON.stringify(s));

const ACTOR_V002 = Object.freeze({
  name: 'Verrin_v002_PosePreview.glb',
  sha256: 'e1847f8311f88521f58d7c518093ac295e67d8220cf5880ad0108a09272cc9fc',
});

export function m08HoverbikeFiles(human = false) {
  const actor = human
    ? { name: HUMAN_ASSETS.pose.name, sha256: HUMAN_ASSETS.pose.sha256 }
    : ACTOR_V002;
  return Object.freeze({
    bike: Object.freeze({ name: 'M08_AethelMagBike_base.glb', sha256: LOYALTY_FILES.bike[1] }),
    kit: Object.freeze({ name: 'M08_meridian_modular_kit.glb', sha256: LOYALTY_FILES.kit[1] }),
    ship: Object.freeze({ name: 'm01_dock_kestrel.glb', sha256: LOYALTY_FILES.ship[1] }),
    actor: Object.freeze(actor),
  });
}

export function m08HoverbikeEnabled(search = '') {
  const q = new URLSearchParams(search || '');
  return q.get('m08Bike') === '1' && q.get(FLAG) === '1';
}

export const M08_BIKE_CONFIG = Object.freeze({
  ...MODES.bike,
  top: 24,
  boostTop: 29,
  accel: 11.5,
  brake: 17.5,
  coast: 2.2,
  steerRate: 8.2,
  lateral: 6.4,
  lean: 0.48,
  drift: 1,
  driftBoost: 2.2,
  hoverBase: 0.08,
  hoverAmp: 0.036,
  pitchAccel: 0.075,
  pitchBrake: -0.11,
  halfWidth: MODES.bike.width * 0.5, // 0.49m
  halfLength: 1.35,
  edgeMargin: 0.09,
});

// Single source of truth for the connected orbital skyway route (157.70m total, 21 GLB modules).
export const M08_ROUTE_SPECS = Object.freeze([
  Object.freeze({ len: 24, k: 0, zone: 'launch' }),
  Object.freeze({ len: MERIDIAN.curveRadius * Math.PI / 4, k: 1 / MERIDIAN.curveRadius, zone: 'corner1' }),
  Object.freeze({ len: 56, k: 0, zone: 'fork' }),
  Object.freeze({ len: MERIDIAN.curveRadius * Math.PI / 4, k: -1 / MERIDIAN.curveRadius, zone: 'corner2' }),
  Object.freeze({ len: 40, k: 0, zone: 'approach' }),
]);

export function makeM08HoverbikeTrack() {
  let s = 0, x = 0, z = 0, heading = 0;
  const pieces = [];
  function offset(k, h, l) {
    if (Math.abs(k) < 1e-9) return [Math.sin(h) * l, -Math.cos(h) * l];
    return [(Math.cos(h) - Math.cos(h + k * l)) / k, -(Math.sin(h + k * l) - Math.sin(h)) / k];
  }
  for (const p of M08_ROUTE_SPECS) {
    pieces.push({ ...p, s, x, z, heading });
    const [dx, dz] = offset(p.k, heading, p.len);
    x += dx; z += dz; heading += p.k * p.len; s += p.len;
  }
  const length = s;
  const forkStart = pieces[2].s; // ~42.85m
  const approachStart = pieces[4].s; // ~117.70m
  function pose(progress, lateral = 0) {
    const ss = clamp(progress, 0, length);
    const p = pieces.find(q => ss <= q.s + q.len + 1e-8) || pieces.at(-1);
    const u = ss - p.s;
    const [dx, dz] = offset(p.k, p.heading, u);
    const theta = p.heading + p.k * u;
    return {
      x: p.x + dx + Math.cos(theta) * lateral,
      z: p.z + dz + Math.sin(theta) * lateral,
      y: MERIDIAN.deckHeight,
      heading: theta,
      curvature: p.k,
      zone: p.zone,
    };
  }
  const checkpoints = Object.freeze([
    Object.freeze({ id: 'CP1', s: 22 }),
    Object.freeze({ id: 'FORK', s: forkStart + 26, branch: true }),
    Object.freeze({ id: 'CP3', s: approachStart + 8 }),
    Object.freeze({ id: 'FINISH', s: length }),
  ]);
  return { pieces, length, pose, checkpoints, forkStart, approachStart };
}

// Single source of truth: physical median + readable obstacles (guaranteed >= 1.65m passable gap).
const TRACK = makeM08HoverbikeTrack();
const FS = TRACK.forkStart;
export const M08_MEDIAN = Object.freeze({
  sStart: FS + 12, // ~54.85m
  sEnd: FS + 46,   // ~88.85m
  lat: 0,
  halfW: 0.34,
  kind: 'median',
});

export const M08_OBSTACLES = Object.freeze([
  // Left Maintenance Lane (tighter, cyan mag-rail boost reward): lat in [-3.11, -0.34]
  Object.freeze({ id: 'maint_crate_1', s: FS + 21, lat: -1.12, halfW: 0.56, halfL: 0.52, kind: 'crate', lane: 'left' }),
  Object.freeze({ id: 'maint_barrier_2', s: FS + 35, lat: -2.65, halfW: 0.62, halfL: 0.55, kind: 'barrier', lane: 'left' }),
  // Right Exposed Skyway (wider open view overlooking planet)
  Object.freeze({ id: 'sky_crate_1', s: FS + 28, lat: 2.68, halfW: 0.56, halfL: 0.52, kind: 'crate', lane: 'right' }),
  // Early approach chicane crate on outer shoulder (readable lesson before fork)
  Object.freeze({ id: 'launch_crate', s: 15, lat: 2.7, halfW: 0.56, halfL: 0.52, kind: 'crate', lane: 'main' }),
  // Final Dock Three approach braking lane barrier on outer edge
  Object.freeze({ id: 'approach_barrier', s: TRACK.approachStart + 18, lat: -2.55, halfW: 0.68, halfL: 0.55, kind: 'barrier', lane: 'main' }),
]);

export const M08_BOOST_STRIPS = Object.freeze([
  // Left maintenance mag-rail speed strip rewards threading the tighter line
  Object.freeze({ id: 'maint_boost', sStart: FS + 20, sEnd: FS + 39, latMin: -2.45, latMax: -1.25 }),
  // Brief Dock Three exit surge before corner 2
  Object.freeze({ id: 'exit_boost', sStart: FS + 48, sEnd: FS + 55, latMin: -0.9, latMax: 0.9 }),
]);

export const M08_BARKS = Object.freeze({
  start: 'LIRA / RADIO · Deck locks are closing. Hold the line — pick a lane at the fork.',
  fork: 'LIRA / RADIO · Maintenance cut left for boost, or exposed skyway right.',
  corner2: 'VERRIN · How much rail? — LIRA · Enough if you stop looking at the drop.',
  approach: 'LIRA / RADIO · Dock three. Light\'s on. Slow down and bring it in.',
  parked: 'VERRIN · Moving.',
});

export const M08_BOARDING = Object.freeze({
  dismountXs: Object.freeze({ left: -0.87, right: 0.87 }),
  dismountY: -0.27,
  // Local +Y walk coordinates correspond to -Z in deck space (heading straight toward Kestrel)
  rampTarget: Object.freeze([0, 4.65]),
  boardRadius: 0.65,
  rampHalfWidth: 3.10,
  rampFront: 5.0,
  rampBack: -1.2,
  shipLocalZ: -8.3,
  collarLocalZ: -10.8,
  departureLength: 28,
  departureAlignment: 3.4,
});

function readGamepads(overridePads) {
  if (overridePads) return Array.from(overridePads);
  try { return Array.from(globalThis.navigator?.getGamepads?.() || []); } catch { return []; }
}

const padAxis = (v, dz = 0.12) => {
  const n = finite(v);
  if (Math.abs(n) <= dz) return 0;
  return Math.sign(n) * Math.min(1, (Math.abs(n) - dz) / (1 - dz));
};

// Responsive simultaneous keyboard + touch + gamepad input mapping.
// Does not rewrite global input.js; layers analog W/S/stick/triggers cleanly for M08 hoverbike.
export function m08HoverbikeInput(input, overridePads = null, stage = null) {
  const has = k => input?.pressed?.has?.(k) ?? false;
  const keyDown = c => input?.keys?.has?.(c) ?? false;

  // Touch + keyboard axes from host Input
  const moveX = clamp(finite(input?.moveX), -1, 1);
  const moveY = clamp(finite(input?.moveY), -1, 1);

  const keyThrottle = keyDown('KeyW') || keyDown('ArrowUp') ? 1 : 0;
  const keyBrake = keyDown('KeyS') || keyDown('ArrowDown') ? 1 : 0;
  const stickThrottle = moveY > 0.12 ? clamp((moveY - 0.12) / 0.88, 0, 1) : 0;
  const stickBrake = moveY < -0.12 ? clamp((-moveY - 0.12) / 0.88, 0, 1) : 0;

  let throttle = Math.max(keyThrottle, stickThrottle, input?.firing ? 1 : 0);
  let brake = Math.max(keyBrake, stickBrake, input?.aim ? 1 : 0);
  let steer = moveX;
  let drift = !!(input?.heavyHeld || input?.padHeavy);
  let interact = has('confirm') || has('melee');
  let branch = has('lock') ? 'left' : has('jump') ? 'right' : null;
  let assist = has('swap');
  let skip = has('dash');
  let pause = has('pause');

  // Simultaneous gamepad analog blending (never cancels active touch/keyboard steering)
  const pad = readGamepads(overridePads).find(p => p?.connected);
  let gamepadActive = false, departurePitch = 0;
  if (pad) {
    const gx = padAxis(pad.axes?.[0], 0.12);
    departurePitch = -padAxis(pad.axes?.[3],0.12) || 0;
    const rt = clamp(finite(pad.buttons?.[7]?.value ?? (pad.buttons?.[7]?.pressed ? 1 : 0)), 0, 1);
    const lt = clamp(finite(pad.buttons?.[6]?.value ?? (pad.buttons?.[6]?.pressed ? 1 : 0)), 0, 1);
    const btnA = !!pad.buttons?.[0]?.pressed;
    const btnB = !!pad.buttons?.[1]?.pressed;
    const btnX = !!pad.buttons?.[2]?.pressed;
    const btnLB = !!pad.buttons?.[4]?.pressed;
    const btnRB = !!pad.buttons?.[5]?.pressed;
    if (Math.abs(gx) > Math.abs(steer)) steer = gx;
    throttle = Math.max(throttle, rt, btnA ? 1 : 0);
    brake = Math.max(brake, lt, btnB ? 1 : 0);
    drift = drift || btnLB;
    if (btnX) assist = true;
    gamepadActive = Math.abs(gx) > 0.05 || Math.abs(departurePitch)>0.05 || rt > 0.05 || lt > 0.05 || btnA || btnB || btnX || btnLB || btnRB;
  }

  const walkY = moveY !== 0 ? moveY : (throttle - brake);
  const side = steer > 0.2 ? 'right' : 'left';
  return {
    controls: {
      x: steer,
      y: stage === 'dawn_departure' ? departurePitch : clamp(walkY, -1, 1),
      steer,
      throttle: clamp(throttle, 0, 1),
      brake: clamp(brake, 0, 1),
      drift,
      interact,
      branch,
      assist,
      side,
    },
    skip,
    pause,
    gamepadActive,
    held: throttle > 0.1 || brake > 0.1 || drift || Math.abs(steer) > 0.15 || Math.abs(moveY) > 0.15,
  };
}

const neutralControls = c =>
  ['x', 'y', 'steer', 'throttle', 'brake'].every(k => Math.abs(finite(c?.[k])) < 0.08) &&
  !c?.interact && !c?.drift && !c?.assist && !c?.branch;

const initSimState = () => ({
  mission: 'M08',
  phaseIdx: 0,
  stage: 'conversation',
  mode: 'proposed_conversation',
  lineIndex: 0,
  refused: false,
  memorySeen: false,
  flags: { prototype_m08_refused_offer: false },
  wardenReceipt: null,
  bikeBranch: null,
  bikeDismounted: false,
  dismountSide: null,
  boarded: false,
  dawnDeparted: false,
  walkX: 0,
  walkY: 0,
  walkVX: 0,
  walkVY: 0,
  walkFacing: 0, // Verrin GLB front is -Z, facing straight toward Kestrel
  walkSpeed: 0,
  flightX: 0,
  flightY: 0,
  flightVX: 0,
  flightVY: 0,
  flightS: 0,
  flightSpeed: 0,
  t: 0,
  checkpoint: 'conversation',
  done: false,
  awaitNeutral: false,
  assistEnabled: false,
  bark: '',
  hits: 0,
  boostActive: false,
  trauma: 0,
});

export class M08HoverbikeSim {
  constructor({ runId = 'M08-hoverbike', reducedMotion = false, track = makeM08HoverbikeTrack() } = {}) {
    this.runId = String(runId);
    this.track = track;
    this.state = initSimState();
    this.saved = copy(this.state);
    this.paused = false;
    this.reducedMotion = !!reducedMotion;
    this.ticks = 0;
    this.lag = 0;
    this.recoveries = 0;
    this.events = [];
    this.interactHeld = false;
    this.assistHeld = false;
    this.bike = null;
    this.bikeSaved = null;
  }

  notify(type, detail) {
    this.events.push({ type, detail, tick: this.ticks, stage: this.state.stage });
    if (this.events.length > 160) this.events.shift();
  }

  checkpoint(name) {
    this.state.checkpoint = name;
    this.saved = copy(this.state);
    if (this.bike) this.bikeSaved = { ...this.bike };
    this.notify('checkpoint', name);
  }

  setPaused(v) {
    const was = this.paused;
    this.paused = !!v;
    this.lag = 0;
    this.interactHeld = false;
    this.assistHeld = false;
    if (was && !this.paused) this.state.awaitNeutral = true;
    return this.paused;
  }

  setReducedMotion(v) {
    this.reducedMotion = !!v;
    if (this.reducedMotion) this.state.trauma = 0;
    return this.reducedMotion;
  }

  toggleAssist() {
    this.state.assistEnabled = !this.state.assistEnabled;
    this.notify('assist', this.state.assistEnabled);
    return this.state.assistEnabled;
  }

  selectBranchHint(branch) {
    if (this.state.stage !== 'bike_route' || this.paused || !this.bike || this.bike.next >= 2) return false;
    if (!['auto', 'left', 'right'].includes(branch)) return false;
    this.bike.branchHint = branch;
    return true;
  }

  advanceLine() {
    const p = this.state;
    if (p.stage !== 'conversation' || this.paused || p.awaitNeutral) return false;
    if (p.lineIndex === REFUSAL_INDEX) return this.confirmRefusal();
    if (BEATS[p.lineIndex]?.kind === 'm01_source_recollection') p.memorySeen = true;
    p.lineIndex = Math.min(REFUSAL_INDEX, p.lineIndex + 1);
    this.notify('dialogue', BEATS[p.lineIndex].id);
    return true;
  }

  confirmRefusal() {
    const p = this.state;
    if (p.stage !== 'conversation' || p.lineIndex !== REFUSAL_INDEX || !p.memorySeen || this.paused || p.awaitNeutral) return false;
    p.refused = true;
    p.flags.prototype_m08_refused_offer = true;
    p.phaseIdx = 1;
    p.stage = 'source_warden_handoff';
    p.mode = 'source_boss_pending';
    this.checkpoint('refusal_fixed');
    this.notify('fixed_refusal', 'Canon refusal preserved');
    return true;
  }

  _initBike() {
    this.bike = {
      s: 0,
      lateral: 0,
      speed: 0,
      vlat: 0,
      lean: 0,
      pitch: 0,
      slip: 0,
      wheel: 0,
      steerVisual: 0,
      hoverPhase: 0,
      next: 0,
      branchHint: 'auto',
      branchPassed: null,
      recoveryTimer: 0,
      recovering: false,
      hitCooldown: 0,
      drifting: false,
      boosting: false,
      braking: false,
      cp: { s: 0, lateral: 0, next: 0, branchPassed: null },
    };
    this.bikeSaved = { ...this.bike };
  }

  acceptSourceWardenReceipt(r) {
    const p = this.state;
    if (p.stage !== 'source_warden_handoff' || p.wardenReceipt || !p.refused || this.paused) return false;
    if (r?.mission !== 'M08' || r.phaseIdx !== 1 || r.name !== SOURCE.phases[1].name || r.waveComplete !== true || r.bossComplete !== true || typeof r.id !== 'string' || !r.id.length) return false;
    p.wardenReceipt = { id: r.id, mission: 'M08', phaseIdx: 1, name: r.name, sourceWaveReceipt: true, sourceBossReceipt: true };
    p.phaseIdx = 2;
    p.stage = 'bike_route';
    p.mode = 'm08_hoverbike_route';
    p.bark = M08_BARKS.start;
    p.awaitNeutral = true;
    this._initBike();
    this.checkpoint('bike_start');
    this.notify('transition', 'Begin Meridian hoverbike chase');
    return true;
  }

  _requestBikeRecovery(reason) {
    const b = this.bike;
    if (!b || b.recovering) return false;
    b.recovering = true;
    b.recoveryTimer = 0.6;
    b.speed = 0; b.vlat = 0; b.lean = 0; b.pitch = 0; b.slip = 0; b.steerVisual = 0;
    b.drifting = false; b.boosting = false; b.braking = false;
    this.recoveries++;
    this.state.awaitNeutral = true;
    this.state.trauma = this.reducedMotion ? 0 : 0.45;
    this.notify('bike_recovery', reason);
    return true;
  }

  _restoreBikeCheckpoint() {
    const b = this.bike;
    if (!b) return;
    const c = b.cp;
    b.s = c.s; b.lateral = c.lateral; b.next = c.next; b.branchPassed = c.branchPassed;
    b.speed = 0; b.vlat = 0; b.lean = 0; b.pitch = 0; b.slip = 0; b.steerVisual = 0;
    b.recovering = false; b.recoveryTimer = 0; b.hitCooldown = 0.6;
    b.drifting = false; b.boosting = false; b.braking = false;
    this.notify('bike_recovered', c.next);
  }

  recover(reason = 'manual') {
    const p = this.state;
    if (p.done) return false;
    if (p.stage === 'bike_route' && this.bike) return this._requestBikeRecovery(reason);
    if (!['walk_ramp', 'dawn_departure'].includes(p.stage)) return false;
    const t = p.t;
    this.recoveries++;
    this.state = { ...copy(this.saved), t, done: false, awaitNeutral: true };
    this.interactHeld = false;
    this.notify('recovery', reason);
    return true;
  }

  interactDismount(side) {
    const p = this.state;
    if (p.stage !== 'bike_parked' || p.awaitNeutral || this.paused || !['left', 'right'].includes(side)) return false;
    const x=(this.bike?.lateral??0)+M08_BOARDING.dismountXs[side];
    if(Math.abs(x)>M08_BOARDING.rampHalfWidth){p.bark='No safe step this side. Select the other side.';return false;}
    p.bikeDismounted = true;
    p.dismountSide = side;
    p.stage = 'walk_ramp';
    p.mode = 'm08_boarding_walk';
    p.walkX = x;
    p.walkY = M08_BOARDING.dismountY;
    p.walkVX = 0;
    p.walkVY = 0;
    p.walkFacing = 0;
    p.walkSpeed = 0;
    p.awaitNeutral = true;
    p.bark = M08_BARKS.parked;
    this.checkpoint('bike_dismounted');
    this.notify('dismount', side);
    return true;
  }

  interactBoard() {
    const p = this.state;
    const dist = Math.hypot(p.walkX - M08_BOARDING.rampTarget[0], p.walkY - M08_BOARDING.rampTarget[1]);
    if (p.stage !== 'walk_ramp' || p.awaitNeutral || this.paused || !p.bikeDismounted || dist > M08_BOARDING.boardRadius || Math.hypot(p.walkVX, p.walkVY) > 2.6) {
      return false;
    }
    p.boarded = true;
    p.stage = 'dawn_departure';
    p.mode = 'm08_dawn_departure';
    p.flightX = 0; p.flightY = 0; p.flightVX = 0; p.flightVY = 0; p.flightS = 0; p.flightSpeed = 0;
    p.awaitNeutral = true;
    this.checkpoint('kestrel_boarded');
    this.notify('boarded', 'Kestrel boarded at Dock Three');
    return true;
  }

  _stepBike(input) {
    const b = this.bike, p = this.state, cfg = M08_BIKE_CONFIG;
    if (b.recovering) {
      b.recoveryTimer -= STEP;
      if (b.recoveryTimer <= 0) this._restoreBikeCheckpoint();
      return;
    }
    b.hoverPhase += STEP;
    b.hitCooldown = Math.max(0, b.hitCooldown - STEP);
    p.trauma = Math.max(0, p.trauma - STEP * 2.2);

    const prevS = b.s;
    let steer = clamp(finite(input.steer), -1, 1);
    const throttle = clamp(finite(input.throttle), 0, 1);
    const brake = clamp(finite(input.brake), 0, 1);
    if (input.branch) this.selectBranchHint(input.branch);

    // Optional steering-assist or branch-hint bias (manual steer always dominates)
    const inForkZone = b.s >= M08_MEDIAN.sStart - 10 && b.s <= M08_MEDIAN.sEnd + 2;
    if (p.assistEnabled && Math.abs(steer) < 0.18) {
      let desiredLat = b.lateral;
      if (inForkZone) {
        const targetLane = b.branchHint === 'right' ? 1.55 : b.branchHint === 'left' ? -1.75 : (b.lateral <= 0 ? -1.75 : 1.55);
        desiredLat = targetLane;
      }
      for (const ob of M08_OBSTACLES) {
        if (ob.s > b.s && ob.s - b.s < 14 && Math.abs(b.lateral - ob.lat) < ob.halfW + 0.9) {
          desiredLat = ob.lat < 0 ? Math.min(2.0, ob.lat + ob.halfW + 1.15) : Math.max(-2.0, ob.lat - ob.halfW - 1.15);
          if (b.s >= M08_MEDIAN.sStart - 1 && b.s <= M08_MEDIAN.sEnd + 1) {
            desiredLat = ob.lane === 'left' ? -1.95 : 1.45;
          }
          break;
        }
      }
      steer = clamp((desiredLat - b.lateral) * 0.95 - b.vlat * 0.12, -0.72, 0.72);
    } else if (b.branchHint !== 'auto' && inForkZone && b.s < M08_MEDIAN.sStart && Math.abs(steer) < 0.1) {
      const targetLat = b.branchHint === 'left' ? -1.6 : 1.6;
      steer = clamp((targetLat - b.lateral) * 0.75, -0.65, 0.65);
    }

    // Boost strip detection (Maintenance left lane rewards clean line)
    let onBoost = false;
    for (const strip of M08_BOOST_STRIPS) {
      if (b.s >= strip.sStart && b.s <= strip.sEnd && b.lateral >= strip.latMin && b.lateral <= strip.latMax) {
        onBoost = true; break;
      }
    }
    b.boosting = onBoost && brake < 0.05;
    p.boostActive = b.boosting;

    // Speed dynamics: brake always wins over throttle; smooth approach slowdown cue near Dock Three
    const effectiveTop = b.boosting ? cfg.boostTop : cfg.top;
    let accel;
    if (brake > 0.02) {
      accel = -cfg.brake * brake;
      b.braking = true;
    } else if (throttle > 0.02) {
      accel = cfg.accel * throttle + (b.boosting ? 7.5 : 0);
      b.braking = false;
    } else if (b.boosting) {
      accel = 6.5;
      b.braking = false;
    } else {
      accel = -cfg.coast;
      b.braking = false;
    }
    b.speed = clamp(b.speed + accel * STEP, 0, effectiveTop);

    // Drift / power-slide carve gives extra lateral agility and wider cyan trail
    const drifting = !!(input.drift && b.speed > 7 && Math.abs(steer) > 0.1 && brake < 0.05);
    b.drifting = drifting;

    const steerAuth = clamp(b.speed / 5.5, 0, 1) * (drifting ? 1.28 : 1.0);
    const latTarget = steer * cfg.lateral * steerAuth;
    b.vlat = smooth(b.vlat, latTarget, drifting ? 4.2 : cfg.steerRate, STEP);
    b.lateral += b.vlat * STEP;

    // Physical track edge check
    const limit = (MERIDIAN.width - cfg.width) * 0.5;
    if (Math.abs(b.lateral) > limit + cfg.edgeMargin) {
      this._requestBikeRecovery('off-track');
      return;
    }

    // Advance longitudinally
    b.s = clamp(b.s + b.speed * STEP, 0, this.track.length);

    // Physical median divider collision (blocks crossing center between Maintenance & Exposed lanes)
    if (b.s >= M08_MEDIAN.sStart && b.s <= M08_MEDIAN.sEnd) {
      const minDist = M08_MEDIAN.halfW + cfg.halfWidth;
      if (Math.abs(b.lateral - M08_MEDIAN.lat) < minDist) {
        const pushDir = b.lateral <= M08_MEDIAN.lat ? -1 : 1;
        b.lateral = M08_MEDIAN.lat + pushDir * minDist;
        b.vlat = pushDir * Math.max(2.4, Math.abs(b.vlat) * 0.5);
        if (b.hitCooldown <= 0) {
          b.speed *= 0.62;
          b.hitCooldown = 0.45;
          p.hits++;
          p.trauma = this.reducedMotion ? 0 : Math.min(1, p.trauma + 0.42);
          this.notify('median_scrape', pushDir < 0 ? 'left' : 'right');
        }
      }
    }

    // Environmental obstacle collision (cargo crates & lane barriers)
    for (const ob of M08_OBSTACLES) {
      if (Math.abs(b.s - ob.s) > ob.halfL + cfg.halfLength * 0.6) continue;
      const minW = ob.halfW + cfg.halfWidth;
      const dx = b.lateral - ob.lat;
      if (Math.abs(dx) < minW) {
        const pushDir = dx === 0 ? (ob.lat < 0 ? 1 : -1) : Math.sign(dx);
        b.lateral = clamp(ob.lat + pushDir * (minW + 0.04), -limit, limit);
        b.vlat = pushDir * 3.2;
        if (b.hitCooldown <= 0) {
          b.speed *= 0.52;
          b.hitCooldown = 0.55;
          p.hits++;
          p.trauma = this.reducedMotion ? 0 : Math.min(1, p.trauma + 0.6);
          this.notify('obstacle_hit', ob.id);
        }
      }
    }

    // Radio barks along the route
    if (prevS < this.track.forkStart - 6 && b.s >= this.track.forkStart - 6) p.bark = M08_BARKS.fork;
    else if (prevS < M08_MEDIAN.sEnd && b.s >= M08_MEDIAN.sEnd) p.bark = M08_BARKS.corner2;
    else if (prevS < this.track.approachStart && b.s >= this.track.approachStart) p.bark = M08_BARKS.approach;

    // Visual attitude: rotor spin, handlebar counter-steer, roll banking, accel pitch-up / brake dive
    b.wheel = (b.wheel + (b.speed * STEP) / cfg.wheelRadius) % (Math.PI * 2);
    b.steerVisual = smooth(b.steerVisual, -steer * 0.38, 9, STEP);
    b.lean = smooth(b.lean, -steer * cfg.lean * clamp(b.speed / 9, 0, 1), 8, STEP);
    const targetPitch = b.braking && b.speed > 1.5
      ? cfg.pitchBrake * clamp(brake || 0.7, 0.2, 1)
      : (throttle > 0.1 || b.boosting)
        ? cfg.pitchAccel * (b.boosting ? 1.25 : throttle)
        : 0;
    b.pitch = smooth(b.pitch, targetPitch, 7, STEP);
    b.slip = smooth(b.slip, drifting ? -steer * 0.24 : -b.vlat * 0.028, drifting ? 4.0 : 6.0, STEP);

    // Checkpoints & actual physical branch verification
    while (b.next < this.track.checkpoints.length) {
      const cp = this.track.checkpoints[b.next];
      if (prevS >= cp.s || b.s + 1e-8 < cp.s) break;
      if (cp.branch) {
        // Actual physical position around the median determines branch — no silent auto-teleport!
        b.branchPassed = b.lateral < 0 ? 'left' : 'right';
        this.notify('branch', b.branchPassed);
      }
      b.next++;
      b.cp = { s: cp.s, lateral: clamp(b.lateral, -limit + 0.2, limit - 0.2), next: b.next, branchPassed: b.branchPassed };
      this.notify('checkpoint', cp.id);
      if (cp.id === 'FINISH') {
        p.bikeBranch = b.branchPassed;
        p.stage = 'bike_parked';
        p.mode = 'm08_parked_dismount';
        p.boostActive = false;
        p.bark = M08_BARKS.parked;
        p.awaitNeutral = true;
        b.speed = 0; b.vlat = 0; b.lean = 0; b.pitch = 0; b.slip = 0;
        b.drifting = false; b.boosting = false; b.braking = false;
        this.checkpoint('bike_parked');
        this.notify('bike_arrival', 'Parked on Dock Three grating deck');
        break;
      }
    }
  }

  tick(input = {}) {
    const p = this.state;
    const press = !!input.interact && !this.interactHeld;
    this.interactHeld = !!input.interact;
    const assistEdge = !!input.assist && !this.assistHeld;
    this.assistHeld = !!input.assist;
    if (p.awaitNeutral) {
      if (p.stage === 'bike_route' && this.bike?.recovering) {
        this._stepBike({});
        return;
      }
      if (neutralControls(input)) p.awaitNeutral = false;
      return;
    }

    if (assistEdge && p.stage === 'bike_route') this.toggleAssist();
    if (p.stage === 'conversation') {
      if (press) this.advanceLine();
      return;
    }
    if (p.stage === 'source_warden_handoff') return;
    if (p.stage === 'bike_route') {
      this._stepBike(input);
      return;
    }
    if (p.stage === 'bike_parked') {
      if (press) this.interactDismount(['left', 'right'].includes(input.side) ? input.side : 'left');
      return;
    }
    if (p.stage === 'walk_ramp') {
      let x = clamp(finite(input.x), -1, 1);
      let y = clamp(finite(input.y), -1, 1);
      const n = Math.hypot(x, y);
      if (n > 1) { x /= n; y /= n; }
      p.walkVX += STEP * (x * 22 - 6 * p.walkVX);
      p.walkVY += STEP * (y * 22 - 6 * p.walkVY);
      const nx=p.walkX+STEP*p.walkVX,ny=p.walkY+STEP*p.walkVY;
      const parked=this.bike?.lateral??0, clips=(x,y)=>Math.abs(x-parked)<M08_BIKE_CONFIG.halfWidth+.28&&Math.abs(y)<M08_BIKE_CONFIG.halfLength+.28;
      // Keep the actor's footprint outside the actual parked bike, allow sliding alongside it.
      if(!clips(nx,ny)){p.walkX=nx;p.walkY=ny;}
      else {if(!clips(p.walkX,ny))p.walkY=ny;else p.walkVY=0;if(!clips(nx,p.walkY))p.walkX=nx;else p.walkVX=0;}
      p.walkSpeed = Math.hypot(p.walkVX, p.walkVY);
      if (p.walkSpeed > 0.12) {
        // Verrin GLB front is -Z; +walkY maps to -Z, +walkX maps to +X
        p.walkFacing = Math.atan2(-p.walkVX, p.walkVY);
      }
      if (Math.abs(p.walkX) > M08_BOARDING.rampHalfWidth || p.walkY < M08_BOARDING.rampBack || p.walkY > M08_BOARDING.rampFront) {
        this.recover('Left safe Dock Three boarding deck');
        return;
      }
      if (press) this.interactBoard();
      return;
    }
    if (p.stage === 'dawn_departure') {
      const x = clamp(finite(input.x), -1, 1);
      const y = clamp(finite(input.y), -1, 1);
      const th = clamp(finite(input.throttle)-finite(input.brake), 0, 1);
      p.flightVX += STEP * (x * 38 - 5 * p.flightVX);
      p.flightVY += STEP * (y * 34 - 5 * p.flightVY);
      p.flightSpeed += (th * 19 - p.flightSpeed) * (1 - Math.exp(-4 * STEP));
      p.flightX += STEP * p.flightVX;
      p.flightY += STEP * p.flightVY;
      p.flightS += STEP * p.flightSpeed;
      if (Math.hypot(p.flightX, p.flightY) > M08_BOARDING.departureAlignment + 0.9) {
        this.recover('Dawn departure alignment missed');
        return;
      }
      if (p.flightS >= M08_BOARDING.departureLength) {
        if (Math.hypot(p.flightX, p.flightY) > M08_BOARDING.departureAlignment) {
          this.recover('Dawn departure gate missed');
          return;
        }
        p.dawnDeparted = true;
        p.done = true;
        p.stage = 'source_flight_handoff';
        this.notify('handoff', 'Returning to Nocturne Breakout source race');
      }
    }
  }

  advance(dt, input = {}) {
    if (this.paused || this.state.done || !Number.isFinite(dt) || dt <= 0) return this.snapshot();
    this.lag += Math.min(dt, 0.25);
    const n = Math.floor((this.lag + 1e-10) / STEP);
    this.lag = Math.max(0, this.lag - n * STEP);
    for (let i = 0; i < n && !this.state.done; i++) {
      const c = typeof input === 'function' ? input(this.snapshot()) : input;
      this.ticks++;
      this.state.t += STEP;
      this.tick(c || {});
    }
    return this.snapshot();
  }

  currentBeat() {
    const p = this.state;
    if (p.stage === 'conversation') return BEATS[p.lineIndex];
    if (p.stage === 'dawn_departure') return BEATS[REFUSAL_INDEX + 1];
    return null;
  }

  snapshot() {
    const p = this.state;
    let bike = null;
    if (this.bike) {
      const b = this.bike;
      const pose = this.track.pose(b.s, b.lateral);
      const bob = this.reducedMotion ? 0 : Math.sin(b.hoverPhase * 7.2) * M08_BIKE_CONFIG.hoverAmp * (0.45 + 0.55 * clamp(b.speed / 12, 0, 1));
      bike = {
        progress: b.s,
        trackLength: this.track.length,
        lateral: b.lateral,
        speed: b.speed,
        vlat: b.vlat,
        lean: this.reducedMotion ? 0 : b.lean,
        pitch: this.reducedMotion ? 0 : b.pitch,
        slip: this.reducedMotion ? 0 : b.slip,
        wheel: b.wheel,
        steerVisual: b.steerVisual,
        hoverOffset: bob,
        checkpoint: b.next,
        branchHint: b.branchHint,
        branchPassed: b.branchPassed,
        recovering: b.recovering,
        drifting: b.drifting,
        boosting: b.boosting,
        braking: b.braking,
        ...pose,
      };
    }
    const boardDist = Math.hypot(p.walkX - M08_BOARDING.rampTarget[0], p.walkY - M08_BOARDING.rampTarget[1]);
    return {
      ...copy(p),
      ticks: this.ticks,
      recoveries: this.recoveries,
      paused: this.paused,
      reducedMotion: this.reducedMotion,
      bike,
      nearBoard: p.stage === 'walk_ramp' && boardDist <= M08_BOARDING.boardRadius,
      boardDist,
      currentBeat: this.currentBeat(),
      sourcePhase: SOURCE.phases[p.phaseIdx],
    };
  }
}

const hashHex = async b => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', b)), n => n.toString(16).padStart(2, '0')).join('');
const toArrayBuffer = b => (b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const collectResources = (root, set) => root?.traverse(o => {
  if (o.geometry) set.add(o.geometry);
  if (o.skeleton) set.add(o.skeleton);
  for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
    if (!m) continue;
    set.add(m);
    for (const v of Object.values(m)) if (v?.isTexture) set.add(v);
  }
});
const disposeOwned = set => {
  try { for (const r of set) try { r?.dispose?.(); } catch {} } finally { set.clear(); }
};

// Apply authentic forward-leaning riding posture to Verrin's 59-bone skeleton on BikeSeat_Rider.
function captureRestPose(root) {
  const rest = new Map();
  root.traverse(o => { if (o.isBone && o.name) rest.set(o.name, { q: o.quaternion.clone(), p: o.position.clone() }); });
  return rest;
}
function applyRiderPose(rest, root, { lean = 0, accel = 0, reducedMotion = false, grips=[] } = {}) {
  const setE = (name, rx, ry, rz) => {
    const o = root.getObjectByName(name);
    const r = rest.get(name);
    if (!o || !r) return;
    o.quaternion.copy(r.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'XYZ')));
  };
  const tuck = reducedMotion ? 0 : clamp(accel, -0.1, 0.25);
  const bank = reducedMotion ? 0 : clamp(lean, -0.45, 0.45);
  // Subtle forward sport-bike lean; arms reach toward BikeGrip_Left / BikeGrip_Right
  setE('Spine', -0.78-tuck*0.15, 0, bank*0.10);
  setE('Spine1', -0.40-tuck*0.10, 0, bank*0.06);
  setE('Chest', -0.22, 0, bank*0.05);
  setE('Head', 0.80+tuck*0.1, -bank*0.2, 0);
  setE('UpperArmL', -0.68, 0.14, 0.16);
  setE('UpperArmR', -0.68, -0.14, -0.16);
  setE('ForearmL', -0.42, 0, 0);
  setE('ForearmR', -0.42, 0, 0);
  setE('ThighL', -0.92, 0.12, 0.22);
  setE('ThighR', -0.92, -0.12, -0.22);
  setE('ShinL', 1.15, 0, 0);
  setE('ShinR', 1.15, 0, 0);
  setE('FootL', -0.2, 0, 0);
  setE('FootR', -0.2, 0, 0);
  // Exact pinned native bone lengths, authored grip targets. Solve the two arms
  // after baseline torso tuck; no mesh scaling or unrelated skeleton changes.
  root.updateWorldMatrix(true,true);
  for(const [i,side] of ['L','R'].entries())if(grips[i])settleRiderGrip(root,side,grips[i]);
}
function settleRiderGrip(root,side,grip){
 const upper=root.getObjectByName('UpperArm'+side),lower=root.getObjectByName('Forearm'+side),hand=root.getObjectByName('Hand'+side);
 if(!upper||!lower||!hand)throw Error('M08 arm joint missing');
 const pos=o=>o.getWorldPosition(new T.Vector3());
 const a=pos(upper),b=pos(lower),c=pos(hand),goal=pos(grip),l1=a.distanceTo(b),l2=b.distanceTo(c),axis=goal.clone().sub(a),distance=axis.length();
 if(l1<.05||l2<.05||distance<.001)throw Error('M08 arm invalid');
 const len=clamp(distance,Math.abs(l1-l2)+.001,l1+l2-.001);axis.normalize();
 const along=(l1*l1+len*len-l2*l2)/(2*len),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const pole=new T.Vector3(side==='L'?-1:1,-.55,0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-6)pole.set(0,-1,0).addScaledVector(axis,axis.y);pole.normalize();
 const elbow=a.clone().addScaledVector(axis,along).addScaledVector(pole,height),end=a.clone().addScaledVector(axis,len);
 const aim=(bone,child,target)=>{const from=pos(child).sub(pos(bone)).normalize(),to=target.clone().sub(pos(bone)).normalize();const delta=new T.Quaternion().setFromUnitVectors(from,to),world=bone.getWorldQuaternion(new T.Quaternion());bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(world));bone.updateWorldMatrix(false,true);};
 aim(upper,lower,elbow);aim(lower,hand,end);
}
function restoreRestPose(rest, root) {
  for (const [name, r] of rest) {
    const o = root.getObjectByName(name);
    if (o) { o.quaternion.copy(r.q); o.position.copy(r.p); }
  }
}

export class M08HoverbikeAdapter {
  constructor({ THREE: TMod = T, scene, camera, gate, readAsset, parseGLB, human = false, timeoutMs = 12000, reducedMotion = false, onAttach } = {}) {
    this.T = TMod;
    this.scene = scene;
    this.camera = camera;
    this.gate = gate;
    this.readAsset = readAsset;
    this.parseGLB = parseGLB;
    this.human = !!human;
    this.timeoutMs = timeoutMs;
    this.onAttach = onAttach;
    this.track = makeM08HoverbikeTrack();
    this.sim = new M08HoverbikeSim({ runId: gate?.runId, reducedMotion, track: this.track });
    this.owned = new Set();
    this.abort = new AbortController();
    this.state = 'idle';
    this.closed = false;
    this.ticket = null;
    this.acked = false;
    this.riderOnBike = true;
    this.camPos = new this.T.Vector3();
    this.camLook = new this.T.Vector3();
    this.camInitialized = false;
    this.lastRenderT = 0;
  }

  _mesh(geo, mat, parent, name) {
    this.owned.add(geo);
    this.owned.add(mat);
    const m = new this.T.Mesh(geo, mat);
    m.name = name;
    parent.add(m);
    return m;
  }

  async mount() {
    if (!eligible(this.gate) || this.state !== 'idle') {
      return { ok: false, fallback: true, reason: 'ineligible M08 source race / receipt' };
    }
    this.state = 'loading';
    let timer, rejectAbort;
    const stop = new Promise((_, reject) => {
      rejectAbort = () => reject(Error('cancelled'));
      this.abort.signal.addEventListener('abort', rejectAbort, { once: true });
      timer = setTimeout(() => reject(Error('timeout')), this.timeoutMs);
    });
    const files = m08HoverbikeFiles(this.human);
    const load = async (key, spec) => {
      const bytes = toArrayBuffer(await this.readAsset(spec.name, this.abort.signal));
      if (this.closed) throw Error('cancelled');
      if ((await hashHex(bytes)) !== spec.sha256) throw Error('hash ' + spec.name);
      if(this.closed||this.abort.signal.aborted)throw Error('cancelled');
      const gltf = await this.parseGLB(bytes, spec.name);
      if (this.closed) {
        const s = new Set(); collectResources(gltf.scene, s); disposeOwned(s);
        throw Error('cancelled');
      }
      collectResources(gltf.scene, this.owned);
      return [key, gltf];
    };

    try {
      const loaded = Object.fromEntries(await Promise.race([
        Promise.all(Object.entries(files).map(([k, spec]) => load(k, spec))),
        stop,
      ]));
      if (this.closed) throw Error('cancelled');

      const T = this.T;
      const reqNode = (g, n) => { const o = g.getObjectByName(n); if (!o) throw Error('missing ' + n); return o; };
      for (const n of [ART.bikeRoot, ART.bikeSeat, ART.dismountLeft, ART.dismountRight, ...PIVOTS.bike.spin, ...PIVOTS.bike.steer]) {
        reqNode(loaded.bike.scene, n);
      }
      for (const n of [...ART.trackNodes, ART.rampNode, ART.dockNode, 'P_MeridianStationRib', 'P_MeridianSkywayTruss', 'P_MeridianTrackSupport', 'P_MeridianRailing4', 'P_MeridianArchiveGate', 'P_MeridianLaneBarrier', 'P_MeridianCargoCrate', 'P_MeridianLantern', 'P_MeridianCitySpire', 'P_MeridianDockLatch']) {
        reqNode(loaded.kit.scene, n);
      }
      reqNode(loaded.ship.scene, ART.kestrelRoot);
      reqNode(loaded.ship.scene, ART.kestrelCockpit);

      // Build scene root + atmosphere
      this.root = new T.Group();
      this.root.name = 'M08_Hoverbike_Kestrel_Sequence';
      this.road = new T.Group();
      this.park = new T.Group();
      this.env = new T.Group();
      this.departure = new T.Group();
      this.root.add(this.env, this.road, this.park, this.departure);

      const cloneKit = n => { const o = reqNode(loaded.kit.scene, n).clone(true); o.position.set(0, 0, 0); return o; };

      // ── Connected Modular Track (21 pieces, zero gaps) ──
      this.trackModules = [];
      for (const piece of this.track.pieces) {
        const curved = piece.k !== 0;
        const unitLen = curved ? MERIDIAN.curveRadius * MERIDIAN.curveAngle : MERIDIAN.straightModule;
        const count = Math.round(piece.len / unitLen);
        for (let i = 0; i < count; i++) {
          const sMid = piece.s + (i + 0.5) * unitLen;
          const p = this.track.pose(sMid);
          const o = cloneKit(curved ? ART.trackNodes[1] : ART.trackNodes[0]);
          o.position.set(p.x, 0, p.z);
          o.rotation.y = -p.heading;
          if (piece.k < 0) o.scale.x *= -1;
          this.road.add(o);
          this.trackModules.push(o);

          // Structural support pylon beneath every other deck piece
          if (i % 2 === 0) {
            const sup = cloneKit('P_MeridianTrackSupport');
            sup.position.set(p.x, -0.02, p.z);
            sup.rotation.y = -p.heading;
            this.env.add(sup);
          }
          // Overhead curved station ribs for unmistakable Bible v3 skyway silhouette
          if (curved || (piece.zone === 'launch' && i % 2 === 0) || (piece.zone === 'approach' && i % 2 === 1)) {
            const rib = cloneKit('P_MeridianStationRib');
            rib.position.set(p.x, 0.25, p.z);
            rib.rotation.y = -p.heading;
            rib.scale.set(1.06, 1.05, 1);
            this.env.add(rib);
          }
          // Exposed outer skyway guardrail & warm amber lanterns
          if (piece.zone === 'fork' || piece.zone === 'approach' || curved) {
            const rail = cloneKit('P_MeridianRailing4');
            const pr = this.track.pose(sMid, 3.48);
            rail.position.set(pr.x, 0.36, pr.z);
            rail.rotation.y = -p.heading;
            rail.scale.z = curved ? 1.5 : 2.0;
            this.env.add(rail);
            if (i % 2 === 0) {
              const lant = cloneKit('P_MeridianLantern');
              const pl = this.track.pose(sMid, piece.zone === 'approach' ? -3.3 : 3.3);
              lant.position.set(pl.x, 0.36, pl.z);
              lant.rotation.y = -p.heading;
              this.env.add(lant);
            }
          }
        }
      }

      // Continuous glowing pale-cyan mag-rail strip + Left Maintenance overhead trusses + boost strips
      const cyanRailMat = new T.MeshBasicMaterial({ color: 0x7df6ff });
      const amberMat = new T.MeshBasicMaterial({ color: 0xffb85c });
      const boostMat = new T.MeshBasicMaterial({ color: 0x3ef0ff });
      for (let s0 = 0; s0 < this.track.length - 1.5; s0 += 3.2) {
        if (s0 >= M08_MEDIAN.sStart && s0 <= M08_MEDIAN.sEnd) {
          // Split glowing rail strips into both branches so fork choice reads unmistakably!
          for (const [lat, mat] of [[-1.95, cyanRailMat], [1.95, amberMat]]) {
            const p = this.track.pose(s0, lat);
            const seg = this._mesh(new T.BoxGeometry(0.18, 0.03, 2.8), mat, this.env, 'lane_guide_' + s0.toFixed(0));
            seg.position.set(p.x, 0.40, p.z);
            seg.rotation.y = -p.heading;
          }
        } else {
          const p = this.track.pose(s0, 0);
          const seg = this._mesh(new T.BoxGeometry(0.22, 0.03, 2.8), cyanRailMat, this.env, 'center_rail_' + s0.toFixed(0));
          seg.position.set(p.x, 0.40, p.z);
          seg.rotation.y = -p.heading;
        }
      }
      // Left Maintenance lane trusses (framed cleanly overhead above left lane)
      for (let s = M08_MEDIAN.sStart + 2; s < M08_MEDIAN.sEnd - 2; s += 8) {
        const p = this.track.pose(s, -1.9);
        const truss = cloneKit('P_MeridianSkywayTruss');
        truss.position.set(p.x, 0.55, p.z);
        truss.rotation.y = -p.heading;
        truss.scale.set(0.42, 0.95, 1.0);
        this.env.add(truss);
      }
      // Fork entrance archive gate arch
      const fg = this.track.pose(this.track.forkStart + 5, 0);
      const forkArch = cloneKit('P_MeridianArchiveGate');
      forkArch.position.set(fg.x, 0.36, fg.z);
      forkArch.rotation.y = -fg.heading;
      forkArch.scale.set(1.65, 1.05, 1.0);
      this.env.add(forkArch);
      // Glowing fork header chevrons (Left cyan / Right amber)
      const leftBeacon = this._mesh(new T.BoxGeometry(2.4, 0.24, 0.16), cyanRailMat, this.env, 'fork_sign_left');
      const rightBeacon = this._mesh(new T.BoxGeometry(2.4, 0.24, 0.16), amberMat, this.env, 'fork_sign_right');
      const fl = this.track.pose(this.track.forkStart + 5, -1.8);
      const fr = this.track.pose(this.track.forkStart + 5, 1.8);
      leftBeacon.position.set(fl.x, 4.9, fl.z); leftBeacon.rotation.y = -fl.heading;
      rightBeacon.position.set(fr.x, 4.9, fr.z); rightBeacon.rotation.y = -fr.heading;

      // Physical median lane divider (matches M08_MEDIAN exactly)
      for (let s = M08_MEDIAN.sStart; s <= M08_MEDIAN.sEnd; s += 1.8) {
        const pm = this.track.pose(s, M08_MEDIAN.lat);
        const div = cloneKit('P_MeridianLaneBarrier');
        div.position.set(pm.x, 0.38, pm.z);
        div.rotation.y = -pm.heading;
        div.scale.set(0.38, 0.72, 1.3);
        this.env.add(div);
      }
      // Boost strips
      for (const st of M08_BOOST_STRIPS) {
        const midS = (st.sStart + st.sEnd) * 0.5;
        const len = st.sEnd - st.sStart;
        const midLat = (st.latMin + st.latMax) * 0.5;
        const w = st.latMax - st.latMin;
        const pb = this.track.pose(midS, midLat);
        const strip = this._mesh(new T.BoxGeometry(w, 0.035, len), boostMat, this.env, 'boost_' + st.id);
        strip.position.set(pb.x, 0.41, pb.z);
        strip.rotation.y = -pb.heading;
      }
      // Environmental Obstacles (matches M08_OBSTACLES 1:1)
      this.obstacleMeshes = [];
      for (const ob of M08_OBSTACLES) {
        const po = this.track.pose(ob.s, ob.lat);
        const mesh = cloneKit(ob.kind === 'crate' ? 'P_MeridianCargoCrate' : 'P_MeridianLaneBarrier');
        mesh.position.set(po.x, 0.37, po.z);
        mesh.rotation.y = -po.heading;
        mesh.name = 'obstacle_' + ob.id;
        this.env.add(mesh);
        this.obstacleMeshes.push(mesh);
      }

      // Checkpoint arches (elevated cleanly above track deck — no road intersection)
      for (const c of this.track.checkpoints) {
        if (c.id === 'FINISH') continue;
        const cp = this.track.pose(c.s);
        const r = this._mesh(new T.TorusGeometry(3.55, 0.075, 6, 32, Math.PI), c.branch ? amberMat : cyanRailMat, this.env, 'checkpoint_' + c.id);
        r.position.set(cp.x, 1.9, cp.z);
        r.rotation.y = -cp.heading;
      }

      // Distant orbital geography: luminous planet + starfield + Meridian spires placed safely outside the track envelope
      const planetGeo = new T.SphereGeometry(78, 32, 24);
      const planetMat = new T.MeshStandardMaterial({ color: 0x3f7b9b, emissive: 0x16384d, roughness: 0.9, metalness: 0.05 });
      const planet = this._mesh(planetGeo, planetMat, this.env, 'orbital_planet');
      planet.position.set(110, -48, -95);
      const atmosGeo = new T.SphereGeometry(81.5, 28, 20);
      const atmosMat = new T.MeshBasicMaterial({ color: 0x76d6ff, transparent: true, opacity: 0.16, side: T.BackSide });
      const atmos = this._mesh(atmosGeo, atmosMat, this.env, 'planet_atmosphere');
      atmos.position.copy(planet.position);

      const starCount = 260;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const a = (i * 2.39996) % (Math.PI * 2);
        const e = Math.sin(i * 1.13) * 0.45 + 0.15;
        const rad = 180 + (i % 7) * 14;
        starPos[i * 3] = Math.cos(a) * Math.cos(e) * rad;
        starPos[i * 3 + 1] = Math.sin(e) * rad + 20;
        starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * rad - 70;
      }
      const starGeo = new T.BufferGeometry();
      starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
      const starMat = new T.PointsMaterial({ color: 0xdff2ff, size: 1.1 });
      this.owned.add(starGeo); this.owned.add(starMat);
      this.env.add(new T.Points(starGeo, starMat));

      // Place Meridian spires parametrically at safe lateral clearance (±26..36m) so ZERO overlap with any lane
      const spireSpecs = [[18, -26, -24, 2.2], [58, -32, -26, 2.5], [82, 34, -28, 2.7], [116, -28, -25, 2.4], [142, 30, -27, 2.6]];
      for (let i = 0; i < spireSpecs.length; i++) {
        const [ss, lat, sy, sc] = spireSpecs[i];
        const ps = this.track.pose(ss, lat);
        const sp = cloneKit('P_MeridianCitySpire');
        sp.position.set(ps.x, sy, ps.z);
        sp.scale.setScalar(sc);
        this.env.add(sp);
      }

      // ── Hoverbike + Rotor/Steer Pivots + Pale-Cyan Exhaust Trail ──
      this.bike = new T.Group();
      this.bike.name = 'M08_Bike_Assembly';
      this.bikeVisual = loaded.bike.scene;
      this.bike.add(this.bikeVisual);
      this.root.add(this.bike);
      this.pivots = {
        spin: PIVOTS.bike.spin.map(n => reqNode(this.bikeVisual, n)),
        steer: PIVOTS.bike.steer.map(n => reqNode(this.bikeVisual, n)),
        seat: reqNode(this.bikeVisual, ART.bikeSeat),
        grips: [reqNode(this.bikeVisual,'BikeGrip_Left'),reqNode(this.bikeVisual,'BikeGrip_Right')],
      };
      for (const pv of [...this.pivots.spin, ...this.pivots.steer]) pv.userData.baseQ = pv.quaternion.clone();

      // Pale-cyan engine thruster ribbon & brake flare
      this.trailMat = new T.MeshBasicMaterial({ color: 0x70f5ff, transparent: true, opacity: 0.72, side: T.DoubleSide });
      this.trailL = this._mesh(new T.PlaneGeometry(0.16, 2.4), this.trailMat, this.bikeVisual, 'bike_trail_L');
      this.trailR = this._mesh(new T.PlaneGeometry(0.16, 2.4), this.trailMat, this.bikeVisual, 'bike_trail_R');
      for (const [tr, lx] of [[this.trailL, -0.22], [this.trailR, 0.22]]) {
        tr.rotation.x = -Math.PI / 2;
        tr.position.set(lx, 0.42, 2.35);
      }
      this.brakeMat = new T.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: 0.2 });
      this.brakeLight = this._mesh(new T.BoxGeometry(0.46, 0.08, 0.06), this.brakeMat, this.bikeVisual, 'bike_brake_glow');
      this.brakeLight.position.set(0, 0.72, 1.38);

      // Soft cyan hover glow under rotors
      const hoverMat = new T.MeshBasicMaterial({ color: 0x5eeeff, transparent: true, opacity: 0.35, side: T.DoubleSide });
      this.hoverGlow = this._mesh(new T.RingGeometry(0.32, 0.72, 20), hoverMat, this.bikeVisual, 'bike_hover_glow');
      this.hoverGlow.rotation.x = -Math.PI / 2;
      this.hoverGlow.position.set(0, 0.03, 0);

      // ── Native Verrin Rider (front is -Z; seated facing forward down the track!) ──
      this.actor = bindActor(loaded.actor, ['Idle', 'Walk']);
      this.actorRest = captureRestPose(loaded.actor.scene);
      if(this.actorRest.size!==59)throw Error('M08 rider rig mismatch');
      this.actorRoot = loaded.actor.scene;
      this.actorRoot.scale.setScalar(0.92);
      this.pivots.seat.add(this.actorRoot);
      this.actorRoot.position.set(0, -0.78, -0.24);
      this.actorRoot.rotation.set(0, 0, 0);
      applyRiderPose(this.actorRest, this.actorRoot, { lean: 0, accel: 0, reducedMotion: this.sim.reducedMotion, grips:this.pivots.grips });
      this.riderOnBike = true;

      // ── Connected Dock Three Parking Deck + ALWAYS-VISIBLE Parked Kestrel! ──
      this.finish = this.track.pose(this.track.length);
      this.park.position.set(this.finish.x, 0, this.finish.z);
      this.park.rotation.y = -this.finish.heading;
      for (const pz of [2.15, -2.15, -6.45]) {
        const bridge = cloneKit(ART.rampNode);
        bridge.position.set(0, 0, pz);
        this.park.add(bridge);
      }
      for (const lx of [-3.1, 3.1]) {
        const latch = cloneKit('P_MeridianDockLatch');
        latch.position.set(lx, 0.36, -4.4);
        this.park.add(latch);
        const dl = cloneKit('P_MeridianLantern');
        dl.position.set(lx, 0.36, -1.2);
        this.park.add(dl);
      }
      const collar = cloneKit(ART.dockNode);
      collar.position.set(0, -0.3, M08_BOARDING.collarLocalZ);
      this.park.add(collar);

      // Warm golden Dock Three beacon light ("Dock three. Light's on.")
      const dockLight = new T.PointLight(0xffcb78, 48, 36, 1.3);
      dockLight.position.set(0, 4.2, -5.8);
      this.park.add(dockLight);

      // Warm golden radial-gradient dawn glow behind the open Dock Three collar
      let dawnTex = null;
      if (typeof document !== 'undefined' && document.createElement) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 256;
        const gctx = cv.getContext?.('2d');
        if (gctx) {
          const grad = gctx.createRadialGradient(128, 128, 12, 128, 128, 124);
          grad.addColorStop(0, 'rgba(255, 228, 160, 0.92)');
          grad.addColorStop(0.32, 'rgba(255, 168, 76, 0.52)');
          grad.addColorStop(0.68, 'rgba(205, 110, 56, 0.16)');
          grad.addColorStop(1, 'rgba(205, 110, 56, 0.0)');
          gctx.fillStyle = grad;
          gctx.fillRect(0, 0, 256, 256);
          dawnTex = new T.CanvasTexture(cv);
          if (T.SRGBColorSpace) dawnTex.colorSpace = T.SRGBColorSpace;
          this.owned.add(dawnTex);
        }
      }
      const dawnMat = dawnTex
        ? new T.MeshBasicMaterial({ map: dawnTex, transparent: true, depthWrite: false, fog: false })
        : new T.MeshBasicMaterial({ color: 0xffc67d, transparent: true, opacity: 0.35, depthWrite: false, fog: false });
      const dawnDisc = this._mesh(new T.PlaneGeometry(44, 44), dawnMat, this.park, 'dock_three_dawn');
      dawnDisc.position.set(0, 5.8, -28);

      // Boarding marker ring beside the Kestrel cockpit/ramp step
      this.markerMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, side: T.DoubleSide });
      this.marker = this._mesh(new T.RingGeometry(0.68, 0.96, 28), this.markerMat, this.park, 'boarding_marker');
      this.marker.rotation.x = -Math.PI / 2;
      this.marker.position.set(M08_BOARDING.rampTarget[0], 0.42, -M08_BOARDING.rampTarget[1]);

      // Kestrel ship group lives inside departure, but departure stays positioned at Dock Three AND VISIBLE in bike_route approach, bike_parked, walk_ramp, AND dawn_departure!
      this.ship = new T.Group();
      const shipModel = new T.Group();
      shipModel.add(loaded.ship.scene);
      shipModel.rotation.y = Math.PI / 2; // nose faces -Z down the dawn departure exit
      this.ship.add(shipModel);
      this.ship.position.set(0, 1.8, M08_BOARDING.shipLocalZ);
      this.departure.add(this.ship);
      this.departure.position.set(this.finish.x, 0, this.finish.z);
      this.departure.rotation.y = -this.finish.heading;

      // Dawn departure rings (shown only once boarded / departing)
      this.departRings = new T.Group();
      for (const s of [16, 26, 36]) {
        const ring = this._mesh(new T.TorusGeometry(M08_BOARDING.departureAlignment, 0.09, 6, 36), amberMat, this.departRings, 'departure_' + s);
        ring.position.set(0, 2.2, -s);
      }
      this.departure.add(this.departRings);

      this.savedCamera = this.camera ? { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), fov: this.camera.fov } : null;
      this.scene.add(this.root);
      this.onAttach?.(this.root);
      this.state = 'active';
      this.render(0);
      return { ok: true, group: this.root };
    } catch (e) {
      this.close();
      return { ok: false, fallback: true, reason: e.message };
    } finally {
      clearTimeout(timer);
      this.abort.signal.removeEventListener('abort', rejectAbort);
    }
  }

  _syncRiderAttachment(stage, s) {
    const wantOnBike = stage === 'conversation' || stage === 'source_warden_handoff' || stage === 'bike_route' || stage === 'bike_parked';
    if (wantOnBike && !this.riderOnBike) {
      this.actor.reset();
      restoreRestPose(this.actorRest, this.actorRoot);
      this.pivots.seat.add(this.actorRoot);
      this.actorRoot.position.set(0, -0.78, -0.24);
      this.actorRoot.rotation.set(0, 0, 0);
      this.riderOnBike = true;
    } else if (!wantOnBike && this.riderOnBike) {
      restoreRestPose(this.actorRest, this.actorRoot);
      this.park.add(this.actorRoot);
      this.actorRoot.rotation.set(0, s.walkFacing, 0);
      this.actor.play('Idle');
      this.riderOnBike = false;
    }
  }

  render(dt = 0) {
    if (this.state !== 'active') return null;
    const T = this.T;
    const s = this.sim.snapshot();
    const b = s.bike;
    const stage = s.stage;
    const ride = stage === 'bike_route' || stage === 'bike_parked';
    const walk = stage === 'walk_ramp';
    const depart = stage === 'dawn_departure' || stage === 'source_flight_handoff';

    this.road.visible = true;
    this.env.visible = true;
    this.park.visible = true; // ALWAYS visible so Dock Three & collar appear ahead on final approach!
    this.departure.visible = true; // Kestrel ALWAYS visible at Dock Three during approach, parked, walk & departure!
    this.departRings.visible = depart;
    this.marker.visible = walk || stage === 'bike_parked';
    this.bike.visible = !depart;

    // Bike transform, rotor spin, steering, trail & rider posture
    if (b) {
      this.bike.position.set(b.x, b.y + M08_BIKE_CONFIG.hoverBase + b.hoverOffset, b.z);
      this.bike.rotation.y = -b.heading;
      this.bikeVisual.rotation.order = 'YXZ';
      this.bikeVisual.rotation.y = b.slip;
      this.bikeVisual.rotation.z = b.lean;
      this.bikeVisual.rotation.x = b.pitch;
      for (const pv of this.pivots.spin) {
        pv.quaternion.copy(pv.userData.baseQ).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -b.wheel));
      }
      for (const pv of this.pivots.steer) {
        pv.quaternion.copy(pv.userData.baseQ).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), b.steerVisual));
      }
      const speedNorm = clamp(b.speed / M08_BIKE_CONFIG.top, 0, 1.2);
      const trailScale = 0.25 + speedNorm * (b.boosting ? 1.85 : b.drifting ? 1.35 : 1.0);
      this.trailL.scale.set(b.drifting ? 1.6 : 1, trailScale, 1);
      this.trailR.scale.set(b.drifting ? 1.6 : 1, trailScale, 1);
      this.trailMat.opacity = this.sim.reducedMotion ? 0.38 : clamp(0.18 + speedNorm * 0.65, 0.15, 0.92);
      this.brakeMat.opacity = b.braking ? 0.95 : 0.18;
      this.hoverGlow.scale.setScalar(0.95 + speedNorm * 0.2);
    } else if (!depart) {
      // Hero establishing placement at start line during conversation/loading
      const p0 = this.track.pose(2.0, 0);
      this.bike.position.set(p0.x, p0.y + M08_BIKE_CONFIG.hoverBase, p0.z);
      this.bike.rotation.y = -p0.heading;
      this.bikeVisual.rotation.set(0, 0, 0);
      this.trailL.scale.set(1, 0.3, 1);
      this.trailR.scale.set(1, 0.3, 1);
      this.trailMat.opacity = 0.35;
      this.brakeMat.opacity = 0.18;
    }

    // Rider attachment & animation
    this._syncRiderAttachment(stage, s);
    if (this.riderOnBike) {
      applyRiderPose(this.actorRest, this.actorRoot, {
        lean: b ? b.lean : 0,
        accel: b ? (b.boosting ? 0.24 : b.braking ? -0.1 : b.speed / M08_BIKE_CONFIG.top * 0.14) : 0.05,
        reducedMotion: this.sim.reducedMotion, grips:this.pivots.grips,
      });
    } else if (walk) {
      this.actorRoot.position.set(s.walkX, 0.36, -s.walkY);
      this.actorRoot.rotation.set(0, s.walkFacing, 0);
      this.actor.play(s.walkSpeed > 0.2 ? 'Walk' : 'Idle');
      this.actor.mixer.timeScale = s.walkSpeed > 0.2 ? clamp(s.walkSpeed / 2.2, 0.65, 1.5) : 1;
      this.actor.update(Math.max(0, dt));
      this.actorRoot.visible = true;
    } else if (depart) {
      this.actorRoot.visible = false;
    }

    // Boarding marker pulse
    if (this.marker.visible) {
      this.markerMat.color.set(s.nearBoard ? 0x6ff5c8 : 0xffd27a);
      this.marker.scale.setScalar(s.nearBoard ? 1.12 : 1.0);
    }

    // Ship transform (stays docked on the apron until dawn_departure)
    if (depart) {
      this.ship.position.set(s.flightX, 1.8 + s.flightY, M08_BOARDING.shipLocalZ - s.flightS);
    } else {
      this.ship.position.set(0, 1.8, M08_BOARDING.shipLocalZ);
    }

    // Camera framing per stage
    if (this.camera) {
      this.root.updateMatrixWorld(true);
      const wantPos = new T.Vector3();
      const wantLook = new T.Vector3();
      let wantFov = 64;
      let wantRoll = 0;

      if (ride && b) {
        const backDist = stage === 'bike_parked' ? 5.6 : 6.4 + clamp(b.speed / 24, 0, 1) * 1.4;
        const height = stage === 'bike_parked' ? 2.8 : 3.2;
        const fwd = new T.Vector3(Math.sin(b.heading), 0, -Math.cos(b.heading));
        const right = new T.Vector3(Math.cos(b.heading), 0, Math.sin(b.heading));
        wantPos.set(b.x, b.y + height, b.z).addScaledVector(fwd, -backDist);
        if (stage === 'bike_parked') wantPos.addScaledVector(right, 1.8);
        wantLook.set(b.x, b.y + 1.15, b.z).addScaledVector(fwd, 9.5);
        wantFov = this.sim.reducedMotion ? 64 : 64 + clamp(b.speed / 24, 0, 1.2) * (b.boosting ? 11 : 7);
        wantRoll = this.sim.reducedMotion ? 0 : -b.lean * 0.22;
      } else if (walk) {
        // Dramatic hangar approach framing BOTH Verrin walking on deck AND parked Kestrel ahead!
        wantPos.copy(this.park.localToWorld(new T.Vector3(s.walkX * 0.45 + 1.2, 3.1, -s.walkY + 5.8)));
        wantLook.copy(this.park.localToWorld(new T.Vector3(s.walkX * 0.3, 1.45, Math.min(-5.5, -s.walkY - 5.2))));
        wantFov = 60;
      } else if (depart) {
        wantPos.copy(this.departure.localToWorld(new T.Vector3(s.flightX, 4.4 + s.flightY, M08_BOARDING.shipLocalZ - s.flightS + 11.5)));
        wantLook.copy(this.departure.localToWorld(new T.Vector3(s.flightX, 2.1 + s.flightY, M08_BOARDING.shipLocalZ - s.flightS - 18)));
        wantFov = this.sim.reducedMotion ? 64 : 68;
      } else {
        // Conversation / loading: heroic establishing shot of the bike & rider on the skyway
        const p0 = this.track.pose(0, 0);
        wantPos.set(p0.x + 2.8, 2.6, p0.z + 5.2);
        wantLook.set(p0.x, 1.35, p0.z - 6.0);
        wantFov = 60;
      }

      if (!this.camInitialized || dt <= 0) {
        this.camPos.copy(wantPos);
        this.camLook.copy(wantLook);
        this.camInitialized = true;
      } else {
        const alpha = 1 - Math.exp(-9 * Math.min(dt, 0.1));
        this.camPos.lerp(wantPos, alpha);
        this.camLook.lerp(wantLook, alpha);
      }

      // Trauma shake (0 under reduced motion)
      const shakeAmt = this.sim.reducedMotion ? 0 : s.trauma * 0.28;
      const sx = shakeAmt > 0 ? Math.sin(s.t * 47) * shakeAmt : 0;
      const sy = shakeAmt > 0 ? Math.cos(s.t * 53) * shakeAmt * 0.7 : 0;

      this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
      this.camera.lookAt(this.camLook);
      if (Math.abs(wantRoll) > 1e-4) this.camera.rotateZ(wantRoll);
      if (this.camera.fov !== wantFov) {
        this.camera.fov = wantFov;
        this.camera.updateProjectionMatrix?.();
      }
    }

    if (s.done && !this.ticket) {
      this.ticket = Object.freeze({
        id: this.gate.runId + ':M08:hoverbike-boarding',
        sourcePhaseIndex: 2,
        sourceMode: 'race',
        sourceLabel: SOURCE.phases[2].label,
        currencyDelta: 0,
        completeSourcePhase: false,
        resumeOriginalPhase: true,
        provisionalBikeBranch: s.bikeBranch,
        requiresHostAcceptance: true,
      });
    }
    return { ...s, localOnly: true };
  }

  step(dt, input = {}) {
    if (this.state !== 'active') return null;
    this.sim.advance(dt, input);
    if (this.sim.state.stage === 'source_warden_handoff') {
      this.sim.acceptSourceWardenReceipt(this.gate.sourceReceipt);
    }
    return this.render(dt);
  }

  pause(v = true) { return this.sim.setPaused(v); }
  retry(reason = 'Manual checkpoint retry') { return this.sim.recover(reason); }
  setReducedMotion(v) { this.sim.setReducedMotion(v); return this.render(0); }
  toggleAssist() { return this.sim.toggleAssist(); }
  peekHandoff() { return this.acked ? null : this.ticket; }
  acknowledge(id) {
    if (this.acked || !this.ticket || id !== this.ticket.id) return false;
    this.acked = true;
    return true;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try {
      for (const release of [
        () => this.abort.abort(),
        () => this.actor?.reset?.(),
        () => this.root?.removeFromParent?.(),
        () => {
          if (this.savedCamera && this.camera) {
            this.camera.position.copy(this.savedCamera.p);
            this.camera.quaternion.copy(this.savedCamera.q);
            if (Number.isFinite(this.savedCamera.fov)) {
              this.camera.fov = this.savedCamera.fov;
              this.camera.updateProjectionMatrix?.();
            }
          }
        },
      ]) try { release(); } catch {}
    } finally {
      disposeOwned(this.owned);
      this.state = 'closed';
    }
  }
}

export class M08HoverbikeRuntime {
  constructor({ adapter, token, opts }) {
    this.adapter = adapter;
    this.token = token;
    this.opts = { ...opts };
    this.handed = false;
    this.wait = 0;
    this.snapshot = null;
  }

  tick(dt, input, token) {
    if (this.handed || token !== this.token) return null;
    if (input.skip) {
      this.handed = true;
      return { opts: { ...this.opts }, currencyDelta: 0, reason: 'optional bypass' };
    }
    if (this.adapter.state !== 'active') return null;
    this.snapshot = this.adapter.step(dt, input.controls);
    const ticket = this.adapter.peekHandoff();
    if (ticket) {
      if (ticket.currencyDelta !== 0 || ticket.completeSourcePhase !== false || ticket.resumeOriginalPhase !== true || ticket.sourceLabel !== SOURCE.phases[2].label || ticket.sourceMode !== 'race' || ticket.sourcePhaseIndex !== 2) {
        throw Error('M08 hoverbike invalid source handoff');
      }
      this.wait += Math.max(0, dt);
      if (neutralControls(input.controls) && !input.held || this.wait >= 0.75) {
        if (!this.adapter.acknowledge(ticket.id)) throw Error('M08 hoverbike handoff already settled');
        this.handed = true;
        return { opts: { ...this.opts }, currencyDelta: 0, reason: 'hoverbike boarding and dawn departure' };
      }
    }
    return null;
  }

  pause() { this.adapter.pause(true); }
  resume() { this.adapter.pause(false); }
  retry() { this.adapter.retry('Optional hoverbike checkpoint retry'); }
  toggleAssist() { return this.adapter.toggleAssist(); }
  setReducedMotion(v) { this.adapter.setReducedMotion(v); }
}

export function createM08HoverbikeAdapter({ view, gate, fetchAsset, parseGLB, human = false, timeoutMs = 10000, reducedMotion = false }) {
  return new M08HoverbikeAdapter({
    THREE: T,
    scene: view.scene,
    camera: view.camera,
    gate,
    human,
    readAsset: (name, signal) => fetchAsset(name, signal),
    parseGLB,
    timeoutMs,
    reducedMotion,
  });
}

export { SOURCE, ART, BEATS };
