import test from 'node:test';import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {BASE,ASSET,HUMAN_V004,JORA_EXPRESSION,REQUIRED_PIVOTS,loadJoraVisual,selectJoraVisual,canAttach,attachJoraVisual} from '../src/joraVisual.mjs';
import {enabledRuntimeFlag,resolvePreviewSearch} from '../src/prototypeRegistry.js';
const FLAG='?joraVisualLab=1&joraHumanV004=1&joraQuietExpression=1',opts={THREE:T,cloneSkeleton:clone},loader=new GLTFLoader();
const fetchAsset=p=>readFile(new URL('../../web/'+(p===ASSET.file?'Jora_v002_Base.glb':p),import.meta.url));const stockRaw=await fetchAsset('wayfinder.glb'),stockHash=createHash('sha256').update(stockRaw).digest('hex');assert.equal(stockHash,ASSET.sourceStockSha);
const load=async (revision='expression')=>loadJoraVisual({loader,fetchAsset,revision});
async function setup(bundle=null){const p=await loader.parseAsync(stockRaw.buffer.slice(stockRaw.byteOffset,stockRaw.byteOffset+stockRaw.byteLength),''),stockGuest=p.scene.getObjectByName('Jora'),scene=new T.Scene();scene.add(stockGuest);stockGuest.position.set(1,2,3);stockGuest.rotation.y=.72*Math.PI;bundle ||= await load();
 return {args:{query:FLAG,state:'cutscene',role:'JORA',stockGuest,scene,runToken:'run-1',lineIndex:0,receipt:{hostAccepted:true,directDialogue:true,base:BASE,runToken:'run-1',stockAssetSha:stockHash},bundle},stockGuest,bundle,scene};}
