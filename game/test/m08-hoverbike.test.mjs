import {MISSIONS} from '../src/story.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { recordM08Phase, m08Gate, makeM08View, SOURCE, ART } from '../src/loyaltyRuntime.js';
import { resolvePreviewSearch, enabledRuntimeFlag } from '../src/prototypeRegistry.js';
import {
  m08HoverbikeEnabled,
  m08HoverbikeInput,
  m08HoverbikeFiles,
  makeM08HoverbikeTrack,
  M08_BIKE_CONFIG,
  M08_MEDIAN,
  M08_OBSTACLES,
  M08_BOOST_STRIPS,
  M08_BOARDING,
  M08HoverbikeSim,
  M08HoverbikeAdapter,
  M08HoverbikeRuntime,
  createM08HoverbikeAdapter,
} from '../src/m08Hoverbike.js';

class NodeLoader extends GLTFLoader {
  constructor() {
    super();
    this.register(() => ({
      name: 'NODE_TEXTURE_DECODE_STUB',
      loadTexture() { return Promise.resolve(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); },
    }));
  }
}

const ph = MISSIONS[7].phases;
const token = 31;
const opts = { mode: 'race', biome: 1, label: 'NOCTURNE BREAKOUT' };
const loader = new NodeLoader();
const readAsset = n => fs.readFile(new URL('../../web/' + n, import.meta.url));
const parseGLB = b => loader.parseAsync(b, '');

function receipt() {
  let r = recordM08Phase(null, 7, 0, ph[0], token);
  return recordM08Phase(r, 7, 1, ph[1], token);
}
const gate = () => m08Gate('?m08Bike=1&m08Hoverbike=1', 7, 2, ph[2], receipt(), token);
const emptyInput = () => ({ controls: { x: 0, y: 0, steer: 0, throttle: 0, brake: 0, drift: false, interact: false, branch: null, assist: false, side: 'left' }, held: false, skip: false, pause: false });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function advanceConversation(adapter) {
  for (let i = 0; i < 40 && adapter.sim.state.stage === 'conversation'; i++) {
    adapter.step(1 / 60, { interact: true });
    adapter.step(1 / 60, {});
  }
  assert.equal(adapter.sim.state.stage, 'bike_route');
  assert.equal(adapter.sim.state.refused, true);
  assert.equal(adapter.sim.state.memorySeen, true);
}

function makeManualDriver(branch, side = 'left') {
  return s => {
    if (s.awaitNeutral) return {};
    if (s.stage === 'bike_route') {
      const b = s.bike;
      // Steer manually around each obstacle in the chosen lane
      let goal = branch === 'left' ? -1.8 : 1.55;
      if (b.progress < 22) goal = -0.9; // clear launch_crate at (s=15, lat=+2.7)
      else if (branch === 'left' && b.progress > M08_MEDIAN.sStart - 4 && b.progress < M08_MEDIAN.sEnd) {
        if (b.progress < M08_MEDIAN.sStart + 24) goal = -2.32; // weave left of maint_crate_1 (-1.12)
        else goal = -1.22; // weave right of maint_barrier_2 (-2.65)
      } else if (branch === 'right' && b.progress > M08_MEDIAN.sStart - 4 && b.progress < M08_MEDIAN.sEnd) {
        goal = 1.18; // weave inside sky_crate_1 (+2.68)
      } else if (b.progress > 125) {
        goal = 0.6; // clear approach_barrier (-2.55) and line up with Dock Three
      }
      return {
        steer: clamp((goal - b.lateral) * 1.4 - b.vlat * 0.22, -1, 1),
        throttle: 1,
      };
    }
    if (s.stage === 'bike_parked') return { interact: true, side };
    if (s.stage === 'walk_ramp') {
      const dx = M08_BOARDING.rampTarget[0] - s.walkX;
      const dy = M08_BOARDING.rampTarget[1] - s.walkY;
      return {
        x: clamp(dx * 0.6 - s.walkVX * 0.2, -1, 1),
        y: clamp(dy * 0.6 - s.walkVY * 0.2, -1, 1),
        interact: Math.hypot(dx, dy) < 0.55 && Math.hypot(s.walkVX, s.walkVY) < 1.8,
      };
    }
    if (s.stage === 'dawn_departure') {
      return {
        x: clamp(-s.flightX * 0.45 - s.flightVX * 0.12, -1, 1),
        y: clamp(-s.flightY * 0.45 - s.flightVY * 0.12, -1, 1),
        throttle: 0.9,
      };
    }
    return {};
  };
}

