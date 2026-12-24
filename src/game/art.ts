/**
 * Pixel art dessiné par le code : formes simples ombrées (lumière du nord-ouest), contour sombre teinté.
 * Sert aux icônes d'objets, aux bâtiments, aux ressources et au sol.
 */
import { ITEM_DRAW16, worldPath } from './art16';
import { ITEM_DRAW18 } from './art18';
import { BuildingId, ItemId, NodeId, SOURCE_IDS, SourceId, WONDER_IDS, WonderId } from './data';
import { hash2, vnoise } from './rng';
import { ITEM_DRAW2, modernDeposit } from './art2';
import { ITEM_DRAW3 } from './art3';
import { ITEM_DRAW4 } from './art4';
import { ITEM_DRAW7 } from './art7';
import { ITEM_DRAW8 } from './art8';
import { ITEM_DRAW9 } from './art9';
import { ITEM_DRAW10 } from './art10';
import { ITEM_DRAW11 } from './art11';
import { ITEM_DRAW12 } from './art12';
import { ITEM_DRAW13 } from './art13';
import { ITEM_DRAW14 } from './art14';
import { sourceSpr, wonderSpr, worldDeposit } from './art15';
import { WorldId } from './worlds';
import { campModern } from './art5';
import { farGround, ITEM_DRAW6 } from './art6';
export * from './art2';
export * from './art3';
export * from './art4';
export * from './art5';
export * from './art6';
export * from './art7';
export * from './art8';
export * from './art9';
export * from './art10';
export * from './art11';
export * from './art12';
export * from './art13';
export * from './art14';
export * from './art15';

export type C = [number, number, number];
const HEX = new Map<string, C>();
/** Couleur « #rrggbb » → [r, g, b] (mémorisée : appelée des millions de fois en peignant le sol). */
export const hex = (h: string): C => { let c = HEX.get(h); if (!c) { c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; HEX.set(h, c); } return c; };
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
  /**
   * Finition commune des grands sprites (bâtiments, arbres, monuments) : grain de matière, liseré de lumière en haut
   * à gauche (lumière du nord-ouest), bords bas et droits assombris, pied dans l'ombre. Tous les bâtiments reçoivent
   * le même traitement : le jeu garde un style cohérent et les surfaces ne sont plus des aplats.
   */
  /** icon = icônes d'objets (24 × 24) : même lumière, grain plus fin, pas de pied dans l'ombre. */
  icon = false;
  private finish() {
    const ic = this.icon;
    const d = this.d, W = this.w, H = this.h, a = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] >= 0.99;
    let bottom = 0; for (let y = H - 1; y >= 0 && !bottom; y--) for (let x = 0; x < W; x++) if (a(x, y)) { bottom = y; break; }
    const k = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!a(x, y)) continue;
      let l = ic ? 0.95 + 0.08 * vnoise(x / 1.8, y / 1.8, 913) + 0.04 * (hash(x, y, 917) - 0.5) : 0.92 + 0.12 * vnoise(x / 2.6, y / 2.6, 913) + 0.06 * (hash(x >> 1, y >> 1, 917) - 0.5); // grain
      if (!a(x, y - 1)) l *= 1.13; else if (!a(x - 1, y)) l *= 1.07;                                  // liseré de lumière
      if (!a(x + 1, y)) l *= 0.86; if (!a(x, y + 1)) l *= 0.82;                                         // bords à l'ombre
      if (a(x, y - 1) && a(x - 1, y) && a(x + 1, y) && a(x, y + 1) && (!a(x - 1, y - 1) || !a(x + 1, y - 1)) && y > 2) l *= 0.95;
      const fromFoot = bottom - y; if (!ic && fromFoot < 4) l *= 0.8 + fromFoot * 0.05;                       // pied dans l'ombre
      k[y * W + x] = l;
    }
    for (let i = 0; i < W * H; i++) if (k[i]) for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, d[i * 4 + c] * k[i]);
  }
  pixels(outline = true): Uint8ClampedArray<ArrayBuffer> {
    if (outline && ((this.w >= 30 && this.h >= 30) || this.icon)) this.finish();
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
    return out;
  }
  canvas(outline = true): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d')!.putImageData(new ImageData(this.pixels(outline), this.w, this.h), 0, 0);
    return c;
  }
}

