import {loadM02NativeAssets,createM02NativeTerraces} from '../src/m02ChapterWorld.js';
import {loadM09NativeAssets,createM09NativeWorld} from '../src/m09ChapterWorld.js';
import {loadM11ChapterAssets,createM11FractureWorld} from '../src/m11ChapterWorld.js';
import {loadM16NativeAssets,createM16NativeLabyrinth} from '../src/m16ChapterWorld.js';
import {loadM06NativeAssets,createM06NativeGantry} from '../src/m06ChapterWorld.js';
import {loadM05ChapterAssets,createM05ChapterWorld} from '../src/m05ChapterWorld.js';
import test,{after} from 'node:test';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {boundedOptionalLoad} from '../src/optionalAssetLoad.js';
import {PROTOTYPES,PRODUCTION_FLAGS,resolvePreviewSearch} from '../src/prototypeRegistry.js';
import {chapterWorldReview,loadChapterWorldAssets,createM12TerraceWorld,preloadChapterGeography,chapterGeographyReport} from '../src/chapterWorld.js';
import {loadM03ChapterAssets,createM03RoadWorld} from '../src/m03ChapterWorld.js';
import {loadM04ChapterAssets,createM04GateWorld} from '../src/m04ChapterWorld.js';
import {loadM07ChapterAssets,createM07ChannelWorld} from '../src/m07ChapterWorld.js';
import {loadM17ChapterAssets,createM17ValeWorld} from '../src/m17ChapterWorld.js';
import {loadM13ChapterAssets,createM13SurveyStationWorld} from '../src/m13ChapterWorld.js';
import {loadM10ChapterAssets,createM10DepotWorld} from '../src/m10ChapterWorld.js';
import {loadM01ChapterAssets,createM01NocturneDistrict} from '../src/m01ChapterWorld.js';
import {loadM08ChapterAssets,createM08ObservatoryStation} from '../src/m08ChapterWorld.js';
import {loadM14ChapterAssets,createM14VaultWorld} from '../src/m14ChapterWorld.js';
import {loadM15NativeAssets,createM15NativeCommunity} from '../src/m15ChapterWorld.js';
import {loadM18ChapterAssets,createM18ChapterWorld} from '../src/m18ChapterWorld.js';
import {MISSIONS} from '../src/story.js';
import {PALETTES} from '../src/world.js';
const q='?qaMissionSelect=1&shatteredOrbitPreview=1';
// The packaging smoke uses the same real native host tests, but every
// pinned loader request is served from game/dist over actual HTTP. Source
// web fixtures are deliberately inaccessible to that mode.
const shipping=process.env.SHIPPING_GEOGRAPHY_DIST==='1';
const requests=[];let server,origin;
if(shipping){
 const dist=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
 server=createServer(async(req,res)=>{try{
  const n=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));const p=resolve(dist,n);
  if(!p.startsWith(dist+sep)){res.writeHead(403);res.end();return;}
  const b=await fs.readFile(p);res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':b.length});res.end(b);
 }catch{res.writeHead(404);res.end();}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 origin='http://127.0.0.1:'+server.address().port+'/';
 after(async()=>{console.log('SHIPPING HTTP requests',JSON.stringify(requests));await new Promise(r=>server.close(r));});
}
const get=shipping?async(n,signal)=>{const r=await fetch(new URL(n,origin),{signal});requests.push({asset:n,status:r.status});assert.equal(r.status,200,'shipping asset '+n);return r.arrayBuffer();}:n=>fs.readFile(new URL('../../web/'+n,import.meta.url));