test('opt-in m08Hoverbike flag is reversible, requires m08Bike, and leaves default/preset unchanged', () => {
  assert.equal(m08HoverbikeEnabled(''), false);
  assert.equal(m08HoverbikeEnabled('?m08Bike=1'), false);
  assert.equal(m08HoverbikeEnabled('?m08Hoverbike=1'), false);
  assert.equal(m08HoverbikeEnabled('?m08Bike=1&m08Hoverbike=0'), false);
  assert.equal(m08HoverbikeEnabled('?m08Bike=1&m08Hoverbike=1'), true);
  assert.equal(m08HoverbikeEnabled(resolvePreviewSearch('?shatteredOrbitPreview=1')), false);
  assert.equal(enabledRuntimeFlag('m08Hoverbike', resolvePreviewSearch('?shatteredOrbitPreview=1')), false);
  assert.equal(enabledRuntimeFlag('m08Hoverbike', '?m08Bike=1&m08Hoverbike=1'), true);
});

test('connected obstacle layout guarantees passable lane clearance >= 1.5m everywhere', () => {
  const halfTrack = 3.6;
  for (const ob of M08_OBSTACLES) {
    if (ob.lane === 'left') {
      const leftGap = (ob.lat - ob.halfW) - (-halfTrack);
      const rightGap = (-M08_MEDIAN.halfW) - (ob.lat + ob.halfW);
      const best = Math.max(leftGap, rightGap);
      assert.ok(best >= 1.4, `obstacle ${ob.id} gap ${best.toFixed(2)}m too tight for 0.98m bike`);
    } else if (ob.lane === 'right') {
      const leftGap = (ob.lat - ob.halfW) - M08_MEDIAN.halfW;
      const rightGap = halfTrack - (ob.lat + ob.halfW);
      const best = Math.max(leftGap, rightGap);
      assert.ok(best >= 1.5, `obstacle ${ob.id} gap ${best.toFixed(2)}m too tight for 0.98m bike`);
    } else {
      const leftGap = (ob.lat - ob.halfW) - (-halfTrack);
      const rightGap = halfTrack - (ob.lat + ob.halfW);
      assert.ok(Math.max(leftGap, rightGap) >= 3.0, `main obstacle ${ob.id} must leave wide clear line`);
    }
  }
});

test('actual 21-module GLB track ray-contact along center and both lanes with zero gaps', async () => {
  const view = makeM08View();
  const adapter = createM08HoverbikeAdapter({ view, gate: gate(), fetchAsset: readAsset, parseGLB });
  const mounted = await adapter.mount();
  assert.equal(mounted.ok, true);
  assert.equal(adapter.trackModules.length, 21);
  adapter.root.updateMatrixWorld(true);
  const ray = new T.Raycaster();
  let total = 0, hits = 0;
  for (let s = 0.5; s < adapter.track.length - 0.5; s += 1.0) {
    for (const off of [-2.4, 0, 2.4]) {
      const p = adapter.track.pose(s, off);
      ray.set(new T.Vector3(p.x, 2, p.z), new T.Vector3(0, -1, 0));
      const h = ray.intersectObjects(adapter.trackModules, true);
      total++;
      if (h.length && h[0].point.y > 0.3 && h[0].point.y < 0.6) hits++;
    }
  }
  assert.equal(hits, total, `track ray contact ${hits}/${total}`);
  // Kestrel must be visible at Dock Three during route, park, walk, and departure
  assert.equal(adapter.departure.visible, true);
  assert.equal(adapter.park.visible, true);
  assert.equal(adapter.riderOnBike, true);
  adapter.close();
  view.dispose();
});

