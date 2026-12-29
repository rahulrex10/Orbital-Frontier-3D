// Asset-integration tests: every GLB template the code looks up must exist in
// the shipped pack, every consumed name must be registered at boot, and the
// build inputs must be present. Pure Node (parses GLB JSON headers) — no
// three.js, no GPU. Run: node game/test/assets.test.mjs
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

function glbJson(rel) {
  const buf = readFileSync(join(root, rel));
  assert.equal(buf.readUInt32LE(0), 0x46546c67, `${rel}: glTF magic`);
  const jsonLen = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
}
const nodeNames = (js) => new Set((js.nodes || []).map((n) => n.name).filter(Boolean));
const clipNames = (js) => new Set((js.animations || []).map((a) => a.name));

function assertNodes(rel, expected, why) {
  const names = nodeNames(glbJson(rel));
  for (const name of expected) assert.ok(names.has(name), `${rel} must contain "${name}" (${why})`);
  return names;
}

// ---- build inputs present -------------------------------------------------
for (const rel of [
  'web/vanguard.glb', 'web/wayfinder.glb', 'web/foundry.glb', 'web/frontier-v2.glb',
  'web/DRACO-LICENSE.txt', 'web/favicon.png', 'assets/characters/Verrin-Draco.glb',
]) assert.ok(existsSync(join(root, rel)), `build input missing: ${rel} (tools/build-game.mjs copies it)`);
assert.ok(
  existsSync(join(root, 'web/frontier-opt.glb')) || existsSync(join(root, 'web/frontier.glb')),
  'frontier pack missing (frontier-opt.glb or frontier.glb)',
);

// ---- pack inventories vs boot() lookups (game.js) -------------------------
const frontierRel = existsSync(join(root, 'web/frontier-opt.glb')) ? 'web/frontier-opt.glb' : 'web/frontier.glb';
assertNodes(frontierRel, ['Finch', 'Meridian', 'Pathfinder', 'Skiff', 'Atlas', 'Patrol', 'Moon', 'Guardian', 'Sunstone', 'Nocturne', 'Lumen'], 'boot frontier lookup');
assertNodes('web/frontier-v2.glb', ['VXShip', 'RiftShip', 'OrbitalGate', 'BlossomTree', 'LanternPylon', 'SkyTower'], 'boot frontier-v2 lookup');
assertNodes('web/wayfinder.glb', ['Jora', 'Cael', 'Lira', 'Astronomer', 'Taro', 'Citadel', 'Thorn', 'Lockbox'], 'boot cast/citadel/mine/crate lookup');
assertNodes('web/foundry.glb', [
  // ambient flybys (game.js initFlybys)
  'Kestrel', 'Nightjar', 'Firewing', 'Dreadnought', 'Freighter', 'Bulwark', 'Shuttle', 'Wisp',
  // hangar bench exhibits (game.js inspectUpgrade)
  'Railguns', 'Plating', 'TwinBoost', 'MissileRack', 'FinKit', 'FluxCell',
  // rotating gate-heart mechanism (world.js)
  'Heart', 'MeridianRing', 'PolarRing', 'EquatorRing',
], 'foundry consumers');

// ---- consumed names are registered + rendered -----------------------------
const gameSrc = read('game/src/game.js');
const worldSrc = read('game/src/world.js');
const skywaySrc = read('game/src/skyway.js');
for (const name of ['Kestrel', 'Nightjar', 'Firewing', 'Dreadnought', 'Freighter', 'Bulwark', 'Shuttle', 'Wisp', 'Railguns', 'Plating', 'TwinBoost', 'MissileRack', 'FinKit', 'FluxCell']) {
  assert.ok(gameSrc.includes(`'${name}'`), `game.js must consume foundry template "${name}"`);
}
assert.ok(worldSrc.includes("'Heart'") && worldSrc.includes("'MeridianRing'"), 'world.js must consume the gate-heart parts');
assert.ok(skywaySrc.includes("'Kestrel'") && skywaySrc.includes("'Thorn'"), 'skyway.js must consume player Kestrel + Thorn mines');
for (const name of ['Moon', 'Citadel', 'SkyTower', 'LanternPylon', 'OrbitalGate', 'BlossomTree', 'Guardian', 'Lockbox']) {
  assert.ok(worldSrc.includes(`T2.${name}`), `world.js must render template "${name}"`);
}
// Parked-ship pool: every frontier ship template renders on some mission.
for (const name of ['VXShip', 'Finch', 'Meridian', 'Pathfinder', 'RiftShip', 'Skiff', 'Atlas']) {
  assert.ok(worldSrc.includes(`'${name}'`), `world.js parked pool must include "${name}"`);
}
assert.ok(gameSrc.includes("'Patrol'"), 'game.js flybys must consume Patrol');
// Boot registers the foundry pack wholesale (children -> templates).
assert.ok(gameSrc.includes('foundry.scene.children'), 'boot must register foundry templates');

