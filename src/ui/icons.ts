/**
 * Icônes d'objets en pixel art 24 × 24, dessinées par formes simples puis ombrées comme le monde :
 * lumière venant du nord-ouest, contour sombre teinté (pas de noir pur), léger grain.
 */
import type { ItemId } from '../game/items';

type C = [number, number, number];
const S = 24;
const hex = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

class Ico {
  d = new Float32Array(S * S * 4);
  set(x: number, y: number, c: C, l = 1, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= S || y >= S) return;
    const i = (y * S + x) * 4, g = 0.95 + 0.1 * hash(x, y, 7);
    for (let k = 0; k < 3; k++) this.d[i + k] = this.d[i + k] * (1 - a) + Math.min(255, c[k] * l * g) * a;
    this.d[i + 3] = Math.max(this.d[i + 3], a);
  }
  /** Volume arrondi (ellipse) éclairé du haut-gauche. */
  ell(cx: number, cy: number, rx: number, ry: number, col: string, spec = true) {
    const c = hex(col);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, r = nx * nx + ny * ny;
      if (r > 1) continue;
      let l = 1 + 0.42 * (-nx * 0.6 - ny * 0.8) - (r > 0.7 ? 0.12 : 0);
      if (spec && Math.abs(nx + 0.4) < 0.18 && Math.abs(ny + 0.45) < 0.18) l = 1.5;
      this.set(x, y, c, l);
    }
  }
  /** Boîte : 'cyl' = cylindre vertical, 'h' = cylindre horizontal, sinon face plate éclairée en haut à gauche. */
  box(x0: number, y0: number, w: number, h: number, col: string, mode: 'cyl' | 'h' | 'flat' = 'flat') {
    const c = hex(col);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const u = (x - x0 + 0.5) / w, v = (y - y0 + 0.5) / h;
      let l = mode === 'cyl' ? 1.25 - 0.55 * u + (u > 0.2 && u < 0.32 ? 0.2 : 0) : mode === 'h' ? 1.25 - 0.55 * v + (v > 0.15 && v < 0.3 ? 0.2 : 0) : 1.12 - 0.22 * u - 0.18 * v;
      if (mode === 'flat' && (x === x0 || y === y0)) l += 0.15;
      if (mode === 'flat' && (x === x0 + w - 1 || y === y0 + h - 1)) l -= 0.15;
      this.set(x, y, c, l);
    }
  }
  poly(pts: number[], col: string, flat = false) {
    const c = hex(col); let y0 = 99, y1 = -1, x0 = 99, x1 = -1;
    for (let k = 0; k < pts.length; k += 2) { x0 = Math.min(x0, pts[k]); x1 = Math.max(x1, pts[k]); y0 = Math.min(y0, pts[k + 1]); y1 = Math.max(y1, pts[k + 1]); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; const px = x + 0.5, py = y + 0.5;
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
        if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
      }
      if (ins) this.set(x, y, c, flat ? 1 : 1.15 - 0.2 * (x - x0) / Math.max(1, x1 - x0) - 0.15 * (y - y0) / Math.max(1, y1 - y0));
    }
  }
  /** Trait épais arrondi (manche, canon…), éclairé sur son côté haut-gauche. */
  line(x0: number, y0: number, x1: number, y1: number, w: number, col: string) {
    const c = hex(col), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2), nx = -dy / L, ny = dx / L;
    const s = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
    for (let y = Math.floor(Math.min(y0, y1) - w); y <= Math.max(y0, y1) + w; y++) for (let x = Math.floor(Math.min(x0, x1) - w); x <= Math.max(x0, x1) + w; x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L2)), ex = x + 0.5 - (x0 + dx * t), ey = y + 0.5 - (y0 + dy * t);
      if (ex * ex + ey * ey > (w / 2) ** 2) continue;
      const side = (ex * nx + ey * ny) / (w / 2) * s;
      this.set(x, y, c, 1 + 0.35 * side);
    }
  }
  dot(x: number, y: number, col: string, l = 1) { this.set(x, y, hex(col), l); }
  canvas(): HTMLCanvasElement {
    // contour : pixels vides touchant l'objet → teinte la plus sombre voisine, très assombrie
    const out = new Uint8ClampedArray(S * S * 4), d = this.d;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      if (d[i + 3] > 0) { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; out[i + 3] = Math.round(d[i + 3] * 255); continue; }
      let best = -1, br = 0, bg = 0, bb = 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
        const k = (Y * S + X) * 4; if (d[k + 3] <= 0) continue;
        const lum = 1000 - (d[k] + d[k + 1] + d[k + 2]); if (lum > best) { best = lum; br = d[k]; bg = d[k + 1]; bb = d[k + 2]; }
      }
      if (best >= 0) { out[i] = br * 0.3 + 8; out[i + 1] = bg * 0.3 + 6; out[i + 2] = bb * 0.3 + 5; out[i + 3] = 255; }
    }
    const c = document.createElement('canvas'); c.width = c.height = S;
    c.getContext('2d')!.putImageData(new ImageData(out, S, S), 0, 0);
    return c;
  }
}

