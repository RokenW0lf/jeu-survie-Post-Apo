/**
 * La station en orbite (âge de l'espace) : une petite grille où l'on assemble des modules. Leur place compte : un panneau
 * solaire donne plus quand le vide l'entoure, une forge ne va vite que collée à des radiateurs, les laboratoires
 * s'entraident. Tout monte en fusée depuis les pas de tir (ou par l'Ascenseur), et les produits redescendent.
 */
import type { Cost, ItemId, Recipe, TechId } from './data';
export const OW = 11, OH = 7, OCX = 5, OCY = 3;
export type ModId = 'coeur' | 'panneau' | 'soute' | 'radia' | 'forge' | 'labo' | 'four' | 'miroir' | 'oeil';
export interface OMod { t: ModId; x: number; y: number; w: number; paid?: 1; p?: number } // w : secondes de montage qui restent (paid : la matière est là)
export interface Orbit { m: OMod[]; st: Cost; seen?: 1 }
export interface ModDef { id: ModId; name: string; desc: string; cost: Cost; tech: TechId; work: number; uses?: number; recipe?: Recipe; cool?: boolean }
export const MODS: Record<ModId, ModDef> = {
  coeur: { id: 'coeur', name: 'Cœur de la station', desc: 'Le premier module, celui où tout s\'accroche. Donne 10 d\'énergie.', cost: { alu: 200, nanotube: 100, puce: 60 }, tech: 'fusees', work: 20 },
  panneau: { id: 'panneau', name: 'Panneaux solaires', desc: 'Ici le soleil ne se couche pas : 6 d\'énergie, et 2 de plus par côté ouvert sur le vide.', cost: { silicium: 60, alu: 40, supra: 10 }, tech: 'fusees', work: 12 },
  soute: { id: 'soute', name: 'Soute', desc: '+400 de place en orbite pour chaque ressource.', cost: { alu: 80, nanotube: 60 }, tech: 'fusees', work: 12 },
  labo: { id: 'labo', name: 'Laboratoire', desc: 'On y regarde loin (6 d\'énergie) : 1 ordinateur + 1 deutérium → 4 données stellaires. +25 % par laboratoire collé.', cost: { ordi: 20, verre: 80, holo: 10 }, tech: 'fusees', work: 24, uses: 6, recipe: { inputs: { ordi: 1, deuterium: 1 }, output: 'donnee', n: 4, seconds: 6 } },
  radia: { id: 'radia', name: 'Radiateur', desc: 'Rien ne refroidit dans le vide, sauf lui : +40 % de vitesse pour chaque forge ou four collé (1 d\'énergie).', cost: { alu: 60, supra: 20 }, tech: 'apesanteur', work: 10, uses: 1 },
  forge: { id: 'forge', name: 'Forge sans poids', desc: 'Des métaux qui refusent de se mélanger sur terre s\'embrassent ici (10 d\'énergie) : 2 supraconducteurs + 2 orichalques → 3 alliages d\'apesanteur. Collée à rien, elle va à 40 % ; colle-lui des radiateurs.', cost: { nanotube: 200, supra: 60, robot: 6 }, tech: 'apesanteur', work: 30, uses: 10, cool: true, recipe: { inputs: { supra: 2, orichalque: 2 }, output: 'alliagez', n: 3, seconds: 5 } },
  four: { id: 'four', name: 'Four à cristaux parfaits', desc: 'Sans poids, un cristal pousse sans un défaut (14 d\'énergie) : 2 cristaux d\'éther + 1 plaquette → 2 cristaux parfaits. Même chaleur que la forge.', cost: { alliagez: 80, verre: 200, robot: 10 }, tech: 'cristauxp', work: 36, uses: 14, cool: true, recipe: { inputs: { cristal: 2, plaquette: 1 }, output: 'cristalpur', n: 2, seconds: 5 } },
  miroir: { id: 'miroir', name: 'Miroir solaire', desc: 'Il renvoie le soleil vers les Rectennas du sol : 4 000 ⚡, de jour comme de nuit. Il lui faut au moins 2 côtés ouverts sur le vide.', cost: { alliagez: 60, alu: 300, supra: 60 }, tech: 'miroirs', work: 30 },
  oeil: { id: 'oeil', name: 'Œil du ciel', desc: 'Il voit tout d\'en haut (8 d\'énergie) : la carte se dévoile à 200 cases du camp, et toutes les cités perdues apparaissent.', cost: { cristalpur: 60, ordi: 60, verre: 200 }, tech: 'satellites', work: 40, uses: 8 },
};
export const MOD_IDS = Object.keys(MODS) as ModId[];
/** Ce qui redescend tout seul vers le camp. */
export const ORB_OUT: ItemId[] = ['donnee', 'alliagez', 'cristalpur'];
export const modAt = (o: Orbit, x: number, y: number) => o.m.find(m => m.x === x && m.y === y);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Voisins construits d'un module, et côtés ouverts sur le vide. */
export const around = (o: Orbit, x: number, y: number) => { const near: OMod[] = []; let open = 0; for (const [i, j] of N4) { const m = modAt(o, x + i, y + j); if (!m) open++; else if (m.w <= 0) near.push(m); } return { near, open }; };
export const orbRoom = (o: Orbit) => 400 + 400 * o.m.filter(m => m.t === 'soute' && m.w <= 0).length;
/** Énergie donnée et demandée. */
export function orbEnergy(o: Orbit) {
  let give = 0, use = 0;
  for (const m of o.m) { if (m.w > 0) continue; if (m.t === 'coeur') give += 10; if (m.t === 'panneau') give += 6 + 2 * around(o, m.x, m.y).open; use += MODS[m.t].uses || 0; }
  return { give, use, k: use ? Math.min(1, give / use) : 1 };
}
/** Vitesse d'un module (1 = normale). */
export function modK(o: Orbit, m: OMod) {
  const d = MODS[m.t]; if (m.w > 0) return 0; let k = 1; const a = around(o, m.x, m.y);
  if (d.cool) k = Math.min(2, 0.4 + 0.4 * a.near.filter(n => n.t === 'radia').length); if (m.t === 'labo') k = 1 + 0.25 * a.near.filter(n => n.t === 'labo').length;
  return k;
}
/** Courant envoyé au sol par les miroirs. */
export const beamOut = (o?: Orbit) => o ? o.m.filter(m => m.t === 'miroir' && m.w <= 0 && around(o, m.x, m.y).open >= 2).length * 4000 : 0;
/** Peut-on accrocher un module ici ? (contre un module déjà prévu) */
export const canDock = (o: Orbit, x: number, y: number) => x >= 0 && y >= 0 && x < OW && y < OH && !modAt(o, x, y) && N4.some(([i, j]) => modAt(o, x + i, y + j));
/** Ce que la station veut encore recevoir de `k` : les modules prévus, et de quoi nourrir ceux qui fabriquent. */
export function orbWants(o: Orbit, k: ItemId) {
  let n = 0; for (const m of o.m) if (!m.paid) n += MODS[m.t].cost[k] || 0;
  let feed = 0; for (const m of o.m) if (m.w <= 0) feed += (MODS[m.t].recipe?.inputs[k] || 0) * 40; n += Math.min(orbRoom(o) * 0.75, feed);
  return Math.max(0, Math.ceil(n - (o.st[k] || 0)));
}
/** Toutes les ressources que la station attend. */
export const orbOrder = (o: Orbit) => { const ks = new Set<ItemId>(); for (const m of o.m) { if (!m.paid) for (const k in MODS[m.t].cost) ks.add(k as ItemId); if (m.w <= 0) for (const k in MODS[m.t].recipe?.inputs || {}) ks.add(k as ItemId); } return [...ks].filter(k => orbWants(o, k) > 0); };
/** Une demi-seconde (ou plus) de vie en orbite. Renvoie les modules achevés. */
export function tickOrb(o: Orbit, dt: number, made: (k: ItemId, n: number) => void, used: (k: ItemId, n: number) => void): OMod[] {
  const done: OMod[] = [], e = orbEnergy(o).k, room = orbRoom(o);
  for (const m of o.m) {
    if (m.w > 0) {
      if (!m.paid) { const c = MODS[m.t].cost; if ((Object.entries(c) as [ItemId, number][]).every(([k, v]) => (o.st[k] || 0) >= v)) { for (const k in c) { o.st[k as ItemId]! -= c[k as ItemId]!; } m.paid = 1; } else continue; }
      m.w -= dt; if (m.w <= 0) { m.w = 0; done.push(m); } continue;
    }
    const r = MODS[m.t].recipe; if (!r || (o.st[r.output] || 0) >= room) continue;
    if (!(Object.entries(r.inputs) as [ItemId, number][]).every(([k, v]) => (o.st[k] || 0) >= v)) continue;
    m.p = (m.p || 0) + dt * e * modK(o, m) / r.seconds;
    while (m.p >= 1 && (Object.entries(r.inputs) as [ItemId, number][]).every(([k, v]) => (o.st[k] || 0) >= v)) { m.p -= 1; for (const k in r.inputs) { o.st[k as ItemId]! -= r.inputs[k as ItemId]!; used(k as ItemId, r.inputs[k as ItemId]!); } o.st[r.output] = (o.st[r.output] || 0) + r.n; made(r.output, r.n); }
    m.p = Math.min(1, m.p);
  }
  return done;
}
