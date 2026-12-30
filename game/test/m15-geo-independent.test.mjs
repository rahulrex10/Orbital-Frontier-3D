import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM15NativeAssets,createM15NativeCommunity} from '../src/m15ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {Shoulder} from '../src/shoulder.js';import {cameraRelative} from '../src/groundOrbit.js';
const a=await loadM15NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))}),scene=new T.Scene(),w=createM15NativeCommunity(scene,a,PALETTES[0]),v=(x,y,z)=>new T.Vector3(x,y,z);
const ray=new T.Raycaster(),meshes=[];scene.updateMatrixWorld(true);w.group.traverse(o=>{if(o.isMesh&&!w.beacons.some(b=>o.parent===b.group)&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});
test.after(()=>{w.dispose();a.dispose();});
test('independent 12m high rays and full standing footprint on all legal sampled restored streets',()=>{
 let n=0;for(let x=-37;x<=37;x+=1.5)for(let z=-38;z<=38;z+=1.5){if(!w.supports(x,z,.45)||w.nav.clearance(x,z)<.6)continue;
 for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){ray.set(v(x+dx,12,z+dz),v(0,-1,0));ray.far=12;const h=ray.intersectObjects(meshes,false)[0];assert(h&&Math.abs(h.point.y-.17)<.06,[x,z,dx,dz,h?.point.y,h?.object.name]);n++;}}
 assert(n>9000);console.log('Independent M15 actual 12m footprint rays',n);
});
test('canal has visible water below native floor but no phantom ground, all four actual bridge surfaces preserve floor',()=>{
 for(let z=-38;z<39;z+=.35)for(const x of [-15,-13,-11]){if(w.supports(x,z,0)){assert.equal(w.groundHeight(x,z),.17);continue;}assert(w.groundHeight(x,z)<-10);
  ray.set(v(x,1.2,z),v(0,-1,0));ray.far=1.2;const h=ray.intersectObjects(meshes,false)[0];assert(!h||h.point.y<.01,[x,z,h?.point.y]);
  const p=v(x,.17,z);w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));assert.equal(w.groundHeight(p.x,p.z),.17);
 }
 for(const z of [-27,-6,8,30])for(let x=-17;x<=-9;x+=.25){assert(w.supports(x,z,.45));assert.equal(w.groundHeight(x,z),.17);ray.set(v(x,3,z),v(0,-1,0));ray.far=3;assert(Math.abs(ray.intersectObjects(meshes,false)[0]?.point.y-.17)<.045);}
 for(const p of [[39,0],[-39,0],[0,-40],[0,40]])assert(w.groundHeight(...p)<-10);
});
test('actual moving shoulder orbit camera remains clear of original roof, shelter, bridge banks and rails on bent routes',()=>{
 const ends=[[0,11],...MISSIONS[14].phases[1].points,[0,-26]],p=v(...[ends[0][0],.17,ends[0][1]]);let n=0;
 for(let j=1;j<ends.length;j++){const path=w.nav.findPath(p.x,p.z,...ends[j],.85);assert(path?.length>1);
 for(const target of path.slice(1)){for(let i=0;i<2000&&Math.hypot(target.x-p.x,target.z-p.z)>.07;i++){const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),s=Math.min(d,4.2/60),yaw=Math.atan2(dx,dz)+Math.PI,k=cameraRelative(yaw,0,-1);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));
  if(i%17!==0)continue;for(const angle of [yaw,yaw+Math.PI/2,yaw-Math.PI/2]){const boom=new Shoulder(),dir=v(Math.sin(angle),-.08,Math.cos(angle)).normalize();for(let t=0;t<35;t++)boom.step(1/60,'hip',p,dir,w,.55);
   const delta=boom.eye.clone().sub(boom.pivot);if(delta.length()<.08)continue;ray.set(boom.pivot,delta.normalize());ray.far=boom.eye.distanceTo(boom.pivot)-.015;const h=ray.intersectObjects(meshes,false)[0];assert(!h,[p.toArray(),boom.eye.toArray(),h?.point.toArray(),h?.object.name]);n++;}
 }}
 assert(Math.hypot(p.x-ends[j][0],p.z-ends[j][1])<.1);}
 assert(n>300);console.log('Independent actual bent orbit ray checks',n);
});
