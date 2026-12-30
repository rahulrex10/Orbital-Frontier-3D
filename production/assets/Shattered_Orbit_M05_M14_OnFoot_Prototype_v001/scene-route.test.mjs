import * as T from './vendor/package/build/three.module.js';
import {GLTFLoader} from './vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {compileMeridian,compileChoir} from './onfoot-missions.mjs';
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const root=new URL('assets/',import.meta.url),loader=new GLTFLoader();
const json=async n=>JSON.parse(await fs.readFile(new URL(n,root),'utf8'));
const glb=async n=>{let b=await fs.readFile(new URL(n,root));let g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);return g;};
const [mMan,mQa,cMan,cQa]=await Promise.all(['meridian_asset_manifest.json','meridian_contact_validation.json','environment_catalog.json','collision_path_qa.json'].map(json));
const m=compileMeridian(mMan,mQa),c=compileChoir(cMan,cQa);
const [mv,mc,cv,cc]=await Promise.all(['meridian_mobile_batched.glb','meridian_collision_proxies.glb','m14_choir_below_batched_scene.glb','m14_choir_below_collisions.glb'].map(glb));
const ray=new T.Raycaster();
function supports(scene,defs){
 return defs.map(s=>{const o=scene.getObjectByName(s.id);assert(o,'missing '+s.id);const b=new T.Box3().setFromObject(o,true);
 const d=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
 assert(Math.abs(center.x-s.x)<.03&&Math.abs(center.z-s.z)<.03);assert(Math.abs(d.x-2*s.halfX)<.04&&Math.abs(d.z-2*s.halfZ)<.04);
 assert(Math.abs(b.max.y-s.y)<.04);return o;});
}
const mSupport=supports(mc.scene,m.supports),cSupport=supports(cc.scene,c.supports);
function pathQA(label,path,visual,colliders,delta=.25){
 let points=0,maxFloorDelta=0,maxExpectedDelta=0;const failures=[],lowTrim=[];
 const count=Math.ceil(path.length/delta);
 for(let i=0;i<=count;i++){
  const s=i*path.length/count,p=path.pose(s);
  ray.set(new T.Vector3(p.x,p.y+.9,p.z),new T.Vector3(0,-1,0));ray.far=1.1;
  const a=ray.intersectObjects(colliders,true)[0],b=ray.intersectObject(visual,true)[0];points++;
  if(!a||!b){failures.push({s,p,reason:'no visual/collision support'});continue;}
  const d=Math.abs(a.point.y-b.point.y),e=Math.abs(a.point.y-p.y);maxFloorDelta=Math.max(maxFloorDelta,d);maxExpectedDelta=Math.max(maxExpectedDelta,e);
  if(d>.065||e>.05){
   const isKnownTrim=label.startsWith('M05')&&b.object.name==='B_ArchiveMarket_bronze'&&p.x>=-7.495&&p.x<=-7.38&&d<=.12&&e<=.05;
   if(isKnownTrim)lowTrim.push({s,p,visual:b.point.y,collision:a.point.y,raisedDifference:d,node:b.object.name});
   else failures.push({s,p,visual:b.point.y,collision:a.point.y,reason:'floor mismatch'});
  }
  // vertical central body-clearance ray is only a centerline smoke, not capsule nav.
  ray.set(new T.Vector3(p.x,Math.max(p.y,b.point.y)+.11,p.z),new T.Vector3(0,1,0));ray.far=1.8;
  const above=ray.intersectObject(visual,true)[0];if(above)failures.push({s,p,reason:'centerline overhead obstruction',node:above.object.name,distance:above.distance});
 }
 return {label,points,maxFloorDelta,maxExpectedDelta,lowTrim,failures};
}
const results=[pathQA('M05 witness chase branch',m.chase,mv.scene,mSupport),pathQA('M05 quiet evidence/relay',m.quiet,mv.scene,mSupport),pathQA('M14 safe higher catwalk',c.line,cv.scene,cSupport)];
// Check every proposed traversal action endpoint on the actual source collision surface.
const endpoints=[];for(const [name,s] of Object.entries(c.gates)){
 const p=c.line.pose(s);ray.set(new T.Vector3(p.x,p.y+1,p.z),new T.Vector3(0,-1,0));ray.far=1.5;
 const hit=ray.intersectObjects(cSupport,true)[0];assert(hit&&Math.abs(hit.point.y-p.y)<.04);endpoints.push({name,s,actualFloorY:hit.point.y,position:p});
}
const report={status:results.some(x=>x.failures.length)?'failed':'pass_with_known_low_trim',threeRevision:T.REVISION,results,endpoints,scope:'Actual GLTFLoader visual/proxy downward contact rays and vertical centerline clearance only. M05 known 0.10m visual trim is absent from proxy and explicitly noted; candidate visual foot step is nonphysical. No capsule navigation or new physical climb route validation.'};
await fs.writeFile(new URL('scene-route.test.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
if(report.status==='failed'){console.error(JSON.stringify(results.filter(x=>x.failures.length),null,2));process.exitCode=1;}else console.log('PASS '+results.reduce((n,x)=>n+x.points,0)+' actual GLB centerline floor/clearance samples and '+endpoints.length+' same-height Choir endpoints');
