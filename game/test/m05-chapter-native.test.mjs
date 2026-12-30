import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM05ChapterAssets,createM05ChapterWorld,M05_VOIDS,restoredM05Choice} from '../src/m05ChapterWorld.js';import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {cameraRelative} from '../src/groundOrbit.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM05ChapterAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM05ChapterWorld(scene,a,PALETTES[1]),m=MISSIONS[4],v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=v(0,-1,0),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});
const floor=(x,z,y=4.5)=>{ray.set(v(x,y,z),down);ray.far=y;return ray.intersectObjects(meshes,false)[0]?.point.y;};
test.after(()=>{w.dispose();a.dispose();});
test('native QA registration, original M05 objectives, archive story, choice and pad coordinates intact',()=>{
 assert(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',4));assert(!chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1&chapterWorlds=0',4));assert(!chapterWorldReview('',4));
 assert.equal(w.chapterId,'M05.meridianMarket');assert.equal(w.stats.tileCount,67);assert.deepEqual(m.phases[0].groups,[['turret',3],['drone',4]]);assert.equal(m.phases[1].mode,'dogfight');assert.deepEqual(m.phases[2].pos,[0,-40]);assert.equal(m.reward,240);
 assert.equal(chapterGeographyReport('?qaMissionSelect=1&shatteredOrbitPreview=1',4,w,null).status,'active');
 assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
});
test('full height floor rays and footprint, no hidden ground in voids, overhead is above avatar',()=>{
 let count=0;for(let x=-27;x<=27;x+=1.25)for(let z=-45;z<=31;z+=1.25){
  if(w.nav.clearance(x,z)<.6||!w.supports(x,z,.45))continue;
  for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){const y=floor(x+dx,z+dz);assert.ok(Math.abs(y-.17)<.11,[x,z,dx,dz,y]);count++;}
 }
 assert.ok(count>3000);console.log('Measured native floor footprint rays',count);
 for(const b of M05_VOIDS){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert(!w.supports(x,z,.45));assert(w.groundHeight(x,z)<-10);assert.equal(floor(x,z,2),undefined);}
 assert(w.overhead.every(b=>b.bottom>=4.8));assert.equal(cover(v(0,2,-23),v(0,2,-36),w,null,false,.15).t,Infinity);
 const b=w.overhead[0],x=(b.minX+b.maxX)/2;assert.equal(w.overhead.length,48);assert(cover(v(x,(b.bottom+b.top)/2,b.maxZ+1),v(x,(b.bottom+b.top)/2,b.minZ-1),w,null,false,.15).t<1);
});
test('source native waves 3/4, full safe spawn capacity across legal hero grid',()=>{
 let n=0;for(let x=-27;x<=27;x+=3)for(let z=-42;z<=30;z+=3){if(w.nav.clearance(x,z)<.6||!w.supports(x,z,.45))continue;for(const [k,qty]of m.phases[0].groups){const pts=w.spawnPoints(qty,k==='turret'?16:18,46,[[x,z]]);assert.equal(pts.length,qty);for(const p of pts){assert(w.supports(...p,2));assert(w.nav.clearance(...p)>=2);assert(Math.hypot(p[0]-x,p[1]-z)>=10);assert(w.nav.findPath(...p,0,11,.8));}n++;}}
 assert(n>300);console.log('Exact source wave cases',n);
});
test('native camera inputs at 30 and 60Hz navigate from spawn through both choice pads and exact archive goal',()=>{
 for(const hz of [30,60])for(const [tx,tz]of [[...m.choice.zoneA],[...m.choice.zoneB],[0,-40]]){
   const p=v(0,.17,11),path=w.nav.findPath(p.x,p.z,tx,tz,.75);assert(path?.length>1);
   for(const t of path.slice(1))for(let i=0;i<2400&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){
    const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),yaw=Math.PI,k=cameraRelative(yaw,-Math.cos(yaw)*dx/d+Math.sin(yaw)*dz/d,Math.sin(yaw)*dx/d+Math.cos(yaw)*dz/d),s=Math.min(d,4.2/hz);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));}
   assert(Math.hypot(p.x-tx,p.z-tz)<.12,[p,tx,tz]);
 }
});
test('shaft corner collision recovery and visible rails with no phantom floor',()=>{let n=0;for(const b of M05_VOIDS)for(let x=b.minX-.5;x<=b.maxX+.5;x+=1.4)for(let z=b.minZ-.5;z<=b.maxZ+.5;z+=1.4)for(const r of [.45,.8,1.6]){const p=v(x,1.6,z);w.resolveXZ(p,r,p.y);assert(w.supports(p.x,p.z,r));n++;}assert(n>1500);});
test('pin reject, load cancellation, owned clone disposal and repeated scene',async()=>{await assert.rejects(load({fetchAsset:()=>new Uint8Array([0,1])}),/SHA/);const ac=new AbortController();ac.abort();await assert.rejects(load({signal:ac.signal}),/cancelled/);const s=new T.Scene(),n=createM05ChapterWorld(s,a,{});n.dispose();n.dispose();assert.equal(s.children.length,0);const x=createM05ChapterWorld(s,a,{});assert.equal(x.stats.spots,w.stats.spots);x.dispose();});
test('exact source choice receipt only restored for its native QA retry; no wrong branch or tamper',()=>{const c=m.choice;for(const b of ['A','B']){const r={id:c.id,title:c['title'+b],flag:c['flag'+b],reward:c['reward'+b]},choices={[c.id]:r.flag};assert(restoredM05Choice(w,4,0,c,r,choices));assert(!restoredM05Choice(w,4,0,c,{...r,reward:r.reward+1},choices));assert(!restoredM05Choice(w,4,2,c,r,choices));assert(!restoredM05Choice(w,4,0,c,r,{}));}});
