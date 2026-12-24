/** Avant la 3.0, la station et les colonies étaient de petites grilles : de quoi rendre ce qu'elles avaient coûté. */
import type { Cost } from './data';
export interface OldMod { t: string; x: number; y: number; w: number; paid?: 1 }
export interface OldOrbit { m: OldMod[]; st: Cost }
export interface OldColony { m: OldMod[]; st: Cost; cv: { t: number; load: Cost; back?: 1 }[]; ships: number }
export const OLD_MODS: Record<string, Cost> = {
  coeur: { alu: 200, nanotube: 100, puce: 60 }, panneau: { silicium: 60, alu: 40, supra: 10 }, soute: { alu: 80, nanotube: 60 }, labo: { ordi: 20, verre: 80, holo: 10 }, radia: { alu: 60, supra: 20 },
  forge: { nanotube: 200, supra: 60, robot: 6 }, four: { alliagez: 80, verre: 200, robot: 10 }, miroir: { alliagez: 60, alu: 300, supra: 60 }, oeil: { cristalpur: 60, ordi: 60, verre: 200 },
};
export const OLD_PMODS: Record<string, Cost> = {
  base: { alliagez: 60, androide: 6, beton: 400 }, foreuse: { alliagez: 30, robot: 10, supra: 20 }, source: { alu: 80, supra: 20, puce: 20 }, garde: { orichalque: 60, nanotube: 40, cristalpur: 6 }, soute: { nanotube: 60, alu: 60 }, dome: { verre: 600, alliagez: 80, holo: 60, elixir: 40 },
};