const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
if(shipping)test('every explicit production profile declared asset is actually served from the shipping tree',async()=>{
 const assets=[...new Set(PRODUCTION_FLAGS.flatMap(flag=>PROTOTYPES[flag]?.assets||[]))].sort();
 assert(assets.length>30);const missing=[];
 for(const asset of assets){const r=await fetch(new URL(asset,origin),{method:'HEAD'});if(r.status!==200||!(Number(r.headers.get('content-length'))>0))missing.push({asset,status:r.status});}
 assert.deepEqual(missing,[]);console.log('SHIPPING production declared asset closure',assets.length);
});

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
 assert.equal(chapterGeographyReport(q,1,{},null).status,'fallback');
 assert.deepEqual(chapterGeographyReport(q,2,{chapterId:'M03.canyonDepot'},null,false),{status:'active',expected:'M03.canyonDepot',active:'M03.canyonDepot',displayed:false,reason:null});
 assert.equal(chapterGeographyReport(q,11,{}, {reason:'optional asset deadline'}).reason,'optional asset deadline');
 assert.equal(chapterGeographyReport(q,11,{}, {asset:{}},true,'native world construction failed').reason,'native world construction failed');
});
test('actual native boot prioritizes dedicated geography before shared optional model budget and keeps failure diagnoses visible',()=>{
 const boot=src.slice(src.indexOf('async function boot()'));
 assert(boot.indexOf('await preloadChapterGeography')<boot.indexOf('await boundedOptionalLoad'));
 assert.match(boot,/2:signal=>loadM03ChapterAssets/);assert.match(boot,/11:signal=>loadChapterWorldAssets/);
 assert.match(src,/chapterGeography:chapterGeographyReport\(previewSearch,missionIdx,world,chapterGeographyPreload\[missionIdx\],!course&&\(!owner\|\|\['m12TerraceSurvey','m14WorkerRescue','m14RelayPulse','m15CabinClosure'\]\.includes\(owner\)\),chapterGeographyFailure,true\)/);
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

test('combined QA geography loads eighteen exact real pinned GLB worlds concurrently and switches native host without duplication; no stock or opt-out loads',async()=>{
 const loaders={0:loadM01ChapterAssets,1:loadM02NativeAssets,8:loadM09NativeAssets,10:loadM11ChapterAssets,12:loadM13ChapterAssets,2:loadM03ChapterAssets,3:loadM04ChapterAssets,4:loadM05ChapterAssets,5:loadM06NativeAssets,6:loadM07ChapterAssets,7:loadM08ChapterAssets,9:loadM10ChapterAssets,11:loadChapterWorldAssets,13:loadM14ChapterAssets,14:loadM15NativeAssets,15:loadM16NativeAssets,16:loadM17ChapterAssets,17:loadM18ChapterAssets};const ids={0:'M01.nocturneArchiveEscape',1:'M02.sunstoneTerraceApproach',8:'M09.lunarCrater',10:'M11.anchoredFractureField',12:'M13.orbitalSurveyStation',2:'M03.canyonDepot',3:'M04.prismGateCauseway',4:'M05.meridianMarket',5:'M06.damagedGantry',6:'M07.copperChannels',7:'M08.nocturneObservatoryDock',9:'M10.meridianRescueDepot',11:'M12.rebuiltTerrace',13:'M14.choirVaultGallery',14:'M15.restoredCommunity',15:'M16.mirrorLabyrinth',16:'M17.valeEmergencySector',17:'M18.wayfinderTerrace'};
 let starts=[];const specs=Object.fromEntries(Object.entries(loaders).map(([i,f])=>[i,signal=>{starts.push(+i);return f({signal,loader:new GLTFLoader(),fetchAsset:get});}]));
 for(const query of ['', '?shatteredOrbitPreview=1',q+'&chapterWorlds=0']){const disabled=await preloadChapterGeography(query,specs);assert.equal(starts.length,0);for(const i of Object.keys(ids))assert.equal(disabled[i].reason,'not requested');}
 if(shipping){
  const normal=await preloadChapterGeography(resolvePreviewSearch('?campaignProfile=production'),specs);
  try{assert.deepEqual(starts,Array.from({length:18},(_,i)=>i));assert.deepEqual(Object.keys(ids).filter(i=>!normal[i].asset).map(i=>({chapter:ids[i],reason:normal[i].reason})),[],'actual normal production HTTP geography closure');}
  finally{for(const a of Object.values(normal))a.asset?.dispose();}starts=[];
 }
 const rs=await preloadChapterGeography(q,specs);assert.deepEqual(starts,Array.from({length:18},(_,i)=>i));const failures=Object.keys(ids).filter(i=>!rs[i].asset).map(i=>({chapter:ids[i],reason:rs[i].reason}));
 if(failures.length){for(const a of Object.values(rs))a.asset?.dispose();assert.deepEqual(failures,[],'actual packaged geography dependency closure');}
 const scene=new T.Scene(),section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));
 const ctx={world:null,scene,chapterWorldAssets:rs[11].asset,m03RoadAssets:rs[2].asset,m04GateAssets:rs[3].asset,m07ChannelAssets:rs[6].asset,m10DepotAssets:rs[9].asset,m01DistrictAssets:rs[0].asset,m08StationAssets:rs[7].asset,m14VaultAssets:rs[13].asset,m15NativeAssets:rs[14].asset,m18ChapterAssets:rs[17].asset,m05MarketAssets:rs[4].asset,m06NativeAssets:rs[5].asset,m16NativeAssets:rs[15].asset,m17ValeAssets:rs[16].asset,m02NativeAssets:rs[1].asset,m09CraterAssets:rs[8].asset,m11FractureAssets:rs[10].asset,m13SurveyAssets:rs[12].asset,createM02NativeTerraces,createM09NativeWorld,createM11FractureWorld,createM13SurveyStationWorld,chapterWorldReview,createM12TerraceWorld,createM03RoadWorld,createM04GateWorld,createM07ChannelWorld,createM10DepotWorld,createM01NocturneDistrict,createM08ObservatoryStation,createM14VaultWorld,createM15NativeCommunity,createM18ChapterWorld,createM05ChapterWorld,createM06NativeGantry,createM16NativeLabyrinth,createM17ValeWorld,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';scene.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const load=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);try{for(const i of [...Array.from({length:18},(_,i)=>i),0,17,14,7]){load(i);assert.equal(scene.children.length,1);assert.equal(ctx.world.chapterId,ids[i]);assert.equal(chapterGeographyReport(q,i,ctx.world,rs[i],false).displayed,false);}
 ctx.previewSearch='?campaignProfile=production';for(const i of Object.keys(ids).map(Number)){load(i);assert.equal(scene.children.length,1);assert.equal(ctx.world.chapterId,ids[i]);}ctx.previewSearch='?campaignProfile=production&chapterWorlds=0';load(3);assert.equal(ctx.world.group.name,'stock');ctx.previewSearch=q+'&chapterWorlds=0';load(3);assert.equal(ctx.world.group.name,'stock');ctx.previewSearch=q;ctx.m07ChannelAssets=null;load(6);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,6,ctx.world,{reason:'optional asset deadline'}).status,'fallback');load(9);assert.equal(ctx.world.chapterId,ids[9]);}
 finally{ctx.world?.dispose();for(const a of Object.values(rs))a.asset?.dispose();}
});
