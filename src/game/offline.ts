/**
 * Rattrapage hors ligne dans un autre fil (Web Worker), avec repli sur le fil principal si le navigateur ne sait
 * pas faire (ou si le fil plante) : le jeu marche sur tout appareil, un ou plusieurs cœurs.
 */
import { catchUp, GameState, Sim } from './sim';
import type { Cost } from './data';

export type Report = { seconds: number; gained: Cost; exact: number };

export function catchUpAsync(sim: Sim, seconds: number, onProgress: (f: number) => void): Promise<{ state: GameState | null; report: Report }> {
  return new Promise(res => {
    const local = () => res({ state: null, report: catchUp(sim, seconds, 1500) }); // sur place : on garde la page réactive (1,5 s au plus)
    if (typeof Worker === 'undefined') return local();
    let w: Worker;
    try { w = new Worker(new URL('./simWorker.ts', import.meta.url), { type: 'module' }); } catch { return local(); }
    const done = (r: { state: GameState | null; report: Report }) => { w.terminate(); res(r); };
    w.onmessage = (e: MessageEvent) => {
      const d = e.data;
      if (d.progress !== undefined) onProgress(d.progress);
      else if (d.error) { console.warn('rattrapage : repli sur le fil principal', d.error); w.terminate(); local(); }
      else done({ state: d.state, report: d.report });
    };
    w.onerror = () => { w.terminate(); local(); };
    // hors du fil principal, on peut se permettre un calcul exact plus long (6 s)
    w.postMessage({ state: JSON.parse(JSON.stringify(sim.s)), seconds, budget: 6000 });
  });
}
