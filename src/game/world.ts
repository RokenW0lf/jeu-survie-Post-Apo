/**
 * Carte : sol, forêts et gisements, générés à partir d'une graine (même graine → même carte).
 *
 * Inspiré de Mindustry / Shapez / Factorio :
 * - les gisements (pierre, silex, glaise, baies, herbes) sont AU SOL : on construit dessus, ils ne bloquent rien ;
 * - les forêts sont des bosquets d'arbres : construire sur un arbre l'abat (et rend du bois) ;
 * - autour du camp, une grande clairière libre ; les ressources sont en taches, de plus en plus riches
 *   et de plus en plus loin (il faut aller les chercher avec de longs sentiers).
 *
 * Le monde (depuis la 1.6) : la vallée de départ (192 × 192, exactement celle des parties d'avant) est au centre d'une
 * carte de 576 × 576. Une ceinture de montagnes la ferme ; au-delà, six régions, chacune avec son biome et ses
 * ressources. On y passe par des cols, bouchés par des éboulis qu'on dégage quand l'âge de la région est venu.
 */
import type { WorldId } from './worlds';
import { CITY_IDS, NodeId, PLACE_IDS, PlaceId, placeSize } from './data';
import { fbm, hash2, vnoise } from './rng';
import { bauxiteAt, farDeposit, freeSpot, Nappes, uraniumAt } from './deposits';

import { generateProc } from './procgen';

export const TILE = 16;
/** Tailles de monde au choix en début de partie (côté de la carte en cases). « Infini » : 65 536 cases de côté,
 *  générées morceau par morceau au fil de l'exploration (des heures de marche avant le bord). */
export const WORLD_SIZES = { petit: 448, moyen: 576, grand: 768, infini: 65536 } as const;
export type WorldSize = keyof typeof WORLD_SIZES;
export const INFINITE = 65536;
/** Deux sortes de mondes : « cercle » (vallée fermée, régions derrière des cols) et « proc » (vrai monde procédural). */
export type WorldKind = 'cercle' | 'proc';
/**
 * Une couche de la carte (sol, gisements…). Lue par `get(i)` avec i = y * W + x : un tableau plein pour un monde
 * fini, des morceaux générés à la demande pour le monde infini.
 */
export interface Grid { get(i: number): number; set(i: number, v: number): void }
export class FlatGrid implements Grid { constructor(public a: Uint8Array) {} get(i: number) { return this.a[i]; } set(i: number, v: number) { this.a[i] = v; } }
export const ZERO_GRID: Grid = { get: () => 0, set: () => {} };
/** La vallée de départ est une carte de 192 × 192 posée au centre : ses cases sont décalées de VALLEY_OFF. */
export const VW = 192;
export let W = 576, H = 576, VALLEY_OFF = 192, CX = 288, CY = 288;
/** Taille de la carte de cette partie (à fixer avant de générer le monde ou de créer la simulation). */
export function setWorldSize(n: number) { W = H = n; VALLEY_OFF = (n - VW) / 2; CX = CY = VALLEY_OFF + VW / 2; }
/**
 * Sols : 0 herbe, 1 terre sèche, 2 sable, 3 eau peu profonde, 4 eau profonde, 5 prairie sombre, 6 montagne, 7 sommet,
 * puis ceux des régions : 8 terre rouge, 9 tourbière, 10 dunes, 11 neige, 12 cendre, 13 sous-bois, 14 steppe.
 */
export type Ground = number;
/** Rayon de la vallée de la préhistoire : au-delà, des montagnes qu'on ne franchira qu'aux âges suivants. */
export const VALLEY_R = 84;
export const NODE_IDS: NodeId[] = ['arbre', 'rocher', 'silex', 'buisson', 'herbes', 'argile', 'vcuivre', 'vetain', 'vfer', 'tourbe', 'vhouille', 'vzinc', 'nappe', 'vbauxite', 'vuranium', 'pgaz', 'solfatare', 'coulee', 'fumerolle', 'viridium', 'vhelium', 'veclair', 'vbiogel', 'vorichalque', 'vsilice', 'vglace', 'vseve'];
/** Gisements posés au sol (tout sauf l'arbre). */
export const isDeposit = (n: NodeId | null) => !!n && n !== 'arbre';

/** Les régions au-delà de la ceinture de montagnes : leur biome, l'âge où leur col s'ouvre, ce qu'on y trouve. */
export type BiomeId = 'collines' | 'foret' | 'marais' | 'steppe' | 'toundra' | 'volcan';
export const BIOMES: Record<BiomeId, { name: string; age: number; desc: string; clear: Partial<Record<string, number>> }> = {
  collines: { name: 'les Collines rouges', age: 2, desc: 'Des collines de terre rouge : le fer affleure au pied des rochers.', clear: { pierre: 800, outilb: 100, bronze: 50 } },
  foret: { name: 'la Forêt profonde', age: 3, desc: 'Une forêt immense et sombre : du bois à perte de vue, des baies et des herbes en abondance.', clear: { moellon: 800, outilf: 120, planche: 400 } },
  marais: { name: 'les Marais', age: 4, desc: 'Des marais à perte de vue : la tourbe, une fois séchée, brûle comme du charbon, et la glaise y est riche.', clear: { brique: 1200, mortier: 400, acier: 40 } },
  steppe: { name: 'la Steppe', age: 5, desc: 'Une plaine sèche et des dunes : le zinc affleure au pied de ses rares rochers (pour le laiton de la Renaissance).', clear: { acier: 300, moellon: 2000, verre: 300, planche: 1500 } },
  toundra: { name: 'la Toundra', age: 6, desc: 'Des terres gelées : sous la glace, des poches de gaz qui nourrissent les centrales et la chimie (à partir du pétrole).', clear: {} },
  volcan: { name: 'les Terres de feu', age: 7, desc: 'Des volcans endormis : du soufre, de l\'obsidienne, et des fumerolles où poser une centrale géothermique.', clear: {} },
};
export const BIOME_ORDER: BiomeId[] = ['collines', 'foret', 'marais', 'steppe', 'toundra', 'volcan'];

