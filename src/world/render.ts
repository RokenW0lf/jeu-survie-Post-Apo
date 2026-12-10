import { CHUNK, CHUNK_PX, TILE } from '../config';
import { hash2, RNG } from '../core/rng';
import { vnoise } from './noise';
import { Biome, biomeOf, chunkPois, fields, Fields, isRoad, Poi, SEA, Town, townsNear } from './gen';

type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAL: Record<Biome, [C3, C3]> = {
  deep: [hex('#0c1c27'), hex('#132a38')], shallow: [hex('#1d3d4c'), hex('#2a5262')], sand: [hex('#6e6248'), hex('#86785a')],
  grass: [hex('#2f3d25'), hex('#43552f')], dry: [hex('#4a4a2c'), hex('#5e5a36')], forest: [hex('#1e2a19'), hex('#2a3a20')],
  pine: [hex('#1c2a1e'), hex('#26362a')], swamp: [hex('#26302a'), hex('#344030')], rock: [hex('#45423c'), hex('#625e56')],
  snow: [hex('#8e989e'), hex('#b2bcc2')], toxic: [hex('#3a2a22'), hex('#4e3428')], ash: [hex('#16120f'), hex('#2a221c')],
};
const ASPH: C3 = hex('#2e2d29');

export interface ChunkData { pixels: Uint8ClampedArray; pois: Poi[]; biomes: Uint8Array; }
export const BIOME_LIST: Biome[] = ['deep', 'shallow', 'sand', 'grass', 'dry', 'forest', 'pine', 'swamp', 'rock', 'snow', 'toxic', 'ash'];

class Px {
  d: Uint8ClampedArray;
  constructor(public img: { data: Uint8ClampedArray }) { this.d = img.data; }
  blend(x: number, y: number, c: C3, a = 1) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= CHUNK_PX || y >= CHUNK_PX) return;
    const i = (y * CHUNK_PX + x) * 4, d = this.d;
    d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a;
  }
  darken(x: number, y: number, a: number) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= CHUNK_PX || y >= CHUNK_PX) return;
    const i = (y * CHUNK_PX + x) * 4, d = this.d;
    d[i] *= 1 - a; d[i + 1] *= 1 - a; d[i + 2] *= 1 - a;
  }
  rect(x: number, y: number, w: number, h: number, c: C3, a = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.blend(x + i, y + j, c, a);
  }
  disc(cx: number, cy: number, r: number, c: C3, a = 1) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.blend(x, y, c, a);
  }
  shadow(cx: number, cy: number, rx: number, ry: number, a = 0.45) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.darken(x, y, a);
  }
}
const mul = (c: C3, k: number): C3 => [c[0] * k, c[1] * k, c[2] * k];

