// M13 native QA station. C01 race and C03 source upload wave remain unchanged;
// optional chart reach and binary survey use their existing independent owners.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={'M13_meridian_modular_kit_v002.glb':'f52101f213434c3ab121929668bdbc3430b8855f24f0514abdfd8b4395b16daa','m13_spur_visual.glb':'d7db18b390df19a1492f2d70ce05d530bfa99d382628c67252bd5ec9c8e31fbf','m13_spur_collisions.glb':'1e2b8d48674af8044c2d543bbf97851c4001a3a266d2923358ea98e6d2dc658d','lumen_modular_kit.glb':'b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a'};
const meridianIds=['P_MeridianStraightTrack','P_MeridianCatwalk4','P_MeridianServiceBridge','P_MeridianSkywayTruss','P_MeridianTrackSupport','P_MeridianRelayConsole','P_MeridianStationRib','P_MeridianCargoCrate','P_MeridianLantern'];
const spurIds=['MainCauseway','ChartDeck','M13_ChartDisk','M13_ChartMap','M13_SpurAperture','M13_ColdMoon','M13_WarmMoon'];
const lumenIds=['P_LumenCrystalSpire','P_LumenCrystalCluster','P_LumenCliffSpire','P_LumenLedgeRock','P_LumenCrystalTerrace','P_LumenBridgeSupport','P_LumenPrismPylon'];
const ids=[...meridianIds,...spurIds,...lumenIds],proxyIds=['COL_M13_MainCauseway','COL_M13_ChartDeck','COL_M13_ChartPedestal','COL_M13_Aperture_-225','COL_M13_Aperture_225'];
const floor=.17,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bounds=o=>new T.Box3().setFromObject(o,true),safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);if(o.skeleton)s.add(o.skeleton);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const disposeSet=s=>{for(const r of s)safe(()=>r.dispose?.());};
const box=o=>{const b=bounds(o);return{minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};};
export async function loadM13ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{for(const [n,h]of Object.entries(PIN)){if(signal.aborted||!subtle)throw Error('M13 geography cancelled/SHA unavailable');const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==sha||signal.aborted)throw Error('M13 SHA/abort '+n);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M13 cancelled');}
 const nodes={},proxies={};for(const n of ids){const o=roots[meridianIds.includes(n)?0:spurIds.includes(n)?1:3].getObjectByName(n);if(!o)throw Error('M13 authored geometry absent '+n);nodes[n]=o;}for(const n of proxyIds){const o=roots[2].getObjectByName(n);if(!o||bounds(o).isEmpty())throw Error('M13 collision source absent '+n);proxies[n]=o;}
 let closed=false;return{nodes,proxies,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
export function createM13SurveyStationWorld(scene,bundle,pal){
 if(ids.some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||proxyIds.some(id=>!bundle?.proxies?.[id]))throw Error('M13 incomplete prepared geography');
 const group=new T.Group();group.name='M13_Orbital_Survey_Station';
 const boxes=[],navReject=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...resources(o)]));let closed=false,relay=null;
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.88,metalness:.16,emissive,emissiveIntensity:emissive?.65:0});owned.add(m);return m;};
 const basalt=mat(0x48545f),railMat=mat(0x2b414b),amber=mat(0x83b9b7,0x325b5d),lava=mat(0x733e31,0x8c4028),steel=mat(0x55606a),lamp=mat(0x8ed6d6,0x42959a);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 function place(id,x,z,y,scale=1,yaw=0,solid=true,parent=group){const node=bundle.nodes[id].clone(true);node.name='M13_'+id+'_'+group.children.length;node.position.set(0,0,0);node.scale.multiplyScalar(scale);node.rotation.y+=yaw;node.updateMatrixWorld(true);const b=bounds(node),c=b.getCenter(new T.Vector3());node.position.set(x-c.x,y-b.min.y,z-c.z);parent.add(node);node.updateMatrixWorld(true);if(solid)boxes.push(box(node));return node;}
 try{
 // Observatory station silhouette: broad arrival deck, narrow central causeway,
 // two distinct lateral survey pods and a north chart forecourt. No full plaza.
 const rects=[[-7,7,-48,35],[-23,23,6,35],[-27,-11,-31,-3],[11,27,-31,-3],[-11,-7,-25,-19],[7,11,-25,-19],[-11,-7,-9,-3],[7,11,-9,-3],[-19,19,-48,-34]];
 const xs=[...new Set([-27,27,...rects.flatMap(r=>r.slice(0,2))])].sort((a,b)=>a-b),zs=[...new Set([-48,35,...rects.flatMap(r=>r.slice(2))])].sort((a,b)=>a-b);
 const cell=(i,j)=>i>=0&&j>=0&&i<xs.length-1&&j<zs.length-1&&rects.some(([a,b,c,d])=>(xs[i]+xs[i+1])/2>=a&&(xs[i]+xs[i+1])/2<=b&&(zs[j]+zs[j+1])/2>=c&&(zs[j]+zs[j+1])/2<=d);
 const holes=[],edges=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const[a,b,c,d]=[xs[i],xs[i+1],zs[j],zs[j+1]];if(cell(i,j)){add(new T.BoxGeometry(b-a,.8,d-c),basalt,(a+b)/2,floor-.4,(c+d)/2);if(!cell(i-1,j))edges.push([a,c,a,d]);if(!cell(i+1,j))edges.push([b,c,b,d]);if(!cell(i,j-1))edges.push([a,c,b,c]);if(!cell(i,j+1))edges.push([a,d,b,d]);}else holes.push([a,b,c,d]);}
 // Original authored track material/geometry and Lumen slabs make the station
 // visually allocated into travel lanes. Raised frame/rail details remain outside footpath.
 let section=0;
 const lanes=[...Array.from({length:8},(_,i)=>[0,29-i*9,12,8.65]),...[-19,19].flatMap(x=>[-26,-17,-8].map(z=>[x,z,14,8.6])),[-10,20,12,16],[10,20,12,16],[-11,-41,12,11],[11,-41,12,11]];
 for(const[x,z,width,length]of lanes){const id=section%2?'P_MeridianStraightTrack':'P_LumenCrystalTerrace',o=place(id,x,z,floor-.9,1,0,false);section++;const b=bounds(o);o.scale.x*=width/(b.max.x-b.min.x);o.scale.z*=length/(b.max.z-b.min.z);o.updateMatrixWorld(true);const a=bounds(o);o.position.y+=floor+.009-a.max.y;o.updateMatrixWorld(true);}
 // Thin readable guides and a separate gold chart-landmark marker. Source C02
 // reach coordinate remains (0,-42); actual C02 chart interaction is a different owner.
 for(const side of [-1,1])add(new T.BoxGeometry(.11,.016,75),amber,side*4.5,floor+.008,-6);
 const wall=(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,o=add(new T.BoxGeometry(ax===bx?.22:d,.85,ax===bx?d:.22),railMat,x,floor+.425,z);const cap=add(new T.BoxGeometry(ax===bx?.27:d,.06,ax===bx?d:.27),amber,x,floor+.88,z);const b=bounds(o).union(bounds(cap));boxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y});};
 for(const e of edges)wall(...e);
 for(const[a,b,c,d]of holes)navReject.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.9,void:true});
 for(const[a,b,c,d]of [[-55,-27,-55,55],[27,55,-55,55],[-55,55,-55,-48],[-55,55,35,55]])navReject.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.9,void:true});
 // Exact source chart map and aperture remain recognizable static landmarks,
 // not a second false-relay or survey interaction.
 place('M13_ChartMap',-9,-42,floor,1.25,0,true);
 place('M13_ChartDisk',0,-54,floor,1.8,0,false);
 place('M13_SpurAperture',0,-52,floor,1.8,0,false);
 for(const side of [-1,1]){place('P_LumenPrismPylon',side*15,-43,floor,1.2,0,true);place('P_MeridianStationRib',side*30,21,floor-6,1.5,side*.3,false);for(const z of [-36,-18,0,20])place('P_LumenCliffSpire',side*36,z,floor-12,1.7,side*.45,false);place('P_LumenCrystalCluster',side*25,-20,floor,1.25,0,true);place('P_MeridianCargoCrate',side*22,-13,floor,1.2,0,true);place('P_MeridianLantern',side*14,-23,floor,1,0,true);}
 // Original twin moons modelled as distant framing objects, never as physical hazards.
 place('M13_ColdMoon',-42,-92,17,2.2,0,false);place('M13_WarmMoon',42,-112,25,2.0,0,false);
 // Original truss spans the station above the walking body. Its actual transformed
 // envelope supports camera/bolts and native vertical collision; no invisible wall.
 for(const z of [-13,19]){const o=place('P_MeridianSkywayTruss',0,z,6.5,1.4,0,false);const b=bounds(o);o.scale.x*=14/(b.max.x-b.min.x);o.updateMatrixWorld(true);const a=bounds(o),c=a.getCenter(new T.Vector3());o.position.x-=c.x;o.updateMatrixWorld(true);const b2=bounds(o),size=b2.getSize(new T.Vector3()),ctr=b2.getCenter(new T.Vector3());const beam=add(new T.BoxGeometry(size.x,size.y,size.z),railMat,ctr.x,ctr.y,ctr.z);beam.name='M13_Solid_Survey_Truss_Core_'+z;overhead.push(box(beam));for(const side of [-1,1]){
  // The original 1.4x underside supports formerly extended to y=1.1408,
  // inside real arrival walkable space. Seat them entirely below deck.
  const under=place('P_MeridianTrackSupport',side*9,z,floor-6,1.4,0,false);under.position.y+=floor-.12-bounds(under).max.y;
  // Visible original solid roof is now truly grounded on four corner
  // columns rather than suspended above the observation route.
  for(const end of [-1,1]){const h=b2.min.y-floor,col=add(new T.BoxGeometry(.48,h+.025,.48),steel,side*6.65,floor+h/2,ctr.z+end*(size.z/2-.32));boxes.push(box(col));}
 }}
 add(new T.BoxGeometry(120,.8,120),basalt,0,floor-18,-10);
 // Static batching while keeping decoded GLBs borrowed and names as anchors.
 group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||o.isSkinnedMesh)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){const copies=[];let g;try{for(const o of list)copies.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(copies,false);}finally{disposeSet(copies);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M13NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
 const nav=new GridNav({boxes:[...boxes,...navReject],circles,bounds:54,cell:1});
 const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&rects.some(([a,b,c,d])=>x>=a-1e-7&&x<=b+1e-7&&z>=c-1e-7&&z<=d+1e-7)&&x>=-27+r-1e-7&&x<=27-r+1e-7&&z>=-48+r-1e-7&&z<=35-r+1e-7&&holes.every(([a,b,c,d])=>!(x>a&&x<b&&z>c&&z<d)&&Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d))>=r-1e-7);
 const project=(p,r)=>{if(supports(p.x,p.z,r))return;const a=rects.map(([x,X,z,Z])=>[clamp(p.x,x+r,X-r),clamp(p.z,z+r,Z-r)]).filter(([x,z])=>supports(x,z,r));a.sort((x,y)=>Math.hypot(p.x-x[0],p.z-x[1])-Math.hypot(p.x-y[0],p.z-y[1]));if(a.length)[p.x,p.z]=a[0];else{p.x=0;p.z=11;}};
 const dbox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 function resolveXZ(p,r=.45,y=p.y){
 if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}project(p,r);const solids=[...boxes.filter(b=>!b.void),...overhead].filter(b=>y<b.top-.4&&(b.bottom===undefined||y+1.7>=b.bottom));
 const legal=(x,z)=>supports(x,z,r)&&solids.every(b=>dbox(x,z,b)>=r-1e-7)&&circles.every(c=>y>=c.topY-.4||Math.hypot(x-c.x,z-c.z)>=r+c.r-1e-7);
 for(let pass=0;pass<6&&!legal(p.x,p.z);pass++){for(const c of circles){if(y>=c.topY-.4)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),rr=c.r+r;if(d<rr){p.x=c.x+(d?dx/d:1)*rr;p.z=c.z+(d?dz/d:0)*rr;}}
 for(const b of solids){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}project(p,r);}
 if(legal(p.x,p.z))return;const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,12);if(cell){const[x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
 }
 const roofOverlap=(x,z,b,r)=>{const dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);return dx*dx+dz*dz<=r*r;};
 function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){if(!(Number.isFinite(previousY)&&Number.isFinite(p.y)&&Number.isFinite(vel.y)))return;if(p.y>previousY){let ceiling=Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005)ceiling=Math.min(ceiling,b.bottom-height-.012);if(Number.isFinite(ceiling)){p.y=Math.min(p.y,ceiling);vel.y=Math.min(0,vel.y);}}else if(p.y<previousY){let top=-Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY>=b.top-.005&&p.y<=b.top)top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}}
 const groundHeight=(x,z)=>supports(x,z,0)?floor:-32;
 function heroGroundHeight(x,z,y,r=.45){let f=groundHeight(x,z);for(const b of overhead)if(y>=b.top-.005&&roofOverlap(x,z,b,r))f=Math.max(f,b.top);return f;}
 const spots=[];for(let z=-44;z<=32;z+=4)for(let x=-24;x<=24;x+=4)if(supports(x,z,1.8)&&nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&nav.clearance(...p)>=1.8&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M13 native spawn capacity');return out;}
 function removeRelay(){relay=null;}
 function setGravPads(list=[]){for(const p of gravPads){safe(()=>p.group.removeFromParent());const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}gravPads.length=0;for(const[x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<2.35||!supports(x,z,2.35))throw Error('M13 pad collision');const g=new T.Group();g.position.set(x,floor,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:floor,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}if(relay){relay.ring1.rotation.x+=dt*1.8;relay.ring2.rotation.y+=dt*1.3;}}
 function dispose(){if(closed)return;closed=true;removeRelay();safe(()=>group.removeFromParent());disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));for(const o of [...group.children])safe(()=>group.remove(o));}
 for(const[x,z,r]of [[0,11,1.5],[-16,-8,1],[16,-8,1],[0,-42,1.5]])if(nav.clearance(x,z)<r||!supports(x,z,r))throw Error('M13 unsafe native anchor '+x+','+z+' '+nav.clearance(x,z));if(spots.length<40)throw Error('M13 spawn capacity');scene.add(group);return {chapterId:'M13.orbitalSurveyStation',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,supports,spawnPoints,groundHeight,heroGroundHeight,resolveHeroVertical,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay,get relay(){return relay;},stats:{sections:section,openCells:holes.length,sourceLandmarks:spurIds.length,spots:spots.length,boxes:boxes.length,overhead:overhead.length,merged}};}catch(e){if(!closed){closed=true;safe(()=>group.removeFromParent());disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));for(const o of [...group.children])safe(()=>group.remove(o));}throw e;}
}
