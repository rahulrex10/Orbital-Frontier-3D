/* Native QA M18 rebuilt Wayfinder terrace: original source wave/reach and
 * fallback boss use this actual world. No change to nonlethal/postfinale scenes,
 * rewards, source phase owners, story or campaign persistence. */
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const PINS={
 'm18_wayfinder_scene.glb':'3e2458a79cbfe44b20b16777a7275ecbb7aa258ddcfd8e6e481eb0b11d1c59e6',
 'm18_wayfinder_collisions.glb':'1c8a3f0eb9de1de6dee2e2d956e8cf96f0bd237e7c2fccb3666a716c7d7857ab'
};
const FLOOR=.17,VOID_FLOOR=-32,X=30,ZMIN=-46,ZMAX=30;
const required=['P_WayfinderDeck_Wayfinder_00','P_WayfinderDeck_Wayfinder_01','P_WayfinderDeck_Wayfinder_02','P_WayfinderDeck_Wayfinder_03','P_WayfinderDeck_Wayfinder_04',
 ...Array.from({length:6},(_,i)=>'P_WayfinderGateSector_gate_'+i),'P_WayfinderPier_pier_-1','P_WayfinderPier_pier_1','P_WayfinderRubble_-1_0','P_WayfinderRubble_1_0','Wayfinder_DistantTerrain','WayfinderGround'];
