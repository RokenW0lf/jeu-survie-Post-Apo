/**
 * Relief des autres mondes, case par case à partir de la graine, généré par morceaux de 64 × 64 comme le monde infini.
 * Sols : 0, 1, 5, 11, 12, 13 terre ferme · 3 et 4 le « liquide » du monde (lave, crevasse, abîme, eau) · 6 et 7 montagne · 16 plateforme.
 */
import type { NodeId, PlaceId } from './data';
import { hash2, fbm, vnoise } from './rng';
import { ChunkGrid, ChunkSrc } from './procgen';
import { CX, CY, H, INFINITE, isBlocked, isWater, NODE_IDS, W, World, ZERO_GRID } from './world';
import type { WorldId } from './worlds';
const C = 64, M = 4;
type Pt = { x: number; y: number };
interface Patch extends Pt { r: number; n: NodeId; rich: number }
/** Gisements de chaque monde, et leur poids au tirage. */
const TABLE: Record<WorldId, [NodeId, number][]> = {
  orbite: [['rocher', 2], ['vfer', 3], ['vbauxite', 3], ['vsilice', 3], ['vglace', 3], ['vcuivre', 1.5]],
  cendre: [['viridium', 3], ['vfer', 2.5], ['rocher', 2], ['vcuivre', 1.5], ['vuranium', 1], ['solfatare', 1.2], ['coulee', 1.2]],
  givre: [['vhelium', 4], ['vglace', 3], ['rocher', 2], ['vzinc', 1], ['vetain', 1], ['vsilice', 1.5]],
  foudre: [['veclair', 4], ['vorichalque', 2.5], ['rocher', 2], ['vbauxite', 1.5], ['vsilice', 1]],
  verdance: [['vbiogel', 4], ['buisson', 2.5], ['herbes', 2], ['argile', 1.5], ['rocher', 1.5], ['vfer', 1]],
  selve: [['vseve', 4], ['vfer', 2.5], ['rocher', 1.5], ['vorichalque', 1], ['vbauxite', 1]],
};
export const WONDER: Record<WorldId, PlaceId> = { orbite: 'vieuxsat', cendre: 'templelave', givre: 'dormeur', foudre: 'phareciel', verdance: 'meregraine', selve: 'premierjardinier' };
export const SOURCE: Record<WorldId, PlaceId> = { orbite: 'grandeepave', cendre: 'grandvolcan', givre: 'oeilblizzard', foudre: 'coeurorage', verdance: 'mereronce', selve: 'coeurselve' };
export class PGen {
  private V: number; spawn: Patch[] = []; places: { id: PlaceId; x: number; y: number }[] = []; private pool: Pt; private wonder: Pt; private source: Pt;
  /** `g` = 2 : mondes vastes (3.3), gisements rares, gros et lointains. */
  constructor(public id: WorldId, public seed: number, public g = 2) {
    const V = g < 2 ? 1 : id === 'selve' ? 1.25 : W >= 768 ? 1.7 : W >= 576 ? 1.5 : 1.25; this.V = V;
    const R = (k: number) => hash2(k, 91, seed + 40), a0 = R(1) * 6.283, at = (a: number, d: number): Pt => ({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d });
    this.pool = at(a0, 20); const aw = a0 + 2 + R(2) * 2; this.wonder = at(aw, (62 + R(3) * 24) * V); this.source = at(aw + 2.4 + R(4) * 1.4, (84 + R(5) * 24) * V);
    // toujours de quoi commencer : le gisement du monde, de la pierre ou du métal, tout près de l'avant-poste
    const T = TABLE[id], put = (n: NodeId, a: number, d: number, r: number) => { if (g >= 2 && n === T[0][0] && this.spawn.some(q => q.n === n) && !(id === 'foudre' && d < 13) && !(id === 'cendre')) d *= 1.9; else if (g >= 2 && n !== T[0][0]) d *= n === 'rocher' ? 2.3 : 1.8; if (g >= 2) r *= 1.15; let p = at(a, d); if (g >= 2) for (let k = 1; k < 90; k++) { let ok = true; for (const [u, v] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (isBlocked(this.cell(Math.round(p.x + u), Math.round(p.y + v)))) ok = false; if (ok && !this.spawn.some(q => Math.hypot(q.x - p.x, q.y - p.y) < q.r + r + 2)) break; p = at(a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.14, d + Math.floor(k / 12) * 3); } /* jamais dans la lave ni dans le vide */ this.spawn.push({ ...p, r, n, rich: 2 }); };
    if (id !== 'orbite') { put(T[0][0], a0 + 0.55, 15, 2.8); if (id === 'givre' || id === 'foudre') { put(T[0][0], a0 + 1.7, 20, 3.2); put(T[0][0], a0 - 1.2, 19, 2.8); if (id === 'foudre') put(T[0][0], a0 + 3.2, 12.5, 2.4); } put(T[1][0], a0 + 2.6, 16, 2.6); put('rocher', a0 + 4.2, 15, 2.4); if (id === 'cendre') put('viridium', a0 - 0.12, 14.5, 2.2); if (id === 'givre') put('vglace', a0 + 3.4, 18, 2.4); if (id === 'verdance') put('vbiogel', a0 + 1.4, 22, 2.6); if (id === 'selve') { put('vseve', a0 + 1.5, 19, 2.8); put('vfer', a0 + 3.4, 20, 2.6); } }
    // et de chaque autre gisement, un filon sûr à bonne distance
    if (g >= 2 && id !== 'orbite') T.forEach(([n], k) => { if (!this.spawn.some(q => q.n === n)) put(n, a0 + 1 + k * 2.4 + R(30 + k), (34 + k * 6 + R(40 + k) * 12) * V / 1.8, 3.4); });
    // la merveille du monde : trois cases sur trois, sur un sol sûr
    // et la source de son péril, plus loin encore, de l'autre côté
    for (const [pt, pid] of [[this.wonder, WONDER[id]], [this.source, SOURCE[id]]] as const) { const wx = Math.round(pt.x), wy = Math.round(pt.y); let best: [number, number] | null = null;
    for (let d = 0; d < 40 && !best; d++) for (let j = -d; j <= d && !best; j++) for (let i = -d; i <= d; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; let ok = true; for (let v = 0; v < 3 && ok; v++) for (let u = 0; u < 3; u++) if (isBlocked(this.cell(wx + i + u, wy + j + v))) { ok = false; break; } if (ok) { best = [wx + i, wy + j]; break; } }
    if (best) this.places.push({ id: pid, x: best[0], y: best[1] }); }
  }
  /** Astéroïdes de la station : un au plus par carré de 24 cases ; rend [distance au bord, gisement]. */
  private rock(x: number, y: number): { d: number; n: NodeId; rich: number } | null {
    const vb = this.g >= 2, G = vb ? 32 : 24, near = vb ? 54 : 34, s = this.seed; let best: { d: number; n: NodeId; rich: number } | null = null;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = Math.floor(x / G) + i, gy = Math.floor(y / G) + j, h = hash2(gx, gy, s + 21), cx = gx * G + 6 + hash2(gx, gy, s + 22) * (G - 12), cy = gy * G + 6 + hash2(gx, gy, s + 23) * (G - 12), dc = Math.hypot(cx - CX, cy - CY);
      if (dc < 15 || (h > (vb ? 0.45 : 0.5) && dc > near)) continue; const r = (vb ? 4.2 : 3) + hash2(gx, gy, s + 24) * 3.4 + Math.min(2.5, dc / 90), d = Math.hypot(x - cx, (y - cy) * 1.12) - r * (0.8 + 0.45 * vnoise(x / 3.2, y / 3.2, s + 25));
      if (d < 0 && (!best || d < best.d)) { let tot = 0; for (const [, w] of TABLE.orbite) tot += w; let p = hash2(gx, gy, s + 26) * tot, n: NodeId = 'rocher'; for (const [k, w] of TABLE.orbite) { p -= w; if (p <= 0) { n = k; break; } } if (vb && dc <= near) n = TABLE.orbite[(((gx + gy * 3 + s) % 6) + 6) % 6][0]; best = { d, n, rich: dc < 50 ? 1 : dc < 110 ? 2 : 3 }; }
    }
    return best;
  }
  cell(x: number, y: number): number {
    const s = this.seed, id = this.id, r = Math.hypot(x - CX, y - CY), F = (sc: number, k: number, o = 3) => fbm(x / sc, y / sc, s + k, o);
    const void_ = id === 'orbite' || id === 'foudre';
    if (W !== INFINITE) { const e = Math.min(x, y, W - 1 - x, H - 1 - y); if (e < 6 + F(30, 1, 2) * 10) return void_ ? 4 : e < 5 ? 7 : 6; }
    if (id === 'orbite') { if (Math.max(Math.abs(x + 0.5 - CX), Math.abs(y + 0.5 - CY)) < 8 && Math.abs(x + 0.5 - CX) + Math.abs(y + 0.5 - CY) < 12) return 16; if (Math.hypot(x - this.wonder.x, y - this.wonder.y) < 5 || Math.hypot(x - this.source.x, y - this.source.y) < 6) return 16; const k = this.rock(x, y); return k ? (vnoise(x / 4, y / 4, s + 27) > 0.5 ? 0 : 1) : 4; }
    if (id === 'foudre') {
      const v = F(30, 2, 4) + Math.max(0, 1 - r / 26) * 0.4 + Math.max(0, 1 - Math.hypot(x - this.wonder.x, y - this.wonder.y) / 14) * 0.35 + Math.max(0, 1 - Math.hypot(x - this.source.x, y - this.source.y) / 14) * 0.35;
      if (v < 0.5) return 4; if (v < 0.515) return 2; if (v > 0.74 && r > 24) return v > 0.78 ? 7 : 6; return F(14, 3) > 0.55 ? 1 : F(20, 4) > 0.55 ? 5 : 0;
    }
    if (id === 'selve' && Math.hypot(x - this.source.x, y - this.source.y - 3) < 9) return 13; // la clairière du Cœur
    const lake = F(id === 'givre' ? 34 : 40, 5), P = Math.hypot(x - this.pool.x, y - this.pool.y) + (vnoise(x / 3, y / 3, s + 6) - 0.5) * 3;
    if (id === 'cendre') {
      if (P < 4.6 || (r > 13 && lake > 0.645)) return P < 3 || lake > 0.68 ? 4 : 3; if (r > 16 && Math.abs(F(85, 7) - 0.5) < 0.012) return 3;
      const ridge = 1 - Math.abs(F(70, 8) * 2 - 1); if (r > 26 && ridge > 0.9 && F(15, 9, 2) < 0.7) return ridge > 0.945 ? 7 : 6; const n = F(17, 10); return n > 0.6 ? 12 : n > 0.44 ? 1 : 0;
    }
    if (id === 'givre') {
      if (r > 13 && Math.abs(F(48, 11) - 0.5) < 0.0085 && F(14, 12, 2) > 0.36) return 4; if (r > 14 && lake > 0.67) return 3;
      const ridge = 1 - Math.abs(F(76, 13) * 2 - 1); if (r > 26 && ridge > 0.885 && F(16, 14, 2) < 0.68) return ridge > 0.93 ? 7 : 6; const n = F(20, 15); return n > 0.56 ? 11 : n > 0.44 ? 0 : 1;
    }
    if (r > 13 && lake > 0.62) return lake > 0.66 ? 4 : 3; if (r > 15 && Math.abs(F(62, 16) - 0.5) < 0.017) return 3; if (r > 12 && lake > 0.6) return 2;
    const ridge = 1 - Math.abs(F(80, 17) * 2 - 1); if (r > 28 && ridge > 0.935 && F(15, 18, 2) < 0.7) return ridge > 0.965 ? 7 : 6; const n = F(19, 19); return n > 0.58 ? 13 : n > 0.48 ? 5 : n > 0.4 ? 0 : 1;
  }
  private get G() { return this.g < 2 ? 17 : 46; }
  private patch(gx: number, gy: number): Patch | null {
    const s = this.seed, vb = this.g >= 2, G = this.G; if (hash2(gx, gy, s + 50) > (vb ? 0.6 : 0.42)) return null; const x = gx * G + 3 + hash2(gx, gy, s + 51) * (G - 6), y = gy * G + 3 + hash2(gx, gy, s + 52) * (G - 6), r = Math.hypot(x - CX, y - CY); if (r < (vb ? 46 : 21)) return null;
    if (isBlocked(this.cell(Math.round(x), Math.round(y)))) return null; const T = TABLE[this.id]; let tot = 0; for (const [, w] of T) tot += w; let p = hash2(gx, gy, s + 53) * tot, n = T[0][0]; for (const [k, w] of T) { p -= w; if (p <= 0) { n = k; break; } }
    return { x, y, r: (vb ? 3 : 1.9) + hash2(gx, gy, s + 54) * (vb ? 2.4 : 2.2) + Math.min(1.8, r / 130), n, rich: r < 45 * this.V ? (vb ? 2 : 1) : r < 90 * this.V ? 2 : 3 };
  }
  chunk(cx: number, cy: number): Uint8Array[] {
    const s = this.seed, id = this.id, x0 = cx * C, y0 = cy * C, A = C + 2 * M, cells = new Uint8Array(A * A); for (let j = 0; j < A; j++) for (let i = 0; i < A; i++) cells[j * A + i] = this.cell(x0 - M + i, y0 - M + j);
    const ground = new Uint8Array(C * C), node = new Uint8Array(C * C), rich = new Uint8Array(C * C), region = new Uint8Array(C * C), at = (x: number, y: number) => cells[(y - y0 + M) * A + x - x0 + M], N = (n: NodeId) => NODE_IDS.indexOf(n) + 1;
    const near: Patch[] = []; if (id !== 'orbite') { near.push(...this.spawn); const G = this.G; for (let gy = Math.floor((y0 - 9) / G); gy <= Math.floor((y0 + C + 9) / G); gy++) for (let gx = Math.floor((x0 - 9) / G); gx <= Math.floor((x0 + C + 9) / G); gx++) { const p = this.patch(gx, gy); if (p) near.push(p); } }
    const inPlace = (x: number, y: number) => this.places.some(p => x >= p.x - 1 && x <= p.x + 3 && y >= p.y - 1 && y <= p.y + 3);
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = x0 + i, y = y0 + j, k = j * C + i, g = at(x, y), r = Math.hypot(x - CX, y - CY); ground[k] = g; if (isBlocked(g) || g === 16 || r < 8 || inPlace(x, y)) continue;
      if (id === 'orbite') { const q = this.rock(x, y); if (q && q.d < -0.9 && vnoise(x / 2.4, y / 2.4, s + 28) > 0.3) { node[k] = N(q.n); rich[k] = q.d < -2.4 ? Math.min(3, q.rich + 1) : q.rich; } continue; }
      let done = false; for (const p of near) { if (Math.abs(x - p.x) > p.r + 2 || Math.abs(y - p.y) > p.r + 2) continue; const d = Math.hypot(x - p.x, y - p.y) / p.r + (vnoise(x / 2.5, y / 2.5, s + 55) - 0.5) * 0.7; if (d > 1) continue; node[k] = N(p.n); rich[k] = Math.max(1, Math.min(p.rich, 1 + Math.floor((1 - d) * p.rich * 1.2))); done = true; break; }
      if (done) continue;
      if (id === 'cendre' && r > 10) { let hot = false; for (let b = -2; b <= 2 && !hot; b++) for (let a = -2; a <= 2; a++) if (isWater(at(x + a, y + b))) { hot = true; break; } if (hot && fbm(x / 6, y / 6, s + 56) > (this.g < 2 ? 0.6 : 0.7)) { node[k] = N('viridium'); rich[k] = 2; } } // l'iridium affleure au bord des coulées
      if (id === 'selve' && r > 11) { const f = fbm(x / 13, y / 13, s + 57); if (((f > 0.43 && hash2(x, y, s + 58) < (f - 0.36) * 2.6) || hash2(x, y, s + 59) < 0.02) && this.places.every(p => Math.hypot(p.x + 1 - x, p.y + 3 - y) > 8)) { node[k] = N('arbre'); rich[k] = 1; } }
      if (id === 'verdance' && r > 9) { const f = fbm(x / 15, y / 15, s + 57); if ((f > 0.47 && hash2(x, y, s + 58) < (f - 0.4) * 2.3) || hash2(x, y, s + 59) < 0.012) { node[k] = N('arbre'); rich[k] = 1; } }
    }
    return [ground, node, rich, region];
  }
}
export function planetWorld(id: WorldId, seed: number, g = 2): World & { src: ChunkSrc } {
  const gen = new PGen(id, seed, g), src = new ChunkSrc(gen);
  return { seed, gen: g, kind: 'proc', planet: id, infinite: true, src, camp: { x: Math.round(CX) - 1, y: Math.round(CY) - 1 }, places: gen.places, cols: [], hidden: [], legacyIron: [], pass: ZERO_GRID, ground: new ChunkGrid(src, 0), node: new ChunkGrid(src, 1), rich: new ChunkGrid(src, 2), region: new ChunkGrid(src, 3) };
}
