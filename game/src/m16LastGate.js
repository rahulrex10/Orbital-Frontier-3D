/* M16 'The Last Blank Spot' — Physical Last Gate discovery & alignment between the existing
   Hollow Rift crossing (phase 0) and native Hollow Choir boss encounter (phase 2).
   Pure opt-in chapter interaction (?m16LastGate=1, preset: false). Zero campaign currency/save
   mutations, zero weapon or encounter rule changes, zero GLB edits. */
import * as T from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { M16_ASSET_SHA256 } from './m16AssetHashes.js';

export const M16_FLAG = 'm16LastGate';
export const M16_SOURCE_EVIDENCE = 'M16/P0/crossing:HOLLOW RIFT SCREEN';

// Hollow Rift crimson-gold atmospheric palette aligned with skyway.js biome 4.
export const M16_PAL = Object.freeze({
  skyTop: 0x160516,
  skyMid: 0x4b1d2e,
  skyBot: 0x8f3848,
  fog: 0x4a1d2e,
  fogDensity: 0.0115,
  sun: 0xffd2a0,
  sunI: 2.35,
  sunDir: Object.freeze([-18, 22, 16]),
  hemiSky: 0xffa890,
  hemiGnd: 0x3b1828,
  hemiI: 1.15,
  rim: 0xff844d,
  rimI: 0.95,
});

// Exact coordinates on the verified m07_hollow_gate_collisions.glb Walk_00..05 deck (y_top = 1.00).
export const M16_SPAWN = Object.freeze([0, 1.0, 16.4]);
export const M16_EXIT = Object.freeze([0, 1.0, -15.0]);
export const M16_GATE_CENTER = Object.freeze([0, 4.82, -8.5]);
export const M16_MIDDLE_CENTER = Object.freeze([0, 4.82, -9.25]);
export const M16_OUTER_CENTER = Object.freeze([0, 4.82, -10.2]);
export const M16_ASTRONOMER_POS = Object.freeze([1.12, 1.0, -13.6]);

// Initial skewed angles (radians) for [Outer, Middle, Inner] rings; aligning each seal eases to 0.
export const M16_INITIAL_RING_ANGLES = Object.freeze([-0.46, 0.54, -0.66]);
export const M16_DWELL_SECONDS = 0.45;
export const M16_PORTAL_HALF_WIDTH = 1.95; // 3.9m clear opening inside the 9.0m inner ring diameter

export const M16_SEALS = Object.freeze([
  Object.freeze({
    id: 'first_road',
    index: 0,
    ringIndex: 0, // Outer ring
    label: 'FIRST ROAD',
    pos: Object.freeze([0, 1.0, 13.4]),
    color: 0xffbe5e,
    pillarZ: 15.0,
    speaker: 'LIRA / RADIO',
    line: 'First tone locked. Follow the light along the bridge.',
  }),
  Object.freeze({
    id: 'signal_record',
    index: 1,
    ringIndex: 1, // Middle ring
    label: 'SIGNAL RECORD',
    pos: Object.freeze([0, 1.0, 3.0]),
    color: 0x62e8ff,
    pillarZ: 3.0,
    speaker: 'VERRIN',
    line: 'I am not leaving a voice behind.',
  }),
  Object.freeze({
    id: 'open_chorus',
    index: 2,
    ringIndex: 2, // Inner ring
    label: 'OPEN CHORUS',
    pos: Object.freeze([0, 1.0, -4.4]),
    color: 0xfff0b8,
    pillarZ: -9.0,
    speaker: 'ASTRONOMER / TRANSLATION',
    line: 'The chart here is complete. Beyond it, a world is calling.',
  }),
]);

export const M16_ARRIVAL_LINE = Object.freeze({
  speaker: 'ASTRONOMER / TRANSLATION',
  line: 'This gate kept a record of every closed road.',
});

const REQUIRED_COL_NAMES = Object.freeze([
  'COL_HollowGate_Walk_00', 'COL_HollowGate_Walk_01', 'COL_HollowGate_Rail_1_-1', 'COL_HollowGate_Rail_1_1',
  'COL_HollowGate_Walk_02', 'COL_HollowGate_Rail_2_-1', 'COL_HollowGate_Rail_2_1', 'COL_HollowGate_Walk_03',
  'COL_HollowGate_Walk_04', 'COL_HollowGate_Rail_4_-1', 'COL_HollowGate_Rail_4_1', 'COL_HollowGate_Walk_05',
  'COL_Hollow_InnerRing', 'COL_Hollow_MiddleRing', 'COL_Hollow_OuterRing',
  'COL_Hollow_Res_-1_0', 'COL_Hollow_Res_-1_2', 'COL_Hollow_Res_-1_4',
  'COL_Hollow_Res_1_0', 'COL_Hollow_Res_1_2', 'COL_Hollow_Res_1_4',
]);

const EXPECTED_INNER_SECTORS = Object.freeze(Array.from({ length: 6 }, (_, i) => `P_WayfinderGateSector_inner_${i}`));
const EXPECTED_MIDDLE_SECTORS = Object.freeze(Array.from({ length: 6 }, (_, i) => `P_ValeCoreRingSector_middle_${i}`));
const EXPECTED_RES_PILLARS = Object.freeze([
  'P_ResonancePillar_side_res_-1_0', 'P_ResonancePillar_side_res_1_0',
  'P_ResonancePillar_side_res_-1_2', 'P_ResonancePillar_side_res_1_2',
  'P_ResonancePillar_side_res_-1_4', 'P_ResonancePillar_side_res_1_4',
]);
const EXPECTED_TERMINAL_PILLARS = Object.freeze(['P_ChoirPillar_terminal_-1', 'P_ChoirPillar_terminal_1']);

const finite = Number.isFinite;
const EPS = 1e-7;
const VOID_FLOOR = -30;

const okEvidence = e => e === M16_SOURCE_EVIDENCE;
const bytesOf = x => x instanceof ArrayBuffer
  ? new Uint8Array(x)
  : ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : null;
const toBuffer = x => x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength);
const nearXZ = (hero, p, r = 1.45) => !!hero?.grounded && !!hero.pos
  && [hero.pos.x, hero.pos.y, hero.pos.z].every(finite)
  && Math.hypot(hero.pos.x - p[0], hero.pos.z - p[2]) <= r
  && Math.abs(hero.pos.y - p[1]) <= 0.4;

