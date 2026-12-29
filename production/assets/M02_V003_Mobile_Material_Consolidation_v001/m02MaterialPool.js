/* Optional exact v003 visual-only consolidation. Apply to fresh GLTFLoader result before styling; no source mutation.
   Retains existing 16m zone culling and dynamic original glider extraction. */
import {prepareGliderGeometry} from './m02GliderMode.js';
export const M02_MATERIAL_POOL_FLAG='m02MaterialPool';
const pinned={
 base:{bytes:3292436,sha:'6cd13ea84c01f7ccef638179485399fb37e40db5035aab29fdfe103f41a64f2f'},
 extension:{bytes:1042820,sha:'0ffd6b9c51aa2112fceeaa6ab3e5831e188ab96116ad11c34be2970c7d55d069'}
};
export function useM02MaterialPool(search){return new URLSearchParams(search).get(M02_MATERIAL_POOL_FLAG)==='1';}
const canonical=a=>Array.isArray(a)?a.map(canonical):a&&typeof a==='object'?Object.fromEntries(Object.keys(a).sort().map(k=>[k,canonical(a[k])])):a;
const key=a=>JSON.stringify(canonical(a));
const bytes=x=>x instanceof ArrayBuffer?new Uint8Array(x):ArrayBuffer.isView(x)?new Uint8Array(x.buffer,x.byteOffset,x.byteLength):null;
const h=async (b,subtle)=>Array.from(new Uint8Array(await subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function verifiedDocument(kind,raw,subtle){
 const b=bytes(raw),p=pinned[kind];if(!b||b.byteLength!==p.bytes||!subtle||await h(b,subtle)!==p.sha)throw Error('M02 material-pool exact input SHA mismatch '+kind);
 const view=new DataView(b.buffer,b.byteOffset,b.byteLength);if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==b.byteLength)throw Error('invalid GLB header');
 const jsonLen=view.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(b.subarray(20,20+jsonLen))),offset=20+jsonLen;
 if(view.getUint32(offset+4,true)!==0x004e4942)throw Error('missing GLB BIN');
 const bin=b.subarray(offset+8,offset+8+view.getUint32(offset,true));const textures=[];
 for(const t of json.textures??[]){
  if(t.extensions||!Number.isInteger(t.source))throw Error('unsupported texture');
  const image=json.images[t.source],bv=json.bufferViews[image?.bufferView];if(!bv||bv.buffer!==0||image.uri||image.mimeType!=='image/png')throw Error('texture not embedded exact PNG');
  const start=bv.byteOffset??0,end=start+bv.byteLength;if(start<0||end>bin.length)throw Error('texture view bounds');
  textures.push({imageSha:await h(bin.subarray(start,end),subtle),mime:image.mimeType,sampler:json.samplers?.[t.sampler]??{}});
 }
 const materials=(json.materials??[]).map(m=>{
  // This candidate intentionally supports only exact source fields. Any unfamiliar material semantics abort pooling.
  const allowed=['name','doubleSided','emissiveFactor','pbrMetallicRoughness','alphaMode','alphaCutoff'];
  if(Object.keys(m).some(k=>!allowed.includes(k)))throw Error('unsupported material semantics '+m.name);
  const a=structuredClone(m),pbr=a.pbrMetallicRoughness;
  if(pbr){
   if(Object.keys(pbr).some(k=>!['baseColorTexture','baseColorFactor','metallicFactor','roughnessFactor'].includes(k)))throw Error('unsupported PBR texture semantics');
   if(pbr.baseColorTexture){const {index,...rest}=pbr.baseColorTexture;if(!textures[index])throw Error('missing texture');pbr.baseColorTexture={...rest,texture:textures[index]};}
  }return key(a);
 });
 return {json,materials,textures};
}
/* Compare loaded material state as additional guard: source fingerprints alone don't justify sharing modified live material. */
const mapKey=m=>m?{name:m.name,channel:m.channel,wrapS:m.wrapS,wrapT:m.wrapT,minFilter:m.minFilter,magFilter:m.magFilter,anisotropy:m.anisotropy,format:m.format,type:m.type,colorSpace:m.colorSpace,mapping:m.mapping,flipY:m.flipY,generateMipmaps:m.generateMipmaps,premultiplyAlpha:m.premultiplyAlpha,unpackAlignment:m.unpackAlignment,offset:m.offset.toArray(),repeat:m.repeat.toArray(),center:m.center.toArray(),rotation:m.rotation,matrixAutoUpdate:m.matrixAutoUpdate,matrix:m.matrix.toArray()}:null;
function materialRuntimeKey(m){
 if(!m?.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.userData?.celPatched||m.userData?.isOutline||Object.hasOwn(m,'onBeforeCompile')||Object.hasOwn(m,'customProgramCacheKey')||(m.clippingPlanes?.length??0)>0)throw Error('material already styled or unsupported');
 
 for(const n of ['normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap','displacementMap','lightMap','envMap'])if(m[n])throw Error('unexpected extra texture '+n);
 const props=['name','type','side','shadowSide','vertexColors','flatShading','transparent','opacity','alphaTest','alphaHash','depthWrite','depthTest','depthFunc','colorWrite','blending','blendSrc','blendDst','blendEquation','blendSrcAlpha','blendDstAlpha','blendEquationAlpha','premultipliedAlpha','roughness','metalness','emissiveIntensity','fog','toneMapped','dithering','visible','wireframe','wireframeLinewidth','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','stencilWrite','stencilFunc','stencilRef','stencilFuncMask','stencilWriteMask','stencilFail','stencilZFail','stencilZPass'];
 return key({...Object.fromEntries(props.map(k=>[k,m[k]])),color:m.color?.toArray(),emissive:m.emissive?.toArray(),blendColor:m.blendColor?.toArray(),blendAlpha:m.blendAlpha,clippingPlanes:m.clippingPlanes?.length??0,clipIntersection:m.clipIntersection,clipShadows:m.clipShadows,map:mapKey(m.map),cacheKey:m.customProgramCacheKey()});
}
function profile(root){let primitives=0,triangles=0;const mats=new Set(),maps=new Set();root.traverse(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const m of [o.material].flat()){mats.add(m.uuid);if(m.map)maps.add(m.map.uuid);}}});return{primitives,triangles,materials:mats.size,textures:maps.size};}
function matKey(g,doc,m){const i=g.parser.associations.get(m)?.materials;if(!Number.isInteger(i)||!doc.materials[i])throw Error('material has no exact glTF source association '+m.name);return doc.materials[i]+'|'+materialRuntimeKey(m);}
export async function poolM02VisualMaterials({baseGltf,extensionGltf,baseRaw,extensionRaw,subtle=globalThis.crypto?.subtle}){
 const [a,b]=await Promise.all([verifiedDocument('base',baseRaw,subtle),verifiedDocument('extension',extensionRaw,subtle)]);
 if(!baseGltf?.scene?.isObject3D||!extensionGltf?.scene?.isObject3D||key(baseGltf.parser?.json)!==key(a.json)||key(extensionGltf.parser?.json)!==key(b.json))throw Error('parsed glTF source mismatch');
 const base=baseGltf.scene.clone(true),extension=extensionGltf.scene.clone(true),pool=new Map(),shared=new Set();let rewired=0;
 base.traverse(o=>{if(o.isMesh){if(Array.isArray(o.material))throw Error('multiple material primitive');const k=matKey(baseGltf,a,o.material);if(!pool.has(k))pool.set(k,o.material);}});
 extension.traverse(o=>{if(o.isMesh){if(Array.isArray(o.material))throw Error('multiple material primitive');const before=o.material,canonical=pool.get(matKey(extensionGltf,b,before));if(canonical&&canonical!==before){o.material=canonical;shared.add(before.uuid);rewired++;}}});
 return {baseVisual:base,extensionVisual:extension,rewiredPrimitives:rewired,sharedMaterialObjects:shared.size,profile};
}
export async function prepareM02MaterialPool({search,baseManifest,addendum,baseGltf,extensionGltf,baseRaw,extensionRaw,baseCollision,extensionCollision,subtle,onWarn=()=>{}}){
 const baseline=()=>prepareGliderGeometry(baseManifest,addendum,baseGltf.scene,baseCollision,extensionGltf.scene,extensionCollision);
 if(!useM02MaterialPool(search))return {mode:'unpooled-v003',prepared:baseline()};
 try{
  const p=await poolM02VisualMaterials({baseGltf,extensionGltf,baseRaw,extensionRaw,subtle});
  const prepared=prepareGliderGeometry(baseManifest,addendum,p.baseVisual,baseCollision,p.extensionVisual,extensionCollision);
  const stats={static:profile(prepared.template),dynamic:profile(prepared.dynamicTemplate),rewiredPrimitives:p.rewiredPrimitives,sharedMaterialObjects:p.sharedMaterialObjects};
  return {mode:'pooled-v003',prepared,stats};
 }catch(err){try{onWarn(err);}catch(_){}return {mode:'unpooled-v003',prepared:baseline(),reason:String(err?.message??err)};}
}
export {profile as m02VisualProfile};
