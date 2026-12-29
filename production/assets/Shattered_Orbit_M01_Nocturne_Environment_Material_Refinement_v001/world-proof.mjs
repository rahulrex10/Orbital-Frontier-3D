import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';import{createCanvas,loadImage}from '@napi-rs/canvas';import{readFile,writeFile,mkdir}from 'node:fs/promises';import{createHash}from'node:crypto';import assert from'node:assert/strict';
import {buildWorld as stockBuild} from './fixture/world.js';import {buildWorld as revisedBuild} from './fixture/world-refined.js';
globalThis.document={createElement:n=>{if(n!=='canvas')throw Error('unexpected DOM '+n);return createCanvas(1,1)}};
globalThis.self=globalThis;globalThis.createImageBitmap=async(blob)=>loadImage(Buffer.from(await blob.arrayBuffer()));
const root=(process.env.V034_WEB||'../../camera_v035/source/web/').replace(/\/?$/,'/'), loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const assets=['frontier-opt.glb','frontier-v2.glb','wayfinder.glb','foundry.glb'],sha=b=>createHash('sha256').update(b).digest('hex'),sourceSha={};
const expectedSha={'frontier-opt.glb':'c518faa560094e26edec8a4fc5b0a8c67ddf48736856e54a59791c12bf61cc2e','frontier-v2.glb':'f6489497d31efe28f28d8ec1de9e967b3d6611e2093381ae57ef7e73cada895a','wayfinder.glb':'ad2d2b08ca4cc397405246bef59906424fc6854c017291cb598fd01177fffbd7','foundry.glb':'5787d5c52458e410d2df7105165ae2c1bab5132ce4101a5745b10043924d6b4e'};
async function load(){const loaded={};for(const name of assets){let b=await readFile(root+name);sourceSha[name]=sha(b);assert.equal(sourceSha[name],expectedSha[name],'exact v034 asset mismatch '+name);let g=await loader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');loaded[name]=g.scene;}
 const t={};for(const n of ['Finch','Meridian','Pathfinder','Skiff','Atlas','Patrol','Moon','Guardian','Sunstone','Nocturne','Lumen']){const o=loaded[assets[0]].getObjectByName(n);if(o)t[n]=o;}
 for(const n of ['VXShip','RiftShip','OrbitalGate','BlossomTree','LanternPylon','SkyTower']){const o=loaded[assets[1]].getObjectByName(n);if(o)t[n]=o;}
 for(const n of ['Citadel','Thorn','Lockbox'])t[n]=loaded[assets[2]].getObjectByName(n);
 for(const o of loaded[assets[3]].children)t[o.name]=o;
 return t;}
const arrayHash=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
function geomSignature(w){w.group.updateMatrixWorld(true);let rows=[],triangles=0,inst=0,meshes=0;
 w.group.traverse(o=>{if(!o.geometry)return;let g=o.geometry,attrs=Object.fromEntries(Object.entries(g.attributes).filter(([n])=>n!=='color').map(([n,a])=>[n,arrayHash(a.array)])),idx=g.index?arrayHash(g.index.array):null;
  const count=o.isInstancedMesh?o.count:1,mat=o.isInstancedMesh?arrayHash(o.instanceMatrix.array):null;rows.push({type:o.type,name:o.name,matrix:o.matrixWorld.toArray(),attrs,idx,count,mat,groups:g.groups});
  if(o.isMesh){meshes++;triangles+=(g.index?.count??g.attributes.position.count)/3*count;inst+=count;}
 });return{hash:sha(JSON.stringify(rows)),rows,meshes,triangles,inst};}
function collision(w){const simple=o=>Object.fromEntries(Object.entries(o).filter(([k,v])=>typeof v==='number'||typeof v==='string'||typeof v==='boolean'||v===null));
 let data={circles:w.circles.map(simple),boxes:w.boxes.map(simple),platforms:w.platforms.map(simple),breakables:w.breakables.map(x=>({...simple(x),collider:simple(x.collider||{})})),barrels:w.barrels.map(simple),boostPads:w.boostPads.map(simple),gravPads:w.gravPads.map(simple)};let points=[];
 for(let x=-55;x<=55;x+=5)for(let z=-55;z<=55;z+=5){let y=w.groundHeight(x,z),p=new T.Vector3(x,y,z);w.resolveXZ(p,.45,y);points.push([x,z,y,...p.toArray()]);}
 return{hash:sha(JSON.stringify([data,points])),counts:[w.circles.length,w.boxes.length,w.platforms.length,w.breakables.length,w.barrels.length],samples:points.length};}
function templateColors(t){let a=[];for(let n of ['Citadel','BlossomTree','SkyTower'])t[n]?.traverse(o=>{if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])a.push([n,m.name,m.color?.toArray(),m.emissive?.toArray(),m.emissiveIntensity]);});return sha(JSON.stringify(a));}
function matSig(w){let a=[],cache=new Map();function th(t){if(!t?.image)return null;if(cache.has(t))return cache.get(t);let im=t.image,bytes=null;try{if(typeof im.toBuffer==='function')bytes=im.toBuffer('image/png');else if(ArrayBuffer.isView(im.data))bytes=Buffer.from(im.data.buffer,im.data.byteOffset,im.data.byteLength);else{let c=createCanvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);bytes=c.toBuffer('image/png')}}catch{}let sig=[bytes?sha(bytes):null,t.repeat.toArray(),t.offset.toArray(),t.rotation,t.colorSpace];cache.set(t,sig);return sig;}
 w.group.traverse(o=>{if(o.geometry){a.push(['color',o.geometry.attributes.color?arrayHash(o.geometry.attributes.color.array):null,o.instanceColor?arrayHash(o.instanceColor.array):null]);}if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])a.push([m.type,m.name,m.color?.toArray(),m.emissive?.toArray(),m.emissiveIntensity,m.opacity,m.normalScale?.toArray(),...['map','emissiveMap','normalMap','roughnessMap'].map(k=>th(m[k]))]);});return sha(JSON.stringify(a));}