// ---- stock pilot rig (wayfinder.js equipPilot) ----------------------------
const rigNames = nodeNames(glbJson('web/vanguard.glb'));
for (const bone of ['Hips', 'Spine', 'Spine1', 'Chest', 'Neck', 'Head', 'ClavicleL', 'ClavicleR', 'UpperArmL', 'UpperArmR', 'ForearmL', 'ForearmR', 'HandL', 'HandR', 'ThighL', 'ThighR', 'ShinL', 'ShinR', 'FootL', 'FootR', 'ToeL', 'ToeR', 'Silk0', 'Silk4', 'FringeL', 'FringeR', 'Sabre', 'Sidearm', 'Helmet', 'Crown', 'Unmasked']) {
  assert.ok(rigNames.has(bone), `vanguard rig must contain "${bone}" (equipPilot)`);
}
assert.ok(gameSrc.includes('equipFallbackPilot') && gameSrc.includes("from './hero.js'"), 'game.js must wire the procedural fallback pilot');

// ---- bundled animated pilot (avatar.js) -----------------------------------
const draco = glbJson('assets/characters/Verrin-Draco.glb');
assert.ok((draco.extensionsUsed || []).includes('KHR_draco_mesh_compression'), 'Verrin-Draco must be Draco-compressed (build copies the decoder)');
const clips = clipNames(draco);
for (const clip of ['Guard', 'Walk', 'Sprint', 'JogFront', 'JogBack', 'JogFrontLeft', 'JogBackRight', 'BraceAndFire', 'DrawCut', 'ReturnCut', 'OrbitCut', 'Dash', 'JetBoots', 'Stagger', 'RisingKick', 'Fall']) {
  assert.ok(clips.has(clip), `Verrin-Draco must contain clip "${clip}" (avatar.js aliases)`);
}
const dracoBones = nodeNames(draco);
for (const bone of ['Hips', 'Head', 'HandL', 'HandR', 'FootL', 'FootR', 'Sabre', 'Sidearm']) {
  assert.ok(dracoBones.has(bone), `Verrin-Draco rig must contain "${bone}" (avatar humanoid check)`);
}
// Build ships it (bundled, on-demand — never auto-replaces the stock pilot).
const buildSrc = read('tools/build-game.mjs');
assert.ok(buildSrc.includes('Verrin-Draco.glb') && buildSrc.includes('verrin-available'), 'build-game must ship Verrin-Draco as the bundled pilot');
assert.ok(read('game/src/avatar.js').includes('loadBundledAvatar'), 'avatar.js must wire the bundled-pilot button');
assert.ok(read('game/index.html').includes('id="loadBundledAvatar"'), 'settings markup must contain the bundled-pilot button');

// ---- exploration dressing (props.js, wired into every mission arena) -----
assert.ok(existsSync(join(root, 'game/src/props.js')), 'exploration dressing module missing: game/src/props.js');
const propsSrc = read('game/src/props.js');
assert.ok(propsSrc.includes('export function buildExplorationDressing'), 'props.js must export buildExplorationDressing');
assert.ok(worldSrc.includes("from './props.js'"), 'world.js must import the exploration dressing');
assert.ok(worldSrc.includes('buildExplorationDressing({'), 'buildWorld must run the exploration dressing');
for (const marker of ['launch pad', 'market stalls', 'terrace stashes', 'floating-islet route', 'district houses']) {
  assert.ok(propsSrc.includes(marker), `props.js must build: ${marker}`);
}
assert.ok(propsSrc.includes('T2.Kestrel'), 'props.js must park the Foundry Kestrel on its launch pad');
assert.ok(worldSrc.includes('templates: T2'), 'world.js must pass the template registry into the dressing');
assert.ok(propsSrc.includes('fallbackShip'), 'launch pad must fall back to the procedural fighter when foundry.glb is absent');
assert.ok(propsSrc.includes('stashCrate') && propsSrc.includes('breakables.push'), 'terrace/islet stashes must register breakable crates');
assert.ok(propsSrc.includes('platforms.push') && propsSrc.includes('circles.push'), 'dressing must register standable/collider entries');
assert.ok(worldSrc.includes('District relay accent'), 'createRelay must build the per-district relay accent');
assert.ok(propsSrc.includes('anchors.push') && propsSrc.includes('npcSpots'), 'dressing must record shard anchors + NPC stall spots for Explore mode');
assert.ok(worldSrc.includes('relay.accent'), 'relay accent must animate with the relay');