export interface Col { id: BiomeId; x: number; y: number } // éboulis 3 × 3 (coin haut-gauche) qui bouche le col
export interface World {
  gen?: number;        // façon de semer les gisements : 1 (avant la 3.3) ou 2 (mondes vastes)
  seed: number; kind: WorldKind; infinite: boolean;
  /** Un autre monde que la Terre (station, planète). */
  planet?: WorldId;
  ground: Grid;
  node: Grid;   // 0 = rien, sinon index+1 dans NODE_IDS
  rich: Grid;   // richesse d'un gisement : 1 à 3
  /** Région de chaque case : 0 la vallée (ou le pays de départ), sinon 1 + index dans BIOME_ORDER. */
  region: Grid;
  /** Couloir d'un col (1 + index du col) : il devient territoire quand l'âge de la région est venu. */
  pass: Grid;
  camp: { x: number; y: number };
  /** Ruines à découvrir (3 × 3 tuiles, coin haut-gauche). */
  places: { id: PlaceId; x: number; y: number }[];
  /** Un col par région, bouché par un éboulis. */
  cols: Col[];
  /** Gisements encore cachés (on ne les voit ni ne les exploite avant la bonne découverte). */
  hidden: NodeId[];
  /** Veines de fer de l'ancienne vallée (avant la 1.6), par paires [case, richesse] : gardées seulement autour des mines déjà posées. */
  legacyIron: number[];
}
export const isWater = (g: number) => g === 3 || g === 4;
export const isMountain = (g: number) => g === 6 || g === 7;
/** Infranchissable à pied et inconstructible à cet âge : l'eau et la montagne. */
export const isBlocked = (g: number) => isWater(g) || isMountain(g);
/** Le chef ne passe ni la montagne ni l'eau profonde ; il traverse l'eau peu profonde à gué, lentement. */
export const heroBlocked = (g: number) => g === 4 || isMountain(g);

/**
 * La vallée de départ : EXACTEMENT la carte des parties d'avant la 1.6 (192 × 192, mêmes bruits, mêmes coordonnées
 * locales), pour qu'aucune ancienne partie ne voie le sol bouger sous ses bâtiments. Seule différence voulue : le fer
 * n'y est plus (il est au-delà des montagnes) ; ses anciennes veines sont rendues à part (`legacyIron`).
 */
