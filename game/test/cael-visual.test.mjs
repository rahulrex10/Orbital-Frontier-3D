import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {BASE,ASSET,REQUIRED_PIVOTS,loadCaelVisual,canAttach,attachCaelVisual} from '../src/caelVisual.mjs';
const loader=new GLTFLoader();const fetchAsset=p=>readFile(new URL('../../web/'+(p===ASSET.file?'Cael_base_v001.glb':p),import.meta.url));
const stockFile='wayfinder.glb';
const setup=async()=>{const raw=await fetchAsset(stockFile);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');assert.equal(hash,ASSET.sourceStockSha);
 const p=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 const stockGuest=p.scene.getObjectByName('Cael'),scene=new T.Scene();scene.add(stockGuest);stockGuest.position.set(1,2,3);stockGuest.rotation.y=.72*Math.PI;
 const bundle=await loadCaelVisual({loader,fetchAsset});
 const args={query:'?caelVisualLab=1',state:'cutscene',role:'CAEL',stockGuest,scene,runToken:'run-1',receipt:{hostAccepted:true,base:BASE,runToken:'run-1',stockAssetSha:hash},bundle};
 return {args,stockGuest,bundle,scene};};
const vis=r=>{let a=[];r.traverse(o=>{if(o.isMesh)a.push([o,o.visible]);});return a;};
const opts={THREE:T,cloneSkeleton:clone};
test('real stock and native Cael Idle proof, default OFF and source guard',async()=>{const {args,bundle,stockGuest}=await setup();assert.equal(canAttach({...args,query:''}),false);assert.equal(canAttach({...args,state:'playing'}),false);assert.equal(canAttach({...args,role:'JORA'}),false);assert.equal(canAttach({...args,receipt:{...args.receipt,base:'wrong'}}),false);assert.equal(canAttach(args),true);assert.deepEqual(bundle.stats,{bones:22,primitives:25,triangles:13830});for(const n of REQUIRED_PIVOTS)assert.ok(stockGuest.getObjectByName(n));bundle.dispose();});
test('stock pivots untouched, exact visibility restored including previously invisible mesh, native idle 30/60 parity',async()=>{
 const {args,bundle,stockGuest}=await setup();const before=vis(stockGuest);before[0][0].visible=false;before[0][1]=false;const root=stockGuest.matrix.clone();const oldPos=stockGuest.position.clone();const oldRot=stockGuest.quaternion.clone();
 function cycle(hz){const a=attachCaelVisual(args,opts);assert.ok(a);assert.equal(canAttach(args),false);assert.ok(before.every(([n])=>!n.visible));assert.ok(REQUIRED_PIVOTS.every(n=>stockGuest.getObjectByName(n)));const b=[];a.model.traverse(o=>{if(o.isBone)b.push(o);});
 for(let i=0;i<hz;i++){// emulate unchanged stock procedural cutscene pivots being updated simultaneously
 stockGuest.getObjectByName('CaelHead').rotation.x=.03;assert.equal(a.update(1/hz,{state:'cutscene',runToken:'run-1',guest:stockGuest}),true);}
 const pose=b.flatMap(x=>x.quaternion.toArray());a.close();assert.ok(before.every(([n,v])=>n.visible===v));assert.equal(a.model.parent,null);assert.ok(stockGuest.position.equals(oldPos));assert.ok(stockGuest.quaternion.equals(oldRot));return pose;}
 const a=cycle(30),b=cycle(60);assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-5));bundle.dispose();
});
test('wrong token/guest/scene restores and late bundle dispose waits for live view',async()=>{const {args,bundle,stockGuest}=await setup();let n=0;const before=vis(stockGuest);let geom;bundle.root.traverse(o=>{if(o.isMesh&&!geom)geom=o.geometry;});geom.addEventListener('dispose',()=>n++);
 const a=attachCaelVisual(args,opts);assert.ok(a);bundle.dispose();assert.equal(n,0);assert.equal(a.update(1/60,{state:'cutscene',runToken:'old',guest:stockGuest}),false);assert.ok(a.closed);assert.equal(n,1);assert.ok(before.every(([x,v])=>x.visible===v));});
test('shared skeleton/root reject without hiding stock or disposing borrowed template',async()=>{const {args,bundle,stockGuest}=await setup();const before=vis(stockGuest);let d=0;const rs=bundle.root;let geom;rs.traverse(o=>{if(o.isMesh&&!geom)geom=o.geometry;});geom.addEventListener('dispose',()=>d++);assert.equal(attachCaelVisual(args,{THREE:T,cloneSkeleton:x=>x}),null);assert.equal(attachCaelVisual(args,{THREE:T,cloneSkeleton:x=>x.clone(true)}),null);assert.ok(before.every(([x,v])=>x.visible===v));assert.equal(d,0);bundle.dispose();assert.equal(d,1);});
test('hash/timeout invalid load',async()=>{await assert.rejects(loadCaelVisual({fetchAsset:()=>new Uint8Array(ASSET.bytes),loader}),/hash mismatch/);await assert.rejects(loadCaelVisual({fetchAsset:()=>new Promise(()=>{}),loader,timeoutMs:10}),/timeout/);});
test('actual other cast anchor and noncutscene boss cannot use Cael overlay',async()=>{
 const {args,bundle,scene}=await setup();
 const bytes=await fetchAsset(stockFile);
 const p=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const j=p.scene.getObjectByName('Jora');scene.add(j);
 assert.equal(attachCaelVisual({...args,stockGuest:j},opts),null);
 assert.equal(attachCaelVisual({...args,state:'playing'},opts),null);
 assert.equal(attachCaelVisual({...args,receipt:{...args.receipt,hostAccepted:false}},opts),null);
 bundle.dispose();
});
test('forced clone disposal event still restores stock visibility and closes exactly once',async()=>{const {args,bundle,stockGuest}=await setup(),before=vis(stockGuest),a=attachCaelVisual(args,opts);assert(a);const skeletons=new Set();a.model.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});const sk=[...skeletons];let calls=0;for(const s of sk){const prior=s.dispose.bind(s);s.dispose=()=>{calls++;prior();if(calls===1)throw Error('forced disposal');};}a.close();a.close();assert.equal(calls,sk.length);assert(a.closed);assert(before.every(([o,v])=>o.visible===v));assert.equal(a.model.parent,null);bundle.dispose();});
