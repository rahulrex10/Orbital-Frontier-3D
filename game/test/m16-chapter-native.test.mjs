import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadM16NativeAssets,createM16NativeLabyrinth} from '../src/m16ChapterWorld.js';import {chapterWorldReview,chapterGeographyReport} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {cameraRelative} from '../src/groundOrbit.js';import {claimM16StockWorld} from '../src/m16LastGateRuntime.js';import {loadM16LastGateBundle,createM16LastGateWorld,M16_SOURCE_EVIDENCE} from '../src/m16LastGate.js';
const read=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),load=(opts={})=>loadM16NativeAssets({loader:new GLTFLoader(),fetchAsset:read,...opts});
const a=await load(),scene=new T.Scene(),w=createM16NativeLabyrinth(scene,a,PALETTES[1]),m=MISSIONS[15],v=(x,y,z)=>new T.Vector3(x,y,z);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=v(0,-1,0),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});
const floor=(x,z,y=15)=>{ray.set(v(x,y,z),down);ray.far=y;return ray.intersectObjects(meshes,false)[0]?.point.y;};
test.after(()=>{w.dispose();a.dispose();});
test('QA-only native Hollow Rift geography and original exact gate/boss/source pads',()=>{
 assert(chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1',15));assert(!chapterWorldReview('?qaMissionSelect=1&shatteredOrbitPreview=1&chapterWorlds=0',15));assert(!chapterWorldReview('',15));
 assert.equal(w.chapterId,'M16.mirrorLabyrinth');assert.equal(w.stats.mirrorRuns,3);assert.equal(m.phases[0].mode,'dogfight');assert.deepEqual(m.phases[1].pos,[-30,-30]);assert.equal(m.phases[2].name,'THE HOLLOW CHOIR');
 assert.equal(chapterGeographyReport('?qaMissionSelect=1&shatteredOrbitPreview=1',15,w,null).status,'active');assert.deepEqual(w.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);
 assert(w.group.getObjectByName('M16_Original_Hollow_Gate_Sectors'));
});
test('full-height actual floor footprint on all legal deck cells, void union edge has no phantom support',()=>{
 let count=0;for(let x=-36;x<=36;x+=1.5)for(let z=-37;z<=33;z+=1.5){if(w.nav.clearance(x,z)<.62||!w.supports(x,z,.45))continue;
  for(const [dx,dz]of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){const y=floor(x+dx,z+dz);assert.ok(Math.abs(y-.17)<.10,[x,z,dx,dz,y]);count++;}}
 assert(count>3500);console.log('M16 actual high floor footprint rays',count);
 for(const [x,z]of [[-30,0],[-30,-15],[-30,20],[30,-30],[12,35],[22,10],[25,8],[-25,11],[-22,15],[-37,-20]]){assert(!w.supports(x,z,0),[x,z]);assert(w.groundHeight(x,z)<-10);assert.equal(floor(x,z,2),undefined);}
 for(let x=-12;x<=12;x++){assert(w.supports(x,-26,1.6));assert(w.nav.clearance(x,-26)>=1.6);assert(Math.abs(floor(x,-26)-.17)<.1);}
});
test('switchback actual walls block line, retain physically separate paths, gate sectors true cover and aperture',()=>{
 assert(cover(v(-5,2,7),v(-5,2,1),w).t<1);assert(cover(v(5,2,-3),v(5,2,-10),w).t<1);
 assert.equal(cover(v(7,2,7),v(7,2,1),w).t,Infinity);assert.equal(cover(v(-7,2,-3),v(-7,2,-10),w).t,Infinity);
 assert.equal(w.overhead.length,12);assert(w.overhead.every(b=>b.maxX<-37.25));const b=w.overhead[0];assert(cover(v(b.maxX+.5,(b.bottom+b.top)/2,(b.minZ+b.maxZ)/2),v(b.minX-.5,(b.bottom+b.top)/2,(b.minZ+b.maxZ)/2),w,null,false,.08).t<1);
 assert.equal(cover(v(-38,8.5,-30),v(-46,8.5,-30),w,null,false,.05).t,Infinity);
});
test('30/60Hz real camera-relative bent labyrinth to native gate and boss arena; actual shoulder rays clear',()=>{
 let n=0;for(const hz of [30,60]){const p=v(0,.17,11);for(const [tx,tz]of [[-30,-30],[0,-26],[-18,-8],[18,-8],[0,20]]){
  const path=w.nav.findPath(p.x,p.z,tx,tz,.8);assert(path?.length>=2,[p,tx,tz]);if(tx===-30)assert(path.length>=3);
  for(const target of path.slice(1))for(let i=0;i<3000&&Math.hypot(target.x-p.x,target.z-p.z)>.08;i++){const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,s=Math.min(d,4.2/hz),k=cameraRelative(yaw,0,-1);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));
   if(hz===60&&i%20===0){const boom=new Shoulder(),dir=v(Math.sin(yaw),-.08,Math.cos(yaw)).normalize();for(let j=0;j<25;j++)boom.step(1/60,'hip',p,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot);if(d.length()>.08){ray.set(boom.pivot,d.normalize());ray.far=boom.eye.distanceTo(boom.pivot)-.015;assert.equal(ray.intersectObjects(meshes,false).length,0,[p.toArray(),boom.eye.toArray()]);n++;}}}
  assert(Math.hypot(p.x-tx,p.z-tz)<.12,[p,tx,tz]);}}
 assert(n>90);console.log('M16 actual bent shoulder camera rays',n);
});
test('edge capsule recovery across voids and all source dynamic boss positions connected',()=>{let n=0;for(let x=-40;x<=40;x+=1.5)for(let z=-40;z<=40;z+=1.5)for(const r of [.45,.8,1.6]){const p=v(x,.17,z);w.resolveXZ(p,r,p.y);assert(w.supports(p.x,p.z,r),[p,x,z,r]);assert.equal(w.groundHeight(p.x,p.z),.17);n++;}assert(n>8000);
 for(let x=-12;x<=12;x++)assert(w.nav.findPath(-30,-30,x,-26,1.6));
});
test('partial/late pinned load cancellation and repeat world disposal, real optional M16 Last Gate lease preserves native geometry',async()=>{
 const loader=new GLTFLoader(),roots=[];const capture={parseAsync:async(b,p)=>{const g=await loader.parseAsync(b,p),rs=new Set();g.scene.traverse(o=>{if(o.geometry)rs.add(o.geometry);for(const m of [o.material].flat())if(m)rs.add(m);});const r={n:0,s:rs.size};for(const x of rs)x.addEventListener('dispose',()=>r.n++);roots.push(r);return g;}};
 await assert.rejects(load({loader:capture,fetchAsset:n=>n.includes('collisions')?new Uint8Array([0,1]):read(n)}),/SHA/);assert.equal(roots[0].n,roots[0].s);
 let release,started;const hold=new Promise(r=>release=r),start=new Promise(r=>started=r),ac=new AbortController(),pending=load({signal:ac.signal,loader:{parseAsync:async(b,p)=>{const g=await capture.parseAsync(b,p);started();await hold;return g;}}});await start;ac.abort();release();await assert.rejects(pending,/cancelled/);assert.equal(roots[1].n,roots[1].s);
 const optional=await loadM16LastGateBundle({loader,fetchAsset:read}),s=new T.Scene(),stock=createM16NativeLabyrinth(s,a,{}),candidate=createM16LastGateWorld(s,optional,{sourceEvidence:M16_SOURCE_EVIDENCE}),pickup={pos:v(0,.17,11),vel:v(0,0,0)},old=pickup.pos.clone();
 const lease=claimM16StockWorld(stock,candidate,[pickup]);assert(!stock.group.visible);assert.equal(lease.restore([pickup]),stock);assert(stock.group.visible);assert(pickup.pos.equals(old));assert.equal(stock.groundHeight(-30,-30),.17);assert.equal(lease.restore([pickup]),null);stock.dispose();
 const again=createM16NativeLabyrinth(s,a,{}),other=createM16LastGateWorld(s,optional,{sourceEvidence:M16_SOURCE_EVIDENCE}),abandon=claimM16StockWorld(again,other,[]);other.dispose();other.dispose();assert(abandon.ended);assert.equal(s.children.length,0);optional.dispose();
});

