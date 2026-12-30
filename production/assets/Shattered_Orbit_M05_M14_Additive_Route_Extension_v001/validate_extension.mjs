import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const root=new URL('./',import.meta.url),loader=new GLTFLoader();
const man=JSON.parse(await fs.readFile(new URL('route_extension_manifest.json',root),'utf8'));
async function load(name){const file=name.startsWith('../')?'qa_inputs/'+name.split('/').at(-1):name;let b;try{b=await fs.readFile(new URL(file,root));}catch(e){b=await fs.readFile(new URL(name,root));}const g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh)o.material.side=T.DoubleSide;});return g;}
const [mv,mc,mtp,cv,cc,av,ac]=await Promise.all(['../meridian_prototype/meridian_mobile_batched.glb','../meridian_prototype/meridian_collision_proxies.glb','m05_archive_trim_additive_colliders.glb','../vale_prototype/m14_choir_below_scene.glb','../vale_prototype/m14_choir_below_collisions.glb','m14_choir_lower_route_additive_visual.glb','m14_choir_lower_route_additive_colliders.glb'].map(load));
const ray=new T.Raycaster(),report={status:'pending',threeRevision:T.REVISION,M05:{},M14:{}},fail=[];
const pos=(x,y,z)=>new T.Vector3(x,z,-y),box=o=>new T.Box3().setFromObject(o,true);
function cast(p,dir,objs,far){ray.set(p,dir);ray.far=far;return ray.intersectObjects(objs,true)[0];}
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
const trim=man.source_patches.M05.colliders.map(r=>{const o=mtp.scene.getObjectByName(r.node);assert(o,r.node);assert(Math.abs(box(o).max.y-.46)<.002);return o;});
let trimCount=0,maxTrim=0;
for(let y=-9.9;y<=5.901;y+=.2){for(const dx of [-.025,0,.025]){
 const p=pos(-7.44+dx,y,1.00),a=cast(p,down,[mv.scene],.75),b=cast(p,down,trim,.75);trimCount++;
 if(!a||!b||Math.abs(a.point.y-b.point.y)>.022)fail.push({stage:'M05 trim',y,dx,a:a?.point.y,b:b?.point.y});
 else maxTrim=Math.max(maxTrim,Math.abs(a.point.y-b.point.y));
}}
report.M05={sampleCount:trimCount,maxVisualProxyDeltaM:maxTrim,colliders:trim.map(x=>x.name),sourceVisualUnchanged:true};
// M05 witness/quiet centerline crossing rechecked with combined original and additive floor rays.
const originalSupport=[];mc.scene.traverse(o=>{if(o.isMesh&&/C_(MainDeck_[12]|ArchiveBridge|ArchiveDeck_[0-3])/.test(o.name))originalSupport.push(o);});
const m05path=[[0,0],[-8.7,0],[-8.7,-9],[-8.7,2.5]];
let routeSamples=0,maxM05=0;for(const [a,b] of [[m05path[0],m05path[1]],[m05path[1],m05path[2]],[m05path[1],m05path[3]]]){
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.10);
 for(let i=0;i<=n;i++){const u=i/n,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,p=pos(x,y,1.1);
 const v=cast(p,down,[mv.scene],.9),c=cast(p,down,[...originalSupport,...trim],.9);routeSamples++;
 if(!v||!c||Math.abs(v.point.y-c.point.y)>.035)fail.push({stage:'M05 combined centerline',x,y,visual:v?.point.y,proxy:c?.point.y});
 else maxM05=Math.max(maxM05,Math.abs(v.point.y-c.point.y));
 }}
