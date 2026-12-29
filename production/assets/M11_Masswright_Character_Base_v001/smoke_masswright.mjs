// Reproducible Three.js r180 loader + actual skin deformation test.
// Set THREE_PACKAGE to absolute path of official three@0.180.0 package when relocating.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const vendor=process.env.THREE_PACKAGE || path.resolve(ROOT,'../m02_preview/vendor/package');
const T=await import(pathToFileURL(path.join(vendor,'build/three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(path.join(vendor,'examples/jsm/loaders/GLTFLoader.js')));
const loader=new GLTFLoader();
const manifest=JSON.parse(await fs.readFile(path.join(ROOT,'masswright_character_manifest.json'),'utf8'));
const load=async (filename)=>{
 const bytes=await fs.readFile(path.join(ROOT,filename));
 assert.equal(bytes.subarray(0,4).toString(),'glTF');
 assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 gltf.scene.updateMatrixWorld(true);return gltf;
};
const [skin,stones,collision]=await Promise.all(['masswright_character_base.glb','masswright_orbit_stones.glb','masswright_collision_capsule.glb'].map(load));
let meshes=[];skin.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
assert.ok(meshes.length>0);const skeleton=meshes[0].skeleton;
assert.equal(skeleton.bones.length,59);
assert.equal(skeleton.boneInverses.length,59);
for(const b of manifest.joint_map){
 const bone=skeleton.bones.find(o=>o.name===b.name);assert.ok(bone,'missing bone '+b.name);
 if(b.parent)assert.equal(bone.parent.name,b.parent,'parent mismatch '+b.name);
}
const sockets=[];
for(const s of manifest.sockets){
 const o=skin.scene.getObjectByName(s.name);assert.ok(o,'missing socket '+s.name);
 assert.equal(o.parent.name,s.bone,'socket parent mismatch '+s.name);
 const c=o.getWorldPosition(new T.Vector3());const dist=c.distanceTo(new T.Vector3(...s.rest_gltf_xyz_m));sockets.push({name:s.name,parent:o.parent.name,rest_error_m:dist});
 assert.ok(dist<.005,'socket rest transform error '+s.name+' '+dist);
}
assert.equal(skin.animations.length,2);assert.ok(skin.animations.some(x=>x.name==='Idle'));assert.ok(skin.animations.some(x=>x.name==='FieldGesture'));
const mixer=new T.AnimationMixer(skin.scene);
const clip=T.AnimationClip.findByName(skin.animations,'FieldGesture');const action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
mixer.setTime(0);skin.scene.updateMatrixWorld(true);
const bones=['HandL','HandR','FootL','FootR','Silk4'];
const points=()=>Object.fromEntries(bones.map(n=>[n,skeleton.bones.find(b=>b.name===n).getWorldPosition(new T.Vector3())]));
const boneStart=points();
let influenceCount=0,triangles=0,maxWeightError=0,verticesChecked=0,meshSamples=[];
for(const m of meshes){
 assert.equal(m.skeleton.bones.length,59);
 m.skeleton.update();
 const pos=m.geometry.attributes.position; const joint=m.geometry.attributes.skinIndex; const weight=m.geometry.attributes.skinWeight;
 assert.ok(pos&&joint&&weight,'requires skinned position/index/weight attributes');assert.equal(pos.count,weight.count);assert.equal(pos.count,joint.count);
 const v=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  let sum=0;
  for(let j=0;j<4;j++){const a=weight.getComponent(i,j);const b=joint.getComponent(i,j);assert.ok(Number.isFinite(a));assert.ok(b>=0&&b<59);sum+=a;if(a>1e-5)influenceCount++;}
  maxWeightError=Math.max(maxWeightError,Math.abs(sum-1));assert.ok(Math.abs(sum-1)<.001);verticesChecked++;
  if(i%Math.ceil(pos.count/100)===0){v.fromBufferAttribute(pos,i);m.applyBoneTransform(i,v);meshSamples.push([m,i,v.clone()]);}
 }
 triangles+=(m.geometry.index?.count||pos.count)/3;
}
mixer.setTime(27/30);skin.scene.updateMatrixWorld(true);for(const m of meshes)m.skeleton.update();
const boneEnd=points();const moved=Object.fromEntries(bones.map(n=>[n,boneStart[n].distanceTo(boneEnd[n])]));
assert.ok(moved.HandL>.25 && moved.HandR>.25);assert.ok(moved.FootL<.005&&moved.FootR<.005);
let movedSkin=0,maxSkinMove=0;
for(const [m,i,a] of meshSamples){const v=new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,i);m.applyBoneTransform(i,v);assert.ok(v.toArray().every(Number.isFinite));const d=v.distanceTo(a);if(d>.005)movedSkin++;maxSkinMove=Math.max(maxSkinMove,d);}
assert.ok(movedSkin>100,'gesture did not deform enough sampled geometry');
let stoneNames=[];stones.scene.traverse(o=>{if(o.userData?.asset_id)stoneNames.push(o.name)});assert.equal(new Set(stoneNames).size,5);
const cb=new T.Box3().setFromObject(collision.scene,true);const dims=cb.getSize(new T.Vector3()).toArray();assert.ok(dims[1]>2.2&&dims[1]<2.4);
const report={status:'PASS',engine_revision:T.REVISION,scope:'Standalone real GLTFLoader and AnimationMixer/skin vertex test; not game integration or visual/render/Android FPS check',skinned_primitives:meshes.length,bones:skeleton.bones.length,triangles,vertices_checked:verticesChecked,maxWeightError,nonzeroInfluences:influenceCount,sockets,clips:skin.animations.map(a=>({name:a.name,duration_seconds:a.duration,tracks:a.tracks.length})),boneMovementMeters:moved,skin_samples:meshSamples.length,movedSkinSamples:movedSkin,maxSkinMoveMeters:maxSkinMove,stoneNames,collisionDimensionsGLTFMeters:dims};
await fs.writeFile(path.join(ROOT,'masswright_threejs_validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
