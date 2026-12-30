import * as T from '../human_locomotion_recovery/verrin/adapter/vendor/package/build/three.module.js';
import {GLTFLoader} from '../human_locomotion_recovery/verrin/adapter/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {loadM02,route} from '../human_locomotion_recovery/taro/nav_proof.mjs';
import {init,importNavMesh,NavMeshQuery} from '../human_locomotion_recovery/taro/node_modules/recast-navigation/index.mjs';
import {groundBox} from '../human_locomotion_recovery/taro/source/m02Canyon.js';
import {HumanMotionController,HUMAN_PROFILES,verifyHumanBinding} from './human-motion-faction.mjs';
import {bindFactionActor,planFactionRoute,makeFactionWalker,factionDriver} from './faction-motion.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFile(new URL(p,import.meta.url)),models='./models/';
const src=await loadM02(),nav=await read('../human_locomotion_recovery/taro/M02_Civilian_NavMesh_v001.bin');assert.equal(sha(nav),'5dc46b740bec8e06595f1aa81b0d8c573998c4882db04911ef7e21149190f9b2');await init();const n=importNavMesh(nav),q=new NavMeshQuery(n.navMesh),w=src.world;
const reports={},rows=[];
try{
 let a=route(q,w,w.spawn,[10.05,4.08,10.2]),b=route(q,w,[10.05,4.08,10.2],[9.4,4.08,5.1]);assert.ok(a.ok&&b.ok,JSON.stringify([a.reason,b.reason]));const plan=planFactionRoute(w,[a,b]);assert.ok(plan,'verified flat path not planned');console.log('plan',plan.centers.length,'heading range',Math.min(...plan.yaw),Math.max(...plan.yaw),'support',a.stock.count+b.stock.count);
 assert.ok(Math.max(...plan.yaw)-Math.min(...plan.yaw)>.12);const disconnected=route(q,w,w.spawn,w.glider);assert.equal(disconnected.ok,false);assert.equal(planFactionRoute(w,[route(q,w,w.spawn,w.upper)]),null);
 for(const [name,id] of [['Basin_Civilian_Preview','Basin-59-native-v001'],['Sky_Civilian_Preview','Sky-59-native-v001'],['Order_Guard_Preview','Order-59-native-v001']]){
  const profile=HUMAN_PROFILES[id],bytes=await read(models+name+'.glb');assert.equal(sha(bytes),profile.assetSha256);
  async function fixture(world=w){const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));const g=await l.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const actor=bindFactionActor(g,profile),walker=makeFactionWalker(actor,world,plan),bind=factionDriver(actor,walker,profile,sha(bytes)),c=new HumanMotionController(id,bind.descriptor,bind.driver),parent=new T.Group();parent.add(actor.scene);return{actor,walker,c,parent};}
  const rr={profile:id,sha:profile.assetSha256,tests:[]};
  for(let fps of [30,60]){
   let f=await fixture(),{actor,walker,c,parent}=f;
   let n=0,stanceSamples=0,swingSamples=0,maxStancePen=0,maxSwingPen=0,maxStanceGap=0,maxFootError=0,maxSlip=0,maxSoleStanceGap=0,maxSoleSlide=0,soleSamples=0,bodySamples=0,maxBodyRadius=0,maxHeight=0,headingMin=Infinity,headingMax=-Infinity,contactNodes=new Set(),lastTargets={};let stopCorrect=false;
   function step(input){let s=c.tick(1/fps,input);assert.equal(s.fault,null,s.fault);return s;}
   let start=c.snapshot().position;step({guide:true});assert.deepEqual(c.snapshot().position,start);step({});for(let i=0;i<fps;i++)step({guide:true,run:true,jump:true});assert.ok(c.snapshot().rejected.includes('run')&&c.snapshot().rejected.includes('jump')&&!c.snapshot().capabilities.stairs);
   // A deliberate stop finishes the current footfall, then holds stable. Pause must freeze immediately.
   for(let i=0;i<fps*2;i++)step({});let stopped=c.snapshot().position;assert.equal(c.snapshot().mode,'Hold');for(let i=0;i<fps/3;i++)step({});assert.deepEqual(c.snapshot().position,stopped);stopCorrect=true;
   c.pause(true);for(let i=0;i<fps/3;i++)step({guide:true});assert.deepEqual(c.snapshot().position,stopped);c.pause(false);for(let i=0;i<fps/3;i++)step({guide:true});assert.deepEqual(c.snapshot().position,stopped);step({});
   let final;for(let i=0;i<fps*80;i++){
    let s=step({guide:true});n++;assert.ok(s.grounded&&s.contact&&!s.stair);contactNodes.add(s.contact.node);
    headingMin=Math.min(headingMin,walker.pose.heading-Math.PI);headingMax=Math.max(headingMax,walker.pose.heading-Math.PI);
    const p=walker.pose;if(i%24===0){for(const o of actor.skins)for(let k=0;k<o.geometry.attributes.position.count;k++){const v=o.localToWorld(o.getVertexPosition(k,new T.Vector3()));maxBodyRadius=Math.max(maxBodyRadius,Math.hypot(v.x-p.position[0],v.z-p.position[2]));maxHeight=Math.max(maxHeight,v.y-p.position[1]);bodySamples++;}}for(let side of ['L','R']){let t=p.targets[side],bb=actor.bones['Foot'+side].getWorldPosition(new T.Vector3());maxFootError=Math.max(maxFootError,bb.distanceTo(t.p));
     let min=Infinity;for(let [o,j] of actor.lower[side]){let v=o.localToWorld(o.getVertexPosition(j,new T.Vector3())),h=groundBox(w,v.x,v.z);assert.ok(h&&Math.abs(h.top-4.08)<.002);let gap=v.y-h.top;min=Math.min(min,gap);if(t.stance){stanceSamples++;maxStancePen=Math.max(maxStancePen,-gap);}else{swingSamples++;maxSwingPen=Math.max(maxSwingPen,-gap);}}
     let soleBox=new T.Box3();for(const [o,j] of actor.soles[side]){let v=o.localToWorld(o.getVertexPosition(j,new T.Vector3()));soleBox.expandByPoint(v);soleSamples++;}
     const center=soleBox.getCenter(new T.Vector3());if(t.stance){maxStanceGap=Math.max(maxStanceGap,min);maxSoleStanceGap=Math.max(maxSoleStanceGap,soleBox.min.y-4.08);let old=lastTargets[side];if(old&&old.step===p.step&&old.stance){maxSlip=Math.max(maxSlip,Math.hypot(bb.x-old.x,bb.z-old.z));maxSoleSlide=Math.max(maxSoleSlide,Math.hypot(center.x-old.cx,center.z-old.cz));}else lastTargets[side]={step:p.step,stance:true,x:bb.x,z:bb.z,cx:center.x,cz:center.z};}else lastTargets[side]={step:p.step,stance:false};
    }
    if(fps===60&&rows.filter(r=>r.name===name).length<1&&p.step>3&&p.fraction>.42&&p.fraction<.5&&(!rows.some(r=>r.name===name&&r.step===p.step)))rows.push({name,step:p.step,position:p.position,scene:actor.scene.position.toArray(),yaw:actor.scene.rotation.y,bones:Object.fromEntries(Object.entries(actor.bones).map(([n,b])=>[n,{p:b.position.toArray(),q:b.quaternion.toArray()}])),meshes:actor.skins.map(o=>({name:o.name,vertices:Array.from({length:o.geometry.attributes.position.count},(_,j)=>o.localToWorld(o.getVertexPosition(j,new T.Vector3())).toArray()),indices:o.geometry.index?Array.from(o.geometry.index.array):Array.from({length:o.geometry.attributes.position.count},(_,j)=>j),color:o.material.color.toArray()}))});
    if(s.done){final=s;break;}
   }
   console.log(name,fps,{n,maxStancePen,maxSwingPen,maxStanceGap,maxFootError,maxSlip,maxSoleStanceGap,maxSoleSlide,soleSamples,bodySamples,maxBodyRadius,maxHeight,headingMin,headingMax,contactNodes:[...contactNodes],done:!!final,time:walker.time});
   assert.ok(final,'route did not finish');assert.ok(maxStancePen<.008&&maxSwingPen<.008&&maxStanceGap<.012&&maxFootError<.004&&maxSlip<.006&&maxSoleStanceGap<.018&&maxSoleSlide<.018,JSON.stringify({maxStancePen,maxSwingPen,maxStanceGap,maxFootError,maxSlip}));
   assert.ok(headingMax-headingMin>.10&&headingMax-headingMin<.5);assert.ok(maxHeight<1.92&&maxBodyRadius<.48,JSON.stringify({maxHeight,maxBodyRadius}));assert.equal(actor.current,'Idle');assert.ok(stopCorrect);const end=final.position;
   rr.tests.push({fps,done:true,end,walkTime:walker.time,n,stanceSamples,swingSamples,maxStancePen,maxSwingPen,maxStanceGap,maxFootError,maxSlip,maxSoleStanceGap,maxSoleSlide,soleSamples,bodySamples,maxBodyRadius,maxHeight,headingMin,headingMax,contactNodes:[...contactNodes],stopCorrect,poseClip:actor.current});
   c.dispose();c.dispose();assert.equal(parent.children.length,0);
  }
  assert.deepEqual(rr.tests[0].end,rr.tests[1].end);assert.equal(rr.tests[0].walkTime,rr.tests[1].walkTime);
  // Unsupported environment mutation must freeze the last valid original pose, not teleport.
  let world={...w,floors:[...w.floors]},f=await fixture(world);f.c.tick(1/60,{});for(let i=0;i<30;i++)f.c.tick(1/60,{guide:true});let prior=f.c.snapshot().position;world.floors=[];let fail=f.c.tick(1/30,{guide:true});assert.ok(fail.fault);assert.deepEqual(fail.position,prior);assert.equal(f.c.recover(),false);f.c.dispose();rr.faultHold=true;reports[name]=rr;
 }
 assert.throws(()=>verifyHumanBinding('FactionAlien-59',{species:'alien',rigBones:59}));
 await writeFile('faction-motion-results.json',JSON.stringify({scope:'actual original native upper body with independent measured lower-body flat guide IK; no stairs or stock host',path:{first:a.path,second:b.path,verifiedSamples:a.stock.count+b.stock.count,anchors:plan.centers.length,headings:plan.yaw},reports},null,2));await writeFile('preview-poses.json',JSON.stringify(rows,null,2));console.log('PASS three exact faction human models, fixed 30/60 guided flat movement, stable stop, actual skin contacts, route heading and unsupported recovery hold.');
}finally{q.destroy();n.navMesh.destroy();}
