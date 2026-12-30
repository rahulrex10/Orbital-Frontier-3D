// Arena construction v2: PBR canvas textures (color + normal + roughness) generated
// from height maps, trim-sheet atlas, wet reflective plaza, volumetric lamp cones,
// GPU ambient particles, lantern strings, orbital gates, blossom trees, boost pads,
// blob contact shadows. Optional Blender GLB v2 templates (frontier-v2.glb) preferred
// when present; everything has a procedural fallback. Playable radius 58.
import * as T from 'three';
import { mulberry, randRange, clamp } from './tuning.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { FastNoiseLite } from './noise.js';
import { GridNav } from './nav.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCelMaterial, applyCelToTree, addInkOutline, addInkOutlines, toonGradient } from './toon.js';
import { buildExplorationDressing } from './props.js';

export const ARENA_R = 58;

const PALETTES = [
  { // Sunstone — arid sandstone canyon, golden dusk, DRY dusty stone (no rain puddles)
    skyTop: 0x182946, skyMid: 0x624460, horizon: 0xd98f58, fog: 0xa16f52, fogNear: 50, fogFar: 215, fogDensity: 0.0050,
    sun: 0xffd5a0, sunI: 2.95, sunDir: [-52, 26, 24], hemiSky: 0xa8bcd4, hemiGnd: 0x6a4f3b, hemiI: 0.58, gradeHi: [1.06, 1.0, 0.92], gradeSh: [0.90, 0.96, 1.07],
    ground: '#826d59', groundLine: '#544537', planet: 0xbc7c58, moon: false, wetness: 0.0,
    motes: 0xdcb07c, canopy: [0x826f4c, 0x9c8054, 0x6e6045, 0x8f744c],
  },
  { // Nocturne — moonlit slate observatory terrace, worn bronze, subtle evening dew (not rain)
    // Preserve the existing fog identity (source lighting uses it for the warm rim selector).
    skyTop: 0x07101b, skyMid: 0x1c2c3a, horizon: 0x4f6470, fog: 0x14182e, rimHex: 0xffb06a, fogNear: 38, fogFar: 185, fogDensity: 0.0098,
    sun: 0xc8daea, sunI: 2.45, sunDir: [-31, 46, -52], hemiSky: 0x8fa4b5, hemiGnd: 0x494641, hemiI: 0.56, gradeHi: [1.03, 1.0, 0.97], gradeSh: [0.92, 0.97, 1.05],
    ground: '#5f6266', groundLine: '#373b40', planet: 0x4f677a, moon: true, wetness: 0.28,
    motes: 0x9cb0b3, canopy: [0x4c5d56, 0x5f5c57, 0x4c5764, 0x6b655c],
  },
  { // Lumen Sky — high-altitude mineral basalt & crystal night, cool mist (restrained teal accents)
    skyTop: 0x06131c, skyMid: 0x142c36, horizon: 0x3b6369, fog: 0x1a3038, fogNear: 42, fogFar: 195, fogDensity: 0.0076,
    sun: 0xc4e0dc, sunI: 2.4, sunDir: [35, 48, 30], hemiSky: 0x82a6a8, hemiGnd: 0x2a383e, hemiI: 0.62, gradeHi: [0.98, 1.03, 1.01], gradeSh: [0.90, 0.97, 1.05],
    ground: '#4c5a5f', groundLine: '#283135', planet: 0x4d777d, moon: true, wetness: 0.35,
    motes: 0x94c4bf, canopy: [0x3b746e, 0x466b67, 0x53807b, 0x33585c],
  },
];

import { SECTOR_OVERRIDES, sectorForMission, resolveSectorPalette } from './sectorPalettes.js';
export { SECTOR_OVERRIDES, sectorForMission };
export function paletteForMission(districtIdx, sector = null) {
  return resolveSectorPalette(PALETTES[((districtIdx % 3) + 3) % 3], sector);
}

// ---------- shared blob shadow ----------
let _blobTex = null, _blobGeo = null, _blobMat = null;
export function blobTexture() {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.55, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  _blobTex = new T.CanvasTexture(c);
  _blobGeo = new T.PlaneGeometry(1, 1);
  _blobMat = new T.MeshBasicMaterial({ map: _blobTex, transparent: true, depthWrite: false });
  return _blobTex;
}
export function makeBlobShadow(size = 2, opacity = 0.5) {
  blobTexture();
  const m = new T.Mesh(_blobGeo, _blobMat.clone());
  m.material.opacity = opacity;
  m.rotation.x = -Math.PI / 2;
  m.scale.set(size, size, 1);
  m.renderOrder = 2;
  return m;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}
// Sobel height->normal texture (data texture, linear)
function normalFromHeight(heightCanvas, strength = 2, repeat) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hv = (x, y) => src[((((y + h) % h) * w) + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (hv(x - 1, y) - hv(x + 1, y)) * strength;
    const dy = (hv(x, y - 1) - hv(x, y + 1)) * strength;
    const len = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
    img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
    img.data[i + 2] = (1 / len) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(out);
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 8;
  return t;
}
function makeCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }

export function groundTextures(p) {
  // Material-Maker-style layering: tileable seeded noise fields drive color,
  // height (-> normal) and roughness (wet puddles) coherently, then panel
  // grout lines are stamped on top. Tileable => no seams at repeat 22.
  const nCol = new FastNoiseLite(23), nHgt = new FastNoiseLite(7), nWet = new FastNoiseLite(41);
  // parse palette hex into sRGB 0..1 (canvas bytes are sRGB — do NOT use
  // THREE.Color here, its components are linear and would double-darken)
  const rgb01 = (hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
  const base = rgb01(p.ground), lineC = rgb01(p.groundLine);
  const cl01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const axisD = (u) => { const f = u * 4 - Math.floor(u * 4); return Math.min(f, 1 - f) / 4; };
  const grout=(u,v)=>{
    const shift=(Math.floor(v*8)%2)*.125;
    const d=Math.min(axisD(u+shift),axisD(v*2)*.5);
    return 1-T.MathUtils.smoothstep(d,.0013,.005);
  };
  const pixelCanvas = (fn) => makeCanvas(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, c = fn(x / w, y / h);
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  const heightC = pixelCanvas((u, v) => {
    let hgt = nHgt.tileFbm(u, v, { basePeriod: 6, octaves: 4 }) * 0.72 + nHgt.tileNoise(u, v, 64) * 0.42;
    hgt *= 1 - grout(u, v) * 0.75;
    const g = Math.round(cl01(hgt) * 255);
    return [g, g, g];
  });
  const mapC = pixelCanvas((u, v) => {
    const shade = 0.56 + 0.30 * nCol.tileNoise(Math.floor(u*4)/4, Math.floor(v*8)/8,8) + 0.50 * nCol.tileFbm(u, v, { basePeriod: 5, octaves: 4 }) + 0.18 * (nCol.tileNoise(u, v, 96) - 0.5);
    const gm = grout(u, v) * 0.88;
    return [0, 1, 2].map((k) => Math.min(255, (base[k] * shade * (1 - gm) + lineC[k] * gm) * 255));
  });
  const biomeWet = Math.max(0, Math.min(1, p.wetness ?? 0.25));
  const roughC = pixelCanvas((u, v) => {
    const wetN = nWet.tileFbm(u, v, { basePeriod: 3, octaves: 3 });
    const wet = cl01((0.535 - wetN) / 0.10) * biomeWet;
    const baseRough = biomeWet <= 0.01 ? 218 : 204;
    let g = baseRough - wet * 68 + (nWet.tileNoise(u, v, 64) - 0.5) * 14 + grout(u, v) * 16;
    g = Math.max(biomeWet <= 0.01 ? 185 : 108, Math.min(238, g));
    return [g, g, g];
  });
  const toTex = (c, srgb) => {
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(22, 22); t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  return { map: toTex(mapC, true), normalMap: normalFromHeight(heightC, 2.4, [22, 22]), roughnessMap: toTex(roughC, false) };
}

// Asphalt PBR set for the ring road: aggregate speckle + fBm cracks +
// wet-puddle roughness, all from tileable seeded noise (texture mapping).
export function asphaltTextures() {
  const nA = new FastNoiseLite(97), nB = new FastNoiseLite(131);
  const cl01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const crackOf = (u, v) => cl01(1 - Math.abs(nB.tileFbm(u, v, { basePeriod: 4, octaves: 3 }) - 0.5) / 0.035);
  const pixelCanvas = (fn) => makeCanvas(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, c = fn(x / w, y / h);
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  const gray = (v) => { const g = Math.max(0, Math.min(255, Math.round(v))); return [g, g, g]; };
  const heightC = pixelCanvas((u, v) => {
    let hgt = 0.5 + (nA.tileNoise(u, v, 96) - 0.5) * 0.7 + (nA.tileFbm(u, v, { basePeriod: 8, octaves: 3 }) - 0.5) * 0.35;
    return gray(cl01(hgt * (1 - crackOf(u, v) * 0.8)) * 255);
  });
  const mapC = pixelCanvas((u, v) => {
    let g = 47 + (nA.tileFbm(u, v, { basePeriod: 6, octaves: 4 }) - 0.5) * 26 + (nA.tileNoise(u, v, 128) - 0.5) * 34;
    g *= 1 - crackOf(u, v) * 0.75;
    if (nB.tileNoise(u, v, 5) > 0.94) g += 26; // worn paint flecks
    g = Math.max(14, Math.min(120, g));
    return [g * 0.96, g, g * 1.12]; // cool night asphalt
  });
  const roughC = pixelCanvas((u, v) => {
    const wet = cl01((0.46 - nB.tileFbm(u, v, { basePeriod: 3, octaves: 3 })) / 0.16);
    return gray(205 - wet * 140 + (nA.tileNoise(u, v, 64) - 0.5) * 30);
  });
  const toTex = (c, srgb) => {
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10, 10); t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  return { map: toTex(mapC, true), normalMap: normalFromHeight(heightC, 1.7, [10, 10]), roughnessMap: toTex(roughC, false) };
}

// Rock grain detail for terrain: near-white fBm + strata bands, multiplied
// by vertex colours so tint/snowline survive (PBR texture detail layer).
export function rockDetailTexture() {
  const n = new FastNoiseLite(313);
  const c = makeCanvas(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const strata = 0.5 + 0.5 * Math.sin(v * 46 + n.tileFbm(u, v, { basePeriod: 3, octaves: 2 }) * 7);
      const grain = n.tileFbm(u, v, { basePeriod: 8, octaves: 4 });
      const g = Math.max(70, Math.min(255, Math.round((0.72 + 0.38 * grain + (strata - 0.5) * 0.16) * 255)));
      const i = (y * w + x) * 4;
      img.data[i] = g; img.data[i + 1] = g; img.data[i + 2] = g; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(56, 56); t.anisotropy = 8;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Trim-sheet atlas: one 1024 texture, four material quadrants (draw calls share one image)
export function trimSheetTexture() {
  const rng = mulberry(31);
  return canvasTex(1024, 1024, (ctx, w, h) => {
    const q = 512;
    // stone tiles (top-left)
    ctx.fillStyle = '#7a7468'; ctx.fillRect(0, 0, q, q);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      ctx.fillStyle = `rgb(${115 + rng() * 30 | 0},${108 + rng() * 26 | 0},${94 + rng() * 20 | 0})`;
      ctx.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    }
    ctx.strokeStyle = '#3d382e'; ctx.lineWidth = 6;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, q); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(q, i * 128); ctx.stroke(); }
    // metal panels (top-right)
    ctx.fillStyle = '#5a6474'; ctx.fillRect(q, 0, q, q);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      ctx.fillStyle = `rgb(${88 + rng() * 24 | 0},${98 + rng() * 22 | 0},${114 + rng() * 24 | 0})`;
      ctx.fillRect(q + x * 256 + 4, y * 256 + 4, 248, 248);
      ctx.strokeStyle = '#2c313c'; ctx.lineWidth = 5; ctx.strokeRect(q + x * 256 + 8, y * 256 + 8, 240, 240);
      ctx.fillStyle = '#c8d2e0';
      for (const [bx, by] of [[18, 18], [228, 18], [18, 228], [228, 228]]) { ctx.beginPath(); ctx.arc(q + x * 256 + bx, y * 256 + by, 7, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(20,26,36,0.7)';
      for (let i = 0; i < 5; i++) ctx.fillRect(q + x * 256 + 30, y * 256 + 40 + i * 38, 120, 14);
    }
    // hazard stripes (bottom-left)
    ctx.fillStyle = '#c8861a'; ctx.fillRect(0, q, q, q);
    ctx.save(); ctx.beginPath(); ctx.rect(0, q, q, q); ctx.clip();
    ctx.fillStyle = '#1d1d22';
    for (let i = -6; i < 14; i++) { ctx.save(); ctx.translate(i * 64, q); ctx.rotate(0.6); ctx.fillRect(0, -140, 32, 800); ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 500; i++) ctx.fillRect(rng() * q, q + rng() * q, 3, 3);
    // wood planks (bottom-right)
    ctx.fillStyle = '#7a5a34'; ctx.fillRect(q, q, q, q);
    for (let y = 0; y < q; y += 64) {
      ctx.fillStyle = `rgb(${118 + rng() * 26 | 0},${84 + rng() * 20 | 0},${48 + rng() * 14 | 0})`;
      ctx.fillRect(q + 3, q + y + 3, q - 6, 58);
      ctx.strokeStyle = 'rgba(60,38,16,0.5)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const yy = q + y + 8 + rng() * 48; ctx.beginPath(); ctx.moveTo(q + 6, yy); ctx.bezierCurveTo(q + 170, yy + 3, q + 340, yy - 3, q + q - 6, yy + 2); ctx.stroke(); }
    }
    ctx.strokeStyle = '#3a2a14'; ctx.lineWidth = 8;
    for (let y = 0; y <= q; y += 64) { ctx.beginPath(); ctx.moveTo(q, q + y); ctx.lineTo(w, q + y); ctx.stroke(); }
  });
}
function regionTex(base, ox, oy, rx, ry) {
  const t = base.clone();
  t.repeat.set(rx, ry); t.offset.set(ox, oy);
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

function buildingTextures(base, lit, rng, archiveFacade = false) {
  const winLayout = [];
  for (let y = 14; y < 490; y += 34) for (let x = 12; x < 236; x += 30) winLayout.push([x, y, rng() > 0.45]);
  const heightC = makeCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#909090'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#303030'; ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#585858';
    for (const [x, y] of winLayout) ctx.fillRect(x, y, 18, 22);
  });
  const map = canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)'; ctx.fillRect(rng() * w, rng() * h, 3, 3); }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(10,16,26,0.88)';
    for (const [x, y] of winLayout) ctx.fillRect(x, y, 18, 22);
  });
  const emis = canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = lit;
    for(const [x,y,on] of winLayout)if(on){
      const glow=.32+.63*(.5+.5*Math.sin(x*1.17+y*7.48));
      ctx.globalAlpha=glow;
      ctx.fillStyle=lit==='#ffb454'&&x%4===0?'#ff9239':lit;
      ctx.fillRect(x+2,y,14,20);
      ctx.fillStyle='#291c20';ctx.globalAlpha=.79;
      ctx.fillRect(x+8,y,1.5,20);ctx.fillRect(x+2,y+6,14,1.4);
    }
  });
  const rough = canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c4c4c4'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#404040';
    for (const [x, y] of winLayout) ctx.fillRect(x, y, 18, 22);
  });
  rough.colorSpace = T.NoColorSpace;
  if (archiveFacade) {
    // Same source texture slots/resolution and same consumed gameplay RNG. Paint a grouped
    // architectural atlas after the original generation; no geometry or window instances.
    const c = map.image.getContext('2d'), e = emis.image.getContext('2d'), h = heightC.getContext('2d'), r = rough.image.getContext('2d');
    const fill = (ctx, color, x, y, w, z) => { ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillRect(x,y,w,z); };
    fill(c, '#535b60', 0,0,256,512); fill(e,'#000000',0,0,256,512); fill(h,'#939393',0,0,256,512); fill(r,'#c8c8c8',0,0,256,512);
    for(let k=0;k<5;k++){
      const x=k*64-4;
      fill(c,'#414b52',x,0,12,512); fill(c,'#737676',x+3,0,2,512); fill(h,'#b1b1b1',x,0,12,512);
    }
    for(const y of [6,126,246,366,494]){
      fill(c,'#3c464c',0,y,256,7); fill(c,'#777977',0,y+1,256,2); fill(h,'#bcbcbc',0,y,256,7);
    }
    const opening=(ctx,x,y,w,hh,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y+hh);ctx.lineTo(x,y+5);ctx.quadraticCurveTo(x+w/2,y-3,x+w,y+5);ctx.lineTo(x+w,y+hh);ctx.closePath();ctx.fill();};
    for(const [x,y,on] of winLayout){
      const xx=x+2, yy=y+1, ww=13, hh=26;
      opening(c,xx-2,yy-2,ww+4,hh+3,'#79807c');
      opening(c,xx,yy,ww,hh,'#28333a');
      fill(c,'#6a6b63',xx-2,yy+hh,ww+4,2);
      opening(h,xx,yy,ww,hh,'#626262');
      opening(r,xx,yy,ww,hh,'#747474');
      // Fewer illuminated bays give the silhouette room; human-scale warm interior light.
      const litBay=on&&((x*7+y*13)%11)<7;
      if(litBay){
        opening(e,xx+2,yy+3,ww-4,hh-5,((x+y)%3===0)?'#ab855f':'#d0ae86');
        fill(e,'#322a28',xx+5,yy+4,1,hh-6);
        fill(e,'#322a28',xx+2,yy+12,ww-4,1);
      }
    }
    // Narrow plinth/cornice rather than a glowing roof cap.
    fill(c,'#343d43',0,0,256,7); fill(c,'#666c6c',0,505,256,7);
    map.needsUpdate = emis.needsUpdate = rough.needsUpdate = true;
  }
  const normal = normalFromHeight(heightC, archiveFacade ? 1.05 : 1.6, null);
  return { map, emis, normal, rough };
}