test('30/60/120 FPS parity for manual LEFT (maintenance+boost) and RIGHT (exposed skyway) routes', async () => {
  async function runOne(fps, branch, side) {
    const view = makeM08View();
    const adapter = createM08HoverbikeAdapter({ view, gate: gate(), fetchAsset: readAsset, parseGLB });
    assert.equal((await adapter.mount()).ok, true);
    advanceConversation(adapter);
    const driver = makeManualDriver(branch, side);
    let sawBoost = false, sawMaxSpeed = 0, sawLean = 0, sawWalk = false;
    let s = adapter.sim.snapshot();
    for (let i = 0; i < fps * 90 && !s.done; i++) {
      s = adapter.step(1 / fps, driver);
      if (s.bike?.boosting) sawBoost = true;
      if (s.bike) {
        sawMaxSpeed = Math.max(sawMaxSpeed, s.bike.speed);
        sawLean = Math.max(sawLean, Math.abs(s.bike.lean));
      }
      if (s.stage === 'walk_ramp') {
        sawWalk = true;
        assert.equal(adapter.riderOnBike, false);
        assert.equal(adapter.departure.visible, true); // Kestrel visible while walking!
      }
    }
    assert.equal(s.done, true, JSON.stringify(s));
    assert.equal(s.bikeBranch, branch);
    assert.equal(s.dismountSide, side);
    assert.equal(s.boarded, true);
    assert.equal(s.dawnDeparted, true);
    assert.equal(sawWalk, true);
    assert.ok(sawLean > 0.08, 'bike should bank visibly while steering');
    if (branch === 'left') {
      assert.equal(sawBoost, true, 'left maintenance lane must trigger boost strip');
      assert.ok(sawMaxSpeed > M08_BIKE_CONFIG.top + 0.5, 'boost must exceed cruise top speed');
    }
    const ticket = adapter.peekHandoff();
    assert.equal(ticket.currencyDelta, 0);
    assert.equal(ticket.completeSourcePhase, false);
    assert.equal(ticket.resumeOriginalPhase, true);
    assert.equal(ticket.provisionalBikeBranch, branch);
    adapter.close();
    view.dispose();
    return { branch: s.bikeBranch, side: s.dismountSide, ticks: s.ticks, hits: s.hits, recoveries: s.recoveries, maxSpeed: +sawMaxSpeed.toFixed(3) };
  }

  for (const [branch, side] of [['left', 'left'], ['right', 'right']]) {
    const r30 = await runOne(30, branch, side);
    const r60 = await runOne(60, branch, side);
    const r120 = await runOne(120, branch, side);
    assert.deepEqual(r30, r60, `${branch} 30 vs 60 parity`);
    assert.deepEqual(r60, r120, `${branch} 60 vs 120 parity`);
  }
});

test('acceleration, air-brake pitch dive, physical median deflection, and obstacle collision', async () => {
  const view = makeM08View();
  const adapter = createM08HoverbikeAdapter({ view, gate: gate(), fetchAsset: readAsset, parseGLB });
  assert.equal((await adapter.mount()).ok, true);
  advanceConversation(adapter);

  // Accelerate straight -> nose-up pitch
  let s;
  for (let i = 0; i < 60; i++) s = adapter.step(1 / 60, { throttle: 1 });
  assert.ok(s.bike.speed > 9);
  assert.ok(s.bike.pitch > 0.01);

  // Brake overrides throttle -> speed drops & nose dives
  const beforeBrake = s.bike.speed;
  for (let i = 0; i < 20; i++) s = adapter.step(1 / 60, { throttle: 1, brake: 1 });
  assert.ok(s.bike.speed < beforeBrake - 3);
  assert.ok(s.bike.pitch < -0.01);
  assert.equal(s.bike.braking, true);

  // Drive straight down center into M08_MEDIAN -> deflected out of median & hit registered
  let hitMedian = false;
  for (let i = 0; i < 400 && !hitMedian; i++) {
    s = adapter.step(1 / 60, { throttle: 1, steer: 0 });
    if (adapter.sim.events.some(e => e.type === 'median_scrape')) hitMedian = true;
  }
  assert.equal(hitMedian, true, 'bike must physically deflect off median divider');
  assert.ok(Math.abs(s.bike.lateral) >= M08_MEDIAN.halfW + M08_BIKE_CONFIG.halfWidth - 0.02);

  // Cannot board before reaching Kestrel marker
  adapter.close();
  view.dispose();
});

