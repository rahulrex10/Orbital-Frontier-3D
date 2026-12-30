// M03 C02 native canyon convoy depot, preserving source defence/choice authority.
// The flight stage retains its native crossing owner. No campaign state writes.
import * as T from 'three';
import {GridNav} from './nav.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'm02_sunstone_modular_kit.glb':'ae56a8e02547b658b80f5482a1ccc6ad33b757cf09e114c9ab2e1407cc2e5274',
 'm03_convoy_scene.glb':'26cfd0c50169a44d2ddf1f36a5770d9df44cb188dac13522a9dc41816ebb7e19'
};
const required=['P_CanyonCliff_A','P_CanyonCliff_B','P_CanyonArch','P_TerraceBridge','P_RetainingWall','P_StoneParapet','P_RailSegment','P_TerraceLantern','P_RubbleScatter'];
const FLOOR=.17,LIMIT=35;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const x of Object.values(m))if(x?.isTexture)set.add(x);}});return set;};
const disposeResources=set=>{for(const x of set)try{x.dispose?.();}catch{}};
export function prepareM03ChapterAssets(kit,convoy){
 const nodes={};for(const id of required){const o=kit.getObjectByName(id);if(!o)throw Error('Missing canyon depot asset '+id);nodes[id]=o;}
 for(const id of ['Terminal_Interactable','Manifest_Interactable']){const o=convoy.getObjectByName(id);if(!o)throw Error('Missing authored convoy terminal '+id);nodes[id]=o;}
 // Actual M03 authored backdrop, shifted fully north of its collision boundary.
 const batches=convoy.children.filter(o=>o.name.startsWith('BATCH'));
 if(batches.length<60)throw Error('Missing authored convoy scene batches');
 return {nodes,batches,dispose:()=>disposeResources(new Set([...resources(kit),...resources(convoy)]))};
}
export async function loadM03ChapterAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];try{
 for(const [name,sha] of Object.entries(PIN)){
  if(signal.aborted||!subtle)throw Error('M03 SHA or cancellation');
  const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
  const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
  if(h!==sha||signal.aborted)throw Error('M03 asset SHA/abort '+name);
  const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(g.scene);if(signal.aborted)throw Error('M03 cancelled');
 }
 return prepareM03ChapterAssets(...roots);
 }catch(e){disposeResources(new Set(roots.flatMap(o=>[...resources(o)])));throw e;}
}
const aabb=o=>{const b=new T.Box3().setFromObject(o,true);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};};
export function createM03RoadWorld(scene,bundle,pal){
 if([...required,'Terminal_Interactable','Manifest_Interactable'].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function')||!Array.isArray(bundle?.batches)||bundle.batches.length<60||bundle.batches.some(o=>typeof o?.clone!=='function'))throw Error('M03 incomplete prepared geography');
 const group=new T.Group();group.name='M03_Canyon_Depot_Native';
 const boxes=[],circles=[],platforms=[],breakables=[],barrels=[],boostPads=[],gravPads=[],beacons=[],animRings=[];
 const borrowed=new Set([...Object.values(bundle.nodes),...bundle.batches].flatMap(o=>[...resources(o)])),owned=new Set();
 const mk=(color)=>{const m=new T.MeshStandardMaterial({color,roughness:.9});owned.add(m);return m;};
 const rock=mk(0xb08055),road=mk(0x51463c),shoulder=mk(0x997a57),mark=mk(0xd8b677),metal=mk(0x35484e),relayGlow=new T.MeshBasicMaterial({color:0x35e0ff});owned.add(relayGlow);
 const add=(geo,m,x,y,z,parent=group)=>{owned.add(geo);owned.add(m);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;};
 // Road network follows diagonal convoy trench, with an east spur around a
 // service island and west stranded-shuttle pull-off. Unlike M12's canal,
 // its open roadway bends and converges at the actual relay (8,20).
 add(new T.BoxGeometry(84,1.1,84),rock,0,FLOOR-.55,0);
 let roadSeq=0;
 function roadLink(a,b,w){const lift=roadSeq++*.0018;const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const shell=add(new T.BoxGeometry(w+2,.002,d+1),shoulder,x,FLOOR+.004+lift,z);shell.rotation.y=Math.atan2(dx,dz);
  const strip=add(new T.BoxGeometry(w,.002,d+.8),road,x,FLOOR+.026+lift,z);strip.rotation.y=shell.rotation.y;
  for(let s=2;s<d;s+=4){const t=s/d, dash=add(new T.BoxGeometry(.16,.002,1.5),mark,a[0]+dx*t,FLOOR+.047+lift,a[1]+dz*t);dash.rotation.y=shell.rotation.y;}
 }
 const main=[[-17,-35],[-14,-17],[3,-5],[8,20],[19,35]];
 for(let i=1;i<main.length;i++)roadLink(main[i-1],main[i],10);
 roadLink([-14,-17],[-16,-4],8);roadLink([-16,-4],[3,-5],7);
 roadLink([3,-5],[16,-4],7);roadLink([16,-4],[24,10],8);roadLink([24,10],[8,20],8);
 // Broad relay apron with amber boundary, accessible from road and spur.
 add(new T.BoxGeometry(10,.002,11),shoulder,8,FLOOR+.068,20);add(new T.BoxGeometry(8,.002,9),road,8,FLOOR+.072,20);
 function place(id,x,z,y=FLOOR,scale=1,yaw=0,solid=true){
  const o=bundle.nodes[id].clone(true);o.name='Depot_'+id+'_'+group.children.length;o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(o,true),c=b.getCenter(new T.Vector3());o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);if(solid)boxes.push(aabb(o));return o;
 }
 // Staggered cliff masses create two bends, with wide openings at the branch
 // beacons and north road. Boxes derive from exact loaded geometry.
 const outcrops=[[-27,-23,1.45,0],[7,-29,1.15,.25],[26,-20,1.55,-.2],[-28,16,1.5,.3],[-8,25,1.05,-.4],[27,26,1.25,.15]];
 for(const [x,z,scale,yaw] of outcrops)place('P_CanyonCliff_A',x,z,FLOOR,scale,yaw,true);
 for(const [x,z,yaw] of [[-25,-6,0],[-10,4,Math.PI/2],[13,-18,0],[20,12,Math.PI/2],[-1,25,0],[-4,-9,Math.PI/2]])place('P_RetainingWall',x,z,FLOOR,1.7,yaw,true);
 for(const [x,z,yaw] of [[-21,-13,Math.PI/2],[-23,1,0],[23,-6,Math.PI/2],[11,29,0],[-4,13,Math.PI/2]])place('P_StoneParapet',x,z,FLOOR,1.05,yaw,true);
 for(const [x,z] of [[-21,-5],[-12,-4],[12,-4],[21,-4],[3,22],[13,23],[-20,-30]])place('P_TerraceLantern',x,z,FLOOR,1,0,true);
 // Authored convoy checkpoint props are used as fixed service objects beside
 // the real relay, not invented interactions. No source choice trigger moves.
 place('Terminal_Interactable',13,20,FLOOR,1,0,true);
 place('Manifest_Interactable',13,20,1.60,1,0,false);
 // Peripheral authored cliffs frame the full valley and its distant native
 // original M03 geometry. Distant scene is outside reachable world and not a
 // pretend physical route; the depot ground below has its own real collision.
 for(const side of [-1,1])for(const z of [-32,-12,8,28])place('P_CanyonCliff_B',side*43,z,FLOOR,1.8,side*.35,false);
 for(const source of bundle.batches){const o=source.clone(true);o.position.z-=88;group.add(o);}
 // Physical fence walls outside playable road perimeter.
 for(const side of [-1,1]){boxes.push(aabb(add(new T.BoxGeometry(2,3.8,76),rock,side*37,FLOOR+1.9,0)));boxes.push(aabb(add(new T.BoxGeometry(76,3.8,2),rock,0,FLOOR+1.9,side*37)));}
 group.updateMatrixWorld(true);
 // Bake static clones by material/attribute compatibility, preserve semantic anchors.
 const buckets=new Map();
 group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;const k=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);});
 let merged=0;
 for(const list of buckets.values())if(list.length>1){
  const copies=list.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));const g=mergeGeometries(copies,false);copies.forEach(x=>x.dispose());if(!g)continue;
  const o=new T.Mesh(g,list[0].material);o.name='M03DepotBatch_'+merged++;o.receiveShadow=true;owned.add(g);
  for(const old of list){const a=new T.Object3D();a.name=old.name;a.position.copy(old.position);old.parent?.add(a);old.removeFromParent();}
  group.add(o);
 }
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 const groundHeight=()=>FLOOR;
 function resolveXZ(p,r=.45,feetY=p.y){
  p.x=clamp(p.x,-LIMIT+r,LIMIT-r);p.z=clamp(p.z,-LIMIT+r,LIMIT-r);
  for(let pass=0;pass<3;pass++){
   for(const c of circles){if(feetY>=c.topY-.4)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),rr=c.r+r;if(d<rr){p.x=c.x+(d?dx/d:1)*rr;p.z=c.z+(d?dz/d:0)*rr;}}
   for(const b of boxes){if(feetY>=b.top-.4)continue;
    const nx=clamp(p.x,b.minX,b.maxX),nz=clamp(p.z,b.minZ,b.maxZ),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d>=r)continue;if(d>1e-7){p.x=nx+dx*r/d;p.z=nz+dz*r/d;}else{const sides=[p.x-b.minX,b.maxX-p.x,p.z-b.minZ,b.maxZ-p.z],i=sides.indexOf(Math.min(...sides));if(i===0)p.x=b.minX-r;else if(i===1)p.x=b.maxX+r;else if(i===2)p.z=b.minZ-r;else p.z=b.maxZ+r;}
   }
  }
  p.x=clamp(p.x,-LIMIT+r,LIMIT-r);p.z=clamp(p.z,-LIMIT+r,LIMIT-r);
 }
 const spots=[];for(let z=-32;z<=32;z+=4)for(let x=-32;x<=32;x+=4)if(nav.clearance(x,z)>=1.8)spots.push([x,z]);
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){
  const slots=spots.filter(([x,z])=>Math.hypot(x,z)>=minR&&Math.hypot(x,z)<=maxR&&nav.clearance(x,z)>=1.8&&avoid.every(a=>Math.hypot(x-a[0],z-a[1])>=10));
  const out=[];const score=p=>out.length?Math.min(...out.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]))):Math.abs(p[0])+Math.abs(p[1])*.25;
  while(slots.length&&out.length<count){slots.sort((a,b)=>score(b)-score(a));const p=slots.shift();if(out.every(a=>Math.hypot(a[0]-p[0],a[1]-p[1])>=5))out.push([...p]);}
  if(out.length!==count)throw Error('M03 spawn capacity');return out;
 }
 let relay=null;
 function removeRelay(){if(!relay)return;relay.group.removeFromParent();for(const r of resources(relay.group))if(r!==metal&&r!==relayGlow){owned.delete(r);r.dispose?.();}circles.splice(circles.findIndex(c=>c.relay),1);relay=null;nav.invalidate();}
 function createRelay(x,z,label){
  if(relay)removeRelay();if(nav.clearance(x,z)<2.3)throw Error('M03 relay unsafe source coordinate');
  const g=new T.Group();g.name='M03_Atlas_Relay';g.position.set(x,FLOOR,z);group.add(g);
  add(new T.CylinderGeometry(1.6,2.1,.7,12),metal,0,.35,0,g);
  add(new T.CylinderGeometry(.4,.65,2.6,8),metal,0,1.9,0,g);
  const core=add(new T.OctahedronGeometry(.55),relayGlow,0,3.5,0,g);
  const ring1=add(new T.TorusGeometry(1.15,.09,8,28),relayGlow,0,3.5,0,g),ring2=add(new T.TorusGeometry(1.45,.07,8,28),relayGlow,0,3.5,0,g);
  circles.push({x,z,r:2.1,topY:FLOOR+4.4,relay:true});relay={x,z,label,group:g,core,ring1,ring2};nav.invalidate();return relay;
 }
 function setGravPads(list=[]){
  for(const p of gravPads){p.group.removeFromParent();for(const r of resources(p.group)){owned.delete(r);r.dispose?.();}}gravPads.length=0;
  for(const [x,z,dirX,dirZ,power] of list){if(nav.clearance(x,z)<1)throw Error('M03 pad collision');const g=new T.Group();g.position.set(x,FLOOR,z);group.add(g);
   const m=new T.MeshBasicMaterial({color:0x35e0ff});const ring=add(new T.TorusGeometry(1.5,.08,6,24),m,0,.1,0,g);ring.rotation.x=Math.PI/2;
   gravPads.push({x,z,y:FLOOR,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});
  }
 }
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}if(relay){relay.ring1.rotation.x+=dt*1.8;relay.ring2.rotation.y+=dt*1.3;}}
 let disposed=false;
 function dispose(){if(disposed)return;disposed=true;group.removeFromParent();disposeResources(new Set([...owned,...resources(group)].filter(x=>!borrowed.has(x))));group.clear();}
 // Source exact spawn, relay, choice and grav pad positions must be safe
 // before entering the mission. Missing content => stock fallback, not phantom.
 for(const [x,z,r] of [[0,11,1.2],[8,20,2.3],[-16,-4,1.2],[16,-4,1.2],[-18,4,1],[18,4,1],[0,-24,1]])if(nav.clearance(x,z)<r){dispose();throw Error('M03 native anchor unsafe '+x+','+z);}
 scene.add(group);
 return{chapterId:'M03.canyonDepot',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},createRelay,removeRelay,get relay(){return relay;},stats:{spots:spots.length,boxes:boxes.length,backdropBatches:bundle.batches.length}};
}
// Native QA chapter retry retains the already-paid exact source choice.
// It does not grant/recompute a reward, or trust a string-only stale flag.
export function restoredM03Choice(world,mission,phase,choice,outcome,savedChoices){
 if(world?.chapterId!=='M03.canyonDepot'||mission!==2||phase!==1||choice?.id!=='ch03_shuttle'||outcome?.id!==choice.id)return false;
 const exactA=outcome.flag===choice.flagA&&outcome.title===choice.titleA&&outcome.reward===choice.rewardA;
 const exactB=outcome.flag===choice.flagB&&outcome.title===choice.titleB&&outcome.reward===choice.rewardB;
 return (exactA||exactB)&&savedChoices?.[choice.id]===outcome.flag;
}