function generateValley(seed: number, gen = 1) {
  const W = VW, H = VW;
  const ground = new Uint8Array(W * H), node = new Uint8Array(W * H), rich = new Uint8Array(W * H), legacyIron: number[] = [];
  const cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dC = Math.hypot(x - cx, y - cy);
    let wet = fbm(x / 40, y / 40, seed + 1) - 0.63 - Math.max(0, 24 - dC) * 0.02;
    const river = Math.abs(fbm(x / 70, y / 70, seed + 2) - 0.5) - 0.016 + (dC < 22 ? 1 : 0);
    if (river < 0) wet = Math.max(wet, 0.02 - river * 0.6);
    const dry = fbm(x / 26, y / 26, seed + 3), dark = fbm(x / 20, y / 20, seed + 4);
    ground[i] = wet > 0.05 ? 4 : wet > 0 ? 3 : wet > -0.022 ? 2 : dry > 0.62 ? 1 : dark > 0.6 ? 5 : 0;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dC = Math.hypot(x - cx, y - cy);
    if (isWater(ground[i]) || dC < 30) continue;
    const wall = dC - (VALLEY_R + (fbm(x / 18, y / 18, seed + 41) - 0.5) * 14);
    const ridge = 1 - Math.abs(fbm(x / 34, y / 34, seed + 40) * 2 - 1);
    const inner = ridge - 0.9 + (fbm(x / 9, y / 9, seed + 42) - 0.5) * 0.08 - Math.max(0, 40 - dC) * 0.004;
    if (wall > 0 || inner > 0) ground[i] = wall > 6 || inner > 0.045 ? 7 : 6;
  }
  // veines de cuivre et d'étain au bord des montagnes ; la houille (cachée jusqu'à la prospection) sur la roche libre
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (ground[i] !== 6) continue;
    let foot = false; for (let j = -2; j <= 2 && !foot; j++) for (let k = -2; k <= 2; k++) { const g = ground[(y + j) * W + x + k]; if (g !== undefined && g < 6 && !isWater(g)) { foot = true; break; } }
    if (!foot) continue;
    const cu = fbm(x / 9, y / 9, seed + 120), sn = fbm(x / 7, y / 7, seed + 121);
    if (cu > 0.62) { node[i] = 7; rich[i] = Math.min(3, 1 + Math.floor((cu - 0.62) * 14)); }
    else if (sn > 0.68) { node[i] = 8; rich[i] = Math.min(3, 1 + Math.floor((sn - 0.68) * 16)); }
    else if (fbm(x / 8, y / 8, seed + 122) > 0.64) legacyIron.push(i, Math.min(3, 1 + Math.floor((fbm(x / 8, y / 8, seed + 122) - 0.64) * 14))); // l'ancien fer : plus dans la vallée
    else if (fbm(x / 10, y / 10, seed + 123) > 0.62) { const hh = fbm(x / 10, y / 10, seed + 123); node[i] = 11; rich[i] = Math.min(3, 1 + Math.floor((hh - 0.62) * 16)); }
  }
  const free = (x: number, y: number) => x > 1 && y > 1 && x < W - 2 && y < H - 2 && !isBlocked(ground[y * W + x]) && !node[y * W + x] && Math.hypot(x - cx, y - cy) > 8;
  const patch = (n: NodeId, px: number, py: number, r: number, richMax: number) => {
    const id = NODE_IDS.indexOf(n) + 1;
    for (let y = Math.floor(py - r - 2); y <= py + r + 2; y++) for (let x = Math.floor(px - r - 2); x <= px + r + 2; x++) {
      const d = Math.hypot(x - px, y - py) / r + (vnoise(x / 2.5, y / 2.5, seed + id * 17) - 0.5) * 0.7;
      if (d > 1 || !free(x, y)) continue;
      if (n === 'argile' && ground[y * W + x] !== 2) continue;
      node[y * W + x] = id; rich[y * W + x] = Math.max(1, Math.min(richMax, 1 + Math.floor((1 - d) * richMax * 1.2)));
    }
  };
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const dC = Math.hypot(x - cx, y - cy); if (dC < 11 || isBlocked(ground[y * W + x])) continue;
    const f = fbm(x / 16, y / 16, seed + 10), h = hash2(x, y, seed + 11);
    if (f > 0.6 && h < (f - 0.55) * 2.4) { node[y * W + x] = 1; rich[y * W + x] = 1; }
    else if (h < 0.006 && ground[y * W + x] !== 2) { node[y * W + x] = 1; rich[y * W + x] = 1; }
  }
  { const a = hash2(1, 2, seed) * 6.28, px = cx + Math.cos(a) * 14, py = cy + Math.sin(a) * 14;
    for (let y = Math.floor(py - 3); y <= py + 3; y++) for (let x = Math.floor(px - 3); x <= px + 3; x++)
      if (Math.hypot(x - px, y - py) < 2.8 && !isBlocked(ground[y * W + x]) && hash2(x, y, seed + 12) < 0.8) { node[y * W + x] = 1; rich[y * W + x] = 1; } }
  const ring = (n: NodeId, count: number, dMin: number, dMax: number, rMin: number, rMax: number, richMax: number, salt: number) => {
    for (let k = 0; k < count; k++) {
      const a = hash2(k, salt, seed + 30) * Math.PI * 2, d = dMin + hash2(k, salt, seed + 31) * (dMax - dMin);
      let px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      if (n === 'argile') {
        let best: [number, number] | null = null, bd = 1e9;
        for (let y = Math.max(2, Math.floor(py - 25)); y < Math.min(H - 2, py + 25); y++) for (let x = Math.max(2, Math.floor(px - 25)); x < Math.min(W - 2, px + 25); x++)
          if (ground[y * W + x] === 2) { const dd = Math.hypot(x - px, y - py); if (dd < bd) { bd = dd; best = [x, y]; } }
        if (!best) continue; [px, py] = best;
      }
      patch(n, px, py, rMin + hash2(k, salt, seed + 32) * (rMax - rMin), richMax);
    }
  };
  const few = (n: number) => gen < 2 ? n : Math.max(1, Math.round(n * 0.45)); // mondes vastes : moins de gisements
  ring('rocher', 2, 12, 16, 1.6, 2.2, 1, 1);
  ring('buisson', 1, 13, 17, 1.5, 2, 1, 2);
  ring('herbes', 1, 14, 18, 1.6, 2.2, 1, 3);
  ring('silex', few(3), 22, 34, 1.6, 2.6, 2, 4);
  ring('rocher', few(5), 22, 40, 2, 3.2, 2, 5);
  ring('buisson', few(4), 22, 40, 1.8, 2.8, 2, 6);
  ring('herbes', few(4), 22, 40, 2, 3, 2, 7);
  ring('argile', 4, 20, 50, 1.6, 2.6, 2, 8);
  ring('silex', few(5), 40, 80, 2.4, 3.6, 3, 9);
  ring('rocher', few(7), 40, 85, 2.6, 4, 3, 10);
  ring('buisson', few(5), 40, 85, 2.4, 3.4, 3, 11);
  ring('herbes', few(5), 40, 85, 2.4, 3.4, 3, 12);
  ring('argile', 5, 45, 85, 2.2, 3.4, 3, 13);
  const places: World['places'] = [];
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
  return { ground, node, rich, legacyIron, places, camp: { x: Math.round(cx) - 1, y: Math.round(cy) - 1 } };
}

