import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import './nodeImageShim.mjs';
import { MISSIONS } from '../src/story.js';
import { enabledRuntimeFlag, resolvePreviewSearch } from '../src/prototypeRegistry.js';
import { recordM09SourcePhase } from '../src/m09Runtime.js';
import { M09_SOURCE_EVIDENCE, createM09GroundFlow } from '../src/m09Observatory.js';
import { moonEnabled, moonGate } from '../src/moonSurveyRuntime.js';
import {
  m09QuietGate,
  m09QuietInput,
  m09QuietRetryToken,
  makeM09QuietView, mountM09QuietDiscovery, ringDirectionHint,
  M09QuietHandoff,
  M09_QUIET_EVIDENCE,
  M09_QUIET_ANCHORS,
} from '../src/m09QuietDiscovery.js';

const src = await fs.readFile(new URL('../src/game.js', import.meta.url), 'utf8');
const slice = (a, b) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `failed to slice ${a} -> ${b}`);
  return src.slice(i, j);
};

const m09p0 = MISSIONS[8].phases[0];
const m09p1 = MISSIONS[8].phases[1];
const token = 55;
const wait = async fn => {
  for (let i = 0; i < 60 && !fn(); i++) await new Promise(r => setTimeout(r, 5));
};

function hostFixture(search = '?m09QuietDiscovery=1', opts = {}) {
  const labels = ['fire', 'aim', 'heavy', 'lock', 'melee', 'jump', 'dash'].map(n => ({
    dataset: { btn: n },
    span: { textContent: n },
    aria: n,
    getAttribute() { return this.aria; },
    setAttribute(k, v) { if (k === 'aria-label') this.aria = v; },
    querySelector() { return this.span; },
  }));
  const bodyClasses = new Set();
  const panels = new Set();
  const counts = { waves: 0, moons: 0, courses: 0, mounted: 0, detached: 0, viewDisposed: 0, writes: 0, radios: 0, toasts: 0 };
  const save = { credits: 100, unlocked: 9, ranks: {}, choices: {}, settings: { ps2: false } };
  const run = {
    finished: false, phaseIdx: 0, creditsEarned: 0, groupIdx: 0, rescueIdx: 0,
    choice: null, disruption: null, startT: 0, score: 0, shots: 0, hits: 0,
    damageTaken: 0, deaths: 0, kills: 0, maxCombo: 0, slingshots: 0, choiceOutcome: null,
  };
  const els = new Map();
  const fakeEl = id => {
    if (!els.has(id)) els.set(id, { id, textContent: '', style: {}, classList: { add() {}, remove() {} }, replaceChildren() {}, append() {}, remove() { panels.delete(id); }, setAttribute() {} });
    return els.get(id);
  };
  const ctx = {
    T,
    AbortController,
    MISSIONS,
    previewSearch: resolvePreviewSearch(search),
    enabledRuntimeFlag,
    moonEnabled,
    moonGate,
    recordM09SourcePhase,
    m09QuietGate,
    m09QuietInput,
    m09QuietRetryToken,
    M09QuietHandoff,
    makeM09QuietView: () => ({ scene: {}, camera: { aspect: 1, updateProjectionMatrix() {} }, dispose() { counts.viewDisposed++; } }),
    mountM09QuietDiscovery: opts.mount || (async () => {
      counts.mounted++;
      const rt = opts.runtime || {
        paused: false,
        events: [{ key: 'quiet-arrival', dialogue: [['LIRA', "Nobody's reviewing our flight plan."]] }],
        setReducedMotion() {},
        pause() { this.paused = true; },
        resume() { this.paused = false; },
        drainEvents() { return this.events.splice(0); },
        snapshot() { return { stage: 'explore', prompt: '', objective: 'Survey crater', evidenceCount: 0, evidenceTotal: 3, ringsLocked: 0 }; },
        step(dt, c) {
          if (this.paused) return null;
          if (c.skip) return { completed: false, noncombat: true, reason: 'explicit-skip' };
          if (c.completeNow) return { completed: true, noncombat: true, reason: 'quiet-discovery-complete', evidenceCount: 3, ringsLocked: 3, astronomerMet: true, departureReached: true, returnChoice: 'turn_back' };
          return null;
        },
      };
      return { active: true, runtime: rt, detach() { counts.detached++; } };
    }),
    GLTFLoader: class { setMeshoptDecoder() {} },
    MeshoptDecoder: {},
    fetch: async () => ({ ok: true, async arrayBuffer() { return new ArrayBuffer(0); } }),
    heroModel: opts.customAvatar?{skinUpdate:()=>{}}:{},
    humanVisualFamily: false,
    motionReduced: () => false,
    m09QuietTrial: null,
    m09QuietUsedToken: null,
    m09QuietCompletedToken: null,
    m09SourceReceipts: [],
    qaMissionSelect: !!opts.qa,
    missionIdx: 8,
    runToken: token,
    run,
    save,
    enemies: [],
    removeEnemy() {},
    state: 'playing',
    camera: { aspect: 16 / 9 },
    renderer: {
      setRenderTarget() {},
      render() { if (opts.renderThrow) throw Error('webgl render fault'); },
    },
    input: { isTouch: false, pressed: new Set(), moveX: 0, moveY: 0, lookDX: 0, lookDY: 0, poll() {}, requestLock() {}, exitLock() {} },
    document: {
      body: { classList: { add: c => bodyClasses.add(c), remove: c => bodyClasses.delete(c) }, append(el) { panels.add(el); } },
      createElement: tag => ({ tag, id: '', style: {}, textContent: '', setAttribute() {}, append() {}, remove() { panels.delete(this); } }),
      querySelectorAll: () => labels,
    },
    $: fakeEl,
    show() {},
    showScreen() {},
    updateTouchVisibility() {},
    clearDockInput() {},
    clearRadio() {},
    clearHitArcs() {},
    openPause() { ctx.m09QuietTrial?.runtime?.pause(); ctx.state = 'paused'; },
    closePause() { ctx.m09QuietTrial?.runtime?.resume(); ctx.state='playing'; },
    radio() { counts.radios++; },
    toast() { counts.toasts++; },
    banner() {},
    audio: { sfx() {}, setMood() {} },
    persist() { if (!ctx.qaMissionSelect) counts.writes++; },
    missionLab: null,
    encounterMission: () => null,
    canStartFinalEncounter: () => false,
    finalEncounter: null,
    m04Trial: null,
    onfootTrial: null,
    moonTrial: null,
    shelterTrial: null,
    workshopTrial: null,
    m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,
    bikeTrial: null,
    groundHandoffGuard: false,
    startStockWave() { counts.waves++; },
    enterM04Trial: () => false,
    enterOnfootTrial: () => false,
    enterMoonTrial() { counts.moons++; return true; },
    launchCourse() { counts.courses++; },
    startPhase(i) {
      run.phaseIdx = i;
      const ph = MISSIONS[8].phases[i];
      if (ph.type === 'wave') {
        if (!ctx.enterM09QuietTrial(ph)) ctx.startStockWave(ph);
      } else if (ph.type === 'crossing') {
        if (moonEnabled(ctx.previewSearch) && moonGate(ctx.previewSearch, 8, i, ph, ctx.m09SourceReceipts, ctx.runToken, ctx.run.finished)) {
          ctx.enterMoonTrial({}, ph);
        } else {
          ctx.launchCourse(false, {});
        }
      }
    },
    missionComplete() { run.finished = true; save.credits += MISSIONS[8].reward; ctx.persist(); },
    console: { warn() {}, log() {} },
  };
  vm.createContext(ctx);
  vm.runInContext(
    slice('function clearM09QuietTrial()', 'function exitCourse()') + '\n' +
    slice('function completePhase()', 'function updatePhase('),
    ctx,
  );
  return { ctx, counts, save, run, labels, bodyClasses, panels };
}