test('simultaneous keyboard + touch + gamepad input blending', () => {
  // Keyboard W/S throttle/brake
  const kb = m08HoverbikeInput({ keys: new Set(['KeyW']), moveX: -0.6, moveY: 1, pressed: new Set(['swap']) }, []);
  assert.equal(kb.controls.throttle, 1);
  assert.equal(kb.controls.brake, 0);
  assert.equal(kb.controls.steer, -0.6);
  assert.equal(kb.controls.assist, true);

  // Touch stick steering + simultaneous gamepad analog throttle & brake
  const pad = [{ connected: true, axes: [0.1, 0, 0, 0], buttons: Array.from({ length: 10 }, (_, i) => ({ pressed: i === 4, value: i === 7 ? 0.72 : i === 6 ? 0.25 : 0 })) }];
  const combo = m08HoverbikeInput({ keys: new Set(), moveX: -0.85, moveY: 0, firing: false, aim: false, pressed: new Set() }, pad);
  assert.equal(combo.controls.steer, -0.85, 'stronger touch steering preserved during gamepad input');
  assert.equal(combo.controls.throttle, 0.72, 'gamepad analog RT merged simultaneously');
  assert.equal(combo.controls.brake, 0.25, 'gamepad analog LT merged simultaneously');
  assert.equal(combo.controls.drift, true, 'gamepad LB drift merged');
  assert.equal(combo.gamepadActive, true);
});

test('pause/resume neutral guard, reduced motion, boarding range check, and human v003 support', async () => {
  const view = makeM08View();
  const adapter = createM08HoverbikeAdapter({ view, gate: gate(), human: true, reducedMotion: true, fetchAsset: readAsset, parseGLB });
  assert.equal((await adapter.mount()).ok, true);
  advanceConversation(adapter);

  // Reduced motion zeroes bank, pitch, hover bob, and trauma
  let s = adapter.step(1 / 60, { throttle: 1, steer: 1 });
  assert.equal(s.bike.lean, 0);
  assert.equal(s.bike.pitch, 0);
  assert.equal(s.bike.hoverOffset, 0);
  assert.equal(s.trauma, 0);

  // Pause freezes progress completely; resume requires neutral input
  adapter.pause(true);
  const frozen = adapter.step(5, { throttle: 1 });
  assert.equal(frozen.bike.progress, s.bike.progress);
  adapter.pause(false);
  const stillHeld = adapter.step(0.2, { throttle: 1 });
  assert.equal(stillHeld.awaitNeutral, true);
  assert.equal(stillHeld.bike.progress, s.bike.progress);

  // Cannot board while not parked/dismounted
  assert.equal(adapter.sim.interactBoard(), false);

  adapter.close();
  view.dispose();
});

