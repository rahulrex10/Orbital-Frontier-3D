import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MISSIONS} from '../src/story.js';import {prismGate,prismInput,mountPrismRelay,PrismRelayFlight,RELAYS,relayAt} from '../src/m11PrismRelay.js';import {enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const token=14,phase=MISSIONS[10].phases[0],flag='?m11PrismRelay=1',gate=(qa=false)=>prismGate(flag,10,0,phase,token,qa,false),fetchAsset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url));
const steer=s=>{const target=s.markers[s.index]??{x:0,y:0};return{x:T.MathUtils.clamp((target.x-s.x)*.24-s.vx*.026,-1,1),y:T.MathUtils.clamp((target.y-s.y)*.24-s.vy*.026,-1,1)};};
test('explicit exact native M11 C01 gate; no default, wrong phase/token or preset',()=>{assert(gate());assert(!enabledRuntimeFlag('m11PrismRelay','?shatteredOrbitPreview=1'));assert(!prismGate('',10,0,phase,token,false,false));assert(!prismGate(flag,10,1,MISSIONS[10].phases[1],token,false,false));assert(!prismGate(flag,10,0,{...phase},token,false,false));assert(!prismGate(flag,10,0,phase,-1,false,false));});
for(const hz of [30,60])test('actual GLBs, native flight and one rival fight, three drifting relays physically tuned/crossed '+hz+'Hz',async()=>{
 const m=await mountPrismRelay({gate:gate(hz===60),loader:new GLTFLoader(),fetchAsset});assert(m.active,m.reason);const r=m.runtime;let h,paused=false,retried=false,induce=false,framing=0;try{
 const d=1/hz;for(let i=0;i<60*hz&&!h;i++){const s=r.snapshot();let c={};
 if(!s.awaitNeutral){
 if(s.status==='fly'){c={...steer(s),fire:s.rival.life>0&&s.s>15};
  if(s.index>=1&&!paused){paused=true;r.pause();const old=r.snapshot();r.step(1,{fire:true,x:1,tune:true},token);assert.equal(r.snapshot().s,old.s);r.resume();r.step(d,{},token);continue;}
  if(s.index>=1&&!retried){induce=true;c.x=1;c.y=1;c.tune=false;}else if(s.near&&!s.tuned)c.tune=true;
 }else if(s.status==='retry'){assert(induce&&!retried,s.reason);assert.match(s.reason,/Relay|Gravity/);retried=true;c.tune=true;}
 else if(s.status==='arrival')c.tune=true;}
 h=r.step(d,c,token);const post=r.snapshot();if(post.status==='fly'&&!induce&&i%(hz*2)===0){m.view.pose(post,1.78);m.view.camera.updateMatrixWorld(true);const target=m.view.scene.getObjectByName('M11_Prism_Kestrel').position.clone().project(m.view.camera);assert(Math.abs(target.x)<1&&Math.abs(target.y)<1);framing++;}
 }
 assert(h?.ok,JSON.stringify(r.snapshot()));const end=r.snapshot();assert.equal(end.index,3);assert.equal(end.kills,1);assert(end.rival.life<=0);assert(paused&&retried&&framing>0);assert(!r.claim({...h},phase,token,hz===60));assert(!r.claim(h,phase,token+1,hz===60));assert(!r.claim(h,phase,token,hz!==60));assert(r.claim(h,phase,token,hz===60));assert(!r.claim(h,phase,token,hz===60));console.log('M11 native prism actual',hz,end.index,end.kills,end.hull,end.s,end.x,end.y,end.clock);
 }finally{m.detach();m.detach();assert.equal(m.view.scene.children.length,0);}
});
test('physical gravity rock contact and missing tune cannot authorize, recovery returns last actual relay',async()=>{
 const m=await mountPrismRelay({gate:gate(),loader:new GLTFLoader(),fetchAsset});assert(m.active);try{const r=m.runtime,d=1/60;r.step(d,{},token);
 // Pass the first actual moving gate without orienting it: fail, not a receipt.
 for(let i=0;i<600&&r.status==='fly';i++)r.step(d,steer(r.snapshot()),token);assert.equal(r.status,'retry');assert.match(r.reason,/without a tune/);assert.equal(r.index,0);r.retry();assert.equal(r.sim.s,0);r.step(d,{x:1,tune:true},token);assert.equal(r.sim.s,0);r.step(d,{},token);
 for(let i=0;i<600&&r.index===0;i++){const s=r.snapshot(),c=steer(s);if(s.near&&!s.tuned)c.tune=true;r.step(d,c,token);}
 assert.equal(r.index,1);const checkpoint=r.sim.s;assert(checkpoint>=48&&checkpoint<49);
 // Physically steer into the original visible gravity rock while braking, no
 // injected coordinates or forced state transition.
 for(let i=0;i<900&&r.status==='fly';i++){const s=r.snapshot(),w=r.sim.wells[0];r.step(d,{x:T.MathUtils.clamp((w.x-s.x)*.28-s.vx*.035,-1,1),y:T.MathUtils.clamp((w.y-s.y)*.28-s.vy*.035,-1,1),brake:true},token);}
 assert.equal(r.status,'retry');assert.match(r.reason,/Gravity-stone/);assert(r.sim.wells[0].struck);r.retry();assert.equal(r.sim.s,checkpoint);assert.equal(r.index,1);assert(!r.sim.wells[0].struck);assert(r.awaitNeutral);
 }finally{m.detach();}
});
test('actual prism asset bad pin and late cancellation dispose every decoded root once',async()=>{
 const tracked=new Map(),ac=new AbortController(),base=new GLTFLoader();let aborted=false;const loader={async parseAsync(...a){const g=await base.parseAsync(...a);g.scene.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!tracked.has(r)){tracked.set(r,0);const fn=r.dispose?.bind(r);r.dispose=()=>{tracked.set(r,tracked.get(r)+1);fn?.();};}});if(!aborted){aborted=true;ac.abort();}return g;}};
 const m=await mountPrismRelay({gate:gate(),loader,signal:ac.signal,fetchAsset});assert(!m.active);await new Promise(r=>setTimeout(r,100));assert(tracked.size>0&&[...tracked.values()].every(n=>n===1));console.log('M11 actual late roots disposal',tracked.size);
 const bad=await mountPrismRelay({gate:gate(),loader:new GLTFLoader(),fetchAsset:n=>n==='frontier-v2.glb'?new Uint8Array(1):fetchAsset(n)});assert(!bad.active);assert.match(bad.reason,/SHA/);
});
import vm from 'node:vm';import {m11Receipt,m11Gate} from '../src/masswrightRuntime.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
function host({qa=false,fail=false,hold=null,renderFault=false}={}){let mountedReady=false;
 const previewSearch=flag+'&masswrightRoute=1'+(qa?'&qaMissionSelect=1':''),run={phaseIdx:0,finished:false,creditsEarned:0,score:10,kills:0},save={credits:qa?0:100,choices:{}},writes=[],counts={mount:0,detach:0,fallback:0,next:0},panel=new Set(),labels=['fire','aim','heavy','lock','melee','jump','dash'].map(n=>({dataset:{btn:n},span:{textContent:n},aria:n,getAttribute(){return this.aria;},setAttribute(k,v){this.aria=v;},querySelector(){return this.span;}}));const el=()=>({style:{},textContent:'',setAttribute(){},append(){},remove(){panel.delete(this);}});
 const ctx={T,run,save,MISSIONS,missionIdx:10,runToken:token,previewSearch,enabledRuntimeFlag,qaMissionSelect:qa,moonTrial:null,masswrightSourceReceipt:null,m11Receipt,prismGate,prismInput,M11_PRISM_RELAYS:RELAYS,GLTFLoader,MeshoptDecoder:{},AbortController,
  fetch:async n=>{const b=await fetchAsset(n);return{ok:true,arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};},
  mountPrismRelay:async opts=>{counts.mount++;if(fail)return{active:false};const m=await mountPrismRelay({...opts,loader:new GLTFLoader()});if(m.detach){const fn=m.detach;m.detach=()=>{counts.detach++;fn();};}mountedReady=true;if(hold)await hold;return m;},
  document:{createElement:el,querySelectorAll:()=>labels,body:{append:n=>panel.add(n),classList:{add(){},remove(){}}}},clearDockInput(){},clearRadio(){},clearHitArcs(){},showScreen(){},show(){},updateTouchVisibility(){},$(){return el();},state:'playing',camera:{aspect:1.78},renderer:{setRenderTarget(){},render(){if(renderFault)throw Error('render fault');}},input:{moveX:0,moveY:0,pressed:new Set(),poll(){},requestLock(){}},openPause(){ctx.state='paused';ctx.moonTrial?.runtime?.pause();},launchCourse(){counts.fallback++;},
  groundHandoffGuard:false,finalEncounter:null,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07DistributionEnabled:()=>false,m07ResolvedToken:null,bikeTrial:null,moonEnabled:()=>false,encounterMission:()=>null,missionLab:null,audio:{sfx(){}},banner(){},localStorage:{setItem(k,v){writes.push(v);}},SAVE_KEY:'stock',startPhase:i=>{assert.equal(i,1);run.phaseIdx=i;counts.next++;assert(m11Gate(previewSearch,10,1,MISSIONS[10].phases[1],token,ctx.masswrightSourceReceipt,false));},console:{warn(){}}
 };
 vm.createContext(ctx);vm.runInContext(slice('function clearMoonTrial()','function clearM09QuietTrial()'),ctx);vm.runInContext(slice('function completePhase()','function updatePhase('),ctx);vm.runInContext(src.match(/function persist\(\) \{[^\n]+\}/)[0],ctx);return{ctx,run,save,writes,counts,labels,panel,get mountedReady(){return mountedReady;}};
}
const wait=async pred=>{for(let i=0;i<1000;i++){if(pred())return;await new Promise(r=>setTimeout(r,3));}throw Error('prism host timeout');};
for(const qa of [false,true])test('actual source native C01 completion and genuine M11 C02 prior receipt once '+(qa?'QA':'normal'),async()=>{
 const h=host({qa}),c=h.ctx;assert(c.enterPrismTrial({mode:'dogfight'},phase));assert(!c.enterPrismTrial({mode:'dogfight'},phase));await wait(()=>c.moonTrial?.runtime);const r=c.moonTrial.runtime;c.completePhase();assert.equal(h.save.credits,qa?0:100);
 const dt=qa?1/60:1/30;for(let i=0;i<3600&&c.moonTrial;i++){const s=r.snapshot(),p=c.input.pressed;p.clear();c.input.moveX=c.input.moveY=0;c.input.firing=false;if(!s.awaitNeutral){if(s.status==='fly'){const u=steer(s);c.input.moveX=u.x;c.input.moveY=u.y;c.input.firing=s.rival.life>0&&s.s>15;if(s.near&&!s.tuned)p.add('jump');}else if(s.status==='arrival')p.add('confirm');else assert.fail(s.reason);}
 c.tickMoonTrial(dt);if(c.moonTrial){assert.equal(h.save.credits,qa?0:100);assert.equal(h.run.phaseIdx,0);assert.equal(c.masswrightSourceReceipt,null);}
 }
 assert.equal(c.moonTrial,null);assert.equal(h.run.phaseIdx,1);assert.equal(h.run.score,10+360+95);assert.equal(h.run.kills,1);assert.equal(h.save.credits,qa?30:130);assert.equal(h.run.creditsEarned,30);assert.deepEqual(h.counts,{mount:1,detach:1,fallback:0,next:1});assert.equal(c.masswrightSourceReceipt.token,token);assert.equal(h.panel.size,0);assert.equal(h.labels.find(o=>o.dataset.btn==='lock').aria,'lock');c.tickMoonTrial(dt);assert.equal(h.save.credits,qa?30:130);if(qa)c.persist();assert.equal(h.writes.length,0);
});
test('actual source skip, paused load failure, stale owner and render fault return original dogfight only once',async()=>{
 for(const opts of [{},{fail:true},{renderFault:true}]){const h=host(opts),c=h.ctx;assert(c.enterPrismTrial({},phase));await wait(()=>c.moonTrial?.runtime||c.moonTrial?.failed);if(opts.fail){c.state='paused';c.tickMoonTrial(.016);assert.equal(h.counts.fallback,0);c.state='playing';}c.tickMoonTrial(.016);if(!opts.fail&&!opts.renderFault){c.input.pressed.add('dash');c.tickMoonTrial(.016);}c.tickMoonTrial(.016);assert.equal(h.counts.fallback,1);assert.equal(h.counts.next,0);assert.equal(h.save.credits,100);assert.equal(c.masswrightSourceReceipt,null);}
 let release;const h=host({hold:new Promise(r=>release=r)}),c=h.ctx;c.enterPrismTrial({},phase);await wait(()=>h.mountedReady);c.runToken++;c.tickMoonTrial(.016);release();await wait(()=>h.counts.detach===1);assert.equal(h.counts.fallback,0);assert.equal(h.counts.next,0);assert.equal(h.save.credits,100);
});
test('actual pinned prism view normal disposal is exact even with removal/dispose listener faults',async()=>{
 const tracked=new Map(),base=new GLTFLoader(),capture=root=>root.traverse(o=>{for(const r of [o.geometry,o.skeleton,...[o.material].flat().filter(Boolean).flatMap(m=>[m,...Object.values(m).filter(t=>t?.isTexture)])])if(r&&!tracked.has(r)){tracked.set(r,0);const fn=r.dispose?.bind(r);r.dispose=()=>{tracked.set(r,tracked.get(r)+1);fn?.();};}});
 const m=await mountPrismRelay({gate:gate(),fetchAsset,loader:{async parseAsync(...a){const g=await base.parseAsync(...a);capture(g.scene);return g;}}});assert(m.active,m.reason);capture(m.view.scene);m.view.scene.getObjectByName('M11_Actual_VXShip').addEventListener('removed',()=>{throw Error('forced clone detach');});const g=m.view.scene.getObjectByName('M11_GravityBoundary_0').geometry;g.addEventListener('dispose',()=>{throw Error('forced local dispose');});m.detach();m.detach();assert.equal(m.view.scene.children.length,0);assert(tracked.size>100&&[...tracked.values()].every(n=>n===1));console.log('M11 actual owned resource disposal',tracked.size);
});

