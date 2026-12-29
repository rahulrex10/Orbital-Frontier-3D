/**
 * M17 ("When the Sky Falls In") — Collision-backed evacuation/escape route
 * and chapter transition (M17 -> M18: "The Last Road").
 *
 * Explicit optional preview flag: ?m17Escape=1 (default OFF; preset OFF).
 * Leaves stock campaign result, save, score, rewards and ?m17Incursion=1 untouched.
 *
 * Uses existing original Shattered Orbit assets:
 * - m17_vale_prime_scene.glb (296 static meshes batched to 10 draw calls + 45 dynamic)
 * - m17_vale_prime_collisions.glb (45 exact collision proxy meshes -> 8 contiguous decks)
 * - Optional Kestrel_base_v001.glb, m05_shuttle.glb, Verrin_v002_PosePreview.glb (fallback-safe)
 */
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { orbitStep, cameraRelative, orbitWanted } from './groundOrbit.js';
import { SOURCE } from './prototypes/encounter/final/encounter_state.mjs';
import { HUMAN_ASSETS } from './verrinHumanFamily.js';

export const M17_ESCAPE_FLAG = 'm17Escape';
export const M17_MISSION_INDEX = 16;
export const M17_FINAL_PHASE_INDEX = 3;
export const FIXED_DT = 1 / 120;
export const MAX_FRAME_DT = 0.1;
export const PLAYER_RADIUS = 0.42;
export const WALK_SPEED = 4.2;
export const SPRINT_SPEED = 6.3;
export const EXIT_DWELL_SEC = 0.55;
export const TRANSITION_SEC = 2.8;

export const M17_ESCAPE_ASSETS = Object.freeze({
  scene: Object.freeze({
    name: 'm17_vale_prime_scene.glb',
    bytes: 347076,
    sha256: '0968463c3cd06a566245beba38102543ea2cf8ecfc084e338212bb564fb50ccb',
    required: true,
  }),
  collisions: Object.freeze({
    name: 'm17_vale_prime_collisions.glb',
    bytes: 108732,
    sha256: '6013e235d76d5e9175760322590589e683f5531fb2230fb1790e6c17b21d64be',
    required: true,
  }),
  verrin: Object.freeze({
    name: 'Verrin_v002_PosePreview.glb',
    bytes: 4965708,
    sha256: 'e1847f8311f88521f58d7c518093ac295e67d8220cf5880ad0108a09272cc9fc',
    required: false,
  }),
  kestrel: Object.freeze({
    name: 'Kestrel_base_v001.glb',
    bytes: 44844,
    sha256: 'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4',
    required: false,
  }),
  shuttle: Object.freeze({
    name: 'm05_shuttle.glb',
    bytes: 99108,
    sha256: '74f21c1ff5e12622f9761653f22f077eaa46a9c5d3d8bd0e31de208a21c80dcf',
    required: false,
  }),
});

export const M17_SPAWN = Object.freeze([4.25, 2.0, 19.2]);
export const M17_EXIT_POS = Object.freeze([4.25, 2.0, -24.8]);
export const M17_EXIT_RADIUS = 1.45;
export const M17_KESTREL_POS = Object.freeze([1.8, 3.85, -36.5]);
export const M17_SHUTTLE_POS = Object.freeze([5.4, 5.1, -34.4]);

export const M17_RELAYS = Object.freeze([
  Object.freeze({
    id: 'survey-relay',
    index: 0,
    label: 'North Shield Relay',
    teamLabel: 'Survey Team Cleared',
    dialogue: 'Cael: "North node is gone." · Verrin: "Switch to the spare road."',
    pos: Object.freeze([5.25, 2.0, 6.2]),
    interactRadius: 2.35,
    checkpoint: Object.freeze([4.25, 2.0, 7.6]),
    gateZ: 3.1,
    guideStartZ: 19.2,
    guideEndZ: 3.1,
    beaconIndex: 1,
  }),
  Object.freeze({
    id: 'maintenance-relay',
    index: 1,
    label: 'Maintenance Spare Relay',
    teamLabel: 'Maintenance Team Cleared',
    dialogue: 'Lira: "Last shuttle rising." · Verrin: "Keep the other lanes open."',
    pos: Object.freeze([5.25, 2.0, -5.8]),
    interactRadius: 2.35,
    checkpoint: Object.freeze([4.25, 2.0, -4.4]),
    gateZ: -8.9,
    guideStartZ: 3.1,
    guideEndZ: -8.9,
    beaconIndex: 2,
  }),
  Object.freeze({
    id: 'core-lock-relay',
    index: 2,
    label: 'Shield Core Exit Lock',
    teamLabel: 'Core Ring Locked',
    dialogue: 'Lira: "Core stable. Deck is not. Get to Kestrel."',
    pos: Object.freeze([5.25, 2.0, -17.8]),
    interactRadius: 2.35,
    checkpoint: Object.freeze([4.25, 2.0, -16.4]),
    gateZ: -20.9,
    guideStartZ: -8.9,
    guideEndZ: -24.8,
    beaconIndex: 3,
  }),
]);

export const M17_CHECKPOINTS = Object.freeze([
  Object.freeze({ zMin: 15, zMax: 21.5, pos: Object.freeze([4.25, 2.0, 19.2]) }),
  Object.freeze({ zMin: 3, zMax: 15, pos: Object.freeze([4.25, 2.0, 7.6]) }),
  Object.freeze({ zMin: -9, zMax: 3, pos: Object.freeze([4.25, 2.0, -4.4]) }),
  Object.freeze({ zMin: -21, zMax: -9, pos: Object.freeze([4.25, 2.0, -16.4]) }),
  Object.freeze({ zMin: -27.5, zMax: -21, pos: Object.freeze([4.25, 2.0, -22.2]) }),
]);

const DYNAMIC_NODE_RE = /^(P_ValeCoreRingSector_|P_ValeBrokenPanel_debris_(0|2|4)$)/;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = Number.isFinite;
const EPS = 1e-6;
const STORM_BG = 0x263242;
const CLEAR_BG = 0x2b6288;
const STORM_FOG = 0x2b3b4e;
const CLEAR_FOG = 0x3b769d;

const rawBytes = x =>
  x instanceof ArrayBuffer ? new Uint8Array(x)
    : ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength)
    : null;

