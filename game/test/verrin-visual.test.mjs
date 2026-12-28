import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {createHash} from 'node:crypto';
import {selectVerrinVisual,compareVanguardRigs,disposeVerrinDetached,VANGUARD_STOCK_SHA256} from '../src/verrinVisual.js';import {equipPilot} from '../src/wayfinder.js';
const load=async n=>{const b=await fs.readFile(new URL('../../web/'+n,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},loader=new GLTFLoader();
const stock=await loader.parseAsync(await load('vanguard.glb'),''),base=await loader.parseAsync(await load('Verrin_v002_Base.glb'),'');
const v=new T.Vector3(),opts={stock,fetchAsset:load,loader,timeoutMs:1000};
test('actual stock and v002 static rig, texture decode, ordered 59 joint transforms and valid normalized weights',async()=>{
 assert.equal(createHash('sha256').update(new Uint8Array(await load('vanguard.glb'))).digest('hex'),VANGUARD_STOCK_SHA256);
 assert.equal(stock.animations.length,0);assert.equal(base.animations.length,0);
 const c=compareVanguardRigs(stock.scene,base.scene);console.log('actual rig contract',c);assert.equal(c.jointCount,59);
 let tex=0;base.scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())for(const k of ['normalMap','aoMap'])if(m[k]){assert.equal(m[k].image.width,1024);assert.equal(m[k].image.height,1024);tex++;}});assert.ok(tex>=2);
});
test('default off, valid option and bounded failure without touching stock',async()=>{
 let called=0;const off=await selectVerrinVisual({...opts,search:'',fetchAsset:()=>{called++;throw Error('no');}});assert.equal(off.gltf,stock);assert.equal(called,0);
 const on=await selectVerrinVisual({...opts,search:'?verrinV002=1'});assert.equal(on.mode,'v002-compatible-base');assert.notEqual(on.gltf,stock);assert.equal(stock.scene.parent,null);
 let parsed=0;const bad=await selectVerrinVisual({...opts,search:'?verrinV002=1',fetchAsset:async n=>{let a=new Uint8Array(await load(n));a[500]^=1;return a;},loader:{async parseAsync(){parsed++;}}});assert.equal(bad.gltf,stock);assert.equal(parsed,0);
 let aborted=false;const timeout=await selectVerrinVisual({...opts,search:'?verrinV002=1',timeoutMs:20,fetchAsset:(n,s)=>{s.addEventListener('abort',()=>aborted=true);return new Promise(()=>{});}});assert.equal(timeout.gltf,stock);assert.ok(aborted);
 disposeVerrinDetached(on.gltf.scene);
});
function make(gl){let scene=new T.Scene(),model={group:new T.Group(),parts:{}};scene.add(model.group);equipPilot(model,gl.scene);return {scene,model};}
function state(p={}){return {speed:0,grounded:true,flight:false,jet:0,dashing:false,meleeT:-1,deadT:-1,weapon:0,forward:1,sideways:0,distance:0,aiming:false,takeoff:0,landT:0,hurtT:0,floor:()=>0,baseY:0,...p};}
function sample(model,dt,s){model.animate(dt,s);model.group.updateMatrixWorld(true);let b=model.bones,values=[];for(const n of ['Hips','Head','FootL','FootR','HandL','HandR','Silk0','Silk4','FringeL'])values.push(...b[n].getWorldPosition(v).toArray(),...b[n].quaternion.toArray());assert.ok(values.every(Number.isFinite));return values;}
test('actual unchanged equipPilot and stock procedural idle/walk/run/air/landing, identical pose contract',async()=>{
 const x=make(await loader.parseAsync(await load('vanguard.glb'),'')),y=make(await loader.parseAsync(await load('Verrin_v002_Base.glb'),''));
 assert.equal(x.scene.children.length,2);assert.equal(y.scene.children.length,2);
 let p0=null,p1=null;
 const sk=y.model.bones.FlightSuit,vertices=sk.geometry.attributes.position;
 const points=[0,Math.floor(vertices.count/3),Math.floor(vertices.count*2/3),vertices.count-1];
 const deformed=()=>points.map(i=>sk.applyBoneTransform(i,new T.Vector3().fromBufferAttribute(vertices,i)).toArray());
 const before=deformed();
 for(const s of [state(),state({speed:2.1,distance:2.1/60}),state({speed:5.2,distance:5.2/60}),state({speed:3,grounded:false,flight:true}),state({landT:.5})]){
  for(let i=0;i<25;i++){const a=sample(x.model,1/60,s),b=sample(y.model,1/60,s);assert.ok(a.every((z,k)=>Math.abs(z-b[k])<1e-6));p1=b;if(!p0)p0=a;}
 }
 assert.ok(p0.some((z,k)=>Math.abs(z-p1[k])>.001));
 const after=deformed();assert.ok(after.flat().every(Number.isFinite));assert.ok(after.flat().some((q,i)=>Math.abs(q-before.flat()[i])>.001));
 y.model.helmet=true;sample(y.model,1/60,state());assert.ok(y.model.bones.Helmet.visible);assert.equal(y.model.bones.Unmasked.visible,false);
 y.model.helmet=false;sample(y.model,1/60,state());assert.equal(y.model.bones.Helmet.visible,false);assert.ok(y.model.bones.Unmasked.visible);
 assert.ok(y.model.parts.muzzle?.isObject3D);assert.ok(y.model.parts.tip?.isObject3D);
 // Explicit detached scene lifecycle; this is not a hot swap or production GPU-dispose test.
 for(const {scene,model} of [x,y]){scene.remove(model.group);model.parts.flash.removeFromParent();assert.equal(scene.children.length,0);}
});
