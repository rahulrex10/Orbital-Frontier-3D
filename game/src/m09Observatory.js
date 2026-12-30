/* M09 Beyond the Known Sky: controlled optional ground exploration after EXISTING source wave/transit.
   No ship touchdown, flight transition, save mutation or mission reward. Independent addon. */
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {compileCollision,groundHeight,verifyCollisionScene,createM02World} from './m02Canyon.js';
import {M09_ASSET_SHA256} from './m09AssetHashes.js';
import {SOURCE, M09_ROUTE, createM09, dispatch, save as saveStory, load as loadStory} from './story_state.mjs';
export const M09_FLAG='m09Observatory';
export const M09_SOURCE_EVIDENCE=Object.freeze(SOURCE.M09.phases.slice(0,2));
const M09_EXIT_ID=SOURCE.M09.phases[2];
const finite=Number.isFinite, xyz=v=>Array.isArray(v)&&v.length===3&&v.every(finite),vec=v=>new T.Vector3(...v);
const near=(p,v,g,r)=>!!g&&p&&[p.x,p.y,p.z].every(finite)&&Math.hypot(p.x-v[0],p.z-v[2])<=r&&Math.abs(p.y-v[1])<=.32;
const evidenceOK=e=>Array.isArray(e)&&e.length===2&&e.every((x,i)=>x===M09_SOURCE_EVIDENCE[i]);
const bytes=x=>x instanceof ArrayBuffer?new Uint8Array(x):ArrayBuffer.isView(x)?new Uint8Array(x.buffer,x.byteOffset,x.byteLength):null;
const buffer=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);
const decode=x=>JSON.parse(new TextDecoder().decode(x));
const tri=g=>(g.index?.count??g.attributes.position?.count??0)/3;
export function useM09Observatory(search,missionIdx,phaseIdx,phaseType,prepared,sourceEvidence){
 return new URLSearchParams(search).get(M09_FLAG)==='1'&&missionIdx===8&&phaseIdx===2&&phaseType==='reach'&&prepared?.mode==='m09GroundProofV002'&&evidenceOK(sourceEvidence);
}
export async function verifyM09Asset(name,raw,subtle=globalThis.crypto?.subtle){
 const a=M09_ASSET_SHA256[name],b=bytes(raw);if(!a||!b||b.byteLength!==a.bytes)throw Error('M09 asset length/name mismatch '+name);
 if(!subtle)throw Error('M09 SHA-256 unavailable');
 const digest=await subtle.digest('SHA-256',b),h=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 if(h!==a.sha256)throw Error('M09 asset SHA-256 mismatch '+name);return b;
}
export async function timedM09Asset(name,fetchAsset,timeoutMs){
 if(!finite(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('Invalid M09 asset timeout');
 const c=new AbortController();let timer;
 try{return await Promise.race([Promise.resolve().then(()=>fetchAsset(name,c.signal)),new Promise((_,reject)=>{timer=setTimeout(()=>{c.abort();reject(Error('M09 asset timeout '+name));},timeoutMs);})]);}
 finally{clearTimeout(timer);}
}
function sceneStats(root){let triangles=0,primitives=0;root.traverse(o=>{if(o.isMesh){triangles+=tri(o.geometry);primitives++;}});return {triangles,primitives};}
function node(root,name){const all=root.getObjectsByProperty('name',name);if(all.length!==1)throw Error('M09 expected unique node '+name);return all[0];}
function aabb(o){const b=new T.Box3().setFromObject(o,true);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:b.min.y,top:b.max.y};}
function nodedims(o){return new T.Box3().setFromObject(o,true).getSize(new T.Vector3());}
export function prepareM09Geometry(manifest,add,raw,batched,baseCol,kit,extra,extraCol,astronomer=null){
 const base=manifest.scenes.M09_Observatory,route=manifest.routes.M09_Observatory;
 // Reuse ground collision contract, conservatively treat existing static/interact solids as barriers.
 const convert=p=>({name:p.node,kind:p.type==='walkable'?'walkable':p.type==='reset_volume'?'reset_volume':'barrier',gltf_center:p.gltf_center,gltf_size_xyz:p.gltf_size_xyz,rotation_about_y:p.rotation_about_y});
 const merged={spawn_gltf:add.arrival_spawn_gltf,upper_path_target_gltf:add.legacy_reach_mapped_safe_target_gltf,glider_target_gltf:add.map_interaction_stand_gltf,collision:{proxies:[...base.collision_proxies,...add.collision_proxies].map(convert)}};
 const geometry=compileCollision(merged),croot=new T.Group();croot.add(baseCol.clone(true),extraCol.clone(true));
 // GLTFLoader strips periods from object.name; preserve original canonical manifest ID from userData.name on cloned proxy nodes only.
 const canonical=new Set(merged.collision.proxies.map(p=>p.name));croot.traverse(o=>{if(typeof o.userData?.name==='string'&&canonical.has(o.userData.name))o.name=o.userData.name;});
 const verifiedProxies=verifyCollisionScene(geometry,croot);
 // Raw named scene remains semantic source; already-validated offline batched beauty is the runtime visual.
 raw.updateMatrixWorld(true);batched.updateMatrixWorld(true);extra.updateMatrixWorld(true);kit.updateMatrixWorld(true);
 const routeNodes=M09_ROUTE.map(n=>node(raw,n));
 const rawArm=node(raw,'P_LumenArmillary_013'),batchArm=node(batched,'P_LumenArmillary_013');
 const rawMap=node(raw,'P_LumenStarMap_014'),batchMap=node(batched,'P_LumenStarMap_014');
 const sourcePad=node(kit,'P_LumenLandingPad'),placedPad=node(extra,add.pad_node);
 if(sourcePad.userData.asset_id!==add.landing_module_source_id||placedPad.userData.asset_id!==add.landing_module_source_id)throw Error('M09 original landing pad asset ID mismatch');
 if(nodedims(sourcePad).distanceTo(nodedims(placedPad))>.001||sceneStats(sourcePad).triangles!==sceneStats(placedPad).triangles)throw Error('M09 landing pad geometry mismatch');
 const rawStats=sceneStats(raw),batchStats=sceneStats(batched),addonStats=sceneStats(extra);
 if(rawStats.triangles!==base.triangles||batchStats.triangles!==rawStats.triangles||addonStats.triangles!==add.visual_triangles)throw Error('M09 triangle mismatch');
 const rawB=new T.Box3().setFromObject(raw,true),batchB=new T.Box3().setFromObject(batched,true);if(rawB.min.distanceTo(batchB.min)>.005||rawB.max.distanceTo(batchB.max)>.005)throw Error('M09 batched world bounds changed');
 if(nodedims(rawArm).distanceTo(nodedims(batchArm))>.001||nodedims(rawMap).distanceTo(nodedims(batchMap))>.001)throw Error('M09 interactive visual bounds mismatch');
 const template=new T.Group();template.name='M09_Observatory_GroundProof';template.add(batched.clone(true),extra.clone(true));template.updateMatrixWorld(true);
 template.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 const armCamera=aabb(batchArm),cameraBoxes=[armCamera];
 let actor=null,actorIdle=null;
 if(astronomer?.scene){
  const stat=sceneStats(astronomer.scene),skins=[];astronomer.scene.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
  const idle=astronomer.animations?.find(x=>x.name==='Idle');if(stat.triangles===10212&&skins.length&&idle&&skins[0].skeleton.bones.length===23){actor=astronomer.scene;actorIdle=idle;}
 }
 // Ground coordinate anchors are tested against colliders; original map/armillary source nodes remain separate.
 for(const point of [add.astronomer_position_gltf,add.astronomer_stand_gltf,add.map_interaction_stand_gltf])if(Math.abs(groundHeight(geometry,point[0],point[2],point[1])-point[1])>.04)throw Error('M09 unsupported actor/interaction anchor');
 return {mode:'m09GroundProofV002',geometry,verifiedProxies,template,actor,actorIdle,addendum:add,cameraBoxes,anchorNodes:{route:routeNodes.map(o=>o.name),pad:placedPad.name,map:batchMap.name,armillary:batchArm.name},stats:{rawPrimitives:rawStats.primitives,batchedPrimitives:batchStats.primitives,addonPrimitives:addonStats.primitives,totalRenderPrimitives:batchStats.primitives+addonStats.primitives,totalTriangles:batchStats.triangles+addonStats.triangles}};
}
export async function loadM09ObservatoryBundle({fetchAsset,loader,timeoutMs=12000,subtle=globalThis.crypto?.subtle,onOptionalWarn=()=>{}}){
 if(typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function')throw Error('M09 requires same-origin asset resolver and GLTFLoader');
 const names=Object.keys(M09_ASSET_SHA256).filter(n=>M09_ASSET_SHA256[n].required);
 const raw=Object.fromEntries(await Promise.all(names.map(async n=>[n,await verifyM09Asset(n,await timedM09Asset(n,fetchAsset,timeoutMs),subtle)])));
 const parsed=async n=>(await loader.parseAsync(buffer(raw[n]),'')).scene;
 const [rv,bv,bc,k,ev,ec]=await Promise.all(['m09_lumen_observatory_scene.glb','m09_lumen_observatory_batched.glb','m09_lumen_observatory_collisions.glb','lumen_modular_kit.glb','m09_arrival_visual_v002.glb','m09_arrival_collision_v002.glb'].map(parsed));
 let actor=null;
 try{const n='AlienAstronomer_base_v001.glb',a=await verifyM09Asset(n,await timedM09Asset(n,fetchAsset,timeoutMs),subtle);actor=await loader.parseAsync(buffer(a),'');}catch(err){try{onOptionalWarn(err);}catch(_){}}
 return prepareM09Geometry(decode(raw['lumen_asset_manifest.json']),decode(raw['m09_arrival_addendum.json']),rv,bv,bc,k,ev,ec,actor);
}
export async function tryLoadM09ObservatoryBundle(opts,onWarn=()=>{}){try{return await loadM09ObservatoryBundle(opts);}catch(err){try{onWarn(err);}catch(_){}return null;}}
/* Ground proof: initializes exact existing source-bridge state only with actual prior phase evidence.
  ASSIST_LANDING is used solely as abstract ground-placement state; no flight touchdown event exposed. */
export function createM09GroundFlow({addendum,sourceEvidence,runId='m09-local',checkpoint=null,priorQuietDiscovery=false}){
 if(!evidenceOK(sourceEvidence))throw Error('M09 source wave/transit completion evidence required');
 let s=createM09(runId,'source-bridge'),warning=null,bypassed=false,lateMap=!!priorQuietDiscovery,recoveryAnchor=addendum.arrival_spawn_gltf.slice(),out=[];
 const seen=new Set();
 for(const id of sourceEvidence)s=dispatch(s,{type:'SOURCE_PHASE_DONE',id});
 s=dispatch(s,{type:'ASSIST_LANDING'}); // abstract supported walk spawn; explicitly NOT touchdown
 // Seven named source-route points correspond to deterministic actual ground waypoints.
 const way=addendum.route_points_gltf.slice(3);if(way.length!==M09_ROUTE.length)throw Error('M09 source-route coordinate count mismatch');
 const map=addendum.map_interaction_stand_gltf,astronomer=addendum.astronomer_stand_gltf,exit=addendum.legacy_reach_mapped_safe_target_gltf;
 const all=[map,astronomer,exit,recoveryAnchor,...way];if(!all.every(xyz))throw Error('M09 malformed route anchors');
 function emit(key,data={}){const id='M09/'+runId+'/ground/'+key;if(seen.has(id))return;seen.add(id);out.push({id,key,proposedOnly:true,currencyDelta:0,...data});}
 function flushStory(){
  for(const e of s.outbox.slice()){
   if(!['quiet-arrival','landed','prototype-complete'].includes(e.key))emit('story-'+e.key,{source:e});
   s=dispatch(s,{type:'ACK_EVENT',id:e.id});
  }
 }
 flushStory();emit('ground-arrival',{physicalGroundSpawn:true,actualFlightTouchdown:false,sourcePhaseAuthority:'existing stock wave/transit only'});
 if(checkpoint)try{
  if(checkpoint.runId!==runId||!xyz(checkpoint.anchor)||!Array.isArray(checkpoint.seen)||checkpoint.seen.some(x=>typeof x!=='string'||!x.startsWith('M09/'+runId+'/ground/'))||typeof checkpoint.lateMap!=='boolean'||typeof checkpoint.bypassed!=='boolean')throw Error('invalid checkpoint');
  const st=loadStory(checkpoint.story);
  if(st.runId!==runId||st.entry!=='source-bridge'||st.sourceCompleted.length!==2)throw Error('bad story checkpoint');
  const validAnchor=[addendum.arrival_spawn_gltf,...way].some(p=>vec(p).distanceTo(vec(checkpoint.anchor))<.001);
  if(!validAnchor)throw Error('unsupported recovery anchor');
  s=st;recoveryAnchor=checkpoint.anchor.slice();lateMap=checkpoint.lateMap;bypassed=checkpoint.bypassed;seen.clear();for(const e of checkpoint.seen)seen.add(e);out=[];flushStory();
 }catch(err){warning=err.message; // keep fresh route, stock mapped exit remains possible
 }
 const atExit=(p,g)=>near(p,exit,g,1.4);
 function discover(p,g){
  if(s.stage!=='explore'||s.route!==M09_ROUTE.length-1||s.discovered.observatory)return false;
  if(!near(p,way.at(-1),g,1.35))return false;
  s=dispatch(s,{type:'DISCOVER',landmark:'observatory'});flushStory();return true;
 }
 function tick(dt,hero){
  if(!finite(dt)||dt<0||!hero?.pos||s.paused||bypassed)return;
  if(s.stage==='explore'){
   const next=way[s.route+1];
   if(next&&near(hero.pos,next,hero.grounded,1.25)){s=dispatch(s,{type:'NEXT_POINT'});recoveryAnchor=next.slice();}
   // First actual terrace is a legitimate safe recovery point too.
   if(s.route===0&&near(hero.pos,way[0],hero.grounded,1.25))recoveryAnchor=way[0].slice();
   discover(hero.pos,hero.grounded);
  }
  s=dispatch(s,{type:'TICK',ms:Math.min(300000,Math.round(dt*1000))});flushStory();
 }
 function prompt(hero){
  if(priorQuietDiscovery||!hero?.pos||s.paused||bypassed||!['explore','contact'].includes(s.stage)||s.route!==M09_ROUTE.length-1)return '';
  if(!s.discovered.starMap&&!lateMap&&near(hero.pos,map,hero.grounded,1.1))return 'READ THE STAR MAP · ACT';
  if(s.stage==='explore'&&s.discovered.observatory&&near(hero.pos,astronomer,hero.grounded,1.0))return 'MEET THE ASTRONOMER · ACT';
  return '';
 }
 function interact(hero){
  if(!prompt(hero))return false;
  if(!s.discovered.starMap&&!lateMap&&near(hero.pos,map,hero.grounded,1.1)){
   if(s.stage==='explore'){s=dispatch(s,{type:'DISCOVER',landmark:'starMap'});flushStory();}
   else{lateMap=true;emit('map-after-contact',{landmark:'starMap'});}
   return true;
  }
  if(s.stage==='explore'&&s.discovered.observatory&&near(hero.pos,astronomer,hero.grounded,1.0)){
   s=dispatch(s,{type:'MEET_ASTRONOMER'});flushStory();return true;
  }return false;
 }
 function input(input,hero){
  if(!input?.pressed?.has||!input.pressed.delete)return false;
  if(input.pressed.has('lock')&&!bypassed&&['explore','contact'].includes(s.stage)&& (near(hero.pos,addendum.arrival_spawn_gltf,hero.grounded,1.6)||near(hero.pos,way.at(-1),hero.grounded,1.6))){bypassed=true;emit('optional-bypass',{noCompulsoryDiscovery:true,reason:'explicit'});input.pressed.delete('lock');return true;}
  if((input.pressed.has('confirm')||input.pressed.has('melee'))&&interact(hero)){input.pressed.delete('confirm');input.pressed.delete('melee');return true;}
  return false;
 }
 function allowStockReach(p,g){
  if(!atExit(p,g))return false;
  if(s.stage==='contact'){s=dispatch(s,{type:'LEAVE_OBSERVATORY'});flushStory();}
  else if(s.stage!=='source-reach'&&!bypassed){bypassed=true;emit('optional-bypass',{noCompulsoryDiscovery:true});}
  // Never fabricate source reach completion. Actual existing game completePhase remains authority.
  return true;
 }
 return {get story(){return JSON.parse(JSON.stringify(s));},get warning(){return warning;},reward:0,prompt,interact,input,tick,allowStockReach,
  objective(){const next=way[s.route+1];return {target:(next&&s.stage==='explore'&&!bypassed?next:exit).slice(),legacyTarget:exit.slice(),text:bypassed?'Reach the far disk beacon':next&&s.stage==='explore'?'Follow the crystal terraces':priorQuietDiscovery?'Reach the far disk beacon · survey already complete':'Explore the map or Astronomer, or reach the far disk beacon',optional:true,sourceCompletionPending:true,mapRead:s.discovered.starMap||lateMap};},
  recover(){s=dispatch(s,{type:'FAIL_RETRY'});flushStory();return recoveryAnchor.slice();},
  setPaused(p){s=dispatch(s,{type:p?'PAUSE':'RESUME'});},
  snapshot(){return {runId,story:saveStory(s),anchor:recoveryAnchor.slice(),seen:[...seen],lateMap,bypassed};},
  drainEvents(){return out.splice(0);}
 };
}
/* Camera-only conservative segment clearance on actual tall armillary AABB + caller/stock boxes.
   Provides optional fallback if current shoulder boom already collides. No combat targeting logic. */
export function clipM09Camera(pivot,desired,boxes,pad=.20){
 const keys=['x','y','z'];if(![...keys.map(k=>pivot[k]),...keys.map(k=>desired[k])].every(finite))return {safe:false,clipped:true,position:pivot.clone()};
 const end=desired.clone();let first=1,inside=false;
 for(const b of boxes){
  const lo=[b.minX,b.bottom??0,b.minZ],hi=[b.maxX,b.top,b.maxZ];let a=0,c=1,originInside=true;
  for(let i=0;i<3;i++){const k=keys[i],u=pivot[k],d=desired[k]-u,L=lo[i]-pad,H=hi[i]+pad;if(u<L||u>H)originInside=false;if(Math.abs(d)<1e-12){if(u<L||u>H){a=2;break;}continue;}
   const p=(L-u)/d,q=(H-u)/d;a=Math.max(a,Math.min(p,q));c=Math.min(c,Math.max(p,q));if(c<a)break;}
  if(originInside){inside=true;continue;}
  if(a<=c&&a>=0&&a<first)first=a;
 }
 if(inside)return {safe:false,clipped:true,position:pivot.clone(),reason:'camera pivot overlaps conservative obstacle; use stock close framing'};
 if(first<1){const d=pivot.distanceTo(desired),t=Math.max(0,first-.10/Math.max(d,.10));end.lerpVectors(pivot,desired,t);return {safe:true,clipped:true,position:end};}
 return {safe:true,clipped:false,position:end};
}
export function createM09ObservatoryWorld(scene,prepared,pal=null,{sourceEvidence,runId='m09-local',checkpoint=null,astronomerFactory=null,priorQuietDiscovery=false}={}){
 if(prepared?.mode!=='m09GroundProofV002'||!evidenceOK(sourceEvidence))throw Error('M09 ground proof unavailable or incorrect source phase');
 const world=createM02World(scene,prepared,pal),cleanup=world.dispose,stockReach=world.reachedObjective;let mixer=null;
 try{
  world.isM02Canyon=false;world.isM09Observatory=true;world.m09OptionalActive=true;
  const flow=createM09GroundFlow({addendum:prepared.addendum,sourceEvidence,runId,checkpoint,priorQuietDiscovery});
  // Stock camera cover sees the actual tall armillary bbox too; ground collision still uses authored proxy.
  world.boxes.push(...prepared.cameraBoxes);
  let actor=null,actorWarning=null;
  try{
   const src=typeof astronomerFactory==='function'?astronomerFactory():prepared.actor;
   if(src?.isObject3D){actor=cloneSkeleton(src);actor.name='M09_Astronomer_Optional';actor.position.set(...prepared.addendum.astronomer_position_gltf);actor.rotation.y=Math.PI*.75;world.group.add(actor);
    if(src===prepared.actor&&prepared.actorIdle){mixer=new T.AnimationMixer(actor);mixer.clipAction(prepared.actorIdle).play();}
   }
  }catch(err){actorWarning=String(err.message??err);if(actor)world.group.remove(actor);actor=null;mixer=null;}
  world.astronomerPresent=!!actor;world.astronomerWarning=actorWarning;world.storyFlow=flow;world.legacyTarget=prepared.geometry.upper.slice();
  Object.defineProperty(world,'target',{configurable:true,enumerable:true,get:()=>flow.objective().target});
  world.m09Objective=()=>flow.objective();world.m09Prompt=h=>flow.prompt(h);world.applyM09Input=(i,h)=>flow.input(i,h);world.updateM09=(dt,h)=>{flow.tick(dt,h);if(mixer)mixer.update(Math.max(0,Math.min(dt,.1)));};
  world.reachedObjective=(p,g)=>{
   if(!stockReach(p,g))return false;
   // The existing grounded source reach is always authoritative. Optional contact must never strand it.
   try{flow.allowStockReach(p,g);}catch(err){world.disableM09();}
   return true;
  };
  world.disableM09=()=>{
   if(!world.m09OptionalActive)return;
   world.m09OptionalActive=false;
   Object.defineProperty(world,'target',{configurable:true,enumerable:true,writable:true,value:world.legacyTarget.slice()});
   world.reachedObjective=stockReach;
   try{if(mixer){mixer.stopAllAction();mixer.uncacheRoot(actor);}if(actor)world.group.remove(actor);}catch{}finally{mixer=null;}
  };
  world.recoverM09=()=>flow.recover();world.snapshotM09=()=>flow.snapshot();world.drainM09Events=()=>flow.drainEvents();
  world.m09CameraFallback=(pivot,eye)=>clipM09Camera(pivot,eye,prepared.cameraBoxes);
  let disposed=false;world.dispose=()=>{if(disposed)return;disposed=true;if(mixer){mixer.stopAllAction();mixer.uncacheRoot(actor);}cleanup();};
  return world;
 }catch(err){cleanup();throw err;}
}
