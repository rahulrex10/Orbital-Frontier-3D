import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {bindOrbitalScene} from './masswright-visual.mjs';import {makeRoute} from './masswright-traversal.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const load=async(n)=>{const b=await fs.readFile(new URL(n==='orbital_sample_scene.glb'?'../assets/'+n:'../../../../../web/'+n,import.meta.url));return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
const route=makeRoute(JSON.parse(await fs.readFile(new URL('../../../../../web/orbital_asset_manifest.json',import.meta.url),'utf8')));
const orig=bindOrbitalScene(await load('orbital_sample_scene.glb'),route),opt=bindOrbitalScene(await load('orbital_m11_mobile.glb'),route);
const collect=(w,source)=>{const map=new Map(),mats={};let prim=0,tris=0;w.scene.updateMatrixWorld(true);
 w.scene.traverseVisible(o=>{if(!o.isMesh)return;prim++;const v=o.geometry.attributes.position,n=o.geometry.attributes.normal,ix=o.geometry.index;const count=ix?.count??v.count;tris+=count/3;
 let key;if(source){let x=o;while(x&&!/^(Playable_Ledge_0[0-3]|Anchor_[12])$/.test(x.name))x=x.parent;const p=o.getWorldPosition(new T.Vector3());key=(x?.name??(p.z>8?'north':p.z>-11?'center':'south'))+'_'+o.material.name;}else key=o.name.replace(/^Batch_/,'');
 const normalMat=new T.Matrix3().getNormalMatrix(o.matrixWorld);const a=map.get(key)??[];map.set(key,a);
 for(let i=0;i<count;i++){const k=ix?ix.getX(i):i,p=new T.Vector3().fromBufferAttribute(v,k).applyMatrix4(o.matrixWorld),nn=new T.Vector3().fromBufferAttribute(n,k).applyNormalMatrix(normalMat);a.push(...p.toArray(),...nn.toArray());}
 const m=o.material;mats[m.name]=[...m.color.toArray(),...m.emissive.toArray(),m.emissiveIntensity,m.metalness,m.roughness,m.opacity,m.side,m.transparent];
 });return {map,mats,prim,tris};};
const a=collect(orig,true),b=collect(opt,false);assert.equal(a.tris,b.tris);assert.deepEqual([...a.map.keys()].sort(),[...b.map.keys()].sort());let maxPos=0,maxNormal=0,samples=0;
for(const [k,aa] of a.map){const bb=b.map.get(k);assert.equal(aa.length,bb.length,k);for(let i=0;i<aa.length;i++){const d=Math.abs(aa[i]-bb[i]);if(i%6<3)maxPos=Math.max(maxPos,d);else maxNormal=Math.max(maxNormal,d);}samples+=aa.length/6;}
assert(maxPos<0.0001);assert(maxNormal<0.0001);
for(const name of Object.keys(a.mats)){const av=a.mats[name],bv=b.mats[name];assert(bv);av.forEach((v,i)=>assert(typeof v==='boolean'?v===bv[i]:Math.abs(v-bv[i])<1e-6,name));}
for(const name of [...route.ledges.map(x=>x.visual),'Anchor_1','Anchor_2']){const x=orig.scene.getObjectByName(name),y=opt.scene.getObjectByName(name);assert(x&&y);assert(x.getWorldPosition(new T.Vector3()).distanceTo(y.getWorldPosition(new T.Vector3()))<1e-5);}
const report={status:'PASS',sourcePrimitives:a.prim,optimizedPrimitives:b.prim,triangles:a.tris,primitiveReduction:1-b.prim/a.prim,verticesCompared:samples,maxPositionErrorM:maxPos,maxNormalError:maxNormal,materialsCompared:Object.keys(a.mats).length,scope:'Original source visible subset only, identical ordered triangles and world normals, unchanged materials and exact original collision/actors. Node only; not measured fps.'};await fs.writeFile(new URL('batch-geometry.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(report);
