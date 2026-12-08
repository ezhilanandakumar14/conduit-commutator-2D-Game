/**
 * AudioManager: Handles Web Audio API procedural industrial soundscapes and SFX,
 * with independent Master, Music, and SFX controls persisted in settings.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicRunning = false;
    this.musicNodes = [];
    this.lastStepTime = 0;
    this.lastShadowWarnTime = 0;

    this.settings = {
      soundEnabled: true,
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.7,
      sfxVolume: 0.85,
    };
  }

  applySettings(settings) {
    Object.assign(this.settings, settings);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const master = this.settings.soundEnabled ? 1 : 0;
    const mVol = master * (this.settings.musicEnabled ? this.settings.musicVolume : 0);
    const sVol = master * (this.settings.sfxEnabled ? this.settings.sfxVolume : 0);
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(mVol * 0.35, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.03);
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicRunning) {
      this.startAmbientMusic();
    }
  }

  startAmbientMusic() {
    if (!this.ctx || this.musicRunning) return;
    this.musicRunning = true;
    const now = this.ctx.currentTime;

    // Deep industrial substation drone + modulated harmonic pulse
    const freqs = [55, 82.5, 110, 164.81];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = idx % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(f, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(220 + idx * 80, now);

      gain.gain.setValueAtTime(idx === 0 ? 0.24 : 0.1 / (idx + 1), now);

      // Slow LFO breathing on filter cutoff for mysterious atmosphere
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(0.12 + idx * 0.07, now);
      lfoGain.gain.setValueAtTime(75, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
      this.musicNodes.push(osc, lfo);
    });
  }

  _canPlaySfx() {
    return this.ctx && this.settings.soundEnabled && this.settings.sfxEnabled;
  }

  playTone(freqStart, freqEnd, duration, type = "sine", vol = 0.28) {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, filterFreq = 900, vol = 0.22) {
    if (!this._canPlaySfx()) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.value = vol;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();
  }

  playClick() {
    this.unlock();
    this.playTone(980, 520, 0.06, "triangle", 0.22);
    this.playTone(1760, 1100, 0.04, "sine", 0.12);
  }

  playSelect() {
    this.unlock();
    this.playTone(440, 660, 0.1, "triangle", 0.24);
    setTimeout(() => this.playTone(660, 880, 0.12, "sine", 0.2), 55);
  }

  playStep() {
    if (!this._canPlaySfx()) return;
    const now = performance.now();
    if (now - this.lastStepTime < 220) return;
    this.lastStepTime = now;
    this.playNoise(0.045, 420, 0.12);
    this.playTone(130, 75, 0.045, "sine", 0.08);
  }

  playJump() {
    this.playTone(180, 390, 0.14, "triangle", 0.18);
  }

  playFlip() {
    this.playTone(340, 760, 0.08, "sawtooth", 0.22);
    this.playNoise(0.05, 1600, 0.18);
  }

  playCollect() {
    this.playTone(587.33, 880, 0.09, "sine", 0.24);
    setTimeout(() => this.playTone(880, 1174.66, 0.14, "triangle", 0.2), 55);
  }

  playSwitch() {
    this.playNoise(0.07, 1200, 0.22);
    this.playTone(260, 520, 0.16, "triangle", 0.26);
    setTimeout(() => this.playTone(520, 780, 0.2, "sine", 0.22), 70);
  }

  playConnect() {
    this.playTone(392, 587.33, 0.16, "triangle", 0.28);
    setTimeout(() => this.playTone(587.33, 783.99, 0.24, "sine", 0.24), 70);
    setTimeout(() => this.playNoise(0.14, 2400, 0.14), 40);
  }

  playCurrentPulse() {
    this.playTone(220, 224, 0.1, "sine", 0.07);
  }

  playSurge() {
    this.playNoise(0.32, 1300, 0.28);
    this.playTone(160, 90, 0.28, "sawtooth", 0.22);
  }

  playDamage() {
    this.playNoise(0.28, 850, 0.36);
    this.playTone(240, 68, 0.28, "sawtooth", 0.35);
  }

  playShadowWarning() {
    const now = performance.now();
    if (now - this.lastShadowWarnTime < 1400) return;
    this.lastShadowWarnTime = now;
    this.playTone(110, 78, 0.35, "sawtooth", 0.18);
    setTimeout(() => this.playTone(95, 72, 0.35, "triangle", 0.16), 180);
  }

  playVictory() {
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.38, "triangle", 0.24), i * 110);
    });
  }

  playGameOver() {
    const notes = [260, 210, 165, 110];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 0.9, 0.28, "sawtooth", 0.24), i * 130);
    });
  }
}
