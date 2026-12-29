// Master Vision sector palette overrides layered on top of the 3 base district
// palettes in world.js (keeps PALETTES length 3 intact for stock contracts).
export const SECTOR_OVERRIDES = {
  orbital: { // M11 Shattered Ring — dark indigo space, broken bronze/stone rings, muted teal rim, amber landing cues
    skyTop: 0x050914, skyMid: 0x10182b, horizon: 0x3b6c73, fog: 0x121928, rimHex: 0x5d9fa2,
    fogNear: 58, fogFar: 240, fogDensity: 0.0044,
    sun: 0xe6cfa4, sunI: 2.75, sunDir: [-44, 34, -28], hemiSky: 0x5e8392, hemiGnd: 0x2d2926, hemiI: 0.52,
    gradeHi: [1.02, 1.0, 0.96], gradeSh: [0.88, 0.95, 1.08],
    ground: '#525056', groundLine: '#2d2c32', planet: 0x6c6558, moon: true, wetness: 0.0,
    motes: 0xd9a864, canopy: [0x595148, 0x6c6154, 0x456368, 0x7b6a52],
    towerBase: '#3c3e45', towerLit: '#d99b44', fracture: 0.0,
  },
  sunrise: { // M15 Three Roads, Rebuilt (plate M15-04) — warm sunrise canyon, bronze/teal workshop, distant violet tear
    skyTop: 0x2d335c, skyMid: 0x6a5574, horizon: 0xe8a46e, fog: 0x9b705a, rimHex: 0xf0b27a,
    fogNear: 52, fogFar: 225, fogDensity: 0.0048,
    sun: 0xffd7a3, sunI: 2.9, sunDir: [-48, 22, -32], hemiSky: 0x9fa9cc, hemiGnd: 0x5e4c3d, hemiI: 0.62,
    gradeHi: [1.06, 1.0, 0.93], gradeSh: [0.92, 0.95, 1.08],
    ground: '#846e59', groundLine: '#504235', planet: 0xb88664, moon: false, wetness: 0.0,
    motes: 0xe4b882, canopy: [0x4c7c77, 0x7d6d50, 0x5e8179, 0x8d7552],
    towerBase: '#5d4a3a', towerLit: '#e0a564', fracture: 0.62,
  },
  rift: { // M16 The Last Blank Spot (Hollow Rift) — cold crimson-gold split monoliths, mineral teal, high fracture
    skyTop: 0x0b0e1a, skyMid: 0x261a2c, horizon: 0x9e4b56, fog: 0x2b1e30, rimHex: 0x529b98,
    fogNear: 40, fogFar: 190, fogDensity: 0.0068,
    sun: 0xebc29d, sunI: 2.55, sunDir: [34, 42, -30], hemiSky: 0x7c8698, hemiGnd: 0x3b2c32, hemiI: 0.60,
    gradeHi: [1.04, 0.98, 0.97], gradeSh: [0.90, 0.95, 1.07],
    ground: '#464d52', groundLine: '#23282d', planet: 0x7b4550, moon: true, wetness: 0.2,
    motes: 0xb88ca8, canopy: [0x4a7b78, 0x6b434b, 0x3b6366, 0x7b634e],
    towerBase: '#33303a', towerLit: '#c98862', fracture: 0.92,
  },
  vale: { // M17 When the Sky Falls In (Vale Prime) — blackstone, copper/ember/magenta storm edge, recovering blue sunrise
    skyTop: 0x102c4d, skyMid: 0x332b49, horizon: 0xa64b68, fog: 0x3d2e47, rimHex: 0xd9834e,
    fogNear: 36, fogFar: 175, fogDensity: 0.0074,
    sun: 0xf4c7a2, sunI: 2.75, sunDir: [-38, 36, -38], hemiSky: 0x799bb8, hemiGnd: 0x3a2e33, hemiI: 0.68,
    gradeHi: [1.04, 0.99, 1.0], gradeSh: [0.90, 0.95, 1.08],
    ground: '#43464f', groundLine: '#23262d', planet: 0x456e80, moon: true, wetness: 0.16,
    motes: 0xdf9868, canopy: [0x4c5a6c, 0x7b4c56, 0x3c5264, 0x805e4a],
    towerBase: '#2b2d34', towerLit: '#d47c4c', fracture: 0.85,
  },
  finale: { // M18 The Last Road — emerald-obsidian ground opening into soft sunrise gold
    skyTop: 0x162944, skyMid: 0x3f4960, horizon: 0xe6b46a, fog: 0x6e6058, rimHex: 0xf2c982,
    fogNear: 48, fogFar: 225, fogDensity: 0.0052,
    sun: 0xffe1a8, sunI: 2.85, sunDir: [-42, 24, -40], hemiSky: 0x9ab4b8, hemiGnd: 0x384644, hemiI: 0.66,
    gradeHi: [1.06, 1.02, 0.94], gradeSh: [0.90, 0.98, 1.05],
    ground: '#445654', groundLine: '#253130', planet: 0x5c857e, moon: false, wetness: 0.24,
    motes: 0xedd092, canopy: [0x3d736a, 0x6f7c60, 0x486e6c, 0x8d8058],
    towerBase: '#2f3d3c', towerLit: '#e6b86a', fracture: 0.35,
  },
};

export const MISSION_SECTORS = { 10: 'orbital', 14: 'sunrise', 15: 'rift', 16: 'vale', 17: 'finale' };

export function sectorForMission(idx) {
  return MISSION_SECTORS[idx] || null;
}

export function resolveSectorPalette(base, sector = null) {
  const ov = sector && Object.hasOwn(SECTOR_OVERRIDES, sector) ? SECTOR_OVERRIDES[sector] : null;
  return ov ? { ...base, ...ov } : base;
}
