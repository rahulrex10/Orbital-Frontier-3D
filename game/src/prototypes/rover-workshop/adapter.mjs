import {MissionState} from './mission_state.mjs';
import {RoverWorkshopPrototype,initialWorkshop,PHASES} from './rover_workshop.mjs';
import {BINDINGS as B} from './asset_bindings.mjs';
export const BASE='cb443892f4c947bdf0bbefca613dbf1e9610ee4e';
export const SOURCES=Object.freeze({M10:Object.freeze({mi:9,pi:0,type:'crossing',mode:'escort',phaseId:'M10.C01',prior:[]}),M15:Object.freeze({mi:14,pi:1,type:'rescue',mode:null,phaseId:'M15.C02',prior:['M15.C01']})});
const same=(a,b)=>a===b||(a==null&&b==null), result=(ok,code,extra={})=>({ok,code,...extra});
const gate=(m,receipt)=>!!receipt&&receipt.hostAccepted===true&&receipt.base===BASE&&typeof receipt.runToken==='string'&&receipt.runToken.length>0&&receipt.phaseId===SOURCES[m].phaseId&&Array.isArray(receipt.completedSourcePhases)&&JSON.stringify(receipt.completedSourcePhases)===JSON.stringify(SOURCES[m].prior);
export function canStart(query,mi,pi,type,mode,assets,receipt){
 const m=mi===9?'M10':mi===14?'M15':null;if(!m)return false;
 const s=SOURCES[m];return new URLSearchParams(query).get('roverWorkshopLab')==='1'&&assets?.mission===m&&assets?.ready===true&&pi===s.pi&&type===s.type&&same(mode,s.mode)&&gate(m,receipt);
}
const entries=m=>m==='M10'?{world:B.m10.environment,beauty:{file:'meridian_prototype/meridian_mobile_batched.glb',sha256:'c20701049b1ba939d61122b33b1de01afe31eda5e2ca6199d710687d11a5f999'},col:B.m10.collision,rover:B.m10.rover,roverCol:B.m10.rover_collision}:{world:B.m15.environment,beauty:{file:'sunstone_expansion/m15_restored_community_scene.glb',sha256:'1ba0204847efa53895feec2af85a7071f6646297f89618dff270b691319e749e'},col:B.m15.collision,rover:B.m15.rover,kestrel:B.m15.kestrel_baseline,...Object.fromEntries(B.m15.cosmetics.map(v=>[v.id,v.asset]))};
const requireNode=(root,n)=>{let a=root.getObjectsByProperty('name',n);if(a.length!==1)throw Error('Expected unique authored anchor '+n);return a[0];};
function resources(root,rs){root?.traverse(o=>{if(o.geometry)rs.add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){rs.add(m);for(const v of Object.values(m))if(v?.isTexture)rs.add(v);}});}
function release(rs){for(const x of rs)try{x.dispose?.();}catch{}rs.clear();}
export async function loadAssets({mission,fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=12000,signal,cosmetics=null}){
 if(!SOURCES[mission]||!subtle||typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<1)throw Error('Invalid asset resolver');
 const roots={},owned=new Set(),missing=[];let ready=false,closed=false,views=0;
 for(const [id,decl] of Object.entries(entries(mission))){
  const required=mission==='M10'||['world','beauty','col','rover','kestrel'].includes(id);
  if(!required&&Array.isArray(cosmetics)&&!cosmetics.includes(id)){missing.push(id);continue;}
  const c=new AbortController();let timer;let expired=false;
  const abort=()=>c.abort();if(signal?.aborted)c.abort();signal?.addEventListener('abort',abort,{once:true});
  const parse=async()=>{
   const raw=await fetchAsset(decl.file,c.signal);if(c.signal.aborted)throw Error('cancelled');
   const b=raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
   if(!b)throw Error('invalid bytes '+id);const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
   if(hash!==decl.sha256)throw Error('hash mismatch '+id);if(c.signal.aborted)throw Error('cancelled');
   const p=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');if(!p.scene)throw Error('No parsed scene');
   if(expired||closed||c.signal.aborted){let x=new Set();resources(p.scene,x);release(x);throw Error('expired parse');}return p.scene;
  };
  try{
   roots[id]=await Promise.race([parse(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;c.abort();reject(Error('asset timeout '+id));},timeoutMs);})]);resources(roots[id],owned);
  }catch(error){if(required||signal?.aborted){closed=true;release(owned);throw error;}missing.push(id);}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 try{
  if(mission==='M10'){for(const n of [B.m10.rescue_pad.node,B.m10.beacon.node])requireNode(roots.world,n);requireNode(roots.col,B.m10.rescue_collision.node);for(const n of [B.m10.driver_seat,...B.m10.passenger_seats,...B.m10.boarding])requireNode(roots.rover,n.node);}
  else{for(const n of Object.keys(B.m15.anchors))requireNode(roots.world,n);requireNode(roots.col,B.m15.terrace_collision.node);for(const c of B.m15.cosmetics)if(roots[c.id])requireNode(roots[c.id],c.pivot.node);}
 }catch(e){closed=true;release(owned);throw e;}
 const stats={};for(const [k,r] of Object.entries(roots)){let tris=0,primitives=0;r.traverse(o=>{if(o.isMesh){primitives++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});stats[k]={tris,primitives};}
 if(stats.world.tris!==stats.beauty.tris){closed=true;release(owned);throw Error("Batched visual triangle mismatch");}
 ready=true;
 return {mission,roots,missing,stats,get ready(){return ready&&!closed;},retainView(){if(closed)throw Error('closed bundle');views++;},releaseView(){views=Math.max(0,views-1);if(closed&&views===0)release(owned);},dispose(){closed=true;if(views===0)release(owned);}};
}
// Explicitly local, disconnected from any storage or stock reward authority.
function localPrototype(m,choices,prior,missing){
 let state=new MissionState({legacy:{unlocked:18,choices}});
 let p=new RoverWorkshopPrototype(state);if(!p.begin(m,prior).ok)throw Error('local begin');
 if(m==='M15'){
  // Isolated workshop-only fixture. Earlier receipts are zero-valued LOCAL seed markers;
  // no car request/resolve callback or source completion. Car remains idle.
  const d=state.snapshot;const run=d.run;run.phaseId=PHASES.M15.workshop;run.completed=[PHASES.M15.market,PHASES.M15.car];
  run.ledger=Object.fromEntries(run.completed.map(id=>['phase:'+id,0]));
  run.checkpoint={phaseId:run.phaseId,phaseMs:0,payload:{...initialWorkshop(choices,prior),location:'workshop'}};
  state=new MissionState({envelope:d});p=new RoverWorkshopPrototype(state);if(!state.resume(state.token).ok||!p.data)throw Error('workshop fixture invalid');p.setCosmeticAvailability(p.token,missing);
 }
 return {state,p};
}
const allowed={M10:['boardDriver','setRamp','setObstruction','rerouteWaiting','moveRover','loadPassenger','deferOptional','completeLoading','transferPassenger','completeTransfer','requestEscort'],M15:['moveWorkshop','inspectRover','repairRover','previewCosmetic','purchaseCosmetic','selectCosmetic','completeWorkshop']};
export function createController({query="",mission,runToken,receipt,assets,opts={},choices={},priorRecord=null}){
 if(new URLSearchParams(query).get('roverWorkshopLab')!=='1'||!SOURCES[mission]||!gate(mission,receipt)||receipt.runToken!==runToken||assets?.mission!==mission||!assets.ready)throw Error('Source gate closed');
 const {state,p}=localPrototype(mission,choices,priorRecord,assets.missing);let paused=false,closed=false,neutral=false,done=false,delivered=false,accepted=false,record=null,last=null;
 const handoffId=mission+'/'+runToken+'/optional-return';
 const source={...SOURCES[mission]};const original=structuredClone(opts);
 function snapshot(){return {mission,phase:p.phase,data:p.data,visual:p.visualState(),paused,closed,done,neutral,last,requestedOriginal:done,source,prototypeOnly:true};}
 function tick(dt,input={},token=runToken){
  if(closed||paused||token!==runToken||!Number.isFinite(dt)||dt<0||dt>.25)return null;
  const active=!!(input.action||input.interact||input.move||input.boost||input.fire||input.steer||input.x||input.y);
  if(!active){neutral=true;if(done&&!delivered){delivered=true;return {id:handoffId,phaseId:source.phaseId,originalOpts:structuredClone(original),currencyDelta:0,completeSourcePhase:false,resumeOriginalPhase:true,requiresHostAcceptance:true,record};}return null;}
  if(!neutral||done)return null;neutral=false;
  if(!allowed[mission].includes(input.action))return null;
  let args=Array.isArray(input.args)?input.args.slice(0,3):[];
  if(input.action==='repairRover')args=[{assetAvailable:true}];
  try{const before=p.narrativeRecord();last=p[input.action](p.token,...args);
   if(last.ok&&((mission==='M10'&&input.action==='requestEscort')||(mission==='M15'&&input.action==='completeWorkshop'))){done=true;record=mission==='M10'?p.narrativeRecord():{...before,car:'idle',workshopOnly:true};}
  }catch(e){last=result(false,'interaction_error');}
  return null;
 }
 return {tick,snapshot,pause(){if(!closed&&!paused&&!done){paused=state.pause(state.token).ok;neutral=false;}},resume(){if(paused&&!closed){paused=!state.resume(state.token).ok;neutral=false;}},retry(){if(closed||done)return false;neutral=false;paused=false;return state.retry(state.token).ok;},acknowledge(id){if(id!==handoffId||!delivered||accepted||closed)return false;accepted=true;return true;},close(){closed=true;neutral=false;},};
}
export function makeView(assets,T){
 if(!assets.ready)throw Error('bundle unavailable');assets.retainView();const own=new Set();try{const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(52,1,.1,300);scene.add(root,new T.HemisphereLight(0xf2edd8,0x424b55,2));const sun=new T.DirectionalLight(0xffefdb,2);sun.position.set(6,13,8);scene.add(sun);
 const clones={};for(const [k,r] of Object.entries(assets.roots))if(!['col','roverCol'].includes(k)){clones[k]=r.clone(true);if(k!=='world')root.add(clones[k]);}
 const markerGeo=new T.SphereGeometry(.10,10,8),mat=new T.MeshBasicMaterial({color:0x2bdbbb});own.add(markerGeo);own.add(mat);
 const marker=new T.Mesh(markerGeo,mat);root.add(marker);const dots=[];
 function point(object,n){return requireNode(object,n).getWorldPosition(new T.Vector3());}
 function miniature(o,target,maxSize){o.scale.setScalar(1);o.position.set(0,0,0);o.updateMatrixWorld(true);const box=new T.Box3().setFromObject(o),size=box.getSize(new T.Vector3()),k=maxSize/Math.max(size.x,size.y,size.z);o.scale.setScalar(k);o.position.copy(target).sub(box.getCenter(new T.Vector3()).multiplyScalar(k));o.position.y+=size.y*k/2;o.updateMatrixWorld(true);}
 let closed=false;
 function pose(s,aspect=1){
  if(closed||!s?.data)return;camera.aspect=Number.isFinite(aspect)&&aspect>0?aspect:1;camera.updateProjectionMatrix();
  const d=s.data;let target;
  if(assets.mission==='M10'){
   target=new T.Vector3(...B.m10.loading_states.find(v=>v.id===d.location).gltf_position);
   // Exact sampled floor marker; rover is a separate static scaled tabletop inspection model.
   // No swept clearance, chassis contact, animated ramp, authentic boarding or physical drive claimed.
   miniature(clones.rover,target.clone().add(new T.Vector3(0,.14,0)),2.1);
   marker.position.copy(target).add(new T.Vector3(0,.1,0));
   for(const dot of dots)root.remove(dot);dots.length=0;
   const occupied=[...(d.driver?[B.m10.driver_seat.node]:[]),...d.passengers.filter(v=>v.status==='onboard').map(v=>v.seat)];
   for(const n of occupied){const dot=new T.Mesh(markerGeo,mat);dot.scale.setScalar(.55);dot.position.copy(point(clones.rover,n));root.add(dot);dots.push(dot);}
  }else{
   const n={market:'MarketShade0',workshop:'WorkshopRoof',repair_plate:'RepairPlate',bench:'Bench'}[d.location];target=point(clones.world,n);marker.position.copy(target).add(new T.Vector3(0,1.1,0));
   // Separate model inspection miniatures; no physical repair or refit/socket fit claims.
   miniature(clones.rover,point(clones.world,'RepairPlate').add(new T.Vector3(0,.65,0)),1.5);
   const bench=point(clones.world,'Bench');miniature(clones.kestrel,bench.clone().add(new T.Vector3(0,1.3,0)),.85);
   for(const c of B.m15.cosmetics)if(clones[c.id]){clones[c.id].visible=d.preview===c.id;if(clones[c.id].visible)miniature(clones[c.id],bench.clone().add(new T.Vector3(.7,1.3,0)),.48);}
  }
  camera.position.copy(target).add(new T.Vector3(5,5,7));camera.lookAt(target.clone().add(new T.Vector3(0,.7,0)));
 }
 return {scene,camera,pose,dispose(){if(closed)return;closed=true;try{root.clear();}catch{}try{scene.clear();}catch{}try{release(own);}finally{assets.releaseView();}}};
 }catch(e){release(own);assets.releaseView();throw e;}
}