// ---------------------------------------------------------------------------------------------- objets
const ITEM_DRAW: Record<ItemId, (g: Spr) => void> = {
  ...ITEM_DRAW2, ...ITEM_DRAW3, ...ITEM_DRAW4, ...ITEM_DRAW6, ...ITEM_DRAW7, ...ITEM_DRAW8, ...ITEM_DRAW9, ...ITEM_DRAW10, ...ITEM_DRAW11, ...ITEM_DRAW12, ...ITEM_DRAW16, ...ITEM_DRAW18, ...ITEM_DRAW13, ...ITEM_DRAW14,
  bois: g => { g.line(3, 17, 19, 11, 6, '#6a4a2c'); g.line(5, 12, 21, 6, 5, '#7a5634'); g.ell(20, 6, 2.5, 3, '#c8a070'); g.dot(20, 6, '#8a6a44'); g.ell(18, 11, 3, 3.5, '#b89060'); g.dot(18, 11, '#7a5a34'); },
  pierre: g => { g.ell(9, 14, 7, 5.5, '#76716a', true); g.ell(16.5, 16, 5, 4, '#88827a'); g.ell(13, 10, 4.5, 3.6, '#9a958c'); g.ell(7, 12, 2.4, 1.4, '#b0aba2'); g.ell(12, 8.6, 1.8, 1, '#bcb7ae'); g.dot(17, 17, '#5a564e'); g.dot(10, 16, '#5a564e'); },
  silex: g => { g.poly([5, 16, 10, 5, 17, 7, 20, 15, 13, 20], '#4a5460'); g.poly([10, 5, 17, 7, 14, 12], '#7a8490'); g.line(9, 15, 15, 9, 1, '#9aa4b0'); },
  baies: g => { g.poly([12, 3, 17, 5, 13, 8], '#4a6a2a'); [[9, 12], [14, 11], [11, 16], [16, 15], [7, 17], [13, 19]].forEach(([x, y], i) => g.ell(x, y, 3, 3, i % 3 ? '#4a3a8a' : '#9a2e4a', true)); },
  fibres: g => { for (let k = 0; k < 7; k++) g.line(6 + k * 2, 21, 4 + k * 2.5, 4 + (k % 3) * 2, 1.4, k % 2 ? '#9aa050' : '#7a8a3a'); g.box(5, 13, 15, 3, '#6a5a30', 'h'); },
  argile: g => { g.ell(12, 15, 9, 6, '#a05a38', true); g.ell(10, 13, 4, 2, '#c07a50'); g.dot(15, 16, '#7a3e24'); },
  outil: g => { g.line(5, 20, 12, 12, 3, '#7a5634'); g.line(8, 16, 10, 14, 2, '#c8b080'); g.poly([10, 13, 18, 3, 21, 6, 13, 15], '#5a6470'); g.line(12, 12, 19, 4, 1, '#a8b2bc'); },
  corde: g => { g.ell(12, 13, 8, 7, '#a89060'); g.ell(12, 13, 4, 3, '#6a5a3a'); for (let a = 0; a < 6; a++) g.line(12 + Math.cos(a) * 4, 13 + Math.sin(a) * 3, 12 + Math.cos(a) * 8, 13 + Math.sin(a) * 7, 1, '#7a6440'); g.line(18, 17, 22, 21, 2, '#a89060'); },
  poterie: g => { g.ell(12, 15, 7, 6, '#b06a40', true); g.box(8, 5, 8, 4, '#a05e38', 'cyl'); g.ell(12, 5, 4, 1.4, '#5a3020'); g.line(6, 14, 18, 14, 1, '#7a3e24'); },
  cuivre: g => { g.poly([4, 16, 8, 7, 16, 5, 21, 12, 17, 20, 8, 20], '#5a524a'); g.ell(10, 12, 3, 2.4, '#3aa07c'); g.ell(16, 15, 2.4, 2, '#2e8a6a'); g.dot(14, 9, '#c87a40', 1.4); g.dot(9, 16, '#d08a48'); },
  etain: g => { g.poly([4, 17, 7, 8, 15, 5, 21, 11, 18, 20, 9, 21], '#6a6660'); g.ell(11, 12, 3, 2.2, '#c8ccd4'); g.ell(16, 16, 2.2, 1.8, '#aab0b8'); g.dot(15, 9, '#e8ecf0', 1.2); },
  charbon: g => { g.ell(9, 15, 5, 4, '#2a2622', true); g.ell(16, 14, 4.5, 4, '#1e1a18', true); g.ell(12, 9, 4, 3.5, '#33302a', true); g.dot(10, 8, '#6a6660'); g.dot(17, 12, '#5a5650'); },
  bronze: g => { g.poly([3, 15, 7, 9, 21, 9, 21, 13, 17, 19, 3, 19], '#8a5a20'); g.poly([7, 9, 21, 9, 17, 13, 3, 13], '#d89a48'); g.line(8, 10, 18, 10, 1, '#f0c070'); g.poly([3, 13, 17, 13, 17, 19, 3, 19], '#a86e2a'); },
  outilb: g => { g.line(5, 21, 13, 11, 3, '#7a5634'); g.poly([10, 12, 15, 3, 21, 6, 20, 10, 14, 14], '#c08a3a'); g.line(15, 5, 20, 7, 1, '#f0c070'); g.dot(13, 12, '#5a3a20'); },
  // âge du fer
  fer: g => { g.poly([4, 17, 7, 7, 15, 4, 21, 11, 18, 20, 8, 21], '#5a4a42'); g.ell(10, 12, 3.2, 2.4, '#9a4a2e'); g.ell(16, 15, 2.6, 2, '#b0583a'); g.dot(14, 8, '#d0784a', 1.2); g.dot(8, 17, '#7a3a24'); },
  loupe: g => { g.ell(12, 14, 8, 6.5, '#4a403c', true, 0.5); for (let k = 0; k < 7; k++) g.dot(6 + hash(k, 1, 5) * 12, 9 + hash(k, 2, 5) * 9, k % 2 ? '#2a2422' : '#7a6a60'); g.dot(10, 12, '#e07030', 1.3); g.dot(14, 16, '#c05a20'); },
  barre: g => { g.poly([3, 16, 6, 11, 21, 11, 21, 14, 18, 19, 3, 19], '#4a5058'); g.poly([6, 11, 21, 11, 18, 14, 3, 14], '#9aa2ac'); g.line(7, 12, 18, 12, 1, '#d0d6dc'); g.poly([3, 14, 18, 14, 18, 19, 3, 19], '#6a7078'); },
  clous: g => { g.ell(12, 17, 8, 4, '#8a6a44'); g.box(5, 9, 14, 8, '#a8865a', 'cyl'); g.ell(12, 9, 7, 2, '#5a3e22'); for (let k = 0; k < 5; k++) { const x = 7 + k * 2.5; g.line(x, 9, x + 0.5, 3 + (k % 2) * 2, 1, '#8a9098'); g.dot(x + 0.5, 3 + (k % 2) * 2, '#c8ccd4'); } },
  outilf: g => { g.line(5, 21, 13, 11, 3, '#7a5634'); g.poly([10, 12, 14, 3, 21, 5, 21, 9, 15, 14], '#7a8490'); g.line(14, 5, 20, 6, 1, '#d8dee4'); g.dot(13, 12, '#3a3e44'); },
  planche: g => { g.poly([3, 14, 17, 6, 21, 9, 7, 17], '#c89a60'); g.poly([3, 18, 17, 10, 21, 13, 7, 21], '#b0844c'); g.line(5, 15, 18, 8, 0.6, '#8a6438'); g.line(5, 19, 18, 12, 0.6, '#7a5634'); },
  roue: g => { g.ell(12, 12, 9, 9, '#4a5058'); g.ell(12, 12, 7.4, 7.4, '#8a6038'); g.ell(12, 12, 6, 6, '#14110d'); for (let a = 0; a < 6; a++) g.line(12, 12, 12 + Math.cos(a * 1.047) * 6.4, 12 + Math.sin(a * 1.047) * 6.4, 1.4, '#a07a48'); g.ell(12, 12, 2.2, 2.2, '#6a4626', true); g.dot(9, 5, '#c8ccd4'); },
  ble: g => { for (let k = 0; k < 5; k++) { const x = 6 + k * 3; g.line(x, 21, x + 1, 9, 1, '#8a7a2a'); for (let j = 0; j < 4; j++) { g.ell(x + 1 - 1.2, 10 + j * 2.2, 1.1, 1.4, '#e0b848'); g.ell(x + 1 + 1.2, 11 + j * 2.2, 1.1, 1.4, '#c89a30'); } } g.line(5, 17, 19, 17, 1.4, '#a8865a'); },
  farine: g => { g.ell(12, 15, 8, 6.5, '#d8ccb0', true); g.box(5, 7, 14, 9, '#e0d4b8', 'cyl'); g.ell(12, 7, 6, 1.6, '#a89878'); g.line(8, 7, 16, 7, 1, '#8a6a44'); g.ell(12, 6, 3.5, 1.2, '#f4f0e6'); },
  pain: g => { g.ell(12, 14, 9, 6, '#b8783a', true); g.ell(12, 13, 7.5, 4.5, '#d09048'); for (let k = 0; k < 3; k++) g.line(7 + k * 4, 11, 9 + k * 4, 16, 1, '#f0c888'); },
  chaux: g => { g.ell(12, 15, 9, 6, '#cfcabe', true); g.ell(10, 12, 5, 3.5, '#eeebe2'); g.ell(15, 14, 3, 2, '#f8f6f0'); g.dot(8, 16, '#b0aa9c'); },
  brique: g => { for (const [x, y, c] of [[3, 13, '#a0503a'], [12, 13, '#b05a3a'], [7, 8, '#c06a48']] as [number, number, string][]) { g.box(x, y, 9, 5, c, 'flat'); g.line(x, y + 5, x + 9, y + 5, 0.6, '#5a2a1a'); } },
  mortier: g => { g.ell(12, 16, 9, 5, '#6a6458', true); g.ell(12, 14, 7.5, 3.5, '#b0aca2'); g.ell(10, 13, 3, 1.4, '#cac6bc'); g.line(15, 13, 21, 5, 1.4, '#7a5634'); g.poly([12, 14, 15, 11, 17, 13], '#9aa4ac'); },
  acier: g => { g.poly([3, 15, 7, 10, 21, 10, 21, 13, 17, 18, 3, 18], '#5a6a78'); g.poly([7, 10, 21, 10, 17, 13, 3, 13], '#c8d8e4'); g.line(8, 11, 19, 11, 1, '#f0f8ff'); g.poly([3, 13, 17, 13, 17, 18, 3, 18], '#7a8c9a'); g.line(5, 15, 15, 15, 0.5, '#a8bccb'); },
  zinc: g => { g.poly([4, 17, 6, 9, 12, 6, 18, 9, 20, 16, 14, 20, 7, 20], '#7e8a92'); g.poly([6, 9, 12, 6, 18, 9, 12, 12], '#c4ccd2'); g.line(8, 13, 11, 16, 0.8, '#dfe6ea'); g.line(14, 11, 17, 15, 0.8, '#5e6a72'); },
  laiton: g => { g.poly([3, 15, 7, 10, 21, 10, 21, 13, 17, 18, 3, 18], '#a07820'); g.poly([7, 10, 21, 10, 17, 13, 3, 13], '#f0d060'); g.line(8, 11, 19, 11, 1, '#fff0a8'); g.poly([3, 13, 17, 13, 17, 18, 3, 18], '#c8a038'); },
  papier: g => { g.poly([5, 5, 16, 5, 19, 8, 19, 20, 5, 20], '#f4ecd8'); g.poly([16, 5, 19, 8, 16, 8], '#d0c4a8'); for (let k = 0; k < 4; k++) g.line(8, 10 + k * 2.6, 16, 10 + k * 2.6, 0.6, '#b8ac90'); },
  livre: g => { g.box(5, 6, 14, 14, '#8a3a2a'); g.box(6, 18, 13, 2, '#f0e8d0'); g.line(7, 6, 7, 18, 1, '#5a2418'); g.box(10, 10, 6, 3, '#d8b050'); g.line(9, 15, 17, 15, 0.6, '#c8a048'); },
  lentille: g => { g.ell(12, 13, 8, 4.5, '#8a6a30'); g.ell(12, 12, 7.4, 4, '#c8a040'); g.ell(12, 11.6, 6.2, 3.2, '#8ec8d8'); g.ell(12, 11.4, 5, 2.4, '#c8eef6'); g.ell(9.6, 10.8, 2, 1, '#ffffff'); g.dot(14, 12.6, '#e8fcff'); },
  rouage: g => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.box(12 + Math.cos(a) * 7 - 1.5, 12 + Math.sin(a) * 7 - 1.5, 3, 3, '#a07820'); } g.ell(12, 12, 6.4, 6.4, '#c8a040'); g.ell(12, 12, 4.6, 4.6, '#e0c060'); g.ell(12, 12, 1.8, 1.8, '#6a5018'); },
  ressort: g => { for (let k = 0; k < 6; k++) { g.ell(12, 6 + k * 2.4, 5, 1.6, '#8a98a8', false, 0); g.line(7, 6 + k * 2.4, 17, 7.2 + k * 2.4, 0.8, '#c8d4e0'); } g.line(12, 3, 12, 6, 1, '#6a7888'); g.line(12, 19, 12, 22, 1, '#6a7888'); },
  horloge: g => { g.box(7, 3, 10, 18, '#8a5e36'); g.poly([6, 3, 12, 0, 18, 3], '#6a4626'); g.ell(12, 8, 3.6, 3.6, '#f0e8d0'); g.line(12, 8, 12, 5.6, 0.7, '#2a1a10'); g.line(12, 8, 14, 8, 0.7, '#2a1a10'); g.box(10, 13, 4, 6, '#3a2414'); g.line(12, 13, 12, 17, 0.6, '#c8a040'); g.dot(12, 17.5, '#e0c060', 1.4); },
  lunette: g => { g.line(4, 18, 19, 6, 4, '#a07820'); g.line(5, 17, 18, 7, 1.4, '#f0d060'); g.ell(19.5, 5.5, 2.4, 2.4, '#bfe8f0'); g.line(9, 16, 7, 22, 1, '#6a4626'); g.line(11, 15, 13, 22, 1, '#6a4626'); },
  loco1: g => { g.box(3, 9, 13, 7, '#2a2e34', 'cyl'); g.box(13, 6, 7, 10, '#3a3e44', 'h'); g.box(12, 5, 9, 1.6, '#5a5e64'); g.box(15, 8, 3, 3, '#f0d070'); g.box(5, 5, 2.6, 4, '#1a1a1a'); g.ell(6.3, 4.6, 2, 1, '#3a3a3a'); for (const x of [6, 11, 17]) { g.ell(x, 17, 2.6, 2.6, '#a83a2a', true); g.dot(x, 17, '#2a2420'); } g.line(2, 15, 1, 17, 1.2, '#a83a2a'); },
  loco2: g => { g.box(2, 9, 14, 7, '#2a5a42', 'cyl'); g.line(7, 9, 7, 16, 0.8, '#d8b050'); g.line(11, 9, 11, 16, 0.8, '#d8b050'); g.ell(9, 8.4, 1.8, 1.2, '#d8b050'); g.box(14, 6, 7, 10, '#2a4a36', 'h'); g.box(13, 5, 9, 1.6, '#5a5e64'); g.box(16, 8, 3, 3, '#f0d070'); g.box(4, 5, 2.6, 4, '#1a1a1a'); for (const x of [5, 9, 13, 18]) { g.ell(x, 17.5, 2.2, 2.2, '#a83a2a', true); g.dot(x, 17.5, '#2a2420'); } },
  wagon: g => { g.box(3, 8, 18, 8, '#7a5a3a', 'h'); for (const x of [8, 13, 18]) g.line(x, 8, x, 16, 0.6, '#4a3420'); g.box(3, 7, 18, 1.4, '#5a6068'); g.ell(8, 9, 4, 2, '#6a6a72'); g.ell(15, 9, 4, 2, '#8a7a5a'); for (const x of [7, 17]) { g.ell(x, 17.5, 2.4, 2.4, '#3a3e44', true); g.dot(x, 17.5, '#9aa4ae'); } },
  coke: g => { for (const [x, y, r] of [[8, 15, 4.6], [15, 16, 4.2], [11, 10, 4], [17, 11, 3]] as const) { g.ell(x, y, r, r * 0.85, '#55555e', true); g.dot(x - 1, y - 1, '#7a7a86'); g.dot(x + 1, y + 1, '#2a2a30'); g.dot(x, y - 2, '#6a6a74'); } },
  tole: g => { for (let k = 0; k < 3; k++) { const y = 15 - k * 3; g.poly([3, y + 2, 8, y - 3, 21, y - 3, 16, y + 2], k === 2 ? '#a8b6c4' : '#7a8896'); g.line(4, y + 2, 16, y + 2, 1, '#4a5662'); } g.line(9, 7, 19, 7, 0.6, '#e0ecf6'); },
  rivet: g => { for (const [x, y] of [[7, 15], [13, 17], [17, 12], [10, 10], [15, 7]] as const) { g.line(x, y, x + 2, y + 5, 1.8, '#5a6068'); g.ell(x, y, 2.6, 1.8, '#8a929c', true); g.dot(x - 1, y - 0.6, '#c8d0d8'); } },
  piston: g => { g.box(8, 4, 8, 9, '#9aa4ae', 'cyl'); for (const y of [6, 8, 10]) g.line(8, y, 16, y, 0.6, '#5a626c'); g.line(12, 13, 12, 19, 2.4, '#7a828c'); g.ell(12, 20, 3, 2.2, '#5a626c', true); g.ell(12, 20, 1.2, 1, '#2a2e34'); },
  rail: g => { g.line(3, 18, 21, 8, 3.6, '#4a5058'); g.line(3, 17, 21, 7, 1.4, '#a8b0b8'); for (let k = 0; k < 4; k++) g.line(4 + k * 5, 21 - k * 2.6, 6 + k * 5, 15 - k * 3.2, 2, '#6a4a2a'); },
  machvap: g => { g.box(4, 9, 11, 9, '#3a4048', 'cyl'); g.ell(4.5, 13.5, 2, 4.6, '#5a626c'); for (const x of [7, 10, 13]) g.dot(x, 10.5, '#9aa4ae'); g.box(12, 3, 3, 7, '#2a2e34'); g.ell(17, 16, 4.2, 4.2, '#a83a2a', true); g.ell(17, 16, 1.4, 1.4, '#2a2e34'); g.line(13, 15, 17, 16, 1.2, '#c8d0d8'); g.ell(13.5, 2.5, 2.4, 1.4, '#d8d4cc', false, 0); },
  verre: g => { g.poly([5, 19, 7, 7, 17, 7, 19, 19], '#a8d8d0'); g.poly([7, 7, 17, 7, 16, 10, 8, 10], '#d8f4f0'); g.line(9, 9, 8, 17, 1, '#f4fffd'); g.ell(12, 19, 7, 1.6, '#6a9a94'); },
  vitrail: g => { g.box(5, 5, 14, 15, '#3a3e44'); const c = ['#3a5ad0', '#c83a3a', '#e8c040', '#3aa060']; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.box(6 + i * 4.3, 6 + j * 4.5, 3.6, 3.8, c[(i + j * 2) % 4]); g.poly([5, 5, 12, 1, 19, 5], '#3a3e44'); g.poly([7, 5, 12, 2.5, 17, 5], '#7a5ad0'); },
  taille: g => { g.box(5, 8, 14, 12, '#c8c0a8', 'flat'); g.poly([5, 8, 8, 5, 22, 5, 19, 8], '#e0d8c4'); g.poly([19, 8, 22, 5, 22, 17, 19, 20], '#a8a090'); g.ell(12, 14, 3.4, 3.4, '#a8a090'); g.ell(12, 14, 2, 2, '#e0d8c4'); for (let k = 0; k < 4; k++) g.dot(7 + k * 3.5, 10, '#8a8270'); },
  cloche: g => { g.poly([6, 18, 8, 9, 10, 6, 14, 6, 16, 9, 18, 18], '#c8962e'); g.ell(12, 18, 7, 2, '#8a6420'); g.ell(12, 6, 2.4, 1.4, '#e8c060'); g.line(9, 9, 8, 16, 1, '#f0d080'); g.dot(12, 20, '#6a4a18', 1.4); g.box(11, 2, 2, 4, '#6a4626'); },
  moellon: g => { g.box(4, 9, 16, 10, '#a8a090', 'flat'); g.poly([4, 9, 8, 5, 22, 5, 20, 9], '#c4bcac'); g.poly([20, 9, 22, 5, 22, 15, 20, 19], '#8a8476'); g.line(6, 14, 18, 14, 0.5, '#7a7468'); },
};
const iconCache = new Map<string, HTMLCanvasElement>();
/** Icône 24 × 24 d'un objet. */
export function itemIcon(id: ItemId): HTMLCanvasElement {
  let c = iconCache.get(id);
  if (!c) { const g = new Spr(24, 24); g.icon = true; ITEM_DRAW[id](g); g.shadow(12, 21, 8, 2, 0.28); c = g.canvas(); iconCache.set(id, c); }
  const o = document.createElement('canvas'); o.width = o.height = 24; o.getContext('2d')!.drawImage(c, 0, 0); return o;
}
/** Petit objet 10 × 10 porté sur un sentier. */
export function itemMini(id: ItemId): HTMLCanvasElement {
  const g = new Spr(24, 24); g.icon = true; ITEM_DRAW[id](g);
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
export function depositStamp(n: NodeId, rich: number, v: number): Uint8ClampedArray<ArrayBuffer> {
  const g = new Spr(16, 16), r = (k: number) => hash(v, k, 77);
  const cnt = 1 + rich * 2;
  if (worldDeposit(g, n, rich, r)) return g.pixels();
  if (modernDeposit(g, n, rich, r) || farGround(g, n, rich, r)) return g.pixels();
  if (n === 'rocher') {
    for (let k = 0; k < cnt; k++) { const x = 3 + r(k) * 10, y = 4 + r(k + 9) * 9, s = 1.8 + r(k + 3) * (1 + rich * 0.4); g.ell(x, y, s * 1.2, s, k % 2 ? '#7a766c' : '#8e8a80', true); }
  } else if (n === 'silex') {
    for (let k = 0; k < cnt; k++) { const x = 3 + r(k) * 10, y = 5 + r(k + 9) * 8, s = 2 + r(k + 3) * 2; g.poly([x - s, y + 1, x - 0.5, y - s * 1.3, x + s * 0.8, y + 1], k % 2 ? '#3e4854' : '#4c5866'); g.dot(x - 0.5, y - s, '#b0c0d0'); }
  } else if (n === 'buisson') {
    for (let k = 0; k < Math.min(4, rich + 1); k++) { const x = 4 + r(k) * 8, y = 5 + r(k + 9) * 7; g.ell(x, y, 3.2, 2.6, '#2e4a26', false, 0.4); g.ell(x - 0.8, y - 0.8, 1.8, 1.2, '#46683a'); for (let j = 0; j < 3; j++) g.dot(x - 2 + r(k * 5 + j) * 4, y - 1 + r(k * 7 + j) * 2.5, j % 2 ? '#c03a54' : '#6a3aa8', 1.1); }
  } else if (n === 'herbes') {
    for (let k = 0; k < 6 + rich * 4; k++) { const x = 1 + r(k) * 14, h = 4 + r(k + 30) * (3 + rich * 1.5), y = 14 - r(k + 50) * 4; g.line(x, y, x + (r(k + 60) - 0.5) * 3, y - h, 1, k % 3 ? '#a8a850' : '#8a9040'); }
  } else if (n === 'vfer') {
    // veine de fer : taches couleur de rouille, plus grosses et plus sombres
    for (let k = 0; k < 3 + rich * 2; k++) { const x = 2 + r(k) * 12, y = 3 + r(k + 9) * 11; g.ell(x, y, 1.6, 1.2, '#6a3424'); g.dot(x - 0.4, y - 0.4, '#a8543a'); }
    for (let k = 0; k < rich; k++) g.dot(3 + r(k + 20) * 10, 3 + r(k + 30) * 10, '#d0784a');
  } else if (n === 'vcuivre' || n === 'vetain' || n === 'vzinc') {
    // veine dans la roche : pépites serrées vert-de-gris (cuivre) ou gris clair brillant (étain), discrètes
    const [a, b2, c] = n === 'vcuivre' ? ['#2f5e4e', '#3f8a6e', '#b87a48'] : n === 'vzinc' ? ['#4e5a66', '#7e909e', '#c8e0ec'] : ['#6e737a', '#a4aab2', '#e4e8ec'];
    for (let k = 0; k < 3 + rich * 2; k++) { const x = 2 + r(k) * 12, y = 3 + r(k + 9) * 11; g.ell(x, y, 1.3, 1, a); g.dot(x - 0.4, y - 0.4, b2); }
    for (let k = 0; k < rich; k++) g.dot(3 + r(k + 20) * 10, 3 + r(k + 30) * 10, c);
  } else if (n === 'vhouille') {
    // veine de houille : éclats noirs luisants dans la roche
    for (let k = 0; k < 3 + rich * 2; k++) { const x = 2 + r(k) * 12, y = 3 + r(k + 9) * 11; g.poly([x - 1.6, y + 1, x - 0.3, y - 1.4, x + 1.5, y + 0.6], '#1c1a1a'); g.dot(x - 0.2, y - 0.6, '#5a5a62'); }
  } else if (n === 'tourbe') {
    // tourbière : mottes brun-noir et mousse
    for (let k = 0; k < 2 + rich; k++) { const x = 3 + r(k) * 10, y = 4 + r(k + 9) * 9; g.box(x - 2, y - 1, 4, 2.5, k % 2 ? '#3a2a1c' : '#4a3422'); g.line(x - 2, y - 1, x + 2, y - 1, 0.6, '#6a5a2a'); }
    for (let k = 0; k < 4; k++) g.dot(2 + r(k + 40) * 12, 2 + r(k + 50) * 12, '#6a8a3a', 1.2);
  } else if (n === 'argile') {
    g.ell(8, 9, 6 + rich * 0.6, 4 + rich * 0.4, '#9a5434', false, 0.5); g.ell(6, 8, 2.6, 1.4, '#b8704a'); if (rich > 1) g.ell(11, 11, 2, 1.2, '#7a3e24'); if (rich > 2) g.ell(4, 12, 2, 1, '#a86040');
  }
  return g.pixels();
}

// ---------------------------------------------------------------------------------------------- bâtiments
/*
 * Bâtiments en pixel art fin et chaleureux (32 × 40 px pour une case, le camp en 72 × 72).
 * Chaque bâtiment a 2 images : au repos (0) et au travail (1) ; le niveau ajoute socle, palissade, totem.
 */
export const B_W = 32, B_H = 40, B_FOOT = 36;
/** Planches horizontales (bois). */
function planks(g: Spr, x0: number, y0: number, w: number, h: number, col: string) {
  g.box(x0, y0, w, h, col);
  for (let y = y0 + 3; y < y0 + h; y += 3) g.line(x0 + 0.5, y, x0 + w - 0.5, y, 0.7, '#3a2a1a');
  for (let y = y0; y < y0 + h; y += 3) { const k = Math.floor(hash(x0, y, 3) * (w - 2)); g.dot(x0 + 1 + k, y + 1, '#2a1e12', 1, 0.6); }
}
/** Chaume : triangle de paille avec des brins. */
function thatch(g: Spr, pts: number[], col: string) {
  g.poly(pts, col);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let k = 0; k < pts.length; k += 2) { x0 = Math.min(x0, pts[k]); x1 = Math.max(x1, pts[k]); y0 = Math.min(y0, pts[k + 1]); y1 = Math.max(y1, pts[k + 1]); }
  for (let k = 0; k < (x1 - x0) * 1.4; k++) {
    const x = x0 + hash(k, 1, 9) * (x1 - x0), y = y0 + hash(k, 2, 9) * (y1 - y0);
    g.line(x, y, x + 0.6, y + 2.5, 0.7, hash(k, 3, 9) < 0.5 ? '#e0c070' : '#8a6a30');
  }
}
/** Peau tendue (tente) avec coutures. */
function hide(g: Spr, pts: number[], col: string) {
  g.poly(pts, col);
  for (let k = 0; k + 3 < pts.length; k += 2) g.line(pts[k], pts[k + 1], (pts[k] + pts[k + 2]) / 2, (pts[k + 1] + pts[k + 3]) / 2, 0.6, '#4a3020');
}
function logs(g: Spr, x: number, y: number, n: number) {
  for (let k = 0; k < n; k++) { const yy = y - k * 2.6, xx = x + (k % 2) * 1.5; g.line(xx - 5, yy, xx + 4, yy, 2.6, '#6a4626'); g.ell(xx + 4.5, yy, 1.4, 1.4, '#d8a870'); g.dot(xx + 4.5, yy, '#8a6038'); }
}
function base(g: Spr, cx: number, by: number, level: number) {
  g.shadow(cx + 4, by, 13, 4.5, 0.4);
  if (level >= 2) { // socle de galets
    g.ell(cx, by - 1, 13, 4.2, '#5e584c');
    for (let k = 0; k < 11; k++) g.ell(cx - 12 + k * 2.4, by - 1 + Math.sin(k * 1.7) * 1.6, 1.5, 1.1, k % 3 ? '#9a9488' : '#b0aa9c', true);
  }
}
function crest(g: Spr, cx: number, by: number, level: number) {
  if (level >= 3) { // totem du clan
    g.line(cx - 13, by + 1, cx - 13, by - 26, 2, '#6a4626');
    g.box(cx - 14.5, by - 24, 3, 3, '#c85a30'); g.box(cx - 14.5, by - 20, 3, 2, '#e8c050'); g.dot(cx - 13, by - 22.5, '#1a1008');
    g.poly([cx - 12, by - 26, cx - 6, by - 24, cx - 12, by - 22], '#b83a2a');
  }
}
export function buildingSprite(t: BuildingId, level: number, frame = 0, stage = 0): HTMLCanvasElement {
  if (t === 'camp') return campSprite(stage, frame, level);
  if (t === 'cercle') return cercleSprite(stage);
  if (t === 'grandeforge') return grandeForgeSprite(stage);
  if (t === 'remparts') return rempartsSprite(stage);
  const g = new Spr(B_W, B_H), cx = 16, by = B_FOOT, f = frame;
  base(g, cx, by, level);
  if (t === 'bucheron') {
    // abri appentis en chaume, tas de bûches, billot et hache
    planks(g, cx - 10, by - 12, 14, 10, '#8a5e36');
    thatch(g, [cx - 12, by - 11, cx - 4, by - 22, cx + 6, by - 11], '#c09a4a');
    g.box(cx - 6, by - 8, 4, 6, '#2a1a10');
    logs(g, cx + 8, by - 2, 3);
    g.ell(cx + 2, by - 1, 3, 1.6, '#7a5230'); g.ell(cx + 2, by - 2, 2.6, 1, '#c89a68');
    if (f) { g.line(cx + 2, by - 3, cx + 4, by - 9, 1.2, '#6a4626'); g.poly([cx + 3, by - 10, cx + 6, by - 11, cx + 6, by - 8], '#9aa4ac'); g.dot(cx - 1, by - 4, '#e0c090'); g.dot(cx + 5, by - 5, '#e0c090'); }
    else { g.line(cx + 2, by - 3, cx + 8, by - 6, 1.2, '#6a4626'); g.poly([cx + 7, by - 8, cx + 10, by - 7, cx + 8, by - 5], '#9aa4ac'); }
  } else if (t === 'carriere') {
    // fosse de pierre, chèvre en bois avec corde et bloc suspendu, pic
    g.ell(cx, by - 3, 12, 4.5, '#4a463e'); g.ell(cx, by - 3.5, 10, 3.2, '#6a665c');
    for (let k = 0; k < 5; k++) g.ell(cx - 8 + k * 4, by - 4 + (k % 2), 2.2, 1.7, '#8e8a80', true);
    g.line(cx - 9, by - 2, cx - 3, by - 24, 1.8, '#7a5230'); g.line(cx + 9, by - 2, cx + 3, by - 24, 1.8, '#7a5230'); g.line(cx - 4, by - 23, cx + 4, by - 23, 2, '#8a6038');
    const hy = f ? by - 17 : by - 10;
    g.line(cx, by - 23, cx, hy - 2, 0.7, '#d8c090'); g.ell(cx, hy, 3.2, 2.6, '#9a968a', true);
    g.line(cx + 10, by, cx + 12, by - 9, 1.2, '#6a4626'); g.poly([cx + 9, by - 9, cx + 15, by - 11, cx + 12, by - 8], '#8a949c');
  } else if (t === 'cueilleur') {
    // hutte ronde en clayonnage, toit de chaume, panier de baies
    g.ell(cx, by - 7, 10, 7.5, '#8a6a3e');
    for (let y = by - 13; y < by - 1; y += 2) for (let x = cx - 9; x < cx + 10; x += 3) g.line(x, y, x + 2, y + 1, 0.8, (x + y) % 2 ? '#a8865a' : '#6a4e2c');
    thatch(g, [cx - 12, by - 11, cx, by - 24, cx + 12, by - 11], '#c8a456');
    g.box(cx - 2.5, by - 8, 5, 7, '#2a1a10');
    g.ell(cx + 10, by - 2, 4, 2.6, '#8a6438'); g.ell(cx + 10, by - 3.4, 3.2, 1.4, '#5a3e22');
    for (let k = 0; k < (f ? 6 : 3); k++) g.ell(cx + 8 + (k % 3) * 2, by - 4.5 - Math.floor(k / 3) * 1.4, 0.9, 0.9, k % 2 ? '#c83a54' : '#6a3aa8', true);
  } else if (t === 'glaisiere') {
    // fosse d'argile humide et séchoir à briques
    g.ell(cx - 2, by - 3, 11, 4.4, '#5a3020'); g.ell(cx - 2, by - 3.4, 9, 3.2, '#a85e3a');
    g.ell(cx - 5, by - 4, 3, 1.2, f ? '#5a8aa0' : '#4a7890');
    g.line(cx + 3, by - 2, cx + 3, by - 18, 1.4, '#7a5230'); g.line(cx + 13, by - 2, cx + 13, by - 18, 1.4, '#7a5230');
    for (let k = 0; k < 2; k++) { g.line(cx + 2, by - 8 - k * 6, cx + 14, by - 8 - k * 6, 1.2, '#8a6038'); for (let j = 0; j < 3; j++) g.box(cx + 4 + j * 3.4, by - 11 - k * 6, 2.6, 2.6, j % 2 ? '#c07a50' : '#b06a42'); }
  } else if (t === 'tourbiere') {
    // tourbière : fosse noire découpée en marches, briques de tourbe qui sèchent en tas croisés, louchet planté
    g.ell(cx - 3, by - 3, 11, 4.4, '#1e1a14'); g.ell(cx - 3, by - 3.6, 9, 3.2, '#3a2c1e'); g.box(cx - 10, by - 5, 6, 2, '#4a3828'); g.ell(cx - 6, by - 3, 3, 1, f ? '#5a7a80' : '#3a5a60');
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { const x = cx + 4 + k * 3.4 + r * 1.7, y = by - 3 - r * 2.4; g.box(x, y - 2, 3, 2.2, (k + r) % 2 ? '#4a3422' : '#5a4028', 'h'); }
    for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) g.box(cx + 6 + k * 3.4, by - 13 - r * 2.4, 3, 2.2, r ? '#6a5034' : '#5a4430', 'h');
    g.line(cx - 12, by - 2, cx - 9, by - 16, 1.2, '#6a4626'); g.poly([cx - 10.5, by - 16, cx - 7.5, by - 16, cx - 8, by - 20, cx - 10, by - 20], '#8a949c');
    if (f) { g.box(cx - 4, by - 9, 3, 2, '#4a3422', 'h'); g.dot(cx - 1, by - 8, '#a8b888'); }
    for (let k = 0; k < 4; k++) g.line(cx - 14 + k * 2, by, cx - 14.5 + k * 2, by - 3 - (k % 2), 0.6, '#6a8a3a');
  } else if (t === 'trefilerie') {
    // tréfilerie : banc d'étirage, bobine de fil qui tourne, ressorts empilés
    g.box(cx - 13, by - 7, 18, 5, '#7a5230', 'h'); g.line(cx - 12, by - 9, cx + 4, by - 9, 0.8, '#c8d4e0');
    const a = f ? 0.6 : 0; g.ell(cx + 8, by - 10, 5, 5, '#5a5e64'); g.ell(cx + 8, by - 10, 3.6, 3.6, '#a8b4c0'); g.line(cx + 8 - Math.cos(a) * 3, by - 10 - Math.sin(a) * 3, cx + 8 + Math.cos(a) * 3, by - 10 + Math.sin(a) * 3, 0.8, '#4a4e54');
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) g.ell(cx - 10 + k * 4, by - 13 - j * 1.6, 1.6, 0.8, '#8a98a8', false, 0);
    g.line(cx + 13, by - 1, cx + 13, by - 18, 1.4, '#6a4626'); g.ell(cx + 13, by - 19, 2.4, 2.4, '#7a5230');
  } else if (t === 'ressortier') {
    // grand ressort : un énorme ressort spiral d'acier dans un bâti de chêne, cliquet et roue de remontage
    g.box(cx - 12, by - 22, 3, 21, '#6a4626', 'h'); g.box(cx + 9, by - 22, 3, 21, '#6a4626', 'h'); g.box(cx - 12, by - 24, 24, 3, '#7a5230', 'h');
    const r0 = f ? 8 : 9.5; for (let k = 0; k < 5; k++) g.ell(cx, by - 12, r0 - k * 1.6, r0 - k * 1.6, k % 2 ? '#a8b4c0' : '#6a7888', false, 0);
    g.ell(cx, by - 12, 1.8, 1.8, '#3a3e44'); g.line(cx, by - 12, cx + r0, by - 12, 0.8, '#c8d4e0');
    g.ell(cx + 12, by - 5, 3, 3, '#7a5230'); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.dot(cx + 12 + Math.cos(a) * 3.6, by - 5 + Math.sin(a) * 3.6, '#5a3e22'); }
  } else if (t === 'tourneur') {
    // tour à rouages : établi, tour entraîné par une courroie, copeaux de laiton, rouages finis
    g.box(cx - 13, by - 9, 22, 4, '#8a6038', 'h'); for (const x of [cx - 11, cx + 7]) g.line(x, by - 5, x, by, 1.2, '#6a4626');
    g.box(cx - 8, by - 14, 10, 5, '#5a5e64', 'h'); const a = f ? 0.8 : 0; g.ell(cx - 3, by - 16, 3, 3, '#c8a040'); g.line(cx - 3, by - 16, cx - 3 + Math.cos(a) * 3, by - 16 + Math.sin(a) * 3, 0.8, '#6a5018');
    g.line(cx - 3, by - 19, cx + 10, by - 26, 0.6, '#3a2a1a'); g.line(cx + 10, by - 26, cx + 12, by - 4, 0.6, '#3a2a1a');
    for (let k = 0; k < 2; k++) { g.ell(cx + 6 + k * 4, by - 11, 2, 2, '#d8b040'); g.dot(cx + 6 + k * 4, by - 11, '#6a5018'); }
    if (f) for (let k = 0; k < 3; k++) g.dot(cx - 6 + k * 2, by - 10 - k, '#f0d060');
  } else if (t === 'optique') {
    // atelier d'optique : meule à polir horizontale, lentilles qui brillent, tube de laiton
    g.box(cx - 12, by - 8, 20, 4, '#8a6038', 'h'); g.line(cx - 10, by - 4, cx - 10, by, 1.2, '#6a4626'); g.line(cx + 6, by - 4, cx + 6, by, 1.2, '#6a4626');
    g.ell(cx - 4, by - 9, 6, 2, '#7a7468'); g.ell(cx - 4, by - 10, 5, 1.6, '#a8a090'); if (f) g.ell(cx - 4, by - 11, 2.4, 1, '#e8fcff');
    for (let k = 0; k < 3; k++) { g.ell(cx + 6 + (k % 2) * 3, by - 13 - k * 3, 2, 1.6, '#bfe8f0'); g.dot(cx + 5.4 + (k % 2) * 3, by - 13.6 - k * 3, '#ffffff'); }
    g.line(cx + 8, by - 3, cx + 14, by - 18, 2.6, '#a07820'); g.line(cx + 8.6, by - 4, cx + 14.4, by - 17, 0.8, '#f0d060');
  } else if (t === 'lunetier') {
    // lunetier : établi sous un auvent, une grande lunette sur son trépied, pointée vers le ciel
    planks(g, cx - 13, by - 18, 10, 14, '#8a5e36'); g.poly([cx - 15, by - 17, cx - 8, by - 23, cx - 1, by - 17], '#8a6a44');
    g.line(cx + 2, by, cx + 6, by - 9, 1, '#6a4626'); g.line(cx + 10, by, cx + 6, by - 9, 1, '#6a4626'); g.line(cx + 6, by, cx + 6, by - 9, 1, '#5a3e22');
    const tip = f ? [cx + 15, by - 24] : [cx + 14, by - 22]; g.line(cx + 1, by - 6, tip[0], tip[1], 3, '#a07820'); g.line(cx + 1.6, by - 7, tip[0] + 0.4, tip[1] + 0.6, 0.8, '#f0d060'); g.ell(tip[0], tip[1], 1.8, 1.8, '#bfe8f0');
  } else if (t === 'taille') {
    // établi de pierre, tas de silex, percuteur et éclats
    g.ell(cx, by - 4, 11, 4.6, '#5e5a50'); g.box(cx - 9, by - 10, 18, 5, '#8a867a', 'h'); g.box(cx - 9, by - 10, 18, 1, '#b4ae9e');
    for (let k = 0; k < 4; k++) g.poly([cx - 7 + k * 4, by - 10, cx - 5.5 + k * 4, by - 14 - (k % 2) * 2, cx - 4 + k * 4, by - 10], k % 2 ? '#3e4854' : '#4e5a68');
    const hx = f ? cx + 2 : cx + 7, hy = f ? by - 13 : by - 17;
    g.line(cx + 10, by - 4, hx, hy, 1.6, '#7a5230'); g.ell(hx, hy, 2, 1.6, '#7a766c', true);
    if (f) { g.dot(cx - 1, by - 15, '#fff0a0', 1.3); g.dot(cx + 1, by - 17, '#ffd060'); g.dot(cx - 3, by - 16, '#ffd060'); }
    g.poly([cx - 13, by - 1, cx - 10, by - 6, cx - 7, by - 1], '#4e5a68');
  } else if (t === 'riveterie') {
    // riveterie : appentis de briques, presse à vapeur (marteau qui frappe), bac de rivets, tuyau
    g.box(cx - 12, by - 14, 20, 14, '#a05a3a', 'h'); for (let y = by - 11; y < by; y += 3) g.line(cx - 12, y, cx + 8, y, 0.5, '#6a3420');
    g.poly([cx - 14, by - 14, cx - 2, by - 20, cx + 10, by - 14], '#5a646e');
    g.box(cx + 2, by - 24, 3, 22, '#4a525a'); g.box(cx - 1, by - 25, 12, 3, '#5a626c'); const hy = f ? by - 9 : by - 15; g.box(cx + 6, hy - 6, 5, 6, '#6a727c'); g.line(cx + 8.5, by - 22, cx + 8.5, hy - 6, 1.2, '#9aa4ae');
    g.box(cx + 5, by - 4, 7, 3, '#3a3e44'); if (f) { g.dot(cx + 8.5, by - 5, '#ffd060'); g.dot(cx + 10, by - 6, '#ffb040'); }
    g.box(cx - 10, by - 6, 6, 5, '#6a4a2a', 'h'); for (let k = 0; k < 4; k++) g.dot(cx - 9 + k * 1.4, by - 6.5, '#9aa4ae');
    g.line(cx - 14, by - 10, cx - 12, by - 10, 2, '#5a6470');
    if (f) g.ell(cx + 12, by - 27, 2, 1.5, '#e8ecf0', false, 0);
  } else if (t === 'mine' && level >= 5) {
    // mine à vapeur : maison des machines de briques (balancier qui sort du pignon), haute cheminée ronde, wagonnets sur rails
    g.ell(cx + 7, by - 3, 6, 2.6, '#3a3630'); g.ell(cx + 7, by - 3.4, 4, 1.6, '#0e0b08');
    g.box(cx - 12, by - 22, 14, 21, '#a05a3a', 'h'); for (let y = by - 19; y < by - 1; y += 3) g.line(cx - 12, y, cx + 2, y, 0.5, '#6a3420');
    g.poly([cx - 13, by - 22, cx - 5, by - 28, cx + 3, by - 22], '#5a4a4a');
    g.box(cx - 8, by - 18, 6, 9, '#2a2420'); g.ell(cx - 5, by - 18, 3, 2.4, '#2a2420'); if (f) g.box(cx - 7, by - 15, 4, 5, '#ffc060');
    const ba = f ? -1.5 : 1.5; g.line(cx - 2, by - 24, cx + 9, by - 24 + ba, 2.2, '#4a3a2a'); g.line(cx + 8, by - 23 + ba, cx + 8, by - 4, 0.8, '#9aa4ae');
    g.box(cx + 4, by - 34, 5, 32, '#8a4a30', 'cyl'); g.box(cx + 3.5, by - 35, 6, 2, '#5a3020'); for (let y = by - 30; y < by - 4; y += 4) g.line(cx + 4, y, cx + 9, y, 0.5, '#5a3020');
    if (f) for (let k = 0; k < 3; k++) g.ell(cx + 6.5 + k, by - 37 - k * 3.5, 2 + k * 0.7, 1.5 + k * 0.4, k % 2 ? '#8a8682' : '#aaa69e', false, 0);
    g.line(cx - 13, by + 1, cx + 13, by + 1, 0.6, '#9a9aa2'); const wx = cx - 11; g.box(wx, by - 3, 6, 3.4, '#4a4a50'); g.dot(wx + 1.5, by - 3.6, '#c8ccd4', 1.2); g.dot(wx + 4, by - 3.6, '#2a2a2a', 1.2);
  } else if (t === 'mine' && level >= 4) {
    // puits à treuil : chevalement de poutres, grande molette, câble qui plonge dans la margelle, cabane du treuil
    g.ell(cx - 2, by - 3, 8, 3.4, '#5a5448'); g.ell(cx - 2, by - 3.4, 5.6, 2.2, '#0e0b08');
    g.line(cx - 10, by - 2, cx - 4, by - 26, 2, '#6a4626'); g.line(cx + 5, by - 2, cx, by - 26, 2, '#5a3a1e');
    g.line(cx - 8, by - 12, cx + 3.4, by - 12, 1.4, '#7a5230'); g.line(cx - 6, by - 19, cx + 1.6, by - 19, 1.2, '#7a5230');
    g.box(cx - 6, by - 27, 8, 2, '#8a6038');
    const a0 = f * 0.8; g.ell(cx - 2, by - 28, 4.4, 4.4, '#3a3430', false, 0); g.ell(cx - 2, by - 28, 3.4, 3.4, '#6a625a', false, 0);
    for (let k = 0; k < 4; k++) { const an = a0 + k * Math.PI / 4; g.line(cx - 2 - Math.cos(an) * 3.4, by - 28 - Math.sin(an) * 3.4, cx - 2 + Math.cos(an) * 3.4, by - 28 + Math.sin(an) * 3.4, 0.7, '#9a9088'); }
    g.line(cx - 5.4, by - 28, cx - 5.4, by - 4, 0.6, '#e0c890'); g.line(cx + 1.4, by - 28, cx + 9, by - 10, 0.6, '#e0c890');
    g.box(cx + 6, by - 11, 9, 9, '#8a6a44'); g.poly([cx + 5, by - 11, cx + 10.5, by - 16, cx + 16, by - 11], '#5a4a3a'); g.box(cx + 9, by - 7, 2.5, 3, '#1a1410');
    g.box(cx + 13, by - 4, 4, 1.4, '#6a4626'); // l'arbre de transmission qui entraîne le treuil
  } else if (t === 'mine') {
    // entrée de galerie étayée dans un talus de roche, wagonnet de minerai ; level 2 : étais doublés et treuil ; level 3 : portail de pierre, rails et lanterne
    g.ell(cx, by - 8, 13, 9, '#6a6152', true, 0.12); g.ell(cx - 3, by - 12, 7, 4, '#857a68');
    g.ell(cx, by - 5, 6, 5, '#120e0a'); g.box(cx - 6, by - 11, 12, 1.6, '#7a5230'); g.line(cx - 5.5, by - 10, cx - 5.5, by - 1, 1.6, '#7a5230'); g.line(cx + 5.5, by - 10, cx + 5.5, by - 1, 1.6, '#7a5230');
    if (level >= 3) { // portail de pierre taillée, rails qui sortent de la galerie, lanterne
      g.box(cx - 9, by - 15, 18, 3, '#c0b8a6'); g.box(cx - 9.5, by - 12, 3.4, 11, '#aca492'); g.box(cx + 6.1, by - 12, 3.4, 11, '#aca492');
      for (let k = 0; k < 4; k++) g.line(cx - 8 + k * 5, by - 15, cx - 8 + k * 5, by - 12, 0.5, '#7a7464');
      g.line(cx - 9.5, by - 7, cx - 6.1, by - 7, 0.5, '#7a7464'); g.line(cx + 6.1, by - 6, cx + 9.5, by - 6, 0.5, '#7a7464');
      g.line(cx - 2, by - 4, cx - 4, by + 2, 0.7, '#9a9aa2'); g.line(cx + 2, by - 4, cx + 4, by + 2, 0.7, '#9a9aa2');
      g.dot(cx + 8, by - 15, f ? '#ffe080' : '#f0b040', 1.5);
    } else if (level >= 2) { g.line(cx - 8, by - 13, cx - 8, by - 1, 1.6, '#6a4626'); g.line(cx + 8, by - 13, cx + 8, by - 1, 1.6, '#6a4626'); g.box(cx - 9, by - 15, 18, 2, '#8a6038'); g.ell(cx + 10, by - 18, 2.5, 2.5, '#6a4626'); g.line(cx + 10, by - 18, cx + 3, by - 8, 0.6, '#d8c090'); }
    const wx = f ? cx + 9 : cx + 6; g.box(wx - 3, by - 5, 7, 4, '#5a4a3a'); g.ell(wx - 1, by - 1, 1.2, 1.2, '#2a2420'); g.ell(wx + 3, by - 1, 1.2, 1.2, '#2a2420');
    g.dot(wx - 1, by - 6, '#3aa07c', 1.4); g.dot(wx + 2, by - 6, '#c8ccd4', 1.2);
  } else if (t === 'charbonniere') {
    // meule de bois recouverte de terre qui fume
    g.ell(cx, by - 6, 11, 7, '#4a3a2a', true, 0.12); for (let k = 0; k < 8; k++) g.dot(cx - 8 + k * 2.2, by - 8 + (k % 3), '#6a5236');
    g.ell(cx, by - 11, 6, 3, '#5a4632');
    for (let k = 0; k < 3; k++) { const y = by - 15 - k * 5 - (f ? 2 : 0); g.ell(cx + (k % 2 ? 2 : -1), y, 2.5 + k, 2 + k * 0.6, '#9a948a', false, 0); }
    g.dot(cx - 4, by - 3, f ? '#f09030' : '#c05a20', 1.4); logs(g, cx + 10, by - 1, 2);
  } else if (t === 'fonderie') {
    // four à creuset en argile avec cheminée ; grande fonderie : soufflets de peau et deux creusets
    g.box(cx - 9, by - 14, 18, 13, '#9a5a3a', 'cyl'); for (let k = 0; k < 4; k++) g.line(cx - 8, by - 12 + k * 3, cx + 8, by - 12 + k * 3, 0.5, '#6a3a22');
    g.box(cx + 2, by - 26, 5, 13, '#8a4e30', 'cyl'); g.ell(cx + 4.5, by - 26, 2.5, 1, '#2a1a10');
    g.ell(cx - 3, by - 5, 3.5, 3, '#1a0c06'); g.ell(cx - 3, by - 4, 2.4, 1.8, f ? '#ffb040' : '#e07020');
    if (f) { g.dot(cx + 4, by - 29, '#ffd060'); g.dot(cx + 6, by - 31, '#f09030'); }
    if (level >= 2) { hide(g, [cx - 15, by - 4, cx - 11, by - 12, cx - 8, by - 4], '#a07a50'); g.line(cx - 11, by - 8, cx - 8, by - 7, 1.2, '#6a4626'); g.ell(cx + 11, by - 3, 3, 2.4, '#5a3020'); g.ell(cx + 11, by - 4, 2, 1, f ? '#ffb040' : '#c08a3a'); }
  } else if (t === 'forge') {
    // enclume de pierre, foyer à braises, marteau qui frappe
    g.box(cx - 12, by - 16, 9, 15, '#7a6a5a', 'cyl'); g.ell(cx - 7.5, by - 15, 3.5, 1.4, f ? '#ff9a30' : '#c05a20');
    planks(g, cx - 14, by - 22, 12, 3, '#8a6038');
    g.box(cx + 1, by - 8, 10, 3, '#5a5a5e', 'h'); g.box(cx + 4, by - 5, 4, 4, '#4a4a4e');
    const hy = f ? by - 9 : by - 16; g.line(cx + 12, by - 4, cx + 7, hy, 1.4, '#7a5230'); g.box(cx + 4.5, hy - 2, 5, 3, '#c08a3a');
    if (f) { g.dot(cx + 3, by - 11, '#ffe080'); g.dot(cx + 10, by - 12, '#ffb040'); g.dot(cx + 6, by - 13, '#fff0a0'); }
  } else if (t === 'grenier') {
    // grenier : silo de vannerie au toit de chaume ; le grand grenier est posé sur pilotis, avec une échelle
    const up = level >= 2 ? 7 : 0;
    if (up) { for (const px of [cx - 7, cx + 7, cx - 3, cx + 3]) g.line(px, by - 1, px, by - 1 - up, 1.4, '#6a4626'); g.line(cx + 9, by, cx + 12, by - up - 4, 1, '#8a6038'); g.line(cx + 10, by - 3, cx + 12.5, by - 4, 0.8, '#8a6038'); }
    g.ell(cx, by - 4 - up, 8, 3, '#6a4e2c');
    g.box(cx - 8, by - 15 - up, 16, 11, '#a8865a', 'cyl');
    for (let y = by - 14 - up; y < by - 4 - up; y += 2) for (let x = cx - 7; x < cx + 8; x += 3) g.line(x, y, x + 2, y + 1, 0.7, (x + y) % 2 ? '#c8a470' : '#7a5a34');
    thatch(g, [cx - 11, by - 14 - up, cx, by - 26 - up, cx + 11, by - 14 - up], '#c8a456');
    g.box(cx - 2, by - 9 - up, 4, 5, '#2a1a10');
    if (f) g.dot(cx, by - 27 - up, '#f0d070');
  } else if (t === 'porte') {
    // sortie du camp : portique de bois, panier qu'on remplit dans les réserves
    g.line(cx - 8, by - 1, cx - 8, by - 20, 2, '#6a4626'); g.line(cx + 8, by - 1, cx + 8, by - 20, 2, '#6a4626');
    g.line(cx - 10, by - 20, cx + 10, by - 21, 2.2, '#8a6038'); g.line(cx - 9, by - 17, cx + 9, by - 18, 1, '#a07a48');
    g.poly([cx - 3, by - 20, cx, by - 25, cx + 3, by - 20], '#c8a456');
    const lift = f ? 3 : 0;
    g.line(cx, by - 18, cx, by - 9 - lift, 0.6, '#d8c090');
    g.ell(cx, by - 6 - lift, 4, 3, '#9a7848', true); g.ell(cx, by - 8.4 - lift, 3.2, 1, '#5a3e22');
    g.ell(cx, by - 1, 9, 2.2, '#6a5a3e');
  } else if (t === 'croisement') {
    // croisement : deux chemins de dalles qui se croisent, le nord-sud passe sur un petit pont de planches
    g.box(cx - 10, by - 9, 20, 6, '#7a6444'); for (let k = 0; k < 5; k++) g.box(cx - 9 + k * 4, by - 8, 3, 4, '#9a8a6a');
    g.box(cx - 4, by - 16, 8, 16, '#8a6038', 'h'); for (let y = by - 15; y < by; y += 2.5) g.line(cx - 4, y, cx + 4, y, 0.6, '#5a3e22');
    g.line(cx - 5, by - 16, cx - 5, by, 0.8, '#4a3020'); g.line(cx + 5, by - 16, cx + 5, by, 0.8, '#4a3020');
  } else if (t === 'pont') {
    // passerelle : pilier de pierres et rampe de planches
    g.ell(cx, by - 2, 8, 3, '#5e584c');
    for (let k = 0; k < 4; k++) g.ell(cx - 4 + (k % 2) * 7, by - 4 - Math.floor(k / 2) * 4, 3, 2.4, k % 2 ? '#9a968a' : '#b0aa9c', true);
    g.line(cx - 6, by - 6, cx - 6, by - 17, 1.6, '#6a4626'); g.line(cx + 6, by - 6, cx + 6, by - 17, 1.6, '#6a4626');
    g.box(cx - 8, by - 19, 16, 4, '#a07a48', 'h'); for (let x = cx - 7; x < cx + 8; x += 3) g.line(x, by - 19, x, by - 15, 0.6, '#5a3e22');
    if (f) g.dot(cx, by - 21, '#f0d070');
  } else if (t === 'trieur') {
    // trieur : poteau à chiffons de couleur au milieu de trois départs de chemin
    for (const a of [0, Math.PI / 2, -Math.PI / 2]) g.line(cx + Math.cos(a) * 3, by - 6 + Math.sin(a) * 2, cx + Math.cos(a) * 10, by - 6 + Math.sin(a) * 5.5, 3, '#7a6444');
    g.ell(cx, by - 6, 5, 3, '#6a5a3e');
    g.line(cx, by - 6, cx, by - 22, 1.6, '#6a4626');
    g.poly([cx, by - 22, cx + 7, by - 20, cx, by - 18], '#c83a2a'); g.poly([cx, by - 17, cx - 6, by - 15, cx, by - 13], '#3a7ac8');
    if (f) g.dot(cx + 6, by - 20, '#ffe0a0');
  } else if (t === 'carrefour') {
    // croisement de sentiers : cairn de pierres et poteau indicateur à quatre bras
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.line(cx + Math.cos(a) * 4, by - 6 + Math.sin(a) * 3, cx + Math.cos(a) * 10, by - 6 + Math.sin(a) * 5.5, 3, '#7a6444'); }
    g.ell(cx, by - 6, 6, 3.6, '#6a5a3e');
    for (let k = 0; k < 5; k++) g.ell(cx - 3 + (k % 3) * 3, by - 6 - Math.floor(k / 3) * 2.2, 1.9, 1.5, k % 2 ? '#9a968a' : '#b0aa9c', true);
    g.line(cx, by - 8, cx, by - 22, 1.6, '#6a4626');
    g.line(cx - 6, by - 20, cx + 6, by - 18, 1.6, '#a07a48'); g.line(cx - 5, by - 15, cx + 5, by - 17, 1.6, '#8a6038');
    if (f) g.dot(cx + 5, by - 18, '#f0d070');
  } else if (t === 'reserve') {
    // tas de stockage sous un auvent de peau ; il se remplit (frame = 0 à 3)
    g.line(cx - 11, by - 1, cx - 11, by - 18, 1.6, '#6a4626'); g.line(cx + 11, by - 1, cx + 11, by - 18, 1.6, '#6a4626');
    hide(g, [cx - 13, by - 17, cx, by - 23, cx + 13, by - 17, cx + 12, by - 15, cx - 12, by - 15], '#a07a50');
    g.ell(cx, by - 2, 11, 3, '#5a4a32');
    const fill = f;
    if (fill >= 1) { g.ell(cx - 5, by - 4, 3.4, 3, '#9a7848', true); g.ell(cx - 5, by - 6.4, 2.6, 1, '#5a3e22'); g.ell(cx + 6, by - 4, 3, 2.6, '#b06a40', true); }
    if (fill >= 2) { logs(g, cx + 1, by - 2, 2); g.ell(cx - 8, by - 8, 2.4, 2.2, '#8a8478', true); }
    if (fill >= 3) { g.ell(cx + 3, by - 10, 3.2, 2.8, '#9a7848', true); g.ell(cx - 3, by - 11, 2.4, 2.2, '#c07a50', true); g.ell(cx + 8, by - 9, 2, 2, '#9aa050', true); }
  } else if (t === 'tresseur') {
    // métier à tresser : cadre, fils, navette, rouleau de corde
    g.line(cx - 10, by, cx - 10, by - 24, 2, '#7a5230'); g.line(cx + 10, by, cx + 10, by - 24, 2, '#7a5230');
    g.line(cx - 11, by - 23, cx + 11, by - 23, 2, '#8a6038'); g.line(cx - 11, by - 4, cx + 11, by - 4, 2, '#8a6038');
    for (let k = 0; k < 8; k++) g.line(cx - 7.5 + k * 2.2, by - 22, cx - 7.5 + k * 2.2, by - 5, 0.7, k % 2 ? '#d8c088' : '#a8b060');
    const sy = f ? by - 17 : by - 11; g.box(cx - 8, sy, 16, 2, '#6a4626');
    g.ell(cx + 13, by - 2, 3.6, 2.6, '#b89a68'); g.ell(cx + 13, by - 2, 1.5, 1, '#6a5030');
  } else if (t === 'four') {
    // four-dôme en argile, cheminée, bouche rougeoyante
    g.ell(cx, by - 9, 12, 10, '#9a6040', true, 0.12);
    for (let k = 0; k < 6; k++) g.line(cx - 10 + k * 4, by - 14 + (k % 2) * 3, cx - 8 + k * 4, by - 13 + (k % 2) * 3, 0.6, '#6a3e26');
    g.ell(cx, by - 16, 6, 3.5, '#b0744c');
    g.box(cx + 4, by - 25, 4, 8, '#8a5638', 'cyl');
    g.ell(cx, by - 4, 5, 4, '#1a0c06'); g.ell(cx, by - 3, 3.6, 2.4, f ? '#f09030' : '#c05a20'); g.dot(cx, by - 4, f ? '#fff0a0' : '#f0a040', 1.2);
    logs(g, cx - 10, by - 1, 2);
  } else if (t === 'basfourneau') {
    if (level >= 2) {
      // haut fourneau : tour de moellons cerclée de fer, rampe de chargement, soufflet, coulée rougeoyante
      g.box(cx - 8, by - 30, 16, 29, '#8a8274', 'cyl'); for (let y = by - 28; y < by - 1; y += 4) g.line(cx - 8, y, cx + 8, y, 0.5, '#5e584e');
      for (const y of [by - 24, by - 12]) g.box(cx - 9, y, 18, 1.6, '#4a5058');
      g.ell(cx, by - 30, 7, 2, '#2a1a10'); g.ell(cx, by - 30, 4, 1, f ? '#ffb040' : '#a04a20');
      g.line(cx + 14, by - 1, cx + 7, by - 28, 2, '#7a5230');
      hide(g, [cx - 16, by - 6, cx - 12, by - 14, cx - 9, by - 6], '#8a6a48');
      g.ell(cx, by - 4, 4, 3, '#1a0c06'); g.ell(cx, by - 3, 3, 1.6, f ? '#ffd060' : '#e07020');
      if (f) for (let k = 0; k < 3; k++) g.dot(cx - 2 + k * 2, by - 33 - k * 2, k % 2 ? '#ffb040' : '#ffe080');
    } else {
      // bas fourneau : tour d'argile tronconique, trou de tuyère, scories au pied
      g.poly([cx - 9, by - 1, cx - 5, by - 24, cx + 5, by - 24, cx + 9, by - 1], '#a0603e');
      for (let k = 0; k < 5; k++) g.line(cx - 8 + k, by - 4 - k * 4, cx + 8 - k, by - 4 - k * 4, 0.5, '#6a3a22');
      g.ell(cx, by - 24, 5, 1.6, '#2a1a10'); if (f) g.ell(cx, by - 24, 3, 0.9, '#ffb040');
      g.ell(cx - 2, by - 5, 2.6, 2.2, '#1a0c06'); g.ell(cx - 2, by - 4.5, 1.6, 1.2, f ? '#ffd060' : '#c05a20');
      g.line(cx + 8, by - 6, cx + 14, by - 4, 1.4, '#7a5230');
      for (let k = 0; k < 4; k++) g.ell(cx + 10 + (k % 2) * 2, by - 1 - Math.floor(k / 2) * 1.6, 1.6, 1.2, '#3a3230', true);
      if (f) for (let k = 0; k < 2; k++) g.ell(cx + k * 2, by - 28 - k * 4, 2 + k, 1.6 + k * 0.5, '#8a847a', false, 0);
    }
  } else if (t === 'noria') {
    // noria : grande roue à godets dans son bâti, une goulotte qui verse l'eau
    g.line(cx - 10, by, cx - 8, by - 26, 1.6, '#6a4626'); g.line(cx + 10, by, cx + 8, by - 26, 1.6, '#6a4626');
    const a0 = f ? 0.4 : 0; g.ell(cx, by - 14, 11, 11, '#5a3e22'); g.ell(cx, by - 14, 9, 9, '#14110d');
    for (let k = 0; k < 8; k++) { const a = a0 + k * Math.PI / 4; g.line(cx, by - 14, cx + Math.cos(a) * 9, by - 14 + Math.sin(a) * 9, 1, '#a07a48'); g.box(cx + Math.cos(a) * 10 - 1.5, by - 14 + Math.sin(a) * 10 - 1.5, 3, 3, '#8a6038'); }
    g.ell(cx, by - 14, 2, 2, '#4a5058', true);
    g.box(cx + 6, by - 27, 9, 2.4, '#8a8274', 'h'); g.line(cx + 14, by - 25, cx + 14, by - 20, 1.6, '#5aa0d0'); if (f) g.dot(cx + 14, by - 19, '#c8e8f8');
    g.ell(cx, by - 1, 9, 2.2, '#3a6a8a');
  } else if (t === 'puits') {
    // puits maçonné : margelle ronde, deux montants, treuil et seau
    g.ell(cx, by - 4, 8, 4, '#7a766c'); g.box(cx - 8, by - 10, 16, 6, '#9a968a', 'cyl'); g.ell(cx, by - 10, 8, 3, '#b0aa9c'); g.ell(cx, by - 10, 6, 2, '#1e3a4e');
    g.line(cx - 7, by - 10, cx - 7, by - 24, 1.6, '#6a4626'); g.line(cx + 7, by - 10, cx + 7, by - 24, 1.6, '#6a4626'); g.line(cx - 8, by - 23, cx + 8, by - 23, 2, '#7a5230');
    g.poly([cx - 10, by - 24, cx, by - 30, cx + 10, by - 24], '#a8603a');
    const sy = f ? by - 20 : by - 14; g.line(cx, by - 23, cx, sy, 0.6, '#d8c090'); g.box(cx - 2, sy, 4, 3, '#8a6038');
  } else if (t === 'aqueduc') {
    // pile d'aqueduc : pilier de moellons, chapiteau et rigole bleue au sommet (les arches sont dessinées entre les piles)
    g.box(cx - 5, by - 30, 10, 29, '#a8a090', 'cyl'); for (let y = by - 27; y < by; y += 4) g.line(cx - 5, y, cx + 5, y, 0.5, '#7a7468');
    g.box(cx - 8, by - 33, 16, 4, '#c4bcac', 'h'); g.box(cx - 6, by - 34, 12, 1.6, f ? '#6ab8e0' : '#4a88b0');
  } else if (t === 'meule') {
    // meule : grosse pierre ronde sur sa table, tirée par un âne qui tourne
    g.ell(cx, by - 4, 11, 4.5, '#6a665c'); g.ell(cx, by - 6, 9, 3.5, '#9a968a');
    g.box(cx - 3, by - 16, 6, 10, '#8a867a', 'cyl'); g.ell(cx, by - 16, 3, 1.2, '#b0aa9c');
    const ax = f ? cx + 8 : cx - 8; g.line(cx, by - 12, ax, by - 9, 1.2, '#7a5230');
    g.ell(ax, by - 8, 4, 2.6, '#8a7e70', true); g.ell(ax + (f ? 3 : -3), by - 10, 1.8, 1.6, '#7a6e60'); g.line(ax - 2, by - 6, ax - 2, by - 3, 1, '#5a5048'); g.line(ax + 2, by - 6, ax + 2, by - 3, 1, '#5a5048');
    g.ell(cx + 3, by - 5, 2, 1, '#e8e0c8');
  } else if (t === 'chaufour') {
    // four à chaux : tour de pierre trapue, gueule rougeoyante, tas de chaux blanche
    g.poly([cx - 11, by - 1, cx - 8, by - 22, cx + 8, by - 22, cx + 11, by - 1], '#8e887c'); for (let k = 0; k < 5; k++) g.line(cx - 10 + k * 0.6, by - 4 - k * 4, cx + 10 - k * 0.6, by - 4 - k * 4, 0.5, '#5e584e');
    g.ell(cx, by - 22, 8, 2, '#2a1a10'); if (f) g.ell(cx, by - 22, 5, 1, '#ffb040');
    g.ell(cx - 2, by - 6, 3.6, 3, '#1a0c06'); g.ell(cx - 2, by - 5, 2.4, 1.6, f ? '#ffd060' : '#c05a20');
    g.ell(cx + 10, by - 2, 4, 2.4, '#e8e4d8', true);
    if (f) for (let k = 0; k < 2; k++) g.ell(cx + k * 2, by - 26 - k * 4, 2.4 + k, 1.8 + k * 0.5, '#c8c4bc', false, 0);
  } else if (t === 'verrerie') {
    // verrerie : four bombé de briques avec ses ouvreaux rougeoyants, cannes du verrier
    g.ell(cx, by - 9, 12, 10, '#a05a3a', true, 0.1); for (let k = 0; k < 3; k++) g.line(cx - 10 + k, by - 6 - k * 4, cx + 10 - k, by - 6 - k * 4, 0.5, '#6a3420');
    for (const ox of [-6, 0, 6]) { g.ell(cx + ox, by - 8, 2, 1.8, '#1a0c06'); g.ell(cx + ox, by - 7.6, 1.4, 1.1, f ? '#ffd060' : '#c05a20'); }
    g.box(cx - 2, by - 26, 4, 8, '#8a5638', 'cyl');
    g.line(cx + 8, by - 1, cx + 14, by - 12, 1, '#5a5e64'); g.ell(cx + 14, by - 12, 1.6, 1.6, f ? '#ffb040' : '#a8d8d0');
    if (f) for (let k = 0; k < 2; k++) g.ell(cx + k, by - 30 - k * 4, 2.2 + k, 1.6 + k * 0.5, '#b4aea6', false, 0);
  } else if (t === 'affinerie') {
    // affinage : foyer de pierre et gros marteau à manche (martinet) qui frappe la loupe
    g.box(cx - 13, by - 12, 11, 11, '#7a7064', 'cyl'); g.ell(cx - 7.5, by - 12, 4, 1.4, f ? '#ffb040' : '#c05a20');
    g.box(cx + 1, by - 6, 11, 5, '#5a5a5e', 'h');
    g.ell(cx + 6, by - 7, 3, 1.6, f ? '#ffd060' : '#e07020');
    g.line(cx + 13, by - 1, cx + 13, by - 16, 1.6, '#6a4626');
    const hx = f ? cx + 6 : cx + 3, hy = f ? by - 10 : by - 19;
    g.line(cx + 13, by - 14, hx, hy, 1.8, '#7a5230'); g.box(hx - 3, hy - 2, 6, 4, '#4a4e54');
    if (f) { g.dot(cx + 3, by - 10, '#ffe080'); g.dot(cx + 9, by - 11, '#ffb040'); }
  } else if (t === 'taillanderie') {
    // atelier : auvent de planches, établi, outils de fer accrochés, petite forge
    g.line(cx - 12, by - 1, cx - 12, by - 20, 1.6, '#6a4626'); g.line(cx + 12, by - 1, cx + 12, by - 20, 1.6, '#6a4626');
    planks(g, cx - 14, by - 23, 28, 4, '#a07a48');
    planks(g, cx - 13, by - 18, 26, 7, '#8a5e36');
    for (let k = 0; k < 4; k++) { const x = cx - 9 + k * 6; g.line(x, by - 18, x, by - 13, 0.8, '#6a4626'); g.poly([x - 1.5, by - 13, x + 1.5, by - 13, x, by - 10], '#9aa4ac'); }
    g.box(cx - 10, by - 7, 20, 2.4, '#7a5230', 'h'); g.line(cx - 8, by - 5, cx - 8, by - 1, 1.2, '#6a4626'); g.line(cx + 8, by - 5, cx + 8, by - 1, 1.2, '#6a4626');
    g.ell(cx + 4, by - 8, 2, 1, f ? '#ffb040' : '#c05a20');
  } else if (t === 'clouterie') {
    // cloutier : billot et enclumette, caisses de clous
    g.ell(cx - 3, by - 3, 5, 2.4, '#6a4626'); g.box(cx - 7, by - 9, 8, 6, '#8a6038', 'cyl'); g.box(cx - 6, by - 11, 6, 2.4, '#5a5e64', 'h');
    const hy = f ? by - 12 : by - 18; g.line(cx + 4, by - 6, cx - 1, hy, 1.2, '#7a5230'); g.box(cx - 3, hy - 1.6, 4, 2.6, '#6a7078');
    for (const [x, y] of [[cx + 6, by - 2], [cx + 10, by - 6]]) { g.box(x - 3, y - 5, 7, 5, '#a8865a', 'h'); for (let k = 0; k < 3; k++) g.dot(x - 1.5 + k * 2, y - 5.5, '#c8ccd4'); }
    if (f) g.dot(cx - 3, by - 13, '#ffe080');
  } else if (t === 'scierie') {
    // scie de long : tronc sur chevalet, scieur en haut et en bas, tas de planches
    g.line(cx - 12, by - 1, cx - 9, by - 13, 1.6, '#6a4626'); g.line(cx - 6, by - 1, cx - 9, by - 13, 1.6, '#6a4626');
    g.line(cx + 6, by - 1, cx + 9, by - 13, 1.6, '#6a4626'); g.line(cx + 12, by - 1, cx + 9, by - 13, 1.6, '#6a4626');
    g.line(cx - 13, by - 14, cx + 13, by - 14, 4, '#7a5634'); g.ell(cx + 13, by - 14, 1.6, 2, '#d8a870');
    const sy = f ? 3 : -3; g.line(cx + sy, by - 22, cx + sy, by - 6, 0.8, '#c8ccd4'); g.box(cx + sy - 2, by - 23, 4, 1.4, '#7a5230');
    for (let k = 0; k < 3; k++) g.box(cx - 14 + k * 0.6, by - 3 - k * 1.6, 10, 1.6, k % 2 ? '#c89a60' : '#b0844c');
    if (f) { g.dot(cx + sy + 1, by - 9, '#e8d0a0'); g.dot(cx + sy - 2, by - 8, '#e8d0a0'); }
  } else if (t === 'taillerie') {
    // taille de pierre : bloc brut, tailleur au ciseau, pile de moellons équarris
    g.ell(cx - 4, by - 6, 7, 5.5, '#8e8a80', true, 0.2);
    for (let k = 0; k < 6; k++) g.box(cx + 3 + (k % 3) * 3.4, by - 4 - Math.floor(k / 3) * 3, 3.2, 3, k % 2 ? '#b8b0a0' : '#a8a090');
    const cx2 = f ? cx - 4 : cx - 1; g.line(cx2, by - 12, cx2 + 2, by - 18, 1, '#9aa4ac'); g.box(cx2 + 1, by - 21, 3, 3, '#7a5230');
    if (f) { g.dot(cx - 6, by - 11, '#f0f0e0'); g.dot(cx - 3, by - 13, '#d8d4c8'); }
  }
  if (t === 'grenier' && level >= 3) {
    // entrepôt : halle de charpente clouée, toit de tuiles, grande porte (redessinée par-dessus le grenier)
    const e = new Spr(B_W, B_H); base(e, cx, by, 2);
    planks(e, cx - 13, by - 17, 26, 16, '#8a5e36');
    for (const x of [cx - 13, cx - 4, cx + 5, cx + 12]) e.line(x, by - 17, x, by - 1, 1.2, '#5a3e22');
    e.poly([cx - 15, by - 16, cx, by - 30, cx + 15, by - 16], '#a8603a'); for (let y = by - 27; y < by - 16; y += 2.5) e.line(cx - (y - (by - 30)) * 1.07, y, cx + (y - (by - 30)) * 1.07, y, 0.6, '#7a3e24');
    e.box(cx - 4, by - 11, 8, 10, '#2a1a10'); e.line(cx, by - 11, cx, by - 1, 0.6, '#5a3e22');
    if (f) e.dot(cx, by - 31, '#f0d070');
    return e.canvas();
  }
  if (t === 'pont' && level >= 2) {
    // pont de pierre : arche de moellons
    const e = new Spr(B_W, B_H); e.shadow(cx + 4, by, 13, 4, 0.4);
    e.box(cx - 13, by - 16, 26, 15, '#a8a090', 'h'); for (let y = by - 14; y < by - 1; y += 3) e.line(cx - 13, y, cx + 13, y, 0.5, '#7a7468');
    e.ell(cx, by - 1, 7, 8, '#1a1612'); e.box(cx - 14, by - 19, 28, 3, '#c4bcac', 'h');
    for (let x = cx - 13; x < cx + 14; x += 4) e.box(x, by - 22, 2.4, 3, '#b8b0a0');
    if (f) e.dot(cx, by - 23, '#f0d070');
    return e.canvas();
  }
  if (t !== 'grenier') crest(g, cx, by, level);
  return g.canvas();
}
/** Camp du clan (72 × 72) : tentes de peau, foyer central, séchoir ; le foyer grandit avec le grand projet. */
export const CAMP_W = 72, CAMP_OX = 12, CAMP_OY = 20;
/**
 * Le camp change d'aspect avec son niveau (un par âge) : tentes, huttes rondes, maisons de bois, maisons de briques,
 * maisons à colombages et clocher. `lv` = niveau du camp (1 à 7).
 */
