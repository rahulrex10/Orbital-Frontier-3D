/* Opt-in M02 phase-2 exploration trial. Static game-art only; original campaign stays unchanged. */
import * as T from 'three';
import {selectRuntimePhase} from './prototypeRegistry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const M02_ROUTE_FLAG='m02Canyon';
export function useM02Canyon(search,missionIdx,phaseIdx,phaseType,prepared) {
  return selectRuntimePhase(search,missionIdx,phaseIdx,phaseType,!!prepared)==='m02Canyon';
}
const finite=Number.isFinite, xyz=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const EPS=1e-7, VOID_FLOOR=-30;
const local=(b,x,z)=>[b.c*(x-b.x)-b.s*(z-b.z),b.s*(x-b.x)+b.c*(z-b.z)];
const contains=(b,x,z,margin=0)=>{const[u,v]=local(b,x,z);return Math.abs(u)<=b.w/2+margin+EPS&&Math.abs(v)<=b.d/2+margin+EPS;};
function bounds(b){const x=Math.abs(b.c)*b.w/2+Math.abs(b.s)*b.d/2,z=Math.abs(b.s)*b.w/2+Math.abs(b.c)*b.d/2;return {minX:b.x-x,maxX:b.x+x,minZ:b.z-z,maxZ:b.z+z,top:b.top,bottom:b.bottom};}
export function compileCollision(manifest) {
  if(!xyz(manifest.spawn_gltf)||!xyz(manifest.upper_path_target_gltf)||!xyz(manifest.glider_target_gltf)) throw Error('M02 invalid spawn/objective metadata');
  const props=manifest.collision?.proxies;
  if(!Array.isArray(props)||!props.length) throw Error('M02 collision manifest missing');
  const names=new Set(), kinds=new Set(['walkable','barrier','reset_volume']);
  const boxes=props.map(p=>{
    if(typeof p.name!=='string'||names.has(p.name)||!kinds.has(p.kind)||!xyz(p.gltf_center)||!xyz(p.gltf_size_xyz)||p.gltf_size_xyz.some(x=>x<=0)||!finite(p.rotation_about_y))throw Error('M02 invalid collision '+p.name);
    names.add(p.name);
    const [x,y,z]=p.gltf_center,[w,h,d]=p.gltf_size_xyz;
    return {name:p.name,kind:p.kind,x,y,z,w,h,d,c:Math.cos(p.rotation_about_y),s:Math.sin(p.rotation_about_y),yaw:p.rotation_about_y,bottom:y-h/2,top:y+h/2};
  });
  const world={floors:boxes.filter(x=>x.kind==='walkable'),barriers:boxes.filter(x=>x.kind==='barrier'),reset:boxes.filter(x=>x.kind==='reset_volume'),boxes,spawn:manifest.spawn_gltf.slice(),upper:manifest.upper_path_target_gltf.slice(),glider:manifest.glider_target_gltf.slice()};
  for(const v of [world.spawn,world.upper]){const f=groundBox(world,v[0],v[2],v[1]);if(!f||Math.abs(f.top-v[1])>.25)throw Error('M02 unsupported endpoint');v[1]=f.top;}
  return world;
}
export function groundBox(w,x,z,feetY=999) {
  let best=null;
  for(const b of w.floors) {
    if(b.top>feetY+.31||!contains(b,x,z))continue;
    if(!best||b.top>best.top)best=b;
  }return best;
}
export function groundHeight(w,x,z,feetY=999){return groundBox(w,x,z,feetY)?.top??VOID_FLOOR;}
export function resolveM02XZ(w,pos,radius=.45,feetY=pos.y) {
  // Actual oriented barrier proxies; floors are handled by the original avatar step/land loop.
  for(const b of w.barriers){
    if(feetY>=b.top-.02||feetY+1.90<=b.bottom+.02)continue;
    let[u,v]=local(b,pos.x,pos.z),nx=Math.max(-b.w/2,Math.min(b.w/2,u)),nz=Math.max(-b.d/2,Math.min(b.d/2,v));
    const dx=u-nx,dz=v-nz,d2=dx*dx+dz*dz;
    if(d2>=radius*radius)continue;
    if(d2>EPS){const d=Math.sqrt(d2);u=nx+dx*radius/d;v=nz+dz*radius/d;}
    else{
      const sides=[u+b.w/2,b.w/2-u,v+b.d/2,b.d/2-v];const j=sides.indexOf(Math.min(...sides));
      if(j===0)u=-b.w/2-radius;else if(j===1)u=b.w/2+radius;else if(j===2)v=-b.d/2-radius;else v=b.d/2+radius;
    }
    pos.x=b.x+b.c*u+b.s*v;pos.z=b.z-b.s*u+b.c*v;
  }
}
export function needsM02Recovery(w,pos) {
  if(![pos.x,pos.y,pos.z].every(finite)||Math.abs(pos.x)>48||Math.abs(pos.z)>42||pos.y<.35)return true;
  return w.reset.some(b=>contains(b,pos.x,pos.z)&&pos.y<=b.top+.25);
}
export function reachedM02(w,pos,grounded) {
  return !!grounded&&Math.hypot(pos.x-w.upper[0],pos.z-w.upper[2])<1.9&&Math.abs(pos.y-w.upper[1])<=.32;
}
export function carryoverPosition(w,i){
  // Deterministically preserve uncollected pickups' kind/value/age across the environment transition.
  const x=w.spawn[0]+((i%3)-1)*.35,z=w.spawn[2]+Math.min(Math.floor(i/3),3)*.22;
  return [x,groundHeight(w,x,z,w.spawn[1])+.70,z];
}
export function verifyCollisionScene(w,root){
  root.updateMatrixWorld(true);
  const seen=new Set();
  for(const b of w.boxes){
    const node=root.getObjectByName(b.name);if(!node)throw Error('M02 collision GLB missing '+b.name);
    const meshes=[];node.traverse(o=>{if(o.isMesh)meshes.push(o);});
    if(meshes.length!==1)throw Error('M02 collision GLB unexpected mesh count '+b.name);
    const o=meshes[0];if(seen.has(o))throw Error('M02 duplicate collision mesh');seen.add(o);
    o.geometry.computeBoundingBox();const box=o.geometry.boundingBox,s=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld);
    const scale=new T.Vector3(),rot=new T.Quaternion(),trans=new T.Vector3();o.matrixWorld.decompose(trans,rot,scale);s.multiply(scale);
    const angle=new T.Euler().setFromQuaternion(rot,'YXZ').y;
    const err=Math.max(Math.abs(c.x-b.x),Math.abs(c.y-b.y),Math.abs(c.z-b.z),Math.abs(s.x-b.w),Math.abs(s.y-b.h),Math.abs(s.z-b.d),Math.abs(Math.atan2(Math.sin(angle-b.yaw),Math.cos(angle-b.yaw))));
    if(err>.0015)throw Error('M02 collision proxy mismatch '+b.name+' '+err);
  }
  let count=0;root.traverse(o=>{if(o.isMesh)count++;});if(count!==seen.size)throw Error('M02 unexpected collision GLB mesh');
  return seen.size;
}
const tri=g=>(g.index?.count??g.attributes.position?.count??0)/3;
export function batchStaticCanyon(source,zoneSize=16) {
  source.updateMatrixWorld(true);
  const buckets=new Map(), group=new T.Group(), stats={sourcePrimitives:0,sourceTriangles:0,batchedPrimitives:0,batchedTriangles:0,zoneSize,sourceNodeNames:[]};
  group.name='M02_Sunstone_Batched';
  try{
    source.traverse(o=>{
      if(!o.isMesh)return;
      if(o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material)||Object.keys(o.geometry.morphAttributes??{}).length)throw Error('M02 non-static primitive');
      let g=o.geometry.clone();if(g.index){const old=g;g=old.toNonIndexed();old.dispose();}
      g.applyMatrix4(o.matrixWorld);g.computeBoundingBox();
      const c=g.boundingBox.getCenter(new T.Vector3());
      const zone=[Math.floor(c.x/zoneSize),Math.floor(c.z/zoneSize)];
      const attrs=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v.itemSize,v.array.constructor.name,v.normalized].join(':')).join('|');
      const key=[o.material.uuid,...zone,attrs].join('|');
      if(!buckets.has(key))buckets.set(key,{mat:o.material,zone,geos:[],names:[]});
      const b=buckets.get(key);b.geos.push(g);b.names.push(o.name||o.uuid);
      stats.sourcePrimitives++;stats.sourceTriangles+=tri(g);stats.sourceNodeNames.push(o.name||o.uuid);
    });
    for(const b of buckets.values()){
      const geo=mergeGeometries(b.geos,false);if(!geo)throw Error('M02 merge failed');
      geo.computeBoundingBox();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,b.mat);mesh.name='M02_Zone_'+b.zone.join('_')+'_'+group.children.length;
      mesh.userData.sourceNames=b.names;mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
      stats.batchedPrimitives++;stats.batchedTriangles+=tri(geo);
    }
    if(!stats.sourcePrimitives||stats.sourceTriangles!==stats.batchedTriangles)throw Error('M02 triangle conservation failed');
    group.userData.stats=stats;
    return {group,stats};
  }catch(err){group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});throw err;}
  finally{for(const b of buckets.values())for(const g of b.geos)g.dispose();}
}
export function prepareM02Canyon(manifest,visualScene,collisionScene){
  const geometry=compileCollision(manifest),verifiedProxies=verifyCollisionScene(geometry,collisionScene),batch=batchStaticCanyon(visualScene);
  return {geometry,verifiedProxies,template:batch.group,stats:batch.stats};
}
export function createM02World(scene,prepared,pal=null){
  const w=prepared.geometry,group=prepared.template.clone(true);group.name='M02_Trial_World';scene.add(group);
  let disposed=false;
  // The stock shoulder-camera clearance accepts conservative axis-aligned boxes. This adapter keeps
  // the actual walking tests oriented, exposes barriers/floor slabs to the camera, and does not
  // replace the avatar, input, save systems or phase controller.
  return {
    isM02Canyon:true, group,pal,skyInfo:pal,stats:prepared.stats,spawn:w.spawn.slice(),target:w.upper.slice(),
    circles:[], boxes:[...w.barriers,...w.floors].map(bounds),platforms:[],
    breakables:[],barrels:[],boostPads:[],gravPads:[],rumbleStrips:[],beacons:[],nav:null,relay:null,
    groundHeight:(x,z,feet)=>groundHeight(w,x,z,feet),resolveXZ:(p,r,y)=>resolveM02XZ(w,p,r,y),
    needsRecovery:p=>needsM02Recovery(w,p),reachedObjective:(p,grounded)=>reachedM02(w,p,grounded),
    carryoverPosition:i=>carryoverPosition(w,i),setGravPads(){},setBeacon(){},setReflections(){},
    removeRelay(){},createRelay(){throw Error('M02 trial is exploration-only');},spawnPoints(){return [];},update(){},
    dispose(){if(!disposed){scene.remove(group);disposed=true;}}
  };
}
