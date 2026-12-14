/**
 * Pixel art dessiné par le code : formes simples ombrées (lumière du nord-ouest), contour sombre teinté.
 * Sert aux icônes d'objets, aux bâtiments, aux ressources et au sol.
 */
import { BuildingId, ItemId, NodeId } from './data';
import { hash2, vnoise } from './rng';

export type C = [number, number, number];
export const hex = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hash = (x: number, y: number, s: number) => hash2(x, y, s);

/** Petite toile de dessin en flottants, avec contour automatique à la fin. */
export class Spr {
  d: Float32Array;
  constructor(public w: number, public h: number) { this.d = new Float32Array(w * h * 4); }
  set(x: number, y: number, c: C, l = 1, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, g = 0.95 + 0.1 * hash(x, y, 7);
    for (let k = 0; k < 3; k++) this.d[i + k] = this.d[i + k] * (1 - a) + Math.min(255, c[k] * l * g) * a;
    this.d[i + 3] = Math.max(this.d[i + 3], a);
  }
  ell(cx: number, cy: number, rx: number, ry: number, col: string, spec = false, rough = 0) {
    const c = hex(col);
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, r = nx * nx + ny * ny;
      if (r > 1 + (rough ? (hash(x, y, 3) - 0.5) * rough : 0)) continue;
      let l = 1 + 0.42 * (-nx * 0.6 - ny * 0.8) - (r > 0.7 ? 0.12 : 0);
      if (spec && Math.abs(nx + 0.4) < 0.2 && Math.abs(ny + 0.45) < 0.2) l = 1.45;
      this.set(x, y, c, l);
    }
  }
  box(x0: number, y0: number, w: number, h: number, col: string, mode: 'cyl' | 'h' | 'flat' = 'flat') {
    const c = hex(col);
    for (let y = Math.floor(y0); y < y0 + h; y++) for (let x = Math.floor(x0); x < x0 + w; x++) {
      const u = (x - x0 + 0.5) / w, v = (y - y0 + 0.5) / h;
      let l = mode === 'cyl' ? 1.25 - 0.55 * u : mode === 'h' ? 1.25 - 0.55 * v : 1.12 - 0.22 * u - 0.18 * v;
      if (mode === 'flat' && (x === Math.floor(x0) || y === Math.floor(y0))) l += 0.12;
      this.set(x, y, c, l);
    }
  }
  poly(pts: number[], col: string, shade = true) {
    const c = hex(col); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (let k = 0; k < pts.length; k += 2) { x0 = Math.min(x0, pts[k]); x1 = Math.max(x1, pts[k]); y0 = Math.min(y0, pts[k + 1]); y1 = Math.max(y1, pts[k + 1]); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; const px = x + 0.5, py = y + 0.5;
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
        if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
      }
      if (ins) this.set(x, y, c, shade ? 1.15 - 0.25 * (x - x0) / Math.max(1, x1 - x0) - 0.15 * (y - y0) / Math.max(1, y1 - y0) : 1);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, w: number, col: string) {
    const c = hex(col), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2), nx = -dy / L, ny = dx / L;
    const s = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
    for (let y = Math.floor(Math.min(y0, y1) - w); y <= Math.max(y0, y1) + w; y++) for (let x = Math.floor(Math.min(x0, x1) - w); x <= Math.max(x0, x1) + w; x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L2)), ex = x + 0.5 - (x0 + dx * t), ey = y + 0.5 - (y0 + dy * t);
      if (ex * ex + ey * ey > (w / 2) ** 2) continue;
      this.set(x, y, c, 1 + 0.3 * (ex * nx + ey * ny) / (w / 2) * s);
    }
  }
  dot(x: number, y: number, col: string, l = 1, a = 1) { this.set(x, y, hex(col), l, a); }
  /** Ombre portée douce au sol (sous l'objet). */
  shadow(cx: number, cy: number, rx: number, ry: number, a = 0.35) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const r = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (r > 1) continue;
      const i = (y * this.w + x) * 4; if (x < 0 || y < 0 || x >= this.w || y >= this.h || this.d[i + 3] > 0) continue;
      this.d[i] = 10; this.d[i + 1] = 8; this.d[i + 2] = 6; this.d[i + 3] = a * (1 - r * 0.6);
    }
  }
  canvas(outline = true): HTMLCanvasElement {
    const out = new Uint8ClampedArray(this.w * this.h * 4), d = this.d, W = this.w, H = this.h;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] >= 0.99 || !outline) { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; out[i + 3] = Math.round(d[i + 3] * 255); continue; }
      let best = -1, br = 0, bg = 0, bb = 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const k = (Y * W + X) * 4; if (d[k + 3] < 0.99) continue;
        const lum = 1000 - (d[k] + d[k + 1] + d[k + 2]); if (lum > best) { best = lum; br = d[k]; bg = d[k + 1]; bb = d[k + 2]; }
      }
      if (best >= 0) { out[i] = br * 0.3 + 8; out[i + 1] = bg * 0.3 + 6; out[i + 2] = bb * 0.3 + 5; out[i + 3] = 255; }
      else { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; out[i + 3] = Math.round(d[i + 3] * 255); }
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d')!.putImageData(new ImageData(out, W, H), 0, 0);
    return c;
  }
}

