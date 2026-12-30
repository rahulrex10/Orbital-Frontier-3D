// Official Three.js r180 loader and animation mixer smoke check (no renderer/GPU).
// Reuses pinned open-source package from earlier environment stage; no external requests.
import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=new URL('./',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('sovereign_asset_manifest.json',base),'utf8'));
const gltf=async n=>{const bytes=await fs.readFile(new URL(n,base));return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');}
const scene=await gltf('Harmonic_Sovereign_Base.glb'), col=await gltf('Harmonic_Sovereign_Collision.glb');
assert.equal(T.REVISION,'180');assert.equal(scene.animations.length,1);
assert.equal(scene.animations[0].name,'Sovereign_Resonance_Base_3s');assert.ok(Math.abs(scene.animations[0].duration-3)<2e-4);
const meshes=[];scene.scene.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
assert.ok(meshes.length>0);
const tri=meshes.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);
assert.equal(tri,manifest.counts.Harmonic_Sovereign_Body.triangles+manifest.counts.Harmonic_Sovereign_Optional_Voice_Fragments.triangles);
const jointNames=new Set(meshes.flatMap(m=>m.skeleton.bones.map(b=>b.name)));for(const j of manifest.joints)assert.ok(jointNames.has(j.name),'missing '+j.name);
for(const m of meshes){
 const weight=m.geometry.attributes.skinWeight,index=m.geometry.attributes.skinIndex;
 assert.ok(weight&&index);for(let i=0;i<weight.count;i++){const values=[weight.getX(i),weight.getY(i),weight.getZ(i),weight.getW(i)];assert.ok(values.every(Number.isFinite));assert.ok(Math.abs(values.reduce((a,b)=>a+b,0)-1)<1e-4);assert.ok(Math.max(...values)>.999);for(const k of [index.getX(i),index.getY(i),index.getZ(i),index.getW(i)])assert.ok(k>=0&&k<m.skeleton.bones.length);}
}
const mixer=new T.AnimationMixer(scene.scene);mixer.clipAction(scene.animations[0]).play();
function positions(t){
 mixer.setTime(t);scene.scene.updateMatrixWorld(true);for(const m of meshes)m.skeleton.update();
 const out=[];const v=new T.Vector3();
 for(const m of meshes){
  if(m.name.includes('Optional_Voice_Fragments')||m.parent?.name.includes('Optional_Voice_Fragments'))continue;
  for(let i=0;i<m.geometry.attributes.position.count;i++){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z));out.push(v.clone());}
 }
 return out;
}
const a=positions(0),b=positions(1.5),end=positions(3);
assert.equal(a.length,b.length);assert.equal(a.length,end.length);
let move=0,loop=0;for(let i=0;i<a.length;i++){move=Math.max(move,a[i].distanceTo(b[i]));loop=Math.max(loop,a[i].distanceTo(end[i]));}
assert.ok(move>.02,'no actual loaded vertex deformation');assert.ok(loop<.001,'loop error '+loop);
col.scene.updateMatrixWorld(true);
const box=new T.Box3().setFromObject(col.scene,true),size=box.getSize(new T.Vector3());
assert.ok(size.distanceTo(new T.Vector3(4,5,4))<1e-3);
const colCount=[];col.scene.traverse(m=>{if(m.isMesh)colCount.push(m)});
assert.equal(colCount.length,1);assert.equal(colCount[0].name,'COL_Harmonic_Sovereign_Capsule');
const r={status:'pass',engineRevision:T.REVISION,source:'Official local pinned GLTFLoader r180 parseAsync actual exported GLBs; AnimationMixer evaluated actual skinned vertices at 0/1.5/3 sec',skinnedPrimitives:meshes.length,joints:jointNames.size,triangles:tri,clip:scene.animations[0].name,seconds:scene.animations[0].duration,evaluatedVertexCount:a.length,maxMidDisplacementM:move,loopErrorM:loop,colliderBoundsM:size.toArray(),modelBoundsMinM:box.min.toArray(),scope:'No renderer, no game integration/controller, no APK or Android FPS.'};
await fs.writeFile(new URL('sovereign_three_loader_qa.json',base),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