async function verifyAssetBytes(spec, raw, subtle) {
  const bytes = rawBytes(raw);
  if (!bytes || bytes.byteLength !== spec.bytes || !subtle) {
    throw Error(`M17 escape asset size/crypto error: ${spec.name}`);
  }
  const digest = await subtle.digest('SHA-256', bytes);
  const sha = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (sha !== spec.sha256) throw Error(`M17 escape asset SHA mismatch: ${spec.name}`);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

const bestEffort = fn => { try { fn(); } catch {} };

function disposeObjectResources(root, seen = new Set()) {
  if (!root) return;
  bestEffort(() => root.removeFromParent());
  const once = obj => { if (obj && !seen.has(obj)) { seen.add(obj); bestEffort(() => obj.dispose()); } };
  bestEffort(() => {
    root.traverse(o => {
      if (!o.isMesh) return;
      once(o.geometry);
      once(o.skeleton);
      for (const m of [o.material].flat()) {
        if (!m) continue;
        for (const v of Object.values(m)) {
          if (v?.isTexture) once(v);
        }
        once(m);
      }
    });
  });
}

export function isM17EscapeFlagOn(search) {
  return new URLSearchParams(search || '').get(M17_ESCAPE_FLAG) === '1';
}

export function hasFullM17Receipts(receipts) {
  const req = SOURCE.M17.required;
  return Array.isArray(receipts) && receipts.length === req.length && req.every((v, i) => receipts[i] === v);
}

export function canStartM17Escape(search, missionIdx, phaseIdx, assets, receipts) {
  return (
    missionIdx === M17_MISSION_INDEX &&
    phaseIdx === M17_FINAL_PHASE_INDEX &&
    isM17EscapeFlagOn(search) &&
    !!assets?.scene &&
    !!assets?.collisions &&
    hasFullM17Receipts(receipts)
  );
}

/**
 * Compile collision AABBs directly from m17_vale_prime_collisions.glb.
 * Rejects missing deck segments, gaps along the 48m corridor, or missing landmarks.
 */
export function compileM17Collisions(collisionScene) {
  if (!collisionScene?.isObject3D) throw Error('M17 collision scene invalid');
  collisionScene.updateMatrixWorld(true);
  const floors = [], barriers = [], landmarks = [];
  const box = new T.Box3();
  const seen = new Set();

  collisionScene.traverse(o => {
    if (!o.isMesh || !o.name) return;
    if (seen.has(o.name)) throw Error(`M17 duplicate collider: ${o.name}`);
    seen.add(o.name);
    box.setFromObject(o);
    if (box.isEmpty()) return;
    const entry = {
      name: o.name,
      minX: box.min.x, maxX: box.max.x,
      minY: box.min.y, maxY: box.max.y,
      minZ: box.min.z, maxZ: box.max.z,
      top: box.max.y,
      bottom: box.min.y,
    };
    if (o.name.startsWith('COL_ValeRescue_Walk_')) floors.push(entry);
    else if (
      o.name.startsWith('COL_ValeRescue_Rail_') ||
      o.name.startsWith('COL_VALE_Cliff_') ||
      o.name.startsWith('COL_VALE_BEACON_') ||
      o.name.startsWith('COL_ValeEscapeLeg_')
    ) {
      barriers.push(entry);
    } else {
      landmarks.push(entry);
    }
  });

  floors.sort((a, b) => b.maxZ - a.maxZ); // Walk_00 (+21..+15) -> Walk_07 (-21..-27)
  if (floors.length !== 8) throw Error(`M17 expected 8 walk decks, got ${floors.length}`);
  for (let i = 0; i < floors.length; i++) {
    const f = floors[i];
    if (f.name !== `COL_ValeRescue_Walk_0${i}`) throw Error(`M17 unexpected deck order: ${f.name}`);
    if (i > 0) {
      const gap = Math.abs(floors[i - 1].minZ - f.maxZ);
      if (gap > 0.02) throw Error(`M17 gap between ${floors[i - 1].name} and ${f.name}: ${gap}`);
    }
  }
  const deckMinZ = floors[floors.length - 1].minZ;
  const deckMaxZ = floors[0].maxZ;
  if (M17_SPAWN[2] > deckMaxZ - 0.5 || M17_EXIT_POS[2] < deckMinZ + 0.5) {
    throw Error('M17 spawn or exit outside verified collision span');
  }

  // Build exact dynamic surge-gate barriers aligned with the bridge rails.
  const gates = M17_RELAYS.map(r => ({
    id: r.id,
    relayIndex: r.index,
    name: `COL_M17_SurgeGate_${r.index}`,
    minX: floors[0].minX,
    maxX: floors[0].maxX,
    minY: 2.0,
    maxY: 4.2,
    minZ: r.gateZ - 0.25,
    maxZ: r.gateZ + 0.25,
    active: true,
  }));

  // Preflight dense walkability probes across the 48m corridor (gates ignored for path continuity).
  const probes = [];
  for (let z = 20.2; z >= -26.2; z -= 0.4) {
    for (const x of [3.3, 4.25, 5.2]) {
      const floor = findFloor(floors, x, z, 2.0);
      if (!floor) throw Error(`M17 preflight floor miss at (${x.toFixed(2)}, ${z.toFixed(2)})`);
      probes.push([x, floor.top, z]);
    }
  }

  return {
    floors,
    barriers,
    landmarks,
    gates,
    bounds: {
      minX: floors[0].minX,
      maxX: floors[0].maxX,
      minZ: deckMinZ,
      maxZ: deckMaxZ,
      length: deckMaxZ - deckMinZ,
      width: floors[0].maxX - floors[0].minX,
      top: floors[0].top,
    },
    probeCount: probes.length,
    exitArchGapMeters: Number(Math.max(0, deckMinZ - (-31.29)).toFixed(3)),
  };
}

export function findFloor(floors, x, z, feetY = 999) {
  let best = null;
  for (const f of floors) {
    if (f.top > feetY + 0.35) continue;
    if (x < f.minX - EPS || x > f.maxX + EPS || z < f.minZ - EPS || z > f.maxZ + EPS) continue;
    if (!best || f.top > best.top) best = f;
  }
  return best;
}

function resolveBoxXZ(pos, b, radius) {
  if (pos.y >= b.maxY - 0.04 || pos.y + 1.85 <= b.minY + 0.04) return false;
  const nx = clamp(pos.x, b.minX, b.maxX);
  const nz = clamp(pos.z, b.minZ, b.maxZ);
  const dx = pos.x - nx;
  const dz = pos.z - nz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= radius * radius) return false;
  if (d2 > EPS) {
    const d = Math.sqrt(d2);
    pos.x = nx + (dx * radius) / d;
    pos.z = nz + (dz * radius) / d;
  } else {
    const left = pos.x - b.minX;
    const right = b.maxX - pos.x;
    const back = pos.z - b.minZ;
    const front = b.maxZ - pos.z;
    const m = Math.min(left, right, back, front);
    if (m === left) pos.x = b.minX - radius;
    else if (m === right) pos.x = b.maxX + radius;
    else if (m === back) pos.z = b.minZ - radius;
    else pos.z = b.maxZ + radius;
  }
  return true;
}

export function resolveM17Barriers(world, pos, radius = PLAYER_RADIUS, activeGates = world.gates) {
  let hitGate = null;
  for (const b of world.barriers) resolveBoxXZ(pos, b, radius);
  for (const g of activeGates) {
    if (g.active && resolveBoxXZ(pos, g, radius)) hitGate = g;
  }
  return hitGate;
}

