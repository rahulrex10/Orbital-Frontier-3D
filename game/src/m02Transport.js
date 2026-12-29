/** Exact, separately fingerprinted M02 v003 compressed pair. No renderer or physics changes.
 * Only existing reviewed art opt-in, real decoder present, and both assets parsed before use.
 * Any failure or deadline releases owned parsed objects and preserves the raw art path. */
import {M02_TRANSPORT_V003,readArtRecords} from './artRevision.js';
import {boundedOptionalLoad} from './optionalAssetLoad.js';
const safe=f=>{try{f();}catch{}};
function disposeDecoded(gltf){const resources=new Set();gltf?.scene?.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){resources.add(m);for(const t of Object.values(m))if(t?.isTexture)resources.add(t);}if(o.skeleton)resources.add(o.skeleton);});for(const r of resources)safe(()=>r.dispose?.());}
export async function tryM02Transport({search='',fetchAsset,loader,subtle=globalThis.crypto?.subtle,signal,timeoutMs=1500}={}){
 const q=new URLSearchParams(search);if(q.get('artV003')!=='1'||q.get('m02Transport')==='0'||signal?.aborted||!loader?.meshoptDecoder?.supported||!subtle)return null;
 let accepted=false,closed=false;const decoded=new Map();
 const abandon=()=>{if(closed||accepted)return;closed=true;for(const g of decoded.values())disposeDecoded(g);decoded.clear();};
 const result=await boundedOptionalLoad(async inner=>{
  const raw=await readArtRecords(M02_TRANSPORT_V003,{fetchAsset,subtle,signal,inner});
  await Promise.all([...raw].map(async([name,b])=>{
   if(closed||signal?.aborted||inner.aborted)throw Error('M02 transport cancelled');
   const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
   if(closed||signal?.aborted||inner.aborted){disposeDecoded(g);throw Error('late M02 transport decode');}
   if(!g?.scene?.isObject3D){disposeDecoded(g);throw Error('M02 transport scene missing');}
   decoded.set(name,g);
  }));
  if(closed||signal?.aborted||inner.aborted)throw Error('M02 transport cancelled');
  return {raw,decoded};
 },{timeoutMs,onFailure:abandon});
 if(!result||signal?.aborted){abandon();return null;}
 accepted=true;return {...result,release(){if(closed)return;accepted=false;abandon();}};
}
