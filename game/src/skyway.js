import * as T from 'three';
import { flightArchitecture } from './flightArchitecture.js';
import { Crossing } from './crossing.js';
import { mulberry, clamp } from './tuning.js';

// 5 distinct sector biome kits so no two flight chapters share the same look/assets.
const BIOMES = [
  { // 0: Sunstone Canyon Sunset
    name: 'SUNSTONE CANYON',
    horizon: 0xd99068, zenith: 0x261538, nebula: 0xffa65e,
    light: 0xffe0b2, hemiSky: 0xffdfb8, hemiGnd: 0x8f5640,
    planetTint: 0xffad66, ringColor: 0xffdba4,
    rock: 0x9b5a44, gateBase: 0xffd268, gateDone: 0x62ffe0, wellRing: 0xffaa44,
    landmark: 'SunstoneArch', landmarkColor: 0xc97b52, landmarkAccent: 0xffcc66, convoy: 'Freighter',
  },
  { // 1: Nocturne Spires Midnight
    name: 'NOCTURNE SPIRES',
    horizon: 0x3b4880, zenith: 0x090c26, nebula: 0x8c63d9,
    light: 0x9cb8ff, hemiSky: 0xaabaff, hemiGnd: 0x3d2c5a,
    planetTint: 0x7b6be6, ringColor: 0xc9b3ff,
    rock: 0x44456b, gateBase: 0xffa852, gateDone: 0x78e8ff, wellRing: 0xa57dff,
    landmark: 'NocturneSpire', landmarkColor: 0x2a2f4d, landmarkAccent: 0x9d7bff, convoy: 'Shuttle',
  },
  { // 2: Lumen Prism Nebula
    name: 'LUMEN PRISM',
    horizon: 0x2a8899, zenith: 0x041d2e, nebula: 0x38e8c8,
    light: 0xc8fff2, hemiSky: 0x9ef0ff, hemiGnd: 0x1e4a52,
    planetTint: 0x46d8c4, ringColor: 0xaef9ef,
    rock: 0x32626d, gateBase: 0x6efff0, gateDone: 0xffde6a, wellRing: 0x3fffe0,
    landmark: 'LumenPrism', landmarkColor: 0x48d6dc, landmarkAccent: 0xbefeff, convoy: 'Shuttle',
  },
  { // 3: Vale Prime Magnetic Storm
    name: 'VALE INCURSION',
    horizon: 0x2c6894, zenith: 0x07152e, nebula: 0x63d8ff,
    light: 0xd0f0ff, hemiSky: 0x8fd6ff, hemiGnd: 0x2c344c,
    planetTint: 0x4fa4d8, ringColor: 0x9ce2ff,
    rock: 0x3d4c5c, gateBase: 0x5ee6ff, gateDone: 0xffbe5e, wellRing: 0x66ccff,
    landmark: 'ValePylon', landmarkColor: 0x4a6078, landmarkAccent: 0x66e6ff, convoy: 'Freighter',
  },
  { // 4: Hollow Rift Anomaly
    name: 'HOLLOW RIFT',
    horizon: 0x8f3848, zenith: 0x160514, nebula: 0xff8c42,
    light: 0xffcfa0, hemiSky: 0xff9e80, hemiGnd: 0x421828,
    planetTint: 0xe65c4a, ringColor: 0xffc87a,
    rock: 0x5e2c36, gateBase: 0xffc252, gateDone: 0x6ef8ff, wellRing: 0xff6b52,
    landmark: 'HollowMonolith', landmarkColor: 0x331624, landmarkAccent: 0xffc84a, convoy: 'Freighter',
  },
];

// Aspect-aware vertical FOV so portrait mobile phones keep generous horizontal sightlines.
function flightFov(baseFov, aspect) {
  if (aspect >= 1) return baseFov;
  const hRad = 2 * Math.atan(Math.tan((baseFov * Math.PI) / 360) * 1.15);
  return clamp((2 * Math.atan(Math.tan(hRad / 2) / Math.max(0.42, aspect)) * 180) / Math.PI, baseFov, 90);
}