function isDynamicAncestor(node) {
  let p = node;
  while (p) {
    if (p.name && DYNAMIC_NODE_RE.test(p.name)) return true;
    p = p.parent;
  }
  return false;
}

const triCount = g => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;

/**
 * Batch static environment meshes by material signature to cut mobile draw calls
 * from 341 -> ~55 (10 static merged meshes + 45 dynamic core/debris meshes).
 * Never mutates the caller's source template.
 */
export function buildBatchedM17Visual(sourceScene) {
  const cloned = sourceScene.clone(true);
  cloned.updateMatrixWorld(true);
  const buckets = new Map();
  const removeList = [];
  let sourcePrimitives = 0, sourceTriangles = 0, dynamicPrimitives = 0, dynamicTriangles = 0;

  cloned.traverse(o => {
    if (!o.isMesh) return;
    sourcePrimitives++;
    const tc = triCount(o.geometry);
    sourceTriangles += tc;
    if (isDynamicAncestor(o)) {
      dynamicPrimitives++;
      dynamicTriangles += tc;
      return;
    }
    if (o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) {
      dynamicPrimitives++;
      dynamicTriangles += tc;
      return;
    }
    const attrs = Object.keys(o.geometry.attributes).sort().join(',');
    const key = `${o.material.uuid}|${attrs}`;
    if (!buckets.has(key)) buckets.set(key, { material: o.material, geos: [] });
    let g = o.geometry.clone();
    if (g.index) {
      const old = g;
      g = old.toNonIndexed();
      old.dispose();
    }
    g.applyMatrix4(o.matrixWorld);
    buckets.get(key).geos.push(g);
    removeList.push(o);
  });

  const batchGroup = new T.Group();
  batchGroup.name = 'M17_Static_Batched';
  const ownedGeometries = [];
  let batchedPrimitives = 0, batchedTriangles = 0;

  try {
    for (const [key, b] of buckets.entries()) {
      const merged = mergeGeometries(b.geos, false);
      b.geos.forEach(g => g.dispose());
      if (!merged) throw Error(`M17 batch merge failed for ${key}`);
      ownedGeometries.push(merged);
      const mesh = new T.Mesh(merged, b.material);
      mesh.name = `M17_Batch_${b.material.name || batchedPrimitives}`;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      batchGroup.add(mesh);
      batchedPrimitives++;
      batchedTriangles += triCount(merged);
    }
    for (const o of removeList) o.removeFromParent();
  } catch (err) {
    ownedGeometries.forEach(g => g.dispose());
    throw err;
  }

  // Group the 6 Shield Core ring segments around their shared pivot [0, 6.65, -12].
  const corePivot = new T.Group();
  corePivot.name = 'M17_CoreRingPivot';
  corePivot.position.set(0, 6.65, -12);
  cloned.add(corePivot);
  cloned.updateMatrixWorld(true);
  const coreSegments = [];
  for (let i = 0; i < 6; i++) {
    const seg = cloned.getObjectByName(`P_ValeCoreRingSector_core_${i}`);
    if (seg) { corePivot.attach(seg); coreSegments.push(seg); }
  }

  const debrisPanels = [];
  for (const name of ['P_ValeBrokenPanel_debris_0', 'P_ValeBrokenPanel_debris_2', 'P_ValeBrokenPanel_debris_4']) {
    const o = cloned.getObjectByName(name);
    if (o) debrisPanels.push({ obj: o, basePos: o.position.clone(), baseQuat: o.quaternion.clone() });
  }

  const root = new T.Group();
  root.name = 'M17_Escape_Environment';
  root.add(cloned);
  root.add(batchGroup);

  return {
    root,
    corePivot,
    coreSegments,
    debrisPanels,
    stats: {
      sourcePrimitives,
      sourceTriangles,
      staticBatchedPrimitives: batchedPrimitives,
      dynamicPrimitives,
      totalDrawCalls: batchedPrimitives + dynamicPrimitives,
      batchedTriangles,
      dynamicTriangles,
      totalTriangles: batchedTriangles + dynamicTriangles,
    },
    dispose() {
      root.removeFromParent();
      ownedGeometries.forEach(g => bestEffort(() => g.dispose()));
      root.clear();
    },
  };
}

/**
 * Load and SHA-verify all M17 escape assets. Required scene+collisions fail hard
 * so caller falls back cleanly to stock result screen. Optional actor/ships degrade safely.
 */
export async function loadM17EscapeAssets({ fetchAsset, loader, signal, human = false, subtle = globalThis.crypto?.subtle }) {
  if (!fetchAsset || !loader || !subtle) throw Error('M17 escape loader dependencies missing');
  const abort = new AbortController(), roots = new Set(), released = new Set();
  let closed = false;
  const dispose = () => {
    if (closed) return;
    closed = true;
    abort.abort();
    for (const root of roots) disposeObjectResources(root, released);
    roots.clear();
  };
  const onAbort = () => dispose();
  signal?.addEventListener('abort', onAbort, { once: true });
  if (signal?.aborted) dispose();
  const ensure = () => { if (closed || signal?.aborted) throw Error('M17 escape load cancelled'); };
  const parse = async spec => {
    ensure();
    const raw = await fetchAsset(spec.name, abort.signal);
    ensure();
    const verified = await verifyAssetBytes(spec, raw, subtle);
    ensure();
    const gltf = await loader.parseAsync(verified, '');
    if (!gltf?.scene) throw Error('M17 escape GLTF scene missing: ' + spec.name);
    if (closed || signal?.aborted) {
      disposeObjectResources(gltf.scene, released);
      throw Error('M17 escape late decode cancelled');
    }
    roots.add(gltf.scene);
    return gltf;
  };
  const optional = async spec => { try { return await parse(spec); } catch { return null; } };
  const work = async () => {
    const [sceneGltf, colGltf] = await Promise.all([
      parse(M17_ESCAPE_ASSETS.scene),
      parse(M17_ESCAPE_ASSETS.collisions),
    ]);
    ensure();
    // Selected human family is atomic: never substitute older v002/stand-in on a failed human pin.
    const [verrin, kestrel, shuttle] = await Promise.all([
      human ? parse(HUMAN_ASSETS.pose) : optional(M17_ESCAPE_ASSETS.verrin),
      optional(M17_ESCAPE_ASSETS.kestrel),
      optional(M17_ESCAPE_ASSETS.shuttle),
    ]);
    ensure();
    const world = compileM17Collisions(colGltf.scene);
    return { scene: sceneGltf.scene, collisions: colGltf.scene, world, verrin, kestrel, shuttle, human, dispose };
  };
  try {
    ensure();
    const cancelled = new Promise((_, reject) =>
      abort.signal.addEventListener('abort', () => reject(Error('M17 escape load cancelled')), { once: true }));
    return await Promise.race([work(), cancelled]);
  } catch (err) {
    dispose();
    throw err;
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
}

function makeHumanStandIn() {
  const g = new T.Group();
  g.name = 'M17_Verrin_StandIn';
  const torso = new T.Mesh(
    new T.CapsuleGeometry(0.24, 0.72, 4, 8),
    new T.MeshStandardMaterial({ color: 0xe6dac2, roughness: 0.65, metalness: 0.15 }),
  );
  torso.position.y = 0.85;
  const visor = new T.Mesh(
    new T.SphereGeometry(0.19, 10, 8),
    new T.MeshStandardMaterial({ color: 0x243f52, roughness: 0.3, metalness: 0.4 }),
  );
  visor.position.y = 1.54;
  const pack = new T.Mesh(
    new T.BoxGeometry(0.32, 0.46, 0.16),
    new T.MeshStandardMaterial({ color: 0xc28a3d, roughness: 0.55, metalness: 0.45 }),
  );
  pack.position.set(0, 1.05, 0.22);
  g.add(torso, visor, pack);
  return g;
}

function makeLandmarkStandIn(color, sx, sy, sz, name) {
  const m = new T.Mesh(
    new T.BoxGeometry(sx, sy, sz),
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.45, metalness: 0.5 }),
  );
  m.name = name;
  return m;
}

