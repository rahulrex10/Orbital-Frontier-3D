// Native M06 damaged gantry and refuge geography only. Optional source rescue owner unchanged.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MISSIONS} from './story.js';
const PINS={
 'm06_underbelly_named_scene.glb':'9879604358619283ed6555939afb33eb84e967fb1d92edada3db32b071a27e41',
 'm06_underbelly_collisions.glb':'4c690ea8cabe030420d8d7d09c6c2b9bcda849557eed67e086b33cbb4f14cff7',
 'm02_sunstone_modular_kit.glb':'ae56a8e02547b658b80f5482a1ccc6ad33b757cf09e114c9ab2e1407cc2e5274'
};
const sceneIds=['Walk0','Walk1','Walk2','Walk3','Walk4','Walk5','UnderTruss0','OverTruss0','Refuge0','Refuge1','Refuge2','Signal0','Signal1','Signal2','Cargo0001','Cargo1001','Cargo2001','Pipe-1_0','Pipe1_0','OldBeam0','OldBeam2','OldBeam3','OldBeam5','UnderbellyWall-1_0','UnderbellyWall1_0','Cliff_-1_0001','Cliff_1_0001'];
const kitIds=['P_RubbleScatter','P_StoneParapet','P_RetainingWall'];
const F=.17,X=38,Z=40;
const slabs=[[-9,9,-40,40],[-38,-17,-23,23],[17,38,-39,17],[-17,-9,-18,-6],[-17,-9,2,14],[9,17,-34,-22],[9,17,-17,-5],[9,17,3,15]];
const holes=[[-38,-17,-40,-23],[-38,-17,23,40],[-17,-9,-40,-18],[-17,-9,-6,2],[-17,-9,14,40],[17,38,-40,-39],[17,38,17,40],[9,17,-40,-34],[9,17,-22,-17],[9,17,-5,3],[9,17,15,40]].map(([minX,maxX,minZ,maxZ])=>({minX,maxX,minZ,maxZ}));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),bounds=o=>new T.Box3().setFromObject(o,true);
const safe=f=>{try{f()}catch{}};
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const release=s=>{for(const r of s)safe(()=>r.dispose?.());};
function asBox(b){return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y};}
function box(o){return asBox(bounds(o));}
// Original industrial truss has disconnected structural beams within joined
// material meshes. Recover real component bounds, and clip slender diagonals
// into short z intervals so their empty triangular openings remain passable.
function raisedBeamContacts(root){
 const out=[];let components=0;
 function clip(poly,z,above){const r=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aa=above?a.z>=z:a.z<=z,bb=above?b.z>=z:b.z<=z;if(aa)r.push(a);if(aa!==bb)r.push(a.clone().lerp(b,(z-a.z)/(b.z-a.z)));}return r;}
 root.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry,pos=geo.attributes.position,index=geo.index,n=index?.count??pos.count,parents=Array.from({length:pos.count},(_,i)=>i),points=[],seen=new Map(),tris=[];
  const find=i=>parents[i]===i?i:parents[i]=find(parents[i]),join=(a,b)=>{const x=find(a),y=find(b);if(x!==y)parents[x]=y;};
  for(let i=0;i<pos.count;i++){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);points.push(v);const k=v.toArray().map(x=>Math.round(x*1e5)).join(',');if(seen.has(k))join(i,seen.get(k));else seen.set(k,i);}
  for(let i=0;i<n;i+=3){const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;join(a,b);join(a,c);tris.push([a,b,c]);}
  const groups=new Map();for(const ids of tris){const key=find(ids[0]);if(!groups.has(key))groups.set(key,{box:new T.Box3(),triangles:[]});const g=groups.get(key),t=ids.map(i=>points[i]);g.triangles.push(t);for(const p of t)g.box.expandByPoint(p);}
  for(const g of groups.values()){components++;const b=g.box,size=b.getSize(new T.Vector3());
   if(size.x<.8&&size.y>1.5&&size.z>1.5){const steps=Math.ceil(size.z/.8);for(let i=0;i<steps;i++){const a=b.min.z+size.z*i/steps,c=b.min.z+size.z*(i+1)/steps,contact=new T.Box3();for(const tri of g.triangles)for(const p of clip(clip(tri,a,true),c,false))contact.expandByPoint(p);if(!contact.isEmpty())out.push(asBox(contact));}}
   else if(!b.isEmpty())out.push(asBox(b));
  }
 });
 if(components!==18||out.length<30)throw Error('M06 original truss component geometry changed');return out;
}
export function prepareM06NativeAssets(scene,collision,kit){
 const nodes={};for(const id of [...sceneIds,...kitIds]){const o=(kitIds.includes(id)?kit:scene)?.getObjectByName(id);if(!o?.isObject3D)throw Error('M06 native missing authored '+id);nodes[id]=o;}
 const proxies=Array.from({length:6},(_,i)=>'COL_Walk'+i).map(id=>{const o=collision?.getObjectByName(id);if(!o)throw Error('M06 native original proxy missing '+id);const b=bounds(o),s=b.getSize(new T.Vector3());if(Math.abs(s.x-3.4)>.01||Math.abs(s.z-5.9)>.01||Math.abs(b.max.y-5)>.01)throw Error('M06 native source deck proxy mismatch');return {id,size:s.toArray(),top:b.max.y};});
 const owned=new Set([...resources(scene),...resources(collision),...resources(kit)]);let closed=false;
 return {nodes,proxies,dispose(){if(closed)return;closed=true;release(owned);}};
}
export async function loadM06NativeAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,sha]of Object.entries(PINS)){
   if(!subtle||signal?.aborted)throw Error('M06 native SHA/cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   if(Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')!==sha||signal?.aborted)throw Error('M06 native SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!g?.scene)throw Error('M06 native decoded scene missing');roots.push(g.scene);if(signal?.aborted)throw Error('M06 native cancelled');
  }
  return prepareM06NativeAssets(...roots);
 }catch(err){release(new Set(roots.flatMap(r=>[...resources(r)])));throw err;}
}
export function createM06NativeGantry(scene,bundle,pal){
 if([...sceneIds,...kitIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.proxies?.length!==6)throw Error('M06 incomplete prepared native geography');
 const group=new T.Group();group.name='M06_Damaged_Underbelly_Native_Gantry';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),copies=new Map();
 let closed=false;const dispose=()=>{if(closed)return;closed=true;safe(()=>group.removeFromParent());release(owned);safe(()=>group.clear());};
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.82,emissive,emissiveIntensity:emissive?.45:0});owned.add(m);return m;};
 const add=(g,m,x,y,z,parent=group)=>{owned.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const clone=id=>{const o=bundle.nodes[id].clone(true);o.traverse(n=>{if(!n.isMesh)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);owned.add(c);}return copies.get(m);};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);n.receiveShadow=true;});return o;};
 function place(id,x,z,y=F,scale=1,yaw=0,solid=true){
  const o=clone(id);o.name='M06_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 function flat(id,x,z,w,d,top){
  const o=place(id,x,z,F,1,0,false),b=bounds(o),s=b.getSize(new T.Vector3());
  o.scale.x*=w/s.x;o.scale.z*=d/s.z;o.updateMatrixWorld(true);const after=bounds(o),c=after.getCenter(new T.Vector3());o.position.x+=x-c.x;o.position.z+=z-c.z;o.position.y+=top-after.max.y;o.updateMatrixWorld(true);return o;
 }
 try{
  const steel=mat(0x536572),rust=mat(0x8b6650),trim=mat(0x344654),edge=mat(0x9aabb5);
  // Native source Walk0..5 visual modules exactly aligned to source measured
  // collision top. Decks are a central gantry and two physically separate
  // refuge platforms connected by five real narrow spans. No plaza plane.
  let tileCount=0;
  for(const [x0,x1,z0,z1]of slabs){
   // Authored tiles abut at source collision boundaries. A real steel subdeck
   // at F-7mm closes float-rounding seam cracks in the visible walking mesh,
   // never crossing a shaft or extending beyond the exact support rectangles.
   add(new T.BoxGeometry(x1-x0,.36,z1-z0),trim,(x0+x1)/2,F-.187,(z0+z1)/2);
   const nx=Math.ceil((x1-x0)/6),nz=Math.ceil((z1-z0)/5.9),w=(x1-x0)/nx,d=(z1-z0)/nz;
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const n=tileCount++%6,o=clone('Walk'+n);o.scale.x*=w/bundle.proxies[n].size[0];o.scale.z*=d/bundle.proxies[n].size[2];o.updateMatrixWorld(true);
    const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.x+=x0+(ix+.5)*w-c.x;o.position.z+=z0+(iz+.5)*d-c.z;
    o.position.y+=F-bundle.proxies[n].top;o.name='M06_Underbelly_Deck_'+tileCount;group.add(o);
   }
  }
  const inside=(x,z)=>slabs.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  function rail(ax,az,bx,bz){
   const d=Math.hypot(bx-ax,bz-az),dx=bx-ax,dz=bz-az;
   const o=add(new T.BoxGeometry(.26,1.05,d),steel,(ax+bx)/2,F+.525,(az+bz)/2);o.rotation.y=Math.atan2(dx,dz);o.updateMatrixWorld(true);
   const cap=add(new T.BoxGeometry(.31,.06,d),edge,o.position.x,F+1.08,o.position.z);cap.rotation.y=o.rotation.y;cap.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(o,true).union(bounds(cap));boxes.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y,bottom:b.min.y});
  }
  // Generate railing only on true exposed union perimeter, never across spans.
  const xs=[...new Set(slabs.flatMap(([a,b])=>[a,b]))].sort((a,b)=>a-b),zs=[...new Set(slabs.flatMap(([, ,c,d])=>[c,d]))].sort((a,b)=>a-b);
  for(const x of xs)for(let j=1;j<zs.length;j++){const a=zs[j-1],b=zs[j],z=(a+b)/2;if(inside(x-.02,z)!==inside(x+.02,z))rail(x,a,x,b);}
  for(const z of zs)for(let j=1;j<xs.length;j++){const a=xs[j-1],b=xs[j],x=(a+b)/2;if(inside(x,z-.02)!==inside(x,z+.02))rail(a,z,b,z);}
  // Real refuge geometry is clearly adjacent to native source shelter markers,
  // rather than on the exact destination or extra interaction.
  for(const [i,x,z,yaw] of [[0,34.6,-28,Math.PI/2],[1,-32,11,Math.PI],[2,-.8,35,0]]){
   place('Refuge'+i,x,z,F,1.3,yaw,true);
   place('Signal'+i,x+(i===0?-2.2:2.8),z+2.8,F,1.15,yaw,true);
  }
  for(const [i,x,z]of [[0,-33,-15],[1,26,-8],[2,-28,17],[0,32,6],[1,4,-24],[2,-5,25]])place(['Cargo0001','Cargo1001','Cargo2001'][i],x,z,F,1.5,0,true);
  for(const [id,x,z,scale,yaw]of [['OldBeam0',-24,-20,1.5,.2],['OldBeam2',27,-34,1.4,.3],['OldBeam3',-23,19,1.4,-.2],['OldBeam5',26,11,1.25,.4],['OldBeam2',-4,-35,1.1,.2]])place(id,x,z,F,scale,yaw,true);
  for(const [x,z]of [[-27,-4],[26,-19],[-6,-8],[6,2],[29,12],[-35,20]])place('P_RubbleScatter',x,z,F,1.6,0,true);
  // Trusses remain above and below real gantry floor. Upper visual geometry
  // is truly raised, its individual mesh bounds are optional vertical cover.
  for(const z of [-28,-15,-2,12,26]){
   const o=place('OverTruss0',0,z,4.7,1.1,0,false);
   overhead.push(...raisedBeamContacts(o));
   const ob=bounds(o),os=ob.getSize(new T.Vector3()),h=ob.min.y-F;
   // The original overhead bay has four corner feet, not centre posts.
   // Align actual grounded extension columns under those visible feet.
   for(const side of [-1,1])for(const end of [-1,1]){const c=add(new T.BoxGeometry(.62,h+.025,.62),steel,side*(os.x/2-.24),F+h/2,z+end*(os.z/2-.24));c.updateMatrixWorld(true);boxes.push(box(c));}
   const under=place('UnderTruss0',0,z,-6.5,1.0,0,false);const b=bounds(under);under.position.y+=F-.38-b.max.y;
  }
  // Exposed inaccessible utility pipes and deeper ruined beams provide real
  // lower-level depth, never hidden walkable collision in the shafts.
  for(const side of [-1,1])for(const z of [-31,-17,0,16,30]){
   place(side<0?'Pipe-1_0':'Pipe1_0',side*13,z,-5,1.3,0,false);
   place(side<0?'UnderbellyWall-1_0':'UnderbellyWall1_0',side*43,z,-4,1.4,0,false);
   const cliff=place(side<0?'Cliff_-1_0001':'Cliff_1_0001',side*52,z,-9,1.55,0,false),b=bounds(cliff);
   if(side<0&&b.max.x>-40)cliff.position.x-=b.max.x+40;if(side>0&&b.min.x<40)cliff.position.x+=40-b.min.x;
  }
  // Canyon foundation is visibly far beneath, not usable floor.
  add(new T.BoxGeometry(88,.5,96),rust,0,-13,0);
  const reject=holes.map(v=>({...v,void:true})),boundary=[{minX:-60,maxX:-X,minZ:-60,maxZ:60},{minX:X,maxX:60,minZ:-60,maxZ:60},{minX:-60,maxX:60,minZ:-60,maxZ:-Z},{minX:-60,maxX:60,minZ:Z,maxZ:60}];
  const nav=new GridNav({boxes:[...boxes,...reject,...boundary],circles,bounds:50,cell:1});
  // Closed union of actual deck slabs rejects a zero-radius point on an
  // adjacent void seam or outer perimeter with no deck below it.
  const supports=(x,z,r=.45)=>slabs.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)&&Number.isFinite(x)&&Number.isFinite(z)&&x>=-X+r-1e-7&&x<=X-r+1e-7&&z>=-Z+r-1e-7&&z<=Z-r+1e-7&&holes.every(v=>{
   if(x>v.minX&&x<v.maxX&&z>v.minZ&&z<v.maxZ)return false;
   return Math.hypot(Math.max(v.minX-x,0,x-v.maxX),Math.max(v.minZ-z,0,z-v.maxZ))>=r-1e-7;});
  const distanceBox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
  function push(p,b,r){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)return;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}
  function project(p,r){if(supports(p.x,p.z,r))return;const candidates=slabs.map(([a,b,c,d])=>[clamp(p.x,a+r,b-r),clamp(p.z,c+r,d-r)]).filter(([x,z])=>supports(x,z,r));candidates.sort((a,b)=>Math.hypot(p.x-a[0],p.z-a[1])-Math.hypot(p.x-b[0],p.z-b[1]));if(candidates.length)[p.x,p.z]=candidates[0];else{p.x=0;p.z=11;}}
  function resolveXZ(p,r=.45,y=p.y){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}
   const solids=boxes.filter(b=>y<b.top-.015);
   if(y+1.7>=4.699)for(const b of overhead)if(y<b.top-.015&&y+1.7>=b.bottom)solids.push(b);
   const legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distanceBox(x,z,b)>=r-1e-7);
   project(p,r);for(let i=0;i<6&&!legal(p.x,p.z);i++){for(const b of solids)push(p,b,r);project(p,r);}if(legal(p.x,p.z))return;
   const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
   const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,15);if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}
   // Invalid/outside recovery also must not place an elevated body inside a beam.
   const candidate=spots.filter(([x,z])=>legal(x,z)).sort((a,b)=>Math.hypot(a[0]-x0,a[1]-z0)-Math.hypot(b[0]-x0,b[1]-z0))[0];
   if(legal(0,11)){p.x=0;p.z=11;}else if(candidate){[p.x,p.z]=candidate;}else{p.x=0;p.z=11;}
  }
  const spots=[];for(let x=-34;x<=34;x+=3)for(let z=-34;z<=34;z+=3)if(supports(x,z,2)&&nav.clearance(x,z)>=2)spots.push([x,z]);
  function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M06 native spawn capacity');return out;}
  const padOwned=new Set(),beaconMat=new T.MeshBasicMaterial({color:0x72ff91,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false});owned.add(beaconMat);
  for(let i=0;i<3;i++){const g=new T.Group();g.name='M06_Native_Rescue_Source_Beacon_'+i;group.add(g);g.visible=false;
   const ringM=new T.MeshBasicMaterial({color:0x7dff9a});owned.add(ringM);
   const ring=add(new T.TorusGeometry(1.25,.09,8,24),ringM,0,.08,0,g);ring.rotation.x=Math.PI/2;
   const pillar=add(new T.CylinderGeometry(.38,.75,12,10,1,true),beaconMat,0,6,0,g);
   const lamp=add(new T.OctahedronGeometry(.38),ringM,0,2,0,g);beacons.push({group:g,pillar,lampM:lamp,x:0,z:0});
  }
  function setBeacon(i,x,z,active){const b=beacons[i];if(!b)return;b.group.position.set(x,F,z);b.group.visible=!!active;b.x=x;b.z=z;}
  function setGravPads(list=[]){const retired=gravPads.splice(0);for(const p of retired)safe(()=>p.group.removeFromParent());for(const r of padOwned){owned.delete(r);safe(()=>r.dispose());}padOwned.clear();
   for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<2.35||!supports(x,z,2.35))throw Error('M06 source pad obstruction '+x+','+z+' '+nav.clearance(x,z));const g=new T.Group();group.add(g);g.position.set(x,F,z);const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);padOwned.add(m);padOwned.add(geo);const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);gravPads.push({x,z,y:F,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
  function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}for(const b of beacons)if(b.group.visible)b.lampM.rotation.y+=dt;}
  // Static only; beacon nodes remain independent and real visibility can toggle.
  group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||beacons.some(b=>o.parent===b.group))return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
  let merged=0;for(const list of buckets.values())if(list.length>1){const c=[];let g;try{for(const o of list)c.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(c,false);}finally{release(c);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M06_NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
  for(const [x,z]of [[0,11],...MISSIONS[5].phases[1].points,...MISSIONS[5].gravPads.map(p=>p.slice(0,2))])if(!supports(x,z,1.5)||nav.clearance(x,z)<1.5)throw Error('M06 source anchor blocked '+x+','+z);
  setGravPads(MISSIONS[5].gravPads);scene.add(group);
  return {chapterId:'M06.damagedGantry',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:(x,z)=>supports(x,z,0)?F:-32,resolveXZ,supports,setGravPads,setBeacon,update,dispose,setReflections(){},removeRelay(){},get relay(){return null;},stats:{gantries:3,bridges:5,tiles:tileCount,sourceAnchors:3,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
