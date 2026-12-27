import * as T from 'three';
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
    landmark: 'Citadel', convoy: 'Freighter',
  },
  { // 1: Nocturne Spires Midnight
    name: 'NOCTURNE SPIRES',
    horizon: 0x3b4880, zenith: 0x090c26, nebula: 0x8c63d9,
    light: 0x9cb8ff, hemiSky: 0xaabaff, hemiGnd: 0x3d2c5a,
    planetTint: 0x7b6be6, ringColor: 0xc9b3ff,
    rock: 0x44456b, gateBase: 0xffa852, gateDone: 0x78e8ff, wellRing: 0xa57dff,
    landmark: 'Citadel', convoy: 'Shuttle',
  },
  { // 2: Lumen Prism Nebula
    name: 'LUMEN PRISM',
    horizon: 0x2a8899, zenith: 0x041d2e, nebula: 0x38e8c8,
    light: 0xc8fff2, hemiSky: 0x9ef0ff, hemiGnd: 0x1e4a52,
    planetTint: 0x46d8c4, ringColor: 0xaef9ef,
    rock: 0x32626d, gateBase: 0x6efff0, gateDone: 0xffde6a, wellRing: 0x3fffe0,
    landmark: 'Citadel', convoy: 'Shuttle',
  },
  { // 3: Vale Prime Magnetic Storm
    name: 'VALE INCURSION',
    horizon: 0x2c6894, zenith: 0x07152e, nebula: 0x63d8ff,
    light: 0xd0f0ff, hemiSky: 0x8fd6ff, hemiGnd: 0x2c344c,
    planetTint: 0x4fa4d8, ringColor: 0x9ce2ff,
    rock: 0x3d4c5c, gateBase: 0x5ee6ff, gateDone: 0xffbe5e, wellRing: 0x66ccff,
    landmark: 'Citadel', convoy: 'Freighter',
  },
  { // 4: Hollow Rift Anomaly
    name: 'HOLLOW RIFT',
    horizon: 0x8f3848, zenith: 0x160514, nebula: 0xff8c42,
    light: 0xffcfa0, hemiSky: 0xff9e80, hemiGnd: 0x421828,
    planetTint: 0xe65c4a, ringColor: 0xffc87a,
    rock: 0x5e2c36, gateBase: 0xffc252, gateDone: 0x6ef8ff, wellRing: 0xff6b52,
    landmark: 'Citadel', convoy: 'Freighter',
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
  const bio = BIOMES[sim.biome % BIOMES.length];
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
    const hull = new T.Mesh(keep(new T.ConeGeometry(1.1, 3.8, 6).rotateX(-Math.PI / 2)), keep(new T.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.4, metalness: 0.5 })));
    const wing = new T.Mesh(keep(new T.BoxGeometry(4.2, 0.14, 1.3)), keep(new T.MeshStandardMaterial({ color: bio.gateBase, roughness: 0.45, metalness: 0.35 })));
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
  for (const [r, width, a] of [[146, 2.2, 0.56], [153, 14, 0.3], [172, 1.4, 0.75], [180, 5.5, 0.5]]) {
    const ring = mesh(keep(new T.RingGeometry(r, r + width, 128)), plain(bio.ringColor, { side: T.DoubleSide, transparent: true, opacity: a, fog: false }), 0, 0, 0);
    ring.rotation.set(1.42, 0, 0.32 * (sim.biome % 2 ? -1 : 1), 'ZXY');
    planet.add(ring);
  }

  // Player Kestrel craft + engine glow plume
  const craft = model('Kestrel', 0, 0, 0);
  const exhaust = mesh(keep(new T.ConeGeometry(0.28, 1, 16).rotateX(Math.PI / 2).translate(0, 0, 0.5)), plain(0xffcc73, { transparent: true, opacity: 0.88, blending: T.AdditiveBlending }), 0, 0, 0);

  // Sector landmarks
  const landmarks = [];
  const span = sim.courseLen + 120;
  const lmCount = Math.min(14, Math.ceil(span / 85));
  for (let i = 0; i < lmCount; i++) {
    const palace = model(bio.landmark, (i % 2 ? 1 : -1) * (58 + random() * 48), random() * 38 - 14, i * 88 + 55, 1.55 + random() * 0.4);
    palace.rotation.y = i % 2 ? -0.54 : 0.54;
    landmarks.push(palace);
  }

  // Biome-styled asteroid / crystal debris field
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
  const stone = keep(new T.MeshStandardMaterial({
    color: bio.rock,
    flatShading: true,
    roughness: sim.biome === 2 ? 0.35 : 0.85,
    metalness: sim.biome === 3 ? 0.72 : 0.15,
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

  // Gravity wells + pulsing Slingshot orbital capture bands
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
    return { moon, innerDisk, slingRing, data: w };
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
    const ship = model(tpl, e.x, e.y, e.s, sc);
    ship.rotation.y = -Math.PI / 2;
    return ship;
  });

  // Convoy escort ship (with shield halo in escort mode)
  const escort = model(bio.convoy, 0, 0, 0, sim.mode === 'escort' ? 1.75 : 1.36);
  escort.rotation.y = Math.PI / 2;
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
      if (!ship.visible) continue;
      ship.position.set(e.x, e.y, -e.s);
      ship.rotation.z = Math.sin(t * 1.8 + i) * 0.28;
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
      else if (g.data.kind === 'finish') g.inner.material = gateFinishMat;
      else g.inner.material = gateBaseMat;
      if (g.extra) g.extra.rotation.z = -t * 1.6;
    }

    // Gravity wells & pulsing slingshot capture bands
    for (const wm of wellMeshes) {
      const ds = wm.data.s - s;
      wm.moon.visible = wm.innerDisk.visible = wm.slingRing.visible = ds < 220 && ds > -20;
      if (!wm.moon.visible) continue;
      wm.innerDisk.rotation.z += dt * 0.5;
      wm.slingRing.rotation.z -= dt * 0.32;
      const active = sim.inWell === wm.data;
      wm.slingRing.material.opacity = active ? 0.92 : sim.mode === 'transit' ? 0.22 : 0.42 + 0.1 * Math.sin(t * 3);
      wm.slingRing.material.color.setHex(active ? 0xfff08a : bio.wellRing);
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
