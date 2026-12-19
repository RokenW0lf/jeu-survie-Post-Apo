/**
 * Fil du brouillard : le voile sur les terres inconnues est dessiné ici (flou + nuages), sur un autre cœur,
 * puis renvoyé à la page comme une image toute prête.
 */
const hash01 = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

let canvas: OffscreenCanvas | null = null, small: OffscreenCanvas | null = null, clouds: OffscreenCanvas | null = null;
self.onmessage = (e: MessageEvent<{ seen: Uint8Array; w: number; h: number; s: number }>) => {
  const { seen, w: W, h: H, s: S } = e.data;
  if (!canvas || canvas.width !== W * S) { canvas = new OffscreenCanvas(W * S, H * S); small = new OffscreenCanvas(W, H); clouds = null; }
  const sg = small!.getContext('2d')!, im = sg.createImageData(W, H), d = im.data;
  for (let i = 0; i < W * H; i++) { const o = i * 4; d[o] = 20; d[o + 1] = 23; d[o + 2] = 28; d[o + 3] = seen[i] ? 0 : 255; }
  sg.putImageData(im, 0, 0);
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, W * S, H * S); g.imageSmoothingEnabled = true;
  g.filter = `blur(${Math.max(1, S * 0.9)}px)`; g.drawImage(small!, 0, 0, W * S, H * S); g.filter = 'none';
  if (!clouds) {
    clouds = new OffscreenCanvas(W * S, H * S); const cg = clouds.getContext('2d')!, n = Math.round(1200 * (W * H) / (576 * 576));
    for (let k = 0; k < n; k++) { const x = hash01(k, 1) * W * S, y = hash01(k, 2) * H * S, r = (6 + hash01(k, 3) * 14) * S; const gr = cg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,66,74,0.35)'); gr.addColorStop(1, 'rgba(60,66,74,0)'); cg.fillStyle = gr; cg.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  g.globalCompositeOperation = 'source-atop'; g.drawImage(clouds, 0, 0); g.globalCompositeOperation = 'source-over';
  const bmp = canvas.transferToImageBitmap();
  (self as unknown as Worker).postMessage(bmp, [bmp]);
};
