// Native M14 QA vault geography. Reuses the authored upper/lower Choir scene,
// while leaving the tested optional route/worker/ladder/sentinel owner alone.
// Source native waves, relay, choice and Warden remain the sole authority.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {M14_LOW_OBSTRUCTIONS} from './m14LowerObstructionData.js';
const PIN={
 'm14_choir_below_batched_scene.glb':'2c56a10eaa676b1ea7cdf09846c4dea1548ec296acfdee72602fed7dc6a6a265',
 'm14_choir_below_collisions.glb':'8d797eaddff3e0d324b0efe1cbb0b5d84c8ebc1a05ea9496936de63131746223',
 'm14_choir_lower_route_additive_visual.glb':'b32cbad4446a5ccb3029ee4dcc66d9f095e9121b9ac3bb928195b3eec9b8340f',
 'm14_choir_lower_route_additive_colliders.glb':'4c8ab38de2a1def65e0d231ec67c8557fabe43f0c48ed02f8a6c7c2db87a44f5'
};
const FLOOR=.15,UPPER=4.17,XS=2.2,ZS=1.6,ZOFF=4,YOFF=2.17,X=24,Z=35;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);}});return set;};
const disposeSet=set=>{for(const x of set)try{x.dispose?.();}catch{}};
const bounds=o=>new T.Box3().setFromObject(o,true);
const asBox=b=>({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:b.min.y,top:b.max.y});
const floorNode=n=>/^COL_Choir_Walk_\d+$/.test(n)||/^COL_ADD_M14_Stair_\d+$/.test(n)||/^COL_ADD_M14_(LowerCrossDeck|LowerStairLanding|StairSeamPlate|LowerUnderpass|WorkerSafePlatform|LadderApproach|UpperLadderLanding|UpperStairLanding|UpperStairBridge)$/.test(n);
const solidNode=n=>/^COL_Choir_Rail_|^COL_CHOIR_PIL_|^COL_CHOIR_RES_|^COL_ChoirVaultLeg_|^COL_ADD_M14_(StairPost_|StairRail_|UpperStairSouth_|UpperStairOuter_|CrossNorth_|CrossSouth_|WorkerEast_|WorkerWest_|LadderApproachNorth_|LadderApproachSouth_|UpperLandingNorth_|UpperLandingSouth_|OptionalVaultBlock|LadderRail_)/.test(n);
export async function loadM14ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
  for(const [n,sha] of Object.entries(PIN)){
   if(!subtle||signal.aborted)throw Error('M14 geography SHA/cancelled');
   const raw=await fetchAsset(n,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
   if(hash!==sha||signal.aborted)throw Error('M14 geography asset SHA/abort '+n);
   const parsed=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(parsed.scene);if(signal.aborted)throw Error('M14 geography cancelled');
  }
  const [beauty,collision,extension,extensionCollision]=roots;
  const floors=[],solids=[];
  for(const root of [collision,extensionCollision]){root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;if(floorNode(o.name))floors.push(o);else if(solidNode(o.name))solids.push(o);});}
  const treadCount=floors.filter(o=>/^COL_ADD_M14_Stair_\d+$/.test(o.name)).length;
  if(treadCount!==24||floors.filter(o=>o.name.startsWith('COL_Choir_Walk')).length!==6||solids.length<55||!extension.getObjectByName('ADD_M14_LowerRouteVisual')||!collision.getObjectByName('COL_Choir_OrnamentalRing'))throw Error('M14 authored geometry incomplete');
  let closed=false;return{beauty,extension,floors,solids,ring:collision.getObjectByName('COL_Choir_OrnamentalRing'),dispose(){if(!closed){closed=true;disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));}}};
 }catch(e){disposeSet(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
export function createM14VaultWorld(scene,bundle,pal,{derivedObstructions=true}={}){
 if(!bundle?.beauty||!bundle?.extension||!bundle?.ring||!Array.isArray(bundle.floors)||bundle.floors.length<30||!Array.isArray(bundle.solids)||bundle.solids.length<55)throw Error('M14 incomplete prepared geography');
 const group=new T.Group();group.name='M14_Choir_Inverted_Architecture_Native';
 const boxes=[],navBoxes=[],physical=[],overhead=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 const borrowed=new Set([bundle.beauty,bundle.extension].flatMap(o=>[...resources(o)])),owned=new Set();
 const mat=(color,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.88,metalness:.10,emissive,emissiveIntensity:emissive?.75:0});owned.add(m);return m;};
 const dark=mat(0x484a51),edge=mat(0x343137),bronze=mat(0xb19662),slate=mat(0x6d6866),guide=mat(0x5f9f9a),teal=mat(0x64d5ce,0x1b7271);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 const expose=p=>{if(p.bottom>FLOOR+.2)overhead.push(p);else boxes.push(p);};
 const solid=(o,nav=true)=>{o.updateMatrixWorld(true);const b=asBox(bounds(o));physical.push(b);expose(b);if(nav)navBoxes.push(b);return o;};
 // Actual original vaulted geometry, including inverted architecture silhouette
 // and lower route assembly, adapted as an expanded native gallery.
 // Physics/camera continue to use ordinary +Y gravity; no inverted physics claim.
 const real=new T.Group();real.name='M14_Authored_Choir_Vault_Assembly';real.position.set(0,YOFF,ZOFF);real.scale.set(XS,1,ZS);group.add(real);const stairVisual=bundle.extension.clone(true),vaultVisual=bundle.beauty.clone(true);real.add(vaultVisual,stairVisual);real.updateMatrixWorld(true);
 const stairMeshes=new Set();stairVisual.traverse(o=>{if(o.isMesh)stairMeshes.add(o);});
 // Actual source shell has a higher brick wall intruding into the exact original
 // Archive Relay volume (the source route-only collision omitted this). Cut a
 // bounded alcove in the cloned static triangles, never edit the pinned asset
 // or the separate M14 prelude/worker/stairs controller.
 const alcove=new T.Box3(new T.Vector3(-23.15,FLOOR-.03,6.65),new T.Vector3(-16.85,5.35,13.35));
 let removedAlcoveTriangles=0;
 const tri=new T.Triangle(),verts=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 vaultVisual.traverse(o=>{
  if(!o.isMesh||!o.geometry||Array.isArray(o.material)||!bounds(o).intersectsBox(alcove))return;
  const source=o.geometry,index=source.index,pos=source.attributes.position,count=index?.count??pos.count;
  const keep=[];let removed=0;
  for(let i=0;i<count;i+=3){
   const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);
   for(let j=0;j<3;j++)verts[j].fromBufferAttribute(pos,ids[j]).applyMatrix4(o.matrixWorld);
   tri.set(...verts);
   if(alcove.intersectsTriangle(tri)){removed++;continue;}keep.push(...ids);
  }
  if(!removed)return;
  if(!keep.length){o.visible=false;removedAlcoveTriangles+=removed;return;}
  const g=new T.BufferGeometry();
  for(const [name,attr]of Object.entries(source.attributes)){
   if(attr.isInterleavedBufferAttribute)throw Error('M14 alcove interleaved geometry unsupported');
   const array=new attr.array.constructor(keep.length*attr.itemSize);
   for(let i=0;i<keep.length;i++)for(let k=0;k<attr.itemSize;k++)array[i*attr.itemSize+k]=attr.array[keep[i]*attr.itemSize+k];
   g.setAttribute(name,new T.BufferAttribute(array,attr.itemSize,attr.normalized));
  }
  g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;owned.add(g);removedAlcoveTriangles+=removed;
 });
 if(removedAlcoveTriangles<10)throw Error('M14 actual Archive Relay alcove not authored');

 const transform=o=>asBox(bounds(o).applyMatrix4(real.matrixWorld));
 // Broad lower archive floor beneath the original catwalk, with 2 cm reveal
 // under the actual lower-route floor to avoid intersecting coplanar surfaces.
 add(new T.BoxGeometry(48,1,70),dark,0,FLOOR-.5,0);
 for(const o of bundle.floors){const p={...transform(o),name:o.name};platforms.push(p);if(p.top>FLOOR+.4)overhead.push(p);}
 for(const o of bundle.solids){
  const p={...transform(o),name:o.name};physical.push(p);expose(p);
  // Elevated rail posts remain in native nav conservatively to keep ground
  // routes out of rail edges; lower physical traversals use actual heights.
  // Exclude individual thin ladder uprights from coarse nav; real collision is retained.
  if(!o.name.includes('LadderRail_'))navBoxes.push(p);
 }
 // The original ornamental ring proxy is its entire bounding box. Its
 // central aperture must remain open. Split only the outer upright bands,
 // and preserve an elevated cap for camera/flight cover without false floor.
 const ring=transform(bundle.ring),rx=(ring.maxX-ring.minX)*.16;
 for(const [a,b]of [[ring.minX,ring.minX+rx],[ring.maxX-rx,ring.maxX]]){
  const p={minX:a,maxX:b,minZ:ring.minZ,maxZ:ring.maxZ,bottom:ring.bottom,top:ring.top};physical.push(p);expose(p);navBoxes.push(p);
 }
 overhead.push({minX:ring.minX+rx,maxX:ring.maxX-rx,minZ:ring.minZ,maxZ:ring.maxZ,bottom:ring.top-1.1,top:ring.top});
 // Two accessible wide native ramps connect the source upper gallery to the
 // lower archive level through a real open rail segment (z=-18..-15.4).
 const rampSpecs=[];
 for(const side of [-1,1]){
  const inner=side*3.96,outer=side*11.5,z0=-18,z1=-15.4,d=Math.abs(outer-inner);
  const a=Math.min(inner,outer),b=Math.max(inner,outer),center=(a+b)/2,zc=(z0+z1)/2;
  const slope=(UPPER-FLOOR)/d;
  const ramp={minX:a,maxX:b,minZ:z0,maxZ:z1,top:UPPER,bottom:FLOOR-0.22,side,inner,outer,height(x){return FLOOR+(UPPER-FLOOR)*(1-Math.abs(x-inner)/d);}};
  rampSpecs.push(ramp);platforms.push(ramp);
  // Explicit wedge triangles rather than a rotated box with overhanging faces.
  const hA=ramp.height(a),hB=ramp.height(b),verts=[
   a,hA,z0, a,hA,z1, b,hB,z1, b,hB,z0,
   a,hA-.22,z0, a,hA-.22,z1, b,hB-.22,z1, b,hB-.22,z0];
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2]);geo.computeVertexNormals();
  const o=add(geo,side<0?slate:guide,0,0,0);o.name=side<0?'M14_West_Accessible_Ramp':'M14_East_Accessible_Ramp';
  // Real seam plate covers the source catwalk's beveled 8 cm lip and exact
  // floating-point shared edge, with conservative support at its visible top.
  const sm=side*3.765,plate=add(new T.BoxGeometry(.65,.09,z1-z0+.02),bronze,sm,UPPER+.095-.045,zc);plate.name='M14_Accessible_Seam_Plate_'+side;
  platforms.push({minX:sm-.315,maxX:sm+.315,minZ:z0,maxZ:z1,top:UPPER+.095,bottom:UPPER+.005});
  // Rails are actual segment boxes, varying with the slope, avoiding full-height
  // hidden wall collision or blocking the lower route under the ramp.
  for(const zz of [z0-.08,z1+.08])for(let i=0;i<8;i++){
   const p0=a+d*i/8,p1=a+d*(i+1)/8,m=(p0+p1)/2,y=ramp.height(m);
   const rail=add(new T.BoxGeometry((p1-p0)+.02,.13,.14),bronze,m,y+.77,zz);rail.rotation.z=side<0?Math.atan(slope):-Math.atan(slope);
   const post=solid(add(new T.BoxGeometry(.13,.83,.14),edge,m,y+.415,zz),false);
   // Segment rail collision only at its visible elevation.
   const bb=asBox(bounds(rail));physical.push(bb);expose(bb);
   navBoxes.push({minX:p0,maxX:p1,minZ:zz-.10,maxZ:zz+.10,bottom:y,top:y+.9});
  }
 }
 // Low route alternative beyond authored central stairs, roomy lower relay
 // chamber and distinct north Warden forecourt behind the preserved ring.
 // Actual physical fixtures define branching channel lanes, not decorative plaza tiles.
 for(const side of [-1,1])for(const z of [-17,-5,8,20]){
  const x=side*20.8;
  if(Math.hypot(x+20,z-10)<5||Math.hypot(x-18,z+4)<3||Math.hypot(x+14,z+14)<3||Math.hypot(x-side*18,z)<3)continue;
  solid(add(new T.BoxGeometry(1.12,2.2,2.3),edge,x,FLOOR+1.1,z));
  add(new T.BoxGeometry(.16,.12,2),teal,x,FLOOR+2.24,z);
 }
 solid(add(new T.BoxGeometry(.66,5.8,7.4),edge,-23.55,FLOOR+2.9,10));
 add(new T.BoxGeometry(.72,.16,7.4),bronze,-23.55,FLOOR+5.8,10);
 // Lower archive relay alcove, physically linked to the west ramp and both
 // choice zones, is flanked by two real cover pylons but keeps the anchor open.
 for(const [x,z]of [[-21.9,5.7],[-21.9,14.3],[-17.3,14.5],[18.8,-8.5],[20.7,-8.5]]){
  solid(add(new T.BoxGeometry(1.0,2.25,1.0),slate,x,FLOOR+1.125,z));
  add(new T.CylinderGeometry(.34,.46,.14,8),teal,x,FLOOR+2.32,z);
 }
 // The lower record/choice lanes mark exact source coordinates without
 // moving the source choice trigger or simulating a new interaction.
 for(const [x,z,col]of [[-14,-14,teal],[18,-4,bronze],[-20,10,guide]]){
  const o=add(new T.RingGeometry(2.8,2.92,36),col,x,FLOOR+.012,z);o.rotation.x=-Math.PI/2;
 }
 // Warden chamber beyond the original inverted frame; accessible from lower
 // galleries and the ramps. High architectural fins explicitly form the room.
 for(const side of [-1,1]){
  for(const z of [-30,-23])solid(add(new T.BoxGeometry(2.7,7.8,2.4),edge,side*19,FLOOR+3.9,z));
  add(new T.BoxGeometry(3,.21,13.7),bronze,side*19,FLOOR+7.9,-26.5);
 }
 for(const side of [-1,1]){
  solid(add(new T.BoxGeometry(1.1,5.8,72),edge,side*(X+.55),FLOOR+2.9,0));
  solid(add(new T.BoxGeometry(50,5.8,1.1),edge,0,FLOOR+2.9,side*(Z+.55)));
 }
 // Baked static geometry only; the already batched source GLB remains shared.
 group.updateMatrixWorld(true);const buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||!o.visible||stairMeshes.has(o)||Array.isArray(o.material)||!o.geometry||o.isSkinnedMesh)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;for(const list of buckets.values())if(list.length>1){
  const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)),g=mergeGeometries(copies,false);copies.forEach(c=>c.dispose());if(!g)continue;
  const o=new T.Mesh(g,list[0].material);o.name='M14NativeVaultBatch_'+merged++;o.receiveShadow=true;owned.add(g);
  for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);a.quaternion.copy(old.quaternion);a.scale.copy(old.scale);old.parent?.add(a);old.removeFromParent();}group.add(o);
 }
 const stairRay=new T.Raycaster(),stairDown=new T.Vector3(0,-1,0),stairFrom=new T.Vector3();
 function groundHeight(x,z,feetY=999){
  let y=FLOOR,chosen=null;for(const p of platforms)if(x>=p.minX-.00015&&x<=p.maxX+.00015&&z>=p.minZ-.00015&&z<=p.maxZ+.00015){
   const h=p.height?p.height(clamp(x,p.minX,p.maxX)):p.top;
   if(h<=feetY+.6&&h>y){y=h;chosen=p;}
  }
  // Original scaled visual stair seams may differ by a fraction of one tread
  // from the prelude's AABB floor edges. Resolve the actual authored tread
  // surface, only inside the proven support footprint and height interval.
  if(chosen?.name?.startsWith('COL_ADD_M14_')){
   stairRay.set(stairFrom.set(x,y+.10,z),stairDown);stairRay.far=.34;
   const hit=stairRay.intersectObject(stairVisual,true).find(h=>h.point.y<=feetY+.6);
   if(hit&&Math.abs(hit.point.y-y)<=.23)y=Math.max(FLOOR,hit.point.y);
  }
  return y;
 }
 // Original lower gallery shell protrusions measured from actual visual geometry
 // (not present in the upper-route-only authored proxy file). Keep the real
 // floor ray and the capsule/combat/camera collision in agreement.
 if(derivedObstructions)for(const b of M14_LOW_OBSTRUCTIONS){const p={...b,name:'M14_Derived_Lower_Visual_Collision'};physical.push(p);expose(p);navBoxes.push(p);}
 // Lower standing ray audit includes coordinates under upper floors (the
 // original 999-height sampling did not). Actual low shell tops at .67m.
 for(const [a,b,c,d] of [[-2.5,-.5,-10.5,-7.5],[.5,2.5,-10.5,-7.5],[-2.5,-.5,5.5,9.5],[.5,2.5,5.5,9.5]]){
  const p={minX:a,maxX:b,minZ:c,maxZ:d,bottom:FLOOR,top:.72,name:'M14_Actual_Lower_Underdeck_Collision'};physical.push(p);expose(p);navBoxes.push(p);
 }
 // Lower planar AI cannot route through the actual stair/ramp midsections.
 // Player traversal still uses the exact height-aware support surfaces.
 for(const [a,b,c,d] of [[-10.5,-7.5,-17.5,-16.5],[7.5,10.5,-17.5,-16.5],[5.5,7.5,22.5,26.5]])navBoxes.push({minX:a,maxX:b,minZ:c,maxZ:d,bottom:FLOOR,top:2.1,name:'M14_Lower_Route_Height_Exclusion'});
 const nav=new GridNav({boxes:navBoxes,circles,bounds:40,cell:1});
 function resolveXZ(p,r=.45,feetY=p.y){
  p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,-Z+r,Z-r);
  for(let pass=0;pass<12;pass++){const beforeX=p.x,beforeZ=p.z;
   for(const c of circles){if(feetY>=c.topY-.4||feetY+1.7<c.bottom)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),rr=c.r+r;if(d<rr){p.x=c.x+(d?dx/d:1)*rr;p.z=c.z+(d?dz/d:0)*rr;}}
   for(const b of physical){if(feetY>=b.top-.4||feetY+1.7<(b.bottom??0))continue;
    const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
   }
   // Real support slabs are solid when a body tries to enter their sides
   // from below; do not obstruct ordinary <=.6m step transitions.
   for(const b of platforms){
    const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d>=r)continue;
    const top=b.height?b.height(nx):b.top,bottom=b.height?top-.22:b.bottom;
    if(top<=feetY+.6||feetY+1.7<bottom)continue;
    if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const a=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=a.indexOf(Math.min(...a));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
   }
   p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,-Z+r,Z-r);
   if(Math.abs(p.x-beforeX)+Math.abs(p.z-beforeZ)<1e-7)break;
  }p.x=clamp(p.x,-X+r,X-r);p.z=clamp(p.z,-Z+r,Z-r);
 }
 // Native AI remains planar: spawn lower-gallery combatants, not on an
 // inaccessible decorative ceiling or unverified upper step.
 const spots=[];for(let z=-33;z<=33;z+=3)for(let x=-21;x<=21;x+=3)if(nav.clearance(x,z)>=1.8&&groundHeight(x,z)<FLOOR+.08)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){
  const slots=spots.filter(p=>Math.hypot(...p)>=minR&&Math.hypot(...p)<=maxR&&nav.clearance(...p)>=1.8&&avoid.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=10));
  const out=[];const score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;
  while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}
  if(out.length!==count)throw Error('M14 native spawn capacity');return out;
 }
 let relay=null;
 function removeRelay(){if(!relay)return;const previous=relay;relay=null;const i=circles.findIndex(c=>c.relay);if(i>=0)circles.splice(i,1);nav.invalidate();try{previous.group.removeFromParent();}catch{}const rs=new Set([...resources(previous.group)].filter(r=>!borrowed.has(r)&&r!==edge&&r!==teal));for(const r of rs)owned.delete(r);disposeSet(rs);}
 function createRelay(x,z,label){
  if(relay)removeRelay();if(x!==-20||z!==10||label!=='Archive Relay'||nav.clearance(x,z)<2.3)throw Error('M14 native archive relay anchor unsafe');
  const y=groundHeight(x,z),g=new T.Group();g.name='M14_Archive_Relay';g.position.set(x,y,z);group.add(g);
  add(new T.CylinderGeometry(1.6,2.1,.62,12),edge,0,.31,0,g);add(new T.CylinderGeometry(.48,.7,2.3,8),edge,0,1.7,0,g);
  const core=add(new T.OctahedronGeometry(.56),teal,0,3.2,0,g),ring1=add(new T.TorusGeometry(1.15,.08,8,28),teal,0,3.2,0,g),ring2=add(new T.TorusGeometry(1.44,.07,8,28),teal,0,3.2,0,g);
  circles.push({x,z,r:2.1,bottom:y,topY:y+4,relay:true});relay={x,z,label,group:g,core,ring1,ring2};nav.invalidate();return relay;
 }
 function setGravPads(list=[]){const retired=gravPads.splice(0);for(const p of retired){try{p.group.removeFromParent();}catch{}const rs=resources(p.group);for(const r of rs)owned.delete(r);disposeSet(rs);}
  for(const [x,z,dirX,dirZ,power]of list){if(nav.clearance(x,z)<1)throw Error('M14 native pad collision');const y=groundHeight(x,z),g=new T.Group();g.position.set(x,y,z);group.add(g);
   const m=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(m);const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;gravPads.push({x,z,y,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});}
 }
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}if(relay){relay.ring1.rotation.x+=dt*1.8;relay.ring2.rotation.y+=dt*1.3;}}
 let closed=false;function dispose(){if(closed)return;closed=true;removeRelay();try{group.removeFromParent();}catch{}disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));try{group.clear();}catch{}}
 const critical=[[0,11,1.4],[-20,10,2.3],[-14,-14,1.3],[18,-4,1.3],[-18,0,1],[18,0,1],[0,-26,1]];
 for(let x=-12;x<=12;x++)critical.push([x,-26,1.65]);
 for(const [x,z,r]of critical)if(nav.clearance(x,z)<r){dispose();throw Error('M14 native source anchor unsafe '+x+','+z+' '+nav.clearance(x,z));}
 scene.add(group);
 return {chapterId:'M14.choirVaultGallery',group,pal,skyInfo:pal,boxes,overhead,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},createRelay,removeRelay,get relay(){return relay;},stats:{spots:spots.length,boxes:boxes.length,navBoxes:navBoxes.length,physical:physical.length,floors:platforms.length,treads:bundle.floors.filter(o=>/^COL_ADD_M14_Stair_\d+$/.test(o.name)).length,ramps:rampSpecs.length,derivedLowerBoxes:derivedObstructions?M14_LOW_OBSTRUCTIONS.length:0,removedAlcoveTriangles,merged}};
}
export function restoredM14Choice(world,mission,phase,choice,outcome,savedChoices){
 if(world?.chapterId!=='M14.choirVaultGallery'||mission!==13||phase!==1||choice?.id!=='ch14_choir'||outcome?.id!==choice.id)return false;
 const a=outcome.flag===choice.flagA&&outcome.title===choice.titleA&&outcome.reward===choice.rewardA;
 const b=outcome.flag===choice.flagB&&outcome.title===choice.titleB&&outcome.reward===choice.rewardB;
 return (a||b)&&savedChoices?.[choice.id]===outcome.flag;
}
