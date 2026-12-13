/**
 * Rendu des chunks (sans DOM : utilisable dans un worker).
 * Le sol est peint pixel par pixel ; les objets hauts (arbres, bâtiments, pylônes…) sont aussi renvoyés
 * comme « props » pour que la scène puisse les redessiner par-dessus le personnage quand il passe derrière.
 */
import { CHUNK, CHUNK_PX, TILE } from '../config';
import { hash2, RNG } from '../core/rng';
import { vnoise } from './noise';
import {
  Biome, BIOME_LIST, biomeOf, fields, Fields, freshWater, humanGround, inBuilding, lakeR, layout, obCorners, Poi, riversIn, roadsIn, SEA, settlementsIn, Site, sitesIn,
} from './gen';

export { BIOME_LIST };
type C3 = [number, number, number];
const HEXC = new Map<string, C3>();
/** Couleur depuis « #rrggbb », mémorisée (appelée des millions de fois par chunk ; les couleurs ne sont jamais modifiées sur place). */
const hex = (h: string): C3 => { let c = HEXC.get(h); if (!c) { c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; HEXC.set(h, c); } return c; };
const mul = (c: C3, k: number): C3 => [c[0] * k, c[1] * k, c[2] * k];
const pm = (v: number, m: number) => ((v % m) + m) % m;
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const PAL: Record<Biome, [C3, C3]> = {
  deep: [hex('#1b3240'), hex('#22404f')], shallow: [hex('#2c4c58'), hex('#3a5e67')], sand: [hex('#8c8160'), hex('#a09370')],
  grass: [hex('#4a5932'), hex('#5c6b3b')], dry: [hex('#6a6340'), hex('#7d7448')], forest: [hex('#334229'), hex('#41532f')],
  pine: [hex('#2e3c2b'), hex('#3a4933')], swamp: [hex('#3a4434'), hex('#4a5340')], rock: [hex('#5c5951'), hex('#767269')],
  snow: [hex('#a8b1b5'), hex('#c6cdd0')], toxic: [hex('#4d392b'), hex('#5f4533')], ash: [hex('#221c17'), hex('#322a22')],
  peak: [hex('#8c8a84'), hex('#b4b4b0')], field: [hex('#6a5a3a'), hex('#7a6a44')], urban: [hex('#4b4943'), hex('#5a5750')],
  tundra: [hex('#6a6951'), hex('#7c795d')],
};
/** Saison affichée (0 printemps, 1 été, 2 automne, 3 hiver) : neige au sol et sur les toits, arbres nus, feuillage d'automne. */
let SEASON = 0;
export function setSeason(se: number) { SEASON = se; }
const SNOW = hex('#e4eaf0'), SNOW2 = hex('#c8d2dc');
export const FLAG_ROAD = 1, FLAG_BRIDGE = 2, FLAG_SOLID = 4, FLAG_FIELD = 8, FLAG_TALL = 16, FLAG_GRASS = 32, FLAG_FRESH = 64; // champ cultivé (aménagement) ; hautes herbes ; tuile où des brins peuvent pousser (bords doux)

/** Objet haut, redessinable seul (coordonnées en pixels du monde). y = ligne de pied (profondeur). */
export interface Prop { id: string; k: string; x: number; y: number; r: number; bx: number; by: number; bw: number; bh: number; poi?: Poi; }
export interface ChunkData { bmp?: ImageBitmap; pixels: Uint8ClampedArray; biomes: Uint8Array; flags: Uint8Array; pois: Poi[]; props: Prop[]; }

/** Tampon de pixels RGBA (opaque pour les chunks, transparent pour les props redessinés). */
export class Px {
  d: Uint8ClampedArray;
  constructor(public w: number, public h: number, data?: Uint8ClampedArray) { this.d = data || new Uint8ClampedArray(w * h * 4); }
  blend(x: number, y: number, c: C3, a = 1) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.d;
    if (d[i + 3] === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a * 255; return; }
    d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a;
    if (d[i + 3] < 255) d[i + 3] = Math.max(d[i + 3], a * 255);
  }
  darken(x: number, y: number, a: number) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.d;
    d[i] *= 1 - a; d[i + 1] *= 1 - a; d[i + 2] *= 1 - a;
  }
  rect(x: number, y: number, w: number, h: number, c: C3, a = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.blend(x + i, y + j, c, a); }
  disc(cx: number, cy: number, r: number, c: C3, a = 1) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.blend(x, y, c, a);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: C3, a = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.blend(x, y, c, a);
  }
  shadow(cx: number, cy: number, rx: number, ry: number, a = 0.42) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.darken(x, y, a);
  }
  shadeRect(x: number, y: number, w: number, h: number, a: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.darken(x + i, y + j, a); }
  line(x0: number, y0: number, x1: number, y1: number, c: C3, a = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= n; s++) this.blend(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, c, a);
  }
}

const M = 3;                       // marge (tuiles) autour du chunk pour les objets qui débordent
const NE = CHUNK + 2 * M, EPX = NE * TILE;

