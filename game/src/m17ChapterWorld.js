// M17 native QA emergency sector. Source C01/C03 waves, Shield Core and S-9 Vayan
// retain original authority. C02 service and escape remain separate owners.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={'m17_vale_prime_scene.glb':'0968463c3cd06a566245beba38102543ea2cf8ecfc084e338212bb564fb50ccb','m17_vale_prime_collisions.glb':'6013e235d76d5e9175760322590589e683f5531fb2230fb1790e6c17b21d64be'};
const walkIds=['P_ValeRescueLedge_ValeRescue_00','P_ValeMaintenanceBridge_ValeRescue_01','P_ValeRescueLedge_ValeRescue_02','P_ValeMaintenanceBridge_ValeRescue_03'];
const rimIds=Array.from({length:6},(_,i)=>'P_ValeCoreRingSector_core_'+i);
const ids=[...walkIds,...rimIds,'P_ValeCliffA_-1_1','P_ValeCliffB_1_0','P_ValeBrokenPanel_debris_0','P_ValeBrokenRock_debris_1','P_ValeCeilingSlab_ceiling_0_0','P_ValeShaftRib_rib_0','P_ValeExitBeacon_path_0','P_ValeMagmaStrip_0','P_ValeEscapeArch_exit'];
const proxyIds=['COL_ValeRescue_Walk_00','COL_ValeRescue_Walk_01','COL_ValeRescue_Walk_02','COL_ValeRescue_Walk_03','COL_VALE_Cliff_-1_0','COL_ValeShaftRib_0','COL_ValeCoreRing','COL_VALE_BEACON_0'];
const floor=.17,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bounds=o=>new T.Box3().setFromObject(o,true),safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);if(o.skeleton)s.add(o.skeleton);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const disposeSet=s=>{for(const r of s)safe(()=>r.dispose?.());};
const box=o=>{const b=bounds(o);return{minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};};
export async function loadM17ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{for(const [n,h]of Object.entries(PIN)){if(signal.aborted||!subtle)throw Error('M17 geography cancelled/SHA unavailable');const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),sha=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==sha||signal.aborted)throw Error('M17 SHA/abort '+n);const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M17 cancelled');}
 const nodes={},proxies={};for(const n of ids){const o=roots[0].getObjectByName(n);if(!o)throw Error('M17 authored geometry absent '+n);nodes[n]=o;}for(const n of proxyIds){const o=roots[1].getObjectByName(n);if(!o||bounds(o).isEmpty())throw Error('M17 collision source absent '+n);proxies[n]=o;}
 let closed=false;return{nodes,proxies,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
export function createM17ValeWorld(scene,bundle,pal){
 if(ids.some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||proxyIds.some(id=>!bundle?.proxies?.[id]))throw Error('M17 incomplete prepared geography');
 const group=new T.Group();group.name='M17_Vale_Prime_Emergency_Sector';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...resources(o)]));let closed=false,relay=null;
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.88,metalness:.16,emissive,emissiveIntensity:emissive?.65:0});owned.add(m);return m;};
 const basalt=mat(0x39434a),railMat=mat(0x30343c),amber=mat(0xc29a5a,0x594022),lava=mat(0x733e31,0x8c4028),steel=mat(0x55606a),lamp=mat(0x8ed6d6,0x42959a);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 function place(id,x,z,y,scale=1,yaw=0,solid=true,parent=group){const node=bundle.nodes[id].clone(true);node.name='M17_'+id+'_'+group.children.length;node.position.set(0,0,0);node.scale.multiplyScalar(scale);node.rotation.y+=yaw;node.updateMatrixWorld(true);const b=bounds(node),c=b.getCenter(new T.Vector3());node.position.set(x-c.x,y-b.min.y,z-c.z);parent.add(node);node.updateMatrixWorld(true);if(solid)boxes.push(box(node));return node;}
 try{
 // Safe raised blackstone decks, not a flat plaza: open damaged channels
 // break the east/west approach; north and south emergency crossings remain.
 const rects=[[-31,-15,-35,35],[-10,10,-35,35],[15,31,-35,35],[-15,-10,-35,-19],[10,15,-35,-19],[-15,-10,-10,2],[10,15,-10,2],[-15,-10,15,35],[10,15,15,35]];
 const holes=[[-15,-10,-19,-10],[-15,-10,2,15],[10,15,-19,-10],[10,15,2,15]];
 for(const[a,b,c,d]of rects)add(new T.BoxGeometry(b-a,.8,d-c),basalt,(a+b)/2,floor-.4,(c+d)/2);
 let section=0;
 for(const x of [-23,0,23])for(const z of [-30,-18,-6,6,18,30]){const o=place(walkIds[section++%walkIds.length],x,z,floor-.8,1,0,false);const b=bounds(o);o.scale.x*=x===0?18/(b.max.x-b.min.x):14/(b.max.x-b.min.x);o.scale.z*=11.8/(b.max.z-b.min.z);o.updateMatrixWorld(true);const a=bounds(o);o.position.y+=floor-.015-a.max.y;o.updateMatrixWorld(true);
 // Reuse the actual authored BasaltFace deck primitive at native walk height.
 // The complete structural ledge remains visible below the cut-away edges;
 // do not flatten the bridge railings into the playable floor.
 const face=[];bundle.nodes[walkIds[(section-1)%walkIds.length]].traverse(n=>{if(n.isMesh&&n.material?.name==='BasaltFace')face.push(n);});
 if(face.length!==1)throw Error('M17 authored deck face absent');
 const top=face[0].clone(true);top.name='M17_Authored_BasaltFace_'+section;top.position.set(0,0,0);top.updateMatrixWorld(true);const bb=bounds(top),cc=bb.getCenter(new T.Vector3());top.scale.x*=(x===0?17.8:13.8)/(bb.max.x-bb.min.x);top.scale.z*=11.7/(bb.max.z-bb.min.z);top.updateMatrixWorld(true);const t=bounds(top),c=t.getCenter(new T.Vector3());top.position.set(x-c.x,floor+.006-t.max.y,z-c.z);group.add(top);top.updateMatrixWorld(true);
 }
 // Actual local geometry below the continuous walk plane; no floating invisible floor.
 for(const[a,b,c,d]of holes){const x=(a+b)/2,z=(c+d)/2;add(new T.BoxGeometry(b-a,.7,d-c),lava,x,floor-4,z);place('P_ValeMagmaStrip_0',x,z,floor-3.8,.75,0,false);}
 for(const x of [-23,0,23])for(const s of [-1,1])add(new T.BoxGeometry(.11,.014,67),amber,x+s*6.5,floor+.007,0);
 const wall=(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,o=add(new T.BoxGeometry(ax===bx?.22:d,.86,ax===bx?d:.22),railMat,x,floor+.43,z);boxes.push(box(o));add(new T.BoxGeometry(ax===bx?.27:d,.06,ax===bx?d:.27),amber,x,floor+.89,z);};
 for(const [a,b,c,d]of [[-31,31,-35,35],...holes]){wall(a,c,b,c);wall(a,d,b,d);wall(a,c,a,d);wall(b,c,b,d);}
 for(const[a,b,c,d]of holes)boxes.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.9,void:true});
 for(const[a,b,c,d]of [[-42,-31,-42,42],[31,42,-42,42],[-42,42,-42,-35],[-42,42,35,42]])boxes.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.9,void:true});
 for(const[x,z,id,scale,yaw]of [[-27,-17,'P_ValeBrokenPanel_debris_0',1.4,.2],[27,-16,'P_ValeBrokenRock_debris_1',1.6,.2],[-27,23,'P_ValeBrokenRock_debris_1',1.6,-.4],[27,22,'P_ValeBrokenPanel_debris_0',1.8,-.2],[-5,-12,'P_ValeBrokenRock_debris_1',1.2,.2],[5,5,'P_ValeBrokenPanel_debris_0',1.25,.3]])place(id,x,z,floor,scale,yaw,true);
 // Original electrical/exit architecture is a recognizable emergency landmark,
 // beyond the boss arena; the actual native core remains at (-20,10).
 const rim=new T.Group();rim.name='M17_Original_Stabilizer_Ring_Six_Sectors';group.add(rim);for(const id of rimIds)rim.add(bundle.nodes[id].clone(true));rim.updateMatrixWorld(true);const rb=bounds(rim),rc=rb.getCenter(new T.Vector3());rim.position.set(-rc.x,10-rb.min.y,-41-rb.max.z);rim.updateMatrixWorld(true);
 place('P_ValeEscapeArch_exit',0,-42,floor,1.2,0,false);for(const side of [-1,1])for(const z of [-32,-16,0,16,32])place(side<0?'P_ValeCliffA_-1_1':'P_ValeCliffB_1_0',side*39,z,floor-8,1.6,side*.4,false);
 for(const [x,z]of [[-22,-14],[23,11]]){const o=place('P_ValeCeilingSlab_ceiling_0_0',x,z,6.3,1.4,0,false),b=box(o),w=b.maxX-b.minX,d=b.maxZ-b.minZ;
 b.top+=.035;b.bottom-=.035;const h=b.top-b.bottom;
 // Authored stone slab is irregular, so its AABB alone cannot be a standing
 // surface. Frame it with actual flat, visible engineering plates at both
 // collision heights; full-radius feet support uses the top plate only.
 const upper=add(new T.BoxGeometry(w,.16,d),steel,x,b.top-.08,z);upper.name='M17_RoofDeck_'+overhead.length;
 const lower=add(new T.BoxGeometry(w,.16,d),railMat,x,b.bottom+.08,z);lower.name='M17_RoofUnderside_'+overhead.length;
 // Visible structural casing makes the same conservative side volume
 // readable. Insets, amber edge bands and raised corner braces distinguish
 // this as a suspended maintenance deck rather than an unmarked cube.
 for(const side of [-1,1]){
   add(new T.BoxGeometry(.10,h-.32,d-.04),steel,x+side*(w/2-.08),(b.top+b.bottom)/2,z);
   add(new T.BoxGeometry(w-.04,h-.32,.10),steel,x,(b.top+b.bottom)/2,z+side*(d/2-.08));
   for(const y of [b.bottom+.35,b.top-.35]){
    add(new T.BoxGeometry(.13,.16,d),amber,x+side*(w/2-.065),y,z);
    add(new T.BoxGeometry(w,.16,.13),amber,x,y,z+side*(d/2-.065));
   }
   for(const t of [-.33,0,.33]){
    add(new T.BoxGeometry(.13,h-.72,.10),railMat,x+side*(w/2-.065),(b.top+b.bottom)/2,z+t*d);
    add(new T.BoxGeometry(.10,h-.72,.13),railMat,x+t*w,(b.top+b.bottom)/2,z+side*(d/2-.065));
   }
 }
 for(const side of [-1,1])for(const zz of [-1,1]){
  add(new T.BoxGeometry(.22,h-.28,.22),railMat,x+side*(w/2-.11),(b.top+b.bottom)/2,z+zz*(d/2-.11));
  add(new T.BoxGeometry(.22,.025,.22),amber,x+side*(w/2-.38),b.top+.0125,z+zz*(d/2-.38));
 }
 overhead.push(b);
 }
 for(const [x,z]of [[-25,-11],[25,16],[-26,16],[26,-11]])place('P_ValeExitBeacon_path_0',x,z,floor,.9,0,true);
 // Distant original shaft ribs and ascending wreckage silhouette; no moving collision.
 for(const side of [-1,1])place('P_ValeShaftRib_rib_0',side*39,0,5,1.4,side*.2,false);
 add(new T.BoxGeometry(110,.8,110),basalt,0,floor-12,0);
 // Static batching while keeping decoded GLBs borrowed and names as anchors.
 group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||o.isSkinnedMesh)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){const copies=[];let g;try{for(const o of list)copies.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(copies,false);}finally{disposeSet(copies);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M17NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-31+r-1e-7&&x<=31-r+1e-7&&z>=-35+r-1e-7&&z<=35-r+1e-7&&holes.every(([a,b,c,d])=>!(x>a&&x<b&&z>c&&z<d)&&Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d))>=r-1e-7);
 const project=(p,r)=>{if(supports(p.x,p.z,r))return;const a=rects.map(([x,X,z,Z])=>[clamp(p.x,x+r,X-r),clamp(p.z,z+r,Z-r)]).filter(([x,z])=>supports(x,z,r));a.sort((x,y)=>Math.hypot(p.x-x[0],p.z-x[1])-Math.hypot(p.x-y[0],p.z-y[1]));if(a.length)[p.x,p.z]=a[0];else{p.x=0;p.z=11;}};
 const dbox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 function resolveXZ(p,r=.45,y=p.y){
 if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}project(p,r);const solids=[...boxes.filter(b=>!b.void&&y<b.top-.4&&(b.bottom===undefined||y+1.7>=b.bottom)),...overhead.filter(b=>y<b.top-.005&&y+1.7>b.bottom+.005)];
 const legal=(x,z)=>supports(x,z,r)&&solids.every(b=>dbox(x,z,b)>=r-1e-7)&&circles.every(c=>y>=c.topY-.4||Math.hypot(x-c.x,z-c.z)>=r+c.r-1e-7);
 for(let pass=0;pass<6&&!legal(p.x,p.z);pass++){for(const c of circles){if(y>=c.topY-.4)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),rr=c.r+r;if(d<rr){p.x=c.x+(d?dx/d:1)*rr;p.z=c.z+(d?dz/d:0)*rr;}}
 for(const b of solids){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}project(p,r);}
 if(legal(p.x,p.z))return;const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,12);if(cell){const[x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
 }
 const roofOverlap=(x,z,b,r)=>{const dx=x-clamp(x,b.minX,b.maxX),dz=z-clamp(z,b.minZ,b.maxZ);return dx*dx+dz*dz<=r*r;};
 const roofSupport=(x,z,b,r)=>x>=b.minX+r-1e-7&&x<=b.maxX-r+1e-7&&z>=b.minZ+r-1e-7&&z<=b.maxZ-r+1e-7;
 function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){if(!(Number.isFinite(previousY)&&Number.isFinite(p.y)&&Number.isFinite(vel.y)))return;if(p.y>previousY){let ceiling=Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005)ceiling=Math.min(ceiling,b.bottom-height-.012);if(Number.isFinite(ceiling)){p.y=Math.min(p.y,ceiling);vel.y=Math.min(0,vel.y);}}else if(p.y<previousY){let top=-Infinity;for(const b of overhead)if(roofSupport(p.x,p.z,b,r)&&previousY>=b.top-.005&&p.y<=b.top)top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}}
 function heroGroundHeight(x,z,y,r=.45){let f=floor;for(const b of overhead)if(y>=b.top-.005&&roofSupport(x,z,b,r))f=Math.max(f,b.top);return f;}
 const spots=[];for(let z=-32;z<=32;z+=4)for(let x=-28;x<=28;x+=4)if(supports(x,z,1.8)&&nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&nav.clearance(...p)>=1.8&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M17 native spawn capacity');return out;}
 function removeRelay(){if(!relay)return;safe(()=>relay.group.removeFromParent());for(const r of resources(relay.group))if(!borrowed.has(r)&&r!==steel&&r!==lamp){owned.delete(r);safe(()=>r.dispose?.());}const i=circles.findIndex(c=>c.relay);if(i>=0)circles.splice(i,1);relay=null;nav.invalidate();}
 function createRelay(x,z,label){if(relay)removeRelay();if(x!==-20||z!==10||label!=='Shield Core'||nav.clearance(x,z)<2.3)throw Error('M17 source Shield Core unsafe');const g=new T.Group();g.name='M17_Native_Shield_Core';g.position.set(x,floor,z);group.add(g);add(new T.CylinderGeometry(1.5,2.05,.55,12),steel,0,.275,0,g);add(new T.CylinderGeometry(.36,.62,1.9,8),steel,0,1.5,0,g);const core=add(new T.OctahedronGeometry(.58),lamp,0,2.9,0,g),ring1=add(new T.TorusGeometry(1.12,.08,7,28),lamp,0,2.9,0,g),ring2=add(new T.TorusGeometry(1.38,.07,7,28),lamp,0,2.9,0,g);circles.push({x,z,r:2.05,topY:floor+3.5,relay:true});relay={x,z,label,group:g,core,ring1,ring2};nav.invalidate();return relay;}
 function setGravPads(list=[]){for(const p of gravPads){safe(()=>p.group.removeFromParent());const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}gravPads.length=0;for(const[x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M17 pad collision');const g=new T.Group();g.position.set(x,floor,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:floor,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}if(relay){relay.ring1.rotation.x+=dt*1.8;relay.ring2.rotation.y+=dt*1.3;}}
 function dispose(){if(closed)return;closed=true;removeRelay();safe(()=>group.removeFromParent());disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));for(const o of [...group.children])safe(()=>group.remove(o));}
 for(const[x,z,r]of [[0,11,1.5],[-20,10,2.3],[-20,-6,1],[20,-6,1],[0,20,1],...Array.from({length:25},(_,i)=>[i-12,-26,1.6])])if(nav.clearance(x,z)<r||!supports(x,z,r))throw Error('M17 unsafe native anchor '+x+','+z+' '+nav.clearance(x,z));if(spots.length<40)throw Error('M17 spawn capacity');scene.add(group);return {chapterId:'M17.valeEmergencySector',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,supports,spawnPoints,groundHeight:()=>floor,heroGroundHeight,resolveHeroVertical,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},createRelay,removeRelay,get relay(){return relay;},stats:{sections:section,openChannels:holes.length,sourceRingPieces:rimIds.length,spots:spots.length,boxes:boxes.length,overhead:overhead.length,merged}};}catch(e){if(!closed){closed=true;safe(()=>group.removeFromParent());disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));for(const o of [...group.children])safe(()=>group.remove(o));}throw e;}
}
