/* ST0MP procedural WebAudio. Small synth hits; no audio files. */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.28;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (_) { this.ctx = null; }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.28;
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone(freq0, freq1, dur, type = 'sine', gain = 0.5, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  noise(dur, gain = 0.3, freq = 900, q = 0.8, delay = 0) {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.35), t + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.03);
  }

  play(name, opts = {}) {
    if (!this.ctx) return;
    switch (name) {
      case 'stomp':
        this.tone(95, 28, 0.34, 'sine', 0.95);
        this.tone(150, 45, 0.16, 'triangle', 0.35);
        this.noise(0.24, 0.35, 260, 0.7);
        break;
      case 'sweep':
        this.noise(0.34, 0.35, 1400, 0.6);
        this.tone(240, 110, 0.22, 'sawtooth', 0.15);
        break;
      case 'roar':
        this.tone(150, 58, 0.78, 'sawtooth', 0.42);
        this.tone(84, 40, 0.82, 'square', 0.16);
        this.noise(0.72, 0.28, 420, 0.5);
        break;
      case 'rampage':
        this.tone(70, 160, 0.55, 'sawtooth', 0.32);
        this.tone(140, 420, 0.6, 'square', 0.12, 0.05);
        this.noise(0.7, 0.25, 700, 0.5);
        break;
      case 'hurt':
        this.tone(190, 60, 0.24, 'square', 0.35);
        this.noise(0.18, 0.35, 300, 0.9);
        break;
      case 'pop':
        this.tone(560 * (opts.pitch || 1), 240, 0.12, 'triangle', 0.24);
        break;
      case 'blood':
        this.tone(420, 660, 0.08, 'sine', 0.2);
        break;
      case 'brain':
        this.tone(680, 980, 0.1, 'triangle', 0.18);
        break;
      case 'snack':
        this.tone(420, 720, 0.11, 'sine', 0.26);
        this.tone(720, 940, 0.12, 'sine', 0.2, 0.09);
        break;
      case 'collapse':
        this.noise(0.52, 0.55, 180, 0.6);
        this.tone(72, 30, 0.48, 'sine', 0.55);
        break;
      case 'shell':
        this.tone(220, 90, 0.16, 'square', 0.12);
        break;
      case 'boom':
        this.noise(0.4, 0.45, 160, 0.6);
        this.tone(80, 30, 0.34, 'sine', 0.42);
        break;
      case 'explode':
        if (opts.boss) {
          this.noise(0.9, 0.65, 130, 0.6);
          this.tone(110, 24, 0.9, 'sine', 0.75);
          this.tone(60, 140, 0.5, 'sawtooth', 0.22, 0.1);
        } else {
          this.noise(0.3, 0.4, 380, 0.7);
          this.tone(200, 60, 0.26, 'sawtooth', 0.26);
        }
        break;
      case 'levelup':
        this.tone(330, 440, 0.16, 'triangle', 0.28);
        this.tone(440, 660, 0.2, 'triangle', 0.26, 0.12);
        break;
      case 'draft':
        this.tone(520, 780, 0.14, 'triangle', 0.24);
        break;
      case 'skip':
        this.tone(300, 220, 0.14, 'sine', 0.2);
        break;
      case 'click':
        this.tone(640, 520, 0.05, 'square', 0.12);
        break;
      case 'tier':
        this.tone(196, 196, 0.16, 'square', 0.16);
        this.tone(262, 262, 0.22, 'square', 0.18, 0.15);
        this.tone(330, 330, 0.28, 'square', 0.16, 0.31);
        break;
      case 'win':
        this.tone(262, 262, 0.2, 'triangle', 0.26);
        this.tone(330, 330, 0.2, 'triangle', 0.26, 0.16);
        this.tone(392, 392, 0.24, 'triangle', 0.26, 0.32);
        this.tone(523, 523, 0.5, 'triangle', 0.28, 0.48);
        break;
      case 'lose':
        this.tone(300, 180, 0.3, 'sawtooth', 0.24);
        this.tone(180, 70, 0.6, 'sine', 0.34, 0.22);
        break;
      default:
        break;
    }
  }
}
