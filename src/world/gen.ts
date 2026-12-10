import { hash2, RNG } from '../core/rng';
import { fbm } from './noise';
import { CHUNK } from '../config';

export type Biome = 'deep' | 'shallow' | 'sand' | 'grass' | 'dry' | 'forest' | 'pine' | 'swamp' | 'rock' | 'snow' | 'toxic' | 'ash';
export const SEA = 0.36;

export interface Fields { e: number; m: number; t: number; tox: number; rv: number; }

const stretch = (v: number, k = 2.2) => Math.min(1, Math.max(0, (v - 0.5) * k + 0.5));

/** Champs continus du monde, en coordonnées de tuile (peuvent être fractionnaires). */
export function fields(tx: number, ty: number, seed: number): Fields {
  const e = stretch(0.6 * fbm(tx, ty, 180, 4, seed) + 0.4 * fbm(tx, ty, 55, 3, seed + 7));
  const m = stretch(fbm(tx, ty, 140, 3, seed + 11), 2.4);
  const t = Math.min(1, Math.max(0, 0.55 + 0.35 * Math.sin(ty / 700) + (fbm(tx, ty, 260, 2, seed + 19) - 0.5) * 0.9));
  const rv = fbm(tx, ty, 230, 2, seed + 31);
  return { e, m, t, tox: toxicity(tx, ty, seed), rv };
}

const CRATER_CELL = 170;
export function craterOf(cx: number, cy: number, seed: number) {
  if (hash2(cx, cy, seed + 101) > 0.2) return null;
  const x = (cx + 0.2 + 0.6 * hash2(cx, cy, seed + 102)) * CRATER_CELL;
  const y = (cy + 0.2 + 0.6 * hash2(cx, cy, seed + 103)) * CRATER_CELL;
  return { x, y, r: 16 + 16 * hash2(cx, cy, seed + 104) };
}
function toxicity(tx: number, ty: number, seed: number): number {
  const cx = Math.floor(tx / CRATER_CELL), cy = Math.floor(ty / CRATER_CELL);
  let best = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const c = craterOf(cx + i, cy + j, seed);
    if (!c) continue;
    const d = Math.hypot(tx - c.x, ty - c.y) / c.r;
    best = Math.max(best, 1 - d);
  }
  return Math.max(0, best);
}

export function biomeOf(f: Fields, px = 0.5): Biome {
  if (f.e < SEA - 0.07) return 'deep';
  if (f.e < SEA) return 'shallow';
  if (f.tox > 0.62) return 'ash';
  if (f.tox > 0.02) return 'toxic';
  if (f.e < SEA + 0.025) return 'sand';
  if (f.e > 0.8) return f.t < 0.5 ? 'snow' : 'rock';
  if (f.t < 0.22) return f.m > 0.5 ? 'pine' : 'snow';
  if (f.m > 0.72 && f.e < 0.52) return 'swamp';
  if (f.m > 0.56) return f.t < 0.42 ? 'pine' : 'forest';
  if (f.m < 0.3) return 'dry';
  return 'grass';
}
export const isRoad = (f: Fields) => Math.abs(f.rv - 0.5) < 0.0045 && f.e >= SEA + 0.01 && f.tox < 0.3;
export const walkable = (b: Biome) => b !== 'deep';

// ---------------- Lieux (POI) ----------------
export type PoiType = 'house' | 'shop' | 'car' | 'crate' | 'cabin';
export interface Poi { id: string; type: PoiType; x: number; y: number; w: number; h: number; name: string; roof: number; }