export function paintChunk(chx: number, chy: number, seed: number): ChunkData {
  const x0 = chx * CHUNK, y0 = chy * CHUNK;          // tuiles
  const ex0 = x0 - M, ey0 = y0 - M;                  // origine de la zone étendue (tuiles)
  const X0 = x0 * TILE, Y0 = y0 * TILE;              // pixels monde du chunk
  // ---------- données du monde autour du chunk ----------
  const towns = settlementsIn(x0 - 80, y0 - 80, x0 + CHUNK + 80, y0 + CHUNK + 80, seed).map(s => layout(s, seed))
    .filter(s => Math.abs(s.x - (x0 + CHUNK / 2)) < s.r * 2.7 + CHUNK + 10 && Math.abs(s.y - (y0 + CHUNK / 2)) < s.r * 2.7 + CHUNK + 10);
  const sites = sitesIn(x0 - 50, y0 - 50, x0 + CHUNK + 50, y0 + CHUNK + 50, seed);
  const rivers = riversIn(ex0, ey0, ex0 + NE, ey0 + NE, seed);
  const roads = roadsIn(ex0 - 2, ey0 - 2, ex0 + NE + 2, ey0 + NE + 2, seed);
  // ---------- tramage eau / routes à l'échelle du pixel (zone étendue) ----------
  const wN = new Float32Array(EPX * EPX).fill(9), wDeep = new Uint8Array(EPX * EPX);
  const rN = new Float32Array(EPX * EPX).fill(9), rK = new Uint8Array(EPX * EPX), rD = new Float32Array(EPX * EPX).fill(99);
  const polyRaster = (pts: number[], w1: number, onPx: (k: number, v: number, d: number, w: number) => void, w0 = w1) => {
    const nseg = pts.length / 2 - 1;
    for (let q = 0; q + 3 < pts.length; q += 2) {
      const wa = w0 + (w1 - w0) * (q / 2) / nseg, wb = w0 + (w1 - w0) * (q / 2 + 1) / nseg, hw = Math.max(wa, wb) / 2 * TILE;
      const ax = (pts[q] - ex0) * TILE, ay = (pts[q + 1] - ey0) * TILE, bx = (pts[q + 2] - ex0) * TILE, by = (pts[q + 3] - ey0) * TILE;
      const mnx = Math.max(0, Math.floor(Math.min(ax, bx) - hw - 2)), mxx = Math.min(EPX - 1, Math.ceil(Math.max(ax, bx) + hw + 2));
      const mny = Math.max(0, Math.floor(Math.min(ay, by) - hw - 2)), mxy = Math.min(EPX - 1, Math.ceil(Math.max(ay, by) + hw + 2));
      if (mnx > mxx || mny > mxy) continue;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      for (let py = mny; py <= mxy; py++) for (let px = mnx; px <= mxx; px++) {
        let t = ((px + 0.5 - ax) * dx + (py + 0.5 - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + dx * t - px - 0.5, ey = ay + dy * t - py - 0.5, d = Math.sqrt(ex * ex + ey * ey);
        const w = wa + (wb - wa) * t;
        onPx(py * EPX + px, d / (w / 2 * TILE), d / TILE, w);
      }
    }
  };
  for (const s of [...rivers].sort((a, b) => Number(!!a.lake) - Number(!!b.lake))) { // les lacs en dernier : ils restent profonds
    if (s.lake) {
      const L = s.lake, rr = L.r * 1.35 * TILE, cx = (L.x - ex0) * TILE, cy = (L.y - ey0) * TILE;
      for (let py = Math.max(0, Math.floor(cy - rr)); py <= Math.min(EPX - 1, cy + rr); py++)
        for (let px = Math.max(0, Math.floor(cx - rr)); px <= Math.min(EPX - 1, cx + rr); px++) {
          const wx = ex0 + px / TILE, wy = ey0 + py / TILE, d = Math.hypot(wx - L.x, wy - L.y), r = lakeR(L, wx, wy, seed), v = d / r, k = py * EPX + px;
          if (v < 1 && d < r - 1.6) wDeep[k] = 1;
          if (v < wN[k]) wN[k] = v;
        }
    } else polyRaster(s.pts, s.w, (k, v, d, w) => { if (v < wN[k]) { wN[k] = v; wDeep[k] = s.deep && d < w / 2 - 1 ? 1 : 0; } }, s.w0);
  }
  for (const r of roads) {
    const kind = r.kind === 'highway' ? 3 : r.kind === 'dirt' ? 1 : 2;
    polyRaster(r.pts, r.w + (r.kind === 'street' ? 9 : 0), (k, v, d) => { if (r.kind === 'street' && d < rD[k]) rD[k] = d; });
    polyRaster(r.pts, r.w, (k, v) => { if (v < rN[k] || (v < 1 && kind > rK[k])) { if (v < rN[k]) rN[k] = v; if (v < 1) rK[k] = Math.max(rK[k], kind); } });
  }
  // ---------- champs à l'échelle des tuiles (zone étendue) ----------
  const tf: Fields[] = new Array(NE * NE);
  const tb = new Uint8Array(NE * NE), tflag = new Uint8Array(NE * NE), human = new Uint8Array(NE * NE), zone = new Uint8Array(NE * NE);
  const block = new Uint8Array(NE * NE); // emprise des bâtiments (+1) : pas d'arbres
  const allB: Poi[] = [];
  for (const t of towns) allB.push(...t.buildings);
  for (const s of sites) allB.push(...s.buildings);
  for (const b of allB) for (let j = b.y - 1; j <= b.y + b.h; j++) for (let i = b.x - 1; i <= b.x + b.w; i++) {
    const li = i - ex0, lj = j - ey0;
    if (li >= 0 && lj >= 0 && li < NE && lj < NE) { block[lj * NE + li] = 1; if (b.solid && inBuilding(b, i + 0.5, j + 0.5, -0.1)) tflag[lj * NE + li] |= FLAG_SOLID; }
  }
  // parcelles agricoles entières : un champ suit les limites de sa parcelle, pas les tuiles
  const PW = 112, PH = 96, parcels = new Map<number, boolean>();
  const parcelField = (gx: number, gy: number) => {
    const pi = Math.floor(gx / PW), pj = Math.floor(gy / PH), key = pi * 100003 + pj;
    let v = parcels.get(key);
    if (v === undefined) {
      const cx = (pi + 0.5) * PW / TILE, cy = (pj + 0.5) * PH / TILE, b = biomeOf(fields(cx, cy, seed));
      v = (b === 'grass' || b === 'dry') && humanGround(cx, cy, seed, towns, sites) === 'field' && hash2(pi, pj, seed + 140) < 0.85;
      parcels.set(key, v);
    }
    return v;
  };
  for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) {
    const wx = ex0 + i + 0.5, wy = ey0 + j + 0.5, f = fields(wx, wy, seed), k = j * NE + i;
    tf[k] = f;
    let b = biomeOf(f);
    const pk = (j * TILE + 8) * EPX + i * TILE + 8;
    const fwater = wN[pk] < 1;
    const road = rN[pk] < 1;
    if (b !== 'deep' && b !== 'shallow' && fwater) { b = wDeep[pk] ? 'deep' : 'shallow'; tflag[k] |= FLAG_FRESH; }
    else if (b !== 'deep' && b !== 'shallow' && b !== 'peak' && b !== 'ash' && b !== 'toxic' && b !== 'rock' && b !== 'snow') {
      const hg = humanGround(wx, wy, seed, towns, sites);
      if (hg === 'urban') zone[k] = 1;
      // béton seulement aux abords des rues et des bâtiments : le reste de la ville reste en cours et espaces verts
      if (hg === 'urban' && (block[k] || rD[pk] < 3.6 + 1.2 * vnoise((ex0 + i) / 5, (ey0 + j) / 5, seed + 61))) { b = 'urban'; human[k] = 1; }
      else if (parcelField(wx * TILE, wy * TILE) && (b === 'grass' || b === 'dry') && !block[k]) { tflag[k] |= FLAG_FIELD; human[k] = 2; }
    }
    if (road) { tflag[k] |= FLAG_ROAD; if (b === 'deep' || b === 'shallow') tflag[k] |= FLAG_BRIDGE; }
    // hautes herbes : grandes taches dans les prairies, steppes, marais et toundras
    else if ((b === 'grass' || b === 'dry' || b === 'swamp' || b === 'tundra') && !(tflag[k] & FLAG_FIELD) && !block[k]
      && vnoise(wx / 11, wy / 11, seed + 71) + (vnoise(wx / 3, wy / 3, seed + 72) - 0.5) * 0.16 > (b === 'swamp' ? 0.55 : 0.64)) tflag[k] |= FLAG_TALL;
    tb[k] = BIOME_LIST.indexOf(b);
  }
  // tuiles où l'herbe haute peut déborder (bords doux, sans coupure aux limites des tuiles)
  for (let j = 1; j < NE - 1; j++) for (let i = 1; i < NE - 1; i++) {
    const k = j * NE + i, b = BIOME_LIST[tb[k]];
    if (tflag[k] & FLAG_TALL) { tflag[k] |= FLAG_GRASS; continue; }
    if ((b === 'grass' || b === 'dry' || b === 'swamp' || b === 'tundra' || b === 'forest' || b === 'pine') && !(tflag[k] & (FLAG_ROAD | FLAG_FIELD | FLAG_SOLID))
      && (tflag[k - 1] | tflag[k + 1] | tflag[k - NE] | tflag[k + NE] | tflag[k - NE - 1] | tflag[k - NE + 1] | tflag[k + NE - 1] | tflag[k + NE + 1]) & FLAG_TALL) tflag[k] |= FLAG_GRASS;
  }
  // tuiles proches d'un autre biome (seules celles-là ont besoin du fondu, coûteux) ; parcelles par tuile (112 et 96 px = 7 et 6 tuiles)
  const border = new Uint8Array(NE * NE), pfT = new Uint8Array(NE * NE);
  for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) {
    const k = j * NE + i; let diff = 0;
    for (let dj = -3; dj <= 3 && !diff; dj++) for (let di = -3; di <= 3; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NE || jj >= NE) continue; if (tb[jj * NE + ii] !== tb[k]) { diff = 1; break; } }
    border[k] = diff; pfT[k] = parcelField((ex0 + i) * TILE + 8, (ey0 + j) * TILE + 8) ? 1 : 0;
  }
  // ---------- sol, pixel par pixel ----------
  const N = CHUNK + 3;
  const G: Fields[] = new Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = fields(x0 + i - 1, y0 + j - 1, seed);
  const g = (i: number, j: number) => G[(j + 1) * N + (i + 1)];
  const SH = new Float32Array((CHUNK + 1) * (CHUNK + 1));
  for (let j = 0; j <= CHUNK; j++) for (let i = 0; i <= CHUNK; i++)
    SH[j * (CHUNK + 1) + i] = 1 + Math.max(-0.3, Math.min(0.3, ((g(i - 1, j).e - g(i + 1, j).e) * 0.8 + (g(i, j - 1).e - g(i, j + 1).e)) * 55));
  const P = new Px(CHUNK_PX, CHUNK_PX);
  const img = P.d;
  // bruits basse fréquence échantillonnés tous les 4 px puis interpolés (bien plus rapide, rendu identique à l'œil)
  const CG = CHUNK_PX / 4 + 2, CGY = (CHUNK_PX + 16) / 4 + 2;
  const coarse = (sc: number, so: number) => {
    const a = new Float32Array(CG * CGY);
    for (let j = 0; j < CGY; j++) for (let i = 0; i < CG; i++) a[j * CG + i] = vnoise((X0 + i * 4) / sc, (Y0 - 12 + j * 4) / sc, seed + so);
    return a;
  };
  const sample = (a: Float32Array, px: number, py: number) => {
    const fx = px / 4, fy = (py + 12) / 4, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * CG + i;
    return a[k] * (1 - u) * (1 - v) + a[k + 1] * u * (1 - v) + a[k + CG] * (1 - u) * v + a[k + CG + 1] * u * v;
  };
  const NZ26 = coarse(26, 95), NZ80 = coarse(80, 61), NZ70 = coarse(70, 6), NZ23 = coarse(23, 7), NZ11 = coarse(11, 120), NZ13 = coarse(13, 121), NZ7 = coarse(7, 63);
  // niveaux de relief (terrasses) : altitude au pixel, de 3 px au-dessus à 4 px en dessous du chunk
  const LV = new Int16Array(CHUNK_PX * (CHUNK_PX + 13));
  for (let ry = 0; ry < CHUNK_PX + 13; ry++) {
    const py = ry - 9, fy = py / TILE, j = Math.floor(fy), v = fy - j;
    for (let px = 0; px < CHUNK_PX; px++) {
      const fx = px / TILE, i = Math.floor(fx), u = fx - i;
      const e = g(i, j).e * (1 - u) * (1 - v) + g(i + 1, j).e * u * (1 - v) + g(i, j + 1).e * (1 - u) * v + g(i + 1, j + 1).e * u * v;
      LV[ry * CHUNK_PX + px] = e < SEA ? -1 : Math.floor((e - SEA + (sample(NZ26, px, py) - 0.5) * 0.007 + (vnoise((X0 + px) / 5, (Y0 + py) / 5, seed + 96) - 0.5) * 0.0012) / RELIEF_STEP);
    }
  }
  const lv = (px: number, py: number) => LV[(py + 9) * CHUNK_PX + Math.max(0, Math.min(CHUNK_PX - 1, px))];
  const f: Fields = { e: 0, m: 0, t: 0, tox: 0 };
  const ASPH = hex('#3b3a36'), HWY = hex('#35342f'), DIRT = hex('#5f4f37'), PLANK = hex('#6a5038'), CONC = hex('#6c6a64');
  for (let py = 0; py < CHUNK_PX; py++) {
    const fy = py / TILE, j = Math.floor(fy), v = fy - j;
    for (let px = 0; px < CHUNK_PX; px++) {
      const fx = px / TILE, i = Math.floor(fx), u = fx - i;
      const a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1);
      const w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v;
      f.e = a.e * w00 + b.e * w10 + c.e * w01 + d.e * w11; f.m = a.m * w00 + b.m * w10 + c.m * w01 + d.m * w11;
      f.t = a.t * w00 + b.t * w10 + c.t * w01 + d.t * w11; f.tox = a.tox * w00 + b.tox * w10 + c.tox * w01 + d.tox * w11;
      const gx = X0 + px, gy = Y0 + py;
      const tk = (j + M) * NE + (i + M);
      let bio = biomeOf(f);
      let hu = human[tk];
      const ekk = (py + M * TILE) * EPX + px + M * TILE;
      // béton au pixel près, bord irrégulier (la tuile de jeu reste celle calculée plus haut)
      if (zone[tk] && bio !== 'deep' && bio !== 'shallow' && bio !== 'peak') {
        const urb = block[tk] || rD[ekk] < 3.6 + 1.2 * sample(NZ80, px, py) + (hash2(gx >> 1, gy >> 1, seed + 62) - 0.5) * 0.9 + (sample(NZ7, px, py) - 0.5) * 1.2;
        hu = urb ? 1 : 0;
      }
      if (hu === 1 && bio !== 'deep' && bio !== 'shallow') bio = 'urban';
      const paintField = hu !== 1 && pfT[tk] === 1 && (bio === 'grass' || bio === 'dry') && !block[tk];
      const ek = (py + M * TILE) * EPX + px + M * TILE;
      const wn = wN[ek], rn = rN[ek];
      const ocean = f.e < SEA;
      const fresh = !ocean && wn < 1;
      const n = vnoise(gx / 6, gy / 6, seed + 5), gr = hash2(gx, gy, seed + 9);
      let col: C3;
      if (ocean || fresh) {
        const deep = ocean ? f.e < SEA - 0.03 : wDeep[ek] === 1;
        const shc = mix(PAL.shallow[0], PAL.shallow[1], n), dpc = mix(PAL.deep[0], PAL.deep[1], n);
        if (ocean) { // dégradé continu de la côte vers le large (plus de marche entre eau peu profonde et profonde)
          const d0 = Math.min(1, (SEA - f.e) / 0.05), t = d0 * d0 * (3 - 2 * d0);
          col = mix(mix(shc, dpc, t), PAL.deep[0], Math.min(1, Math.max(0, (SEA - 0.05 - f.e) * 6)));
        } else col = deep ? dpc : shc;
        // embouchure : pas de bord net, le chenal profond de la rivière s'éteint avant la côte et l'écume ne barre pas l'embouchure
        if (!ocean && deep && f.e < SEA + 0.012) col = mix(col, mix(PAL.shallow[0], PAL.shallow[1], n), 1 - (f.e - SEA) / 0.012);
        const mouth = ocean && wn < 1.4 ? Math.max(0, 1 - (SEA - f.e) / 0.03) * Math.min(1, (1.4 - wn) / 1.1) : 0;
        if (mouth > 0) col = mix(col, mix(PAL.shallow[0], PAL.shallow[1], n), mouth * 0.6); // eau douce qui se mêle doucement à la mer
        const sh = ocean ? (SEA - f.e) : (1 - wn) * 0.05;
        if (sh < (ocean ? 0.0015 : 0.006) && wn > 1.3 && !(fresh && f.e < SEA + 0.012)) col = mix(col, hex('#5f7c84'), ocean ? 0.35 : 0.45);
        if (pm(gy, 5) === 2 && hash2(Math.floor(gx / 6), gy, seed + 3) < 0.22) col = mul(col, 1.28);
        if (rn < 1) { // pont
          const k = rK[ek];
          col = k === 1 ? mul(PLANK, ((gx >> 1) & 1 ? 1 : 0.85) * (0.9 + 0.2 * gr)) : mul(CONC, 0.9 + 0.15 * gr);
          if (rn > 0.82) col = k === 1 ? hex('#3e2e20') : hex('#8a8880');
          else if (rn > 0.72) col = mul(col, 0.6);
        }
      } else {
        let [c1, c2] = PAL[bio];
        col = mix(c1, c2, n);
        if (!hu && bio !== 'peak' && bio !== 'urban' && border[tk]) {
          // biomes voisins qui s'interpénètrent : on bruite humidité et température pour la couleur
          const jm = (sample(NZ11, px, py) - 0.5) * 0.06 + (gr - 0.5) * 0.03, jt = (sample(NZ13, px, py) - 0.5) * 0.06 + (hash2(gx, gy, seed + 122) - 0.5) * 0.03;
          const fA = { e: Math.max(f.e, SEA + 0.005), m: f.m + jm, t: f.t + jt, tox: f.tox }, fB = { e: fA.e, m: f.m - jm * 0.7, t: f.t - jt * 0.7, tox: f.tox };
          const bA = biomeOf(fA), bB = biomeOf(fB), okB = (x: Biome) => x !== 'deep' && x !== 'shallow' && x !== 'peak' && x !== 'urban' && x !== 'sand';
          const ca = okB(bA) ? mix(PAL[bA][0], PAL[bA][1], n) : col, cb = okB(bB) ? mix(PAL[bB][0], PAL[bB][1], n) : col;
          col = mix(mix(ca, cb, 0.5), col, 0.35);
          if (okB(bA)) bio = bA === 'grass' || bA === 'dry' || bA === 'tundra' ? bA : bio;
        }
        // grandes taches de teinte : herbe plus verte, plus sèche, plus sombre
        const n2 = sample(NZ70, px, py), n3 = sample(NZ23, px, py);
        if (bio === 'grass' || bio === 'dry' || bio === 'tundra') col = mix(col, n2 > 0.5 ? hex('#5e6a36') : hex('#76693e'), Math.abs(n2 - 0.5) * 0.9);
        col = mul(col, (0.9 + 0.2 * gr) * (0.93 + 0.14 * n3));
        if (paintField) {
          const pc = Math.floor(gx / PW) * 7 + Math.floor(gy / PH) * 13, horiz = hash2(pc, 1, seed) < 0.5;
          const row = horiz ? pm(gy, 6) : pm(gx, 6), kind = Math.floor(hash2(pc, 2, seed) * 3);
          const fc = [hex('#5d4c32'), hex('#6c6a3a'), hex('#7a6c40')][kind];
          col = mul(fc, row < 2 ? 0.82 : 1.0 + 0.08 * gr);
          if (kind === 1 && row >= 3 && gr > 0.6) col = hex('#6f7a40');
          if (pm(gx, PW) < 2 || pm(gy, PH) < 2) col = mul(hex('#4a5530'), 0.95 + 0.1 * gr); // haies et chemins entre parcelles
          else if (pm(gx, PW) === 2 || pm(gy, PH) === 2) col = mul(col, 0.85);
        } else if (bio === 'urban') {
          if (hash2(gx >> 2, gy >> 2, seed + 15) < 0.05) col = hex('#4f5a36');
          if ((pm(gx, 16) === 0 || pm(gy, 16) === 0) && gr < 0.5) col = mul(col, 0.88);
        }
        // berges boueuses
        if (wn < 1.35) col = mix(col, hex('#5a5038'), (1.35 - wn) / 0.35 * 0.7);
        else if (f.e < SEA + 0.004) col = mix(col, PAL.sand[1], 0.5);
        // relief : lumière venant du nord-ouest
        const s0 = SH[j * (CHUNK + 1) + i], s1 = SH[j * (CHUNK + 1) + i + 1], s2 = SH[(j + 1) * (CHUNK + 1) + i], s3 = SH[(j + 1) * (CHUNK + 1) + i + 1];
        const sh = s0 * w00 + s1 * w10 + s2 * w01 + s3 * w11;
        col = mul(col, Math.min(1.4, Math.max(0.6, sh)));
        if (bio === 'peak') {
          // falaises : roche sombre striée, éboulis, neige seulement sur les crêtes
          const st = vnoise(gx / 3, gy / 9, seed + 31), cr = vnoise(gx / 14, gy / 14, seed + 32);
          col = mix(hex('#3e3b37'), hex('#7a756c'), st * 0.8 + cr * 0.2);
          if (pm(gy + Math.floor(st * 6), 7) === 0) col = mul(col, 0.7);
          col = mul(col, Math.min(1.35, Math.max(0.55, sh)));
          if (f.e - SEA > 0.55 + 0.04 * cr) col = mix(col, hex('#dfe3e3'), 0.8);
        }
        // terrasses : rebord éclairé en haut, petite falaise sombre en dessous → impression de hauteur
        if (bio !== 'peak' && !(rn < 1)) {
          const L = lv(px, py);
          if (L >= 0) {
            // distance (en px) au rebord du niveau supérieur situé juste au-dessus
            let d = 0;
            for (let k = 1; k <= 8; k++) if (lv(px, py - k) > L) { d = k; break; }
            const FH = 3;
            if (d && d <= FH) { // petit talus : terre un peu plus sombre, pas de vide
              col = mix(col, hex('#5a4c3a'), 0.22);
              col = mul(col, 0.9 - d * 0.03);
            } else if (d === FH + 1) col = mul(col, 0.94); // ombre légère au pied
            else if (lv(px, py + 1) < L) col = mul(mix(col, hex('#d8d0a0'), 0.08), 1.1); // rebord éclairé
            else if (lv(px, py - 1) < L) col = mul(col, 1.06);
            else if (lv(px, py + 1) > L) col = mul(col, 0.9);
            else if (lv(px - 1, py) > L || lv(px + 1, py) > L) col = mul(col, 0.9);
            // plus clair à mesure qu'on monte : chaque terrasse se lit comme un étage
            col = mul(col, 0.95 + Math.min(0.1, L * 0.01));
          }
        }
        if (bio === 'toxic' && gr > 0.985) col = hex('#8fbf3a');
        if (rn < 1) { // route
          const k = rK[ek];
          if (k === 1) {
            col = mul(DIRT, 0.88 + 0.22 * gr);
            if (rn > 0.25 && rn < 0.55) col = mul(col, 0.8);
            if (rn > 0.85) col = mix(col, PAL.grass[0], 0.4);
          } else {
            col = mul(k === 3 ? HWY : ASPH, 0.86 + 0.24 * gr);
            if (hash2(gx >> 1, gy >> 1, seed + 13) < 0.05) col = mul(col, 0.6);
            if (hash2(gx >> 2, gy >> 2, seed + 14) < 0.025) col = hex('#3f4c2c');
            if (k === 3 && rn < 0.07 && pm((gx + gy) >> 3, 2) === 0 && gr > 0.3) col = hex('#8a7c50');
            if (rn > 0.88) col = mul(col, 0.75);
          }
        }
      }
      if (SEASON === 3) { // hiver : neige au sol (moins sur les routes), rivières prises par la glace près des berges
        const cover = 0.55 + 0.4 * sample(NZ23, px, py) + (gr - 0.5) * 0.1;
        if (!(ocean || fresh)) col = mix(col, gr < 0.5 ? SNOW : SNOW2, Math.min(0.92, rn < 1 ? cover * 0.45 : cover));
        else if (fresh) { // rivières et lacs gelés : glace bleutée, fissures
          col = mix(col, hex('#c4d4de'), wn > 0.55 ? 0.8 : 0.62);
          if (hash2(gx >> 1, gy, seed + 150) < 0.04 || (pm(gx + gy * 3, 23) === 0 && gr < 0.4)) col = mul(col, 0.82);
          if (gr > 0.93) col = mix(col, hex('#f4f8fc'), 0.6);
        }
      } else if (SEASON === 2 && !(ocean || fresh) && rn >= 1) col = mix(col, hex('#8a7438'), 0.18 * (0.6 + 0.8 * sample(NZ23, px, py)));
      const o = (py * CHUNK_PX + px) * 4;
      img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; img[o + 3] = 255;
    }
  }
  // ---------- tuiles du chunk ----------
  const biomes = new Uint8Array(CHUNK * CHUNK), flags = new Uint8Array(CHUNK * CHUNK);
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) { const k = (j + M) * NE + i + M; biomes[j * CHUNK + i] = tb[k]; flags[j * CHUNK + i] = tflag[k]; }
  // ---------- hautes herbes : touffes en volume (le même dessin sert devant les jambes du personnage) ----------
  paintGrass(P, X0, Y0, X0 - 3, Y0, X0 + CHUNK_PX + 3, Y0 + CHUNK_PX + 12, seed, (tx, ty) => {
    const li = tx - ex0, lj = ty - ey0;
    if (li < 0 || lj < 0 || li >= NE || lj >= NE) return 0;
    const k = lj * NE + li; if (!(tflag[k] & FLAG_GRASS)) return 0;
    const b = BIOME_LIST[tb[k]]; return b === 'dry' || b === 'tundra' ? 2 : b === 'swamp' ? 3 : 1;
  });
  // ---------- petit décor au sol ----------
  const rng = new RNG(Math.floor(hash2(chx, chy, seed + 77) * 1e9));
  const tbAt = (px: number, py: number) => BIOME_LIST[tb[((py >> 4) + M) * NE + (px >> 4) + M]];
  const flAt = (px: number, py: number) => tflag[((py >> 4) + M) * NE + (px >> 4) + M];
  for (let k = 0; k < 2600; k++) {
    const x = rng.int(0, CHUNK_PX - 1), y = rng.int(1, CHUNK_PX - 1), bio = tbAt(x, y);
    if (flAt(x, y) & FLAG_ROAD) continue;
    if (bio === 'grass' || bio === 'forest' || bio === 'swamp' || bio === 'dry' || bio === 'tundra') {
      const c = bio === 'dry' || bio === 'tundra' ? rng.pick([hex('#7a7244'), hex('#4a4428')]) : rng.pick([hex('#5a6e3c'), hex('#2a3a22'), hex('#687a42')]);
      P.blend(x, y, c); P.blend(x, y - 1, mul(c, 1.12));
      const fl = vnoise((X0 + x) / 26, (Y0 + y) / 26, seed + 130);
      if (bio === 'grass' && SEASON < 2 && (rng.chance(0.05) || fl > 0.72)) { // parterres de fleurs sauvages
        const fc = fl > 0.72 ? [hex('#c8b04e'), hex('#a86a78'), hex('#d8d0b0'), hex('#7a6ab0')][Math.floor(vnoise((X0 + x) / 60, (Y0 + y) / 60, seed + 131) * 4)] : rng.pick([hex('#c8b04e'), hex('#a86a78'), hex('#d8d0b0')]);
        P.blend(x + 1, y - 1, fc); if (fl > 0.8) P.blend(x, y - 2, mul(fc, 0.9));
      }
    } else if (bio === 'urban' && rng.chance(0.35)) {
      P.blend(x, y, rng.pick([hex('#6a665e'), hex('#33312d'), hex('#7a7468')]));
    } else if ((bio === 'rock' || bio === 'peak') && rng.chance(0.25)) {
      P.disc(x, y, rng.range(0.6, 2.2), hex('#5a5750')); P.blend(x - 1, y - 1, hex('#8a867c'));
    }
  }
  // ---------- objets : bâtiments, arbres, accessoires ----------
  const props: Prop[] = [];
  const pois: Poi[] = [];
  const inChunk = (tx: number, ty: number) => tx >= x0 && tx < x0 + CHUNK && ty >= y0 && ty < y0 + CHUNK;
  for (const b of allB) {
    const pr = buildingProp(b);
    if (pr.bx + pr.bw < X0 - 2 || pr.bx > X0 + CHUNK_PX + 2 || pr.by + pr.bh < Y0 - 2 || pr.by > Y0 + CHUNK_PX + 2) continue;
    props.push(pr);
  }
  for (const s of sites) for (const sp of s.props) {
    const pr = siteProp(s, sp);
    if (pr.bx + pr.bw < X0 || pr.bx > X0 + CHUNK_PX || pr.by + pr.bh < Y0 || pr.by > Y0 + CHUNK_PX) continue;
    props.push(pr);
  }
  for (let j = -1; j < CHUNK + M; j++) for (let i = -M; i < CHUNK + M; i++) {
    const li = i + M, lj = j + M, k = lj * NE + li;
    if (block[k] || tflag[k] & FLAG_ROAD || (tflag[k] & FLAG_FIELD && hash2(x0 + i, y0 + j, seed + 59) > 0.02)) continue;
    const wx = x0 + i, wy = y0 + j, bio = BIOME_LIST[tb[k]], ff = tf[k];
    const h = hash2(wx, wy, seed + 55);
    const px = wx * TILE + 3 + hash2(wx, wy, seed + 56) * 10, py = wy * TILE + 5 + hash2(wx, wy, seed + 57) * 9;
    const r1 = hash2(wx, wy, seed + 58);
    let kind = '', r = 0;
    if (bio === 'forest' && h < 0.3) { kind = r1 < 0.18 ? 'birch' : ff.t < 0.42 ? 'pine' : 'leaf'; r = kind === 'pine' ? 6 + r1 * 3 : 7.5 + r1 * 4.5; }
    else if (bio === 'forest' && h < 0.46) { kind = r1 < 0.35 ? 'fern' : r1 < 0.6 ? 'bush' : r1 < 0.72 ? 'stump' : r1 < 0.8 ? 'log' : r1 < 0.88 ? 'mushroom' : 'berry'; r = 3 + r1 * 2; }
    else if (bio === 'pine' && h < 0.34) { kind = r1 < 0.08 ? 'birch' : 'pine'; r = 6 + r1 * 3.5; }
    else if (bio === 'pine' && h < 0.44) { kind = r1 < 0.4 ? 'fern' : r1 < 0.6 ? 'stump' : r1 < 0.75 ? 'log' : r1 < 0.85 ? 'mushroom' : 'rock'; r = 2.5 + r1 * 2; }
    else if (bio === 'snow' && ff.m > 0.42 && h < 0.2) { kind = 'snowpine'; r = 5.5 + r1 * 2.5; }
    else if (bio === 'tundra' && h < 0.03) { kind = 'pine'; r = 4.5 + r1 * 1.5; }
    else if (bio === 'tundra' && h < 0.08) { kind = r1 < 0.5 ? 'lichen' : r1 < 0.8 ? 'rock' : 'drybush'; r = 2 + r1 * 2; }
    else if (bio === 'grass' && h < 0.035) { kind = h < 0.012 ? (r1 < 0.2 ? 'birch' : 'leaf') : r1 < 0.4 ? 'bush' : r1 < 0.6 ? 'berry' : r1 < 0.75 ? 'stump' : r1 < 0.88 ? 'rock' : 'log'; r = h < 0.012 ? 8 + r1 * 4 : 3.5; }
    else if (bio === 'dry' && h < 0.03) { kind = h < 0.004 ? 'dead' : r1 < 0.6 ? 'drybush' : 'rock'; r = h < 0.004 ? 5 : 2.5 + r1 * 2; }
    else if (bio === 'urban' && h < 0.025) { kind = h < 0.012 ? 'leaf' : 'bush'; r = h < 0.012 ? 7.5 : 3; }
    else if (bio === 'swamp' && h < 0.16) { kind = h < 0.05 ? 'dead' : h < 0.08 ? 'birch' : h < 0.13 ? 'reed' : 'mushroom'; r = kind === 'birch' ? 6 : 5; }
    else if (bio === 'toxic' && h < 0.1) { kind = 'dead'; r = 5 + r1 * 2; }
    else if ((bio === 'rock' || bio === 'peak') && h < 0.1) { kind = 'rock'; r = 2.5 + r1 * 3.5; }
    else if (bio === 'field' && h < 0.004) { kind = 'leaf'; r = 8; }
    if (!kind) continue;
    if (!['leaf', 'pine', 'snowpine', 'birch', 'dead'].includes(kind)) { if (inChunk(wx, wy)) drawDeco(P, { k: kind, x: px, y: py, r }, X0, Y0, true); continue; }
    props.push(treeProp(`t:${wx}:${wy}`, kind, px, py, r));
  }
  // véhicules sur les routes et caisses
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    const k = (j + M) * NE + i + M, wx = x0 + i, wy = y0 + j, fl = tflag[k];
    if (fl & (FLAG_SOLID | FLAG_BRIDGE)) continue;
    const h = hash2(wx, wy, seed + 401), bio = BIOME_LIST[tb[k]];
    if (bio === 'deep' || bio === 'shallow' || bio === 'peak') continue;
    if (fl & FLAG_ROAD && h < (bio === 'urban' ? 0.016 : 0.007) && !(tflag[k + 1] & FLAG_SOLID)) {
      const rr = hash2(wx, wy, seed + 402);
      pois.push({ id: `c:${wx}:${wy}`, type: 'car', x: wx, y: wy, w: 2, h: 1, name: rr < 0.4 ? 'Lada rouillée' : rr < 0.7 ? 'Voiture abandonnée' : rr < 0.85 ? 'Épave de camionnette' : 'Bus calciné', roof: rr });
    } else if (!(fl & FLAG_ROAD) && !block[k] && h > 0.99968) { // rares : ~1 cache pour 3 chunks
      const rr = hash2(wx, wy, seed + 403);
      pois.push({ id: `x:${wx}:${wy}`, type: 'crate', x: wx, y: wy, w: 1, h: 1, name: rr < 0.4 ? 'Caisse abandonnée' : rr < 0.7 ? 'Sac de voyageur' : 'Cache de survivant', roof: rr });
    }
  }
  // dessin trié par ligne de pied
  props.sort((a, b) => a.y - b.y || (a.id < b.id ? -1 : 1));
  for (const p of pois) if (p.type === 'car') drawCar(P, p.x * TILE - X0, p.y * TILE - Y0 + 3, p.roof);
  for (const pr of props) drawProp(P, pr, X0, Y0, true);
  // les caches ne sont pas peintes dans le sol : la scène les affiche et les retire une fois fouillées
  for (const b of allB) if (inChunk(b.x, b.y)) pois.push(b);
  const myProps = props.filter(p => p.y >= Y0 && p.y < Y0 + CHUNK_PX && Math.floor(p.x / CHUNK_PX) === chx);
  return { pixels: img, biomes, flags, pois, props: myProps };
}

