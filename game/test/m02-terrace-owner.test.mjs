import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import {MISSIONS} from '../src/story.js';
import {m02TerraceGate,mountM02Terrace} from '../src/m02TerraceRuntime.js';
const bytes=async name=>{const b=await fs.readFile(new URL('../../web/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
const gate=m02TerraceGate('?m02Terrace=1',1,2,MISSIONS[1].phases[2],17,false);
function watchedLoader(){
 const loader=new GLTFLoader(), roots=[],counts=new Map();
 loader.register(()=>({name:'TEXTURE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
 const parse=loader.parseAsync.bind(loader);
 loader.parseAsync=async(...args)=>{const g=await parse(...args);roots.push(g.scene);g.scene.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean),...[o.material].flat().filter(Boolean).flatMap(m=>Object.values(m).filter(v=>v?.isTexture))])if(r&&!counts.has(r)){counts.set(r,0);const old=r.dispose?.bind(r);r.dispose=()=>{counts.set(r,counts.get(r)+1);old?.();};}});return g;};
 return {loader,roots,counts};
}
test('actual all decoded roots and generated view resources retire exactly once after normal detach',async()=>{
 const w=watchedLoader(),m=await mountM02Terrace({gate,fetchAsset:bytes,loader:w.loader});assert.equal(m.active,true,m.reason);
 assert.ok(w.roots.length>=6);m.view.scene.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean)])if(r&&!w.counts.has(r)){w.counts.set(r,0);const old=r.dispose?.bind(r);r.dispose=()=>{w.counts.set(r,w.counts.get(r)+1);old?.();};}});
 m.detach();m.detach();const bad=[...w.counts.values()].filter(n=>n!==1);assert.equal(bad.length,0,`leaked ${bad.filter(n=>n===0).length}, double ${bad.filter(n=>n>1).length}`);
});
test('actual delayed glider sibling decode after rejected hero releases late resources once',async()=>{
 const w=watchedLoader();let unblock;const wait=new Promise(r=>unblock=r);const f=async n=>{if(n.includes('Verrin')){await new Promise(r=>setTimeout(r,45));throw Error('hero failed');}if(n.includes('m02_sunstone_scene.glb'))await wait;return bytes(n);};
 const m=await mountM02Terrace({gate,fetchAsset:f,loader:w.loader,timeoutMs:4000});assert.equal(m.active,false);unblock();await new Promise(r=>setTimeout(r,900));const bad=[...w.counts.values()].filter(n=>n!==1);assert.equal(bad.length,0,`leaked ${bad.filter(n=>n===0).length}, double ${bad.filter(n=>n>1).length}`);
});
