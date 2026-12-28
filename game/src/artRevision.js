// Optional reviewed art only. Never changes source collision, animation, phase, or reward.
import {boundedOptionalLoad} from './optionalAssetLoad.js';
export const ART_V003=Object.freeze({
 M02:Object.freeze({
  'm02_sunstone_scene.glb':Object.freeze({name:'m02_sunstone_scene_v003.glb',bytes:3292436,sha256:'6cd13ea84c01f7ccef638179485399fb37e40db5035aab29fdfe103f41a64f2f'}),
  'm02_glider_extension_visual_v002.glb':Object.freeze({name:'m02_glider_extension_visual_v003.glb',bytes:1042820,sha256:'0ffd6b9c51aa2112fceeaa6ab3e5831e188ab96116ad11c34be2970c7d55d069'})}),
 M11:Object.freeze({'orbital_m11_mobile.glb':Object.freeze({name:'orbital_m11_mobile_v003.glb',bytes:753384,sha256:'f7302acf3b871bfbf26e1946f9259067803951cd7367cf7b0bfc14e6a530aab3'})})
});
export const M02_TRANSPORT_V003=Object.freeze({
 'm02_sunstone_scene.glb':Object.freeze({name:'m02_sunstone_scene_v003_lossless_transport.glb',bytes:3113580,sha256:'ac00808373aafb1ea03d4e586f16824964f05ded76249501f1d716cdca57795c'}),
 'm02_glider_extension_visual_v002.glb':Object.freeze({name:'m02_glider_extension_visual_v003_lossless_transport.glb',bytes:899616,sha256:'bc293e782f3befe59dfdece120b60b5a797d50671d101d8016ec999479a0ac1b'})
});
export const M13_ART_V002=Object.freeze({
 'AethelGravCar_base.glb':Object.freeze({name:'M13_AethelGravCar_base_v002.glb',bytes:825752,sha256:'cafaca0314061967d28671bf5d9d2dcc597885585d22f5d7fae1c588cb320490'}),
 'meridian_modular_kit.glb':Object.freeze({name:'M13_meridian_modular_kit_v002.glb',bytes:468720,sha256:'f52101f213434c3ab121929668bdbc3430b8855f24f0514abdfd8b4395b16daa'})
});
// All visuals in a family must validate before any decoded scene can attach. The
// underlying v019 loader continues with its exact original pins on missing/corrupt art.
export async function selectArtRevision(family,{search='',fetchAsset,subtle=globalThis.crypto?.subtle,signal,timeoutMs=1500}={}){
 const records=family==='M13'?M13_ART_V002:ART_V003[family],flag=family==='M13'?'m13MaterialV002':'artV003';
 if(new URLSearchParams(search).get(flag)!=='1'||signal?.aborted||!subtle||!records)return null;
 return boundedOptionalLoad(inner=>readArtRecords(records,{fetchAsset,subtle,signal,inner}),{timeoutMs});
}
export async function readArtRecords(records,{fetchAsset,subtle,signal,inner}){
  const entries=await Promise.all(Object.entries(records).map(async([key,rec])=>{
   const v=await fetchAsset(rec.name,typeof AbortSignal.any==='function'&&signal?AbortSignal.any([signal,inner]):inner);
   const b=v instanceof ArrayBuffer?new Uint8Array(v):ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):null;
   if(!b||b.byteLength!==rec.bytes||inner.aborted||signal?.aborted)throw Error('visual revision missing/invalid '+rec.name);
   const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(h!==rec.sha256||inner.aborted||signal?.aborted)throw Error('visual revision integrity '+rec.name);
   return [key,b];
  }));
  return new Map(entries);
}
