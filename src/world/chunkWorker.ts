import { paintChunk, padded, setSeason } from './render';
import { paintMapTile } from './maptile';
import { planRoute } from './route';

// Calculs lourds hors du fil principal : chunks du monde, tuiles de la grande carte, itinéraires.
type Msg = { t?: 'chunk'; cx: number; cy: number; seed: number; season?: number }
  | { t: 'map'; lvl: number; tx: number; ty: number; seed: number; key: string }
  | { t: 'route'; sx: number; sy: number; gx: number; gy: number; seed: number; id: number; dig?: boolean; boat?: boolean };
const post = (m: unknown, tr: Transferable[] = []) => (self as unknown as Worker).postMessage(m, tr);
self.onmessage = (e: MessageEvent<Msg>) => {
  const m = e.data;
  if (m.t === 'map') { const px = paintMapTile(m.lvl, m.tx, m.ty, m.seed); post({ t: 'map', key: m.key, px }, [px.buffer]); return; }
  if (m.t === 'route') { post({ t: 'route', id: m.id, route: planRoute(m.sx, m.sy, m.gx, m.gy, m.seed, !!m.dig, !!m.boat) }); return; }
  setSeason(m.season || 0);
  const d = paintChunk(m.cx, m.cy, m.seed);
  // l'image est décodée ici (ImageBitmap) : le fil principal n'a plus qu'à l'envoyer à la carte graphique
  if (typeof createImageBitmap === 'function' && typeof ImageData === 'function') {
    createImageBitmap(padded(d.pixels)).then(bmp => {
      post({ t: 'chunk', cx: m.cx, cy: m.cy, season: m.season, ...d, pixels: new Uint8ClampedArray(0), bmp }, [bmp, d.biomes.buffer, d.flags.buffer]);
    }, () => post({ t: 'chunk', cx: m.cx, cy: m.cy, season: m.season, ...d }, [d.pixels.buffer, d.biomes.buffer, d.flags.buffer]));
    return;
  }
  post({ t: 'chunk', cx: m.cx, cy: m.cy, season: m.season, ...d }, [d.pixels.buffer, d.biomes.buffer, d.flags.buffer]);
};
