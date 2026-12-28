/* Optional one-time boot selection of verified redesign on the existing Vanguard procedural rig.
   No runtime hot-swap: stock equipPilot creates long-lived effects and reparented parts. */
export const VERRIN_VISUAL_FLAG='verrinV002';
export const VERRIN_BASE_SHA256='29f8306ad0eba3422e9dd7b7489b0a39f4182404496ff3704024b64911591924';
export const VERRIN_BASE_BYTES=4777376;
export const VANGUARD_STOCK_SHA256='ec50d15bd650d8b50a601ef430a7c553e07f79e996da8825dce088dfe877e48b';
const expected=['FlightSuit','Mantle','Sunbreak','Unmasked','Helmet','Crown','Sidearm','Sabre'];
const finite=(a)=>a.every(Number.isFinite);
export function useVerrinV002(search){return new URLSearchParams(search).get(VERRIN_VISUAL_FLAG)==='1';}
function skin(root){const ss=[];root.traverse(o=>{if(o.isSkinnedMesh)ss.push(o);});if(!ss.length)throw Error('missing skinned meshes');return ss;}
function vec(o){return [...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()];}
function close(a,b,tol=1e-7){return a.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b[i])&&Math.abs(x-b[i])<=tol);}
export function compareVanguardRigs(stock,candidate){
 const as=skin(stock),bs=skin(candidate);if(as.length!==bs.length)throw Error('skin part count differs');
 const a=as[0].skeleton,b=bs[0].skeleton;if(a.bones.length!==59||b.bones.length!==59)throw Error('59-bone contract required');
 for(let i=0;i<59;i++){let x=a.bones[i],y=b.bones[i];if(x.name!==y.name||x.parent?.name!==y.parent?.name||!close(vec(x),vec(y))||!close(a.boneInverses[i].elements,b.boneInverses[i].elements))throw Error('bone contract differs '+x.name);}
 for(const p of expected){
  const ax=stock.getObjectsByProperty('name',p),bx=candidate.getObjectsByProperty('name',p);
  if(ax.length!==1||bx.length!==1||ax[0].parent?.name!==bx[0].parent?.name||!close(vec(ax[0]),vec(bx[0])))throw Error('part/socket parent differs '+p);
 }
 const byName=new Map(as.map(m=>[m.name,m]));let verts=0,sourceTriangles=0,candidateTriangles=0,sourceVertices=0,changedWeightLayouts=[];
 for(const y of bs){
  const x=byName.get(y.name);if(!x)throw Error('skinned part changed '+y.name);
  if(!close(x.bindMatrix.elements,y.bindMatrix.elements)||!close(x.bindMatrixInverse.elements,y.bindMatrixInverse.elements))throw Error('mesh bind changed '+y.name);
  const ga=x.geometry,gb=y.geometry,ai=ga.attributes.skinIndex,aw=ga.attributes.skinWeight,bi=gb.attributes.skinIndex,bw=gb.attributes.skinWeight;
  if(!ai||!aw||!bi||!bw||bi.count!==gb.attributes.position.count||bw.count!==bi.count||bi.itemSize!==4||bw.itemSize!==4)throw Error('candidate weights invalid '+y.name);
  // Stock visual topology/material split may differ. Require valid candidate weights, not impossible byte-for-byte stock mesh identity.
  for(let i=0;i<bi.count;i++){let sum=0;for(let c=0;c<4;c++){const j=bi.getComponent(i,c),w=bw.getComponent(i,c);if(!Number.isInteger(j)||j<0||j>=59||!Number.isFinite(w)||w<0||w>1.000001)throw Error('candidate skin weight/joint invalid '+y.name);sum+=w;}if(Math.abs(sum-1)>.001)throw Error('candidate weights not normalized '+y.name);}
  let same=ai.count===bi.count&&aw.count===bw.count;
  if(same)for(let i=0;i<bi.count&&same;i++)for(let c=0;c<4;c++)if(ai.getComponent(i,c)!==bi.getComponent(i,c)||Math.abs(aw.getComponent(i,c)-bw.getComponent(i,c))>1e-7){same=false;break;}
  if(!same)changedWeightLayouts.push({part:y.name,stockVertices:ai.count,candidateVertices:bi.count});
  sourceVertices+=ga.attributes.position.count;
  verts+=gb.attributes.position.count;sourceTriangles+=(ga.index?.count??ga.attributes.position.count)/3;candidateTriangles+=(gb.index?.count??gb.attributes.position.count)/3;
 }
 return {jointCount:59,skinPrimitives:bs.length,skinVertices:verts,sourceVertices,changedWeightLayouts,sourceSkinnedTriangles:sourceTriangles,candidateSkinnedTriangles:candidateTriangles,parts:expected.slice()};
}
function asBytes(raw){if(raw instanceof ArrayBuffer)return new Uint8Array(raw);if(ArrayBuffer.isView(raw))return new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);throw Error('Expected binary candidate');}
export async function verifyVerrinBase(raw,subtle=globalThis.crypto?.subtle){
 const b=asBytes(raw);if(b.byteLength!==VERRIN_BASE_BYTES||!subtle)throw Error('Verrin size/SHA capability mismatch');
 const digest=await subtle.digest('SHA-256',b),hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==VERRIN_BASE_SHA256)throw Error('Verrin candidate SHA mismatch');return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
