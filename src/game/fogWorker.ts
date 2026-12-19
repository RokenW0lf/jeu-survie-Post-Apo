/**
 * Fil du brouillard : le voile sur les terres inconnues est dessiné ici (flou + nuages), sur un autre cœur,
 * puis renvoyé à la page comme une image toute prête.
 */
import { drawFog, FogCache } from './fogDraw';

let canvas: OffscreenCanvas | null = null;
const cache: FogCache = {};
self.onmessage = (e: MessageEvent<{ seen: Uint8Array; w: number; h: number; s: number; ox: number; oy: number }>) => {
  const { seen, w, h, s, ox, oy } = e.data;
  if (!canvas || canvas.width !== w * s || canvas.height !== h * s) canvas = new OffscreenCanvas(w * s, h * s);
  drawFog(canvas, (a, b) => new OffscreenCanvas(a, b), cache, seen, w, h, s, ox, oy);
  const bmp = canvas.transferToImageBitmap();
  (self as unknown as Worker).postMessage({ bmp, ox, oy }, [bmp]);
};