// ====================================================================== props
const T = TILE;
/** Hauteur d'un étage en pixels (un personnage fait 24 px). */
export const FLOOR_H = 13;
export function wallH(b: Poi): number {
  switch (b.style) {
    case 'hutch': return 8; case 'tower': return 46; case 'lighthouse': return 80; case 'silo': return 42; case 'tent': return 12; case 'wreck': return 9; case 'bunker': return 9; case 'booth': return 16;
    default: return (b.floors || 1) * FLOOR_H + 7;
  }
}
function buildingProp(b: Poi): Prop {
  if (b.ob) {
    const c = obCorners(b.ob), wh = wallH(b), pitch = LOOK[b.style || 'house']?.roofKind === 'pitch' ? Math.min(16, b.ob.dep * T * 0.4) : 0;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let k = 0; k < 4; k++) { x0 = Math.min(x0, c[k * 2] * T); x1 = Math.max(x1, c[k * 2] * T); y0 = Math.min(y0, c[k * 2 + 1] * T); y1 = Math.max(y1, c[k * 2 + 1] * T); }
    const foot = Math.max(...[1, 3, 5, 7].map(k => c[k])) * T;
    return { id: b.id, k: 'bld', x: b.ob.cx * T, y: foot, r: 0, bx: Math.floor(x0) - 3, by: Math.floor(y0 - wh - pitch) - 3, bw: Math.ceil(x1 - x0) + 14, bh: Math.ceil(y1 - y0 + wh + pitch) + 10, poi: b };
  }
  const wh = wallH(b), extra = b.style === 'church' ? 22 : b.style === 'lighthouse' ? 10 : b.style === 'tower' ? 8 : b.style === 'mill' ? 10 : 2;
  const bx = b.x * T - 3, by = b.y * T - wh - extra, bw = b.w * T + 10, bh = b.h * T + wh + extra + 6;
  return { id: b.id, k: 'bld', x: b.x * T + b.w * T / 2, y: (b.y + b.h) * T, r: 0, bx, by, bw, bh, poi: b };
}
function treeProp(id: string, k: string, x: number, y: number, r: number): Prop {
  const tall = k === 'pine' || k === 'snowpine' ? 3.3 : k === 'dead' ? 2.4 : k === 'birch' ? 3.2 : 2.9;
  return { id, k, x, y, r, bx: Math.floor(x - r * 1.5 - 3), by: Math.floor(y - r * tall - 3), bw: Math.ceil(r * 3 + 10), bh: Math.ceil(r * tall + 7) };
}
function siteProp(s: Site, sp: { k: string; x: number; y: number }): Prop {
  const x = sp.x * T, y = sp.y * T, id = `p:${s.id}:${sp.k}:${sp.x}:${sp.y}`;
  const box: Record<string, [number, number, number, number]> = { // décalage x, hauteur au-dessus du pied, largeur, sous le pied
    pump: [-1, 14, 8, 3], canopy: [-2, 26, 7 * T + 4, 4], antenna: [-8, 78, 18, 4], pylon: [-10, 58, 22, 4], transformer: [-2, 14, 22, 4], sandbags: [-2, 8, 3 * T, 4],
    barrier: [-2, 10, 4 * T, 4], boat: [-2, 10, 3 * T, 6], woodpile: [-2, 10, 2 * T, 4], firepit: [-2, 8, 18, 4], minecart: [-2, 12, 20, 4], graves: [-2, 12, 3 * T, 4],
    fence: [-2, 12, 18 * T + 4, 16 * T], tank: [-2, 18, 3 * T + 6, 6], debris: [-4, 10, 30, 6], car: [-2, 12, 32, 6],
  };
  const [ox, hh, w, below] = box[sp.k] || [-2, 12, 20, 4];
  const yb = sp.k === 'fence' ? y : y + T;
  return { id, k: sp.k, x: x + w / 2, y: sp.k === 'fence' ? y : yb, r: 0, bx: x + ox, by: yb - hh, bw: w, bh: hh + below };
}