test('independent actual mirror-wall top jet descent, full capsule edge support and ray-positive landing at 30/60/120Hz',()=>{
 assert.equal(w.walkTops.length,3);let landings=0;
 for(const b of w.walkTops){const z=(b.minZ+b.maxZ)/2,x=(b.minX+b.maxX)/2;assert(Math.abs(floor(x,z,b.top+2)-b.top)<.03);
 for(const hz of [30,60,120]){const p=v(x,b.top+.025,z),vel=v(0,-8,0),old=p.y;p.addScaledVector(vel,1/hz);w.resolveHeroVertical(p,vel,old);w.resolveXZ(p,.45,p.y);assert.equal(p.y,b.top);assert.equal(vel.y,0);assert.equal(p.x,x);assert.equal(p.z,z);assert.equal(w.heroGroundHeight(x,z,p.y),b.top);assert.equal(w.groundHeight(x,z,p.y),.17);landings++;}
 for(const edge of [b.minZ-.3,b.minZ+.02,b.minZ+.44,b.maxZ-.02,b.maxZ+.3]){assert.equal(w.heroGroundHeight(x,edge,b.top),.17);const p=v(x,b.top-.01,edge),vel=v(0,-8,0);w.resolveHeroVertical(p,vel,b.top+.1);assert.equal(vel.y,-8);w.resolveXZ(p,.45,p.y);assert(p.z<=b.minZ-.449999||p.z>=b.maxZ+.449999,[p.toArray(),edge]);}
 }assert.equal(landings,9);
});
test('independent dense elevated capsule probes across voids, all boss positions and mirror wall tops no invisible lateral occupation',()=>{
 let n=0;for(const y of [.17,1.1,3.36,3.4,8,20])for(let x=-40;x<=40;x+=.7)for(let z=-40;z<=40;z+=.7){const p=v(x,y,z);w.resolveXZ(p,.45,y);assert(w.supports(p.x,p.z,.45),[x,y,z,p.toArray()]);if(y===.17)assert(w.nav.clearance(p.x,p.z)>=.449999,[x,z,p.toArray()]);n++;}
 assert(n>79000);console.log('M16 independent full-height footprint probes',n);
});
test('repeat gravity-pad install tolerates thrown remove and dispose observers, old resources retire once',()=>{
 const s=new T.Scene(),t=createM16NativeLabyrinth(s,a,PALETTES[1]),old=[...t.gravPads],disposed=new Map();
 for(const p of old)for(const r of [p.ring.material,p.ring.geometry]){disposed.set(r,0);const d=r.dispose.bind(r);r.dispose=()=>{disposed.set(r,disposed.get(r)+1);d()};}
 old[0].group.addEventListener('removed',()=>{throw Error('observer')});old[0].ring.material.addEventListener('dispose',()=>{throw Error('observer')});t.setGravPads(m.gravPads);assert(old.every(p=>!p.group.parent));assert([...disposed.values()].every(n=>n===1));assert.deepEqual(t.gravPads.map(p=>[p.x,p.z,p.dirX,p.dirZ,p.power]),m.gravPads);t.dispose();t.dispose();assert([...disposed.values()].every(n=>n===1));
});
