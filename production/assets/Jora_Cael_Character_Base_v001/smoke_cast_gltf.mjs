// Uses the actual Three.js 0.180 GLTFLoader from the existing M02 validation kit.
import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('./',import.meta.url),loader=new GLTFLoader();
const parse=async file=>{
 const b=await fs.readFile(new URL(file,root));
 const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 g.scene.updateMatrixWorld(true);
 return {g,size:b.length};
};
const manifest=JSON.parse(await fs.readFile(new URL('jora_cael_character_manifest.json',root),'utf8'));
assert.equal(T.REVISION,'180');
const data=[];
for (const c of manifest.characters){
 const {g,size}=await parse(c.file);
 const meshes=[],bones=new Set(),allMeshes=[];
 g.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);if(o.isBone)bones.add(o.name);if(o.isMesh)allMeshes.push(o)});
 assert(meshes.length>0);assert.equal(meshes.length,allMeshes.length);
 for(const name of c.bones)assert(bones.has(name),'missing bone '+name);
 for(const name of ['Hips','Head','HandL','HandR','FootL','FootR'])assert(bones.has(name));
 assert.equal(bones.size,c.bone_count);assert.equal(g.animations.length,1);
 const clip=g.animations[0];assert.equal(clip.name,'Idle');assert(Math.abs(clip.duration-2)<.034);
 let triangles=0,vertices=0,maxWeightErr=0,maxJoint=0;
 for(const m of meshes){
  const geom=m.geometry,w=geom.attributes.skinWeight,i=geom.attributes.skinIndex;
  assert(w&&i&&w.count===geom.attributes.position.count&&i.count===w.count);
  assert.equal(m.skeleton.bones.length,c.bone_count);
  for(let k=0;k<w.count;k++){
   const sum=w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k);
   maxWeightErr=Math.max(maxWeightErr,Math.abs(sum-1));
   maxJoint=Math.max(maxJoint,i.getX(k),i.getY(k),i.getZ(k),i.getW(k));
  }
  assert.equal(w.count,i.count);
  triangles+=(geom.index?.count??geom.attributes.position.count)/3;
  vertices+=w.count;
 }
 assert(maxWeightErr<.003);assert(maxJoint<c.bone_count);assert.equal(triangles,c.triangles);
 const mx=new T.AnimationMixer(g.scene);const action=mx.clipAction(clip).setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 function sample(t){
  mx.setTime(t);g.scene.updateMatrixWorld(true);
  const arr=[];for(const m of meshes){m.skeleton.update();for(let i=0;i<m.geometry.attributes.position.count;i++){const p=new T.Vector3();m.getVertexPosition(i,p);p.applyMatrix4(m.matrixWorld);assert(p.toArray().every(Number.isFinite));arr.push(p)}}
  return arr;
 }
 const A=sample(0), B=sample(clip.duration/2), C=sample(clip.duration);
 let moved=0,maxDelta=0,maxClosure=0,minY=Infinity,maxY=-Infinity;
 for(let i=0;i<A.length;i++){
  const d=A[i].distanceTo(B[i]);if(d>1e-5)moved++;maxDelta=Math.max(maxDelta,d);maxClosure=Math.max(maxClosure,A[i].distanceTo(C[i]));minY=Math.min(minY,A[i].y);maxY=Math.max(maxY,A[i].y);
 }
 assert(moved>0&&maxDelta>.002);assert(maxClosure<.001);
 assert(Math.abs(maxY-c.height_m)<.01&&minY>=-.005&&minY<.02);
 const {g:p,size:ps}=await parse(c.collision.file);
 const box=new T.Box3().setFromObject(p.scene,true),dims=box.getSize(new T.Vector3());
 assert(Math.abs(dims.y-c.height_m)<.01&&Math.abs(dims.x-2*c.collision.radius_m)<.01);
 data.push({name:c.name,file:c.file,bytes:size,bones:bones.size,skinnedPrimitiveInstances:meshes.length,verticesAfterMaterialSplit:vertices,triangles,maxWeightSumError:maxWeightErr,maxJointIndex:maxJoint,idle:{name:clip.name,duration:clip.duration,tracks:clip.tracks.length,movedVertices:moved,maxMidpointDeformationM:maxDelta,closureErrorM:maxClosure},heightM:maxY-minY,collision:{bytes:ps,dimsXYZM:dims.toArray()}});
}
const report={status:'pass',threeRevision:T.REVISION,method:'real GLTFLoader.parseAsync and AnimationMixer + actual SkinnedMesh.getVertexPosition',characters:data,limitations:'Asset-only load and skeletal deformation, not actual in-game shot/retarget, locomotion, face rig, physics, Android rendering or device FPS'};
await fs.writeFile(new URL('jora_cael_gltf_smoke.json',root),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
