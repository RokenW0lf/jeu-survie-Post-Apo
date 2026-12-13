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
/*
 * Inspiré de Minecraft (≥ 1.18) et de No Man's Sky :
 *  - plusieurs cartes de bruit indépendantes (continentalité, érosion, pics et vallées) combinées par des
 *    courbes (« splines ») plutôt qu'une seule altitude brute : plaines, plateaux et massifs alternent ;
 *  - « domain warping » : on déforme les coordonnées avec un autre bruit avant de lire le bruit principal,
 *    ce qui donne des côtes, des massifs et des limites de biomes fluides et organiques ;
 *  - un léger bruit fin sur l'humidité et la température pour des lisières irrégulières.
 */
const spline = (pts: number[][], v: number) => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (v - a) / (c - a); }
  return pts[pts.length - 1][1];
};
/** Déformation de l'espace (domain warping). */
function warp(x: number, y: number, scale: number, amp: number, seed: number): [number, number] {
  return [x + (fbm(x, y, scale, 3, seed) - 0.5) * 2 * amp, y + (fbm(x + 5231, y - 1307, scale, 3, seed) - 0.5) * 2 * amp];
}
// altitude de base selon la continentalité (relative au niveau de la mer)
const CONT = [[0, -0.3], [0.3, -0.12], [0.4, -0.02], [0.44, 0.004], [0.52, 0.022], [0.7, 0.05], [0.9, 0.1], [1.25, 0.17]];
// amplitude des reliefs selon l'érosion : faible érosion = massifs, forte érosion = plaines
const ERO = [[0.27, 0.78], [0.38, 0.52], [0.46, 0.22], [0.54, 0.07], [0.68, 0.01]];
/** Altitude « large » (sans les petits détails) : sert aussi à l'écoulement des rivières. */
export function heightAt(x: number, y: number, seed: number): number {
  const [wx, wy] = warp(x, y, 1700, 850, seed + 20);
  const c = (fbm(wx, wy, 2600, 5, seed + 1) - 0.5) * 3.1 + 0.46;
  const [ex, ey] = warp(x, y, 800, 260, seed + 21);
  const er = fbm(ex, ey, 1300, 3, seed + 12);
  const ridge = 1 - Math.abs(2 * fbm(ex, ey, 340, 4, seed + 3) - 1);
  const land = smoothstep(SEA - 0.02, SEA + 0.1, c);
  return SEA + spline(CONT, c) + ridge * ridge * ridge * spline(ERO, er) * land + (fbm(ex, ey, 380, 3, seed + 8) - 0.5) * 0.07 * (1 - er) * land;
}

