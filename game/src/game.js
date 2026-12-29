// Orbital Frontier 3D — Shattered Orbit: PS2-style third-person action game.
// Boot, renderer, camera, combat, enemies, missions, UI. See README.
import * as T from 'three';
import {toggleJet,jetStep,WINDUP} from './hover.js';
import {Shoulder,bend,findAssist,sightPoint} from './shoulder.js';
import {acquire,cover,cylinder,lead,prime,Recoil,sphere,vent} from './combat.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildWorld, buildFighter, ARENA_R, PALETTES, makeBlobShadow } from './world.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { skyway } from './skyway.js';
import {bindAvatar} from './avatar.js';
import { equipPilot, styleCast } from './wayfinder.js';
import { buildHero } from './hero.js'; // procedural fallback pilot when vanguard.glb is unavailable

import { buildDrone, buildWalker, buildTurret, buildBrute } from './enemies.js';
import {dressEnemy,react} from './sentinels.js';
import { Effects } from './effects.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';
import { MISSIONS, DISTRICTS } from './story.js';
import { randRange, clamp, lerp, damp, angleLerp, angleDelta, TAU, finite, playerStats, UPGRADES, upgradeCost, missionRank, RANK_BONUS, ENEMIES, enemyHp, threatForMission, variantFor, sanitizeSaveData, falloff, formatTime, speedBlurDamp, hostilesLabel, formatRankBonus, SHARD_TIERS } from './tuning.js';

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
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = sanitizeSaveData(JSON.parse(raw), defaultSave(), MISSIONS.length); } catch (_) { /* fresh/corrupt save: defaults */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* private mode */ } }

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

// ---------------- audio / input (created after DOM) ----------------
const audio = new GameAudio();
const canvas = $('world');
const input = new Input(canvas);
input.sensitivity = save.settings.sens; input.invertY = save.settings.invert;
window.addEventListener('pointerdown', () => { audio.init(); }, { once: false });

// ---------------- three setup ----------------
const renderer = new T.WebGLRenderer({ canvas, antialias: !matchMedia("(pointer: coarse)").matches, powerPreference: 'high-performance' });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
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
const sun = new T.DirectionalLight(0xffd9a0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -44; sun.shadow.camera.right = 44; sun.shadow.camera.top = 44; sun.shadow.camera.bottom = -44;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 240; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const sunDirV = new T.Vector3(-0.5, 0.75, 0.35).normalize(); // follows the player (threejs-materials-lighting)
const rim = new T.DirectionalLight(0x7fd8ff, 0.9); rim.position.set(-40, 30, -50); scene.add(rim);
const effects = new Effects(scene);
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { renderer, scene, camera }); // playtest probe

