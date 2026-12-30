import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const ROOT=path.dirname(fileURLToPath(import.meta.url)),pkg=process.env.THREE_PACKAGE||path.resolve(ROOT,'../m02_preview/vendor/package');const T=await import(pathToFileURL(path.join(pkg,'build/three.module.js')));const {GLTFLoader}=await import(pathToFileURL(path.join(pkg,'examples/jsm/loaders/GLTFLoader.js')));
async function load(file){let b=await fs.readFile(path.join(ROOT,file));assert.equal(b.subarray(0,4).toString(),'glTF');assert.equal(b.readUInt32LE(8),b.length);let g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);return g}
const data=JSON.parse(await fs.readFile(path.join(ROOT,'large_fleet_manifest.json'),'utf8'));let rows=[];
for(const a of data.assets){
 let [visual,col]=await Promise.all([load(a.visual_file),load(a.collision_file)]);let o=visual.scene.getObjectByName(a.name+'_ArtBase_v001');assert.ok(o);assert.equal(o.userData.stock_template_name,a.name);let primitives=0,tris=0,verts=0;
 visual.scene.traverse(n=>{if(n.isMesh){primitives++;tris+=(n.geometry.index?.count||n.geometry.attributes.position.count)/3;verts+=n.geometry.attributes.position.count;assert.ok(n.geometry.attributes.position.array.every(Number.isFinite));assert.ok(n.geometry.attributes.normal.array.every(Number.isFinite));}})
 assert.equal(tris,a.new_triangles);assert.equal(primitives,a.material_primitives);
 const box=new T.Box3().setFromObject(visual.scene,true),cb=new T.Box3().setFromObject(col.scene,true);
 // Three.js Box3 default includes mesh data, not empty attachment positions.
 const dim=box.getSize(new T.Vector3()).toArray(),cd=cb.getSize(new T.Vector3()).toArray();const err=dim.map((x,i)=>Math.abs(x-a.stock_manifest_glTF_XYZ_m[i]));assert.ok(err.every(x=>x<.002));assert.ok(cd.every((x,i)=>Math.abs(x-dim[i])<.002));assert.ok(box.getCenter(new T.Vector3()).length()<.002);
 let sockets=[];
 for(const s of a.sockets){const e=visual.scene.getObjectByName(s.name);assert.ok(e);const p=e.getWorldPosition(new T.Vector3());const diff=p.distanceTo(new T.Vector3(...s.local_gltf_xyz_m));assert.ok(diff<.002);sockets.push({name:s.name,restErrorMeters:diff});}
 assert.equal(visual.animations.length,0);
 rows.push({status:'PASS',name:a.name,triangles:tris,renderablePrimitives:primitives,verticesChecked:verts,actualGLTFDimensionsMeters:dim,stockErrorMeters:err,collisionDimensionsMeters:cd,sockets});
}
await fs.writeFile(path.join(ROOT,'threejs_validation.json'),JSON.stringify({status:'PASS',engineRevision:T.REVISION,scope:'actual GLTFLoader geometry, finite attributes, source dimensions, centered pivot and anchor coordinates, separate coarse proxy checks; not a game, collision solver or performance benchmark',assets:rows},null,2)+'\n');console.log(JSON.stringify(rows,null,2));