export function campSprite(stage: number, frame = 0, lv0 = 1): HTMLCanvasElement {
  if (lv0 >= 9) return campModern(lv0, frame);
  const lv = [1, 3, 5, 5, 5, 5, 5, 5][lv0 - 1] || 5, era = lv0 >= 8 ? 5 : lv0 >= 7 ? 4 : lv0 >= 6 ? 3 : lv0 >= 5 ? 2 : lv0 >= 4 ? 1 : 0;
  const g = new Spr(CAMP_W, CAMP_W), cx = 36, fy = 46;
  g.shadow(cx + 4, fy + 14, 32, 9, 0.3);
  g.ell(cx, fy + 6, 30, 16, '#6e5a3a'); g.ell(cx, fy + 5, 28, 14, '#86704a');
  for (let k = 0; k < 40; k++) g.dot(cx - 26 + hash(k, 1, 5) * 52, fy - 6 + hash(k, 2, 5) * 22, '#6a5434');
  const tent = (x: number, y: number, col: string, h = 18) => {
    hide(g, [x - 10, y, x - 1, y - h, x + 10, y], col);
    g.poly([x - 2.5, y, x - 0.5, y - 8, x + 1.5, y], '#24160c', false);
    g.line(x - 1, y - h, x - 4, y - h - 4, 1, '#5a4030'); g.line(x - 1, y - h, x + 2, y - h - 4, 1, '#5a4030');
    g.line(x - 7, y - 4, x + 6, y - 6, 0.6, '#c8a878');
  };
  /** Une demeure du camp selon l'âge, posée au sol en (x, y). */
  const dwell = (x: number, y: number, k: number) => {
    if (era === 0) { tent(x, y, ['#a07a50', '#b08a5a', '#8a6a46'][k], [18, 20, 16][k]); return; }
    if (era === 1) { // hutte ronde de clayonnage et chaume
      g.ell(x, y - 4, 8, 5, '#8a6a3e'); for (let yy = y - 8; yy < y; yy += 2) g.line(x - 7, yy, x + 7, yy, 0.5, '#6a4e2c');
      thatch(g, [x - 10, y - 6, x, y - 20, x + 10, y - 6], '#c8a456'); g.box(x - 2, y - 6, 4, 6, '#2a1a10'); return;
    }
    const W2 = 14, x0 = x - 9, xr = x0 + W2, wall = era >= 4 ? 13 : 9;
    const wallCol = era === 2 ? '#8a5e36' : era === 3 ? '#b05a3a' : era === 5 ? '#ddd5bf' : '#e8dcc0', roof = era === 2 ? '#9a7448' : era === 3 ? '#a8603a' : era === 5 ? '#4a4e5a' : '#7a4028';
    sideWall(g, xr, y, y - wall, 5, wallCol);
    if (era === 2) planks(g, x0, y - wall, W2, wall, wallCol); else g.box(x0, y - wall, W2, wall, wallCol, 'h');
    if (era === 3) for (let yy = y - wall + 2; yy < y; yy += 3) g.line(x0, yy, xr, yy, 0.5, '#7a3a24');
    if (era === 5) { g.box(x0 + 2, y - wall + 3, 3, 4, '#3a4a5a'); g.box(xr - 5, y - wall + 3, 3, 4, '#3a4a5a'); g.box(x0, y - 8, W2, 1, '#b8b09c'); }
    if (era === 4) { for (const xx of [x0, x0 + 7, xr]) g.line(xx, y - wall, xx, y, 1, '#4a3018'); g.line(x0, y - 7, xr, y - 7, 1, '#4a3018'); g.line(x0, y - wall, x0 + 7, y - 7, 0.8, '#4a3018'); }
    gableRoof(g, x0, xr, y - wall + 1, y - wall - (era >= 4 ? 12 : 9), 1.5, 5, roof);
    g.box(x - 3, y - 6, 4, 6, '#2a1a10'); if (frame && era >= 3) g.dot(x + 3, y - 9, '#f0c060');
  };
  if (era >= 4) { // clocher de l'église, au fond
    const bx = cx + 2, byy = fy - 16; sideWall(g, bx + 4, byy, byy - 22, 4, '#c4bcac'); g.box(bx - 4, byy - 22, 8, 22, '#c4bcac', 'h'); g.box(bx - 1.5, byy - 18, 3, 5, '#2a1a10');
    g.poly([bx - 5, byy - 22, bx + 2, byy - 36, bx + 8, byy - 24.5, bx + 4, byy - 22], '#5a4a5a'); g.dot(bx, byy - 15, '#c8962e');
  }
  dwell(cx - 6, fy - 12, 2); dwell(cx - 18, fy - 4, 0); dwell(cx + 17, fy - 6, 1);
  // séchoir à peaux
  g.line(cx + 22, fy + 12, cx + 22, fy + 1, 1.4, '#6a4626'); g.line(cx + 30, fy + 12, cx + 30, fy + 1, 1.4, '#6a4626'); g.line(cx + 21, fy + 2, cx + 31, fy + 2, 1.2, '#8a6038');
  g.box(cx + 23, fy + 3, 6, 6, '#c09a6a');
  logs(g, cx - 22, fy + 14, 2);
  // réserves du camp : elles se voient grandir (paniers, jarres, tas de bois, grenier sur pilotis)
  if (lv >= 2) { for (let k = 0; k < 3; k++) { g.ell(cx + 8 + k * 4.5, fy + 15, 2.4, 2, '#9a7848'); g.ell(cx + 8 + k * 4.5, fy + 13.6, 2, 0.9, '#5a3e22'); } }
  if (lv >= 3) { logs(g, cx - 14, fy + 17, 3); for (let k = 0; k < 2; k++) g.ell(cx - 28 + k * 4, fy + 8, 2.2, 2.8, '#b06a40', true); }
  if (lv >= 4) { // grenier sur pilotis
    for (const px of [cx + 26, cx + 33]) g.line(px, fy - 8, px, fy - 18, 1.2, '#6a4626');
    planks(g, cx + 24, fy - 24, 11, 7, '#8a5e36'); thatch(g, [cx + 22, fy - 23, cx + 29.5, fy - 31, cx + 37, fy - 23], '#c8a456');
  }
  if (lv >= 5) for (let k = 0; k < 3; k++) g.ell(cx - 30 + k * 3.5, fy - 2 + (k % 2), 1.8, 2.4, '#c07a50', true);
  if (lv >= 5) for (let k = 0; k < 15; k++) { // palissade du village, puis muret de pierre (fer), de briques (empires)
    const a = Math.PI * (0.15 + k / 14 * 0.7), x = cx + Math.cos(a) * 33, y = fy + 6 + Math.sin(a) * 17;
    if (era >= 2) { g.box(x - 2.2, y - 4, 4.4, 4, era >= 3 ? (k % 2 ? '#b05a3a' : '#a05030') : (k % 2 ? '#9a9488' : '#8a8478'), 'h'); g.line(x - 2.2, y - 4, x + 2.2, y - 4, 0.8, era >= 3 ? '#c4bcac' : '#b0aa9c'); }
    else { g.line(x, y, x, y - 6, 1.6, k % 2 ? '#7a5230' : '#8a6038'); g.dot(x, y - 6.5, '#a07a48'); }
  }
  if (era >= 3) { g.ell(cx - 24, fy + 2, 4, 2, '#c4bcac'); g.ell(cx - 24, fy + 2, 3, 1.3, '#4a8ab0'); } // fontaine du forum
  // foyer sacré
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; g.ell(cx + Math.cos(a) * (stage >= 1 ? 7.5 : 5.5), fy + 6 + Math.sin(a) * 3.6, 1.9, 1.5, stage >= 2 ? '#b0aa9c' : '#7a766c', true); }
  for (let k = 0; k < 4; k++) g.line(cx - 3 + k * 2, fy + 7, cx + 4 - k * 2, fy + 3, 1.4, '#5a3e24');
  const h = stage >= 3 ? 16 : stage >= 2 ? 10 : 5, w = frame ? 1 : 0;
  g.poly([cx - 4 - w, fy + 6, cx + w, fy + 6 - h, cx + 4, fy + 6], '#e86a24');
  g.poly([cx - 2, fy + 6, cx + 1 - w, fy + 6 - h * 0.65, cx + 3, fy + 6], '#f8b840');
  g.poly([cx - 1, fy + 6, cx, fy + 6 - h * 0.35, cx + 1.5, fy + 6], '#fff0b0', false);
  if (stage >= 4) for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28 + 0.4, x = cx + Math.cos(a) * 15, y = fy + 6 + Math.sin(a) * 8; g.line(x, y, x, y - 16, 2, '#7a5230'); g.box(x - 1.5, y - 17, 3, 4, '#c85a30'); g.dot(x, y - 15, '#f0d060'); }
  return g.canvas();
}
/**
 * Sentier vers l'est (on fait pivoter l'image selon la direction).
 * shape : 's' droit, 'l' arrive par la gauche (côté nord), 'r' arrive par la droite (côté sud).
 * frame : 0 à 3, les traces de pas avancent dans le sens du sentier (animation).
 */
/** Route goudronnée (7), tapis roulant (8), oléoduc (20) : même tracé que les sentiers, vers l'est. */
function modernPath(level: number, shape: 's' | 'l' | 'r', frame: number): HTMLCanvasElement {
  const g = new Spr(16, 16), cy = shape === 'l' ? 0 : 16;
  // position en travers (−1 à 1 sur la largeur) et le long de la voie (0 à 16)
  const at = (x: number, y: number): [number, number] => { if (shape === 's') return [(y + 0.5 - 8) / 5, x]; const d = Math.hypot(x + 0.5 - 16, y + 0.5 - cy), a = Math.atan2(Math.abs(y + 0.5 - cy), 16 - x - 0.5); return [(shape === 'l' ? d - 8 : 8 - d) / 4.6, (1 - a / (Math.PI / 2)) * 12.6]; };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const [v, u] = at(x, y), av = Math.abs(v), n = 0.94 + 0.12 * hash(x, y, 23);
    if (level === 20) { if (av > 0.62) continue; const ring = Math.floor(u) % 8 === 0; g.set(x, y, hex(ring ? '#3a464e' : '#7e8e98'), (1.25 - 0.55 * (v + 0.62) / 1.24) * n); if (!ring && av < 0.14 && Math.floor(u + 16 - frame * 2) % 8 < 3) g.set(x, y, hex('#2a2434'), 1); continue; }
    if (av > 1) continue;
    if (level >= 12 && level < 18) { const c = worldPath(level, u, v, frame); if (c) g.set(x, y, hex(c[0]), c[1] * (level === 12 || level === 14 ? 1 : n)); continue; }
    if (level === 11) { // tube à vide : un tube de verre cerclé, une capsule de lumière qui file
      const ring = Math.floor(u) % 8 === 0, q = ((Math.floor(u + 32 - frame * 4) % 16) + 16) % 16; g.set(x, y, hex(ring ? '#c8d0dc' : av > 0.8 ? '#5a6480' : av > 0.5 ? '#2a5068' : '#1a3044'), ring || av > 0.8 ? n * (1.15 - 0.4 * (v + 1) / 2) : 1); if (!ring && av < 0.42 && q < 4) g.set(x, y, hex(q === 3 ? '#ffffff' : '#50e0ff'), 1.1); if (!ring && v < -0.5 && v > -0.74) g.set(x, y, hex('#a8dcf0'), 1); continue; }
    if (level === 10) { // rivière de lumière : une eau violette et bleue entre deux filets d'orichalque
      const wv = Math.sin((u - frame * 2) * 0.785 + v * 2.2); g.set(x, y, hex(av > 0.86 ? '#e0944a' : wv > 0.75 ? '#ffffff' : wv > 0.2 ? '#80e0ff' : wv > -0.5 ? '#6a8af0' : '#6a5ad0'), av > 0.86 ? n : 1.05); continue; }
    if (level === 9) { // tapis magnétique : deux rails de bobines, un sillage bleu
      const rail = av > 0.72; g.set(x, y, hex(rail ? (Math.floor(u) % 4 < 2 ? '#c87a3a' : '#e4e8ea') : '#2a3440'), n); const w = ((Math.floor(u + 32 - frame * 2) % 8) + 8) % 8; if (!rail && w < 3) g.set(x, y, hex(w === 1 ? '#a0f0ff' : '#4ab0d0'), av < 0.4 ? 1.1 : 0.7); continue; }
    if (level === 8) { const roll = av > 0.78; g.set(x, y, hex(roll ? '#b8c0c8' : '#2c2c32'), roll ? n * (Math.floor(u) % 3 ? 1 : 0.7) : n); if (!roll && ((Math.floor(u + 32 - frame * 2 + av * 3) % 8) + 8) % 8 < 1) g.set(x, y, hex('#e8b030'), 1); continue; }
    g.set(x, y, hex(av > 0.84 ? '#a8a498' : '#3c3c42'), n); if (av < 0.13 && ((Math.floor(u + 32 - frame * 2) % 8) + 8) % 8 < 4) g.set(x, y, hex('#e8d468'), 1);
  }
  return g.canvas(false);
}
export function pathSprite(level: number, shape: 's' | 'l' | 'r' = 's', frame = 0): HTMLCanvasElement {
  if (level >= 7) return modernPath(level, shape, frame);
  const g = new Spr(16, 16), base = level >= 4 ? '#9a968a' : level >= 3 ? '#8e8270' : level >= 2 ? '#86744e' : '#7a6444';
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
  if (level >= 6) { // voie dallée : grandes dalles rectangulaires jointes au mortier, bordures blanches
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inside(x, y)) { const j = (x % 6 === 0) || (y % 5 === 0); g.set(x, y, hex(j ? '#c8c4b8' : '#8a8478'), 0.92 + 0.12 * hash(x >> 2, y >> 2, 17)); }
  } else if (level >= 5) { // chaussée pavée : pavés serrés et bordures de moellons
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inside(x, y)) { const px = (x + (y >> 1) % 2 * 1) % 3, py = y % 2; g.set(x, y, hex(px === 0 || py === 0 ? '#5e5a52' : '#8e887c'), 0.9 + 0.15 * hash(x >> 1, y >> 1, 13)); }
  } else if (level >= 4) { // dalles jointes
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inside(x, y) && (shape === 's' ? (x % 5 === 0 || y === 7) : hash(x >> 2, y >> 2, 11) < 0.25 && (x + y) % 4 === 0)) g.set(x, y, hex('#6e6a60'), 0.9);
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
const GROUND: Record<number, [string, string]> = { 0: ['#55692f', '#66803a'], 1: ['#86764a', '#988656'], 2: ['#c2b080', '#d2c094'], 3: ['#3e7486', '#4a8494'], 4: ['#24506a', '#2e5e78'], 5: ['#425a28', '#4e6a30'], 6: ['#6a6152', '#857a68'], 7: ['#8a867e', '#a6a198'],
  8: ['#8a5a3c', '#a46e4a'], 9: ['#3e4a2a', '#52582e'], 10: ['#c8ae74', '#dcc28a'], 11: ['#d6dee4', '#eef2f5'], 12: ['#3a3634', '#55504c'], 13: ['#2a4020', '#3a5228'], 14: ['#9a9456', '#b0a866'],
  15: ['#4a4238', '#5a5044'], 16: ['#8e8a80', '#a29d92'] }; // 15 : galerie creusée (percée), 16 : remblai de pierre
