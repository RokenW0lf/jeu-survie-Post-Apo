import { shadeSprite } from './sprites';
/**
 * Dangers du monde : animaux sauvages et pillards.
 * Des « bandes » apparaissent de façon déterministe selon le chunk et le biome ; une bande vaincue
 * ne revient qu'après quelques jours.
 */
import { hash2, RNG } from '../core/rng';
import { CHUNK, TILE } from '../config';
import type { Biome } from '../world/gen';
import type { ItemId } from './items';

export type FoeKind = 'wolf' | 'boar' | 'bear' | 'raider' | 'gunner';
export interface FoeDef {
  name: string; plural: string; hp: number; dmg: [number, number]; acc: number; mv: number; range?: number;
  aggro: number;           // distance (tuiles) à laquelle il attaque
  speed: number;           // vitesse de poursuite (px/s)
  loot: { id: ItemId; p: number; n: [number, number] }[];
}
export const FOES: Record<FoeKind, FoeDef> = {
  wolf: { name: 'Loup', plural: 'Loups', hp: 16, dmg: [3, 7], acc: 0.7, mv: 3, aggro: 6, speed: 46,
    loot: [{ id: 'viande_crue', p: 0.9, n: [1, 2] }, { id: 'peau', p: 0.6, n: [1, 1] }] },
  boar: { name: 'Sanglier', plural: 'Sangliers', hp: 26, dmg: [4, 9], acc: 0.65, mv: 2, aggro: 3, speed: 50,
    loot: [{ id: 'viande_crue', p: 1, n: [2, 3] }, { id: 'peau', p: 0.5, n: [1, 1] }] },
  bear: { name: 'Ours', plural: 'Ours', hp: 60, dmg: [9, 16], acc: 0.58, mv: 2, aggro: 4, speed: 40,
    loot: [{ id: 'viande_crue', p: 1, n: [4, 5] }, { id: 'peau', p: 1, n: [2, 2] }] },
  raider: { name: 'Pillard', plural: 'Pillards', hp: 28, dmg: [4, 10], acc: 0.65, mv: 2, aggro: 7, speed: 44,
    loot: [{ id: 'conserve', p: 0.35, n: [1, 1] }, { id: 'bandage', p: 0.3, n: [1, 1] }, { id: 'couteau', p: 0.15, n: [1, 1] }, { id: 'munitions', p: 0.25, n: [1, 3] }, { id: 'vodka', p: 0.2, n: [1, 1] }] },
  gunner: { name: 'Pillard armé', plural: 'Pillards armés', hp: 24, dmg: [7, 12], acc: 0.45, mv: 1, range: 5, aggro: 8, speed: 40,
    loot: [{ id: 'munitions', p: 0.8, n: [2, 5] }, { id: 'fusil', p: 0.18, n: [1, 1] }, { id: 'biscuits', p: 0.4, n: [1, 2] }] },
};

export interface Band { id: string; kinds: FoeKind[]; x: number; y: number; }
/** Bande éventuelle d'un chunk (position en pixels du monde). */
export function chunkBand(cx: number, cy: number, seed: number, biomeAt: (tx: number, ty: number) => Biome, walk: (tx: number, ty: number) => boolean): Band | null {
  const h = hash2(cx, cy, seed + 801);
  const tx = cx * CHUNK + 4 + Math.floor(hash2(cx, cy, seed + 802) * (CHUNK - 8)), ty = cy * CHUNK + 4 + Math.floor(hash2(cx, cy, seed + 803) * (CHUNK - 8));
  const b = biomeAt(tx, ty);
  if (!walk(tx, ty)) return null;
  const r = new RNG(Math.floor(hash2(cx, cy, seed + 804) * 4294967296));
  let kinds: FoeKind[] | null = null;
  if ((b === 'forest' || b === 'pine') && h < 0.2) kinds = r.chance(0.6) ? Array(r.chance(0.3) ? 3 : 2).fill('wolf') : ['boar'];
  else if ((b === 'tundra' || b === 'snow') && h < 0.18) kinds = r.chance(0.65) ? Array(r.chance(0.3) ? 3 : 2).fill('wolf') : ['bear'];
  else if ((b === 'grass' || b === 'dry' || b === 'field' || b === 'swamp') && h < 0.06) kinds = r.chance(0.6) ? ['boar'] : ['wolf', 'wolf'];
  else if (b === 'urban' && h < 0.22) { kinds = Array(r.int(2, 3)).fill('raider'); if (r.chance(0.4)) kinds[0] = 'gunner'; }
  else if (b === 'rock' && h < 0.05) kinds = ['bear'];
  if (!kinds) return null;
  return { id: `f:${cx}:${cy}`, kinds, x: tx * TILE + 8, y: ty * TILE + 12 };
}

