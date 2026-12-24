/**
 * La Genèse : plusieurs univers côte à côte, chacun dans sa propre sauvegarde, chacun avec ses lois. On passe de l'un à l'autre
 * sans rien perdre : celui qu'on quitte continue au ralenti, comme pendant une absence. Chaque grand projet achevé dans un univers
 * résonne dans tous les autres (tout y va un peu plus vite).
 */
import type { GameState } from './sim';
export type LawId = 'grasse' | 'vivants' | 'nuit' | 'geants' | 'foule' | 'savoir' | 'presse' | 'legere';
export interface Law { name: string; icon: string; plus: string; minus: string; extract?: number; craft?: number; path?: number; cap?: number; birth?: number; eat?: number; research?: number; house?: number; hero?: number; build?: number; night?: boolean; mana?: number }
export const LAWS: Record<LawId, Law> = {
  grasse: { name: 'Terre grasse', icon: '🌾', plus: 'Les récolteurs rapportent le double.', minus: 'Les greniers contiennent deux fois moins, et les sentiers vont 15 % moins vite.', extract: 1, cap: 0.5, path: -0.15 },
  vivants: { name: 'Chemins vivants', icon: '〰', plus: 'Les sentiers portent deux fois plus vite.', minus: 'Les récolteurs vont 25 % moins vite.', path: 1, extract: -0.25 },
  nuit: { name: 'Nuit sans fin', icon: '🌑', plus: 'Le soleil ne se lève jamais : au frais, les ateliers vont 60 % plus vite, et les lignes donnent deux fois plus de mana.', minus: 'Les panneaux solaires ne donnent presque rien.', craft: 0.6, mana: 2, night: true },
  geants: { name: 'Géants', icon: '🦶', plus: 'Le chef va deux fois plus vite, et les bâtisseurs travaillent trois fois plus vite.', minus: 'Chacun mange pour deux.', hero: 2, build: 2, eat: 2 },
  foule: { name: 'Grand peuple', icon: '👥', plus: 'Deux fois plus de logements, trois fois plus de naissances.', minus: 'Les ateliers vont 20 % moins vite.', house: 2, birth: 3, craft: -0.2 },
  savoir: { name: 'Vieux savoir', icon: '📜', plus: 'Les découvertes coûtent deux fois moins.', minus: 'Les récolteurs et les ateliers vont 15 % moins vite.', research: 1, extract: -0.15, craft: -0.15 },
  presse: { name: 'Temps pressé', icon: '⏩', plus: 'Récolteurs, ateliers et sentiers vont moitié plus vite.', minus: 'Chacun mange deux fois et demie plus.', extract: 0.5, craft: 0.5, path: 0.5, eat: 2.5 },
  legere: { name: 'Main légère', icon: '🪶', plus: 'Les réserves contiennent trois fois plus.', minus: 'Les sentiers vont 20 % moins vite.', cap: 3, path: -0.2 },
};
export const LAW_IDS = Object.keys(LAWS) as LawId[];
export const MAX_UNI = 5, MAX_LAWS = 2, ECHO = 0.05;
/** Une ligne du registre : ce qu'on sait d'un univers sans l'ouvrir. */
export interface Uni { id: number; name: string; laws: LawId[]; seed?: number; done: number; pop: number; t: number; seen: number; echo2?: boolean }
export interface Registry { cur: number; next: number; list: Uni[] }
const RK = 'ages-univers', NAMES = ['Le Premier Feu', 'Le Deuxième Feu', 'Le Troisième Feu', 'Le Quatrième Feu', 'Le Cinquième Feu', 'Le Sixième Feu', 'Le Septième Feu', 'Le Huitième Feu'];
export const uniName = (id: number) => NAMES[id] || `Le ${id + 1}e Feu`;
export function registry(): Registry {
  try { const r = JSON.parse(localStorage.getItem(RK) || 'null'); if (r && Array.isArray(r.list) && r.list.length && r.list.some((u: Uni) => u.id === r.cur)) return r; } catch { /* registre illisible : on repart du premier univers, les sauvegardes restent */ }
  return { cur: 0, next: 1, list: [{ id: 0, name: uniName(0), laws: [], done: 0, pop: 0, t: 0, seen: Date.now() }] };
}
export function putRegistry(r: Registry) { try { localStorage.setItem(RK, JSON.stringify(r)); return true; } catch { return false; } }
/** Clé de la sauvegarde d'un univers (le premier garde la clé d'origine). */
export const saveKey = (id: number) => id ? `ages-save-u${id}` : 'ages-save';
/** L'univers de cette page, fixé à l'ouverture : deux onglets sur deux univers n'écrivent jamais l'un dans l'autre. */
export const MY = registry().cur;
export const curKey = () => saveKey(MY);
export const projectsDone = (s: GameState, stages: number) => s.dev ? 0 : s.project + (s.stage >= stages ? 1 : 0);
/** Ce que les autres univers font résonner dans l'univers `id`. */
export const echoOf = (r: Registry, id: number) => Math.round(r.list.reduce((a, u) => a + (u.id === id ? 0 : u.done * ECHO * (u.echo2 ? 2 : 1)), 0) * 100) / 100;
/** Allumer un univers : une ligne de plus au registre ; il devient l'univers courant, et sa partie se crée au chargement. */
export function lightUniverse(laws: LawId[]): boolean { const r = registry(); if (r.list.length >= MAX_UNI) return false; const id = r.next++; r.list.push({ id, name: uniName(id), laws: laws.slice(0, MAX_LAWS), done: 0, pop: 0, t: 0, seen: Date.now() }); r.cur = id; return putRegistry(r); }
export function goTo(id: number): boolean { const r = registry(); if (!r.list.some(u => u.id === id)) return false; r.cur = id; return putRegistry(r); }
/** Laisser s'éteindre un univers (jamais le premier). */
export function forget(id: number) { const r = registry(); if (!id) return; r.list = r.list.filter(u => u.id !== id); if (r.cur === id) r.cur = 0; localStorage.removeItem(saveKey(id)); putRegistry(r); }
