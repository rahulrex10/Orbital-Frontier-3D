import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MISSIONS} from '../src/story.js';
import {m10RoverGate,mountM10Rover} from '../src/m10RoverDrive.js';
const phase=MISSIONS[9].phases[0],token=11,gate=m10RoverGate('?m10RoverDrive=1',9,0,phase,token,false);
const zero={x:0,z:0,look:0,action:false,assist:false,extra:false,skip:false,held:false};
const fetchAsset=n=>fs.readFile(new URL('../../web/'+n.split('/').at(-1),import.meta.url));
function watchedLoader(){
 const loader=new GLTFLoader(),counts=new Map(),roots=[];
 loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
 const watch=root=>root.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!counts.has(r)){counts.set(r,0);const old=r.dispose?.bind(r);r.dispose=()=>{counts.set(r,counts.get(r)+1);old?.();};}});
 const parse=loader.parseAsync.bind(loader);loader.parseAsync=async(...args)=>{const g=await parse(...args);roots.push(g.scene);watch(g.scene);return g;};
 return {loader,counts,roots,watch};
}
test('actual physical mandatory route leaves deferred optional fifth civilian visible at original waiting place',async()=>{
 const w=watchedLoader(),m=await mountM10Rover({gate,fetchAsset,loader:w.loader,timeoutMs:25000});assert.ok(m.active,m.reason);const r=m.runtime,start=r.people[4].pos.clone();
 try{let finish;for(let i=0;i<60*120;i++){const c={...zero};if(!r.awaitNeutral&&!r.loading&&!r.done){if(r.stage==='board'||r.stage.startsWith('drive')){if(r.near)c.action=true;else if(!r.guide)c.assist=true;}else c.action=true;}finish=r.tick(1/60,c,token);if(finish)break;}
 assert.ok(finish);assert.equal(r.transferred,4);assert.equal(r.people[4].status,'deferred');assert.ok(r.people[4].pos.equals(start));assert.equal(r.people[4].actor.scene.visible,true,'waiting citizen vanished despite being deferred');}
 finally{m.detach();}
});
test('actual raw GLB roots and clone assets retire exactly once after normal detach',async()=>{
 const w=watchedLoader(),m=await mountM10Rover({gate,fetchAsset,loader:w.loader,timeoutMs:25000});assert.ok(m.active,m.reason);w.watch(m.view.scene);m.detach();m.detach();const bad=[...w.counts.values()].filter(n=>n!==1);assert.equal(bad.length,0,`leaked ${bad.filter(n=>n===0).length} double ${bad.filter(n=>n>1).length}`);
});
test('actual source pagehide cleanup only retires active M10 physical owner and preserves BFCache',async()=>{
 const vm=await import('node:vm'),src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
 const stmt=src.split('\n').find(x=>x.includes("enabledRuntimeFlag('m10RoverDrive',previewSearch)")&&x.includes("'pagehide'"));
 assert.ok(stmt,'missing M10 pagehide owner cleanup');
 let cb,n=0;const c={enabledRuntimeFlag:()=>true,previewSearch:'?m10RoverDrive=1',workshopTrial:{roverPhysical:true},window:{addEventListener(name,f){assert.equal(name,'pagehide');cb=f;}},clearWorkshopTrial(){n++;c.workshopTrial=null;}};
 vm.runInNewContext(stmt,c);cb({persisted:true});assert.equal(n,0);cb({persisted:false});cb({persisted:false});assert.equal(n,1);c.workshopTrial={physical:true};cb({persisted:false});assert.equal(n,1);
});
test('actual cancelled sibling parse disposes late owned roots exactly once',async()=>{
 const w=watchedLoader();let release,started;const pending=new Promise(r=>release=r),begun=new Promise(r=>started=r),orig=w.loader.parseAsync.bind(w.loader);let first=true;
 w.loader.parseAsync=async(...args)=>{const result=await orig(...args);if(first){first=false;started();await pending;}return result;};
 const ac=new AbortController(),promise=mountM10Rover({gate,fetchAsset,loader:w.loader,signal:ac.signal,timeoutMs:25000});
 await begun;ac.abort();const m=await promise;assert.equal(m.active,false);release();
 // Wait for all outstanding parses and disposal instead of treating returned fallback as cleanup proof.
 for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,10));if(w.counts.size&&[...w.counts.values()].every(n=>n===1))break;}
 assert.ok(w.counts.size);const bad=[...w.counts.values()].filter(n=>n!==1);assert.equal(bad.length,0,`late unretired ${bad.filter(n=>n===0).length}, duplicate ${bad.filter(n=>n>1).length}`);
});
