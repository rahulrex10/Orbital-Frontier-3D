import * as T from 'three';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MISSIONS} from '../src/story.js';import {homecomingReceipt} from '../src/roverWorkshopRuntime.js';import {m15CommunityGate,mountM15Community,claimM15Recovery,ROUTES} from '../src/m15CommunityRuntime.js';import {enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const token=12,ph=MISSIONS[14].phases[1],prior=homecomingReceipt(14,0,MISSIONS[14].phases[0],token),query='?m15Community=1&m15CommunityRecovery=1',gate=m15CommunityGate(query,14,1,ph,token,prior,false),input={x:0,z:0,look:0,action:false,assist:false,skip:false,held:false};
const loader=()=>{const l=new GLTFLoader();l.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));return l;};
const fetchAsset=n=>fs.readFile(new URL('../../web/'+n.split('/').at(-1),import.meta.url));
const start=async(opts={})=>{const m=await mountM15Community({gate,fetchAsset,loader:loader(),timeoutMs:30000,...opts});assert(m.active,m.reason);return m;};
test('explicit nested source gate and real homecoming issuance; no unrelated or forged source receipt',()=>{
 assert(gate.recovery);assert(!enabledRuntimeFlag('m15CommunityRecovery','?m15CommunityRecovery=1'));assert(!enabledRuntimeFlag('m15CommunityRecovery','?shatteredOrbitPreview=1'));
 assert(!m15CommunityGate(query,14,1,ph,token,{...prior},false));assert(!m15CommunityGate(query,14,1,ph,token,homecomingReceipt(14,0,{...MISSIONS[14].phases[0]},token),false));assert(!m15CommunityGate(query,14,1,{...ph},token,prior,false));assert(!m15CommunityGate(query,14,1,ph,token+1,prior,false));assert(!m15CommunityGate(query,14,1,ph,token,prior,true));assert(!m15CommunityGate(query,14,0,MISSIONS[14].phases[0],token,prior,false));
 assert(!m15CommunityGate('?m15Community=1',14,1,ph,token,prior,false).recovery);
});
test('actual GLB community manual route at 30/60; edge prompts, both adult rigs, source-only receipt and retry-safe reversible refit',async()=>{
 const out=[];
 for(const hz of [30,60]){
  const m=await start({reducedMotion:hz===60,choices:{ch03_shuttle:hz===60?'boosted_atlas':'saved_shuttle'}});const r=m.runtime,dt=1/hz;
  try{
  assert.equal(r.community.choice,hz===60?'atlas':'market');assert.equal(r.community.actors.length,2);for(const a of r.community.actors){const bones=new Set();a.scene.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach(b=>bones.add(b.name));});assert.equal(bones.size,23);const support=r.surface.pose(a.scene.position.x+.7,a.scene.position.z);assert.equal(a.scene.position.y,1.8800000548362732);const bounds=new T.Box3().setFromObject(a.scene,true);assert(Math.abs(bounds.min.y-a.scene.position.y)<.012);assert(!r.surface.pose(a.scene.position.x,a.scene.position.z));}
  let h=null,ticks=0,distance=0;const tick=(c={})=>{const p=r.p.clone(),v=r.tick(dt,{...input,...c},token);distance+=Math.hypot(p.x-r.p.x,p.z-r.p.z);ticks++;if(v)h=v;assert.ok(r.surface.pose(r.p.x,r.p.z));return v;};
  const walk=(x,z)=>{for(let i=0;i<hz*40&&Math.hypot(x-r.p.x,z-r.p.z)>.012;i++){let dx=x-r.p.x,dz=z-r.p.z;const d=Math.hypot(dx,dz),a=Math.min(1,d/(2.35*dt));dx*=a/d;dz*=a/d;tick({x:-Math.cos(r.yaw)*dx+Math.sin(r.yaw)*dz,z:Math.sin(r.yaw)*dx+Math.cos(r.yaw)*dz});}assert(Math.hypot(x-r.p.x,z-r.p.z)<=.012,'route stalled '+r.stage+' '+r.p.toArray());};
  const framing=(i,prop)=>{for(const aspect of [.61,1.33,1.78]){m.view.camera.aspect=aspect;m.view.camera.updateProjectionMatrix();r.pose(0,0);m.view.camera.updateMatrixWorld(true);const center=new T.Box3().setFromObject(r.community.actors[i].scene,true).getCenter(new T.Vector3()).project(m.view.camera),item=prop().project(m.view.camera);assert(Math.abs(center.x)<1&&Math.abs(center.y)<1,'NPC framing '+aspect);assert(Math.abs(item.x)<1&&Math.abs(item.y)<1,'prop framing '+aspect);}};
  tick();
  for(let stage=0;stage<5;stage++){
   assert.equal(r.stage,stage);const points=ROUTES[stage];for(const p of points.slice(0,-1))walk(...p);const goal=points.at(-1),from=points.at(-2),dx=from[0]-goal[0],dz=from[1]-goal[1],d=Math.hypot(dx,dz);
   walk(goal[0]+dx/d*.19,goal[1]+dz/d*.19);assert.equal(r.arrived,false);tick({action:true});assert.equal(r.evidence.length,stage);
   walk(goal[0]+dx/d*.09,goal[1]+dz/d*.09);assert(r.arrived);tick({action:true});
   if(stage===1){assert.equal(r.mode,'inspect');framing(0,()=>r.rover.position.clone().add(new T.Vector3(0,.8,0)));tick({look:.6});tick({action:true});}
   if(stage===2){if(!r.reducedMotion){assert.equal(r.mode,'repair');r.pause();const old=r.p.clone();tick({x:1,action:true});assert(r.p.equals(old));r.retry();assert.equal(r.mode,'walk');assert.equal(r.evidence.length,2);tick({x:1,action:true});tick();for(const p of points)walk(...p);tick({action:true});for(let i=0;i<2*hz&&r.mode==='repair';i++)tick();}assert(r.repaired);assert.equal(r.community.lamp.material.emissive.getHex(),0x246d41);}
   if(stage===3){assert.equal(r.mode,'refit');const baseline=r.displays[r.selected].name;tick({action:true});assert.equal(r.mode,'refit');assert.equal(r.evidence.length,3);assert(!r.refitViewed);tick({assist:true,action:true});assert.equal(r.mode,'refit');assert(r.refitViewed);assert.notEqual(r.displays[r.selected].name,baseline);for(let i=0;i<r.displays.length-1;i++)tick({assist:true});assert.equal(r.displays[r.selected].name,baseline);tick({action:true});}
   if(stage===4){assert.equal(r.mode,'farewell');tick();assert(r.community.glider.visible);framing(1,()=>r.community.glider.position.clone());r.pause();const clock=r.quietClock;tick({action:true});assert.equal(r.quietClock,clock);r.resume();tick({action:true});tick();for(let i=0;i<3*hz&&!r.done;i++)tick();assert(r.done);}
   assert.equal(r.evidence.length,stage+1);
  }
  for(let i=0;i<5&&!h;i++)tick();assert(h);assert.equal(h.completeSourcePhase,true);assert.equal(h.currencyDelta,0);assert(!claimM15Recovery(r,{...h},ph,token));assert(!claimM15Recovery(r,h,ph,token+1));assert(!claimM15Recovery(Object.create(r),h,ph,token));assert(claimM15Recovery(r,h,ph,token));assert(!claimM15Recovery(r,h,ph,token));assert.equal(r.tick(dt,input,token),null);assert(distance>45);assert(r.drainEvents().some(e=>e.speaker==='LIRA'));out.push({hz,ticks,distance,position:r.p.toArray()});
  }finally{m.detach();m.detach();assert.equal(m.view.scene.children.length,0);}
 }
 console.log('M15 manual physical 30/60',out);assert(Math.hypot(...out[0].position.map((n,i)=>n-out[1].position[i]))<.15);
});
test('actual M15 resource ownership on normal, corrupt NPC and late parse abort',async()=>{
 for(const mode of ['normal','badTaro','lateAbort']){
  const tracked=new Map();const mark=o=>{if(!o||tracked.has(o))return;tracked.set(o,0);const dispose=o.dispose;o.dispose=function(...a){tracked.set(o,tracked.get(o)+1);return dispose?.apply(this,a);};};const collect=root=>root.traverse(o=>{mark(o.geometry);mark(o.skeleton);for(const mat of [o.material].flat().filter(Boolean)){mark(mat);for(const v of Object.values(mat))if(v?.isTexture)mark(v);}});
  const raw=loader(),ac=new AbortController(),wrapped={async parseAsync(...a){const result=await raw.parseAsync(...a);collect(result.scene);if(mode==='badTaro'&&result.animations.some(c=>c.name==='Wave'))result.animations=result.animations.filter(c=>c.name!=='Wave');if(mode==='lateAbort'&&result.animations.some(c=>c.name==='Gesture'))ac.abort();return result;}};
  const m=await mountM15Community({gate,fetchAsset,loader:wrapped,signal:ac.signal,timeoutMs:30000});
  if(mode==='normal'){assert(m.active,m.reason);collect(m.view.scene);m.detach();m.detach();assert.equal(m.view.scene.children.length,0);}else assert(!m.active);
  await new Promise(r=>setTimeout(r,1500));const count=[...tracked.values()];assert(count.length>0);assert(count.every(n=>n===1),mode+': '+JSON.stringify({tracked:count.length,missing:count.filter(n=>n===0).length,double:count.filter(n=>n>1).length}));console.log('M15 resources',mode,count.length);
 }
});
test('genuine alternate refit requires at least one actual cosmetic GLB; total optional loss fails source alternate only',async()=>{
 const failed=async n=>['FinKit','Plating','FluxCell'].some(k=>n.includes(k))?new Uint8Array(1):fetchAsset(n);
 const m=await mountM15Community({gate,fetchAsset:failed,loader:loader(),timeoutMs:30000});assert(!m.active);assert.match(m.reason,/no verified alternate refit/);
 const legacyGate=m15CommunityGate('?m15Community=1',14,1,ph,token,prior,false),legacy=await mountM15Community({gate:legacyGate,fetchAsset:failed,loader:loader(),timeoutMs:30000});assert(legacy.active,legacy.reason);assert.equal(legacy.runtime.displays.length,1);legacy.detach();
 const partial=await mountM15Community({gate,fetchAsset:async n=>['Plating','FluxCell'].some(k=>n.includes(k))?new Uint8Array(1):fetchAsset(n),loader:loader(),timeoutMs:30000});assert(partial.active,partial.reason);assert.equal(partial.runtime.displays.length,2);partial.detach();
});
