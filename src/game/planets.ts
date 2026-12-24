/**
 * Les colonies (âge des planètes) : quatre mondes, chacun sur sa petite grille, chacun avec SA règle. Des convois partent du
 * camp avec ce que la colonie demande, et rapportent ce qu'elle produit. Le relief vient de la graine de la partie.
 */
import { hash2 } from './rng';
import type { Cost, ItemId, TechId } from './data';
export const PW = 10, PH = 7;
export type PlanetId = 'cendre' | 'givre' | 'foudre' | 'verdance';
export type PMId = 'base' | 'foreuse' | 'source' | 'garde' | 'soute' | 'dome';
export interface PMod { t: PMId; x: number; y: number; w: number; paid?: 1; p?: number; a?: number } // a : âge (Verdance : ce qui vit grandit)
export interface Convoy { t: number; load: Cost; back?: 1 }
export interface Colony { m: PMod[]; st: Cost; cv: Convoy[]; ships: number; fire?: number }
export interface PlanetDef {
  id: PlanetId; name: string; gives: ItemId; trip: number; tech: TechId; story: string; rule: string;
  /** Noms des modules qui changent d'un monde à l'autre. */
  src: [string, string]; gar: [string, string]; colors: string[]; // sol, sol clair, gisement, danger
}
export const PLANETS: Record<PlanetId, PlanetDef> = {
  cendre: { id: 'cendre', name: 'Cendre', gives: 'iridium', trip: 40, tech: 'cendre', story: 'Un monde qui n\'a jamais fini de cuire. Le ciel est rouge, le sol craque.', rule: 'La lave nourrit : une foreuse donne 50 % de plus par case de lave collée. Mais collée à 2 laves ou plus, elle fond, sauf avec un Bouclier contre elle.', src: ['Puits de magma', 'À coller à la lave : 8 d\'énergie par case de lave voisine.'], gar: ['Bouclier thermique', 'Protège de la lave tous les modules collés à lui.'], colors: ['#4a3430', '#6a4a40', '#c8d0e0', '#ff7a30'] },
  givre: { id: 'givre', name: 'Givre', gives: 'helium3', trip: 60, tech: 'givre', story: 'Une bille blanche où le vent n\'a personne à qui parler.', rule: 'Tout gèle : un module ne marche qu\'à 2 cases au plus d\'un Foyer. Chaque foyer brûle 1 deutérium toutes les 20 s.', src: ['Panneaux polaires', '14 d\'énergie, partout : le soleil ne se couche jamais au pôle.'], gar: ['Foyer', 'Garde au chaud tout ce qui est à 2 cases de lui. Brûle du deutérium.'], colors: ['#a8c0d8', '#d8e8f4', '#80f0ff', '#3a5a88'] },
  foudre: { id: 'foudre', name: 'Foudre', gives: 'eclair', trip: 80, tech: 'foudremonde', story: 'Un orage qui dure depuis deux milliards d\'années. Personne n\'y dort.', rule: 'Les paratonnerres se volent les éclairs : 24 d\'énergie, moins 8 par autre paratonnerre à 2 cases ou moins. Et ce qui les touche grille : deux fois plus lent, sauf avec une Cage collée.', src: ['Paratonnerre', '24 d\'énergie, moins 8 par autre paratonnerre à 2 cases.'], gar: ['Cage d\'orichalque', 'Les modules collés à elle ne craignent plus la foudre.'], colors: ['#3a3a5a', '#54547a', '#fff080', '#1e1e38'] },
  verdance: { id: 'verdance', name: 'Verdance', gives: 'biogel', trip: 100, tech: 'verdance', story: 'Tout y pousse, même ce qu\'on pose. Les murs ont des bourgeons au matin.', rule: 'Tout est vivant : une foreuse part lentement et grandit jusqu\'à trois fois sa vitesse en 10 minutes. Mais ce qui attend sur place pourrit (la moitié en 3 minutes), sauf 150 par Glacière.', src: ['Arbre-pile', '10 d\'énergie, et 4 de plus par autre arbre-pile collé : ils mêlent leurs racines.'], gar: ['Glacière', 'Garde 150 biogels sans qu\'ils pourrissent.'], colors: ['#3a6a3a', '#5a9a4a', '#ff90d0', '#1e4a5a'] },
};
export const PLANET_IDS = Object.keys(PLANETS) as PlanetId[];
export const PMODS: Record<PMId, { name: string; desc: string; cost: Cost; work: number; uses?: number }> = {
  base: { name: 'Avant-poste', desc: 'Là où le premier convoi s\'est posé. Donne 12 d\'énergie.', cost: { alliagez: 60, androide: 6, beton: 400 }, work: 20 },
  foreuse: { name: 'Foreuse', desc: 'À poser sur un gisement (10 d\'énergie).', cost: { alliagez: 30, robot: 10, supra: 20 }, work: 20, uses: 10 },
  source: { name: '', desc: '', cost: { alu: 80, supra: 20, puce: 20 }, work: 14 },
  garde: { name: '', desc: '', cost: { orichalque: 60, nanotube: 40, cristalpur: 6 }, work: 14 },
  soute: { name: 'Hangar', desc: '+300 de place sur place.', cost: { nanotube: 60, alu: 60 }, work: 12 },
  dome: { name: 'Dôme habité', desc: 'Des familles qui ont choisi un autre ciel : 4 000 villageois (6 d\'énergie).', cost: { verre: 600, alliagez: 80, holo: 60, elixir: 40 }, work: 40, uses: 6 },
};
export const PMOD_IDS = Object.keys(PMODS) as PMId[];
export const pmName = (p: PlanetId, t: PMId) => t === 'source' ? PLANETS[p].src[0] : t === 'garde' ? PLANETS[p].gar[0] : PMODS[t].name;
export const pmDesc = (p: PlanetId, t: PMId) => t === 'source' ? PLANETS[p].src[1] : t === 'garde' ? PLANETS[p].gar[1] : t === 'foreuse' ? `À poser sur un gisement (10 d'énergie) : elle en tire ${{ cendre: 'de l\'iridium', givre: 'de l\'hélium 3', foudre: 'des éclairs', verdance: 'du biogel' }[p]}.` : PMODS[t].desc;
/** Relief d'une case : 0 sol nu, 1 gisement, 2 danger (lave, crevasse, mare, eau) : on n'y bâtit pas. */
export function pCell(p: PlanetId, x: number, y: number, seed: number): 0 | 1 | 2 {
  if (x < 0 || y < 0 || x >= PW || y >= PH) return 2; if (Math.abs(x - 4) + Math.abs(y - 3) <= 1) return 0;
  if ((x === 2 && y === 2) || (x === 6 && (y === 2 || y === 4))) return 1; if (p === 'cendre' && ((x === 3 && y === 1) || (x === 5 && y === 5))) return 2; // toujours de quoi commencer
  const v = hash2(x + 31 * PLANET_IDS.indexOf(p), y + 7, seed + 501), g = hash2(x + 5, y + 17 * PLANET_IDS.indexOf(p), seed + 777);
  return v < (p === 'cendre' ? 0.24 : 0.13) ? 2 : g < 0.24 ? 1 : 0;
}
export const pAt = (c: Colony, x: number, y: number) => c.m.find(m => m.x === x && m.y === y);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], dist = (a: PMod, b: PMod) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const touch = (c: Colony, m: PMod, t: PMId) => c.m.some(o => o.t === t && o.w <= 0 && Math.abs(o.x - m.x) + Math.abs(o.y - m.y) === 1);
const lava = (p: PlanetId, m: { x: number; y: number }, seed: number) => N4.filter(([i, j]) => m.x + i >= 0 && m.y + j >= 0 && m.x + i < PW && m.y + j < PH && pCell(p, m.x + i, m.y + j, seed) === 2).length;
/** Énergie que donne une source ici. */
export function pSource(p: PlanetId, c: Colony, m: PMod, seed: number) {
  const o = c.m.filter(q => q !== m && q.t === 'source' && q.w <= 0);
  return p === 'cendre' ? 8 * lava(p, m, seed) : p === 'givre' ? 14 : p === 'foudre' ? Math.max(0, 24 - 8 * o.filter(q => dist(q, m) <= 2).length) : 10 + 4 * o.filter(q => Math.abs(q.x - m.x) + Math.abs(q.y - m.y) === 1).length;
}
export function pEnergy(p: PlanetId, c: Colony, seed: number) { let give = 0, use = 0; for (const m of c.m) { if (m.w > 0) continue; if (m.t === 'base') give += 12; if (m.t === 'source') give += pWhy(p, c, m, seed) ? 0 : pSource(p, c, m, seed); use += PMODS[m.t].uses || 0; } return { give, use, k: use ? Math.min(1, give / use) : 1 }; }
/** Pourquoi un module ne marche pas sur ce monde ('' : il marche). */
export function pWhy(p: PlanetId, c: Colony, m: PMod, seed: number): string {
  if (m.w > 0 || m.t === 'base' || m.t === 'garde') return '';
  if (p === 'cendre' && m.t !== 'source' && lava(p, m, seed) >= 2 && !touch(c, m, 'garde')) return 'Il fond : trop de lave contre lui. Colle-lui un Bouclier thermique.';
  if (p === 'givre' && ((c.fire || 0) <= 0 || !c.m.some(o => o.t === 'garde' && o.w <= 0 && dist(o, m) <= 2))) return (c.fire || 0) <= 0 && c.m.some(o => o.t === 'garde' && o.w <= 0) ? 'Il gèle : les foyers n\'ont plus de deutérium.' : 'Il gèle : pose un Foyer à 2 cases au plus.';
  return '';
}
/** Vitesse d'une foreuse selon la règle du monde. */
export function pK(p: PlanetId, c: Colony, m: PMod, seed: number) {
  if (m.w > 0 || pWhy(p, c, m, seed)) return 0; let k = 1;
  if (p === 'cendre') k = 1 + 0.5 * lava(p, m, seed); if (p === 'givre') k = 1.5;
  if (p === 'foudre') k = touch(c, m, 'source') && !touch(c, m, 'garde') ? 0.9 : 1.8; if (p === 'verdance') k = 0.7 + 1.4 * Math.min(1, (m.a || 0) / 600);
  return k;
}
export const pRoom = (c: Colony) => 200 + 300 * c.m.filter(m => m.t === 'soute' && m.w <= 0).length;
export const canSettle = (p: PlanetId, c: Colony, t: PMId, x: number, y: number, seed: number) => x >= 0 && y >= 0 && x < PW && y < PH && !pAt(c, x, y) && pCell(p, x, y, seed) === (t === 'foreuse' ? 1 : 0) && c.m.some(m => dist(m, { x, y } as PMod) <= 2);
/** Ce que la colonie attend encore du camp (ce qui est en route est déjà compté). */
export function pWants(p: PlanetId, c: Colony): Cost {
  const w: Cost = {}; for (const m of c.m) if (!m.paid) for (const [k, v] of Object.entries(PMODS[m.t].cost) as [ItemId, number][]) w[k] = (w[k] || 0) + v;
  const g = c.m.filter(m => m.t === 'garde' && m.w <= 0).length; if (p === 'givre' && g) w.deuterium = (w.deuterium || 0) + 30 * g;
  for (const k of Object.keys(w) as ItemId[]) { let n = w[k]! - (c.st[k] || 0); for (const v of c.cv) if (!v.back) n -= v.load[k] || 0; if (n > 0) w[k] = Math.ceil(n); else delete w[k]; }
  return w;
}
/** Vie de la colonie (convois à part). Renvoie les modules achevés. */
export function tickCol(p: PlanetId, c: Colony, dt: number, seed: number, made: (k: ItemId, n: number) => void, used: (k: ItemId, n: number) => void): PMod[] {
  const done: PMod[] = [], out = PLANETS[p].gives;
  for (const m of c.m) if (m.w > 0) {
    if (!m.paid) { const co = Object.entries(PMODS[m.t].cost) as [ItemId, number][]; if (!co.every(([k, v]) => (c.st[k] || 0) >= v)) continue; for (const [k, v] of co) c.st[k]! -= v; m.paid = 1; }
    m.w -= dt; if (m.w <= 0) { m.w = 0; done.push(m); }
  }
  if (p === 'givre') { const g = c.m.filter(m => m.t === 'garde' && m.w <= 0).length; if (g) { c.fire = (c.fire || 0) - dt * g / 20; while (c.fire < 0 && (c.st.deuterium || 0) >= 1) { c.st.deuterium! -= 1; used('deuterium', 1); c.fire += 1; } if (c.fire < 0) c.fire = 0; else if (c.fire === 0) c.fire = 1e-6; } }
  const e = pEnergy(p, c, seed).k, room = pRoom(c);
  for (const m of c.m) { if (m.t !== 'foreuse' || m.w > 0) continue; const k = pK(p, c, m, seed) * e; if (k > 0) m.a = (m.a || 0) + dt; else if (p === 'verdance') m.a = Math.max(0, (m.a || 0) - dt * 2); m.p = Math.min(40, (m.p || 0) + dt * k / 4); const n = Math.min(Math.floor(m.p), Math.floor(room - (c.st[out] || 0))); if (n > 0) { m.p -= n; c.st[out] = (c.st[out] || 0) + n; made(out, n); } else m.p = Math.min(1, m.p); }
  if (p === 'verdance') { const keep = 150 * c.m.filter(m => m.t === 'garde' && m.w <= 0).length, over = (c.st[out] || 0) - keep; if (over > 0) c.st[out] = keep + over * Math.pow(0.5, dt / 180); }
  return done;
}