/** Couleurs de chaque monde : mêmes sols, autre palette (le liquide en 3 et 4). */
const THEMES: Record<WorldId, Record<number, [string, string]>> = {
  orbite: { 0: ['#4e4a46', '#6a645e'], 1: ['#3e3c40', '#5a5658'], 3: ['#070812', '#0a0c18'], 4: ['#070812', '#0a0c18'], 16: ['#6a7488', '#7e889c'] },
  cendre: { 0: ['#4a3430', '#5e443c'], 1: ['#5e4038', '#74524a'], 2: ['#3a2826', '#4a3430'], 3: ['#d8481c', '#ff8a30'], 4: ['#f06a20', '#ffb848'], 5: ['#3e2c2a', '#4e3834'], 12: ['#2a2224', '#3c3232'], 16: ['#7a7480', '#8e8894'] },
  givre: { 0: ['#a8bccc', '#bccede'], 1: ['#8ea6bc', '#a2b8cc'], 2: ['#c0d4e2', '#d4e4ee'], 3: ['#5a9ac4', '#78b4d8'], 4: ['#142c54', '#1e3e6c'], 5: ['#98b0c4', '#acc2d4'], 16: ['#7a8898', '#8e9cac'] },
  foudre: { 0: ['#46466a', '#565680'], 1: ['#5a5478', '#6c668c'], 2: ['#7a7498', '#8e88ac'], 3: ['#14142c', '#1c1c3a'], 4: ['#0e0e22', '#181834'], 5: ['#383858', '#48486a'], 16: ['#8a8a9e', '#9e9eb2'] },
  verdance: { 0: ['#2f7a5a', '#3e9068'], 1: ['#5a6a4a', '#6c7c58'], 2: ['#c8b8a0', '#dcccb4'], 3: ['#2aa0a4', '#40bcb8'], 4: ['#146a80', '#1e8094'], 5: ['#246650', '#30785c'], 13: ['#4a3a78', '#5c4a8e'], 16: ['#8a8e98', '#9ea2ac'] },
  selve: { 0: ['#3e4c24', '#4c5c2c'], 1: ['#5a5230', '#6a623a'], 2: ['#6a6a34', '#7e7e40'], 3: ['#8a9a20', '#a4b42c'], 4: ['#5a6c14', '#6e821c'], 5: ['#33421e', '#405026'], 13: ['#5a4a30', '#6e5c3a'], 16: ['#7a8070', '#8e9484'] },
};
const ROCKS: Record<WorldId, [string, string]> = { selve: ['#5a6248', '#7a8260'], orbite: ['#6a645e', '#8a847c'], cendre: ['#5a4640', '#7a6058'], givre: ['#c0d2e0', '#e8f2f8'], foudre: ['#6a6490', '#8a84b0'], verdance: ['#5a7a6a', '#7a9a84'] };
/** Couleurs de chaque monde une fois son grand ouvrage achevé : on y va par cinquièmes, un par chapitre. */
const BLOOM: Record<WorldId, Record<number, [string, string]>> = {
  orbite: { 0: ['#5a6a5a', '#6e8068'], 1: ['#4a5450', '#62706a'], 16: ['#8a94a8', '#a0acc0'] },
  cendre: { 0: ['#4a5a30', '#5e7040'], 1: ['#5a4a30', '#6e5c3e'], 2: ['#6a5a44', '#7e6c54'], 3: ['#5a2a22', '#7a3a2a'], 4: ['#6a2a1c', '#8a3a24'], 5: ['#3e4e2a', '#4e6236'], 12: ['#3a3a2c', '#4a4c38'] },
  givre: { 0: ['#7a9a6a', '#8eac7a'], 1: ['#8a8a6a', '#9c9c7c'], 2: ['#b0b8a0', '#c4ccb4'], 5: ['#6a8a60', '#7c9c70'], 11: ['#c8d8d8', '#dce8e6'] },
  foudre: { 0: ['#4e6a6e', '#608084'], 1: ['#6a6a88', '#7e7e9c'], 5: ['#44605a', '#56746c'] },
  verdance: { 0: ['#3a9a6a', '#50b47c'], 1: ['#6a8a50', '#7e9e60'], 5: ['#2e8a64', '#3e9e74'], 13: ['#6a4aa0', '#805cb8'] },
  selve: { 0: ['#5a7a30', '#6c8e3c'], 1: ['#7a7a40', '#8c8c4e'], 5: ['#4a6e2c', '#5a8038'], 13: ['#6e7a3a', '#828e48'], 3: ['#5a9a7a', '#6cb08c'], 4: ['#2e6a5a', '#3a7a68'] },
};
let theme: WorldId | undefined, bloom = 0;
const mixHex = (a: string, b: string, k: number) => { const p = hex(a), q = hex(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0')).join(''); };
/** Couleurs d'un sol du monde courant, à son chapitre. */
const themed = (g: number): [string, string] | undefined => { if (!theme) return undefined; const a = THEMES[theme][g] || GROUND[g], b = BLOOM[theme][g]; return a && b && bloom ? [mixHex(a[0], b[0], bloom / 5), mixHex(a[1], b[1], bloom / 5)] : THEMES[theme][g]; };
/** Le monde qu'on peint (absent : la Terre). */
export function setTheme(w?: WorldId, lv = 0) { theme = w; bloom = lv; }
/** Couleur moyenne d'un sol, pour la carte. */
export function groundRgb(g: number): number[] { const G = themed(g) || GROUND[g] || GROUND[0], a = hex(G[0]), b = hex(G[1]); if (theme && (g === 6 || g === 7)) return [...hex(ROCKS[theme][g - 6])]; return [0, 1, 2].map(k => (a[k] + b[k]) / 2); }
/** Couleur des touffes d'herbe selon le sol. */
const TUFT: Record<number, string> = { 0: '#66803a', 5: '#4e6a30', 8: '#7e7a3c', 9: '#5e7030', 13: '#40602c', 14: '#b8ae64' };
/** Roche par palier (du pied au sommet) et neige. */
const ROCK = ['#8d8473', '#9a907e', '#a69c89', '#b2a894', '#bdb39f'], SNOW = ['#dde3e8', '#e8edf1', '#f1f4f6'];
const DEPOSIT_TINT: Record<Exclude<NodeId, 'arbre'>, string> = { vseve: '#6a7a2a', viridium: '#7a7480', vhelium: '#6ab0c8', veclair: '#8a8250', vbiogel: '#8a4a78', vorichalque: '#7a4a30', vsilice: '#7a7a98', vglace: '#a8d0e4', rocher: '#7a7462', silex: '#646a66', buisson: '#40582a', herbes: '#7a8a3e', argile: '#8a5a3a', vcuivre: '#4a7a66', vetain: '#8a8e94', vfer: '#7a4a36', tourbe: '#3a2c1e', vhouille: '#2a2626', vzinc: '#7a8890', nappe: '#1e1a24', vbauxite: '#8a4a2c', vuranium: '#4a6a34', pgaz: '#b8d8e4', solfatare: '#7a6c2c', coulee: '#2a2432', fumerolle: '#4a3a34' };
/**
 * Peint une zone de sol (tuiles x0..x0+n) dans une image de (n·16 + 1) px, bord recopié (pas de ligne entre les morceaux).
 * node(x, y) / rich(x, y) : gisements à peindre au sol.
 */
export function paintGround(ground0: (x: number, y: number) => number, x0: number, y0: number, n: number, seed: number,
  node0: (x: number, y: number) => NodeId | null = () => null, rich: (x: number, y: number) => number = () => 1): ImageData {
  const P = n * 16 + 1, d = new Uint8ClampedArray(P * P * 4);
  const water = (g: number) => g === 3 || g === 4, mount = (g: number) => g === 6 || g === 7;
  // tuiles du morceau (avec une marge de 3) lues une seule fois : la boucle par pixel ne fait plus que des lectures de tableau
  const M = 3, S = n + 2 * M, gT = new Int8Array(S * S), nT: (NodeId | null)[] = new Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { gT[y * S + x] = ground0(x0 - M + x, y0 - M + y); nT[y * S + x] = node0(x0 - M + x, y0 - M + y); }
  const inT = (x: number, y: number) => x >= x0 - M && y >= y0 - M && x < x0 - M + S && y < y0 - M + S;
  const ground = (x: number, y: number) => inT(x, y) ? gT[(y - y0 + M) * S + x - x0 + M] : ground0(x, y);
  const node = (x: number, y: number) => inT(x, y) ? nT[(y - y0 + M) * S + x - x0 + M] : node0(x, y);
  const G: C[][] = []; for (const k in GROUND) { const q = themed(+k) || GROUND[+k]; G[+k] = [hex(q[0]), hex(q[1])]; }
  const th = theme, dry = th && th !== 'verdance';
  // altitude dans la montagne = distance au bord (en cases), par paliers : la montagne se dessine en terrasses vues
  // du dessus, chaque palier plus clair avec une petite falaise au sud (comme les falaises des jeux en pixel art)
  const EM = 12, ES = n + 2 * EM, el = new Float32Array(ES * ES);
  for (let y = 0; y < ES; y++) for (let x = 0; x < ES; x++) el[y * ES + x] = mount(ground0(x0 - EM + x, y0 - EM + y)) ? 99 : 0;
  for (let pass = 0; pass < 2; pass++) { // distance de chanfrein (1 / 1,4), aller puis retour
    for (let y = 1; y < ES - 1; y++) for (let x = 1; x < ES - 1; x++) { const i = y * ES + x; if (!el[i]) continue; el[i] = Math.min(el[i], el[i - 1] + 1, el[i - ES] + 1, el[i - ES - 1] + 1.4, el[i - ES + 1] + 1.4); }
    for (let y = ES - 2; y > 0; y--) for (let x = ES - 2; x > 0; x--) { const i = y * ES + x; if (!el[i]) continue; el[i] = Math.min(el[i], el[i + 1] + 1, el[i + ES] + 1, el[i + ES + 1] + 1.4, el[i + ES - 1] + 1.4); }
  }
  /** Altitude continue en un point (en pixels du monde), interpolée entre les centres des cases : courbes de niveau douces. */
  const elevAt = (px: number, py: number) => {
    const fx = px / 16 - 0.5 - x0 + EM, fy = py / 16 - 0.5 - y0 + EM, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= ES || y >= ES) ? 0 : Math.min(14, el[y * ES + x]);
    return (at(ix, iy) * (1 - ax) + at(ix + 1, iy) * ax) * (1 - ay) + (at(ix, iy + 1) * (1 - ax) + at(ix + 1, iy + 1) * ax) * ay;
  };
  const levelAt = (px: number, py: number) => { const e = elevAt(px, py), d = e + ((vnoise(px / 13, py / 13, seed + 89) - 0.5) * 1.8 + (vnoise(px / 41, py / 41, seed + 90) - 0.5) * 2.6) * Math.min(1, Math.max(0, (e - 1) / 3)); return d < 0.5 ? 0 : Math.min(5, 1 + Math.floor((d - 0.5) / 2.2)); };
  const level = (x: number, y: number) => { const lx = x - x0 + EM, ly = y - y0 + EM; if (lx < 0 || ly < 0 || lx >= ES || ly >= ES) return mount(ground0(x, y)) ? 5 : 0; const d = el[ly * ES + lx]; return d ? Math.min(5, 1 + Math.floor((d - 1) / 2.2)) : 0; };
  for (let py = 0; py < P; py++) for (let px = 0; px < P; px++) {
    const gx = x0 * 16 + Math.min(px, n * 16 - 1), gy = y0 * 16 + Math.min(py, n * 16 - 1);
    // position légèrement « tordue » pour lire le type de sol : bords organiques au lieu d'escaliers de tuiles
    const wxp = gx + (vnoise(gx / 11, gy / 11, seed + 70) - 0.5) * 15, wyp = gy + (vnoise(gx / 11, gy / 11, seed + 71) - 0.5) * 15;
    let tx = Math.floor(wxp / 16), ty = Math.floor(wyp / 16);
    if (th) { // plateformes d'acier : bords droits, tôles et rivets
      const sx = Math.floor(gx / 16), sy = Math.floor(gy / 16);
      if (ground(sx, sy) === 16) {
        const ix = gx & 15, iy = gy & 15, n1 = hash(gx >> 3, gy >> 3, seed + 95); let c = mixC(G[16][0], G[16][1], n1); if (ix % 8 === 0 || iy % 8 === 0) c = mul(c, 0.74); else if (ix % 8 === 1 || iy % 8 === 1) c = mul(c, 1.12); if ((ix % 8 === 2 || ix % 8 === 6) && (iy % 8 === 2 || iy % 8 === 6)) c = mul(c, 0.66);
        for (const [ox, oy] of N4) if (ground(sx + ox, sy + oy) !== 16) { const e = ox > 0 ? 15 - ix : ox < 0 ? ix : oy > 0 ? 15 - iy : iy; if (e < 2) c = e ? hex('#3a4254') : hex('#c8d0dc'); else if (e < 4 && water(ground(sx + ox, sy + oy)) && ((ix + iy) >> 2) % 2) c = hex('#e0a830'); }
        const node16 = node(sx, sy); if (node16) c = mul(c, 0.9); const o = (py * P + px) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; continue;
      }
      if (ground(tx, ty) === 16) { tx = sx; ty = sy; }
    }
    const g = ground(tx, ty), [ca, cb] = G[g];
    const nz = vnoise(gx / 7, gy / 7, seed + 50) * 0.55 + vnoise(gx / 23, gy / 23, seed + 51) * 0.45;
    let c = mixC(ca, cb, nz);
    // bords doux entre types de sol
    const fx = ((wxp % 16) + 16) % 16 / 16, fy = ((wyp % 16) + 16) % 16 / 16;
    for (let q = 0; q < 4; q++) {
      const w = q === 0 ? 1 - fx : q === 1 ? fx : q === 2 ? 1 - fy : fy; if (w <= 0.6) continue;
      const g2 = ground(tx + N4[q][0], ty + N4[q][1]); if (g2 === g || (th && (g2 === 16 || ((th === 'orbite' || th === 'foudre') && water(g) !== water(g2))))) continue;
      const k = (w - 0.6) / 0.4 * 0.55 * (0.7 + 0.6 * hash(gx >> 1, gy >> 1, seed + 52));
      c = mixC(c, mixC(G[g2][0], G[g2][1], nz), k);
    }
    // sol taché sous un gisement (bord diffus)
    const dn = node(tx, ty);
    if (dn && dn !== 'arbre') c = mixC(c, hex(DEPOSIT_TINT[dn as Exclude<NodeId, 'arbre'>]), 0.45 + 0.2 * hash(gx >> 1, gy >> 1, seed + 55));
    else if (hash(gx, gy, seed + 56) < 0.25) for (const [ox, oy] of N4) { const n2 = node(tx + ox, ty + oy); if (n2 && n2 !== 'arbre') { c = mixC(c, hex(DEPOSIT_TINT[n2 as Exclude<NodeId, 'arbre'>]), 0.3); break; } }
    // lumière à grande échelle (vallons) et détails
    c = mul(c, 0.9 + 0.2 * vnoise(gx / 90, gy / 90, seed + 57));
    const h = hash(gx, gy, seed + 53);
    if (g === 15) {
      // percée : sol de galerie tassé, gravier, plus sombre contre les parois de roche
      const hp = hash(gx, gy, seed + 91); if (hp > 0.92) c = mul(c, 1.18); else if (hp < 0.08) c = mul(c, 0.78);
      let wall = 0; for (const [ox, oy] of N4) if (mount(ground(tx + ox, ty + oy))) wall++;
      if (wall) c = mul(c, 1 - 0.06 * wall);
    }
    if (g === 16) {
      // remblai : pierres de taille en rangées décalées, joints sombres, bord mouillé du côté de l'eau
      const bx = (gx + ((gy >> 3) & 1) * 5) % 10, by = gy % 8;
      if (bx === 0 || by === 0) c = mul(c, 0.72); else c = mul(c, 0.94 + 0.12 * hash(Math.floor((gx + ((gy >> 3) & 1) * 5) / 10), gy >> 3, seed + 92));
      for (const [ox, oy] of N4) if (water(ground(tx + ox, ty + oy))) { const e = ox > 0 ? 1 - fx : ox < 0 ? fx : oy > 0 ? 1 - fy : fy; if (e < 0.18) c = mul(c, 0.7); }
    }
    if (g === 6 || g === 7) {
      // montagne en terrasses : ton de roche selon le palier, petite falaise striée au sud de chaque palier,
      // liseré clair au nord, neige sur les paliers les plus hauts des sommets
      const L = Math.max(1, levelAt(wxp, wyp));
      const lv = (px: number, py: number) => Math.max(mount(ground(Math.floor(px / 16), Math.floor(py / 16))) ? 1 : 0, levelAt(px, py));
      // la falaise d'un palier occupe les 12 px au-dessus de sa limite basse : on cherche si le palier se termine juste en dessous
      let drop = 0; for (let k = 1; k <= 12; k++) if (lv(wxp, wyp + k) < L) { drop = k; break; }
      const snow = !th && L >= 4;
      if (drop) {
        // face de falaise : liseré clair en haut, dégradé vers le sombre, fissures verticales, pied très sombre
        const t = 1 - drop / 12; // 0 en haut de la face, 1 au pied
        if (t < 0.12) c = th ? mul(hex(ROCKS[th][1]), 1.15) : hex(snow ? '#f4f7f9' : '#c2b8a4');
        else {
          c = th ? mixC(mul(hex(ROCKS[th][0]), 0.85), mul(hex(ROCKS[th][0]), 0.4), t) : mixC(hex(snow ? '#9aa2a8' : '#7a6f5f'), hex(snow ? '#59606a' : '#3b342c'), t);
          const crack = (gx + Math.floor(hash(gx >> 2, Math.floor(gy / 6), seed + 83) * 4)) % 6 === 0;
          if (crack && t > 0.2) c = mul(c, 0.72);
          if (drop <= 2) c = hex('#231e19');
        }
      } else {
        // dessus du palier : roche claire et presque unie, quelques cailloux
        const base = snow ? SNOW[Math.min(2, L - 4)] : ROCK[Math.min(ROCK.length - 1, L - 1)];
        c = th ? mixC(hex(ROCKS[th][0]), hex(ROCKS[th][1]), Math.min(1, (L - 1) / 4)) : hex(base);
        const tone = vnoise(gx / 14, gy / 14, seed + 80);
        if (tone > 0.6) c = mul(c, snow ? 1.02 : 1.05); else if (tone < 0.38) c = mul(c, 0.95);
        const hp = hash(gx, gy, seed + 81);
        if (!snow && hp > 0.985) c = mul(c, 0.7); else if (!snow && hp < 0.012) c = mul(c, 1.15);
        if (levelAt(wxp, wyp - 3) > L) c = mul(c, 0.78); // ombre portée au pied d'une falaise plus haute
      }
    } else if (!water(g)) {
      // grandes nappes de teintes (herbe jaunie, herbe drue) et brins d'herbe au pixel
      if (th && (g === 0 || g === 5 || g === 1 || g === 2 || g === 13)) { // sols d'ailleurs : plaques, fissures (elles rougeoient sur Cendre), givre, veines
        const m = vnoise(gx / 26, gy / 26, seed + 72), v = Math.abs(vnoise(gx / 13, gy / 13, seed + 73) - 0.5); c = mul(c, 0.88 + m * 0.24);
        if (th === 'cendre') { if (v < 0.013 && m > 0.6) c = mixC(c, hex('#ff7a30'), 0.75); else if (v < 0.03) c = mul(c, 0.72); }
        else if (th === 'givre') { if (v < 0.013 && m > 0.55) c = mixC(c, hex('#ffffff'), 0.5); else if (hash(gx, gy, seed + 74) > 0.985) c = hex('#ffffff'); }
        else if (th === 'foudre') { if (v < 0.01 && m > 0.6) c = mixC(c, hex('#b0a0ff'), 0.5); else if (v < 0.02) c = mul(c, 0.86); }
        else if (th === 'orbite') { const k = vnoise(gx / 6, gy / 6, seed + 75); c = mul(c, 0.8 + k * 0.4); if (k > 0.8) c = mul(c, 0.7); }
        else { const b = hash(gx, Math.floor(gy / 3), seed + 73); if (b > 0.86) c = mul(c, 0.8); else if (b < 0.07) c = mixC(c, hex(m > 0.5 ? '#70e0b0' : '#a080e0'), 0.45); }
      } else if (g === 0 || g === 5 || g === 14) {
        const m = vnoise(gx / 70, gy / 70, seed + 72);
        c = mixC(c, m > 0.5 ? hex('#7a8a3a') : hex('#3e5a26'), Math.abs(m - 0.5) * 0.7);
        const blade = hash(gx, Math.floor(gy / 3), seed + 73);
        if (blade > 0.86) c = mul(c, 0.82); else if (blade < 0.08) c = mul(c, 1.14);
      } else if (g === 1) { if (hash(gx >> 1, gy >> 1, seed + 74) > 0.9) c = mul(c, 0.88); }
      else if (g === 8) { // terre rouge : plaques d'herbe sèche, terre plus sombre, gravier
        const m = vnoise(gx / 40, gy / 40, seed + 84); c = mixC(c, m > 0.5 ? hex('#7a6e3a') : hex('#6a3a26'), Math.abs(m - 0.5) * 0.9);
        const p = hash(gx >> 1, gy >> 1, seed + 74); if (p > 0.93) c = mul(c, 0.8); else if (p < 0.04) c = mul(c, 1.15); }
      else if (g === 9) { const m = vnoise(gx / 9, gy / 9, seed + 75); if (m > 0.62) c = mixC(c, hex('#2a3a3a'), 0.35); } // flaques sombres de la tourbière
      else if (g === 10) { const r = Math.sin(gx * 0.22 + gy * 0.1 + vnoise(gx / 30, gy / 30, seed + 76) * 8); if (r > 0.85) c = mul(c, 0.88); else if (r < -0.9) c = mul(c, 1.06); c = mul(c, 0.94 + vnoise(gx / 50, gy / 50, seed + 85) * 0.12); } // rides des dunes
      else if (g === 11) { const m = vnoise(gx / 26, gy / 26, seed + 86), m2 = vnoise(gx / 7, gy / 7, seed + 88); c = mixC(c, hex('#a8bccf'), Math.max(0, 0.55 - m) * 0.9); c = mul(c, 0.95 + m2 * 0.07); if (Math.sin(gx * 0.15 - gy * 0.32 + m * 9) > 0.93) c = mul(c, 0.93); if (hash(gx, gy, seed + 77) > 0.985) c = hex('#ffffff'); } // congères bleutées
      else if (g === 12) { const m = vnoise(gx / 18, gy / 18, seed + 87); c = mul(c, 0.85 + m * 0.3); if (hash(gx >> 1, gy >> 1, seed + 78) > 0.975 && m > 0.55) c = hex('#c0502a'); } // basalte et braises
      else if (g === 13) { const m = vnoise(gx / 12, gy / 12, seed + 79); c = mul(c, 0.85 + m * 0.25); }
      if (h > 0.97) c = mul(c, 1.12); else if (h < 0.03) c = mul(c, 0.86);
      // ombre au bord de l'eau, et au pied des falaises
      if (fy < 0.15 && water(ground(tx, ty - 1))) c = mul(c, 0.8);
      if (fy < 0.3 && mount(ground(tx, ty - 1))) c = mul(c, 0.62 + fy);
      if (fx < 0.15 && water(ground(tx - 1, ty))) c = mul(c, 0.8);
    } else {
      if (th && th !== 'verdance') {
        const m = vnoise(gx / 30, gy / 30, seed + 54), v = vnoise(gx / 7, gy / 7, seed + 55); let land = 0; for (let q = 0; q < 4; q++) { const w = q === 0 ? 1 - fx : q === 1 ? fx : q === 2 ? 1 - fy : fy; if (!water(ground(tx + N4[q][0], ty + N4[q][1]))) land = Math.max(land, w); }
        if (th === 'orbite') { c = mixC([7, 8, 18], [26, 20, 52], Math.max(0, m - 0.45) * 1.3); const st = hash(gx, gy, seed + 96); if (st > 0.9975) c = st > 0.9993 ? [255, 255, 255] : st > 0.9985 ? [190, 205, 255] : [120, 124, 150]; if (fy < 0.36 && !water(ground(tx, ty - 1))) c = mixC(hex('#2a2624'), c, fy / 0.36); } // l'espace, et la tranche des rochers
        else if (th === 'foudre') { c = mixC([10, 10, 28], [58, 46, 104], Math.max(0, m * 0.7 + v * 0.3 - 0.34) * 1.35); if (fy < 0.6 && !water(ground(tx, ty - 1))) { const s2 = fy / 0.6; c = mixC(mul(hex('#4a4468'), 0.9 - s2 * 0.4 + ((gx >> 1) % 3 ? 0 : 0.1)), c, s2 * s2); } } // l'abîme et ses nuages, sous les îles
        else if (th === 'cendre') { const crust = Math.abs(vnoise(gx / 10, gy / 10, seed + 97) - 0.5) + (v - 0.5) * 0.12; c = crust > 0.2 - bloom * 0.045 ? mixC(c, hex(mixHex('#5a1e14', '#3c302e', bloom / 5)), 0.8) : mixC(c, hex('#ffe890'), Math.max(0, 0.16 - bloom * 0.03 - crust) * 4); if (land > 0.8) c = mixC(c, hex('#3a1814'), 0.7); } // la lave et ses croûtes
        else if (th === 'selve') { const sw = vnoise(gx / 11 + v * 1.4, gy / 7, seed + 97), al = vnoise(gx / 5, gy / 5, seed + 99); c = g === 4 ? mixC(hex('#26300e'), hex('#4a5a18'), v * 0.7 + sw * 0.3) : mixC(hex('#6e7a1e'), hex('#a4ae30'), sw * 0.8 + v * 0.2); if (al > 0.7) c = mixC(c, hex(g === 4 ? '#3e5a20' : '#5a8a2c'), 0.75); const bu = hash(gx >> 1, gy >> 1, seed + 96); if (bu > 0.993) c = mixC(c, hex('#e8f090'), (gx + gy) % 2 ? 0.8 : 0.4); if (land > 0.82) c = mixC(c, hex('#3a3a18'), 0.55); } // marais : vase, algues et bulles
        else { if (g === 4) { c = mixC([16, 34, 66], [40, 90, 140], v * 0.6); if (land > 0.72) c = mixC(hex('#9ac8e4'), c, 0.35); } else { if (Math.abs(vnoise(gx / 17, gy / 17, seed + 98) - 0.5) < 0.02) c = hex('#d8f0fc'); else c = mul(c, 0.92 + v * 0.2); if (land > 0.86) c = hex('#e8f4fa'); } } // crevasses bleues, lacs gelés et fendus
        const o = (py * P + px) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; continue;
      }
      const wave = Math.sin(gx * 0.3 + gy * 0.18 + vnoise(gx / 9, gy / 9, seed + 54) * 6);
      if (wave > 0.94) c = mul(c, 1.18);
      for (let q = 0; q < 4; q++) { const w = q === 0 ? 1 - fx : q === 1 ? fx : q === 2 ? 1 - fy : fy;
        if (w > 0.86 && !water(ground(tx + N4[q][0], ty + N4[q][1])) && hash(gx >> 1, gy, seed + 58) < 0.7) c = mixC(c, hex('#c8dce0'), 0.45); } // écume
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
    if (water(g) || g === 2 || mount(g) || g === 11 || g === 16 || dry) continue;
    if (g === 10 || g === 12) { if (h < 0.12) { const px = tx * 16 + Math.floor(hash(X, Y, seed + 66) * 13), py = ty * 16 + Math.floor(hash(X, Y, seed + 67) * 13), o = (py * P + px) * 4, cc = hex(g === 10 ? '#a08a5a' : '#6a6460'); for (const [ax, ay] of [[0, 0], [1, 0], [0, 1]]) { const oo = o + (ay * P + ax) * 4; d[oo] = cc[0]; d[oo + 1] = cc[1]; d[oo + 2] = cc[2]; } } continue; } // cailloux
    const dots = (k: number, col: string) => { for (let j = 0; j < k; j++) { const px = tx * 16 + Math.floor(hash(X, Y * 7 + j, seed + 61) * 15), py = ty * 16 + Math.floor(hash(X * 3 + j, Y, seed + 62) * 15), o = (py * P + px) * 4; const cc = hex(col); d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; } };
    if (h < 0.34 && g !== 1) { // touffe d'herbe
      const bx = tx * 16 + 3 + Math.floor(hash(X, Y, seed + 63) * 9), by = ty * 16 + 12;
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3 + ((k * 7 + X) % 3); j++) { if (k % 2 && j === 0) continue; const o = ((by - j) * P + bx + k - (j > 2 ? 1 : 0)) * 4; const cc = mul(hex(th ? (h < 0.1 ? '#ff90d0' : '#50d0a0') : TUFT[g] || GROUND[g][1]), 0.7 + j * 0.13); d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; }
    } else if (h < 0.42 && g !== 1 && vnoise(X / 6, Y / 6, seed + 65) > 0.6) dots(3, ['#e8e0c0', '#e8c850', '#b890d8', '#e07a5a'][Math.floor(vnoise(X / 9, Y / 9, seed + 64) * 4)]); // fleurs en massifs
    else if (h < 0.3 && g === 1) dots(2, '#6a604a');
  }
  return new ImageData(d, P, P);
}
const N4 = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const mixC = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: C, k: number): C => [Math.min(255, a[0] * k), Math.min(255, a[1] * k), Math.min(255, a[2] * k)];

