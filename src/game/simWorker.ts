/**
 * Fil de calcul : le rattrapage hors ligne tourne ici, sur un autre cœur du processeur, pendant que la page reste
 * fluide (barre d'avancement). Il reçoit une copie de la partie, recrée le monde et la simulation, fait tourner
 * l'usine le temps de l'absence et renvoie la partie à jour avec son bilan.
 */
import { applyWorldChanges, catchUp, GameState, Sim } from './sim';
import { planetWorld } from './planetgen';
import { generate, setWorldSize } from './world';

self.onmessage = (e: MessageEvent<{ state: GameState; seconds: number; budget: number }>) => {
  const { state, seconds, budget } = e.data;
  try {
    setWorldSize(state.size || 576);
    const world = state.wid ? planetWorld(state.wid, state.seed, state.gen || 1) : generate(state.seed, state.worldKind || 'cercle', state.gen || 1);
    applyWorldChanges(state, world);
    const sim = new Sim(state, world);
    const report = catchUp(sim, seconds, budget, f => (self as unknown as Worker).postMessage({ progress: f }));
    (self as unknown as Worker).postMessage({ state: sim.s, report });
  } catch (err) {
    (self as unknown as Worker).postMessage({ error: String(err) });
  }
};