export function paintChunk(chx: number, chy: number, seed: number): ChunkData {
  const x0 = chx * CHUNK, y0 = chy * CHUNK;
  const N = CHUNK + 3; // grille de coins avec marge pour le relief
  const G: Fields[] = new Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = fields(x0 + i - 1, y0 + j - 1, seed);
  const g = (i: number, j: number) => G[(j + 1) * N + (i + 1)];
  const SH = new Float32Array((CHUNK + 1) * (CHUNK + 1));
  for (let j = 0; j <= CHUNK; j++) for (let i = 0; i <= CHUNK; i++)
    SH[j * (CHUNK + 1) + i] = 1 + ((g(i - 1, j).e - g(i + 1, j).e) + (g(i, j - 1).e - g(i, j + 1).e)) * 4.5;
  const towns = townsNear(x0 + CHUNK / 2, y0 + CHUNK / 2, seed);
  const img = { data: new Uint8ClampedArray(CHUNK_PX * CHUNK_PX * 4) };
  const P = new Px(img);
  const biomes = new Uint8Array(CHUNK * CHUNK);
  const f: Fields = { e: 0, m: 0, t: 0, tox: 0, rv: 0 };
  for (let py = 0; py < CHUNK_PX; py++) {
    const fy = py / TILE, j = Math.floor(fy), v = fy - j;
    for (let px = 0; px < CHUNK_PX; px++) {
      const fx = px / TILE, i = Math.floor(fx), u = fx - i;
      const a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1);
      const L = (k: keyof Fields) => a[k] * (1 - u) * (1 - v) + b[k] * u * (1 - v) + c[k] * (1 - u) * v + d[k] * u * v;
      f.e = L('e'); f.m = L('m'); f.t = L('t'); f.tox = L('tox'); f.rv = L('rv');
      const gx = x0 * TILE + px, gy = y0 * TILE + py;
      let bio = biomeOf(f);
      const [c1, c2] = PAL[bio];
      const n = vnoise(gx / 6, gy / 6, seed + 5), gr = hash2(gx, gy, seed + 9);
      let col: C3 = [c1[0] + (c2[0] - c1[0]) * n, c1[1] + (c2[1] - c1[1]) * n, c1[2] + (c2[2] - c1[2]) * n];
      col = mul(col, 0.9 + 0.2 * gr);
      const water = bio === 'deep' || bio === 'shallow';
      let street = false;
      if (!water) {
        for (const t of towns) {
          if (Math.hypot(gx / TILE - t.x, gy / TILE - t.y) > t.r + 3) continue;
          for (const sx of t.streetsX) if (Math.abs(gx - (sx * TILE + 8)) < 10) street = true;
          for (const sy of t.streetsY) if (Math.abs(gy - (sy * TILE + 8)) < 10) street = true;
        }
      }
      if (water) {
        if (gy % 6 === 3 && hash2(Math.floor(gx / 5), gy, seed + 3) < 0.25) col = mul(col, 1.35);
        if (f.e > SEA - 0.008) col = [col[0] * 0.6 + 93 * 0.4, col[1] * 0.6 + 124 * 0.4, col[2] * 0.6 + 134 * 0.4];
      } else if (street || isRoad(f)) {
        col = mul(ASPH, 0.85 + 0.3 * gr);
        if (hash2(gx >> 1, gy >> 1, seed + 13) < 0.06) col = mul(col, 0.55);
        if (hash2(gx, gy, seed + 14) < 0.03) col = hex('#34452a');
      } else {
        // relief : lumière venant du nord-ouest
        const s0 = SH[j * (CHUNK + 1) + i], s1 = SH[j * (CHUNK + 1) + i + 1], s2 = SH[(j + 1) * (CHUNK + 1) + i], s3 = SH[(j + 1) * (CHUNK + 1) + i + 1];
        const sh = s0 * (1 - u) * (1 - v) + s1 * u * (1 - v) + s2 * (1 - u) * v + s3 * u * v;
        col = mul(col, Math.min(1.35, Math.max(0.65, sh)));
        if (bio === 'toxic' && gr > 0.985) col = hex('#8fbf3a');
      }
      const k = (py * CHUNK_PX + px) * 4;
      img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
      if ((px & 15) === 8 && (py & 15) === 8) biomes[(py >> 4) * CHUNK + (px >> 4)] = BIOME_LIST.indexOf(bio);
    }
  }
  // ---------- décor ----------
  const rng = new RNG(Math.floor(hash2(chx, chy, seed + 77) * 1e9));
  const inTown = (tx: number, ty: number) => towns.some(t => Math.hypot(tx - t.x, ty - t.y) < t.r + 2);
  // touffes d'herbe
  for (let n = 0; n < 1400; n++) {
    const x = rng.int(0, CHUNK_PX - 1), y = rng.int(1, CHUNK_PX - 1);
    const bio = BIOME_LIST[biomes[(y >> 4) * CHUNK + (x >> 4)]];
    if (bio !== 'grass' && bio !== 'dry' && bio !== 'forest' && bio !== 'swamp') continue;
    const c = bio === 'dry' ? rng.pick([hex('#6a6438'), hex('#3e3a22')]) : rng.pick([hex('#4a5e34'), hex('#22301c'), hex('#56683a')]);
    P.blend(x, y, c); P.blend(x, y - 1, mul(c, 1.1));
    if (bio === 'grass' && rng.chance(0.06)) P.blend(x + 1, y - 1, rng.pick([hex('#b8a24a'), hex('#9a5a6a'), hex('#c8c0a0')]));
  }
  // lieux
  const pois: Poi[] = [];
  for (const t of towns) for (const hs of t.houses) if (hs.x + hs.w >= x0 - 1 && hs.x <= x0 + CHUNK && hs.y + hs.h >= y0 - 1 && hs.y <= y0 + CHUNK) pois.push(hs);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const p of chunkPois(chx + i, chy + j, seed)) {
    if (p.x + p.w >= x0 - 1 && p.x <= x0 + CHUNK && p.y + p.h >= y0 - 1 && p.y <= y0 + CHUNK) pois.push(p);
  }
  const onBuilding = (wx: number, wy: number) => pois.some(p => p.type !== 'crate' && wx >= p.x - 1 && wx <= p.x + p.w && wy >= p.y - 1 && wy <= p.y + p.h);
  // arbres, rochers, arbres morts (y compris ceux qui débordent des chunks voisins)
  const deco: { x: number; y: number; kind: string; r: number }[] = [];
  for (let ty = -1; ty <= CHUNK; ty++) for (let tx = -1; tx <= CHUNK; tx++) {
    const wx = x0 + tx, wy = y0 + ty;
    const h = hash2(wx, wy, seed + 55);
    const ff = fields(wx + 0.5, wy + 0.5, seed);
    const bio = biomeOf(ff);
    if (isRoad(ff) || onBuilding(wx, wy)) continue;
    const town = inTown(wx, wy);
    const px = tx * TILE + 3 + hash2(wx, wy, seed + 56) * 10, py = ty * TILE + 3 + hash2(wx, wy, seed + 57) * 10;
    if ((bio === 'forest' || bio === 'pine') && h < (town ? 0.08 : 0.62)) deco.push({ x: px, y: py, kind: bio === 'pine' || ff.t < 0.45 ? 'pine' : 'leaf', r: 6 + hash2(wx, wy, seed + 58) * 4 });
    else if (bio === 'grass' && h < (town ? 0.03 : 0.045)) deco.push({ x: px, y: py, kind: h < 0.015 ? 'leaf' : 'bush', r: h < 0.015 ? 7 : 3.5 });
    else if (bio === 'rock' && h < 0.18) deco.push({ x: px, y: py, kind: 'rock', r: 2 + hash2(wx, wy, seed + 59) * 3 });
    else if (bio === 'toxic' && h < 0.12) deco.push({ x: px, y: py, kind: 'dead', r: 6 });
    else if (bio === 'swamp' && h < 0.2) deco.push({ x: px, y: py, kind: 'reed', r: 1 });
    else if (bio === 'snow' && ff.m > 0.45 && h < 0.25) deco.push({ x: px, y: py, kind: 'snowpine', r: 6 + hash2(wx, wy, seed + 58) * 3 });
  }
  for (const p of pois) if (p.type === 'house' || p.type === 'shop' || p.type === 'cabin') drawBuilding(P, p, x0, y0, seed);
  deco.sort((a, b) => a.y - b.y);
  for (const d of deco) drawDeco(P, d, seed);
  for (const p of pois) if (p.type === 'car') drawCar(P, (p.x - x0) * TILE, (p.y - y0) * TILE + 2, p.roof);
  for (const p of pois) if (p.type === 'crate') drawCrate(P, (p.x - x0) * TILE + 4, (p.y - y0) * TILE + 4, p.roof);
  return { pixels: img.data, pois: pois.filter(p => p.x >= x0 && p.x < x0 + CHUNK && p.y >= y0 && p.y < y0 + CHUNK), biomes };
}

