/**
 * Dessins des âges modernes (pétrole, électricité) : icônes, gisements, bâtiments, véhicules et grands projets.
 * Même outil (Spr) et même lumière que art.ts. À importer seulement par art.ts, qui réexporte tout (les deux fichiers se
 * connaissent : ici, rien d'art.ts ne doit servir en dehors des fonctions).
 */
import { BuildingId, footprint, ItemId, NodeId } from './data';
import { B_FOOT, B_H, B_W, gableRoof, shadeHex, shapeBase, sideWall, Spr } from './art';
import { draw3 } from './art3';

type Draw = (g: Spr) => void;
const barrel = (g: Spr, col: string, band: string, mark?: (g: Spr) => void) => {
  g.box(6, 5, 12, 15, col, 'cyl'); g.ell(12, 5.5, 6, 2, shadeHex(col, 1.35)); g.ell(12, 5.5, 4, 1.1, shadeHex(col, 0.7)); g.ell(12, 20, 6, 1.6, shadeHex(col, 0.7));
  g.line(6, 10, 18, 10, 1, band); g.line(6, 15, 18, 15, 1, band); mark?.(g);
};
/** Icônes des objets du pétrole et de l'électricité (24 × 24). */
export const ITEM_DRAW2 = {
  brut: g => barrel(g, '#3a3440', '#8a8494', q => { q.ell(12, 12.6, 2, 2.4, '#0c0a10'); q.dot(11, 12, '#7a70a0'); }),
  essence: g => barrel(g, '#c8882e', '#f0d080', q => { q.poly([12, 9.5, 14.4, 13, 12, 15, 9.6, 13], '#fff0b0'); }),
  naphte: g => barrel(g, '#5e8a7a', '#c0e0d4', q => { q.ell(12, 12.6, 2, 2.4, '#d8f4ea'); }),
  goudron: g => { g.poly([4, 14, 7, 9, 20, 9, 18, 18, 6, 19], '#24222a'); g.ell(12, 9.5, 6.5, 2.2, '#3a3844'); g.ell(10, 9, 2.4, 0.8, '#7a788a'); g.line(8, 18, 8, 21, 1.6, '#24222a'); g.line(15, 18, 15, 20.5, 1.2, '#24222a'); },
  plastique: g => { for (const [x, y, c] of [[8, 16, '#e8ecf0'], [14, 17, '#d05a4a'], [11, 13, '#4a8ad0'], [16, 13, '#e8ecf0'], [7, 12, '#e8c040'], [13, 9, '#e8ecf0'], [10, 17.5, '#5aa060']] as const) { g.ell(x, y, 2.9, 2.2, c, true); } },
  caoutchouc: g => { g.ell(12, 12, 8.4, 8.4, '#34343a', true); g.ell(12, 12, 4.4, 4.4, '#8a929c'); g.ell(12, 12, 2, 2, '#2a2a30'); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.line(12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, 12 + Math.cos(a) * 8.4, 12 + Math.sin(a) * 8.4, 0.9, '#1a1a1e'); } },
  moteur: g => { g.box(5, 9, 13, 9, '#707a86', 'h'); for (let k = 0; k < 4; k++) g.box(6 + k * 3, 5, 2.2, 5, '#9aa4ae', 'cyl'); g.box(4, 16, 15, 3, '#4a525c'); g.ell(19, 13, 2.8, 2.8, '#3a4048', true); g.line(19, 11, 19, 15, 0.7, '#c0c8d0'); g.box(3, 11, 2.4, 3, '#b04a3a'); g.line(7, 13, 16, 13, 0.6, '#a8b2bc'); },
  camion: g => { g.box(2, 7, 13, 9, '#d8c8a0', 'h'); for (const x of [6, 10]) g.line(x, 7, x, 16, 0.5, '#a89870'); g.box(15, 9, 6, 7, '#b04a3a', 'h'); g.box(16.5, 10, 3.5, 3, '#bfe0f0'); g.box(2, 16, 19, 1.6, '#2a2a30'); for (const x of [6, 11, 18]) { g.ell(x, 18, 2.4, 2.4, '#24242a', true); g.dot(x, 18, '#b0b8c0'); } },
  loco3: g => { g.box(2, 7, 19, 9, '#c08030', 'h'); g.box(2, 11, 19, 1.6, '#f0e0b0'); g.box(15, 4.5, 6, 4, '#c08030', 'h'); g.box(16.5, 5.5, 3.6, 2.2, '#bfe0f0'); for (const x of [5, 8, 11]) g.line(x, 8, x, 10, 0.8, '#6a4018'); g.box(2, 16, 19, 1.6, '#2a2a30'); for (const x of [5, 9, 14, 18]) { g.ell(x, 18, 2, 2, '#3a3e44', true); g.dot(x, 18, '#b0b8c0'); } },
  bauxite: g => { for (const [x, y, r] of [[8, 15, 4.8], [16, 16, 4.2], [12, 10, 4.2]] as const) { g.ell(x, y, r, r * 0.82, '#b8603a', true, 0.3); g.ell(x - 1, y - 1, r * 0.4, r * 0.3, '#e09a6a'); g.dot(x + 1.4, y + 1, '#7a3418'); g.dot(x - 2, y + 1, '#f0c0a0'); } },
  alu: g => { for (const [x, y] of [[3, 15], [9, 15], [6, 10]] as const) { g.poly([x, y + 4, x + 2, y, x + 10, y, x + 12, y + 4], '#c8d0d8'); g.line(x + 2.5, y + 0.4, x + 9.5, y + 0.4, 0.8, '#ffffff'); g.line(x, y + 4, x + 12, y + 4, 0.7, '#7a8490'); } },
  fil: g => { g.ell(12, 18, 7, 2.4, '#8a6a44'); g.box(6, 7, 12, 11, '#d08040', 'cyl'); for (let y = 8; y < 18; y += 1.6) g.line(6, y, 18, y + 0.6, 0.5, '#8a4a1e'); g.ell(12, 6.5, 7, 2.4, '#a8865a'); g.ell(12, 6.5, 2, 0.8, '#3a2a1a'); g.line(17, 15, 21, 19, 0.9, '#e89a50'); },
  bobine: g => { g.box(10, 3, 4, 18, '#5a626c', 'cyl'); g.box(6, 6, 12, 12, '#c07030', 'cyl'); for (let y = 7; y < 18; y += 1.5) g.line(6, y, 18, y, 0.5, '#7a3e14'); g.box(5, 4.6, 14, 1.8, '#3a4048'); g.box(5, 17.6, 14, 1.8, '#3a4048'); },
  ampoule: g => { g.ell(12, 9.5, 6.4, 6.6, '#f8e890', true); g.ell(10, 7.5, 2, 2, '#fffef0'); g.poly([8, 14, 16, 14, 14.4, 17, 9.6, 17], '#f0d870'); g.box(9.4, 16.6, 5.2, 3.6, '#8a929c', 'cyl'); g.line(9.4, 18.4, 14.6, 18.4, 0.6, '#4a525c'); g.line(10.6, 9, 12, 12, 0.6, '#d07020'); g.line(13.4, 9, 12, 12, 0.6, '#d07020'); },
  moteurel: g => { g.box(5, 7, 12, 10, '#5a8ab0', 'h'); for (let x = 6.5; x < 17; x += 2.2) g.line(x, 7, x, 17, 0.6, '#2e5070'); g.ell(5, 12, 1.8, 5, '#7aaad0'); g.box(17, 10.6, 5, 2.6, '#c0c8d0', 'h'); g.box(8, 4.6, 5, 2.8, '#3a4a5a'); g.box(6, 17, 10, 2.2, '#2e3a46'); },
  accu: g => { g.box(4, 8, 16, 11, '#4a7a5a', 'h'); g.box(4, 8, 16, 2, '#2e4a38'); g.box(6, 5.6, 3, 2.8, '#c0c8d0', 'cyl'); g.box(15, 5.6, 3, 2.8, '#c0c8d0', 'cyl'); g.line(6, 13.6, 9, 13.6, 1, '#f0f4f0'); g.line(15, 13.6, 18, 13.6, 1, '#f0f4f0'); g.line(16.5, 12.1, 16.5, 15.1, 1, '#f0f4f0'); g.poly([12.6, 10.6, 10.4, 14.4, 12, 14.4, 11.2, 17.4, 14, 13.2, 12.4, 13.2], '#f8e060'); },
  loco4: g => { g.box(2, 8, 19, 8, '#3a6ab0', 'h'); g.poly([15, 8, 21, 8, 21, 12], '#2a4a80'); g.box(16, 9, 4, 3, '#bfe0f0'); g.box(4, 9.4, 9, 2.4, '#dce8f4'); g.box(2, 14, 19, 1.4, '#f0f4f8'); g.line(6, 8, 9, 4, 0.8, '#5a626c'); g.line(9, 4, 12, 8, 0.8, '#5a626c'); g.line(6, 3.6, 12, 3.6, 0.9, '#8a929c'); g.box(2, 16, 19, 1.4, '#2a2a30'); for (const x of [5, 9, 14, 18]) { g.ell(x, 18, 1.9, 1.9, '#3a3e44', true); g.dot(x, 18, '#b0b8c0'); } },
} satisfies Record<string, Draw> as Record<'brut' | 'essence' | 'naphte' | 'goudron' | 'plastique' | 'caoutchouc' | 'moteur' | 'camion' | 'loco3' | 'bauxite' | 'alu' | 'fil' | 'bobine' | 'ampoule' | 'moteurel' | 'accu' | 'loco4', Draw>;

