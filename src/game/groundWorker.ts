// Peintre du sol en tâche de fond : le jeu reste fluide pendant que la carte se dessine.
import { paintGround, setTheme } from './art';
import { planetWorld } from './planetgen';
import { ChunkSrc, generateProc } from './procgen';
import { FlatGrid, H, nodeAt, richAt, setWorldSize, W, World } from './world';

let w: (World & { src?: ChunkSrc }) | null = null;
self.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.world) {
    setWorldSize(m.size);
    const o = m.world;
    // monde infini : ce fil recalcule lui-même les morceaux (même graine, même résultat)
    setTheme(o.planet, m.bloom || 0);
    if (o.planet) w = planetWorld(o.planet, o.seed, o.gen);
    else if (o.infinite) w = generateProc(o.seed, o.gen);
    else w = { ...o, ground: new FlatGrid(o.ground), node: new FlatGrid(o.node), rich: new FlatGrid(o.rich) };
    w!.hidden = o.hidden;
    return;
  }
  if (m.bloom !== undefined && w) { setTheme(w.planet, m.bloom); return; }
  if (m.hidden && w) { w.hidden = m.hidden; return; }
  if (m.setGround && w) { w.ground.set(m.setGround[0], m.setGround[1]); return; } // percée, remblai
  if (!w) return;
  const wo = w, [cx, cy, n] = m.chunk as number[];
  if (m.mods && wo.src) wo.src.applyMods(m.mods); // arbres abattus, etc.
  const im = paintGround((x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 7 : wo.ground.get(y * W + x), cx * n, cy * n, n, wo.seed, (x, y) => nodeAt(wo, x, y), (x, y) => richAt(wo, x, y));
  (self as unknown as Worker).postMessage({ cx, cy, size: im.width, buf: im.data.buffer, gen: m.gen }, [im.data.buffer]);
};
