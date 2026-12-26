// Arena construction: districts, sky, colliders, ground-height field, props.
// Playable radius 58. Colliders: circles + AABBs. Platforms: AABB tops the player can stand on.
import * as T from 'three';
import { mulberry, randRange, clamp } from './tuning.js';

export const ARENA_R = 58;

const PALETTES = [
  { // Sunstone — golden dusk
    skyTop: 0x1d3a6e, skyMid: 0x7a4a8a, horizon: 0xff9a4d, fog: 0xc47a55, fogNear: 55, fogFar: 220,
    sun: 0xffd9a0, sunI: 2.6, sunDir: [-40, 55, 25], hemiSky: 0xbdd7ff, hemiGnd: 0x8a5a3a, hemiI: 0.85,
    ground: '#9c7a54', groundLine: '#6e5439', planet: 0xd97b4f, moon: false,
  },
  { // Nocturne — violet night
    skyTop: 0x050818, skyMid: 0x2a1d5e, horizon: 0x6b4a9e, fog: 0x3d2c66, fogNear: 45, fogFar: 190,
    sun: 0xa8c8ff, sunI: 1.5, sunDir: [-30, 60, -20], hemiSky: 0x7a8fd0, hemiGnd: 0x3a2c50, hemiI: 0.75,
    ground: '#4a4266', groundLine: '#2e2844', planet: 0x7a5fc0, moon: true,
  },
  { // Lumen Sky — teal crystal night
    skyTop: 0x02141f, skyMid: 0x0a3a4a, horizon: 0x1e7a6e, fog: 0x12455a, fogNear: 48, fogFar: 200,
    sun: 0xbdf3e0, sunI: 1.7, sunDir: [35, 55, 30], hemiSky: 0x8fd8d0, hemiGnd: 0x1e3a42, hemiI: 0.85,
    ground: '#3d6a68', groundLine: '#274a48', planet: 0x2fae9e, moon: true,
  },
];

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
export function groundTexture(p) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = p.ground; ctx.fillRect(0, 0, w, h);
    const rng = mulberry(7);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)'; ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 2 + rng() * 5); }
    ctx.strokeStyle = p.groundLine; ctx.lineWidth = 5;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo(i * w / 4, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.5;
    for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(i * w / 16, 0); ctx.lineTo(i * w / 16, h); ctx.stroke(); }
  }, [22, 22]);
}
function buildingTextures(base, lit, rng) {
  const map = canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)'; ctx.fillRect(rng() * w, rng() * h, 3, 3); }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // window grid (dark in map, lit drawn in emissive pass separately by same rng layout below)
  });
  const winLayout = [];
  for (let y = 14; y < h - 20; y += 34) for (let x = 12; x < w - 20; x += 30) winLayout.push([x, y, rng() > 0.45]);
  const emis = canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = lit;
    for (const [x, y, on] of winLayout) if (on) ctx.fillRect(x, y, 18, 22);
  });
  // paint windows into map too (dark glass)
  const mc = map.image.getContext('2d'); mc.fillStyle = 'rgba(10,16,26,0.85)';
  for (const [x, y] of winLayout) mc.fillRect(x, y, 18, 22);
  map.needsUpdate = true;
  return { map, emis };
}
function crateTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7a6238'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#4a3a1e'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.beginPath(); ctx.moveTo(5, 5); ctx.lineTo(w - 5, h - 5); ctx.moveTo(w - 5, 5); ctx.lineTo(5, h - 5); ctx.stroke();
    ctx.fillStyle = '#e8b73c'; ctx.fillRect(w / 2 - 14, h / 2 - 10, 28, 20);
  });
}
function barrelTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#a83226'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d8d2c0'; ctx.fillRect(0, 52, w, 24);
    ctx.fillStyle = '#222'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⚠', w / 2, 71);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 8, w, 8); ctx.fillRect(0, h - 16, w, 8);
  });
}