/** Dessine un prop dans un tampon dont l'origine est (ox, oy) en pixels monde. */
export function drawProp(P: Px, pr: Prop, ox: number, oy: number, shadows: boolean) {
  if (pr.k === 'bld' && pr.poi) drawBuilding(P, pr.poi, ox, oy, shadows);
  else if (['leaf', 'pine', 'snowpine', 'dead', 'birch'].includes(pr.k)) drawDeco(P, { k: pr.k, x: pr.x, y: pr.y, r: pr.r }, ox, oy, shadows);
  else drawSiteProp(P, pr, ox, oy, shadows);
}
/** Prop seul sur fond transparent (utilisé par la scène pour l'effet « passer derrière »). */
export function propPixels(pr: Prop): Uint8ClampedArray {
  const P = new Px(pr.bw, pr.bh);
  drawProp(P, pr, pr.bx, pr.by, false);
  return P.d;
}

function drawDeco(P: Px, d: { k: string; x: number; y: number; r: number }, ox: number, oy: number, shadows: boolean) {
  const rng = new RNG(Math.floor((d.x * 7919 + d.y * 104729) % 1e9) + 7);
  const x = d.x - ox, y = d.y - oy, r = d.r;
  if (d.k === 'rock') {
    if (shadows) P.shadow(x + 2, y + 1, r * 1.1, r * 0.6);
    P.ellipse(x, y - r * 0.3, r, r * 0.75, hex('#4e4b45')); P.ellipse(x - r * 0.25, y - r * 0.55, r * 0.6, r * 0.45, hex('#6c685f')); P.blend(x - r * 0.5, y - r * 0.8, hex('#8e8a80'));
    return;
  }
  if (d.k === 'fern') { // fougère : frondes en éventail
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45, L = r * (1 + rng.next() * 0.5); for (let t = 0; t <= L; t++) P.blend(x + Math.cos(a) * t, y + Math.sin(a) * t * 0.7 + t * t * 0.04, t > L * 0.6 ? hex('#5c8038') : hex('#3c5a28')); }
    return;
  }
  if (d.k === 'stump') { if (shadows) P.shadow(x + 2, y + 1, 4, 1.5, 0.35); P.rect(x - 2, y - 3, 5, 4, hex('#4a3624')); P.rect(x - 2, y - 4, 5, 1, hex('#8a6e4a')); P.blend(x, y - 4, hex('#6a5034')); P.blend(x + 2, y - 2, hex('#2e2216')); return; }
  if (d.k === 'log') { if (shadows) P.shadow(x + 1, y + 1, 7, 1.5, 0.35); const L = 10 + Math.floor(r); P.rect(x - L / 2, y - 3, L, 3, hex('#4a3624')); P.rect(x - L / 2, y - 3, L, 1, hex('#6a5034')); P.rect(x + L / 2 - 1, y - 3, 2, 3, hex('#8a6e4a')); if (rng.chance(0.5)) P.blend(x, y - 4, hex('#4e6a34')); return; }
  if (d.k === 'mushroom') { for (let k = 0; k < 3; k++) { const mx = x + rng.int(-3, 3), my = y + rng.int(-1, 1), c = rng.chance(0.3) ? hex('#a8402e') : hex('#b0a080'); P.blend(mx, my, hex('#d8d0c0')); P.rect(mx - 1, my - 2, 3, 1, c); P.blend(mx, my - 3, mul(c, 1.15)); } return; }
  if (d.k === 'berry') { if (shadows) P.shadow(x + 2, y + 1, r * 1.1, r * 0.4, 0.3); P.ellipse(x, y - r * 0.6, r * 1.1, r * 0.75, hex('#22341c')); P.ellipse(x - r * 0.3, y - r * 0.85, r * 0.6, r * 0.4, hex('#3e5a2c')); for (let k = 0; k < 5; k++) P.blend(x + rng.int(-3, 3), y - r * 0.6 + rng.int(-2, 1), rng.chance(0.5) ? hex('#3a3a8a') : hex('#9a2e3a')); return; }
  if (d.k === 'drybush') { for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (rng.next() - 0.5) * 2.4, L = r * (0.8 + rng.next() * 0.6); P.line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.8, rng.chance(0.5) ? hex('#6e5e3a') : hex('#8a7a4a')); } return; }
  if (d.k === 'lichen') { for (let k = 0; k < 10; k++) P.blend(x + rng.int(-3, 3), y + rng.int(-2, 1), rng.pick([hex('#8a8a5a'), hex('#a09a6a'), hex('#6a7a5a'), hex('#b0784a')]), 0.8); return; }
  if (d.k === 'reed') { for (let k = 0; k < 4; k++) { P.line(x + k * 1.5, y, x + k * 1.5 + rng.range(-1, 1), y - 3 - rng.int(0, 2), hex('#6a7a3a')); } return; }
  if (d.k === 'bush') {
    if (shadows) P.shadow(x + 2, y + 1, r * 1.1, r * 0.5, 0.4);
    P.ellipse(x, y - r * 0.6, r * 1.1, r * 0.8, hex('#24341e')); P.ellipse(x - r * 0.3, y - r * 0.9, r * 0.6, r * 0.45, hex('#3b5230'));
    if (rng.chance(0.35)) for (let k = 0; k < 3; k++) P.blend(x + rng.int(-2, 2), y - r * 0.6 + rng.int(-1, 1), hex('#8a2e2a'));
    return;
  }
  const OL = hex('#121510');
  if (d.k === 'dead') {
    if (shadows) P.shadow(x + 3, y + 1, 5, 2, 0.35);
    const c = hex('#3e3428'), H = r * 2.2;
    P.rect(x - 1, y - H, 2, H, c); P.rect(x - 1, y - H, 1, H, hex('#56493a'));
    for (let k = 0; k < 5; k++) { const hy = y - H * (0.35 + k * 0.13), dir = k % 2 ? 1 : -1, L = r * (0.9 - k * 0.12); P.line(x, hy, x + dir * L, hy - L * 0.7, c); }
    return;
  }
  if (shadows) P.shadow(x + r * 0.6, y + 1, r * 1.1, r * 0.38, 0.3);
  const hv = rng.next(); // variété de teinte propre à chaque arbre
  if (d.k === 'pine' || d.k === 'snowpine') {
    const H = r * 3.1, tiers = 4 + (r > 6.5 ? 1 : 0);
    const pal = hv < 0.5 ? [hex('#14241a'), hex('#1e3424'), hex('#2c4a30'), hex('#3e6038')] : hv < 0.85 ? [hex('#16261e'), hex('#203a2c'), hex('#2e5040'), hex('#42684e')] : [hex('#1a2618'), hex('#2a3a20'), hex('#3c522a'), hex('#566c36')];
    P.rect(x - 1, y - 4, 2, 4, hex('#3a2a1c')); P.blend(x, y - 4, hex('#2a1e14')); P.blend(x, y - 3, hex('#2a1e14'));
    for (let t = 0; t < tiers; t++) {
      const base = y - 3 - t * (H - 4) / tiers * 0.82, th = (H - 3) / tiers * 1.35, tw = r * (1.2 - t * (0.85 / tiers));
      for (let yy = 0; yy < th; yy++) {
        const ry = Math.round(base - th + yy), k = yy / th;
        const half = tw * k * (0.86 + 0.14 * Math.sin(yy * 2.3 + t * 1.7)) + (hash2(Math.round(x), ry, 5) - 0.5) * 1.4; // bords dentelés
        for (let xx = Math.floor(-half); xx <= half; xx++) {
          const side = xx / Math.max(1, half), shade = 1.4 - side * 0.9 - k * 0.5 + (hash2(Math.round(x) + xx, ry, 7) - 0.5) * 0.6;
          let c = pal[Math.max(0, Math.min(3, Math.floor(shade)))];
          if (yy > th - 2) c = pal[0];
          P.blend(x + xx, ry, c);
          if ((d.k === 'snowpine' || SEASON === 3) && k < 0.6 && side < 0.3 && hash2(Math.round(x) + xx, ry, 9) < 0.75) P.blend(x + xx, ry, hex('#d0d8dc'), 0.85);
        }
      }
    }
    return;
  }
  // feuillus et bouleaux : tronc visible, houppier fait de plusieurs touffes éclairées du nord-ouest
  const birch = d.k === 'birch';
  if (SEASON === 3) { // hiver : arbres nus, branches poudrées de neige
    const tc = birch ? hex('#d8d4c8') : hex('#4a3a2a'), th = r * 2;
    P.rect(x - 1, y - th, 2, th + 1, tc);
    for (let k = 0; k < 7; k++) {
      const hy = y - th * (0.4 + k * 0.09), dir = k % 2 ? 1 : -1, L = r * (1.1 - k * 0.11);
      P.line(x, hy, x + dir * L, hy - L * 0.8, tc); P.line(x + dir * L * 0.5, hy - L * 0.4, x + dir * L * 0.8, hy - L * 1.1, tc);
      P.blend(x + dir * L, hy - L * 0.8 - 1, SNOW); P.blend(x + dir * L * 0.8, hy - L * 1.1 - 1, SNOW);
    }
    return;
  }
  const pal = SEASON === 2 && hv < 0.75 ? (hv < 0.3 ? [hex('#3a2416'), hex('#5e3620'), hex('#8a4e28'), hex('#b0703a')] : [hex('#3a3418'), hex('#5e5424'), hex('#8a7a30'), hex('#b49c44')])
    : birch ? [hex('#2e4424'), hex('#4a6a30'), hex('#6a8c44'), hex('#90ac5c')]
    : hv < 0.4 ? [hex('#1a2c18'), hex('#2a4422'), hex('#3e5e2c'), hex('#5e823e')]
    : hv < 0.7 ? [hex('#1e2e1e'), hex('#2e4630'), hex('#446444'), hex('#628658')]
    : hv < 0.94 ? [hex('#26301a'), hex('#3a4a24'), hex('#56682e'), hex('#7a8a42')]
    : hv < 0.98 ? [hex('#3a3418'), hex('#5e5424'), hex('#8a7a30'), hex('#b49c44')]   // jaunissant
    : [hex('#3a2416'), hex('#5e3620'), hex('#8a4e28'), hex('#b0703a')];                // roux
  const trunkH = r * (birch ? 1.3 : 1.1), tc = birch ? hex('#d8d4c8') : hex('#3e2e1e');
  P.rect(x - 1, y - trunkH, 2, trunkH + 1, tc); P.rect(x, y - trunkH, 1, trunkH + 1, birch ? hex('#a8a498') : hex('#2c2016'));
  P.blend(x - 2, y, tc); P.blend(x + 1, y, mul(tc, 0.8));
  if (birch) for (let k = 0; k < 4; k++) P.blend(x - 1 + (k & 1), y - trunkH + 2 + k * 3, hex('#2a2620'));
  const cy = y - trunkH - r * 0.7;
  const cl: [number, number, number][] = [[x, cy, r * 0.72]];
  const nC = birch ? 5 : 6 + rng.int(0, 2);
  for (let k = 0; k < nC; k++) { const a = rng.next() * 6.28, dd = r * (0.35 + rng.next() * 0.3); cl.push([x + Math.cos(a) * dd, cy + Math.sin(a) * dd * 0.75, r * (birch ? 0.36 : 0.42) * (0.8 + rng.next() * 0.4)]); }
  const x0 = Math.floor(x - r * 1.4), x1 = Math.ceil(x + r * 1.4), y0 = Math.floor(cy - r * 1.3), y1 = Math.ceil(cy + r * 1.1);
  for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
    let best = -1, bn = 0, bny = 0;
    for (const [qx, qy, qr] of cl) { const dx = (px - qx) / qr, dy = (py - qy) / qr, v = 1 - (dx * dx + dy * dy); if (v > best) { best = v; bn = dx; bny = dy; } }
    if (best < 0) continue;
    const gap = birch && hash2(px + Math.round(ox), py + Math.round(oy), 13) < 0.12;
    if (gap) continue;
    const light = -bn * 0.55 - bny * 0.8 + 0.25 - (py - cy) / r * 0.25 + (hash2(px + Math.round(ox), py + Math.round(oy), 11) - 0.5) * 0.45;
    let lvl = light > 0.75 ? 3 : light > 0.25 ? 2 : light > -0.3 ? 1 : 0;
    if (best < 0.12) lvl = Math.min(lvl, 1); // bord des touffes un peu plus sombre, pas de contour noir
    P.blend(px, py, pal[lvl]);
  }
}