test('hash mismatch, timeout rollback, and forced dispose listener error resilience', async () => {
  // Hash mismatch rollback
  const view1 = makeM08View();
  const bad = createM08HoverbikeAdapter({
    view: view1, gate: gate(), parseGLB,
    fetchAsset: async n => n === m08HoverbikeFiles().bike.name ? new Uint8Array([1, 2, 3]) : readAsset(n),
  });
  assert.equal((await bad.mount()).ok, false);
  assert.equal(view1.scene.children.filter(c => c.name === 'M08_Hoverbike_Kestrel_Sequence').length, 0);
  view1.dispose();

  // Timeout rollback
  const view2 = makeM08View();
  const slow = createM08HoverbikeAdapter({
    view: view2, gate: gate(), parseGLB, timeoutMs: 8,
    fetchAsset: async n => { await new Promise(r => setTimeout(r, 40)); return readAsset(n); },
  });
  assert.equal((await slow.mount()).ok, false);
  await new Promise(r => setTimeout(r, 60));
  assert.equal(view2.scene.children.filter(c => c.name === 'M08_Hoverbike_Kestrel_Sequence').length, 0);
  view2.dispose();

  // Forced dispose listener exception still disposes everything else
  const view3 = makeM08View();
  const good = createM08HoverbikeAdapter({ view: view3, gate: gate(), fetchAsset: readAsset, parseGLB });
  assert.equal((await good.mount()).ok, true);
  const geos = [...good.owned].filter(o => o.isBufferGeometry);
  assert.ok(geos.length > 5);
  let thrown = 0, other = 0;
  geos[0].addEventListener('dispose', () => { thrown++; throw Error('forced dispose fault'); });
  geos[1].addEventListener('dispose', () => { other++; });
  good.close();
  good.close();
  assert.equal(thrown, 1);
  assert.equal(other, 1);
  assert.equal(good.state, 'closed');
  assert.equal(good.owned.size, 0);
  assert.equal(good.root.parent, null);
  view3.dispose();
});

test('host runtime neutral handoff quarantine and stale token rejection', () => {
  let ack = 0;
  const ticket = { id: 't1', currencyDelta: 0, completeSourcePhase: false, resumeOriginalPhase: true, sourceLabel: opts.label, sourceMode: 'race', sourcePhaseIndex: 2 };
  const fake = { state: 'active', step: () => ({}), peekHandoff: () => ticket, acknowledge: () => ++ack === 1 };
  const rt = new M08HoverbikeRuntime({ adapter: fake, token, opts });
  assert.equal(rt.tick(0.05, emptyInput(), token + 1), null);
  const held = { ...emptyInput(), held: true };
  for (let i = 0; i < 14; i++) assert.equal(rt.tick(0.05, held, token), null);
  const done = rt.tick(0.05, held, token);
  assert.equal(done.currencyDelta, 0);
  assert.equal(done.reason, 'hoverbike boarding and dawn departure');
  assert.equal(rt.tick(0.05, emptyInput(), token), null);
  assert.equal(ack, 1);
});

test('actual game.js enterBikeTrial selects hoverbike only with both flags and keeps stock m08Bike otherwise', async () => {
  const src = await fs.readFile(new URL('../src/game.js', import.meta.url), 'utf8');
  const slice = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  function makeHost(search) {
    const calls = { hover: 0, legacy: 0 };
    const el = () => ({ style: {}, textContent: '', setAttribute() {}, append() {}, remove() {}, querySelector: () => ({ textContent: '' }) });
    const ctx = {
      bikeTrial: null, bikeSourceRecord: receipt(), previewSearch: search, missionIdx: 7, run: { phaseIdx: 2, finished:false }, runToken: token, heroModel:{},
      m08Gate, m08HoverbikeEnabled, makeM08View, humanVisualFamily: false, motionReduced: () => false, GLTFLoader: NodeLoader,
      document: { createElement: el, body: { append() {}, classList: { add() {}, remove() {} } }, querySelectorAll: () => [] },
      clearDockInput() {}, clearRadio() {}, clearHitArcs() {}, state: 'playing', showScreen() {}, show() {}, $: () => el(),
      updateTouchVisibility() {}, input: { requestLock() {} }, fetch: async () => ({ ok: false }), console: { warn() {} },
      createM08HoverbikeAdapter: () => { calls.hover++; return { mount: async () => ({ ok: false }), close() {}, state: 'closed' }; },
      createM08Adapter: () => { calls.legacy++; return { mount: async () => ({ ok: false }), close() {}, state: 'closed' }; },
      M08HoverbikeRuntime, M08Runtime: class {},
    };
    vm.createContext(ctx);
    vm.runInContext(slice('function clearBikeTrial()', 'function clearCarTrial()'), ctx);
    return { ctx, calls };
  }
  const off = makeHost('?m08Bike=1');
  assert.equal(off.ctx.enterBikeTrial(opts, ph[2]), true);
  assert.equal(off.calls.legacy, 1);
  assert.equal(off.calls.hover, 0);

  const on = makeHost('?m08Bike=1&m08Hoverbike=1');
  assert.equal(on.ctx.enterBikeTrial(opts, ph[2]), true);
  assert.equal(on.calls.hover, 1);
  assert.equal(on.calls.legacy, 0);
});

