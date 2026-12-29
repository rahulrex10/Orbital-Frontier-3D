import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ChoirEcho,recordChoirPhase,retryChoirReceipt,mayEnterChoir} from '../src/m16ChoirRuntime.js';
import {MISSIONS,DISTRICTS} from '../src/story.js';
import {qaPhasePlan,freshQaCampaign} from '../src/qaMissionSelect.js';
import * as T from 'three';
import {ENEMIES} from '../src/tuning.js';
import {enabledRuntimeFlag} from '../src/prototypeRegistry.js';
const [cross,gate,boss]=MISSIONS[15].phases;
const pos=(x,z=0)=>({x,z});
const tick=(e,p,n)=>{let events=[];for(let i=0;i<n;i++){const v=e.step(.1,p,5,true);if(v)events.push(v);}return events};
function free(e,sign=1){
 assert.equal(e.step(.1,pos(2*sign),5,true),'echo');assert.equal(e.step(.1,pos(0),5,true),'release');
 assert.equal(e.step(.1,pos(0,2*sign),5,true),'echo');assert.deepEqual(tick(e,pos(0,2*sign),16),['release']);
 assert.equal(e.step(.1,pos(2*sign,2*sign),5,true),'echo');
 assert.equal(e.step(.1,pos(2*sign,4*sign),5,true),'open');
}
test('M16 requires exact source crossing+Last Gate order, same token and QA provenance',()=>{
 const a=recordChoirPhase(null,15,0,cross,5,false),b=recordChoirPhase(a,15,1,gate,5,false);
 assert(mayEnterChoir(b,15,2,boss,5,false,false));
 assert(!mayEnterChoir(a,15,2,boss,5,false,false));assert(!mayEnterChoir(b,15,2,boss,6,false,false));
 assert(!mayEnterChoir(b,15,2,boss,5,true,false));assert(!mayEnterChoir(b,15,2,boss,5,false,true));
 assert(!mayEnterChoir(recordChoirPhase(null,15,1,gate,5,false),15,2,boss,5,false,false));
 assert(mayEnterChoir(retryChoirReceipt(b,15,2,5,6),15,2,boss,6,false,false));
 const qa=recordChoirPhase(recordChoirPhase(null,15,0,cross,5,true),15,1,gate,5,true);
 assert(mayEnterChoir(qa,15,2,boss,5,true,false));assert(!mayEnterChoir(qa,15,2,boss,5,false,false));
});
test('receipt identity is issued only from native ordered source and cannot be forged, replayed or structurally cloned',()=>{
 const fake1=Object.freeze({token:50,stage:1,qa:true}),fake2=Object.freeze({token:50,stage:2,qa:true});
 const hostile=new Proxy({}, {get(){throw Error('untrusted getter accessed');}});
 for(const bad of [fake2,{...fake2},hostile,null,undefined,42]){
   assert.equal(mayEnterChoir(bad,15,2,boss,50,true,false),false);
   assert.equal(retryChoirReceipt(bad,15,2,50,51),null);
 }
 assert.equal(recordChoirPhase(fake1,15,1,gate,50,true),null);
 assert.equal(recordChoirPhase(hostile,15,1,gate,50,true),null);
 assert.equal(recordChoirPhase(null,15,0,{...cross},50,true),null);
 assert.equal(recordChoirPhase(null,15,0,cross,50,'true'),null);
 assert.equal(recordChoirPhase(null,15,0,cross,-1,true),null);
 const c1=recordChoirPhase(null,15,0,cross,50,true);
 assert.equal(recordChoirPhase(c1,15,0,cross,50,true),c1);
 assert.equal(recordChoirPhase(c1,15,1,{...gate},50,true),c1);
 assert.equal(retryChoirReceipt(c1,15,1,50,52),null);
 assert.equal(retryChoirReceipt(c1,15,2,50,51),null);
 const c1r=retryChoirReceipt(c1,15,1,50,51);
 assert.equal(retryChoirReceipt(c1,15,1,50,51),null);
 const c2=recordChoirPhase(c1r,15,1,gate,51,true);
 assert.equal(recordChoirPhase(c1r,15,1,gate,51,true),null);
 assert.equal(recordChoirPhase(c2,15,0,cross,51,true),c2);
 assert.equal(recordChoirPhase(c2,15,0,cross,51,false),c2);
 assert.equal(recordChoirPhase(c2,15,0,cross,50,true),c2);
 assert(mayEnterChoir(c2,15,2,boss,51,true,false));
 assert(!mayEnterChoir({...c2},15,2,boss,51,true,false));
 assert(!mayEnterChoir(c2,15,2,{...boss},51,true,false));
 assert(!mayEnterChoir(c2,15,2,boss,51,false,false));
 assert(!mayEnterChoir(c2,15,2,boss,51,'true',false));
 const c2r=retryChoirReceipt(c2,15,2,51,52);
 assert(!mayEnterChoir(c2,15,2,boss,51,true,false));
 assert(mayEnterChoir(c2r,15,2,boss,52,true,false));
 assert.equal(retryChoirReceipt(c2,15,2,51,52),null);
 assert.equal(recordChoirPhase(c2r,15,2,boss,52,true),null);
 assert(!mayEnterChoir(c2r,15,2,boss,52,true,false));
});
test('three distinct real motion responses, mirrored starting directions accepted',()=>{for(const sign of [1,-1]){const e=new ChoirEcho(5,pos(0));free(e,sign);assert(e.open);assert.equal(e.voice,3);}});
test('repeat route, insufficient movement and wrong axis cannot release; misses never become victory',()=>{
 const e=new ChoirEcho(5,pos(0));assert.equal(e.step(.1,pos(1.9),5,true),null);assert.equal(e.step(.1,pos(2),5,true),'echo');
 assert.equal(e.step(.1,pos(4),5,true),null);assert.deepEqual(tick(e,pos(4),81),['miss']);assert.equal(e.voice,0);assert.equal(e.misses,1);assert(!e.open);
 assert.equal(e.step(.1,pos(6),5,true),'echo');assert.equal(e.step(.1,pos(4),5,true),'release');
});
test('paused/stale/nonfinite samples have no authority, retry starts clean',()=>{
 const e=new ChoirEcho(5,pos(0));e.step(.1,pos(2),5,true);const left=e.left;
 for(let i=0;i<100;i++){e.step(.1,pos(0),5,false);e.step(.1,pos(0),6,true);e.step(NaN,pos(0),5,true);}
 assert.equal(e.left,left);assert.equal(e.voice,0);assert.equal(new ChoirEcho(6,pos(0)).voice,0);
});
test('exposed core echo point distinguishes stationary player from moving player',()=>{
 const e=new ChoirEcho(5,pos(0));free(e);assert.deepEqual(tick(e,pos(2,4),31),['pulseWarning']);
 assert.deepEqual(tick(e,pos(2,4),26),['pulseHit']);assert.deepEqual(tick(e,pos(2,4),36),['pulseWarning']);
 assert.deepEqual(tick(e,pos(6,4),26),['pulseAvoided']);assert(e.open);
});
test('flag explicit only; source remains native boss, health and result still source authority',()=>{
 assert.equal(enabledRuntimeFlag('m16ChoirEcho','?shatteredOrbitPreview=1'),false);
 assert.equal(enabledRuntimeFlag('m16ChoirEcho','?m16ChoirEcho=1'),true);
 const s=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(s,/spawnEnemy\(ph.kind, gx === 0 \? 0 : gx, gz\)/);
 assert.match(s,/if\(e.choirEcho\?\.token===runToken&&!e.choirEcho.open\)\{if\(hitPos\)effects.sparks\(hitPos,null,4\);return;\}/);
 assert.match(s,/if \(b.dead && b.removeMe\) completePhase\(\)/);
 assert.match(s,/event==='miss'\|\|event==='pulseHit'\) damageHero/);
 assert.match(s,/e.choirEcho\?\.token===runToken\)\{\n    const echo=e.choirEcho, event=echo.step\(dt,hero.pos,runToken,state==='playing'&&!grace&&hero.deadT<0\)/);
 assert.match(s,/retryChoirReceipt\(choirReceipt,missionIdx,run.phaseIdx,runToken-1,runToken\)/);
});
const host=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const body=(name,next)=>host.slice(host.indexOf('function '+name+'('),host.indexOf(next,host.indexOf('function '+name+'(')));
const actual=(source,name,ctx)=>Function('ctx','with(ctx){'+source+';return '+name+';}')(ctx);
test('actual native startStockBoss creates only source boss and opt-in receipt-gated echo',()=>{
 const nodes=new Map(),n=id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);};
 const receipts=recordChoirPhase(recordChoirPhase(null,15,0,cross,5,true),15,1,gate,5,true);
 let spawned=0,obj='';
 const ctx={missionIdx:15,run:{phaseIdx:2,finished:false,bossBarks:new Set()},runToken:5,qaMissionSelect:true,choirReceipt:receipts,previewSearch:'?m16ChoirEcho=1',enabledRuntimeFlag,mayEnterChoir,ChoirEcho,hero:{pos:pos(0)},audio:{setMood(){},sfx(){}},setObjective(t,x,sub){obj=sub},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),spawnEnemy(kind){spawned++;assert.equal(kind,'boss');return {hp:100,maxHp:100}},$:n,show(){},banner(){},radio(){}};
 const start=actual(body('startStockBoss','function enemiesLeftText'),'startStockBoss',ctx);
 start(boss);assert.equal(spawned,1);assert(ctx.run.bossRef.choirEcho instanceof ChoirEcho);assert.equal(ctx.run.bossRef.hp,100);assert.match(obj,/Move 2m/);
 ctx.previewSearch='';start(boss);assert.equal(spawned,2);assert.equal(ctx.run.bossRef.choirEcho,undefined);
 ctx.previewSearch='?m16ChoirEcho=1';ctx.choirReceipt=null;start(boss);assert.equal(ctx.run.bossRef.choirEcho,undefined);
 ctx.choirReceipt=Object.freeze({token:5,stage:2,qa:true});start(boss);assert.equal(ctx.run.bossRef.choirEcho,undefined);
});
test('actual damageEnemy rejects sealed hits; open and ordinary bosses route through native damage',()=>{
 let sparks=0,core=0;
 const ctx={state:'playing',runToken:5,effects:{sparks(){sparks++;}},enemyCorePos(){core++;throw Error('native damage entered')},_v4:{}};
 const damage=actual(body('damageEnemy','function killEnemy'),'damageEnemy',ctx);
 const e={hp:100,choirEcho:new ChoirEcho(5,pos(0))};
 damage(e,99,pos(1),null);assert.equal(e.hp,100);assert.equal(sparks,1);assert.equal(core,0);
 free(e.choirEcho);assert.throws(()=>damage(e,99,pos(1),null),/native damage entered/);assert.equal(core,1);
 assert.throws(()=>damage({hp:100},99,pos(1),null),/native damage entered/);assert.equal(core,2);
});
test('actual updateEnemy tick consumes native hero positions, real damage callback and native dead cleanup',()=>{
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{textContent:''});return nodes.get(id);};
 let hits=0,frames=0;
 const echo=new ChoirEcho(5,pos(0)),e={choirEcho:echo,hurtT:0,flashT:0,mats:[],dead:false,vel:{set(){}},model:{group:{rotation:{},position:{}},animate(){frames++;}},pos:{x:10,y:0,z:5},animState:{}};
 const ctx={runToken:5,state:'playing',run:{spawnGraceT:0},hero:{pos:pos(0),deadT:-1},damageHero(n){hits+=n},motionReduced:()=>true,radio(){},$,setObjective(title,text,sub){$('objTitle').textContent=title;$('objSub').textContent=sub;}};
 const update=actual(body('updateEnemy','// ---------------- lock-on'),'updateEnemy',ctx);
 ctx.hero.pos=pos(2);update(e,.1);assert.equal(echo.state,'counter');assert.match($('objSub').textContent,/Retrace/);
 ctx.state='paused';ctx.hero.pos=pos(0);update(e,.1);assert.equal(echo.voice,0);
 ctx.state='playing';update(e,.1);assert.equal(echo.voice,1);
 ctx.hero.pos=pos(0,2);update(e,.1);for(let i=0;i<16;i++)update(e,.1);assert.equal(echo.voice,2);
 ctx.hero.pos=pos(2,2);update(e,.1);ctx.hero.pos=pos(2,4);update(e,.1);assert(echo.open);
 assert.match($('objTitle').textContent,/3\/3/);
 for(let i=0;i<60;i++)update(e,.1);
 assert.equal(hits,18);assert(frames>60);
 e.dead=true;e.deadT=1.14;update(e,.1);assert(e.removeMe);
});

