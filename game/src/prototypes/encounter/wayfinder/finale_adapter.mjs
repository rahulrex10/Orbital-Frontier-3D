import * as T from 'three';
import {clone as skeletonClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {SOURCE,CHANNELS,createM18,dispatch,getHint,save,load} from './story_state.mjs';
export const GATE=Object.freeze({flag:'m18Finale',phase:'M18.C02',sourceBossPhase:'M18.C03',proposal:SOURCE.M18.proposed,sourceRequired:SOURCE.M18.phases.slice(0,2)});
export const ASSETS=['m18_wayfinder_scene.glb','m18_wayfinder_collisions.glb','Harmonic_Sovereign_Base.glb','GliderChild_base_v001.glb','m02_sunstone_modular_kit.glb'];
const actions=new Set(['ADJUST_CHANNEL','ASSIST_CHANNEL','LOCK_CHANNEL','RELEASE_VOICES','VIEW_GLIDER','SKIP_EPILOGUE','FREE_DEPARTURE','FAIL_RETRY','PAUSE','RESUME']);
const clone=x=>JSON.parse(JSON.stringify(x)),v=a=>new T.Vector3(...a);
const normal=new T.Vector3(0,0,1);
function node(root,name){let matches=root.getObjectsByProperty('name',name);if(matches.length!==1)throw Error('expected unique node '+name);return matches[0];}
function check(root,a){let n=node(root,a.name);if(n.getWorldPosition(new T.Vector3()).distanceTo(v(a.position))>.025)throw Error('anchor mismatch '+a.name);return n;}
function at(path,index,x){let b=path[index].bounds,pos=path[index].position;if(x<b[0][0]+.3||x>b[1][0]-.3)throw Error('outside checked ledge');return [x,b[1][1],pos[2]];}
const safe=f=>{try{f();}catch{}};
function actor(g,record,name,pos){
 if(!g?.scene?.isObject3D||!Array.isArray(g.animations))throw Error('invalid actor template');
 // Validate the pin's real source clip/rig before allocating any clone skeletons.
 const clip=g.animations.find(x=>x.name===record.clip);if(!clip)throw Error('actor clip missing '+name);
 const borrowed=new Set(),sourceNodes=new Set(),sourceBones=new Set();let sourceSkins=0;
 g.scene.traverse(o=>sourceNodes.add(o));g.scene.traverse(o=>{if(o.isSkinnedMesh){sourceSkins++;const sk=o.skeleton;if(!sk?.bones?.length||sk.bones.some(b=>!sourceNodes.has(b)))throw Error('actor source rig invalid '+name);borrowed.add(sk);sk.bones.forEach(b=>sourceBones.add(b));}});
 if(sourceBones.size!==record.bones||sourceSkins!==record.skinnedPrimitives)throw Error('actor source rig mismatch '+name);
 const a=skeletonClone(g.scene);const owned=new Set(),x={a,mix:null,clip,owned};
 // Register every distinct clone skeleton before validating or constructing a mixer.
 a.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&!borrowed.has(o.skeleton))owned.add(o.skeleton);});
 try{a.name=name;a.position.set(...pos);const boneSet=new Set();let skinned=0;a.traverse(o=>{if(o.isSkinnedMesh){skinned++;if(!owned.has(o.skeleton))throw Error('actor borrowed skeleton '+name);o.skeleton.bones.forEach(b=>boneSet.add(b));}});
 if(boneSet.size!==record.bones||skinned!==record.skinnedPrimitives)throw Error('actor rig mismatch '+name);
 x.mix=new T.AnimationMixer(a);x.mix.clipAction(clip).play();return x;
 }catch(e){releaseActor(x);throw e;}
}
function releaseActor(x){if(!x)return;safe(()=>x.mix?.stopAllAction());safe(()=>x.mix?.uncacheRoot(x.a));safe(()=>x.a.removeFromParent());for(const s of x.owned)safe(()=>s.dispose());x.owned.clear();}
function construct(assets,anchors){
 const [w,c,s,k,gl]=assets,a=anchors.M18;const root=new T.Group();root.name='M18_PROPOSED_FINALE';
 const vis=w.scene.clone(true),collision=c.scene.clone(true);root.add(vis);vis.updateMatrixWorld(true);collision.updateMatrixWorld(true);
 a.referenceColliderPath.forEach(x=>check(collision,x));check(collision,a.gateCollider);
 const sectors=new Map(a.gateVisuals.map(x=>[x.name,check(vis,x)]));
 const pivots=CHANNELS.map(name=>{const p=new T.Group();p.name='Channel_'+name;p.position.copy(vis.worldToLocal(v(a.gateVisuals[0].position)));vis.add(p);p.updateMatrixWorld(true);for(const n of a.visualChannelAnchorGroups[name])p.attach(sectors.get(n));return p;});
 let guardian,child,geo,mat;
 try{
 guardian=actor(s,a.sovereign,'Proposed_Harmonic_Sovereign',at(a.referenceColliderPath,3,-.9));child=actor(k,a.child,'Proposed_Glider_Child',at(a.referenceColliderPath,1,.9));
 root.add(guardian.a,child.a);child.a.visible=false;
 gl.scene.updateMatrixWorld(true);const src=node(gl.scene,a.glider.name);if(src.getWorldPosition(new T.Vector3()).distanceTo(v(a.glider.position))>.025)throw Error('glider source mismatch');
 const prop=src.clone(true);prop.name='Epilogue_Paper_Glider';prop.position.set(.75,1.6,9.1);prop.visible=false;root.add(prop);
 geo=new T.SphereGeometry(.13,8,6);mat=new T.MeshBasicMaterial({color:0xd4af6c});const markers=[];
 for(let i=0;i<3;i++){const m=new T.Mesh(geo,mat);m.name='Channel_Cue_'+CHANNELS[i];m.position.set(...at(a.referenceColliderPath,2,-.9+.9*i));m.position.y+=.25;root.add(m);markers.push(m);}
 return {root,vis,collision,pivots,guardian,child,prop,markers,release(){safe(()=>root.removeFromParent());for(const x of [guardian,child])releaseActor(x);safe(()=>root.clear());safe(()=>geo.dispose());safe(()=>mat.dispose());}};
 }catch(e){releaseActor(guardian);releaseActor(child);safe(()=>root.clear());safe(()=>geo?.dispose());safe(()=>mat?.dispose());throw e;}
}
function render(s,view,nonlethal=false){
 view.pivots.forEach((p,i)=>{p.quaternion.setFromAxisAngle(normal,-(s.channels.values[i]-(i===0?0:i===1?2:5))*Math.PI/180*4);p.position.z=-7+(s.channels.locked[i] ? .08*(i+1) : 0);});
 view.markers.forEach((m,i)=>m.visible=s.stage==='resonance'&&!s.channels.locked[i]);view.guardian.a.visible=['resonance','release','epilogue','departure','complete'].includes(s.stage);
 view.child.a.visible=s.stage==='epilogue'||s.epilogue==='viewed';view.prop.visible=view.child.a.visible;
 view.prop.position.set(.75+Math.min(1,s.stageMs/1000)*.4,1.6+Math.sin(Math.min(1,s.stageMs/1000)*Math.PI)*.2,9.1);
 view.guardian.mix.setTime(nonlethal&&s.voicesReleased?0:s.elapsedMs/1000 % view.guardian.clip.duration);view.child.mix.setTime(s.elapsedMs/1000 % view.child.clip.duration);view.root.updateMatrixWorld(true);
}
async function bounded(f,ms,signal){let t,abort;const ac=new AbortController();try{return await Promise.race([Promise.resolve().then(()=>f(ac.signal)),new Promise((_,reject)=>{abort=()=>{reject(Error('finale cancelled'));ac.abort();};signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();t=setTimeout(()=>{reject(Error('finale deadline'));ac.abort();},ms);})]);}finally{clearTimeout(t);signal?.removeEventListener('abort',abort);}}
/** Caller must prove actual ordered source terrace/gate completion; source Hollow Warden
 * stays a separate stock phase. This is a proposal scene in an isolated host, not
 * source phase replacement or defeat. Caller-owned source fallback is never altered. */