// ---------------------------------------------------------------------- bâtiments en vue 3/4
interface BLook { wall: C3; roof: C3; roofKind: 'pitch' | 'flat'; tex: 'log' | 'brick' | 'panel' | 'plaster' | 'metal' | 'wood' | 'concrete'; win: 'small' | 'row' | 'none' | 'wide'; frame: C3; }
const LOOK: Record<string, BLook> = {
  hutch: { wall: hex('#7a5e3e'), roof: hex('#5e5a52'), roofKind: 'pitch', tex: 'wood', win: 'none', frame: hex('#8a7a5a') },
  shack: { wall: hex('#6a5236'), roof: hex('#5e5a52'), roofKind: 'pitch', tex: 'wood', win: 'small', frame: hex('#8a7a5a') },
  izba: { wall: hex('#6a4c32'), roof: hex('#5a5550'), roofKind: 'pitch', tex: 'log', win: 'small', frame: hex('#c8c0a8') },
  house: { wall: hex('#8a7a60'), roof: hex('#6a3a2c'), roofKind: 'pitch', tex: 'plaster', win: 'small', frame: hex('#d0c8b0') },
  brick: { wall: hex('#7a4636'), roof: hex('#4e5450'), roofKind: 'pitch', tex: 'brick', win: 'small', frame: hex('#c8c0b0') },
  panel: { wall: hex('#8a8880'), roof: hex('#5e5c56'), roofKind: 'flat', tex: 'panel', win: 'row', frame: hex('#b8b4aa') },
  factory: { wall: hex('#6e6a60'), roof: hex('#4c4a46'), roofKind: 'flat', tex: 'brick', win: 'wide', frame: hex('#8a8478') },
  warehouse: { wall: hex('#6a6e6a'), roof: hex('#5a5e5a'), roofKind: 'pitch', tex: 'metal', win: 'none', frame: hex('#8a8a84') },
  shop: { wall: hex('#8a8270'), roof: hex('#504e48'), roofKind: 'flat', tex: 'plaster', win: 'wide', frame: hex('#a89a7a') },
  hospital: { wall: hex('#b4b0a4'), roof: hex('#62605a'), roofKind: 'flat', tex: 'panel', win: 'row', frame: hex('#d8d4c8') },
  police: { wall: hex('#6c7466'), roof: hex('#4e524c'), roofKind: 'flat', tex: 'concrete', win: 'row', frame: hex('#a0a898') },
  school: { wall: hex('#a08a5c'), roof: hex('#5a5852'), roofKind: 'flat', tex: 'plaster', win: 'row', frame: hex('#d8ccaa') },
  church: { wall: hex('#c0b8a8'), roof: hex('#4a6a5a'), roofKind: 'pitch', tex: 'plaster', win: 'small', frame: hex('#e0d8c8') },
  station: { wall: hex('#9a8a6a'), roof: hex('#5a4a3a'), roofKind: 'pitch', tex: 'plaster', win: 'wide', frame: hex('#d0c4a4') },
  barn: { wall: hex('#6a4430'), roof: hex('#5e5a54'), roofKind: 'pitch', tex: 'wood', win: 'none', frame: hex('#9a8a6a') },
  cabin: { wall: hex('#5e4430'), roof: hex('#4a4038'), roofKind: 'pitch', tex: 'log', win: 'small', frame: hex('#9a8a70') },
  mill: { wall: hex('#6a5038'), roof: hex('#5a4a3a'), roofKind: 'pitch', tex: 'wood', win: 'small', frame: hex('#a89878') },
  booth: { wall: hex('#5e6658'), roof: hex('#464c42'), roofKind: 'flat', tex: 'concrete', win: 'small', frame: hex('#9aa090') },
  gas: { wall: hex('#a8a090'), roof: hex('#5a5852'), roofKind: 'flat', tex: 'plaster', win: 'wide', frame: hex('#c8402e') },
  bunker: { wall: hex('#6a6a62'), roof: hex('#5a6050'), roofKind: 'flat', tex: 'concrete', win: 'none', frame: hex('#222') },
  lighthouse: { wall: hex('#d0ccc0'), roof: hex('#8a3a2e'), roofKind: 'flat', tex: 'plaster', win: 'small', frame: hex('#e0dcd0') },
  tower: { wall: hex('#5e4632'), roof: hex('#4a3e34'), roofKind: 'pitch', tex: 'wood', win: 'small', frame: hex('#9a8a70') },
  silo: { wall: hex('#8a8a84'), roof: hex('#6a6a64'), roofKind: 'flat', tex: 'metal', win: 'none', frame: hex('#9a9a94') },
};
const OUT = hex('#15120f');
function drawBuilding(P: Px, b: Poi, ox: number, oy: number, shadows: boolean) {
  if (b.ob) return drawOriented(P, b, ox, oy, shadows);
  const st = b.style || 'house';
  const X = b.x * T - ox, Y = b.y * T - oy, W = b.w * T, D = b.h * T, WH = wallH(b);
  const rng = new RNG(Math.floor(b.roof * 1e9) + 11);
  const ruin = b.ruin ?? 0.5;
  if (st === 'tent') return drawTent(P, X, Y, W, D, rng, shadows);
  if (st === 'wreck') return drawWreck(P, X, Y, W, D, rng, shadows);
  if (st === 'tower') return drawTower(P, X, Y, W, D, shadows);
  if (st === 'lighthouse') return drawLighthouse(P, X, Y, W, D, shadows);
  if (st === 'silo') return drawSilo(P, X, Y, W, D, shadows);
  const L = LOOK[st] || LOOK.house;
  const roofCols = st === 'house' || st === 'izba' ? [hex('#6a3a2c'), hex('#5a5550'), hex('#4a5a4e'), hex('#7a5034'), hex('#5e4a3a')] : [L.roof];
  const roof = roofCols[Math.floor(b.roof * roofCols.length) % roofCols.length];
  const top = Y - WH;               // haut du toit
  const front = Y + D - WH;         // haut de la façade
  if (shadows) { P.shadeRect(X + W, top + 5, 6, D + WH - 5, 0.4); P.shadeRect(X + 5, Y + D, W + 1, 4, 0.38); }
  // façade
  for (let j = 0; j < WH; j++) for (let i = 0; i < W; i++) {
    let c = L.wall;
    const gx = i, gy = j;
    switch (L.tex) {
      case 'log': c = mul(c, gy % 3 === 2 ? 0.62 : gy % 3 === 0 ? 1.12 : 1); if (i < 2 || i >= W - 2) c = mul(hex('#8a6a48'), gy % 3 === 1 ? 1.1 : 0.85); break;
      case 'brick': c = (gy % 3 === 2 || (gx + (Math.floor(gy / 3) % 2) * 3) % 6 === 0) ? mul(c, 0.72) : mul(c, 0.95 + 0.1 * hash2(gx >> 2, gy, 7)); break;
      case 'panel': c = (gx % 10 === 0 || gy % 9 === 0) ? mul(c, 0.82) : mul(c, 0.97 + 0.06 * hash2(gx >> 3, gy >> 3, 9)); break;
      case 'metal': c = mul(c, gx % 3 === 0 ? 0.8 : 1.02); break;
      case 'wood': c = mul(c, gx % 4 === 0 ? 0.7 : 0.95 + 0.08 * hash2(gx >> 2, 1, 5)); break;
      case 'concrete': c = mul(c, 0.94 + 0.1 * hash2(gx >> 1, gy >> 1, 3)); break;
      default: c = mul(c, 0.95 + 0.08 * hash2(gx >> 1, gy >> 1, 1));
    }
    if (j < 2) c = mul(c, 0.7);                       // ombre du toit
    if (j > WH - 3) c = mul(c, 0.82);                 // soubassement
    if (hash2(gx + X, gy + Y, 21) < 0.012 * ruin) c = mul(c, 0.55);
    P.blend(X + i, front + j, c);
  }
  // salissures
  for (let k = 0; k < W * ruin * 0.3; k++) { const sx = X + rng.int(0, W - 1), sy = front + rng.int(2, WH - 1); P.rect(sx, sy, 1, rng.int(1, 4), hex('#2a2620'), 0.35); }
  // fenêtres et porte
  const floors = Math.max(1, Math.round((WH - 7) / FLOOR_H));
  const doorX = X + Math.floor(W / 2) - 2 + (st === 'izba' ? 6 : 0);
  if (L.win !== 'none') {
    for (let f = 0; f < floors; f++) {
      const wy = Y + D - (f + 1) * FLOOR_H + 3;
      const step = L.win === 'row' ? 6 : L.win === 'wide' ? 10 : 9, ww = L.win === 'wide' ? 7 : 3, wh = L.win === 'wide' ? 4 : 5;
      for (let wx = X + 3; wx + ww <= X + W - 2; wx += step) {
        if (f === 0 && wx + ww > doorX - 1 && wx < doorX + 7) continue;
        const r = hash2(wx + ox, wy + oy, 31);
        const broken = r < 0.25 + ruin * 0.3, boarded = !broken && r < 0.38 + ruin * 0.2;
        P.rect(wx - 1, wy - 1, ww + 2, wh + 2, L.frame, st === 'izba' || st === 'house' || st === 'church' ? 1 : 0.55);
        P.rect(wx, wy, ww, wh, broken ? hex('#0e0f10') : boarded ? hex('#5e4630') : hex('#2b3a44'));
        if (!broken && !boarded) { P.blend(wx, wy, hex('#6a8492')); if (ww > 3) P.blend(wx + 1, wy, hex('#5a7482')); }
        if (boarded) { P.line(wx, wy, wx + ww - 1, wy + wh - 1, hex('#3a2a1c')); P.rect(wx, wy + 2, ww, 1, hex('#7a5e40')); }
        if (st === 'izba' && f === 0) { P.rect(wx - 1, wy - 2, ww + 2, 1, L.frame); P.blend(wx + 1, wy - 3, L.frame); }
      }
    }
  }
  if (st !== 'bunker') {
    const dw = st === 'factory' || st === 'warehouse' || st === 'barn' ? 10 : 5, dh = st === 'factory' || st === 'warehouse' || st === 'barn' ? 13 : 11;
    const dx = st === 'factory' || st === 'warehouse' || st === 'barn' ? X + Math.floor(W / 2) - 4 : doorX;
    P.rect(dx - 1, Y + D - dh - 1, dw + 2, dh + 1, mul(L.frame, 0.7));
    P.rect(dx, Y + D - dh, dw, dh, ruin > 0.7 ? hex('#121212') : st === 'factory' || st === 'warehouse' ? hex('#4a4a46') : hex('#3e2c1e'));
    if (st === 'factory' || st === 'warehouse' || st === 'barn') for (let k = 1; k < dh; k += 2) P.rect(dx, Y + D - dh + k, dw, 1, hex('#2a2a28'), 0.5);
  } else P.rect(X + 4, Y + D - 4, W - 8, 2, hex('#0c0c0c'));
  if (st === 'gas') { P.rect(X + 2, front + 1, W - 4, 3, hex('#b83a2a')); P.rect(X + 2, front + 1, W - 4, 1, hex('#d8604a')); }
  if (st === 'hospital') { P.rect(X + W / 2 - 3, front + 3, 7, 2, hex('#c83a2e')); P.rect(X + W / 2 - 1, front + 1, 2, 6, hex('#c83a2e')); }
  if (st === 'shop' || st === 'station') P.rect(X + 3, front + 2, W - 6, 3, hex('#3a4a5a'));
  // toit (vu de dessus, décalé de la hauteur des murs)
  const hole = ruin > 0.62 && st !== 'bunker' && st !== 'booth';
  if (L.roofKind === 'pitch') {
    const horiz = W >= D;
    for (let j = 0; j < D; j++) for (let i = -1; i <= W; i++) {
      let c: C3;
      if (horiz) { const near = j >= D / 2; c = mul(roof, near ? 1.08 : 0.82); if ((near ? j - D / 2 : j) % 3 === 0) c = mul(c, 0.86); if (Math.abs(j - D / 2) < 1) c = mul(roof, 1.3); }
      else { const left = i < W / 2; c = mul(roof, left ? 1.1 : 0.8); if ((i + (j >> 2)) % 3 === 0) c = mul(c, 0.9); if (Math.abs(i - W / 2 + 0.5) < 1) c = mul(roof, 1.3); }
      if (st === 'izba' || st === 'barn' || st === 'cabin' || st === 'mill') c = mul(c, 0.95 + 0.1 * hash2(i >> 1, j, 3));
      else if ((i + (j % 6 < 3 ? 0 : 2)) % 4 === 0) c = mul(c, 0.9);
      if (hash2(i + X, j + Y, 23) < 0.03) c = mul(c, 0.7 + 0.2 * hash2(i, j, 4));
      P.blend(X + i, top + j, SEASON === 3 ? mix(c, SNOW, 0.7) : c);
    }
    P.rect(X - 1, top + D - 1, W + 2, 1, mul(roof, 0.5));
  } else {
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const edge = i < 2 || j < 2 || i >= W - 2 || j >= D - 2;
      let c = edge ? mul(roof, 1.25) : mul(roof, 0.92 + 0.12 * vnoise((i + X) / 5, (j + Y) / 5, 17));
      if (!edge && hash2(i + X, j + Y, 25) < 0.015) c = mul(c, 0.7);
      P.blend(X + i, top + j, SEASON === 3 ? mix(c, SNOW, 0.7) : c);
    }
    for (let k = 0; k < Math.max(1, (W * D) / 260); k++) { const vx = X + rng.int(3, W - 7), vy = top + rng.int(3, D - 6); P.rect(vx, vy, 4, 3, mul(roof, 1.35)); P.rect(vx, vy + 3, 4, 1, mul(roof, 0.6)); }
    if (st === 'panel' || st === 'hospital') for (let k = 0; k < 3; k++) { const vx = X + rng.int(3, W - 5); P.rect(vx, top + 3, 2, 2, hex('#2a2826')); }
  }
  if (hole) {
    const hx = X + rng.int(2, Math.max(2, W - 12)), hy = top + rng.int(1, Math.max(1, D - 10)), hw = Math.min(W - 4, rng.int(6, 14)), hh = Math.min(D - 3, rng.int(5, 10));
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      if (((i - hw / 2) / (hw / 2)) ** 2 + ((j - hh / 2) / (hh / 2)) ** 2 > 1 + 0.4 * hash2(i, j, 27)) continue;
      P.blend(hx + i, hy + j, (i + j) % 5 === 0 ? hex('#4a3624') : hex('#1a1714'));
    }
  }
  if (st === 'church') drawDome(P, X + W / 2, top + D / 2 + 2, rng);
  if (st === 'mill') drawMillBlades(P, X + W / 2, front - 2);
  if (st === 'factory') { const cx = X + W - 8; P.rect(cx, top - 14, 5, 16, hex('#6a4a3a')); P.rect(cx, top - 14, 5, 2, hex('#3a2a22')); P.rect(cx, top - 14, 1, 16, hex('#8a6a54')); }
  // contour et gravats
  P.rect(X - 1, top, 1, D + WH, OUT, 0.6); P.rect(X + W, top, 1, D + WH, OUT, 0.6); P.rect(X, top - 1, W, 1, OUT, 0.5); P.rect(X, Y + D, W, 1, OUT, 0.6);
  for (let k = 0; k < W * ruin * 0.25; k++) P.blend(X + rng.int(-2, W + 1), Y + D + rng.int(0, 2), mul(hex('#6e6a62'), 0.6 + rng.next() * 0.5));
}
/** Remplit un polygone (coordonnées du tampon) en appelant f pour chaque pixel. */
function fillPoly(P: Px, pts: number[], f: (x: number, y: number) => void) {
  let y0 = Infinity, y1 = -Infinity;
  for (let k = 1; k < pts.length; k += 2) { y0 = Math.min(y0, pts[k]); y1 = Math.max(y1, pts[k]); }
  const n = pts.length / 2;
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(P.h - 1, Math.ceil(y1)); y++) {
    const yc = y + 0.5, xs: number[] = [];
    for (let i = 0; i < n; i++) {
      const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], by = pts[((i + 1) % n) * 2 + 1];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(P.w, Math.round(xs[i + 1])); x++) f(x, y);
  }
}
/**
 * Bâtiment orienté selon sa rue, en vue 3/4 : ombre, murs tournés vers nous (façade, côtés, ou arrière),
 * pignons, toit à deux pans ou terrasse, fenêtres par étage, porte côté rue si elle est visible.
 * Lumière venant du nord-ouest.
 */
