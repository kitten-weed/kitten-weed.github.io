export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.initialized = false;
    this.muted = false;
    this.step = 0;
    this.timerId = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0.0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
      this.startLofiLoop();
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.initialized && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : 0.42, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  startLofiLoop() {
    if (this.timerId) return;
    // 78 BPM chill lo-fi Rhodes chord progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
    const chords = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [164.81, 196.00, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.00, 329.63], // Dm9
      [130.81, 164.81, 196.00, 246.94]  // Cmaj7
    ];
    const stepMs = 192; // 16th-note swing feel at ~78 BPM

    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const barStep = this.step % 16;
      const chordIdx = Math.floor(this.step / 16) % chords.length;

      // Warm Rhodes chord on beat 1 (step 0) and gentle anticipation on step 10
      if (barStep === 0 || barStep === 10) {
        const dur = barStep === 0 ? 1.85 : 0.9;
        const vel = barStep === 0 ? 0.095 : 0.055;
        chords[chordIdx].forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle';
          // Subtle warm tape detune
          osc.frequency.setValueAtTime(freq * (1 + (i - 1.5) * 0.0012), now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(920, now);
          filter.frequency.exponentialRampToValueAtTime(380, now + dur);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(vel, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + dur + 0.05);
        });
      }

      // Soft muted lo-fi kick on steps 0, 6, 10
      if (barStep === 0 || barStep === 6 || barStep === 10) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
      }

      // Soft rim/snare tap on steps 4 and 12
      if (barStep === 4 || barStep === 12) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      }

      this.step++;
    };

    this.timerId = setInterval(tick, stepMs);
  }

  playJump() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playGraze() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      gain.gain.setValueAtTime(0.08, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.15);
    });
  }

  playSplat() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.52);

    lfo.frequency.value = 24;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);

    osc.connect(gain);
    gain.connect(this.masterGain);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.56);
    osc.stop(now + 0.56);
  }
}