// ---------------------------------------------------------------------------------------------- objets
const ITEM_DRAW: Record<ItemId, (g: Spr) => void> = {
  bois: g => { g.line(3, 17, 19, 11, 6, '#6a4a2c'); g.line(5, 12, 21, 6, 5, '#7a5634'); g.ell(20, 6, 2.5, 3, '#c8a070'); g.dot(20, 6, '#8a6a44'); g.ell(18, 11, 3, 3.5, '#b89060'); g.dot(18, 11, '#7a5a34'); },
  pierre: g => { g.ell(10, 14, 7, 6, '#6c6860', true); g.ell(16, 16, 5, 4, '#7c786e'); g.ell(8, 11, 3, 2, '#8e8a80'); },
  silex: g => { g.poly([5, 16, 10, 5, 17, 7, 20, 15, 13, 20], '#4a5460'); g.poly([10, 5, 17, 7, 14, 12], '#7a8490'); g.line(9, 15, 15, 9, 1, '#9aa4b0'); },
  baies: g => { g.poly([12, 3, 17, 5, 13, 8], '#4a6a2a'); [[9, 12], [14, 11], [11, 16], [16, 15], [7, 17], [13, 19]].forEach(([x, y], i) => g.ell(x, y, 3, 3, i % 3 ? '#4a3a8a' : '#9a2e4a', true)); },
  fibres: g => { for (let k = 0; k < 7; k++) g.line(6 + k * 2, 21, 4 + k * 2.5, 4 + (k % 3) * 2, 1.4, k % 2 ? '#9aa050' : '#7a8a3a'); g.box(5, 13, 15, 3, '#6a5a30', 'h'); },
  argile: g => { g.ell(12, 15, 9, 6, '#a05a38', true); g.ell(10, 13, 4, 2, '#c07a50'); g.dot(15, 16, '#7a3e24'); },
  outil: g => { g.line(5, 20, 12, 12, 3, '#7a5634'); g.line(8, 16, 10, 14, 2, '#c8b080'); g.poly([10, 13, 18, 3, 21, 6, 13, 15], '#5a6470'); g.line(12, 12, 19, 4, 1, '#a8b2bc'); },
  corde: g => { g.ell(12, 13, 8, 7, '#a89060'); g.ell(12, 13, 4, 3, '#6a5a3a'); for (let a = 0; a < 6; a++) g.line(12 + Math.cos(a) * 4, 13 + Math.sin(a) * 3, 12 + Math.cos(a) * 8, 13 + Math.sin(a) * 7, 1, '#7a6440'); g.line(18, 17, 22, 21, 2, '#a89060'); },
  poterie: g => { g.ell(12, 15, 7, 6, '#b06a40', true); g.box(8, 5, 8, 4, '#a05e38', 'cyl'); g.ell(12, 5, 4, 1.4, '#5a3020'); g.line(6, 14, 18, 14, 1, '#7a3e24'); },
};
const iconCache = new Map<string, HTMLCanvasElement>();
/** Icône 24 × 24 d'un objet. */
export function itemIcon(id: ItemId): HTMLCanvasElement {
  let c = iconCache.get(id);
  if (!c) { const g = new Spr(24, 24); ITEM_DRAW[id](g); c = g.canvas(); iconCache.set(id, c); }
  const o = document.createElement('canvas'); o.width = o.height = 24; o.getContext('2d')!.drawImage(c, 0, 0); return o;
}
/** Petit objet 10 × 10 porté sur un sentier. */
export function itemMini(id: ItemId): HTMLCanvasElement {
  const g = new Spr(24, 24); ITEM_DRAW[id](g);
  const big = g.canvas(), c = document.createElement('canvas'); c.width = c.height = 10;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = true; x.drawImage(big, 0, 0, 10, 10);
  return c;
}