function drawOriented(P: Px, b: Poi, ox: number, oy: number, shadows: boolean) {
  const o = b.ob!, st = b.style || 'house', L = LOOK[st] || LOOK.house;
  const rng = new RNG(Math.floor(b.roof * 1e9) + 11), ruin = b.ruin ?? 0.5;
  const roofCols = st === 'house' || st === 'izba' ? [hex('#6a3a2c'), hex('#5a5550'), hex('#4a5a4e'), hex('#7a5034'), hex('#5e4a3a')] : [L.roof];
  const roof = roofCols[Math.floor(b.roof * roofCols.length) % roofCols.length];
  const WH = wallH(b), pitched = L.roofKind === 'pitch', pitch = pitched ? Math.min(16, o.dep * T * 0.4) : 0;
  const ux = Math.cos(o.ang), uy = Math.sin(o.ang), vx = -uy, vy = ux;
  const C = obCorners(o).map((v, i) => v * T - (i % 2 ? oy : ox));          // coins au sol (tampon)
  const cx = o.cx * T - ox, cy = o.cy * T - oy, HL = o.len * T / 2, HD = o.dep * T / 2;
  const up = (pts: number[], z: number) => pts.map((v, i) => (i % 2 ? v - z : v));
  // ombre portée au sud-est
  if (shadows) { const sh = C.map((v, i) => v + (i % 2 ? 3 : 4 + WH * 0.12)); fillPoly(P, sh, (x, y) => P.darken(x, y, 0.38)); }
  // ---- murs visibles (normale tournée vers le bas de l'écran)
  const edges: { a: number; b: number; nx: number; ny: number; long: boolean; front: boolean }[] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, ex = C[j * 2] - C[i * 2], ey = C[j * 2 + 1] - C[i * 2 + 1], el = Math.hypot(ex, ey);
    let nx = ey / el, ny = -ex / el;
    const mx = (C[i * 2] + C[j * 2]) / 2 - cx, my = (C[i * 2 + 1] + C[j * 2 + 1]) / 2 - cy;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const long = i % 2 === 0, front = long && (nx * vx + ny * vy) * o.front > 0.5;
    edges.push({ a: i, b: j, nx, ny, long, front });
  }
  for (const e of edges.filter(e => e.ny > 0.06).sort((p, q) => p.ny - q.ny)) {
    const ax = C[e.a * 2], ay = C[e.a * 2 + 1], bx = C[e.b * 2], by = C[e.b * 2 + 1];
    const len = Math.hypot(bx - ax, by - ay), gable = pitched && !e.long ? pitch : 0;
    const light = 0.8 + 0.22 * Math.max(0, e.ny) - 0.12 * Math.max(0, e.nx) + 0.06 * Math.max(0, -e.nx);
    const quad = [ax, ay, bx, by, bx, by - WH - gable, ax, ay - WH - gable];
    const floors = Math.max(1, Math.round((WH - 7) / FLOOR_H));
    const step = L.win === 'row' ? 6 : L.win === 'wide' ? 10 : 9, ww = L.win === 'wide' ? 7 : 3, wh = L.win === 'wide' ? 4 : 5;
    const doorW = st === 'factory' || st === 'warehouse' || st === 'barn' ? 10 : 5, doorH = doorW > 5 ? 13 : 11;
    fillPoly(P, quad, (x, y) => {
      const t = Math.abs(bx - ax) > 0.5 ? (x + 0.5 - ax) / (bx - ax) : 0.5;
      if (t < -0.02 || t > 1.02) return;
      const s = t * len, h = ay + (by - ay) * t - (y + 0.5);
      const hmax = WH + gable * (1 - Math.abs(2 * t - 1));
      if (h < 0 || h > hmax) return;
      const gx = Math.floor(s), gy = Math.floor(h);
      let c = L.wall;
      switch (L.tex) {
        case 'log': c = mul(c, gy % 3 === 2 ? 0.62 : gy % 3 === 0 ? 1.12 : 1); if (s < 2 || s > len - 2) c = mul(hex('#8a6a48'), gy % 3 === 1 ? 1.1 : 0.85); break;
        case 'brick': c = (gy % 3 === 2 || (gx + (Math.floor(gy / 3) % 2) * 3) % 6 === 0) ? mul(c, 0.72) : mul(c, 0.95 + 0.1 * hash2(gx >> 2, gy, 7)); break;
        case 'panel': c = (gx % 10 === 0 || gy % 9 === 0) ? mul(c, 0.82) : mul(c, 0.97 + 0.06 * hash2(gx >> 3, gy >> 3, 9)); break;
        case 'metal': c = mul(c, gx % 3 === 0 ? 0.8 : 1.02); break;
        case 'wood': c = mul(c, gx % 4 === 0 ? 0.7 : 0.95 + 0.08 * hash2(gx >> 2, 1, 5)); break;
        default: c = mul(c, 0.95 + 0.08 * hash2(gx >> 1, gy >> 1, 1));
      }
      if (h > WH - 2 && h <= WH) c = mul(c, 0.7);
      if (h < 2) c = mul(c, 0.8);
      // fenêtres (pas sur le pignon) et porte
      if (h < WH - 2 && L.win !== 'none') {
        const f = Math.floor((h - 1) / FLOOR_H), fy = h - f * FLOOR_H - 4;
        if (f < floors && fy >= 0 && fy < wh) {
          const wsx = ((s - 3) % step + step) % step;
          const doorZone = e.front && f === 0 && Math.abs(s - len / 2) < doorW / 2 + 3;
          if (!doorZone && wsx < ww && s > 2 && s < len - 2) {
            const r = hash2(Math.floor((s - 3) / step) + b.x * 7, f + b.y * 3, 31), broken = r < 0.25 + ruin * 0.3, boarded = !broken && r < 0.38 + ruin * 0.2;
            c = broken ? hex('#0e0f10') : boarded ? (fy === 2 ? hex('#7a5e40') : hex('#5e4630')) : (wsx < 1 && fy < 1 ? hex('#6a8492') : hex('#2b3a44'));
          } else if (!doorZone && (wsx === ww || wsx === step - 1) && s > 2 && s < len - 2 && (st === 'izba' || st === 'house' || st === 'church')) c = mix(c, L.frame, 0.5);
        }
      }
      if (e.front && Math.abs(s - len / 2) < doorW / 2 && h < doorH) c = ruin > 0.7 ? hex('#121212') : st === 'factory' || st === 'warehouse' ? hex('#4a4a46') : hex('#3e2c1e');
      if (e.front && Math.abs(Math.abs(s - len / 2) - doorW / 2 - 0.5) < 0.6 && h < doorH + 1) c = mul(L.frame, 0.7);
      if (hash2(x + ox, y + oy, 21) < 0.012 * ruin) c = mul(c, 0.55);
      P.blend(x, y, mul(c, light));
    });
    // arêtes verticales
    P.line(ax, ay, ax, ay - WH, OUT, 0.45); P.line(bx, by, bx, by - WH, OUT, 0.45);
  }
  // ---- toit
  const top = up(C, WH);
  if (!pitched) {
    fillPoly(P, top, (x, y) => {
      const wx = x + 0.5 - cx, wy = y + 0.5 + WH - cy, u = wx * ux + wy * uy, v = wx * vx + wy * vy;
      const edge = Math.min(HL - Math.abs(u), HD - Math.abs(v));
      let c = edge < 2 ? mul(roof, 1.25) : mul(roof, 0.92 + 0.12 * vnoise((x + ox) / 5, (y + oy) / 5, 17));
      if (edge >= 2 && hash2(x + ox, y + oy, 25) < 0.015) c = mul(c, 0.7);
      if (ruin > 0.62 && Math.hypot((u - HL * 0.3) / (HL * 0.35), (v + HD * 0.1) / (HD * 0.45)) < 1 + 0.4 * hash2(x, y, 27)) c = (x + y) % 5 === 0 ? hex('#4a3624') : hex('#1a1714');
      P.blend(x, y, c);
    });
    for (let k = 0; k < Math.max(1, o.len * o.dep / 16); k++) {
      const u = rng.range(-HL + 4, HL - 6), v = rng.range(-HD + 3, HD - 5), x = cx + ux * u + vx * v, y = cy + uy * u + vy * v - WH;
      P.rect(x, y, 4, 3, mul(roof, 1.35)); P.rect(x, y + 3, 4, 1, mul(roof, 0.6));
    }
  } else {
    // deux pans le long du grand axe ; le pan éloigné d'abord
    const ridgeA = [cx - ux * HL, cy - uy * HL - WH - pitch], ridgeB = [cx + ux * HL, cy + uy * HL - WH - pitch];
    const halves = [-1, 1].map(sd => {
      const pts = sd < 0 ? [top[0], top[1], top[2], top[3], ridgeB[0], ridgeB[1], ridgeA[0], ridgeA[1]] : [ridgeA[0], ridgeA[1], ridgeB[0], ridgeB[1], top[4], top[5], top[6], top[7]];
      return { sd, pts, ny: vy * sd };
    }).sort((p, q) => p.ny - q.ny);
    for (const hf of halves) {
      const k = hf.ny < -0.2 ? 0.82 : hf.ny > 0.2 ? 1.06 : 0.94 + 0.12 * (-vx * hf.sd);
      fillPoly(P, hf.pts, (x, y) => {
        const wx = x + 0.5 - cx;
        let z = WH + pitch / 2, v = 0;
        for (let it = 0; it < 3; it++) { const wy = y + 0.5 + z - cy; v = wx * vx + wy * vy; z = WH + pitch * Math.max(0, 1 - Math.abs(v) / HD); }
        const u = wx * ux + (y + 0.5 + z - cy) * uy;
        let c = mul(roof, k);
        if (Math.floor(Math.abs(v)) % 3 === 0) c = mul(c, 0.87);
        if (Math.abs(v) < 1) c = mul(roof, 1.28);
        if (st === 'izba' || st === 'barn' || st === 'cabin' || st === 'mill') c = mul(c, 0.95 + 0.1 * hash2(Math.floor(u) >> 1, Math.floor(v), 3));
        if (hash2(x + ox, y + oy, 23) < 0.03) c = mul(c, 0.75);
        // toit percé d'un seul côté : trou irrégulier, chevrons visibles
        const hsd = b.roof * 7 % 1 < 0.5 ? 1 : -1, hu = HL * ((b.roof * 13 % 1) - 0.5) * 0.9;
        if (ruin > 0.62 && hf.sd === hsd && Math.hypot((u - hu) / (HL * 0.28), (v - HD * 0.45 * hsd) / (HD * 0.35)) < 0.8 + 0.5 * vnoise(x / 3, y / 3, 27))
          c = Math.floor(u + 400) % 5 === 0 ? hex('#4a3624') : hex('#16130f');
        else if (SEASON === 3) c = mix(c, Math.abs(v) < 1 ? SNOW2 : SNOW, 0.72);
        P.blend(x, y, c);
      });
    }
    P.line(ridgeA[0], ridgeA[1], ridgeB[0], ridgeB[1], mul(roof, 1.35));
  }
  // contour du toit et gravats
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.line(top[i * 2], top[i * 2 + 1], top[j * 2], top[j * 2 + 1], OUT, 0.55); }
  for (let k = 0; k < o.len * 4 * ruin; k++) { const u = rng.range(-HL, HL), v = HD + rng.range(0, 3); P.blend(cx + ux * u + vx * v * o.front, cy + uy * u + vy * v * o.front, mul(hex('#6e6a62'), 0.6 + rng.next() * 0.5)); }
}
function drawDome(P: Px, cx: number, cy: number, rng: RNG) {
  const gold = rng.chance(0.5);
  const c1 = gold ? hex('#b08a3a') : hex('#3e6a58'), c2 = gold ? hex('#e0c060') : hex('#6a9a80');
  P.rect(cx - 3, cy - 10, 6, 10, hex('#c8c0b0')); P.rect(cx - 3, cy - 10, 1, 10, hex('#e0d8c8'));
  for (let j = 0; j < 9; j++) { const hw = Math.round(Math.sin((j / 9) * Math.PI) * 5 + (j > 5 ? 0 : 0)); P.rect(cx - hw, cy - 19 + j, hw * 2, 1, j < 4 ? c2 : c1); }
  P.blend(cx - 2, cy - 16, hex('#fff6d0'));
  P.rect(cx, cy - 24, 1, 5, hex('#c8b060')); P.rect(cx - 2, cy - 23, 5, 1, hex('#c8b060'));
}
function drawMillBlades(P: Px, cx: number, cy: number) {
  const c = hex('#5a4630');
  for (let k = -12; k <= 12; k++) { P.blend(cx + k, cy + k * 0.4, c); P.blend(cx - k * 0.4, cy + k, c); }
  P.disc(cx, cy, 1.5, hex('#2a2018'));
}
function drawTent(P: Px, X: number, Y: number, W: number, D: number, rng: RNG, shadows: boolean) {
  if (shadows) P.shadow(X + W / 2 + 3, Y + D - 2, W / 2 + 2, 4, 0.35);
  const c = rng.pick([hex('#5a6a40'), hex('#7a6a48'), hex('#4a5a5a')]);
  for (let j = 0; j < 16; j++) { const hw = (j / 16) * (W / 2); P.rect(X + W / 2 - hw, Y + D - 16 + j, hw, 1, mul(c, 1.1)); P.rect(X + W / 2, Y + D - 16 + j, hw, 1, mul(c, 0.75)); }
  P.rect(X + W / 2 - 1, Y + D - 7, 3, 7, hex('#1a1a14'));
}
function drawWreck(P: Px, X: number, Y: number, W: number, D: number, rng: RNG, shadows: boolean) {
  if (shadows) P.shadeRect(X + 3, Y + 3, W, D, 0.35);
  const c = rng.chance(0.5) ? hex('#7a7c78') : hex('#5a4a3e');
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const e = Math.abs(j - D / 2) / (D / 2);
    if (e > 1 - 0.15 * Math.sin(i / W * Math.PI)) continue;
    let k = 1.15 - e * 0.5;
    if (hash2(i, j, 41) < 0.08) k *= 0.6;
    P.blend(X + i, Y + j, mul(c, k));
  }
  for (let k = 0; k < 6; k++) P.rect(X + rng.int(4, W - 6), Y + rng.int(2, D - 4), rng.int(2, 5), 2, hex('#1a1a18'));
  for (let k = 0; k < 30; k++) P.blend(X + rng.int(0, W), Y + rng.int(0, D), hex('#6a3a22'), 0.7);
}
function drawTower(P: Px, X: number, Y: number, W: number, D: number, shadows: boolean) {
  const base = Y + D, H = 34, c = hex('#5e4632');
  if (shadows) P.shadow(X + W / 2 + 10, base, 12, 3, 0.3);
  P.line(X + 2, base, X + 7, base - H, c); P.line(X + W - 3, base, X + W - 8, base - H, c);
  for (let k = 6; k < H; k += 7) P.line(X + 3 + k * 0.12, base - k, X + W - 4 - k * 0.12, base - k, mul(c, 0.8));
  P.rect(X + 2, base - H - 8, W - 4, 8, hex('#6a5038')); P.rect(X + 5, base - H - 6, W - 10, 3, hex('#1a1612'));
  P.rect(X, base - H - 12, W, 4, hex('#4a3e34')); P.rect(X, base - H - 12, W, 1, hex('#6a5a4a'));
}
function drawLighthouse(P: Px, X: number, Y: number, W: number, D: number, shadows: boolean) {
  const base = Y + D, H = 60, cx = X + W / 2;
  if (shadows) P.shadow(cx + 14, base, 16, 4, 0.3);
  for (let j = 0; j < H; j++) { const hw = 7 - j * 0.04; const band = Math.floor(j / 10) % 2; P.rect(cx - hw, base - j, hw * 2, 1, band ? hex('#b83a2e') : hex('#d8d4c8')); P.rect(cx - hw, base - j, 2, 1, hex('#f0ece0'), 0.6); }
  P.rect(cx - 6, base - H - 8, 12, 8, hex('#2a3038')); P.rect(cx - 4, base - H - 7, 8, 5, hex('#e8d890'));
  P.rect(cx - 7, base - H - 10, 14, 3, hex('#3a3a3a'));
}
function drawSilo(P: Px, X: number, Y: number, W: number, D: number, shadows: boolean) {
  const base = Y + D, H = 30, cx = X + W / 2, r = W / 2;
  if (shadows) P.shadeRect(X + 4, base - 2, W, 4, 0.35);
  for (let j = 0; j < H; j++) for (let i = -r; i < r; i++) { const k = 1.15 - Math.abs(i + r * 0.3) / r * 0.5; P.blend(cx + i, base - j, mul(hex('#8a8a84'), j % 8 === 0 ? k * 0.8 : k)); }
  P.ellipse(cx, base - H, r, 4, hex('#a8a8a0')); P.ellipse(cx, base - H, r - 2, 2.5, hex('#7a7a74'));
}

