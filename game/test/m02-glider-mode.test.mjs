import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {GLIDER_ASSET_SHA256} from '../src/gliderAssetHashes.js';
import {loadM02GliderBundle,tryLoadM02GliderBundle,useM02Glider,createM02GliderFlow,createM02GliderWorld,M02_GLIDER_ID,validateAssetBytes,prepareGliderGeometry} from '../src/m02GliderMode.js';
import {prepareM02Canyon,createM02World,groundBox,resolveM02XZ,needsM02Recovery} from '../src/m02Canyon.js';import {jetStep} from '../src/hover.js';
const loader=new GLTFLoader(),asset=async n=>fs.readFile(new URL('../../web/'+n,import.meta.url));
const params={fetchAsset:asset,loader};const prepared=await loadM02GliderBundle(params);
const v=arr=>new T.Vector3(...arr),hero=(arr,grounded=true)=>({pos:v(arr),grounded,yaw:Math.PI});
const a=prepared.addendum,entry=a.return_gltf,stand=a.target_gltf,upper=prepared.geometry.upper,helper=prepared.helperAnchor;
const flow=cp=>createM02GliderFlow({addendum:a,legacyTarget:upper,helperAnchor:helper,checkpoint:cp});
const input=(...x)=>({pressed:new Set(x)});
test('pinned SHA-256 checks all six exact asset files before parse; missing and corrupt fallback',async()=>{
 assert.equal(Object.keys(GLIDER_ASSET_SHA256).length,6);
 for(const n of Object.keys(GLIDER_ASSET_SHA256))assert.equal((await validateAssetBytes(n,await asset(n))).byteLength,GLIDER_ASSET_SHA256[n].bytes);
 let parseCount=0,warnings=0;const fake={parseAsync(){parseCount++;throw Error('should not parse');}};
 const corrupt=await tryLoadM02GliderBundle({fetchAsset:async n=>{const b=await asset(n);if(n==='m02_glider_extension_visual_v002.glb')b[50]^=1;return b;},loader:fake},()=>warnings++);
 assert.equal(corrupt,null);assert.equal(parseCount,0);assert.equal(warnings,1);
 assert.equal(await tryLoadM02GliderBundle({fetchAsset:async n=>{if(n.includes('extension'))throw Error('missing');return asset(n);},loader:fake},()=>warnings++),null);
 assert.equal(parseCount,0);assert.equal(warnings,2);
});
test('only explicit secondary flag and M02 reach phase can use addon; v001 unaffected without secondary flag',()=>{
 for(const flags of ['','?m02Canyon=1','?m02Glider=1','?m02Canyon=1&m02Glider=0'])assert.equal(useM02Glider(flags,1,2,'reach',prepared),false);
 const flag='?m02Canyon=1&m02Glider=1';assert.equal(useM02Glider(flag,1,2,'reach',prepared),true);
 assert.equal(useM02Glider(flag,1,1,'wave',prepared),false);assert.equal(useM02Glider(flag,0,2,'reach',prepared),false);assert.equal(useM02Glider(flag,1,2,'reach',null),false);
});
test('actual loader and single original dynamic glider excluded from static batch, geometry+collision exactly conserved',()=>{
 assert.equal(prepared.verifiedProxies,58);assert.equal(prepared.stats.wholeTriangles,127059);
 assert.equal(prepared.stats.batchedTriangles+prepared.stats.dynamicTriangles,127059);assert.ok(prepared.stats.dynamicPrimitives>0);
 assert.equal(prepared.template.getObjectsByProperty('name','M02_Glider_Interaction').length,0);assert.equal(prepared.dynamicTemplate.name,'M02_Glider_Interaction');
 assert.ok(prepared.dynamicTemplate.position.distanceTo(v(a.glider_prop_gltf))<.025);
 assert.ok(prepared.stats.wholeRenderPrimitives<500);
 const names=prepared.template.children.flatMap(o=>o.userData.sourceNames??[]);assert.ok(!names.some(n=>n.includes('M02_Glider_Interaction')));
 console.log('Actual SHA-pinned combined GLB geometry',prepared.stats.wholeTriangles,'tris,',prepared.stats.wholeSourcePrimitives,'→',prepared.stats.wholeRenderPrimitives,'primitives incl dynamic',prepared.stats.dynamicPrimitives,'dynamic tris',prepared.stats.dynamicTriangles,'proxies',prepared.verifiedProxies);
});
test('v001 default world stays stock addon-free even after preparing v002 from actual source',async()=>{
 const base=JSON.parse((await asset('m02_asset_manifest.json')).toString());
 const load=async n=>{const b=await asset(n);return(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene};
 const [visual,collision]=await Promise.all([load('m02_sunstone_scene.glb'),load('m02_sunstone_collisions.glb')]);const p=prepareM02Canyon(base,visual,collision),scene=new T.Scene(),w=createM02World(scene,p,{});
 assert.equal(p.stats.sourcePrimitives,2024);assert.equal(p.stats.batchedPrimitives,330);assert.equal(w.isM02Glider,undefined);assert.equal(w.reachedObjective(v(upper),true),true);
 w.dispose();assert.equal(scene.children.length,0);
});
test('full optional flow using existing input edges: Taro onboard, collect, return, release, witness, no completion until old upper',()=>{
 const scene=new T.Scene();let helperCalled=0;const source=new T.Group(),sourceParent=new T.Group();source.name='Taro';source.position.set(2,4,6);sourceParent.add(source);
 const w=createM02GliderWorld(scene,prepared,{}, {helperFactory:(name)=>{assert.equal(name,'TARO');helperCalled++;return source;}});
 assert.equal(helperCalled,1);assert.equal(w.helperPresent,true);assert.equal(source.parent,sourceParent);assert.deepEqual(source.position.toArray(),[2,4,6]);assert.notEqual(w.group.getObjectByName('M02_AdultHelper'),source);assert.ok(w.helperAnchor.every(Number.isFinite));
 assert.equal(w.group.getObjectsByProperty('name','M02_Glider_Interaction').length,1);
 let h=hero(entry),i=input('melee','confirm','dash');assert.ok(w.gliderPrompt(h).includes('TARO'));assert.ok(w.applyGliderInput(i,h));assert.deepEqual([...i.pressed],['dash']);
 assert.equal(w.gliderObjective().stage,'outbound');assert.deepEqual(w.target,stand);assert.equal(w.reachedObjective(v(stand),true),false);
 h=hero(stand,false);i=input('melee');assert.equal(w.applyGliderInput(i,h),false);assert.equal(i.pressed.has('melee'),true);
 h=hero(stand);assert.ok(w.applyGliderInput(i,h));assert.equal(w.gliderFlow.stage,'carrying');
 w.updateGlider(0,h);assert.ok(w.gliderProp.position.distanceTo(h.pos)>0&&w.gliderProp.position.distanceTo(h.pos)<1.5);
 assert.ok(w.gliderProp.visible);assert.equal(w.reachedObjective(v(entry),true),false);
 h=hero(entry);w.updateGlider(.01,h);assert.equal(w.gliderFlow.stage,'readyRelease');assert.equal(w.applyGliderInput(input('confirm'),h),true);
 w.updateGlider(.9,h);assert.equal(w.gliderFlow.stage,'launched');assert.ok(w.gliderProp.position.distanceTo(h.pos)>2);
 w.updateGlider(1.2,h);assert.equal(w.gliderFlow.stage,'witness');assert.equal(w.gliderProp.visible,false);w.updateGlider(.55,h);assert.equal(w.gliderFlow.stage,'completed');
 assert.deepEqual(w.target,upper);assert.equal(w.reachedObjective(v(upper),false),false);assert.equal(w.reachedObjective(v(upper),true),true);
 assert.deepEqual(w.drainGliderEvents().map(e=>e.kind),['onboard','collect','return','release','witness','complete']);assert.equal(w.gliderFlow.reward,0);
 assert.equal(w.reachedObjective(v(upper),true),true);assert.deepEqual(w.drainGliderEvents(),[]);w.dispose();assert.equal(scene.children.length,0);
});
test('direct upper exit always works, even if optional route abandoned, helper absent or no update hook',()=>{
 for(const started of [false,true]){
  const scene=new T.Scene(),w=createM02GliderWorld(scene,prepared,{},{helperFactory:()=>{throw Error('no model')}});
  assert.equal(w.helperPresent,false);assert.equal(w.helperWarning,'no model');
  if(started)assert.ok(w.applyGliderInput(input('melee'),hero(entry)));
  assert.equal(w.reachedObjective(v(upper),true),true);assert.equal(w.gliderFlow.stage,'bypassed');assert.equal(w.gliderFlow.reward,0);
  assert.equal(w.drainGliderEvents().filter(e=>e.kind==='bypass').length,1);assert.equal(w.reachedObjective(v(upper),true),true);assert.deepEqual(w.drainGliderEvents(),[]);w.dispose();
 }
 const child=new T.Group();child.name='GliderChild';const c=createM02GliderWorld(new T.Scene(),prepared,{}, {helperFactory:()=>child});assert.equal(c.helperPresent,false);assert.match(c.helperWarning,/Finale child/);c.dispose();
 const f=flow();assert.equal(f.bypass(v(entry),true),true);assert.equal(f.stage,'bypassed');assert.equal(f.interaction(hero(entry)),false);
});
test('checkpoint after collect and launch restores one-shot action sequence; recovery never awards additional state',()=>{
 let f=flow();f.interaction(hero(entry));f.interaction(hero(stand));assert.deepEqual(f.drainEvents().map(e=>e.kind),['onboard','collect']);
 assert.deepEqual(f.recover(),entry);let b=flow(f.snapshot());assert.equal(b.stage,'carrying');assert.deepEqual(b.drainEvents(),[]);
 b.tick(.1,hero(entry));b.interaction(hero(entry));b.tick(.9,hero(entry));assert.deepEqual(b.drainEvents().map(e=>e.kind),['return','release']);
 let c=flow(b.snapshot());assert.ok(c.visual(hero(entry)).t>0);c.tick(1.2,hero(entry));c.tick(.55,hero(entry));assert.equal(c.stage,'completed');assert.deepEqual(c.drainEvents().map(e=>e.kind),['witness','complete']);
 let d=flow(c.snapshot());assert.equal(d.reward,0);assert.equal(d.allowLegacyExit(v(upper),true),true);assert.deepEqual(d.drainEvents(),[]);
 const bad=flow({id:M02_GLIDER_ID,stage:'completed',clock:0,recoveries:0,emitted:[]});assert.equal(bad.stage,'bypassed');assert.ok(bad.warning);assert.equal(bad.allowLegacyExit(v(upper),true),true);
});
test('isolated clones independent, actual carry hand anchor bounded, context input not consumed outside actionable area',()=>{
 const scene=new T.Scene(),x=createM02GliderWorld(scene,prepared,{}),y=createM02GliderWorld(scene,prepared,{});
 assert.notEqual(x.gliderProp,y.gliderProp);const home=y.gliderProp.position.clone();
 const h=hero([0,12,0]),i=input('melee','dash','lock');assert.equal(x.applyGliderInput(i,h),false);assert.deepEqual([...i.pressed],['melee','dash','lock']);
 x.applyGliderInput(input('melee'),hero(entry));x.applyGliderInput(input('melee'),hero(stand));
 const carrier=hero(stand),hand=carrier.pos.clone().add(v([.3,1.2,0]));x.updateGlider(0,carrier,hand);assert.ok(x.gliderProp.position.distanceTo(hand)<1e-8);assert.ok(y.gliderProp.position.distanceTo(home)<1e-8);
 x.updateGlider(0,carrier,v([999,999,999]));assert.ok(x.gliderProp.position.distanceTo(carrier.pos)<1.5);
 x.dispose();x.dispose();assert.equal(scene.children.length,1);y.dispose();assert.equal(scene.children.length,0);
});
function walk(points,fps,speed=4){
 const w=prepared.geometry,p={pos:v(points[0]),vel:v([0,0,0]),flight:false,takeoff:0,grounded:true,energy:120,jetT:0};
 const h=1/120;let n=0;
 for(const pt of points.slice(1)){
  let done=false;
  for(let frame=0;frame<fps*20&&!done;frame++)for(let i=0;i<120/fps;i++){
   let dx=pt[0]-p.pos.x,dz=pt[2]-p.pos.z,d=Math.hypot(dx,dz);
   if(d<.025&&p.grounded){done=true;break;}
   const speedNow=Math.min(speed,d/h);p.vel.x=d>1e-9?dx/d*speedNow:0;p.vel.z=d>1e-9?dz/d*speedNow:0;
   jetStep(p,0,h);p.pos.addScaledVector(p.vel,h);resolveM02XZ(w,p.pos,.45,p.pos.y);
   const f=groundBox(w,p.pos.x,p.pos.z,p.pos.y),gh=f?.top??-30;
   if(p.pos.y<=gh&&p.vel.y<=.5){p.pos.y=gh;p.vel.y=0;p.grounded=true;} else if(p.pos.y>gh+.03)p.grounded=false;
   assert.equal(needsM02Recovery(w,p.pos),false);n++;
  }assert.ok(done,'blocked waypoint '+pt);
 }return p.pos;
}
test('real adapter movement contract outbound and return plus original east stairs at 30/60 FPS',()=>{
 for(const fps of [30,60]){
  assert.ok(walk(a.route_waypoints_gltf,fps).distanceTo(v(stand))<.075);
  assert.ok(walk(a.route_waypoints_gltf.slice().reverse(),fps).distanceTo(v(entry))<.075);
  assert.ok(walk([entry,upper],fps,7.4).distanceTo(v(upper))<.08);
 }
});
test('transactional partial world creation cleans scene group on forced state initialization failure',()=>{
 const scene=new T.Scene(),sentinel=new T.Group();scene.add(sentinel);assert.throws(()=>createM02GliderWorld(scene,{...prepared,addendum:{...prepared.addendum,target_gltf:null}}),/slice/);assert.deepEqual(scene.children,[sentinel]);const base=createM02World(scene,prepared);assert.equal(scene.children.length,2);assert.deepEqual(base.target,upper);assert.equal(base.reachedObjective(v(upper),true),true);base.dispose();assert.deepEqual(scene.children,[sentinel]);
});
test('forced glider optional exit exception cannot strand the real grounded beacon',()=>{
 const scene=new T.Scene(),w=createM02GliderWorld(scene,prepared);let calls=0;w.gliderFlow.allowLegacyExit=()=>{calls++;throw Error('forced glider exit fault')};
 assert.equal(w.reachedObjective(v(prepared.geometry.spawn),true),false);assert.equal(calls,0);
 assert.equal(w.reachedObjective(v(w.legacyTarget),true),true);assert.equal(calls,1);assert.equal(w.isM02Glider,false);assert.deepEqual(w.target,w.legacyTarget);
 assert.equal(w.reachedObjective(v(w.legacyTarget),true),true);assert.equal(calls,1);w.dispose();
});
