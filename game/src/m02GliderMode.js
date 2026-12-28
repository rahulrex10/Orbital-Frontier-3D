/* Shattered Orbit M02 trial addon v002.
   No official save/reward changes. No automatic game.js integration.
   Requires the existing opt-in canyon module, explicit secondary query flag, exact checked assets.
*/
import * as T from 'three';
import {clone as cloneSkeleton} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {compileCollision,groundHeight,verifyCollisionScene,batchStaticCanyon,createM02World,useM02Canyon} from './m02Canyon.js';
import { GLIDER_ASSET_SHA256 } from './gliderAssetHashes.js';
import {selectArtRevision} from './artRevision.js';
import {tryM02Transport} from './m02Transport.js';
import {poolM02VisualMaterials} from './m02MaterialPool.js';
export const M02_GLIDER_ID='m02.paperGlider.local.v002';
export const M02_GLIDER_FLAG='m02Glider';
const GLIDER_NAME='M02_Glider_Interaction';
const HELPER_NAME='TARO'; // Existing adult helper; no finale child.
const DURATION=2.1,WITNESS_DWELL=.55;
const STAGES=['briefing','outbound','carrying','readyRelease','launched','witness','completed','bypassed'];
const EVENTS=['onboard','collect','return','release','witness','complete','bypass'];
const finite=Number.isFinite,xyz=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const vec=v=>new T.Vector3(...v);
const near=(p,v,g,r)=>!!g&&p&&[p.x,p.y,p.z].every(finite)&&Math.hypot(p.x-v[0],p.z-v[2])<=r&&Math.abs(p.y-v[1])<=.32;
function asBytes(input){
 if(input instanceof ArrayBuffer)return new Uint8Array(input);
 if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
 throw Error('M02 glider asset is not binary');
}
export async function validateAssetBytes(name,raw,subtle=globalThis.crypto?.subtle){
 const record=GLIDER_ASSET_SHA256[name];if(!record)throw Error('Unknown M02 glider asset '+name);
 const bytes=asBytes(raw);if(bytes.byteLength!==record.bytes)throw Error('M02 glider length mismatch '+name);
 if(!subtle)throw Error('M02 glider SHA-256 unavailable');
 const d=await subtle.digest('SHA-256',bytes),hex=Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('');
 if(hex!==record.sha256)throw Error('M02 glider SHA-256 mismatch '+name);
 return bytes;
}
function parseJson(bytes){return JSON.parse(new TextDecoder().decode(bytes));}
const buffer=bytes=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const tri=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
export function useM02Glider(search,missionIdx,phaseIdx,phaseType,prepared){
 return new URLSearchParams(search).get(M02_GLIDER_FLAG)==='1'&&useM02Canyon(search,missionIdx,phaseIdx,phaseType,prepared)&&prepared?.mode==='m02GliderV002';
}
export function prepareGliderGeometry(base,add,baseVisual,baseCollision,extensionVisual,extensionCollision){
 const mergedManifest={...base,collision:{...base.collision,proxies:[...base.collision.proxies,...add.collision.proxies]}};
 const geometry=compileCollision(mergedManifest),collisionRoot=new T.Group();collisionRoot.add(baseCollision.clone(true),extensionCollision.clone(true));
 const verifiedProxies=verifyCollisionScene(geometry,collisionRoot);
 const whole=new T.Group();whole.add(baseVisual.clone(true),extensionVisual.clone(true));whole.updateMatrixWorld(true);
 const originalBounds=new T.Box3().setFromObject(whole,true);
 const matches=whole.getObjectsByProperty('name',GLIDER_NAME);
 if(matches.length!==1)throw Error('M02 glider exact original prop count mismatch');
 const original=matches[0],dynamicTemplate=original.clone(true);
 original.matrixWorld.decompose(dynamicTemplate.position,dynamicTemplate.quaternion,dynamicTemplate.scale);
 dynamicTemplate.name=GLIDER_NAME;dynamicTemplate.updateMatrixWorld(true);
 const originalHome=dynamicTemplate.position.toArray();
 if(vec(originalHome).distanceTo(vec(add.glider_prop_gltf))>.025)throw Error('M02 glider visual origin mismatch');
 let dynamicPrimitives=0,dynamicTriangles=0;
 dynamicTemplate.traverse(o=>{if(o.isMesh){dynamicPrimitives++;dynamicTriangles+=tri(o);}});
 if(!dynamicPrimitives)throw Error('M02 original prop has no mesh');
 original.parent.remove(original); // clone only; baseVisual remains intact, untouched
 const staticBatch=batchStaticCanyon(whole);
 const expected=base.scene.triangles+add.visual_triangles;
 if(staticBatch.stats.batchedTriangles+dynamicTriangles!==expected)throw Error('M02 glider total triangle mismatch');
 const check=new T.Group();check.add(staticBatch.group.clone(true),dynamicTemplate.clone(true));
 const actualBounds=new T.Box3().setFromObject(check,true);
 if(actualBounds.min.distanceTo(originalBounds.min)>.005||actualBounds.max.distanceTo(originalBounds.max)>.005)throw Error('M02 glider bounds mismatch');
 const helperAnchor=[10.65,geometry.spawn[1],14.8]; // supported side of original right shelf; no new child.
 if(Math.abs(groundHeight(geometry,helperAnchor[0],helperAnchor[2],helperAnchor[1])-helperAnchor[1])>.03)throw Error('M02 helper anchor unsupported');
 if(!xyz(add.target_gltf)||!xyz(add.return_gltf)||!xyz(add.glider_prop_gltf)||Math.hypot(add.target_gltf[0]-add.glider_prop_gltf[0],add.target_gltf[2]-add.glider_prop_gltf[2])>1.5)throw Error('M02 bad addon anchors');
 return {
  mode:'m02GliderV002',geometry,verifiedProxies,template:staticBatch.group,dynamicTemplate,addendum:add,helperAnchor,
  stats:{...staticBatch.stats,dynamicPrimitives,dynamicTriangles,wholeSourcePrimitives:staticBatch.stats.sourcePrimitives+dynamicPrimitives,wholeRenderPrimitives:staticBatch.stats.batchedPrimitives+dynamicPrimitives,wholeTriangles:expected}
 };
}
/* Loader takes bytes from caller-selected same-origin fetch / test fixture. Hashes every byte before parsing.
   On any missing/corrupt asset it throws: owner keeps unchanged v001 optional world (or stock world). */
