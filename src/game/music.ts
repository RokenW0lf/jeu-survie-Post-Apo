/**
 * Musique générée (aucun fichier) : des nappes lentes et quelques notes au hasard d'une gamme, qui changent de couleur avec
 * l'âge (os et tambours à la préhistoire, cordes au Moyen Âge, machines ensuite). Très douce, coupée dans le menu.
 */
import { audio, muted } from './sfx';
export let musicOn = (() => { try { return localStorage.getItem('ages-music') !== '0'; } catch { return true; } })();
export function setMusic(on: boolean) { musicOn = on; try { localStorage.setItem('ages-music', on ? '1' : '0'); } catch { /* rien */ } }
// gammes (demi-tons depuis la fondamentale), fondamentale, timbres et tempo par âge
const AGES: { root: number; scale: number[]; pad: OscillatorType; lead: OscillatorType; beat: number; drum: number }[] = [
  { root: 110, scale: [0, 3, 5, 7, 10], pad: 'sine', lead: 'sine', beat: 1.1, drum: 1 },       // préhistoire
  { root: 123.5, scale: [0, 3, 5, 7, 10], pad: 'sine', lead: 'triangle', beat: 1.0, drum: 0.8 }, // bronze
  { root: 130.8, scale: [0, 2, 3, 7, 9], pad: 'triangle', lead: 'triangle', beat: 1.0, drum: 0.6 },
  { root: 146.8, scale: [0, 2, 5, 7, 9], pad: 'triangle', lead: 'triangle', beat: 0.95, drum: 0.3 }, // empires
  { root: 146.8, scale: [0, 2, 3, 5, 7, 9, 10], pad: 'triangle', lead: 'triangle', beat: 0.9, drum: 0.2 }, // Moyen Âge (dorien)
  { root: 130.8, scale: [0, 2, 4, 7, 9, 11], pad: 'triangle', lead: 'sine', beat: 0.85, drum: 0 },
  { root: 110, scale: [0, 2, 3, 5, 7, 8, 11], pad: 'sawtooth', lead: 'triangle', beat: 0.8, drum: 0.6 }, // vapeur
  { root: 98, scale: [0, 3, 5, 6, 7, 10], pad: 'sawtooth', lead: 'triangle', beat: 0.75, drum: 0.7 },   // pétrole (blues)
  { root: 116.5, scale: [0, 2, 4, 6, 7, 9, 11], pad: 'sawtooth', lead: 'sine', beat: 0.7, drum: 0.3 },  // électricité (lydien)
  { root: 103.8, scale: [0, 2, 4, 6, 8, 10], pad: 'sine', lead: 'sine', beat: 0.8, drum: 0.2 },        // atome (gamme par tons, rétro-futur)
  { root: 110, scale: [0, 2, 3, 7, 8, 11], pad: 'triangle', lead: 'sine', beat: 1.0, drum: 0.15 },    // arcanes (harpe lente)
  { root: 130.8, scale: [0, 2, 4, 7, 9], pad: 'sine', lead: 'square', beat: 0.55, drum: 0.45 },       // numérique (petites notes de puce)
  { root: 92.5, scale: [0, 1, 3, 5, 7, 8, 10], pad: 'sawtooth', lead: 'sawtooth', beat: 0.65, drum: 0.7 }, // ère néo (néons, basses)
  { root: 73.4, scale: [0, 2, 4, 7, 11], pad: 'sine', lead: 'sine', beat: 1.4, drum: 0 },              // espace (très lent, très vaste)
  { root: 82.4, scale: [0, 2, 4, 6, 7, 9, 11], pad: 'triangle', lead: 'triangle', beat: 1.1, drum: 0.25 }, // planètes (lydien, étrange et doux)
  { root: 98, scale: [0, 2, 4, 7, 9, 11], pad: 'triangle', lead: 'sine', beat: 0.9, drum: 0.35 },        // étoiles (large et doré)
  { root: 61.7, scale: [0, 3, 5, 7, 10], pad: 'sawtooth', lead: 'triangle', beat: 1, drum: 0.55 },        // galaxie (voyage)
  { root: 77.8, scale: [0, 2, 4, 6, 8, 10], pad: 'sine', lead: 'square', beat: 0.75, drum: 0.15 },        // impossible (gamme par tons : plus de haut ni de bas)
  { root: 130.8, scale: [0, 2, 4, 7, 9], pad: 'triangle', lead: 'triangle', beat: 1.2, drum: 0.2 },       // Genèse (la gamme du tout premier feu)
];
/** Les autres mondes ont leur musique (leur gamme passe avant celle de l'âge) ; `fight` : Selve attaque. */
const WORLDS_M: Record<string, typeof AGES[number]> = {
  orbite: { root: 73.4, scale: [0, 2, 4, 7, 11], pad: 'sine', lead: 'sine', beat: 1.5, drum: 0 },
  cendre: { root: 65.4, scale: [0, 1, 4, 5, 7, 8, 11], pad: 'sawtooth', lead: 'triangle', beat: 0.95, drum: 0.6 },
  givre: { root: 146.8, scale: [0, 2, 3, 7, 9], pad: 'sine', lead: 'sine', beat: 1.35, drum: 0 },
  foudre: { root: 92.5, scale: [0, 3, 5, 6, 10], pad: 'sawtooth', lead: 'square', beat: 0.7, drum: 0.5 },
  verdance: { root: 130.8, scale: [0, 2, 4, 6, 7, 9], pad: 'triangle', lead: 'sine', beat: 1.05, drum: 0.1 },
  selve: { root: 82.4, scale: [0, 1, 3, 5, 7, 8], pad: 'triangle', lead: 'triangle', beat: 1.1, drum: 0.4 },
  combat: { root: 82.4, scale: [0, 1, 3, 6, 7], pad: 'sawtooth', lead: 'sawtooth', beat: 0.48, drum: 1 },
};
let world = '', fight = false;
export function setWorldMood(w: string | undefined, f: boolean) { world = w || ''; fight = f; }
let started = false, age = 0, night = 0, last = 2;
export function setMood(project: number, n: number) { age = Math.min(AGES.length - 1, project); night = n; }
export function startMusic() {
  if (started) return; started = true;
  const loop = () => { const m = fight ? WORLDS_M.combat : WORLDS_M[world] || AGES[age], bar = m.beat * 8; if (musicOn && !muted && document.visibilityState === 'visible') playBar(m); setTimeout(loop, bar * 1000); };
  setTimeout(loop, 2500);
}
function playBar(m: typeof AGES[number]) {
  const { a, out } = audio(); if (!a || !out) return;
  const t0 = a.currentTime + 0.05, bar = m.beat * 8, f = (deg: number, oct = 0) => { const n = m.scale.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n; return m.root * Math.pow(2, (m.scale[i] + 12 * (o + oct)) / 12); };
  // nappe : trois notes de la gamme, à travers un filtre ; plus sourde la nuit
  const deg = [0, 3, 4, 2, 5][Math.floor(Math.random() * 5)], filt = a.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = (m.pad === 'sawtooth' ? 520 : 900) * (1 - night * 0.4); filt.connect(out);
  for (const d of [deg, deg + 2, deg + 4]) {
    const o = a.createOscillator(), g = a.createGain(); o.type = m.pad; o.frequency.value = f(d); o.detune.value = (Math.random() - 0.5) * 10;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(m.pad === 'sawtooth' ? 0.009 : 0.016, t0 + bar * 0.35); g.gain.linearRampToValueAtTime(0.0001, t0 + bar * 1.25);
    o.connect(g).connect(filt); o.start(t0); o.stop(t0 + bar * 1.3);
  }
  // mélodie clairsemée : on se déplace par petits pas, avec des silences
  for (let k = 0; k < 8; k++) {
    if (Math.random() < 0.5 + night * 0.2) continue;
    last = Math.max(-1, Math.min(9, last + Math.round((Math.random() - 0.5) * 4)));
    const t = t0 + k * m.beat + (Math.random() - 0.5) * 0.03, o = a.createOscillator(), g = a.createGain(), len = m.beat * (1 + Math.random() * 1.6);
    o.type = m.lead; o.frequency.value = f(last, 1); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.022, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
  }
  // un tambour lointain (ou le battement d'une machine)
  if (Math.random() < m.drum) for (const k of [0, 3, 4, 7]) { const t = t0 + k * m.beat, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(k % 4 ? 0.022 : 0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(out); o.start(t); o.stop(t + 0.32); }
}