console.log('asset integration tests passed: GLB inventories, template consumers, pilot rigs, bundled Draco pilot OK');
console.log('exploration tests passed: props dressing, Kestrel pad, terrace/islet stashes, relay accents OK');

// ---- exploration mode (Phase 2): free roam, lore shards, NPCs -------------
const tuningSrc = read('game/src/tuning.js');
const indexSrc = read('game/index.html');
const styleSrc = read('game/style.css');
assert.ok(tuningSrc.includes('cleanShards') && tuningSrc.includes('cleanExplored'), 'save sanitizer must clean shards/explored');
assert.ok(indexSrc.includes('id="btnExplore"'), 'title screen must offer Explore mode');
assert.ok(indexSrc.includes('id="exploreScreen"'), 'Explore district picker screen must exist');
assert.ok(styleSrc.includes('#exploreGrid'), 'Explore grid must be styled');
for (const marker of ['function startExplore', 'function spawnNpcs', 'function updateNpcs', 'function loadExploreWorld', "kind === 'shard'", "spawnPickup('shard'"]) {
  assert.ok(gameSrc.includes(marker), `game.js must wire Explore mode: ${marker}`);
}
assert.ok(gameSrc.includes('world.exploreAnchors'), 'Explore must spawn shards at the dressing anchors');
assert.ok(worldSrc.includes('exploreAnchors: dressing.anchors'), 'world must expose the dressing anchors');

console.log('exploration mode tests passed: free roam, lore shards, NPC merchants/wanderers OK');

// ---- exploration phase 3: NPC expansion, quarter gates, sky traffic -------
assert.ok(worldSrc.includes('quarterGates'), 'world.js must build the quarter-gate dividers');
assert.ok(worldSrc.includes('GATE_THRESHOLDS'), 'quarter gates must open on campaign thresholds');
assert.ok(worldSrc.includes('gateProgress'), 'buildWorld must take the campaign unlock count for the dividers');
assert.ok(gameSrc.includes('gateProgress: save.unlocked'), 'both loaders must pass save.unlocked into buildWorld');
assert.ok(worldSrc.includes('const traffic = []'), 'world.js must run ambient sky-traffic lanes');
assert.ok(worldSrc.includes('laneCounts'), 'traffic density must scale per district');
assert.ok(worldSrc.includes('rotateY(-Math.PI / 2)'), 'traffic craft must orient nose-forward like the flybys');
assert.ok(propsSrc.includes("kind: 'plaza'") && propsSrc.includes("kind: 'gate'") && propsSrc.includes("kind: 'pad'"), 'props.js must record pad/plaza/gate NPC spots');
for (const marker of ['DISTRICT_LEADS', 'GREETER_LINES', 'AMBIENT_LINES', 'function talkToNpc', "role === 'roam'", "role === 'gate'"]) {
  assert.ok(gameSrc.includes(marker), `game.js must wire expanded NPCs: ${marker}`);
}

console.log('exploration phase 3 tests passed: NPC roles, quarter gates, sky traffic OK');

// ---- phase 4: shard rewards, mini-objectives, exploration pack ----------
assert.ok(existsSync(join(root, 'web/exploration.glb')), 'exploration pack missing: web/exploration.glb');
assertNodes('web/exploration.glb', ['ArchiveObelisk'], 'boot exploration lookup');
assert.ok(read('tools/build-game.mjs').includes('exploration.glb'), 'build must ship exploration.glb');
assert.ok(gameSrc.includes("loadPack('exploration.glb')"), 'boot must try the optional exploration pack');
assert.ok(propsSrc.includes('T2.ArchiveObelisk'), 'props must consume the obelisk template when present');
assert.ok(propsSrc.includes('stash: true'), 'stash crates must be tagged for mini-objectives');
assert.ok(tuningSrc.includes('SHARD_TIERS') && tuningSrc.includes('cleanShardRewards') && tuningSrc.includes('cleanMini'), 'tuning must define tiers + sanitizers');
assert.ok(tuningSrc.includes('sigil'), 'top tier must grant the Archivist Sigil stat bonus');
assert.ok(gameSrc.includes('MINI_OBJECTIVES') && gameSrc.includes('onStashSmashed') && gameSrc.includes('shardRewardGrid'), 'game.js must wire minis + hangar archive');
assert.ok(indexSrc.includes('id="shardRewardGrid"'), 'hangar must render the lore archive');

console.log('exploration phase 4 tests passed: shard tiers, mini-objectives, exploration pack OK');
