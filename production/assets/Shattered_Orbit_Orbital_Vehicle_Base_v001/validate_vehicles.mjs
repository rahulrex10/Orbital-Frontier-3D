import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const root=new URL('./',import.meta.url),loader=new GLTFLoader();
const parse=async name=>{
 const b=await fs.readFile(new URL(name,root)); const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 g.scene.updateMatrixWorld(true);return {g,size:b.length};
};
const man=JSON.parse(await fs.readFile(new URL('orbital_vehicle_manifest.json',root),'utf8'));
const v=new T.Vector3(),dims=box=>box.getSize(new T.Vector3()).toArray();
const stats=g=>{
 let tris=0,meshes=0,vertices=0,mats=new Set();
 g.scene.traverse(o=>{if(o.isMesh){meshes++;const ge=o.geometry;tris+=(ge.index?.count??ge.attributes.position.count)/3;vertices+=ge.attributes.position.count;mats.add(o.material.name);for(let k=0;k<ge.attributes.position.count;k++){assert([ge.attributes.position.getX(k),ge.attributes.position.getY(k),ge.attributes.position.getZ(k)].every(Number.isFinite));}}});
 const box=new T.Box3().setFromObject(g.scene,true);return {triangles:tris,primitiveInstances:meshes,vertices,materials:[...mats],box};
};
const out=[];
for(const a of man.vehicles){
 const {g,size}=await parse(a.file),st=stats(g),rr=g.scene.getObjectByName(a.root);
 assert(rr&&st.primitiveInstances>0);assert.equal(st.triangles,a.triangles);
 const d=dims(st.box);assert(d.every(Number.isFinite)&&d[0]<3.6&&d[0]>0);
 assert(st.box.min.y>=-.09);
 const d0=a.dimensions_xyz_m;assert(Math.abs(d[0]-d0[0])<.02&&Math.abs(d[1]-d0[2])<.02&&Math.abs(d[2]-d0[1])<.02);
 let maxAnchorDelta=0;
 for(const an of a.anchors_and_pivots){
  const o=g.scene.getObjectByName(an.node);assert(o,an.node);
  o.getWorldPosition(v);const [x,y,z]=an.xyz_m,delta=v.distanceTo(new T.Vector3(x,z,-y));maxAnchorDelta=Math.max(maxAnchorDelta,delta);
 }
 assert(maxAnchorDelta<.001);
 // Actual mutable pivot smoke: a mesh point must move under its specified pivot and root unaffected.
 const tested=[];
 for(const an of a.anchors_and_pivots.filter(x=>x.role.includes('pivot')||x.role.includes('rotation')||x.role.includes('hinge')||x.role.includes('spin')||x.role.includes('steering'))){
  const p=g.scene.getObjectByName(an.node);let mesh;p.traverse(o=>{if(!mesh&&o.isMesh)mesh=o});
  assert(mesh,'moving pivot lacks mesh: '+an.node);
  const vtx=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0);
  const point=mesh.localToWorld(vtx.clone()),pr=rr.getWorldPosition(new T.Vector3());
  const q=p.quaternion.clone();
  if(an.role.includes('local X'))p.rotateX(.37);else p.rotateY(.37);
  g.scene.updateMatrixWorld(true);const after=mesh.localToWorld(vtx.clone()),delta=point.distanceTo(after);
  assert(delta>.0005,'pivot did not visibly move mesh '+an.node);assert(pr.distanceTo(rr.getWorldPosition(new T.Vector3()))<1e-6);
  p.quaternion.copy(q);g.scene.updateMatrixWorld(true);
  tested.push({node:an.node,pointMovementM:delta});
 }
 const {g:cg,size:csize}=await parse(a.collision.file),cs=stats(cg);
 assert(cs.triangles>0&&cs.triangles<1000&&cs.primitiveInstances>=1);
 const cd=dims(cs.box);assert(cd[0]<3.6&&cd.every(Number.isFinite));
 const seatCount=a.anchors_and_pivots.filter(x=>x.role.includes('hip')).length;assert.equal(seatCount,a.seats);
 out.push({name:a.name,mission:a.mission,file:a.file,bytes:size,triangles:st.triangles,primitiveInstances:st.primitiveInstances,vertices:st.vertices,materialCount:st.materials.length,dimensionsXYZ_glTF_m:d,groundY:st.box.min.y,nominalLaneWidthM:3.6,lateralLaneClearanceM:3.6-d[0],anchorsAndPivots:a.anchors_and_pivots.length,maxAnchorDeltaM:maxAnchorDelta,testedMovablePivots:tested,seatCount,collision:{file:a.collision.file,bytes:csize,triangles:cs.triangles,dimensionsXYZ_glTF_m:cd}});
}
const report={status:'pass',threeRevision:T.REVISION,results:out,method:'real GLTFLoader parsing, geometry and anchor bounds, independent actual pivot world-point movement, seat count and collision checks',limitations:'Asset-only test; no game vehicle controllers, track suspension/traction, boarding, Android FPS or ramp motion tested in runtime.'};
await fs.writeFile(new URL('orbital_vehicle_validation.json',root),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