/**
 * Pure simulation + Three.js view controller for M17 collision-backed evacuation.
 * Supports desktop + mobile touch input, fixed 120Hz stepping, pause/resume,
 * safe checkpoint retry, skip, reduced motion, and deterministic teardown.
 */
export function makeM17EscapeView({ assets, reducedMotion = false, environment = null } = {}) {
  const world = assets?.world ?? compileM17Collisions(assets.collisions);
  const scene = new T.Scene();
  const bgColor = new T.Color(STORM_BG);
  const fogColor = new T.Color(STORM_FOG);
  const fog = new T.FogExp2(STORM_FOG, 0.014);
  scene.background = bgColor;
  scene.fog = fog;
  if (environment) {
    scene.environment = environment;
    scene.environmentIntensity = 0.35;
  }

  const hemi = new T.HemisphereLight(0xcbe2f2, 0x45342b, 1.85);
  const key = new T.DirectionalLight(0xffddb0, 2.35);
  key.position.set(16, 32, 18);
  const rim = new T.DirectionalLight(0x6fb8e8, 1.25);
  rim.position.set(-18, 12, -32);
  const coreLight = new T.PointLight(0xff9e44, 10, 34, 1.6);
  coreLight.position.set(0, 6.65, -12);
  const relayLight = new T.PointLight(0xffb347, 5.5, 11, 1.8);
  relayLight.position.set(M17_RELAYS[0].pos[0], M17_RELAYS[0].pos[1] + 2.0, M17_RELAYS[0].pos[2]);
  const exitLight = new T.PointLight(0x66d9ff, 2.5, 12, 1.8);
  exitLight.position.set(M17_EXIT_POS[0], M17_EXIT_POS[1] + 1.8, M17_EXIT_POS[2]);
  scene.add(hemi, key, rim, coreLight, relayLight, exitLight);

  const camera = new T.PerspectiveCamera(56, 1, 0.1, 220);
  const env = buildBatchedM17Visual(assets.scene);
  scene.add(env.root);

  // Owned runtime props (disposed cleanly without touching borrowed GLB templates).
  const ownedGeos = [];
  const ownedMats = [];
  const track = (geo, mat) => { ownedGeos.push(geo); ownedMats.push(mat); return new T.Mesh(geo, mat); };
  const fxGroup = new T.Group();
  fxGroup.name = 'M17_Escape_Landmarks_FX';
  scene.add(fxGroup);

  // Continuous amber floor guide line (3 segments matching relay progression).
  const guideStrips = M17_RELAYS.map((r, i) => {
    const len = Math.abs(r.guideStartZ - r.guideEndZ);
    const geo = new T.BoxGeometry(0.18, 0.035, len);
    const mat = new T.MeshBasicMaterial({ color: i === 0 ? 0xf5b041 : 0x5c6875 });
    const mesh = track(geo, mat);
    mesh.name = `M17_GuideLine_${i}`;
    mesh.position.set(4.25, 2.025, (r.guideStartZ + r.guideEndZ) * 0.5);
    fxGroup.add(mesh);
    return { mesh, mat };
  });

  // 3 diegetic Relay Consoles + Surge Gate barriers.
  const relayVisuals = [];
  const gateVisuals = [];
  for (const r of M17_RELAYS) {
    const g = new T.Group();
    g.name = `M17_Relay_${r.index}`;
    g.position.set(r.pos[0], r.pos[1], r.pos[2]);
    const base = track(
      new T.CylinderGeometry(0.30, 0.40, 1.32, 10),
      new T.MeshStandardMaterial({ color: 0x5c6f82, roughness: 0.55, metalness: 0.15, emissive: 0x162433, emissiveIntensity: 0.45 }),
    );
    base.position.y = 0.66;
    const collarMat = new T.MeshBasicMaterial({ color: 0xffb347 });
    const collar = track(new T.CylinderGeometry(0.34, 0.34, 0.08, 12), collarMat);
    collar.position.y = 1.05;
    const beaconGeo = new T.OctahedronGeometry(0.28, 0);
    const beaconMat = new T.MeshBasicMaterial({ color: 0xffa834 });
    const beacon = track(beaconGeo, beaconMat);
    beacon.position.y = 1.95;
    const ringGeo = new T.TorusGeometry(0.76, 0.045, 6, 20);
    const ringMat = new T.MeshBasicMaterial({ color: 0xffa834, transparent: true, opacity: 0.72 });
    const ring = track(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.05;
    g.add(base, collar, beacon, ring);
    fxGroup.add(g);
    relayVisuals.push({ group: g, beacon, beaconMat, collarMat, ring, ringMat });

    const gateGroup = new T.Group();
    gateGroup.name = `M17_SurgeGateVis_${r.index}`;
    gateGroup.position.set(4.25, 2.0, r.gateZ);
    const barMat = new T.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.7 });
    ownedMats.push(barMat);
    const barGeo = new T.BoxGeometry(3.1, 0.14, 0.14);
    ownedGeos.push(barGeo);
    for (const h of [0.65, 1.35, 2.0]) {
      const bar = new T.Mesh(barGeo, barMat);
      bar.position.y = h;
      gateGroup.add(bar);
    }
    const fieldGeo = new T.PlaneGeometry(3.1, 2.3);
    const fieldMat = new T.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false });
    const field = track(fieldGeo, fieldMat);
    field.position.y = 1.15;
    gateGroup.add(field);
    fxGroup.add(gateGroup);
    gateVisuals.push({ group: gateGroup, barMat, fieldMat });
  }

  // Verified Extraction Deck Zone Ring (sits safely on Walk_07 at z=-24.8, well before edge -27).
  const exitGroup = new T.Group();
  exitGroup.name = 'M17_ExitZone';
  exitGroup.position.set(M17_EXIT_POS[0], M17_EXIT_POS[1], M17_EXIT_POS[2]);
  const exitRingMat = new T.MeshBasicMaterial({ color: 0x66d9ff, transparent: true, opacity: 0.35 });
  const exitRing = track(new T.TorusGeometry(M17_EXIT_RADIUS, 0.08, 8, 28), exitRingMat);
  exitRing.rotation.x = Math.PI * 0.5;
  exitRing.position.y = 0.06;
  const exitPillarMat = new T.MeshBasicMaterial({ color: 0x66d9ff, transparent: true, opacity: 0.08, side: T.DoubleSide, depthWrite: false });
  const exitPillar = track(new T.CylinderGeometry(M17_EXIT_RADIUS, M17_EXIT_RADIUS, 5.5, 20, 1, true), exitPillarMat);
  exitPillar.position.y = 2.75;
  exitGroup.add(exitRing, exitPillar);
  fxGroup.add(exitGroup);

  // Boarding light-bridge tether (visual-only cue crossing the unbacked z=-27..-32 gap during exit/transition).
  const tetherMat = new T.MeshBasicMaterial({ color: 0x76e0ff, transparent: true, opacity: 0.0, side: T.DoubleSide, depthWrite: false });
  const tether = track(new T.PlaneGeometry(1.8, 9.6), tetherMat);
  tether.rotation.x = -Math.PI * 0.5;
  tether.rotation.z = Math.atan2(M17_EXIT_POS[0] - M17_KESTREL_POS[0], M17_EXIT_POS[2] - M17_KESTREL_POS[2]);
  tether.position.set((M17_EXIT_POS[0] + M17_KESTREL_POS[0]) * 0.5, 2.55, (M17_EXIT_POS[2] + M17_KESTREL_POS[2]) * 0.5);
  fxGroup.add(tether);

  // Destination Landmarks beyond the Escape Arch: Kestrel + Evacuation Shuttle.
  const kestrelBorrowed = !!assets.kestrel?.scene;
  const kestrelObj = kestrelBorrowed ? assets.kestrel.scene.clone(true) : makeLandmarkStandIn(0x7fd4ff, 2.6, 0.9, 3.8, 'M17_Kestrel_StandIn');
  kestrelObj.position.set(...M17_KESTREL_POS);
  kestrelObj.rotation.y = Math.PI * 0.28;
  kestrelObj.scale.setScalar(1.45);
  fxGroup.add(kestrelObj);

  const shuttleBorrowed = !!assets.shuttle?.scene;
  const shuttleObj = shuttleBorrowed ? assets.shuttle.scene.clone(true) : makeLandmarkStandIn(0xffcb74, 2.4, 1.2, 2.8, 'M17_Shuttle_StandIn');
  shuttleObj.position.set(...M17_SHUTTLE_POS);
  shuttleObj.rotation.y = -Math.PI * 0.25;
  shuttleObj.scale.setScalar(1.05);
  fxGroup.add(shuttleObj);

  // Player avatar (borrowed Verrin rig cloned with SkeletonUtils so bones track world transform properly).
  let actor, mixer = null, idleAct = null, walkAct = null, activeAct = null, actorBorrowed = false;
  const clonedSkeletons = [];
  if (assets.verrin?.scene) {
    actor = cloneSkinned(assets.verrin.scene);
    actorBorrowed = true;
    actor.traverse(o => { if (o.isSkinnedMesh && o.skeleton && !clonedSkeletons.includes(o.skeleton)) clonedSkeletons.push(o.skeleton); });
    for (const n of ['Helmet', 'Sidearm', 'Sabre']) {
      const o = actor.getObjectByName(n);
      if (o) o.visible = false;
    }
    for (const n of ['Crown', 'Unmasked']) {
      const o = actor.getObjectByName(n);
      if (o) o.visible = true;
    }
    const clips = assets.verrin.animations || [];
    const idleClip = clips.find(c => c.name === 'Idle');
    const walkClip = clips.find(c => c.name === 'Walk');
    if (idleClip || walkClip) {
      mixer = new T.AnimationMixer(actor);
      if (idleClip) idleAct = mixer.clipAction(idleClip);
      if (walkClip) walkAct = mixer.clipAction(walkClip);
      activeAct = idleAct || walkAct;
      activeAct?.play();
    }
  } else {
    actor = makeHumanStandIn();
  }
  actor.name = 'M17_Escape_Verrin';
  actor.position.set(...M17_SPAWN);
  actor.rotation.y = 0;
  scene.add(actor);

  const ray = new T.Raycaster();
  const focusVec = new T.Vector3();
  const tmpDir = new T.Vector3();
  const stormBgColor = new T.Color(STORM_BG);
  const clearBgColor = new T.Color(CLEAR_BG);
  const stormFogColor = new T.Color(STORM_FOG);
  const clearFogColor = new T.Color(CLEAR_FOG);
  const coreStormColor = new T.Color(0xff9e44);
  const coreClearColor = new T.Color(0x6bd4ff);

  let disposed = false;
  const pose = (snap, aspect = 1, dt = 0, moving = false, isReduced = reducedMotion) => {
    if (disposed) return;
    camera.aspect = aspect > 0 ? aspect : 1;
    camera.updateProjectionMatrix();

    actor.position.set(snap.position[0], snap.position[1], snap.position[2]);
    actor.rotation.y = snap.yaw;

    const targetAct = moving ? (walkAct || idleAct) : idleAct;
    if (mixer && targetAct && targetAct !== activeAct) {
      activeAct?.stop();
      targetAct.reset().play();
      activeAct = targetAct;
    }
    if (mixer && dt > 0 && !snap.paused) mixer.update(Math.min(dt, MAX_FRAME_DT));

    const clearedCount = snap.relays.filter(Boolean).length;
    const skyT = snap.stage === 'transition' || snap.stage === 'complete'
      ? Math.min(1, 0.72 + snap.transitionT / TRANSITION_SEC * 0.28)
      : clearedCount / M17_RELAYS.length * 0.72;

    bgColor.copy(stormBgColor).lerp(clearBgColor, skyT);
    fogColor.copy(stormFogColor).lerp(clearFogColor, skyT);
    fog.color.copy(fogColor);
    fog.density = 0.014 - skyT * 0.0045;
    coreLight.color.copy(coreStormColor).lerp(coreClearColor, skyT);
    coreLight.intensity = 9.5 + skyT * 5.0;

    // Rotate core ring smoothly into upright resonant alignment.
    const ringTarget = clearedCount * (Math.PI / 6);
    env.corePivot.rotation.z = isReduced ? ringTarget : env.corePivot.rotation.z + (ringTarget - env.corePivot.rotation.z) * Math.min(1, Math.max(dt, 0.016) * 5);

    // Subtle upward-falling sky debris motion (static under reduced motion).
    const pulse = isReduced ? 0 : Math.sin(snap.elapsed * 1.45);
    env.debrisPanels.forEach((d, i) => {
      d.obj.position.copy(d.basePos);
      d.obj.quaternion.copy(d.baseQuat);
      if (!isReduced && snap.stage === 'escape') {
        d.obj.position.y += (0.28 + i * 0.1) * (1 + pulse * 0.35) * (1 - skyT * 0.65);
      }
    });

    // Update relay pillars, surge gates, and floor guide segments.
    M17_RELAYS.forEach((r, i) => {
      const done = snap.relays[i];
      const isNext = !done && i === clearedCount;
      const rv = relayVisuals[i];
      const stateHex = done ? 0x67e0ff : isNext ? 0xffb347 : 0x7c8a99;
      rv.beaconMat.color.setHex(stateHex);
      rv.collarMat.color.setHex(stateHex);
      rv.ringMat.color.setHex(done ? 0x67e0ff : isNext ? 0xffb347 : 0x5c6875);
      rv.ringMat.opacity = done ? 0.55 : isNext ? (isReduced ? 0.85 : 0.65 + 0.25 * Math.sin(snap.elapsed * 4)) : 0.3;
      rv.beacon.position.y = 1.95 + (isReduced ? 0 : Math.sin(snap.elapsed * 2.5 + i) * 0.12);
      rv.beacon.rotation.y = isReduced ? 0 : snap.elapsed * 1.2 + i;

      const gv = gateVisuals[i];
      gv.group.visible = !done;
      if (!done) {
        gv.fieldMat.opacity = isReduced ? 0.18 : 0.14 + 0.08 * Math.sin(snap.elapsed * 5 + i);
      }

      const gs = guideStrips[i];
      gs.mat.color.setHex(done ? 0x67e0ff : isNext ? 0xffb347 : 0x525e6b);
    });

    // Exit zone + boarding tether cues.
    const exitReady = clearedCount === M17_RELAYS.length;
    const activeRelay = M17_RELAYS[clearedCount];
    if (activeRelay) {
      relayLight.position.set(activeRelay.pos[0], activeRelay.pos[1] + 2.0, activeRelay.pos[2]);
      relayLight.intensity = isReduced ? 5.5 : 4.8 + 1.2 * Math.sin(snap.elapsed * 4);
    } else {
      relayLight.intensity = 0;
    }
    exitLight.intensity = exitReady ? (isReduced ? 7.0 : 6.0 + 1.8 * Math.sin(snap.elapsed * 3.5)) : 2.2;
    exitRingMat.color.setHex(exitReady ? 0x67f0ff : 0x6b7f91);
    exitRingMat.opacity = exitReady ? (isReduced ? 0.92 : 0.72 + 0.25 * Math.sin(snap.elapsed * 4)) : 0.25;
    exitPillarMat.opacity = exitReady ? 0.14 : 0.03;
    tetherMat.opacity = exitReady ? (snap.stage === 'transition' || snap.stage === 'complete' ? 0.52 : 0.28) : 0.0;

    // Landmarks gently hover; evacuation shuttle ascends once maintenance relay clears / transition runs.
    const hover = isReduced ? 0 : Math.sin(snap.elapsed * 1.6) * 0.16;
    kestrelObj.position.set(M17_KESTREL_POS[0], M17_KESTREL_POS[1] + hover, M17_KESTREL_POS[2]);
    const shuttleLift = snap.stage === 'transition' || snap.stage === 'complete'
      ? Math.pow(snap.transitionT / TRANSITION_SEC, 1.35) * 6.5
      : snap.relays[1] ? 1.5 : 0.0;
    shuttleObj.position.set(
      M17_SHUTTLE_POS[0] - shuttleLift * 0.12,
      M17_SHUTTLE_POS[1] + shuttleLift + hover * 0.7,
      M17_SHUTTLE_POS[2] - shuttleLift * 0.55,
    );

    if (snap.stage === 'transition' || snap.stage === 'complete') {
      // Keep camera inside open shaft walls (cliffs start at x=±7.95), framing Escape Arch, Kestrel & shuttle!
      const k = isReduced ? 1 : Math.min(1, snap.transitionT / 1.4);
      camera.position.set(4.15 - k * 1.25, 4.9 + k * 1.45, -18.2 - k * 2.4);
      camera.lookAt(2.4, 3.8 + k * 0.65, -35.8);
    } else {
      focusVec.set(snap.position[0], snap.position[1] + 1.32, snap.position[2]);
      const wanted = orbitWanted(focusVec, snap.orbitYaw, snap.orbitPitch, 4.9, 0.45);
      tmpDir.copy(wanted).sub(focusVec);
      const len = tmpDir.length();
      if (len > 0.2) {
        ray.set(focusVec, tmpDir.normalize());
        ray.far = len;
        const hit = ray.intersectObject(env.root, true)[0];
        if (hit) wanted.copy(focusVec).addScaledVector(tmpDir, Math.max(1.1, hit.distance - 0.25));
      }
      if (isReduced || snap.snapCamera) camera.position.copy(wanted);
      else camera.position.lerp(wanted, 1 - Math.exp(-10 * Math.max(dt, 0.016)));
      camera.lookAt(focusVec.x, focusVec.y - 0.05, focusVec.z - 0.9);
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    bestEffort(() => mixer?.stopAllAction());
    bestEffort(() => mixer?.uncacheRoot(actor));
    bestEffort(() => env.dispose());
    clonedSkeletons.forEach(sk => bestEffort(() => sk.dispose()));
    if (!actorBorrowed) disposeObjectResources(actor);
    else bestEffort(() => actor.removeFromParent());
    bestEffort(() => kestrelObj.removeFromParent());
    bestEffort(() => shuttleObj.removeFromParent());
    if (!kestrelBorrowed) disposeObjectResources(kestrelObj);
    if (!shuttleBorrowed) disposeObjectResources(shuttleObj);
    ownedGeos.forEach(g => bestEffort(() => g.dispose()));
    ownedMats.forEach(m => bestEffort(() => m.dispose()));
    fxGroup.clear();
    scene.environment = null;
    scene.clear();
  };

  return { scene, camera, world, stats: env.stats, pose, dispose };
}