export function useM16LastGate(search, missionIdx, phaseIdx, phaseType, prepared, sourceEvidence) {
  return new URLSearchParams(search || '').get(M16_FLAG) === '1'
    && missionIdx === 15
    && phaseIdx === 1
    && phaseType === 'reach'
    && prepared?.mode === 'm16LastGateV001'
    && okEvidence(sourceEvidence);
}

export async function verifyM16Asset(name, raw, subtle = globalThis.crypto?.subtle) {
  const expected = M16_ASSET_SHA256[name];
  const b = bytesOf(raw);
  if (!expected || !b || b.byteLength !== expected.bytes) throw Error('M16 asset mismatch ' + name);
  if (!subtle) throw Error('M16 SHA-256 unavailable');
  const hash = Array.from(new Uint8Array(await subtle.digest('SHA-256', b)), x => x.toString(16).padStart(2, '0')).join('');
  if (hash !== expected.sha256) throw Error('M16 SHA mismatch ' + name);
  return b;
}

function disposeTree(root, seen = new Set()) {
  try { root?.removeFromParent?.(); } catch {}
  const one = r => { if (r && !seen.has(r)) { seen.add(r); try { r.dispose?.(); } catch {} } };
  try {
    root?.traverse?.(o => {
      one(o.geometry);
      one(o.skeleton);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        for (const v of Object.values(m)) if (v?.isTexture) one(v);
        one(m);
      }
    });
  } catch {}
}

function nodeBox(node) {
  const b = new T.Box3().setFromObject(node, true);
  if (b.isEmpty()) throw Error('M16 empty collision mesh ' + (node?.name || '?'));
  return {
    name: node.name,
    minX: b.min.x, maxX: b.max.x,
    bottom: b.min.y, top: b.max.y,
    minZ: b.min.z, maxZ: b.max.z,
  };
}

/** Compile exact verified boxes from m07_hollow_gate_collisions.glb.
 *  Splits the solid ring slab boxes into permanent side arch jambs plus a dynamic
 *  central portal seal barrier so the gate physically blocks while sealed and opens
 *  into a clean walk-through corridor once the 3 voices align (or optional skip). */
export function compileM16Collision(colRoot) {
  if (!colRoot?.isObject3D) throw Error('M16 missing collision scene');
  colRoot.updateMatrixWorld(true);
  const byName = new Map();
  let meshCount = 0;
  colRoot.traverse(o => {
    if (!o.isMesh) return;
    meshCount++;
    const key = typeof o.userData?.name === 'string' && REQUIRED_COL_NAMES.includes(o.userData.name)
      ? o.userData.name
      : o.name;
    if (key) byName.set(key, o);
  });
  const missing = REQUIRED_COL_NAMES.filter(n => !byName.has(n));
  if (missing.length) throw Error('M16 collision GLB missing: ' + missing.join(', '));
  if (meshCount !== REQUIRED_COL_NAMES.length) {
    throw Error(`M16 unexpected collision proxy count ${meshCount} !== ${REQUIRED_COL_NAMES.length}`);
  }

  const floors = [];
  const barriers = [];
  const ringBoxes = [];
  for (const name of REQUIRED_COL_NAMES) {
    const b = nodeBox(byName.get(name));
    if (name.startsWith('COL_HollowGate_Walk_')) {
      floors.push(b);
    } else if (name.includes('Ring')) {
      ringBoxes.push(b);
    } else {
      barriers.push(b);
    }
  }

  // Compute outer envelope of the three rings and carve the clear portal opening.
  const outerMinX = Math.min(...ringBoxes.map(b => b.minX));
  const outerMaxX = Math.max(...ringBoxes.map(b => b.maxX));
  const outerMinZ = Math.min(...ringBoxes.map(b => b.minZ));
  const outerMaxZ = Math.max(...ringBoxes.map(b => b.maxZ));
  const outerBottom = Math.min(...ringBoxes.map(b => b.bottom));
  const outerTop = Math.max(...ringBoxes.map(b => b.top));

  barriers.push(
    { name: 'M16_GateJamb_L', minX: outerMinX, maxX: -M16_PORTAL_HALF_WIDTH, bottom: outerBottom, top: outerTop, minZ: outerMinZ, maxZ: outerMaxZ },
    { name: 'M16_GateJamb_R', minX: M16_PORTAL_HALF_WIDTH, maxX: outerMaxX, bottom: outerBottom, top: outerTop, minZ: outerMinZ, maxZ: outerMaxZ },
  );

  // Dynamic barrier spanning the 3.9m opening inside the inner ring plane (z = -8.5).
  const gateSeal = {
    name: 'M16_GateSeal_Barrier',
    minX: -M16_PORTAL_HALF_WIDTH,
    maxX: M16_PORTAL_HALF_WIDTH,
    bottom: 0.75,
    top: 10.6,
    minZ: M16_GATE_CENTER[2] - 0.45,
    maxZ: M16_GATE_CENTER[2] + 0.45,
  };

  const w = { floors, barriers, gateSeal, verifiedProxies: REQUIRED_COL_NAMES.length };
  // Validate spawn, all 3 seals, Astronomer stand, and exit threshold against actual floor slabs.
  for (const [label, pt] of [
    ['spawn', M16_SPAWN],
    ['exit', M16_EXIT],
    ['astronomer', M16_ASTRONOMER_POS],
    ...M16_SEALS.map(s => [s.id, s.pos]),
  ]) {
    const h = m16GroundHeight(w, pt[0], pt[2], pt[1]);
    if (Math.abs(h - pt[1]) > 0.05) throw Error(`M16 unsupported floor anchor ${label}: ${h}`);
  }
  return w;
}

export function m16GroundHeight(w, x, z, feetY = 999) {
  let best = VOID_FLOOR;
  for (const b of w.floors) {
    if (b.top > feetY + 0.31) continue;
    if (x < b.minX - EPS || x > b.maxX + EPS || z < b.minZ - EPS || z > b.maxZ + EPS) continue;
    if (b.top > best) best = b.top;
  }
  return best;
}

