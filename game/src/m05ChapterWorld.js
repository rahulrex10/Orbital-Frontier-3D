// M05 native Meridian market/catwalk: spatial-only replacement of stock C01/C03.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const PINS={
 'M08_meridian_modular_kit.glb':'8f66086d36c2ef94e66fb2a90f1a66cd2920789c5701629ae9c2e2c7dd16517f'
};
const FLOOR=.17,VOID_FLOOR=-32,X=28,ZMIN=-46,ZMAX=32;
const required=['StraightTrack','Catwalk4','RescuePad','StationRib','SkywayTruss','ArchiveGate','RelayConsole','MarketCanopy','CargoCrate','Lantern','CitySpire','CityHall','TrackSupport'].map(n=>'P_Meridian'+n);
// Market wings open onto an elevated north archive causeway. The diagonal
// shoulder recesses leave a distinct T-shaped deck rather than the stock plaza.
export const M05_VOIDS=Object.freeze([[-28,-8,-46,-20],[8,28,-46,-20],[-28,-19,24,32],[21,28,26,32]].map(a=>Object.freeze({minX:a[0],maxX:a[1],minZ:a[2],maxZ:a[3]})));
const slabs=[[-28,28,-20,24],[-19,21,24,32],[21,28,24,26],[-8,8,-46,-20]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safe=f=>{try{f()}catch{}};
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const t of Object.values(m))if(t?.isTexture)set.add(t);}});return set;};
const release=set=>{for(const r of set)safe(()=>r.dispose?.());};
function bounds(o){return new T.Box3().setFromObject(o,true);}
function asBox(b){return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};}
function box(o){return asBox(bounds(o));}
// The authored truss mesh packs disconnected beam components by material.
// A whole-material AABB falsely fills the empty middle. Recover exact
// component extents via triangle connectivity and coincident source vertices.
function beamContacts(root){
 const out=[];root.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry,pos=geo.attributes.position,index=geo.index,n=index?.count??pos.count,parents=Array.from({length:pos.count},(_,i)=>i),points=[],seen=new Map();
  const find=i=>parents[i]===i?i:parents[i]=find(parents[i]),join=(a,b)=>{const x=find(a),y=find(b);if(x!==y)parents[x]=y;};
  for(let i=0;i<pos.count;i++){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);points.push(v);const k=v.toArray().map(x=>Math.round(x*1e5)).join(',');if(seen.has(k))join(i,seen.get(k));else seen.set(k,i);}
  for(let i=0;i<n;i+=3){const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;join(a,b);join(a,c);}
  const groups=new Map();points.forEach((p,i)=>{const k=find(i);if(!groups.has(k))groups.set(k,new T.Box3());groups.get(k).expandByPoint(p);});
  for(const b of groups.values())if(!b.isEmpty())out.push(asBox(b));
 });if(out.length!==24)throw Error('M05 authored beam components changed');return out;
}
export function prepareM05ChapterAssets(scene){
 const nodes={};for(const n of required){const o=scene?.getObjectByName(n);if(!o?.isObject3D)throw Error('Missing M05 authored '+n);nodes[n]=o;}
 const floor=bounds(nodes.P_MeridianStraightTrack),s=floor.getSize(new T.Vector3());if(Math.abs(s.x-7.2)>.01||Math.abs(s.z-8)>.01)throw Error('M05 source deck size');
 const ownership=resources(scene);let closed=false;
 return {nodes,dispose(){if(closed)return;closed=true;release(ownership);}};

}
export async function loadM05ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  if(!subtle)throw Error('M05 geometry SHA unavailable');
  for(const [name,sha] of Object.entries(PINS)){
   if(signal?.aborted)throw Error('M05 geography cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M05 geometry SHA/abort '+name);
   const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!gltf?.scene)throw Error('M05 missing scene');roots.push(gltf.scene);
   if(signal?.aborted)throw Error('M05 geometry cancelled');
  }
  return prepareM05ChapterAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM05ChapterWorld(scene,bundle,pal){
 if(required.some(id=>typeof bundle?.nodes?.[id]?.clone!=='function'))throw Error('M05 incomplete prepared geography');
 const group=new T.Group();group.name='M05_Meridian_Native_Market';
 pal={...pal,skyMid:0x18263c,fog:0x293c52,fogDensity:.01,sun:0xf5dbbf,hemiSky:0xa2c9db,hemiGnd:0x46536b};
 const owned=new Set(),materialCopies=new Map();
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const material=(c,emissive=0)=>{const m=new T.MeshStandardMaterial({color:c,metalness:.42,roughness:.64,emissive,emissiveIntensity:.8});owned.add(m);return m;};
 const add=(geo,mat,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!materialCopies.has(m)){const m2=m.clone();materialCopies.set(m,m2);owned.add(m2);}return materialCopies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,y,z,scale=1,yaw=0,solid=false){
  const o=clone(id);o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 try{
  const rail=material(0x536b7d),railGlow=material(0x91c4d1,0x2c647c);
  // Real source native deck pieces; trim never more than .04m from deck.
  let tileCount=0;
  for(const [x0,x1,z0,z1] of slabs){
   const nx=Math.ceil((x1-x0)/7.2),nz=Math.ceil((z1-z0)/8),w=(x1-x0)/nx,d=(z1-z0)/nz;
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const narrow=z1<=-20,id=narrow?'P_MeridianCatwalk4':'P_MeridianStraightTrack',o=clone(id),sx=narrow?2.65:7.2,sz=narrow?4:8;
    o.position.set(x0+(ix+.5)*w,FLOOR-.36,z0+(iz+.5)*d);o.scale.x*=w/sx;o.scale.z*=d/sz;o.name='M05_Deck_'+(++tileCount);group.add(o);
   }
  }
  const railLink=(ax,az,bx,bz)=>{
   const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
   const o=add(new T.BoxGeometry(.24,1,l),rail,(ax+bx)/2,FLOOR+.5,(az+bz)/2);o.rotation.y=Math.atan2(dx,dz);
   const g=add(new T.BoxGeometry(.28,.07,l),railGlow,o.position.x,FLOOR+1.04,o.position.z);g.rotation.y=o.rotation.y;
   o.updateMatrixWorld(true);boxes.push(box(o));
  };
  for(const [a,b,c,d] of [[-28,-20,-8,-20],[8,-20,28,-20],[-8,-20,-8,-46],[8,-20,8,-46],[-8,-46,8,-46],[-28,-20,-28,24],[28,-20,28,26],[-28,24,-19,24],[-19,24,-19,32],[-19,32,21,32],[21,32,21,26],[21,26,28,26]])railLink(a,b,c,d);
  // Occupied market booths: collision conservatively covers the entire
  // smaller stall footprint; both exact player choice pads remain open.
  for(const [x,z,s,yaw] of [[-22,-13,1.4,.3],[-8,-10,1.4,0],[8,-10,1.4,0],[22,-13,1.4,-.3],[-17,11,1.6,0],[17,11,1.6,0],[-8,21,1.3,.2],[8,21,1.3,-.2]])place('P_MeridianMarketCanopy',x,FLOOR,z,s,yaw,true);
  for(const [x,z] of [[-24,5],[24,5],[-11,4],[11,4],[-4,-18],[4,-18]])place('P_MeridianCargoCrate',x,FLOOR,z,1.4,0,true);
  for(const [x,z] of [[-25,-18],[25,-18],[-25,20],[25,20],[-6,-26],[6,-26],[-6,-38],[6,-38]])place('P_MeridianLantern',x,FLOOR,z,1,0,true);
  // Original archive gate and exact 02:14 relay approach. Gate is framed
  // behind the source marker, not installed over the destination.
  place('P_MeridianArchiveGate',0,FLOOR,-44.5,1.65,0,true);
  for(const side of [-1,1]){
   place('P_MeridianRelayConsole',side*4.3,FLOOR,-41,1.15,side*.2,true);
   place('P_MeridianCityHall',side*39,-2,0,2.2,0,false);
   for(const z of [20,-20,-40])place('P_MeridianCitySpire',side*35,-5,z,2.1,side*.2,false);
   for(const z of [-38,-25,0,18])place('P_MeridianTrackSupport',side*12,-7,z,1.2,0,false);
  }
  // Skyway truss geometry genuinely overhead; camera/shot cover uses each
  // original component's exact raised bounds, no phantom ground obstacle.
  for(const z of [-25,-33]){
   const truss=place('P_MeridianSkywayTruss',0,4.8,z,1.65,0,false);
   overhead.push(...beamContacts(truss));
   // Grounded steel support columns join the authored raised side trusses
   // to the deck; actual collision boxes stay well outside clear centreline.
   for(const side of [-1,1]){
    const col=add(new T.BoxGeometry(.52,4.7,.52),rail,side*5.95,FLOOR+2.35,z);col.updateMatrixWorld(true);boxes.push(box(col));
   }
  }
  // Occupied exterior supports frame the causeway outside the playable rim.
  for(const side of [-1,1])for(const z of [-28,-40]){
   place('P_MeridianStationRib',side*15,FLOOR,z,1.3,Math.PI/2,false);
   add(new T.BoxGeometry(3.4,2.4,12.3),rail,side*15,FLOOR-1.2,z);
  }
  // Navigation rejects every void and the outside of the narrow causeway.
  // Collision resolves these independent of elevation, while projectile cover
  // relies only on actual visible rail/props, not invisible giant blocker walls.
  const reject=M05_VOIDS.map(v=>({...v,top:FLOOR,bottom:FLOOR-1}));
  const boundary=[{minX:-60,maxX:-28,minZ:-60,maxZ:60},{minX:28,maxX:60,minZ:-60,maxZ:60},{minX:-60,maxX:60,minZ:-60,maxZ:-46},{minX:-60,maxX:60,minZ:32,maxZ:60}];
  const nav=new GridNav({boxes:[...boxes,...reject,...boundary],circles,bounds:52,cell:1});
  const push=(p,b,r)=>{const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)return;
   if(d>1e-8){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const rank=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=rank.indexOf(Math.min(...rank));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
  };
  // Native hero resolves to supported deck before normal ground collision;
  // an unsupported pickup/edge query must not report an invisible shaft floor.
  const groundHeight=(x,z)=>supports(x,z)?FLOOR:VOID_FLOOR;
  // Closed union of actual deck slabs rejects a zero-radius point on an
  // adjacent void seam or outer perimeter with no deck below it.
  const supports=(x,z,r=0)=>slabs.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)&&x>=-X+r-1e-6&&x<=X-r+1e-6&&z>=ZMIN+r-1e-6&&z<=ZMAX-r+1e-6&&M05_VOIDS.every(v=>{
    const dx=Math.max(v.minX-x,0,x-v.maxX),dz=Math.max(v.minZ-z,0,z-v.maxZ);return !(x>v.minX&&x<v.maxX&&z>v.minZ&&z<v.maxZ)&&Math.hypot(dx,dz)>=r-1e-6;});
  function resolveXZ(p,r=.45,feetY=p.y){
   p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);
   for(let pass=0;pass<12;pass++){const px=p.x,pz=p.z;
    for(const b of reject)push(p,b,r);
    for(const b of boxes)if(feetY<b.top-.04)push(p,b,r);
    // Source jet can reach the actual raised truss; low movement keeps the
    // open centre and passes beneath clear beams, without phantom floor walls.
    if(feetY+1.7>=4.8)for(const b of overhead)if(feetY<b.top-.04&&feetY+1.7>=b.bottom)push(p,b,r);
    p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);
    if(Math.abs(p.x-px)+Math.abs(p.z-pz)<1e-7)break;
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
   if(out.length!==count)throw Error('M05 native wave spawn capacity');return out;
  }
  const padOwned=new Set();
  function setGravPads(list=[]){
   const retired=gravPads.splice(0);for(const p of retired)safe(()=>p.group.removeFromParent());for(const a of padOwned){owned.delete(a);safe(()=>a.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power] of list){
    if(!supports(x,z,2.35)||nav.clearance(x,z)<2.35)throw Error('M05 exact source grav pad obstructed');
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
  for(const list of buckets.values())if(list.length>1){const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));let g;try{g=mergeGeometries(copies,false);}finally{for(const c of copies)c.dispose();}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M05_NativeBatch_'+batches++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z] of [[0,11],[0,-40],[-15,-12],[15,-12],[-18,-2],[18,-2],[0,20],[0,-30]])if(nav.clearance(x,z)<2||!supports(x,z,2))throw Error('M05 native source landmark blocked '+x+','+z);
  setGravPads([[-18,-2,.6,-.8,20],[18,-2,-.6,-.8,20],[0,20,0,-1,19],[0,-30,0,1,20]]);
  scene.add(group);
  return {chapterId:'M05.meridianMarket',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,supports,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{tileCount,batches,spots:spots.length,boxes:boxes.length}};
 }catch(err){dispose();throw err;}
}
// Only native M05 QA geography retry recognises the already-paid source
// outcome; no new reward or choice receipt authority is created.
export function restoredM05Choice(world,mi,pi,c,r,choices){
 return world?.chapterId==='M05.meridianMarket'&&mi===4&&pi===0&&c?.id==='ch05_timestamp'&&c.phaseIdx===0&&r?.id===c.id&&choices?.[c.id]===r.flag&&['A','B'].some(b=>r.flag===c['flag'+b]&&r.title===c['title'+b]&&r.reward===c['reward'+b]);
}