function drawSiteProp(P: Px, pr: Prop, ox: number, oy: number, shadows: boolean) {
  const x = pr.bx - ox, y = pr.by - oy, yb = pr.y - oy;
  const rng = new RNG(Math.floor(pr.bx * 31 + pr.by * 17));
  switch (pr.k) {
    case 'pump': if (shadows) P.shadeRect(x + 4, yb - 2, 6, 3, 0.3); P.rect(x + 1, yb - 12, 5, 12, hex('#b84030')); P.rect(x + 2, yb - 10, 3, 3, hex('#e0d8c0')); P.rect(x + 1, yb - 12, 5, 1, hex('#d86a50')); break;
    case 'canopy': { const w = pr.bw - 4; P.rect(x + 4, yb - 18, 2, 18, hex('#8a8a84')); P.rect(x + w - 4, yb - 18, 2, 18, hex('#8a8a84')); P.rect(x + 2, yb - 26, w, 8, hex('#c8c4b8')); P.rect(x + 2, yb - 20, w, 2, hex('#b83a2a')); P.rect(x + 2, yb - 26, w, 1, hex('#e8e4d8')); break; }
    case 'antenna': { const cx = x + 9; P.rect(cx, yb - 76, 1, 76, hex('#8a8e92')); for (let k = 8; k < 76; k += 8) { P.line(cx - 4 + k * 0.04, yb - k, cx, yb - k - 6, hex('#7a7e82')); P.line(cx + 4 - k * 0.04, yb - k, cx, yb - k - 6, hex('#7a7e82')); } P.blend(cx, yb - 77, hex('#e83a2a')); if (shadows) P.shadeRect(cx + 2, yb - 1, 26, 2, 0.25); break; }
    case 'pylon': { const cx = x + 11; P.line(cx - 7, yb, cx - 1, yb - 54, hex('#7a7e80')); P.line(cx + 7, yb, cx + 1, yb - 54, hex('#7a7e80')); for (let k = 8; k < 54; k += 9) P.line(cx - 7 + k * 0.11, yb - k, cx + 7 - k * 0.11, yb - k - 4, hex('#6a6e70')); P.rect(cx - 10, yb - 46, 21, 1, hex('#8a8e90')); break; }
    case 'transformer': P.rect(x + 2, yb - 12, 18, 12, hex('#6a7064')); P.rect(x + 2, yb - 12, 18, 2, hex('#8a9084')); for (let k = 0; k < 4; k++) P.rect(x + 4 + k * 4, yb - 10, 2, 8, hex('#4a5048')); break;
    case 'sandbags': for (let k = 0; k < 7; k++) { P.ellipse(x + 4 + k * 6, yb - 3, 3.5, 2.5, hex('#8a7a58')); P.ellipse(x + 7 + k * 6, yb - 6, 3.5, 2.5, hex('#9a8a66')); } break;
    case 'barrier': P.rect(x + 2, yb - 8, 2, 8, hex('#4a4a46')); P.rect(x + 2, yb - 8, pr.bw - 4, 2, hex('#d8d0c0')); for (let k = 0; k < pr.bw - 4; k += 8) P.rect(x + 2 + k, yb - 8, 4, 2, hex('#c83a2a')); break;
    case 'boat': P.ellipse(x + 22, yb - 4, 20, 5, hex('#4a3a2a')); P.ellipse(x + 22, yb - 5, 17, 3, hex('#6a5038')); P.rect(x + 20, yb - 8, 1, 4, hex('#3a2a1c')); break;
    case 'woodpile': for (let k = 0; k < 6; k++) { P.disc(x + 4 + (k % 3) * 6 + (k > 2 ? 3 : 0), yb - 3 - (k > 2 ? 4 : 0), 2.6, hex('#7a5a3a')); P.blend(x + 4 + (k % 3) * 6 + (k > 2 ? 3 : 0), yb - 3 - (k > 2 ? 4 : 0), hex('#c8a070')); } break;
    case 'firepit': for (let k = 0; k < 8; k++) { const a = k * 0.785; P.rect(x + 8 + Math.cos(a) * 5, yb - 4 + Math.sin(a) * 3, 2, 2, hex('#5a5650')); } P.rect(x + 6, yb - 5, 5, 2, hex('#1a1612')); break;
    case 'minecart': P.rect(x + 2, yb - 10, 16, 8, hex('#5a5048')); P.rect(x + 2, yb - 10, 16, 2, hex('#7a6a5a')); P.disc(x + 5, yb - 2, 2, hex('#2a2a2a')); P.disc(x + 15, yb - 2, 2, hex('#2a2a2a')); P.rect(x + 3, yb - 9, 14, 2, hex('#2a2a2a')); break;
    case 'graves': for (let k = 0; k < 5; k++) { const gx = x + 4 + k * 9, gy = yb - 2 - (k % 2) * 6; P.rect(gx, gy - 8, 1, 8, hex('#6a6a64')); P.rect(gx - 2, gy - 6, 5, 1, hex('#6a6a64')); } break;
    case 'fence': { const w = pr.bw - 4, h = pr.bh - 12; for (let k = 0; k < w; k += 2) { P.blend(x + 2 + k, y + 12, hex('#8a8a84')); P.blend(x + 2 + k, y + 12 + h, hex('#8a8a84')); } for (let k = 0; k < h; k += 2) { P.blend(x + 2, y + 12 + k, hex('#8a8a84')); P.blend(x + 2 + w, y + 12 + k, hex('#8a8a84')); } for (let k = 0; k < w; k += 12) { P.rect(x + 2 + k, y + 6, 1, 6, hex('#6a6a64')); P.rect(x + 2 + k, y + 6 + h, 1, 6, hex('#6a6a64')); } break; }
    case 'tank': { const c = hex('#4a5236'); if (shadows) P.shadeRect(x + 6, yb - 2, pr.bw - 6, 5, 0.35); P.rect(x + 2, yb - 12, pr.bw - 8, 12, c); P.rect(x + 2, yb - 4, pr.bw - 8, 4, hex('#2a2a24')); P.rect(x + 12, yb - 18, 16, 7, mul(c, 1.15)); P.rect(x + 28, yb - 16, 18, 3, mul(c, 0.9)); break; }
    case 'debris': for (let k = 0; k < 10; k++) P.rect(x + rng.int(0, 26), yb - rng.int(2, 9), rng.int(2, 5), rng.int(1, 3), rng.pick([hex('#7a7c78'), hex('#4a4a46'), hex('#6a3a22')])); break;
    case 'car': drawCar(P, x + 2, yb - 10, rng.next()); break;
  }
}

