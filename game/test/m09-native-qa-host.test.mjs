import './nodeImageShim.mjs';import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {chapterWorldReview,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';import {loadM09NativeAssets,createM09NativeWorld} from '../src/m09ChapterWorld.js';import {MISSIONS} from '../src/story.js';import {PALETTES} from '../src/world.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url)),q='?qaMissionSelect=1&shatteredOrbitPreview=1';
test('exact source QA host loads native lunar geography, opt-out/missing/corrupt rollback and repeat ownership',async()=>{
 let loads=0;const specs={8:signal=>{loads++;return loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:get,signal});}};
 for(const s of ['', '?shatteredOrbitPreview=1','?qaMissionSelect=1',q+'&chapterWorlds=0']){const result=await preloadChapterGeography(s,specs);assert.equal(result[8].reason,'not requested');assert.equal(chapterGeographyReport(s,8,{},result[8]).status,'disabled');}assert.equal(loads,0);
 const rs=await preloadChapterGeography(q,specs);assert.equal(loads,1);assert(rs[8].asset);
 const scene=new T.Scene(),section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));let fallback=0;
 const ctx={world:null,scene,m09CraterAssets:rs[8].asset,chapterWorldReview,createM09NativeWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){fallback++;const group=new T.Group();group.name='stock';scene.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const load=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 try{
  for(let i=0;i<3;i++){load(8);assert.equal(scene.children.length,1);assert.equal(ctx.world.chapterId,'M09.lunarCrater');assert.equal(ctx.world.gravPads.length,2);assert.equal(chapterGeographyReport(q,8,ctx.world,rs[8],false).displayed,false);}
  ctx.previewSearch=q+'&chapterWorlds=0';load(8);assert.equal(ctx.world.group.name,'stock');ctx.previewSearch=q;ctx.m09CraterAssets=null;load(8);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,8,ctx.world,{reason:'missing'}).reason,'missing');ctx.m09CraterAssets={nodes:{}};load(8);assert.equal(ctx.world.group.name,'stock');assert.equal(ctx.chapterGeographyFailure,'native world construction failed');assert.equal(scene.children.length,1);assert.equal(fallback,3);
  ctx.m09CraterAssets=rs[8].asset;load(8);assert.equal(ctx.world.chapterId,'M09.lunarCrater');assert.equal(scene.children.length,1);
 }finally{ctx.world?.dispose();rs[8].asset.dispose();}
 assert.equal(scene.children.length,0);
});

test('actual previous observatory owner mounts only from ordered real receipts, retires native world once and keeps fallback intact',async()=>{
 const {loadM09ObservatoryBundle,createM09ObservatoryWorld,useM09Observatory,M09_SOURCE_EVIDENCE}=await import('../src/m09Observatory.js'),native=await loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:get}),loader=new GLTFLoader();
 loader.register(()=>({name:'NODE_TEST_TEXTURE',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
 const prior=await loadM09ObservatoryBundle({fetchAsset:get,loader,timeoutMs:2000}),scene=new T.Scene(),world=createM09NativeWorld(scene,native,PALETTES[2]),section=src.slice(src.indexOf('function enterM09ObservatoryTrial('),src.indexOf('// Optional M13 chart-spur'));
 let disposed=0;const orig=world.dispose;world.dispose=()=>{disposed++;orig();};const hero={pos:new T.Vector3(0,.17,11),vel:new T.Vector3()},pickup={pos:new T.Vector3(0,.17,11),vel:new T.Vector3(1,1,1)};
 const ctx={world,scene,previewSearch:'?m09Observatory=1',missionIdx:8,m09ObservatoryAssets:prior,m09SourceReceipts:[],runToken:7,m09QuietCompletedToken:null,useM09Observatory,createM09ObservatoryWorld,cast:{},enemies:[],removeEnemy(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},hero,camYaw:0,camPitch:0,boom:{reset(){}},pickups:[pickup],console:{warn(){}}};
 const enter=Function('ctx',`with(ctx){${section};return enterM09ObservatoryTrial;}`)(ctx);const ph=MISSIONS[8].phases[2];
 try{enter(2,ph);assert.equal(ctx.world,world);assert.equal(disposed,0);ctx.m09SourceReceipts=M09_SOURCE_EVIDENCE;ctx.m09ObservatoryAssets={mode:'m09GroundProofV002'};enter(2,ph);assert.equal(ctx.world,world);assert.equal(disposed,0);ctx.m09ObservatoryAssets=prior;enter(2,ph);assert(ctx.world.isM09Observatory);assert.equal(disposed,1);assert.equal(scene.children.length,1);assert.deepEqual(hero.pos.toArray(),ctx.world.spawn);assert.equal(pickup.vel.length(),0);enter(2,ph);assert.equal(disposed,1);
 }finally{ctx.world?.dispose();native.dispose();}
 assert.equal(scene.children.length,0);
});