test('default (no flag) leaves stock M09 C01 combat wave untouched', () => {
  const h = hostFixture('');
  h.ctx.startPhase(0);
  assert.equal(h.counts.waves, 1);
  assert.equal(h.ctx.m09QuietTrial, null);
  assert.equal(h.counts.mounted, 0);
});

test('?m09QuietDiscovery=1 suppresses C01 wave, blocks premature completePhase, isolates QA save, and hands off once to C02 Moon Slingshot', async () => {
  let rtRef;
  const rt = {
    paused: false,
    events: [{ key: 'quiet-arrival', dialogue: [['LIRA', "Nobody's reviewing our flight plan."]] }],
    setReducedMotion() {},
    pause() { this.paused = true; },
    resume() { this.paused = false; },
    drainEvents() { return this.events.splice(0); },
    snapshot() { return { stage: 'depart', prompt: '', objective: 'Depart', evidenceCount: 3, evidenceTotal: 3, ringsLocked: 3 }; },
    step(dt, c) {
      if (this.paused) return null;
      if (c.action) return { completed: true, noncombat: true, reason: 'quiet-discovery-complete', evidenceCount: 3, ringsLocked: 3, astronomerMet: true, departureReached: true, returnChoice: 'turn_back' };
      return null;
    },
  };
  rtRef = rt;
  const h = hostFixture('?m09QuietDiscovery=1&m09SurveyFlyby=1&qaMissionSelect=1', { qa: true, runtime: rtRef });
  h.ctx.startPhase(0);
  assert.equal(h.counts.waves, 0);
  assert.ok(h.ctx.m09QuietTrial);
  await wait(() => h.ctx.m09QuietTrial?.runtime);

  // Premature completePhase while Quiet Discovery active is blocked
  h.ctx.completePhase();
  assert.equal(h.save.credits, 100);
  assert.equal(h.ctx.m09SourceReceipts.length, 0);

  // Pause freezes runtime
  h.ctx.input.pressed.add('pause');
  h.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h.ctx.state, 'paused');
  assert.equal(rt.paused, true);
  h.ctx.input.pressed.clear();
  rt.resume();
  h.ctx.state = 'playing';

  // Genuine completion handoff -> single +30 credit, single phase-0 receipt, hands into Moon Survey C02!
  h.ctx.input.pressed.add('confirm');
  h.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h.ctx.m09QuietTrial, null);
  assert.equal(h.ctx.m09QuietCompletedToken, token);
  assert.equal(h.save.credits, 130);
  assert.deepEqual(h.ctx.m09SourceReceipts, [M09_SOURCE_EVIDENCE[0]]);
  assert.equal(h.run.phaseIdx, 1);
  assert.equal(h.counts.moons, 1);
  assert.equal(h.counts.detached, 1);
  assert.equal(h.counts.writes, 0); // QA save isolated!
  assert.equal(h.panels.size, 0);
  assert.equal(h.labels.find(l => l.dataset.btn === 'lock').aria, 'lock');

  // Verify C03 observatory receives priorQuietDiscovery dedup without duplicate star-map prompt/toast
  const c03 = createM09GroundFlow({
    addendum: {
      arrival_spawn_gltf: M09_QUIET_ANCHORS.spawn,
      route_points_gltf: [[0, 2.2, 20.1], [0, 2.2, 17.8], [0, 2.215, 16.7], [0, 2.2, 14], [0, 2.2, 10], [0, 2.2, 6], [0, 3.88, -0.06], [0, 3.88, -2.2], [0, 3.88, -4.45], [0, 3.88, -6.6]],
      map_interaction_stand_gltf: M09_QUIET_ANCHORS.starMapStand,
      astronomer_stand_gltf: M09_QUIET_ANCHORS.astronomerStand,
      legacy_reach_mapped_safe_target_gltf: M09_QUIET_ANCHORS.departure,
    },
    sourceEvidence: M09_SOURCE_EVIDENCE,
    runId: 'dedup-check',
    priorQuietDiscovery: true,
  });
  c03.drainEvents();
  for (const p of [[0, 2.2, 14], [0, 2.2, 10], [0, 2.2, 6], [0, 3.88, -0.06], [0, 3.88, -2.2], [0, 3.88, -4.45], [0, 3.88, -6.6]]) {
    c03.tick(0.016, { pos: new T.Vector3(...p), grounded: true });
  }
  assert.equal(c03.prompt({ pos: new T.Vector3(...M09_QUIET_ANCHORS.starMapStand), grounded: true }), '');
  assert.equal(c03.objective().mapRead, true);
  assert.equal(c03.prompt({pos:new T.Vector3(...M09_QUIET_ANCHORS.astronomerStand),grounded:true}),'');
  assert.equal(c03.interact({pos:new T.Vector3(...M09_QUIET_ANCHORS.astronomerStand),grounded:true}),false);
});

