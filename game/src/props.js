// Exploration set-dressing: district houses, market stalls, lamps, benches,
// signposts, terrace stashes, the Kestrel launch pad and (Lumen) floating
// islet routes. Built inside buildWorld's seeded layout so every mission
// gets the same prop systems with a different arrangement: shared
// geometries/materials (cel-shaded, emissive trim for bloom), colliders
// registered into the live circles/boxes/platforms arrays (nav rebuilds
// from them), and blob shadows flushed by world.js. All resources go
// through ctx.track so world disposal frees them with the arena.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;

// Per-district dressing kits: wall/roof/canopy bodies + emissive trim/lamp accents.
const KITS = [
  { wall: 0xb98a5e, roof: 0x8a4a2a, trim: 0xffb13c, canopy: 0xc2612f, lamp: 0xffb13c }, // Sunstone sandstone + amber
  { wall: 0x4a4468, roof: 0x2a2545, trim: 0x9d7bff, canopy: 0x5a3a8a, lamp: 0xc0a8ff }, // Nocturne violet archive stone
  { wall: 0x2a5a5e, roof: 0x17454a, trim: 0x2fe0c0, canopy: 0x1e7a6e, lamp: 0x7dffd8 }, // Lumen teal crystal-glass
];

// Fixed gameplay points dressing must never swallow (game.js spawn + relay spots).
const RESERVED = [[0, 11], [0, -14], [20, -6], [-20, 10], [8, 20]];

