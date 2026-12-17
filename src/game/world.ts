/**
 * Carte : sol, forêts et gisements, générés à partir d'une graine (même graine → même carte).
 *
 * Inspiré de Mindustry / Shapez / Factorio :
 * - les gisements (pierre, silex, glaise, baies, herbes) sont AU SOL : on construit dessus, ils ne bloquent rien ;
 * - les forêts sont des bosquets d'arbres : construire sur un arbre l'abat (et rend du bois) ;
 * - autour du camp, une grande clairière libre ; les ressources sont en taches, de plus en plus riches
 *   et de plus en plus loin (il faut aller les chercher avec de longs sentiers).
 */
import { NodeId, PLACE_IDS, PlaceId } from './data';
import { fbm, hash2, vnoise } from './rng';

export const W = 192, H = 192, TILE = 16;
export type Ground = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // herbe, terre sèche, sable, eau peu profonde, eau profonde, prairie sombre, montagne, sommet
/** Rayon de la vallée de la préhistoire : au-delà, des montagnes qu'on ne franchira qu'aux âges suivants. */
export const VALLEY_R = 84;
export const NODE_IDS: NodeId[] = ['arbre', 'rocher', 'silex', 'buisson', 'herbes', 'argile', 'vcuivre', 'vetain', 'vfer'];
/** Gisements posés au sol (tout sauf l'arbre). */
export const isDeposit = (n: NodeId | null) => !!n && n !== 'arbre';

export interface World {
  seed: number; ground: Uint8Array;
  node: Uint8Array;   // 0 = rien, sinon index+1 dans NODE_IDS
  rich: Uint8Array;   // richesse d'un gisement : 1 à 3
  camp: { x: number; y: number };
  /** Ruines à découvrir (3 × 3 tuiles, coin haut-gauche). */
  places: { id: PlaceId; x: number; y: number }[];
}
export const isWater = (g: number) => g === 3 || g === 4;
export const isMountain = (g: number) => g === 6 || g === 7;
/** Infranchissable à pied et inconstructible à cet âge : l'eau et la montagne. */
export const isBlocked = (g: number) => isWater(g) || isMountain(g);
/** Le chef ne passe ni la montagne ni l'eau profonde ; il traverse l'eau peu profonde à gué, lentement. */
export const heroBlocked = (g: number) => g === 4 || isMountain(g);