// ---------------------------------------------------------------------------------------------- grand projet, gens, lieux
/** Cercle de pierres (3 × 3 tuiles, 64 × 64) : p = 0 à 8 pierres levées. */
export const CERCLE_W = 64, CERCLE_OX = 8, CERCLE_OY = 14;
export function cercleSprite(p: number): HTMLCanvasElement {
  const g = new Spr(CERCLE_W, CERCLE_W), cx = 32, cy = 38;
  g.ell(cx, cy, 26, 14, '#6a5a3e'); g.ell(cx, cy - 0.5, 24, 12.5, '#7e6c4a');
  for (let k = 0; k < 30; k++) g.dot(cx - 22 + hash(k, 3, 8) * 44, cy - 9 + hash(k, 4, 8) * 18, '#5e4e34');
  // piquets et cordeau du chantier
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.line(cx + Math.cos(a) * 22, cy + Math.sin(a) * 11.5, cx + Math.cos(a + 0.785) * 22, cy + Math.sin(a + 0.785) * 11.5, 0.5, '#d8c090'); }
  const order = [6, 2, 0, 4, 7, 1, 3, 5]; // les pierres du fond d'abord
  const stones: [number, number][] = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 - Math.PI / 2; stones.push([cx + Math.cos(a) * 20, cy + Math.sin(a) * 10.5]); }
  const up = new Set(order.slice(0, p));
  const draw = (k: number) => {
    const [x, y] = stones[k];
    if (!up.has(k)) { g.line(x, y - 1, x, y - 4, 1, '#7a5230'); return; }
    g.shadow(x + 3, y + 1, 4, 1.6, 0.35);
    g.poly([x - 3, y + 1, x - 3.5, y - 12, x - 1, y - 16, x + 2.5, y - 14, x + 3.5, y + 1], k % 2 ? '#8e8a80' : '#9e9a8e');
    g.line(x - 1, y - 12, x - 1, y - 2, 0.6, '#c4beae'); g.dot(x + 1, y - 7, '#6a665c');
  };
  for (const k of [0, 1, 7, 2, 6]) draw(k);
  // foyer au centre
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; g.ell(cx + Math.cos(a) * 5, cy + Math.sin(a) * 2.6, 1.5, 1.2, '#9a968a', true); }
  if (p >= 8) { g.poly([cx - 3, cy + 1, cx, cy - 9, cx + 3, cy + 1], '#e86a24'); g.poly([cx - 1.5, cy + 1, cx + 0.5, cy - 5, cx + 2, cy + 1], '#f8d060', false); }
  for (const k of [3, 5, 4]) draw(k);
  return g.canvas();
}
/** Gens du clan (12 × 16) : villageois, bâtisseur chargé, éclaireur. frame 0/1 = pas de marche. */
export type Folk = 'villageois' | 'villageoise' | 'batisseur' | 'eclaireur' | 'chef' | 'cavalier';
/** Le chef à cheval (âge du bronze) : 22 × 18, pied en bas. */
function riderSprite(frame: number): HTMLCanvasElement {
  const g = new Spr(22, 20), by = 19, s = frame ? 1.5 : 0;
  g.shadow(12, by, 8, 1.8, 0.35);
  for (const [x, o] of [[6, s], [9, -s], [14, -s], [17, s]] as [number, number][]) g.line(x, by - 6, x + o, by - 1, 1.3, '#4a2e1a');
  g.ell(11.5, by - 8, 7, 3.4, '#8a5a32', true); g.line(17, by - 10, 20, by - 15, 2.4, '#8a5a32'); g.ell(20.5, by - 15.5, 1.8, 1.4, '#7a4a28'); g.dot(21, by - 16, '#1a1008');
  g.line(16.5, by - 12, 18.5, by - 16, 1, '#3a2414'); g.line(5, by - 9, 3, by - 4, 1, '#3a2414');
  g.poly([8, by - 11, 9, by - 17, 13, by - 17, 14, by - 11], '#c8b090'); g.ell(11, by - 18.5, 1.8, 1.8, '#c08a60', true); g.line(9.5, by - 19.5, 12.5, by - 19.5, 0.8, '#c83a2a');
  g.line(14, by - 11, 15, by - 22, 0.8, '#6a4626'); g.poly([14.2, by - 22, 15, by - 25, 15.8, by - 22], '#c08a3a');
  return g.canvas();
}
export function personSprite(kind: Folk, frame: number, v = 0): HTMLCanvasElement {
  if (kind === 'cavalier') return riderSprite(frame);
  const g = new Spr(12, 16), cx = 6, by = 15;
  g.shadow(cx + 1, by, 3.5, 1.3, 0.35);
  const tunic = kind === 'chef' ? '#6a4a2e' : kind === 'batisseur' ? '#8a6a3e' : kind === 'eclaireur' ? '#5a6a3a' : v >= 16 ? ['#c8503e', '#3e6ea0', '#e8e0cc', '#4a8a5a', '#d8a040', '#6a5a9a', '#34424e'][v % 7] : v >= 8 ? ['#8a3a34', '#3e5a7a', '#6a7a3e', '#8a6a3a'][v % 4] : ['#a0704a', '#8a5a3a', '#b08a5a', '#7a6a4a'][v % 4]; // du cuir aux couleurs de la ville
  const skin = ['#d8a878', '#c08a60', '#a87450'][v % 3], hair = ['#3a2416', '#5a3a20', '#2a1a10', '#7a5030'][(v + 1) % 4];
  // jambes
  const s = frame ? 1 : 0;
  g.line(cx - 1, by - 5, cx - 1 - s, by - 1, 1.2, '#4a3424'); g.line(cx + 1, by - 5, cx + 1 + s, by - 1, 1.2, '#4a3424');
  // corps
  g.poly([cx - 3, by - 4, cx - 2.5, by - 10, cx + 2.5, by - 10, cx + 3, by - 4], tunic);
  if (kind === 'villageoise') g.poly([cx - 3.5, by - 3, cx - 2.5, by - 8, cx + 2.5, by - 8, cx + 3.5, by - 3], tunic);
  // tête
  g.ell(cx, by - 12, 2, 2, skin, true); g.ell(cx - 0.3, by - 13.4, 2.2, 1.1, hair);
  if (kind === 'villageoise') g.line(cx + 2, by - 13, cx + 2.5, by - 9, 1, hair);
  // bras et outils
  if (kind === 'batisseur') { g.line(cx - 5, by - 11, cx + 4, by - 13, 2.2, '#7a5230'); g.ell(cx + 4.5, by - 13, 1, 1, '#c89a68'); g.line(cx + 3, by - 9, cx + 3, by - 6, 1, skin); }
  else if (kind === 'chef') { // cape de fourrure, bandeau rouge, lance à pointe de silex
    g.poly([cx - 4, by - 4, cx - 3.5, by - 11, cx + 3.5, by - 11, cx + 4, by - 4], '#c8b090', true);
    g.line(cx - 2, by - 13, cx + 2, by - 13, 0.8, '#c83a2a');
    g.line(cx + 4, by, cx + 4, by - 16, 0.9, '#6a4626'); g.poly([cx + 3, by - 16, cx + 4, by - 19, cx + 5, by - 16], '#5a6470');
    g.line(cx - 3, by - 9, cx - 3.5 - s, by - 6, 1, skin);
  } else if (kind === 'eclaireur') { g.line(cx + 3.5, by - 1, cx + 3.5, by - 15, 0.8, '#6a4626'); g.poly([cx + 2.5, by - 15, cx + 3.5, by - 17, cx + 4.5, by - 15], '#7a848e'); g.line(cx - 3, by - 9, cx - 3.5 - s, by - 6, 1, skin); }
  else { g.line(cx - 3, by - 9, cx - 3.5 + s, by - 6, 1, skin); g.line(cx + 3, by - 9, cx + 3.5 - s, by - 6, 1, skin); }
  return g.canvas();
}
/** Échafaudage posé sur un chantier (32 × 40, même pied que les bâtiments). */
export function scaffoldSprite(): HTMLCanvasElement {
  const g = new Spr(B_W, B_H), cx = 16, by = B_FOOT;
  for (const [x, y] of [[cx - 7, by - 1], [cx + 7, by - 1], [cx - 7, by - 6], [cx + 7, by - 6]]) g.line(x, y, x, y - 16, 1.3, '#8a6038');
  g.line(cx - 8, by - 12, cx + 8, by - 12, 1, '#a07a48'); g.line(cx - 8, by - 19, cx + 8, by - 19, 1, '#a07a48');
  g.line(cx - 7, by - 1, cx + 7, by - 17, 0.6, '#d8c090'); g.line(cx + 7, by - 1, cx - 7, by - 17, 0.6, '#d8c090');
  g.line(cx - 4, by + 1, cx + 6, by, 2, '#7a5230');
  return g.canvas();
}
/** Pastille au-dessus d'un bâtiment à l'arrêt : 'full' sortie bloquée, 'need' il manque quelque chose. Marques : 'cut', 'del'. */
export function badgeSprite(kind: 'full' | 'need' | 'cut' | 'del'): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 11; const x = c.getContext('2d')!;
  const bg = { full: '#e0503c', need: '#e8b030', cut: '#e0503c', del: '#e0503c' }[kind];
  x.fillStyle = '#14110d'; x.beginPath(); x.arc(5.5, 5.5, 5.5, 0, 7); x.fill();
  x.fillStyle = bg; x.beginPath(); x.arc(5.5, 5.5, 4.5, 0, 7); x.fill();
  x.fillStyle = '#fff';
  if (kind === 'full') { x.fillRect(3, 3, 5, 1); x.fillRect(3, 5, 5, 1); x.fillRect(3, 7, 5, 1); }
  else if (kind === 'need') { x.fillRect(5, 2, 1, 5); x.fillRect(5, 8, 1, 1); }
  else if (kind === 'del') { for (let k = 0; k < 5; k++) { x.fillRect(3 + k, 3 + k, 1, 1); x.fillRect(7 - k, 3 + k, 1, 1); } }
  else { x.fillRect(5, 3, 1, 6); x.fillRect(3, 3, 3, 2); }
  return c;
}
/** Lieux des anciens (2 × 2 tuiles, 32 × 40, pied en bas). */
export function placeSprite(id: string): HTMLCanvasElement {
  const g = new Spr(32, 40), cx = 16, by = 36;
  g.shadow(cx + 3, by, 14, 4, 0.35);
  if (id === 'grotte') {
    g.ell(cx, by - 9, 15, 11, '#6e6a60', true, 0.15); g.ell(cx - 4, by - 14, 8, 6, '#86827a');
    g.ell(cx + 1, by - 5, 6, 5.5, '#120e0a'); g.ell(cx + 1, by - 3, 5, 3, '#1e1812');
    g.line(cx - 10, by - 10, cx - 7, by - 12, 1, '#b84a2a'); g.dot(cx - 8, by - 9, '#b84a2a'); g.line(cx + 8, by - 13, cx + 11, by - 11, 1, '#c86a2a');
    for (let k = 0; k < 6; k++) g.ell(cx - 13 + k * 5, by - 1, 1.8, 1.2, '#8a867a', true);
  } else if (id === 'campement') {
    hide(g, [cx - 12, by - 2, cx - 4, by - 14, cx + 2, by - 4], '#7a6046');
    g.line(cx - 4, by - 14, cx + 6, by - 8, 1.2, '#5a4030');
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.ell(cx + 7 + Math.cos(a) * 3.5, by - 3 + Math.sin(a) * 1.8, 1.2, 1, '#6a665c'); }
    g.ell(cx + 7, by - 3, 2, 1, '#2a2420');
    g.ell(cx + 12, by - 6, 2.5, 2, '#9a7848', true); g.line(cx - 14, by - 1, cx - 8, by - 2, 1.6, '#6a4626');
  } else if (id === 'source') {
    g.ell(cx, by - 5, 13, 6, '#5a5a50'); g.ell(cx, by - 5.5, 11, 4.8, '#3a8aa0'); g.ell(cx - 3, by - 6.5, 4, 1.4, '#8ad0e0');
    for (let k = 0; k < 7; k++) g.ell(cx - 12 + k * 4, by - 2 + (k % 2), 1.8, 1.4, '#8e8a80', true);
    for (let k = 0; k < 3; k++) { const x0 = cx - 5 + k * 5; g.line(x0, by - 9, x0 - 1.5, by - 15, 1, '#e8f0f0'); g.line(x0 - 1.5, by - 15, x0, by - 20, 1, '#e8f0f0'); }
  } else if (id === 'bosquet') {
    g.line(cx, by, cx, by - 14, 5, '#5a3e26'); g.line(cx - 2, by, cx - 6, by + 1, 2, '#5a3e26'); g.line(cx + 2, by, cx + 6, by + 1, 2, '#5a3e26');
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; g.ell(cx + Math.cos(a) * 8, by - 24 + Math.sin(a) * 6, 6, 5, '#2e4a28'); }
    g.ell(cx - 2, by - 26, 9, 7, '#456a34', false, 0.4); g.ell(cx - 5, by - 29, 4, 3, '#6a8c48', false, 0.4);
    for (let k = 0; k < 4; k++) g.dot(cx - 6 + k * 4, by - 20 - (k % 2) * 5, '#e8e0a0');
  } else if (id === 'gue') {
    g.ell(cx, by - 5, 15, 6, '#3a7088'); g.ell(cx, by - 5, 13, 4.5, '#4a88a0');
    for (let k = 0; k < 5; k++) g.ell(cx - 11 + k * 5.5, by - 5 + (k % 2 ? 1 : -1), 2.4, 1.6, '#b0aa9c', true);
    g.line(cx - 15, by - 9, cx + 15, by - 9, 0.6, '#a8d0e0');
  } else { // menhir
    g.ell(cx, by - 1, 8, 3, '#5e584c');
    g.poly([cx - 5, by, cx - 6, by - 22, cx - 2, by - 30, cx + 3, by - 28, cx + 6, by], '#8e8a80');
    g.line(cx - 3, by - 24, cx - 3, by - 4, 0.7, '#bab4a2');
    for (let k = 0; k < 4; k++) g.ell(cx + 1, by - 22 + k * 5, 1.4, 1, '#c86a2a');
  }
  return g.canvas();
}

/**
 * Grands ateliers sur 2 × 2 cases (48 × 60) : le dessin couvre 32 px de large au sol et déborde en hauteur.
 * f = 1 quand il travaille.
 */
/** Teinte assombrie (k < 1) ou éclaircie (k > 1). */
export const shadeHex = (col: string, k: number) => '#' + hex(col).map(v => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
/** Mur de côté en trois quarts (à droite de la façade, fuyant vers le haut-droite), dans l'ombre. */
export function sideWall(g: Spr, xr: number, by: number, top: number, d: number, col: string) {
  g.poly([xr, by, xr + d, by - d * 0.55, xr + d, top - d * 0.55, xr, top], shadeHex(col, 0.72), false);
  for (let y = top + 4; y < by; y += 4) g.line(xr, y, xr + d, y - d * 0.55, 0.5, shadeHex(col, 0.58));
}
/** Toit à pignon vu de trois quarts : triangle sur la façade, pan de côté qui file vers l'arrière, rangs de tuiles. */
export function gableRoof(g: Spr, x0: number, xr: number, eave: number, apex: number, over: number, d: number, col: string) {
  const cx = (x0 + xr) / 2;
  g.poly([xr + over, eave, cx, apex, cx + d, apex - d * 0.55, xr + over + d, eave - d * 0.55], shadeHex(col, 0.82), false);
  for (let t = 0.12; t < 1; t += 0.16) { const ax = xr + over + (cx - xr - over) * t, ay = eave + (apex - eave) * t; g.line(ax, ay, ax + d, ay - d * 0.55, 0.6, shadeHex(col, 0.62)); }
  g.line(cx, apex, cx + d, apex - d * 0.55, 1.2, shadeHex(col, 1.15));
  g.poly([x0 - over, eave, cx, apex, xr + over, eave], col);
  for (let y = apex + 4; y < eave; y += 3) { const t = (y - apex) / (eave - apex); g.line(cx - (cx - x0 + over) * t + 1, y, cx + (xr + over - cx) * t - 1, y, 0.7, shadeHex(col, 0.7)); }
  g.line(x0 - over, eave, xr + over, eave, 1, shadeHex(col, 0.55));
}
export function bigSprite(t: BuildingId, f: number): HTMLCanvasElement {
  if (t === 'champ') return fieldSprite(f);
  const g = new Spr(48, 60), cx = 24, by = 57;
  g.shadow(cx + 6, by, 22, 6, 0.38);
  if (t === 'garemarch') {
    // gare de marchandises : quai de pierre, halle à toit de tôle, grue à vapeur, caisses et sacs
    g.box(4, by - 8, 36, 8, '#8a8478', 'h'); g.line(4, by - 8, 40, by - 8, 1, '#a8a296');
    sideWall(g, 34, by - 8, by - 26, 7, '#a05a3a');
    g.box(6, by - 26, 28, 18, '#a05a3a', 'h'); for (let y = by - 23; y < by - 8; y += 3) g.line(6, y, 34, y, 0.5, '#6a3420');
    g.box(12, by - 20, 10, 12, '#2a1a10'); g.box(25, by - 21, 6, 5, '#3a4a5a');
    g.poly([3, by - 26, 20, by - 36, 37, by - 26], '#5a646e'); g.poly([37, by - 26, 20, by - 36, 27, by - 40, 44, by - 30], '#48525a', false);
    for (let k = 0; k < 3; k++) g.box(6 + k * 5, by - 12 + (k % 2), 4, 4, k % 2 ? '#a08060' : '#8a6a44', 'h');
    const ang = f ? 0.4 : 0; g.line(40, by - 2, 40, by - 30, 1.6, '#3a3e44'); g.line(40, by - 30, 40 - 12 * Math.cos(ang), by - 30 + 12 * Math.sin(ang) - 4, 1.2, '#3a3e44'); g.line(40 - 12 * Math.cos(ang), by - 34 + 12 * Math.sin(ang), 40 - 12 * Math.cos(ang), by - 22, 0.5, '#9aa4ae');
    g.box(36, by - 6, 7, 5, '#5a5e64');
    return g.canvas();
  }
  if (t === 'chaudiere') {
    // chaudière : foyer de briques, cuve d'acier rivetée couchée dessus, manomètre, haute cheminée qui fume
    sideWall(g, 36, by, by - 14, 7, '#a05a3a');
    g.box(6, by - 14, 30, 14, '#a05a3a', 'h'); for (let y = by - 11; y < by; y += 3) g.line(6, y, 36, y, 0.5, '#6a3420');
    g.box(10, by - 9, 8, 7, '#1a0c06'); g.box(11, by - 7, 6, 4, f ? '#ffb040' : '#8a3a1a'); g.box(22, by - 8, 6, 5, '#2a2e34');
    g.box(5, by - 28, 32, 14, '#6a7682', 'cyl'); g.ell(5, by - 21, 3, 7, '#8a96a2'); g.ell(37, by - 21, 3, 7, '#4a545e');
    for (const x of [11, 19, 27, 33]) { g.line(x, by - 28, x, by - 14, 0.5, '#3a424a'); for (let y = by - 26; y < by - 14; y += 3) g.dot(x - 1, y, '#a8b4c0'); }
    g.ell(16, by - 31, 3, 3, '#e8e0c8'); g.ell(16, by - 31, 3, 3, '#3a3a40', false, 0); g.line(16, by - 31, f ? 18 : 14, by - 33, 0.6, '#a83a2a'); g.line(16, by - 28, 16, by - 30, 1, '#4a545e');
    g.box(28, by - 52, 6, 26, '#8a4a30', 'cyl'); g.box(27, by - 53, 8, 2, '#5a3020'); for (let y = by - 48; y < by - 28; y += 4) g.line(28, y, 34, y, 0.5, '#5a3020');
    if (f) for (let k = 0; k < 4; k++) g.ell(31 + k * 1.5, by - 56 - k * 4, 2.6 + k, 2 + k * 0.6, k % 2 ? '#9a9690' : '#bab6ae', false, 0);
    g.ell(40, by - 16, 1.5, 1.5, '#e8f0f4', false, 0);
    return g.canvas();
  }
  if (t === 'cokerie') {
    // cokerie : batterie de fours voûtés en briques (portes rougeoyantes), cheminée, tas de coke devant
    sideWall(g, 38, by - 2, by - 22, 7, '#8a4a30');
    g.box(4, by - 22, 34, 20, '#8a4a30', 'h'); for (let y = by - 19; y < by - 2; y += 3) g.line(4, y, 38, y, 0.5, '#5a2a18');
    for (let k = 0; k < 4; k++) { const x = 6 + k * 8; g.box(x, by - 14, 6, 10, '#1a0c06'); g.ell(x + 3, by - 14, 3, 2.4, '#1a0c06'); g.box(x + 1, by - 11, 4, 6, f ? (k % 2 ? '#ff9030' : '#ffc050') : '#6a2a14'); }
    g.box(4, by - 25, 34, 3, '#6a3a24', 'h'); for (let k = 0; k < 4; k++) g.ell(9 + k * 8, by - 26, 2, 1, '#3a3a3e');
    g.box(32, by - 50, 6, 26, '#7a4028', 'cyl'); if (f) for (let k = 0; k < 3; k++) g.ell(35 + k, by - 54 - k * 4, 2.4 + k, 1.8 + k * 0.5, '#8a8682', false, 0);
    for (const [x, y, r] of [[10, by - 1, 3], [15, by - 1.5, 3.4], [13, by - 4, 2.6]] as const) g.ell(x, y, r, r * 0.6, '#4a4a52', true);
    return g.canvas();
  }
  if (t === 'laminoir') {
    // laminoir : halle de tôle ondulée, gros cylindres d'acier, la tôle brillante qui sort, tuyau de vapeur
    sideWall(g, 38, by, by - 26, 7, '#7a8a96');
    g.box(4, by - 26, 34, 26, '#7a8a96', 'h'); for (let x = 5; x < 38; x += 2) g.line(x, by - 26, x, by, 0.4, '#5a6a76');
    g.poly([2, by - 26, 21, by - 36, 40, by - 26], '#5a646e'); g.poly([40, by - 26, 21, by - 36, 28, by - 40, 47, by - 30], '#48525a', false);
    g.box(8, by - 18, 22, 14, '#2a2e34');
    const r = f ? 0.6 : 0; for (const y of [by - 15, by - 8]) { g.box(9, y - 2.5, 20, 5, '#8a96a2', 'cyl'); g.line(9 + r * 6, y - 2, 9 + r * 6, y + 2, 0.6, '#4a545e'); }
    g.poly([29, by - 11, 42, by - 9, 42, by - 7, 29, by - 9], '#c8d4de'); g.line(30, by - 10.5, 41, by - 8.6, 0.5, '#f0f8ff');
    g.line(4, by - 22, -2, by - 22, 2, '#5a6470');
    if (f) g.ell(36, by - 38, 2.5, 1.8, '#e8ecf0', false, 0);
    return g.canvas();
  }
  if (t === 'convertisseur') {
    // convertisseur : cornue d'acier en forme d'œuf sur ses tourillons, gerbe d'étincelles quand il souffle, halle de briques derrière
    sideWall(g, 38, by - 8, by - 34, 7, '#9a5a3e');
    g.box(6, by - 34, 32, 26, '#9a5a3e', 'h'); for (let y = by - 31; y < by - 8; y += 3) g.line(6, y, 38, y, 0.5, '#6a3420');
    gableRoof(g, 6, 38, by - 33, by - 44, 2, 7, '#4a4e56');
    g.box(6, by - 8, 32, 8, '#5a5650', 'flat');
    for (const x of [9, 35]) { g.box(x - 1.5, by - 22, 3, 18, '#3a3e44'); }
    const tilt = f ? -0.35 : 0, ex = 22, ey = by - 16;
    g.ell(ex, ey, 9, 11, '#4a525a', true); g.ell(ex, ey, 9, 11, '#2a2e34', false, 0);
    g.line(9, ey, 35, ey, 1.6, '#6a727c');
    g.ell(ex + tilt * 10, ey - 11, 4, 2, '#1a1410'); if (f) g.ell(ex + tilt * 10, ey - 11, 2.6, 1.2, '#ffd060');
    if (f) for (let k = 0; k < 10; k++) { const a = -1.9 + k * 0.08 + tilt, d = 6 + (k * 7) % 11; g.dot(ex + tilt * 10 + Math.cos(a) * d, ey - 12 + Math.sin(a) * d, k % 3 ? '#ffd060' : '#fff0a0'); }
    return g.canvas();
  }
  if (t === 'atelierwagon') {
    // atelier des wagons : halle de briques à charpente de bois, grande porte ouverte sur un wagon en cours de montage,
    // pile de planches, presse à vapeur et sa petite cheminée
    sideWall(g, 38, by, by - 24, 7, '#a05a3a');
    g.box(4, by - 24, 34, 24, '#a05a3a', 'h'); for (let y = by - 21; y < by; y += 3) g.line(4, y, 38, y, 0.5, '#6a3420');
    gableRoof(g, 4, 38, by - 23, by - 36, 2, 7, '#6a4a2c');
    for (let x = 6; x < 38; x += 4) g.line(x, by - 24, x + 2, by - 33, 0.5, '#4a3420');
    g.box(9, by - 17, 20, 17, '#2a1a10'); g.ell(19, by - 17, 10, 4, '#2a1a10');
    // le wagon sur ses rails, à moitié fini (caisse de planches sans ridelle de droite)
    g.line(8, by - 1, 30, by - 1, 0.8, '#a8b0b8');
    g.box(11, by - 8, 16, 5, '#8a6440', 'h'); for (const x of [15, 19, 23]) g.line(x, by - 8, x, by - 3, 0.5, '#4a3420'); g.box(11, by - 9, 10, 1.4, '#5a6068');
    for (const x of [14, 24]) { g.ell(x, by - 2, 2, 2, '#3a3e44', true); g.dot(x, by - 2, '#9aa4ae'); }
    if (f) { g.dot(26, by - 9, '#ffd060'); g.dot(27, by - 10, '#ffb040'); }
    for (let k = 0; k < 4; k++) g.box(31, by - 3 - k * 1.6, 9, 1.4, k % 2 ? '#b08a5a' : '#9a7448', 'h');
    g.box(33, by - 42, 4, 16, '#8a4a30', 'cyl'); if (f) for (let k = 0; k < 3; k++) g.ell(35 + k, by - 45 - k * 3.5, 2 + k * 0.6, 1.5 + k * 0.4, '#c8c4bc', false, 0);
    return g.canvas();
  }
  if (t === 'laitonnerie') {
    // fonderie de laiton : four de briques à creusets, cheminée, coulée dorée dans les moules
    sideWall(g, 36, by - 4, by - 22, 7, '#a05a3a');
    g.box(8, by - 22, 28, 18, '#a05a3a', 'h'); for (let y = by - 19; y < by - 4; y += 3) g.line(8, y, 36, y, 0.5, '#6a3420');
    for (const ox of [14, 22, 30]) { g.ell(ox, by - 12, 2.6, 2.2, '#1a0c06'); g.ell(ox, by - 11.6, 1.8, 1.4, f ? '#ffd060' : '#c05a20'); }
    g.box(30, by - 42, 6, 22, '#8a4a30', 'cyl'); g.line(30, by - 38, 36, by - 38, 0.6, '#5a3020');
    for (let k = 0; k < 3; k++) { g.box(8 + k * 7, by - 3, 6, 3, '#4a4e54', 'h'); if (f || k === 0) g.box(9 + k * 7, by - 3, 4, 1.2, '#f0d060'); }
    if (f) for (let k = 0; k < 3; k++) g.ell(33 + k, by - 46 - k * 4, 2.4 + k, 1.8 + k * 0.5, '#b4aea6', false, 0);
    return g.canvas();
  }
  if (t === 'moulinpapier') {
    // moulin à papier : maison de pierre à roue (l'eau), maillets dans la cuve, feuilles qui sèchent sur des fils
    sideWall(g, 32, by, by - 24, 7, '#a8a090');
    g.box(6, by - 24, 26, 24, '#a8a090', 'h'); for (let y = by - 20; y < by; y += 4) g.line(6, y, 32, y, 0.5, '#7a7468');
    gableRoof(g, 6, 32, by - 23, by - 38, 2, 7, '#7a4a2a');
    const a = f ? 0.5 : 0; g.ell(41, by - 10, 6, 8, '#5a3e22', false, 0); for (let k = 0; k < 6; k++) { const aa = a + k / 6 * Math.PI * 2; g.line(41, by - 10, 41 + Math.cos(aa) * 6, by - 10 + Math.sin(aa) * 8, 1, '#7a5230'); }
    g.box(10, by - 12, 8, 12, '#2a1a10');
    for (let k = 0; k < 4; k++) g.box(20 + k * 3, by - 20 + (k % 2), 2.4, 4, '#f4ecd8'); g.line(19, by - 20, 33, by - 20, 0.5, '#5a3e22');
    return g.canvas();
  }
  if (t === 'horlogerie') {
    // horlogerie : boutique à colombages, une grande horloge en façade, établis aux fenêtres
    sideWall(g, 36, by, by - 26, 7, '#e8dcc0');
    g.box(6, by - 26, 30, 26, '#e8dcc0', 'h'); for (const x of [6, 16, 26, 36]) g.line(x, by - 26, x, by, 1.2, '#4a3018'); g.line(6, by - 13, 36, by - 13, 1.2, '#4a3018');
    gableRoof(g, 6, 36, by - 25, by - 44, 2, 7, '#5a4a5a');
    g.ell(21, by - 31, 5, 5, '#f0e8d0'); g.ell(21, by - 31, 5, 5, '#a07820', false, 0); const t2 = f ? 1 : 0; g.line(21, by - 31, 21 + t2 * 3, by - 34 + t2, 0.8, '#2a1a10'); g.line(21, by - 31, 24, by - 31, 0.8, '#2a1a10');
    g.box(9, by - 10, 6, 6, '#2a1a10'); g.box(27, by - 10, 6, 6, '#2a1a10'); if (f) { g.dot(12, by - 7, '#f0d060'); g.dot(30, by - 7, '#f0d060'); }
    g.box(17, by - 11, 8, 11, '#3a2414');
    return g.canvas();
  }
  if (t === 'comptoir') {
    // comptoir : halle de bois sous un grand toit, ballots et tonneaux, enseigne, une charrette attend devant
    sideWall(g, 34, by - 6, by - 24, 7, '#8a5e36');
    planks(g, 6, by - 24, 28, 18, '#8a5e36');
    g.box(12, by - 18, 16, 12, '#2a1a10'); for (let k = 0; k < 3; k++) g.box(13 + k * 5, by - 12, 4, 5, k % 2 ? '#c8a060' : '#a87e48', 'h');
    gableRoof(g, 6, 34, by - 23, by - 40, 3, 7, '#7a6a48');
    g.line(36, by - 24, 36, by - 34, 1.2, '#5a3e22'); g.box(37, by - 34, 8, 5, '#d8c090'); g.dot(41, by - 31.5, '#a83a2a');
    if (f) { g.box(2, by - 9, 14, 6, '#8a6038', 'h'); g.ell(5, by - 2, 2.6, 2.6, '#5a3e22'); g.ell(13, by - 2, 2.6, 2.6, '#5a3e22'); g.box(4, by - 13, 9, 4, '#c8a060', 'h'); }
    for (let k = 0; k < 2; k++) { g.ell(40 + k * 4, by - 4, 2.4, 3.6, '#7a5230'); g.line(37.6 + k * 4, by - 5, 42.4 + k * 4, by - 5, 0.6, '#3a2a1a'); }
    for (let k = 0; k < 3; k++) g.box(18 + k * 6, by - 5, 5, 4, k % 2 ? '#d8c090' : '#b8a070', 'h');
    return g.canvas();
  }
  if (t === 'hautfourneau') {
    // socle de moellons, tour tronconique cerclée de fer, gueulard qui crache, rampe de chargement, soufflets, coulée
    g.box(6, by - 10, 36, 10, '#7e776a', 'h'); for (let k = 0; k < 6; k++) g.line(6 + k * 6, by - 10, 6 + k * 6, by, 0.5, '#5a554c');
    g.poly([12, by - 10, 16, by - 50, 32, by - 50, 36, by - 10], '#948c7e');
    for (let y = by - 46; y < by - 10; y += 5) g.line(12 + (by - 10 - y) * 0.1, y, 36 - (by - 10 - y) * 0.1, y, 0.5, '#6a6458');
    for (const y of [by - 42, by - 30, by - 18]) g.box(12 + (by - 10 - y) * 0.1, y, 24 - (by - 10 - y) * 0.2, 2, '#4a5058');
    g.ell(cx, by - 50, 8.5, 2.4, '#2a1a10'); g.ell(cx, by - 50, 5, 1.2, f ? '#ffc050' : '#a04a20');
    g.line(44, by - 1, 33, by - 46, 2.4, '#7a5230'); for (let k = 1; k < 6; k++) g.line(44 - k * 2, by - 1 - k * 8, 41 - k * 2, by - 1 - k * 8, 1, '#6a4626');
    hide(g, [1, by - 6, 6, by - 18, 10, by - 6], '#8a6a48'); g.line(6, by - 12, 13, by - 14, 1.4, '#6a4626');
    g.ell(cx, by - 13, 5, 4, '#1a0c06'); g.ell(cx, by - 12, 3.6, 2, f ? '#ffe070' : '#e07020');
    g.line(cx + 2, by - 9, cx + 10, by - 3, 1.6, f ? '#ffb040' : '#b04a1a'); g.ell(cx + 11, by - 3, 3, 1.4, f ? '#ffd060' : '#c05a20');
    if (f) for (let k = 0; k < 4; k++) { g.dot(cx - 3 + k * 2, by - 53 - k * 2, k % 2 ? '#ffb040' : '#fff0a0'); g.ell(cx - 2 + k, by - 56 - k * 4, 2 + k * 0.8, 1.6 + k * 0.4, '#8a847a', false, 0); }
  } else if (t === 'scierie') {
    // hangar ouvert : poteaux, toit de planches, tronc sur chevalets, scie de long, tas de planches
    for (const x of [6, 42]) g.line(x, by - 1, x, by - 30, 2, '#6a4626');
    g.poly([2, by - 28, cx, by - 42, 46, by - 28], '#9a7448'); for (let k = 0; k < 8; k++) g.line(4 + k * 5.5, by - 29, cx, by - 41.5, 0.5, '#6a4e2c');
    for (const x of [10, 34]) { g.line(x - 3, by - 1, x, by - 14, 1.6, '#6a4626'); g.line(x + 3, by - 1, x, by - 14, 1.6, '#6a4626'); }
    g.line(5, by - 15, 41, by - 15, 5, '#7a5634'); g.ell(42, by - 15, 2, 2.6, '#d8a870'); g.dot(42, by - 15, '#8a6038');
    const sx = f ? cx + 4 : cx - 4; g.line(sx, by - 26, sx, by - 5, 0.9, '#c8ccd4'); g.box(sx - 3, by - 27, 6, 1.6, '#7a5230'); g.box(sx - 3, by - 5, 6, 1.6, '#7a5230');
    for (let k = 0; k < 4; k++) g.box(4 + k * 0.6, by - 4 - k * 1.8, 14, 1.8, k % 2 ? '#c89a60' : '#b0844c');
    logs(g, 40, by - 2, 3);
    if (f) for (let k = 0; k < 3; k++) g.dot(sx - 2 + k * 2, by - 11 + (k % 2), '#e8d0a0');
  } else if (t === 'boulangerie') {
    // boulangerie : maison de briques, four à pain bombé sur le côté, pains sur l'étal, fumée
    sideWall(g, 26, by, by - 24, 7, '#b05a3a');
    g.box(4, by - 24, 22, 24, '#b05a3a', 'h'); for (let y = by - 21; y < by; y += 3) { g.line(4, y, 26, y, 0.5, '#7a3a24'); for (let x = 4 + ((y >> 1) % 2) * 3; x < 26; x += 6) g.dot(x, y + 1, '#7a3a24'); }
    gableRoof(g, 4, 26, by - 23, by - 38, 2, 7, '#a8603a'); g.box(11, by - 12, 8, 12, '#2a1a10');
    g.ell(38, by - 9, 9, 9, '#a05a3a', true, 0.1); g.ell(38, by - 5, 4, 3.4, '#1a0c06'); g.ell(38, by - 4, 2.8, 2, f ? '#ffb040' : '#c05a20');
    g.box(34, by - 22, 4, 8, '#8a5638', 'cyl');
    g.box(4, by - 4, 10, 3, '#8a6038', 'h'); for (let k = 0; k < 3; k++) g.ell(6 + k * 3, by - 5, 1.6, 1.1, '#d09048', true);
    if (f) for (let k = 0; k < 3; k++) g.ell(36 + k, by - 25 - k * 4, 2 + k * 0.7, 1.6 + k * 0.4, '#b4aea6', false, 0);
  } else if (t === 'moulinvent') {
    // moulin à vent : tour de pierre conique, toit, quatre grandes ailes de toile qui tournent
    g.poly([12, by - 1, 16, by - 34, 32, by - 34, 36, by - 1], '#c4bcac'); for (let y = by - 30; y < by; y += 5) g.line(13 + (by - y) * 0.11, y, 35 - (by - y) * 0.11, y, 0.5, '#8a8476');
    g.box(20, by - 12, 8, 11, '#5a3e22'); g.box(22, by - 26, 4, 5, '#2a1a10');
    g.poly([14, by - 33, cx, by - 46, 34, by - 33], '#7a4a2a');
    const hx = cx, hy = by - 38, a0 = f ? Math.PI / 4 : 0;
    for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2, ex = hx + Math.cos(a) * 21, ey = hy + Math.sin(a) * 21; g.line(hx, hy, ex, ey, 1.4, '#6a4626'); const px = -Math.sin(a) * 3.5, py = Math.cos(a) * 3.5; g.poly([hx + Math.cos(a) * 6, hy + Math.sin(a) * 6, ex, ey, ex + px, ey + py, hx + Math.cos(a) * 6 + px, hy + Math.sin(a) * 6 + py], '#e8e0cc'); }
    g.ell(hx, hy, 2, 2, '#4a5058', true);
  } else if (t === 'moulineau') {
    // moulin à eau : maison de pierre, grande roue à aubes sur le côté dans son bief
    sideWall(g, 24, by, by - 24, 6, '#a8a090');
    g.box(4, by - 24, 20, 24, '#a8a090', 'h'); for (let y = by - 21; y < by; y += 4) { g.line(4, y, 24, y, 0.5, '#7a7468'); for (let x = 4 + (y % 8 ? 0 : 3); x < 24; x += 6) g.line(x, y - 4, x, y, 0.5, '#7a7468'); }
    gableRoof(g, 4, 24, by - 23, by - 38, 2, 6, '#7a4a2a'); g.box(10, by - 12, 8, 12, '#2a1a10');
    g.box(30, by - 4, 16, 4, '#3a7aa8');
    const a0 = f ? 0.3 : 0; g.ell(38, by - 12, 10, 10, '#5a3e22'); g.ell(38, by - 12, 8, 8, '#14110d');
    for (let k = 0; k < 10; k++) { const a = a0 + k * Math.PI / 5; g.line(38, by - 12, 38 + Math.cos(a) * 9.5, by - 12 + Math.sin(a) * 9.5, 1.2, '#a07a48'); }
    g.ell(38, by - 12, 2, 2, '#4a5058', true); if (f) { g.dot(33, by - 3, '#c8ecff'); g.dot(43, by - 4, '#c8ecff'); }
  } else if (t === 'minoterie') {
    // moulin à farine : halle à colombages, axe qui entre par le côté, sacs de farine
    sideWall(g, 38, by, by - 26, 8, '#d8c8a0'); g.line(39, by - 13, 46, by - 17, 1, '#4a3018');
    g.box(4, by - 26, 34, 26, '#d8c8a0', 'h'); for (const x of [4, 12.5, 21, 29.5, 38]) g.line(x, by - 26, x, by, 1.4, '#5a3e22'); g.line(4, by - 13, 38, by - 13, 1.2, '#5a3e22'); g.line(4, by - 26, 12.5, by - 13, 1, '#5a3e22'); g.line(29.5, by - 13, 38, by - 26, 1, '#5a3e22');
    gableRoof(g, 4, 38, by - 25, by - 44, 2, 8, '#9a5636'); g.box(16, by - 12, 10, 12, '#2a1a10');
    g.box(0, by - 9, 6, 3, '#7a5634'); const sp = f ? 1 : 0; g.ell(4, by - 7.5, 2.4, 2.4, sp ? '#c89a60' : '#a07a48');
    for (let k = 0; k < 3; k++) g.ell(36 + k * 3, by - 2, 2.4, 2, '#e8e0c8', true);
    if (f) for (let k = 0; k < 3; k++) g.dot(20 + k * 4, by - 30 - k, '#f4f0e6');
  } else if (t === 'scierie2') {
    // scierie à force : hangar de charpente, châssis de scie qui monte et descend, tronc sur son chariot
    for (const x of [4, 44]) g.line(x, by - 1, x, by - 32, 2.2, '#6a4626');
    g.poly([0, by - 30, cx, by - 44, 48, by - 30], '#9a5636');
    g.line(4, by - 14, 44, by - 14, 6, '#7a5634'); g.ell(45, by - 14, 2.2, 3, '#d8a870');
    const sy = f ? by - 20 : by - 26; g.box(20, sy, 8, 18, '#5a5e64'); g.line(24, sy, 24, sy + 18, 1, '#e0e4e8'); g.box(18, by - 30, 12, 3, '#4a4e54');
    g.box(0, by - 9, 6, 3, '#7a5634');
    for (let k = 0; k < 4; k++) g.box(6 + k * 0.6, by - 4 - k * 1.8, 12, 1.8, k % 2 ? '#c89a60' : '#b0844c');
    if (f) for (let k = 0; k < 4; k++) g.dot(22 + k * 2, by - 10 + (k % 2), '#e8d0a0');
  } else if (t === 'martinet') {
    // martinet : foyer, enclume, grand manche de bois et sa tête de fer, came entraînée par l'arbre
    g.box(4, by - 10, 18, 10, '#7a7064', 'cyl'); g.ell(13, by - 10, 6, 2, f ? '#ffb040' : '#c05a20');
    g.box(26, by - 8, 14, 8, '#4a4e54', 'h'); g.ell(33, by - 9, 4, 1.6, f ? '#ffd060' : '#e07020');
    g.line(46, by - 1, 46, by - 22, 3, '#6a4626'); const hy = f ? by - 13 : by - 26;
    g.line(46, by - 18, 30, hy, 3, '#7a5230'); g.box(26, hy - 3, 8, 6, '#3a3e44');
    g.ell(44, by - 6, 4, 4, '#5a3e22'); g.dot(44, by - 6, '#a07a48', 1.4);
    if (f) { g.dot(30, by - 13, '#ffe080'); g.dot(36, by - 12, '#ffb040'); g.dot(32, by - 15, '#fff0a0'); }
  } else if (t === 'campanier') {
    // fonderie de cloches : fosse de coulée, moule d'argile, four, cloche finie suspendue à sa potence
    g.ell(18, by - 6, 13, 6, '#3a3230'); g.ell(18, by - 9, 7, 9, '#8a5a3a', true, 0.1); g.ell(18, by - 16, 3, 1.4, f ? '#ffb040' : '#6a3a22');
    g.box(34, by - 22, 12, 22, '#a05a3a', 'cyl'); g.ell(40, by - 6, 3, 2.4, f ? '#ffd060' : '#c05a20');
    g.line(30, by - 4, 22, by - 13, 1.4, f ? '#ffb040' : '#7a3a1a');
    g.line(4, by - 1, 4, by - 36, 2, '#6a4626'); g.line(3, by - 35, 16, by - 35, 2, '#6a4626'); g.line(14, by - 35, 14, by - 31, 0.8, '#5a5e64');
    g.poly([9, by - 21, 11, by - 29, 17, by - 29, 19, by - 21], '#c8962e'); g.ell(14, by - 21, 5, 1.4, '#8a6420');
    if (f) for (let k = 0; k < 3; k++) g.ell(40 + k, by - 25 - k * 4, 2 + k * 0.7, 1.6, '#b4aea6', false, 0);
  } else if (t === 'entrepot') {
    // halle de charpente : murs de planches clouées sur soubassement de pierre, toit de tuiles, grandes portes
    sideWall(g, 38, by, by - 30, 8, '#8a5e36'); g.poly([38, by, 46, by - 4.4, 46, by - 12.4, 38, by - 8], '#6a645a', false);
    g.box(4, by - 8, 34, 8, '#8a8274', 'h');
    planks(g, 5, by - 30, 32, 22, '#8a5e36');
    for (const x of [5, 15, 26, 37]) g.line(x, by - 30, x, by - 8, 1.4, '#5a3e22');
    g.line(5, by - 19, 37, by - 19, 1, '#5a3e22');
    gableRoof(g, 4, 38, by - 29, by - 50, 3, 8, '#a8603a');
    g.box(15, by - 20, 12, 20, '#2a1a10'); g.line(21, by - 20, 21, by, 0.8, '#5a3e22'); g.line(15, by - 10, 27, by - 10, 0.6, '#6a7078');
    g.box(19, by - 54, 4, 6, '#c08a3a');
    if (f) { g.ell(10, by - 3, 3, 2.4, '#9a7848', true); g.ell(38, by - 3, 2.6, 2, '#b06a40', true); }
  }
  return g.canvas();
}
/**
 * Bâtiment de forme spéciale (ligne, L…) : un dessin par orientation, qui suit ses cases. Image de (w × 16 + 16) sur
 * (h × 16 + 30) px ; la case (i, j) a son centre en (8 + i × 16 + 8, 28 + j × 16 + 8).
 */
