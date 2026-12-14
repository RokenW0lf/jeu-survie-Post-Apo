/** Sauvegarde locale versionnée (avec migrations futures : on ne casse jamais une ancienne partie). */
import { GameState, SAVE_VERSION } from './sim';

const KEY = 'ages-save';
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if (!s || typeof s.seed !== 'number') return null;
    // migrations : if (s.version < 2) { … } — aucune pour l'instant
    s.version = SAVE_VERSION;
    s.hints = s.hints || {};
    return s;
  } catch { return null; }
}
export function save(s: GameState) { s.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein */ } }
export function wipe() { localStorage.removeItem(KEY); }
export function exportSave(s: GameState) { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function importSave(txt: string): GameState | null { try { const s = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); return typeof s?.seed === 'number' ? s : null; } catch { return null; } }