export function translateM17EscapeInput(input) {
  const has = k => input?.pressed?.has(k) ?? false;
  return {
    moveX: finite(input?.moveX) ? clamp(input.moveX, -1, 1) : 0,
    moveY: finite(input?.moveY) ? clamp(input.moveY, -1, 1) : 0,
    lookDX: finite(input?.lookDX) ? input.lookDX : 0,
    lookDY: finite(input?.lookDY) ? input.lookDY : 0,
    interact: has('confirm') || has('melee'),
    reroute: has('lock'),
    sprint: has('jump') || !!(input?.keys?.has('ControlLeft') || input?.keys?.has('ControlRight') || input?.keys?.has('Space') || input?.sprint || input?.cruise || input?.padSprint || input?.sprintHeld || input?.run),
    ...(input?.device === 'touch' ? { sprintToggle: has('jump') } : {}),
    skip: has('dash'),
    pause: has('pause'),
    held: !!(input?.firing || input?.aim || input?.heavyHeld || input?.padHeavy),
  };
}

function isNeutral(c) {
  return (
    Math.abs(c.moveX) < 0.05 &&
    Math.abs(c.moveY) < 0.05 &&
    !c.interact &&
    !c.reroute &&
    !c.sprint && !c.sprintToggle &&
    !c.skip &&
    !c.pause &&
    !c.held
  );
}

