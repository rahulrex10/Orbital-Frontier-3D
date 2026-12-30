// Native chapter geography. This world is not a prelude or overlay: it supplies
// the source controller's actual scene, collision, AI navigation and spawn points.
import * as T from 'three';
import {m12SurveyEnabled} from './m12TerraceSurvey.js';
import {GridNav} from './nav.js';
import {productionCampaignEnabled} from './prototypeRegistry.js';
import {boundedOptionalLoad} from './optionalAssetLoad.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const PIN={
 'm02_sunstone_modular_kit.glb':'ae56a8e02547b658b80f5482a1ccc6ad33b757cf09e114c9ab2e1407cc2e5274',
 'm12_dam_dry_named_scene.glb':'35d2b606c49c737e5bf72ca55009f0b325e100f4db11772473e08ebc6c2ec811'
};
const REQUIRED=['P_CanyonCliff_A','P_CanyonCliff_B','P_TerraceBlock','P_CanalEdge','P_TerraceBridge','P_MarketCanopy','P_TerraceDoor','P_RetainingWall','P_TerraceLantern','P_StoneParapet'];
const LANDMARK=['DamPier0','DamPier1','DamPier2','DamPier3','DamPier4','DamPier5','DamPier6','Sluice1','Sluice3','Sluice5','SluicePanel1','SluicePanel3','SluicePanel5','RingSector0','RingSector2','RingSector3','RingSector4','RingSector5','RingSector6','RingSector7'];
const FLOOR=.17, X=24,ZMIN=-35,ZMAX=35;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const resources=root=>{const set=new Set();root?.traverse(o=>{if(o.geometry)set.add(o.geometry);for(const m of [o.material].flat())if(m){set.add(m);for(const t of Object.values(m))if(t?.isTexture)set.add(t);}});return set;};
function disposeSet(set){for(const r of set)try{r.dispose?.();}catch{}}
export function chapterWorldReview(search,mi,earlyCampaign=false){
 const q=new URLSearchParams(search);
 // Ordinary campaign entry can load all chapter maps without turning on
 // the production story preset, optional encounters, or any QA save flags.
 if(earlyCampaign&&Number.isInteger(mi)&&mi>=0&&mi<18&&!q.has('campaignProfile')&&
    (mi<6||(!q.has('shatteredOrbitPreview')&&!q.has('qaMissionSelect')))&&
    (!q.has('chapterWorlds')||q.get('chapterWorlds')==='1'))return true;
 if(mi===11&&m12SurveyEnabled(search))return true;if(mi===13&&(q.get('m14WorkerRescue')==='1'||q.get('m14RelayPulse')==='1')&&q.get('chapterWorlds')!=='0')return true;return [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].includes(mi)&&(productionCampaignEnabled(search)?(q.get('chapterWorlds')===null||q.get('chapterWorlds')==='1'):q.get('qaMissionSelect')==='1'&&(q.get('chapterWorlds')==='1'||(q.get('chapterWorlds')===null&&q.get('shatteredOrbitPreview')==='1')));}
