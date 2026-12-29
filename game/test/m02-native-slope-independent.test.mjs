import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM02NativeAssets,createM02NativeTerraces} from '../src/m02ChapterWorld.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {MISSIONS} from '../src/story.js';
const a=await loadM02NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))}),s=new T.Scene(),w=createM02NativeTerraces(s,a,{}),v=(x,y,z)=>new T.Vector3(x,y,z);s.updateMatrixWorld(true);
const ray=new T.Raycaster(),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});
function rayHits(a,b){const d=b.clone().sub(a);ray.set(a,d.clone().normalize());ray.far=d.length();return ray.intersectObjects(meshes,false);}
const distance=(x,z,b)=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ?-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z):Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
const clear=(x,z,y)=>Math.min(...w.boxes.filter(b=>y<b.top-.015).map(b=>distance(x,z,b)));
test.after(()=>{w.dispose();a.dispose();});
test('actual 4 sloped rail edges: high camera/shot and supported jet capsule clear only above local surface; low geometry blocks',()=>{
 let n=0;for(const z of [-11,1,14,26])for(let x=13;x<=23;x+=.5){const insideSign=(z===-11||z===14)?1:-1,h=w.groundHeight(x,z),high=h+.99,low=h+.6;
  const A=v(x,high,z-insideSign*1.2),B=v(x,high,z+insideSign*1.2);assert.equal(rayHits(A,B).length,0);assert.equal(cover(A,B,w).t,Infinity,[x,z,high]);
  const C=v(x,low,z-insideSign*1.2),D=v(x,low,z+insideSign*1.2);assert(rayHits(C,D).length>0,[x,z,low]);assert(cover(C,D,w).t<1);
  const p=v(x,high,z+insideSign*.47),o=p.clone();assert(w.supports(p.x,p.z,.45));w.resolveXZ(p,.45,p.y);assert(p.distanceTo(o)<.001,[x,z,p.toArray()]);
  const g=v(x,h,z+insideSign*.47),old=g.clone();w.resolveXZ(g,.45,g.y);assert(g.distanceTo(old)>.02&&clear(g.x,g.z,g.y)>=.44);n++;
 }
 assert.equal(n,84);console.log('M02 exact sloped rail actual ray pairs/capsules',n);
});
test('rise contact envelope never lets a near-horizontal native shot clip visible slope and remains within .25m conservative interval',()=>{
 let n=0;for(const z of [-5,20])for(let x=12.4;x<23.9;x+=.25){
 const y=w.groundHeight(x,z)-.008,A=v(x-.18,y,z),B=v(x+.18,y,z),hit=rayHits(A,B)[0],t=cover(A,B,w).t;
 assert(hit,[x,z,y]);const actual=A.distanceTo(hit.point)/A.distanceTo(B);assert(t<=actual+1e-5,[x,z,y,t,actual]);assert((actual-t)*A.distanceTo(B)<=.25+1e-4);n++;
 const above=v(x,w.groundHeight(x,z)+.06,z),end=v(x+.15,above.y,z);assert.equal(rayHits(above,end).length,0);assert.equal(cover(above,end,w).t,Infinity);
 }
 assert(n>80);console.log('M02 actual sloped deck contact probes',n);
});
test('legal native short movements across lower and raised terrain, including smooth bridge ascent and high jet',()=>{
 let n=0;for(const dy of [0,.9,1.25,2.5,4.5])for(let x=-36;x<=38;x+=1)for(let z=-30;z<=30;z+=1){if(!w.supports(x,z,.45))continue;const y=w.groundHeight(x,z)+dy;if(clear(x,z,y)<.45)continue;
 for(let i=0;i<8;i++){const theta=i*Math.PI/4,p=v(x+.25*Math.cos(theta),y,z+.25*Math.sin(theta));w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45)&&clear(p.x,p.z,y)>=.44&&Math.hypot(p.x-x,p.z-z)<1,[x,y,z,p.toArray()]);n++;}}
 assert(n>100000);console.log('M02 native legal short capsule samples',n);
});
test('exact closed slab seam guard and throwing pad removal leave original resources safely',()=>{
 for(const [x,z] of [[12,-34],[40,-25],[20,12],[24,-20]]){assert.equal(w.groundHeight(x,z),-32);assert(!w.supports(x,z,0));}
 for(const [x,z] of [[12,-5],[24,-5],[12,20],[24,20]]){assert(w.supports(x,z,0));const ground=w.groundHeight(x,z),hit=rayHits(v(x,ground+1,z),v(x,ground-.1,z))[0];assert(hit&&Math.abs(hit.point.y-ground)<.02);}
 const t=new T.Scene(),g=createM02NativeTerraces(t,a,{}),old=g.gravPads.slice();let count=0;old[0].group.addEventListener('removed',()=>{throw Error('observer')});old.at(-1).ring.geometry.addEventListener('dispose',()=>count++);
 g.setGravPads(MISSIONS[1].gravPads);assert.equal(count,1);assert(old.every(p=>!p.group.parent));assert.equal(g.gravPads.length,MISSIONS[1].gravPads.length);g.dispose();assert.equal(t.children.length,0);
});