function drawDeco(P: Px, d: { x: number; y: number; kind: string; r: number }, seed: number) {
  const rng = new RNG(Math.floor((d.x * 7919 + d.y * 104729 + seed) % 1e9) + 7);
  const { x, y, r } = d;
  if (d.kind === 'rock') {
    P.shadow(x + 2, y + 1.5, r * 1.1, r * 0.7);
    P.disc(x, y, r, hex('#4c4944')); P.disc(x - r * 0.3, y - r * 0.3, r * 0.6, hex('#68645c')); P.blend(x - r * 0.5, y - r * 0.5, hex('#86817a'));
    return;
  }
  if (d.kind === 'reed') {
    for (let k = 0; k < 3; k++) { const c = hex('#5a6a34'); P.blend(x + k, y, c); P.blend(x + k, y - 1 - (k & 1), hex('#6a7a3a')); }
    return;
  }
  if (d.kind === 'bush') {
    P.shadow(x + 2, y + 2, r, r * 0.7, 0.4);
    P.disc(x, y, r, hex('#1e2e1a')); P.disc(x - r * 0.3, y - r * 0.3, r * 0.55, hex('#33482a'), 0.9);
    if (rng.chance(0.35)) for (let k = 0; k < 3; k++) P.blend(x + rng.int(-2, 2), y + rng.int(-2, 2), hex('#7a2a2a'));
    return;
  }
  if (d.kind === 'dead') {
    P.shadow(x + 3, y + 3, 4, 2, 0.35);
    const c = hex('#3a3026');
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + rng.next(), L = r * (0.6 + rng.next() * 0.5);
      for (let s = 0; s < L; s++) P.blend(x + Math.cos(a) * s, y + Math.sin(a) * s, c);
    }
    P.disc(x, y, 1.5, mul(c, 1.2));
    return;
  }
  P.shadow(x + r * 0.6, y + r * 0.55, r * 1.05, r * 0.75, 0.5);
  if (d.kind === 'pine' || d.kind === 'snowpine') {
    for (let k = 0; k < 5; k++) {
      const rr = r * (1 - k * 0.18);
      P.disc(x, y, rr, mul(hex('#14241a'), 1 + k * 0.12));
      P.disc(x - rr * 0.35, y - rr * 0.35, rr * 0.45, mul(hex('#2c4632'), 1 + k * 0.08), 0.7);
      if (d.kind === 'snowpine') P.disc(x - rr * 0.45, y - rr * 0.45, rr * 0.3, hex('#b8c2c8'), 0.75);
    }
    return;
  }
  const dark = hex('#1e301e'), mid = hex('#33502a'), hl = hex('#5e8240');
  for (let k = 0; k < 8; k++) { const a = rng.next() * 6.28, dd = rng.next() * r * 0.55; P.disc(x + Math.cos(a) * dd, y + Math.sin(a) * dd, r * (0.45 + rng.next() * 0.25), dark); }
  for (let k = 0; k < 7; k++) { const a = rng.next() * 6.28, dd = rng.next() * r * 0.45; P.disc(x + Math.cos(a) * dd - r * 0.12, y + Math.sin(a) * dd - r * 0.12, r * (0.3 + rng.next() * 0.2), mid); }
  for (let k = 0; k < 5; k++) { const a = rng.next() * 6.28, dd = rng.next() * r * 0.3; P.disc(x + Math.cos(a) * dd - r * 0.3, y + Math.sin(a) * dd - r * 0.3, r * (0.15 + rng.next() * 0.15), hl, 0.85); }
}

