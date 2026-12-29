import {compareVanguardRigs} from './verrinVisual.js';
export const HUMAN_ASSETS=Object.freeze({
 base:Object.freeze({name:'Verrin_v003_Base.glb',bytes:4503332,sha256:'815eab07911de0f4b0550f96e50eb7944f0b816cfe4ea906dd878d08c5e4f365'}),
 pose:Object.freeze({name:'Verrin_v003_PosePreview.glb',bytes:4691664,sha256:'2738b025b0655a66f87cf569b3ccf6288517aa5c5d0238e12e55e7e018635d24'}),
 motion:Object.freeze({name:'Verrin_v003_Visual_Locomotion_v004.glb',bytes:4893536,sha256:'c07832e071ba27a1248d2fb6069ec70b69e4d1a7fd616726e8dcaa4e7a62b94c'})
});
export async function verifyHumanAsset(kind,raw,subtle=globalThis.crypto?.subtle){
 const p=HUMAN_ASSETS[kind],b=raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
 if(!p||!b||b.byteLength!==p.bytes||!subtle)throw Error('Human Verrin asset size '+kind);
 const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 if(h!==p.sha256)throw Error('Human Verrin asset SHA '+kind);return b;
}
export const skipSeparateHumanActor=(active,heroModel)=>active&&!!(heroModel?.skinUpdate||heroModel?.removeSkin);
function disposeOwned(gltf){const resources=new Set();gltf?.scene?.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.skeleton)resources.add(o.skeleton);for(const m of [o.material].flat().filter(Boolean)){resources.add(m);for(const t of Object.values(m))if(t?.isTexture)resources.add(t);}});for(const r of resources)try{r.dispose?.();}catch{}}
export async function selectHumanFamily({search='',stock,fetchAsset,loader,signal,timeoutMs=6500,subtle=globalThis.crypto?.subtle}={}){
 if(new URLSearchParams(search).get('verrinHuman')!=='1'||!stock?.scene||signal?.aborted)return null;
 let rejected=false,accepted=false,parsed=null,timer;const ac=new AbortController();
 const cancel=()=>{rejected=true;ac.abort();};signal?.addEventListener('abort',cancel,{once:true});
 const dispose=()=>{if(parsed?.scene&&!accepted){disposeOwned(parsed);parsed=null;}};
 try{
  const work=(async()=>{
   for(const kind of ['pose','motion']){await verifyHumanAsset(kind,await fetchAsset(HUMAN_ASSETS[kind].name,ac.signal),subtle);if(rejected||signal?.aborted)throw Error('Human family cancelled');}
   const data=await verifyHumanAsset('base',await fetchAsset(HUMAN_ASSETS.base.name,ac.signal),subtle);
   if(rejected||signal?.aborted)throw Error('Human family cancelled');
   parsed=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
   if(rejected||signal?.aborted){dispose();throw Error('Human base decode expired');}
   if(parsed.animations?.length!==0)throw Error('Human family requires static source base');
   return {gltf:parsed,contract:compareVanguardRigs(stock.scene,parsed.scene)};
  })();
  const result=await Promise.race([work,new Promise((_,reject)=>{timer=setTimeout(()=>{cancel();reject(Error('Human family deadline'));},timeoutMs);})]);
  if(rejected||signal?.aborted)throw Error('Human family expired');accepted=true;return result;
 }catch{cancel();dispose();return null;}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