test('explicit skip, stale async resolve, asset failure, and render exception restore stock C01 wave with zero fake receipts/credits', async () => {
  // 1. Skip during loading + late resolve cleans up late mount
  let lateResolve;
  const h1 = hostFixture('?m09QuietDiscovery=1', { mount: () => new Promise(r => { lateResolve = r; }) });
  h1.ctx.startPhase(0);
  h1.ctx.input.pressed.add('dash');
  h1.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h1.counts.waves, 1);
  assert.equal(h1.ctx.m09SourceReceipts.length, 0);
  assert.equal(h1.save.credits, 100);
  let lateDetached = 0;
  lateResolve({ active: true, runtime: {}, detach() { lateDetached++; } });
  await wait(() => lateDetached === 1);
  assert.equal(h1.ctx.m09QuietTrial, null);

  // 2. Asset failure falls back to stock wave cleanly
  const h2 = hostFixture('?m09QuietDiscovery=1', { mount: async () => ({ active: false, reason: 'http-404' }) });
  h2.ctx.startPhase(0);
  await wait(() => h2.ctx.m09QuietTrial?.failed);
  h2.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h2.counts.waves, 1);
  assert.equal(h2.ctx.m09SourceReceipts.length, 0);
  assert.equal(h2.save.credits, 100);

  // 3. Render exception detaches and falls back safely
  const h3 = hostFixture('?m09QuietDiscovery=1', { renderThrow: true });
  h3.ctx.startPhase(0);
  await wait(() => h3.ctx.m09QuietTrial?.runtime);
  h3.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h3.counts.waves, 1);
  assert.equal(h3.counts.detached, 1);
  assert.equal(h3.save.credits, 100);

  // 4. Stale runToken clears without leaking
  const h4 = hostFixture('?m09QuietDiscovery=1');
  h4.ctx.startPhase(0);
  await wait(() => h4.ctx.m09QuietTrial?.runtime);
  h4.ctx.runToken++;
  h4.ctx.tickM09QuietTrial(1 / 60);
  assert.equal(h4.ctx.m09QuietTrial, null);
  assert.equal(h4.counts.detached, 1);
  assert.equal(h4.counts.waves, 0);
});


