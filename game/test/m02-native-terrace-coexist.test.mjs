import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import { MISSIONS } from '../src/story.js';
import { enabledRuntimeFlag, resolvePreviewSearch } from '../src/prototypeRegistry.js';
import { m02TerraceGate, mountM02Terrace, m02TerraceInput, claimM02QuietSurvey } from '../src/m02TerraceRuntime.js';

import {loadM02NativeAssets,createM02NativeTerraces} from '../src/m02ChapterWorld.js';import {PALETTES} from '../src/world.js';
const nativeAssets=await loadM02NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))}),nativeWorlds=[];
test.after(()=>{for(const w of nativeWorlds)w.dispose();nativeAssets.dispose();});
const src = await fs.readFile(new URL('../src/game.js', import.meta.url), 'utf8');
const phase = MISSIONS[1].phases[2];
const token = 77;
const slice = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

class NodeLoader extends GLTFLoader {
  constructor() {
    super();
    this.register(() => ({
      name: 'NODE_TEXTURE_DECODE_STUB',
      loadTexture() { return Promise.resolve(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); },
    }));
  }
}

function fixture(search = '?m02Terrace=1', options = {}) {
 const nativeWorld=createM02NativeTerraces(new T.Scene(),nativeAssets,PALETTES[0]);nativeWorlds.push(nativeWorld);
  const labels = ['fire', 'aim', 'heavy', 'lock', 'melee', 'jump', 'dash'].map(n => ({
    dataset: { btn: n },
    span: { textContent: n },
    aria: n,
    getAttribute() { return this.aria; },
    setAttribute(k, v) { if (k === 'aria-label') this.aria = v; },
    querySelector() { return this.span; },
  }));
  const run = {
    finished: false, phaseIdx: options.phaseIdx??2, creditsEarned: 0, groupIdx: 0, rescueIdx: 0,
    choice: null, disruption: null, startT: 0, score: 0, shots: 0, hits: 0,
    damageTaken: 0, deaths: 0, kills: 0, maxCombo: 0, slingshots: 0, choiceOutcome: null,
  };
  const save = { credits: 100, choices: {}, ranks: {}, unlocked: 2, started: true };
  const panelSet = new Set(), classes = new Set(), els = new Map(), counts = { mounted: 0, detached: 0, reachStarted: 0, waves:0, advances:0, radios: [] };
  const el = () => ({ style: {}, textContent: '', children: [], setAttribute() {}, append(...x) { this.children.push(...x); }, remove() { panelSet.delete(this); } });
  const ctx = {
    run, save, MISSIONS, missionIdx: 1, runToken: token,
    previewSearch: resolvePreviewSearch(search), enabledRuntimeFlag,
    m02TerraceGate, m02TerraceInput, claimM02QuietSurvey,
    m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false, m02TerraceUsedToken: null, groundHandoffGuard: false,
    heroModel: options.custom ? { skinUpdate() {} } : {}, humanVisualFamily: false,
    GLTFLoader: NodeLoader, AbortController,
    fetch: async name => {
      const b = await fs.readFile(new URL('../../web/' + name, import.meta.url));
      return { ok: true, arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
    },
    mountM02Terrace: async args => {
      counts.mounted++;
      const m = await (options.mount || mountM02Terrace)(args);
      if (m.detach) {
        const d = m.detach;
        m.detach = () => { counts.detached++; d(); };
      }
      return m;
    },
    state: 'playing', camera: { aspect: 1.33 },
    renderer: { setRenderTarget() {}, render() { if (options.renderThrow) throw Error('render fault'); } },
    document: {
      createElement: el,
      querySelectorAll: sel => sel.includes('data-btn="melee"') ? labels.filter(x => x.dataset.btn === 'melee') : labels,
      querySelector: sel => sel.includes('data-btn="melee"') ? labels.find(x => x.dataset.btn === 'melee') : null,
      body: { classList: { add: n => classes.add(n), remove: n => classes.delete(n) }, append: n => panelSet.add(n) },
    },
    clearDockInput() {}, clearRadio() {}, clearHitArcs() {}, showScreen() {}, show() {}, updateTouchVisibility() {},
    motionReduced: () => !!options.reduced,
    input: { moveX: 0, moveY: 0, lookDX: 0, lookDY: 0, pressed: new Set(), isTouch: false, requestLock() {}, exitLock() {}, poll() {} },
    openPause() { ctx.state = 'paused'; ctx.m02TerraceTrial?.runtime?.pause(); },
    world:nativeWorld,
    marker: { position:new T.Vector3(), visible: false },
    audio: { sfx() {}, setMood() {} },
    setObjective(title) { if(title.startsWith('OBJECTIVE')){counts.reachStarted++;assert.equal(ctx.marker.position.x,34);assert.equal(ctx.marker.position.z,20);assert(Math.abs(ctx.marker.position.y-3.41)<1e-6);assert(nativeWorld.supports(34,20,.45));} },
    radio: (s, l) => counts.radios.push([s, l]),
    toast() {},
    $: id => { if (!els.has(id)) els.set(id, el()); return els.get(id); },
    console: { warn() {}, log() {} },
    encounterMission:()=>null, moonEnabled:()=>false, finalEncounter:null,m04Trial:null,onfootTrial:null,moonTrial:null,bikeTrial:null,shelterTrial:null,workshopTrial:null,missionLab:null,
    banner(){},startStockWave(ph){assert.equal(ph,MISSIONS[1].phases[1]);counts.waves++;},startPhase(i){run.phaseIdx=i;counts.advances++;},
  };
  vm.createContext(ctx);
  vm.runInContext(slice('function clearM02TerraceTrial()', 'function clearOnfootTrial()'), ctx);
  vm.runInContext(slice('function startStockReach(ph)', 'function startStockWave(ph)'), ctx);
  vm.runInContext(slice('function completePhase()', 'function updatePhase(dt)'), ctx);
  return { ctx, run, save, labels, panelSet, classes, counts };
}

const wait = async pred => {
  for (let i = 0; i < 4000; i++) {
    if (pred()) return;
    await new Promise(r => setTimeout(r, 5));
  }
  throw Error('wait timeout');
};

test('opt-in gate leaves default, preset, m02Canyon, m02Glider, and custom avatar untouched', async () => {
  for (const q of ['', '?shatteredOrbitPreview=1', '?m02Canyon=1', '?m02Canyon=1&m02Glider=1']) {
    const h = fixture(q, { mount: async () => ({ active: false }) });
    assert.equal(h.ctx.enterM02TerraceTrial(phase), false, q);
    assert.equal(h.counts.mounted, 0, q);
    assert.equal(h.save.credits, 100);
  }
  const c = fixture('?m02Terrace=1', { custom: true });
  assert.equal(c.ctx.enterM02TerraceTrial(phase), false);
  assert.equal(c.counts.mounted, 0);
});

test('host pending skip, pause load-failure, stale token, and render throw all clean up and restore touch labels', async () => {
  // Pending skip
  let resolve;
  const h = fixture('?m02Terrace=1', { mount: () => new Promise(r => resolve = r) });
  assert.equal(h.ctx.enterM02TerraceTrial(phase), true);
  assert.equal(h.classes.has('inDockTrial'), true);
  assert.equal(h.labels.find(x => x.dataset.btn === 'lock').aria, 'GUIDE / VIEW');
  h.ctx.input.pressed.add('dash');
  h.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(h.ctx.m02TerraceTrial, null);
  assert.equal(h.counts.reachStarted, 1);
  assert.equal(h.panelSet.size, 0);
  assert.equal(h.classes.has('inDockTrial'), false);
  assert.equal(h.labels.find(x => x.dataset.btn === 'lock').aria, 'lock');
  assert.equal(h.labels.find(x => x.dataset.btn === 'melee').aria, 'melee');
  let disposed = 0;
  resolve({ active: true, detach() { disposed++; } });
  await wait(() => disposed === 1);

  // Pause during load failure holds until resumed
  const g = fixture('?m02Terrace=1', { mount: async () => ({ active: false }) });
  g.ctx.enterM02TerraceTrial(phase);
  g.ctx.state = 'paused';
  await wait(() => g.ctx.m02TerraceTrial?.failed);
  g.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(g.counts.reachStarted, 0);
  g.ctx.state = 'playing';
  g.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(g.counts.reachStarted, 1);

  // Stale runToken
  let resolveStale;
  const s = fixture('?m02Terrace=1', { mount: () => new Promise(r => resolveStale = r) });
  s.ctx.enterM02TerraceTrial(phase);
  s.ctx.runToken++;
  s.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(s.ctx.m02TerraceTrial, null);
  assert.equal(s.counts.reachStarted, 0);
  let staleDisposed = 0;
  resolveStale({ active: true, detach() { staleDisposed++; } });
  await wait(() => staleDisposed === 1);

  // Render throw
  const z = fixture('?m02Terrace=1', { renderThrow: true });
  z.ctx.enterM02TerraceTrial(phase);
  await wait(() => z.ctx.m02TerraceTrial?.runtime);
  z.ctx.tickM02TerraceTrial(1 / 60);
  assert.equal(z.ctx.m02TerraceTrial, null);
  assert.equal(z.counts.detached, 1);
  assert.equal(z.counts.reachStarted, 1);
  assert.equal(z.save.credits, 100);
});

test('host plays full real-GLB route, shows Bible dialogue locally without native radio spill, hands off cleanly with zero reward mutation', async () => {
  const h = fixture('?m02Terrace=1');
  assert.equal(h.ctx.enterM02TerraceTrial(phase), true);
  // Cannot re-enter on same runToken.
  assert.equal(h.ctx.enterM02TerraceTrial(phase), false);
  await wait(() => h.ctx.m02TerraceTrial?.runtime);
  const r = h.ctx.m02TerraceTrial.runtime;
  const c = h.ctx;
  c.tickM02TerraceTrial(1 / 60); // clear neutral
  c.input.pressed.clear(); c.input.pressed.add('confirm');
  c.tickM02TerraceTrial(1 / 60);
  assert.equal(r.stage, 'outbound');
  assert.match(c.m02TerraceTrial.dialogue.textContent,/TARO: It goes straight down\./);assert.equal(h.counts.radios.length,0);

  // Skip to handoff via dash (verifies authoritative zero-reward handoff).
  c.input.pressed.clear(); c.input.pressed.add('dash');
  c.tickM02TerraceTrial(1 / 60);
  assert.equal(c.m02TerraceTrial, null);
  assert.equal(h.counts.detached, 1);
  assert.equal(h.counts.reachStarted, 1);
  assert.equal(c.groundHandoffGuard, true);
  assert.equal(h.save.credits, 100);
  assert.equal(h.labels.find(x => x.dataset.btn === 'melee').span.textContent, 'melee');
});

test('actual host non-skip full guided route and post-resume neutral handoff to same native reach once', async()=>{
  const h=fixture('?m02Terrace=1&qaMissionSelect=1');
  assert.equal(h.ctx.enterM02TerraceTrial(phase),true);
  await wait(()=>h.ctx.m02TerraceTrial?.runtime);
  const c=h.ctx,r=c.m02TerraceTrial.runtime;
  const frame=(key)=>{c.input.pressed.clear();if(key)c.input.pressed.add(key);c.tickM02TerraceTrial(1/60);};
  const until=(predicate,n=4000)=>{for(let i=0;i<n&&!predicate();i++)frame();assert.ok(predicate(),'route stalled at '+r.stage);};
  frame();frame('confirm');assert.equal(r.stage,'outbound');
  frame('lock');until(()=>r.inProximity);
  frame('confirm');frame('lock');frame('confirm');until(()=>r.stage==='collect');
  frame('confirm');frame('lock');until(()=>r.stage==='readyRelease');
  frame('confirm');until(()=>r.stage==='overlook');
  c.state='paused';r.pause();frame('confirm');assert.equal(h.counts.reachStarted,0);
  c.state='playing';r.resume();frame('confirm');assert.equal(r.stage,'overlook');
  frame();frame('confirm');until(()=>!c.m02TerraceTrial,5);
  assert.equal(r.stage,'done');assert.equal(h.counts.reachStarted,1);
  assert.equal(h.counts.detached,1);assert.equal(h.save.credits,100);
  assert.equal(h.run.phaseIdx,2);assert.equal(h.run.creditsEarned,0);
  frame();assert.equal(h.counts.reachStarted,1);
  assert.match(src,/enabledRuntimeFlag\('m02Terrace',previewSearch\)\)window\.addEventListener\('pagehide',event=>\{if\(!event.persisted\)clearM02TerraceTrial\(\);\}\)/);
});

