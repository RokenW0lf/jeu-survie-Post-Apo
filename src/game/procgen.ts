/**
 * Monde procédural (1.8) : pas de vallée fermée, pas de ceinture ni d'éboulis. On naît dans le pays de départ (prairies,
 * bois, étangs) ; tout autour, les biomes se mêlent au gré du climat (chaleur, humidité, relief), de plus en plus rudes
 * avec la distance. Des chaînes de montagnes percées de passages, des lacs, des rivières à gué.
 *
 * Tout se calcule case par case à partir de la graine : le même endroit donne toujours la même chose. C'est ce qui
 * permet le monde infini : on ne génère que les morceaux (64 × 64 cases) qu'on regarde, à la demande.
 *
 * Pour que personne ne soit bloqué, des « foyers » garantissent des Collines rouges (le fer), une Forêt profonde et des
 * Marais à une distance raisonnable du camp, dans une direction tirée au hasard.
 */
import { NodeId, PLACE_IDS, PlaceId } from './data';
import { bauxiteAt, farDeposit, freeSpot, Nappes, uraniumAt } from './deposits';
import { fbm, hash2, vnoise } from './rng';
import { CX, CY, FlatGrid, Grid, H, INFINITE, isBlocked, isWater, NODE_IDS, W, World, ZERO_GRID } from './world';

const C = 64, M = 4; // côté d'un morceau, marge calculée autour (pour les pieds de montagne et les taches)
const NID = (n: NodeId) => NODE_IDS.indexOf(n) + 1;
let FE = 0, CU = 0, SN = 0, HOU = 0, ZN = 0; // (fixés à la création : world.ts n'est pas encore chargé quand ce fichier l'est)

interface Patch { x: number; y: number; r: number; id: number; rich: number; sand?: boolean; ground?: number[] }

