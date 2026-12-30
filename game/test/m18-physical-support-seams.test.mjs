import test from 'node:test';import assert from 'node:assert/strict';
import './nodeImageShim.mjs';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM18ChapterAssets,createM18ChapterWorld} from '../src/m18ChapterWorld.js';
const a=await loadM18ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),s=new T.Scene(),w=createM18ChapterWorld(s,a,{});s.updateMatrixWorld(true);
const src=await fs.readFile(new URL('../src/m18ChapterWorld.js',import.meta.url),'utf8'),slabs=JSON.parse(src.match(/const slabs=(\[.*?\]);/)[1]);const xs=[...new Set(slabs.flatMap(r=>r.slice(0,2)))],zs=[...new Set(slabs.flatMap(r=>r.slice(2)))]; const ry=new T.Raycaster(), down=new T.Vector3(0,-1,0);
function hit(x,z){ry.set(new T.Vector3(x,.4,z),down);ry.far=.35;return ry.intersectObject(w.group,true).some(h=>Math.abs(h.point.y-.17)<.1);}
test.after(()=>{w.dispose();a.dispose();});
test('M18 exact unsupported deck/void seams never report native floor',()=>{
 let samples=0,unsupported=0,supported=0,rayClear=0;
 const seen=new Set(),points=[];
 for(const x of xs)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=1)points.push([x,z]);
 for(const z of zs)for(let x=Math.min(...xs);x<=Math.max(...xs);x+=1)points.push([x,z]);
 for(const [x,z]of points){const key=x+','+z;if(seen.has(key))continue;seen.add(key);samples++;
  const actual=slabs.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
  if(!actual){unsupported++;assert.equal(w.supports(x,z,0),false,key);assert.equal(w.groundHeight(x,z),-32,key);if(!hit(x,z))rayClear++;}
  else{supported++;assert.equal(w.supports(x,z,0),true,key);assert.equal(w.groundHeight(x,z),.17,key);}
 }
 assert.ok(samples>500&&unsupported>50&&supported>200&&rayClear>50);
 console.log('M18 closed slab seams',{samples,unsupported,supported,rayClear});
});
test('M18 native unsupported exact surface ray is clear while actual shared deck seam remains supported',()=>{
 const [x,z]=[-30, -40],[u,v]=[-12, -20];assert.equal(hit(x,z),false);assert.equal(w.supports(x,z,0),false);assert.equal(w.groundHeight(x,z),-32);
 assert.equal(w.supports(u,v,0),true);assert.equal(w.groundHeight(u,v),.17);assert.ok(hit(u,v)||hit(u+.001,v+.001)||hit(u-.001,v-.001));
});