export interface Fields { e: number; m: number; t: number; tox: number; }
export function fields(x: number, y: number, seed: number): Fields {
  const e = heightAt(x, y, seed) + (fbm(x, y, 55, 3, seed + 4) - 0.5) * 0.03;
  const a = e - SEA;
  const [cx, cy] = warp(x, y, 650, 240, seed + 22);
  const jit = (vnoise(x / 4.5, y / 4.5, seed + 23) - 0.5) * 0.07 + (vnoise(x / 17, y / 17, seed + 24) - 0.5) * 0.06;
  const m = clamp01((fbm(cx, cy, 480, 3, seed + 6) - 0.5) * 2.7 + 0.5 + (a < 0.05 ? (0.05 - a) * 2.5 : 0) + jit);
  const t = clamp01(0.56 + 0.3 * Math.sin(cy / 2600 + 1.1) + (fbm(cx, cy, 1500, 2, seed + 5) - 0.5) * 0.75 - Math.max(0, a) * 1.25 + jit * 0.6);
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
      // embouchure : la rivière s'évase en estuaire en arrivant à la mer
      const w = m.h < SEA ? riverWidth(a) * 2.6 + 2 : riverWidth(a);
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
export type BStyle = 'hutch' | 'shack' | 'izba' | 'house' | 'brick' | 'panel' | 'factory' | 'shop' | 'hospital' | 'police' | 'school' | 'church' | 'station' | 'barn'
  | 'booth' | 'tower' | 'lighthouse' | 'tent' | 'wreck' | 'cabin' | 'bunker' | 'silo' | 'gas' | 'warehouse' | 'mill';
/** Bâtiment ou objet fouillable. x, y, w, h = emprise au sol en tuiles. */
export interface Poi { id: string; type: PoiType; x: number; y: number; w: number; h: number; name: string; roof: number; style?: BStyle; floors?: number; ruin?: number; solid?: boolean;
  /** Bâtiment orienté : centre (tuiles), longueur le long de la rue, profondeur, angle de la façade, côté de la porte (+1/-1 selon l'axe de profondeur). x, y, w, h = boîte englobante. */
  ob?: { cx: number; cy: number; len: number; dep: number; ang: number; front: number }; }
/** Coins d'un bâtiment orienté (en tuiles), avec une marge. */
export function obCorners(o: NonNullable<Poi['ob']>, m = 0): number[] {
  const ux = Math.cos(o.ang), uy = Math.sin(o.ang), vx = -uy, vy = ux, L = o.len / 2 + m, D = o.dep / 2 + m;
  return [o.cx - ux * L - vx * D, o.cy - uy * L - vy * D, o.cx + ux * L - vx * D, o.cy + uy * L - vy * D, o.cx + ux * L + vx * D, o.cy + uy * L + vy * D, o.cx - ux * L + vx * D, o.cy - uy * L + vy * D];
}
/** Point dans un bâtiment (orienté ou non), avec une marge en tuiles. */
export function inBuilding(b: Poi, x: number, y: number, m = 0): boolean {
  if (!b.ob) return x >= b.x - m && x < b.x + b.w + m && y >= b.y - m && y < b.y + b.h + m;
  const o = b.ob, dx = x - o.cx, dy = y - o.cy, u = dx * Math.cos(o.ang) + dy * Math.sin(o.ang), v = -dx * Math.sin(o.ang) + dy * Math.cos(o.ang);
  return Math.abs(u) <= o.len / 2 + m && Math.abs(v) <= o.dep / 2 + m;
}
/** Deux rectangles orientés se chevauchent-ils (axes séparateurs) ? */
function obbHit(a: number[], b: number[]): boolean {
  for (const P of [a, b]) for (let i = 0; i < 4; i++) {
    const x1 = P[i * 2], y1 = P[i * 2 + 1], x2 = P[((i + 1) % 4) * 2], y2 = P[((i + 1) % 4) * 2 + 1], nx = y1 - y2, ny = x2 - x1;
    let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
    for (let k = 0; k < 4; k++) { const pa = a[k * 2] * nx + a[k * 2 + 1] * ny, pb = b[k * 2] * nx + b[k * 2 + 1] * ny; amin = Math.min(amin, pa); amax = Math.max(amax, pa); bmin = Math.min(bmin, pb); bmax = Math.max(bmax, pb); }
    if (amax < bmin || bmax < amin) return false;
  }
  return true;
}
const polyOf = (b: Poi, m: number) => b.ob ? obCorners(b.ob, m) : [b.x - m, b.y - m, b.x + b.w + m, b.y - m, b.x + b.w + m, b.y + b.h + m, b.x - m, b.y + b.h + m];

// ====================================================================== localités
export type SetKind = 'village' | 'town' | 'city' | 'metro';
export const SET_FR: Record<SetKind, string> = { village: 'village', town: 'bourg', city: 'ville', metro: 'grande ville' };
export interface Road { id: string; pts: number[]; w: number; kind: 'highway' | 'road' | 'dirt' | 'street'; minX: number; minY: number; maxX: number; maxY: number; ends?: [string, string]; }
export type DistrictType = 'center' | 'panels' | 'houses' | 'industry' | 'park';
export interface District { x: number; y: number; r: number; type: DistrictType; ang: number; }
export interface Settlement { id: string; kind: SetKind; name: string; x: number; y: number; r: number; buildings: Poi[]; streets: Road[]; districts: District[]; }

/*
 * Peuplement hiérarchique : chaque niveau a sa propre grille, de plus en plus fine.
 * Les grandes villes sont rares et très éloignées (plusieurs heures de marche), les villages nombreux.
 * Une localité évite les abords d'une localité plus importante.
 */
interface Layer { kind: SetKind; cell: number; p: number; avoid: number; cand: number; }
const LAYERS: Layer[] = [
  { kind: 'metro', cell: 4600, p: 0.6, avoid: 0, cand: 12 },
  { kind: 'city', cell: 2200, p: 0.62, avoid: 1300, cand: 10 },
  { kind: 'town', cell: 1000, p: 0.72, avoid: 500, cand: 8 },
  { kind: 'village', cell: 360, p: 0.74, avoid: 150, cand: 6 },
];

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
const KIND_R: Record<SetKind, [number, number]> = { village: [10, 14], town: [24, 32], city: [46, 60], metro: [72, 92] };
const KIND_RANK: Record<SetKind, number> = { village: 0, town: 1, city: 2, metro: 3 };

/** Intérêt d'un emplacement : plat, au bord d'une rivière ou de la mer (comme les vraies villes). */
function siteScore(x: number, y: number, seed: number): number {
  const f = fields(x, y, seed), a = f.e - SEA;
  if (a < 0.014 || a > 0.22 || f.tox > 0) return -1;
  const b = biomeOf(f);
  if (b === 'swamp' || b === 'peak' || b === 'snow') return -1;
  const fw = freshWater(x, y, seed);
  if (fw.n < 2) return -1;
  let s = 1 - a * 3;
  if (fw.dist < 40) s += 0.8;
  for (let k = 0; k < 6; k++) if (heightAt(x + Math.cos(k) * 40, y + Math.sin(k) * 40, seed) < SEA) { s += 0.5; break; }
  // relief : on évite les pentes fortes
  const sl = Math.abs(heightAt(x + 20, y, seed) - heightAt(x - 20, y, seed)) + Math.abs(heightAt(x, y + 20, seed) - heightAt(x, y - 20, seed));
  return s - sl * 8;
}
function layerCell(li: number, ci: number, cj: number, seed: number): Settlement[] {
  ensure(seed);
  const k = ck(ci, cj) * 4 + li;
  const cached = cellCache.get(k);
  if (cached) return cached;
  const L = LAYERS[li], out: Settlement[] = [];
  const sd = seed + 200 + li * 17;
  if (hash2(ci, cj, sd) < L.p) {
    let best: { x: number; y: number; s: number } | null = null;
    for (let n = 0; n < L.cand; n++) {
      const x = Math.round((ci + 0.12 + 0.76 * hash2(ci * 13 + n, cj, sd + 1)) * L.cell), y = Math.round((cj + 0.12 + 0.76 * hash2(ci, cj * 13 + n, sd + 2)) * L.cell);
      const sc = siteScore(x, y, seed) + hash2(x, y, sd + 3) * 0.3;
      if (sc > 0 && (!best || sc > best.s)) best = { x, y, s: sc };
    }
    // pas trop près d'une localité plus importante
    if (best && li > 0) {
      const R = L.avoid + 100;
      for (let lj = 0; lj < li && best; lj++)
        for (const o of layerIn(lj, best.x - R, best.y - R, best.x + R, best.y + R, seed))
          if (Math.hypot(o.x - best.x, o.y - best.y) < L.avoid + o.r) { best = null; break; }
    }
    if (best) {
      const h = hash2(ci, cj, sd + 4), [r0, r1] = KIND_R[L.kind];
      out.push({ id: `S${li}:${ci}:${cj}`, kind: L.kind, name: placeName(h, L.kind), x: best.x, y: best.y, r: Math.round(r0 + (r1 - r0) * hash2(ci, cj, sd + 5)), buildings: [], streets: [], districts: [] });
    }
  }
  cellCache.set(k, out);
  return out;
}
function layerIn(li: number, x0: number, y0: number, x1: number, y1: number, seed: number): Settlement[] {
  const c = LAYERS[li].cell, out: Settlement[] = [];
  for (let cj = Math.floor(y0 / c); cj <= Math.floor(y1 / c); cj++)
    for (let ci = Math.floor(x0 / c); ci <= Math.floor(x1 / c); ci++)
      for (const s of layerCell(li, ci, cj, seed)) if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) out.push(s);
  return out;
}
/** Localités dont le centre est dans un rectangle (en tuiles). */
export function settlementsIn(x0: number, y0: number, x1: number, y1: number, seed: number, kinds?: SetKind[]): Settlement[] {
  const out: Settlement[] = [];
  LAYERS.forEach((L, li) => { if (!kinds || kinds.includes(L.kind)) out.push(...layerIn(li, x0, y0, x1, y1, seed)); });
  return out;
}
/** Localités qui couvrent un point (avec une marge). */
export function settlementsNear(x: number, y: number, seed: number, pad = 0): Settlement[] {
  return settlementsIn(x - 140 - pad, y - 140 - pad, x + 140 + pad, y + 140 + pad, seed).filter(s => Math.hypot(s.x - x, s.y - y) < s.r * 1.45 + 12 + pad);
}

