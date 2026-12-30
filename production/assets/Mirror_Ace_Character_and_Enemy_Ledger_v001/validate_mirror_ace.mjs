import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=new URL('./',import.meta.url);
const m=JSON.parse(await fs.readFile(new URL('character_manifest.json',base),'utf8')).characters.MirrorAce;
const bytes=await fs.readFile(new URL(m.file,base));
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
assert.equal(T.REVISION,'180');assert.equal(gltf.animations.length,1);assert.equal(gltf.animations[0].name,'Idle');assert.ok(Math.abs(gltf.animations[0].duration-2)<1e-4);
const meshes=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
const jointNames=new Set(meshes.flatMap(o=>o.skeleton.bones.map(b=>b.name)));
assert.equal(jointNames.size,23);for(const j of m.joints)assert.ok(jointNames.has(j.name));
let triangles=0;
for(const o of meshes){
 const weight=o.geometry.attributes.skinWeight,index=o.geometry.attributes.skinIndex;
 assert.ok(weight&&index);triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
 for(let i=0;i<weight.count;i++){
  const w=[weight.getX(i),weight.getY(i),weight.getZ(i),weight.getW(i)],ix=[index.getX(i),index.getY(i),index.getZ(i),index.getW(i)];
  assert.ok(w.every(v=>Number.isFinite(v)&&v>=0));assert.ok(Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-4);assert.ok(ix.every(v=>v>=0&&v<o.skeleton.bones.length));
 }
}
assert.equal(triangles,m.triangles);
const mix=new T.AnimationMixer(gltf.scene);mix.clipAction(gltf.animations[0]).play();
function positions(time){mix.setTime(time);gltf.scene.updateMatrixWorld(true);const out=[],v=new T.Vector3();for(const o of meshes){o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);assert.ok(v.toArray().every(Number.isFinite));out.push(v.clone());}}return out;}
const p=positions(0),q=positions(.5),r=positions(2);
const mid=Math.max(...p.map((v,i)=>v.distanceTo(q[i]))),loop=Math.max(...p.map((v,i)=>v.distanceTo(r[i])));
assert.ok(mid>.002);assert.ok(loop<1e-4);
const result={status:'pass',threeRevision:T.REVISION,triangles,joints:jointNames.size,skinnedPrimitives:meshes.length,clip:'Idle',seconds:2,evaluatedVertexCount:p.length,maxMidDisplacementM:mid,loopErrorM:loop,scope:'Actual exported GLB parse and AnimationMixer, no runtime integration, Android FPS or contact claim.'};
await fs.writeFile(new URL('mirror_three_loader_qa.json',base),JSON.stringify(result,null,2));console.log(result);