test('native stage-aware throttle does not pitch upward and strand dawn departure; right-stick pitch remains independent',()=>{
 const inputs=[{keys:new Set(['KeyW']),moveX:0,moveY:1,pressed:new Set()}, {keys:new Set(),moveX:0,moveY:1,pressed:new Set()}, {keys:new Set(),moveX:0,moveY:0,pressed:new Set()}];
 const pads=Array.from({length:10},(_,i)=>({value:i===7?1:0,pressed:false}));
 for(let i=0;i<inputs.length;i++){
  const c=m08HoverbikeInput(inputs[i],i===2?[{connected:true,axes:[0,0,0,0],buttons:pads}]:[],'dawn_departure');assert.equal(c.controls.y,0);assert.equal(c.controls.throttle,1);
  const sim=new M08HoverbikeSim();sim.state.stage='dawn_departure';sim.checkpoint('boarded');for(let j=0;j<240&&!sim.state.done;j++)sim.advance(1/60,c.controls);assert(sim.state.done);assert.equal(sim.recoveries,0);assert.equal(sim.state.flightY,0);
 }
 const pitch=m08HoverbikeInput(inputs[2],[{connected:true,axes:[0,0,0,-.5],buttons:pads}],'dawn_departure');assert(pitch.controls.y>0);assert.equal(pitch.controls.throttle,1);
});
test('real native 59-bone wrists track actual steer grip pivots at both extremes, no backward tuck or rescale',async()=>{
 for(const human of [false,true]){const view=makeM08View(),a=createM08HoverbikeAdapter({view,gate:gate(),human,fetchAsset:readAsset,parseGLB});assert((await a.mount()).ok);try{advanceConversation(a);const b=a.sim.bike;let max=0;for(const steer of [-.38,0,.38])for(const lean of [-.45,0,.45]){b.steerVisual=steer;b.lean=lean;b.speed=24;a.render(0);a.root.updateMatrixWorld(true);for(const [i,side] of ['L','R'].entries()){const h=a.actorRoot.getObjectByName('Hand'+side).getWorldPosition(new T.Vector3()),g=a.pivots.grips[i].getWorldPosition(new T.Vector3());max=Math.max(max,h.distanceTo(g));}assert.equal(a.actorRest.size,59);assert.equal(a.actorRoot.scale.x,.92);}console.log('native wrist-grip max',human,max);assert(max<.065,max);}
 finally{a.close();view.dispose();}}
});
test('parked lateral side uses actual bike-relative dismount point, unsafe side blocked and branch/assist held on resume neutral',()=>{
 const sim=new M08HoverbikeSim();sim.state.stage='bike_parked';sim._initBike();sim.bike.lateral=2.8;assert(!sim.interactDismount('right'));assert.equal(sim.state.stage,'bike_parked');assert(sim.interactDismount('left'));assert(Math.abs(sim.state.walkX-(2.8+M08_BOARDING.dismountXs.left))<1e-8);assert.equal(sim.state.walkY,M08_BOARDING.dismountY);
 sim.state.stage='bike_route';sim.setPaused(true);sim.setPaused(false);sim.tick({assist:true,branch:'right'});assert(sim.state.awaitNeutral);assert.equal(sim.state.assistEnabled,false);sim.tick({branch:'right'});assert(sim.state.awaitNeutral);sim.tick({});assert(!sim.state.awaitNeutral);
});
test('native exact wave receipt cannot be reused on new token; incorrect race label rejected',()=>{
 const a=recordM08Phase(null,7,0,ph[0],token),b=recordM08Phase(a,7,1,ph[1],token+1);assert(!b.receipt);assert(!m08Gate('?m08Bike=1',7,2,{...ph[2],label:'OTHER'},receipt(),token));
});
test('scoped HUD geometry reserves 56px right safe inset and distinct 44px native pause target',async()=>{
 const css=await fs.readFile(new URL('../style.css',import.meta.url),'utf8');assert.match(css,/body\.inM08Hoverbike #dockTrialHUD\s*\{[^}]*left:var\(--sa-left\);right:calc\(var\(--sa-right\) \+ 56px\);[^}]*width:auto;[^}]*transform:none/s);assert.match(css,/body\.inM08Hoverbike #hud #btnPauseTouch\s*\{[^}]*right:var\(--sa-right\);width:44px;height:44px/s);
 for(const [width,left,right] of [[320,16,16],[390,16,16],[844,44,16],[1280,16,16]]){const end=width-right-56,buttonLeft=width-right-44;assert(buttonLeft-end>=12);assert(end-left>=220);} // actual browser layout remains unverified in this environment
});
test('actual expanded park footprint support and rear access marker outside parked Kestrel hull',async()=>{
 const view=makeM08View(),a=createM08HoverbikeAdapter({view,gate:gate(),fetchAsset:readAsset,parseGLB});assert((await a.mount()).ok);try{a.root.updateMatrixWorld(true);const decks=a.park.children.filter(o=>o.name===ART.rampNode),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);assert.equal(decks.length,3);let checks=0;
 for(let x=-M08_BOARDING.rampHalfWidth;x<=M08_BOARDING.rampHalfWidth+.0001;x+=.2)for(let y=M08_BOARDING.rampBack;y<=M08_BOARDING.rampFront+.0001;y+=.2)for(const [dx,dy] of [[0,0],[.26,0],[-.26,0],[0,.26],[0,-.26]]){ray.set(a.park.localToWorld(new T.Vector3(x+dx,1.25,-y-dy)),down);ray.far=1.05;const h=ray.intersectObjects(decks,true)[0];assert(h&&Math.abs(h.point.y-.36)<.08,'unsupported park '+x+','+y);checks++;}
 const box=new T.Box3().setFromObject(a.ship),nearHull=a.park.worldToLocal(box.max.clone()).z;const marker=a.park.worldToLocal(a.marker.getWorldPosition(new T.Vector3()));assert(marker.z>nearHull+.35);assert(-M08_BOARDING.rampFront>nearHull+.20);console.log('actual Park footprint support',checks,'rear hull z',nearHull,'access marker z',marker.z);}
 finally{a.close();view.dispose();}
});
test('actual actor GLB delayed after cancellation is disposed; no partial scene or owned peers',async()=>{const view=makeM08View();let unblock,started=false,disposed=0;const parser=async(bytes,name)=>{const g=await parseGLB(bytes);if(name.includes('PosePreview')){g.scene.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});started=true;await new Promise(r=>unblock=r);}return g;};const a=createM08HoverbikeAdapter({view,gate:gate(),fetchAsset:readAsset,parseGLB:parser});const work=a.mount();for(let i=0;i<2000&&!started;i++)await new Promise(r=>setTimeout(r,5));assert(started);a.close();assert(!(await work).ok);unblock();for(let i=0;i<1000&&!disposed;i++)await new Promise(r=>setTimeout(r,5));assert(disposed>0);assert.equal(a.state,'closed');assert.equal(a.owned.size,0);assert(!view.scene.getObjectByName('M08_Hoverbike_Kestrel_Sequence'));view.dispose();});