export function resolveM16XZ(w, pos, radius = 0.45, feetY = pos.y, gateSealed = true) {
  const list = gateSealed ? [...w.barriers, w.gateSeal] : w.barriers;
  for (const b of list) {
    if (feetY >= b.top - 0.02 || feetY + 1.9 <= b.bottom + 0.02) continue;
    const nx = Math.max(b.minX, Math.min(b.maxX, pos.x));
    const nz = Math.max(b.minZ, Math.min(b.maxZ, pos.z));
    const dx = pos.x - nx;
    const dz = pos.z - nz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius) continue;
    if (d2 > EPS) {
      const d = Math.sqrt(d2);
      pos.x = nx + dx * radius / d;
      pos.z = nz + dz * radius / d;
    } else {
      // Inside box: eject along shallowest axis (prefer +Z for gate seal so player stays on approach side).
      const dL = pos.x - b.minX;
      const dR = b.maxX - pos.x;
      const dB = pos.z - b.minZ;
      const dF = b.maxZ - pos.z;
      const m = Math.min(dL, dR, dB, dF);
      if (b === w.gateSeal) pos.z = b.maxZ + radius;
      else if (m === dL) pos.x = b.minX - radius;
      else if (m === dR) pos.x = b.maxX + radius;
      else if (m === dB) pos.z = b.minZ - radius;
      else pos.z = b.maxZ + radius;
    }
  }
}

export function needsM16Recovery(pos) {
  if (!pos || ![pos.x, pos.y, pos.z].every(finite)) return true;
  return pos.y < 0.25 || Math.abs(pos.x) > 24 || Math.abs(pos.z) > 24;
}

function uniqueNode(root, name) {
  const hits = root.getObjectsByProperty('name', name);
  if (hits.length !== 1) throw Error('M16 expected unique visual node ' + name);
  return hits[0];
}

function sceneTriangles(root) {
  let tris = 0;
  root.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    tris += (o.geometry.index?.count ?? o.geometry.attributes?.position?.count ?? 0) / 3;
  });
  return tris;
}

