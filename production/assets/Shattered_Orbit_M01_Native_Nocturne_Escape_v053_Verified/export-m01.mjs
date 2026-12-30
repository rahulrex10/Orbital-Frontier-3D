import fs from 'node:fs/promises';
import * as T from './source/node_modules/three/build/three.module.js';
import {GLTFLoader} from './source/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {GLTFExporter} from './source/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import {loadM01ChapterAssets,createM01NocturneDistrict} from './source/game/src/m01ChapterWorld.js';
import {MISSIONS} from './source/game/src/story.js';
import {webcrypto} from 'node:crypto';
globalThis.FileReader=class{
 readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();})}
 readAsDataURL(b){b.arrayBuffer().then(v=>{this.result='data:'+b.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.();})}
};
const b=await loadM01ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile('./source/web/'+n),signal:new AbortController().signal,subtle:webcrypto.subtle});
const s=new T.Scene(),w=createM01NocturneDistrict(s,b,{});w.setGravPads(MISSIONS[0].gravPads);
let tris=0,prims=0,geos=new Set(),mats=new Set();
w.group.traverse(o=>{if(o.isMesh){prims++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;geos.add(o.geometry);mats.add(o.material);}});
console.log(JSON.stringify({...w.stats,triangles:tris,renderPrimitives:prims,uniqueGeometries:geos.size,uniqueMaterials:mats.size,marks:w.spawnPoints(6,18,46,[[0,11]])},null,2));
const glb=await new GLTFExporter().parseAsync(s,{binary:true});await fs.writeFile('./M01_actual_native_geometry.glb',Buffer.from(glb));
