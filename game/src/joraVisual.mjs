import {EXPRESSION_ASSET,bindQuietExpression} from './jora-expression-runtime.mjs';
export const BASE='cb443892f4c947bdf0bbefca613dbf1e9610ee4e';
export const ASSET=Object.freeze({file:'jora_character_v002/jora_character_base.glb',sha256:'5ec353170282c6c501f555b178d33aa4f085539a9b382dada4832f06d919c752',bytes:666152,bones:22,primitives:20,triangles:18570,sourceStockSha:'ad2d2b08ca4cc397405246bef59906424fc6854c017291cb598fd01177fffbd7'});
export const HUMAN_V004=Object.freeze({...ASSET,file:'Jora_v004_Base.glb',sha256:'3f46ea8225b27c3a59c72b3fc2727f498dee44fb0433db7927c560e60023d988',bytes:682460,triangles:19426});
export const JORA_EXPRESSION=Object.freeze({...HUMAN_V004,...EXPRESSION_ASSET});
export async function selectJoraVisual({preferV004=false,preferExpression=false,expressionTimeoutMs=1400,revisionTimeoutMs=2500,...options}){
 if(preferV004&&preferExpression){try{return await loadJoraVisual({...options,timeoutMs:expressionTimeoutMs,revision:'expression'});}catch(error){if(options.signal?.aborted)throw error;}}
 if(preferV004){try{return await loadJoraVisual({...options,timeoutMs:revisionTimeoutMs,revision:'v004'});}catch(error){if(options.signal?.aborted)throw error;}}
 return loadJoraVisual(options);
}
export const REQUIRED_PIVOTS=['JoraHead','JoraArmL','JoraArmR','JoraWristL','JoraWristR'];
const active=new WeakMap();
function collect(root){const out=new Set();root?.traverse(o=>{if(o.geometry)out.add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){out.add(m);for(const v of Object.values(m))if(v?.isTexture)out.add(v);}if(o.isSkinnedMesh&&o.skeleton)out.add(o.skeleton);});return out;}
function dispose(rs){for(const r of rs)try{r.dispose?.();}catch{}rs.clear();}
const exact=(r,n)=>r.getObjectsByProperty('name',n).length===1;
export async function loadJoraVisual({fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=12000,signal,revision='v002'}){
 const asset=revision==='expression'?JORA_EXPRESSION:revision==='v004'?HUMAN_V004:ASSET;
 if(!subtle||typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('Invalid loader');
 const ctrl=new AbortController();let expired=false,timer;
 const abort=()=>ctrl.abort();if(signal?.aborted)ctrl.abort();signal?.addEventListener('abort',abort,{once:true});
 async function parse(){
  const raw=await fetchAsset(asset.file,ctrl.signal);if(ctrl.signal.aborted)throw Error('cancelled');
  const b=raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
  if(!b||b.byteLength!==asset.bytes)throw Error('Jora bytes mismatch');const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!==asset.sha256)throw Error('Jora hash mismatch');if(ctrl.signal.aborted)throw Error('cancelled');
  const data=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  if(expired||ctrl.signal.aborted){dispose(collect(data.scene));throw Error('expired parse');}return data;
 }
 let parsed;try{parsed=await Promise.race([parse(),new Promise((_,rej)=>{timer=setTimeout(()=>{expired=true;ctrl.abort();rej(Error('Jora load timeout'));},timeoutMs);})]);}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 const root=parsed.scene,rs=collect(root);let valid=true,primitives=0,triangles=0,bones=new Set();
 root?.traverse(o=>{if(o.isBone)bones.add(o.name);if(o.isMesh){valid&&=!!o.isSkinnedMesh;primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.skeleton?.bones.length!==asset.bones)valid=false;}});
 const idle=parsed.animations?.find(x=>x.name==='Idle');
 if(asset===JORA_EXPRESSION){root?.traverse(o=>{if(o.isSkinnedMesh){if(!o.morphTargetInfluences||o.morphTargetInfluences.length!==3||!EXPRESSION_ASSET.morphNames.every((n,i)=>o.morphTargetDictionary?.[n]===i)||o.morphTargetInfluences.some(v=>v!==0)||o.geometry?.morphAttributes?.position?.length!==3)valid=false;}});}
 if(!valid||bones.size!==asset.bones||primitives!==asset.primitives||triangles!==asset.triangles||!idle||Math.abs(idle.duration-2.0333333)>.001||idle.tracks.length!==66){dispose(rs);throw Error('Jora rig/Idle contract mismatch');}
 // PropertyBinding target verification, no retargeted stock clips.
 for(const tr of idle.tracks){const n=tr.name.split('.')[0];if(!bones.has(n)||!exact(root,n)){dispose(rs);throw Error('Jora Idle track target mismatch '+n);}}
 let released=false,refs=0;
 return {root,idle,revision:asset===JORA_EXPRESSION?'expression':asset===HUMAN_V004?'v004':'v002',assetSha:asset.sha256,stats:{bones:bones.size,primitives,triangles},get ready(){return !released;},retain(){if(released)throw Error('bundle closed');refs++;},release(){refs--;if(released&&refs===0)dispose(rs);},dispose(){released=true;if(refs===0)dispose(rs);}};
}
export function canAttach({query='',state,role,stockGuest,scene,runToken,receipt,bundle}){
 const flags=new URLSearchParams(query);
 if(bundle?.revision==='expression'&&(flags.get('joraQuietExpression')!=='1'||flags.get('joraHumanV004')!=='1'||bundle.assetSha!==JORA_EXPRESSION.sha256))return false;
 return flags.get('joraVisualLab')==='1'&&state==='cutscene'&&role==='JORA'&&bundle?.ready===true&&stockGuest?.name==='Jora'&&stockGuest.parent===scene&&typeof runToken==='string'&&runToken.length>0&&receipt?.hostAccepted===true&&receipt?.base===BASE&&receipt?.runToken===runToken&&receipt?.stockAssetSha===ASSET.sourceStockSha&&REQUIRED_PIVOTS.every(n=>exact(stockGuest,n))&&!active.has(stockGuest);
}
export function attachJoraVisual(args,{THREE:T,cloneSkeleton}){
 if(!canAttach(args)||typeof cloneSkeleton!=='function')return null;
 const {stockGuest:stock,bundle,runToken}=args;
 let model,mixer,action,expression,visibility=[],retained=false,closed=false;
 const close=()=>{if(closed)return;closed=true;
  try{expression?.close();}catch{}
  try{action?.stop();if(mixer&&model){mixer.stopAllAction();mixer.uncacheRoot(model);}}catch{}
  try{if(model){model.removeFromParent();const ss=new Set();model.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)ss.add(o.skeleton);});dispose(ss);}}catch{}
  finally{for(const [node,value] of visibility)try{node.visible=value;}catch{}visibility=[];active.delete(stock);if(retained)try{bundle.release();}catch{}}

 };
 try{
  bundle.retain();retained=true;const candidate=cloneSkeleton(bundle.root);
  if(candidate===bundle.root)throw Error('Independent skeleton clone required');
  const originals=new Set(),borrowedInfluences=new Set();bundle.root.traverse(o=>{if(o.isSkinnedMesh){originals.add(o.skeleton);if(o.morphTargetInfluences)borrowedInfluences.add(o.morphTargetInfluences);}});
  let skinned=0,shared=false;const ownedCloneSkeletons=new Set();candidate.traverse(o=>{if(o.isSkinnedMesh){if(originals.has(o.skeleton))shared=true;else if(o.skeleton)ownedCloneSkeletons.add(o.skeleton);if(o.morphTargetInfluences&&borrowedInfluences.has(o.morphTargetInfluences))shared=true;skinned++;}});
  if(shared||skinned!==ASSET.primitives){dispose(ownedCloneSkeletons);throw Error(shared?'Shared skeleton or expression clone':'Clone lost skin');}
  model=candidate;
  // Both stock and new character authored Blender +Y forward -> glTF -Z forward.
  // Normalize only to the measured unstyled stock Jora height; preserve logical stock root/placement.
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);const h=bounds.max.y-bounds.min.y;
  if(Math.abs(h-1.73400688)>.005||Math.abs(bounds.min.x+bounds.max.x)>.01)throw Error('Unexpected Jora authored bounds');
  const scale=1.98/h;model.scale.setScalar(scale);model.position.y=.0015-bounds.min.y*scale;
  model.name='JoraVisualOverlay_'+(bundle.revision==='expression'?'expression':bundle.revision==='v004'?'v004':'v002');model.rotation.y=0;
  if(bundle.revision==='expression'){expression=bindQuietExpression(model,bundle.assetSha,{lineIndex:args.lineIndex});if(!expression)throw Error('Jora expression clone contract mismatch');}
  mixer=new T.AnimationMixer(model);action=mixer.clipAction(bundle.idle);action.play();
  stock.traverse(o=>{if(o.isMesh)visibility.push([o,o.visible]);});
  // Hide only old mesh nodes; leave every stock procedural joint and actor transform in place.
  for(const [o] of visibility)o.visible=false;
  stock.add(model);active.set(stock,model);
  return {model,stats:bundle.stats,update(dt,{state,runToken:token,guest,reducedMotion=false,hidden=false}={}){
   if(closed)return false;if(state!=='cutscene'||token!==runToken||guest!==stock||stock.parent!==args.scene){close();return false;}
   if(!Number.isFinite(dt)||dt<0||dt>.25)return false;
   try{mixer.update(dt);if(expression)expression.update(dt,{active:args.receipt?.directDialogue===true&&!reducedMotion&&!hidden});return true;}catch(e){close();return false;}
  },close,get closed(){return closed;}};
 }catch(e){close();return null;}
}
