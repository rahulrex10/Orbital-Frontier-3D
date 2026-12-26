// Node logic tests for pure game data/rules. Run: node game/test/logic.test.mjs
import assert from 'node:assert';
import { MISSIONS, DISTRICTS } from '../src/story.js';
import { playerStats, upgradeCost, missionRank, enemyHp, falloff, formatTime, UPGRADES, ENEMIES } from '../src/tuning.js';

assert.equal(MISSIONS.length, 12, 'campaign must have 12 missions');
const KINDS = new Set(Object.keys(ENEMIES));
MISSIONS.forEach((m, i) => {
  assert.ok(m.title && m.brief, `mission ${i} needs title+brief`);
  assert.ok(m.district >= 0 && m.district < DISTRICTS.length, `mission ${i} district`);
  assert.ok(Array.isArray(m.phases) && m.phases.length >= 2, `mission ${i} phases`);
  assert.ok(Array.isArray(m.intro) && m.intro.length >= 3, `mission ${i} intro lines`);
  for (const ph of m.phases) {
    assert.ok(['wave', 'reach', 'defend', 'rescue', 'boss'].includes(ph.type), `mission ${i} phase type ${ph.type}`);
    if (ph.groups) for (const [kind, count] of ph.groups) {
      assert.ok(KINDS.has(kind), `mission ${i} spawn kind ${kind}`);
      assert.ok(Number.isInteger(count) && count >= 1 && count <= 8, `mission ${i} group size`);
    }
    if (ph.type === 'rescue') assert.ok(ph.points.length <= 3, 'rescue beacons fit world pool');
    if (ph.type === 'defend') assert.ok(ph.hp > 100 && ph.targetName, 'defend needs hp+name');
    if (ph.type === 'boss') assert.ok(['brute', 'boss'].includes(ph.kind) && ph.name, 'boss needs kind+name');
  }
});
// bosses at 4 / 8 / 12 (index 3, 7, 11)
assert.ok(MISSIONS[3].phases.some((p) => p.type === 'boss'), 'mission 4 boss');
assert.ok(MISSIONS[7].phases.some((p) => p.type === 'boss' && p.kind === 'boss'), 'mission 8 boss');
assert.ok(MISSIONS[11].phases.some((p) => p.type === 'boss' && p.kind === 'boss'), 'final boss');

// upgrades / stats scaling
const s0 = playerStats({ upgrades: {} });
const sMax = playerStats({ upgrades: { dmg: 5, hp: 5, jet: 5, heavy: 5, speed: 5, magnet: 5 } });
assert.equal(s0.maxHp, 100); assert.equal(sMax.maxHp, 200);
assert.ok(sMax.blasterDmg > s0.blasterDmg && sMax.dashCharges > s0.dashCharges);
for (const k of Object.keys(UPGRADES)) {
  assert.ok(upgradeCost(k, 0) < upgradeCost(k, 1), `${k} cost grows`);
  assert.equal(upgradeCost(k, 5), Infinity, `${k} maxed`);
}
// rank bounds
assert.equal(missionRank({ score: 99999, timeSec: 120, deaths: 0, accuracy: 0.9, damageTaken: 0 }), 'S');
assert.equal(missionRank({ score: 0, timeSec: 999, deaths: 5, accuracy: 0.05, damageTaken: 900 }), 'C');
// enemy scaling + falloff
assert.ok(enemyHp('drone', 11) > enemyHp('drone', 0));
assert.equal(falloff(5), 1); assert.ok(falloff(48) <= falloff(30) && falloff(48) < 1);
assert.equal(formatTime(65), '1:05'); assert.equal(formatTime(600), '10:00');
console.log('logic tests passed: 12 missions, phases, upgrades, ranks OK');
