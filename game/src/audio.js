// Procedural WebAudio SFX + synth music. No audio assets (keeps the APK lean).
export class GameAudio {
  constructor() {
    this.ctx = null; this.master = null; this.sfxGain = null; this.musicGain = null;
    this.volume = 0.8; this.musicVol = 0.5; this.muted = false;
    this.musicTimer = null; this.step = 0; this.nextStepTime = 0; this.mood = 0; this.playing = false;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.9; this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = this.musicVol; this.musicGain.connect(this.master);
    // gentle limiter-ish compressor so stacked explosions don't clip harshly
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 6;
    this.sfxGain.disconnect(); this.sfxGain.connect(this.comp); this.comp.connect(this.master);
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = this.muted ? 0 : v; }
  setMusicVolume(v) { this.musicVol = v; if (this.musicGain) this.musicGain.gain.value = v; }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : this.volume; }

  _osc(type, f0, f1, dur, vol, when = 0, dest) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  _noise(dur, vol, filterFreq, type = 'lowpass', when = 0, sweepTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t); src.stop(t + dur + 0.02);
  }
  sfx(name, opt = {}) {
    if (!this.ctx || this.muted) return;
    const v = opt.v ?? 1;
    switch (name) {
      case 'shoot': this._osc('square', 880 + Math.random() * 120, 220, 0.09, 0.12 * v); this._osc('sawtooth', 1500, 500, 0.05, 0.05 * v); break;
      case 'enemyShoot': this._osc('sawtooth', 420, 140, 0.12, 0.07 * v); break;
      case 'hit': this._noise(0.05, 0.12 * v, 3200, 'highpass'); this._osc('square', 900, 700, 0.04, 0.06 * v); break;
      case 'kill': this._noise(0.28, 0.3 * v, 2400, 'lowpass', 0, 180); this._osc('sine', 220, 40, 0.28, 0.35 * v); break;
      case 'explosion': this._noise(0.6, 0.55 * v, 3000, 'lowpass', 0, 90); this._osc('sine', 160, 32, 0.55, 0.6 * v); this._noise(0.18, 0.2 * v, 6000, 'highpass'); break;
      case 'heavy': this._osc('sawtooth', 180, 1600, 0.35, 0.1 * v); break;
      case 'heavyFire': this._osc('sine', 300, 60, 0.3, 0.5 * v); this._noise(0.25, 0.3 * v, 1800, 'lowpass', 0, 200); break;
      case 'melee': this._noise(0.12, 0.22 * v, 1200, 'bandpass'); this._osc('triangle', 500, 900, 0.1, 0.12 * v); break;
      case 'jump': this._noise(0.14, 0.1 * v, 900, 'bandpass', 0, 2400); break;
      case 'jet': this._noise(0.22, 0.16 * v, 500, 'bandpass', 0, 1800); break;
      case 'dash': this._noise(0.2, 0.18 * v, 700, 'bandpass', 0, 3200); break;
      case 'land': this._noise(0.08, 0.14 * v, 400); break;
      case 'hurt': this._osc('sawtooth', 200, 90, 0.16, 0.28 * v); this._noise(0.1, 0.15 * v, 800); break;
      case 'pickup': [660, 880, 1320].forEach((f, i) => this._osc('sine', f, f, 0.12, 0.12 * v, i * 0.05)); break;
      case 'credit': this._osc('sine', 1240, 1560, 0.07, 0.08 * v); break;
      case 'lock': this._osc('square', 1560, 1560, 0.05, 0.08 * v); break;
      case 'ui': this._osc('square', 700, 700, 0.05, 0.07 * v); break;
      case 'uiBack': this._osc('square', 440, 380, 0.06, 0.07 * v); break;
      case 'wave': [523, 659, 784].forEach((f, i) => this._osc('triangle', f, f, 0.22, 0.14 * v, i * 0.09)); break;
      case 'boss': [98, 98, 147, 98].forEach((f, i) => this._osc('sawtooth', f, f * 0.97, 0.3, 0.2 * v, i * 0.16)); break;
      case 'slam': this._osc('sine', 120, 30, 0.4, 0.55 * v); this._noise(0.3, 0.3 * v, 600, 'lowpass', 0, 100); break;
      case 'victory': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this._osc('triangle', f, f, 0.3, 0.16 * v, i * 0.13)); break;
      case 'defeat': [392, 349, 311, 261].forEach((f, i) => this._osc('triangle', f, f, 0.35, 0.15 * v, i * 0.16)); break;
      case 'overheat': this._osc('square', 300, 120, 0.25, 0.14 * v); break;
      case 'step': this._noise(0.04, 0.05 * v, 500); break;
    }
  }
  // --- music: 16-step sequencer, mood 0 sunstone / 1 nocturne / 2 lumen, boss=3
  startMusic(mood) {
    if (!this.ctx) return;
    this.mood = mood; this.step = 0; this.nextStepTime = this.ctx.currentTime + 0.06;
    if (this.playing) return;
    this.playing = true;
    const tick = () => {
      if (!this.playing) return;
      const spb = 60 / 116 / 4; // 16ths @116bpm
      while (this.nextStepTime < this.ctx.currentTime + 0.18) {
        this._scheduleStep(this.step, this.nextStepTime);
        this.nextStepTime += spb; this.step = (this.step + 1) % 64;
      }
      this.musicTimer = setTimeout(tick, 40);
    };
    tick();
  }
  setMood(m) { this.mood = m; }
  stopMusic() { this.playing = false; if (this.musicTimer) clearTimeout(this.musicTimer); }
  _note(freq, t, dur, type, vol, dest) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(t); o.stop(t + dur + 0.03);
  }
  _scheduleStep(step, t) {
    const roots = [110, 87.3, 98, 130.8];           // A2 F2 G2 C3 (per bar)
    const moods = this.mood;
    const bar = Math.floor(step / 16), s16 = step % 16;
    const bassRoot = moods === 3 ? 73.4 : roots[bar % 4] * (moods === 1 ? 0.89 : 1);
    const when = Math.max(0, t - this.ctx.currentTime);
    // bass pulse on 8ths
    if (s16 % 2 === 0) {
      const f = bassRoot * (s16 === 14 ? 1.5 : 1);
      this._note(f, t, 0.22, 'triangle', moods === 3 ? 0.30 : 0.22);
    }
    // pad chord at bar start (long, quiet)
    if (s16 === 0) {
      const third = moods === 1 ? 1.189 : 1.26, fifth = 1.498;
      [1, third, fifth].forEach((m) => this._note(bassRoot * 2 * m, t, 60 / 116 * 4, 'sawtooth', 0.028));
    }
    // arp sparkle on off-16ths, mood-dependent density
    const arpOn = moods === 2 || moods === 3 ? s16 % 2 === 1 : s16 % 4 === 3;
    if (arpOn) {
      const scale = [1, 1.26, 1.5, 2, 2.52, 3];
      const f = bassRoot * 4 * scale[(step * 3 + bar) % scale.length];
      this._note(f, t, 0.14, 'square', moods === 3 ? 0.05 : 0.035);
    }
    // tiny hat
    if (s16 % 4 === 2 && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.03);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
      const g = this.ctx.createGain(); g.gain.value = moods === 3 ? 0.10 : 0.05;
      src.connect(hp); hp.connect(g); g.connect(this.musicGain);
      src.start(t);
    }
    void when;
  }
}