test('actual native canyon choice suppresses old nested glider only when explicit terrace owns the stage',()=>{
  const body=slice('function enterM02CanyonTrial(', 'function enterM09ObservatoryTrial(');
  for(const explicit of [false,true]){
    const calls=[],old={pal:{},dispose(){calls.push('retire')}},base={spawn:[1,2,3],carryoverPosition:()=>[1,2,3]},nested={...base,isM02Glider:true};
    const ctx={world:old,previewSearch:resolvePreviewSearch('?m02Canyon=1&m02Glider=1'+(explicit?'&m02Terrace=1':'')),missionIdx:1,m02CanyonAssets:{},m02GliderAssets:{},useM02Canyon:()=>true,useM02Glider:()=>true,enabledRuntimeFlag,createM02GliderWorld(){calls.push('nested');return nested},createM02World(){calls.push('base');return base},scene:{},enemies:[],effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},hero:{pos:new T.Vector3(),vel:new T.Vector3()},camYaw:0,camPitch:0,boom:{reset(){}},pickups:[]};
    Function('ctx',`with(ctx){${body};enterM02CanyonTrial(2,{type:'reach'});}`)(ctx);assert.equal(ctx.world,explicit?base:nested);assert.deepEqual(calls,[explicit?'base':'nested','retire']);
  }
});