// Smooth exponentially damped chase shot, rendered by the same WebGL context as the arena.
export function skyway(assets, env, route = 0, opts = {}) {
  const sim = new Crossing(route, opts);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(58, 16 / 9, 0.1, 1500);
  const base = BIOMES[sim.biome % BIOMES.length];
  const bio = sim.sector ? { ...base, ...sim.sector.sky, name:sim.sector.name, horizon:sim.sector.horizon, zenith:sim.sector.zenith } : base;
  const random = mulberry(314 + route * 17 + sim.biome * 43);
  scene.environment = env;

  scene.background = new T.Color(bio.horizon);
  scene.fog = new T.FogExp2(bio.horizon, sim.biome === 4 ? 0.0052 : 0.0046);

  const keyLight = new T.DirectionalLight(bio.light, 3.1);
  keyLight.position.set(-4, 7, -3);
  const rimLight = new T.DirectionalLight(bio.nebula, 1.3);
  rimLight.position.set(6, -2, 4);
  scene.add(keyLight, rimLight, new T.HemisphereLight(bio.hemiSky, bio.hemiGnd, 1.65));

  const resources = [];
  const keep = (obj) => { resources.push(obj); return obj; };
  // Shared 3-step NearestFilter cel gradient texture (4-byte RGBA aligned)
  const toonGrad = keep(new T.DataTexture(
    new Uint8Array([90, 90, 90, 255, 174, 174, 174, 255, 255, 255, 255, 255]),
    3, 1, T.RGBAFormat
  ));
  toonGrad.minFilter = T.NearestFilter;
  toonGrad.magFilter = T.NearestFilter;
  toonGrad.generateMipmaps = false;
  toonGrad.needsUpdate = true;

  const mesh = (g, m, x, y, s) => {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, -s);
    scene.add(obj);
    return obj;
  };
  const cloneSafe = (name) => {
    const tpl = assets && assets[name];
    if (tpl) return tpl.clone(true);
    // Procedural fallback hull so missing GLB never crashes a flight mission.
    const g = new T.Group();
    const hull = new T.Mesh(keep(new T.ConeGeometry(1.1, 3.8, 6).rotateX(-Math.PI / 2)), keep(new T.MeshToonMaterial({ color: 0xd8dfe8, gradientMap: toonGrad })));
    const wing = new T.Mesh(keep(new T.BoxGeometry(4.2, 0.14, 1.3)), keep(new T.MeshToonMaterial({ color: bio.gateBase, gradientMap: toonGrad })));
    g.add(hull, wing);
    return g;
  };
  const model = (name, x, y, s, scale = 1) => {
    const obj = cloneSafe(name);
    obj.position.set(x, y, -s);
    obj.scale.setScalar(scale);
    scene.add(obj);
    return obj;
  };
  const plain = (color, matOpts = {}) => keep(new T.MeshBasicMaterial({ color, ...matOpts }));

  // Sky dome with biome gradient & nebula band
  const skyGeo = keep(new T.SphereGeometry(1150, 48, 32));
  const col = [];
  const cHor = new T.Color(bio.horizon), cZen = new T.Color(bio.zenith), cNeb = new T.Color(bio.nebula);
  for (let i = 0; i < skyGeo.attributes.position.count; i++) {
    const y = skyGeo.attributes.position.getY(i) / 1150;
    const x = skyGeo.attributes.position.getX(i) / 1150;
    const c = cHor.clone().lerp(cZen, 1 - Math.exp(-Math.abs(y) * 4.5));
    const neb = Math.max(0, 1 - Math.abs(y - 0.18 * x) * 4.2) * 0.28;
    c.lerp(cNeb, neb);
    col.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const dome = mesh(skyGeo, plain(0xffffff, { side: T.BackSide, vertexColors: true, fog: false }), 0, 0, 0);

  // Stars
  const starPts = [];
  for (let i = 0; i < 2400; i++) {
    starPts.push((random() - 0.5) * 1600, (random() - 0.25) * 900, -450 - random() * 450);
  }
  dome.add(new T.Points(
    keep(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(starPts, 3))),
    keep(new T.PointsMaterial({ color: bio.hemiSky, size: 1.4, fog: false }))
  ));

  // Speed streaks around camera (visible during boost or gravity slingshot)
  const streakPts = [];
  for (let i = 0; i < 140; i++) {
    const a = random() * Math.PI * 2, r = 9 + random() * 24;
    streakPts.push(Math.cos(a) * r, Math.sin(a) * r, -random() * 75);
  }
  const streakMat = keep(new T.PointsMaterial({ color: bio.gateDone, size: 0.45, transparent: true, opacity: 0, fog: false, blending: T.AdditiveBlending }));
  const streaks = new T.Points(
    keep(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(streakPts, 3))),
    streakMat
  );
  scene.add(streaks);

  // Biome planet + multi-ring system
  const planet = mesh(keep(new T.SphereGeometry(118, 56, 32)), keep(new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(bio.planetTint) } },
    vertexShader: 'varying vec3 v;void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 tint;
    void main(){
      vec3 n=normalize(v); float y=n.y-.22*n.x+.015*sin(n.x*16.)*sin(12.*n.y);
      float w=.66+.1*sin(y*62.)+.04*sin(y*280.)+.15*sin(y*16.);
      float l=max(0.,dot(n,normalize(vec3(-1.,.42,.39))));
      gl_FragColor=vec4(mix(vec3(.07,.05,.13),tint*w,l)+tint*.34*pow(1.-abs(n.z),2.),1.);
      #include <colorspace_fragment>
    }`
  })), sim.biome % 2 ? -155 : 148, 108, 430);
  dome.add(planet);
  // Keep the survey moons clear, bank toward the fracture's unringed
  // world and descend beneath the orbital station's tilted rings.
  if(sim.sector?.quiet)planet.visible=false;
  if(sim.sector&&route===10)planet.position.set(-239,152,-420);
  if(sim.sector&&route===12){
    planet.scale.setScalar(.67);
    planet.rotation.z=-1.2;
    planet.position.set(173,73,-435);
  }
  for (const [r, width, a] of [[146, 2.2, 0.56], [153, 14, 0.3], [172, 1.4, 0.75], [180, 5.5, 0.5]]) {
    if(!planet.visible||(sim.sector&&route===10))break;
    const ring = mesh(keep(new T.RingGeometry(r, r + width, 128)), plain(bio.ringColor, { side: T.DoubleSide, transparent: true, opacity: a, fog: false }), 0, 0, 0);
    ring.rotation.set(1.42, 0, 0.32 * (sim.biome % 2 ? -1 : 1), 'ZXY');
    planet.add(ring);
  }

  // Player Kestrel craft + engine glow plume
  const craft = model('Kestrel', 0, 0, 0);
  const exhaust = mesh(keep(new T.ConeGeometry(0.28, 1, 16).rotateX(Math.PI / 2).translate(0, 0, 0.5)), plain(0xffcc73, { transparent: true, opacity: 0.88, blending: T.AdditiveBlending }), 0, 0, 0);

  // Sector landmarks — 5 distinct biome architectural silhouettes (shared geo/mats)
  const landmarks = flightArchitecture(sim,opts.sectorNodes);
  for (const part of landmarks) scene.add(part);
  const lmSpinners = [];
  const lmFloaters = [];
  const span = sim.courseLen + 120;
  const lmCount = landmarks.length ? 0 : Math.min(14, Math.ceil(span / 85));
  const lmBodyMat = keep(new T.MeshToonMaterial({
    color: bio.landmarkColor,
    gradientMap: toonGrad,
    emissive: sim.biome === 2 ? 0x0b3a44 : sim.biome === 4 ? 0x260812 : 0x000000,
    emissiveIntensity: 0.45,
    transparent: sim.biome === 2,
    opacity: sim.biome === 2 ? 0.86 : 1,
  }));
  const lmTrimMat = keep(new T.MeshToonMaterial({
    color: sim.biome === 0 ? 0x8a482d : sim.biome === 3 ? 0x2c3b4c : bio.rock,
    gradientMap: toonGrad,
  }));
  const lmAccentMat = plain(bio.landmarkAccent, {
    transparent: sim.biome === 1 || sim.biome === 2,
    opacity: sim.biome === 1 || sim.biome === 2 ? 0.88 : 1,
  });

  // Pooled biome-specific geometries (max 3-4 meshes per visible landmark)
  let lmGeos;
  if (sim.biome === 0) { // Sunstone: sandstone monolith arches
    lmGeos = {
      pillar: keep(new T.CylinderGeometry(1.6, 2.7, 26, 6)),
      lintel: keep(new T.BoxGeometry(16.5, 2.8, 3.8)),
      crest: keep(new T.ConeGeometry(3.4, 5.2, 4)),
      beacon: keep(new T.BoxGeometry(11.5, 0.55, 0.65)),
    };
  } else if (sim.biome === 1) { // Nocturne: basalt needle spires + rotating data rings
    lmGeos = {
      spire: keep(new T.ConeGeometry(3.4, 34, 6)),
      plinth: keep(new T.CylinderGeometry(4.4, 5.8, 6.5, 6)),
      ringA: keep(new T.TorusGeometry(6.8, 0.22, 6, 36)),
      ringB: keep(new T.TorusGeometry(9.2, 0.16, 6, 40)),
    };
  } else if (sim.biome === 2) { // Lumen Prism: floating glass prism obelisks
    lmGeos = {
      core: keep(new T.OctahedronGeometry(4.6, 0).scale(0.85, 3.2, 0.85)),
      lower: keep(new T.ConeGeometry(2.8, 10, 4).rotateX(Math.PI)),
      shard: keep(new T.OctahedronGeometry(1.5, 0).scale(0.7, 1.9, 0.7)),
      halo: keep(new T.TorusGeometry(6.4, 0.14, 6, 24)),
    };
  } else if (sim.biome === 3) { // Vale Incursion: shattered orbital ring pylons
    lmGeos = {
      arc: keep(new T.TorusGeometry(13.5, 1.35, 6, 22, Math.PI * 0.48)),
      pylon: keep(new T.BoxGeometry(2.6, 22, 2.8)),
      strut: keep(new T.BoxGeometry(8.5, 1.2, 1.5)),
      coil: keep(new T.TorusGeometry(3.6, 0.24, 6, 24)),
    };
  } else { // Hollow Rift: molten gold rift monoliths
    lmGeos = {
      half: keep(new T.BoxGeometry(3.4, 27, 4.4)),
      riftCore: keep(new T.CylinderGeometry(0.95, 1.4, 25, 6)),
      crown: keep(new T.TetrahedronGeometry(2.8, 0)),
    };
  }

  for (let i = 0; i < lmCount; i++) {
    const g = new T.Group();
    const side = i % 2 ? 1 : -1;
    g.position.set(side * (58 + random() * 48), random() * 36 - 14, -(i * 88 + 55));
    g.scale.setScalar(1.45 + random() * 0.35);
    g.rotation.y = side * -0.54;

    if (sim.biome === 0) {
      const pL = new T.Mesh(lmGeos.pillar, lmBodyMat); pL.position.set(-5.6, 0, 0);
      const pR = new T.Mesh(lmGeos.pillar, lmBodyMat); pR.position.set(5.6, 0, 0);
      const top = new T.Mesh(lmGeos.lintel, lmTrimMat); top.position.set(0, 12.2, 0);
      const cap = new T.Mesh(lmGeos.crest, lmTrimMat); cap.position.set(0, 16.0, 0); cap.rotation.y = Math.PI / 4;
      const glow = new T.Mesh(lmGeos.beacon, lmAccentMat); glow.position.set(0, 12.2, 2.1);
      g.add(pL, pR, top, cap, glow);
    } else if (sim.biome === 1) {
      const spire = new T.Mesh(lmGeos.spire, lmBodyMat); spire.position.y = 4;
      const base = new T.Mesh(lmGeos.plinth, lmTrimMat); base.position.y = -11;
      const rA = new T.Mesh(lmGeos.ringA, lmAccentMat); rA.position.y = 3; rA.rotation.set(1.15, 0.3, 0);
      const rB = new T.Mesh(lmGeos.ringB, lmAccentMat); rB.position.y = -1; rB.rotation.set(1.35, -0.45, 0);
      g.add(spire, base, rA, rB);
      lmSpinners.push({ a: rA, b: rB, phase: i * 0.9 });
    } else if (sim.biome === 2) {
      const core = new T.Mesh(lmGeos.core, lmBodyMat); core.position.y = 2;
      const tail = new T.Mesh(lmGeos.lower, lmTrimMat); tail.position.y = -11;
      const sL = new T.Mesh(lmGeos.shard, lmAccentMat); sL.position.set(-5.8, 3, 1.5);
      const sR = new T.Mesh(lmGeos.shard, lmAccentMat); sR.position.set(5.8, -2, -1.5);
      const halo = new T.Mesh(lmGeos.halo, lmAccentMat); halo.rotation.x = Math.PI / 2;
      g.add(core, tail, sL, sR, halo);
      lmFloaters.push({ group: g, baseY: g.position.y, sL, sR, halo, phase: i * 1.1 });
    } else if (sim.biome === 3) {
      const arc = new T.Mesh(lmGeos.arc, lmBodyMat); arc.rotation.z = 0.65; arc.position.set(0, 4, 0);
      const py = new T.Mesh(lmGeos.pylon, lmTrimMat); py.rotation.z = -0.22; py.position.set(-3.2, -3, 0);
      const strut = new T.Mesh(lmGeos.strut, lmBodyMat); strut.rotation.z = 0.42; strut.position.set(4.5, -5, 1.8);
      const coil = new T.Mesh(lmGeos.coil, lmAccentMat); coil.position.set(-1.5, 4, 0); coil.rotation.set(0.9, 0.4, 0);
      g.add(arc, py, strut, coil);
      lmSpinners.push({ a: coil, b: null, phase: i * 1.3 });
    } else {
      const hL = new T.Mesh(lmGeos.half, lmBodyMat); hL.position.set(-3.1, 0, 0); hL.rotation.z = 0.08;
      const hR = new T.Mesh(lmGeos.half, lmBodyMat); hR.position.set(3.1, 0.8, 0); hR.rotation.z = -0.09;
      const rift = new T.Mesh(lmGeos.riftCore, lmAccentMat); rift.position.set(0, 0.2, 0);
      const cr = new T.Mesh(lmGeos.crown, lmAccentMat); cr.position.set(0, 15.5, 0);
      g.add(hL, hR, rift, cr);
      lmFloaters.push({ group: g, baseY: g.position.y, sL: cr, sR: null, halo: null, phase: i * 0.85 });
    }
    scene.add(g);
    landmarks.push(g);
  }

  // Biome-styled asteroid / crystal debris field (cel-shaded InstancedMesh)
  const rockGeo = sim.biome === 2
    ? keep(new T.OctahedronGeometry(1, 1))
    : keep(new T.IcosahedronGeometry(1, 1));
  const surf = rockGeo.attributes.position;
  for (let i = 0; i < surf.count; i++) {
    const x = surf.getX(i), y = surf.getY(i), z = surf.getZ(i);
    const r = 1 + 0.16 * Math.sin(x * 11 + y * 3) + 0.15 * Math.sin(y * 7 - z * 4);
    surf.setXYZ(i, r * x, r * y, r * z);
  }
  rockGeo.computeVertexNormals();
  const stone = keep(new T.MeshToonMaterial({
    color: bio.rock,
    gradientMap: toonGrad,
    emissive: sim.biome === 2 ? 0x104a48 : sim.biome === 4 ? 0x3b0f18 : 0x000000,
    emissiveIntensity: 0.4,
  }));
  const debrisCount = Math.min(460, Math.round(sim.courseLen * 0.48));
  const debris = new T.InstancedMesh(rockGeo, stone, debrisCount);
  const dummy = new T.Object3D();
  for (let i = 0; i < debrisCount; i++) {
    const r = 1.2 + random() ** 2.6 * 10;
    const side = i % 2 ? 1 : -1;
    dummy.position.set(side * (sim.boundX + 12 + random() * 68), -22 + random() * 44, -random() * span);
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    dummy.scale.set(r, r * (0.6 + random() * 0.8), r * 0.85);
    dummy.updateMatrix();
    debris.setMatrixAt(i, dummy.matrix);
  }
  scene.add(debris);
  keep(debris);

  // Race & boost gates
  const ringShape = keep(new T.TorusGeometry(sim.mode === 'race' ? 6.2 : 5.15, 0.16, 8, 64));
  const boostInnerShape = keep(new T.TorusGeometry(sim.mode === 'race' ? 5.1 : 4.2, 0.1, 6, 48));
  const gateBaseMat = plain(bio.gateBase);
  const gateDoneMat = plain(bio.gateDone);
  const gateBoostMat = plain(0xff922e);
  const gateFinishMat = plain(0xffffff);
  const gates = sim.gates.map((g) => {
    const ring = model('Guardian', g.x, g.y, g.s, sim.mode === 'race' ? 3.0 : 2.55);
    ring.rotation.x = Math.PI / 2;
    const mat = g.kind === 'finish' ? gateFinishMat : g.kind === 'boost' ? gateBoostMat : gateBaseMat;
    const inner = mesh(ringShape, mat, g.x, g.y, g.s);
    let extra = null;
    if (g.kind === 'boost' || g.kind === 'finish') {
      extra = mesh(boostInnerShape, g.kind === 'finish' ? gateDoneMat : gateBaseMat, g.x, g.y, g.s);
    }
    return { frame: ring, inner, extra, data: g };
  });

  // Gravity wells + pulsing Slingshot bands + predictive cyan/gold trajectory ribbon
  const RIBBON_STEPS = 18;
  const RIBBON_VERTS = (RIBBON_STEPS + 1) * 2;
  const ribbonIndices = [];
  for (let k = 0; k < RIBBON_STEPS; k++) {
    const i0 = k * 2;
    ribbonIndices.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
  }
  const wellMeshes = sim.wells.map((w) => {
    const moon = model('Moon', w.x, w.y, w.s, 4.9);
    const innerDisk = mesh(keep(new T.TorusGeometry(7.3, 0.1, 6, 72)), plain(bio.wellRing, { transparent: true, opacity: 0.78 }), w.x, w.y, w.s);
    innerDisk.rotation.set(1.17, 0, 0.47, 'ZXY');
    const slingR = w.slingshotR || 16;
    const slingRing = mesh(
      keep(new T.TorusGeometry(slingR, 0.12, 6, 80)),
      plain(bio.wellRing, { transparent: true, opacity: sim.mode === 'transit' ? 0.2 : 0.45, blending: T.AdditiveBlending, depthWrite: false }),
      w.x, w.y, w.s
    );
    slingRing.rotation.set(0.35, 0, 0);
    moon.rotation.y = w.s;

    // Pre-allocated predictive trajectory ribbon (zero per-frame allocations)
    const ribbonGeo = keep(new T.BufferGeometry());
    const posArr = new Float32Array(RIBBON_VERTS * 3);
    const colArr = new Float32Array(RIBBON_VERTS * 3);
    for (let k = 0; k <= RIBBON_STEPS; k++) {
      const f = k / RIBBON_STEPS;
      const fade = Math.sin(Math.PI * (0.1 + 0.8 * f));
      const rCol = (0.39 + (1.0 - 0.39) * f) * fade;
      const gCol = (0.90 + (0.82 - 0.90) * f) * fade;
      const bCol = (1.00 + (0.41 - 1.00) * f) * fade;
      for (let v = 0; v < 2; v++) {
        const off = (k * 2 + v) * 3;
        colArr[off] = rCol; colArr[off + 1] = gCol; colArr[off + 2] = bCol;
      }
    }
    const ribbonPosAttr = new T.BufferAttribute(posArr, 3);
    ribbonPosAttr.setUsage(T.DynamicDrawUsage);
    ribbonGeo.setAttribute('position', ribbonPosAttr);
    ribbonGeo.setAttribute('color', new T.BufferAttribute(colArr, 3));
    ribbonGeo.setIndex(ribbonIndices);
    const ribbonMat = plain(0xffffff, {
      vertexColors: true,
      transparent: true,
      opacity: 0.35,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const ribbonMesh = new T.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.frustumCulled = false;
    ribbonMesh.visible = false;
    scene.add(ribbonMesh);

    return { moon, innerDisk, slingRing, ribbonMesh, ribbonPosAttr, ribbonMat, data: w };
  });

  // AI Rival racers (race mode)
  const rivalShipNames = ['Nightjar', 'Wisp', 'Firewing'];
  const rivalMeshes = sim.rivals.map((rv, i) => {
    const ship = model(rivalShipNames[i % rivalShipNames.length], rv.x, rv.y, rv.s, 1.0);
    ship.rotation.y = Math.PI / 2;
    const trail = mesh(keep(new T.ConeGeometry(0.24, 2.8, 10).rotateX(Math.PI / 2).translate(0, 0, 1.5)), plain(rv.color, { transparent: true, opacity: 0.8, blending: T.AdditiveBlending }), rv.x, rv.y, rv.s);
    return { ship, trail, data: rv };
  });

  // Raiders / heavy fighters / Ace wing commander
  const raiders = sim.raiders.map((e) => {
    const tpl = e.kind === 'ace' ? 'Dreadnought' : e.kind === 'heavy' ? 'Nightjar' : 'Firewing';
    const sc = e.kind === 'ace' ? 1.55 : e.kind === 'heavy' ? 1.05 : 0.74;
    const type = e.template && assets?.[e.template] ? e.template : tpl;
    const ship = model(type, e.x, e.y, e.s, sc);
    if(sim.wing){
      ship.name='Wing / '+type+' / '+e.id;
      // Centre the imported hull on the same coordinates as the hit sphere.
      const box=new T.Box3().setFromObject(ship);
      if(!box.isEmpty()){
        const offset=box.getCenter(new T.Vector3()).sub(ship.position).divideScalar(sc);
        ship.children.forEach(child=>child.position.sub(offset));
      }
    }
    ship.rotation.y = -Math.PI / 2;
    return ship;
  });

  // One shared warning geometry per flight. The shrinking aperture follows
  // the source ship while its shot stays aimed at the recorded position.
  const chargeRings=[];
  if(sim.wing){
    const shape=keep(new T.RingGeometry(.89,1,36));
    const glow=plain(sim.wing==='meridian'?0xff713c:0xf194ff,
      {transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide});
    for(const e of sim.raiders)chargeRings.push(mesh(shape,glow,e.x,e.y,e.s));
  }

  // Convoy escort ship (with shield halo in escort mode)
  const escort = model(bio.convoy, 0, 0, 0, sim.mode === 'escort' ? 1.75 : 1.36);
  escort.rotation.y = Math.PI / 2;
  // The silent lunar flyby is a solo survey, without the ambient freighter.
  escort.visible = !sim.sector?.sky;
  let escortShield = null;
  if (sim.mode === 'escort') {
    escortShield = mesh(
      keep(new T.SphereGeometry(4.2, 20, 14)),
      plain(0x4beeff, { transparent: true, opacity: 0.16, wireframe: true, blending: T.AdditiveBlending, depthWrite: false }),
      0, 0, 0
    );
  }

  // Bolts & Homing Missiles
  const bolts = [];
  const laserGeo = keep(new T.CylinderGeometry(0.095, 0.08, 3.4, 8).rotateX(Math.PI / 2));
  const missileGeo = keep(new T.ConeGeometry(0.18, 2.1, 8).rotateX(-Math.PI / 2));
  const mintMat = plain(0x74fffa);
  const redMat = plain(0xff3c38);
  const missileMat = plain(0xffb13c);

  const mines = sim.mines.map((m) => model('Thorn', m.x, m.y, m.s));
  const shockShape = keep(new T.TorusGeometry(1, 0.035, 6, 48));
  const flashShape = keep(new T.SphereGeometry(1, 14, 10));
  const shardShape = keep(new T.OctahedronGeometry(1));
  const hot = plain(new T.Color(4, 1.52, 0.18));
  const sparks = keep(new T.InstancedMesh(shardShape, hot, 20 * 18));
  sparks.frustumCulled = false;
  scene.add(sparks);
  const flashes = [];

  function drawBursts() {
    let count = 0;
    while (flashes.length < sim.bursts.length) {
      const glow = plain(new T.Color(3, 1.15, 0.28), { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      flashes.push([mesh(shockShape, glow, 0, 0, 0), mesh(flashShape, glow, 0, 0, 0)]);
    }
    flashes.forEach(([ring, core], i) => {
      const p = sim.bursts[i];
      ring.visible = core.visible = !!p;
      if (!p) return;
      const f = clamp(p.age / 0.6, 0, 1);
      ring.position.set(p.x, p.y, -p.s);
      core.position.copy(ring.position);
      ring.scale.setScalar((0.3 + 2.45 * Math.sqrt(f)) * p.size);
      ring.material.opacity = (1 - f) ** 2;
      core.scale.setScalar(p.size * Math.max(0, 1 - 2.8 * f));
      for (let k = 0; k < 18 && count < 20 * 18; k++) {
        const a = k * 2.39996, z = (k - 8.5) / 9, r = Math.sqrt(1 - z * z);
        dummy.position.set(r * Math.cos(a), r * Math.sin(a), z).multiplyScalar(p.size * (0.42 + f * (2 + (k % 4)))).add(ring.position);
        dummy.lookAt(ring.position);
        const w = p.size * 0.072 * (1 - f);
        dummy.scale.set(w, w, w * 4);
        dummy.updateMatrix();
        sparks.setMatrixAt(count++, dummy.matrix);
      }
    });
    sparks.count = count;
    sparks.instanceMatrix.needsUpdate = true;
  }

  // Smooth camera rig state (prevents snapping on mobile touches, boosts & moon bounces)
  const camPos = new T.Vector3(0, 3.6, 11.4);
  const camLook = new T.Vector3(0, 0.5, -28);
  let camRoll = 0, camFov = 58, lastT = 0, rigReady = false;
  const projTmp = new T.Vector3();

  function draw(renderer, aspect, shake = 0) {
    const { x, y, s, t, vx, vy } = sim;
    const dt = clamp(t - lastT, 0, 0.05) || 1 / 60;
    lastT = t;

    for (const o of landmarks) {
      const ds = -o.position.z - s;
      o.visible = ds < 235 && ds > -40;
    }
    for (const sp of lmSpinners) {
      if (!sp.a.parent.visible) continue;
      sp.a.rotation.z = t * 0.9 + sp.phase;
      if (sp.b) sp.b.rotation.z = -t * 0.65 + sp.phase;
    }
    for (const fl of lmFloaters) {
      if (!fl.group.visible) continue;
      fl.group.position.y = fl.baseY + Math.sin(t * 1.3 + fl.phase) * 1.8;
      if (fl.sL) fl.sL.rotation.y = t * 1.4 + fl.phase;
      if (fl.sR) fl.sR.rotation.y = -t * 1.2 + fl.phase;
      if (fl.halo) fl.halo.rotation.z = t * 0.8 + fl.phase;
    }
    drawBursts();

    mines.forEach((o, i) => {
      const m = sim.mines[i];
      o.visible = m.alive && m.s - s < 145 && m.s > s - 8;
      if (o.visible) o.rotation.set(t * 0.75, i + t * 0.94, 0.37);
    });

    // Player craft banking + thruster plume
    craft.position.set(x, y, -s);
    craft.rotation.set(clamp(vy * 0.024, -0.35, 0.35), Math.PI / 2 - clamp(vx * 0.014, -0.32, 0.32), clamp(-vx * 0.032, -0.58, 0.58), 'ZXY');
    exhaust.position.set(x - vx * 0.038, y - vy * 0.052, -s + 2.85);
    const boosted = sim.boost > 0 || sim.slingshotTimer > 0;
    exhaust.scale.z = (boosted ? 5.6 : 1.9) + 0.25 * Math.sin(t * 58);
    exhaust.material.color.setHex(sim.slingshotTimer > 0 ? 0x62ffe0 : sim.boost > 0 ? 0xffae3a : 0xffcc73);

    // Convoy / escort placement
    if (sim.mode === 'escort') {
      escort.position.set(sim.escortPos.x, sim.escortPos.y, -sim.escortPos.s);
      escort.rotation.z = Math.sin(t * 0.45) * 0.08;
      if (escortShield) {
        escortShield.position.copy(escort.position);
        escortShield.rotation.y += dt * 0.8;
        const hpFrac = sim.escortHp / sim.escortMaxHp;
        escortShield.material.color.setHex(hpFrac < 0.35 ? 0xff5a4a : 0x4beeff);
        escortShield.material.opacity = 0.1 + 0.12 * Math.abs(Math.sin(t * 2.5));
      }
    } else {
      escort.position.set(-14 + Math.cos(t) * 2.5, 4.5 + Math.sin(t) * 1.2, -s - 28);
    }

    // AI Rival racers
    for (const rv of rivalMeshes) {
      const ds = rv.data.s - s;
      rv.ship.visible = rv.trail.visible = ds > -18 && ds < 195;
      if (!rv.ship.visible) continue;
      rv.ship.position.set(rv.data.x, rv.data.y, -rv.data.s);
      rv.ship.rotation.set(clamp(rv.data.vy * 0.02, -0.3, 0.3), Math.PI / 2, clamp(-rv.data.vx * 0.032, -0.5, 0.5) + (rv.data.stun > 0 ? Math.sin(t * 22) * 0.4 : 0), 'ZXY');
      rv.trail.position.set(rv.data.x, rv.data.y, -rv.data.s + 2.2);
      rv.trail.scale.z = rv.data.stun > 0 ? 0.4 : 1.1 + 0.18 * Math.sin(t * 20 + rv.data.phase);
    }

    // Raiders / Ace
    for (const [i, ship] of raiders.entries()) {
      const e = sim.raiders[i];
      ship.visible = e.life > 0 && e.s - s < 165 && e.s > s - 5;
      const ring=chargeRings[i];
      if(ring){
        ring.visible=ship.visible&&!!e.windup;
        if(ring.visible){
          ring.position.set(e.x,e.y,-e.s+1);
          ring.scale.setScalar(1.4+4*e.windup.left/e.windup.duration);
        }
      }
      if (!ship.visible) continue;
      ship.position.set(e.x, e.y, -e.s);
      if(sim.wing)ship.rotation.x=e.bank;
      else ship.rotation.z = Math.sin(t * 1.8 + i) * 0.28;
    }

    // Gates
    for (const g of gates) {
      const ds = g.data.s - s;
      g.frame.visible = g.inner.visible = ds < 230 && ds > -10;
      if (g.extra) g.extra.visible = g.frame.visible;
      if (!g.frame.visible) continue;
      g.frame.rotation.y = 0.25 * t + g.data.s * 0.01;
      if (g.data.taken) g.inner.material = gateDoneMat;
      else if (g.data.kind === 'boost') g.inner.material = gateBoostMat;
      else if (g.data.kind === 'finish' || sim.escortRelay?.gate===g.data) g.inner.material = gateFinishMat;
      else g.inner.material = gateBaseMat;
      if (g.extra) g.extra.rotation.z = -t * 1.6;
    }

    // Gravity wells, pulsing slingshot bands & predictive cyan/gold trajectory ribbon
    for (const wm of wellMeshes) {
      const w = wm.data;
      const ds = w.s - s;
      wm.moon.visible = wm.innerDisk.visible = wm.slingRing.visible = ds < 220 && ds > -20;
      if (!wm.moon.visible) {
        wm.ribbonMesh.visible = false;
        continue;
      }
      wm.innerDisk.rotation.z += dt * 0.5;
      wm.slingRing.rotation.z -= dt * 0.32;
      const active = sim.inWell === w;
      wm.slingRing.material.opacity = active ? 0.92 : sim.mode === 'transit' ? 0.22 : 0.42 + 0.1 * Math.sin(t * 3);
      wm.slingRing.material.color.setHex(active ? 0xfff08a : bio.wellRing);

      const slingR = w.slingshotR || 16;
      const dWell = Math.hypot(w.x - x, w.y - y, ds);
      const showRibbon = dWell < slingR * 2.15 && ds > -slingR * 0.75;
      wm.ribbonMesh.visible = showRibbon;
      if (showRibbon) {
        const arr = wm.ribbonPosAttr.array;
        const coreR = w.r || 5.5;
        const outerBand = Math.max(0.01, slingR * 0.25);
        const cushionR = coreR + 2.2;
        const h = 0.045;
        let px = x, py = y, ps = s, pvx = vx, pvy = vy;
        const pspd = Math.max(20, sim.speed);
        for (let k = 0; k <= RIBBON_STEPS; k++) {
          const halfW = (active ? 0.42 : 0.28) * (0.65 + 0.35 * Math.sin((k / RIBBON_STEPS) * Math.PI));
          const nLen = Math.max(1e-4, Math.hypot(pvx, pspd));
          const rx = pspd / nLen, rz = pvx / nLen;
          const off = k * 6;
          arr[off] = px - rx * halfW;
          arr[off + 1] = py - 0.15;
          arr[off + 2] = -ps - rz * halfW;
          arr[off + 3] = px + rx * halfW;
          arr[off + 4] = py - 0.15;
          arr[off + 5] = -ps + rz * halfW;

          if (k < RIBBON_STEPS) {
            const dxw = w.x - px, dyw = w.y - py, dsw = w.s - ps;
            const r2w = dxw * dxw + dyw * dyw + dsw * dsw;
            const rw = Math.sqrt(r2w);
            let pax = 0, pay = 0;
            if (rw < slingR) {
              const tEntry = clamp((slingR - rw) / outerBand, 0, 1);
              const entryW = tEntry * tEntry * (3 - 2 * tEntry);
              const vMag = Math.max(1e-4, Math.hypot(pvx, pvy, pspd));
              const vhx = pvx / vMag, vhy = pvy / vMag, vhs = pspd / vMag;
              const gMag = ((w.strength ?? 4100) / Math.pow(r2w + 36, 1.5)) * entryW;
              const gx = gMag * dxw, gy = gMag * dyw, gs = gMag * dsw;
              const gDotV = gx * vhx + gy * vhy + gs * vhs;
              pax += gx - gDotV * vhx;
              pay += gy - gDotV * vhy;
              if (rw < cushionR) {
                const cFrac = clamp((cushionR - rw) / 2.2, 0, 1);
                const rxy = Math.hypot(dxw, dyw);
                const outX = rxy > 1e-4 ? -dxw / rxy : -Math.sign(w.x || 1);
                const outY = rxy > 1e-4 ? -dyw / rxy : 0;
                const repulse = 150 * cFrac * cFrac;
                pax += outX * repulse;
                pay += outY * repulse;
              }
            }
            pvx += h * (-3.2 * pvx + pax);
            pvy += h * (-3.2 * pvy + pay);
            px = clamp(px + pvx * h, -sim.boundX, sim.boundX);
            py = clamp(py + pvy * h, -sim.boundY, sim.boundY);
            ps += pspd * h;
          }
        }
        wm.ribbonPosAttr.needsUpdate = true;
        wm.ribbonMat.opacity = active ? (0.52 + 0.14 * Math.sin(t * 7)) : (sim.mode === 'transit' ? 0.18 : 0.34);
      }
    }

    // Bolts & homing missiles
    while (bolts.length < sim.bolts.length) bolts.push(mesh(laserGeo, mintMat, 0, 0, 0));
    bolts.forEach((obj, i) => {
      const q = sim.bolts[i];
      obj.visible = !!q;
      if (!q) return;
      const isMissile = q.homing && (q.dmg || 1) > 1;
      obj.geometry = isMissile ? missileGeo : laserGeo;
      obj.material = q.ds < 0 ? redMat : isMissile ? missileMat : mintMat;
      obj.position.set(q.x, q.y, -q.s);
      obj.lookAt(q.x + q.dx, q.y + q.dy, -q.s - q.ds);
    });

    // Mobile-smooth exponentially damped camera follow
    const portrait = aspect < 1;
    const pullBack = portrait ? 13.6 : 11.2;
    const lift = portrait ? 4.4 : 3.55;
    const wantPosX = x * 0.88 + vx * 0.04;
    const wantPosY = y * 0.88 + lift + vy * 0.03;
    const wantPosZ = -s + pullBack;
    const nextGate = sim.gates.find((g) => g.s > s + 10);
    const gateLeadX = nextGate ? clamp((nextGate.x - x) * 0.14, -4, 4) : 0;
    const gateLeadY = nextGate ? clamp((nextGate.y - y) * 0.14, -2.5, 2.5) : 0;
    const wantLookX = x * 0.9 + gateLeadX + vx * 0.06;
    const wantLookY = y * 0.9 + 0.55 + gateLeadY + vy * 0.04;
    const wantLookZ = -s - 30;

    if (!rigReady || Math.abs(camPos.z - wantPosZ) > 35) {
      camPos.set(wantPosX, wantPosY, wantPosZ);
      camLook.set(wantLookX, wantLookY, wantLookZ);
      rigReady = true;
    } else {
      const kPos = 1 - Math.exp(-9.5 * dt);
      const kLook = 1 - Math.exp(-11.5 * dt);
      camPos.x += (wantPosX - camPos.x) * kPos;
      camPos.y += (wantPosY - camPos.y) * kPos;
      camPos.z = wantPosZ; // lock longitudinal Z cleanly so speed never rubber-bands
      camLook.x += (wantLookX - camLook.x) * kLook;
      camLook.y += (wantLookY - camLook.y) * kLook;
      camLook.z = wantLookZ;
    }

    const wantRoll = clamp(-vx * 0.0085, -0.14, 0.14);
    camRoll += (wantRoll - camRoll) * (1 - Math.exp(-7 * dt));

    const speedBonus = clamp((sim.speed - sim.baseSpeed) * 0.42, 0, 14) + (sim.slingshotTimer > 0 ? 5 : 0);
    const wantFov = flightFov(58 + speedBonus, aspect);
    camFov += (wantFov - camFov) * (1 - Math.exp(-6.5 * dt));

    const sAmp = shake * 0.25;
    cam.position.set(
      camPos.x + (sAmp ? Math.sin(t * 73) * sAmp : 0),
      camPos.y + (sAmp ? Math.cos(t * 61) * sAmp : 0),
      camPos.z
    );
    cam.aspect = aspect;
    cam.fov = camFov;
    cam.updateProjectionMatrix();
    cam.lookAt(camLook);
    cam.rotateZ(camRoll);

    dome.position.copy(cam.position);
    streaks.position.copy(cam.position);
    streakMat.opacity = clamp((sim.speed - sim.baseSpeed - 4) / 22, 0, 0.65);

    renderer.render(scene, cam);
  }

  // Project auto-locked threats & rivals into screen pixels for crisp HUD diamonds.
  function projectLocks(w, h) {
    const out = [];
    const proj = (px, py, pz) => {
      projTmp.set(px, py, -pz).project(cam);
      if (projTmp.z > 1 || projTmp.z < -1) return null;
      return {
        sx: (projTmp.x * 0.5 + 0.5) * w,
        sy: (-projTmp.y * 0.5 + 0.5) * h,
      };
    };
    for (const tgt of sim.lockedTargets) {
      const p = proj(tgt.x, tgt.y, tgt.s);
      if (!p) continue;
      out.push({
        sx: p.sx, sy: p.sy,
        primary: tgt === sim.primaryLock,
        kind: tgt.kind || 'raider',
        label: tgt.name || (tgt.kind === 'ace' ? 'ACE' : tgt.kind === 'mine' ? 'MINE' : tgt.kind === 'heavy' ? 'HVY' : 'TGT'),
        dist: Math.round(tgt.s - sim.s),
        hpFrac: tgt.maxLife ? clamp(tgt.life / tgt.maxLife, 0, 1) : 1,
      });
    }
    const nextGate = sim.gates.find((g) => g.s > sim.s);
    const gate = nextGate ? proj(nextGate.x, nextGate.y, nextGate.s) : null;
    return { locks: out, gate: gate ? { ...gate, kind: nextGate.kind, dist: Math.round(nextGate.s - sim.s) } : null };
  }

  return {
    sim,
    biome: bio,
    draw,
    projectLocks,
    dispose() { resources.forEach((o) => o.dispose && o.dispose()); },
  };
}