/** Tout ce qui ne dépend que de la graine (foyers, taches de départ, ruines). */
/** Mondes vastes (3.3) : tout est plus loin, selon la taille du monde. */
export const vast = (g: number) => g < 2 ? 1 : W >= 768 ? 1.4 : W >= 576 ? 1.2 : 1.05;
class Gen {
  private k: number; private rich2: { n: number; x: number; y: number }[] = []; // filons garantis
  hot: { k: number; x: number; y: number; r: number }[] = [];
  spawn: Patch[] = [];
  grove: { x: number; y: number };
  places: { id: PlaceId; x: number; y: number }[] = [];
  nappes!: Nappes;
  constructor(public seed: number, public gen = 2) {
    const K = this.k = vast(gen);
    FE = NID('vfer'); CU = NID('vcuivre'); SN = NID('vetain'); HOU = NID('vhouille'); ZN = NID('vzinc');
    const R = (k: number) => hash2(k, 77, seed + 600);
    // foyers garantis : Collines rouges (fer) vers 115 cases, Forêt profonde vers 95, Marais vers 200
    const a1 = R(1) * Math.PI * 2;
    const put = (k: number, a: number, d: number, r: number) => { const e = gen < 2 ? d : Math.min(d * K, W / 2 - 42); this.hot.push({ k, x: CX + Math.cos(a) * e, y: CY + Math.sin(a) * e, r: r * K }); };
    put(0, a1, 135 + R(2) * 20, 40); // le fer : jamais à moins d'une centaine de cases
    put(1, a1 + 2 + R(3) * 1.5, 92 + R(4) * 15, 44);
    put(2, a1 + Math.PI + (R(5) - 0.5), 195 + R(6) * 30, 62);
    put(3, a1 - 2 - R(7) * 1.2, 230 + R(8) * 30, 58); // la Steppe et son zinc (Renaissance)
    // taches de départ, comme dans la vallée : de quoi commencer sans marcher loin
    const sp = (n: NodeId, k: number, dMin: number, dMax: number, r: number) => { const a = R(20 + k) * Math.PI * 2, d = dMin + R(40 + k) * (dMax - dMin); let x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
      if (gen >= 2) { r += 0.6; for (let q = 1; q < 80; q++) { let ok = !this.spawn.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r); for (const [u, v] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (isBlocked(this.cell(Math.round(x + u), Math.round(y + v)) & 15)) ok = false; if (ok) break; const b = a + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.22, e = d + Math.floor(q / 16) * 3; x = CX + Math.cos(b) * e; y = CY + Math.sin(b) * e; } } // jamais sous l'eau, jamais l'un sur l'autre
      this.spawn.push({ x, y, r, id: NID(n), rich: 1 }); };
    sp('rocher', 0, 12, 16, 2); sp('rocher', 1, 13, 17, 1.8); sp('buisson', 2, 13, 17, 1.8); sp('herbes', 3, 14, 18, 2); sp('silex', 4, 20, 28, 2); sp('argile', 5, 22, 34, 2.2);
    this.spawn[5].sand = false;
    const ga = R(60) * Math.PI * 2; this.grove = { x: CX + Math.cos(ga) * 14, y: CY + Math.sin(ga) * 14 };
    // pétrole : trois nappes garanties, assez loin du camp pour qu'un oléoduc ou un train vaille la peine
    const sure: { x: number; y: number; r: number }[] = [];
    for (let k = 0; k < 3; k++) { const a = a1 + 1 + k * 2.1 + R(70 + k) * 0.6, d = 105 + k * 25 + R(74 + k) * 20, p = freeSpot(CX + Math.cos(a) * d * K, CY + Math.sin(a) * d * K, (x, y) => !isBlocked(this.cell(x, y) & 15)); if (p) sure.push(p); }
    this.nappes = new Nappes(seed, CX, CY, 95 * K, sure, gen < 2 ? 0.34 : 0.15);
    // ruines à découvrir autour du camp
    PLACE_IDS.forEach((id, k) => {
      const a = (k / PLACE_IDS.length + hash2(k, 5, seed + 90) * 0.12) * Math.PI * 2, d = (36 + hash2(k, 6, seed + 91) * 40) * K;
      const px = Math.round(CX + Math.cos(a) * d), py = Math.round(CY + Math.sin(a) * d);
      let best: [number, number] | null = null, bd = 1e9;
      for (let y = py - 14; y <= py + 14; y++) for (let x = px - 14; x <= px + 14; x++) {
        let ok = true; for (let j = 0; j < 3 && ok; j++) for (let i = 0; i < 3; i++) if (isBlocked(this.cell(x + i, y + j) & 15)) { ok = false; break; }
        if (!ok) continue;
        let dd = Math.hypot(x - px, y - py);
        if (id === 'gue') { let wet = false; for (let j = -2; j <= 3 && !wet; j++) for (let i = -2; i <= 3; i++) { const g = this.cell(x + i, y + j) & 15; if (g === 2 || isWater(g)) { wet = true; break; } } if (!wet) dd += 30; }
        if (dd < bd) { bd = dd; best = [x, y]; }
      }
      if (best) this.places.push({ id, x: best[0], y: best[1] });
    });
    if (gen >= 2) { // de la tourbe au cœur du Marais
      const h = this.hot[2]; for (let q = 0, f = false; q < 900 && !f; q++) { const a = q * 2.4, d = Math.sqrt(q) * 1.6, x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d; let n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if ([9, 5, 2].includes(this.cell(Math.round(x + u), Math.round(y + v)) & 15)) n++; if (n > 17) { this.spawn.push({ x, y, r: 3.6, id: NID('tourbe'), rich: 2, ground: [9, 5, 2] }); f = true; } }
    }
    if (gen >= 2) { // un filon garanti de chaque métal, à la bonne distance ; tous les autres sont groupés dans des pays miniers
      const V: [number, number, number, number, number][] = [[CU, 9, 120, 0.62, 48], [SN, 7, 121, 0.68, 62], [HOU, 10, 123, 0.62, 80], [NID('vbauxite'), 7, 341, 0.58, 110], [NID('vuranium'), 6, 347, 0.615, 130]];
      for (const [n, sc, o, t, d0] of V) { let f = false; for (let d = d0 * K; d < d0 * K + 260 && !f; d += 2) { const m = Math.ceil(d * 2.2), off = Math.floor(hash2(n, 9, seed + 97) * m); for (let q = 0; q < m; q++) { const a = (q + off) / m * 6.2832, x = Math.round(CX + Math.cos(a) * d), y = Math.round(CY + Math.sin(a) * d); if (x < 8 || y < 8 || x > W - 9 || y > H - 9 || fbm(x / sc, y / sc, seed + o) < t + 0.03) continue; const c = this.cell(x, y), b = c >> 4; if ((c & 15) !== 6 || ((n === CU || n === SN) && b !== 0 && b !== 2) || b === 1 || b === 4) continue; let foot = false; for (let v = -2; v <= 2 && !foot; v++) for (let u = -2; u <= 2; u++) if (!isBlocked(this.cell(x + u, y + v) & 15)) { foot = true; break; } if (foot) { this.rich2.push({ n, x, y }); f = true; break; } } } }
    }
  }
  /** Dans les mondes vastes, un métal ne sort que dans ses pays miniers, autour de son filon garanti, ou autour du foyer du fer et du zinc. */
  private vein(n: number, x: number, y: number) { if (this.gen < 2) return true; for (const p of this.rich2) if (p.n === n && Math.abs(p.x - x) < 9 && Math.abs(p.y - y) < 9) return true; if (n === FE || n === ZN) for (const h of this.hot) if (h.k === (n === FE ? 0 : 3) && Math.hypot(x - h.x, y - h.y) < h.r * 0.6) return true; return Math.hypot(x - CX, y - CY) > (n === CU ? 40 : n === SN ? 52 : n === HOU ? 68 : 100) * this.k && fbm(x / 75, y / 75, this.seed + 800 + n * 7, 2) > 0.6; }
  /** Sol (4 bits bas) et région (4 bits hauts) d'une case. */
  cell(x: number, y: number): number {
    const s = this.seed;
    if (W !== INFINITE) { // bord d'un monde fini : des montagnes
      const e = Math.min(x, y, W - 1 - x, H - 1 - y), edge = 6 + fbm(x / 30, y / 30, s + 530, 2) * 10;
      if (e < edge) return e < edge - 4 ? 7 : 6;
    }
    const r = Math.hypot(x - CX, y - CY), rr = r + (fbm(x / 70, y / 70, s + 503, 3) - 0.5) * 70;
    const K = this.k, KB = this.gen < 2 ? 1 : 1.35;
    const temp = fbm(x / 280 / KB, y / 280 / KB, s + 500, 3), wet = fbm(x / 190 / KB, y / 190 / KB, s + 501, 3), rough = fbm(x / 120 / KB, y / 120 / KB, s + 502, 3);
    // quel biome ? le pays de départ, ou celui que le climat et la distance favorisent le plus
    let best = 0, bs = rr < 62 * K ? 9 : 0.5 + (fbm(x / 90, y / 90, s + 504, 2) - 0.5) * 0.3;
    const hot = (k: number) => { let v = 0; for (const h of this.hot) if (h.k === k) v = Math.max(v, 0.95 * Math.max(0, 1 - Math.hypot(x - h.x, y - h.y) / h.r)); return v; };
    const cand = (k: number, sc: number) => { if (sc > bs) { bs = sc; best = k + 1; } };
    if (rr >= 62 * K) {
      if (rr > 105 * K) cand(0, (1 - wet) * 0.55 + rough * 0.4 - 0.02 + hot(0));
      else cand(0, Math.max(0, hot(0) * 1.4 - 0.15));
      cand(1, rr > 66 * K ? 0.12 + wet * 0.75 + hot(1) : hot(1) * 1.4);
      cand(2, rr > 130 * K ? wet * 1.15 - 0.12 + hot(2) : hot(2) * 1.2);
      cand(3, rr > 170 * K ? temp * (1 - wet) * 1.7 + hot(3) : hot(3) * 1.2);
      if (rr > 230 * K) cand(4, (1 - temp) * 1.3 - 0.2);
      if (rr > 260 * K) cand(5, rough * temp * 1.8 - 0.15);
    }
    // un petit massif au cœur du foyer de la Steppe : ses pieds portent du zinc
    for (const h of this.hot) if (h.k === 3) { const d = Math.hypot(x - h.x, y - h.y) + (vnoise(x / 2, y / 2, s + 351) - 0.5) * 1.5; if (d < 4.2) return (d < 1.5 ? 7 : 6) | 4 << 4; if (d < 7) return 14 | 4 << 4; }
    // eau : lacs, rivières (peu profondes : on les passe à gué)
    const lw = fbm(x / 45, y / 45, s + 507, 3), lakeT = best === 3 ? 0.58 : 0.68;
    if (r > 14 && lw > lakeT) return (lw > lakeT + (best === 3 ? 0.1 : 0.05) ? 4 : 3) | best << 4;
    if (r > 16 && Math.abs(fbm(x / 110, y / 110, s + 508, 3) - 0.5) < 0.011) return 3 | best << 4;
    // montagnes : des chaînes, percées de passages
    if (r > 30) {
      const ridge = 1 - Math.abs(fbm(x / 80, y / 80, s + 505, 3) * 2 - 1), thr = [0.93, 0.86, 0.95, 0.97, 0.95, 0.88, 0.85][best] + Math.max(0, 50 - r) * 0.003;
      if (ridge > thr && fbm(x / 16, y / 16, s + 506, 2) < 0.7) return (ridge > thr + 0.045 ? 7 : 6) | best << 4;
    }
    const n1 = fbm(x / 18, y / 18, s + 312, 3);
    let g = 0;
    switch (best) {
      case 0: { // pays de départ : prairies, terre sèche, sable au bord de l'eau
        if (lw > lakeT - 0.025 && r > 14) g = 2;
        else { const dry = fbm(x / 26, y / 26, s + 3, 3), dark = fbm(x / 20, y / 20, s + 4, 3); g = dry > 0.62 ? 1 : dark > 0.6 ? 5 : 0; }
        break;
      }
      case 1: g = n1 > 0.55 ? 8 : n1 > 0.42 ? 1 : 0; break;                    // collines rouges
      case 2: g = n1 > 0.5 ? 13 : 5; break;                                    // forêt profonde
      case 3: g = lw > lakeT - 0.1 ? 9 : n1 > 0.6 ? 2 : 5; break;              // marais
      case 4: g = n1 > 0.58 ? 10 : 14; break;                                  // steppe
      case 5: g = n1 > 0.45 ? 11 : 1; break;                                   // toundra
      case 6: g = n1 > 0.5 ? 12 : 1; break;                                    // terres de feu
    }
    return g | best << 4;
  }
  /** Taches de gisements dont le centre tombe dans la case de grille (gx, gy) de 18 × 18 (40 × 40 dans les mondes vastes : moins de gisements, mais plus gros). */
  private get G() { return this.gen < 2 ? 18 : 40; }
  patch(gx: number, gy: number): Patch | null {
    const s = this.seed, h = hash2(gx, gy, s + 540), big = this.gen >= 2, G = this.G;
    if (h > (big ? 0.62 : Math.hypot(gx * 18 - CX, gy * 18 - CY) < 70 ? 0.5 : 0.3)) return null;
    const x = gx * G + 3 + hash2(gx, gy, s + 541) * (G - 6), y = gy * G + 3 + hash2(gx, gy, s + 542) * (G - 6), r = Math.hypot(x - CX, y - CY);
    if (r < (big ? 32 : 20)) return null;
    const c = this.cell(Math.round(x), Math.round(y)), g = c & 15, bio = c >> 4;
    if (isBlocked(g)) return null;
    const table: [NodeId, number][] = [
      [['rocher', 3], ['buisson', 2], ['herbes', 2], ['silex', 2], ['argile', 1.5]],
      [['rocher', 4], ['silex', 2], ['argile', 1]],
      [['buisson', 3], ['herbes', 3], ['rocher', 1]],
      [['tourbe', 4], ['argile', 2], ['herbes', 2]],
      [['rocher', 2], ['silex', 2]],
      [['rocher', 3], ['herbes', 1]],
      [['rocher', 3], ['silex', 1]],
    ][bio] as [NodeId, number][];
    let tot = 0; for (const [, w] of table) tot += w;
    let pick = hash2(gx, gy, s + 543) * tot, n: NodeId = table[0][0];
    for (const [k, w] of table) { pick -= w; if (pick <= 0) { n = k; break; } }
    const rad = big ? 2.4 + hash2(gx, gy, s + 544) * 2.4 + Math.min(2.4, r / 130) : 1.6 + hash2(gx, gy, s + 544) * 2.4 + Math.min(1.6, r / 160);
    const rich = r < 40 * this.k ? 1 : r < 80 * this.k ? 2 : 3;
    const p: Patch = { x, y, r: rad, id: NID(n), rich };
    if (n === 'argile') p.ground = [2, 9, 0, 5, 1]; // la glaise : partout où c'est meuble
    if (n === 'tourbe') p.ground = [9, 5, 2];
    return p;
  }
  /** Calcule un morceau de 64 × 64 cases : sol, gisements, richesse, région. */
  chunk(cx: number, cy: number): Uint8Array[] {
    const s = this.seed, x0 = cx * C, y0 = cy * C, A = C + 2 * M;
    const cells = new Uint8Array(A * A);
    for (let j = 0; j < A; j++) for (let i = 0; i < A; i++) cells[j * A + i] = this.cell(x0 - M + i, y0 - M + j);
    const ground = new Uint8Array(C * C), node = new Uint8Array(C * C), rich = new Uint8Array(C * C), region = new Uint8Array(C * C);
    const at = (x: number, y: number) => cells[(y - y0 + M) * A + (x - x0 + M)];
    // taches touchant ce morceau
    const patches: Patch[] = [...this.spawn];
    const G = this.G; for (let gy = Math.floor((y0 - 10) / G); gy <= Math.floor((y0 + C + 10) / G); gy++) for (let gx = Math.floor((x0 - 10) / G); gx <= Math.floor((x0 + C + 10) / G); gx++) { const p = this.patch(gx, gy); if (p) patches.push(p); }
    const near = patches.filter(p => p.x + p.r + 2 > x0 && p.x - p.r - 2 < x0 + C && p.y + p.r + 2 > y0 && p.y - p.r - 2 < y0 + C);
    const inPlace = (x: number, y: number) => this.places.some(p => x >= p.x && x <= p.x + 2 && y >= p.y && y <= p.y + 2);
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = x0 + i, y = y0 + j, k = j * C + i, c = at(x, y), g = c & 15, bio = c >> 4;
      ground[k] = g; region[k] = bio;
      const r = Math.hypot(x - CX, y - CY);
      if (r < 9 || inPlace(x, y)) continue;
      if (g === 6) { // pied de montagne : veines
        let foot = false; for (let b = -2; b <= 2 && !foot; b++) for (let a = -2; a <= 2; a++) { const gg = at(x + a, y + b) & 15; if (!isBlocked(gg)) { foot = true; break; } }
        if (!foot) continue;
        if (bio === 1) { const fe = fbm(x / 6, y / 6, s + 330); if (fe > 0.55 && this.vein(FE, x, y)) { node[k] = FE; rich[k] = Math.min(3, 1 + Math.floor((fe - 0.55) * 14)); } else if (fe < 0.3 && this.vein(CU, x, y)) { node[k] = CU; rich[k] = 2; } continue; }
        if ((bio === 5 || bio === 6) && fbm(x / 7, y / 7, s + 331) > 0.7 && this.vein(FE, x, y)) { node[k] = FE; rich[k] = 3; continue; }
        if (bio === 4) { const zn = Math.max(fbm(x / 6, y / 6, s + 332), this.hot.some(h => h.k === 3 && Math.hypot(x - h.x, y - h.y) < 5) ? 0.7 : 0); if (zn > 0.5 && this.vein(ZN, x, y)) { node[k] = ZN; rich[k] = Math.min(3, 1 + Math.floor((zn - 0.5) * 12)); continue; } }
        if (r > 22 && (bio === 0 || bio === 2)) {
          const cu = fbm(x / 9, y / 9, s + 120), sn = fbm(x / 7, y / 7, s + 121);
          if (cu > 0.62 && this.vein(CU, x, y)) { node[k] = CU; rich[k] = Math.min(3, 1 + Math.floor((cu - 0.62) * 14)); continue; }
          if (sn > 0.68 && this.vein(SN, x, y)) { node[k] = SN; rich[k] = Math.min(3, 1 + Math.floor((sn - 0.68) * 16)); continue; }
        }
        const hh = fbm(x / 10, y / 10, s + 123); if (hh > 0.62 && this.vein(HOU, x, y)) { node[k] = HOU; rich[k] = Math.min(3, 1 + Math.floor((hh - 0.62) * 16)); }
        continue;
      }
      if (isBlocked(g)) continue;
      // taches de gisements
      let done = false;
      for (const p of near) {
        if (Math.abs(x - p.x) > p.r + 2 || Math.abs(y - p.y) > p.r + 2) continue;
        if (p.ground && !p.ground.includes(g)) continue;
        const d = Math.hypot(x - p.x, y - p.y) / p.r + (vnoise(x / 2.5, y / 2.5, s + p.id * 17) - 0.5) * 0.7;
        if (d > 1) continue;
        node[k] = p.id; rich[k] = Math.max(1, Math.min(p.rich, 1 + Math.floor((1 - d) * p.rich * 1.2))); done = true; break;
      }
      if (done || r < 11) continue;
      // arbres
      const f = fbm(x / 16, y / 16, s + 10), h = hash2(x, y, s + 11);
      let tree = false;
      switch (bio) {
        case 0: tree = (f > 0.6 && h < (f - 0.55) * 2.4) || (h < 0.006 && g !== 2); break;
        case 2: tree = f > 0.42 && h < (f - 0.34) * 2.2; break;
        case 1: case 3: tree = f > 0.64 && h < (f - 0.6) * 2; break;
        case 5: tree = f > 0.66 && h < 0.3; break;
        default: tree = h < 0.002;
      }
      if (!tree && Math.hypot(x - this.grove.x, y - this.grove.y) < 2.8 && hash2(x, y, s + 12) < 0.8) tree = true;
      if (tree) { node[k] = 1; rich[k] = 1; }
    }
    // gisements modernes, seulement sur ce qui est resté vide : nappes de pétrole, bauxite au pied des montagnes
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const k = j * C + i; if (node[k]) continue;
      const x = x0 + i, y = y0 + j, g = ground[k];
      if (!isBlocked(g)) { if (inPlace(x, y)) continue; const n = this.nappes.at(x, y); if (n) { node[k] = NID('nappe'); rich[k] = n; } else { const f = this.gen < 2 || fbm(x / 60, y / 60, s + 820, 2) > 0.52 ? farDeposit(x, y, g, s) : null; if (f) { node[k] = NID(f[0]); rich[k] = f[1]; } } }
      else if (g === 6 && Math.hypot(x - CX, y - CY) > 60) {
        const b0 = this.vein(NID('vbauxite'), x, y) ? bauxiteAt(x, y, s) : 0, b = b0 || (this.vein(NID('vuranium'), x, y) ? uraniumAt(x, y, s) : 0); if (!b) continue;
        let foot = false; for (let v = -2; v <= 2 && !foot; v++) for (let u = -2; u <= 2; u++) if (!isBlocked(at(x + u, y + v) & 15)) { foot = true; break; }
        if (foot) { node[k] = NID(b0 ? 'vbauxite' : 'vuranium'); rich[k] = b; }
      }
    }
    return [ground, node, rich, region];
  }
}

