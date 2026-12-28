import * as T from 'three';
import {createM07,createM17,SOURCE,dispatch,getHint,save,load,ROUTE} from './encounter_state.mjs';
export const MAPPING=Object.freeze({
 M07:Object.freeze({flag:'m07Resonance',phase:'M07.C02',proposal:SOURCE.M07.proposed,visual:'m07_hollow_gate_scene.glb',collision:'m07_hollow_gate_collisions.glb'}),
 M17:Object.freeze({flag:'m17Incursion',phase:'M17.C04',proposal:SOURCE.M17.proposed,visual:'m17_vale_prime_scene.glb',collision:'m17_vale_prime_collisions.glb'})
});
const inputActions=new Set(['SELECT_RING','ROTATE_RING','AUTO_ALIGN','CONFIRM_RING','EXIT_CHAMBER','STABILIZE_CORE','AUTO_STABILIZE','RESCUE','SKIP_RESCUE','SAFE_REROUTE','NEXT_LEDGE','EXTRACT','FAIL_RETRY','PAUSE','RESUME']);
const clone=x=>JSON.parse(JSON.stringify(x));
const pvec=a=>new T.Vector3(...a);
const zAxis=new T.Vector3(0,0,1);
const gate=(mission,search,phase,sourceCompleted)=>!!MAPPING[mission]&&new URLSearchParams(search).get(MAPPING[mission].flag)==='1'&&phase===MAPPING[mission].phase&&JSON.stringify(sourceCompleted)===JSON.stringify(SOURCE[mission].required);
function node(root,name){const matches=root.getObjectsByProperty('name',name);if(matches.length!==1)throw Error('expected unique node: '+name);return matches[0];}
function checkAnchor(root,a){const o=node(root,a.name),position=o.getWorldPosition(new T.Vector3());if(position.distanceTo(pvec(a.position))>.025)throw Error('anchor mismatch: '+a.name);return o;}
function pivot(root,name,parts,center){
 root.updateMatrixWorld(true);const p=new T.Group();p.name=name;p.position.copy(root.worldToLocal(pvec(center)));root.add(p);p.updateMatrixWorld(true);parts.forEach(o=>p.attach(o));return p;
}
function build(mission,visual,collision,anchors){
 if(!visual?.isObject3D||!collision?.isObject3D)throw Error('bad GLB roots');
 // Caller owns immutable shared asset templates; transform-only clones borrow mesh/material resources.
 // No geometry/material disposal of borrowed source resources and no mutation of originals.
 const root=new T.Group();root.name=mission+'_PROPOSED_ONLY';
 const model=visual.clone(true),colliders=collision.clone(true);root.add(model);
 model.updateMatrixWorld(true);colliders.updateMatrixWorld(true);
 const a=anchors.anchors[mission];
 const checks=mission==='M07'?[...a.collisionRings,...a.walkRoute]:a.routeCollision;
 checks.forEach(x=>checkAnchor(colliders,x));
 const pivots=[],panels=[],markers=[];
 if(mission==='M07')for(const [key,parts] of Object.entries(a.ringGroups))pivots.push(pivot(model,'Resonance_'+key,parts.map(x=>checkAnchor(model,x)),parts[0].position));
 else{
  pivots.push(pivot(model,'Vale_Core_Ring',a.coreRingSegments.map(x=>checkAnchor(model,x)),a.coreRingSegments[0].position));
  a.routeVisuals.forEach(x=>checkAnchor(model,x));a.beacons.forEach(x=>checkAnchor(model,x));checkAnchor(model,a.exitArch);
  for(const n of ['P_ValeBrokenPanel_debris_0','P_ValeBrokenPanel_debris_2','P_ValeBrokenPanel_debris_4']){
   const o=node(model,n);panels.push({o,p:o.position.clone(),q:o.quaternion.clone()});
  }
 }
 // Shared source materials untouched. New markers are strictly adapter-owned and disposed on rollback.
 const geometry=new T.SphereGeometry(.15,8,6),material=new T.MeshBasicMaterial({color:0xd1a35b});
 try{
  const positions=mission==='M07'?Object.values(a.ringGroups).map(x=>x[0].position.map((v,i)=>i===1?v+1.3:v)):a.routeCollision.map(x=>[x.position[0],x.bounds[1][1]+.25,x.position[2]]);
  positions.forEach((pos,i)=>{const m=new T.Mesh(geometry,material);m.name='Objective_Marker_'+i;m.position.set(...pos);root.add(m);markers.push(m);});
 }catch(e){geometry.dispose();material.dispose();throw e;}
 return {root,pivots,panels,markers,dispose(){root.removeFromParent();root.clear();geometry.dispose();material.dispose();}};
}
function render(state,view){
 if(state.mission==='M07'){
  view.pivots.forEach((p,i)=>{p.quaternion.setFromAxisAngle(zAxis,-state.puzzle.values[i]*Math.PI/12);});
  view.markers.forEach((m,i)=>{m.visible=state.puzzle.selected===i&&!state.puzzle.locked[i]&&state.stage==='align';});
 }else{
  view.pivots[0].quaternion.setFromAxisAngle(zAxis,state.core.filter(Boolean).length*Math.PI/12);
  view.panels.forEach(({o,p,q},i)=>{o.position.copy(p);o.quaternion.copy(q);if(state.blocked!==null){o.position.y+=.4+i*.13;o.quaternion.multiply(new T.Quaternion().setFromAxisAngle(zAxis,.12*(i+1)));}});
  view.markers.forEach((m,i)=>{m.visible=state.stage==='escape'&&i===state.route;});
 }
 view.root.updateMatrixWorld(true);
}
async function bounded(load,timeoutMs,signal){
 const ac=new AbortController();let timer,outerAbort;
 try{
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(Error('optional scene deadline'));ac.abort();},timeoutMs);
   outerAbort=()=>{reject(Error('optional scene cancelled'));ac.abort();};signal?.addEventListener('abort',outerAbort,{once:true});if(signal?.aborted)outerAbort();});
  return await Promise.race([Promise.resolve().then(()=>load(ac.signal)),deadline]);
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',outerAbort);}
}
/** Adapter is deliberately not an official game-phase authority.
 * acquireInput(callback) and acquireCamera(cameraHint) return idempotent unsubscribe
 * functions, and must throw before side effects if acquisition fails. Loader returns
 * immutable borrowed GLTF scene templates, owns their disposal/cache. */