function drawBuilding(P: Px, p: Poi, x0: number, y0: number, seed: number) {
  const x = (p.x - x0) * TILE, y = (p.y - y0) * TILE, w = p.w * TILE, h = p.h * TILE;
  const rng = new RNG(Math.floor(p.roof * 1e9));
  P.shadow(x + w / 2 + 4, y + h / 2 + 4, w / 2 + 2, h / 2 + 2, 0.4);
  const roofKeep = p.type === 'cabin' ? 1 : p.roof * 0.7;
  // plancher
  for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
    const plank = (j / 3) | 0;
    let c = mul(hex(p.type === 'shop' ? '#4a4844' : '#4a3826'), 0.8 + 0.12 * ((plank * 7 + ((i / 14) | 0)) % 3));
    if (j % 3 === 0) c = mul(c, 0.7);
    P.blend(x + i, y + j, c);
  }
  for (let k = 0; k < (w * h) / 14; k++) P.blend(x + rng.int(2, w - 3), y + rng.int(2, h - 3), mul(hex('#5a554e'), 0.6 + rng.next() * 0.6));
  for (let k = 0; k < (w * h) / 40; k++) P.blend(x + rng.int(2, w - 3), y + rng.int(2, h - 3), hex('#33452a'));
  // meubles
  P.rect(x + 4, y + 4, 7, 4, hex('#5a4230')); P.rect(x + 4, y + 4, 7, 1, hex('#6e523c'));
  if (w > 50) { P.rect(x + w - 14, y + h - 11, 9, 5, hex('#4a4a5a')); P.rect(x + w - 14, y + h - 11, 9, 1, hex('#6a6a7a')); }
  // murs
  const wc = hex(p.type === 'cabin' ? '#5a4430' : '#6a655d'), wl = hex(p.type === 'cabin' ? '#7a5a40' : '#8a847a');
  P.rect(x, y, w, 2, wc); P.rect(x, y, w, 1, wl); P.rect(x, y + h - 2, w, 2, wc); P.rect(x, y, 2, h, wc); P.rect(x, y, 1, h, wl); P.rect(x + w - 2, y, 2, h, wc);
  P.rect(x + (w >> 1) - 3, y + h - 2, 6, 2, hex('#3a2c20'));
  for (let k = 1; k < 3; k++) P.rect(x + ((k * w) / 3 | 0) - 1, y, 3, 2, hex('#1a2228'));
  if (p.type !== 'cabin') { const gy = y + 4 + rng.int(0, h >> 1); P.rect(x + w - 2, gy, 2, 8, hex('#4a3826')); for (let k = 0; k < 10; k++) P.blend(x + w - 2 + rng.int(-1, 4), gy + rng.int(-1, 8), mul(hex('#76716a'), 0.7 + 0.4 * rng.next())); }
  // toit restant
  const rw = Math.floor(w * roofKeep);
  if (rw > 4) {
    const rc = hex(p.type === 'cabin' ? '#4a3a2a' : ['#4b2c24', '#3f3a36', '#55402c', '#36403f'][Math.floor(p.roof * 4) % 4]);
    for (let j = -1; j <= h; j++) for (let i = -1; i < rw - 1; i++) {
      let c = mul(rc, j < h / 2 ? 1.25 : 0.8);
      if ((j + 1) % 3 === 0) c = mul(c, 0.8);
      if ((i + ((j / 3) | 0) * 2) % 5 === 0) c = mul(c, 0.86);
      P.blend(x + i, y + j, c);
    }
    P.rect(x - 1, y + (h >> 1), rw, 1, mul(rc, 1.5));
  }
}