/** Rencontre pendant un voyage, selon le biome traversé. null = rien. */
export function travelEncounter(b: Biome, nearRoadOrTown: boolean, rnd: () => number): { foes?: FoeKind[]; cache?: boolean; survivor?: boolean } | null {
  const r = rnd();
  if (b === 'forest' || b === 'pine') { if (r < 0.09) return { foes: rnd() < 0.7 ? Array(2 + Math.floor(rnd() * 2)).fill('wolf') : ['boar'] }; }
  else if (b === 'tundra' || b === 'snow') { if (r < 0.09) return { foes: rnd() < 0.6 ? ['wolf', 'wolf', 'wolf'] : ['bear'] }; }
  else if (r < 0.04) return { foes: rnd() < 0.5 ? ['boar'] : ['wolf', 'wolf'] };
  if (nearRoadOrTown && r < 0.15) return { foes: rnd() < 0.35 ? ['gunner', 'raider'] : ['raider', 'raider'] };
  if (r > 0.955) return { cache: true };
  if (r > 0.93) return { survivor: true };
  return null;
}

// ---------------------------------------------------------------------- sprites (dessinés au canevas)
type G = CanvasRenderingContext2D;
const px = (g: G, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/** Sprite d'un ennemi tourné vers la droite. */
export function foeCanvas(kind: FoeKind): HTMLCanvasElement { return shadeSprite(foeCanvasFlat(kind)); }
function foeCanvasFlat(kind: FoeKind): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  if (kind === 'wolf') {
    c.width = 18; c.height = 12;
    const o = '#141210', b = '#6e6a62', d = '#4a4640', l = '#8e897e';
    px(g, o, 3, 3, 11, 6); px(g, b, 4, 4, 9, 4); px(g, l, 4, 4, 9, 1); px(g, d, 4, 7, 9, 1);           // corps
    px(g, o, 12, 1, 5, 5); px(g, b, 13, 2, 3, 3); px(g, l, 13, 2, 3, 1); px(g, o, 17, 3, 1, 2);        // tête
    px(g, o, 13, 0, 1, 2); px(g, o, 15, 0, 1, 2); px(g, '#e8c040', 15, 3, 1, 1);                         // oreilles, œil
    px(g, o, 0, 3, 4, 2); px(g, d, 1, 3, 2, 1);                                                          // queue
    for (const x of [4, 6, 10, 12]) { px(g, o, x, 8, 2, 4); px(g, d, x, 8, 1, 3); }
  } else if (kind === 'boar') {
    c.width = 18; c.height = 12;
    const o = '#120e0a', b = '#4a3426', d = '#2e2018', l = '#6a4c38';
    px(g, o, 2, 2, 13, 8); px(g, b, 3, 3, 11, 6); px(g, l, 3, 3, 11, 1); px(g, d, 3, 8, 11, 1);
    for (let x = 4; x < 13; x += 2) px(g, d, x, 2, 1, 1);
    px(g, o, 13, 4, 5, 5); px(g, b, 14, 5, 3, 3); px(g, '#c8a890', 17, 6, 1, 2); px(g, '#e8e0c8', 16, 8, 1, 2); px(g, o, 15, 5, 1, 1);
    for (const x of [4, 7, 10, 12]) px(g, o, x, 9, 2, 3);
  } else if (kind === 'bear') {
    c.width = 24; c.height = 16;
    const o = '#120d09', b = '#5a3e28', d = '#3a2818', l = '#7a5638';
    px(g, o, 2, 3, 18, 10); px(g, b, 3, 4, 16, 8); px(g, l, 3, 4, 16, 2); px(g, d, 3, 10, 16, 2);
    px(g, o, 17, 2, 7, 7); px(g, b, 18, 3, 5, 5); px(g, l, 18, 3, 5, 1); px(g, '#2a1a10', 22, 6, 2, 2); px(g, o, 20, 4, 1, 1);
    px(g, o, 18, 1, 2, 2); px(g, o, 21, 1, 2, 2);
    for (const x of [3, 7, 13, 17]) { px(g, o, x, 12, 3, 4); px(g, d, x, 12, 2, 3); }
  } else {
    // pillard : silhouette humaine sombre, cagoule et brassard rouge
    c.width = 16; c.height = 24;
    const rows = ['....oooooooo....', '...oKKKKKKKKo...', '..oKKKKKKKKKKo..', '..oKKKKKKKKKKo..', '..oKosssssSoKo..', '..oKosesseSoKo..',
      '..oKoMMMMMMoKo..', '..oKoMMMMMMoKo..', '...ooMMMMMMoo...', '..oJJJJJJJJJJo..', '.oJJJjJJJJjJJJo.', '.oJRJjJJJJjJJJo.',
      '.oGRJjJJJJjJJGo.', '.oGoLLLLLLLLoGo.', '..ooJjJJJJjJoo..', '...oJjJJJJjJo...', '...oPPPppPPPo...', '...oPPpo.oPPpo..',
      '...oPPpo.oPPpo..', '...oPPpo.oPPpo..', '...oKKko.oKKko..', '..oKKKko.oKKKko.', '..oooooo.oooooo.', '................'];
    const pal: Record<string, string> = { o: '#0e0c0a', K: '#24221e', s: '#b48a64', S: '#86664a', e: '#120e0a', M: '#2e2a26', J: '#3a3430', j: '#262220',
      R: '#9a2a22', G: '#1e1c1a', L: '#14120f', P: '#2e2c2a', p: '#1e1c1a' };
    rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (pal[ch]) px(g, pal[ch], i, j); }));
    if (kind === 'gunner') { px(g, '#0e0c0a', 12, 11, 4, 2); px(g, '#4a4440', 13, 11, 3, 1); px(g, '#5a3a22', 11, 12, 2, 2); }
  }
  return c;
}