/** Gisements modernes, peints au sol (16 × 16) : nappe de pétrole (mare noire irisée), veine de bauxite. */
export function modernDeposit(g: Spr, n: NodeId, rich: number, r: (k: number) => number) {
  if (n === 'nappe') {
    g.ell(8, 8.5, 5.6 + rich * 0.9, 4.6 + rich * 0.8, '#1c1822', false, 0.6); g.ell(7.4, 7.8, 4 + rich * 0.6, 2.8 + rich * 0.5, '#0e0c12');
    for (const [k, c] of [[0, '#5a4a8a'], [1, '#3a7a8a'], [2, '#8a5a7a'], [3, '#6a8a5a']] as const) g.line(4 + r(k) * 5, 5 + r(k + 9) * 6, 7 + r(k) * 6, 5.6 + r(k + 9) * 6, 0.7, c);
    if (rich > 1) g.ell(4 + r(30) * 8, 4 + r(31) * 8, 1.3, 1, '#3e3850', true);
  } else if (n === 'vbauxite') {
    for (let k = 0; k < 3 + rich * 2; k++) { const x = 2 + r(k) * 12, y = 3 + r(k + 9) * 11; g.ell(x, y, 1.7, 1.3, '#8a3e20'); g.dot(x - 0.5, y - 0.5, '#d07a4a'); }
    for (let k = 0; k < rich; k++) g.dot(3 + r(k + 20) * 10, 3 + r(k + 30) * 10, '#f0b088');
  } else if (n === 'vuranium') {
    for (let k = 0; k < 3 + rich * 2; k++) { const x = 2 + r(k) * 12, y = 3 + r(k + 9) * 11; g.ell(x, y, 1.6, 1.3, '#3a4a34'); g.dot(x - 0.4, y - 0.4, '#8ae04a', 1.25); g.dot(x + 0.6, y - 0.4, '#5a9a34'); }
    for (let k = 0; k < rich; k++) g.dot(3 + r(k + 20) * 10, 3 + r(k + 30) * 10, '#d8ff90', 1.4);
  } else return false;
  return true;
}

// ---------------------------------------------------------------------------------------------- outils de dessin
const BR = '#9a5640', TO = '#7a8a96', BE = '#a8a498';
/** Panache de fumée (ou de vapeur). */
export const puff = (g: Spr, x: number, y: number, n: number, dark = false) => { for (let k = 0; k < n; k++) g.ell(x + k * 1.8, y - k * 3.6, 2.2 + k * 0.8, 1.7 + k * 0.5, dark ? (k % 2 ? '#6a6660' : '#8a867e') : (k % 2 ? '#c8c8c4' : '#e4e4e0'), false, 0); };
/** Cheminée ronde, cerclée. */
export const stack = (g: Spr, x: number, top: number, by: number, w: number, col: string, smoke = 0, dark = false) => { g.box(x, top, w, by - top, col, 'cyl'); g.box(x - 0.6, top - 1, w + 1.2, 2, shadeHex(col, 0.62)); for (let y = top + 6; y < by - 2; y += 7) g.line(x, y, x + w - 1, y, 0.6, shadeHex(col, 0.7)); if (smoke) puff(g, x + w / 2, top - 4, smoke, dark); };
/** Cuve ronde vue de trois quarts. */
export const tank = (g: Spr, cx: number, by: number, r: number, h: number, col: string) => { g.box(cx - r, by - h, r * 2, h, col, 'cyl'); g.ell(cx, by, r, r * 0.34, shadeHex(col, 0.75)); g.ell(cx, by - h, r, r * 0.38, shadeHex(col, 1.2)); g.ell(cx, by - h, r * 0.7, r * 0.24, shadeHex(col, 1.02)); g.line(cx - r, by - h * 0.55, cx + r - 1, by - h * 0.55, 0.6, shadeHex(col, 0.72)); };
/** Colonne de distillation : fût d'acier, plateaux, passerelles, tuyau qui redescend. */
export const column = (g: Spr, x: number, top: number, by: number, w: number, col = '#b0bac4') => { g.box(x, top, w, by - top, col, 'cyl'); g.ell(x + w / 2, top, w / 2, 1.8, shadeHex(col, 1.18)); for (let y = top + 7; y < by - 3; y += 8) { g.line(x - 1.5, y, x + w + 0.5, y, 0.9, '#4a525c'); g.line(x - 1.5, y - 2.6, x + w + 0.5, y - 2.6, 0.4, '#8a5a2a'); } g.line(x + w + 1.4, top + 3, x + w + 1.4, by - 1, 1.1, '#5a6a72'); };
/** Halle : façade, mur de côté, toit en dents de scie vitrées ('shed'), plat ('flat') ou à pignon ('gable'), fenêtres. */
export const hall = (g: Spr, x0: number, xr: number, by: number, h: number, d: number, col: string, roof: 'shed' | 'flat' | 'gable', lit: number) => {
  const top = by - h; sideWall(g, xr, by, top, d, col); g.box(x0, top, xr - x0, h, col, 'h');
  if (col === BR) for (let y = top + 3; y < by; y += 3) g.line(x0, y, xr - 1, y, 0.5, shadeHex(col, 0.72)); else for (let x = x0 + 2; x < xr; x += 3) g.line(x, top, x, by - 1, 0.4, shadeHex(col, 0.84));
  for (let x = x0 + 3; x < xr - 6; x += 9) { g.box(x, top + 4, 6, 6, '#2e3c4a'); if (lit) g.box(x + 0.6, top + 5, 4.8, 2.4, '#f4d878'); g.line(x + 3, top + 4, x + 3, top + 9, 0.5, '#8a949e'); }
  if (roof === 'shed') { const n = Math.max(2, Math.round((xr - x0) / 13)), w = (xr - x0) / n; g.poly([x0, top, xr, top, xr + d, top - d * 0.55, x0 + d, top - d * 0.55], '#5a646e', false); for (let k = 0; k < n; k++) { const x = x0 + k * w; g.poly([x, top, x, top - 7, x + w, top], '#8ab4c8'); g.line(x, top - 7, x + w, top, 1, '#4a545e'); g.poly([x, top - 7, x + d, top - 7 - d * 0.55, x + w + d, top - d * 0.55, x + w, top], '#66727c', false); } }
  else if (roof === 'flat') { g.poly([x0 - 1, top, xr + 1, top, xr + d, top - d * 0.55, x0 + d - 1, top - d * 0.55], '#6a7078', false); g.line(x0 - 1, top, xr + 1, top, 1.4, '#c0c4c8'); }
  else gableRoof(g, x0, xr, top + 1, top - (xr - x0) * 0.24, 2, d, '#5a646e');
};
export const door = (g: Spr, x: number, by: number, w: number, h: number) => { g.box(x, by - h, w, h, '#1e1c20'); g.box(x, by - h, w, 1.4, '#c8a030'); };
/** Petit éclair, d'un point à un autre. */
export const bolt = (g: Spr, x0: number, y0: number, x1: number, y1: number, s: number, col = '#bfe4ff') => { let x = x0, y = y0; for (let k = 1; k <= 4; k++) { const t = k / 4, nx = x0 + (x1 - x0) * t + (k < 4 ? Math.sin(s * 7 + k * 2.4) * 2.6 : 0), ny = y0 + (y1 - y0) * t + (k < 4 ? Math.cos(s * 5 + k * 3.1) * 2 : 0); g.line(x, y, nx, ny, 0.8, col); x = nx; y = ny; } };

