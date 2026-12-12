/**
 * Génération du monde (déterministe, infinie, à partir d'une graine).
 *
 * Couches, de la plus large à la plus fine :
 *  1. relief : continents et océans (échelle ~2 000 tuiles), chaînes de montagnes (crêtes), collines ;
 *  2. climat : température (latitude + altitude) et humidité ;
 *  3. hydrographie : une grille de « nœuds » (tous les 40 tuiles) où chaque nœud s'écoule vers son voisin
 *     le plus bas. Le débit (nombre de nœuds en amont) donne la largeur : les ruisseaux se rejoignent
 *     en rivières de plus en plus larges jusqu'à la mer. Les cuvettes sans issue deviennent des lacs ;
 *  4. peuplement : villages, bourgs, villes et métropoles (rues, immeubles, usines…) ;
 *  5. routes entre les localités (ponts sur les rivières, jamais à travers la mer) ;
 *  6. lieux uniques : stations-service, fermes, bases militaires, phares, mines, épaves…
 *
 * Tout est calculé localement : n'importe quel morceau du monde peut être généré seul, dans n'importe quel ordre.
 */
import { hash2, hashStr, RNG } from '../core/rng';
import { fbm, smoothstep, vnoise } from './noise';

export type Biome = 'deep' | 'shallow' | 'sand' | 'grass' | 'dry' | 'forest' | 'pine' | 'swamp' | 'rock' | 'snow' | 'toxic' | 'ash'
  | 'peak' | 'field' | 'urban' | 'tundra';
export const BIOME_LIST: Biome[] = ['deep', 'shallow', 'sand', 'grass', 'dry', 'forest', 'pine', 'swamp', 'rock', 'snow', 'toxic', 'ash', 'peak', 'field', 'urban', 'tundra'];
export const SEA = 0.42;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Les caches dépendent de la graine : on les vide si elle change.
let SEED = NaN;
const nodeCache = new Map<number, RNode>();
const segCache = new Map<number, RiverSeg | null>();
const cellCache = new Map<number, Settlement[]>();
const layoutDone = new Set<string>();
const nearCache = new Map<string, Settlement[]>();
const roadCache = new Map<string, Road | null>();
const roadsOfCache = new Map<string, Road[]>();
const siteCache = new Map<number, Site | null>();
function ensure(seed: number) {
  if (seed === SEED) return;
  SEED = seed;
  [nodeCache, segCache, cellCache, nearCache, roadCache, roadsOfCache, siteCache].forEach(m => m.clear());
  layoutDone.clear();
}
const ck = (i: number, j: number) => (i + 50000) * 100000 + (j + 50000);

// ====================================================================== relief et climat
/** Altitude « large » (sans les petits détails) : sert à l'écoulement des rivières. */
export function heightAt(x: number, y: number, seed: number): number {
  const c = (fbm(x, y, 2300, 5, seed + 1) - 0.5) * 3.1 + 0.46;
  // les plaines restent basses : seules les chaînes de montagnes montent haut
  const base = c < SEA ? c : SEA + (c - SEA) * 0.3;
  const range = smoothstep(0.5, 0.7, fbm(x, y, 1150, 2, seed + 2));
  const ridge = 1 - Math.abs(2 * fbm(x, y, 330, 4, seed + 3) - 1);
  const land = smoothstep(SEA - 0.02, SEA + 0.1, c);
  return base + ridge * ridge * ridge * ridge * range * land * 0.62 + (fbm(x, y, 520, 2, seed + 8) - 0.5) * 0.05 * land;
}

export interface Fields { e: number; m: number; t: number; tox: number; }
export function fields(x: number, y: number, seed: number): Fields {
  const e = heightAt(x, y, seed) + (fbm(x, y, 55, 3, seed + 4) - 0.5) * 0.03;
  const a = e - SEA;
  const m = clamp01((fbm(x, y, 480, 3, seed + 6) - 0.5) * 2.7 + 0.5 + (a < 0.05 ? (0.05 - a) * 2.5 : 0));
  const t = clamp01(0.56 + 0.3 * Math.sin(y / 2600 + 1.1) + (fbm(x, y, 1500, 2, seed + 5) - 0.5) * 0.75 - Math.max(0, a) * 1.25);
  return { e, m, t, tox: toxicity(x, y, seed) };
}

const CRATER_CELL = 260;
export function craterOf(cx: number, cy: number, seed: number) {
  if (hash2(cx, cy, seed + 101) > 0.16) return null;
  const x = (cx + 0.2 + 0.6 * hash2(cx, cy, seed + 102)) * CRATER_CELL;
  const y = (cy + 0.2 + 0.6 * hash2(cx, cy, seed + 103)) * CRATER_CELL;
  return { x, y, r: 16 + 18 * hash2(cx, cy, seed + 104) };
}
function toxicity(x: number, y: number, seed: number): number {
  const cx = Math.floor(x / CRATER_CELL), cy = Math.floor(y / CRATER_CELL);
  let best = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const c = craterOf(cx + i, cy + j, seed);
    if (!c) continue;
    best = Math.max(best, 1 - Math.hypot(x - c.x, y - c.y) / c.r);
  }
  return best;
}

/** Biome naturel (sans rivières, routes ni villes). */
export function biomeOf(f: Fields): Biome {
  const a = f.e - SEA;
  if (a < -0.055) return 'deep';
  if (a < 0) return 'shallow';
  if (f.tox > 0.62) return 'ash';
  if (f.tox > 0.02) return 'toxic';
  if (a > 0.47) return 'peak';
  if (a > 0.26) return f.t < 0.32 ? 'snow' : 'rock';
  if (a < 0.011) return 'sand';
  if (f.t < 0.16) return 'snow';
  if (f.t < 0.29) return f.m > 0.52 ? 'pine' : 'tundra';
  if (f.m > 0.8 && a < 0.045) return 'swamp';
  if (f.m > 0.56) return f.t < 0.46 ? 'pine' : 'forest';
  if (f.m < 0.3) return 'dry';
  return 'grass';
}
export const isWater = (b: Biome) => b === 'deep' || b === 'shallow';

