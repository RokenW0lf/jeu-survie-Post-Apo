/**
 * La galaxie (âge galactique) : une trentaine de systèmes reliés par des trous de ver qu'on ouvre un à un. Chaque système
 * envoie sa richesse jusqu'au camp, mais un trou de ver n'en laisse passer qu'un certain débit : il faut choisir ses
 * routes, les renforcer, ou en ouvrir d'autres à côté. Cinq peuples y vivent, et chacun a quelque chose à donner.
 */
import { hash2 } from './rng';
import type { Cost, ItemId } from './data';
export const GW = 380, GH = 236, GN = 30;
export interface Star { i: number; x: number; y: number; name: string; item: ItemId; rate: number; hue: number; people?: PeopleId }
export interface Link { a: number; b: number; dark: boolean } // dark : traverse une nébuleuse (deux fois plus cher)
export interface Galaxy { open: Record<number, number>; met: PeopleId[]; acc: Cost } // open : lien → niveau (1 à 5)
export type PeopleId = 'lents' | 'chanteurs' | 'pesants' | 'compteurs' | 'premiers';
export const PEOPLES: Record<PeopleId, { name: string; story: string; ask: Cost; gift: string; mult?: ['extract' | 'craft', number]; cap?: number; calc?: number; birth?: number; flow?: number }> = {
  lents: { name: 'Les Lents', story: 'Ils mettent une saison à dire bonjour. Leurs montagnes se déplacent, et ce sont eux.', ask: { baies: 200000, elixir: 2000 }, gift: 'Récolte + 30 %', mult: ['extract', 0.3] },
  chanteurs: { name: 'Les Chanteurs', story: 'Ils n\'ont pas de mots, seulement des accords. Le tien leur a plu, il paraît qu\'il était faux.', ask: { eclair: 3000, holo: 6000 }, gift: 'Naissances deux fois plus fréquentes', birth: 1 },
  pesants: { name: 'Les Pesants', story: 'Ils vivent sur une étoile morte et trouvent que tout le reste flotte. Ils savent ranger beaucoup dans peu.', ask: { neutronium: 1500, iridium: 4000 }, gift: 'Camp : 50 % de place en plus', cap: 0.5 },
  compteurs: { name: 'Ceux qui comptent', story: 'Ils ont compté tous les grains de sable de leur monde. Ils aimeraient bien compter les tiens.', ask: { noyau: 3000, donnee: 8000 }, gift: '+ 600 de calcul 🖥, ateliers + 20 %', calc: 600, mult: ['craft', 0.2] },
  premiers: { name: 'Les Premiers', story: 'Trois coups, une pause, trois coups. C\'étaient eux. Autour de leur feu il reste une place vide, et le cercle de pierres est exactement le même que le tien.', ask: { coeuretoile: 80, graine: 200 }, gift: 'Trous de ver : débit doublé', flow: 1 },
};
const A = ['Al', 'Vé', 'Or', 'Si', 'Ta', 'Mé', 'Ka', 'Ny', 'Lo', 'Bé', 'Ur', 'Eï'], M = ['ra', 'lu', 'di', 'mo', 'né', 'sha', 'vi', 'to', 'ga', 'ri'], Z = ['n', 'x', 's', 'a', 'on', 'is', 'um', 'el'];
const RICH: [ItemId, number][] = [['matnoire', 26], ['iridium', 90], ['helium3', 90], ['eclair', 90], ['biogel', 80], ['neutronium', 30], ['antimatiere', 40], ['cristalpur', 90], ['matnoire', 34], ['donnee', 120]];
/** Carte des étoiles d'une partie : positions, richesses, peuples, et liens possibles. */
export function starMap(seed: number): { stars: Star[]; links: Link[] } {
  const stars: Star[] = [], h = (a: number, b: number) => hash2(a, b, seed + 9001), cols = 7, rows = 5; let i = 0;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows && i < GN; r++) {
    if (c && h(c * 9 + r, 77) < 0.12 && i + (cols - c) * rows - r > GN) continue;
    const home = i === 0; if (!c && r !== 2 && (r === 0 || r === 4)) continue;
    const x = 26 + c * 54 + (h(c, r) - 0.5) * 26, y = 28 + r * 45 + (h(r + 40, c) - 0.5) * 22, k = Math.floor(h(i, 3) * RICH.length), [item, base] = RICH[k];
    stars.push({ i, x: Math.round(x), y: Math.round(y), name: A[Math.floor(h(i, 11) * A.length)] + M[Math.floor(h(i, 12) * M.length)] + Z[Math.floor(h(i, 13) * Z.length)], item, rate: Math.round(base * (0.8 + c * 0.22) * (0.85 + h(i, 5) * 0.3)), hue: h(i, 6) }); void home; i++;
  }
  // le camp : l'étoile la plus à gauche ; toujours de la matière noire pour commencer juste à côté
  stars.sort((p, q) => p.x - q.x); stars.forEach((s, k) => s.i = k); stars[0].name = 'Le Foyer'; stars[0].rate = 0;
  const near = (s: Star) => stars.filter(o => o !== s).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y));
  const seen = new Set<string>(), links: Link[] = [], add = (p: Star, q: Star) => { const a = Math.min(p.i, q.i), b = Math.max(p.i, q.i), k = `${a}:${b}`; if (seen.has(k)) return; seen.add(k); links.push({ a, b, dark: h(a * 31 + b, 21) < 0.22 }); };
  for (const s of stars) for (const o of near(s).slice(0, 2 + Math.floor(h(s.i, 31) * 1.6))) add(s, o);
  // tout doit pouvoir être atteint : on relie les morceaux isolés à ce qu'il y a de plus proche
  for (;;) { const ok = new Set([0]), todo = [0]; while (todo.length) { const a = todo.pop()!; for (const l of links) { const o = l.a === a ? l.b : l.b === a ? l.a : -1; if (o >= 0 && !ok.has(o)) { ok.add(o); todo.push(o); } } } if (ok.size === stars.length) break; let best: [Star, Star] | null = null, bd = 1e9; for (const p of stars) if (ok.has(p.i)) for (const q of stars) if (!ok.has(q.i)) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = [p, q]; } } add(best![0], best![1]); }
  const n0 = links.filter(l => l.a === 0).map(l => stars[l.b]); if (!n0.some(s => s.item === 'matnoire')) { n0[0].item = 'matnoire'; n0[0].rate = 30; } for (const l of links) if (l.a === 0) l.dark = false;
  // les peuples : de plus en plus loin
  const ids = Object.keys(PEOPLES) as PeopleId[]; ids.forEach((p, k) => { const lo = Math.floor(stars.length * (0.18 + k * 0.17)), at = k === 4 ? stars.length - 1 : lo + Math.floor(h(k, 51) * 3); let j = at; while (stars[j].people || j === 0) j--; stars[j].people = p; });
  return { stars, links };
}
/** Clés et antimatière pour ouvrir un trou de ver, fil d'espace pour le renforcer. */
export const openCost = (m: { stars: Star[] }, l: Link): Cost => { const d = Math.hypot(m.stars[l.a].x - m.stars[l.b].x, m.stars[l.a].y - m.stars[l.b].y); return { cle: l.dark ? 2 : 1, antimatiere: Math.round(d * (l.dark ? 4 : 2) / 10) * 10 }; };
export const boostCost = (lv: number): Cost => ({ filespace: 40 * lv, matnoire: 60 * lv });
/** Débit d'un trou de ver, en objets par minute. */
export const linkCap = (lv: number, k: number) => 120 * lv * k;
export interface Flow { got: Map<number, number>; load: number[]; reach: Set<number> }
/** Qui arrive jusqu'au camp, et combien : chaque système prend le chemin où il reste le plus de place, les plus proches d'abord. */
export function flows(m: { stars: Star[]; links: Link[] }, g: Galaxy, k: number): Flow {
  const free = m.links.map((_, i) => g.open[i] ? linkCap(g.open[i], k) : 0), adj: [number, number][][] = m.stars.map(() => []); m.links.forEach((l, i) => { if (g.open[i]) { adj[l.a].push([l.b, i]); adj[l.b].push([l.a, i]); } });
  const hop = new Map<number, number>([[0, 0]]), q = [0]; for (let c = 0; c < q.length; c++) for (const [o] of adj[q[c]]) if (!hop.has(o)) { hop.set(o, hop.get(q[c])! + 1); q.push(o); }
  const got = new Map<number, number>();
  for (const s of q.slice(1)) {
    let want = m.stars[s].rate, sum = 0;
    for (let tries = 0; tries < 3 && want > 0.5; tries++) { // jusqu'à trois routes différentes
      const w = new Map<number, number>([[s, Infinity]]), from = new Map<number, [number, number]>(), done = new Set<number>();
      for (;;) { let u = -1; for (const [n, v] of w) if (!done.has(n) && (u < 0 || v > w.get(u)! + 1e-9 || (Math.abs(v - w.get(u)!) < 1e-9 && hop.get(n)! < hop.get(u)!))) u = n; if (u < 0 || u === 0) break; done.add(u); for (const [o, l] of adj[u]) { const v = Math.min(w.get(u)!, free[l]); if (v > (w.get(o) || 0) + 1e-9) { w.set(o, v); from.set(o, [u, l]); } } }
      const v = Math.min(want, w.get(0) || 0); if (v <= 0.01) break; for (let n = 0; n !== s;) { const [p, l] = from.get(n)!; free[l] -= v; n = p; } want -= v; sum += v;
    }
    got.set(s, sum);
  }
  return { got, load: m.links.map((_, i) => g.open[i] ? 1 - free[i] / linkCap(g.open[i], k) : 0), reach: new Set(hop.keys()) };
}
