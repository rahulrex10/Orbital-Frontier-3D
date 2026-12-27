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
let html=readFileSync(join(root,'game','index.html'),'utf8');
const avatar=join(root,'web','verrin.glb');
const built=join(out,'verrin.glb');
if(existsSync(avatar)){
  copyFileSync(avatar,built);
  html=html.replace('</head>','<meta name="verrin" content="verrin.glb"></head>');
}else if(existsSync(built))unlinkSync(built);
writeFileSync(join(out,'index.html'),html);
for(const file of ['draco_wasm_wrapper.js','draco_decoder.wasm']){
  copyFileSync(join(root,'node_modules/three/examples/jsm/libs/draco/gltf',file),join(out,file));
}
copyFileSync(join(root,'web/DRACO-LICENSE.txt'),join(out,'DRACO-LICENSE.txt'));
copyFileSync(join(root, 'game', 'style.css'), join(out, 'style.css'));
if (existsSync(join(root, 'assets', 'barlow.ttf'))) copyFileSync(join(root, 'assets', 'barlow.ttf'), join(out, 'barlow.ttf'));
// Meshoptimizer pack (web/frontier-opt.glb) preferred when generated —
// the game loader also decodes EXT_meshopt_compression transparently.
const glbOpt = join(root, 'web', 'frontier-opt.glb');
const glb = join(root, 'web', 'frontier.glb');
if (existsSync(glbOpt)) copyFileSync(glbOpt, join(out, 'frontier-opt.glb'));
else if (existsSync(glb)) copyFileSync(glb, join(out, 'frontier.glb'));
const glb2 = join(root, 'web', 'frontier-v2.glb');
if (existsSync(glb2)) copyFileSync(glb2, join(out, 'frontier-v2.glb'));
console.log('game/dist ready:', out);
for (const name of ['vanguard.glb','wayfinder.glb','foundry.glb','THREE-LICENSE.txt','favicon.png']) {
  copyFileSync(join(root,'web',name),join(out,name));
}
copyFileSync(join(root,'assets','OFL.txt'),join(out,'OFL.txt'));