/** Toile et dallage communs aux ateliers en forme spéciale ; C(i, j) donne le centre d'une case. */
export function shapeBase(cells: [number, number][], w: number, h: number) {
  const g = new Spr(w * 16 + 16, h * 16 + 30), C = (i: number, j: number): [number, number] => [16 + i * 16, 36 + j * 16];
  const has = (i: number, j: number) => cells.some(([a, b]) => a === i && b === j);
  for (const [i, j] of cells) { const [x, y] = C(i, j); g.shadow(x + 3, y + 6, 10, 3.5, 0.3); }
  for (const [i, j] of cells) { const [x, y] = C(i, j), x0 = x - 7 - (has(i - 1, j) ? 1 : 0), x1 = x + 7 + (has(i + 1, j) ? 1 : 0), y0 = y - 4 - (has(i, j - 1) ? 4 : 0), y1 = y + 6 + (has(i, j + 1) ? 2 : 0); g.box(x0, y0, x1 - x0, y1 - y0, '#8e8c86', 'flat'); }
  return { g, C };
}
export function shapeSprite(t: BuildingId, cells: [number, number][], w: number, h: number, out: [number, number], dir: number, f: number): HTMLCanvasElement {
  const g = new Spr(w * 16 + 16, h * 16 + 30), C = (i: number, j: number): [number, number] => [16 + i * 16, 36 + j * 16];
  const has = (i: number, j: number) => cells.some(([a, b]) => a === i && b === j);
  for (const [i, j] of cells) { const [x, y] = C(i, j); g.shadow(x + 3, y + 6, 10, 3.5, 0.3); }
  // dallage sous chaque case, joint avec ses voisines
  for (const [i, j] of cells) {
    const [x, y] = C(i, j), x0 = x - 7 - (has(i - 1, j) ? 1 : 0), x1 = x + 7 + (has(i + 1, j) ? 1 : 0), y0 = y - 4 - (has(i, j - 1) ? 4 : 0), y1 = y + 6 + (has(i, j + 1) ? 2 : 0);
    g.box(x0, y0, x1 - x0, y1 - y0, t === 'corderie' ? '#8a6a44' : '#8e887c', 'flat');
    if (t === 'corderie') for (let yy = y0 + 2; yy < y1; yy += 3) g.line(x0, yy, x1, yy, 0.5, '#5a3e22');
  }
  const [ox, oy] = C(out[0], out[1]);
  if (t === 'corderie') {
    // allée couverte : poteaux à chaque case, un auvent tout du long, la corde tendue d'un bout à l'autre, rouet au départ
    const first = cells.find(([i, j]) => i !== out[0] || j !== out[1])!, far = cells.reduce((a, c) => Math.hypot(c[0] - out[0], c[1] - out[1]) > Math.hypot(a[0] - out[0], a[1] - out[1]) ? c : a, first);
    const [sx, sy] = C(far[0], far[1]);
    for (const [i, j] of cells) { const [x, y] = C(i, j); g.line(x - 5, y + 4, x - 5, y - 14, 1.4, '#6a4626'); g.line(x + 5, y + 4, x + 5, y - 14, 1.4, '#6a4626'); }
    for (const [i, j] of cells) { const [x, y] = C(i, j); g.box(x - 8, y - 17, 16, 3, '#b8925a', 'h'); }
    g.line(sx, sy - 6, ox, oy - 6, 1.6, '#d8c088'); g.line(sx, sy - 4, ox, oy - 4, 0.8, '#a89060');
    if (f) for (let k = 0; k < 3; k++) { const t2 = (k + 0.5) / 3; g.dot(sx + (ox - sx) * t2, sy - 6 + (oy - sy) * t2, '#fff0c0'); }
    g.ell(sx, sy - 2, 5, 5, '#6a4626'); g.ell(sx, sy - 2, 3.5, 3.5, '#a07a48'); g.line(sx - 3.5, sy - 2, sx + 3.5, sy - 2, 0.8, '#5a3e22'); g.line(sx, sy - 5.5, sx, sy + 1.5, 0.8, '#5a3e22');
    g.ell(ox, oy + 2, 4, 3, '#b89a68'); g.ell(ox, oy + 2, 1.8, 1.2, '#6a5030');
  } else if (t === 'charronnerie') {
    // atelier au coin (la case qui a deux voisines), roues debout et planches sur les autres cases, une roue finie à la sortie
    const corner = cells.find(([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => has(i + a, j + b)).length >= 2) || cells[0];
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === corner[0] && j === corner[1]) {
        planks(g, x - 7, y - 12, 14, 14, '#8a5e36'); g.poly([x - 9, y - 11, x, y - 22, x + 9, y - 11], '#a8603a'); g.box(x - 2.5, y - 6, 5, 8, '#2a1a10');
        g.box(x + 4, y - 26, 3, 6, '#7a7064'); if (f) g.dot(x + 5.5, y - 28, '#ffb040');
      } else if (i === out[0] && j === out[1]) {
        for (let k = 0; k < 2; k++) { const wx = x - 3 + k * 6, wy = y - 4; g.ell(wx, wy, 4.5, 6, '#4a5058'); g.ell(wx, wy, 3.4, 4.8, '#14110d'); g.line(wx, wy - 4.5, wx, wy + 4.5, 0.8, '#a07a48'); g.line(wx - 3, wy, wx + 3, wy, 0.8, '#a07a48'); }
      } else {
        for (let k = 0; k < 3; k++) g.box(x - 7 + k * 0.5, y - 1 - k * 1.8, 13, 1.8, k % 2 ? '#c89a60' : '#b0844c');
        g.ell(x + 2, y - 8, 4, 2, '#5a5a5e'); const hy = f ? y - 10 : y - 15; g.line(x + 7, y - 4, x + 3, hy, 1.2, '#7a5230'); g.box(x + 1, hy - 1.5, 4, 2.4, '#6a7078');
      }
    }
  } else if (t === 'briqueterie') {
    // moules à briques, séchoir couvert, four : la brique avance vers la sortie
    const ord = [...cells].sort((a, b) => Math.hypot(b[0] - out[0], b[1] - out[1]) - Math.hypot(a[0] - out[0], a[1] - out[1]));
    ord.forEach(([i, j], k) => {
      const [x, y] = C(i, j);
      if (k === 0) { g.box(x - 6, y - 4, 12, 6, '#a05a3a', 'h'); for (let q = 0; q < 3; q++) g.box(x - 5 + q * 3.6, y - 3, 3, 4, '#5a2a1a'); g.ell(x + 3, y - 8, 3, 2, '#6a5a3e'); }
      else if (k === ord.length - 1) { g.ell(x, y - 6, 7, 7, '#a05a3a', true, 0.1); g.ell(x, y - 2, 3, 2.4, '#1a0c06'); g.ell(x, y - 1.5, 2, 1.2, f ? '#ffb040' : '#c05a20'); g.box(x + 3, y - 18, 3, 6, '#8a5638', 'cyl'); }
      else { for (const sx of [-6, 6]) g.line(x + sx, y + 3, x + sx, y - 12, 1.2, '#6a4626'); g.box(x - 8, y - 14, 16, 2.4, '#b8925a', 'h'); for (let q = 0; q < 4; q++) g.box(x - 6 + q * 3.2, y - 6 + (q % 2), 2.6, 4, q % 2 ? '#c06a48' : '#b05a3a'); }
    });
  } else if (t === 'gacheuse') {
    // fosse à mortier : bacs de chaux et d'argile, fosse où l'on gâche (centre), seaux d'eau
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === out[0] && j === out[1]) { g.ell(x, y - 1, 7, 4.5, '#5a554c'); g.ell(x, y - 2, 6, 3.4, '#b0aca2'); const hx = f ? x + 3 : x - 3; g.line(hx, y - 2, hx + 3, y - 12, 1.2, '#7a5634'); }
      else { g.box(x - 6, y - 6, 12, 8, '#8a6038', 'h'); g.box(x - 5, y - 6, 10, 2, (i + j) % 2 ? '#e8e4d8' : '#a85e3a'); }
    }
    g.box(ox + 6, oy - 4, 3, 4, '#6a4626'); g.box(ox + 6, oy - 5, 3, 1.2, '#5aa0d0');
  } else if (t === 'fontaine') {
    // fontaine en croix : quatre bassins autour d'une vasque, l'eau jaillit au centre
    for (const [i, j] of cells) { const [x, y] = C(i, j); if (i === out[0] && j === out[1]) continue; g.box(x - 6, y - 4, 12, 8, '#b8b0a0', 'h'); g.box(x - 4.5, y - 3, 9, 5, f ? '#5ab0e0' : '#3a7aa8'); }
    g.ell(ox, oy, 8, 5, '#c4bcac', true); g.ell(ox, oy - 1, 6, 3.4, f ? '#6ac0ec' : '#3a7aa8');
    g.box(ox - 2, oy - 14, 4, 13, '#c4bcac', 'cyl'); g.ell(ox, oy - 14, 5, 2, '#d8d0c0');
    if (f) for (let k = 0; k < 5; k++) { const a = k * 1.26; g.dot(ox + Math.cos(a) * 4, oy - 16 - Math.abs(Math.sin(a)) * 3, '#c8ecff'); }
  } else if (t === 'loge') {
    // loge des tailleurs : un U d'établis abrités, blocs sculptés au centre (la case qui sort), tour à pierre entraîné
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === out[0] && j === out[1]) { g.box(x - 5, y - 4, 10, 8, '#c8c0a8', 'flat'); g.ell(x, y - 6, 4, 4, '#d8d0b8', true); g.ell(x, y - 6, 2, 2, '#a8a090'); continue; }
      for (const sx of [-6, 6]) g.line(x + sx, y + 3, x + sx, y - 14, 1.2, '#6a4626');
      g.box(x - 8, y - 16, 16, 3, '#9a5636', 'h');
      g.box(x - 5, y - 6, 10, 4, '#a8a090', 'h'); const hy = f && (i + j) % 2 ? y - 8 : y - 11; g.line(x + 2, y - 5, x + 4, hy, 1, '#9aa4ac'); g.dot(x - 2, y - 7, '#f0f0e0');
    }
  } else if (t === 'imprimerie') {
    // imprimerie : casses de caractères, presse à vis, piles de livres sur la case de sortie
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === out[0] && j === out[1]) { for (let k = 0; k < 4; k++) g.box(x - 5 + (k % 2) * 1, y - 3 - k * 3, 9, 3, ['#8a3a2a', '#3a5a8a', '#2a6a3a', '#8a6a2a'][k], 'h'); continue; }
      if ((i + j) % 2 === 0) { // presse
        for (const sx of [-6, 6]) g.line(x + sx, y + 3, x + sx, y - 16, 1.6, '#6a4626'); g.box(x - 7, y - 18, 14, 3, '#7a5230', 'h');
        const py = f ? y - 8 : y - 12; g.line(x, y - 15, x, py, 1.4, '#8a98a8'); g.box(x - 5, py, 10, 2.4, '#5a3e22'); g.box(x - 5, y - 4, 10, 3, '#f4ecd8', 'h'); g.line(x - 6, y - 14, x + 6, y - 16, 1, '#a07820');
      } else { // casses de caractères
        g.box(x - 7, y - 12, 14, 9, '#8a6038', 'h'); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) g.box(x - 6 + a * 3.4, y - 11 + b * 2.8, 2.6, 2, '#2a1a10'); g.line(x - 6, y - 3, x - 6, y + 3, 1, '#6a4626'); g.line(x + 6, y - 3, x + 6, y + 3, 1, '#6a4626');
      }
    }
  } else if (t === 'vitraux') {
    // atelier des vitraux : table de sertissage, vitrail coloré dressé sur la case de sortie
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === out[0] && j === out[1]) { g.box(x - 4, y - 18, 8, 16, '#3a3e44'); const c = ['#3a5ad0', '#c83a3a', '#e8c040', '#3aa060']; for (let k = 0; k < 6; k++) g.box(x - 3 + (k % 2) * 3.4, y - 17 + Math.floor(k / 2) * 5, 2.8, 4.4, c[k % 4]); g.poly([x - 4, y - 18, x, y - 22, x + 4, y - 18], '#3a3e44'); }
      else { g.box(x - 7, y - 7, 14, 3, '#8a6038', 'h'); g.line(x - 5, y - 4, x - 5, y + 2, 1, '#6a4626'); g.line(x + 5, y - 4, x + 5, y + 2, 1, '#6a4626'); for (let k = 0; k < 3; k++) g.box(x - 5 + k * 3.5, y - 9, 3, 2, ['#a8d8d0', '#3a5ad0', '#c83a3a'][k]); if (f) g.dot(x + 4, y - 10, '#ffb040'); }
    }
  } else if (t === 'remise') {
    // remise à trains : abri de briques allongé, toit à deux pans, grande porte en arc vers la voie, lanterne
    const xs = cells.map(c => C(c[0], c[1])[0]), ys = cells.map(c => C(c[0], c[1])[1]);
    const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y1 = Math.max(...ys) + 6, top = Math.min(...ys) - 14;
    sideWall(g, x1, y1, top, 7, '#a05a3a');
    g.box(x0, top, x1 - x0, y1 - top, '#a05a3a', 'h'); for (let y = top + 3; y < y1; y += 3) g.line(x0, y, x1, y, 0.5, '#6a3420');
    gableRoof(g, x0, x1, top + 1, top - 10, 2, 7, '#5a4a4a');
    const dx = (x0 + x1) / 2; g.box(dx - 7, y1 - 13, 14, 13, '#1a1410'); g.ell(dx, y1 - 13, 7, 4, '#1a1410');
    g.line(dx - 3, y1 - 1, dx - 3, y1 - 9, 0.6, '#a8b0b8'); g.line(dx + 3, y1 - 1, dx + 3, y1 - 9, 0.6, '#a8b0b8');
    g.dot(x0 + 3, top + 4, f ? '#ffe080' : '#c09040', 1.4);
  } else if (t === 'atelierloco' || t === 'atelierloco2') {
    // atelier des locomotives : longue rotonde de briques sur toutes les cases, portes en arc, lanterneau vitré ;
    // à la sortie, la locomotive finie fume sur sa voie (verte et cerclée de laiton pour la compound)
    const xs = cells.map(c => C(c[0], c[1])[0]), ys = cells.map(c => C(c[0], c[1])[1]);
    const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 6, y1 = Math.max(...ys) + 6, top = y0 - 14;
    const brick = t === 'atelierloco2' ? '#9a5040' : '#a05a3a';
    sideWall(g, x1, y1, top, 8, brick);
    g.box(x0, top, x1 - x0, y1 - top, brick, 'h'); for (let y = top + 3; y < y1; y += 3) g.line(x0, y, x1, y, 0.5, '#6a3420');
    for (let x = x0 + 3; x < x1 - 8; x += 12) { g.box(x, y1 - 12, 8, 12, '#1a1410'); g.ell(x + 4, y1 - 12, 4, 3, '#1a1410'); g.line(x + 1, y1 - 1, x + 7, y1 - 1, 0.6, '#a8b0b8'); }
    g.poly([x0 - 2, top, x0 + 6, top - 8, x1 - 6, top - 8, x1 + 2, top], '#5a646e'); g.poly([x1 + 2, top, x1 - 6, top - 8, x1 + 2, top - 12.4, x1 + 10, top - 4.4], '#48525a', false);
    g.box(x0 + 10, top - 12, x1 - x0 - 20, 4, '#8ab0c8', 'h'); for (let x = x0 + 12; x < x1 - 10; x += 4) g.line(x, top - 12, x, top - 8, 0.5, '#4a5a6a');
    if (f) g.box(x0 + 12, top - 11, 6, 2, '#f0d060');
    for (const x of [x0 + 6, x1 - 10]) { g.box(x, top - 20, 4, 9, '#8a4a30', 'cyl'); if (f) g.ell(x + 2, top - 23, 2.4, 1.6, '#c8c4bc', false, 0); }
    // la locomotive qui sort
    const green = t === 'atelierloco2';
    g.line(ox - 9, oy + 4, ox + 9, oy + 4, 0.8, '#a8b0b8'); g.line(ox - 9, oy + 1, ox + 9, oy + 1, 0.8, '#a8b0b8');
    g.box(ox - 7, oy - 6, 9, 7, green ? '#2e6048' : '#2e3238', 'cyl'); g.box(ox + 1, oy - 9, 6, 10, green ? '#2a4a38' : '#3a3e44', 'h'); g.box(ox, oy - 10, 8, 1.4, '#5a5e64');
    if (green) { g.line(ox - 4, oy - 6, ox - 4, oy + 1, 0.6, '#d8b050'); g.line(ox - 1, oy - 6, ox - 1, oy + 1, 0.6, '#d8b050'); }
    g.box(ox - 6, oy - 10, 2, 4, '#141416'); for (const x of [ox - 5, ox - 1, ox + 4]) { g.ell(x, oy + 2, 1.7, 1.7, '#b8402e'); g.dot(x, oy + 2, '#2a2420'); }
    if (f) for (let k = 0; k < 3; k++) g.ell(ox - 5 - k, oy - 13 - k * 3, 1.8 + k * 0.6, 1.3 + k * 0.4, k % 2 ? '#c8c8c8' : '#e8e8e8', false, 0);
  } else if (t === 'mecanique') {
    // atelier de mécanique : tours et perceuses à courroies sous des appentis de tôle, pistons alignés à la sortie
    for (const [i, j] of cells) {
      const [x, y] = C(i, j);
      if (i === out[0] && j === out[1]) { for (let k = 0; k < 3; k++) { g.box(x - 6 + k * 4.4, y - 9, 3.4, 7, '#9aa4ae', 'cyl'); g.line(x - 4.3 + k * 4.4, y - 2, x - 4.3 + k * 4.4, y + 2, 1.4, '#6a727c'); } continue; }
      for (const sx of [-6, 6]) g.line(x + sx, y + 3, x + sx, y - 16, 1.2, '#4a525a'); g.box(x - 8, y - 18, 16, 3, '#6a7682', 'h');
      g.box(x - 6, y - 6, 12, 4, '#3a3e44', 'h'); g.box(x - 4, y - 9, 4, 3, '#6a727c'); const sp = f ? 1 : 0; g.ell(x + 3, y - 8, 2.2, 2.2, '#8a96a2'); g.line(x + 3, y - 15, x + 3, y - 10, 0.6, '#2a2420'); g.line(x + 3 + sp, y - 8, x + 3 - sp, y - 8, 0.6, '#2a2e34');
      if (f && (i + j) % 2) g.dot(x - 2, y - 9, '#ffd060');
    }
  } else if (t === 'lamrails') {
    // train de laminoir : cages de cylindres en ligne, le rail rouge qui s'allonge vers la sortie, rails finis empilés
    const ord = [...cells].sort((a, b) => Math.hypot(b[0] - out[0], b[1] - out[1]) - Math.hypot(a[0] - out[0], a[1] - out[1]));
    const [sx, sy] = C(ord[0][0], ord[0][1]);
    g.line(sx, sy - 2, ox, oy - 2, 2, f ? '#ff8a30' : '#8a5a3a');
    ord.forEach(([i, j], k) => {
      const [x, y] = C(i, j);
      if (k === ord.length - 1) { for (let q = 0; q < 3; q++) g.box(x - 6, y - 2 - q * 2.4, 12, 1.8, '#5a6068', 'h'); return; }
      g.box(x - 6, y - 14, 3, 13, '#3a3e44'); g.box(x + 3, y - 14, 3, 13, '#3a3e44'); g.box(x - 7, y - 16, 14, 3, '#5a626c', 'h');
      g.box(x - 3, y - 8, 6, 3, '#8a96a2', 'cyl'); g.box(x - 3, y - 4, 6, 3, '#8a96a2', 'cyl');
      if (k === 0) { g.box(x - 7, y - 26, 4, 10, '#8a4a30', 'cyl'); if (f) g.ell(x - 5, y - 28, 2.4, 1.8, '#d8d8d8', false, 0); }
    });
  } else if (t === 'montage') {
    // atelier de montage : grande halle de briques sur toutes les cases, verrière, pont roulant, machine à vapeur finie à la sortie
    const xs = cells.map(c => C(c[0], c[1])[0]), ys = cells.map(c => C(c[0], c[1])[1]);
    const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 6, y1 = Math.max(...ys) + 6, top = y0 - 16;
    sideWall(g, x1, y1, top, 8, '#a05a3a');
    g.box(x0, top, x1 - x0, y1 - top, '#a05a3a', 'h'); for (let y = top + 3; y < y1; y += 3) g.line(x0, y, x1, y, 0.5, '#6a3420');
    for (let x = x0 + 4; x < x1 - 6; x += 9) { g.box(x, top + 5, 5, 9, '#3a4a5a'); g.ell(x + 2.5, top + 5, 2.5, 2, '#3a4a5a'); if (f) g.dot(x + 2.5, top + 9, '#f0d060'); }
    g.poly([x0 - 2, top, (x0 + x1) / 2, top - 12, x1 + 2, top], '#8ab0c8'); for (let x = x0 + 4; x < x1; x += 5) g.line(x, top, (x0 + x1) / 2 + (x - (x0 + x1) / 2) * 0.2, top - 10, 0.5, '#4a5a6a');
    g.poly([x1 + 2, top, (x0 + x1) / 2, top - 12, (x0 + x1) / 2 + 8, top - 16.4, x1 + 10, top - 4.4], '#6a8aa0', false);
    g.box(ox - 8, oy - 12, 16, 14, '#1a1410');
    g.box(ox - 6, oy - 7, 8, 6, '#3a4048', 'cyl'); g.ell(ox + 4, oy - 4, 3.4, 3.4, '#a83a2a', true); g.box(ox - 3, oy - 11, 2, 4, '#2a2e34'); if (f) g.ell(ox - 2, oy - 13, 2, 1.4, '#e8e8e8', false, 0);
  }
  void dir;
  return g.canvas();
}
/** Grand Observatoire (chantier 5 × 5 cases, 100 × 124) : p = 0 à 8, du socle à la coupole ouverte et sa grande lunette. */
export function observatoireSprite(p: number): HTMLCanvasElement {
  const g = new Spr(100, 124), by = 121, cx = 46, D = 12;
  g.shadow(cx + 12, by, 44, 9, 0.4);
  // socle et terrasse
  sideWall(g, 84, by, by - 10, D, '#9a9282'); g.box(8, by - 10, 76, 10, '#9a9282', 'h'); for (let k = 0; k < 12; k++) g.line(8 + k * 6.4, by - 10, 8 + k * 6.4, by, 0.5, '#6a645a');
  const wh = Math.min(1, p / 4) * 34;
  if (p >= 1) { // corps de bâtiment à arcades
    sideWall(g, 80, by - 10, by - 10 - wh, D, '#d8d0b8');
    g.box(12, by - 10 - wh, 68, wh, '#d8d0b8', 'h');
    for (let k = 0; k < 6; k++) { const x = 15 + k * 11; const top = Math.max(by - 10 - wh, by - 30); if (by - 10 - top > 6) { g.box(x, top + 4, 7, by - 10 - top - 4, '#3a3a44'); g.ell(x + 3.5, top + 4, 3.5, 3, '#3a3a44'); } }
    if (wh >= 34) { g.box(10, by - 46, 72, 3, '#b8b09c'); g.line(82, by - 46, 82 + D, by - 46 - D * 0.55, 2, '#a8a08c'); for (let k = 0; k < 12; k++) g.box(12 + k * 6, by - 49, 3, 3, '#c8c0a8'); }
  }
  if (p >= 5) { // tour
    const th = Math.min(1, (p - 4) / 2) * 30, tx = 30, tw = 32;
    sideWall(g, tx + tw, by - 44, by - 44 - th, 9, '#e0d8c0'); g.box(tx, by - 44 - th, tw, th, '#e0d8c0', 'h');
    for (let k = 0; k < 3; k++) { g.box(tx + 5 + k * 9, by - 44 - th + 8, 4, 8, '#3a4a5a'); g.ell(tx + 7 + k * 9, by - 44 - th + 8, 2, 1.6, '#3a4a5a'); }
    if (p >= 6) { // coupole
      const dy = by - 74;
      g.ell(tx + tw / 2 + 4, dy, tw / 2 + 4, 16, '#7a8a94', true, 0.15); g.ell(tx + tw / 2 + 4, dy + 1, tw / 2 + 4, 3, '#5a6a74');
      for (let k = -2; k <= 2; k++) g.line(tx + tw / 2 + 4 + k * 6, dy, tx + tw / 2 + 4 + k * 3, dy - 15, 0.6, '#9aaab4');
      if (p >= 7) { g.poly([tx + tw / 2 + 1, dy, tx + tw / 2 + 3, dy - 16, tx + tw / 2 + 7, dy - 16, tx + tw / 2 + 8, dy], '#1a1e2a'); }
      if (p >= 8) { g.line(tx + tw / 2 + 4, dy - 4, tx + tw / 2 + 14, dy - 26, 3, '#a07820'); g.line(tx + tw / 2 + 4.6, dy - 5, tx + tw / 2 + 14.4, dy - 25, 0.8, '#f0d060'); g.ell(tx + tw / 2 + 14.5, dy - 26.5, 2, 2, '#bfe8f0');
        g.line(12, by - 49, 12, by - 62, 0.8, '#5a4a3a'); g.poly([12, by - 62, 20, by - 59, 12, by - 56], '#3a5ad0'); g.line(80, by - 49, 80, by - 62, 0.8, '#5a4a3a'); g.poly([80, by - 62, 88, by - 59, 80, by - 56], '#c83a3a'); }
    }
  }
  if (p < 8 && p >= 1) { // échafaudages
    for (const x of [6, 86]) { g.line(x, by - 2, x, by - 12 - wh - (p >= 5 ? 20 : 0), 1, '#8a6a44'); }
    g.line(6, by - 22, 86, by - 22, 0.8, '#8a6a44');
  }
  if (p === 0) for (let k = 0; k < 5; k++) g.box(14 + k * 14, by - 14, 8, 4, '#c8c0a8', 'h');
  return g.canvas();
}
/** Cathédrale (chantier 4 × 4 cases, 80 × 100) : p = 0 à 8, des fondations à la façade, ses tours, sa rosace et ses cloches. */
export function cathedraleSprite(p: number): HTMLCanvasElement {
  const g = new Spr(80, 100), by = 97, cx = 40;
  g.shadow(cx + 8, by, 36, 8, 0.4);
  g.box(6, by - 8, 68, 8, '#8a8476', 'h');
  const h = Math.min(1, p / 4) * 40;
  if (p >= 1) { g.box(12, by - 8 - h, 56, h, '#d8d0b8', 'h'); for (let y = by - 12; y > by - 8 - h; y -= 5) g.line(12, y, 68, y, 0.5, '#a8a090'); }
  if (p >= 3) for (const x of [18, 30, 46, 58]) g.box(x, by - 8 - h, 4, h, '#c8c0a8');
  if (p >= 4) { g.ell(cx, by - 26, 9, 12, '#2a1a10'); g.box(cx - 9, by - 26, 18, 18, '#2a1a10'); }
  if (p >= 5) { g.poly([12, by - 48, cx, by - 68, 68, by - 48], '#7a6e5c'); for (const x of [2, 62]) { g.box(x, by - 72, 16, 72, '#d0c8b0', 'cyl'); for (let y = by - 66; y < by; y += 6) g.line(x, y, x + 16, y, 0.5, '#a8a090'); g.box(x + 5, by - 60, 6, 10, '#2a1a10'); } }
  if (p >= 6) { g.ell(cx, by - 46, 8, 8, '#3a3e44'); const c = ['#3a5ad0', '#c83a3a', '#e8c040', '#3aa060']; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.ell(cx + Math.cos(a) * 4.5, by - 46 + Math.sin(a) * 4.5, 2, 2, c[k % 4]); } g.ell(cx, by - 46, 2, 2, '#e8c040'); }
  if (p >= 7) for (const x of [2, 62]) { g.poly([x, by - 72, x + 8, by - 92, x + 16, by - 72], '#7a6e5c'); g.line(x + 8, by - 92, x + 8, by - 97, 1, '#c8962e'); }
  if (p >= 8) for (const x of [10, 70]) { g.poly([x - 3, by - 57, x - 2, by - 61, x + 2, by - 61, x + 3, by - 57], '#c8962e'); }
  if (p < 8) { for (const x of [0, 78]) g.line(x, by, x, by - 70, 1.4, '#8a6038'); for (const y of [by - 24, by - 46, by - 66]) g.line(0, y, 78, y, 1, '#a07a48'); }
  return g.canvas();
}
/** Arbre de transmission (une case, 16 × 16, à plat) : axe de bois sur paliers vers ses voisins ; frame = rotation. */
export function axleSprite(mask: number, turning: boolean, frame: number): HTMLCanvasElement {
  const g = new Spr(16, 16), arm = (k: number) => (mask >> k) & 1;
  const horiz = arm(0) || arm(2), vert = arm(1) || arm(3);
  const rod = (x0: number, y0: number, x1: number, y1: number) => { g.line(x0, y0 + 1, x1, y1 + 1, 3, '#3a2814'); g.line(x0, y0, x1, y1, 2.4, '#8a6038'); };
  if (horiz) rod(arm(2) ? 0 : 7.5, 7.5, arm(0) ? 16 : 7.5, 7.5);
  if (vert) rod(7.5, arm(3) ? 0 : 7.5, 7.5, arm(1) ? 16 : 7.5);
  for (let k = 0; k < 3; k++) { const o = ((k * 6 + (turning ? frame * 2 : 0)) % 16); if (horiz) g.line(o, 6.5, o, 8.5, 0.8, '#5a3e22'); if (vert) g.line(6.5, o, 8.5, o, 0.8, '#5a3e22'); }
  if (horiz && vert) { g.ell(7.5, 7.5, 3.4, 3.4, '#5a5e64'); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + (turning ? frame * 0.5 : 0); g.dot(7.5 + Math.cos(a) * 3.6, 7.5 + Math.sin(a) * 3.6, '#a8b0b8'); } }
  for (const [x, y] of [[3, 7.5], [12, 7.5]] as [number, number][]) if (horiz) g.box(x - 1.2, y - 2.6, 2.4, 2, '#4a4e54');
  return g.canvas(false);
}
/** Ballon du chef (âge de la vapeur), 30 × 50 : enveloppe rayée, cordes, nacelle d'osier (le chef se tient dedans). */
export function balloonSprite(frame: number): HTMLCanvasElement {
  // 30 × 56 : enveloppe en haut (mi-hauteur 13), bouche du ballon vers 28, cordes jusqu'à la nacelle (45 à 53) ; le chef se tient entre les deux
  const g = new Spr(30, 56), cx = 15;
  g.ell(cx, 13, 12, 13, '#c84a3a', true);
  for (let k = -2; k <= 2; k++) g.line(cx + k * 4.4, 2 + Math.abs(k), cx + k * 2.4, 25, 2, k % 2 ? '#f0e0c0' : '#c84a3a');
  g.ell(cx - 4, 7, 3, 3, '#ffffff', false, 0.25);
  g.poly([cx - 6, 24, cx + 6, 24, cx + 3, 28, cx - 3, 28], '#8a3a2a');
  for (const x of [-6, 6]) g.line(cx + x * 0.5, 28, cx + x * 1.2, 46, 0.6, '#5a3e22');
  if (frame) { g.ell(cx, 30, 1.4, 1.8, '#ffd060'); g.dot(cx, 29, '#fff0a0'); }
  g.box(cx - 7, 45, 14, 8, '#a07a48', 'h'); for (let y = 47; y < 53; y += 2) g.line(cx - 7, y, cx + 7, y, 0.5, '#6a4a28'); for (let x = cx - 5; x <= cx + 5; x += 3) g.line(x, 45, x, 53, 0.5, '#7a5634');
  g.box(cx - 7.5, 44.5, 15, 1.4, '#6a4a28');
  return g.canvas();
}
/** Tuyau de vapeur (16 × 16) : conduites de fonte vers les voisins (masque est, sud, ouest, nord), brides aux joints ; il fuit un peu sous pression. */
export function pipeSprite(mask: number, on: boolean, frame: number): HTMLCanvasElement {
  const g = new Spr(16, 16), arm = (k: number) => (mask >> k) & 1;
  const horiz = arm(0) || arm(2), vert = arm(1) || arm(3);
  const tube = (x0: number, y0: number, x1: number, y1: number) => { g.line(x0, y0 + 1, x1, y1 + 1, 4, '#22282e'); g.line(x0, y0, x1, y1, 3.4, '#5a6a72'); g.line(x0, y0 - 0.8, x1, y1 - 0.8, 0.8, '#9aacb6'); };
  if (horiz) tube(arm(2) ? 0 : 7.5, 7.5, arm(0) ? 16 : 7.5, 7.5);
  if (vert) tube(7.5, arm(3) ? 0 : 7.5, 7.5, arm(1) ? 16 : 7.5);
  if (horiz) for (const x of [2, 13]) if (arm(x < 8 ? 2 : 0)) g.box(x - 0.8, 4.6, 1.6, 6, '#3a464e');
  if (vert) for (const y of [2, 13]) if (arm(y < 8 ? 3 : 1)) g.box(4.6, y - 0.8, 6, 1.6, '#3a464e');
  if (horiz && vert) { g.ell(7.5, 7.5, 3, 3, '#4a5a62', true); g.dot(7.5, 7.5, '#a8b8c0'); }
  if (on && frame) { g.dot(9.5, 4.5, '#f0f4f6', 1, 0.7); g.dot(10.5, 3.5, '#f0f4f6', 1, 0.5); }
  return g.canvas(false);
}
/**
 * Voie ferrée (16 × 16) : ballast, traverses et deux rails vers chaque voisin relié (masque sur 8 directions : est, sud-est,
 * sud, sud-ouest, ouest, nord-ouest, nord, nord-est ; les diagonales vont jusqu'aux coins). v : 0 sur la terre, 1 sur un remblai, 2 dans une percée (le ballast change de teinte ;
 * le sol, lui, est déjà peint).
 */