const cache = new Map<string, HTMLCanvasElement>();
/** Dessin d'un bâtiment moderne (f : 0 au repos, 1 au travail), ou null s'il est dessiné ailleurs. */
export function modernSprite(t: BuildingId, f: number, dir = 0): HTMLCanvasElement | null {
  const k = `${t}:${f}:${dir}`; let c = cache.get(k); if (c) return c;
  const c2 = draw(t, f, dir); if (c2) cache.set(k, c2); return c2;
}
function draw(t: BuildingId, f: number, dir: number): HTMLCanvasElement | null {
  const one = () => { const g = new Spr(B_W, B_H); g.shadow(18, B_FOOT, 11, 4, 0.35); return g; };
  const two = (h = 62) => { const g = new Spr(48, h); g.shadow(30, h - 3, 22, 6, 0.38); return g; };
  const three = (h = 84) => { const g = new Spr(66, h); g.shadow(40, h - 4, 30, 8, 0.38); return g; };
  switch (t) {
    // ---- une case
    case 'derrick': {
      const g = new Spr(32, 58), cx = 16, by = 54; g.shadow(19, by, 11, 4, 0.35); g.ell(cx, by - 2, 9, 3, '#1c1822');
      g.line(cx - 9, by - 1, cx - 2.5, by - 44, 1.6, '#8a6038'); g.line(cx + 9, by - 1, cx + 2.5, by - 44, 1.6, '#6a4626');
      for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, xa = 9 - 6.5 * a, xb = 9 - 6.5 * b, ya = by - 1 - 43 * a, yb = by - 1 - 43 * b; g.line(cx - xa, ya, cx + xb, yb, 0.7, '#7a5230'); g.line(cx + xa, ya, cx - xb, yb, 0.7, '#7a5230'); g.line(cx - xb, yb, cx + xb, yb, 0.9, '#9a7040'); }
      g.box(cx - 4, by - 47, 8, 3, '#5a626c'); g.line(cx, by - 44, cx, by - 3, 0.8, '#3a4048'); g.box(cx + 3, by - 8, 9, 7, '#8a5a3a', 'h'); g.poly([cx + 2, by - 8, cx + 7.5, by - 12, cx + 13, by - 8], '#5a4a3a');
      if (f) { g.line(cx, by - 48, cx, by - 53, 1.4, '#1c1822'); g.ell(cx - 1.6, by - 52, 1.5, 1.2, '#1c1822'); g.ell(cx + 1.8, by - 51, 1.5, 1.2, '#2a2434'); }
      return g.canvas();
    }
    case 'derrick2': {
      const g = one(), by = B_FOOT; g.ell(8, by - 2, 5, 2, '#1c1822'); g.box(4, by - 3, 24, 3, '#8e887c', 'h');
      g.line(12, by - 3, 16, by - 18, 1.8, '#c84a3a'); g.line(20, by - 3, 16, by - 18, 1.8, '#a83a2c'); const a = f ? 3.4 : -2.6;
      g.line(6, by - 19 + a, 26, by - 19 - a, 3, '#d85a44'); g.poly([3, by - 24 + a, 8, by - 23 + a, 8, by - 14 + a, 4, by - 13 + a], '#b84434'); g.line(5, by - 14 + a, 5, by - 2, 0.8, '#c0c8d0');
      g.ell(26, by - 9 - a * 0.6, 4, 4, '#4a525c', true); g.line(25, by - 18 - a, 26, by - 9 - a * 0.6, 1, '#7a828c'); g.box(21, by - 7, 8, 4, '#c8a030', 'h');
      return g.canvas();
    }
    case 'mine6': case 'mine7': {
      const g = one(), by = B_FOOT, el = t === 'mine7', frame = el ? '#3a6a9a' : '#c8902e';
      g.poly([2, by, 4, by - 13, 12, by - 20, 22, by - 19, 29, by - 10, 30, by], '#7a7262'); g.poly([7, by, 8, by - 11, 13, by - 14, 19, by - 14, 23, by - 10, 24, by], '#14110e');
      for (const x of [7, 23]) g.line(x, by, x, by - 13, 2, frame); g.line(6, by - 13.4, 24, by - 13.4, 2.4, frame); for (let x = 8; x < 23; x += 4) g.dot(x, by - 13.4, '#1a1a1a');
      if (el) { g.dot(10, by - 10, f ? '#fff4b0' : '#8a8a70', 1.3); g.dot(20, by - 10, f ? '#fff4b0' : '#8a8a70', 1.3); g.line(26, by - 12, 26, by - 24, 1, '#5a4a3a'); g.line(23, by - 23, 29, by - 23, 0.9, '#5a4a3a'); if (f) bolt(g, 26, by - 24, 21, by - 15, 2); }
      else { g.box(24, by - 20, 5, 6, '#4a525c', 'h'); if (f) puff(g, 27, by - 22, 3, true); }
      g.line(10, by - 1, 28, by - 4, 3, '#2a2a2e'); g.line(10, by - 2.2, 28, by - 5.2, 0.7, '#6a6a72'); for (let i = 0; i < 4; i++) g.ell(12 + ((i * 4.4 + (f ? 2 : 0)) % 16), by - 3.6 - ((i * 4.4 + (f ? 2 : 0)) % 16) * 0.17, 1.5, 1.2, i % 2 ? '#a8543a' : '#8a929c', true);
      return g.canvas();
    }
    case 'citerne': {
      const g = one(), by = B_FOOT; tank(g, 16, by - 1, 10, 19, '#c8ccd0'); g.box(6, by - 13, 20, 3, '#c8902e', 'cyl'); g.line(24, by - 1, 24, by - 20, 0.6, '#5a626c'); for (let y = by - 18; y < by; y += 3) g.line(22.6, y, 25.4, y, 0.5, '#5a626c');
      g.box(12, by - 24, 8, 2.4, '#8a929c'); g.line(27, by - 3, 31, by - 3, 1.6, '#5a6a72'); g.ell(16, by - 7, 2.4, 2.8, '#24222a'); return g.canvas();
    }
    case 'eolienne': {
      const g = new Spr(40, 66), cx = 20, by = 62; g.shadow(23, by, 8, 3, 0.35); g.ell(cx, by - 1, 5, 2, '#a8a498'); g.poly([cx - 2, by - 1, cx - 1, by - 44, cx + 1.4, by - 44, cx + 2.6, by - 1], '#e4e8ec');
      const a0 = f * 0.52; for (let i = 0; i < 3; i++) { const a = a0 + i * Math.PI * 2 / 3 - 0.3, ux = Math.cos(a), uy = Math.sin(a); g.poly([cx - uy * 1.6, by - 45 + ux * 1.6, cx + ux * 17, by - 45 + uy * 17, cx + uy * 1.4, by - 45 - ux * 1.4], '#f0f4f8'); g.line(cx + ux * 13, by - 45 + uy * 13, cx + ux * 15.6, by - 45 + uy * 15.6, 1.4, '#c84a3a'); }
      g.ell(cx, by - 45, 2.6, 2.6, '#8a949e', true); return g.canvas();
    }
    case 'poteau': {
      const g = one(), by = B_FOOT; g.line(16, by, 16, by - 32, 2, '#7a5230'); g.line(9, by - 28, 23, by - 28, 1.6, '#6a4626'); g.line(12, by - 28, 16, by - 23, 0.8, '#5a3a1e'); g.line(20, by - 28, 16, by - 23, 0.8, '#5a3a1e');
      for (const x of [10, 22]) { g.box(x - 1, by - 32, 2.2, 3, '#d8e4ec', 'cyl'); g.dot(x, by - 32, f ? '#fff4b0' : '#ffffff'); } return g.canvas();
    }
    case 'pylone': {
      const g = new Spr(32, 60), cx = 16, by = 56; g.shadow(19, by, 9, 3, 0.35); for (const s of [-1, 1]) g.line(cx + s * 7, by, cx + s * 1.4, by - 46, 1.2, s < 0 ? '#9aa4ae' : '#727c88');
      for (let i = 0; i < 6; i++) { const w0 = 7 - i * 0.95, w1 = 7 - (i + 1) * 0.95, y0 = by - i * 7.6, y1 = y0 - 7.6; g.line(cx - w0, y0, cx + w1, y1, 0.6, '#8a949e'); g.line(cx + w0, y0, cx - w1, y1, 0.6, '#8a949e'); }
      for (const [y, w] of [[by - 34, 10], [by - 42, 8]] as const) { g.line(cx - w, y, cx + w, y, 1.3, '#8a949e'); for (const s of [-1, 1]) g.box(cx + s * w - 0.8, y, 1.8, 3.4, '#d8e4ec', 'cyl'); }
      g.dot(cx, by - 47, '#e04a3a', 1.2); return g.canvas();
    }
    case 'relaistesla': {
      const g = new Spr(36, 58), cx = 18, by = 54; g.shadow(21, by, 10, 4, 0.35); g.box(cx - 8, by - 6, 16, 6, '#6a7078', 'h'); g.box(cx - 4, by - 32, 8, 26, '#c07030', 'cyl'); for (let y = by - 31; y < by - 6; y += 1.8) g.line(cx - 4, y, cx + 3, y, 0.5, '#7a3e14');
      g.ell(cx, by - 35, 9, 3.4, '#c8d0d8', true); g.ell(cx, by - 35.6, 5, 1.6, '#7a8490'); g.ell(cx, by - 38, 3, 2.4, '#e8f0f8', true); if (f) { bolt(g, cx, by - 38, cx - 15, by - 47, 1); bolt(g, cx, by - 38, cx + 14, by - 50, 3); bolt(g, cx + 6, by - 35, cx + 15, by - 22, 5); } return g.canvas();
    }
    case 'bobineuse': {
      const g = one(), by = B_FOOT; hall(g, 4, 24, by, 16, 5, TO, 'gable', f); g.box(8, by - 9, 13, 9, '#1e1c20'); g.box(10, by - 7, 9, 6, '#c07030', 'cyl'); for (let y = by - 7; y < by - 1; y += 1.4) g.line(10, y, 18, y + (f ? 0.6 : 0), 0.4, '#7a3e14'); return g.canvas();
    }
    case 'lampadaire': {
      const g = one(), by = B_FOOT; g.box(14, by - 4, 5, 4, '#2e343c', 'h'); g.line(16.4, by - 3, 16.4, by - 27, 1.4, '#3a424c'); g.line(16.4, by - 27, 21, by - 30, 1.2, '#3a424c'); g.poly([18, by - 30, 25, by - 30, 24, by - 27, 19, by - 27], '#2e343c');
      if (f) { for (let r = 9; r > 2; r -= 2) g.dot(21.5, by - 24, '#ffe890', 1, 0.2); g.ell(21.5, by - 26, 2.6, 1.6, '#fff4b0', true); for (let y = 0; y < 18; y++) for (let x = -y * 0.35; x <= y * 0.35; x++) g.dot(21.5 + x, by - 24 + y, '#ffe890', 1, 0.09); } else g.ell(21.5, by - 26.6, 2.2, 1, '#a8a890'); return g.canvas(false);
    }
    // ---- embellir
    case 'parterre': { const g = one(), by = B_FOOT; g.ell(16, by - 3, 9, 4, '#4a3a26'); g.ell(16, by - 4, 8, 3.2, '#4e7a34', false, 0.4); for (const [x, y, c] of [[10, 7, '#e85a6a'], [14, 5, '#f0d050'], [18, 7, '#b070e0'], [22, 5, '#f0f0f0'], [12, 3, '#f0a040'], [17, 3, '#e85a6a'], [20, 2, '#f0d050']] as const) { g.line(x, by - y, x, by - y - 3, 0.6, '#3a6a2a'); g.ell(x, by - y - 4, 1.7, 1.5, c, true); g.dot(x, by - y - 4, '#fff4c0'); } return g.canvas(); }
    case 'haie': { const g = one(), by = B_FOOT; g.box(7, by - 11, 18, 11, '#3e6a30', 'h'); g.poly([7, by - 11, 11, by - 14, 29, by - 14, 25, by - 11], '#5a8a42'); for (let k = 0; k < 26; k++) g.dot(8 + (k * 7) % 17, by - 1 - (k * 5) % 10, k % 3 ? '#54823e' : '#2e5224'); return g.canvas(); }
    case 'banc': { const g = one(), by = B_FOOT; for (const x of [9, 22]) g.box(x, by - 5, 2, 5, '#3a3e44'); g.box(7, by - 7, 19, 2.4, '#a87a48', 'h'); g.box(7, by - 13, 19, 2, '#a87a48', 'h'); g.box(7, by - 10.6, 19, 2, '#8a6038', 'h'); return g.canvas(); }
    case 'sapin': { const g = one(), by = B_FOOT; g.line(16, by, 16, by - 9, 2.4, '#6a4626'); for (const [y, r] of [[by - 12, 8.5], [by - 18, 7], [by - 23, 5]] as const) g.ell(16, y, r, r * 0.8, '#5a8a3a', false, 0.5); g.ell(13, by - 22, 3, 2.4, '#86b456', false, 0.5); for (const [x, y] of [[11, 13], [20, 16], [15, 9]] as const) g.dot(x, by - y, '#e85a4a', 1.2); return g.canvas(); }
    case 'statue': { const g = new Spr(32, 46), by = 42, c = '#b8b4a6'; g.shadow(18, by, 11, 4, 0.35); g.box(8, by - 9, 16, 9, '#8e8a80', 'h'); g.box(7, by - 10.6, 18, 2.2, '#a8a498', 'h'); g.poly([12, by - 11, 13, by - 22, 19, by - 22, 21, by - 11], c); g.ell(16, by - 26, 3.4, 3.6, c, true); g.line(19, by - 21, 25, by - 29, 2, c); g.line(25, by - 34, 25, by - 14, 1, '#d0ccc0'); g.line(13, by - 21, 10, by - 14, 2, shadeHex(c, 0.85)); g.box(11, by - 7, 10, 3, '#c8a040'); return g.canvas(); }
    case 'obelisque': { const g = new Spr(32, 66), by = 62; g.shadow(19, by, 10, 4, 0.35); g.box(8, by - 5, 16, 5, '#a8a08c', 'h'); g.poly([11, by - 5, 13, by - 48, 19, by - 48, 21, by - 5], '#d0c4a0'); g.poly([13, by - 48, 16, by - 55, 19, by - 48], '#e8c050'); for (let y = by - 44; y < by - 8; y += 5) { g.dot(15, y, '#8a7a54'); g.dot(17, y + 1, '#8a7a54'); g.line(14.4, y + 2.6, 17.6, y + 2.6, 0.5, '#9a8a62'); } return g.canvas(); }
    case 'phare': { const g = two(92), by = 89; g.ell(22, by - 3, 16, 6, '#8a867a', true, 0.3); for (let k = 0; k < 5; k++) { const y0 = by - 6 - k * 11, w0 = 9 - k * 0.9; g.poly([22 - w0, y0, 22 - w0 + 0.9, y0 - 11, 22 + w0 - 0.9, y0 - 11, 22 + w0, y0], k % 2 ? '#d0483a' : '#f0ece0'); } g.box(14, by - 64, 16, 3, '#4a525c', 'h'); g.box(17, by - 73, 10, 9, f ? '#fff0a0' : '#bfd8e4', 'cyl'); for (const x of [17, 22, 26]) g.line(x, by - 73, x, by - 64, 0.6, '#3a424c'); g.poly([15, by - 73, 22, by - 80, 29, by - 73], '#d0483a'); g.box(20, by - 14, 5, 8, '#3a2a1e'); return g.canvas(); }
    case 'globe': { const g = two(66), by = 63; g.box(8, by - 7, 28, 7, '#a8a498', 'h'); g.box(12, by - 11, 20, 4, '#c0bcb0', 'h'); g.line(22, by - 11, 22, by - 17, 2.4, '#a8803a'); g.ell(22, by - 32, 16, 16, '#d8b050'); g.ell(22, by - 32, 13.6, 13.6, '#3e7a9a', true); const s = f * 3; for (const [x, y, a, b] of [[-5, -4, 5, 4], [4, 3, 4, 5], [6, -6, 3, 2.4], [-7, 6, 3, 2]] as const) g.ell(22 + x + s, by - 32 + y, a, b, '#c8a040', false, 0.5); g.line(9, by - 45, 35, by - 19, 0.9, '#f0d890'); return g.canvas(); }
    case 'arctriomphe': { const g = three(78), by = 74, c = '#d4ccb6'; sideWall(g, 52, by, by - 52, 11, c); g.box(4, by - 52, 48, 52, c, 'h'); g.box(18, by - 30, 20, 30, '#2a2622'); g.ell(28, by - 30, 10, 9, '#2a2622'); g.poly([31, by, 38, by, 38, by - 30, 34, by - 36, 31, by - 30], '#5a5448', false); g.box(2, by - 44, 52, 3, '#e8e2d0', 'h'); g.box(2, by - 55, 52, 4, '#e8e2d0', 'h'); g.poly([2, by - 55, 54, by - 55, 65, by - 61, 13, by - 61], '#efe9da', false); for (const x of [6, 41]) { g.box(x, by - 26, 9, 16, '#bcb49c'); g.ell(x + 4.5, by - 20, 2, 2.6, '#a49c84', true); g.box(x + 2.6, by - 18, 4, 7, '#a49c84'); } for (let x = 7; x < 50; x += 6) g.ell(x, by - 48, 1.7, 1.7, '#b0a88e', true); g.ell(28, by - 38, 3, 2.6, '#c8a040', true); for (const x of [10, 46]) { g.line(x, by - 57, x, by - 70, 0.8, '#5a4a3a'); g.poly([x, by - 70, x + 8, by - 68 + (f ? 1 : 0), x, by - 65], '#c83a3a'); } return g.canvas(); }
    // ---- 2 × 2
    case 'craqueur': { const g = two(66), by = 63; hall(g, 3, 24, by, 14, 6, BR, 'flat', f); column(g, 27, by - 44, by, 8); column(g, 38, by - 30, by - 3, 6, '#98a4b0'); g.ell(12, by - 22, 7, 5.6, '#b8c0c8', true); g.line(19, by - 22, 27, by - 26, 1.6, '#5a6a72'); g.line(6, by - 14, 6, by - 19, 1.2, '#4a525c'); g.line(18, by - 14, 18, by - 19, 1.2, '#4a525c'); if (f) { puff(g, 31, by - 48, 3); g.box(7, by - 6, 6, 5, '#ffb040'); } return g.canvas(); }
    case 'petrochimie': { const g = two(), by = 59; hall(g, 3, 28, by, 17, 7, TO, 'shed', f); tank(g, 38, by - 2, 7, 15, '#e0e4e8'); tank(g, 34, by - 16, 5, 12, '#4a8ad0'); g.line(28, by - 10, 34, by - 10, 1.4, '#5a6a72'); g.line(34, by - 28, 20, by - 28, 1.2, '#5a6a72'); stack(g, 7, by - 40, by - 20, 4, '#b8bcc0', f ? 2 : 0); for (const [x, c] of [[8, '#d05a4a'], [13, '#4a8ad0'], [18, '#e8c040']] as const) g.ell(x, by - 2, 2.6, 1.6, c, true); return g.canvas(); }
    case 'moteurfixe': { const g = two(), by = 59; g.box(3, by - 5, 38, 5, BE, 'h'); g.box(7, by - 20, 24, 15, '#5a7a5a', 'h'); for (let i = 0; i < 4; i++) { g.box(9 + i * 5.4, by - 28 - (f && i % 2 ? 1 : 0), 4, 9, '#8a949e', 'cyl'); } g.line(8, by - 13, 30, by - 13, 0.8, '#a8c4a8'); g.ell(36, by - 14, 8, 8, '#c84a3a', true); g.ell(36, by - 14, 5.4, 5.4, '#8a2e22'); const a = f * 0.7; for (let i = 0; i < 3; i++) g.line(36, by - 14, 36 + Math.cos(a + i * 2.1) * 6, by - 14 + Math.sin(a + i * 2.1) * 6, 1.2, '#d86a54'); stack(g, 11, by - 44, by - 26, 3, '#4a525c', f ? 3 : 0, true); return g.canvas(); }
    case 'relais': { const g = two(), by = 59; g.box(1, by - 5, 42, 5, '#3a3a40', 'flat'); g.line(4, by - 2.4, 40, by - 2.4, 0.7, '#e8d060'); hall(g, 3, 36, by - 5, 18, 7, '#d8d0b8', 'flat', f); g.box(3, by - 23, 33, 3.4, '#c84a3a'); door(g, 7, by - 5, 11, 11); door(g, 21, by - 5, 11, 11); g.box(8, by - 13, 9, 7, '#d8c8a0', 'h'); g.box(9, by - 6.4, 7, 1.4, '#24242a'); g.box(39, by - 14, 4, 9, '#c84a3a', 'cyl'); g.box(39.6, by - 12, 2.8, 2.6, '#f0f0e0'); return g.canvas(); }
    case 'turbine': { const g = two(), by = 59; g.poly([2, by, 4, by - 20, 40, by - 20, 43, by], '#a8a498'); for (let y = by - 16; y < by; y += 5) g.line(3, y, 42, y, 0.5, '#7a766c'); g.box(4, by - 24, 36, 4, '#c0bcb0', 'h'); for (const x of [8, 19, 30]) { g.box(x, by - 13, 7, 13, '#2e5a72'); for (let k = 0; k < 4; k++) g.line(x + 1 + k * 1.6, by - 12 + (f ? 1 : 0), x + 1 + k * 1.6, by - 1, 0.6, k % 2 ? '#c8e4f0' : '#6aa4bc'); } hall(g, 8, 32, by - 24, 10, 6, TO, 'flat', f); g.ell(20, by - 38, 5, 2.6, '#c07030', true); if (f) for (let x = 6; x < 40; x += 4) g.ell(x, by - 1, 2, 0.9, '#e8f4f8', false, 0); return g.canvas(); }
    case 'batterie': { const g = two(54), by = 51; hall(g, 3, 38, by, 12, 7, BE, 'flat', 0); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = 5 + i * 8 + j * 3, y = by - 18 - j * 5; g.box(x, y, 6, 8, '#4a7a5a', 'h'); g.dot(x + 1.4, y - 1, '#e0e8f0', 1.2); g.dot(x + 4.4, y - 1, '#e0e8f0', 1.2); if (f) g.dot(x + 3, y + 3, '#a0ff90', 1.3); } g.poly([20, by - 10, 16, by - 5, 19.4, by - 5, 18, by - 1, 24, by - 6.4, 20.6, by - 6.4], '#f8e060'); return g.canvas(); }
    case 'electrolyse': { const g = two(), by = 59; hall(g, 3, 38, by, 20, 7, TO, 'shed', f); g.box(6, by - 11, 29, 11, '#1e1c20'); for (let i = 0; i < 3; i++) { const x = 8 + i * 9; g.box(x, by - 6, 7, 5, '#8a949e', 'h'); g.box(x + 1, by - 6, 5, 1.6, f ? '#ffd890' : '#5a6068'); g.line(x + 3.5, by - 6, x + 3.5, by - 10, 0.9, '#c07030'); } if (f) bolt(g, 12, by - 9, 20, by - 9, 4); for (let k = 0; k < 3; k++) g.box(39, by - 3 - k * 2.4, 7, 2, '#dce4ec', 'h'); return g.canvas(); }
    case 'usineaccu': { const g = two(), by = 59; hall(g, 3, 38, by, 18, 7, '#5a8a6a', 'shed', f); door(g, 8, by, 12, 11); g.box(10, by - 6, 8, 5, '#4a7a5a', 'h'); g.poly([31, by - 11, 26, by - 5, 29.6, by - 5, 28, by - 1, 34, by - 7, 30.6, by - 7], '#f8e060'); stack(g, 32, by - 38, by - 22, 4, '#b8bcc0', f ? 2 : 0); return g.canvas(); }
    case 'fourarc': { const g = two(66), by = 63; hall(g, 3, 38, by, 24, 7, '#6a7480', 'flat', 0); g.box(7, by - 17, 26, 17, '#1a1616'); g.poly([10, by - 9, 30, by - 9, 27, by - 1, 13, by - 1], '#5a4a44'); g.ell(20, by - 9, 10, 2.6, f ? '#ffc050' : '#5a2a1a'); for (const x of [15, 20, 25]) { g.box(x - 1, by - 26, 2.4, 16, '#3a3a40', 'cyl'); if (f) g.dot(x, by - 10, '#ffffff', 1.4); } if (f) { bolt(g, 15, by - 11, 20, by - 9, 1, '#ffffff'); bolt(g, 25, by - 11, 20, by - 9, 2, '#ffffff'); for (let i = 0; i < 8; i++) g.dot(12 + i * 2.2, by - 14 - (i * 5) % 7, '#ffd060'); } g.line(6, by - 33, 36, by - 33, 1.2, '#4a525c'); for (const x of [15, 20, 25]) g.line(x, by - 33, x, by - 26, 0.8, '#c07030'); stack(g, 35, by - 48, by - 28, 4, '#8a5a44', f ? 2 : 0, true); return g.canvas(); }
    // ---- 3 × 3
    case 'raffinerie': { const g = three(94), by = 90; g.box(3, by - 5, 56, 5, BE, 'h'); tank(g, 14, by - 4, 9, 13, '#d8dce0'); tank(g, 30, by - 2, 7, 10, '#c8902e'); column(g, 24, by - 66, by - 14, 9); column(g, 37, by - 52, by - 12, 8, '#a0acb8'); column(g, 49, by - 74, by - 6, 6, '#b8c0c8'); hall(g, 4, 21, by - 19, 14, 6, BR, 'flat', f); g.line(33, by - 34, 37, by - 34, 1.4, '#c8902e'); g.line(45, by - 24, 49, by - 24, 1.4, '#5a8a7a'); g.line(12, by - 34, 24, by - 40, 1.4, '#5a6a72'); for (const y of [by - 9, by - 7]) g.line(4, y, 58, y, 0.8, y % 2 ? '#7a8a94' : '#c8902e'); if (f) { g.ell(52, by - 79, 2.4, 3.6, '#ff9030'); g.ell(52, by - 78, 1.3, 2.2, '#ffe080'); puff(g, 28, by - 70, 3); g.box(7, by - 24, 6, 4, '#ffb040'); } return g.canvas(); }
    case 'aerodrome': { const g = three(70), by = 66; g.poly([2, by, 8, by - 26, 62, by - 26, 60, by], '#4a4a50', false); for (let k = 0; k < 5; k++) g.line(12 + k * 10, by - 8, 17 + k * 10, by - 8, 1.2, '#e8e8e0'); for (let k = 0; k < 6; k++) { g.dot(6 + k * 10, by - 2, f ? '#fff4b0' : '#c8b060', 1.2); } g.ell(18, by - 27, 13, 11, '#8a9aa6'); g.box(5, by - 27, 27, 12, '#8a9aa6', 'h'); g.ell(18, by - 26, 10, 8, '#24282e'); g.box(8, by - 26, 20, 11, '#24282e'); g.poly([12, by - 18, 18, by - 22, 24, by - 18], '#c8d0d8'); g.box(17, by - 25, 2, 8, '#c84a3a'); g.box(44, by - 48, 8, 26, '#d8d0b8', 'cyl'); g.box(41, by - 55, 14, 7, '#8ab8cc', 'h'); g.box(40, by - 57, 16, 2.4, '#c84a3a'); g.line(48, by - 57, 48, by - 62, 0.8, '#3a4048'); if (f) g.dot(48, by - 62, '#ff5040', 1.4); g.line(58, by - 22, 58, by - 36, 0.8, '#8a949e'); g.poly([58, by - 36, 65, by - 34, 58, by - 31], '#e87a30'); return g.canvas(); }
    case 'centrale': { const g = three(98), by = 94; hall(g, 3, 50, by, 30, 10, BR, 'gable', f); door(g, 20, by, 13, 15); if (f) g.box(22, by - 11, 9, 9, '#c86a2a'); for (const x of [36, 45]) stack(g, x, by - 82, by - 34, 6, '#b06a50', f ? 3 : 0, true); g.box(53, by - 16, 9, 14, '#5a646e', 'h'); for (let i = 0; i < 3; i++) { g.box(54 + i * 2.8, by - 21, 1.6, 5, '#d8e4ec', 'cyl'); } if (f) g.dot(56, by - 22, '#bfe4ff', 1.4); g.line(53, by - 10, 62, by - 10, 0.6, '#3a424c'); return g.canvas(); }
    case 'usinelec': { const g = three(80), by = 76; hall(g, 3, 52, by, 26, 10, '#d0d4d8', 'shed', f); g.box(3, by - 9, 49, 2.4, '#3a6ab0'); door(g, 8, by, 14, 15); door(g, 32, by, 14, 15); g.line(10, by - 2, 20, by - 2, 2, '#2a2a30'); g.ell(15, by - 5, 2.6, 2.2, '#c8a040', true); g.line(34, by - 2, 44, by - 2, 2, '#2a2a30'); g.box(37, by - 6, 4, 4, '#8a949e', 'h'); const a = f ? 3 : 0; g.line(39, by - 13, 42 - a, by - 9, 1, '#e87a30'); g.line(42 - a, by - 9, 39, by - 6, 1, '#e87a30'); g.box(24, by - 24, 6, 6, '#3a6ab0'); g.poly([28, by - 23.6, 25, by - 20.6, 27, by - 20.6, 26, by - 18.4, 29.4, by - 21.6, 27.4, by - 21.6], '#f8e060'); return g.canvas(); }
    case 'tour': case 'gratteciel': {
      const sky = t === 'gratteciel', H = sky ? 138 : 104, g = new Spr(66, H), by = H - 4; g.shadow(42, by, 28, 7, 0.4);
      const x0 = 8, xr = sky ? 42 : 46, h = sky ? 100 : 74, d = 12, col = sky ? '#6a8aa4' : '#c8c0b0', glass = sky ? '#3e5e7c' : '#5a7a92';
      g.box(2, by - 12, 48, 12, sky ? '#8a929c' : BE, 'h'); sideWall(g, 50, by, by - 12, 10, sky ? '#8a929c' : BE);
      g.poly([xr, by - 12, xr + d, by - 12 - d * 0.55, xr + d, by - h - d * 0.55, xr, by - h], shadeHex(col, 0.62), false); g.box(x0, by - h, xr - x0, h - 12, col, 'h');
      for (let y = by - h + 3, r = 0; y < by - 15; y += sky ? 5 : 7, r++) { for (let x = x0 + 2, c = 0; x < xr - 3; x += sky ? 4 : 7, c++) { const on = ((r * 7 + c * 5 + (f ? 3 : 0)) % 5) < 2; g.box(x, y, sky ? 2.8 : 5, sky ? 3.2 : 4, on ? '#f4dc88' : glass); } for (let k = 0; k < 3; k++) g.line(xr + 2 + k * 4, y + 2 - k * 2.2, xr + 4 + k * 4, y + 1 - k * 2.2, sky ? 2 : 2.6, (r + k) % 3 ? shadeHex(glass, 0.7) : '#c8b070'); if (!sky) g.line(x0, y + 5.4, xr - 1, y + 5.4, 0.7, '#8a8478'); }
      g.poly([x0, by - h, xr, by - h, xr + d, by - h - d * 0.55, x0 + d, by - h - d * 0.55], shadeHex(col, 1.12), false);
      if (sky) { g.box(17, by - h - 10, 18, 9, col, 'h'); g.poly([35, by - h - 1, 35, by - h - 10, 41, by - h - 13, 41, by - h - 4], shadeHex(col, 0.6), false); g.box(23, by - h - 18, 8, 8, '#a8bccc', 'h'); g.line(27, by - h - 18, 27, by - h - 32, 1, '#c0c8d0'); g.dot(27, by - h - 32, f ? '#ff5040' : '#7a2a20', 1.5); } else { g.box(14, by - h - 6, 9, 6, '#a8a090', 'h'); g.box(28, by - h - 9, 5, 8, '#8a929c', 'cyl'); g.line(38, by - h - 2, 38, by - h - 12, 0.7, '#5a626c'); }
      for (let x = 5; x < 48; x += 8) { g.box(x, by - 9, 6, 9, '#2e3c4a'); if (f) g.box(x + 0.6, by - 8, 4.8, 4, '#f4d878'); } g.box(2, by - 12, 48, 1.6, '#c84a3a'); return g.canvas();
    }
    // ---- formes en ligne
    case 'ateliermoteur': case 'chaineauto': case 'cablerie': case 'ampoulerie': case 'usinemoteur': case 'atelierloco3': case 'atelierloco4': return line(t, f, dir);
  }
  return draw3(t, f, dir);
}
/** Ateliers en ligne (formes qui tournent) : un poste par case, un tapis qui les relie, le produit fini à la sortie. */
function line(t: BuildingId, f: number, dir: number): HTMLCanvasElement {
  const fp = footprint(t, dir), { g, C } = shapeBase(fp.cells, fp.w, fp.h), [ox, oy] = C(fp.out[0], fp.out[1]);
  const loco = t === 'atelierloco3' || t === 'atelierloco4';
  if (loco) {
    const xs = fp.cells.map(c => C(c[0], c[1])[0]), ys = fp.cells.map(c => C(c[0], c[1])[1]), x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y1 = Math.max(...ys) + 6, h = y1 - Math.min(...ys) + 14, el = t === 'atelierloco4';
    hall(g, x0, x1, y1, h, 8, el ? '#d0d8e0' : TO, 'shed', f); g.box(x0, y1 - 13, x1 - x0, 2.2, el ? '#3a6ab0' : '#c08030');
    g.box(ox - 8, oy - 9, 15, 13, '#1e1c20'); g.line(ox - 8, oy + 4, ox + 8, oy + 4, 0.8, '#a8b0b8'); g.box(ox - 7, oy - 5, 14, 7, el ? '#3a6ab0' : '#c08030', 'h'); g.box(ox - 7, oy - 2, 14, 1.4, '#f0ece0'); g.box(ox + 2, oy - 4.4, 4, 2.6, '#bfe0f0'); for (const x of [ox - 5, ox, ox + 5]) g.ell(x, oy + 3, 1.6, 1.6, '#2a2a30'); if (el) { g.line(ox - 3, oy - 5, ox, oy - 8.6, 0.8, '#5a626c'); g.line(ox, oy - 8.6, ox + 3, oy - 5, 0.8, '#5a626c'); if (f) bolt(g, ox, oy - 9, ox + 6, oy - 13, 2); } else if (f) puff(g, ox - 4, oy - 8, 2, true);
    return g.canvas();
  }
  const cs = [...fp.cells].sort((a, b) => Math.hypot(b[0] - fp.out[0], b[1] - fp.out[1]) - Math.hypot(a[0] - fp.out[0], a[1] - fp.out[1]));
  const [sx, sy] = C(cs[0][0], cs[0][1]); g.line(sx, sy + 1, ox, oy + 1, 5, '#2a2a30'); g.line(sx, sy - 0.6, ox, oy - 0.6, 0.6, '#6a6a74');
  cs.forEach(([i, j], n) => {
    const [x, y] = C(i, j), last = n === cs.length - 1, m = f ? 1 : 0;
    if (t === 'chaineauto') { // le camion prend forme de poste en poste
      g.box(x - 6, y - 2, 11, 2, '#3a3a40'); if (n > 0) g.box(x + 1, y - 7, 5, 5, '#b04a3a', 'h'); if (n > 1) g.box(x - 6, y - 7, 7, 5, '#d8c8a0', 'h'); if (n > 2) g.box(x + 2.6, y - 6, 2.6, 2.4, '#bfe0f0'); if (n > 1) for (const q of [-4, 3]) g.ell(x + q, y + 1, 1.8, 1.8, '#18181c');
      if (!last) { g.line(x - 7, y + 4, x - 7, y - 17, 1.4, '#c8902e'); g.line(x - 7, y - 17, x + 5, y - 17, 1.4, '#c8902e'); const a = m * 3; g.line(x + 1, y - 17, x + 3 - a, y - 12, 1.2, '#e87a30'); g.line(x + 3 - a, y - 12, x, y - 9, 1, '#e87a30'); if (f && n % 2) g.dot(x, y - 8, '#fff0a0', 1.5); }
    } else if (t === 'cablerie') { if (last) { g.box(x - 5, y - 9, 10, 10, '#d08040', 'cyl'); for (let q = y - 8; q < y; q += 1.6) g.line(x - 5, q, x + 4, q + (f ? 0.7 : 0), 0.4, '#8a4a1e'); g.ell(x, y - 9.4, 6, 2, '#a8865a'); g.ell(x, y + 1, 6, 2, '#8a6a44'); } else { hallMini(g, x, y, '#8a7a6a', f); g.line(x, y - 6, ox, oy - 5, 0.8, '#e89a50'); } }
    else if (t === 'ampoulerie') { if (last) { for (const [q, w] of [[-4, 0], [0, -2], [4, 0]] as const) { g.ell(x + q, y - 5 + w, 2.4, 2.6, f ? '#fff0a0' : '#e8e4c8', true); g.box(x + q - 1, y - 3 + w, 2, 2, '#8a929c'); } } else { hallMini(g, x, y, BR, f); if (f) g.box(x - 3, y - 6, 6, 5, '#ffb050'); } }
    else if (t === 'usinemoteur') { if (last) { g.box(x - 6, y - 7, 9, 7, '#5a8ab0', 'h'); for (let q = -5; q < 3; q += 2) g.line(x + q, y - 7, x + q, y - 1, 0.5, '#2e5070'); g.box(x + 3, y - 4.6, 4, 2, '#c0c8d0', 'h'); } else { hallMini(g, x, y, '#d0d4d8', f); g.box(x - 4, y - 6, 8, 5, '#c07030', 'cyl'); if (f) bolt(g, x - 6, y - 12, x + 5, y - 8, n + 1); } }
    else { if (last) { g.box(x - 6, y - 6, 11, 6, '#707a86', 'h'); for (let q = 0; q < 3; q++) g.box(x - 5 + q * 3.4, y - 9, 2.4, 4, '#9aa4ae', 'cyl'); g.ell(x + 5.4, y - 3, 2.2, 2.2, '#3a4048', true); } else { hallMini(g, x, y, '#8a9a8a', f); g.line(x, y - 14, x, y - 7 + m, 1.2, '#c8902e'); g.box(x - 3, y - 6, 6, 4, '#707a86', 'h'); if (f && n) g.dot(x + 3, y - 6, '#fff0a0', 1.5); } }
  });
  return g.canvas();
}
/** Petit poste abrité (une case) : quatre montants, un toit de tôle, le fond sombre. */
export const hallMini = (g: Spr, x: number, y: number, col: string, f: number) => { g.box(x - 7, y - 14, 14, 15, col, 'h'); g.box(x - 5.4, y - 9, 11, 9, '#1e1c20'); g.poly([x - 8, y - 14, x - 5, y - 19, x + 11, y - 19, x + 8, y - 14], '#5a646e'); if (f) g.dot(x + 5, y - 11.4, '#f4d878', 1.3); };

