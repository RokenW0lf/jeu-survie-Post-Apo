import { SAVE_VERSION } from '../config';
import type { GameState } from '../game/state';

const KEY = 'survie-post-apo/save';

/** Migrations : chaque entrée transforme une sauvegarde de version n en version n+1. */
const MIGRATIONS: Record<number, (s: any) => any> = {
  1: s => ({ ...s, structures: [], speed: 1 }),
  2: s => ({ ...s, npcs: [], gone: [], lastHour: Math.floor(s.time / 60) }),
  // 0.4 : nouveau monde (relief, rivières, villes). La partie est conservée ; la joueuse et son camp sont replacés sur la terre ferme.
  3: s => ({ ...s, explored: {}, found: [], relocate: true }),
  4: s => ({ ...s, dug: [] }),
  5: s => ({ ...s, cleared: {} }),
  // 0.7 : monde refait (villes espacées et organiques) — on replace la joueuse et on oublie les lieux qui n'existent plus
  6: s => ({ ...s, relocate: true, found: [] }),
  // 0.8 : bâtiments orientés le long des rues — on vérifie que la joueuse n'est pas dans un mur
  7: s => ({ ...s, relocate: true, marks: [], tripDest: null }),
};

export function migrate(raw: any): GameState {
  let s = raw;
  while (s.version < SAVE_VERSION) { s = MIGRATIONS[s.version](s); s.version++; }
  return s as GameState;
}
export function saveLocal(s: GameState) {
  s.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein ou indisponible */ }
}
export function loadLocal(): GameState | null {
  try { const t = localStorage.getItem(KEY); return t ? migrate(JSON.parse(t)) : null; } catch { return null; }
}
export function clearLocal() { try { localStorage.removeItem(KEY); } catch { /* */ } }
export function exportFile(s: GameState) {
  const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sauvegarde-jour${Math.floor(s.time / 1440) + 1}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function importFile(): Promise<GameState> {
  return new Promise((resolve, reject) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      try { const f = inp.files?.[0]; if (!f) return reject(new Error('aucun fichier')); resolve(migrate(JSON.parse(await f.text()))); }
      catch (e) { reject(e); }
    };
    inp.click();
  });
}