/**
 * Morceaux du monde infini, générés à la demande et gardés en mémoire (les plus anciens oubliés au-delà de 3 000).
 * Les changements faits en jeu (arbre abattu, montagne aplanie sous un bâtiment…) sont notés par morceau, sous la clé
 * case × 4 + couche, et réappliqués si le morceau est recalculé.
 */
export class ChunkSrc {
  map = new Map<number, Uint8Array[]>();
  mods = new Map<number, Map<number, number>>();
  constructor(public gen: { chunk(cx: number, cy: number): Uint8Array[] }) {}
  chunk(cx: number, cy: number) {
    const key = cy * 4096 + cx;
    let c = this.map.get(key);
    if (!c) {
      c = this.gen.chunk(cx, cy);
      const m = this.mods.get(key); if (m) for (const [mk, v] of m) c[mk & 3][mk >> 2] = v;
      if (this.map.size > 3000) { let n = 0; for (const k of this.map.keys()) { this.map.delete(k); if (++n > 600) break; } }
      this.map.set(key, c);
    }
    return c;
  }
  set(cx: number, cy: number, k: number, L: number, v: number) {
    const key = cy * 4096 + cx;
    this.chunk(cx, cy)[L][k] = v;
    let m = this.mods.get(key); if (!m) this.mods.set(key, m = new Map());
    m.set(k * 4 + L, v);
  }
  /** Les changements d'un carré de morceaux (envoyés au fil qui peint le sol). */
  modsAround(cx: number, cy: number, r: number) {
    const out: number[] = []; // triplets [clé du morceau, clé du changement, valeur]
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const key = (cy + j) * 4096 + cx + i, m = this.mods.get(key); if (m) for (const [mk, v] of m) out.push(key, mk, v); }
    return out;
  }
  applyMods(list: number[]) {
    for (let n = 0; n < list.length; n += 3) {
      const key = list[n], mk = list[n + 1], v = list[n + 2];
      let m = this.mods.get(key); if (!m) this.mods.set(key, m = new Map());
      m.set(mk, v); const c = this.map.get(key); if (c) c[mk & 3][mk >> 2] = v;
    }
  }
}
export class ChunkGrid implements Grid {
  constructor(private src: ChunkSrc, private L: number) {}
  get(i: number) { const x = i % W, y = (i - x) / W; return this.src.chunk(x >> 6, y >> 6)[this.L][((y & 63) << 6) | (x & 63)]; }
  set(i: number, v: number) { const x = i % W, y = (i - x) / W; this.src.set(x >> 6, y >> 6, ((y & 63) << 6) | (x & 63), this.L, v); }
}

