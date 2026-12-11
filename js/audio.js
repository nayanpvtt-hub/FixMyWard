/**
 * FixMyWard HTML5 Web Audio API Synthesizer (Slide 8 & 10)
 * Generates clean UI audio cues without external MP3 dependencies.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  isEnabled() {
    return localStorage.getItem("fixmyward_sound") !== "off";
  }

  toggle() {
    const next = this.isEnabled() ? "off" : "on";
    localStorage.setItem("fixmyward_sound", next);
    if (next === "on") this.playClick();
    return next === "on";
  }

  _ensureCtx() {
    if (!this.isEnabled()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, startOffset, duration, type = "sine", gainVal = 0.08) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSubmit() {
    // Pleasant ascending triad (C5 - E5 - G5)
    this._tone(523.25, 0, 0.14, "triangle", 0.09);
    this._tone(659.25, 0.09, 0.14, "triangle", 0.09);
    this._tone(783.99, 0.18, 0.24, "triangle", 0.1);
  }

  playDuplicateWarning() {
    // Two-note attention chime (A4 - F4)
    this._tone(440, 0, 0.15, "sine", 0.08);
    this._tone(349.23, 0.14, 0.22, "sine", 0.08);
  }

  playStatusUpdate() {
    // Crisp confirmation chime (D5 - A5)
    this._tone(587.33, 0, 0.12, "sine", 0.07);
    this._tone(880.0, 0.1, 0.2, "sine", 0.08);
  }

  playResolved() {
    // Full resolution chord
    this._tone(523.25, 0, 0.16, "triangle", 0.08);
    this._tone(659.25, 0.07, 0.16, "triangle", 0.08);
    this._tone(783.99, 0.14, 0.18, "triangle", 0.08);
    this._tone(1046.5, 0.21, 0.3, "triangle", 0.09);
  }

  playClick() {
    this._tone(680, 0, 0.05, "sine", 0.04);
  }
}

export const soundEngine = new SoundEngine();
