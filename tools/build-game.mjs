// Build the standalone third-person game into game/dist/ (single bundle + assets).
// Output is fully self-contained: index.html, bundle.js, style.css, barlow.ttf, frontier.glb
import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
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
copyFileSync(join(root, 'game', 'index.html'), join(out, 'index.html'));
copyFileSync(join(root, 'game', 'style.css'), join(out, 'style.css'));
if (existsSync(join(root, 'assets', 'barlow.ttf'))) copyFileSync(join(root, 'assets', 'barlow.ttf'), join(out, 'barlow.ttf'));
const glb = join(root, 'web', 'frontier.glb');
if (existsSync(glb)) copyFileSync(glb, join(out, 'frontier.glb'));
const glb2 = join(root, 'web', 'frontier-v2.glb');
if (existsSync(glb2)) copyFileSync(glb2, join(out, 'frontier-v2.glb'));
console.log('game/dist ready:', out);
