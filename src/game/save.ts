/** Sauvegarde locale versionnée (avec migrations futures : on ne casse jamais une ancienne partie). */
import { BUILDINGS, upgradeCost } from './data';
import { GameState, SAVE_VERSION } from './sim';

const KEY = 'ages-save';
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if (!s || typeof s.seed !== 'number') return null;
    // migrations
    if (s.version < 2) {
      // 0.1 → 0.2 : la carte a changé (gisements au sol). On rend tout ce qui avait été construit, on garde tout le reste.
      const refund = s.stock as Record<string, number>;
      for (const b of s.buildings) if (b.type !== 'camp') {
        for (const [k, v] of Object.entries(BUILDINGS[b.type].cost)) refund[k] = (refund[k] || 0) + (v || 0);
        for (let l = 1; l < b.level; l++) for (const [k, v] of Object.entries(upgradeCost(b.type, l))) refund[k] = (refund[k] || 0) + (v || 0);
      }
      s.buildings = s.buildings.filter(b => b.type === 'camp');
      s.felled = []; s.up = {}; s.hints = { ...s.hints, migrated02: true };
    }
    s.version = SAVE_VERSION;
    s.hints = s.hints || {};
    return s;
  } catch { return null; }
}
export function save(s: GameState) { s.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein */ } }
export function wipe() { localStorage.removeItem(KEY); }
export function exportSave(s: GameState) { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function importSave(txt: string): GameState | null { try { const s = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); return typeof s?.seed === 'number' ? s : null; } catch { return null; } }
