// Pooled particles, energy bolts, comic smoke puffs, ink starbursts, inked shard debris, melee arcs.
// 100% DOM-free (uses DataTexture only, no document.createElement).
import * as T from 'three';
import { makeBody, stepBody } from './physics.js';
import { toCelMaterial } from './toon.js';

const CAP = 2600;

function makeComicSmokeTexture() {
  const S = 128;
  const data = new Uint8Array(S * S * 4);
  const lobes = [
    [0.50, 0.52, 0.30],
    [0.34, 0.56, 0.21],
    [0.66, 0.54, 0.22],
    [0.44, 0.36, 0.21],
    [0.60, 0.38, 0.19],
  ];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S;
      const v = (y + 0.5) / S;
      let d = 999;
      for (const [cx, cy, r] of lobes) {
        const ld = Math.hypot(u - cx, v - cy) - r;
        if (ld < d) d = ld;
      }
      const idx = (y * S + x) * 4;
      if (d > 0.025) {
        data[idx] = data[idx + 1] = data[idx + 2] = data[idx + 3] = 0;
      } else if (d > -0.028) {
        // Crisp comic ink rim
        const a = Math.max(0, Math.min(255, Math.round((1 - Math.max(0, d) / 0.025) * 235)));
        data[idx] = 18; data[idx + 1] = 20; data[idx + 2] = 28; data[idx + 3] = a;
      } else {
        // Flat two-tone cel cloud fill
        const shade = v < 0.48 ? 248 : 210;
        data[idx] = shade; data[idx + 1] = shade; data[idx + 2] = shade; data[idx + 3] = 240;
      }
    }
  }
  const tex = new T.DataTexture(data, S, S, T.RGBAFormat, T.UnsignedByteType);
  tex.minFilter = T.LinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeShardGeometry() {
  const geo = new T.CylinderGeometry(0.14, 0.56, 1.15, 5, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    pos.setXYZ(i, x + y * 0.18, y * (x > 0 ? 1.08 : 0.92), z - y * 0.12);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeStarburstGeometry(points = 10, outerR = 1.0, innerR = 0.42, holeR = 0.22) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  if (holeR > 0) {
    const hole = new T.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return new T.ShapeGeometry(shape);
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    // --- particle points pool ---
    this.pos = new Float32Array(CAP * 3);
    this.col = new Float32Array(CAP * 3);
    this.size = new Float32Array(CAP);
    this.alpha = new Float32Array(CAP);
    this.vel = new Float32Array(CAP * 3);
    this.life = new Float32Array(CAP); this.maxLife = new Float32Array(CAP);
    this.grav = new Float32Array(CAP); this.drag = new Float32Array(CAP);
    this.head = 0; this.alive = 0;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3));
    g.setAttribute('aColor', new T.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new T.BufferAttribute(this.size, 1));
    g.setAttribute('aAlpha', new T.BufferAttribute(this.alpha, 1));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vC; varying float vA;
        void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=min(18.0,aSize*(21.0/max(1.0,-mv.z))); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ vec2 uv=gl_PointCoord-0.5; float d=length(uv);
        float a=smoothstep(0.5,0.08,d)*vA; if(a<0.01) discard;
        gl_FragColor=vec4(vC,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    this.points = new T.Points(g, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this._tmpC = new T.Color();
    // explosion flash light
    this.flashLight = new T.PointLight(0xffa040, 0, 30, 2); // physical inverse-square falloff
    scene.add(this.flashLight);
    // --- shockwave rings ---
    this.rings = [];
    const ringGeo = new T.RingGeometry(0.82, 1.0, 40);
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
      this.rings.push({ mesh: m, t: 0, dur: 0, maxR: 1 });
    }
    // --- comic ink starburst rings ---
    this.starbursts = [];
    const starOuterGeo = makeStarburstGeometry(10, 1.0, 0.44, 0.16);
    const starInkGeo = makeStarburstGeometry(10, 1.13, 0.50, 0.12);
    for (let i = 0; i < 12; i++) {
      const grp = new T.Group();
      const ink = new T.Mesh(starInkGeo, new T.MeshBasicMaterial({ color: 0x0b0d14, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      ink.userData.isOutline = true;
      const core = new T.Mesh(starOuterGeo, new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      core.position.z = 0.01;
      grp.add(ink, core);
      grp.visible = false;
      scene.add(grp);
      this.starbursts.push({ grp, ink, core, t: 0, dur: 0.24, maxScale: 1 });
    }
    // --- melee slash arcs ---
    this.slashes = [];
    const slashGeo = new T.TorusGeometry(1.7, 0.09, 6, 22, Math.PI * 1.15);
    for (let i = 0; i < 4; i++) {
      const m = new T.Mesh(slashGeo, new T.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.rotation.x = Math.PI / 2.3; scene.add(m);
      this.slashes.push({ mesh: m, t: 0 });
    }
    // --- bolt pool ---
    this.bolts = [];
    const boltGeo = new T.CylinderGeometry(0.05, 0.05, 1, 6);
    boltGeo.translate(0, 0.5, 0); // origin at tail, extends +Y*len
    for (let i = 0; i < 90; i++) {
      const core = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
      const halo = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false }));
      halo.scale.set(2.6, 1, 2.6);
      const grp = new T.Group(); grp.add(core, halo); grp.visible = false; scene.add(grp);
      this.bolts.push({ grp, core, halo, active: false, vel: new T.Vector3(), life: 0, dmg: 0, fromPlayer: true, heavy: false, onHit: null, prev: new T.Vector3() });
    }
    // --- faceted inked shard debris pool (replaces untextured cubes) ---
    this.voxCap = 260;
    const shardGeo = makeShardGeometry();
    this.voxMesh = new T.InstancedMesh(shardGeo,
      toCelMaterial(new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0.14 }), { rimColor: 0xffd27a, rimStrength: 0.25, halftone: false }),
      this.voxCap);
    this.voxMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.voxMesh.castShadow = true;
    this.voxMesh.frustumCulled = false;
    scene.add(this.voxMesh);
    this.voxOutlineMesh = new T.InstancedMesh(shardGeo,
      new T.MeshBasicMaterial({ color: 0x0b0d14, side: T.BackSide }), this.voxCap);
    this.voxOutlineMesh.userData.isOutline = true;
    this.voxOutlineMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.voxOutlineMesh.castShadow = false;
    this.voxOutlineMesh.frustumCulled = false;
    scene.add(this.voxOutlineMesh);
    this.vox = []; this._voxHead = 0;
    this._voxDummy = new T.Object3D();
    this._zeroM = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.voxCap; i++) {
      this.vox.push({ body: null, life: 0, maxLife: 1, size: 0.3, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0 });
      this.voxMesh.setMatrixAt(i, this._zeroM);
      this.voxOutlineMesh.setMatrixAt(i, this._zeroM);
      this.voxMesh.setColorAt(i, this._tmpC.setHex(0xffffff));
    }
    if (this.voxMesh.instanceColor) this.voxMesh.instanceColor.setUsage(T.DynamicDrawUsage);
    // --- flat comic smoke sprite pool (DOM-free DataTexture) ---
    this.smokes = []; this._smokeHead = 0;
    const smokeTex = makeComicSmokeTexture();
    for (let i = 0; i < 44; i++) {
      const m = new T.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false });
      const sp = new T.Sprite(m); sp.visible = false; scene.add(sp);
      this.smokes.push({ sp, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size: 2, end: 5, peak: 0.82 });
    }
    // --- persistent ground trail ribbon (skid / dash marks, one draw call) ---
    this.trailPts = []; this.trailMax = 90;
    {
      const g = new T.BufferGeometry();
      this._trailPos = new Float32Array(this.trailMax * 2 * 3);
      this._trailCol = new Float32Array(this.trailMax * 2 * 4);
      g.setAttribute('position', new T.BufferAttribute(this._trailPos, 3));
      g.setAttribute('color', new T.BufferAttribute(this._trailCol, 4));
      const idx = new Uint16Array((this.trailMax - 1) * 6);
      for (let i = 0; i < this.trailMax - 1; i++) { const a = i * 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6); }
      g.setIndex(new T.BufferAttribute(idx, 1));
      this.trailMesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
      this.trailMesh.frustumCulled = false; this.trailMesh.renderOrder = 1; this.trailMesh.visible = false;
      scene.add(this.trailMesh);
    }
    this._up = new T.Vector3(0, 1, 0); this._dir = new T.Vector3();
  }
  spawnParticle(x, y, z, vx, vy, vz, life, size, colorHex, grav = 0, drag = 0) {
    const i = this.head; this.head = (this.head + 1) % CAP;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this._tmpC.setHex(colorHex);
    this.col[i * 3] = this._tmpC.r; this.col[i * 3 + 1] = this._tmpC.g; this.col[i * 3 + 2] = this._tmpC.b;
    this.life[i] = life; this.maxLife[i] = life; this.size[i] = size; this.alpha[i] = 1;
    this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(pos, { count = 16, colors = [0xffc060, 0xffffff, 0xff8030], speed = 7, life = 0.5, size = 5, grav = -9, dir = null, spread = 1 } = {}) {
    for (let n = 0; n < count; n++) {
      let vx = (Math.random() - 0.5) * 2, vy = (Math.random() - 0.5) * 2, vz = (Math.random() - 0.5) * 2;
      const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      if (dir) { vx = vx * spread + dir.x; vy = vy * spread + dir.y; vz = vz * spread + dir.z; const ll = Math.hypot(vx, vy, vz) || 1; vx /= ll; vy /= ll; vz /= ll; }
      const sp = speed * (0.3 + Math.random() * 0.7);
      this.spawnParticle(pos.x, pos.y, pos.z, vx * sp, vy * sp, vz * sp,
        life * (0.5 + Math.random() * 0.8), size * (0.6 + Math.random() * 0.8),
        colors[(Math.random() * colors.length) | 0], grav, 1.2);
    }
  }
  sparks(pos, dir, count = 10) {
    this.burst(pos, { count, colors: [0xffe9a0, 0xffb340, 0xffffff], speed: 9, life: 0.28, size: 4, grav: -6, dir, spread: 0.7 });
    if (count >= 12) this.starburst(pos, 0.9, 0xffe490);
  }
  explosion(pos, scale = 1, color = 0xff9040) {
    this.burst(pos, { count: Math.round(38 * scale), colors: [color, 0xffd27a, 0xffffff, 0xff5020], speed: 11 * scale, life: 0.7, size: 7 * scale, grav: -5 });
    this.burst(pos, { count: Math.round(12 * scale), colors: [0x555566, 0x333340], speed: 4 * scale, life: 1.1, size: 11 * scale, grav: 2 });
    this.smokePuff(pos, { count: Math.round(6 * scale), color: 0xc2b8a8, size: 2.2 * scale, life: 1.35, spread: 1.5 * scale, peak: 0.85 });
    this.flashLight.position.copy(pos); this.flashLight.intensity = 110 * scale; this.flashLight.color.setHex(color);
    this.shockwave(pos, 4.5 * scale, color);
    this.starburst(pos, 1.9 * scale, color);
  }
  puff(pos, color = 0xcfc4b0, n = 2, size = 6) {
    for (let i = 0; i < n; i++)
      this.spawnParticle(pos.x + (Math.random() - 0.5) * 0.4, pos.y + Math.random() * 0.2, pos.z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 1.4, 0.8 + Math.random(), (Math.random() - 0.5) * 1.4, 0.55, size, color, 1.5, 2);
  }
  // Voxel crumble: fill a box volume with chunks, then let physics take them.
  voxelBurst(pos, { count = 26, colors = [0xc8a06a, 0x8a6a3e, 0xa8845a], box = 1.15, speed = 7, life = 1.6, up = 2.6 } = {}) {
    const n = Math.max(2, Math.ceil(Math.cbrt(count)));
    const chunk = box / n;
    for (let ix = 0; ix < n; ix++) for (let iy = 0; iy < n; iy++) for (let iz = 0; iz < n; iz++) {
      const i = this._voxHead; this._voxHead = (this._voxHead + 1) % this.voxCap;
      const v = this.vox[i];
      const ox = (ix / (n - 1) - 0.5) * box, oy = (iy / (n - 1) - 0.5) * box, oz = (iz / (n - 1) - 0.5) * box;
      const px = pos.x + ox, py = Math.max(0.15, pos.y + oy), pz = pos.z + oz;
      const ol = Math.hypot(ox, oy, oz) || 1;
      const sp = speed * (0.35 + Math.random() * 0.75);
      v.body = makeBody(px, py, pz, {
        vx: (ox / ol) * sp + (Math.random() - 0.5) * 2.5,
        vy: (oy / ol) * sp * 0.7 + up * Math.random() + 1.2,
        vz: (oz / ol) * sp + (Math.random() - 0.5) * 2.5,
        radius: chunk * 0.45, restitution: 0.38, friction: 2.6,
      });
      v.size = chunk * (0.85 + Math.random() * 0.35);
      v.maxLife = v.life = life * (0.7 + Math.random() * 0.6);
      v.rx = Math.random() * 6.3; v.ry = Math.random() * 6.3; v.rz = Math.random() * 6.3;
      v.wx = (Math.random() - 0.5) * 11; v.wy = (Math.random() - 0.5) * 11; v.wz = (Math.random() - 0.5) * 11;
      this.voxMesh.setColorAt(i, this._tmpC.setHex(colors[(Math.random() * colors.length) | 0]));
    }
    if (this.voxMesh.instanceColor) this.voxMesh.instanceColor.needsUpdate = true;
  }
  // Flat comic smoke billboards with crisp ink contours (explosions, impacts, landings).
  smokePuff(pos, { count = 5, color = 0xc8bca8, size = 2.1, life = 1.0, spread = 1.3, up = 1.7, peak = 0.82 } = {}) {
    for (let k = 0; k < count; k++) {
      const i = this._smokeHead; this._smokeHead = (this._smokeHead + 1) % this.smokes.length;
      const s = this.smokes[i];
      s.sp.visible = true;
      s.sp.position.set(pos.x + (Math.random() - 0.5) * spread, pos.y + Math.random() * 0.5, pos.z + (Math.random() - 0.5) * spread);
      s.sp.material.color.setHex(color);
      s.sp.material.rotation = Math.random() * 6.3;
      s.size = size * (0.55 + Math.random() * 0.55);
      s.end = s.size * (1.85 + Math.random() * 0.9);
      s.vx = (Math.random() - 0.5) * 1.6; s.vz = (Math.random() - 0.5) * 1.6; s.vy = up * (0.5 + Math.random());
      s.maxLife = s.life = life * (0.7 + Math.random() * 0.6);
      s.peak = Math.max(peak, 0.72);
      s.sp.scale.set(s.size, s.size, 1);
      s.sp.material.opacity = 0;
    }
  }
  starburst(pos, scale = 1, color = 0xffd27a) {
    const sb = this.starbursts.find((x) => !x.grp.visible) || this.starbursts[0];
    sb.grp.visible = true;
    sb.grp.position.set(pos.x, Math.max(0.25, pos.y), pos.z);
    sb.grp.rotation.set(Math.random() * 0.8 - 0.4, Math.random() * Math.PI * 2, Math.random() * 0.5 - 0.25);
    sb.core.material.color.setHex(color);
    sb.core.material.opacity = 0.95;
    sb.ink.material.opacity = 0.95;
    sb.t = 0;
    sb.dur = 0.24;
    sb.maxScale = Math.max(0.4, scale);
    sb.grp.scale.setScalar(0.2 * sb.maxScale);
  }
  // Drop a persistent ground-trail point (dash skid marks, brute charge trails).
  addTrailPoint(x, y, z, w = 0.7, colorHex = 0x0a0a0d, life = 6) {
    const c = this._tmpC.setHex(colorHex);
    this.trailPts.push({ x, y, z, w, r: c.r, g: c.g, b: c.b, age: 0, life });
    if (this.trailPts.length > this.trailMax) this.trailPts.shift();
  }
  clearTrail() { this.trailPts.length = 0; this.trailMesh.visible = false; }
  shockwave(pos, maxR, color = 0xffc060) {
    const r = this.rings.find((x) => !x.mesh.visible) || this.rings[0];
    r.mesh.visible = true; r.mesh.position.set(pos.x, Math.max(0.15, pos.y - 0.4), pos.z);
    r.mesh.material.color.setHex(color); r.t = 0; r.dur = 0.42; r.maxR = maxR;
  }
  slash(pos, yaw) {
    const s = this.slashes.find((x) => !x.mesh.visible) || this.slashes[0];
    s.mesh.visible = true; s.mesh.position.set(pos.x, pos.y + 1.1, pos.z);
    s.mesh.rotation.set(Math.PI / 2.3, 0, -yaw + Math.PI / 2); s.t = 0;
    s.mesh.scale.setScalar(0.7);
  }
  fireBolt(from, dir, speed, { color = 0x63e6ff, dmg = 9, fromPlayer = true, heavy = false, onHit = null, len = 1.6, owner = null } = {}) {
    const b = this.bolts.find((x) => !x.active);
    if (!b) return null;
    b.active = true; b.dmg = dmg; b.fromPlayer = fromPlayer; b.heavy = heavy; b.onHit = onHit; b.owner = owner;
    b.life = heavy ? 2.2 : 1.4;
    b.grp.visible = true;
    b.grp.position.copy(from); b.prev.copy(from);
    this._dir.copy(dir).normalize();
    b.vel.copy(this._dir).multiplyScalar(speed);
    b.grp.quaternion.setFromUnitVectors(this._up, this._dir);
    b.grp.scale.set(heavy ? 2.6 : 1, len * (heavy ? 1.7 : 1), heavy ? 2.6 : 1);
    b.core.material.color.setHex(color); b.halo.material.color.setHex(color);
    if (heavy) { b.core.material.color.setHex(0xffffff); }
    return b;
  }
  // onMove(bolt, from, to) -> true if bolt consumed (hit something)
  update(dt, onMove, groundFn = null) {
    // particles
    for (let i = 0; i < CAP; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const t = Math.max(0, this.life[i] / this.maxLife[i]);
      this.alpha[i] = t < 0.35 ? t / 0.35 : 1;
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= dr; this.vel[i * 3 + 2] *= dr;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * dr + this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < 0.05 && this.grav[i] < 0) { this.pos[i * 3 + 1] = 0.05; this.vel[i * 3 + 1] *= -0.4; }
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aAlpha.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
    // flash decay
    if (this.flashLight.intensity > 0) this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 260);
    // rings
    for (const r of this.rings) {
      if (!r.mesh.visible) continue;
      r.t += dt; const k = r.t / r.dur;
      if (k >= 1) { r.mesh.visible = false; continue; }
      const s = 0.3 + (r.maxR - 0.3) * (1 - (1 - k) * (1 - k));
      r.mesh.scale.setScalar(s); r.mesh.material.opacity = 0.85 * (1 - k);
    }
    // comic starburst rings
    for (const sb of this.starbursts) {
      if (!sb.grp.visible) continue;
      sb.t += dt;
      const k = sb.t / sb.dur;
      if (k >= 1) { sb.grp.visible = false; continue; }
      const ease = 1 - (1 - k) * (1 - k);
      sb.grp.scale.setScalar((0.25 + ease * 0.95) * sb.maxScale);
      sb.grp.rotation.z += dt * 4.2;
      const op = 1 - k * k;
      sb.core.material.opacity = 0.95 * op;
      sb.ink.material.opacity = 0.95 * op;
    }
    for (const s of this.slashes) {
      if (!s.mesh.visible) continue;
      s.t += dt; const k = s.t / 0.22;
      if (k >= 1) { s.mesh.visible = false; continue; }
      s.mesh.scale.setScalar(0.7 + k * 0.55); s.mesh.material.opacity = 0.9 * (1 - k);
      s.mesh.rotation.z -= dt * 9;
    }
    // bolts
    this._to = this._to || new T.Vector3();
    for (const b of this.bolts) {
      if (!b.active) continue;
      b.life -= dt;
      b.prev.copy(b.grp.position);
      b.grp.position.addScaledVector(b.vel, dt);
      if (b.heavy) { // heavy bolts are missiles: smoke + spark trail
        if (Math.random() < dt * 42) this.spawnParticle(b.grp.position.x, b.grp.position.y, b.grp.position.z, (Math.random() - 0.5) * 1.2, 0.6 + Math.random(), (Math.random() - 0.5) * 1.2, 0.5, 5, Math.random() < 0.6 ? 0xff9040 : 0x8a7a66, 1.5, 1.5);
        if (Math.random() < dt * 14) this.smokePuff(b.grp.position, { count: 1, color: 0x9a8d78, size: 1.3, life: 0.8, spread: 0.3, peak: 0.3 });
      } else if (Math.random() < dt * 22) {
        this.spawnParticle(b.grp.position.x, b.grp.position.y, b.grp.position.z, 0, 0.2, 0, 0.22, 3.2, b.fromPlayer ? 0x63e6ff : 0xff7a4d, 0, 1);
      }
      if (onMove && onMove(b, b.prev, b.grp.position)) { b.active = false; b.owner = null; b.grp.visible = false; continue; }
      if (b.life <= 0) { b.active = false; b.owner = null; b.grp.visible = false; }
    }
    // inked faceted shard debris rigid-body simulation
    let voxDirty = false;
    for (let i = 0; i < this.voxCap; i++) {
      const v = this.vox[i];
      if (v.life <= 0) continue;
      v.life -= dt;
      if (v.life <= 0) {
        this.voxMesh.setMatrixAt(i, this._zeroM);
        this.voxOutlineMesh.setMatrixAt(i, this._zeroM);
        voxDirty = true;
        continue;
      }
      const floorY = groundFn ? groundFn(v.body.x, v.body.z) : 0;
      stepBody(v.body, dt, floorY);
      v.rx += v.wx * dt; v.ry += v.wy * dt; v.rz += v.wz * dt;
      const d = this._voxDummy, b = v.body;
      const sc = Math.max(0.001, v.size * (v.life < 0.3 ? v.life / 0.3 : 1));
      d.position.set(b.x, b.y, b.z);
      d.rotation.set(v.rx, v.ry, v.rz);
      d.scale.setScalar(sc);
      d.updateMatrix();
      this.voxMesh.setMatrixAt(i, d.matrix);
      d.scale.setScalar(sc * 1.16);
      d.updateMatrix();
      this.voxOutlineMesh.setMatrixAt(i, d.matrix);
      voxDirty = true;
    }
    if (voxDirty) {
      this.voxMesh.instanceMatrix.needsUpdate = true;
      this.voxOutlineMesh.instanceMatrix.needsUpdate = true;
    }
    // smoke sprites
    for (const s of this.smokes) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.sp.visible = false; s.sp.material.opacity = 0; continue; }
      const k = 1 - s.life / s.maxLife;
      const dr = Math.exp(-1.4 * dt);
      s.vx *= dr; s.vz *= dr; s.vy = s.vy * dr + 0.55 * dt;
      s.sp.position.x += s.vx * dt; s.sp.position.y += s.vy * dt; s.sp.position.z += s.vz * dt;
      const sc2 = s.size + (s.end - s.size) * k;
      s.sp.scale.set(sc2, sc2, 1);
      s.sp.material.opacity = s.peak * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
    }
    // ground trail ribbon rebuild (age, fade, orient quads along travel dir)
    {
      const pts = this.trailPts;
      while (pts.length && pts[0].age > pts[0].life) pts.shift();
      this.trailMesh.visible = pts.length >= 2;
      if (this.trailMesh.visible) {
        for (let i = 0; i < pts.length; i++) pts[i].age += dt;
        const P = this._trailPos, C = this._trailCol;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], pn = pts[Math.min(i + 1, pts.length - 1)], pp = pts[Math.max(i - 1, 0)];
          let dx = pn.x - pp.x, dz = pn.z - pp.z;
          const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
          const px = -dz * p.w * 0.5, pz = dx * p.w * 0.5;
          const vi = i * 6, ci = i * 8;
          P[vi] = p.x - px; P[vi + 1] = p.y + 0.04; P[vi + 2] = p.z - pz;
          P[vi + 3] = p.x + px; P[vi + 4] = p.y + 0.04; P[vi + 5] = p.z + pz;
          const lifeFade = Math.max(0, 1 - p.age / p.life);
          const a = 0.6 * Math.min(1, lifeFade * 1.6) * Math.min(1, p.age / 0.12 + 0.25);
          C[ci] = p.r; C[ci + 1] = p.g; C[ci + 2] = p.b; C[ci + 3] = a;
          C[ci + 4] = p.r; C[ci + 5] = p.g; C[ci + 6] = p.b; C[ci + 7] = a;
        }
        const g = this.trailMesh.geometry;
        g.setDrawRange(0, (pts.length - 1) * 6);
        g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
      }
    }
  }
  clearBolts() { for (const b of this.bolts) { b.active = false; b.owner = null; b.grp.visible = false; } }
}