export function generate(seed: number): World {
  const ground = new Uint8Array(W * H), node = new Uint8Array(W * H), rich = new Uint8Array(W * H);
  const cx = W / 2, cy = H / 2;
  // sol : prairie, terre sèche, prairie sombre ; lacs et rivière loin du camp
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dC = Math.hypot(x - cx, y - cy);
    let wet = fbm(x / 40, y / 40, seed + 1) - 0.63 - Math.max(0, 24 - dC) * 0.02;
    const river = Math.abs(fbm(x / 70, y / 70, seed + 2) - 0.5) - 0.016 + (dC < 22 ? 1 : 0);
    if (river < 0) wet = Math.max(wet, 0.02 - river * 0.6);
    const dry = fbm(x / 26, y / 26, seed + 3), dark = fbm(x / 20, y / 20, seed + 4);
    ground[i] = wet > 0.05 ? 4 : wet > 0 ? 3 : wet > -0.022 ? 2 : dry > 0.62 ? 1 : dark > 0.6 ? 5 : 0;
  }
  // montagnes : les murs de la vallée (tout autour, au loin) et quelques chaînes à l'intérieur, jamais près du camp.
  // Les rivières gardent leur lit (gorges).
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dC = Math.hypot(x - cx, y - cy);
    if (isWater(ground[i]) || dC < 30) continue;
    const wall = dC - (VALLEY_R + (fbm(x / 18, y / 18, seed + 41) - 0.5) * 14);
    const ridge = 1 - Math.abs(fbm(x / 34, y / 34, seed + 40) * 2 - 1);
    const inner = ridge - 0.9 + (fbm(x / 9, y / 9, seed + 42) - 0.5) * 0.08 - Math.max(0, 40 - dC) * 0.004;
    if (wall > 0 || inner > 0) ground[i] = wall > 6 || inner > 0.045 ? 7 : 6;
  }
  // veines de cuivre et d'étain dans la roche, au bord des montagnes (on les creuse depuis le pied, à l'âge du bronze)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (ground[i] !== 6) continue;
    let foot = false; for (let j = -2; j <= 2 && !foot; j++) for (let k = -2; k <= 2; k++) { const g = ground[(y + j) * W + x + k]; if (g !== undefined && g < 6 && !isWater(g)) { foot = true; break; } }
    if (!foot) continue;
    const cu = fbm(x / 9, y / 9, seed + 120), sn = fbm(x / 7, y / 7, seed + 121);
    if (cu > 0.62) { node[i] = 7; rich[i] = Math.min(3, 1 + Math.floor((cu - 0.62) * 14)); }
    else if (sn > 0.68) { node[i] = 8; rich[i] = Math.min(3, 1 + Math.floor((sn - 0.68) * 16)); }
    // le fer (ajouté avec l'âge du fer) : seulement sur la roche restée libre, la carte des anciennes parties ne bouge pas
    else if (fbm(x / 8, y / 8, seed + 122) > 0.64) { const fe = fbm(x / 8, y / 8, seed + 122); node[i] = 9; rich[i] = Math.min(3, 1 + Math.floor((fe - 0.64) * 15)); }
  }
  const free = (x: number, y: number) => x > 1 && y > 1 && x < W - 2 && y < H - 2 && !isBlocked(ground[y * W + x]) && !node[y * W + x] && Math.hypot(x - cx, y - cy) > 8;
  /** Tache de gisement organique autour de (px, py), richesse plus forte au centre. */
  const patch = (n: NodeId, px: number, py: number, r: number, richMax: number) => {
    const id = NODE_IDS.indexOf(n) + 1;
    for (let y = Math.floor(py - r - 2); y <= py + r + 2; y++) for (let x = Math.floor(px - r - 2); x <= px + r + 2; x++) {
      const d = Math.hypot(x - px, y - py) / r + (vnoise(x / 2.5, y / 2.5, seed + id * 17) - 0.5) * 0.7;
      if (d > 1 || !free(x, y)) continue;
      if (n === 'argile' && ground[y * W + x] !== 2) continue;
      node[y * W + x] = id; rich[y * W + x] = Math.max(1, Math.min(richMax, 1 + Math.floor((1 - d) * richMax * 1.2)));
    }
  };
  // forêts : bosquets denses, jamais dans la clairière du camp
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const dC = Math.hypot(x - cx, y - cy); if (dC < 11 || isBlocked(ground[y * W + x])) continue;
    const f = fbm(x / 16, y / 16, seed + 10), h = hash2(x, y, seed + 11);
    if (f > 0.6 && h < (f - 0.55) * 2.4) { node[y * W + x] = 1; rich[y * W + x] = 1; }
    else if (h < 0.006 && ground[y * W + x] !== 2) { node[y * W + x] = 1; rich[y * W + x] = 1; }
  }
  // un bosquet garanti à la lisière de la clairière
  { const a = hash2(1, 2, seed) * 6.28, px = cx + Math.cos(a) * 14, py = cy + Math.sin(a) * 14;
    for (let y = Math.floor(py - 3); y <= py + 3; y++) for (let x = Math.floor(px - 3); x <= px + 3; x++)
      if (Math.hypot(x - px, y - py) < 2.8 && !isBlocked(ground[y * W + x]) && hash2(x, y, seed + 12) < 0.8) { node[y * W + x] = 1; rich[y * W + x] = 1; } }
  // gisements : quelques taches proches et pauvres, puis plus loin et plus riches (anneaux autour du camp)
  const ring = (n: NodeId, count: number, dMin: number, dMax: number, rMin: number, rMax: number, richMax: number, salt: number) => {
    for (let k = 0; k < count; k++) {
      const a = hash2(k, salt, seed + 30) * Math.PI * 2, d = dMin + hash2(k, salt, seed + 31) * (dMax - dMin);
      let px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      if (n === 'argile') { // la glaise se trouve au bord de l'eau : on cherche une berge proche
        let best: [number, number] | null = null, bd = 1e9;
        for (let y = Math.max(2, Math.floor(py - 25)); y < Math.min(H - 2, py + 25); y++) for (let x = Math.max(2, Math.floor(px - 25)); x < Math.min(W - 2, px + 25); x++)
          if (ground[y * W + x] === 2) { const dd = Math.hypot(x - px, y - py); if (dd < bd) { bd = dd; best = [x, y]; } }
        if (!best) continue; [px, py] = best;
      }
      patch(n, px, py, rMin + hash2(k, salt, seed + 32) * (rMax - rMin), richMax);
    }
  };
  ring('rocher', 2, 12, 16, 1.6, 2.2, 1, 1);
  ring('buisson', 1, 13, 17, 1.5, 2, 1, 2);
  ring('herbes', 1, 14, 18, 1.6, 2.2, 1, 3);
  ring('silex', 3, 22, 34, 1.6, 2.6, 2, 4);
  ring('rocher', 5, 22, 40, 2, 3.2, 2, 5);
  ring('buisson', 4, 22, 40, 1.8, 2.8, 2, 6);
  ring('herbes', 4, 22, 40, 2, 3, 2, 7);
  ring('argile', 4, 20, 50, 1.6, 2.6, 2, 8);
  ring('silex', 5, 40, 80, 2.4, 3.6, 3, 9);
  ring('rocher', 7, 40, 85, 2.6, 4, 3, 10);
  ring('buisson', 5, 40, 85, 2.4, 3.4, 3, 11);
  ring('herbes', 5, 40, 85, 2.4, 3.4, 3, 12);
  ring('argile', 5, 45, 85, 2.2, 3.4, 3, 13);
  // lieux à découvrir : loin du camp, chacun dans une direction différente (la carte elle-même ne change pas)
  const places: World['places'] = [];
  // ce que le chef peut atteindre à pied depuis le camp : les lieux sont toujours atteignables
  const reach = new Uint8Array(W * H); { const st = [Math.round(cy) * W + Math.round(cx)]; reach[st[0]] = 1;
    while (st.length) { const i = st.pop()!, x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (!reach[j] && !heroBlocked(ground[j])) { reach[j] = 1; st.push(j); } } } }
  const land = (x: number, y: number) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && !isBlocked(ground[y * W + x]) && !node[y * W + x] && reach[y * W + x] === 1;
  PLACE_IDS.forEach((id, k) => {
    const a = (k / PLACE_IDS.length + hash2(k, 5, seed + 90) * 0.12) * Math.PI * 2, d = 36 + hash2(k, 6, seed + 91) * 40;
    const px = Math.round(cx + Math.cos(a) * d), py = Math.round(cy + Math.sin(a) * d);
    let best: [number, number] | null = null, bd = 1e9;
    for (let y = py - 14; y <= py + 14; y++) for (let x = px - 14; x <= px + 14; x++) {
      let ok = true; for (let j = 0; j < 3 && ok; j++) for (let i = 0; i < 3; i++) if (!land(x + i, y + j)) { ok = false; break; }
      if (!ok) continue;
      let dd = Math.hypot(x - px, y - py);
      if (id === 'gue') { let sand = false; for (let j = -2; j <= 3 && !sand; j++) for (let i = -2; i <= 3; i++) if (ground[(y + j) * W + x + i] === 2 || isWater(ground[(y + j) * W + x + i])) { sand = true; break; } if (!sand) dd += 30; }
      if (dd < bd) { bd = dd; best = [x, y]; }
    }
    if (best) places.push({ id, x: best[0], y: best[1] });
  });
  return { seed, ground, node, rich, camp: { x: Math.round(cx) - 1, y: Math.round(cy) - 1 }, places };
}

export const nodeAt = (w: World, x: number, y: number): NodeId | null => {
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const n = w.node[y * W + x]; return n ? NODE_IDS[n - 1] : null;
};
export const richAt = (w: World, x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : w.rich[y * W + x];
export const groundAt = (w: World, x: number, y: number): Ground => (x < 0 || y < 0 || x >= W || y >= H) ? 4 : w.ground[y * W + x] as Ground;
/** Lieu à la case (x, y), s'il y en a un. */
export const placeAt = (w: World, x: number, y: number) => w.places.find(p => x >= p.x && x <= p.x + 2 && y >= p.y && y <= p.y + 2) || null;