/**
 * Deterministic collision-backed M17 escape controller.
 * Independent of rendering so Node tests verify 30/60/120 Hz parity,
 * relay blocking, bypass, ledge fall recovery, pause/resume, retry, skip, and transition.
 */
export class M17EscapeController {
  constructor(world, { runId = 'm17-local', token = 1, reducedMotion = false } = {}) {
    if (!world?.floors?.length) throw Error('M17EscapeController requires compiled collision world');
    this.world = world;
    this.runId = runId;
    this.token = token;
    this.reducedMotion = !!reducedMotion;
    this.gates = world.gates.map(g => ({ ...g, active: true }));
    this.pos = new T.Vector3(...M17_SPAWN);
    this.yaw = 0;
    this.orbit = { yaw: Math.PI, pitch: -0.24 };
    this.checkpoint = new T.Vector3(...M17_SPAWN);
    this.relays = [false, false, false];
    this.stage = 'escape';
    this.paused = false;
    this.awaitNeutral = true;
    this.prevInteract = false;
    this.prevReroute = false;
    this.sprintLatched = false;
    this.acc = 0;
    this.elapsed = 0;
    this.exitDwell = 0;
    this.transitionT = 0;
    this.retryCount = 0;
    this.fallCount = 0;
    this.rerouteCount = 0;
    this.skipped = false;
    this.snapCamera = true;
    this.events = [];
    this.notice = '';
    this.noticeT = 0;
    this.lastMoving = false;
  }