// ====================================================================== rivières et lacs
const NS = 40;          // écart entre nœuds d'écoulement (tuiles)
const RMIN = 9;         // débit à partir duquel c'est une rivière
const SMIN = 4;         // débit minimal d'un ruisseau
const LMIN = 5;         // débit minimal d'une cuvette pour former un lac
const CAP = 700;
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
interface RNode { x: number; y: number; h: number; d: number; acc: number; }
function node(i: number, j: number): RNode {
  const k = ck(i, j);
  let n = nodeCache.get(k);
  if (!n) {
    const x = (i + 0.18 + 0.64 * hash2(i, j, SEED + 41)) * NS, y = (j + 0.18 + 0.64 * hash2(i, j, SEED + 42)) * NS;
    n = { x, y, h: heightAt(x, y, SEED), d: -3, acc: -1 };
    nodeCache.set(k, n);
  }
  return n;
}
/** Direction d'écoulement : index dans DIRS, -1 cuvette, -2 océan. */
function down(i: number, j: number): number {
  const n = node(i, j);
  if (n.d !== -3) return n.d;
  if (n.h < SEA) { n.d = -2; return -2; }
  let best = -1, bs = 0;
  for (let k = 0; k < 8; k++) {
    const m = node(i + DIRS[k][0], j + DIRS[k][1]);
    const s = (n.h - m.h) / Math.hypot(m.x - n.x, m.y - n.y);
    if (s > bs) { bs = s; best = k; }
  }
  n.d = best;
  return best;
}
/** Débit : nombre de nœuds dont l'eau passe par ce nœud (plafonné). */
function acc(i: number, j: number): number {
  const n = node(i, j);
  if (n.acc >= 0) return n.acc;
  let s = 1;
  for (let k = 0; k < 8 && s < CAP; k++) {
    const ni = i + DIRS[k][0], nj = j + DIRS[k][1];
    const d = down(ni, nj);
    if (d >= 0 && ni + DIRS[d][0] === i && nj + DIRS[d][1] === j) s += acc(ni, nj);
  }
  n.acc = Math.min(s, CAP);
  return n.acc;
}
const riverWidth = (a: number) => a < RMIN ? 0.7 + 0.1 * a : Math.min(9, 1.3 + 0.42 * Math.sqrt(a - RMIN + 1));
export interface RiverSeg { pts: number[]; w: number; w0: number; deep: boolean; minX: number; minY: number; maxX: number; maxY: number; lake?: { x: number; y: number; r: number }; }
function segOf(i: number, j: number): RiverSeg | null {
  const k = ck(i, j);
  if (segCache.has(k)) return segCache.get(k)!;
  let seg: RiverSeg | null = null;
  const n = node(i, j), d = down(i, j);
  if (d === -1) {
    const a = acc(i, j);
    if (a >= LMIN) {
      const r = Math.min(34, 4 + 1.7 * Math.sqrt(a));
      seg = { pts: [n.x, n.y], w: 0, w0: 0, deep: true, minX: n.x - r * 1.4, minY: n.y - r * 1.4, maxX: n.x + r * 1.4, maxY: n.y + r * 1.4, lake: { x: n.x, y: n.y, r } };
    }
  } else if (d >= 0) {
    const a = acc(i, j);
    if (a >= SMIN) {
      const m = node(i + DIRS[d][0], j + DIRS[d][1]);
      const dx = m.x - n.x, dy = m.y - n.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      const h1 = hash2(i, j, SEED + 50) - 0.5, h2 = hash2(i, j, SEED + 51) - 0.5, h3 = hash2(i, j, SEED + 52) - 0.5;
      const amp = L * 0.24, pts: number[] = [];
      for (let s = 0; s <= 10; s++) {
        const t = s / 10;
        const off = amp * (Math.sin(Math.PI * t) * h1 * 1.6 + Math.sin(2 * Math.PI * t) * h2 * 0.9 + Math.sin(3 * Math.PI * t) * h3 * 0.5);
        pts.push(n.x + dx * t + nx * off, n.y + dy * t + ny * off);
      }
      const w = riverWidth(a);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let q = 0; q < pts.length; q += 2) { minX = Math.min(minX, pts[q]); maxX = Math.max(maxX, pts[q]); minY = Math.min(minY, pts[q + 1]); maxY = Math.max(maxY, pts[q + 1]); }
      // largeur de départ : celle du cours d'eau qui arrive, ou un filet d'eau à la source
      let w0 = 0.3;
      for (let q = 0; q < 8; q++) {
        const ui = i + DIRS[q][0], uj = j + DIRS[q][1], ud = down(ui, uj);
        if (ud >= 0 && ui + DIRS[ud][0] === i && uj + DIRS[ud][1] === j && acc(ui, uj) >= SMIN) w0 = Math.max(w0, riverWidth(acc(ui, uj)));
      }
      seg = { pts, w, w0: Math.min(w0, w), deep: w >= 3.2, minX: minX - w, minY: minY - w, maxX: maxX + w, maxY: maxY + w };
    }
  }
  segCache.set(k, seg);
  return seg;
}
/** Cours d'eau et lacs qui touchent un rectangle (en tuiles). */
export function riversIn(x0: number, y0: number, x1: number, y1: number, seed: number): RiverSeg[] {
  ensure(seed);
  const out: RiverSeg[] = [];
  const i0 = Math.floor(x0 / NS) - 2, i1 = Math.floor(x1 / NS) + 2, j0 = Math.floor(y0 / NS) - 2, j1 = Math.floor(y1 / NS) + 2;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const s = segOf(i, j);
    if (s && s.maxX >= x0 && s.minX <= x1 && s.maxY >= y0 && s.minY <= y1) out.push(s);
  }
  return out;
}
/** Distance d'un point à une ligne brisée. */
export function distPoly(px: number, py: number, pts: number[]): number {
  let best = Infinity;
  for (let q = 0; q + 3 < pts.length; q += 2) {
    const ax = pts[q], ay = pts[q + 1], bx = pts[q + 2], by = pts[q + 3];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - px, ey = ay + dy * t - py, d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
/** Distance à une ligne brisée et position relative (0 = début, 1 = fin) du point le plus proche. */
export function distPolyT(px: number, py: number, pts: number[]): { d: number; t: number } {
  let best = Infinity, bt = 0;
  const nseg = pts.length / 2 - 1;
  for (let q = 0; q + 3 < pts.length; q += 2) {
    const ax = pts[q], ay = pts[q + 1], dx = pts[q + 2] - ax, dy = pts[q + 3] - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - px, ey = ay + dy * t - py, d = ex * ex + ey * ey;
    if (d < best) { best = d; bt = (q / 2 + t) / nseg; }
  }
  return { d: Math.sqrt(best), t: bt };
}
/** Forme irrégulière des lacs : rayon modulé selon l'angle. */
export function lakeR(l: { x: number; y: number; r: number }, px: number, py: number, seed: number) {
  const a = Math.atan2(py - l.y, px - l.x);
  return l.r * (0.72 + 0.5 * vnoise(Math.cos(a) * 1.6 + l.x * 0.01, Math.sin(a) * 1.6 + l.y * 0.01, seed + 61));
}
/** Eau douce en un point : distance normalisée (<1 = dans l'eau) et profondeur. */
export function freshWater(x: number, y: number, seed: number): { n: number; deep: boolean; dist: number } {
  let n = 9, deep = false, dist = 999;
  for (const s of riversIn(x - 1, y - 1, x + 1, y + 1, seed)) {
    if (s.lake) {
      const r = lakeR(s.lake, x, y, seed), d = Math.hypot(x - s.lake.x, y - s.lake.y), v = d / r;
      if (v < n) { n = v; deep = d < r - 1.6; }
      dist = Math.min(dist, Math.max(0, d - r));
    } else {
      const { d, t } = distPolyT(x, y, s.pts), w = lerp(s.w0, s.w, t), v = d / (w / 2);
      if (v < n) { n = v; deep = s.deep && d < w / 2 - 1; }
      dist = Math.min(dist, Math.max(0, d - w / 2));
    }
  }
  return { n, deep, dist };
}

// ====================================================================== lieux : types communs
export type PoiType = 'house' | 'shop' | 'apart' | 'factory' | 'medical' | 'military' | 'farm' | 'church' | 'cabin' | 'car' | 'crate' | 'wreck' | 'gas';
export type BStyle = 'izba' | 'house' | 'brick' | 'panel' | 'factory' | 'shop' | 'hospital' | 'police' | 'school' | 'church' | 'station' | 'barn'
  | 'booth' | 'tower' | 'lighthouse' | 'tent' | 'wreck' | 'cabin' | 'bunker' | 'silo' | 'gas' | 'warehouse' | 'mill';
/** Bâtiment ou objet fouillable. x, y, w, h = emprise au sol en tuiles. */
export interface Poi { id: string; type: PoiType; x: number; y: number; w: number; h: number; name: string; roof: number; style?: BStyle; floors?: number; ruin?: number; solid?: boolean; }

// ====================================================================== localités
export type SetKind = 'village' | 'town' | 'city' | 'metro';
export const SET_FR: Record<SetKind, string> = { village: 'village', town: 'bourg', city: 'ville', metro: 'grande ville' };
export interface Road { id: string; pts: number[]; w: number; kind: 'highway' | 'road' | 'dirt' | 'street'; minX: number; minY: number; maxX: number; maxY: number; }
export interface Settlement { id: string; kind: SetKind; name: string; x: number; y: number; r: number; buildings: Poi[]; streets: Road[]; }
const SCELL = 210;

const SY1 = ['Vol', 'Kras', 'Bel', 'Zel', 'Ost', 'Sos', 'Lip', 'Dub', 'Kam', 'Gor', 'Mir', 'Pol', 'Nov', 'Star', 'Bor', 'Yar', 'Cher', 'Svet', 'Les', 'Rech',
  'Kol', 'Tver', 'Smol', 'Vor', 'Pet', 'Oze', 'Sib', 'Ur', 'Ok', 'Vyaz', 'Tul', 'Kur', 'Bry', 'Ryaz', 'Chu', 'Zar', 'Kost', 'Mur', 'Ples', 'Gat', 'Sar', 'Lug', 'Vel', 'Tik'];
const SY2 = ['', 'a', 'o', 'e', 'i', 'ov', 'in', 'ev', 'an', 'ol', 'ar', 'en'];
const SUF: Record<SetKind, string[]> = {
  village: ['ka', 'ovo', 'ino', 'evo', 'ki', 'ovka', 'noye', 'ets', 'ishchi', 'ye'],
  town: ['sk', 'ovsk', 'ino', 'ovo', 'ny', 'ensk', 'ets', 'ka'],
  city: ['sk', 'ovsk', 'gorod', 'ograd', 'insk', 'omsk', 'ensk', 'ov'],
  metro: ['grad', 'sk', 'ovsk', 'gorod', 'insk', 'ograd'],
};
function placeName(h: number, kind: SetKind): string {
  const r = new RNG(Math.floor(h * 4294967296));
  let n = r.pick(SY1) + r.pick(SY2) + r.pick(SUF[kind]);
  n = n.replace(/([aeiou])\1/g, '$1');
  if (kind !== 'village' && r.chance(0.12)) n = r.pick(['Novo', 'Ust-', 'Staro', 'Verkhne', 'Nizhne']) + n.toLowerCase();
  else if (kind === 'village' && r.chance(0.1)) n = r.pick(['Krasny ', 'Bely ', 'Novy ', 'Stary ']) + r.pick(['Yar', 'Bor', 'Log', 'Brod', 'Klyuch']);
  return n;
}
const KIND_R: Record<SetKind, [number, number]> = { village: [9, 13], town: [17, 23], city: [30, 40], metro: [46, 58] };
const KIND_RANK: Record<SetKind, number> = { village: 0, town: 1, city: 2, metro: 3 };

function siteScore(x: number, y: number, seed: number): number {
  const f = fields(x, y, seed), a = f.e - SEA;
  if (a < 0.014 || a > 0.24 || f.tox > 0) return -1;
  const b = biomeOf(f);
  if (b === 'swamp' || b === 'peak' || b === 'snow') return -1;
  const fw = freshWater(x, y, seed);
  if (fw.n < 1.6) return -1;
  let s = 1 - a * 2.5;
  if (fw.dist < 30) s += 0.7;
  for (let k = 0; k < 6; k++) if (heightAt(x + Math.cos(k) * 34, y + Math.sin(k) * 34, seed) < SEA) { s += 0.45; break; }
  return s;
}
function settlementsInCell(ci: number, cj: number, seed: number): Settlement[] {
  ensure(seed);
  const k = ck(ci, cj);
  const cached = cellCache.get(k);
  if (cached) return cached;
  const out: Settlement[] = [];
  const roll = hash2(ci, cj, seed + 201);
  const kind: SetKind | null = roll < 0.045 ? 'metro' : roll < 0.16 ? 'city' : roll < 0.4 ? 'town' : roll < 0.84 ? 'village' : null;
  const cands: { x: number; y: number; s: number }[] = [];
  for (let n = 0; n < 6; n++) {
    const x = Math.round((ci + 0.16 + 0.68 * hash2(ci * 7 + n, cj, seed + 202)) * SCELL), y = Math.round((cj + 0.16 + 0.68 * hash2(ci, cj * 7 + n, seed + 203)) * SCELL);
    cands.push({ x, y, s: siteScore(x, y, seed) + hash2(x, y, seed + 204) * 0.3 });
  }
  cands.sort((a, b) => b.s - a.s);
  const mk = (c: { x: number; y: number }, kd: SetKind, idx: number): Settlement => {
    const h = hash2(ci + idx * 31, cj, seed + 205);
    const [r0, r1] = KIND_R[kd];
    return { id: `S${ci}:${cj}:${idx}`, kind: kd, name: placeName(h, kd), x: c.x, y: c.y, r: Math.round(r0 + (r1 - r0) * hash2(ci, cj + idx * 13, seed + 206)), buildings: [], streets: [] };
  };
  if (kind && cands[0].s > 0) out.push(mk(cands[0], kind, 0));
  if (hash2(ci, cj, seed + 207) < 0.55) {
    const c2 = cands.find(c => c.s > 0 && out.every(o => Math.hypot(o.x - c.x, o.y - c.y) > 85));
    if (c2) out.push(mk(c2, 'village', 1));
  }
  cellCache.set(k, out);
  return out;
}
/** Localités dont le centre est dans un rectangle (en tuiles). */
export function settlementsIn(x0: number, y0: number, x1: number, y1: number, seed: number): Settlement[] {
  const out: Settlement[] = [];
  for (let cj = Math.floor(y0 / SCELL); cj <= Math.floor(y1 / SCELL); cj++)
    for (let ci = Math.floor(x0 / SCELL); ci <= Math.floor(x1 / SCELL); ci++)
      for (const s of settlementsInCell(ci, cj, seed)) if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) out.push(s);
  return out;
}
/** Localités qui couvrent un point (avec une marge). */
export function settlementsNear(x: number, y: number, seed: number, pad = 0): Settlement[] {
  return settlementsIn(x - 70 - pad, y - 70 - pad, x + 70 + pad, y + 70 + pad, seed).filter(s => Math.hypot(s.x - x, s.y - y) < s.r + 12 + pad);
}

// ---------------------------------------------------------------------- routes
const ROAD_RANGE = 600;
function neighbors(S: Settlement, seed: number): Settlement[] {
  let n = nearCache.get(S.id);
  if (!n) {
    n = settlementsIn(S.x - ROAD_RANGE, S.y - ROAD_RANGE, S.x + ROAD_RANGE, S.y + ROAD_RANGE, seed)
      .filter(o => o.id !== S.id && Math.hypot(o.x - S.x, o.y - S.y) < ROAD_RANGE)
      .sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y));
    nearCache.set(S.id, n);
  }
  return n;
}
const K_NEAR: Record<SetKind, number> = { village: 2, town: 3, city: 4, metro: 5 };
function chosen(S: Settlement, T: Settlement, seed: number) { return neighbors(S, seed).slice(0, K_NEAR[S.kind]).some(o => o.id === T.id); }
function makeRoad(A: Settlement, B: Settlement, seed: number): Road | null {
  const [P, Q] = A.id < B.id ? [A, B] : [B, A];
  const id = `R${P.id}|${Q.id}`;
  if (roadCache.has(id)) return roadCache.get(id)!;
  const dx = Q.x - P.x, dy = Q.y - P.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const h = hashStr(id), h1 = hash2(h, 1, seed) - 0.5, h2 = hash2(h, 2, seed) - 0.5, h3 = hash2(h, 3, seed) - 0.5;
  const amp = Math.min(46, L * 0.13), pts: number[] = [];
  const N = Math.max(6, Math.ceil(L / 22));
  for (let s = 0; s <= N; s++) {
    const t = s / N;
    const off = amp * (Math.sin(Math.PI * t) * h1 * 2 + Math.sin(2 * Math.PI * t) * h2 * 0.9 + Math.sin(5 * Math.PI * t) * h3 * 0.18);
    pts.push(P.x + dx * t + nx * off, P.y + dy * t + ny * off);
  }
  // validité : pas de traversée de mer, pas de sommet infranchissable
  let ok = true, wet = 0;
  for (let q = 0; q + 3 < pts.length && ok; q += 2) {
    const sl = Math.hypot(pts[q + 2] - pts[q], pts[q + 3] - pts[q + 1]), n = Math.ceil(sl / 4);
    for (let s = 0; s < n; s++) {
      const t = s / n, x = lerp(pts[q], pts[q + 2], t), y = lerp(pts[q + 1], pts[q + 3], t);
      const e = heightAt(x, y, seed);
      if (e < SEA) { if (++wet >= 2) { ok = false; break; } } else wet = 0;
      if (e - SEA > 0.41) { ok = false; break; }
    }
  }
  let road: Road | null = null;
  if (ok) {
    const r = Math.min(KIND_RANK[A.kind], KIND_RANK[B.kind]);
    const kind = r >= 1 && Math.max(KIND_RANK[A.kind], KIND_RANK[B.kind]) >= 2 ? 'highway' : r >= 1 || Math.max(KIND_RANK[A.kind], KIND_RANK[B.kind]) >= 2 ? 'road' : 'dirt';
    road = withBox({ id, pts, w: kind === 'highway' ? 3.4 : kind === 'road' ? 2.6 : 2, kind, minX: 0, minY: 0, maxX: 0, maxY: 0 });
  }
  roadCache.set(id, road);
  return road;
}
function withBox(r: Road): Road {
  r.minX = Infinity; r.minY = Infinity; r.maxX = -Infinity; r.maxY = -Infinity;
  for (let q = 0; q < r.pts.length; q += 2) { r.minX = Math.min(r.minX, r.pts[q]); r.maxX = Math.max(r.maxX, r.pts[q]); r.minY = Math.min(r.minY, r.pts[q + 1]); r.maxY = Math.max(r.maxY, r.pts[q + 1]); }
  r.minX -= r.w; r.minY -= r.w; r.maxX += r.w; r.maxY += r.w;
  return r;
}
export function roadsOf(S: Settlement, seed: number): Road[] {
  let rs = roadsOfCache.get(S.id);
  if (!rs) {
    rs = [];
    for (const T of neighbors(S, seed)) if (chosen(S, T, seed) || chosen(T, S, seed)) { const r = makeRoad(S, T, seed); if (r) rs.push(r); }
    roadsOfCache.set(S.id, rs);
  }
  return rs;
}
/** Routes (entre localités) et rues qui touchent un rectangle. */
export function roadsIn(x0: number, y0: number, x1: number, y1: number, seed: number, streets = true): Road[] {
  const seen = new Set<string>(), out: Road[] = [];
  for (const S of settlementsIn(x0 - ROAD_RANGE, y0 - ROAD_RANGE, x1 + ROAD_RANGE, y1 + ROAD_RANGE, seed)) {
    for (const r of roadsOf(S, seed)) if (!seen.has(r.id) && r.maxX >= x0 && r.minX <= x1 && r.maxY >= y0 && r.minY <= y1) { seen.add(r.id); out.push(r); }
  }
  if (streets) for (const S of settlementsIn(x0 - 70, y0 - 70, x1 + 70, y1 + 70, seed)) {
    layout(S, seed);
    for (const r of S.streets) if (r.maxX >= x0 && r.minX <= x1 && r.maxY >= y0 && r.minY <= y1) out.push(r);
  }
  return out;
}
export function roadDist(x: number, y: number, seed: number): { d: number; road: Road | null } {
  let best = Infinity, road: Road | null = null;
  for (const r of roadsIn(x - 30, y - 30, x + 30, y + 30, seed, false)) { const d = distPoly(x, y, r.pts); if (d < best) { best = d; road = r; } }
  return { d: best, road };
}

