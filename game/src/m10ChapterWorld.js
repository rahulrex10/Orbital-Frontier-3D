// Native M10 evacuation depot: visual/topological continuation of the existing
// physical rover prelude, not a second copy of C01 or a new reward authority.
// C02/C03 share the same persistent depot; original source owns each shelter.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'meridian_assembled_scene.glb':'747df9ccf9077c9b6b1dda88b53ab3b35f8d2d5a10e08d047ac26d26a2b62bf1',
 'meridian_collision_proxies.glb':'73d44bd7b6a55b9e5d0577a976a6c54b0377b37f573bd59eb360db6691b263c9',
 'BasinRescueRover_base.glb':'ffdca21986c1d524d819190537fff495b1244ab4b4d478c9431fb18717f72af7',
 'BasinRescueRover_collision.glb':'096ab1585ccecb9f11fd1a704329ab9f5155783902ccb5aea3478132dd718231'
};
const required=['RescuePad_116','P_MeridianRescueBeacon_117','P_MeridianRailing4_118','P_MeridianRailing4_119','P_MeridianStationRib_036','P_MeridianStationRib_038','P_MeridianSkywayTruss_035','MainTrack_005','P_MeridianCargoCrate_107','P_MeridianWallPanel_113','P_MeridianRelayConsole_106','P_MeridianMarketCanopy_104','DockCollar_120','P_MeridianLantern_191','P_MeridianLaneBarrier_199'];
const proxyRequired=['C_RescuePad','C_RescueBeacon','C_RescueOuterRail_10','C_RescueOuterRail_14','C_Rib_19_-1','C_Rib_19_1','C_Rib_27_-1','C_Rib_27_1'];
const FLOOR=.17,LIMIT=35,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const t of Object.values(m))if(t?.isTexture)set.add(t);}});return set;};
const disposeSet=set=>{for(const r of set)try{r.dispose?.();}catch{}};
const getbox=o=>new T.Box3().setFromObject(o,true);
const aabb=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y});
export async function loadM10ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,sha] of Object.entries(PIN)){
   if(!subtle||signal.aborted)throw Error('M10 geography SHA/cancellation');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
   if(h!==sha||signal.aborted)throw Error('M10 geography asset SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M10 geography cancelled');
  }
  const [assembly,col,rover,roverCol]=roots,nodes={},proxies={};
  for(const n of required){const o=assembly.getObjectByName(n);if(!o)throw Error('M10 missing Meridian asset '+n);nodes[n]=o;}
  for(const n of proxyRequired){const o=col.getObjectByName(n);if(!o)throw Error('M10 missing authored collision '+n);proxies[n]=o;}
  if(!rover.getObjectByName('BasinRescueRoverRoot')||!roverCol.getObjectByName('BasinRescueRoverCollisionRoot'))throw Error('M10 missing rover geometry');
  let closed=false;return {nodes,proxies,rover,roverCol,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
export function createM10DepotWorld(scene,bundle,pal){
 if(!bundle?.nodes||required.some(n=>!bundle.nodes[n])||!bundle.proxies||proxyRequired.some(n=>!bundle.proxies[n])||!bundle.rover||!bundle.roverCol)throw Error('M10 incomplete prepared geography');
 const group=new T.Group();group.name='M10_Meridian_Rescue_Depot_Native';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 const borrowed=new Set([...Object.values(bundle.nodes),bundle.rover].flatMap(n=>[...resources(n)])),owned=new Set();
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.88,metalness:.14,emissive,emissiveIntensity:emissive?.7:0});owned.add(m);return m;};
 const slab=mat(0x686c68),steel=mat(0x324a51),lane=mat(0x38494b),stripe=mat(0xb8a063),canvas=mat(0x829891),alpha=mat(0x456e79),bravo=mat(0x89814e),lamp=mat(0x71ede1,0x218e87);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const solid=o=>{o.updateMatrixWorld(true);boxes.push(aabb(getbox(o)));return o;};
 function place(id,x,z,y=FLOOR,scale=1,yaw=0,collision=true,parent=group){
  const o=bundle.nodes[id].clone(true);o.name='Depot_'+id+'_'+parent.children.length;
  o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=getbox(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);parent.add(o);o.updateMatrixWorld(true);if(collision)boxes.push(aabb(getbox(o)));return o;
 }
 // Continuous industrial deck, cut around the original rover transfer pad
 // to preserve its actual top surface without overlapping coplanar floors.
 const baseRects=[[-35,35,-35,-32],[-35,13.4,-32,0],[20.6,35,-32,0],[-35,-5,0,8],[5,35,0,8],[-35,35,8,35]];
 for(const [a,b,c,d]of baseRects)add(new T.BoxGeometry(b-a,1.3,d-c),slab,(a+b)/2,FLOOR-.65,(c+d)/2);
 // The slightly lower substrate supports any clipped corners of the authored pad.
 add(new T.BoxGeometry(10,1.28,8),slab,0,FLOOR-.66,4);
 // Same flush substrate under source track rectangles: original visual deck
 // sits at native contact height without coplanar overlays.
 add(new T.BoxGeometry(7.2,1.24,32),slab,17,FLOOR-.66,-16);
 const transfer=new T.Group();transfer.name='M10_Original_Rover_Transfer_Pad';transfer.position.set(-8.600000381469727,FLOOR-.36,16);group.add(transfer);
 for(const n of ['RescuePad_116','P_MeridianRescueBeacon_117','P_MeridianRailing4_118','P_MeridianRailing4_119'])transfer.add(bundle.nodes[n].clone(true));
 transfer.updateMatrixWorld(true);
 for(const n of ['C_RescueBeacon','C_RescueOuterRail_10','C_RescueOuterRail_14']){
  bundle.proxies[n].updateMatrixWorld(true);const b=getbox(bundle.proxies[n]).applyMatrix4(transfer.matrixWorld);boxes.push(aabb(b));
 }
 // Exact original final rover pose and pad arrangement, translated as a parked
 // landmark. C01 keeps its own optional driving scene and stock flight handoff.
 const parked=new T.Group();parked.name='M10_Original_Basin_Rescue_Rover';parked.position.set(-.7,FLOOR,4);parked.rotation.y=-Math.PI/2;group.add(parked);parked.add(bundle.rover.clone(true));parked.updateMatrixWorld(true);
 bundle.roverCol.updateMatrixWorld(true);boxes.push(aabb(getbox(bundle.roverCol).applyMatrix4(parked.matrixWorld)));
 // In addition to the source chassis proxy, exact full visual bounds prevent
 // players intersecting the parked wheels and bumper.
 boxes.push(aabb(getbox(parked)));
 // Ordered service roads explicitly join the rover pad, west shelter, north
 // depot loop and Bravo's southern exit without overlapping paint.
 for(const [x,z,w,l]of [[0,11,10,6],[-17.5,9,25,6],[9,9,8,6],[8,16,8,8],[8,29,8,8],[-20,0,8,12]])add(new T.BoxGeometry(w,.012,l),lane,x,FLOOR+.006,z);
 for(const [x,z,w,l]of [[-17.5,6,25,.12],[-17.5,12,25,.12],[4,16,.12,8],[12,16,.12,8]])add(new T.BoxGeometry(w,.008,l),stripe,x,FLOOR+.016,z);
 // Alpha uses the source Meridian station ribs/truss and collision leg proxies.
 // The original track geometry is reusable overhead and is not a fake plaza.
 const alphaRoot=new T.Group();alphaRoot.name='M10_Shelter_Alpha_Original_Truss';alphaRoot.position.set(-20,FLOOR+.1,33);alphaRoot.scale.set(1.25,1,1);group.add(alphaRoot);
 for(const n of ['P_MeridianStationRib_036','P_MeridianStationRib_038','P_MeridianSkywayTruss_035'])alphaRoot.add(bundle.nodes[n].clone(true));
 alphaRoot.updateMatrixWorld(true);
 for(const n of ['C_Rib_19_-1','C_Rib_19_1','C_Rib_27_-1','C_Rib_27_1']){
  const p=bundle.proxies[n];p.updateMatrixWorld(true);boxes.push(aabb(getbox(p).applyMatrix4(alphaRoot.matrixWorld)));
 }
 // Alpha original arch is open underneath; the roof/rib top blocks only high
 // flight through the actual overhead opening, not normal ground navigation.
 for(const n of alphaRoot.children){const b=getbox(n);overhead.push({...aabb(b),bottom:FLOOR+4.2});}
 for(const z of [8,12])place('P_MeridianWallPanel_113',-27,z,FLOOR,1.25,0,true);
 for(const [x,z]of [[-27,17],[-13,17],[-28,3],[-13,3]])place('P_MeridianLantern_191',x,z,FLOOR,1.25,0,true);
 place('P_MeridianRelayConsole_106',-25,7,FLOOR,1.4,0,true);
 // Bravo is a distinct covered loading bay: a lower rectangular evacuation
 // awning open toward the depot, real legs/walls and cargo lanes.
 const bravoRoot=new T.Group();bravoRoot.name='M10_Shelter_Bravo_Loading_Bay';group.add(bravoRoot);
 for(const x of [2,14])for(const z of [15,25])solid(add(new T.BoxGeometry(.62,4.7,.62),steel,x,FLOOR+2.35,z,bravoRoot));
 const roof=add(new T.BoxGeometry(13,0.38,11),bravo,8,FLOOR+4.8,20,bravoRoot);roof.updateMatrixWorld(true);const roofBox=getbox(roof);overhead.push({...aabb(roofBox),bottom:roofBox.min.y});
 for(const z of [16.2,23.8])add(new T.BoxGeometry(13,.17,.19),stripe,8,FLOOR+5.05,z,bravoRoot);
 for(const x of [0.9,15.1])for(const z of [19,22])place('P_MeridianWallPanel_113',x,z,FLOOR,1.12,0,true);
 for(const x of [3.9,12.1])place('P_MeridianLantern_191',x,26,FLOOR,1.15,0,true);
 place('P_MeridianRelayConsole_106',13,22,FLOOR,1.2,Math.PI,true);
 // Permanent cargo island makes shelter-to-shelter travel an actual detour.
 // Two independently colored warehouse/flank blocks define the loading alleys.
 function warehouse(x,z,w,l,h){solid(add(new T.BoxGeometry(w,h,l),steel,x,FLOOR+h/2,z));add(new T.BoxGeometry(w+.3,.18,l+.3),stripe,x,FLOOR+h+.09,z);
  for(let dx=-w/2+.6;dx<w/2;dx+=2.2)add(new T.BoxGeometry(.18,h+.03,.06),canvas,x+dx,FLOOR+h/2,z+l/2+.04);
  // Visible recessed loading-door panels and vents match the industrial depot.
  const dw=Math.min(3.6,w*.55),dh=Math.min(3.65,h*.64);
  add(new T.BoxGeometry(dw,dh,.10),lane,x,FLOOR+dh/2,z+l/2+.085);
  for(const t of [-1,1])add(new T.BoxGeometry(.14,dh,.13),stripe,x+t*dw/2,FLOOR+dh/2,z+l/2+.1);
  for(let dy=.5;dy<dh;dy+=.45)add(new T.BoxGeometry(dw,.035,.12),canvas,x,FLOOR+dy,z+l/2+.10);
  add(new T.BoxGeometry(dw+.26,.2,.13),stripe,x,FLOOR+dh,z+l/2+.1);
 }
 warehouse(-6,22,6.5,15,5.2);
 warehouse(-5,-18,14,14,7.5);
 warehouse(28,-10,8,24,5.8);
 // Actual original Meridian track slabs repeated as a visually distinct raised
 // rail strip (2 cm trim above the shared native deck; no hidden collision).
 for(const z of [-28,-20,-12,-4]){const o=place('MainTrack_005',17,z,FLOOR-1,1,0,false);
  const b=getbox(o);o.position.y+=FLOOR+.024-b.max.y;o.updateMatrixWorld(true);}
 for(const z of [-29,-21,-13,-5])for(const x of [11.7,22.3])place('P_MeridianLantern_191',x,z,FLOOR,1.1,0,true);
 for(const [x,z,scale]of [[-30,-14,2],[-30,-9,1.6],[-17,-13,1.35],[-14,-25,1.7],[7,-17,1.5],[7,-22,1.4],[25,22,1.7],[25,27,1.7],[20,12,1.5],[-29,28,1.8]])place('P_MeridianCargoCrate_107',x,z,FLOOR,scale,.3,true);
 for(const [x,z]of [[-27,-9],[-10,-5],[6,-7],[24,8]])place('P_MeridianLaneBarrier_199',x,z,FLOOR,1.2,Math.PI/2,true);
 place('P_MeridianMarketCanopy_104',-26,-23,FLOOR,1.5,.3,true);
 // Actual Meridian evacuation dock collar at the far outer landing approach:
 // visible from Bravo, beyond the playable railing, not an interactable claim.
 place('DockCollar_120',24,43,FLOOR-1,1.25,Math.PI,false);
 // Native collision envelope aligns with visible perimeter barriers.
 for(const side of [-1,1]){
  solid(add(new T.BoxGeometry(1,2.9,72),steel,side*35.5,FLOOR+1.45,0));
  solid(add(new T.BoxGeometry(72,2.9,1),steel,0,FLOOR+1.45,side*35.5));
 }
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 function resolveXZ(p,r=.45,feetY=p.y){
  p.x=clamp(p.x,-LIMIT+r,LIMIT-r);p.z=clamp(p.z,-LIMIT+r,LIMIT-r);
  for(let pass=0;pass<4;pass++){
   for(const c of circles){if(feetY>=c.topY-.4)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),rr=c.r+r;if(d<rr){p.x=c.x+(d?dx/d:1)*rr;p.z=c.z+(d?dz/d:0)*rr;}}
   for(const b of [...boxes,...overhead]){
    if(feetY>=b.top-.4||(b.bottom!==undefined&&feetY+1.7<b.bottom))continue;
    const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const sides=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=sides.indexOf(Math.min(...sides));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
   }
  }
  p.x=clamp(p.x,-LIMIT+r,LIMIT-r);p.z=clamp(p.z,-LIMIT+r,LIMIT-r);
 }
 // Hero-only swept vertical contact with raised collision envelopes. Native
 // ground-only actors and source spawn/reset anchors still use the deck.
 const roofOverlap=(x,z,b,r)=>{const dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);return dx*dx+dz*dz<=r*r;};
 function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){
  if(!(Number.isFinite(previousY)&&Number.isFinite(p.y)&&Number.isFinite(vel.y)))return;
  if(p.y>previousY){let ceiling=Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005)ceiling=Math.min(ceiling,b.bottom-height-.012);if(Number.isFinite(ceiling)){p.y=Math.min(p.y,ceiling);vel.y=Math.min(0,vel.y);}}
  else if(p.y<previousY){let top=-Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY>=b.top-.005&&p.y<=b.top)top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}
 }
 function heroGroundHeight(x,z,y,r=.45){let floor=FLOOR;for(const b of overhead)if(y>=b.top-.005&&roofOverlap(x,z,b,r))floor=Math.max(floor,b.top);return floor;}
 const spots=[];for(let z=-32;z<=32;z+=4)for(let x=-32;x<=32;x+=4)if(nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){
  const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&nav.clearance(...p)>=1.8&&avoid.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=10));
  const out=[];const score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;
  while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}
  if(out.length!==count)throw Error('M10 depot spawn capacity');return out;
 }
 // Static batching uses world-transformed geometry and semantic anchors, but
 // native relay and pads are created later and stay independently owned.
 group.updateMatrixWorld(true);const buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||o.isSkinnedMesh)return;const key=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);});
 let merged=0;
 for(const list of buckets.values())if(list.length>1){
  const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)),g=mergeGeometries(copies,false);copies.forEach(c=>c.dispose());if(!g)continue;
  const o=new T.Mesh(g,list[0].material);o.name='M10NativeDepotBatch_'+merged++;o.receiveShadow=true;owned.add(g);
  for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}
  group.add(o);
 }
 let relay=null;
 function removeRelay(){
  if(!relay)return;relay.group.removeFromParent();
  for(const r of resources(relay.group))if(!borrowed.has(r)&&r!==steel&&r!==lamp){owned.delete(r);r.dispose?.();}
  const i=circles.findIndex(c=>c.relay);if(i>=0)circles.splice(i,1);relay=null;nav.invalidate();
 }
 function createRelay(x,z,label){
  if(relay)removeRelay();
  if(!((x===-20&&z===10&&label==='Shelter Alpha')||(x===8&&z===20&&label==='Shelter Bravo'))||nav.clearance(x,z)<2.3)throw Error('M10 shelter source anchor unsafe');
  const g=new T.Group();g.name='M10_Defence_'+label.replaceAll(' ','_');g.position.set(x,FLOOR,z);group.add(g);
  add(new T.CylinderGeometry(1.5,2.05,.55,12),steel,0,.275,0,g);
  add(new T.CylinderGeometry(.36,.62,1.9,8),steel,0,1.5,0,g);
  const core=add(new T.OctahedronGeometry(.58),lamp,0,2.9,0,g);
  const ring1=add(new T.TorusGeometry(1.12,.08,7,28),lamp,0,2.9,0,g),ring2=add(new T.TorusGeometry(1.38,.07,7,28),lamp,0,2.9,0,g);
  circles.push({x,z,r:2.05,topY:FLOOR+3.5,relay:true});relay={x,z,label,group:g,core,ring1,ring2};nav.invalidate();return relay;
 }
 function setGravPads(list=[]){
  for(const p of gravPads){p.group.removeFromParent();for(const r of resources(p.group)){owned.delete(r);r.dispose?.();}}gravPads.length=0;
  for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M10 pad collision');const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);
   const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}
 }
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}if(relay){relay.ring1.rotation.x+=dt*1.8;relay.ring2.rotation.y+=dt*1.3;}}
 let closed=false;
 function dispose(){if(closed)return;closed=true;removeRelay();group.removeFromParent();disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));group.clear();}
 for(const [x,z,r]of [[0,11,1.4],[-20,10,2.3],[8,20,2.3],[-20,0,1],[20,0,1],[0,-26,1]])if(nav.clearance(x,z)<r){dispose();throw Error('M10 native anchor unsafe '+x+','+z+' '+nav.clearance(x,z));}
 scene.add(group);
 return {chapterId:'M10.meridianRescueDepot',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:()=>FLOOR,heroGroundHeight,resolveHeroVertical,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},createRelay,removeRelay,get relay(){return relay;},stats:{spots:spots.length,boxes:boxes.length,merged,persistentShelters:2,roverArrival:true}};
}
