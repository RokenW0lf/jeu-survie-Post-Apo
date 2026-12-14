/** Petits sons synthétisés (pas de fichiers) : récolte, pose, amélioration, étape franchie. */
let ctx: AudioContext | null = null;
export let muted = localStorage.getItem('ages-mute') === '1';
export function setMuted(m: boolean) { muted = m; localStorage.setItem('ages-mute', m ? '1' : '0'); }
function ac() { if (!ctx) { try { ctx = new AudioContext(); } catch { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur: number, vol: number, freq: number) {
  if (muted) return; const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
}
export const sfx = {
  harvest: (kind: string) => { if (kind === 'bois') noise(0.09, 0.5, 900); else if (kind === 'pierre' || kind === 'silex') { noise(0.06, 0.5, 2400); tone(900, 500, 0.05, 'square', 0.03); } else noise(0.07, 0.35, 3000); },
  place: () => { noise(0.08, 0.4, 500); tone(180, 120, 0.12, 'triangle', 0.12); },
  path: () => noise(0.04, 0.15, 1200),
  remove: () => { tone(300, 120, 0.15, 'sawtooth', 0.05); },
  upgrade: () => { tone(330, 330, 0.1, 'triangle', 0.1); tone(440, 440, 0.1, 'triangle', 0.1, 0.09); tone(660, 660, 0.18, 'triangle', 0.1, 0.18); },
  stage: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f, 0.35, 'triangle', 0.09, i * 0.12)); },
  deliver: () => { tone(500, 800, 0.12, 'sine', 0.08); },
  deny: () => tone(160, 110, 0.12, 'square', 0.04),
};
