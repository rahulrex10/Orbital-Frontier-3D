import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadM02,route} from './nav_proof.mjs';
import {init,importNavMesh,NavMeshQuery} from 'recast-navigation';
import {groundBox} from './source/m02Canyon.js';
import {bindActor,planRoute,poseAt,makeWalker} from './taro-motion.mjs';
import assert from 'node:assert/strict';
const read=p=>readFile(new URL(p,import.meta.url)),digest=b=>createHash('sha256').update(b).digest('hex');
const data=await read('./TaroVance_base_v001.glb'),nav=await read('./M02_Civilian_NavMesh_v001.bin');assert.equal(digest(data),'565415b550b10536f3c00c0b2339c7b403d5caba97007de5bdc50a544e22bad1');assert.equal(digest(nav),'5dc46b740bec8e06595f1aa81b0d8c573998c4882db04911ef7e21149190f9b2');
const actor=async()=>bindActor(await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''));
let src=await loadM02();await init();let r=importNavMesh(nav),q=new NavMeshQuery(r.navMesh),w=src.world;const reports={},preview=[];
try{for(let [name,start,end] of [['up',w.spawn,w.upper],['down',w.upper,w.spawn]]){
 let rr=route(q,w,start,end),plan=planRoute(w,rr);assert(plan,name+' path plan rejected');let a=await actor(),n=0,miss=[],maxPen=0,maxSwing=0,maxGap=0,contacts=new Set(),soles=0,ankleError=0;
 for(let k=0;k<plan.centers.length;k++)for(let j=0;j<=12;j++){
 let t=(k+j/12)*plan.stepSec,p=poseAt(a,w,plan,t);n++;if(!p){miss.push([k,j]);continue;}
 for(let side of ['Left','Right']){let min=Infinity;for(let [o,i] of a.soles[side]){let v=o.localToWorld(o.getVertexPosition(i,new T.Vector3())),h=groundBox(w,v.x,v.z);if(!h)throw Error('unsupported sole');let gap=v.y-h.top;min=Math.min(min,gap);soles++;if(side===p.stance){maxPen=Math.max(maxPen,-gap);contacts.add(h.name);}else maxSwing=Math.max(maxSwing,-gap);}if(side===p.stance)maxGap=Math.max(maxGap,min);ankleError=Math.max(ankleError,a.bones[side+'Foot'].getWorldPosition(new T.Vector3()).distanceTo(p.targets[side]));}
 if(j===6&&/^COL_Stair[1-8]$/.test(groundBox(w,p.physical.x,p.physical.z)?.name)&&preview.filter(x=>x.name===name).length<2)preview.push({name,scene:a.scene.position.toArray(),yaw:a.scene.rotation.y,bones:Object.fromEntries(Object.entries(a.bones).map(([n,b])=>[n,{p:b.position.toArray(),q:b.quaternion.toArray()}])),mesh:a.skins.map(o=>({name:o.name,vertices:Array.from({length:o.geometry.attributes.position.count},(_,i)=>o.localToWorld(o.getVertexPosition(i,new T.Vector3())).toArray()),indices:o.geometry.index?Array.from(o.geometry.index.array):Array.from({length:o.geometry.attributes.position.count},(_,i)=>i),color:o.material.color.toArray()}))});
 }
 reports[name]={n,miss:miss.length,first:miss.slice(0,10),maxPen,maxGap,maxSwing,ankleError,contacts:[...contacts],soles};
 assert.equal(miss.length,0);assert(maxPen<.005&&maxSwing<.005&&maxGap<.01&&ankleError<.005);assert.equal([...contacts].filter(n=>/^COL_Stair[1-8]$/.test(n)).length,8);console.log(name,reports[name]);
 for(let fps of [30,60]){let ac=await actor(),walk=makeWalker(ac,w,plan);walk.pause(true);walk.tick(1);assert.equal(walk.time,0);walk.pause(false);for(let i=0;i<fps*120&&!walk.done;i++)walk.tick(1/fps);assert(walk.done);assert(Math.hypot(walk.pose.physical.x-end[0],walk.pose.physical.z-end[2])<.15);console.log(name,fps,walk.time,walk.done);reports[name][fps]={time:walk.time,done:walk.done,pos:walk.pose.physical.toArray()};walk.dispose();}assert.deepEqual(reports[name][30],reports[name][60]);
}
 reports.offRoute=route(q,w,w.spawn,w.glider).ok;assert(!reports.offRoute);
 const safeActor=await actor(), localWorld={...w,floors:[...w.floors]},plan=planRoute(localWorld,route(q,w,w.spawn,w.upper)),walker=makeWalker(safeActor,localWorld,plan);
 const parent=new T.Group();parent.add(safeActor.scene);for(let i=0;i<90;i++)walker.tick(1/60);let before=walker.time,position=safeActor.scene.position.toArray(),bones=Object.values(safeActor.bones).map(b=>b.quaternion.toArray());
 walker.pause(true);walker.tick(.1);assert.equal(walker.time,before);walker.pause(false);walker.tick(NaN);assert.equal(walker.time,before);
 localWorld.floors=[];walker.tick(1/30);assert.equal(walker.fault,'unsupported-route');assert.equal(walker.time,before);assert.deepEqual(safeActor.scene.position.toArray(),position);assert.deepEqual(Object.values(safeActor.bones).map(b=>b.quaternion.toArray()),bones);
 localWorld.floors=[...w.floors];walker.pause(false);walker.tick(.1);assert.equal(walker.time,before);walker.dispose();walker.dispose();assert.equal(parent.children.length,0);walker.tick(.1);assert.equal(walker.time,before);
 reports.interruption={fault:'unsupported-route',preservedPose:true,pause:true,invalidDt:true,detached:true,restartRequiresNewPlan:true};
 await writeFile('motion-results.json',JSON.stringify(reports,null,2));await writeFile('preview-poses.json',JSON.stringify(preview,null,2));
}finally{q.destroy();r.navMesh.destroy();}
