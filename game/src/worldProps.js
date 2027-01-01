// Compact authored production world props, fleet flybys, capital skyline ships,
// and encounter landmarks (~1.25 MB total). Shipped directly from production/assets/
// by tools/build-game.mjs with SHA-256 verification and graceful procedural fallback.
import * as T from 'three';

export const WORLD_PROP_MANIFEST = Object.freeze({
  Firewing: Object.freeze({
    file: 'Firewing_base_v001.glb',
    dir: 'production/assets/Small_Fleet_Vehicle_Base_v001',
    bytes: 60612,
    sha256: 'a7b3f5f26d67e80111738a30dd54474537e3db6f7a5fc84e6b14f7bb8df8fc55',
    kind: 'flyby',
    targetSize: 5.5,
  }),
  Nightjar: Object.freeze({
    file: 'Nightjar_base_v001.glb',
    dir: 'production/assets/Small_Fleet_Vehicle_Base_v001',
    bytes: 61820,
    sha256: '3d04da89dee181afd6677841bb91f1fc66217ab82da2eda2055c4fbf18178ef8',
    kind: 'flyby',
    targetSize: 5.8,
  }),
  Wisp: Object.freeze({
    file: 'Wisp_base_v001.glb',
    dir: 'production/assets/Small_Fleet_Vehicle_Base_v001',
    bytes: 27584,
    sha256: '81484454e6fd7fca7a9581bf548885663cd76f87f5bcdf0db470c19c5eb2cf9a',
    kind: 'flyby',
    targetSize: 4.2,
  }),
  AegisOne: Object.freeze({
    file: 'Aegis_One_Base.glb',
    dir: 'production/assets/Aegis_NullVeil_Entity_Bases_v001',
    bytes: 180968,
    sha256: 'c4c627a9f59b8a0973c86541a59118b8d9ac6c0dbc64a593bbd1370cf16a4006',
    kind: 'skyline',
    targetSize: 38,
  }),
  NullVeilCarrier: Object.freeze({
    file: 'Null_Veil_Carrier_Base.glb',
    dir: 'production/assets/Aegis_NullVeil_Entity_Bases_v001',
    bytes: 162388,
    sha256: '773503a4a8d4a1a8df56d15e1c1a140c7a5959f5d3633c2c325550bdcde2c41f',
    kind: 'skyline',
    targetSize: 46,
  }),
  Bulwark: Object.freeze({
    file: 'Bulwark_ArtBase_v001.glb',
    dir: 'production/assets/Shattered_Orbit_Large_Fleet_Visual_Bases_v001',
    bytes: 115632,
    sha256: 'ba095c3cbbb3d024648e7b28bd78c0a315c406938441165561c81158776f55e0',
    kind: 'skyline',
    targetSize: 34,
  }),
  Dreadnought: Object.freeze({
    file: 'Dreadnought_ArtBase_v001.glb',
    dir: 'production/assets/Shattered_Orbit_Large_Fleet_Visual_Bases_v001',
    bytes: 222956,
    sha256: '28d6c2654fdbd390250c2a228cfa857fc9c429e46a9daeed28c75e2ecc8fcf38',
    kind: 'skyline',
    targetSize: 48,
  }),
  ArchiveDataSeal: Object.freeze({
    file: 'P_ArchiveDataSeal.glb',
    dir: 'production/assets/Shattered_Orbit_Story_Props_Base_v001',
    bytes: 12816,
    sha256: '26abf61606b4d8becfd82aa2d83b99ef46bfd7da4f77b0ad3567e87e906fe467',
    kind: 'prop',
    targetSize: 1.4,
  }),
  BrokenRing: Object.freeze({
    file: 'P_BrokenRingHandheld.glb',
    dir: 'production/assets/Shattered_Orbit_Story_Props_Base_v001',
    bytes: 10608,
    sha256: '7498e5892d2f046fe03cfeaf64ac2de0eb54253ddd452a8657700f57c6e70975',
    kind: 'prop',
    targetSize: 1.3,
  }),
  CopperCompass: Object.freeze({
    file: 'P_CopperCompass.glb',
    dir: 'production/assets/Shattered_Orbit_Story_Props_Base_v001',
    bytes: 87744,
    sha256: '87d9b613cd8a94eb1eb1416ebebf72fcfa7a0268cfb1965a66d06178ff8b2324',
    kind: 'prop',
    targetSize: 1.4,
  }),
  ThreeRoadsFlag: Object.freeze({
    file: 'P_ThreeRoadsFlag.glb',
    dir: 'production/assets/Shattered_Orbit_Story_Props_Base_v001',
    bytes: 21084,
    sha256: '82468329a165da0f2e620a9c67d9035f493c3f3af268f7407d9a87ac5f0709d4',
    kind: 'prop',
    targetSize: 3.4,
  }),
  HollowChoirObstruction: Object.freeze({
    file: 'Hollow_Choir_Obstruction_Base.glb',
    dir: 'production/assets/Encounter_Mechanisms_Environment_Bases_v001',
    bytes: 132916,
    sha256: '858f751465098ccc5a5acd1d70eb07efb4f1fefb3289129d894ffd131c69f3c6',
    kind: 'landmark',
    targetSize: 6.5,
  }),
  RoadkeeperObstruction: Object.freeze({
    file: 'Roadkeeper_Bridge_Obstruction_Base.glb',
    dir: 'production/assets/Encounter_Mechanisms_Environment_Bases_v001',
    bytes: 58564,
    sha256: '3e66d2d9f907fa4cf4c9c4f2388d285df0799930ebeca3c626ea50847c77a713',
    kind: 'landmark',
    targetSize: 6.0,
  }),
  ValeAnomaly: Object.freeze({
    file: 'Vale_Anomaly_Base.glb',
    dir: 'production/assets/Encounter_Mechanisms_Environment_Bases_v001',
    bytes: 57368,
    sha256: 'f4aa0cee3408c2f83678111a2dea730ba45a3bd9dc3d16d2cf0d756ddea36d66',
    kind: 'landmark',
    targetSize: 5.5,
  }),
  ResonanceCrystal: Object.freeze({
    file: 'resonance_crystal_assembly.glb',
    dir: 'production/assets/Shattered_Orbit_Relay_Anomaly_Resonance_Base_v001',
    bytes: 92660,
    sha256: '2fc76df4b425eb09c6fcd83cbd4eab03d0c12b211a0dbc8de728b80af494f173',
    kind: 'landmark',
    targetSize: 4.4,
  }),
});