export async function attachEncounter({mission,search='',phase,sourceCompleted=[],runId,scene,loadScene,anchors,timeoutMs=8000,signal,checkpoint=null,acquireInput=()=>()=>{},acquireCamera=()=>()=>{},onError=()=>{}}){
 if(!gate(mission,search,phase,sourceCompleted))return {active:false,reason:'flag_or_source_gate'};
 if(!scene?.isObject3D||typeof loadScene!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0)return {active:false,reason:'invalid_dependencies'};
 let view,releaseInput,releaseCamera,disposed=false,active=false,state,controller;
 const clean=()=>{if(disposed)return;disposed=true;active=false;for(const f of [releaseInput,releaseCamera,()=>view?.dispose()])try{f?.();}catch{}};
 const fail=e=>{clean();try{onError(e);}catch{}return {active:false,reason:String(e?.message??e)};};
 try{
  state=checkpoint?load(checkpoint):(mission==='M07'?createM07(runId):createM17(runId));
  if(state.mission!==mission||state.runId!==runId)throw Error('checkpoint identity mismatch');
  for(const id of sourceCompleted)state=dispatch(state,{type:'SOURCE_PHASE_DONE',id});
  if(state.stage==='source-wait')throw Error('checkpoint has not passed source gate');
  const map=MAPPING[mission];
  const [visual,collision]=await bounded(s=>Promise.all([loadScene(map.visual,s),loadScene(map.collision,s)]),timeoutMs,signal);
  if(signal?.aborted)throw Error('optional scene cancelled');
  view=build(mission,visual,collision,anchors);render(state,view);
  controller={get active(){return active;},root:view.root,proposal:map.proposal,phase:map.phase,
   status:()=>({snapshot:clone(state),hint:getHint(state),rewardAuthority:'stock-only',currencyDelta:0}),
   input(a){if(!active||!inputActions.has(a?.type))return false;try{state=dispatch(state,a);render(state,view);return true;}catch(e){fail(e);return false;}},
   tick(ms){if(!active)return false;try{state=dispatch(state,{type:'TICK',ms});render(state,view);return true;}catch(e){fail(e);return false;}},
   pause(){return controller.input({type:'PAUSE'});},resume(){return controller.input({type:'RESUME'});},reset(){return controller.input({type:'FAIL_RETRY'});},
   checkpoint(){return save(state);},diagnostics(){return clone(state.outbox);},ack(id){if(active)state=dispatch(state,{type:'ACK_EVENT',id});},
   detach:clean};
  releaseInput=acquireInput(a=>controller.input(a));if(typeof releaseInput!=='function')throw Error('input lease missing disposer');
  releaseCamera=acquireCamera({mission,proposal:map.proposal,root:view.root});if(typeof releaseCamera!=='function')throw Error('camera lease missing disposer');
  if(signal?.aborted)throw Error('optional scene cancelled');
  scene.add(view.root);active=true;return controller;
 }catch(e){return fail(e);}
}
