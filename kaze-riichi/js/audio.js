// -------------------------------------------------------------------------
// 2. LOW-LATENCY WEBAUDIO CLACK SYNTHESIZER
// -------------------------------------------------------------------------
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.enabled = true;
  }
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const sr = this.ctx.sampleRate;

    // Damped Felt Impact Buffer
    const fLen = Math.floor(sr * 0.085);
    const fBuf = this.ctx.createBuffer(1, fLen, sr);
    const fData = fBuf.getChannelData(0);
    for (let i = 0; i < fLen; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 58);
      const body = Math.sin(2 * Math.PI * 165 * t * Math.exp(-t * 18)) * 0.65;
      const snap = Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 140) * 0.25;
      const cloth = (Math.random() * 2 - 1) * Math.exp(-t * 95) * 0.18;
      fData[i] = (body + snap + cloth) * env;
    }
    this.buffers.felt = fBuf;

    // Resin Clack Buffer
    const cLen = Math.floor(sr * 0.05);
    const cBuf = this.ctx.createBuffer(1, cLen, sr);
    const cData = cBuf.getChannelData(0);
    for (let i = 0; i < cLen; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 115);
      const m1 = Math.sin(2 * Math.PI * 2380 * t) * 0.45;
      const m2 = Math.sin(2 * Math.PI * 4120 * t) * 0.32;
      const tr = (Math.random() * 2 - 1) * Math.exp(-t * 250) * 0.25;
      cData[i] = (m1 + m2 + tr) * env;
    }
    this.buffers.clack = cBuf;

    // Smooth, warm wind-rush + gentle sub-thump (~0.68s, no harsh static/highs)
    const wLen = Math.floor(sr * 0.68);
    const wBuf = this.ctx.createBuffer(1, wLen, sr);
    const wData = wBuf.getChannelData(0);
    let lp1 = 0, lp2 = 0, lp3 = 0, bp1 = 0, bp2 = 0;
    for (let i = 0; i < wLen; i++) {
      const t = i / sr;
      const p = i / wLen;
      const white = Math.random() * 2 - 1;

      // Cascade lowpass filters for silky velvet wind (cuts all ear-piercing static)
      const windCutHz = 180 + 500 * Math.pow(Math.sin(Math.min(1, p * 1.05) * Math.PI), 0.9);
      const a = Math.min(0.32, (2 * Math.PI * windCutHz) / sr);
      lp1 += a * (white - lp1);
      lp2 += a * (lp1 - lp2);
      lp3 += a * (lp2 - lp3);

      // Gentle resonant air body around 220Hz -> 480Hz -> 160Hz
      const bpCut = Math.min(0.28, (2 * Math.PI * (190 + 290 * Math.sin(p * Math.PI))) / sr);
      bp1 += bpCut * (lp2 - bp1);
      bp2 += bpCut * (bp1 - bp2);
      const windEnv = Math.sin(Math.PI * Math.pow(p, 0.72)) * Math.exp(-t * 1.55);
      const wind = (lp3 * 1.6 + (bp1 - bp2) * 1.9) * windEnv;

      // Gentle rounded sub-bass swell (no sharp crack or clipping)
      const subAttack = Math.min(1, t / 0.025);
      const subPhase = 2 * Math.PI * (42 * t + (53 / 11) * (1 - Math.exp(-t * 11)));
      const sub = Math.sin(subPhase) * subAttack * Math.exp(-t * 5.2) * 0.28;

      wData[i] = Math.max(-0.45, Math.min(0.45, wind * 0.55 + sub));
    }
    this.buffers.whoosh = wBuf;

    // Crisp Hanko Stamp Impact Slap (~0.14s)
    const stLen = Math.floor(sr * 0.14);
    const stBuf = this.ctx.createBuffer(1, stLen, sr);
    const stData = stBuf.getChannelData(0);
    for (let i = 0; i < stLen; i++) {
      const t = i / sr;
      const punch = Math.sin(2 * Math.PI * (190 * Math.exp(-t * 28) + 52) * t) * Math.exp(-t * 36) * 0.78;
      const paper = (Math.random() * 2 - 1) * Math.exp(-t * 125) * 0.55;
      const snap = Math.sin(2 * Math.PI * 1120 * t) * Math.exp(-t * 95) * 0.28;
      stData[i] = Math.max(-1, Math.min(1, punch + paper + snap));
    }
    this.buffers.stamp = stBuf;

    // Deep Keynote Meld-Group Slam Thud (~0.32s)
    const mtLen = Math.floor(sr * 0.32);
    const mtBuf = this.ctx.createBuffer(1, mtLen, sr);
    const mtData = mtBuf.getChannelData(0);
    for (let i = 0; i < mtLen; i++) {
      const t = i / sr;
      const subPhase = 2 * Math.PI * (38 * t + (88 / 22) * (1 - Math.exp(-t * 22)));
      const sub = Math.sin(subPhase) * Math.exp(-t * 11.5) * 0.92;
      const wood = Math.sin(2 * Math.PI * 185 * t * Math.exp(-t * 12)) * Math.exp(-t * 26) * 0.42;
      const dust = (Math.random() * 2 - 1) * Math.exp(-t * 38) * 0.24;
      mtData[i] = Math.tanh((sub + wood + dust) * 1.45);
    }
    this.buffers.meldThud = mtBuf;

    // Smaller Crystal Riichi Stick Console Thud (~0.15s)
    const rsLen = Math.floor(sr * 0.15);
    const rsBuf = this.ctx.createBuffer(1, rsLen, sr);
    const rsData = rsBuf.getChannelData(0);
    for (let i = 0; i < rsLen; i++) {
      const t = i / sr;
      const tap = Math.sin(2 * Math.PI * (155 * Math.exp(-t * 30) + 68) * t) * Math.exp(-t * 34) * 0.52;
      const glass1 = Math.sin(2 * Math.PI * 1680 * t) * Math.exp(-t * 48) * 0.24;
      const glass2 = Math.sin(2 * Math.PI * 2920 * t) * Math.exp(-t * 62) * 0.16;
      const tick = (Math.random() * 2 - 1) * Math.exp(-t * 180) * 0.18;
      rsData[i] = Math.max(-1, Math.min(1, tap + glass1 + glass2 + tick));
    }
    this.buffers.stickThud = rsBuf;

    // Dramatic Metallic Flash / Refraction Shimmer for Big Moments (~0.68s)
    const shLen = Math.floor(sr * 0.68);
    const shBuf = this.ctx.createBuffer(1, shLen, sr);
    const shData = shBuf.getChannelData(0);
    const freqs = [587.33, 880, 1174.66, 1760, 2349.32, 3135.96];
    for (let i = 0; i < shLen; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.018);
      let s = 0;
      for (let f = 0; f < freqs.length; f++) {
        const w = 1 / (1 + f * 0.45);
        const det = 1 + (f % 2 === 0 ? 0.004 : -0.004);
        s += (Math.sin(2 * Math.PI * freqs[f] * t) + 0.35 * Math.sin(2 * Math.PI * freqs[f] * det * t)) * w * Math.exp(-t * (4.2 + f * 1.1));
      }
      const sparkle = (Math.random() * 2 - 1) * Math.exp(-t * 18) * Math.sin(2 * Math.PI * 4200 * t) * 0.16;
      shData[i] = Math.max(-1, Math.min(1, (s * 0.24 + sparkle) * attack));
    }
    this.buffers.shimmer = shBuf;
  }
  play(type = 'felt', vol = 0.65) {
    if (!this.enabled || document.hidden) return;
    this.init();
    if (!this.ctx || !this.buffers[type]) return;
    if (this.ctx.state !== 'running') {
      this.ctx.resume();
      return; // Drop sounds while suspended so they never queue up and burst on click
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[type];
    const fixedPitch = type === 'meldThud' || type === 'stickThud' || type === 'shimmer';
    src.playbackRate.value = fixedPitch ? (0.985 + Math.random() * 0.03) : (0.96 + Math.random() * 0.08);
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(0);
  }
}
const audioEngine = new SoundEngine();

// Unlock AudioContext on first user gesture
['pointerdown', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => {
    audioEngine.init();
    if (audioEngine.ctx && audioEngine.ctx.state === 'suspended') {
      audioEngine.ctx.resume();
    }
  }, { once: true });
});
