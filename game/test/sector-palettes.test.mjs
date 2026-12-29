import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETTES, SECTOR_OVERRIDES, sectorForMission, paletteForMission } from '../src/world.js';
import { MISSIONS } from '../src/story.js';

test('base PALETTES contract stays 3 districts with Nocturne warm-rim identity intact', () => {
  assert.equal(PALETTES.length, 3);
  assert.equal(PALETTES[1].fog, 0x14182e);
  assert.equal(PALETTES[1].rimHex, 0xffb06a);
  assert.equal(PALETTES[0].wetness, 0.0);
});

test('Master Vision maps M11, M15, M16, M17, M18 to distinct sector overrides and leaves Act I untouched', () => {
  assert.equal(MISSIONS.length, 18);
  assert.equal(sectorForMission(10), 'orbital');  // M11 Three Roads
  assert.equal(sectorForMission(14), 'sunrise');  // M15 Three Roads, Rebuilt
  assert.equal(sectorForMission(15), 'rift');     // M16 The Last Blank Spot
  assert.equal(sectorForMission(16), 'vale');     // M17 When the Sky Falls In
  assert.equal(sectorForMission(17), 'finale');   // M18 The Last Road
  for (const idx of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13]) {
    assert.equal(sectorForMission(idx), null, `M${idx + 1} should stay on base district palette`);
  }
  assert.deepEqual(Object.keys(SECTOR_OVERRIDES).sort(), ['finale', 'orbital', 'rift', 'sunrise', 'vale']);
});

test('paletteForMission merges overrides without mutating base PALETTES and gates fracture to Act II', () => {
  const before = JSON.stringify(PALETTES);
  for (const [idx, expected] of [[10, 'orbital'], [14, 'sunrise'], [15, 'rift'], [16, 'vale'], [17, 'finale']]) {
    const p = paletteForMission(MISSIONS[idx].district, sectorForMission(idx));
    assert.equal(p.ground, SECTOR_OVERRIDES[expected].ground);
    assert.equal(p.horizon, SECTOR_OVERRIDES[expected].horizon);
    assert.ok(p.towerBase && p.towerLit, `${expected} must define tower palette`);
    if (expected === 'orbital') assert.equal(p.fracture, 0.0);
    else assert.ok(p.fracture > 0.3 && p.fracture <= 1.0, `${expected} should show sky fracture`);
  }
  assert.equal(paletteForMission(1, 'unknown-sector').fog, 0x14182e);
  assert.equal(JSON.stringify(PALETTES), before);
});