function weights(o){let out=[];o.traverse(x=>{if(x.isSkinnedMesh&&x.morphTargetInfluences)out.push(...x.morphTargetInfluences)});return out;}
function firstWeights(o){return weights(o).slice(0,3)}
const vis=r=>{let a=[];r.traverse(o=>{if(o.isMesh)a.push([o,o.visible]);});return a;},neutral=o=>weights(o).every(x=>x===0);
const update=(a,s,dt=1/60,extra={})=>a.update(dt,{state:'cutscene',runToken:'run-1',guest:s.stockGuest,...extra});
test('expression flag requires both existing visual flags, never expands preset or ordinary selection',async()=>{
 for(let q of ['', '?joraQuietExpression=1','?joraQuietExpression=1&joraHumanV004=1','?joraVisualLab=1&joraQuietExpression=1','?shatteredOrbitPreview=1'])assert(!enabledRuntimeFlag('joraQuietExpression',resolvePreviewSearch(q)));
 assert(enabledRuntimeFlag('joraQuietExpression',FLAG));assert(!enabledRuntimeFlag('joraQuietExpression',FLAG.replace('joraHumanV004=1','joraHumanV004=0')));
 const read=[];let b=await selectJoraVisual({preferExpression:true,preferV004:false,loader,fetchAsset:n=>{read.push(n);return fetchAsset(n)}});assert.equal(b.revision,'v002');assert.deepEqual(read,[ASSET.file]);b.dispose();
 b=await selectJoraVisual({preferV004:true,loader,fetchAsset});assert.equal(b.revision,'v004');b.dispose();
});
test('exact pinned expression asset, original rig/Idle and fail-closed revision fallback',async()=>{
 const raw=await fetchAsset(JORA_EXPRESSION.file);assert.equal(raw.length,JORA_EXPRESSION.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),JORA_EXPRESSION.sha256);
 let b=await selectJoraVisual({preferExpression:true,preferV004:true,loader,fetchAsset});assert.equal(b.revision,'expression');assert.equal(b.assetSha,JORA_EXPRESSION.sha256);assert.deepEqual(b.stats,{bones:22,primitives:20,triangles:19426});assert.equal(b.idle.tracks.length,66);assert(neutral(b.root));b.dispose();
 const seen=[];b=await selectJoraVisual({preferExpression:true,preferV004:true,loader,fetchAsset:n=>{seen.push(n);return n===JORA_EXPRESSION.file?new Uint8Array(raw.length):fetchAsset(n)}});assert.equal(b.revision,'v004');assert.deepEqual(seen,[JORA_EXPRESSION.file,HUMAN_V004.file]);b.dispose();
 b=await selectJoraVisual({preferExpression:true,preferV004:true,expressionTimeoutMs:8,loader,fetchAsset:n=>n===JORA_EXPRESSION.file?new Promise(()=>{}):fetchAsset(n)});assert.equal(b.revision,'v004');b.dispose();
 b=await selectJoraVisual({preferExpression:true,preferV004:true,loader,fetchAsset:n=>n===JORA_EXPRESSION.file||n===HUMAN_V004.file?new Uint8Array(1):fetchAsset(n)});assert.equal(b.revision,'v002');b.dispose();
 const abort=new AbortController();abort.abort();await assert.rejects(selectJoraVisual({preferExpression:true,preferV004:true,signal:abort.signal,loader,fetchAsset}),/cancelled/);
});
test('actual named original stock Jora only; explicit expression hash and all original receipt/pivot gates',async()=>{
 let {args,bundle,stockGuest}=await setup();assert(canAttach(args));for(let v of [{query:'?joraVisualLab=1'},{query:'?joraVisualLab=1&joraQuietExpression=1'},{role:'CAEL'},{state:'playing'},{receipt:{...args.receipt,stockAssetSha:'wrong'}},{receipt:{...args.receipt,runToken:'wrong'}},{bundle:{...bundle,assetSha:'wrong'}}])assert(!canAttach({...args,...v}));
 assert(REQUIRED_PIVOTS.every(n=>stockGuest.getObjectByName(n)));stockGuest.name='Lira';assert(!canAttach(args));stockGuest.name='Jora';assert(canAttach(args));bundle.dispose();
});
test('actual 30/60 FPS host overlays blink and gaze concurrently with native Idle; untouched stock pivots, contact scale, morph isolation',async()=>{
 const s=await setup(),before=vis(s.stockGuest);before[0][0].visible=false;before[0][1]=false;const pos=s.stockGuest.position.clone(),rot=s.stockGuest.quaternion.clone();let data={};
 for(let fps of [30,60]){
  const a=attachJoraVisual(s.args,opts);assert(a);assert.equal(a.model.name,'JoraVisualOverlay_expression');assert(neutral(a.model));assert(before.every(([m])=>!m.visible));assert.equal(canAttach(s.args),false);
  let out=[],maxBlink=0,maxGaze=0,bones=[];a.model.traverse(o=>{if(o.isBone)bones.push(o)});const b0=bones.flatMap(b=>b.quaternion.toArray());
  for(let i=1;i<=fps*10;i++){s.stockGuest.getObjectByName('JoraHead').rotation.x=.03;assert(update(a,s,1/fps));let w=firstWeights(a.model);maxBlink=Math.max(maxBlink,w[0]);maxGaze=Math.max(maxGaze,w[1],w[2]);if(i%(fps/10)===0)out.push(w.map(v=>Math.round(v*1e8)/1e8));}
  assert(maxBlink>.95&&maxGaze>.6);assert(bones.some((b,i)=>b.quaternion.toArray().some((v,k)=>Math.abs(v-b0[i*4+k])>1e-5)));assert(neutral(s.bundle.root));
  a.close();assert(neutral(a.model));assert.equal(a.model.parent,null);assert(before.every(([m,v])=>m.visible===v));assert(s.stockGuest.position.equals(pos)&&s.stockGuest.quaternion.equals(rot));data[fps]=out;
 }
 assert.deepEqual(data[30],data[60]);s.bundle.dispose();
});
test('non-direct Jora name alias stays zero-expression; direct line transitions start neutral and distinct blink phase',async()=>{
 const s=await setup();const alias=attachJoraVisual({...s.args,receipt:{...s.args.receipt,directDialogue:false}},opts);assert(alias);for(let i=0;i<420;i++)assert(update(alias,s));assert(neutral(alias.model));alias.close();
 const line0=attachJoraVisual(s.args,opts);for(let i=0;i<86;i++)update(line0,s);assert(firstWeights(line0.model)[0]>.7);line0.close();assert(neutral(line0.model));
 const line1=attachJoraVisual({...s.args,lineIndex:1},opts);assert(line1&&neutral(line1.model));for(let i=0;i<86;i++)update(line1,s);assert(firstWeights(line1.model)[0]>.30&&firstWeights(line1.model)[0]<.80); // distinct authored safe phase offset
 // No template/previous actor contamination; line 1 accumulates separately and previous clone remains reset.
 assert(neutral(line0.model)&&neutral(s.bundle.root));line1.close();
 // Distinct line phases at 1.40s: line 0 is closing while line 3 is in neutral pose.
 const line3=attachJoraVisual({...s.args,lineIndex:3},opts);for(let i=0;i<84;i++)update(line3,s);assert(neutral(line3.model));line3.close();s.bundle.dispose();
});
test('reduced motion/hidden reset without touching native stock, pause/skip/mismatch restores prior visibility',async()=>{
 let s=await setup(),before=vis(s.stockGuest);let a=attachJoraVisual(s.args,opts);for(let i=0;i<86;i++)update(a,s);assert(firstWeights(a.model)[0]>.7);
 assert(update(a,s,1/60,{reducedMotion:true}));assert(neutral(a.model));for(let i=0;i<120;i++)update(a,s,1/60,{reducedMotion:true});assert(neutral(a.model));
 for(let i=0;i<86;i++)update(a,s);assert(firstWeights(a.model)[0]>.7);assert(update(a,s,1/60,{hidden:true}));assert(neutral(a.model));
 assert.equal(update(a,s,NaN),false);assert(neutral(a.model));assert.equal(update(a,s,1/60,{state:'paused'}),false);assert(a.closed);assert(before.every(([x,v])=>x.visible===v));assert.equal(a.model.parent,null);
 a=attachJoraVisual(s.args,opts);assert(a);assert.equal(update(a,s,1/60,{runToken:'other-run'}),false);assert(a.closed&&neutral(a.model));a=attachJoraVisual(s.args,opts);s.scene.remove(s.stockGuest);assert.equal(update(a,s),false);assert(a.closed&&neutral(a.model));s.scene.add(s.stockGuest);a=attachJoraVisual(s.args,opts);a.close();a.close();assert(before.every(([x,v])=>x.visible===v));s.bundle.dispose();
});
test('clone borrowed morph state is rejected; original resource visibility and late disposal remain safe',async()=>{
 const s=await setup(),before=vis(s.stockGuest);let rootGeo,otherGeo,events=0;const originals=[];s.bundle.root.traverse(x=>{if(x.isSkinnedMesh){originals.push(x);if(!rootGeo)rootGeo=x.geometry;else if(!otherGeo)otherGeo=x.geometry}});
 rootGeo.addEventListener('dispose',()=>{throw Error('injected disposer')});otherGeo.addEventListener('dispose',()=>events++);
 let ownedDisposed=0;const badClone=x=>{let c=clone(x),first=true;c.traverse(o=>{if(o.isSkinnedMesh&&first){first=false;o.morphTargetInfluences=originals[0].morphTargetInfluences;const original=o.skeleton.dispose.bind(o.skeleton);o.skeleton.dispose=()=>{ownedDisposed++;original()};}});return c;};
 assert.equal(attachJoraVisual(s.args,{THREE:T,cloneSkeleton:badClone}),null);assert.equal(ownedDisposed,1);assert(before.every(([x,v])=>x.visible===v));assert(neutral(s.bundle.root));assert.equal(events,0);
 const a=attachJoraVisual(s.args,opts);assert(a);s.bundle.dispose();assert.equal(events,0);a.close();assert.equal(events,1);assert(neutral(a.model));assert(before.every(([x,v])=>x.visible===v));
});
test('host source hooks remain isolated to Jora verified cast; existing skip/line cleanup and ordinary preset untouched',async()=>{
 const code=await readFile(new URL('../src/game.js',import.meta.url),'utf8'),build=await readFile(new URL('../../tools/build-game.mjs',import.meta.url),'utf8');
 assert(code.includes("preferExpression:enabledRuntimeFlag('joraQuietExpression',previewSearch)"));assert(code.includes("directDialogue:cs.lines.some(([name])=>name==='JORA')"));assert(code.includes("reducedMotion:joraMotionReduced(),hidden:document.hidden===true"));assert(code.includes("function castScene(){\n  clearGuest();"));assert(code.includes("cs = null;clearGuest();"));assert(code.includes("cs.i = cs.lines.length - 1; csAdvance();"));assert(build.includes("'Jora_v004_Expression_Trial.glb'"));
});
