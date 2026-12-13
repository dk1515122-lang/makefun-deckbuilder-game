// audio.js — synthesized sound: no audio files, just WebAudio oscillators
// and filtered noise. A low sea-wind bed under card snaps, harpoon thunks,
// bell tolls and the soft chime of a reward. Starts on first user gesture.

let ctx = null;
let master = null;
let muted = false;

/** Create the context lazily (browsers require a gesture first). */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startSeaBed();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

/** Looping filtered noise: wind and waves behind everything. */
function startSeaBed() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, freq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

/** Named sound effects the UI fires as combat events drain. */
export const sfx = {
  card() { noiseBurst(0.09, 0.16, 2400); tone(660, 0.07, 'triangle', 0.06, 880); },
  hit() { noiseBurst(0.14, 0.3, 700); tone(140, 0.16, 'sine', 0.3, 60); },
  bigHit() { noiseBurst(0.22, 0.4, 500); tone(90, 0.3, 'sine', 0.42, 40); },
  block() { tone(320, 0.12, 'square', 0.07, 240); noiseBurst(0.06, 0.1, 1800); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.14, 110); },
  sear() { noiseBurst(0.3, 0.14, 3200); },
  heal() { tone(523, 0.22, 'sine', 0.12); tone(784, 0.3, 'sine', 0.1, null, 0.09); },
  power() { tone(392, 0.3, 'triangle', 0.14); tone(587, 0.4, 'triangle', 0.12, null, 0.1); },
  bell() { tone(196, 1.1, 'sine', 0.22); tone(294, 0.9, 'sine', 0.1, null, 0.02); tone(392, 0.6, 'sine', 0.06, null, 0.04); },
  coin() { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.14, 'square', 0.05, null, 0.06); },
  reward() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, null, i * 0.09)); },
  death() { tone(330, 0.5, 'sawtooth', 0.1, 55); noiseBurst(0.4, 0.16, 400); },
  turn() { tone(440, 0.1, 'triangle', 0.07, 554); },
  click() { tone(880, 0.05, 'triangle', 0.05); },
  error() { tone(160, 0.14, 'square', 0.08, 120); },
};
