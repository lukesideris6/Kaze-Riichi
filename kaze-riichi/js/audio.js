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
  }
  play(type = 'felt', vol = 0.65) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.buffers[type]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[type];
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(0);
  }
}
const audioEngine = new SoundEngine();
