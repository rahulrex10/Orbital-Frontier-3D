import * as T from 'three';
import {ShelterDamPrototype,PHASES,initialPayload} from './shelter_dam.mjs';
import {BINDINGS} from './asset_bindings.mjs';
const copy=x=>JSON.parse(JSON.stringify(x)),ok=code=>({ok:true,code}),no=code=>({ok:false,code});
export const MAP=Object.freeze({
 M06:{flag:'m06Shelter',completed:'M06.C01',fallback:'M06.C02',fallbackType:'rescue',assets:[BINDINGS.m06.named,BINDINGS.m06.collision]},
 M12:{flag:'m12Dam',completed:'M12.C01',fallback:'M12.C02',fallbackType:'boss',assets:[BINDINGS.m12.dry_named,BINDINGS.m12.dry_collision,BINDINGS.m12.wet_named,BINDINGS.m12.wet_collision]}
});
const phaseList=m=>Object.values(PHASES[m]);
/** Minimal isolated route state, not a save adapter. Original ShelterDamPrototype
 * consumes this contract; all source salvage/phase reward logic deliberately absent. */
class MemoryRoute {
 constructor(mission,runToken){this.mission=mission;this.runToken=runToken;this.epoch=0;this.run=null;this.receipts=new Set();}
 get token(){return this.runToken+':'+this.epoch;}
 get snapshot(){return {run:copy(this.run)};}
 get phase(){return this.run?{id:this.run.phaseId}:null;}
 begin(m,{route,checkpoint}){if(m!==this.mission||route!=='proposed'||this.run)return no('invalid_begin');this.run={missionId:m,route,status:'running',phaseId:phaseList(m)[0],checkpoint:{payload:copy(checkpoint)}};this.epoch++;return ok('begin');}
 check(t){return t===this.token&&this.run?.status==='running';}
 checkpoint(t,payload){if(!this.check(t))return no('stale_or_paused');this.run.checkpoint={payload:copy(payload)};return ok('checkpoint');}
 completePhase(t,id,payload){if(!this.check(t)||id!==this.run.phaseId)return no('stale_or_phase');const phases=phaseList(this.mission),i=phases.indexOf(id);this.run.checkpoint={payload:copy(payload)};if(i===phases.length-1)this.run.status='complete';else this.run.phaseId=phases[i+1];this.epoch++;return ok('phase');}
 grantEventReward(t,id,amount){if(!this.check(t)||amount!==0||typeof id!=='string')return no('not_authority');const key=this.run.phaseId+':'+id;if(this.receipts.has(key))return ok('duplicate_reward');this.receipts.add(key);return ok('record_only');}
 pause(){if(this.run.status==='running'){this.run.status='paused';this.epoch++;}}
 resume(){if(this.run.status==='paused'){this.run.status='running';this.epoch++;}}
 checkpointString(){return JSON.stringify({mission:this.mission,runToken:this.runToken,epoch:this.epoch,run:this.run,receipts:[...this.receipts]});}
 restore(raw){const s=JSON.parse(raw);if(s.mission!==this.mission||s.runToken!==this.runToken||!Number.isSafeInteger(s.epoch)||s.epoch<0||s.run?.missionId!==this.mission||s.run.route!=='proposed'||!phaseList(this.mission).includes(s.run.phaseId)||!['running','paused','complete'].includes(s.run.status)||!Array.isArray(s.receipts)||s.receipts.some(x=>typeof x!=='string')||s.receipts.length>100||new Set(s.receipts).size!==s.receipts.length)throw Error('invalid local checkpoint');this.run=copy(s.run);this.epoch=s.epoch+1;this.receipts=new Set(s.receipts);}
}
function node(root,name){let a=root.getObjectsByProperty('name',T.PropertyBinding.sanitizeNodeName(name));if(a.length!==1)throw Error('missing/duplicate '+name);return a[0];}
function check(root,a){const o=node(root,a.node);if(o.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...a.translation))>.025)throw Error('anchor mismatch '+a.node);return o;}
function build(mission,assets){
 const root=new T.Group();root.name=mission+'_QUIET_PROPOSAL';
 const dry=assets[0].clone(true),collision=assets[1].clone(true);root.add(dry);dry.updateMatrixWorld(true);collision.updateMatrixWorld(true);const positions={},signal=[],overlays=[],panels=[];let wet=null;
 const loc=(id,o)=>{const b=new T.Box3().setFromObject(o,true);const c=o.getWorldPosition(new T.Vector3());positions[id]=[c.x,b.max.y+.23,c.z];};
 if(mission==='M06'){
  const b=BINDINGS.m06;for(const w of b.walk){check(dry,w.visual);loc(w.id,check(collision,w.collision));}
  for(let i=0;i<3;i++){const s=b.shelters[i];check(dry,s.spur);check(dry,s.refuge);signal.push(check(dry,s.signal));loc('spur'+i,check(collision,s.spur_collision));loc('refuge'+i,check(collision,s.refuge_collision));}
 }else{
  const b=BINDINGS.m12;wet=assets[2].clone(true);const wetCol=assets[3].clone(true);root.add(wet);wet.updateMatrixWorld(true);wetCol.updateMatrixWorld(true);wet.visible=false;
  function paired(id,dc,wc){const x=check(collision,dc),y=check(wetCol,wc),bx=new T.Box3().setFromObject(x,true),by=new T.Box3().setFromObject(y,true);if(bx.min.distanceTo(by.min)>.01||bx.max.distanceTo(by.max)>.01)throw Error('collision parity '+id);loc(id,x);}
  for(let i=0;i<3;i++){const c=b.channels[i];check(dry,c.console);check(dry,c.conduit);paired('deck'+i,c.dry_collision,c.wet_collision);const p=check(dry,c.dry_panel);check(wet,c.wet_panel);panels.push({p,base:p.position.clone(),raise:c.wet_panel.translation[1]-c.dry_panel.translation[1]});
   const group=new T.Group();group.name='Wet_Overlay_'+i;root.add(group);wet.updateMatrixWorld(true);for(const n of [c.cascade.node,c.stream.node,...c.reservoir_nodes]){const o=node(wet,n),x=o.clone(true);o.matrixWorld.decompose(x.position,x.quaternion,x.scale);group.add(x);}group.visible=false;overlays.push(group);}
  for(const b0 of b.bridges){check(dry,b0.visual);paired(b0.id,b0.dry_collision,b0.wet_collision);}
 }
 const geo=new T.SphereGeometry(.17,8,6),mat=new T.MeshBasicMaterial({color:0xdcb068}),marker=new T.Mesh(geo,mat);marker.name='Checked_Location_Marker';root.add(marker);
 let disposed=false;return {root,dry,wet,positions,signal,overlays,panels,marker,dispose(){if(disposed)return;disposed=true;for(const f of [()=>root.removeFromParent(),()=>root.clear(),()=>geo.dispose(),()=>mat.dispose()])try{f();}catch{}}};
}
function render(m,p,v){
 if(!p||!v.positions[p.location])throw Error('invalid checked location');
 v.marker.position.set(...v.positions[p.location]);
 if(m==='M06')v.signal.forEach((s,i)=>{s.visible=p.shelters[i].outcome==='pending';});
 else{const all=p.channels.every(Boolean);v.dry.visible=!all;v.wet.visible=all;v.panels.forEach(({p:n,base,raise},i)=>{n.position.copy(base);if(p.channels[i])n.position.y+=raise;});v.overlays.forEach((o,i)=>o.visible=!all&&p.channels[i]);}
 v.root.updateMatrixWorld(true);
}
async function bounded(f,ms,signal){let t,abort;const a=new AbortController();try{return await Promise.race([Promise.resolve().then(()=>f(a.signal)),new Promise((_,reject)=>{abort=()=>{reject(Error('scene cancelled'));a.abort();};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();t=setTimeout(()=>{reject(Error('scene deadline'));a.abort();},ms);})]);}finally{clearTimeout(t);signal?.removeEventListener('abort',abort);}}
export async function attachShelterDam({mission,search='',phase,receipt,runToken,scene,loadScene,timeoutMs=8000,signal,checkpoint=null,acquireInput=()=>()=>{},acquireCamera=()=>()=>{},onError=()=>{}}){
 const m=MAP[mission];if(!m||new URLSearchParams(search).get(m.flag)!=='1'||phase!==m.fallback||receipt?.phase!==m.completed||receipt.runToken!==runToken||!Number.isInteger(runToken))return {active:false,reason:'flag_or_source_gate',fallback:m?.fallback};
 if(!scene?.isObject3D||typeof loadScene!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0)return {active:false,reason:'invalid_dependencies',fallback:m.fallback};
 let view,releaseInput,releaseCamera,disposed=false,active=false,state,route,c;
 const detach=()=>{if(disposed)return;disposed=true;active=false;for(const f of [releaseInput,releaseCamera,()=>view?.dispose()])try{f?.();}catch{}};
 const fail=e=>{detach();try{onError(e);}catch{}return {active:false,reason:String(e?.message??e),fallback:m.fallback};};
 try{
  state=new MemoryRoute(mission,runToken);route=new ShelterDamPrototype(state);if(checkpoint)state.restore(checkpoint);else{route.begin(mission);route.enter(state.token);}if(!route.data)throw Error('invalid prototype payload');
  const a=await bounded(s=>Promise.all(m.assets.map(n=>loadScene(n,s))),timeoutMs,signal);if(signal?.aborted)throw Error('scene cancelled');
  view=build(mission,a);render(mission,route.data,view);
  c={get active(){return active;},root:view.root,fallback:m.fallback,
   status:()=>({phase:route.phase,run:state.snapshot.run,visual:route.visualState(),narrative:route.narrativeRecord(),currencyDelta:0,receiptCount:state.receipts.size}),
   input(a){if(!active)return no('inactive');let r;try{const t=state.token;switch(a?.type){case 'MOVE':r=route.move(t,a.target);break;case 'SET_ROUTE':r=route.setShelterRoute(t,a.index,a.available);break;case 'SHELTER':r=route.shelterAction(t,a.index,a.action,a.mode);break;case 'RESTORE_CHANNEL':r=route.restoreChannel(t,a.index);break;case 'COMPLETE_OBJECTIVE':r=route.completeObjective(t);break;case 'FAREWELL':r=route.farewell(t,a.action);break;default:return no('unknown_action');}if(r.ok)render(mission,route.data,view);return r;}catch(e){fail(e);return no('optional_fault');}},
   pause(){state.pause();},resume(){state.resume();},checkpoint:()=>state.checkpointString(),detach};
  releaseInput=acquireInput(a=>c.input(a));if(typeof releaseInput!=='function')throw Error('input lease missing cleanup');
  releaseCamera=acquireCamera({mission,root:view.root});if(typeof releaseCamera!=='function')throw Error('camera lease missing cleanup');
  if(signal?.aborted)throw Error('scene cancelled');scene.add(view.root);active=true;return c;
 }catch(e){return fail(e);}
}
