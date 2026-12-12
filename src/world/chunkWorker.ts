import { paintChunk } from './render';
import { paintMapTile } from './maptile';
import { planRoute } from './route';

// Calculs lourds hors du fil principal : chunks du monde, tuiles de la grande carte, itinéraires.
type Msg = { t?: 'chunk'; cx: number; cy: number; seed: number }
  | { t: 'map'; lvl: number; tx: number; ty: number; seed: number; key: string }
  | { t: 'route'; sx: number; sy: number; gx: number; gy: number; seed: number; id: number; dig?: boolean };
const post = (m: unknown, tr: Transferable[] = []) => (self as unknown as Worker).postMessage(m, tr);
self.onmessage = (e: MessageEvent<Msg>) => {
  const m = e.data;
  if (m.t === 'map') { const px = paintMapTile(m.lvl, m.tx, m.ty, m.seed); post({ t: 'map', key: m.key, px }, [px.buffer]); return; }
  if (m.t === 'route') { post({ t: 'route', id: m.id, route: planRoute(m.sx, m.sy, m.gx, m.gy, m.seed, !!m.dig) }); return; }
  const d = paintChunk(m.cx, m.cy, m.seed);
  post({ t: 'chunk', cx: m.cx, cy: m.cy, ...d }, [d.pixels.buffer, d.biomes.buffer, d.flags.buffer]);
};
