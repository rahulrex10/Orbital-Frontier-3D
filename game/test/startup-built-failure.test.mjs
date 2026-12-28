// Run after npm run build:game. Actual compiled bundle + deterministic mock null WebGL; NOT a real browser.
import test from 'node:test';import assert from 'node:assert/strict';import {runStartup} from '../startup-panel.mjs';
test('actual compiled game bundle rejects null WebGL context into accessible graphics error without save writes or gameplay frames',async()=>{
 const nodes=new Map();for(const id of ['loading','loadProgress','startupError','startupErrorTitle','startupErrorMessage','startupErrorNext','btnStartupRetry']){let c=new Set(id==='startupError'?['hidden']:[]);nodes.set(id,{classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x)},dataset:{},setAttribute(k,v){this[k]=v;},focus(){this.focused=true;},textContent:''});}
 let contexts=0,write=0,read=0,reloads=0,windowEvents=0,frames=0;const canvas={style:{},addEventListener(){},removeEventListener(){},setAttribute(){},getContext(){contexts++;return null;}};
 globalThis.location={search:'',reload(){reloads++;}};globalThis.window={addEventListener(){windowEvents++;},document:null,location:globalThis.location};
 globalThis.document={getElementById:id=>id==='world'?canvas:nodes.get(id),createElementNS(){return canvas;},createElement(){return canvas;}};window.document=document;
 const original=JSON.stringify({started:true,unlocked:3,credits:123});
 globalThis.localStorage={getItem(){read++;return original;},setItem(){write++;throw Error('unexpected write');}};
 globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>{frames++;};
 const errors=[];const ok=await runStartup({document,log:(...x)=>errors.push(x),loadModule:()=>import('../dist/bundle.js')});
 assert.equal(ok,false);assert(contexts>0);assert.equal(nodes.get('startupError').dataset.startupFailure,'graphics');assert.match(nodes.get('startupErrorTitle').textContent,/3D graphics unavailable/);assert.equal(write,0);assert.equal(read,1);assert.equal(windowEvents,0);assert.equal(frames,0);assert(nodes.get('loadProgress').classList.contains('hidden'));assert(!nodes.get('startupError').classList.contains('hidden'));assert.match(errors[0][1].message,/Error creating WebGL context/);
 nodes.get('btnStartupRetry').onclick();assert.equal(reloads,1);assert.equal(write,0);
});
