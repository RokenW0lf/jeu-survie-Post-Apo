/**
 * Cache du sol peint, gardé sur l'appareil (IndexedDB, images PNG) : la carte n'est peinte qu'une fois par partie,
 * les lancements suivants la relisent presque instantanément.
 */
const DB = 'ages-sol', STORE = 'morceaux', VERSION = 'sol19'; // changer VERSION si le dessin du sol change
const ready = new Map<string, ImageBitmap>();
/** Signature de ce qui change le dessin du sol en cours de partie (gisements cachés puis découverts). */
let sig = '';
/** Tout ce qui change le dessin du sol, hors graine : monde, taille, gisements cachés, semis, chapitre du grand ouvrage. */
export const groundSig = (s: { w: { planet?: string; kind?: string; hidden: string[]; gen?: number }; s: { size?: number }; olv: number }) => `${s.w.planet || s.w.kind}${s.s.size || 576}:${s.w.hidden.join(',')}${(s.w.gen || 1) > 1 ? ':g2' : ''}${s.olv ? `:o${s.olv}` : ''}`;
export function setGroundSig(s: string) { sig = s; }
const key = (seed: number, cx: number, cy: number) => `${VERSION}:${seed}:${sig}:${cx},${cy}`;
let dbp: Promise<IDBDatabase | null> | null = null;
function db() {
  if (!dbp) dbp = new Promise(res => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
/** Relit les morceaux déjà peints autour d'un point (au plus `ms` millisecondes d'attente). */
export async function preloadGround(seed: number, chunks: [number, number][], ms = 1500) {
  const job = (async () => {
    const d = await db(); if (!d) return;
    const keys = chunks.map(([cx, cy]) => key(seed, cx, cy));
    const blobs = await Promise.all(keys.map(k => new Promise<Blob | null>(res => {
      try { const q = d.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch { res(null); }
    })));
    await Promise.all(blobs.map(async (b, i) => { if (b) try { ready.set(keys[i], await createImageBitmap(b)); } catch { /* image abîmée : on repeindra */ } }));
  })();
  await Promise.race([job, new Promise(r => setTimeout(r, ms))]);
}
/** Morceau déjà relu (puis oublié : la scène garde sa propre texture). */
export function getChunk(seed: number, cx: number, cy: number) { const k = key(seed, cx, cy), b = ready.get(k); if (b) ready.delete(k); return b || null; }
/** Relit un morceau dans le cache de l'appareil (null s'il n'y est pas). */
export async function fetchChunk(seed: number, cx: number, cy: number): Promise<ImageBitmap | null> {
  const d = await db(); if (!d) return null;
  const blob = await new Promise<Blob | null>(res => {
    try { const q = d.transaction(STORE).objectStore(STORE).get(key(seed, cx, cy)); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch { res(null); }
  });
  if (!blob) return null;
  try { return await createImageBitmap(blob); } catch { return null; }
}
// enregistrement en tâche de fond, un morceau à la fois, quand le jeu a du temps libre
const queue: [string, ImageData][] = [];
let busy = false;
export function putChunk(seed: number, cx: number, cy: number, im: ImageData) {
  if (typeof OffscreenCanvas === 'undefined') return;
  queue.push([key(seed, cx, cy), im]); pump();
}
function pump() {
  if (busy || !queue.length) return; busy = true;
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback || ((f: () => void) => setTimeout(f, 200));
  idle(async () => {
    const [k, im] = queue.shift()!;
    try {
      const c = new OffscreenCanvas(im.width, im.height); c.getContext('2d')!.putImageData(im, 0, 0);
      const blob = await c.convertToBlob({ type: 'image/png' }), d = await db();
      if (d) d.transaction(STORE, 'readwrite').objectStore(STORE).put(blob, k);
    } catch { /* pas grave : on repeindra */ }
    busy = false; pump();
  });
}
/** Efface le sol gardé des autres parties (nouvelle partie). */
export async function clearGroundCache() { const d = await db(); if (d) try { d.transaction(STORE, 'readwrite').objectStore(STORE).clear(); } catch { /* rien */ } }