test('native quiet dialogue is visible, custom avatar stays stock, and paused render fault never starts a wave',async()=>{
  let h=hostFixture('?m09QuietDiscovery=1',{customAvatar:true});
  h.ctx.startPhase(0);assert.equal(h.counts.waves,1);assert.equal(h.counts.mounted,0);
  const rt={paused:false,events:[{dialogue:[['LIRA','We can leave.'],['VERRIN','Turn back.']]}],pause(){this.paused=true},resume(){this.paused=false},setReducedMotion(){},step(){return null},drainEvents(){return this.events.splice(0)},snapshot(){return {evidenceCount:0,evidenceTotal:3,ringsLocked:0}}};
  h=hostFixture('?m09QuietDiscovery=1',{runtime:rt,renderThrow:false});
  h.ctx.startPhase(0);await wait(()=>h.ctx.m09QuietTrial?.runtime);
  h.ctx.tickM09QuietTrial(1/60);assert.match(h.ctx.m09QuietTrial.dialogue.textContent,/LIRA: We can leave.*VERRIN: Turn back/);
  assert.equal(h.counts.radios,0);
  h.ctx.renderer.render=()=>{throw Error('paused render fault')};
  h.ctx.state='paused';h.ctx.tickM09QuietTrial(1/60);assert.equal(h.counts.waves,0);assert.ok(h.ctx.m09QuietTrial);
  h.ctx.state='playing';h.ctx.tickM09QuietTrial(1/60);assert.equal(h.counts.waves,1);
});

