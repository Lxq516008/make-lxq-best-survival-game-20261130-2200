// Every sound is synthesised with Web Audio on the spot: no files, no network. The context only
// starts after the first key or click, as browsers require.

let ctx = null;
let master = null;
let rainNoise = null;
let rainGain = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  startRainBed();
}

function tone(freq, dur, type = 'square', vol = 0.3, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const gn = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gn.gain.setValueAtTime(vol, t);
  gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(gn).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, cutoff) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const gn = ctx.createGain();
  gn.gain.value = vol;
  src.connect(f).connect(gn).connect(master);
  src.start(t);
}

function startRainBed() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  rainNoise = ctx.createBufferSource();
  rainNoise.buffer = buf;
  rainNoise.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1200;
  rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  rainNoise.connect(f).connect(rainGain).connect(master);
  rainNoise.start();
}

export function setRainLevel(level) {
  if (rainGain) rainGain.gain.setTargetAtTime(level * 0.18, ctx.currentTime, 0.5);
}

export const sfx = {
  swing: () => noiseBurst(0.08, 0.15, 2500),
  chopWood: () => { tone(180, 0.08, 'triangle', 0.35, -60); noiseBurst(0.05, 0.2, 900); },
  chipStone: () => { tone(900, 0.05, 'square', 0.12, -300); noiseBurst(0.04, 0.2, 4000); },
  rustle: () => noiseBurst(0.12, 0.18, 1800),
  pickup: () => { tone(660, 0.07, 'sine', 0.25); setTimeout(() => tone(990, 0.09, 'sine', 0.22), 60); },
  craft: () => { tone(440, 0.08, 'triangle', 0.3); setTimeout(() => tone(660, 0.08, 'triangle', 0.3), 70); setTimeout(() => tone(880, 0.14, 'triangle', 0.3), 140); },
  place: () => { tone(120, 0.15, 'sine', 0.4, -40); noiseBurst(0.1, 0.2, 600); },
  hit: () => { tone(220, 0.1, 'sawtooth', 0.2, -120); noiseBurst(0.06, 0.25, 1500); },
  hurt: () => { tone(160, 0.25, 'sawtooth', 0.3, -90); },
  eat: () => { noiseBurst(0.06, 0.2, 1200); setTimeout(() => noiseBurst(0.06, 0.2, 1000), 110); },
  stoke: () => { noiseBurst(0.3, 0.25, 700); tone(90, 0.2, 'sine', 0.2); },
  shriek: () => tone(1400, 0.35, 'sawtooth', 0.08, -900),
  thunder: () => { noiseBurst(1.6, 0.6, 220); },
  nightfall: () => { tone(220, 0.8, 'sine', 0.2, -110); setTimeout(() => tone(165, 1.1, 'sine', 0.2, -60), 400); },
  dawn: () => { tone(523, 0.3, 'sine', 0.2); setTimeout(() => tone(659, 0.3, 'sine', 0.2), 200); setTimeout(() => tone(784, 0.6, 'sine', 0.2), 400); },
  death: () => { tone(300, 1.2, 'triangle', 0.3, -250); },
};
