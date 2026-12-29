import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const vendor=process.env.THREE_PACKAGE||path.resolve(ROOT,'../m02_preview/vendor/package');
const T=await import(pathToFileURL(path.join(vendor,'build/three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(path.join(vendor,'examples/jsm/loaders/GLTFLoader.js')));
async function load(file){const b=await fs.readFile(path.join(ROOT,file));assert.equal(b.subarray(0,4).toString(),'glTF');assert.equal(b.readUInt32LE(8),b.length);let g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);return g;}
let reports=[];
for(const [file,m] of [['guardian_base.glb','guardian'],['gate_sentinel_variant.glb','guardian'],['choir_base.glb','choir']]){
 let manifest=JSON.parse(await fs.readFile(path.join(ROOT,m+'_manifest.json'),'utf8'));let g=await load(file), meshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});assert.ok(meshes.length);
 const skel=meshes[0].skeleton;assert.equal(skel.bones.length,manifest.joint_map.length);
 for(const b of manifest.joint_map){const j=skel.bones.find(x=>x.name===b.name);assert.ok(j);if(b.parent)assert.equal(j.parent.name,b.parent);let p=j.getWorldPosition(new T.Vector3());assert.ok(p.distanceTo(new T.Vector3(...b.rest_xyz_gltf))<.005);}
 assert.deepEqual(g.animations.map(a=>a.name).sort(),['Idle','Tell']);
 let mixer=new T.AnimationMixer(g.scene);mixer.clipAction(T.AnimationClip.findByName(g.animations,'Tell')).play();mixer.setTime(0);g.scene.updateMatrixWorld(true);
 let samples=[],verts=0,triangles=0,weightError=0;for(const o of meshes){o.skeleton.update();let pos=o.geometry.attributes.position,w=o.geometry.attributes.skinWeight,j=o.geometry.attributes.skinIndex;assert.ok(pos&&w&&j);assert.equal(pos.count,w.count);assert.equal(pos.count,j.count);
 for(let i=0;i<pos.count;i++){let sum=0;for(let k=0;k<4;k++){assert.ok(j.getComponent(i,k)<skel.bones.length);assert.ok(Number.isFinite(w.getComponent(i,k)));sum+=w.getComponent(i,k);}weightError=Math.max(weightError,Math.abs(sum-1));assert.ok(Math.abs(sum-1)<.001);let p=new T.Vector3().fromBufferAttribute(pos,i);o.applyBoneTransform(i,p);samples.push([o,i,p]);}
 verts+=pos.count;triangles+=(o.geometry.index?.count||pos.count)/3;}
 mixer.setTime(29/30);g.scene.updateMatrixWorld(true);for(const o of meshes)o.skeleton.update();
 let moved=0,maxMove=0;for(const [o,i,p] of samples){let v=new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,i);o.applyBoneTransform(i,v);assert.ok(v.toArray().every(Number.isFinite));let d=p.distanceTo(v);if(d>.005)moved++;maxMove=Math.max(maxMove,d);}
 assert.ok(moved>100);let collision=await load(m+'_collision.glb');let box=new T.Box3().setFromObject(collision.scene);let dims=box.getSize(new T.Vector3()).toArray();assert.ok(dims[1]>3.2);reports.push({file,pass:true,triangles,skinned_primitives:meshes.length,bones:skel.bones.length,vertices_checked:verts,maxWeightError:weightError,movedVertices:moved,maxMoveMeters:maxMove,collisionDimsMeters:dims,clips:g.animations.map(a=>({name:a.name,seconds:a.duration,tracks:a.tracks.length}))});
}
await fs.writeFile(path.join(ROOT,'threejs_validation.json'),JSON.stringify({status:'PASS',revision:T.REVISION,scope:'Standalone actual Three.js GLTFLoader/AnimationMixer and skin transforms; no game integration or device performance claim.',reports},null,2)+'\n');console.log(JSON.stringify(reports,null,2));
