/**
 * Tuiles de la grande carte (128 × 128 px), à plusieurs niveaux de zoom.
 * lvl = nombre de tuiles du monde par pixel (1, 2, 4… 32). Sans DOM : utilisable dans un worker.
 * Style « vieille carte » : couleurs adoucies, relief ombré, routes et rivières tracées par-dessus.
 */
import { hash2 } from '../core/rng';
import { vnoise } from './noise';
import { Biome, biomeOf, fields, heightAt, inBuilding, lakeR, layout, riversIn, roadsIn, SEA, settlementsIn, sitesIn } from './gen';

export const MT = 128;
type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const MP: Record<Biome, C3> = {
  deep: hex('#3d5866'), shallow: hex('#557380'), sand: hex('#b8a881'), grass: hex('#8a9462'), dry: hex('#a39a6a'), forest: hex('#5f7350'),
  pine: hex('#566a50'), swamp: hex('#738070'), rock: hex('#958d7e'), snow: hex('#d6d8d4'), toxic: hex('#8a6a50'), ash: hex('#4a4038'),
  peak: hex('#7c766c'), field: hex('#a89a68'), urban: hex('#8a8070'), tundra: hex('#a4a084'),
};

export function paintMapTile(lvl: number, tx: number, ty: number, seed: number): Uint8ClampedArray {
  const S = MT, x0 = tx * S * lvl, y0 = ty * S * lvl, x1 = x0 + S * lvl, y1 = y0 + S * lvl;
  const out = new Uint8ClampedArray(S * S * 4);
  // altitudes sur une grille (S+2)² pour l'ombrage
  const E = new Float32Array((S + 2) * (S + 2));
  for (let j = 0; j < S + 2; j++) for (let i = 0; i < S + 2; i++) E[j * (S + 2) + i] = heightAt(x0 + (i - 0.5) * lvl, y0 + (j - 0.5) * lvl, seed);
  const shadeK = 34 / Math.sqrt(lvl);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const wx = x0 + (i + 0.5) * lvl, wy = y0 + (j + 0.5) * lvl;
    const f = fields(wx, wy, seed), b = biomeOf(f);
    let c = MP[b];
    if (b === 'deep' || b === 'shallow') {
      const dep = Math.min(1, (SEA - f.e) * 5);
      c = [c[0] - dep * 18, c[1] - dep * 16, c[2] - dep * 10];
      if (SEA - f.e < 0.008) c = [c[0] + 20, c[1] + 20, c[2] + 16];
    } else {
      const e0 = E[(j + 1) * (S + 2) + i], e1 = E[(j + 1) * (S + 2) + i + 2], e2 = E[j * (S + 2) + i + 1], e3 = E[(j + 2) * (S + 2) + i + 1];
      const sh = Math.max(0.62, Math.min(1.32, 1 + ((e0 - e1) + (e2 - e3)) * shadeK));
      c = [c[0] * sh, c[1] * sh, c[2] * sh];
      if (b === 'peak') { if (f.e - SEA > 0.55) c = [226, 228, 226]; else if ((i + j) % 3 === 0) c = [c[0] * 0.75, c[1] * 0.75, c[2] * 0.75]; }
      if ((b === 'forest' || b === 'pine') && lvl <= 4 && hash2(Math.floor(wx / 3), Math.floor(wy / 3), seed + 9) < 0.35) c = [c[0] * 0.82, c[1] * 0.86, c[2] * 0.8];
    }
    const g = 0.95 + 0.08 * hash2(i + tx * S, j + ty * S, 77) + 0.04 * (vnoise(wx / (40 * lvl), wy / (40 * lvl), 3) - 0.5);
    const k = (j * S + i) * 4;
    out[k] = c[0] * g; out[k + 1] = c[1] * g; out[k + 2] = c[2] * g; out[k + 3] = 255;
  }
  // ---- tracés ----
  const WATER = hex('#4a6c80');
  const plot = (px: number, py: number, c: C3, a: number) => {
    if (px < 0 || py < 0 || px >= S || py >= S || a <= 0) return;
    const k = (py * S + px) * 4; a = Math.min(1, a);
    out[k] += (c[0] - out[k]) * a; out[k + 1] += (c[1] - out[k + 1]) * a; out[k + 2] += (c[2] - out[k + 2]) * a;
  };
  const poly = (pts: number[], w0: number, w1: number, c: C3, dash = 0) => {
    const nseg = pts.length / 2 - 1;
    for (let q = 0; q + 3 < pts.length; q += 2) {
      const ax = (pts[q] - x0) / lvl, ay = (pts[q + 1] - y0) / lvl, bx = (pts[q + 2] - x0) / lvl, by = (pts[q + 3] - y0) / lvl;
      const wa = w0 + (w1 - w0) * (q / 2) / nseg, wb = w0 + (w1 - w0) * (q / 2 + 1) / nseg, hw = Math.max(wa, wb) / 2 + 1;
      const mnx = Math.max(0, Math.floor(Math.min(ax, bx) - hw)), mxx = Math.min(S - 1, Math.ceil(Math.max(ax, bx) + hw));
      const mny = Math.max(0, Math.floor(Math.min(ay, by) - hw)), mxy = Math.min(S - 1, Math.ceil(Math.max(ay, by) + hw));
      if (mnx > mxx || mny > mxy) continue;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      for (let py = mny; py <= mxy; py++) for (let px = mnx; px <= mxx; px++) {
        let t = ((px + 0.5 - ax) * dx + (py + 0.5 - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (dash && Math.floor((ax + dx * t) * 0.5 + (ay + dy * t) * 0.5) % dash === 0) continue;
        const d = Math.hypot(ax + dx * t - px - 0.5, ay + dy * t - py - 0.5), hwp = (wa + (wb - wa) * t) / 2;
        if (c === WATER && E[(py + 1) * (S + 2) + px + 1] < SEA) continue; // pas de rivière dessinée sur la mer
        plot(px, py, c, hwp + 0.5 - d);
      }
    }
  };
  // localités : zones bâties
  const towns = settlementsIn(x0 - 70, y0 - 70, x1 + 70, y1 + 70, seed);
  for (const s of towns) {
    const cx = (s.x - x0) / lvl, cy = (s.y - y0) / lvl, r = s.r / lvl * (s.kind === 'village' ? 0.8 : 1);
    for (let py = Math.max(0, Math.floor(cy - r - 2)); py <= Math.min(S - 1, cy + r + 2); py++)
      for (let px = Math.max(0, Math.floor(cx - r - 2)); px <= Math.min(S - 1, cx + r + 2); px++) {
        const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy);
        if (lvl <= 2 && s.kind === 'village') continue;
        plot(px, py, s.kind === 'village' ? hex('#8a7058') : hex('#7e766a'), Math.min(0.85, r + 0.6 - d));
      }
  }
  // rivières et lacs
  const minW = lvl <= 2 ? 0 : lvl <= 4 ? 1.2 : lvl <= 8 ? 2 : lvl <= 16 ? 3.2 : 4.5;
  for (const s of riversIn(x0, y0, x1, y1, seed)) {
    if (s.lake) {
      if (s.lake.r < lvl * 0.8) continue;
      const L = s.lake, cx = (L.x - x0) / lvl, cy = (L.y - y0) / lvl, rr = L.r * 1.4 / lvl + 1;
      for (let py = Math.max(0, Math.floor(cy - rr)); py <= Math.min(S - 1, cy + rr); py++)
        for (let px = Math.max(0, Math.floor(cx - rr)); px <= Math.min(S - 1, cx + rr); px++) {
          const wx = x0 + (px + 0.5) * lvl, wy = y0 + (py + 0.5) * lvl;
          const d = Math.hypot(wx - L.x, wy - L.y), r = lakeR(L, wx, wy, seed);
          plot(px, py, MP.shallow, (r - d) / lvl + 0.5);
        }
      continue;
    }
    if (s.w < minW) continue;
    poly(s.pts, Math.max(0.5, s.w0 / lvl), Math.max(lvl <= 4 ? 0.8 : 1, s.w / lvl), WATER);
  }
  // routes
  const showDirt = lvl <= 8, showStreets = lvl <= 2;
  for (const r of roadsIn(x0, y0, x1, y1, seed, showStreets)) {
    if (r.kind === 'dirt' && !showDirt) continue;
    if (r.kind === 'street') { poly(r.pts, r.w / lvl, r.w / lvl, hex('#5e584e')); continue; }
    const w = r.kind === 'highway' ? Math.max(1.8, r.w / lvl) : r.kind === 'road' ? Math.max(1.3, r.w / lvl) : Math.max(0.9, r.w / lvl);
    if (r.kind === 'highway') poly(r.pts, w + 1.2, w + 1.2, hex('#3a2a20'));
    poly(r.pts, w, w, r.kind === 'highway' ? hex('#b0503a') : r.kind === 'road' ? hex('#c09a62') : hex('#8a7456'), r.kind === 'dirt' && lvl >= 4 ? 3 : 0);
  }
  // bâtiments (zoom proche)
  if (lvl <= 2) {
    const B = towns.flatMap(s => layout(s, seed).buildings).concat(sitesIn(x0 - 20, y0 - 20, x1 + 20, y1 + 20, seed).flatMap(s => s.buildings));
    for (const b of B) {
      const bx = (b.x - x0) / lvl, by = (b.y - y0) / lvl, bw = b.w / lvl, bh = b.h / lvl;
      for (let py = Math.max(0, Math.floor(by)); py < Math.min(S, Math.ceil(by + bh)); py++)
        for (let px = Math.max(0, Math.floor(bx)); px < Math.min(S, Math.ceil(bx + bw)); px++)
          if (inBuilding(b, x0 + (px + 0.5) * lvl, y0 + (py + 0.5) * lvl, 0.3)) plot(px, py, b.style === 'panel' ? hex('#4a4640') : hex('#5a3e30'), 0.9);
    }
  }
  return out;
}