export function railSprite(mask: number, v: number, o8 = -1): HTMLCanvasElement {
  // 24 × 24 centré sur la case : les diagonales débordent jusqu'au centre du coin, pour se raccorder sans trou
  const g = new Spr(24, 24), c = 11.5;
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const arms = dirs.filter((_, k) => (mask >> k) & 1);
  if (!arms.length) arms.push([1, 0], [-1, 0]);
  const end = ([dx, dy]: number[]) => dx && dy ? [c + dx * 8.6, c + dy * 8.6] : [c + dx * 8.6, c + dy * 8.6];
  for (const a of arms) { const [x, y] = end(a); g.line(c, c, x, y, 6, v === 2 ? '#4a4038' : '#6e665a'); }
  for (const a of arms) {
    const [x, y] = end(a), L = Math.hypot(x - c, y - c), nx = -(y - c) / L, ny = (x - c) / L;
    for (let t = 1.5; t < L; t += 2.6) { const px = c + (x - c) * t / L, py = c + (y - c) * t / L; g.line(px - nx * 3.2, py - ny * 3.2, px + nx * 3.2, py + ny * 3.2, 1.2, '#6a4626'); }
  }
  for (const a of arms) { const [x, y] = end(a), L = Math.hypot(x - c, y - c), nx = -(y - c) / L, ny = (x - c) / L; for (const o of [-1.8, 1.8]) g.line(c + nx * o, c + ny * o, x + nx * o, y + ny * o, 0.9, '#b0b8c0'); }
  if (o8 >= 0) { // sens unique : une flèche blanche bien visible entre les rails, dans le sens de la marche
    const a = o8 * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
    const tip = [c + ux * 3.6, c + uy * 3.6], l = [c - ux * 2 + px * 3, c - uy * 2 + py * 3], r = [c - ux * 2 - px * 3, c - uy * 2 - py * 3], m = [c - ux * 0.6, c - uy * 0.6];
    g.poly([tip[0], tip[1], l[0], l[1], m[0], m[1], r[0], r[1]], '#f4f0e0');
  }
  return g.canvas(false);
}
/** Chantier de terrassement (16 × 24) : pieux et pierres sur l'eau (remblai), ou étais, pic et gravats dans la roche (percée). */
export function terraSprite(water: boolean): HTMLCanvasElement {
  const g = new Spr(16, 24), by = 22;
  if (water) {
    for (const x of [3, 8, 13]) g.box(x - 1, by - 9, 2, 9, '#6a4a2a', 'cyl');
    g.line(1, by - 7, 15, by - 7, 1, '#8a6a44'); g.ell(8, by - 2, 5, 2, '#8e8a80', true); g.ell(5, by - 3, 2.2, 1.2, '#a29d92');
  } else {
    g.ell(8, by - 2, 6, 2.6, '#2a2620'); g.line(3, by - 1, 3, by - 11, 1.4, '#7a5230'); g.line(13, by - 1, 13, by - 11, 1.4, '#7a5230'); g.line(2, by - 11, 14, by - 11, 1.6, '#8a6038');
    g.ell(11, by - 2, 2.4, 1.4, '#8a8070', true); g.ell(5, by - 1.5, 1.8, 1, '#7a7062'); g.line(7, by - 6, 10, by - 3, 0.8, '#5a5e64'); g.line(6.4, by - 6.8, 8, by - 5.6, 1.2, '#8a8e94');
  }
  return g.canvas();
}
/**
 * Véhicules du chemin de fer, vus de trois quarts comme les bâtiments (30 × 30, centre de la voie en 15, 17), dans l'une
* des 8 directions (0 = est, puis dans le sens des aiguilles d'une montre) : le corps est un pavé posé sur la voie,
 * les faces tournées vers nous sont dessinées en dessous du toit. Locomotives : 'loco1' (à vapeur), 'loco2' (compound) ;
 * 'wagon' : un tombereau, chargé ou vide.
 */
export function railCarSprite(kind: string, dir: number, loaded: boolean, frame: number): HTMLCanvasElement {
  const g = new Spr(30, 30), cx = 15, cy = 17, a = dir * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  const P = (l: number, w: number, z: number) => [cx + ux * l + vx * w, cy + uy * l + vy * w - z];
  /** Pavé de l0 à l1 (le long de la voie), demi-largeur hw, de la hauteur z0 à z1. */
  const block = (l0: number, l1: number, hw: number, z0: number, z1: number, top: string, side: string) => {
    const base = [[l1, -hw], [l1, hw], [l0, hw], [l0, -hw]];
    for (let k = 0; k < 4; k++) {
      const [la, wa] = base[k], [lb, wb] = base[(k + 1) % 4];
      const ml = (la + lb) / 2, mw = (wa + wb) / 2, ny = uy * ml + vy * mw; // la face regarde vers le sud ?
      if (ny <= 0.01) continue;
      const nx = ux * ml + vx * mw, sh = nx < 0 ? 1 : 0.82; // lumière du nord-ouest
      g.poly([...P(la, wa, z0), ...P(lb, wb, z0), ...P(lb, wb, z1), ...P(la, wa, z1)], sh === 1 ? side : shadeHex(side, 0.82), false);
    }
    g.poly(base.flatMap(([l, w]) => P(l, w, z1)), top, false);
  };
  g.shadow(cx, cy + 1, 9, 5, 0.3);
  // châssis sombre et roues (on voit les roues du côté sud)
  block(-6.5, 6.5, 3.4, 0, 2, '#1e1e22', '#1e1e22');
  for (const l of [-4.5, 0, 4.5]) for (const w of [-3.4, 3.4]) { const [x, y] = P(l, w, 1.2); if (uy * 0 + vy * w > 0 || Math.abs(vy) < 0.3) g.dot(x, y, kind === 'wagon' ? '#4a4e54' : '#b8402e', 1.1); }
  if (kind === 'wagon') {
    block(-6, 6, 3.6, 2, 6, '#8a6440', '#6a4a2c');
    g.poly([...P(5, -2.6, 6), ...P(5, 2.6, 6), ...P(-5, 2.6, 6), ...P(-5, -2.6, 6)], loaded ? '#5a4a3a' : '#2a1e14', false);
    if (loaded) { const [x, y] = P(0, 0, 7); g.ell(x, y, 4.2, 2.6, '#7a7068', true); const [x2, y2] = P(-2, 1, 7.5); g.ell(x2, y2, 2, 1.2, '#a08a64'); }
    for (const l of [-3, 0, 3]) { const [x0, y0] = P(l, -3.6, 6), [x1, y1] = P(l, 3.6, 6); g.line(x0, y0, x1, y1, 0.5, '#4a3420'); }
    return g.canvas();
  }
  if (kind === 'loco3' || kind === 'loco4') { // diesel (orange) et électrique (bleue, pantographe) : caisse longue, bande claire
    const el = kind === 'loco4', col = el ? '#4a7ac0' : '#d08a34', sd = el ? '#2e5490' : '#a0621e';
    block(-6.8, 6.8, 3.5, 2, 7.4, col, sd); block(1.5, 5.6, 3.1, 7.4, 9.6, shadeHex(col, 0.92), sd);
    for (const w of [-3.5, 3.5]) { const [x0, y0] = P(-6.8, w, 4.2), [x1, y1] = P(6.8, w, 4.2); if (vy * w > 0 || Math.abs(vy) < 0.3) g.line(x0, y0, x1, y1, 1, '#f4ece0'); }
    { const [x0, y0] = P(5.6, -2.4, 8.4), [x1, y1] = P(5.6, 2.4, 8.4); g.line(x0, y0, x1, y1, 1.3, uy < -0.3 ? shadeHex(col, 0.8) : '#bfe0f0'); }
    if (el) { const [a0, b0] = P(-4.5, 0, 7.6), [a1, b1] = P(-2.5, 0, 12), [a2, b2] = P(-0.6, 0, 7.6), [c0, d0] = P(-2.5, -3, 12), [c1, d1] = P(-2.5, 3, 12); g.line(a0, b0, a1, b1, 0.7, '#3a424c'); g.line(a2, b2, a1, b1, 0.7, '#3a424c'); g.line(c0, d0, c1, d1, 0.9, '#8a949e'); if (frame) g.dot(a1, b1 - 1, '#e8f8ff', 1.5); }
    else { for (const l of [-5, -3.2, -1.4]) { const [x0, y0] = P(l, -2, 7.6), [x1, y1] = P(l, 2, 7.6); g.line(x0, y0, x1, y1, 0.7, '#6a4018'); } if (frame) { const [x, y] = P(-0.4, 0, 9); g.ell(x, y - 1, 1.6, 1.1, '#7a766e', false, 0); g.ell(x - ux * 2, y - 3, 2, 1.4, '#9a968e', false, 0); } }
    return g.canvas();
  }
  if (kind === 'loco5') { // atomique : un fuseau blanc qui flotte au-dessus des rails
    block(-6.8, 4.6, 3.5, 2.6, 7.6, '#e8f0f4', '#b8c8d0'); block(4.6, 7.4, 2.4, 2.6, 5.6, '#d0dce2', '#a0b4be'); block(-2, 4, 2.4, 7.6, 9.2, '#3a5a70', '#2a4458');
    for (const w of [-3.5, 3.5]) { const [x0, y0] = P(-6.8, w, 4.4), [x1, y1] = P(5, w, 4.4); if (vy * w > 0 || Math.abs(vy) < 0.3) g.line(x0, y0, x1, y1, 1.1, '#4aa8a0'); const [x2, y2] = P(-6, w, 0.6), [x3, y3] = P(6, w, 0.6); g.line(x2, y2, x3, y3, 1, frame ? '#a0f4ff' : '#50c0e0'); }
    { const [x, y] = P(-4.6, 0, 7.8); g.ell(x, y, 1.8, 1.4, '#e8c030'); g.dot(x, y, '#1c1a1c'); } return g.canvas();
  }
  const boiler = kind === 'loco2' ? '#2e6048' : '#2e3238', boilerSide = kind === 'loco2' ? '#1e4232' : '#1c1e22';
  // chaudière couchée vers l'avant, cabine à l'arrière, cheminée à l'avant
  block(-1, 6.5, 2.6, 2, 6.5, boiler, boilerSide);
  { const [x0, y0] = P(-1, -0.6, 6.6), [x1, y1] = P(6.3, -0.6, 6.6); g.line(x0, y0, x1, y1, 0.7, kind === 'loco2' ? '#5a9a78' : '#5a606a'); }
  if (kind === 'loco2') for (const l of [1.5, 4]) { const [x0, y0] = P(l, -2.6, 6.6), [x1, y1] = P(l, 2.6, 6.6); g.line(x0, y0, x1, y1, 0.6, '#d8b050'); }
  block(-6.5, -1, 3.4, 2, 9, '#4a4e56', kind === 'loco2' ? '#2a4a38' : '#2a2e34');
  { const [x, y] = P(-6.5, 0, 9.2); const [x2, y2] = P(-1, 0, 9.2); g.line(x, y, x2, y2, 1.6, '#5a5e66'); }
  { const [wx, wy] = P(-3.8, 3.4 * Math.sign(vy || 1), 6); g.box(wx - 1, wy - 1, 2, 1.6, '#f0d070'); }
  const [sx, sy] = P(4.8, 0, 6.5); g.box(sx - 1.1, sy - 4, 2.2, 4, '#141416'); g.ell(sx, sy - 4, 1.6, 0.9, '#3a3a3a');
  if (kind === 'loco2') { const [dx2, dy2] = P(1.8, 0, 6.6); g.ell(dx2, dy2 - 0.8, 1.2, 1, '#d8b050'); }
  { const [fx0, fy0] = P(6.6, -3, 2), [fx1, fy1] = P(6.6, 3, 2); g.line(fx0, fy0, fx1, fy1, 1, '#b8402e'); }
  if (frame) for (let k = 0; k < 3; k++) g.ell(sx - ux * k * 2, sy - 6 - k * 2.4, 1.6 + k * 0.6, 1.2 + k * 0.4, k % 2 ? '#c8c8c8' : '#e8e8e8', false, 0);
  return g.canvas();
}
/** (ancien) Train (34 × 12, vu de dessus, vers la droite) : locomotive noire à cheminée et un wagon chargé. */
export function trainSprite(frame: number, loaded: boolean): HTMLCanvasElement {
  const g = new Spr(34, 12);
  g.box(1, 3, 13, 6, '#6a4a2a', 'h'); g.box(1, 3, 13, 1, '#8a6a44'); if (loaded) { g.box(2, 4, 5, 4, '#a08060', 'h'); g.box(8, 4, 5, 4, '#7a8a96', 'h'); }
  g.line(14, 6, 16, 6, 1, '#2a2420');
  g.box(16, 2.5, 12, 7, '#2a2e34', 'cyl'); g.box(24, 2, 5, 8, '#3a3e44'); g.ell(29.5, 6, 2, 3, '#a83a2a');
  g.ell(19, 6, 1.6, 1.6, '#1a1a1a'); if (frame) g.ell(19, 6, 2.6, 2.6, '#d8d8d8', false, 0);
  return g.canvas();
}
/** Gare monumentale (chantier 6 × 6 cases, 124 × 150) : p = 0 à 8, des quais et des rails à la verrière, la façade à horloge et la locomotive. */
export function gareSprite(p: number): HTMLCanvasElement {
  const g = new Spr(124, 150), by = 147, X0 = 12, XR = 104, D = 14, cx = (X0 + XR) / 2;
  g.shadow(cx + 12, by, 56, 10, 0.4);
  // dalle de quais
  sideWall(g, XR, by, by - 6, D, '#8a8478'); g.box(X0, by - 6, XR - X0, 6, '#8a8478', 'h');
  g.poly([X0, by - 6, XR, by - 6, XR + D, by - 6 - D * 0.55, X0 + D, by - 6 - D * 0.55], '#a8a296', false);
  // rails : trois voies qui sortent vers l'avant
  if (p >= 1) for (const x of [32, 58, 84]) { for (let y = by - 12; y < by - 1; y += 2) g.line(x - 5, y, x + 5, y, 1, '#6a4a2a'); g.line(x - 3, by - 13, x - 3, by - 1, 0.8, '#a8b0b8'); g.line(x + 3, by - 13, x + 3, by - 1, 0.8, '#a8b0b8'); }
  // colonnes de fonte
  const ch = Math.min(1, Math.max(0, (p - 1) / 2)) * 40;
  if (p >= 2) for (const x of [X0 + 2, 45, 71, XR - 4]) g.box(x, by - 6 - ch, 3, ch, '#3a4a52', 'cyl');
  // fermes en arc et verrière en berceau
  const vt = by - 46, vh = 34;
  const half = (rx: number, ry: number, ox = 0, oy = 0) => { const pts: number[] = []; for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; pts.push(cx + ox - Math.cos(a) * rx, vt + oy - Math.sin(a) * ry); } return pts; };
  if (p >= 4) { // fermes de fonte : l'arc du fond, puis le berceau (verré à partir de 5) qui relie le fond à l'avant
    const R = cx - X0 + 2, bk = half(R, vh, D, -D * 0.55);
    if (p >= 5) { const fr = half(R, vh); const band: number[] = [...fr]; for (let k = bk.length - 2; k >= 0; k -= 2) band.push(bk[k], bk[k + 1]); g.poly(band, '#7aa8bc', false); for (let k = 2; k < fr.length - 2; k += 4) g.line(fr[k], fr[k + 1], bk[k], bk[k + 1], 0.6, '#4a6a7a'); }
    for (let k = 0; k < bk.length - 2; k += 2) g.line(bk[k], bk[k + 1], bk[k + 2], bk[k + 3], 1, '#3a4a52');
  }

  if (p >= 5) { g.poly(half(cx - X0 + 2, vh), '#9ac4d4'); for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; g.line(cx - Math.cos(a) * (cx - X0 + 2), vt - Math.sin(a) * vh, cx - Math.cos(a) * (cx - X0 + 2), vt, 0.5, '#5a7a8a'); } }
  // façade : pignon de briques et pierre, grande baie en éventail
  if (p >= 6) {
    g.box(X0 - 2, by - 46, XR - X0 + 4, 40, '#b05a3a', 'h'); for (let y = by - 43; y < by - 6; y += 3) g.line(X0 - 2, y, XR + 2, y, 0.5, '#7a3a24');
    for (const x of [32, 58, 84]) { g.box(x - 8, by - 30, 16, 24, '#1a1410'); g.ell(x, by - 30, 8, 6, '#1a1410'); }
    g.poly(half(cx - X0 + 2, vh), '#c8c0a8'); g.poly(half(cx - X0 - 4, vh - 5), '#3a5a6a');
    for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8; g.line(cx, vt, cx - Math.cos(a) * (cx - X0 - 4), vt - Math.sin(a) * (vh - 5), 0.8, '#c8c0a8'); }
    g.box(X0 - 4, vt - 1, XR - X0 + 8, 3, '#d8d0b8', 'h');
  }
  // tour de l'horloge
  if (p >= 7) {
    sideWall(g, 22, by - 6, by - 98, 8, '#c8c0a8'); g.box(4, by - 98, 18, 92, '#c8c0a8', 'h'); for (let y = by - 94; y < by - 6; y += 4) g.line(4, y, 22, y, 0.5, '#9a9282');
    g.ell(13, by - 84, 6, 6, '#f0e8d0'); g.ell(13, by - 84, 6, 6, '#2a2420', false, 0); g.line(13, by - 84, 13, by - 88, 0.8, '#2a2420'); g.line(13, by - 84, 16, by - 84, 0.8, '#2a2420');
    g.poly([2, by - 98, 13, by - 116, 24, by - 98], '#4a525a'); g.line(13, by - 116, 13, by - 122, 0.8, '#3a3e44');
  }
  // échafaudages tant que ce n'est pas fini
  if (p >= 1 && p < 8) for (let k = 0; k < 5; k++) { const x = X0 + 6 + k * 21; g.line(x, by - 6, x, by - 20 - p * 8, 1, '#8a6a44'); g.line(x - 6, by - 14 - p * 4, x + 6, by - 14 - p * 4, 1, '#8a6a44'); }
  // la locomotive sur la voie du milieu
  if (p >= 8) {
    g.box(50, by - 16, 16, 9, '#2a2e34', 'cyl'); g.box(60, by - 22, 7, 15, '#3a3e44'); g.box(52, by - 22, 3, 6, '#2a2e34');
    for (const x of [53, 58, 63]) { g.ell(x, by - 6, 2.6, 2.6, '#a83a2a'); g.dot(x, by - 6, '#2a2e34'); }
    for (let k = 0; k < 4; k++) g.ell(53 + k * 2, by - 26 - k * 5, 3 + k, 2.4 + k * 0.6, k % 2 ? '#d8d8d8' : '#f0f0f0', false, 0);
    for (const x of [X0 + 2, XR - 4]) { g.line(x, by - 46, x, by - 60, 0.8, '#3a3e44'); g.poly([x, by - 60, x + 8, by - 57, x, by - 54], '#c83a3a'); }
  }
  return g.canvas();
}
/** Champ irrigué (3 × 3 cases, 64 × 64) : sillons de blé et rigoles ; f = 1 quand il pousse (épis mûrs). */
function fieldSprite(f: number): HTMLCanvasElement {
  const g = new Spr(64, 64), by = 61;
  g.box(8, by - 49, 48, 48, '#6a5232', 'flat');
  for (let r = 0; r < 6; r++) { const y = by - 46 + r * 8; g.box(9, y, 46, 4, '#5a4428', 'h');
    for (let x = 11; x < 54; x += 3) { const h = f ? 6 : 3.5; g.line(x, y + 3, x + 0.4, y + 3 - h, 1, f ? '#c8a030' : '#6a8a3a'); if (f) g.dot(x + 0.4, y + 3 - h, '#e8c858'); } }
  for (const y of [by - 33, by - 17]) g.line(8, y, 56, y, 1.4, '#4a88b0');
  g.box(6, by - 50, 52, 1.4, '#8a6a44'); g.box(6, by - 2, 52, 1.4, '#8a6a44');
  for (const x of [6, 56]) g.line(x, by - 50, x, by - 1, 1.2, '#7a5634');
  return g.canvas();
}
/** Grand Aqueduc (chantier 5 × 2 cases, 96 × 62) : p = 0 à 8, des piles aux arches portant l'eau. */
export function aqueducSiteSprite(p: number): HTMLCanvasElement {
  const g = new Spr(96, 62), by = 59;
  g.shadow(54, by, 44, 6, 0.35);
  g.box(6, by - 6, 84, 6, '#6e685c', 'h');
  const piles = Math.min(6, Math.max(1, Math.ceil(p * 6 / 5)));
  for (let k = 0; k < piles; k++) { const x = 8 + k * 16, h = p >= 5 ? 40 : 14 + p * 5; g.box(x, by - 6 - h, 8, h, '#b05a3a', 'cyl'); for (let y = by - 8; y > by - 6 - h; y -= 3) g.line(x, y, x + 8, y, 0.5, '#7a3a24'); }
  if (p >= 6) for (let k = 0; k < 5; k++) { const x = 16 + k * 16; g.box(x, by - 46, 8, 10, '#b05a3a'); g.ell(x + 4, by - 36, 4.5, 6, '#1a1612'); }
  if (p >= 7) { g.box(6, by - 50, 84, 5, '#c4bcac', 'h'); g.box(8, by - 51, 80, 1.6, p >= 8 ? '#6ab8e0' : '#4a6a7a'); }
  if (p >= 8) for (let k = 0; k < 4; k++) g.dot(14 + k * 22, by - 51, '#e0f4ff', 1.3);
  if (p < 8) { for (const x of [4, 92]) g.line(x, by, x, by - 46, 1.4, '#8a6038'); g.line(4, by - 22, 92, by - 22, 1, '#a07a48'); g.line(4, by - 40, 92, by - 40, 1, '#a07a48'); }
  return g.canvas();
}
/** Canal (une case, 16 × 16, posé à plat) : rigole de pierre qui rejoint ses voisins (masque 4 bits est, sud, ouest, nord). */
export function canalSprite(mask: number, wet: boolean, frame: number): HTMLCanvasElement {
  const g = new Spr(16, 16), arm = (k: number) => (mask >> k) & 1;
  const inside = (x: number, y: number, r: number) => {
    if (Math.abs(x - 7.5) <= r && Math.abs(y - 7.5) <= r) return true;
    return (arm(0) && x > 7.5 && Math.abs(y - 7.5) <= r) || (arm(2) && x < 7.5 && Math.abs(y - 7.5) <= r) || (arm(1) && y > 7.5 && Math.abs(x - 7.5) <= r) || (arm(3) && y < 7.5 && Math.abs(x - 7.5) <= r);
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (inside(x, y, 2.6)) { const ripple = wet && ((x + y + frame * 2) % 6 === 0); g.set(x, y, hex(wet ? (ripple ? '#8ad0f0' : '#3a7aa8') : '#5a4a36'), 0.95 + 0.1 * hash(x, y, 21)); }
    else if (inside(x, y, 4.6)) g.set(x, y, hex('#9a948a'), 0.85 + 0.2 * hash(x, y, 22));
  }
  return g.canvas(false);
}
/** Remparts (3 × 3 tuiles, 64 × 64) : p = 0 à 8, des fondations à la muraille crénelée avec sa porte et ses tours. */
export function rempartsSprite(p: number): HTMLCanvasElement {
  const g = new Spr(CERCLE_W, CERCLE_W), cx = 32, by = 58;
  g.shadow(cx + 6, by, 30, 7, 0.35);
  g.box(2, by - 8, 60, 8, '#6e685c', 'h'); for (let k = 0; k < 10; k++) g.line(2 + k * 6, by - 8, 2 + k * 6, by, 0.5, '#4e4a42');
  const h = Math.min(1, p / 5) * 22;
  if (p >= 1) { g.box(4, by - 8 - h, 56, h, '#a8a090', 'h'); for (let y = by - 8 - h + 3; y < by - 8; y += 4) g.line(4, y, 60, y, 0.5, '#7a7468'); }
  if (p >= 5) { for (let x = 4; x < 60; x += 6) g.box(x, by - 34, 3.6, 4, '#b8b0a0'); }
  if (p >= 6) { for (const x of [2, 50]) { g.box(x, by - 42, 12, 42, '#9a9284', 'cyl'); for (let k = 0; k < 3; k++) g.box(x + k * 4.5, by - 46, 3, 4, '#b0a898'); g.box(x + 4, by - 32, 3, 5, '#1a1612'); } }
  if (p >= 7) { g.ell(cx, by - 8, 8, 12, '#1a1612'); g.box(cx - 8, by - 8, 16, 8, '#5a3e22'); for (let k = 0; k < 3; k++) g.line(cx - 7, by - 6 + k * 2.5, cx + 7, by - 6 + k * 2.5, 0.8, '#6a7078'); }
  if (p >= 8) { g.line(8, by - 46, 8, by - 56, 1, '#6a4626'); g.poly([8, by - 56, 16, by - 53, 8, by - 50], '#c83a2a'); g.line(56, by - 46, 56, by - 56, 1, '#6a4626'); g.poly([56, by - 56, 64, by - 53, 56, by - 50], '#c83a2a'); }
  if (p < 8) { for (const x of [3, 61]) g.line(x, by, x, by - 36, 1.4, '#8a6038'); g.line(3, by - 18, 61, by - 18, 1, '#a07a48'); g.line(3, by - 30, 61, by - 30, 1, '#a07a48'); }
  return g.canvas();
}
/** Grande Forge (3 × 3 tuiles, 64 × 64) : p = 0 à 8, des fondations à la forge qui fume. */
export function grandeForgeSprite(p: number): HTMLCanvasElement {
  const g = new Spr(CERCLE_W, CERCLE_W), cx = 32, by = 58;
  g.shadow(cx + 6, by, 28, 7, 0.35);
  g.box(6, by - 14, 52, 14, '#6a6458', 'h'); // fondations
  for (let k = 0; k < 7; k++) g.line(6 + k * 8, by - 14, 6 + k * 8, by, 0.6, '#4a4640');
  if (p >= 2) { const h = Math.min(1, (p - 1) / 3) * 18; g.box(8, by - 14 - h, 48, h, '#8a5a3a'); for (let y = by - 14 - h; y < by - 14; y += 4) g.line(8, y, 56, y, 0.5, '#5a3a22'); }
  if (p >= 5) { thatch(g, [4, by - 31, cx, by - 46, 60, by - 31], '#c8a456'); g.box(26, by - 24, 12, 10, '#1a0c06'); g.ell(32, by - 17, 5, 3, '#e07020'); }
  if (p >= 6) { g.box(44, by - 54, 8, 22, '#7a4a2e', 'cyl'); g.ell(48, by - 54, 4, 1.5, '#2a1a10'); }
  if (p >= 8) { g.ell(32, by - 18, 4, 2.4, '#ffb040'); for (let k = 0; k < 3; k++) g.ell(48 + k * 2, by - 58 - k * 4, 3 + k, 2 + k * 0.6, '#9a948a', false, 0); g.box(12, by - 8, 6, 5, '#c08a3a'); }
  if (p < 8) { for (const x of [4, 60]) g.line(x, by, x, by - 34, 1.4, '#8a6038'); g.line(4, by - 24, 60, by - 24, 1, '#a07a48'); g.line(4, by - 34, 60, by - 34, 1, '#a07a48'); } // échafaudage
  return g.canvas();
}