  emit(key, data = {}) {
    this.events.push({ id: `M17/${this.runId}/${key}`, key, currencyDelta: 0, ...data });
  }

  drainEvents() { return this.events.splice(0); }

  pause() {
    if (this.stage === 'complete') return;
    this.paused = true;
    this.sprintLatched = false;
    this.awaitNeutral = true;
    this.acc = 0;
  }

  resume() {
    this.paused = false;
    this.awaitNeutral = true;
    this.acc = 0;
  }

  /**
   * Safe retry: restores player to last validated safe checkpoint ledge without
   * repeating S-9 Vayan or losing already-cleared relays. Pass full=true to reset run.
   */
  retry(full = false) {
    this.paused = false;
    this.sprintLatched = false;
    this.awaitNeutral = true;
    this.acc = 0;
    this.exitDwell = 0;
    this.transitionT = 0;
    this.stage = 'escape';
    this.skipped = false;
    this.orbit = { yaw: Math.PI, pitch: -0.24 };
    this.yaw = 0;
    this.snapCamera = true;
    if (full) {
      this.relays = [false, false, false];
      this.gates.forEach(g => { g.active = true; });
      this.checkpoint.set(...M17_SPAWN);
      this.pos.set(...M17_SPAWN);
      this.notice = 'Route reset to arrival ledge.';
    } else {
      this.pos.copy(this.checkpoint);
      this.notice = 'Recovered at last safe ledge.';
    }
    this.noticeT = 2.0;
    this.retryCount++;
    this.emit('retry', { full, retryCount: this.retryCount });
  }

  _clearRelay(index, viaReroute = false) {
    if (this.relays[index]) return false;
    this.relays[index] = true;
    if (this.gates[index]) this.gates[index].active = false;
    const r = M17_RELAYS[index];
    this.checkpoint.set(...r.checkpoint);
    if (viaReroute) {
      this.rerouteCount++;
      this.notice = `Spare route opened · ${r.teamLabel}`;
    } else {
      this.notice = `${r.teamLabel} · ${r.dialogue}`;
    }
    this.noticeT = 3.2;
    this.emit(`relay-${index}`, { id: r.id, viaReroute });
    if (this.relays.every(Boolean)) {
      this.emit('core-stabilized', { nextObjective: 'Reach Extraction Ring' });
    }
    return true;
  }

  _activeRelayNear(maxDist) {
    const nextIdx = this.relays.findIndex(v => !v);
    if (nextIdx < 0) return -1;
    const r = M17_RELAYS[nextIdx];
    const dist = Math.hypot(this.pos.x - r.pos[0], this.pos.z - r.pos[2]);
    return dist <= maxDist ? nextIdx : -1;
  }

  _updateCheckpoint() {
    for (const cp of M17_CHECKPOINTS) {
      if (this.pos.z >= cp.zMin && this.pos.z <= cp.zMax) {
        if (cp.pos[2] < this.checkpoint.z) {
          this.checkpoint.set(...cp.pos);
        }
      }
    }
  }

  _stepFixed(moveX, moveZ, sprint) {
    const speed = sprint ? SPRINT_SPEED : WALK_SPEED;
    const q = this.pos.clone();
    q.x += moveX * speed * FIXED_DT;
    q.z -= moveZ * speed * FIXED_DT;

    // Resolve against exact GLB barrier proxies (rails, cliffs, beacons, arch legs) + active surge gates.
    resolveM17Barriers(this.world, q, PLAYER_RADIUS, this.gates);

    // Sample verified floor beneath new position.
    const floor = findFloor(this.world.floors, q.x, q.z, q.y);
    if (!floor) {
      // Unrailed side edge stepped off -> safe fall-recovery to last verified checkpoint ledge!
      this.fallCount++;
      this.pos.copy(this.checkpoint);
      this.snapCamera = true;
      this.notice = 'Edge breach · Recovered at last safe ledge';
      this.noticeT = 2.4;
      this.emit('edge-recovery', { fallCount: this.fallCount });
      return false;
    }

    q.y = floor.top;
    const moved = q.distanceToSquared(this.pos) > 1e-10;
    this.pos.copy(q);
    if (moved && (Math.abs(moveX) > 1e-4 || Math.abs(moveZ) > 1e-4)) {
      // Verrin and stand-in face local -Z; world velocity is (moveX, -moveZ).
      this.yaw = Math.atan2(-moveX, moveZ);
    }
    this._updateCheckpoint();
    return moved;
  }

