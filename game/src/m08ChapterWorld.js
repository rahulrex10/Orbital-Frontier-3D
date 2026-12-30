// Native M08 observatory station for C01/C02 only. C03 hoverbike runtime
// owns its own route and remains untouched. Actual authored orbital kit/dock.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'M08_meridian_modular_kit.glb':'8f66086d36c2ef94e66fb2a90f1a66cd2920789c5701629ae9c2e2c7dd16517f',
 'm01_dock_station.glb':'747df9ccf9077c9b6b1dda88b53ab3b35f8d2d5a10e08d047ac26d26a2b62bf1',
 'm01_dock_kestrel.glb':'b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4',
 'lumen_modular_kit.glb':'b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a'
};
const kitIds=['P_MeridianStraightTrack','P_MeridianCatwalk4','P_MeridianServiceBridge','P_MeridianRescuePad','P_MeridianStationRib','P_MeridianRailing4','P_MeridianRelayConsole','P_MeridianCargoCrate','P_MeridianLantern','P_MeridianTrackSupport','P_MeridianSkywayTruss','P_MeridianWallPanel'];
const dockIds=['DockCollar_120',...Array.from({length:6},(_,i)=>'P_MeridianDockLatch_'+(121+i))];
const lumenIds=['P_LumenArmillary','P_LumenStarMap'];
const FLOOR=.17,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bounds=o=>new T.Box3().setFromObject(o,true);
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const disposeSet=s=>{for(const v of s)try{v.dispose?.();}catch{}};
const box=o=>{const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};};
export async function loadM08ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{for(const [n,sha]of Object.entries(PIN)){
  if(!subtle||signal.aborted)throw Error('M08 station SHA/cancelled');const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==sha||signal.aborted)throw Error('M08 station SHA/abort '+n);
  const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M08 station cancelled');
 }
 const [kit,dock,ship,lumen]=roots,nodes={};for(const id of [...kitIds,...dockIds,'Kestrel_Root',...lumenIds]){const root=kitIds.includes(id)?kit:dockIds.includes(id)?dock:id==='Kestrel_Root'?ship:lumen,o=root.getObjectByName(id);if(!o)throw Error('M08 station missing original node '+id);nodes[id]=o;}
 let closed=false;return{nodes,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(r=>[...resources(r)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
export function createM08ObservatoryStation(scene,bundle,pal){
 if([...kitIds,...dockIds,'Kestrel_Root',...lumenIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function'))throw Error('M08 incomplete prepared station');
 const group=new T.Group();group.name='M08_Nocturne_Observatory_Dock_Native';
 const boxes=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...resources(o)]));
 let closed=false;function dispose(){if(closed)return;closed=true;try{group.removeFromParent();}catch{}disposeSet(new Set([...owned,...resources(group)].filter(o=>!borrowed.has(o))));try{group.clear();}catch{}}
 try{
 const mk=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.73,metalness:.28,emissive,emissiveIntensity:emissive?.25:0});owned.add(m);return m;};
 const plate=mk(0x4a4c62),edge=mk(0x23283b),stripe=mk(0xaa9561),cyan=mk(0x47bfc2,0x1c7d82);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 function place(id,x,z,y=FLOOR,scale=1,yaw=0,solid=true){const o=bundle.nodes[id].clone(true);o.name='M08_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;}
 // Native octagonal orbital observatory, with an open central instrument
 // well. Actual left/right routes go AROUND the well and converge north at
 // the Warden forecourt; no generic square or city grid is used.
 const outline=[[-17,-35],[17,-35],[30,-22],[30,22],[17,35],[-17,35],[-30,22],[-30,-22]];
 const holeRadius=8.5,centerZ=-1,shape=new T.Shape();outline.forEach(([x,z],i)=>(i?shape.lineTo(x,-z):shape.moveTo(x,-z)));shape.closePath();
 const hole=new T.Path();for(let i=0;i<64;i++){const a=i*Math.PI*2/64,x=Math.cos(a)*holeRadius,z=centerZ+Math.sin(a)*holeRadius;i?hole.lineTo(x,-z):hole.moveTo(x,-z);}hole.closePath();shape.holes.push(hole);
 const slab=new T.ExtrudeGeometry(shape,{depth:1.3,bevelEnabled:false,curveSegments:1});slab.rotateX(-Math.PI/2);add(slab,plate,0,FLOOR-1.3,0).name='Actual_Observatory_Octagonal_Deck';
 // Real circular well guard and physical cylinder/AI radius. Upper ring and
 // the original armillary rise from below; the hole has no fake walk plane.
 const guard=add(new T.TorusGeometry(holeRadius+.05,.19,8,64),stripe,0,FLOOR+.8,centerZ);guard.rotation.x=Math.PI/2;
 for(let i=0;i<24;i++){const a=i*Math.PI/12;add(new T.CylinderGeometry(.13,.13,.8,6),edge,Math.cos(a)*(holeRadius+.05),FLOOR+.4,centerZ+Math.sin(a)*(holeRadius+.05));}
 circles.push({x:0,z:centerZ,r:holeRadius+.25,topY:FLOOR+1.0,void:true});
 place('P_LumenArmillary',0,centerZ,FLOOR-3.0,2.1,0,false);
 // Native collision-bound perimeter and actual visible rail, stepwise small
 // proxies along angled edges. Analytic hull clearance prevents AI corner cuts.
 for(let i=0;i<outline.length;i++){const [ax,az]=outline[i],[bx,bz]=outline[(i+1)%outline.length],d=Math.hypot(bx-ax,bz-az),steps=Math.ceil(d/3.8),yaw=Math.atan2(bx-ax,bz-az);
  for(let j=0;j<steps;j++){const t=(j+.5)/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t,o=place('P_MeridianRailing4',x,z,FLOOR,1,yaw,false);const bb=bounds(o),dim=bb.getSize(new T.Vector3());if(Math.max(dim.x,dim.z)>d/steps+1)throw Error('M08 rail scale');boxes.push(box(o));}
 }
 // Walkable original track sections as flush surface ribs, no collision step.
 for(const x of [-18,18])for(const z of [-21,-13,-5,3,11,19]){const o=place('P_MeridianStraightTrack',x,z,FLOOR-.99,1,0,false);o.position.y+=FLOOR+.025-bounds(o).max.y;o.updateMatrixWorld(true);}
 for(const [x,z]of [[0,17],[0,-22]]){const o=place('P_MeridianRescuePad',x,z,FLOOR-1.2,1,0,false);o.position.y+=FLOOR+.022-bounds(o).max.y;o.updateMatrixWorld(true);}
 // Actual upper service arcs accessible using existing native jet pads. Ground
 // height only offers their real platform when the player's feet can reach it.
 for(const sideSign of [-1,1])for(const z of [-17,16]){
  const x=sideSign*23,top=2.65,o=place('P_MeridianServiceBridge',x,z,top-.93,1,0,false),b=bounds(o);o.position.y+=top-b.max.y;o.updateMatrixWorld(true);
  const topBox=bounds(o),width=topBox.max.x-topBox.min.x,depth=topBox.max.z-topBox.min.z;
  add(new T.BoxGeometry(width,.14,depth),edge,x,top-.07,z);
  // Actual underside is y=1.722, just 1.552m from the standing floor.
  // Fill that unwalkable low clearance with a visible service base rather
  // than an invisible blocker. The same exact footprint is real cover/nav.
  add(new T.BoxGeometry(width,topBox.min.y-FLOOR,depth),edge,x,(topBox.min.y+FLOOR)/2,z).name='M08_Solid_Service_Platform_Base';
  const p={minX:topBox.min.x,maxX:topBox.max.x,minZ:topBox.min.z,maxZ:topBox.max.z,top,platform:true};
  platforms.push(p);boxes.push(p);
  place('P_MeridianTrackSupport',x,z,FLOOR-5,1,0,false);
 }
 for(const [x,z,yaw]of [[-13,16,Math.PI/4],[13,16,-Math.PI/4],[-16,-19,0],[16,-19,Math.PI]])place('P_MeridianRelayConsole',x,z,FLOOR,1.1,yaw,true);
 for(const [x,z]of [[-25,-12],[25,-12],[-25,9],[25,9],[-12,28],[12,28]])place('P_MeridianCargoCrate',x,z,FLOOR,1.25,0,true);
 for(const x of [-26,26])for(const z of [-20,1,20])place('P_MeridianLantern',x,z,FLOOR,1,0,true);
 // Real Dock Three assembly from the same station/ship reference as C03,
 // translated outside the combat deck where the flight sequence will depart.
 const dock=new T.Group();dock.name='M08_Original_Dock_Collar_And_Six_Latches';group.add(dock);
 for(const id of dockIds)dock.add(bundle.nodes[id].clone(true));dock.updateMatrixWorld(true);const dc=bounds(dock).getCenter(new T.Vector3());dock.position.set(-dc.x,6,-43-dc.z);dock.updateMatrixWorld(true);
 const ship=place('Kestrel_Root',0,-48,6,1.45,Math.PI,false);ship.name='M08_Original_Kestrel_Dock_Three_Backdrop';
 for(const z of [-35,-43,-51])for(const [id,y,scale]of [['P_MeridianStationRib',3.0,1.7],['P_MeridianSkywayTruss',13,1.5]]){
  const o=place(id,0,z,y,scale,0,false);const maxZ=bounds(o).max.z;
  // Backdrop is outside the playable deck at every height, not a hidden jet obstruction.
  if(maxZ>-36)o.position.z-=maxZ+36;
 }
 for(const x of [-11,11])for(const z of [-41,-49])place('P_MeridianTrackSupport',x,z,FLOOR-5,2,0,false);
 // No decorative floor below the viewing aperture; distant orbital panels
 // form the outside station structure, not a copied plaza skyline.
 for(const x of [-36,36])for(const z of [-21,0,21]){place('P_MeridianStationRib',x,z,FLOOR-3,2.2,Math.PI/2,false);place('P_MeridianWallPanel',x,z,FLOOR-2,2.8,Math.PI/2,false);}
 // Static material batching; original node names retained as anchors.
 group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){const c=[];let g;try{for(const o of list)c.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(c,false);}finally{disposeSet(c);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M08NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const n=new T.Object3D();n.name=old.name;n.position.copy(old.position);n.quaternion.copy(old.quaternion);n.scale.copy(old.scale);old.parent?.add(n);old.removeFromParent();}group.add(o);}
 const hullClearance=(x,z)=>Math.min(30-Math.abs(x),35-Math.abs(z),(52-Math.abs(x)-Math.abs(z))/Math.SQRT2);
 const nav=new GridNav({boxes,circles,bounds:40,cell:1}),baseClear=nav.clearance.bind(nav);nav.clearance=(x,z)=>Math.min(baseClear(x,z),hullClearance(x,z));
 const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&hullClearance(x,z)>=r-1e-7&&Math.hypot(x,z-centerZ)>=circles[0].r+r-1e-7;
 const topSupports=(p,x,z,r=.45)=>x>=p.minX+r-1e-7&&x<=p.maxX-r+1e-7&&z>=p.minZ+r-1e-7&&z<=p.maxZ-r+1e-7;
 const distanceBox=(x,z,b)=>{
  if(x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ)return -Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z);
  return Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 };
 function project(p,r){p.x=clamp(p.x,-30+r,30-r);p.z=clamp(p.z,-35+r,35-r);const over=Math.abs(p.x)+Math.abs(p.z)-(52-r*Math.SQRT2);if(over>0){p.x-=Math.sign(p.x)*over/2;p.z-=Math.sign(p.z)*over/2;}const dx=p.x,dz=p.z-centerZ,d=Math.hypot(dx,dz),rr=circles[0].r+r;if(d<rr){p.x=d>1e-6?dx*rr/d:rr;p.z=centerZ+(d>1e-6?dz*rr/d:0);}}
 function push(p,b,r){
  const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)return;
  if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
 }
 function resolveXZ(p,r=.45,y=p.y){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}
  const solids=boxes.filter(b=>y<b.top-(b.platform?.015:.4)),legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distanceBox(x,z,b)>=r-1e-7);
  project(p,r);for(let pass=0;pass<6&&!legal(p.x,p.z);pass++){for(const b of solids)push(p,b,r);project(p,r);}
  if(legal(p.x,p.z))return;
  const x0=p.x,z0=p.z;
  for(let d=.025;d<=3.01;d+=.025)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
  const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,12);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}
  p.x=0;p.z=11;
 }
 // Hook used only by the native hero's real vertical integration. Landing
 // from above is swept to the real roof before horizontal resolution; upward
 // side entry cannot tunnel into/through a solid platform from below.
 function resolvePlatformStep(p,r,previousFeet,verticalVelocity){
  if(!Number.isFinite(previousFeet)||!Number.isFinite(verticalVelocity))return;
  for(const b of platforms){
   if(verticalVelocity<=0&&previousFeet>=b.top&&p.y<=b.top&&topSupports(b,p.x,p.z,r)){p.y=b.top;return;}
   if(verticalVelocity>0&&previousFeet<b.top-.015&&p.y>=b.top-.015&&distanceBox(p.x,p.z,b)<r)push(p,b,r);
  }
 }
 function groundHeight(x,z,feetY=999){let h=FLOOR;for(const p of platforms)if(topSupports(p,x,z)&&p.top<=feetY+.015)h=Math.max(h,p.top);return h;}
 const spots=[];for(let x=-24;x<=24;x+=4)for(let z=-32;z<=32;z+=4)if(nav.clearance(x,z)>=1.8&&groundHeight(x,z)===FLOOR)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M08 native wave capacity');return out;}
 function setGravPads(list=[]){for(const p of gravPads){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}gravPads.length=0;for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M08 source pad collision');const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
 if(spots.length<25||[[0,11],[-18,-8],[18,-8],[0,22],[0,-26]].some(([x,z])=>nav.clearance(x,z)<1.5)){dispose();throw Error('M08 station route/pad capacity');}
 scene.add(group);return {chapterId:'M08.nocturneObservatoryDock',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,resolvePlatformStep,supports,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{deckSides:outline.length,aperture:holeRadius,upperArcs:platforms.length,realDockPieces:dockIds.length,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