// ---------------------------------------------------------------------- routes
/*
 * Réseau hiérarchique : grandes routes entre villes, routes entre bourgs et vers la ville la plus proche,
 * chemins de terre des villages vers leurs voisins. Une route qui traverserait la mer ou un sommet
 * essaie un détour par la gauche ou la droite avant d'être abandonnée.
 */
const RULES: Record<SetKind, { range: number; picks: { to: SetKind[]; k: number }[] }> = {
  metro: { range: 7500, picks: [{ to: ['metro', 'city'], k: 4 }] },
  city: { range: 5000, picks: [{ to: ['metro', 'city'], k: 3 }] },
  town: { range: 3000, picks: [{ to: ['metro', 'city'], k: 1 }, { to: ['town'], k: 2 }] },
  village: { range: 1500, picks: [{ to: ['village', 'town'], k: 2 }] },
};
// une localité n'accepte qu'un nombre limité de routes, venant de ses voisins les plus proches
const ACCEPT: Record<SetKind, { kinds: SetKind[]; m: number; range: number }> = {
  metro: { kinds: ['metro', 'city', 'town'], m: 7, range: 7500 },
  city: { kinds: ['metro', 'city', 'town'], m: 6, range: 5000 },
  town: { kinds: ['metro', 'city', 'town', 'village'], m: 6, range: 3000 },
  village: { kinds: ['village', 'town'], m: 3, range: 1500 },
};
const MAX_RANGE: Record<SetKind, number> = { metro: 7500, city: 5000, town: 3000, village: 1500 };
function nearestOf(S: Settlement, kinds: SetKind[], R: number, seed: number): Settlement[] {
  const key = S.id + '|' + kinds.join(',') + '|' + R;
  let n = nearCache.get(key);
  if (!n) {
    n = settlementsIn(S.x - R, S.y - R, S.x + R, S.y + R, seed, kinds).filter(o => o.id !== S.id && Math.hypot(o.x - S.x, o.y - S.y) < R)
      .sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y));
    nearCache.set(key, n);
  }
  return n;
}
const accepts = (B: Settlement, A: Settlement, seed: number) => {
  const ac = ACCEPT[B.kind];
  return ac.kinds.includes(A.kind) && nearestOf(B, ac.kinds, ac.range, seed).slice(0, ac.m).some(o => o.id === A.id);
};
function chosenRoads(S: Settlement, seed: number): Road[] {
  let rs = roadsOfCache.get(S.id);
  if (rs) return rs;
  rs = [];
  const seen = new Set<string>();
  for (const pk of RULES[S.kind].picks) {
    let got = 0;
    for (const T of nearestOf(S, pk.to, RULES[S.kind].range, seed).slice(0, pk.k + 3)) {
      if (got >= pk.k) break;
      if (seen.has(T.id) || !accepts(T, S, seed)) continue;
      const r = makeRoad(S, T, seed);
      if (r) { rs.push(r); seen.add(T.id); got++; }
    }
  }
  roadsOfCache.set(S.id, rs);
  return rs;
}
function makeRoad(A: Settlement, B: Settlement, seed: number): Road | null {
  const [P, Q] = A.id < B.id ? [A, B] : [B, A];
  const id = `R${P.id}|${Q.id}`;
  if (roadCache.has(id)) return roadCache.get(id)!;
  const dx = Q.x - P.x, dy = Q.y - P.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const h = hashStr(id), h2 = hash2(h, 2, seed) - 0.5, h3 = hash2(h, 3, seed) - 0.5;
  const N = Math.max(6, Math.ceil(L / 22));
  let road: Road | null = null;
  for (const bend of [hash2(h, 1, seed) - 0.5, 0.55, -0.55, 1.1, -1.1]) {
    const amp = Math.min(L * 0.4, Math.max(46, L * 0.13)), pts: number[] = [];
    for (let s = 0; s <= N; s++) {
      const t = s / N;
      const off = amp * (Math.sin(Math.PI * t) * bend * 0.9 + Math.sin(2 * Math.PI * t) * h2 * 0.35 + Math.sin(6 * Math.PI * t) * h3 * 0.06);
      pts.push(P.x + dx * t + nx * off, P.y + dy * t + ny * off);
    }
    if (!roadValid(pts, seed)) continue;
    // la route s'arrête à l'entrée des bourgs et des villes : une avenue prend le relais jusqu'au centre
    let cut = clipAt(pts, P, false);
    cut = clipAt(cut, Q, true);
    if (cut.length < 4 || Math.hypot(cut[cut.length - 2] - cut[0], cut[cut.length - 1] - cut[1]) < 8) continue;
    pts.length = 0; pts.push(...cut);
    const ra = KIND_RANK[A.kind], rb = KIND_RANK[B.kind], lo = Math.min(ra, rb), hi = Math.max(ra, rb);
    const kind = lo >= 2 ? 'highway' : lo >= 1 || hi >= 2 ? 'road' : 'dirt';
    road = withBox({ id, pts, w: kind === 'highway' ? 3.4 : kind === 'road' ? 2.6 : 2, kind, minX: 0, minY: 0, maxX: 0, maxY: 0, ends: [P.id, Q.id] });
    break;
  }
  roadCache.set(id, road);
  return road;
}
/** Coupe une ligne au bord d'une localité (bourg et plus) : point d'entrée exact sur le cercle. fromEnd = côté fin. */
function clipAt(pts: number[], S: Settlement, fromEnd: boolean): number[] {
  if (S.kind === 'village') return pts;
  const P = fromEnd ? reversePts(pts) : pts, R = S.r * 0.95;
  let q = 0;
  while (q < P.length && Math.hypot(P[q] - S.x, P[q + 1] - S.y) < R) q += 2;
  if (q === 0 || q >= P.length) return pts;
  const ax = P[q - 2], ay = P[q - 1], bx = P[q], by = P[q + 1];
  let lo = 0, hi = 1;
  for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (Math.hypot(ax + (bx - ax) * m - S.x, ay + (by - ay) * m - S.y) < R) lo = m; else hi = m; }
  const out = [ax + (bx - ax) * hi, ay + (by - ay) * hi, ...P.slice(q)];
  return fromEnd ? reversePts(out) : out;
}
function reversePts(p: number[]) { const o: number[] = []; for (let q = p.length - 2; q >= 0; q -= 2) o.push(p[q], p[q + 1]); return o; }
function roadValid(pts: number[], seed: number) {
  let wet = 0;
  for (let q = 0; q + 3 < pts.length; q += 2) {
    const sl = Math.hypot(pts[q + 2] - pts[q], pts[q + 3] - pts[q + 1]), n = Math.ceil(sl / 5);
    for (let s = 0; s < n; s++) {
      const t = s / n, e = heightAt(lerp(pts[q], pts[q + 2], t), lerp(pts[q + 1], pts[q + 3], t), seed);
      if (e < SEA) { if (++wet >= 2) return false; } else wet = 0;
      if (e - SEA > 0.42) return false;
    }
  }
  return true;
}
function withBox(r: Road): Road {
  r.minX = Infinity; r.minY = Infinity; r.maxX = -Infinity; r.maxY = -Infinity;
  for (let q = 0; q < r.pts.length; q += 2) { r.minX = Math.min(r.minX, r.pts[q]); r.maxX = Math.max(r.maxX, r.pts[q]); r.minY = Math.min(r.minY, r.pts[q + 1]); r.maxY = Math.max(r.maxY, r.pts[q + 1]); }
  r.minX -= r.w; r.minY -= r.w; r.maxX += r.w; r.maxY += r.w;
  return r;
}
/** Routes (entre localités) et rues qui touchent un rectangle. */
export function roadsIn(x0: number, y0: number, x1: number, y1: number, seed: number, streets = true): Road[] {
  const seen = new Set<string>(), out: Road[] = [];
  LAYERS.forEach((L, li) => {
    const R = MAX_RANGE[L.kind];
    for (const S of layerIn(li, x0 - R, y0 - R, x1 + R, y1 + R, seed))
      for (const r of chosenRoads(S, seed)) if (!seen.has(r.id) && r.maxX >= x0 && r.minX <= x1 && r.maxY >= y0 && r.minY <= y1) { seen.add(r.id); out.push(r); }
  });
  if (streets) for (const S of settlementsIn(x0 - 140, y0 - 140, x1 + 140, y1 + 140, seed)) {
    layout(S, seed);
    for (const r of S.streets) if (r.maxX >= x0 && r.minX <= x1 && r.maxY >= y0 && r.minY <= y1) out.push(r);
  }
  return out;
}
/** Routes qui arrivent à une localité. */
export function roadsOf(S: Settlement, seed: number): Road[] {
  const R = S.r * 1.2 + 4;
  return roadsIn(S.x - R, S.y - R, S.x + R, S.y + R, seed, false).filter(r => r.ends?.includes(S.id));
}
export function roadDist(x: number, y: number, seed: number): { d: number; road: Road | null } {
  let best = Infinity, road: Road | null = null;
  for (const r of roadsIn(x - 30, y - 30, x + 30, y + 30, seed, false)) { const d = distPoly(x, y, r.pts); if (d < best) { best = d; road = r; } }
  return { d: best, road };
}

