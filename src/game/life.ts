/**
 * La vie autour de l'usine, purement visuelle : ombres des nuages poussées par le vent, vols d'oiseaux, papillons le jour,
 * lucioles la nuit, averses (neige dans la toundra). Tout est recyclé et rien n'existe hors de la vue. Se coupe dans le menu.
 */
import type Phaser from 'phaser';
import { hash2, vnoise } from './rng';
export let lifeOn = (() => { try { return localStorage.getItem('ages-life') !== '0'; } catch { return true; } })();
export function setLife(on: boolean) { lifeOn = on; try { localStorage.setItem('ages-life', on ? '1' : '0'); } catch { /* rien */ } }
/** Force de la pluie (0 à 1) pour un temps de jeu : une averse de temps en temps, qui vient et s'en va doucement. */
export function rainAt(t: number) { if (t < 240) return 0; const v = vnoise(t / 170, 3.7, 4242); return Math.max(0, Math.min(1, (v - 0.74) * 7)); }
interface Bug { im: Phaser.GameObjects.Image; x: number; y: number; a: number; s: number; t: number }
interface Flock { ims: Phaser.GameObjects.Image[]; x: number; y: number; vx: number; vy: number }
export class Life {
  private clouds: Phaser.GameObjects.Image[] = []; private bugs: Bug[] = []; private flock: Flock | null = null; private nextFlock = 20000; private rainG?: Phaser.GameObjects.Graphics;
  constructor(private sc: Phaser.Scene) {}
  private tex(k: string, w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) { if (!this.sc.textures.exists(k)) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')!); this.sc.textures.addCanvas(k, c); } return k; }
  private cloudTex(v: number) {
    return this.tex(`cloud:${v}`, 160, 96, g => { for (let k = 0; k < 9; k++) { const x = 34 + hash2(k, v, 1) * 92, y = 28 + hash2(k, v, 2) * 40, r = 14 + hash2(k, v, 3) * 16, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(8,14,26,.32)'); q.addColorStop(1, 'rgba(8,14,26,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  }
  hide() { for (const c of this.clouds) c.setVisible(false); for (const b of this.bugs) b.im.setVisible(false); this.flock?.ims.forEach(i => i.setVisible(false)); this.rainG?.clear(); }
  /** `grass(x, y)` : y a-t-il de l'herbe libre à ce point du monde (pixels) ? `snow` : la vue est dans la toundra. */
  draw(dtMs: number, night: number, wind: number, rain: number, snow: boolean, grass: (x: number, y: number) => boolean) {
    if (!lifeOn) { this.hide(); return; }
    const v = this.sc.cameras.main.worldView, dt = Math.min(0.1, dtMs / 1000), t = this.sc.time.now;
    // ombres des nuages : une grille lâche qui dérive ; plus nombreuses quand il pleut
    const G = 420, drift = t / 1000 * (5 + wind * 13); let n = 0;
    if (night < 0.75) for (let j = Math.floor((v.y - 160) / G); j <= Math.floor(v.bottom / G); j++) for (let i = Math.floor((v.x - drift - 260) / G); i <= Math.floor((v.right - drift) / G); i++) {
      const h = hash2(i, j, 77); if (h > 0.42 + rain * 0.5) continue;
      let im = this.clouds[n++]; if (!im) this.clouds.push(im = this.sc.add.image(0, 0, this.cloudTex(0)).setOrigin(0).setDepth(6900));
      im.setTexture(this.cloudTex(Math.floor(h * 97) % 5)).setVisible(true).setPosition(i * G + drift + hash2(i, j, 78) * 160, j * G + hash2(i, j, 79) * 180).setScale(1.5 + hash2(i, j, 80) * 1.1).setAlpha((1 - night) * (0.75 + rain * 0.25));
    }
    for (let k = n; k < this.clouds.length; k++) this.clouds[k].setVisible(false);
    // papillons et lucioles : une douzaine autour de la vue, sur l'herbe
    const fire = night > 0.45, key = fire ? this.tex('firefly', 7, 7, g => { const q = g.createRadialGradient(3.5, 3.5, 0, 3.5, 3.5, 3.5); q.addColorStop(0, 'rgba(240,255,150,1)'); q.addColorStop(0.35, 'rgba(200,255,90,.7)'); q.addColorStop(1, 'rgba(160,255,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 7, 7); }) : '', want = rain > 0.2 || (!fire && night > 0.2) ? 0 : fire ? 16 : 7;
    while (this.bugs.length < want) this.bugs.push({ im: this.sc.add.image(0, 0, 'dot').setVisible(false), x: -1e9, y: 0, a: Math.random() * 7, s: Math.random(), t: 0 });
    this.bugs.forEach((b, k) => {
      if (k >= want) { b.im.setVisible(false); return; }
      if (b.x < v.x - 60 || b.x > v.right + 60 || b.y < v.y - 60 || b.y > v.bottom + 60) { b.x = v.x + Math.random() * v.width; b.y = v.y + Math.random() * v.height; b.t = grass(b.x, b.y) ? 1 : 0; }
      if (!b.t) { b.im.setVisible(false); if (Math.random() < dt) b.x = -1e9; return; }
      b.a += (Math.random() - 0.5) * dt * 9; const sp = fire ? 7 : 15; b.x += Math.cos(b.a) * sp * dt; b.y += Math.sin(b.a) * sp * 0.6 * dt; if (Math.random() < dt * 0.6 && !grass(b.x, b.y)) b.a += Math.PI;
      if (fire) b.im.setTexture(key).setAlpha(Math.max(0, Math.sin(t / 700 + b.s * 40)) * 0.95).setDepth(7100).setScale(1);
      else { const f = Math.floor(t / 110 + b.s * 9) % 2, c = ['#f4f0e0', '#f0b040', '#80b8f0', '#f08060'][k % 4]; b.im.setTexture(this.tex(`bfly:${k % 4}:${f}`, 5, 4, g => { g.fillStyle = c; if (f) { g.fillRect(0, 0, 2, 3); g.fillRect(3, 0, 2, 3); } else g.fillRect(1, 0, 3, 3); g.fillStyle = '#2a2018'; g.fillRect(2, 0, 1, 4); })).setAlpha(1).setDepth(6800).setScale(0.9); }
      b.im.setVisible(true).setPosition(b.x, b.y - (fire ? 6 : 8) + Math.sin(t / 260 + b.s * 20) * 3);
    });
    // un vol d'oiseaux en V, de temps en temps, le jour
    if (!this.flock && night < 0.3 && rain < 0.3 && t > this.nextFlock) {
      const right = Math.random() < 0.5, m = 4 + Math.floor(Math.random() * 4); this.flock = { ims: Array.from({ length: m }, () => this.sc.add.image(0, 0, 'dot').setDepth(9100)), x: right ? v.x - 40 : v.right + 40, y: v.y + v.height * (0.15 + Math.random() * 0.6), vx: right ? 62 : -62, vy: (Math.random() - 0.5) * 18 };
    }
    if (this.flock) {
      const F = this.flock; F.x += F.vx * dt; F.y += F.vy * dt; const s = Math.sign(F.vx);
      F.ims.forEach((im, k) => { const r = Math.ceil(k / 2), f = Math.floor(t / 130 + k * 0.7) % 3; im.setTexture(this.tex(`bird:${f}`, 11, 7, g => { g.strokeStyle = '#1e2026'; g.lineWidth = 1.5; g.beginPath(); const u = [0, 2, 5][f]; g.moveTo(0.5, u + 0.5); g.lineTo(5.5, 3.5); g.lineTo(10.5, u + 0.5); g.stroke(); })).setPosition(F.x - s * r * 11, F.y + (k % 2 ? -1 : 1) * r * 7).setVisible(true); });
      if (F.x < v.x - 220 || F.x > v.right + 220) { F.ims.forEach(i => i.destroy()); this.flock = null; this.nextFlock = t + 25000 + Math.random() * 50000; }
    }
    // averse : des traits qui tombent dans la vue, et des ronds où ils touchent ; de la neige dans la toundra
    if (rain > 0.02) {
      const g = this.rainG ||= this.sc.add.graphics().setDepth(7200); g.clear(); const m = Math.floor(150 * rain * Math.min(1.6, v.width * v.height / 260000));
      for (let k = 0; k < m; k++) {
        const sp = snow ? 0.1 : 0.62, x = v.x + ((hash2(k, 1, 5) * v.width + t * (snow ? 0.02 : 0.05) * (0.5 + wind)) % v.width), p = (hash2(k, 2, 5) + t / 1000 * sp * (1.1 + hash2(k, 3, 5) * 0.5)) % 1, y = v.y + p * v.height;
        if (snow) { g.fillStyle(0xffffff, 0.8).fillRect(x + Math.sin(t / 600 + k) * 5, y, 1.6, 1.6); continue; }
        g.lineStyle(1, 0xb8d0e8, 0.42).lineBetween(x, y, x - 2 - wind * 3, y - 11); if (k % 5 === 0) { const q = (t / 420 + hash2(k, 4, 5)) % 1; g.lineStyle(1, 0xc8dcf0, 0.4 * (1 - q)).strokeEllipse(v.x + hash2(k, 5, Math.floor(t / 420 + hash2(k, 4, 5))) * v.width, v.y + hash2(k, 6, Math.floor(t / 420 + hash2(k, 4, 5))) * v.height, 2 + q * 7, 1 + q * 3.4); }
      }
    } else this.rainG?.clear();
  }
}