test('actual native restartPhase rotates only genuine C01 receipt across C02 retries',()=>{
  const h=hostFixture('?m09QuietDiscovery=1&m09SurveyFlyby=1');
  const ctx=h.ctx; Object.assign(ctx,{
    resetCombat(){},hideChoiceUI(){},clearPickups(){},effects:{clearBolts(){},clearTrail(){}},pendingBooms:[],
    lockedTarget:null,hero:{stats:{maxHp:100,maxEnergy:100},vel:new T.Vector3(),pos:new T.Vector3()},
    world:{relay:null,groundHeight(){return 1}},camYaw:0,camPitch:0,
    m09QuietRetryToken, missionLab:null,
  });
  h.run.phaseIdx=1;h.run.phaseStartPos=new T.Vector3();ctx.m09QuietCompletedToken=token;
  ctx.m09SourceReceipts=[M09_SOURCE_EVIDENCE[0]];
  vm.runInContext(slice('function restartPhase(', '// ---------------- mission flow'),ctx);
  ctx.restartPhase(true);assert.equal(ctx.runToken,token+1);assert.equal(ctx.m09QuietCompletedToken,token+1);
  ctx.restartPhase(true);assert.equal(ctx.runToken,token+2);assert.equal(ctx.m09QuietCompletedToken,token+2);
  assert.equal(h.save.credits,100);assert.deepEqual(ctx.m09SourceReceipts,[M09_SOURCE_EVIDENCE[0]]);
  ctx.m09SourceReceipts=[];ctx.restartPhase(true);assert.equal(ctx.runToken,token+3);assert.equal(ctx.m09QuietCompletedToken,token+2);
  assert.equal(m09QuietRetryToken(7,1,4,4,[M09_SOURCE_EVIDENCE[0]]),4);
  assert.equal(m09QuietRetryToken(8,1,4,3,[M09_SOURCE_EVIDENCE[0]]),3);
  assert.equal(m09QuietRetryToken(8,1,4,4,['wrong']),4);
});

test('native pause Restart selects quiet route recovery (not whole mission restart), including pending mount',async()=>{
  const h=hostFixture('?m09QuietDiscovery=1');let recoveries=0,restarts=0,whole=0;
  h.ctx.m09QuietTrial={runtime:{recover(){recoveries++},resume(){}},failed:false};
  Object.assign(h.ctx,{audio:{sfx(){}},finalEncounter:null,moonTrial:null,m04Trial:null,onfootTrial:null,m02TerraceTrial:null,m07DistributionTrial:null,m07ResolvedToken:null,m07DistributionEnabled:()=>false,workshopTrial:null,shelterTrial:null,bikeTrial:null,carTrial:null,variantTrial:null,masswrightTrial:null,dockTrial:null,anomalyTrial:null,course:null,startMission(){whole++},restartPhase(){restarts++},closePause(){h.ctx.state='playing'}});
  const line=src.split('\n').find(l=>l.includes("click('btnRestart',"));
  vm.runInContext("let quietRestart;const click=(id,fn)=>{quietRestart=fn;};"+line, h.ctx);
  vm.runInContext('quietRestart()',h.ctx);assert.equal(recoveries,1);assert.equal(whole,0);
  h.ctx.m09QuietTrial={abort:new AbortController(),labels:[],view:{dispose(){}},panel:{remove(){}},runtime:null,failed:false};
  vm.runInContext('quietRestart()',h.ctx);assert.equal(restarts,1);assert.equal(whole,0);assert.equal(h.ctx.m09QuietTrial,null);
});


