// Native M09 crater approach, C01 and C03 source fallback only. Optional
// quiet discovery, crossing, flyby and physical observatory own their phases.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M09_ASSET_SHA256} from './m09AssetHashes.js';
import {MISSIONS} from './story.js';
const F=.17,VOID=-32,X=28,ZN=-48,ZS=32;
const files=['m09_lumen_observatory_scene.glb','m09_lumen_observatory_collisions.glb','lumen_modular_kit.glb','m09_arrival_visual_v002.glb','m09_arrival_collision_v002.glb'];
const original=['P_LumenCrystalTerrace_000','P_LumenCrystalTerrace_003','P_LumenCrystalTerrace_006','P_LumenObservatoryDisk_012','P_LumenArmillary_013','P_LumenStarMap_014','P_LumenObservatoryAperture_015','P_LumenObservatoryAperture_016','P_LumenObservatoryAperture_017','P_LumenPrismPylon_019','P_LumenPrismPylon_020','P_LumenCrystalSpire_030','P_LumenCrystalSpire_032','P_LumenCliffSpire_036','P_LumenCliffSpire_038','P_LumenCliffSpire_041','P_LumenCliffSpire_062','P_LumenCliffSpire_065','P_LumenMoonRock_048','P_LumenMoonRock_049','P_LumenMoonRock_050','P_LumenMoonRock_072'];
const kit=['P_LumenCrystalCluster','P_LumenLedgeRock','P_LumenBridgeDeck','P_LumenBridgeSupport','P_LumenColdMoon','P_LumenWarmMoon'];
const slabs=[[-28,28,10,32],[-24,24,-8,10],[-24,-8,-25,-8],[8,24,-25,-8],[-22,22,-34,-25],[-18,18,-48,-34]];
export const M09_NATIVE_VOIDS=Object.freeze([[-28,-24,-25,10],[24,28,-25,10],[-8,8,-25,-8],[-28,-22,-34,-25],[22,28,-34,-25],[-28,-18,-48,-34],[18,28,-48,-34]].map(([minX,maxX,minZ,maxZ])=>Object.freeze({minX,maxX,minZ,maxZ})));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=set=>{for(const r of set)safe(()=>r.dispose?.());};
const bounds=o=>new T.Box3().setFromObject(o,true);
const box=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:b.min.y,top:b.max.y});
const distance=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
export async function loadM09NativeAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const name of files){if(!subtle||signal?.aborted)throw Error('M09 native SHA/cancelled');const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),pin=M09_ASSET_SHA256[name];
   if(b.length!==pin.bytes||Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==pin.sha256||signal?.aborted)throw Error('M09 native SHA/abort '+name);
   const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!gltf?.scene)throw Error('M09 native decoded scene absent');roots.push(gltf.scene);if(signal?.aborted)throw Error('M09 native cancelled');
  }
  const [scene,collision,library,arrival,arrivalCol]=roots,nodes={};
  for(const [root,names] of [[scene,original],[library,kit],[arrival,['M09_V002_LandingPad']]])for(const n of names){const o=root.getObjectByName(n);if(!o?.isObject3D)throw Error('M09 native missing '+n);nodes[n]=o;}
  for(const [root,n,sx,sz]of [[collision,'COL_M09_Terrace_0',3.92,4],[collision,'COL_M09_DiskInner',6.25,4],[arrivalCol,'COL_M09_V002_PadMain',4.5,4]]){const o=root.getObjectByName(n);if(!o)throw Error('M09 native missing source collision '+n);const s=bounds(o).getSize(new T.Vector3());if(Math.abs(s.x-sx)>.01||Math.abs(s.z-sz)>.01)throw Error('M09 native collision dimension '+n);}
  const owned=new Set(roots.flatMap(r=>[...resources(r)]));let closed=false;return{nodes,dispose(){if(closed)return;closed=true;release(owned);}};
 }catch(e){release(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
// Clip the original aperture triangle surfaces into narrow x intervals. This
// resolves the actual arch ceiling instead of a solid AABB across its opening.
function apertureContacts(root){
 const triangles=[];root.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry,p=geo.attributes.position,ix=geo.index,n=ix?.count??p.count;for(let i=0;i<n;i+=3)triangles.push([0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld)));});
 const b=bounds(root),count=Math.ceil((b.max.x-b.min.x)/.22),out=[];
 const clip=(poly,x,high)=>{const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],a=high?p.x>=x:p.x<=x,c=high?q.x>=x:q.x<=x;if(a)out.push(p);if(a!==c)out.push(p.clone().lerp(q,(x-p.x)/(q.x-p.x)));}return out;};
 for(let i=0;i<count;i++){const lo=b.min.x+(b.max.x-b.min.x)*i/count,hi=b.min.x+(b.max.x-b.min.x)*(i+1)/count,c=new T.Box3();for(const t of triangles)for(const p of clip(clip(t,lo,true),hi,false))c.expandByPoint(p);if(!c.isEmpty())out.push(box(c));}
 return out;
}
export function createM09NativeWorld(scene,bundle,pal){
 if([...original,...kit,'M09_V002_LandingPad'].some(n=>typeof bundle?.nodes?.[n]?.clone!=='function'))throw Error('M09 incomplete prepared geography');
 pal={...pal,skyTop:0x10152c,skyMid:0x121b34,horizon:0x485b73,fog:0x273551,fogDensity:.008,sun:0xd5ddff,hemiSky:0x8dd8ee,hemiGnd:0x39374b};
 const group=new T.Group();group.name='M09_Lunar_Crater_Native_Approach';
 const owned=new Set(),copies=new Map(),boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const mat=(color,roughness=.9)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness:.12});owned.add(m);return m;};
 const add=(g,m,x,y,z)=>{owned.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;group.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);owned.add(c);}return copies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,z,y=F,scale=1,yaw=0,solid=false){
  const o=clone(id);o.name='M09_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);const b=bounds(o),c=b.getCenter(new T.Vector3());
  o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(bounds(o)));return o;
 }
 function flush(id,x,z,sx,sz,trim=.018){
  const o=place(id,x,z,F-.5);const b=bounds(o);o.scale.x*=sx/(b.max.x-b.min.x);o.scale.z*=sz/(b.max.z-b.min.z);o.updateMatrixWorld(true);o.position.y+=F+trim-bounds(o).max.y;o.updateMatrixWorld(true);return o;
 }
 try{
  const ice=mat(0x586f88),surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:.03}),strata=mat(0x283b55),bed=mat(0x191f32),rim=mat(0x496375);owned.add(surface);
  // Broad landing apron narrows into two elevated crescent paths around the
  // actual open crater. They meet at a separate north observatory terrace.
  for(const [a,b,c,d]of slabs){
   const x=(a+b)/2,z=(c+d)/2;add(new T.BoxGeometry(b-a,1.8,d-c),ice,x,F-.9,z);add(new T.BoxGeometry(b-a,1.6,d-c),strata,x,F-2.6,z);
   // Low-contrast continuous geological shading on the exactly flat support,
   // rather than a recycled city paving grid. No hidden height displacement.
   const g=new T.PlaneGeometry(b-a,d-c,Math.ceil((b-a)/2.5),Math.ceil((d-c)/2.5));g.rotateX(-Math.PI/2);const p=g.attributes.position,colors=[];
   for(let i=0;i<p.count;i++){const px=x+p.getX(i),pz=z+p.getZ(i),t=.56+.15*Math.sin(px*.19+pz*.1)+.095*Math.cos(px*.44-pz*.32)+.05*Math.sin(px*1.07+pz*.77),col=new T.Color(0x40566d).lerp(new T.Color(0x798b9e),clamp(t,0,1));colors.push(col.r,col.g,col.b);}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));add(g,surface,x,F+.003,z);
  }
  // Sparse, authored crystal terrace/rib surface, not a city tile grid.
  const trip=['P_LumenCrystalTerrace_000','P_LumenCrystalTerrace_003','P_LumenCrystalTerrace_006'];let n=0;
  for(const x of [-15,15])for(let z=-26;z<=10;z+=6)flush(trip[n++%3],x,z,7,5.95);
  for(const z of [15,-29])flush('P_LumenBridgeDeck',0,z,6,5.9);
  flush('M09_V002_LandingPad',0,23,12,10,.06);flush('P_LumenObservatoryDisk_012',0,-42,15,13.5,.06);
  // Original apertures create true overhead obstacles on both crescent paths.
  for(const [x,id]of [[-15,'P_LumenObservatoryAperture_015'],[15,'P_LumenObservatoryAperture_017']]){
   const arch=place(id,x,-16,F,1.5);for(const b of apertureContacts(arch))(b.bottom>F+1.9?overhead:boxes).push(b);
  }
  // Original three-aperture observatory skyline, with the actual armillary
  // and star-map on the north terrace, safely outside the source reach radius.
  for(const [x,id]of [[-9,'P_LumenObservatoryAperture_015'],[0,'P_LumenObservatoryAperture_016'],[9,'P_LumenObservatoryAperture_017']]){
   const a=place(id,x,-49.7,F,1.28);for(const b of apertureContacts(a))(b.bottom>F+1.9?overhead:boxes).push(b);
  }
  place('P_LumenArmillary_013',0,-46.6,F,1.25,0,true);place('P_LumenStarMap_014',-6,-41,F,1.15,0,true);
  for(const [x,z,id]of [[-19,18,'P_LumenPrismPylon_019'],[20,23,'P_LumenPrismPylon_020'],[-20,-27,'P_LumenPrismPylon_019'],[20,-27,'P_LumenPrismPylon_020'],[-10,-37,'P_LumenPrismPylon_019'],[10,-37,'P_LumenPrismPylon_020']])place(id,x,z,F,1.2,0,true);
  for(const [x,z,id,sc]of [[-22,5,'P_LumenMoonRock_048',1.25],[22,-4,'P_LumenMoonRock_049',1.35],[-20,-22,'P_LumenMoonRock_050',1.2],[20,-20,'P_LumenMoonRock_072',1.3],[-12,24,'P_LumenCrystalSpire_030',1.15],[13,18,'P_LumenCrystalSpire_032',1.15],[-20,-5,'P_LumenCrystalCluster',1.2],[20,6,'P_LumenCrystalCluster',1.3],[-13,-30,'P_LumenCrystalCluster',1.3],[13,-30,'P_LumenCrystalCluster',1.3]])place(id,x,z,F,sc,0,true);
  // Crater below the traversable ledges: actual moon rock and crystral spires
  // rise from a visibly lower bed, never an invisible floor at actor height.
  add(new T.BoxGeometry(100,.8,110),bed,0,-12,0);
  for(const [x,z,y,id,scale]of [[-3,-11,-7,'P_LumenLedgeRock',1.2],[3,-21,-8,'P_LumenLedgeRock',1.4],[0,-17,-8,'P_LumenCrystalSpire_032',1.5],[-5,-16,-5,'P_LumenMoonRock_048',1.3],[5,-12,-5,'P_LumenMoonRock_049',1.15],[-4,-23,-6,'P_LumenMoonRock_050',1.2],[4,-17,-6,'P_LumenMoonRock_072',1.35]])place(id,x,z,y,scale,0,true);
  // Outer crater rims remain outside the playable slab union, exact cover
  // when high jet camera sees them. Distant original cold/warm moons.
  const cliffs=['P_LumenCliffSpire_036','P_LumenCliffSpire_038','P_LumenCliffSpire_041','P_LumenCliffSpire_062','P_LumenCliffSpire_065'];
  for(const side of [-1,1])for(let j=0;j<7;j++){const z=29-j*13;place(cliffs[j%5],side*(38+(j%3)*2),z,-5,1.35+.2*(j%4),side*(.15+j*.22),true);}
  for(const x of [-25,-12,0,12,25])place(cliffs[(x+25)%5],x,-59,-5,1.65,0,true);
  place('P_LumenColdMoon',-38,-105,37,9);place('P_LumenWarmMoon',40,-125,55,6.8);
  // Physical rail segments only on central crater edge; surrounding uneven
  // slab perimeter is a visible cliff, navigation rejects unsupported area.
  for(const x of [-8,8])for(const z of [-23,-18,-13]){const o=add(new T.BoxGeometry(.32,.62,3.9),rim,x,F+.31,z);boxes.push(box(bounds(o)));}
  // Compound geometry is immutable, bounded batches from original materials.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let batches=0;for(const ls of buckets.values())if(ls.length>1){const gs=[];let g;try{for(const o of ls)gs.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(gs,false);}finally{release(gs);}if(!g)continue;owned.add(g);const m=new T.Mesh(g,ls[0].material);m.name='M09_NativeBatch_'+batches++;m.receiveShadow=true;for(const o of ls){const a=new T.Object3D();a.name=o.name;a.position.copy(o.position);a.quaternion.copy(o.quaternion);a.scale.copy(o.scale);o.parent?.add(a);o.removeFromParent();}group.add(m);}
  const reject=M09_NATIVE_VOIDS,boundary=[{minX:-65,maxX:-X,minZ:-65,maxZ:65},{minX:X,maxX:65,minZ:-65,maxZ:65},{minX:-65,maxX:65,minZ:-65,maxZ:ZN},{minX:-65,maxX:65,minZ:ZS,maxZ:65}];
  const groundBoxes=boxes.filter(b=>b.top>F+.04&&b.bottom<F+1.7);
  const nav=new GridNav({boxes:[...groundBoxes,...reject,...boundary],circles,bounds:52,cell:1});
  const supports=(x,z,r=0)=>slabs.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)&&x>=-X+r-1e-7&&x<=X-r+1e-7&&z>=ZN+r-1e-7&&z<=ZS-r+1e-7&&reject.every(b=>distance(x,z,b)>=r-1e-7);
  function push(p,b,r){if(p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ){const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;return;}const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),d=Math.hypot(p.x-nx,p.z-nz);if(d>=r||d===0)return;p.x=nx+(p.x-nx)*r/d;p.z=nz+(p.z-nz)*r/d;}
  const legal=(x,z,r,solids)=>supports(x,z,r)&&solids.every(b=>!(x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ)&&distance(x,z,b)>=r-1e-7);
  function resolveXZ(p,r=.45,y=p.y){if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}const solids=[...boxes,...overhead].filter(b=>y<b.top-.015&&y+1.7>=b.bottom);
   const x0=p.x,z0=p.z;for(let j=0;j<8;j++){if(legal(p.x,p.z,r,solids))return;for(const b of [...reject,...boundary,...solids])push(p,b,r);}
   if(legal(p.x,p.z,r,solids))return;
   const candidates=slabs.map(([a,b,c,d])=>[clamp(x0,a+r,b-r),clamp(z0,c+r,d-r)]).filter(([x,z])=>legal(x,z,r,solids));candidates.sort((a,b)=>Math.hypot(a[0]-x0,a[1]-z0)-Math.hypot(b[0]-x0,b[1]-z0));
   const cx=p.x,cz=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(legal(x,z,r,solids)){p.x=x;p.z=z;return;}}
   if(candidates.length){[p.x,p.z]=candidates[0];return;}const cell=nav.nearestWalkable(...nav.worldToCell(cx,cz),r,30);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z,r,solids)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
  }
  // Same native hero-only swept raised contact contract as v055 depot; retain
  // actual narrow aperture intervals and do not create floor under the crater.
  const roofOverlap=(x,z,b,r)=>distance(x,z,b)<=r;
  function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){
   if(!(Number.isFinite(previousY)&&Number.isFinite(p.y)&&Number.isFinite(vel.y))||!supports(p.x,p.z,r))return;
   if(p.y>previousY){let ceiling=Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005)ceiling=Math.min(ceiling,b.bottom-height-.012);if(Number.isFinite(ceiling)){p.y=Math.min(p.y,ceiling);vel.y=Math.min(0,vel.y);}}
   else if(p.y<previousY){let top=-Infinity;for(const b of overhead)if(roofOverlap(p.x,p.z,b,r)&&previousY>=b.top-.005&&p.y<=b.top)top=Math.max(top,b.top);if(Number.isFinite(top)){p.y=Math.max(p.y,top);vel.y=Math.max(0,vel.y);}}
  }
  function heroGroundHeight(x,z,y,r=.45){if(!supports(x,z,0))return VOID;let floor=F;if(!supports(x,z,r))return floor;for(const b of overhead)if(y>=b.top-.005&&roofOverlap(x,z,b,r))floor=Math.max(floor,b.top);return floor;}
  const spots=[];for(let x=-25;x<=25;x+=3)for(let z=-43;z<=29;z+=3)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(([x,z])=>Math.hypot(x,z)>=minR&&Math.hypot(x,z)<=maxR&&avoid.every(([a,b])=>Math.hypot(x-a,z-b)>=10));const out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M09 native wave capacity');return out;}
  function setGravPads(list=[]){const old=gravPads.splice(0);for(const p of old){safe(()=>p.group.removeFromParent());const rs=resources(p.group);for(const r of rs)owned.delete(r);release(rs);}
   for(const [x,z,dirX,dirZ,power]of list){if(!supports(x,z,2.35)||nav.clearance(x,z)<2.35)throw Error('M09 source pad obstruction');const g=new T.Group();group.add(g);g.position.set(x,F,z);const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:F,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
  for(const [x,z]of [[0,11],...MISSIONS[8].gravPads.map(p=>p.slice(0,2)),MISSIONS[8].phases[2].pos])if(!supports(x,z,2)||nav.clearance(x,z)<2)throw Error('M09 native source anchor blocked '+x+','+z);
  scene.add(group);return{chapterId:'M09.lunarCrater',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:(x,z)=>supports(x,z,0)?F:VOID,heroGroundHeight,resolveHeroVertical,resolveXZ,supports,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{slabs:slabs.length,crater:1,apertures:5,spots:spots.length,boxes:boxes.length,overhead:overhead.length,batches}};
 }catch(e){dispose();throw e;}
}
