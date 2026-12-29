import * as T from '../m02_preview/vendor/package/build/three.module.js';
import {GLTFLoader} from '../m02_preview/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const root=new URL('./',import.meta.url),out={};assert.equal(T.REVISION,'180');
async function load(n){let b=await fs.readFile(new URL(n,root));return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
for(const n of ['Aegis_One','Null_Veil_Carrier']){
 const m=JSON.parse(await fs.readFile(new URL(n+'_manifest.json',root)));
 const g=await load(m.files.model),c=await load(m.files.collision);
 assert.equal(g.animations.length,1);assert.equal(g.animations[0].name,m.animation.name);assert.ok(Math.abs(g.animations[0].duration-2)<1e-4);
 const meshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});assert.ok(meshes.length>1);
 const jn=new Set(meshes.flatMap(x=>x.skeleton.bones.map(b=>b.name)));assert.equal(jn.size,m.joints.length);for(const j of m.joints)assert.ok(jn.has(j.name));
 let tris=0;for(const o of meshes){const w=o.geometry.attributes.skinWeight,ix=o.geometry.attributes.skinIndex;assert.ok(w&&ix);tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;for(let i=0;i<w.count;i++){const v=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];assert.ok(v.every(x=>Number.isFinite(x)&&x>=0)&&Math.abs(v.reduce((a,b)=>a+b,0)-1)<1e-5&&Math.max(...v)>.999);for(const q of [ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)])assert.ok(q>=0&&q<o.skeleton.bones.length);}}
 assert.equal(tris,Object.entries(m.counts).filter(([k])=>!k.startsWith('COL_')).reduce((a,[k,v])=>a+v.triangles,0));
 const mixer=new T.AnimationMixer(g.scene);mixer.clipAction(g.animations[0]).play();
 function sample(t){mixer.setTime(t);g.scene.updateMatrixWorld(true);const v=new T.Vector3(),res={body:[],optional:[]};for(const o of meshes){o.skeleton.update();const key=o.name.includes('Optional')||o.parent?.name.includes('Optional')?'optional':'body';for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);assert.ok(v.toArray().every(Number.isFinite));res[key].push(v.clone());}}return res;}
 const a=sample(0),b=sample(1),d=sample(2),stats={};for(const k of ['body','optional']){assert.ok(a[k].length>0);const mid=Math.max(...a[k].map((v,i)=>v.distanceTo(b[k][i]))),loop=Math.max(...a[k].map((v,i)=>v.distanceTo(d[k][i])));assert.ok(mid>.02&&loop<1e-4);stats[k]={vertices:a[k].length,maxMidDisplacementM:mid,loopErrorM:loop};}
 c.scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(c.scene,true),size=box.getSize(new T.Vector3());assert.ok(size.distanceTo(new T.Vector3(m.collider.radius_m*2,m.collider.height_m,m.collider.radius_m*2))<1e-4);assert.ok(Math.abs(box.min.y-m.collider.base_y_m)<1e-4);
 out[n]={status:'pass',triangles:tris,skinnedPrimitives:meshes.length,joints:jn.size,clip:g.animations[0].name,seconds:g.animations[0].duration,stats,colliderBoundsM:size.toArray(),colliderMinY:box.min.y};
}
await fs.writeFile(new URL('entities_three_loader_qa.json',root),JSON.stringify({status:'pass',threeRevision:T.REVISION,models:out,scope:'Actual GLTFLoader and AnimationMixer, not game integration, physics, or Android FPS.'},null,2));console.log(out);