// ---------------------------------------------------------------------------------------------- véhicules
/** Camion d'un relais routier (30 × 20), vers la droite. */
export function truckSprite(frame: number): HTMLCanvasElement {
  const g = new Spr(32, 22), b = 19; g.shadow(16, b, 14, 3, 0.35); g.box(2, b - 14, 18, 11, '#d8c8a0', 'h'); for (const x of [7, 12, 17]) g.line(x, b - 14, x, b - 4, 0.5, '#a89870'); g.box(20, b - 12, 8, 9, '#b04a3a', 'h'); g.box(22.6, b - 10.6, 4.6, 3.6, '#bfe0f0'); g.box(2, b - 4, 27, 1.8, '#24242a'); for (const x of [6, 11, 24]) { g.ell(x, b - 2, 2.6, 2.6, '#1c1c20', true); g.dot(x + (frame ? 0.8 : -0.8), b - 2, '#b0b8c0'); } if (frame) g.ell(0.6, b - 3, 1.4, 1, '#8a867e', false, 0);
  return g.canvas();
}
/** Avion-cargo (frame : hélices), nez vers la droite, vu de trois quarts (44 × 30). `small` : l'avion du chef, rouge. */
export function planeSprite(frame: number, small = false): HTMLCanvasElement {
  const g = new Spr(46, 34), col = small ? '#c84a3a' : '#c0c8d0', w = small ? '#e8dcc0' : '#98a4b0';
  g.poly([16, 13, 23, 13, 17, 1, 12, 1], shadeHex(w, 0.85)); g.poly([4, 14, 10, 14, 5, 6, 2, 6], shadeHex(col, 0.8));
  g.poly([2, 15, 8, 12, 34, 11, 41, 15, 36, 20, 8, 19], col, false); g.line(6, 13.4, 36, 12.4, 1.2, shadeHex(col, 1.25)); g.line(6, 18.6, 36, 19, 1, shadeHex(col, 0.7));
  g.poly([31, 12, 35, 12, 38, 15, 32, 15], '#8ac0dc'); if (small) g.box(8, 15.4, 24, 1.4, '#f0e4c8'); else for (let x = 11; x < 30; x += 4) g.box(x, 14, 2, 1.8, '#4a6a80');
  g.poly([14, 18, 23, 18, 15, 32, 9, 32], w); g.line(23, 18, 15, 32, 0.8, shadeHex(w, 1.2)); g.poly([3, 11, 7, 13, 6, 3, 2, 3], shadeHex(col, 1.05));
  for (const [x, y] of small ? [[41.5, 15.5]] : [[24, 6], [23, 26]]) { g.box(x - 6, y - 1.6, 6, 3.6, '#5a646e', 'h'); if (frame) g.ell(x, y, 1, 5, '#dce4ec', false, 0); else g.line(x, y - 5, x, y + 5, 1, '#3a4048'); }
  return g.canvas();
}

