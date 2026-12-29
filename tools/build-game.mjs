// Build the standalone third-person game into game/dist/ (single bundle + assets).
// Output is fully self-contained: index.html, bundle.js, style.css, barlow.ttf, frontier.glb
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, unlinkSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'game', 'dist');
mkdirSync(out, { recursive: true });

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
copyFileSync(join(root, 'game', 'style.css'), join(out, 'style.css'));
if (existsSync(join(root, 'assets', 'barlow.ttf'))) copyFileSync(join(root, 'assets', 'barlow.ttf'), join(out, 'barlow.ttf'));
// Meshoptimizer pack (web/frontier-opt.glb) preferred when generated —
// the game loader also decodes EXT_meshopt_compression transparently.
const glbOpt = join(root, 'web', 'frontier-opt.glb');
const glb = join(root, 'web', 'frontier.glb');
if (existsSync(glbOpt)) copyFileSync(glbOpt, join(out, 'frontier-opt.glb'));
else if (existsSync(glb)) copyFileSync(glb, join(out, 'frontier.glb'));
else console.warn('build-game: no frontier pack (frontier-opt.glb / frontier.glb) — procedural scenery only');
copyIfExists(join(root, 'web', 'frontier-v2.glb'));
console.log('game/dist ready:', out);
for (const name of ['vanguard.glb', 'wayfinder.glb', 'foundry.glb', 'exploration.glb', 'THREE-LICENSE.txt', 'favicon.png']) {
  copyIfExists(join(root, 'web', name));
}
copyIfExists(join(root, 'assets', 'OFL.txt'));