test('actual solid original outboard relay hardware never obstructs any physical capture-disc sample',async()=>{
 const m=await mountPrismRelay({gate:gate(),loader:new GLTFLoader(),fetchAsset});assert(m.active);try{const r=m.runtime,v=m.view;v.pose(r.snapshot(),1.78);v.scene.updateMatrixWorld(true);const ray=new T.Raycaster();let samples=0;
 for(let i=0;i<3;i++){const group=v.scene.getObjectByName('M11_DriftingRelay_'+i),model=group.children[0],p=group.position,b=new T.Box3().setFromObject(model,true);assert(b.min.x>27.9||b.max.x<-27.9,'solid hardware intrudes on flight hull envelope');
 for(let x=-8;x<=8;x+=.4)for(let y=-8;y<=8;y+=.4){if(Math.hypot(x,y)>8)continue;samples++;ray.set(new T.Vector3(p.x+x,p.y+y,p.z+8),new T.Vector3(0,0,-1));ray.far=16;assert.equal(ray.intersectObject(model,true).length,0);}}
 console.log('M11 actual relay aperture plus hull ray samples',samples);assert(samples>3500);}finally{m.detach();}
});
test('Independent actual native touch aim brakes flight; no touch-only control mismatch',async()=>{
 const {Input}=await import('../src/input.js');const i=Object.create(Input.prototype);Object.assign(i,{_touchBtns:{aim:true},aimHeld:false,padAim:false,fireHeld:false,padFire:false,fireIds:new Set(),pressed:new Set(),moveX:0,moveY:0});
 assert(i.aim);assert(prismInput(i).brake);
 const a=new PrismRelayFlight(gate()),b=new PrismRelayFlight(gate());a.step(1/60,{},token);b.step(1/60,{},token);for(let j=0;j<120;j++){a.step(1/60,prismInput(i),token);b.step(1/60,{},token);}assert(a.sim.speed<b.sim.speed-5);assert(a.sim.s<b.sim.s-10);
});
test('Independent native checkpoint restores cooldowns, active projectile target identity, and deterministic continuation',()=>{
 const a=new PrismRelayFlight(gate()),b=new PrismRelayFlight(gate()),d=1/120;
 const inputs=r=>{const s=r.snapshot(),c={...steer(s),fire:s.s>43,heavy:s.s>44&&s.s<48};if(s.near&&!s.tuned)c.tune=true;return c;};
 a.step(d,{},token);b.step(d,{},token);
 for(let j=0;j<3000&&a.index<1;j++){const c=inputs(a);a.step(d,c,token);b.step(d,c,token);}
 assert.equal(a.index,1);assert.equal(b.index,1);assert(a.sim.missileCd>0);assert(a.sim.fire>0);assert(a.sim.bolts.some(x=>x.target));
 const before=b.sim,oldRival=before.raiders[0],state=s=>({s:s.s,t:s.t,x:s.x,y:s.y,vx:s.vx,vy:s.vy,hull:s.hull,cells:s.cells,fire:s.fire,hurt:s.hurt,boost:s.boost,missileCd:s.missileCd,baseSpeed:s.baseSpeed,speed:s.speed,captured:s.captured,kills:s.kills,wells:s.wells,raiders:s.raiders,bolts:s.bolts.map(({target,...p})=>({...p,target:target?.id??null})),lock:s.primaryLock?.id});
 const old=state(before);assert(b.retry());assert.notEqual(b.sim,before);assert.notEqual(b.sim.raiders[0],oldRival);assert.deepEqual(state(b.sim),old);
 for(const bolt of b.sim.bolts)if(bolt.target)assert.equal(bolt.target,b.sim.raiders[0]);
 b.step(d,{},token); // neutral quarantine releases without advancing checkpoint
 for(let i=0;i<120;i++){const c=inputs(a);a.step(d,c,token);b.step(d,c,token);assert.deepEqual(state(b.sim),state(a.sim));}
});
test('Independent actual centered visual hulls coincide with native rival and stone envelopes',async()=>{
 const m=await mountPrismRelay({gate:gate(),loader:new GLTFLoader(),fetchAsset});assert(m.active,m.reason);
 try{const s=m.runtime.snapshot(),v=m.view;v.pose(s,1.78);v.scene.updateMatrixWorld(true);
  const bb=n=>new T.Box3().setFromObject(v.scene.getObjectByName(n),true).getBoundingSphere(new T.Sphere());
  const p=bb('M11_Prism_Kestrel'),r=bb('M11_Actual_VXShip');assert(p.center.distanceTo(new T.Vector3(s.x,s.y,-s.s))<1e-5);assert(r.center.distanceTo(new T.Vector3(s.rival.x,s.rival.y,-s.rival.s))<1e-5);assert(p.radius<2.9);assert(r.radius<2.3);
  for(let i=0;i<2;i++){const stone=bb('M11_GravityRock_'+i),well=m.runtime.sim.wells[i];assert(stone.center.distanceTo(new T.Vector3(well.x,well.y,-well.s))<1e-5);assert(stone.radius+p.radius<well.r);}
  for(const side of [-1,1]){const b=new T.Box3().setFromObject(v.scene.getObjectByName('M11_ShatteredRingBackdrop_'+side),true);assert(b.min.x>27.9||b.max.x<-27.9);}
 }finally{m.detach();}
});
test('Independent native C01 prior receipt rejects forged/copied source or phase, C02 exact genuine accepted',()=>{
 const ph=MISSIONS[10].phases[1],search='?masswrightRoute=1',r=m11Receipt(10,0,phase,token);
 assert(r);assert(m11Gate(search,10,1,ph,token,r,false));assert(!m11Gate(search,10,1,ph,token,{...r},false));assert(!m11Gate(search,10,1,ph,token,{source:'M11.C01',token,label:phase.label},false));assert(!m11Receipt(10,0,{...phase},token));assert(!m11Gate(search,10,1,{...ph},token,r,false));assert(!m11Gate(search,10,1,ph,token+1,r,false));
});
test('Independent stale prism owner tick does not retire a newer flight owner',()=>{
 const h=host(),c=h.ctx;const stale={token:token-1};const newer={marker:true};c.moonTrial=newer;c.tickPrismTrial(stale,1/60);assert.equal(c.moonTrial,newer);assert.equal(h.counts.fallback,0);
});

test('authored ship +X nose faces flight -Z and the hostile faces the approaching pilot',async()=>{
 const m=await mountPrismRelay({gate:gate(),loader:new GLTFLoader(),fetchAsset});assert(m.active,m.reason);
 try{m.view.pose(m.runtime.snapshot(),1.78);m.view.scene.updateMatrixWorld(true);
 const pilot=m.view.scene.getObjectByName('M11_Prism_Kestrel'),rival=m.view.scene.getObjectByName('M11_Actual_VXShip');
 assert(new T.Vector3(1,0,0).transformDirection(pilot.children[0].matrixWorld).distanceTo(new T.Vector3(0,0,-1))<1e-6);
 assert(new T.Vector3(1,0,0).transformDirection(rival.matrixWorld).distanceTo(new T.Vector3(0,0,1))<1e-6);
 }finally{m.detach();}
});
