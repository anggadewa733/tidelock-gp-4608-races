// Original WebAudio bleeps, synthesized live: countdown, pickup,
// boost whoosh, splash, spin and the tide gate bell. No samples,
// no network; the context only starts after a user gesture.

let ctx = null;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}

function noise(dur, gain = 0.1, freq = 900) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}

export const sfx = {
  count: () => tone(440, 0.16, 'square', 0.07),
  go: () => tone(880, 0.4, 'square', 0.09),
  pickup: () => { tone(990, 0.1, 'sine', 0.1); tone(1480, 0.14, 'sine', 0.08); },
  boost: () => noise(0.45, 0.14, 1400),
  splash: () => noise(0.5, 0.16, 600),
  spin: () => tone(700, 0.5, 'sawtooth', 0.06, 160),
  shield: () => tone(620, 0.2, 'triangle', 0.1, 930),
  tideBell: () => { tone(523, 0.5, 'sine', 0.12); tone(784, 0.7, 'sine', 0.09); },
  finish: () => [523, 659, 784, 1047].forEach((f, i) =>
    setTimeout(() => tone(f, 0.35, 'triangle', 0.11), i * 130)),
};
