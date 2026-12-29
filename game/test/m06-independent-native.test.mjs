import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM06NativeAssets,createM06NativeGantry} from '../src/m06ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {Shoulder} from '../src/shoulder.js';
const assets=await loadM06NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))}),scene=new T.Scene(),w=createM06NativeGantry(scene,assets,{}),m=MISSIONS[5],v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
test.after(()=>{w.dispose();assets.dispose();});
const clear=(x,z,y)=>Math.min(...[...w.overhead.filter(b=>y<b.top-.015&&y+1.7>=b.bottom),...w.boxes.filter(b=>y<b.top-.015)].map(b=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ))));
test('Actual authored 160 raised beam sections have real visual ray contacts and block the native elevated capsule',()=>{
 assert.equal(w.overhead.length,160);let n=0;const ray=new T.Raycaster();
 for(const b of w.overhead){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,y=(b.bottom+b.top)/2,p=v(x,y,z),old=p.clone();ray.set(v(x,b.top+.1,z),v(0,-1,0));ray.far=.5+b.top-b.bottom;const hit=ray.intersectObject(w.group,true)[0];assert.ok(hit&&hit.point.y>=b.bottom-.01,[b,hit?.point.y]);w.resolveXZ(p,.45,y);assert.ok(p.distanceTo(old)>.02);assert.ok(w.supports(p.x,p.z,.45));n++;}
 assert.equal(n,160);const p=v(0,5,-28),old=p.clone();w.resolveXZ(p,.45,p.y);assert.ok(p.distanceTo(old)<.001);const g=v(0,.17,-28);w.resolveXZ(g,.45,g.y);assert.equal(g.z,-28);
});
test('Actual high native shoulder rays remain unobstructed through the real truss gaps and shorten against beams',()=>{
 let n=0,short=0;const ray=new T.Raycaster(),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o)&&!w.beacons.some(b=>o.parent===b.group))meshes.push(o);});for(const y of [3.5,5.0,7.0,9.0])for(const z of [-28,-15,-2,12,26])for(const x of [-1,0,1]){
 if(clear(x,z,y)<.45||!w.supports(x,z,.45))continue;for(let i=0;i<8;i++){const a=i*Math.PI/4,feet=v(x,y,z),dir=v(Math.sin(a),-.06,Math.cos(a)).normalize(),boom=new Shoulder();for(let j=0;j<40;j++)boom.step(1/60,'air',feet,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot),len=d.length();if(len<.08){short++;continue;}ray.set(boom.pivot,d.normalize());ray.far=len-.015;assert.equal(ray.intersectObjects(meshes,false).length,0,[feet.toArray(),boom.eye.toArray()]);if(len<4)short++;n++;}}
 assert.ok(n>200);assert.ok(short>0);console.log('M06 high actual shoulder clear',n,'shortened',short);
});
test('Native lower and elevated legitimate .25m capsule movements retain support, clear surfaces and never snap away',()=>{
 let ground=0;for(let x=-37;x<=37;x+=.5)for(let z=-39;z<=39;z+=.5){if(w.nav.clearance(x,z)<.45||!w.supports(x,z,.45))continue;for(let i=0;i<16;i++){const a=i*Math.PI/8,p=v(x+.25*Math.cos(a),.17,z+.25*Math.sin(a));w.resolveXZ(p,.45,p.y);assert.ok(w.nav.clearance(p.x,p.z)>=.44&&w.supports(p.x,p.z,.45)&&Math.hypot(p.x-x,p.z-z)<1);ground++;}}assert.equal(ground,214784);
 let elevated=0;for(const y of [3.2,4.8,5.8,7.8,9.8,11.8])for(let x=-8;x<=8;x+=.5)for(let z=-35;z<=32;z+=.75){if(clear(x,z,y)<.45||!w.supports(x,z,.45))continue;for(let i=0;i<16;i++){const a=i*Math.PI/8,p=v(x+Math.cos(a)*.25,y,z+Math.sin(a)*.25);w.resolveXZ(p,.45,y);assert.ok(clear(p.x,p.z,y)>=.44&&w.supports(p.x,p.z,.45)&&Math.hypot(p.x-x,p.z-z)<1,[x,y,z,i,p.toArray()]);elevated++;}}assert.equal(elevated,256672);
});
test('Resident source beacons remain independent and pad removal observers cannot strand resources',()=>{
 const s=new T.Scene(),a=createM06NativeGantry(s,assets,{}),old=a.gravPads.slice();let later=0;old[0].group.addEventListener('removed',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>later++);a.setGravPads(m.gravPads);assert.equal(later,1);assert.equal(a.gravPads.length,3);assert.ok(old.every(p=>!p.group.parent));
 for(const [i,[x,z]]of m.phases[1].points.entries()){a.setBeacon(i,x,z,true);assert.deepEqual(a.beacons[i].group.position.toArray(),[x,.17,z]);assert.ok(a.beacons[i].group.visible);a.setBeacon(i,x,z,false);assert.equal(a.beacons[i].group.visible,false);}
 const mesh=a.group.children.filter(o=>o.name.startsWith('M06_NativeBatch'));let end=0;mesh[0].geometry.addEventListener('dispose',()=>{throw Error('observer')});mesh.at(-1).geometry.addEventListener('dispose',()=>end++);a.group.addEventListener('removed',()=>{throw Error('observer')});a.dispose();a.dispose();assert.equal(end,1);assert.equal(s.children.length,0);
});
