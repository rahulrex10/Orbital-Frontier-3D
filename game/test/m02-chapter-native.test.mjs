import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM02NativeAssets,createM02NativeTerraces} from '../src/m02ChapterWorld.js';import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {cameraRelative} from '../src/groundOrbit.js';import {Input} from '../src/input.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM02NativeAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM02NativeTerraces(scene,a,PALETTES[0]),m=MISSIONS[1],v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=v(0,-1,0),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});
const floor=(x,z,y=15)=>{ray.set(v(x,y,z),down);ray.far=y+2;return ray.intersectObjects(meshes,false)[0]?.point.y;},near=(a,b,d=.001)=>assert(Math.abs(a-b)<d,[a,b]);
test.after(()=>{w.dispose();a.dispose();});
test('QA-only actual Sunstone terrain, original race, exact 4/1 stock waves, exact raised east beacon and pads',()=>{
 assert(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',1));assert(!chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1&chapterWorlds=0',1));assert(!chapterWorldReview('',1));
 assert.equal(w.chapterId,'M02.sunstoneTerraceApproach');assert.equal(w.stats.ramps,2);assert.equal(m.phases[0].mode,'race');assert.deepEqual(m.phases[1].groups,[['drone',4],['walker',1]]);assert.deepEqual(m.phases[2].pos,[34,20]);assert.equal(m.reward,150);
 assert.equal(chapterGeographyReport('?qaMissionSelect=1&shatteredOrbitPreview=1',1,w,null).status,'active');assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 near(w.groundHeight(34,20),1.01);near(w.gravPads[1].y,.45);assert(w.group.children.some(o=>o.name.startsWith('M02_Original_Supporting_Bridge')));
});
test('actual high floor footprint and exact continuous physical ramp support; no phantom canyon ground',()=>{
 let n=0;for(let x=-37;x<=39;x+=1.6)for(let z=-31;z<=31;z+=1.6){if(w.nav.clearance(x,z)<.65||!w.supports(x,z,.45))continue;for(const [dx,dz]of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){const y=floor(x+dx,z+dz),h=w.groundHeight(x+dx,z+dz);assert(Math.abs(y-h)<.065,[x,z,dx,dz,y,h]);n++;}}
 assert(n>4500);console.log('M02 full standing-height actual floor rays',n);
 for(const z of [-29,-16,7,12,29,33])for(const x of [12.5,16,20,23.5]){assert(!w.supports(x,z,0));assert(w.groundHeight(x,z)<-10);const y=floor(x,z,2);assert(y===undefined||y<0,[x,z,y]);}
 for(const z of [-5,20])for(let x=12;x<=24;x+=.125){const y=w.groundHeight(x,z);near(y,.17+.84*(x-12)/12,.0001);near(floor(x,z),y,.012);assert(w.supports(x,z,.45));}
 assert.equal(cover(v(11,1.5,20),v(25,1.5,20),w,null,false,.05).t,Infinity);assert(cover(v(17,1.8,20),v(17,-.5,20),w,null,false,.05).t<1);
});
test('actual safe native wave counts across legal source hero lattice',()=>{
 let n=0;for(let x=-36;x<=38;x+=3)for(let z=-30;z<=30;z+=3){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.6)continue;for(const [kind,count]of m.phases[1].groups){const p=w.spawnPoints(count,kind==='turret'?16:18,46,[[x,z]]);assert.equal(p.length,count);for(const [px,pz]of p){assert(w.supports(px,pz,2));assert(w.nav.clearance(px,pz)>=2);assert(Math.hypot(px-x,pz-z)>=10);assert(w.nav.findPath(px,pz,0,11,.8));}n++;}}
 assert(n>300);console.log('M02 exact native wave cases',n);
});
test('30/60Hz actual native camera-relative ascent and descent, both bridges, actual shoulder clearance',()=>{
 let cameraN=0,maxStep=0;for(const hz of [30,60]){const p=v(0,.17,11);for(const [tx,tz]of [[10,20],[26,20],[34,20],[26,-5],[10,-5],[-16,-6]]){
  const path=w.nav.findPath(p.x,p.z,tx,tz,.8);assert(path?.length>=2,[p,tx,tz]);
  for(const t of path.slice(1))for(let i=0;i<3000&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,s=Math.min(d,4.2/hz),k=cameraRelative(yaw,0,-1),old=p.y;p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));p.y=w.groundHeight(p.x,p.z,p.y);maxStep=Math.max(Math.abs(p.y-old),maxStep);
   if(hz===60&&i%20===0)for(const angle of [yaw,yaw+Math.PI/2,yaw-Math.PI/2]){const boom=new Shoulder(),dir=v(Math.sin(angle),-.08,Math.cos(angle)).normalize();for(let j=0;j<25;j++)boom.step(1/60,'hip',p,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot);if(d.length()>.08){ray.set(boom.pivot,d.normalize());ray.far=boom.eye.distanceTo(boom.pivot)-.015;assert.equal(ray.intersectObjects(meshes,false).length,0,[p.toArray(),boom.eye.toArray()]);cameraN++;}}}
  assert(Math.hypot(p.x-tx,p.z-tz)<.12,[p,tx,tz]);near(p.y,w.groundHeight(tx,tz),.02);}
 }
 assert(maxStep<.012);assert(cameraN>80);console.log('M02 actual camera rays',cameraN,'max per-step floor change m',maxStep);
});
test('radius-safe edge fuzz, no void seam queries, native keyboard/touch same movement basis',()=>{let n=0;for(let x=-40;x<=42;x+=1.5)for(let z=-34;z<=34;z+=1.5)for(const r of [.45,.8,1.6]){const p=v(x,Math.max(.17,w.groundHeight(x,z)),z);w.resolveXZ(p,r,p.y);assert(w.supports(p.x,p.z,r),[p,x,z,r]);assert(w.groundHeight(p.x,p.z)>=.17);n++;}assert(n>7000);
 const axis=(device,x,y)=>{const ctx={keys:new Set(),_stick:{x:0,y:0,id:null},gamepad:()=>null,cruise:false};if(device==='keyboard'){if(x)ctx.keys.add(x>0?'KeyD':'KeyA');if(y)ctx.keys.add(y>0?'KeyW':'KeyS');}else ctx._stick={x,y:-y,id:1};Input.prototype.poll.call(ctx,1/60);return[ctx.moveX,ctx.moveY];};for(const [x,y]of [[1,0],[-1,0],[0,1],[0,-1]])assert.deepEqual(axis('keyboard',x,y),axis('touch',x,y));
});
test('partial/canceled pinned load disposal and reusable native world only owns clones',async()=>{const loader=new GLTFLoader(),roots=[];const capture={parseAsync:async(b,p)=>{const g=await loader.parseAsync(b,p),rs=new Set();g.scene.traverse(o=>{if(o.geometry)rs.add(o.geometry);for(const m of [o.material].flat())if(m)rs.add(m);});const r={n:0,s:rs.size};for(const x of rs)x.addEventListener('dispose',()=>r.n++);roots.push(r);return g;}};
 await assert.rejects(load({loader:capture,fetchAsset:n=>n.includes('collisions')?new Uint8Array([0,1]):read(n)}),/SHA/);assert.equal(roots[0].n,roots[0].s);
 let release,started;const hold=new Promise(r=>release=r),start=new Promise(r=>started=r),ac=new AbortController(),pending=load({signal:ac.signal,loader:{parseAsync:async(b,p)=>{const g=await capture.parseAsync(b,p);started();await hold;return g;}}});await start;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.equal(roots[1].n,roots[1].s);
 const s=new T.Scene(),x=createM02NativeTerraces(s,a,{});x.dispose();x.dispose();assert.equal(s.children.length,0);const y=createM02NativeTerraces(s,a,{});assert.equal(x.stats.spots,y.stats.spots);y.dispose();
});
