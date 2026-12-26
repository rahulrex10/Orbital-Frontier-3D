// Procedurally-built + procedurally-animated hero pilot "Verrin".
// Model forward is local +Z. Joint pivots are Groups; animate() poses them.
import * as T from 'three';
import { clamp, lerp } from './tuning.js';

const std = (c, rough = 0.55, metal = 0.25, emissive = 0x000000, ei = 1) =>
  new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, flatShading: true, emissive, emissiveIntensity: ei });

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function cyl(r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 10) {
  const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; return m;
}
function grp(x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); return g; }

export function buildHero() {
  const suit = std(0xe8e2d0, 0.5, 0.2);        // off-white ceramic
  const suit2 = std(0x2b4a8f, 0.5, 0.3);       // command blue
  const dark = std(0x23262e, 0.6, 0.4);
  const gold = std(0xf59b23, 0.4, 0.6);
  const red = std(0xc62f3b, 0.5, 0.3);
  const glowCyan = std(0x0b2b33, 0.3, 0.1, 0x22d3ee, 2.2);
  const glowOrange = std(0x331303, 0.3, 0.1, 0xff7b2f, 2.4);
  const visor = new T.MeshStandardMaterial({ color: 0x0a2030, roughness: 0.15, metalness: 0.7, emissive: 0x1fb6d6, emissiveIntensity: 0.55, flatShading: true });

  const root = new T.Group();
  const hips = grp(0, 0.98, 0); root.add(hips);
  hips.add(box(0.42, 0.22, 0.26, suit2, 0, 0.02, 0));                 // pelvis
  hips.add(box(0.44, 0.09, 0.28, dark, 0, 0.12, 0));                  // belt
  hips.add(box(0.12, 0.08, 0.03, glowCyan, 0, 0.12, 0.15));           // buckle light

  const torso = grp(0, 0.1, 0); hips.add(torso);
  const chest = box(0.52, 0.5, 0.3, suit, 0, 0.28, 0); torso.add(chest);
  torso.add(box(0.54, 0.16, 0.32, suit2, 0, 0.47, 0));                 // upper chest plate
  torso.add(box(0.3, 0.22, 0.04, gold, 0, 0.3, 0.16));                 // chest plate inset
  torso.add(box(0.1, 0.1, 0.03, glowCyan, -0.12, 0.34, 0.17));         // core light
  torso.add(box(0.1, 0.1, 0.03, glowCyan, 0.12, 0.34, 0.17));
  const collar = new T.Mesh(new T.TorusGeometry(0.19, 0.055, 8, 14), gold);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.55, 0); collar.castShadow = true; torso.add(collar);

  // head / helmet
  const head = grp(0, 0.62, 0); torso.add(head);
  const helmet = new T.Mesh(new T.SphereGeometry(0.24, 14, 11), suit);
  helmet.position.y = 0.14; helmet.castShadow = true; head.add(helmet);
  const visorMesh = box(0.3, 0.13, 0.1, visor, 0, 0.14, 0.17); visorMesh.rotation.x = 0.12; head.add(visorMesh);
  head.add(box(0.34, 0.07, 0.2, suit2, 0, -0.02, 0.02));               // jaw guard
  head.add(box(0.06, 0.12, 0.3, red, 0, 0.34, -0.03));                 // crest fin
  head.add(cyl(0.012, 0.012, 0.3, dark, 0.17, 0.34, -0.08));           // antenna
  const antTip = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), glowCyan);
  antTip.position.set(0.17, 0.5, -0.08); head.add(antTip);
  for (const s of [-1, 1]) head.add(cyl(0.07, 0.07, 0.08, suit2, s * 0.23, 0.12, 0)).children;
  head.children.forEach((c) => { if (c.geometry && c.geometry.type === 'CylinderGeometry' && Math.abs(c.position.x) > 0.2) c.rotation.z = Math.PI / 2; });

  // jetpack on back (-Z)
  const pack = grp(0, 0.3, -0.24); torso.add(pack);
  pack.add(box(0.38, 0.44, 0.16, dark, 0, 0, 0));
  const nozzleTips = [];
  for (const s of [-1, 1]) {
    pack.add(cyl(0.07, 0.09, 0.3, gold, s * 0.11, 0.05, -0.03));
    const nz = cyl(0.045, 0.06, 0.1, glowOrange, s * 0.11, -0.14, -0.03);
    pack.add(nz); nozzleTips.push(nz);
    pack.add(box(0.1, 0.2, 0.05, glowCyan, s * 0.11, 0.12, -0.1));
  }

  function arm(side) { // side -1 left, +1 right
    const sh = grp(side * 0.33, 0.46, 0); torso.add(sh);
    const pad = box(0.2, 0.16, 0.22, side > 0 ? gold : suit2, side * 0.03, 0.03, 0); sh.add(pad);
    sh.add(box(0.15, 0.3, 0.17, suit, 0, -0.18, 0));                    // upper arm
    const el = grp(0, -0.34, 0); sh.add(el);
    el.add(box(0.13, 0.28, 0.15, suit2, 0, -0.14, 0));                  // forearm
    el.add(box(0.14, 0.1, 0.16, dark, 0, -0.28, 0));                    // glove
    return { sh, el };
  }
  const armL = arm(-1), armR = arm(1);

  // blaster in right hand, barrel along +Z
  const gun = grp(0, -0.3, 0.06); armR.el.add(gun);
  gun.add(box(0.11, 0.16, 0.42, dark, 0, 0.02, 0.1));
  gun.add(box(0.07, 0.09, 0.3, gold, 0, 0.09, 0.14));
  const barrel = cyl(0.03, 0.035, 0.34, suit2, 0, 0.04, 0.36); barrel.rotation.x = Math.PI / 2; gun.add(barrel);
  gun.add(box(0.05, 0.05, 0.1, glowCyan, 0, 0.04, 0.52));
  for (const s of [-1, 1]) gun.add(box(0.03, 0.06, 0.16, glowCyan, s * 0.07, 0.02, 0.12));
  const muzzle = new T.Object3D(); muzzle.position.set(0, 0.04, 0.58); gun.add(muzzle);
  const muzzleFlashMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
  const flash = new T.Mesh(new T.ConeGeometry(0.11, 0.34, 8), muzzleFlashMat);
  flash.rotation.x = Math.PI / 2; // cone tip forward (+Z) flash.position.set(0, 0.04, 0.66); flash.visible = false; gun.add(flash);

  function leg(side) {
    const hip = grp(side * 0.14, -0.06, 0); hips.add(hip);
    hip.add(box(0.18, 0.42, 0.2, suit, 0, -0.2, 0));                    // thigh
    hip.add(box(0.19, 0.12, 0.21, suit2, 0, -0.1, 0));                  // thigh plate
    const knee = grp(0, -0.44, 0); hip.add(knee);
    knee.add(box(0.15, 0.4, 0.17, suit2, 0, -0.19, 0));                 // shin
    knee.add(box(0.16, 0.12, 0.24, dark, 0, -0.42, 0.05));              // boot
    knee.add(box(0.16, 0.04, 0.05, glowCyan, 0, -0.3, -0.1));           // heel light
    return { hip, knee };
  }
  const legL = leg(-1), legR = leg(1);

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  const P = { hips, torso, head, armL, armR, legL, legR, gun, muzzle, flash, nozzleTips, pack };
  let runPhase = Math.random() * 6, t = 0, flashT = 0;
  // state: {speed, grounded, vy, aiming, firing, meleeT(-1 idle), dashing, hurtT, deadT(-1 alive), jetting, aimPitch, crouch}
  function animate(dt, s) {
    t += dt;
    const sp = s.speed || 0;
    const speedN = clamp(sp / 8, 0, 1.4);
    runPhase += dt * (4 + sp * 1.35);
    const swing = Math.sin(runPhase) * (0.25 + 0.55 * speedN);
    const grounded = s.grounded !== false;
    const air = !grounded;

    // bob + breathing
    const bob = grounded ? Math.abs(Math.sin(runPhase)) * 0.09 * speedN : 0;
    const breathe = Math.sin(t * 2.1) * 0.012 * (1 - speedN);
    P.hips.position.y = 0.98 + bob + breathe - (s.crouch ? 0.22 : 0);
    // torso lean: sprint/dash lean-in, air tilt by vy
    let lean = 0.06 + speedN * 0.22 + (s.dashing ? 0.45 : 0);
    if (air) lean += clamp(-(s.vy || 0) * 0.012, -0.25, 0.35);
    if (s.deadT >= 0) lean = -0.2;
    P.torso.rotation.x = lean + (s.hurtT > 0 ? -0.35 * s.hurtT : 0);
    P.torso.rotation.y = (s.aiming ? -0.35 : 0) + Math.sin(runPhase) * 0.08 * speedN + (s.meleeT >= 0 ? Math.sin(s.meleeT * Math.PI) * -0.7 : 0);
    P.torso.rotation.z = Math.sin(runPhase) * 0.05 * speedN;

    // head
    P.head.rotation.x = (s.aimPitch || 0) * 0.5 - lean * 0.55 + (s.hurtT > 0 ? -0.3 * s.hurtT : 0);
    P.head.rotation.y = s.aiming ? 0.3 : Math.sin(t * 0.7) * 0.06 * (1 - speedN);

    // legs
    if (s.deadT >= 0) {
      P.legL.hip.rotation.x = 0.15; P.legR.hip.rotation.x = -0.1;
      P.legL.knee.rotation.x = 0.25; P.legR.knee.rotation.x = 0.4;
    } else if (air) {
      const spread = s.jetting ? 0.35 : 0.55;
      P.legL.hip.rotation.x = lerp(P.legL.hip.rotation.x, -0.5, 0.15);
      P.legR.hip.rotation.x = lerp(P.legR.hip.rotation.x, 0.35, 0.15);
      P.legL.hip.rotation.z = spread * 0.3; P.legR.hip.rotation.z = -spread * 0.3;
      P.legL.knee.rotation.x = lerp(P.legL.knee.rotation.x, 0.7, 0.2);
      P.legR.knee.rotation.x = lerp(P.legR.knee.rotation.x, 0.45, 0.2);
    } else {
      P.legL.hip.rotation.z = 0; P.legR.hip.rotation.z = 0;
      P.legL.hip.rotation.x = swing; P.legR.hip.rotation.x = -swing;
      P.legL.knee.rotation.x = Math.max(0.08, -Math.sin(runPhase - 0.6)) * (0.25 + 0.95 * speedN);
      P.legR.knee.rotation.x = Math.max(0.08, Math.sin(runPhase - 0.6)) * (0.25 + 0.95 * speedN);
      if (s.crouch) { P.legL.hip.rotation.x = -0.7; P.legR.hip.rotation.x = -0.5; P.legL.knee.rotation.x = 1.1; P.legR.knee.rotation.x = 1.2; }
    }

    // arms
    const aimX = -Math.PI / 2 + (s.aimPitch || 0) + 0.12; // raise to horizontal (+Z); aimPitch=-camPitch
    if (s.meleeT >= 0) {
      const m = s.meleeT;
      const sweep = Math.sin(m * Math.PI);
      P.armR.sh.rotation.x = lerp(-2.4, -0.4, m) + 0.2;
      P.armR.sh.rotation.z = lerp(0.9, -1.1, m) * (0.4 + 0.6 * sweep);
      P.armR.el.rotation.x = -0.5 + sweep * 0.4;
      P.armL.sh.rotation.x = 0.5 * sweep; P.armL.sh.rotation.z = 0.5;
    } else if (s.aiming || s.firing) {
      P.armR.sh.rotation.x = aimX + (s.firing ? Math.sin(t * 60) * 0.02 : 0);
      P.armR.sh.rotation.z = -0.12;
      P.armR.el.rotation.x = -0.08;
      P.armL.sh.rotation.x = aimX * 0.82 + 0.25;
      P.armL.sh.rotation.z = 0.55; P.armL.el.rotation.x = -0.55;
    } else if (air) {
      P.armR.sh.rotation.x = lerp(P.armR.sh.rotation.x, -0.7, 0.12);
      P.armR.sh.rotation.z = -0.5; P.armL.sh.rotation.z = 0.5;
      P.armR.el.rotation.x = -0.4; P.armL.el.rotation.x = -0.4;
      P.armL.sh.rotation.x = lerp(P.armL.sh.rotation.x, -0.4, 0.12);
    } else {
      P.armR.sh.rotation.x = -swing * 0.7 - 0.15;
      P.armL.sh.rotation.x = swing * 0.7 - 0.15;
      P.armR.sh.rotation.z = -0.12; P.armL.sh.rotation.z = 0.12;
      P.armR.el.rotation.x = -0.55 - speedN * 0.3;   // blaster hand cocked
      P.armL.el.rotation.x = -0.35 - speedN * 0.25;
    }
    if (s.hurtT > 0) { P.armL.sh.rotation.x -= 0.8 * s.hurtT; P.armR.sh.rotation.x -= 0.6 * s.hurtT; }

    // muzzle flash decay
    if (s.firing) flashT = 0.05;
    flashT = Math.max(0, flashT - dt);
    P.flash.visible = flashT > 0 && s.meleeT < 0;
    if (P.flash.visible) { const sc = 0.8 + Math.random() * 0.5; P.flash.scale.set(sc, sc, sc); }

    // jetpack glow flicker
    const jet = s.jetting || s.dashing;
    P.nozzleTips.forEach((n) => { n.material.emissiveIntensity = jet ? 3.2 + Math.random() * 1.5 : 0.9; });

    // death fall: tip the whole root backward as deadT grows
    if (s.deadT >= 0) {
      root.rotation.x = -Math.min(1, s.deadT * 2.2) * Math.PI * 0.48;
      root.position.y = (s.baseY || 0) + Math.sin(Math.min(1, s.deadT * 2.2) * Math.PI * 0.5) * -0.1;
    } else root.rotation.x = 0;
  }
  return { group: root, parts: P, animate };
}
