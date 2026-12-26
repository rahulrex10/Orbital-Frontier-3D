// Pooled particles, energy bolts, shockwaves, melee arcs. PS2-style juice:
// additive sparks, hit-stop-friendly bursts, screen-shake drivers live in game.
import * as T from 'three';

const CAP = 2600;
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
        gl_PointSize=aSize*(240.0/max(1.0,-mv.z)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ vec2 uv=gl_PointCoord-0.5; float d=length(uv);
        float a=smoothstep(0.5,0.08,d)*vA; if(a<0.01) discard;
        gl_FragColor=vec4(vC,a); #include <colorspace_fragment> }`,
    });
    this.points = new T.Points(g, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this._tmpC = new T.Color();
    // explosion flash light
    this.flashLight = new T.PointLight(0xffa040, 0, 26, 1.8);
    scene.add(this.flashLight);
    // --- shockwave rings ---
    this.rings = [];
    const ringGeo = new T.RingGeometry(0.82, 1.0, 40);
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
      this.rings.push({ mesh: m, t: 0, dur: 0, maxR: 1 });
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
  sparks(pos, dir, count = 10) { this.burst(pos, { count, colors: [0xffe9a0, 0xffb340, 0xffffff], speed: 9, life: 0.28, size: 4, grav: -6, dir, spread: 0.7 }); }
  explosion(pos, scale = 1, color = 0xff9040) {
    this.burst(pos, { count: Math.round(38 * scale), colors: [color, 0xffd27a, 0xffffff, 0xff5020], speed: 11 * scale, life: 0.7, size: 7 * scale, grav: -5 });
    this.burst(pos, { count: Math.round(12 * scale), colors: [0x555566, 0x333340], speed: 4 * scale, life: 1.1, size: 11 * scale, grav: 2 });
    this.flashLight.position.copy(pos); this.flashLight.intensity = 60 * scale; this.flashLight.color.setHex(color);
    this.shockwave(pos, 4.5 * scale, color);
  }
  puff(pos, color = 0xcfc4b0, n = 2, size = 6) {
    for (let i = 0; i < n; i++)
      this.spawnParticle(pos.x + (Math.random() - 0.5) * 0.4, pos.y + Math.random() * 0.2, pos.z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 1.4, 0.8 + Math.random(), (Math.random() - 0.5) * 1.4, 0.55, size, color, 1.5, 2);
  }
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
  fireBolt(from, dir, speed, { color = 0x63e6ff, dmg = 9, fromPlayer = true, heavy = false, onHit = null, len = 1.6 } = {}) {
    const b = this.bolts.find((x) => !x.active);
    if (!b) return null;
    b.active = true; b.dmg = dmg; b.fromPlayer = fromPlayer; b.heavy = heavy; b.onHit = onHit;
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
  update(dt, onMove) {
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
      if (onMove && onMove(b, b.prev, b.grp.position)) { b.active = false; b.grp.visible = false; continue; }
      if (b.life <= 0) { b.active = false; b.grp.visible = false; }
    }
  }
  clearBolts() { for (const b of this.bolts) { b.active = false; b.grp.visible = false; } }
}