// ---------------------------------------------------------------------- plan des localités
const isWet = (x: number, y: number, seed: number) => heightAt(x, y, seed) < SEA + 0.006 || freshWater(x, y, seed).n < 1.6;
/** Grille spatiale pour tester vite les chevauchements de bâtiments. */
class Occ {
  private g = new Map<number, Poi[]>();
  private key(i: number, j: number) { return (i + 30000) * 60000 + (j + 30000); }
  hits(c: Poi) {
    const pc = polyOf(c, 0.5);
    for (let j = Math.floor((c.y - 1) / 8); j <= Math.floor((c.y + c.h + 1) / 8); j++) for (let i = Math.floor((c.x - 1) / 8); i <= Math.floor((c.x + c.w + 1) / 8); i++)
      for (const b of this.g.get(this.key(i, j)) || []) if (c.x < b.x + b.w + 1 && c.x + c.w + 1 > b.x && c.y < b.y + b.h + 1 && c.y + c.h + 1 > b.y && obbHit(pc, polyOf(b, 0.5))) return true;
    return false;
  }
  add(b: Poi) { for (let j = Math.floor(b.y / 8); j <= Math.floor((b.y + b.h) / 8); j++) for (let i = Math.floor(b.x / 8); i <= Math.floor((b.x + b.w) / 8); i++) { const k = this.key(i, j); (this.g.get(k) || this.g.set(k, []).get(k)!).push(b); } }
}
function rectFree(c: Poi, seed: number, roads: Road[], occ: Occ) {
  const { x, y, w, h } = c;
  if (occ.hits(c)) return false;
  const pc = polyOf(c, 0);
  for (let k = 0; k < 4; k++) if (isWet(pc[k * 2], pc[k * 2 + 1], seed)) return false;
  if (isWet(x + w / 2, y + h / 2, seed)) return false;
  for (const r of roads) {
    const m = r.w / 2 + 0.4, ax = x - m, ay = y - m, bx = x + w + m, by = y + h + m;
    if (r.maxX < ax || r.minX > bx || r.maxY < ay || r.minY > by) continue;
    for (let q = 0; q + 3 < r.pts.length; q += 2) {
      const sx = r.pts[q], sy = r.pts[q + 1], dx = r.pts[q + 2] - sx, dy = r.pts[q + 3] - sy;
      if (Math.max(sx, sx + dx) < ax || Math.min(sx, sx + dx) > bx || Math.max(sy, sy + dy) < ay || Math.min(sy, sy + dy) > by) continue;
      const n = Math.ceil(Math.hypot(dx, dy) * 2);
      for (let s = 0; s <= n; s++) { const px = sx + dx * s / n, py = sy + dy * s / n; if (px > ax && px < bx && py > ay && py < by && inBuilding(c, px, py, m)) return false; }
    }
  }
  return true;
}
const NAMES: Record<BStyle, string[]> = {
  hutch: ['Clapier'], shack: ['Cabane'], izba: ['Isba abandonnée', 'Maison de bois', 'Isba effondrée'], house: ['Maison en ruines', 'Maison abandonnée', 'Datcha'], brick: ['Maison de briques', 'Maison bourgeoise', 'Immeuble ancien'],
  panel: ['Immeuble éventré', 'Immeuble d\'habitation', 'Barre d\'immeubles'], factory: ['Usine désaffectée', 'Atelier mécanique', 'Combinat'], shop: ['Magasin pillé', 'Épicerie', 'Gastronom'],
  hospital: ['Hôpital'], police: ['Commissariat'], school: ['École'], church: ['Église'], station: ['Gare'], barn: ['Grange'], booth: ['Poste de contrôle'],
  tower: ['Tour de guet'], lighthouse: ['Phare'], tent: ['Tente abandonnée'], wreck: ['Épave'], cabin: ['Cabane de chasseur'], bunker: ['Bunker'], silo: ['Silo à grain'],
  gas: ['Station-service'], warehouse: ['Entrepôt'], mill: ['Moulin'],
};
const STYLE_TYPE: Record<BStyle, PoiType> = { hutch: 'cabin', shack: 'cabin', izba: 'house', house: 'house', brick: 'house', panel: 'apart', factory: 'factory', shop: 'shop', hospital: 'medical', police: 'military',
  school: 'house', church: 'church', station: 'shop', barn: 'farm', booth: 'military', tower: 'cabin', lighthouse: 'house', tent: 'crate', wreck: 'wreck', cabin: 'cabin',
  bunker: 'military', silo: 'farm', gas: 'gas', warehouse: 'factory', mill: 'farm' };
