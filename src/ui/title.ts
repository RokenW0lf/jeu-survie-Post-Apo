/** Bandeau de l'écran titre : la vallée à travers les âges, de la première tente à la Tour Tesla, avec les vrais dessins du jeu. */
import * as art from '../game/art';
import { fbm, hash2 } from '../game/rng';
export function titleBanner(w = 760, h = 190): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  // ciel : de l'aube (à gauche) à la nuit électrique (à droite)
  for (let x = 0; x < w; x += 4) { const t = x / w, mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)); const top = t < 0.5 ? mix([88, 110, 150], [120, 130, 150], t * 2) : mix([120, 130, 150], [18, 22, 52], (t - 0.5) * 2), bot = t < 0.5 ? mix([240, 176, 110], [220, 200, 160], t * 2) : mix([220, 200, 160], [70, 60, 96], (t - 0.5) * 2); const gr = g.createLinearGradient(0, 0, 0, h * 0.8); gr.addColorStop(0, `rgb(${top})`); gr.addColorStop(1, `rgb(${bot})`); g.fillStyle = gr; g.fillRect(x, 0, 4, h); }
  for (let k = 0; k < 60; k++) { const x = w * (0.62 + hash2(k, 1, 9) * 0.38), y = hash2(k, 2, 9) * h * 0.45; g.fillStyle = `rgba(255,250,230,${(x / w - 0.6) * 2 * hash2(k, 3, 9)})`; g.fillRect(x | 0, y | 0, 1, 1); }
  g.fillStyle = 'rgba(255,226,160,.9)'; g.beginPath(); g.arc(74, 58, 13, 0, 7); g.fill();
  // montagnes puis collines
  for (const [y0, amp, sc, a, b] of [[104, 62, 70, '#5a6478', '#3a4056'], [130, 34, 46, '#4c6048', '#2e3a44']] as const) for (let x = 0; x < w; x += 2) { const y = y0 - fbm(x / sc, y0, 5) * amp + 14, t = x / w; g.globalAlpha = 1; g.fillStyle = t < 0.6 ? a : b; g.fillRect(x, y | 0, 2, h - y); }
  g.globalAlpha = 1;
  const gy = h - 26; for (let x = 0; x < w; x += 2) for (let y = gy; y < h; y += 2) { const n = hash2(x, y, 3), t = x / w, k = 1 - Math.max(0, t - 0.55) * 0.9; g.fillStyle = `rgb(${(78 + n * 20) * k | 0},${(100 + n * 22) * k | 0},${(46 + n * 12 + (1 - k) * 40) * k | 0})`; g.fillRect(x, y, 2, 2); }
  const put = (im: HTMLCanvasElement, x: number, y = h - 12, s = 1) => g.drawImage(im, x, y - im.height * s, im.width * s, im.height * s);
  for (let k = 0; k < 9; k++) put(art.nodeSprite('arbre', k), 6 + k * 13 + hash2(k, 4, 2) * 8, gy + 4 + hash2(k, 5, 2) * 8);
  put(art.campSprite(4, 1, 1), 96, h - 2); put(art.grandeForgeSprite(8), 170, h - 8); put(art.houseSprite('maison', 3, 1), 236, h - 6);
  put(art.cathedraleSprite(8), 286, h - 6); put(art.houseSprite('maison', 5, 1), 372, h - 4); put(art.gareSprite(8), 424, h - 4); put(art.modernSprite('derrick', 1)!, 546, h - 12); put(art.modernSprite('tour', 1)!, 574, h - 4);
  put(art.teslaSprite(8, 1), 634, h - 4); put(art.modernSprite('gratteciel', 1)!, 704, h - 2);
  const gr = g.createLinearGradient(0, h - 16, 0, h); gr.addColorStop(0, 'rgba(26,29,23,0)'); gr.addColorStop(1, 'rgba(26,29,23,1)'); g.fillStyle = gr; g.fillRect(0, h - 16, w, 16);
  return c;
}