export async function loadM16LastGateBundle({
  fetchAsset,
  loader,
  timeoutMs = 12000,
  subtle = globalThis.crypto?.subtle,
  signal,
  onOptionalWarn = () => {},
} = {}) {
  if (typeof fetchAsset !== 'function' || typeof loader?.parseAsync !== 'function'
      || !finite(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000) {
    throw Error('M16 invalid loader');
  }
  const ac = new AbortController();
  const loaded = [];
  const seen = new Set();
  let expired = false, timer, onAbort;
  const stop = new Promise((_, rej) => {
    onAbort = () => { expired = true; ac.abort(); rej(Error('M16 cancelled')); };
    signal?.addEventListener?.('abort', onAbort, { once: true });
    if (signal?.aborted) onAbort();
    timer = setTimeout(() => { expired = true; ac.abort(); rej(Error('M16 timeout')); }, timeoutMs);
  });
  const guard = () => { if (expired || ac.signal.aborted) throw Error('M16 cancelled'); };

  const parse = async (name, bytes) => {
    const gltf = await loader.parseAsync(toBuffer(bytes), '');
    if (expired || ac.signal.aborted) { disposeTree(gltf.scene, seen); throw Error('M16 late decode ' + name); }
    loaded.push(gltf.scene);
    return gltf;
  };

  const work = (async () => {
    guard();
    const reqNames = Object.keys(M16_ASSET_SHA256).filter(n => M16_ASSET_SHA256[n].required);
    const reqRaw = Object.fromEntries(await Promise.all(
      reqNames.map(async n => [n, await verifyM16Asset(n, await fetchAsset(n, ac.signal), subtle)]),
    ));
    guard();
    const [visualGltf, colGltf] = await Promise.all([
      parse('m07_hollow_gate_scene.glb', reqRaw['m07_hollow_gate_scene.glb']),
      parse('m07_hollow_gate_collisions.glb', reqRaw['m07_hollow_gate_collisions.glb']),
    ]);
    guard();

    const visual = visualGltf.scene;
    const geometry = compileM16Collision(colGltf.scene);
    // Verify every required visual landmark exists once and untouched.
    for (const n of [
      ...EXPECTED_INNER_SECTORS,
      ...EXPECTED_MIDDLE_SECTORS,
      'P_ValeShaftRib_outer',
      ...EXPECTED_RES_PILLARS,
      ...EXPECTED_TERMINAL_PILLARS,
    ]) {
      uniqueNode(visual, n);
    }
    const visualTriangles = sceneTriangles(visual);

    // Optional framing assets: fail-soft so core Last Gate always works.
    let crystals = null;
    try {
      const cb = await verifyM16Asset('m13_m16_orbital_crystals_batched.glb', await fetchAsset('m13_m16_orbital_crystals_batched.glb', ac.signal), subtle);
      guard();
      const cg = await parse('m13_m16_orbital_crystals_batched.glb', cb);
      crystals = cg.scene;
    } catch (err) {
      if (expired || ac.signal.aborted) throw err;
      try { onOptionalWarn(err); } catch {}
    }

    let actor = null, actorIdle = null, actorGesture = null;
    try {
      const ab = await verifyM16Asset('AlienAstronomer_base_v001.glb', await fetchAsset('AlienAstronomer_base_v001.glb', ac.signal), subtle);
      guard();
      const ag = await parse('AlienAstronomer_base_v001.glb', ab);
      const skins = [];
      ag.scene.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
      const idle = ag.animations?.find(x => x.name === 'Idle') || null;
      const gesture = ag.animations?.find(x => x.name === 'Gesture') || null;
      if (sceneTriangles(ag.scene) === 10212 && skins.length && skins[0].skeleton?.bones?.length === 23 && idle) {
        actor = ag.scene;
        actorIdle = idle;
        actorGesture = gesture;
      }
    } catch (err) {
      if (expired || ac.signal.aborted) throw err;
      try { onOptionalWarn(err); } catch {}
    }

    return {
      mode: 'm16LastGateV001',
      geometry,
      visualTemplate: visual,
      crystalsTemplate: crystals,
      actor,
      actorIdle,
      actorGesture,
      stats: {
        verifiedProxies: geometry.verifiedProxies,
        visualTriangles,
        hasCrystals: !!crystals,
        hasAstronomer: !!actor,
      },
      dispose() {
        for (const g of loaded) disposeTree(g, seen);
        loaded.length = 0;
      },
    };
  })();

  try {
    return await Promise.race([work, stop]);
  } catch (err) {
    expired = true;
    ac.abort();
    for (const g of loaded) disposeTree(g, seen);
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', onAbort);
  }
}

export async function tryLoadM16LastGateBundle(opts, warn = () => {}) {
  try { return await loadM16LastGateBundle(opts); }
  catch (err) { try { warn(err); } catch {} return null; }
}

function easeTowards(cur, target, rate, dt, instant) {
  if (instant || Math.abs(target - cur) < 1e-4) return target;
  const k = 1 - Math.exp(-rate * dt);
  const next = cur + (target - cur) * k;
  return Math.abs(target - next) < 1e-4 ? target : next;
}

/** Deterministic noncombat chapter state machine (30 / 60 / 120 Hz parity).
 *  Zero campaign currency or save mutations; reward authority stays strictly in stock completePhase(). */
export function createM16LastGateFlow({
  sourceEvidence,
  runId = 'm16-local',
  checkpoint = null,
  reducedMotion = false,
} = {}) {
  if (!okEvidence(sourceEvidence)) throw Error('M16 actual source crossing completion evidence required');

  let paused = false;
  let reduced = !!reducedMotion;
  let voices = [false, false, false];
  let dwell = [0, 0, 0];
  let gateOpen = false;
  let bypassed = false;
  let recovery = M16_SPAWN.slice();
  let ringAngles = M16_INITIAL_RING_ANGLES.slice();
  let apertureOpen = 0;
  let warning = null;
  let events = [];
  const seen = new Set();

  const emit = (key, extra = {}) => {
    const id = `M16/${runId}/last-gate/${key}`;
    if (seen.has(id)) return false;
    seen.add(id);
    events.push({ id, key, proposedOnly: true, currencyDelta: 0, ...extra });
    return true;
  };

  emit('gate-arrival', {
    sourceCrossingEvidence: sourceEvidence,
    speaker: M16_ARRIVAL_LINE.speaker,
    line: M16_ARRIVAL_LINE.line,
  });

  if (checkpoint) {
    try {
      if (checkpoint.runId !== runId
          || !Array.isArray(checkpoint.voices) || checkpoint.voices.length !== 3 || !checkpoint.voices.every(v => typeof v === 'boolean')
          || typeof checkpoint.gateOpen !== 'boolean'
          || typeof checkpoint.bypassed !== 'boolean'
          || !Array.isArray(checkpoint.anchor) || checkpoint.anchor.length !== 3 || !checkpoint.anchor.every(finite)
          || !Array.isArray(checkpoint.seen) || !checkpoint.seen.every(x => typeof x === 'string' && x.startsWith(`M16/${runId}/last-gate/`))) {
        throw Error('M16 invalid optional checkpoint');
      }
      const validAnchors = [M16_SPAWN, M16_EXIT, ...M16_SEALS.map(s => s.pos)];
      if (!validAnchors.some(a => Math.hypot(a[0] - checkpoint.anchor[0], a[2] - checkpoint.anchor[2]) < 0.01 && Math.abs(a[1] - checkpoint.anchor[1]) < 0.05)) {
        throw Error('M16 unsupported recovery anchor');
      }
      voices = checkpoint.voices.slice();
      gateOpen = checkpoint.gateOpen || voices.every(Boolean) || checkpoint.bypassed;
      bypassed = checkpoint.bypassed;
      recovery = checkpoint.anchor.slice();
      ringAngles = voices.map((v, i) => (v || bypassed) ? 0 : M16_INITIAL_RING_ANGLES[i]);
      apertureOpen = gateOpen ? 1 : 0;
      seen.clear();
      for (const id of checkpoint.seen) seen.add(id);
      events = [];
    } catch (err) {
      warning = err.message;
    }
  }

  function alignVoice(index, via) {
    if (voices[index] || bypassed) return false;
    const seal = M16_SEALS[index];
    if (!seal) return false;
    voices[index] = true;
    dwell[index] = M16_DWELL_SECONDS;
    recovery = seal.pos.slice();
    emit(`voice-${seal.id}`, {
      sealIndex: index,
      label: seal.label,
      via,
      speaker: seal.speaker,
      line: seal.line,
      sourceFlagWritten: false,
    });
    if (voices.every(Boolean) && !gateOpen) {
      gateOpen = true;
      if (reduced) apertureOpen = 1;
      emit('gate-opened', { via, alignedCount: 3, sourceFlagWritten: false });
    }
    if (reduced) ringAngles[index] = 0;
    return true;
  }

  function bypass(reason = 'explicit') {
    if (gateOpen) return false;
    bypassed = true;
    gateOpen = true;
    dwell = [0, 0, 0];
    if (reduced) {
      ringAngles = [0, 0, 0];
      apertureOpen = 1;
    }
    emit('gate-bypassed', { reason, sourceFlagWritten: false });
    return true;
  }

  function tick(dt, hero) {
    if (paused || !finite(dt) || dt < 0) return;
    const step = Math.min(dt, 0.25);

    if (!bypassed && !gateOpen && hero?.pos) {
      for (const seal of M16_SEALS) {
        if (voices[seal.index]) continue;
        if (nearXZ(hero, seal.pos, 1.45)) {
          dwell[seal.index] += step;
          if (dwell[seal.index] >= M16_DWELL_SECONDS - 1e-8) {
            alignVoice(seal.index, 'dwell');
          }
        } else {
          dwell[seal.index] = 0;
        }
      }
    }

    // Smooth visual alignment toward 0° and aperture opening 0 → 1 (instant on reducedMotion).
    for (let i = 0; i < 3; i++) {
      const target = (voices[i] || bypassed) ? 0 : M16_INITIAL_RING_ANGLES[i];
      ringAngles[i] = easeTowards(ringAngles[i], target, 3.8, step, reduced);
    }
    const apTarget = gateOpen ? 1 : 0;
    apertureOpen = easeTowards(apertureOpen, apTarget, 2.8, step, reduced);
  }

  function prompt(hero) {
    if (paused) return '';
    if (gateOpen) {
      if (hero?.pos && hero.pos.z > M16_GATE_CENTER[2]) {
        return 'The Last Gate is open — step through';
      }
      return 'Reach the threshold beyond the gate';
    }
    for (const seal of M16_SEALS) {
      if (!voices[seal.index] && nearXZ(hero, seal.pos, 1.9)) {
        return `${seal.label} · INTERACT / hold to align voice ${seal.index + 1}/3`;
      }
    }
    return '';
  }

  function input(inp, hero) {
    if (paused || !inp?.pressed?.has || !inp.pressed.delete) return false;
    // Direct interact aligns the nearest unaligned seal immediately (no artificial waiting).
    if (!gateOpen && (inp.pressed.has('melee') || inp.pressed.has('confirm'))) {
      for (const seal of M16_SEALS) {
        if (!voices[seal.index] && nearXZ(hero, seal.pos, 1.9)) {
          inp.pressed.delete('melee');
          inp.pressed.delete('confirm');
          return alignVoice(seal.index, 'interact');
        }
      }
    }
    // Optional explicit skip (Q / LOCK) anytime before crossing the gate.
    if (!gateOpen && inp.pressed.has('lock')) {
      inp.pressed.delete('lock');
      return bypass('explicit');
    }
    return false;
  }

  function allowStockReach(pos, grounded) {
    if (!gateOpen) return false;
    if (!grounded || !pos || ![pos.x, pos.y, pos.z].every(finite)) return false;
    if (Math.hypot(pos.x - M16_EXIT[0], pos.z - M16_EXIT[2]) > 2.0) return false;
    if (Math.abs(pos.y - M16_EXIT[1]) > 0.4) return false;
    emit('stock-reach-ready', {
      alignedCount: voices.filter(Boolean).length,
      bypassed,
      nextSourcePhase: 2,
      sourcePhaseStillPending: true,
    });
    return true;
  }

  function objective() {
    const nextSeal = M16_SEALS.find(s => !voices[s.index]);
    if (gateOpen) {
      return {
        target: M16_EXIT.slice(),
        legacyTarget: M16_EXIT.slice(),
        text: bypassed
          ? 'Step through the open Last Gate'
          : 'All three voices aligned — step through the Last Gate',
        alignedCount: voices.filter(Boolean).length,
        gateOpen: true,
        bypassed,
        optional: true,
        sourceCompletionPending: true,
      };
    }
    return {
      target: (nextSeal ? nextSeal.pos : M16_EXIT).slice(),
      legacyTarget: M16_EXIT.slice(),
      text: `Align the voices (${voices.filter(Boolean).length}/3) to open the Last Gate · Q skip`,
      alignedCount: voices.filter(Boolean).length,
      gateOpen: false,
      bypassed: false,
      optional: true,
      sourceCompletionPending: true,
    };
  }

  function recover() {
    dwell = [0, 0, 0];
    return recovery.slice();
  }

  function reset() {
    paused = false;
    voices = [false, false, false];
    dwell = [0, 0, 0];
    gateOpen = false;
    bypassed = false;
    recovery = M16_SPAWN.slice();
    ringAngles = M16_INITIAL_RING_ANGLES.slice();
    apertureOpen = 0;
    events = [];
    seen.clear();
    emit('gate-arrival', {
      sourceCrossingEvidence: sourceEvidence,
      speaker: M16_ARRIVAL_LINE.speaker,
      line: M16_ARRIVAL_LINE.line,
      retry: true,
    });
  }

  function visualState() {
    return {
      voices: voices.slice(),
      dwell: dwell.slice(),
      gateOpen,
      bypassed,
      ringAngles: ringAngles.slice(),
      apertureOpen,
      paused,
      reducedMotion: reduced,
    };
  }

  function snapshot() {
    return {
      runId,
      voices: voices.slice(),
      gateOpen,
      bypassed,
      anchor: recovery.slice(),
      seen: [...seen],
    };
  }

  return {
    reward: 0,
    get warning() { return warning; },
    get gateOpen() { return gateOpen; },
    get paused() { return paused; },
    get reducedMotion() { return reduced; },
    setPaused(v) { paused = !!v; },
    setReducedMotion(v) { reduced = !!v; if (reduced) { ringAngles = voices.map((on, i) => (on || bypassed) ? 0 : M16_INITIAL_RING_ANGLES[i]); apertureOpen = gateOpen ? 1 : 0; } },
    tick,
    prompt,
    input,
    alignVoice,
    bypass,
    allowStockReach,
    objective,
    recover,
    reset,
    visualState,
    snapshot,
    drainEvents() { return events.splice(0); },
  };
}

function makeSkyDome(pal) {
  const geo = new T.SphereGeometry(240, 24, 16);
  const cTop = new T.Color(pal.skyTop);
  const cMid = new T.Color(pal.skyMid);
  const cBot = new T.Color(pal.skyBot);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.max(-1, Math.min(1, pos.getY(i) / 240));
    if (ny >= 0) tmp.copy(cMid).lerp(cTop, Math.pow(ny, 0.72));
    else tmp.copy(cMid).lerp(cBot, Math.pow(-ny, 0.55));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false, fog: false });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'M16_HollowRift_SkyDome';
  mesh.renderOrder = -10;
  return mesh;
}

