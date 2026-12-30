import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {loadM13ChapterAssets,createM13SurveyStationWorld} from '../src/m13ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';import {cover} from '../src/combat.js';import {Shoulder} from '../src/shoulder.js';import {cameraRelative} from '../src/groundOrbit.js';
const a=await loadM13ChapterAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),signal:new AbortController().signal}),scene=new T.Scene(),w=createM13SurveyStationWorld(scene,a,PALETTES[2]),v=(x,y,z)=>new T.Vector3(x,y,z);w.setGravPads(MISSIONS[12].gravPads);scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),meshes=[];w.group.traverse(o=>{if(o.isMesh&&!w.gravPads.some(p=>p.ring===o))meshes.push(o);});const floor=(x,z,y=5.5)=>{ray.set(v(x,y,z),v(0,-1,0));ray.far=y;return ray.intersectObjects(meshes,false)[0]?.point.y;};
test.after(()=>{w.dispose();a.dispose();});
test('independent body-height and actual full footprint rays across all native station walkable cells',()=>{
 let n=0,raised=0;for(let x=-26;x<=26;x+=1.1)for(let z=-47;z<=34;z+=1.1){if(w.nav.clearance(x,z)<.65||!w.supports(x,z,.45))continue;
 for(const[dx,dz]of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){const y=floor(x+dx,z+dz);assert(Math.abs(y-.17)<.045,[x,z,dx,dz,y]);n++;}
 const high=floor(x,z,15);if(high>.22){assert(w.overhead.some(b=>x>=b.minX-.001&&x<=b.maxX+.001&&z>=b.minZ-.001&&z<=b.maxZ+.001&&Math.abs(high-b.top)<.04),[x,z,high]);raised++;}else assert(Math.abs(high-.17)<.045);
 }
 assert(n>10000&&raised>100);console.log('M13 actual high foot probes',n,'roof-top rays',raised);
});
test('actual shaft void ground queries incl partition seams never report phantom support or invisible cover',()=>{
 for(const [x,z]of [[-9,-15],[9,-15],[-20,1],[20,1],[-20,-33],[20,-33],[0,36],[-28,0],[7.5,-25.1],[-10,-25.1],[-9,-19.5],[-11,-15]]){if(w.supports(x,z,0))continue;assert(w.groundHeight(x,z)<-10);assert(w.heroGroundHeight(x,z,.17)<-10);const y=floor(x,z,2);assert(y===undefined||y<.09||w.boxes.some(b=>x>=b.minX-.001&&x<=b.maxX+.001&&z>=b.minZ-.001&&z<=b.maxZ+.001&&y<=b.top+.001),[x,z,y]);}
 assert(w.boxes.every(b=>!b.void));assert.equal(cover(v(-10,1.5,-15),v(-8,1.5,-15),w,null,false,.03).t,Infinity);
 assert(cover(v(-13,1,-15),v(-5,1,-15),w,null,false,.03).t<1);
 for(const [x,z]of [[-16,-8],[16,-8]])assert(w.supports(x,z,2.35));
});
test('actual roof top and underside at swept vertical capsule incl outer edge, no phantom roof ground over void',()=>{
 for(const b of w.overhead){
  for(let i=1;i<=9;i++)for(let j=1;j<=9;j++){const x=b.minX+(b.maxX-b.minX)*i/10,z=b.minZ+(b.maxZ-b.minZ)*j/10;const up=v(x,b.top+2,z),vup=v(0,8,0);w.resolveHeroVertical(up,vup,b.bottom-2,.45,1.7);assert(up.y+1.7<b.bottom);assert.equal(vup.y,0);
  const down=v(x,b.bottom-.5,z),vd=v(0,-8,0);w.resolveHeroVertical(down,vd,b.top+2,.45,1.7);assert.equal(down.y,b.top);assert.equal(w.heroGroundHeight(x,z,down.y),b.top);assert.equal(vd.y,0);}
  const z=(b.minZ+b.maxZ)/2;for(const side of [-1,1]){const e=(side<0?b.minX:b.maxX);const p=v(e+side*.3,b.top+1,z),vel=v(0,8,0);w.resolveHeroVertical(p,vel,b.bottom-2,.45,1.7);assert(p.y+1.7<b.bottom);const clear=v(e+side*.55,b.top+1,z),v2=v(0,8,0);w.resolveHeroVertical(clear,v2,b.bottom-2,.45,1.7);assert.equal(v2.y,8);}
 }
});
test('capsule projection dense native station ground and raised roof, no stranded unsupported floor',()=>{
 let n=0;for(let x=-29;x<=29;x+=1.7)for(let z=-49;z<=36;z+=1.7)for(const r of [.45,.8,1.6])for(const y of [.17,4.9,9.3]){const p=v(x,y,z);w.resolveXZ(p,r,y);assert(w.supports(p.x,p.z,r),[x,z,y,r,p.toArray()]);assert.equal(w.groundHeight(p.x,p.z),.17);if(y===.17)assert(w.nav.clearance(p.x,p.z)>=r-.001,[x,z,y,r,p.toArray()]);n++;}assert(n>13000);console.log('M13 capsule edge probes',n);
});
test('real bent 30/60 native camera movement through pods and chart forecourt, actual shoulder ray clearance',()=>{
 let n=0;for(const hz of [30,60]){const p=v(0,.17,11);for(const [tx,tz]of [[0,-42],[-16,-8],[16,-8],[0,11]]){
  const path=w.nav.findPath(p.x,p.z,tx,tz,.8);assert(path?.length>=2,[p,tx,tz]);
  for(const t of path.slice(1))for(let i=0;i<3000&&Math.hypot(t.x-p.x,t.z-p.z)>.08;i++){const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)+Math.PI,s=Math.min(d,4.2/hz),k=cameraRelative(yaw,0,-1);p.x+=k.x*s;p.z+=k.z*s;w.resolveXZ(p,.45,p.y);assert(w.supports(p.x,p.z,.45));
   if(hz===60&&i%25===0)for(const angle of [yaw,yaw+Math.PI/2,yaw-Math.PI/2]){const boom=new Shoulder(),dir=v(Math.sin(angle),-.08,Math.cos(angle)).normalize();for(let j=0;j<25;j++)boom.step(1/60,'hip',p,dir,w,.55);const d=boom.eye.clone().sub(boom.pivot);if(d.length()>.08){ray.set(boom.pivot,d.normalize());ray.far=boom.eye.distanceTo(boom.pivot)-.015;assert.equal(ray.intersectObjects(meshes,false).length,0,[p.toArray(),boom.eye.toArray()]);n++;}}}
  assert(Math.hypot(p.x-tx,p.z-tz)<.12,[p,tx,tz]);}}
 assert(n>100);console.log('M13 actual bent shoulder camera rays',n);
});