function alphaGradientTexture() {
  return canvasTex(16, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#000000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// Procedural cargo hauler: long blocky hull, container stack, twin blue
// engine bells (concept-art freighters) — nose faces +X like all ships.
export function buildHauler(accent = 0xc2612f) {
  const g = new T.Group();
  const hullM = new T.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.52, metalness: 0.38, envMapIntensity: 0.9 });
  const darkM = new T.MeshStandardMaterial({ color: 0x333a44, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.8 });
  const accM = new T.MeshStandardMaterial({ color: accent, roughness: 0.6, metalness: 0.3, envMapIntensity: 0.7 });
  const glowM = new T.MeshStandardMaterial({ color: 0x06181c, emissive: 0x35b6ff, emissiveIntensity: 3.2, roughness: 0.4 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  add(new RoundedBoxGeometry(6.6, 1.8, 2.3, 2, 0.1), hullM, 0, 1.5, 0);
  const nose = add(new T.ConeGeometry(1.08, 2.4, 4), hullM, 4.4, 1.5, 0, 0, Math.PI / 4, -Math.PI / 2); nose.scale.set(1, 1, 0.62);
  add(new RoundedBoxGeometry(1.7, 0.75, 1.7, 2, 0.06), darkM, 2.5, 2.7, 0); // bridge hump
  add(new RoundedBoxGeometry(2.6, 1.05, 1.9, 2, 0.06), accM, -1.2, 2.85, 0); // container stack
  add(new RoundedBoxGeometry(1.8, 0.85, 1.7, 2, 0.06), darkM, 1.2, 2.75, 0);
  add(new RoundedBoxGeometry(1.6, 2.1, 2.5, 2, 0.08), darkM, -3.9, 1.5, 0); // engine block
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(0.34, 0.5, 0.7, 12), darkM, -4.9, 1.5, s * 0.62, 0, 0, Math.PI / 2); // bells
    add(new T.CylinderGeometry(0.4, 0.4, 0.12, 12), glowM, -5.3, 1.5, s * 0.62, 0, 0, Math.PI / 2); // blue glow
    add(new RoundedBoxGeometry(3.6, 0.16, 0.5, 2, 0.04), accM, -0.4, 1.05, s * 1.3); // side rails
  }
  applyCelToTree(g, { rimColor: 0x8fe8ff, rimStrength: 0.28, halftone: false });
  return g;
}

// Procedural fighter jet built from scratch (no GLB): lathed-style fuselage,
// glass canopy, swept wings, twin engines — nose faces +X like the GLB ships.
export function buildFighter(accent = 0xff9a3c, legs = false) {
  const g = new T.Group();
  const hullM = new T.MeshPhysicalMaterial({ color: 0xe8e2d4, roughness: 0.34, metalness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 1.1 });
  const accentM = new T.MeshStandardMaterial({ color: accent, roughness: 0.42, metalness: 0.4, emissive: accent, emissiveIntensity: 0.35, envMapIntensity: 0.9 });
  const darkM = new T.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.8 });
  const glassM = new T.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.8 });
  const glowM = new T.MeshStandardMaterial({ color: 0x06181c, emissive: 0x35e0ff, emissiveIntensity: 2.6, roughness: 0.4 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = true; g.add(m); return m;
  };
  const body = add(new T.SphereGeometry(1, 20, 14), hullM, 0, 1.0, 0); body.scale.set(3.4, 0.62, 0.78);
  const nose = add(new T.ConeGeometry(0.55, 2.3, 16), hullM, 4.15, 1.0, 0, 0, 0, -Math.PI / 2); nose.scale.set(1, 1, 0.8);
  add(new T.CylinderGeometry(0.02, 0.045, 1.1, 6), darkM, 5.6, 1.0, 0, 0, 0, -Math.PI / 2); // pitot
  const canopy = add(new T.SphereGeometry(0.62, 18, 12), glassM, 1.15, 1.42, 0); canopy.scale.set(1.7, 0.62, 0.8); canopy.castShadow = false;
  add(new RoundedBoxGeometry(2.6, 0.22, 0.5, 2, 0.08), accentM, -0.7, 1.52, 0); // spine stripe
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(1.7, 0.08, 2.7, 2, 0.04), hullM, -1.05, 0.82, s * 1.78, 0, s * -0.5, 0); // swept wings
    add(new RoundedBoxGeometry(0.9, 0.1, 0.55, 2, 0.04), accentM, -2.15, 0.82, s * 2.95, 0, s * -0.5, 0); // wingtips
    add(new T.CylinderGeometry(0.3, 0.36, 1.5, 10), darkM, -0.25, 0.72, s * 0.88, 0, 0, Math.PI / 2); // intakes
    add(new T.CylinderGeometry(0.34, 0.4, 1.7, 12), darkM, -3.15, 0.98, s * 0.46, 0, 0, Math.PI / 2); // engines
    add(new T.CylinderGeometry(0.27, 0.27, 0.1, 12), glowM, -4.02, 0.98, s * 0.46, 0, 0, Math.PI / 2); // nozzle glow
    add(new RoundedBoxGeometry(0.9, 0.07, 2.3, 2, 0.03), hullM, -2.95, 1.0, s * 0.95, 0, s * 0.22, 0); // stabilizers
  }
  add(new RoundedBoxGeometry(1.15, 1.05, 0.09, 2, 0.04), accentM, -2.85, 1.58, 0, 0, 0, 0.32); // tail fin
  add(new RoundedBoxGeometry(0.7, 0.12, 0.5, 2, 0.05), darkM, 0.4, 0.62, 0); // belly greeble
  if (legs) {
    for (const [lx, lz] of [[1.5, 0], [-1.7, 0.75], [-1.7, -0.75]]) {
      add(new T.CylinderGeometry(0.07, 0.09, 0.95, 8), darkM, lx, 0.48, lz);
      add(new RoundedBoxGeometry(0.5, 0.08, 0.34, 2, 0.03), darkM, lx, 0.04, lz);
    }
  }
  applyCelToTree(g, { filter: (o) => !o.material?.transparent, rimColor: accent, rimStrength: 0.3, halftone: false });
  return g;
}

