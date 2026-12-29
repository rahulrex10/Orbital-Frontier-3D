import * as assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import * as V from '../human_locomotion_recovery/verrin/adapter/vendor/package/build/three.module.js';
import {GLTFLoader as VLoader} from '../human_locomotion_recovery/verrin/adapter/vendor/package/examples/jsm/loaders/GLTFLoader.js';
import {OnFootEngineAdapter} from '../human_locomotion_recovery/verrin/adapter/onfoot-engine-adapter.mjs';
import * as T from '../human_locomotion_recovery/taro/node_modules/three/build/three.module.js';
import {GLTFLoader as TLoader} from '../human_locomotion_recovery/taro/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {loadM02,route} from '../human_locomotion_recovery/taro/nav_proof.mjs';
import {init,importNavMesh,NavMeshQuery} from '../human_locomotion_recovery/taro/node_modules/recast-navigation/index.mjs';
import {groundBox} from '../human_locomotion_recovery/taro/source/m02Canyon.js';
import {bindActor,planRoute,makeWalker} from '../human_locomotion_recovery/taro/taro-motion.mjs';
import {HumanMotionController,HUMAN_PROFILES,verifyHumanBinding,normalizeHumanIntent} from './human-motion.mjs';
import {verrinDriver,taroDriver} from './rig-drivers.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFile(new URL(p,import.meta.url)),
 va='../human_locomotion_recovery/verrin/adapter/assets/',ta='../human_locomotion_recovery/taro/';
