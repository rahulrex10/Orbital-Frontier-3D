import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadM18ChapterAssets,createM18ChapterWorld,M18_VOIDS} from '../src/m18ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';
const a=await loadM18ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal});
const scene=new T.Scene(),w=createM18ChapterWorld(scene,a,PALETTES[0]),v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=v(0,-1,0);
function actualFloor(x,z,start=4.0){ray.set(v(x,start,z),down);ray.far=start;return ray.intersectObject(w.group,true)[0]?.point.y;}
test('independent actual standing-height floor audit of all spawn lattice, boss positions and native gate footprint',()=>{
 let count=0,maxdev=0;
 for(let x=-27;x<=27;x+=3)for(let z=-42;z<=27;z+=3){
  if(!w.supports(x,z,2)||w.nav.clearance(x,z)<2)continue;
  const y=actualFloor(x,z),dev=Math.abs(y-.17);assert.ok(Number.isFinite(y)&&dev<.10,[x,z,y]);maxdev=Math.max(maxdev,dev);count++;
 }
 assert.equal(count,w.stats.spots);
 for(let x=-12;x<=12;x++){const y=actualFloor(x,-26);assert.ok(Math.abs(y-.17)<.10,[x,y]);assert.ok(w.supports(x,-26,1.6));}
 // Actual 4.75m original gate piers used to intrude into the native causeway
 // by 1.375m and escape the old low ray test. Sample a high ray throughout
 // the newly cleared playable gate footprint, including left/right edges.
 for(let x=-6;x<=6;x+=.5)for(let z=-45;z<=-40;z+=.5){const y=actualFloor(x,z);assert.ok(Math.abs(y-.17)<.10,[x,z,y]);}
 assert.ok(maxdev<=.0851);
});
test('actual visible support under player footprint along both shaft edges and narrow causeway, no false floor in voids',()=>{
 let hits=0;
 const points=[];
 for(const b of M18_VOIDS.slice(0,2)){
  for(let z=b.minZ-.2;z<=b.maxZ+.2;z+=1.5)for(const x of [b.minX-.9,b.maxX+.9])points.push([x,z]);
  for(let x=b.minX-.2;x<=b.maxX+.2;x+=1.5)for(const z of [b.minZ-.9,b.maxZ+.9])points.push([x,z]);
 }
 for(let z=-44;z<=-31;z+=1)for(const x of [-6.0,0,6.0])points.push([x,z]);
 for(const [x,z]of points){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.5)continue;
  for(const [dx,dz]of [[0,0],[.36,0],[-.36,0],[0,.36],[0,-.36]]){const r=actualFloor(x+dx,z+dz,2.5);assert.ok(Math.abs(r-.17)<.11,[x,z,dx,dz,r]);hits++;}
 }
 assert.ok(hits>300);
 for(const b of M18_VOIDS){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert(!w.supports(x,z,.45));assert.ok(w.groundHeight(x,z)<-10);assert.equal(actualFloor(x,z,2.1),undefined,[x,z]);
  const p=v(x,.17,z);w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));assert.equal(w.groundHeight(p.x,p.z),.17);}
});
test('independent fuzz edge projection cannot strand original native avatar or brute in unsupported geometry',()=>{
 let cases=0;
 for(const b of M18_VOIDS)for(let x=b.minX-.6;x<=b.maxX+.6;x+=1.1)for(let z=b.minZ-.6;z<=b.maxZ+.6;z+=1.7)for(const r of [.45,.8,1.6]){
  const p=v(x,1.8,z);w.resolveXZ(p,r,p.y);assert(w.supports(p.x,p.z,r),[x,z,r,p.toArray()]);assert.equal(w.groundHeight(p.x,p.z),.17);cases++;
 }
 assert.ok(cases>1200);
});
test('actual off-edge visible pier and separated ring sector cover stops camera/shot without filling the gate aperture',()=>{
 const gate=w.group.getObjectByName('M18_HollowGate_OriginalSectors');assert(gate);
 assert.equal(w.overhead.length,6);
 assert.ok(w.overhead.every(b=>b.maxZ<-46.45));
 const pierBoxes=w.boxes.filter(b=>b.minZ<-43&&b.maxZ>-45&&b.top>2.5&&Math.abs(b.maxX-b.minX)>4);assert.equal(pierBoxes.length,2);assert.ok(pierBoxes.every(b=>b.minX>7.45||b.maxX<-7.45));
 assert.ok(cover(v(4,2,-44.5),v(12,2,-44.5),w,null,false,.25).t<1);
 assert.ok(cover(v(0,2,-44),v(0,2,-50),w,null,false,.25).t<1);
 // At genuine aperture height the six independently bounded ring sectors
 // leave a clear central ray. Legacy AABB cover would incorrectly fill it.
 assert.equal(cover(v(0,8.5,-44),v(0,8.5,-50),w,null,false,.05).t,Infinity);
});