// ---------------------------------------------------------------------------------------------- ressources
/** Ressource de la carte : sprite plus haut qu'une tuile (16 × 28), pied en bas. */
export function nodeSprite(n: NodeId, v: number): HTMLCanvasElement {
  // seuls les arbres sont des objets debout ; les autres ressources sont peintes au sol (depositStamp)
  const g = new Spr(28, 40), r = (k: number) => hash(v, k, 41), cx = 14, by = 37;
  const kind = v % 3; // 0 chêne, 1 pin, 2 bouleau
  g.shadow(cx + 4, by, 10, 3.5, 0.4);
  if (kind === 1) {
    g.line(cx, by, cx, by - 8, 2.6, '#4a3424');
    const pal = r(1) < 0.5 ? ['#16281c', '#223a28', '#2e4e32', '#40663e'] : ['#1a2a1a', '#28402a', '#365834', '#4c7444'];
    for (let t = 0; t < 4; t++) {
      const top = by - 10 - t * 6.5, w = 9 - t * 1.8;
      g.poly([cx - w, top + 2, cx, top - 8, cx + w, top + 2], pal[1]);
      g.poly([cx - w * 0.9, top + 1, cx, top - 7, cx - 1, top + 1], pal[2], false);
      g.line(cx - w + 1, top + 2, cx + w - 1, top + 2, 1, pal[0]);
    }
    g.dot(cx - 2, by - 33, pal[3]);
  } else {
    const birch = kind === 2;
    g.line(cx, by, cx, by - 13, birch ? 2.4 : 3.2, birch ? '#d8d4c8' : '#4a3624');
    if (birch) for (let k = 0; k < 3; k++) g.dot(cx, by - 3 - k * 4, '#2a2620');
    const pal = birch ? ['#2e4424', '#4a6a30', '#6a8c44', '#90ac5c'] : r(1) < 0.5 ? ['#1e3020', '#2e4a28', '#456a34', '#6a8c48'] : ['#243220', '#3a4a26', '#566a30', '#7a8a44'];
    const cy = by - 21;
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + r(k + 2), d = 4 + r(k + 9) * 2.5; g.ell(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, 4.6 + r(k + 5) * 1.6, 4.2, pal[1]); }
    g.ell(cx - 1, cy - 2, 6.5, 5.5, pal[2], false, 0.4); g.ell(cx - 3, cy - 4, 3.6, 2.8, pal[3], false, 0.5);
    g.ell(cx + 4, cy + 3, 3, 2, pal[0], false, 0.5);
  }
  return g.canvas();
}
/**
 * Gisement peint au sol (16 × 16) : pierres, silex, baies, herbes, glaise. Plus il est riche, plus il est fourni.
 * Les variantes (v) évitent l'effet « tous les mêmes ».
 */