test('shared stock reach retains M16 mapped gate objective after new M02 prelude owner',()=>{
  const actual=MISSIONS[15].phases[1],marker={position:new T.Vector3(),visible:false},calls=[];
  const ctx={MISSIONS,missionIdx:15,world:{isM16LastGate:true,m16OptionalActive:true,target:[0,1,-15],m16Objective:()=>({text:'Align three seals'})},marker,audio:{setMood(){}},setObjective(...a){calls.push(a)}};
  Function('ctx','ph',`with(ctx){${slice('function startStockReach(ph)','function startStockWave(ph)')};startStockReach(ph);}`)(ctx,actual);
  assert.deepEqual(marker.position.toArray(),[0,3.4,-15]);assert(marker.visible);assert.equal(calls[0][2],'Align three seals');ctx.world.m16OptionalActive=false;
  Function('ctx','ph',`with(ctx){${slice('function startStockReach(ph)','function startStockWave(ph)')};startStockReach(ph);}`)(ctx,actual);assert.equal(calls[1][2],'Step through the open Last Gate');
});

test('actual M02 C02 peaceful survey host owns wave, genuine physical report credits +30 once, same token C03 stays reachable',async()=>{
 const q='?m02Terrace=1&m02QuietSurvey=1&qaMissionSelect=1';
 const h=fixture(q,{phaseIdx:1});const c=h.ctx, survey=MISSIONS[1].phases[1];
 assert(c.enterM02TerraceTrial(survey));assert(!c.enterM02TerraceTrial(survey));
 await wait(()=>c.m02TerraceTrial?.runtime||c.m02TerraceTrial?.failed);
 assert(c.m02TerraceTrial.runtime,c.m02TerraceTrial.failed?'actual survey mount failed':'');
 const r=c.m02TerraceTrial.runtime;
 const frame=key=>{c.input.pressed.clear();if(key)c.input.pressed.add(key);c.tickM02TerraceTrial(1/60);};
 const until=pred=>{for(let n=0;n<3000&&!pred();n++)frame();assert(pred(),r.stage+' stalled '+r.p.toArray());};
 frame();c.completePhase();assert.equal(h.save.credits,100);assert.equal(h.run.phaseIdx,1);
 frame('confirm');assert.equal(r.surveyEvidence,0);
 frame('lock');until(()=>r.inProximity);frame('confirm');assert.equal(r.surveyEvidence,1);
 c.state='paused';r.pause();frame('confirm');assert.equal(r.surveyEvidence,1);c.state='playing';r.resume();frame('confirm');frame();r.retry();frame();
 frame('lock');until(()=>r.inProximity);frame('confirm');assert.equal(r.surveyEvidence,2);assert.equal(r.beaconLight.material.emissive.getHex(),0x2d7162);
 frame('lock');until(()=>r.inProximity);frame('confirm');assert.equal(r.surveyEvidence,3);assert.equal(h.save.credits,100);assert.match(c.m02TerraceTrial.dialogue.textContent,/Survey sent/);assert.equal(h.counts.radios.length,0);until(()=>c.m02TerraceTrial?.surveyReadT>0);assert(c.m02TerraceTrial.surveyReadT>0);const t=c.m02TerraceTrial.surveyReadT;c.state='paused';frame();assert.equal(c.m02TerraceTrial.surveyReadT,t);assert.equal(h.save.credits,100);c.state='playing';
 until(()=>!c.m02TerraceTrial);assert.equal(h.save.credits,130);assert.equal(h.run.creditsEarned,30);assert.equal(h.run.phaseIdx,2);assert.equal(h.counts.advances,1);assert.equal(h.counts.waves,0);assert.equal(h.counts.detached,1);
 frame();assert.equal(h.save.credits,130);assert(c.enterM02TerraceTrial(MISSIONS[1].phases[2]));
 await wait(()=>c.m02TerraceTrial?.runtime);assert.equal(c.m02TerraceTrial.runtime.stage,'arrive');frame('dash');assert.equal(h.counts.reachStarted,1);assert.equal(h.save.credits,130);
});
test('quiet survey fallback, pending skip and stock nonzero wave group remain safe',async()=>{
 const q='?m02Terrace=1&m02QuietSurvey=1';const survey=MISSIONS[1].phases[1];
 for(const mode of ['failure','skip','stale','custom']){
  const h=fixture(q,{phaseIdx:1,custom:mode==='custom',mount:async()=>({active:false})});const c=h.ctx;
  assert.equal(c.enterM02TerraceTrial(survey),mode!=='custom');
  if(mode==='custom')continue;
  if(mode==='skip')c.input.pressed.add('dash');
  if(mode==='stale')c.runToken++;
  if(mode==='failure')await wait(()=>c.m02TerraceTrial?.failed);
  c.tickM02TerraceTrial(1/60);assert.equal(c.m02TerraceTrial,null);assert.equal(h.counts.waves,mode==='stale'?0:1);assert.equal(h.save.credits,100);assert.equal(h.counts.advances,0);
 }
 assert.match(src,/if\(run.groupIdx\) startStockWave\(ph\);\s*else if\(typeof enterM04Calibration==='function'&&enterM04Calibration\(ph\)\)return;\s*else if\(typeof enterM08StationAccess==='function'&&enterM08StationAccess\(ph\)\)return;\s*else if\(missionIdx===11&&typeof m12SurveyGate==='function'&&typeof enterM12TerraceSurvey==='function'&&enterM12TerraceSurvey\(ph\)\)return;\s*else if\(missionIdx===13&&typeof enterM14WorkerRescue==='function'&&enabledRuntimeFlag\('m14WorkerRescue',previewSearch\)&&enterM14WorkerRescue\(ph\)\)return;\s*else if\(!enterM09QuietTrial\(ph\)\)\{if\(!enterM02TerraceTrial\(ph\)/);
});
test('actual v055 host loads real M02 native geometry and stock optout/failed asset fallback once; BFCache preserves session',async()=>{
 const {chapterWorldReview,chapterGeographyReport}=await import('../src/chapterWorld.js'),scene=new T.Scene(),q='?qaMissionSelect=1&shatteredOrbitPreview=1';
 const section=src.slice(src.indexOf('function loadMissionWorld('),src.indexOf('function resetHero('));
 const ctx={world:null,scene,m02NativeAssets:nativeAssets,chapterWorldReview,createM02NativeTerraces,chapterGeographyFailure:null,enemies:[],removeEnemy(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],lockedTarget:null,run:{},marker:{visible:true},MISSIONS,PALETTES,previewSearch:q,input:{isTouch:true},save:{settings:{ps2:false}},templates:{},threatForMission:i=>i,threatNow:null,sun:new T.DirectionalLight(),sunDirV:new T.Vector3(),hemi:new T.HemisphereLight(),applyEnvironment(){},T,console:{warn(){}},buildWorld(){const group=new T.Group();group.name='stock';scene.add(group);return{group,setReflections(){},dispose(){group.removeFromParent();}};}};
 const loadWorld=Function('ctx',`with(ctx){${section};return loadMissionWorld;}`)(ctx);
 try{loadWorld(1);assert.equal(ctx.world.chapterId,'M02.sunstoneTerraceApproach');assert.equal(scene.children.length,1);assert.equal(chapterGeographyReport(q,1,ctx.world,{asset:nativeAssets}).status,'active');
 ctx.previewSearch=q+'&chapterWorlds=0';loadWorld(1);assert.equal(ctx.world.group.name,'stock');ctx.previewSearch=q;ctx.m02NativeAssets=null;loadWorld(1);assert.equal(ctx.world.group.name,'stock');assert.equal(chapterGeographyReport(q,1,ctx.world,{reason:'asset timeout'}).status,'fallback');assert.equal(scene.children.length,1);ctx.m02NativeAssets=nativeAssets;loadWorld(1);assert.equal(ctx.world.chapterId,'M02.sunstoneTerraceApproach');assert.equal(scene.children.length,1);}
 finally{ctx.world?.dispose();}
 const calls=[],mock={m02NativeAssets:{dispose(){calls.push('bundle')}},world:{chapterId:'M02.sunstoneTerraceApproach',dispose(){calls.push('world')}},window:{addEventListener(n,cb){mock.cb=cb}}},line=src.split('\n').find(x=>x.includes("if(m02NativeAssets)window.addEventListener('pagehide'"));Function('ctx',`with(ctx){${line}}`)(mock);mock.cb({persisted:true});assert.deepEqual(calls,[]);mock.cb({persisted:false});assert.deepEqual(calls,['world','bundle']);
});