// ---------------------------------------------------------------------------------------------- grands projets
/** Raffinerie géante (7 × 7 cases, 140 × 176) : p = 0 à 8. */
export function raffgeanteSprite(p: number): HTMLCanvasElement {
  const g = new Spr(142, 180), by = 176; g.shadow(80, by, 66, 11, 0.4);
  sideWall(g, 116, by, by - 7, 18, BE); g.box(4, by - 7, 112, 7, BE, 'h'); g.poly([4, by - 7, 116, by - 7, 134, by - 17, 22, by - 17], '#b8b4a6', false);
  if (p >= 1) { for (const x of [12, 34, 56, 78, 100]) { g.box(x, by - 15, 3, 9, '#5a646e'); } g.line(10, by - 15, 112, by - 15, 1.6, '#5a6a72'); }
  if (p >= 2) { tank(g, 20, by - 10, 14, 26, '#e0e4e8'); g.box(6, by - 26, 28, 4, '#c8902e', 'cyl'); }
  if (p >= 3) { tank(g, 104, by - 14, 13, 22, '#d8dce0'); g.box(91, by - 27, 26, 3, '#5a8a7a', 'cyl'); }
  if (p >= 4) { column(g, 42, by - 112, by - 12, 13); }
  if (p >= 5) { column(g, 62, by - 136, by - 14, 15, '#a8b4c0'); for (let k = 0; k < 4; k++) g.line(55, by - 40 - k * 20, 62, by - 40 - k * 20, 1.8, k % 2 ? '#c8902e' : '#5a8a7a'); }
  if (p >= 6) { for (const [x, y] of [[90, by - 44], [112, by - 50]] as const) { for (const s of [-6, 0, 6]) g.line(x + s, y + 6, x + s, y + 24, 1.4, '#5a646e'); g.ell(x, y, 11, 10.4, '#d0d8e0', true); g.line(x - 11, y, x + 10, y, 0.7, '#8a949e'); } hall(g, 34, 78, by - 6, 15, 8, BR, 'shed', p >= 8 ? 1 : 0); }
  if (p >= 7) { g.poly([123, by - 14, 126, by - 156, 129, by - 156, 133, by - 14], '#8a949e'); for (let y = by - 146; y < by - 18; y += 10) { g.line(123.6, y + 10, 131, y, 0.7, '#4a545e'); g.line(125, y, 132, y + 10, 0.7, '#4a545e'); } stack(g, 82, by - 118, by - 12, 8, '#c86a50'); g.box(82, by - 112, 8, 5, '#f0ece0', 'cyl'); g.box(82, by - 100, 8, 5, '#f0ece0', 'cyl'); }
  if (p < 8) for (let k = 0; k < 6; k++) { const x = 10 + k * 20, h = 16 + p * 9; g.line(x, by - 8, x, by - 8 - h, 1.1, '#8a6a44'); g.line(x - 7, by - 8 - h * 0.6, x + 7, by - 8 - h * 0.6, 1, '#8a6a44'); }
  else { g.ell(127, by - 163, 5, 8, '#ff8a2a'); g.ell(126.4, by - 161, 3, 5.4, '#ffd060'); g.ell(126, by - 160, 1.5, 3, '#fff8d0'); puff(g, 86, by - 124, 4); for (let k = 0; k < 9; k++) g.dot(12 + k * 12, by - 9, '#fff0a0', 1.3); }
  return g.canvas();
}
/** Tour Tesla (5 × 5 cases, 108 × 178) : p = 0 à 8. */
export function teslaSprite(p: number, frame = 0): HTMLCanvasElement {
  const g = new Spr(110, 182), by = 178, cx = 46; g.shadow(60, by, 48, 9, 0.4);
  sideWall(g, 84, by, by - 14, 14, BR); g.box(6, by - 14, 78, 14, BR, 'h'); for (let y = by - 11; y < by; y += 3) g.line(6, y, 84, y, 0.5, shadeHex(BR, 0.72)); g.poly([6, by - 14, 84, by - 14, 98, by - 21.6, 20, by - 21.6], '#a8a498', false);
  for (let x = 11; x < 80; x += 12) { g.box(x, by - 10, 7, 10, '#2e3c4a'); g.ell(x + 3.5, by - 10, 3.5, 2.4, '#2e3c4a'); if (p >= 8) g.box(x + 1, by - 8, 5, 5, '#f4d878'); }
  const top = by - 20 - Math.min(p, 5) / 5 * 100, wAt = (y: number) => 24 - (by - 20 - y) * 0.155;
  if (p >= 1) { for (const s of [-1, 1]) { g.line(cx + s * 24, by - 20, cx + s * wAt(top), top, 2.4, s < 0 ? '#c0c8d0' : '#8a949e'); g.line(cx + 8 + s * 20, by - 24, cx + 5 + s * wAt(top) * 0.8, top, 1.2, '#6a7480'); } for (let y = by - 20, k = 0; y > top + 6; y -= 12, k++) { const y1 = Math.max(top, y - 12), a = wAt(y), b = wAt(y1); g.line(cx - a, y, cx + b, y1, 0.9, '#98a2ac'); g.line(cx + a, y, cx - b, y1, 0.9, '#98a2ac'); g.line(cx - b, y1, cx + b, y1, 1.2, '#a8b2bc'); } }
  if (p >= 6) { g.box(cx - 5, by - 118, 10, 98, '#c07030', 'cyl'); for (let y = by - 116; y < by - 20; y += 2.4) g.line(cx - 5, y, cx + 4, y, 0.5, '#7a3e14'); }
  if (p >= 7) { g.ell(cx, by - 128, 30, 15, '#b87a4a', true); g.box(cx - 30, by - 128, 60, 8, '#a86a3c', 'cyl'); g.ell(cx, by - 121, 30, 5, '#7a4824'); for (let k = -2; k <= 2; k++) g.line(cx + k * 5, by - 142 + Math.abs(k) * 1.5, cx + k * 13, by - 121, 0.8, '#d89a66'); g.line(cx, by - 142, cx, by - 152, 1.4, '#c0c8d0'); g.ell(cx, by - 153, 2.6, 2.6, '#e8f0f8', true); }
  if (p < 8) for (const x of [10, 28, 64, 82]) { const h = 14 + p * 11; g.line(x, by - 15, x, by - 15 - h, 1.1, '#8a6a44'); g.line(x - 6, by - 15 - h * 0.6, x + 6, by - 15 - h * 0.6, 1, '#8a6a44'); }
  else { const s = frame * 3 + 1; bolt(g, cx - 28, by - 126, 4, by - 100, s); bolt(g, cx + 28, by - 126, 100, by - 96, s + 1); bolt(g, cx, by - 153, cx - 30, by - 176, s + 2, '#ffffff'); bolt(g, cx, by - 153, cx + 34, by - 170, s + 3, '#ffffff'); bolt(g, cx + 20, by - 122, 92, by - 60, s + 4); }
  return g.canvas();
}
