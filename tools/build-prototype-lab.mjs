// Dev-only local lab. Copies whitelisted standalone HTML/controllers and user-owned project assets.
// No browser dependencies beyond pinned repo Three.js; no external provider or network request.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,cpSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'game/dist/lab'),proto=join(root,'game/src/prototypes');mkdirSync(out,{recursive:true});
const specs={docking:['index.html','preview.mjs','docking_state.mjs','assets'],anomaly:['index.html','preview.mjs','anomaly-flight.mjs','assets'],masswright:['index.html','demo.mjs','masswright-traversal.mjs','masswright-visual.mjs','assets'],vehicle:['index.html','demo.mjs','vehicle-controls.mjs','vehicle-visual.mjs','assets'],encounter:['index.html','encounter_state.mjs'],shelter:['preview.html','shelter_dam.mjs','asset_bindings.mjs','preview_art'],mission:['mission_state.mjs','mission_catalog.mjs']};
copyFileSync(join(root,'game/lab/index.html'),join(out,'index.html'));
for(const [d,files] of Object.entries(specs)){
 const dest=join(out,d);mkdirSync(dest,{recursive:true});for(const f of files){const src=join(proto,d,f),target=join(dest,f);if(!existsSync(src))throw Error('missing lab input '+src);if(f.endsWith('.html')||f.endsWith('.mjs')){let s=readFileSync(src,'utf8').replaceAll('./vendor/package/','../vendor/package/');if(d==='shelter'&&f==='preview.html')s=s.replaceAll("'./mission_state.mjs'","'../mission/mission_state.mjs'");writeFileSync(target,s);}else cpSync(src,target,{recursive:true});}
}
const vendor=join(out,'vendor/package'),three=join(root,'node_modules/three');for(const f of ['build/three.module.js','build/three.core.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/utils/BufferGeometryUtils.js','LICENSE']){const x=join(vendor,f);mkdirSync(dirname(x),{recursive:true});copyFileSync(join(three,f),x);}
const manifest={schema:'shattered-orbit-dev-lab-v002',scope:'standalone local prototypes; no campaign save or rewards, browser/Android not verified',three:'0.180.0',pages:Object.keys(specs).filter(k=>k!=='mission'),runtime:'opt-in separate build; ordinary build removes lab directory'};writeFileSync(join(out,'lab-manifest.json'),JSON.stringify(manifest,null,2));console.log('local dev lab built:',out,manifest.pages);