// Per-chapter authored prop/skyline assignments (M01..M18, 0-indexed).
export const CHAPTER_PROP_SETS = Object.freeze([
  ['Firewing', 'AegisOne', 'ArchiveDataSeal'],          // M01
  ['Nightjar', 'Bulwark', 'ThreeRoadsFlag'],            // M02
  ['Wisp', 'Dreadnought', 'CopperCompass'],             // M03
  ['Firewing', 'AegisOne', 'ResonanceCrystal'],         // M04
  ['Nightjar', 'NullVeilCarrier', 'ArchiveDataSeal'],   // M05
  ['Wisp', 'Bulwark', 'ThreeRoadsFlag'],                // M06
  ['Firewing', 'NullVeilCarrier', 'ResonanceCrystal'],  // M07
  ['Nightjar', 'Dreadnought', 'BrokenRing'],            // M08
  ['Wisp', 'AegisOne', 'CopperCompass'],                // M09
  ['Firewing', 'Bulwark', 'ThreeRoadsFlag'],            // M10
  ['Nightjar', 'Dreadnought', 'ResonanceCrystal'],      // M11
  ['Wisp', 'AegisOne', 'ThreeRoadsFlag'],               // M12
  ['Firewing', 'NullVeilCarrier', 'CopperCompass'],     // M13
  ['Nightjar', 'Dreadnought', 'HollowChoirObstruction'],// M14
  ['Wisp', 'Bulwark', 'RoadkeeperObstruction'],         // M15
  ['Firewing', 'NullVeilCarrier', 'HollowChoirObstruction'], // M16
  ['Nightjar', 'Dreadnought', 'ValeAnomaly'],           // M17
  ['Wisp', 'AegisOne', 'BrokenRing'],                   // M18
]);

export function propsForChapter(missionIdx) {
  const idx = Number.isInteger(missionIdx) ? Math.max(0, Math.min(CHAPTER_PROP_SETS.length - 1, missionIdx)) : 0;
  return CHAPTER_PROP_SETS[idx];
}

// Scale and ground an imported GLB scene cleanly around its footprint center.
export function normalizeProp(src, targetSize = 2) {
  if (!src) return null;
  const wrap = new T.Group();
  const clone = src.clone(true);
  clone.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(clone);
  const size = new T.Vector3();
  const center = new T.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const sc = targetSize / maxDim;
  clone.scale.setScalar(sc);
  clone.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);
  clone.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
      if (o.material) o.material = o.material.clone ? o.material.clone() : o.material;
    }
  });
  wrap.add(clone);
  wrap.userData.propNormalized = true;
  return wrap;
}

export function disposeProp(obj) {
  if (!obj) return;
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  obj.traverse?.((o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        mats.add(m);
        if (m.map) texs.add(m.map);
      }
    }
  });
  geos.forEach((g) => g.dispose?.());
  texs.forEach((t) => t.dispose?.());
  mats.forEach((m) => m.dispose?.());
  obj.removeFromParent?.();
}

export async function loadWorldProp(key, loader, basePath = './') {
  const entry = WORLD_PROP_MANIFEST[key];
  if (!entry || !loader?.loadAsync) return null;
  try {
    const gltf = await loader.loadAsync(basePath + entry.file);
    if (!gltf?.scene) return null;
    gltf.scene.name = `WorldProp:${key}`;
    return normalizeProp(gltf.scene, entry.targetSize);
  } catch (_) {
    return null;
  }
}