const FLOORS: Record<BStyle, [number, number]> = { hutch: [1, 1], shack: [1, 1], izba: [1, 1], house: [1, 1], brick: [1, 3], panel: [4, 5], factory: [2, 2], shop: [1, 2], hospital: [3, 4], police: [2, 2], school: [2, 3],
  church: [1, 1], station: [2, 2], barn: [1, 1], booth: [1, 1], tower: [3, 3], lighthouse: [5, 5], tent: [1, 1], wreck: [1, 1], cabin: [1, 1], bunker: [1, 1], silo: [3, 3], gas: [1, 1], warehouse: [2, 2], mill: [2, 2] };
export function mkBuilding(id: string, style: BStyle, x: number, y: number, w: number, h: number, rng: RNG, floors?: number): Poi {
  const [f0, f1] = FLOORS[style];
  return { id, type: STYLE_TYPE[style], x, y, w, h, name: rng.pick(NAMES[style]), roof: rng.next(), style, floors: floors ?? rng.int(f0, f1), ruin: rng.next(), solid: style !== 'tent' && style !== 'wreck' };
}
/** Coupe une ligne là où elle passe dans l'eau (sauf grands axes, qui gardent leurs ponts). */
function splitDry(pts: number[], seed: number, minLen = 5): number[][] {
  const runs: number[][] = [];
  let cur: number[] = [];
  for (let q = 0; q < pts.length; q += 2) {
    if (isWet(pts[q], pts[q + 1], seed)) { if (cur.length >= 4) runs.push(cur); cur = []; }
    else cur.push(pts[q], pts[q + 1]);
  }
  if (cur.length >= 4) runs.push(cur);
  return runs.filter(r => Math.hypot(r[r.length - 2] - r[0], r[r.length - 1] - r[1]) >= minLen);
}
/** Quartier qui contient un point (le plus « proche » relativement à sa taille), ou null hors de la ville. */
export function districtAt(S: Settlement, x: number, y: number, seed: number): District | null {
  let best: District | null = null, bv = 1;
  for (const d of S.districts) {
    const v = Math.hypot(x - d.x, y - d.y) / d.r * (0.88 + 0.24 * vnoise(x / 11, y / 11, seed + 230));
    if (v < bv) { bv = v; best = d; }
  }
  return best;
}
/*
 * Plan organique d'une localité (inspiré de CityEngine) :
 *  1. les routes qui arrivent servent de grands axes ;
 *  2. la ville est découpée en quartiers (centre ancien, barres d'immeubles, maisons, usines, parcs),
 *     chacun avec sa propre orientation de rues, alignée sur l'axe le plus proche ;
 *  3. les rues secondaires sont tracées dans chaque quartier et s'arrêtent au bord de l'eau ;
 *  4. les bâtiments s'alignent le long des rues, selon le type de quartier.
 * Les villes s'adaptent donc au terrain : rivière, côte, pentes.
 */
