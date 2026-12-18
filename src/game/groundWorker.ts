// Peintre du sol en tâche de fond : le jeu reste fluide pendant que la carte se dessine.
import { paintGround } from './art';
import { H, nodeAt, richAt, setWorldSize, W, World } from './world';

let w: World | null = null;
self.onmessage = (e: MessageEvent) => {
  if (e.data.world) { w = e.data.world; setWorldSize(e.data.size); return; }
  if (e.data.hidden && w) { w.hidden = e.data.hidden; return; }
  if (!w) return;
  const wo = w, [cx, cy, n] = e.data.chunk as number[];
  const im = paintGround((x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 7 : wo.ground[y * W + x], cx * n, cy * n, n, wo.seed, (x, y) => nodeAt(wo, x, y), (x, y) => richAt(wo, x, y));
  (self as unknown as Worker).postMessage({ cx, cy, size: im.width, buf: im.data.buffer, gen: e.data.gen }, [im.data.buffer]);
};
