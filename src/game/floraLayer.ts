/** Selve, à l'écran : nids, bêtes, frelons, canons qui pivotent, tirs, barres de solidité, nuage de spores. */
import Phaser from 'phaser';
import { barrelSprite, foeSprite, frelonSprite, nestSprite } from './art16';
import { BUILDINGS, footprint } from './data';
import { Flora, FOES, NEST_HP, SP } from './flora';
import type { Building, Sim } from './sim';
const T = 16;
export class FloraLayer {
  private nests = new Map<string, Phaser.GameObjects.Image>(); private pool: Phaser.GameObjects.Image[] = []; private n = 0; private g: Phaser.GameObjects.Graphics; private low: Phaser.GameObjects.Graphics; private lastX = new WeakMap<object, number>(); private flip = new WeakMap<object, boolean>(); private at = 0;
  constructor(private sc: Phaser.Scene, private sim: Sim, private tex: (k: string, mk: () => HTMLCanvasElement) => string) { this.g = sc.add.graphics().setDepth(8800); this.low = sc.add.graphics().setDepth(5.5); }
  private img(key: string, x: number, y: number, depth: number, ox = 0.5, oy = 0.86) { let i = this.pool[this.n]; if (!i) { i = this.sc.add.image(0, 0, key); this.pool.push(i); } this.n++; if (i.texture.key !== key) i.setTexture(key); return i.setOrigin(ox, oy).setPosition(x, y).setDepth(depth).setVisible(true).setRotation(0).setFlipX(false).setFlipY(false).setAlpha(1).setScale(1); }
  private facing(o: object, x: number) { const l = this.lastX.get(o); let f = this.flip.get(o) || false; if (l === undefined) this.lastX.set(o, x); else if (Math.abs(x - l) > 0.05) { f = x < l; this.flip.set(o, f); this.lastX.set(o, x); } return f; }
  draw(vis: Building[]) {
    const F: Flora | undefined = this.sim.flora, g = this.g, low = this.low; this.n = 0; g.clear(); if (!F) { this.end(); return; }
    const s = F.s, v = this.sc.cameras.main.worldView, t = this.sc.time.now, fr = Math.floor(t / 420) % 2, inV = (x: number, y: number, m = 60) => x * T > v.x - m && x * T < v.right + m && y * T > v.y - m && y * T < v.bottom + m * 1.6;
    // spores : une brume jaune au ras du sol, là où l'air est chargé
    if (t - this.at > 400) { this.at = t; low.clear(); if (!F.calm) for (const [k, q] of Object.entries(s.sp)) { if (q < 2) continue; const [cx, cy] = k.split(',').map(Number), x = (cx + 0.5) * SP, y = (cy + 0.5) * SP; if (!inV(x, y, SP * T)) continue; const a = Math.min(0.13, q / 700); for (let i = 0; i < 3; i++) low.fillStyle(0xd0e040, a * 0.5).fillEllipse(x * T + Math.sin(cx * 3 + i * 2) * 40, y * T + Math.cos(cy * 5 + i * 2) * 34, SP * T * (1.5 - i * 0.35), SP * T * (1.2 - i * 0.25)); } }
    const seen = new Set<string>();
    for (const n of s.nests) { if (!inV(n.x, n.y, 90) || !this.sim.isSeen(n.x, n.y)) continue; seen.add(n.k); const p = n.hp / NEST_HP[n.lv], b = p < 0.3 ? 0.25 : p < 0.6 ? 0.5 : 1, key = this.tex(`nid:${n.lv}:${fr}:${b}`, () => nestSprite(n.lv, fr, b)); let i = this.nests.get(n.k); if (!i) { i = this.sc.add.image(0, 0, key).setOrigin(0.5, 0.86); this.nests.set(n.k, i); } i.setTexture(key).setPosition((n.x + 0.5) * T, (n.y + 1) * T).setDepth(10 + (n.y + 1) * T / 10000).setVisible(true).setScale(1, 1 + Math.sin(t / 600 + n.x) * 0.015);
      if (p < 1) { const w = 20 + n.lv * 5; g.fillStyle(0x14110d, 0.85).fillRect((n.x + 0.5) * T - w / 2, (n.y + 1) * T + 6, w, 4); g.fillStyle(0xc8e040, 1).fillRect((n.x + 0.5) * T - w / 2 + 1, (n.y + 1) * T + 7, Math.max(1, (w - 2) * p), 2); }
      if (s.tgt === n.k) { const r = 20 + n.lv * 5 + Math.sin(t / 200) * 2; g.lineStyle(1.5, 0xff6040, 0.95).strokeCircle((n.x + 0.5) * T, n.y * T, r); for (const a of [0, 1.571, 3.1416, 4.712]) g.lineBetween((n.x + 0.5) * T + Math.cos(a) * (r - 5), n.y * T + Math.sin(a) * (r - 5), (n.x + 0.5) * T + Math.cos(a) * (r + 5), n.y * T + Math.sin(a) * (r + 5)); } }
    for (const [k, i] of this.nests) if (!seen.has(k)) { i.destroy(); this.nests.delete(k); }
    for (const f of s.foes) { if (!inV(f.x, f.y)) continue; const st = Math.floor(t / (f.t === 0 ? 110 : f.t === 3 ? 90 : 220) + f.x) % 2, i = this.img(this.tex(`bete:${f.t}:${st}`, () => foeSprite(f.t, st)), f.x * T, f.y * T - (f.t === 3 ? 10 : 0), f.t === 3 ? 8700 : 10 + f.y * T / 10000 + 0.00003); i.setFlipX(this.facing(f, f.x)); if (f.sl) i.setTint(0xc0b0ff); else i.clearTint(); const m = FOES[f.t].hp * (1 + 2.5 * s.evo); if (f.hp < m * 0.98 && f.t >= 2) { g.fillStyle(0x14110d, 0.8).fillRect(f.x * T - 9, f.y * T + 2, 18, 3); g.fillStyle(0xf06c5c, 1).fillRect(f.x * T - 8, f.y * T + 3, Math.max(1, 16 * Math.max(0, f.hp) / m), 1); } }
    for (const f of s.fr) { if (f.st !== 1 || !inV(f.x, f.y)) continue; const st = Math.floor(t / 60) % 2, i = this.img(this.tex(`frelon:${st}`, () => frelonSprite(st)), f.x * T, f.y * T - 16 + Math.sin(t / 130 + f.h + f.x) * 1.5, 8750, 0.5, 0.5); i.setFlipX(this.facing(f, f.x)); i.clearTint(); }
    // canons, et bâtiments abîmés
    for (const b of vis) {
      const d = BUILDINGS[b.type], fp = footprint(b.type, b.dir), cx = (b.x + fp.w / 2) * T, cy = (b.y + fp.h / 2) * T; if (b.job?.k === 'build') continue;
      if (d.gun) { const c = this.tex(`canon:${b.type}`, () => barrelSprite(b.type) || document.createElement('canvas')); if (b.type !== 'arcforet' && b.type !== 'ronceamie') { const a = b.h ?? -0.4 + b.id % 3, up = b.type === 'rayonneur' ? 26 : b.type === 'mortier' ? 14 : 15; this.img(c, cx, cy - up + 7, 10 + (b.y + fp.h) * T / 10000 + 0.00006, 0.45, 0.5).setRotation(a).setFlipY(Math.abs(a) > 1.571).clearTint(); } if (b.br) g.fillStyle(0, 0.2); }
      if (b.hp !== undefined) { const p = b.hp / F.maxHp(b), w = fp.w * T * 0.8; g.fillStyle(0x14110d, 0.85).fillRect(cx - w / 2, (b.y + fp.h) * T - 3, w, 4); g.fillStyle(b.br ? 0xf06c5c : p < 0.4 ? 0xf0a040 : 0x70d060, 1).fillRect(cx - w / 2 + 1, (b.y + fp.h) * T - 2, Math.max(1, (w - 2) * p), 2); if (b.br) { const q = (t / 900 + b.id * 0.3) % 1; for (let k = 0; k < 3; k++) { const z = (q + k / 3) % 1; g.fillStyle(0x3a3630, 0.5 * (1 - z)).fillCircle(cx + Math.sin(k * 2 + z * 4) * 4, cy - z * 26, 2.5 + z * 5); } } }
    }
    for (const q of F.shots) {
      const p = q.p.map(z => z * T), k = q.t / q.d, a = 1 - k; if (!inV(q.p[0], q.p[1], 200)) continue;
      if (q.k === 'balle' || q.k === 'frelon') { const x = p[0] + (p[2] - p[0]) * k, y = p[1] + (p[3] - p[1]) * k, l = 0.25; g.lineStyle(1.4, 0xffe890, 1).lineBetween(x, y, x + (p[2] - p[0]) * l * a, y + (p[3] - p[1]) * l * a); }
      else if (q.k === 'rayon') { g.lineStyle(4, 0x60e0ff, 0.35 * a).lineBetween(p[0], p[1] - 10, p[2], p[3]); g.lineStyle(1.4, 0xffffff, a).lineBetween(p[0], p[1] - 10, p[2], p[3]); }
      else if (q.k === 'flamme') { for (let i = 0; i < 5; i++) { const z = Math.min(1, k + i * 0.14); g.fillStyle(i % 2 ? 0xffd050 : 0xff7a30, 0.7 * a).fillCircle(p[0] + (p[2] - p[0]) * z + Math.sin(i * 7 + t / 40) * 3 * z, p[1] + (p[3] - p[1]) * z + Math.cos(i * 5 + t / 40) * 3 * z, 2 + z * 7); } }
      else if (q.k === 'arc') { for (let i = 0; i + 3 < p.length; i += 2) { let x = p[i], y = p[i + 1]; for (let j = 1; j <= 4; j++) { const nx = p[i] + (p[i + 2] - p[i]) * j / 4 + (j < 4 ? (Math.random() - 0.5) * 8 : 0), ny = p[i + 1] + (p[i + 3] - p[i + 1]) * j / 4 + (j < 4 ? (Math.random() - 0.5) * 8 : 0); g.lineStyle(3, 0xa080ff, 0.4 * a).lineBetween(x, y, nx, ny); g.lineStyle(1.2, 0xffffff, a).lineBetween(x, y, nx, ny); x = nx; y = ny; } } }
      else if (q.k === 'obus') { const x = p[0] + (p[2] - p[0]) * k, y = p[1] + (p[3] - p[1]) * k - Math.sin(k * Math.PI) * Math.min(90, Math.hypot(p[2] - p[0], p[3] - p[1]) * 0.3); g.fillStyle(0x000000, 0.25).fillEllipse(x, p[1] + 20 + (p[3] - p[1] - 20) * k, 6, 3); g.fillStyle(0xd0a040, 1).fillCircle(x, y, 2.6); g.fillStyle(0xffffff, 0.35).fillCircle(x - (p[2] - p[0]) * 0.02, y + 3, 1.8); }
      else if (q.k === 'crache') { const x = p[0] + (p[2] - p[0]) * k, y = p[1] + (p[3] - p[1]) * k - Math.sin(k * Math.PI) * 10; g.fillStyle(0xc8e040, 1).fillCircle(x, y, 2.2); g.fillStyle(0xc060a0, 0.6).fillCircle(x - (p[2] - p[0]) * 0.05, y, 1.6); }
      else if (q.k === 'mord') { g.lineStyle(1.6, 0xffffff, a); for (const o of [-3, 0, 3]) g.lineBetween(p[2] - 4 + o, p[3] - 4, p[2] + 2 + o, p[3] + 4); }
      else { const r = q.p[2] * T; g.fillStyle(0xffd070, 0.55 * a).fillCircle(p[0], p[1], r * (0.3 + k * 0.7)); g.fillStyle(0xffffff, 0.6 * a).fillCircle(p[0], p[1], r * 0.4 * a); g.lineStyle(1.5, 0xff8030, a).strokeCircle(p[0], p[1], r * (0.4 + k * 0.8)); }
    }
    this.end();
  }
  private end() { for (let i = this.n; i < this.pool.length; i++) this.pool[i].setVisible(false); }
}