report.M05.combinedRouteSamples=routeSamples;report.M05.maxCombinedVisualProxyDeltaM=maxM05;
// M14 additive supports plus six source upper walkway supports.
const addSupports=man.M14.colliders.filter(r=>r.role==='walkable'||r.role==='walkable_step').map(r=>{const o=ac.scene.getObjectByName(r.node);assert(o,r.node);const b=box(o);assert(Math.abs(b.max.y-r.top_m)<.025);return o;});
const oldSupports=[];cc.scene.traverse(o=>{if(o.isMesh&&/^COL_Choir_Walk_0[0-5]$/.test(o.name))oldSupports.push(o);});
assert.equal(oldSupports.length,6);
for(const a of man.M14.anchors){const o=av.scene.getObjectByName(a.node);assert(o,a.node);const p=o.getWorldPosition(new T.Vector3());assert(p.distanceTo(new T.Vector3(...a.gltf_xyz_m))<.001);}
const checkFloor=(x,y,z,stage,offsets=[-.28,0,.28])=>{
 for(const off of offsets){
  const xx=x+off,yy=y,p=pos(xx,yy,z+.5),v=cast(p,down,[cv.scene,av.scene],.75),c=cast(p,down,[...oldSupports,...addSupports],.75);
  const seam=(stage==='M14 upper entry'||stage==='M14 upper return')&&c?.object.name.includes('SourceTrim')&&Math.abs(c.point.y-(z+.085))<.025;
   if(seam)sourceSeamSamples++;
   if(!v||!c||Math.abs(v.point.y-c.point.y)>.035||(!seam&&Math.abs(c.point.y-z)>.035)){fail.push({stage,x:xx,y:yy,z,v:v?.point.y,c:c?.point.y});continue;}
  const u=cast(pos(xx,yy,Math.max(v.point.y,c.point.y)+.15),up,[cv.scene,av.scene],1.75);
  if(u)fail.push({stage:stage+' clearance',x:xx,y:yy,z,node:u.object.name,hit:u.point.y});
 }
};
let stairs=0;
for(let i=0;i<24;i++){const y=-17+(i+.5)*man.M14.stair.run_m,z=2-(i+1)*man.M14.stair.rise_m;
 checkFloor(2.95,y,z,'M14 stair '+i);stairs+=3;
}
// Horizontally moving segments use lateral offsets in Y, unlike stair travel along Y.
let floorSamples=0,sourceSeamSamples=0;function segment(a,b,stage){
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.18);
 for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
  const dx=-(b[1]-a[1])/Math.max(L,1e-6),dy=(b[0]-a[0])/Math.max(L,1e-6);
  for(const lateral of [-.26,0,.26]){const xx=x+dx*lateral,yy=y+dy*lateral;
   const p=pos(xx,yy,z+.45),v=cast(p,down,[cv.scene,av.scene],.65),c=cast(p,down,[...oldSupports,...addSupports],.65);floorSamples++;
   const seam=(stage==='M14 upper entry'||stage==='M14 upper return')&&c?.object.name.includes('SourceTrim')&&Math.abs(c.point.y-(z+.085))<.025;
   if(seam)sourceSeamSamples++;
   if(!v||!c||Math.abs(v.point.y-c.point.y)>.035||(!seam&&Math.abs(c.point.y-z)>.035)){fail.push({stage,x:xx,y:yy,z,v:v?.point.y,c:c?.point.y});continue;}
   const u=cast(pos(xx,yy,Math.max(v.point.y,c.point.y)+.15),up,[cv.scene,av.scene],1.75);
   if(u)fail.push({stage:stage+' clearance',x:xx,y:yy,z,node:u.object.name,hit:u.point.y});
  }
 }
}
// Upper source deck center→new landing; lower directional safe paths; original upper route unaffected.
segment([1.2,-17.45,2],[2.95,-17.45,2],'M14 upper entry');
segment([2.95,-10.3,-2],[0,-10.3,-2],'M14 lower cross deck');
segment([0,-10.3,-2],[0,-15,-2],'M14 lower worker bypass');
segment([0,-15,-2],[-3.05,-15,-2],'M14 ladder approach');
segment([-2.50,-15,2],[-1.2,-15,2],'M14 upper return');
segment([0,-15,2],[0,15,2],'M14 unchanged upper catwalk');
// Explicit support test for optional vault approach and end, not movement arc.
for(const y of [-12.18,-13.58])checkFloor(.90,y,-2,'M14 vault endpoint',[0]);
// Source-only ladder climb central clearance volume and climb anchor geometry, no actual climb controller.
let climbSamples=0;for(let z=-2;z<=2.001;z+=.17){
 const p=pos(-3.05,-15,z+.15);for(const dy of [-.25,0,.25]){
  const hit=cast(new T.Vector3(p.x,p.y,p.z+dy),up,[cv.scene],1.75);climbSamples++;
  if(hit)fail.push({stage:'M14 ladder source clearance',z,dy,node:hit.object.name});
 }
}
const b=box(ac.scene.getObjectByName('COL_ADD_M14_OptionalVaultBlock'));
assert(b.max.y-b.min.y>.5&&b.max.y-b.min.y<.7);
const tri=(g)=>{let triangles=0,primitiveInstances=0;g.scene.traverse(o=>{if(o.isMesh){primitiveInstances++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return {triangles,primitiveInstances};};
report.M14={stairsSamples:stairs,walkableFloorSamples:floorSamples,sourceUpperSeamStepSamples:sourceSeamSamples,vaultEndpoints:2,climbSourceClearanceSamples:climbSamples,anchorCount:man.M14.anchors.length,visual:tri(av),colliders:tri(ac),stairRiseM:man.M14.stair.rise_m,stairRunM:man.M14.stair.run_m,scope:'Geometry clearance samples only. Ladder climb and vault need animation/controller/continuous collision testing. Original upper route still primary safe alternative.'};
report.status=fail.length?'fail':'pass';report.failures=fail;
await fs.writeFile(new URL('route_extension_validation.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));if(fail.length)process.exitCode=1;
