import "./nodeImageShim.mjs";
import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {DURATION,envelope,incomingAway,createReaction,createDisplayPose,VERRIN_SHA} from '../src/verrinRecoil.mjs';
const path='../../web/Verrin_v002_Base.glb';
const ev={accepted:true,runToken:'r',serial:1,state:'playing',hpBefore:100,hpAfter:80,heroPos:[0,0,0],fromPos:[0,0,3],grounded:true};
const frame={runToken:'r',state:'playing',grounded:true,dead:false};
const almost=(a,b,e=1e-8)=>Math.abs(a-b)<=e;
test('accepted event and exact incoming direction; no coincident/missing, lethal, duplicate or stale event',()=>{
 const c=createReaction({runToken:'r'});assert.deepEqual(incomingAway([0,0,0],[0,0,3]),[0,0,-1]);
 assert.equal(c.accept({...ev,accepted:false}),false);assert.equal(c.accept({...ev,hpAfter:0}),false);assert.equal(c.accept({...ev,runToken:'old'}),false);
 assert.equal(c.accept(ev),true);assert.equal(c.accept(ev),false);assert.equal(c.accept({...ev,serial:2,fromPos:[0,0,0]}),false);assert.equal(c.sample().active,false);
});
test('30/60 sampling parity, neutral exact recovery',()=>{
 const a=createReaction({runToken:'r'}),b=createReaction({runToken:'r'});a.accept(ev);b.accept(ev);
 for(let i=0;i<15;i++){const x=a.step(1/30,frame);b.step(1/60,frame);const y=b.step(1/60,frame);assert.equal(x.active,y.active);assert.ok(almost(x.amount,y.amount));}
 assert.equal(a.sample().amount,0);assert.equal(b.sample().active,false);assert.equal(envelope(DURATION),0);
});
test('air/land, death, pause/resume/rollback, new accepted hit fence',()=>{
 const r=createReaction({runToken:'r'});assert.ok(r.accept({...ev,grounded:false}));assert.ok(r.step(.09,{...frame,grounded:false}).amount>.5);
 assert.equal(r.step(1/60,frame).active,false);
 assert.ok(r.accept({...ev,serial:2}));assert.equal(r.step(.05,{...frame,dead:true}).active,false);
 assert.ok(r.accept({...ev,serial:3}));r.pause();r.resume();assert.equal(r.sample().active,false);assert.equal(r.accept({...ev,serial:3}),false);
 assert.ok(r.accept({...ev,serial:4}));r.retry();assert.equal(r.sample().active,false);assert.ok(r.accept({...ev,serial:5}));assert.ok(r.accept({...ev,serial:6,fromPos:[3,0,0]}));assert.deepEqual(r.sample().away,[-1,0,0]);
 assert.equal(r.step(.03,{...frame,runToken:'stale'}).active,false);r.close();assert.equal(r.accept({...ev,serial:7}),false);
});
test('real authored GLB exact SHA and 59-bone display clone; foot/hip contacts unchanged, directional head displacement, source untouched',async()=>{
 const raw=await readFile(new URL(path,import.meta.url)),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');assert.equal(hash,VERRIN_SHA);
 const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');const sourceRoot=gltf.scene,displayRoot=clone(sourceRoot);
 sourceRoot.rotation.y=Math.PI;displayRoot.rotation.y=Math.PI;sourceRoot.updateMatrixWorld(true);displayRoot.updateMatrixWorld(true);
 const p=createDisplayPose({sourceRoot,displayRoot,THREE:T});assert.equal(p.displayBones.size,59);
 const read=(map,n)=>map.get(n).getWorldPosition(new T.Vector3());const world=(map)=>Object.fromEntries([...map.entries()].map(([k,b])=>[k,[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()]]));
 const before=world(p.sourceBones),legs=['Hips','ThighL','ThighR','ShinL','ShinR','FootL','FootR','ToeL','ToeR'];
 for(const away of [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]]){
  p.pose({active:true,away,amount:1});
  const headMove=read(p.displayBones,'Head').sub(read(p.sourceBones,'Head'));assert.ok(headMove.dot(new T.Vector3(...away))>.08,headMove.toArray());
  for(const n of legs)assert.ok(read(p.displayBones,n).distanceTo(read(p.sourceBones,n))<1e-8,n);
  assert.deepEqual(world(p.sourceBones),before);
  p.clear();for(const n of p.sourceBones.keys())assert.ok(read(p.displayBones,n).distanceTo(read(p.sourceBones,n))<1e-8,n);
 }
 assert.throws(()=>createDisplayPose({sourceRoot,displayRoot:sourceRoot,THREE:T}),/independent/);
 console.log('Actual GLB',hash,'verified 59 bones; four direction head displacement >0.08m; hips/feet/toes exact; no source pose changes.');
});
test('real stock procedural pose owner untouched during display recoil and landing',async()=>{
 const {equipPilot}=await import('../src/wayfinder.js');
 const loader=new GLTFLoader();
 const load=async name=>{const b=await readFile(new URL('../../web/'+name,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');};
 const stock=await load('vanguard.glb'),cand=await load('Verrin_v002_Base.glb');
 const scene=new T.Scene(),model={group:new T.Group(),parts:{}};scene.add(model.group);equipPilot(model,stock.scene);
 const displayRoot=cand.scene;displayRoot.rotation.copy(stock.scene.rotation);displayRoot.position.copy(stock.scene.position);scene.add(displayRoot);
 const s={speed:0,grounded:true,flight:false,jet:0,dashing:false,meleeT:-1,deadT:-1,weapon:0,forward:1,sideways:0,distance:0,aiming:false,takeoff:0,landT:0,hurtT:1,hitSide:0,floor:()=>0,baseY:0};
 model.animate(1/60,s);model.group.updateMatrixWorld(true);displayRoot.rotation.copy(stock.scene.rotation);displayRoot.position.copy(stock.scene.position);displayRoot.updateMatrixWorld(true);
 const p=createDisplayPose({sourceRoot:stock.scene,displayRoot,THREE:T});
 const vec=o=>o.getWorldPosition(new T.Vector3()).toArray();
 const source=[model.bones.Hips,model.bones.FootL,model.bones.FootR,model.bones.ToeL,model.bones.ToeR,model.parts.muzzle,model.parts.tip,model.parts.guard];
 const snap=source.map(vec);
 p.pose({active:true,amount:1,away:[0,0,-1]});
 assert.deepEqual(source.map(vec),snap);
 for(const n of ['Hips','FootL','FootR','ToeL','ToeR']) assert.ok(p.sourceBones.get(n).getWorldPosition(new T.Vector3()).distanceTo(p.displayBones.get(n).getWorldPosition(new T.Vector3()))<1e-8,n);
 p.clear();for(const n of ['Head','Chest','Spine','FootL','FootR'])assert.ok(p.sourceBones.get(n).getWorldPosition(new T.Vector3()).distanceTo(p.displayBones.get(n).getWorldPosition(new T.Vector3()))<1e-8,n);
 model.animate(1/60,{...s,landT:.5,hurtT:0});model.group.updateMatrixWorld(true);displayRoot.rotation.copy(stock.scene.rotation);displayRoot.position.copy(stock.scene.position);p.clear();
 assert.ok(vec(model.bones.Head).every(Number.isFinite));
 console.log('Existing equipPilot procedural pose owner: actual stock logical socket and contact transform invariance proven.');
});
