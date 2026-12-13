import { CARRY_MAX, SAVE_VERSION } from '../config';
import { ITEMS, ItemId } from './items';
import type { Structure } from './structures';
import type { Npc } from './npc';
import { vnoise } from '../world/noise';

export interface Camp { x: number; y: number; until: number; }
export interface GameState {
  version: number;
  journal?: { t: number; msg: string }[];   // événements marquants (camp, raids, commerce…)
  seed: number;
  name: string;
  time: number;           // minutes de jeu depuis le début (jour 1, 08:00 = 480)
  player: { x: number; y: number; dir: 'down' | 'up' | 'left' | 'right' };
  stats: { health: number; hunger: number; thirst: number; energy: number; sick: number };
  inv: Partial<Record<ItemId, number>>;
  searched: string[];
  camps: Camp[];
  structures: Structure[];
  speed: number;          // 0 pause, 1, 2, 4
  npcs: Npc[];            // survivants rencontrés (errants abordés) et résidents du camp
  gone: string[];         // survivants partis ou morts (ne réapparaissent pas)
  lastHour: number;       // dernière heure simulée pour le camp
  explored: Record<string, string>; // brouillard de la carte (régions encodées)
  found: { id: string; kind: any; name: string; x: number; y: number; n: number }[]; // lieux découverts
  dug: string[];          // cases de haute montagne creusées à la pioche ("x,y")
  cleared: Record<string, number>; // bandes vaincues -> moment de la victoire (elles reviennent après quelques jours)
  prog?: import('./progress').Prog; // compétences, talents, technologies, équipement
  marks?: { id: string; x: number; y: number; name: string }[]; // repères posés sur la carte
  tripDest?: { x: number; y: number; name: string } | null;      // voyage interrompu, à reprendre
  mapNames?: boolean;                                              // afficher les noms des localités
  relocate?: boolean;     // partie venue d'un ancien monde : replacer la joueuse sur la terre ferme
  dead: boolean;
  savedAt: number;
}

export function newGame(seed: number, spawn: { x: number; y: number }): GameState {
  return {
    version: SAVE_VERSION, seed, name: 'Mira', time: 8 * 60,
    player: { x: spawn.x, y: spawn.y, dir: 'down' },
    stats: { health: 100, hunger: 80, thirst: 75, energy: 90, sick: 0 },
    inv: { conserve: 1, eau_sale: 1, chiffon: 1, allumettes: 1 },
    searched: [], camps: [], structures: [], speed: 1, npcs: [], gone: [], lastHour: 8, explored: {}, found: [], dug: [], cleared: {}, dead: false, savedAt: Date.now(),
  };
}

export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export function weight(s: GameState) {
  let w = 0;
  for (const [id, n] of Object.entries(s.inv)) w += ITEMS[id as ItemId].weight * (n || 0);
  return Math.round(w * 10) / 10;
}
/** Poids transportable : chaque compagnon porte 8 kg de plus. */
export const capacity = (s: GameState) => CARRY_MAX + 8 * s.npcs.filter(n => n.follow).length;
export const overloaded = (s: GameState) => weight(s) > capacity(s);
export function add(s: GameState, id: ItemId, n = 1) { s.inv[id] = (s.inv[id] || 0) + n; }
export function take(s: GameState, id: ItemId, n = 1): boolean {
  if ((s.inv[id] || 0) < n) return false;
  s.inv[id]! -= n;
  if (!s.inv[id]) delete s.inv[id];
  return true;
}
export const has = (s: GameState, id: ItemId, n = 1) => (s.inv[id] || 0) >= n;

/** Fait avancer les besoins de `minutes` minutes de jeu. sleeping: récupération d'énergie. */
export interface NeedMods { food: number; energy: number; cold: number; regen: number; }
export function tickNeeds(s: GameState, minutes: number, opts: { sleeping?: boolean; nearFire?: boolean; cold?: boolean; mods?: NeedMods } = {}) {
  const h = minutes / 60, st = s.stats, md = opts.mods || { food: 1, energy: 1, cold: 1, regen: 1 };
  st.hunger = clamp(st.hunger - h * (opts.sleeping ? 1.5 : 3.2) * md.food);
  st.thirst = clamp(st.thirst - h * (opts.sleeping ? 2 : 4.5) * md.food);
  st.energy = clamp(st.energy + h * (opts.sleeping ? (opts.nearFire ? 14 : 9) : -3.2 * md.energy));
  let dmg = 0;
  if (st.hunger <= 0) dmg += 4; if (st.thirst <= 0) dmg += 7; if (st.energy <= 0) dmg += 2;
  if (st.sick > 0) { dmg += 2.5; st.sick = Math.max(0, st.sick - h); }
  if (opts.cold && !opts.nearFire) dmg += md.cold;
  if (dmg > 0) st.health = clamp(st.health - dmg * h);
  else if (st.hunger > 30 && st.thirst > 30) st.health = clamp(st.health + h * (opts.sleeping ? 3 : 1) * md.regen);
  s.time += minutes;
  if (st.health <= 0) s.dead = true;
}

export function clock(s: GameState) {
  const day = Math.floor(s.time / 1440) + 1, m = Math.floor(s.time % 1440);
  return { day, hh: Math.floor(m / 60), mm: m % 60, label: `Jour ${day}  ·  ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
}
/** 0 = plein jour, 1 = nuit noire. */
export function darkness(s: GameState) {
  const m = (s.time % 1440) / 60;
  if (m >= 7 && m <= 18) return 0;
  if (m > 18 && m < 21) return (m - 18) / 3;
  if (m >= 21 || m < 5) return 1;
  return 1 - (m - 5) / 2;
}
export function phase(s: GameState) {
  const m = (s.time % 1440) / 60;
  return m < 5 ? 'Nuit' : m < 7 ? 'Aube' : m < 12 ? 'Matin' : m < 18 ? 'Après-midi' : m < 21 ? 'Crépuscule' : 'Nuit';
}

/** Saisons de 12 jours : printemps, été, automne, hiver. */
export const SEASON_DAYS = 12;
export const SEASONS = ['Printemps', 'Été', 'Automne', 'Hiver'] as const;
export function season(s: GameState) { return Math.floor(s.time / 1440 / SEASON_DAYS) % 4; }
export const winter = (s: GameState) => season(s) === 3;
/** Précipitations : épisodes de quelques heures, déterministes selon la graine ; plus fréquentes en automne, rares en été. */
function precip(s: GameState) {
  const h = s.time / 60, se = season(s);
  return vnoise(h / 7, 3.3, s.seed + 500) > [0.64, 0.74, 0.56, 0.62][se];
}
/** Brouillard du matin (0..1) : fréquent au printemps et à l'automne, se lève vers 10 h. */
export function fog(s: GameState) {
  const day = Math.floor(s.time / 1440), h = (s.time % 1440) / 60, se = season(s);
  if (h < 4 || h > 11) return 0;
  const p = [0.45, 0.2, 0.55, 0.3][se];
  const v = vnoise(day * 1.37, 7.7, s.seed + 610);
  if (v < 1 - p) return 0;
  return Math.max(0, Math.min(1, h < 6 ? (h - 4) / 2 : h > 9 ? (11 - h) / 2 : 1)) * Math.min(1, 0.6 + (v - (1 - p)) / p);
}
/** Pluie (hors hiver). */
export function raining(s: GameState) { return !winter(s) && precip(s); }
/** Neige (l'hiver). */
export function snowing(s: GameState) { return winter(s) && precip(s); }
