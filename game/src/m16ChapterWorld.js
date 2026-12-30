// Native M16 fallback reach and stock boss geography only; separate optional gate/pursuit/Choir mechanics unchanged.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MISSIONS} from './story.js';
const PINS={
 'm07_hollow_gate_scene.glb':'34c26c1bccbddf92845943e628663abcac7e9112f24b8649125d4dd30c6622ef',
 'm07_hollow_gate_collisions.glb':'40cbe480d196db25754e4d3aebba416489108eb49cc7f559bfaa17a6f36bc7ff',
 'm13_m16_orbital_crystals_batched.glb':'05fc943b6e11f59241a70b2614f9a2e2260ec144e229a3c15e5a6f2db36a1bd6'
};
const sceneIds=['P_WayfinderDeck_HollowGate_00','P_WayfinderDeck_HollowGate_03','P_WayfinderDeck_HollowGate_05',...Array.from({length:6},(_,i)=>'P_WayfinderGateSector_inner_'+i),...Array.from({length:6},(_,i)=>'P_ValeCoreRingSector_middle_'+i),'P_WayfinderPier_side_-1_0','P_WayfinderPier_side_1_0','P_ChoirPillar_terminal_-1','P_ResonancePillar_side_res_-1_0','P_ValeBrokenPanel_debris_-1_0','P_ValeBrokenPanel_debris_-1_3','P_ValeBrokenRock_debris_-1_7'];
const kitIds=['M13_M16_OrbitalCrystals_Batch_FarSky','M13_M16_OrbitalCrystals_Batch_Far'];
const F=.17,X=38,Z=38;
const slabs=[[-12,12,-17,33],[-22,22,-37,-17],[-37,-22,-36,-24],[-25,-12,-15,4],[12,25,-15,4]];
// Actual union and complement. Build explicit reject rectangles by coordinate
// partition, rather than treating the rift as a hidden octagonal plaza.
const xs=[...new Set([-X,X,...slabs.flatMap(([a,b])=>[a,b])])].sort((a,b)=>a-b),zs=[...new Set([-Z,Z,...slabs.flatMap(([, ,c,d])=>[c,d])])].sort((a,b)=>a-b);
const inside=(x,z)=>slabs.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d),holes=[];
for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];if(!inside((a+b)/2,(c+d)/2))holes.push({minX:a,maxX:b,minZ:c,maxZ:d});}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),bounds=o=>new T.Box3().setFromObject(o,true);
const safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=s=>{for(const r of s)safe(()=>r.dispose?.());};
function box(o){const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};}
export function prepareM16NativeAssets(scene,collision,kit){
 const nodes={};for(const id of [...sceneIds,...kitIds]){const o=(kitIds.includes(id)?kit:scene)?.getObjectByName(id);if(!o?.isObject3D)throw Error('M16 native missing authored '+id);nodes[id]=o;}
 const proxies=[0,3,5].map(i=>{const id='COL_HollowGate_Walk_0'+i,o=collision?.getObjectByName(id);if(!o)throw Error('M16 native original proxy missing '+id);const b=bounds(o),s=b.getSize(new T.Vector3());if(Math.abs(s.x-3.6)>.01||Math.abs(s.z-6)>.01||Math.abs(b.max.y-1)>.01)throw Error('M16 Hollow deck proxy mismatch');return {id,size:s.toArray(),top:b.max.y};});
 const owned=new Set([...resources(scene),...resources(collision),...resources(kit)]);let closed=false;
 return {nodes,proxies,dispose(){if(closed)return;closed=true;release(owned);}};
}
export async function loadM16NativeAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,sha]of Object.entries(PINS)){
   if(!subtle||signal?.aborted)throw Error('M16 native SHA/cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M16 native SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M16 native decoded scene missing');roots.push(g.scene);if(signal?.aborted)throw Error('M16 native cancelled');
  }
  return prepareM16NativeAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM16NativeLabyrinth(scene,bundle,pal){
 if([...sceneIds,...kitIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.proxies?.length!==3)throw Error('M16 incomplete prepared native geography');
 pal={...pal,skyTop:0x160516,skyMid:0x4b1d2e,skyBot:0x8f3848,fog:0x4a1d2e,fogDensity:.0115,sun:0xffd2a0,hemiSky:0xffa890,hemiGnd:0x3b1828};
 const group=new T.Group();group.name='M16_Hollow_Rift_Mirror_Labyrinth_Native';
 const boxes=[],overhead=[],walkTops=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),copies=new Map();
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.82,emissive,emissiveIntensity:emissive?.45:0});owned.add(m);return m;};
 const add=(g,m,x,y,z,parent=group)=>{owned.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);owned.add(c);}return copies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,z,y=F,scale=1,yaw=0,solid=true){
  const o=clone(id);o.name='M16_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 function flat(id,x,z,w,d,top){
  const o=place(id,x,z,F,1,0,false),b=bounds(o),s=b.getSize(new T.Vector3());
  o.scale.x*=w/s.x;o.scale.z*=d/s.z;o.updateMatrixWorld(true);const after=bounds(o),c=after.getCenter(new T.Vector3());o.position.x+=x-c.x;o.position.z+=z-c.z;o.position.y+=top-after.max.y;o.updateMatrixWorld(true);return o;
 }
 try{
  const steel=mat(0x473d55),dark=mat(0x3b263a),trim=mat(0x7a5067),edge=mat(0xdca573,0x552139);
  const mirror=new T.MeshStandardMaterial({color:0x8e9fba,roughness:.18,metalness:.84,emissive:0x23132e,emissiveIntensity:.4});owned.add(mirror);
  // Source Hollow physical deck modules, with tiny matching subdeck under
  // seams, visibly supported only where actual native paths exist.
  let tileCount=0;
  for(const [x0,x1,z0,z1]of slabs){
   add(new T.BoxGeometry(x1-x0,.5,z1-z0),dark,(x0+x1)/2,F-.257,(z0+z1)/2);
   const nx=Math.ceil((x1-x0)/6),nz=Math.ceil((z1-z0)/6),w=(x1-x0)/nx,d=(z1-z0)/nz;
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const k=tileCount++%3,o=clone('P_WayfinderDeck_HollowGate_0'+[0,3,5][k]);o.scale.x*=w/3.74;o.scale.z*=d/6;o.updateMatrixWorld(true);
    const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.x+=x0+(ix+.5)*w-c.x;o.position.z+=z0+(iz+.5)*d-c.z;o.position.y+=F-bundle.proxies[k].top;o.name='M16_Hollow_Deck_'+tileCount;group.add(o);
   }
  }
  function rail(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),dx=bx-ax,dz=bz-az;
   const o=add(new T.BoxGeometry(.27,1.05,d),steel,(ax+bx)/2,F+.525,(az+bz)/2);o.rotation.y=Math.atan2(dx,dz);o.updateMatrixWorld(true);
   const cap=add(new T.BoxGeometry(.32,.06,d),edge,o.position.x,F+1.08,o.position.z);cap.rotation.y=o.rotation.y;cap.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(o,true).union(bounds(cap));boxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y});}
  for(const x of xs)for(let j=1;j<zs.length;j++){const a=zs[j-1],b=zs[j],z=(a+b)/2;if(inside(x-.02,z)!==inside(x+.02,z))rail(x,a,x,b);}
  for(const z of zs)for(let j=1;j<xs.length;j++){const a=xs[j-1],b=xs[j],x=(a+b)/2;if(inside(x,z-.02)!==inside(x,z+.02))rail(a,z,b,z);}
  // Original broken panels, articulated into spatial switchbacks. Polished
  // faces are authored geometry/material only, not a new reflection mechanic.
  // Two opposing opaque runs force a genuine left/right labyrinth route.
  for(const [x,z,side,w]of [[-5.3,4,-1,12.6],[5.3,-7,1,12.6],[-7.4,26,-1,7.5]]){
   const o=add(new T.BoxGeometry(w,3.2,1.05),steel,x,F+1.6,z);o.updateMatrixWorld(true);const wall=box(o);boxes.push(wall);walkTops.push(wall);
   for(const dz of [-.55,.55]){const m=add(new T.BoxGeometry(w-.25,2.55,.08),mirror,x,F+1.76,z+dz);m.updateMatrixWorld(true);boxes.push(box(m));}
   for(const dx of [-w/2+.4,w/2-.4])place('P_ValeBrokenPanel_debris_-1_0',x+dx,z,F,1.5,side*.12,true);
  }
  // Source grav pads stay outside the walls. Broken crystal remnants and
  // resonance pillars delimit the outer north arena, central boss region empty.
  for(const [x,z]of [[-20,-32],[-19,-19],[20,-32],[19,-19],[-23,-12],[23,-12],[-23,1],[23,1]])place('P_ResonancePillar_side_res_-1_0',x,z,F,1.6,0,true);
  for(const [x,z,s]of [[-16,-32,1.4],[16,-31,1.6],[18,-22,1.4],[-19,-24,1.2],[-8,16,1.2],[8,23,1.4]])place('P_ValeBrokenRock_debris_-1_7',x,z,F,s,.15,true);
  // True source Last Gate marker [-30,-30] is on deck before a distinct,
  // monumental original two-ring assembly facing east outside the rim.
  const gate=new T.Group();gate.name='M16_Original_Hollow_Gate_Sectors';
  for(let i=0;i<6;i++){gate.add(clone('P_WayfinderGateSector_inner_'+i));gate.add(clone('P_ValeCoreRingSector_middle_'+i));}
  const pivot=new T.Group();pivot.add(gate);gate.position.set(0,-4.82,8.5);pivot.rotation.y=-Math.PI/2;pivot.scale.setScalar(1.35);pivot.position.set(-41,8.5,-30);group.add(pivot);pivot.updateMatrixWorld(true);
  for(const o of gate.children){const b=box(o);if(b.maxX>-37.25)throw Error('M16 original gate obstructs source approach');overhead.push(b);}
  for(const z of [-34.5,-25.5])place('P_WayfinderPier_side_-1_0',-34,z,F,.95,Math.PI/2,true);
  // Distinct ring chamber silhouette with actual original terminal pillars.
  for(const [x,z]of [[-15,-35],[15,-35],[-19,-20],[19,-20]])place('P_ChoirPillar_terminal_-1',x,z,F,1.1,0,true);
  // Far authored rift crystal geometry is scenery outside all ground and
  // source arena; never offered as a walkable bridge or invisible obstruction.
  for(const [id,x,z,y,s]of [['M13_M16_OrbitalCrystals_Batch_FarSky',4,-115,-22,.75],['M13_M16_OrbitalCrystals_Batch_Far',0,-58,-10,.82],['M13_M16_OrbitalCrystals_Batch_Far',-52,-10,-12,.75],['M13_M16_OrbitalCrystals_Batch_Far',52,-5,-12,.75]]){
   const o=place(id,x,z,y,s,0,false),b=bounds(o);if(z<-42&&b.max.z>-40)o.position.z-=b.max.z+40;if(x<-40&&b.max.x>-40)o.position.x-=b.max.x+40;if(x>40&&b.min.x<40)o.position.x+=40-b.min.x;
  }
  const reject=holes.map(v=>({...v,void:true})),boundary=[{minX:-60,maxX:-X,minZ:-60,maxZ:60},{minX:X,maxX:60,minZ:-60,maxZ:60},{minX:-60,maxX:60,minZ:-60,maxZ:-Z},{minX:-60,maxX:60,minZ:Z,maxZ:60}];
  const nav=new GridNav({boxes:[...boxes,...reject,...boundary],circles,bounds:50,cell:1});
  const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&slabs.some(([a,b,c,d])=>x>=a-1e-7&&x<=b+1e-7&&z>=c-1e-7&&z<=d+1e-7)&&x>=-X+r-1e-7&&x<=X-r+1e-7&&z>=-Z+r-1e-7&&z<=Z-r+1e-7&&holes.every(v=>{
   if(x>v.minX&&x<v.maxX&&z>v.minZ&&z<v.maxZ)return false;
   return Math.hypot(Math.max(v.minX-x,0,x-v.maxX),Math.max(v.minZ-z,0,z-v.maxZ))>=r-1e-7;});
  const distanceBox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
  function push(p,b,r){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)return;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}
  function project(p,r){if(supports(p.x,p.z,r))return;const candidates=slabs.map(([a,b,c,d])=>[clamp(p.x,a+r,b-r),clamp(p.z,c+r,d-r)]).filter(([x,z])=>supports(x,z,r));candidates.sort((a,b)=>Math.hypot(p.x-a[0],p.z-a[1])-Math.hypot(p.x-b[0],p.z-b[1]));if(candidates.length)[p.x,p.z]=candidates[0];else{p.x=0;p.z=11;}}
  function resolveXZ(p,r=.45,y=p.y){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}
   const solids=boxes.filter(b=>y<b.top-.005),legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distanceBox(x,z,b)>=r-1e-7);
   project(p,r);for(let i=0;i<6&&!legal(p.x,p.z);i++){for(const b of solids)push(p,b,r);project(p,r);}if(legal(p.x,p.z))return;
   const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
   const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,15);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
  }
  // Only actual rectangular, ray-visible mirror run tops are landable;
  // the irregular decorative debris does not fabricate a step platform.
  const fullWallSupport=(x,z,b,r)=>x>=b.minX+r-1e-7&&x<=b.maxX-r+1e-7&&z>=b.minZ+r-1e-7&&z<=b.maxZ-r+1e-7;
  function heroGroundHeight(x,z,y,r=.45){let f=supports(x,z,0)?F:-32;for(const b of walkTops)if(y>=b.top-.005&&fullWallSupport(x,z,b,r))f=Math.max(f,b.top);return f;}
  function resolveHeroVertical(p,vel,previousY,r=.45){if(!Number.isFinite(previousY)||!Number.isFinite(p.y)||!Number.isFinite(vel.y)||p.y>=previousY)return;let top=-Infinity;for(const b of walkTops)if(previousY>=b.top-.005&&p.y<=b.top&&fullWallSupport(p.x,p.z,b,r))top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}
  const spots=[];for(let x=-34;x<=34;x+=3)for(let z=-34;z<=34;z+=3)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M16 native spawn capacity');return out;}
  const padOwned=new Set();
  function setBeacon(){}
  function setGravPads(list=[]){for(const p of gravPads)safe(()=>p.group.removeFromParent());gravPads.length=0;for(const r of padOwned){owned.delete(r);safe(()=>r.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<2.35||!supports(x,z,2.35))throw Error('M16 source pad obstruction '+x+','+z+' '+nav.clearance(x,z));const g=new T.Group();group.add(g);g.position.set(x,F,z);const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);padOwned.add(m);padOwned.add(geo);const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:F,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}for(const b of beacons)if(b.group.visible)b.lampM.rotation.y+=dt;}
  // Static only; beacon nodes remain independent and real visibility can toggle.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||beacons.some(b=>o.parent===b.group))return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let merged=0;for(const list of buckets.values())if(list.length>1){const c=[];let g;try{for(const o of list)c.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(c,false);}finally{release(c);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M16_NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z]of [[0,11],MISSIONS[15].phases[1].pos,...MISSIONS[15].gravPads.map(p=>p.slice(0,2)),[-12,-26],[12,-26],[0,-26]])if(!supports(x,z,1.5)||nav.clearance(x,z)<1.5)throw Error('M16 source anchor blocked '+x+','+z);
  setGravPads(MISSIONS[15].gravPads);scene.add(group);
  return {chapterId:'M16.mirrorLabyrinth',group,pal,skyInfo:pal,boxes,overhead,walkTops,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:(x,z)=>supports(x,z,0)?F:-32,heroGroundHeight,resolveHeroVertical,resolveXZ,supports,setGravPads,setBeacon,update,dispose,setReflections(){},removeRelay(){},get relay(){return null;},stats:{chambers:5,mirrorRuns:3,tiles:tileCount,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
