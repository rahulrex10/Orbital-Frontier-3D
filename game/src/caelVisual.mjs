export const BASE='cb443892f4c947bdf0bbefca613dbf1e9610ee4e';
export const ASSET=Object.freeze({file:'jora_cael_character_base/cael_character_base.glb',sha256:'c29816d739af80e922acdf8ddb85ea84e72a761a24410b63e506f71e10443623',bytes:588880,bones:22,primitives:25,triangles:13830,sourceStockSha:'ad2d2b08ca4cc397405246bef59906424fc6854c017291cb598fd01177fffbd7'});
export const REQUIRED_PIVOTS=['CaelHead','CaelArmL','CaelArmR','CaelWristL','CaelWristR'];
const active=new WeakMap();
function collect(root){const out=new Set();root?.traverse(o=>{if(o.geometry)out.add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){out.add(m);for(const v of Object.values(m))if(v?.isTexture)out.add(v);}if(o.isSkinnedMesh&&o.skeleton)out.add(o.skeleton);});return out;}
function dispose(rs){for(const r of rs)try{r.dispose?.();}catch{}rs.clear();}
const exact=(r,n)=>r.getObjectsByProperty('name',n).length===1;
export async function loadCaelVisual({fetchAsset,loader,subtle=globalThis.crypto?.subtle,timeoutMs=12000,signal}){
 if(!subtle||typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('Invalid loader');
 const ctrl=new AbortController();let expired=false,timer;
 const abort=()=>ctrl.abort();if(signal?.aborted)ctrl.abort();signal?.addEventListener('abort',abort,{once:true});
 async function parse(){
  const raw=await fetchAsset(ASSET.file,ctrl.signal);if(ctrl.signal.aborted)throw Error('cancelled');
  const b=raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
  if(!b||b.byteLength!==ASSET.bytes)throw Error('Cael bytes mismatch');const hash=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!==ASSET.sha256)throw Error('Cael hash mismatch');if(ctrl.signal.aborted)throw Error('cancelled');
  const data=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  if(expired||ctrl.signal.aborted){dispose(collect(data.scene));throw Error('expired parse');}return data;
 }
 let parsed;try{parsed=await Promise.race([parse(),new Promise((_,rej)=>{timer=setTimeout(()=>{expired=true;ctrl.abort();rej(Error('Cael load timeout'));},timeoutMs);})]);}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 const root=parsed.scene,rs=collect(root);let valid=true,primitives=0,triangles=0,bones=new Set();
 root?.traverse(o=>{if(o.isBone)bones.add(o.name);if(o.isMesh){valid&&=!!o.isSkinnedMesh;primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.skeleton?.bones.length!==ASSET.bones)valid=false;}});
 const idle=parsed.animations?.find(x=>x.name==='Idle');
 if(!valid||bones.size!==ASSET.bones||primitives!==ASSET.primitives||triangles!==ASSET.triangles||!idle||Math.abs(idle.duration-2.0333333)>.001||idle.tracks.length!==66){dispose(rs);throw Error('Cael rig/Idle contract mismatch');}
 // PropertyBinding target verification, no retargeted stock clips.
 for(const tr of idle.tracks){const n=tr.name.split('.')[0];if(!bones.has(n)||!exact(root,n)){dispose(rs);throw Error('Cael Idle track target mismatch '+n);}}
 let released=false,refs=0;
 return {root,idle,stats:{bones:bones.size,primitives,triangles},get ready(){return !released;},retain(){if(released)throw Error('bundle closed');refs++;},release(){refs--;if(released&&refs===0)dispose(rs);},dispose(){released=true;if(refs===0)dispose(rs);}};
}
export function canAttach({query='',state,role,stockGuest,scene,runToken,receipt,bundle}){
 return new URLSearchParams(query).get('caelVisualLab')==='1'&&state==='cutscene'&&role==='CAEL'&&bundle?.ready===true&&stockGuest?.name==='Cael'&&stockGuest.parent===scene&&typeof runToken==='string'&&runToken.length>0&&receipt?.hostAccepted===true&&receipt?.base===BASE&&receipt?.runToken===runToken&&receipt?.stockAssetSha===ASSET.sourceStockSha&&REQUIRED_PIVOTS.every(n=>exact(stockGuest,n))&&!active.has(stockGuest);
}
export function attachCaelVisual(args,{THREE:T,cloneSkeleton}){
 if(!canAttach(args)||typeof cloneSkeleton!=='function')return null;
 const {stockGuest:stock,bundle,runToken}=args;
 let model,mixer,action,visibility=[],retained=false,closed=false;
 const close=()=>{if(closed)return;closed=true;
  try{action?.stop();if(mixer&&model){mixer.stopAllAction();mixer.uncacheRoot(model);}}catch{}
  try{if(model){model.removeFromParent();const ss=new Set();model.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)ss.add(o.skeleton);});dispose(ss);}}catch{}
  finally{for(const [node,value] of visibility)try{node.visible=value;}catch{}visibility=[];active.delete(stock);if(retained)try{bundle.release();}catch{}}
 };
 try{
  bundle.retain();retained=true;const candidate=cloneSkeleton(bundle.root);
  if(candidate===bundle.root)throw Error('Independent skeleton clone required');
  const originals=new Set();bundle.root.traverse(o=>{if(o.isSkinnedMesh)originals.add(o.skeleton);});
  let skinned=0;candidate.traverse(o=>{if(o.isSkinnedMesh){if(originals.has(o.skeleton))throw Error('Shared skeleton clone');skinned++;}});if(skinned!==ASSET.primitives)throw Error('Clone lost skin');
  model=candidate;
  // Both stock and new character authored Blender +Y forward -> glTF -Z forward.
  // Normalize only to the measured unstyled stock Cael height; preserve logical stock root/placement.
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);const h=bounds.max.y-bounds.min.y;
  if(Math.abs(h-1.8535306069)>.005||Math.abs(bounds.min.x+bounds.max.x)>.01)throw Error('Unexpected Cael authored bounds');
  const scale=1.9405/h;model.scale.setScalar(scale);model.position.y=.0015-bounds.min.y*scale;
  model.name='CaelVisualOverlay_v001';model.rotation.y=0;
  mixer=new T.AnimationMixer(model);action=mixer.clipAction(bundle.idle);action.play();
  stock.traverse(o=>{if(o.isMesh)visibility.push([o,o.visible]);});
  // Hide only old mesh nodes; leave every stock procedural joint and actor transform in place.
  for(const [o] of visibility)o.visible=false;
  stock.add(model);active.set(stock,model);
  return {model,stats:bundle.stats,update(dt,{state,runToken:token,guest}={}){
   if(closed)return false;if(state!=='cutscene'||token!==runToken||guest!==stock||stock.parent!==args.scene){close();return false;}
   if(!Number.isFinite(dt)||dt<0||dt>.25)return false;
   try{mixer.update(dt);return true;}catch(e){close();return false;}
  },close,get closed(){return closed;}};
 }catch(e){close();return null;}
}
