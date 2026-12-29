import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {boundedOptionalLoad} from '../src/optionalAssetLoad.js';
import {chapterWorldReview,loadChapterWorldAssets,createM12TerraceWorld,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {loadM03ChapterAssets,createM03RoadWorld} from '../src/m03ChapterWorld.js';
import {MISSIONS} from '../src/story.js';
import {PALETTES} from '../src/world.js';
const q='?qaMissionSelect=1&shatteredOrbitPreview=1';
const get=n=>fs.readFile(new URL('../../web/'+n,import.meta.url));
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
test('priority geography preloads independently; one timeout cannot suppress sibling, late result disposed exactly once',async()=>{
 const signals={},starts=[],timers=[],cleared=[];let late,disposed=0;
 const asset={dispose(){}},lateAsset={dispose(){disposed++;}};
 const bounded=(load,opts)=>boundedOptionalLoad(load,{...opts,schedule:(f,ms)=>{assert.equal(ms,25);timers.push(f);return timers.length},cancel:id=>cleared.push(id)});
 const pending=preloadChapterGeography(q,{2:s=>{starts.push(2);signals[2]=s;return new Promise(r=>late=r);},11:s=>{starts.push(11);signals[11]=s;return asset;}},{timeoutMs:25,bounded});
 await new Promise(r=>setImmediate(r));assert.deepEqual(starts,[2,11]);assert.equal(signals[11].aborted,false);
 timers[0]();const results=await pending;assert.equal(results[2].asset,null);assert.match(results[2].reason,/deadline/);assert.equal(results[11].asset,asset);assert.equal(signals[2].aborted,true);
 late(lateAsset);await new Promise(r=>setImmediate(r));assert.equal(disposed,1);assert.deepEqual(new Set(cleared),new Set([1,2]));
});
test('normal and opt-out never request geography; exact diagnostics distinguish disabled, active phase adapter, and fallback',async()=>{
 for(const query of ['', '?shatteredOrbitPreview=1','?qaMissionSelect=1&chapterWorlds=0&shatteredOrbitPreview=1']){
  const result=await preloadChapterGeography(query,{2:()=>{throw Error('unexpected');},11:()=>{throw Error('unexpected');}});
  assert.equal(result[2].reason,'not requested');assert.equal(result[11].asset,null);assert.equal(chapterGeographyReport(query,2,{},result[2]).status,'disabled');
 }
 assert.equal(chapterGeographyReport(q,0,{},null),null);
 assert.deepEqual(chapterGeographyReport(q,2,{chapterId:'M03.canyonDepot'},null,false),{status:'active',expected:'M03.canyonDepot',active:'M03.canyonDepot',displayed:false,reason:null});
 assert.equal(chapterGeographyReport(q,11,{}, {reason:'optional asset deadline'}).reason,'optional asset deadline');
 assert.equal(chapterGeographyReport(q,11,{}, {asset:{}},true,'native world construction failed').reason,'native world construction failed');
});
test('actual native boot prioritizes dedicated geography before shared optional model budget and keeps failure diagnoses visible',()=>{
 const boot=src.slice(src.indexOf('async function boot()'));
 assert(boot.indexOf('await preloadChapterGeography')<boot.indexOf('await boundedOptionalLoad'));
 assert.match(boot,/2:signal=>loadM03ChapterAssets/);assert.match(boot,/11:signal=>loadChapterWorldAssets/);
 assert.match(src,/chapterGeography:chapterGeographyReport\(previewSearch,missionIdx,world,chapterGeographyPreload\[missionIdx\],!course&&!owner,chapterGeographyFailure\)/);
});
test('exact native loadMissionWorld owns real M03 and M12 on default QA, switches cleanly, explicit fallback/opt-out with no scene duplication',async()=>{
 const results=await preloadChapterGeography(q,{2:signal=>loadM03ChapterAssets({signal,loader:new GLTFLoader(),fetchAsset:get}),11:signal=>loadChapterWorldAssets({signal,loader:new GLTFLoader(),fetchAsset:get})});
 const m03RoadAssets=results[2].asset,chapterWorldAssets=results[11].asset;assert(m03RoadAssets);assert(chapterWorldAssets);
 const scene=new T.Scene(),section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));
 const ctx={world:null,scene,chapterWorldAssets,m03RoadAssets,chapterWorldReview,createM12TerraceWorld,createM03RoadWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';scene.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const load=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 try{
 for(const [mi,id] of [[2,'M03.canyonDepot'],[11,'M12.rebuiltTerrace'],[2,'M03.canyonDepot'],[11,'M12.rebuiltTerrace']]){
  load(mi);assert.equal(scene.children.length,1);assert.equal(ctx.world.chapterId,id);assert.equal(chapterGeographyReport(q,mi,ctx.world,results[mi]).status,'active');
 }
 ctx.previewSearch=q+'&chapterWorlds=0';load(2);assert.equal(ctx.world.group.name,'stock');
 ctx.previewSearch='?shatteredOrbitPreview=1';load(11);assert.equal(ctx.world.group.name,'stock');
 ctx.previewSearch=q;ctx.m03RoadAssets=null;load(2);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,2,ctx.world,{reason:'optional asset deadline'}).status,'fallback');
 ctx.chapterWorldAssets={nodes:{}};load(11);assert.equal(ctx.world.group.name,'stock');assert.equal(scene.children.length,1);assert.equal(ctx.chapterGeographyFailure,'native world construction failed');
 }finally{ctx.world?.dispose();chapterWorldAssets.dispose();m03RoadAssets.dispose();}
});
test('malformed prepared asset contracts reject before publication; actual pinned source cannot silently substitute a missing node',()=>{
 const scene=new T.Scene();
 assert.throws(()=>createM03RoadWorld(scene,{nodes:{},batches:[]},{}),/incomplete prepared geography/);
 assert.throws(()=>createM12TerraceWorld(scene,{nodes:{}},{}),/incomplete prepared geography/);assert.equal(scene.children.length,0);
});
