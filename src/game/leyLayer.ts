/** Les lignes telluriques dessinées au sol : des morceaux de 32 × 32 cases, peints un par un quand on les voit, qui respirent doucement. */
import type Phaser from 'phaser';
import { fbm } from './rng';
const CHUNK = 32, Q = 4; // 4 points par case
export class LeyLayer {
  private parts = new Map<string, { img: Phaser.GameObjects.Image | null; at: number }>();
  constructor(private sc: Phaser.Scene, private seed: number, private tile: number) {}
  private paint(cx: number, cy: number): HTMLCanvasElement | null {
    const n = CHUNK * Q, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, im = g.createImageData(n, n), d = im.data; let any = false;
    const f = (x: number, y: number, s: number, k: number) => { const v = Math.abs(fbm(x / k, y / k, s, 2) - 0.5); return v < 0.02 ? 1 - v / 0.02 : 0; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = cx * CHUNK + i / Q, y = cy * CHUNK + j / Q, a = f(x, y, this.seed + 811, 58), b = f(x + 900, y - 700, this.seed + 877, 74); if (!a && !b) continue; any = true;
      const m = Math.min(1, a + b), core = m > 0.8 ? 1 : 0, o = (j * n + i) * 4, node = a && b ? 1 : 0;
d[o] = 20 + 90 * b + 60 * core + 90 * node; d[o + 1] = 90 + 70 * a + 40 * core + 40 * node; d[o + 2] = 235; d[o + 3] = Math.round(255 * (m * m * 0.4 + core * 0.22));
    }
    if (!any) return null; g.putImageData(im, 0, 0); return c;
  }
  /** À chaque image : montre ce qui est dans la vue, peint au plus un morceau nouveau. `strong` : mieux visible (on pose une harpe). */
  draw(on: boolean, strong: boolean) {
    if (!on) { for (const p of this.parts.values()) p.img?.setVisible(false); return; }
    const v = this.sc.cameras.main.worldView, T = this.tile * CHUNK, t = this.sc.time.now; let budget = 1;
    const x0 = Math.floor(v.x / T), x1 = Math.floor(v.right / T), y0 = Math.floor(v.y / T), y1 = Math.floor(v.bottom / T);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = `${x},${y}`; let p = this.parts.get(k);
      if (!p) {
        if (budget-- <= 0) continue;
        const c = this.paint(x, y); let img: Phaser.GameObjects.Image | null = null;
        if (c) { this.sc.textures.addCanvas(`ley:${k}`, c)!.setFilter(1); /* sans lissage : les bords des morceaux ne se mélangent pas */ img = this.sc.add.image(x * T, y * T, `ley:${k}`).setOrigin(0).setDisplaySize(T, T).setDepth(1.2).setBlendMode(1); }
        this.parts.set(k, p = { img, at: t });
      }
      p.at = t; p.img?.setVisible(true).setAlpha((strong ? 0.95 : 0.5) + 0.16 * Math.sin(t / 900 + x * 1.3 + y * 0.9));
    }
    for (const [k, p] of this.parts) if (p.at !== t) { if (this.parts.size > 60 && t - p.at > 8000) { p.img?.destroy(); if (this.sc.textures.exists(`ley:${k}`)) this.sc.textures.remove(`ley:${k}`); this.parts.delete(k); } else p.img?.setVisible(false); }
  }
}
