// audio.js — all sound is synthesized with WebAudio oscillators, so the game
// ships no audio files and makes no network request. Everything is guarded:
// if the browser blocks audio, the game plays silent instead of crashing.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  unlock() {
    try {
      if (!this.context) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        this.context = new Ctor();
      }
      if (this.context.state === 'suspended') void this.context.resume();
    } catch {
      this.context = null;
    }
  }

  blip(freqStart, freqEnd, seconds, type, volume) {
    if (this.muted || !this.context) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(this.context.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  shoot() {
    this.blip(720, 240, 0.08, 'square', 0.05);
  }

  explosion(big) {
    this.blip(big ? 160 : 240, 40, big ? 0.35 : 0.18, 'sawtooth', 0.12);
  }

  pickup() {
    this.blip(880, 1320, 0.12, 'sine', 0.1);
  }

  hurt() {
    this.blip(220, 55, 0.3, 'sawtooth', 0.16);
  }

  waveHorn() {
    this.blip(196, 392, 0.4, 'triangle', 0.12);
  }

  powerup() {
    this.blip(523, 1046, 0.25, 'triangle', 0.1);
  }

  gameOver() {
    this.blip(392, 65, 0.9, 'sawtooth', 0.14);
  }
}
