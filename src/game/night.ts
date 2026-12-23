/**
 * Le jour et la nuit : un cycle de 15 minutes de jeu, purement visuel. La nuit est une petite image (1/8 de l'écran) posée
 * sur la vue, où chaque lumière (feu du camp, fenêtres, fourneaux, lampadaires, phares) perce un rond de clarté.
 */
import type Phaser from 'phaser';
export const DAY = 900;
export let nightOn = (() => { try { return localStorage.getItem('ages-night') !== '0'; } catch { return true; } })();
export function setNight(on: boolean) { nightOn = on; try { localStorage.setItem('ages-night', on ? '1' : '0'); } catch { /* rien */ } }
/** Force de la nuit (0 plein jour, 1 nuit noire) et heure (0 à 24) pour un temps de jeu. */
export function nightAt(t: number) { const p = (t / DAY + 0.12) % 1, up = Math.max(0, Math.min(1, (p - 0.6) / 0.12)), dn = Math.max(0, Math.min(1, (1 - p) / 0.1)), k = Math.min(up, dn); return k * k * (3 - 2 * k); }
export interface Light { x: number; y: number; r: number; warm?: number }
const Q = 8;
export class NightLayer {
  private img?: Phaser.GameObjects.Image; private cv?: HTMLCanvasElement; private spot?: HTMLCanvasElement; private glow?: HTMLCanvasElement;
  constructor(private sc: Phaser.Scene) {}
  /** Dessine la nuit sur la vue ; `lights` en pixels du monde. */
  draw(n: number, lights: () => Light[]) {
    if (n < 0.02 || !nightOn) { this.img?.setVisible(false); return; }
    const c0 = this.sc.cameras.main.worldView, z = this.sc.cameras.main.zoom, M = 48; // marge : la vue peut encore glisser avant l'affichage
    const v = { x: c0.x - M, y: c0.y - M, width: c0.width + 2 * M, height: c0.height + 2 * M }, w = Math.max(2, Math.ceil(v.width * z / Q)), h = Math.max(2, Math.ceil(v.height * z / Q));
    if (!this.cv || this.cv.width !== w || this.cv.height !== h) {
      if (this.sc.textures.exists('night')) { this.img?.destroy(); this.img = undefined; this.sc.textures.remove('night'); }
      this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h;
      this.sc.textures.addCanvas('night', this.cv)!.setFilter(0); // lissée
      this.img = this.sc.add.image(0, 0, 'night').setOrigin(0, 0).setDepth(7000);
    }
    if (!this.spot) { // un halo doux, réutilisé pour toutes les lumières
      const c = this.spot = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(0,0,0,0.95)'); r.addColorStop(0.35, 'rgba(0,0,0,0.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      const c2 = this.glow = document.createElement('canvas'); c2.width = c2.height = 64; const g2 = c2.getContext('2d')!, q = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, 'rgba(255,170,70,1)'); q.addColorStop(1, 'rgba(255,150,50,0)'); g2.fillStyle = q; g2.fillRect(0, 0, 64, 64);
    }
    const g = this.cv!.getContext('2d')!, kx = w / v.width, ky = h / v.height;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(12,16,46,${(0.56 * n).toFixed(3)})`; g.fillRect(0, 0, w, h);
    const ls = lights(); g.globalCompositeOperation = 'destination-out';
    for (const l of ls) { const r = l.r * kx; g.drawImage(this.spot, (l.x - v.x) * kx - r, (l.y - v.y) * ky - r * 0.8, r * 2, r * 1.6); }
    g.globalCompositeOperation = 'source-over'; // une touche de couleur chaude au cœur des lumières
    for (const l of ls) if (l.warm) { const r = l.r * kx * 0.75; g.globalAlpha = 0.2 * l.warm * n; g.drawImage(this.glow!, (l.x - v.x) * kx - r, (l.y - v.y) * ky - r, r * 2, r * 2); }
    g.globalAlpha = 1;
    (this.sc.textures.get('night') as Phaser.Textures.CanvasTexture).refresh();
    this.img!.setVisible(true).setPosition(v.x, v.y).setDisplaySize(v.width, v.height);
  }
}
