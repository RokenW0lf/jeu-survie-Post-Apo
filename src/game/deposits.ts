/**
 * Gisements des âges modernes, ajoutés après coup : ils ne se posent que sur des cases que l'ancienne génération laissait
 * vides, et restent cachés jusqu'à la découverte qui les révèle (voir HIDDEN_BY). Les anciennes parties ne changent pas.
 */
import { fbm, hash2, vnoise } from './rng';

const G = 44; // une nappe de pétrole possible par carré de 44 × 44 cases
export class Nappes {
  private cells = new Map<string, { x: number; y: number; r: number } | null>();
  /** `sure` : nappes garanties (on ne doit jamais être bloqué) ; `cx, cy, min` : aucune nappe trop près du camp. */
  constructor(private seed: number, private cx: number, private cy: number, private min: number, public sure: { x: number; y: number; r: number }[]) {}
  private cell(gx: number, gy: number) {
    const k = `${gx},${gy}`; let c = this.cells.get(k); if (c !== undefined) return c;
    const s = this.seed; c = null;
    if (hash2(gx, gy, s + 700) < 0.34) {
      const x = gx * G + 6 + hash2(gx, gy, s + 701) * (G - 12), y = gy * G + 6 + hash2(gx, gy, s + 702) * (G - 12);
      if (Math.hypot(x - this.cx, y - this.cy) > this.min) c = { x, y, r: 2.4 + hash2(gx, gy, s + 703) * 1.8 };
    }
    this.cells.set(k, c); return c;
  }
  /** Richesse (0 = rien, 1 à 3) de la nappe sur une case. */
  at(x: number, y: number) {
    let best = 0;
    const test = (p: { x: number; y: number; r: number }) => { const d = Math.hypot(x - p.x, y - p.y) / p.r + (vnoise(x / 2.2, y / 2.2, this.seed + 705) - 0.5) * 0.6; if (d < 1) best = Math.max(best, 1 + Math.floor((1 - d) * 2.99)); };
    for (const p of this.sure) if (Math.abs(x - p.x) < 8 && Math.abs(y - p.y) < 8) test(p);
    const gx = Math.floor(x / G), gy = Math.floor(y / G), c = this.cell(gx, gy); if (c) test(c);
    return best;
  }
}
/** Bauxite au pied des montagnes (richesse 0 à 3). */
export const bauxiteAt = (x: number, y: number, seed: number) => { const b = fbm(x / 7, y / 7, seed + 341); return b > 0.58 ? Math.min(3, 1 + Math.floor((b - 0.58) * 16)) : 0; };
/** Uranium, plus rare, en petites poches (richesse 0 à 3). */
export const uraniumAt = (x: number, y: number, seed: number) => { const b = fbm(x / 6, y / 6, seed + 347); return b > 0.615 ? Math.min(3, 1 + Math.floor((b - 0.615) * 18)) : 0; };
/** Cherche en spirale, autour de (px, py), un rond de terrain libre pour une nappe garantie. */
export function freeSpot(px: number, py: number, free: (x: number, y: number) => boolean, max = 60): { x: number; y: number; r: number } | null {
  for (let d = 0; d <= max; d += 2) for (let a = 0; a < Math.max(1, d * 2); a++) {
    const t = a / Math.max(1, d * 2) * Math.PI * 2, x = Math.round(px + Math.cos(t) * d), y = Math.round(py + Math.sin(t) * d);
    let ok = true; for (let j = -3; j <= 3 && ok; j++) for (let i = -3; i <= 3; i++) if (!free(x + i, y + j)) { ok = false; break; }
    if (ok) return { x, y, r: 3.4 };
  }
  return null;
}
