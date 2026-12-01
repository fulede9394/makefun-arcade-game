// Synthesized WebAudio sounds only: no audio files, no network. The context
// is created lazily on the first user gesture, so the title screen stays silent.
export function createCourierAudio() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context === null) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, duration, wave, gainValue, delay = 0) {
    if (muted) return;
    const ctx = ensureContext();
    if (ctx === null) return;
    const startAt = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(freqStart, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), startAt + duration);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  function noiseBurst(duration, gainValue) {
    if (muted) return;
    const ctx = ensureContext();
    if (ctx === null) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone(base, base * 1.5, 0.12, 'sine', 0.16);
      tone(base * 2, base * 2.4, 0.1, 'triangle', 0.07, 0.05);
    },
    nearMiss() { tone(900, 1600, 0.16, 'sine', 0.1); },
    risky() { tone(660, 990, 0.1, 'square', 0.06); },
    hit() { noiseBurst(0.35, 0.22); tone(220, 40, 0.4, 'sawtooth', 0.14); },
    waveClear() {
      tone(523, 523, 0.12, 'triangle', 0.12);
      tone(659, 659, 0.12, 'triangle', 0.12, 0.1);
      tone(784, 784, 0.22, 'triangle', 0.12, 0.2);
    },
    launch() { tone(330, 660, 0.25, 'triangle', 0.12); },
    gameOver() {
      tone(392, 392, 0.2, 'triangle', 0.12);
      tone(311, 311, 0.2, 'triangle', 0.12, 0.18);
      tone(233, 180, 0.5, 'triangle', 0.12, 0.36);
    },
  };
}