export async function loadM02GliderBundle({fetchAsset,loader,subtle=globalThis.crypto?.subtle,search='',signal,artTimeoutMs=1500}){
 if(typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function')throw Error('M02 glider needs local asset resolver and GLTFLoader');
 const names=Object.keys(GLIDER_ASSET_SHA256);
 const transport=await tryM02Transport({search,fetchAsset,loader,subtle,signal,timeoutMs:artTimeoutMs});
 try{
 const revision=transport?.raw??await selectArtRevision('M02',{search,fetchAsset,subtle,signal,timeoutMs:artTimeoutMs});
 if(signal?.aborted)throw Error('M02 optional load cancelled');
 const raw=await Promise.all(names.map(async name=>[name,revision?.get(name)??await validateAssetBytes(name,await fetchAsset(name,signal),subtle)]));
 const bytes=Object.fromEntries(raw);
 const base=parseJson(bytes['m02_asset_manifest.json']),add=parseJson(bytes['glider_route_addendum.json']);
 const load=async name=>transport?.decoded.get(name)??loader.parseAsync(buffer(bytes[name]),'');
 const [bv,bc,ev,ec]=await Promise.all(['m02_sunstone_scene.glb','m02_sunstone_collisions.glb','m02_glider_extension_visual_v002.glb','m02_glider_extension_collision_v002.glb'].map(load));
 if(signal?.aborted)throw Error('M02 optional load cancelled');
 let result;
 // Equivalent source materials pooled only for the exact revised pair, before style/camera attachment.
 // Disable for diagnostic A/B with m02MaterialPool=0; any proof failure keeps ordinary v003 art.
 if(revision&&new URLSearchParams(search).get('m02MaterialPool')!=='0')try{
  const p=await poolM02VisualMaterials({baseGltf:bv,extensionGltf:ev,baseRaw:bytes['m02_sunstone_scene.glb'],extensionRaw:bytes['m02_glider_extension_visual_v002.glb'],subtle,transport:!!transport});
  if(!signal?.aborted){result=prepareGliderGeometry(base,add,p.baseVisual,bc.scene,p.extensionVisual,ec.scene);result.materialPool='pooled';}
 }catch{}
 if(signal?.aborted)throw Error('M02 optional load cancelled');
 if(!result)result=prepareGliderGeometry(base,add,bv.scene,bc.scene,ev.scene,ec.scene);
 result.visualRevision=revision?'v003':'v002';result.visualTransport=transport?'meshopt':'raw';result.materialPool??='unpooled';return result;
 }catch(err){transport?.release();throw err;}
}
export async function tryLoadM02GliderBundle(opts,onWarn=()=>{}){
 try{return await loadM02GliderBundle(opts);}catch(err){onWarn(err);return null;}
}
/* Episode state is per run, optional, never writes official save or currency. */
export function createM02GliderFlow({addendum,legacyTarget,helperAnchor,helperName=HELPER_NAME,checkpoint=null}){
 const stand=addendum.target_gltf.slice(),entry=addendum.return_gltf.slice(),home=addendum.glider_prop_gltf.slice(),upper=legacyTarget.slice();
 if(![stand,entry,home,upper,helperAnchor].every(xyz))throw Error('M02 glider invalid state anchors');
 const helperLabel=helperName===HELPER_NAME?HELPER_NAME:'SETTLEMENT HELPER'; // explicit proposed generic helper; adult.
 let stage='briefing',clock=0,recoveries=0,warning=null,releaseOrigin=[entry[0]-.25,entry[1]+1.28,entry[2]-.10];
 const emitted=new Set(),queue=[];
 function emit(kind,payload={}){
  if(emitted.has(kind))return false;emitted.add(kind);queue.push({id:M02_GLIDER_ID+'.'+kind,kind,proposed:true,...payload});return true;
 }
 function restore(s){
  if(!s||s.id!==M02_GLIDER_ID||!STAGES.includes(s.stage)||!finite(s.clock)||s.clock<0||!Number.isInteger(s.recoveries)||s.recoveries<0||!Array.isArray(s.emitted)||new Set(s.emitted).size!==s.emitted.length||s.emitted.some(e=>!EVENTS.includes(e)))throw Error('invalid glider checkpoint');
  const must={briefing:[],outbound:['onboard'],carrying:['onboard','collect'],readyRelease:['onboard','collect','return'],launched:['onboard','collect','return','release'],witness:['onboard','collect','return','release','witness'],completed:['onboard','collect','return','release','witness','complete']}[s.stage];
  if(s.stage==='bypassed'){
   if(s.emitted.at(-1)!=='bypass'||!EVENTS.slice(0,6).slice(0,s.emitted.length-1).every((e,i)=>s.emitted[i]===e))throw Error('invalid bypass checkpoint');
  }else if(must.length!==s.emitted.length||must.some((e,i)=>s.emitted[i]!==e))throw Error('out-of-order glider checkpoint');
  if(s.stage==='launched'&&(s.clock>DURATION||!xyz(s.releaseOrigin)||vec(s.releaseOrigin).distanceTo(vec(entry))>5))throw Error('invalid release checkpoint');
  stage=s.stage;clock=s.clock;recoveries=s.recoveries;if(xyz(s.releaseOrigin))releaseOrigin=s.releaseOrigin.slice();for(const e of s.emitted)emitted.add(e);
 }
 if(checkpoint)try{restore(checkpoint);}catch(err){
  // Corrupt optional state never blocks the legacy objective. No persisted awards to repair.
  warning=err.message;stage='bypassed';clock=0;recoveries=0;emitted.clear();emitted.add('bypass');
 }
 const legacyReached=(p,g)=>near(p,upper,g,1.9);
 function bypass(p,g,reason='explicit'){
  if(['completed','bypassed'].includes(stage))return false;
  if(reason==='legacy'?!legacyReached(p,g):!near(p,entry,g,1.75))return false;
  stage='bypassed';clock=0;return emit('bypass',{reason});
 }
 function prompt(p,g){
  if(stage==='briefing'&&near(p,entry,g,1.75))return 'TALK TO '+helperLabel+' · ACT';
  if(stage==='outbound'&&near(p,stand,g,1.15))return 'COLLECT PAPER GLIDER · ACT';
  if(stage==='readyRelease'&&near(p,entry,g,1.75))return 'RELEASE PAPER GLIDER · ACT';
  return '';
 }
 function carryPosition(hero,anchor){
  if(anchor&&[anchor.x,anchor.y,anchor.z].every(finite)&&vec([anchor.x,anchor.y,anchor.z]).distanceTo(hero.pos)<2.2)return [anchor.x,anchor.y,anchor.z];
  const yaw=finite(hero.yaw)?hero.yaw:Math.PI,p=hero.pos;
  return [p.x+.34*Math.cos(yaw)+.15*Math.sin(yaw),p.y+1.15,p.z-.34*Math.sin(yaw)+.15*Math.cos(yaw)];
 }
 function interaction(hero,anchor){
  const p=hero.pos,g=hero.grounded;if(!prompt(p,g))return false;
  if(stage==='briefing'){stage='outbound';clock=0;return emit('onboard',{speaker:helperLabel,line:'Could you bring the paper glider back from the far terrace?'});}
  if(stage==='outbound'){stage='carrying';clock=0;return emit('collect',{speaker:'VERRIN',line:'Found it. I’ll bring the glider back.',prop:GLIDER_NAME});}
  if(stage==='readyRelease'){stage='launched';clock=0;releaseOrigin=carryPosition(hero,anchor);return emit('release',{speaker:'VERRIN',line:'It’s folded too tightly. See?',prop:GLIDER_NAME});}
  return false;
 }
 function tick(dt,hero){
  if(!finite(dt)||dt<0||!hero?.pos)return false;
  if(legacyReached(hero.pos,hero.grounded)&&!['completed','bypassed'].includes(stage)){bypass(hero.pos,hero.grounded,'legacy');return true;}
  if(stage==='carrying'&&near(hero.pos,entry,hero.grounded,1.75)){stage='readyRelease';clock=0;return emit('return',{speaker:helperLabel,line:'It keeps falling.'});}
  if(stage==='launched'){
   clock=Math.min(DURATION,clock+dt);
   if(clock>=DURATION){stage='witness';clock=0;return emit('witness',{speaker:helperLabel,line:'Look. It flies now.'});}
  }else if(stage==='witness'){
   clock=Math.min(WITNESS_DWELL,clock+dt);
   if(clock>=WITNESS_DWELL){stage='completed';clock=0;return emit('complete');}
  }return false;
 }
 function objective(){
  const target=({briefing:entry,outbound:stand,carrying:entry,readyRelease:entry,launched:entry,witness:entry,completed:upper,bypassed:upper})[stage];
  const text=({briefing:'Talk to '+helperLabel+' or continue to the east beacon',outbound:'Cross the south bridge and collect the glider',carrying:'Return to the entry shelf with the glider',readyRelease:'Release the paper glider with '+helperLabel,launched:'Watch the glider fly',witness:helperLabel+' watches the glider',completed:'Deliver the beacon to the east terrace',bypassed:'Deliver the beacon to the east terrace'})[stage];
  return {stage,target:target.slice(),text,optional:!['completed','bypassed'].includes(stage),legacyTarget:upper.slice()};
 }
 function visual(hero,anchor){
  const pos=home.slice();
  if(['carrying','readyRelease'].includes(stage)&&hero?.pos&&[hero.pos.x,hero.pos.y,hero.pos.z].every(finite))return {node:GLIDER_NAME,visible:true,mode:'carry',position:carryPosition(hero,anchor)};
  if(stage==='launched'){
   const t=clock/DURATION;
   return {node:GLIDER_NAME,visible:true,mode:'flight',position:[releaseOrigin[0]-7.2*t,releaseOrigin[1]+1.15*Math.sin(Math.PI*t)-.8*t,releaseOrigin[2]-4.0*t],t}; // authored paper-prop animation; no flight-physics claim
  }
  return {node:GLIDER_NAME,visible:!['witness','completed'].includes(stage),mode:'home',position:pos};
 }
 return {get stage(){return stage;},get warning(){return warning;},reward:0,helperLabel,prompt,interaction,tick,objective,visual,
  bypass,legacyReached,
  // Legacy goal remains reachable even if the optional route is inaccessible or the player abandons it.
  allowLegacyExit(p,g){if(!legacyReached(p,g))return false;bypass(p,g,'legacy');return true;},
  recover(){recoveries++;return entry.slice();},
  snapshot(){return {id:M02_GLIDER_ID,stage,clock,recoveries,releaseOrigin:releaseOrigin.slice(),emitted:EVENTS.filter(e=>emitted.has(e))};},
  drainEvents(){return queue.splice(0);}
 };
}
/* Read-only use existing input edge set; consume only a recognized contextual action.
   Engine should call before avatar update when possible so a valid interaction doesn't swing melee. */
export function applyM02GliderInput(flow,input,hero,carryAnchor=null){
 if(!input?.pressed?.has||!input.pressed.delete||!hero?.pos)return false;
 const edge=input.pressed.has('confirm')?'confirm':input.pressed.has('melee')?'melee':null;
 if(edge&&flow.interaction(hero,carryAnchor)){input.pressed.delete('confirm');input.pressed.delete('melee');return true;}
 // Existing lock (Q/gamepad/touch) serves as explicit optional skip near entry only.
 if(input.pressed.has('lock')&&flow.bypass(hero.pos,hero.grounded,'explicit')){input.pressed.delete('lock');return true;}
 return false;
}
export function createM02GliderWorld(scene,prepared,pal=null,{checkpoint=null,helperFactory=null,helperName=HELPER_NAME}={}){
 if(prepared?.mode!=='m02GliderV002')throw Error('M02 Glider addon not prepared');
 const world=createM02World(scene,prepared,pal),legacyTarget=world.target.slice(),legacyReached=world.reachedObjective;
 try {
 const flow=createM02GliderFlow({addendum:prepared.addendum,legacyTarget,helperAnchor:prepared.helperAnchor,checkpoint,helperName});
 const prop=prepared.dynamicTemplate.clone(true);const homeQuat=prop.quaternion.clone(),homeScale=prop.scale.clone();world.group.add(prop);
 let helper=null,helperWarning=null;
 if(typeof helperFactory==='function'){
  try{
   const source=helperFactory(flow.helperLabel);
   if(source?.isObject3D){
    const id=String(source.name??'')+' '+String(source.userData?.asset_id??'');
    if(/glider.?child|epilogue.?child/i.test(id))throw Error('Finale child is not the M02 adult helper');
    helper=cloneSkeleton(source); // Never reparent or move the cutscene/cast template supplied by caller.
    helper.name='M02_AdultHelper';helper.position.set(...prepared.helperAnchor);world.group.add(helper);
   }
  }catch(err){helperWarning=String(err?.message??err);helper=null;}
 }
 let disposed=false;const dispose=world.dispose;
 world.isM02Glider=true;world.gliderFlow=flow;world.gliderProp=prop;world.helperPresent=!!helper;world.helperWarning=helperWarning;world.helperAnchor=prepared.helperAnchor.slice();world.legacyTarget=legacyTarget;
 Object.defineProperty(world,'target',{configurable:true,enumerable:true,get:()=>flow.objective().target});
 world.gliderObjective=()=>flow.objective();
 world.gliderPrompt=(hero)=>flow.prompt(hero.pos,hero.grounded);
 world.applyGliderInput=(input,hero,anchor)=>applyM02GliderInput(flow,input,hero,anchor);
 world.updateGlider=(dt,hero,carryAnchor)=>{
  if(disposed)return;
  flow.tick(dt,hero);
  const a=flow.visual(hero,carryAnchor);prop.visible=a.visible;prop.position.set(...a.position);prop.quaternion.copy(homeQuat);prop.scale.copy(homeScale);
  if(a.mode==='carry'&&finite(hero.yaw))prop.rotateY(hero.yaw-Math.PI);
  if(a.mode==='flight')prop.rotateY(.18*Math.sin(Math.PI*(a.t??0)));
 };
 // Even if an owner omits the optional update hook, the old grounded reach objective cannot softlock.
 world.reachedObjective=(p,g)=>{
  if(!legacyReached(p,g))return false;
  try{flow.allowLegacyExit(p,g);}catch(err){world.disableGlider();}
  return true;
 };
 world.disableGlider=()=>{
  if(!world.isM02Glider)return;
  world.isM02Glider=false;
  Object.defineProperty(world,'target',{configurable:true,enumerable:true,writable:true,value:legacyTarget.slice()});
  world.reachedObjective=legacyReached;
  try{world.group.remove(prop);if(helper)world.group.remove(helper);}catch{}
 };
 world.recoverGlider=()=>flow.recover();
 world.snapshotGlider=()=>flow.snapshot();
 world.drainGliderEvents=()=>flow.drainEvents();
 world.dispose=()=>{if(disposed)return;disposed=true;dispose();};
 return world;
 }catch(err){world.dispose();throw err;}
}
