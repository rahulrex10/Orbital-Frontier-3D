// Procedural WebAudio SFX + synth music. No audio assets (keeps the APK lean).
// Stem recipes ported from Peter Gostev's Night Shift (MIT, petergpt/cpp-3d-styles):
// firing-pulse engine wavetable, speed-tracking tire bands, modal impacts,
// front/rear-axle rumble timing, descending-whistle screech.
import { ShuffleBag } from './procgen.js';
export function firingPulse(u) {
  const smooth01 = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
  const port = (t, rise, decay) => {
    t -= Math.floor(t);
    return (Math.exp(-t / decay) - Math.exp(-t / rise)) * smooth01((1 - t) / 0.19);
  };
  return 1.47 * port(u, 0.014, 0.119) - 0.31 * port(u - 0.196, 0.041, 0.165) + 0.095 * port(u - 0.31, 0.018, 0.085);
}
export class GameAudio {
  constructor() {
    this.ctx = null; this.master = null; this.sfxGain = null; this.musicGain = null;
    this.fxBus = null; this.radioBus = null;
    this.volume = .64; this.musicVol = .36; this.effectsVol = .73;
    this.recent = new Map(); this.muted = false;
    this._radioDuck = 1; this._radioDuckActive = false;
    this._intensity = 0; this._intensityTarget = 0; this._suspended = false;
    this._pitchBag = new ShuffleBag([0.94, 0.97, 1.0, 1.03, 1.06]);
    this._gainBag = new ShuffleBag([0.87, 0.94, 1.0, 1.06, 1.12]);
    this.musicTimer = null; this.step = 0; this.nextStepTime = 0; this.mood = 0; this.playing = false;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this._suspended) this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    // One output stage, including the music and continuous engine buses.
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume ** 2;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = (this.musicVol ** 2) * this._radioDuck;
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = .78;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -21; this.comp.ratio.value = 4;
    this.comp.attack.value = .004; this.comp.release.value = .18;
    this.fxBus = ctx.createGain();
    this.fxBus.gain.value = (this.effectsVol ** 2) * this._radioDuck;
    this.radioBus = ctx.createGain();
    this.radioBus.gain.value = this.effectsVol ** 2;
    const soft = ctx.createBiquadFilter();
    soft.type = 'highshelf'; soft.frequency.value = 2250; soft.gain.value = -7;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass'; low.frequency.value = 7600; low.Q.value = .55;
    this.sfxGain.connect(this.comp);
    this.comp.connect(soft).connect(low).connect(this.fxBus).connect(this.master);
    this.radioBus.connect(this.master);
    this.musicGain.connect(this.master);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 4; limiter.ratio.value = 18;
    limiter.attack.value = .002; limiter.release.value = .17;
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => .71 * Math.tanh((i / 2048 - 1) / .71));
    this.master.connect(limiter).connect(ceiling).connect(ctx.destination);
    // Night Shift stems: engine / surface buses into the same glue compressor.
    this.engineBus = this.ctx.createGain(); this.engineBus.connect(this.comp);
    this.surfaceBus = this.ctx.createGain(); this.surfaceBus.connect(this.comp);
    this.stemGains = { engine: 1, surface: 1, sfx: 1 };
    this._buildStemLoops();
  }
  fade(bus, value, mul = 1, tc = .012) {
    if (!bus || !this.ctx) return;
    const now = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime((value ** 2) * mul, now, tc);
  }
  setVolume(v) { this.volume = v; this.fade(this.master, this.muted ? 0 : v); }
  setMusicVolume(v) { this.musicVol = v; this.fade(this.musicGain, v, this._radioDuck); }
  setEffects(v) {
    this.effectsVol = v;
    this.fade(this.fxBus, v, this._radioDuck);
    this.fade(this.radioBus, v, 1);
  }
  setMuted(m) { this.muted = m; this.setVolume(this.volume); }
  setRadioDuck(active) {
    const on = !!active;
    this._radioDuckActive = on;
    this._radioDuck = on ? 0.42 : 1.0; // ~ -7.5 dB attenuation relative to user sliders
    if (!this.ctx) return;
    const tc = on ? 0.08 : 0.35;
    this.fade(this.musicGain, this.musicVol, this._radioDuck, tc);
    this.fade(this.fxBus, this.effectsVol, this._radioDuck, tc);
  }
  setIntensity(level) {
    const clamped = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
    // Hysteresis prevents rapid pumping near combat thresholds.
    if (Math.abs(clamped - this._intensityTarget) > 0.04 || clamped === 0 || clamped === 1) {
      this._intensityTarget = clamped;
    }
    const rate = this._intensityTarget > this._intensity ? 0.25 : 0.08;
    this._intensity += (this._intensityTarget - this._intensity) * rate;
    return this._intensity;
  }
  suspend() {
    this._suspended = true;
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend?.();
  }
  resume() {
    this._suspended = false;
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume?.();
  }
  getMixSnapshot() {
    return {
      volume: this.volume, musicVol: this.musicVol, effectsVol: this.effectsVol,
      muted: this.muted, radioDuck: this._radioDuck, intensity: this._intensity,
      playing: this.playing, mood: this.mood, suspended: this._suspended,
    };
  }

  _osc(type, f0, f1, dur, vol, when = 0, dest) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + .005);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  _noise(dur, vol, filterFreq, type = 'lowpass', when = 0, sweepTo = null, q = 1, dest = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + .004);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    src.start(t); src.stop(t + dur + 0.02);
  }
  _radioSquelch(on, v = 1) {
    if (!this.ctx) return;
    const dest = this.radioBus || this.sfxGain;
    const t = this.ctx.currentTime;
    const dur = on ? 0.085 : 0.068;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300; hp.Q.value = 0.7;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.85;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = on ? 1450 : 1180; bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18 * v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp).connect(lp).connect(bp).connect(g).connect(dest);
    src.start(t); src.stop(t + dur + 0.02);
    // Subtle PTT telemetry chirp
    if (on) {
      this._osc('sine', 1420, 1980, 0.036, 0.065 * v, 0.004, dest);
      this._osc('triangle', 980, 1340, 0.028, 0.035 * v, 0.022, dest);
    } else {
      this._osc('sine', 1640, 1080, 0.034, 0.055 * v, 0.008, dest);
    }
  }
  sfx(name, opt = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const last = this.recent.get(name) ?? -10;
    if (now - last < (name === 'shoot' ? .028 : .047)) return;
    this.recent.set(name, now);
    const v = (opt.v ?? 1) * (now - last < .095 ? .81 : 1);
    const pj = () => this._pitchBag.next();
    const gj = () => this._gainBag.next();
    switch (name) {
      case 'swap': this._noise(.07, .16 * v, 800, 'bandpass'); this._osc('sine', 330, 460, .08, .07 * v, .026); break;
      case 'shoot': {
        const j = pj(), gv = v * gj();
        this._noise(.036, .16 * gv, 2400 * j, 'bandpass', 0, 680, 1.1);
        this._osc('triangle', 228 * j, 76, .092, .16 * gv);
        this._osc('sine', 590 * j, 124, .136, .25 * gv);
        this._osc('triangle', 1180 * j, 340, .052, .068 * gv);
        break;
      }
      case 'enemyShoot': { const j = pj(); this._osc('triangle', 420 * j, 140 * j, 0.12, 0.07 * v * gj()); break; }
      case 'hit': {
        const j = pj(), gv = v * gj();
        this._noise(.058, .12 * gv, 1650 * j, 'bandpass', 0, 640, 1.3);
        this._osc('triangle', 760 * j, 420 * j, .062, .09 * gv);
        this._osc('sine', 280 * j, 130, .05, .07 * gv);
        break;
      }
      case 'kill': this._noise(0.28, 0.3 * v, 2400, 'lowpass', 0, 180); this._osc('sine', 220, 40, 0.28, 0.35 * v); break;
      case 'explosion': this._noise(0.6, 0.38 * v, 1950, 'lowpass', 0, 90); this._osc('sine', 160, 32, 0.55, 0.38 * v); this._noise(.19, .11 * v, 1620, 'bandpass', 0, 510); break;
      case 'heavy': this._osc('triangle', 180, 1600, 0.35, 0.1 * v); break;
      case 'heavyFire': this._osc('sine', 300, 60, 0.3, 0.5 * v); this._noise(0.25, 0.3 * v, 1800, 'lowpass', 0, 200); break;
      case 'melee':
      case 'sword': {
        const j = pj(), gv = v * gj();
        this._noise(0.15, 0.22 * gv, 780 * j, 'bandpass', 0, 2650, 0.9);
        this._osc('sawtooth', 260 * j, 690 * j, 0.105, 0.075 * gv);
        this._osc('triangle', 1180 * j, 820 * j, 0.135, 0.095 * gv, 0.012);
        this._osc('sine', 1840 * j, 1290 * j, 0.12, 0.055 * gv, 0.015);
        this.impact(0.45 * gv, { metal: true });
        break;
      }
      case 'jump': this._noise(0.14, 0.1 * v, 900 * pj(), 'bandpass', 0, 2400); break;
      case 'jet': this._noise(0.22, 0.16 * v, 500 * pj(), 'bandpass', 0, 1800); break;
      case 'dash': this._noise(0.2, 0.18 * v, 700 * pj(), 'bandpass', 0, 3200); break;
      case 'land': this._noise(0.08, 0.14 * v * gj(), 400 * pj()); this.impact(0.5 * v); break;
      case 'hurt':
        this._osc('sine', 116, 38, 0.19, 0.34 * v);
        this._osc('triangle', 208, 72, 0.15, 0.22 * v);
        this._noise(0.12, 0.18 * v, 920, 'lowpass', 0, 260);
        break;
      case 'pickup': [660, 880, 1320].forEach((f, i) => this._osc('sine', f, f, 0.12, 0.12 * v, i * 0.05)); break;
      case 'credit': this._osc('sine', 700, 885, 0.07, 0.08 * v); break;
      case 'lock': this._osc('sine', 720, 860, 0.05, 0.08 * v); break;
      case 'lockChirp': this._osc('triangle', 980, 1340, 0.045, 0.055 * v); break;
      case 'gate': [587, 880, 1175].forEach((f, i) => this._osc('triangle', f, f * 1.02, 0.16, 0.13 * v, i * 0.04)); break;
      case 'slingshot':
        this._osc('sawtooth', 160, 860, 0.42, 0.11 * v);
        this._osc('sine', 330, 990, 0.38, 0.14 * v, 0.03);
        this._noise(0.36, 0.16 * v, 650, 'bandpass', 0, 3200); break;
      case 'missile':
        this._noise(0.32, 0.22 * v, 1400, 'bandpass', 0, 420);
        this._osc('sawtooth', 240, 92, 0.24, 0.14 * v); break;
      case 'rivalPass': [523, 784].forEach((f, i) => this._osc('sine', f, f * 1.06, 0.11, 0.11 * v, i * 0.06)); break;
      case 'aceWarn': [220, 311, 220, 311].forEach((f, i) => this._osc('sawtooth', f, f * 0.94, 0.12, 0.11 * v, i * 0.1)); break;
      case 'radioOn': this._radioSquelch(true, v); break;
      case 'radioOff': this._radioSquelch(false, v); break;
      case 'ui': this._osc('sine', 700, 700, 0.05, 0.07 * v); break;
      case 'uiBack': this._osc('sine', 440, 380, 0.06, 0.07 * v); break;
      case 'wave': [523, 659, 784].forEach((f, i) => this._osc('triangle', f, f, 0.22, 0.14 * v, i * 0.09)); break;
      case 'boss': [98, 98, 147, 98].forEach((f, i) => this._osc('triangle', f, f * 0.97, 0.3, 0.2 * v, i * 0.16)); break;
      case 'slam': this._osc('sine', 120, 30, 0.4, 0.55 * v); this._noise(0.3, 0.3 * v, 600, 'lowpass', 0, 100); this.impact(1.1 * v, { metal: true }); break;
      case 'victory': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this._osc('triangle', f, f, 0.3, 0.16 * v, i * 0.13)); break;
      case 'defeat': [392, 349, 311, 261].forEach((f, i) => this._osc('triangle', f, f, 0.35, 0.15 * v, i * 0.16)); break;
      case 'overheat':
        this._noise(0.38, 0.22 * v, 4400, 'bandpass', 0, 920, 0.75);
        this._noise(0.28, 0.13 * v, 1800, 'highpass', 0.02, 760);
        this._osc('triangle', 340, 92, 0.22, 0.1 * v);
        break;
      case 'step': this._noise(0.04, 0.05 * v * gj(), 500 * pj()); break;
    }
  }
  // ---------- Night Shift stems: engine / surface / foley ----------
  _noiseBuffer(sec = 2) {
    if (this._noiseBuf) return this._noiseBuf;
    const len = Math.floor(this.ctx.sampleRate * sec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }
  _loopNoise() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(); src.loop = true;
    return src;
  }
  _band(type, freq, q, dest, gain0 = 0) {
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = gain0;
    f.connect(g); g.connect(dest);
    return { f, g };
  }
  _buildStemLoops() {
    const ctx = this.ctx;
    // ENGINE (jetpack): firing-pulse wavetable loop -> tanh bark -> lowpass.
    // Two firings per shaft turn, like his twin-cam pulse table.
    const N = 2048;
    const eBuf = ctx.createBuffer(1, N, ctx.sampleRate);
    const ed = eBuf.getChannelData(0);
    for (let i = 0; i < N; i++) ed[i] = firingPulse(i / N) * 0.85;
    this.engSrc = ctx.createBufferSource(); this.engSrc.buffer = eBuf; this.engSrc.loop = true;
    this.engSrc.playbackRate.value = 48;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(1.7 * x); }
    shaper.curve = curve;
    this.engFilter = ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 800; this.engFilter.Q.value = 0.7;
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    this.engSrc.connect(shaper); shaper.connect(this.engFilter);
    // exhaust gas noise, amplitude follows load (his aperture term)
    this.engNoiseGain = ctx.createGain(); this.engNoiseGain.gain.value = 0;
    const engNoise = this._loopNoise(); engNoise.connect(this.engNoiseGain); this.engNoiseGain.connect(this.engFilter);
    this.engFilter.connect(this.engGain); this.engGain.connect(this.engineBus);
    // crank sub sine (half the firing rate)
    this.engSub = ctx.createOscillator(); this.engSub.type = 'sine'; this.engSub.frequency.value = 24;
    const subG = ctx.createGain(); subG.gain.value = 0.5;
    this.engSub.connect(subG); subG.connect(this.engFilter);
    // turbo whistle: 1210 + 1490*boost Hz, straight from engines.hpp
    this.whistleOsc = ctx.createOscillator(); this.whistleOsc.type = 'sine'; this.whistleOsc.frequency.value = 1500;
    this.whistleGain = ctx.createGain(); this.whistleGain.gain.value = 0;
    this.whistleOsc.connect(this.whistleGain); this.whistleGain.connect(this.engineBus);
    this.engSrc.start(); engNoise.start(); this.engSub.start(); this.whistleOsc.start();
    // SURFACE (tires): rumble LF + tread band + speed-tracking slip band (Q 2.9)
    const surf = this._loopNoise();
    this.rumbleBand = this._band('lowpass', 240, 0.7, this.surfaceBus);
    this.treadBand = this._band('bandpass', 850, 0.78, this.surfaceBus);
    this.slipBand = this._band('bandpass', 700, 2.9, this.surfaceBus);
    surf.connect(this.rumbleBand.f); surf.connect(this.treadBand.f); surf.connect(this.slipBand.f);
    surf.start();
  }
  setEngine({ level = 0, rpm = 0, load = 0, boost = 0 } = {}) {
    if (!this.ctx || !this.engGain) return;
    const t = this.ctx.currentTime, tc = 0.09;
    const crank = 24 + rpm * 92;                    // shaft Hz
    this.engSrc.playbackRate.setTargetAtTime(crank * 2, t, tc);
    this.engSub.frequency.setTargetAtTime(crank, t, tc);
    this.engFilter.frequency.setTargetAtTime(550 + load * 2400 + rpm * 700, t, tc);
    this.engGain.gain.setTargetAtTime(level * (this.stemGains?.engine ?? 1), t, tc);
    this.engNoiseGain.gain.setTargetAtTime(level * (0.1 + 0.5 * load), t, tc);
    this.whistleOsc.frequency.setTargetAtTime(570 + 340 * boost, t, tc);
    this.whistleGain.gain.setTargetAtTime(boost > 0.03 ? level * boost * 0.09 : 0, t, tc);
  }
  setSurface({ speed = 0, slip = 0, grounded = true } = {}) {
    if (!this.ctx || !this.rumbleBand) return;
    const t = this.ctx.currentTime, tc = 0.07;
    const sp = Math.min(speed / 24, 1.4);
    const g = (v) => grounded ? v : 0;
    this.rumbleBand.g.gain.setTargetAtTime(g(0.13 * Math.pow(sp, 1.2)), t, tc);
    this.treadBand.g.gain.setTargetAtTime(g(0.11 * Math.pow(sp, 1.5)), t, tc);
    this.treadBand.f.frequency.setTargetAtTime(720 + speed * 12, t, tc);
    this.slipBand.f.frequency.setTargetAtTime(430 + speed * 26, t, tc); // resonant slip band tracks speed
    this.slipBand.g.gain.setTargetAtTime(g(slip * 0.16), t, tc);
  }
  setStems({ engine = 1, surface = 1, sfx = 1 } = {}) {
    this.stemGains = { engine, surface, sfx };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.engineBus) this.engineBus.gain.setTargetAtTime(engine, t, 0.05);
    if (this.surfaceBus) this.surfaceBus.gain.setTargetAtTime(surface, t, 0.05);
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(0.9 * sfx, t, 0.05);
  }
  _mode(at, freq, tau, peak) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(Math.max(peak, 0.0001), at);
    g.gain.setTargetAtTime(0.0001, at, Math.max(tau * 0.35, 0.004));
    o.connect(g); g.connect(this.sfxGain);
    o.start(at); o.stop(at + tau * 6 + 0.05);
  }
  // Modal impact (road.hpp impact): body/chassis/contact resonances + noise edge.
  impact(weight = 1, { metal = false, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, W = weight;
    const modes = metal
      ? [[106, 0.022, 0.49], [337, 0.017, 0.28], [1230, 0.009, 0.13]]
      : [[73, 0.022, 0.49], [184, 0.017, 0.28], [670, 0.009, 0.13]];
    for (const [f, tau, g] of modes) this._mode(t, f, tau, g * W * 0.55);
    const burst = (type, freq, q, peak, tau) => {
      const src = this.ctx.createBufferSource(); src.buffer = this._noiseBuffer();
      const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(peak, t); g.gain.setTargetAtTime(0.0001, t, tau);
      src.connect(fl); fl.connect(g); g.connect(this.sfxGain);
      src.start(t, Math.random() * 1.2, 0.3); src.stop(t + 0.3);
    };
    burst('lowpass', metal ? 4600 : 1800, 0.7, 0.65 * W * 0.5, 0.012);
    burst('bandpass', 930, 0.71, 0.3 * W * 0.5, 0.02);
  }
  // Rear-axle delay for a 1.9 m wheelbase at speed m/s (78 ms at ~24 m/s).
  static rumbleDelay(speedMs) { return Math.max(0.045, Math.min(0.11, 1.9 / Math.max(speedMs, 1))); }
  // Eight rumble bars: front impacts 24 ms apart, rear axle 1.9m/speed later
  // (road.hpp: f.impact(at+k*.024,...); f.impact(at+.078,...)).
  rumbleStrip(strength = 1, speedMs = 12) {
    if (!this.ctx || this.muted) return;
    const rear = GameAudio.rumbleDelay(speedMs);
    for (let k = 0; k < 8; k++) {
      this.impact(strength * (0.72 + (k % 3) * 0.11), { delay: k * 0.024 });
      this.impact(strength * (0.55 + (k % 2) * 0.1), { delay: k * 0.024 + rear });
    }
  }
  // Tire bite/screech (road.hpp bite): descending whistle + band noise + chatter AM.
  screech(intensity = 1) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime, dur = 0.43, I = Math.max(0, Math.min(1.4, intensity));
    const chatter = ctx.createGain(); chatter.gain.value = 0.8; chatter.connect(this.sfxGain);
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 37.8;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.22;
    lfo.connect(lfoG); lfoG.connect(chatter.gain);
    const layer = (build) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(1, t + 0.012);
      g.gain.setTargetAtTime(0.0001, t + 0.19, 0.09);
      g.connect(chatter);
      build(g);
    };
    const noiseLayer = (freq, q, peak) => layer((g) => {
      const src = this._loopNoise();
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const lg = ctx.createGain(); lg.gain.value = peak;
      src.connect(f); f.connect(lg); lg.connect(g);
      src.start(t, Math.random()); src.stop(t + dur + 0.05);
    });
    noiseLayer(1720, 0.72, 0.5 * I);
    noiseLayer(2910, 1.18, 0.24 * I);
    const whistle = (mult, peak) => layer((g) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(1620 * mult, t);
      o.frequency.exponentialRampToValueAtTime(1180 * mult, t + 0.36);
      const og = ctx.createGain(); og.gain.value = peak;
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dur + 0.05);
    });
    whistle(1, 0.14 * I);
    whistle(2.03, 0.045 * I);
    lfo.start(t); lfo.stop(t + dur + 0.05);
  }
  // --- music: 16-step atmospheric sci-fi sequencer
  // mood 0 Sunstone / 1 Nocturne / 2 Lumen Sky / 3 Boss-Warden / 4 Flight-Slingshot
  startMusic(mood) {
    if (!this.ctx) return;
    this.mood = mood; this.step = 0; this.nextStepTime = this.ctx.currentTime + 0.06;
    if (this.playing) return;
    if (this.musicTimer) { clearTimeout(this.musicTimer); this.musicTimer = null; }
    this.playing = true;
    const tick = () => {
      if (!this.playing) return;
      const bpm = this.mood === 4 ? 132 : this.mood === 3 ? 124 : this.mood === 1 ? 104 : 114;
      const spb = 60 / bpm / 4; // 16th-note grid
      while (this.nextStepTime < this.ctx.currentTime + 0.18) {
        this._scheduleStep(this.step, this.nextStepTime, spb);
        this.nextStepTime += spb; this.step = (this.step + 1) % 64;
      }
      this.musicTimer = setTimeout(tick, 40);
    };
    tick();
  }
  setMood(m) { this.mood = m; }
  stopMusic() {
    this.playing = false;
    if (this.musicTimer) { clearTimeout(this.musicTimer); this.musicTimer = null; }
  }
  _note(freq, t, dur, type, vol, dest) {
    if (!this.ctx) return;
    const safeType = type === 'square' ? 'triangle' : type;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = safeType; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(t); o.stop(t + dur + 0.03);
  }
  _synth(freq, t, dur, type, vol, { cutoff = 1800, cutoffEnd = null, q = 1.0, attack = 0.025, detune = 0, dest = null } = {}) {
    if (!this.ctx) return;
    const safeType = type === 'square' ? 'triangle' : type;
    const o = this.ctx.createOscillator();
    o.type = safeType;
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.setValueAtTime(detune, t);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(cutoff, t);
    if (cutoffEnd != null) f.frequency.exponentialRampToValueAtTime(Math.max(40, cutoffEnd), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0003, t + dur);
    o.connect(f); f.connect(g); g.connect(dest || this.musicGain);
    o.start(t); o.stop(t + dur + 0.04);
  }
  _windBed(t, dur, vol, freq = 520, sweepTo = 320, q = 1.6) {
    if (!this.ctx) return;
    const src = this._loopNoise();
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, sweepTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0002, t + dur);
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(t, Math.random() * 1.2); src.stop(t + dur + 0.05);
  }
  _musicPerc(t, dur, freq, type, vol, q = 1.2) {
    if (!this.ctx) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(fl); fl.connect(g); g.connect(this.musicGain);
    src.start(t); src.stop(t + dur + 0.02);
  }
  _scheduleStep(step, t, spb = 60 / 116 / 4) {
    if (!this.ctx) return;
    const mood = this.mood;
    const inten = this._intensity;
    const bar = Math.floor(step / 16), s16 = step % 16;
    const barDur = spb * 16;
    // Adaptive vertical combat layer: subtle pulse & brighter off-beat shimmer when engaged.
    if (inten > 0.35 && s16 % 4 === 2) {
      this._musicPerc(t, 0.026, 4600 + inten * 1800, 'highpass', 0.018 + inten * 0.032, 1.1);
    }
    if (inten > 0.65 && (s16 === 0 || s16 === 8)) {
      this._synth(65.41, t, 0.11, 'sine', 0.09 * inten, { cutoff: 210, attack: 0.005 });
    }

    if (mood === 0) {
      // Mood 0 — Sunstone: warm canyon wind + warm brass swells + steady sub-bass
      const root = [110, 98, 87.31, 98][bar % 4]; // A2 G2 F2 G2
      if (s16 === 0) {
        this._windBed(t, barDur * 0.95, 0.032, 560, 340, 1.8);
        // Warm brass fifth pad (detuned lowpassed sawtooth)
        for (const [mult, det] of [[1, -6], [1, 6], [1.498, -4], [2, 5]]) {
          this._synth(root * 2 * mult, t, barDur * 0.92, 'sawtooth', 0.018, {
            cutoff: 420, cutoffEnd: 980, attack: 0.28, detune: det, q: 0.9,
          });
        }
      }
      if (s16 % 4 === 0 || s16 === 14) {
        const f = root * (s16 === 14 ? 1.498 : 1);
        this._synth(f, t, spb * 3.2, 'triangle', 0.19, { cutoff: 420, cutoffEnd: 180, attack: 0.018 });
        this._synth(f * 0.5, t, spb * 3.0, 'sine', 0.15, { cutoff: 220, attack: 0.02 });
      }
      if (s16 === 6 || s16 === 12) {
        const scale = [1.498, 1.782, 2, 2.245];
        const f = root * 2 * scale[(bar + (s16 === 12 ? 2 : 0)) % scale.length];
        this._synth(f, t, spb * 3.5, 'sine', 0.045, { cutoff: 1400, attack: 0.03 });
      }
      if (s16 % 8 === 4) this._musicPerc(t, 0.04, 3400, 'bandpass', 0.025, 1.6);
    } else if (mood === 1) {
      // Mood 1 — Nocturne: tense minimalist pulse + deep sub-bass drone
      const root = [98, 92.5, 82.41, 87.31][bar % 4]; // G2 F#2 E2 F2
      if (s16 === 0) {
        this._synth(root * 0.5, t, barDur * 0.96, 'sine', 0.22, { cutoff: 190, attack: 0.09 });
        this._synth(root, t, barDur * 0.94, 'triangle', 0.09, { cutoff: 280, cutoffEnd: 170, attack: 0.14 });
        this._windBed(t, barDur * 0.9, 0.018, 320, 210, 2.2);
      }
      if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 10 || s16 === 12) {
        const mult = s16 === 10 ? 1.189 : s16 === 6 ? 1.498 : 1;
        this._synth(root * 2 * mult, t, spb * 1.8, 'triangle', 0.085, { cutoff: 760, cutoffEnd: 240, attack: 0.012, q: 1.8 });
      }
      if (s16 === 8) {
        this._synth(root * 3 * 1.059, t, spb * 5.0, 'sine', 0.032, { cutoff: 1100, attack: 0.08 });
      }
      if (s16 % 8 === 4) this._musicPerc(t, 0.025, 4800, 'bandpass', 0.03, 2.4);
    } else if (mood === 2) {
      // Mood 2 — Lumen Sky: crystalline synth pulse + airy Lydian pads
      const root = [130.81, 146.83, 110, 123.47][bar % 4]; // C3 D3 A2 B2
      if (s16 === 0) {
        for (const [mult, det] of [[1, -4], [1.26, 4], [1.498, -3], [1.888, 5]]) {
          this._synth(root * 2 * mult, t, barDur * 0.95, 'triangle', 0.026, {
            cutoff: 1350, cutoffEnd: 780, attack: 0.22, detune: det,
          });
        }
        this._synth(root * 0.5, t, barDur * 0.9, 'sine', 0.16, { cutoff: 220, attack: 0.06 });
      }
      if (s16 % 4 === 0) {
        this._synth(root, t, spb * 2.6, 'triangle', 0.12, { cutoff: 520, cutoffEnd: 220, attack: 0.015 });
      }
      if (s16 % 2 === 1) {
        const crystal = [2, 2.52, 2.996, 3.776, 4, 2.996];
        const f = root * crystal[(step + bar * 2) % crystal.length];
        this._synth(f, t, spb * 2.2, 'sine', 0.042, { cutoff: 3200, attack: 0.008 });
        this._synth(f * 2, t, spb * 1.4, 'triangle', 0.014, { cutoff: 3800, attack: 0.006 });
      }
      if (s16 % 4 === 2) this._musicPerc(t, 0.028, 7600, 'highpass', 0.024, 0.8);
    } else if (mood === 3) {
      // Mood 3 — Boss / Warden: dread sub-bass + industrial brass hits
      const root = [73.42, 73.42, 77.78, 65.41][bar % 4]; // D2 D2 Eb2 C2
      if (s16 === 0) {
        this._synth(root * 0.5, t, barDur * 0.96, 'sine', 0.26, { cutoff: 160, attack: 0.04 });
      }
      if (s16 % 2 === 0) {
        const f = root * (s16 === 14 ? 1.059 : 1);
        this._synth(f, t, spb * 1.7, 'sawtooth', 0.15, { cutoff: 640, cutoffEnd: 210, attack: 0.01, q: 1.5 });
      }
      if (s16 === 0 || s16 === 6 || s16 === 10) {
        for (const [mult, det] of [[1, -8], [1, 8], [1.498, 0]]) {
          this._synth(root * 2 * mult, t, spb * 3.8, 'sawtooth', 0.042, {
            cutoff: 1850, cutoffEnd: 340, attack: 0.018, detune: det, q: 1.6,
          });
        }
      }
      if (s16 % 4 === 0) {
        this._synth(92, t, 0.09, 'sine', 0.2, { cutoff: 260, attack: 0.004 });
      }
      if (s16 % 4 === 2) this._musicPerc(t, 0.036, 5200, 'highpass', 0.065, 1.4);
    } else {
      // Mood 4 — Flight / Slingshot: soaring harmonic pads + driving synthwave bass
      const root = [110, 130.81, 146.83, 98][bar % 4]; // A2 C3 D3 G2
      if (s16 === 0) {
        for (const [mult, det] of [[1, -6], [1.498, 5], [2, -4], [2.245, 6]]) {
          this._synth(root * 2 * mult, t, barDur * 0.94, 'sawtooth', 0.022, {
            cutoff: 620, cutoffEnd: 1950, attack: 0.22, detune: det, q: 0.9,
          });
        }
      }
      if (s16 % 2 === 0 || s16 === 11 || s16 === 15) {
        const f = root * (s16 === 14 || s16 === 15 ? 1.498 : 1);
        this._synth(f, t, spb * 1.5, 'sawtooth', 0.13, { cutoff: 1050, cutoffEnd: 260, attack: 0.008, q: 1.4 });
        this._synth(f * 0.5, t, spb * 1.4, 'sine', 0.14, { cutoff: 180, attack: 0.008 });
      }
      if (s16 % 2 === 1) {
        const scale = [2, 2.378, 2.996, 3.564, 4, 2.996];
        const f = root * scale[(step * 3 + bar) % scale.length];
        this._synth(f, t, spb * 1.8, 'triangle', 0.036, { cutoff: 2600, cutoffEnd: 1100, attack: 0.008 });
      }
      if (s16 % 4 === 0) this._synth(96, t, 0.08, 'sine', 0.16, { cutoff: 240, attack: 0.004 });
      if (s16 % 4 === 2) this._musicPerc(t, 0.03, 7000, 'highpass', 0.045, 0.9);
    }
  }
}
