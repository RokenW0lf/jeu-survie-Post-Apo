/**
 * L'essaim de Dyson (âge des étoiles) : des voiles lancées sur cinq orbites autour du soleil. Les orbites proches donnent
 * plus par voile, mais font de l'ombre à toutes celles qui sont derrière : avec peu de voiles on se serre contre
 * l'étoile, avec beaucoup on s'en éloigne. La lumière recueillie se partage entre trois usages, en dix parts.
 */
export interface Dyson { r: number[]; tgt: number; part: [number, number, number] }
export const RINGS = [
  { name: 'Braise', cap: 300, give: 10 }, { name: 'Forge', cap: 600, give: 7 }, { name: 'Foyer', cap: 1200, give: 5 },
  { name: 'Veilleuse', cap: 2400, give: 3.6 }, { name: 'Rive', cap: 4800, give: 2.6 },
];
/** Les trois usages de la lumière. */
export const LUM = [
  { id: 'sol', name: 'Vers le sol', desc: 'Les Phares la changent en courant : 1 ☀ = 200 ⚡.' },
  { id: 'matiere', name: 'Vers les Collisionneurs', desc: 'Chacun veut 250 ☀ pour tourner à pleine vitesse, et jusqu\'à 500 pour aller deux fois plus vite.' },
  { id: 'ardeur', name: 'Vers la vallée', desc: 'Toutes les récoltes et tous les ateliers vont plus vite.' },
] as const;
export const newDyson = (): Dyson => ({ r: RINGS.map(() => 0), tgt: 0, part: [4, 4, 2] });
/** Part de lumière qui traverse une orbite (pleine, elle en arrête 60 %). */
const through = (d: Dyson, i: number) => 1 - 0.6 * d.r[i] / RINGS[i].cap;
/** Lumière reçue par chaque orbite, ombres comptées ; `full` : la Sphère achevée double tout. */
export function ringLight(d: Dyson, full: boolean) { let t = 1; return RINGS.map((r, i) => { const v = d.r[i] * r.give * t * (full ? 2 : 1); t *= through(d, i); return v; }); }
export const lightOf = (d: Dyson | undefined, full: boolean) => d ? ringLight(d, full).reduce((a, b) => a + b, 0) : 0;
export const sails = (d: Dyson) => d.r.reduce((a, b) => a + b, 0);
/** Ce que gagne la vallée (récolte et ateliers) : beaucoup au début, de moins en moins ensuite. */
export const ardor = (l: number) => Math.min(1.5, Math.sqrt(l) / 60);
/** Déplacer des voiles d'une orbite à sa voisine. */
export function shiftSails(d: Dyson, a: number, b: number, n: number) { if (b < 0 || b >= RINGS.length) return 0; const k = Math.min(n, d.r[a], RINGS[b].cap - d.r[b]); d.r[a] -= k; d.r[b] += k; return k; }
