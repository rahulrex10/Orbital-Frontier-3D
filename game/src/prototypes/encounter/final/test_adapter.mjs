import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import {createHash} from 'node:crypto'; import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {attachEncounter,MAPPING} from './scene_adapter.mjs';
import {SOURCE} from './encounter_state.mjs';
const anchor=JSON.parse(fs.readFileSync(new URL('./anchor_map.json',import.meta.url)));
const templates={};const loader=new GLTFLoader();
for(const m of Object.values(MAPPING))for(const name of [m.visual,m.collision]){
 const b=fs.readFileSync(new URL('../../../../../web/'+name,import.meta.url));const hash=anchor.files['vale_prototype/'+name];
 assert.equal(b.length,hash.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),hash.sha256);
 templates[name]=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
const ctx=(mission='M07',extra={})=>({mission,search:'?'+MAPPING[mission].flag+'=1',phase:MAPPING[mission].phase,sourceCompleted:SOURCE[mission].required.slice(),runId:'proof',scene:new T.Scene(),loadScene:async n=>templates[n],anchors:anchor,...extra});
function go(c,type,extra={}){assert.equal(c.input({type,...extra}),true);}
function align(c){for(let i=0;i<3;i++){go(c,'AUTO_ALIGN');go(c,'CONFIRM_RING');}}
function stabilize(c){for(let i=0;i<3;i++)go(c,'AUTO_STABILIZE');}
test('flag off / wrong phase / incomplete or reordered source gate never loads or leases',async()=>{
 for(const x of [{search:''},{phase:'M07.C01'},{sourceCompleted:[]},{sourceCompleted:SOURCE.M07.required.slice().reverse()}]){
  let n=0;const o=ctx('M07',{...x,loadScene:()=>n++,acquireInput:()=>n++});let c=await attachEncounter(o);assert.equal(c.active,false);assert.equal(n,0);assert.equal(o.scene.children.length,0);}
});
test('actual M07 ring pivots move, preserve original shared GLB matrices and detach exactly once',async()=>{
 let input,release=0,camera=0;const orig=templates[MAPPING.M07.visual],ring=orig.getObjectByName('P_WayfinderGateSector_inner_0');orig.updateMatrixWorld(true);const before=ring.matrixWorld.clone();
 const o=ctx('M07',{acquireInput:f=>{input=f;return ()=>release++},acquireCamera:()=>()=>camera++});const c=await attachEncounter(o);assert.equal(c.active,true);assert.equal(o.scene.children.length,1);
 const p=c.root.getObjectByName('Resonance_inner');assert.ok(p);let q=p.quaternion.clone();assert.ok(input({type:'ROTATE_RING',direction:1}));assert.ok(p.quaternion.angleTo(q)>.1);
 align(c);go(c,'EXIT_CHAMBER');assert.equal(c.status().snapshot.stage,'complete');assert.equal(c.status().currencyDelta,0);assert.equal(c.diagnostics().filter(x=>x.key==='prototype-complete').length,1);
 go(c,'EXIT_CHAMBER');assert.equal(c.diagnostics().filter(x=>x.key==='prototype-complete').length,1);c.detach();c.detach();assert.equal(o.scene.children.length,0);assert.equal(release,1);assert.equal(camera,1);assert.equal(input({type:'ROTATE_RING',direction:1}),false);assert.ok(ring.matrixWorld.equals(before));
});
test('M17 real ring, panel pivots, rescue route and retry restore visual panel exactly',async()=>{
 const o=ctx('M17'),c=await attachEncounter(o);assert.equal(c.active,true);const p=c.root.getObjectByName('P_ValeBrokenPanel_debris_0'),q=p.position.clone();stabilize(c);assert.equal(c.status().snapshot.stage,'escape');c.tick(10000);assert.equal(c.status().snapshot.blocked,1);assert.ok(p.position.distanceTo(q)>.2);go(c,'SAFE_REROUTE');assert.equal(p.position.distanceTo(q),0);
 go(c,'NEXT_LEDGE');go(c,'NEXT_LEDGE');go(c,'RESCUE');for(let i=2;i<7;i++)go(c,'NEXT_LEDGE');go(c,'EXTRACT');assert.equal(c.status().snapshot.rescued['survey-team'],'rescued');assert.equal(c.status().snapshot.rescued['maintenance-team'],'skipped');assert.equal(c.status().snapshot.stage,'complete');assert.equal(c.status().currencyDelta,0);c.detach();
});
test('pause, retry and validated checkpoint restore same run, no duplicate collapse event',async()=>{
 const o=ctx('M17');let c=await attachEncounter(o);stabilize(c);c.pause();c.tick(10000);assert.equal(c.status().snapshot.blocked,null);c.resume();c.tick(10000);assert.equal(c.status().snapshot.blocked,1);c.reset();assert.equal(c.status().snapshot.blocked,null);const cp=c.checkpoint();c.detach();c=await attachEncounter({...o,checkpoint:cp});assert.ok(c.active);c.tick(10000);assert.equal(c.diagnostics().filter(x=>x.key==='collapse-once').length,1);c.detach();
});
test('broken anchors and loader rejection do not attach or subscribe',async()=>{
 const cut=templates[MAPPING.M07.visual].clone(true);cut.getObjectByName('P_WayfinderGateSector_inner_0').name='missing';let leases=0;
 for(const f of [async n=>n===MAPPING.M07.visual?cut:templates[n],async()=>{throw Error('decode failed')}]){const o=ctx('M07',{loadScene:f,acquireInput:()=>{leases++;return()=>{}}});const c=await attachEncounter(o);assert.equal(c.active,false);assert.equal(o.scene.children.length,0);}
 assert.equal(leases,0);
});
test('never resolving optional load times out; late result never attaches',async()=>{
 let resolve;const o=ctx('M07',{timeoutMs:10,loadScene:()=>new Promise(r=>{resolve=r})});const c=await attachEncounter(o);assert.equal(c.active,false);assert.match(c.reason,/deadline/);resolve(templates[MAPPING.M07.visual]);await new Promise(r=>setTimeout(r,5));assert.equal(o.scene.children.length,0);
});
test('failed camera lease rolls back input once, owns marker disposal, no shared mesh disposal',async()=>{
 let cleanup=0,shared=0,own=0;const orig=templates[MAPPING.M07.visual];orig.traverse(o=>{if(o.isMesh){o.geometry.addEventListener('dispose',()=>shared++);o.material.addEventListener('dispose',()=>shared++);}});
 const o=ctx('M07',{acquireInput:()=>()=>cleanup++,acquireCamera:({root})=>{root.getObjectByName('Objective_Marker_0').geometry.addEventListener('dispose',()=>own++);throw Error('lease unavailable');}});
 const c=await attachEncounter(o);assert.equal(c.active,false);assert.equal(cleanup,1);assert.equal(own,1);assert.equal(shared,0);assert.equal(o.scene.children.length,0);
});
test('abort in pending load leaves scene and camera untouched',async()=>{
 const ac=new AbortController();let leases=0;const o=ctx('M17',{signal:ac.signal,loadScene:()=>new Promise(()=>{}),acquireCamera:()=>leases++});const p=attachEncounter(o);ac.abort();const c=await p;assert.equal(c.active,false);assert.match(c.reason,/cancelled/);assert.equal(leases,0);assert.equal(o.scene.children.length,0);
});
test('invalid action and checkpoint run mismatch cannot write or attach',async()=>{
 const o=ctx('M07'),c=await attachEncounter(o);assert.equal(c.input({type:'SOURCE_PHASE_DONE',id:'bogus'}),false);const cp=c.checkpoint();c.detach();const d=await attachEncounter({...o,runId:'other',checkpoint:cp});assert.equal(d.active,false);assert.equal(o.scene.children.length,0);
});
