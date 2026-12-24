/**
 * Rattrapage hors ligne dans un autre fil (Web Worker), avec repli sur le fil principal si le navigateur ne sait
 * pas faire (ou si le fil plante) : le jeu marche sur tout appareil, un ou plusieurs cœurs. Chaque monde a son fil, tous
 * calculent en même temps ; les vaisseaux des routes font ensuite leurs voyages.
 */
import { applyWorldChanges, catchUp, GameState, Sim } from './sim';
import type { Cosmos } from './cosmos';
import type { Cost } from './data';
import type { Place } from './worlds';

export type Report = { seconds: number; gained: Cost; exact: number };

/** Un seul monde : la partie envoyée au fil ne porte pas les autres. */
function one(sim: Sim, seconds: number, onProgress: (f: number) => void): Promise<{ state: GameState | null; report: Report }> {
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
    w.postMessage({ state: JSON.parse(JSON.stringify({ ...sim.s, worlds: undefined, routes: undefined })), seconds, budget: 6000 });
  });
}
/** Tous les mondes ; rend le bilan de celui qu'on regarde. */
export async function catchUpAsync(c: Cosmos, seconds: number, onProgress: (f: number) => void): Promise<Report> {
  const list = [...c.sims.entries()], prog = list.map(() => 0); let mine: Report = { seconds, gained: {}, exact: 0 };
  const before = { ...c.view.s.produced };
  await Promise.all(list.map(async ([p, sim], k) => {
    const r = await one(sim, seconds, f => { prog[k] = f; onProgress(prog.reduce((a, b) => a + b, 0) / list.length); });
    if (r.state) { if (p === 'terre') { r.state.worlds = c.s.worlds; r.state.routes = c.s.routes; } else c.s.worlds![p]! = r.state; applyWorldChanges(r.state, sim.w); sim.load(r.state); }
    if (sim === c.view) mine = r.report;
  }));
  // les parties viennent d'être remplacées : la Terre reprend ses autres mondes, puis les vaisseaux font leurs voyages
  for (const [p, sim] of c.sims) if (p !== 'terre') c.s.worlds![p] = sim.s; c.link(); c.catchRoutes(seconds);
  for (const k in c.view.s.produced) { const n = (c.view.s.produced[k as keyof Cost] || 0) - (before[k as keyof Cost] || 0); if (n > 0) mine.gained[k as keyof Cost] = n; }
  return mine;
}
