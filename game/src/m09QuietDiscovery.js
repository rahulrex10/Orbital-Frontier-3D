/* M09 Quiet Discovery — explicit opt-in (?m09QuietDiscovery=1) noncombat crater approach
 * and observatory star-map discovery route replacing the mandatory C01 combat wave.
 * Reuses verified Lumen Observatory GLBs, arrival addendum, collision proxies, optional
 * 23-bone AlienAstronomer rig, optional 59-bone Verrin rig and optional Kestrel hull
 * (all read-only, SHA-pinned). No automatic/preset enable, no save writes, no synthetic
 * receipts, and no duplicate checkpoints. Host completePhase() remains sole phase/credit authority. */
import * as T from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { enabledRuntimeFlag } from './prototypeRegistry.js';
import { groundBox, resolveM02XZ, needsM02Recovery } from './m02Canyon.js';
import { loadM09ObservatoryBundle, clipM09Camera, M09_SOURCE_EVIDENCE } from './m09Observatory.js';
import { orbitStep, cameraRelative, orbitWanted } from './groundOrbit.js';
import { HUMAN_ASSETS, verifyHumanAsset } from './verrinHumanFamily.js';

export const M09_QUIET_FLAG = 'm09QuietDiscovery';
export const M09_QUIET_SOURCE_PHASE = 'M09.C01';
export const M09_QUIET_WAVE_TEXT = 'Clear the observatory approach';

const FIXED_DT = 1 / 120;
const WALK_SPEED = 4.2;
const HERO_RADIUS = 0.45;
const RING_STEPS = 6;
const RING_NAMES = Object.freeze(['INNER', 'CENTER', 'OUTER']);
const RING_START = Object.freeze([2, 4, 3]);
const RING_TARGET = Object.freeze([0, 0, 0]);
const VERRIN_V002_POSE = Object.freeze({
  name: 'Verrin_v002_PosePreview.glb',
  bytes: 4965708,
  sha256: 'e1847f8311f88521f58d7c518093ac295e67d8220cf5880ad0108a09272cc9fc',
});
const KESTREL_OPT = Object.freeze({
  name: 'Kestrel_base_v001.glb',
  bytes: 44844,
  sha256: 'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4',
});

// All stand positions verified on exact m09_lumen_observatory_collisions + m09_arrival_collision_v002 floors.
export const M09_QUIET_EVIDENCE = Object.freeze([
  Object.freeze({
    id: 'flight-plan',
    label: 'Flight Transponder',
    stand: Object.freeze([0, 2.2, 13.8]),
    propOffset: Object.freeze([1.28, 2.2, 13.8]),
    speaker: 'LIRA',
    line: "Nobody's reviewing our flight plan. You could turn it off.",
    reply: ['VERRIN', 'I think I will.'],
  }),
  Object.freeze({
    id: 'terrace-marker',
    label: 'Crystal Terrace Marker',
    stand: Object.freeze([0, 2.2, 6.2]),
    propOffset: Object.freeze([-1.28, 2.2, 6.2]),
    speaker: 'VERRIN',
    line: 'Living crystal hums beneath the frost. Step softly up the stairs.',
    reply: ['LIRA', 'Fragile terraces ahead. Keep your eyes on the stone seams.'],
  }),
  Object.freeze({
    id: 'aperture-sightline',
    label: 'Three-Aperture Sightline',
    stand: Object.freeze([0, 3.88, -2.2]),
    propOffset: Object.freeze([1.28, 3.88, -2.2]),
    speaker: 'ASTRONOMER / TRANSLATION',
    line: 'Three apertures share the load of one sky. None commands the others.',
    reply: ['VERRIN', 'The observatory disk is right ahead.'],
  }),
]);

export const M09_QUIET_ANCHORS = Object.freeze({
  spawn: Object.freeze([0, 2.2, 20.1]),
  starMapProp: Object.freeze([-2.2, 3.88, -8.45]),
  starMapStand: Object.freeze([-1.2, 3.88, -7.14]),
  astronomerPos: Object.freeze([2.55, 3.88, -6.85]),
  astronomerStand: Object.freeze([1.35, 3.88, -7.1]),
  departure: Object.freeze([2.55, 3.88, -10.5]),
  fissure: Object.freeze([0, 6.6, -14.05]),
  kestrelPose: Object.freeze([7.4, 5.1, 12.2]),
});

// Verbatim story beats aligned to Shattered Orbit Game Bible v3 p82.
export const M09_QUIET_DIALOGUE = Object.freeze({
  arrival: Object.freeze([
    Object.freeze(['LIRA', "Nobody's reviewing our flight plan."]),
    Object.freeze(['VERRIN', "It's strange."]),
  ]),
  fissureReveal: Object.freeze([
    Object.freeze(['LIRA', 'Meridian is losing height. Distant broken-ring signal on the fissure!']),
    Object.freeze(['VERRIN', 'We can leave it behind.']),
    Object.freeze(['LIRA', 'We can.']),
  ]),
  astronomerTurnBack: Object.freeze([
    Object.freeze(['ASTRONOMER', 'Your travelers arrive asking which road is correct. There has to be room for another.']),
    Object.freeze(['VERRIN', 'Turn us back. We answer Meridian.']),
  ]),
  astronomerKeepOpen: Object.freeze([
    Object.freeze(['ASTRONOMER', 'Three paths. Always leave the others open.']),
    Object.freeze(['VERRIN', 'Mark the moon chart. Then turn us back for Meridian.']),
  ]),
});

const finite = Number.isFinite;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (n, m) => ((n % m) + m) % m;
const vec = a => new T.Vector3(a[0], a[1], a[2]);
const near = (p, target, grounded, r = 1.65, dy = 0.34) =>
  !!grounded && !!p && finite(p.x) && finite(p.y) && finite(p.z) &&
  Math.hypot(p.x - target[0], p.z - target[2]) <= r && Math.abs(p.y - target[1]) <= dy;
const bestEffort = fn => { try { fn(); } catch {} };

function rawBytes(x) {
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
  return null;
}

