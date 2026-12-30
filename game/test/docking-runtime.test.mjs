import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {dockReadout,loadDockingAssets,canStartDockTrial,recordDockSourcePhase,dockInput,DockTrialController,makeDockingView,SOURCE,DOCK_ASSET_PINS,sourceElapsedDelta} from '../src/dockingRuntime.js';
const fetchAsset=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),loader=new GLTFLoader(),assets=await loadDockingAssets({fetchAsset,loader});
const zero=()=>({axes:{horizontal:0,vertical:0,roll:0,advance:0,match:0},confirm:false,memorySkip:false,assist:false,skip:false,pause:false});
const create=()=>new DockTrialController({runToken:17,receipts:SOURCE.phases.slice(0,2),opts:{mode:'transit',biome:0,label:'DOCK THREE ESCAPE'}});
const tick=(d,c=zero(),dt=1/60,token=17)=>d.tick(dt,c,token);
const edge=(d,k)=>tick(d,{...zero(),[k]:true});
test('flag/source gate requires actual ordered two source phase receipts and loaded assets',()=>{let r=[];r=recordDockSourcePhase(r,0,1);assert.deepEqual(r,[]);r=recordDockSourcePhase(r,0,0);r=recordDockSourcePhase(r,0,0);r=recordDockSourcePhase(r,0,1);assert.deepEqual(r,SOURCE.phases.slice(0,2));for(const [q,m,p,t,a,x] of [['',0,2,'crossing',assets,r],['?m01Dock=1',1,2,'crossing',assets,r],['?m01Dock=1',0,1,'reach',assets,r],['?m01Dock=1',0,2,'crossing',assets,[]],['?m01Dock=1',0,2,'crossing',null,r]])assert.equal(canStartDockTrial(q,m,p,t,a,x),false);assert.equal(canStartDockTrial('?m01Dock=1',0,2,'crossing',assets,r),true);});
test('real pinned station and ship parse, pivot/reparent clones only and reduced motion fixed',()=>{assert.equal(Object.keys(DOCK_ASSET_PINS).length,2);const original=assets.station.getObjectByName('DockCollar_120'),parent=original.parent;const view=makeDockingView(assets);assert.equal(view.collar.children.length,7);assert.equal(original.parent,parent);const d=create();d.state.collarMark=35;d.state.rollMark=36;view.pose(d.state,16/9,true);assert.equal(view.collar.rotation.z,0);assert.equal(view.shipGroup.rotation.z,0);assert.equal(view.camera.aspect,16/9);view.pose(d.state,1,false);assert.notEqual(view.collar.rotation.z,0);assert.ok(view.camera.position.toArray().every(Number.isFinite));view.dispose();view.dispose();assert.equal(view.scene.children.length,0);assert.equal(original.parent,parent);});
test('wrong asset bytes reject before parser and source falls back',async()=>{let parseCount=0;const fake={parseAsync:()=>{parseCount++;throw Error('invalid')}};await assert.rejects(loadDockingAssets({fetchAsset:async()=>new Uint8Array(2),loader:fake}),/size/);assert.equal(parseCount,0);});
test('controller 30/60fps same fixed ticks and one source handoff after latch/skip memory/depart',()=>{const states=[];for(const fps of [30,60]){const d=create();tick(d);edge(d,'assist');for(let i=0;i<fps*7;i++)tick(d,zero(),1/fps);assert.equal(d.state.stage,'latch');states.push(d.state);edge(d,'confirm');assert.equal(d.state.stage,'memory-optional');edge(d,'memorySkip');assert.equal(d.state.stage,'depart-ready');edge(d,'confirm');assert.equal(d.state.stage,'source-transit');assert.equal(tick(d,{...zero(),axes:{...zero().axes,advance:1}}),null);const receipt=tick(d);assert.equal(receipt.kind,'source-transit-handoff');assert.equal(receipt.currencyDelta,0);assert.equal(receipt.opts.label,'DOCK THREE ESCAPE');assert.equal(tick(d),null);assert.equal(d.state.sourceCompleted.length,2);}assert.deepEqual(states[0],states[1]);});
test('pause freezes ticks, resume waits fresh neutral, retries recover, stale tokens ignored',()=>{const d=create();tick(d);edge(d,'assist');const initial=d.state.tickCount;d.pause();for(let i=0;i<30;i++)tick(d);assert.equal(d.state.tickCount,initial);d.resume();const held={...zero(),axes:{...zero().axes,advance:1}};tick(d,held);assert.equal(d.state.tickCount,initial);tick(d);tick(d,zero(),.05,16);assert.equal(d.state.tickCount,initial);tick(d,zero(),.05);assert.ok(d.state.tickCount>initial);d.retry();assert.equal(d.state.stage,'approach');assert.equal(d.awaitNeutral,true);});
test('explicit skip is zero-value, one handoff only, requires neutral',()=>{const d=create();tick(d);assert.equal(edge(d,'skip'),null);assert.equal(tick(d,{...zero(),skip:true}),null);assert.equal(tick(d).reason,'explicit optional skip');assert.equal(tick(d),null);});
test('existing keyboard/controller/touch edge mapping and signed normalized nonfinite input',()=>{const c=dockInput({moveX:.8,moveY:-.6,aim:true,heavyHeld:false,firing:true,pressed:new Set(['melee','lock'])});assert.deepEqual(c.axes,{horizontal:1,vertical:-1,roll:-1,advance:1,match:1});assert.equal(c.confirm,true);assert.equal(c.assist,true);assert.equal(dockInput({moveX:NaN}).axes.horizontal,0);});

test('optional docking adds no extra stock rank elapsed time; ordinary source clock unchanged',()=>{assert.equal(sourceElapsedDelta(.05,true),0);assert.equal(sourceElapsedDelta(.05,false),.05);});

test('Dock Three guidance follows wrapped roll and switches to the live band',()=>{
 const d=create();tick(d);
 d.state.rollMark=350;d.state.collarMark=10;
 const hud=dockReadout(d.indicators(),true);
 assert.match(hud.marks,/LEFT 48.*UP 36.*ROLL \+ 20/);
 assert.doesNotMatch(hud.marks,/HOLD/);
 edge(d,'assist');
 for(let i=0;i<200&&d.state.stage==='approach';i++)tick(d);
 assert.equal(d.state.stage,'match');
 assert.match(dockReadout(d.indicators(),true).marks,/HOLD/);
});
test('The Kestrel and collar centre stay framed at phone aspect ratios',()=>{
 const d=create(),v=makeDockingView(assets);
 try{
  for(const aspect of [360/800,390/844,1,16/9,21/9]){
   for(const reduced of [true,false]){
    for(const approachMark of [0,20,50,80,100]){
     for(const xMark of [-100,100]){
      v.pose({...d.state,xMark,approachMark},aspect,reduced);
      v.camera.updateMatrixWorld();
      const bounds=new T.Box3().setFromObject(v.shipGroup,true);
      for(const x of [bounds.min.x,bounds.max.x]){
       for(const y of [bounds.min.y,bounds.max.y]){
        for(const z of [bounds.min.z,bounds.max.z]){
         const pt=new T.Vector3(x,y,z).project(v.camera);
         assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y),Math.abs(pt.z))<1,
          JSON.stringify({aspect,reduced,approachMark,xMark,pt}));
        }
       }
      }
      const pivot=v.collar.position.clone().project(v.camera);
      assert.ok(Math.abs(pivot.x)<.7&&Math.abs(pivot.y)<.7);
     }
    }
   }
  }
 }finally{v.dispose();}
});