export async function attachFinale({search='',phase,sourceCompleted=[],runId,nonlethal=false,choiceFlags=[],scene,loadAsset,anchors,timeoutMs=8000,signal,checkpoint=null,acquireInput=()=>()=>{},acquireCamera=()=>()=>{},onError=()=>{}}){
 if(new URLSearchParams(search).get(GATE.flag)!=='1'||phase!==GATE.phase||JSON.stringify(sourceCompleted)!==JSON.stringify(GATE.sourceRequired))return {active:false,reason:'flag_or_source_gate',fallback:GATE.sourceBossPhase};
 if(!scene?.isObject3D||typeof loadAsset!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0)return {active:false,reason:'invalid_dependencies',fallback:GATE.sourceBossPhase};
 let state,view,releaseInput,releaseCamera,active=false,disposed=false,controller;
 const detach=()=>{if(disposed)return;disposed=true;active=false;for(const f of [releaseInput,releaseCamera,()=>view?.release()])try{f?.();}catch{}};
 const fail=e=>{detach();try{onError(e);}catch{}return {active:false,reason:String(e?.message??e),fallback:GATE.sourceBossPhase};};
 try{
  state=checkpoint?load(checkpoint):createM18(runId,choiceFlags);if(state.mission!=='M18'||state.runId!==runId)throw Error('checkpoint identity mismatch');
  for(const id of sourceCompleted)state=dispatch(state,{type:'SOURCE_PHASE_DONE',id});if(state.stage==='source-wait')throw Error('checkpoint source gate closed');
  const assets=await bounded(s=>Promise.all(ASSETS.map(n=>loadAsset(n,s))),timeoutMs,signal);
  if(signal?.aborted)throw Error('finale cancelled');view=construct(assets,anchors);render(state,view,nonlethal);
  controller={get active(){return active;},root:view.root,surfaceRoots:()=>({visual:view.vis,collision:view.collision}),proposal:GATE.proposal,sourceFallback:GATE.sourceBossPhase,
   status:()=>({snapshot:clone(state),hints:CHANNELS.map((_,i)=>getHint(state,i)),sourceBossPreserved:true,currencyDelta:0}),
   input(a){if(!active||!actions.has(a?.type))return false;try{state=dispatch(state,a);render(state,view,nonlethal);return true;}catch(e){fail(e);return false;}},
   tick(ms){if(!active)return false;try{state=dispatch(state,{type:'TICK',ms});render(state,view,nonlethal);return true;}catch(e){fail(e);return false;}},
   pause(){return controller.input({type:'PAUSE'});},resume(){return controller.input({type:'RESUME'});},reset(){return controller.input({type:'FAIL_RETRY'});},checkpoint:()=>save(state),diagnostics:()=>clone(state.outbox),ack:id=>{if(active)state=dispatch(state,{type:'ACK_EVENT',id});},detach};
  releaseInput=acquireInput(a=>controller.input(a));if(typeof releaseInput!=='function')throw Error('input lease missing cleanup');
  releaseCamera=acquireCamera({root:view.root,proposal:GATE.proposal});if(typeof releaseCamera!=='function')throw Error('camera lease missing cleanup');
  if(signal?.aborted)throw Error('finale cancelled');scene.add(view.root);active=true;return controller;
 }catch(e){return fail(e);}
}
