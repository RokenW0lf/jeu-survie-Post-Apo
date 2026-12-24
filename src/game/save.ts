/** Sauvegarde locale versionnée, avec migrations : on ne casse jamais une ancienne partie, et on ne perd jamais rien. */
import { BUILDINGS, BuildingId, Cost, ItemId, TECH, TechId } from './data';
import { GameState, SAVE_VERSION } from './sim';

import { curKey, MY, echoOf, projectsDone, putRegistry, registry } from './universe';
import { PROJECTS } from './data';

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const addTo = (to: Cost, c: Cost) => { for (const [k, v] of Object.entries(c) as [ItemId, number][]) to[k] = (to[k] || 0) + (v || 0); };

// --- anciennes règles (pour rendre ce qui avait été payé) ---
/** Coût d'amélioration d'un bâtiment du niveau `level` au suivant (versions 0.1 à 0.6). */
function oldUpgradeCost(type: BuildingId, level: number): Cost {
  const base = BUILDINGS[type]?.cost || {}, out: Cost = {};
  for (const [k, v] of Object.entries(base) as [ItemId, number][]) out[k] = Math.ceil(v * (level === 1 ? 2 : 4));
  if (level === 1) out.outil = (out.outil || 0) + 4;
  if (level === 2) { out.outil = (out.outil || 0) + 10; out.corde = (out.corde || 0) + 6; }
  return out;
}
const OLD_CAMP_UP: Cost[] = [{ bois: 60, pierre: 60 }, { bois: 200, pierre: 150, outil: 20 }, { bois: 500, pierre: 400, outil: 60, corde: 30 }, { pierre: 1200, outil: 150, corde: 100, poterie: 80 }];
/** Découvertes de la 0.6 : ce qu'elles deviennent, ou ce qu'elles avaient coûté (rendu). */
const OLD_TECH: Record<string, TechId | Cost> = {
  carrefour: 'chemins', reserve: 'reserves', batisseur1: 'familles', batisseur2: 'familles2', batisseur3: 'familles3', grenier1: 'grenier', grenier2: 'grenier2',
  geste1: { bois: 30, pierre: 20 }, geste2: { bois: 120, outil: 10 }, geste3: { bois: 300, outil: 40, corde: 10 }, geste4: { bois: 600, outil: 80, poterie: 20 }, geste5: { bois: 1500, outil: 200, poterie: 60 },
  porteurs1: { pierre: 40, bois: 20 }, porteurs2: { pierre: 150, outil: 10 }, porteurs3: { pierre: 400, corde: 20 }, porteurs4: { pierre: 900, corde: 60, poterie: 20 },
  savoir1: { bois: 40, outil: 10 }, savoir2: { outil: 50, corde: 20 }, savoir3: { outil: 120, corde: 60, poterie: 30 }, savoir4: { outil: 300, corde: 150, poterie: 100 },
  eclaireurs: { bois: 20, baies: 30 }, marche: { baies: 120, corde: 10 }, eclaireur2: { baies: 300, corde: 40, poterie: 20 },
};

