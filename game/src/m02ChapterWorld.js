// Native M02 Sunstone C02/C03 fallback geography only; existing glider and quiet survey owners unchanged.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MISSIONS} from './story.js';
const PINS={
 'm02_sunstone_scene.glb':'01b7fa68444b2556b7ae11f0aaca75f1718f0747e0c19e75008f62a08a92696d',
 'm02_sunstone_collisions.glb':'dacf106bfc39283b19da9735a096802003350af5cb29b141f3e8a0475e85eb36',
 'm02_sunstone_modular_kit.glb':'ae56a8e02547b658b80f5482a1ccc6ad33b757cf09e114c9ab2e1407cc2e5274'
};
const sceneIds=['LeftGliderTerraceBlock','LeftGliderTerraceTop','LeftTerraceCanopy','Bridge_MidCanyon','M02_Glider_Interaction','DistantTerrace_-1_0','DistantTerrace_1_0'];
const kitIds=['P_CanyonCliff_A','P_CanyonCliff_B','P_TerraceBlock','P_TerraceDoor','P_TerraceLantern','P_MarketCanopy','P_CanyonArch','P_RetainingWall','P_RubbleScatter'];
const F=.17,RISE=.84,X=40,Z=34;
// Distinct lower settlement and raised east survey terrace, divided by a
// physical canyon. Two true sloped stone bridges preserve exact source pads
// and the east-beacon reach. Native x/z topology, not alternate glider route.
const slabs=[[-38,12,-32,32],[24,40,-14,32],[12,24,-11,1],[12,24,14,26]];
const xs=[...new Set([-X,X,...slabs.flatMap(([a,b])=>[a,b])])].sort((a,b)=>a-b),zs=[...new Set([-Z,Z,...slabs.flatMap(([, ,c,d])=>[c,d])])].sort((a,b)=>a-b);
const inside=(x,z)=>slabs.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d),holes=[];
for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];if(!inside((a+b)/2,(c+d)/2))holes.push({minX:a,maxX:b,minZ:c,maxZ:d});}
const surfaceY=x=>F+RISE*Math.max(0,Math.min(1,(x-12)/12));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),bounds=o=>new T.Box3().setFromObject(o,true);
const safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=s=>{for(const r of s)safe(()=>r.dispose?.());};
function box(o){const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};}
export function prepareM02NativeAssets(scene,collision,kit){
 const nodes={};for(const id of [...sceneIds,...kitIds]){const o=(kitIds.includes(id)?kit:scene)?.getObjectByName(id);if(!o?.isObject3D)throw Error('M02 native missing authored '+id);nodes[id]=o;}
 const proxies=['COL_LeftGliderTerraceTop','COL_BridgeDeck'].map(id=>{const o=collision?.getObjectByName(id);if(!o)throw Error('M02 native original proxy missing '+id);const b=bounds(o),s=b.getSize(new T.Vector3());if(s.x<=0||s.z<=0||Math.abs(b.max.y-5)>.02)throw Error('M02 source terrain proxy mismatch');return {id,size:s.toArray(),top:b.max.y};});
 const owned=new Set([...resources(scene),...resources(collision),...resources(kit)]);let closed=false;
 return {nodes,proxies,dispose(){if(closed)return;closed=true;release(owned);}};
}
export async function loadM02NativeAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,sha]of Object.entries(PINS)){
   if(!subtle||signal?.aborted)throw Error('M02 native SHA/cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M02 native SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M02 native decoded scene missing');roots.push(g.scene);if(signal?.aborted)throw Error('M02 native cancelled');
  }
  return prepareM02NativeAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM02NativeTerraces(scene,bundle,pal){
 if([...sceneIds,...kitIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.proxies?.length!==2)throw Error('M02 incomplete prepared native geography');

 const group=new T.Group();group.name='M02_Native_Sunstone_East_Terrace';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),copies=new Map();
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.82,emissive,emissiveIntensity:emissive?.45:0});owned.add(m);return m;};
 const add=(g,m,x,y,z,parent=group)=>{owned.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);owned.add(c);}return copies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,z,y=F,scale=1,yaw=0,solid=true){
  const o=clone(id);o.name='M02_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 function flat(id,x,z,w,d,top){
  const o=place(id,x,z,F,1,0,false),b=bounds(o),s=b.getSize(new T.Vector3());
  o.scale.x*=w/s.x;o.scale.z*=d/s.z;o.updateMatrixWorld(true);const after=bounds(o),c=after.getCenter(new T.Vector3());o.position.x+=x-c.x;o.position.z+=z-c.z;o.position.y+=top-after.max.y;o.updateMatrixWorld(true);return o;
 }
 try{
  const earth=mat(0xb1936b),stone=mat(0xcebc9a),road=mat(0x988367),trim=mat(0x806343),paint=mat(0xb89f78);
  // Actual source glider-terrace tops tiled into physically supported banks.
  // Real matching sub-deck closes exact tile seams; nothing spans the canyon
  // except the two explicit sloping bridges.
  let tiles=0;
  for(const [x0,x1,z0,z1]of slabs.slice(0,2)){
   const y=surfaceY(x0),nx=Math.ceil((x1-x0)/6.6),nz=Math.ceil((z1-z0)/6.25),w=(x1-x0)/nx,d=(z1-z0)/nz;
   add(new T.BoxGeometry(x1-x0,2.8,z1-z0),earth,(x0+x1)/2,y-1.407,(z0+z1)/2);
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const o=clone('LeftGliderTerraceTop');o.scale.x*=w/bundle.proxies[0].size[0];o.scale.z*=d/bundle.proxies[0].size[2];o.updateMatrixWorld(true);
    const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.x+=x0+(ix+.5)*w-c.x;o.position.z+=z0+(iz+.5)*d-c.z;o.position.y+=y-b.max.y;o.name='M02_SurfaceTerrace_'+(++tiles);group.add(o);
   }
  }
  // Distinct lower settlement paths converge on the two bridges instead
  // of another featureless tiled plaza. These are real thin ground inlays.
  for(const [x,z,w,d]of [[-17,0,6,59],[2,0,5,59],[-13,-6,46,5],[-13,20,46,5]])add(new T.BoxGeometry(w,.016,d),road,x,F+(w>d?.018:.008),z);
  for(const z of [-6,20])add(new T.BoxGeometry(8,.016,5),paint,33,surfaceY(24)+.008,z);
  // True custom sloped deck prism atop the actual original bridge arch
  // geometry. Its top mesh and native groundHeight use exactly the same
  // linear function: 0.84m rise over 12m, 4.0 degree grade.
  function wedge(x0,x1,z0,z1){
   const a=surfaceY(x0),b=surfaceY(x1),bottom=-.8;
   const verts=[x0,a,z0,x0,a,z1,x1,b,z1,x1,b,z0,x0,bottom,z0,x0,bottom,z1,x1,bottom,z1,x1,bottom,z0];
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex([0,1,2,0,2,3,4,7,6,4,6,5,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);g.computeVertexNormals();
   add(g,stone,0,0,0);
   // Short conservative upper envelopes contain the real rising face. The
   // old lower-end sample let camera/shot enter the visible slope before
   // the next strip. Ground support remains the exact linear function.
   for(let x=x0;x<x1-.0001;x+=.25){const hi=Math.min(x+.25,x1);overhead.push({minX:x,maxX:hi,minZ:z0,maxZ:z1,top:surfaceY(hi),bottom});}
   const bridge=flat('Bridge_MidCanyon',(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,F-.09);bridge.name='M02_Original_Supporting_Bridge_'+z0;
  }
  for(const s of slabs.slice(2))wedge(...s);
  // Raised east platform retaining faces cover only actual solid beneath it.
  overhead.push({minX:24,maxX:40,minZ:-14,maxZ:32,bottom:surfaceY(24)-2.807,top:surfaceY(24)-.007});
  function rail(ax,az,bx,bz){
   const ay=surfaceY(ax),by=surfaceY(bx),dx=bx-ax,dz=bz-az,dy=by-ay,d=Math.hypot(dx,dy,dz);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(dx,dy,dz).normalize());
   const o=add(new T.BoxGeometry(.32,.82,d),trim,(ax+bx)/2,(ay+by)/2+.41,(az+bz)/2);o.quaternion.copy(q);o.updateMatrixWorld(true);
   const cap=add(new T.BoxGeometry(.39,.065,d),paint,o.position.x,(ay+by)/2+.84,o.position.z);cap.quaternion.copy(q);cap.updateMatrixWorld(true);
   // A single long AABB along a rising rail falsely blocks above the low
   // end. Recover local transformed cuboid contacts, preserving the actual
   // continuous rail/trim and using the same solids for ground and jet cover.
   const segments=Math.abs(dy)>.001?Math.ceil(d/.25):1;
   for(let i=0;i<segments;i++){
    const b=new T.Box3();for(const mesh of [o,cap]){const {width,height,depth}=mesh.geometry.parameters,z0=depth*(i/segments-.5),z1=depth*((i+1)/segments-.5);
     for(const lx of [-width/2,width/2])for(const ly of [-height/2,height/2])for(const lz of [z0,z1])b.expandByPoint(new T.Vector3(lx,ly,lz).applyMatrix4(mesh.matrixWorld));}
    boxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y});
   }
  }
  for(const x of xs)for(let j=1;j<zs.length;j++){const a=zs[j-1],b=zs[j],z=(a+b)/2;if(inside(x-.02,z)!==inside(x+.02,z))rail(x,a,x,b);}
  for(const z of zs)for(let j=1;j<xs.length;j++){const a=xs[j-1],b=xs[j],x=(a+b)/2;if(inside(x,z-.02)!==inside(x,z+.02))rail(a,z,b,z);}
  // Lower Sunstone market lanes and housing, physically separated by
  // original retaining blocks. Staggered courtyards stay clear of survey pad.
  for(const [x,z,yaw]of [[-30,-19,0],[-20,-22,.1],[-6,-23,0],[-30,15,0],[-23,25,0],[-7,26,0],[-29,-3,Math.PI/2]])place('P_TerraceBlock',x,z,F,1.25,yaw,true);
  for(const [x,z]of [[-22,-12],[-8,-12],[-27,6],[-12,17],[-6,5],[6,-15],[6,24]])place('LeftTerraceCanopy',x,z,F,1.35,0,true);
  // Original door facades make the terrace blocks recognisable as lived-in
  // Sunstone stone buildings. Each actual facade gets its own solid bounds.
  for(const [x,z,yaw]of [[-30,-16.2,0],[-20,-18.9,0],[-6,-19.8,0],[-30,18.2,0],[-23,28.2,0],[-7,29.2,0]])place('P_TerraceDoor',x,z,F,1.0,yaw,true);
  for(const [x,z]of [[-34,-29],[-34,26],[-13,-20],[-4,14],[6,-26],[8,29]])place('P_TerraceLantern',x,z,F,1.15,0,true);
  for(const [x,z,s]of [[-23,-29,1.2],[-11,-22,1.3],[-33,-10,1.2],[-24,17,1.2],[7,-7,1.3]])place('P_RubbleScatter',x,z,F,s,0,true);
  // East terrace is an actual higher destination with a distinctive glider
  // display (original named mesh), not a duplicated interaction.
  const H=surfaceY(24);
  place('LeftGliderTerraceBlock',33,-8,H,1.05,0,true);
  place('P_MarketCanopy',34,9,H,1.65,0,true);
  place('P_TerraceBlock',37,27,H,.85,Math.PI/2,true);
  const plinth=add(new T.BoxGeometry(2.2,.82,1.4),stone,37.2,H+.41,17);plinth.updateMatrixWorld(true);boxes.push(box(plinth));
  place('M02_Glider_Interaction',37.2,17,H+.82,1.6,0,true);
  for(const [x,z]of [[27,28],[27,-9],[38,13]])place('P_TerraceLantern',x,z,H,1,0,true);
  // Original canyon framing and hanging terraced settlements, outside
  // navigable upper surfaces at every height. Real deep canyon foundation.
  add(new T.BoxGeometry(92,.7,82),road,0,-12,0);
  for(const side of [-1,1])for(const z of [-33,-22,-11,0,11,22,33]){
   const o=place(side<0?'P_CanyonCliff_A':'P_CanyonCliff_B',side*52,z,-7,2.4,0,false),b=bounds(o);
   if(side<0&&b.max.x>-40)o.position.x-=b.max.x+40;if(side>0&&b.min.x<42)o.position.x+=42-b.min.x;
  }
  // Original far terraces sit on an actual distant ridge, not suspended
  // disconnected slabs. Ridge and all backdrop parts stay beyond playable rail.
  add(new T.BoxGeometry(91,4.3,22),earth,0,-4.15,-47);
  for(const [x,z]of [[-24,-43],[-4,-45],[18,-45],[32,-45]]){const o=place(x<0?'DistantTerrace_-1_0':'DistantTerrace_1_0',x,z,-2,1.5,0,false),b=bounds(o);if(b.max.z>-34)o.position.z-=b.max.z+34;}
  for(const x of [-35,-22,-8,8,22,35]){const o=place(x<0?'P_CanyonCliff_A':'P_CanyonCliff_B',x,-58,-5,2.5,0,false),b=bounds(o);if(b.max.z>-34)o.position.z-=b.max.z+34;}
  for(const x of [-15,10])place('P_CanyonArch',x,-39,-2,1.45,0,false);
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
   const solids=boxes.filter(b=>y<b.top-.015),legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distanceBox(x,z,b)>=r-1e-7);
   project(p,r);for(let i=0;i<6&&!legal(p.x,p.z);i++){for(const b of solids)push(p,b,r);project(p,r);}if(legal(p.x,p.z))return;
   const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
   const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,15);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
  }
  const spots=[];for(let x=-34;x<=34;x+=3)for(let z=-34;z<=34;z+=3)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M02 native spawn capacity');return out;}
  const padOwned=new Set();
  function setBeacon(){}
  function setGravPads(list=[]){const old=gravPads.splice(0);for(const p of old)safe(()=>p.group.removeFromParent());for(const r of padOwned){owned.delete(r);safe(()=>r.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<2.35||!supports(x,z,2.35))throw Error('M02 source pad obstruction '+x+','+z+' '+nav.clearance(x,z));const g=new T.Group();group.add(g);g.position.set(x,surfaceY(x),z);const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);padOwned.add(m);padOwned.add(geo);const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:surfaceY(x),dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}for(const b of beacons)if(b.group.visible)b.lampM.rotation.y+=dt;}
  // Static only; beacon nodes remain independent and real visibility can toggle.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||beacons.some(b=>o.parent===b.group))return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let merged=0;for(const list of buckets.values())if(list.length>1){const c=[];let g;try{for(const o of list)c.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(c,false);}finally{release(c);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M02_NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z]of [[0,11],MISSIONS[1].phases[2].pos,...MISSIONS[1].gravPads.map(p=>p.slice(0,2))])if(!supports(x,z,1.5)||nav.clearance(x,z)<1.5)throw Error('M02 source anchor blocked '+x+','+z);
  setGravPads(MISSIONS[1].gravPads);scene.add(group);
  return {chapterId:'M02.sunstoneTerraceApproach',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:(x,z)=>supports(x,z,0)?surfaceY(x):-32,resolveXZ,supports,setGravPads,setBeacon,update,dispose,setReflections(){},removeRelay(){},get relay(){return null;},stats:{terraces:2,ramps:2,tiles,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