export function depositStamp(n: NodeId, rich: number, v: number): Uint8ClampedArray {
  const g = new Spr(16, 16), r = (k: number) => hash(v, k, 77);
  const cnt = 1 + rich * 2;
  if (n === 'rocher') {
    for (let k = 0; k < cnt; k++) { const x = 3 + r(k) * 10, y = 4 + r(k + 9) * 9, s = 1.8 + r(k + 3) * (1 + rich * 0.4); g.ell(x, y, s * 1.2, s, k % 2 ? '#7a766c' : '#8e8a80', true); }
  } else if (n === 'silex') {
    for (let k = 0; k < cnt; k++) { const x = 3 + r(k) * 10, y = 5 + r(k + 9) * 8, s = 2 + r(k + 3) * 2; g.poly([x - s, y + 1, x - 0.5, y - s * 1.3, x + s * 0.8, y + 1], k % 2 ? '#3e4854' : '#4c5866'); g.dot(x - 0.5, y - s, '#b0c0d0'); }
  } else if (n === 'buisson') {
    for (let k = 0; k < Math.min(4, rich + 1); k++) { const x = 4 + r(k) * 8, y = 5 + r(k + 9) * 7; g.ell(x, y, 3.2, 2.6, '#2e4a26', false, 0.4); g.ell(x - 0.8, y - 0.8, 1.8, 1.2, '#46683a'); for (let j = 0; j < 3; j++) g.dot(x - 2 + r(k * 5 + j) * 4, y - 1 + r(k * 7 + j) * 2.5, j % 2 ? '#c03a54' : '#6a3aa8', 1.1); }
  } else if (n === 'herbes') {
    for (let k = 0; k < 6 + rich * 4; k++) { const x = 1 + r(k) * 14, h = 4 + r(k + 30) * (3 + rich * 1.5), y = 14 - r(k + 50) * 4; g.line(x, y, x + (r(k + 60) - 0.5) * 3, y - h, 1, k % 3 ? '#a8a850' : '#8a9040'); }
  } else if (n === 'argile') {
    g.ell(8, 9, 6 + rich * 0.6, 4 + rich * 0.4, '#9a5434', false, 0.5); g.ell(6, 8, 2.6, 1.4, '#b8704a'); if (rich > 1) g.ell(11, 11, 2, 1.2, '#7a3e24'); if (rich > 2) g.ell(4, 12, 2, 1, '#a86040');
  }
  const c = g.canvas(); return c.getContext('2d')!.getImageData(0, 0, 16, 16).data;
}

