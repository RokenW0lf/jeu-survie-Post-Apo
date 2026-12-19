/**
 * Dessin du brouillard d'une fenêtre de la carte (utilisé par le fil du brouillard, ou sur place en repli).
 * Les nuages sont accrochés au monde (calculés d'après leur case), pas à la fenêtre : ils ne sautent pas quand elle bouge.
 */
type Canvas2D = HTMLCanvasElement | OffscreenCanvas;
const hash01 = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export interface FogCache { small?: Canvas2D; clouds?: Canvas2D; cloudKey?: string }
export function drawFog(out: Canvas2D, make: (w: number, h: number) => Canvas2D, cache: FogCache, seen: Uint8Array, W: number, H: number, S: number, ox: number, oy: number) {
  if (!cache.small || cache.small.width !== W || cache.small.height !== H) cache.small = make(W, H);
  const sg = cache.small.getContext('2d') as CanvasRenderingContext2D, im = sg.createImageData(W, H), d = im.data;
  for (let i = 0; i < W * H; i++) { const o = i * 4; d[o] = 20; d[o + 1] = 23; d[o + 2] = 28; d[o + 3] = seen[i] ? 0 : 255; }
  sg.putImageData(im, 0, 0);
  const g = out.getContext('2d') as CanvasRenderingContext2D;
  g.clearRect(0, 0, W * S, H * S); g.imageSmoothingEnabled = true;
  g.filter = `blur(${Math.max(1, S * 0.9)}px)`; g.drawImage(cache.small as CanvasImageSource, 0, 0, W * S, H * S); g.filter = 'none';
  const key = `${ox},${oy},${W},${S}`;
  if (cache.cloudKey !== key) {
    cache.cloudKey = key; if (!cache.clouds || cache.clouds.width !== W * S) cache.clouds = make(W * S, H * S);
    const cg = cache.clouds.getContext('2d') as CanvasRenderingContext2D; cg.clearRect(0, 0, W * S, H * S);
    const G = 17; // une case de nuage tous les 17 × 17 tuiles du monde
    for (let cy = Math.floor((oy - 20) / G); cy <= Math.floor((oy + H + 20) / G); cy++) for (let cx = Math.floor((ox - 20) / G); cx <= Math.floor((ox + W + 20) / G); cx++) {
      const x = (cx * G + hash01(cx, cy * 7 + 1) * G - ox) * S, y = (cy * G + hash01(cx, cy * 7 + 2) * G - oy) * S, r = (6 + hash01(cx, cy * 7 + 3) * 14) * S;
      const gr = cg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,66,74,0.35)'); gr.addColorStop(1, 'rgba(60,66,74,0)'); cg.fillStyle = gr; cg.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  g.globalCompositeOperation = 'source-atop'; g.drawImage(cache.clouds as CanvasImageSource, 0, 0); g.globalCompositeOperation = 'source-over';
}