/** Monde procédural : fini (tout calculé d'avance) ou infini (morceaux à la demande). */
export function generateProc(seed: number, g = 2): World & { src?: ChunkSrc } {
  const gen = new Gen(seed, g), camp = { x: Math.round(CX) - 1, y: Math.round(CY) - 1 };
  const base = { seed, gen: g, kind: 'proc' as const, camp, places: gen.places, cols: [], hidden: ['vhouille', 'nappe', 'vbauxite', 'vuranium'] as NodeId[], legacyIron: [], pass: ZERO_GRID };
  if (W === INFINITE) {
    const src = new ChunkSrc(gen);
    return { ...base, infinite: true, src, ground: new ChunkGrid(src, 0), node: new ChunkGrid(src, 1), rich: new ChunkGrid(src, 2), region: new ChunkGrid(src, 3) };
  }
  const L = [new Uint8Array(W * H), new Uint8Array(W * H), new Uint8Array(W * H), new Uint8Array(W * H)], n = Math.ceil(W / C);
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const c = gen.chunk(cx, cy);
    for (let j = 0; j < C; j++) { const y = cy * C + j; if (y >= H) break; for (let l = 0; l < 4; l++) L[l].set(c[l].subarray(j * C, j * C + Math.min(C, W - cx * C)), y * W + cx * C); }
  }
  return { ...base, infinite: false, ground: new FlatGrid(L[0]), node: new FlatGrid(L[1]), rich: new FlatGrid(L[2]), region: new FlatGrid(L[3]) };
}
export { Gen };
