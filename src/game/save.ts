/** Sauvegarde locale versionnée, avec migrations : on ne casse jamais une ancienne partie. */
import { BUILDINGS, TechId, upgradeCost } from './data';
import { GameState, SAVE_VERSION } from './sim';
import { generate } from './world';

const KEY = 'ages-save';
type Old = GameState & { up?: Record<string, number>; sustained?: number; flame?: number };
export function migrate(s: Old): GameState {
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
  if (s.version < 3) {
    // 0.3 → 0.4-0.6 : bâtisseurs, savoir en arbre, brouillard. Les améliorations du clan deviennent des découvertes.
    const tech: TechId[] = [], up = s.up || {};
    const line = (n: number, ids: TechId[]) => { for (let k = 0; k < Math.min(n, ids.length); k++) tech.push(ids[k]); };
    line(up.path || 0, ['porteurs1', 'porteurs2', 'porteurs3', 'porteurs4']);
    line(up.extract || 0, ['geste1', 'geste2', 'geste3', 'geste4', 'geste5']);
    line(up.craft || 0, ['savoir1', 'savoir2', 'savoir3', 'savoir4']);
    s.tech = tech; s.research = null; s.cut = []; s.units = []; s.scouts = []; s.found = []; s.made = { ...s.produced }; s.used = {};
    // tout ce qui était déjà connu reste visible : le camp et les abords de chaque bâtiment
    const w = generate(s.seed), c = s.buildings.find(b => b.type === 'camp');
    s.reveal = [(c?.x ?? w.camp.x) + 1.5, (c?.y ?? w.camp.y) + 1.5, 22];
    for (const b of s.buildings) if (b.type !== 'camp') s.reveal.push(b.x + 0.5, b.y + 0.5, 6);
    if (s.stage === 2) s.delivered = {}; // l'étape « feu à entretenir » devient le chantier du cercle de pierres
    delete s.up; delete s.sustained; delete s.flame;
    s.hints = { ...s.hints, migrated04: true };
  }
  s.version = SAVE_VERSION;
  s.hints = s.hints || {};
  return s;
}
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return null;
    const s = JSON.parse(raw) as Old;
    if (!s || typeof s.seed !== 'number') return null;
    return migrate(s);
  } catch { return null; }
}
export function save(s: GameState) { s.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein */ } }
export function wipe() { localStorage.removeItem(KEY); }
export function exportSave(s: GameState) { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); }
export function importSave(txt: string): GameState | null { try { const s = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); return typeof s?.seed === 'number' ? migrate(s) : null; } catch { return null; } }
