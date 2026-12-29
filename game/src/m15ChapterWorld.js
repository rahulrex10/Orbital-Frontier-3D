/* Native M15 rebuilt Sunstone community. Actual named community/kit geometry,
 * wet irrigation and three streets. Only world geography; C01 escort and
 * optional C02 community recovery/refit remain separately owned. */
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MISSIONS} from './story.js';
const PINS={
 'm15_restored_community_named_scene.glb':'66c8bdf12a0e28dbdfcda1b7faff8302753e72dc3bd7e6740b018778a4e12c3b',
 'm15_restored_community_collisions.glb':'79aa3ff37023ddd503a6695bee80b7dc04bde7652a1af67db00e863dbf19df81',
 'm02_sunstone_modular_kit.glb':'ae56a8e02547b658b80f5482a1ccc6ad33b757cf09e114c9ab2e1407cc2e5274'
};
const sceneIds=['IrrigationCanal','CommunityTerrace','GardenTerrace','RestoredBridge','WorkshopRoof','Bench','ToolRack','MarketShade0','MarketShade1','Counter0','Counter1','GardenPlot0','GardenPlot1','GardenPlot2','RestoredTree0','RestoredTree1','RestoredTree3','GardenShrub0','GardenShrub1','Lamp0','Cliff_-1_0004','Cliff_1_0004','FarCliff_-1_0004','FarCliff_1_0004','FarPlot-1_0','FarPlot1_0','FarTree-1_0','FarTree1_0'];
const kitIds=['P_TerraceBlock','P_TerraceDoor','P_StoneParapet','P_CanalEdge','P_TerraceLantern','P_MarketCanopy','P_CanyonArch','P_RetainingWall'];
const F=.17,X=38,Z=39,CA=-16,CB=-10,bridgeZ=[-27,-6,8,30],bridges=bridgeZ.map(z=>[z-3,z+3]);
const holes=[];let from=-Z;for(const [a,b] of bridges){holes.push({minX:CA,maxX:CB,minZ:from,maxZ:a});from=b;}holes.push({minX:CA,maxX:CB,minZ:from,maxZ:Z});
const slabs=[[-X,CA,-Z,Z],[CB,X,-Z,Z],...bridges.map(([a,b])=>[CA,CB,a,b])];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),bounds=o=>new T.Box3().setFromObject(o,true);
const safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=s=>{for(const r of s)safe(()=>r.dispose?.());};
function box(o){const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};}
export function prepareM15NativeAssets(scene,collision,kit){
 const nodes={};for(const id of [...sceneIds,...kitIds]){const o=(kitIds.includes(id)?kit:scene)?.getObjectByName(id);if(!o?.isObject3D)throw Error('M15 native missing authored '+id);nodes[id]=o;}
 const proxies=['COL_CommunityTerrace','COL_GardenTerrace','COL_RestoredBridge'].map(id=>{const o=collision?.getObjectByName(id);if(!o)throw Error('M15 native original proxy missing '+id);const b=bounds(o),s=b.getSize(new T.Vector3());if(s.x<=0||s.z<=0||s.y<=0)throw Error('M15 native proxy size');return {id,size:s.toArray(),top:b.max.y};});
 const owned=new Set([...resources(scene),...resources(collision),...resources(kit)]);let closed=false;
 return {nodes,proxies,dispose(){if(closed)return;closed=true;release(owned);}};
}
export async function loadM15NativeAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,sha]of Object.entries(PINS)){
   if(!subtle||signal?.aborted)throw Error('M15 native SHA/cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M15 native SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M15 native decoded scene missing');roots.push(g.scene);if(signal?.aborted)throw Error('M15 native cancelled');
  }
  return prepareM15NativeAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM15NativeCommunity(scene,bundle,pal){
 if([...sceneIds,...kitIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.proxies?.length!==3)throw Error('M15 incomplete prepared native geography');
 const group=new T.Group();group.name='M15_Restored_Community_Streets_Native';
 const boxes=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),copies=new Map();
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.82,emissive,emissiveIntensity:emissive?.45:0});owned.add(m);return m;};
 const add=(g,m,x,y,z,parent=group)=>{owned.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);owned.add(c);}return copies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,z,y=F,scale=1,yaw=0,solid=true){
  const o=clone(id);o.name='M15_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 function flat(id,x,z,w,d,top){
  const o=place(id,x,z,F,1,0,false),b=bounds(o),s=b.getSize(new T.Vector3());
  o.scale.x*=w/s.x;o.scale.z*=d/s.z;o.updateMatrixWorld(true);const after=bounds(o),c=after.getCenter(new T.Vector3());o.position.x+=x-c.x;o.position.z+=z-c.z;o.position.y+=top-after.max.y;o.updateMatrixWorld(true);return o;
 }
 try{
  const earth=mat(0xb79d79),road=mat(0xd6c39c),plant=mat(0x66834c),stone=mat(0x9d886a),trim=mat(0x6c634d);
  // Broad community terrain only on real bank slabs and bridge spans. The
  // offset irrigation channel never covers the native entry or middle road.
  for(const [a,b,c,d]of slabs)add(new T.BoxGeometry(b-a,1.1,d-c),earth,(a+b)/2,F-.55,(c+d)/2);
  const water=flat('IrrigationCanal',(CA+CB)/2,0,CB-CA,Z*2,F-.48);water.name='M15_Original_Clean_Irrigation_Water';
  for(const x of [-26,2,25]){
   add(new T.BoxGeometry(9,.018,76),road,x,F+.009,0);
   for(const side of [-1,1])add(new T.BoxGeometry(.13,.022,76),trim,x+side*4.35,F+.011,0);
  }
  for(const z of bridgeZ){
   // Named original bridge beneath a flat native crosswalk slab, preserving
   // visual arches but not imposing the separate optional uneven walk route.
   const b=flat('RestoredBridge',(CA+CB)/2,z,CB-CA+1.2,6,F-.06);b.name='M15_Original_Restored_Bridge_'+z;
   add(new T.BoxGeometry(CB-CA+2,.025,6),road,(CA+CB)/2,F+.0125,z);
   add(new T.BoxGeometry(69,.014,5.5),road,0,F+.007,z);
   // Crossroads only overlay supported floor or the bridge span.
  }
  // Four physical breaks in the two canal rails correspond to true crossings.
  function rail(ax,az,bx,bz,outer=false){
   const d=Math.hypot(bx-ax,bz-az),dx=bx-ax,dz=bz-az;
   const o=add(new T.BoxGeometry(.3,outer?1.3:.75,d),stone,(ax+bx)/2,F+(outer?.65:.375),(az+bz)/2);o.rotation.y=Math.atan2(dx,dz);o.updateMatrixWorld(true);boxes.push(box(o));
   const cap=add(new T.BoxGeometry(.38,.07,d),trim,o.position.x,F+(outer?1.31:.76),o.position.z);cap.rotation.y=o.rotation.y;
  }
  for(const v of holes){rail(v.minX,v.minZ,v.minX,v.maxZ);rail(v.maxX,v.minZ,v.maxX,v.maxZ);}
  rail(-X,-Z,-X,Z,true);rail(X,-Z,X,Z,true);rail(-X,-Z,X,-Z,true);rail(-X,Z,X,Z,true);
  // Actual restored community market/garden visual footprints selected from
  // the named original scene. Keep physical shelter anchors clear for source.
  flat('CommunityTerrace',25,11,15,14,F+.026);
  flat('GardenTerrace',-26,-18,12,13,F+.025);
  for(const [x,z,yaw]of [[31,-19,0],[34,-10,Math.PI],[19,5,Math.PI/2],[31,20,Math.PI]]){
   place('P_TerraceBlock',x,z,F,1.15,yaw,true);
  }
  for(const [x,z,yaw]of [[35,-34,Math.PI/2],[-34,12,-Math.PI/2],[11,35,0]]){
   // Tangible shelter marker adjacent to (never on top of) source beacon.
   place('P_TerraceBlock',x,z,F,1,yaw,true);
   place('P_TerraceDoor',x+(x<0?1.1:-1.1),z-1,F,1,yaw,false);
  }
  for(const [i,[x,z]]of [[28,7],[28,13],[19,15],[15,29]].entries()){
   const id=i%2?'MarketShade1':'MarketShade0',o=place(id,x,z,F,1.2,0,true);
   place(i%2?'Counter1':'Counter0',x,z,F,1.2,0,false);
  }
  for(const [x,z]of [[-31,-20],[-23,-15],[-31,-8],[-23,17],[-31,24],[15,-15],[16,-8]]){
   place('GardenPlot0',x,z,F,1,0,true);add(new T.BoxGeometry(5,.016,3.6),plant,x,F+.008,z);
  }
  for(const [i,[x,z]]of [[-34,-24],[-19,-17],[-34,-3],[-19,21],[34,-12],[18,27],[33,31],[16,-20]].entries())place(['RestoredTree0','RestoredTree1','RestoredTree3'][i%3],x,z,F,.8,0,true);
  for(const [x,z]of [[-21,-34],[-21,33],[-8,-31],[-8,19],[14,6],[14,-3],[34,2],[14,23]])place('GardenShrub0',x,z,F,.8,0,true);
  for(const [x,z]of [[-7,-20],[-7,14],[9,-18],[9,14],[-35,-16],[-35,18],[35,-16],[35,18]])place('Lamp0',x,z,F,1,0,true);
  // Actual workshop silhouette, no duplicate refit interaction. Closed
  // rectangular stock cover below the original canopy matches its footprint.
  const shop=place('WorkshopRoof',28,-3,F,1,0,true),sb=bounds(shop),ss=sb.getSize(new T.Vector3());
  add(new T.BoxGeometry(ss.x,.85,ss.z),stone,28,F+.425,-3);
  place('Bench',28,1,F,1,0,true);
  place('ToolRack',32,-3,F,1,0,true);
  // Backdrop cliffs stay outside source bounds at all heights.
  for(const side of [-1,1])for(const z of [-38,-24,-10,4,18,32]){
   const o=place(side<0?'Cliff_-1_0004':'Cliff_1_0004',side*46,z,F-2,1.18,0,false),b=bounds(o);
   if(side<0&&b.max.x>-40)o.position.x-=b.max.x+40;if(side>0&&b.min.x<40)o.position.x+=40-b.min.x;
  }
  // The restored valley is visible at the end of each street rather than
  // a floating empty floor edge. These original kit/scene pieces are distant
  // framing beyond the real perimeter rail, not extra unbacked playable land.
  add(new T.BoxGeometry(82,.75,29),earth,0,F-.75/2-.22,-54.5);
  const backdrop=(id,x,z,y=F-.22,scale=1,yaw=0)=>{
   const o=place(id,x,z,y,scale,yaw,false),b=bounds(o);if(b.max.z>-40)o.position.z-=b.max.z+40;return o;
  };
  for(const x of [-26,2,25])backdrop('P_CanyonArch',x,-45,F-.22,1.65,0);
  for(const [x,z]of [[-35,-52],[-17,-50],[12,-51],[33,-51],[-11,-57],[22,-58]]){
   backdrop('P_TerraceBlock',x,z,F-.22,1.45,0);
   backdrop('P_TerraceDoor',x,z+2,F-.22,1.2,0);
  }
  for(const [i,x]of [-30,-20,-9,9,20,30].entries()){
   backdrop(i%2?'FarPlot1_0':'FarPlot-1_0',x,-56,F-.22,.95,0);
   backdrop(i%2?'FarTree1_0':'FarTree-1_0',x,-60,F-.22,1.15,0);
  }
  for(const [i,x]of [-39,-26,-13,0,13,26,39].entries())backdrop(i%2?'FarCliff_1_0004':'FarCliff_-1_0004',x,-68,F-3,1.65,0);
  const reject=holes.map(v=>({...v,void:true})),boundary=[{minX:-60,maxX:-X,minZ:-60,maxZ:60},{minX:X,maxX:60,minZ:-60,maxZ:60},{minX:-60,maxX:60,minZ:-60,maxZ:-Z},{minX:-60,maxX:60,minZ:Z,maxZ:60}];
  const nav=new GridNav({boxes:[...boxes,...reject,...boundary],circles,bounds:50,cell:1});
  const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-X+r-1e-7&&x<=X-r+1e-7&&z>=-Z+r-1e-7&&z<=Z-r+1e-7&&holes.every(v=>{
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
  const spots=[];for(let x=-34;x<=34;x+=4)for(let z=-34;z<=34;z+=4)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M15 native spawn capacity');return out;}
  const padOwned=new Set(),beaconMat=new T.MeshBasicMaterial({color:0x72ff91,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false});owned.add(beaconMat);
  for(let i=0;i<3;i++){const g=new T.Group();g.name='M15_Native_Rescue_Source_Beacon_'+i;group.add(g);g.visible=false;
   const ringM=new T.MeshBasicMaterial({color:0x7dff9a});owned.add(ringM);
   const ring=add(new T.TorusGeometry(1.25,.09,8,24),ringM,0,.08,0,g);ring.rotation.x=Math.PI/2;
   const pillar=add(new T.CylinderGeometry(.38,.75,12,10,1,true),beaconMat,0,6,0,g);
   const lamp=add(new T.OctahedronGeometry(.38),ringM,0,2,0,g);beacons.push({group:g,pillar,lampM:lamp,x:0,z:0});
  }
  function setBeacon(i,x,z,active){const b=beacons[i];if(!b)return;b.group.position.set(x,F,z);b.group.visible=!!active;b.x=x;b.z=z;}
  function setGravPads(list=[]){for(const p of gravPads)p.group.removeFromParent();gravPads.length=0;for(const r of padOwned){owned.delete(r);safe(()=>r.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<2.35||!supports(x,z,2.35))throw Error('M15 source pad obstruction '+x+','+z+' '+nav.clearance(x,z));const g=new T.Group();group.add(g);g.position.set(x,F,z);const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);padOwned.add(m);padOwned.add(geo);const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:F,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}for(const b of beacons)if(b.group.visible)b.lampM.rotation.y+=dt;}
  // Static only; beacon nodes remain independent and real visibility can toggle.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||beacons.some(b=>o.parent===b.group))return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let merged=0;for(const list of buckets.values())if(list.length>1){const c=[];let g;try{for(const o of list)c.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(c,false);}finally{release(c);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M15_NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z]of [[0,11],...MISSIONS[14].phases[1].points,...MISSIONS[14].gravPads.map(p=>p.slice(0,2)),[-12,-26],[12,-26],[0,-26]])if(!supports(x,z,1.5)||nav.clearance(x,z)<1.5)throw Error('M15 source anchor blocked '+x+','+z);
  setGravPads(MISSIONS[14].gravPads);scene.add(group);
  return {chapterId:'M15.restoredCommunity',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:(x,z)=>supports(x,z,0)?F:-32,resolveXZ,supports,setGravPads,setBeacon,update,dispose,setReflections(){},removeRelay(){},get relay(){return null;},stats:{streets:3,bridges:4,sourceAnchors:3,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
