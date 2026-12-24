/**
 * Sons synthétisés (aucun fichier) : bruitages, et ambiance de fond (vent, crépitement du feu, oiseaux).
 * Le navigateur n'autorise le son qu'après un premier geste : tout démarre au premier toucher.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
export let muted = localStorage.getItem('ages-mute') === '1';
export function setMuted(m: boolean) {
  muted = m; localStorage.setItem('ages-mute', m ? '1' : '0');
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.1);
}
function ac() {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return null; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
/** Pour la musique : le contexte et la sortie générale. */
export const audio = () => ({ a: ac(), out: master });
function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf: AudioBuffer | null = null;
function whiteNoise(a: AudioContext) {
  if (!noiseBuf) { const n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  return noiseBuf;
}
function noise(dur: number, vol: number, freq: number, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = whiteNoise(a); f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!); src.start(t, Math.random()); src.stop(t + dur + 0.02);
}
export const sfx = {
  harvest: (kind: string) => { if (kind === 'bois') noise(0.09, 0.5, 900); else if (kind === 'pierre' || kind === 'silex') { noise(0.06, 0.5, 2400); tone(900, 500, 0.05, 'square', 0.03); } else noise(0.07, 0.35, 3000); },
  place: () => { noise(0.08, 0.4, 500); tone(180, 120, 0.12, 'triangle', 0.12); },
  path: () => noise(0.04, 0.15, 1200),
  remove: () => { tone(300, 120, 0.15, 'sawtooth', 0.05); },
  built: () => { noise(0.05, 0.25, 700); tone(260, 390, 0.1, 'triangle', 0.06); },
  chop: () => { noise(0.06, 0.4, 700); noise(0.05, 0.3, 600, 0.12); },
  upgrade: () => { tone(330, 330, 0.1, 'triangle', 0.1); tone(440, 440, 0.1, 'triangle', 0.1, 0.09); tone(660, 660, 0.18, 'triangle', 0.1, 0.18); },
  stage: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 0.35, 'triangle', 0.09, i * 0.12)); },
  discover: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.4, 'sine', 0.08, i * 0.14)); },
  deliver: () => { tone(500, 800, 0.12, 'sine', 0.08); },
  click: () => tone(700, 600, 0.03, 'square', 0.02),
  alarm: () => { [0, 0.22, 0.44].forEach(t => tone(520, 390, 0.18, 'sawtooth', 0.045, t)); },
  shoot: (k: number) => { if (k === 0) noise(0.03, 0.09, 1900); else if (k === 1) noise(0.12, 0.08, 500); else if (k === 2) tone(1400, 500, 0.09, 'sine', 0.025); else if (k === 3) { noise(0.06, 0.1, 3200); tone(900, 200, 0.07, 'sawtooth', 0.015); } else { noise(0.16, 0.3, 240); tone(120, 50, 0.2, 'sine', 0.09); } },
  deny: () => tone(160, 110, 0.12, 'square', 0.04),
};

// ------------------------------------------------------------------------------------------------ ambiance
let amb: { wind: GainNode; fire: number; rain: GainNode } | null = null;
let fireLevel = 0;
/** Démarre l'ambiance (au premier geste). */
export function startAmbience() {
  const a = ac(); if (!a || amb) return;
  // vent : bruit filtré très bas, dont le volume ondule lentement
  const src = a.createBufferSource(); src.buffer = whiteNoise(a); src.loop = true;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 0.6;
  const wind = a.createGain(); wind.gain.value = 0.025;
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.018; lfo.connect(lg).connect(wind.gain); lfo.start();
  const lfo2 = a.createOscillator(), lg2 = a.createGain(); lfo2.frequency.value = 0.11; lg2.gain.value = 140; lfo2.connect(lg2).connect(f.frequency); lfo2.start();
  src.connect(f).connect(wind).connect(master!); src.start();
  // pluie : le même bruit, plus clair, muet tant qu'il ne pleut pas
  const rf = a.createBiquadFilter(), rain = a.createGain(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = 0.4; rain.gain.value = 0; src.connect(rf).connect(rain).connect(master!);
  amb = { wind, fire: 0, rain };
  // crépitements et oiseaux, au hasard
  const crackle = () => { if (!muted && fireLevel > 0.02 && document.visibilityState === 'visible') { const n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) noise(0.02 + Math.random() * 0.03, 0.12 * fireLevel, 1800 + Math.random() * 2500, k * 0.05); } setTimeout(crackle, 120 + Math.random() * 500); };
  const bird = () => {
    if (!muted && document.visibilityState === 'visible') {
      const f0 = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) tone(f0, f0 * (0.8 + Math.random() * 0.5), 0.07 + Math.random() * 0.05, 'sine', 0.012, k * (0.1 + Math.random() * 0.08));
    }
    setTimeout(bird, 5000 + Math.random() * 14000);
  };
  setTimeout(crackle, 500); setTimeout(bird, 3000);
}
/** Le bruit de la pluie suit l'averse. */
export function sfxRain(level: number) { if (amb) { const v = level * 0.03; if (Math.abs(amb.rain.gain.value - v) > 0.0008) amb.rain.gain.value = v; } }
/** Le feu s'entend plus ou moins selon qu'on regarde le camp de près. */
export function setFire(level: number) { fireLevel = Math.max(0, Math.min(1, level)); }