// ---------------------------------------------------------------------------------------------- bâtiments
/** Bâtiment sur une tuile (24 × 32, pied en bas) ou le camp (3 × 3 tuiles). Le niveau ajoute des détails. */
export function buildingSprite(t: BuildingId, level: number, stage = 0): HTMLCanvasElement {
  if (t === 'camp') return campSprite(stage);
  const g = new Spr(24, 32), cx = 12, by = 28;
  g.shadow(cx + 3, by, 10, 3.5, 0.4);
  if (level >= 2) { g.ell(cx, by - 1, 10, 3.5, '#5e584c'); for (let k = 0; k < 8; k++) g.ell(cx - 9 + k * 2.6, by - 1 + (k % 2), 1.4, 1, '#8a8478'); } // socle de pierres
  if (t === 'bucheron') {
    g.poly([cx - 8, by - 2, cx, by - 20, cx + 8, by - 2], '#8a6a48'); g.poly([cx - 2, by - 2, cx, by - 8, cx + 2, by - 2], '#2a1e14', false);
    g.line(cx - 1, by - 20, cx - 4, by - 24, 1, '#5a4030'); g.line(cx + 1, by - 20, cx + 3, by - 24, 1, '#5a4030');
    for (let k = 0; k < 3; k++) { g.line(cx + 6, by - 1 - k * 2.4, cx + 11, by - 2 - k * 2.4, 2.4, '#6a4a2c'); g.dot(cx + 11, by - 2 - k * 2.4, '#c8a070'); }
  } else if (t === 'carriere') {
    g.line(cx - 7, by - 2, cx - 5, by - 16, 1.6, '#6a4a2c'); g.line(cx + 7, by - 2, cx + 5, by - 16, 1.6, '#6a4a2c'); g.line(cx - 6, by - 15, cx + 6, by - 15, 1.6, '#7a5634');
    g.line(cx, by - 15, cx, by - 9, 0.8, '#b8a070'); g.ell(cx, by - 7, 2.5, 2, '#7a766c', true);
    g.ell(cx - 3, by - 3, 4, 2.6, '#6a665e', true); g.ell(cx + 4, by - 3, 3, 2.2, '#8a867a', true);
  } else if (t === 'cueilleur') {
    g.ell(cx, by - 6, 8, 7, '#8a7448', false, 0.2); g.ell(cx, by - 10, 6, 4, '#a08a5a');
    for (let y = by - 12; y < by; y += 2) g.line(cx - 7, y, cx + 7, y, 0.6, '#6a5a38');
    g.box(cx - 2, by - 5, 4, 5, '#2a1e14'); g.ell(cx + 8, by - 2, 3, 2, '#6a5030'); g.dot(cx + 7, by - 3, '#b03a50'); g.dot(cx + 9, by - 3, '#5a3a9a');
  } else if (t === 'glaisiere') {
    g.ell(cx, by - 3, 9, 4, '#6a3a22'); g.ell(cx, by - 3, 7, 2.6, '#a05a38');
    g.line(cx - 8, by - 4, cx - 8, by - 14, 1.4, '#6a4a2c'); g.line(cx + 8, by - 4, cx + 8, by - 14, 1.4, '#6a4a2c'); g.line(cx - 9, by - 13, cx + 9, by - 13, 1.4, '#7a5634');
    for (let k = 0; k < 3; k++) g.box(cx - 6 + k * 5, by - 12, 3, 3, '#b0704a');
  } else if (t === 'taille') {
    g.ell(cx, by - 5, 8, 5, '#6a665e', true); g.box(cx - 6, by - 9, 12, 2, '#8a867a', 'h');
    g.poly([cx - 3, by - 10, cx, by - 15, cx + 2, by - 10], '#4a5460'); g.line(cx + 4, by - 9, cx + 9, by - 14, 1.6, '#7a5634'); g.ell(cx + 9, by - 14, 1.6, 1.4, '#5a6470');
    for (let k = 0; k < 4; k++) g.dot(cx - 7 + k * 4, by - 1, '#5a6470');
  } else if (t === 'tresseur') {
    g.line(cx - 8, by - 1, cx - 8, by - 18, 1.6, '#6a4a2c'); g.line(cx + 8, by - 1, cx + 8, by - 18, 1.6, '#6a4a2c'); g.line(cx - 9, by - 17, cx + 9, by - 17, 1.6, '#7a5634');
    for (let k = 0; k < 6; k++) g.line(cx - 6 + k * 2.4, by - 16, cx - 6 + k * 2.4, by - 4, 0.8, k % 2 ? '#b8a070' : '#9aa050');
    g.ell(cx, by - 2, 4, 2, '#a89060');
  } else if (t === 'four') {
    g.ell(cx, by - 7, 9, 8, '#8a5a3a', true, 0.15); g.ell(cx, by - 12, 5, 3, '#a06a44');
    g.ell(cx, by - 4, 3.5, 3, '#1a0e08'); g.ell(cx, by - 3, 2.4, 1.6, '#e0802a'); g.dot(cx, by - 4, '#ffd070', 1.2);
    g.line(cx + 4, by - 15, cx + 5, by - 19, 1.6, '#5a3a24');
  }
  if (level >= 3) { // totem du clan
    g.line(cx - 10, by, cx - 10, by - 22, 1.8, '#6a4a2c'); g.box(cx - 11, by - 23, 3, 4, '#b84a2a'); g.dot(cx - 10, by - 21, '#f0d070');
  }
  return g.canvas();
}
/** Camp du clan (48 × 56) : tentes et foyer central, qui grandit avec le grand projet. */
export function campSprite(stage: number): HTMLCanvasElement {
  const g = new Spr(56, 64), cx = 28, cy = 40;
  g.shadow(cx + 3, cy + 8, 24, 8, 0.3);
  g.ell(cx, cy + 4, 22, 13, '#6a5a3e'); g.ell(cx, cy + 3, 20, 11, '#7e6c4a');
  const tent = (x: number, y: number, col: string) => { g.poly([x - 7, y, x, y - 14, x + 7, y], col); g.poly([x - 1.5, y, x, y - 6, x + 1.5, y], '#1e1610', false); g.line(x, y - 14, x - 2, y - 17, 0.8, '#5a4030'); g.line(x, y - 14, x + 2, y - 17, 0.8, '#5a4030'); };
  tent(cx - 15, cy - 2, '#8a6a48'); tent(cx + 15, cy - 1, '#9a7a52'); tent(cx - 10, cy + 12, '#7a5c3e');
  // foyer sacré : cercle de pierres puis flamme de plus en plus haute
  const fy = cy + 4;
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; g.ell(cx + 2 + Math.cos(a) * (stage >= 1 ? 6 : 4.5), fy + Math.sin(a) * 3, 1.6, 1.3, stage >= 2 ? '#9a968a' : '#6a665e', true); }
  for (let k = 0; k < 4; k++) g.line(cx - 2 + k * 2, fy + 1, cx + 6 - k * 2, fy - 2, 1.3, '#5a4030');
  if (stage >= 2) {
    const h = stage >= 3 ? 14 : 8;
    g.poly([cx - 3, fy, cx + 2, fy - h, cx + 7, fy], '#e0702a'); g.poly([cx - 1, fy, cx + 2, fy - h * 0.65, cx + 5, fy], '#f8c050'); g.poly([cx + 1, fy, cx + 2, fy - h * 0.35, cx + 3, fy], '#fff0b0', false);
  }
  if (stage >= 4) for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.4; g.line(cx + 2 + Math.cos(a) * 12, fy + Math.sin(a) * 6, cx + 2 + Math.cos(a) * 12, fy + Math.sin(a) * 6 - 12, 1.8, '#7a5634'); g.box(cx + 1 + Math.cos(a) * 12, fy + Math.sin(a) * 6 - 13, 3, 3, '#b84a2a'); }
  return g.canvas();
}
/**
 * Sentier vers l'est (on fait pivoter l'image selon la direction).
 * shape : 's' droit, 'l' arrive par la gauche (côté nord), 'r' arrive par la droite (côté sud).
 * frame : 0 à 3, les traces de pas avancent dans le sens du sentier (animation).
 */