export function buildExplorationDressing(ctx) {
  const { group, rng, pal, track, cel, celTree, circles, boxes, platforms, breakables, addBlob } = ctx;
  const T2 = ctx.templates || {};
  const kit = KITS[ctx.districtIdx % 3];
  const rr = (a, b) => a + rng() * (b - a);
  const placed = []; // dressing footprints {x,z,r} for mutual spacing
  const anchors = []; // stable exploration points (lore shards hang here in Explore mode)
  const npcSpots = []; // stall spots for wanderers/merchants (Explore mode)

  const clearOf = (x, z, need) => {
    if (Math.abs(x) < 7 && z < -28) return false; // north gate road stays open
    for (const [rx, rz] of RESERVED) if (Math.hypot(rx - x, rz - z) < need + 3.5) return false;
    for (const c of circles) if (Math.hypot(c.x - x, c.z - z) < c.r + need) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < p.r + need) return false;
    return true;
  };
  // Seeded candidate search: try N spots in the given ring, keep the first clear one.
  const findSpot = (minR, maxR, need, tries = 16, baseAngle = null) => {
    for (let i = 0; i < tries; i++) {
      const a = baseAngle === null ? rng() * TAU : baseAngle + rr(-0.3, 0.3);
      const r = rr(minR, maxR);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (clearOf(x, z, need)) return { x, z, a };
    }
    return null;
  };
  const faceCenter = (obj, a) => { obj.rotation.y = -a - Math.PI / 2; }; // local +Z toward plaza

  // ---- shared materials (one cel conversion each, tracked for disposal) ----
  const wallMat = cel(new T.MeshStandardMaterial({ color: kit.wall, roughness: 0.85, metalness: 0.05 }));
  const roofMat = cel(new T.MeshStandardMaterial({ color: kit.roof, roughness: 0.7, metalness: 0.15 }));
  const stoneMat = cel(new T.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.92, metalness: 0.03 }));
  const woodMat = cel(new T.MeshStandardMaterial({ color: 0x6e4a2c, roughness: 0.88, metalness: 0.02 }));
  const darkMat = cel(new T.MeshStandardMaterial({ color: 0x1c1f28, roughness: 0.6, metalness: 0.3 }));
  const canopyMat = cel(new T.MeshStandardMaterial({ color: kit.canopy, roughness: 0.8, metalness: 0.05, side: T.DoubleSide }));
  const windowMat = cel(new T.MeshStandardMaterial({ color: 0x0a0c12, emissive: kit.lamp, emissiveIntensity: 2.1 }), { rim: false, halftone: false });
  const trimMat = cel(new T.MeshStandardMaterial({ color: 0x10131c, emissive: kit.trim, emissiveIntensity: 1.7 }), { rim: false, halftone: false });
  const goodsMats = [0xd85a3a, 0x3a9ad8, 0x9ad83a].map((c) => cel(new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1 })));

  // ---- shared geometries (scaled per mesh) ----
  const unitBox = track(new RoundedBoxGeometry(1, 1, 1, 2, 0.06));
  const roofGeo = track(new T.ConeGeometry(1, 1, 4));
  const cylGeo = track(new T.CylinderGeometry(1, 1, 1, 10));
  const sphGeo = track(new T.SphereGeometry(1, 10, 8));
  const box = (mat, sx, sy, sz, x, y, z, parent) => {
    const m = new T.Mesh(unitBox, mat);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const cyl = (mat, r, h, x, y, z, parent, segScale = r) => {
    const m = new T.Mesh(cylGeo, mat);
    m.scale.set(segScale, h, r); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const ball = (mat, r, x, y, z, parent) => {
    const m = new T.Mesh(sphGeo, mat);
    m.scale.setScalar(r); m.position.set(x, y, z);
    parent.add(m); return m;
  };

  // Stash crate on a standable top: single Lockbox (support-less, so the
  // breakable fall logic never drops it through its platform in world.js).
  const stashCrate = (x, topY, z) => {
    let m;
    if (T2.Lockbox) {
      m = T2.Lockbox.clone();
      m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      celTree(m, { rimStrength: 0.25 });
    } else { // procedural crate fallback (wayfinder pack absent): stashes must never vanish
      m = new T.Group();
      box(woodMat, 1.16, 1.16, 1.16, 0, 0, 0, m);
      box(trimMat, 1.24, 0.18, 1.24, 0, 0.34, 0, m);
      box(darkMat, 0.5, 0.3, 0.12, 0, 0.1, 0.6, m);
    }
    const y = topY + 0.58;
    m.position.set(x, y, z);
    m.rotation.y = rng() * 0.5;
    group.add(m);
    const prop = { mesh: m, x, y, z, hp: 22, alive: true, kind: 'crate', stash: true, support: null, vy: 0 };
    const collider = { x, z, r: 0.69, topY: y + 0.575, bottom: y - 0.58, breakRef: prop };
    prop.collider = collider;
    breakables.push(prop); circles.push(collider);
  };

  // ---------- Kestrel launch pad (built first so later props clear it) ----------
  const padSpot = findSpot(30, 40, 6.5, 18);
  if (padSpot) {
    const { x: px, z: pz } = padSpot;
    placed.push({ x: px, z: pz, r: 6.6 });
    const disc = new T.Mesh(track(new T.CylinderGeometry(6.2, 6.6, 0.3, 24)), stoneMat);
    disc.position.set(px, 0.15, pz); disc.receiveShadow = true; disc.castShadow = true;
    group.add(disc);
    const ring = new T.Mesh(track(new T.TorusGeometry(5.3, 0.1, 8, 40)), trimMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(px, 0.31, pz);
    group.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ball(windowMat, 0.18, px + Math.cos(a) * 5.3, 0.42, pz + Math.sin(a) * 5.3, group);
    }
    const ship = T2.Kestrel ? T2.Kestrel.clone(true) : ctx.fallbackShip();
    ship.scale.setScalar(T2.Kestrel ? 0.95 : 1.15);
    ship.position.set(px, T2.Kestrel ? 0.92 : 0.75, pz);
    ship.rotation.y = -Math.atan2(pz, px); // foundry fighters point +X: nose outward
    ship.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    celTree(ship, { rimStrength: 0.28 });
    group.add(ship);
    circles.push({ x: px, z: pz, r: 4.3, topY: 2.7 });
    platforms.push({ minX: px - 6.2, maxX: px + 6.2, minZ: pz - 6.2, maxZ: pz + 6.2, top: 0.3 });
    addBlob(px, pz, 11, 0.32);
    anchors.push({ x: px - Math.cos(padSpot.a) * 5, y: 1.3, z: pz - Math.sin(padSpot.a) * 5, kind: 'pad' });
    npcSpots.push({ x: px - Math.cos(padSpot.a) * 9.5, z: pz - Math.sin(padSpot.a) * 9.5, a: padSpot.a, kind: 'pad' }); // pad greeter
  }

  // ---------- archive obelisk (optional exploration pack; procedural twin) ----------
  // One per arena on the plaza ring. The GLB and the fallback put their
  // crystal at the same height, so the shard anchor here is id-stable
  // whether or not exploration.glb loaded.
  {
    const spot = findSpot(20, 25, 3.2, 18);
    if (spot) {
      const { x, z, a } = spot;
      placed.push({ x, z, r: 3.0 });
      let ob;
      if (T2.ArchiveObelisk) {
        ob = T2.ArchiveObelisk.clone(true);
        ob.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
        celTree(ob, { rimStrength: 0.25 });
      } else {
        ob = new T.Group();
        const crystalMat = cel(new T.MeshStandardMaterial({ color: 0x1a0830, emissive: 0xb46bff, emissiveIntensity: 2.2, flatShading: true }));
        box(stoneMat, 3.0, 0.5, 3.0, 0, 0.25, 0, ob);
        box(stoneMat, 2.0, 0.7, 2.0, 0, 0.85, 0, ob);
        const shaft = new T.Mesh(roofGeo, stoneMat);
        shaft.scale.set(0.95, 5.2, 0.95); shaft.position.y = 3.8; shaft.rotation.y = Math.PI / 4;
        shaft.castShadow = true; ob.add(shaft);
        const collar = new T.Mesh(track(new T.TorusGeometry(0.72, 0.1, 8, 20)), trimMat);
        collar.rotation.x = Math.PI / 2; collar.position.y = 5.5; ob.add(collar);
        const crystal = new T.Mesh(track(new T.OctahedronGeometry(0.8)), crystalMat);
        crystal.position.y = 6.9; ob.add(crystal);
      }
      ob.position.set(x, 0, z);
      faceCenter(ob, a);
      group.add(ob);
      circles.push({ x, z, r: 1.7, topY: 8.5 });
      addBlob(x, z, 7, 0.32);
      anchors.push({ x, y: 6.9, z, kind: 'obelisk' });
    }
  }

  // ---------- district houses (outer ring, facing the plaza) ----------
  const houseCount = [6, 5, 4][ctx.districtIdx % 3];
  for (let i = 0; i < houseCount; i++) {
    const spot = findSpot(39, 49, 3.8, 20, (i / houseCount) * TAU + rr(0, 0.6));
    if (!spot) continue;
    const { x, z, a } = spot;
    placed.push({ x, z, r: 3.4 });
    const g = new T.Group(); g.position.set(x, 0, z); faceCenter(g, a);
    box(stoneMat, 5.0, 0.4, 4.6, 0, 0.2, 0, g);                       // plinth
    box(wallMat, 4.6, 3.1, 4.2, 0, 1.95, 0, g);                       // body
    const roof = new T.Mesh(roofGeo, roofMat);                       // pyramid roof
    roof.scale.set(5.4, 1.9, 5.0); roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.5 + 0.95; roof.castShadow = roof.receiveShadow = true;
    g.add(roof);
    box(darkMat, 0.95, 1.7, 0.12, 0, 1.25, 2.12, g);                  // door (front +Z)
    box(windowMat, 0.6, 0.75, 0.1, -1.35, 2.35, 2.12, g);             // lit windows
    box(windowMat, 0.6, 0.75, 0.1, 1.35, 2.35, 2.12, g);
    box(windowMat, 0.1, 0.75, 0.6, 2.32, 2.35, 0, g);
    box(stoneMat, 0.5, 1.1, 0.5, 1.4, 4.3, -0.8, g);                  // chimney
    group.add(g);
    circles.push({ x, z, r: 3.2, topY: 5.6 });
    addBlob(x, z, 8, 0.3);
    if (anchors.filter((an) => an.kind === 'doorstep').length < 3)
      anchors.push({ x: x - Math.cos(a) * 3.8, y: 1.4, z: z - Math.sin(a) * 3.8, kind: 'doorstep' });
  }

  // ---------- market stalls ----------
  for (let i = 0; i < 3; i++) {
    const spot = findSpot(23, 30, 2.4, 14, rr(0, TAU));
    if (!spot) continue;
    const { x, z, a } = spot;
    placed.push({ x, z, r: 2.2 });
    const g = new T.Group(); g.position.set(x, 0, z); faceCenter(g, a);
    box(woodMat, 3.2, 1.05, 1.5, 0, 0.55, 0, g);                      // counter
    for (const [sx, sz] of [[-1.55, -0.7], [1.55, -0.7], [-1.55, 0.7], [1.55, 0.7]])
      cyl(woodMat, 0.07, 2.7, sx, 1.35, sz, g);
    const canopy = box(canopyMat, 3.7, 0.12, 2.4, 0, 2.78, 0, g);     // slanted canopy
    canopy.rotation.x = 0.16;
    box(trimMat, 3.7, 0.2, 0.08, 0, 2.56, 1.18, g);                   // glowing front valance
    ball(windowMat, 0.15, 0, 2.35, 0.5, g);                           // hanging lamp
    for (let k = 0; k < 3; k++) box(goodsMats[k], 0.48, 0.42, 0.48, -0.9 + k * 0.9, 1.28, 0.1, g); // cargo on counter
    box(woodMat, 0.8, 0.8, 0.8, 1.9, 0.4, 0.5, g);                    // ground crates
    box(woodMat, 0.62, 0.62, 0.62, 1.9, 1.1, 0.5, g);
    group.add(g);
    circles.push({ x, z, r: 2.0, topY: 2.9 });
    addBlob(x, z, 5, 0.3);
    npcSpots.push({ x, z, a, kind: 'stall' });
  }

  // ---------- plaza lamps (instanced poles/globes/bases) ----------
  const lampPts = [];
  for (let i = 0; i < 12 && lampPts.length < 10; i++) {
    const spot = findSpot(15.2, 16.4, 0.5, 6, (i / 12) * TAU + 0.2);
    if (spot) { placed.push({ x: spot.x, z: spot.z, r: 0.4 }); lampPts.push(spot); }
  }
  if (lampPts.length) {
    const dummy = new T.Object3D();
    const poleGeo = track(new T.CylinderGeometry(0.05, 0.085, 3.1, 6)); poleGeo.translate(0, 1.55, 0);
    const poles = new T.InstancedMesh(poleGeo, darkMat, lampPts.length);
    const globes = new T.InstancedMesh(track(new T.SphereGeometry(0.21, 10, 8)), windowMat, lampPts.length);
    const bases = new T.InstancedMesh(track(new T.CylinderGeometry(0.24, 0.32, 0.35, 8)), stoneMat, lampPts.length);
    lampPts.forEach((p, i) => {
      dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 3.28; dummy.updateMatrix(); globes.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 0.17; dummy.updateMatrix(); bases.setMatrixAt(i, dummy.matrix);
      circles.push({ x: p.x, z: p.z, r: 0.32, topY: 3.4 });
    });
    poles.instanceMatrix.needsUpdate = globes.instanceMatrix.needsUpdate = bases.instanceMatrix.needsUpdate = true;
    group.add(poles, globes, bases);
  }

  // ---------- benches facing the plaza ----------
  for (let i = 0; i < 6; i++) {
    const spot = findSpot(14.6, 15.4, 1.1, 6, (i / 6) * TAU + 0.55);
    if (!spot) continue;
    const { x, z, a } = spot;
    placed.push({ x, z, r: 1.2 });
    const g = new T.Group(); g.position.set(x, 0, z); faceCenter(g, a);
    box(woodMat, 1.9, 0.12, 0.55, 0, 0.52, 0, g);
    const back = box(woodMat, 1.9, 0.5, 0.1, 0, 0.95, -0.3, g); back.rotation.x = -0.12;
    box(darkMat, 0.12, 0.5, 0.5, -0.8, 0.26, 0, g);
    box(darkMat, 0.12, 0.5, 0.5, 0.8, 0.26, 0, g);
    group.add(g);
    circles.push({ x, z, r: 1.05, topY: 0.8 });
  }

  // ---------- signposts ----------
  for (let i = 0; i < 3; i++) {
    const spot = findSpot(19, 24, 0.9, 12, rr(0, TAU));
    if (!spot) continue;
    const { x, z, a } = spot;
    placed.push({ x, z, r: 0.6 });
    const g = new T.Group(); g.position.set(x, 0, z); faceCenter(g, a);
    cyl(woodMat, 0.08, 2.3, 0, 1.15, 0, g);
    box(trimMat, 1.5, 0.45, 0.09, 0, 2.0, 0.1, g);
    const cap = new T.Mesh(track(new T.ConeGeometry(0.34, 0.42, 6)), roofMat);
    cap.position.y = 2.5; cap.castShadow = true; g.add(cap);
    group.add(g);
    circles.push({ x, z, r: 0.4, topY: 2.5 });
  }

  // ---------- terrace stashes (axis-aligned so AABB platforms match) ----------
  const TERRACE_TOP = 2.46, TERRACE_H = 2.3;
  for (let i = 0; i < 2; i++) {
    // Outer ring first, then the emptier inner ring — a stash terrace should
    // survive even in crowded arenas (houses/trees already placed).
    const spot = findSpot(26, 37, 4.4, 24) || findSpot(19, 26, 4.4, 24);
    if (!spot) continue;
    const { x, z } = spot;
    placed.push({ x, z, r: 3.6 });
    box(stoneMat, 4.6, TERRACE_H, 4.6, x, TERRACE_H / 2, z, group);            // terrace body
    box(trimMat, 4.8, 0.16, 4.8, x, TERRACE_H + 0.08, z, group);               // glowing lip -> top 2.46
    box(stoneMat, 2.4, 1.15, 1.5, x, 0.575, z + 3.05, group);                  // step (south)
    platforms.push({ minX: x - 2.4, maxX: x + 2.4, minZ: z - 2.4, maxZ: z + 2.4, top: TERRACE_TOP });
    platforms.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z + 2.3, maxZ: z + 3.8, top: 1.15 });
    boxes.push({ minX: x - 2.3, maxX: x + 2.3, minZ: z - 2.3, maxZ: z + 2.3, top: TERRACE_H, h: TERRACE_H });
    boxes.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z + 2.3, maxZ: z + 3.8, top: 1.15, h: 1.15 });
    stashCrate(x - 1.1, TERRACE_TOP, z - 1.0);
    addBlob(x, z, 7, 0.3);
    anchors.push({ x: x + 1.2, y: TERRACE_TOP + 0.9, z: z + 1.1, kind: 'terrace' });
  }

  // ---------- Lumen floating-islet route (hover-reachable chain) ----------
  if (ctx.districtIdx % 3 === 2) {
    const bx = rr(19, 25), bz = rr(-6, 6);
    const chain = [[0, 0, 3.0], [5.5, -3.5, 4.2], [11, -6, 5.4]];
    chain.forEach(([dx, dz, top], i) => {
      const x = bx + dx, z = bz + dz;
      if (Math.hypot(x, z) > 52) return;
      const rock = new T.Mesh(track(new T.CylinderGeometry(2.3, 0.5, 2.4, 7)), stoneMat);
      rock.position.set(x, top - 1.35, z); rock.castShadow = true;
      group.add(rock);
      const cap = new T.Mesh(track(new T.CylinderGeometry(2.45, 2.3, 0.25, 7)), cel(new T.MeshStandardMaterial({ color: 0x1e7a6e, roughness: 0.6, metalness: 0.2 })));
      cap.position.set(x, top - 0.12, z); cap.receiveShadow = true;
      group.add(cap);
      const cry = new T.Mesh(track(new T.OctahedronGeometry(0.5)), trimMat);
      cry.position.set(x + 1.4, top + 0.45, z + 0.9); cry.rotation.set(0.4, rng() * 3, 0.2);
      group.add(cry);
      platforms.push({ minX: x - 2.45, maxX: x + 2.45, minZ: z - 2.45, maxZ: z + 2.45, top });
      circles.push({ x, z, r: 2.2, topY: top });
      anchors.push({ x, y: top + 0.9, z, kind: 'islet' });
      if (i === chain.length - 1) stashCrate(x - 0.8, top, z - 0.6);
    });
  }
  // plaza roam points (ring locals loop these in Explore) + a gate watcher
  // stationed inside the NE quarter divider
  for (const a of [0.65, 2.25, 3.85, 5.45]) {
    npcSpots.push({ x: Math.cos(a) * 17.5, z: Math.sin(a) * 17.5, a, kind: 'plaza' });
  }
  const gateA = Math.PI / 4 + 0.38;
  npcSpots.push({ x: Math.cos(gateA) * 43, z: Math.sin(gateA) * 43, a: gateA, kind: 'gate' });
  return { anchors, npcSpots };
}
