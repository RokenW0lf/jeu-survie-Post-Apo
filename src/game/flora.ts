/**
 * Selve : la forêt qui se défend. Les machines soufflent des spores, qui dérivent de proche en proche ; quand elles touchent un
 * nid, il s'énerve et envoie ses bêtes. Tourelles, murs, frelons et le vaisseau du chef les arrêtent. Les nids s'abattent, et
 * repoussent si on ne tient pas le terrain. On ne perd jamais rien : un bâtiment à bout s'arrête, puis se répare.
 * Rien ne se passe pendant l'absence (le moteur n'avance que dans `Sim.advance`).
 */
import { BUILDINGS, BuildingDef, Cost, footprint, ItemId } from './data';
import { hash2 } from './rng';
import type { Building, Sim } from './sim';
import { H, isBlocked, groundAt, W } from './world';
export interface Nest { k: string; x: number; y: number; hp: number; lv: number; a: number }
/** Bête : espèce, place, vie, attente avant de frapper, ralentie, garde d'un nid. */
export interface Foe { t: number; x: number; y: number; hp: number; cd: number; sl?: number; gd?: string; tg?: number }
export interface Frelon { h: number; x: number; y: number; hp: number; st: 0 | 1 | 2; cd: number }
export interface FloraS { diff?: number; nests: Nest[]; dead: Record<string, number>; foes: Foe[]; evo: number; sp: Record<string, number>; fr: Frelon[]; tgt?: string; kills: number; felled: number; t: number; next: number; tir: number; heroHp: number; heroCd: number }
export const FOES = [
  { name: 'Épineux', hp: 30, dmg: 7, v: 2.6, r: 1.2, cd: 0.8, fly: false },
  { name: 'Cracheur', hp: 48, dmg: 10, v: 1.9, r: 5, cd: 1.5, fly: false },
  { name: 'Souche', hp: 340, dmg: 34, v: 1.1, r: 1.5, cd: 1.6, fly: false },
  { name: 'Graine volante', hp: 70, dmg: 14, v: 2.5, r: 2.4, cd: 1.3, fly: true },
  { name: 'Ancien', hp: 1900, dmg: 110, v: 0.85, r: 1.9, cd: 2.2, fly: false },
];
export const NEST_HP = [0, 1500, 3500, 8000, 16000, 30000, 120000], NEST_NAME = ['', 'Jeune nid', 'Nid', 'Grand nid', 'Vieux nid', 'Nid des anciens', 'La mère des nids'];
export const SP = 12, GRACE = 600, NEST_GAP = 7, REGROW = 900, FOE_MAX = 140, HERO_R = 8, HERO_HP = 400;
/** Ce que les bêtes enjambent sans le voir (un sentier coupé partout rendrait fou). */
const IGNORE = new Set(['path', 'split', 'junction', 'bridge', 'sorter', 'unloader', 'pole', 'lamp', 'canal', 'decor', 'terra', 'ruin', 'pipe', 'rail', 'gate', 'site', 'offer', 'ask', 'store']);
export const canBite = (d: BuildingDef) => !IGNORE.has(d.kind);
export const newFlora = (): FloraS => ({ nests: [], dead: {}, foes: [], evo: 0, sp: {}, fr: [], kills: 0, felled: 0, t: 0, next: GRACE, tir: 0, heroHp: HERO_HP, heroCd: 0 });
export interface Shot { k: 'balle' | 'flamme' | 'rayon' | 'arc' | 'obus' | 'crache' | 'mord' | 'boum' | 'frelon'; p: number[]; t: number; d: number }
export type FloraEvent = 'eveil' | 'attaque' | 'casse' | 'nid' | 'mere' | 'camp' | 'tir';
/** Elles pataugent dans le marais ; seuls l'eau profonde et les rochers les arrêtent. */
const beastBlocked = (g: number) => g === 4 || (g !== 3 && isBlocked(g));
const G = 34, F = 336; // carré de tirage des nids ; côté de la carte des chemins
export class Flora {
  shots: Shot[] = []; on: ((e: FloraEvent, x: number, y: number, n: number) => void) | null = null;
  private cds = new Map<number, number>(); private land: { d: number; x: number; y: number; dmg: number; aoe: number; nest: boolean }[] = [];
  private acc = 0; private slow = 0; private scan = 99; private mid = new Map<number, [number, number]>(); private midVer = -1; private turrets: Building[] = []; private bases: Building[] = []; private targets: Building[] = [];
  constructor(private sim: Sim) { sim.s.sv ||= newFlora(); }
  get s() { return this.sim.s.sv!; }
  get calm() { return this.sim.tamed; }
  /** Force de la forêt, au choix du joueur : 0,6 paisible, 1 normale, 1,6 enragée. */
  get diff() { return this.s.diff || 1; }
  gunK() { return 1 + this.sim.lfx('gun'); }
  // ------------------------------------------------------------------------------------------ solidité
  maxHp(b: Building) { const d = BUILDINGS[b.type], n = d.size || 1; return Math.round((d.kind === 'hub' ? 4000 * Math.max(1, b.level || 1) : d.hp || 120 + 130 * n * n) * (1 + this.sim.lfx('hp'))); }
  hpOf(b: Building) { return b.hp ?? this.maxHp(b); }
  private hurt(b: Building, n: number) {
    const m = this.maxHp(b); b.hp = Math.min(b.hp ?? m, m) - n; if (b.hp > 0) return; b.hp = 0; const [x, y] = this.center(b);
    if (b.type === 'camp') { b.hp = m * 0.5; this.s.foes = []; for (const q of this.s.nests) q.a = 0; this.s.next = this.s.t + 420; this.on?.('camp', x, y, 0); return; } // le clan se barricade : elles s'en vont, repues
    if (!b.br) { b.br = 1; this.sim.netChanged(); this.on?.('casse', x, y, b.id); }
  }
  private center(b: Building): [number, number] { const f = footprint(b.type, b.dir); return [b.x + f.w / 2, b.y + f.h / 2]; }
  private lists() {
    if (this.midVer === this.sim.routeVer) return; this.midVer = this.sim.routeVer; this.mid.clear(); this.turrets = []; this.bases = []; this.targets = [];
    for (const b of this.sim.s.buildings) { const d = BUILDINGS[b.type]; this.mid.set(b.id, this.center(b)); if (b.job?.k === 'build' && !b.job.to) continue; if (d.gun) this.turrets.push(b); if (d.kind === 'barracks') this.bases.push(b); if (canBite(d) && !b.br) this.targets.push(b); }
  }
  // ------------------------------------------------------------------------------------------ munitions : un mur les passe
  private grp = new Map<number, Building[]>(); private grpVer = -1;
  private eats(b: Building, k: ItemId) { const d = BUILDINGS[b.type]; return d.kind === 'barracks' ? k === 'obus' : !!d.gun?.ammo?.[k]; }
  private held(b: Building) { let n = 0; for (const k in b.buf) n += b.buf[k as ItemId] || 0; return n; }
  private max(b: Building) { return BUILDINGS[b.type].kind === 'barracks' ? 40 : 20; }
  /** Tourelles et bases reliées à ce bâtiment par des murs ou côte à côte (lui compris). */
  group(b: Building): Building[] {
    if (this.grpVer !== this.sim.routeVer) { this.grpVer = this.sim.routeVer; this.grp.clear(); } const g = this.grp.get(b.id); if (g) return g;
    const link = (q: Building) => { const k = BUILDINGS[q.type].kind; return (k === 'wall' || k === 'turret' || k === 'barracks') && this.sim.on(q); }, seen = new Set([b]), todo = [b], out: Building[] = [];
    while (todo.length) { const q = todo.pop()!; if (BUILDINGS[q.type].kind !== 'wall') out.push(q); this.grp.set(q.id, out); for (const [x, y] of this.sim.tiles(q.type, q.x, q.y, q.dir)) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = this.sim.at(x + i, y + j); if (o && !seen.has(o) && link(o)) { seen.add(o); todo.push(o); } } }
    return out;
  }
  /** Un sentier apporte une munition : elle va à la tourelle du groupe la moins pourvue. */
  feed(b: Building, k: ItemId): boolean { let best: Building | null = null, bn = 1; for (const q of this.group(b)) { if (!this.eats(q, k)) continue; const n = this.held(q) / this.max(q); if (n < bn) { bn = n; best = q; } } if (!best) return false; best.buf[k] = (best.buf[k] || 0) + 1; return true; }
  // ------------------------------------------------------------------------------------------ nids
  /** Le nid qui pousse dans ce carré (toujours le même pour une graine donnée). */
  nestIn(gx: number, gy: number): Nest | null {
    const seed = this.sim.w.seed, c = this.sim.w.camp; if (hash2(gx, gy, seed + 701) > 0.72) return null;
    const x0 = Math.round(gx * G + 5 + hash2(gx, gy, seed + 702) * (G - 10)), y0 = Math.round(gy * G + 5 + hash2(gx, gy, seed + 703) * (G - 10)), dist = Math.hypot(x0 - c.x, y0 - c.y); if (dist < 46 || this.sim.w.places.some(p => Math.hypot(p.x - x0, p.y - y0) < 14)) return null;
    for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = x0 + i, y = y0 + j; if (x < 8 || y < 8 || x > W - 9 || y > H - 9) continue; let ok = true; for (let v = -1; v < 2 && ok; v++) for (let u = -1; u < 2; u++) if (isBlocked(groundAt(this.sim.w, x + u, y + v))) { ok = false; break; } if (!ok) continue; const lv = 1 + Math.min(4, Math.floor((dist - 46) / 38)); return { k: `${gx},${gy}`, x, y, hp: NEST_HP[lv], lv, a: 0 }; }
    return null;
  }
  mother(): Nest | null { const p = this.sim.w.places.find(q => q.id === 'coeurselve'); return p ? { k: 'mere', x: p.x + 1, y: p.y + 6, hp: NEST_HP[6], lv: 6, a: 0 } : null; }
  get motherDead() { return this.s.dead.mere !== undefined || !this.mother(); }
  private wake() {
    const s = this.s, have = new Set(s.nests.map(n => n.k)), c = this.sim.w.camp, h = this.sim.s.hero, now = s.t;
    const m = this.mother(); if (m && !have.has('mere') && s.dead.mere === undefined) s.nests.push(m);
    for (const [cx, cy, R] of [[c.x, c.y, 150], [h.x, h.y, 55]]) for (let gy = Math.floor((cy - R) / G); gy <= Math.floor((cy + R) / G); gy++) for (let gx = Math.floor((cx - R) / G); gx <= Math.floor((cx + R) / G); gx++) {
      const k = `${gx},${gy}`; if (have.has(k)) continue; const d = s.dead[k]; if (d !== undefined && (now - d < REGROW || this.sim.lfx('still'))) continue; const n = this.nestIn(gx, gy); if (!n || Math.hypot(n.x - cx, n.y - cy) > R) continue;
      if (this.sim.s.buildings.some(b => Math.hypot(b.x - n.x, b.y - n.y) < (b.type === 'balise' && this.sim.auraOn(b) ? BUILDINGS.balise.radius! : 26))) { if (d === undefined) s.dead[k] = now; continue; } // le terrain est tenu
      delete s.dead[k]; have.add(k); s.nests.push(n);
    }
  }
  nestNear(x: number, y: number, r: number) { let best: Nest | null = null, bd = r; for (const n of this.s.nests) { const d = Math.hypot(n.x + 0.5 - x, n.y + 0.5 - y); if (d <= bd) { bd = d; best = n; } } return best; }
  private hitNest(n: Nest, dmg: number) {
    n.hp -= dmg; const s = this.s; if (n.hp > 0) { if (s.foes.length < FOE_MAX && Math.random() < dmg / NEST_HP[n.lv] * (10 + 6 * n.lv) && s.foes.filter(f => f.gd === n.k).length < 6 + 3 * n.lv) this.spawn(n, 1, true); return; }
    s.nests = s.nests.filter(q => q !== n); s.dead[n.k] = s.t; s.felled++; s.evo = Math.min(1, s.evo + 0.012 * (1 - s.evo)); if (s.tgt === n.k) delete s.tgt; for (const f of s.foes) if (f.gd === n.k) delete f.gd;
    const st = this.sim.s.stock, g: Cost = { ambre: n.lv === 6 ? 2000 : 15 * n.lv * n.lv, seve: 120 * n.lv }; for (const [k, v] of Object.entries(g) as [ItemId, number][]) { st[k] = (st[k] || 0) + v; this.sim.s.produced[k] = (this.sim.s.produced[k] || 0) + v; }
    this.boom(n.x + 0.5, n.y + 0.5, 3); this.on?.(n.lv === 6 ? 'mere' : 'nid', n.x, n.y, g.ambre!);
  }
  // ------------------------------------------------------------------------------------------ spores
  /** Ce qu'un bâtiment souffle par seconde. */
  sporeOf(b: Building) { const d = BUILDINGS[b.type], qr = this.sim.lfx('quiet'); if (qr) { if (qr > 900) return 0; const o = this.sim.ouvrage(); if (o && Math.max(Math.abs(o.x + 2 - b.x), Math.abs(o.y + 2 - b.y)) <= qr + 2) return 0; } if (b.off || b.br || b.job?.k === 'build' || (b.stall || 0) > 2) return 0; const e = d.kind === 'extractor' ? (d.tier > 1 ? 4 : 1) : d.kind === 'machine' ? 0.5 + (d.elec || 0) / 400 : b.type === 'bruleseve' && b.prog > 0 ? 5 : d.kind === 'pad' ? 1 : 0; return e * Math.max(1, b.level || 1) * (1 - this.sim.lfx('spore')); }
  sporeAt(x: number, y: number) { return this.s.sp[`${Math.floor(x / SP)},${Math.floor(y / SP)}`] || 0; }
  emitted = 0;
  private drift(dt: number) {
    const sp = this.s.sp, put = (k: string, v: number) => { sp[k] = (sp[k] || 0) + v; }; let tot = 0;
    for (const b of this.sim.s.buildings) { const e = this.sporeOf(b); if (e > 0) { tot += e; put(`${Math.floor(b.x / SP)},${Math.floor(b.y / SP)}`, e * dt); } } this.emitted = tot; this.s.evo = Math.min(1, this.s.evo + (tot * 3.2e-6 + 4e-6) * this.diff * (1 - this.sim.lfx('peace')) * dt * (1 - this.s.evo));
    for (const b of this.sim.s.buildings) if (b.type === 'filtre' && this.sim.auraOn(b)) { let q = 6 * dt; const cx = Math.floor(b.x / SP), cy = Math.floor(b.y / SP); for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = `${cx + i},${cy + j}`, v = Math.min(q, sp[k] || 0); if (v > 0) { sp[k] -= v; q -= v; } if (q <= 0) break; } }
    const mv = Math.min(0.12, 0.02 * dt), old = Object.entries(sp);
    for (const [k, v] of old) { if (v > 3) { const [x, y] = k.split(',').map(Number), o = v * mv; sp[k] -= 4 * o; put(`${x + 1},${y}`, o); put(`${x - 1},${y}`, o); put(`${x},${y + 1}`, o); put(`${x},${y - 1}`, o); } }
    for (const k of Object.keys(sp)) { sp[k] -= (0.12 + sp[k] * 0.002) * dt; if (sp[k] <= 0.02) delete sp[k]; } // les arbres en boivent un peu
    for (const n of this.s.nests) { const k = `${Math.floor(n.x / SP)},${Math.floor(n.y / SP)}`, v = Math.min(sp[k] || 0, 1.6 * dt); if (v > 0) { sp[k] -= v; n.a += v; } }
  }
  // ------------------------------------------------------------------------------------------ bêtes
  private kind(): number { const e = this.s.evo, w = [1, e > 0.08 ? 0.5 + e : 0, e > 0.22 ? e * 0.7 : 0, e > 0.4 ? e * 0.8 : 0, e > 0.68 ? (e - 0.6) * 0.5 : 0]; let p = Math.random() * w.reduce((a, b) => a + b); for (let k = 0; k < 5; k++) { p -= w[k]; if (p <= 0) return k; } return 0; }
  foeHp(t: number) { return FOES[t].hp * (1 + 2.5 * this.s.evo); }
  private spawn(n: Nest, count: number, guard = false, only = -1) { for (let i = 0; i < count && this.s.foes.length < FOE_MAX; i++) { const t = only >= 0 ? only : this.kind(), a = Math.random() * 6.283, r = 1.5 + Math.random() * 1.6; this.s.foes.push({ t, x: n.x + 0.5 + Math.cos(a) * r, y: n.y + 0.5 + Math.sin(a) * r, hp: this.foeHp(t), cd: Math.random(), ...(guard ? { gd: n.k } : {}) }); } }
  private sentAt = -999;
  private send(n: Nest, k = 1) { const e = this.s.evo, land = this.reach(n), c = Math.min(40, Math.max(2, Math.round((3 + n.lv * 0.8 + e * 16) * k * this.diff * (land ? 1 : 0.5)))); this.spawn(n, c, false, land ? -1 : 3); // coupé de nous par la montagne : des graines volantes seulement
    this.on?.('attaque', n.x, n.y, c); }
  /** Une bête peut-elle marcher de ce nid jusqu'à nous ? */
  private reach(n: Nest) { if (this.fieldVer !== this.sim.routeVer || !this.pass) { this.fieldVer = this.sim.routeVer; this.fieldT = this.s.t; this.field(); } const i = n.x - this.ox, j = n.y - this.oy; if (i < 3 || j < 3 || i >= F - 3 || j >= F - 3) return false; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) if (this.dist[(j + v) * F + i + u] < 65535) return true; return false; }
  /** Lancer une attaque (essais, mode développeur). */
  raid() { const c = this.sim.w.camp, n = [...this.s.nests].filter(q => q.lv < 6).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (n) this.send(n); return !!n; }
  private mood() {
    const s = this.s; if (s.t < GRACE || this.sim.s.buildings.length < 6) return;
    for (const n of s.nests) { const need = (60 + 25 * n.lv) / this.diff; if (n.lv < 6 && n.a >= need && s.foes.length < FOE_MAX * 0.6 && s.t - this.sentAt > 90 - 30 * s.evo) { const k = Math.min(2, n.a / need); n.a = 0; this.sentAt = s.t; this.send(n, k); s.next = Math.max(s.next, s.t + 240); } }
    if (s.t >= s.next) { s.next = s.t + 420 + Math.random() * 240; const c = this.sim.w.camp, l = s.nests.filter(n => n.lv < 6 && Math.hypot(n.x - c.x, n.y - c.y) < 120); if (l.length) this.send(l[Math.floor(Math.random() * l.length)], 0.5); } // même sans spores, elles viennent voir
  }
  // ------------------------------------------------------------------------------------------ chemins (du plus proche bâtiment vers les nids)
  private ox = 0; private oy = 0; private pass: Uint8Array | null = null; private passN = -1; private dist = new Uint16Array(F * F); private fieldVer = -1; private fieldT = -9;
  private field() {
    const w = this.sim.w, s = this.sim.s, dug = (s.dug || []).length; this.ox = w.camp.x - F / 2; this.oy = w.camp.y - F / 2;
    if (!this.pass || this.passN !== dug) { this.passN = dug; const p = this.pass = new Uint8Array(F * F); for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const x = this.ox + i, y = this.oy + j; const g = x > 0 && y > 0 && x < W && y < H ? groundAt(w, x, y) : 4; p[j * F + i] = beastBlocked(g) ? 0 : g === 3 ? 2 : 1; } }
    const D = this.dist.fill(65535), wall = new Uint8Array(F * F), Q: number[][] = [[]]; const put = (i: number, d: number) => { (Q[d] ||= []).push(i); };
    for (const b of s.buildings) { const d = BUILDINGS[b.type]; if (!canBite(d) || b.br || b.job?.k === 'build') continue; for (const [x, y] of this.sim.tiles(b.type, b.x, b.y, b.dir)) { const i = x - this.ox, j = y - this.oy; if (i < 0 || j < 0 || i >= F || j >= F) continue; if (d.kind === 'wall') wall[j * F + i] = 1; else { D[j * F + i] = 0; put(j * F + i, 0); } } }
    for (let d = 0; d < Q.length; d++) { const l = Q[d]; if (!l) continue; for (const i of l) { if (D[i] !== d) continue; const x = i % F; for (const o of [1, -1, F, -F]) { const q = i + o; if (q < 0 || q >= F * F || (o === 1 && x === F - 1) || (o === -1 && x === 0) || !this.pass[q]) continue; const e = d + (wall[q] ? 16 : this.pass[q]); if (e < D[q]) { D[q] = e; put(q, e); } } } }
  }
  private step(f: Foe, dt: number) {
    const K = FOES[f.t], v = K.v * (f.sl ? 0.45 : 1) * dt; if (f.sl) f.sl = Math.max(0, f.sl - dt); f.cd -= dt;
    // une garde saute sur ce qui attaque son nid : frelons, puis vaisseau du chef
    if (f.gd) { const n = this.s.nests.find(q => q.k === f.gd); let tx = 0, ty = 0, bd = 11, fr: Frelon | null = null, hero = false; for (const q of this.s.fr) if (q.st === 1) { const d = Math.hypot(q.x - f.x, q.y - f.y); if (d < bd) { bd = d; tx = q.x; ty = q.y; fr = q; } } const h = this.sim.s.hero, dh = Math.hypot(h.x - f.x, h.y - f.y); if (dh < bd && this.s.heroCd <= 0) { bd = dh; tx = h.x; ty = h.y; fr = null; hero = true; }
      if (fr || hero) { if (bd > Math.max(1.4, K.r)) this.walk(f, tx, ty, v, K.fly); else if (f.cd <= 0) { f.cd = K.cd; this.shot(K.r > 2 ? 'crache' : 'mord', [f.x, f.y - 0.3, tx, ty - 0.8], 0.25); if (fr) { fr.hp -= K.dmg * (1 + this.s.evo); if (fr.hp <= 0) { fr.st = 2; fr.cd = 40; this.boom(fr.x, fr.y - 0.6, 0.8); } } else { this.s.heroHp -= K.dmg * (1 + this.s.evo); if (this.s.heroHp <= 0) { this.s.heroHp = HERO_HP; this.s.heroCd = 15; } } } return; }
      if (n) { if (Math.hypot(n.x - f.x, n.y - f.y) > 5) this.walk(f, n.x, n.y, v, K.fly); return; } delete f.gd; }
    const reach = this.biteAt(f, K.r); if (reach) { if (f.cd <= 0) { f.cd = K.cd; const [x, y] = this.mid.get(reach.id)!; this.shot(K.r > 2 ? 'crache' : 'mord', [f.x, f.y - 0.3, K.r > 2 ? x : (x + f.x) / 2, K.r > 2 ? y - 0.3 : (y + f.y) / 2], K.r > 2 ? 0.35 : 0.2); this.hurt(reach, K.dmg * (1 + this.s.evo)); } return; }
    if (K.fly) { let t = f.tg ? this.sim.byId.get(f.tg) : undefined; if (!t || t.br || !canBite(BUILDINGS[t.type])) { let bd = 1e9; for (const b of this.targets) { if (BUILDINGS[b.type].kind === 'wall') continue; const m = this.mid.get(b.id)!, d = Math.hypot(m[0] - f.x, m[1] - f.y) * (0.7 + 0.6 * Math.random()); if (d < bd) { bd = d; t = b; } } f.tg = t?.id; } if (t) { const m = this.mid.get(t.id); if (m) this.walk(f, m[0], m[1], v, true); } return; }
    const i = Math.floor(f.x) - this.ox, j = Math.floor(f.y) - this.oy; if (i < 1 || j < 1 || i >= F - 1 || j >= F - 1) { this.walk(f, this.sim.w.camp.x, this.sim.w.camp.y, v, false); return; }
    let best = this.dist[j * F + i], bx = 0, by = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; if (a && b && (!this.pass![j * F + i + a] || !this.pass![(j + b) * F + i])) continue; const d = this.dist[(j + b) * F + i + a]; if (d < best) { best = d; bx = a; by = b; } }
    if (best === 65535) { f.hp -= dt * 20; return; } // un nid coupé du monde : elles n'iront nulle part
    this.walk(f, Math.floor(f.x) + bx + 0.5, Math.floor(f.y) + by + 0.5, v, false);
  }
  private walk(f: Foe, tx: number, ty: number, v: number, fly: boolean) {
    const d = Math.hypot(tx - f.x, ty - f.y) || 1; let nx = f.x + (tx - f.x) / d * Math.min(v, d), ny = f.y + (ty - f.y) / d * Math.min(v, d);
    if (!fly && beastBlocked(groundAt(this.sim.w, Math.floor(nx), Math.floor(ny))) && !beastBlocked(groundAt(this.sim.w, Math.floor(f.x), Math.floor(f.y)))) { if (!beastBlocked(groundAt(this.sim.w, Math.floor(f.x), Math.floor(ny)))) nx = f.x; else if (!beastBlocked(groundAt(this.sim.w, Math.floor(nx), Math.floor(f.y)))) ny = f.y; else { nx = f.x + (Math.floor(f.x) + 0.5 - f.x) * 0.3; ny = f.y + (Math.floor(f.y) + 0.5 - f.y) * 0.3; } } // coincée dans un angle : elle se recentre
    f.x = nx; f.y = ny;
  }
  /** Le bâtiment qu'une bête peut mordre d'où elle est (portée en cases). */
  private biteAt(f: Foe, r: number): Building | null { const R = Math.ceil(r); let best: Building | null = null, bd = 1e9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = Math.floor(f.x) + i, y = Math.floor(f.y) + j, b = this.sim.at(x, y); if (!b || b.br || !canBite(BUILDINGS[b.type]) || (b.job?.k === 'build' && !b.job.to)) continue; const d = Math.hypot(Math.max(x - f.x, f.x - x - 1, 0), Math.max(y - f.y, f.y - y - 1, 0)); if (d <= r - 0.4 && d < bd) { bd = d; best = b; } } return best; }
  private wound(f: Foe, n: number) { f.hp -= n; }
  // ------------------------------------------------------------------------------------------ défense
  shot(k: Shot['k'], p: number[], d: number) { if (this.shots.length < 160) this.shots.push({ k, p, t: 0, d }); }
  private boom(x: number, y: number, r: number) { this.shot('boum', [x, y, r], 0.45); }
  rangeOf(d: BuildingDef) { return d.gun ? d.gun.range + this.sim.lfx('range') : 0; }
  /** La munition la plus forte de la tourelle (rechargée quand le magasin est vide). */
  private load(b: Building, g: NonNullable<BuildingDef['gun']>) { if ((b.prog || 0) >= 1) return true; let best: ItemId | null = null; for (const k of Object.keys(g.ammo!) as ItemId[]) if ((b.buf[k] || 0) >= 1 && (!best || g.ammo![k]! > g.ammo![best]!)) best = k; if (!best) return false; b.buf[best]! -= 1; if (!(b.buf[best]! > 0)) delete b.buf[best]; const u = this.sim.s.used; u[best] = (u[best] || 0) + 1; b.prog = g.shots!; b.lv = g.ammo![best]!; return true; }
  private fire(b: Building, dt: number) {
    const d = BUILDINGS[b.type], g = d.gun!, cd = (this.cds.get(b.id) || 0) - dt; if (cd > 0) { this.cds.set(b.id, cd); return; } this.cds.set(b.id, 0);
    if (b.br || b.job || b.off) return; if (d.elec && this.sim.elecK(b) < 0.2) { b.why = 'need'; return; }
    const [x, y] = this.mid.get(b.id)!, R = this.rangeOf(d); let t: Foe | null = null, bd = 1e9; for (const f of this.s.foes) { if (f.hp <= 0) continue; const q = Math.hypot(f.x - x, f.y - y); if (q <= R + 0.5 && q >= (g.min || 0) && q < bd) { bd = q; t = f; } }
    let n: Nest | null = null; if (!t && g.siege) for (const q of this.s.nests) { const z = Math.hypot(q.x + 0.5 - x, q.y + 0.5 - y); if (z <= R && z >= (g.min || 0)) { n = q; break; } }
    if (g.ammo) { const ok = (b.prog || 0) >= 1 || Object.keys(g.ammo).some(k => (b.buf[k as ItemId] || 0) >= 1); b.why = ok ? '' : 'need'; b.stall = ok ? 0 : (b.stall || 0) + dt; }
    if ((!t && !n) || (g.ammo && !this.load(b, g))) return; if (g.ammo) b.prog -= 1; this.cds.set(b.id, 1 / g.rate / (d.elec ? Math.max(0.3, this.sim.elecK(b)) : 1));
    const dmg = g.dmg * (g.ammo ? b.lv || 1 : 1) * this.gunK() * Math.max(1, b.level || 1), tx = t ? t.x : n!.x + 0.5, ty = t ? t.y : n!.y + 0.5; b.h = Math.atan2(ty - y, tx - x); this.on?.('tir', x, y, ['balle', 'flamme', 'rayon', 'arc', 'obus'].indexOf(g.kind));
    if (g.kind === 'obus') { const q = 0.4 + Math.hypot(tx - x, ty - y) / 22; this.shot('obus', [x, y - 1.6, tx, ty], q); this.land.push({ d: q, x: tx, y: ty, dmg, aoe: g.aoe!, nest: !!n }); return; }
    if (g.kind === 'arc') { const pts = [x, y - 2]; let cx = tx, cy = ty, cur: Foe | null = t; const hit = new Set<Foe>(); for (let k = 0; k < g.chain! && cur; k++) { hit.add(cur); this.wound(cur, dmg * Math.pow(0.85, k)); cur.sl = 2; pts.push(cur.x, cur.y - 0.4); cx = cur.x; cy = cur.y; let nb: Foe | null = null, nd = 3.6; for (const f of this.s.foes) if (!hit.has(f) && f.hp > 0) { const q = Math.hypot(f.x - cx, f.y - cy); if (q < nd) { nd = q; nb = f; } } cur = nb; } this.shot('arc', pts, 0.18); return; }
    if (g.aoe) { for (const f of this.s.foes) if (Math.hypot(f.x - tx, f.y - ty) <= g.aoe) this.wound(f, dmg); } else this.wound(t!, dmg);
    this.shot(g.kind, [x, y - 0.9, tx, ty - 0.3], g.kind === 'rayon' ? 0.16 : g.kind === 'flamme' ? 0.3 : 0.1);
  }
  units(b: Building) { return this.sim.on(b) && !b.off && this.sim.elecK(b) > 0.3 ? BUILDINGS[b.type].units! + (this.sim.lfx('unit') ? 4 : 0) : 0; }
  frHp() { return 160 * (1 + this.sim.lfx('unit')); }
  order(k: string | undefined) { if (k) this.s.tgt = k; else delete this.s.tgt; }
  /** Bases de frelons en état. */
  get bases0() { this.lists(); return this.bases.length; }
  ready() { return this.s.fr.filter(f => f.st !== 2).length; }
  private swarm(dt: number) {
    const s = this.s, want = new Map(this.bases.map(b => [b.id, this.units(b)])); s.fr = s.fr.filter(f => { const n = want.get(f.h) || 0; if (n <= 0) return false; want.set(f.h, n - 1); return true; });
    for (const b of this.bases) { const m = this.mid.get(b.id)!; for (let n = want.get(b.id) || 0; n > 0; n--) s.fr.push({ h: b.id, x: m[0], y: m[1], hp: this.frHp(), st: 0, cd: 0 }); }
    const nest = s.tgt ? s.nests.find(n => n.k === s.tgt) : undefined; if (s.tgt && !nest) delete s.tgt; let i = 0;
    for (const f of s.fr) { i++; const m = this.mid.get(f.h); if (!m) continue; f.cd -= dt; if (f.st === 2) { f.x = m[0]; f.y = m[1]; if (f.cd <= 0) { f.st = 0; f.hp = this.frHp(); f.cd = 0; } continue; }
      const hv = this.sim.byId.get(f.h)!, ammo = s.tir > 0 || (hv.buf.obus || 0) >= 1; let tx = m[0], ty = m[1], tf: Foe | null = null, tn: Nest | undefined, bd = nest ? 6 : 1e9; if (ammo) for (const e of s.foes) { if (e.hp <= 0 || (!nest && Math.hypot(e.x - m[0], e.y - m[1]) > 20)) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < bd) { bd = d; tf = e; } }
      if (tf) { tx = tf.x; ty = tf.y; } else if (nest && ammo) { tn = nest; tx = nest.x + 0.5; ty = nest.y + 0.5; }
      const a = i * 2.4 + s.t * 0.9, rad = tf || tn ? 2.4 : 0, gx = tx + Math.cos(a) * rad, gy = ty + Math.sin(a) * rad, d = Math.hypot(gx - f.x, gy - f.y), v = 7 * dt; if (d > 0.05) { f.x += (gx - f.x) / d * Math.min(v, d); f.y += (gy - f.y) / d * Math.min(v, d); }
      f.st = tf || tn || d > 0.6 ? 1 : 0; if (!f.st) f.hp = Math.min(this.frHp(), f.hp + dt * 20);
      if ((tf || tn) && f.cd <= 0 && Math.hypot(tx - f.x, ty - f.y) < 4.2) { if (s.tir <= 0) { hv.buf.obus! -= 1; if (!(hv.buf.obus! > 0)) delete hv.buf.obus; const u = this.sim.s.used; u.obus = (u.obus || 0) + 1; s.tir = 20; } s.tir--; f.cd = 0.5; const q = 11 * (1 + this.sim.lfx('gun')); this.shot('frelon', [f.x, f.y - 1, tx, ty - 0.3], 0.1); if (tf) this.wound(tf, q); else this.hitNest(tn!, q); } }
    if (nest && s.nests.includes(nest) && Math.random() < dt * (0.5 + nest.lv * 0.35)) { const l = s.fr.filter(f => f.st === 1 && Math.hypot(f.x - nest.x, f.y - nest.y) < 6), f = l[Math.floor(Math.random() * l.length)]; if (f) { f.hp -= 22 + 10 * nest.lv; this.shot('crache', [nest.x + 0.5, nest.y - 0.5, f.x, f.y - 1], 0.25); if (f.hp <= 0) { f.st = 2; f.cd = 40; this.boom(f.x, f.y - 0.6, 0.8); } } }
  }
  private heroGun = 0;
  private hero(dt: number) {
    const s = this.s, h = this.sim.s.hero; if (s.heroCd > 0) { s.heroCd -= dt; return; } s.heroHp = Math.min(HERO_HP, s.heroHp + dt * 6); this.heroGun -= dt; if (this.heroGun > 0) return; const dmg = 9 * (1 + this.sim.lfx('chef')); let t: Foe | null = null, bd = HERO_R; for (const f of s.foes) { const d = Math.hypot(f.x - h.x, f.y - h.y); if (f.hp > 0 && d < bd) { bd = d; t = f; } }
    if (t) { this.heroGun = 0.25; this.wound(t, dmg); this.shot('balle', [h.x, h.y - 1.4, t.x, t.y - 0.3], 0.1); this.on?.('tir', h.x, h.y, 0); return; } const n = this.nestNear(h.x, h.y, HERO_R); if (n) { this.heroGun = 0.25; this.hitNest(n, dmg); this.shot('balle', [h.x, h.y - 1.4, n.x + 0.5, n.y], 0.1); this.on?.('tir', h.x, h.y, 0); }
  }
  private mend(dt: number) {
    const s = this.s, bots = this.sim.s.buildings.filter(b => b.type === 'reparateur' && this.sim.auraOn(b)).map(b => this.center(b)), R = BUILDINGS.reparateur.radius!; let back = false;
    for (const b of this.sim.s.buildings) { if (b.hp === undefined) continue; const m = this.maxHp(b), [x, y] = this.center(b); let k = 0; for (const [u, v] of bots) if (Math.max(Math.abs(u - x), Math.abs(v - y)) <= R) k += 0.05; if (!s.foes.some(f => Math.hypot(f.x - x, f.y - y) < 9)) k += 0.03; if (b.type === 'murambre') k += 0.015; if (!k) continue; b.hp = Math.min(m, b.hp + m * k * dt); if (b.br && b.hp >= m * 0.5) { delete b.br; back = true; } if (b.hp >= m) delete b.hp; }
    if (back) this.sim.netChanged();
  }
  // ------------------------------------------------------------------------------------------ le temps
  tick(D: number) {
    for (const q of this.shots) q.t += D; if (this.shots.length) this.shots = this.shots.filter(q => q.t < q.d);
    const s = this.s; if (this.calm) { if (s.nests.length || s.foes.length) { s.nests = []; s.foes = []; s.sp = {}; s.fr = []; delete s.tgt; for (const b of this.sim.s.buildings) { delete b.hp; if (b.br) { delete b.br; this.sim.netChanged(); } } } return; }
    this.acc += D; const h = s.foes.length || s.tgt || this.land.length ? 0.1 : 0.25; let n = 0; while (this.acc >= h && n++ < 240) { this.acc -= h; this.one(h); } if (n >= 240) this.acc = 0;
  }
  private one(dt: number) {
    const s = this.s; s.t += dt; this.lists(); this.slow += dt; this.scan += dt;
    if (this.scan > 3) { this.scan = 0; this.wake(); }
    if (this.slow >= 1) { const t = this.slow; this.slow = 0; this.drift(t); this.mood(); this.mend(t); for (const n of s.nests) if (n.hp < NEST_HP[n.lv] && s.tgt !== n.k) n.hp = Math.min(NEST_HP[n.lv], n.hp + NEST_HP[n.lv] * 0.003 * t); }
    if (s.foes.length) { if ((this.fieldVer !== this.sim.routeVer && s.t - this.fieldT > 1) || !this.pass) { this.fieldVer = this.sim.routeVer; this.fieldT = s.t; this.field(); } for (const f of s.foes) if (f.hp > 0) this.step(f, dt); this.apart(); }
    if (s.foes.length || s.nests.length) for (const b of this.turrets) this.fire(b, dt);
    if (this.bases.length || s.fr.length) this.swarm(dt); this.hero(dt);
    if (this.land.length) { for (const q of this.land) { q.d -= dt; if (q.d > 0) continue; this.boom(q.x, q.y, q.aoe); for (const f of s.foes) if (Math.hypot(f.x - q.x, f.y - q.y) <= q.aoe) this.wound(f, q.dmg); if (q.nest) { const n = this.nestNear(q.x, q.y, q.aoe + 1); if (n) this.hitNest(n, q.dmg); } } this.land = this.land.filter(q => q.d > 0); }
    if (s.foes.some(f => f.hp <= 0)) { const l = s.foes.length; for (const f of s.foes) if (f.hp <= 0) this.shot('boum', [f.x, f.y, 0.5 + f.t * 0.15], 0.3); s.foes = s.foes.filter(f => f.hp > 0); s.kills += l - s.foes.length; }
  }
  /** Elles ne se marchent pas dessus. */
  private apart() { const l = this.s.foes, m = new Map<number, Foe>(); for (const f of l) { const k = Math.floor(f.y * 1.6) * 100003 + Math.floor(f.x * 1.6), o = m.get(k); if (!o) { m.set(k, f); continue; } const dx = f.x - o.x || Math.random() - 0.5, dy = f.y - o.y || Math.random() - 0.5, d = Math.hypot(dx, dy) || 1, nx = f.x + dx / d * 0.06, ny = f.y + dy / d * 0.06; if (!beastBlocked(groundAt(this.sim.w, Math.floor(nx), Math.floor(ny)))) { f.x = nx; f.y = ny; } } }
}