// Chapter geography is the visible purpose of the QA review. Its independently bounded
// loads must not inherit the unrelated optional-character/model boot budget.
// Start all together so any can succeed independently, even if its sibling
// stalls. The loader owns late GLTF roots; this boundary owns returned bundles.
const CHAPTER_IDS=Object.freeze({0:'M01.nocturneArchiveEscape',1:'M02.sunstoneTerraceApproach',2:'M03.canyonDepot',3:'M04.prismGateCauseway',4:'M05.meridianMarket',5:'M06.damagedGantry',6:'M07.copperChannels',7:'M08.nocturneObservatoryDock',8:'M09.lunarCrater',9:'M10.meridianRescueDepot',10:'M11.anchoredFractureField',11:'M12.rebuiltTerrace',12:'M13.orbitalSurveyStation',13:'M14.choirVaultGallery',14:'M15.restoredCommunity',15:'M16.mirrorLabyrinth',16:'M17.valeEmergencySector',17:'M18.wayfinderTerrace'});
export async function preloadChapterGeography(search,specs,{timeoutMs=8000,bounded=boundedOptionalLoad,earlyCampaign=false}={}){
 return Object.fromEntries(await Promise.all(Object.entries(specs).map(async ([id,load])=>{
  if(!chapterWorldReview(search,+id,earlyCampaign))return [id,{asset:null,reason:'not requested'}];
  let candidate=null,released=false,reason='native geography unavailable';
  const release=()=>{if(candidate&&!released){released=true;try{candidate.dispose?.();}catch{}}};
  const asset=await bounded(async signal=>{
   candidate=await load(signal);
   if(signal.aborted){release();throw Error('native geography cancelled');}
   return candidate;
  },{timeoutMs:earlyCampaign?timeoutMs*2:timeoutMs,onFailure:err=>{reason=String(err?.message??err).slice(0,160);}});
  if(!asset)release();
  return [id,{asset:asset??null,reason:asset?null:reason}];
 })));
}
export function chapterGeographyReport(search,mi,world,preload,displayed=true,constructionFailure=null,earlyCampaign=false){
 const expected=CHAPTER_IDS[mi];if(!expected)return null;
 if(!chapterWorldReview(search,mi,earlyCampaign))return {status:'disabled',expected,active:null,displayed:false,reason:'native geography profile/review not requested'};
 if(world?.chapterId===expected)return {status:'active',expected,active:expected,displayed:!!displayed,reason:null};
 return {status:'fallback',expected,active:null,displayed:!!displayed,reason:constructionFailure||preload?.reason||'native geography not mounted'};
}
export function prepareChapterWorld(kit,dam){
 const nodes={};
 for(const n of REQUIRED){const o=kit.getObjectByName(n);if(!o)throw Error('Missing Sunstone kit node '+n);nodes[n]=o;}
 for(const n of LANDMARK){const o=dam.getObjectByName(n);if(!o)throw Error('Missing dam landmark '+n);nodes[n]=o;}
 return {nodes,dispose:()=>disposeSet(new Set([...resources(kit),...resources(dam)]))};
}
export async function loadChapterWorldAssets({loader,fetchAsset,signal,subtle=globalThis.crypto?.subtle}){
 const roots=[];
 try{
  if(!subtle)throw Error('chapter SHA unavailable');
  for(const [name,expected] of Object.entries(PIN)){
   if(signal.aborted)throw Error('chapter cancelled');
   const raw=await fetchAsset(name,signal),b=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==expected||signal.aborted)throw Error('chapter asset SHA/abort '+name);
   const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');roots.push(gltf.scene);
   if(signal.aborted)throw Error('chapter cancelled');
  }
  return prepareChapterWorld(...roots);
 }catch(e){disposeSet(new Set(roots.flatMap(r=>[...resources(r)])));throw e;}
}
function boxFor(mesh){const b=new T.Box3().setFromObject(mesh,true);return{minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:b.max.y};}
export function createM12TerraceWorld(scene,bundle,pal){
 if([...REQUIRED,...LANDMARK].some(id=>typeof bundle?.nodes?.[id]?.clone!=='function'))throw Error('M12 incomplete prepared geography');
 const group=new T.Group();group.name='M12_Rebuilt_Terrace_Native';
 const boxes=[],circles=[],platforms=[],gravPads=[],breakables=[],barrels=[],boostPads=[],beacons=[],animRings=[];
 const borrowed=new Set(Object.values(bundle.nodes).flatMap(n=>[...resources(n)]));
 const mat=(color,roughness=.92)=>new T.MeshStandardMaterial({color,roughness});
 const stone=mat(0xb99a75),sand=mat(0x9f7656),dry=mat(0x77553a),seams=mat(0x584332);
 const owned=new Set([stone,sand,dry,seams]);
 const add=(geo,m,x,y,z)=>{owned.add(geo);owned.add(m);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=false;group.add(o);return o;};
 // Rectangular valley floor (no circular platform, plaza tile grid or city).
 add(new T.BoxGeometry(72,1.1,88),sand,0,FLOOR-.55,0);
 // Long dry channel and paired rebuilt paths form the actual level topology.
 add(new T.BoxGeometry(7,.02,70),dry,0,FLOOR+.01,0);
 for(const side of [-1,1]){
  add(new T.BoxGeometry(12,.02,70),stone,side*12,FLOOR+.01,0);
  for(const z of [-24,-8,8,24])add(new T.BoxGeometry(12,.025,.14),seams,side*12,FLOOR+.015,z);
 }
 // All walked floor surfaces use exactly one 0.17m native floor plane.
 function place(id,x,z,y=FLOOR,scale=1,yaw=0,solid=true){
  const o=bundle.nodes[id].clone(true);o.name='Terrace_'+id+'_'+group.children.length;
  // The kit is a shelf display: remove source shelf positions, preserve its local authored meshes.
  o.position.set(0,0,0);o.scale.multiplyScalar(scale);o.rotation.y+=yaw;o.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(o,true),c=b.getCenter(new T.Vector3());
  o.position.set(x-c.x,y-b.min.y,z-c.z);group.add(o);o.updateMatrixWorld(true);
  o.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=true;}});
  if(solid)boxes.push(boxFor(o));return o;
 }
 // Retaining banks partition the middle channel into side routes; four real crossing gaps.
 for(const side of [-1,1]){
  for(const z of [-19,-8,8,19,29])place('P_CanalEdge',side*4.0,z,FLOOR,1,0,true);
  // Stone blocks, door fronts and market shelter create asymmetrical movement/cover.
  for(const z of [-28,-16,0,16,29])place('P_TerraceBlock',side*19,z,FLOOR,1.05,Math.PI/2,true);
  for(const z of [-23,5,24])place('P_TerraceDoor',side*19,z,FLOOR,1,side*Math.PI/2,true);
  for(const z of [-10,14])place('P_MarketCanopy',side*15,z,FLOOR,1.1,0,true);
  for(const z of [-24,-12,0,12,24])place(z%24===0?'P_CanyonCliff_B':'P_CanyonCliff_A',side*30,z,FLOOR,2.2,side*Math.PI/2,false);
  for(const z of [-34,-11,11,34])place('P_TerraceLantern',side*8,z,FLOOR,1,0,true);
 }
 // Landmark source sluices and piers from the real M12 asset, repositioned beyond
 // the combat's north boundary; geometry is framing only, not C02 operation.
 for(const id of LANDMARK){const o=bundle.nodes[id].clone(true);o.position.z-=35;group.add(o);o.updateMatrixWorld(true);}
 // A ruined water wheel silhouette above three dry sluices identifies this
 // chapter from the spawn frame. Layer distant cliff masses outside collision.
 for(const side of [-1,1]){
  place('P_CanyonCliff_B',side*23,-49,FLOOR,2.6,side*.65,false);
  place('P_CanyonCliff_A',side*13,-56,FLOOR,2.1,side*.45,false);
 }

 // Dry-bed crossing slabs / parapets are traversable at floor height and read as
 // small agricultural crossings instead of the plaza's generic three portals.
 for(const z of [-13,0,13]){add(new T.BoxGeometry(9,.03,3),stone,0,FLOOR+.015,z);}
 // Visible perimeter retaining walls are collision matched. Inner walk area
 // is bounded; a north-facing boss fallback can safely occupy (0,-26).
 for(const side of [-1,1]){
  const wall=add(new T.BoxGeometry(2,3.2,74),stone,side*26,FLOOR+1.6,0);boxes.push(boxFor(wall));
 }
 for(const z of [ZMIN-2,ZMAX+2]){const wall=add(new T.BoxGeometry(54,3.2,2),stone,0,FLOOR+1.6,z);boxes.push(boxFor(wall));}
 // Merge only static groups with identical material and attribute layouts.
 // Geometry/collision bounds were computed before batching; semantic source
 // nodes remain named, and decoded session kit geometry is never modified.
 group.updateMatrixWorld(true);
 const buckets=new Map();
 group.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||!o.geometry)return;
  const key=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',');
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);
 });
 let mergedPrimitives=0;
 for(const list of buckets.values()){
  if(list.length<2)continue;
  const clones=list.map(o=>{const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return geo.applyMatrix4(o.matrixWorld);});
  const joined=mergeGeometries(clones,false);clones.forEach(g=>g.dispose());if(!joined)continue;
  const mesh=new T.Mesh(joined,list[0].material);mesh.name='NativeTerraceBatch_'+mergedPrimitives++;mesh.receiveShadow=true;owned.add(joined);
  for(const old of list){ // keep landmark node names/metadata as empty anchors, not duplicate meshes
   const anchor=new T.Object3D();anchor.name=old.name;anchor.position.copy(old.position);anchor.quaternion.copy(old.quaternion);anchor.scale.copy(old.scale);
   old.parent?.add(anchor);old.removeFromParent();
  }
  group.add(mesh);
 }
 const nav=new GridNav({boxes,circles,bounds:40,cell:1});
 function groundHeight(){return FLOOR;}
 function resolveXZ(pos,r=.45,feetY=pos.y){
  pos.x=clamp(pos.x,-X+r,X-r);pos.z=clamp(pos.z,ZMIN+r,ZMAX-r);
  for(let pass=0;pass<3;pass++)for(const b of boxes){
   if(feetY>=b.top-.4)continue;
   const nx=clamp(pos.x,b.minX,b.maxX),nz=clamp(pos.z,b.minZ,b.maxZ),dx=pos.x-nx,dz=pos.z-nz,d2=dx*dx+dz*dz;
   if(d2>=r*r)continue;
   if(d2>1e-8){const d=Math.sqrt(d2);pos.x=nx+dx*r/d;pos.z=nz+dz*r/d;}
   else{const sides=[pos.x-b.minX,b.maxX-pos.x,pos.z-b.minZ,b.maxZ-pos.z],i=sides.indexOf(Math.min(...sides));if(i===0)pos.x=b.minX-r;else if(i===1)pos.x=b.maxX+r;else if(i===2)pos.z=b.minZ-r;else pos.z=b.maxZ+r;}
  }
  pos.x=clamp(pos.x,-X+r,X-r);pos.z=clamp(pos.z,ZMIN+r,ZMAX-r);
 }
 const spots=[];for(const z of [-32,-26,-21,-15,-7,0,7,15,21,26,32])for(const x of [-12,-8,0,8,12]){
  if(nav.clearance(x,z)>=1.7&&Math.abs(x)<X&&z>ZMIN&&z<ZMAX)spots.push([x,z]);
 }
 // Deterministic native waves: full count, safe cells, diversified sides.
 function spawnPoints(count,minR=18,maxR=46,avoid=[]){
  const ordered=spots.filter(([x,z])=>Math.hypot(x,z)>=minR&&Math.hypot(x,z)<=maxR&&avoid.every(p=>Math.hypot(x-p[0],z-p[1])>=10));
  const result=[];
  const candidates=ordered.slice();
  // Farthest-separated route cells prevent six enemies stacking at north exit.
  while(result.length<count&&candidates.length){
   candidates.sort((a,b)=>score(b)-score(a));
   const p=candidates.shift();if(result.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=5))result.push([...p]);
  }
  function score(p){return result.length?Math.min(...result.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))):Math.abs(p[0])+Math.abs(p[1])*.2;}

  if(result.length!==count)throw Error('M12 spawn capacity failed');
  return result;
 }
 function setGravPads(list=[]){
  for(const p of gravPads){p.group.removeFromParent();for(const r of resources(p.group)){owned.delete(r);r.dispose?.();}}gravPads.length=0;
  for(const [x,z,dirX,dirZ,power] of list){
   // Source pad offsets +/-22 are near terrace blocks. Use proved clear lanes,
   // preserve vectors and powers, with the centre pad exactly at source location.
   const px=Math.abs(x)>16?Math.sign(x)*12:x,py=groundHeight();
   const g=new T.Group();g.position.set(px,py,z);group.add(g);
   const m=new T.MeshBasicMaterial({color:0x35e0ff}),geo=new T.TorusGeometry(1.5,.08,6,24);owned.add(m);owned.add(geo);
   const ring=new T.Mesh(geo,m);ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);
   gravPads.push({x:px,z,y:py,dirX,dirZ,power,radius:2.35,cd:0,group:g,ring});
  }
 }
 function update(dt){for(const p of gravPads){p.cd=Math.max(0,p.cd-dt);p.ring.material.color.setHex(p.cd?0x206878:0x35e0ff);}}
 let closed=false;
 function dispose(){if(closed)return;closed=true;group.removeFromParent();disposeSet(new Set([...owned,...resources(group)].filter(r=>!borrowed.has(r))));group.clear();}
 // Build and check before publication, so a malformed input cannot replace stock world.
 if(nav.clearance(0,11)<1.5||nav.clearance(0,-26)<1.5||spots.length<12){dispose();throw Error('M12 spawn/boss geometry clearance failed');}
 scene.add(group);
 return{chapterId:'M12.rebuiltTerrace',group,pal,skyInfo:pal,boxes,circles,platforms,breakables,barrels,boostPads,gravPads,beacons,animRings,nav,spawnPoints,groundHeight,resolveXZ,setGravPads,update,dispose,setReflections(){},setBeacon(){},removeRelay(){},get relay(){return null;},stats:{spots:spots.length,boxes:boxes.length,authoredPlacements:group.children.filter(o=>o.name.startsWith('Terrace_')).length}};
}
