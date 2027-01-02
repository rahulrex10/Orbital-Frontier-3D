import {loadM11ChapterAssets,createM11FractureWorld} from './m11ChapterWorld.js';
let m11FractureAssets=null;
import {arrival,openingPatrol} from './openingSectors.js';
import {Resonance,skills,clearance} from './resonance.js';
import {makeResonanceView} from './resonanceView.js';
import {m05PursuitReceipt,m05PursuitGate,m05PursuitInput,makeM05PursuitView,mountM05Pursuit,claimM05Pursuit} from './m05Pursuit.js';
import {m12SurveyGate,mountM12TerraceSurvey} from './m12TerraceSurvey.js';
// Orbital Frontier 3D — Shattered Orbit: PS2-style third-person action game.
// Boot, renderer, camera, combat, enemies, missions, UI. See README.
import * as T from 'three';
import {dialogueShot} from './dialogueCamera.js';
import {portraitCutsceneRatio} from './portraitCutscene.js';
import {orbitStep,travelFacing} from './groundOrbit.js';
import {createGraphicsRenderer,loadRequiredAssets,showStartupFailure} from '../startup-panel.mjs';
import {toggleJet,jetStep,WINDUP} from './hover.js';
import {Shoulder,bend,findAssist,sightPoint} from './shoulder.js';
import {acquire,cover,cylinder,lead,prime,Recoil,sphere,vent} from './combat.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildWorld, buildFighter, ARENA_R, PALETTES, paletteForMission, sectorForMission, makeBlobShadow } from './world.js';
import { celSharedUniforms } from './toon.js';
import {loadM08ChapterAssets,createM08ObservatoryStation} from './m08ChapterWorld.js';
import {loadM17ChapterAssets,createM17ValeWorld} from './m17ChapterWorld.js';
import {loadM13ChapterAssets,createM13SurveyStationWorld} from './m13ChapterWorld.js';
import {loadM07ChapterAssets,createM07ChannelWorld} from './m07ChapterWorld.js';
import {loadM01ChapterAssets,createM01NocturneDistrict} from './m01ChapterWorld.js';
import {chapterWorldReview,loadChapterWorldAssets,createM12TerraceWorld,preloadChapterGeography,chapterGeographyReport} from './chapterWorld.js';
import {loadM15NativeAssets,createM15NativeCommunity} from './m15ChapterWorld.js';
import {loadM18ChapterAssets,createM18ChapterWorld} from './m18ChapterWorld.js';
import {loadM03ChapterAssets,createM03RoadWorld,restoredM03Choice} from './m03ChapterWorld.js';
import {loadM09NativeAssets,createM09NativeWorld} from './m09ChapterWorld.js';
import {loadM06NativeAssets,createM06NativeGantry} from './m06ChapterWorld.js';
import {loadM05ChapterAssets,createM05ChapterWorld,restoredM05Choice} from './m05ChapterWorld.js';
import {loadM03GroundAssets,createM03GroundOperation,m03GroundGate,takeM03GroundAction,recordM03GroundCrossing,carryM03GroundCrossingOnRetry} from './m03GroundOperations.js';
let m03GroundAssets=null,m03GroundTrial=null,m03GroundCommittedToken=null,m03GroundCrossingReceipt=null;
import {GridSession,buildGridWorld,GRID_SCHEMES,schemeForZone,drawGridRadar} from './gridOverdrive.js';
import {resolveControlContext,applyControlContextDom} from './controlContext.js';
import {preloadLevelAssets,safeAttach} from './levelPreloader.js';
import {propsForChapter,loadWorldProp,disposeProp} from './worldProps.js';
import {loadM14ChapterAssets,createM14VaultWorld,restoredM14Choice} from './m14ChapterWorld.js';
import {loadM10ChapterAssets,createM10DepotWorld} from './m10ChapterWorld.js';
import {loadM04ChapterAssets,createM04GateWorld,restoredM04Choice} from './m04ChapterWorld.js';
import {loadM02NativeAssets,createM02NativeTerraces} from './m02ChapterWorld.js';
import {loadM16NativeAssets,createM16NativeLabyrinth} from './m16ChapterWorld.js';
import {workerRequested,workerGate,loadWorker,mountWorker} from './m14WorkerRescue.js';
import {pulseGate,mountRelayPulse,pulseRequested} from './m14RelayPulse.js';
let m14WorkerAssets=null;
let chapterWorldAssets=null,m03RoadAssets=null,m04GateAssets=null,m05MarketAssets=null,m06NativeAssets=null,m07ChannelAssets=null,m08StationAssets=null,m09CraterAssets=null,m10DepotAssets=null,m13SurveyAssets=null,m14VaultAssets=null,m18ChapterAssets=null,m15NativeAssets=null,m16NativeAssets=null,m17ValeAssets=null,m01DistrictAssets=null,m02NativeAssets=null,chapterGeographyPreload={},chapterGeographyFailure=null;
import { prepareM02Canyon, createM02World, useM02Canyon } from './m02Canyon.js';
import { createM02GliderWorld, useM02Glider, loadM02GliderBundle } from './m02GliderMode.js';
import { m02TerraceGate, mountM02Terrace, m02TerraceInput, claimM02QuietSurvey } from './m02TerraceRuntime.js';
import { dockReadout, DockTrialController, loadDockingAssets, makeDockingView, canStartDockTrial, recordDockSourcePhase, dockInput, sourceElapsedDelta } from './dockingRuntime.js';
import { AnomalyTrialController, loadAnomalyAssets, makeAnomalyView, canStartAnomalyTrial, m05PhaseReceipt, anomalyInput } from './anomalyRuntime.js';
import { interceptGuide } from './interceptWing.js';
import { FlightInputQuarantine } from './flightInputQuarantine.js';
import { createM09ObservatoryWorld, useM09Observatory, loadM09ObservatoryBundle } from './m09Observatory.js';
import { recordM09SourcePhase, stepM09BeforeHero, stepM09AfterHero } from './m09Runtime.js';
import { m09QuietGate, makeM09QuietView, mountM09QuietDiscovery, m09QuietInput, m09QuietRetryToken, M09QuietHandoff } from './m09QuietDiscovery.js';
import { recordChartReach,binarySurveyEligible,makeBinarySurveyCourse } from './chapterFlight.js';
import { createM13ChartWorld,loadM13ChartBundle } from './m13Chart.js';
import { recordM13SourceRace,canMountM13Chart,claimM13StockWorld,stepM13BeforeHero,stepM13AfterHero } from './m13ChartRuntime.js';
import { createM16LastGateWorld,loadM16LastGateBundle } from './m16LastGate.js';
import { recordM16SourceCrossing,canMountM16LastGate,claimM16StockWorld,stepM16BeforeHero,stepM16AfterHero,resetM16LastGateTrial } from './m16LastGateRuntime.js';
import { recordM18Receipt,carryM18ReceiptsOnRetry,canStartPostFinale,canStartNonlethalFinale,makePostFinaleView,mountPostFinale,PostFinaleInteraction,CHANNELS as FINALE_CHANNELS } from "./finalePostRuntime.js";
import {m18WalkEnabled,mountM18Walk,m18WalkInput} from './m18FinaleWalk.js';
import {m07DistributionEnabled,recordM07Source,m07Gate,m07Input,mountM07Distribution,acceptM07Ticket} from './m07Distribution.js';
import {decorateM07Interaction} from './prototypes/encounter/effects/m07ResonanceFx.mjs';
import { encounterMission, recordFinalSourcePhase, canStartFinalEncounter, loadFinalEncounterAssets, FinalSourceSettlement, makeFinalEncounterView, mountFinalEncounter, finalEncounterInput, FinalEncounterInteraction, ROUTE as FINAL_ROUTE } from './finalEncounterRuntime.js';
import {mirrorGate,mirrorInput,mountMirrorPursuit} from './m16MirrorPursuit.js';
import { ChoirEcho,recordChoirPhase,retryChoirReceipt,mayEnterChoir } from './m16ChoirRuntime.js';
import {corePrior,carryCorePrior,coreGate,coreInput,M17CoreController,makeM17CoreView,STATIONS as M17_CORE_STATIONS} from './m17CoreStabilization.js';
import { canStartM17Escape, loadM17EscapeAssets, makeM17EscapeView, M17EscapeController, translateM17EscapeInput } from './m17EscapeRuntime.js';
import { selectHumanFamily,skipSeparateHumanActor } from './verrinHumanFamily.js';
import { selectVerrinVisual } from './verrinVisual.js';
import { ASSET as JORA_ASSET, BASE as JORA_BASE, HUMAN_V004 as JORA_V004, JORA_EXPRESSION, selectJoraVisual, attachJoraVisual } from './joraVisual.mjs';
import { ASSET as TARO_ASSET, BASE as TARO_BASE, loadTaroVisual, attachTaroVisual } from './taroVisual.mjs';
import { ASSET as LIRA_ASSET, BASE as LIRA_BASE, loadLiraVisual, attachLiraVisual } from './liraVisual.mjs';
import { ASSET as CAEL_ASSET, BASE as CAEL_BASE, loadCaelVisual, attachCaelVisual } from './caelVisual.mjs';
import { KESTREL_VISUAL,selectKestrelVisual,sourceFlightTemplates } from './kestrelVisual.mjs';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {M08StationAccess,m08AccessRequested,consumeM08AccessProof} from './m08StationAccess.js';
import { recordM08Phase,carryM08WaveOnRetry,m08Gate,makeM08View,loyaltyInput,M08Runtime,createM08Adapter } from './loyaltyRuntime.js';
import { m08HoverbikeEnabled,m08HoverbikeInput,M08HoverbikeRuntime,createM08HoverbikeAdapter } from './m08Hoverbike.js';
import {M04GateCalibration,m04CalibrationRequested} from './m04GateCalibration.js';
import { M04SourceHandoff } from './m04SourceGate.js';
import { m04PreludeGate,makeM04View,mountM04Prelude } from './m04Prelude.js';
import { onfootGate,makeOnfootView,mountOnfoot,onfootInput,OnfootInteraction } from './onfootRuntime.js';
import { homecomingReceipt,workshopGate,mountWorkshop,WorkshopInteraction } from './roverWorkshopRuntime.js';
import {m15CommunityGate,mountM15Community,m15Input,claimM15Recovery} from './m15CommunityRuntime.js';
import {loadM15CabinAssets,createM15CabinClosure,m15CabinGate,recordM15CabinPrior,carryM15CabinPrior,takeM15CabinInput} from './m15CabinClosure.js';
let m15CabinAssets=null,m15CabinTrial=null,m15CabinPrior=null,m15CabinRecoveryToken=null,m15CabinCommittedToken=null,m15CabinBypassed=false;
import {m10RoverGate,mountM10Rover,m10RoverInput,claimRoverTransfer} from './m10RoverDrive.js';
import {evacGate,evacInput,mountEvacFlight,CHECKPOINTS as M10_AIRLIFT_POINTS} from './m10EvacFlight.js';
import { shelterReceipt,shelterGate,makeShelterView,mountShelter,ShelterInteraction } from './shelterDamRuntime.js';
import { m06WalkGate,makeM06WalkView,mountM06Walk,m06WalkInput } from './m06ShelterWalk.js';
import { mountM12Physical,m12PhysicalInput } from './prototypes/shelter/runtime/m12PhysicalHost.mjs';
import {mountM12PeacefulFarewell,M12_ARRIVAL} from './m12PeacefulFarewell.js';
import { BINDINGS as SHELTER_BINDINGS } from './prototypes/shelter/runtime/asset_bindings.mjs';
import { bindActor as bindShelterActor } from './prototypes/masswright/mobile/masswright-visual.mjs';
import { m11Receipt,m11Gate,makeMasswrightView,createMasswrightAdapter,masswrightInput,MasswrightRuntime,claimMasswrightResolution,quarantineGroundInput } from './masswrightRuntime.js';
import { carGate,makeCarView,createCarAdapter,carFetch,carInput,CarRuntime } from './gravCarRuntime.js';
import { nativeCarRaceEnabled,consumeNativeCarReceipt } from './m13CarRace.js';
import { variantGate,makeVariantView,createVariantAdapter,variantInput,VariantRuntime } from './missionVariantRuntime.js';
import { createOptionalBootLoader, boundedOptionalLoad as boundedM03GroundLoad, boundedOptionalLoad as boundedM15CabinLoad, boundedOptionalLoad as workerBoundedLoad } from './optionalAssetLoad.js';
import { stepGliderBeforeHero, stepGliderAfterHero } from './gliderRuntime.js';
import { enabledRuntimeFlag, resolvePreviewSearch, productionCampaignEnabled } from './prototypeRegistry.js';
import { MissionLabBridge } from './missionLabBridge.js';
import { ContactWindow, HitStopClock, impactProfile } from './impactfeel.js';
import {createReaction as createVisualRecoil,createRenderPose as createRecoilRenderPose} from './verrinRecoil.mjs';
let m02CanyonAssets = null;
let m02GliderAssets = null;
let dockAssets = null;
let anomalyAssets = null;
let m09ObservatoryAssets=null,m13ChartAssets=null,m16LastGateAssets=null;
const finalEncounterAssets={};
let joraBundle=null,joraStockHash=null,joraOverlay=null;
let liraBundle=null,liraStockHash=null,liraOverlay=null;
let taroBundle=null,taroStockHash=null,taroOverlay=null;
let caelBundle=null,caelStockHash=null,caelOverlay=null,kestrelSelection=null;
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { skyway } from './skyway.js';
import {moonEnabled,moonGate,loadMoonAssets,moonInput,MoonRuntime} from './moonSurveyRuntime.js';
import {prismGate,prismInput,mountPrismRelay,RELAYS as M11_PRISM_RELAYS} from './m11PrismRelay.js';
import {eligibleEscortRelay} from './escortRelay.js';
import {bindAvatar} from './avatar.js';
import { equipPilot, styleCast } from './wayfinder.js';
import { buildHero } from './hero.js'; // procedural fallback pilot when vanguard.glb is unavailable

import { buildDrone, buildWalker, buildTurret, buildBrute } from './enemies.js';
import {patrolRole,droneSteering,walkerRange,turretShot} from './patrols.js';
import {sentinelDuel} from './sentinelDuel.js';
import {sentinelSignal} from './sentinelSignal.js';
import {buildSentinel,loadSentinels} from './ancientSentinels.js';
import {buildVayan,loadVayan} from './vayanActor.js';
import {dressEnemy,react} from './sentinels.js';
import { Effects } from './effects.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';
import {attachQa} from './qaConsole.js';
import {qaMissionEnabled,qaPhasePlan,freshQaCampaign,renderQaMissionCards} from './qaMissionSelect.js';
import {updateTouchLockLabel,clearTouchLockLabel} from './touchLockLabel.js';
import { MISSIONS, DISTRICTS } from './story.js';
import { randRange, clamp, lerp, damp, angleLerp, angleDelta, TAU, finite, playerStats, UPGRADES, upgradeCost, missionRank, RANK_BONUS, ENEMIES, enemyHp, threatForMission, variantFor, sanitizeSaveData, falloff, formatTime, speedBlurDamp, hostilesLabel, formatRankBonus, SHARD_TIERS } from './tuning.js';
const previewSearch = resolvePreviewSearch(location.search); // URL-only, no save writes or automatic enable
const qaMissionSelect=qaMissionEnabled(previewSearch);
let qaEntryPhase=0, qaConsole=null;
let humanVisualFamily=false;
const verrinRecoilEnabled=enabledRuntimeFlag('verrinRecoil',previewSearch);
const m07ResonanceFxEnabled=enabledRuntimeFlag('m07ResonanceFx',previewSearch);
let visualRecoilController=null,visualRecoilToken=null,visualRecoilSerial=0,visualRecoilPose=null;
const boundedOptionalLoad = createOptionalBootLoader(previewSearch); // combined preset only: shared optional boot budget

const $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _v4 = new T.Vector3();
const SAVE_KEY = 'orbital-frontier-shattered-orbit-v1';
const RANK_ORDER = { C: 0, B: 1, A: 2, S: 3 };

// ---------------- save ----------------
function defaultSave() {
  return {
    unlocked: 1, credits: 0,
    upgrades: { dmg: 0, hp: 0, jet: 0, heavy: 0, speed: 0, magnet: 0 },
    ranks: {}, best: {}, choices: {},
    shards: [], explored: {}, shardRewards: [], mini: { stashes: {}, talks: {}, done: {} },
    settings: { volume: .64, music: .36, fx:.73, helmet:false, gyro:0, claw:false, sens: 1, assist: true, autoLock: true, autoFire: false, invert: false, shake: true, shadows: true, ps2: false, scan: false, bloom: !("ontouchstart" in window), grade: true },
    started: false,
  };
}
let save = defaultSave();
if(qaMissionSelect)save=freshQaCampaign(defaultSave,MISSIONS);
else try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = sanitizeSaveData(JSON.parse(raw), defaultSave(), MISSIONS.length); } catch (_) { /* fresh/corrupt save: defaults */ }
function persist() { if(qaMissionSelect)return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* private mode */ } }

// ---------------- DOM helpers ----------------
function show(el, on = true) { if (el) el.classList.toggle('hidden', !on); }
// Central alert priority queue: Boss Phase/Telegraph (3) > Overheat (2) > Wave (1)
const alertState = { priority: 0, until: 0 };
function syncToastAnchor() {
  const t = $('toast'); if (!t) return;
  const bw = $('bossWrap');
  if (bw && !bw.classList.contains('hidden')) {
    const r = bw.getBoundingClientRect();
    if (r.height > 0) t.style.top = Math.max(88, Math.round(r.bottom + 8)) + 'px';
    else t.style.top = '';
  } else {
    t.style.top = '';
  }
}
function toast(msg, dur = 2400, priority = 1) {
  const t = $('toast'); if (!t) return;
  if (priority < alertState.priority && elapsed < alertState.until) return;
  alertState.priority = priority;
  alertState.until = elapsed + dur / 1000;
  syncToastAnchor();
  t.textContent = msg; show(t, true);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { show(t, false); if (elapsed >= alertState.until - 0.05) alertState.priority = 0; }, dur);
}
let bannerTimer = null;
function banner(title, sub = '', dur = 2300, priority = 2) {
  const b = $('banner'); if (!b) return;
  if (priority < alertState.priority && elapsed < alertState.until) return;
  if (priority >= 3) show($('toast'), false);
  alertState.priority = priority;
  alertState.until = elapsed + dur / 1000;
  $('bannerTitle').textContent = title; $('bannerSub').textContent = sub;
  show(b, true);
  const el = $('bannerTitle'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { show(b, false); if (elapsed >= alertState.until - 0.05) alertState.priority = 0; }, dur);
}
let waveBadgeTimer = null;
function showWaveBadge(label, dur = 3200) {
  const wb = $('waveBadge'); if (!wb) return;
  wb.textContent = label;
  show(wb, true);
  wb.style.animation = 'none'; void wb.offsetWidth; wb.style.animation = '';
  clearTimeout(waveBadgeTimer);
  waveBadgeTimer = setTimeout(() => show(wb, false), dur);
}

// ---------------- three setup ----------------
// If WebGL cannot initialize, abort module evaluation before installing gameplay/audio input.
const canvas = $('world');
const renderer = createGraphicsRenderer(() => new T.WebGLRenderer({ canvas, antialias: !matchMedia("(pointer: coarse)").matches, powerPreference: 'high-performance' }));

// ---------------- audio / input (created after DOM and successful graphics initialization) ----------------
const audio = new GameAudio();
const input = new Input(canvas);
input.sensitivity = save.settings.sens; input.invertY = save.settings.invert;
window.addEventListener('pointerdown', () => { audio.init(); }, { once: false });

renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.10;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = save.settings.shadows;
renderer.shadowMap.type = T.PCFSoftShadowMap; // soft shadow edges (r180)
const scene = new T.Scene();
scene.background = new T.Color(0x1a2450);
scene.fog = new T.FogExp2(0xc47a55, 0.0046);
const camera = new T.PerspectiveCamera(62, 16 / 9, 0.1, 900);
camera.rotation.order = 'YXZ';
// Only standard materials in the arena use the delayed height haze.
// Skyway and the hangar retain their own lighting and fog.
const hemi = new T.HemisphereLight(0xbdd7ff, 0x8a5a3a, 0.85); scene.add(hemi);
const isCoarsePointer = matchMedia("(pointer: coarse)").matches;
const sun = new T.DirectionalLight(0xffd9a0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(isCoarsePointer ? 1024 : 2048, isCoarsePointer ? 1024 : 2048);
sun.shadow.camera.left = -36; sun.shadow.camera.right = 36; sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 240; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const sunDirV = new T.Vector3(-0.5, 0.75, 0.35).normalize(); // follows the player (threejs-materials-lighting)
const rim = new T.DirectionalLight(0x7fd8ff, 0.9); rim.position.set(-40, 30, -50); scene.add(rim);
const effects = new Effects(scene);
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { renderer, scene, camera }); // playtest probe

// HDR post stack: bloom for emissives/lanterns + afterimage speed-blur on boosts.
const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(window.innerWidth, window.innerHeight, { samples: isCoarsePointer ? 0 : 4, type: T.HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new T.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
  0.26, 0.42, 1.32
);
composer.addPass(bloomPass);
bloomPass.setSize(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2)));
// Filmic color grade: split-tone (per-district), contrast, restrained blacks,
// vignette, animated grain, and speed-scaled chromatic aberration.
const gradePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uCA: { value: 0 },
    uResolution: { value: new T.Vector2(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight)) },
    uShadowTint: { value: new T.Vector3(0.9, 1.04, 1.15) },
    uHiTint: { value: new T.Vector3(1.1, 1.0, 0.88) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uCA; uniform vec2 uResolution; uniform vec3 uShadowTint, uHiTint; varying vec2 vUv;
    float hashg(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec2 off = d * uCA * (0.4 + r2 * 2.2);
      vec3 c;
      c.r = texture2D(tDiffuse, vUv + off).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv - off).b;
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      c *= mix(uShadowTint, uHiTint, smoothstep(0.18, 0.82, lum));
      c = mix(vec3(lum), c, 0.92);
      c = clamp((c - 0.18) * 1.045 + 0.18, 0.0, 4.0);
      c += vec3(0.003, 0.0035, 0.0045) * (1.0 - clamp(lum, 0.0, 1.0));
      float vig = 1.0 - smoothstep(0.42, 0.96, length(d) * 1.42);
      c *= mix(0.84, 1.0, vig);
      c += (hashg(vUv * uResolution + fract(uTime) * 7.13) - 0.5) * 0.003;
      gl_FragColor = vec4(c, 1.0);
    }`,
});
composer.addPass(gradePass);
const afterimagePass = new AfterimagePass(0);
afterimagePass.enabled = false;
composer.addPass(afterimagePass);
composer.addPass(new OutputPass());
let bloomOn = true;
// Image-based lighting: PMREM environment generated from each district sky.
const pmrem = new T.PMREMGenerator(renderer);
let _envRT = null;
function applyEnvironment(pal) {
  const envScene = new T.Scene();
  const gradC = document.createElement('canvas'); gradC.width = 64; gradC.height = 256;
  const gtx = gradC.getContext('2d');
  const grad = gtx.createLinearGradient(0, 0, 0, 256);
  const cTop = '#' + new T.Color(pal.skyTop).getHexString(), cMid = '#' + new T.Color(pal.skyMid).getHexString(), cHor = '#' + new T.Color(pal.horizon).getHexString();
  grad.addColorStop(0, cTop); grad.addColorStop(0.45, cMid); grad.addColorStop(0.62, cHor); grad.addColorStop(0.72, cMid); grad.addColorStop(1, '#0a0c18');
  gtx.fillStyle = grad; gtx.fillRect(0, 0, 64, 256);
  const skyTex = new T.CanvasTexture(gradC); skyTex.colorSpace = T.SRGBColorSpace;
  const dome = new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide }));
  envScene.add(dome);
  const sunCol = new T.Color(pal.sun);
  const sunMat = new T.MeshBasicMaterial();
  sunMat.color.setRGB(sunCol.r * 6, sunCol.g * 6, sunCol.b * 6);
  const sunBall = new T.Mesh(new T.SphereGeometry(5, 10, 8), sunMat);
  sunBall.position.set(pal.sunDir[0] * 0.8, pal.sunDir[1] * 0.8, pal.sunDir[2] * 0.8);
  envScene.add(sunBall);
  const groundDisc = new T.Mesh(new T.CircleGeometry(45, 16), new T.MeshBasicMaterial({ color: new T.Color(pal.hemiGnd) }));
  groundDisc.rotation.x = -Math.PI / 2; groundDisc.position.y = -6;
  envScene.add(groundDisc);
  let rt;
  try { rt = pmrem.fromScene(envScene, 0.04); }
  finally {
    // PMREM owns its output only. The temporary render inputs are ours.
    const local=new Set([skyTex,...[dome,sunBall,groundDisc].flatMap(o=>[o.geometry,o.material])]);
    envScene.clear();
    for(const resource of local)try{resource.dispose();}catch(err){console.warn('Environment resource disposal',err);}
  }
  const previousEnv=_envRT;
  _envRT = rt;
  scene.environment = rt.texture;
  if(previousEnv)try{previousEnv.dispose();}catch(err){console.warn('Previous environment disposal',err);}
  rim.color.setHex(pal.rimHex ?? (pal.fog===0x14182e?0xffb06a:pal.horizon));
  rim.intensity = 0.45 + pal.sunI * 0.16;
  gradePass.uniforms.uShadowTint.value.set(pal.gradeSh[0], pal.gradeSh[1], pal.gradeSh[2]);
  gradePass.uniforms.uHiTint.value.set(pal.gradeHi[0], pal.gradeHi[1], pal.gradeHi[2]);
  rim.position.set(-pal.sunDir[0] * 1.6, pal.sunDir[1] * 0.9 + 18, -pal.sunDir[2] * 1.6);
  scene.environmentIntensity = 0.38;
}

let perfScale = 1, perfAccT = 0, perfAccN = 0, perfWarmT = 0, perfEvalT = 3;
function currentPixelRatio() {
  return portraitCutsceneRatio({base:Math.min(window.devicePixelRatio || 1, 1.5),scale:perfScale,width:window.innerWidth,height:window.innerHeight,ps2:save.settings.ps2,active:state==='cutscene'});
}
function applyPixelRatio() {
  const ps2 = save.settings.ps2;
  const pr = currentPixelRatio();
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  celSharedUniforms.uCelPixelRatio.value = pr;
  const shadowSize = ps2 ? 512 : (!isCoarsePointer && perfScale >= 0.85 ? 2048 : 1024);
  if (sun.shadow.mapSize.x !== shadowSize || sun.shadow.mapSize.y !== shadowSize) {
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  resize();
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (!(w > 0) || !(h > 0)) return; // mobile chrome can report 0x0 mid-rotate
  const pr = currentPixelRatio();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  celSharedUniforms.uCelPixelRatio.value = pr;
  gradePass.uniforms.uResolution.value.set(Math.max(1, w * pr), Math.max(1, h * pr));
  const bw = Math.max(1, Math.floor(w / 2)), bh = Math.max(1, Math.floor(h / 2));
  bloomPass.resolution.set(bw, bh);
  bloomPass.setSize(bw, bh);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
// A lost WebGL context (GPU reset / too many contexts) must not leave a black
// screen — tell the player and recover with a reload.
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  toast('⚠ GRAPHICS CONTEXT LOST — RELOADING…', 4000);
  setTimeout(() => location.reload(), 1600);
}, false);

// ---------------- hero ----------------
const heroModel = {group:new T.Group(),parts:{}};
const keyLight = new T.PointLight(0xffdec4,12,5,2);
scene.add(keyLight);
scene.add(heroModel.group);
const hero = {
  model: heroModel, pos: V(0, 0, 16), vel: V(), yaw: Math.PI, grounded: true,
  hp: 100, energy: 100, heat: 0, overheated: false, lastFireT: -9,
  fireCd: 0, meleeT: -1, meleeCd: 0, buffer: 0,
  dashT: 0, dashDir: V(), charges: 1, chargeT: 0, iframesT: 0, hurtT: 0,
  flight: false, takeoff: 0, airDashUsed: false, jetT: 0, landT: 0,
  charge: 0, deadT: -1, stats: playerStats(save),
};
const SPAWN = V(0, 0, 11);
const resonance=hero.resonance=new Resonance();
const combatFx=makeResonanceView(scene);
const skillBar=$('resonance');
let wardPointer=null,skillPhase=null,skillShake=0;
function releaseSkillInput(){
  wardPointer=null;resonance.cancelInput();
}
function clearSkills(){
  releaseSkillInput();resonance.reset();combatFx.clear();skillBar.hidden=true;skillPhase=null;skillShake=0;
}
// Reuse the existing pause path so a phone player can read the options safely.
const skillInfo={
  staff:['Polearm','Sweep, recall and dive'],
  cleave:['Cinder Cleave','6 m forward sweep'],
  solar:['Solar Lance','3.5 m radius · open sky'],
  ash:['Ashfall','3 strikes · 3 m radius'],
  burst:['Overdrive','Counter, fire and slam']
};
function openSkillMenu(){
  if(state!=='playing'||skillBar.hidden||!skillPhase)return;
  releaseSkillInput();
  skillBar.hidden=true;
  openPause();
  const list=$('skillChoices');
  list.replaceChildren();
  $('skillEnergy').textContent=Math.floor(hero.energy)+' EN';
  for(const [i,move] of skills.entries()){
    if(move.id==='storm')continue; // Cyclone always needs a charged block.
    const button=document.createElement('button');
    button.id='choose-'+move.id;
    const [name,detail]=skillInfo[move.id];
    const cool=resonance.cool[i];
    const cast=!cool&&hero.energy>=move.cost&&resonance.canAct(hero);
    const verb=cast?'CAST':'EQUIP';
    const status=cool?cool.toFixed(1)+'s':move.cost+' EN';
    for(const [tag,text] of [['strong',name],['span',detail],['small',verb+' · '+status]]){
      const item=document.createElement(tag);item.textContent=text;button.append(item);
    }
    button.classList.toggle('equipped',resonance.selected===i);
    button.addEventListener('click',()=>{
      if(state!=='paused'||$('skillMenu').classList.contains('hidden')||!button.isConnected)return;
      resonance.selected=i;
      closePause();
      resonance.request=cast;
    });
    list.append(button);
  }
  const guide=document.createElement('div');
  guide.className='chargeGuide';
  guide.innerHTML='<strong>Cyclone</strong><span>Hold Block, then release at full charge</span><small>CHARGED · 45 EN</small>';
  list.append(guide);
  showScreen($('skillMenu'));
  $('skillBack').focus({preventScroll:true});
}
function bindSkills(){
  $('skillBack').addEventListener('click',()=>{if(state==='paused')closePause();});
  window.addEventListener('keydown',e=>{
    if(!e.repeat&&e.code==='KeyK'&&state==='playing'){openSkillMenu();return;}
    if(!e.repeat&&e.code==='Escape'&&!$('skillMenu').classList.contains('hidden')){
      input.pressed.delete('pause');closePause();
    }
  });
  // Opening on pointerdown can send the synthetic touch click to a choice
  // underneath the thumb when the new menu replaces the Skills button.
  $('nextSkill').addEventListener('click',openSkillMenu);
  for(const id of ['ward','castSkill']){
    const b=$(id);
    b.addEventListener('pointerdown',event=>{
      if(state!=='playing'||skillBar.hidden)return;
      event.preventDefault();event.stopPropagation();
      if(id==='ward'){
        if(wardPointer!==null)return;
        b.setPointerCapture(event.pointerId);wardPointer=event.pointerId;resonance.tapBlock();
      }else resonance.request=true;
    });
  }
  $('ward').addEventListener('pointerup',e=>{if(e.pointerId===wardPointer)wardPointer=null;});
  for(const name of ['pointercancel','lostpointercapture'])$('ward').addEventListener(name,e=>{
    if(e.pointerId===wardPointer)releaseSkillInput();
  });
  window.addEventListener('blur',releaseSkillInput);
  window.addEventListener('gamepaddisconnected',()=>{if(input.padBlock)releaseSkillInput();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseSkillInput();});
  window.addEventListener('pagehide',e=>{if(!e.persisted)combatFx.dispose();});
}
function updateSkills(dt){
  const phase=MISSIONS[missionIdx]?.phases[run.phaseIdx];
  if(skillPhase&&skillPhase!==phase)clearSkills();
  if(exploring||run.finished||hero.deadT>=0||!['wave','boss','defend'].includes(phase?.type)||
    run.m04Gate||run.m08Access||world?.m14WorkerRescue||world?.m12TerraceSurvey||world?.m14RelayPulse){
    if(skillPhase)clearSkills();return;
  }
  skillPhase=phase;skillBar.hidden=false;
  if(input.pressed.has('block'))resonance.tapBlock();
  resonance.pressed=wardPointer!==null||input.keys.has('KeyB')||input.padBlock;
  if(input.pressed.has('cycleSkill'))resonance.cycle();
  if(input.pressed.has('castSkill'))resonance.request=true;
  resonance.step(dt,combatContext());
  const i=resonance.selected,selected=skills[i],cool=resonance.cool[i];
  const ward=$('ward'),cast=$('castSkill');
  const meter=Math.min(1,resonance.held/.95);
  ward.classList.toggle('charged',meter===1);
  ward.classList.toggle('broken',resonance.lockout>0);
  ward.style.setProperty('--fill',100*(resonance.guarding?meter:resonance.ward/resonance.capacity)+'%');
  const pad=input.device==='ps'||input.device==='xbox';
  const hints=pad?[input.device==='ps'?'□':'X','↓','↑']:input.isTouch?['Hold','Cast','Choose']:['B','V','K / G'];
  const storm=skills.at(-1),stormCD=resonance.cool.at(-1);
  const full=stormCD?stormCD.toFixed(1)+'s':hero.energy<storm.cost?'Need 45':'Release';
  ward.firstChild.textContent=resonance.lockout?'Broken':resonance.waitForRelease?'Release':
    meter===1?'Cyclone':resonance.flash>0?resonance.feedback:resonance.dome?'Dome':'Block';
  ward.lastChild.textContent=resonance.lockout?resonance.lockout.toFixed(1)+'s':meter===1?full:
    resonance.guarding?Math.floor(meter*100)+'% · '+Math.ceil(resonance.ward):hints[0]+' · '+Math.ceil(resonance.ward);
  if(ward.getAttribute('aria-pressed')!==String(resonance.guarding))ward.setAttribute('aria-pressed',String(resonance.guarding));
  cast.firstChild.textContent=selected.name;
  const action=resonance.action;
  const beat=action?.skill===selected&&action.marks.length&&action.skill.beats[action.next];
  cast.lastChild.textContent=beat?
    (selected.id==='ash'?(action.next+1)+'/3 · ':'Hit ')+Math.max(0,beat[0]-action.t).toFixed(1)+'s':
    cool?cool.toFixed(1)+'s':hints[1]+' · '+selected.cost;
  if(cast.dataset.skill!==selected.id){
    cast.dataset.skill=selected.id;
    cast.setAttribute('aria-label','Cast '+skillInfo[selected.id][0]+', '+selected.cost+' energy');
  }
  cast.style.setProperty('--fill',100*(1-cool/selected.cd)+'%');
  $('nextSkill').lastChild.textContent=hints[2];
}
function skillImpact(point,dir,big){
  effects.sparks(point,dir,big?18:9);audio.sfx(big?'slam':'hit');
  if(!motionReduced()){
    triggerHitStop((big?5:3)/60,.025);
    if(save.settings.shake)skillShake=(big?3:2)/60;
  }
}
function combatContext(){
  return {h:hero,world,enemies,focus:lockedTarget||autoLockTarget,aimed:lockedTarget||reticleHit.enemy,yaw:camYaw,level:save.upgrades,
    emit(type,data){
      if(type==='denied'){toast(data,850);return;}
      if(type==='cast'){audio.sfx('heavy');return;}
      if(type==='eclipse'){
        effects.burst(data,{count:24,colors:[0xf45bba,0x472050,0x1a0b28],speed:5,life:.5,size:5,grav:-4});
        audio.sfx('slam');return;
      }
      combatFx.beat(data,resonance.time,resonance.action.yaw);
      const ignition=data.id==='storm'&&data.i>=2;
      if(ignition){
        const muzzle=heroModel.parts.muzzle.getWorldPosition(V());
        effects.burst(muzzle,{count:16,colors:[0xffb238,0xff5224,0xffe09a],speed:5,life:.34,size:4,grav:-2});
      }
      if(data.id!=='cleave'&&(data.id!=='staff'||data.i===5))effects.shockwave(data.point.clone().add(V(0,.12,0)),data.radius,
        ignition||['solar','ash'].includes(data.id)?0xff8638:0x6dfaff);
      audio.sfx('dash');
    },
    hit(e,power,point,dir,big,shoot){
      if(shoot)combatFx.ray(heroModel.parts.muzzle.getWorldPosition(V()),point);
      damageEnemy(e,power,point,dir,{blade:true,knock:big?10:2});
      skillImpact(point,dir,big);
    },
    beam(dmg,boss){return damageHero(dmg,boss.pos,boss);}
  };
}
function resolveSkills(dt){
  if(!skillPhase||hero.deadT>=0)return;
  const ctx=combatContext(),boss=run.bossRef;
  resonance.resolve(ctx,dt);
  resonance.triEye(dt,boss?.skyshackle||skillPhase.name?.includes('WARDEN PRIME')?boss:null,ctx);
  const eye=resonance.eye;
  const warning=$('eyeWarn'),cue=eye?.cue||'';
  warning.hidden=!cue;
  if(cue){
    if(warning.textContent!==cue)warning.textContent=cue;
    warning.dataset.phase=eye.outcome||(eye.clear===0?'cover':eye.locked?'lock':'track');
  }
  combatFx.draw(resonance,hero,heroModel,camera,world,dt,motionReduced());
}
const heroBlob = makeBlobShadow(2.7, 0.55);
const footprints=[makeBlobShadow(.64,.55),makeBlobShadow(.64,.55)];
scene.add(heroBlob,...footprints);
function contactShadows(){
  { // contact blob shadow tracks the ground under the hero
    const bgy = world.groundHeight(hero.pos.x, hero.pos.z, hero.pos.y);
    const hover = Math.max(0, hero.pos.y - bgy)+(hero.resonance?.pose?.rise||0);
    heroBlob.position.set(hero.pos.x, bgy + 0.02, hero.pos.z);
    const bs = 1.8 * (1 + hover * 0.14);
    heroBlob.scale.set(bs, bs*.75, 1);
    heroBlob.material.opacity = clamp(0.55 - hover * 0.07, 0.12, 0.55);
  }

  const visible=heroModel.group.visible&&!document.body.classList.contains('inFlight');
  heroBlob.visible=visible;
  footprints.forEach((shadow,i)=>{
    shadow.visible=visible;
    if(!visible)return;
    const foot=heroModel.bones[i?'FootR':'FootL'];
    const p=foot.getWorldPosition(shadow.position);
    const ground=world.groundHeight(p.x,p.z,hero.pos.y);
    shadow.material.opacity=.55*(1-T.MathUtils.smoothstep(p.y-ground,.11,.44));
    p.y=ground+.021;
  });
}

// objective marker (gold diamond + light pillar)
const marker = new T.Group();
{
  const dia = new T.Mesh(new T.OctahedronGeometry(0.55), new T.MeshStandardMaterial({ color: 0x201203, emissive: 0xffb13c, emissiveIntensity: 2.2, flatShading: true }));
  dia.name = 'dia'; marker.add(dia);
  const pil = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 18, 10, 1, true), new T.MeshBasicMaterial({ color: 0xffc95e, transparent: true, opacity: 0.26, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  pil.name = 'pil'; pil.position.y = 9; marker.add(pil);
  marker.visible = false; scene.add(marker);
}

// ---------------- game state ----------------
let state = 'loading'; // title|brief|shop|settings|help|missions|cutscene|playing|paused|dead|results
let templates = null;
let sentinelPacks,vayanPack;
let course = null;
let training = false;
let courseOpts = {};
let dockTrial=null,dockSourceReceipts=[];
let anomalyTrial=null,anomalySourceReceipt=null,m05PursuitSourceReceipt=null,flightInputGuard=null;
let m09SourceReceipts=[],m13SourceReceipt=null,m13ChartReceipt=null,m16SourceReceipt=null;
let choirReceipt=null;
let finalEncounter=null,finalSourceReceipts=[],m18SourceReceipts=[];
let bikeTrial=null,bikeSourceRecord=null;
let carTrial=null;
let variantTrial=null;
let moonTrial=null;
let m17CoreTrial=null,m17CorePrior=null,m17CoreUsed=null;
let m09QuietTrial=null,m09QuietUsedToken=null,m09QuietCompletedToken=null;
let m04Trial=null,m04UsedToken=null;
let onfootTrial=null,onfootUsedToken=null;
let workshopTrial=null,workshopSourceReceipt=null,workshopUsedToken=null;
let m02TerraceTrial=null,m02TerraceUsedToken=null;
let m07DistributionTrial=null,m07SourceReceipt=null,m07UsedToken=null,m07ResolvedToken=null;
let shelterTrial=null,shelterSourceReceipt=null,shelterUsedToken=null;
let masswrightTrial=null,masswrightSourceReceipt=null,masswrightUsedToken=null,groundHandoffGuard=false;
function clearDockInput(){input.clearHeld();input.keys.clear();input.pressed.clear();}
function clearDockTrial(){
  if(!dockTrial)return;
  const old=dockTrial;dockTrial=null;
  delete document.body.dataset.dockStep;
  old.view.dispose();old.panel.remove();
  for(const [button,text,aria] of old.labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}
  document.body.classList.remove('inDockTrial','inDockThree');clearDockInput();
}
function renderDockGuide(guide,hud){
  guide.hidden=!hud.rails.length;
  if(guide.hidden)return;
  if(guide.childElementCount!==hud.rails.length){
    guide.replaceChildren(...hud.rails.map(()=>{
      const cell=document.createElement('span');
      cell.append(document.createElement('b'),document.createElement('i'));
      return cell;
    }));
  }
  for(const [i,rail] of hud.rails.entries()){
    const cell=guide.children[i];
    if(cell.firstChild.textContent!==rail.label)cell.firstChild.textContent=rail.label;
    cell.classList.toggle('aligned',rail.aligned);
    cell.style.setProperty('--mark',rail.offset+'%');
    cell.style.setProperty('--band',rail.band+'%');
  }
}
function enterDockTrial(opts,ph){
  if(!canStartDockTrial(previewSearch,missionIdx,run.phaseIdx,ph.type,dockAssets,dockSourceReceipts))return false;
  let view,panel,labels=[];
  try{
    view=makeDockingView(dockAssets);
    const controller=new DockTrialController({runToken,receipts:dockSourceReceipts,opts});
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional Dock Three alignment');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    marks.id='dockGuide';
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'ADVANCE',aim:'ROLL −',heavy:'ROLL +',lock:'ASSIST',melee:'CONFIRM',jump:'SKIP LOG',dash:'SKIP DOCK'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    dockTrial={view,controller,panel,caption,objective,marks,controls,labels};
    document.body.classList.add('inDockTrial','inDockThree');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    return true;
  }catch(err){
    console.warn('Optional Dock Three unavailable; source transit unchanged',err);
    if(dockTrial)clearDockTrial();else {view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickDockTrial(dt){
  const d=dockTrial;if(!d)return;
  let handoff=null;
  try{
    if(state==='playing'){
      input.poll(dt);
      const controls=dockInput(input);
      if(controls.pause)openPause();
      else handoff=d.controller.tick(dt,controls,runToken);
    }
    const h=d.controller.indicators(), hud=dockReadout(h,input.isTouch);
    document.body.dataset.dockStep=h.stage;
    d.caption.textContent=hud.progress?hud.title+'  ·  '+hud.progress:hud.title;
    d.objective.textContent=hud.instruction;
    renderDockGuide(d.marks,hud);
    d.controls.textContent=hud.keys;
    // The ground HUD may refresh lock and jet captions during a phase change.
    for(const [button] of d.labels){
      const name=button.dataset.btn;
      if(name!=='lock'&&name!=='jump')continue;
      const text=name==='lock'?(h.assist?'AUTO ON':'ASSIST'):'SKIP LOG';
      const span=button.querySelector('span');
      if(span.textContent!==text)span.textContent=text;
      if(button.getAttribute('aria-label')!==text)button.setAttribute('aria-label',text);
    }
    d.panel.style.display=state==='playing'?'':'none';
    d.view.pose(d.controller.state,camera.aspect,motionReduced());renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
  }catch(err){console.warn('Optional Dock Three runtime fallback',err);handoff={opts:{...d.controller.opts}};}
  if(handoff){clearDockTrial();launchCourse(false,handoff.opts,false,true);}
}

function clearAnomalyTrial(){
  if(!anomalyTrial)return;
  const old=anomalyTrial;anomalyTrial=null;old.view.dispose();old.panel.remove();
  for(const [button,text,aria] of old.labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}
  document.body.classList.remove('inDockTrial');clearDockInput();
}
function enterAnomalyTrial(opts,ph){
  if(!canStartAnomalyTrial(previewSearch,missionIdx,run.phaseIdx,ph.type,ph.mode,anomalyAssets,anomalySourceReceipt))return false;
  let view,panel,labels=[];
  try{
    view=makeAnomalyView(anomalyAssets);
    const controller=new AnomalyTrialController({runToken,receipt:anomalySourceReceipt,opts,reducedMotion:motionReduced()});
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional Broken Relay safe passage');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'BOOST',aim:'SLOW',heavy:'—',lock:'LEFT LANE',melee:'RIGHT LANE',jump:'—',dash:'SKIP APPROACH'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    anomalyTrial={view,controller,panel,caption,objective,marks,controls,labels};
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    return true;
  }catch(err){
    console.warn('Optional M05 passage unavailable; source dogfight unchanged',err);
    if(anomalyTrial)clearAnomalyTrial();else {view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickAnomalyTrial(dt){
  const d=anomalyTrial;if(!d)return;let handoff=null;
  try{
    if(state==='playing'){
      input.poll(dt);const controls=anomalyInput(input);
      if(controls.pause)openPause();else handoff=d.controller.tick(dt,controls,runToken,motionReduced());
    }
    const s=d.controller.snapshot();
    d.caption.textContent='BROKEN RELAY · SAFE PASSAGE';
    d.objective.textContent=s.releaseControls?'Release controls to continue':s.warning==='DANGER'?'CAUTION · Steer outward!':s.warning==='DRIFT'?'DRIFT · Correct toward marked lane':s.t<=s.noticeUntil?s.notice:s.phase==='exit'?'Enter marked exit gate':s.locked?'Stay outside the dark boundary':'Choose your lane before the relay';
    d.marks.textContent='LANE '+s.lane.toUpperCase()+'   '+(s.locked?'LOCKED':'CHOOSE')+'   PROGRESS '+Math.min(100,Math.floor(s.s/202*100))+'%   SHUTTLE '+s.shuttleStatus.toUpperCase()+'   CONVOY '+s.escortStatus.replaceAll('_',' ').toUpperCase();
    d.controls.textContent=input.isTouch?'Stick steer · BOOST / SLOW · LEFT / RIGHT LANE · SKIP APPROACH':'WASD steer · Fire boost · Aim slow · Q left / E right · Shift skip approach';
    d.panel.style.display=state==='playing'?'':'none';
    d.view.pose(s,camera.aspect);renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
  }catch(err){console.warn('Optional M05 runtime fallback',err);handoff={opts:{...d.controller.opts}};}
  if(handoff){clearAnomalyTrial();launchCourse(false,handoff.opts,false,true);}
}
function closeFinalEncounter(){
  if(!finalEncounter)return;
  const d=finalEncounter;finalEncounter=null;
  // Every owned resource releases independently; a failed optional view cannot suppress source presentation.
  const safe=f=>{try{f();}catch(err){console.warn('Optional encounter cleanup',err);}};
  for(const release of [()=>d.abort.abort(),()=>d.fx?.dispose(),()=>d.mounted?.detach(),()=>d.view.dispose(),()=>d.panel.remove()])safe(release);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function settleFinalEncounter(){
  const d=finalEncounter;if(!d)return false;
  if(d.nonlethal){closeFinalEncounter();return false;}
  return d.settlement.presentAfterCleanup(runToken,missionIdx,closeFinalEncounter,d.present,err=>console.warn('Optional encounter cleanup failed',err));
}
function enterFinalEncounter(present,nonlethalPhase=null){
  const nonlethal=!!nonlethalPhase&&!run.finished&&!(heroModel.skinUpdate||heroModel.removeSkin)&&canStartNonlethalFinale(previewSearch,missionIdx,run.phaseIdx,runToken,m18SourceReceipts,nonlethalPhase);
  if(nonlethalPhase&&!nonlethal)return false;
  const postFinale=!nonlethal&&run.finished&&canStartPostFinale(previewSearch,missionIdx,run.phaseIdx,runToken,m18SourceReceipts);
  const physicalFinale=nonlethal||postFinale&&m18WalkEnabled(previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin);
  const escapeMode=missionIdx===16&&!postFinale&&run.finished&&!(heroModel.skinUpdate||heroModel.removeSkin)&&(!humanVisualFamily||finalEncounterAssets.M17Escape?.human===true)&&canStartM17Escape(previewSearch,missionIdx,run.phaseIdx,finalEncounterAssets.M17Escape,finalSourceReceipts);
  if(!nonlethal&&!postFinale&&!escapeMode&&!canStartFinalEncounter(previewSearch,missionIdx,run.phaseIdx,finalEncounterAssets,finalSourceReceipts))return false;
  const mission=postFinale||nonlethal?"M18":encounterMission(missionIdx);
  let view,panel,labels=[],abort;
  try{
    const sourceShip=escapeMode?sourceFlightTemplates(templates,kestrelSelection,false).Kestrel:null;
    const escapeAssets=escapeMode&&sourceShip?{...finalEncounterAssets.M17Escape,kestrel:{scene:sourceShip}}:finalEncounterAssets.M17Escape;
    view=postFinale||nonlethal?makePostFinaleView():escapeMode?makeM17EscapeView({assets:escapeAssets,environment:typeof scene==='undefined'?null:scene.environment,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches}):makeFinalEncounterView(mission);abort=new AbortController();
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',nonlethal?'M18 physical nonlethal Wayfinder resolution':physicalFinale?'Optional M18 physical Wayfinder release':escapeMode?'Optional M17 evacuation escape route':'Optional '+mission+' post-boss scene');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names=escapeMode
      ?{fire:'—',aim:'—',heavy:'—',lock:'REROUTE',melee:'INTERACT',jump:'SPRINT',dash:'SKIP SCENE'}
      :physicalFinale?{fire:'—',aim:'—',heavy:'—',lock:'GUIDE / ALIGN',melee:'INTERACT',jump:'SKIP GLIDER',dash:nonlethal?'BOSS PATH':'SKIP SCENE'}:{fire:'—',aim:'—',heavy:'—',lock:'ASSIST',melee:'CONFIRM',jump:mission==='M07'||postFinale?'NEXT / SKIP':'RESCUE',dash:'SKIP SCENE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={mission,escapeMode,physicalFinale,nonlethal,phase:nonlethalPhase,view,panel,caption,objective,marks,controls,labels,abort,present,settlement:new FinalSourceSettlement(runToken,missionIdx),mounted:null,interaction:null,controller:null,failed:false};
    finalEncounter=d;document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);updateTouchVisibility();input.requestLock();
    if(escapeMode){
      const controller=new M17EscapeController(view.world,{runId:'m17-escape-'+runToken,token:runToken,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches});
      d.controller=controller;
      d.interaction={pause:()=>controller.pause(),resume:()=>controller.resume(),retry:()=>controller.retry(false)};
      if(state==='paused')controller.pause();
      return true;
    }
    const onError=err=>{d.failed=true;console.warn('Optional final encounter fallback',err);};
    const mounting=postFinale||nonlethal?(physicalFinale?mountM18Walk:mountPostFinale)({human:humanVisualFamily,search:previewSearch,mi:missionIdx,pi:run.phaseIdx,token:runToken,receipts:m18SourceReceipts,sourceResultCommitted:run.finished,nonlethal,phase:nonlethalPhase,choices:save.choices,view,loader:new GLTFLoader(),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Finale HTTP '+r.status);return r.arrayBuffer();},signal:abort.signal,onError}):
      mountFinalEncounter({mission,search:previewSearch,receipts:finalSourceReceipts,runId:'final-local-'+runToken,view,assets:finalEncounterAssets[mission],signal:abort.signal,onError});
    mounting.then(mounted=>{
      if(finalEncounter!==d||abort.signal.aborted||physicalFinale&&(runToken!==d.settlement.token||missionIdx!==17||run.phaseIdx!==2||(nonlethal?run.finished:!run.finished))){mounted.detach?.();return;}
      if(!mounted.active){d.failed=true;return;}
      d.mounted=mounted;if(!postFinale&&!nonlethal&&d.mission==='M07'&&m07ResonanceFxEnabled){d.fx=decorateM07Interaction({THREE:T,mounted,Interaction:FinalEncounterInteraction,search:previewSearch,motionReduced:m07FxMotionReduced});d.interaction=d.fx.interaction;}else d.interaction=physicalFinale?mounted.interaction:postFinale?new PostFinaleInteraction(mounted.controller):new FinalEncounterInteraction(mounted.controller);if(state==='paused')d.interaction.pause();
     }).catch(err=>{d.failed=true;console.warn('Optional encounter setup fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional encounter scene unavailable; source result unchanged',err);
    if(finalEncounter)closeFinalEncounter();else {abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickFinalEncounter(dt){
  const d=finalEncounter;if(!d)return;let settle=d.failed;
  if(d.nonlethal){
    const valid=()=>finalEncounter===d&&d.settlement.token===runToken&&missionIdx===17&&run.phaseIdx===2&&!run.finished&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase&&canStartNonlethalFinale(previewSearch,missionIdx,run.phaseIdx,runToken,m18SourceReceipts,d.phase);
    if(!valid()){closeFinalEncounter();return;}
    let ready=false,ticket=null;
    try{
      if(state==='playing'){if(d.failed)ready=true;else{input.poll(dt);const c=m18WalkInput(input);if(c.pause)openPause();else if(d.interaction){ticket=d.interaction.tick(dt,c,runToken);ready=!!ticket?.settle;}else if(c.skip)ready=true;}}
      if(!ready){const s=d.interaction?.status;d.caption.textContent='THE LAST ROAD · HARMONIC SOVEREIGN';d.objective.textContent=s?.objective||'Preparing Wayfinder resonance…';d.marks.textContent=s?s.locked+'/3 CHANNELS · '+(s.locked===3&&['epilogue','departure','complete'].includes(s.stage)?'GUARDIAN AT REST · VOICES RELEASED':s.near?'INTERACT HERE':'WALK TO MARKER')+' · '+(s.guide?'GUIDE ACTIVE':qaMissionSelect?'QA RUN TEMPORARY':'RESULT NOT YET EARNED'):(qaMissionSelect?'QA run temporary · loading':'Result not yet earned · loading');
        d.controls.textContent=input.isTouch?'MOVE / ROTATE · DRAG VIEW · INTERACT · GUIDE / ALIGN · BOSS PATH':'WASD walk / A,D align · drag view · E interact · Q guide/align · Shift boss path';
        d.panel.style.display=state==='playing'?'':'none';if(d.interaction){d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();}else d.view.pose({stage:'resonance'},camera.aspect,true);
        renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);}
    }catch(e){console.warn('M18 resonance route fallback',e);d.failed=true;if(state==='playing')ready=true;}
    if(ready&&valid()){
      let resolved=false;try{resolved=!d.failed&&!!d.interaction?.consumeResolution(ticket,runToken);}catch(err){console.warn('M18 resolution verification fallback',err);}
      closeFinalEncounter();groundHandoffGuard=true;
      if(resolved){run.m18NonlethalResolved=true;completePhase();}else startStockBoss(d.phase);
    }return;
  }
  if(d.physicalFinale){
    const valid=()=>finalEncounter===d&&d.settlement.token===runToken&&missionIdx===17&&run.phaseIdx===2&&run.finished;
    if(!valid()){closeFinalEncounter();return;}
    let ready=false;
    try{
      if(state==='playing'){if(d.failed)ready=true;else{input.poll(dt);const c=m18WalkInput(input);if(c.pause)openPause();else if(d.interaction)ready=!!d.interaction.tick(dt,c,runToken)?.settle;else if(c.skip)ready=true;}}
      if(!ready){const s=d.interaction?.status;d.caption.textContent='THE LAST ROAD · WAYFINDER RELEASE';d.objective.textContent=s?.objective||'Preparing optional Wayfinder route…';d.marks.textContent=s?s.locked+'/3 CHANNELS · '+(s.near?'INTERACT HERE':'WALK TO MARKER')+' · '+(s.guide?'GUIDE ACTIVE':qaMissionSelect?'QA RESULT TEMPORARY':'ORIGINAL RESULT SAVED'):(qaMissionSelect?'QA result temporary · optional route loading':'Original result saved · optional route loading');
        d.controls.textContent=input.isTouch?'MOVE / ROTATE · DRAG VIEW · INTERACT · GUIDE / ALIGN · SKIP':'WASD walk / A,D align · drag view · E interact · Q guide/align · Shift skip';
        d.panel.style.display=state==='playing'?'':'none';if(d.interaction){d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();}else d.view.pose({stage:'resonance'},camera.aspect,true);
        renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);}
    }catch(e){console.warn('Optional Wayfinder route fallback',e);d.failed=true;if(state==='playing')ready=true;}
    if(ready&&valid())settleFinalEncounter();return;
  }
  try{
    if(d.escapeMode){
      if(d.settlement.token!==runToken||missionIdx!==16||run.phaseIdx!==3||!run.finished){closeFinalEncounter();return;}
      if(!settle&&state==='playing'){
        input.poll(dt);const c=translateM17EscapeInput(input);
        if(c.pause)openPause();
        else if(d.controller?.tick(dt,c)?.settle)settle=true;
      }
      if(!settle){
        const s=d.controller.snapshot();
        d.caption.textContent=s.stage==='transition'?'CHAPTER TRANSITION · M18 READY':'VALE PRIME · EVACUATION ROUTE';
        d.objective.textContent=s.awaitNeutral?'Release controls to continue':s.objective;
        d.marks.textContent=s.stage==='transition'?(qaMissionSelect?'M17 → M18: THE LAST ROAD · QA RESULT TEMPORARY':'M17 → M18: THE LAST ROAD · ORIGINAL RESULT SAVED'):'RELAYS '+s.clearedCount+'/'+s.totalRelays+' · '+Math.round(s.deckProgress*100)+'% TO EXIT'+(s.sprintLatched?' · SPRINT ON':'')+(s.notice?' · '+s.notice:'');
        d.controls.textContent=input.isTouch?'Stick walk · Drag look · INTERACT · REROUTE · SPRINT · SKIP':'WASD walk · Look orbit · E/Enter interact · Q reroute · Ctrl sprint · Shift skip';
        d.panel.style.display=state==='playing'?'':'none';
        d.view.pose(s,camera.aspect,dt,s.moving,motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
      }
      if(settle)settleFinalEncounter();
      return;
    }
    if(!settle&&state==='playing'){
      input.poll(dt);const c=finalEncounterInput(input);
      if(c.pause)openPause();else if(d.interaction){if(d.interaction.tick(dt,c)?.settle)settle=true;}else if(c.skip)settle=true;
    }
    if(!settle){
      const status=d.mounted?.controller.status(),s=status?.snapshot;
      if(d.mission==='M18'){
        d.caption.textContent='THE LAST ROAD · AFTER THE WARDEN';
        d.objective.textContent=!s?'Preparing optional final story scene…':d.interaction?.awaitNeutral||d.interaction?.departure?'Release controls to continue':s.stage==='resonance'?'Align '+FINALE_CHANNELS[d.interaction.selected]+' channel · '+status.hints[d.interaction.selected].text:s.stage==='release'?'Confirm to release the voices':s.stage==='epilogue'?'Confirm to see the paper glider, or jump to skip':s.stage==='departure'?'Confirm to depart beyond the known sky':'All roads open';
        d.marks.textContent=s?s.channels.locked.filter(Boolean).length+'/3 CHANNELS · ORIGINAL CAMPAIGN RESULT SAVED':'Source result saved · optional scene loading';
        d.controls.textContent=input.isTouch?'Stick rotate · ASSIST · CONFIRM · NEXT / SKIP · SKIP SCENE':'A/D rotate · Q assist · E/Enter confirm · Space next/skip glider · Shift skip';
      }else{
      d.caption.textContent=d.mission==='M07'?'HOLLOW GATE · RESONANCE':'VALE PRIME · EXTRACTION SIGNAL';
      d.objective.textContent=!s?'Preparing optional encounter…':d.interaction?.awaitNeutral||d.interaction?.departure?'Release controls to continue':s.stage==='gate-open'?'Gate open. Confirm departure.':s.stage==='escape'&&s.route===FINAL_ROUTE.length-1?'Confirm extraction at final verified ledge.':status.hint.text;
      d.marks.textContent=!s?'Source result saved · optional scene loading':d.mission==='M07'?s.puzzle.locked.filter(Boolean).length+'/3 RINGS LOCKED · '+(status.hint.ring||'GATE'):'CORE '+s.core.filter(Boolean).length+'/3 · LEDGE '+(s.route+1)+'/'+FINAL_ROUTE.length+' · RESCUE '+Object.values(s.rescued).filter(v=>v==='rescued').length;
      d.controls.textContent=d.mission==='M07'?(input.isTouch?'Stick rotate · ASSIST · CONFIRM · NEXT RING · SKIP SCENE':'A/D rotate · Q assist · E/Enter confirm · Space next ring · Shift skip'):(input.isTouch?'3D route markers, not walking · ASSIST reroute · CONFIRM advance · RESCUE · SKIP':'3D route markers, not walking · Q assist/reroute · E/Enter advance · Space rescue · Shift skip');
      }
      d.panel.style.display=state==='playing'?'':'none';
      d.view.pose(s||{stage:'stabilize',route:0},camera.aspect,motionReduced());renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional final encounter runtime fallback',err);settle=true;}
  if(settle)settleFinalEncounter();
}
function clearBikeTrial(){
  if(!bikeTrial)return;
  const d=bikeTrial;bikeTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional bike cleanup',err);}};
  safe(()=>d.adapter.close());safe(()=>d.view.dispose());safe(()=>d.panel.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(()=>document.body.classList.remove('inM08Hoverbike'));safe(clearDockInput);
}
function enterBikeTrial(opts,ph){
  const gate=m08Gate(previewSearch,missionIdx,run.phaseIdx,ph,bikeSourceRecord,runToken);
  if(!gate)return false;
  const hoverbike=m08HoverbikeEnabled(previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin);
  if(hoverbike&&(run.finished||missionIdx!==7||run.phaseIdx!==2||ph.label!=='NOCTURNE BREAKOUT'))return false;
  let view,panel,adapter,labels=[];
  try{
    view=makeM08View();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',hoverbike?'Optional Meridian hoverbike and Kestrel boarding sequence':'Optional Meridian bike sequence');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'THROTTLE',aim:hoverbike?'BRAKE TOG':'BRAKE',heavy:'DRIFT',lock:'LEFT FORK',melee:'INTERACT',jump:'RIGHT FORK',dash:'SKIP BIKE',...(hoverbike?{swap:'ASSIST'}:{})};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const loader=((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader());
    const fetchAsset=async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M08 HTTP '+r.status);return r.arrayBuffer();};
    const parseGLB=bytes=>loader.parseAsync(bytes,'');
    adapter=hoverbike?createM08HoverbikeAdapter({view,gate,human:!!humanVisualFamily,reducedMotion:motionReduced(),fetchAsset,parseGLB}):createM08Adapter({view,gate,reducedMotion:motionReduced(),fetchAsset,parseGLB});
    const runtime=hoverbike?new M08HoverbikeRuntime({adapter,token:runToken,opts}):new M08Runtime({adapter,token:runToken,opts});
    const d={view,panel,caption,objective,marks,controls,labels,adapter,runtime,opts,hoverbike,sourceToken:runToken,phase:ph,failed:false};
    bikeTrial=d;document.body.classList.add('inDockTrial');if(hoverbike)document.body.classList.add('inM08Hoverbike');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    adapter.mount().then(result=>{if(bikeTrial!==d||hoverbike&&(runToken!==d.sourceToken||missionIdx!==7||run.phaseIdx!==2||run.finished)){adapter.close();return;}if(!result.ok){d.failed=true;return;}if(state==='paused')runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional bike setup fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional bike unavailable; source race unchanged',err);
    if(bikeTrial)clearBikeTrial();else {try{adapter?.close();}catch{}view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickBikeTrial(dt){
  const d=bikeTrial;if(!d)return;
  const valid=()=>bikeTrial===d&&(!d.hoverbike||runToken===d.sourceToken&&missionIdx===7&&run.phaseIdx===2&&!run.finished&&d.phase?.label==='NOCTURNE BREAKOUT');
  if(!valid()){clearBikeTrial();return;}
  let handoff=d.failed&&(!d.hoverbike||state==='playing')?{opts:d.opts}:null;
  try{
    if(!handoff&&state==='playing'){
      input.poll(dt);const c=d.hoverbike?m08HoverbikeInput(input,null,d.runtime.snapshot?.stage??d.adapter.sim.state?.stage):loyaltyInput(input);
      if(c.pause)openPause();else {
        if(d.adapter.sim.reducedMotion!==motionReduced())d.runtime.setReducedMotion(motionReduced());
        handoff=d.runtime.tick(dt,c,runToken);
      }
    }
    if(!handoff){
      const s=d.runtime.snapshot??(d.adapter.state==='active'?d.adapter.sim.snapshot():null),stage=s?.stage??'loading';
      d.caption.textContent=stage==='conversation'?'MEMORY · THE PRICE OF LOYALTY':d.hoverbike?'MERIDIAN · HOVERBIKE & DOCK THREE':'MERIDIAN · BIKE BREAKOUT';
      if(d.hoverbike){
        d.objective.textContent=stage==='loading'?'Preparing hoverbike & Kestrel at Dock Three…':s?.awaitNeutral?'Release controls to continue':stage==='conversation'?(s.currentBeat?.speaker||'')+' · '+(s.currentBeat?.line||''):stage==='bike_route'?(s.bark||'Ride the orbital skyway · pick Left (Boost) or Right (Skyway)'):stage==='bike_parked'?(s.bark?.includes('No safe step')?s.bark:'Parked at Dock Three · choose left/right and INTERACT'):stage==='walk_ramp'?(s.nearBoard?'At the Kestrel access point · INTERACT to board':'Walk around the parked bike to the Kestrel access marker'):stage==='dawn_departure'?'Throttle to depart · steer left/right through the dawn corridor':stage==='source_flight_handoff'?'Returning to Nocturne Breakout':'Preparing source race';
        d.marks.textContent=s?.bike?`SPEED ${Math.round(s.bike.speed)} m/s · ${Math.round(s.bike.progress)}/${Math.round(s.bike.trackLength)}m · ${s.bike.branchPassed?s.bike.branchPassed.toUpperCase()+' LANE':'FORK AHEAD'}${s.bike.boosting?' · BOOST':''}${s.assistEnabled?' · ASSIST ON':''} · RETRIES ${s.recoveries}`:'OPTIONAL · no additional source reward';
        d.controls.textContent=input.isTouch?(stage==='dawn_departure'?'THROTTLE · stick steer · BRAKE · SKIP':'Stick move/steer · THROTTLE · BRAKE · DRIFT · FORKS · ASSIST · INTERACT · SKIP'):(stage==='dawn_departure'?'W/A/D accelerate/steer · S brake · gamepad right-stick pitch · Shift skip':'WASD / Arrows move/steer · F drift · R assist · Q left / Space right · E interact · Shift skip · P pause');
      }else{
        d.objective.textContent=stage==='loading'?'Preparing optional bike route…':s?.awaitNeutral?'Release controls to continue':stage==='conversation'?(s.currentBeat?.speaker||'')+' · '+(s.currentBeat?.line||''):stage==='bike_route'?'Ride the marked road and choose a fork':stage==='bike_parked'?'Interact to dismount on the marked deck':stage==='walk_ramp'?'Move the boarding marker to the cockpit · interact':stage==='dawn_departure'?'Throttle through the dawn exit':stage==='source_flight_handoff'?'Back to the original Nocturne race':'Preparing source race';
        d.marks.textContent=s?.bike?'SPEED '+Math.round(s.bike.speed)+'   CHECKPOINT '+s.bike.checkpoint+'   '+(s.bike.branchPassed||'FORK AHEAD')+'   RETRIES '+s.recoveries:'OPTIONAL · no additional source reward';
        d.controls.textContent=input.isTouch?'Stick steer / boarding cursor · THROTTLE · BRAKE · DRIFT · FORKS · INTERACT · SKIP':'WASD steer / boarding cursor · fire throttle · aim brake · F drift · Q left / Space right · E interact · Shift skip';
      }
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional bike runtime fallback',err);if(d.hoverbike){d.failed=true;if(state==='playing')handoff={opts:d.opts};}else handoff={opts:d.opts};}
  if(handoff&&valid()){clearBikeTrial();launchCourse(false,handoff.opts,false,true);}
}
function clearCarTrial(){
  if(!carTrial)return;
  const d=carTrial;carTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional car cleanup',err);}};
  safe(()=>d.adapter.stop('source race handoff'));safe(()=>d.view.dispose());safe(()=>d.panel.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
// ---------------- Grid Overdrive: opt-in open-world district --------------------
let gridTrial=null;
function clearGridTrial(){
  if(!gridTrial)return;
  const d=gridTrial;gridTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Grid Overdrive cleanup',err);}};
  safe(()=>d.view.dispose());safe(()=>d.panel.remove());safe(()=>d.radar?.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{const sp=button.querySelector('span');if(sp)sp.textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
  if(typeof input!=='undefined')input.ctrlCtx='combat';
  if(typeof applyControlContextDom==='function')applyControlContextDom('combat',document);
  const restart=document.getElementById('gridRestart');safe(()=>restart?.remove());
}
// Bounded-concurrency authored chapter prop loader (flyby, capital skyline, landmark).
let chapterPropsGroup=null,chapterPropsToken=0,chapterPropsAbort=null;
function clearChapterProps(){
  chapterPropsToken++;
  if(chapterPropsAbort){try{chapterPropsAbort.abort();}catch(_){/* ignore */}chapterPropsAbort=null;}
  if(chapterPropsGroup){disposeProp(chapterPropsGroup);chapterPropsGroup=null;}
}
function loadChapterProps(idx){
  if(typeof scene==='undefined'||!scene||typeof propsForChapter!=='function'||typeof GLTFLoader!=='function')return;
  clearChapterProps();
  const tok=chapterPropsToken,abort=new AbortController();chapterPropsAbort=abort;
  const loader=new GLTFLoader();
  if(typeof MeshoptDecoder!=='undefined')loader.setMeshoptDecoder?.(MeshoptDecoder);
  const grp=new T.Group();grp.name='ChapterWorldProps:M'+String(idx+1).padStart(2,'0');
  const keys=propsForChapter(idx);
  const items=keys.map((key,slot)=>({
    key,
    required:false,
    load:()=>loadWorldProp(key,loader,'./').then((obj)=>{if(!obj)throw new Error('prop load returned null');return {key,slot,obj};}),
  }));
  preloadLevelAssets(items,{maxConcurrent:3,timeoutMs:12000,retries:1,signal:abort.signal}).then((res)=>{
    if(tok!==chapterPropsToken||abort.signal.aborted||!scene){res.loaded.forEach((v)=>disposeProp(v?.obj));return;}
    let mounted=0;
    for(const {key,slot,obj} of res.loaded.values()){
      if(slot===0){obj.position.set(62,36,-48);obj.userData.propRole='flyby';}
      else if(slot===1){obj.position.set(-140,86,-220);obj.rotation.y=0.55;obj.userData.propRole='skyline';}
      else{
        const gx=34,gz=-26,gy=(typeof world!=='undefined'&&world?.groundHeight)?world.groundHeight(gx,gz,0):0;
        obj.position.set(gx,Number.isFinite(gy)?gy:0,gz);obj.userData.propRole='landmark';
      }
      obj.name=`AuthoredProp:${key}`;
      if(safeAttach(grp,obj).ok)mounted++;
    }
    if(mounted>0){chapterPropsGroup=grp;scene.add(grp);}
  }).catch((err)=>{console.warn('[chapterProps]',err);});
}
function gridInputSnapshot(){
  const actions=new Set();
  if(input.fireHeld||input.pressed.has('fire'))actions.add('fire');
  if(input.aimHeld)actions.add('aim');
  for(const a of ['jump','dash','lock','melee','heavy','swap'])if(input.pressed.has(a))actions.add(a);
  return {moveX:input.moveX,moveY:input.moveY,actions};
}
function enterGridTrial(){
  if(!gridOverdriveEnabled)return false;
  clearCarTrial();clearBikeTrial();clearGridTrial();
  const session=new GridSession({reducedMotion:gridMotionReduced()});
  const view=buildGridWorld(session,{accent:0x00e5ff});
  const panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Grid Overdrive open world');
  const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
  panel.append(caption,objective,marks,controls);document.body.append(panel);
  const radar=document.createElement('canvas');radar.id='gridRadar';radar.width=128;radar.height=128;radar.setAttribute('aria-label','District radar minimap');
  document.body.append(radar);
  const roles=['fire','aim','jump','dash','lock','melee','heavy','swap'];
  const labels=[];
  const safe2=f=>{try{f();}catch(err){console.warn('Grid Overdrive label',err);}};
  gridTrial={session,view,panel,radar,caption,objective,marks,controls,labels,lastZone:'explore',lastState:'running'};
  gridTrial.applyLabels=()=>{
    const scheme=schemeForZone(session.zone);
    const ctx=resolveControlContext({gridZone:session.zone});
    input.ctrlCtx=ctx.id;
    applyControlContextDom(ctx,document,{updateButtons:false});
    for(const role of roles){
      for(const el of document.querySelectorAll(`#touchUI button[data-btn="${role}"]`)){
        if(!labels.some(l=>l[0]===el))labels.push([el,el.querySelector('span')?.textContent??'',el.getAttribute('aria-label')??'']);
        const text=scheme.buttons[role]??'—';
        safe2(()=>{const sp=el.querySelector('span');if(sp)sp.textContent=text;el.setAttribute('aria-label',text);});
      }
    }
  };
  gridTrial.applyLabels();
  state='playing';
  showScreen(null);
  $('hud')?.classList.remove('hidden');
  updateTouchVisibility();
  document.body.classList.add('inDockTrial');
  audio.sfx('ui');
  return true;
}
function tickGridTrial(dt){
  const d=gridTrial;if(!d)return;
  const s=d.session;
  if(state==='playing'){
    input.poll(dt);
    if(input.pressed.has('pause')){openPause();return;}
  }
  const snap=state==='playing'?s.step(dt,gridInputSnapshot()):s.snapshot();
  if(s.zone!==d.lastZone){d.lastZone=s.zone;d.applyLabels();audio.sfx('ui');}
  d.view.applyZone(s.zone);
  d.view.sync(snap,state==='playing'?dt:0);
  d.view.frame(snap);
  if(d.radar)d.radar.style.display=state==='playing'?'':'none';
  if(state!=='playing'){d.panel.style.display='none';renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);return;}
  d.panel.style.display='';
  drawGridRadar(d.radar,s,snap);
  if(s.state==='running'){
    d.lastState='running';
    d.caption.textContent=snap.label;
    d.objective.textContent=snap.hint;
    const bits=[];
    if(snap.zone==='race')bits.push(`POS ${snap.rank}/3`,`LAP ${snap.lap}/${s.laps}`,`GATE ${snap.gate}/4`,`${snap.speed.toFixed(0)} U/S`,snap.boostActive?'BOOST!':`${snap.raceTime.toFixed(1)}s`);
    else if(snap.zone==='combat')bits.push(`WAVE ${snap.wave}/3`,`HP ${Math.max(0,snap.hp).toFixed(0)}`,`DRONES ${snap.enemies}`);
    else if(snap.zone==='side')bits.push(`CARGO ${s.cargo?.delivered??0}/2`,`${Math.max(0,snap.sideTimer).toFixed(0)}s`);
    else bits.push(`SHARDS ${snap.shardsLeft}`,`SCORE ${snap.score}`);
    d.marks.textContent=bits.join('  ·  ');
    d.controls.textContent=(snap.prompt||'')+(snap.prompt?'  ·  ':'')+(input.device==='touch'?'Touch stick adapts per mode':'WASD move · Esc pause');
  }else if(d.lastState!==s.state){
    d.lastState=s.state;
    d.caption.textContent=s.state==='complete'?'GRID CLEARED':'RUN FAILED';
    d.objective.textContent=s.state==='complete'?`All districts complete — score ${s.score}.`:'The grid consumed this run.';
    d.marks.textContent='Press RE-ENTER THE GRID for a fresh run.';
    document.getElementById('gridRestart')?.remove();
    const restartBtn=document.createElement('button');
    restartBtn.id='gridRestart';restartBtn.className='menuBtn';restartBtn.innerHTML='<b>↻</b>RE-ENTER THE GRID';
    restartBtn.onclick=()=>{audio.sfx('ui');clearGridTrial();enterGridTrial();};
    const titleScreenEl=$('titleScreen');
    titleScreenEl?.querySelector('.menuList')?.append(restartBtn);
    state='title';
    showScreen(titleScreenEl);
    updateTouchVisibility();
  }
  d.panel.style.display=state==='playing'?'':'none';
  d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();
  renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
}
function enterCarTrial(opts,ph){
  const gate=carGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);
  if(!gate)return false;
  let view,panel,adapter,labels=[];
  try{
    const native=nativeCarRaceEnabled(previewSearch);view=makeCarView();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',native?'Crystal Grand Prix four-wheel scout race':'Optional Crystal Grand Prix grav-car approach');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'THROTTLE',aim:'BRAKE',heavy:'DRIFT',lock:'LEFT LANE',melee:'—',jump:'RIGHT LANE',dash:'SKIP CAR'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={view,panel,caption,objective,marks,controls,labels,adapter:null,runtime:null,opts,phase:ph,native,failed:false,leased:false,sourceToken:runToken};
    adapter=createCarAdapter({view,reducedMotion:motionReduced(),claimExclusive:request=>{
      if(carTrial!==d||d.leased||runToken!==d.sourceToken||missionIdx!==12||run.phaseIdx!==0||!request.noLegacyRewards||request.source.label!=='CRYSTAL GRAND PRIX')throw Error('M13 optional scene ownership declined');
      d.leased=true;return{release(){d.leased=false;}};
    }});
    d.adapter=adapter;d.runtime=new CarRuntime({adapter,token:runToken,opts,search:previewSearch,phase:ph});carTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    adapter.start(gate,{timeoutMs:8000,loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),fetchAsset:carFetch(async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M13 HTTP '+r.status);return r.arrayBuffer();})}).then(result=>{
      if(carTrial!==d){adapter.stop('stale mount');return;}if(!result.active){d.failed=true;return;}if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional car setup fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional car unavailable; source race unchanged',err);
    if(carTrial)clearCarTrial();else {try{adapter?.stop('setup fault');}catch{}view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickCarTrial(dt){
  const d=carTrial;if(!d)return;const valid=()=>carTrial===d&&missionIdx===12&&run.phaseIdx===0&&!run.finished&&runToken===d.sourceToken&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;if(!valid()){clearCarTrial();return;}let handoff=d.failed&&state==='playing'?{opts:d.opts}:null;
  try{
    if(!handoff&&state==='playing'){
      input.poll(dt);const c=carInput(input,d.native);
      if(c.pause)openPause();else {
        if(d.adapter.reducedMotion!==motionReduced())d.runtime.setReducedMotion(motionReduced());
        handoff=d.runtime.tick(dt,c,runToken);
      }
    }
    if(!handoff){
      const s=d.runtime.snapshot??(d.adapter.active?d.adapter.snapshot():null),car=s?.car;
      d.caption.textContent=d.native?'CRYSTAL GRAND PRIX · FOUR-WHEEL SURVEY RACE':'CRYSTAL GRAND PRIX · GRAV-CAR APPROACH';
      d.objective.textContent=!car?'Preparing optional grav-car route…':d.adapter.neutralRequired?'Release controls to continue':car.state==='recovering'?'Recovering at verified road checkpoint':car.state==='complete'?(d.native?'Scout race complete · release to reach the chart':'Original flight race follows'):(d.native?'Pass scouts or use the slower safe lane · cross all four gates':'Follow the marked orbital S-bend and lane');
      d.marks.textContent=car?'SPEED '+Math.round(car.speed)+'   CHECKPOINT '+car.checkpoint+'   '+Math.round(car.progress)+' / '+Math.round(car.trackLength)+'m   RETRIES '+car.recoveries+(d.native&&s.race?' · P'+s.race.place+'/4 · '+Math.round(car.elapsed)+'s':''):'OPTIONAL · no additional source reward';
      d.controls.textContent=d.native?(input.isTouch?'Stick steer/drive · THROTTLE · BRAKE · DRIFT · drag camera · LANES · SKIP':'W/S throttle/brake · A/D steer · fire/aim · F drift · Q left / Space right · look camera · Shift skip'):(input.isTouch?'Stick steer · THROTTLE · BRAKE · DRIFT · LANES · SKIP':'A/D steer · fire throttle · aim brake · F drift · Q left / Space right · Shift skip');
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional car runtime fallback',err);d.failed=true;if(state==='playing')handoff={opts:d.opts};}
  if(handoff&&valid()){
    let completed=false;const receipt=handoff.receipt;
    try{completed=!!(d.native&&consumeNativeCarReceipt(receipt,d.adapter,d.phase,d.sourceToken));}catch{}
    clearCarTrial();
    if(completed){run.score+=receipt.score;elapsed+=receipt.elapsed;audio.setMood(MISSIONS[missionIdx].district);groundHandoffGuard=true;completePhase();}
    else launchCourse(false,handoff.opts??d.opts,false,true);
  }
}
function clearMasswrightTrial(){
  if(!masswrightTrial)return;
  const d=masswrightTrial;masswrightTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional rock trial cleanup',err);}};
  safe(()=>d.adapter.stop('source boss handoff'));safe(()=>d.view.dispose());safe(()=>d.panel.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterMasswrightTrial(ph){
  if(skipSeparateHumanActor(humanVisualFamily,heroModel))return false;
  const gate=m11Gate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,masswrightSourceReceipt,run.finished);
  if(!gate||masswrightUsedToken===runToken)return false;
  masswrightUsedToken=runToken;
  let view,panel,adapter,labels=[];
  try{
    view=makeMasswrightView();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',gate.resolution?'Optional M11 physical anchor resolution':'Optional Masswright rock traversal');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'SKIP TRIAL',aim:'—',heavy:'—',lock:'SELECT LEDGE',melee:'INTERACT',jump:'HOP',dash:'JET CORRECT'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={view,panel,caption,objective,marks,controls,labels,adapter:null,runtime:null,phase:ph,failed:false,leased:false,sourceToken:runToken,resolution:!!gate.resolution};
    adapter=createMasswrightAdapter({view,reducedMotion:motionReduced(),claimExclusive:request=>{
      if(masswrightTrial!==d||d.leased||runToken!==d.sourceToken||missionIdx!==10||run.phaseIdx!==1||!request.noLegacyRewards||!request.ownsPlayerVisual||request.sourcePhase!=='M11.P01')throw Error('M11 optional scene ownership declined');
      d.leased=true;return{release(){d.leased=false;}};
    }});
    d.adapter=adapter;d.runtime=new MasswrightRuntime({adapter,token:runToken,phase:ph,resolution:d.resolution});masswrightTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    adapter.start(gate,{search:previewSearch,human:humanVisualFamily,timeoutMs:8000,loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M11 HTTP '+r.status);return r.arrayBuffer();}}).then(result=>{
      if(masswrightTrial!==d||(d.resolution&&(runToken!==d.sourceToken||missionIdx!==10||run.phaseIdx!==1||run.finished||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase))){adapter.stop('stale mount');return;}if(!result.active){d.failed=true;return;}if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional rock trial setup fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional rock trial unavailable; source boss unchanged',err);
    if(masswrightTrial)clearMasswrightTrial();else {try{adapter?.stop('setup fault');}catch{}view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickMasswrightTrial(dt){
  const d=masswrightTrial;if(!d)return;
  const valid=()=>masswrightTrial===d&&missionIdx===10&&run.phaseIdx===1&&runToken===d.sourceToken&&!run.finished&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
  if(d.resolution&&!valid()){clearMasswrightTrial();return;}
  let handoff=d.failed&&(!d.resolution||state==='playing')?{phase:d.phase}:null;
  try{
    if(!handoff&&state==='playing'){
      input.poll(dt);const c=masswrightInput(input);
      if(c.pause)openPause();else {
        if(d.adapter.reducedMotion!==motionReduced())d.runtime.setReducedMotion(motionReduced());
        handoff=d.runtime.tick(dt,c,runToken);
        if(d.resolution){const lines=d.runtime.drainDialogue();if(lines.length){d.lastLine=lines.map(x=>x.join(': ')).join(' · ');for(const [speaker,line] of lines)radio(speaker,line,3.4,{priority:2});}updateRadio(dt);}
      }
    }
    if(!handoff){
      const s=d.runtime.snapshot??(d.adapter.active?d.adapter.snapshot():null),core=s?.core;
      d.caption.textContent='MASSWRIGHT · GRAVITY STONES';
      d.objective.textContent=!core?'Preparing optional rock route…':d.resolution?(core.completed?'Release controls to finish the original phase':core.state==='recovering'?'Returning to the last active anchor':core.state==='airborne'?'Guide the suit drift · jet correct once':core.current===3?(core.guardianDialogue<2?'Approach Masswright · hear his warning':!core.thirdRelay?'Reconnect the third relay':'Confirm the broadcast and depart'):core.current>0&&!core.activated.includes(core.current)?(core.scanned.includes(core.current)?'Confirm the relay alignment':'Approach and inspect the relay'):core.current>0&&core.selected>core.current&&!core.fieldOpen?'Gravity field shifting · wait for the open window':'Field route open · select or hop') :core.completed?'Original Warden encounter follows':core.state==='airborne'?'Follow the authored hop; jet correct if needed':'Select adjacent ledge · hop · activate relay';
      d.marks.textContent=core?'LEDGE '+(core.current+1)+' / 4   RETRIES '+core.recoveries+(d.resolution?' · RELAYS '+(core.activated.length+Number(core.thirdRelay))+'/3 · '+(d.lastLine||''):''):'OPTIONAL · no additional source reward';
      d.controls.textContent=input.isTouch?'Stick · SELECT LEDGE · HOP · JET CORRECT · INTERACT · SKIP':'WASD move · Q select · Space hop · Shift jet · E interact · fire skip';
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional rock trial runtime fallback',err);if(d.resolution){d.failed=true;if(state==='playing')handoff={phase:d.phase};}else handoff={phase:d.phase};}
  if(handoff&&(!d.resolution||valid())){
    let resolved=false;try{resolved=d.resolution&&claimMasswrightResolution(d.runtime,handoff,d.phase,d.sourceToken);}catch(err){console.warn('M11 receipt rejected',err);}
    clearMasswrightTrial();groundHandoffGuard=true;
    if(resolved)completePhase();else startStockBoss(d.phase);
  }
}
function clearShelterTrial(){
  if(!shelterTrial)return;const d=shelterTrial;shelterTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional survey cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.view.dispose(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterShelterTrial(ph){
  const physicalGate=m06WalkGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,shelterSourceReceipt,run.finished);
  const gate=physicalGate||shelterGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,shelterSourceReceipt,run.finished);
  const physicalM06=!!physicalGate,physicalM12=gate?.mission==='M12'&&enabledRuntimeFlag('m12Physical',previewSearch),physical=physicalM06||physicalM12;
  const peaceful=physicalM12&&enabledRuntimeFlag('m12PeacefulFarewell',previewSearch);
  // Separate physical actors cannot replace a user-provided avatar.
  if(physical&&(heroModel.skinUpdate||heroModel.removeSkin))return false;
  if(!gate||shelterUsedToken===runToken||shelterTrial)return false;shelterUsedToken=runToken;
  let view,panel,labels=[],abort;
  try{
    const sharedEnv=typeof scene!=='undefined'?scene.environment:null;
    view=physicalM06?makeM06WalkView(sharedEnv):makeShelterView(gate.mission,sharedEnv);abort=new AbortController();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',physicalM06?'Optional physical shelter guide':physicalM12?'Optional M12 physical water restoration':'Optional '+gate.mission+' discrete survey');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names=physicalM06?{fire:'—',aim:'—',heavy:'—',lock:'GUIDE ASSIST',melee:'INTERACT',jump:'—',dash:'SKIP GUIDE'}:physicalM12?{fire:'—',aim:'—',heavy:'—',lock:'—',melee:'OPERATE',jump:'—',dash:'SKIP'}:{fire:'—',aim:'—',heavy:'—',lock:'SELECT ROUTE',melee:'INTERACT',jump:'MOVE MARKER',dash:'SKIP SURVEY'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={view,panel,caption,objective,marks,controls,labels,abort,phase:ph,mission:gate.mission,sourceToken:runToken,mounted:null,runtime:null,failed:false,physical,physicalM06,physicalM12,peaceful,residentRescue:!!gate.rescue};shelterTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    const opts={gate,view,signal:abort.signal,loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Survey HTTP '+r.status);return r.arrayBuffer();},human:humanVisualFamily,reducedMotion:motionReduced(),onError:err=>{d.failed=true;console.warn('Optional survey fallback',err);}};
    const work=physicalM06?mountM06Walk(opts):physicalM12?(peaceful?mountM12PeacefulFarewell:mountM12Physical)({...opts,sourcePhase:ph,token:d.sourceToken,mountShelter,bindActor:bindShelterActor,bindings:SHELTER_BINDINGS}):mountShelter(opts);
    work.then(mounted=>{
      if(shelterTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||(physical&&(run.finished||missionIdx!==(physicalM06?5:11)||run.phaseIdx!==1||MISSIONS[missionIdx].phases[run.phaseIdx]!==ph))){mounted.detach?.();return;}
      if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=physical?mounted.runtime:new ShelterInteraction(d.mission,mounted.controller,d.sourceToken,ph);if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional survey setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional survey unavailable; original objective remains',err);if(shelterTrial)clearShelterTrial();else{abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function tickShelterTrial(dt){
  const d=shelterTrial;if(!d)return;
  if(d.physicalM06){
    // Late callbacks and phase/run changes cannot start a new source rescue.
    const current=()=>shelterTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===5&&run.phaseIdx===1&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
    if(!current()){clearShelterTrial();return;}
    let reason=null,receipt=null;
    try{
      if(state==='playing'){if(d.failed)reason='optional physical rescue load fallback';else{input.poll(dt);const c=m06WalkInput(input);if(c.pause)openPause();else if(d.runtime){const h=d.runtime.tick(dt,c,runToken);if(h){receipt=h;reason=h.phase===d.phase&&h.currencyDelta===0?(h.reason||'optional rescue return'):'optional invalid handoff fallback';}}else if(c.skip)reason='pending physical rescue bypass';}}
      if(!reason){const st=d.runtime?.status;d.caption.textContent='UNDERBELLY · ESCORT TO SAFETY';d.objective.textContent=!st?'Preparing shelter route…':d.runtime.awaitNeutral?'Release controls to continue':st.label;
        d.marks.textContent=st?'GUIDED '+st.count+' / 3 · '+(st.assist?'ROUTE ASSIST ON':'MANUAL WALK'):(d.residentRescue?'RESIDENT EVACUATION · original source result':'OPTIONAL · original rescue follows');
        d.controls.textContent=input.isTouch?'Move · Drag to look · INTERACT · GUIDE ASSIST · SKIP':'WASD walk · mouse look · E interact · Q guide assist · Shift skip';
        d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect>0?camera.aspect:1;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);}
    }catch(err){console.warn('Optional physical rescue fallback',err);d.failed=true;if(state==='playing')reason='optional physical rescue error';}
    if(reason&&current()){let rescued=false;try{rescued=!!(d.residentRescue&&d.runtime?.consumeCompletion(receipt,runToken,d.phase));}catch(err){console.warn('M06 resident receipt rejected',err);}clearShelterTrial();groundHandoffGuard=true;if(rescued){run.rescueIdx=d.phase.points.length;completePhase();}else startStockRescue(d.phase);}else if(!current()&&shelterTrial===d)clearShelterTrial();
    return;
  }
  const currentM12=()=>shelterTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===11&&run.phaseIdx===1&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
  if(d.physicalM12&&!currentM12()){clearShelterTrial();return;}
  let handoff=d.failed&&(!d.physicalM12||state==='playing')?{phase:d.phase}:null;
  try{
    if(!handoff&&state==='playing'){input.poll(dt);const c=d.physical?m12PhysicalInput(input):finalEncounterInput(input);if(c.pause)openPause();else if(d.runtime)handoff=d.runtime.tick(dt,c,runToken);else if(c.skip)handoff={phase:d.phase};}
    if(!handoff){const p=d.runtime?.prompt,s=d.mounted?.controller.status();
      d.caption.textContent=d.peaceful&&p?.stage&&p.stage!=='restore'?'OPEN HORIZON · PEACEFUL FAREWELL':d.physical?'RING DAM · RESTORE THE WATER':d.mission==='M06'?'UNDERBELLY · SHELTER SURVEY':'RING DAM · CHANNEL SURVEY';
      d.objective.textContent=!s?'Preparing optional survey…':d.runtime.awaitNeutral?'Release controls to continue':p.label;if(d.peaceful&&p?.line)d.objective.textContent+=' · '+p.line;
      d.marks.textContent=d.physical?(p?('CHANNELS '+p.channels.filter(Boolean).length+'/3 · '+(p.operation>0?'OPENING '+Math.min(100,Math.round(p.operation/1.2*100))+'%':p.near?'OPERATE READY':'WALK '+(p.goal>p.position?'FORWARD':'BACK'))):'Preparing dam geometry…'):p?'AT '+p.pos+' · SELECT '+(p.selected??'—')+' · '+(p.action?'INTERACT READY':'MOVE MARKER'):'OPTIONAL · original objective follows';
      d.controls.textContent=d.physical?(input.isTouch?'Left stick forward/back · OPERATE · SKIP':'W/S walk forward/back · E/Enter operate · movement cancels lift · Shift skips'):input.isTouch?'Discrete route marker · SELECT ROUTE · MOVE MARKER · INTERACT · SKIP':'Q selects adjacent route · Space moves marker · E/Enter interacts · Shift skips';
      d.panel.style.display=state==='playing'?'':'none';if(d.physical&&d.mounted)d.mounted.pose(camera.aspect,motionReduced());else d.view.pose(d.mounted?.controller.root,camera.aspect,motionReduced());renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional survey runtime fallback',err);d.failed=true;if(!d.physicalM12||state==='playing')handoff={phase:d.phase};}
  if(d.physicalM12&&!currentM12()){if(shelterTrial===d)clearShelterTrial();return;}
  if(handoff){const phase=d.physicalM12?d.phase:handoff.phase;let peacefulComplete=false;try{peacefulComplete=!!(d.peaceful&&d.runtime?.consumeCompletion(handoff,runToken,phase));}catch(err){console.warn('M12 peaceful receipt rejected',err);}clearShelterTrial();groundHandoffGuard=true;if(peacefulComplete){run.m12PeacefulFarewell=true;completePhase();}else if(phase.type==='rescue')startStockRescue(phase);else startStockBoss(phase);}
}
function clearWorkshopTrial(){
  if(!workshopTrial)return;const d=workshopTrial;workshopTrial=null;const safe=f=>{try{f();}catch(err){console.warn('Optional miniature cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterM10RoverTrial(opts,ph,gate){
  if(!gate||workshopUsedToken===runToken||heroModel.skinUpdate||heroModel.removeSkin)return false;
  workshopUsedToken=runToken;let panel,labels=[],abort;
  try{
    abort=new AbortController();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional M10 physical rover evacuation');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'GUIDE',melee:'INTERACT',jump:'EXTRA PICKUP',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,phase:ph,opts,mission:'M10',sourceToken:runToken,mounted:null,runtime:null,failed:false,physical:true,roverPhysical:true};workshopTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountM10Rover({gate,opts,choices:save.choices,human:humanVisualFamily,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,signal:abort.signal,loader:new GLTFLoader(),fetchAsset:async(path,signal)=>{const n=path.split('/').at(-1);const r=await fetch(n,{signal});if(!r.ok)throw Error('Rover HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{
      if(workshopTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||run.finished||missionIdx!==9||run.phaseIdx!==0||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase){mounted.detach?.();return;}
      if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=mounted.runtime;if(state==='paused')d.runtime.pause();
    }).catch(e=>{d.failed=true;console.warn('Optional rover loading fallback',e);});return true;
  }catch(e){console.warn('Optional rover unavailable; original escort unchanged',e);if(workshopTrial)clearWorkshopTrial();else{abort?.abort();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function enterWorkshopTrial(opts,ph){
  if(missionIdx===9){const roverGate=m10RoverGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);if(roverGate)return enterM10RoverTrial(opts,ph,roverGate);}
  const physicalGate=m15CommunityGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,workshopSourceReceipt,run.finished);
  if(physicalGate&&(heroModel.skinUpdate||heroModel.removeSkin))return false;
  const physical=!!physicalGate,gate=physicalGate||workshopGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,workshopSourceReceipt,run.finished);
  if(!gate||workshopUsedToken===runToken)return false;workshopUsedToken=runToken;
  let panel,labels=[],abort;
  try{
    abort=new AbortController();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',physical?'Optional physical community workshop':'Optional '+gate.mission+' miniature planning');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);
    const dialogue=gate.recovery?document.createElement('p'):null;
    if(dialogue){dialogue.className='m15RecoveryDialogue';dialogue.setAttribute('aria-live','polite');dialogue.setAttribute('aria-atomic','true');panel.append(dialogue);}
    document.body.append(panel);
    const names=physical?{fire:'—',aim:'—',heavy:'—',lock:'GUIDE / VIEW',melee:'INTERACT',jump:'—',dash:'SKIP ROUTE'}:{fire:'—',aim:'—',heavy:'—',lock:'—',melee:'CONFIRM PLAN',jump:'—',dash:'SKIP PLAN'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,phase:ph,opts,mission:gate.mission,sourceToken:runToken,mounted:null,runtime:null,failed:false,physical,recovery:!!gate.recovery,dialogue};workshopTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    (physical?mountM15Community:mountWorkshop)({gate,opts,choices:save.choices,human:humanVisualFamily,reducedMotion:motionReduced(),signal:abort.signal,loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),fetchAsset:async(path,signal)=>{const n=path.split('/').at(-1);const r=await fetch(n,{signal});if(!r.ok)throw Error('Plan HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{if(workshopTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||physical&&(run.finished||missionIdx!==14||run.phaseIdx!==1||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase)){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=physical?mounted.runtime:new WorkshopInteraction({mounted,gate,phase:ph,opts,token:d.sourceToken});if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional miniature setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional miniature unavailable; source objective unchanged',err);if(workshopTrial)clearWorkshopTrial();else{abort?.abort();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function enterM10EvacFlight(opts,ph,receipt){
  if(heroModel.skinUpdate||heroModel.removeSkin||workshopTrial)return false;
  const gate=evacGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,receipt,qaMissionSelect,run.finished);if(!gate)return false;
  let panel,labels=[],abort=new AbortController();
  try{
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M10 airborne evacuation corridor');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'BOOST',aim:'—',heavy:'BRAKE',lock:'UPPER ROUTE',melee:'LOWER ROUTE',jump:'CONFIRM / RETRY',dash:'SKIP AIRLIFT'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,phase:ph,opts,sourceToken:runToken,mission:'M10',physical:true,roverFlight:true,runtime:null,mounted:null,failed:false,qa:qaMissionSelect};workshopTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountEvacFlight({gate,signal:abort.signal,loader:new GLTFLoader(),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Airlift HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{
      if(workshopTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||missionIdx!==9||run.phaseIdx!==0||run.finished||MISSIONS[9].phases[0]!==d.phase){mounted.detach?.();return;}
      if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=mounted.runtime;if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional airlift load fallback',err);});return true;
  }catch(err){console.warn('Optional airlift setup fallback',err);if(workshopTrial)clearWorkshopTrial();else{try{abort.abort();}catch{}try{panel?.remove();}catch{}for(const [b,text,aria] of labels)try{b.querySelector('span').textContent=text;b.setAttribute('aria-label',aria);}catch{}}return false;}
}
function tickWorkshopTrial(dt){
  const d=workshopTrial;if(!d)return;
  if(d.roverFlight){
    const valid=()=>workshopTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===9&&run.phaseIdx===0&&MISSIONS[9].phases[0]===d.phase;
    if(!valid()){clearWorkshopTrial();return;}
    if(state!=='playing'){d.panel.style.display='none';return;}
    let result=null,fallback=d.failed;
    try{
      if(!fallback){input.poll(dt);const c=evacInput(input);if(c.pause){openPause();return;}if(d.runtime)result=d.runtime.step(dt,c,runToken);else if(c.skip)fallback=true;}
      if(!result&&!fallback){const st=d.runtime?.snapshot();d.caption.textContent='A CITY ON LOAN · AIRLIFT';
        d.objective.textContent=!st?'Preparing departing freighters…':st.awaitNeutral?'Release controls':st.status==='choose'?'Choose upper or lower evacuation corridor':st.status==='retry'?st.reason+' · CONFIRM to retry':st.status==='arrival'?'All three freighters cleared. CONFIRM to continue to Shelter Alpha.':'Steer through the next ring. Keep the evacuation convoy close; avoid drifting debris.';
        d.marks.textContent=st?'CHECKPOINTS '+st.cleared+'/4 · '+st.captured+' PILOT GATES · '+Math.round(st.speed)+' m/s · ROVER TRANSFER '+st.passengers:'PREPARING AIRLIFT';
        d.controls.textContent=input.isTouch?'Stick steer · BOOST · BRAKE · UPPER / LOWER · CONFIRM · SKIP':'WASD steer · fire boost · heavy brake · Q upper/E lower · Space/Enter confirm · Shift skip';d.panel.style.display='';
        if(d.mounted&&st){const v=d.mounted.view;v.pose(st,camera.aspect);renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}
      }
    }catch(err){console.warn('Optional airlift runtime fallback',err);fallback=true;}
    if((fallback||result)&&valid()){let complete=false;try{complete=!fallback&&d.runtime.claim(result,d.phase,runToken,d.qa);}catch(err){console.warn('Optional airlift source claim rejected',err);}clearWorkshopTrial();groundHandoffGuard=true;if(complete){run.score+=M10_AIRLIFT_POINTS.length*120;completePhase();}else launchCourse(false,d.opts,false,true);}
    return;
  }
  if(d.roverPhysical){
    const valid=()=>workshopTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===9&&run.phaseIdx===0&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
    if(!valid()){clearWorkshopTrial();return;}
    let reason=null,transfer=null;
    try{
      if(state==='playing'){if(d.failed)reason='optional rover load fallback';else{input.poll(dt);const c=m10RoverInput(input);if(c.pause)openPause();else if(d.runtime){const h=d.runtime.tick(dt,c,runToken);if(h){reason=h.phase===d.phase&&h.currencyDelta===0&&h.completeSourcePhase===false?h.reason:'invalid optional rover result';if(typeof claimRoverTransfer==='function'&&enabledRuntimeFlag('m10EvacFlight',previewSearch))transfer=claimRoverTransfer(d.runtime,h,d.phase,runToken);}}else if(c.skip)reason='optional rover pending bypass';}}
      if(!reason){const s=d.runtime?.status;d.caption.textContent='A CITY ON LOAN · ROVER EVACUATION';d.objective.textContent=s?.label||'Preparing evacuation rover…';d.marks.textContent=s?'ONBOARD '+s.onboard+'/5 · TRANSFERRED '+s.transferred+' · '+(s.guide?'GUIDE ACTIVE':s.near?'STOP / INTERACT':s.speed.toFixed(1)+' m/s'):'OPTIONAL · original flight escort follows';
        d.controls.textContent=input.isTouch?'STICK drive/steer · DRAG LOOK · INTERACT · GUIDE · EXTRA · SKIP':'W/S drive/reverse · A/D steer · drag look · E interact · Q guide · Space extra · Shift skip';d.panel.style.display=state==='playing'?'':'none';
        if(d.mounted){const v=d.mounted.view;v.camera.aspect=camera.aspect;v.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}}
    }catch(e){console.warn('Optional rover runtime fallback',e);d.failed=true;if(state==='playing')reason='optional rover runtime fallback';}
    if(reason&&valid()){clearWorkshopTrial();if(!transfer||!enterM10EvacFlight(d.opts,d.phase,transfer))launchCourse(false,d.opts,false,true);}return;
  }
  if(d.physical){
    const valid=()=>workshopTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===14&&run.phaseIdx===1&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
    if(!valid()){clearWorkshopTrial();return;}
    let reason=null,recoveryComplete=false;
    try{
      if(state==='playing'){if(d.failed)reason='optional community load fallback';else{input.poll(dt);const c=m15Input(input);if(c.pause)openPause();else if(d.runtime){const h=d.runtime.tick(dt,c,runToken);const lines=d.runtime.drainEvents?.()||[];if(lines.length){if(d.recovery&&d.dialogue)d.dialogue.textContent=lines.map(ev=>ev.speaker+': '+ev.line).join('\n');else for(const ev of lines)radio(ev.speaker,ev.line,3.4,{priority:2});}if(h){recoveryComplete=d.recovery&&claimM15Recovery(d.runtime,h,d.phase,d.sourceToken);reason=recoveryComplete?'verified physical community recovery':h.phase===d.phase&&h.currencyDelta===0&&h.completeSourcePhase===false?(h.reason||'optional community handoff'):'invalid optional community result';}}else if(c.skip)reason='optional community pending bypass';}}
      if(!reason){const s=d.runtime?.status;d.caption.textContent='HOMECOMING · COMMUNITY WORKSHOP';d.objective.textContent=s?.label||'Preparing community route…';d.marks.textContent=s?(d.recovery?'COMMUNITY '+s.evidence+' / 5 · '+(s.mode==='farewell'?'WATCH GLIDER':s.mode==='repair'?'SERVICE TEST':s.mode==='inspect'?'ROTATE VIEW':s.arrived?'READY TO INTERACT':'WALK TO MARKER')+' · ':'STATION '+s.stage+' / 5 · '+(s.arrived?'READY TO INTERACT':'WALK TO MARKER')+' · ')+(s.mode==='refit'?s.option:s.assist?'GUIDE ACTIVE':'LOCAL PREVIEW') :d.recovery?'COMMUNITY RECOVERY · original rescue fallback':'OPTIONAL · original rescue follows';d.controls.textContent=input.isTouch?'MOVE · DRAG VIEW · INTERACT · GUIDE / VIEW · SKIP':'WASD move · drag view · E interact · Q guide/view · Shift skip';d.panel.style.display=state==='playing'?'':'none';
        if(d.mounted){const v=d.mounted.view;v.camera.aspect=camera.aspect;v.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}}
    }catch(e){console.warn('Optional community fallback',e);d.failed=true;if(state==='playing')reason='optional community runtime fallback';}
    if(reason&&valid()){clearWorkshopTrial();groundHandoffGuard=true;if(recoveryComplete){if(typeof noteM15CabinRecovery==='function')noteM15CabinRecovery(d.phase,d.sourceToken);completePhase();}else startStockRescue(d.phase);}return;
  }
  let handoff=d.failed?{phase:d.phase,opts:d.opts}:null;
  try{
    if(!handoff&&state==='playing'){input.poll(dt);const c=finalEncounterInput(input);if(c.pause)openPause();else if(d.runtime)handoff=d.runtime.tick(dt,c,runToken);else if(c.skip)handoff={phase:d.phase,opts:d.opts};}
    if(!handoff){const s=d.mounted?.controller.snapshot();d.caption.textContent=d.mission==='M10'?'EVACUATION · ROVER SEAT PLAN':'HOMECOMING · WORKSHOP MINIATURE';
      d.objective.textContent=!s?'Preparing optional miniature…':d.runtime.label;
      d.marks.textContent=s?'STEP '+Math.min(d.runtime.index+1,d.runtime.steps.length)+' / '+d.runtime.steps.length+' · NO SOURCE REWARD':'OPTIONAL · original source objective follows';
      d.controls.textContent=input.isTouch?'CONFIRM PLAN · SKIP PLAN · miniature, not physical driving':'E/Enter confirm planning step · Shift skip · miniature, not physical driving';
      d.panel.style.display=state==='playing'?'':'none';if(d.mounted){d.mounted.view.pose(s,camera.aspect);renderer.setRenderTarget(null);renderer.render(d.mounted.view.scene,d.mounted.view.camera);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
    }
  }catch(err){console.warn('Optional miniature runtime fallback',err);handoff={phase:d.phase,opts:d.opts};}
  if(handoff){clearWorkshopTrial();if(handoff.phase.type==='crossing')launchCourse(false,handoff.opts,false,true);else{groundHandoffGuard=true;startStockRescue(handoff.phase);}}
}
function clearM02TerraceTrial(){
  if(!m02TerraceTrial)return;const d=m02TerraceTrial;m02TerraceTrial=null;const safe=f=>{try{f();}catch(err){console.warn('Optional M02 terrace cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterM02TerraceTrial(ph){
  if(heroModel.skinUpdate||heroModel.removeSkin)return false;
  const gate=m02TerraceGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);
  const usedKey=gate?gate.sourceToken+":"+gate.phase:null;
  if(!gate||m02TerraceUsedToken===usedKey)return false;m02TerraceUsedToken=usedKey;
  let panel,labels=[],abort;
  try{
    abort=new AbortController();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',gate.quietSurvey?'Optional M02 physical quiet survey':'Optional M02 Sunstone terrace and glider route');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small'),dialogue=document.createElement('p');
    dialogue.className='m02RouteDialogue';dialogue.setAttribute('aria-live','polite');panel.append(caption,objective,marks,controls,dialogue);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'GUIDE / VIEW',melee:'INTERACT',jump:'—',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const interactBtn=document.querySelector('#touchUI .tbtn[data-btn="melee"]');
    const d={panel,caption,objective,marks,controls,dialogue,labels,interactBtn,abort,phase:ph,sourceToken:runToken,sourceIndex:run.phaseIdx,quietSurvey:!!gate.quietSurvey,mounted:null,runtime:null,failed:false,surveyReadT:null};m02TerraceTrial=d;
    if(d.quietSurvey)setObjective('SUNSTONE · QUIET SURVEY','Survey the terrace and restore the dead beacon','Walk to the marked station and interact');
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountM02Terrace({gate,search:previewSearch,human:humanVisualFamily,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,signal:abort.signal,loader:new GLTFLoader(),fetchAsset:async(path,signal)=>{const n=path.split('/').at(-1);const r=await fetch(n,{signal});if(!r.ok)throw Error('M02 terrace HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{if(m02TerraceTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||run.finished||missionIdx!==1||run.phaseIdx!==d.sourceIndex||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=mounted.runtime;if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional M02 terrace setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional M02 terrace unavailable; source reach unchanged',err);if(m02TerraceTrial)clearM02TerraceTrial();else{abort?.abort();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function tickM02TerraceTrial(dt){
  const d=m02TerraceTrial;if(!d)return;
  const valid=()=>m02TerraceTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===1&&run.phaseIdx===d.sourceIndex&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
  if(!valid()){clearM02TerraceTrial();return;}
  let reason=null,surveyComplete=false;
  try{
    if(state==='playing'){if(d.failed)reason='optional M02 terrace load fallback';else{input.poll(dt);const c=m02TerraceInput(input);if(c.pause)openPause();else if(d.surveyReadT!==null){d.surveyReadT=Math.max(0,d.surveyReadT-Math.min(.1,Math.max(0,dt)));if(d.surveyReadT===0){surveyComplete=true;reason='verified physical M02 survey';}}else if(d.runtime){const h=d.runtime.tick(dt,c,runToken);const lines=[];for(const ev of d.runtime.drainEvents()){if(ev.speaker&&ev.line)lines.push(ev.speaker+': '+ev.line);else if(ev.kind==='recover')toast('SAFE RECOVERY · CHECKPOINT',1200);}if(lines.length)d.dialogue.textContent=lines.join('\n');if(h){if(d.quietSurvey&&claimM02QuietSurvey(d.runtime,h,d.phase,d.sourceToken)){d.surveyReadT=1.8;}else reason=h.phase===d.phase&&h.currencyDelta===0&&h.completeSourcePhase===false?h.reason:'invalid optional M02 terrace result';}}else if(c.skip)reason='optional M02 terrace pending bypass';}}
    if(!reason){const s=d.runtime?.status;d.caption.textContent='EARLIER · SUNSTONE LOWER TERRACES';d.objective.textContent=d.surveyReadT!==null?'Survey report sent · returning to source route':s?.label||'Preparing Sunstone terrace route…';d.marks.textContent=d.quietSurvey?(s?'SURVEY '+s.surveyEvidence+' / 3 · SOURCE COMPLETION ONLY ON REPORT':'OPTIONAL · stock survey patrol fallback') :s?'STAGE '+s.stage.toUpperCase()+(s.prompt?' · '+s.prompt:'')+(s.repaired?' · REFOLDED':'')+(s.assist?' · GUIDE ON':'')+' · NO SOURCE REWARD':'OPTIONAL · original east beacon follows';d.controls.textContent=input.isTouch?'MOVE · DRAG VIEW · INTERACT · GUIDE / VIEW · SKIP ROUTE':'WASD/Arrows move · mouse/drag view · E/Enter interact · Q guide/view · Shift skip';if(d.interactBtn){const span=d.interactBtn.querySelector('span');const label=s?.prompt||'INTERACT';if(span&&span.textContent!==label){span.textContent=label;d.interactBtn.setAttribute('aria-label',label);}}d.panel.style.display=state==='playing'?'':'none';
      if(d.mounted){const v=d.mounted.view;v.camera.aspect=camera.aspect;v.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}}
  }catch(e){console.warn('Optional M02 terrace fallback',e);d.failed=true;if(state==='playing')reason='optional M02 terrace runtime fallback';}
  if(reason&&valid()){clearM02TerraceTrial();groundHandoffGuard=true;if(d.quietSurvey){if(surveyComplete)completePhase();else startStockWave(d.phase);}else startStockReach(d.phase);}
}
function clearM07DistributionTrial(){
  if(!m07DistributionTrial)return;const d=m07DistributionTrial;m07DistributionTrial=null;const safe=f=>{try{f();}catch(err){console.warn('Optional M07 distribution cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);safe(clearRadio);
}
function enterM07DistributionTrial(ph){
  if(heroModel.skinUpdate||heroModel.removeSkin)return false;
  const gate=m07Gate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,m07SourceReceipt,run.finished);
  if(!gate||m07UsedToken===runToken)return false;m07UsedToken=runToken;
  let panel,labels=[],abort;
  try{
    abort=new AbortController();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional M07 distribution channels and restraint');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small'),dialogue=document.createElement('p');
    dialogue.className='m07DistributionDialogue';dialogue.setAttribute('aria-live','polite');panel.append(caption,objective,marks,controls,dialogue);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'CHANNEL HINT',melee:'INTERACT',jump:'—',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const interactBtn=document.querySelector('#touchUI .tbtn[data-btn="melee"]');
    const d={gate,panel,caption,objective,marks,controls,dialogue,labels,interactBtn,abort,phase:ph,sourceToken:runToken,mounted:null,runtime:null,failed:false};m07DistributionTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountM07Distribution({gate,search:previewSearch,human:humanVisualFamily,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,signal:abort.signal,loader:new GLTFLoader(),fetchAsset:async(path,signal)=>{const n=path.split('/').at(-1);const r=await fetch(n,{signal});if(!r.ok)throw Error('M07 distribution HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{if(m07DistributionTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||run.finished||missionIdx!==6||run.phaseIdx!==1||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=mounted.runtime;if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional M07 distribution setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional M07 distribution unavailable; source boss unchanged',err);if(m07DistributionTrial)clearM07DistributionTrial();else{abort?.abort();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function tickM07DistributionTrial(dt){
  const d=m07DistributionTrial;if(!d)return;
  const valid=()=>m07DistributionTrial===d&&runToken===d.sourceToken&&!run.finished&&missionIdx===6&&run.phaseIdx===1&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
  if(!valid()){clearM07DistributionTrial();return;}
  let reason=null;
  try{
    if(state==='playing'){if(d.failed)reason='optional M07 distribution load fallback';else{input.poll(dt);const c=m07Input(input);if(c.pause)openPause();else if(d.runtime){const before=d.runtime.status.elapsed;const h=d.runtime.tick(dt,c,runToken);elapsed+=d.runtime.status.elapsed-before;const lines=[];for(const ev of d.runtime.drainEvents()){if(ev.speaker&&ev.line)lines.push(ev.speaker+': '+ev.line);else if(ev.kind==='recover')toast('SAFE RECOVERY · CHECKPOINT',1200);}if(lines.length)d.dialogue.textContent=lines.join('\n');if(h){if(h.ticket&&valid()&&acceptM07Ticket(d.gate,h.ticket,runToken)){m07ResolvedToken=runToken;clearM07DistributionTrial();completePhase();return;}reason=h.fallback?'optional M07 route bypass':'invalid optional M07 distribution result';}}else if(c.skip)reason='optional M07 distribution pending bypass';}}
    if(!reason){const s=d.runtime?.status;d.caption.textContent='THE HOLLOW GATE · DISTRIBUTION';d.objective.textContent=s?.objective||'Preparing distribution nave…';d.marks.textContent=s?'CHANNELS '+s.locks+'/3 · '+(s.hint||'PHYSICAL ACCESS'):'OPTIONAL · native sentinel fallback';d.controls.textContent=input.isTouch?'MOVE · DRAG VIEW · INTERACT · SKIP ROUTE':'WASD/Arrows move · mouse/drag view · E/Enter interact · Shift skip';if(d.interactBtn){const span=d.interactBtn.querySelector('span');const label=s?.mode==='align'?'LOCK CHANNEL':s?.locks===3?'RESTRAIN':'READ CONDUIT';if(span&&span.textContent!==label){span.textContent=label;d.interactBtn.setAttribute('aria-label',label);}}d.panel.style.display=state==='playing'?'':'none';
      if(d.mounted){const v=d.mounted.view;v.camera.aspect=camera.aspect;v.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}}
  }catch(e){console.warn('Optional M07 distribution fallback',e);d.failed=true;if(state==='playing')reason='optional M07 distribution runtime fallback';}
  if(reason&&valid()){clearM07DistributionTrial();groundHandoffGuard=true;startStockBoss(d.phase);}
}
function clearOnfootTrial(){
  if(!onfootTrial)return;const d=onfootTrial;onfootTrial=null;const safe=f=>{try{f();}catch(err){console.warn('Optional route cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.view.dispose(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  if(d.pursuit)safe(()=>document.body.classList.remove('inM05Pursuit'));
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function restoreArchiveChoiceUI(){
  if(missionIdx!==4||run.phaseIdx!==0||run.choice?.id!=='ch05_timestamp'||run.choice.resolved)return;
  show($('choiceHud'),true);for(const cm of choiceMarkers)cm.group.visible=true;
}
function enterOnfootTrial(ph){
  if(skipSeparateHumanActor(humanVisualFamily,heroModel))return false;
  const gate=onfootGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);
  if(!gate||onfootUsedToken===runToken)return false;onfootUsedToken=runToken;
  let panel,labels=[],abort,view;
  try{
    const archive=gate.missionIdx===4,hopRequested=!archive&&new URLSearchParams(gate.search).get('choirHop')==='1';abort=new AbortController();view=makeOnfootView();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',archive?'Optional M05 archive evidence route':'Optional M14 upper catwalk and lower stairs');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:archive?'PURSUE / SEAL':'LOWER / ARCHIVE',melee:archive?'QUIET / INSPECT':'UPPER / INTERACT',jump:hopRequested?'HOP':'INTERACT',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,view,phase:ph,archive,hopRequested,mission:gate.missionIdx,sourceToken:runToken,mounted:null,runtime:null,leased:false,failed:false};onfootTrial=d;
    if(archive)hideChoiceUI(); // preserve the untouched source choice timer/object, hide only while proposal owns rendering
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountOnfoot({gate,view,human:humanVisualFamily,signal:abort.signal,reducedMotion:motionReduced(),loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Optional route HTTP '+r.status);return r.arrayBuffer();},claimExclusive:request=>{if(onfootTrial!==d||d.leased||runToken!==d.sourceToken||missionIdx!==gate.missionIdx||run.phaseIdx!==0||request.sourcePhase!==(archive?'M05.P00':'M14.P00')||!request.noLegacyRewards)throw Error('Optional route lease declined');if(request.requiresVisualOwnershipConfirmation&&(!d.hopRequested||archive||!request.ownsPlayerVisual||!request.hideLegacyActorVisual))throw Error('M14 visual ownership declined');d.leased=true;return{visualOwnershipConfirmed:d.hopRequested===true&&request.requiresVisualOwnershipConfirmation===true,release(){d.leased=false;}};}}).then(mounted=>{if(onfootTrial!==d||abort.signal.aborted||runToken!==d.sourceToken){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=new OnfootInteraction({mounted,phase:ph,token:d.sourceToken});if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional Choir route setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional route unavailable; original wave unchanged',err);if(onfootTrial)clearOnfootTrial();else{abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}if(gate.missionIdx===4)restoreArchiveChoiceUI();return false;}
}
function enterM05PursuitTrial(opts,ph){
  if(skipSeparateHumanActor(humanVisualFamily,heroModel))return false;
  const gate=m05PursuitGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,m05PursuitSourceReceipt,run.finished,qaMissionSelect);if(!gate||onfootTrial)return false;
  let panel,labels=[],abort,view;
  try{abort=new AbortController();view=makeM05PursuitView();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M05 physical market witness pursuit');const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'—',melee:'INSPECT',jump:'INSPECT',dash:'STOCK ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,view,opts,phase:ph,pursuit:true,mission:4,sourceToken:runToken,mounted:null,runtime:null,failed:false};onfootTrial=d;
    document.body.classList.add('inDockTrial');document.body.classList.add('inM05Pursuit');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountM05Pursuit({gate,view,human:humanVisualFamily,signal:abort.signal,reducedMotion:motionReduced(),loader:new GLTFLoader(),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M05 market HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{if(onfootTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||missionIdx!==4||run.phaseIdx!==1||run.finished||MISSIONS[missionIdx].phases[run.phaseIdx]!==d.phase){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;d.runtime=mounted.runtime;if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('M05 market setup fallback',err);});return true;
  }catch(err){console.warn('M05 market unavailable; original flight unchanged',err);if(onfootTrial?.pursuit)clearOnfootTrial();else{abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function tickM05PursuitTrial(d,dt){
  if(onfootTrial!==d)return; // stale callback must not tear down a newer owner
  const valid=()=>onfootTrial===d&&missionIdx===4&&run.phaseIdx===1&&runToken===d.sourceToken&&!run.finished&&MISSIONS[missionIdx].phases[run.phaseIdx]===d.phase;
  if(!valid()){clearOnfootTrial();return;}
  let result=null,fallback=false;
  try{if(state==='playing'){if(d.failed)fallback=true;else{input.poll(dt);const c=m05PursuitInput(input);if(c.pause)openPause();else if(d.runtime){result=d.runtime.tick(dt,c,runToken);for(const e of d.runtime.drainEvents()){d.lastLine=e.speaker+': '+e.line;radio(e.speaker,e.line,3.4,{priority:2});}updateRadio(dt);}else if(c.skip)fallback=true;}}
    if(!fallback&&!result){const s=d.runtime?.status;d.caption.textContent='BROKEN RELAY · MERIDIAN MARKET';d.objective.textContent=s?.hint||'Preparing the witness route…';d.marks.textContent=s?'ORIGINAL 02:14 '+(s.evidence?'RECOVERED':'PENDING')+' · '+(s.choice==='sealed_vault'?'SEALED VAULT':'BROADCAST RAW')+' · '+(s.lost?'TRACE '+s.seals+'/3':s.spoken?'WITNESS FOUND':'PURSUIT')+(d.lastLine?' · '+d.lastLine:''):'No combat required on this route';d.controls.textContent=input.isTouch?'STICK · DRAG CAMERA · PUSH TO RUN · INSPECT · STOCK ROUTE':'WASD · Mouse view · Ctrl run · E inspect · Shift stock route';d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);}
  }catch(err){console.warn('M05 physical pursuit fallback',err);d.failed=true;if(state==='playing')fallback=true;}
  if((fallback||result)&&valid()){let completed=false;try{completed=!fallback&&claimM05Pursuit(d.runtime,result,d.phase,d.sourceToken);}catch{}clearOnfootTrial();if(completed){groundHandoffGuard=true;completePhase();}else if(!enterAnomalyTrial(d.opts,d.phase))launchCourse(false,d.opts,false,true);}
}
function tickOnfootTrial(dt){
  const d=onfootTrial;if(!d)return;if(d.pursuit){tickM05PursuitTrial(d,dt);return;}if(runToken!==d.sourceToken||missionIdx!==d.mission||run.phaseIdx!==0){clearOnfootTrial();return;}let handoff=d.failed?{phase:d.phase}:null;
  try{
    if(!handoff&&state==='playing'){input.poll(dt);const c=onfootInput(input);if(c.pause)openPause();else if(d.runtime){if(d.mounted.adapter.reducedMotion!==motionReduced())d.mounted.adapter.setReducedMotion(motionReduced());handoff=d.runtime.tick(dt,c,runToken);}else if(c.skip)handoff={phase:d.phase};}
    if(!handoff){const s=d.runtime?.snapshot??(d.mounted?.adapter.active?d.mounted.adapter.snapshot():null),core=s?.core;
      d.caption.textContent=d.archive?'BROKEN RELAY · ARCHIVE TRACE':'CHOIR BELOW · CATWALKS';
      if(d.archive)d.objective.textContent=!s?'Preparing optional archive route…':core.state==='route-select'?'Q/LOCK pursue moving trace · E/INTERACT quiet route':core.state==='pursuit'?'Run toward the moving signal marker; missed trace leaves a clue':core.state==='witness-contact'?'Confirm near the trace marker':core.state==='clue-ready'?'Inspect the trace left at the archive':core.state==='console-ready'?'Inspect the original 02:14 log':core.state==='choice'?'Provisional: Q seal · E broadcast. Original source choice follows later.':core.completed?'Original archive sentry wave follows':'Walk toward the archive console marker';
      else d.objective.textContent=!s?'Preparing optional route…':s.lower?.state==='worker-ready'?'Confirm at worker assistance marker':s.lower?'Walk forward along '+(s.lower.state==='return'?'return stairs':'lower stairs'):core.state==='route-select'?'Q/LOCK lower stairs · E/INTERACT upper catwalk':core.state==='choice'?'Provisional only: Q archive · E broadcast (original choice follows later)':core.state==='worker-ready'?'Confirm worker assistance marker':core.state==='sentinel-ready'?'Confirm clear passage marker':core.completed?'Original archive sentry wave follows':'Walk forward along marked catwalk';
      d.marks.textContent=s?'FLOOR '+s.actualHeroPosition[1].toFixed(2)+'m · '+(s.hopEnabled?'UPPER HOPS '+s.hopCount+' · ':'')+'ORIGINAL WAVE REMAINS':'OPTIONAL · no extra salvage';
      d.controls.textContent=d.archive?(input.isTouch?'Stick forward · PURSUE/SEAL · QUIET/INSPECT · SKIP':'W/S route · Ctrl faster · Q pursue/seal · E/Space inspect · Shift skip'):(d.hopRequested?(input.isTouch?'Stick forward · HOP on upper deck · LOWER / ARCHIVE · UPPER / INTERACT · SKIP':'W/S route · Ctrl faster · Space + forward upper hop · Q lower/archive · E interact · Shift skip'):(input.isTouch?'Stick forward · LOWER / ARCHIVE · UPPER / INTERACT · SKIP':'W/S or stick route · Ctrl faster · Q lower/archive · E/Space interact · Shift skip'));
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional Choir route runtime fallback',err);handoff={phase:d.phase};}
  if(handoff){clearOnfootTrial();if(d.archive)restoreArchiveChoiceUI();groundHandoffGuard=true;startStockWave(handoff.phase);}
}
function clearM04Trial(){
  if(!m04Trial)return;const d=m04Trial;m04Trial=null;const safe=f=>{try{f();}catch(err){console.warn('Optional M04 cleanup',err);}};
  for(const f of [()=>d.abort.abort(),()=>d.mounted?.detach(),()=>d.view.dispose(),()=>d.panel.remove()])safe(f);
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterM04Trial(ph){
  if(skipSeparateHumanActor(humanVisualFamily,heroModel))return false;
  const gate=m04PreludeGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);
  if(!gate||m04UsedToken===runToken)return false;m04UsedToken=runToken;
  let panel,labels=[],abort,view;
  try{
    abort=new AbortController();view=makeM04View();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional M04 prism causeway chart inspection');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'—',melee:'INSPECT',jump:'INSPECT',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const d={panel,caption,objective,marks,controls,labels,abort,view,phase:ph,sourceToken:runToken,handoff:new M04SourceHandoff(runToken,ph),mounted:null,runtime:null,leased:false,failed:false};m04Trial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    mountM04Prelude({gate,view,human:humanVisualFamily,signal:abort.signal,reducedMotion:motionReduced(),loader:((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader()),timeoutMs:8000,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M04 HTTP '+r.status);return r.arrayBuffer();},claimExclusive:request=>{if(m04Trial!==d||d.leased||runToken!==d.sourceToken||missionIdx!==3||run.phaseIdx!==0||request.token!==d.sourceToken||request.sourcePhase!=='M04.P00'||!request.noLegacyRewards)throw Error('M04 optional lease declined');d.leased=true;return{release(){d.leased=false;}};}}).then(mounted=>{if(m04Trial!==d||abort.signal.aborted||runToken!==d.sourceToken){mounted.detach?.();return;}if(!mounted.active){d.failed=true;return;}d.mounted=mounted;const a=mounted.adapter;d.runtime={pause:()=>a.pause(true),resume:()=>a.resume(),retry:()=>a.recover()};if(state==='paused')d.runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional M04 setup fallback',err);});
    return true;
  }catch(err){console.warn('Optional M04 unavailable; original stock wave and choice unchanged',err);if(m04Trial)clearM04Trial();else{abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}return false;}
}
function tickM04Trial(dt){
  const d=m04Trial;if(!d)return;let reason=d.failed?'asset fallback':null;
  if(runToken!==d.sourceToken||missionIdx!==3||run.phaseIdx!==0){clearM04Trial();return;}
  try{
    if(!reason&&state==='playing'){input.poll(dt);const c=onfootInput(input);if(c.pause)openPause();else if(d.mounted){const a=d.mounted.adapter;a.setReducedMotion(motionReduced());const h=a.tick(dt,{x:input.moveX,move:c.move,run:c.run,action:c.action,skip:c.skip,lookDX:c.lookDX,lookDY:c.lookDY},runToken);if(h){if(h.sourcePhaseCompleted||h.sourceChoiceWritten||h.sourceAward!==0||h.localSalvage!==0||!h.resumeOriginalWave||h.token!==d.sourceToken||h.phase!==d.phase)reason='invalid optional receipt fallback';else reason=h.reason;}}else if(c.skip)reason='skip during loading';}
    if(!reason){const s=d.mounted?.adapter.snapshot();d.caption.textContent='NEW MAP · PRISM CAUSEWAY';
      d.objective.textContent=!s?'Preparing original causeway…':s.neutral?'Release controls to continue':s.prompt;
      d.marks.textContent=s?s.observed.length+'/3 OPTIONAL OBSERVATIONS · SOURCE CHOICE STILL AHEAD':'OPTIONAL · no source reward';
      d.controls.textContent=input.isTouch?'Stick walk · INSPECT · SKIP ROUTE':'WASD walk · Ctrl faster · E/Space inspect · Shift skip';
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional M04 runtime fallback',err);reason='optional fault';}
  if(reason){const handoff=d.handoff.claim(runToken,reason);if(handoff){clearM04Trial();groundHandoffGuard=true;startStockWave(handoff.phase);}}
}
function clearVariantTrial(){
  if(!variantTrial)return;
  const d=variantTrial;variantTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional approach cleanup',err);}};
  safe(()=>d.adapter.close());safe(()=>d.view.dispose());safe(()=>d.panel.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterVariantTrial(opts,ph){
  const gate=variantGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);if(!gate)return false;
  let view,panel,adapter,labels=[];
  try{
    const m3=missionIdx===2;view=makeVariantView();panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label',m3?'Optional Atlas route rehearsal':'Optional mirror beacon approach');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'BOOST',aim:'SLOW',heavy:'—',lock:m3?'MARK A':'—',melee:m3?'MARK B':'—',jump:'—',dash:'SKIP APPROACH'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label=names[button.dataset.btn],span=button.querySelector('span');if(label&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=label;button.setAttribute('aria-label',label);}}
    const loader=((l)=>(typeof MeshoptDecoder!=='undefined'&&l.setMeshoptDecoder?.(MeshoptDecoder),l))(new GLTFLoader());adapter=createVariantAdapter({view,gate,reducedMotion:motionReduced(),fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Optional approach HTTP '+r.status);return r.arrayBuffer();},parseGLB:bytes=>loader.parseAsync(bytes,'')});
    const runtime=new VariantRuntime({adapter,token:runToken,opts,mi:missionIdx}),d={m3,view,panel,caption,objective,marks,controls,labels,adapter,runtime,opts,failed:false};
    variantTrial=d;document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    adapter.mount().then(result=>{if(variantTrial!==d){adapter.close();return;}if(!result.ok){d.failed=true;return;}if(state==='paused')runtime.pause();}).catch(err=>{d.failed=true;console.warn('Optional variant setup fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional route approach unavailable; source flight unchanged',err);
    if(variantTrial)clearVariantTrial();else {try{adapter?.close();}catch{}view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickVariantTrial(dt){
  const d=variantTrial;if(!d)return;let handoff=d.failed?{opts:d.opts}:null;
  try{
    if(!handoff&&state==='playing'){
      input.poll(dt);const c=variantInput(input,d.m3,d.adapter.sim.state.stage);
      if(c.pause)openPause();else {
        if(d.adapter.sim.reducedMotion!==motionReduced())d.runtime.setReducedMotion(motionReduced());
        handoff=d.runtime.tick(dt,c,runToken);
      }
    }
    if(!handoff){
      const s=d.runtime.snapshot??(d.adapter.status==='active'?d.adapter.sim.snapshot():null),stage=s?.stage??'loading';
      d.caption.textContent=d.m3?'ATLAS CONVOY · OPTIONAL ROUTE REHEARSAL':'HOLLOW RIFT · MIRROR BEACON REHEARSAL';
      d.objective.textContent=stage==='loading'?'Preparing optional route…':d.runtime.awaitNeutral?'Release controls to continue':stage==='crossing'?'Steer beside the convoy and avoid canyon obstacles':stage==='choice'?'Move marker to A (shuttle) or B (Atlas). Actual story choice remains later.':stage==='relay_sync'?'Move the rehearsal marker to the relay':stage==='mirror_pursuit'?'Follow the true beacon, not its delayed mirror':stage==='reach_gate'?'Move route marker to the gate; real gate mission remains later':'Return to the original source flight';
      d.marks.textContent=!s?'OPTIONAL · zero additional reward':d.m3?'DISTANCE '+Math.round(s.s)+' · '+(s.choice?'PROVISIONAL MARK '+s.choice.branch:'NO ACTUAL STORY CHOICE')+' · RETRIES '+s.recoveries:'TRUE BEACONS '+(s.opened?.length||0)+'/3 · RETRIES '+s.recoveries;
      d.controls.textContent=input.isTouch?'Stick steer / route marker · BOOST / SLOW · SKIP APPROACH':'WASD steer / route marker · fire boost · aim slow · Shift skip approach';
      d.panel.style.display=state==='playing'?'':'none';d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional route runtime fallback',err);handoff={opts:d.opts};}
  if(handoff){clearVariantTrial();launchCourse(false,handoff.opts,false,true);}
}
function clearMoonTrial(){
  const d=moonTrial;if(!d)return;moonTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional moon survey cleanup',err);}};
  safe(()=>d.abort.abort());safe(()=>d.runtime?.close());safe(()=>d.panel.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inDockTrial','inPrismFlight'));safe(clearDockInput);
}
function enterPrismTrial(opts,ph){
  const gate=prismGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,qaMissionSelect,run.finished);
  if(!gate||moonTrial)return false;let panel,labels=[],abort=new AbortController();
  try{
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M11 Prism relay intercept');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'FIRE',aim:'BRAKE',heavy:'MSL',lock:'TUNE / RETRY',melee:'—',jump:'—',dash:'SKIP RELAYS'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const text=names[button.dataset.btn],span=button.querySelector('span');if(text&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=text;button.setAttribute('aria-label',text);}}
    const d={gate,opts,phase:ph,token:runToken,qa:qaMissionSelect,panel,caption,objective,marks,controls,labels,abort,prism:true,runtime:null,mounted:null,failed:false};moonTrial=d;
    document.body.classList.add('inDockTrial','inPrismFlight');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    mountPrismRelay({gate,signal:abort.signal,loader,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Prism HTTP '+r.status);return r.arrayBuffer();}}).then(m=>{
      if(moonTrial!==d||abort.signal.aborted||runToken!==d.token||run.finished||missionIdx!==10||run.phaseIdx!==0||MISSIONS[10].phases[0]!==d.phase){m.detach?.();return;}
      if(!m.active){d.failed=true;return;}
      d.mounted=m;d.runtime=m.runtime;d.runtime.close=m.detach;if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional prism load fallback',err);});return true;
  }catch(err){console.warn('Optional prism setup fallback',err);if(moonTrial)clearMoonTrial();else{try{abort.abort();}catch{}try{panel?.remove();}catch{}for(const [b,text,aria] of labels)try{b.querySelector('span').textContent=text;b.setAttribute('aria-label',aria);}catch{}}return false;}
}
function tickPrismTrial(d,dt){
  const current=()=>moonTrial===d&&runToken===d.token&&!run.finished&&missionIdx===10&&run.phaseIdx===0&&MISSIONS[10].phases[0]===d.phase;
  if(!current()){if(moonTrial===d)clearMoonTrial();return;}if(state!=='playing'){d.panel.style.display='none';return;}
  let result=null,fallback=d.failed;
  try{
    if(!fallback){input.poll(dt);const c=prismInput(input);if(c.pause){openPause();return;}if(d.runtime)result=d.runtime.step(dt,c,runToken);else if(c.skip)fallback=true;}
    if(!result&&!fallback){
      const s=d.runtime?.snapshot(),relay=M11_PRISM_RELAYS[s?.index??0];d.caption.textContent='THREE ROADS · PRISM RELAY INTERCEPT';
      d.objective.textContent=!s?'Preparing shattered ring…':s.awaitNeutral?'Release controls':s.status==='retry'?s.reason+' · TUNE / RETRY':s.status==='arrival'?'Third route blocked by drifting stones. CONFIRM to approach on foot.':s.index===3?'Relays oriented. Keep clear of the gravity stones.':s.tuned?'Fly through the tuned '+relay.name+' relay':s.near?'TUNE the '+relay.name+' relay now, then cross.':'Follow the cyan route to '+relay.name+' · '+Math.max(0,Math.round(s.markers[s.index].s-s.s))+' m';
      d.marks.textContent=s?'RELAYS '+s.index+'/3 · VX '+s.rival.life+'/'+s.rival.max+' · HULL '+s.hull+(s.well?' · GRAVITY FIELD':''):'PREPARING INTERCEPT';
      d.controls.textContent=input.isTouch?'Steer · brake to line up · tune, then cross':'WASD steer · fire/F MSL · aim brake · Q/Space tune · Shift skip';d.panel.style.display='';
      if(d.mounted&&s){const v=d.mounted.view;v.pose(s,camera.aspect);renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}
    }
  }catch(err){console.warn('Optional prism runtime fallback',err);fallback=true;}
  if((result||fallback)&&current()){
    let complete=false;try{complete=!fallback&&d.runtime.claim(result,d.phase,runToken,d.qa);}catch(err){console.warn('Optional prism receipt rejected',err);}
    clearMoonTrial();groundHandoffGuard=true;
    if(complete){run.score+=3*120+95;run.kills+=1;completePhase();}else launchCourse(false,d.opts,false,true);
  }
}
function enterMirrorPursuitTrial(opts,ph){
  const gate=mirrorGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,qaMissionSelect,run.finished);
  if(!gate||moonTrial)return false;let panel,labels=[],abort=new AbortController();
  try{
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M16 mirror pursuit');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'BOOST',aim:'BRAKE',heavy:'BRAKE',lock:'LEFT',melee:'RIGHT',jump:'CONFIRM / RETRY',dash:'ORIGINAL ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const text=names[button.dataset.btn],span=button.querySelector('span');if(text&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=text;button.setAttribute('aria-label',text);}}
    const d={gate,opts,phase:ph,token:runToken,qa:qaMissionSelect,panel,caption,objective,marks,controls,labels,abort,mirror:true,runtime:null,mounted:null,failed:false};moonTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    mountMirrorPursuit({gate,signal:abort.signal,loader,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('MirrorPursuit HTTP '+r.status);return r.arrayBuffer();}}).then(m=>{
      if(moonTrial!==d||abort.signal.aborted||runToken!==d.token||run.finished||missionIdx!==15||run.phaseIdx!==0||MISSIONS[15].phases[0]!==d.phase){m.detach?.();return;}
      if(!m.active){d.failed=true;return;}
      d.mounted=m;d.runtime=m.runtime;d.runtime.close=m.detach;if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;console.warn('Optional mirror load fallback',err);});return true;
  }catch(err){console.warn('Optional mirror setup fallback',err);if(moonTrial)clearMoonTrial();else{try{abort.abort();}catch{}try{panel?.remove();}catch{}for(const [b,text,aria] of labels)try{b.querySelector('span').textContent=text;b.setAttribute('aria-label',aria);}catch{}}return false;}
}
function tickMirrorPursuitTrial(d,dt){
  const current=()=>moonTrial===d&&runToken===d.token&&!run.finished&&missionIdx===15&&run.phaseIdx===0&&MISSIONS[15].phases[0]===d.phase;
  if(!current()){if(moonTrial===d)clearMoonTrial();return;}if(state!=='playing'){d.panel.style.display='none';return;}
  let result=null,fallback=d.failed;
  try{
    if(!fallback){input.poll(dt);const c=mirrorInput(input);if(c.pause){openPause();return;}if(d.runtime)result=d.runtime.step(dt,c,runToken);else if(c.skip)fallback=true;}
    if(!result&&!fallback){
      const s=d.runtime?.snapshot();d.caption.textContent='HOLLOW RIFT · MIRROR PURSUIT';
      d.objective.textContent=!s?'Preparing mirror-crystal passage…':s.awaitNeutral?'Release controls':s.status==='choose'?'Choose LEFT or RIGHT starting passage':s.status==='retry'?s.reason+' · CONFIRM to retry':s.status==='arrival'?'Civilian passage clear. CONFIRM to approach the Last Gate.':s.captured===0?'LIRA: Our flight signature appeared three times. Follow teal, not magenta.':s.captured===1?'VERRIN: I will make a different route. Steer across to the opposite teal passage.':s.captured===2?'LIRA: Keep the civilian lane open. Stay near the transport.':'ASTRONOMER: The second world is still calling.';
      d.marks.textContent=s?'CIVILIAN PASSAGES '+s.cleared+'/4 · '+(s.evaded?'RIVAL EVADED':'RIVAL MIRRORS EARLIER ROUTE')+' · HULL '+s.hull:'PREPARING PASSAGE';
      d.controls.textContent=input.isTouch?'Stick steer · BOOST / BRAKE · LEFT / RIGHT · CONFIRM · ORIGINAL ROUTE':'WASD steer · fire boost · aim brake · Q/E choose · Space confirm · Shift original route';d.panel.style.display='';
      if(d.mounted&&s){const v=d.mounted.view;v.pose(s,camera.aspect);renderer.setRenderTarget(null);renderer.render(v.scene,v.camera);}
    }
  }catch(err){console.warn('Optional mirror runtime fallback',err);fallback=true;}
  if((result||fallback)&&current()){
    let complete=false;try{complete=!fallback&&d.runtime.claim(result,d.phase,runToken,d.qa);}catch(err){console.warn('Optional mirror receipt rejected',err);}
    clearMoonTrial();groundHandoffGuard=true;
    if(complete){run.score+=4*120;completePhase();}else launchCourse(false,d.opts,false,true);
  }
}
function enterMoonTrial(opts,ph){
  const gate=moonGate(previewSearch,missionIdx,run.phaseIdx,ph,m09SourceReceipts,runToken,run.finished);
  if(!gate||moonTrial)return false;
  let panel,labels=[];
  try{
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','Optional moon survey flyby');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'BOOST',aim:'—',heavy:'—',lock:'INNER',melee:'OUTER',jump:'CONFIRM',dash:'CONTINUE ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){
      const text=names[button.dataset.btn],span=button.querySelector('span');
      if(text&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=text;button.setAttribute('aria-label',text);}
    }
    const abort=new AbortController(),d={gate,opts,panel,caption,objective,marks,controls,labels,abort,runtime:null,failed:false};moonTrial=d;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    loadMoonAssets({signal:abort.signal,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Moon survey HTTP '+r.status);return r.arrayBuffer();},parseGLB:bytes=>loader.parseAsync(bytes,'')}).then(assets=>{
      if(moonTrial!==d||abort.signal.aborted||runToken!==gate.token){assets?.dispose();return;}
      if(!assets){d.failed=true;return;}
      try{const selectedShip=kestrelSelection?.selected?sourceFlightTemplates(templates,kestrelSelection,false).Kestrel:null;
        const viewAssets=selectedShip?{...assets,foundry:{getObjectByName:name=>name==='Kestrel'?selectedShip:assets.foundry.getObjectByName(name)}}:assets;
        d.runtime=new MoonRuntime({THREE:T,assets:viewAssets,token:gate.token,opts});if(state==='paused')d.runtime.pause();}
      catch(err){assets.dispose();d.failed=true;}
    }).catch(()=>{d.failed=true;});
    return true;
  }catch(err){
    console.warn('Optional moon survey fallback',err);
    if(moonTrial)clearMoonTrial();else{panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickMoonTrial(dt){
  const d=moonTrial;if(!d)return;if(d.prism){tickPrismTrial(d,dt);return;}if(d.mirror){tickMirrorPursuitTrial(d,dt);return;}
  if(runToken!==d.gate.token||missionIdx!==8||run.phaseIdx!==1||run.finished){clearMoonTrial();return;}
  let handoff=d.failed&&state==='playing'?{opts:d.opts}:null;
  try{
    if(!handoff&&state==='playing'){
      input.poll(dt);const c=moonInput(input);if(c.pause)openPause();else if(d.runtime)handoff=d.runtime.step(dt,c,runToken);else if(c.skip)handoff={opts:d.opts};
    }
    if(!handoff){
      const s=d.runtime?.snapshot,stage=s?.status??'loading';
      d.caption.textContent='LUMEN · OPTIONAL MOON SURVEY';
      d.objective.textContent=stage==='loading'?'Preparing survey route…':stage==='choose'?'Choose inner gravity arc or wider outer passage':stage==='fly'?'Steer through the three chart rings':stage==='arrival'?'Survey charted · confirm to continue original flight':s?.status==='retry'?'Survey missed · confirm to retry or continue original route':'Continue original flight';
      d.marks.textContent=s?'CHART '+s.scans+'/3 · GRAVITY ARCS '+s.chain+' · '+(s.choice?.toUpperCase()||'CHOOSE ROUTE'):'OPTIONAL · NO EXTRA REWARD';
      d.controls.textContent=input.isTouch?'INNER / OUTER · stick steer · BOOST · CONFIRM · CONTINUE ROUTE':'Q inner / E outer · WASD steer · fire boost · Enter retry/confirm · Shift continue route';
      d.panel.style.display=state==='playing'?'':'none';
      renderer.setRenderTarget(null);
      if(d.runtime?.view)d.runtime.view.draw(renderer,camera.aspect,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      else renderer.render(scene,camera);
    }
  }catch(err){console.warn('Optional moon survey runtime fallback',err);handoff={opts:d.opts};}
  if(handoff&&moonTrial===d&&runToken===d.gate.token){clearMoonTrial();launchCourse(false,handoff.opts,false,true);}
}
function clearM09QuietTrial(){
  const d=m09QuietTrial;if(!d)return;m09QuietTrial=null;
  const safe=f=>{try{f();}catch(err){console.warn('Optional M09 quiet cleanup',err);}};
  safe(()=>d.abort.abort());safe(()=>d.mounted?.detach());safe(()=>d.view?.dispose());safe(()=>d.panel?.remove());
  for(const [button,text,aria] of d.labels)safe(()=>{button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);});
  safe(()=>document.body.classList.remove('inM09Quiet'));safe(()=>document.body.classList.remove('inDockTrial'));safe(clearDockInput);
}
function enterM09QuietTrial(ph){
  // Respect user-supplied avatar rather than substitute the canonical quiet-route actor.
  if(typeof heroModel!=='undefined'&&(heroModel.skinUpdate||heroModel.removeSkin))return false;
  const gate=m09QuietGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.finished);
  if(!gate||m09QuietTrial||m09QuietUsedToken===runToken)return false;
  m09QuietUsedToken=runToken;
  let panel,labels=[],abort,view;
  try{
    abort=new AbortController();view=makeM09QuietView();
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M09 Quiet Discovery approach and star-map alignment');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small'),dialogue=document.createElement('p');
    dialogue.className='m09QuietDialogue';dialogue.setAttribute('aria-live','polite');
    panel.append(caption,objective,marks,controls,dialogue);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'RING / ALT',melee:'INSPECT',jump:'INSPECT',dash:'SKIP ROUTE'};
    for(const button of document.querySelectorAll('#touchUI .tbtn[data-btn]')){
      const text=names[button.dataset.btn],span=button.querySelector('span');
      if(text&&span){labels.push([button,span.textContent,button.getAttribute('aria-label')||span.textContent]);span.textContent=text;button.setAttribute('aria-label',text);}
    }
    const d={gate,panel,caption,objective,marks,controls,dialogue,labels,abort,view,phase:ph,sourceToken:runToken,handoff:new M09QuietHandoff(runToken,ph),mounted:null,runtime:null,failed:false,lastReason:null};
    m09QuietTrial=d;
    document.body.classList.add('inDockTrial');document.body.classList.add('inM09Quiet');clearDockInput();clearRadio();clearHitArcs();
    for(const e of [...enemies])removeEnemy(e);enemies=[];
    state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    mountM09QuietDiscovery({gate,view,loader,human:!!humanVisualFamily,signal:abort.signal,reducedMotion:motionReduced(),timeoutMs:10000,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M09 quiet HTTP '+r.status);return r.arrayBuffer();}}).then(mounted=>{
      if(m09QuietTrial!==d||abort.signal.aborted||runToken!==d.sourceToken||missionIdx!==8||run.phaseIdx!==0||run.finished||MISSIONS[8].phases[0]!==d.phase){mounted.detach?.();if(m09QuietTrial===d)clearM09QuietTrial();return;}
      if(!mounted.active){d.failed=true;d.lastReason=mounted.reason||'asset-fallback';return;}
      d.mounted=mounted;d.runtime=mounted.runtime;
      if(state==='paused')d.runtime.pause();
    }).catch(err=>{d.failed=true;d.lastReason=String(err?.message||err);console.warn('Optional M09 quiet load fallback',err);});
    return true;
  }catch(err){
    console.warn('Optional M09 quiet setup fallback',err);
    if(m09QuietTrial)clearM09QuietTrial();
    else{abort?.abort();view?.dispose();panel?.remove();for(const [button,text,aria] of labels){button.querySelector('span').textContent=text;button.setAttribute('aria-label',aria);}}
    return false;
  }
}
function tickM09QuietTrial(dt){
  const d=m09QuietTrial;if(!d)return;
  if(runToken!==d.sourceToken||missionIdx!==8||run.phaseIdx!==0||run.finished||MISSIONS[8].phases[0]!==d.phase){clearM09QuietTrial();return;}
  if(state!=='playing'){d.panel.style.display='none';return;}
  let result=d.failed&&state==='playing'?{completed:false,noncombat:true,reason:d.lastReason||'asset-fallback'}:null;
  try{
    if(!result&&state==='playing'){
      input.poll(dt);const c=m09QuietInput(input);
      if(c.pause)openPause();
      else if(d.runtime){d.runtime.setReducedMotion(motionReduced());result=d.runtime.step(dt,c,runToken);}
      else if(c.skip)result={completed:false,noncombat:true,reason:'skip-during-load'};
    }
    if(state!=='playing'){d.panel.style.display='none';return;}
    if(!result&&d.runtime){
      for(const ev of d.runtime.drainEvents()){
        // Quiet route does not advance the normal gameplay radio clock and
        // the dock HUD hides radioBox; present all story lines together.
        if(ev.dialogue?.length){d.dialogue.textContent=ev.dialogue.map(([speaker,line])=>speaker+': '+line).join('  •  ');}
        else if(ev.line){d.dialogue.textContent=(ev.speaker||'LIRA')+': '+ev.line+(ev.reply?'  •  '+ev.reply[0]+': '+ev.reply[1]:'');}
        else if(ev.text)toast(ev.text,2000);
        else if(ev.key?.startsWith('ring-locked-'))toast(`STAR MAP · ${ev.label} RING LOCKED (${ev.ringsLocked}/3)`,1500);
      }
    }
    if(!result){
      const s=d.runtime?.snapshot();
      d.caption.textContent='LUMEN · M09 QUIET DISCOVERY';
      d.objective.textContent=!s?'Preparing crystal observatory approach…':s.prompt||s.objective;
      d.marks.textContent=s?`SURVEY ${s.evidenceCount}/${s.evidenceTotal} · STAR MAP ${s.ringsLocked}/3 · NONCOMBAT`:'OPTIONAL · NO EXTRA REWARD';
      d.controls.textContent=input.isTouch?'Stick walk/turn · INSPECT · RING/ALT · SKIP ROUTE':'WASD walk (A/D turn ring) · E/Space inspect/lock · Q cycle ring · Shift back/skip';
      d.panel.style.display=state==='playing'?'':'none';
      d.view.camera.aspect=camera.aspect;d.view.camera.updateProjectionMatrix();
      renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);
    }
  }catch(err){console.warn('Optional M09 quiet runtime fallback',err);result={completed:false,noncombat:true,reason:'runtime-fault'};}
  if(result&&state==='playing'&&m09QuietTrial===d&&runToken===d.sourceToken&&missionIdx===8&&run.phaseIdx===0&&!run.finished){
    const handoff=d.handoff.claim(runToken,result);
    if(handoff){
      clearM09QuietTrial();groundHandoffGuard=true;
      if(handoff.completed){m09QuietCompletedToken=handoff.token;completePhase();}
      else startStockWave(handoff.phase);
    }
  }
}
function clearM17CoreTrial(){
  const d=m17CoreTrial;if(!d)return;m17CoreTrial=null;
  for(const f of [()=>clearTimeout(d.timer),()=>d.abort.abort(),()=>d.view?.dispose(),()=>d.assets?.dispose(),()=>d.panel.remove(),()=>document.body.classList.remove('inDockTrial'),clearDockInput]){
    try{f();}catch(err){console.warn('M17 core cleanup',err);}
  }
  for(const [b,text,aria] of d.labels){try{b.querySelector('span').textContent=text;b.setAttribute('aria-label',aria);}catch{}}
}
function enterM17CoreTrial(ph){
  if(heroModel.skinUpdate||heroModel.removeSkin||m17CoreTrial||m17CoreUsed===runToken)return false;
  const gate=coreGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,m17CorePrior,qaMissionSelect,run.finished);
  if(!gate)return false;
  const abort=new AbortController(),labels=[];let panel;
  try{
    panel=document.createElement('section');panel.id='dockTrialHUD';panel.setAttribute('aria-label','M17 Shield Core service channels');
    const caption=document.createElement('h2'),objective=document.createElement('p'),marks=document.createElement('p'),controls=document.createElement('small');
    panel.append(caption,objective,marks,controls);document.body.append(panel);
    const names={fire:'—',aim:'—',heavy:'—',lock:'—',melee:'OPERATE',jump:'—',dash:'SKIP REPAIR'};
    for(const b of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const sp=b.querySelector('span'),text=names[b.dataset.btn];if(sp&&text){labels.push([b,sp.textContent,b.getAttribute('aria-label')||sp.textContent]);sp.textContent=text;b.setAttribute('aria-label',text);}}
    const d={gate,phase:ph,token:runToken,qa:qaMissionSelect,abort,panel,caption,objective,marks,controls,labels,view:null,assets:null,runtime:null,failed:false,timer:null};
    m17CoreTrial=d;m17CoreUsed=runToken;
    document.body.classList.add('inDockTrial');clearDockInput();clearRadio();clearHitArcs();state='playing';showScreen(null);show($('hud'),true);show($('routeHUD'),false);updateTouchVisibility();input.requestLock();
    d.timer=setTimeout(()=>{if(m17CoreTrial===d){d.failed=true;abort.abort();}},10000);
    const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
    loadM17EscapeAssets({loader,signal:abort.signal,human:!!humanVisualFamily,fetchAsset:async(name,signal)=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M17 core HTTP '+r.status);return r.arrayBuffer();}}).then(assets=>{
      clearTimeout(d.timer);
      if(m17CoreTrial!==d||abort.signal.aborted||runToken!==d.token||run.finished||missionIdx!==16||run.phaseIdx!==1||MISSIONS[16].phases[1]!==d.phase){assets.dispose();return;}
      d.assets=assets;
      try{d.runtime=new M17CoreController(assets.world,gate);d.view=makeM17CoreView(assets);if(state==='paused')d.runtime.pause();}catch(err){d.failed=true;console.warn('M17 core view fallback',err);}
    }).catch(err=>{clearTimeout(d.timer);if(m17CoreTrial===d){d.failed=true;console.warn('M17 core load fallback',err);}});
    return true;
  }catch(err){console.warn('M17 core setup fallback',err);if(m17CoreTrial)clearM17CoreTrial();else{abort.abort();panel?.remove();for(const [b,text,aria] of labels){b.querySelector('span').textContent=text;b.setAttribute('aria-label',aria);}}return false;}
}
function tickM17CoreTrial(dt){
  const d=m17CoreTrial;if(!d)return;
  const current=()=>m17CoreTrial===d&&runToken===d.token&&!run.finished&&missionIdx===16&&run.phaseIdx===1&&MISSIONS[16].phases[1]===d.phase;
  if(!current()){if(m17CoreTrial===d)clearM17CoreTrial();return;}
  if(state!=='playing'){d.panel.style.display='none';return;}
  let result=null,fallback=d.failed;
  try{
    if(!fallback){input.poll(dt);const c=coreInput(input);if(c.pause){openPause();return;}if(d.runtime)result=d.runtime.step(dt,c,runToken);else if(c.skip)fallback=true;}
    if(!result&&!fallback){
      const s=d.runtime?.snapshot(),station=M17_CORE_STATIONS[s?.index??0];d.caption.textContent='VALE PRIME · SHIELD CORE';
      d.objective.textContent=!s?'Preparing stable ledges…':s.awaitNeutral?'Release controls':!s.near?'Follow the amber service panels to '+station.name:s.stage==='charging'?'Balancing channel — stay still':s.stage==='ready'?'Operate again to lock restored channel':'Operate '+station.name;
      d.marks.textContent='SERVICE CHANNELS '+(s?.index??0)+'/3 · '+(s?.stage==='charging'?Math.round(s.charge/.9*100)+'%':'LIRA: Follow the amber line.');
      d.controls.textContent=input.isTouch?'Stick walk · Drag to look · OPERATE · SKIP REPAIR':'WASD walk · Mouse look · E operate twice · Shift skip';
      d.panel.style.display='';if(d.view&&s){d.view.pose(s,camera.aspect,dt,motionReduced());renderer.setRenderTarget(null);renderer.render(d.view.scene,d.view.camera);}
    }
  }catch(err){console.warn('M17 core runtime fallback',err);fallback=true;}
  if((result||fallback)&&current()&&state==='playing'){
    let complete=false;try{complete=!fallback&&d.runtime.claim(result,d.phase,runToken,qaMissionSelect);}catch(err){console.warn('M17 core receipt rejected',err);}
    clearM17CoreTrial();groundHandoffGuard=true;
    if(complete)completePhase();else startStockReach(d.phase);
  }
}
function exitCourse(){
  if(typeof clearM15CabinClosure==='function')clearM15CabinClosure();
  if(typeof world!=='undefined'){world?.m14WorkerRescue?.close();world?.m14RelayPulse?.close();}
  if(typeof clearM08StationAccess==='function')clearM08StationAccess();
  if(typeof world!=='undefined')world?.m12TerraceSurvey?.close();
  if(typeof clearM03GroundOperation==='function')clearM03GroundOperation();
  if(typeof m17CoreTrial!=='undefined'&&m17CoreTrial)clearM17CoreTrial();
  clearMoonTrial();clearM09QuietTrial();clearDockTrial();
  if(typeof clearM04Calibration==='function')clearM04Calibration();clearAnomalyTrial();clearBikeTrial();clearCarTrial();clearVariantTrial();clearMasswrightTrial();clearShelterTrial();clearWorkshopTrial();clearM02TerraceTrial();clearM07DistributionTrial();clearOnfootTrial();clearM04Trial();groundHandoffGuard=false;flightInputGuard=null;
  if(course?.sim?.mode==='binarySurvey')for(const [el,label,aria] of course.surveyLabels||[]){try{const span=el.querySelector('span');if(span)span.textContent=label;el.setAttribute('aria-label',aria);}catch(err){console.warn('M13 survey label cleanup',err);}}
  const retiringCourse=course;course=null;
  try{retiringCourse?.dispose();}catch(err){console.warn('Flight scene cleanup',err);}
  document.body.classList.remove('inBinarySurvey');
  document.body.classList.remove('inQuietTransit','inOuterSector','inIntercept');
  document.body.classList.remove('inFlight');
  updateTouchLockLabel(document.querySelector('.tbtn.lock'),'ground',false,false);
  document.querySelector('.tbtn.heavy span').textContent='PULSE';
  if(hero.weapon!==undefined)updateWeapon();
  show($('routeHUD'),false);
  show($('escortRelayWrap'),false);
  const fl = $('flightLocks'); if (fl) fl.innerHTML = '';
  audio.setEngine({level:0});
}
function launchCourse(free, opts = {}, sourceRelaunch = false, quarantine = false){
  exitCourse();
  if(quarantine||opts.mode==='binarySurvey')flightInputGuard=new FlightInputQuarantine();
  training=free;
  courseOpts = opts;
  missionLab?.courseLaunched(missionIdx,run.phaseIdx,runToken,free,sourceRelaunch);
  document.querySelectorAll('.tbtn.fire span').forEach(el=>el.textContent='FIRE');
  document.querySelectorAll('.tbtn.heavy span').forEach(el=>el.textContent='MSL');
  const route = free ? (opts.route ?? 0) : missionIdx;
  const relay=eligibleEscortRelay(previewSearch,missionIdx,run.phaseIdx,MISSIONS[missionIdx]?.phases[run.phaseIdx],free,run.finished);
  if(relay)opts={...opts,escortRelay:true};
  if(opts.mode==='binarySurvey'){
    course=makeBinarySurveyCourse(sourceFlightTemplates(templates,kestrelSelection,free),scene.environment,m13ChartAssets.moons);
  }else {
    const sectorNodes=free?null:chapterGeographyPreload[route]?.asset?.nodes;
    course=skyway(sourceFlightTemplates(templates,kestrelSelection,free),scene.environment,route,
      {...opts,campaign:!free,sectorNodes});
  }
  const sim = course.sim;
  $('routeBadge').textContent = (sim.label || sim.mode.toUpperCase()) + ' · ' + course.biome.name;
  audio.setMood(4);
  state='playing';
  document.body.classList.add('inFlight');
  document.body.classList.toggle('inIntercept',!!sim.wing);
  if(sim.wing)$('routeBadge').textContent=course.biome.name;
  document.body.classList.toggle('inQuietTransit',!!sim.sector?.quiet);
  document.body.classList.toggle('inOuterSector',!!sim.sector?.sky);
  updateTouchLockLabel(document.querySelector('.tbtn.lock'),'flight');
  if(sim.mode==='binarySurvey'){
    document.body.classList.add('inBinarySurvey');
    course.surveyLabels=[];for(const el of document.querySelectorAll('#touchUI .tbtn[data-btn]')){const label={fire:'THRUST',heavy:'SCAN',aim:'SCAN',lock:'SCAN',dash:'TAP BRAKE',jump:'—',melee:'—',swap:'—'}[el.dataset.btn],span=el.querySelector('span');if(label&&span){course.surveyLabels.push([el,span.textContent,el.getAttribute('aria-label')||span.textContent]);span.textContent=label;el.setAttribute('aria-label',label);}}
  }
  $('routeHint').textContent=sim.mode==='binarySurvey'?'STICK / WASD STEER · HOLD THRUST · RELEASE TO STOP · TAP BRAKE · HOLD SCAN (F / RMB)':sim.sector?.quiet?'STEER THROUGH THREE RINGS · AVOID THE GRAVITY CORES':'AUTO-LOCK ACTIVE · FIRE BLASTER · PULSE (F / RMB) MISSILES · DASH BOOST';
  showScreen(null);
  show($('routeHUD'));
  show($('hud'));
  show($('routePlace'), sim.mode === 'race');
  show($('routeEscortWrap'), sim.mode === 'escort');
  show($('escortRelayWrap'),!!sim.escortRelay);
  updateTouchVisibility();
  input.requestLock();
  banner(sim.label || sim.mode.toUpperCase(),
    sim.mode === 'binarySurvey' ? 'THRUST · STEER · STOP AT RECEIVER · HOLD SCAN' :
    sim.sector?.quiet ? 'CHART THREE RINGS · FOLLOW THE LUNAR ARC' :
    sim.mode === 'race' ? 'PLACE TOP 2 OR CROSS FIVE RINGS' :
    sim.wing ? 'STEER TO LOCK · FIRE · BOOST TO EVADE' :
    sim.mode === 'dogfight' ? 'AUTO-LOCK ACTIVE · FIRE MISSILES (F / MSL)' :
    sim.mode === 'escort' ? 'PROTECT THE CONVOY FREIGHTER' : 'CROSS THREE RINGS TO ESCAPE', 2400);
}
const _ord = (n) => n === 1 ? 'ST' : n === 2 ? 'ND' : n === 3 ? 'RD' : 'TH';
function fly(dt){
  const sim=course.sim;
  if(state==='playing'){
    input.poll(dt);
    if(input.pressed.has('pause'))openPause();
    else {
      const fireMissile = input.heavyHeld || input.padHeavy || input.pressed.has('lock') || input.aimHeld || (sim.mode==='binarySurvey'&&input.aim);
      const raw={x:input.moveX,y:input.moveY,fire:input.firing,dash:input.pressed.has('dash'),heavy:fireMissile,guardHeld:!!(input.padAim||input.padFire||input.padHeavy)};
      const safe=flightInputGuard?flightInputGuard.filter(dt,raw):{controls:raw,advance:true};
      if(flightInputGuard&&!flightInputGuard.active)flightInputGuard=null;
      const c=safe.controls;if(safe.advance){
        if(sim.escortRelay&&!flightInputGuard?.active&&(input.pressed.has('confirm')||input.pressed.has('jump')))sim.escortRelay.toggleAssist();
        sim.advance(dt,c.x,c.y,c.fire,c.dash,c.heavy);
      }
      for(const e of sim.events){
        if(e==='slingshot'){shakeMag=Math.min(0.45,shakeMag+0.12);run.slingshots++;audio.sfx('slingshot');}
        else if(e==='gate')audio.sfx('gate');
        else if(e==='missile')audio.sfx('missile');
        else if(e==='lockChirp')audio.sfx('lockChirp');
        else if(e==='rivalPass'){audio.sfx('rivalPass');toast('OVERTAKE · P'+sim.place,1000);}
        else audio.sfx(e);
      }
      sim.events.length=0;
      audio.setEngine({level:.085,rpm:clamp(sim.speed/68,0.2,1.2),load:.75,boost:(sim.boost>0||sim.slingshotTimer>0)?1:0});
    }
  }
  const next=sim.gates.find(g=>g.s>sim.s);
  const progress = Math.min(100, Math.round((sim.s / sim.courseLen) * 100));
  const mslReady = sim.missileCd <= 0 && sim.cells >= 22 ? 'READY' : 'CHRG';
  if(sim.mode==='binarySurvey'){
    $('routeCount').textContent='CHART '+sim.scans.length+'/3 · '+(sim.path==='close'?'TWIN ARCS':sim.path==='safe'?'OUTER RECEIVERS':'CHOOSE ROUTE');
    $('routeMeter').textContent='SPEED '+Math.round(sim.speed)+' M/S · ASSISTS '+sim.slingshotChain+' / 2 · RETRIES '+sim.recoveries;
  }else if (sim.mode === 'race') {
    $('routePlace').innerHTML = sim.place + _ord(sim.place) + '<span>/' + sim.totalRacers + '</span>';
    $('routeCount').textContent = Math.round(sim.speed) + ' M/S   ·   ' + progress + '%   ·   RINGS ' + sim.captured;
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   MSL ' + mslReady + (sim.slingshotChain > 0 ? '   /   SLING ×' + sim.slingshotChain : '');
  } else if (sim.wing) {
    const cue=interceptGuide(sim);
    const tally=sim.kills>=sim.targetKills?sim.kills+' KILLS':'KILLS '+sim.kills+'/'+sim.targetKills;
    $('routeCount').textContent=tally+' · '+progress+'%';
    const missiles=mslReady!=='READY'?'CHRG':sim.lockedTargets.length?'×'+sim.lockedTargets.length:'SEEK';
    $('routeMeter').textContent='HULL '+sim.hull+' · BOOST '+Math.floor(sim.cells)+' · MSL '+missiles;
    $('routeHint').textContent=cue.text;
    $('routeHint').dataset.cue=cue.type;
  } else if (sim.mode === 'dogfight') {
    $('routeCount').textContent = 'KILLS ' + sim.kills + ' / ' + sim.targetKills + '   ·   ' + progress + '%';
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   MSL ' + mslReady + '   /   LOCKS ' + sim.lockedTargets.length;
  } else if (sim.mode === 'escort') {
    $('routeCount').textContent = 'ESCORT ' + progress + '%   ·   KILLS ' + sim.kills;
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '\nRINGS ' + sim.captured + '   /   MSL ' + mslReady;
    $('routeEscortFill').style.width = clamp((sim.escortHp / sim.escortMaxHp) * 100, 0, 100) + '%';
  } else {
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   KILLS ' + sim.kills + '   /   MSL ' + mslReady;
    if(sim.sector?.quiet)$('routeMeter').textContent='HULL '+sim.hull+'   /   BOOST '+Math.floor(sim.cells)+'   /   '+progress+'%';
    $('routeCount').textContent = sim.captured>=3 ? 'RINGS '+sim.captured+' · REACH THE EXIT' : 'KESTREL   /   ' + sim.captured + ' OF 3 RINGS';
  }
  show($('routeSling'), sim.slingshotTimer > 0);
  if (sim.slingshotTimer > 0) $('routeSling').textContent = '⚡ GRAVITY SLINGSHOT ×' + sim.slingshotChain + '  +' + Math.round(sim.slingshotSpeed) + ' M/S';
  $('routeGuide').textContent = sim.mode==='binarySurvey'?sim.hint:next ? Math.round(next.s - sim.s) + ' M  ' + (Math.abs(next.x - sim.x) > 4 ? (next.x > sim.x ? '▶' : '◀') : '') + (Math.abs(next.y - sim.y) > 3 ? (next.y > sim.y ? '▲' : '▼') : '') + (next.kind === 'boost' ? '  BOOST' : next.kind === 'finish' ? '  FINISH' : '') : 'FINAL APPROACH';
  if(sim.wing&&sim.slingshotTimer>0)$('routeSling').textContent='SLING ×'+sim.slingshotChain;
  show($('routeGuide'),!sim.escortRelay||sim.escortRelay.status==='secured');
  if(sim.escortRelay){
    const r=sim.escortRelay;
    $('escortRelayStatus').textContent=r.guide(sim);
    const b=$('escortRelayAssist');
    b.disabled=r.status!=='approach'||state!=='playing';
    b.textContent=r.assist?'STEERING ASSIST ON':'STEERING ASSIST OFF';
    b.setAttribute('aria-pressed',String(r.assist));
  }
  $('routeHUD').style.boxShadow = sim.hurt > 0.2 ? 'inset 0 0 55px #ff3030' : sim.slingshotTimer > 0 ? 'inset 0 0 42px rgba(98,255,224,0.38)' : 'none';
  shakeMag = Math.max(0, shakeMag - frameRealDt * 2.2);
  course.draw(renderer, camera.aspect, save.settings.shake && !motionReduced() ? shakeMag : 0);

  // Project auto-locked targets & next gate diamond to HUD (with >= 28px overlap separation)
  const fl = $('flightLocks');
  if (fl) {
    const { locks, gate } = course.projectLocks(window.innerWidth, window.innerHeight);
    const placed = [];
    const declutter = (sx, sy) => {
      let x = clamp(sx, 28, window.innerWidth - 28);
      let y = clamp(sy, 52, window.innerHeight - 52);
      for (let pass = 0; pass < 3; pass++) {
        for (const p of placed) {
          if (Math.abs(x - p.x) < 64 && Math.abs(y - p.y) < 28) {
            y = y >= p.y ? p.y + 28 : p.y - 28;
          }
        }
      }
      y = clamp(y, 52, window.innerHeight - 52);
      placed.push({ x, y });
      return { x, y };
    };
    let html = '';
    for (const lk of locks) {
      // Don't move a weapon sight away from its actual target to fit a label.
      if(sim.wing){
        if(lk.sx<0||lk.sy<0||lk.sx>window.innerWidth||lk.sy>window.innerHeight)continue;
        const style='left:'+lk.sx.toFixed(1)+'px;top:'+lk.sy.toFixed(1)+'px';
        const kind=lk.kind==='mine'?' mine':'';
        html+='<div class="wingSight'+kind+(lk.primary?' primary':'')+'" style="'+style+'"></div>';
        continue;
      }
      const p = declutter(lk.sx, lk.sy);
      const cls = 'fLock' + (lk.primary ? ' primary' : '') + (lk.kind === 'rival' ? ' rival' : lk.kind === 'mine' ? ' mine' : '');
      html += '<div class="' + cls + '" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) + 'px"><span>' + lk.label + '</span><em>' + lk.dist + 'm</em></div>';
    }
    if (gate && gate.dist < 160) {
      const gp = sim.wing ? {x:gate.sx,y:gate.sy} : declutter(gate.sx, gate.sy);
      const gcls = 'fGateMark' + (gate.kind === 'boost' ? ' boost' : gate.kind === 'finish' ? ' finish' : '');
      html += '<div class="' + gcls + '" style="left:' + gp.x.toFixed(1) + 'px;top:' + gp.y.toFixed(1) + 'px"></div>';
    }
    fl.innerHTML = html;
  }

  if(sim.done){
    const wasTraining=training;
    const prevOpts = courseOpts;
    const quarantine=!!sim.wing||!!flightInputGuard?.active;
    exitCourse();
    // A held flight trigger should not fire a ground weapon on landing,
    // or drain the first missile of the next attempt.
    if(sim.wing){
      clearDockInput();
      if(sim.won)groundHandoffGuard=true;
    }
    if(!sim.won){
      audio.sfx('defeat');
      launchCourse(wasTraining, prevOpts, true, quarantine);
      const retryMsg = sim.wing ? (sim.hull<=0?'RETRY · MOVE OR BOOST WHEN WARNED':'RETRY · STEER TO LOCK · DESTROY '+sim.targetKills+' SHIPS') :
        sim.mode === 'race' ? 'RETRY · PLACE TOP 2 OR HIT 5 RINGS' :
        sim.mode === 'dogfight' ? 'RETRY · DESTROY ' + sim.targetKills + ' RAIDERS' :
        sim.mode === 'escort' ? (sim.escortRelay?.status==='missed'?'RETRY · CROSS THE WHITE CONVOY RELAY':'RETRY · PROTECT THE CONVOY') : 'RETRY · CROSS THREE RINGS AND SURVIVE';
      toast(retryMsg, 2600);
    }else if(wasTraining){
      failMissionToTitle();
      toast(sim.label + ' CLEAR · ' + (sim.mode === 'race' ? 'P' + sim.place + ' · ' : '') + sim.captured + ' RINGS · ' + sim.kills + ' KILLS', 3200);
    }else{
      run.score += sim.captured * 120 + sim.kills * 95 + (sim.mode === 'race' ? Math.max(0, (5 - sim.place) * 200) : 0);
      run.kills += sim.kills;
      audio.setMood(MISSIONS[missionIdx].district);
      completePhase();
    }
  }
}
let world = null;
let missionIdx = clamp(save.unlocked - 1, 0, MISSIONS.length - 1);
let threatNow = threatForMission(missionIdx); // progressive difficulty curve (tuning.js)
let runToken = 0; // generation counter: stale async timers compare against it and no-op
let enemies = [], pickups = [], pendingBooms = [];
let camYaw = Math.PI, camPitch = -0.06, fovKick = 0;
const boom=new Shoulder();
let hiddenFor=0,focus=null;
const weapons=['PISTOL','DUAL','SWORD'];
let shakeMag = 0, hitStopT = 0, hitStopScale = 1, frameRealDt = 0, elapsed = 0;
const combatFeelEnabled = enabledRuntimeFlag('combatFeel',previewSearch);
const gridOverdriveEnabled = enabledRuntimeFlag('gridOverdrive',previewSearch);
const gridMotionQuery = gridOverdriveEnabled ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const gridMotionReduced = () => !!gridMotionQuery?.matches;
// Explicit local observer only. No V2 storage writes or mission-state ownership transfer.
const missionLab = enabledRuntimeFlag('missionLab',previewSearch) ? new MissionLabBridge() : null;
const impactClock = new HitStopClock();
const motionQuery = combatFeelEnabled ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const recoilMotionQuery = verrinRecoilEnabled ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const recoilMotionReduced = () => !!recoilMotionQuery?.matches;
const joraMotionQuery=enabledRuntimeFlag('joraQuietExpression',previewSearch)?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
const joraMotionReduced=()=>!!joraMotionQuery?.matches;
const liraMotionQuery = enabledRuntimeFlag('liraVisualLab',previewSearch)?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
const liraMotionReduced=()=>!!liraMotionQuery?.matches;
const taroMotionQuery = enabledRuntimeFlag('taroVisualLab',previewSearch)?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
const taroMotionReduced=()=>!!taroMotionQuery?.matches;
const m07FxMotionQuery = m07ResonanceFxEnabled ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const m07FxMotionReduced = () => !!m07FxMotionQuery?.matches;
const osMotionQuery = motionQuery ?? recoilMotionQuery ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
const motionReduced = () => !!osMotionQuery?.matches;
// Hit-stop (game-feel): one owner; deadline only extends, slowest scale wins,
// decay/restore run on real time so overlapping hits never re-speed the game.
function triggerHitStop(dur, slow = 0.08) {
  if (combatFeelEnabled) { if (state === 'playing' && !course) impactClock.trigger(dur, slow, motionReduced()); return; }
  if (!(dur > 0)) return;
  hitStopT = Math.max(hitStopT, dur);
  hitStopScale = Math.min(hitStopScale, slow);
}
let lockedTarget = null;
let autoLockTarget = null;
const jetButton = document.querySelector(".tbtn.jump");
const run = {
  phaseIdx: 0, groupIdx: 0, groups: [], relayHp: 0, relayMax: 0, rescueIdx: 0,
  phaseStartPos: SPAWN.clone(), bossRef: null, bossBarks: new Set(),
  score: 0, combo: 0, maxCombo: 0, comboT: 0, kills: 0, shots: 0, hits: 0, damageTaken: 0,
  creditsEarned: 0, startT: 0, deaths: 0, finished: false,
  spawnGraceT: 0, slingshots: 0, disruption: null, choice: null, choiceOutcome: null,
  lastFewHintT: 0, lastFewCount: 0,
};
// Priority radio queue: Strategic (3) > Chorus (2) > Situational (1)
let radioQueue = [], radioT = 0, radioSeq = 0;
const radioCooldowns = new Map();
function radioFaction(name = '') {
  const s = String(name).toUpperCase();
  if (s.startsWith('VERRIN')) return 'verrin';
  if (s.startsWith('JORA')) return 'jora';
  if (s.startsWith('CAEL')) return 'cael';
  if (s.startsWith('LIRA')) return 'lira';
  if (s.startsWith('ASTRO')) return 'astronomer';
  if (s.startsWith('TARO') || s.startsWith('CHILD')) return 'taro';
  return 'lira';
}
function radioPriorityOf(name = '', text = '', opt = {}) {
  if (typeof opt.priority === 'number') return opt.priority;
  const s = (name + ' ' + text).toUpperCase();
  if (s.includes('WARDEN') || s.includes('CORE') || s.includes('RELAY') || s.includes('SKYSHACKLE') || s.includes('SURGE') || s.includes('SHELTER') || s.includes('SHIELD')) return 3;
  if (s.startsWith('ASTRO') || s.startsWith('JORA') || s.startsWith('CAEL') || s.startsWith('TARO')) return 2;
  return 1;
}
function formatRadioText(raw = '') {
  const clean = String(raw).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const words = clean.split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    const cand = cur ? cur + ' ' + w : w;
    if (cand.length <= 36) {
      lines[lines.length - 1] = cand;
    } else if (lines.length < 2) {
      lines.push(w.slice(0, 36));
    } else {
      let last = lines[1].slice(0, 35);
      if (last.length >= 35) last = last.replace(/\s+\S*$/, '') || last;
      lines[1] = last.slice(0, 35) + '…';
      break;
    }
  }
  return lines.join('\n');
}
function clearRadio(stopDuck = true) {
  radioQueue = [];
  radioT = 0;
  show($('radioBox'), false);
  if (stopDuck) audio.setRadioDuck(false);
}
function radio(name, text, dur = 3.4, opt = {}) {
  const key = name + ':' + text;
  const cdUntil = radioCooldowns.get(key) ?? -99;
  if (elapsed < cdUntil) return;
  radioCooldowns.set(key, elapsed + (opt.cooldown ?? 10));
  const priority = radioPriorityOf(name, text, opt);
  const ttl = opt.ttl ?? (priority >= 3 ? 12 : priority === 2 ? 9 : 6);
  radioQueue.push({ name, text: formatRadioText(text), dur, priority, seq: radioSeq++, expiresAt: elapsed + ttl });
  radioQueue.sort((a, b) => (b.priority - a.priority) || (a.seq - b.seq));
  if (radioQueue.length > 6) radioQueue.length = 6;
}
function updateRadio(dt) {
  if (radioT > 0) {
    radioT -= dt;
    if (radioT <= 0) {
      show($('radioBox'), false);
      audio.sfx('radioOff');
    } else {
      return;
    }
  }
  while (radioQueue.length && radioQueue[0].expiresAt < elapsed) radioQueue.shift();
  const next = radioQueue.shift();
  if (!next) {
    if (audio._radioDuckActive) audio.setRadioDuck(false);
    return;
  }
  const box = $('radioBox'), port = $('radioPortrait');
  const fac = radioFaction(next.name);
  if (box) box.className = fac;
  if (port) { port.className = fac; port.textContent = (next.name[0] || 'V').toUpperCase(); }
  $('radioName').textContent = next.name;
  $('radioText').textContent = next.text;
  show(box, true);
  radioT = next.dur;
  audio.setRadioDuck(true);
  audio.sfx('radioOn');
}

// ---------------- directional hit arcs ----------------
const hitArcs = [];
function spawnHitArc(fromPos) {
  const layer = $('hitArcLayer'); if (!layer || !fromPos) return;
  const dx = fromPos.x - hero.pos.x, dz = fromPos.z - hero.pos.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
  const rightComp = (dx / len) * -Math.cos(camYaw) + (dz / len) * Math.sin(camYaw);
  const fwdComp = (dx / len) * fwdX + (dz / len) * fwdZ;
  const ang = Math.atan2(rightComp, fwdComp) * 180 / Math.PI;
  const el = document.createElement('div');
  el.className = 'hitArc';
  el.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
  el.style.opacity = '1';
  layer.appendChild(el);
  hitArcs.push({ el, life: 0.5, max: 0.5 });
  if (hitArcs.length > 8) {
    const old = hitArcs.shift();
    old.el.remove();
  }
}
function updateHitArcs(dt) {
  for (let i = hitArcs.length - 1; i >= 0; i--) {
    const a = hitArcs[i];
    a.life -= dt;
    if (a.life <= 0) {
      a.el.remove();
      hitArcs.splice(i, 1);
    } else {
      a.el.style.opacity = String(clamp(a.life / a.max, 0, 1));
    }
  }
}
function clearHitArcs() {
  for (const a of hitArcs) a.el.remove();
  hitArcs.length = 0;
}

// ---------------- damage numbers ----------------
const dmgPool = [];
for (let i = 0; i < 26; i++) {
  const el = document.createElement('div'); el.className = 'dmgNum'; el.style.display = 'none';
  $('dmgLayer').appendChild(el);
  dmgPool.push({ el, pos: V(), life: 0 });
}
function dmgNumber(pos, text, cls = '') {
  const d = dmgPool.find((x) => x.life <= 0) || dmgPool[0];
  d.pos.copy(pos); d.pos.x += (Math.random() - 0.5) * 0.5; d.pos.y += Math.random() * 0.4;
  d.life = 0.85; d.el.textContent = text; d.el.className = 'dmgNum ' + cls; d.el.style.display = 'block';
}
function updateDmgNumbers(dt) {
  for (const d of dmgPool) {
    if (d.life <= 0) continue;
    d.life -= dt; d.pos.y += dt * 1.6;
    if (d.life <= 0) { d.el.style.display = 'none'; continue; }
    _v1.copy(d.pos).project(camera);
    if (_v1.z > 1) { d.el.style.display = 'none'; continue; }
    d.el.style.display = 'block';
    d.el.style.left = ((_v1.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    d.el.style.top = ((-_v1.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    d.el.style.opacity = String(clamp(d.life / 0.4, 0, 1));
  }
}
let hitmarkerT = 0;
function hitmarker(kind = '') {
  const h = $('hitmarker'); h.className = kind; h.style.opacity = '1'; hitmarkerT = kind === 'kill' ? 0.22 : 0.12;
}

// ---------------- enemies ----------------
function disposeModel(group) {
  group.traverse((o) => {
    if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); }
  });
}
function spawnEnemy(kind, x, z, slot) {
  const statKind = kind === 'hunter' ? 'drone' : kind === 'siege' ? 'walker' : kind; // variants reuse rigs/brains, override stats
  let model;
  if (statKind === 'drone') model = buildDrone();
  else if (statKind === 'walker') model = buildWalker();
  else if (statKind === 'turret') model = buildTurret();
  else if(statKind==='brute')model=buildSentinel(MISSIONS[missionIdx].phases[run.phaseIdx]?.name,sentinelPacks)??buildBrute();
  else if(statKind==='boss'&&MISSIONS[missionIdx].phases[run.phaseIdx]?.skyshackle)model=buildVayan(vayanPack)??buildBrute(true);
  else model = buildBrute(statKind === 'boss');
  const role=patrolRole(missionIdx+1,run.phaseIdx,run.groupIdx,slot,statKind);
  if(!model.sentinel&&!model.vayan)dressEnemy(model,kind,role);
  model.group.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData?.isOutline === true) { o.castShadow = false; return; }
    const cloneMat = (m) => {
      if (!m) return m;
      const cm = m.clone();
      if (cm.emissive) { cm.userData = cm.userData || {}; cm.userData.be = cm.emissive.getHex(); cm.userData.bi = cm.emissiveIntensity ?? 1; }
      return cm;
    };
    o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
  });
  const base = ENEMIES[kind] || ENEMIES[statKind] || ENEMIES.drone; // variant stats win; unknown kind never throws
  const elite = kind !== 'boss' && kind !== 'brute' && Math.random() < threatNow.eliteChance;
  let dmgMul = threatNow.dmgMul * (elite ? 1.35 : 1);
  if (ENEMIES[statKind]) dmgMul *= base.dmg / ENEMIES[statKind].dmg; // fold variant damage ratio in
  if (elite) model.group.scale.setScalar(1.12); // elites read bigger before they read harder
  if (kind === 'hunter') model.group.scale.multiplyScalar(0.85); // variants read at a glance
  else if (kind === 'siege') model.group.scale.multiplyScalar(1.15);
  const gy = world.groundHeight(x, z);
  const e = {
    role, kind: statKind, variant: kind !== statKind ? kind : null, model, mats: [], pos: V(x, gy, z), vel: V(), yaw: 0,
    hp: Math.round(enemyHp(kind, missionIdx) * (elite ? 1.7 : 1)), maxHp: 0, radius: base.radius, height: base.height,
    elite, dmgMul,
    fireCd: randRange(Math.random, 1.2, 2.6) / threatNow.aggression, burstLeft: 0, burstT: 0,
    state: 'chase', stateT: 0, attackCd: randRange(Math.random, 1.5, 3), attack: 'idle', attackT: -1,
    hurtT: 0, flashT: 0, deadT: -1, charging: false, dead: false, removeMe: false,
    touchCd: 0, strafeDir: Math.random() > 0.5 ? 1 : -1, strafeT: randRange(Math.random, 2, 4),
    targetRelay: false, enraged: false, speed: base.speed * threatNow.speedMul * (elite ? 1.15 : 1),
    navPath: null, navIdx: 0, navT: Math.random() * 0.5, navTX: 1e9, navTZ: 1e9,
    prevYaw: 0, bank: 0,
    centerY: statKind === 'drone' ? 2.6 : base.height * 0.55, hitR: base.radius + 0.35,
    animState: {},
  };
  if(statKind==='brute'){
    const phase=MISSIONS[missionIdx].phases[run.phaseIdx];
    if(phase.type==='boss')e.sentinelDuel=sentinelDuel(phase.name);
    if(e.sentinelDuel)e.signal=sentinelSignal(scene);
  }
  e.maxHp = e.hp;
  model.group.traverse((o) => {
    if (!o.isMesh || o.userData?.isOutline === true || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m && m.emissive) e.mats.push(m);
    }
  });
  const blobSizes = { drone: [3.0, 0.22], walker: [3.4, 0.5], turret: [2.6, 0.5], brute: [6.2, 0.55], boss: [7.2, 0.55] };
  const bs = blobSizes[statKind] || [3, 0.4];
  e.blob = makeBlobShadow(bs[0], bs[1]);
  scene.add(e.blob);
  model.group.position.copy(e.pos);
  if (statKind === 'drone') model.group.position.y = e.pos.y + 2.6;
  scene.add(model.group);
  enemies.push(e);
  effects.burst(V(x, e.pos.y + e.centerY, z), { count: 14, colors: [0x8df3ff, 0xffb13c], speed: 5, life: 0.4, size: 5, grav: 0 });
  return e;
}
function removeEnemy(e) {
  e.signal?.dispose();
  scene.remove(e.model.group); e.model.dispose?.(); disposeModel(e.model.group);
  if (e.blob) { scene.remove(e.blob); e.blob.material.dispose(); }
  const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  if (lockedTarget === e) lockedTarget = null;
  if (run.bossRef === e) { /* keep ref for phase logic */ }
}
function enemyCorePos(e, out) {
  if (e.model.parts.core) e.model.parts.core.getWorldPosition(out); else out.set(e.pos.x, e.pos.y + e.centerY, e.pos.z);
  return out;
}
function enemyCenter(e, out) { return out.set(e.pos.x, e.pos.y + e.centerY+(e.vortexLift||0), e.pos.z); }

function damageEnemy(e, dmg, hitPos, dir, opts = {}) {
  if (e.dead || state !== 'playing') return;
  if(e.choirEcho?.token===runToken&&!e.choirEcho.open){if(hitPos)effects.sparks(hitPos,null,4);return;}
  let crit = false;
  enemyCorePos(e, _v4);
  const coreR = e.kind === 'drone' ? 0.55 : e.kind === 'walker' ? 0.7 : e.kind === 'turret' ? 0.45 : e.kind === 'boss' ? 1.25 : 1.0;
  if (!opts.blade && (opts.forceCrit || (hitPos && hitPos.distanceTo(_v4) < coreR))) { dmg *= 2; crit = true; }
  if (e.state === 'stunned') dmg *= 1.5;
  if (e.shieldT > 0) { dmg *= 0.3; if (hitPos) effects.sparks(hitPos, null, 10); } // Skyshackle polarity shield
  if (crit) triggerHitStop(0.055, 0.14);        // core hit: medium tier
  if (opts.heavy) triggerHitStop(0.09, 0.08);   // heavy thump: large tier
  const breaksGuard=e.hp>e.maxHp*.42&&e.hp-dmg<=e.maxHp*.42&&!e.shieldT;
  if(dir){
    const power=breaksGuard?.49:opts.blade?.32:opts.heavy?.38:.13;
    e.impulse={x:dir.x*power,z:dir.z*power,t:0,duration:breaksGuard?.54:.24};
    if(breaksGuard&&e.kind==='walker'){
      e.stagger=.48;e.stateT=0;e.chargeWarn=0;
      effects.sparks(enemyCenter(e,V()),dir,17);
    }
  }
  e.hp -= dmg;
  e.hurtT = 0.4; e.flashT = 1;
  // knockback (drones/walkers budge, brutes barely)
  const kb = opts.knock ?? (e.kind === 'drone' ? 6 : e.kind === 'walker' ? 3 : e.kind === 'brute' || e.kind === 'boss' ? 0.6 : 0);
  if (dir) { e.vel.x += dir.x * kb; e.vel.z += dir.z * kb; if (opts.knockUp) e.vel.y += opts.knockUp; }
  if (hitPos) {
    dmgNumber(hitPos, String(Math.round(dmg)), crit ? 'crit' : '');
    effects.sparks(hitPos, dir ? _v3.copy(dir).multiplyScalar(-1) : null, crit ? 16 : 9);
  }
  audio.sfx(crit ? 'kill' : 'hit', { v: crit ? 0.9 : 0.7 });
  hitmarker(crit ? 'crit' : '');
  run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo); run.comboT = 3;
  run.score += Math.round(dmg * 2);
  if (e.hp <= 0) killEnemy(e, crit, hitPos);
  else if ((e.kind === 'boss' || e.kind === 'brute') && !e.enraged && e.hp < e.maxHp * 0.5) {
    e.enraged = true; e.speed *= 1.3; run.bossBarks.delete('50');
    banner('WARDEN ENRAGED', e.kind === 'boss' ? 'Core exposed — finish it!' : '', 1600, 3);
    audio.sfx('boss');
    effects.shockwave(V(e.pos.x, e.pos.y + 0.3, e.pos.z), 7, 0xff5030);
  } else if ((e.kind === 'boss' || e.kind === 'brute') && !e.enraged2 && e.hp < e.maxHp * 0.25) {
    e.enraged2 = true; e.speed *= 1.18; run.bossBarks.delete('25');
    banner('CORE CRITICAL', 'It\'s desperate — stay mobile!', 1600, 3);
    effects.shockwave(V(e.pos.x, e.pos.y + 0.3, e.pos.z), 6, 0xffb13c);
  }
}
function killEnemy(e, crit, hitPos) {
  e.signal?.dispose();
  e.dead = true; e.deadT = 0; e.hp = 0;
  run.kills++;
  hero.energy = Math.min(hero.stats.maxEnergy, hero.energy + 15);
  const mult = run.combo >= 30 ? 3 : run.combo >= 15 ? 2 : run.combo >= 7 ? 1.5 : 1;
  const est = ENEMIES[e.variant || e.kind] || ENEMIES[e.kind];
  const pts = Math.round(est.score * mult * (crit ? 1.25 : 1) * (e.elite ? 1.5 : 1));
  run.score += pts;
  const cred = Math.round(est.credits * (e.elite ? 1.5 : 1));
  save.credits += cred; run.creditsEarned += cred; persist();
  hitmarker('kill');
  const c = enemyCenter(e, _v1).clone();
  const big = e.kind === 'brute' || e.kind === 'boss';
  effects.explosion(c, big ? 2.2 : e.kind === 'walker' ? 1.3 : 0.8, e.kind === 'turret' ? 0xffb13c : 0xff9040);
  effects.voxelBurst(c, { count: big ? 42 : 22, colors: [0x4a5a7a, 0xc2612f, 0xe8dcc0, 0xff9040], box: big ? 2.3 : 1.4, speed: big ? 9 : 7 });
  audio.sfx(big ? 'explosion' : 'kill');
  shakeMag = Math.min(0.5, shakeMag + (big ? 0.35 : 0.08));
  if (!big) triggerHitStop(0.045, 0.18);
  if (big) { triggerHitStop(e.kind === 'boss' ? 0.15 : 0.12, 0.06); for (let i = 0; i < 3; i++) pendingBooms.push({ t: 0.22 + i * 0.22, x: c.x + (Math.random() - 0.5) * 3, y: c.y + (Math.random() - 0.5) * 2, z: c.z + (Math.random() - 0.5) * 3, scale: 1.4 }); }
  // loot
  const nSh = big ? 8 : 3;
  for (let i = 0; i < nSh; i++) spawnPickup('credit', c.x, c.y, c.z, Math.ceil(cred / nSh));
  if (big) { spawnPickup('health', c.x, c.y, c.z, 40); spawnPickup('energy', c.x, c.y, c.z, 35); }
  else if (Math.random() < 0.16) spawnPickup('health', c.x, c.y, c.z, 30);
  else if (Math.random() < 0.1) spawnPickup('energy', c.x, c.y, c.z, 35);
  if (lockedTarget === e) lockedTarget = null;
  if (e.kind === 'boss') { banner(e.choirEcho?'CHOIR CORE QUIET':'WARDEN DESTROYED', e.choirEcho?'Every recorded voice is free.':crit ? 'Core breach — textbook shot.' : '', 2400); }
}

// ---------------- pickups ----------------
const pickupGeos = {
  credit: new T.OctahedronGeometry(0.22),
  health: new T.BoxGeometry(0.42, 0.42, 0.42),
  energy: new T.CylinderGeometry(0.14, 0.14, 0.44, 8),
  shard: new T.OctahedronGeometry(0.34),
};
const pickupMats = {
  credit: new T.MeshStandardMaterial({ color: 0x2a1a02, emissive: 0xffb13c, emissiveIntensity: 2.0, flatShading: true }),
  health: new T.MeshStandardMaterial({ color: 0x0a2a12, emissive: 0x2fe06a, emissiveIntensity: 1.6, flatShading: true }),
  energy: new T.MeshStandardMaterial({ color: 0x02181f, emissive: 0x35e0ff, emissiveIntensity: 1.9, flatShading: true }),
  shard: new T.MeshStandardMaterial({ color: 0x1a0830, emissive: 0xb46bff, emissiveIntensity: 2.4, flatShading: true }),
};
function spawnPickup(kind, x, y, z, value, id = null) {
  const m = new T.Mesh(pickupGeos[kind], pickupMats[kind]);
  if (kind === 'health') {
    m.material = pickupMats.health;
    const cross = new T.Group();
    const w = new T.MeshBasicMaterial({ color: 0xeafff0 });
    const a = new T.Mesh(new T.BoxGeometry(0.34, 0.11, 0.45), w); const b = new T.Mesh(new T.BoxGeometry(0.11, 0.34, 0.45), w);
    cross.add(a, b); m.add(cross);
  }
  m.position.set(x, Math.max(y, world ? world.groundHeight(x, z) + 0.6 : y), z);
  scene.add(m);
  const pickup = { mesh: m, kind, value, id, pos: m.position, vel: V((Math.random() - 0.5) * 3, 2.5, (Math.random() - 0.5) * 3), t: 0, alive: true };
  pickups.push(pickup);
  return pickup;
}
function clearPickups() { for (const p of pickups) scene.remove(p.mesh); pickups = []; }
function updatePickups(dt) {
  const magnetR = hero.stats.magnetR;
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.t += dt;
    p.mesh.rotation.y += dt * 3.2;
    _v1.set(hero.pos.x, hero.pos.y + (p.kind === 'health' ? 0.9 : 1.1), hero.pos.z);
    const d = _v1.distanceTo(p.pos);
    if (d < magnetR && hero.deadT < 0) {
      _v2.subVectors(_v1, p.pos).normalize();
      p.vel.lerp(_v2.multiplyScalar(13), 1 - Math.exp(-6 * dt));
    } else {
      p.vel.y -= 9 * dt;
      const gy = (world ? world.groundHeight(p.pos.x, p.pos.z, p.pos.y) : 0) + 0.55;
      if (p.pos.y < gy) { p.pos.y = gy; p.vel.y = Math.abs(p.vel.y) * 0.35; p.vel.x *= 0.7; p.vel.z *= 0.7; }
    }
    p.pos.addScaledVector(p.vel, dt);
    p.mesh.position.y = p.pos.y + Math.sin(elapsed * 4 + i) * 0.07;
    if (d < 1.15 && hero.deadT < 0) {
      collectPickup(p);
      scene.remove(p.mesh); pickups.splice(i, 1);
      continue;
    }
    if (p.t > 22 && p.kind !== 'shard') { scene.remove(p.mesh); pickups.splice(i, 1); } // lore shards persist until found
  }
}
let healFlashT = 0;
function collectPickup(p) {
  if (p.kind === 'shard') {
    if (p.id && !save.shards.includes(p.id)) {
      save.shards.push(p.id); persist();
      audio.sfx('pickup');
      effects.burst(p.pos, { count: 20, colors: [0xb46bff, 0xffffff], speed: 4, life: 0.5, size: 6, grav: 0 });
      dmgNumber(_v1.set(hero.pos.x, hero.pos.y + 1.85, hero.pos.z), '◆ LORE SHARD', 'heal');
      if (exploring) {
        toast(`◆ LORE SHARD FOUND — ${shardProgressText()}`, 2800, 1);
        checkMiniObjectives();
      }
    }
  }
  else if (p.kind === 'credit') { save.credits += p.value; run.creditsEarned += p.value; persist(); audio.sfx('credit'); }
  else if (p.kind === 'health') {
    hero.hp = clamp(hero.hp + p.value, 0, hero.stats.maxHp);
    audio.sfx('pickup');
    effects.burst(p.pos, { count: 14, colors: [0x4dff7a, 0xffffff], speed: 3.6, life: 0.45, size: 5.5, grav: 0 });
    dmgNumber(_v1.set(hero.pos.x, hero.pos.y + 1.85, hero.pos.z), '+' + Math.round(p.value) + ' HULL', 'heal');
    healFlashT = 0.45;
    document.querySelector('.hpBar')?.classList.add('healflash');
  } else {
    hero.energy = clamp(hero.energy + p.value, 0, hero.stats.maxEnergy);
    ventWeaponHeat(25);
    audio.sfx('pickup');
  }
}

// ---------------- props: crates & barrels ----------------
function damageProp(prop, dmg, hitPos, dir) {
  if (!prop.alive) return;
  prop.hp -= dmg;
  if (hitPos) effects.burst(hitPos, { count: 8, colors: prop.kind === 'barrel' ? [0xffb13c, 0xffffff] : [0xc8a06a, 0x8a6a3e], speed: 5, life: 0.4, size: 5, grav: -8 });
  if (prop.hp > 0) return;
  if (prop.kind==='barrel'){prime(pendingBooms,prop,.03);return;}
  prop.alive = false; prop.mesh.visible = false;
  if (world.nav) world.nav.invalidate();
  if (prop.stash) onStashSmashed();
  if (prop.kind === 'crate') {
    effects.voxelBurst(V(prop.x, prop.y, prop.z), { count: 27, colors: [0xc8a06a, 0x8a6a3e, 0xa8845a], box: 1.15, speed: 6.5 });
    effects.smokePuff(V(prop.x, prop.y, prop.z), { count: 3, color: 0xa8916f, size: 1.6, life: 0.8, peak: 0.26 });
    audio.sfx('land');
    if (Math.random() < 0.75) { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) spawnPickup('credit', prop.x, prop.y + 0.4, prop.z, 2 + (Math.random() * 3 | 0)); }
    if (Math.random() < 0.18) spawnPickup('health', prop.x, prop.y + 0.4, prop.z, 30);
  }
}
function explodeBarrel(x, y, z, scale) {
  const c = V(x, y, z);
  effects.explosion(c, scale, 0xff6a2a);
  effects.voxelBurst(c, { count: 20, colors: [0xff8c3c, 0x8a8f9c, 0x55483a], box: 1.3, speed: 9 });
  audio.sfx('explosion');
  shakeMag = Math.min(0.6, shakeMag + 0.3);
  blast(c,5.5*scale,132,true);
}
function updatePendingBooms(dt) {
  for (let i = pendingBooms.length - 1; i >= 0; i--) {
    const b = pendingBooms[i]; b.t -= dt;
    if (b.t <= 0) {
      if (b.barrel) { if (b.barrel.alive) { b.barrel.alive = false; b.barrel.mesh.visible = false; world.nav?.invalidate(); explodeBarrel(b.x, b.y, b.z, b.scale || 1.5); } }
      else { effects.explosion(V(b.x, b.y, b.z), b.scale || 1.4, 0xffa040); audio.sfx('explosion'); }
      pendingBooms.splice(i, 1);
    }
  }
}

// M03 explicit review/production ground consequence owns only native C02, not C01
// flight or the original source choice/reward/progression. A failed optional
// mount falls back to the original relay and native waves, same paid choice.
function clearM03GroundOperation(){
  const d=m03GroundTrial;if(!d)return;m03GroundTrial=null;try{d.runtime.dispose();}catch(err){console.warn('M03 ground cleanup',err);}
}
function enterM03GroundOperation(ph){
  const gate=m03GroundGate(previewSearch,missionIdx,run.phaseIdx,ph,world,m03GroundAssets,runToken,run.finished,run.groupIdx,qaMissionSelect,typeof m03GroundCrossingReceipt!=='undefined'?m03GroundCrossingReceipt:null);
  if(!gate)return false;
  try{
    const runtime=createM03GroundOperation(world,m03GroundAssets,gate);
    m03GroundTrial={gate,runtime,action:false,stage:null,sourceDisruption:run.disruption,readT:null};
    run.disruption=null;marker.visible=false;
    setObjective('CONVOY — CHOOSE','One convoy, two routes','Choose the shuttle or Atlas; then meet the selected transport.');
    $('targetName').textContent='LOCAL LINK';$('targetWrap').classList.remove('hidden');
    return true;
  }catch(err){if(m03GroundTrial)run.disruption=m03GroundTrial.sourceDisruption;clearM03GroundOperation();console.warn('M03 ground mount fallback',err);return false;}
}
function stepM03GroundBeforeHero(){
  if(m03GroundTrial)m03GroundTrial.action=takeM03GroundAction(input);
}
function tickM03GroundOperation(dt,ph){
  const d=m03GroundTrial;if(!d)return false;
  if(d.gate.token!==runToken||missionIdx!==2||run.phaseIdx!==1||d.gate.phase!==ph||run.finished){clearM03GroundOperation();return true;}
  let handoff=false;
  try{
    const rt=d.runtime;
    if(run.choice?.resolved&&rt.snapshot(hero).selected===null){
      if(!rt.select(run.choiceOutcome,save.choices))throw Error('M03 original choice receipt mismatch');
    }
    const action=d.action;d.action=false;if(action&&hero.deadT<0)rt.action(hero);
    if(hero.deadT<0)rt.step(dt,hero,runToken);
    const snap=rt.snapshot(hero),label=snap.selected==='A'?'SHUTTLE RESCUE':snap.selected==='B'?'ATLAS RELAY ASSIST':'CONVOY — CHOOSE';
    if(snap.stage!==d.stage){d.stage=snap.stage;setObjective(label,snap.prompt,(({touch:'CUT',ps:'R1',xbox:'RB'})[input.device]||'E')+' · act near the transport or manifest');}
    setText('objSub',snap.prompt+' · LINK '+Math.ceil(snap.integrity)+'%');
    $('targetName').textContent='LOCAL LINK '+Math.ceil(snap.integrity)+'%';$('targetBarFill').style.width=snap.integrity+'%';
    run.relayHp=run.relayMax*snap.integrity/100;
    if(snap.target){marker.position.set(snap.target[0],snap.target[1]+3.2,snap.target[2]);marker.visible=snap.stage!=='done'&&snap.stage!=='failed';}
    for(const ev of rt.drainEvents())radio(ev.speaker,ev.line,3.4,{priority:3});
    if(snap.stage==='failed'){clearM03GroundOperation();marker.visible=false;run.relayRetry=.9;return true;}
    if(snap.stage==='done'){
      // The native result clears radio and HUD, so let the final manifest line
      // remain visible for active play once; pause/retry cannot silently settle.
      setText('objSub','TARO: I’ll keep the name.');
      if(d.readT===null){d.readT=1.8;return true;}
      if(hero.deadT<0)d.readT=Math.max(0,d.readT-Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0)));
      if(d.readT>0)return true;
      const receipt=rt.claim(runToken,ph,run.choiceOutcome,save.choices);
      if(!receipt||receipt.currencyDelta!==0||!receipt.completeSourcePhase)throw Error('M03 incomplete source handoff');
      m03GroundCommittedToken=runToken;clearM03GroundOperation();marker.visible=false;handoff=true;
    }
  }catch(err){
    clearM03GroundOperation();console.warn('M03 ground runtime fallback',err);
    run.disruption=d.sourceDisruption;run.relayHp=run.relayMax;run.groups=ph.groups;run.groupIdx=0;run.qaGroup=0;
    marker.position.set(world.relay.x,world.groundHeight(world.relay.x,world.relay.z)+6,world.relay.z);marker.visible=true;
    setObjective('DEFEND — RELAY',ph.text,'Destroy attackers · protect the relay core');spawnGroup(0);return true;
  }
  // Native commit errors are not optional runtime failures. Never reopen the
  // stock wave guard after a validated one-shot transport/manifest receipt.
  if(handoff)completePhase();
  return true;
}
// M15 native peaceful departure. Only exact completed C02 source or the
// separately validated physical recovery handoff may create the prior receipt.
function noteM15CabinRecovery(phase,token){
  if(missionIdx===14&&run.phaseIdx===1&&!run.finished&&phase===MISSIONS[14].phases[1]&&token===runToken)m15CabinRecoveryToken=token;
}
function clearM15CabinClosure(){
  const d=m15CabinTrial;if(!d)return;m15CabinTrial=null;try{d.runtime.dispose();}catch(err){console.warn('M15 cabin cleanup',err);}
}
function enterM15CabinClosure(ph){
  const gate=m15CabinGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,m15CabinPrior,world,m15CabinAssets,run.finished,qaMissionSelect,m15CabinBypassed);
  if(!gate)return false;
  try{
    const runtime=createM15CabinClosure(world,m15CabinAssets,gate,hero.pos);
    m15CabinTrial={gate,runtime,input:null,stage:null};
    setObjective('HOMECOMING — WINDOW','Walk to Lira beside the returned rover','E / CUT · interact; Q / LOCK · original encounter');
    return true;
  }catch(err){clearM15CabinClosure();console.warn('M15 cabin mount fallback',err);return false;}
}
function stepM15CabinBeforeHero(){if(m15CabinTrial)m15CabinTrial.input=takeM15CabinInput(input);}
function applyM15CabinView(){
  const d=m15CabinTrial;if(!d)return;
  const view=d.runtime.snapshot(hero).view;if(!view)return;
  camera.position.set(...view.eye);camera.lookAt(...view.target);
  if(Math.abs(camera.fov-58)>.01){camera.fov=58;camera.updateProjectionMatrix();}
}
function tickM15CabinClosure(dt,ph){
  const d=m15CabinTrial;if(!d)return false;
  if(d.gate.token!==runToken||missionIdx!==14||run.phaseIdx!==2||d.gate.phase!==ph||run.finished){clearM15CabinClosure();return true;}
  let handoff=false;
  try{
    const rt=d.runtime,c=d.input;d.input=null;
    if(c?.skip&&rt.skip()){m15CabinBypassed=true;clearM15CabinClosure();marker.visible=false;startStockBoss(ph);return true;}
    if(c?.action&&hero.deadT<0)rt.action(hero);
    if(hero.deadT<0)rt.step(dt,hero,runToken,c?.lookX,c?.lookY);
    const snap=rt.snapshot(hero);
    if(snap.stage!==d.stage){d.stage=snap.stage;setObjective('HOMECOMING — WINDOW',snap.prompt,(({touch:'CUT',ps:'R1',xbox:'RB'})[input.device]||'E')+' · interact; Q / LOCK · original encounter');}
    setText('objSub',snap.prompt);
    marker.visible=!!snap.target;if(snap.target)marker.position.set(snap.target[0],snap.target[1]+2.4,snap.target[2]);
    for(const ev of rt.drainEvents())radio(ev.speaker,ev.line,3.4,{priority:3});
    if(snap.done){
      const receipt=rt.claim(runToken,ph,m15CabinPrior);if(!receipt||receipt.currencyDelta!==0||!receipt.completeSourcePhase)throw Error('M15 cabin source handoff mismatch');
      m15CabinCommittedToken=runToken;clearM15CabinClosure();marker.visible=false;handoff=true;
    }
  }catch(err){clearM15CabinClosure();console.warn('M15 cabin runtime fallback',err);marker.visible=false;startStockBoss(ph);return true;}
  // Native settlement is outside optional cleanup/fallback.
  if(handoff)completePhase();
  return true;
}
// ---------------- world / mission loading ----------------
// Height haze patch on every standard/toon material in the arena (delayed
// fog beyond 37m, scaled by camera altitude) — shared by missions + Explore.
function applyHeightHaze() {
  const seen = new Set();
  world.group.traverse(o => {
    if (!o.isMesh || o.userData?.isOutline) return;
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      if ((!mat?.isMeshStandardMaterial && !mat?.isMeshToonMaterial) || mat.userData?.isOutline || seen.has(mat) || mat.userData.haze) continue;
      seen.add(mat); mat.userData.haze = true;
      const original = mat.onBeforeCompile;
      const prevKey = mat.customProgramCacheKey?.bind(mat);
      mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '-haze';
      mat.onBeforeCompile = (shader, r) => {
        if (original) original.call(mat, shader, r);
        shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
          #if defined(USE_FOG) && defined(FOG_EXP2)
            float altitude=cameraPosition.y-dot(vViewPosition,viewMatrix[1].xyz);
            float depth=max(0.,vFogDepth-28.)*fogDensity;
            float haze=1.-exp(-depth*depth*exp(-.018*max(0.,altitude)));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
          #endif`);
      };
      mat.needsUpdate = true;
    }
  });
}
function loadMissionWorld(idx) {
  if(typeof clearM03GroundOperation==='function')clearM03GroundOperation();
  if(typeof clearM15CabinClosure==='function')clearM15CabinClosure();
  if (typeof exploring !== 'undefined' && exploring) {
    exploring = false; clearNpcs(); show($('shardText'), false);
  }
  for (const e of [...enemies]) removeEnemy(e);
  enemies = []; clearPickups(); effects.clearBolts(); effects.clearTrail(); pendingBooms = [];
  lockedTarget = null; run.bossRef = null;
  if (world) world.dispose();
  marker.visible=false;
  const mission = MISSIONS[idx];
  const mood = idx % 3; // per-mission light/weather variant: low sun / noon / high sun
  const sunLift = [0.72, 1.0, 1.35][mood], fogMul = [1.18, 1.0, 0.84][mood];
  const sector = typeof sectorForMission === 'function' ? sectorForMission(idx) : null;
  const districtPalette = sector ? paletteForMission(mission.district, sector) : PALETTES[mission.district % 3];
  world=null;chapterGeographyFailure=null;
  if(chapterWorldReview(previewSearch,idx,true)){
    try{if(idx===11&&chapterWorldAssets)world=createM12TerraceWorld(scene,chapterWorldAssets,districtPalette);
      else if(idx===2&&m03RoadAssets)world=createM03RoadWorld(scene,m03RoadAssets,districtPalette);
      else if(idx===3&&m04GateAssets)world=createM04GateWorld(scene,m04GateAssets,districtPalette);
      else if(idx===8&&m09CraterAssets)world=createM09NativeWorld(scene,m09CraterAssets,districtPalette);
      else if(idx===9&&m10DepotAssets)world=createM10DepotWorld(scene,m10DepotAssets,districtPalette);
      else if(idx===12&&m13SurveyAssets)world=createM13SurveyStationWorld(scene,m13SurveyAssets,districtPalette);
      else if(idx===10&&m11FractureAssets)world=createM11FractureWorld(scene,m11FractureAssets,districtPalette);
      else if(idx===6&&m07ChannelAssets)world=createM07ChannelWorld(scene,m07ChannelAssets,districtPalette);
      else if(idx===7&&m08StationAssets)world=createM08ObservatoryStation(scene,m08StationAssets,districtPalette);
      else if(idx===13&&m14VaultAssets)world=createM14VaultWorld(scene,m14VaultAssets,districtPalette);
      else if(idx===17&&typeof m18ChapterAssets!=='undefined'&&m18ChapterAssets)world=createM18ChapterWorld(scene,m18ChapterAssets,districtPalette);
      else if(idx===14&&typeof m15NativeAssets!=='undefined'&&m15NativeAssets)world=createM15NativeCommunity(scene,m15NativeAssets,districtPalette);
      else if(idx===0&&m01DistrictAssets)world=createM01NocturneDistrict(scene,m01DistrictAssets,districtPalette);
      else if(idx===4&&m05MarketAssets)world=createM05ChapterWorld(scene,m05MarketAssets,districtPalette);
      else if(idx===5&&typeof m06NativeAssets!=='undefined'&&m06NativeAssets)world=createM06NativeGantry(scene,m06NativeAssets,districtPalette);
      else if(idx===15&&typeof m16NativeAssets!=='undefined'&&m16NativeAssets)world=createM16NativeLabyrinth(scene,m16NativeAssets,districtPalette);
      else if(idx===16&&m17ValeAssets)world=createM17ValeWorld(scene,m17ValeAssets,districtPalette);
      else if(idx===1&&typeof m02NativeAssets!=='undefined'&&m02NativeAssets)world=createM02NativeTerraces(scene,m02NativeAssets,districtPalette);}
    catch(err){chapterGeographyFailure='native world construction failed';console.warn('Chapter terrain unavailable; stock world retained',err);}
  }
  if(!world)world = buildWorld(scene, mission.district, templates, idx + 1, { mobile:input.isTouch, incursion: !!mission.incursion, sector, sunLift, gravPads: mission.gravPads || [], gateProgress: typeof save === 'undefined' ? 0 : save.unlocked });
  world.setGravPads?.(mission.gravPads || []);
  threatNow = threatForMission(idx);
  world.setReflections(!save.settings.ps2);
  const pal = (world?.chapterId==='M09.lunarCrater'||world?.chapterId==='M18.wayfinderTerrace'||world?.chapterId==='M05.meridianMarket'||world?.chapterId==='M16.mirrorLabyrinth')?world.pal:districtPalette;
  scene.fog = new T.FogExp2(pal.fog, pal.fogDensity * fogMul); // atmospheric scattering: exponential haze
  if (mission.incursion) { scene.fog.color.setHex(sector === 'vale' ? pal.fog : 0x2e6a8a); scene.fog.density = pal.fogDensity * fogMul * (sector === 'vale' ? 1.18 : 1.55); } // Vale Prime storm haze
  if(typeof applyHeightHaze==='function')applyHeightHaze();
  scene.background = new T.Color(pal.skyMid);
  sun.color.setHex(pal.sun); sun.intensity = pal.sunI;
  sun.position.set(pal.sunDir[0] * 2, pal.sunDir[1] * sunLift * 2, pal.sunDir[2] * 2);
  sunDirV.set(pal.sunDir[0], pal.sunDir[1] * sunLift, pal.sunDir[2]).normalize();
  sun.target.position.set(0, 0, 0);
  hemi.color.setHex(pal.hemiSky); hemi.groundColor.setHex(pal.hemiGnd); hemi.intensity = pal.hemiI;
  applyEnvironment(pal);
}
function resetHero(pos,campaign=false) {
  input.clearHeld();
  resetCombat();
  hero.pos.copy(pos); hero.vel.set(0, 0, 0);
  hero.stats = playerStats(save);
  hero.hp = hero.stats.maxHp; hero.energy = hero.stats.maxEnergy;
  hero.heat = 0; hero.overheated = false; hero.charges = hero.stats.dashCharges; hero.chargeT = 0;
  hero.deadT = -1; hero.dashT = 0; hero.iframesT = 0; hero.hurtT = 0; hero.meleeT = -1; hero.charge = 0;
  hero.yaw = Math.PI; hero.grounded = true; hero.jetT = 0; hero.flight = false; hero.chain = 0; hero.combo = 0;
  camYaw = Math.PI; camPitch = -0.06; boom.reset();
  if(campaign){
    world.approach=arrival(world);
    const a=world.approach;
    if(a){hero.pos.set(a.x,a.y,a.z);hero.yaw=camYaw=a.yaw;}
  }
}
// ---------------- exploration mode ----------------
// Free-roam district visits (title → Explore): a fixed-seed arena per
// district with no waves/objectives — hover the rooftops, smash terrace
// stashes, hunt lore shards at the dressing anchors, and talk to the
// merchants/wanderers living at the market stalls.
let exploring = false;
let exploreDistrict = 0;
let exploreShardTotal = 0;
const EXPLORE_GRAV_PADS = [[-15, 16, 0.35, -0.94, 1], [15, -18, -0.35, 0.94, 1]];
function shardProgressText() {
  const found = save.shards.filter((id) => id.startsWith(`d${exploreDistrict}-`)).length;
  return `◆ ${found}/${exploreShardTotal} LORE SHARDS`;
}
// ---- per-district mini-objectives (Explore): stashes / talks / shards ----
// Each completion pays salvage once; finishing all three clears the district.
const MINI_OBJECTIVES = [
  [{ id: 'stashes', label: 'Smash terrace stashes', goal: 2 }, { id: 'talks', label: 'Talk with the locals', goal: 3 }, { id: 'shards', label: 'Recover lore shards', goal: 4 }],
  [{ id: 'stashes', label: 'Smash terrace stashes', goal: 2 }, { id: 'talks', label: 'Talk with the locals', goal: 4 }, { id: 'shards', label: 'Recover lore shards', goal: 5 }],
  [{ id: 'stashes', label: 'Smash terrace + islet stashes', goal: 3 }, { id: 'talks', label: 'Talk with the locals', goal: 3 }, { id: 'shards', label: 'Recover lore shards', goal: 7 }],
];
const MINI_REWARD = 150, MINI_CLEAR_BONUS = 400;
function miniProgress(id) {
  if (id === 'shards') return save.shards.filter((s) => s.startsWith(`d${exploreDistrict}-`)).length;
  return save.mini?.[id]?.[String(exploreDistrict)] || 0;
}
function refreshExploreObjective() {
  if (!exploring) return;
  const done = save.mini.done[String(exploreDistrict)] || [];
  const parts = MINI_OBJECTIVES[exploreDistrict % 3].map((o) =>
    `${done.includes(o.id) ? '✓' : '○'} ${o.label.split(' ')[0]} ${Math.min(miniProgress(o.id), o.goal)}/${o.goal}`);
  setObjective('EXPLORE', DISTRICTS[exploreDistrict].name + ' — ' + DISTRICTS[exploreDistrict].sub, parts.join(' · '));
}
function checkMiniObjectives() {
  if (!exploring) return;
  const d = exploreDistrict, k = String(d);
  save.mini.done[k] = save.mini.done[k] || [];
  const done = save.mini.done[k];
  for (const obj of MINI_OBJECTIVES[d % 3]) {
    if (done.includes(obj.id) || miniProgress(obj.id) < obj.goal) continue;
    done.push(obj.id);
    save.credits += MINI_REWARD; persist();
    audio.sfx('pickup');
    toast(`◆ MINI-OBJECTIVE — ${obj.label} (+${MINI_REWARD}◈)`, 3000, 1);
  }
  if (done.length >= 3 && !done.includes('cleared')) {
    done.push('cleared');
    save.credits += MINI_CLEAR_BONUS; persist();
    banner('DISTRICT CLEARED', DISTRICTS[d].name.toUpperCase() + ` — +${MINI_CLEAR_BONUS}◈`, 2600, 1);
  }
  refreshExploreObjective();
}
function onStashSmashed() {
  if (!exploring) return;
  const k = String(exploreDistrict);
  save.mini.stashes[k] = Math.min(99, (save.mini.stashes[k] || 0) + 1);
  persist();
  checkMiniObjectives();
}
function loadExploreWorld(d) {
  for (const e of [...enemies]) removeEnemy(e);
  enemies = []; clearPickups(); effects.clearBolts(); effects.clearTrail(); pendingBooms = [];
  lockedTarget = null; run.bossRef = null;
  if (world) world.dispose();
  marker.visible = false;
  world = buildWorld(scene, d, templates, 101 + d * 7, { mobile: input.isTouch, gravPads: EXPLORE_GRAV_PADS, gateProgress: save.unlocked });
  world.setGravPads?.(EXPLORE_GRAV_PADS);
  world.setReflections(!save.settings.ps2);
  const pal = PALETTES[d % 3];
  scene.fog = new T.FogExp2(pal.fog, pal.fogDensity);
  applyHeightHaze();
  scene.background = new T.Color(pal.skyMid);
  sun.color.setHex(pal.sun); sun.intensity = pal.sunI;
  sun.position.set(pal.sunDir[0] * 2, pal.sunDir[1] * 2, pal.sunDir[2] * 2);
  sunDirV.set(pal.sunDir[0], pal.sunDir[1], pal.sunDir[2]).normalize();
  sun.target.position.set(0, 0, 0);
  hemi.color.setHex(pal.hemiSky); hemi.groundColor.setHex(pal.hemiGnd); hemi.intensity = pal.hemiI;
  applyEnvironment(pal);
}
function spawnShard(id, an) {
  const p = spawnPickup('shard', an.x, an.y, an.z, 0, id);
  if (p) p.vel.set(0, 0, 0); // placed shards hover in place, never scatter
}
function nearestShardDir() {
  let best = null, bd = Infinity;
  for (const p of pickups) {
    if (p.kind !== 'shard') continue;
    const d = (p.pos.x - hero.pos.x) ** 2 + (p.pos.z - hero.pos.z) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  if (!best) return null;
  const dx = best.pos.x - hero.pos.x, dz = best.pos.z - hero.pos.z;
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const deg = ((Math.atan2(dx, -dz) * 180 / Math.PI) + 360) % 360;
  return dirs[Math.round(deg / 45) % 8];
}
function startExplore(d) {
  exitCourse();
  runToken++;
  exploring = true; exploreDistrict = d;
  loadExploreWorld(d);
  resetHero(SPAWN.clone());
  hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
  run.score = 0; run.combo = 0; run.maxCombo = 0; run.comboT = 0; run.kills = 0; run.shots = 0; run.hits = 0;
  run.damageTaken = 0; run.creditsEarned = 0; run.startT = elapsed; run.deaths = 0; run.finished = false;
  run.slingshots = 0; run.choiceOutcome = null; run.disruption = null; run.choice = null;
  run.phaseIdx = 0; run.groupIdx = 0; run.groups = [];
  run.phaseStartPos.copy(SPAWN);
  clearRadio(); clearHitArcs(); hideChoiceUI();
  exploreShardTotal = world.exploreAnchors?.length || 0;
  exploreCurrentCount = exploreShardTotal;
  exploreDistrictTotals[String(d)] = exploreShardTotal;
  (world.exploreAnchors || []).forEach((an, i) => {
    const id = `d${d}-${i}`;
    if (!save.shards.includes(id)) spawnShard(id, an);
  });
  spawnNpcs();
  if (!save.explored[String(d)]) { save.explored[String(d)] = true; persist(); }
  $('missionTag').textContent = 'EXPLORE · ' + DISTRICTS[d].name.toUpperCase();
  checkMiniObjectives(); // refreshes the objective checklist (grants anything already earned)
  audio.setMood(d);
  showScreen(null);
  show($('hud'), true); show($('shardText'), true);
  state = 'playing';
  camera.fov = 62; camera.updateProjectionMatrix();
  banner('EXPLORE', DISTRICTS[d].name.toUpperCase(), 2200, 1);
  run.spawnGraceT = 2.0;
  input.requestLock();
  updateTouchVisibility();
}

// ---- exploration NPCs: stall merchants + wandering locals (cast clones) ----
const NPC_ACTORS = ['JORA', 'CAEL', 'LIRA', 'ASTRONOMER', 'TARO'];
const MERCHANT_LINES = [
  ['The market has gone quiet since the relay wars. Shards still hum on the rooftops, scout.', 'Follow the violet glow — start with the launch pad and the terrace stashes.', 'The aqueduct keeper swears the old gauntlet rings hide the best ones.'],
  ['Mind the vault steps, scout. The archive shards drift where the lamps lean.', 'Merchants talk, wanderers gossip — loudest signal wins.', 'Nocturne keeps its secrets high. Hover higher.'],
  ['Crystals sing when a shard is near. Listen with your radar, pilot.', 'The floating islets carry the oldest songs in Lumen.', 'Street level is for tourists. The skyline is ours.'],
];
const DISTRICT_LEADS = ['JORA', 'CAEL', 'ASTRONOMER']; // merchant at stall 0, per district
const GREETER_LINES = [
  ['Kestrel sits hot on the pad — foundry tuned, supposedly. Mind the intake glow.', 'Pad crew say the terrace stashes are picked clean. Reckon again, scout.', 'Watch the doorstep glow on your way down. Shards like company.'],
  ['Archives keep the pad logs, but the vault steps keep the shards.', 'Nocturne crews polish the landing ring nightly. Still drops violet sparks.', 'Follow the pad lights down, then look where the lamps lean.'],
  ['The pad hums in tune with the islets today. Listen for the harmony.', 'Crystal crews swear shards drift near the apartment doors at dusk.', 'Hover the pad ring slowly — one shard rides the beacon shadow.'],
];
const AMBIENT_LINES = [
  ['Spare a volt? The plaza lamps hum louder since the surge.', 'Grandad swears the old gauntlet rings still echo under the aqueduct.', 'Stall fruit is half price after the convoy lands. Word of honour.'],
  ['The archive steps glow violet some nights. Tourists never notice.', 'Mind your step near the vault — the lamps lean like tired sentries.', 'Heard a shard hum under the market awnings. Probably nothing.'],
  ['The islets sing when the wind harmonises. Best at dawn.', 'Crystal dust gets everywhere. Even in the bread. Especially the bread.', 'Skyline shards, street gossip — same rule, different altitude.'],
];
const npcs = [];
let merchantNpc = null;
let npcDialogueIdx = 0;
function clearNpcs() {
  for (const n of npcs) scene.remove(n.mesh); // cloned cast dressing: shared geo/mats stay with templates
  npcs.length = 0;
  merchantNpc = null;
  const pr = $('prompt'); if (pr) pr.textContent = '';
}
function spawnNpcs() {
  clearNpcs();
  const spots = world.npcSpots || [];
  let lead = DISTRICT_LEADS[exploreDistrict % 3];
  if (!cast[lead]) lead = NPC_ACTORS.find((k) => cast[k]) || lead;
  const pool = NPC_ACTORS.filter((k) => k !== lead);
  const plazaPts = spots.filter((s) => s.kind === 'plaza').map((s) => ({ x: s.x, z: s.z }));
  let pi = 0, stallIdx = 0;
  for (const s of spots) {
    let role = 'wander', key = null;
    if (s.kind === 'pad') { role = 'greeter'; key = pool[pi++ % pool.length]; }
    else if (s.kind === 'gate') { role = 'gate'; key = pool[pi++ % pool.length]; }
    else if (s.kind === 'plaza') { role = 'roam'; key = pool[pi++ % pool.length]; }
    else if (stallIdx++ === 0) { role = 'merchant'; key = lead; }
    else key = pool[pi++ % pool.length];
    const src = cast[key];
    if (!src) continue;
    const mesh = src.clone(true);
    if (key === 'TARO') mesh.scale.setScalar(0.79);
    else if (key === 'ASTRONOMER') mesh.scale.setScalar(1.14);
    mesh.position.set(s.x, world.groundHeight(s.x, s.z, 999), s.z);
    mesh.rotation.y = Math.atan2(s.x, s.z); // face the plaza (cast forward is -Z)
    scene.add(mesh);
    const npc = {
      mesh, key, role,
      home: { x: s.x, z: s.z }, target: null, wait: Math.random() * 2,
      speed: role === 'roam' ? 1.5 + Math.random() * 0.4 : 0.7 + Math.random() * 0.5,
      phase: Math.random() * TAU, talkCd: 0, lineIdx: (Math.random() * 3) | 0,
      wp: (Math.random() * Math.max(1, plazaPts.length)) | 0,
      waypoints: role === 'roam' ? plazaPts : null,
    };
    npcs.push(npc);
    if (role === 'merchant') merchantNpc = npc;
  }
}
function faceTowardObj(mesh, tx, tz, dt, rate = 7) {
  const want = Math.atan2(-(tx - mesh.position.x), -(tz - mesh.position.z)); // cast forward is -Z
  mesh.rotation.y = angleLerp(mesh.rotation.y, want, Math.min(1, dt * rate));
}
function npcStepToward(npc, tx, tz, dt) {
  const mp = npc.mesh.position;
  const dx = tx - mp.x, dz = tz - mp.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.05) return true;
  faceTowardObj(npc.mesh, tx, tz, dt);
  mp.x += (dx / dist) * npc.speed * dt;
  mp.z += (dz / dist) * npc.speed * dt;
  return dist < 0.6;
}
function talkToMerchant(npc) {
  const lines = MERCHANT_LINES[exploreDistrict % 3];
  const line = lines[npcDialogueIdx++ % lines.length];
  radio(npc.key === 'LIRA' ? 'LIRA / RADIO' : npc.key, line, 4.2);
  audio.sfx('ui');
  const dir = nearestShardDir();
  if (dir) setTimeout(() => { if (exploring) toast(`◆ Nearest shard signal: ${dir.toUpperCase()} — watch the radar diamond`, 3200, 1); }, 2800);
}
function talkToNpc(npc) {
  if (exploring) { // every conversation counts toward the district mini-objectives
    const k = String(exploreDistrict);
    save.mini.talks[k] = Math.min(99, (save.mini.talks[k] || 0) + 1);
    persist();
    checkMiniObjectives();
  }
  if (npc.role === 'merchant') { talkToMerchant(npc); return; }
  let line;
  if (npc.role === 'gate') {
    const opened = [4, 8, 12, 16].filter((t) => save.unlocked >= t + 2).length;
    line = opened >= 4
      ? 'All four quarter gates stand open. The Hollow Gate itself is next, scout.'
      : `${opened} of 4 quarter gates open — the dividers part as your record grows.`;
  } else {
    const lines = (npc.role === 'greeter' ? GREETER_LINES : AMBIENT_LINES)[exploreDistrict % 3];
    line = lines[npc.lineIdx++ % lines.length];
  }
  radio(npc.key === 'LIRA' ? 'LIRA / RADIO' : npc.key, line, 4.2);
  audio.sfx('ui');
}
function updateNpcs(dt) {
  if (!exploring) return;
  let promptText = '';
  let nearest = null, nearestD = 3.4;
  for (const npc of npcs) {
    npc.talkCd = Math.max(0, npc.talkCd - dt);
    const mp = npc.mesh.position;
    const dh = Math.hypot(hero.pos.x - mp.x, hero.pos.z - mp.z);
    if (dh < nearestD) { nearestD = dh; nearest = npc; }
    const stationary = npc.role === 'merchant' || npc.role === 'greeter' || npc.role === 'gate';
    const moving = !stationary && dh >= 4.5;
    if (dh < (npc.role === 'merchant' ? 6 : 4.5)) faceTowardObj(npc.mesh, hero.pos.x, hero.pos.z, dt);
    else if (moving) {
      if (npc.role === 'roam' && npc.waypoints?.length) {
        if (npc.wait > 0) npc.wait -= dt;
        else {
          const wp = npc.waypoints[npc.wp % npc.waypoints.length];
          if (npcStepToward(npc, wp.x, wp.z, dt)) { npc.wp++; npc.wait = 0.8 + Math.random() * 1.8; }
        }
      } else if (npc.target) {
        if (npcStepToward(npc, npc.target.x, npc.target.z, dt)) { npc.target = null; npc.wait = 1 + Math.random() * 3; }
      } else {
        npc.wait -= dt;
        if (npc.wait <= 0) {
          const a = Math.random() * TAU, r = 1 + Math.random() * 3;
          npc.target = { x: npc.home.x + Math.cos(a) * r, z: npc.home.z + Math.sin(a) * r };
        }
      }
    }
    const bobbing = moving && (npc.wait <= 0 || npc.target);
    mp.y = world.groundHeight(mp.x, mp.z, 999) + (bobbing ? Math.abs(Math.sin(elapsed * 6 + npc.phase)) * 0.045 : 0);
  }
  if (nearest) {
    promptText = 'E — TALK TO ' + nearest.key;
    if (input.pressed.has('melee') && nearest.talkCd <= 0) { talkToNpc(nearest); nearest.talkCd = 3; }
  }
  const pr = $('prompt');
  if (pr && pr.textContent !== promptText) pr.textContent = promptText;
}

// ---------------- phases ----------------
// Experimental local opt-in: only replace M02's final exploration/reach environment.
function enterM02CanyonTrial(idx, ph) {
  if(world?.isM02Canyon || !useM02Canyon(previewSearch,missionIdx,idx,ph?.type,m02CanyonAssets||m02GliderAssets)) return;
  let candidate;
  try {
    if(!enabledRuntimeFlag('m02Terrace',previewSearch)&&useM02Glider(previewSearch,missionIdx,idx,ph?.type,m02GliderAssets)) {
      try { candidate=createM02GliderWorld(scene,m02GliderAssets,world.pal,{helperFactory:()=>cast.TARO}); }
      catch(err){console.warn('M02 glider trial unavailable; using base canyon',err);}
    }
    if(!candidate)candidate=createM02World(scene,m02CanyonAssets,world.pal);
  }
  catch(err){ console.warn('M02 canyon trial unavailable; keeping original world',err);return; }
  const previous=world;
  for(const e of [...enemies]) removeEnemy(e);
  enemies=[];effects.clearBolts();effects.clearTrail();pendingBooms=[];lockedTarget=null;run.bossRef=null;
  world=candidate;previous.dispose();
  hero.pos.set(...world.spawn);hero.vel.set(0,0,0);
  Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,fireBuffer:0,duel:null,rush:null,meleeT:-1,airDashUsed:false});
  hero.yaw=camYaw=Math.PI;camPitch=-.06;boom.reset();
  // Do not award, delete, reset or duplicate existing pickup values. Move survivors to the entry shelf.
  pickups.forEach((p,i)=>{p.pos.set(...world.carryoverPosition(i));p.vel.set(0,0,0);});
}
function enterM09ObservatoryTrial(idx,ph){
  if(world?.isM09Observatory||!useM09Observatory(previewSearch,missionIdx,idx,ph?.type,m09ObservatoryAssets,m09SourceReceipts))return;
  let candidate;
  try{
    const actor=m09ObservatoryAssets.actor?{}:{astronomerFactory:()=>cast.ASTRONOMER};
    candidate=createM09ObservatoryWorld(scene,m09ObservatoryAssets,world.pal,{sourceEvidence:m09SourceReceipts,runId:'m09-campaign-'+runToken,priorQuietDiscovery:m09QuietCompletedToken===runToken,...actor});
  }catch(err){console.warn('Optional M09 observatory unavailable; source reach unchanged',err);return;}
  const previous=world;
  for(const e of [...enemies])removeEnemy(e);
  enemies=[];effects.clearBolts();effects.clearTrail();pendingBooms=[];lockedTarget=null;run.bossRef=null;
  world=candidate;previous.dispose();
  hero.pos.set(...world.spawn);hero.vel.set(0,0,0);
  Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,fireBuffer:0,duel:null,rush:null,meleeT:-1,airDashUsed:false});
  hero.yaw=camYaw=Math.PI;camPitch=-.06;boom.reset();
  pickups.forEach((p,i)=>{p.pos.set(...world.carryoverPosition(i));p.vel.set(0,0,0);});
}
// Optional M13 chart-spur reach borrows, rather than destroys, the original upload arena.
function enterM13ChartTrial(idx,ph){
  if(world?.isM13Chart||!canMountM13Chart(previewSearch,missionIdx,idx,ph,runToken,m13ChartAssets,m13SourceReceipt,run.finished)||enemies.length)return;
  const previous=world;let candidate,lease;
  try{candidate=createM13ChartWorld(scene,m13ChartAssets,previous.pal,{sourceEvidence:m13SourceReceipt.evidence,runId:'m13-campaign-'+runToken,requireSurveyChart:typeof URLSearchParams==='function'&&new URLSearchParams(previewSearch).get('m13BinarySurvey')==='1'});
    candidate.sourceHeroOrigin=hero.pos.clone();lease=claimM13StockWorld(previous,candidate,pickups);candidate.sourceLease=lease;
  }catch(err){try{candidate?.dispose();}catch{}console.warn('Optional M13 chart unavailable; original reach remains',err);return;}
  world=candidate;effects.clearBolts();effects.clearTrail();pendingBooms=[];lockedTarget=null;run.bossRef=null;
  hero.pos.set(...world.spawn);hero.vel.set(0,0,0);
  Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,fireBuffer:0,duel:null,rush:null,meleeT:-1,airDashUsed:false});
  hero.yaw=camYaw=Math.PI;camPitch=-.06;boom.reset();
}
function leaveM13ChartTrial(nextIdx){
  if(!world?.isM13Chart||nextIdx===1)return;
  const candidate=world,source=candidate.sourceLease.restore(pickups);if(!source)throw Error('M13 source lease already retired');
  world=source;try{world.setReflections(!save.settings.ps2);}catch{}
  hero.pos.copy(candidate.sourceHeroOrigin);
  // The source reach was genuinely completed at the mapped grounded chart beacon.
  // Return the player to the exact equivalent original observatory coordinates before the real upload wave.
  if(nextIdx===2){const [x,z]=MISSIONS[12].phases[1].pos;try{const y=world.groundHeight(x,z,999);if(Number.isFinite(y))hero.pos.set(x,y,z);}catch{}}
  hero.vel.set(0,0,0);Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,meleeT:-1,airDashUsed:false});
  camYaw=Math.PI;camPitch=-.06;boom.reset();groundHandoffGuard=true;
}
function enterM16LastGateTrial(idx,ph){
  if(world?.isM16LastGate||!canMountM16LastGate(previewSearch,missionIdx,idx,ph,runToken,m16LastGateAssets,m16SourceReceipt,run.finished)||enemies.length)return;
  const previous=world;let candidate,lease;
  const envState={
    fog:scene.fog,
    background:scene.background?.clone?scene.background.clone():null,
    sunColor:sun.color.getHex(),sunI:sun.intensity,sunPos:sun.position.clone(),
    hemiSky:hemi.color.getHex(),hemiGnd:hemi.groundColor.getHex(),hemiI:hemi.intensity,
    pal:previous.pal,
  };
  try{
    candidate=createM16LastGateWorld(scene,m16LastGateAssets,{sourcePal:previous.pal,sourceEvidence:m16SourceReceipt.evidence,runId:'m16-campaign-'+runToken,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches});
    candidate.sourceHeroOrigin=hero.pos.clone();
    lease=claimM16StockWorld(previous,candidate,pickups,envState);
    candidate.sourceLease=lease;
  }catch(err){try{candidate?.dispose();}catch{}console.warn('Optional M16 Last Gate unavailable; original reach remains',err);return;}
  world=candidate;effects.clearBolts();effects.clearTrail();pendingBooms=[];lockedTarget=null;run.bossRef=null;
  scene.fog=new T.FogExp2(world.pal.fog,world.pal.fogDensity);
  scene.background=new T.Color(world.pal.skyMid);
  sun.color.setHex(world.pal.sun);sun.intensity=world.pal.sunI;
  sun.position.set(world.pal.sunDir[0],world.pal.sunDir[1],world.pal.sunDir[2]);
  hemi.color.setHex(world.pal.hemiSky);hemi.groundColor.setHex(world.pal.hemiGnd);hemi.intensity=world.pal.hemiI;
  try{applyEnvironment(world.pal);}catch{}
  hero.pos.set(...world.spawn);hero.vel.set(0,0,0);
  Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,fireBuffer:0,duel:null,rush:null,meleeT:-1,airDashUsed:false});
  hero.yaw=camYaw=Math.PI;camPitch=-.06;boom.reset();clearDockInput();groundHandoffGuard=true;
}
function leaveM16LastGateTrial(nextIdx){
  if(!world?.isM16LastGate||nextIdx===1)return;
  const candidate=world,envState=candidate.sourceLease.envState,source=candidate.sourceLease.restore(pickups);
  if(!source)throw Error('M16 source lease already retired');
  world=source;try{world.setReflections(!save.settings.ps2);}catch{}
  if(envState){
    scene.fog=envState.fog;
    if(envState.background)scene.background=envState.background;
    sun.color.setHex(envState.sunColor);sun.intensity=envState.sunI;sun.position.copy(envState.sunPos);
    hemi.color.setHex(envState.hemiSky);hemi.groundColor.setHex(envState.hemiGnd);hemi.intensity=envState.hemiI;
    try{applyEnvironment(envState.pal||PALETTES[MISSIONS[missionIdx].district%3]);}catch{}
  }
  hero.pos.copy(candidate.sourceHeroOrigin);
  // Return player to the exact stock M16 reach coordinates before native THE HOLLOW CHOIR boss phase.
  if(nextIdx===2){const [x,z]=MISSIONS[15].phases[1].pos;try{const y=world.groundHeight(x,z,999);if(Number.isFinite(y))hero.pos.set(x,y,z);}catch{}}
  hero.vel.set(0,0,0);Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,meleeT:-1,airDashUsed:false});
  camYaw=Math.PI;camPitch=-.06;boom.reset();groundHandoffGuard=true;
}
function recoverM02Trial() {
  if((!world?.isM02Canyon&&!world?.isM09Observatory&&!world?.isM13Chart&&!world?.isM16LastGate)||!world.needsRecovery(hero.pos))return;
  let spawn=world.spawn;
  if(world.isM02Glider)spawn=world.recoverGlider();
  if(world.isM09Observatory&&world.m09OptionalActive)try{spawn=world.recoverM09();}catch(err){world.disableM09();console.warn('M09 optional recovery fallback',err);}
  if(world.isM13Chart&&world.m13OptionalActive)try{spawn=world.recoverM13();}catch(err){world.disableM13();console.warn('M13 optional recovery fallback',err);}
  if(world.isM16LastGate&&world.m16OptionalActive)try{spawn=world.recoverM16();}catch(err){world.disableM16();console.warn('M16 optional recovery fallback',err);}
  hero.pos.set(...spawn);hero.vel.set(0,0,0);
  Object.assign(hero,{flight:false,grounded:true,takeoff:0,dashT:0,jetT:0,dashBuffer:0,airDashUsed:false});
  camYaw=Math.PI;camPitch=-.06;boom.reset();
  toast(world.isM16LastGate?'LAST GATE — SAFE RECOVERY':world.isM13Chart?'CHART SPUR — SAFE RECOVERY':world.isM09Observatory?'OBSERVATORY — SAFE RECOVERY':'CANYON ENTRY — SAFE RECOVERY',1200);
}
function currentObjectivePos() {
  if (typeof exploring !== 'undefined' && exploring) { // guidance arrow tracks the nearest uncollected lore shard
    let best = null, bd = Infinity;
    for (const p of pickups) {
      if (p.kind !== 'shard') continue;
      const d = (p.pos.x - hero.pos.x) ** 2 + (p.pos.z - hero.pos.z) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best ? _v1.set(best.pos.x, 0, best.pos.z) : null;
  }
  if(typeof world!=='undefined'&&world?.m14WorkerRescue)return _v1.set(...world.m14WorkerRescue.status(hero).point);
  if(typeof world!=='undefined'&&world?.m14RelayPulse){const p=world.m14RelayPulse.status(hero).point;return _v1.set(p[0],world.groundHeight(...p,.15),p[1]);}
  if(typeof world!=='undefined'&&world?.m12TerraceSurvey){const p=world.m12TerraceSurvey.status(hero).point;return _v1.set(p[0],world.groundHeight(...p),p[1]);}
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  if (!ph) return null;
  if (ph.type === 'reach') return (world?.isM02Canyon||world?.isM09Observatory||world?.isM13Chart||world?.isM16LastGate) ? _v1.set(...world.target) : _v1.set(ph.pos[0], 0, ph.pos[1]);
  if (ph.type === 'rescue') { const p = ph.points[run.rescueIdx]; return p ? _v1.set(p[0], 0, p[1]) : null; }
  if (ph.type === 'defend' && world.relay) return _v1.set(world.relay.x, 0, world.relay.z);
  if (ph.type === 'boss' && run.bossRef && !run.bossRef.dead) return _v1.set(run.bossRef.pos.x, 0, run.bossRef.pos.z);
  if (ph.type === 'wave' || ph.type === 'defend') {
    let best = null, bd = Infinity;
    for (const e of enemies) { if (e.dead) continue; const d = (e.pos.x - hero.pos.x) ** 2 + (e.pos.z - hero.pos.z) ** 2; if (d < bd) { bd = d; best = e; } }
    if (best) return _v1.set(best.pos.x, 0, best.pos.z);
  }
  return null;
}
function setObjective(title, text, sub = '') {
  $('objTitle').textContent = title; $('objText').textContent = text; $('objSub').textContent = sub;
}
// Live moral choice world beacons (emerald zoneA / amber zoneB)
const choiceMarkers = [0, 1].map((idx) => {
  const g = new T.Group();
  const col = idx === 0 ? 0x34d399 : 0xffb13c;
  const ring = new T.Mesh(new T.TorusGeometry(2.6, 0.14, 6, 28), new T.MeshBasicMaterial({ color: col }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; g.add(ring);
  const pil = new T.Mesh(new T.CylinderGeometry(0.45, 0.8, 12, 10, 1, true),
    new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  pil.position.y = 6; g.add(pil);
  const dia = new T.Mesh(new T.OctahedronGeometry(0.6), new T.MeshBasicMaterial({ color: col }));
  dia.position.y = 2.4; g.add(dia);
  g.visible = false;
  scene.add(g);
  return { group: g, dia, ring };
});
function hideChoiceUI() {
  show($('choiceHud'), false);
  for (const cm of choiceMarkers) cm.group.visible = false;
}
function resolveChoice(branch, timedOut = false) {
  if (!run.choice || run.choice.resolved || (run.m04Gate&&!run.m04Gate.choiceReady)) return;
  const c = run.choice;
  c.resolved = true;
  hideChoiceUI();
  const isA = branch === 'A';
  const flag = isA ? c.flagA : c.flagB;
  const reward = isA ? c.rewardA : c.rewardB;
  const bark = isA ? c.barkA : c.barkB;
  const title = isA ? c.titleA : c.titleB;
  save.choices = save.choices || {};
  save.choices[c.id] = flag;
  save.credits += reward;
  run.creditsEarned += reward;
  persist();
  run.choiceOutcome = { id: c.id, title, flag, reward };
  missionLab?.choice(missionIdx,run.phaseIdx,runToken,c.id,isA?'A':'B');
  audio.sfx('gate');
  effects.starburst(V(hero.pos.x, hero.pos.y + 1.2, hero.pos.z), 1.6, isA ? 0x34d399 : 0xffb13c);
  toast((timedOut ? 'AUTO-BRANCH: ' : 'CHOICE: ') + title.toUpperCase() + ' (+◈' + reward + ')', 2200, 3);
  radio('LIRA / RADIO',typeof m03GroundTrial!=='undefined'&&m03GroundTrial?(isA?'Shuttle crew awaiting help. Keep the west lane open.':'Local recovery dispatched. Link the Atlas capacitor.'):bark, 3.2, { priority: 3 });
}
function spawnGroup(groupIdx) {
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  const groups = ph.groups || [];
  if (groupIdx >= groups.length) return;
  run.spawnGraceT = 2.0;
  const [kind, count] = groups[groupIdx];
  const relayAvoid = ph.type === 'defend' && world.relay ? [[world.relay.x, world.relay.z]] : [];
  const defaults=groupIdx===0&&ph.openingGuard?[ph.openingGuard]:world.spawnPoints(count, kind === 'turret' ? 16 : 18, 46, [...relayAvoid, [hero.pos.x, hero.pos.z]]);
  // A second defense wave can have the same size as the opening patrol.
  const pts=!groupIdx&&ph.type==='wave'&&world.approach?openingPatrol(world,m,hero.pos,defaults):defaults;
  pts.forEach(([x, z], i) => {
    const e = spawnEnemy(variantFor(m.district, kind, Math.random()), x, z, i);
    if (ph.type === 'defend' && kind !== 'turret' && i % 2 === 0) e.targetRelay = true;
  });
  if(!groupIdx&&ph.openingGuard){
    const key=({touch:'CUT',ps:'R1',xbox:'RB'})[input.device]||'E';
    toast('Tap '+key+' three times as the guard closes',2400);
  }
  if (groupIdx > 0) {
    showWaveBadge('WAVE ' + (groupIdx + 1) + ' — ' + count + ' HOSTILES');
    audio.sfx('wave');
  } else {
    showWaveBadge('WAVE 1 — ' + count + ' HOSTILES', 2200);
  }
}
function startPhase(idx, group = 0) {
  if(typeof clearM15CabinClosure==='function')clearM15CabinClosure();
  if(typeof world!=='undefined'){world?.m14WorkerRescue?.close();world?.m14RelayPulse?.close();}
  if(typeof clearM04Calibration==='function')clearM04Calibration();
  if(typeof clearM08StationAccess==='function')clearM08StationAccess();
  if(typeof world!=='undefined')world?.m12TerraceSurvey?.close();
  if(typeof clearM03GroundOperation==='function')clearM03GroundOperation();
  run.relayRetry = 0;
  if(world?.isM13Chart&&idx!==1)leaveM13ChartTrial(idx);
  if(world?.isM16LastGate&&idx!==1)leaveM16LastGateTrial(idx);
  if (combatFeelEnabled) impactClock.reset();
  run.phaseIdx = idx; run.groupIdx = 0; run.rescueIdx = 0; run.surgeFired = false;
  run.spawnGraceT = 2.0;
  run.lastFewCount = 0;
  const m = MISSIONS[missionIdx];
  const ph = m.phases[idx];
  if (qaMissionSelect && Number.isInteger(group) && group > 0 && group < ph.groups?.length) run.groupIdx = group;
  run.qaGroup = run.groupIdx;
  enterM02CanyonTrial(idx,ph);
  enterM09ObservatoryTrial(idx,ph);
  enterM13ChartTrial(idx,ph);
  enterM16LastGateTrial(idx,ph);
  missionLab?.phaseEntered(missionIdx,idx,runToken);
  run.phaseStartPos.copy(hero.pos);
  if(world?.approach)run.phaseStartYaw=camYaw;
  marker.visible = false;
  show($('bossWrap'), false);
  show($('enemyEdgeArrow'), false);
  $('targetWrap').classList.add('hidden');
  $('relayThreats').replaceChildren();
  if (world.relay) world.removeRelay();
  // hide rescue beacons & live choice HUD
  world.beacons.forEach((b, i) => world.setBeacon(i, 0, 0, false));
  run.disruption = (m.disruption && m.disruption.phaseIdx === idx)
    ? { ...m.disruption, cd: m.disruption.intervalSec || 15, warnT: 0 }
    : null;
  if((world?.chapterId==='M03.canyonDepot'&&restoredM03Choice(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices))||(world?.chapterId==='M04.prismGateCauseway'&&restoredM04Choice(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices))||(world?.chapterId==='M14.choirVaultGallery'&&restoredM14Choice(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices))||(world?.chapterId==='M05.meridianMarket'&&restoredM05Choice(world,missionIdx,idx,m.choice,run.choiceOutcome,save.choices))){
    run.choice={...m.choice,leftT:0,resolved:true};hideChoiceUI();
  } else if (m.choice && m.choice.phaseIdx === idx) {
    const c = m.choice;
    run.choice = { ...c, leftT: c.timeoutSec || 14, resolved: false };
    $('choiceLabelA').textContent = c.titleA;
    $('choiceLabelB').textContent = c.titleB;
    $('choiceTimerText').textContent = Math.ceil(run.choice.leftT) + 's';
    $('choiceTimerFill').style.width = '100%';
    show($('choiceHud'), true);
    const pts = [c.zoneA, c.zoneB];
    choiceMarkers.forEach((cm, k) => {
      const [zx, zz] = pts[k];
      cm.group.position.set(zx, world.groundHeight(zx, zz, 999), zz);
      cm.group.visible = true;
    });
  } else {
    run.choice = null;
    hideChoiceUI();
  }
  if (idx === 0 && m.choiceReactions && save.choices) {
    for (const [cid, reactMap] of Object.entries(m.choiceReactions)) {
      const chosen = save.choices[cid];
      if (chosen && reactMap[chosen]) {
        const [rName, rText] = reactMap[chosen];
        radio(rName, rText, 3.4, { priority: 3 });
      }
    }
  }
  if (ph.type === 'crossing') {
    hideChoiceUI();
    const opts={ mode: ph.mode || 'transit', biome: ph.biome ?? m.biome ?? m.district, label: ph.label };
    if(missionIdx===4&&idx===1&&enabledRuntimeFlag('m05Pursuit',previewSearch)&&enterM05PursuitTrial(opts,ph)){}
    else if(!enterDockTrial(opts,ph)&&!enterAnomalyTrial(opts,ph)&&!enterBikeTrial(opts,ph)&&!enterCarTrial(opts,ph)&&!(missionIdx===15&&enabledRuntimeFlag('m16MirrorPursuit',previewSearch)&&enterMirrorPursuitTrial(opts,ph))&&!enterVariantTrial(opts,ph)&&!enterWorkshopTrial(opts,ph)&&!(missionIdx===10&&typeof enterPrismTrial==='function'&&enterPrismTrial(opts,ph))&&!enterMoonTrial(opts,ph))launchCourse(false,opts);
  } else if (ph.type === 'wave') {
    if(!run.groupIdx&&missionIdx===12&&idx===2&&enabledRuntimeFlag('m13BinarySurvey',previewSearch)&&binarySurveyEligible(previewSearch,missionIdx,idx,ph,runToken,m13ChartReceipt,m13ChartAssets?.moons,run.finished)){
      try{launchCourse(false,{mode:'binarySurvey',label:'BINARY MOON SURVEY',biome:2},false,true);}catch(err){console.warn('M13 survey unavailable; stock wave preserved',err);exitCourse();startStockWave(ph);}
    }else if(run.groupIdx) startStockWave(ph);
    else if(typeof enterM04Calibration==='function'&&enterM04Calibration(ph))return;
    else if(typeof enterM08StationAccess==='function'&&enterM08StationAccess(ph))return;
    else if(missionIdx===11&&typeof m12SurveyGate==='function'&&typeof enterM12TerraceSurvey==='function'&&enterM12TerraceSurvey(ph))return;
    else if(missionIdx===13&&typeof enterM14WorkerRescue==='function'&&enabledRuntimeFlag('m14WorkerRescue',previewSearch)&&enterM14WorkerRescue(ph))return;
    else if(!enterM09QuietTrial(ph)){if(!enterM02TerraceTrial(ph)&&!enterM04Trial(ph)&&!enterOnfootTrial(ph))startStockWave(ph);}
  } else if (ph.type === 'reach') {
    if(missionIdx===16&&typeof enterM17CoreTrial==='function'&&enterM17CoreTrial(ph)){}else if(!enterM02TerraceTrial(ph))startStockReach(ph);
  } else if (ph.type === 'defend') {
    audio.setMood(m.district);
    const spots = [[0, -14], [20, -6], [-20, 10], [8, 20]];
    const s = spots[(missionIdx + idx) % spots.length];
    world.createRelay(s[0], s[1], ph.targetName);
    run.relayMax = ph.hp; run.relayHp = ph.hp;
    if(typeof enterM03GroundOperation==='function'&&enterM03GroundOperation(ph))return;
    marker.position.set(s[0], world.groundHeight(s[0], s[1]) + 6, s[1]); marker.visible = true;
    setObjective('DEFEND — ' + ph.targetName.toUpperCase(), ph.text, 'Destroy attackers · protect the relay core');
    $('targetName').textContent = ph.targetName.toUpperCase();
    $('targetWrap').classList.remove('hidden');
    if(missionIdx===13&&typeof pulseGate==='function'&&typeof enterM14RelayPulse==='function'&&enabledRuntimeFlag('m14RelayPulse',previewSearch)&&enterM14RelayPulse(ph))return;
    run.groups = ph.groups; spawnGroup(run.groupIdx);
    radio('LIRA / RADIO', ph.targetName + ' is exposed. Hold the ring, Verrin.', 3);
  } else if (ph.type === 'rescue') {
    if(!enterShelterTrial(ph)&&!enterWorkshopTrial({},ph))startStockRescue(ph);
  } else if (ph.type === 'boss') {
    if(typeof enterM15CabinClosure==='function'&&enterM15CabinClosure(ph))return;
    if(enterM07DistributionTrial(ph))return;
    if(!enterMasswrightTrial(ph)&&!enterShelterTrial(ph)&&!enterM18Nonlethal(ph))startStockBoss(ph);
  }
}
function enterM18Nonlethal(ph){
  if(run.finished||run.m18NonlethalAttempted||!enabledRuntimeFlag('m18Nonlethal',previewSearch)||!(missionIdx===17&&run.phaseIdx===2)||heroModel.skinUpdate||heroModel.removeSkin||!canStartNonlethalFinale(previewSearch,missionIdx,run.phaseIdx,runToken,m18SourceReceipts,ph))return false;
  run.m18NonlethalAttempted=true;return enterFinalEncounter(null,ph);
}
function startStockReach(ph){
    const m=MISSIONS[missionIdx];
    audio.setMood(m.district);
    if(world.isM02Canyon||world.isM09Observatory||world.isM13Chart||world.isM16LastGate) marker.position.set(world.target[0],world.target[1]+2.4,world.target[2]);
    else marker.position.set(ph.pos[0], world.groundHeight(ph.pos[0], ph.pos[1]) + 2.4, ph.pos[1]);
    marker.visible = true;
    setObjective('OBJECTIVE — ' + ph.marker.toUpperCase(), ph.text, world.isM16LastGate ? (world.m16OptionalActive?world.m16Objective().text:'Step through the open Last Gate') : world.isM13Chart ? (world.m13OptionalActive?world.m13Objective().text:'Reach the spur observatory beacon') : world.isM09Observatory ? (world.m09OptionalActive?world.m09Objective().text:'Reach the far disk beacon') : world.isM02Glider ? world.gliderObjective().text : world.isM02Canyon ? 'Follow the right shelf stairs to the gold beacon' : 'Follow the gold marker');
}
function clearM04Calibration(){
  const gate=run?.m04Gate;if(!gate)return;run.m04Gate=null;
  try{gate.dispose();}catch(err){console.warn('M04 calibration cleanup',err);}marker.visible=false;
  if(gate.touchLabel){const [button,span,old,aria]=gate.touchLabel;try{span.textContent=old;if(aria===null)button.removeAttribute('aria-label');else button.setAttribute('aria-label',aria);}catch(err){console.warn('M04 label cleanup',err);}}
}
function enterM04Calibration(ph){
  if(typeof m04CalibrationRequested!=='function'||!m04CalibrationRequested(previewSearch,world,missionIdx,run.phaseIdx,run.groupIdx)||ph.type!=='wave')return false;
  try{const gate=new M04GateCalibration(world,runToken);run.m04Gate=gate;
    const button=document.querySelector('#touchUI .tbtn[data-btn="melee"]'),span=button?.querySelector('span');
    if(span){gate.touchLabel=[button,span,span.textContent,button.getAttribute('aria-label')];span.textContent='INSPECT';button.setAttribute('aria-label','Inspect / calibrate');}
    hideChoiceUI();setObjective('CHART & CALIBRATE','Inspect omitted routes and restore the prism gate',gate.prompt);audio.setMood(MISSIONS[missionIdx].district);return true;
  }catch(err){console.warn('M04 calibration fallback',err);clearM04Calibration();if(run.choice&&!run.choice.resolved){show($('choiceHud'),true);choiceMarkers.forEach(cm=>cm.group.visible=true);}return false;}
}
function updateM04Calibration(dt){
  const gate=run.m04Gate;if(!gate)return false;
  const wasChoice=gate.choiceReady,choice=run.choice?.resolved?run.choiceOutcome?.flag:null;
  let complete=false;try{complete=gate.tick(dt,hero,!!gate.pendingAction,choice,runToken);}catch(err){console.warn('M04 calibration runtime fallback',err);clearM04Calibration();if(run.choice&&!run.choice.resolved){show($('choiceHud'),true);choiceMarkers.forEach(cm=>cm.group.visible=true);}startStockWave(MISSIONS[missionIdx].phases[run.phaseIdx]);return true;}
  if(complete){
    clearM04Calibration();completePhase();return true;
  }
  gate.pendingAction=false;
  if(gate.choiceReady&&!wasChoice&&!run.choice?.resolved){show($('choiceHud'),true);choiceMarkers.forEach(cm=>cm.group.visible=true);}
  if(gate.choiceReady&&run.choice&&!run.choice.resolved){marker.visible=false;setText('objSub',gate.prompt);return false;}
  const p=gate.target;marker.visible=!!p;if(p)marker.position.set(p[0],world.groundHeight(...p)+2.4,p[1]);
  setText('objSub',gate.prompt+' · '+(input.isTouch?'INSPECT':'E / inspect'));return true;
}
function clearM08StationAccess(){
  const access=run?.m08Access;if(!access)return;run.m08Access=null;
  try{access.dispose();}catch(err){console.warn('M08 station access cleanup',err);}marker.visible=false;
  if(access.touchLabel){const [button,span,old,aria]=access.touchLabel;try{span.textContent=old;if(aria===null)button.removeAttribute('aria-label');else button.setAttribute('aria-label',aria);}catch(err){console.warn('M08 access label cleanup',err);}}
}
function enterM08StationAccess(ph){
  if(typeof m08AccessRequested!=='function'||!m08AccessRequested(previewSearch,world,missionIdx,run.phaseIdx,run.groupIdx)||ph.type!=='wave')return false;
  try{const access=new M08StationAccess(world,runToken);run.m08Access=access;
    const button=document.querySelector('#touchUI .tbtn[data-btn="melee"]'),span=button?.querySelector('span');
    if(span){access.touchLabel=[button,span,span.textContent,button.getAttribute('aria-label')];span.textContent='INSPECT';button.setAttribute('aria-label','Inspect / access');}
    setObjective('STATION ACCESS','Retain the original record and bypass deck security',access.prompt);audio.setMood(MISSIONS[missionIdx].district);return true;
  }catch(err){console.warn('M08 station access fallback',err);clearM08StationAccess();return false;}
}
function updateM08StationAccess(dt){
  const access=run.m08Access;if(!access)return false;let result;
  try{result=access.tick(dt,hero,!!access.pendingAction,runToken);}catch(err){console.warn('M08 station access runtime fallback',err);clearM08StationAccess();startStockWave(MISSIONS[missionIdx].phases[run.phaseIdx]);return true;}
  access.pendingAction=false;
  if(result?.recover){const [x,z]=result.recover;hero.pos.set(x,world.groundHeight(x,z,.17),z);hero.vel.set(0,0,0);Object.assign(hero,{flight:false,grounded:true,takeoff:0,jetT:0,dashT:0,dashBuffer:0,fireBuffer:0,duel:null,rush:null,meleeT:-1,airDashUsed:false});clearDockInput();groundHandoffGuard=true;toast('SECURITY SCAN · back to service checkpoint',1800,2);}
  if(result?.proof&&consumeM08AccessProof(result.proof,access,runToken)){clearM08StationAccess();clearDockInput();groundHandoffGuard=true;completePhase();return true;}
  const points=access.targets,p=points.reduce((best,p)=>!best||Math.hypot(hero.pos.x-p[0],hero.pos.z-p[1])<Math.hypot(hero.pos.x-best[0],hero.pos.z-best[1])?p:best,null);marker.visible=!!p;if(p)marker.position.set(p[0],world.groundHeight(...p,.17)+2.4,p[1]);
  setText('objSub',access.prompt+' · '+(input.isTouch?'INSPECT':'E / inspect'));return true;
}
function enterM12TerraceSurvey(ph){
  const gate=m12SurveyGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.groupIdx,qaMissionSelect,run.finished,world);
  if(!gate||!chapterWorldAssets)return false;
  try{const d=mountM12TerraceSurvey(gate,world,chapterWorldAssets);const p=d.status(hero);marker.position.set(p.point[0],world.groundHeight(...p.point)+2.4,p.point[1]);marker.visible=true;run.groups=[];setObjective('DRY RING DAM — INSPECT CONDUITS','Inspect three dry conduits before restoration','Follow the amber marker. Inspect with Q / Enter or INSPECT.');radio('LIRA / RADIO','The three channels are dry. Walk the terrace and assess the conduits before we touch the upper control.',3.5);clearDockInput();groundHandoffGuard=true;return true;}
  catch(err){world?.m12TerraceSurvey?.close();console.warn('Optional M12 survey unavailable; original wave retained',err);return false;}
}
function tickM12TerraceSurvey(ph){
  const d=world?.m12TerraceSurvey;if(!d)return false;
  if(missionIdx!==11||run.phaseIdx!==0||run.finished||ph!==MISSIONS[11].phases[0]){d.close();marker.visible=false;return true;}
  if(runToken!==d.token){d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;startStockWave(ph);return true;}
  try{const h=d.tick(hero,runToken),s=d.status(hero);marker.position.set(s.point[0],world.groundHeight(...s.point)+2.4,s.point[1]);marker.visible=true;
    setText('objSub',s.awaitNeutral?'Release controls':s.status==='confirmPending'?'Release to confirm upper approach':s.index===3?s.near?'INSPECT to confirm the upper approach. No water restoration yet.':'Reach the upper control approach':s.near?'INSPECT '+s.label:'Walk to '+s.label+' · '+Math.ceil(Math.hypot(hero.pos.x-s.point[0],hero.pos.z-s.point[1]))+' m · '+s.index+'/3');
    if(s.line&&d.lastLine!==s.line){d.lastLine=s.line;radio('LIRA / RADIO',s.line,3.3);}
    if(!h)return true;if(!d.claim(h,ph,runToken,qaMissionSelect))throw Error('M12 survey receipt rejected');
    d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;
  }catch(err){console.warn('Optional M12 survey fallback',err);d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;startStockWave(ph);return true;}
  // Native source transaction is intentionally outside optional fallback catch.
  completePhase();return true;
}
function enterM14RelayPulse(ph){
  const gate=pulseGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.groupIdx,qaMissionSelect,run.finished,world);
  if(!gate)return false;
  try{const d=mountRelayPulse(gate,world,run,hero),p=d.status(hero).point;marker.position.set(p[0],world.groundHeight(...p,.15)+2.4,p[1]);marker.visible=true;run.groups=[];setObjective('CHOIR RECORD — STABILIZE RELAY','Stabilize three listening positions on the green pulse','Reach the lower gallery. Q / Enter or SYNC on the green interval.');radio('LIRA / RADIO','Hold the Archive Relay by matching its three listening positions to the Choir pulse.',3.4);clearDockInput();groundHandoffGuard=true;return true;}
  catch(err){world?.m14RelayPulse?.close();console.warn('M14 pulse unavailable; original defense retained',err);return false;}
}
function tickM14RelayPulse(ph,dt){
  const d=world?.m14RelayPulse;if(!d)return false;
  if(missionIdx!==13||run.phaseIdx!==1||run.finished||ph!==MISSIONS[13].phases[1]){d.close();return true;}
  const choiceVerified=!!run.choice?.resolved&&restoredM14Choice(world,13,1,MISSIONS[13].choice,run.choiceOutcome,save.choices);
  try{if(runToken!==d.token)throw Error('stale M14 pulse owner');const h=d.tick(hero,dt,runToken,choiceVerified),s=d.status(hero),p=s.point;marker.position.set(p[0],world.groundHeight(...p,.15)+2.4,p[1]);marker.visible=true;
    setText('targetName','ARCHIVE RELAY  '+Math.max(0,Math.ceil(run.relayHp))+' / '+run.relayMax);$('targetBarFill').style.width=clamp(run.relayHp/run.relayMax*100,0,100)+'%';
    let hint;
    if(s.entryZone&&!run.choice?.resolved)hint='Leave initial choice circle, then choose · original timer continues';
    else if(s.neutral)hint='Release controls';
    else if(s.state==='confirmPending')hint='Release to verify completed recording';
    else if(s.index===3){
      if(!s.near)hint='Return to Archive Relay access';
      else if(!choiceVerified)hint='Choose Broadcast or Archive, or wait for the timer before SYNC';
      else hint='SYNC to verify relay access';
    }else if(s.near)hint=s.mode==='open'?'SYNC NOW · '+s.label:'WAIT · '+s.label+' · '+s.remaining.toFixed(1)+'s';
    else if(s.detour)hint='Follow the marker west around the blue launch pad · 1/3';
    else hint='Walk to '+s.label+' · '+s.index+'/3';
    setText('objSub',hint);
    if(s.note&&d.lastNote!==s.note){d.lastNote=s.note;radio('LIRA / RADIO',s.note,3.3);}
    if(!h)return true;
    if(h.failed){d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;banner('RELAY DESTROYED','Systems rebooting the phase…',2000,3);audio.sfx('defeat');run.relayRetry=.9;return true;}
    if(!d.claim(h,ph,runToken,qaMissionSelect,choiceVerified))throw Error('M14 pulse receipt rejected');
    d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;
  }catch(err){console.warn('M14 pulse fault; original defense fallback',err);d.close();clearDockInput();groundHandoffGuard=true;run.groups=ph.groups;run.disruption={...MISSIONS[13].disruption,cd:MISSIONS[13].disruption.intervalSec,warnT:0};if(!world.relay)world.createRelay(-20,10,ph.targetName);if(!Number.isFinite(run.relayHp))run.relayHp=ph.hp;marker.position.set(world.relay.x,world.groundHeight(world.relay.x,world.relay.z)+6,world.relay.z);marker.visible=true;setObjective('DEFEND — ARCHIVE RELAY',ph.text,'Destroy attackers · protect the relay core');spawnGroup(run.groupIdx);return true;}
  // Native phase transaction only after the actual physical receipt has been consumed.
  completePhase();return true;
}
function enterM14WorkerRescue(ph){
  const gate=workerGate(previewSearch,missionIdx,run.phaseIdx,ph,runToken,run.groupIdx,qaMissionSelect,run.finished,world);
  if(!gate||!m14WorkerAssets)return false;
  try{const d=mountWorker(gate,world,m14WorkerAssets),p=d.status(hero).point;marker.position.set(p[0],p[1]+2.4,p[2]);marker.visible=true;run.groups=[];setObjective('CHOIR VAULT — WORKER RESCUE','Reach the trapped archivist and guide them to safety','Follow the upper catwalk. ASSIST with Q / Enter or touch.');clearDockInput();groundHandoffGuard=true;return true;}
  catch(err){world?.m14WorkerRescue?.close();console.warn('Worker rescue unavailable; stock sentries retained',err);return false;}
}
function tickM14WorkerRescue(ph,dt){
  const d=world?.m14WorkerRescue;if(!d)return false;
  if(missionIdx!==13||run.phaseIdx!==0||run.finished||runToken!==d.token||ph!==MISSIONS[13].phases[0]){d.close();return true;}
  try{const h=d.tick(hero,runToken,dt),s=d.status(hero),p=s.point;marker.position.set(p[0],p[1]+2.4,p[2]);marker.visible=true;setText('objSub',s.neutral?'Release controls':s.state==='locate'?(s.near?'ASSIST the archivist':'Reach the upper catwalk archivist'):s.state==='guide'?s.guidance:s.state==='confirmPending'?'Release to confirm relay access':s.near?'ASSIST to confirm relay access':'Descend the west ramp to the relay access');if(s.line&&d.lastLine!==s.line){d.lastLine=s.line;radio(s.state==='guide'?'ARCHIVIST':'LIRA / RADIO',s.line,3.3,{cooldown:0});}if(!h)return true;if(!d.claim(h,ph,runToken,qaMissionSelect))throw Error('worker receipt rejected');d.close();marker.visible=false;clearDockInput();groundHandoffGuard=true;}
  catch(err){console.warn('Worker rescue fallback',err);d.close();marker.visible=false;clearDockInput();clearRadio();groundHandoffGuard=true;startStockWave(ph);return true;}
  completePhase();return true;
}
function startStockWave(ph){
    const m=MISSIONS[missionIdx];
    audio.setMood(m.district);
    run.groups = ph.groups; spawnGroup(run.groupIdx);
    setObjective('INTERCEPT', ph.text, enemiesLeftText());
}
function startStockRescue(ph){
    const m=MISSIONS[missionIdx];
    audio.setMood(m.district);
    ph.points.forEach(([x, z], i) => world.setBeacon(i, x, z, true));
    setObjective('RESCUE', ph.text, 'Shelter 1 of ' + ph.points.length + ' — follow the green beacon');
    radio('LIRA / RADIO', 'Survivor shelters marked green. Reach each one.', 3);
}
function startStockBoss(ph){
    audio.setMood(3);
    setObjective(ph.name, ph.text, 'Watch the telegraphs · hit the glowing core');
    const gx = clamp(hero.pos.x * -0.4, -12, 12), gz = -26;
    const boss = spawnEnemy(ph.kind, gx === 0 ? 0 : gx, gz);
    run.bossRef = boss; run.bossBarks.clear();
    if(enabledRuntimeFlag('m16ChoirEcho',previewSearch)&&mayEnterChoir(choirReceipt,missionIdx,run.phaseIdx,ph,runToken,qaMissionSelect,run.finished)){
      boss.choirEcho=new ChoirEcho(runToken,hero.pos);
      setObjective(boss.choirEcho.label,'Break the mirrored movement pattern',boss.choirEcho.hint);
    }
    boss.skyshackle = !!ph.skyshackle; // S-9 Vayan, the Skyshackle: masked machine-priest boss (mission 17, not the finale)
    if (boss.skyshackle) {
      boss.magCd = 4; boss.model.group.scale.setScalar(1.18);
      const gear = new T.Group();
      if (!boss.model.vayan) {
        const ringM = new T.MeshStandardMaterial({ color: 0x2a3542, emissive: 0x35c8ff, emissiveIntensity: 1.6, metalness: 0.85, roughness: 0.3 });
        const r1 = new T.Mesh(new T.TorusGeometry(2.7, 0.13, 10, 40), ringM);
        const r2 = new T.Mesh(new T.TorusGeometry(3.3, 0.09, 10, 40), ringM);
        r2.rotation.x = Math.PI / 2.4;
        gear.add(r1, r2);
      }
      gear.position.y = boss.centerY;
      gear.add(new T.PointLight(0x66ccff, 40, 20, 2));
      boss.model.group.add(gear);
      boss.magRings = gear;
    }
    $('bossName').textContent = ph.name;
    $('bossName').classList?.remove?.('incoming','vulnerable');
    show($('bossWrap'), true);
    banner(ph.name, ph.text, 2600, 3);
    audio.sfx('boss');
    radio('LIRA / RADIO', boss.choirEcho?'Three voices are trapped. Change how you move when the Choir echoes you. Its core will open when they are free.':ph.skyshackle ? 'Magnetic signature — a machine that OWNS metal! Its shield eats shots, and the pull drags you in. DASH to break free!' : 'Warden-class signature! Core is the weak point — keep moving!', 3.4, { priority: 3 });
}
function enemiesLeftText() {
  const alive = enemies.filter((e) => !e.dead).length;
  const m = MISSIONS[missionIdx]; const ph = m.phases[run.phaseIdx];
  if (ph && ph.groups) {
    const remaining = ph.groups.slice(run.groupIdx + 1).reduce((a, g) => a + g[1], 0);
    return hostilesLabel(alive + remaining);
  }
  return hostilesLabel(alive);
}
function completePhase() {
  if(typeof m15CabinTrial!=='undefined'&&m15CabinTrial)return;
  if(typeof world!=='undefined'&&(world?.m14WorkerRescue||world?.m14RelayPulse))return;
  if(typeof carTrial!=='undefined'&&carTrial?.native)return; // Native C01 must settle through its physical receipt.
  if(typeof world!=='undefined'&&world?.m12TerraceSurvey)return;
  if(run.m04Gate||run.m08Access)return;
  if(typeof m03GroundTrial!=='undefined'&&m03GroundTrial)return;
  if(run.finished||finalEncounter||m04Trial||onfootTrial||shelterTrial?.physical||workshopTrial?.physical||m02TerraceTrial||m07DistributionTrial||bikeTrial?.hoverbike)return;
  if(moonTrial)return;
  if(typeof course!=='undefined'&&course?.sim?.mode==='binarySurvey')return;
  if(typeof masswrightTrial!=='undefined'&&masswrightTrial?.resolution)return;
  if(typeof m09QuietTrial!=='undefined'&&m09QuietTrial)return;
  if(typeof m17CoreTrial!=='undefined'&&m17CoreTrial)return;
  if(typeof corePrior==='function'&&enabledRuntimeFlag('m17CoreStabilization',previewSearch)&&missionIdx===16&&run.phaseIdx===0)m17CorePrior=corePrior(missionIdx,run.phaseIdx,MISSIONS[16].phases[0],runToken,qaMissionSelect);
  const m07Alternate=missionIdx===6&&run.phaseIdx===1&&m07ResolvedToken===runToken;
  if(m07DistributionEnabled(previewSearch)){const r=recordM07Source(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(r)m07SourceReceipt=r;}
  const optionalFinal=m07Alternate?null:encounterMission(missionIdx);
  if(optionalFinal&&(enabledRuntimeFlag(optionalFinal==='M07'?'m07Resonance':'m17Incursion',previewSearch)||(optionalFinal==='M17'&&enabledRuntimeFlag('m17Escape',previewSearch))))finalSourceReceipts=recordFinalSourcePhase(finalSourceReceipts,missionIdx,run.phaseIdx);
  if(typeof recordM03GroundCrossing==='function'&&enabledRuntimeFlag('m03GroundOperations',previewSearch)){const receipt=recordM03GroundCrossing(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)m03GroundCrossingReceipt=receipt;}
  if(enabledRuntimeFlag('m01Dock',previewSearch))dockSourceReceipts=recordDockSourcePhase(dockSourceReceipts,missionIdx,run.phaseIdx);
  if(enabledRuntimeFlag('m05Anomaly',previewSearch)&&missionIdx===4&&run.phaseIdx===0)anomalySourceReceipt=m05PhaseReceipt(missionIdx,run.phaseIdx,run.choiceOutcome);
  if(missionIdx===4&&run.phaseIdx===0&&enabledRuntimeFlag('m05Pursuit',previewSearch))m05PursuitSourceReceipt=m05PursuitReceipt(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken,run.choiceOutcome,qaMissionSelect);
  if(enabledRuntimeFlag('m09Observatory',previewSearch)||moonEnabled(previewSearch))m09SourceReceipts=recordM09SourcePhase(m09SourceReceipts,missionIdx,run.phaseIdx);
  else if(enabledRuntimeFlag('m09QuietDiscovery',previewSearch))m09SourceReceipts=recordM09SourcePhase(m09SourceReceipts,missionIdx,run.phaseIdx);
  if(enabledRuntimeFlag('m13Chart',previewSearch)){const receipt=recordM13SourceRace(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)m13SourceReceipt=receipt;if(missionIdx===12&&run.phaseIdx===1&&enabledRuntimeFlag('m13BinarySurvey',previewSearch)){const chart=recordChartReach(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken,m13SourceReceipt,!!(world?.isM13Chart&&world.m13OptionalActive&&world.m13Objective()?.chart));if(chart)m13ChartReceipt=chart;}}
  if(missionIdx===15&&enabledRuntimeFlag('m16ChoirEcho',previewSearch))choirReceipt=recordChoirPhase(choirReceipt,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken,qaMissionSelect);
  if(enabledRuntimeFlag('m16LastGate',previewSearch)){const receipt=recordM16SourceCrossing(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)m16SourceReceipt=receipt;}
  if(enabledRuntimeFlag('m08Bike',previewSearch))bikeSourceRecord=recordM08Phase(bikeSourceRecord,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);
  if(enabledRuntimeFlag('m18Finale',previewSearch)&&!run.m18NonlethalResolved)m18SourceReceipts=recordM18Receipt(m18SourceReceipts,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);
  if(enabledRuntimeFlag('roverWorkshopLab',previewSearch)||enabledRuntimeFlag('m15Community',previewSearch)){const receipt=homecomingReceipt(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)workshopSourceReceipt=receipt;}
  if(enabledRuntimeFlag('m06Shelter',previewSearch)||enabledRuntimeFlag('m06ShelterWalk',previewSearch)||enabledRuntimeFlag('m12Dam',previewSearch)){const receipt=shelterReceipt(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)shelterSourceReceipt=receipt;}
  if(enabledRuntimeFlag('masswrightRoute',previewSearch)){const receipt=m11Receipt(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken);if(receipt)masswrightSourceReceipt=receipt;}
  if(typeof recordM15CabinPrior==='function'&&enabledRuntimeFlag('m15CabinClosure',previewSearch)&&missionIdx===14&&run.phaseIdx===1){
    m15CabinPrior=recordM15CabinPrior(missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken,run.rescueIdx,m15CabinRecoveryToken===runToken);
  }
  missionLab?.phaseComplete(missionIdx,run.phaseIdx,runToken);
  audio.sfx('wave');
  save.credits += 30; run.creditsEarned += 30;
  const m = MISSIONS[missionIdx];
  if (run.phaseIdx + 1 >= m.phases.length) {
    if(m07Alternate){missionComplete();return;}
    if(canStartFinalEncounter(previewSearch,missionIdx,run.phaseIdx,finalEncounterAssets,finalSourceReceipts)||(missionIdx===17&&!run.m18NonlethalResolved&&canStartPostFinale(previewSearch,missionIdx,run.phaseIdx,runToken,m18SourceReceipts))||(missionIdx===16&&!(heroModel.skinUpdate||heroModel.removeSkin)&&(!humanVisualFamily||finalEncounterAssets.M17Escape?.human===true)&&canStartM17Escape(previewSearch,missionIdx,run.phaseIdx,finalEncounterAssets.M17Escape,finalSourceReceipts))){
      // Commit the entire original result now, before any optional asynchronous scene or input.
      const present=missionComplete({deferPresentation:true});
      if(present&&!enterFinalEncounter(present))present();
    }else missionComplete();
    return;
  }
  banner('OBJECTIVE COMPLETE', '+30 salvage credits', 1600, 2);
  startPhase(run.phaseIdx + 1);
}
function updatePhase(dt) {
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  if (!ph) return;
  if(typeof m15CabinCommittedToken!=='undefined'&&m15CabinCommittedToken===runToken&&missionIdx===14&&run.phaseIdx===2)return;
  if(typeof m15CabinTrial!=='undefined'&&m15CabinTrial&&tickM15CabinClosure(dt,ph))return;
  if(typeof world!=='undefined'&&world?.m14WorkerRescue&&typeof tickM14WorkerRescue==='function'){tickM14WorkerRescue(ph,dt);return;}
  if(typeof world!=='undefined'&&world?.m12TerraceSurvey&&typeof tickM12TerraceSurvey==='function'){tickM12TerraceSurvey(ph);return;}
  if(typeof m03GroundCommittedToken!=='undefined'&&m03GroundCommittedToken===runToken&&missionIdx===2&&run.phaseIdx===1)return;
  if (run.relayRetry > 0) {
    run.relayRetry -= dt;
    if (run.relayRetry <= 0) restartPhase(true);
    return;
  }
  if(run.m04Gate&&typeof updateM04Calibration==='function'&&updateM04Calibration(dt))return;
  if(run.m08Access&&typeof updateM08StationAccess==='function'&&updateM08StationAccess(dt))return;
  if (run.choice && !run.choice.resolved) {
    const c = run.choice;
    c.leftT = Math.max(0, c.leftT - dt);
    $('choiceTimerText').textContent = Math.ceil(c.leftT) + 's';
    $('choiceTimerFill').style.width = clamp(c.leftT / (c.timeoutSec || 14) * 100, 0, 100) + '%';
    for (const cm of choiceMarkers) {
      cm.dia.rotation.y += dt * 2.5;
      cm.ring.rotation.z += dt * 1.4;
    }
    const dA = Math.hypot(hero.pos.x - c.zoneA[0], hero.pos.z - c.zoneA[1]);
    const dB = Math.hypot(hero.pos.x - c.zoneB[0], hero.pos.z - c.zoneB[1]);
    const pulseChoice=typeof world!=='undefined'&&world?.m14RelayPulse?world.m14RelayPulse.choiceZones(dA,dB):null;
    if (dA < 3.5 && (!pulseChoice||pulseChoice.A)) resolveChoice('A', false);
    else if (dB < 3.5 && (!pulseChoice||pulseChoice.B)) resolveChoice('B', false);
    else if (c.leftT <= 0) resolveChoice(c.defaultBranch || 'A', true);
  }
  if(run.m04Gate)return;
  if(typeof m03GroundTrial!=='undefined'&&m03GroundTrial&&tickM03GroundOperation(dt,ph))return;
  if(typeof world!=='undefined'&&world?.m14RelayPulse&&typeof tickM14RelayPulse==='function'){tickM14RelayPulse(ph,dt);return;}
  if (run.disruption && run.spawnGraceT <= 0) {
    const d = run.disruption;
    if (d.warnT > 0) {
      d.warnT -= dt;
      if (d.warnT <= 0) {
        d.warnT = 0;
        d.cd = d.intervalSec || 15;
        audio.sfx('slam', { v: 0.75 });
        shakeMag = Math.min(0.55, shakeMag + 0.22);
        effects.shockwave(V(hero.pos.x, hero.pos.y + 0.3, hero.pos.z), 8.5, 0x63e6ff);
        effects.starburst(V(hero.pos.x, hero.pos.y + 0.6, hero.pos.z), 1.4, 0x63e6ff);
        if (hero.grounded && hero.dashT <= 0 && hero.iframesT <= 0 && hero.deadT < 0) {
          damageHero(8, V(0, hero.pos.y, 0));
          hero.vel.y = Math.max(hero.vel.y, 5.2);
        }
      }
    } else {
      d.cd -= dt;
      if (d.cd <= 0) {
        d.warnT = d.warnSec || 2.5;
        toast('⚠ ' + (d.label || 'ARENA SURGE') + ' — USE GRAV-PADS!', 2000, 3);
        if (d.bark) radio('LIRA / RADIO', d.bark, 2.8, { priority: 3 });
      }
    }
  }
  const alive = enemies.filter((e) => !e.dead);
  const aliveCount = alive.length;
  // <= 2 remaining hostiles rim highlight pulse in wave/defend
  if ((ph.type === 'wave' || ph.type === 'defend') && (!ph.groups || run.groupIdx >= ph.groups.length - 1) && aliveCount > 0 && aliveCount <= 2) {
    if (run.lastFewCount !== aliveCount || elapsed > run.lastFewHintT) {
      run.lastFewCount = aliveCount;
      run.lastFewHintT = elapsed + 2.2;
      for (const e of alive) e.flashT = Math.max(e.flashT, 0.45);
    }
  } else {
    run.lastFewCount = 0;
  }
  if (ph.type === 'wave') {
    $('objSub').textContent = enemiesLeftText();
    if (aliveCount === 0) {
      // The QA M04 causeway retains the native chart choice even if the last wave clears early.
      if(world?.chapterId==='M04.prismGateCauseway'&&missionIdx===3&&run.phaseIdx===0&&run.groupIdx>=ph.groups.length-1&&run.choice&&!run.choice.resolved)return;
      // Native M05 geography retains the original timestamp choice on fast clear.
      if(missionIdx===4&&run.phaseIdx===0&&((typeof world!=='undefined'&&world?.chapterId==='M05.meridianMarket')||enabledRuntimeFlag('m05Pursuit',previewSearch))&&run.groupIdx>=ph.groups.length-1&&run.choice&&!run.choice.resolved)return;
      run.groupIdx++;
      if (run.groupIdx < ph.groups.length) spawnGroup(run.groupIdx);
      else completePhase();
    }
  } else if (ph.type === 'reach') {
    const d = Math.hypot(hero.pos.x - ph.pos[0], hero.pos.z - ph.pos[1]);
    if ((world.isM02Canyon||world.isM09Observatory||world.isM13Chart||world.isM16LastGate) ? world.reachedObjective(hero.pos,hero.grounded) : d < 2.6) {
      // Retire the optional lease before source credit; a failed restore cannot repeat +30.
      if(world.isM16LastGate)leaveM16LastGateTrial(2);
      marker.visible = false;
      effects.burst(_v1.set(hero.pos.x, hero.pos.y + 1.4, hero.pos.z), { count: 26, colors: [0xffd27a, 0xffffff, 0xffb13c], speed: 6, life: 0.7, size: 6, grav: -2 });
      completePhase();
    }
  } else if (ph.type === 'defend') {
    const leftTxt = enemiesLeftText();
    setText('objSub', leftTxt);
    setText('targetName', ph.targetName.toUpperCase()+'  '+Math.max(0,Math.ceil(run.relayHp))+' / '+run.relayMax);
    $('targetBarFill').style.width = clamp(run.relayHp / run.relayMax * 100, 0, 100) + '%';
    if (ph.surge && !run.surgeFired && run.relayMax > 0 && run.relayHp < run.relayMax * 0.55) {
      // scripted incursion beat: the collapsing sky throws a wreckage surge at the Core
      run.surgeFired = true;
      banner('⚠ INCURSION SURGE', 'The core is being pulled — hold!', 2000, 3);
      radio('LIRA / RADIO', 'Surge wave inbound! The sky is falling on the Core — hold the ring, Verrin!', 3.6, { priority: 3 });
      audio.sfx('boss');
      shakeMag = Math.min(0.6, shakeMag + 0.35);
      for (const [x, z] of world.spawnPoints(5, 16, 40, [[hero.pos.x, hero.pos.z]])) spawnEnemy(Math.random() < 0.3 ? 'walker' : 'drone', x, z);
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * TAU, r = 12 + Math.random() * 20;
        pendingBooms.push({ t: 0.15 * i, x: Math.cos(a) * r, y: 2, z: Math.sin(a) * r, scale: 1.3 });
      }
    }
    if (run.relayHp <= 0) {
      banner('RELAY DESTROYED', 'Systems rebooting the phase…', 2000, 3);
      audio.sfx('defeat');
      // Keep the failed phase closed until active simulation resumes.
      run.relayRetry = 0.9;
      return;
    }
    if (aliveCount === 0) {
      // Native QA M14 keeps its Choir choice authoritative even on a fast final defence clear.
      if(typeof world!=='undefined'&&world?.chapterId==='M14.choirVaultGallery'&&missionIdx===13&&run.phaseIdx===1&&run.groupIdx>=ph.groups.length-1&&run.choice&&!run.choice.resolved)return;
      run.groupIdx++;
      if (run.groupIdx < ph.groups.length) spawnGroup(run.groupIdx);
      else completePhase();
    }
  } else if (ph.type === 'rescue') {
    const p = ph.points[run.rescueIdx];
    if (p && Math.hypot(hero.pos.x - p[0], hero.pos.z - p[1]) < 3.1) {
      world.setBeacon(run.rescueIdx, p[0], p[1], false);
      effects.burst(_v1.set(p[0], 1.2, p[1]), { count: 22, colors: [0x4dff7a, 0xffffff], speed: 5, life: 0.6, size: 6, grav: -1 });
      audio.sfx('pickup');
      run.rescueIdx++;
      if (run.rescueIdx >= ph.points.length) completePhase();
      else { setObjective('RESCUE', ph.text, 'Shelter ' + (run.rescueIdx + 1) + ' of ' + ph.points.length + ' — follow the green beacon'); toast('SURVIVORS SECURED ✓'); }
    }
  } else if (ph.type === 'boss') {
    const b = run.bossRef;
    if (b) {
      show($('bossWrap'), true);
      $('bossBarFill').style.width = clamp(b.hp / b.maxHp * 100, 0, 100) + '%';
      const frac = b.hp / b.maxHp;
      for (const [th, line] of [[0.75, 'Core shielding dropping — keep the pressure on!'], [0.25, 'It\'s cracking open! One last push!']]) {
        if (frac < th && !run.bossBarks.has(th)) { run.bossBarks.add(th); radio('LIRA / RADIO', line, 3, { priority: 3 }); }
      }
      if (b.dead && b.removeMe) completePhase();
      else if (b.dead && b.deadT > 1.1) b.removeMe = true;
    }
  }
}
function restartPhase(silent = false) {
  resetCombat();
  clearHitArcs();
  clearRadio();
  hideChoiceUI();
  if(typeof m09QuietRetryToken==='function'&&typeof m09QuietCompletedToken!=='undefined')m09QuietCompletedToken=m09QuietRetryToken(missionIdx,run.phaseIdx,runToken,m09QuietCompletedToken,m09SourceReceipts);
  if(typeof m17CoreTrial!=='undefined'&&m17CoreTrial){clearM17CoreTrial();m17CoreUsed=null;}
  if(typeof carryCorePrior==='function'&&missionIdx===16&&run.phaseIdx===1)m17CorePrior=carryCorePrior(m17CorePrior,runToken,runToken+1,qaMissionSelect);
  runToken++; // invalidate any pending restart/death/outro timers from the old phase
  if(typeof carryM03GroundCrossingOnRetry==='function'&&missionIdx===2&&run.phaseIdx===1&&!run.finished)m03GroundCrossingReceipt=carryM03GroundCrossingOnRetry(m03GroundCrossingReceipt,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken-1,runToken);
  if(missionIdx===15&&enabledRuntimeFlag('m16ChoirEcho',previewSearch))choirReceipt=retryChoirReceipt(choirReceipt,missionIdx,run.phaseIdx,runToken-1,runToken);
  if(typeof carryM15CabinPrior==='function'&&missionIdx===14&&run.phaseIdx===2&&m15CabinPrior)m15CabinPrior=carryM15CabinPrior(m15CabinPrior,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken-1,runToken);
  if(missionIdx===17&&(run.phaseIdx===1||run.phaseIdx===2)&&!run.finished&&enabledRuntimeFlag('m18Finale',previewSearch))m18SourceReceipts=carryM18ReceiptsOnRetry(m18SourceReceipts,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken-1,runToken);
  if(missionIdx===7&&run.phaseIdx===1&&!run.finished&&enabledRuntimeFlag('m08Bike',previewSearch))bikeSourceRecord=carryM08WaveOnRetry(bikeSourceRecord,missionIdx,run.phaseIdx,MISSIONS[missionIdx].phases[run.phaseIdx],runToken-1,runToken);
  missionLab?.retry(missionIdx,run.phaseIdx,runToken);
  for (const e of [...enemies]) removeEnemy(e);
  enemies = []; clearPickups(); effects.clearBolts(); effects.clearTrail(); pendingBooms = [];
  lockedTarget = null;
  if (typeof exploring !== 'undefined' && exploring) { // dead on a stroll: respawn at the plaza with shards intact
    hero.hp = hero.stats.maxHp; hero.energy = hero.stats.maxEnergy; hero.heat = 0; hero.overheated = false;
    hero.deadT = -1; hero.vel.set(0, 0, 0);
    hero.flight = false; hero.grounded = true; hero.airDashUsed = false;
    hero.chain = 0; hero.meleeT = -1; hero.dashT = 0; hero.jetT = 0;
    hero.pos.copy(SPAWN); hero.pos.y = world.groundHeight(SPAWN.x, SPAWN.z, 999);
    camYaw = Math.PI; camPitch = -0.06;
    (world.exploreAnchors || []).forEach((an, i) => {
      const id = `d${exploreDistrict}-${i}`;
      if (!save.shards.includes(id)) spawnShard(id, an);
    });
    spawnNpcs();
    return;
  }
  hero.hp = hero.stats.maxHp; hero.energy = hero.stats.maxEnergy; hero.heat = 0; hero.overheated = false;
  hero.deadT = -1; hero.vel.set(0, 0, 0);
  hero.flight=false;hero.grounded=true;hero.airDashUsed=false;
  hero.chain=0;hero.meleeT=-1;hero.dashT=0;hero.jetT=0;
  hero.pos.copy(run.phaseStartPos);
  // Native M14 has overlapping floors: retain the checkpoint's reachable support.
  hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, world?.chapterId==='M14.choirVaultGallery'?run.phaseStartPos.y:999);
  camYaw = Math.PI; camPitch = -0.06;
  if(world?.approach&&Number.isFinite(run.phaseStartYaw)){
    hero.yaw=camYaw=run.phaseStartYaw;boom.reset();
  }
  if (world.relay) world.removeRelay();
  if(world?.isM16LastGate){resetM16LastGateTrial(world);clearDockInput();groundHandoffGuard=true;}
  if(m09QuietTrial){clearM09QuietTrial();m09QuietUsedToken=null;m09QuietCompletedToken=null;}
  show($('bossWrap'), false);
  startPhase(run.phaseIdx,run.qaGroup);
  if (!silent) toast('CHECKPOINT — PHASE RESTARTED');
}

// ---------------- mission flow ----------------
function startMission(idx, skipCutscene = false, qaPhase = 0, fixture = null) {
  const qaPlan=qaMissionSelect?qaPhasePlan(MISSIONS,idx,qaPhase,fixture?.branch):null;
  if(qaMissionSelect&&!qaPlan)return false;
  if(qaPlan){qaEntryPhase=qaPlan.pi;save=freshQaCampaign(defaultSave,MISSIONS,qaPlan,save.settings);}
  if(joraOverlay||caelOverlay||liraOverlay||taroOverlay)clearGuest();
  if(finalEncounter)closeFinalEncounter(); // Discard stale proposal; post-result paths have already persisted.
  exitCourse();
  if(typeof m15CabinPrior!=='undefined'){m15CabinPrior=null;m15CabinRecoveryToken=null;m15CabinCommittedToken=null;m15CabinBypassed=false;}
  if(typeof m17CoreTrial!=='undefined'){m17CorePrior=null;m17CoreUsed=null;}
  if(typeof m03GroundCrossingReceipt!=='undefined')m03GroundCrossingReceipt=null;
  choirReceipt=null;dockSourceReceipts=[];anomalySourceReceipt=null;m05PursuitSourceReceipt=null;m09SourceReceipts=[];m13SourceReceipt=null;m13ChartReceipt=null;m16SourceReceipt=null;finalSourceReceipts=[];m18SourceReceipts=[];bikeSourceRecord=null;masswrightSourceReceipt=null;masswrightUsedToken=null;shelterSourceReceipt=null;shelterUsedToken=null;workshopSourceReceipt=null;workshopUsedToken=null;m02TerraceUsedToken=null;m07SourceReceipt=null;m07UsedToken=null;m07ResolvedToken=null;onfootUsedToken=null;m04UsedToken=null;m09QuietUsedToken=null;m09QuietCompletedToken=null;groundHandoffGuard=false;
  runToken++;
  missionIdx = idx;
  loadMissionWorld(idx);
  if(typeof loadChapterProps==='function')loadChapterProps(idx);
  resetHero(SPAWN.clone(),true);
  hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
  run.score = 0; run.combo = 0; run.maxCombo = 0; run.comboT = 0; run.kills = 0; run.shots = 0; run.hits = 0;
  run.damageTaken = 0; run.creditsEarned = 0; run.startT = elapsed; run.deaths = 0; run.finished = false;
  run.slingshots = 0; run.choiceOutcome = null; run.disruption = null; run.choice = null; run.m12PeacefulFarewell=false; run.m18NonlethalResolved=false; run.m18NonlethalAttempted=false;
  run.phaseStartPos.copy(SPAWN);
  clearRadio();
  clearHitArcs();
  hideChoiceUI();
  const m = MISSIONS[idx];
  $('missionTag').textContent = 'MISSION ' + String(idx + 1).padStart(2, '0') + ' · ' + DISTRICTS[m.district].name;
  audio.setMood(m.district);
  showScreen(null);
  show($('hud'), true);
  updateTouchVisibility();
  const begin = () => {
    camera.fov = 62; camera.updateProjectionMatrix();
    state = 'playing';
    show($('cutscene'), false);
    show($('hud'), true);
    updateTouchVisibility();
    banner('MISSION ' + (idx + 1), m.title.toUpperCase(), 2400, 1);
    missionLab?.begin(idx,runToken,save);
    if(qaPlan){
      // Prior source receipts are a labeled QA fixture, never a campaign result.
      run.choiceOutcome=qaPlan.currentOutcome;
      for(const {index:pi,phase:ph} of qaPlan.prior){
        if(typeof corePrior==='function'&&enabledRuntimeFlag('m17CoreStabilization',previewSearch)&&idx===16&&pi===0)m17CorePrior=corePrior(idx,pi,ph,runToken,true);
        if(idx===15&&enabledRuntimeFlag('m16ChoirEcho',previewSearch))choirReceipt=recordChoirPhase(choirReceipt,idx,pi,ph,runToken,true);
        if(m07DistributionEnabled(previewSearch)){const r=recordM07Source(idx,pi,ph,runToken);if(r)m07SourceReceipt=r;}
        const optionalFinal=encounterMission(idx);
        if(optionalFinal&&(enabledRuntimeFlag(optionalFinal==='M07'?'m07Resonance':'m17Incursion',previewSearch)||(optionalFinal==='M17'&&enabledRuntimeFlag('m17Escape',previewSearch))))finalSourceReceipts=recordFinalSourcePhase(finalSourceReceipts,idx,pi);
        if(enabledRuntimeFlag('m01Dock',previewSearch))dockSourceReceipts=recordDockSourcePhase(dockSourceReceipts,idx,pi);
        if(enabledRuntimeFlag('m05Anomaly',previewSearch)&&idx===4&&pi===0)anomalySourceReceipt=m05PhaseReceipt(idx,pi,run.choiceOutcome);
        if(idx===4&&pi===0&&enabledRuntimeFlag('m05Pursuit',previewSearch))m05PursuitSourceReceipt=m05PursuitReceipt(idx,pi,ph,runToken,run.choiceOutcome,true);
        if(enabledRuntimeFlag('m09Observatory',previewSearch)||moonEnabled(previewSearch))m09SourceReceipts=recordM09SourcePhase(m09SourceReceipts,idx,pi);
        else if(enabledRuntimeFlag('m09QuietDiscovery',previewSearch))m09SourceReceipts=recordM09SourcePhase(m09SourceReceipts,idx,pi);
        if(enabledRuntimeFlag('m13Chart',previewSearch)){const r=recordM13SourceRace(idx,pi,ph,runToken);if(r)m13SourceReceipt=r;if(idx===12&&pi===1&&enabledRuntimeFlag('m13BinarySurvey',previewSearch)){const chart=recordChartReach(idx,pi,ph,runToken,m13SourceReceipt,true);if(chart)m13ChartReceipt=chart;}}
        if(enabledRuntimeFlag('m16LastGate',previewSearch)){const r=recordM16SourceCrossing(idx,pi,ph,runToken);if(r)m16SourceReceipt=r;}
        if(enabledRuntimeFlag('m08Bike',previewSearch))bikeSourceRecord=recordM08Phase(bikeSourceRecord,idx,pi,ph,runToken);
        if(enabledRuntimeFlag('m18Finale',previewSearch))m18SourceReceipts=recordM18Receipt(m18SourceReceipts,idx,pi,ph,runToken);
        if(enabledRuntimeFlag('roverWorkshopLab',previewSearch)||enabledRuntimeFlag('m15Community',previewSearch)){const r=homecomingReceipt(idx,pi,ph,runToken);if(r)workshopSourceReceipt=r;}
        if(enabledRuntimeFlag('m06Shelter',previewSearch)||enabledRuntimeFlag('m06ShelterWalk',previewSearch)||enabledRuntimeFlag('m12Dam',previewSearch)){const r=shelterReceipt(idx,pi,ph,runToken);if(r)shelterSourceReceipt=r;}
        if(enabledRuntimeFlag('masswrightRoute',previewSearch)){const r=m11Receipt(idx,pi,ph,runToken);if(r)masswrightSourceReceipt=r;}
      }
    }
    startPhase(qaPlan?.pi??0,qaPlan && fixture?.group || 0);
    run.spawnGraceT = 2.0;
    input.requestLock();
  };
  if (skipCutscene || !m.intro) begin();
  else playCutscene(idx===11&&enabledRuntimeFlag('m12PeacefulFarewell',previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin)?M12_ARRIVAL:m.intro, begin);
}
function missionComplete({deferPresentation=false}={}) {
  if (run.finished) return;
  run.finished = true;
  clearRadio();
  clearHitArcs();
  hideChoiceUI();
  show($('waveBadge'), false);
  show($('meleePrompt'), false);
  show($('enemyEdgeArrow'), false);
  const m = MISSIONS[missionIdx];
  const timeSec = elapsed - run.startT;
  const accuracy = run.shots > 0 ? run.hits / run.shots : 0;
  const rank = missionRank({ score: run.score, timeSec, deaths: run.deaths, accuracy, damageTaken: run.damageTaken });
  const rankBonus = RANK_BONUS[rank];
  missionLab?.finish(missionIdx,runToken,rank);
  save.credits += m.reward + rankBonus;
  run.creditsEarned += m.reward + rankBonus;
  const prevRank = save.ranks[missionIdx];
  if (!prevRank || RANK_ORDER[rank] > RANK_ORDER[prevRank]) save.ranks[missionIdx] = rank;
  save.unlocked = clamp(Math.max(save.unlocked, missionIdx + 2), 1, MISSIONS.length);
  save.started = true;
  persist();
  // Preserve the stock calculation and durable V1 result. Only visual/UI/outro presentation can defer.
  const resultToken=runToken,resultMission=missionIdx;let presented=false;
  const present=()=>{
    if(presented||resultToken!==runToken||resultMission!==missionIdx)return false;
    presented=true;
  audio.sfx('victory');
  input.exitLock();
  state = 'results';
  // fanfare bursts
  for (let i = 0; i < 5; i++) pendingBooms.push({ t: i * 0.18, x: hero.pos.x + (Math.random() - 0.5) * 8, y: hero.pos.y + 2 + Math.random() * 3, z: hero.pos.z + (Math.random() - 0.5) * 8, scale: 0.9, firework: true });
  $('resKicker').textContent = missionIdx === MISSIONS.length - 1 ? '★ CAMPAIGN COMPLETE — EVERY ROAD OPEN ★' : 'MISSION COMPLETE';
  $('resTitleText').textContent = 'Mission ' + (missionIdx + 1) + ' — ' + m.title;
  $('resRank').textContent = rank;
  const branchText = run.choiceOutcome
    ? run.choiceOutcome.title
    : (m.choice && save.choices?.[m.choice.id]
      ? (save.choices[m.choice.id] === m.choice.flagA ? m.choice.titleA : m.choice.titleB)
      : (missionIdx === MISSIONS.length - 1 && save.choices && Object.keys(save.choices).length
        ? Object.keys(save.choices).length + ' branches logged' : ''));
  $('resStats').innerHTML =
    '<div><span>Time</span><b>' + formatTime(timeSec) + '</b></div>' +
    '<div><span>KOs</span><b>' + run.kills + '</b></div>' +
    '<div><span>Score</span><b>' + run.score.toLocaleString() + '</b></div>' +
    '<div><span>Accuracy</span><b>' + Math.round(accuracy * 100) + '%</b></div>' +
    '<div><span>Max Combo</span><b>' + run.maxCombo + '×</b></div>' +
    '<div><span>Slingshots</span><b>' + run.slingshots + '</b></div>' +
    '<div><span>Damage taken</span><b>' + Math.round(run.damageTaken) + '</b></div>' +
    '<div><span>Deaths</span><b>' + run.deaths + '</b></div>' +
    (branchText ? '<div style="grid-column:1/-1"><span>Story Branch</span><b>' + branchText + '</b></div>' : '');
  $('resCredits').textContent = '+' + run.creditsEarned + ' ◈ SALVAGE CREDITS (' + formatRankBonus(rank, rankBonus) + ')';
  $('btnNextMission').style.display = missionIdx < MISSIONS.length - 1 ? '' : 'none';
  show($('hud'), false); updateTouchVisibility();
  show($('resultScreen'), true);
  if (!(missionIdx===11&&run.m12PeacefulFarewell) && m.outro && m.outro.length) { const tok = runToken; setTimeout(() => { if (state === 'results' && tok === runToken) playCutscene(m.outro, () => { state = 'results'; show($('cutscene'), false); show($('resultScreen'), true); }); }, 600); }
    return true;
  };
  if(deferPresentation)return present;
  present();
}
function failMissionToTitle() {
  try { qaConsole?.clear(); } catch (err) { console.warn('Optional QA diagnostics cleanup',err); }
  // Post-result proposal may be abandoned; unfinished nonlethal scene is discarded without award.
  if(finalEncounter)settleFinalEncounter();
  if(typeof clearGridTrial==='function')clearGridTrial();
  if(typeof clearChapterProps==='function')clearChapterProps();
  missionLab?.abandon(missionIdx,runToken);
  exitCourse();
  exploring = false; clearNpcs(); show($('shardText'), false);
  clearRadio();
  clearHitArcs();
  hideChoiceUI();
  show($('waveBadge'), false);
  show($('meleePrompt'), false);
  show($('enemyEdgeArrow'), false);
  runToken++;
  input.exitLock();
  state = 'title';
  show($('deadScreen'), false); show($('hud'), false);
  loadMenuScene();
  showScreen($('titleScreen'));
  refreshTitle();
}

// Directional visual layer only. Existing accepted damage event owns HP/physics;
// render transaction occurs after all logical socket consumers have finished.
function recoilVisualAllowed(){return verrinRecoilEnabled&&visualRecoilPose?.enabled&&state==='playing'&&!course&&!heroModel.skinUpdate&&!heroModel.removeSkin&&!recoilMotionReduced()&&!world?.isM02Canyon&&!world?.isM09Observatory&&!world?.isM13Chart&&!world?.isM16LastGate&&!dockTrial&&!anomalyTrial&&!finalEncounter&&!bikeTrial&&!carTrial&&!variantTrial&&!masswrightTrial&&!shelterTrial&&!workshopTrial&&!m02TerraceTrial&&!m07DistributionTrial&&!onfootTrial&&!m04Trial&&!(typeof m09QuietTrial!=='undefined'&&m09QuietTrial);}
function currentVisualRecoil(){const token=String(runToken);if(visualRecoilToken!==token){visualRecoilController?.close();visualRecoilController=createVisualRecoil({runToken:token});visualRecoilToken=token;}return visualRecoilController;}
function recordVisualRecoil(hpBefore,fromPos){
  if(!recoilVisualAllowed())return;try{currentVisualRecoil().accept({accepted:true,runToken:String(runToken),serial:++visualRecoilSerial,state,hpBefore,hpAfter:hero.hp,heroPos:hero.pos.toArray(),fromPos:fromPos?.toArray?.(),grounded:!!hero.grounded});}catch(err){visualRecoilController?.retry();console.warn('Optional Verrin recoil event fallback',err);}
}
function renderSceneWithVisualRecoil(dt,draw){
  if(!recoilVisualAllowed()){visualRecoilController?.retry();return draw();}
  const sample=currentVisualRecoil().step(dt,{runToken:String(runToken),state,grounded:!!hero.grounded,dead:hero.deadT>=0});
  return visualRecoilPose.draw(sample,draw);
}
// ---------------- hero damage ----------------
function damageHero(dmg, fromPos,attacker=null) {
  if (hero.deadT >= 0 || hero.iframesT > 0 || state !== 'playing') return;
  const blocked=hero.resonance?.block(fromPos,hero,dmg);
  if(blocked){
    const point=hero.pos.clone().add(V(0,1.1+(hero.resonance.pose?.rise||0),0));
    skillImpact(point,null,false);
    if(blocked==='parry'&&attacker&&!attacker.dead){
      const target=enemyCenter(attacker,V());
      if(cover(point,target,world).t>1){
        combatFx.ray(point,target);
        damageEnemy(attacker,dmg,target,target.clone().sub(point).normalize(),{blade:true});
      }
    }
    return blocked;
  }
  const hpBefore=hero.hp;hero.hp -= dmg; run.damageTaken += dmg;
  hero.hitSide=fromPos?Math.sign((hero.pos.x-fromPos.x)*Math.cos(hero.yaw)-(hero.pos.z-fromPos.z)*Math.sin(hero.yaw)):0;
  hero.hurtT = 1; hero.iframesT = Math.max(hero.iframesT, 0.45);
  if(verrinRecoilEnabled)recordVisualRecoil(hpBefore,fromPos);
  run.combo = 0;
  const v = $('dmgVignette'); v.style.opacity = '1'; setTimeout(() => { if (hero.hp > 30) v.style.opacity = '0'; }, 160);
  audio.sfx('hurt');
  shakeMag = Math.min(0.55, shakeMag + 0.18);
  if (fromPos) {
    spawnHitArc(fromPos);
    _v1.subVectors(hero.pos, fromPos); _v1.y = 0;
    if (_v1.lengthSq() > 0.01) { _v1.normalize(); hero.vel.x += _v1.x * 4; hero.vel.z += _v1.z * 4; }
  }
  dmgNumber(_v1.set(hero.pos.x, hero.pos.y + 1.8, hero.pos.z), '-' + Math.round(dmg), 'hurt');
  if (hero.hp <= 0) {
    hero.hp = 0; hero.deadT = 0; run.deaths++;
    audio.sfx('defeat');
    effects.explosion(_v1.set(hero.pos.x, hero.pos.y + 1.2, hero.pos.z), 1.2, 0xff5040);
    input.exitLock();
    const tok = runToken;
    setTimeout(() => {
      if (tok === runToken && hero.deadT >= 0 && state === 'playing') {
        clearRadio();
        state = 'dead'; show($('deadScreen'), true); updateTouchVisibility();
      }
    }, 1250);
  }
  return 'hurt';
}

// ---------------- combat helpers ----------------
const recoil=new Recoil();
let assisted=null;
const struck=new Set(), lastTip=V(), lastGuard=V();
function resetCombat(){
  visualRecoilController?.retry();
  if (combatFeelEnabled) impactClock.reset();
  recoil.reset();assisted=focus=null;autoLockTarget=null;struck.clear();
  boom.reset();hiddenFor=0;hero.duel=null;hero.rush=null;
  Object.assign(hero,{weapon:0,pendingWeapon:null,offhand:false,dashBuffer:0,fireBuffer:0,sprinting:false});
  updateWeapon();
  Object.assign(hero,{fireCd:0,meleeCd:0,charge:0,buffer:0,stepDist:0,landT:0,takeoff:0,flight:false,
    iframesT:0,lastFireT:-9,airDashUsed:false,_prevYaw:undefined});
  for(const prop of world.barrels)prop.primed=false;
}
function onBoltMove(bolt,prev,pos){
  const wall=cover(prev,pos,world);
  let first=wall.t,victim=null;
  if(bolt.fromPlayer){
    for(const e of enemies){
      if(e.dead)continue;
      const t=sphere(prev,pos,enemyCenter(e,_v2),e.hitR+(bolt.heavy?.28:.065));
      if(t<first){first=t;victim=e;}
    }
  }else{
    const parry=hero.meleeT>=.14&&hero.meleeT<=.59 &&
      (hero.combo===2||bolt.vel.x*Math.sin(hero.yaw)+bolt.vel.z*Math.cos(hero.yaw)<0);
    const feet=hero.pos.y+(hero.resonance?.pose?.rise||0);
    const protectedSide=hero.resonance?.protects(prev,hero);
    const radius=parry?1.45:protectedSide?(hero.resonance.dome?1.32:.94):.47;
    const t=cylinder(prev,pos,hero.pos,radius,feet+1.87,feet+.03);
    if(t<first){first=t;victim=parry?'parry':'pilot';}
  }
  if(first>1){
    if(bolt.heavy&&bolt.life<=0){heavyImpact(pos.clone(),bolt);return true;}
    return false;
  }
  const hit=prev.clone().lerp(pos,first);
  if(victim==='parry'){
    effects.sparks(hit,null,18);audio.sfx('hit');hero.energy=Math.min(hero.stats.maxEnergy,hero.energy+4);
  }else if(victim==='pilot'){
    if(hero.deadT<0)damageHero(bolt.dmg,prev,bolt.owner);
    effects.sparks(hit,null,8);
  }else if(!bolt.fromPlayer){
    if(wall.object?.relay){
      run.relayHp-=bolt.dmg*1.5;
      if(bolt.owner)bolt.owner.relayHitUntil=elapsed+1.6;
      audio.sfx('hit');
    }
    effects.sparks(hit,null,6);
  }else if(bolt.heavy){
    heavyImpact(hit,bolt);
  }else if(victim){
    run.hits++;
    // The exterior hull is hit first. Test the same ray against the weak point.
    const core=enemyCorePos(victim,V());
    const end=hit.clone().addScaledVector(bolt.vel.clone().normalize(),victim.hitR*2);
    const crit=sphere(prev,end,core,Math.min(victim.hitR*.44,.65))<=1;
    damageEnemy(victim,bolt.dmg*falloff(hit.distanceTo(hero.pos)),hit,bolt.vel.clone().normalize(),{forceCrit:crit});
  }else if(wall.object?.breakRef){
    run.hits++;damageProp(wall.object.breakRef,bolt.dmg,hit);
  }else effects.sparks(hit,null,8);
  return true;
}
function blast(pos,radius,damage,barrel){
  let connected=false;
  function pressure(p,r){
    const d=pos.distanceTo(p);
    if(d>=r)return 0;
    // Start just outside the impact plane. A blast cannot cross a solid wall.
    const start=pos.clone().lerp(p,Math.min(1,.015/Math.max(d,.001)));
    if(cover(start,p,world,null,true).t<1)return 0;
    return 1-d/r;
  }
  for(const e of [...enemies]){
    if(e.dead)continue;
    const p=enemyCenter(e,V()),power=pressure(p,radius+e.hitR);
    if(!power)continue;
    connected=true;
    damageEnemy(e,damage*(.25+.75*power),p,p.clone().sub(pos).normalize(),{knock:13*power});
  }
  for(const prop of [...world.barrels,...world.breakables]){
    if(!prop.alive)continue;
    const at=V(prop.x,prop.y,prop.z),power=pressure(at,barrel?5.5:radius+1);
    if(!power)continue;
    connected=true;
    if(prop.kind==='barrel')prime(pendingBooms,prop,.055+.14*(1-power));
    else damageProp(prop,damage*power,at);
  }
  const chest=hero.pos.clone();chest.y++;
  const force=pressure(chest,radius*.86);
  if(force&&hero.deadT<0&&hero.iframesT<=0){
    damageHero(Math.ceil((barrel?32:18)*force),pos);
    hero.vel.addScaledVector(chest.sub(pos).normalize(),force*11);
    hero.vel.y=Math.max(hero.vel.y,force*5);
  }
  if(!barrel&&connected)run.hits++;
}
function heavyImpact(pos,bolt){
  effects.explosion(pos,1.5,0xffb13c);
  audio.sfx('explosion',{v:.85});
  shakeMag=Math.min(.6,shakeMag+.3);
  triggerHitStop(.075,.1);
  blast(pos,hero.stats.heavyRadius,bolt.dmg,false);
}
function tryMelee(){
  hero.combo=hero.chain>0?(hero.combo+1)%3:0;
  hero.chain=.92;hero.buffer=0;hero.charge=0;
  hero.meleeT=0;hero.meleeCd=hero.combo===2?.46:.4;
  struck.clear();
  const chest=hero.pos.clone();chest.y+=1.17;
  const dir=V(Math.sin(camYaw),0,Math.cos(camYaw));
  const near=acquire(chest,dir,chest,enemies,world,1.4,lockedTarget,4.5);
  const distance=near?Math.hypot(near.pos.x-hero.pos.x,near.pos.z-hero.pos.z):0;
  hero.duel=null;
  if(near?.kind==='walker'&&hero.grounded&&distance<3.65&&Math.abs(near.pos.y-hero.pos.y)<.28&&
      (near.hp<=near.maxHp*.38||near.stagger>0)){
    hero.duel=combatFeelEnabled ? {enemy:near,t:0,contact:new ContactWindow()} : {enemy:near,t:0};
    hero.meleeCd=1;hero.combo=1;hero.iframesT=1;
    near.vel.set(0,0,0);near.stateT=0;
  }
  const spacing=hero.duel?1.57:Math.max(2,(near?.radius||0)+.59);
  hero.rush={enemy:near,spacing,travel:near?clamp(distance-spacing,0,2.48):1.51,used:0};
  hero.slashYaw=near?Math.atan2(near.pos.x-hero.pos.x,near.pos.z-hero.pos.z):camYaw;
  audio.sfx('melee');
}
// Rising kick uses the displayed left-foot contact bone before blade follow-through.
// Stock rig is the fallback. An imported avatar supplies its own visible toe/foot.
function sampleDuelContact(){
  if (!combatFeelEnabled || world?.isM02Canyon || world?.isM09Observatory || world?.isM13Chart || world?.isM16LastGate) return;
  const duel=hero.duel,e=duel?.enemy;
  if(!duel||!e||e.dead||!enemies.includes(e)||hero.deadT>=0||state!=='playing')return;
  const foot=heroModel.avatarContactFoot||heroModel.bones?.ToeL||heroModel.bones?.FootL;
  if(!foot)return;
  const source=foot.getWorldPosition(V());
  const target=enemyCenter(e,V());
  const chest=hero.pos.clone().add(V(0,1,0));
  const event=duel.contact.sample({
    time:duel.t,source,target,radius:e.radius*.83+.15,
    permit:point=>cover(chest,V(point.x,point.y,point.z),world).t>1&&
      cover(chest,target,world).t>1,
  });
  const reduced=motionReduced();
  if(event.anticipation&&!reduced){
    // Small, once-only charge gesture. The existing rig already raises its boot
    // and exposes the jet flame in this pose; don't add a full-screen flash.
    effects.burst(source,{count:6,colors:[0x63e6ff,0xaddcff],speed:2.4,life:.22,size:3,grav:0});
  }
  if(!event.contact)return;
  const feel=impactProfile('kick',{reduced,shake:save.settings.shake});
  const at=V(event.contact.position.x,event.contact.position.y,event.contact.position.z);
  // Preserve the existing scripted duel's balance: kick gives a reaction, the
  // existing swept blade deals damage. It cannot award extra damage/salvage.
  e.impulse={x:.49*Math.sin(hero.slashYaw),z:.49*Math.cos(hero.slashYaw),duration:.41,t:0};
  e.hurtT=Math.max(e.hurtT,.3);
  e.flashT=Math.max(e.flashT, reduced ? .22 : .8);
  effects.sparks(at,null,feel.sparks);
  if(feel.ring)effects.shockwave(at,feel.ring,0x76f6ff);
  audio.sfx('hit');
  triggerHitStop(feel.stop,feel.slow);
  shakeMag=Math.min(.5,shakeMag+feel.shake);
  boom.punch=Math.max(boom.punch,feel.fov);
}
function sweepBlade(){
  const tip=heroModel.parts.tip.getWorldPosition(V()),guard=heroModel.parts.guard.getWorldPosition(V());
  if(hero.meleeT>=.28&&hero.meleeT<=.575){
    const chest=hero.pos.clone();chest.y+=1.25;
    const finisher=hero.combo===2;
    const slices=Math.max(1,Math.ceil(lastTip.distanceTo(tip)/.22));
    const a=V(),b=V();
    function contact(target,p,r){
      if(struck.has(target)||cover(chest,p,world,target).t<=1)return false;
      for(let i=0;i<=slices;i++){
        a.lerpVectors(lastGuard,guard,i/slices);b.lerpVectors(lastTip,tip,i/slices);
        if(sphere(a,b,p,r+.19)<=1){struck.add(target);return true;}
      }
      return false;
    }
    for(const e of [...enemies]){
      if(e.dead)continue;
      const p=enemyCenter(e,V());
      if(!contact(e,p,e.hitR))continue;
      const paired=hero.duel?.enemy===e;
      const force=p.clone().sub(chest).normalize().addScaledVector(
        V(Math.cos(hero.yaw),0,-Math.sin(hero.yaw)),hero.combo===1?.39:-.39).normalize();
      damageEnemy(e,paired?e.hp:[27,34,54][hero.combo],p,force,{knock:finisher||paired?15:3,blade:true});
      triggerHitStop(finisher?.048:.035,.08);
      boom.punch=finisher?2.8:1.2;
      boom.jolt=hero.combo===1?-.023:.023;
    }
    for(const prop of [...world.breakables,...world.barrels]){
      const p=V(prop.x,prop.y,prop.z);
      if(prop.alive&&contact(prop,p,.83))damageProp(prop,36,p);
    }
    for(let i=0;i<slices;i++){
      b.lerpVectors(lastTip,tip,i/slices);
      effects.spawnParticle(b.x,b.y,b.z,0,.2,0,.12,6,0x76f6ff,0,0);
    }
  }
  lastTip.copy(tip);lastGuard.copy(guard);
}

// ---------------- hero update ----------------
const aimPoint=new T.Vector3(),reticleHit={enemy:null};
const _aimDir = new T.Vector3(), _moveDir = new T.Vector3(), _camPos = new T.Vector3(), _chest = new T.Vector3();
function heroAimDir() {
  const yaw=camYaw+recoil.x, pitch=camPitch+recoil.y;
  return _aimDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
}
function updateWeapon(){
  const w=weapons[hero.weapon];
  setText('weaponName',w);
  setText('weaponHint','R SWAP  /  1 PISTOL · 2 DUAL · 3 SWORD');
  document.querySelector('.tbtn.swap span').textContent=w;
  for(const button of document.querySelectorAll('.tbtn.fire')){
    const label=hero.weapon===2?'SLASH':'FIRE';
    button.querySelector('span').textContent=label;
    button.setAttribute('aria-label',label);
  }
  $('heroName').querySelector('span').textContent='◆ '+w;
}
function selectWeapon(){
  const p=input.pressed;
  const requested=[1,2,3].findIndex(n=>p.has('Digit'+n));
  if(requested>=0)hero.pendingWeapon=requested;
  else if(p.has('swap')||p.has('prev'))hero.pendingWeapon=((hero.pendingWeapon??hero.weapon)+(p.has('prev')?2:1))%3;
  if(hero.pendingWeapon===null||hero.meleeT>=0||hero.deadT>=0)return;
  hero.weapon=hero.pendingWeapon;hero.pendingWeapon=null;
  hero.charge=hero.fireBuffer=0;hero.offhand=false;
  updateWeapon();audio.sfx('swap');
}
function updateHero(dt) {
  const st = hero.stats;
  hero.chain -= dt;
  hero.fireCd -= dt; hero.meleeCd -= dt; hero.iframesT -= dt; hero.hurtT = Math.max(0, hero.hurtT - dt * 2.4);
  hero.jetT = Math.max(0, hero.jetT - dt * 2);
  hero.landT = Math.max(0, hero.landT - dt / .15);
  if (hero.meleeCd < 0) hero.meleeCd = 0;
  recoil.step(dt);
  hero.buffer=Math.max(0,hero.buffer-dt);
  if(hero.duel){
    const duel=hero.duel,e=duel.enemy;
    duel.t+=dt;
    hero.meleeT=clamp((duel.t-.425)/.48,0,.999);
    if(!combatFeelEnabled&&!duel.kicked&&duel.t>=.27&&!e.dead){
      duel.kicked=true;
      if(e.pos.distanceTo(hero.pos)<2.3&&cover(hero.pos.clone().add(V(0,1,0)),enemyCenter(e,V()),world).t>1){
        e.impulse={x:.49*Math.sin(hero.slashYaw),z:.49*Math.cos(hero.slashYaw),duration:.41,t:0};
        effects.sparks(enemyCenter(e,V()),null,15);audio.sfx('hit');
        triggerHitStop(.04,.03);
      }
    }
    if(duel.t>=1){hero.duel=null;hero.meleeT=-1;}
  }else if(hero.meleeT>=0){
    hero.meleeT+=dt/(hero.combo===2?.46:.4);
    if(hero.meleeT>=1)hero.meleeT=-1;
  }
  if (hero.deadT >= 0) {
    hero.deadT += dt;
    hero.vel.x *= Math.exp(-6 * dt); hero.vel.z *= Math.exp(-6 * dt);
    hero.pos.addScaledVector(hero.vel, dt);
    hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
    heroModel.group.position.copy(hero.pos);
    heroModel.group.rotation.y = hero.yaw;
    heroModel.animate(dt, { speed: 0, grounded: true, deadT: hero.deadT, baseY: hero.pos.y, hurtT: 0 });
    heroModel.group.updateMatrixWorld(true);
    return;
  }
  // energy regen + dash recharge
  hero.energy = clamp(hero.energy + dt * (hero.grounded ? 13 : 0), 0, st.maxEnergy);
  if (hero.charges < st.dashCharges) {
    hero.chargeT += dt;
    if (hero.chargeT >= st.dashRecharge) { hero.chargeT = 0; hero.charges++; }
  } else hero.chargeT = 0;
  // heat
  const special=hero.resonance?.action,blocking=hero.resonance?.guarding;
  if(!special&&!blocking)selectWeapon();
  if(input.pressed.has('fire'))hero.fireBuffer=.12;
  else hero.fireBuffer=Math.max(0,hero.fireBuffer-dt);
  let trigger=input.firing||hero.fireBuffer>0;
  vent(hero,dt,elapsed-hero.lastFireT);
  const oldX=hero.pos.x,oldZ=hero.pos.z;
  const aiming = input.aim;
  // --- movement basis (camera-relative)
  const fwd = _v1.set(Math.sin(camYaw), 0, Math.cos(camYaw));
  const right = _v2.set(-fwd.z, 0, fwd.x); // cross(fwd, up): facing -Z (yaw=π) -> right = +X ✓
  _moveDir.set(0, 0, 0)
    .addScaledVector(fwd, input.moveY)
    .addScaledVector(right, input.moveX);
  const moveLen = _moveDir.length();
  const hasMove = moveLen > 0.08;
  if (hasMove) _moveDir.normalize();
  hero.sprinting=(input.sprint||input.cruise||input.keys.has('ControlLeft')||input.padSprint)&&hasMove&&!aiming;
  const speedMul=(hero.sprinting?1.42:1)*st.speedMul*(input.keys.has("KeyC")?.32:(aiming&&!hero.flight)?.55:1);


  if (input.pressed.has('jump') && !hero.duel&&!special) {
    toggleJet(hero);
    if (hero.takeoff || hero.flight) audio.sfx(hero.takeoff ? 'jump' : 'jet');
  }
  // --- dash
  hero.dashBuffer=input.pressed.has('dash')?.14:Math.max(0,hero.dashBuffer-dt);
  if(hero.dashBuffer>0&&hero.meleeT>.63&&!hero.duel&&hero.charges>0&&(hero.grounded||!hero.airDashUsed)){
    hero.meleeT=-1;hero.meleeCd=0;hero.buffer=0;
  }
  if (hero.dashBuffer>0 && hero.meleeT<0 && hero.dashT<=0 && hero.charges > 0 && hero.deadT < 0 && (!hero.grounded ? !hero.airDashUsed : true)) {
    hero.dashBuffer=0;hero.charges--; hero.dashT = 0.22;
    hero.iframesT = Math.max(hero.iframesT, 0.38);
    if (hasMove) hero.dashDir.copy(_moveDir);
    else hero.dashDir.set(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
    if (!hero.grounded) hero.airDashUsed = true;
    if (input.moveY < -.55 && (hero.flight || hero.takeoff)) toggleJet(hero);
    hero.landT = 0;
    // Dash vents weapon heat (-45, clears overheat)
    ventWeaponHeat(45);
    audio.sfx('dash');

    fovKick = 9;
    effects.burst(_v1.set(hero.pos.x, hero.pos.y + 0.3, hero.pos.z), { count: 12, colors: [0x63e6ff, 0xffffff], speed: 4, life: 0.35, size: 6, grav: 0 });
  }


  // --- melee
  if(!special&&!blocking&&(input.pressed.has('melee')||(hero.weapon===2&&trigger))){
    hero.buffer=.145;hero.fireBuffer=0;
  }
  if(special||blocking)hero.buffer=0;
  if(hero.buffer>0&&!hero.duel&&hero.dashT<=0&&(hero.meleeCd<=0||hero.meleeT>.73))tryMelee();

  // --- horizontal velocity
  if (hero.dashT > 0) {
    effects.puff(_v1.set(hero.pos.x, hero.pos.y + 0.4, hero.pos.z), 0x63c8ff, 1, 5);
    hero._trailT = (hero._trailT || 0) - dt;
    if (hero._trailT <= 0) {
      hero._trailT = 0.045;
      effects.addTrailPoint(hero.pos.x, hero.pos.y, hero.pos.z, 0.85, 0x0a0a0d, 6);
      { // wet-road tire spray behind the dash (plaza + ring road only)
        const hr = Math.hypot(hero.pos.x, hero.pos.z);
        if (hr < 13 || (hr > 23.5 && hr < 31.5)) effects.burst(_v1.set(hero.pos.x - Math.sin(hero.yaw) * 0.3, hero.pos.y + 0.15, hero.pos.z - Math.cos(hero.yaw) * 0.3), { count: 3, colors: [0xbfd9ec, 0x8fb6cc], speed: 3.5, life: 0.45, size: 3.5, grav: -11, dir: { x: -Math.sin(hero.yaw), y: 0.5, z: -Math.cos(hero.yaw) }, spread: 0.8 });
      }
      effects.smokePuff(_v1.set(hero.pos.x - Math.sin(hero.yaw) * 0.3, hero.pos.y + 0.25, hero.pos.z - Math.cos(hero.yaw) * 0.3),
        { count: 1, color: 0x9a8d78, size: 1.5, life: 0.85, spread: 0.4, up: 1.1, peak: 0.3 });
    }
  }
  // Keep each collision step below a quarter metre even during a dash.
  // Integrate the change in root displacement, once per simulation step.
  const slices=Math.max(1,Math.ceil(dt*120)),h=dt/slices;
  const rush=hero.meleeT>=0?hero.rush:null;
  let advance=0;
  if(rush){
    const phase=hero.duel?hero.duel.t*1.82:hero.meleeT;
    const travel=rush.travel*T.MathUtils.smoothstep(phase,.074,.394);
    advance=Math.max(0,travel-rush.used)/slices;
    rush.used=travel;
  }
  for(let i=0;i<slices;i++){
    const wasGrounded=hero.grounded;
    if(hero.dashT>0){
      const burstSpeed=25*(.55+.45*hero.dashT/.22);
      hero.vel.x=hero.dashDir.x*burstSpeed;
      hero.vel.z=hero.dashDir.z*burstSpeed;
      if(!wasGrounded)hero.vel.y=Math.max(hero.vel.y,-1);
      hero.dashT=Math.max(0,hero.dashT-h);
    }else{
      const maxSpeed=(hero.flight?13.4:7.4)*speedMul;
      const accel=hero.grounded?(hasMove?14:19):hero.flight?6:4.5;
      const speed=hasMove?maxSpeed*Math.min(moveLen,1):0;
      hero.vel.x=damp(hero.vel.x,_moveDir.x*speed,accel,h);
      const forwardZ=_moveDir.z*speed;
      hero.vel.z=damp(hero.vel.z,world?.m14WorkerRescue?.guideSpeed?.(hero,forwardZ)??forwardZ,accel,h);
      if(rush&&(hero.meleeT<.59||hero.duel)){
        hero.vel.x=hero.vel.z=0;
        const e=rush.enemy;
        if(e&&!e.dead){
          const x=e.pos.x-hero.pos.x,z=e.pos.z-hero.pos.z,d=Math.hypot(x,z);
          hero.slashYaw=angleLerp(hero.slashYaw,Math.atan2(x,z),1-Math.exp(-24*h));
          advance=Math.min(advance,Math.max(0,d-rush.spacing));
        }
        hero.pos.x+=Math.sin(hero.slashYaw)*advance;
        hero.pos.z+=Math.cos(hero.slashYaw)*advance;
      }
    }
    if(special&&hero.dashT<=0){
      hero.vel.x=hero.vel.z=0;
      const sn=Math.sin(special.yaw),cs=Math.cos(special.yaw);
      hero.pos.x+=(sn*resonance.travel+cs*resonance.strafe)/slices;
      hero.pos.z+=(cs*resonance.travel-sn*resonance.strafe)/slices;
    }
    const launching = hero.takeoff > 0;
    const floor = hero.flight || launching ? (world.heroGroundHeight?.(hero.pos.x,hero.pos.z,hero.pos.y)??world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y)) : 0;
    jetStep(hero,floor,h);
    if (launching && hero.flight) audio.sfx('jet');
    const prevVy=hero.vel.y,prevFeetY=hero.pos.y;
    hero.pos.addScaledVector(hero.vel,h);
    world.resolveHeroVertical?.(hero.pos,hero.vel,prevFeetY,.45);
    world.resolvePlatformStep?.(hero.pos,.45,prevFeetY,prevVy);
    world.resolveXZ(hero.pos,.45,hero.pos.y);
    const gh=world.heroGroundHeight?.(hero.pos.x,hero.pos.z,hero.pos.y)??world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y);
    if(!hero.flight&&hero.pos.y<=gh&&hero.vel.y<=.5){
      if (!wasGrounded) {
        if (prevVy < -11) { audio.sfx('land'); effects.puff(_v1.set(hero.pos.x, hero.pos.y + 0.15, hero.pos.z), 0xcfc4b0, 8, 7); effects.smokePuff(_v1.set(hero.pos.x, hero.pos.y + 0.3, hero.pos.z), { count: 6, color: 0xb09a78, size: 2.0, life: 1.0, spread: 1.4, peak: 0.32 }); shakeMag = Math.min(0.4, shakeMag + 0.08); }
        else if (prevVy < -4) effects.puff(_v1.set(hero.pos.x, hero.pos.y + 0.1, hero.pos.z), 0xcfc4b0, 3);
        hero.airDashUsed = false;
        if (prevVy < -4) hero.landT = 1;
      }
      hero.pos.y = gh; hero.vel.y = 0; hero.grounded = true;
    } else if (hero.pos.y > gh + 0.03) {
      hero.grounded = false;
    }
  }
  // booster pads & energy rings: launch along pad direction + energy refill + heat vent
  if (hero.grounded && hero.deadT < 0&&!hero.duel) {
    for (const pad of world.boostPads) {
      if (pad.cd > 0) continue;
      if (Math.hypot(hero.pos.x - pad.x, hero.pos.z - pad.z) < 2.0) {
        pad.cd = 1.4;
        hero.dashT = 0.34;
        hero.dashDir.set(pad.dirX, 0, pad.dirZ);
        hero.iframesT = Math.max(hero.iframesT, 0.35);
        hero.vel.y = Math.max(hero.vel.y, 4.2);
        hero.grounded = false;
        hero.energy = clamp(hero.energy + 25, 0, hero.stats.maxEnergy);
        ventWeaponHeat(45);
        run.slingshots++;
        fovKick = 13;
        audio.sfx('jet'); audio.sfx('dash');
        effects.burst(_v1.set(pad.x, 0.4, pad.z), { count: 20, colors: [0xffb13c, 0xff8c2e, 0xffffff], speed: 6, life: 0.45, size: 6, grav: -2 });
        if (!run.boostSeen) { run.boostSeen = true; toast('⚡ BOOST PAD — +ENERGY', 1800, 1); }
      }
    }
  }
  // arena micro-gravity sling pads: vertical + directional impulse, heat vent, starburst + slingshot SFX
  if (hero.deadT < 0 && !hero.duel && world.gravPads) {
    for (const gp of world.gravPads) {
      if (gp.cd > 0) continue;
      if (Math.hypot(hero.pos.x - gp.x, hero.pos.z - gp.z) < (gp.radius || 2.35) && Math.abs(hero.pos.y - gp.y) < 2.4) {
        gp.cd = 1.5;
        let dx = gp.dirX || 0, dz = gp.dirZ || 0;
        const dl = Math.hypot(dx, dz);
        if (dl > 0.01) { dx /= dl; dz /= dl; }
        else { dx = Math.sin(hero.yaw); dz = Math.cos(hero.yaw); }
        const pwr = clamp((gp.power ?? 20) / 20, 0.85, 1.3);
        hero.dashT = 0.36;
        hero.dashDir.set(dx, 0, dz);
        hero.vel.y = Math.max(hero.vel.y, 10.4 * pwr);
        hero.grounded = false; hero.airDashUsed = false;
        hero.iframesT = Math.max(hero.iframesT, 0.42);
        hero.energy = clamp(hero.energy + 30, 0, hero.stats.maxEnergy);
        ventWeaponHeat(45);
        run.slingshots++;
        fovKick = 14;
        audio.sfx('slingshot');
        effects.starburst(_v1.set(gp.x, gp.y + 0.65, gp.z), 1.65, 0x63e6ff);
        effects.burst(_v1.set(gp.x, gp.y + 0.5, gp.z), { count: 18, colors: [0x63e6ff, 0xffd27a, 0xffffff], speed: 7, life: 0.45, size: 5.5, grav: -2 });
        if (!run.gravPadSeen) { run.gravPadSeen = true; toast('⚡ GRAV-PAD SLINGSHOT', 1500, 1); }
      }
    }
  }

  // Solve camera after movement but before pose and ballistics, once per frame.
  updateCamera(dt);
  sightPoint(camera,world,enemies,aimPoint,reticleHit);
  // Acquire against the current rendered ray, before consuming the trigger.
  const automatic = save.settings.autoFire && hero.weapon!==2 &&
    (!hero.grounded || aiming || lockedTarget);
  const soft = save.settings.autoLock && !lockedTarget;
  const chest=hero.pos.clone().add(V(0,1.47,0));
  const direct=reticleHit.enemy;
  const candidate=direct ? (cover(chest,enemyCenter(direct,V()),world).t>1 ? direct : null)
    : (soft || save.settings.assist || lockedTarget)
      ? acquire(camera.position,camera.getWorldDirection(V()),chest,enemies,world,.053,autoLockTarget,56)
      : null;
  autoLockTarget = soft ? candidate : null;
  assisted = save.settings.assist ? candidate : null;
  if (automatic && candidate && (!lockedTarget || (candidate===lockedTarget && !hiddenFor))) {
    const muzzle = hero.weapon===1 && hero.offhand ? heroModel.parts.leftMuzzle : heroModel.parts.muzzle;
    if (cover(muzzle.getWorldPosition(V()),enemyCenter(candidate,V()),world).t>1) trigger=true;
  }
  const sightDelta=aimPoint.clone().sub(hero.pos);
  const sightYaw=Math.atan2(sightDelta.x,sightDelta.z);
  const ready=aiming||trigger||input.heavyHeld||input.padHeavy||hero.charge>0||
    !!lockedTarget||elapsed-hero.lastFireT<.25;
  // --- facing
  // Travel stays camera-relative. Backpedalling and strafing change the
  // foot cycle, never the heading by a quarter turn on a trigger edge.
  const desiredYaw=travelFacing({touch:input.device==='touch',grounded:hero.grounded,flight:hero.flight,ready,moving:hasMove,moveX:_moveDir.x,moveZ:_moveDir.z,heroYaw:hero.yaw,camYaw,sightYaw,melee:hero.meleeT>=0,slashYaw:hero.slashYaw});
  hero.yaw = angleLerp(hero.yaw, desiredYaw, 1 - Math.exp(-(hero.meleeT>=0?29:12)*dt));

  // --- fire blaster
  if(special)hero.yaw=special.yaw;
  if(blocking)hero.yaw=angleLerp(hero.yaw,camYaw,1-Math.exp(-18*dt));
  const firing = !special&&(!blocking||hero.weapon===0)&&hero.weapon!==2 && trigger && hero.deadT < 0 && hero.meleeT < 0;
  const shoot=firing&&hero.fireCd<=0&&!hero.overheated&&!input.heavyHeld&&!input.padHeavy&&!hero.charge;
  let pulse=0;
  if(shoot){
    hero.fireBuffer=0;
    hero.fireCd=1/(st.fireRate*(hero.weapon===1?1.64:1))+(elapsed-hero.lastFireT<.24?Math.max(-dt,hero.fireCd):0);
    hero.lastFireT = elapsed;
    hero.heat += hero.weapon===1?5.2:6.2;
    if (hero.heat >= 100) {
      hero.heat = 100; hero.overheated = true; audio.sfx('overheat');
      const bossActive = run.bossRef && !run.bossRef.dead && (run.bossRef.charging || run.bossRef.state === 'chargeTele' || run.bossRef.state === 'magTele' || run.bossRef.state === 'slam' || run.bossRef.shieldT > 0);
      if (!bossActive) toast('⚠ BLASTER OVERHEATED — DASH TO VENT', 1200, 2);
    }

  }
  // --- heavy pulse charge
  const heavyHeld = !special&&!blocking&&(input.heavyHeld || input.padHeavy);
  if (heavyHeld && hero.deadT < 0 && hero.meleeT < 0) {
    if (hero.charge === 0) audio.sfx('heavy');
    hero.charge = clamp(hero.charge + dt / 0.6, 0, 1);
    heroModel.parts.muzzle.getWorldPosition(_v1);
    effects.spawnParticle(_v1.x, _v1.y, _v1.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.25, 5 + hero.charge * 5, 0xffb13c, 0, 0);
  } else if (hero.charge > 0) {
    const c = hero.charge; hero.charge = 0;
    if (c >= 0.25 && hero.energy >= 15+c*25) {
      hero.energy = Math.max(0, hero.energy - (15 + c * 25));
      pulse=c;
    } else if (c >= 0.25) { audio.sfx('overheat'); toast('NOT ENOUGH ENERGY FOR PULSE', 1100); }
  }

  // --- footsteps / jet particles
  const dx=hero.pos.x-oldX,dz=hero.pos.z-oldZ;
  const distance=Math.hypot(dx,dz);
  const hSpeed=distance/Math.max(dt,.0001);
  if(hero.grounded&&hSpeed>.5&&hero.dashT<=0){
    if (Math.random() < dt * 6) effects.puff(_v1.set(hero.pos.x, hero.pos.y + 0.08, hero.pos.z), 0xb8a888, 1, 4);
  }
  if (hero.jetT > 0 && hero.jetT < 0.9) effects.burst(_v1.set(hero.pos.x - Math.sin(hero.yaw) * 0.2, hero.pos.y + 0.16, hero.pos.z - Math.cos(hero.yaw) * 0.2), { count: 2, colors: [0xff9a3c, 0xffd27a], speed: 2.5, life: 0.3, size: 5, grav: 3 });
  if (hero.jetT > 0.4 && hero.grounded && hSpeed > 6) {
    hero._trailT = (hero._trailT || 0) - dt;
    if (hero._trailT <= 0) { hero._trailT = 0.05; effects.addTrailPoint(hero.pos.x, hero.pos.y, hero.pos.z, 0.7, 0x0a0a0d, 5); }
  }
  if (hero.deadT >= 0) hero.deadT += dt;

  // --- apply to model
  heroModel.group.position.copy(hero.pos);
  heroModel.group.rotation.y = hero.yaw;
  const aimPitch=Math.atan2(sightDelta.y-1.44,Math.max(.35,Math.hypot(sightDelta.x,sightDelta.z)));
  const _yawDelta = angleDelta(hero._prevYaw ?? hero.yaw,hero.yaw);
  hero._prevYaw = hero.yaw;
  const heroTurnRate = dt > 0 ? _yawDelta / dt : 0;
  { // Night Shift stems: continuous jetpack engine + surface scuff, driven per frame
    const jettingNow = hero.jetT > 0.4;
    audio.setEngine({
      level: hero.deadT >= 0 ? 0 : (jettingNow ? 0.15 : hero.dashT > 0 ? 0.11 : hSpeed > 1 ? 0.03 : 0.014),
      rpm: jettingNow ? 0.9 : hero.dashT > 0 ? 0.62 : clamp(hSpeed / 18, 0, 0.45),
      load: (jettingNow || hero.dashT > 0) ? 1 : clamp(hSpeed / 18, 0, 1),
      boost: jettingNow ? clamp(hero.jetT, 0, 1) : 0,
    });
    const slipNow = hero.dashT > 0 ? 0.9 : (hero.grounded && hSpeed > 9 && Math.abs(heroTurnRate) > 2.4 ? clamp(Math.abs(heroTurnRate) / 4, 0, 1) : 0);
    audio.setSurface({ speed: hSpeed, slip: slipNow, grounded: hero.grounded });
    if (world.rumbleStrips) { // front axle now, rear axle 1.9m/speed later (audio schedules both)
      for (const st of world.rumbleStrips) {
        st.cd = Math.max(0, st.cd - dt);
        if (st.cd > 0 || !hero.grounded || hSpeed < 4.5 || hero.deadT >= 0) continue;
        const dx = hero.pos.x - st.x, dz = hero.pos.z - st.z;
        const tan = dx * st.tanX + dz * st.tanZ, rad = dx * st.radX + dz * st.radZ;
        if (Math.abs(tan) < 2.4 && Math.abs(rad) < 3.4) {
          st.cd = 1.4;
          audio.rumbleStrip(clamp(hSpeed / 16, 0.35, 1.1), hSpeed);
          if (save.settings.shake) shakeMag = Math.min(0.5, shakeMag + 0.06);
        }
      }
    }
  }
  if(special&&resonance.pose.rise>0){
    const limit=clearance(world,hero.pos,.55,2);
    resonance.pose.rise=Math.min(resonance.pose.rise,limit);
    if(limit<1)resonance.pose.flip=0;
  }
  heroModel.animate(dt, {
    footfall:()=>audio.sfx('step'),floor:world.groundHeight,ads:aiming,lookYaw:ready?angleDelta(hero.yaw,sightYaw):0,aimPoint:ready?aimPoint:null,
    finish:hero.duel?.t,hitSide:hero.hitSide,special:hero.resonance?.pose,blocking,
    speed:hSpeed,grounded:hero.grounded,vy:hero.vel.y,distance,kick:recoil.kick,fireNow:shoot||pulse>0,
    forward:distance?(dx*Math.sin(hero.yaw)+dz*Math.cos(hero.yaw))/distance:1,
    sideways:distance?(dx*Math.cos(hero.yaw)-dz*Math.sin(hero.yaw))/distance:0,
    aiming:ready, firing, meleeT: hero.meleeT >= 0 ? hero.meleeT : -1,
    dashing: hero.dashT > 0, hurtT: hero.hurtT, deadT: hero.deadT,
    jetting: hero.jetT > 0.4, aimPitch,
    crouch: aiming && hSpeed < 0.6 && hero.grounded, baseY: hero.pos.y, landT: hero.landT,
    turnRate: heroTurnRate, combo:hero.combo,weapon:hero.weapon,offhand:hero.offhand,
    charging:hero.charge>0||pulse>0, takeoff:hero.takeoff/WINDUP,
  });
  heroModel.group.updateMatrixWorld(true);
  if (combatFeelEnabled) sampleDuelContact();
  if(hero.meleeT>=0)sweepBlade();
  if(shoot||pulse>0)fireWeapon(aiming,pulse);
}
function ventWeaponHeat(amount = 45) {
  if (hero.heat <= 0 && !hero.overheated) return false;
  const wasOver = hero.overheated;
  hero.heat = Math.max(0, hero.heat - amount);
  if (hero.heat < 100) hero.overheated = false;
  if (wasOver && !hero.overheated) toast('💨 HEAT VENTED', 900, 1);
  return true;
}
function fireWeapon(aiming,charge){
  const heavy=charge>0,st=hero.stats,speed=heavy?46:82;
  const chest=hero.pos.clone();chest.y+=1.47;
  const left=hero.weapon===1&&hero.offhand&&!heavy;
  const muzzle=(left?heroModel.parts.leftMuzzle:heroModel.parts.muzzle).getWorldPosition(V());
  const from=cover(chest,muzzle,world).t<=1?chest:muzzle;
  const sight=camera.getWorldDirection(V());
  const hardLock=lockedTarget&&!lockedTarget.dead&&hiddenFor===0;
  const target=hardLock?lockedTarget:autoLockTarget||assisted;
  const dir=aimPoint.clone().sub(from).normalize();
  if(dir.dot(sight)<.1)dir.copy(sight);
  // Preserve direct shots at stationary weak points. Moving targets can
  // leave the ray during the bolt's travel, so lead within the same cap.
  if(target && (!reticleHit.enemy || (target===reticleHit.enemy && target.vel.lengthSq()>1))){
    const center=enemyCenter(target,V());
    if(cover(from,center,world).t>1){
      const next=lead(from,center,target.vel,speed);
      const desired=(cover(from,next,world).t>1?next:center).sub(from).normalize();
      const maxBendDeg = !hero.grounded || hardLock ? 5 : aiming ? 4 : 3;
      bend(dir,desired,T.MathUtils.degToRad(maxBendDeg));
    }
  }
  const dmg=heavy?st.heavyDmg*(.45+.55*charge):st.blasterDmg*(aiming?1.1:1);
  const color=heavy?0xffb13c:0x63e6ff;
  const bolt=effects.fireBolt(from,dir,speed,{color,dmg,fromPlayer:true,heavy,len:heavy?2.2:2.6});
  if(!bolt)return;
  if(hero.weapon===1&&!heavy)hero.offhand=!left;
  heroModel.parts.flash.position.copy(from);
  heroModel.parts.flash.intensity=heavy?4.1:1.7;
  if(heavy)boom.punch=2.3;
  run.shots++;
  recoil.fire(aiming,heavy);
  audio.sfx(heavy?'heavyFire':'shoot');

  effects.burst(from,{count:heavy?10:4,colors:[color,0xffffff],dir,speed:4,life:.065,size:4,grav:0});
  shakeMag=Math.min(.4,shakeMag+(heavy?.13:aiming?.006:.018));
}

// ---------------- enemies update ----------------
function faceToward(e, tx, tz, dt, rate = 6) {
  const desired = Math.atan2(tx - e.pos.x, tz - e.pos.z);
  e.yaw = angleLerp(e.yaw, desired, 1 - Math.exp(-rate * dt));
}
function enemyFireBolt(e, targetPos, { dmg, speed, color = 0xff5040, spread = 0.05, count = 1 } = {}) {
  e.model.group.updateMatrixWorld(true);
  const from = e.model.parts.muzzle ? e.model.parts.muzzle.getWorldPosition(new T.Vector3()) : V(e.pos.x, e.pos.y + e.centerY, e.pos.z);
  for (let i = 0; i < count; i++) {
    _v1.subVectors(targetPos, from).normalize();
    _v1.x += (Math.random() - 0.5) * spread; _v1.y += (Math.random() - 0.5) * spread * 0.6; _v1.z += (Math.random() - 0.5) * spread;
    _v1.normalize();
    effects.fireBolt(from, _v1.clone(), speed, { color, dmg, fromPlayer: false, len: 1.4, owner:e });
  }
  audio.sfx('enemyShoot', { v: 0.8 });
}
// Recast-style steering: smoothed A* path with per-frame search budget,
// dynamic arrival radius, and stuck-progress recovery.
let _navBudgetT = -1, _navBudgetLeft = 3;
function navSteerDir(e, tx, tz, dt) {
  if (!world || !world.nav) return null;
  if (elapsed !== _navBudgetT) { _navBudgetT = elapsed; _navBudgetLeft = 3; }
  e.navT -= dt;
  const moveDist = Math.hypot(e.pos.x - (e.navProgX ?? e.pos.x), e.pos.z - (e.navProgZ ?? e.pos.z));
  if (moveDist >= 0.5) { e.navProgX = e.pos.x; e.navProgZ = e.pos.z; e.navStallT = 0; }
  else { e.navStallT = (e.navStallT || 0) + dt; }
  const stalled = e.navStallT >= 1.8;
  const moved = Math.hypot(tx - e.navTX, tz - e.navTZ) > 3.5;
  const needPlan = !e.navPath || stalled || (e.navT <= 0 && (moved || e.navIdx >= e.navPath.length - 1));
  if (needPlan && (_navBudgetLeft > 0 || !e.navPath)) {
    if (_navBudgetLeft > 0) _navBudgetLeft--;
    e.navPath = world.nav.findPath(e.pos.x, e.pos.z, tx, tz, e.radius * 0.8 + 0.3);
    e.navIdx = 0; e.navT = 0.55 + Math.random() * 0.3; e.navTX = tx; e.navTZ = tz;
    if (stalled) { e.navStallT = 0; e.navStalls = (e.navStalls || 0) + 1; e.navProgX = e.pos.x; e.navProgZ = e.pos.z; }
    else e.navStalls = 0;
  }
  if (!e.navPath || e.navPath.length < 2) return null;
  const arriveR = Math.max(1.6, (e.speed || 3) * dt * 2.5);
  while (e.navIdx < e.navPath.length - 1 && Math.hypot(e.navPath[e.navIdx].x - e.pos.x, e.navPath[e.navIdx].z - e.pos.z) < arriveR) e.navIdx++;
  const wp = e.navPath[e.navIdx];
  const dx = wp.x - e.pos.x, dz = wp.z - e.pos.z, d = Math.hypot(dx, dz);
  return d < 0.05 ? null : { x: dx / d, z: dz / d };
}
const sentinelFx={
  warn(){audio.sfx('boss',{v:.55});},
  rush(){audio.sfx('dash',{v:1.15});},
  hit(power,boss){return damageHero(power,boss.pos,boss);},
  impact(mark,move){
    const at=mark.clone();at.y+=.22;
    effects.shockwave(at,move.radius,move.tint);
    effects.burst(at,{count:16,colors:[move.tint,0xfff7e8],speed:6,life:.38,size:5,grav:-8});
    audio.sfx('slam');
  }
};
function updateEnemy(e, dt) {
  if(e.vortexLift)e.vortexLift=Math.max(0,e.vortexLift-dt*3.6);
  e.hurtT = Math.max(0, e.hurtT - dt * 3);
  e.flashT = Math.max(0, e.flashT - dt * 6);
  for (const m of e.mats) {
    // Fade the added hit light, preserving the core and visor emission.
    if(e.flashT>0||m.userData.flashing){
      m.emissive.setHex(m.userData.be??0);
      m.emissiveIntensity=m.userData.bi??1;
      if(e.flashT>0){
        m.emissive.multiplyScalar(m.emissiveIntensity);
        m.emissive.r+=.22*e.flashT*e.flashT;
        m.emissive.g+=.016*e.flashT;
        m.emissiveIntensity=1;
      }
      m.userData.flashing=e.flashT>0;
    }
  }
  if (e.blob) {
    const bgy = world.groundHeight(e.pos.x, e.pos.z, 999);
    e.blob.position.set(e.pos.x, bgy + 0.05, e.pos.z);
    if (e.kind === 'drone') e.blob.material.opacity = 0.2;
  }
  if (e.dead) {
    e.deadT += dt;
    e.model.animate(dt, { ...e.animState, hurtT: 0, deadT: e.deadT, speed: 0, charging: false });
    e.model.group.position.y = e.pos.y + (e.kind === 'drone' ? 2.6 - e.deadT * 1.6 : 0);
    if (e.deadT > 1.15) e.removeMe = true;
    return;
  }
  const grace = run.spawnGraceT > 0;
  // Choir AI uses actual collision-resolved player movement, not raw buttons.
  // The exposed native core has a distinct telegraphed echo-point attack, never stock Warden chase.
  if(e.choirEcho?.token===runToken){
    const echo=e.choirEcho, event=echo.step(dt,hero.pos,runToken,state==='playing'&&!grace&&hero.deadT<0);
    if(event==='miss'||event==='pulseHit') damageHero(event==='pulseHit'?18:10,e.pos);
    if(event==='pulseWarning'&&!motionReduced()&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
      effects.shockwave(V(echo.pulseAnchor.x,world.groundHeight(echo.pulseAnchor.x,echo.pulseAnchor.z,999)+.2,echo.pulseAnchor.z),3,0xcbb2ff);
    if(event==='echo'||event==='release'||event==='open'){
      if(!motionReduced()&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
        effects.shockwave(V(e.pos.x,e.pos.y+.3,e.pos.z),4,event==='echo'?0xcbb2ff:0x8df3ff);
      radio('LIRA / RADIO',event==='open'?'All three voices are free. The core is exposed.':event==='release'?'A voice is clear. Read the next movement.':'The Choir is echoing your route. Change it.',2,{priority:3});
    }
    if($('objTitle').textContent!==echo.label||$('objSub').textContent!==echo.hint)
      setObjective(echo.label,echo.open?'Complete the native Choir encounter':'Break the mirrored movement pattern',echo.hint);
    e.vel.set(0,0,0);e.charging=!echo.open||echo.pulseState==='warning';
    e.model.group.rotation.y=e.yaw=Math.atan2(hero.pos.x-e.pos.x,hero.pos.z-e.pos.z);
    e.model.animate(dt,{...e.animState,speed:0,charging:e.charging,attack:'idle',deadT:-1});
    return;
  }
  e.touchCd -= dt;
  if (!grace) {
    e.fireCd -= dt;
    e.attackCd -= dt;
  } else {
    e.chargeWarn = 0;
    e.burstLeft = 0;
  }
  e.strafeT -= dt;
  if (e.strafeT <= 0) { e.strafeT = 2 + Math.random() * 3; e.strafeDir *= -1; }
  const targetPos = e.targetRelay && world.relay ? _v1.set(world.relay.x, 3.4, world.relay.z) : null;
  const goalX = targetPos ? targetPos.x : hero.pos.x;
  const goalZ = targetPos ? targetPos.z : hero.pos.z;
  const dx = goalX - e.pos.x, dz = goalZ - e.pos.z;
  const distGoal = Math.hypot(dx, dz);
  const dh = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z);
  const enrageMul = e.enraged ? 1.3 : 1;
  let moveX = 0, moveZ = 0, speedNow = 0;
  e.charging = false;

  const paired=hero.duel?.enemy===e;
  e.stagger=Math.max(0,(e.stagger||0)-dt);
  if(paired||e.stagger>0){
    faceToward(e,hero.pos.x,hero.pos.z,dt,18);
    if(paired)e.vel.set(0,0,0);
  }else if (e.kind === 'drone') {
    const steering=droneSteering(_v3,e,dx,dz,distGoal);
    speedNow = e.speed * enrageMul;
    moveX=steering.x;moveZ=steering.z;
    faceToward(e, goalX, goalZ, dt, 8);
    // hover fire (paused during spawn grace)
    if (!grace && e.fireCd <= 0 && !e.targetRelay && dh < 36 && hero.deadT < 0) {
      if (!e.chargeWarn) { e.chargeWarn = 0.45; e.charging = true; }
    }
    if (!grace && !e.targetRelay && e.chargeWarn > 0) {
      e.chargeWarn -= dt; e.charging = true;
      if (e.chargeWarn <= 0) {
        e.chargeWarn = 0; e.fireCd = randRange(Math.random, 1.7, 2.6) / (enrageMul * threatNow.aggression);
        _v2.set(hero.pos.x + hero.vel.x * 0.18, hero.pos.y + 1.25, hero.pos.z + hero.vel.z * 0.18);
        enemyFireBolt(e, _v2, { dmg: ENEMIES.drone.dmg * e.dmgMul, speed: 27, spread: 0.06 });
      }
    }
    if (!grace && e.targetRelay && e.fireCd <= 0 && distGoal < 30) {
      if (!e.chargeWarn) e.chargeWarn = 0.5;
      if (e.chargeWarn > 0) { e.chargeWarn -= dt; e.charging = true; if (e.chargeWarn <= 0) { e.chargeWarn = 0; e.fireCd = 2.2 / threatNow.aggression; enemyFireBolt(e, _v2.set(goalX, 3.3, goalZ), { dmg: 16 * e.dmgMul, speed: 26, spread: 0.03 }); } }
    }
  } else if (e.kind === 'walker') {
    const want=walkerRange(e.role,e.targetRelay);
    if (distGoal > want) { const nd = navSteerDir(e, goalX, goalZ, dt); if (nd) { moveX = nd.x; moveZ = nd.z; } else { moveX = dx / distGoal; moveZ = dz / distGoal; } speedNow = e.speed * enrageMul; faceToward(e, goalX, goalZ, dt, 5); }
    else faceToward(e, goalX, goalZ, dt, 7);
    // lunge when hero close and hero is goal
    if (!grace && !e.targetRelay && dh < 4.2 && e.attackCd <= 0 && hero.deadT < 0) {
      e.attackCd = 2.4; e.stateT = 0.45;
      _v2.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      e.vel.x += _v2.x * 13; e.vel.z += _v2.z * 13;
      audio.sfx('dash', { v: 0.7 });
    }
    e.stateT -= dt;
    // ranged
    if (!grace && e.fireCd <= 0 && distGoal < 34 && (e.targetRelay || hero.deadT < 0)) {
      if (!e.chargeWarn) e.chargeWarn = 0.55;
      if (e.chargeWarn > 0) {
        e.chargeWarn -= dt; e.charging = true;
        if (e.chargeWarn <= 0) {
          e.chargeWarn = 0; e.fireCd = randRange(Math.random, 2.2, 3) / (enrageMul * threatNow.aggression);
          const ty = e.targetRelay ? 3.3 : hero.pos.y + 1.2;
          _v2.set(goalX, ty, goalZ);
          enemyFireBolt(e, _v2, { dmg: ENEMIES.walker.dmg * e.dmgMul, speed: 25, spread: 0.045, count: (missionIdx > 6 || e.elite) ? 2 : 1 });
          e.animState.aimPitch = 0.15;
        }
      }
    }
  } else if (e.kind === 'turret') {
    faceToward(e, hero.pos.x, hero.pos.z, dt, 4);
    if (!grace && e.burstLeft===0 && e.fireCd <= 0 && dh < 38 && hero.deadT < 0) {
      if (!e.chargeWarn) e.chargeWarn = 0.65;
      if (e.chargeWarn > 0) {
        e.chargeWarn -= dt; e.charging = true;
        if (e.chargeWarn <= 0 && e.burstLeft <= 0) { e.burstLeft = 3; e.burstT = 0; e.chargeWarn = 0; }
      }
    }
    if (!grace && e.burstLeft > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) {
        const shot=turretShot(e.role,--e.burstLeft);
        e.burstT=shot.interval;
        e.model.parts.muzzle=e.model.parts.muzzles[shot.barrel];
        _v2.set(hero.pos.x + hero.vel.x * 0.12, hero.pos.y + 1.2, hero.pos.z + hero.vel.z * 0.12);
        _v2.x+=Math.cos(e.yaw)*dh*shot.offset;
        _v2.z-=Math.sin(e.yaw)*dh*shot.offset;
        enemyFireBolt(e, _v2, { dmg: ENEMIES.turret.dmg * e.dmgMul, speed: 30, spread: 0.035 });
        if (e.burstLeft <= 0) e.fireCd = randRange(Math.random, 2.4, 3.2) / threatNow.aggression;
      }
    }
    const dy = (hero.pos.y + 1.2) - (e.pos.y + 1.7);
    e.animState.pitch = clamp(-Math.atan2(dy, Math.max(2, dh)), -0.7, 0.7);
    e.animState.charging = e.charging;
  } else if(e.sentinelDuel){
    const chase=e.sentinelDuel.step(e,hero,world,dt,grace,sentinelFx);
    if(e.state==='chase')faceToward(e,hero.pos.x,hero.pos.z,dt,4);
    if(chase){
      const route=navSteerDir(e,hero.pos.x,hero.pos.z,dt);
      moveX=route?.x??dx/Math.max(.001,dh);
      moveZ=route?.z??dz/Math.max(.001,dh);
      speedNow=e.speed*1.85;
    }
  } else { // brute / boss
    const isBoss = e.kind === 'boss';
    if (e.shieldT > 0) {
      e.shieldT -= dt;
      if (Math.random() < dt * 24) effects.spawnParticle(e.pos.x + (Math.random() - 0.5) * 3.4, e.pos.y + e.centerY + (Math.random() - 0.5) * 2.5, e.pos.z + (Math.random() - 0.5) * 3.4, 0, 0.4, 0, 0.5, 4, 0x66ccff, 0, 1);
      if (e.shieldT <= 0) { e.shieldT = 0;
        e.impulse={x:-.46*Math.sin(e.yaw),z:-.46*Math.cos(e.yaw),duration:.62,t:0}; effects.shockwave(V(e.pos.x, e.pos.y + 1.5, e.pos.z), 4, 0x66ccff); }
    }
    if (e.skyshackle) {
      if (e.magRings) { e.magRings.rotation.x += dt * 0.9; e.magRings.rotation.y += dt * 1.35; }
      if (!grace) e.skyCd = (e.skyCd ?? 11) - dt / threatNow.aggression;
      if (!grace && e.skyCd <= 0) {
        // the collapsing sky keeps dropping wreckage around you — visual threat, dodged by moving
        e.skyCd = randRange(Math.random, 11, 15);
        toast('☄ SKY COLLAPSE — WATCH THE FALL!', 1300, 3);
        shakeMag = Math.min(0.55, shakeMag + 0.18);
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * TAU, r = 9 + Math.random() * 9;
          const bx = hero.pos.x + Math.cos(a) * r, bz = hero.pos.z + Math.sin(a) * r;
          pendingBooms.push({ t: i * 0.22, x: bx, y: world.groundHeight(bx, bz, 999) + 1.6, z: bz, scale: 1.35 });
        }
      }
    }
    const volley=hero.resonance?.eye;
    if(volley?.boss===e&&volley.busy&&e.state==='chase'){
      // Keep melee, rush, ranged and magnetic attacks out of a live volley.
      e.charging=!volley.outcome;
      if(!volley.locked)faceToward(e,hero.pos.x,hero.pos.z,dt,3.2);
      e.attack='idle';e.attackT=-1;
    } else if (e.state === 'chargeTele') {
      e.stateT -= dt; faceToward(e, hero.pos.x, hero.pos.z, dt, 3);
      e.attackT = 0; e.attack = 'charge';
      if (Math.random() < dt * 22) effects.puff(_v1.set(e.pos.x, e.pos.y + 0.2, e.pos.z), 0xcfc4b0, 1);
      if (e.stateT <= 0) {
        e.state = 'charging'; e.stateT = 0.85;
        e.chargeDirX = Math.sin(e.yaw); e.chargeDirZ = Math.cos(e.yaw);
        audio.sfx('dash', { v: 1.2 });
      }
    } else if (e.state === 'magTele') {
      e.stateT -= dt; e.charging = true; e.attack = 'charge'; e.attackT = 0;
      faceToward(e, hero.pos.x, hero.pos.z, dt, 2);
      if (Math.random() < dt * 30) effects.spawnParticle(e.pos.x + (e.pos.x - hero.pos.x) * 0.2, e.pos.y + 1.5, e.pos.z + (e.pos.z - hero.pos.z) * 0.2, (hero.pos.x - e.pos.x) * 0.6, 0.5, (hero.pos.z - e.pos.z) * 0.6, 0.3, 4, 0x66ccff, 0, 0);
      if (e.stateT <= 0) {
        e.state = 'chase'; e.attack = 'idle'; e.attackT = -1; e.attackCd = 1.2; e.magCd = randRange(Math.random, 5.5, 7.5);
        audio.sfx('heavyFire', { v: 0.9 });
        effects.shockwave(V(e.pos.x, e.pos.y + 1.5, e.pos.z), 7, 0x66ccff);
        if (hero.deadT < 0 && hero.dashT <= 0 && dh < 22 && dh > 0.5) {
          hero.vel.x += ((e.pos.x - hero.pos.x) / dh) * 15;
          hero.vel.z += ((e.pos.z - hero.pos.z) / dh) * 15;
          hero.vel.y = Math.max(hero.vel.y, 2.5);
          toast('🧲 MAGNETIC PULL!', 1200, 3);
          shakeMag = Math.min(0.55, shakeMag + 0.22);
        } else if (hero.deadT < 0) toast('🧲 PULL BROKEN — NICE DASH!', 1100, 2);
      }
    } else if (e.state === 'charging') {
      e.stateT -= dt;
      speedNow = 15 * enrageMul;
      moveX = e.chargeDirX; moveZ = e.chargeDirZ;
      effects.puff(_v1.set(e.pos.x, e.pos.y + 0.3, e.pos.z), 0xcfc4b0, 2, 6);
      e._trailT = (e._trailT || 0) - dt;
      if (e._trailT <= 0) {
        e._trailT = 0.05;
        effects.addTrailPoint(e.pos.x, e.pos.y + 0.1, e.pos.z, 2.4, 0x14100c, 7);
        effects.smokePuff(_v1.set(e.pos.x, e.pos.y + 0.4, e.pos.z), { count: 2, color: 0xa8916f, size: 2.2, life: 1.1, spread: 1.6, peak: 0.34 });
      }
      if (e.stateT <= 0 || Math.hypot(e.pos.x, e.pos.z) > ARENA_R - 3) {
        e.state = 'stunned'; e.stateT = 1.4; e.attack = 'idle'; e.attackT = -1;
        toast('💥 WARDEN STUNNED — HIT THE CORE!', 1600, 3);
        audio.sfx('slam');
        effects.shockwave(V(e.pos.x, e.pos.y + 0.4, e.pos.z), 5, 0xffb13c);
        shakeMag = Math.min(0.5, shakeMag + 0.2);
      }
    } else if (e.state === 'stunned') {
      e.stateT -= dt; e.attack = 'idle';
      if (e.stateT <= 0) { e.state = 'chase'; e.attackCd = 2.2; }
    } else {
      // chase
      if (dh > 4.4) { const nd = navSteerDir(e, hero.pos.x, hero.pos.z, dt); if (nd) { moveX = nd.x; moveZ = nd.z; } else { moveX = (hero.pos.x - e.pos.x) / dh; moveZ = (hero.pos.z - e.pos.z) / dh; } speedNow = e.speed * enrageMul; }
      faceToward(e, hero.pos.x, hero.pos.z, dt, 3.2);
      e.attack = 'idle'; e.attackT = -1;
      if (!grace && e.skyshackle) {
        e.magCd = (e.magCd ?? 5) - dt / threatNow.aggression;
        if (e.magCd <= 0 && hero.deadT < 0) {
          e.magFlip = !e.magFlip;
          if (e.magFlip && dh < 26) {
            e.state = 'magTele'; e.stateT = 0.75; e.magCd = 7;
            toast('⚠ MAGNETIC SURGE CHARGING — MOVE!', 1100, 3);
          } else {
            e.shieldT = 2.4; e.magCd = randRange(Math.random, 5.5, 7.5);
            toast('🧲 POLARITY SHIELD UP — HOLD FIRE!', 1400, 3);
            audio.sfx('boss', { v: 0.7 });
            effects.shockwave(V(e.pos.x, e.pos.y + 1.5, e.pos.z), 6, 0x66ccff);
          }
        }
      }
      if (!grace && e.attackCd <= 0 && hero.deadT < 0 && e.state === 'chase') {
        if (dh < 3.9 * (isBoss ? 1.3 : 1)) {
          // slam
          e.state = 'slam'; e.stateT = 0.95; e.attack = 'slam'; e.attackT = 0; e.attackCd = randRange(Math.random, 2.6, 3.6) / enrageMul;
          audio.sfx('boss', { v: 0.8 });
        } else if (dh > 9 && dh < 24 && Math.random() < 0.6) {
          e.state = 'chargeTele'; e.stateT = 0.65; e.attackCd = randRange(Math.random, 3.2, 4.6) / enrageMul;
          toast('⚠ WARDEN CHARGING — DODGE!', 1100, 3); audio.sfx('boss', { v: 0.6 });
        } else if (isBoss && dh > 13 && dh < 34) {
          e.state = 'shoot'; e.stateT = 0.9; e.attack = 'shoot'; e.attackT = 0; e.attackCd = randRange(Math.random, 3.4, 4.6) / enrageMul;
          e.charging = true;
        }
      }
    }
    if (e.state === 'slam') {
      e.stateT -= dt;
      e.attackT = clamp(1 - e.stateT / 0.95, 0, 1);
      if (e.attackT >= 0.62 && !e.slamDone) {
        e.slamDone = true;
        audio.sfx('slam');
        effects.shockwave(V(e.pos.x, e.pos.y + 0.3, e.pos.z), 5.2, 0xff8c3c);
        effects.burst(V(e.pos.x, e.pos.y + 0.4, e.pos.z), { count: 26, colors: [0xffb13c, 0xc8a06a, 0xffffff], speed: 8, life: 0.6, size: 6, grav: -9 });
        shakeMag = Math.min(0.65, shakeMag + 0.3);
        if (dh < 4.6 && Math.abs(hero.pos.y-e.pos.y)<2.2 && cover(enemyCenter(e,V()),V(hero.pos.x,hero.pos.y+1,hero.pos.z),world).t>1 && hero.deadT < 0) {
          if(damageHero(24 * e.dmgMul, e.pos)==='hurt'){
            hero.vel.y = Math.max(hero.vel.y, 7);
            hero.vel.x += (hero.pos.x - e.pos.x) / Math.max(1, dh) * 9;
            hero.vel.z += (hero.pos.z - e.pos.z) / Math.max(1, dh) * 9;
          }
        }
      }
      if (e.stateT <= 0) { e.state = 'chase'; e.attack = 'idle'; e.attackT = -1; e.slamDone = false; }
    }
    if (e.state === 'shoot') {
      e.stateT -= dt; e.attackT = clamp(1 - e.stateT / 0.9, 0, 1);
      e.charging = e.attackT < 0.7;
      if (e.attackT >= 0.7 && !e.shootDone) {
        e.shootDone = true;
        _v2.set(hero.pos.x, hero.pos.y + 1.2, hero.pos.z);
        enemyFireBolt(e, _v2, { dmg: 15 * e.dmgMul, speed: 32, spread: e.skyshackle ? 0.09 : (e.enraged ? 0.05 : 0.02), count: e.skyshackle ? 5 : 3 });
        // side bolts handled by spread approx
        audio.sfx('heavyFire', { v: 0.5 });
      }
      if (e.stateT <= 0) { e.state = 'chase'; e.attack = 'idle'; e.attackT = -1; e.shootDone = false; e.charging = false; }
    }
  }
  // --- integrate movement + knockback decay
  // Drones used to converge to 2.5x their authored speed, outrunning
  // both the targeting cone and the available projectile lead.
  if(e.sentinelDuel&&e.state==='charging'){
    e.vel.set(0,0,0);
    if(!paired&&!e.stagger&&!grace&&hero.deadT<0)e.sentinelDuel.rush(e,hero,world,dt,sentinelFx);
  }else if(e.kind==='drone'||e.sentinelDuel){
    e.vel.x=damp(e.vel.x,moveX*speedNow,7,dt);
    e.vel.z=damp(e.vel.z,moveZ*speedNow,7,dt);
  }else{
    const kv = 1 - Math.exp(-7 * dt);
    e.vel.x += ((moveX * speedNow) - e.vel.x * (speedNow > 0 ? 0.4 : 1)) * kv * 1.4;
    e.vel.z += ((moveZ * speedNow) - e.vel.z * (speedNow > 0 ? 0.4 : 1)) * kv * 1.4;
  }
  if (e.stateT && e.kind === 'walker') e.animState.lungeT = clamp(e.stateT / 0.45, 0, 1) * (e.stateT > 0 ? 1 : 0);
  else e.animState.lungeT = 0;
  e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
  // knockback friction when no move intent
  if (speedNow === 0) { e.vel.x *= Math.exp(-5 * dt); e.vel.z *= Math.exp(-5 * dt); }
  if (e.kind !== 'turret') world.resolveXZ(e.pos, e.radius * 0.8, e.pos.y);
  if (e.kind === 'turret') e.pos.y = world.groundHeight(e.pos.x, e.pos.z, 999);
  else if (e.kind !== 'drone') e.pos.y = world.groundHeight(e.pos.x, e.pos.z, e.pos.y);
  else e.pos.y = world.groundHeight(e.pos.x, e.pos.z, 999);
  // separation
  for (const o of enemies) {
    if (paired || o === e || o.dead) continue;
    const sx = e.pos.x - o.pos.x, sz = e.pos.z - o.pos.z;
    const sd = Math.hypot(sx, sz), min = e.radius + o.radius + 0.3;
    if (sd > 0.01 && sd < min) { e.pos.x += (sx / sd) * (min - sd) * 0.5; e.pos.z += (sz / sd) * (min - sd) * 0.5; }
  }
  // A pilot above the gun-beast can fly over it. Check current positions
  // after separation and allow a well-timed counter to interrupt the lunge.
  const reach=hero.pos.y<e.pos.y+e.height && hero.pos.y+1.87>e.pos.y &&
    Math.hypot(hero.pos.x-e.pos.x,hero.pos.z-e.pos.z)<e.radius+.86 &&
    cover(enemyCenter(e,V()),V(hero.pos.x,hero.pos.y+1,hero.pos.z),world).t>1;
  if (!paired&&!e.stagger&&!grace&&e.kind==='walker' && reach && e.touchCd<=0 && hero.deadT<0){
    e.touchCd=1.1;
    const facing=(e.pos.x-hero.pos.x)*Math.sin(hero.yaw)+(e.pos.z-hero.pos.z)*Math.cos(hero.yaw);
    if(hero.meleeT>=.1 && hero.meleeT<=.59 && (hero.combo===2||facing>0)){
      e.vel.x+=Math.sin(hero.yaw)*6;e.vel.z+=Math.cos(hero.yaw)*6;
      e.stagger=.38;e.impulse={x:.4*Math.sin(hero.yaw),z:.4*Math.cos(hero.yaw),duration:.39,t:0};
      triggerHitStop(.04,.03);e.stateT=0;effects.sparks(enemyCenter(e,V()),null,12);
    }else damageHero(12*e.dmgMul,e.pos);
  }
  if (!e.sentinelDuel && (e.kind === 'brute' || e.kind === 'boss') && e.state === 'charging' && reach && e.touchCd <= 0 && hero.deadT < 0) {
    e.touchCd = 0.9; damageHero(20 * e.dmgMul, e.pos);
  }
  // Keep the contact hull outside the pilot after lunges or a parry.
  if(e.kind==='walker'&&hero.pos.y<e.pos.y+e.height){
    const x=e.pos.x-hero.pos.x,z=e.pos.z-hero.pos.z,d=Math.hypot(x,z);
    const min=hero.rush?.enemy===e&&hero.meleeT>=0?hero.rush.spacing:e.radius+.49;
    if(d<min){
      e.pos.x=hero.pos.x+min*(d>.001?x/d:Math.sin(hero.yaw));
      e.pos.z=hero.pos.z+min*(d>.001?z/d:Math.cos(hero.yaw));
      world.resolveXZ(e.pos,e.radius*.8,e.pos.y);
    }
  }
  if(e.sentinelDuel){
    e.signal.draw(e,motionReduced());
    const label=$('bossName'),d=e.sentinelDuel;
    if(label.textContent!==d.label)label.textContent=d.label;
    label.classList.toggle('incoming',!!d.move);
    label.classList.toggle('vulnerable',e.state==='stunned');
  }
  // --- pose model
  e.model.group.position.set(e.pos.x, e.pos.y + (e.kind === 'drone' ? 2.6 : 0)+(e.vortexLift||0), e.pos.z);
  e.model.group.rotation.y = e.yaw;
  { // body rolls into turns, linked to yaw rate (vehicle-style steering rig)
    const dyA = ((e.yaw - (e.prevYaw ?? e.yaw) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    e.prevYaw = e.yaw;
    const yawRate = dt > 0 ? dyA / dt : 0;
    let bankT = e.kind === 'turret' ? 0 : clamp(yawRate * 0.09, -0.38, 0.38);
    if (e.kind === 'drone') bankT += clamp((e.vel.x * Math.cos(e.yaw) - e.vel.z * Math.sin(e.yaw)) * 0.03, -0.3, 0.3);
    e.bank = damp(e.bank || 0, bankT, 8, dt);
    e.model.group.rotation.z = e.bank;
  }
  const hSpeed = Math.hypot(e.vel.x, e.vel.z);
  const fwdComp = e.vel.x * Math.sin(e.yaw) + e.vel.z * Math.cos(e.yaw);
  const rightComp = e.vel.x * Math.cos(e.yaw) - e.vel.z * Math.sin(e.yaw);
  e.animState = {
    speed: hSpeed, velF: fwdComp, velR: rightComp, vy: e.vel.y,
    charging: e.charging, hurtT: e.hurtT, deadT: -1,
    aimPitch: e.animState.aimPitch, pitch: e.animState.pitch || 0,
    attack: e.attack, attackT: e.attackT, enraged: e.enraged, stunned:e.state==='stunned',
    lungeT: e.animState.lungeT || 0, yaw: 0,
  };
  react(e,dt);
  const head=e.model.parts.head;
  if(head&&e.kind!=='turret'){
    const azimuth=angleDelta(e.yaw,Math.atan2(hero.pos.x-e.pos.x,hero.pos.z-e.pos.z));
    head.rotation.y=damp(head.rotation.y,dh<12?clamp(azimuth,-.6,.6):0,8,dt);
  }
}

// ---------------- lock-on & auto-detect ----------------
function toggleLock() {
  if (lockedTarget && !lockedTarget.dead) { lockedTarget = null; audio.sfx('uiBack'); return; }
  const source=hero.pos.clone();source.y+=1.47;
  const best=autoLockTarget&&!autoLockTarget.dead?autoLockTarget:acquire(source,heroAimDir(),source,enemies,world,.95,null,48);
  if (best) { hiddenFor=0;lockedTarget = best; audio.sfx('lock'); }
  else {
    let obstructed = null;
    const fwd = heroAimDir();
    for (const e of enemies) {
      if (e.dead) continue;
      const c = enemyCenter(e, _v2);
      const delta = _v3.subVectors(c, source);
      const d = delta.length(), along = delta.dot(fwd);
      if (d > 48 || along <= 0) continue;
      const err = Math.sqrt(Math.max(0, d * d - along * along)) / along;
      if (err <= 0.95) { obstructed = e; break; }
    }
    if (obstructed) {
      obstructed.flashT = Math.max(obstructed.flashT, 0.95);
      toast('TARGET OBSTRUCTED', 950, 1);
    } else {
      toast('NO TARGET IN SIGHT', 900, 1);
    }
  }
}
function separateMarkerFromTargets(el, x, y) {
  const blockers = [];
  for (const id of ['targetWrap', 'objArrowWrap']) {
    const b = $(id);
    if (!b || b.classList.contains('hidden') || b.style.display === 'none') continue;
    const r = b.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) blockers.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height });
  }
  let sy = y;
  for (const blk of blockers) {
    if (Math.abs(x - blk.x) < 64 && Math.abs(sy - blk.y) < Math.max(28, blk.h * 0.5 + 16)) {
      sy = sy >= blk.y ? blk.y + Math.max(28, blk.h * 0.5 + 16) : blk.y - Math.max(28, blk.h * 0.5 + 16);
    }
  }
  el.style.left = clamp(x, 28, window.innerWidth - 28).toFixed(1) + 'px';
  el.style.top = clamp(sy, 40, window.innerHeight - 40).toFixed(1) + 'px';
}
function updateLock(dt) {
  updateTouchLockLabel(document.querySelector('.tbtn.lock'),world?.m14WorkerRescue?'worker':world?.m14RelayPulse?'pulse':world?.m12TerraceSurvey?'survey':world?.isM16LastGate&&world.m16OptionalActive&&!world.lastGateFlow.gateOpen?'gate':'ground',!!lockedTarget&&!lockedTarget.dead,hiddenFor>0);
  const el = $('lockReticle');
  const autoEl = $('autoLockReticle');
  const active = hero.flight || hero.takeoff>0;
  show($('flightBadge'), !!(active && state==='playing'));
  jetButton.classList.toggle('toggled',active);
  const jetLabel = active ? 'LAND' : 'JET';
  if(jetButton.getAttribute('aria-label')!==jetLabel){
    jetButton.setAttribute('aria-label',jetLabel);
    jetButton.querySelector('span').textContent=jetLabel;
  }

  // Soft targeting never steers the camera or draws a second health bar.
  const tracked=autoLockTarget&&!autoLockTarget.dead&&!lockedTarget;
  if(tracked){
    enemyCenter(autoLockTarget,_v1).project(camera);
    autoEl.style.left=(50+50*_v1.x)+'%';
    autoEl.style.top=(50-50*_v1.y)+'%';
  }
  autoEl.style.display=tracked&&Math.abs(_v1.z)<=1?'block':'none';

  // Gold manual hard-lock reticle
  if (!lockedTarget || lockedTarget.dead) { el.style.display = 'none'; if (lockedTarget && lockedTarget.dead) lockedTarget = null; return; }
  enemyCenter(lockedTarget, _v1);
  const dist = _v1.distanceTo(hero.pos);
  if(hiddenFor>0){el.style.display='none';return;}
  _v1.project(camera);
  if (_v1.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  separateMarkerFromTargets(el, (_v1.x * 0.5 + 0.5) * window.innerWidth, (-_v1.y * 0.5 + 0.5) * window.innerHeight);
  el.querySelector('.lrDist').textContent = Math.round(dist) + 'm';
}

// ---------------- camera ----------------
function updateLook(dt){
  const eye=boom.ready?boom.eye:V(hero.pos.x,hero.pos.y+1.6,hero.pos.z);
  const chest=V(hero.pos.x,hero.pos.y+1.47,hero.pos.z);
  const dir=heroAimDir();
  const ads=input.aim?.57:1;
  let sensitivity=ads;
  if(lockedTarget){
    const center=enemyCenter(lockedTarget,V());
    const blocked=cover(chest,center,world).t<=1||cover(eye,center,world).t<=1;
    hiddenFor=blocked?hiddenFor+dt:0;
    if(lockedTarget.dead||center.distanceTo(chest)>52||hiddenFor>1.5)lockedTarget=null;
    else if(input.flick){
      const next=findAssist(eye,dir,chest,enemies,world,null,input.flick,lockedTarget).target;
      if(next){lockedTarget=next;hiddenFor=0;audio.sfx('lock');}
    }
  }
  if(lockedTarget)sensitivity*=input.flick?0:.24;
  else if(save.settings.assist){
    const assist=findAssist(eye,dir,chest,enemies,world,focus);
    focus=assist.target;
    sensitivity*=1-assist.slow;
    if(assist.inner&&Math.abs(input.moveX)>.08){
      const x=focus.pos.x-hero.pos.x,z=focus.pos.z-hero.pos.z;
      const rate=(z*(focus.vel.x-hero.vel.x)-x*(focus.vel.z-hero.vel.z))/Math.max(4,x*x+z*z);
      camYaw+=clamp(rate,-2.2,2.2)*dt*.21;
    }
  }
  if(input.device==='touch'&&hero.grounded&&!hero.flight&&!lockedTarget){const next=orbitStep(camYaw,camPitch,input.lookDX*sensitivity,input.lookDY*sensitivity);camYaw=next.yaw;camPitch=next.pitch;}
  else {camYaw-=input.lookDX*sensitivity;camPitch=clamp(camPitch-input.lookDY*sensitivity,-25*Math.PI/180,35*Math.PI/180);}
  if(lockedTarget&&hiddenFor===0){
    const p=enemyCenter(lockedTarget,V()).sub(hero.pos);
    const range=Math.hypot(p.x,p.z);
    const yaw=Math.atan2(p.x,p.z)+Math.asin(clamp(boom.x/Math.max(1.7,range),0,.52));
    camYaw=angleLerp(camYaw,yaw,1-Math.exp(-9*dt));
    camPitch=damp(camPitch,clamp(Math.atan2(p.y-boom.y,Math.max(1,range)),-25*Math.PI/180,35*Math.PI/180),9,dt);
  }
}

function updateCamera(dt){
  const aiming=input.aim;
  const mode=!hero.grounded||hero.flight?'air':hero.meleeT>=0?'melee':aiming?'ads':
    hero.dashT>0||hero.sprinting?'boost':lockedTarget?'melee':'hip';
  const dir=heroAimDir();
  boom.step(dt,mode,hero.pos,dir,world,camera.aspect);
  camera.position.copy(boom.eye);
  if(world?.isM09Observatory){const clip=world.m09CameraFallback(hero.pos.clone().add(V(0,1.35,0)),camera.position);if(clip.safe&&clip.clipped)camera.position.copy(clip.position);}
  fovKick=damp(fovKick,0,12,dt);
  shakeMag=Math.max(0,shakeMag-frameRealDt*1.8);
  const target=_v3.copy(camera.position).add(dir);
  if(save.settings.shake&&!motionReduced()){
    target.addScaledVector(boom.right,boom.jolt+Math.sin(elapsed*101)*shakeMag*.027);
    target.y+=Math.cos(elapsed*79)*shakeMag*.02;
  }
  let close=0;
  if(hero.duel&&!motionReduced()){
    const {t,enemy}=hero.duel;
    close=T.MathUtils.smoothstep(t,0,.24)*(1-T.MathUtils.smoothstep(t,.69,1));
    const pivot=hero.pos.clone().lerp(enemy.pos,.5);pivot.y+=1.245;
    const angle=hero.slashYaw+.89+.29*t;
    const side=pivot.clone().add(V(-3.87*Math.sin(angle),.43,-3.87*Math.cos(angle)));
    camera.position.lerp(side,close);
    camera.position.lerpVectors(pivot,camera.position,Math.min(1,cover(pivot,camera.position,world,null,false,.25).t));
    target.lerp(pivot,close);
  }
  const move=hero.resonance?.pose;
  if(move&&!motionReduced()){
    const t=move.t,staff=move.id==='staff';
    const blend=T.MathUtils.smoothstep(t,0,.23)*T.MathUtils.smoothstep(resonance.action.skill.duration-t,0,.36);
    const lift=staff?T.MathUtils.smoothstep(t,1.49,1.98)*(1-T.MathUtils.smoothstep(t,2.96,3.45)):0;
    const angle=resonance.action.yaw+(staff?-.68+1.54*T.MathUtils.smoothstep(t,.75,1.55):.43);
    const storm=move.id==='storm',orbital=move.id==='ash'||move.id==='solar';
    const pivot=hero.pos.clone().add(V(0,1.16+move.rise*.82+(storm?.6:0),0));
    if(orbital)pivot.lerp(resonance.action.marks[0].clone().add(V(0,1.8,0)),.52);
    const range=(camera.aspect<1?7.7:staff?4.85:6.2)-lift*2.45+(storm?2.9:orbital?Math.min(7,pivot.distanceTo(hero.pos)*.85):0);
    const side=pivot.clone().add(V(-Math.sin(angle)*range,staff?-.32+lift*6.8:orbital?5.1:2.2,-Math.cos(angle)*range));
    camera.position.lerp(side,blend);
    camera.position.lerpVectors(pivot,camera.position,Math.min(1,cover(pivot,camera.position,world,null,false,.22).t));
    target.lerp(pivot,blend);
  }
  if(skillShake>0){
    if(save.settings.shake&&!motionReduced()){
      const n=skillShake*60;
      target.addScaledVector(boom.right,Math.cos(n*Math.PI)*n*.018);
      target.y+=Math.sin(2.4*n)*n*.013;
    }
    skillShake=Math.max(0,skillShake-frameRealDt);
  }
  camera.lookAt(target);
  heroModel.fadeNearCamera(boom.length,dt);
  const fov=lerp(boom.fov+(motionReduced()?0:boom.punch),52,close);
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}
  // crosshair spread states
  const ch = $('crosshair');
  ch.style.opacity=hero.duel||move?'0':'1';
  ch.classList.toggle('aiming', aiming);
  ch.style.transform='translate(-50%,-50%) scale('+((aiming?.68:1)+recoil.bloom*.52)+')';
  ch.classList.toggle('tracking',!!(assisted&&!assisted.dead&&elapsed-hero.lastFireT<.19));
}

// ---------------- HUD ----------------
const hudCache = {};
function setText(id, txt) { if (hudCache[id] !== txt) { hudCache[id] = txt; $(id).textContent = txt; } }
function markRelayAttackers(){
  const layer=$('relayThreats');
  let count=0;
  for(const e of enemies){
    if(e.dead || !(e.relayHitUntil>elapsed))continue;
    const p=enemyCenter(e,_v1);
    p.y+=e.hitR+.32;
    p.project(camera);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1)continue;
    const arrow=layer.children[count++] || layer.appendChild(document.createElement('i'));
    arrow.style.left=(50+50*p.x)+'%';
    arrow.style.top=(50-50*p.y)+'%';
  }
  while(layer.childElementCount>count)layer.lastChild.remove();
}

function updateHUD(dt) {
  const st = hero.stats;
  const hpFrac = clamp(hero.hp / st.maxHp, 0, 1);
  $('hpBarFill').style.width = (hpFrac * 100) + '%';
  $('hpGhost').style.width = (hpFrac * 100) + '%';
  $('hpGhost').style.left = '0';
  document.querySelector('.hpBar').classList.toggle('low', hpFrac < 0.3);
  setText('hpText', String(Math.ceil(hero.hp)));
  $('enBarFill').style.width = clamp(hero.energy / st.maxEnergy * 100, 0, 100) + '%';
  setText('enText', String(Math.floor(hero.energy)));
  $('heatBarFill').style.width = hero.heat + '%';
  $('heatWrap').classList.toggle('overheated', hero.overheated || hero.heat > 82);
  setText('heatText', hero.overheated ? 'HOT!' : '');
  // Reticle radial heat arc around crosshair
  const rh = $('reticleHeat'), rhArc = $('reticleHeatArc');
  if (rh) {
    const heatFrac = clamp(hero.heat / 100, 0, 1);
    rh.style.setProperty('--heat', heatFrac.toFixed(3));
    if (rhArc) rhArc.style.strokeDashoffset = (163.36 * (1 - heatFrac)).toFixed(2);
    rh.classList.toggle('active', hero.heat > 1);
    rh.classList.toggle('overheated', !!hero.overheated);
  }
  if (healFlashT > 0) {
    healFlashT -= dt;
    if (healFlashT <= 0) document.querySelector('.hpBar')?.classList.remove('healflash');
  }
  updateHitArcs(dt);
  // Diegetic "CUT!" finisher prompt (<= 6m) & touch melee button glow (<= 4.5m)
  let minFinisherDist = Infinity;
  if (state === 'playing' && hero.deadT < 0) {
    for (const e of enemies) {
      if (e.dead) continue;
      const fin = e.stagger > 0 || e.state === 'stunned' ||
        (e.kind === 'walker' && e.hp <= e.maxHp * 0.38) ||
        ((e.kind === 'boss' || e.kind === 'brute') && (e.state === 'stunned' || e.hp <= e.maxHp * 0.25));
      if (!fin) continue;
      const d = Math.hypot(e.pos.x - hero.pos.x, e.pos.z - hero.pos.z);
      if (d < minFinisherDist) minFinisherDist = d;
    }
  }
  show($('meleePrompt'), minFinisherDist <= 6.0);
  document.querySelector('.tbtn.melee')?.classList.toggle('ready', minFinisherDist <= 4.5);
  $('dmgVignette').classList.toggle('lowhp', hero.hp <= 30 && hero.hp > 0 && state === 'playing');
  if (hero.hp > 30) $('dmgVignette').style.opacity = '0';
  // dash pips
  const dp = $('dashPips');
  if (dp.childElementCount !== st.dashCharges) { dp.innerHTML = ''; for (let i = 0; i < st.dashCharges; i++) dp.appendChild(document.createElement('i')); }
  [...dp.children].forEach((el, i) => el.classList.toggle('on', i < hero.charges));
  const hp2 = $('heavyPips');
  if (hp2.childElementCount !== 4) { hp2.innerHTML = ''; for (let i = 0; i < 4; i++) hp2.appendChild(document.createElement('i')); }
  const chargePips = Math.round(hero.charge * 4);
  [...hp2.children].forEach((el, i) => el.classList.toggle('on', i < chargePips));
  hp2.classList.toggle('charging', hero.charge > 0);
  setText('creditsText', '◈ ' + save.credits);
  if (exploring) setText('shardText', shardProgressText());
  setText('scoreText', 'SCORE ' + run.score.toLocaleString());
  if (run.combo >= 3 && run.comboT > 0) {
    const mult = run.combo >= 30 ? '×3' : run.combo >= 15 ? '×2' : run.combo >= 7 ? '×1.5' : '';
    setText('comboText', run.combo + ' HITS ' + mult);
  } else setText('comboText', '');
  // hitmarker fade
  if (hitmarkerT > 0) { hitmarkerT -= dt; if (hitmarkerT <= 0) $('hitmarker').style.opacity = '0'; }
  // objective arrow
  const op = currentObjectivePos();
  const wrap = $('objArrowWrap');
  if (op) {
    const dx = op.x - hero.pos.x, dz = op.z - hero.pos.z;
    const dist = Math.hypot(dx, dz);
    wrap.style.display = dist < 3.5 ? 'none' : 'block';
    const fwd = _v1.set(Math.sin(camYaw), 0, Math.cos(camYaw));
    _v2.set(dx, 0, dz).normalize();
    const rightComp = _v2.x * -Math.cos(camYaw) + _v2.z * Math.sin(camYaw);
    const fwdComp = _v2.x * fwd.x + _v2.z * fwd.z;
    const ang = Math.atan2(rightComp, fwdComp) * 180 / Math.PI;
    $('objArrow').style.transform = 'rotate(' + ang + 'deg)';
    setText('objDist', Math.round(dist) + 'm');
  } else wrap.style.display = 'none';
  // marker spin/bob
  if (marker.visible) {
    marker.rotation.y += dt * 2.4;
    const dia = marker.getObjectByName('dia'); if (dia) dia.rotation.y += dt * 3;
    marker.position.y += Math.sin(elapsed * 2.6) * dt * 0.35;
  }
  // locked target mini bar
  const tw = $('targetWrap');
  const m = MISSIONS[missionIdx]; const ph = m.phases[run.phaseIdx];
  if (ph?.type==='defend') markRelayAttackers();
  if (ph && ph.type !== 'defend') {
    if (lockedTarget && !lockedTarget.dead) {
      tw.classList.remove('hidden');
      setText('targetName', lockedTarget.kind.toUpperCase());
      $('targetBarFill').style.width = clamp(lockedTarget.hp / lockedTarget.maxHp * 100, 0, 100) + '%';
    } else tw.classList.add('hidden');
  }
  // <= 2 remaining hostiles edge locator arrow in wave/defend
  const eArrow = $('enemyEdgeArrow');
  if (eArrow) {
    const alive = enemies.filter((e) => !e.dead);
    const inFinalWave = ph && (ph.type === 'wave' || ph.type === 'defend') && (!ph.groups || run.groupIdx >= ph.groups.length - 1);
    if (inFinalWave && alive.length > 0 && alive.length <= 2 && state === 'playing') {
      let nearest = alive[0], nd = Infinity;
      for (const e of alive) {
        const d = Math.hypot(e.pos.x - hero.pos.x, e.pos.z - hero.pos.z);
        if (d < nd) { nd = d; nearest = e; }
      }
      enemyCenter(nearest, _v1);
      _v1.project(camera);
      let sx = _v1.x, sy = _v1.y;
      const behind = _v1.z > 1;
      if (behind) { sx = -sx; sy = -sy; }
      const offScreen = behind || Math.abs(sx) > 0.72 || Math.abs(sy) > 0.72;
      if (offScreen || nd > 16) {
        const dx = sx, dy = -sy;
        const ang = Math.atan2(dy, dx);
        const w = window.innerWidth, h = window.innerHeight;
        const rx = w * 0.5 - 52, ry = h * 0.5 - 64;
        const c = Math.cos(ang), s = Math.sin(ang);
        const t = Math.min(Math.abs(c) > 1e-4 ? rx / Math.abs(c) : 1e6, Math.abs(s) > 1e-4 ? ry / Math.abs(s) : 1e6);
        const px = clamp(w * 0.5 + c * t, 46, w - 46);
        const py = clamp(h * 0.5 + s * t, 56, h - 56);
        eArrow.style.left = px.toFixed(1) + 'px';
        eArrow.style.top = py.toFixed(1) + 'px';
        const chev = eArrow.querySelector('.eeaChev');
        if (chev) chev.style.transform = 'rotate(' + (ang * 180 / Math.PI).toFixed(1) + 'deg)';
        const distEl = eArrow.querySelector('.eeaDist');
        if (distEl) distEl.textContent = Math.round(nd) + 'm';
        show(eArrow, true);
      } else show(eArrow, false);
    } else show(eArrow, false);
  }
  drawRadar();
}
const radarCtx = $('radar').getContext('2d');
function drawRadar() {
  const ctx = radarCtx, W = 132, C = W / 2, R = W / 2 - 4;
  ctx.clearRect(0, 0, W, W);
  ctx.save();
  ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.clip();
  ctx.strokeStyle = 'rgba(99,230,255,0.25)'; ctx.lineWidth = 1;
  for (const r of [0.33, 0.66, 1]) { ctx.beginPath(); ctx.arc(C, C, R * r, 0, TAU); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(C, 4); ctx.lineTo(C, W - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, C); ctx.lineTo(W - 4, C); ctx.stroke();
  const scale = R / 46;
  const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
  const rightX = -fwdZ, rightZ = fwdX; // camera-relative right
  const plot = (wx, wz, color, size, shape, pulseRing = false) => {
    const dx = wx - hero.pos.x, dz = wz - hero.pos.z;
    const rx = dx * rightX + dz * rightZ;
    const ry = dx * fwdX + dz * fwdZ;
    let px = C + rx * scale, py = C - ry * scale;
    const d = Math.hypot(px - C, py - C);
    if (d > R - 5) { const k = (R - 5) / d; px = C + (px - C) * k; py = C + (py - C) * k; }
    if (pulseRing) {
      const pr = 5 + ((elapsed * 2.5) % 1) * 7;
      ctx.strokeStyle = 'rgba(255,105,75,' + (1 - ((elapsed * 2.5) % 1)).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = color;
    if (shape === 'diamond') { ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.fillRect(-size / 2, -size / 2, size, size); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(px, py, size, 0, TAU); ctx.fill(); }
  };
  const aliveEnemies = enemies.filter((e) => !e.dead);
  if (exploring) {
    for (const p of pickups) if (p.kind === 'shard') plot(p.pos.x, p.pos.z, '#c08bff', 4, 'diamond', true);
    if (merchantNpc) plot(merchantNpc.mesh.position.x, merchantNpc.mesh.position.z, '#ffc76e', 5, 'diamond');
    const op = currentObjectivePos();
    if (op) plot(op.x, op.z, '#ffd27a', 6, 'diamond');
  }
  const m = MISSIONS[missionIdx]; const ph = m?.phases?.[run.phaseIdx];
  const lastFew = ph && (ph.type === 'wave' || ph.type === 'defend') && (!ph.groups || run.groupIdx >= ph.groups.length - 1) && aliveEnemies.length > 0 && aliveEnemies.length <= 2;
  for (const e of aliveEnemies) plot(e.pos.x, e.pos.z, '#ff5540', e.kind === 'boss' || e.kind === 'brute' ? 5 : 3, 'dot', lastFew);
  const op = currentObjectivePos();
  if (op) plot(op.x, op.z, '#ffd27a', 6, 'diamond');
  if (world && world.relay) plot(world.relay.x, world.relay.z, '#35e0ff', 5, 'diamond');
  // player arrow up
  ctx.fillStyle = '#bff3ff';
  ctx.beginPath(); ctx.moveTo(C, C - 7); ctx.lineTo(C - 5, C + 5); ctx.lineTo(C + 5, C + 5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------------- cutscene ----------------
let cs = null;
function playCutscene(lines, onDone) {
  state = 'cutscene';
  if(camera.aspect<1)resize();
  cs = { lines, i: 0, chars: 0, t: 0, onDone };
  show($('cutscene'), true);
  show($('hud'), false);
  heroModel.group.position.copy(hero.pos);
  showScreen(null); // panels sit above the letterbox layer
  updateTouchVisibility();
  csStartLine();
}
function csStartLine() {
  const [name, text] = cs.lines[cs.i];
  castScene();
  $('csName').textContent = name;
  $('csPortrait').textContent = (name[0] || 'V').toUpperCase();
  $('csPortrait').style.background = name.startsWith('JORA') ? 'radial-gradient(circle at 35% 30%, #d8c8ff, #6b4adf 75%)'
    : name.startsWith('LIRA') ? 'radial-gradient(circle at 35% 30%, #b8ffd8, #17a05a 75%)'
    : name.startsWith('CAEL') ? 'radial-gradient(circle at 35% 30%, #ffd0b8, #c75a2a 75%)'
    : name.startsWith('ASTRO') ? 'radial-gradient(circle at 35% 30%, #b8f3ff, #1e8fa8 75%)'
    : 'radial-gradient(circle at 35% 30%, #ffe9bb, #ffb13c 70%)';
  cs.chars = 0; cs.t = 0; cs.holdT = 0; cs.full = text;
  { // storyboard panel transitions: box cuts in, portrait pops (CSS keyframes)
    const box = $('csBox'); box.classList.remove('shotIn'); void box.offsetWidth; box.classList.add('shotIn');
    const pf = $('csPortrait'); pf.classList.remove('popIn'); void pf.offsetWidth; pf.classList.add('popIn');
  }
  renderCsPips();
  $('csText').textContent = '';
  audio.sfx('ui');
}
function renderCsPips() {
  const el = $('csPips'); if (!el || !cs) return;
  el.innerHTML = cs.lines.map((_, i) => '<i class="' + (i < cs.i ? 'done' : i === cs.i ? 'now' : '') + '"></i>').join('');
}
function csAdvance() {
  if (!cs) return;
  if (cs.chars < cs.full.length) { cs.chars = cs.full.length; $('csText').textContent = cs.full; return; }
  cs.i++;
  if (cs.i >= cs.lines.length) {
    const done = cs.onDone; cs = null;clearGuest();
    camera.fov = 62; camera.updateProjectionMatrix();
    show($('cutscene'), false);
    if (done) done();
    if(camera.aspect<1)resize();
    return;
  }
  csStartLine();
}
// Keep the line of action between the two actors. Reverse the shot and
// tighten the framing as dialogue changes, leaving room for subtitles.
const cast = {};
let guest;
function clearGuest(){
  if(taroOverlay){try{taroOverlay.close();}catch(err){console.warn('Optional adult Taro overlay cleanup',err);}taroOverlay=null;}
  if(liraOverlay){try{liraOverlay.close();}catch(err){console.warn('Optional Lira overlay cleanup',err);}liraOverlay=null;}
  if(joraOverlay){try{joraOverlay.close();}catch(err){console.warn('Optional Jora overlay cleanup',err);}joraOverlay=null;}
  if(caelOverlay){try{caelOverlay.close();}catch(err){console.warn('Optional Cael overlay cleanup',err);}caelOverlay=null;}
  if (guest) scene.remove(guest);
  guest=null;
}
function castScene(){
  clearGuest();
  const other=cs.lines.slice(cs.i).concat(cs.lines).find(([name])=>!name.startsWith('VERRIN'));
  if(!other)return;
  const who=other[0].split(' ')[0];
  guest=cast[who==='CHILD'?'TARO':who];
  if(!guest)return;
  guest.scale.setScalar(who==='CHILD'?.79:who==='ASTRONOMER'?1.14:1);
  guest.position.copy(hero.pos);
  guest.position.x+=1.54;
  guest.rotation.y=Math.PI*.72;
  scene.add(guest);
  if(who==='JORA'&&joraBundle&&joraStockHash&&enabledRuntimeFlag('joraVisualLab',previewSearch)){
    try{const token=String(runToken);joraOverlay=attachJoraVisual({query:previewSearch,state,role:who,stockGuest:guest,scene,runToken:token,lineIndex:cs.i,receipt:{hostAccepted:true,directDialogue:cs.lines.some(([name])=>name==='JORA'),base:JORA_BASE,runToken:token,stockAssetSha:joraStockHash},bundle:joraBundle},{THREE:T,cloneSkeleton});}
    catch(err){console.warn('Optional Jora overlay fallback',err);joraOverlay=null;}
  }
  if(who==='LIRA'&&cs.lines.some(([name])=>name==='LIRA')&&liraBundle&&liraStockHash&&enabledRuntimeFlag('liraVisualLab',previewSearch)){
    try{const token=String(runToken);liraOverlay=attachLiraVisual({query:previewSearch,state,role:who,stockGuest:guest,scene,runToken:token,speaker:cs.lines[cs.i][0],reducedMotion:liraMotionReduced(),receipt:{hostAccepted:true,directDialogue:true,base:LIRA_BASE,runToken:token,stockAssetSha:liraStockHash},bundle:liraBundle},{THREE:T,cloneSkeleton});}
    catch(err){console.warn('Optional Lira visual fallback',err);liraOverlay=null;}
  }
  if(who==='TARO'&&cs.lines.some(([name])=>name==='TARO')&&!cs.lines.some(([name])=>name==='CHILD')&&taroBundle&&taroStockHash&&enabledRuntimeFlag('taroVisualLab',previewSearch)){
    try{const token=String(runToken);taroOverlay=attachTaroVisual({query:previewSearch,state,role:who,stockGuest:guest,scene,runToken:token,speaker:cs.lines[cs.i][0],line:cs.lines[cs.i][1],reducedMotion:taroMotionReduced(),receipt:{hostAccepted:true,directDialogue:true,noChildAlias:true,base:TARO_BASE,runToken:token,stockAssetSha:taroStockHash},bundle:taroBundle},{THREE:T,cloneSkeleton});}
    catch(err){console.warn('Optional adult Taro visual fallback',err);taroOverlay=null;}
  }
  if(who==='CAEL'&&caelBundle&&caelStockHash&&enabledRuntimeFlag('caelVisualLab',previewSearch)){
    try{const token=String(runToken);caelOverlay=attachCaelVisual({query:previewSearch,state,role:who,stockGuest:guest,scene,runToken:token,receipt:{hostAccepted:true,base:CAEL_BASE,runToken:token,stockAssetSha:caelStockHash},bundle:caelBundle},{THREE:T,cloneSkeleton});}
    catch(err){console.warn('Optional Cael overlay fallback',err);caelOverlay=null;}
  }
}
function updateCutscene(dt) {
  if (!cs) return;
  cs.t += dt; cs.holdT = (cs.holdT || 0) + dt;
  const target = Math.min(cs.full.length, Math.floor(cs.t * 42));
  if (target > cs.chars) { cs.chars = target; $('csText').textContent = cs.full.slice(0, cs.chars); }
  const other=guest && !cs.lines[cs.i][0].startsWith('VERRIN');
  const shot=dialogueShot({aspect:camera.aspect,hero:hero.pos,guest,speaker:cs.lines[cs.i][0],
    index:cs.i,last:cs.i===cs.lines.length-1,time:cs.t,reduced:motionReduced()});
  if(Math.abs(camera.fov-shot.fov)>.05){camera.fov=shot.fov;camera.updateProjectionMatrix();}
  camera.position.set(...shot.position);camera.lookAt(...shot.target);
  heroModel.group.rotation.y = .76;
  if(guest){
    const face=guest.getObjectByName(guest.name+'Head');
    face.rotation.x=Math.sin(elapsed*(other?7:2))*(other?.058:.03);
    const toHero=angleDelta(guest.rotation.y+Math.PI,Math.atan2(hero.pos.x-guest.position.x,hero.pos.z-guest.position.z));
    face.rotation.y=damp(face.rotation.y,clamp(toHero,-.56,.56)+.052*Math.cos(elapsed*2),9,dt);
    for(const side of ['R','L']){
      const arm=guest.getObjectByName(guest.name+'Arm'+side);
      const wrist=guest.getObjectByName(guest.name+'Wrist'+side);
      const gesture=other&&side===(cs.i%2?'R':'L')?Math.sin(Math.min(1,cs.t/1.58)*Math.PI):0;
      arm.rotation.x=damp(arm.rotation.x,.04+.44*gesture,8,dt);
      wrist.rotation.x=damp(wrist.rotation.x,.39+1.06*gesture+.06*Math.cos(elapsed*3),9,dt);
    }
  }
  if(joraOverlay){try{if(!joraOverlay.update(dt,{state,runToken:String(runToken),guest,reducedMotion:joraMotionReduced(),hidden:document.hidden===true})) {joraOverlay.close();joraOverlay=null;}}catch(err){try{joraOverlay.close();}catch{}joraOverlay=null;console.warn('Optional Jora visual update fallback',err);}}
  if(liraOverlay){try{if(!liraOverlay.update(dt,{state,runToken:String(runToken),guest,reducedMotion:liraMotionReduced()})){liraOverlay.close();liraOverlay=null;}}catch(err){try{liraOverlay.close();}catch{}liraOverlay=null;console.warn('Optional Lira visual update fallback',err);}}
  if(taroOverlay){try{if(!taroOverlay.update(dt,{state,runToken:String(runToken),guest,reducedMotion:taroMotionReduced()})){taroOverlay.close();taroOverlay=null;}}catch(err){try{taroOverlay.close();}catch{}taroOverlay=null;console.warn('Optional adult Taro visual update fallback',err);}}
  if(caelOverlay){try{if(!caelOverlay.update(dt,{state,runToken:String(runToken),guest})) {caelOverlay.close();caelOverlay=null;}}catch(err){try{caelOverlay.close();}catch{}caelOverlay=null;console.warn('Optional Cael visual update fallback',err);}}
  heroModel.animate(dt, { speed: 0, grounded: true, aiming: false, deadT: -1, holstered: true, lookYaw:guest?.65:0, talking:!other });
  if (input.pressed.has('confirm')) { cs.holdT = 0; csAdvance(); return; }
  // auto-play panels: after the line finishes typing, hold one beat, then cut
  if (cs.chars >= cs.full.length && cs.holdT > cs.full.length / 42 + 2.0) csAdvance();
}

// ---------------- screens / menus ----------------
function showScreen(el) {
  for (const id of ['titleScreen', 'flightScreen', 'missionScreen', 'exploreScreen', 'briefScreen', 'shopScreen', 'settingsPanel', 'helpScreen', 'skillMenu', 'pauseMenu', 'deadScreen', 'resultScreen']) {
    show($(id), $(id) === el);
  }
  updateTouchVisibility();
}
function updateTouchVisibility() {
  if(document.body.classList.contains('inDockTrial'))clearTouchLockLabel(document.querySelector('.tbtn.lock'));
  const inGame = state === 'playing';
  if(!inGame){
    input.clearHeld();
    audio.setEngine({});
    audio.setSurface({});
  }
  const touchOn = input.isTouch && inGame;
  show($('touchUI'), touchOn);
  show($('btnPauseTouch'), touchOn);
  $('btnPauseTouch').style.display = touchOn ? '' : 'none';
  if (!input.isTouch) $('btnPauseTouch').style.display = 'none';
}
function refreshTitle() {
  if(qaMissionSelect){$('titleProgress').textContent='QA · ALL 18 MISSIONS';$('titleCredits').textContent='TEMPORARY SESSION';$('continueLabel').textContent='QA MISSION / PHASE SELECT';$('saveNote').textContent='CAMPAIGN SAVE NOT READ OR WRITTEN';$('saveHint').textContent='PROGRESS NOT SAVED';return;}
  const MC = MISSIONS.length;
  $('titleProgress').textContent = save.unlocked >= MC && save.ranks[MC - 1] ? 'CAMPAIGN COMPLETE ★' : 'MISSION ' + clamp(save.unlocked, 1, MC) + ' OF ' + MC;
  $('titleCredits').textContent = '◈ ' + save.credits + ' CREDITS';
  $('continueLabel').textContent = save.started ? 'CONTINUE — MISSION ' + clamp(save.unlocked, 1, MC) : 'NEW GAME';
  $('saveNote').textContent = save.started ? 'PILOT RECORD: ' + Object.keys(save.ranks).length + '/' + MC + ' MISSIONS RANKED' : 'NEW PILOT RECORD';
  if (save.shards.length) $('continueLabel').textContent += ` · ◆${save.shards.length} SHARDS`;
}
// Per-district shard totals come from the deterministic dressing anchors:
// cached when an Explore world for that district is loaded (exact), else 0
// ("—" in menu displays; the live HUD always shows the exact count).
const exploreDistrictTotals = {};
function districtShardTotal(d) { return exploreDistrictTotals[String(d)] || 0; }
let exploreCurrentCount = null;
function loadMenuScene(fixedIdx) {
  if(joraOverlay||caelOverlay||liraOverlay||taroOverlay)clearGuest();
  const idx = fixedIdx !== undefined ? fixedIdx : qaMissionSelect ? 0 : clamp(save.unlocked - 1, 0, MISSIONS.length - 1);
  missionIdx = idx;
  loadMissionWorld(idx);
  resetHero(V(0, 0, 12));
  hero.pos.y = world.groundHeight(0, 12, 999);
  show($('bossWrap'), false);
  audio.setMood(MISSIONS[idx].district);
}
function typeCls(t = '') {
  const s = t.toLowerCase();
  if (s.includes('race')) return 'race';
  if (s.includes('dogfight')) return 'dogfight';
  if (s.includes('escort') || s.includes('homecoming') || s.includes('evac')) return 'escort';
  if (s.includes('incursion')) return 'incursion';
  if (s.includes('boss') || s.includes('finale')) return 'boss';
  return '';
}
function phaseChip(p) {
  if (p.type === 'crossing') return (p.mode || 'transit').toUpperCase();
  return p.type.toUpperCase();
}
function renderMissionGrid() {
  const g = $('missionGrid'); g.innerHTML = '';
  if(qaMissionSelect){renderQaMissionCards(g,MISSIONS,qaConsole?.start??((i,p,skip)=>{audio.init();audio.sfx('ui');startMission(i,skip,p);}));return;}
  MISSIONS.forEach((m, i) => {
    const locked = i >= save.unlocked;
    const b = document.createElement('button');
    b.className = 'mCard d' + m.district; b.disabled = locked;
    const badge = m.type ? '<div class="mType ' + typeCls(m.type) + '">' + m.type + '</div>' : '';
    const chips = '<div class="mPhases">' + m.phases.map((p) => '<span>' + phaseChip(p) + '</span>').join('') + '</div>';
    b.innerHTML = '<div class="mNum">MISSION ' + String(i + 1).padStart(2, '0') + '</div>' + badge +
      '<div class="mTitle">' + m.title + '</div>' +
      '<div class="mDist">' + DISTRICTS[m.district].name + ' — ' + DISTRICTS[m.district].sub + '</div>' +
      chips +
      (save.ranks[i] ? '<div class="mRank">' + save.ranks[i] + '</div>' : '') +
      (locked ? '<div class="mLock">🔒</div>' : '');
    b.onclick = () => { audio.init(); audio.sfx('ui'); openBrief(i); };
    g.appendChild(b);
  });
}
function renderExploreGrid() {
  const g = $('exploreGrid'); if (!g) return;
  g.innerHTML = '';
  DISTRICTS.slice(0, 3).forEach((dist, d) => {
    const foundIds = save.shards.filter((id) => id.startsWith(`d${d}-`));
    const found = foundIds.length;
    const b = document.createElement('button');
    b.className = 'fCard xCard d' + d;
    const tag = save.explored[String(d)] ? 'VISITED' : 'NEW';
    const total = districtShardTotal(d);
    const shardLine = total > 0
      ? `◆ ${found}/${total} SHARDS RECOVERED`
      : `◆ ${found} SHARD${found === 1 ? '' : 'S'} RECOVERED`;
    b.innerHTML = `<span class="fTag explore">${tag}</span>
      <h3>${dist.name}</h3>
      <p>${dist.sub} — cruise the rooftops, terrace stashes and market stalls, and recover the lost lore shards.</p>
      <span class="expTag">${shardLine}</span>`;
    b.onclick = () => { audio.init(); audio.sfx('ui'); startExplore(d); };
    g.appendChild(b);
  });
}
function openBrief(idx) {
  missionIdx = idx;
  const m = MISSIONS[idx];
  $('briefKicker').textContent = 'MISSION ' + String(idx + 1).padStart(2, '0');
  const bt = $('briefType');
  if (bt) { bt.textContent = m.type || 'OPERATION'; bt.className = 'mType ' + typeCls(m.type || ''); }
  $('briefTitle').textContent = m.title;
  $('briefDistrict').textContent = DISTRICTS[m.district].name + ' — ' + DISTRICTS[m.district].sub;
  $('briefText').textContent = idx===11&&enabledRuntimeFlag('m12PeacefulFarewell',previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin)?'Restore the ring dam, then choose a road beyond Meridian.':idx===17&&enabledRuntimeFlag('m18Nonlethal',previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin)?'Reach the Hollow Gate and align the three Wayfinder channels to release the guardian and stored voices. The original Warden path remains available.':m.brief;
  const bp = $('briefPhases');
  if (bp) bp.innerHTML = m.phases.map((p, k) => '<span>0' + (k + 1) + ' ' + phaseChip(p) + (p.label ? ' · ' + p.label : '') + '</span>').join('');
  const phases = m.phases.length;
  $('briefMeta').innerHTML = '<span>◈ REWARD ' + m.reward + '</span><span>◆ ' + phases + ' OBJECTIVES</span><span>★ BEST RANK: ' + (save.ranks[idx] || '—') + '</span>' + (m.phases.some((p) => p.type === 'boss') ? '<span>⚔ BOSS FIGHT</span>' : '') + (m.phases.some((p) => p.type === 'crossing') ? '<span>✈ FLIGHT PHASE</span>' : '');
  // backdrop world for briefing
  loadMenuScene(idx);
  state = 'brief';
  showScreen($('briefScreen'));
}
let shopReturn = 'title'; // 'title' | 'results'
function openShop(from = 'title') {
  shopReturn = from;
  state = 'shop';
  inspectUpgrade('jet');
  renderShop();
  showScreen($('shopScreen'));
}
function renderShop() {
  $('shopCredits').textContent = '◈ ' + save.credits;
  const g = $('shopGrid'); g.innerHTML = '';
  for (const [key, u] of Object.entries(UPGRADES)) {
    const lvl = save.upgrades[key] || 0;
    const cost = upgradeCost(key, lvl);
    const affordable = lvl < u.max && save.credits >= cost;
    const card = document.createElement('div');
    card.className = 'uCard' + (affordable ? ' affordable' : '');
    card.addEventListener('pointerdown',()=>inspectUpgrade(key));
    card.innerHTML = '<h4>' + u.name + '</h4><p>' + u.desc + '</p><div class="uPips">' +
      Array.from({ length: u.max }, (_, i) => '<i class="' + (i < lvl ? 'on' : '') + '"></i>').join('') + '</div>';
    const btn = document.createElement('button');
    btn.className = 'uBuy';
    btn.textContent = lvl >= u.max ? 'MAXED OUT ★' : 'UPGRADE — ◈ ' + cost;
    btn.disabled = !affordable;
    btn.onclick = () => {
      if (save.credits < cost) return;
      save.credits -= cost; save.upgrades[key] = lvl + 1;
      hero.stats = playerStats(save);
      persist(); audio.sfx('pickup'); renderShop(); refreshTitle();
    };
    card.appendChild(btn);
    g.appendChild(card);
  }
  // ---- lore archive: one-time salvage tiers per shard-count milestone ----
  const head = $('shardArchiveHead');
  if (head) head.textContent = `◆ LORE ARCHIVE — ${save.shards.length}/${SHARD_TIERS[SHARD_TIERS.length - 1].shards} SHARDS`;
  const sg = $('shardRewardGrid');
  if (sg) {
    sg.innerHTML = '';
    SHARD_TIERS.forEach((tier, i) => {
      const claimed = save.shardRewards.includes(i);
      const unlocked = save.shards.length >= tier.shards;
      const card = document.createElement('div');
      card.className = 'uCard shardCard' + (unlocked && !claimed ? ' affordable' : '');
      card.innerHTML = '<h4>◆ ' + tier.name + '</h4><p>Recover ' + tier.shards + ' lore shards' +
        (tier.sigil ? ' — grants the Archivist Sigil: +25 hull, +15 energy' : '') + '</p>';
      const btn = document.createElement('button');
      btn.className = 'uBuy';
      btn.textContent = claimed ? 'CLAIMED ★' : unlocked ? 'CLAIM — ◈ ' + tier.credits : '◆ ' + save.shards.length + '/' + tier.shards;
      btn.disabled = claimed || !unlocked;
      btn.onclick = () => {
        if (claimed || save.shards.length < tier.shards) return;
        save.credits += tier.credits;
        save.shardRewards.push(i);
        hero.stats = playerStats(save);
        persist(); audio.sfx('pickup'); renderShop(); refreshTitle();
      };
      card.appendChild(btn);
      sg.appendChild(card);
    });
  }
}

// settings wiring
const bench = new T.Scene();
const benchCam = new T.PerspectiveCamera(37,1,.01,120);
benchCam.position.set(2.4,1.9,3.3);benchCam.lookAt(0,0,0);
const workLight = new T.DirectionalLight(0xffe1bb,3.5);
workLight.position.set(1,3,1);
bench.add(new T.HemisphereLight(0xeefaff,0x9d8bba,1.8),workLight);
let exhibit;
function inspectUpgrade(key){
  const part={dmg:'Railguns',hp:'Plating',jet:'TwinBoost',heavy:'MissileRack',speed:'FinKit',magnet:'FluxCell'}[key];
  if(exhibit){bench.remove(exhibit);exhibit=null;}
  const tpl=templates?.[part];
  if(!tpl){$('benchTitle').textContent=UPGRADES[key].name+' — preview unavailable';return;}
  exhibit=tpl.clone();
  exhibit.position.set(0,0,0);
  exhibit.scale.setScalar(1.84/new T.Box3().setFromObject(exhibit).getSize(_v1).length());
  bench.add(exhibit);bench.environment=scene.environment;
  $('benchTitle').textContent=UPGRADES[key].name;
}
let settingsReturn = null; // 'title' | 'pause'
function applySettings() {
  audio.setVolume(save.settings.volume);
  audio.setMusicVolume(save.settings.music);
  audio.setEffects(save.settings.fx);
  $('setFX').value=Math.round(save.settings.fx*100);
  $('fxVal').textContent=$('setFX').value;
  document.body.classList.toggle('claw',save.settings.claw);
  input.sensitivity = save.settings.sens;
  input.invertY = save.settings.invert;
  $('scanlines').style.display = save.settings.scan ? '' : 'none';
  $('setVolume').value = Math.round(save.settings.volume * 100);
  $('setMusic').value = Math.round(save.settings.music * 100);
  $('setSens').value = Math.round(save.settings.sens * 100);
  $('volVal').textContent = Math.round(save.settings.volume * 100);
  $('musicVal').textContent = Math.round(save.settings.music * 100);
  $('sensVal').textContent = save.settings.sens.toFixed(1);
  const tog = (id, on, label) => { const el = $(id); el.classList.toggle('on', on); if (label) el.textContent = label; };
  heroModel.helmet=save.settings.helmet;
  tog('setHelmet',heroModel.helmet,heroModel.helmet?'ON':'OFF');
  tog('setClaw',save.settings.claw,save.settings.claw?'ON':'OFF');
  tog('setGyro',!!save.settings.gyro,['OFF','ADS ONLY','ALWAYS'][save.settings.gyro]);
  tog('setAssist',save.settings.assist,save.settings.assist?'ON':'OFF');
  tog('setAutoFire',save.settings.autoFire,save.settings.autoFire?'ON':'OFF');
  tog('setAutoLock',save.settings.autoLock,save.settings.autoLock?'ON':'OFF');
  tog('setInvert', save.settings.invert, save.settings.invert ? 'ON' : 'OFF');
  tog('setShake', save.settings.shake, save.settings.shake ? 'ON' : 'OFF');
  tog('setShadows', save.settings.shadows, save.settings.shadows ? 'ON' : 'OFF');
  tog('setPs2', save.settings.ps2, save.settings.ps2 ? 'ON' : 'OFF');
  tog('setScan', save.settings.scan, save.settings.scan ? 'ON' : 'OFF');
  tog('setBloom', save.settings.bloom, save.settings.bloom ? 'ON' : 'OFF');
  tog('setGrade', save.settings.grade, save.settings.grade ? 'ON' : 'OFF');
  bloomOn = !!save.settings.bloom && !save.settings.ps2;
  if (world) world.setReflections(!save.settings.ps2);
  persist();
}
function bindSettings() {
  $('setVolume').addEventListener('input', (e) => { save.settings.volume = e.target.value / 100; audio.init(); applySettings(); });
  $('setMusic').addEventListener('input', (e) => { save.settings.music = e.target.value / 100; audio.init(); applySettings(); });
  $('setSens').addEventListener('input', (e) => { save.settings.sens = e.target.value / 100; applySettings(); });
  $('setFX').addEventListener('input',e=>{save.settings.fx=e.target.value/100;applySettings();});
  $('setGyro').onclick=async()=>{
    const mode=(save.settings.gyro+1)%3;
    const ok=await input.enableGyro(mode,true);
    save.settings.gyro=ok?mode:0;
    if(!ok)toast('Motion sensor unavailable or permission denied');
    applySettings();
  };
  input.enableGyro(save.settings.gyro).then(ok=>{if(!ok){save.settings.gyro=0;applySettings();}});
  const flipMap = { setHelmet:'helmet',setClaw:'claw',setAssist:'assist',setAutoLock:'autoLock',setAutoFire:'autoFire', setInvert: 'invert', setShake: 'shake', setShadows: 'shadows', setPs2: 'ps2', setScan: 'scan', setBloom: 'bloom', setGrade: 'grade' };
  const flip = (key, after) => $(key).addEventListener('click', () => { audio.init(); audio.sfx('ui'); const sk = flipMap[key]; save.settings[sk] = !save.settings[sk]; applySettings(); if (after) after(); });
  flip('setHelmet');flip('setClaw');flip('setAssist',()=>{assisted=null;});flip('setAutoFire');flip('setAutoLock',()=>{autoLockTarget=null;}); flip('setInvert'); flip('setShake'); flip('setScan'); flip('setBloom'); flip('setGrade');
  flip('setShadows', () => {
    renderer.shadowMap.enabled = save.settings.shadows;
    scene.traverse((o) => { if (o.isMesh && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { mt.needsUpdate = true; }); });
  });
  flip('setPs2', () => applyPixelRatio());
  $('btnWipeSave').addEventListener('click', () => {
    if (!confirm('Erase pilot record, credits and upgrades?')) return;
    input.enableGyro(0);
    save = defaultSave(); persist(); applySettings(); applyPixelRatio(); renderShop(); refreshTitle(); loadMenuScene();
    toast('PILOT RECORD ERASED');
  });
  $('btnSettingsBack').addEventListener('click', () => {
    audio.sfx('uiBack');
    if (settingsReturn === 'pause') { state = 'paused'; showScreen($('pauseMenu')); }
    else { state = 'title'; showScreen($('titleScreen')); refreshTitle(); }
  });
}
function openSettings(from) {
  settingsReturn = from;
  showScreen($('settingsPanel'));
  if (from === 'title') state = 'title';
}

// pause / resume
function openPause() {
  if (state !== 'playing') return;
  if(typeof run!=='undefined'&&run.m08Access)run.m08Access.pause();
  if(typeof world!=='undefined'){world?.m14WorkerRescue?.pause();world?.m14RelayPulse?.pause();}
  if(typeof world!=='undefined')world?.m12TerraceSurvey?.pause();
  if(typeof m17CoreTrial!=='undefined')m17CoreTrial?.runtime?.pause();moonTrial?.runtime?.pause();m09QuietTrial?.runtime?.pause();dockTrial?.controller.pause();anomalyTrial?.controller.pause();finalEncounter?.interaction?.pause();bikeTrial?.runtime.pause();carTrial?.runtime.pause();variantTrial?.runtime.pause();masswrightTrial?.runtime.pause();shelterTrial?.runtime?.pause();workshopTrial?.runtime?.pause();m02TerraceTrial?.runtime?.pause();m07DistributionTrial?.runtime?.pause();onfootTrial?.runtime?.pause();m04Trial?.runtime?.pause();if(world?.isM09Observatory&&world.m09OptionalActive)world.storyFlow.setPaused(true);if(world?.isM13Chart&&world.m13OptionalActive)world.chartFlow.setPaused(true);if(world?.isM16LastGate&&world.m16OptionalActive)world.lastGateFlow.setPaused(true);
  missionLab?.pause(missionIdx,runToken);
  state = 'paused';
  if(typeof releaseSkillInput==='function')releaseSkillInput();
  input.clearHeld();
  audio.setRadioDuck(false);
  input.exitLock();
  $('pauseMission').textContent = typeof gridTrial!=='undefined'&&gridTrial
    ? 'GRID OVERDRIVE — ' + schemeForZone(gridTrial.session.zone).label
    : (typeof exploring !== 'undefined' && exploring
      ? 'EXPLORE — ' + DISTRICTS[exploreDistrict].name.toUpperCase()
      : 'MISSION ' + (missionIdx + 1) + ' — ' + MISSIONS[missionIdx].title.toUpperCase());
  try { qaConsole?.refresh(); } catch (err) { console.warn('Optional QA diagnostics unavailable',err); }
  showScreen($('pauseMenu'));
  updateTouchVisibility();
}
function closePause() {
  input.clearSkillControls?.();
  if(typeof run!=='undefined'&&run.m08Access){run.m08Access.resume();clearDockInput();groundHandoffGuard=true;}
  if(typeof world!=='undefined'&&(world?.m14WorkerRescue||world?.m14RelayPulse)){(world.m14WorkerRescue||world.m14RelayPulse).resume();clearDockInput();groundHandoffGuard=true;}
  if(typeof world!=='undefined'&&world?.m12TerraceSurvey){world.m12TerraceSurvey.resume();clearDockInput();groundHandoffGuard=true;}
  if(typeof m17CoreTrial!=='undefined')m17CoreTrial?.runtime?.resume();moonTrial?.runtime?.resume();m09QuietTrial?.runtime?.resume();dockTrial?.controller.resume();anomalyTrial?.controller.resume();finalEncounter?.interaction?.resume();bikeTrial?.runtime.resume();carTrial?.runtime.resume();variantTrial?.runtime.resume();masswrightTrial?.runtime.resume();shelterTrial?.runtime?.resume();workshopTrial?.runtime?.resume();m02TerraceTrial?.runtime?.resume();m07DistributionTrial?.runtime?.resume();onfootTrial?.runtime?.resume();m04Trial?.runtime?.resume();if(world?.isM09Observatory&&world.m09OptionalActive)world.storyFlow.setPaused(false);if(world?.isM13Chart&&world.m13OptionalActive)world.chartFlow.setPaused(false);if(world?.isM16LastGate&&world.m16OptionalActive){world.lastGateFlow.setPaused(false);clearDockInput();groundHandoffGuard=true;}
  if(typeof course!=='undefined'&&course?.sim?.mode==='binarySurvey')flightInputGuard=new FlightInputQuarantine();
  missionLab?.resume(missionIdx,runToken);
  showScreen(null);
  state = 'playing';
  if (radioT > 0) audio.setRadioDuck(true);
  updateTouchVisibility();
  input.requestLock();
}

function qaCurrentOwner(){
  // Read-only owner inventory. Order matches exclusive frame ownership; mapped reach worlds follow active trials.
  const owner=Object.entries({m17Core:typeof m17CoreTrial!=='undefined'?m17CoreTrial:null,m16ChoirEcho:typeof run!=='undefined'&&!!run.bossRef?.choirEcho&&run.bossRef.choirEcho.token===runToken&&missionIdx===15&&run.phaseIdx===2,m16MirrorPursuit:moonTrial?.mirror,m11PrismRelay:moonTrial?.prism,moonTrial,m18Nonlethal:finalEncounter?.nonlethal,m18FinaleWalk:finalEncounter?.physicalFinale,m17Escape:finalEncounter?.escapeMode,finalEncounter,
    m08Hoverbike:bikeTrial?.hoverbike,bikeTrial,m13NativeCarRace:carTrial?.native,carTrial,variantTrial,m11MasswrightResolve:masswrightTrial?.resolution,masswrightTrial,m10EvacFlight:workshopTrial?.roverFlight,m10RoverDrive:workshopTrial?.roverPhysical,m15CommunityRecovery:workshopTrial?.recovery,m15Community:workshopTrial?.physical,workshopTrial,m15CabinClosure:typeof m15CabinTrial==='undefined'?null:m15CabinTrial,
    m14WorkerRescue:world?.m14WorkerRescue,m14RelayPulse:world?.m14RelayPulse,m12TerraceSurvey:world?.m12TerraceSurvey,m06ResidentRescue:shelterTrial?.residentRescue,m06ShelterWalk:shelterTrial?.physicalM06,m12PeacefulFarewell:shelterTrial?.peaceful,m12Physical:shelterTrial?.physicalM12,shelterTrial,m02QuietSurvey:m02TerraceTrial?.quietSurvey,m02Terrace:m02TerraceTrial,m07Distribution:m07DistributionTrial,m03GroundOperations:typeof m03GroundTrial!=='undefined'&&m03GroundTrial,m05Pursuit:onfootTrial?.pursuit,onfootTrial,m04Trial,m09QuietDiscovery:m09QuietTrial,dockTrial,anomalyTrial,
    m16LastGate:world?.isM16LastGate,m13Chart:world?.isM13Chart,m09Observatory:world?.isM09Observatory,m02Glider:world?.isM02Glider,m02Canyon:world?.isM02Canyon}).find(([,trial])=>trial);
  return owner?.[0]??null;
}
function bindUI() {
  if(qaMissionSelect){
    document.body.dataset.qaMissionSelect='1';
    try{qaConsole=attachQa(MISSIONS,previewSearch,(mi,pi,skip,fixture)=>{
      audio.init();audio.sfx('ui');clearDockInput();
      startMission(mi,skip,pi,fixture);
    },()=>{
      const ph=MISSIONS[missionIdx].phases[run.phaseIdx];
      const owner=qaCurrentOwner();
      return {mi:missionIdx,pi:run.phaseIdx,state,training:!!course&&training,
        mode:run.m04Gate?'m04GateCalibration':run.m08Access?'m08StationAccess':owner || course?.sim.mode || (hero.flight?'hover':ph?.type),
        chapterWorld:world?.chapterId??'legacy-shared-arena',
        chapterGeography:chapterGeographyReport(previewSearch,missionIdx,world,chapterGeographyPreload[missionIdx],!course&&(!owner||['m12TerraceSurvey','m14WorkerRescue','m14RelayPulse','m15CabinClosure'].includes(owner)),chapterGeographyFailure,true),
        ...(owner==='m12TerraceSurvey'?{sourceGoal:'Inspect the three dry conduits and confirm upper approach',failure:'Unavailable survey falls back to source wave; restart resets inspection'}:{}),
        choices:{...save.choices},pendingChoice:run.choice?.resolved?null:run.choice?.id,
        progress:{choir:run.bossRef?.choirEcho?.token===runToken?{voice:run.bossRef.choirEcho.voice,state:run.bossRef.choirEcho.state,misses:run.bossRef.choirEcho.misses}:null,hint:m02TerraceTrial?.quietSurvey?(m02TerraceTrial.runtime?.status.label||'Preparing physical quiet survey'):$(course?'routeCount':'objSub').textContent,
          group:ph?.groups&&!run.m04Gate&&!run.m08Access&&!['m12TerraceSurvey','m14WorkerRescue','m14RelayPulse','m15CabinClosure'].includes(owner)?run.groupIdx+1:null,groups:run.m04Gate||run.m08Access||['m12TerraceSurvey','m14WorkerRescue','m14RelayPulse','m15CabinClosure'].includes(owner)?null:ph?.groups?.length,workerStatus:owner==='m14WorkerRescue'?world.m14WorkerRescue.status(hero).state:null,pulseStations:owner==='m14RelayPulse'?world.m14RelayPulse.status(hero).index:null,m04Calibration:run.m04Gate?{stage:run.m04Gate.stage,branch:run.m04Gate.branch,open:run.m04Gate.open}:null,m08Access:run.m08Access?{stage:run.m08Access.stage,branch:run.m08Access.branch,detected:run.m08Access.detected}:null,inspectedConduits:owner==='m12TerraceSurvey'?world.m12TerraceSurvey.status(hero).index:null,
          hostiles:enemies.filter(e=>!e.dead).length,relay:ph?.type==='defend'?run.relayHp:null,
          rescued:ph?.points?run.rescueIdx:null,bossHP:ph?.type==='boss'?run.bossRef?.hp:null,
          position:hero.pos.toArray(),hp:hero.hp,grounded:hero.grounded,camPitch,camYaw,
          flightDistance:course?.sim.s,hull:course?.sim.hull,creditsEarned:run.creditsEarned}};
    });}catch(err){qaConsole=null;console.warn('Optional QA diagnostics unavailable; native selector retained',err);}
    show($('btnQaSelect'),true);
    $('btnQaSelect').addEventListener('click',()=>{failMissionToTitle();state='missions';renderMissionGrid();showScreen($('missionScreen'));});
  }
  $('escortRelayAssist').addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space')e.stopPropagation();});
  $('escortRelayAssist').addEventListener('click',()=>{if(state==='playing'&&course?.sim.escortRelay&&!flightInputGuard?.active)course.sim.escortRelay.toggleAssist();});
  // keep Space from re-triggering focused buttons during gameplay
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); });
  const click = (id, fn) => $(id).addEventListener('click', () => { audio.init(); fn(); });
  click('btnCrossing', () => { audio.sfx('ui'); state = 'missions'; showScreen($('flightScreen')); });
  click('btnFlightBack', () => { audio.sfx('uiBack'); state = 'title'; showScreen($('titleScreen')); refreshTitle(); });
  click('btnExplore', () => { audio.sfx('ui'); state = 'missions'; renderExploreGrid(); showScreen($('exploreScreen')); });
  show($('btnGridOverdrive'), gridOverdriveEnabled);
  click('btnGridOverdrive', () => { if(!enterGridTrial())renderExploreGrid(); });
  click('btnExploreBack', () => { audio.sfx('uiBack'); state = 'title'; showScreen($('titleScreen')); refreshTitle(); });
  document.querySelectorAll('#flightModeGrid .fCard').forEach((card) => {
    card.addEventListener('click', () => {
      audio.init(); audio.sfx('ui');
      const mode = card.dataset.fmode || 'race';
      const biome = parseInt(card.dataset.fbiome || '0', 10);
      const label = (card.querySelector('h3')?.textContent || mode).toUpperCase();
      launchCourse(true, { mode, biome, label, route: biome });
    });
  });
  click('btnContinue', () => { audio.sfx('ui'); if(qaMissionSelect){state='missions';renderMissionGrid();showScreen($('missionScreen'));return;} const idx = clamp(save.unlocked - 1, 0, MISSIONS.length - 1); startMission(save.started ? idx : 0); });
  click('btnMissions', () => { audio.sfx('ui'); state = 'missions'; renderMissionGrid(); showScreen($('missionScreen')); });
  click('btnMissionBack', () => { audio.sfx('uiBack'); state = 'title'; showScreen($('titleScreen')); refreshTitle(); });
  click('btnShop', () => { audio.sfx('ui'); openShop('title'); });
  click('btnResShop', () => { audio.sfx('ui'); openShop('results'); });
  click('btnShopBack', () => {
    audio.sfx('uiBack');
    if (shopReturn === 'results') {
      state = 'results';
      showScreen($('resultScreen'));
    } else {
      state = 'title';
      showScreen($('titleScreen'));
      refreshTitle();
    }
  });
  click('btnSettings', () => { audio.sfx('ui'); openSettings('title'); });
  click('btnHelp', () => { audio.sfx('ui'); state = 'help'; showScreen($('helpScreen')); });
  click('btnHelpBack', () => { audio.sfx('uiBack'); state = 'title'; showScreen($('titleScreen')); });
  click('btnBriefBack', () => { audio.sfx('uiBack'); state = 'title'; loadMenuScene(); showScreen($('titleScreen')); refreshTitle(); });
  click('btnStartMission', () => { audio.sfx('ui'); if(qaConsole)qaConsole.start(missionIdx,0,false);else startMission(missionIdx); });
  click('btnResume', () => { audio.sfx('ui'); closePause(); });
  click('btnRestart', () => { audio.sfx('ui'); if((typeof run!=='undefined'&&(run.m04Gate||run.m08Access))||(typeof world!=='undefined'&&(world?.m12TerraceSurvey||world?.m14WorkerRescue||world?.m14RelayPulse))||(typeof m15CabinTrial!=='undefined'&&m15CabinTrial)){closePause();restartPhase();}else if(m07DistributionTrial){m07DistributionTrial.runtime?.retry();m07DistributionTrial.dialogue.textContent='';clearDockInput();clearRadio();closePause();}else if(finalEncounter){finalEncounter.interaction?.retry();clearDockInput();closePause();}else if(moonTrial){moonTrial.runtime?.retry();clearDockInput();closePause();}else if(typeof m17CoreTrial!=='undefined'&&m17CoreTrial){if(m17CoreTrial.runtime&&!m17CoreTrial.failed){m17CoreTrial.runtime.retry();clearDockInput();closePause();}else{clearM17CoreTrial();m17CoreUsed=null;closePause();restartPhase();}}else if(m09QuietTrial){if(m09QuietTrial.runtime&&!m09QuietTrial.failed){m09QuietTrial.runtime.recover();clearDockInput();closePause();}else{clearM09QuietTrial();m09QuietUsedToken=null;closePause();restartPhase();}}else if(missionIdx===15&&run.phaseIdx===2&&run.bossRef?.choirEcho?.token===runToken){closePause();restartPhase();}else if(m04Trial){m04Trial.runtime?.retry();clearDockInput();closePause();}else if(onfootTrial){onfootTrial.runtime?.retry();clearDockInput();closePause();}else if(m02TerraceTrial){m02TerraceTrial.runtime?.retry();if(m02TerraceTrial.surveyReadT===null)m02TerraceTrial.dialogue.textContent='';clearDockInput();closePause();}else if(workshopTrial){workshopTrial.runtime?.retry();if(workshopTrial.recovery&&workshopTrial.dialogue)workshopTrial.dialogue.textContent='';clearDockInput();closePause();}else if(shelterTrial){shelterTrial.runtime?.retry();clearDockInput();closePause();}else if(typeof gridTrial!=='undefined'&&gridTrial){closePause();clearGridTrial();enterGridTrial();}else if(bikeTrial||carTrial||variantTrial||masswrightTrial){(bikeTrial||carTrial||variantTrial||masswrightTrial).runtime.retry();clearDockInput();closePause();}else if(dockTrial||anomalyTrial){(dockTrial||anomalyTrial).controller.retry();clearDockInput();closePause();}else if(course)launchCourse(training, courseOpts,false,!!flightInputGuard?.active);else if(qaConsole?.matches(missionIdx))qaConsole.restart();else startMission(missionIdx, true,qaMissionSelect?qaEntryPhase:0); });
  click('btnPauseSettings', () => { audio.sfx('ui'); openSettings('pause'); });
  click('btnQuitTitle', () => { audio.sfx('uiBack'); failMissionToTitle(); });
  click('btnRespawn', () => { audio.sfx('ui'); show($('deadScreen'), false); state = 'playing'; showScreen(null); show($('hud'), true); restartPhase(); input.requestLock(); });
  click('btnDeadQuit', () => { audio.sfx('uiBack'); failMissionToTitle(); });
  click('btnNextMission', () => { audio.sfx('ui'); openBrief(clamp(missionIdx + 1, 0, MISSIONS.length - 1)); });
  click('btnReplay', () => { audio.sfx('ui'); if(qaConsole?.matches(missionIdx))return qaConsole.restart(); startMission(missionIdx, true,qaMissionSelect?qaEntryPhase:0); });
  click('btnResTitle', () => { audio.sfx('uiBack'); failMissionToTitle(); });
  $('btnSkipCut').addEventListener('click', (e) => { e.stopPropagation(); audio.init(); if (cs) { cs.chars = cs.full.length; cs.i = cs.lines.length - 1; csAdvance(); } });
  $('cutscene').addEventListener('click', () => { audio.init(); csAdvance(); });
  $('btnPauseTouch').addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); openPause(); });
  canvas.addEventListener('pointerdown', () => {
    audio.init();
    if (state === 'playing' && !input.locked && !input.isTouch) input.requestLock();
  });
  document.addEventListener('pointerlockchange', () => {
    // losing lock during play (ESC) opens pause — but not when we exit deliberately
    if (!input.locked && state === 'playing' && hero.deadT < 0 && !input.isTouch && input._wasLocked) {
      input._wasLocked = false;
      openPause();
    }
    if (input.locked) input._wasLocked = true;
  });
  window.addEventListener("flightpause", openPause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { audio.suspend(); if (state === 'playing') openPause(); }
    else audio.resume();
  });
}

// ---------------- ambient flyby ships ----------------
const flybys = [];
function initFlybys() {
  if (!templates) return;
  // Filter to packs that actually loaded — a missing foundry pack must not
  // throw here (the procedural-fighter branch below covers that case).
  const makers = [['Kestrel',1.75],['Nightjar',1.42],['Firewing',1.28],['Dreadnought',2.14],['Freighter',1.33],['Bulwark',1.21],['Shuttle',1.4],['Wisp',1.7]]
    .filter(([key]) => templates[key]);
  if (templates.RiftShip) makers.push(['RiftShip', 2.1], ['RiftShip', 1.7]);
  if (templates.VXShip) makers.push(['VXShip', 1.9]);
  if (templates.Patrol) makers.push(['Patrol', 1.8]);
  if (!makers.length) { // no GLB ships: fly the procedural fighter
    for (let i = 0; i < 2; i++) {
      const mesh = buildFighter(i ? 0xff4050 : 0xff9a3c);
      mesh.scale.setScalar(1.6);
      mesh.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      scene.add(mesh);
      flybys.push({ mesh, angle: i * 2.6 + 1, radius: 78 + i * 16, height: 27 + i * 6, speed: 0.05 + i * 0.014, dir: i ? -1 : 1 });
    }
    return;
  }
  makers.forEach(([key, sc], i) => {
    const mesh = templates[key].clone(true);
    mesh.scale.setScalar(sc);
    mesh.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    scene.add(mesh);
    flybys.push({ mesh, angle: i * 2.2, radius: 72 + i * 13, height: 25 + i * 5, speed: 0.045 + i * 0.012, dir: i % 2 ? -1 : 1 });
  });
}
const _fbNext = new T.Vector3();
function updateFlybys(dt) {
  for (const f of flybys) {
    f.angle += dt * f.speed * f.dir;
    const x = Math.cos(f.angle) * f.radius, z = Math.sin(f.angle) * f.radius;
    const y = f.height + Math.sin(f.angle * 3 + f.radius) * 2.2;
    f.mesh.position.set(x, y, z);
    const a2 = f.angle + 0.05 * f.dir;
    _fbNext.set(Math.cos(a2) * f.radius, y, Math.sin(a2) * f.radius);
    f.mesh.lookAt(_fbNext);
    f.mesh.rotateY(-Math.PI / 2); // ship nose is +X in glTF space
    f.mesh.rotateZ(f.dir * 0.28); // banking
    if (Math.random() < dt * 14) effects.spawnParticle(x, y, z, 0, -0.5, 0, 0.5, 5, 0xffb13c, 0.5, 1);
  }
}

// ---------------- main loop ----------------
// Exception isolation: one bad system (or one bad enemy) must never freeze the
// loop or soft-lock the mission — log (throttled) and keep simulating.
const _stepWarned = {};
function safeStep(name, fn) {
  try { fn(); } catch (err) {
    const now = performance.now();
    if (!_stepWarned[name] || now - _stepWarned[name] > 5000) { _stepWarned[name] = now; console.warn('[safeStep]', name, err); }
  }
}
function finiteOrReset(v, fb) {
  if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) { v.copy(fb); return true; }
  return false;
}
const timer = new T.Timer();
timer.connect?.(document);
let menuAngle = 0;
function frame(timestamp) {
  requestAnimationFrame(frame);
  timer.update(timestamp);
  let dt = clamp(finite(timer.getDelta(), 1 / 60), 0, 0.05); // clock hiccups / tab-switch: never negative or huge
  let gdt;
  if (combatFeelEnabled) {
    if ((state !== 'playing' && state !== 'paused') || course || dockTrial || anomalyTrial || finalEncounter || bikeTrial || carTrial || variantTrial || masswrightTrial || shelterTrial || workshopTrial || m02TerraceTrial || m07DistributionTrial || onfootTrial || m04Trial || moonTrial) impactClock.reset();
    gdt = impactClock.advance(dt,{running:state==='playing'&&!course&&!dockTrial&&!anomalyTrial&&!finalEncounter&&!bikeTrial&&!carTrial&&!variantTrial&&!masswrightTrial&&!shelterTrial&&!workshopTrial&&!m02TerraceTrial&&!m07DistributionTrial&&!onfootTrial&&!m04Trial&&!moonTrial,reduced:motionReduced()});
  } else {
    let timeScale = 1;
    if (hitStopT > 0) { hitStopT -= dt; timeScale = hitStopScale; if (hitStopT <= 0) hitStopScale = 1; }
    gdt = dt * timeScale;
  }
  if(verrinRecoilEnabled&&!recoilVisualAllowed())visualRecoilController?.retry();
  frameRealDt = dt;
  elapsed += sourceElapsedDelta(gdt,!!dockTrial||!!anomalyTrial||!!(finalEncounter&&(!finalEncounter.nonlethal||!finalEncounter.interaction||state!=='playing'))||!!bikeTrial||!!carTrial||!!variantTrial||!!masswrightTrial||!!shelterTrial||!!workshopTrial||!!m02TerraceTrial||!!m07DistributionTrial||!!onfootTrial||!!m04Trial||!!moonTrial||!!(flightInputGuard?.active&&flightInputGuard.elapsed<flightInputGuard.maxHold));
  { // adaptive resolution: after warmup, step pixels down under sustained
    // GPU pressure, recover slowly (hysteresis prevents oscillation)
    perfWarmT += dt;
    if (!save.settings.ps2) {
      if (perfWarmT > 3) { perfAccT += dt; perfAccN++; }
      perfEvalT -= dt;
      if (perfEvalT <= 0) {
        perfEvalT = 2.5;
        if (perfAccN >= 30) {
          const avgFps = perfAccN / Math.max(perfAccT, 1e-4);
          if (avgFps < 47 && perfScale > 0.56) { perfScale = Math.max(0.55, perfScale - 0.13); applyPixelRatio(); }
          else if (avgFps > 58 && perfScale < 1) { perfScale = Math.min(1, perfScale + 0.07); applyPixelRatio(); }
        }
        perfAccT = 0; perfAccN = 0;
      }
    }
  }

  if(state!=='playing')input.menu(state==='cutscene');
  const suspended=state!=='playing'||course||finalEncounter||document.body.classList.contains('inDockTrial');
  if(suspended){
    if(state==='paused'){releaseSkillInput();skillBar.hidden=true;}
    else if(skillPhase)clearSkills();
  }
  if(state==='playing'&&typeof resolveControlContext==='function'){
    const phType=(typeof MISSIONS!=='undefined'&&MISSIONS[missionIdx]?.phases?.[run.phaseIdx]?.type)||null;
    const ctrlCtx=resolveControlContext({
      gridZone:(typeof gridTrial!=='undefined'&&gridTrial)?gridTrial.session.zone:null,
      inFlight:!!course,
      inCarOrBike:!!(bikeTrial||carTrial),
      exploring:typeof exploring!=='undefined'&&exploring,
      inRescue:!!(shelterTrial?.physicalM06||world?.m14WorkerRescue),
      phaseType:phType,
    });
    if(typeof input!=='undefined')input.ctrlCtx=ctrlCtx.id;
    applyControlContextDom(ctrlCtx,document,{updateButtons:false});
  }
  if(typeof chapterPropsGroup!=='undefined'&&chapterPropsGroup&&state==='playing'){
    safeStep('chapterProps',()=>{
      const rm=typeof motionReduced==='function'?motionReduced():false;
      if(rm)return;
      for(const c of chapterPropsGroup.children){
        if(c.userData.propRole==='flyby'){
          const a=elapsed*0.22+1.2;
          c.position.set(Math.cos(a)*84,38+Math.sin(a*2.5)*3,Math.sin(a)*84);
          c.rotation.y=-a;
        }else if(c.userData.propRole==='skyline'){
          c.position.y=86+Math.sin(elapsed*0.18)*2.5;
          c.rotation.y=0.55+Math.sin(elapsed*0.08)*0.08;
        }else if(c.userData.propRole==='landmark'){
          c.rotation.y+=dt*0.45;
        }
      }
    });
  }
  if(moonTrial){input.groundOrbit=false;tickMoonTrial(dt);input.postUpdate();return;}
  input.groundOrbit=state==='playing'&&!course&&!dockTrial&&!anomalyTrial&&(!finalEncounter||!!finalEncounter.escapeMode||!!finalEncounter.physicalFinale)&&!bikeTrial&&!carTrial&&!variantTrial&&!masswrightTrial&&(!shelterTrial||shelterTrial.physical)&&(!workshopTrial||workshopTrial.physical&&!workshopTrial.roverFlight)&&(!!finalEncounter?.escapeMode||!!finalEncounter?.physicalFinale||!!shelterTrial?.physical||!!workshopTrial?.physical||!!m02TerraceTrial||!!m07DistributionTrial||!!onfootTrial||!!m04Trial||!!m09QuietTrial||!!m17CoreTrial||!!hero.grounded&&!hero.flight);
  if(finalEncounter){tickFinalEncounter(dt);input.postUpdate();return;}
  if(bikeTrial){tickBikeTrial(dt);input.postUpdate();return;}
  if(carTrial){tickCarTrial(dt);input.postUpdate();return;}
  if(gridTrial){tickGridTrial(dt);input.postUpdate();return;}
  if(variantTrial){tickVariantTrial(dt);input.postUpdate();return;}
  if(masswrightTrial){tickMasswrightTrial(dt);input.postUpdate();return;}
  if(shelterTrial){tickShelterTrial(dt);input.postUpdate();return;}
  if(workshopTrial){tickWorkshopTrial(dt);input.postUpdate();return;}
  if(m07DistributionTrial){tickM07DistributionTrial(dt);input.postUpdate();return;}
  if(m02TerraceTrial){tickM02TerraceTrial(dt);input.postUpdate();return;}
  if(onfootTrial){tickOnfootTrial(dt);input.postUpdate();return;}
  if(m04Trial){tickM04Trial(dt);input.postUpdate();return;}
  if(m17CoreTrial){tickM17CoreTrial(dt);input.postUpdate();return;}
  if(m09QuietTrial){tickM09QuietTrial(dt);input.postUpdate();return;}
  if(dockTrial){tickDockTrial(dt);input.postUpdate();return;}
  if(anomalyTrial){tickAnomalyTrial(dt);input.postUpdate();return;}
  if(course){try{if(course.sim?.mode==='binarySurvey'&&course.surveyFault){if(state==='playing'){exitCourse();clearDockInput();groundHandoffGuard=true;startStockWave(MISSIONS[missionIdx].phases[run.phaseIdx]);}}else fly(gdt);}catch(err){if(course?.sim?.mode!=='binarySurvey')throw err;console.warn('M13 survey runtime fallback',err);if(state==='paused')course.surveyFault=true;else{exitCourse();clearDockInput();groundHandoffGuard=true;startStockWave(MISSIONS[missionIdx].phases[run.phaseIdx]);}}input.postUpdate();return; }
  if(state==='shop'){
    if(exhibit)exhibit.rotation.y+=dt*.6;
    benchCam.aspect=camera.aspect;benchCam.updateProjectionMatrix();
    benchCam.setViewOffset(innerWidth,innerHeight,innerWidth*.30,0,innerWidth,innerHeight);
    renderer.render(bench,benchCam);input.postUpdate();return;
  }
  if (state !== 'playing' && state !== 'paused') heroModel.fadeNearCamera(Infinity,dt);
  if (state === 'playing') {
    if (run.spawnGraceT > 0) run.spawnGraceT = Math.max(0, run.spawnGraceT - gdt);
    input.poll(gdt);
    if(groundHandoffGuard)groundHandoffGuard=quarantineGroundInput(input);
    if (input.pressed.has('pause')) { openPause(); }
    else {
      updateLook(dt);
      if(typeof stepM15CabinBeforeHero==='function')stepM15CabinBeforeHero();
      if(run.m04Gate){run.m04Gate.pendingAction=input.pressed.has('melee');input.pressed.delete('melee');input.pressed.delete('jump');}
      if(run.m08Access){run.m08Access.pendingAction=input.pressed.has('melee');input.pressed.delete('melee');input.pressed.delete('jump');}
      if(typeof stepM03GroundBeforeHero==='function')stepM03GroundBeforeHero();
      if(world?.isM02Glider)stepGliderBeforeHero(world,input,hero,heroModel.bones?.HandL?.getWorldPosition(V()),err=>{console.warn('Optional glider input fallback',err);marker.position.set(world.target[0],world.target[1]+2.4,world.target[2]);setText('objSub','Follow the right shelf stairs to the gold beacon');});
      if(world?.isM09Observatory)stepM09BeforeHero(world,input,hero,{marker,setSub:text=>setText('objSub',text),onFailure:err=>console.warn('Optional M09 input fallback',err)});
      if(world?.isM13Chart)stepM13BeforeHero(world,input,hero,{marker,setSub:text=>setText('objSub',text),onFailure:err=>console.warn('Optional M13 input fallback',err)});
      if(world?.isM16LastGate)stepM16BeforeHero(world,input,hero,{marker,setSub:text=>setText('objSub',text),onFailure:err=>console.warn('Optional M16 input fallback',err)});
      if(world?.m14WorkerRescue)world.m14WorkerRescue.capture(input,!!document.querySelector('.tbtn.lock')?.classList.contains('active'));
      if(world?.m14RelayPulse)world.m14RelayPulse.capture(input,!!document.querySelector('.tbtn.lock')?.classList.contains('active'));
      if(world?.m12TerraceSurvey)world.m12TerraceSurvey.capture(input,!!document.querySelector('.tbtn.lock')?.classList.contains('active'));
      if (input.pressed.has('lock')) toggleLock();
      if (input.pressed.has('mute')) { const m = !audio.muted; audio.setMuted(m); toast(m ? '🔇 MUTED (M)' : '🔊 SOUND ON'); }
      if(skillPhase&&resonance.token!==runToken)clearSkills();
      resonance.token=runToken;
      updateSkills(gdt);
      safeStep('hero', () => updateHero(gdt));
      resolveSkills(gdt);
      recoverM02Trial();
      if(world?.isM09Observatory)stepM09AfterHero(world,gdt,hero,{marker,setSub:text=>setText('objSub',text),radio,toast,onFailure:err=>console.warn('Optional M09 update fallback',err)});
      if(world?.isM13Chart)stepM13AfterHero(world,gdt,hero,{marker,setSub:text=>setText('objSub',text),toast,onFailure:err=>console.warn('Optional M13 update fallback',err)});
      if(world?.isM16LastGate)stepM16AfterHero(world,gdt,hero,{marker,setSub:text=>setText('objSub',text),radio,toast,audio,reducedMotion:motionReduced()||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,onFailure:err=>console.warn('Optional M16 update fallback',err)});
      if(world?.isM02Glider)stepGliderAfterHero(world,gdt,hero,heroModel.bones?.HandL?.getWorldPosition(V()),{marker,setSub:text=>setText('objSub',text),radio,onFailure:err=>console.warn('Optional glider update fallback',err)});
      for (const e of [...enemies]) safeStep('enemy:' + e.kind, () => updateEnemy(e, gdt));
      for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].removeMe) removeEnemy(enemies[i]);
      // NaN watchdog: a poisoned transform can never strand the player/enemies
      if (finiteOrReset(hero.pos, run.phaseStartPos)) {
        hero.vel.set(0, 0, 0);
        hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
      }
      if (!Number.isFinite(hero.vel.x) || !Number.isFinite(hero.vel.y) || !Number.isFinite(hero.vel.z)) hero.vel.set(0, 0, 0);
      for (const e of enemies) {
        if (!Number.isFinite(e.pos.x) || !Number.isFinite(e.pos.z)) e.pos.set(hero.pos.x + 5, e.pos.y, hero.pos.z + 5);
        if (!Number.isFinite(e.vel.x) || !Number.isFinite(e.vel.z)) e.vel.set(0, 0, 0);
      }
      safeStep('effects', () => effects.update(gdt, onBoltMove, world ? (x, z) => world.groundHeight(x, z, 999) : null));
      safeStep('pickups', () => updatePickups(gdt));
      safeStep('booms', () => updatePendingBooms(gdt));
      if (exploring) safeStep('npcs', () => updateNpcs(gdt));
      else safeStep('phase', () => updatePhase(gdt));
      if (run.comboT > 0) { run.comboT -= gdt; if (run.comboT <= 0) run.combo = 0; }
      if(hero.deadT>=0)updateCamera(gdt);
      updateLock(gdt);
      updateHUD(gdt);
      if(typeof applyM15CabinView==='function')applyM15CabinView();
      updateDmgNumbers(gdt);
      updateRadio(gdt);
      const liveInt = run.bossRef && !run.bossRef.dead ? 1 : Math.min(1, enemies.filter(e => !e.dead).length / 6 + (hero.hp < hero.stats.maxHp * 0.35 ? 0.35 : 0));
      audio.setIntensity(exploring ? 0 : liveInt);
      if (world) world.update(gdt, elapsed);
    }
  } else if (state === 'cutscene') {
    updateCutscene(dt);
    effects.update(dt, null);
    if (world) world.update(dt, elapsed);
    updateDmgNumbers(dt);
  } else if (state === 'title' || state === 'brief' || state === 'shop' || state === 'missions' || state === 'help' || state === 'settings') {
    // menu orbit camera around idle hero — framed cleanly in both portrait & landscape so Sabre never clips
    const portrait = camera.aspect < 1;
    const menuFov = portrait ? 68 : 62;
    if (Math.abs(camera.fov - menuFov) > 0.05) { camera.fov = menuFov; camera.updateProjectionMatrix(); }
    menuAngle += dt * .42;
    const az = .26 + .095 * Math.sin(menuAngle);
    const radius = portrait ? 3.25 : 2.62;
    const cx = hero.pos.x + Math.sin(az) * radius, cz = hero.pos.z + Math.cos(az) * radius;
    camera.position.set(cx, hero.pos.y + (portrait ? 1.15 : 1.18) + .06 * Math.sin(menuAngle), cz);
    const lookOffX = portrait ? -0.14 : -0.44 * Math.min(camera.aspect, 1.75);
    camera.lookAt(hero.pos.x + lookOffX, hero.pos.y + (portrait ? 0.96 : 1.04), hero.pos.z);
    heroModel.group.position.copy(hero.pos);
    heroModel.group.rotation.y = .04;
    heroModel.animate(dt, { speed: 0, grounded: true, deadT: -1, aiming: false, showcase: true });
    effects.update(dt, null);
    if (world) world.update(dt, elapsed);
    updateDmgNumbers(dt);
    if (Math.random() < dt * 1.5) effects.spawnParticle(hero.pos.x + (Math.random() - 0.5) * 18, hero.pos.y + Math.random() * 5, hero.pos.z + (Math.random() - 0.5) * 18, 0, 0.7, 0, 2.2, 3.5, 0xffd9a0, 0.4, 0);
  } else {
    // paused / dead / results: gentle idles, no sim
    audio.setEngine({ level: 0 }); audio.setSurface({ speed: 0, slip: 0, grounded: false });
    effects.update(dt * 0.2, null);
    if (state === 'results' || state === 'dead') updatePendingBooms(dt);
    updateDmgNumbers(dt);
  }
  // outro cutscene world anims even on results screen behind panel
  if (state === 'results' && world) world.update(dt, elapsed);
  updateFlybys(dt);
  contactShadows();
  heroModel.parts.flash.intensity*=Math.exp(-16*dt);
  keyLight.position.copy(hero.pos).add(_v1.set(.86,2.8,1.84));
  sun.position.set(hero.pos.x + sunDirV.x * 85, hero.pos.y + sunDirV.y * 85, hero.pos.z + sunDirV.z * 85);
  sun.target.position.set(hero.pos.x, hero.pos.y, hero.pos.z);
  const speedBlur = speedBlurDamp(Math.hypot(hero.vel.x, hero.vel.z), { dashing: hero.dashT > 0, boost: fovKick });
  const nextDamp = damp(afterimagePass.uniforms['damp'].value, speedBlur, 11, dt);
  afterimagePass.uniforms['damp'].value = nextDamp;
  afterimagePass.enabled = nextDamp > 0.005;
  gradePass.enabled = !!save.settings.grade && !save.settings.ps2;
  gradePass.uniforms.uTime.value = elapsed;
  gradePass.uniforms.uCA.value = speedBlur * 0.0035;
  // Route through the composer whenever any of its passes is actually live —
  // previously the filmic grade and speed afterimage were silently bypassed
  // whenever bloom was off (the touch default). Bloom stays heeded via its
  // own enabled flag; on touch the composer only engages while the
  // afterimage is active, keeping the cheap direct-render path otherwise.
  bloomPass.enabled = bloomOn;
  const useComposer = bloomOn || (gradePass.enabled && !input.isTouch) || afterimagePass.uniforms['damp'].value > 0.015;
  const drawFrame = () => { if (useComposer) composer.render(); else renderer.render(scene, camera); };
  if(verrinRecoilEnabled)renderSceneWithVisualRecoil(gdt,drawFrame);
  else drawFrame();
  input.postUpdate();
}

// Procedural fallback pilot (hero.js): used only when vanguard.glb cannot be
// loaded, so a missing pack degrades to a chunky stylized pilot instead of a
// black screen. Adapts buildHero()'s rig to the heroModel contract that
// combat, contact shadows and the avatar loader already rely on
// (parts.muzzle/leftMuzzle/tip/guard/flash, bones.FootL/FootR, animate,
// fadeNearCamera).
function equipFallbackPilot(model) {
  const rig = buildHero();
  model.group.clear();
  model.group.add(rig.group);
  const P = rig.parts;
  model.bones = {
    Hips: P.hips, Spine: P.torso, Chest: P.torso, Head: P.head,
    HandL: P.armL.el, HandR: P.armR.el,
    FootL: P.legL.knee, FootR: P.legR.knee,
  };
  model.parts.muzzle = P.muzzle;
  model.parts.leftMuzzle = P.muzzle;
  model.parts.tip = P.muzzle;
  model.parts.guard = P.armL.el;
  model.parts.flash = new T.PointLight(0x62ebff, 0, 2.8, 2);
  (model.group.parent || model.group).add(model.parts.flash);
  model.animate = (dt, s) => rig.animate(dt, { speed: 0, grounded: true, meleeT: -1, deadT: -1, aiming: false, firing: false, jetting: false, landT: 0, aimPitch: 0, ...s });
  model.fadeNearCamera = () => {};
  model.skinUpdate = null;
  model.removeSkin = null;
  model.helmet = false;
  model.pilotMode = 'fallback-hero';
}

// ---------------- boot ----------------
async function boot() {
  if (missionLab) {
    window.missionLabStatus=()=>missionLab.snapshot();
    window.missionLabStep=action=>missionLab.proposalStep(action);
    // Only a locally built lab marker enables the dev-only title link. No request on default path.
    fetch('lab/lab-manifest.json').then(r=>r.ok?r.json():null).then(m=>{
      if(m?.schema!=='shattered-orbit-dev-lab-v002')return;
      const a=document.createElement('a');a.href='./lab/';a.textContent='PROTOTYPE LAB (separate, no campaign rewards)';
      a.id='prototypeLabLink';a.style.cssText='display:block;color:#c6ece1;text-align:center;font-size:13px;padding:10px;text-decoration:underline';
      document.getElementById('btnHelp')?.insertAdjacentElement('afterend',a);
    }).catch(()=>{});
  }
  if(new URLSearchParams(location.search).has('debug')){
    window.interceptStatus=()=>{
      const s=course?.sim;
      if(!s?.wing)return null;
      const next=s.gates.find(g=>g.s>s.s);
      return {wing:s.wing,t:s.t,x:s.x,y:s.y,vx:s.vx,vy:s.vy,s:s.s,hull:s.hull,kills:s.kills,
        gate:next&&{x:next.x,y:next.y,s:next.s},cells:s.cells,missileCd:s.missileCd,
        locks:s.lockedTargets.map(e=>e.id),cue:interceptGuide(s),
        ace:s.raiders.at(-1).life,shots:s.raiders.reduce((sum,e)=>sum+e.volley,0)};
    };
    window.combatStatus=()=>({
      refit:skills[resonance.selected].id,active:resonance.pose?.id,skillTime:resonance.pose?.t,
      strikes:resonance.action?.marks.map((mark,i)=>({point:mark.toArray(),
        radius:resonance.action.skill.beats[i][1],at:resonance.action.skill.beats[i][0],
        status:resonance.action.intercepted?.[i]?'blocked':i<resonance.action.next?'spent':i===resonance.action.next?'next':'queued'})),
      guarding:resonance.guarding,dome:resonance.dome,guardResult:resonance.feedback,ward:resonance.ward,charge:resonance.held,eye:resonance.eye?.t,hp:hero.hp,
      volley:resonance.eye&&{locked:resonance.eye.locked,clear:resonance.eye.clear,
        result:resonance.eye.outcome,mark:resonance.eye.target.toArray(),cue:resonance.eye.cue},
      flight:hero.flight,altitude:hero.pos.y-world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y),
      energy:hero.energy,shots:run.shots,boom:boom.length,grounded:hero.grounded,
      sight:aimPoint.toArray(),yaw:hero.yaw,state,combo:hero.combo,swing:hero.meleeT,finish:hero.duel?.t??-1,
      kills:run.kills,targets:enemies.filter(e=>!e.dead).map(e=>({
        state:e.state,warning:e.sentinelDuel?.label,move:e.sentinelDuel?.move?.move,
        wave:e.sentinelDuel?.wave,remaining:e.stateT,mark:e.sentinelDuel?.mark.toArray(),
        kind:e.kind,actor:e.model.sentinel??e.role??e.variant??e.kind,hp:e.hp,distance:e.pos.distanceTo(hero.pos),stagger:e.stagger,lift:e.vortexLift||0
      }))
    });
  }
  bindSkills(); bindUI(); bindSettings(); applySettings(); applyPixelRatio(); resize();
  $('loadText').textContent = 'LOADING DISTRICTS…';
  $('loadFill').style.width = '35%';
  templates = {};
  const packStatus = {};
  if (new URLSearchParams(location.search).has('debug')) window.templates = templates; // live registry for playtest probes
  const loadMan = new T.LoadingManager();
  loadMan.onProgress = (u, loaded, total) => {
    const pc = total ? Math.round((loaded / total) * 100) : 0;
    $('loadFill').style.width = `${35 + pc * 0.45}%`;
    $('loadText').textContent = `LOADING DISTRICTS… ${pc}%`;
  };
  const makeLoader = () => { const l = new GLTFLoader(loadMan); l.setMeshoptDecoder(MeshoptDecoder); return l; };
  // Per-pack isolation: one missing/corrupt GLB must never black-screen the
  // game. Every consumer of templates[] already falls back to procedural
  // scenery (world.js / skyway.js cloneSafe / buildFighter), so a failed pack
  // simply leaves its slots empty.
  const loadPack = async (url) => {
    try { const g = await makeLoader().loadAsync(url); packStatus[url] = true; return g; }
    catch (err) { packStatus[url] = false; console.warn(`asset pack unavailable: ${url} (procedural fallback)`, err); return null; }
  };
  const sentinelsReady=loadSentinels(new GLTFLoader());
  const vayanReady=loadVayan(new GLTFLoader());
  let gltf = await loadPack('frontier-opt.glb');
  if (!gltf) gltf = await loadPack('frontier.glb');
  if (gltf) {
    for (const name of ['Finch', 'Meridian', 'Pathfinder', 'Skiff', 'Atlas', 'Patrol', 'Moon', 'Guardian', 'Sunstone', 'Nocturne', 'Lumen']) {
      const o = gltf.scene.getObjectByName(name);
      if (o) templates[name] = o;
    }
  }
  const gltf2 = await loadPack('frontier-v2.glb'); // Blender v2 pack (tools/models_v2.py) — optional
  if (gltf2) {
    for (const name of ['VXShip', 'RiftShip', 'OrbitalGate', 'BlossomTree', 'LanternPylon', 'SkyTower']) {
      const o = gltf2.scene.getObjectByName(name);
      if (o) templates[name] = o;
    }
    if (templates.VXShip || templates.RiftShip) console.log('Blender v2 assets loaded');
  }
  const explorationPack = await loadPack('exploration.glb'); // authored exploration pack — optional, props fall back procedurally
  if (explorationPack) {
    const o = explorationPack.scene.getObjectByName('ArchiveObelisk');
    if (o) templates.ArchiveObelisk = o;
  }
  [sentinelPacks,vayanPack]=await Promise.all([sentinelsReady,vayanReady]);
  // Campaign and QA require the reviewed cast. Standalone Explore can
  // still launch with procedural scenery and the built-in pilot.
  const requireCast=qaMissionSelect||productionCampaignEnabled(previewSearch)||new URLSearchParams(previewSearch).get('shatteredOrbitPreview')==='1';
  const [actors, foundry, pilot] = requireCast
    ? await loadRequiredAssets(() => Promise.all(['wayfinder.glb','foundry.glb','vanguard.glb'].map(url=>makeLoader().loadAsync(url))))
    : await Promise.all(['wayfinder.glb','foundry.glb','vanguard.glb'].map(loadPack));
  if(requireCast)for(const url of ['wayfinder.glb','foundry.glb','vanguard.glb'])packStatus[url]=true;
  // First visible QA geography, each with its own bounded deadline;
  // the combined visual-option budget begins only after these bounded geography loads settle.
  const m03GroundPending=(qaMissionSelect||productionCampaignEnabled(previewSearch))&&chapterWorldReview(previewSearch,2)&&enabledRuntimeFlag('m03GroundOperations',previewSearch)
    ? boundedM03GroundLoad(signal=>loadM03GroundAssets({loader:makeLoader(),signal,fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M03 ground convoy HTTP '+r.status);return r.arrayBuffer();
    }})):Promise.resolve(null);
  const m15CabinPending=qaMissionSelect&&chapterWorldReview(previewSearch,14)&&enabledRuntimeFlag('m15CabinClosure',previewSearch)
    ? boundedM15CabinLoad(signal=>loadM15CabinAssets({loader:makeLoader(),signal,fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M15 cabin HTTP '+r.status);return r.arrayBuffer();
    }})):Promise.resolve(null);
  chapterGeographyPreload=await preloadChapterGeography(previewSearch,{
    14:signal=>loadM15NativeAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M15 native geography HTTP '+r.status);return r.arrayBuffer();}}),
    0:signal=>loadM01ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Nocturne archive HTTP '+r.status);return r.arrayBuffer();
    }}),
    2:signal=>loadM03ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Canyon depot HTTP '+r.status);return r.arrayBuffer();
    }}),
    3:signal=>loadM04ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Prism gate HTTP '+r.status);return r.arrayBuffer();
    }}),
    8:signal=>loadM09NativeAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Lunar crater geography HTTP '+r.status);return r.arrayBuffer();
    }}),
    9:signal=>loadM10ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Meridian evacuation depot HTTP '+r.status);return r.arrayBuffer();
    }}),
    6:signal=>loadM07ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Hollow Gate geography HTTP '+r.status);return r.arrayBuffer();
    }}),
    7:signal=>loadM08ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Nocturne station HTTP '+r.status);return r.arrayBuffer();
    }}),
    4:signal=>loadM05ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Meridian market HTTP '+r.status);return r.arrayBuffer();
    }}),
    5:signal=>loadM06NativeAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Underbelly HTTP '+r.status);return r.arrayBuffer();}}),
    15:signal=>loadM16NativeAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Hollow Rift HTTP '+r.status);return r.arrayBuffer();}}),
    16:signal=>loadM17ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Vale geography HTTP '+r.status);return r.arrayBuffer();}}),
    1:signal=>loadM02NativeAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Sunstone native terrace HTTP '+r.status);return r.arrayBuffer();}}),
    10:signal=>loadM11ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M11 fracture field HTTP '+r.status);return r.arrayBuffer();
    }}),
    12:signal=>loadM13ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M13 survey geography HTTP '+r.status);return r.arrayBuffer();}}),
    11:signal=>loadChapterWorldAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Chapter geometry HTTP '+r.status);return r.arrayBuffer();
    }}),
    13:signal=>loadM14ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Choir vault geography HTTP '+r.status);return r.arrayBuffer();
    }}),
    17:signal=>loadM18ChapterAssets({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{
      const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Wayfinder geography HTTP '+r.status);return r.arrayBuffer();
    }})
  },{earlyCampaign:true});
  chapterWorldAssets=chapterGeographyPreload[11]?.asset??null;
  if(chapterWorldAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M12.rebuiltTerrace')world.dispose();}finally{chapterWorldAssets?.dispose();chapterWorldAssets=null;}});
  m03RoadAssets=chapterGeographyPreload[2]?.asset??null;
  m03GroundAssets=await m03GroundPending;
  if(!m03RoadAssets&&m03GroundAssets){m03GroundAssets.dispose();m03GroundAssets=null;}
  if(m03GroundAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{clearM03GroundOperation();}finally{m03GroundAssets?.dispose();m03GroundAssets=null;}});
  m04GateAssets=chapterGeographyPreload[3]?.asset??null;
  m09CraterAssets=chapterGeographyPreload[8]?.asset??null;
  if(m09CraterAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M09.lunarCrater')world.dispose();}finally{m09CraterAssets?.dispose();m09CraterAssets=null;}});
  if(m04GateAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{clearM04Calibration();if(world?.chapterId==='M04.prismGateCauseway')world.dispose();}finally{m04GateAssets?.dispose();m04GateAssets=null;}});
  m10DepotAssets=chapterGeographyPreload[9]?.asset??null;
  m07ChannelAssets=chapterGeographyPreload[6]?.asset??null;
  m16NativeAssets=chapterGeographyPreload[15]?.asset??null;
  if(m16NativeAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M16.mirrorLabyrinth'||world?.isM16LastGate)world.dispose();}finally{m16NativeAssets?.dispose();m16NativeAssets=null;}});
  m17ValeAssets=chapterGeographyPreload[16]?.asset??null;
  if(m17ValeAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M17.valeEmergencySector')world.dispose();}finally{m17ValeAssets?.dispose();m17ValeAssets=null;}});
  m02NativeAssets=chapterGeographyPreload[1]?.asset??null;
  if(m02NativeAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M02.sunstoneTerraceApproach')world.dispose();}finally{m02NativeAssets?.dispose();m02NativeAssets=null;}});
  m11FractureAssets=chapterGeographyPreload[10]?.asset??null;
  if(m11FractureAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M11.anchoredFractureField')world.dispose();}finally{m11FractureAssets?.dispose();m11FractureAssets=null;}});
  m13SurveyAssets=chapterGeographyPreload[12]?.asset??null;
  if(m13SurveyAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M13.orbitalSurveyStation'||(missionIdx===12&&world?.isM13Chart))world.dispose();}finally{m13SurveyAssets?.dispose();m13SurveyAssets=null;}});
  if(m07ChannelAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M07.copperChannels')world.dispose();}finally{m07ChannelAssets?.dispose();m07ChannelAssets=null;}});
  m08StationAssets=chapterGeographyPreload[7]?.asset??null;
  if(m08StationAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M08.nocturneObservatoryDock'){if(typeof clearM08StationAccess==='function')clearM08StationAccess();world.dispose();}}finally{m08StationAssets?.dispose();m08StationAssets=null;}});
  m14VaultAssets=chapterGeographyPreload[13]?.asset??null;
  if(m14VaultAssets&&workerRequested(previewSearch)){
    m14WorkerAssets=await workerBoundedLoad(signal=>loadWorker({signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('Worker HTTP '+r.status);return r.arrayBuffer();}}));
  }
  if(m14VaultAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M14.choirVaultGallery')world.dispose();}finally{try{m14WorkerAssets?.dispose();}finally{m14WorkerAssets=null;m14VaultAssets?.dispose();m14VaultAssets=null;}}});
  m18ChapterAssets=chapterGeographyPreload[17]?.asset??null;
  if(m18ChapterAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M18.wayfinderTerrace')world.dispose();}finally{m18ChapterAssets?.dispose();m18ChapterAssets=null;}});
  m15NativeAssets=chapterGeographyPreload[14]?.asset??null;
  m15CabinAssets=await m15CabinPending;
  if(!m15NativeAssets&&m15CabinAssets){m15CabinAssets.dispose();m15CabinAssets=null;}
  if(m15CabinAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{clearM15CabinClosure();}finally{m15CabinAssets?.dispose();m15CabinAssets=null;}});

  if(m15NativeAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M15.restoredCommunity')world.dispose();}finally{m15NativeAssets?.dispose();m15NativeAssets=null;}});
  m01DistrictAssets=chapterGeographyPreload[0]?.asset??null;
  if(m01DistrictAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M01.nocturneArchiveEscape')world.dispose();}finally{m01DistrictAssets?.dispose();m01DistrictAssets=null;}});
  m05MarketAssets=chapterGeographyPreload[4]?.asset??null;
  if(m05MarketAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M05.meridianMarket')world.dispose();}finally{m05MarketAssets?.dispose();m05MarketAssets=null;}});
  m06NativeAssets=chapterGeographyPreload[5]?.asset??null;
  if(m06NativeAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.chapterId==='M06.damagedGantry')world.dispose();}finally{m06NativeAssets?.dispose();m06NativeAssets=null;}});
  for(const [id,result] of Object.entries(chapterGeographyPreload))if(chapterWorldReview(previewSearch,+id,true)&&!result.asset)console.warn('Native geography fallback',id,result.reason);
  // Start the two small, pinned M01 files alongside the pilot. Later chapters
  // must not spend the shared optional budget before the first crossing starts.
  const pendingDock=enabledRuntimeFlag('m01Dock',previewSearch)?boundedOptionalLoad(signal=>loadDockingAssets({
    loader:makeLoader(),fetchAsset:async name=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Dock HTTP '+r.status);return r.arrayBuffer();}
  }),{onFailure:err=>console.warn('Optional Dock Three asset fallback',err)}):null;
  let selectedPilot=pilot;
  if(enabledRuntimeFlag('verrinHuman',previewSearch)){const selection=await boundedOptionalLoad(signal=>selectHumanFamily({search:previewSearch,stock:pilot,loader:makeLoader(),signal,fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner??signal});if(!r.ok)throw Error('Human family HTTP '+r.status);return r.arrayBuffer();}}));if(selection){selectedPilot=selection.gltf;humanVisualFamily=true;}}
  if(!humanVisualFamily&&enabledRuntimeFlag('verrinV002',previewSearch)){
    const selection=await boundedOptionalLoad(outer=>selectVerrinVisual({search:previewSearch,stock:pilot,loader:makeLoader(),signal:outer,timeoutMs:6500,
      fetchAsset:async(name,inner)=>{const signal=typeof AbortSignal.any==='function'?AbortSignal.any([outer,inner]):outer;const r=await fetch(name,{signal});if(!r.ok)throw Error('Verrin HTTP '+r.status);return r.arrayBuffer();}
    }),{onFailure:err=>console.warn('Optional Verrin visual fallback',err)});
    selectedPilot=selection?.gltf??pilot;
  }
  // One-time equip only. Existing stock procedural animation, bindings and user avatar option stay intact.
  if (selectedPilot) {
    try {
      equipPilot(heroModel,selectedPilot.scene);heroModel.helmet=save.settings.helmet;
      heroModel.pilotMode=selectedPilot===pilot?'vanguard':'verrin';
    } catch(err) {
      if(requireCast)throw err;
      console.warn('Pilot rig unavailable',err);
      equipFallbackPilot(heroModel);
    }
  } else equipFallbackPilot(heroModel);
  await bindAvatar(heroModel);
  if(verrinRecoilEnabled)try{visualRecoilPose=createRecoilRenderPose({root:selectedPilot.scene,THREE:T});}catch(err){console.warn('Optional Verrin visual recoil unavailable',err);}
  if(actors)for(const name of ['Jora','Cael','Lira','Astronomer','Taro'])cast[name.toUpperCase()]=actors.scene.getObjectByName(name);
  if(actors)styleCast(cast);
  if(enabledRuntimeFlag('joraVisualLab',previewSearch)){
    const jora=await boundedOptionalLoad(async signal=>{
      const r=await fetch('wayfinder.glb',{signal});if(!r.ok||!globalThis.crypto?.subtle)throw Error('Jora source asset unavailable');
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==JORA_ASSET.sourceStockSha)throw Error('Jora stock asset SHA mismatch');
      const bundle=await selectJoraVisual({preferV004:enabledRuntimeFlag('joraHumanV004',previewSearch),preferExpression:enabledRuntimeFlag('joraQuietExpression',previewSearch),loader:makeLoader(),signal,timeoutMs:6500,revisionTimeoutMs:2500,fetchAsset:async(name,inner)=>{
        if(name!==JORA_ASSET.file&&name!==JORA_V004.file&&name!==JORA_EXPRESSION.file)throw Error('Unexpected Jora asset');
        const combined=typeof AbortSignal.any==='function'?AbortSignal.any([signal,inner]):signal;
        const response=await fetch(name===JORA_EXPRESSION.file?JORA_EXPRESSION.file:name===JORA_V004.file?JORA_V004.file:'Jora_v002_Base.glb',{signal:combined});if(!response.ok)throw Error('Jora visual HTTP '+response.status);return response.arrayBuffer();
      }});
      if(signal.aborted){bundle.dispose();throw Error('Jora optional preload cancelled');}return {bundle,hash};
    },{onFailure:err=>console.warn('Optional Jora visual preload fallback',err)});
    joraBundle=jora?.bundle??null;joraStockHash=jora?.hash??null;
  }
  if(actors)templates.Citadel = actors.scene.getObjectByName('Citadel');
  if(actors)for(const name of ['Thorn','Lockbox'])templates[name]=actors.scene.getObjectByName(name);
  if(foundry)for(const obj of foundry.scene.children) templates[obj.name]=obj;
  // Optional assets are fetched only when testing the prototype explicitly. Any failure keeps the
  // original M02 and all other missions exactly as before.
  if(enabledRuntimeFlag('m02Canyon',previewSearch)) {
    const warning=err=>console.warn('M02 optional preload failed; stock fallback remains active',err);
    // Start both optional loads concurrently; a hung network/decode cannot hold the title screen.
    const base=boundedOptionalLoad(async signal=>{
      const [visual,collision,response]=await Promise.all([
        makeLoader().loadAsync('m02_sunstone_scene.glb'),
        makeLoader().loadAsync('m02_sunstone_collisions.glb'),
        fetch('m02_asset_manifest.json',{signal})]);
      if(!response.ok)throw Error('M02 manifest HTTP '+response.status);
      return prepareM02Canyon(await response.json(),visual.scene,collision.scene);
    },{onFailure:warning});
    const extension=enabledRuntimeFlag('m02Glider',previewSearch)?boundedOptionalLoad(signal=>loadM02GliderBundle({
      search:previewSearch,signal,loader:makeLoader(),fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner??signal});if(!r.ok)throw Error('M02 glider HTTP '+r.status);return r.arrayBuffer();}
    }),{onFailure:warning}):Promise.resolve(null);
    [m02CanyonAssets,m02GliderAssets]=await Promise.all([base,extension]);
  }
  dockAssets=await pendingDock;
  if(enabledRuntimeFlag('m05Anomaly',previewSearch))anomalyAssets=await boundedOptionalLoad(signal=>loadAnomalyAssets({
    loader:makeLoader(),fetchAsset:async name=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('M05 HTTP '+r.status);return r.arrayBuffer();}
  }),{onFailure:err=>console.warn('Optional M05 passage asset fallback',err)});
  if(enabledRuntimeFlag('m09Observatory',previewSearch))m09ObservatoryAssets=await boundedOptionalLoad(outer=>loadM09ObservatoryBundle({
    loader:makeLoader(),fetchAsset:async(name,inner)=>{const signal=typeof AbortSignal.any==='function'?AbortSignal.any([outer,inner]):outer;const r=await fetch(name,{signal});if(!r.ok)throw Error('M09 HTTP '+r.status);return r.arrayBuffer();},timeoutMs:6500
  }),{onFailure:err=>console.warn('Optional M09 asset fallback',err)});
  await Promise.all([['M07','m07Resonance'],['M17','m17Incursion']].filter(([,flag])=>enabledRuntimeFlag(flag,previewSearch)).map(async([mission])=>{
    finalEncounterAssets[mission]=await boundedOptionalLoad(signal=>loadFinalEncounterAssets(mission,{loader:makeLoader(),fetchAsset:async name=>{const r=await fetch(name,{signal});if(!r.ok)throw Error('Encounter HTTP '+r.status);return r.arrayBuffer();}}),{onFailure:err=>console.warn('Optional final encounter asset fallback',err)});
  }));
  if(enabledRuntimeFlag('m17Escape',previewSearch)&&!(heroModel.skinUpdate||heroModel.removeSkin)){
    let candidate=null;
    finalEncounterAssets.M17Escape=await boundedOptionalLoad(async signal=>{candidate=await loadM17EscapeAssets({loader:makeLoader(),signal,human:humanVisualFamily,fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner??signal});if(!r.ok)throw Error('M17 escape HTTP '+r.status);return r.arrayBuffer();}});return candidate;},{onFailure:err=>console.warn('Optional M17 escape asset fallback',err)});
    // Shared review budget may discard an otherwise completed value: retire that owner too.
    if(!finalEncounterAssets.M17Escape)candidate?.dispose();
  }
  if(enabledRuntimeFlag('m13Chart',previewSearch))m13ChartAssets=await boundedOptionalLoad(signal=>loadM13ChartBundle({signal,loader:makeLoader(),timeoutMs:6500,fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner});if(!r.ok)throw Error('M13 chart HTTP '+r.status);return r.arrayBuffer();}}),{onFailure:err=>console.warn('Optional M13 chart asset fallback',err)});
  if(enabledRuntimeFlag('m16LastGate',previewSearch)){
    let candidate=null;
    m16LastGateAssets=await boundedOptionalLoad(async outer=>{candidate=await loadM16LastGateBundle({signal:outer,loader:makeLoader(),timeoutMs:6500,fetchAsset:async(name,inner)=>{const r=await fetch(name,{signal:inner??outer});if(!r.ok)throw Error('M16 Last Gate HTTP '+r.status);return r.arrayBuffer();},onOptionalWarn:err=>console.warn('Optional M16 framing asset fallback',err)});return candidate;},{onFailure:err=>console.warn('Optional M16 Last Gate asset fallback',err)});
    if(!m16LastGateAssets)candidate?.dispose();
  }
  if(enabledRuntimeFlag('caelVisualLab',previewSearch)){
    const selected=await boundedOptionalLoad(async signal=>{
      let hash=joraStockHash; // reuse independently verified stock bytes if Jora already available
      if(!hash){const r=await fetch('wayfinder.glb',{signal});if(!r.ok||!globalThis.crypto?.subtle)throw Error('Cael stock unavailable');hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
      if(hash!==CAEL_ASSET.sourceStockSha||signal.aborted)throw Error('Cael stock SHA mismatch/cancelled');
      const bundle=await loadCaelVisual({loader:makeLoader(),signal,timeoutMs:6500,fetchAsset:async(name,inner)=>{
        if(name!==CAEL_ASSET.file)throw Error('Unexpected Cael asset');const combined=typeof AbortSignal.any==='function'?AbortSignal.any([signal,inner]):signal;
        const r=await fetch('Cael_base_v001.glb',{signal:combined});if(!r.ok)throw Error('Cael visual HTTP '+r.status);return r.arrayBuffer();}});
      if(signal.aborted){bundle.dispose();throw Error('Cael optional preload cancelled');}return {bundle,hash};
    },{onFailure:err=>console.warn('Optional Cael visual preload fallback',err)});
    caelBundle=selected?.bundle??null;caelStockHash=selected?.hash??null;
  }
  if(enabledRuntimeFlag('liraVisualLab',previewSearch)){
    const selected=await boundedOptionalLoad(async signal=>{
      const r=await fetch('wayfinder.glb',{signal});if(!r.ok||!globalThis.crypto?.subtle)throw Error('Lira stock unavailable');
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==LIRA_ASSET.sourceStockSha||signal.aborted)throw Error('Lira stock SHA mismatch/cancelled');
      const bundle=await loadLiraVisual({loader:makeLoader(),signal,timeoutMs:6500,fetchAsset:async(name,inner)=>{if(name!==LIRA_ASSET.file)throw Error('Unexpected Lira asset');const combined=typeof AbortSignal.any==='function'?AbortSignal.any([signal,inner]):signal;const b=await fetch(name,{signal:combined});if(!b.ok)throw Error('Lira visual HTTP '+b.status);return b.arrayBuffer();}});
      if(signal.aborted){bundle.dispose();throw Error('Lira optional preload cancelled');}return {bundle,hash};
    },{onFailure:err=>console.warn('Optional Lira visual preload fallback',err)});
    liraBundle=selected?.bundle??null;liraStockHash=selected?.hash??null;
  }
  if(enabledRuntimeFlag('taroVisualLab',previewSearch)){
    const selected=await boundedOptionalLoad(async signal=>{
      let hash=liraStockHash||caelStockHash||joraStockHash;
      if(!hash){const r=await fetch('wayfinder.glb',{signal});if(!r.ok||!globalThis.crypto?.subtle)throw Error('Taro stock unavailable');hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
      if(hash!==TARO_ASSET.sourceStockSha||signal.aborted)throw Error('Taro stock SHA mismatch/cancelled');
      const bundle=await loadTaroVisual({loader:makeLoader(),signal,timeoutMs:6500,fetchAsset:async(name,inner)=>{if(name!==TARO_ASSET.file)throw Error('Unexpected Taro asset');const combined=typeof AbortSignal.any==='function'?AbortSignal.any([signal,inner]):signal;const b=await fetch(name,{signal:combined});if(!b.ok)throw Error('Taro visual HTTP '+b.status);return b.arrayBuffer();}});
      if(signal.aborted){bundle.dispose();throw Error('Taro optional preload cancelled');}return {bundle,hash};
    },{onFailure:err=>console.warn('Optional adult Taro visual preload fallback',err)});
    taroBundle=selected?.bundle??null;taroStockHash=selected?.hash??null;
  }
  if(enabledRuntimeFlag('kestrelVisual',previewSearch)){
    const selected=await boundedOptionalLoad(async signal=>{
      const r=await fetch('foundry.glb',{signal});if(!r.ok||!globalThis.crypto?.subtle)throw Error('Kestrel stock unavailable');
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==KESTREL_VISUAL.foundrySha||signal.aborted)throw Error('Kestrel stock SHA mismatch/cancelled');
      const selection=await selectKestrelVisual({THREE:T,stock:templates,search:previewSearch,scope:'source-flight',signal,timeoutMs:5000,
        readAsset:async(name,inner)=>{const a=await fetch(name,{signal:inner});if(!a.ok)throw Error('Kestrel visual HTTP '+a.status);return a.arrayBuffer();},parseGLB:bytes=>makeLoader().parseAsync(bytes,'')});
      if(signal.aborted){selection.close();throw Error('Kestrel preload cancelled');}return selection;
    },{onFailure:err=>console.warn('Optional Kestrel visual preload fallback',err)});
    kestrelSelection=selected?.selected?selected:null;
  }
  // Only release session-owned templates when the actual document retires; stock
  // course disposal never disposes borrowed template resources, and bfcache may resume.
  if(enabledRuntimeFlag('m13BinarySurvey',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&course?.sim?.mode==='binarySurvey')exitCourse();});
  if(m16LastGateAssets)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(world?.isM16LastGate)world.dispose();}finally{m16LastGateAssets?.dispose();m16LastGateAssets=null;}});
  if(enabledRuntimeFlag('m17CoreStabilization',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted)clearM17CoreTrial();});
  if(enabledRuntimeFlag('m09QuietDiscovery',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted)clearM09QuietTrial();});
  if(enabledRuntimeFlag('m05Pursuit',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&onfootTrial?.pursuit)clearOnfootTrial();});
  if(enabledRuntimeFlag('m18Nonlethal',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&finalEncounter?.nonlethal)closeFinalEncounter();});
  if(m07DistributionEnabled(previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted)clearM07DistributionTrial();});
  if(enabledRuntimeFlag('m11MasswrightResolve',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&masswrightTrial?.resolution)clearMasswrightTrial();});
  if(enabledRuntimeFlag('m02Terrace',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted)clearM02TerraceTrial();});
  if(enabledRuntimeFlag('m10RoverDrive',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&(workshopTrial?.roverPhysical||workshopTrial?.roverFlight))clearWorkshopTrial();});
  if(m08HoverbikeEnabled(previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&bikeTrial?.hoverbike)clearBikeTrial();});
  if(enabledRuntimeFlag('m12PeacefulFarewell',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted&&shelterTrial?.peaceful)clearShelterTrial();});
  if(moonEnabled(previewSearch)||enabledRuntimeFlag('m11PrismRelay',previewSearch)||enabledRuntimeFlag('m16MirrorPursuit',previewSearch))window.addEventListener('pagehide',event=>{if(!event.persisted)clearMoonTrial();});
  if(finalEncounterAssets.M17Escape)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{if(finalEncounter?.escapeMode)closeFinalEncounter();}finally{finalEncounterAssets.M17Escape?.dispose();finalEncounterAssets.M17Escape=null;}});
  if(taroBundle)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{taroOverlay?.close();}catch{}try{taroBundle?.dispose();}catch{}taroOverlay=taroBundle=null;});
  if(liraBundle)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{liraOverlay?.close();}catch{}try{liraBundle?.dispose();}catch{}liraOverlay=liraBundle=null;});
  if(caelBundle||kestrelSelection)window.addEventListener('pagehide',event=>{if(event.persisted)return;try{caelOverlay?.close();}catch{}try{caelBundle?.dispose();}catch{}try{kestrelSelection?.close();}catch{}caelOverlay=caelBundle=kestrelSelection=null;});
  initFlybys();
  if (new URLSearchParams(location.search).has('debug')) {
    window.renderProbe=()=>({
      state,missionIdx,perfScale,bloomOn,
      activeTrial:finalEncounter?(finalEncounter.escapeMode?'m17Escape':finalEncounter.mission):shelterTrial?(shelterTrial.physicalM06?'m06ShelterWalk':shelterTrial.physicalM12?'m12Physical':shelterTrial.mission):null,
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      shadowSize:sun.shadow.mapSize.x,pixelRatio:renderer.getPixelRatio(),
      afterimageEnabled:afterimagePass.enabled,
    });
    window.assetStatus = () => ({
      packs: { ...packStatus },
      pilot: heroModel.pilotMode || 'unknown',
      templates: Object.keys(templates).filter((k) => templates[k]).sort(),
      drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    });
  }
  $('loadFill').style.width = '80%';
  $('loadText').textContent = 'ARMING BLASTER…';
  loadMenuScene();
  refreshTitle();
  state = 'title';
  showScreen($('titleScreen'));
  show($('loading'), false);
  // runtime opt-in: the query flag boots straight into the Grid Overdrive district
  if(gridOverdriveEnabled)enterGridTrial();
  // start renders behind menus
  timer.reset();
  requestAnimationFrame(frame);
  // music after first interaction (autoplay policy handled in pointerdown init)
  const kickMusic = () => { audio.init(); if (!audio.playing) audio.startMusic(MISSIONS[missionIdx].district); window.removeEventListener('pointerdown', kickMusic); };
  window.addEventListener('pointerdown', kickMusic);
  setTimeout(() => { $('loadFill').style.width = '100%'; }, 150);
}
boot().catch(e => { showStartupFailure(e); });