const vv=HUMAN_PROFILES['Verrin-59-v004'],tt=HUMAN_PROFILES['Taro-23-v001'];
assert.throws(()=>verifyHumanBinding('Alien-unknown',{species:'alien'}));assert.throws(()=>verifyHumanBinding('toString',{species:'human'}));assert.throws(()=>verifyHumanBinding('Verrin-59-v004',{species:'human',rigBones:23,skinPrimitives:16,assetSha256:tt.assetSha256}));
assert.throws(()=>verifyHumanBinding('Taro-23-v001',{species:'alien',rigBones:23,skinPrimitives:16,assetSha256:tt.assetSha256}));
assert.equal(normalizeHumanIntent(vv,{move:-1,run:true}).intent.run,false);assert.equal(normalizeHumanIntent(tt,{guide:true,jump:true,run:true,hitReaction:true,action:true}).intent.jump,false);
const result={scope:'actual two independent rigs, shared orchestration only; no host/game changes, no generic retarget or alien profile',Verrin:{upper:[],lower:[]},Taro:{up:[],down:[]},unsupported:{alienRejected:true,wrongRigRejected:true,noHitReaction:true,noActionAuthority:true}};
const verbytes=await read(va+'Verrin_v004_Locomotion.glb');assert.equal(sha(verbytes),vv.assetSha256);
const tbytes=await read(ta+'TaroVance_base_v001.glb');assert.equal(sha(tbytes),tt.assetSha256);
const nav=await read(ta+'M02_Civilian_NavMesh_v001.bin');assert.equal(sha(nav),'5dc46b740bec8e06595f1aa81b0d8c573998c4882db04911ef7e21149190f9b2');
async function verrin(){const scene=new V.Scene(),hero={pos:new V.Vector3(7,3,9),vel:new V.Vector3(),yaw:.2,grounded:false},camera=new V.PerspectiveCamera();let releases=0;
 const e=new OnFootEngineAdapter({scene,hero,camera,host:{claimExclusive(r){assert.ok(r.noLegacyRewards&&r.requiresVisualOwnershipConfirmation);return {visualOwnershipConfirmed:true,release(){releases++;}}}}});
 const loader=new VLoader();loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new V.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
 const s=await e.start({search:'?onfootRoute=1&choirHop=1&choirMovement=1',missionIdx:13,phaseIdx:0,phaseType:'wave'},{fetchAsset:n=>read(va+n),loader,timeoutMs:30000});assert.ok(s.active&&s.movementEnabled);
 const bind=verrinDriver(e,vv.assetSha256),controller=new HumanMotionController('Verrin-59-v004',bind.descriptor,bind.driver);
 return {e,scene,hero,controller,get releases(){return releases;}};
}
function tick(c,fps,sec,intent={}){for(let i=0;i<Math.round(fps*sec);i++){let s=c.tick(1/fps,intent);assert.equal(s.fault,null,s.fault);}return c.snapshot();}
function until(c,fps,pred,input={},max=80){for(let i=0;i<max*fps;i++){let s=c.tick(1/fps,input);assert.equal(s.fault,null,s.fault);if(pred(s))return s;}throw Error('timed out '+JSON.stringify(c.snapshot()));}
for(let fps of [30,60]){
 console.log('starting actual Verrin '+fps+' fixture');
 let f=await verrin(),c=f.controller,e=f.e;console.log('loaded actual Verrin '+fps);assert.ok(e.chooseRoute('upper'));tick(c,fps,.1);
 let run=tick(c,fps,.8,{move:1,run:true});assert.equal(run.animation,'Run');tick(c,fps,.3,{move:1,run:true});
 let before=e.snapshot().core.score;let rejected=tick(c,fps,.1,{move:0,action:true,hitReaction:true,strafe:1});assert.equal(e.snapshot().core.score,before);assert.ok(rejected.rejected.includes('mission-authority')&&rejected.rejected.includes('hitReaction')&&rejected.rejected.includes('free-steering'));
 let walk=tick(c,fps,.3,{move:1});assert.equal(walk.animation,'WalkForward');let back=tick(c,fps,.3,{move:-1,run:true});assert.equal(back.animation,'Backpedal');assert.ok(back.horizontalSpeed<=2.10001);
 let pre=c.snapshot().position; c.pause(true);tick(c,fps,.2,{move:1});assert.deepEqual(c.snapshot().position,pre);c.pause(false);tick(c,fps,.2,{move:1});assert.deepEqual(c.snapshot().position,pre);tick(c,fps,.1);
 tick(c,fps,1.5,{move:1,jump:true});assert.equal(e.hopCount,1);assert.ok(e.bundle.hopActor.started.includes('HopAir')&&e.bundle.hopActor.started.includes('LandContact'));assert.equal(e.core.score,0);
 const end=c.snapshot();assert.ok(end.grounded&&end.contact);
 result.Verrin.upper.push({fps,run:run.mode,walk:walk.mode,back:back.mode,hop:e.hopCount,score:e.core.score,pos:end.position,grounded:end.grounded});console.log('actual Verrin upper motion passed',fps);
 // Restart is source-owned, not a new shared controller action.
 assert.ok(e.restart());c.pause(true);c.pause(false);assert.ok(e.chooseRoute('lower-stairs'));tick(c,fps,.1);
 const down=until(c,fps,s=>s.mode==='StairDown',{move:1,run:true},15);assert.ok(down.stair&&down.contact);tick(c,fps,.4,{move:1,run:true});assert.ok(e.snapshot().movement.stairContacts.down.length>=1);assert.equal(e.core.score,0);
 const stair=e.snapshot().movement.lastStair;assert.ok(stair&&stair.stanceError<.02&&stair.swingError<.03);
 assert.ok(c.recover());assert.equal(e.lower,null);assert.equal(e.core.score,0);
 result.Verrin.lower.push({fps,firstStair:down.stair.node,grounded:down.grounded,recovered:true,score:e.core.score});c.dispose();c.dispose();assert.equal(f.releases,1);assert.equal(f.scene.children.length,0);assert.deepEqual(f.hero.pos.toArray(),[7,3,9]);console.log('actual Verrin stair/recovery passed',fps);
}
result.Verrin.recovery=true;
const src=await loadM02();await init();let n=importNavMesh(nav),q=new NavMeshQuery(n.navMesh);
async function createTaro(world,rr,direction){const a=bindActor(await new TLoader().parseAsync(tbytes.buffer.slice(tbytes.byteOffset,tbytes.byteOffset+tbytes.byteLength),'')),plan=planRoute(world,rr);assert.ok(plan);const walker=makeWalker(a,world,plan),bind=taroDriver(a,walker,world,groundBox,tt.assetSha256,plan.yaw,direction),controller=new HumanMotionController('Taro-23-v001',bind.descriptor,bind.driver);const parent=new T.Group();parent.add(a.scene);return{a,walker,controller,parent};}
try{const w=src.world;for(const [direction,start,end] of [['up',w.spawn,w.upper],['down',w.upper,w.spawn]]){
 const rr=route(q,w,start,end);assert.ok(rr.ok);
 for(const fps of [30,60]){
 console.log('actual Taro',direction,fps);let g=await createTaro(w,rr,direction),c=g.controller;tick(c,fps,.1);let p0=c.snapshot().position;
 tick(c,fps,.2,{move:1,run:true,jump:true,hitReaction:true,action:true});assert.deepEqual(c.snapshot().position,p0);
 let running=tick(c,fps,1,{guide:true,run:true,jump:true});assert.equal(running.mode,'Walk');assert.ok(running.rejected.includes('run')&&running.rejected.includes('jump'));
 let before=c.snapshot().position;c.pause(true);tick(c,fps,.2,{guide:true});assert.deepEqual(c.snapshot().position,before);c.pause(false);tick(c,fps,.2,{guide:true});assert.deepEqual(c.snapshot().position,before);tick(c,fps,.1);
 const stairs=new Set();let final;for(let i=0;i<fps*90;i++){let s=c.tick(1/fps,{guide:true});assert.equal(s.fault,null);if(s.stair)stairs.add(s.stair.node);assert.ok(s.grounded&&s.contact.node);if(s.done){final=s;break;}}
 assert.ok(final);assert.equal(stairs.size,8);assert.deepEqual(final.position,rr.stock.end);result.Taro[direction].push({fps,position:final.position,walkTime:g.walker.time,stairs:[...stairs],grounded:final.grounded,noMissionAuthority:true});c.dispose();c.dispose();assert.equal(g.parent.children.length,0);
 }
}
 const world={...w,floors:[...w.floors]},rr=route(q,w,w.spawn,w.upper);let g=await createTaro(world,rr,'up'),c=g.controller;tick(c,60,.1);tick(c,60,1,{guide:true});const prior=c.snapshot().position;world.floors=[];const fault=c.tick(1/30,{guide:true});assert.ok(fault.fault);assert.deepEqual(fault.position,prior);world.floors=[...w.floors];assert.equal(c.recover(),false);c.dispose();result.Taro.recovery='safe hold and fresh plan required';
 assert.equal(route(q,w,w.spawn,w.glider).ok,false);
}finally{q.destroy();n.navMesh.destroy();}
for(const group of [result.Verrin.upper,result.Verrin.lower,result.Taro.up,result.Taro.down]){let a={...group[0]},b={...group[1]};delete a.fps;delete b.fps;assert.deepEqual(a,b);}
await writeFile('shared-human-motion-results.json',JSON.stringify(result,null,2));console.log('PASS actual 59/23 human rigs, native M14 stair entry/recovery + hop/run/backpedal; M02 8 stairs both directions; 30/60 parity, pause/neutral/recovery, no wrapper rewards, alien/unsupported rejection');