// ---------------------------------------------------------------------- plan des localités
const isWet = (x: number, y: number, seed: number) => heightAt(x, y, seed) < SEA + 0.006 || freshWater(x, y, seed).n < 1.5;
function rectFree(x: number, y: number, w: number, h: number, seed: number, roads: Road[], taken: Poi[]) {
  for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]]) if (isWet(px, py, seed)) return false;
  for (const r of roads) {
    const m = r.w / 2 + 0.4, ax = x - m, ay = y - m, bx = x + w + m, by = y + h + m;
    if (r.maxX < ax || r.minX > bx || r.maxY < ay || r.minY > by) continue;
    for (let q = 0; q + 3 < r.pts.length; q += 2) {
      const sx = r.pts[q], sy = r.pts[q + 1], dx = r.pts[q + 2] - sx, dy = r.pts[q + 3] - sy, n = Math.ceil(Math.hypot(dx, dy) * 2);
      for (let s = 0; s <= n; s++) { const px = sx + dx * s / n, py = sy + dy * s / n; if (px > ax && px < bx && py > ay && py < by) return false; }
    }
  }
  for (const b of taken) if (x < b.x + b.w + 1 && x + w + 1 > b.x && y < b.y + b.h + 1 && y + h + 1 > b.y) return false;
  return true;
}
const NAMES: Record<BStyle, string[]> = {
  izba: ['Isba abandonnée', 'Maison de bois', 'Isba effondrée'], house: ['Maison en ruines', 'Maison abandonnée', 'Datcha'], brick: ['Maison de briques', 'Maison bourgeoise'],
  panel: ['Immeuble éventré', 'Immeuble d\'habitation', 'Barre d\'immeubles'], factory: ['Usine désaffectée', 'Atelier mécanique', 'Combinat'], shop: ['Magasin pillé', 'Épicerie', 'Gastronom'],
  hospital: ['Hôpital'], police: ['Commissariat'], school: ['École'], church: ['Église'], station: ['Gare'], barn: ['Grange'], booth: ['Poste de contrôle'],
  tower: ['Tour de guet'], lighthouse: ['Phare'], tent: ['Tente abandonnée'], wreck: ['Épave'], cabin: ['Cabane de chasseur'], bunker: ['Bunker'], silo: ['Silo à grain'],
  gas: ['Station-service'], warehouse: ['Entrepôt'], mill: ['Moulin'],
};
const STYLE_TYPE: Record<BStyle, PoiType> = { izba: 'house', house: 'house', brick: 'house', panel: 'apart', factory: 'factory', shop: 'shop', hospital: 'medical', police: 'military',
  school: 'house', church: 'church', station: 'shop', barn: 'farm', booth: 'military', tower: 'cabin', lighthouse: 'house', tent: 'crate', wreck: 'wreck', cabin: 'cabin',
  bunker: 'military', silo: 'farm', gas: 'gas', warehouse: 'factory', mill: 'farm' };
