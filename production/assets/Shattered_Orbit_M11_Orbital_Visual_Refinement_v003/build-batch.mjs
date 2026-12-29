import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {GLTFExporter} from './vendor/package/examples/jsm/exporters/GLTFExporter.js';
import {mergeGeometries} from './vendor/package/examples/jsm/utils/BufferGeometryUtils.js';
import {bindOrbitalScene} from './masswright-visual.mjs';
import {makeRoute} from './masswright-traversal.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
class FR{readAsArrayBuffer(b){b.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}}
globalThis.FileReader=FR;
const load=async(n)=>{const b=await fs.readFile(n);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
const manifest=JSON.parse(await fs.readFile('assets/orbital_asset_manifest.json','utf8')),route=makeRoute(manifest);
const gltf=await load('assets/orbital_sample_scene.glb'),world=bindOrbitalScene(gltf,route);world.scene.updateMatrixWorld(true);
const root=new T.Group();root.name='M11_Optimized_Static';
const kept=new Map(),groups=new Map();
const fixed=[...route.ledges.map(x=>x.visual),'Anchor_1','Anchor_2',...world.hiddenBridges];
for(const name of fixed){const orig=world.scene.getObjectByName(name);assert(orig);const o=new T.Group();o.name=name;o.matrix.copy(orig.matrixWorld);o.matrix.decompose(o.position,o.quaternion,o.scale);o.userData={...orig.userData};root.add(o);kept.set(name,o);}
root.updateMatrixWorld(true);
function anchor(o){while(o){if(kept.has(o.name))return kept.get(o.name);o=o.parent;}return null;}
world.scene.traverseVisible(o=>{
 if(!o.isMesh)return;assert(!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.material.transparent);assert(!o.material.map);
 const keep=anchor(o), p=o.getWorldPosition(new T.Vector3()), region=keep?keep.name:(p.z>8?'north':p.z>-11?'center':'south');
 const key=region+'|'+o.material.name;
 if(!groups.has(key))groups.set(key,{key,keep,mat:o.material,parts:[]});
 const tr=o.matrixWorld.clone();if(keep)tr.premultiply(keep.matrixWorld.clone().invert());
 const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(tr);groups.get(key).parts.push(g);
});
for(const a of groups.values()){const g=mergeGeometries(a.parts);assert(g,a.key);g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,a.mat);m.name='Batch_'+a.key.replace('|','_');(a.keep||root).add(m);a.parts.forEach(g=>g.dispose());}
const exporter=new GLTFExporter(), out=await exporter.parseAsync(root,{binary:true,onlyVisible:true});await fs.writeFile('assets/orbital_m11_mobile.glb',Buffer.from(out));
console.log('saved',groups.size,'batches',out.byteLength,'bytes');