test('actual source native sealed damage, kill, completion and receipt retirement settle exactly once',()=>{
 const m=MISSIONS[15],token=5,receipt=recordChoirPhase(recordChoirPhase(null,15,0,cross,token,true),15,1,gate,token,true),echo=new ChoirEcho(token,new T.Vector3());
 const e={choirEcho:echo,kind:'boss',pos:new T.Vector3(0,0,-26),hp:1250,maxHp:1250,vel:new T.Vector3(),height:5,centerY:2.75,dead:false,mats:[],model:{group:{position:{},rotation:{}},parts:{},animate(){}},animState:{}};
 const run={finished:false,phaseIdx:2,bossRef:e,bossBarks:new Set(),kills:0,creditsEarned:0,score:0,combo:0,maxCombo:0,comboT:0,startT:0,shots:0,hits:0,deaths:0,damageTaken:0,slingshots:0},save={credits:0,ranks:{},unlocked:16,choices:{}},writes=[],els=new Map(),$=id=>{if(!els.has(id))els.set(id,{style:{}});return els.get(id)};
 const c={m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,run,save,runToken:token,missionIdx:15,MISSIONS,ENEMIES,choirReceipt:receipt,qaMissionSelect:true,recordChoirPhase,previewSearch:'?m16ChoirEcho=1',enabledRuntimeFlag:k=>k==='m16ChoirEcho',state:'playing',hero:{pos:new T.Vector3(),stats:{maxEnergy:100},energy:0},enemyCenter:(e,o)=>o.copy(e.pos).add(new T.Vector3(0,e.centerY,0)),enemyCorePos:(e,o)=>o.copy(e.pos),_v4:new T.Vector3(),_v1:new T.Vector3(),_v3:new T.Vector3(),V:(x=0,y=0,z=0)=>new T.Vector3(x,y,z),triggerHitStop(){},effects:{sparks(){},shockwave(){},explosion(){},voxelBurst(){}},audio:{sfx(){}},hitmarker(){},shakeMag:0,pendingBooms:[],spawnPickup(){},lockedTarget:null,banner(){},dmgNumber(){},persist:()=>writes.push(save.credits),clearRadio(){},clearHitArcs(){},hideChoiceUI(){},show(){},$,elapsed:10,missionRank:()=> 'A',RANK_BONUS:{A:180},RANK_ORDER:{A:3},clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),missionLab:null,input:{exitLock(){}},formatTime:String,formatRankBonus:()=>'',updateTouchVisibility(){},playCutscene(){},setTimeout(){},finalEncounter:null,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,bikeTrial:null,moonTrial:null,moonEnabled:()=>false,encounterMission:()=>false,canStartFinalEncounter:()=>false,canStartPostFinale:()=>false,finalEncounterAssets:{},finalSourceReceipts:[],enemies:[e],radio(){},enemiesLeftText:()=>'',setText(){}};
 const api=Function('c','with(c){'+body('damageEnemy','// ---------------- pickups')+body('completePhase','function restartPhase(')+body('missionComplete','function failMissionToTitle(')+'return {damageEnemy,completePhase,updatePhase};}')(c);
 api.damageEnemy(e,1250,null,null);assert.equal(e.hp,1250);assert.equal(save.credits,0);assert.equal(e.dead,false);
 free(echo);api.damageEnemy(e,1250,null,null);assert(e.dead);assert.equal(save.credits,260);
 e.removeMe=true;api.updatePhase(1/60);api.completePhase();api.updatePhase(1/60);
 assert.equal(save.credits,260+30+m.reward+180);assert.equal(save.credits,1470);assert.deepEqual(writes,[260,1470]);assert.equal(save.ranks[15],'A');assert.equal(save.unlocked,17);assert.equal(c.state,'results');assert.equal(c.choirReceipt,null);assert(!mayEnterChoir(receipt,15,2,boss,token,true,false));
});

