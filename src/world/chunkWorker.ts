import { paintChunk } from './render';
// Génère les chunks hors du fil principal pour garder le jeu fluide.
self.onmessage = (e: MessageEvent<{ cx: number; cy: number; seed: number }>) => {
  const { cx, cy, seed } = e.data;
  const d = paintChunk(cx, cy, seed);
  (self as unknown as Worker).postMessage({ cx, cy, ...d }, [d.pixels.buffer, d.biomes.buffer]);
};
