(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordleSound = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let audioCtx = null;
  let muted = false;

  function getContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTone({ freq, endFreq, duration = 0.08, type = 'sine', gain = 0.07, delay = 0 }) {
    const ctx = getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(gain, now + 0.008);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio synthesis failures cleanly
    }
  }

  // Crisp tactile ceramic & arcade chimes
  function playKey() {
    playTone({ freq: 680, endFreq: 520, duration: 0.036, type: 'triangle', gain: 0.04 });
  }

  function playChip() {
    playTone({ freq: 1180, endFreq: 1760, duration: 0.048, type: 'sine', gain: 0.05 });
    playTone({ freq: 2350, endFreq: 2090, duration: 0.055, type: 'triangle', gain: 0.03, delay: 0.026 });
  }

  function playHint() {
    playTone({ freq: 880, endFreq: 1320, duration: 0.1, type: 'sine', gain: 0.055 });
    playTone({ freq: 1320, endFreq: 1760, duration: 0.14, type: 'triangle', gain: 0.04, delay: 0.06 });
  }

  // Escalating pitch across a row — inspired by Balatro's reward juice
  function playFlip(status, stepIndex = 0) {
    const semitones = Math.max(0, Math.min(8, Number(stepIndex) || 0));
    const factor = Math.pow(2, semitones / 12);

    if (status === 'correct') {
      playTone({ freq: 660 * factor, endFreq: 990 * factor, duration: 0.14, type: 'sine', gain: 0.072 });
      playTone({ freq: 1320 * factor, duration: 0.12, type: 'triangle', gain: 0.036, delay: 0.045 });
    } else if (status === 'present') {
      playTone({ freq: 480 * factor, endFreq: 580 * factor, duration: 0.11, type: 'triangle', gain: 0.055 });
    } else {
      playTone({ freq: 225, endFreq: 160, duration: 0.072, type: 'sine', gain: 0.038 });
    }
  }

  function playWin(streak = 1) {
    const lift = Math.min(5, Math.max(0, (Number(streak) || 1) - 1));
    const factor = Math.pow(2, lift / 12);
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98, 1760];
    notes.forEach((freq, idx) => {
      playTone({
        freq: freq * factor,
        duration: idx === notes.length - 1 ? 0.42 : 0.13,
        type: idx % 2 === 0 ? 'sine' : 'triangle',
        gain: 0.075,
        delay: idx * 0.065,
      });
    });
  }

  function playLose() {
    playTone({ freq: 329.63, endFreq: 277.18, duration: 0.2, type: 'triangle', gain: 0.05 });
    playTone({ freq: 261.63, endFreq: 196.0, duration: 0.32, type: 'triangle', gain: 0.05, delay: 0.16 });
  }

  function playError() {
    playTone({ freq: 185, endFreq: 130, duration: 0.1, type: 'square', gain: 0.035 });
    playTone({ freq: 155, endFreq: 105, duration: 0.11, type: 'square', gain: 0.03, delay: 0.065 });
  }

  function setMuted(value) {
    muted = Boolean(value);
  }

  function isMuted() {
    return muted;
  }

  return {
    playKey,
    playChip,
    playHint,
    playFlip,
    playWin,
    playLose,
    playError,
    setMuted,
    isMuted,
  };
}));
