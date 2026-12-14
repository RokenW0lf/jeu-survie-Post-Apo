/**
 * Carte : sol et ressources, générés à partir d'une graine (même graine → même carte).
 * Prototype : carte de 160 × 160 tuiles, le camp au centre.
 */
import { NodeId } from './data';
import { fbm, hash2, vnoise } from './rng';

export const W = 160, H = 160, TILE = 16;
export type Ground = 0 | 1 | 2 | 3 | 4; // herbe, terre, sable, eau peu profonde, eau profonde
export const NODE_IDS: NodeId[] = ['arbre', 'rocher', 'silex', 'buisson', 'herbes', 'argile'];

export interface World { seed: number; ground: Uint8Array; node: Uint8Array /* 0 = rien, sinon index+1 dans NODE_IDS */; camp: { x: number; y: number } }

export const isWater = (g: number) => g >= 3;

export function generate(seed: number): World {
  const ground = new Uint8Array(W * H), node = new Uint8Array(W * H);
  const cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    // lacs et rivière, jamais au centre (le camp)
    const dC = Math.hypot(x - cx, y - cy);
    let wet = fbm(x / 38, y / 38, seed + 1) - 0.62 - Math.max(0, 16 - dC) * 0.03;
    const river = Math.abs(fbm(x / 60, y / 60, seed + 2) - 0.5) - 0.018 + (dC < 14 ? 1 : 0);
    if (river < 0) wet = Math.max(wet, 0.02 - river * 0.5);
    ground[i] = wet > 0.05 ? 4 : wet > 0 ? 3 : wet > -0.025 ? 2 : vnoise(x / 9, y / 9, seed + 3) > 0.7 ? 1 : 0;
  }
  // ressources : bosquets, éboulis, silex, buissons, hautes herbes, glaise au bord de l'eau
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, g = ground[i];
    if (isWater(g)) continue;
    const dC = Math.hypot(x - cx, y - cy);
    if (dC < 3.2) continue; // emplacement du camp
    const nearWater = [-1, 0, 1].some(a => [-1, 0, 1].some(b => isWater(ground[(y + b) * W + x + a])));
    const h = hash2(x, y, seed + 9);
    const forest = fbm(x / 14, y / 14, seed + 10), rocks = fbm(x / 11, y / 11, seed + 11), flint = vnoise(x / 6, y / 6, seed + 12);
    const bush = vnoise(x / 7, y / 7, seed + 13), grass = vnoise(x / 8, y / 8, seed + 14);
    let n: NodeId | null = null;
    if (nearWater && g === 2 && h < 0.55) n = 'argile';
    else if (g === 2) n = null;
    else if (forest > 0.6 && h < (forest - 0.56) * 1.8) n = 'arbre';
    else if (rocks > 0.62 && h < (rocks - 0.55) * 2.6) n = 'rocher';
    else if (flint > 0.82 && h < 0.5) n = 'silex';
    else if (bush > 0.78 && h < 0.4) n = 'buisson';
    else if (grass > 0.76 && h < 0.45) n = 'herbes';
    else if (h < 0.012) n = 'arbre';
    if (n) node[i] = NODE_IDS.indexOf(n) + 1;
  }
  // de quoi démarrer près du camp : un bosquet, des rochers, du silex, des baies, des herbes, de la glaise
  const starter: [NodeId, number, number, number][] = [['arbre', 7, -4, 7], ['arbre', -8, 5, 6], ['rocher', -6, -7, 5], ['silex', 9, 6, 3], ['buisson', 3, 9, 4], ['herbes', -10, -1, 4]];
  for (const [n, ox, oy, k] of starter) {
    let placed = 0;
    for (let r = 0; r < 4 && placed < k; r++) for (let a = 0; a < 12 && placed < k; a++) {
      const x = Math.round(cx + ox + Math.cos(a * 0.52 + r) * r * 1.2), y = Math.round(cy + oy + Math.sin(a * 0.52 + r) * r * 1.2), i = y * W + x;
      if (isWater(ground[i]) || node[i]) continue;
      node[i] = NODE_IDS.indexOf(n) + 1; placed++;
    }
  }
  // glaise garantie : une petite mare avec ses berges à une quinzaine de tuiles
  const px = Math.round(cx - 14), py = Math.round(cy + 11);
  for (let y = py - 3; y <= py + 3; y++) for (let x = px - 4; x <= px + 4; x++) {
    const d = Math.hypot((x - px) / 1.3, y - py), i = y * W + x;
    if (d < 1.8) { ground[i] = 3; node[i] = 0; } else if (d < 3) { ground[i] = 2; node[i] = hash2(x, y, seed + 20) < 0.7 ? NODE_IDS.indexOf('argile') + 1 : 0; }
  }
  return { seed, ground, node, camp: { x: Math.round(cx) - 1, y: Math.round(cy) - 1 } };
}

export const nodeAt = (w: World, x: number, y: number): NodeId | null => {
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const n = w.node[y * W + x]; return n ? NODE_IDS[n - 1] : null;
};
export const groundAt = (w: World, x: number, y: number): Ground => (x < 0 || y < 0 || x >= W || y >= H) ? 4 : w.ground[y * W + x] as Ground;