export function generate(seed: number, kind: WorldKind = 'cercle', gen = 2): World {
  const w = kind === 'proc' ? generateProc(seed, gen) : generateCircle(seed, gen);
  w.places = [...w.places]; return addCities(w); // copie : la génération par morceaux garde sa propre liste
}
function generateCircle(seed: number, gen: number): World {
  const ground = new Uint8Array(W * H), node = new Uint8Array(W * H), rich = new Uint8Array(W * H), region = new Uint8Array(W * H), pass = new Uint8Array(W * H);
  const NID = (n: NodeId) => NODE_IDS.indexOf(n) + 1;
  // Chaque monde est différent : ordre des régions, largeur de chacune, ceinture, bout du monde, reliefs et lacs.
  const R = (k: number) => hash2(k, 911, seed + 400);
  const order = [0, 1, 2, 3, 4, 5]; for (let k = 5; k > 0; k--) { const j = Math.floor(R(k) * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  const widths = order.map((_, k) => 0.55 + R(10 + k) * 1.1), tot = widths.reduce((p, q) => p + q, 0);
  const a0 = R(20) * Math.PI * 2, starts: number[] = []; { let acc = a0; for (const wk of widths) { starts.push(acc); acc += wk / tot * Math.PI * 2; } }
  const span = (k: number) => widths[k] / tot * Math.PI * 2;
  const wob = 0.35 + R(21) * 0.5, wobS = 50 + R(22) * 60;               // bords des régions plus ou moins tortueux
  const beltR = 104 + R(23) * 14, beltA = 10 + R(24) * 14, beltS = 16 + R(25) * 16; // ceinture de montagnes
  const edgeR = W / 2 - 50 + R(26) * 30, edgeA = 14 + R(27) * 26;
  const AREA = Math.max(0.4, (edgeR * edgeR - beltR * beltR) / (253 * 253 - 111 * 111)); // plus de gisements sur un grand monde              // bout du monde
  const sc = (k: number) => 0.7 + R(30 + k) * 0.7;                       // échelle des reliefs, différente par monde
  const S1 = sc(1), S2 = sc(2), S3 = sc(3), lakeT = 0.62 + R(33) * 0.1, hillT = 0.66 + R(34) * 0.08;
  /** Secteur (0..5 dans `order`) d'une case, avec un bord tortueux. */
  let edgeDist = 0; // distance (en cases) de la dernière case testée au bord de sa région
  // chaque frontière est une ligne sinueuse qui part de la ceinture vers le bout du monde (elle ne dépend que de la
  // distance au centre) : une région est toujours d'un seul tenant, sans enclave coupée par les montagnes
  const minSpan = Math.min(...widths) / tot * Math.PI * 2, amp = Math.min(0.42 * minSpan, 0.35) * (0.5 + wob);
  const bOff = (k: number, r: number) => (fbm(r / wobS, k * 13.7, seed + 401) - 0.5) * 2.2 * amp;
  const slot = (x: number, y: number) => {
    const r = Math.hypot(x - CX, y - CY);
    let a = Math.atan2(y - CY, x - CX) - a0; a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let acc = 0; const bnd: number[] = [];
    for (let k = 0; k < 6; k++) { bnd.push(acc + bOff(k, r)); acc += span(k); }
    bnd.push(Math.PI * 2 + bnd[0]);
    for (let k = 0; k < 6; k++) {
      const lo = bnd[k], hi = bnd[k + 1];
      for (const aa of [a, a + Math.PI * 2, a - Math.PI * 2]) if (aa >= lo && aa < hi) { edgeDist = Math.min(aa - lo, hi - aa) * r; return k; }
    }
    edgeDist = 99; return 0;
  };
  const sectorAngle = (k: number) => starts[order.indexOf(k)] + span(order.indexOf(k)) / 2; // milieu de la région k (index dans BIOME_ORDER)
  const belt = (x: number, y: number) => beltR + (fbm(x / beltS, y / beltS, seed + 300) - 0.5) * beltA;
  // 1) les régions (tout ce qui est hors de la ceinture)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = Math.hypot(x - CX, y - CY);
    const b = belt(x, y), edge = edgeR + (fbm(x / 34, y / 34, seed + 302) - 0.5) * edgeA;
    if (d < b || d > edge) { ground[i] = d < b - 5 || d > edge + 5 ? 7 : 6; continue; } // ceinture et bout du monde
    const k = order[slot(x, y)], bio = BIOME_ORDER[k]; region[i] = k + 1;
    // les régions sont séparées par de vraies chaînes de montagnes (on ne passe de l'une à l'autre que par la vallée)
    const ridge = 2.6 + fbm(x / 9, y / 9, seed + 403) * 3;
    if (edgeDist < ridge) { ground[i] = edgeDist < ridge - 2.2 ? 7 : 6; continue; }
    const wet = fbm(x / (36 * S1), y / (36 * S1), seed + 310), hill = fbm(x / (22 * S2), y / (22 * S2), seed + 311), n1 = fbm(x / (18 * S3), y / (18 * S3), seed + 312);
    const near = Math.max(0, 1 - (d - b) / 16); // pas de colline ni de lac juste à la sortie du col
    const lake = wet - near * 0.4 > lakeT, deepL = wet - near * 0.4 > lakeT + 0.05;
    const mount = hill - near * 0.3 > hillT, peak = hill - near * 0.3 > hillT + 0.07; // massifs en taches (jamais en murs continus)
    let g = 0;
    switch (bio) {
      case 'collines': g = n1 > 0.55 ? 8 : n1 > 0.42 ? 1 : 0; if (hill - near * 0.3 > hillT - 0.06) g = peak ? 7 : 6; else if (lake) g = deepL ? 4 : 3; break;
      case 'foret': g = n1 > 0.5 ? 13 : 5; if (lake) g = deepL ? 4 : 3; else if (peak) g = 6; break;
      case 'marais': g = wet - near * 0.3 > lakeT - 0.04 ? (wet > lakeT + 0.1 ? 4 : hash2(x >> 1, y >> 1, seed + 313) < 0.35 ? 9 : 3) : wet > lakeT - 0.14 ? 9 : n1 > 0.6 ? 2 : 5; break;
      case 'steppe': g = n1 > 0.58 ? 10 : 14; if (peak) g = 6; else if (lake && wet > lakeT + 0.06) g = 3; break;
      case 'toundra': g = n1 > 0.45 ? 11 : 1; if (lake) g = 3; else if (mount) g = peak ? 7 : 6; break;
      case 'volcan': g = n1 > 0.5 ? 12 : 1; if (mount || hill - near * 0.3 > hillT - 0.05) g = peak ? 7 : 6; break;
    }
    ground[i] = g;
  }
  // 2) la vallée de départ, recopiée telle quelle au centre
  const v = generateValley(seed, gen);
  // (les coins de l'ancien carré, au-delà de la ceinture, n'étaient que montagne : ils appartiennent aux régions)
  for (let y = 0; y < VW; y++) for (let x = 0; x < VW; x++) {
    const X = x + VALLEY_OFF, Y = y + VALLEY_OFF, i = Y * W + X, j = y * VW + x;
    // la ceinture reste pleine : une rivière de l'ancienne vallée ne la traverse pas (sinon on passerait sans col)
    if (Math.hypot(X - CX, Y - CY) >= belt(X, Y) - 6 && (isMountain(v.ground[j]) || isWater(v.ground[j]))) continue;
    ground[i] = v.ground[j]; node[i] = v.node[j]; rich[i] = v.rich[j]; region[i] = 0;
  }
  const legacyIron = v.legacyIron.map((j, k) => k % 2 ? j : (((j / VW) | 0) + VALLEY_OFF) * W + (j % VW) + VALLEY_OFF);
  // 3) gisements et forêts des régions
  const land3 = (n: number, x: number, y: number) => gen < 2 || fbm(x / 60, y / 60, seed + 800 + n * 7, 2) > 0.55; // mondes vastes : chaque métal a ses pays miniers
  const isLand = (i: number) => ground[i] !== undefined && !isBlocked(ground[i]);
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x, r = region[i]; if (!r || node[i]) continue;
    const bio = BIOME_ORDER[r - 1], g = ground[i], h = hash2(x, y, seed + 320);
    if (g === 6) { // veines au pied des collines
      let foot = false; for (let j = -2; j <= 2 && !foot; j++) for (let k = -2; k <= 2; k++) if (isLand((y + j) * W + x + k)) { foot = true; break; }
      if (!foot) continue;
      if (bio === 'collines') { const fe = fbm(x / 6, y / 6, seed + 330); if (fe > 0.57 && land3(1, x, y)) { node[i] = NID('vfer'); rich[i] = Math.min(3, 1 + Math.floor((fe - 0.57) * 14)); } else if (fe < 0.3 && land3(2, x, y)) { node[i] = NID('vcuivre'); rich[i] = 2; } }
      else if (bio === 'volcan' || bio === 'toundra') { const fe = fbm(x / 7, y / 7, seed + 331); if (fe > 0.7 && land3(1, x, y)) { node[i] = NID('vfer'); rich[i] = 3; } }
      else if (bio === 'steppe') { const zn = fbm(x / 6, y / 6, seed + 332); if (zn > 0.5 && land3(3, x, y)) { node[i] = NID('vzinc'); rich[i] = Math.min(3, 1 + Math.floor((zn - 0.5) * 12)); } }
      continue;
    }
    if (!isLand(i)) continue;
    const f = fbm(x / 14, y / 14, seed + 321);
    if (bio === 'foret') { if (f > 0.4 && h < (f - 0.32) * 2.2) { node[i] = 1; rich[i] = 1; } }
    else if (bio === 'collines' || bio === 'marais') { if (f > 0.64 && h < (f - 0.6) * 2) { node[i] = 1; rich[i] = 1; } }
    else if (bio === 'toundra') { if (f > 0.66 && h < 0.3) { node[i] = 1; rich[i] = 1; } }
    else if (h < 0.002) { node[i] = 1; rich[i] = 1; }
  }
  // taches de gisements par région (riches)
  const regionPatch = (n: NodeId, bio: BiomeId, count0: number, rMin: number, rMax: number, salt: number, onGround?: number[]) => {
    const id = NID(n), k = BIOME_ORDER.indexOf(bio), count = Math.max(1, Math.round(count0 * AREA * (gen < 2 ? 1 : 0.4)));
    for (let q = 0; q < count; q++) {
      const a = sectorAngle(k) + (hash2(q, salt, seed + 340) - 0.5) * span(order.indexOf(k)) * 0.8, d = beltR + 14 + hash2(q, salt, seed + 341) * (edgeR - beltR - 24);
      const px = CX + Math.cos(a) * d, py = CY + Math.sin(a) * d, r = (rMin + hash2(q, salt, seed + 342) * (rMax - rMin)) * (gen < 2 ? 1 : 1.25);
      for (let y = Math.floor(py - r - 2); y <= py + r + 2; y++) for (let x = Math.floor(px - r - 2); x <= px + r + 2; x++) {
        if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) continue;
        const i = y * W + x, dd = Math.hypot(x - px, y - py) / r + (vnoise(x / 2.5, y / 2.5, seed + id * 17 + 5) - 0.5) * 0.7;
        if (dd > 1 || region[i] !== k + 1 || node[i] || !isLand(i)) continue;
        if (onGround && !onGround.includes(ground[i])) continue;
        node[i] = id; rich[i] = Math.max(1, Math.min(3, 1 + Math.floor((1 - dd) * 3.6)));
      }
    }
  };
  regionPatch('rocher', 'collines', 8, 2.5, 4.5, 1); regionPatch('argile', 'collines', 3, 2, 3.5, 2); regionPatch('silex', 'collines', 4, 2, 3.5, 3);
  regionPatch('buisson', 'foret', 10, 2.5, 4.5, 4); regionPatch('herbes', 'foret', 10, 2.5, 4.5, 5);
  regionPatch('tourbe', 'marais', 16, 3, 5.5, 6, [9, 5, 2]); regionPatch('argile', 'marais', 6, 2.5, 4, 7, [2, 9]); regionPatch('herbes', 'marais', 6, 2.5, 4, 8);
  regionPatch('rocher', 'steppe', 6, 2.5, 4, 9); regionPatch('rocher', 'toundra', 6, 2.5, 4, 10); regionPatch('rocher', 'volcan', 8, 2.5, 4, 11);
  // un massif de fer garanti juste après le col des Collines rouges (on ne doit jamais être bloqué)
  { const k = BIOME_ORDER.indexOf('collines'), a = sectorAngle(k) + 0.12, px = CX + Math.cos(a) * (beltR + 22), py = CY + Math.sin(a) * (beltR + 22);
    for (let y = Math.floor(py - 6); y <= py + 6; y++) for (let x = Math.floor(px - 6); x <= px + 6; x++) {
      const i = y * W + x, dd = Math.hypot(x - px, y - py) + (vnoise(x / 2, y / 2, seed + 350) - 0.5) * 1.5;
      if (dd < 3) { ground[i] = dd < 1.5 ? 7 : 6; node[i] = 0; }
      else if (dd < 4.2) { ground[i] = 6; node[i] = NID('vfer'); rich[i] = dd < 3.6 ? 3 : 2; }
      else if (dd < 6 && isBlocked(ground[i])) { ground[i] = 8; node[i] = 0; }
    } }
  // un massif de zinc garanti dans la Steppe (Renaissance : le laiton)
  { const k = BIOME_ORDER.indexOf('steppe'), a = sectorAngle(k) - 0.1, px = CX + Math.cos(a) * (beltR + 26), py = CY + Math.sin(a) * (beltR + 26);
    for (let y = Math.floor(py - 6); y <= py + 6; y++) for (let x = Math.floor(px - 6); x <= px + 6; x++) {
      const i = y * W + x; if (region[i] !== k + 1) continue;
      const dd = Math.hypot(x - px, y - py) + (vnoise(x / 2, y / 2, seed + 351) - 0.5) * 1.5;
      if (dd < 3) { ground[i] = dd < 1.5 ? 7 : 6; node[i] = 0; }
      else if (dd < 4.2) { ground[i] = 6; node[i] = NID('vzinc'); rich[i] = dd < 3.6 ? 3 : 2; }
      else if (dd < 6 && isBlocked(ground[i])) { ground[i] = 14; node[i] = 0; }
    } }
  // 4) les cols : un couloir de 3 cases à travers les montagnes, bouché au milieu par un éboulis
  const cols: Col[] = [], exits: [number, number, number][] = [];
  for (let k = 0; k < 6; k++) {
    // on choisit l'angle qui traverse le moins d'eau et de veines
    // là où la région touche la ceinture sur la plus grande longueur (juste derrière la montagne) : le col y débouche
    let base = sectorAngle(k), sp = 0.1;
    { const M = 1440, rr = beltR + 16, own: boolean[] = [];
      for (let q = 0; q < M; q++) { const a = q / M * Math.PI * 2, x = Math.round(CX + Math.cos(a) * rr), y = Math.round(CY + Math.sin(a) * rr); own.push(region[y * W + x] === k + 1); }
      let best = 0, bs = -1; for (let q = 0; q < M; q++) { if (!own[q] || own[(q + M - 1) % M]) continue; let n = 0; while (n < M && own[(q + n) % M]) n++; if (n > best) { best = n; bs = q; } }
      if (bs >= 0) { base = (bs + best / 2) / M * Math.PI * 2; sp = best / M * Math.PI * 2 * 0.25; } }
    let bestA = base, bestCost = 1e9;
    for (let o = -12; o <= 12; o++) {
      const a = base + o * sp / 12; let cost = Math.abs(o) * 0.1;
      for (let t = 60; t < beltR + 26; t += 1) { const x = Math.round(CX + Math.cos(a) * t), y = Math.round(CY + Math.sin(a) * t), i = y * W + x; if (isWater(ground[i])) cost += 6; if (node[i] && node[i] !== 1) cost += 4; if (t > beltR + 4 && region[i] !== k + 1) cost += 40; }
      if (cost < bestCost) { bestCost = cost; bestA = a; }
    }
    const ca = Math.cos(bestA), sa = Math.sin(bestA);
    // jusqu'à la première terre de la région, de l'autre côté de la montagne
    let endT = beltR + 30; for (let t = 96; t < 230; t++) { const x = Math.round(CX + ca * t), y = Math.round(CY + sa * t), i = y * W + x; if (region[i] === k + 1 && !isBlocked(ground[i])) { endT = t + 2; break; } }
    // on part de la vallée (là où il n'y a plus de montagne en remontant vers le camp)
    let t0 = 60; for (let t = 100; t > 40; t--) { const x = Math.round(CX + ca * t), y = Math.round(CY + sa * t); if (!isMountain(ground[y * W + x])) { t0 = t; break; } }
    for (let t = t0; t <= endT; t += 0.5) for (let o = -1.5; o <= 1.5; o += 0.5) {
      const x = Math.round(CX + ca * t - sa * o), y = Math.round(CY + sa * t + ca * o), i = y * W + x;
      if (region[i] && region[i] !== k + 1) continue; // le couloir ne mord jamais sur une autre région
      if (isMountain(ground[i]) || isWater(ground[i])) { ground[i] = 1; if (node[i] && node[i] !== 1) node[i] = 0; }
      pass[i] = k + 1;
      if (node[i] === 1) node[i] = 0;
    }
    // l'éboulis au milieu de la ceinture, et autour de lui la montagne (on ne le contourne pas)
    const gt = Math.min(endT - 4, Math.max(t0 + 4, beltR - 5)), gx = Math.round(CX + ca * gt), gy = Math.round(CY + sa * gt);
    for (let j = -5; j <= 5; j++) for (let i2 = -5; i2 <= 5; i2++) {
      const x = gx + i2, y = gy + j, i = y * W + x;
      if (Math.abs(i2) <= 1 && Math.abs(j) <= 1) { ground[i] = 1; node[i] = 0; continue; }
      const perp = Math.abs(-sa * i2 + ca * j); // distance à l'axe du col
      if (perp > 1.05) { ground[i] = Math.max(i2 * i2, j * j) > 9 ? 7 : 6; node[i] = 0; }
    }
    // l'axe du col reste ouvert de part et d'autre de l'éboulis : un escalier de cases qui se touchent par un côté
    { let px = -1, py = -1;
      for (let t = gt - 8; t <= gt + 8; t += 0.2) {
        const x = Math.round(CX + ca * t), y = Math.round(CY + sa * t);
        if (x === px && y === py) continue;
        const open = (xx: number, yy: number) => { const i = yy * W + xx; if (region[i] && region[i] !== k + 1) return; if (isBlocked(ground[i])) ground[i] = 1; node[i] = 0; pass[i] = k + 1; };
        if (px >= 0 && x !== px && y !== py) open(x, py);
        open(x, y); px = x; py = y;
      } }
    cols.push({ id: BIOME_ORDER[k], x: gx - 1, y: gy - 1 });
    exits.push([ca, sa, endT]);
  }
  // 4 bis) jamais enfermé : depuis le camp, à pied (eau peu profonde comprise), chaque col doit être atteignable.
  // Sinon on creuse le couloir plus loin vers le camp (la montagne s'ouvre, l'eau profonde devient un gué).
  const reachFrom = (sx: number, sy: number) => {
    const r = new Uint8Array(W * H), st = [sy * W + sx]; r[st[0]] = 1;
    while (st.length) { const i = st.pop()!, x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue; const j = ny * W + nx; if (!r[j] && !heroBlocked(ground[j])) { r[j] = 1; st.push(j); } } }
    return r;
  };
  const campX = v.camp.x + VALLEY_OFF + 1, campY = v.camp.y + VALLEY_OFF + 1;
  for (let pass2 = 0; pass2 < 3; pass2++) {
    const r = reachFrom(campX, campY); let fixed = false;
    exits.forEach(([ca, sa, endT], k) => {
      const ex = Math.round(CX + ca * endT), ey = Math.round(CY + sa * endT);
      if (r[ey * W + ex]) return;
      fixed = true;
      for (let t = endT; t > 6; t -= 0.5) {
        let hit = false;
        for (let o = -1; o <= 1; o += 0.5) {
          const x = Math.round(CX + ca * t - sa * o), y = Math.round(CY + sa * t + ca * o), i = y * W + x;
          if (region[i] && region[i] !== k + 1) continue;
          if (r[i]) hit = true;
          if (ground[i] === 4) ground[i] = 3; // l'eau profonde devient un gué
          else if (isMountain(ground[i]) && !cols.some(c => Math.max(Math.abs(x - c.x - 1), Math.abs(y - c.y - 1)) <= 5)) { ground[i] = 1; if (node[i] !== 1) node[i] = 0; } // jamais le verrou d'un éboulis
          pass[i] = k + 1;
        }
        if (hit && t < endT - 12) break;
      }
    });
    if (!fixed) break;
  }
  // 4 ter) chaque région d'un seul tenant depuis son col : les poches coupées par un relief ou une frontière
  // sinueuse sont reliées par un passage creusé au plus court (sans jamais traverser une autre région ni la vallée)
  for (let k = 0; k < 6; k++) {
    const col = cols[k], gx = col.x + 1, gy = col.y + 1;
    const nearGate = (i: number) => Math.max(Math.abs(i % W - gx), Math.abs(((i / W) | 0) - gy)) <= 5;
    const inK = (i: number) => (region[i] === k + 1 && !nearGate(i)) || (pass[i] === k + 1 && !nearGate(i) && Math.hypot(i % W - CX, ((i / W) | 0) - CY) > Math.hypot(gx - CX, gy - CY));
    const land = (i: number) => region[i] === k + 1 && !heroBlocked(ground[i]);
    let total = 0; for (let i = 0; i < W * H; i++) if (land(i)) total++;
    for (let iter = 0; iter < 40; iter++) {
      // ce qui est atteignable à pied depuis l'éboulis (côté région)
      const seen = new Uint8Array(W * H), st: number[] = []; let got = 0;
      for (let t = 6; t < 40 && !st.length; t++) { const ex = Math.round(gx + (gx - CX) / Math.hypot(gx - CX, gy - CY) * t), ey = Math.round(gy + (gy - CY) / Math.hypot(gx - CX, gy - CY) * t), e = ey * W + ex; if (inK(e) && !heroBlocked(ground[e])) { st.push(e); seen[e] = 1; } }
      while (st.length) { const i = st.pop()!; if (land(i)) got++; for (const o of [1, -1, W, -W]) { const j = i + o; if (!seen[j] && inK(j) && !heroBlocked(ground[j]) && !(pass[j] && Math.hypot(j % W - CX, ((j / W) | 0) - CY) < Math.hypot(gx - CX, gy - CY) - 1)) { seen[j] = 1; st.push(j); } } }
      if (got >= total * 0.97) break;
      // largeur d'abord depuis tout l'atteint, à travers n'importe quelle case de la région : la première terre non
      // atteinte trouvée donne le passage à creuser
      const from = new Int32Array(W * H).fill(-2), q: number[] = [];
      for (let i = 0; i < W * H; i++) if (seen[i] && !heroBlocked(ground[i])) { from[i] = -1; q.push(i); }
      let hit = -1;
      for (let h = 0; h < q.length && hit < 0; h++) { const i = q[h]; for (const o of [1, -1, W, -W]) { const j = i + o; if (j < 0 || j >= W * H || from[j] !== -2 || !inK(j)) continue; from[j] = i; if (land(j) && !seen[j]) { hit = j; break; } q.push(j); } }
      if (hit < 0) break;
      for (let i = from[hit]; i >= 0 && from[i] !== -1; i = from[i]) for (const o of [0, 1, W]) { const j = i + o; if (!inK(j) || pass[j]) continue; if (isMountain(ground[j])) { ground[j] = region[j] ? 1 : 1; if (node[j] !== 1) node[j] = 0; } else if (ground[j] === 4) ground[j] = 3; }
    }
  }
  // 4 quater) gisements des âges modernes, seulement sur les cases restées vides (cachés jusqu'à leur découverte)
  {
    const inPlace = (x: number, y: number) => v.places.some(p => x >= p.x + VALLEY_OFF && x <= p.x + VALLEY_OFF + 2 && y >= p.y + VALLEY_OFF && y <= p.y + VALLEY_OFF + 2);
    const at = (x: number, y: number) => x < 2 || y < 2 || x >= W - 2 || y >= H - 2 ? -1 : y * W + x, sure: { x: number; y: number; r: number }[] = [];
    for (let k = 0; k < 2; k++) { const a = hash2(k, 71, seed + 700) * Math.PI * 2 + k * Math.PI, p = freeSpot(CX + Math.cos(a) * 60, CY + Math.sin(a) * 60, (x, y) => { const i = at(x, y); return i >= 0 && !region[i] && !isBlocked(ground[i]) && !node[i]; }, 40); if (p) sure.push(p); }
    const nap = new Nappes(seed, CX, CY, 90, sure, gen < 2 ? 0.34 : 0.17);
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = y * W + x; if (node[i] || pass[i]) continue;
      if (!isBlocked(ground[i])) { const n = nap.at(x, y); if (n && !inPlace(x, y)) { node[i] = NID('nappe'); rich[i] = n; } else if (!n) { const f = land3(4, x, y) ? farDeposit(x, y, ground[i], seed) : null; if (f && !inPlace(x, y)) { node[i] = NID(f[0]); rich[i] = f[1]; } } }
      else if (ground[i] === 6 && Math.hypot(x - CX, y - CY) > 45) {
        const b0 = land3(5, x, y) ? bauxiteAt(x, y, seed) : 0, b = b0 || (land3(6, x, y) ? uraniumAt(x, y, seed) : 0); if (!b) continue;
        let foot = false; for (let j = -2; j <= 2 && !foot; j++) for (let k = -2; k <= 2; k++) if (!isBlocked(ground[(y + j) * W + x + k])) { foot = true; break; }
        if (foot) { node[i] = NID(b0 ? 'vbauxite' : 'vuranium'); rich[i] = b; }
      }
    }
  }
  // 5) les vestiges de la vallée, décalés au centre
  const places = v.places.map(p => ({ id: p.id, x: p.x + VALLEY_OFF, y: p.y + VALLEY_OFF }));
  return { seed, gen, kind: 'cercle', infinite: false, ground: new FlatGrid(ground), node: new FlatGrid(node), rich: new FlatGrid(rich), region: new FlatGrid(region), pass: new FlatGrid(pass),
    camp: { x: v.camp.x + VALLEY_OFF, y: v.camp.y + VALLEY_OFF }, places, cols, hidden: ['vhouille', 'nappe', 'vbauxite', 'vuranium'], legacyIron };
}