async function verifyOptionalAsset(spec, raw, subtle = globalThis.crypto?.subtle) {
  const b = rawBytes(raw);
  if (!b || b.byteLength !== spec.bytes || !subtle) throw Error('M09 quiet optional asset mismatch ' + spec.name);
  const digest = await subtle.digest('SHA-256', b);
  const hex = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  if (hex !== spec.sha256) throw Error('M09 quiet optional SHA mismatch ' + spec.name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

function disposeTree(root, seen = new Set()) {
  if (!root) return;
  bestEffort(() => root.removeFromParent());
  const one = o => { if (o && !seen.has(o)) { seen.add(o); bestEffort(() => o.dispose?.()); } };
  bestEffort(() => root.traverse(o => {
    if (o.isMesh || o.isLine || o.isPoints) {
      one(o.geometry);
      one(o.skeleton);
      for (const m of [].concat(o.material || [])) {
        if (!m) continue;
        for (const val of Object.values(m)) if (val?.isTexture) one(val);
        one(m);
      }
    }
  }));
  bestEffort(() => root.clear?.());
}

export function m09QuietGate(search, missionIdx, phaseIdx, ph, token, finished = false) {
  if (!enabledRuntimeFlag(M09_QUIET_FLAG, search)) return null;
  if (finished || missionIdx !== 8 || phaseIdx !== 0) return null;
  if (ph?.type !== 'wave' || ph.text !== M09_QUIET_WAVE_TEXT) return null;
  if (!Number.isInteger(token)) return null;
  return Object.freeze({
    mission: 'M09',
    sourcePhase: M09_QUIET_SOURCE_PHASE,
    token,
    phase: ph,
    noncombat: true,
    noSaveMutation: true,
  });
}

// Carry only an actually completed C01 quiet receipt across a legitimate native C02 checkpoint retry.
export function m09QuietRetryToken(missionIdx,phaseIdx,token,completedToken,sourceReceipts){
  return missionIdx===8&&phaseIdx===1&&Number.isInteger(token)&&completedToken===token&&
    Array.isArray(sourceReceipts)&&sourceReceipts.length===1&&sourceReceipts[0]===M09_SOURCE_EVIDENCE[0]
      ? token+1 : completedToken;
}
export function m09QuietInput(input) {
  const has = k => !!input?.pressed?.has?.(k);
  return {
    moveX: finite(input?.moveX) ? input.moveX : 0,
    moveY: finite(input?.moveY) ? input.moveY : 0,
    lookDX: finite(input?.lookDX) ? input.lookDX : 0,
    lookDY: finite(input?.lookDY) ? input.lookDY : 0,
    action: has('confirm') || has('melee') || has('jump'),
    cycle: has('lock'),
    skip: has('dash'),
    pause: has('pause'),
  };
}

export class M09QuietHandoff {
  constructor(token, phase) {
    this.token = token;
    this.phase = phase;
    this.used = false;
  }
  claim(token, payload) {
    if (this.used || token !== this.token || !payload) return null;
    this.used = true;
    const completed = payload.completed === true &&
      payload.evidenceCount === M09_QUIET_EVIDENCE.length &&
      payload.ringsLocked === 3 &&
      payload.astronomerMet === true &&
      payload.noncombat === true && payload.departureReached === true &&
      ['turn_back','keep_roads_open'].includes(payload.returnChoice);
    return Object.freeze({
      token: this.token,
      phase: this.phase,
      completed,
      reason: String(payload.reason || (completed ? 'quiet-discovery-complete' : 'fallback')),
      resumeStockWave: !completed,
      evidenceCount: completed ? M09_QUIET_EVIDENCE.length : (payload.evidenceCount || 0),
      ringsLocked: completed ? 3 : (payload.ringsLocked || 0),
      returnChoice: completed ? (payload.returnChoice || 'turn_back') : null,
      noncombat: true,
      noDuplicateCheckpoint: true,
    });
  }
}

export function ringDirectionHint(index, value, target = RING_TARGET[index]) {
  const delta = mod(target - value, RING_STEPS);
  const signed = delta > RING_STEPS / 2 ? delta - RING_STEPS : delta;
  const label = RING_NAMES[index] ?? 'RING';
  if (signed === 0) return { label, steps: 0, direction: 'aligned', text: `${label} RING: ALIGNED — PRESS E / SPACE TO LOCK` };
  const dir = signed > 0 ? 'RIGHT' : 'LEFT';
  const count = Math.abs(signed);
  return {
    label,
    steps: count,
    direction: signed > 0 ? 'right' : 'left',
    text: `${label} RING: TURN ${dir} ${count} STEP${count === 1 ? '' : 'S'}`,
  };
}

/** Pure deterministic state core for M09 Quiet Discovery (no DOM/WebGL required). */
export class M09QuietFlow {
  constructor(runId = 'm09-quiet') {
    this.runId = runId;
    this.stage = 'explore'; // 'explore' | 'starmap' | 'contact' | 'depart' | 'complete'
    this.paused = false;
    this.evidence = new Set();
    this.ringValues = RING_START.slice();
    this.ringLocked = [false, false, false];
    this.activeRing = 0;
    this.misalignedAttempts = 0;
    this.astronomerMet = false;
    this.returnChoice = null; // 'turn_back' | 'keep_roads_open'
    this.anchor = M09_QUIET_ANCHORS.spawn.slice();
    this.events = [];
    this.seen = new Set();
    this.elapsedMs = 0;
    this.completed = false;
    this.emit('quiet-arrival', {
      sourcePhase: M09_QUIET_SOURCE_PHASE,
      noncombat: true,
      dialogue: M09_QUIET_DIALOGUE.arrival,
    });
  }

  emit(key, data = {}) {
    const id = `M09/${this.runId}/quiet/${key}`;
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    this.events.push({ id, key, noncombat: true, currencyDelta: 0, ...data });
    return true;
  }

  drainEvents() {
    return this.events.splice(0);
  }

  setPaused(p) {
    this.paused = !!p;
  }

  updateAnchors(pos, grounded) {
    if (!grounded || !pos) return;
    const candidates = [
      M09_QUIET_ANCHORS.spawn,
      M09_QUIET_EVIDENCE[0].stand,
      M09_QUIET_EVIDENCE[1].stand,
      M09_QUIET_EVIDENCE[2].stand,
      [0, 3.88, -6.6],
    ];
    for (const c of candidates) {
      if (near(pos, c, true, 1.35, 0.34)) this.anchor = c.slice();
    }
  }

  recover() {
    this.emit('quiet-recover', { anchor: this.anchor.slice() });
    if (this.stage === 'starmap') this.stage = 'explore';
    return this.anchor.slice();
  }

  tick(dt, pos, grounded) {
    if (this.paused || this.completed || !finite(dt) || dt < 0) return;
    this.elapsedMs += Math.round(Math.min(dt, 0.1) * 1000);
    this.updateAnchors(pos, grounded);
  }

  nearEvidence(pos, grounded) {
    return M09_QUIET_EVIDENCE.find(ev => !this.evidence.has(ev.id) && near(pos, ev.stand, grounded, 1.85, 0.35)) || null;
  }

  nearStarMap(pos, grounded) {
    return near(pos, M09_QUIET_ANCHORS.starMapStand, grounded, 1.75, 0.35);
  }

  nearAstronomer(pos, grounded) {
    return near(pos, M09_QUIET_ANCHORS.astronomerStand, grounded, 1.75, 0.35);
  }

  nearDeparture(pos, grounded) {
    return near(pos, M09_QUIET_ANCHORS.departure, grounded, 1.45, 0.35);
  }

  allEvidenceFound() {
    return this.evidence.size === M09_QUIET_EVIDENCE.length;
  }

  allRingsLocked() {
    return this.ringLocked.every(Boolean);
  }

  nextUnlockedRing(from = this.activeRing) {
    for (let i = 1; i <= 3; i++) {
      const idx = (from + i) % 3;
      if (!this.ringLocked[idx]) return idx;
    }
    return from;
  }

  inspect(pos, grounded) {
    if (this.paused || this.completed) return false;
    if (this.stage === 'explore') {
      const ev = this.nearEvidence(pos, grounded);
      if (ev) {
        this.evidence.add(ev.id);
        this.anchor = ev.stand.slice();
        this.emit(`evidence-${ev.id}`, {
          label: ev.label,
          speaker: ev.speaker,
          line: ev.line,
          reply: ev.reply,
          evidenceCount: this.evidence.size,
        });
        return true;
      }
      if (this.nearStarMap(pos, grounded)) {
        if (!this.allEvidenceFound()) {
          this.emit(`starmap-hint-evidence-${this.evidence.size}`, {
            text: `Survey the crater approach first (${this.evidence.size}/${M09_QUIET_EVIDENCE.length} readings).`,
          });
          return false;
        }
        this.stage = 'starmap';
        this.activeRing = this.ringLocked[this.activeRing] ? this.nextUnlockedRing(this.activeRing) : this.activeRing;
        this.emit('starmap-engaged', { activeRing: this.activeRing });
        return true;
      }
      return false;
    }
    if (this.stage === 'starmap') {
      return this.lockActiveRing();
    }
    if (this.stage === 'contact' && this.nearAstronomer(pos, grounded)) {
      return this.meetAstronomer('turn_back');
    }
    return false;
  }

  cycleRing() {
    if (this.paused || this.completed || this.stage !== 'starmap') return false;
    this.activeRing = this.nextUnlockedRing(this.activeRing);
    return true;
  }

  rotateActiveRing(dir) {
    if (this.paused || this.completed || this.stage !== 'starmap') return false;
    if (dir !== -1 && dir !== 1) return false;
    if (this.ringLocked[this.activeRing]) return false;
    this.ringValues[this.activeRing] = mod(this.ringValues[this.activeRing] + dir, RING_STEPS);
    return true;
  }

  lockActiveRing() {
    if (this.paused || this.completed || this.stage !== 'starmap') return false;
    const i = this.activeRing;
    if (this.ringLocked[i]) {
      this.activeRing = this.nextUnlockedRing(i);
      return false;
    }
    if (this.ringValues[i] !== RING_TARGET[i]) {
      this.misalignedAttempts++;
      const hint = ringDirectionHint(i, this.ringValues[i]);
      this.emit(`ring-miss-${i}-${this.misalignedAttempts}`, { text: hint.text, ring: i });
      return false;
    }
    this.ringLocked[i] = true;
    this.emit(`ring-locked-${RING_NAMES[i].toLowerCase()}`, {
      ring: i,
      label: RING_NAMES[i],
      ringsLocked: this.ringLocked.filter(Boolean).length,
    });
    if (this.allRingsLocked()) {
      this.stage = 'contact';
      this.emit('fissure-revealed', {
        dialogue: M09_QUIET_DIALOGUE.fissureReveal,
        allRingsLocked: true,
      });
    } else {
      this.activeRing = this.nextUnlockedRing(i);
    }
    return true;
  }

  leaveStarMap() {
    if (this.stage === 'starmap') {
      this.stage = 'explore';
      return true;
    }
    return false;
  }

  meetAstronomer(choice = 'turn_back') {
    if (this.paused || this.completed || this.stage !== 'contact') return false;
    if (!this.allEvidenceFound() || !this.allRingsLocked()) return false;
    const normalized = choice === 'keep_roads_open' ? 'keep_roads_open' : 'turn_back';
    this.astronomerMet = true;
    this.returnChoice = normalized;
    this.stage = 'depart';
    this.emit('astronomer-contact', {
      choice: normalized,
      dialogue: normalized === 'keep_roads_open'
        ? M09_QUIET_DIALOGUE.astronomerKeepOpen
        : M09_QUIET_DIALOGUE.astronomerTurnBack,
    });
    return true;
  }

  tryDepart(pos, grounded) {
    if (this.paused || this.completed || this.stage !== 'depart') return null;
    if (!this.allEvidenceFound() || !this.allRingsLocked() || !this.astronomerMet) return null;
    if (!this.nearDeparture(pos, grounded)) return null;
    this.completed = true;
    this.stage = 'complete';
    this.emit('quiet-complete', {
      sourcePhase: M09_QUIET_SOURCE_PHASE,
      evidenceCount: this.evidence.size,
      ringsLocked: 3,
      returnChoice: this.returnChoice,
    });
    return {
      completed: true,
      noncombat: true,
      reason: 'quiet-discovery-complete',
      evidenceCount: this.evidence.size,
      ringsLocked: 3,
      astronomerMet: true,
      departureReached: true,
      returnChoice: this.returnChoice,
    };
  }

  objective() {
    if (this.stage === 'explore') {
      const nextEv = M09_QUIET_EVIDENCE.find(ev => !this.evidence.has(ev.id));
      if (nextEv) return { target: nextEv.stand, label: `Survey ${nextEv.label} (${this.evidence.size}/${M09_QUIET_EVIDENCE.length})` };
      return { target: M09_QUIET_ANCHORS.starMapStand, label: 'Align the Star Map pedestal' };
    }
    if (this.stage === 'starmap') {
      const hint = ringDirectionHint(this.activeRing, this.ringValues[this.activeRing]);
      return { target: M09_QUIET_ANCHORS.starMapStand, label: hint.text };
    }
    if (this.stage === 'contact') {
      return { target: M09_QUIET_ANCHORS.astronomerStand, label: 'Speak with the Astronomer about Meridian' };
    }
    if (this.stage === 'depart') {
      return { target: M09_QUIET_ANCHORS.departure, label: 'Step onto the Departure Beacon for Moon Slingshot' };
    }
    return { target: M09_QUIET_ANCHORS.departure, label: 'Proceeding to Moon Slingshot' };
  }

  prompt(pos, grounded) {
    if (this.stage === 'explore') {
      const ev = this.nearEvidence(pos, grounded);
      if (ev) return `INSPECT ${ev.label.toUpperCase()} · E / SPACE`;
      if (this.nearStarMap(pos, grounded)) {
        return this.allEvidenceFound()
          ? 'OPERATE STAR MAP · E / SPACE'
          : `SURVEY APPROACH FIRST (${this.evidence.size}/${M09_QUIET_EVIDENCE.length})`;
      }
      if (this.nearDeparture(pos, grounded)) {
        return this.allEvidenceFound()
          ? 'ALIGN STAR MAP BEFORE DEPARTURE'
          : `COMPLETE SURVEY (${this.evidence.size}/${M09_QUIET_EVIDENCE.length}) & STAR MAP FIRST`;
      }
    } else if (this.stage === 'starmap') {
      const hint = ringDirectionHint(this.activeRing, this.ringValues[this.activeRing]);
      return `${hint.text} · A/D turn · Q next ring · Shift step back`;
    } else if (this.stage === 'contact' && this.nearAstronomer(pos, grounded)) {
      return 'E TURN BACK FOR MERIDIAN · Q KEEP ALL ROADS OPEN';
    } else if (this.stage === 'depart') {
      return 'WALK TO THE GOLD DEPARTURE BEACON';
    }
    return '';
  }

  snapshot() {
    const obj = this.objective();
    return {
      stage: this.stage,
      paused: this.paused,
      completed: this.completed,
      evidence: [...this.evidence],
      evidenceCount: this.evidence.size,
      evidenceTotal: M09_QUIET_EVIDENCE.length,
      ringValues: this.ringValues.slice(),
      ringLocked: this.ringLocked.slice(),
      ringsLocked: this.ringLocked.filter(Boolean).length,
      activeRing: this.activeRing,
      misalignedAttempts: this.misalignedAttempts,
      astronomerMet: this.astronomerMet,
      returnChoice: this.returnChoice,
      objective: obj.label,
      target: obj.target.slice(),
      elapsedMs: this.elapsedMs,
      anchor: this.anchor.slice(),
      noncombat: true,
    };
  }
}

/* Smooth stylized procedural gradient texture for cosmic fissure (no comic outline / no halftone). */
function makeFissureTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 256, 512);
  const outer = g.createRadialGradient(128, 256, 8, 128, 256, 128);
  outer.addColorStop(0.0, 'rgba(218, 248, 255, 0.96)');
  outer.addColorStop(0.22, 'rgba(116, 214, 224, 0.78)');
  outer.addColorStop(0.55, 'rgba(92, 108, 186, 0.34)');
  outer.addColorStop(1.0, 'rgba(18, 32, 62, 0.0)');
  g.fillStyle = outer;
  g.save();
  g.translate(128, 256);
  g.scale(0.55, 1.85);
  g.beginPath(); g.arc(0, 0, 128, 0, Math.PI * 2); g.fill();
  g.restore();
  // Soft inner vertical nebula seam
  const core = g.createLinearGradient(128, 60, 128, 452);
  core.addColorStop(0, 'rgba(255,230,175,0)');
  core.addColorStop(0.5, 'rgba(235,248,255,0.92)');
  core.addColorStop(1, 'rgba(130,224,220,0)');
  g.fillStyle = core;
  g.beginPath();
  g.ellipse(128, 256, 14, 175, 0, 0, Math.PI * 2);
  g.fill();
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeSkyDome() {
  const sky = new T.Mesh(
    new T.SphereGeometry(125, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new T.Color(0x0a1426) },
        uMid: { value: new T.Color(0x16314c) },
        uBot: { value: new T.Color(0x1e4359) },
        uGlow: { value: new T.Color(0x4b9aa8) },
      },
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=position; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        uniform vec3 uTop,uMid,uBot,uGlow; varying vec3 vW;
        void main(){
          vec3 d=normalize(vW);
          float h=clamp(d.y*.5+.5,0.,1.);
          vec3 c=mix(uBot,uMid,smoothstep(0.32,0.56,h));
          c=mix(c,uTop,smoothstep(0.52,0.92,h));
          float band=exp(-pow((d.y-0.06)*4.8,2.0));
          float north=smoothstep(0.1,-0.9,d.z);
          c+=uGlow*band*north*0.26;
          gl_FragColor=vec4(c,1.0);
        }`,
    }),
  );
  sky.name = 'M09_Quiet_SkyDome';
  return sky;
}

function makeStarfield() {
  const count = 420;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  let seed = 9092026;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(clamp(0.12 + rand() * 0.88, -1, 1));
    const r = 92 + rand() * 18;
    pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    pos[i * 3 + 1] = Math.cos(phi) * r;
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    const tint = rand();
    col[i * 3] = tint > 0.7 ? 0.96 : tint > 0.3 ? 0.84 : 0.70;
    col[i * 3 + 1] = tint > 0.7 ? 0.89 : 0.93;
    col[i * 3 + 2] = 1.0;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const mat = new T.PointsMaterial({ size: 0.42, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
  const pts = new T.Points(geo, mat);
  pts.name = 'M09_Quiet_Starfield';
  return pts;
}

function makeDummyVerrin() {
  const g = new T.Group();
  const suitMat = new T.MeshStandardMaterial({ color: 0xe3d8be, roughness: 0.62, metalness: 0.08 });
  const trimMat = new T.MeshStandardMaterial({ color: 0x3b6e82, roughness: 0.5, metalness: 0.2 });
  const skinMat = new T.MeshStandardMaterial({ color: 0xc99c7a, roughness: 0.65 });
  const torso = new T.Mesh(new T.CapsuleGeometry(0.24, 0.78, 8, 16), suitMat);
  torso.position.y = 0.86;
  const shoulder = new T.Mesh(new T.TorusGeometry(0.24, 0.045, 8, 18), trimMat);
  shoulder.rotation.x = Math.PI / 2;
  shoulder.position.y = 1.24;
  const head = new T.Mesh(new T.SphereGeometry(0.18, 16, 12), skinMat);
  head.position.y = 1.56;
  g.add(torso, shoulder, head);
  g.name = 'M09_Quiet_FallbackAvatar';
  return g;
}

function makeEvidenceBeacon(ev) {
  const group = new T.Group();
  group.name = `M09_Quiet_Evidence_${ev.id}`;
  // Ground ring at actual walkable stand anchor (no height obstruction)
  const floorMat = new T.MeshStandardMaterial({
    color: 0x6ce2d8, emissive: 0x3bb8b4, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.2,
    transparent: true, opacity: 0.82,
  });
  const floorRing = new T.Mesh(new T.TorusGeometry(0.72, 0.032, 10, 32), floorMat);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.set(ev.stand[0], ev.stand[1] + 0.03, ev.stand[2]);
  group.add(floorRing);

  // Smooth stylized bronze-and-crystal plinth offset cleanly from center walk lane
  const plinthGroup = new T.Group();
  plinthGroup.position.set(ev.propOffset[0], ev.propOffset[1], ev.propOffset[2]);
  const baseMat = new T.MeshStandardMaterial({ color: 0x73523c, roughness: 0.56, metalness: 0.42 });
  const rimMat = new T.MeshStandardMaterial({ color: 0xd4b778, roughness: 0.42, metalness: 0.38 });
  const crystalMat = new T.MeshStandardMaterial({
    color: 0x89d6de, emissive: 0x45b7be, emissiveIntensity: 1.05, roughness: 0.25, metalness: 0.14,
  });
  const base = new T.Mesh(new T.CylinderGeometry(0.20, 0.26, 0.95, 16), baseMat);
  base.position.y = 0.475;
  const collar = new T.Mesh(new T.TorusGeometry(0.22, 0.028, 10, 24), rimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.96;
  const crystal = new T.Mesh(new T.OctahedronGeometry(0.18, 1), crystalMat);
  crystal.scale.set(0.75, 1.45, 0.75);
  crystal.position.y = 1.32;
  plinthGroup.add(base, collar, crystal);
  group.add(plinthGroup);
  return { id: ev.id, group, floorMat, crystalMat, crystal, baseY: 1.32 };
}

function makeStarMapRig() {
  const root = new T.Group();
  root.name = 'M09_Quiet_StarMapRig';
  root.position.set(M09_QUIET_ANCHORS.starMapProp[0], M09_QUIET_ANCHORS.starMapProp[1] + 1.08, M09_QUIET_ANCHORS.starMapProp[2]);
  const radii = [0.42, 0.62, 0.82];
  const tilts = [0.06, -0.05, 0.03];
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const pivot = new T.Group();
    pivot.rotation.x = tilts[i];
    const mat = new T.MeshStandardMaterial({
      color: 0x8ccad8, emissive: 0x3b8e9a, emissiveIntensity: 0.65, roughness: 0.34, metalness: 0.48,
    });
    const torus = new T.Mesh(new T.TorusGeometry(radii[i], 0.028, 14, 48), mat);
    torus.rotation.x = Math.PI / 2;
    pivot.add(torus);

    // Moving alignment notch on each ring
    const notchMat = new T.MeshStandardMaterial({
      color: 0xfff0c2, emissive: 0x76ede2, emissiveIntensity: 1.35, roughness: 0.2, metalness: 0.2,
    });
    const notch = new T.Mesh(new T.SphereGeometry(0.055, 14, 12), notchMat);
    notch.position.set(0, 0, radii[i]);
    pivot.add(notch);

    // Fixed target marker facing observatory aperture (-Z)
    const targetMat = new T.MeshStandardMaterial({
      color: 0xdfc486, emissive: 0xd4a44a, emissiveIntensity: 0.9, roughness: 0.32, metalness: 0.4,
    });
    const marker = new T.Mesh(new T.ConeGeometry(0.048, 0.11, 10), targetMat);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(0, 0.04, radii[i] + 0.065);
    const markerWrap = new T.Group();
    markerWrap.rotation.x = tilts[i];
    markerWrap.add(marker);
    root.add(markerWrap, pivot);
    rings.push({ pivot, mat, notchMat, targetMat, currentAngle: 0 });
  }
  const coreMat = new T.MeshStandardMaterial({
    color: 0xdcf7f8, emissive: 0x62c7cf, emissiveIntensity: 1.1, roughness: 0.18, metalness: 0.1,
  });
  const core = new T.Mesh(new T.SphereGeometry(0.11, 18, 14), coreMat);
  root.add(core);
  return { root, rings, core, coreMat };
}

function makeFissureRig() {
  const g = new T.Group();
  g.name = 'M09_Quiet_StarMapFissure';
  g.position.set(...M09_QUIET_ANCHORS.fissure);
  const tex = makeFissureTexture();
  const planeMat = new T.MeshBasicMaterial({
    color: 0xa2f0f5, transparent: true, opacity: 0.48,
    blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
  });
  if (tex) planeMat.map = tex;
  const plane = new T.Mesh(new T.PlaneGeometry(3.2, 5.4), planeMat);
  g.add(plane);
  const haloMat = new T.MeshStandardMaterial({
    color: 0xd4b778, emissive: 0x4f7f94, emissiveIntensity: 0.55, roughness: 0.36, metalness: 0.55,
  });
  const haloOuter = new T.Mesh(new T.TorusGeometry(1.65, 0.055, 14, 56), haloMat);
  const haloInner = new T.Mesh(new T.TorusGeometry(1.22, 0.038, 12, 48), haloMat);
  haloInner.rotation.y = Math.PI * 0.25;
  g.add(haloOuter, haloInner);
  const pulseMat = new T.MeshStandardMaterial({
    color: 0xffc68f, emissive: 0xff9854, emissiveIntensity: 0.0, roughness: 0.3, transparent: true, opacity: 0.0,
  });
  const pulseRing = new T.Mesh(new T.TorusGeometry(2.15, 0.045, 12, 48), pulseMat);
  g.add(pulseRing);
  return { group: g, planeMat, haloOuter, haloInner, pulseRing, pulseMat };
}

function makeDepartureBeacon() {
  const g = new T.Group();
  g.name = 'M09_Quiet_DepartureBeacon';
  g.position.set(...M09_QUIET_ANCHORS.departure);
  const mat = new T.MeshStandardMaterial({
    color: 0xd4b778, emissive: 0x67b6be, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.42,
    transparent: true, opacity: 0.62,
  });
  const outer = new T.Mesh(new T.TorusGeometry(0.95, 0.042, 12, 40), mat);
  outer.rotation.x = Math.PI / 2;
  outer.position.y = 0.04;
  const col = new T.Mesh(
    new T.CylinderGeometry(0.85, 0.85, 2.2, 24, 1, true),
    new T.MeshBasicMaterial({ color: 0x8be2de, transparent: true, opacity: 0.08, side: T.DoubleSide, depthWrite: false }),
  );
  col.position.y = 1.1;
  g.add(outer, col);
  return { group: g, mat, colMat: col.material };
}

export function makeM09QuietView() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x13263a);
  scene.fog = new T.FogExp2(0x152f46, 0.0115);
  scene.add(makeSkyDome());
  scene.add(makeStarfield());
  scene.add(new T.HemisphereLight(0xb2dff0, 0x2a3b4f, 1.55));
  const key = new T.DirectionalLight(0xf6dfb8, 2.15);
  key.position.set(11, 18, 13);
  const fill = new T.DirectionalLight(0x66c8d2, 0.8);
  fill.position.set(-10, 8, -12);
  const mapGlow = new T.PointLight(0x7be0dc, 12, 16, 2);
  mapGlow.position.set(M09_QUIET_ANCHORS.starMapProp[0], M09_QUIET_ANCHORS.starMapProp[1] + 2.2, M09_QUIET_ANCHORS.starMapProp[2]);
  const fissureGlow = new T.PointLight(0x98c2ff, 14, 24, 2);
  fissureGlow.position.set(M09_QUIET_ANCHORS.fissure[0], M09_QUIET_ANCHORS.fissure[1], M09_QUIET_ANCHORS.fissure[2] + 1.5);
  scene.add(key, fill, mapGlow, fissureGlow);
  const camera = new T.PerspectiveCamera(58, 1, 0.05, 220);
  const group = new T.Group();
  scene.add(group);
  let disposed = false;
  return {
    scene, camera, group, mapGlow, fissureGlow,
    dispose(seen = new Set()) {
      if (disposed) return;
      disposed = true;
      for (const child of [...scene.children]) disposeTree(child, seen);
      scene.clear();
    },
  };
}

export class M09QuietRuntime {
  constructor({ bundle, view, gate, verrin = null, kestrel = null, reducedMotion = false }) {
    this.bundle = bundle;
    this.view = view;
    this.gate = gate;
    this.flow = new M09QuietFlow(`m09-quiet-${gate.token}`);
    this.pos = vec(M09_QUIET_ANCHORS.spawn);
    this.vel = new T.Vector3();
    this.grounded = true;
    this.orbit = { yaw: Math.PI, pitch: -0.18 };
    this.reducedMotion = !!reducedMotion;
    this.paused = false;
    this.active = true;
    this.neutral = true;
    this.heldAction = false;
    this.heldCycle = false;
    this.heldTurn = 0;
    this.acc = 0;
    this.time = 0;
    this.result = null;
    this.mixers = [];
    this.ownedExtras = [];

    // Clone verified batched observatory + additive arrival pad (never mutate caller templates)
    this.envGroup = bundle.template.clone(true);
    this.envGroup.name = 'M09_Quiet_Environment';
    view.group.add(this.envGroup);
    this.armillary = this.envGroup.getObjectByName('P_LumenArmillary_013') || null;
    this.ownedExtras.push(this.envGroup);

    // Optional verified Astronomer rig (23-bone original)
    this.astronomer = null;
    if (bundle.actor?.isObject3D) {
      this.astronomer = cloneSkeleton(bundle.actor);
      this.astronomer.name = 'M09_Quiet_Astronomer';
      this.astronomer.position.set(...M09_QUIET_ANCHORS.astronomerPos);
      this.astronomer.rotation.y = Math.PI * 0.78;
      view.group.add(this.astronomer);
      if (bundle.actorIdle) {
        const m = new T.AnimationMixer(this.astronomer);
        m.clipAction(bundle.actorIdle).play();
        this.mixers.push({ mixer: m, root: this.astronomer });
      }
    }

    // Optional verified Verrin rig (59-bone original) or smooth fallback capsule
    this.verrinClips = verrin?.animations || [];
    this.actor = verrin?.scene ? cloneSkeleton(verrin.scene) : makeDummyVerrin();
    this.actor.name = verrin?.scene ? 'M09_Quiet_Verrin' : 'M09_Quiet_FallbackAvatar';
    if (verrin?.scene) {
      for (const n of ['Helmet', 'Sidearm', 'Sabre']) {
        const o = this.actor.getObjectByName(n);
        if (o) o.visible = false;
      }
      for (const n of ['Crown', 'Unmasked']) {
        const o = this.actor.getObjectByName(n);
        if (o) o.visible = true;
      }
      const vm = new T.AnimationMixer(this.actor);
      const idleClip = this.verrinClips.find(c => c.name === 'Idle');
      const walkClip = this.verrinClips.find(c => c.name === 'Walk');
      this.idleAction = idleClip ? vm.clipAction(idleClip) : null;
      this.walkAction = walkClip ? vm.clipAction(walkClip) : null;
      this.curAction = this.idleAction;
      this.curAction?.play();
      this.mixers.push({ mixer: vm, root: this.actor });
    }
    this.actor.position.copy(this.pos);
    this.actor.rotation.y = 0;
    view.group.add(this.actor);

    // Optional Kestrel silhouette gently perched off the landing pad (storyboard M09-02)
    this.kestrel = null;
    if (kestrel?.scene?.isObject3D) {
      this.kestrel = kestrel.scene.clone(true);
      this.kestrel.name = 'M09_Quiet_Kestrel';
      this.kestrel.position.set(...M09_QUIET_ANCHORS.kestrelPose);
      this.kestrel.rotation.set(0.06, -2.52, -0.14);
      view.group.add(this.kestrel);
    }

    // Smooth stylized interactive props (no comic outline / halftone)
    this.beacons = M09_QUIET_EVIDENCE.map(ev => {
      const b = makeEvidenceBeacon(ev);
      view.group.add(b.group);
      this.ownedExtras.push(b.group);
      return b;
    });
    this.starMap = makeStarMapRig();
    view.group.add(this.starMap.root);
    this.ownedExtras.push(this.starMap.root);

    this.fissure = makeFissureRig();
    view.group.add(this.fissure.group);
    this.ownedExtras.push(this.fissure.group);

    this.departureBeacon = makeDepartureBeacon();
    view.group.add(this.departureBeacon.group);
    this.ownedExtras.push(this.departureBeacon.group);

    this.updateVisuals(0, false, true);
  }

  setReducedMotion(v) { this.reducedMotion = !!v; }
  pause() { this.paused = true; this.flow.setPaused(true); this.neutral = true; this.heldAction = false; this.heldCycle = false; this.heldTurn = 0; this.acc = 0; }
  resume() { this.paused = false; this.flow.setPaused(false); this.neutral = true; this.heldAction = false; this.heldCycle = false; this.heldTurn = 0; this.acc = 0; }
  recover() {
    const a = this.flow.recover();
    this.pos.set(a[0], a[1], a[2]);
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.orbit = { yaw: Math.PI, pitch: -0.18 };
    this.neutral = true;
    this.heldAction = false;
    this.heldCycle = false;
    this.heldTurn = 0;
    this.acc = 0;
    this.updateVisuals(0, false, true);
    return a;
  }
  drainEvents() { return this.flow.drainEvents(); }
  snapshot() {
    return {
      ...this.flow.snapshot(),
      position: this.pos.toArray(),
      grounded: this.grounded,
      prompt: this.flow.prompt(this.pos, this.grounded),
      astronomerPresent: !!this.astronomer,
      verrinRigPresent: this.actor.name === 'M09_Quiet_Verrin',
      kestrelPresent: !!this.kestrel,
      yaw: this.orbit.yaw,
      pitch: this.orbit.pitch,
    };
  }

  step(dt, c = {}, token = this.gate.token) {
    if (!this.active || this.paused || this.result || token !== this.gate.token) return null;
    if (!finite(dt) || dt < 0) return null;

    let mx = clamp(finite(c.moveX) ? c.moveX : 0, -1, 1);
    let my = clamp(finite(c.moveY) ? c.moveY : 0, -1, 1);
    let action = !!c.action;
    let cycle = !!c.cycle;
    let skip = !!c.skip;

    if (this.neutral) {
      if (Math.abs(mx) < 0.08 && Math.abs(my) < 0.08 && !action && !cycle && !skip) {
        this.neutral = false;
      } else {
        mx = 0; my = 0; action = false; cycle = false; skip = false;
      }
    }

    // Shift/dash steps back from star map console, or explicitly cancels quiet route to stock C01 wave.
    if (skip) {
      if (this.flow.stage === 'starmap') {
        this.flow.leaveStarMap();
        this.neutral = true;
        this.updateVisuals(dt, false, false);
        return null;
      }
      this.result = {
        completed: false,
        noncombat: true,
        reason: 'explicit-skip',
        evidenceCount: this.flow.evidence.size,
        ringsLocked: this.flow.ringLocked.filter(Boolean).length,
        astronomerMet: this.flow.astronomerMet,
      };
      return this.result;
    }

    let moved = false;
    if (this.flow.stage === 'starmap') {
      // Discrete ring rotation/cycling while operating the Star Map console.
      const turnDir = mx > 0.45 ? 1 : mx < -0.45 ? -1 : 0;
      if (turnDir !== 0 && turnDir !== this.heldTurn) {
        this.flow.rotateActiveRing(turnDir);
      }
      this.heldTurn = turnDir;
      if (cycle && !this.heldCycle) this.flow.cycleRing();
      if (action && !this.heldAction) this.flow.lockActiveRing();
    } else {
      this.heldTurn = 0;
      this.orbit = orbitStep(this.orbit.yaw, this.orbit.pitch, c.lookDX, c.lookDY);
      const rel = cameraRelative(this.orbit.yaw, mx, my);
      let vx = rel.x, vz = rel.z;
      const mag = Math.hypot(vx, vz);
      if (mag > 1) { vx /= mag; vz /= mag; }
      this.acc += Math.min(dt, 0.1);
      while (this.acc + 1e-9 >= FIXED_DT) {
        this.acc = Math.max(0, this.acc - FIXED_DT);
        if (mag > 0.05) {
          const next = this.pos.clone();
          next.x += vx * WALK_SPEED * FIXED_DT;
          next.z += vz * WALK_SPEED * FIXED_DT;
          resolveM02XZ(this.bundle.geometry, next, HERO_RADIUS, next.y);
          const floor = groundBox(this.bundle.geometry, next.x, next.z, next.y);
          if (floor && floor.top <= next.y + 0.31) {
            next.y = floor.top;
            if (next.distanceTo(this.pos) > 1e-6) {
              this.pos.copy(next);
              moved = true;
            }
            this.grounded = true;
          }
        }
        if (needsM02Recovery(this.bundle.geometry, this.pos)) {
          this.recover();
          return null;
        }
      }
      if (moved && (Math.abs(vx) > 1e-4 || Math.abs(vz) > 1e-4)) {
        this.actor.rotation.y = Math.atan2(-vx, -vz);
      }
      if (cycle && !this.heldCycle && this.flow.stage === 'contact' && this.flow.nearAstronomer(this.pos, this.grounded)) {
        this.flow.meetAstronomer('keep_roads_open');
      } else if (action && !this.heldAction) {
        this.flow.inspect(this.pos, this.grounded);
      }
    }

    this.heldAction = action;
    this.heldCycle = cycle;
    this.flow.tick(dt, this.pos, this.grounded);

    const departTicket = this.flow.tryDepart(this.pos, this.grounded);
    this.updateVisuals(dt, moved, false);
    if (departTicket) {
      this.result = departTicket;
      return departTicket;
    }
    return null;
  }

  updateVisuals(dt, moving, snap) {
    if (!this.reducedMotion) this.time += Math.max(0, Math.min(dt, 0.1));
    this.actor.position.copy(this.pos);
    if (this.idleAction && this.walkAction) {
      const target = moving ? this.walkAction : this.idleAction;
      if (target !== this.curAction) {
        this.curAction?.fadeOut(0.18);
        target.reset().fadeIn(0.18).play();
        this.curAction = target;
      }
    }
    const animDt = this.reducedMotion ? 0 : Math.max(0, Math.min(dt, 0.08));
    for (const m of this.mixers) m.mixer.update(animDt);

    // Subtle floating hover for Kestrel (respects reduced motion)
    if (this.kestrel && !this.reducedMotion) {
      this.kestrel.position.y = M09_QUIET_ANCHORS.kestrelPose[1] + Math.sin(this.time * 0.9) * 0.16;
    }

    // Evidence beacons transition teal -> settled warm gold on discovery
    for (const b of this.beacons) {
      const found = this.flow.evidence.has(b.id);
      b.floorMat.color.setHex(found ? 0xdfc486 : 0x6ce2d8);
      b.floorMat.emissive.setHex(found ? 0x99793a : 0x3bb8b4);
      b.floorMat.emissiveIntensity = found ? 0.5 : 0.85 + (this.reducedMotion ? 0 : Math.sin(this.time * 2.4) * 0.18);
      b.crystalMat.color.setHex(found ? 0xe8d094 : 0x89d6de);
      b.crystalMat.emissive.setHex(found ? 0xb48a3d : 0x45b7be);
      b.crystalMat.emissiveIntensity = found ? 0.55 : 1.05;
      if (!this.reducedMotion) {
        b.crystal.rotation.y += animDt * (found ? 0.35 : 0.95);
        b.crystal.position.y = b.baseY + Math.sin(this.time * 2.0) * 0.05;
      }
    }

    // Star-map concentric orbital rings rotate smoothly to discrete step angles
    let lockedCount = 0;
    for (let i = 0; i < 3; i++) {
      const r = this.starMap.rings[i];
      const locked = this.flow.ringLocked[i];
      if (locked) lockedCount++;
      const selected = this.flow.stage === 'starmap' && this.flow.activeRing === i && !locked;
      const desired = (this.flow.ringValues[i] / RING_STEPS) * Math.PI * 2;
      let diff = Math.atan2(Math.sin(desired - r.currentAngle), Math.cos(desired - r.currentAngle));
      r.currentAngle = snap || this.reducedMotion ? desired : r.currentAngle + diff * (1 - Math.exp(-10 * Math.max(dt, 0)));
      r.pivot.rotation.y = r.currentAngle;
      r.mat.color.setHex(locked ? 0xdfc486 : selected ? 0x9ef6ee : 0x6ea8b8);
      r.mat.emissive.setHex(locked ? 0xc09545 : selected ? 0x42d6cb : 0x2b6b7a);
      r.mat.emissiveIntensity = locked ? 0.95 : selected ? 1.25 : 0.45;
      r.notchMat.emissive.setHex(locked ? 0xffcb66 : selected ? 0x8effef : 0x55b4ba);
      r.notchMat.emissiveIntensity = locked ? 1.45 : selected ? 1.7 : 0.8;
    }

    // Cosmic fissure brightens with alignment and pulses amber once Meridian signal is revealed
    const energy = lockedCount / 3;
    this.fissure.planeMat.opacity = 0.56 + energy * 0.42;
    this.view.fissureGlow.intensity = 12 + energy * 18;
    if (!this.reducedMotion) {
      this.fissure.haloOuter.rotation.z += animDt * (0.12 + energy * 0.25);
      this.fissure.haloInner.rotation.x += animDt * (0.18 + energy * 0.22);
    }
    if (this.flow.allRingsLocked()) {
      const pulse = this.reducedMotion ? 0.65 : 0.4 + 0.35 * Math.sin(this.time * 3.1);
      this.fissure.pulseMat.opacity = pulse * 0.85;
      this.fissure.pulseMat.emissiveIntensity = 1.15 * pulse;
    } else {
      this.fissure.pulseMat.opacity = 0;
      this.fissure.pulseMat.emissiveIntensity = 0;
    }

    // Departure beacon lights up only when Astronomer contact completes
    const departReady = this.flow.stage === 'depart' || this.flow.stage === 'complete';
    this.departureBeacon.mat.color.setHex(departReady ? 0xffd785 : 0x678a9c);
    this.departureBeacon.mat.emissive.setHex(departReady ? 0xd9a74c : 0x2a5c6c);
    this.departureBeacon.mat.emissiveIntensity = departReady ? 1.1 : 0.22;
    this.departureBeacon.mat.opacity = departReady ? 0.92 : 0.38;
    this.departureBeacon.colMat.opacity = departReady ? 0.20 : 0.04;

    // Camera framing: hero orbit during exploration, gentle close framing at the star-map console
    if (this.flow.stage === 'starmap') {
      const focus = vec([M09_QUIET_ANCHORS.starMapProp[0] * 0.85, M09_QUIET_ANCHORS.starMapProp[1] + 1.28, M09_QUIET_ANCHORS.starMapProp[2] - 0.35]);
      const eye = vec([-0.85, 5.85, -5.0]);
      if (snap || this.reducedMotion) this.view.camera.position.copy(eye);
      else this.view.camera.position.lerp(eye, 1 - Math.exp(-6 * Math.max(dt, 0)));
      this.view.camera.lookAt(focus);
    } else {
      const focus = this.pos.clone().add(new T.Vector3(0, 1.45, 0));
      const wanted = orbitWanted(focus, this.orbit.yaw, this.orbit.pitch, 5.2, 0.35);
      const safe = clipM09Camera(focus, wanted, this.bundle.cameraBoxes);
      const dest = safe.safe ? safe.position : wanted;
      if (snap || this.reducedMotion) this.view.camera.position.copy(dest);
      else this.view.camera.position.lerp(dest, 1 - Math.exp(-10 * Math.max(dt, 0)));
      this.view.camera.lookAt(focus);
    }
  }

  dispose(seen = new Set()) {
    if (!this.active) return;
    this.active = false;
    for (const m of this.mixers) {
      bestEffort(() => m.mixer.stopAllAction());
      bestEffort(() => m.mixer.uncacheRoot(m.root));
    }
    this.mixers = [];
    for (const g of [this.astronomer,this.actor,this.kestrel,...this.ownedExtras]) disposeTree(g, seen);
    this.ownedExtras = [];
    bestEffort(() => this.view?.dispose?.(seen));
  }
}

export async function mountM09QuietDiscovery({
  gate,
  view,
  loader,
  fetchAsset,
  signal,
  human = false,
  reducedMotion = false,
  timeoutMs = 12000,
  subtle = globalThis.crypto?.subtle,
}) {
  if (!gate || gate.mission !== 'M09' || gate.sourcePhase !== M09_QUIET_SOURCE_PHASE || !Number.isInteger(gate.token)) {
    return { active: false, reason: 'invalid-gate' };
  }
  // The historical shared observatory loader returns a clone, not every parsed
  // source scene. Observe each parse here to retire unused raw/collider/kit
  // scenes, shared template resources and independent clone skeletons once.
  const abort = new AbortController(), seen = new Set(), owned = new Set();
  let timer, runtime=null, bundle=null, settled=false, cancelReject;
  const cancellation=new Promise((_,reject)=>{cancelReject=reject;});
  const onAbort=()=>{abort.abort();cancelReject(Error('M09 quiet cancelled'));};
  signal?.addEventListener('abort',onAbort,{once:true});
  if(signal?.aborted)onAbort();
  const ensure=()=>{if(abort.signal.aborted||settled)throw Error('M09 quiet load expired');};
  const trackedLoader={async parseAsync(...args){
    ensure();
    const gltf=await loader.parseAsync(...args);
    const roots=new Set([gltf?.scene,...(gltf?.scenes||[])].filter(Boolean));
    for(const root of roots)owned.add(root);
    if(abort.signal.aborted||settled){
      for(const root of roots){disposeTree(root,seen);owned.delete(root);}
      throw Error('M09 quiet parse expired');
    }
    return gltf;
  }};
  const combine=inner=>typeof AbortSignal.any==='function'?AbortSignal.any([abort.signal,inner]):abort.signal;
  const cleanup=()=>{
    if(settled)return;
    settled=true;abort.abort();
    if(runtime)bestEffort(()=>runtime.dispose(seen));
    else bestEffort(()=>view?.dispose?.(seen));
    if(bundle?.template)disposeTree(bundle.template,seen);
    for(const root of owned)disposeTree(root,seen);
    owned.clear();
  };
  const deadline=new Promise((_,reject)=>{
    timer=setTimeout(()=>{abort.abort();reject(Error('M09 quiet load timeout'));},timeoutMs);
  });
  try{
    const task=async()=>{
      ensure();
      bundle=await loadM09ObservatoryBundle({
        loader:trackedLoader,subtle,
        timeoutMs:Math.max(500,Math.min(timeoutMs,10000)),
        fetchAsset:(name,inner)=>{ensure();return fetchAsset(name,inner?combine(inner):abort.signal);},
      });
      // Quiet contact and character navigation require actual verified actors.
      if(settled||abort.signal.aborted){disposeTree(bundle.template,seen);throw Error('M09 quiet cancelled late');}
      if(!bundle.actor?.isObject3D)throw Error('M09 quiet Astronomer unavailable');
      const spec=human?HUMAN_ASSETS.pose:VERRIN_V002_POSE;
      const raw=await fetchAsset(spec.name,abort.signal);
      const resolved=await (human?verifyHumanAsset('pose',raw,subtle):verifyOptionalAsset(spec,raw,subtle));
      const ab=resolved instanceof ArrayBuffer?resolved:resolved.buffer.slice(resolved.byteOffset,resolved.byteOffset+resolved.byteLength);
      const verrin=await trackedLoader.parseAsync(ab,'');
      const bones=[];verrin?.scene?.traverse(node=>{if(node.isSkinnedMesh)bones.push(node.skeleton?.bones?.length);});
      if(!bones.includes(59)||!verrin.animations?.some(c=>c.name==='Idle')||!verrin.animations?.some(c=>c.name==='Walk'))throw Error('M09 quiet Verrin pose rig invalid');
      let kestrel=null;
      try{
        const rawK=await fetchAsset(KESTREL_OPT.name,abort.signal);
        const abK=await verifyOptionalAsset(KESTREL_OPT,rawK,subtle);
        kestrel=await trackedLoader.parseAsync(abK,'');
      }catch{}
      ensure();
      runtime=new M09QuietRuntime({bundle,view,gate,verrin,kestrel,reducedMotion});
      return {active:true,runtime,bundle,detach:cleanup};
    };
    return await Promise.race([task(),deadline,cancellation]);
  }catch(err){
    cleanup();
    return {active:false,reason:String(err?.message||err)};
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',onAbort);
  }
}
