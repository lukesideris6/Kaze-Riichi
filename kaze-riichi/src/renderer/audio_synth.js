/**
 * KAZE // RIICHI CLUB — Low-Latency Web Audio API Tactile Sound Engine
 * Preloads uncompressed AudioBuffers for authentic urea-resin tile clacks and felt impacts.
 * Triggered on the exact impact frame of draw, sort, and discard spring tweens.
 */

export class TileAudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = {
      feltImpact: null,
      tileClack: null,
      riichiStick: null
    };
    this.enabled = true;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.preloadBuffers();
  }

  preloadBuffers() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;

    // 1. Tile hitting soft felt mat (Damped low-mid thud + cloth brush)
    const feltLen = Math.floor(sr * 0.085);
    const feltBuf = this.ctx.createBuffer(1, feltLen, sr);
    const feltData = feltBuf.getChannelData(0);
    for (let i = 0; i < feltLen; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 58);
      const body = Math.sin(2 * Math.PI * 165 * t * Math.exp(-t * 18)) * 0.65;
      const snap = Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 140) * 0.25;
      const cloth = (Math.random() * 2 - 1) * Math.exp(-t * 95) * 0.18;
      feltData[i] = (body + snap + cloth) * env;
    }
    this.buffers.feltImpact = feltBuf;

    // 2. Urea-resin tile clicking against adjacent tile (Sharp dual-mode acrylic resonance)
    const clackLen = Math.floor(sr * 0.055);
    const clackBuf = this.ctx.createBuffer(1, clackLen, sr);
    const clackData = clackBuf.getChannelData(0);
    for (let i = 0; i < clackLen; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 110);
      const mode1 = Math.sin(2 * Math.PI * 2380 * t) * 0.5;
      const mode2 = Math.sin(2 * Math.PI * 4120 * t) * 0.35;
      const transient = (Math.random() * 2 - 1) * Math.exp(-t * 260) * 0.3;
      clackData[i] = (mode1 + mode2 + transient) * env;
    }
    this.buffers.tileClack = clackBuf;

    // 3. Riichi declaration bone stick drop
    const stickLen = Math.floor(sr * 0.14);
    const stickBuf = this.ctx.createBuffer(1, stickLen, sr);
    const stickData = stickBuf.getChannelData(0);
    for (let i = 0; i < stickLen; i++) {
      const t = i / sr;
      const b1 = Math.sin(2 * Math.PI * 1920 * t) * Math.exp(-t * 80) * 0.45;
      const b2 = t > 0.045 ? Math.sin(2 * Math.PI * 2150 * (t - 0.045)) * Math.exp(-(t - 0.045) * 95) * 0.32 : 0;
      stickData[i] = b1 + b2;
    }
    this.buffers.riichiStick = stickBuf;
  }

  play(type = 'feltImpact', gainValue = 0.7) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.buffers[type]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[type];
    // Subtle pitch micro-variation for organic physical realism
    src.playbackRate.value = 0.97 + Math.random() * 0.06;

    const gain = this.ctx.createGain();
    gain.gain.value = gainValue;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
  }
}