// ---------------------------------------------------------------------------------------------- village et ruines
/** Hutte d'habitation (2 × 2 cases, 44 × 48) et maisons (3 × 3, 64 × 64). Pied 2 px au-dessus du bas. */
export function houseSprite(t: 'hutte' | 'maison', look: number, frame: number): HTMLCanvasElement {
  if (t === 'hutte') {
    const g = new Spr(44, 48), cx = 22, by = 45;
    g.shadow(cx + 5, by, 18, 5, 0.35);
    g.ell(cx, by - 9, 16, 11, '#8a6a3e');
    for (let y = by - 18; y < by - 1; y += 2) for (let x = cx - 15; x < cx + 16; x += 3) g.line(x, y, x + 2, y + 1, 0.8, (x + y) % 2 ? '#a8865a' : '#6a4e2c');
    thatch(g, [cx - 19, by - 15, cx, by - 38, cx + 19, by - 15], '#c8a456');
    g.box(cx - 4, by - 11, 8, 10, '#2a1a10'); g.line(cx - 5, by - 11, cx + 5, by - 11, 1, '#6a4626');
    g.ell(cx + 12, by - 3, 3, 2.2, '#9a7848', true); logs(g, cx - 12, by - 1, 2);
    for (let k = 0; k < 3; k++) g.ell(cx + 3 + (k % 2), by - 40 - k * 3 - (frame ? 1 : 0), 1.5 + k * 0.6, 1.2 + k * 0.4, '#b4aea6', false, 0);
    return g.canvas();
  }
  const g = new Spr(64, 64), by = 61, stone = look >= 2;
  // vue de trois quarts : façade, mur de côté dans l'ombre (à droite), pan de toit de côté — les maisons ont du volume
  const X0 = 3, FW = 46, D = 11, cx = X0 + FW / 2, XR = X0 + FW; // façade de X0 à XR, profondeur D (vers le haut-droite)
  const shade = (col: string, k: number) => { const c = hex(col); return '#' + c.map(v => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join(''); };
  const side = (y0: number, col: string) => { g.poly([XR, by, XR + D, by - D * 0.55, XR + D, y0 - D * 0.55, XR, y0], col, false); for (let y = y0 + 4; y < by; y += 4) g.line(XR, y, XR + D, y - D * 0.55, 0.5, shade(col, 0.8)); };
  /** Toit à pignon sur la façade : triangle de face, et pan de côté qui file vers l'arrière. */
  const gable = (eave: number, apex: number, over: number, col: string, rows = true) => {
    g.poly([XR + over, eave, cx, apex, cx + D, apex - D * 0.55, XR + over + D, eave - D * 0.55], shade(col, 0.82), false);
    if (rows) for (let t = 0.12; t < 1; t += 0.14) { const ax = XR + over + (cx - XR - over) * t, ay = eave + (apex - eave) * t; g.line(ax, ay, ax + D, ay - D * 0.55, 0.6, shade(col, 0.62)); }
    g.line(cx, apex, cx + D, apex - D * 0.55, 1.2, shade(col, 1.15)); // faîtage
    g.poly([X0 - over, eave, cx, apex, XR + over, eave], col);
    if (rows) for (let y = apex + 4; y < eave; y += 3) { const t = (y - apex) / (eave - apex); g.line(cx - (cx - X0 + over) * t + 1, y, cx + (XR + over - cx) * t - 1, y, 0.7, shade(col, 0.7)); }
    g.line(X0 - over, eave, XR + over, eave, 1, shade(col, 0.55));
  };
  g.shadow(cx + 12, by, 30, 7, 0.38);
  if (look >= 7) {
    // immeuble ouvrier : quatre étages de briques, balcons de fonte, toit mansardé de tôle, cheminées qui fument
    side(by - 48, '#a85a3a');
    g.box(X0, by - 48, FW, 48, '#a85a3a', 'h'); for (let y = by - 45; y < by; y += 3) g.line(X0, y, XR, y, 0.5, '#6a3420');
    for (let k = 0; k < 4; k++) g.box(X0 + 3 + k * 11, by - 10, 7, 10, '#2a1a10');
    for (let r = 0; r < 3; r++) { const y = by - 22 - r * 12; g.line(X0 + 1, y + 9, XR - 1, y + 9, 0.8, '#2a2e34'); for (let k = 0; k < 4; k++) { const x = X0 + 4 + k * 11; g.box(x, y, 6, 8, '#3a4a5a'); g.line(x + 3, y, x + 3, y + 8, 0.5, '#d8c8b0'); if (frame && (k + r) % 3 === 0) g.box(x + 1, y + 1, 4, 3, '#f0d060'); for (let q = 0; q < 4; q++) g.dot(x - 1 + q * 2.4, y + 8, '#2a2e34'); } }
    g.box(X0 - 1, by - 49, FW + 2, 2, '#c8b8a0');
    g.poly([X0 - 2, by - 48, X0 + 4, by - 58, XR - 4, by - 58, XR + 2, by - 48], '#5a646e'); g.poly([XR + 2, by - 48, XR - 4, by - 58, XR - 4 + D, by - 58 - D * 0.55, XR + 2 + D, by - 48 - D * 0.55], '#48525a', false);
    for (let k = 0; k < 3; k++) { const x = X0 + 8 + k * 14; g.box(x, by - 57, 5, 5, '#a85a3a'); g.box(x + 1, by - 56, 3, 3, '#3a4a5a'); }
    for (const x of [X0 + 3, XR - 7]) { g.box(x, by - 63, 4, 6, '#8a4a30'); if (frame) g.ell(x + 2, by - 64, 2, 1.4, '#b4aea6', false, 0); }
    return g.canvas();
  }
  if (look >= 6) {
    // hôtel particulier : façade de pierre sculptée, arcades au rez-de-chaussée, grandes fenêtres, toit d'ardoise à lucarnes
    side(by - 46, '#d8d0b8');
    g.box(X0, by - 46, FW, 46, '#d8d0b8', 'h');
    for (let k = 0; k < 4; k++) { const x = X0 + 3 + k * 11; g.box(x, by - 14, 8, 14, '#3a2a1a'); g.poly([x, by - 14, x + 4, by - 18, x + 8, by - 14], '#d8d0b8'); g.ell(x + 4, by - 14, 4, 3, '#3a2a1a'); }
    g.box(X0 - 1, by - 20, FW + 2, 2, '#b8b09c'); g.line(XR + 1, by - 20, XR + D, by - 20 - D * 0.55, 1.6, '#a8a08c');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const x = X0 + 4 + k * 11, y = by - 38 + r * 12; g.box(x, y, 6, 9, '#3a4a5a'); g.line(x + 3, y, x + 3, y + 9, 0.5, '#c8c0a8'); g.line(x, y + 4, x + 6, y + 4, 0.5, '#c8c0a8'); g.box(x - 1, y - 1, 8, 1.2, '#b8b09c'); if (frame && (k + r) % 2) g.dot(x + 1.5, y + 2, '#f0c060'); }
    gable(by - 45, by - 62, 2, '#4a4e5a');
    for (const x of [X0 + 10, XR - 10]) { g.box(x - 3, by - 55, 6, 5, '#d8d0b8'); g.poly([x - 4, by - 55, x, by - 59, x + 4, by - 55], '#4a4e5a'); g.box(x - 1.6, by - 54, 3.2, 3, '#3a4a5a'); }
    return g.canvas();
  }
  if (look >= 5) {
    // maison à colombages : rez-de-chaussée de pierre, trois étages en encorbellement, pans de bois croisés, toit raide
    side(by - 53, '#b8ab90'); g.poly([XR, by, XR + D, by - D * 0.55, XR + D, by - 14 - D * 0.55, XR, by - 14], '#7a7466', false);
    g.box(X0 + 2, by - 14, FW - 4, 14, '#a8a090', 'h'); for (let k = 0; k < 3; k++) g.box(X0 + 6 + k * 14, by - 11, 7, 11, '#3a2414');
    for (let f2 = 0; f2 < 3; f2++) { const y0 = by - 14 - (f2 + 1) * 13, x0 = X0 + 1 - f2, w2 = FW - 2 + f2 * 2; g.box(x0, y0, w2, 13, '#e8dcc0', 'h'); for (let x = x0; x <= x0 + w2; x += 9) g.line(x, y0, x, y0 + 13, 1.4, '#4a3018'); g.line(x0, y0, x0 + w2, y0, 1.4, '#4a3018'); for (let x = x0; x < x0 + w2 - 9; x += 18) { g.line(x, y0, x + 9, y0 + 13, 1, '#4a3018'); g.line(x + 9, y0, x, y0 + 13, 1, '#4a3018'); } for (let x = x0 + 3; x < x0 + w2 - 3; x += 9) { g.box(x + 1, y0 + 4, 3, 5, '#2a1a10'); if (frame && (x + f2) % 2) g.dot(x + 2.5, y0 + 6, '#f0c060'); } }
    for (let k = 0; k < 3; k++) g.line(XR + 1, by - 27 - k * 13, XR + D, by - 27 - k * 13 - D * 0.55, 1, '#4a3018');
    gable(by - 53, 1, 3, '#7a4028');
    return g.canvas();
  }
  if (look >= 4) {
    // insula : immeuble de briques à trois étages, boutiques au rez-de-chaussée, toit de tuiles
    side(by - 44, '#8a4630');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) g.box(XR + 3 + k * 4, by - 38 + r * 14 - k * 2.2 - 3, 2.5, 6, '#2a1a10');
    g.box(X0, by - 44, FW, 44, '#b05a3a', 'h'); for (let y = by - 41; y < by; y += 3) { g.line(X0, y, XR, y, 0.5, '#7a3a24'); for (let x = X0 + ((y >> 1) % 2) * 3; x < XR; x += 6) g.dot(x, y + 1, '#7a3a24'); }
    for (const y of [by - 30, by - 16]) { g.box(X0 - 1, y, FW + 2, 2, '#c4bcac'); g.line(XR + 1, y, XR + D, y - D * 0.55, 1.6, '#a49c8c'); }
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const x = X0 + 4 + k * 8.5, y = by - 40 + r * 14; g.box(x, y, 4.5, 7, '#2a1a10'); g.line(x, y, x + 4.5, y, 0.6, '#d8d0c0'); if (frame && (k + r) % 2) g.dot(x + 2, y + 3, '#f0c060'); }
    for (let k = 0; k < 4; k++) { const x = X0 + 3 + k * 11; g.box(x, by - 12, 8, 12, '#3a2414'); g.box(x - 1, by - 14, 10, 2, k % 2 ? '#c83a2a' : '#e8c050'); }
    gable(by - 43, by - 60, 2, '#9a5636');
    return g.canvas();
  }
  if (look >= 3) {
    // maison de pierre : deux étages de moellons, toit de tuiles, cheminée
    side(by - 30, '#8a8476');
    g.box(XR + 4, by - 22, 3, 5, '#2a1a10');
    g.box(X0, by - 30, FW, 30, '#a8a090', 'h'); for (let y = by - 27; y < by; y += 4) for (let x = X0 + (y % 8 ? 0 : 4); x < XR; x += 8) { g.line(x, y - 4, x, y, 0.5, '#7a7468'); g.box(x + 1, y - 3, 6, 3, hash(x, y, 31) < 0.5 ? '#b4ac9c' : '#9c9484'); }
    for (let y = by - 27; y < by; y += 4) g.line(X0, y, XR, y, 0.5, '#7a7468');
    gable(by - 29, by - 55, 3, '#9a5636');
    g.box(XR - 4, by - 58, 6, 14, '#8a8274', 'cyl');
    g.box(cx - 5, by - 14, 10, 14, '#3a2414'); g.line(cx - 5, by - 7, cx + 5, by - 7, 0.6, '#6a7078');
    for (const x of [X0 + 5, X0 + 14, XR - 19, XR - 10]) { g.box(x, by - 25, 5, 6, '#2a1a10'); g.box(x, by - 12, 5, 6, '#2a1a10'); if (frame) { g.dot(x + 2, by - 23, '#f0c060'); g.dot(x + 2, by - 10, '#f0c060'); } }
    for (let k = 0; k < 3; k++) g.ell(XR - 1 + (k % 2), by - 60 - k * 4, 2 + k * 0.6, 1.5 + k * 0.4, '#b4aea6', false, 0);
    return g.canvas();
  }
  // maison de bois (chaume) ou maison de maître (socle de pierre, tuiles)
  const wallTop = by - (stone ? 26 : 22);
  side(wallTop, stone ? '#6a4a2e' : '#6a4a2c');
  if (stone) { g.poly([XR, by, XR + D, by - D * 0.55, XR + D, by - 10 - D * 0.55, XR, by - 10], '#6a665c', false); g.box(X0, by - 10, FW, 10, '#8a867a', 'h'); for (let k = 0; k < 8; k++) g.line(X0 + k * 6, by - 10, X0 + k * 6, by, 0.6, '#5e5a52'); }
  planks(g, X0 + 1, wallTop, FW - 2, stone ? 16 : 22, '#8a5e36');
  if (stone) { gable(by - 25, by - 52, 3, '#a8603a'); g.box(cx - 2, by - 56, 4, 6, '#c08a3a'); }
  else { g.poly([XR + 3, by - 21, cx, by - 50, cx + D, by - 50 - D * 0.55, XR + 3 + D, by - 21 - D * 0.55], '#9a7a3a', false); thatch(g, [X0 - 3, by - 21, cx, by - 50, XR + 3, by - 21], '#c8a456'); }
  g.box(cx - 5, by - 14, 10, 14, '#2a1a10'); g.box(X0 + 7, by - 18, 6, 5, '#3a2414'); g.box(XR - 13, by - 18, 6, 5, '#3a2414');
  if (frame) { g.dot(X0 + 10, by - 16, '#f0c060'); g.dot(XR - 10, by - 16, '#f0c060'); }
  for (let k = 0; k < 3; k++) g.ell(XR - 4 + (k % 2), by - 50 - k * 4, 2 + k * 0.6, 1.5 + k * 0.4, '#b4aea6', false, 0);
  return g.canvas();
}
/** Monument restauré d'une civilisation perdue (64 × 64). */
function monument(id: string): Spr {
  if ((WONDER_IDS as string[]).includes(id)) return wonderSpr(id as WonderId);
  if ((SOURCE_IDS as string[]).includes(id)) return sourceSpr(id as SourceId);
  const g = new Spr(64, 64), cx = 32, by = 61;
  g.shadow(cx + 6, by, 28, 7, 0.35);
  if (id === 'grotte') { // sanctuaire : butte rocheuse, entrée encadrée de piliers sculptés, peintures rouges
    g.ell(cx, by - 18, 28, 20, '#7a7466', true, 0.12); g.ell(cx - 6, by - 26, 14, 8, '#928b7c');
    g.ell(cx, by - 9, 10, 10, '#140e0a'); g.box(cx - 15, by - 26, 5, 26, '#a49c8a', 'cyl'); g.box(cx + 10, by - 26, 5, 26, '#a49c8a', 'cyl'); g.box(cx - 16, by - 29, 32, 4, '#b4ac9a');
    for (const [x, y] of [[-20, -20], [16, -24], [-8, -32], [20, -14]]) { g.line(cx + x, by + y, cx + x + 3, by + y - 2, 1.2, '#b84a2a'); g.dot(cx + x + 1, by + y + 2, '#c86a2a'); }
  } else if (id === 'campement') { // comptoir : entrepôt de pierre et bois, jarres
    g.box(8, by - 24, 48, 24, '#9a8a6a', 'h'); for (let k = 0; k < 5; k++) g.line(8, by - 24 + k * 5, 56, by - 24 + k * 5, 0.6, '#6a5a40');
    thatch(g, [4, by - 23, cx, by - 44, 60, by - 23], '#b89a50');
    g.box(cx - 6, by - 14, 12, 14, '#2a1a10');
    for (let k = 0; k < 4; k++) { g.ell(12 + k * 13 - (k > 1 ? 0 : 0), by - 4, 4, 5, '#b06a40', true); g.ell(12 + k * 13, by - 9, 2, 1, '#5a3020'); }
  } else if (id === 'source') { // thermes : bassin de pierre, colonnes, vapeur
    g.ell(cx, by - 10, 27, 10, '#8a867a'); g.ell(cx, by - 11, 23, 7.5, '#3a8aa0'); g.ell(cx - 6, by - 13, 8, 2.5, '#8ad0e0');
    for (const x of [8, 22, 42, 56]) { g.box(x - 2.5, by - 40, 5, 30, '#c8c0ae', 'cyl'); g.box(x - 4, by - 42, 8, 3, '#d8d0be'); }
    g.box(5, by - 45, 54, 4, '#d0c8b6'); g.poly([4, by - 45, cx, by - 56, 60, by - 45], '#bcb4a2');
    for (let k = 0; k < 4; k++) g.line(cx - 12 + k * 8, by - 16, cx - 14 + k * 8, by - 30, 1, '#e8f0f0');
  } else if (id === 'bosquet') { // jardin suspendu : terrasses de pierre et grands arbres
    for (let k = 0; k < 3; k++) { const w = 28 - k * 7, y = by - k * 10; g.box(cx - w, y - 9, w * 2, 9, '#9a9080', 'h'); g.line(cx - w, y - 9, cx + w, y - 9, 1.2, '#5a8a3a'); }
    for (const [x, y, r] of [[-16, -22, 7], [14, -22, 7], [0, -38, 10]] as [number, number, number][]) { g.line(cx + x, by + y + 4, cx + x, by + y - 2, 2.2, '#5a3e26'); g.ell(cx + x, by + y - r, r, r * 0.85, '#3e6a2e'); g.ell(cx + x - 2, by + y - r - 2, r * 0.6, r * 0.45, '#6a9a44'); }
    for (let k = 0; k < 6; k++) g.dot(cx - 20 + k * 8, by - 14 - (k % 3) * 9, '#e86a8a');
  } else if (id === 'gue') { // pont des géants : arches de pierre
    g.box(2, by - 34, 60, 8, '#a49c8a', 'h'); g.line(2, by - 34, 62, by - 34, 1.2, '#c4bcaa');
    for (const x of [6, 26, 46]) { g.box(x, by - 26, 12, 26, '#8e877a', 'cyl'); }
    for (const x of [18, 38]) g.ell(x + 4, by - 8, 4, 18, '#2a3a44');
    for (let k = 0; k < 10; k++) g.line(4 + k * 6, by - 38, 4 + k * 6, by - 34, 1.2, '#8e877a');
  } else { // machine des anciens : pierre dressée, engrenages de bronze, cœur lumineux
    g.ell(cx, by - 4, 18, 5, '#5e584c');
    g.poly([cx - 9, by - 2, cx - 11, by - 40, cx - 4, by - 56, cx + 6, by - 52, cx + 11, by - 2], '#8e8a80');
    for (const [x, y, r] of [[-12, -20, 8], [12, -30, 7], [6, -12, 5]] as [number, number, number][]) {
      g.ell(cx + x, by + y, r, r, '#b07a30'); g.ell(cx + x, by + y, r * 0.55, r * 0.55, '#6a4418');
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.dot(cx + x + Math.cos(a) * (r + 1), by + y + Math.sin(a) * (r + 1), '#d8a050', 1.3); }
    }
    g.ell(cx, by - 38, 3.5, 3.5, '#7af0ff'); g.ell(cx, by - 38, 1.6, 1.6, '#e8ffff');
  }
  return g;
}
/** Ruine : le monument à moitié effondré, terne, envahi de mousse ; il se relève à mesure qu'on le restaure (p de 0 à 4). */
/** Caravane d'un comptoir : une charrette bâchée tirée par un bœuf (24 × 18, pied en bas). */
export function caravanSprite(frame = 0): HTMLCanvasElement {
  const g = new Spr(28, 20), b = 18, st = frame % 2;
  g.shadow(14, b, 12, 3, 0.35);
  g.ell(22, b - 7, 4.6, 3.6, '#8a5e3a'); g.ell(25.5, b - 8.5, 2.2, 2, '#7a4e2e'); g.line(24, b - 11, 26, b - 12.5, 0.8, '#e8e0d0');
  g.line(20 - st, b - 4, 20 - st, b, 1.2, '#5a3e22'); g.line(24 + st, b - 4, 24 + st, b, 1.2, '#5a3e22');
  g.line(9, b - 6, 19, b - 6, 1, '#6a4626');
  g.box(1, b - 9, 12, 5, '#8a6038', 'h');
  g.poly([1, b - 9, 2, b - 15, 7, b - 17, 12, b - 15, 13, b - 9], '#e8dcc0'); g.line(7, b - 17, 7, b - 9, 0.5, '#b8ac90');
  g.ell(4, b - 3, 2.6, 2.6, '#5a3e22'); g.dot(4, b - 3, '#a08050'); g.ell(11, b - 3, 2.6, 2.6, '#5a3e22'); g.dot(11, b - 3, '#a08050');
  return g.canvas();
}
/** Éboulis qui bouche un col (3 × 3 tuiles, 56 × 60, pied en bas) : un amas de blocs de roche et de terre. */
export function eboulisSprite(): HTMLCanvasElement {
  const g = new Spr(56, 60), r = (k: number) => hash(k, 3, 41);
  g.shadow(28, 52, 26, 7, 0.4);
  g.ell(28, 46, 26, 10, '#6a5e4c'); g.ell(28, 44, 23, 8, '#7e705a');
  // gros blocs, du fond vers l'avant
  const rocks: [number, number, number][] = [];
  for (let k = 0; k < 16; k++) rocks.push([6 + r(k) * 44, 16 + r(k + 20) * 30, 4 + r(k + 40) * 6]);
  rocks.sort((a, b) => a[1] - b[1]);
  rocks.forEach(([x, y, s], k) => { g.poly([x - s, y + s * 0.6, x - s * 0.8, y - s * 0.5, x - s * 0.1, y - s, x + s * 0.9, y - s * 0.4, x + s, y + s * 0.6], k % 3 ? '#8e8574' : '#a49a86'); g.line(x - s * 0.6, y - s * 0.4, x + s * 0.2, y - s * 0.8, 0.6, '#c4baa4'); });
  for (let k = 0; k < 30; k++) g.dot(4 + r(k + 60) * 48, 40 + r(k + 90) * 12, k % 2 ? '#5a5042' : '#9a907c');
  // une poutre brisée : quelqu'un a déjà essayé
  g.line(12, 44, 30, 34, 1.6, '#6a4a2a'); g.line(12, 43, 30, 33, 0.6, '#8a6a42');
  return g.canvas();
}
export function ruinSprite(id: string, p: number): HTMLCanvasElement {
  const g = monument(id), px = g.pixels(), W2 = 64, H2 = 64, keep = 0.42 + p * 0.145, decay = (4 - p) / 4;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const o = (y * W2 + x) * 4; if (!px[o + 3]) continue;
    const top = 1 - y / H2, crumble = top > keep + (hash(x >> 2, 1, 7) - 0.5) * 0.2, hole = hash(x >> 1, y >> 1, 9) < decay * 0.22;
    if (p < 4 && (crumble || hole)) { px[o + 3] = 0; continue; }
    if (decay > 0) { // terne et moussu
      const gr = (px[o] + px[o + 1] + px[o + 2]) / 3, k = decay * 0.55;
      px[o] = px[o] * (1 - k) + gr * k * 0.9; px[o + 1] = px[o + 1] * (1 - k) + gr * k; px[o + 2] = px[o + 2] * (1 - k) + gr * k * 0.85;
      if (hash(x, y, 11) < decay * 0.08) { px[o] = 70; px[o + 1] = 110; px[o + 2] = 50; }
    }
  }
  const c = document.createElement('canvas'); c.width = W2; c.height = H2; const x2 = c.getContext('2d')!;
  x2.putImageData(new ImageData(px, W2, H2), 0, 0);
  if (p < 4) { // éboulis au pied
    const r = new Spr(64, 64); for (let k = 0; k < 6 + (4 - p) * 3; k++) r.ell(6 + hash(k, 2, 13) * 52, 56 + hash(k, 3, 13) * 6, 1.8 + hash(k, 4, 13) * 2, 1.3, '#7a7466', true);
    x2.drawImage(r.canvas(), 0, 0);
  }
  return c;
}