export function pathSprite(level: number, shape: 's' | 'l' | 'r' = 's', frame = 0): HTMLCanvasElement {
  const g = new Spr(16, 16), base = level >= 3 ? '#8e8270' : level >= 2 ? '#86744e' : '#7a6444';
  const inside = (x: number, y: number) => {
    if (shape === 's') return y >= 3 && y <= 12;
    // virage en quart de cercle centré sur le coin d'entrée
    const cy = shape === 'l' ? 0 : 16, d = Math.hypot(x + 0.5 - 16, y + 0.5 - cy);
    return d >= 3.5 && d <= 12.5;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inside(x, y)) {
    const edge = !inside(x, y - 1) || !inside(x, y + 1) || !inside(x - 1, y) || !inside(x + 1, y);
    g.set(x, y, hex(base), (edge ? 0.78 : 0.92) + 0.16 * hash(x, y, 5));
  }
  if (level >= 2) for (let k = 0; k < 16; k += 3) { // bordure de galets
    for (const [x, y] of shape === 's' ? [[k, 2], [k + 1, 13]] : [[k, shape === 'l' ? 15 - k : k]]) if (x < 16 && y < 16 && !inside(x, y)) g.dot(x, y, '#9a9488');
  }
  // traces de pas qui avancent
  const steps = shape === 's' ? [0, 8].map(o => (o + frame * 2) % 16) : [0, 1, 2].map(k => k / 3 + frame / 12);
  if (shape === 's') for (const x of steps) { g.dot(x, 6, '#4a3a26', 1, 0.8); g.dot(x + 1, 6, '#4a3a26', 1, 0.6); g.dot(x + 4, 9, '#4a3a26', 1, 0.8); g.dot(x + 5, 9, '#4a3a26', 1, 0.6); }
  else for (const t of steps) {
    const a = (t % 1) * Math.PI / 2, cy = shape === 'l' ? 0 : 16;
    const ang = shape === 'l' ? Math.PI - a * 1 : Math.PI + a; // de l'entrée vers la sortie
    const x = 16 + Math.cos(ang) * 8, y = cy + (shape === 'l' ? Math.sin(Math.PI - ang) * 8 : -Math.sin(ang - Math.PI) * 8);
    g.dot(x, y, '#4a3a26', 1, 0.8); g.dot(x + 1, y, '#4a3a26', 1, 0.6);
  }
  return g.canvas(false);
}
/** Flèche de sortie (vers l'est). */
export function arrowSprite(): HTMLCanvasElement {
  const g = new Spr(10, 10); g.poly([1, 3, 6, 3, 6, 0, 10, 5, 6, 10, 6, 7, 1, 7], '#f0d070'); return g.canvas();
}