async function fetchTimed(fn,timeoutMs){
 if(!Number.isFinite(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw Error('invalid timeout');const c=new AbortController();let t;
 try{return await Promise.race([Promise.resolve().then(()=>fn('Verrin_v002_Base.glb',c.signal)),new Promise((_,rej)=>{t=setTimeout(()=>{c.abort();rej(Error('Verrin visual timeout'));},timeoutMs);})]);}finally{clearTimeout(t);}
}
/* Use stock loader result from the already-approved stock model. Do not re-run equipPilot on an attached rig.
   Candidate model contains zero animation clips; actual stock equipPilot owns all procedural motion.
   Optional preview actions separately tested against the unchanged rig, not fed to the game. */
export async function selectVerrinVisual({search,stock,fetchAsset,loader,timeoutMs=12000,subtle=globalThis.crypto?.subtle,onWarn=()=>{},signal}){
 if(!stock?.scene?.isObject3D)throw Error('stock Vanguard GLTF required');
 if(!useVerrinV002(search))return {gltf:stock,mode:'stock',reason:'default off'};
 let candidate=null;
 try{
  if(typeof fetchAsset!=='function'||typeof loader?.parseAsync!=='function')throw Error('missing candidate loader');
  const data=await verifyVerrinBase(await fetchTimed(fetchAsset,timeoutMs),subtle);if(signal?.aborted)throw Error('Verrin visual cancelled');candidate=await loader.parseAsync(data,'');if(signal?.aborted)throw Error('Verrin visual decode expired');
  if(candidate.animations?.length!==0)throw Error('expected static base');
  const contract=compareVanguardRigs(stock.scene,candidate.scene);
  return {gltf:candidate,mode:'v002-compatible-base',contract};
 }catch(e){
  if(candidate?.scene)disposeVerrinDetached(candidate.scene);
  try{onWarn(e);}catch(_){}
  return {gltf:stock,mode:'stock',reason:String(e?.message??e)};
 }
}
/* Only for detached *owned* rejected input. Never dispose original stock or shared renderer resources. */
export function disposeVerrinDetached(root){
 if(root.parent)throw Error('refuse to dispose attached character');
 const g=new Set(),m=new Set(),t=new Set(),s=new Set();
 root.traverse(o=>{if(o.isMesh){g.add(o.geometry);for(const a of [o.material].flat())if(a){m.add(a);for(const v of Object.values(a))if(v?.isTexture)t.add(v);}if(o.skeleton)s.add(o.skeleton);}});
 for(const x of g)x?.dispose();for(const x of m)x.dispose();for(const x of s)x.dispose();for(const x of t){x.dispose();x.source?.data?.close?.();}
 return {geometries:g.size,materials:m.size,textures:t.size,skeletons:s.size};
}