test('actual native startMission seeds only QA-issued C01/C02 receipts, campaign records original source completion in order',()=>{
 const defaults=()=>({unlocked:1,credits:0,choices:{},settings:{},ranks:{}}),starts=[],els=new Map(),spawn=new T.Vector3(0,0,11);
 const c={m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,qaMissionSelect:true,qaPhasePlan,freshQaCampaign,defaultSave:defaults,save:defaults(),qaEntryPhase:0,missionIdx:0,runToken:1,elapsed:0,run:{phaseStartPos:new T.Vector3()},SPAWN:spawn,hero:{pos:new T.Vector3()},world:{groundHeight:()=>0},MISSIONS,DISTRICTS,previewSearch:'?qaMissionSelect=1&m16ChoirEcho=1',choirReceipt:null,recordChoirPhase,joraOverlay:null,caelOverlay:null,liraOverlay:null,taroOverlay:null,finalEncounter:null,clearGuest(){},exitCourse(){},closeFinalEncounter(){},loadMissionWorld(){},resetHero(){},clearRadio(){},clearHitArcs(){},hideChoiceUI(){},$:id=>{if(!els.has(id))els.set(id,{});return els.get(id)},audio:{setMood(){},sfx(){}},showScreen(){},show(){},updateTouchVisibility(){},camera:{updateProjectionMatrix(){}},state:'title',banner(){},missionLab:null,startPhase:i=>{starts.push(i);c.run.phaseIdx=i;},input:{requestLock(){}},playCutscene:(intro,done)=>done(),encounterMission:()=>false,enabledRuntimeFlag,moonEnabled:()=>false,m04Trial:null,onfootTrial:null,shelterTrial:null,workshopTrial:null,m02TerraceTrial:null,bikeTrial:null,moonTrial:null};
 for(const k of ['dockSourceReceipts','m09SourceReceipts','finalSourceReceipts','m18SourceReceipts'])c[k]=[];
 for(const k of ['anomalySourceReceipt','m13SourceReceipt','m16SourceReceipt','bikeSourceRecord','masswrightSourceReceipt','masswrightUsedToken','shelterSourceReceipt','shelterUsedToken','workshopSourceReceipt','workshopUsedToken','m02TerraceUsedToken','onfootUsedToken','m04UsedToken','groundHandoffGuard'])c[k]=null;
 const api=Function('c','with(c){'+body('startMission','function missionComplete(')+body('completePhase','function updatePhase(')+'return {startMission,completePhase};}')(c);
 api.startMission(15,true,2);assert.equal(starts.at(-1),2);assert.equal(c.save.credits,0);assert(mayEnterChoir(c.choirReceipt,15,2,boss,c.runToken,true,false));assert(!mayEnterChoir(c.choirReceipt,15,2,boss,c.runToken,false,false));
 const qaReceipt=c.choirReceipt;api.startMission(15,true,1);assert.equal(starts.at(-1),1);assert.equal(c.choirReceipt.stage,1);assert(!mayEnterChoir(qaReceipt,15,2,boss,c.runToken,true,false));
 c.qaMissionSelect=false;c.previewSearch='?m16ChoirEcho=1';c.save=defaults();api.startMission(15,true,2);
 assert.equal(starts.at(-1),0);assert.equal(c.choirReceipt,null);assert.equal(c.save.credits,0);
 api.completePhase();assert.equal(starts.at(-1),1);assert.equal(c.choirReceipt.stage,1);assert.equal(c.choirReceipt.qa,false);
 api.completePhase();assert.equal(starts.at(-1),2);assert.equal(c.save.credits,60);assert(mayEnterChoir(c.choirReceipt,15,2,boss,c.runToken,false,false));assert(!mayEnterChoir(c.choirReceipt,15,2,boss,c.runToken,true,false));
});