export function drawCar(P: Px, x: number, y: number, r: number) {
  const body = hex(['#5a6570', '#6a4636', '#4a5a46', '#7a3a2e', '#6a6a58', '#3e4e6a'][Math.floor(r * 6) % 6]);
  const w = 26, h = 11, rng = new RNG(Math.floor(r * 1e9) + 3);
  P.shadeRect(x + 3, y + h - 1, w, 3, 0.4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
    P.blend(x + i, y + j, mul(body, j < 5 ? 1.15 : 0.8));
  }
  P.rect(x + 6, y + 1, 13, 4, mul(body, 1.3)); P.rect(x + 5, y + 5, 15, 3, hex('#2a3640')); P.rect(x + 6, y + 5, 2, 1, hex('#6a8090'));
  P.rect(x + 2, y + 9, 4, 2, hex('#141414')); P.rect(x + w - 6, y + 9, 4, 2, hex('#141414'));
  for (let k = 0; k < 30; k++) P.blend(x + rng.int(1, w - 2), y + rng.int(1, h - 2), mul(hex('#6a3a22'), 0.7 + rng.next() * 0.5));
  P.rect(x - 1, y, 1, h, OUT, 0.5); P.rect(x + w, y, 1, h, OUT, 0.5);
}
/** Image d'une cache (affichée par la scène). */
export function crateCanvas(): HTMLCanvasElement {
  const P = new Px(12, 12); drawCrate(P, 2, 2);
  const c = document.createElement('canvas'); c.width = 12; c.height = 12; c.getContext('2d')!.putImageData(new ImageData(P.d as Uint8ClampedArray<ArrayBuffer>, 12, 12), 0, 0); return c;
}
function drawCrate(P: Px, x: number, y: number) {
  const s = 8;
  P.shadeRect(x + 2, y + 2, s, s, 0.4);
  P.rect(x, y, s, s, hex('#6a5236')); P.rect(x, y, s, 2, hex('#8a6c46')); P.rect(x, y, 1, s, hex('#8a6c46'));
  P.rect(x, y + 4, s, 1, hex('#3a2c1e')); P.rect(x - 1, y - 1, s + 2, 1, OUT, 0.5);
}

// exposé pour la carte
export { freshWater };

// ====================================================================== hautes herbes
export const RELIEF_STEP = 0.028;
/** Densité continue des hautes herbes au pixel (0..1), indépendante des tuiles. */
function grassDens(gx: number, gy: number, seed: number, swamp: boolean) {
  const wx = gx / TILE, wy = gy / TILE;
  const m = vnoise(wx / 11, wy / 11, seed + 71) + (vnoise(wx / 3, wy / 3, seed + 72) - 0.5) * 0.16 - (swamp ? 0.55 : 0.64);
  return Math.max(0, Math.min(1, 0.25 + m / 0.05));
}
const GR_G = [hex('#263018'), hex('#36461f'), hex('#4a5c28'), hex('#5e7032'), hex('#76863e')];
const GR_D = [hex('#4a4126'), hex('#635734'), hex('#7d7042'), hex('#978952'), hex('#b4a466')];
/**
 * Peint les touffes d'herbe haute dont le pied est dans [x0,x1[ × [y0,y1[ (pixels monde), ligne par ligne
 * pour que les touffes du bas recouvrent celles du haut. kind(tx,ty) : 0 rien, 1 vert, 2 sec, 3 marais.
 * minBase : ne dessine que les touffes dont le pied est sous cette ligne (herbes devant le personnage).
 */
export function paintGrass(P: Px, ox: number, oy: number, x0: number, y0: number, x1: number, y1: number, seed: number,
  kind: (tx: number, ty: number) => number, minBase = -Infinity, shade = true) {
  if (shade) for (let gy = Math.max(y0, oy); gy < Math.min(y1, oy + P.h); gy++) for (let gx = Math.max(x0, ox); gx < Math.min(x1, ox + P.w); gx++) {
    const kd = kind(Math.floor(gx / TILE), Math.floor(gy / TILE)); if (!kd) continue;
    const d = grassDens(gx, gy, seed, kd === 3); if (d > 0) P.darken(gx - ox, gy - oy, 0.4 * d); // masse sombre sous les brins
  }
  for (let gy = Math.max(y0, Math.floor(minBase) + 1); gy < y1; gy++) for (let gx = x0; gx < x1; gx++) {
    const h = hash2(gx, gy, seed + 81); if (h > 0.085) continue;
    const kd = kind(Math.floor(gx / TILE), Math.floor(gy / TILE)); if (!kd) continue;
    let d = grassDens(gx, gy, seed, kd === 3);
    { // fondu vers les tuiles sans herbe : pas de bord en escalier
      const tx = Math.floor(gx / TILE), ty = Math.floor(gy / TILE), fx = gx / TILE - tx, fy = gy / TILE - ty, jt = hash2(gx, gy, seed + 83) * 0.5;
      if (!kind(tx - 1, ty)) d *= Math.min(1, fx * 1.6 + jt); if (!kind(tx + 1, ty)) d *= Math.min(1, (1 - fx) * 1.6 + jt);
      if (!kind(tx, ty - 1)) d *= Math.min(1, fy * 1.6 + jt); if (!kind(tx, ty + 1)) d *= Math.min(1, (1 - fy) * 1.6 + jt);
    }
    if (h > 0.085 * d) continue;
    if (SEASON === 3 && h > 0.035 * d) continue;
    const pal = kd === 2 || SEASON >= 2 ? GR_D : GR_G, r = new RNG(Math.floor(hash2(gx, gy, seed + 82) * 1e9));
    const wind = (vnoise(gx / 40, gy / 40, seed + 90) - 0.5) * 3;
    const n = r.int(3, 5), H = (7 + r.int(0, 5)) * (0.5 + 0.5 * d);
    P.blend(gx - ox, gy - oy, pal[0], 0.6); P.blend(gx - ox + 1, gy - oy, pal[0], 0.4);
    for (let b = 0; b < n; b++) {
      const hb = H * (0.6 + 0.4 * r.next()), lean = wind + (b - (n - 1) / 2) * 0.9 + (r.next() - 0.5);
      const bx = gx + (b - (n - 1) / 2) * 0.7;
      for (let k = 0; k < hb; k++) {
        const t = k / hb, x = Math.round(bx + lean * t * t - ox), y = gy - k - oy;
        P.blend(x, y, pal[Math.min(4, Math.floor(t * 3.6 + (b & 1) * 0.6))], t > 0.85 ? 0.8 : 1);
      }
    }
  }
}

// ====================================================================== constructions du joueur orientées
/** Dessine une construction du joueur tournée d'un angle quelconque (mêmes règles que les bâtiments générés). */
export function orientedStruct(style: string, cx: number, cy: number, len: number, dep: number, ang: number, rseed: number, floors = 1) {
  if (style === 'palisade') {
    const ux = Math.cos(ang), uy = Math.sin(ang), HL = len * T / 2, H = 13;
    const xs = [cx - ux * HL, cx + ux * HL], ys = [cy - uy * HL, cy + uy * HL];
    const bx = Math.floor(Math.min(...xs)) - 4, by = Math.floor(Math.min(...ys)) - H - 3, bw = Math.ceil(Math.abs(xs[1] - xs[0])) + 10, bh = Math.ceil(Math.abs(ys[1] - ys[0])) + H + 8;
    const P = new Px(bw, bh), logs: [number, number][] = [];
    for (let u = -HL; u <= HL; u += 2.6) logs.push([cx + ux * u - bx, cy + uy * u - by]);
    logs.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of logs) P.shadow(x + 2, y + 1, 2.5, 1.2, 0.35);
    logs.forEach(([x, y], i) => {
      const hh = H - (i % 3 === 1 ? 2 : 0), c = i % 2 ? hex('#6a4c30') : hex('#7a5a3a');
      P.rect(x - 1, y - hh, 3, hh, c); P.rect(x - 1, y - hh, 1, hh, mul(c, 1.25)); P.rect(x + 1, y - hh, 1, hh, mul(c, 0.7));
      P.blend(x, y - hh - 1, mul(c, 1.1)); P.rect(x - 1, y - hh + 4, 3, 1, hex('#3a2a1c'), 0.6);
    });
    return { data: P.d, bx, by, bw, bh, foot: Math.max(...ys) + 1, poi: null as Poi | null };
  }
  const o = { cx: cx / T, cy: cy / T, len, dep, ang, front: 1 }, c = obCorners(o);
  const xs = [c[0], c[2], c[4], c[6]], ys = [c[1], c[3], c[5], c[7]];
  const poi: Poi = { id: 'struct', type: 'cabin', x: Math.floor(Math.min(...xs)), y: Math.floor(Math.min(...ys)), w: Math.ceil(Math.max(...xs) - Math.min(...xs)), h: Math.ceil(Math.max(...ys) - Math.min(...ys)),
    name: '', roof: rseed, style: style as Poi['style'], floors, ruin: 0, solid: true, ob: o };
  const pr = buildingProp(poi), P = new Px(pr.bw, pr.bh);
  drawProp(P, pr, pr.bx, pr.by, true);
  return { data: P.d, bx: pr.bx, by: pr.by, bw: pr.bw, bh: pr.bh, foot: pr.y, poi };
}

/**
 * Image de 513 × 513 (bord droit et bas recopiés) : une texture qui n'est pas une puissance de 2 est « collée au bord »
 * par la carte graphique. En 512 × 512, WebGL la répète, et sur certains téléphones (Mali) le dernier pixel affiché
 * allait chercher le bord opposé du chunk → fine ligne parasite (souvent bleue, l'eau d'en face).
 */
export function padded(px: Uint8ClampedArray): ImageData {
  const W = Math.sqrt(px.length / 4), P = W + 1, out = new Uint8ClampedArray(P * P * 4);
  for (let y = 0; y < P; y++) { const sy = Math.min(y, W - 1); out.set(px.subarray(sy * W * 4, sy * W * 4 + W * 4), y * P * 4); out.set(px.subarray(sy * W * 4 + (W - 1) * 4, sy * W * 4 + W * 4), y * P * 4 + W * 4); }
  return new ImageData(out, P, P);
}

/** Bâtiment du monde redessiné seul (par ex. réparé : ruine effacée), sur fond transparent. */
export function poiPixels(poi: Poi) {
  const pr = buildingProp(poi), P = new Px(pr.bw, pr.bh);
  drawProp(P, pr, pr.bx, pr.by, true);
  return { data: P.d, bx: pr.bx, by: pr.by, bw: pr.bw, bh: pr.bh, foot: pr.y };
}