export function layout(S: Settlement, seed: number): Settlement {
  if (layoutDone.has(S.id)) return S;
  layoutDone.add(S.id);
  const rng = new RNG(hashStr(S.id) ^ seed);
  const roads = roadsOf(S, seed);
  const B: Poi[] = [], streets: Road[] = [], occ = new Occ();
  // point d'entrée de chaque route (le bout le plus proche du centre) et direction d'arrivée
  const entries = roads.map(r => {
    const n = r.pts.length, d0 = Math.hypot(r.pts[0] - S.x, r.pts[1] - S.y), d1 = Math.hypot(r.pts[n - 2] - S.x, r.pts[n - 1] - S.y);
    const P = d0 <= d1 ? r.pts : reversePts(r.pts);
    let k = 2; while (k < P.length - 2 && Math.hypot(P[k] - P[0], P[k + 1] - P[1]) < 6) k += 2;
    return { x: P[0], y: P[1], inx: P[0] - P[k], iny: P[1] - P[k + 1], w: r.w, ang: Math.atan2(P[k + 1] - S.y, P[k] - S.x) };
  });
  const axes = entries.map(e => e.ang);
  if (!axes.length) axes.push(rng.next() * Math.PI * 2);
  const street = (pts: number[], w: number, kind: Road['kind'], id: string) => { for (const run of splitDry(pts, seed)) streets.push(withBox({ id: `${id}:${streets.length}`, pts: run, w, kind, minX: 0, minY: 0, maxX: 0, maxY: 0 })); };
  const place = (style: BStyle, x: number, y: number, w: number, h: number, floors?: number, ob?: Poi['ob']) => {
    let b: Poi;
    if (ob) {
      const pc = obCorners(ob);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let k = 0; k < 4; k++) { x0 = Math.min(x0, pc[k * 2]); x1 = Math.max(x1, pc[k * 2]); y0 = Math.min(y0, pc[k * 2 + 1]); y1 = Math.max(y1, pc[k * 2 + 1]); }
      b = mkBuilding(`b:${S.id}:${B.length}`, style, Math.floor(x0), Math.floor(y0), Math.ceil(x1) - Math.floor(x0), Math.ceil(y1) - Math.floor(y0), rng, floors);
      b.ob = ob;
    } else b = mkBuilding(`b:${S.id}:${B.length}`, style, Math.round(x), Math.round(y), w, h, rng, floors);
    if (!rectFree(b, seed, roads.concat(streets), occ)) return false;
    B.push(b); occ.add(b); return true;
  };
  /** Bâtiments le long d'une rue, des deux côtés. */
  const alongStreet = (r: Road, pick: (x: number, y: number) => { style: BStyle; len: number; depth: number; gap: number; floors?: number; p: number } | null) => {
    for (let q = 0; q + 3 < r.pts.length; q += 2) {
      const ax = r.pts[q], ay = r.pts[q + 1], dx = r.pts[q + 2] - ax, dy = r.pts[q + 3] - ay, L = Math.hypot(dx, dy);
      if (L < 1) continue;
      const ux = dx / L, uy = dy / L;
      // angle de la rue (presque droit -> parfaitement droit, pour des pixels nets)
      let ang = Math.atan2(uy, ux);
      const snap = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(ang - snap) < 0.09) ang = snap;
      for (let t = 1; t < L - 1;) {
        const px = ax + ux * t + ux * 0.5, py = ay + uy * t, o = pick(px, py);
        if (!o) { t += 4; continue; }
        for (const side of [-1, 1]) {
          if (!rng.chance(o.p)) continue;
          // bâtiment aligné sur la rue, porte tournée vers elle
          const mk = (len: number, style: BStyle, floors?: number) => {
            const off = r.w / 2 + 0.9 + o.depth / 2, cx = px + ux * len / 2 - uy * off * side, cy = py + uy * len / 2 + ux * off * side;
            return place(style, 0, 0, 0, 0, floors, { cx, cy, len, dep: o.depth, ang, front: -side });
          };
          if (!mk(o.len, o.style, o.floors) && o.len > 4) mk(Math.max(3, o.len - 3), o.style === 'panel' ? 'brick' : o.style, o.style === 'panel' ? 3 : o.floors);
        }
        t += o.len + o.gap;
      }
    }
  };
  if (S.kind === 'village') {
    // maisons le long des routes qui arrivent, plus une ou deux ruelles qui partent de la rue principale
    const lanes: Road[] = [];
    for (const a of axes) lanes.push(withBox({ id: 'ax', pts: [S.x, S.y, S.x + Math.cos(a) * (S.r + 6), S.y + Math.sin(a) * (S.r + 6)], w: 2, kind: 'dirt', minX: 0, minY: 0, maxX: 0, maxY: 0 }));
    if (axes.length < 2) street([S.x, S.y, S.x - Math.cos(axes[0]) * (S.r + 4), S.y - Math.sin(axes[0]) * (S.r + 4)], 2, 'dirt', `st:${S.id}:v`);
    const nl = rng.int(1, 2);
    for (let i = 0; i < nl; i++) {
      const a = axes[i % axes.length], d = rng.range(3, S.r * 0.7), b = a + (rng.chance(0.5) ? 1 : -1) * rng.range(1.1, 1.9);
      const sx = S.x + Math.cos(a) * d, sy = S.y + Math.sin(a) * d, L = rng.range(8, S.r);
      street([sx, sy, sx + Math.cos(b) * L * 0.5 + rng.range(-2, 2), sy + Math.sin(b) * L * 0.5 + rng.range(-2, 2), sx + Math.cos(b) * L, sy + Math.sin(b) * L], 2, 'dirt', `st:${S.id}:l`);
    }
    for (const r of lanes.concat(streets)) alongStreet(r, () => ({ style: rng.chance(0.72) ? 'izba' : 'house', len: rng.int(3, 4), depth: 3, gap: rng.int(1, 3), p: 0.82 }));
    if (rng.chance(0.5)) place('shop', S.x + rng.int(2, 5), S.y + rng.int(-7, -5), 4, 3);
    if (rng.chance(0.35)) place('church', S.x + rng.int(-9, -6), S.y + rng.int(3, 6), 3, 4);
    if (rng.chance(0.5)) place('barn', S.x + rng.int(-S.r, S.r), S.y + rng.int(-S.r, S.r), 5, 4);
    S.districts = [{ x: S.x, y: S.y, r: S.r, type: 'houses', ang: axes[0] }];
  } else {
    // ---- quartiers
    const nD = S.kind === 'town' ? 5 : S.kind === 'city' ? 9 : 14;
    const D: District[] = [];
    const indAng = rng.next() * Math.PI * 2;
    for (let i = 0; i < nD * 3 && D.length < nD; i++) {
      const a = i === 0 ? 0 : rng.next() * Math.PI * 2, dist = i === 0 ? 0 : Math.sqrt(rng.next()) * S.r * 0.8;
      const x = S.x + Math.cos(a) * dist, y = S.y + Math.sin(a) * dist;
      if (isWet(x, y, seed) || D.some(d => Math.hypot(d.x - x, d.y - y) < S.r * 0.26)) continue;
      const z = dist / S.r, near = Math.abs(((a - indAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.8;
      let type: DistrictType = i === 0 ? 'center' : z > 0.45 && near && S.kind !== 'town' ? 'industry' : rng.chance(0.08) ? 'park'
        : S.kind !== 'town' && z < 0.75 && rng.chance(0.7) ? 'panels' : 'houses';
      if (S.kind === 'town' && type === 'panels') type = 'houses';
      // orientation : celle de l'axe le plus proche, ou un peu au hasard pour les vieux quartiers
      let ang = axes.reduce((b, ax) => Math.abs(Math.sin(ax - a)) < Math.abs(Math.sin(b - a)) ? ax : b, axes[0]);
      ang += type === 'houses' || type === 'center' ? rng.range(-0.25, 0.25) : rng.range(-0.08, 0.08);
      D.push({ x, y, r: S.r * (i === 0 ? 0.42 : rng.range(0.32, 0.5)), type, ang });
    }
    S.districts = D;
    // ---- place centrale et avenues : chaque route se prolonge en courbe douce depuis l'entrée jusqu'à la place
    const plazaR = S.kind === 'town' ? 5 : S.kind === 'city' ? 8 : 11;
    { const pts: number[] = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2; pts.push(S.x + Math.cos(a) * plazaR, S.y + Math.sin(a) * plazaR); }
      streets.push(withBox({ id: `st:${S.id}:place`, pts, w: 2.4, kind: 'street', minX: 0, minY: 0, maxX: 0, maxY: 0 })); }
    entries.forEach((e, i) => {
      const L = Math.hypot(e.inx, e.iny) || 1, ux = e.inx / L, uy = e.iny / L;
      const ca = Math.atan2(e.y - S.y, e.x - S.x) + rng.range(-0.35, 0.35);
      const cx = S.x + Math.cos(ca) * plazaR, cy = S.y + Math.sin(ca) * plazaR;
      const len = Math.hypot(e.x - cx, e.y - cy), kx = e.x + ux * len * 0.45, ky = e.y + uy * len * 0.45;
      const pts: number[] = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; pts.push(a * e.x + b * kx + c * cx, a * e.y + b * ky + c * cy); }
      streets.push(withBox({ id: `st:${S.id}:av${i}`, pts, w: Math.max(2.6, e.w), kind: 'street', minX: 0, minY: 0, maxX: 0, maxY: 0 }));
    });
    // ---- périphérique (villes)
    if (S.kind === 'metro') {
      const rr = S.r * 0.62, pts: number[] = [];
      for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI * 2, r = rr * (0.85 + 0.3 * vnoise(Math.cos(a) * 2 + 7, Math.sin(a) * 2, seed + 240)); pts.push(S.x + Math.cos(a) * r, S.y + Math.sin(a) * r); }
      street(pts, S.kind === 'metro' ? 3 : 2.6, 'street', `st:${S.id}:ring`);
    }
    // ---- rues secondaires de chaque quartier, dans son propre repère ; elles s'arrêtent au bord des avenues (carrefours en T)
    const majors = streets.slice();
    const nearMajor = (x: number, y: number) => majors.some(m => x > m.minX - 2 && x < m.maxX + 2 && y > m.minY - 2 && y < m.maxY + 2 && distPoly(x, y, m.pts) < m.w / 2 + 1.4);
    const SP: Record<DistrictType, [number, number]> = { center: [12, 15], panels: [16, 22], houses: [11, 17], industry: [17, 22], park: [0, 0] };
    for (const d of D) {
      if (d.type === 'park') continue;
      const [sa, sb] = SP[d.type], cu = Math.cos(d.ang), su = Math.sin(d.ang), span = d.r * 1.25;
      for (const [step, along] of [[sa, true], [sb, false]] as [number, boolean][]) {
        for (let k = -Math.floor(span / step); k <= Math.floor(span / step); k++) {
          const off = k * step + (along ? 0 : step / 2);
          let run: number[] = [];
          const flush = () => { if (run.length >= 4) street(run, d.type === 'center' ? 2.2 : 2, 'street', `st:${S.id}:${D.indexOf(d)}`); run = []; };
          for (let t = -span; t <= span; t += 2) {
            const u = along ? t : off, v = along ? off : t;
            const wob = d.type === 'houses' ? Math.sin(t / 9 + k) * 1.2 : 0;
            const x = d.x + cu * u - su * (v + wob), y = d.y + su * u + cu * (v + wob);
            if (districtAt(S, x, y, seed) === d && !nearMajor(x, y)) run.push(x, y); else flush();
          }
          flush();
        }
      }
    }
    // ---- bâtiments : d'abord les bâtiments publics près du centre, puis le long des rues selon le quartier
    const specials: [BStyle, number, number][] = S.kind === 'town'
      ? [['shop', 6, 4], ['police', 6, 4], ['school', 7, 4], ['church', 4, 5], ['shop', 5, 4], ['station', 8, 4]]
      : [['hospital', 10, 6], ['police', 8, 5], ['shop', 9, 5], ['school', 9, 5], ['station', 11, 4], ['church', 4, 6], ['shop', 7, 4], ['hospital', 8, 5], ['school', 8, 5]];
    const center = D[0];
    for (const [st, w, h] of specials) for (let tries = 0; tries < 25; tries++) {
      const a = rng.next() * Math.PI * 2, dd = rng.next() * center.r * 1.1;
      if (place(st, center.x + Math.cos(a) * dd - w / 2, center.y + Math.sin(a) * dd - h / 2, w, h)) break;
    }
    const pick = (x: number, y: number) => {
      const d = districtAt(S, x, y, seed);
      if (!d) return null;
      switch (d.type) {
        case 'center': return rng.chance(0.25) ? { style: 'shop' as BStyle, len: rng.int(5, 7), depth: 4, gap: 1, p: 0.9 } : { style: 'brick' as BStyle, len: rng.int(4, 7), depth: rng.int(3, 4), gap: rng.int(0, 1), p: 0.9, floors: rng.int(2, 3) };
        case 'panels': return { style: 'panel' as BStyle, len: rng.int(8, 12), depth: 3, gap: rng.int(2, 4), p: 0.92, floors: S.kind === 'metro' ? rng.int(5, 9) : rng.int(4, 5) };
        case 'houses': return { style: (S.kind === 'town' && rng.chance(0.45) ? 'izba' : rng.chance(0.5) ? 'house' : 'brick') as BStyle, len: rng.int(3, 4), depth: 3, gap: rng.int(1, 2), p: 0.9, floors: 1 };
        case 'industry': return rng.chance(0.5) ? { style: 'factory' as BStyle, len: rng.int(9, 13), depth: rng.int(6, 8), gap: 3, p: 0.7, floors: 2 } : { style: 'warehouse' as BStyle, len: rng.int(7, 11), depth: rng.int(3, 4), gap: 2, p: 0.75 };
        default: return null;
      }
    };
    for (const r of streets) alongStreet(r, pick);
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
    const inTown = settlementsIn(x - 180, y - 180, x + 180, y + 180, seed).some(s => Math.hypot(s.x - x, s.y - y) < s.r * 1.45 + 22);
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
/** Influence humaine sur le sol : quartier bâti (béton) ou champ cultivé. Les champs ne sont pas un biome : c'est un aménagement. */
export function humanGround(x: number, y: number, seed: number, near: Settlement[], sites: Site[]): 'urban' | 'field' | null {
  for (const s of near) {
    const d = Math.hypot(x - s.x, y - s.y);
    if (d > s.r * 3.2 + 10) continue;
    if (s.kind !== 'village') {
      layout(s, seed);
      const dd = districtAt(s, x, y, seed);
      if (dd) return dd.type === 'park' ? null : 'urban';
    }
    if (s.kind !== 'metro' && d > s.r * (s.kind === 'village' ? 0.9 : 1.3) && d < s.r * (s.kind === 'village' ? 2.8 : 2.3) + 8 && vnoise(x / 16, y / 16, seed + 221) > 0.42) return 'field';
  }
  for (const st of sites) if (st.kind === 'farm' && Math.hypot(x - st.x, y - st.y) < 34 && vnoise(x / 14, y / 14, seed + 222) > 0.35) return 'field';
  return null;
}
/** Biome complet d'une tuile (rivières, lacs, villes compris). Plus lent : à utiliser ponctuellement. */
export function terrainAt(tx: number, ty: number, seed: number): Biome {
  ensure(seed);
  const x = tx + 0.5, y = ty + 0.5;
  const f = fields(x, y, seed);
  const b = biomeOf(f);
  if (isWater(b) || b === 'peak') return b;
  const fw = freshWater(x, y, seed);
  if (fw.n < 1) return fw.deep ? 'deep' : 'shallow';
  if (b === 'ash' || b === 'toxic' || b === 'rock' || b === 'snow') return b;
  if (humanGround(x, y, seed, settlementsNear(x, y, seed, 60), []) === 'urban') return 'urban';
  return b;
}

/** Repères de la carte : localités (toujours connues) et lieux uniques. */
export interface Marker { id: string; kind: SetKind | SiteKind; name: string; x: number; y: number; r: number; town: boolean; }
export function markersIn(x0: number, y0: number, x1: number, y1: number, seed: number, withSites: boolean): Marker[] {
  const out: Marker[] = settlementsIn(x0, y0, x1, y1, seed).map(s => ({ id: s.id, kind: s.kind, name: s.name, x: s.x, y: s.y, r: s.r, town: true }));
  if (withSites) for (const s of sitesIn(x0, y0, x1, y1, seed)) out.push({ id: s.id, kind: s.kind, name: s.name, x: s.x, y: s.y, r: s.r, town: false });
  return out;
}