const FLOORS: Record<BStyle, [number, number]> = { izba: [1, 1], house: [1, 1], brick: [1, 2], panel: [4, 5], factory: [2, 2], shop: [1, 1], hospital: [3, 4], police: [2, 2], school: [2, 3],
  church: [1, 1], station: [2, 2], barn: [1, 1], booth: [1, 1], tower: [3, 3], lighthouse: [5, 5], tent: [1, 1], wreck: [1, 1], cabin: [1, 1], bunker: [1, 1], silo: [3, 3], gas: [1, 1], warehouse: [2, 2], mill: [2, 2] };
export function mkBuilding(id: string, style: BStyle, x: number, y: number, w: number, h: number, rng: RNG, floors?: number): Poi {
  const [f0, f1] = FLOORS[style];
  return { id, type: STYLE_TYPE[style], x, y, w, h, name: rng.pick(NAMES[style]), roof: rng.next(), style, floors: floors ?? rng.int(f0, f1), ruin: rng.next(), solid: style !== 'tent' && style !== 'wreck' };
}
/** Plan d'une localité : rues et bâtiments (calculé une seule fois). */
export function layout(S: Settlement, seed: number): Settlement {
  if (layoutDone.has(S.id)) return S;
  layoutDone.add(S.id);
  const rng = new RNG(hashStr(S.id) ^ seed);
  const roads = roadsOf(S, seed);
  const B: Poi[] = [], streets: Road[] = [];
  const add = (style: BStyle, x: number, y: number, w: number, h: number, floors?: number) => {
    if (!rectFree(x, y, w, h, seed, roads.concat(streets), B)) return false;
    B.push(mkBuilding(`b:${S.id}:${B.length}`, style, x, y, w, h, rng, floors)); return true;
  };
  if (S.kind === 'village') {
    const dirs = roads.map(r => { const far = r.pts[0] === S.x && r.pts[1] === S.y ? [r.pts[2], r.pts[3]] : [r.pts[r.pts.length - 4], r.pts[r.pts.length - 3]]; return Math.atan2(far[1] - S.y, far[0] - S.x); });
    if (dirs.length < 2) {
      const a = rng.next() * Math.PI, L = S.r + 4;
      streets.push(withBox({ id: `st:${S.id}:v`, pts: [S.x - Math.cos(a) * L, S.y - Math.sin(a) * L, S.x + Math.cos(a) * L, S.y + Math.sin(a) * L], w: 2, kind: 'dirt', minX: 0, minY: 0, maxX: 0, maxY: 0 }));
      dirs.push(a, a + Math.PI);
    }
    for (const a of dirs) {
      const cx = Math.cos(a), cy = Math.sin(a), px = -cy, py = cx;
      for (let d = 3; d < S.r + 4; d += 4.5) for (const side of [-1, 1]) {
        if (!rng.chance(0.88)) continue;
        const w = rng.int(3, 4), h = 3, off = side * (3.6 + h / 2);
        add(rng.chance(0.75) ? 'izba' : 'house', Math.round(S.x + cx * d + px * off - w / 2), Math.round(S.y + cy * d + py * off - h / 2), w, h);
      }
    }
    if (rng.chance(0.5)) add('shop', S.x + 3, S.y - 6, 4, 3);
    if (rng.chance(0.35)) add('church', S.x - 7, S.y + 4, 3, 4);
    if (rng.chance(0.45)) add('barn', S.x + rng.int(-S.r, S.r), S.y + rng.int(-S.r, S.r), 5, 4);
  } else {
    const sp = S.kind === 'town' ? 10 : 13;
    const K = Math.floor(S.r / sp) + 1;
    const ox = S.x - Math.floor(sp / 2), oy = S.y - Math.floor(sp / 2);
    for (let k = -K; k <= K; k++) {
      const off = k * sp, L = Math.sqrt(Math.max(0, S.r * S.r - off * off)) * (0.9 + 0.25 * hash2(k, 1, hashStr(S.id)));
      if (L < sp * 0.6) continue;
      const big = S.kind !== 'town' && k % 3 === 0;
      streets.push(withBox({ id: `st:${S.id}:x${k}`, pts: [ox + off, S.y - L, ox + off, S.y + L], w: big ? 3 : 2, kind: 'street', minX: 0, minY: 0, maxX: 0, maxY: 0 }));
      streets.push(withBox({ id: `st:${S.id}:y${k}`, pts: [S.x - L, oy + off, S.x + L, oy + off], w: big ? 3 : 2, kind: 'street', minX: 0, minY: 0, maxX: 0, maxY: 0 }));
    }
    const indA = rng.next() * Math.PI * 2;
    const specials: [BStyle, number, number][] = S.kind === 'town'
      ? [['shop', 6, 4], ['police', 6, 4], ['school', 6, 4], ['church', 4, 5], ['shop', 5, 4]]
      : [['hospital', 9, 6], ['police', 7, 5], ['shop', 8, 5], ['school', 8, 5], ['station', 9, 4], ['church', 4, 6], ['shop', 6, 4], ['hospital', 8, 5]];
    const blocks: { bx: number; by: number; z: number }[] = [];
    for (let l = -K; l < K; l++) for (let k = -K; k < K; k++) {
      const bx = ox + k * sp, by = oy + l * sp, cx = bx + sp / 2, cy = by + sp / 2;
      const z = Math.hypot(cx - S.x, cy - S.y) / S.r;
      if (z < 0.92 + 0.2 * vnoise(cx / 9, cy / 9, seed + 210)) blocks.push({ bx, by, z });
    }
    blocks.sort((a, b) => a.z - b.z);
    const lo = 2, inner = sp - 4;
    for (const { bx, by, z } of blocks) {
      const x0 = bx + lo, y0 = by + lo;
      if (rng.chance(0.07)) continue; // terrain vague, square
      const ang = Math.atan2(by + sp / 2 - S.y, bx + sp / 2 - S.x), dAng = Math.abs(((ang - indA + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (specials.length && z < 0.6 && rng.chance(0.5)) { const [st, w, h] = specials.shift()!; if (add(st, x0 + Math.floor((inner - w) / 2), y0 + Math.floor((inner - h) / 2), Math.min(w, inner), Math.min(h, inner))) continue; }
      if (S.kind !== 'town' && z > 0.45 && dAng < 0.75) {
        if (rng.chance(0.55)) add('factory', x0, y0, inner, inner - 2, 2);
        else { add('warehouse', x0, y0, inner, 3); add('warehouse', x0, y0 + inner - 3, inner - 2, 3); }
        continue;
      }
      if ((S.kind !== 'town' && z < 0.75) || (S.kind === 'town' && z < 0.3)) {
        const fl = S.kind === 'metro' ? rng.int(5, 9) : S.kind === 'city' ? rng.int(4, 5) : 3;
        if (rng.chance(0.5)) { add('panel', x0, y0, inner, 3, fl); add('panel', x0, y0 + inner - 3, inner, 3, fl); }
        else { add('panel', x0, y0, 3, inner, fl); add(rng.chance(0.5) ? 'panel' : 'shop', x0 + inner - 3, y0, 3, inner, fl); }
        continue;
      }
      // maisons
      const hw = Math.floor((inner - 1) / 2);
      for (const [ix, iy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        if (!rng.chance(0.78)) continue;
        const w = Math.min(hw, rng.int(3, 4)), h = Math.min(hw, 3);
        add(S.kind === 'town' && rng.chance(0.4) ? 'izba' : rng.chance(0.5) ? 'brick' : 'house', x0 + ix * (inner - w), y0 + iy * (inner - h), w, h);
      }
    }
  }
  S.buildings = B; S.streets = streets;
  return S;
}

// ====================================================================== lieux uniques
export type SiteKind = 'gas' | 'cafe' | 'checkpoint' | 'lighthouse' | 'pier' | 'shipwreck' | 'mill' | 'fishing' | 'cabin' | 'watchtower' | 'camp' | 'sawmill'
  | 'mine' | 'radio' | 'farm' | 'crash' | 'church' | 'substation' | 'military' | 'bunker' | 'weather' | 'lab';
export interface Site { id: string; kind: SiteKind; name: string; x: number; y: number; r: number; buildings: Poi[]; props: { k: string; x: number; y: number }[]; }
export const SITE_FR: Record<SiteKind, string> = {
  gas: 'Station-service', cafe: 'Relais routier', checkpoint: 'Barrage militaire', lighthouse: 'Phare', pier: 'Port de pêche', shipwreck: 'Navire échoué', mill: 'Moulin',
  fishing: 'Cabane de pêcheur', cabin: 'Cabane de chasseur', watchtower: 'Tour de guet forestière', camp: 'Campement abandonné', sawmill: 'Scierie', mine: 'Mine',
  radio: 'Station radio', farm: 'Kolkhoze', crash: 'Épave d\'avion', church: 'Église isolée', substation: 'Poste électrique', military: 'Base militaire', bunker: 'Bunker',
  weather: 'Station météo', lab: 'Laboratoire secret',
};
const SITECELL = 130;
function siteOfCell(ci: number, cj: number, seed: number): Site | null {
  ensure(seed);
  const k = ck(ci, cj);
  if (siteCache.has(k)) return siteCache.get(k)!;
  let site: Site | null = null;
  if (hash2(ci, cj, seed + 301) < 0.62) {
    let x = Math.round((ci + 0.15 + 0.7 * hash2(ci, cj, seed + 302)) * SITECELL), y = Math.round((cj + 0.15 + 0.7 * hash2(ci, cj, seed + 303)) * SITECELL);
    const f = fields(x, y, seed), b = biomeOf(f), a = f.e - SEA;
    const inTown = settlementsIn(x - 80, y - 80, x + 80, y + 80, seed).some(s => Math.hypot(s.x - x, s.y - y) < s.r + 22);
    const fw = freshWater(x, y, seed);
    if (!inTown && a > 0.004 && fw.n > 1.8) {
      const rng = new RNG(Math.floor(hash2(ci, cj, seed + 304) * 4294967296));
      const rd = roadDist(x, y, seed);
      let coast = false;
      for (let q = 0; q < 8; q++) if (heightAt(x + Math.cos(q * 0.785) * 16, y + Math.sin(q * 0.785) * 16, seed) < SEA) { coast = true; break; }
      const opts: [SiteKind, number][] = [];
      if (rd.d < 22) opts.push(['gas', 3], ['cafe', 1.2], ['checkpoint', 1]);
      if (coast) opts.push(['lighthouse', 1.4], ['pier', 1.5], ['shipwreck', 1]);
      if (fw.dist < 14) opts.push(['mill', 1.2], ['fishing', 1.5]);
      if (b === 'forest' || b === 'pine') opts.push(['cabin', 2.5], ['watchtower', 1.2], ['camp', 1.5], ['sawmill', 0.8]);
      if (b === 'rock' || (a > 0.2 && b !== 'peak')) opts.push(['mine', 2], ['radio', 1.4]);
      if (b === 'grass' || b === 'dry' || b === 'field') opts.push(['farm', 3], ['crash', 0.6], ['church', 0.9], ['substation', 0.8], ['military', 0.45], ['bunker', 0.3]);
      if (b === 'tundra' || b === 'snow') opts.push(['weather', 1.5], ['bunker', 0.6], ['camp', 0.6]);
      if (b === 'toxic' || b === 'ash') opts.push(['lab', 1]);
      if (b === 'swamp') opts.push(['fishing', 1], ['camp', 0.8]);
      if (opts.length && b !== 'peak') {
        let tot = opts.reduce((s, o) => s + o[1], 0), r = rng.next() * tot, kind: SiteKind = opts[0][0];
        for (const [kd, w] of opts) { r -= w; if (r <= 0) { kind = kd; break; } }
        // les lieux « de bord de route » se placent à côté de la route
        if ((kind === 'gas' || kind === 'cafe' || kind === 'checkpoint') && rd.road) {
          const pts = rd.road.pts;
          let bq = 0, bd = Infinity;
          for (let q = 0; q < pts.length; q += 2) { const d = Math.hypot(pts[q] - x, pts[q + 1] - y); if (d < bd) { bd = d; bq = q; } }
          const q2 = Math.min(bq, pts.length - 4), dx = pts[q2 + 2] - pts[q2], dy = pts[q2 + 3] - pts[q2 + 1], L = Math.hypot(dx, dy) || 1;
          const side = rng.chance(0.5) ? 1 : -1;
          x = Math.round(pts[bq] - dy / L * (rd.road.w / 2 + 5) * side); y = Math.round(pts[bq + 1] + dx / L * (rd.road.w / 2 + 5) * side);
          if (kind === 'checkpoint') { x = Math.round(pts[bq] - dy / L * (rd.road.w / 2 + 2.5) * side); y = Math.round(pts[bq + 1] + dx / L * (rd.road.w / 2 + 2.5) * side); }
        }
        site = buildSite(`L${ci}:${cj}`, kind, x, y, rng, seed);
      }
    }
  }
  siteCache.set(k, site);
  return site;
}
function buildSite(id: string, kind: SiteKind, x: number, y: number, rng: RNG, seed: number): Site {
  const B: Poi[] = [], props: Site['props'] = [];
  const add = (style: BStyle, dx: number, dy: number, w: number, h: number, floors?: number) => {
    const bx = x + dx, by = y + dy;
    for (const [px, py] of [[bx, by], [bx + w, by + h], [bx + w / 2, by + h / 2]]) if (heightAt(px, py, seed) < SEA + 0.003 || freshWater(px, py, seed).n < 1.2) return;
    if (B.some(b => bx < b.x + b.w + 1 && bx + w + 1 > b.x && by < b.y + b.h + 1 && by + h + 1 > b.y)) return;
    B.push(mkBuilding(`b:${id}:${B.length}`, style, bx, by, w, h, rng, floors));
  };
  let r = 8;
  switch (kind) {
    case 'gas': add('gas', -3, -2, 5, 3); props.push({ k: 'pump', x: x - 2, y: y + 3 }, { k: 'pump', x: x + 1, y: y + 3 }, { k: 'canopy', x: x - 3, y: y + 2 }); if (rng.chance(0.6)) props.push({ k: 'car', x: x + 3, y: y + 4 }); break;
    case 'cafe': add('shop', -3, -2, 6, 4); add('house', 4, -1, 3, 3); props.push({ k: 'car', x: x - 2, y: y + 4 }); break;
    case 'checkpoint': add('booth', 0, 0, 2, 2); props.push({ k: 'sandbags', x: x - 2, y: y + 3 }, { k: 'sandbags', x: x + 3, y: y + 3 }, { k: 'barrier', x: x - 1, y: y + 3 }); r = 5; break;
    case 'lighthouse': add('lighthouse', -1, -1, 3, 3); add('house', 3, 0, 3, 3); break;
    case 'pier': add('warehouse', -4, -2, 6, 3); add('izba', 4, -1, 3, 3); add('izba', -1, 3, 3, 3); props.push({ k: 'boat', x: x + 2, y: y + 6 }); break;
    case 'shipwreck': add('wreck', -4, -1, 9, 3); r = 7; break;
    case 'mill': add('mill', -2, -2, 4, 4); add('izba', 3, 0, 3, 3); break;
    case 'fishing': add('cabin', -1, -1, 3, 3); props.push({ k: 'boat', x: x + 3, y: y + 2 }); r = 5; break;
    case 'cabin': add('cabin', -1, -1, 3, 3); props.push({ k: 'woodpile', x: x + 3, y: y + 1 }); r = 5; break;
    case 'watchtower': add('tower', 0, 0, 2, 2); r = 5; break;
    case 'camp': add('tent', -3, -1, 2, 2); add('tent', 1, -2, 2, 2); add('tent', 0, 2, 2, 2); props.push({ k: 'firepit', x: x - 1, y: y + 1 }); r = 6; break;
    case 'sawmill': add('warehouse', -4, -2, 7, 4); add('cabin', 4, -1, 3, 3); props.push({ k: 'woodpile', x: x - 2, y: y + 4 }, { k: 'woodpile', x: x + 1, y: y + 4 }); break;
    case 'mine': add('factory', -3, -3, 6, 4); add('warehouse', 4, -2, 4, 3); props.push({ k: 'minecart', x: x - 1, y: y + 3 }); break;
    case 'radio': add('booth', -1, 0, 3, 2); props.push({ k: 'antenna', x: x + 3, y: y + 1 }); r = 6; break;
    case 'farm': add('barn', -5, -4, 6, 4); add('izba', 3, -3, 3, 3); add('silo', 3, 2, 2, 2); add('barn', -4, 2, 5, 3); r = 18; break;
    case 'crash': add('wreck', -5, -1, 11, 3); props.push({ k: 'debris', x: x - 7, y: y + 2 }, { k: 'debris', x: x + 7, y: y - 2 }); r = 9; break;
    case 'church': add('church', -2, -3, 4, 6); props.push({ k: 'graves', x: x + 4, y: y }); break;
    case 'substation': add('booth', -2, -2, 3, 2); props.push({ k: 'pylon', x: x + 2, y: y }, { k: 'pylon', x: x - 3, y: y + 3 }, { k: 'transformer', x: x + 1, y: y + 3 }); r = 6; break;
    case 'military': add('police', -6, -5, 7, 3, 2); add('police', 2, -5, 6, 3, 2); add('warehouse', -6, 1, 6, 3); add('bunker', 3, 2, 3, 2); props.push({ k: 'fence', x: x - 9, y: y - 8 }, { k: 'tank', x: x + 1, y: y + 6 }); r = 12; break;
    case 'bunker': add('bunker', -1, -1, 3, 2); props.push({ k: 'sandbags', x: x - 3, y: y + 2 }); r = 5; break;
    case 'weather': add('booth', -1, -1, 3, 3); props.push({ k: 'antenna', x: x + 3, y: y }); r = 5; break;
    case 'lab': add('hospital', -4, -3, 8, 5, 2); props.push({ k: 'fence', x: x - 7, y: y - 6 }); r = 9; break;
  }
  return { id, kind, name: SITE_FR[kind], x, y, r, buildings: B, props };
}
/** Lieux uniques dont le centre est dans un rectangle. */
export function sitesIn(x0: number, y0: number, x1: number, y1: number, seed: number): Site[] {
  const out: Site[] = [];
  for (let cj = Math.floor((y0 - 12) / SITECELL); cj <= Math.floor((y1 + 12) / SITECELL); cj++)
    for (let ci = Math.floor((x0 - 12) / SITECELL); ci <= Math.floor((x1 + 12) / SITECELL); ci++) {
      const s = siteOfCell(ci, cj, seed);
      if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) out.push(s);
    }
  return out;
}

// ====================================================================== terrain complet
/** Influence humaine sur le sol : ville (béton) ou champs cultivés. */
export function humanGround(x: number, y: number, seed: number, near: Settlement[], sites: Site[]): 'urban' | 'field' | null {
  for (const s of near) {
    const d = Math.hypot(x - s.x, y - s.y);
    if (s.kind !== 'village' && d < s.r * (0.95 + 0.15 * vnoise(x / 8, y / 8, seed + 220))) return 'urban';
    if (s.kind !== 'metro' && d > s.r * 0.7 && d < s.r * (s.kind === 'village' ? 2.6 : 2) + 6 && vnoise(x / 16, y / 16, seed + 221) > 0.42) return 'field';
  }
  for (const st of sites) if (st.kind === 'farm' && Math.hypot(x - st.x, y - st.y) < 34 && vnoise(x / 14, y / 14, seed + 222) > 0.35) return 'field';
  return null;
}
/** Biome complet d'une tuile (rivières, lacs, villes, champs compris). Plus lent : à utiliser ponctuellement. */
export function terrainAt(tx: number, ty: number, seed: number): Biome {
  ensure(seed);
  const x = tx + 0.5, y = ty + 0.5;
  const f = fields(x, y, seed);
  let b = biomeOf(f);
  if (isWater(b) || b === 'peak') return b;
  const fw = freshWater(x, y, seed);
  if (fw.n < 1) return fw.deep ? 'deep' : 'shallow';
  if (b === 'ash' || b === 'toxic' || b === 'rock' || b === 'snow') return b;
  const hg = humanGround(x, y, seed, settlementsNear(x, y, seed, 60), sitesIn(x - 40, y - 40, x + 40, y + 40, seed));
  if (hg === 'urban' || (hg === 'field' && (b === 'grass' || b === 'dry'))) return hg;
  return b;
}

/** Repères de la carte : localités (toujours connues) et lieux uniques. */
export interface Marker { id: string; kind: SetKind | SiteKind; name: string; x: number; y: number; r: number; town: boolean; }
export function markersIn(x0: number, y0: number, x1: number, y1: number, seed: number, withSites: boolean): Marker[] {
  const out: Marker[] = settlementsIn(x0, y0, x1, y1, seed).map(s => ({ id: s.id, kind: s.kind, name: s.name, x: s.x, y: s.y, r: s.r, town: true }));
  if (withSites) for (const s of sitesIn(x0, y0, x1, y1, seed)) out.push({ id: s.id, kind: s.kind, name: s.name, x: s.x, y: s.y, r: s.r, town: false });
  return out;
}
