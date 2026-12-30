import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import * as T from 'three';
import {MISSIONS} from '../src/story.js';import {qaCheckpoints} from '../src/qaConsole.js';
import {restoredM03Choice} from '../src/m03ChapterWorld.js';import {restoredM04Choice} from '../src/m04ChapterWorld.js';
import {restoredM14Choice} from '../src/m14ChapterWorld.js';
const src=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');
const body=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
test('actual QA pause menu and native lock release survive a diagnostic observer exception',()=>{
 const el={textContent:''},calls=[];const c={state:'playing',moonTrial:null,dockTrial:null,anomalyTrial:null,finalEncounter:null,bikeTrial:null,carTrial:null,variantTrial:null,masswrightTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,onfootTrial:null,m04Trial:null,m09QuietTrial:null,world:{},missionLab:null,missionIdx:0,runToken:1,MISSIONS,input:{clearHeld(){calls.push('held');},exitLock(){calls.push('unlock');}},audio:{setRadioDuck(){}},$:()=>el,qaConsole:{refresh(){throw Error('broken optional observer');}},showScreen(){calls.push('menu')},updateTouchVisibility(){calls.push('touch')},console:{warn(){}}};
 vm.runInNewContext(body('function openPause()','function closePause()'),c);c.openPause();assert.equal(c.state,'paused');assert.deepEqual(calls,['held','unlock','menu','touch']);
});
test('actual relay failure countdown resumes once and cannot complete on empty enemy list, 30/60/120 Hz',()=>{
 const [mi,pi]=MISSIONS.flatMap((m,mi)=>m.phases.map((p,pi)=>[mi,pi,p])).find(([, ,p])=>p.type==='defend'&&!p.surge);
 for(const hz of [30,60,120]){let retry=0,complete=0,banners=0;const el={textContent:'',style:{}},run={phaseIdx:pi,relayHp:0,relayMax:100,groupIdx:MISSIONS[mi].phases[pi].groups.length-1,lastFewCount:0,choice:null,disruption:null,relayRetry:0};
 const ctx={MISSIONS,missionIdx:mi,run,elapsed:0,enemies:[],$:()=>el,setText(){},clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),enemiesLeftText:()=>'',audio:{sfx(){}},banner(){banners++},restartPhase(silent){assert.equal(silent,true);retry++;run.relayRetry=0;run.relayHp=100;ctx.enemies=[{dead:false}];},completePhase(){complete++;},state:'playing'};
 vm.runInNewContext(body('function updatePhase(dt)','function restartPhase('),ctx);
 ctx.updatePhase(1/hz);assert.equal(run.relayRetry,.9);assert.equal(run.relayHp,0);assert.equal(complete,0);assert.equal(banners,1);
 // Pause is represented by no source simulation frames (checked native frame gate below).
 for(let i=0;i<Math.floor(.5*hz);i++)ctx.updatePhase(1/hz);
 assert.equal(retry,0);assert.equal(complete,0);assert.equal(banners,1);
 for(let i=0;i<Math.ceil(.45*hz);i++)ctx.updatePhase(1/hz);
 assert.equal(retry,1);assert.equal(complete,0);assert.equal(banners,1);
 }
 assert.match(src,/if \(state === 'playing'\) \{[\s\S]*?safeStep\('phase', \(\) => updatePhase\(gdt\)\)/);
});
test('actual native startPhase enters every real QA group, clamps invalid and normal ignores fixture, never enters optional wave prelude for group>0',()=>{
 let spawned=[],optional=0;const el={style:{},classList:{add(){},remove(){}},replaceChildren(){},textContent:''};const v=new T.Vector3(),ctx={restoredM03Choice,restoredM04Choice,restoredM14Choice,qaMissionSelect:true,run:{phaseStartPos:v.clone()},world:{beacons:[],relay:null,groundHeight:()=>0,createRelay(){}},combatFeelEnabled:false,MISSIONS,missionIdx:0,runToken:1,missionLab:null,hero:{pos:v.clone()},marker:{position:v.clone()},show(){},$:()=>el,hideChoiceUI(){},choiceMarkers:[],save:{choices:{}},radio(){},enterM02CanyonTrial(){},enterM09ObservatoryTrial(){},enterM13ChartTrial(){},enterM16LastGateTrial(){},enterM02TerraceTrial(){optional++;return false;},enterM09QuietTrial(){optional++;return false;},enterM04Trial(){optional++;return false;},enterOnfootTrial(){optional++;return false;},spawnGroup:i=>spawned.push(i),audio:{setMood(){}},setObjective(){},enemiesLeftText:()=>''};
 vm.runInNewContext(body('function startPhase(','function startStockRescue('),ctx);
 for(const {mi,pi,group} of qaCheckpoints(MISSIONS).values()){ctx.missionIdx=mi;spawned=[];optional=0;ctx.startPhase(pi,group);assert.deepEqual(spawned,[group]);assert.equal(ctx.run.groupIdx,group);assert.equal(ctx.run.qaGroup,group);assert.equal(optional,0);if(MISSIONS[mi].phases[pi].type==='defend')assert.equal(ctx.run.relayHp,MISSIONS[mi].phases[pi].hp);}
 ctx.missionIdx=0;spawned=[];ctx.startPhase(0,999);assert.deepEqual(spawned,[0]);assert.equal(ctx.run.qaGroup,0);
 ctx.qaMissionSelect=false;spawned=[];ctx.startPhase(0,1);assert.deepEqual(spawned,[0]);assert.equal(ctx.run.qaGroup,0);
});
test('actual QA console entry/branch/group, stale diagnostic isolation and exported URL cleanup',async()=>{
 const {attachQa}=await import('../src/qaConsole.js');const backups={document:globalThis.document,window:globalThis.window,Option:globalThis.Option};const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;
 const events={},launches=[],released=[],node=()=>({children:[],style:{},hidden:false,append(...x){this.children.push(...x)},before(){},after(){},add(o){this.children.push(o)},querySelector(s){return this.nodes[s]??=node()},nodes:{},click(){this.clicked=true;}});
 const root=node(),pause=node(),created=[];globalThis.document={createElement(){const n=node();created.push(n);return n;},getElementById:id=>id==='missionGrid'?root:pause};globalThis.window={addEventListener:(n,h)=>events[n]=h};globalThis.Option=function(t,v){this.text=t;this.value=v;};
 URL.createObjectURL=()=> 'blob:qa-1';URL.revokeObjectURL=url=>released.push(url);
 let data={mi:0,pi:0,state:'paused',training:false,mode:'wave',progress:{hint:'test'}};
 try{const a=attachQa(MISSIONS,'?qaMissionSelect=1',(mi,pi,skip,fixture)=>launches.push({mi,pi,skip,fixture}),()=>{if(data instanceof Error)throw data;return data;});
 assert.equal(window.qaSnapshot(),null);const tools=created[0],pane=created[1];tools.querySelector('#qaPreset').value='B';tools.querySelector('#qaCheckpoint').value='0.0.1';tools.querySelector('#qaGo').onclick();assert.deepEqual(launches.at(-1),{mi:0,pi:0,skip:true,fixture:{mi:0,pi:0,group:1,branch:'B'}});
 assert.equal(window.qaSnapshot().entry.group,1);a.refresh();assert.equal(pane.hidden,false);
 data.chapterGeography={status:'fallback',reason:'optional asset deadline'};a.refresh();assert.match(pane.querySelector('div').textContent,/STOCK FALLBACK.*optional asset deadline/);
 data.chapterGeography={status:'active',active:'M03.canyonDepot',displayed:false};a.refresh();assert.match(pane.querySelector('div').textContent,/M03.canyonDepot.*phase adapter\/flight displayed/);
 data=new Error('read failure');assert.equal(window.qaSnapshot(),null);a.refresh();assert.equal(pane.hidden,true);
 data={mi:0,pi:0,state:'paused',training:false,mode:'wave',progress:{hint:'test'}};pane.querySelector('#qaExport').onclick();assert.equal(released.length,0);
 events.pagehide({persisted:true});assert.equal(window.qaSnapshot().entry.group,1);assert.equal(released.length,0);
 a.clear();assert.deepEqual(released,['blob:qa-1']);assert.equal(a.matches(0),false);assert.equal(window.qaSnapshot(),null);a.restart();assert.equal(launches.length,1);
 a.start(1,0,false);assert.equal(launches.length,2);assert.equal(window.qaSnapshot(),null,'stale data from previous mission must not be attributed to new entry');
 events.pagehide({persisted:false});assert.equal(a.matches(1),false);
 }finally{for(const [k,v] of Object.entries(backups)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;}
});

test('actual diagnostics owner inventory preserves latest M02, M08, M10, M12, M15, M16, M17, M18 and mapped reach precedence',()=>{
 const base=Object.fromEntries(['m17CoreTrial','moonTrial','finalEncounter','bikeTrial','carTrial','variantTrial','masswrightTrial','workshopTrial','m15CabinTrial','shelterTrial','m02TerraceTrial','m07DistributionTrial','m03GroundTrial','onfootTrial','m04Trial','m09QuietTrial','dockTrial','anomalyTrial'].map(k=>[k,null]));
 const ctx={...base,world:{}};vm.runInNewContext(body('function qaCurrentOwner()','function bindUI()'),ctx);assert.equal(ctx.qaCurrentOwner(),null);
 for(const [fields,name] of [[{m15CabinTrial:{}},'m15CabinClosure'],[{world:{m14WorkerRescue:{}}},'m14WorkerRescue'],[{world:{m14RelayPulse:{}}},'m14RelayPulse'],[{m17CoreTrial:{}},'m17Core'],[{moonTrial:{mirror:true}},'m16MirrorPursuit'],[{m07DistributionTrial:{}},'m07Distribution'],[{m02TerraceTrial:{quietSurvey:true},world:{isM02Canyon:true}},'m02QuietSurvey'],[{m02TerraceTrial:{},world:{isM02Canyon:true}},'m02Terrace'],[{m09QuietTrial:{}},'m09QuietDiscovery'],[{onfootTrial:{pursuit:true}},'m05Pursuit'],[{moonTrial:{prism:true}},'m11PrismRelay'],[{masswrightTrial:{resolution:true}},'m11MasswrightResolve'],[{bikeTrial:{hoverbike:true}},'m08Hoverbike'],[{bikeTrial:{hoverbike:false}},'bikeTrial'],[{carTrial:{native:true}},'m13NativeCarRace'],[{carTrial:{native:false}},'carTrial'],[{m03GroundTrial:{}},'m03GroundOperations'],[{workshopTrial:{physical:true,roverFlight:true}},'m10EvacFlight'],[{workshopTrial:{physical:true,roverPhysical:true}},'m10RoverDrive'],[{workshopTrial:{physical:true,recovery:true}},'m15CommunityRecovery'],[{workshopTrial:{physical:true}},'m15Community'],[{world:{isM16LastGate:true}},'m16LastGate'],[{finalEncounter:{escapeMode:true}},'m17Escape'],[{finalEncounter:{physicalFinale:true,nonlethal:true}},'m18Nonlethal'],[{finalEncounter:{physicalFinale:true}},'m18FinaleWalk'],[{shelterTrial:{physicalM06:true,residentRescue:true}},'m06ResidentRescue'],[{shelterTrial:{physicalM06:true}},'m06ShelterWalk'],[{shelterTrial:{physicalM12:true,peaceful:true}},'m12PeacefulFarewell'],[{shelterTrial:{physicalM12:true}},'m12Physical'],[{world:{isM13Chart:true}},'m13Chart'],[{world:{isM09Observatory:true}},'m09Observatory'],[{world:{isM02Glider:true,isM02Canyon:true}},'m02Glider']]){Object.assign(ctx,base,{world:{}},fields);assert.equal(ctx.qaCurrentOwner(),name);}
});
test('native selector still works without optional diagnostics, separate QA Android source flavor does not alter debug/release ID or entry',async()=>{
 const g={innerHTML:''},calls=[],ctx={qaMissionSelect:true,qaConsole:null,MISSIONS,$:()=>g,renderQaMissionCards(grid,ms,fn){assert.equal(grid,g);assert.equal(ms,MISSIONS);fn(2,1,true);},audio:{init(){},sfx(){}},startMission(...a){calls.push(a)}};vm.runInNewContext(body('function renderMissionGrid()','function openBrief('),ctx);ctx.renderMissionGrid();assert.deepEqual(calls,[[2,true,1]]);
 const gradle=await fs.readFile(new URL('../../mobile/app/build.gradle.kts',import.meta.url),'utf8'),main=await fs.readFile(new URL('../../mobile/app/src/main/kotlin/io/orbital/frontier/MainActivity.kt',import.meta.url),'utf8'),manifest=await fs.readFile(new URL('../../mobile/app/src/qa/AndroidManifest.xml',import.meta.url),'utf8');
 assert.match(gradle,/applicationId = "io\.orbital\.frontier"/);assert.match(gradle,/defaultConfig \{[\s\S]*?buildConfigField\("boolean", "QA_SESSION", "false"\)/);assert.match(gradle,/create\("qa"\) \{[\s\S]*?initWith\(getByName\("debug"\)\)[\s\S]*?applicationIdSuffix = "\.qa"[\s\S]*?buildConfigField\("boolean", "QA_SESSION", "true"\)/);assert.equal((gradle.match(/applicationIdSuffix/g)||[]).length,1);assert(!/getByName\("debug"\)\s*\{/.test(gradle));assert.match(manifest,/android:label="Orbital Frontier 3D QA"/);assert.match(main,/private val entry = "https:\/\/\$host\/index\.html" \+ when \{\s*BuildConfig\.QA_SESSION -> "\?[^"]+/);assert.match(main,/BuildConfig\.DEBUG -> "\?campaignProfile=production"\s*else -> ""/);assert.match(main,/view.url != entry/);assert.match(main,/game.loadUrl\(entry\)/);
});
