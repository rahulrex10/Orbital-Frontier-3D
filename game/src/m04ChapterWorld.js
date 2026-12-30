// QA native M04 geography: actual Lumen gate assembly adapted to a cross-shaped
// three-lane causeway. Stock encounter, choice and settlement remain authoritative.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'lumen_modular_kit.glb':'b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a',
 'm04_prism_gate_scene.glb':'c1bf6f72c8431f4a299bad3b943f1164993bff18521a6313f23cd3d2ee78145c',
 'm04_prism_gate_collisions.glb':'c2506eab2e696a98e6f8e3e133d20070bbcfbbbfe5d6c4725bac9dc32bb5b589'
};
const required=['P_LumenCliffSpire','P_LumenCrystalCluster','P_LumenCrystalSpire','P_LumenPrismPylon','P_LumenGuardrail','P_LumenObservatoryWall','P_LumenPrismCauseway','P_LumenLandingPad','P_LumenOrbitRelay'];
const rootsRequired=['P_LumenPrismGateRing_016','P_LumenGateButtress_017','P_LumenGateButtress_019','P_LumenPrismPylon_018','P_LumenPrismPylon_020001'];
const collisionRequired=['COL_M04_Buttress_','COL_M04_Gate_Left','COL_M04_Gate_Right','COL_M04_Gate_Upper'];
const FLOOR=.17;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const resources=root=>{const s=new Set();root?.traverse(o=>{if(o.geometry)s.add(o.geometry);for(const m of [o.material].flat())if(m){s.add(m);for(const x of Object.values(m))if(x?.isTexture)s.add(x);}});return s;};
const disposeSet=s=>{for(const x of s)try{x.dispose?.();}catch{}};
const bounds=o=>new T.Box3().setFromObject(o,true);
const box=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y});
export async function loadM04ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [name,expected] of Object.entries(PIN)){
   if(!subtle||signal.aborted)throw Error('M04 terrain hash/abort');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(h!==expected||signal.aborted)throw Error('M04 terrain asset SHA/abort '+name);
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);
   if(signal.aborted)throw Error('M04 terrain cancelled');
  }
  const [kit,assembly,collision]=roots,nodes={},gate=[],proxies=[];
  for(const id of required){const o=kit.getObjectByName(id);if(!o)throw Error('M04 Lumen kit missing '+id);nodes[id]=o;}
  for(const id of rootsRequired){const o=assembly.getObjectByName(id);if(!o)throw Error('M04 authored gate missing '+id);gate.push(o);}
  collision.traverse(o=>{if(collisionRequired.some(p=>o.name.startsWith(p)))proxies.push(o);});
  if(proxies.length!==5)throw Error('M04 authored gate collision missing '+proxies.length);
  let closed=false;
  return {nodes,gate,proxies,dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(r=>[...resources(r)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
// The authored ring is curved: its older frame proxies cover only outer uprights.
// Clip actual ring triangles to the standing-body band and conservatively keep
// each side's contact footprint. Preserve the real center aperture for traversal.
function ringStandingContacts(ring){
 const sides=[new T.Box3(),new T.Box3()],low=FLOOR+.04,high=FLOOR+1.75;
 const clip=(poly,y,lower)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aIn=lower?a.y>=y:a.y<=y,bIn=lower?b.y>=y:b.y<=y;if(aIn)out.push(a);if(aIn!==bIn)out.push(a.clone().lerp(b,(y-a.y)/(b.y-a.y)));}return out;};
 ring.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,index=o.geometry.index,n=index?.count??pos.count;for(let i=0;i<n;i+=3){const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,index?index.getX(i+j):i+j).applyMatrix4(o.matrixWorld));for(const p of clip(clip(tri,low,true),high,false))sides[p.x<0?0:1].expandByPoint(p);}});
 if(sides.some(b=>b.isEmpty())||sides[0].max.x>-1.4||sides[1].min.x<1.4)throw Error('M04 authored ring aperture invalid');
 const top=bounds(ring).max.y;return sides.map(b=>({...box(b),top,ringContact:true}));
}
export function createM04GateWorld(scene,bundle,pal){
 const group=new T.Group();group.name='M04_Lumen_Prism_Gate_Native';
 const boxes=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 const owned=new Set(),borrowed=new Set([...Object.values(bundle.nodes),...bundle.gate].flatMap(o=>[...resources(o)]));
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.86,metalness:.12,emissive,emissiveIntensity:emissive?.65:0});owned.add(m);return m;};
 const slate=mat(0x3b596a),edge=mat(0x203643),lane=mat(0x72959d),bronze=mat(0xb69565),branchLight=mat(0x8bdad9,0x216b72),chasm=mat(0x101e2a);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 // Distinct continuous bridge geometry: stem, transverse branch decks,
 // narrow throat and octagonal-looking north Warden forecourt. No plaza.
 const rects=[[-15,15,10,35],[-32,32,-15,10],[-15,15,-19,-15],[-23,23,-35,-19]];
 for(const [a,b,c,d] of rects){
  const x=(a+b)/2,z=(c+d)/2;
  add(new T.BoxGeometry(b-a,1.4,d-c),slate,x,FLOOR-.7,z);
  add(new T.BoxGeometry(b-a+.02,.25,d-c+.02),edge,x,FLOOR-1.27,z);
 }
 const place=(id,x,z,y=FLOOR,scale=1,yaw=0,solid=true)=>{
  const o=bundle.nodes[id].clone(true);o.name='M04_'+id+'_'+group.children.length;
  o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const bb=bounds(o),c=bb.getCenter(new T.Vector3());o.position.set(x-c.x,y-bb.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);
  if(solid)boxes.push(box(bounds(o)));return o;
 };
 // Figure-four route: distinct marked lanes lead to actual choice platforms
 // on opposite sides and converge at the real native Warden phase.
 for(const [x,z,w,l] of [[0,22.5,7,25],[0,-2.5,7,25],[0,-17,7,4],[0,-27,11,16],[-22,-9,19,7],[22,-9,19,7]])add(new T.BoxGeometry(w,.012,l),lane,x,FLOOR+.006,z);
 for(const side of [-1,1]){
  for(const x of [side*17,side*27]){
   add(new T.BoxGeometry(2,.024,13),bronze,x,FLOOR+.012,-7);
   for(const z of [-13,1])place('P_LumenPrismPylon',x,z,FLOOR,1.45,0,true);
  }
  place('P_LumenPrismPylon',side*24,-7,FLOOR,2.1,0,true);
  place('P_LumenCrystalCluster',side*26,-11,FLOOR,1.7,.55,true);
  place('P_LumenObservatoryWall',side*28,-3,FLOOR,1.3,Math.PI/2,true);
  place('P_LumenCrystalSpire',side*12,23,FLOOR,1.6,.4,true);
  place('P_LumenCrystalCluster',side*18,-30,FLOOR,1.8,.7,true);
 }
 // Original authored ring, buttresses, pylons and physical gate frame proxies
 // are kept in their relative arrangement. Aperture opens toward the Warden.
 const gateScale=1.45,offset=new T.Vector3(0,FLOOR-4.3*gateScale,-12.6);
 const G=new T.Group();G.name='M04_Actual_Authored_PrismGate';G.scale.setScalar(gateScale);G.position.copy(offset);group.add(G);
 for(const node of bundle.gate)G.add(node.clone(true));
 G.updateMatrixWorld(true);
 const originalRing=G.getObjectByName('P_LumenPrismGateRing_016');if(!originalRing){disposeSet(new Set([...owned,...resources(group)].filter(x=>!borrowed.has(x))));group.clear();throw Error('M04 ring contact source missing');}
 try{boxes.push(...ringStandingContacts(originalRing));}catch(err){disposeSet(new Set([...owned,...resources(group)].filter(x=>!borrowed.has(x))));group.clear();throw err;}
 // The two original pylons project above the deck; their exact visible bounds
 // provide physical blocking rather than letting the capsule walk through crystal.
 for(const node of G.children)if(node.name.includes("PrismPylon")){const b=bounds(node);if(b.max.y>FLOOR+.4)boxes.push(box(b));}
 for(const node of bundle.proxies){
  node.updateMatrixWorld(true);const b=bounds(node);b.min.multiplyScalar(gateScale).add(offset);b.max.multiplyScalar(gateScale).add(offset);
  // Upper cap is above hero and not a planar nav obstacle. Preserve vertical
  // visual clearance; the native planar solver cannot encode an overhead arch.
  if(node.name.includes('Upper')){overhead.push({...box(b),bottom:b.min.y});continue;}
  boxes.push(box(b));
 }
 // Real original deck modules support the central causeway from below, and
 // clearly visible rail boundary around the narrow neck and branch plazas.
 for(const z of [-29,-23,-17,-11,-5,1,7,13,19,25,31])
  place('P_LumenPrismCauseway',0,z,FLOOR-.5,1.4,0,false);
 const edgeSegments=[
  [-15,10,-15,35],[15,10,15,35],[-15,35,15,35],[-32,10,-15,10],[15,10,32,10],
  [-32,-15,-32,10],[32,-15,32,10],[-32,-15,-15,-15],[15,-15,32,-15],
  [-15,-19,-15,-15],[15,-19,15,-15],[-23,-19,-15,-19],[15,-19,23,-19],
  [-23,-35,-23,-19],[23,-35,23,-19],[-23,-35,23,-35]
 ];
 for(const [ax,az,bx,bz] of edgeSegments){
  const d=Math.hypot(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,vertical=ax===bx;
  const o=add(new T.BoxGeometry(vertical?.45:d,.86,vertical?d:.45),edge,x,FLOOR+.43,z);
  boxes.push(box(bounds(o)));
  add(new T.BoxGeometry(vertical?.52:d,.1,vertical?d:.52),bronze,x,FLOOR+.91,z);
  // Huge non-colliding cliff masses beyond the bridge rim, not city blocks.
 }
 for(const side of [-1,1])for(const z of [-35,-22,-5,11,26,38]){
  place('P_LumenCliffSpire',side*(Math.abs(z)<12?39:29),z,FLOOR-10,2.1,side*.5,false);
  place('P_LumenCrystalSpire',side*(Math.abs(z)<12?38:28),z+3,FLOOR-1,2.3,side*.37,false);
 }
 add(new T.BoxGeometry(105,1,105),chasm,0,FLOOR-13,0);
 // Block non-walkable excluded quadrants in native nav, physics and camera;
 // elevated player position is clamped to the actual physical deck footprint.
 for(const side of [-1,1]){
  const voidBox=(a,b,c,d)=>boxes.push({minX:side<0?-b:a,maxX:side<0?-a:b,minZ:c,maxZ:d,top:FLOOR+.92,void:true});
  voidBox(15,42,10,42);voidBox(32,42,-15,10);voidBox(15,42,-19,-15);voidBox(23,42,-42,-19);
 }
 boxes.push({minX:-42,maxX:42,minZ:35,maxZ:42,top:FLOOR+.92,void:true},{minX:-42,maxX:42,minZ:-42,maxZ:-35,top:FLOOR+.92,void:true});
 const inside=(x,z)=>rects.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 const dbox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 const voids=boxes.filter(b=>b.void),supports=(x,z,r=.45)=>Number.isFinite(x)&&Number.isFinite(z)&&inside(x,z)&&voids.every(b=>dbox(x,z,b)>=r-1e-7);
 const project=(p,r)=>{
  if(supports(p.x,p.z,r))return;
  const candidates=rects.map(([a,b,c,d])=>[clamp(p.x,a+r,b-r),clamp(p.z,c+r,d-r)]).filter(([x,z])=>supports(x,z,r));candidates.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z));
  if(candidates.length)[p.x,p.z]=candidates[0];else{p.x=0;p.z=11;}
 };
 function resolveXZ(p,r=.45,feetY=p.y){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){p.x=0;p.z=11;}project(p,r);
  const solids=[...boxes,...overhead].filter(b=>!b.void&&feetY<b.top-(b.m04RaisedShutter?.005:.4)&&(b.bottom===undefined||feetY+1.7>b.bottom+.005));
  const legal=(x,z)=>supports(x,z,r)&&solids.every(b=>dbox(x,z,b)>=r-1e-7);
  for(let pass=0;pass<6&&!legal(p.x,p.z);pass++){
   for(const b of solids){const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;
    if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
   }project(p,r);
  }
  if(legal(p.x,p.z))return;
  const x0=p.x,z0=p.z;for(let d=.05;d<=3.01;d+=.05)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(legal(x,z)){p.x=x;p.z=z;return;}}
  const cell=nav.nearestWalkable(...nav.worldToCell(x0,z0),r,15);if(cell){const[x,z]=nav.cellCenter(...cell);if(legal(x,z)){p.x=x;p.z=z;return;}}p.x=0;p.z=11;
 }
 // The raised shutter is a physical overhead plate. Swept ascent cannot
 // tunnel through its lower face, and planar collision ejects partial
 // overhead contact on descent without inventing a standable roof.
 function resolveHeroVertical(p,vel,previousY,r=.45,height=1.7){
  if(!Number.isFinite(previousY)||!Number.isFinite(p.y)||!Number.isFinite(vel.y)||p.y<=previousY)return;
  for(const b of overhead){if(!b.m04RaisedShutter)continue;const dx=p.x-clamp(p.x,b.minX,b.maxX),dz=p.z-clamp(p.z,b.minZ,b.maxZ);
   if(dx*dx+dz*dz<=r*r&&previousY+height<=b.bottom+.005&&p.y+height>=b.bottom-.005){p.y=Math.min(p.y,b.bottom-height-.012);vel.y=Math.min(0,vel.y);}
  }
 }
 const spots=[];for(let z=-32;z<=32;z+=4)for(let x=-28;x<=28;x+=4)if(inside(x,z)&&nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){
  const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&avoid.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=10));
  const out=[];const score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;
  while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}
  if(out.length!==count)throw Error('M04 native wave capacity');return out;
 }
 // Batch immutable static geometry by material, leaving exact collision boxes,
 // resource ownership and individually animated native pad controls separate.
 group.updateMatrixWorld(true);const buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;
 for(const list of buckets.values())if(list.length>1){
  const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)),g=mergeGeometries(copies,false);copies.forEach(c=>c.dispose());if(!g)continue;
  const o=new T.Mesh(g,list[0].material);o.name='M04NativeBatch_'+merged++;o.receiveShadow=true;owned.add(g);
  for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}
  group.add(o);
 }
 function setGravPads(list=[]){
  for(const p of gravPads){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}gravPads.length=0;
  for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M04 source pad collision');const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);
   const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;
   gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});
  }
 }
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
 let closed=false;
 function dispose(){if(closed)return;closed=true;try{group.removeFromParent();}catch{}disposeSet(new Set([...owned,...resources(group)].filter(x=>!borrowed.has(x))));try{group.clear();}catch{}}
 for(const [x,z,r]of [[0,11,1.3],[-18,-10,1.4],[18,-10,1.4],[-20,4,1],[20,4,1],[0,-18,1],[-12,-30,1],[12,-30,1],[0,-26,1.8],[-12,-26,1.8],[12,-26,1.8]]){
  if(nav.clearance(x,z)<r){dispose();throw Error('M04 source anchor unsafe '+x+','+z+' clearance '+nav.clearance(x,z));}
 }
 scene.add(group);
 return {chapterId:'M04.prismGateCauseway',group,m04RelayTemplate:bundle.nodes.P_LumenOrbitRelay,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight:()=>FLOOR,resolveHeroVertical,resolveXZ,supports,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{spots:spots.length,boxes:boxes.length,gateParts:bundle.gate.length,merged}};
}
export function restoredM04Choice(world,mission,phase,choice,outcome,savedChoices){
 if(world?.chapterId!=='M04.prismGateCauseway'||mission!==3||phase!==0||choice?.id!=='ch04_chart'||outcome?.id!==choice.id)return false;
 const a=outcome.flag===choice.flagA&&outcome.title===choice.titleA&&outcome.reward===choice.rewardA;
 const b=outcome.flag===choice.flagB&&outcome.title===choice.titleB&&outcome.reward===choice.rewardB;
 return (a||b)&&savedChoices?.[choice.id]===outcome.flag;
}
