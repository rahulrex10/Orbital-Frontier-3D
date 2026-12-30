// Native QA M07 C01 geography, distinct from the C02 distribution interaction.
// Three physical channels and crosswalks use the original Hollow Gate geometry.
// Native source waves, receipts, grav-pad vectors and C02 owner remain unchanged.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'lumen_modular_kit.glb':'b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a',
 'm07_hollow_gate_scene.glb':'34c26c1bccbddf92845943e628663abcac7e9112f24b8649125d4dd30c6622ef',
 'm07_hollow_gate_collisions.glb':'40cbe480d196db25754e4d3aebba416489108eb49cc7f559bfaa17a6f36bc7ff'
};
const kitIds=['P_LumenCliffSpire','P_LumenCrystalCluster','P_LumenCrystalSpire','P_LumenGuardrail','P_LumenPrismCauseway','P_LumenBridgeSupport'];
const deckIds=['P_WayfinderDeck_HollowGate_00','P_WayfinderDeck_HollowGate_03','P_WayfinderDeck_HollowGate_05'];
const pillarIds=[-1,1].flatMap(s=>[0,2,4].map(i=>'P_ResonancePillar_side_res_'+s+'_'+i));
const ringIds=[...Array.from({length:6},(_,i)=>'P_WayfinderGateSector_inner_'+i),...Array.from({length:6},(_,i)=>'P_ValeCoreRingSector_middle_'+i),'P_ValeShaftRib_outer'];
const floor=.17,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bounds=o=>new T.Box3().setFromObject(o,true);
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const t of Object.values(m))if(t?.isTexture)s.add(t);}});return s;};
const disposeSet=s=>{for(const r of s)try{r.dispose?.();}catch{}};
const box=o=>{const b=bounds(o);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};};
export async function loadM07ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [n,sha]of Object.entries(PIN)){
   if(signal.aborted||!subtle)throw Error('M07 geography cancelled/SHA unavailable');
   const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(h!==sha||signal.aborted)throw Error('M07 geography SHA/abort '+n);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);
   if(signal.aborted)throw Error('M07 geography cancelled');
  }
  const [kit,assembly,collision]=roots,nodes={};
  for(const id of [...kitIds,...deckIds,...pillarIds,...ringIds]){const node=(kitIds.includes(id)?kit:assembly).getObjectByName(id);if(!node)throw Error('M07 authored geometry absent '+id);nodes[id]=node;}
  const p=collision.children.filter(n=>n.name.startsWith('COL_HollowGate_Walk_')),res=collision.children.filter(n=>n.name.startsWith('COL_Hollow_Res_'));
  if(p.length!==6||res.length!==6)throw Error('M07 authored collision source incomplete');
  let closed=false;return {nodes,deckProxies:p,pillarProxies:res,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
export function createM07ChannelWorld(scene,bundle,pal){
 if([...kitIds,...deckIds,...pillarIds,...ringIds].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||bundle.deckProxies?.length!==6||bundle.pillarProxies?.length!==6)throw Error('M07 incomplete prepared geography');
 const group=new T.Group();group.name='M07_Three_Distribution_Channels_Native';
 const boxes=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[],owned=new Set(),borrowed=new Set(Object.values(bundle.nodes).flatMap(o=>[...resources(o)]));
 let closed=false;function dispose(){if(closed)return;closed=true;try{group.removeFromParent();}catch{}disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));try{group.clear();}catch{}}
 try{
 const mat=color=>{const m=new T.MeshStandardMaterial({color,roughness:.8,metalness:.18});owned.add(m);return m;};
 const deckMat=mat(0x334852),trim=mat(0xb18654),side=mat(0x273d4a),voidMat=mat(0x111729);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 function place(id,x,z,y,scale=1,yaw=0,solid=true){
  const o=bundle.nodes[id].clone(true);o.name='M07_'+id+'_'+group.children.length;
  o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);const b=bounds(o),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(box(o));return o;
 }
 // Three channels with two open shafts; crosswalks at south, centre, and the
 // north collector. North forecourt retains the native Warden-style fallback
 // spawn range x[-12,12], z=-26, while side pads keep exact stock coordinates.
 const rects=[[-28,-16,-35,35],[-6,6,-35,35],[16,28,-35,35],[-28,28,-35,-22],[-28,28,-4,4],[-28,28,22,35]];
 const holes=[[-16,-6,-22,-4],[-16,-6,4,22],[6,16,-22,-4],[6,16,4,22]];
 for(const [a,b,c,d]of rects){const x=(a+b)/2,z=(c+d)/2;add(new T.BoxGeometry(b-a,.8,d-c),deckMat,x,floor-.4,z);add(new T.BoxGeometry(b-a,.22,d-c),side,x,floor-.91,z);}
 // Original deck geometry forms copper routing ribs on a thin exact native
 // walking surface, leaving no step, fake pickup, or hidden collision bridge.
 let i=0;for(const x of [-22,0,22])for(let z=-30;z<=30;z+=6){
   const id=deckIds[i++%deckIds.length],o=place(id,x,z,floor-1.12,1,0,false);
   const b=bounds(o);o.scale.x*=10.4/(b.max.x-b.min.x);o.scale.z*=5.95/(b.max.z-b.min.z);o.updateMatrixWorld(true);
   const c=bounds(o);o.position.y+=floor+.025-c.max.y;o.updateMatrixWorld(true);
 }
 // Metallic channels on the surface as route identifiers (not C02 controls).
 for(const x of [-22,0,22])for(const s of [-1,1])add(new T.BoxGeometry(.11,.018,67),trim,x+s*4,floor+.009,0);
 // Guard edges surround physical voids, and the underlying void boxes are also
 // visible to native AI nav/camera/projectile collision. No crossing by foot.
 const rail=(ax,az,bx,bz)=>{const d=Math.hypot(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,o=add(new T.BoxGeometry(ax===bx?.26:d,.76,ax===bx?d:.26),side,x,floor+.38,z);boxes.push(box(o));add(new T.BoxGeometry(ax===bx?.32:d,.06,ax===bx?d:.32),trim,x,floor+.79,z);};
 for(const [a,b,c,d]of [[-28,28,-35,35],...holes]){rail(a,c,b,c);rail(a,d,b,d);rail(a,c,a,d);rail(b,c,b,d);}
 for(const [a,b,c,d]of holes)boxes.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.8,void:true});
 for(const [a,b,c,d]of [[-42,-28,-42,42],[28,42,-42,42],[-42,42,-42,-35],[-42,42,35,42]])boxes.push({minX:a,maxX:b,minZ:c,maxZ:d,top:floor+.8,void:true});
 // Six existing resonance pillars identify the three channels. Their actual
 // transformed visual bounds own standing collision, not the undersized old
 // prototype markers. Keep native pad locations and collector lanes clear.
 for(const [j,[x,z]]of [[-25,-15],[-19,14],[-3,-15],[3,14],[19,-15],[25,14]].entries())place(pillarIds[j],x,z,floor,1,0,true);
 for(const x of [-22,0,22])for(const z of [-32,32])place('P_LumenCrystalCluster',x+4.1,z,floor,1,0,true);
 // The original thirteen ring pieces remain a single recognizable assembly
 // above the north edge, beyond the walk/collision footprint, not a fake puzzle.
 const landmark=new T.Group();landmark.name='M07_Original_HollowGate_13_Pieces';group.add(landmark);
 for(const id of ringIds){const o=bundle.nodes[id].clone(true);landmark.add(o);}
 landmark.scale.setScalar(1.7);landmark.position.set(0,4,-24);landmark.updateMatrixWorld(true);
 const ringBox=bounds(landmark);landmark.position.z+=-37-ringBox.max.z;landmark.updateMatrixWorld(true);
 for(const s of [-1,1])for(const z of [-34,-18,0,18,34]){
  place('P_LumenCliffSpire',s*35,z,floor-7,1.8,s*.6,false);
  place('P_LumenCrystalSpire',s*36,z+2,floor-2,1.5,s*.4,false);
 }
 for(const [a,b,c,d]of holes){place('P_LumenBridgeSupport',(a+b)/2,(c+d)/2,floor-6,1.8,0,false);}
 add(new T.BoxGeometry(100,1,100),voidMat,0,floor-12,0);
 // Batch immutable materials while preserving original semantic names and
 // borrowed decoded GLTF resources. Actual pads are separate moving objects.
 group.updateMatrixWorld(true);const buckets=new Map();group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){const copies=[];let g;try{for(const o of list)copies.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));g=mergeGeometries(copies,false);}finally{disposeSet(copies);}if(!g)continue;owned.add(g);const o=new T.Mesh(g,list[0].material);o.name='M07NativeBatch_'+merged++;o.receiveShadow=true;for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);}
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 const inside=(x,z)=>rects.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
 // A centre on a deck is not sufficient: keep the full actor footprint clear
 // of all four open shafts and the outer perimeter, even at jet height.
 const supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-28+r-1e-7&&x<=28-r+1e-7&&z>=-35+r-1e-7&&z<=35-r+1e-7&&holes.every(([a,b,c,d])=>{
  if(x>a&&x<b&&z>c&&z<d)return false;
  return Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d))>=r-1e-7;
 });
 const project=(p,r)=>{
  if(supports(p.x,p.z,r))return;
  const candidates=rects.map(([a,b,c,d])=>[clamp(p.x,a+r,b-r),clamp(p.z,c+r,d-r)]).filter(([x,z])=>supports(x,z,r));
  candidates.sort((a,b)=>Math.hypot(p.x-a[0],p.z-a[1])-Math.hypot(p.x-b[0],p.z-b[1]));
  if(candidates.length)[p.x,p.z]=candidates[0];else{p.x=0;p.z=11;}
 };
 const distanceBox=(x,z,b)=>{
  if(x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ)return -Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z);
  return Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 };
 function resolveXZ(p,r=.45,y=p.y){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}
  const solids=boxes.filter(b=>!b.void&&y<b.top-.4);
  const legal=(x,z)=>supports(x,z,r)&&solids.every(b=>distanceBox(x,z,b)>=r-1e-7);
  project(p,r);
  for(let pass=0;pass<6&&!legal(p.x,p.z);pass++){
   for(const b of solids){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;
    if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}}
   project(p,r);
  }
  if(legal(p.x,p.z))return;
  // Crystal/rail narrow pockets can oscillate between two overlaps. Recover
  // to the closest proven local position instead of returning an intersecting
  // footprint. This runs only on residual invalid positions, not every frame.
  const x0=p.x,z0=p.z;
  for(let d=.025;d<=3.01;d+=.025)for(let i=0;i<32;i++){
   const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;
   if(legal(x,z)){p.x=x;p.z=z;return;}
  }
  const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,12);
  if(cell){const [x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}
  p.x=0;p.z=11;
 }
 const spots=[];for(let x=-24;x<=24;x+=4)for(let z=-32;z<=32;z+=4)if(inside(x,z)&&nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(p[0]-a[0],p[1]-a[1])>=10)),out=[],score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}if(out.length!==count)throw Error('M07 native wave capacity');return out;}
 function setGravPads(list=[]){for(const p of gravPads){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}gravPads.length=0;for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M07 source pad collision');const g=new T.Group();g.position.set(x,floor,z);group.add(g);const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y:floor,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}}
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
 if(spots.length<25||[[0,11],[-22,0],[22,0],[0,-24],[0,-26]].some(([x,z])=>nav.clearance(x,z)<1.5)){dispose();throw Error('M07 route/pad capacity');}
 scene.add(group);return {chapterId:'M07.copperChannels',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,supports,groundHeight:()=>floor,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{channels:3,shafts:holes.length,sourceRingPieces:ringIds.length,sourceDeckSections:i,sourcePillars:pillarIds.length,spots:spots.length,boxes:boxes.length,merged}};
 }catch(err){dispose();throw err;}
}
