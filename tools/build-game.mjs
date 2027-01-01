// Build the standalone third-person game into game/dist/ (single bundle + assets).
// Output is fully self-contained: index.html, bundle.js, style.css, barlow.ttf, frontier.glb
import {sentinelFiles} from '../game/src/ancientSentinels.js';
import {VAYAN_FILE} from '../game/src/vayanActor.js';
import {WORLD_PROP_MANIFEST} from '../game/src/worldProps.js';
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, unlinkSync, copyFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'game', 'dist');
mkdirSync(out, { recursive: true });
// Ordinary game build never ships the separate dev-only lab.
rmSync(join(out,'lab'), { recursive:true, force:true });

await esbuild.build({
  entryPoints: [join(root, 'game', 'src', 'game.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  outfile: join(out, 'bundle.js'),
  logLevel: 'info',
});

// Copy an optional asset when present; warn (never abort the whole build) when
// a pack is missing — the loader degrades to procedural scenery per pack.
function copyIfExists(src, destName) {
  destName = destName || src.split(/[\\/]/).pop();
  if (!existsSync(src)) { console.warn(`build-game: optional asset missing, skipping: ${destName}`); return false; }
  copyFileSync(src, join(out, destName));
  return true;
}

let html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
// Bundled alternate pilot, in priority order:
//  1. web/verrin.glb placed by a developer — auto-loaded as the stock pilot
//     (meta[name=verrin], see docs/VANGUARD.md).
//  2. assets/characters/Verrin-Draco.glb — the animated action library, shipped
//     alongside the game and offered via Settings → Pilot model → Animated.
//     It does NOT replace the stock pilot (or its helmet toggle) by default.
const avatarDefault = join(root, 'web', 'verrin.glb');
const avatarBundled = join(root, 'assets', 'characters', 'Verrin-Draco.glb');
const built = join(out, 'verrin.glb');
if (existsSync(avatarDefault)) {
  copyFileSync(avatarDefault, built);
  html = html.replace('</head>', '<meta name="verrin" content="verrin.glb"></head>');
} else if (existsSync(avatarBundled)) {
  copyFileSync(avatarBundled, built);
  html = html.replace('</head>', '<meta name="verrin-available" content="verrin.glb"></head>');
} else if (existsSync(built)) unlinkSync(built);
writeFileSync(join(out, 'index.html'), html);

for (const file of ['draco_wasm_wrapper.js', 'draco_decoder.wasm']) {
  copyFileSync(join(root, 'node_modules/three/examples/jsm/libs/draco/gltf', file), join(out, file));
}
copyIfExists(join(root, 'web/DRACO-LICENSE.txt'));
// The ordinary web package is also the offline Android payload.
for(const name of Object.values(sentinelFiles)){
  copyFileSync(join(root,'production/assets/Shattered_Orbit_Ancient_Sentinel_Character_Bases_v001',name),join(out,name));
}
copyFileSync(join(root,'production/assets/S9_Vayan_Skyshackle_Character_Base_v001',VAYAN_FILE),join(out,VAYAN_FILE));
for(const meta of Object.values(WORLD_PROP_MANIFEST)){
  copyFileSync(join(root,meta.dir,meta.file),join(out,meta.file));
}
copyFileSync(join(root, 'game', 'style.css'), join(out, 'style.css'));
for (const name of ['startup.mjs','startup-panel.mjs']) copyFileSync(join(root,'game',name),join(out,name));
if (existsSync(join(root, 'assets', 'barlow.ttf'))) copyFileSync(join(root, 'assets', 'barlow.ttf'), join(out, 'barlow.ttf'));
// Runtime still prefers the meshoptimized pack for base templates, but the
// native M01 chapter explicitly pins the original frontier.glb bytes. Both
// must ship when optimized exists; optimized alone silently falls back M01.
const glbOpt = join(root, 'web', 'frontier-opt.glb');
const glb = join(root, 'web', 'frontier.glb');
if (!existsSync(glb)) throw Error('Required pinned native M01 geography missing: web/frontier.glb');
copyFileSync(glb, join(out, 'frontier.glb'));
if (existsSync(glbOpt)) copyFileSync(glbOpt, join(out, 'frontier-opt.glb'));
else if (existsSync(join(out,'frontier-opt.glb'))) unlinkSync(join(out,'frontier-opt.glb'));
copyIfExists(join(root, 'web', 'frontier-v2.glb'));
// Optional local M02 trial assets; stale copies are removed to preserve clean fallback.
for(const name of ['m02_sunstone_scene.glb','m02_sunstone_scene_v003.glb','m02_sunstone_scene_v003_lossless_transport.glb','m02_glider_extension_visual_v003_lossless_transport.glb','m02_glider_extension_visual_v003.glb','orbital_m11_mobile_v003.glb','m02_sunstone_collisions.glb','m02_asset_manifest.json','glider_route_addendum.json','m02_glider_extension_visual_v002.glb','m02_glider_extension_collision_v002.glb','m01_dock_station.glb','m01_dock_kestrel.glb','m05_relay_anomaly.glb','m05_safe_boundary.glb','m05_freighter.glb','m05_shuttle.glb','m09_lumen_observatory_scene.glb','m09_lumen_observatory_batched.glb','m09_lumen_observatory_collisions.glb','m09_arrival_visual_v002.glb','m09_arrival_collision_v002.glb','lumen_asset_manifest.json','m09_arrival_addendum.json','lumen_modular_kit.glb','AlienAstronomer_base_v001.glb','m07_hollow_gate_scene.glb','m07_hollow_gate_collisions.glb','m17_vale_prime_scene.glb','m17_vale_prime_collisions.glb','Verrin_v002_Base.glb','Jora_v002_Base.glb','Jora_v004_Base.glb','Jora_v004_Expression_Trial.glb','Cael_base_v001.glb','Lira_human_v002.glb','TaroVance_base_v001.glb','M08_AethelMagBike_base.glb','M08_meridian_modular_kit.glb','M13_AethelGravCar_base.glb','M13_AethelGravCar_base_v002.glb','M13_meridian_modular_kit_v002.glb','M13_AethelGravCar_collision.glb','M13_orbital_vehicle_manifest.json','m03_convoy_scene.glb','m13_m16_orbital_crystals_batched.glb','m13_spur_visual.glb','m13_spur_collisions.glb','m13_spur_manifest.json','RiftShip_base_v001.glb','Verrin_v002_PosePreview.glb','Verrin_v003_HopAir.glb','Verrin_v004_Locomotion.glb','Verrin_v003_Base.glb','Verrin_v003_PosePreview.glb','Verrin_v003_Visual_Locomotion_v004.glb','masswright_character_base.glb','masswright_character_manifest.json','masswright_orbit_stones.glb','orbital_asset_manifest.json','orbital_collision_proxies.glb','orbital_m11_mobile.glb','GliderChild_base_v001.glb','Harmonic_Sovereign_Base.glb','m02_sunstone_modular_kit.glb','m18_wayfinder_collisions.glb','m18_wayfinder_scene.glb','m06_underbelly_named_scene.glb','m06_underbelly_collisions.glb','Basin_Civilian_Preview.glb','Sky_Civilian_Preview.glb','m12_dam_dry_named_scene.glb','m12_dam_dry_collisions.glb','m12_dam_wet_named_scene.glb','m12_dam_wet_collisions.glb','meridian_assembled_scene.glb','meridian_mobile_batched.glb','meridian_asset_manifest.json','meridian_contact_validation.json','m05_archive_trim_additive_colliders.glb','meridian_collision_proxies.glb','BasinRescueRover_base.glb','BasinRescueRover_collision.glb','m15_restored_community_named_scene.glb','m15_restored_community_scene.glb','m15_restored_community_collisions.glb','Kestrel_base_v001.glb','FinKit_base_v001.glb','Plating_base_v001.glb','TwinBoost_base_v001.glb','FluxCell_base_v001.glb','Railguns_SocketCover_base_v001.glb','MissileRack_SocketCover_base_v001.glb','m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb','environment_catalog.json','collision_path_qa.json','route_extension_manifest.json','route_extension_validation.json','m04_prism_gate_scene.glb','m04_prism_gate_batched.glb','m04_prism_gate_collisions.glb']){
  const src=join(root,'web',name), dst=join(out,name);
  if(existsSync(src))copyFileSync(src,dst);else if(existsSync(dst))unlinkSync(dst);
}
console.log('game/dist ready:', out);
for (const name of ['vanguard.glb', 'wayfinder.glb', 'foundry.glb', 'exploration.glb', 'THREE-LICENSE.txt', 'favicon.png']) {
  copyIfExists(join(root, 'web', name));
}
copyIfExists(join(root, 'assets', 'OFL.txt'));
