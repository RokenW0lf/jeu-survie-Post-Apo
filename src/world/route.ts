/**
 * Itinéraire de voyage sur la grande carte (façon Day R) : A* sur une grille grossière.
 * Les routes sont rapides et franchissent les rivières (ponts) ; les petits cours d'eau se passent à gué ;
 * la mer, les lacs, les grandes rivières sans pont et les sommets sont infranchissables.
 */
import { biomeOf, distPoly, fields, lakeR, riversIn, roadsIn } from './gen';

export const TRAVEL_TILES_PER_HOUR = 650;   // ~3,3 km/h en moyenne avec les pauses (1 tuile ≈ 5 m)
export interface Route { ok: boolean; why?: string; pts: number[]; mins: number[]; dist: number; minutes: number; }

const COST: Record<string, number> = { grass: 1, dry: 1, field: 1.05, urban: 1.15, sand: 1.15, tundra: 1.15, forest: 1.4, pine: 1.35, swamp: 2.3, rock: 1.8, snow: 1.6, toxic: 1.3, ash: 1.5 };

/** dig : la joueuse a une pioche et peut se frayer un passage dans les hauts sommets (très lent). */
/** boat : la joueuse a une barque, l'eau devient praticable (et rapide). */
export function planRoute(sx: number, sy: number, gx: number, gy: number, seed: number, dig = false, boat = false): Route {
  const span = Math.max(Math.abs(gx - sx), Math.abs(gy - sy));
  const cs = Math.max(3, Math.ceil((span + 160) / 380));
  const pad = Math.max(60, span * 0.35);
  const bx0 = Math.min(sx, gx) - pad, by0 = Math.min(sy, gy) - pad, bx1 = Math.max(sx, gx) + pad, by1 = Math.max(sy, gy) + pad;
  const W = Math.ceil((bx1 - bx0) / cs), H = Math.ceil((by1 - by0) / cs);
  const cost = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const b = biomeOf(fields(bx0 + (i + 0.5) * cs, by0 + (j + 0.5) * cs, seed));
    cost[j * W + i] = b === 'peak' ? (dig ? 9 : Infinity) : (b === 'deep' || b === 'shallow') ? (boat ? 0.8 : Infinity) : COST[b] ?? Infinity;
  }
  const cellsNear = (pts: number[], w: number, fn: (k: number, d: number) => void) => {
    let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
    for (let q = 0; q < pts.length; q += 2) { mnx = Math.min(mnx, pts[q]); mxx = Math.max(mxx, pts[q]); mny = Math.min(mny, pts[q + 1]); mxy = Math.max(mxy, pts[q + 1]); }
    const r = w / 2 + cs * 0.75;
    for (let j = Math.max(0, Math.floor((mny - r - by0) / cs)); j <= Math.min(H - 1, Math.floor((mxy + r - by0) / cs)); j++)
      for (let i = Math.max(0, Math.floor((mnx - r - bx0) / cs)); i <= Math.min(W - 1, Math.floor((mxx + r - bx0) / cs)); i++) {
        const d = distPoly(bx0 + (i + 0.5) * cs, by0 + (j + 0.5) * cs, pts);
        if (d < r) fn(j * W + i, d);
      }
  };
  for (const s of riversIn(bx0, by0, bx1, by1, seed)) {
    if (s.lake) {
      const L = s.lake;
      for (let j = Math.max(0, Math.floor((L.y - L.r * 1.4 - by0) / cs)); j <= Math.min(H - 1, Math.floor((L.y + L.r * 1.4 - by0) / cs)); j++)
        for (let i = Math.max(0, Math.floor((L.x - L.r * 1.4 - bx0) / cs)); i <= Math.min(W - 1, Math.floor((L.x + L.r * 1.4 - bx0) / cs)); i++) {
          const x = bx0 + (i + 0.5) * cs, y = by0 + (j + 0.5) * cs;
          if (Math.hypot(x - L.x, y - L.y) < lakeR(L, x, y, seed)) cost[j * W + i] = boat ? 0.8 : Infinity;
        }
    } else if (s.w >= 1) cellsNear(s.pts, s.w, k => { cost[k] = boat ? Math.min(cost[k], 0.8) : s.deep ? Infinity : Math.max(cost[k], 3.2); });
  }
  for (const r of roadsIn(bx0, by0, bx1, by1, seed, false)) cellsNear(r.pts, r.w, k => { if (cost[k] !== Infinity || true) cost[k] = r.kind === 'dirt' ? 0.75 : 0.6; });
  // le départ et l'arrivée doivent être accessibles
  const cell = (x: number, y: number) => [Math.floor((x - bx0) / cs), Math.floor((y - by0) / cs)];
  const [si, sj] = cell(sx, sy);
  let [gi, gj] = cell(gx, gy);
  cost[sj * W + si] = Math.min(cost[sj * W + si], 1.5);
  if (!isFinite(cost[gj * W + gi])) {
    let best = -1, bd = Infinity;
    for (let j = Math.max(0, gj - 4); j <= Math.min(H - 1, gj + 4); j++) for (let i = Math.max(0, gi - 4); i <= Math.min(W - 1, gi + 4); i++)
      if (isFinite(cost[j * W + i])) { const d = (i - gi) ** 2 + (j - gj) ** 2; if (d < bd) { bd = d; best = j * W + i; } }
    if (best < 0) return { ok: false, why: boat ? 'Impossible d\'aller là : hauts sommets infranchissables.' : dig ? 'Impossible d\'aller là : il faudrait traverser la mer (fabrique une barque, technologie Navigation).' : 'Impossible d\'aller là : mer ou hauts sommets. Avec une pioche, tu pourrais creuser un passage.', pts: [], mins: [], dist: 0, minutes: 0 };
    gi = best % W; gj = Math.floor(best / W);
  }
  // A* avec tas binaire
  const N = W * H, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap: number[] = [], hf: number[] = [];
  const push = (k: number, f: number) => {
    heap.push(k); hf.push(f); let i = heap.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; }
  };
  const pop = () => {
    const top = heap[0], lk = heap.pop()!, lf = hf.pop()!;
    if (heap.length) {
      heap[0] = lk; hf[0] = lf; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; }
    }
    return top;
  };
  const hh = (i: number, j: number) => Math.hypot(i - gi, j - gj) * 0.6;
  const s0 = sj * W + si, goal = gj * W + gi;
  g[s0] = 0; push(s0, hh(si, sj));
  let found = false, iter = 0;
  while (heap.length && iter++ < 400000) {
    const k = pop();
    if (closed[k]) continue;
    closed[k] = 1;
    if (k === goal) { found = true; break; }
    const ci = k % W, cj = (k - ci) / W;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const nk = nj * W + ni, c = cost[nk];
      if (!isFinite(c) || closed[nk]) continue;
      const ng = g[k] + (di && dj ? 1.414 : 1) * (c + cost[k]) / 2;
      if (ng < g[nk]) { g[nk] = ng; from[nk] = k; push(nk, ng + hh(ni, nj)); }
    }
  }
  if (!found) return { ok: false, why: dig ? 'Aucun chemin praticable : la mer ou un lac bloque le passage (bateau pas encore disponible).' : 'Aucun chemin praticable : mer, lac ou hauts sommets. Une pioche permet de creuser à travers la montagne.', pts: [], mins: [], dist: 0, minutes: 0 };
  const cells: number[] = [];
  for (let k = goal; k !== -1; k = from[k]) cells.push(k);
  cells.reverse();
  const pts: number[] = [sx, sy], mins: number[] = [0];
  let dist = 0, minutes = 0, px = sx, py = sy;
  const ex = Math.abs(gi - Math.floor((gx - bx0) / cs)) + Math.abs(gj - Math.floor((gy - by0) / cs)) === 0 ? gx : bx0 + (gi + 0.5) * cs;
  const ey = ex === gx ? gy : by0 + (gj + 0.5) * cs;
  for (let n = 1; n < cells.length; n++) {
    const k = cells[n], i = k % W, j = (k - i) / W;
    const last = n === cells.length - 1;
    const x = last ? ex : bx0 + (i + 0.5) * cs, y = last ? ey : by0 + (j + 0.5) * cs;
    const d = Math.hypot(x - px, y - py);
    dist += d; minutes += d * cost[k] / TRAVEL_TILES_PER_HOUR * 60;
    pts.push(x, y); mins.push(minutes);
    px = x; py = y;
  }
  return { ok: true, pts, mins, dist, minutes };
}