export function buildWorld(scene, districtIdx, templates, seed = 11) {
  const pal = PALETTES[districtIdx % 3];
  const rng = mulberry(seed * 131 + districtIdx * 17 + 3);
  const group = new T.Group(); scene.add(group);
  const circles = [], boxes = [], platforms = [];
  const breakables = [], barrels = [], rotators = [], pulsers = [];
  const disposables = [];
  const track = (res) => { disposables.push(res); return res; };

  // ---------- sky dome ----------
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new T.Color(pal.skyTop) }, mid: { value: new T.Color(pal.skyMid) },
      hor: { value: new T.Color(pal.horizon) }, sunDir: { value: new T.Vector3(...pal.sunDir).normalize() },
      sunCol: { value: new T.Color(pal.sun) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 top,mid,hor,sunCol; uniform vec3 sunDir;
      void main(){
        float h=clamp(vDir.y,-0.1,1.0);
        vec3 c=mix(hor,mid,smoothstep(0.0,0.28,h));
        c=mix(c,top,smoothstep(0.22,0.75,h));
        float s=max(dot(vDir,sunDir),0.0);
        c+=sunCol*(pow(s,180.0)*1.4+pow(s,8.0)*0.22);
        gl_FragColor=vec4(c,1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.Mesh(track(new T.SphereGeometry(420, 24, 14)), track(skyMat));
  group.add(sky);

  // stars
  {
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = rng() * Math.PI * 2, ph = Math.acos(randRange(rng, -0.05, 1));
      const r = 380;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph); pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = track(new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = track(new T.PointsMaterial({ color: 0xfff2d8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false }));
    group.add(new T.Points(g, m));
  }
  // ringed planet backdrop
  {
    const planet = new T.Group();
    const tex = canvasTex(256, 128, (ctx, w, h) => {
      const c = new T.Color(pal.planet);
      for (let y = 0; y < h; y++) { const k = 0.75 + 0.35 * Math.sin(y * 0.35) * Math.sin(y * 0.07 + 2); ctx.fillStyle = `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`; ctx.fillRect(0, y, w, 1); }
    });
    const sph = new T.Mesh(track(new T.SphereGeometry(38, 28, 18)), track(new T.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, emissive: new T.Color(pal.planet), emissiveIntensity: 0.25 })));
    planet.add(sph);
    const ring = new T.Mesh(track(new T.RingGeometry(50, 68, 48)), track(new T.MeshBasicMaterial({ color: pal.horizon, transparent: true, opacity: 0.5, side: T.DoubleSide, fog: false })));
    ring.rotation.x = Math.PI / 2.25; planet.add(ring);
    planet.position.set(-150, 105, -260);
    planet.rotation.z = 0.35;
    group.add(planet);
    rotators.push({ obj: planet, axis: 'y', speed: 0.01 });
  }
  // moon (GLB if available)
  {
    let moon;
    if (templates && templates.Moon) { moon = templates.Moon.clone(true); moon.scale.setScalar(17); }
    else { moon = new T.Mesh(track(new T.SphereGeometry(17, 20, 14)), track(new T.MeshStandardMaterial({ color: 0xb8b4c8, roughness: 0.95, flatShading: true }))); }
    moon.position.set(180, 120, -240);
    moon.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
    group.add(moon);
    rotators.push({ obj: moon, axis: 'y', speed: 0.02 });
  }

  // ---------- ground ----------
  const gTex = track(groundTexture(pal));
  const groundMat = track(new T.MeshStandardMaterial({ map: gTex, color: 0xffffff, roughness: 0.95, metalness: 0.02 }));
  const ground = new T.Mesh(track(new T.CircleGeometry(95, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  // plaza inlay + ring road
  const plaza = new T.Mesh(track(new T.CircleGeometry(13, 36)), track(new T.MeshStandardMaterial({ color: new T.Color(pal.ground).multiplyScalar(1.35), roughness: 0.85 })));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.16; plaza.receiveShadow = true; group.add(plaza);
  const road = new T.Mesh(track(new T.RingGeometry(24, 31, 48)), track(new T.MeshStandardMaterial({ color: 0x2c2c34, roughness: 0.9 })));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.03; road.receiveShadow = true; group.add(road);
  const roadLine = new T.Mesh(track(new T.RingGeometry(27.3, 27.7, 48)), track(new T.MeshBasicMaterial({ color: pal.horizon })));
  roadLine.rotation.x = -Math.PI / 2; roadLine.position.y = 0.05; group.add(roadLine);

  // energy fence at boundary
  {
    const fenceTex = track(canvasTex(128, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h); ctx.strokeStyle = 'rgba(120,220,255,0.9)'; ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 16, h); ctx.lineTo(x + 32, 0); ctx.stroke(); }
    }, [36, 1]));
    fenceTex.wrapS = T.RepeatWrapping;
    const fence = new T.Mesh(track(new T.CylinderGeometry(ARENA_R + 0.5, ARENA_R + 0.5, 6.5, 48, 1, true)),
      track(new T.MeshBasicMaterial({ map: fenceTex, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, color: 0x8fdfFF })));
    fence.position.y = 3.25; group.add(fence);
    rotators.push({ obj: fenceTex, axis: 'offsetX', speed: 0.06 });
  }

  // ---------- buildings: skyline ring + in-arena cover blocks ----------
  const bases = ['#6b4a38', '#3d3468', '#2c5a58'];
  const lits = ['#ffb36b', '#c0a8ff', '#7df9e0'];
  const { map: bMap, emis: bEmis } = buildingTextures(bases[districtIdx % 3], lits[districtIdx % 3], rng);
  track(bMap); track(bEmis);
  const wallMat = track(new T.MeshStandardMaterial({ map: bMap, emissiveMap: bEmis, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.85, metalness: 0.08 }));
  const trimMat = track(new T.MeshStandardMaterial({ color: new T.Color(pal.horizon).multiplyScalar(0.8), roughness: 0.6, metalness: 0.3, emissive: new T.Color(pal.horizon), emissiveIntensity: 0.25 }));
  function tower(x, z, w, d, h, collide = true) {
    const m = new T.Mesh(track(new T.BoxGeometry(w, h, d)), wallMat);
    m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; m.rotation.y = rng() * 0.6;
    group.add(m);
    const cap = new T.Mesh(track(new T.BoxGeometry(w * 1.08, 0.5, d * 1.08)), trimMat);
    cap.position.set(x, h + 0.25, z); cap.rotation.y = m.rotation.y; group.add(cap);
    if (collide) circles.push({ x, z, r: Math.max(w, d) * 0.62, topY: h + 1 });
    return m;
  }
  // outer skyline towers (no collide needed, outside fence mostly)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.3;
    const r = randRange(rng, 78, 105);
    tower(Math.cos(a) * r, Math.sin(a) * r, randRange(rng, 9, 16), randRange(rng, 9, 16), randRange(rng, 18, 44), false);
  }
  // in-arena mid towers near wall (cover + verticality)
  const towerSpots = [[-42, -18], [44, -26], [-38, 34], [40, 30], [0, -50], [-14, 48]];
  for (const [x, z] of towerSpots) tower(x, z, randRange(rng, 7, 10), randRange(rng, 7, 10), randRange(rng, 12, 20));
  // GLB district skyline silhouettes beyond fence
  if (templates) {
    const key = ['Sunstone', 'Nocturne', 'Lumen'][districtIdx % 3];
    if (templates[key]) {
      for (const [x, z, s, ry] of [[-95, -80, 15, 0.6], [100, -60, 18, -0.4], [-70, 95, 13, 2.4], [85, 85, 16, 2.9]]) {
        const d = templates[key].clone(true);
        d.position.set(x, 0, z); d.scale.setScalar(s); d.rotation.y = ry;
        d.traverse((o) => { if (o.isMesh) o.castShadow = false; });
        group.add(d);
      }
    }
  }

  // ---------- cover blocks & terraces (platforms) ----------
  const coverMat = track(new T.MeshStandardMaterial({ map: bMap, emissiveMap: bEmis, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9 }));
  const platMat = track(new T.MeshStandardMaterial({ color: new T.Color(pal.ground).multiplyScalar(1.25), roughness: 0.9 }));
  function block(x, z, w, d, h, mat, platformTop = null, ry = 0) {
    const m = new T.Mesh(track(new T.BoxGeometry(w, h, d)), mat);
    m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; group.add(m);
    // axis-aligned collider approximating (ry kept small/0 for colliders)
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: h, h });
    if (platformTop !== null) platforms.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: platformTop });
    return m;
  }
  // low walls (cover, can jump/jet onto)
  const wallSpots = [[-16, -8, 7, 1.4], [16, 8, 7, 1.4], [-8, 16, 1.4, 7], [8, -16, 1.4, 7], [-24, 22, 6, 1.4], [24, -22, 6, 1.4]];
  for (const [x, z, w, d] of wallSpots) block(x, z, w, d, 1.25, coverMat, 1.25);
  // terraces with steps (NE & SW): 3 tiers
  function terrace(cx, cz) {
    const tiers = [[11, 11, 0.55], [8.5, 8.5, 1.15], [6, 6, 1.8]];
    for (const [w, d, h] of tiers) block(cx, cz, w, d, h, platMat, h);
    const trim = new T.Mesh(track(new T.BoxGeometry(6.3, 0.18, 6.3)), trimMat);
    trim.position.set(cx, 1.9, cz); group.add(trim);
  }
  terrace(30, 28); terrace(-30, -28);
  terrace(-32, 26);

  // ---------- lamps ----------
  const lampGlowMat = track(new T.MeshStandardMaterial({ color: 0x111111, emissive: pal.horizon, emissiveIntensity: 2.2 }));
  const poleMat = track(new T.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.5, metalness: 0.6 }));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    const x = Math.cos(a) * 20, z = Math.sin(a) * 20;
    const pole = new T.Mesh(track(new T.CylinderGeometry(0.07, 0.1, 3.6, 6)), poleMat);
    pole.position.set(x, 1.8, z); pole.castShadow = true; group.add(pole);
    const bulb = new T.Mesh(track(new T.SphereGeometry(0.17, 8, 6)), lampGlowMat);
    bulb.position.set(x, 3.7, z); group.add(bulb);
    const armT = new T.Mesh(track(new T.BoxGeometry(0.8, 0.08, 0.08)), poleMat);
    armT.position.set(x, 3.55, z); armT.rotation.y = -a; group.add(armT);
  }

  // ---------- district flavor props ----------
  if (districtIdx % 3 === 2) { // Lumen crystals
    const crysMat = track(new T.MeshStandardMaterial({ color: 0x1de9b6, emissive: 0x17c39a, emissiveIntensity: 1.1, roughness: 0.3, flatShading: true, transparent: true, opacity: 0.92 }));
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2, r = randRange(rng, 36, 54);
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = randRange(rng, 1.6, 4.2);
      const c = new T.Mesh(track(new T.ConeGeometry(randRange(rng, 0.3, 0.6), h, 5)), crysMat);
      c.position.set(x, h / 2, z); c.rotation.set(randRange(rng, -0.25, 0.25), rng() * 3, randRange(rng, -0.25, 0.25));
      c.castShadow = true; group.add(c);
      circles.push({ x, z, r: 0.7, topY: h });
    }
    pulsers.push({ mat: crysMat, base: 1.1, amp: 0.35, speed: 1.7 });
  } else if (districtIdx % 3 === 0) { // Sunstone pillars/arches
    const pilMat = track(new T.MeshStandardMaterial({ color: 0xb07a48, roughness: 0.85, flatShading: true }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 44, z = Math.sin(a) * 44;
      const p = new T.Mesh(track(new T.CylinderGeometry(0.8, 1.1, randRange(rng, 5, 8), 8)), pilMat);
      p.position.set(x, 3, z); p.castShadow = true; group.add(p);
      circles.push({ x, z, r: 1.15, topY: 9 });
    }
  } else { // Nocturne arches
    const archMat = track(new T.MeshStandardMaterial({ color: 0x4a3f78, roughness: 0.7, metalness: 0.3, emissive: 0x5a4adf, emissiveIntensity: 0.3 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const x = Math.cos(a) * 42, z = Math.sin(a) * 42;
      const arch = new T.Mesh(track(new T.TorusGeometry(3.4, 0.35, 6, 14, Math.PI)), archMat);
      arch.position.set(x, 0, z); arch.rotation.y = -a + Math.PI / 2; arch.castShadow = true; group.add(arch);
      circles.push({ x: x + Math.cos(a + Math.PI / 2) * 3.4, z: z - Math.sin(a) * 0 + Math.sin(a + Math.PI / 2) * 3.4 * 0, r: 0.5, topY: 7 });
    }
  }

  // ---------- gate landmark north (GLB Guardian) + rotating halo ----------
  {
    let gate;
    if (templates && templates.Guardian) { gate = templates.Guardian.clone(true); gate.scale.setScalar(4.2); gate.rotation.x = Math.PI / 2; }
    else gate = new T.Mesh(track(new T.TorusGeometry(9, 1.1, 8, 24)), track(new T.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.5, metalness: 0.5 })));
    gate.position.set(0, 9.5, -46);
    gate.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    group.add(gate);
    const halo = new T.Mesh(track(new T.TorusGeometry(7.2, 0.18, 8, 40)), track(new T.MeshBasicMaterial({ color: pal.horizon, transparent: true, opacity: 0.8 })));
    halo.position.copy(gate.position); group.add(halo);
    rotators.push({ obj: halo, axis: 'z', speed: 0.35 });
    rotators.push({ obj: gate, axis: 'z', speed: 0.05 });
    circles.push({ x: 0, z: -46, r: 3.2, topY: 20 });
    // two guardian pylons flanking
    for (const s of [-1, 1]) {
      const py = new T.Mesh(track(new T.CylinderGeometry(0.55, 0.9, 7, 8)), trimMat);
      py.position.set(s * 7.5, 3.5, -46); py.castShadow = true; group.add(py);
      const orb = new T.Mesh(track(new T.SphereGeometry(0.42, 10, 8)), lampGlowMat);
      orb.position.set(s * 7.5, 7.4, -46); group.add(orb);
      pulsers.push({ mat: lampGlowMat, base: 2.2, amp: 0.5, speed: 2.3 });
      circles.push({ x: s * 7.5, z: -46, r: 1.1, topY: 8 });
    }
  }

  // ---------- parked ships near spawn ----------
  if (templates) {
    const shipKeys = ['Finch', 'Meridian', 'Pathfinder'];
    shipKeys.forEach((k, i) => {
      if (!templates[k]) return;
      const sh = templates[k].clone(true);
      const a = 2.4 + i * 1.15;
      sh.position.set(Math.cos(a) * 17, 0.7, 16 + Math.sin(a) * 10);
      sh.scale.setScalar(1.5); sh.rotation.y = -a + 1.2; sh.rotation.z = 0.06;
      sh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      group.add(sh);
      circles.push({ x: sh.position.x, z: sh.position.z, r: 4.2, topY: 3 });
    });
  }

  // ---------- crates (breakable) & barrels (explosive) ----------
  const cTex = track(crateTexture());
  const crateMat = track(new T.MeshStandardMaterial({ map: cTex, roughness: 0.85 }));
  const crateSpots = [[-12, -20], [14, -14], [20, 18], [-20, 12], [4, 26], [-6, -30], [28, -6], [-28, -2], [10, 38], [-38, 8]];
  for (const [x, z] of crateSpots) {
    const n = rng() > 0.45 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(track(new T.BoxGeometry(1.15, 1.15, 1.15)), crateMat);
      m.position.set(x + (i ? 0.4 : 0), 0.58 + (i ? 1.15 : 0), z + (i ? 0.3 : 0));
      m.rotation.y = rng() * 0.7; m.castShadow = true; m.receiveShadow = true; group.add(m);
      breakables.push({ mesh: m, x: m.position.x, z: m.position.z, y: m.position.y, hp: 22, alive: true, kind: 'crate' });
    }
    circles.push({ x, z, r: 1.0, topY: 1.3, breakRef: breakables[breakables.length - 1] });
  }
  const bTex = track(barrelTexture());
  const barrelMat = track(new T.MeshStandardMaterial({ map: bTex, roughness: 0.55, metalness: 0.35 }));
  const barrelSpots = [[-18, -16], [18, 14], [26, -18], [-26, 20], [0, 20]];
  for (const [x, z] of barrelSpots) {
    const m = new T.Mesh(track(new T.CylinderGeometry(0.48, 0.48, 1.25, 12)), barrelMat);
    m.position.set(x, 0.63, z); m.castShadow = true; group.add(m);
    barrels.push({ mesh: m, x, z, y: 0.7, hp: 14, alive: true, kind: 'barrel' });
    circles.push({ x, z, r: 0.62, topY: 1.3, breakRef: barrels[barrels.length - 1] });
  }

  // ---------- spawn markers (mission actors place things here) ----------
  function spawnPoints(count, minR = 20, maxR = 46, avoid = []) {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard++ < 300) {
      const a = rng() * Math.PI * 2, r = randRange(rng, minR, maxR);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 10)) continue;
      if (circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) continue;
      if (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 5)) continue;
      pts.push([x, z]);
    }
    return pts;
  }

  let relay = null;
  function createRelay(x, z, label) {
    if (relay) removeRelay();
    const g = new T.Group();
    const base = new T.Mesh(track(new T.CylinderGeometry(1.6, 2.1, 0.7, 12)), trimMat); base.position.y = 0.35; base.castShadow = true; g.add(base);
    const pyl = new T.Mesh(track(new T.CylinderGeometry(0.4, 0.65, 2.6, 8)), wallMat); pyl.position.y = 1.9; pyl.castShadow = true; g.add(pyl);
    const coreM = new T.Mesh(track(new T.OctahedronGeometry(0.55)), track(new T.MeshStandardMaterial({ color: 0x081018, emissive: 0x35e0ff, emissiveIntensity: 2.4, flatShading: true })));
    coreM.position.y = 3.5; g.add(coreM);
    const ring1 = new T.Mesh(track(new T.TorusGeometry(1.15, 0.09, 8, 28)), track(new T.MeshBasicMaterial({ color: 0x63e6ff })));
    ring1.position.y = 3.5; g.add(ring1);
    const ring2 = ring1.clone(); ring2.scale.setScalar(1.35); g.add(ring2);
    const light = new T.PointLight(0x35c8ff, 18, 18, 1.8); light.position.y = 3.5; g.add(light);
    g.position.set(x, 0, z); group.add(g);
    circles.push({ x, z, r: 2.1, topY: 4.4, relay: true });
    relay = { group: g, core: coreM, ring1, ring2, x, z, label };
    return relay;
  }
  function removeRelay() {
    if (!relay) return;
    group.remove(relay.group);
    for (let i = circles.length - 1; i >= 0; i--) if (circles[i].relay) circles.splice(i, 1);
    relay = null;
  }
  // rescue beacon pillar (reusable pool of 3)
  const beacons = [];
  for (let i = 0; i < 3; i++) {
    const g = new T.Group();
    const dome = new T.Mesh(track(new T.SphereGeometry(1.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), track(new T.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.8, flatShading: true })));
    dome.position.y = 0.1; dome.castShadow = true; g.add(dome);
    const pillar = new T.Mesh(track(new T.CylinderGeometry(0.55, 0.85, 16, 10, 1, true)),
      track(new T.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.30, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })));
    pillar.position.y = 8; g.add(pillar);
    const lampM = new T.Mesh(track(new T.SphereGeometry(0.28, 10, 8)), track(new T.MeshStandardMaterial({ color: 0x061206, emissive: 0x4dff7a, emissiveIntensity: 2.6 })));
    lampM.position.y = 1.9; g.add(lampM);
    g.visible = false; group.add(g);
    beacons.push({ group: g, pillar, lampM, x: 0, z: 0 });
  }
  function setBeacon(i, x, z, active) {
    const b = beacons[i]; if (!b) return;
    b.group.position.set(x, 0, z); b.group.visible = active; b.x = x; b.z = z;
  }

  function groundHeight(x, z, feetY = 999) {
    let h = 0;
    if (Math.hypot(x, z) < 13) h = 0.16;
    for (const p of platforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ && p.top <= feetY + 0.6) h = Math.max(h, p.top);
    }
    return h;
  }
  // push a circle (entity xz) out of colliders; feetY gates low obstacles
  function resolveXZ(pos, radius, feetY) {
    for (const c of circles) {
      if (c.breakRef && !c.breakRef.alive) continue;
      if (feetY > (c.topY ?? 99) - 0.4) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const rr = c.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        pos.x = c.x + (dx / d) * rr; pos.z = c.z + (dz / d) * rr;
      }
    }
    for (const b of boxes) {
      if (feetY >= b.top - 0.4) continue;
      const nx = clamp(pos.x, b.minX, b.maxX), nz = clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - nx, dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        if (d2 < 1e-8) { // inside: push along smallest exit
          const l = pos.x - b.minX, r = b.maxX - pos.x, t = pos.z - b.minZ, bt = b.maxZ - pos.z;
          const m = Math.min(l, r, t, bt);
          if (m === l) pos.x = b.minX - radius; else if (m === r) pos.x = b.maxX + radius;
          else if (m === t) pos.z = b.minZ - radius; else pos.z = b.maxZ + radius;
        } else {
          const d = Math.sqrt(d2);
          pos.x = nx + (dx / d) * radius; pos.z = nz + (dz / d) * radius;
        }
      }
    }
    const distC = Math.hypot(pos.x, pos.z);
    if (distC > ARENA_R) { pos.x *= ARENA_R / distC; pos.z *= ARENA_R / distC; }
  }

  let elapsed = 0;
  function update(dt, t) {
    elapsed += dt;
    for (const r of rotators) {
      if (!r.obj) continue;
      if (r.axis === 'offsetX') { r.obj.offset.x = (elapsed * r.speed) % 1; }
      else r.obj.rotation[r.axis] += r.speed * dt;
    }
    for (const p of pulsers) p.mat.emissiveIntensity = p.base + Math.sin(t * p.speed) * p.amp;
    if (relay) {
      relay.ring1.rotation.x += dt * 1.8; relay.ring1.rotation.y += dt * 0.7;
      relay.ring2.rotation.y -= dt * 1.3; relay.ring2.rotation.z += dt * 0.9;
      relay.core.rotation.y += dt * 2.2;
      relay.core.material.emissiveIntensity = 2.2 + Math.sin(t * 3.2) * 0.5;
    }
    for (const b of beacons) {
      if (!b.group.visible) continue;
      b.pillar.material.opacity = 0.24 + Math.sin(t * 4) * 0.08;
      b.lampM.material.emissiveIntensity = 2.4 + Math.sin(t * 5) * 0.8;
    }
  }
  function dispose() {
    scene.remove(group);
    for (const d of disposables) { if (d.dispose) d.dispose(); }
    group.traverse((o) => { if (o.isMesh && o.geometry && !disposables.includes(o.geometry)) o.geometry.dispose(); });
  }
  return {
    group, pal, circles, boxes, platforms, breakables, barrels, spawnPoints,
    groundHeight, resolveXZ, createRelay, removeRelay, setBeacon, beacons,
    get relay() { return relay; },
    update, dispose, skyInfo: pal,
  };
}
export { PALETTES };
