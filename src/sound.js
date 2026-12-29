/**
 * Lightweight Web Audio API synthesizer for electrical & UI sound effects.
 * Zero external audio files required.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12 }) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFlip(connected) {
    this.unlock();
    this.playTone({
      freq: connected ? 520 : 320,
      endFreq: connected ? 880 : 210,
      duration: 0.11,
      type: "triangle",
      gain: 0.14,
    });
  }

  playSurgeWarning() {
    this.unlock();
    this.playTone({ freq: 280, endFreq: 240, duration: 0.18, type: "sawtooth", gain: 0.06 });
  }

  playSurgeActive() {
    this.unlock();
    this.playTone({ freq: 140, endFreq: 95, duration: 0.25, type: "sawtooth", gain: 0.09 });
  }

  playLevelComplete() {
    this.unlock();
    this.playTone({ freq: 440, endFreq: 660, duration: 0.18, type: "triangle", gain: 0.14 });
    setTimeout(() => {
      this.playTone({ freq: 660, endFreq: 880, duration: 0.24, type: "triangle", gain: 0.14 });
    }, 120);
  }

  playGameOver() {
    this.unlock();
    this.playTone({ freq: 240, endFreq: 70, duration: 0.35, type: "sawtooth", gain: 0.14 });
  }
}
