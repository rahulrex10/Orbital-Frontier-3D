// Native QA M01 Nocturne escape district. Only geography: C01 guard/waves,
// C02 extraction and C03 docking/flight all retain original source ownership.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'frontier.glb':'1948609c8db57b95e206507709051c03613a73e18e5463da7b821f18d922506b',
 'M08_meridian_modular_kit.glb':'8f66086d36c2ef94e66fb2a90f1a66cd2920789c5701629ae9c2e2c7dd16517f',
 'm01_dock_station.glb':'747df9ccf9077c9b6b1dda88b53ab3b35f8d2d5a10e08d047ac26d26a2b62bf1'
};
const cityIds=['Nocturne'],kitIds=['P_MeridianCityHall','P_MeridianCitySpire','P_MeridianWallPanel','P_MeridianCargoCrate','P_MeridianLaneBarrier','P_MeridianLantern','P_MeridianServiceBridge','P_MeridianStationRib','P_MeridianSkywayTruss','P_MeridianTrackSupport','P_MeridianRelayConsole','P_MeridianMarketCanopy'],dockIds=['P_MeridianArchiveGate_102','P_MeridianRelayConsole_106','DockCollar_120',...Array.from({length:6},(_,i)=>'P_MeridianDockLatch_'+(121+i))],ids=[...cityIds,...kitIds,...dockIds];
const FLOOR=.17,X=30,ZMIN=-43,ZMAX=35,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bounds=o=>new T.Box3().setFromObject(o,true);
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const disposeSet=s=>{for(const r of s)try{r.dispose?.();}catch{}};
const asBox=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:b.min.y,top:b.max.y});
export async function loadM01ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{for(const [n,sha]of Object.entries(PIN)){
  if(signal.aborted||!subtle)throw Error('M01 geography cancelled/SHA unavailable');
  const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  if(h!==sha||signal.aborted)throw Error('M01 geography SHA/abort '+n);
  const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M01 geography cancelled');
 }
 const [city,kit,dock]=roots,nodes={};for(const id of ids){const root=cityIds.includes(id)?city:kitIds.includes(id)?kit:dock,o=root.getObjectByName(id);if(!o)throw Error('M01 original geography node missing '+id);nodes[id]=o;}
 let closed=false;return{nodes,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
// Actual standing-height triangles of the authored archive gate define
// contact at the two posts instead of filling its extraction aperture.
function gateContacts(root){
 const side=[new T.Box3(),new T.Box3()],low=FLOOR+.025,high=FLOOR+1.75;
 function clip(poly,y,above){const out=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],aa=above?a.y>=y:a.y<=y,bb=above?b.y>=y:b.y<=y;if(aa)out.push(a);if(aa!==bb)out.push(a.clone().lerp(b,(y-a.y)/(b.y-a.y)));}return out;}
 root.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,index=o.geometry.index,n=index?.count??pos.count;for(let i=0;i<n;i+=3){const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,index?index.getX(i+j):i+j).applyMatrix4(o.matrixWorld));for(const p of clip(clip(tri,low,true),high,false))side[p.x<0?0:1].expandByPoint(p);}});
 if(side.some(b=>b.isEmpty())||side[0].max.x>-1.4||side[1].min.x<1.4)throw Error('M01 gate standing aperture unsafe');
 return side.map(b=>({...asBox(b),bottom:FLOOR,top:bounds(root).max.y,gatePost:true}));
}
export function createM01NocturneDistrict(scene,bundle,pal){
 if(ids.some(id=>typeof bundle?.nodes?.[id]?.clone!=='function'))throw Error('M01 incomplete prepared geography');
 const group=new T.Group();group.name='M01_Nocturne_Archive_Escape_District_Native';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...resources(o)]));
 let closed=false;function dispose(){if(closed)return;closed=true;try{group.removeFromParent();}catch{}disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));try{group.clear();}catch{}}
 try{
 const mk=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.84,metalness:.18,emissive,emissiveIntensity:emissive?.35:0});owned.add(m);return m;};
 const pavement=mk(0x3c404c),alley=mk(0x282f3e),stone=mk(0x565265),border=mk(0x252837),bronze=mk(0xb19c6f),cyan=mk(0x4d9eaa,0x1d606c);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const solid=o=>{o.updateMatrixWorld(true);boxes.push(asBox(bounds(o)));return o;};
 function place(id,x,z,y=FLOOR,scale=1,yaw=0,collision=true){const o=bundle.nodes[id].clone(true);o.name='M01_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(collision)boxes.push(asBox(bounds(o)));return o;}
 // Urban street footprint, not orbital platform/plaza: close building blocks,
 // a terminal island, split service lanes and a dogleg toward the north gate.
 add(new T.BoxGeometry(60,1,78),pavement,0,FLOOR-.5,-4).name='Nocturne_Lower_Archive_Street';
 const roads=[[[0,30],[0,3],9],[[0,3],[-12,-5],8],[[-12,-5],[-12,-24],8],[[-12,-24],[0,-33],8],[[0,3],[14,-5],8],[[14,-5],[14,-17],8],[[14,-17],[8,-27],8],[[8,-27],[0,-33],8],[[0,-33],[0,-42],9],[[-24,0],[24,0],7],[[-24,-26],[24,-26],7]];
 let seq=0;for(const [a,b,width]of roads){const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),o=add(new T.BoxGeometry(width,.014,d+.55),alley,(a[0]+b[0])/2,FLOOR+.007+seq*.0015,(a[1]+b[1])/2);o.rotation.y=yaw;
  for(const s of [-1,1]){const offset=width/2-.23,mark=add(new T.BoxGeometry(.13,.009,d),bronze,(a[0]+b[0])/2+Math.cos(yaw)*offset,FLOOR+.022+seq*.0015,(a[1]+b[1])/2-Math.sin(yaw)*offset);mark.rotation.y=yaw;}seq++;
 }
 // Actual existing Nocturne architecture close alongside the streets: no
 // generic clocktower or Citadel. Each solid collision uses its visual bounds.
 const towers=[[-23,17,9,9,17,0,'P_MeridianCitySpire'],[23,25,10,10,22,.2,'P_MeridianCitySpire'],[-24,-9,10,9,13,.12,'P_MeridianCityHall'],[25,-13,11,10,21,0,'P_MeridianCitySpire'],[-23,-34,9,9,15,.12,'P_MeridianCitySpire'],[23,-35,10,10,12,-.1,'P_MeridianCityHall'],[-6,30,7,7,13,0,'P_MeridianCitySpire'],[6,30,7,7,16,.1,'P_MeridianCitySpire']];
 // The source Nocturne node is an entire floating city, not a human-scale
 // building. Keep one distant city landmark; use real individual authored
 // buildings at street scale instead of repeating a tiny whole-city prop.
 function tower(id,x,z,width,depth,height,yaw,y=FLOOR,collision=true){
  const o=place(id,x,z,y,1,yaw,false),b=bounds(o),sz=b.getSize(new T.Vector3());o.scale.x*=width/sz.x;o.scale.z*=depth/sz.z;o.scale.y*=height/sz.y;o.updateMatrixWorld(true);
  const bb=bounds(o),c=bb.getCenter(new T.Vector3());o.position.x+=x-c.x;o.position.z+=z-c.z;o.position.y+=y-bb.min.y;o.updateMatrixWorld(true);if(collision)boxes.push(asBox(bounds(o)));return o;
 }
 for(const [x,z,width,depth,height,yaw,id]of towers)tower(id,x,z,width,depth,height,yaw);
 // Actual authored hall blocks the old straight run to the north. The local
 // terminals and barriers create cover along two physically navigable alleys.
 const hall=place('P_MeridianCityHall',0,-11,FLOOR,1.65,0,true);hall.name='M01_Archive_Records_Terminal';
 place('P_MeridianCityHall',2,-23,FLOOR,1.25,Math.PI/2,true);
 for(const [x,z,scale]of [[-20,13,1], [20,13,1],[-19,-19,1.1],[21,-24,1],[6,15,.9],[-7,-1,.8],[-5,-30,.8],[18,5,.9]])place('P_MeridianCitySpire',x,z,FLOOR,scale,0,true);
 for(const [x,z,yaw]of [[-7,15,0],[7,10,0],[-6,-19,Math.PI/2],[5,-4,0],[-19,4,Math.PI/2],[20,-5,Math.PI/2],[-14,-33,0],[12,-33,0]])place('P_MeridianWallPanel',x,z,FLOOR,1.4,yaw,true);
 for(const [x,z]of [[-5,3],[5,-2],[-19,9],[20,5],[-17,-12],[20,-15],[-14,-30],[15,-29]])place('P_MeridianCargoCrate',x,z,FLOOR,1.3,0,true);
 for(const [x,z]of [[-6,21],[6,21],[-17,0],[17,0],[-15,-15],[17,-18],[-10,-30],[10,-30]])place('P_MeridianLantern',x,z,FLOOR,1.1,0,true);
 place('P_MeridianRelayConsole_106',-6,-10,FLOOR,1.15,Math.PI/2,true);
 place('P_MeridianRelayConsole',7,-11,FLOOR,1.2,-Math.PI/2,true);
 // Three actual original station gantries above the two local roads, supported
 // by the visible nearby towers. Collision uses their raised intervals; these
 // are architectural awnings, not a new vehicle/docking interaction.
 for(const [x,z,yaw]of [[-12,-8,0],[14,-13,0],[0,-35,0]]){
  const b=place('P_MeridianSkywayTruss',x,z,6.0,1.15,yaw,false);overhead.push(asBox(bounds(b)));
  const rib=place('P_MeridianStationRib',x,z,6.6,1.25,yaw,false);overhead.push(asBox(bounds(rib)));
  // Actual kit support mesh, proportioned to the tall gantry. Its base and
  // contact volume are present in the street, not floating decorative arches.
  for(const sign of [-1,1]){const cx=x+sign*5.5,o=place('P_MeridianTrackSupport',cx,z,FLOOR,1,0,false);o.scale.x*=.40;o.scale.z*=.40;o.scale.y*=1.34;o.updateMatrixWorld(true);const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.x+=cx-c.x;o.position.y+=FLOOR-b.min.y;o.position.z+=z-c.z;o.updateMatrixWorld(true);boxes.push(asBox(bounds(o)));}
 }
 // Actual original Meridian archive gate adapted to the source extraction
 // position. Preserve aperture as walkable space, no changed trigger/receipt.
 const gate=place('P_MeridianArchiveGate_102',0,-38,FLOOR,1.65,0,false);gate.name='M01_Original_North_Archive_Gate';boxes.push(...gateContacts(gate));
 // Dock Three is visible farther north but is not simulated/boarded here;
 // the separately owned C03 route loads its own actual station and ship.
 const dock=new T.Group();dock.name='M01_Dock_Three_Distant_Original_Collar';group.add(dock);for(const id of dockIds.filter(n=>n.startsWith('Dock')||n.startsWith('P_MeridianDockLatch')))dock.add(bundle.nodes[id].clone(true));dock.updateMatrixWorld(true);const dc=bounds(dock).getCenter(new T.Vector3());dock.position.set(-dc.x,7,-52-dc.z);dock.updateMatrixWorld(true);
 for(const x of [-13,13])for(const z of [-46,-54])place('P_MeridianTrackSupport',x,z,FLOOR-6,1.8,0,false);
 // Actual enclosing wall positions and distant original Nocturne facade.
 for(const side of [-1,1]){solid(add(new T.BoxGeometry(.8,3.4,80),border,side*(X+.4),FLOOR+1.7,-4));for(const [j,z]of [-33,-15,3,21,37].entries())tower(j%3===1?'P_MeridianCityHall':'P_MeridianCitySpire',side*(41+j%2*5),z,10+j%3*2,10,22+j%3*7,.12*side,FLOOR-5,false);}
 const nocturne=place('Nocturne',-53,-51,FLOOR-14,3,0,false);nocturne.name='M01_Original_Distant_Nocturne_City_Landmark';
 for(const z of [ZMIN-.45,ZMAX+.45])solid(add(new T.BoxGeometry(61,2,.9),border,0,FLOOR+1,z));
 // Static batching retains original semantic anchors and borrowed geometry.
 group.updateMatrixWorld(true);const batches=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||o.isSkinnedMesh)return;const key=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);});
 let merged=0;for(const list of batches.values())if(list.length>1){const c=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)),g=mergeGeometries(c,false);disposeSet(c);if(!g)continue;owned.add(g);const m=new T.Mesh(g,list[0].material);m.name='M01NativeStreetBatch_'+merged++;m.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(m);}
 const nav=new GridNav({boxes,circles,bounds:45,cell:1}),baseClear=nav.clearance.bind(nav);nav.clearance=(x,z)=>Math.min(baseClear(x,z),X-Math.abs(x),z-ZMIN,ZMAX-z);
 function resolveXZ(p,r=.45,y=p.y){p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);for(let pass=0;pass<12;pass++){const px=p.x,pz=p.z;for(const b of [...boxes,...overhead]){if(y>=b.top-.4||y+1.7<b.bottom)continue;const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,ZMIN+r,ZMAX-r);if(Math.abs(p.x-px)+Math.abs(p.z-pz)<1e-7)break;}}
 // Hero-only swept vertical contact with raised collision envelopes. Native
 // ground-only actors and source spawn/reset anchors still use the deck.
 const roofOverlap=(x,z,b,r)=>{const dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);return dx*dx+dz*dz<=r*r;};
 function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){
  if(!(Number.isFinite(previousY)&&Number.isFinite(p.y)&&Number.isFinite(vel.y)))return;
  if(p.y>previousY){let ceiling=Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005)ceiling=Math.min(ceiling,b.bottom-height-.012);if(Number.isFinite(ceiling)){p.y=Math.min(p.y,ceiling);vel.y=Math.min(0,vel.y);}}
  else if(p.y<previousY){let top=-Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY>=b.top-.005&&p.y<=b.top)top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}
 }
 function heroGroundHeight(x,z,y,r=.45){let floor=FLOOR;for(const b of overhead)if(y>=b.top-.005&&roofOverlap(x,z,b,r))floor=Math.max(floor,b.top);return floor;}
 const spots=[];for(let x=-28;x<=28;x+=4)for(let z=-40;z<=32;z+=4)if(nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M01 native wave capacity');return out;}
 function setGravPads(list=[]){const retired=gravPads.splice(0);for(const p of retired){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M01 native source pad collision');const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
 if(spots.length<25||[[0,11],[0,5],[-14,0],[14,0],[0,-38]].some(([x,z])=>nav.clearance(x,z)<1.4)||!nav.findPath(0,11,0,-38,.65)){dispose();throw Error('M01 native source anchor/route unsafe');}
 scene.add(group);return {chapterId:'M01.nocturneArchiveEscape',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:()=>FLOOR,heroGroundHeight,resolveHeroVertical,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{streetLinks:roads.length,districtTowers:towers.length,nocturneLandmarks:1,gatePosts:boxes.filter(b=>b.gatePost).length,gantries:overhead.length/2,spots:spots.length,boxes:boxes.length,merged}}; }catch(err){dispose();throw err;}
}