// ---------------------------------------------------------------------------------------------- sol
const GROUND: Record<number, [string, string]> = { 0: ['#55692f', '#66803a'], 1: ['#86764a', '#988656'], 2: ['#c2b080', '#d2c094'], 3: ['#3e7486', '#4a8494'], 4: ['#24506a', '#2e5e78'], 5: ['#425a28', '#4e6a30'] };
const DEPOSIT_TINT: Record<string, string> = { rocher: '#7a7462', silex: '#646a66', buisson: '#40582a', herbes: '#7a8a3e', argile: '#8a5a3a' };
/**
 * Peint une zone de sol (tuiles x0..x0+n) dans une image de (n·16 + 1) px, bord recopié (pas de ligne entre les morceaux).
 * node(x, y) / rich(x, y) : gisements à peindre au sol.
 */
export function paintGround(ground: (x: number, y: number) => number, x0: number, y0: number, n: number, seed: number,
  node: (x: number, y: number) => NodeId | null = () => null, rich: (x: number, y: number) => number = () => 1): ImageData {
  const P = n * 16 + 1, d = new Uint8ClampedArray(P * P * 4);
  const water = (g: number) => g === 3 || g === 4;
  for (let py = 0; py < P; py++) for (let px = 0; px < P; px++) {
    const gx = x0 * 16 + Math.min(px, n * 16 - 1), gy = y0 * 16 + Math.min(py, n * 16 - 1);
    // position légèrement « tordue » pour lire le type de sol : bords organiques au lieu d'escaliers de tuiles
    const wxp = gx + (vnoise(gx / 11, gy / 11, seed + 70) - 0.5) * 15, wyp = gy + (vnoise(gx / 11, gy / 11, seed + 71) - 0.5) * 15;
    const tx = Math.floor(wxp / 16), ty = Math.floor(wyp / 16);
    const g = ground(tx, ty), [a, b] = GROUND[g];
    const nz = vnoise(gx / 7, gy / 7, seed + 50) * 0.55 + vnoise(gx / 23, gy / 23, seed + 51) * 0.45;
    let c = mixC(hex(a), hex(b), nz);
    // bords doux entre types de sol
    const fx = ((wxp % 16) + 16) % 16 / 16, fy = ((wyp % 16) + 16) % 16 / 16;
    for (const [ox, oy, w] of [[-1, 0, 1 - fx], [1, 0, fx], [0, -1, 1 - fy], [0, 1, fy]] as [number, number, number][]) {
      const g2 = ground(tx + ox, ty + oy); if (g2 === g) continue;
      const k = Math.max(0, (w - 0.6) / 0.4) * 0.55 * (0.7 + 0.6 * hash(gx >> 1, gy >> 1, seed + 52));
      if (k > 0) c = mixC(c, mixC(hex(GROUND[g2][0]), hex(GROUND[g2][1]), nz), k);
    }
    // sol taché sous un gisement (bord diffus)
    const dn = node(tx, ty);
    if (dn && dn !== 'arbre') c = mixC(c, hex(DEPOSIT_TINT[dn]), 0.45 + 0.2 * hash(gx >> 1, gy >> 1, seed + 55));
    else for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const n2 = node(tx + ox, ty + oy); if (n2 && n2 !== 'arbre' && hash(gx, gy, seed + 56) < 0.25) { c = mixC(c, hex(DEPOSIT_TINT[n2]), 0.3); break; } }
    // lumière à grande échelle (vallons) et détails
    c = mul(c, 0.9 + 0.2 * vnoise(gx / 90, gy / 90, seed + 57));
    const h = hash(gx, gy, seed + 53);
    if (!water(g)) {
      // grandes nappes de teintes (herbe jaunie, herbe drue) et brins d'herbe au pixel
      if (g === 0 || g === 5) {
        const m = vnoise(gx / 70, gy / 70, seed + 72);
        c = mixC(c, m > 0.5 ? hex('#7a8a3a') : hex('#3e5a26'), Math.abs(m - 0.5) * 0.7);
        const blade = hash(gx, Math.floor(gy / 3), seed + 73);
        if (blade > 0.86) c = mul(c, 0.82); else if (blade < 0.08) c = mul(c, 1.14);
      } else if (g === 1) { if (hash(gx >> 1, gy >> 1, seed + 74) > 0.9) c = mul(c, 0.88); }
      if (h > 0.97) c = mul(c, 1.12); else if (h < 0.03) c = mul(c, 0.86);
      // ombre au bord de l'eau
      for (const [ox, oy] of [[0, -1], [-1, 0]]) if (water(ground(tx + ox, ty + oy)) && (ox ? fx : fy) < 0.15) c = mul(c, 0.8);
    } else {
      const wave = Math.sin(gx * 0.3 + gy * 0.18 + vnoise(gx / 9, gy / 9, seed + 54) * 6);
      if (wave > 0.94) c = mul(c, 1.18);
      for (const [ox, oy, w] of [[-1, 0, 1 - fx], [1, 0, fx], [0, -1, 1 - fy], [0, 1, fy]] as [number, number, number][])
        if (!water(ground(tx + ox, ty + oy)) && w > 0.86 && hash(gx >> 1, gy, seed + 58) < 0.7) c = mixC(c, hex('#c8dce0'), 0.45); // écume
    }
    const o = (py * P + px) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  // petits détails par tuile (touffes, fleurs, cailloux) puis gisements tamponnés
  const stamp = (data: Uint8ClampedArray, ox: number, oy: number) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const si = (y * 16 + x) * 4, a = data[si + 3] / 255; if (!a) continue;
      const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= P || Y >= P) continue;
      const o = (Y * P + X) * 4; for (let k = 0; k < 3; k++) d[o + k] = d[o + k] * (1 - a) + data[si + k] * a;
    }
  };
  for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
    const X = x0 + tx, Y = y0 + ty, g = ground(X, Y), dn = node(X, Y), h = hash(X, Y, seed + 60);
    if (dn && dn !== 'arbre') { stamp(depositStamp(dn, rich(X, Y), Math.floor(h * 6)), tx * 16, ty * 16); continue; }
    if (water(g) || g === 2) continue;
    const dots = (k: number, col: string) => { for (let j = 0; j < k; j++) { const px = tx * 16 + Math.floor(hash(X, Y * 7 + j, seed + 61) * 15), py = ty * 16 + Math.floor(hash(X * 3 + j, Y, seed + 62) * 15), o = (py * P + px) * 4; const cc = hex(col); d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; } };
    if (h < 0.34 && g !== 1) { // touffe d'herbe
      const bx = tx * 16 + 3 + Math.floor(hash(X, Y, seed + 63) * 9), by = ty * 16 + 12;
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3 + ((k * 7 + X) % 3); j++) { if (k % 2 && j === 0) continue; const o = ((by - j) * P + bx + k - (j > 2 ? 1 : 0)) * 4; const cc = mul(hex(GROUND[g][1]), 0.7 + j * 0.13); d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; }
    } else if (h < 0.42 && g !== 1 && vnoise(X / 6, Y / 6, seed + 65) > 0.6) dots(3, ['#e8e0c0', '#e8c850', '#b890d8', '#e07a5a'][Math.floor(vnoise(X / 9, Y / 9, seed + 64) * 4)]); // fleurs en massifs
    else if (h < 0.3 && g === 1) dots(2, '#6a604a');
  }
  return new ImageData(d, P, P);
}
const mixC = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: C, k: number): C => [Math.min(255, a[0] * k), Math.min(255, a[1] * k), Math.min(255, a[2] * k)];