function drawCar(P: Px, x: number, y: number, r: number) {
  const body = hex(['#4a5560', '#5a3a2a', '#3a4a3a', '#6a2a22', '#5a5a4a'][Math.floor(r * 5) % 5]);
  const w = 26, h = 12, rng = new RNG(Math.floor(r * 1e9) + 3);
  P.shadow(x + w / 2 + 3, y + h / 2 + 3, w / 2 + 1, h / 2 + 1, 0.5);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
    P.blend(x + i, y + j, mul(body, 1.2 - 0.45 * (j / h)));
  }
  P.rect(x + 7, y + 1, 12, h - 2, mul(body, 0.75)); P.rect(x + 18, y + 2, 3, h - 4, hex('#2a3a44')); P.rect(x + 6, y + 2, 2, h - 4, hex('#22303a'));
  P.rect(x + 7, y + 2, 11, 1, mul(body, 1.1));
  for (let k = 0; k < 40; k++) P.blend(x + rng.int(1, w - 2), y + rng.int(1, h - 2), mul(hex('#6a3a22'), 0.7 + rng.next() * 0.5));
}
function drawCrate(P: Px, x: number, y: number, r: number) {
  const s = 7;
  P.rect(x + 2, y + 2, s, s, [0, 0, 0], 0.45);
  P.rect(x, y, s, s, hex('#5a4630')); P.rect(x, y, s, 1, hex('#7a6040')); P.rect(x, y, 1, s, hex('#7a6040'));
  for (let k = 0; k < s; k++) P.blend(x + k, y + k, hex('#3a2c1e'));
}
