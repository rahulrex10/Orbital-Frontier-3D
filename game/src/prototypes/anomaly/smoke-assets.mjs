import fs from 'node:fs/promises';import crypto from 'node:crypto';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const root=path.dirname(fileURLToPath(import.meta.url));const pkg=path.join(root,'vendor/package');
const T=await import('three');const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
const names=['relay_anomaly_visual.glb','anomaly_safe_boundary_markers.glb','Kestrel_base_v001.glb','Freighter_ArtBase_v001.glb','Shuttle_ArtBase_v001.glb'];let rows=[];
for(const name of names){
 const b=await fs.readFile(path.join(root,'assets',name));assert.equal(b.subarray(0,4).toString(),'glTF');assert.equal(b.readUInt32LE(8),b.length);
 const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);
 let tris=0,pr=0,n=0;g.scene.traverse(o=>{n++;if(o.isMesh){pr++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))}});
 assert.ok(tris>0&&pr>0);let dims=new T.Box3().setFromObject(g.scene,true).getSize(new T.Vector3()).toArray();assert.ok(dims.every(x=>x>0));
 rows.push({name,sha256:crypto.createHash('sha256').update(b).digest('hex'),triangles:tris,primitives:pr,nodes:n,dimensionsGLTFMeters:dims,animations:g.animations.map(a=>a.name)})
}
assert.equal(rows[0].triangles,11954);assert.equal(rows[0].animations.length,2);assert.equal(rows[1].triangles,1920);
let report={status:'PASS',revision:T.REVISION,scope:'Local real Three.js GLTFLoader parses exact five embedded GLBs, finite meshes, dimensions/animation names; no browser/WebGL renderer assertion',assets:rows};
await fs.mkdir(path.join(root,'qa'),{recursive:true});
await fs.writeFile(path.join(root,'qa','asset_loader_validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
