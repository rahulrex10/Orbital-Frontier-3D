import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM06NativeAssets,createM06NativeGantry} from '../src/m06ChapterWorld.js';import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {cameraRelative} from '../src/groundOrbit.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM06NativeAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM06NativeGantry(scene,a,PALETTES[0]),m=MISSIONS[5],v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=v(0,-1,0),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o)&&!w.beacons.some(b=>o.parent===b.group))meshes.push(o);});
const floor=(x,z,y=4.5)=>{ray.set(v(x,y,z),down);ray.far=y;return ray.intersectObjects(meshes,false)[0]?.point.y;};
test.after(()=>{w.dispose();a.dispose();});
test('native QA registration, exact original M06 two wave groups/rescue anchors and grav pads',()=>{
 assert(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',5));assert(!chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1&chapterWorlds=0',5));assert(!chapterWorldReview('',5));
 assert.equal(w.chapterId,'M06.damagedGantry');assert.equal(w.stats.bridges,5);assert.deepEqual(m.phases[0].groups,[['walker',2],['drone',4]]);assert.deepEqual(m.phases[1].points,[[30,-28],[-32,6],[6,34]]);assert.equal(m.reward,260);
 assert.equal(chapterGeographyReport('?qaMissionSelect=1&shatteredOrbitPreview=1',5,w,null).status,'active');
 assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 for(const [i,[x,z]]of m.phases[1].points.entries()){w.setBeacon(i,x,z,true);assert(w.beacons[i].group.visible);assert.deepEqual(w.beacons[i].group.position.toArray(),[x,.17,z]);w.setBeacon(i,x,z,false);assert(!w.beacons[i].group.visible);}
});
test('actual standing-height floor footprint, no invisible ground in shaft, real elevated cover',()=>{
 let count=0;for(let x=-37;x<=37;x+=1.5)for(let z=-39;z<=39;z+=1.5){
  if(w.nav.clearance(x,z)<.6||!w.supports(x,z,.45))continue;
  for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){const y=floor(x+dx,z+dz);assert.ok(Math.abs(y-.17)<.06,[x,z,dx,dz,y]);count++;}
 }
 assert.ok(count>4500);console.log('M06 exact floor ray footprint probes',count);
 let high=0,raised=0;for(let x=-36;x<=36;x+=2.8)for(let z=-38;z<=38;z+=2.8){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.6)continue;
  const y=floor(x,z,15);if(y>.23){assert(y>=4.699&&w.overhead.some(b=>x>=b.minX-.001&&x<=b.maxX+.001&&z>=b.minZ-.001&&z<=b.maxZ+.001&&y>=b.bottom-.001&&y<=b.top+.001),[x,z,y]);raised++;}else assert(Math.abs(y-.17)<.06);high++;}
 assert(high>300&&raised>0);console.log('M06 actual 15m high floor/raised cover rays',high,raised);
 for(const [x,z]of [[-13,-28],[-13,-2],[-13,20],[13,-38],[13,-19],[13,0],[13,21],[-28,30],[28,30]]){assert(!w.supports(x,z,.45));assert(w.groundHeight(x,z)<-10);assert.equal(floor(x,z,2),undefined,[x,z]);}
 for(const [a,b,c,d]of [[-17,-9,-18,-6],[-17,-9,2,14],[9,17,-34,-22],[9,17,-17,-5],[9,17,3,15]])for(let x=a;x<=b;x+=.5){const z=(c+d)/2;assert(w.supports(x,z,.45));assert.equal(w.groundHeight(x,z),.17);assert(Math.abs(floor(x,z,2)-.17)<.06);}
 assert(w.overhead.every(b=>b.bottom>=4.699));const b=w.overhead[0];assert(cover(v(b.minX-.5,(b.bottom+b.top)/2,(b.minZ+b.maxZ)/2),v(b.maxX+.5,(b.bottom+b.top)/2,(b.minZ+b.maxZ)/2),w,null,false,.08).t<1);
 assert(cover(v(0,2,-28),v(0,2,-15),w,null,false,.15).t===Infinity);
});
test('all native waves exact safe capacity throughout legal source player lattice',()=>{
 let n=0;for(let x=-36;x<=36;x+=3)for(let z=-36;z<=36;z+=3){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.6)continue;for(const [kind,count]of m.phases[0].groups){const p=w.spawnPoints(count,kind==='turret'?16:18,46,[[x,z]]);assert.equal(p.length,count);for(const [px,pz]of p){assert(w.supports(px,pz,2));assert(w.nav.clearance(px,pz)>=2);assert(Math.hypot(px-x,pz-z)>=10);assert(w.nav.findPath(px,pz,0,11,.8));}n++;}}
 assert(n>300);console.log('M06 exact source wave cases',n);
});
test('actual bent native camera-relative routes at 30/60Hz, grounded shelter entries and actual shoulder camera clear',()=>{
 let total=0;for(const hz of [30,60]){const p=v(0,.17,11);for(const [tx,tz]of m.phases[1].points){
   const path=w.nav.findPath(p.x,p.z,tx,tz,.8);assert(path?.length>1,[p,tx,tz]);
   for(const t of path.slice(1))for(let i=0;i<2400&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){
    const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,k=cameraRelative(yaw,0,-1),s=Math.min(d,4.2/hz);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));
    if(hz===60&&i%25===0){const boom=new Shoulder(),dir=v(Math.sin(yaw),-.08,Math.cos(yaw)).normalize();for(let j=0;j<30;j++)boom.step(1/60,'hip',p,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot);if(d.length()>.08){ray.set(boom.pivot,d.normalize());ray.far=boom.eye.distanceTo(boom.pivot)-.015;assert.equal(ray.intersectObjects(meshes,false).length,0,[p.toArray(),boom.eye.toArray()]);total++;}}
   }
   assert(Math.hypot(p.x-tx,p.z-tz)<.12,[p,tx,tz]);}
 }
 assert(total>80);console.log('M06 actual bent camera rays',total);
});
test('grounded/elevated edge fuzz resolves out of unsupported shaft with native radius and no hidden floor',()=>{let n=0;for(let x=-40;x<=40;x+=1.3)for(let z=-42;z<=42;z+=1.3)for(const r of [.45,.8,1.6]){const p=v(x,.17,z);w.resolveXZ(p,r,p.y);assert(w.supports(p.x,p.z,r),[p,x,z,r]);assert.equal(w.groundHeight(p.x,p.z),.17);n++;}assert(n>10000);});
test('pin rejection, partial and late cancellation disposal, repeated scene no shared asset destruction',async()=>{
 const loader=new GLTFLoader(),roots=[];const capture={parseAsync:async(b,p)=>{const g=await loader.parseAsync(b,p),rs=new Set();g.scene.traverse(o=>{if(o.geometry)rs.add(o.geometry);for(const m of [o.material].flat())if(m)rs.add(m);});const r={n:0,s:rs.size};for(const x of rs)x.addEventListener('dispose',()=>r.n++);roots.push(r);return g;}};
 await assert.rejects(load({loader:capture,fetchAsset:n=>n.includes('collisions')?new Uint8Array([0,1]):read(n)}),/SHA/);assert.equal(roots[0].n,roots[0].s);
 let release,started;const hold=new Promise(r=>release=r),start=new Promise(r=>started=r),ac=new AbortController(),pending=load({signal:ac.signal,loader:{parseAsync:async(b,p)=>{const g=await capture.parseAsync(b,p);started();await hold;return g;}}});await start;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.equal(roots[1].n,roots[1].s);
 const s=new T.Scene(),x=createM06NativeGantry(s,a,{});x.dispose();x.dispose();assert.equal(s.children.length,0);const y=createM06NativeGantry(s,a,{});assert.equal(y.stats.spots,w.stats.spots);y.dispose();
});
