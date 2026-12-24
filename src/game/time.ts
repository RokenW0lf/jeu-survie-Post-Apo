/**
 * L'âge de l'Impossible : le temps devient une matière. Les Sabliers renversés font des instants ; le clan les dépense pour
 * que toute la vallée vive deux, trois, cinq ou dix fois plus vite (les Sabliers, eux, gardent l'heure vraie). La matière
 * programmable remplace un ingrédient qui manque, et les Germes d'usine améliorent l'usine tout seuls.
 */
import { BuildingId, BUILDINGS, ItemId } from './data';
export interface TimeS { k: number; jk?: boolean; rang?: boolean; et?: boolean; acc: number; saved?: number; jn?: number; gn?: number }
export const SPEEDS = [1, 2, 3, 5, 10];
/** Secondes gagnées avec un instant. */
export const PER = 5;
export const newTime = (): TimeS => ({ k: 1, acc: 0, rang: true, et: true, jk: true });
/** Instants dépensés par seconde vraie, à la vitesse `k`. */
export const timeCost = (k: number, forge: boolean) => (k - 1) / PER / (forge ? 2 : 1);
/** Ce que la matière programmable n'arrive pas à imiter : le temps, les étoiles, et la parole donnée. */
const NO = new Set<ItemId>(['voile', 'antimatiere', 'neutronium', 'coeuretoile', 'cle', 'matnoire', 'filespace', 'pacte', 'matprog', 'instant', 'paradoxe', 'eternite']);
export const jokerOk = (k: ItemId) => !NO.has(k);
/** Machines plus performantes de la même famille et de la même taille, de la meilleure à la moins bonne. */
const cache = new Map<BuildingId, BuildingId[]>();
export function betterThan(t: BuildingId): BuildingId[] {
  let r = cache.get(t); if (r) return r; const d = BUILDINGS[t];
  r = d.family && d.tier ? Object.values(BUILDINGS).filter(o => o.family === d.family && (o.tier || 0) > d.tier! && (o.size || 1) === (d.size || 1) && !o.shape && !d.shape && o.kind === d.kind).sort((a, b) => b.tier! - a.tier!).map(o => o.id) : [];
  cache.set(t, r); return r;
}