function createRingPivot(model, name, partNames, center) {
  model.updateMatrixWorld(true);
  const p = new T.Group();
  p.name = name;
  p.position.copy(model.worldToLocal(new T.Vector3(...center)));
  model.add(p);
  p.updateMatrixWorld(true);
  for (const n of partNames) {
    const o = uniqueNode(model, n);
    p.attach(o);
  }
  return p;
}

/** Build the complete monumental M16 Last Gate world without mutating shared GLB templates. */
export function createM16LastGateWorld(scene, prepared, {
  sourcePal = null,
  sourceEvidence,
  runId = 'm16-local',
  checkpoint = null,
  reducedMotion = false,
} = {}) {
  if (prepared?.mode !== 'm16LastGateV001' || !okEvidence(sourceEvidence)) {
    throw Error('M16 Last Gate bundle unavailable or source crossing receipt absent');
  }
  const w = prepared.geometry;
  const flow = createM16LastGateFlow({ sourceEvidence, runId, checkpoint, reducedMotion });

  const group = new T.Group();
  group.name = 'M16_LastGate_World';
  const ownedGeos = [];
  const ownedMats = [];
  const track = (g, m) => { ownedGeos.push(g); ownedMats.push(m); return new T.Mesh(g, m); };

  // Immutable-safe clone of the verified monumental gate & bridge GLB.
  const model = prepared.visualTemplate.clone(true);
  model.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  group.add(model);

  // Create clean rotation pivots for Outer, Middle, and Inner monumental gate rings.
  const outerPivot = createRingPivot(model, 'M16_RingPivot_Outer', ['P_ValeShaftRib_outer'], M16_OUTER_CENTER);
  const middlePivot = createRingPivot(model, 'M16_RingPivot_Middle', EXPECTED_MIDDLE_SECTORS, M16_MIDDLE_CENTER);
  const innerPivot = createRingPivot(model, 'M16_RingPivot_Inner', EXPECTED_INNER_SECTORS, M16_GATE_CENTER);
  const ringPivots = [outerPivot, middlePivot, innerPivot];

  // Optional orbital crystal backdrop framing the crimson-gold rift vista (never touches bridge).
  if (prepared.crystalsTemplate) {
    const crystals = prepared.crystalsTemplate.clone(true);
    crystals.name = 'M16_OrbitalCrystals_Backdrop';
    crystals.position.set(0, -1.5, -24);
    crystals.scale.setScalar(1.15);
    crystals.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    group.add(crystals);
  }

  // Hollow Rift sky dome + dedicated rim accent light so dark basalt rings stay dramatic & readable.
  group.add(makeSkyDome(M16_PAL));
  const rimLight = new T.DirectionalLight(M16_PAL.rim, M16_PAL.rimI);
  rimLight.position.set(16, 12, -26);
  group.add(rimLight);

  // Soft warm portal glow behind the gate threshold to draw the eye from frame 1.
  const gateGlow = new T.PointLight(0xffb46e, 28, 34, 1.5);
  gateGlow.position.set(0, 4.82, -10.8);
  group.add(gateGlow);

  // 3 in-world Resonance Seal discs + glowing pillar collars + bridge tether filaments.
  const sealVisuals = [];
  const sealRingGeo = new T.RingGeometry(0.88, 1.24, 36);
  sealRingGeo.rotateX(-Math.PI / 2);
  ownedGeos.push(sealRingGeo);
  const sealCoreGeo = new T.CircleGeometry(0.84, 32);
  sealCoreGeo.rotateX(-Math.PI / 2);
  ownedGeos.push(sealCoreGeo);
  const collarGeo = new T.TorusGeometry(0.66, 0.06, 8, 24);
  collarGeo.rotateX(Math.PI / 2);
  ownedGeos.push(collarGeo);
  const beamGeo = new T.CylinderGeometry(0.055, 0.055, 1, 8);
  ownedGeos.push(beamGeo);
  const progressArcGeo = new T.RingGeometry(1.26, 1.40, 36);
  progressArcGeo.rotateX(-Math.PI / 2);
  ownedGeos.push(progressArcGeo);

  const SEAL_DIM = new T.Color(0x9b3648);
  for (const seal of M16_SEALS) {
    const bright = new T.Color(seal.color);
    const ringMat = new T.MeshBasicMaterial({ color: SEAL_DIM.clone(), side: T.DoubleSide, transparent: true, opacity: 0.78 });
    const coreMat = new T.MeshBasicMaterial({ color: SEAL_DIM.clone(), side: T.DoubleSide, transparent: true, opacity: 0.16, depthWrite: false });
    const progressMat = new T.MeshBasicMaterial({ color: bright.clone(), side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
    const collarMat = new T.MeshBasicMaterial({ color: SEAL_DIM.clone(), transparent: true, opacity: 0.55 });
    ownedMats.push(ringMat, coreMat, progressMat, collarMat);

    const ringMesh = new T.Mesh(sealRingGeo, ringMat);
    ringMesh.name = `M16_SealRing_${seal.id}`;
    ringMesh.position.set(seal.pos[0], seal.pos[1] + 0.035, seal.pos[2]);

    const coreMesh = new T.Mesh(sealCoreGeo, coreMat);
    coreMesh.position.set(seal.pos[0], seal.pos[1] + 0.025, seal.pos[2]);

    const progressMesh = new T.Mesh(progressArcGeo, progressMat);
    progressMesh.position.set(seal.pos[0], seal.pos[1] + 0.04, seal.pos[2]);

    // Vertical light beacon shaft above unaligned seal (shrinks cleanly once aligned).
    const spireMat = new T.MeshBasicMaterial({ color: bright.clone(), transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide });
    const spireGeo = new T.CylinderGeometry(0.11, 0.36, 3.8, 12, 1, true);
    ownedGeos.push(spireGeo);
    ownedMats.push(spireMat);
    const spire = new T.Mesh(spireGeo, spireMat);
    spire.position.set(seal.pos[0], seal.pos[1] + 1.9, seal.pos[2]);

    // Glowing collars snugly hugging the paired existing P_ResonancePillar_side_res_±1_* shafts.
    const collars = [];
    for (const side of [-1, 1]) {
      const c = new T.Mesh(collarGeo, collarMat);
      c.position.set(side * 2.85, 3.05, seal.pillarZ);
      group.add(c);
      collars.push(c);
      const cLow = new T.Mesh(collarGeo, collarMat);
      cLow.position.set(side * 2.85, 1.85, seal.pillarZ);
      group.add(cLow);
      collars.push(cLow);
    }

    group.add(ringMesh, coreMesh, progressMesh, spire);
    sealVisuals.push({ seal, bright, ringMat, coreMat, progressMat, progressMesh, collarMat, spire, spireMat, collars });
  }

  // Readable in-world deck light path filaments connecting Spawn → Seal I → Seal II → Seal III → Gate → Exit.
  const pathSegments = [
    { from: [0, 1.03, 16.2], to: [0, 1.03, 13.4], stage: 0, color: 0xffbe5e },
    { from: [0, 1.03, 12.1], to: [0, 1.03, 4.2], stage: 1, color: 0x62e8ff },
    { from: [0, 1.03, 1.8], to: [0, 1.03, -3.2], stage: 2, color: 0xfff0b8 },
    { from: [0, 1.03, -5.6], to: [0, 1.03, -15.0], stage: 3, color: 0xffe49e },
  ];
  const pathMats = [];
  for (const seg of pathSegments) {
    const len = Math.abs(seg.from[2] - seg.to[2]);
    const g = new T.PlaneGeometry(0.32, len);
    g.rotateX(-Math.PI / 2);
    const m = new T.MeshBasicMaterial({ color: seg.color, transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide });
    ownedGeos.push(g); ownedMats.push(m);
    const mesh = new T.Mesh(g, m);
    mesh.position.set(0, 1.03, (seg.from[2] + seg.to[2]) / 2);
    mesh.name = `M16_PathStrip_${seg.stage}`;
    group.add(mesh);
    pathMats.push({ seg, m, mesh });
  }

  // Gate Aperture: sealed translucent crimson lattice veil + 3 concentric Voice Sigil arcs + open portal halo.
  const veilGeo = new T.CircleGeometry(4.42, 48);
  const veilMat = new T.MeshBasicMaterial({ color: 0x8e2438, transparent: true, opacity: 0.44, side: T.DoubleSide, depthWrite: false });
  ownedGeos.push(veilGeo); ownedMats.push(veilMat);
  const veilMesh = new T.Mesh(veilGeo, veilMat);
  veilMesh.name = 'M16_GateSeal_Veil';
  veilMesh.position.set(...M16_GATE_CENTER);
  group.add(veilMesh);

  const portalRimGeo = new T.TorusGeometry(4.42, 0.14, 10, 56);
  const portalRimMat = new T.MeshBasicMaterial({ color: 0x9e3448, transparent: true, opacity: 0.85 });
  ownedGeos.push(portalRimGeo); ownedMats.push(portalRimMat);
  const portalRim = new T.Mesh(portalRimGeo, portalRimMat);
  portalRim.name = 'M16_Portal_Rim';
  portalRim.position.set(...M16_GATE_CENTER);
  group.add(portalRim);

  // 3 concentric diegetic sigil arcs inside the gate face — directly visualize which voices are locked!
  const voiceSigils = M16_SEALS.map((seal, i) => {
    const r = 3.55 - i * 0.72;
    const sg = new T.TorusGeometry(r, 0.08, 8, 48);
    const sm = new T.MeshBasicMaterial({ color: 0xa8384a, transparent: true, opacity: 0.55, depthWrite: false });
    ownedGeos.push(sg); ownedMats.push(sm);
    const mesh = new T.Mesh(sg, sm);
    mesh.name = `M16_GateSigil_${seal.id}`;
    mesh.position.set(M16_GATE_CENTER[0], M16_GATE_CENTER[1], M16_GATE_CENTER[2] + 0.08 + i * 0.04);
    group.add(mesh);
    return { seal, mesh, mat: sm, baseR: r };
  });

  // Exit threshold disc on Walk_05 beyond the open gate.
  const exitRingGeo = new T.RingGeometry(0.95, 1.45, 36);
  exitRingGeo.rotateX(-Math.PI / 2);
  const exitRingMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false });
  ownedGeos.push(exitRingGeo); ownedMats.push(exitRingMat);
  const exitRing = new T.Mesh(exitRingGeo, exitRingMat);
  exitRing.name = 'M16_Exit_Threshold';
  exitRing.position.set(M16_EXIT[0], M16_EXIT[1] + 0.04, M16_EXIT[2]);
  group.add(exitRing);

  // Optional quiet Astronomer witness standing respectfully to the right of Walk_05 beyond the gate.
  let actor = null, mixer = null, idleAction = null, gestureAction = null, gesturePlayed = false,gestureFinish=null;
  const clonedSkeletons=new Set();
  const releaseSkeletons=()=>{for(const sk of clonedSkeletons)try{sk.dispose();}catch{}clonedSkeletons.clear();};
  let forceOpen=false,visualBroken=false;
  if (prepared.actor) {
    try {
      actor = cloneSkeleton(prepared.actor);
      actor.traverse(o=>{if(o.skeleton)clonedSkeletons.add(o.skeleton);});
      actor.name = 'M16_Astronomer_Witness';
      actor.position.set(...M16_ASTRONOMER_POS);
      actor.rotation.y = Math.PI * 0.90; // Face Verrin approaching from +Z, slightly angled inward.
      group.add(actor);
      if (prepared.actorIdle) {
        mixer = new T.AnimationMixer(actor);
        idleAction = mixer.clipAction(prepared.actorIdle);
        idleAction.play();
        if (prepared.actorGesture) {
          gestureAction = mixer.clipAction(prepared.actorGesture);
          gestureAction.setLoop(T.LoopOnce, 1);
          gestureAction.clampWhenFinished = false;
        }
      }
    } catch {
      if (actor) group.remove(actor);
      releaseSkeletons();actor = null; mixer = null;
    }
  }

  function applyVisuals(time = 0) {
    const vs = forceOpen?{...flow.visualState(),gateOpen:true,bypassed:true,ringAngles:[0,0,0],apertureOpen:1}:flow.visualState();
    const pulse = vs.reducedMotion ? 1 : (0.86 + 0.14 * Math.sin(time * 3.0));

    // Align the three monumental rings around Z.
    for (let i = 0; i < 3; i++) {
      ringPivots[i].rotation.z = vs.ringAngles[i];
    }

    // Update seals + pillar collars + spires.
    for (const sv of sealVisuals) {
      const aligned = vs.voices[sv.seal.index];
      const prog = Math.min(1, vs.dwell[sv.seal.index] / M16_DWELL_SECONDS);
      if (aligned) {
        sv.ringMat.color.copy(sv.bright);
        sv.ringMat.opacity = 0.95;
        sv.coreMat.color.copy(sv.bright);
        sv.coreMat.opacity = 0.34;
        sv.collarMat.color.copy(sv.bright);
        sv.collarMat.opacity = 0.95;
        sv.spire.visible = false;
        sv.progressMat.opacity = 0;
      } else {
        sv.ringMat.color.copy(SEAL_DIM).lerp(sv.bright, prog * 0.8 + (vs.bypassed ? 0.5 : 0));
        sv.ringMat.opacity = 0.72 * pulse;
        sv.coreMat.color.copy(sv.ringMat.color);
        sv.coreMat.opacity = 0.12 + prog * 0.25;
        sv.collarMat.color.copy(SEAL_DIM);
        sv.collarMat.opacity = 0.45;
        sv.spire.visible = !vs.gateOpen;
        sv.spireMat.opacity = (0.14 + prog * 0.22) * pulse;
        sv.progressMat.opacity = prog > 0.01 ? 0.85 : 0;
        const sc = 0.85 + prog * 0.22;
        sv.progressMesh.scale.set(sc, 1, sc);
      }
    }

    // Readable bridge filament progression.
    const nextIdx = vs.voices.findIndex(v => !v);
    for (const pm of pathMats) {
      if (vs.gateOpen) {
        pm.m.color.setHex(0xffe6a3);
        pm.m.opacity = 0.78;
      } else if (pm.seg.stage < (nextIdx === -1 ? 3 : nextIdx)) {
        pm.m.opacity = 0.65;
      } else if (pm.seg.stage === nextIdx) {
        pm.m.opacity = 0.72 * pulse;
      } else {
        pm.m.opacity = 0.10;
      }
    }

    // Gate aperture veil & concentric voice sigils.
    const ap = vs.apertureOpen;
    veilMesh.visible = ap < 0.99;
    veilMat.opacity = (1 - ap) * 0.46;
    const vsScale = 1 + ap * 0.28;
    veilMesh.scale.set(vsScale, vsScale, 1);

    const rimTarget = vs.gateOpen ? 0xfff0b8 : 0xb53c4f;
    portalRimMat.color.setHex(rimTarget);
    portalRimMat.opacity = vs.gateOpen ? 0.95 : 0.72 * pulse;

    for (const sg of voiceSigils) {
      const done = vs.voices[sg.seal.index] || vs.bypassed;
      sg.mat.color.setHex(done ? sg.seal.color : 0xb5384b);
      sg.mat.opacity = done ? Math.max(0, (1 - ap) * 0.85 + 0.18) : 0.55 * pulse;
      const expand = 1 + ap * 0.18;
      sg.mesh.scale.set(expand, expand, 1);
      sg.mesh.visible = ap < 0.99 || !vs.gateOpen;
    }

    gateGlow.color.setHex(vs.gateOpen ? 0xffe3a0 : 0xff7e60);
    gateGlow.intensity = vs.gateOpen ? 46 : (22 + vs.voices.filter(Boolean).length * 6);
    exitRingMat.opacity = vs.gateOpen ? 0.9 * pulse : 0.18;

    // Trigger one quiet welcoming gesture on the Astronomer when the gate opens.
    if (vs.gateOpen && !gesturePlayed && gestureAction && idleAction && !vs.reducedMotion) {
      gesturePlayed = true;
      gestureAction.reset().fadeIn(0.25).play();
      const onFinish = ev => {
        if (ev.action === gestureAction) {
          mixer.removeEventListener('finished', onFinish);gestureFinish=null;
          idleAction.reset().fadeIn(0.35).play();
        }
      };
      gestureFinish=onFinish;mixer.addEventListener('finished', onFinish);
    }
  }

  scene.add(group);
  applyVisuals(0);

  let disposed = false;
  let elapsed = 0;

  // Conservative camera AABB list (permanent side jambs + pillars, never blocks open portal center).
  const cameraBoxes = [...w.barriers];

  const world = {
    isM16LastGate: true,
    m16OptionalActive: true,
    group,
    pal: M16_PAL,
    sourcePal,
    skyInfo: M16_PAL,
    stats: prepared.stats,
    spawn: M16_SPAWN.slice(),
    legacyTarget: M16_EXIT.slice(),
    get target() { return world.m16OptionalActive ? flow.objective().target : world.legacyTarget; },
    circles: [],
    boxes: cameraBoxes,
    platforms: [],
    breakables: [],
    barrels: [],
    boostPads: [],
    gravPads: [],
    rumbleStrips: [],
    beacons: [],
    nav: null,
    relay: null,
    astronomerPresent: !!actor,
    lastGateFlow: flow,
    groundHeight: (x, z, feet) => m16GroundHeight(w, x, z, feet),
    resolveXZ: (pos, r, y) => resolveM16XZ(w, pos, r, y, world.m16OptionalActive&&!flow.gateOpen),
    needsRecovery: pos => needsM16Recovery(pos),
    reachedObjective: (pos, grounded) => {
      if (!world.m16OptionalActive) return !!grounded && Math.hypot(pos.x - M16_EXIT[0], pos.z - M16_EXIT[2]) < 2.0 && Math.abs(pos.y - M16_EXIT[1]) <= 0.4;
      return flow.allowStockReach(pos, grounded);
    },
    carryoverPosition: i => {
      const x = M16_SPAWN[0] + ((i % 3) - 1) * 0.35;
      const z = M16_SPAWN[2] + Math.min(Math.floor(i / 3), 3) * 0.22;
      return [x, m16GroundHeight(w, x, z, M16_SPAWN[1]) + 0.7, z];
    },
    m16Objective: () => flow.objective(),
    m16Prompt: h => flow.prompt(h),
    applyM16Input: (inp, h) => flow.input(inp, h),
    updateM16: (dt, h) => {
      flow.tick(dt, h);
      if (mixer && !flow.paused) mixer.update(Math.max(0, Math.min(dt, 0.1)));
    },
    recoverM16: () => flow.recover(),
    resetM16: () => { forceOpen=false;visualBroken=false;gesturePlayed=false;if(gestureFinish){mixer?.removeEventListener('finished',gestureFinish);gestureFinish=null;}gestureAction?.stop();idleAction?.reset().play();flow.reset();applyVisuals(elapsed); },
    snapshotM16: () => flow.snapshot(),
    drainM16Events: () => flow.drainEvents(),
    disableM16: () => {
      world.m16OptionalActive = false;forceOpen=true;
      try { flow.bypass('fallback'); } catch {}
      try{applyVisuals(elapsed);}catch{visualBroken=true;veilMesh.visible=false;}
    },
    setGravPads() {},
    setBeacon() {},
    setReflections() {},
    removeRelay() {},
    createRelay() { throw Error('M16 Last Gate is noncombat exploration'); },
    spawnPoints() { return []; },
    update(dt = 0) {
      if (disposed) return;
      if (!flow.paused) elapsed += Math.max(0, Math.min(dt, 0.1));
      if(!visualBroken)try{applyVisuals(elapsed);}catch{world.disableM16();}
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try { if (mixer) {if(gestureFinish)mixer.removeEventListener('finished',gestureFinish);mixer.stopAllAction();if(actor)mixer.uncacheRoot(actor);} } catch {}
      mixer = null;releaseSkeletons();
      try { scene.remove(group); } catch {}
      // Dispose ONLY adapter-owned geometries/materials; never touch shared GLB template resources.
      for (const g of ownedGeos) { try { g.dispose(); } catch {} }
      for (const m of ownedMats) { try { m.dispose(); } catch {} }
      ownedGeos.length = 0;
      ownedMats.length = 0;
      // SkyDome geometry/material created inside makeSkyDome are owned here too.
      const sky = group.getObjectByName('M16_HollowRift_SkyDome');
      if (sky) {
        try { sky.geometry?.dispose?.(); sky.material?.dispose?.(); } catch {}
      }
    },
  };

  return world;
}