  tick(dt, rawControls = {}) {
    const c = {
      moveX: finite(rawControls.moveX) ? clamp(rawControls.moveX, -1, 1) : 0,
      moveY: finite(rawControls.moveY) ? clamp(rawControls.moveY, -1, 1) : 0,
      lookDX: finite(rawControls.lookDX) ? rawControls.lookDX : 0,
      lookDY: finite(rawControls.lookDY) ? rawControls.lookDY : 0,
      interact: !!rawControls.interact,
      reroute: !!rawControls.reroute,
      sprint: !!rawControls.sprint,
      sprintToggle: !!rawControls.sprintToggle,
      skip: !!rawControls.skip,
      pause: !!rawControls.pause,
      held: !!rawControls.held,
    };

    if (this.paused) return null;
    if (this.awaitNeutral) {
      if (isNeutral(c)) this.awaitNeutral = false;
      return null;
    }

    if (this.stage === 'complete') {
      return isNeutral(c) ? { settle: true, reason: this.skipped ? 'explicit-skip' : 'escape-complete' } : null;
    }

    if (c.skip) {
      this.skipped = true;
      this.stage = 'complete';
      this.emit('skipped');
      return isNeutral(c) ? { settle: true, reason: 'explicit-skip' } : null;
    }

    const safeDt = finite(dt) && dt > 0 ? Math.min(dt, MAX_FRAME_DT) : 0;
    this.elapsed += safeDt;
    if (this.noticeT > 0) this.noticeT = Math.max(0, this.noticeT - safeDt);

    const interactEdge = c.interact && !this.prevInteract;
    const rerouteEdge = c.reroute && !this.prevReroute;
    this.prevInteract = c.interact;
    this.prevReroute = c.reroute;

    if (this.stage === 'transition') {
      this.transitionT = Math.min(TRANSITION_SEC, this.transitionT + safeDt);
      if (this.transitionT >= TRANSITION_SEC || interactEdge) {
        this.stage = 'complete';
        this.emit('chapter-transition-complete', { nextMission: 'M18', nextTitle: 'The Last Road' });
      }
      return null;
    }

    if (c.sprintToggle) this.sprintLatched = !this.sprintLatched;
    // Orbit camera safely with player touch/mouse drag.
    if (Math.abs(c.lookDX) > 0 || Math.abs(c.lookDY) > 0) {
      this.orbit = orbitStep(this.orbit.yaw, this.orbit.pitch, c.lookDX, c.lookDY);
    }

    // Camera-relative planar move vector.
    const rel = cameraRelative(this.orbit.yaw, c.moveX, c.moveY);
    let mx = rel.x;
    let mz = -rel.z;
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; }

    let movedAny = false;
    this.acc += safeDt;
    while (this.acc + 1e-9 >= FIXED_DT) {
      this.acc = Math.max(0, this.acc - FIXED_DT);
      if (this._stepFixed(mx, mz, c.sprint || this.sprintLatched)) movedAny = true;
    }
    this.lastMoving = movedAny;
    this.snapCamera = false;

    // Relay stabilization (E / Enter / INTERACT) or accessible bypass (Q / REROUTE).
    if (interactEdge) {
      const idx = this._activeRelayNear(2.6);
      if (idx >= 0) this._clearRelay(idx, false);
    }
    if (rerouteEdge) {
      const nextIdx = this.relays.findIndex(v => !v);
      if (nextIdx >= 0) {
        const r = M17_RELAYS[nextIdx];
        const dist = Math.hypot(this.pos.x - r.pos[0], this.pos.z - r.pos[2]);
        if (dist <= 9.0) this._clearRelay(nextIdx, true);
      }
    }

    // Readable Safe Exit on verified Walk_07 deck -> triggers chapter transition!
    if (this.relays.every(Boolean)) {
      const distExit = Math.hypot(this.pos.x - M17_EXIT_POS[0], this.pos.z - M17_EXIT_POS[2]);
      if (distExit <= M17_EXIT_RADIUS) {
        this.exitDwell += safeDt;
        if (this.exitDwell >= EXIT_DWELL_SEC || interactEdge) {
          this.stage = 'transition';
          this.transitionT = 0;
          this.notice = 'VALE PRIME — SKY RESTORED · Next: M18 The Last Road';
          this.noticeT = TRANSITION_SEC;
          this.emit('safe-exit-reached', { elapsedSec: +this.elapsed.toFixed(2) });
        }
      } else {
        this.exitDwell = Math.max(0, this.exitDwell - safeDt * 0.5);
      }
    }

    return null;
  }

  snapshot() {
    const nextIdx = this.relays.findIndex(v => !v);
    const cleared = this.relays.filter(Boolean).length;
    const nearIdx = this._activeRelayNear(2.6);
    let objective = '';
    let distanceM = 0;
    if (this.stage === 'transition') {
      objective = 'VALE PRIME — SKY RESTORED · NEXT: M18 THE LAST ROAD';
    } else if (this.stage === 'complete') {
      objective = 'Chapter transition ready. Release controls to continue.';
    } else if (nextIdx >= 0) {
      const r = M17_RELAYS[nextIdx];
      distanceM = Math.max(0, Math.round(Math.hypot(this.pos.x - r.pos[0], this.pos.z - r.pos[2])));
      objective = nearIdx >= 0
        ? `▲ ${r.label} · Press E / INTERACT (or Q reroute)`
        : `Follow the amber line to ${r.label} (${distanceM}m)`;
    } else {
      distanceM = Math.max(0, Math.round(Math.hypot(this.pos.x - M17_EXIT_POS[0], this.pos.z - M17_EXIT_POS[2])));
      objective = distanceM <= 2
        ? '◆ SAFE EXIT REACHED · Hold briefly or press E to board Kestrel'
        : `Reach Extraction Ring before the Escape Arch (${distanceM}m)`;
    }

    return {
      stage: this.stage,
      paused: this.paused,
      awaitNeutral: this.awaitNeutral,
      position: [this.pos.x, this.pos.y, this.pos.z],
      yaw: this.yaw,
      orbitYaw: this.orbit.yaw,
      orbitPitch: this.orbit.pitch,
      relays: this.relays.slice(),
      clearedCount: cleared,
      totalRelays: M17_RELAYS.length,
      nearRelay: nearIdx,
      exitDwell: this.exitDwell,
      transitionT: this.transitionT,
      elapsed: this.elapsed,
      retryCount: this.retryCount,
      fallCount: this.fallCount,
      rerouteCount: this.rerouteCount,
      distanceM,
      objective,
      notice: this.noticeT > 0 ? this.notice : '',
      snapCamera: this.snapCamera,
      moving: this.lastMoving,
      sprintLatched: this.sprintLatched,
      currencyDelta: 0,
      rewardAuthority: 'stock-only',
      skipped: this.skipped,
      deckProgress: clamp((M17_SPAWN[2] - this.pos.z) / (M17_SPAWN[2] - M17_EXIT_POS[2]), 0, 1),
    };
  }
}