/** Transport : ces bâtiments-là ont toujours un objet porté et son avance (vides par défaut). */
const CARRY = new Set(['path', 'split', 'junction', 'sorter', 'bridge']);
const slim = (b: Any) => { const o: Any = {}; for (const k in b) { const v = b[k]; if (v === undefined || k === 'stall' || k === 'why' || (k === 'level' && v === 1) || ((k === 'prog' || k === 'dir') && v === 0) || (k === 'out' && v === null)) continue; if (k === 'buf') { let any = false; for (const q in v) { any = true; void q; break; } if (!any) continue; } if (k === 'item' && v === null) continue; if (k === 't' && !b.item) continue; o[k] = (k === 't' || k === 'prog' || k === 'h') && typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v; } return o; };
/** Écriture serrée : ce qui vaut sa valeur par défaut n'est pas écrit (deux à trois fois moins de place). */
export function pack(s: Any): string { const w: Any = {}; for (const [k, v] of Object.entries(s.worlds || {})) w[k] = { ...(v as Any), buildings: (v as Any).buildings.map(slim), tech: [] }; return JSON.stringify({ ...s, slim: 1, buildings: s.buildings.map(slim), ...(s.worlds ? { worlds: w } : {}) }); }
/** Remet les valeurs par défaut (sans effet sur une partie déjà complète). */
function fill(s: Any) { for (const b of s.buildings || []) { b.level ??= 1; b.prog ??= 0; b.dir ??= 0; if (b.out === undefined) b.out = null; b.buf ??= {}; if (CARRY.has(BUILDINGS[b.type as BuildingId]?.kind)) { if (b.item === undefined) b.item = null; b.t ??= 0; } } for (const w of Object.values(s.worlds || {})) fill(w as Any); }
export function migrate(s: Any): GameState {
  if (s.slim) { fill(s); delete s.slim; }
  if (s.version < 2) {
    // 0.1 → 0.2 : la carte a changé (gisements au sol). On rend tout ce qui avait été construit, on garde tout le reste.
    for (const b of s.buildings) if (b.type !== 'camp') {
      addTo(s.stock, BUILDINGS[b.type as BuildingId]?.cost || {});
      for (let l = 1; l < b.level; l++) addTo(s.stock, oldUpgradeCost(b.type, l));
    }
    s.buildings = s.buildings.filter((b: Any) => b.type === 'camp');
    s.felled = []; s.up = {}; s.hints = { ...s.hints, migrated02: true };
  }
  if (s.version < 3) {
    // 0.3 → 0.6 : bâtisseurs, savoir, brouillard. Les améliorations du clan devenaient des découvertes.
    const tech: string[] = [], up = s.up || {};
    const line = (n: number, ids: string[]) => { for (let k = 0; k < Math.min(n, ids.length); k++) tech.push(ids[k]); };
    line(up.path || 0, ['porteurs1', 'porteurs2', 'porteurs3', 'porteurs4']);
    line(up.extract || 0, ['geste1', 'geste2', 'geste3', 'geste4', 'geste5']);
    line(up.craft || 0, ['savoir1', 'savoir2', 'savoir3', 'savoir4']);
    s.tech = tech; s.research = null; s.cut = []; s.units = []; s.scouts = []; s.found = []; s.made = { ...s.produced }; s.used = {};
    const c = s.buildings.find((b: Any) => b.type === 'camp');
    s.reveal = [(c?.x ?? 95) + 1.5, (c?.y ?? 95) + 1.5, 22]; // (le camp de l'ancienne carte 192 × 192 était toujours en 95, 95)
    for (const b of s.buildings) if (b.type !== 'camp') s.reveal.push(b.x + 0.5, b.y + 0.5, 6);
    if (s.stage === 2) s.delivered = {};
    delete s.up; delete s.sustained; delete s.flame;
    s.hints = { ...s.hints, migrated04: true };
  }
  if (s.version < 4) {
    // 0.6 → 0.7 : plus d'améliorations par niveau (des machines plus performantes à la place), savoir en rangs,
    // le chef du clan remplace les éclaireurs. Tout ce qui avait été payé pour ce qui disparaît est rendu.
    const refund: Cost = {};
    for (const b of s.buildings) {
      if (b.type === 'camp') { for (let l = 1; l < (b.level || 1); l++) addTo(refund, OLD_CAMP_UP[l - 1] || {}); if (b.job?.k === 'up') addTo(refund, OLD_CAMP_UP[b.level - 1] || {}); }
      else { for (let l = 1; l < (b.level || 1); l++) addTo(refund, oldUpgradeCost(b.type, l)); if (b.job?.k === 'up') addTo(refund, oldUpgradeCost(b.type, b.level)); }
      if (b.job?.k === 'up') delete b.job;
      b.level = 1;
    }
    const tech = new Set<TechId>();
    const grant = (id: TechId) => { if (tech.has(id)) return; tech.add(id); for (const r of TECH[id].req) grant(r); };
    const old: string[] = [...(s.tech || [])];
    if (s.research) old.push('§' + s.research.id); // recherche en cours : rendue
    for (const o of old) {
      const id = o.replace('§', ''), v = OLD_TECH[id];
      if (o.startsWith('§')) { if (typeof v === 'object') addTo(refund, v); else if (TECH[v as TechId]) addTo(refund, TECH[v as TechId].cost); continue; }
      if (typeof v === 'string') grant(v); else if (v) addTo(refund, v);
    }
    // ce qui était déjà débloqué (par le grand projet ou construit) reste disponible
    if (s.stage >= 1) { grant('silex'); grant('glaise'); }
    if (s.stage >= 2) { grant('fibres'); grant('four'); }
    for (const b of s.buildings) { const t = BUILDINGS[b.type as BuildingId]?.tech; if (t) grant(t); }
    s.tech = [...tech]; s.research = null;
    addTo(s.stock, refund);
    const c = s.buildings.find((b: Any) => b.type === 'camp');
    s.hero = { x: (c?.x ?? 95) + 1.5, y: (c?.y ?? 95) + 3.5 };
    delete s.scouts;
    s.hints = { ...s.hints, migrated07: true, refund07: JSON.stringify(refund) };
  }
  if (s.version < 5) {
    // 1.0 → 1.1 : plus de temps d'attente pour le savoir. Une découverte en cours (déjà payée) est terminée tout de suite ;
    // le chef tient maintenant sa vitesse du savoir : ceux qui étaient déjà à l'âge du bronze gardent leur cheval.
    const t: string[] = s.tech || [];
    if (s.research && typeof s.research === 'object' && s.research.id && !t.includes(s.research.id)) t.push(s.research.id);
    if ((s.project || 0) >= 1) for (const id of ['pas1', 'pas2', 'cheval']) if (!t.includes(id)) t.push(id);
    s.tech = t; s.research = null; s.rpaid = {};
  }
  if (s.version < 6) {
    // 1.1 → 1.2 : les bâtisseurs deviennent des villageois (logements, nourriture). Chacun garde le nombre qu'il avait.
    // Les lieux déjà découverts restent acquis (restaurés) ; les nouveaux se découvrent en ruines à restaurer.
    let n = 2; const lvl = (s.buildings.find((b: Any) => b.type === 'camp')?.level || 1);
    n += Math.max(0, lvl - 1);
    for (const t of ['familles', 'familles2', 'familles3', 'familles4']) if ((s.tech || []).includes(t)) n++;
    if ((s.found || []).includes('source')) n++;
    s.pop = { n, eat: 0, hunger: 0, birth: 0 };
    s.restored = [...(s.found || [])]; s.ruins = {};
    s.hints = { ...s.hints, migrated12: true };
  }
  if (s.version < 7) {
    // 1.5 → 1.6 : le monde s'agrandit. L'ancienne vallée (192 × 192) est maintenant au centre d'une carte de 576 × 576 :
    // tout ce qui a des coordonnées glisse de 192 cases. Le fer quitte la vallée (il est au-delà des montagnes),
    // sauf autour des mines déjà posées (on ne perd jamais rien).
    // (les anciennes parties passent au monde « moyen » : 576 × 576)
    const O = 192, OW = 192, NW = 576, sh = (i: number) => (Math.floor(i / OW) + O) * NW + (i % OW) + O;
    s.size = NW;
    for (const b of s.buildings || []) { b.x += O; b.y += O; }
    for (const u of s.units || []) { u.x += O; u.y += O; u.job = null; u.ph = 'home'; }
    if (s.hero) { s.hero.x += O; s.hero.y += O; }
    if (Array.isArray(s.reveal)) for (let k = 0; k + 1 < s.reveal.length; k += 3) { s.reveal[k] += O; s.reveal[k + 1] += O; }
    for (const p of s.plan || []) { p.x += O; p.y += O; }
    s.felled = (s.felled || []).map(sh);
    s.cut = (s.cut || []).map((c: Any) => ({ ...c, i: sh(c.i) }));
    s.legacyIron = true;
    if ((s.project || 0) >= 2) s.cols = ['collines']; // déjà à l'âge du fer : le col du fer est ouvert
    s.hints = { ...s.hints, migrated16: true };
  }
  if (s.version < 8) {
    // 1.11 → 1.12 : viaducs et tunnels deviennent un terrassement (remblai, percée) sous une voie ordinaire ;
    // les gares de chargement déjà en service reçoivent une locomotive et 4 wagons (on ne perd jamais rien)
    const W0 = s.size || 576; s.dug = s.dug || [];
    for (const b of s.buildings || []) {
      if (b.type === 'viaduc' || b.type === 'tunnel') { if (!b.job) s.dug.push(b.y * W0 + b.x, b.type === 'viaduc' ? 16 : 15); b.type = b.job ? (b.type === 'viaduc' ? 'remblai' : 'percee') : 'voieferree'; }
      if (b.type === 'garemarch' && b.st !== 'decharge' && !b.loco) { b.loco = 'loco1'; b.wag = 4; }
    }
    for (const p of s.plan || []) if (p.type === 'viaduc' || p.type === 'tunnel') p.type = p.type === 'viaduc' ? 'remblai' : 'percee';
  }
  if (s.version < 9) {
    // 1.12 → 1.13 : les trains vivent dans des remises ; les gares rendent au camp leur locomotive, leurs wagons et leur
    // chargement (le joueur pose une remise et règle la ligne)
    s.stock = s.stock || {};
    for (const b of s.buildings || []) if (b.type === 'garemarch') {
      if (b.loco) s.stock[b.loco] = (s.stock[b.loco] || 0) + 1;
      if (b.wag) s.stock.wagon = (s.stock.wagon || 0) + b.wag;
      if (b.car) for (const [k, v] of Object.entries(b.car.load || {})) s.stock[k] = (s.stock[k] || 0) + (v as number);
      delete b.loco; delete b.wag; delete b.car; delete b.st;
    }
  }
  s.version = SAVE_VERSION;
  s.hints = s.hints || {};
  return s as GameState;
}
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(curKey()); if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.seed !== 'number') return null;
    const g = migrate(s), r = registry(), u = r.list.find(x => x.id === MY); g.laws = u?.laws || g.laws || []; g.echo = echoOf(r, MY); return g;
  } catch { return null; }
}
/** Écrit la partie de l'univers courant. Faux si l'appareil n'a plus de place (à dire au joueur). */
export function save(s: GameState): boolean {
  s.lastSeen = Date.now(); let ok = true; try { localStorage.setItem(curKey(), pack(s)); } catch { ok = false; }
  const r = registry(), u = r.list.find(x => x.id === MY); if (u && (r.list.length > 1 || s.project >= 18)) { u.done = projectsDone(s, PROJECTS[s.project]?.stages.length || 0); u.pop = s.pop.n; u.t = s.playTime; u.seen = s.lastSeen; u.seed = s.seed; u.echo2 = s.tech.includes('echos'); putRegistry(r); }
  return ok;
}
export function wipe() { localStorage.removeItem(curKey()); }
export function exportSave(s: GameState) { return btoa(unescape(encodeURIComponent(pack(s)))); }
export function importSave(txt: string): GameState | null { try { const s = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); return typeof s?.seed === 'number' ? migrate(s) : null; } catch { return null; } }