export function buildWorld(scene, districtIdx, templates, seed = 11, opts = {}) {
  const pal = paletteForMission(districtIdx, opts.sector);
  const nocturne = districtIdx % 3 === 1;
  const incursion = !!opts.incursion; // mission-17 chapter set dressing (Vale Prime collapse)
  const gateProgress = opts.gateProgress ?? 1; // campaign unlock count driving the quarter dividers
  const rng = mulberry(seed * 131 + districtIdx * 17 + 3);
  const group = new T.Group(); scene.add(group);
  const circles = [], boxes = [], platforms = [];
  const breakables = [], barrels = [], rotators = [], pulsers = [], boostPads = [];
  const gravPads = [], animRings = [];
  let plazaMirror = null;
  const valleyClouds = [], valleyMists = [], incursionDyn = [];
  const incursionDummy = new T.Object3D();
  let skyMatRef = null;
  const disposables = [];
  const track = (res) => { disposables.push(res); return res; };
  const T2 = templates || {};
  // GLB clones share source geometry and textures; those belong to the session.
  const borrowed = new Set();
  const collectMaterial=(m,set)=>{if(!m)return;set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);};
  const collectTree=(root,set)=>root?.traverse?.(o=>{
    // Sprite geometry is shared by Three itself, not by this world.
    if(o.geometry&&!o.isSprite)set.add(o.geometry);
    if(o.isInstancedMesh)set.add(o); // instance GPU attributes are object-owned
    for(const m of [o.material].flat())collectMaterial(m,set);
  });
  for(const template of Object.values(T2))collectTree(template,borrowed);
  const celCache = new Map();
  const cel = (mat, celOpts = {}) => {
    const next = toCelMaterial(mat, { rimColor: pal.horizon, rimStrength: nocturne ? 0.16 : 0.28, halftoneStrength: nocturne ? 0.035 : 0.14, ...celOpts });
    if (next !== mat && mat.dispose) mat.dispose();
    return track(next);
  };
  const celTree = (obj, celOpts = {}) => applyCelToTree(obj, { cache: celCache, rimColor: pal.horizon, rimStrength: nocturne ? 0.16 : 0.28, halftoneStrength: nocturne ? 0.035 : 0.14, ...celOpts });
  const staticBlobs = [];
  const addBlob = (x, z, size, opacity = .42, y = 0.04) => {
    staticBlobs.push({ x, y, z, sx: size, sy: size });
    return null;
  };

  // ---------- sky ----------
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new T.Color(pal.skyTop) }, mid: { value: new T.Color(pal.skyMid) },
      hor: { value: new T.Color(pal.fog).lerp(new T.Color(pal.horizon), 0.45) }, sunDir: { value: new T.Vector3(pal.sunDir[0], pal.sunDir[1] * (opts.sunLift || 1), pal.sunDir[2]).normalize() },
      sunCol: { value: new T.Color(pal.sun) },
      uTime: { value: 0 },
      moonDir: { value: new T.Vector3(180, 120, -240).normalize() },
      cloudCov: { value: pal.moon ? 0.44 : 0.52 },
      uFracture: { value: pal.fracture || 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 top,mid,hor,sunCol; uniform vec3 sunDir; uniform vec3 moonDir; uniform float uTime; uniform float cloudCov; uniform float uFracture;
      float hash21(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
      float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0)); float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
      float fbm2(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s / 0.9375; }
      void main(){
        float h = clamp(vDir.y, -0.1, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.28, h));
        c = mix(c, top, smoothstep(0.22, 0.75, h));
        float s = max(dot(vDir, sunDir), 0.0);
        c += sunCol * (pow(s, 180.0) * 1.4 + pow(s, 8.0) * 0.22);
        // volumetric cloud slab: 6-step raymarch through y in [70,135],
        // sunlit edges + moonlight glint reflected off the cloud plane
        vec3 d = normalize(vDir);
        if (d.y > 0.02) {
          float tEnter = 70.0 / d.y;
          float tExit = min(135.0 / d.y, 430.0);
          vec2 wind = vec2(uTime * 0.006, uTime * 0.0022);
          float sunLit = pow(max(dot(d, sunDir), 0.0), 3.0);
          vec3 R = reflect(-d, vec3(0.0, 1.0, 0.0));
          float moonGlint = pow(max(dot(R, moonDir), 0.0), 80.0);
          float trans = 1.0;
          vec3 scol = vec3(0.0);
          float maxMask = 0.0;
          const int CLOUD_STEPS = ${opts.mobile || opts.ps2 ? 3 : 6};
          for (int i = 0; i < CLOUD_STEPS; i++) {
            float fr = (float(i) + 0.5) / float(CLOUD_STEPS);
            float tt = mix(tEnter, tExit, fr);
            vec3 p = d * tt;
            float dens = fbm2(p.xz * 0.0042 + wind + vec2(float(i) * 0.31, float(i) * -0.17));
            float mask = smoothstep(1.0 - cloudCov - 0.16, 1.06 - cloudCov + 0.14, dens);
            float profile = sin(3.14159 * fr);
            float sa = mask * profile * 0.42;
            maxMask = max(maxMask, mask);
            vec3 litCol = mix(hor * 0.42, hor * 1.25 + sunCol * 0.35, dens) + sunCol * sunLit * 0.55 * mask;
            scol += trans * sa * litCol;
            trans *= (1.0 - sa);
          }
          float horizonFade = smoothstep(0.02, 0.22, d.y);
          c = c * mix(1.0, trans, horizonFade) + scol * horizonFade;
          c += vec3(0.72, 0.8, 1.0) * moonGlint * maxMask * 0.4 * horizonFade;
        }
        // Act II distant violet sky fracture (plate M15-04 motif), gated off for Act I.
        if (uFracture > 0.01 && d.y > 0.14 && d.z < -0.15) {
          vec2 fp = vec2(d.x / max(0.25, -d.z), d.y / max(0.25, -d.z));
          float span = smoothstep(-0.78, -0.36, fp.x) * (1.0 - smoothstep(0.38, 0.82, fp.x));
          float spine = 0.44 + fp.x * 0.14 + (fbm2(vec2(fp.x * 5.2, 1.7)) - 0.5) * 0.13;
          float dist = abs(fp.y - spine);
          float branch = abs(fp.y - (spine + 0.075 - (fp.x - 0.05) * 0.22 + (fbm2(vec2(fp.x * 9.0, 4.1)) - 0.5) * 0.07));
          float bSpan = smoothstep(-0.08, 0.04, fp.x) * (1.0 - smoothstep(0.18, 0.34, fp.x));
          float halo = exp(-dist * 16.0) * span * 0.42;
          float core = smoothstep(0.014, 0.002, dist) * span + smoothstep(0.009, 0.001, branch) * bSpan * 0.75;
          vec3 tearCol = vec3(0.36, 0.23, 0.43);
          vec3 coreCol = vec3(0.76, 0.62, 0.96);
          c += (tearCol * halo + coreCol * core * 0.92) * uFracture;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  skyMatRef = skyMat;
  group.add(new T.Mesh(track(new T.SphereGeometry(420, 24, 14)), track(skyMat)));
  { // stars
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = rng() * Math.PI * 2, ph = Math.acos(randRange(rng, -0.05, 1)), r = 380;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph); pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = track(new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    group.add(new T.Points(g, track(new T.PointsMaterial({ color: 0xfff2d8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false }))));
  }
  { // ringed planet + moon
    const planet = new T.Group();
    const tex = track(canvasTex(256, 128, (ctx, w, h) => {
      const pr = (pal.planet >> 16) & 255, pg = (pal.planet >> 8) & 255, pb = pal.planet & 255;
      for (let y = 0; y < h; y++) { const k = 0.78 + 0.32 * Math.sin(y * 0.35) * Math.sin(y * 0.07 + 2); ctx.fillStyle = `rgb(${Math.min(255, pr * k) | 0},${Math.min(255, pg * k) | 0},${Math.min(255, pb * k) | 0})`; ctx.fillRect(0, y, w, 1); }
    }));
    planet.add(new T.Mesh(track(new T.SphereGeometry(38, 28, 18)), track(new T.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, emissive: new T.Color(pal.planet), emissiveIntensity: 0.25 }))));
    const ring = new T.Mesh(track(new T.RingGeometry(50, 68, 48)), track(new T.MeshBasicMaterial({ color: pal.horizon, transparent: true, opacity: 0.5, side: T.DoubleSide, fog: false })));
    ring.rotation.x = Math.PI / 2.25; planet.add(ring);
    planet.position.set(-150, 105, -260); planet.rotation.z = 0.35;
    group.add(planet); rotators.push({ obj: planet, axis: 'y', speed: 0.01 });
    let moon;
    if (T2.Moon) { moon = T2.Moon.clone(true); moon.scale.setScalar(17); }
    else moon = new T.Mesh(track(new T.SphereGeometry(17, 20, 14)), track(new T.MeshStandardMaterial({ color: 0xb8b4c8, roughness: 0.95, flatShading: true })));
    moon.position.set(180, 120, -240);
    moon.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    group.add(moon); rotators.push({ obj: moon, axis: 'y', speed: 0.02 });
  }

  if(T2.Citadel){
    const palace=T2.Citadel.clone();
    palace.position.set(6,22,-98);
    palace.scale.setScalar(2.45);
    if (nocturne) {
      // Refinish only cloned Citadel materials. Source template remains untouched.
      const table={arch:0x776f61,bronze:0x86694f,slate:0x45535b,ink:0x232e36,lamp:0xe5c49b,ruby:0x634b4d,trim:0x9c8061};
      const copies=new Map();
      const finish=(m)=>{if(!m||!Object.hasOwn(table,m.name))return m;
        if(!copies.has(m)){const c=track(m.clone());c.color.setHex(table[m.name]);if(m.name==='lamp'){c.emissive?.setHex(0xc6a27b);c.emissiveIntensity=0.75;}copies.set(m,c);}
        return copies.get(m);
      };
      palace.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material);});
    }
    celTree(palace, { halftone: false, rimStrength: nocturne ? 0.10 : 0.22 });
    if (nocturne) { // release the newly converted, locally owned palace finishes on world disposal
      const owned = new Set();
      palace.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)owned.add(m);});
      for(const m of owned)if(!disposables.includes(m))track(m);
    }
    group.add(palace);
    const heart=new T.Group();
    heart.position.set(-13,12,-46);
    heart.scale.setScalar(1.38);
    for (const [i,key] of ['Heart','MeridianRing','PolarRing','EquatorRing'].entries()){
      if(!T2[key])continue; // foundry pack missing — citadel still renders without its heart mechanism
      const part=T2[key].clone();
      part.position.set(0,0,0);
      part.rotation.set(i*.71,i*.43,Math.PI/2);
      celTree(part, { halftone: false, rimStrength: 0.34 });
      heart.add(part);
      rotators.push({obj:part,axis:i===0?'z':i%2?'x':'y',speed:.24+i*.23});
      animRings.push(part);
    }
    group.add(heart);
  }
  // ---------- ground (cel-shaded) + wet plaza (MeshStandardMaterial for Reflector) ----------
  const trimBase = track(trimSheetTexture());
  const gt = groundTextures(pal);
  track(gt.map); track(gt.normalMap); track(gt.roughnessMap);
  const ground = new T.Mesh(track(new T.CircleGeometry(95, 48)),
    cel(new T.MeshStandardMaterial({ map: gt.map, normalMap: gt.normalMap, normalScale: new T.Vector2(nocturne ? .48 : .7, nocturne ? .48 : .7), roughness: 1.0, metalness: 0.04 }), { rim: false }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  // Keep plazaMat on MeshStandardMaterial so Reflector's #include <opaque_fragment>
  // (roughnessFactor) shader patch stays intact. Disable Reflector on mobile.
  const tile=t=>{
    const texture=track(t.clone());
    texture.repeat.set(4,4);
    texture.needsUpdate=true;
    return texture;
  };
  const plazaMat=track(new T.MeshStandardMaterial({
    map:tile(gt.map),roughnessMap:tile(gt.roughnessMap),normalMap:tile(gt.normalMap),
    normalScale:new T.Vector2(nocturne ? .28 : .44,nocturne ? .28 : .44),roughness:1,metalness:.035,envMapIntensity:.48
  }));
  const plazaGeo = track(new T.CircleGeometry(13, 64));
  const plaza=new T.Mesh(plazaGeo,plazaMat);
  plaza.rotation.x=-Math.PI/2;plaza.position.y=.17;plaza.receiveShadow=true;group.add(plaza);
  const useMirror = !opts.mobile && (pal.wetness ?? 0.25) > 0.01;
  const mirrorWeight={value: useMirror ? 1 : 0};
  const omit=[],restore=[];
  if (useMirror) {
    const probeSize = 512;
    plazaMirror = new Reflector(plazaGeo, {
      clipBias: .003, textureWidth: probeSize, textureHeight: probeSize, multisample: 0
    });
    plazaMirror.material.colorWrite = plazaMirror.material.depthWrite = false;
    plazaMirror.rotation.x = -Math.PI / 2; plazaMirror.position.y = .17;
    plazaMirror.renderOrder = -10; group.add(plazaMirror);
    plazaMat.onBeforeCompile = shader => {
      shader.uniforms.uProbe = plazaMirror.material.uniforms.tDiffuse;
      shader.uniforms.uProject = plazaMirror.material.uniforms.textureMatrix;
      shader.uniforms.uMirror = mirrorWeight;
      shader.vertexShader = 'uniform mat4 uProject; varying vec4 vProjected;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\n vProjected = uProject * vec4(position,1.);');
      shader.fragmentShader = 'uniform sampler2D uProbe; uniform float uMirror; varying vec4 vProjected;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
          float pool = 1.0-smoothstep(.645,.743,roughnessFactor);
          vec2 ripple=texture2D(normalMap,vNormalMapUv).rg-.5;
          vec2 uvMirror=clamp(vProjected.xy/vProjected.w+ripple*.035,0.0,1.0);
          vec3 reflection=texture2D(uProbe,uvMirror).rgb;
          float grazing=pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),2.);
          outgoingLight+=min(reflection,vec3(1.3))*(.002+.045*pool)*(.28+.58*grazing)*uMirror;
          #include <opaque_fragment>`);
    };
    const capture = plazaMirror.onBeforeRender;
    plazaMirror.onBeforeRender = function (renderer, scene, camera) {
      for (const mesh of omit) if (mesh.visible) { mesh.visible = false; restore.push(mesh); }
      plaza.visible = false;
      try { capture.call(this, renderer, scene, camera); }
      finally {
        plaza.visible = true;
        for (const mesh of restore) mesh.visible = true;
        restore.length = 0;
      }
    };
  }
  const plazaRing=new T.Mesh(track(new T.RingGeometry(12.68,12.75,96)),cel(new T.MeshStandardMaterial({
    color:0xab7436,roughness:.39,metalness:.6,emissive:0x59361b
  }), { rim: false, halftone: false }));
  plazaRing.rotation.x=-Math.PI/2;plazaRing.position.y=.18;group.add(plazaRing);
  { // emissive runway lights ringing the plaza (one instanced draw)
    const rl = new T.InstancedMesh(track(new T.SphereGeometry(0.09, 8, 6)),
      track(new T.MeshStandardMaterial({ color: 0x180c02, emissive: pal.horizon, emissiveIntensity: 3.2, roughness: 0.4 })), 18);
    const d0 = new T.Object3D();
    for (let i = 0; i < 18; i++) {
      const a2 = (i / 18) * Math.PI * 2;
      d0.position.set(Math.cos(a2) * 13.9, 0.3, Math.sin(a2) * 13.9);
      d0.updateMatrix(); rl.setMatrixAt(i, d0.matrix);
    }
    group.add(rl);
  }
  const atx = asphaltTextures();
  track(atx.map); track(atx.normalMap); track(atx.roughnessMap);
  const road = new T.Mesh(track(new T.RingGeometry(24, 31, 48)),
    cel(new T.MeshStandardMaterial({ map: atx.map, normalMap: atx.normalMap, normalScale: new T.Vector2(0.55, 0.55), roughness: 1.0, metalness: 0.08 }), { rim: false }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.03; road.receiveShadow = true; group.add(road);
  const roadLine = new T.Mesh(track(new T.RingGeometry(27.3, 27.7, 48)), track(new T.MeshStandardMaterial({ color: new T.Color(pal.horizon).lerp(new T.Color(pal.ground), 0.45), roughness: 0.9, metalness: 0.02, transparent: true, opacity: 0.68 })));
  roadLine.rotation.x = -Math.PI / 2; roadLine.position.y = 0.05; roadLine.receiveShadow = true; group.add(roadLine);
  // rumble bars: eight ridges across the lane (Night Shift foley, road.hpp) —
  // crossing them fires the front/rear-axle impact pattern in game.js/audio.js
  const rumbleStrips = [];
  {
    const bumps = new T.InstancedMesh(track(new RoundedBoxGeometry(0.2, 0.09, 6.0, 2, 0.04)),
      cel(new T.MeshStandardMaterial({ color: 0x9a7f26, roughness: 0.9, metalness: 0.05 }), { rim: false, halftone: false }), 32);
    const dB = new T.Object3D();
    let bi = 0;
    for (const deg of [45, 135, 225, 315]) {
      const a = deg * Math.PI / 180;
      const cx = Math.cos(a) * 27.5, cz = Math.sin(a) * 27.5;
      const tanX = -Math.sin(a), tanZ = Math.cos(a), radX = Math.cos(a), radZ = Math.sin(a);
      for (let k = 0; k < 8; k++) {
        const off = (k - 3.5) * 0.52;
        dB.position.set(cx + tanX * off, 0.075, cz + tanZ * off);
        dB.rotation.set(0, Math.atan2(radX, radZ), 0);
        dB.updateMatrix();
        bumps.setMatrixAt(bi++, dB.matrix);
      }
      rumbleStrips.push({ x: cx, z: cz, tanX, tanZ, radX, radZ, cd: 0 });
    }
    bumps.receiveShadow = true;
    group.add(bumps);
  }
  { // boundary fence (restrained architectural perimeter guideline, not neon laser wall)
    const fenceCol = districtIdx % 3 === 0 ? 0xb08a64 : districtIdx % 3 === 2 ? 0x608b8a : 0x6a7c88;
    const fenceTex = track(canvasTex(128, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h); ctx.strokeStyle = 'rgba(200,215,225,0.65)'; ctx.lineWidth = 2;
      for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 16, h); ctx.lineTo(x + 32, 0); ctx.stroke(); }
    }, [36, 1]));
    fenceTex.wrapS = T.RepeatWrapping;
    const fence = new T.Mesh(track(new T.CylinderGeometry(ARENA_R + 0.5, ARENA_R + 0.5, 4.2, 48, 1, true)),
      track(new T.MeshBasicMaterial({ map: fenceTex, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false, color: fenceCol })));
    fence.position.y = 2.1; group.add(fence);
    rotators.push({ obj: fenceTex, axis: 'offsetX', speed: 0.03 });
  }

  // ---------- procedural terrain beyond the fence (heightfield + scatter) ----------
  const terrainNoise = new FastNoiseLite(seed * 911 + districtIdx * 37 + 5);
  const smooth01 = (a2, b2, x) => { const t = clamp((x - a2) / (b2 - a2), 0, 1); return t * t * (3 - 2 * t); };
  function terrainHeight(x, z) {
    const r = Math.hypot(x, z);
    const mask = smooth01(62, 125, r);
    if (mask <= 0) return 0;
    const ridge = terrainNoise.ridged(x * 0.014 + 13.1, z * 0.014 + 7.7, { octaves: 4 });
    const rolling = terrainNoise.fbm(x * 0.02 + 3.3, z * 0.02 + 9.1, { octaves: 3 });
    let h = mask * (Math.pow(ridge, 1.6) * 46 + Math.max(0, rolling) * 9);
    // distant jagged peak ring (snowline painted by vertex colour below)
    const peak = terrainNoise.ridged(x * 0.011 + 31, z * 0.011 + 17, { octaves: 4 });
    h += smooth01(165, 255, r) * Math.pow(peak, 2.2) * 95;
    h += smooth01(240, 320, r) * terrainNoise.ridged(x * 0.006 + 71, z * 0.006 + 43, { octaves: 3 }) * 60;
    return h;
  }
  {
    const tg = track(new T.PlaneGeometry(560, 560, 118, 118));
    tg.rotateX(-Math.PI / 2);
    const posA = tg.attributes.position;
    const cols = new Float32Array(posA.count * 3);
    const cBase = new T.Color(pal.ground).multiplyScalar(0.72);
    const cDark = new T.Color(pal.groundLine);
    const cRock = new T.Color(pal.ground).lerp(new T.Color(pal.skyMid), 0.35).multiplyScalar(nocturne ? 0.8 : 0.95);
    const cPeak = new T.Color(pal.horizon).lerp(new T.Color(pal.skyMid), 0.42).multiplyScalar(nocturne ? 0.78 : 0.92);
    const tc = new T.Color();
    for (let i = 0; i < posA.count; i++) {
      const x = posA.getX(i), z = posA.getZ(i);
      const h = terrainHeight(x, z);
      posA.setY(i, h - 0.06);
      const slope = Math.min(1, (Math.abs(terrainHeight(x + 3, z) - h) + Math.abs(terrainHeight(x, z + 3) - h)) * 0.35);
      const patch = terrainNoise.fbm(x * 0.045, z * 0.045, { octaves: 3 }) * 0.5 + 0.5;
      tc.copy(cBase).lerp(cDark, patch * 0.55).lerp(cRock, slope * 0.8).lerp(cPeak, smooth01(34, 62, h) * 0.62);
      cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b;
    }
    tg.setAttribute('color', new T.BufferAttribute(cols, 3));
    tg.computeVertexNormals();
    const rockTex = track(rockDetailTexture());
    const terrain = new T.Mesh(tg, cel(new T.MeshStandardMaterial({ map: rockTex, vertexColors: true, roughness: 1, metalness: 0.02 }), { rim: false }));
    terrain.material.color.setRGB(1, 0.96 + ((seed * 7) % 5) * 0.012, 0.93 + ((seed * 11) % 5) * 0.014); // per-mission ground mood tint
    terrain.receiveShadow = true;
    group.add(terrain);
    // noise-scattered rocks + alien trees on the hills (instanced = 3 draw calls)
    const dummy = new T.Object3D();
    const rCol = new T.Color();
    const rocks = new T.InstancedMesh(track(new T.IcosahedronGeometry(1, 0)),
      cel(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0.04, flatShading: true }), { rimStrength: 0.12 }), 420);
    let placed = 0, guard = 0;
    while (placed < 420 && guard++ < 2600) {
      const a = rng() * Math.PI * 2, r = 68 + Math.pow(rng(), 0.7) * 190;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainHeight(x, z);
      if (h < 0.4) continue;
      const sc = 0.7 + rng() * 2.8;
      dummy.position.set(x, h + sc * 0.22, z);
      dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummy.scale.set(sc, sc * (0.55 + rng() * 0.6), sc);
      dummy.updateMatrix();
      rocks.setColorAt(placed, rCol.copy(cRock).multiplyScalar(0.68 + rng() * 0.44));
      rocks.setMatrixAt(placed++, dummy.matrix);
    }
    rocks.count = placed; rocks.receiveShadow = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    group.add(rocks);
    const TREES = 850;
    const trunks = new T.InstancedMesh(track(new T.CylinderGeometry(0.16, 0.32, 2.8, 6)),
      cel(new T.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.95, flatShading: true }), { rim: false }), TREES);
    const canopies = new T.InstancedMesh(track(new T.IcosahedronGeometry(1.7, 1)),
      cel(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05, flatShading: true }), { rimStrength: 0.2 }), TREES);
    const cTmp = new T.Color();
    placed = 0; guard = 0;
    while (placed < TREES && guard++ < 5200) {
      const a = rng() * Math.PI * 2, r = 66 + Math.pow(rng(), 0.8) * 130;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainHeight(x, z);
      if (h < 0.3) continue;
      // grove clustering: trees gather where the clump field is high
      const clump = terrainNoise.fbm(x * 0.018 + 51.7, z * 0.018 + 23.9, { octaves: 2 });
      if (clump < -0.08 && rng() > 0.12) continue;
      const s2 = 0.8 + rng() * 0.9;
      dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
      dummy.position.set(x, h + 1.3 * s2, z); dummy.scale.set(s2, s2, s2); dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(x, h + (2.8 + 1.1) * s2, z);
      dummy.scale.set(s2, s2 * 0.78, s2); dummy.updateMatrix();
      canopies.setMatrixAt(placed, dummy.matrix);
      canopies.setColorAt(placed, cTmp.setHex(pal.canopy[(rng() * pal.canopy.length) | 0]).multiplyScalar(0.75 + rng() * 0.4));
      placed++;
    }
    trunks.count = placed; canopies.count = placed;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies);
    // instanced grass tufts carpeting the slopes outside the fence
    const TUFTS = 1400;
    const tufts = new T.InstancedMesh(track(new T.ConeGeometry(0.09, 0.55, 5)),
      cel(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), { rim: false, halftone: false }), TUFTS);
    placed = 0; guard = 0;
    while (placed < TUFTS && guard++ < 9000) {
      const a = rng() * Math.PI * 2, r = 59 + Math.pow(rng(), 1.5) * 140;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = terrainHeight(x, z);
      const sc = 0.7 + rng() * 1.3;
      dummy.position.set(x, h + 0.26 * sc, z);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tufts.setMatrixAt(placed, dummy.matrix);
      tufts.setColorAt(placed, cTmp.setHex(pal.canopy[(rng() * pal.canopy.length) | 0]).multiplyScalar(0.4 + rng() * 0.35));
      placed++;
    }
    tufts.count = placed;
    if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
    group.add(tufts);
  }

  // ---------- valley clouds + mist (fly-through billboards drifting over the hills) ----------
  {
    const cn = new FastNoiseLite(707);
    const cloudCanvas = makeCanvas(256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h;
        const rr = Math.hypot((u - 0.5) * 1.25, (v - 0.52) * 1.7);
        let a = cn.tileFbm(u, v, { basePeriod: 5, octaves: 4 });
        a = Math.max(0, a - 0.42) * 2.2 * Math.max(0, 1 - rr * 1.7);
        const i = (y * w + x) * 4;
        img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255; img.data[i + 3] = Math.min(255, a * 255);
      }
      ctx.putImageData(img, 0, 0);
    });
    const cloudTex = track(new T.CanvasTexture(cloudCanvas));
    const cloudTint = new T.Color(pal.horizon).lerp(new T.Color(0xffffff), 0.55);
    const cloudCount = opts.mobile ? 10 : 14;
    for (let i = 0; i < cloudCount; i++) {
      const m = new T.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.2 + rng() * 0.22, depthWrite: false, fog: false, color: cloudTint, rotation: (rng() - 0.5) * 0.4 });
      const sp = new T.Sprite(m);
      const a = (i / cloudCount) * Math.PI * 2 + rng() * 0.4, r = 95 + Math.pow(rng(), 0.8) * 200;
      const sc = 60 + rng() * 85;
      sp.position.set(Math.cos(a) * r, 45 + rng() * 75, Math.sin(a) * r);
      sp.scale.set(sc, sc * 0.42, 1);
      group.add(sp);
      valleyClouds.push({ sp, drift: 0.6 + rng() * 1.4 });
    }
    for (let i = 0; i < 5; i++) {
      const mm = new T.Mesh(track(new T.PlaneGeometry(150, 150)),
        track(new T.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.10 + rng() * 0.06, depthWrite: false, color: pal.horizon })));
      mm.rotation.x = -Math.PI / 2; mm.rotation.z = rng() * 3;
      const a = rng() * Math.PI * 2, r = 95 + rng() * 90;
      mm.position.set(Math.cos(a) * r, 7 + i * 2.2, Math.sin(a) * r);
      mm.renderOrder = 4;
      mm.userData.drift = 0.5 + rng() * 0.8;
      group.add(mm);
      valleyMists.push(mm);
    }
  }

  // ---------- incursion chapter: Vale Prime collapse (mission 17 only) ----------
  if (incursion) {
    // Vale Prime itself: gas-band limb filling the northern horizon, slow spin
    const pn = new FastNoiseLite(909);
    const planetCanvas = makeCanvas(512, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const cA = [16, 90, 110], cB = [64, 44, 120], cC = [30, 160, 170];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h;
        const band = 0.5 + 0.5 * Math.sin(v * 22 + pn.tileFbm(u, v, { basePeriod: 4, octaves: 3 }) * 6);
        const swirl = pn.tileFbm(u, v, { basePeriod: 3, octaves: 4 });
        let r = cA[0] + (cB[0] - cA[0]) * band, g = cA[1] + (cB[1] - cA[1]) * band, b = cA[2] + (cB[2] - cA[2]) * band;
        const mixAmt = Math.max(0, swirl - 0.35);
        r += (cC[0] - r) * mixAmt; g += (cC[1] - g) * mixAmt; b += (cC[2] - b) * mixAmt;
        const i = (y * w + x) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    });
    const planetTex = track(new T.CanvasTexture(planetCanvas)); planetTex.colorSpace = T.SRGBColorSpace;
    const valePrime = new T.Mesh(track(new T.SphereGeometry(205, 36, 24)), track(new T.MeshBasicMaterial({ map: planetTex, fog: false })));
    valePrime.position.set(0, -95, -310);
    group.add(valePrime);
    incursionDyn.push({ kind: 'spin', obj: valePrime, sp: 0.008 });
    const halo = new T.Mesh(track(new T.SphereGeometry(216, 32, 20)), track(new T.MeshBasicMaterial({ color: 0x3fc8e8, transparent: true, opacity: 0.10, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
    halo.position.copy(valePrime.position);
    group.add(halo);
    // shattered magnetosphere rings arcing around the planet
    for (const [rr, tube, arc, tiltX, tiltZ, sp] of [[228, 2.4, 4.3, 1.15, 0.3, 0.02], [246, 1.6, 3.4, 1.45, -0.5, -0.014]]) {
      const ring = new T.Mesh(track(new T.TorusGeometry(rr, tube, 8, 72, arc)), track(new T.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.75, fog: false })));
      ring.position.copy(valePrime.position);
      ring.rotation.set(tiltX, 0, tiltZ);
      group.add(ring);
      incursionDyn.push({ kind: 'ring', obj: ring, sp });
    }
    // the magnetosphere dome over the arena — the shield being restored
    const domeMat = track(new T.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    const dome = new T.Mesh(track(new T.SphereGeometry(57, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)), domeMat);
    dome.renderOrder = 6;
    group.add(dome);
    incursionDyn.push({ kind: 'dome', mat: domeMat });
    // metal wreckage being pulled UP into the collapsing sky (streaking points)
    const DN = 420;
    const dPos = new Float32Array(DN * 3);
    const dSeeds = [];
    for (let i = 0; i < DN; i++) dSeeds.push({ a: rng() * Math.PI * 2, r: 58 + rng() * 130, y: rng() * 120, sp: 7 + rng() * 13 });
    const dGeo = track(new T.BufferGeometry());
    dGeo.setAttribute('position', new T.BufferAttribute(dPos, 3));
    const debris = new T.Points(dGeo, track(new T.PointsMaterial({ color: 0xffc98a, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
    debris.renderOrder = 5; debris.frustumCulled = false;
    group.add(debris);
    incursionDyn.push({ kind: 'debris', geo: dGeo, seeds: dSeeds });
    // tumbling wreckage chunks spiralling upward around the arena
    const WY = 36;
    const wreck = new T.InstancedMesh(track(new T.BoxGeometry(1, 1, 1)), track(new T.MeshStandardMaterial({ color: 0x565e6c, metalness: 0.85, roughness: 0.42, emissive: 0xff6a2a, emissiveIntensity: 0.25, envMapIntensity: 0.9 })), WY);
    wreck.frustumCulled = false;
    const wSeeds = [];
    for (let i = 0; i < WY; i++) wSeeds.push({ a: rng() * Math.PI * 2, r: 68 + rng() * 110, y: 8 + rng() * 65, sp: 0.8 + rng() * 1.8, ph: rng() * 6.28, sx: 1 + rng() * 3, sy: 0.5 + rng() * 1.4, sz: 1 + rng() * 2, rx: rng() * 3, ry: rng() * 3 });
    group.add(wreck);
    incursionDyn.push({ kind: 'wreck', mesh: wreck, seeds: wSeeds });
    // tilted basalt monoliths ring the arena — real cover, with live colliders
    const monoMat = track(new T.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.92, metalness: 0.25, emissive: 0x1a4a66, emissiveIntensity: 0.5, flatShading: true, envMapIntensity: 0.5 }));
    const monos = new T.InstancedMesh(track(new T.BoxGeometry(1.5, 6.5, 0.9)), monoMat, 14);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const r = 50 + rng() * 5;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const sc = 0.8 + rng() * 0.7;
      incursionDummy.position.set(x, terrainHeight(x, z) + 2.6 * sc, z);
      incursionDummy.rotation.set((rng() - 0.5) * 0.22, -a + Math.PI / 2 + (rng() - 0.5) * 0.2, (rng() - 0.5) * 0.3);
      incursionDummy.scale.set(1, sc, 1);
      incursionDummy.updateMatrix();
      monos.setMatrixAt(i, incursionDummy.matrix);
      circles.push({ x, z, r: 1.35, topY: 6.5 });
    }
    monos.instanceMatrix.needsUpdate = true;
    monos.castShadow = true;
    group.add(monos);
  }

  // ---------- sky-shard ring + crystal clusters (seeded far-field dressing) ----------
  {
    const dummy = new T.Object3D();
    // floating rock shards beyond the fence give the horizon parallax while flying
    const shardGeo = track(new T.ConeGeometry(1, 1, 5));
    const shardMat = track(new T.MeshStandardMaterial({ color: new T.Color(pal.hemiGnd).lerp(new T.Color(0x8a7a9a), 0.5), roughness: 1, metalness: 0.05, flatShading: true, envMapIntensity: 0.4 }));
    const shards = new T.InstancedMesh(shardGeo, shardMat, 60);
    for (let i = 0; i < 60; i++) {
      const a = rng() * Math.PI * 2, r = 135 + rng() * 170;
      const sx = 6 + rng() * 14, sy = 9 + rng() * 22;
      dummy.position.set(Math.cos(a) * r, 38 + rng() * 85, Math.sin(a) * r);
      dummy.rotation.set((rng() - 0.5) * 0.9, rng() * Math.PI, (rng() - 0.5) * 0.9 + Math.PI); // mostly inverted cones
      dummy.scale.set(sx, sy, sx * (0.7 + rng() * 0.6));
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
    if(districtIdx%3!==1)group.add(shards);

    // emissive crystal clusters ringing the arena edge (district horizon hue)
    const crysGeo = track(new T.OctahedronGeometry(1));
    const crysMat = track(new T.MeshStandardMaterial({ color: 0x0a1420, emissive: pal.horizon, emissiveIntensity: 1.15, roughness: 0.25, metalness: 0.1, flatShading: true, envMapIntensity: 1.0 }));
    const crystals = new T.InstancedMesh(crysGeo, crysMat, 90);
    for (let i = 0; i < 90; i++) {
      const a = rng() * Math.PI * 2, r = 49 + rng() * 8;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = 0.5 + rng() * 1.5;
      dummy.position.set(x, terrainHeight(x, z) + s * 1.1, z);
      dummy.rotation.set((rng() - 0.5) * 0.7, rng() * Math.PI, (rng() - 0.5) * 0.7);
      dummy.scale.set(s * 0.55, s * 2.1, s * 0.55);
      dummy.updateMatrix();
      crystals.setMatrixAt(i, dummy.matrix);
    }
    crystals.instanceMatrix.needsUpdate = true;
    group.add(crystals);
  }

  // ---------- GPU ambient particles (petals / embers / motes) ----------
  let ambientMat = null;
  {
    const N = 1100;
    const pos = new Float32Array(N * 3), seed = new Float32Array(N), size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 62;
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rng() * 18; pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = rng(); size[i] = 1.6 + rng() * 2.6;
    }
    const g = track(new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
    g.setAttribute('aSize', new T.BufferAttribute(size, 1));
    ambientMat = track(new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uColor: { value: new T.Color(pal.motes) } },
      vertexShader: `attribute float aSeed; attribute float aSize;
        uniform float uTime; varying float vA; varying float vS;
        void main(){
          vec3 p = position;
          float fall = 0.35 + aSeed * 0.75;
          p.y = mod(p.y - uTime * fall, 18.0);
          p.x += sin(uTime * (0.35 + aSeed * 0.8) + aSeed * 40.0) * 1.4;
          p.z += cos(uTime * (0.28 + aSeed * 0.6) + aSeed * 31.0) * 1.4;
          vA = smoothstep(0.0, 2.5, p.y) * smoothstep(18.0, 12.0, p.y);
          vS = aSeed;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min(7.0, aSize * (36.0 / max(1.0, -mv.z)));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; varying float vS;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv * vec2(1.0, 1.0 + vS * 0.8));
          float a = smoothstep(0.5, 0.1, d) * vA * 0.55;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    const pts = new T.Points(g, ambientMat);
    pts.frustumCulled = false;
    group.add(pts);
  }

  // ---------- buildings (instanced for <=100 draw calls) ----------
  const bases = ['#5c4335', '#444b50', '#2b3e42'];
  const lits = ['#e5aa6c', '#d0a272', '#7bc4be'];
  const bt = buildingTextures(pal.towerBase || bases[districtIdx % 3], pal.towerLit || lits[districtIdx % 3], rng, nocturne);
  track(bt.map); track(bt.emis); track(bt.normal); track(bt.rough);
  const wallMat = cel(new T.MeshStandardMaterial({ map: bt.map, normalMap: bt.normal, normalScale: new T.Vector2(nocturne ? .32 : .55, nocturne ? .32 : .55), emissiveMap: bt.emis, emissive: 0xffffff, emissiveIntensity: nocturne ? .72 : 1.15, roughness: 1.0, metalness: 0.08 }), { rimStrength: nocturne ? .10 : .20, ...(nocturne ? {halftone:false} : {}) });
  const trimMat = cel(new T.MeshStandardMaterial({ color: nocturne ? 0x716b60 : new T.Color(pal.horizon).multiplyScalar(0.85), roughness: 0.35, metalness: 0.55, emissive: nocturne ? 0x5b5750 : new T.Color(pal.horizon), emissiveIntensity: nocturne ? .09 : .35 }), { rimStrength: 0.3 });
  const towerSpecs = [];
  function tower(x, z, w, d, h, collide = true) {
    const ry = rng() * 0.6;
    towerSpecs.push({ x, z, w, d, h, ry });
    addBlob(x, z, Math.max(w, d) * 1.7, 0.34);
    if (collide) circles.push({ x, z, r: Math.max(w, d) * 0.62, topY: h + 1 });
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.3;
    const r = randRange(rng, 80, 108);
    const tx=Math.cos(a)*r,tz=Math.sin(a)*r;
    tower(tz<0&&Math.abs(tx-6)<16?24:tx, tz, randRange(rng, 9, 16), randRange(rng, 9, 16), randRange(rng, 18, 44), false);
  }
  for (const [x, z] of [[-42, -18], [44, -26], [-38, 34], [40, 30], [-19, -50], [-14, 48]])
    tower(x, z, randRange(rng, 7, 10), randRange(rng, 7, 10), randRange(rng, 12, 20));
  if (towerSpecs.length) {
    const tBodies = new T.InstancedMesh(track(new T.BoxGeometry(1, 1, 1)), wallMat, towerSpecs.length);
    const tCaps = new T.InstancedMesh(track(new T.BoxGeometry(1, 1, 1)), trimMat, towerSpecs.length);
    const td = new T.Object3D();
    towerSpecs.forEach((sp, i) => {
      td.position.set(sp.x, sp.h / 2, sp.z);
      td.rotation.set(0, sp.ry, 0);
      td.scale.set(sp.w, sp.h, sp.d);
      td.updateMatrix();
      tBodies.setMatrixAt(i, td.matrix);
      if(nocturne){const tone=new T.Color().setRGB(.87+.13*((i*13)%9)/8,.88+.12*((i*7)%9)/8,.9+.10*((i*5)%9)/8); tBodies.setColorAt(i,tone);}
      td.position.set(sp.x, sp.h + 0.25, sp.z);
      td.scale.set(sp.w * 1.08, 0.5, sp.d * 1.08);
      td.updateMatrix();
      tCaps.setMatrixAt(i, td.matrix);
    });
    tBodies.castShadow = tBodies.receiveShadow = true;
    tBodies.instanceMatrix.needsUpdate = true;
    if(tBodies.instanceColor)tBodies.instanceColor.needsUpdate=true;
    tCaps.instanceMatrix.needsUpdate = true;
    group.add(tBodies, tCaps);
  }
  if (T2.SkyTower) { // Blender v2 sky towers on the horizon
    for (const [x, z, s2, ry] of [[-120, -70, 2.4, .5], [125, -40, 2.8, -.3], [60, -130, 2.2, 1.2]]) {
      const t = T2.SkyTower.clone(true);
      t.position.set(x, 0, z); t.scale.setScalar(s2); t.rotation.y = ry;
      t.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      celTree(t, { halftone: false, rimStrength: 0.2 });
      group.add(t);
    }
  }
  { // GLB v1 district skylines
    const key = ['Sunstone', 'Nocturne', 'Lumen'][districtIdx % 3];
    if (T2[key]) for (const [x, z, s2, ry] of [[-95, -80, 15, 0.6], [100, -60, 18, -0.4], [-70, 95, 13, 2.4], [85, 85, 16, 2.9]]) {
      const d = T2[key].clone(true);
      d.position.set(x, 0, z); d.scale.setScalar(s2); d.rotation.y = ry;
      d.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      celTree(d, { halftone: false, rimStrength: 0.18 });
      group.add(d);
    }
  }

  // Carved railings and amber lamp housings frame the opening approach.
  if(districtIdx%3===1){
    const ashlar=cel(new T.MeshStandardMaterial({color:0x464a4f,roughness:.84,metalness:.05}), { rimStrength: 0.16 });
    const frames=[],columns=[],lamps=[];
    for(const sign of [-1,1]){
      const x=sign*8.65;
      for(const z of [-4.6,4.6]){
        boxes.push({minX:x-.34,maxX:x+.34,minZ:z-2.72,maxZ:z+2.72,top:1.23});
        frames.push([x,.27,z,.6,.21,5.68],[x,1.13,z,.54,.2,5.68]);
        for(let i=-4;i<=4;i++)columns.push([x,.74,z+i*.55,.16,.78,.16]);
        for(const edge of [-1,1]){
          const at=z+edge*2.64;
          frames.push([x,.78,at,.62,1.2,.65],[x,1.44,at,.75,.17,.76],[x,1.98,at,.45,.11,.45]);
          lamps.push([x,1.73,at,.24,.43,.24]);
          circles.push({x,z:at,r:.42,topY:2.04});
        }
        staticBlobs.push({ x, y: 0.198, z, sx: 2, sy: 7.9 });
      }
    }
    function batch(data,shape,mat){
      const mesh=new T.InstancedMesh(track(shape),mat,data.length);
      const temp=new T.Object3D();
      data.forEach(([x,y,z,w,h,d],i)=>{
        temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);
      });
      mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    batch(frames,new RoundedBoxGeometry(1,1,1,1,.07),ashlar);
    batch(columns,new T.LatheGeometry([[1,-.5],[1,-.42],[.56,-.34],[.88,-.13],[.89,-.06],[.46,.23],[.52,.35],[.96,.42],[1,.5]].map(v=>new T.Vector2(...v)),10),ashlar);
    batch(lamps,new T.CylinderGeometry(.68,.49,1,8),cel(new T.MeshStandardMaterial({color:0xff912a,emissive:0xff982c,emissiveIntensity:2.25}), { rim: false, halftone: false }));
  }
  // ---------- cover blocks & terraces (instanced) ----------
  const panelTex = track(regionTex(trimBase, 0.5, 0.5, 2, 2));
  const stoneTex = track(regionTex(trimBase, 0, 0.5, 3, 3));
  const coverMat = cel(new T.MeshStandardMaterial({ map: panelTex, roughness: 0.6, metalness: 0.45 }), { rimStrength: 0.25 });
  const platMat = cel(new T.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.05 }), { rimStrength: 0.2 });
  const coverSpecs = [], platSpecs = [], trimSpecs = [];
  function block(x, z, w, d, h, mat, platformTop = null) {
    (mat === wallMat ? towerSpecs : mat === platMat ? platSpecs : coverSpecs).push({ x, z, w, d, h, ry: 0 });
    addBlob(x, z, Math.max(w, d) * 1.35, 0.3);
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: h, h });
    if (platformTop !== null) platforms.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: platformTop });
  }
  for (const [x, z, w, d] of [[-16, -8, 7, 1.4], [16, 8, 7, 1.4], [-8, 16, 1.4, 7], [8, -16, 1.4, 7], [-24, 22, 6, 1.4], [24, -22, 6, 1.4]])
    block(x, z, w, d, 1.25, coverMat, 1.25);
  function terrace(cx, cz) {
    for (const [w, d, h] of [[11, 11, 0.55], [8.5, 8.5, 1.15], [6, 6, 1.8]]) block(cx, cz, w, d, h, platMat, h);
    trimSpecs.push({ x: cx, y: 1.9, z: cz, w: 6.3, h: 0.18, d: 6.3 });
  }
  terrace(30, 28); terrace(-30, -28); terrace(-32, 26);
  { // per-mission seeded layout: every mission plays a different arena
    const keepClear = [[0, 20], [0, 14], [0, -14], [20, -6], [-20, 10], [8, 20], [30, -28], [-32, 6], [6, 34], [30, 28], [-30, -28], [-32, 26], [0, -38], [34, 20], [-34, 24], [0, -42], [-30, -30]];
    const clearOf = (x, z, d) => keepClear.every(([kx, kz]) => Math.hypot(x - kx, z - kz) > d);
    const spot = (minR, maxR, d) => {
      for (let tries = 0; tries < 40; tries++) {
        const a = rng() * Math.PI * 2, r = randRange(rng, minR, maxR);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (clearOf(x, z, d)) return [x, z];
      }
      return null;
    };
    for (let i = 0; i < 2; i++) { const s = spot(27, 40, 11); if (s) terrace(s[0], s[1]); }
    const nCover = 5 + (rng() * 3 | 0); // 5-7 tactical cover clusters, reshuffled every mission
    for (let i = 0; i < nCover; i++) {
      const s = spot(19, 43, 8); if (!s) continue;
      const [x, z] = s;
      const horiz = rng() > 0.5, len = randRange(rng, 4.5, 7.5), hgt = randRange(rng, 1.1, 1.7);
      const stacked = rng() > 0.55;
      block(x, z, horiz ? len : 1.4, horiz ? 1.4 : len, hgt, rng() > 0.4 ? coverMat : platMat, stacked ? hgt : null);
      if (rng() > 0.45) { // perpendicular buddy block -> L-shaped corner cover
        const off = len / 2 + 0.8;
        block(horiz ? x + off : x, horiz ? z : z + off, horiz ? 1.4 : len * 0.55, horiz ? len * 0.55 : 1.4, hgt * randRange(rng, 0.8, 1.1), coverMat, null);
      }
    }
  }

  // ---------- lamps + volumetric cones (instanced) + lantern strings ----------
  const lampColor=districtIdx%3===1?0xff9e40:pal.horizon;
  const lampGlowMat = cel(new T.MeshStandardMaterial({ color: 0x221102, emissive: lampColor, emissiveIntensity: 2.6 }), { rim: false, halftone: false });
  const poleMat = cel(new T.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.45, metalness: 0.65 }), { rimStrength: 0.2 });
  const coneAlpha = track(alphaGradientTexture());
  const coneSpecs = [];
  function lightCone(x, y, z, rBottom, height, color, opacity) {
    // Same additive cone material batched when color === lampColor && opacity ~ 0.14
    if (color === lampColor && Math.abs(opacity - 0.14) < 0.02) {
      coneSpecs.push({ x, y: y - height / 2, z, rBottom, height });
      return null;
    }
    const mat = track(new T.MeshBasicMaterial({ color, transparent: true, opacity, alphaMap: coneAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    const cone = new T.Mesh(track(new T.CylinderGeometry(0.18, rBottom, height, 14, 1, true)), mat);
    cone.position.set(x, y - height / 2, z);
    cone.renderOrder = 3;
    group.add(cone);
    return cone;
  }
  const lampPts = [], procPoles = [], procBulbs = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    const x = Math.cos(a) * 20, z = Math.sin(a) * 20;
    lampPts.push([x, z]);
    let bulbY = 3.7;
    if (T2.LanternPylon) {
      const p = T2.LanternPylon.clone(true);
      p.position.set(x, 0, z); p.rotation.y = -a + Math.PI / 2; p.scale.setScalar(0.56);
      p.traverse(o=>{
        if(!o.isMesh)return;
        if(o.material.name==='Lantern Warm')o.material=lampGlowMat;
        else { o.castShadow=true; o.material = toCelMaterial(o.material, { rimColor: pal.horizon, rimStrength: 0.24 }); }
      });
      group.add(p);
      bulbY=2.8;
    } else {
      procPoles.push([x, 1.8, z]);
      procBulbs.push([x, 3.7, z]);
    }
    lightCone(x, bulbY, z, 1.7, 3.4, lampColor, 0.14);
    addBlob(x, z, 2.2, 0.3);
  }
  if (procPoles.length) {
    const pInst = new T.InstancedMesh(track(new T.CylinderGeometry(0.07, 0.1, 3.6, 6)), poleMat, procPoles.length);
    const bInst = new T.InstancedMesh(track(new T.SphereGeometry(0.17, 8, 6)), lampGlowMat, procBulbs.length);
    const ld = new T.Object3D();
    procPoles.forEach(([x, y, z], i) => { ld.position.set(x, y, z); ld.updateMatrix(); pInst.setMatrixAt(i, ld.matrix); });
    procBulbs.forEach(([x, y, z], i) => { ld.position.set(x, y, z); ld.updateMatrix(); bInst.setMatrixAt(i, ld.matrix); });
    pInst.castShadow = true; pInst.instanceMatrix.needsUpdate = true; bInst.instanceMatrix.needsUpdate = true;
    group.add(pInst, bInst);
  }
  if (coneSpecs.length) {
    const cMat = track(new T.MeshBasicMaterial({ color: lampColor, transparent: true, opacity: 0.14, alphaMap: coneAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    const cInst = new T.InstancedMesh(track(new T.CylinderGeometry(0.18, 1, 1, 14, 1, true)), cMat, coneSpecs.length);
    const cd = new T.Object3D();
    coneSpecs.forEach((c, i) => { cd.position.set(c.x, c.y, c.z); cd.scale.set(c.rBottom, c.height, c.rBottom); cd.updateMatrix(); cInst.setMatrixAt(i, cd.matrix); });
    cInst.renderOrder = 3; cInst.instanceMatrix.needsUpdate = true; group.add(cInst);
  }
  { // lantern strings between lamps (instanced bulbs + chain lines)
    const segN = 9, total = lampPts.length * segN;
    const inst = new T.InstancedMesh(track(new T.SphereGeometry(0.1, 6, 5)), track(lampGlowMat.clone()), total);
    const dummy = new T.Object3D();
    const linePts = [];
    let idx = 0;
    for (let i = 0; i < lampPts.length; i++) {
      const [x1, z1] = lampPts[i], [x2, z2] = lampPts[(i + 1) % lampPts.length];
      let prev = null;
      for (let k = 0; k <= segN; k++) {
        const t = k / segN;
        const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
        const y = 3.45 - Math.sin(t * Math.PI) * 0.65;
        dummy.position.set(x, y, z); dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
        if (prev) linePts.push(prev[0], prev[1], prev[2], x, y + 0.06, z);
        prev = [x, y + 0.06, z];
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    const lg = track(new T.BufferGeometry());
    lg.setAttribute('position', new T.Float32BufferAttribute(linePts, 3));
    group.add(new T.LineSegments(lg, track(new T.LineBasicMaterial({ color: 0x14161e }))));
  }
  pulsers.push({ mat: lampGlowMat, base: 2.6, amp: 0.45, speed: 2.1 });

  // ---------- orbital gates (Blender template or procedural chunky build) ----------
  function gateColliders(x, z, ry, halfSpan, topY = 12) {
    for (const sd of [-1, 1]) {
      const lx = sd * halfSpan, lz = 0;
      const wx = x + lx * Math.cos(ry) + lz * Math.sin(ry);
      const wz = z - lx * Math.sin(ry) + lz * Math.cos(ry);
      circles.push({ x: wx, z: wz, r: 1.0, topY });
      addBlob(wx, wz, 3.2, 0.35);
    }
  }
  const gateWoodMat = cel(new T.MeshStandardMaterial({ color: 0x16264f, roughness: 0.42, metalness: 0.35 }), { rimStrength: 0.28 });
  function proceduralGate() {
    const g = new T.Group();
    const wood = gateWoodMat;
    const goldM = trimMat;
    for (const sd of [-1, 1]) {
      const pil = new T.Mesh(track(new T.CylinderGeometry(0.5, 0.72, 7.4, 8)), wood);
      pil.position.set(sd * 3.6, 3.7, 0); pil.castShadow = true; g.add(pil);
      const band = new T.Mesh(track(new T.CylinderGeometry(0.78, 0.9, 0.9, 8)), goldM);
      band.position.set(sd * 3.6, 0.45, 0); g.add(band);
      const orb = new T.Mesh(track(new T.SphereGeometry(0.34, 10, 8)), lampGlowMat);
      orb.position.set(sd * 3.6, 7.7, 0); g.add(orb);
    }
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      const seg = new T.Mesh(track(new T.BoxGeometry(2.1, 0.62, 0.62)), wood);
      seg.position.set(t * 3.7, 8.3 - Math.abs(t) * 0.5, 0);
      seg.rotation.z = -t * 0.16; seg.castShadow = true; g.add(seg);
    }
    const beam = new T.Mesh(track(new T.BoxGeometry(8.6, 0.34, 0.4)), goldM);
    beam.position.set(0, 7.35, 0); g.add(beam);
    const emblem = new T.Mesh(track(new T.TorusGeometry(1.05, 0.15, 8, 24)), goldM);
    emblem.position.set(0, 5.3, 0); g.add(emblem);
    const core = new T.Mesh(track(new T.SphereGeometry(0.34, 10, 8)), lampGlowMat);
    core.position.set(0, 5.3, 0); g.add(core);
    for (const lx of [-2.5, 2.5]) {
      const lamp = new T.Mesh(track(new T.SphereGeometry(0.4, 10, 8)), lampGlowMat);
      lamp.position.set(lx, 6.1, 0); lamp.scale.y = 1.2; g.add(lamp);
    }
    return g;
  }
  function addGate(x, z, ry, scale = 1.3) {
    let g;
    const useTpl = !!T2.OrbitalGate;
    if (useTpl) { g = T2.OrbitalGate.clone(true); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); celTree(g, { rimStrength: 0.25 }); }
    else g = proceduralGate();
    g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(scale);
    group.add(g);
    const half = (useTpl ? 3.4 : 3.6) * scale;
    gateColliders(x, z, ry, half);
    lightCone(x, 9 * scale, z, 2.4 * scale, 8 * scale, pal.horizon, 0.05);
    return g;
  }
  addGate(21, 0, Math.PI / 2);
  addGate(-21, 0, Math.PI / 2);
  addGate(0, 21, 0);

  // ---------- quarter dividers (OrbitalGate segments opening with progress) ----------
  // Four gate segments stand on the arena diagonals, hinged at one pylon.
  // Each swings outward as the campaign unlock count crosses its threshold;
  // the status orb runs red → green. Mostly-shut segments block their span.
  const quarterGates = [];
  {
    const GATE_THRESHOLDS = [4, 8, 12, 16];
    const GR = 50, HALF = 6.5;
    const postMat = cel(new T.MeshStandardMaterial({ color: 0x2a3040, roughness: 0.6, metalness: 0.4 }));
    for (let i = 0; i < 4; i++) {
      const phi = Math.PI / 4 + i * Math.PI / 2;
      const cx = Math.cos(phi) * GR, cz = Math.sin(phi) * GR;
      const tx = -Math.sin(phi), tz = Math.cos(phi); // tangent along the rim
      const pivot = new T.Group();
      pivot.position.set(cx - tx * HALF, 0, cz - tz * HALF);
      const baseRot = Math.atan2(-tz, tx); // local +X points along the tangent
      pivot.rotation.y = baseRot;
      let g;
      if (T2.OrbitalGate) {
        g = T2.OrbitalGate.clone(true);
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        celTree(g, { rimStrength: 0.25 });
        let box = new T.Box3().setFromObject(g);
        const size0 = new T.Vector3(); box.getSize(size0);
        if (size0.z > size0.x) { g.rotation.y = Math.PI / 2; box = new T.Box3().setFromObject(g); }
        const size = new T.Vector3(); box.getSize(size);
        const s = (HALF * 2) / Math.max(size.x, 0.01);
        g.scale.setScalar(s);
        const ctr = new T.Vector3(); box.getCenter(ctr);
        g.position.set(HALF - ctr.x * s, -box.min.y * s, -ctr.z * s);
      } else {
        g = proceduralGate();
        g.scale.setScalar(1.8);
        g.position.set(HALF, 0, 0);
      }
      pivot.add(g);
      const post = new T.Mesh(track(new T.CylinderGeometry(0.16, 0.22, 3.4, 8)), postMat);
      post.position.set(0.5, 1.7, 0); post.castShadow = true; pivot.add(post);
      const orbMat = track(new T.MeshBasicMaterial({ color: 0xff4030 }));
      const orb = new T.Mesh(track(new T.SphereGeometry(0.42, 12, 10)), orbMat);
      orb.position.set(0.5, 3.7, 0); pivot.add(orb);
      group.add(pivot);
      const target = clamp((gateProgress - GATE_THRESHOLDS[i]) / 2, 0, 1);
      if (target < 0.5) { // mostly shut: block both span ends
        for (const sd of [-1, 1]) {
          const wx = cx + sd * tx * HALF, wz = cz + sd * tz * HALF;
          circles.push({ x: wx, z: wz, r: 1.15, topY: 12 });
          addBlob(wx, wz, 3.4, 0.35);
        }
      }
      quarterGates.push({ pivot, baseRot, target, cur: 0, orbMat });
    }
  }

  // ---------- blossom / crystal trees (instanced trunks + canopies) ----------
  const trunkMat = cel(new T.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.95, flatShading: true }), { rim: false });
  const canopyInstMat = cel(new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.85, flatShading: true,
    emissive: districtIdx % 3 === 2 ? 0x179980 : 0x000000, emissiveIntensity: districtIdx % 3 === 2 ? 0.32 : 0.0
  }), { rimStrength: 0.22 });
  const arenaTrunks = [], arenaCanopies = [];
  const treeTmp = new T.Object3D();
  function queueProceduralTree(tx, tz, ry, scale) {
    const pushPart = (arr, lx, ly, lz, rx, ryL, rz, sx, sy, sz, colHex = 0xffffff) => {
      treeTmp.position.set(lx * scale, ly * scale, lz * scale);
      treeTmp.position.applyAxisAngle(new T.Vector3(0, 1, 0), ry);
      treeTmp.position.x += tx; treeTmp.position.z += tz;
      treeTmp.rotation.set(rx, ry + ryL, rz);
      treeTmp.scale.set(sx * scale, sy * scale, sz * scale);
      treeTmp.updateMatrix();
      arr.push({ mat: treeTmp.matrix.clone(), col: colHex });
    };
    pushPart(arenaTrunks, 0, 1.3, 0, 0, 0, 0.08, 1, 1, 1);
    pushPart(arenaTrunks, 0.5, 2.7, 0.2, 0.4, 0, -0.6, 0.45, 0.62, 0.45);
    pushPart(arenaTrunks, -0.45, 2.6, -0.15, -0.3, 0, 0.65, 0.45, 0.62, 0.45);
    const blobs = [[0, 3.9, 0, 1.8], [1.25, 3.3, 0.6, 1.25], [-1.2, 3.4, -0.5, 1.3], [0.6, 3.1, -1.0, 1.05], [-0.7, 3.2, 0.9, 1.1], [0, 4.6, 0, 1.2]];
    for (const [bx, by, bz, r] of blobs) {
      const colHex = pal.canopy[(rng() * pal.canopy.length) | 0];
      if (districtIdx % 3 === 2) {
        pushPart(arenaCanopies, bx, by + 0.4, bz, randRange(rng, -0.2, 0.2), rng() * 3, randRange(rng, -0.2, 0.2), r * 0.55, r * 1.7, r * 0.55, colHex);
      } else {
        pushPart(arenaCanopies, bx, by, bz, 0, 0, 0, r, r * 0.78, r, colHex);
      }
    }
  }
  // Dress the imported crowns in two tones of folded leaves. Sample the
  // actual Blender surfaces, with a separate seed to preserve encounter layout.
  const foliage=mulberry(seed*163+17);
  const leaves=[];
  const shades=new Map();
  function dressCrown(tree){
    tree.updateMatrixWorld(true);
    tree.traverse(o=>{
      if(!o.isMesh||!/^Blossom (Deep|Soft)$/.test(o.material.name))return;
      const deep=o.material.name.endsWith('Deep');
      if(!shades.has(o.material))shades.set(o.material,cel(new T.MeshStandardMaterial({
        color:deep?0x405653:0x746d67,roughness:.88
      }), { rimStrength: 0.22 }));
      o.material=shades.get(o.material);
      const surface=new MeshSurfaceSampler(o).setRandomGenerator(foliage).build();
      const normal=new T.Vector3(),dummy=new T.Object3D();
      for(let i=0;i<210;i++){
        surface.sample(dummy.position,normal);
        dummy.position.applyMatrix4(o.matrixWorld);
        normal.transformDirection(o.matrixWorld);
        dummy.position.addScaledVector(normal,.05);
        dummy.scale.setScalar(tree.scale.x*(.46+.68*foliage()));
        dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
        dummy.rotateY(foliage()*6.28);dummy.updateMatrix();
        const tint=new T.Color(deep?0x647a70:0x9e9584);
        tint.multiplyScalar((.6+.65*foliage())*(.73+normal.y*.39));
        leaves.push([dummy.matrix.clone(),tint]);
      }
    });
  }
  function addTree(x, z, scale = 1.2) {
    const ry = rng() * Math.PI * 2;
    if (T2.BlossomTree && districtIdx % 3 !== 2) {
      const t = T2.BlossomTree.clone(true);
      t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      t.scale.setScalar(scale * 1.25);
      t.position.set(x, 0, z); t.rotation.y = ry;
      if (districtIdx % 3 === 1) dressCrown(t);
      celTree(t, { rimStrength: 0.2 });
      group.add(t);
    } else {
      queueProceduralTree(x, z, ry, scale);
    }
    circles.push({ x, z, r: 0.55 * scale, topY: 9 });
    addBlob(x, z, 4.6 * scale, 0.3);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.55 + rng() * 0.25;
    const r = randRange(rng, 40, 51);
    addTree(Math.cos(a) * r, Math.sin(a) * r, randRange(rng, 1.0, 1.45));
  }
  addTree(-15.5, -15, 1.1); addTree(15.5, -15, 1.25);
  if (arenaTrunks.length) {
    const trInst = new T.InstancedMesh(track(new T.CylinderGeometry(0.24, 0.44, 2.6, 7)), trunkMat, arenaTrunks.length);
    arenaTrunks.forEach((p, i) => trInst.setMatrixAt(i, p.mat));
    trInst.castShadow = true; trInst.instanceMatrix.needsUpdate = true;
    group.add(trInst);
  }
  if (arenaCanopies.length) {
    const canGeo = districtIdx % 3 === 2 ? track(new T.ConeGeometry(1, 1, 5)) : track(new T.IcosahedronGeometry(1, 1));
    const canInst = new T.InstancedMesh(canGeo, canopyInstMat, arenaCanopies.length);
    const ct = new T.Color();
    arenaCanopies.forEach((p, i) => {
      canInst.setMatrixAt(i, p.mat);
      canInst.setColorAt(i, ct.setHex(p.col));
    });
    canInst.castShadow = true; canInst.instanceMatrix.needsUpdate = true;
    if (canInst.instanceColor) canInst.instanceColor.needsUpdate = true;
    group.add(canInst);
  }
  if(leaves.length){
    const geo=track(new T.BufferGeometry()),verts=[];
    for(let i=0;i<4;i++){
      const a=i*1.57,x=Math.cos(a),z=Math.sin(a);
      const h=[.14,.08,-.06,.24][i];
      verts.push(0,0,0,.16*x-.094*z,.07,.16*z+.094*x,.34*x,h,.34*z,
                 0,0,0,.34*x,h,.34*z,.16*x+.094*z,.07,.16*z-.094*x);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.computeVertexNormals();
    const petals=track(new T.InstancedMesh(geo,cel(new T.MeshStandardMaterial({
      roughness:.89,side:T.DoubleSide
    }), { rim: false, halftone: false }),leaves.length));
    leaves.forEach(([matrix,tint],i)=>{petals.setMatrixAt(i,matrix);petals.setColorAt(i,tint);});
    group.add(petals);
    leaves.length=0;
  }

  // ---------- distinct district architectural kits (Sunstone 0, Nocturne 1, Lumen Sky 2) ----------
  const kd = new T.Object3D();
  if (districtIdx % 3 === 2) {
    // LUMEN SKY: elevated sky-bridge walkways, floating crane gantries, glass observatory arches, hovering relay beacons
    const crysMat = cel(new T.MeshStandardMaterial({ color: 0x1de9b6, emissive: 0x17c39a, emissiveIntensity: 1.05, roughness: 0.25, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 }), { rimColor: 0xa0fff0, rimStrength: 0.45 });
    const crystalSpecs = [];
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2, r = randRange(rng, 37, 54);
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = randRange(rng, 1.6, 4.2);
      crystalSpecs.push({ x, y: h / 2, z, rx: randRange(rng, -0.25, 0.25), ry: rng() * 3, rz: randRange(rng, -0.25, 0.25), rad: randRange(rng, 0.3, 0.6), h });
      circles.push({ x, z, r: 0.7, topY: h });
      addBlob(x, z, 1.8, 0.3);
    }
    const crysInst = new T.InstancedMesh(track(new T.ConeGeometry(1, 1, 5)), crysMat, crystalSpecs.length);
    crystalSpecs.forEach((c, i) => {
      kd.position.set(c.x, c.y, c.z); kd.rotation.set(c.rx, c.ry, c.rz); kd.scale.set(c.rad, c.h, c.rad); kd.updateMatrix();
      crysInst.setMatrixAt(i, kd.matrix);
    });
    crysInst.castShadow = true; crysInst.instanceMatrix.needsUpdate = true; group.add(crysInst);
    pulsers.push({ mat: crysMat, base: 1.05, amp: 0.32, speed: 1.7 });

    // Elevated sky-bridge walkways (3 suspended spans with playable deck platforms)
    const bridgeDeckMat = cel(new T.MeshStandardMaterial({ color: 0x26484d, roughness: 0.45, metalness: 0.5 }), { rimColor: 0x7dffd8, rimStrength: 0.34 });
    const bridgeTrimMat = cel(new T.MeshStandardMaterial({ color: 0x10282c, emissive: 0x2fe0c0, emissiveIntensity: 1.6 }), { rim: false, halftone: false });
    const bridgeSpecs = [
      { x: 0, y: 4.8, z: -26, w: 22, d: 3.4, ry: 0 },
      { x: -31, y: 3.6, z: 0, w: 3.4, d: 22, ry: 0 },
      { x: 31, y: 3.6, z: 0, w: 3.4, d: 22, ry: 0 },
    ];
    const bDecks = new T.InstancedMesh(track(new RoundedBoxGeometry(1, 0.45, 1, 1, 0.05)), bridgeDeckMat, bridgeSpecs.length);
    const bRails = new T.InstancedMesh(track(new T.BoxGeometry(1, 0.16, 0.14)), bridgeTrimMat, bridgeSpecs.length * 2);
    const bStruts = new T.InstancedMesh(track(new T.CylinderGeometry(0.24, 0.36, 1, 6)), bridgeDeckMat, bridgeSpecs.length * 2);
    bridgeSpecs.forEach((b, i) => {
      kd.position.set(b.x, b.y, b.z); kd.rotation.set(0, b.ry, 0); kd.scale.set(b.w, 1, b.d); kd.updateMatrix();
      bDecks.setMatrixAt(i, kd.matrix);
      platforms.push({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, top: b.y + 0.225 });
      const horiz = b.w > b.d;
      for (let s = 0; s < 2; s++) {
        const sd = s ? 1 : -1;
        kd.position.set(b.x + (horiz ? 0 : sd * (b.w * 0.46)), b.y + 0.42, b.z + (horiz ? sd * (b.d * 0.46) : 0));
        kd.rotation.set(0, horiz ? 0 : Math.PI / 2, 0);
        kd.scale.set(horiz ? b.w : b.d, 1, 1);
        kd.updateMatrix();
        bRails.setMatrixAt(i * 2 + s, kd.matrix);
        const px = b.x + (horiz ? sd * (b.w * 0.44) : 0);
        const pz = b.z + (horiz ? 0 : sd * (b.d * 0.44));
        kd.position.set(px, b.y / 2, pz); kd.rotation.set(0, 0, 0); kd.scale.set(1, b.y, 1); kd.updateMatrix();
        bStruts.setMatrixAt(i * 2 + s, kd.matrix);
        circles.push({ x: px, z: pz, r: 0.55, topY: b.y });
      }
    });
    bDecks.castShadow = bDecks.receiveShadow = true;
    bDecks.instanceMatrix.needsUpdate = bRails.instanceMatrix.needsUpdate = bStruts.instanceMatrix.needsUpdate = true;
    group.add(bDecks, bRails, bStruts);

    // Floating crane gantries (3 cantilevered booms hovering at the rim)
    const craneBooms = new T.InstancedMesh(track(new T.BoxGeometry(16, 0.9, 1.3)), bridgeDeckMat, 3);
    const craneMasts = new T.InstancedMesh(track(new T.CylinderGeometry(0.45, 0.75, 16, 6)), bridgeDeckMat, 3);
    const craneBeacons = new T.InstancedMesh(track(new T.OctahedronGeometry(0.95)), bridgeTrimMat, 3);
    for (let i = 0; i < 3; i++) {
      const a = 0.65 + i * 2.1, r = 53;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, ry = -a + Math.PI / 2;
      kd.position.set(cx, 12, cz); kd.rotation.set(0, ry, 0); kd.scale.set(1, 1, 1); kd.updateMatrix();
      craneMasts.setMatrixAt(i, kd.matrix);
      kd.position.set(cx - Math.cos(a) * 5.5, 19.5, cz - Math.sin(a) * 5.5); kd.rotation.set(0, -a, 0.08); kd.updateMatrix();
      craneBooms.setMatrixAt(i, kd.matrix);
      kd.position.set(cx - Math.cos(a) * 11.5, 15.2, cz - Math.sin(a) * 11.5); kd.rotation.set(0, a, 0); kd.updateMatrix();
      craneBeacons.setMatrixAt(i, kd.matrix);
    }
    craneMasts.instanceMatrix.needsUpdate = craneBooms.instanceMatrix.needsUpdate = craneBeacons.instanceMatrix.needsUpdate = true;
    group.add(craneMasts, craneBooms, craneBeacons);

    // Glass observatory arches (4 translucent cyan-teal arches framing the sky vista)
    const glassArchMat = track(new T.MeshPhysicalMaterial({ color: 0x7df9e8, emissive: 0x179980, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.42, side: T.DoubleSide }));
    const obsArches = new T.InstancedMesh(track(new T.TorusGeometry(11, 0.42, 6, 28, Math.PI)), glassArchMat, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      kd.position.set(Math.cos(a) * 38, 1.2, Math.sin(a) * 38);
      kd.rotation.set(0, -a + Math.PI / 2, 0);
      kd.scale.set(1, 1.25, 1);
      kd.updateMatrix();
      obsArches.setMatrixAt(i, kd.matrix);
    }
    obsArches.instanceMatrix.needsUpdate = true;
    group.add(obsArches);

    // Hovering relay beacons (6 crystal cores + spinning halo rings in animRings)
    const beaconCoreGeo = track(new T.OctahedronGeometry(0.62));
    const beaconRingGeo = track(new T.TorusGeometry(1.1, 0.08, 6, 20));
    const beaconCores = new T.InstancedMesh(beaconCoreGeo, bridgeTrimMat, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25, r = 34;
      const bx = Math.cos(a) * r, bz = Math.sin(a) * r, by = 6.2 + (i % 2) * 1.6;
      kd.position.set(bx, by, bz); kd.rotation.set(0, a, 0); kd.scale.set(1, 1.4, 1); kd.updateMatrix();
      beaconCores.setMatrixAt(i, kd.matrix);
      const hr = new T.Mesh(beaconRingGeo, bridgeTrimMat);
      hr.position.set(bx, by, bz); hr.rotation.set(0.6, a, 0.3);
      group.add(hr);
      rotators.push({ obj: hr, axis: 'y', speed: 0.9 + (i % 3) * 0.35 });
      animRings.push(hr);
    }
    beaconCores.instanceMatrix.needsUpdate = true;
    group.add(beaconCores);

    { // floating crystal islets (batched into 2 instanced draw calls)
      const isoInst = new T.InstancedMesh(track(new T.OctahedronGeometry(1)), crysMat, 16);
      const fallMat = track(new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.16, alphaMap: coneAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      const fallInst = new T.InstancedMesh(track(new T.PlaneGeometry(1, 16)), fallMat, 16);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + rng() * 0.3, r = randRange(rng, 62, 95);
        const sc = randRange(rng, 1.6, 4.2);
        const mx = Math.cos(a) * r, my = randRange(rng, 13, 27), mz = Math.sin(a) * r;
        kd.position.set(mx, my, mz); kd.rotation.set(rng() * 0.4, rng() * 3, rng() * 0.4); kd.scale.set(sc * 0.8, sc * 1.7, sc * 0.8); kd.updateMatrix();
        isoInst.setMatrixAt(i, kd.matrix);
        kd.position.set(mx, my - 9.5, mz); kd.rotation.set(0, -a + Math.PI / 2, 0); kd.scale.set(sc * 1.1, 1, 1); kd.updateMatrix();
        fallInst.setMatrixAt(i, kd.matrix);
      }
      isoInst.instanceMatrix.needsUpdate = fallInst.instanceMatrix.needsUpdate = true;
      group.add(isoInst, fallInst);
    }
    { // the ringed giant hanging over Lumen's north-east horizon
      const ptexC = makeCanvas(256, 128, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const v = y / h, band = 0.5 + 0.5 * Math.sin(v * 26 + Math.sin((x / w) * 12.6) * 1.5);
          const i = (y * w + x) * 4;
          img.data[i] = 24 + band * 42; img.data[i + 1] = 128 + band * 72; img.data[i + 2] = 118 + band * 62; img.data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      });
      const ptex = track(new T.CanvasTexture(ptexC)); ptex.colorSpace = T.SRGBColorSpace;
      const pg = new T.Group(); pg.position.set(150, 62, -255);
      const giant = new T.Mesh(track(new T.SphereGeometry(88, 32, 22)), track(new T.MeshBasicMaterial({ map: ptex, fog: false })));
      pg.add(giant);
      rotators.push({ obj: giant, axis: 'y', speed: 0.005 });
      for (const [rr, tube, op] of [[118, 2.6, 0.5], [141, 1.4, 0.35]]) {
        const ring = new T.Mesh(track(new T.TorusGeometry(rr, tube, 8, 72)), track(new T.MeshBasicMaterial({ color: 0xbfe8d8, transparent: true, opacity: op, fog: false })));
        ring.rotation.set(1.25, 0, 0.4);
        pg.add(ring);
      }
      group.add(pg);
    }
  } else if (districtIdx % 3 === 1) {
    // NOCTURNE: vertical tiered archive spires, sunken neon cistern pools, rotating holographic data rings
    const spireLower = new T.InstancedMesh(track(new T.BoxGeometry(1, 1, 1)), wallMat, 8);
    const spireMid = new T.InstancedMesh(track(new T.BoxGeometry(1, 1, 1)), wallMat, 8);
    const spireTip = new T.InstancedMesh(track(new T.ConeGeometry(0.45, 2.4, 4)), trimMat, 8);
    const holoMat = track(new T.MeshBasicMaterial({ color: 0x8da9af, transparent: true, opacity: 0.40, side: T.DoubleSide }));
    const holoGeo = track(new T.TorusGeometry(1.7, 0.08, 6, 28));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.85;
      const x = Math.cos(a) * 45, z = Math.sin(a) * 45;
      const w = randRange(rng, 2.4, 3.3), h = randRange(rng, 5.2, 8.2);
      kd.position.set(x, h * 0.32, z); kd.rotation.set(0, -a, 0); kd.scale.set(w, h * 0.64, w); kd.updateMatrix();
      spireLower.setMatrixAt(i, kd.matrix);
      kd.position.set(x, h * 0.78, z); kd.rotation.set(0, -a + Math.PI / 4, 0); kd.scale.set(w * 0.68, h * 0.44, w * 0.68); kd.updateMatrix();
      spireMid.setMatrixAt(i, kd.matrix);
      kd.position.set(x, h * 1.0 + 1.2, z); kd.rotation.set(0, -a, 0); kd.scale.set(w * 0.5, 1, w * 0.5); kd.updateMatrix();
      spireTip.setMatrixAt(i, kd.matrix);
      boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - w / 2, maxZ: z + w / 2, top: h, h });
      addBlob(x, z, w * 1.4, 0.3);
      if (i % 2 === 0) {
        for (let r = 0; r < 2; r++) {
          const hr = new T.Mesh(holoGeo, holoMat);
          hr.position.set(x, h + 1.8, z);
          hr.rotation.set(r ? 1.1 : -0.7, a, r ? 0.5 : -0.4);
          hr.scale.setScalar(1 + r * 0.32);
          group.add(hr);
          rotators.push({ obj: hr, axis: r ? 'y' : 'z', speed: r ? 0.75 : -0.55 });
          animRings.push(hr);
        }
      }
    }
    spireLower.castShadow = spireLower.receiveShadow = spireMid.castShadow = true;
    spireLower.instanceMatrix.needsUpdate = spireMid.instanceMatrix.needsUpdate = spireTip.instanceMatrix.needsUpdate = true;
    group.add(spireLower, spireMid, spireTip);

    // Sunken neon cistern pools (4 recessed basins with stepped curbs & glowing pools)
    const cisternSpots = [[-16, -16], [16, 16], [-18, 16], [18, -16]];
    const curbMat = cel(new T.MeshStandardMaterial({ color: 0x46575a, roughness: 0.7, metalness: 0.3 }), { rimColor: 0x77989c, rimStrength: 0.13 });
    const poolMat = track(new T.MeshBasicMaterial({ color: 0x609daf, transparent: true, opacity: 0.56 }));
    const curbInst = new T.InstancedMesh(track(new T.TorusGeometry(2.6, 0.28, 6, 8)), curbMat, cisternSpots.length);
    const poolInst = new T.InstancedMesh(track(new T.CircleGeometry(2.4, 16)), poolMat, cisternSpots.length);
    cisternSpots.forEach(([cx, cz], i) => {
      kd.position.set(cx, 0.14, cz); kd.rotation.set(Math.PI / 2, 0, Math.PI / 8); kd.scale.set(1, 1, 1); kd.updateMatrix();
      curbInst.setMatrixAt(i, kd.matrix);
      kd.position.set(cx, 0.05, cz); kd.rotation.set(-Math.PI / 2, 0, 0); kd.updateMatrix();
      poolInst.setMatrixAt(i, kd.matrix);
    });
    curbInst.instanceMatrix.needsUpdate = poolInst.instanceMatrix.needsUpdate = true;
    group.add(curbInst, poolInst);

    { // ruined aqueduct on the north ridge (batched) + crashed hauler
      const ruinMat = cel(new T.MeshStandardMaterial({ color: 0x4a4f58, roughness: 1, flatShading: true }), { rimStrength: 0.18 });
      const pierH = [15, 11, 17, 7, 13, 9];
      const piersInst = new T.InstancedMesh(track(new T.BoxGeometry(4.2, 1, 3.2)), ruinMat, 6);
      for (let i = 0; i < 6; i++) {
        const x = -55 + i * 15 + (rng() - 0.5) * 4;
        kd.position.set(x, pierH[i] / 2 - 2.5, -74);
        kd.rotation.set((rng() - 0.5) * 0.1, 0, (rng() - 0.5) * 0.14);
        kd.scale.set(1, pierH[i], 1); kd.updateMatrix();
        piersInst.setMatrixAt(i, kd.matrix);
      }
      piersInst.instanceMatrix.needsUpdate = true; group.add(piersInst);
      const fallen = new T.Mesh(track(new T.BoxGeometry(16, 1.6, 3)), ruinMat);
      fallen.position.set(-30, 1.2, -66); fallen.rotation.set(0.1, 0.5, 0.22); group.add(fallen);
      const wreckShip = buildHauler(0x7a6a58);
      wreckShip.position.set(39, 0.35, 15);
      wreckShip.rotation.set(0.12, -0.7, 0.38); // nose-down, broken back
      wreckShip.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      celTree(wreckShip, { rimStrength: 0.22 });
      group.add(wreckShip);
      circles.push({ x: 39, z: 15, r: 4.6, topY: 3.2 });
      addBlob(39, 15, 11, 0.35);
      const puddle = new T.Mesh(track(new T.CircleGeometry(5.2, 24)), track(new T.MeshStandardMaterial({ color: 0x0a1626, metalness: 1, roughness: 0.08, envMapIntensity: 1.6 })));
      puddle.rotation.x = -Math.PI / 2; puddle.position.set(41.5, 0.06, 17.5); puddle.scale.set(1.3, 0.8, 1); group.add(puddle);
      const rubble = new T.InstancedMesh(track(new T.IcosahedronGeometry(0.55, 0)), ruinMat, 26);
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2, r = 3 + rng() * 6.5;
        kd.position.set(39 + Math.cos(a) * r, 0.3, 15 + Math.sin(a) * r);
        kd.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        kd.scale.setScalar(0.5 + rng() * 1.5);
        kd.updateMatrix(); rubble.setMatrixAt(i, kd.matrix);
      }
      rubble.instanceMatrix.needsUpdate = true; group.add(rubble);
      const flickerM = cel(new T.MeshStandardMaterial({ color: 0x201004, emissive: 0xff9a3c, emissiveIntensity: 0.9 }), { rim: false, halftone: false });
      const fl = new T.Mesh(track(new T.SphereGeometry(0.3, 8, 6)), flickerM);
      fl.position.set(36.5, 2.4, 13); group.add(fl);
      pulsers.push({ mat: flickerM, base: 0.9, amp: 0.6, speed: 7 });
    }
  } else if (districtIdx % 3 === 0) {
    // SUNSTONE: canyon monoliths, sandstone viaduct arches, elevated launch gantry
    const pilMat = cel(new T.MeshStandardMaterial({ color: 0xb07a48, roughness: 0.85, flatShading: true }), { rimColor: 0xffc980, rimStrength: 0.28 });
    const monoInst = new T.InstancedMesh(track(new T.CylinderGeometry(0.55, 1.35, 1, 5)), pilMat, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 44, z = Math.sin(a) * 44, h = randRange(rng, 5.5, 9.0);
      kd.position.set(x, h / 2, z); kd.rotation.set((rng() - 0.5) * 0.08, a, (rng() - 0.5) * 0.08); kd.scale.set(1, h, 1); kd.updateMatrix();
      monoInst.setMatrixAt(i, kd.matrix);
      circles.push({ x, z, r: 1.25, topY: 9 });
      addBlob(x, z, 2.8, 0.32);
    }
    monoInst.castShadow = true; monoInst.instanceMatrix.needsUpdate = true; group.add(monoInst);
    // Sunstone elevated launch gantry: twin pylons + crossbeam + truss struts over the gate road
    block(-8.5, -44, 1.8, 1.8, 11, coverMat, null); block(8.5, -44, 1.8, 1.8, 11, coverMat, null);
    const beam = new T.Mesh(track(new T.BoxGeometry(18.8, 1.3, 1.6)), platMat);
    beam.position.set(0, 11.6, -44); beam.castShadow = true; group.add(beam);
    const gantryArch = new T.Mesh(track(new T.TorusGeometry(8.5, 0.38, 6, 20, Math.PI)), trimMat);
    gantryArch.position.set(0, 12.2, -44); group.add(gantryArch);
    const gantryLampM = cel(new T.MeshStandardMaterial({ color: 0x221102, emissive: 0xffb13c, emissiveIntensity: 2.2 }), { rim: false, halftone: false });
    for (const sd of [-1, 1]) { const orb = new T.Mesh(track(new T.SphereGeometry(0.4, 10, 8)), gantryLampM); orb.position.set(sd * 8.5, 12.5, -44); group.add(orb); }
    { // sandstone viaduct arches: two-tier arched bridge along the northern horizon (batched)
      const aqMat = cel(new T.MeshStandardMaterial({ color: 0xa88a68, roughness: 0.95, metalness: 0.02, flatShading: true }), { rimColor: 0xffc980, rimStrength: 0.22 });
      const aqPiers = new T.InstancedMesh(track(new T.BoxGeometry(4.5, 23, 3.4)), aqMat, 9);
      const aqUpper = new T.InstancedMesh(track(new T.BoxGeometry(3.2, 9, 2.6)), aqMat, 9);
      const aqArches = new T.InstancedMesh(track(new T.TorusGeometry(6.2, 1.1, 6, 14, Math.PI)), aqMat, 8);
      for (let i = 0; i < 9; i++) {
        const x = -64 + i * 16;
        kd.position.set(x, 6, -82); kd.rotation.set(0, 0, 0); kd.scale.set(1, 1, 1); kd.updateMatrix(); aqPiers.setMatrixAt(i, kd.matrix);
        kd.position.set(x + 8, 21, -82); kd.updateMatrix(); aqUpper.setMatrixAt(i, kd.matrix);
        if (i < 8) { kd.position.set(x + 8, 11.2, -82); kd.updateMatrix(); aqArches.setMatrixAt(i, kd.matrix); }
      }
      aqPiers.instanceMatrix.needsUpdate = aqUpper.instanceMatrix.needsUpdate = aqArches.instanceMatrix.needsUpdate = true;
      group.add(aqPiers, aqUpper, aqArches);
      const chan = new T.Mesh(track(new T.BoxGeometry(142, 1.8, 3.6)), aqMat);
      chan.position.set(0, 17.5, -82); group.add(chan);
      const chan2 = new T.Mesh(track(new T.BoxGeometry(126, 1.5, 3.0)), aqMat);
      chan2.position.set(0, 26.2, -82); group.add(chan2);
      const water = new T.Mesh(track(new T.BoxGeometry(142, 0.35, 3.0)), track(new T.MeshStandardMaterial({ color: 0x2e6a7a, metalness: 0.85, roughness: 0.15, envMapIntensity: 1.2 })));
      water.position.set(0, 18.5, -82); group.add(water);
      // hauler convoy circling the canyon on approach lanes
      for (let i = 0; i < 3; i++) {
        const pivot = new T.Group();
        const hau = buildHauler(i === 1 ? 0xc2612f : 0x8a94a4);
        const dir = i === 1 ? -1 : 1;
        hau.position.set(74 + i * 17, 20 + i * 3.5, 0);
        hau.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; // nose along travel
        hau.traverse((o) => { if (o.isMesh) o.castShadow = false; });
        celTree(hau, { halftone: false, rimStrength: 0.22 });
        pivot.add(hau); group.add(pivot);
        rotators.push({ obj: pivot, axis: 'y', speed: dir * (0.016 + i * 0.003) });
      }
    }
  }

  // Flush batched cover blocks & terraces (now includes district gantry blocks)
  function flushBlockInst(specs, geo, mat, useY = false) {
    if (!specs.length) return;
    const inst = new T.InstancedMesh(track(geo), mat, specs.length);
    specs.forEach((sp, i) => {
      kd.position.set(sp.x, useY ? sp.y : sp.h / 2, sp.z);
      kd.rotation.set(0, sp.ry || 0, 0);
      kd.scale.set(sp.w, sp.h, sp.d);
      kd.updateMatrix();
      inst.setMatrixAt(i, kd.matrix);
    });
    inst.castShadow = inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }
  flushBlockInst(coverSpecs, new RoundedBoxGeometry(1, 1, 1, 2, 0.06), coverMat);
  flushBlockInst(platSpecs, new RoundedBoxGeometry(1, 1, 1, 2, 0.06), platMat);
  flushBlockInst(trimSpecs, new T.BoxGeometry(1, 1, 1), trimMat, true);

  // ---------- north gate landmark (v1 Guardian GLB) + rotating halo ----------
  {
    let gate;
    if (T2.Guardian) { gate = T2.Guardian.clone(true); gate.scale.setScalar(4.2); gate.rotation.x = Math.PI / 2; celTree(gate, { rimStrength: 0.25 }); }
    else gate = new T.Mesh(track(new T.TorusGeometry(9, 1.1, 8, 24)), cel(new T.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.5, metalness: 0.5 })));
    gate.position.set(0, 9.5, -46);
    gate.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    group.add(gate);
    const halo = new T.Mesh(track(new T.TorusGeometry(7.2, 0.18, 8, 40)), track(new T.MeshBasicMaterial({ color: pal.horizon, transparent: true, opacity: 0.85 })));
    halo.position.copy(gate.position); group.add(halo);
    rotators.push({ obj: halo, axis: 'z', speed: 0.35 }, { obj: gate, axis: 'z', speed: 0.05 });
    animRings.push(halo);
    circles.push({ x: 0, z: -46, r: 3.2, topY: 20 });
    lightCone(0, 12, -46, 3.2, 11, pal.horizon, 0.06);
    for (const sd of [-1, 1]) {
      const py = new T.Mesh(track(new T.CylinderGeometry(0.55, 0.9, 7, 8)), trimMat);
      py.position.set(sd * 7.5, 3.5, -46); py.castShadow = true; group.add(py);
      const orb = new T.Mesh(track(new T.SphereGeometry(0.42, 10, 8)), lampGlowMat);
      orb.position.set(sd * 7.5, 7.4, -46); group.add(orb);
      circles.push({ x: sd * 7.5, z: -46, r: 1.1, topY: 8 });
      addBlob(sd * 7.5, -46, 2.6, 0.35);
    }
    { // cracked gate-cube: the Hollow Gate's black core, gold-veined, over the halo
      const crackCanvas = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#101014'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 2.4; ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 6;
        const cr = mulberry(4242);
        for (let c = 0; c < 16; c++) {
          let x = cr() * w, y = cr() * h;
          ctx.beginPath(); ctx.moveTo(x, y);
          for (let s2 = 0; s2 < 9; s2++) { x += (cr() - 0.5) * 52; y += (cr() - 0.5) * 52; ctx.lineTo(x, y); }
          ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.stroke();
      });
      const crackTex = track(new T.CanvasTexture(crackCanvas)); crackTex.colorSpace = T.SRGBColorSpace;
      const cube = new T.Mesh(track(new T.BoxGeometry(3, 3, 3)),
        track(new T.MeshStandardMaterial({ color: 0x14151a, roughness: 0.55, metalness: 0.35, flatShading: true, emissive: 0xffb84d, emissiveMap: crackTex, emissiveIntensity: 1.5 })));
      cube.position.set(0, 20.5, -46);
      group.add(cube);
      rotators.push({ obj: cube, axis: 'y', speed: 0.22 }, { obj: cube, axis: 'x', speed: 0.07 });
      const cubeLight = new T.PointLight(0xffb84d, 26, 30, 2);
      cubeLight.position.copy(cube.position);
      group.add(cubeLight);
    }
  }

  // ---------- parked stylish ships ----------
  {
    // Full parked pool (incl. frontier Skiff + Atlas freighter). Pick three
    // per mission from the seeded rng so every template renders across the
    // campaign instead of the same trio every time.
    const shipKeys = ['VXShip', 'Finch', 'Meridian', 'Pathfinder', 'RiftShip', 'Skiff', 'Atlas'].filter((k) => T2[k]);
    for (let i = shipKeys.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0;[shipKeys[i], shipKeys[j]] = [shipKeys[j], shipKeys[i]]; }
    shipKeys.slice(0, 3).forEach((k, i) => {
      const sh = T2[k].clone(true);
      const a = [2.4,3.55,.59][i];
      sh.position.set(Math.cos(a) * 17, k === 'VXShip' || k === 'RiftShip' ? 0.1 : 0.7, 16 + Math.sin(a) * 10);
      sh.scale.setScalar(k === 'VXShip' || k === 'RiftShip' ? 1.35 : 1.5);
      sh.rotation.y = -a + 1.2; sh.rotation.z = 0.06;
      sh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      celTree(sh, { rimStrength: 0.28 });
      group.add(sh);
      circles.push({ x: sh.position.x, z: sh.position.z, r: 4.2, topY: 3 });
      addBlob(sh.position.x, sh.position.z, 9, 0.3);
    });
    if (!shipKeys.length) for (let i = 0; i < 2; i++) {
      const sh = buildFighter(i ? 0x2fe0c0 : 0xff9a3c, true);
      const a = [2.4,3.55,.59][i];
      sh.position.set(Math.cos(a) * 17, 0, 16 + Math.sin(a) * 10);
      sh.rotation.y = -a + 1.2;
      sh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      celTree(sh, { rimStrength: 0.3 });
      group.add(sh);
      circles.push({ x: sh.position.x, z: sh.position.z, r: 4.2, topY: 3 });
      addBlob(sh.position.x, sh.position.z, 9, 0.3);
    }
  }

  // ---------- ambient sky traffic (in-arena lanes) ----------
  // Small craft loop the arena on banked circular lanes above the fight,
  // denser in the busier districts. Orientation mirrors the title flybys:
  // lookAt along the lane, then -90° yaw (glTF nose +X) plus turn banking.
  const traffic = [];
  const _trafficNext = new T.Vector3();
  {
    const laneCounts = [4, 6, 8]; // Sunstone / Nocturne / Lumen
    const keys = ['Finch', 'Skiff', 'Shuttle', 'Wisp', 'Meridian', 'Pathfinder'].filter((k) => T2[k]);
    for (let i = 0; i < laneCounts[districtIdx % 3]; i++) {
      let craft, topY = 1.6, midX = 0, midZ = 0, craftScale = 1.1;
      if (keys.length) {
        craft = T2[keys[(rng() * keys.length) | 0]].clone(true);
        const box = new T.Box3().setFromObject(craft);
        const size = new T.Vector3(); box.getSize(size);
        const ctr = new T.Vector3(); box.getCenter(ctr);
        craftScale = 7 / Math.max(size.x, size.z, 0.01);
        craft.scale.setScalar(craftScale);
        topY = box.max.y + 0.3; midX = ctr.x; midZ = ctr.z;
        craft.traverse((o) => { if (o.isMesh) o.castShadow = false; });
        celTree(craft, { rimStrength: 0.28 });
      } else {
        craft = buildFighter(rng() < 0.5 ? 0xff9a3c : 0x2fe0c0, false);
        craft.scale.setScalar(craftScale);
      }
      const strobe = new T.Mesh(track(new T.SphereGeometry(0.3 / craftScale, 8, 6)), track(new T.MeshBasicMaterial({ color: 0xfff2cc })));
      strobe.position.set(midX, topY, midZ);
      craft.add(strobe);
      group.add(craft);
      const radius = 34 + rng() * 44;
      const dir = rng() < 0.7 ? 1 : -1;
      traffic.push({
        mesh: craft, strobe, radius,
        height: 13 + rng() * 13,
        angle: rng() * Math.PI * 2,
        speed: ((5.5 + rng() * 5) / radius) * dir,
        dir, phase: rng() * Math.PI * 2,
      });
    }
  }

  // ---------- boost pads ----------
  {
    const chevTex = track(canvasTex(128, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        const y = 22 + i * 36;
        ctx.beginPath();
        ctx.moveTo(18, y + 26); ctx.lineTo(64, y); ctx.lineTo(110, y + 26); ctx.lineTo(110, y + 40); ctx.lineTo(64, y + 14); ctx.lineTo(18, y + 40);
        ctx.closePath(); ctx.fill();
      }
    }));
    const padBaseMat = cel(new T.MeshStandardMaterial({ color: 0x1c2436, roughness: 0.4, metalness: 0.6 }), { rimStrength: 0.25 });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = Math.cos(a) * 27.5, z = Math.sin(a) * 27.5;
      const dx = -Math.sin(a), dz = Math.cos(a); // tangent (counter-clockwise)
      const g = new T.Group();
      const base = new T.Mesh(track(new T.BoxGeometry(3.4, 0.16, 2.4)), padBaseMat);
      base.position.y = 0.08; base.receiveShadow = true; g.add(base);
      const chevMat = track(new T.MeshBasicMaterial({ map: chevTex, color: 0xffa030, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
      const top = new T.Mesh(track(new T.PlaneGeometry(3.1, 2.1)), chevMat);
      top.rotation.x = -Math.PI / 2; top.position.y = 0.18; top.renderOrder = 2; g.add(top);
      for (const sd of [-1, 1]) {
        const strip = new T.Mesh(track(new T.BoxGeometry(3.4, 0.1, 0.16)), track(new T.MeshStandardMaterial({ color: 0x201203, emissive: 0xff8c2e, emissiveIntensity: 2.2 })));
        strip.position.set(0, 0.1, sd * 1.12); g.add(strip);
      }
      g.position.set(x, 0.02, z);
      g.rotation.y = Math.atan2(dx, dz) + Math.PI;
      group.add(g);
      boostPads.push({ x, z, dirX: dx, dirZ: dz, cd: 0, mat: chevMat, group: g });
    }
  }

  // ---------- arena micro-gravity pads (opts.gravPads -> world.gravPads) ----------
  const gravPadBaseMat = cel(new T.MeshStandardMaterial({ color: 0x162438, roughness: 0.42, metalness: 0.55 }), { rimColor: 0x63e6ff, rimStrength: 0.4 });
  const gravPadRoot = new T.Group();
  group.add(gravPadRoot);
  function setGravPads(list) {
    while (gravPadRoot.children.length) gravPadRoot.remove(gravPadRoot.children[0]);
    gravPads.length = 0;
    const specs = Array.isArray(list) ? list : [];
    for (const item of specs) {
      const x = Array.isArray(item) ? item[0] : (item?.x ?? 0);
      const z = Array.isArray(item) ? item[1] : (item?.z ?? 0);
      const dirX = Array.isArray(item) ? (item[2] ?? 0) : (item?.dirX ?? 0);
      const dirZ = Array.isArray(item) ? (item[3] ?? 0) : (item?.dirZ ?? 0);
      const power = Array.isArray(item) ? (item[4] ?? 1) : (item?.power ?? 1);
      const g = new T.Group();
      const gy = groundHeight(x, z, 999);
      const base = new T.Mesh(track(new T.CylinderGeometry(1.9, 2.25, 0.24, 8)), gravPadBaseMat);
      base.position.y = 0.12; base.receiveShadow = true; base.userData.isPadBase = true;
      addInkOutline(base, 0.022, 0x0b0d14);
      g.add(base);
      const ringOuterMat = track(new T.MeshBasicMaterial({ color: 0x35e0ff }));
      const ringOuter = new T.Mesh(track(new T.TorusGeometry(1.85, 0.09, 6, 24)), ringOuterMat);
      ringOuter.rotation.x = Math.PI / 2; ringOuter.position.y = 0.28; g.add(ringOuter);
      const ringInnerMat = track(new T.MeshBasicMaterial({ color: 0xffd27a }));
      const ringInner = new T.Mesh(track(new T.TorusGeometry(1.15, 0.07, 6, 20)), ringInnerMat);
      ringInner.rotation.x = Math.PI / 2; ringInner.position.y = 0.6; g.add(ringInner);
      const plume = new T.Mesh(track(new T.CylinderGeometry(0.85, 1.35, 2.4, 8, 1, true)),
        track(new T.MeshBasicMaterial({ color: 0x63e6ff, transparent: true, opacity: 0.22, alphaMap: coneAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })));
      plume.position.y = 1.35; plume.renderOrder = 3; g.add(plume);
      g.position.set(x, gy, z);
      gravPadRoot.add(g);
      gravPads.push({ x, y: gy, z, dirX, dirZ, power, radius: 2.35, cd: 0, group: g, ringOuter, ringInner, ringOuterMat, ringInnerMat });
    }
  }
  setGravPads(opts.gravPads !== undefined ? opts.gravPads : [[-15, 16, 0.35, -0.94, 1], [15, -18, -0.35, 0.94, 1]]);

  // Each chest owns its collider so the upper chest can fall independently.
  const hazTex = track(regionTex(trimBase, 0, 0, 3, 1));
  const crateSpots = [[-12, -20], [14, -14], [20, 18], [-20, 12], [4, 26], [-6, -30], [28, -6], [-28, -2], [10, 38], [-38, 8]];
  if (T2.Lockbox) for (const [x, z] of crateSpots) {
    const n = rng() > 0.45 ? 2 : 1;
    let support=null;
    for(let i=0;i<n;i++){
      const m=T2.Lockbox.clone();
      m.position.set(x+i*.17,.58+i*1.15,z+i*.11);
      m.rotation.y=rng()*.5;
      m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
      celTree(m, { rimStrength: 0.25 });
      addInkOutlines(m, 0.02, 0x0b0d14);
      group.add(m);
      const {x:cx,y,z:cz}=m.position;
      const prop={mesh:m,x:cx,y,z:cz,hp:22,alive:true,kind:'crate',support,vy:0};
      const collider={x:cx,z:cz,r:.69,topY:y+.575,bottom:y-.58,breakRef:prop};
      prop.collider=collider;
      breakables.push(prop);circles.push(collider);
      support=prop;
    }
    addBlob(x, z, 2.4, 0.35);
  }
  const barrelMat = cel(new T.MeshStandardMaterial({ map: hazTex, roughness: 0.45, metalness: 0.4 }), { rimColor: 0xffb13c, rimStrength: 0.3 });
  for (const [x, z] of [[-18, -16], [-15, -18], [18, 14], [16, 17], [26, -18], [-26, 20], [0, 20]]) {
    const m = new T.Mesh(track(new T.CylinderGeometry(0.48, 0.48, 1.25, 12)), barrelMat);
    m.position.set(x, 0.63, z); m.castShadow = true;
    addInkOutline(m, 0.02, 0x0b0d14);
    group.add(m);
    barrels.push({ mesh: m, x, z, y: 0.7, hp: 14, alive: true, kind: 'barrel' });
    circles.push({ x, z, r: 0.62, topY: 1.3, breakRef: barrels[barrels.length - 1] });
    addBlob(x, z, 1.6, 0.4);
  }

  // Exploration dressing (houses/stalls/lamps/benches/signs, Kestrel pad,
  // terrace stashes, Lumen islet route) — seeded like the rest of the arena
  // and placed before the blob flush so its contact shadows join the batch.
  const dressing = buildExplorationDressing({
    group, rng, pal, districtIdx, templates: T2, track, cel, celTree,
    circles, boxes, platforms, breakables, addBlob,
    fallbackShip: () => buildFighter(0xff9a3c, true),
  });

  // Flush all static contact blobs into 1 instanced draw call
  if (staticBlobs.length) {
    const bTex = blobTexture();
    const bInst = new T.InstancedMesh(track(new T.PlaneGeometry(1, 1)),
      track(new T.MeshBasicMaterial({ map: bTex, transparent: true, opacity: 0.34, depthWrite: false })), staticBlobs.length);
    const bd = new T.Object3D();
    staticBlobs.forEach((b, i) => {
      bd.position.set(b.x, b.y, b.z);
      bd.rotation.set(-Math.PI / 2, 0, 0);
      bd.scale.set(b.sx, b.sy, 1);
      bd.updateMatrix();
      bInst.setMatrixAt(i, bd.matrix);
    });
    bInst.renderOrder = 2; bInst.instanceMatrix.needsUpdate = true;
    group.add(bInst);
  }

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
    const coreM = new T.Mesh(track(new T.OctahedronGeometry(0.55)), cel(new T.MeshStandardMaterial({ color: 0x081018, emissive: 0x35e0ff, emissiveIntensity: 2.4, flatShading: true }), { rim: false, halftone: false }));
    coreM.position.y = 3.5; g.add(coreM);
    const ring1 = new T.Mesh(track(new T.TorusGeometry(1.15, 0.09, 8, 28)), track(new T.MeshBasicMaterial({ color: 0x63e6ff })));
    ring1.position.y = 3.5; g.add(ring1);
    const ring2 = ring1.clone(); ring2.scale.setScalar(1.35); g.add(ring2);
    const light = new T.PointLight(0x35c8ff, 60, 22, 2); light.position.y = 3.5; g.add(light); // physical falloff
    // District relay accent so defend objectives read by district, not just palette:
    // Sunstone gold gantry arch, Nocturne violet fins, Lumen teal crown crystal.
    let accent = null;
    const accentCols = [0xffb13c, 0x9d7bff, 0x2fe0c0];
    const accentMat = cel(new T.MeshStandardMaterial({ color: 0x10131c, emissive: accentCols[districtIdx % 3], emissiveIntensity: 1.8, flatShading: true }), { rim: false, halftone: false });
    if (districtIdx % 3 === 0) {
      accent = new T.Mesh(track(new T.TorusGeometry(1.55, 0.09, 8, 24, Math.PI)), accentMat);
      accent.position.y = 3.5; g.add(accent);
    } else if (districtIdx % 3 === 1) {
      accent = new T.Group();
      for (let i = 0; i < 3; i++) {
        const fin = new T.Mesh(track(new T.BoxGeometry(0.16, 2.1, 0.5)), accentMat);
        const fa = (i / 3) * Math.PI * 2;
        fin.position.set(Math.cos(fa) * 1.5, 3.6, Math.sin(fa) * 1.5);
        fin.rotation.z = Math.cos(fa) * 0.28; fin.rotation.x = -Math.sin(fa) * 0.28;
        accent.add(fin);
      }
      g.add(accent);
    } else {
      accent = new T.Mesh(track(new T.OctahedronGeometry(0.8)), accentMat);
      accent.position.y = 4.75; accent.scale.y = 1.5; g.add(accent);
    }
    addInkOutline(base, 0.024, 0x0b0d14);
    addInkOutline(pyl, 0.022, 0x0b0d14);
    g.position.set(x, 0, z); group.add(g);
    circles.push({ x, z, r: 2.1, topY: 4.4, relay: true });
    relay = { group: g, core: coreM, ring1, ring2, accent, x, z, label };
    nav.invalidate();
    return relay;
  }
  function removeRelay() {
    if (!relay) return;
    group.remove(relay.group);
    for (let i = circles.length - 1; i >= 0; i--) if (circles[i].relay) circles.splice(i, 1);
    relay = null;
    nav.invalidate();
  }
  const beacons = [];
  for (let i = 0; i < 3; i++) {
    const g = new T.Group();
    const dome = new T.Mesh(track(new T.SphereGeometry(1.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), track(new T.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.8, flatShading: true })));
    dome.position.y = 0.1; dome.castShadow = true; g.add(dome);
    const pillar = new T.Mesh(track(new T.CylinderGeometry(0.55, 0.85, 16, 10, 1, true)),
      track(new T.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.30, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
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
    if (Math.hypot(x, z) < 13) h = 0.17;
    for (const p of platforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ && p.top <= feetY + 0.6) h = Math.max(h, p.top);
    }
    return h;
  }
  function resolveXZ(pos, radius, feetY) {
    for (const c of circles) {
      if (c.breakRef && !c.breakRef.alive) continue;
      if (feetY > (c.topY ?? 99) - 0.4) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const rr = c.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          pos.x = c.x + (dx / d) * rr; pos.z = c.z + (dz / d) * rr;
        } else { pos.x = c.x + rr; pos.z = c.z; } // exactly on centre: deterministic push-out, never NaN/stuck
      }
    }
    for (const b of boxes) {
      if (feetY >= b.top - 0.4) continue;
      const nx = clamp(pos.x, b.minX, b.maxX), nz = clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - nx, dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        if (d2 < 1e-8) {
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
  if(opts.mobile)group.traverse(o=>{
    if(o===plazaMirror||o===plaza||o.children.length||o.isLight)return;
    const m=o.material;
    if(!m||m.emissiveMap||m.emissive?.getHex()||m.isShaderMaterial)return;
    if(o.isMesh||o.isPoints||o.isSprite)omit.push(o);
  });
  function update(dt, t) {
    elapsed += dt;
    for(const p of breakables){
      if(!p.alive||!p.support||p.support.alive)continue;
      p.vy-=dt*24;
      p.y=Math.max(.58,p.y+dt*p.vy);
      p.mesh.position.y=p.y;
      p.collider.bottom=p.y-.58;p.collider.topY=p.y+.575;
      if(p.y<=.58){p.support=null;nav.invalidate();}
    }
    if (ambientMat) ambientMat.uniforms.uTime.value = t;
    for (const g of quarterGates) { // divider gates swing to their progress target
      g.cur += (g.target - g.cur) * (1 - Math.exp(-dt * 1.1));
      g.pivot.rotation.y = g.baseRot + g.cur * 1.5;
      g.orbMat.color.setRGB(1 - g.cur * 0.85, 0.22 + g.cur * 0.68, 0.16 + g.cur * 0.2);
    }
    for (const c of traffic) { // lane traffic: banked loops with blinking strobes
      c.angle += dt * c.speed;
      const x = Math.cos(c.angle) * c.radius, z = Math.sin(c.angle) * c.radius;
      const y = c.height + Math.sin(t * 0.6 + c.phase) * 1.1;
      c.mesh.position.set(x, y, z);
      const a2 = c.angle + 0.06 * c.dir;
      _trafficNext.set(Math.cos(a2) * c.radius, y, Math.sin(a2) * c.radius);
      c.mesh.lookAt(_trafficNext);
      c.mesh.rotateY(-Math.PI / 2);
      c.mesh.rotateZ(c.dir * 0.3);
      c.strobe.visible = Math.sin(t * 2.6 + c.phase * 3) > 0.55;
    }
    for (const c of valleyClouds) { c.sp.position.x += c.drift * dt; if (c.sp.position.x > 340) c.sp.position.x -= 680; }
    for (const m of valleyMists) { m.position.x += m.userData.drift * dt; if (m.position.x > 320) m.position.x -= 640; }
    for (const d of incursionDyn) {
      if (d.kind === 'spin') d.obj.rotation.y += d.sp * dt;
      else if (d.kind === 'ring') d.obj.rotation.z += d.sp * dt;
      else if (d.kind === 'dome') d.mat.opacity = 0.055 + 0.032 * (0.5 + 0.5 * Math.sin(t * 1.4));
      else if (d.kind === 'debris') {
        const pos = d.geo.attributes.position;
        for (let i = 0; i < d.seeds.length; i++) {
          const sd = d.seeds[i];
          sd.y += sd.sp * dt; if (sd.y > 125) sd.y = 5;
          const a = sd.a + t * 0.014;
          pos.setXYZ(i, Math.cos(a) * sd.r, sd.y, Math.sin(a) * sd.r);
        }
        pos.needsUpdate = true;
      } else if (d.kind === 'wreck') {
        for (let i = 0; i < d.seeds.length; i++) {
          const sd = d.seeds[i];
          const a = sd.a + t * 0.01;
          incursionDummy.position.set(Math.cos(a) * sd.r, sd.y + Math.sin(t * sd.sp + sd.ph) * 2.2, Math.sin(a) * sd.r);
          incursionDummy.rotation.set(sd.rx + t * sd.sp * 0.4, sd.ry + t * sd.sp * 0.3, sd.ph);
          incursionDummy.scale.set(sd.sx, sd.sy, sd.sz);
          incursionDummy.updateMatrix();
          d.mesh.setMatrixAt(i, incursionDummy.matrix);
        }
        d.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    if (skyMatRef) skyMatRef.uniforms.uTime.value = t; // drifting clouds
    for (const r of rotators) {
      if (!r.obj) continue;
      if (r.axis === 'offsetX') r.obj.offset.x = (elapsed * r.speed) % 1;
      else r.obj.rotation[r.axis] += r.speed * dt;
    }
    for (const p of pulsers) p.mat.emissiveIntensity = p.base + Math.sin(t * p.speed) * p.amp;
    for (const pad of boostPads) {
      if (pad.cd > 0) {
        pad.cd -= dt;
        pad.mat.color.setHex(0x77552a);
        if (pad.cd <= 0) pad.mat.color.setHex(0xffa030);
      } else {
        const pulse = 0.85 + Math.sin(t * 5 + pad.x) * 0.15;
        pad.mat.color.setRGB(1 * pulse, 0.63 * pulse, 0.19 * pulse);
      }
    }
    for (const gp of gravPads) {
      if (gp.cd > 0) gp.cd = Math.max(0, gp.cd - dt);
      gp.ringOuter.rotation.z += dt * 1.4;
      gp.ringInner.rotation.z -= dt * 2.2;
      gp.ringInner.position.y = 0.6 + Math.sin(t * 4.2 + gp.x) * 0.14;
      const ready = gp.cd <= 0;
      gp.ringOuterMat.color.setHex(ready ? 0x35e0ff : 0x206878);
      gp.ringInnerMat.color.setHex(ready ? 0xffd27a : 0x806a3e);
    }
    if (relay) {
      relay.ring1.rotation.x += dt * 1.8; relay.ring1.rotation.y += dt * 0.7;
      relay.ring2.rotation.y -= dt * 1.3; relay.ring2.rotation.z += dt * 0.9;
      relay.core.rotation.y += dt * 2.2;
      if (relay.accent) relay.accent.rotation.y += dt * 1.1;
      relay.core.material.emissiveIntensity = 2.2 + Math.sin(t * 3.2) * 0.5;
    }
    for (const b of beacons) {
      if (!b.group.visible) continue;
      b.pillar.material.opacity = 0.24 + Math.sin(t * 4) * 0.08;
      b.lampM.material.emissiveIntensity = 2.4 + Math.sin(t * 5) * 0.8;
    }
  }
  const nav = new GridNav({ circles, boxes, bounds: ARENA_R + 6, cell: 2 });
  function setReflections(on) {
    if (plazaMirror) plazaMirror.visible = on;
    mirrorWeight.value = (on && plazaMirror) ? 1 : 0;
  }
  let disposed=false;
  function dispose() {
    if(disposed)return;disposed=true;
    const owned=new Set(disposables);
    collectTree(group,owned);
    for(const [source,converted] of celCache){collectMaterial(source,owned);collectMaterial(converted,owned);}
    // Module/session caches must remain live across all mission loads.
    for(const cache of [_blobTex,_blobGeo,_blobMat,toonGradient()])borrowed.add(cache);
    scene.remove(group);
    const safe=r=>{try{r?.dispose?.();}catch(err){console.warn('World resource disposal',err);}};
    // Render target owns its attachment; the mirror's shader material is in owned.
    if(plazaMirror)safe(plazaMirror.getRenderTarget());
    for(const d of owned)if(!borrowed.has(d)&&!d?.userData?.isOutline)safe(d);
    disposables.length=0;celCache.clear();
  }
  return {
    group, pal, circles, boxes, platforms, breakables, barrels, boostPads, gravPads, setGravPads, animRings, spawnPoints, nav, setReflections, rumbleStrips,
    groundHeight, resolveXZ, createRelay, removeRelay, setBeacon, beacons,
    get relay() { return relay; },
    exploreAnchors: dressing.anchors, npcSpots: dressing.npcSpots,
    update, dispose, skyInfo: pal,
  };
}
export { PALETTES };
