/**
 * Grands défis facultatifs : de vrais objectifs au long cours, sans limite de temps ni ordre imposé. Chacun rend tous les
 * ateliers 2 % plus rapides pour toujours, et leur nombre débloque des monuments à poser où l'on veut (voir `chal` dans data.ts).
 */
import { BUILDINGS, PLACES, CITY_IDS, FAR_ITEMS, ITEM_ORDER, PLACE_IDS, PROJECTS, TECHS } from './data';
import type { Sim } from './sim';

export interface Challenge { id: string; name: string; icon: string; desc: string; target: number; val: (s: Sim) => number }
const count = (sim: Sim, f: (t: string, kind: string) => boolean) => { let n = 0; for (const b of sim.s.buildings) if (b.job?.k !== 'build' && f(b.type, BUILDINGS[b.type].kind)) n++; return n; };
/** Les autres mondes de la partie (la Terre les porte). */
const off = (s: Sim) => Object.values(s.s.worlds || {});
const PAID = TECHS.filter(t => Object.keys(t.cost).length).length;
export const CHALLENGES: Challenge[] = [
  { id: 'vestiges', name: 'Gardien des anciens', icon: '🗿', desc: 'Restaurer tous les vestiges.', target: PLACE_IDS.length, val: s => s.s.restored.filter(p => PLACE_IDS.includes(p)).length },
  { id: 'cites', name: 'Le peuple des peuples', icon: '🌟', desc: 'Restaurer une cité perdue, loin au-delà de la vallée.', target: 1, val: s => s.s.restored.filter(p => (CITY_IDS as string[]).includes(p)).length },
  { id: 'loin', name: 'Au bout du monde', icon: '🧭', desc: 'Mener ton chef à 190 cases du camp.', target: 190, val: s => Math.floor(s.s.far || 0) },
  { id: 'pain', name: 'Le grenier du monde', icon: '🍞', desc: 'Cuire 50 000 pains.', target: 50000, val: s => s.s.made.pain || 0 },
  { id: 'acier', name: 'Le peuple de l\'acier', icon: '⚙️', desc: 'Produire 50 000 aciers.', target: 50000, val: s => s.s.made.acier || 0 },
  { id: 'peuple', name: 'Mille foyers', icon: '👥', desc: 'Réunir 1 000 villageois.', target: 1000, val: s => s.s.pop.n },
  { id: 'cite', name: 'Une usine sans fin', icon: '🏗️', desc: 'Avoir 3 000 bâtiments debout (sentiers compris).', target: 3000, val: s => count(s, () => true) },
  { id: 'livres', name: 'La grande bibliothèque', icon: '📚', desc: 'Imprimer 20 000 livres.', target: 20000, val: s => s.s.made.livre || 0 },
  { id: 'rails', name: 'D\'un horizon à l\'autre', icon: '🛤️', desc: 'Poser 400 cases de voie ferrée.', target: 400, val: s => count(s, (_, k) => k === 'rail') },
  { id: 'trains', name: 'Chef de gare', icon: '🚂', desc: 'Avoir 12 trains en service.', target: 12, val: s => (s.s.trains || []).length },
  { id: 'terre', name: 'Déplacer les montagnes', icon: '⛰️', desc: 'Achever 150 percées et remblais.', target: 150, val: s => (s.s.dug || []).length / 2 },
  { id: 'lumiere', name: 'La nuit n\'existe plus', icon: '💡', desc: 'Avoir 60 lampadaires allumés.', target: 60, val: s => s.lamps() },
  { id: 'courant', name: 'Fée Électricité', icon: '⚡', desc: 'Donner 1 000 ⚡ dans un même réseau.', target: 1000, val: s => Math.floor(s.bestNet()) },
  { id: 'savoir', name: 'L\'encyclopédie', icon: '🎓', desc: 'Faire toutes les découvertes.', target: PAID, val: s => TECHS.filter(t => Object.keys(t.cost).length && s.has(t.id)).length },
  { id: 'tout', name: 'Le cabinet de curiosités', icon: '🏺', desc: 'Fabriquer ou récolter au moins une fois chaque ressource (sans compter celles des terres lointaines).', target: ITEM_ORDER.length - FAR_ITEMS.length, val: s => ITEM_ORDER.filter(k => (s.s.made[k] || 0) > 0).length },
  { id: 'mondes', name: 'Six ciels', icon: '🪐', desc: 'Avoir un avant-poste sur la station et les cinq planètes.', target: 6, val: s => off(s).length },
  { id: 'savants', name: 'Le savoir des autres', icon: '📡', desc: 'Faire 60 découvertes sur les autres mondes.', target: 60, val: s => off(s).reduce((n, w) => n + (w.lt?.length || 0), 0) },
  { id: 'sources', name: 'Celui qui apaise', icon: '🕊️', desc: 'Dompter la source du péril de quatre mondes.', target: 4, val: s => off(s).reduce((n, w) => n + w.restored.filter(p => PLACES[p].source).length, 0) },
  { id: 'nids', name: 'Le forestier', icon: '🌵', desc: 'Abattre 40 nids sur Selve.', target: 40, val: s => s.s.worlds?.selve?.sv?.felled || 0 },
  { id: 'coeur', name: 'La paix de Selve', icon: '🌲', desc: 'Parler au Cœur de Selve.', target: 1, val: s => s.s.worlds?.selve?.restored.includes('coeurselve') ? 1 : 0 },
  { id: 'ouvrages', name: 'Six mondes apprivoisés', icon: '🌈', desc: 'Achever les trente chapitres des grands ouvrages.', target: 30, val: s => off(s).reduce((n, w) => n + (w.ouv?.lv || 0), 0) },
  { id: 'merveilles', name: 'Les merveilles du monde', icon: '🏛️', desc: 'Achever tous les grands projets.', target: PROJECTS.length, val: s => s.s.project + (s.projectDone ? 1 : 0) },
];
