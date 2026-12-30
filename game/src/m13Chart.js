/* Existing M13 phase 1 Reach only. A new ground exploration variant mapped to the actual stock target.
   No race, combat wave, official choice or reward authoring. */
import * as T from 'three';
import {compileCollision,verifyCollisionScene,batchStaticCanyon,createM02World,groundHeight} from './m02Canyon.js';
import {M13_ASSET_SHA256} from './m13AssetHashes.js';
export const M13_FLAG='m13Chart';
export const M13_SOURCE_EVIDENCE='M13/P0/crossing:CRYSTAL GRAND PRIX';
const okEvidence=e=>e===M13_SOURCE_EVIDENCE;
const near=(hero,p,r=1.1)=>hero?.grounded&&hero.pos&&[hero.pos.x,hero.pos.y,hero.pos.z].every(Number.isFinite)&&Math.hypot(hero.pos.x-p[0],hero.pos.z-p[2])<=r&&Math.abs(hero.pos.y-p[1])<=.32;
export function useM13Chart(search,missionIdx,phaseIdx,phaseType,prepared,sourceEvidence){
 return new URLSearchParams(search).get(M13_FLAG)==='1'&&missionIdx===12&&phaseIdx===1&&phaseType==='reach'&&prepared?.mode==='m13ChartGroundV001'&&okEvidence(sourceEvidence);
}
const bytes=x=>x instanceof ArrayBuffer?new Uint8Array(x):ArrayBuffer.isView(x)?new Uint8Array(x.buffer,x.byteOffset,x.byteLength):null;
const buffer=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);
export async function verifyM13Asset(name,raw,subtle=globalThis.crypto?.subtle){
 const a=M13_ASSET_SHA256[name],b=bytes(raw);if(!a||!b||b.byteLength!==a.bytes||!subtle)throw Error('M13 asset mismatch '+name);
 const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==a.sha256)throw Error('M13 SHA mismatch '+name);return b;
}
function disposeRoot(root,seen){try{root?.removeFromParent();}catch{}const one=r=>{if(r&&!seen.has(r)){seen.add(r);try{r.dispose?.();}catch{}}};try{root?.traverse(o=>{one(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){for(const v of Object.values(m))if(v?.isTexture)one(v);one(m);}});}catch{}}
export async function loadM13ChartBundle({fetchAsset,loader,timeoutMs=12000,subtle=globalThis.crypto?.subtle,signal}){
 if(typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('M13 invalid loader');
 const c=new AbortController(),loaded=[],seen=new Set();let expired=false,timer,abort;
 const stop=new Promise((_,rej)=>{abort=()=>{expired=true;c.abort();rej(Error('M13 cancelled'));};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();timer=setTimeout(()=>{expired=true;c.abort();rej(Error('M13 timeout'));},timeoutMs);});
 const guard=()=>{if(expired||c.signal.aborted)throw Error('M13 cancelled');};
 const work=(async()=>{guard();const raw=Object.fromEntries(await Promise.all(Object.keys(M13_ASSET_SHA256).map(async n=>[n,await verifyM13Asset(n,await fetchAsset(n,c.signal),subtle)])));guard();
  const m=JSON.parse(new TextDecoder().decode(raw['m13_spur_manifest.json']));
  const parse=async n=>{const g=await loader.parseAsync(buffer(raw[n]),'');if(expired||c.signal.aborted){disposeRoot(g.scene,seen);throw Error('M13 late decode');}loaded.push(g.scene);return g.scene;};
  const [visual,col]=await Promise.all(['m13_spur_visual.glb','m13_spur_collisions.glb'].map(parse));guard();
  const w=compileCollision(m),canonical=new Set(w.boxes.map(p=>p.name));col.traverse(o=>{if(typeof o.userData?.name==='string'&&canonical.has(o.userData.name))o.name=o.userData.name;});
  const verifiedProxies=verifyCollisionScene(w,col);
  for(const n of ['M13_ChartMap','M13_FalseRelay','M13_SpurAperture','M13_ColdMoon','M13_WarmMoon'])if(visual.getObjectsByProperty('name',n).length!==1)throw Error('M13 required visual anchor missing '+n);
  for(const a of [...m.route,...m.branch,m.chart_stand])if(Math.abs(groundHeight(w,a[0],a[2],a[1])-a[1])>.035)throw Error('M13 invalid walk anchor');
  const batch=batchStaticCanyon(visual,16);if(batch.stats.sourceTriangles!==m.visual_triangles||batch.stats.batchedTriangles!==m.visual_triangles){disposeRoot(batch.group,seen);throw Error('M13 triangle mismatch');}
  return {mode:'m13ChartGroundV001',geometry:w,manifest:m,verifiedProxies,template:batch.group,stats:batch.stats,moons:{cold:visual.getObjectByName('M13_ColdMoon').clone(true),warm:visual.getObjectByName('M13_WarmMoon').clone(true)}};
 })();
 try{return await Promise.race([work,stop]);}catch(e){expired=true;c.abort();for(const g of loaded)disposeRoot(g,seen);throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export async function tryLoadM13ChartBundle(opts,warn=()=>{}){try{return await loadM13ChartBundle(opts);}catch(e){try{warn(e)}catch(_){}return null;}}
/* Original standalone concept: optional false branch, physical chart dwell and source wave deferred.
   This ground version does not call its separate car/flight sim nor create fake race receipts. */
export function createM13ChartFlow({manifest:m,sourceEvidence,runId='m13-local',checkpoint=null,requireSurveyChart=false}){
 if(!okEvidence(sourceEvidence))throw Error('M13 actual source race completion evidence required');
 let paused=false,found=false,chart=false,bypassed=false,dwell=0,routeIndex=0,recovery=m.route[0],events=[],warning=null;const seen=new Set();
 const emit=(key,extra={})=>{const id='M13/'+runId+'/ground/'+key;if(seen.has(id))return;seen.add(id);events.push({id,key,proposedOnly:true,currencyDelta:0,...extra});};
 emit('ground-arrival',{sourceRaceEvidence:sourceEvidence,actualLanding:false});
 if(checkpoint)try{
  if(checkpoint.runId!==runId||!Number.isInteger(checkpoint.routeIndex)||checkpoint.routeIndex<0||checkpoint.routeIndex>=m.route.length||!Array.isArray(checkpoint.anchor)||!Array.isArray(checkpoint.seen)||checkpoint.seen.some(x=>typeof x!=='string'||!x.startsWith('M13/'+runId+'/ground/'))||!['found','chart','bypassed'].every(k=>typeof checkpoint[k]==='boolean'))throw Error('M13 invalid optional checkpoint');
  if(![...m.route,...m.branch,m.chart_stand].some(a=>a.length===checkpoint.anchor.length&&a.every((v,i)=>v===checkpoint.anchor[i])))throw Error('M13 unsupported checkpoint');
  routeIndex=checkpoint.routeIndex;recovery=checkpoint.anchor.slice();found=checkpoint.found;chart=checkpoint.chart;bypassed=checkpoint.bypassed;events=[];seen.clear();for(const id of checkpoint.seen)seen.add(id);
 }catch(e){warning=e.message;}
 function tick(dt,h){
  if(paused||bypassed||!Number.isFinite(dt)||dt<0)return;
  let next=m.route[routeIndex+1];
  if(next&&near(h,next,1.3)){routeIndex++;recovery=next;}
  if(!found&&near(h,m.false_stand,1.1)){found=true;recovery=m.branch[2];emit('false-beacon-inspected',{sourceFlagWritten:false});}
  // Physical grounded dwell, never remote collection. Optional interaction does not change stock wave/reward.
  if(!chart){if(near(h,m.chart_stand,1.10))dwell+=Math.min(dt,.25);else dwell=0;if(dwell>=.6-1e-8){chart=true;recovery=m.chart_stand;emit('chart-inspected',{localFlag:'prototype_m13_chart_retrieved',sourceFlagWritten:false});}}
 }
 function prompt(h){if(paused||bypassed)return '';if(!found&&near(h,m.false_stand,1.6))return 'FALSE SIGNAL · inspect the relay';if(!chart&&near(h,m.chart_stand,1.6))return 'READ CHART · hold position';return '';}
 function input(i,h){if(requireSurveyChart||paused||!i?.pressed?.has||!i.pressed.delete)return false;if(i.pressed.has('lock')&&!bypassed&&near(h,m.route[0],1.6)){bypassed=true;i.pressed.delete('lock');emit('optional-bypass',{reason:'explicit'});return true;}return false;}
 function allowStockReach(h){if(!near(h,m.upper_path_target_gltf,1.4)||requireSurveyChart&&!chart)return false;if(!chart&&!bypassed){bypassed=true;emit('optional-bypass',{reason:'direct source exit'});}emit('stock-reach-ready',{sourcePhaseStillPending:true,nextSourcePhase:2});return true;}
 return {reward:0,get warning(){return warning;},tick,prompt,input,allowStockReach,setPaused(v){paused=!!v;},objective(){return {target:(bypassed||chart?m.upper_path_target_gltf:requireSurveyChart&&routeIndex>=m.route.length-2?m.chart_stand:m.route[Math.min(routeIndex+1,m.route.length-1)]).slice(),legacyTarget:m.upper_path_target_gltf.slice(),text:bypassed||chart?'Reach the spur observatory beacon':requireSurveyChart?'Inspect the old chart before departing':'Explore the old spur signal and chart, or reach the beacon',optional:true,sourceCompletionPending:true,found,chart,bypassed,dwell};},recover(){dwell=0;return recovery.slice();},snapshot(){return {runId,routeIndex,anchor:recovery.slice(),seen:[...seen],found,chart,bypassed};},drainEvents(){return events.splice(0);}};
}
export function createM13ChartWorld(scene,prepared,pal=null,{sourceEvidence,runId='m13-local',checkpoint=null,requireSurveyChart=false}={}){
 if(prepared?.mode!=='m13ChartGroundV001'||!okEvidence(sourceEvidence))throw Error('M13 ground proof unavailable or source evidence absent');
 const w=createM02World(scene,prepared,pal),stock=w.reachedObjective,cleanup=w.dispose;
 try{
  const flow=createM13ChartFlow({manifest:prepared.manifest,sourceEvidence,runId,checkpoint,requireSurveyChart});
  w.isM02Canyon=false;w.isM13Chart=true;w.m13OptionalActive=true;w.group.name='M13_ChartSpur_World';w.chartFlow=flow;
  w.legacyTarget=prepared.geometry.upper.slice();Object.defineProperty(w,'target',{enumerable:true,configurable:true,get:()=>w.m13OptionalActive?flow.objective().target:w.legacyTarget});
  w.m13Objective=()=>flow.objective();w.m13Prompt=h=>flow.prompt(h);w.applyM13Input=(i,h)=>flow.input(i,h);w.updateM13=(dt,h)=>flow.tick(dt,h);
  w.disableM13=()=>{w.m13OptionalActive=false;try{flow.setPaused(true);}catch{}};
  w.reachedObjective=(p,g)=>{if(!stock(p,g))return false;if(!w.m13OptionalActive)return true;try{return flow.allowStockReach({pos:p,grounded:g});}catch{w.disableM13();return true;}};w.recoverM13=()=>flow.recover();w.snapshotM13=()=>flow.snapshot();w.drainM13Events=()=>flow.drainEvents();
  return w;
 }catch(e){cleanup();throw e;}
}