const mission={district:1,seed:1,opts:{mobile:true,incursion:false,sunLift:.72,gravPads:[[-14,0,.3,-.95,18],[14,0,-.3,-.95,18]]}},stats={scope:'actual source world module, glTF templates, original M01 collision/geometry and RNG parity; Blender render not WebGL simulation',sourceSha,comparisons:[]};
const camera=new T.PerspectiveCamera(56,930/1530,.1,500);camera.position.set(.69,1.38,11+2.23*1.55*1.15);camera.lookAt(.78,1.29,11);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
const mtx=new T.Matrix4(),nm=new T.Matrix3(),pos=new T.Vector3(),norm=new T.Vector3(),sphere=new T.Sphere();const mapuv=new T.Vector3();
async function renderExport(label,w){
 await mkdir('render-data/'+label,{recursive:true});w.group.updateMatrixWorld(true);let batches=new Map(),matIds=new Map(),texIds=new Map(),materials=[],textureTasks=[],renderMeshes=0,sourceCount=0;
 function tex(t){if(!t?.image)return null;if(texIds.has(t))return texIds.get(t);let id=texIds.size, name='tex_'+id+'.png',img=t.image;if(typeof img.width!=='number'||typeof img.height!=='number')return null;texIds.set(t,name);
 let c=createCanvas(img.width,img.height),ctx=c.getContext('2d');try{if(typeof img.toBuffer==='function'){textureTasks.push(writeFile('render-data/'+label+'/'+name,img.toBuffer('image/png')));return name;}if(ArrayBuffer.isView(img.data)){let d=ctx.createImageData(img.width,img.height);d.data.set(img.data);ctx.putImageData(d,0,0);}else ctx.drawImage(img,0,0);textureTasks.push(writeFile('render-data/'+label+'/'+name,c.toBuffer('image/png')));}catch{return null}return name;
 }
 function material(m){if(matIds.has(m))return matIds.get(m);let id=materials.length;matIds.set(m,id);materials.push({name:m.name||m.type,color:m.color?.toArray()??[1,1,1],emissive:m.emissive?.toArray()??[0,0,0],emissiveIntensity:m.emissiveIntensity??0,opacity:m.opacity??1,transparent:!!m.transparent,basic:!!m.isMeshBasicMaterial,map:tex(m.map),emissiveMap:tex(m.emissiveMap),normalMap:tex(m.normalMap),normalScale:m.normalScale?.x??1,roughness:m.roughness??.82});return id;}
 function append(o,m,matrix,start,end,instanceCol){
  let g=o.geometry,pa=g.attributes.position,ua=g.attributes.uv,ca=g.attributes.color,na=g.attributes.normal,idx=g.index,mi=material(m);
  let b=batches.get(mi);if(!b){b={mi,vertices:[],uv:[],normals:[],colors:[],triangles:[]};batches.set(mi,b);}const base=b.vertices.length/3,seen=new Map();nm.getNormalMatrix(matrix);let uvmat=m.map??m.emissiveMap??m.normalMap;if(uvmat?.matrixAutoUpdate)uvmat.updateMatrix();
  for(let j=start;j<end;j++){let k=idx?idx.getX(j):j;let entry=seen.get(k);if(entry===undefined){entry=b.vertices.length/3;seen.set(k,entry);pos.fromBufferAttribute(pa,k).applyMatrix4(matrix);b.vertices.push(...pos.toArray());if(na){norm.fromBufferAttribute(na,k).applyMatrix3(nm).normalize();b.normals.push(...norm.toArray());}else b.normals.push(0,1,0);
   if(ua){mapuv.set(ua.getX(k),ua.getY(k),1);if(uvmat)mapuv.applyMatrix3(uvmat.matrix);b.uv.push(mapuv.x,mapuv.y);}else b.uv.push(0,0);
   let c=ca&&m.vertexColors?[ca.getX(k),ca.getY(k),ca.getZ(k)]:[1,1,1];if(instanceCol)c=c.map((x,i)=>x*instanceCol[i]);b.colors.push(...c);
  }b.triangles.push(entry);}
 }
 w.group.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;for(let x=o;x;x=x.parent)if(!x.visible)return;let g=o.geometry;g.computeBoundingSphere();sourceCount++;
 const ms=Array.isArray(o.material)?o.material:[o.material];
 const push=matrix=>{sphere.copy(g.boundingSphere).applyMatrix4(matrix);if(!frustum.intersectsSphere(sphere))return;
  for(let j=0;j<(Array.isArray(o.material)?g.groups.length:1);j++){let gr=Array.isArray(o.material)?g.groups[j]:{start:0,count:g.index?.count??g.attributes.position.count,materialIndex:0},m=ms[gr.materialIndex];if(!m||m.isShaderMaterial||m.userData?.isOutline||m.opacity<.12)continue;append(o,m,matrix,gr.start,gr.start+gr.count,ic);renderMeshes++;}
 };
 let ic=null;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mtx);let world=new T.Matrix4().multiplyMatrices(o.matrixWorld,mtx);if(o.instanceColor)ic=[o.instanceColor.getX(i),o.instanceColor.getY(i),o.instanceColor.getZ(i)];else ic=null;push(world);}}else push(o.matrixWorld);
 });
 await Promise.all(textureTasks);let list=[...batches.values()];let tris=list.reduce((n,o)=>n+o.triangles.length/3,0);await writeFile('render-data/'+label+'/scene.json',JSON.stringify({palette:w.pal,camera:{p:camera.position.toArray(),target:[.78,1.29,11],fov:56,aspect:930/1530},materials,batches:list,renderMeshes,sourceCount,tris}));return{renderMeshes,sourceCount,tris,materials:materials.length};
}
for(const [district,seed]of [[1,1],[0,2],[2,3]]){
 let t0=await load(),scene0=new T.Scene(),hash0=templateColors(t0),opts=district===1?mission.opts:{mobile:true,sunLift:1};
 let a=stockBuild(scene0,district,t0,seed,opts),g0=geomSignature(a),c0=collision(a),m0=matSig(a);
 let t1=await load(),scene1=new T.Scene(),hash1=templateColors(t1),b=revisedBuild(scene1,district,t1,seed,opts),g1=geomSignature(b),c1=collision(b),m1=matSig(b);
 assert.equal(g1.hash,g0.hash,'geometry/matrix Rng parity district '+district);assert.equal(c1.hash,c0.hash,'collision parity district '+district);assert.equal(templateColors(t1),hash1,'template material mutation');assert.equal(templateColors(t0),hash0,'stock template mutation');if(district!==1)assert.equal(m0,m1,'other district visual mutation');
 let r={district,seed,geometryHash:g0.hash,collisionHash:c0.hash,meshes:g0.meshes,triangles:g0.triangles,inst:g0.inst,counts:c0.counts,collisionSamples:c0.samples,materialChanged:m0!==m1};
 if(district===1){r.before=await renderExport('before',a);r.after=await renderExport('after',b);}
 stats.comparisons.push(r);console.log('actual parity',r);
 a.dispose();b.dispose();
}
await writeFile('world-proof-results.json',JSON.stringify(stats,null,2));console.log('PASS exact source geometry, all instance matrices, collision and non-target district materials');