// HDR post stack: bloom for emissives/lanterns + afterimage speed-blur on boosts.
const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(window.innerWidth, window.innerHeight, { samples: 4, type: T.HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new T.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
  0.38, 0.48, 1.14
);
composer.addPass(bloomPass);
bloomPass.setSize(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2)));
// Filmic color grade: split-tone (per-district), contrast, lifted blacks,
// vignette, animated grain, and speed-scaled chromatic aberration.
const gradePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uCA: { value: 0 },
    uShadowTint: { value: new T.Vector3(0.9, 1.04, 1.15) },
    uHiTint: { value: new T.Vector3(1.1, 1.0, 0.88) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uCA; uniform vec3 uShadowTint, uHiTint; varying vec2 vUv;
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
      c = mix(vec3(lum), c, 1.035);
      c = clamp((c - 0.18) * 1.035 + 0.18, 0.0, 4.0);
      c += vec3(0.006, 0.008, 0.012) * (1.0 - clamp(lum, 0.0, 1.0));
      float vig = 1.0 - smoothstep(0.38, 0.92, length(d) * 1.42);
      c *= mix(0.82, 1.0, vig);
      c += (hashg(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 7.13) - 0.5) * 0.003;
      gl_FragColor = vec4(c, 1.0);
    }`,
});
composer.addPass(gradePass);
const afterimagePass = new AfterimagePass(0);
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
  const rt = pmrem.fromScene(envScene, 0.04);
  // Free the probe scene's GPU buffers — it is rebuilt on every district load.
  envScene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
  if (_envRT) _envRT.dispose();
  _envRT = rt;
  scene.environment = rt.texture;
  rim.color.setHex(pal.fog===0x14182e?0xffb06a:pal.horizon);
  rim.intensity = 0.55 + pal.sunI * 0.22;
  gradePass.uniforms.uShadowTint.value.set(pal.gradeSh[0], pal.gradeSh[1], pal.gradeSh[2]);
  gradePass.uniforms.uHiTint.value.set(pal.gradeHi[0], pal.gradeHi[1], pal.gradeHi[2]);
  rim.position.set(-pal.sunDir[0] * 1.6, pal.sunDir[1] * 0.9 + 18, -pal.sunDir[2] * 1.6);
  scene.environmentIntensity = 0.42;
}

let perfScale = 1, perfAccT = 0, perfAccN = 0, perfWarmT = 0, perfEvalT = 3;
function currentPixelRatio() {
  return save.settings.ps2 ? 0.55 : Math.min(window.devicePixelRatio || 1, 1.5) * perfScale;
}
function applyPixelRatio() {
  const ps2 = save.settings.ps2;
  const pr = currentPixelRatio();
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  sun.shadow.mapSize.set(ps2 ? 512 : 1024, ps2 ? 512 : 1024);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  resize();
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (!(w > 0) || !(h > 0)) return; // mobile chrome can report 0x0 mid-rotate
  const pr = currentPixelRatio();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer._pixelRatio = pr;
  composer.setSize(w, h);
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
const heroBlob = makeBlobShadow(2.7, 0.55);
const footprints=[makeBlobShadow(.64,.55),makeBlobShadow(.64,.55)];
scene.add(heroBlob,...footprints);
function contactShadows(){
  { // contact blob shadow tracks the ground under the hero
    const bgy = world.groundHeight(hero.pos.x, hero.pos.z, hero.pos.y);
    const hover = Math.max(0, hero.pos.y - bgy);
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
let course = null;
let training = false;
let courseOpts = {};
function exitCourse(){
  course?.dispose();
  course=null;
  document.body.classList.remove('inFlight');
  document.querySelector('.tbtn.heavy span').textContent='PULSE';
  if(hero.weapon!==undefined)updateWeapon();
  show($('routeHUD'),false);
  const fl = $('flightLocks'); if (fl) fl.innerHTML = '';
  audio.setEngine({level:0});
}
function launchCourse(free, opts = {}){
  exitCourse();
  training=free;
  courseOpts = opts;
  document.querySelectorAll('.tbtn.fire span').forEach(el=>el.textContent='FIRE');
  document.querySelectorAll('.tbtn.heavy span').forEach(el=>el.textContent='MSL');
  const route = free ? (opts.route ?? 0) : missionIdx;
  course=skyway(templates,scene.environment,route,opts);
  const sim = course.sim;
  $('routeBadge').textContent = (sim.label || sim.mode.toUpperCase()) + ' · ' + course.biome.name;
  audio.setMood(4);
  state='playing';
  document.body.classList.add('inFlight');
  showScreen(null);
  show($('routeHUD'));
  show($('hud'));
  show($('routePlace'), sim.mode === 'race');
  show($('routeEscortWrap'), sim.mode === 'escort');
  updateTouchVisibility();
  input.requestLock();
  banner(sim.label || sim.mode.toUpperCase(),
    sim.mode === 'race' ? 'SLINGSHOT MOONS · PLACE TOP 2!' :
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
      const fireMissile = input.heavyHeld || input.padHeavy || input.pressed.has('lock') || input.aimHeld;
      sim.advance(dt,input.moveX,input.moveY,input.firing,input.pressed.has('dash'),fireMissile);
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
  if (sim.mode === 'race') {
    $('routePlace').innerHTML = sim.place + _ord(sim.place) + '<span>/' + sim.totalRacers + '</span>';
    $('routeCount').textContent = Math.round(sim.speed) + ' M/S   ·   ' + progress + '%   ·   RINGS ' + sim.captured;
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   MSL ' + mslReady + (sim.slingshotChain > 0 ? '   /   SLING ×' + sim.slingshotChain : '');
  } else if (sim.mode === 'dogfight') {
    $('routeCount').textContent = 'KILLS ' + sim.kills + ' / ' + sim.targetKills + '   ·   ' + progress + '%';
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   MSL ' + mslReady + '   /   LOCKS ' + sim.lockedTargets.length;
  } else if (sim.mode === 'escort') {
    $('routeCount').textContent = 'ESCORT ' + progress + '%   ·   KILLS ' + sim.kills;
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   RINGS ' + sim.captured + '   /   MSL ' + mslReady;
    $('routeEscortFill').style.width = clamp((sim.escortHp / sim.escortMaxHp) * 100, 0, 100) + '%';
  } else {
    $('routeMeter').textContent = 'HULL ' + sim.hull + '   /   BOOST ' + Math.floor(sim.cells) + '   /   KILLS ' + sim.kills + '   /   MSL ' + mslReady;
    $('routeCount').textContent = 'KESTREL   /   ' + sim.captured + ' OF 3 RINGS';
  }
  show($('routeSling'), sim.slingshotTimer > 0);
  if (sim.slingshotTimer > 0) $('routeSling').textContent = '⚡ GRAVITY SLINGSHOT ×' + sim.slingshotChain + '  +' + Math.round(sim.slingshotSpeed) + ' M/S';
  $('routeGuide').textContent = next ? Math.round(next.s - sim.s) + ' M  ' + (Math.abs(next.x - sim.x) > 4 ? (next.x > sim.x ? '▶' : '◀') : '') + (Math.abs(next.y - sim.y) > 3 ? (next.y > sim.y ? '▲' : '▼') : '') + (next.kind === 'boost' ? '  BOOST' : next.kind === 'finish' ? '  FINISH' : '') : 'FINAL APPROACH';
  $('routeHUD').style.boxShadow = sim.hurt > 0.2 ? 'inset 0 0 55px #ff3030' : sim.slingshotTimer > 0 ? 'inset 0 0 42px rgba(98,255,224,0.38)' : 'none';
  shakeMag = Math.max(0, shakeMag - frameRealDt * 2.2);
  course.draw(renderer, camera.aspect, save.settings.shake ? shakeMag : 0);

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
      const p = declutter(lk.sx, lk.sy);
      const cls = 'fLock' + (lk.primary ? ' primary' : '') + (lk.kind === 'rival' ? ' rival' : lk.kind === 'mine' ? ' mine' : '');
      html += '<div class="' + cls + '" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) + 'px"><span>' + lk.label + '</span><em>' + lk.dist + 'm</em></div>';
    }
    if (gate && gate.dist < 160) {
      const gp = declutter(gate.sx, gate.sy);
      const gcls = 'fGateMark' + (gate.kind === 'boost' ? ' boost' : gate.kind === 'finish' ? ' finish' : '');
      html += '<div class="' + gcls + '" style="left:' + gp.x.toFixed(1) + 'px;top:' + gp.y.toFixed(1) + 'px"></div>';
    }
    fl.innerHTML = html;
  }

  if(sim.done){
    const wasTraining=training;
    const prevOpts = courseOpts;
    exitCourse();
    if(!sim.won){
      audio.sfx('defeat');
      launchCourse(wasTraining, prevOpts);
      const retryMsg = sim.mode === 'race' ? 'RETRY · PLACE TOP 2 OR HIT 5 RINGS' :
        sim.mode === 'dogfight' ? 'RETRY · DESTROY ' + sim.targetKills + ' RAIDERS' :
        sim.mode === 'escort' ? 'RETRY · PROTECT THE CONVOY' : 'RETRY · CROSS THREE RINGS AND SURVIVE';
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
// Hit-stop (game-feel): one owner; deadline only extends, slowest scale wins,
// decay/restore run on real time so overlapping hits never re-speed the game.
function triggerHitStop(dur, slow = 0.08) {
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
function spawnEnemy(kind, x, z) {
  const statKind = kind === 'hunter' ? 'drone' : kind === 'siege' ? 'walker' : kind; // variants reuse rigs/brains, override stats
  let model;
  if (statKind === 'drone') model = buildDrone();
  else if (statKind === 'walker') model = buildWalker();
  else if (statKind === 'turret') model = buildTurret();
  else model = buildBrute(statKind === 'boss');
  dressEnemy(model,kind);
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
    kind: statKind, variant: kind !== statKind ? kind : null, model, mats: [], pos: V(x, gy, z), vel: V(), yaw: 0,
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
  scene.remove(e.model.group); disposeModel(e.model.group);
  if (e.blob) { scene.remove(e.blob); e.blob.material.dispose(); }
  const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  if (lockedTarget === e) lockedTarget = null;
  if (run.bossRef === e) { /* keep ref for phase logic */ }
}
function enemyCorePos(e, out) {
  if (e.model.parts.core) e.model.parts.core.getWorldPosition(out); else out.set(e.pos.x, e.pos.y + e.centerY, e.pos.z);
  return out;
}
function enemyCenter(e, out) { return out.set(e.pos.x, e.pos.y + e.centerY, e.pos.z); }

function damageEnemy(e, dmg, hitPos, dir, opts = {}) {
  if (e.dead || state !== 'playing') return;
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
  if (e.kind === 'boss') { banner('WARDEN DESTROYED', crit ? 'Core breach — textbook shot.' : '', 2400); }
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
            float depth=max(0.,vFogDepth-37.)*fogDensity;
            float haze=1.-exp(-depth*depth*exp(-.031*max(0.,altitude)));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
          #endif`);
      };
      mat.needsUpdate = true;
    }
  });
}
function loadMissionWorld(idx) {
  exploring = false; clearNpcs(); show($('shardText'), false);
  for (const e of [...enemies]) removeEnemy(e);
  enemies = []; clearPickups(); effects.clearBolts(); effects.clearTrail(); pendingBooms = [];
  lockedTarget = null; run.bossRef = null;
  if (world) world.dispose();
  marker.visible=false;
  const mission = MISSIONS[idx];
  const mood = idx % 3; // per-mission light/weather variant: low sun / noon / high sun
  const sunLift = [0.72, 1.0, 1.35][mood], fogMul = [1.18, 1.0, 0.84][mood];
  world = buildWorld(scene, mission.district, templates, idx + 1, { mobile:input.isTouch, incursion: !!mission.incursion, sunLift, gravPads: mission.gravPads || [], gateProgress: save.unlocked });
  world.setGravPads?.(mission.gravPads || []);
  threatNow = threatForMission(idx);
  world.setReflections(!save.settings.ps2);
  const pal = PALETTES[mission.district % 3];
  scene.fog = new T.FogExp2(pal.fog, pal.fogDensity * fogMul); // atmospheric scattering: exponential haze
  if (mission.incursion) { scene.fog.color.setHex(0x2e6a8a); scene.fog.density = pal.fogDensity * fogMul * 1.55; } // Vale Prime storm haze
  applyHeightHaze();
  scene.background = new T.Color(pal.skyMid);
  sun.color.setHex(pal.sun); sun.intensity = pal.sunI;
  sun.position.set(pal.sunDir[0] * 2, pal.sunDir[1] * sunLift * 2, pal.sunDir[2] * 2);
  sunDirV.set(pal.sunDir[0], pal.sunDir[1] * sunLift, pal.sunDir[2]).normalize();
  sun.target.position.set(0, 0, 0);
  hemi.color.setHex(pal.hemiSky); hemi.groundColor.setHex(pal.hemiGnd); hemi.intensity = pal.hemiI;
  applyEnvironment(pal);
}
function resetHero(pos) {
  resetCombat();
  hero.pos.copy(pos); hero.vel.set(0, 0, 0);
  hero.stats = playerStats(save);
  hero.hp = hero.stats.maxHp; hero.energy = hero.stats.maxEnergy;
  hero.heat = 0; hero.overheated = false; hero.charges = hero.stats.dashCharges; hero.chargeT = 0;
  hero.deadT = -1; hero.dashT = 0; hero.iframesT = 0; hero.hurtT = 0; hero.meleeT = -1; hero.charge = 0;
  hero.yaw = Math.PI; hero.grounded = true; hero.jetT = 0; hero.flight = false; hero.chain = 0; hero.combo = 0;
  camYaw = Math.PI; camPitch = -0.06; boom.reset();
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
function currentObjectivePos() {
  if (exploring) { // guidance arrow tracks the nearest uncollected lore shard
    let best = null, bd = Infinity;
    for (const p of pickups) {
      if (p.kind !== 'shard') continue;
      const d = (p.pos.x - hero.pos.x) ** 2 + (p.pos.z - hero.pos.z) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best ? _v1.set(best.pos.x, 0, best.pos.z) : null;
  }
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  if (!ph) return null;
  if (ph.type === 'reach') return _v1.set(ph.pos[0], 0, ph.pos[1]);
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
  if (!run.choice || run.choice.resolved) return;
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
  audio.sfx('gate');
  effects.starburst(V(hero.pos.x, hero.pos.y + 1.2, hero.pos.z), 1.6, isA ? 0x34d399 : 0xffb13c);
  toast((timedOut ? 'AUTO-BRANCH: ' : 'CHOICE: ') + title.toUpperCase() + ' (+◈' + reward + ')', 2200, 3);
  radio('LIRA / RADIO', bark, 3.2, { priority: 3 });
}
function spawnGroup(groupIdx) {
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  const groups = ph.groups || [];
  if (groupIdx >= groups.length) return;
  run.spawnGraceT = 2.0;
  const [kind, count] = groups[groupIdx];
  const relayAvoid = ph.type === 'defend' && world.relay ? [[world.relay.x, world.relay.z]] : [];
  const pts=groupIdx===0&&ph.openingGuard?[ph.openingGuard]:world.spawnPoints(count, kind === 'turret' ? 16 : 18, 46, [...relayAvoid, [hero.pos.x, hero.pos.z]]);
  pts.forEach(([x, z], i) => {
    const e = spawnEnemy(variantFor(m.district, kind, Math.random()), x, z);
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
function startPhase(idx) {
  run.phaseIdx = idx; run.groupIdx = 0; run.rescueIdx = 0; run.surgeFired = false;
  run.spawnGraceT = 2.0;
  run.phaseStartPos.copy(hero.pos);
  run.lastFewCount = 0;
  const m = MISSIONS[missionIdx];
  const ph = m.phases[idx];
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
  if (m.choice && m.choice.phaseIdx === idx) {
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
    launchCourse(false, { mode: ph.mode || 'transit', biome: ph.biome ?? m.biome ?? m.district, label: ph.label });
  } else if (ph.type === 'wave') {
    audio.setMood(m.district);
    run.groups = ph.groups; spawnGroup(0);
    setObjective('INTERCEPT', ph.text, enemiesLeftText());
  } else if (ph.type === 'reach') {
    audio.setMood(m.district);
    marker.position.set(ph.pos[0], world.groundHeight(ph.pos[0], ph.pos[1]) + 2.4, ph.pos[1]);
    marker.visible = true;
    setObjective('OBJECTIVE — ' + ph.marker.toUpperCase(), ph.text, 'Follow the gold marker');
  } else if (ph.type === 'defend') {
    audio.setMood(m.district);
    const spots = [[0, -14], [20, -6], [-20, 10], [8, 20]];
    const s = spots[(missionIdx + idx) % spots.length];
    world.createRelay(s[0], s[1], ph.targetName);
    run.relayMax = ph.hp; run.relayHp = ph.hp;
    marker.position.set(s[0], world.groundHeight(s[0], s[1]) + 6, s[1]); marker.visible = true;
    setObjective('DEFEND — ' + ph.targetName.toUpperCase(), ph.text, 'Destroy attackers · protect the relay core');
    $('targetName').textContent = ph.targetName.toUpperCase();
    $('targetWrap').classList.remove('hidden');
    run.groups = ph.groups; spawnGroup(0);
    radio('LIRA / RADIO', ph.targetName + ' is exposed. Hold the ring, Verrin.', 3);
  } else if (ph.type === 'rescue') {
    audio.setMood(m.district);
    ph.points.forEach(([x, z], i) => world.setBeacon(i, x, z, true));
    setObjective('RESCUE', ph.text, 'Shelter 1 of ' + ph.points.length + ' — follow the green beacon');
    radio('LIRA / RADIO', 'Survivor shelters marked green. Reach each one.', 3);
  } else if (ph.type === 'boss') {
    audio.setMood(3);
    setObjective(ph.name, ph.text, 'Watch the telegraphs · hit the glowing core');
    const gx = clamp(hero.pos.x * -0.4, -12, 12), gz = -26;
    const boss = spawnEnemy(ph.kind, gx === 0 ? 0 : gx, gz);
    run.bossRef = boss; run.bossBarks.clear();
    boss.skyshackle = !!ph.skyshackle; // S-9 Vayan, the Skyshackle: masked machine-priest boss (mission 17, not the finale)
    if (boss.skyshackle) {
      boss.magCd = 4; boss.model.group.scale.setScalar(1.18);
      const gear = new T.Group();
      const ringM = new T.MeshStandardMaterial({ color: 0x2a3542, emissive: 0x35c8ff, emissiveIntensity: 1.6, metalness: 0.85, roughness: 0.3 });
      const r1 = new T.Mesh(new T.TorusGeometry(2.7, 0.13, 10, 40), ringM);
      const r2 = new T.Mesh(new T.TorusGeometry(3.3, 0.09, 10, 40), ringM);
      r2.rotation.x = Math.PI / 2.4;
      gear.add(r1, r2);
      gear.position.y = boss.centerY;
      gear.add(new T.PointLight(0x66ccff, 40, 20, 2));
      boss.model.group.add(gear);
      boss.magRings = gear;
    }
    $('bossName').textContent = ph.name;
    show($('bossWrap'), true);
    banner(ph.name, ph.text, 2600, 3);
    audio.sfx('boss');
    radio('LIRA / RADIO', ph.skyshackle ? 'Magnetic signature — a machine that OWNS metal! Its shield eats shots, and the pull drags you in. DASH to break free!' : 'Warden-class signature! Core is the weak point — keep moving!', 3.4, { priority: 3 });
  }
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
  audio.sfx('wave');
  save.credits += 30; run.creditsEarned += 30;
  const m = MISSIONS[missionIdx];
  if (run.phaseIdx + 1 >= m.phases.length) { missionComplete(); return; }
  banner('OBJECTIVE COMPLETE', '+30 salvage credits', 1600, 2);
  startPhase(run.phaseIdx + 1);
}
function updatePhase(dt) {
  const m = MISSIONS[missionIdx];
  const ph = m.phases[run.phaseIdx];
  if (!ph) return;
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
    if (dA < 3.5) resolveChoice('A', false);
    else if (dB < 3.5) resolveChoice('B', false);
    else if (c.leftT <= 0) resolveChoice(c.defaultBranch || 'A', true);
  }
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
      run.groupIdx++;
      if (run.groupIdx < ph.groups.length) spawnGroup(run.groupIdx);
      else completePhase();
    }
  } else if (ph.type === 'reach') {
    const d = Math.hypot(hero.pos.x - ph.pos[0], hero.pos.z - ph.pos[1]);
    if (d < 2.6) {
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
      const tok = runToken; // if the player restarts/quits first, this timer is stale
      setTimeout(() => { if (state === 'playing' && tok === runToken) restartPhase(true); }, 900);
      run.relayHp = 99999; // guard re-entry
      return;
    }
    if (aliveCount === 0) {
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
  runToken++; // invalidate any pending restart/death/outro timers from the old phase
  for (const e of [...enemies]) removeEnemy(e);
  enemies = []; clearPickups(); effects.clearBolts(); effects.clearTrail(); pendingBooms = [];
  lockedTarget = null;
  if (exploring) { // dead on a stroll: respawn at the plaza with shards intact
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
  hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
  camYaw = Math.PI; camPitch = -0.06;
  if (world.relay) world.removeRelay();
  show($('bossWrap'), false);
  startPhase(run.phaseIdx);
  if (!silent) toast('CHECKPOINT — PHASE RESTARTED');
}

// ---------------- mission flow ----------------
function startMission(idx, skipCutscene = false) {
  exitCourse();
  runToken++;
  missionIdx = idx;
  loadMissionWorld(idx);
  resetHero(SPAWN.clone());
  hero.pos.y = world.groundHeight(hero.pos.x, hero.pos.z, 999);
  run.score = 0; run.combo = 0; run.maxCombo = 0; run.comboT = 0; run.kills = 0; run.shots = 0; run.hits = 0;
  run.damageTaken = 0; run.creditsEarned = 0; run.startT = elapsed; run.deaths = 0; run.finished = false;
  run.slingshots = 0; run.choiceOutcome = null; run.disruption = null; run.choice = null;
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
    startPhase(0);
    run.spawnGraceT = 2.0;
    input.requestLock();
  };
  if (skipCutscene || !m.intro) begin();
  else playCutscene(m.intro, begin);
}
function missionComplete() {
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
  save.credits += m.reward + rankBonus;
  run.creditsEarned += m.reward + rankBonus;
  const prevRank = save.ranks[missionIdx];
  if (!prevRank || RANK_ORDER[rank] > RANK_ORDER[prevRank]) save.ranks[missionIdx] = rank;
  save.unlocked = clamp(Math.max(save.unlocked, missionIdx + 2), 1, MISSIONS.length);
  save.started = true;
  persist();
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
  if (m.outro && m.outro.length) { const tok = runToken; setTimeout(() => { if (state === 'results' && tok === runToken) playCutscene(m.outro, () => { state = 'results'; show($('cutscene'), false); show($('resultScreen'), true); }); }, 600); }
}
function failMissionToTitle() {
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

// ---------------- hero damage ----------------
function damageHero(dmg, fromPos) {
  if (hero.deadT >= 0 || hero.iframesT > 0 || state !== 'playing') return;
  hero.hp -= dmg; run.damageTaken += dmg;
  hero.hitSide=fromPos?Math.sign((hero.pos.x-fromPos.x)*Math.cos(hero.yaw)-(hero.pos.z-fromPos.z)*Math.sin(hero.yaw)):0;
  hero.hurtT = 1; hero.iframesT = Math.max(hero.iframesT, 0.45);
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
}

// ---------------- combat helpers ----------------
const recoil=new Recoil();
let assisted=null;
const struck=new Set(), lastTip=V(), lastGuard=V();
function resetCombat(){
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
    const t=cylinder(prev,pos,hero.pos,parry?1.45:.47,hero.pos.y+1.87,hero.pos.y+.03);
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
    if(hero.deadT<0)damageHero(bolt.dmg,prev);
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
    hero.duel={enemy:near,t:0};
    hero.meleeCd=1;hero.combo=1;hero.iframesT=1;
    near.vel.set(0,0,0);near.stateT=0;
  }
  const spacing=hero.duel?1.57:Math.max(2,(near?.radius||0)+.59);
  hero.rush={enemy:near,spacing,travel:near?clamp(distance-spacing,0,2.48):1.51,used:0};
  hero.slashYaw=near?Math.atan2(near.pos.x-hero.pos.x,near.pos.z-hero.pos.z):camYaw;
  audio.sfx('melee');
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
    if(!duel.kicked&&duel.t>=.27&&!e.dead){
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
  selectWeapon();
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


  if (input.pressed.has('jump') && !hero.duel) {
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
  if(input.pressed.has('melee')||(hero.weapon===2&&trigger)){
    hero.buffer=.145;hero.fireBuffer=0;
  }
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
      hero.vel.z=damp(hero.vel.z,_moveDir.z*speed,accel,h);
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
    const launching = hero.takeoff > 0;
    const floor = hero.flight || launching ? world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y) : 0;
    jetStep(hero,floor,h);
    if (launching && hero.flight) audio.sfx('jet');
    const prevVy=hero.vel.y;
    hero.pos.addScaledVector(hero.vel,h);
    world.resolveXZ(hero.pos,.45,hero.pos.y);
    const gh=world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y);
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
  const desiredYaw = hero.meleeT>=0 ? hero.slashYaw : ready ? sightYaw : camYaw;
  hero.yaw = angleLerp(hero.yaw, desiredYaw, 1 - Math.exp(-(hero.meleeT>=0?29:12)*dt));

  // --- fire blaster
  const firing = hero.weapon!==2 && trigger && hero.deadT < 0 && hero.meleeT < 0;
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
  const heavyHeld = input.heavyHeld || input.padHeavy;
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
  heroModel.animate(dt, {
    footfall:()=>audio.sfx('step'),floor:world.groundHeight,ads:aiming,lookYaw:ready?angleDelta(hero.yaw,sightYaw):0,aimPoint:ready?aimPoint:null,
    finish:hero.duel?.t,hitSide:hero.hitSide,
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
// Recast-style steering: follow the smoothed A* path (replans when the goal
// moves or the path is finished); null = direct steering fallback.
function navSteerDir(e, tx, tz, dt) {
  if (!world || !world.nav) return null;
  e.navT -= dt;
  const moved = Math.hypot(tx - e.navTX, tz - e.navTZ) > 3.5;
  if (!e.navPath || (e.navT <= 0 && (moved || e.navIdx >= e.navPath.length - 1))) {
    e.navPath = world.nav.findPath(e.pos.x, e.pos.z, tx, tz, e.radius * 0.8 + 0.3);
    e.navIdx = 0; e.navT = 0.55 + Math.random() * 0.3; e.navTX = tx; e.navTZ = tz;
  }
  if (!e.navPath || e.navPath.length < 2) return null;
  while (e.navIdx < e.navPath.length - 1 && Math.hypot(e.navPath[e.navIdx].x - e.pos.x, e.navPath[e.navIdx].z - e.pos.z) < 1.6) e.navIdx++;
  const wp = e.navPath[e.navIdx];
  const dx = wp.x - e.pos.x, dz = wp.z - e.pos.z, d = Math.hypot(dx, dz);
  return d < 0.05 ? null : { x: dx / d, z: dz / d };
}
function updateEnemy(e, dt) {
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
    // hover-strafe around goal at mid range
    const want = e.targetRelay ? 11 : 12;
    let tx = 0, tz = 0;
    if (distGoal > want + 2) { tx = dx / distGoal; tz = dz / distGoal; }
    else if (distGoal < want - 3) { tx = -dx / distGoal; tz = -dz / distGoal; }
    // tangential strafe
    tx += (-dz / (distGoal || 1)) * e.strafeDir * 0.7;
    tz += (dx / (distGoal || 1)) * e.strafeDir * 0.7;
    const tl = Math.hypot(tx, tz) || 1;
    speedNow = e.speed * enrageMul;
    moveX = tx / tl; moveZ = tz / tl;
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
    const want = e.targetRelay ? 9 : 8;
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
    if (!grace && e.fireCd <= 0 && dh < 38 && hero.deadT < 0) {
      if (!e.chargeWarn) e.chargeWarn = 0.65;
      if (e.chargeWarn > 0) {
        e.chargeWarn -= dt; e.charging = true;
        if (e.chargeWarn <= 0 && e.burstLeft <= 0) { e.burstLeft = 3; e.burstT = 0; e.chargeWarn = 0; }
      }
    }
    if (!grace && e.burstLeft > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) {
        e.burstT = 0.14; e.burstLeft--;
        _v2.set(hero.pos.x + hero.vel.x * 0.12, hero.pos.y + 1.2, hero.pos.z + hero.vel.z * 0.12);
        enemyFireBolt(e, _v2, { dmg: ENEMIES.turret.dmg * e.dmgMul, speed: 30, spread: 0.035 });
        if (e.burstLeft <= 0) e.fireCd = randRange(Math.random, 2.4, 3.2) / threatNow.aggression;
      }
    }
    const dy = (hero.pos.y + 1.2) - (e.pos.y + 1.7);
    e.animState.pitch = clamp(-Math.atan2(dy, Math.max(2, dh)), -0.7, 0.7);
    e.animState.charging = e.charging;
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
    if (e.state === 'chargeTele') {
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
          damageHero(24 * e.dmgMul, e.pos);
          hero.vel.y = Math.max(hero.vel.y, 7);
          hero.vel.x += (hero.pos.x - e.pos.x) / Math.max(1, dh) * 9;
          hero.vel.z += (hero.pos.z - e.pos.z) / Math.max(1, dh) * 9;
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
  if(e.kind==='drone'){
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
  if ((e.kind === 'brute' || e.kind === 'boss') && e.state === 'charging' && reach && e.touchCd <= 0 && hero.deadT < 0) {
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
  // --- pose model
  e.model.group.position.set(e.pos.x, e.pos.y + (e.kind === 'drone' ? 2.6 : 0), e.pos.z);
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
    attack: e.attack, attackT: e.attackT, enraged: e.enraged,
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
  camYaw-=input.lookDX*sensitivity;
  camPitch=clamp(camPitch-input.lookDY*sensitivity,-25*Math.PI/180,35*Math.PI/180);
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
  fovKick=damp(fovKick,0,12,dt);
  shakeMag=Math.max(0,shakeMag-frameRealDt*1.8);
  const target=_v3.copy(boom.eye).add(dir);
  if(save.settings.shake){
    target.addScaledVector(boom.right,boom.jolt+Math.sin(elapsed*101)*shakeMag*.027);
    target.y+=Math.cos(elapsed*79)*shakeMag*.02;
  }
  let close=0;
  if(hero.duel){
    const {t,enemy}=hero.duel;
    close=T.MathUtils.smoothstep(t,0,.24)*(1-T.MathUtils.smoothstep(t,.69,1));
    const pivot=hero.pos.clone().lerp(enemy.pos,.5);pivot.y+=1.245;
    const angle=hero.slashYaw+.89+.29*t;
    const side=pivot.clone().add(V(-3.87*Math.sin(angle),.43,-3.87*Math.cos(angle)));
    camera.position.lerp(side,close);
    camera.position.lerpVectors(pivot,camera.position,Math.min(1,cover(pivot,camera.position,world,null,false,.25).t));
    target.lerp(pivot,close);
  }
  camera.lookAt(target);
  heroModel.fadeNearCamera(boom.length,dt);
  const fov=lerp(boom.fov+boom.punch,52,close);
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}
  // crosshair spread states
  const ch = $('crosshair');
  ch.style.opacity=hero.duel?'0':'1';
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
    return;
  }
  csStartLine();
}
// Keep the line of action between the two actors. Reverse the shot and
// tighten the framing as dialogue changes, leaving room for subtitles.
const cast = {};
let guest;
function clearGuest(){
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
}
function updateCutscene(dt) {
  if (!cs) return;
  cs.t += dt; cs.holdT = (cs.holdT || 0) + dt;
  const target = Math.min(cs.full.length, Math.floor(cs.t * 42));
  if (target > cs.chars) { cs.chars = target; $('csText').textContent = cs.full.slice(0, cs.chars); }
  const other=guest && !cs.lines[cs.i][0].startsWith('VERRIN');
  const two=cs.i===0;
  const focus=other?guest.position:hero.pos;
  const side=other?-1:1;
  const portrait = camera.aspect < 1;
  const portraitPull = portrait ? 1.55 : 1;
  // Subtle 50mm -> 85mm lens cut: establishing beat uses 50mm-equivalent FOV, reaction/solo shots tighten to 85mm-equivalent FOV
  const tightShot = !two && (cs.i % 2 === 1 || cs.i === cs.lines.length - 1);
  const wantFov = tightShot ? (portrait ? 44 : 34) : (portrait ? 56 : 46);
  if (Math.abs(camera.fov - wantFov) > 0.05) {
    camera.fov = wantFov;
    camera.updateProjectionMatrix();
  }
  const lensPush = tightShot ? 1.38 : 1.15;
  const dolly=Math.min(.35,cs.t*.109);
  camera.position.set(two?hero.pos.x+.69:focus.x+side*(.84-dolly)*portraitPull*lensPush,
    hero.pos.y+(two?1.38:1.58)+Math.sin(cs.t*.57)*.071,
    hero.pos.z+(two?2.23*portraitPull*lensPush:(1.15*portraitPull*lensPush)-dolly));
  camera.lookAt(two?hero.pos.x+.78:focus.x,hero.pos.y+(two?1.29:1.42*(other?guest.scale.y:1)),hero.pos.z);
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
  heroModel.animate(dt, { speed: 0, grounded: true, aiming: false, deadT: -1, holstered: true, lookYaw:guest?.65:0, talking:!other });
  if (input.pressed.has('confirm')) { cs.holdT = 0; csAdvance(); return; }
  // auto-play panels: after the line finishes typing, hold one beat, then cut
  if (cs.chars >= cs.full.length && cs.holdT > cs.full.length / 42 + 2.0) csAdvance();
}

// ---------------- screens / menus ----------------
function showScreen(el) {
  for (const id of ['titleScreen', 'flightScreen', 'missionScreen', 'exploreScreen', 'briefScreen', 'shopScreen', 'settingsPanel', 'helpScreen', 'pauseMenu', 'deadScreen', 'resultScreen']) {
    show($(id), $(id) === el);
  }
  updateTouchVisibility();
}
function updateTouchVisibility() {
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
  const idx = fixedIdx !== undefined ? fixedIdx : clamp(save.unlocked - 1, 0, MISSIONS.length - 1);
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
  $('briefText').textContent = m.brief;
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
  state = 'paused';
  audio.setRadioDuck(false);
  input.exitLock();
  $('pauseMission').textContent = exploring
    ? 'EXPLORE — ' + DISTRICTS[exploreDistrict].name.toUpperCase()
    : 'MISSION ' + (missionIdx + 1) + ' — ' + MISSIONS[missionIdx].title.toUpperCase();
  showScreen($('pauseMenu'));
  updateTouchVisibility();
}
function closePause() {
  showScreen(null);
  state = 'playing';
  if (radioT > 0) audio.setRadioDuck(true);
  updateTouchVisibility();
  input.requestLock();
}

function bindUI() {
  // keep Space from re-triggering focused buttons during gameplay
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); });
  const click = (id, fn) => $(id).addEventListener('click', () => { audio.init(); fn(); });
  click('btnCrossing', () => { audio.sfx('ui'); state = 'missions'; showScreen($('flightScreen')); });
  click('btnFlightBack', () => { audio.sfx('uiBack'); state = 'title'; showScreen($('titleScreen')); refreshTitle(); });
  click('btnExplore', () => { audio.sfx('ui'); state = 'missions'; renderExploreGrid(); showScreen($('exploreScreen')); });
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
  click('btnContinue', () => { audio.sfx('ui'); const idx = clamp(save.unlocked - 1, 0, MISSIONS.length - 1); startMission(save.started ? idx : 0); });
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
  click('btnStartMission', () => { audio.sfx('ui'); startMission(missionIdx); });
  click('btnResume', () => { audio.sfx('ui'); closePause(); });
  click('btnRestart', () => { audio.sfx('ui'); if(course)launchCourse(training, courseOpts);else startMission(missionIdx, true); });
  click('btnPauseSettings', () => { audio.sfx('ui'); openSettings('pause'); });
  click('btnQuitTitle', () => { audio.sfx('uiBack'); failMissionToTitle(); });
  click('btnRespawn', () => { audio.sfx('ui'); show($('deadScreen'), false); state = 'playing'; showScreen(null); show($('hud'), true); restartPhase(); input.requestLock(); });
  click('btnDeadQuit', () => { audio.sfx('uiBack'); failMissionToTitle(); });
  click('btnNextMission', () => { audio.sfx('ui'); openBrief(clamp(missionIdx + 1, 0, MISSIONS.length - 1)); });
  click('btnReplay', () => { audio.sfx('ui'); startMission(missionIdx, true); });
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
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') openPause(); });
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
  let timeScale = 1;
  if (hitStopT > 0) { hitStopT -= dt; timeScale = hitStopScale; if (hitStopT <= 0) hitStopScale = 1; }
  frameRealDt = dt;
  const gdt = dt * timeScale;
  elapsed += gdt;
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
  if(course){ fly(gdt);input.postUpdate();return; }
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
    updateLook(dt);
    if (input.pressed.has('pause')) { openPause(); }
    else {
      if (input.pressed.has('lock')) toggleLock();
      if (input.pressed.has('mute')) { const m = !audio.muted; audio.setMuted(m); toast(m ? '🔇 MUTED (M)' : '🔊 SOUND ON'); }
      safeStep('hero', () => updateHero(gdt));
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
      safeStep('effects', () => effects.update(gdt, onBoltMove));
      safeStep('pickups', () => updatePickups(gdt));
      safeStep('booms', () => updatePendingBooms(gdt));
      if (exploring) safeStep('npcs', () => updateNpcs(gdt));
      else safeStep('phase', () => updatePhase(gdt));
      if (run.comboT > 0) { run.comboT -= gdt; if (run.comboT <= 0) run.combo = 0; }
      if(hero.deadT>=0)updateCamera(gdt);
      updateLock(gdt);
      updateHUD(gdt);
      updateDmgNumbers(gdt);
      updateRadio(gdt);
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
  afterimagePass.uniforms['damp'].value = damp(afterimagePass.uniforms['damp'].value, speedBlur, 11, dt);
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
  if (useComposer) composer.render(); else renderer.render(scene, camera);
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
  if(new URLSearchParams(location.search).has('debug')){
    window.combatStatus=()=>({
      flight:hero.flight,altitude:hero.pos.y-world.groundHeight(hero.pos.x,hero.pos.z,hero.pos.y),
      energy:hero.energy,shots:run.shots,boom:boom.length,grounded:hero.grounded,
      sight:aimPoint.toArray(),yaw:hero.yaw,state,combo:hero.combo,swing:hero.meleeT,finish:hero.duel?.t??-1,
      kills:run.kills,targets:enemies.filter(e=>!e.dead).map(e=>({
        kind:e.kind,hp:e.hp,distance:e.pos.distanceTo(hero.pos),stagger:e.stagger
      }))
    });
  }
  bindUI(); bindSettings(); applySettings(); applyPixelRatio(); resize();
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
  const [actors, foundry, pilot] = await Promise.all(['wayfinder.glb', 'foundry.glb', 'vanguard.glb'].map(loadPack));
  if (pilot) {
    try { equipPilot(heroModel, pilot.scene); heroModel.helmet = save.settings.helmet; heroModel.pilotMode = 'vanguard'; }
    catch (err) { console.warn('vanguard.glb rig unusable, falling back to procedural pilot', err); equipFallbackPilot(heroModel); }
  } else equipFallbackPilot(heroModel);
  await bindAvatar(heroModel);
  if (actors) {
    for (const name of ['Jora', 'Cael', 'Lira', 'Astronomer', 'Taro'])cast[name.toUpperCase()] = actors.scene.getObjectByName(name);
    styleCast(cast);
    templates.Citadel = actors.scene.getObjectByName('Citadel');
    for (const name of ['Thorn', 'Lockbox'])templates[name] = actors.scene.getObjectByName(name);
  }
  if (foundry) for (const obj of foundry.scene.children) templates[obj.name] = obj;
  initFlybys();
  if (new URLSearchParams(location.search).has('debug')) {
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
  // start renders behind menus
  timer.reset();
  requestAnimationFrame(frame);
  // music after first interaction (autoplay policy handled in pointerdown init)
  const kickMusic = () => { audio.init(); if (!audio.playing) audio.startMusic(MISSIONS[missionIdx].district); window.removeEventListener('pointerdown', kickMusic); };
  window.addEventListener('pointerdown', kickMusic);
  setTimeout(() => { $('loadFill').style.width = '100%'; }, 150);
}
boot().catch((e) => {
  console.error(e);
  $('loadText').textContent = '3D scene unavailable • ' + e.message;
});