export const TOWN_CELL = 120;
const TOWN_NAMES = ['Kolsk', 'Ostrova', 'Vetlino', 'Dubrava', 'Krasnoye', 'Lipki', 'Zarya', 'Sosnovka', 'Belyi Yar', 'Gorki', 'Mirny', 'Kamenka', 'Polevoy', 'Ust-Lyra'];
export interface Town { id: string; name: string; x: number; y: number; r: number; houses: Poi[]; streetsX: number[]; streetsY: number[]; }
const townCache = new Map<string, Town | null>();
export function townOf(cx: number, cy: number, seed: number): Town | null {
  const key = cx + ',' + cy;
  if (townCache.has(key)) return townCache.get(key)!;
  let town: Town | null = null;
  if (hash2(cx, cy, seed + 201) < 0.45) {
    const x = Math.round((cx + 0.25 + 0.5 * hash2(cx, cy, seed + 202)) * TOWN_CELL);
    const y = Math.round((cy + 0.25 + 0.5 * hash2(cx, cy, seed + 203)) * TOWN_CELL);
    const f = fields(x, y, seed);
    if (f.e > SEA + 0.06 && f.e < 0.75 && f.tox === 0) {
      const rng = new RNG(Math.floor(hash2(cx, cy, seed + 204) * 1e9));
      const r = rng.int(9, 22);
      const step = 8;
      const streetsX: number[] = [], streetsY: number[] = [];
      for (let k = -Math.floor(r / step); k <= Math.floor(r / step); k++) { streetsX.push(x + k * step); streetsY.push(y + k * step); }
      const houses: Poi[] = [];
      for (const sx of streetsX) for (const sy of streetsY) {
        // un ou deux bâtiments par îlot
        for (let n = 0; n < 2; n++) {
          if (!rng.chance(n === 0 ? 0.85 : 0.35)) continue;
          const w = rng.int(3, 5), h = rng.int(3, 4);
          const hx = sx + 1 + (n === 0 ? 0 : 7 - w - 1) , hy = sy + 1 + rng.int(0, 7 - h - 1);
          if (Math.hypot(hx - x, hy - y) > r + 2) continue;
          const ff = fields(hx + w / 2, hy + h / 2, seed);
          if (ff.e < SEA + 0.02) continue;
          const type: PoiType = rng.chance(0.15) ? 'shop' : 'house';
          houses.push({ id: `h:${hx}:${hy}`, type, x: hx, y: hy, w, h, name: type === 'shop' ? 'Magasin pillé' : rng.pick(['Maison effondrée', 'Maison en ruines', 'Datcha abandonnée', 'Immeuble éventré']), roof: rng.next() });
        }
      }
      town = { id: `t:${cx}:${cy}`, name: TOWN_NAMES[Math.floor(hash2(cx, cy, seed + 205) * TOWN_NAMES.length)], x, y, r, houses, streetsX, streetsY };
    }
  }
  townCache.set(key, town);
  return town;
}
export function townsNear(tx: number, ty: number, seed: number): Town[] {
  const cx = Math.floor(tx / TOWN_CELL), cy = Math.floor(ty / TOWN_CELL);
  const out: Town[] = [];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = townOf(cx + i, cy + j, seed); if (t) out.push(t); }
  return out;
}

/** Lieux isolés d'un chunk (voitures, caisses, cabanes), déterministes. */
export function chunkPois(chx: number, chy: number, seed: number): Poi[] {
  const rng = new RNG(Math.floor(hash2(chx, chy, seed + 301) * 1e9));
  const pois: Poi[] = [];
  const x0 = chx * CHUNK, y0 = chy * CHUNK;
  for (let k = 0; k < 14; k++) {
    const tx = x0 + rng.int(1, CHUNK - 4), ty = y0 + rng.int(1, CHUNK - 3);
    const f = fields(tx + 0.5, ty + 0.5, seed);
    const b = biomeOf(f);
    if (b === 'deep' || b === 'shallow') continue;
    if (isRoad(f) && rng.chance(0.5)) pois.push({ id: `c:${tx}:${ty}`, type: 'car', x: tx, y: ty, w: 2, h: 1, name: rng.pick(['Voiture abandonnée', 'Lada rouillée', 'Épave de camionnette']), roof: rng.next() });
    else if ((b === 'forest' || b === 'pine') && rng.chance(0.08)) pois.push({ id: `k:${tx}:${ty}`, type: 'cabin', x: tx, y: ty, w: 3, h: 3, name: 'Cabane de chasseur', roof: rng.next() });
    else if (rng.chance(0.07)) pois.push({ id: `x:${tx}:${ty}`, type: 'crate', x: tx, y: ty, w: 1, h: 1, name: rng.pick(['Caisse abandonnée', 'Sac de voyageur', 'Cache de survivant']), roof: rng.next() });
  }
  return pois;
}
