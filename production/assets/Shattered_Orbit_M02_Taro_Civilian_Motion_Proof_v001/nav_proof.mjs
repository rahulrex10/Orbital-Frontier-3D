import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {compileCollision,verifyCollisionScene,groundBox,resolveM02XZ,needsM02Recovery} from './source/m02Canyon.js';
import {init,NavMeshQuery,exportNavMesh} from 'recast-navigation';
import {generateSoloNavMesh} from 'recast-navigation/generators';
const BASE='./source/';
export const HASH={'m02_asset_manifest.json':'86df5866b9e2512adaf06aac2ea08884886665b8bcb7ece050e07e688a8da641','m02_sunstone_collisions.glb':'dacf106bfc39283b19da9735a096802003350af5cb29b141f3e8a0475e85eb36'};
const point=a=>({x:a[0],y:a[1],z:a[2]});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const tuple=p=>[p.x,p.y,p.z];
const verified=async name=>{const b=await readFile(new URL(BASE+name,import.meta.url));if(createHash('sha256').update(b).digest('hex')!==HASH[name])throw Error('source hash mismatch '+name);return b;};
// Recast parameter units: cell size/height world units; height/radius/climb in voxels.
// Radius rounds UP from stock .45; height rounds UP from stock 1.90, climb rounds DOWN from .31m stock.
export const CONFIG={cs:.08,ch:.04,walkableSlopeAngle:40,walkableHeight:48,walkableRadius:6,walkableClimb:7,maxSimplificationError:1,maxEdgeLen:12,minRegionArea:8,mergeRegionArea:20,detailSampleDist:6,detailSampleMaxError:1};
export async function loadM02(){
 const manifest=JSON.parse((await verified('m02_asset_manifest.json')).toString());
 const raw=await verified('m02_sunstone_collisions.glb');
 const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 const world=compileCollision(manifest);const verifiedProxies=verifyCollisionScene(world,gltf.scene);
 // Use the real collision GLB triangles transformed into world space, excluding reset volumes.
 // No visible decorative triangles or guessed walkable surfaces.
 const pos=[],idx=[];let inputPrimitiveCount=0;
 for(const b of world.boxes){
  if(b.kind==='reset_volume')continue;
  const o=gltf.scene.getObjectByName(b.name);o.traverse(mesh=>{
   if(!mesh.isMesh)return;inputPrimitiveCount++;const p=mesh.geometry.attributes.position,g=mesh.geometry.index,off=pos.length/3;
   for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);pos.push(v.x,v.y,v.z);}
   if(g)for(let i=0;i<g.count;i++)idx.push(off+g.getX(i));else for(let i=0;i<p.count;i++)idx.push(off+i);
  });
 }
 return {manifest,world,verifiedProxies,inputPrimitiveCount,positions:new Float32Array(pos),indices:new Uint32Array(idx)};
}
export function checkStockRoute(world,points,radius=.45){
 // Only use Recast as static route candidate. Project small xz samples onto actual authored stock floor step heights.
 // Check the stock collision resolver (no correction permitted), recovery and maximum adjacent height change.
 if(!Array.isArray(points)||points.length<2)return {ok:false,reason:'no_complete_route'};
 let lastY=points[0].y,previous=null,count=0,maxStep=0,stairs=new Set(),samples=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],steps=Math.max(1,Math.ceil(dist(a,b)/.05));
  for(let j=(i===1?0:1);j<=steps;j++){
   const t=j/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
   const floor=groundBox(world,x,z,lastY);if(!floor)return {ok:false,reason:'unsupported_floor',at:[x,lastY,z],count};
   const y=floor.top,step=Math.abs(y-lastY);if(step>.311)return {ok:false,reason:'step_exceeds_stock',at:[x,y,z],count,step};
   const p=new T.Vector3(x,y,z);resolveM02XZ(world,p,radius,y);
   if(Math.hypot(p.x-x,p.z-z)>1e-5||needsM02Recovery(world,p))return {ok:false,reason:'barrier_or_recovery',at:[x,y,z],count};
   if(/^COL_Stair[1-8]$/.test(floor.name))stairs.add(floor.name);
   samples.push([x,y,z]);maxStep=Math.max(maxStep,step);lastY=y;previous=[x,y,z];count++;
  }
 }return {ok:true,count,maxStep,stairs:[...stairs],end:previous,samples};
}
export function route(q,w,start,end){
 const options={halfExtents:{x:.35,y:.45,z:.35},maxPathPolys:256,maxStraightPathPoints:256};
 const a=q.findClosestPoint(point(start),options),b=q.findClosestPoint(point(end),options);
 if(!a.success||!b.success||!a.polyRef||!b.polyRef||dist(a.point,point(start))>.20||dist(b.point,point(end))>.20||Math.abs(a.point.y-start[1])>.32||Math.abs(b.point.y-end[1])>.32)return {ok:false,reason:'off_navmesh'};
 const p=q.computePath(a.point,b.point,options);
 // Detour can return partial path on disconnected islands. Require reached intended polygon endpoint and stock support.
 if(!p.success||p.path.length<2||dist(p.path.at(-1),b.point)>.12||Math.abs(p.path.at(-1).y-b.point.y)>.2)return {ok:false,reason:'partial_or_disconnected',path:p.path.map(tuple)};
 const stock=checkStockRoute(w,p.path);
 if(!stock.ok)return {ok:false,reason:'stock_contact_rejected',stock,path:p.path.map(tuple)};
 return {ok:true,path:p.path.map(tuple),stock};
}
export async function createProof(){
 const src=await loadM02();await init();
 const start=performance.now();const r=generateSoloNavMesh(src.positions,src.indices,CONFIG);
 if(!r.success)throw Error(r.error||'Recast generation failed');
 const generateMs=performance.now()-start,q=new NavMeshQuery(r.navMesh);
 return {...src,navMesh:r.navMesh,q,generateMs,navBytes:exportNavMesh(r.navMesh),dispose(){q.destroy();r.navMesh.destroy();}};
}