export const nodeAt = (w: World, x: number, y: number): NodeId | null => {
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const n = w.node.get(y * W + x); if (!n) return null;
  const id = NODE_IDS[n - 1];
  return w.hidden.length && w.hidden.includes(id) ? null : id; // gisement encore caché
};
export const richAt = (w: World, x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : w.rich.get(y * W + x);
export const groundAt = (w: World, x: number, y: number): Ground => (x < 0 || y < 0 || x >= W || y >= H) ? 7 : w.ground.get(y * W + x);
export const regionAt = (w: World, x: number, y: number): BiomeId | null => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const r = w.region.get(y * W + x); return r ? BIOME_ORDER[r - 1] : null; };
/** Lieu à la case (x, y), s'il y en a un. */
export const placeAt = (w: World, x: number, y: number) => w.places.find(p => { const n = placeSize(p.id); return x >= p.x && x < p.x + n && y >= p.y && y < p.y + n; }) || null;
/**
 * Cités perdues : trois par monde (cinq dans un grand monde, six dans l'infini), loin du camp, dans des directions
 * différentes, sur un terrain libre de 5 × 5 cases. Tirées de la graine, sans rien changer au terrain.
 */
export function addCities(w: World) {
  const n = w.infinite ? 6 : W >= 768 ? 5 : 3, ids = [...CITY_IDS].sort((a, b) => hash2(CITY_IDS.indexOf(a), 3, w.seed + 950) - hash2(CITY_IDS.indexOf(b), 3, w.seed + 950)).slice(0, n), a0 = hash2(1, 1, w.seed + 951) * Math.PI * 2;
  const far = w.infinite ? 420 : W / 2 - 22, free = (x: number, y: number) => { for (let j = -1; j < 6; j++) for (let i = -1; i < 6; i++) { const X = x + i, Y = y + j; if (X < 3 || Y < 3 || X >= W - 3 || Y >= H - 3) return false; const k = Y * W + X; if (isBlocked(w.ground.get(k)) || w.pass.get(k)) return false; if (i >= 0 && j >= 0 && i < 5 && j < 5 && w.node.get(k) === 1) return false; } return !w.places.some(p => Math.abs(p.x - x) < 9 && Math.abs(p.y - y) < 9); };
  ids.forEach((id, k) => {
    for (let t = 0; t < 400; t++) {
      const a = a0 + (k + hash2(k, t, w.seed + 952) * 0.7) / n * Math.PI * 2, d = 118 + (0.25 + 0.75 * hash2(t, k, w.seed + 953)) * Math.max(20, far - 118), x = Math.round(CX + Math.cos(a) * d), y = Math.round(CY + Math.sin(a) * d);
      if (free(x, y)) { w.places.push({ id, x, y }); break; }
    }
  });
  return w;
}