// Two open shafts, staggered in the actual left/right terraces. Connected
// perimeter routes lead to a narrow raised gate causeway beyond the north apron.
export const M18_VOIDS=Object.freeze([[-18,-12,-17,10],[12,18,-10,17],[-30,-7,-46,-30],[7,30,-46,-30]].map(a=>Object.freeze({minX:a[0],maxX:a[1],minZ:a[2],maxZ:a[3]})));
const slabs=[[-30,-18,-30,30],[-18,-12,-30,-17],[-18,-12,10,30],[-12,12,-30,30],[12,18,-30,-10],[12,18,17,30],[18,30,-30,30],[-7,7,-46,-30]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safe=f=>{try{f()}catch{}};
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const t of Object.values(m))if(t?.isTexture)set.add(t);}});return set;};
const release=set=>{for(const r of set)safe(()=>r.dispose?.());};
function bounds(o){return new T.Box3().setFromObject(o,true);}
function box(o){const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};}
export function prepareM18ChapterAssets(scene,collisions){
 const nodes={};for(const n of required){const o=scene?.getObjectByName(n);if(!o?.isObject3D)throw Error('Missing M18 authored '+n);nodes[n]=o;}
 const decks=[];for(let i=0;i<5;i++){
  const o=collisions?.getObjectByName('COL_Wayfinder_Walk_0'+i);if(!o?.isObject3D)throw Error('Missing M18 native deck collision');
  const b=bounds(o),s=b.getSize(new T.Vector3());if(Math.abs(s.x-3.6)>.01||Math.abs(s.z-6)>.01||Math.abs(b.max.y-1)>.01)throw Error('M18 deck pin geometry mismatch');
  decks.push({size:s.toArray(),top:b.max.y});
 }
 const ownership=new Set([...resources(scene),...resources(collisions)]);let closed=false;
 return {nodes,decks,dispose(){if(closed)return;closed=true;release(ownership);}};
}
export async function loadM18ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  if(!subtle)throw Error('M18 geometry SHA unavailable');
  for(const [name,sha] of Object.entries(PINS)){
   if(signal?.aborted)throw Error('M18 geography cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M18 geometry SHA/abort '+name);
   const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!gltf?.scene)throw Error('M18 missing scene');roots.push(gltf.scene);
   if(signal?.aborted)throw Error('M18 geometry cancelled');
  }
  return prepareM18ChapterAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM18ChapterWorld(scene,bundle,pal){
 if(required.some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.decks?.length!==5)throw Error('M18 incomplete prepared geography');
 const group=new T.Group();group.name='M18_Wayfinder_Native_Terrace';
 pal={...pal,skyMid:0x20344d,fog:0x31465e,fogDensity:.0085,sun:0xe2edff,hemiSky:0xbdd8ec,hemiGnd:0x425263};
 const owned=new Set(),materialCopies=new Map();
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 let closed=false;const dispose=()=>{if(closed)return;closed=true;group.removeFromParent();release(owned);group.clear();};
 const material=(c,emissive=0)=>{const m=new T.MeshStandardMaterial({color:c,metalness:.42,roughness:.64,emissive,emissiveIntensity:.8});owned.add(m);return m;};
 const add=(geo,mat,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!materialCopies.has(m)){const m2=m.clone();materialCopies.set(m,m2);owned.add(m2);}return materialCopies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,y,z,scale=1,yaw=0,solid=false){
  const o=clone(id);o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 try{
  const rail=material(0x536b7d),railGlow=material(0x91c4d1,0x2c647c);
  // Each rectangle is tiled with the exact authored 3.6x6 collision-deck modules,
  // transformed alongside their visual geometry. No ground plane spans voids.
  let tileCount=0;
  for(const [x0,x1,z0,z1] of slabs){
   const nx=Math.ceil((x1-x0)/3.6),nz=Math.ceil((z1-z0)/6),w=(x1-x0)/nx,d=(z1-z0)/nz;
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const k=tileCount++%5,id='P_WayfinderDeck_Wayfinder_0'+k,o=clone(id),s=bundle.decks[k].size;
    o.scale.x*=w/s[0];o.scale.z*=d/s[2];o.updateMatrixWorld(true);
    const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.x+=(x0+(ix+.5)*w)-c.x;o.position.y+=FLOOR-bundle.decks[k].top;o.position.z+=(z0+(iz+.5)*d)-c.z;o.name='M18_TerraceDeck_'+tileCount;group.add(o);
   }
  }
  // Visible grounded rail and small glowing lip on each exposed edge.
  const railLink=(ax,az,bx,bz,solid=true)=>{
   const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
   const o=add(new T.BoxGeometry(.24,1.0,l),rail,(ax+bx)/2,FLOOR+.5,(az+bz)/2);o.rotation.y=Math.atan2(dx,dz);
   const g=add(new T.BoxGeometry(.28,.07,l),railGlow,o.position.x,FLOOR+1.04,o.position.z);g.rotation.y=o.rotation.y;
   o.updateMatrixWorld(true);if(solid)boxes.push(box(o));
  };
  for(const v of M18_VOIDS.slice(0,2)){railLink(v.minX,v.minZ,v.maxX,v.minZ);railLink(v.minX,v.maxZ,v.maxX,v.maxZ);railLink(v.minX,v.minZ,v.minX,v.maxZ);railLink(v.maxX,v.minZ,v.maxX,v.maxZ);}
  railLink(-30,-30,-7,-30);railLink(7,-30,30,-30);railLink(-7,-46,-7,-30);railLink(7,-46,7,-30);railLink(-7,-46,7,-46);
  railLink(-30,-30,-30,30);railLink(30,-30,30,30);railLink(-30,30,30,30);
  // Actual ring sectors retain source relative layout; a single monumental
  // aperture sits beyond C02's exact (0,-42) goal, where it cannot obstruct it.
  const gate=new T.Group();gate.name='M18_HollowGate_OriginalSectors';
  for(let i=0;i<6;i++)gate.add(clone('P_WayfinderGateSector_gate_'+i));
  gate.scale.setScalar(1.7);gate.position.set(0,2.3,-36.5);group.add(gate);gate.updateMatrixWorld(true);
  // All six actual ring sectors sit behind the physical end railing. Their
  // individual visible bounds protect camera/shot rays without filling the
  // ring aperture with one invisible rectangular blocker.
  for(const sector of gate.children){const b=box(sector);if(b.maxZ>=ZMIN-.45)throw Error('M18 ring sector intrudes on goal causeway');overhead.push(b);}
  // Source ring centre is -6.79; transformed centre is -48.04.
  for(const side of [-1,1]){
   // Original 4.75m-wide piers at ±8 intruded 1.375m into the
   // walkable gate causeway. Keep them visibly outside its ±7m rim,
   // with physical/camera bounds; exact goal and ring remain unmoved.
   const pier=place('P_WayfinderPier_pier_'+side,side*10.25,FLOOR,-45,1.25,0,true);
   const pierBox=box(pier);if(side<0?pierBox.maxX>-7.45:pierBox.minX<7.45)throw Error('M18 gate pier obstructs causeway');
   for(const [x,z] of [[side*24,-21],[side*24,22],[side*9,-21],[side*9,23]])place('P_WayfinderRubble_'+side+'_0',x,FLOOR,z,1.2,side*.25,true);
   // Large deck end supports and disconnected distant geometry frame the sky.
   for(const z of [-24,0,24])place('P_WayfinderPier_pier_'+side,side*34,-2.5,z,1.6,0,false);
  }
  const terrain=clone('Wayfinder_DistantTerrain');terrain.position.y-=12;terrain.position.z-=43;group.add(terrain);
  // Navigation rejects every void and the outside of the narrow causeway.
  // Collision resolves these independent of elevation, while projectile cover
  // relies only on actual visible rail/props, not invisible giant blocker walls.
  const reject=M18_VOIDS.map(v=>({...v,top:FLOOR,bottom:FLOOR-1}));
  const boundary=[{minX:-60,maxX:-30,minZ:-60,maxZ:60},{minX:30,maxX:60,minZ:-60,maxZ:60},{minX:-60,maxX:60,minZ:-60,maxZ:-46},{minX:-60,maxX:60,minZ:30,maxZ:60}];
  const nav=new GridNav({boxes:[...boxes,...reject,...boundary],circles,bounds:52,cell:1});
  const push=(p,b,r)=>{const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)return;
   if(d>1e-8){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const rank=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=rank.indexOf(Math.min(...rank));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
  };
  // Native hero resolves to supported deck before normal ground collision;
  // an unsupported pickup/edge query must not report an invisible shaft floor.
  const groundHeight=(x,z)=>supports(x,z)?FLOOR:VOID_FLOOR;
  // Closed union of actual deck slabs rejects a zero-radius point on an
  // adjacent void seam or outer perimeter with no deck below it.
  const supports=(x,z,r=0)=>slabs.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)&&x>=-X+r-1e-6&&x<=X-r+1e-6&&z>=ZMIN+r-1e-6&&z<=ZMAX-r+1e-6&&M18_VOIDS.every(v=>{
    const dx=Math.max(v.minX-x,0,x-v.maxX),dz=Math.max(v.minZ-z,0,z-v.maxZ);return !(x>v.minX&&x<v.maxX&&z>v.minZ&&z<v.maxZ)&&Math.hypot(dx,dz)>=r-1e-6;});
  function resolveXZ(p,r=.45,feetY=p.y){
   p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);
   for(let pass=0;pass<4;pass++){
    for(const b of reject)push(p,b,r);
    for(const b of boxes)if(feetY<b.top-.04)push(p,b,r);
    p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);
   }
   // If a high-speed dash penetrated a corner farther than iterative resolve
   // can correct, project only to a proven local deck point (never a void).
   if(!supports(p.x,p.z,r)){
    const candidates=slabs.map(([a,b,c,d])=>[clamp(p.x,a+r,b-r),clamp(p.z,c+r,d-r)]).filter(([x,z])=>supports(x,z,r)&&nav.clearance(x,z)>=r-.01);
    candidates.sort((a,b)=>Math.hypot(p.x-a[0],p.z-a[1])-Math.hypot(p.x-b[0],p.z-b[1]));
    if(candidates.length){p.x=candidates[0][0];p.z=candidates[0][1];}else{p.x=0;p.z=11;}
   }
  }
  const spots=[];for(let x=-27;x<=27;x+=3)for(let z=-42;z<=27;z+=3)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){
   const slots=spots.filter(([x,z])=>Math.hypot(x,z)>=minR&&Math.hypot(x,z)<=maxR&&avoid.every(([a,b])=>Math.hypot(x-a,z-b)>=10));
   const out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;
   while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=5))out.push([...p]);}
   if(out.length!==count)throw Error('M18 native wave spawn capacity');return out;
  }
  const padOwned=new Set();
  function setGravPads(list=[]){
   for(const p of gravPads)p.group.removeFromParent();gravPads.length=0;for(const a of padOwned){owned.delete(a);safe(()=>a.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power] of list){
    if(!supports(x,z,2.35)||nav.clearance(x,z)<2.35)throw Error('M18 exact source grav pad obstructed');
    const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);
    const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);padOwned.add(m);padOwned.add(geo);
    const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});
   }
  }
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
  // Merge static surfaces after exact visual/collision placement. Borrowed
  // geometries/materials never disposed by the native scene owner.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let batches=0;
  for(const list of buckets.values())if(list.length>1){const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));let g;try{g=mergeGeometries(copies,false);}finally{for(const c of copies)c.dispose();}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M18_NativeBatch_'+batches++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z] of [[0,11],[0,-42],[-12,-26],[12,-26],[0,-28],[-22,0],[22,0]])if(nav.clearance(x,z)<2||!supports(x,z,2))throw Error('M18 native source landmark blocked '+x+','+z);
  setGravPads([[-22,0,.5,-.87,22],[22,0,-.5,-.87,22],[0,-28,0,1,22]]);
  scene.add(group);
  return {chapterId:'M18.wayfinderTerrace',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,supports,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{tileCount,batches,spots:spots.length,boxes:boxes.length}};
 }catch(err){dispose();throw err;}
}