test('real GLB route through exact extracted native host ticks awards C01 once and enters C02 with genuine quiet evidence',async(t)=>{
  const {loadM09NativeAssets,createM09NativeWorld}=await import('../src/m09ChapterWorld.js');
  const nativeAssets=await loadM09NativeAssets({loader:new GLTFLoader(),fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))});
  const nativeScene=new T.Scene(),nativeWorld=createM09NativeWorld(nativeScene,nativeAssets,{});
  t.after(()=>{nativeWorld.dispose();nativeAssets.dispose();});let nativeDisposals=0;const disposeNative=nativeWorld.dispose;nativeWorld.dispose=()=>{nativeDisposals++;disposeNative();};
  const loader=new GLTFLoader();
  loader.register(()=>({name:'NODE_TEXTURE_DECODE_STUB',loadTexture(){return Promise.resolve(new T.DataTexture(new Uint8Array([128,128,128,255]),1,1));}}));
  let detach=0;
  const h=hostFixture('?m09QuietDiscovery=1&m09SurveyFlyby=1&qaMissionSelect=1',{qa:true,mount:async opts=>{
    const result=await mountM09QuietDiscovery({...opts,loader,fetchAsset:n=>fs.readFile(new URL('../../web/'+n,import.meta.url))});
    if(result.active){const end=result.detach;result.detach=()=>{detach++;end()}}return result;
  }});
  const c=h.ctx;c.world=nativeWorld;c.makeM09QuietView=makeM09QuietView;c.startPhase(0);
  for(let i=0;i<200&&!c.m09QuietTrial?.runtime;i++){await new Promise(r=>setTimeout(r,10));if(c.m09QuietTrial?.failed)break;}
  assert.ok(c.m09QuietTrial?.runtime);
  const rt=c.m09QuietTrial.runtime;
  const tick=(x=0,y=0,press)=>{c.input.moveX=x;c.input.moveY=y;if(press)c.input.pressed.add(press);c.tickM09QuietTrial(1/60);c.input.pressed.clear()};
  const walk=target=>{for(let i=0;i<1500;i++){if(!c.m09QuietTrial)return true;const [x,,z]=rt.snapshot().position,dx=target[0]-x,dz=target[2]-z,d=Math.hypot(dx,dz);if(d<.25)return true;tick(dx/d,-dz/d);}return false};
  tick();
  for(const ev of M09_QUIET_EVIDENCE){assert(walk(ev.stand));tick(0,0,'melee');tick();}
  assert(walk(M09_QUIET_ANCHORS.starMapStand));tick(0,0,'confirm');tick();
  for(let r=0;r<3;r++){
    for(let k=0;k<8;k++){if(rt.snapshot().ringValues[r]===0)break;const hint=ringDirectionHint(r,rt.snapshot().ringValues[r]);tick(hint.direction==='right'?1:-1);tick();}
    tick(0,0,'melee');tick();assert.equal(rt.snapshot().ringLocked[r],true);
  }
  assert(walk(M09_QUIET_ANCHORS.astronomerStand));tick(0,0,'lock');tick();
  assert.match(c.m09QuietTrial.dialogue.textContent,/Three paths.*Mark the moon chart/);
  assert.equal(h.save.credits,100);assert.equal(h.counts.writes,0);
  assert(walk(M09_QUIET_ANCHORS.departure));
  assert.equal(c.m09QuietTrial,null);assert.equal(h.save.credits,130);assert.equal(h.run.phaseIdx,1);
  assert.deepEqual(c.m09SourceReceipts,[M09_SOURCE_EVIDENCE[0]]);assert.equal(h.counts.moons,1);
  assert.equal(h.counts.writes,0);assert.equal(detach,1);assert.equal(h.counts.waves,0);
  assert.equal(c.world,nativeWorld);assert.equal(nativeDisposals,0);assert.equal(nativeScene.children.length,1);
  tick();assert.equal(h.save.credits,130);
});