const bottle = (g: Ico, glass: string, water: string | null, label?: string) => {
  g.box(10, 2, 4, 2, '#5a5048'); g.box(10, 4, 4, 4, glass, 'cyl');
  g.poly([10, 8, 14, 8, 17, 10, 7, 10], glass);
  g.box(7, 10, 10, 12, glass, 'cyl');
  if (water) g.box(7, 13, 10, 9, water, 'cyl');
  if (label) { g.box(7, 14, 10, 5, label, 'cyl'); g.box(9, 16, 6, 1, '#a83a2a'); }
  g.box(8, 11, 1, 9, '#e0f0f0'); // reflet
};

const DRAW: Record<ItemId, (g: Ico) => void> = {
  conserve: g => { g.box(6, 6, 12, 15, '#8a8a86', 'cyl'); g.box(6, 10, 12, 7, '#9a3a2a', 'cyl'); g.box(9, 12, 6, 3, '#c8a040', 'cyl'); g.ell(12, 6, 6, 2, '#b0b0aa', false); g.box(6, 20, 12, 1, '#5a5a56'); },
  biscuits: g => { for (let k = 0; k < 3; k++) { g.box(4 + k, 15 - k * 4, 16, 5, '#c09a5a', 'h'); for (let d = 0; d < 4; d++) g.dot(7 + k + d * 4, 17 - k * 4, '#7a5a30'); } },
  baies: g => { g.poly([12, 3, 17, 5, 13, 8], '#4a6a2a'); g.line(12, 4, 12, 9, 1, '#3a4a20'); [[9, 12], [14, 11], [11, 16], [16, 15], [7, 17], [13, 19]].forEach(([x, y], i) => g.ell(x, y, 3, 3, i % 3 ? '#3a3a8a' : '#9a2e3a')); },
  eau_sale: g => bottle(g, '#6a7a5a', '#6a6a3a'),
  eau_propre: g => bottle(g, '#7a9aa8', '#4a8ab0'),
  vodka: g => bottle(g, '#a8b8c0', '#c8d8e0', '#e8e4d8'),
  chiffon: g => { g.poly([3, 9, 20, 6, 21, 16, 5, 19], '#b0a080'); g.poly([5, 19, 21, 16, 19, 20, 7, 21], '#8a7a5a'); for (let k = 0; k < 4; k++) g.line(5 + k * 4, 8 + k * 0.4, 6 + k * 4, 18 - k * 0.5, 1, '#8a6a4a'); },
  bandage: g => { g.ell(10, 13, 7, 7, '#e8e4d8'); g.ell(10, 13, 3, 3, '#b8b4a8', false); g.dot(10, 13, '#8a8478'); g.poly([15, 9, 21, 15, 19, 18, 14, 13], '#d8d4c8'); g.line(18, 13, 20, 15, 1, '#b83a2a'); },
  medicaments: g => { g.box(4, 8, 16, 11, '#e8e4dc'); g.box(4, 8, 16, 2, '#c8c4bc'); g.box(10, 11, 4, 7, '#c83a2e'); g.box(8, 13, 8, 3, '#c83a2e'); },
  bois: g => { g.line(3, 17, 19, 11, 6, '#6a4a2c'); g.line(5, 12, 21, 6, 5, '#7a5634'); g.ell(20, 6, 2.5, 3, '#c8a070', false); g.dot(20, 6, '#8a6a44'); g.ell(18, 11, 3, 3.5, '#b89060', false); g.dot(18, 11, '#7a5a34'); },
  pierre: g => { g.ell(10, 14, 7, 6, '#6c6860'); g.ell(16, 16, 5, 4, '#7c786e'); g.ell(8, 11, 3, 2, '#8e8a80', false); },
  ferraille: g => { g.poly([3, 14, 13, 8, 18, 12, 8, 19], '#7a7068'); g.poly([10, 18, 20, 13, 21, 17, 12, 21], '#8a5a3a'); g.ell(15, 7, 3, 3, '#9a9a94'); g.dot(15, 7, '#4a4a46'); g.dot(7, 15, '#a87a4a'); g.dot(14, 11, '#a87a4a'); },
  viande_crue: g => { g.ell(11, 13, 8, 6, '#a83a34'); g.ell(10, 12, 5, 3, '#c85a50'); g.line(4, 10, 6, 12, 2, '#e8dcc8'); g.line(17, 16, 21, 19, 3, '#e8e0d0'); g.ell(21, 19, 2, 2, '#f0e8d8', false); },
  viande_cuite: g => { g.ell(11, 13, 8, 6, '#7a4224'); g.ell(10, 12, 5, 3, '#9a5a30'); for (let k = 0; k < 3; k++) g.line(6 + k * 4, 10, 9 + k * 4, 16, 1, '#3a1e10'); g.line(17, 16, 21, 19, 3, '#e8e0d0'); },
  peau: g => { g.poly([4, 6, 9, 4, 15, 4, 20, 6, 19, 12, 21, 19, 15, 18, 12, 21, 9, 18, 3, 19, 5, 12], '#8a6440'); for (let k = 0; k < 14; k++) g.dot(6 + (k * 7) % 13, 7 + (k * 5) % 11, '#6a4a2c'); g.ell(12, 11, 4, 4, '#9a7450', false); },
  baton: g => { g.line(5, 20, 17, 6, 3, '#6a4a2c'); g.line(14, 10, 19, 4, 5, '#7a5634'); g.dot(15, 5, '#b0b0aa', 1.2); g.dot(18, 8, '#b0b0aa', 1.2); g.dot(20, 4, '#b0b0aa', 1.2); },
  hache: g => { g.line(6, 21, 15, 5, 2.5, '#7a5634'); g.poly([12, 4, 19, 2, 21, 9, 16, 11], '#9a9a94'); g.line(19, 3, 21, 9, 1, '#d8d8d0'); },
  fusil: g => { g.line(3, 20, 9, 15, 4, '#6a4426'); g.line(8, 15, 13, 11, 2.5, '#3a3632'); g.line(12, 11, 22, 3, 2, '#4a4642'); g.dot(10, 15, '#2a2622'); g.line(13, 12, 15, 10, 1, '#8a8682'); },
  munitions: g => { for (let k = 0; k < 3; k++) { const x = 6 + k * 5; g.box(x, 6 + (k % 2) * 2, 4, 10, '#b83a2a', 'cyl'); g.box(x, 16 + (k % 2) * 2, 4, 3, '#c8a040', 'cyl'); } },
  notes: g => { g.poly([5, 5, 17, 3, 20, 19, 8, 21], '#c8bc98'); g.poly([4, 7, 16, 6, 18, 21, 6, 21], '#e0d6b4', true); for (let k = 0; k < 5; k++) g.line(7, 10 + k * 2.4, 15, 9.6 + k * 2.4, 1, '#6a6050'); },
  patate: g => { g.ell(9, 13, 6, 5, '#8a6a40'); g.ell(16, 15, 5, 4, '#7a5c36'); g.dot(8, 12, '#5a4426'); g.dot(11, 15, '#5a4426'); g.dot(16, 14, '#5a4426'); },
  patate_cuite: g => { g.ell(10, 15, 7, 5, '#c8a050'); g.ell(10, 14, 5, 3, '#e0c070', false); g.ell(17, 16, 4, 3, '#8a6a40'); for (const x of [7, 11, 15]) g.line(x, 9, x + 1, 4, 1, '#d8d8d8'); },
  tisane: g => { g.box(5, 9, 12, 12, '#8a8478', 'cyl'); g.box(6, 9, 10, 2, '#5a7a3a'); g.line(17, 12, 20, 15, 2, '#7a746a'); g.line(20, 15, 17, 18, 2, '#7a746a'); for (const x of [8, 12]) g.line(x, 7, x + 1, 2, 1, '#d8d8d8'); },
  manteau: g => { g.poly([7, 4, 17, 4, 21, 9, 20, 21, 4, 21, 3, 9], '#6a4a30'); g.poly([7, 4, 12, 9, 17, 4, 15, 3, 9, 3], '#c8b490'); g.line(12, 9, 12, 21, 1, '#3a2a1a'); for (const y of [12, 16]) g.dot(13, y, '#c8a040'); },
  armure_cuir: g => { g.poly([6, 4, 18, 4, 20, 8, 19, 21, 5, 21, 4, 8], '#7a5434'); g.poly([9, 4, 15, 4, 12, 8], '#3a2a1a'); for (const y of [10, 15]) { g.box(5, y, 14, 2, '#4a3422'); g.dot(12, y, '#b0a070'); } },
  pioche: g => { g.line(6, 21, 14, 7, 2.5, '#7a5634'); g.poly([4, 7, 10, 3, 16, 3, 22, 8, 21, 9, 15, 6, 11, 6, 5, 9], '#8a8a84'); },
  couteau_pierre: g => { g.line(5, 19, 10, 14, 3, '#6a4a2c'); for (let k = 0; k < 3; k++) g.line(6 + k * 1.5, 18 - k * 1.5, 8 + k * 1.5, 19 - k * 1.5, 1, '#b0a080'); g.poly([9, 13, 18, 3, 20, 5, 12, 15], '#6c6860'); },
  couteau: g => { g.line(4, 20, 10, 14, 3, '#3a2a1e'); g.box(9, 13, 3, 3, '#8a8a84'); g.poly([11, 13, 20, 3, 21, 5, 13, 15], '#c8c8c0'); g.line(12, 13, 20, 4, 1, '#f0f0ea'); },
  allumettes: g => { g.box(4, 10, 15, 10, '#b84a2a'); g.box(6, 12, 11, 6, '#e0c870'); g.line(10, 9, 20, 3, 1.5, '#d8c090'); g.ell(20, 3, 1.6, 1.6, '#c83a2e', false); },
  casserole: g => { g.box(4, 10, 13, 10, '#8a8a86', 'cyl'); g.ell(10.5, 10, 6.5, 2, '#5a5a56', false); g.line(17, 12, 22, 10, 2, '#3a3632'); },
  lampe: g => { g.line(5, 19, 14, 10, 5, '#3a3a3a'); g.line(13, 11, 17, 7, 7, '#5a5a56'); g.ell(17.5, 6.5, 2.5, 2.5, '#f0e0a0', false); g.dot(9, 15, '#c8a040'); },
  poisson: g => { g.poly([3, 12, 8, 8, 16, 8, 19, 12, 16, 16, 8, 16], '#7a8a98'); g.poly([18, 12, 22, 8, 22, 16], '#5a6a78'); g.ell(7, 11, 1.2, 1.2, '#1a1a1a', false); g.line(9, 13, 15, 13, 1, '#a8b8c4'); },
  poisson_grille: g => { g.poly([3, 12, 8, 8, 16, 8, 19, 12, 16, 16, 8, 16], '#9a6a3a'); g.poly([18, 12, 22, 8, 22, 16], '#7a4a24'); for (const x of [9, 12, 15]) g.line(x, 9, x - 2, 15, 1, '#3a1e10'); g.dot(7, 11, '#1a1a1a'); },
  canne: g => { g.line(4, 21, 19, 3, 1.5, '#8a6440'); g.line(19, 3, 19, 16, 1, '#d8d8d0'); g.ell(19, 17, 1.5, 1.5, '#c83a2e', false); g.box(5, 17, 3, 3, '#5a5a56'); },
  barque: g => { g.poly([2, 12, 22, 12, 19, 18, 5, 18], '#7a5634'); g.poly([2, 12, 22, 12, 21, 13, 3, 13], '#a07a50', true); g.line(8, 10, 16, 15, 1.5, '#6a4a2c'); g.box(6, 14, 12, 1, '#4a3420'); },
  piles: g => { for (let k = 0; k < 2; k++) { const x = 6 + k * 7; g.box(x, 6, 5, 14, k ? '#3a6a3a' : '#2a4a7a', 'cyl'); g.box(x, 6, 5, 3, '#c8a040', 'cyl'); g.box(x + 1, 4, 3, 2, '#b0b0aa'); } },
};

const cache = new Map<string, HTMLCanvasElement>();
/** Icône 24 × 24 d'un objet (copie neuve à chaque appel, prête à insérer dans le DOM). */
export function itemIcon(id: ItemId): HTMLCanvasElement {
  let src = cache.get(id);
  if (!src) { const g = new Ico(); (DRAW[id] || (x => x.ell(12, 12, 7, 7, '#8a8478')))(g); src = g.canvas(); cache.set(id, src); }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}
