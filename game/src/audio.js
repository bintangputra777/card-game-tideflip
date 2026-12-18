// WebAudio synth: no audio files, everything is oscillators + noise envelopes.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol = 0.12, delay = 0, low = 400, high = 2400) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.setValueAtTime(low, t);
  f.frequency.exponentialRampToValueAtTime(high, t + dur);
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  click:  () => tone(660, 0.07, 'triangle', 0.10),
  select: () => { tone(520, 0.08, 'triangle', 0.12); tone(780, 0.09, 'triangle', 0.10, null, 0.05); },
  play:   () => { noise(0.16, 0.14, 0, 500, 1800); tone(330, 0.14, 'triangle', 0.14, 440); },
  flip:   () => { noise(0.45, 0.16, 0, 300, 3200); tone(240, 0.45, 'sine', 0.14, 720); tone(720, 0.4, 'sine', 0.10, 240, 0.08); },
  hit:    () => { tone(140, 0.16, 'square', 0.10, 70); noise(0.12, 0.10, 0, 200, 900); },
  heroHit:() => { tone(110, 0.3, 'sawtooth', 0.13, 55); noise(0.25, 0.14, 0, 150, 700); },
  die:    () => tone(420, 0.3, 'triangle', 0.12, 90),
  heal:   () => { tone(523, 0.16, 'sine', 0.12); tone(659, 0.16, 'sine', 0.12, null, 0.1); tone(784, 0.24, 'sine', 0.12, null, 0.2); },
  draw:   () => noise(0.12, 0.08, 0, 900, 2600),
  error:  () => tone(180, 0.16, 'square', 0.09, 140),
  turn:   () => { tone(440, 0.12, 'triangle', 0.12); tone(587, 0.16, 'triangle', 0.12, null, 0.1); },
  win:    () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.15, null, i * 0.13)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.17)),
  upgrade:() => [659, 880, 1174].forEach((f, i) => tone(f, 0.22, 'sine', 0.14, null, i * 0.09)),
};
