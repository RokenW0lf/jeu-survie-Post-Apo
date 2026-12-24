/**
 * Les autres mondes : la station en orbite et cinq planètes. Chacun est une vraie carte (même moteur que la Terre) : on y
 * explore, on y bâtit, on y tend des sentiers. Ce qui change : le relief, les gisements, et UNE règle par monde (`Sim.env`).
 */
import type { Cost, ItemId, TechId } from './data';
export type WorldId = 'orbite' | 'cendre' | 'givre' | 'foudre' | 'verdance' | 'selve';
export type Place = WorldId | 'terre';
export interface WorldDef {
  id: WorldId; name: string; icon: string; tech: TechId; gives: ItemId[]; trip: number; story: string; rule: string; tip: string;
  /** Prix de la fondation (payé sur Terre), et vaisseau qui fait la route. */
  found: Cost; ship: ItemId; sun: number; wind: number; colors: [string, string, string, string]; // sol, sol clair, liquide, gisement
  liquid: string; // nom de ce qui coule (ou ne coule pas)
}
const KIT: Cost = { cargo: 1, beton: 1000, alliagez: 200, robot: 20 };
export const WORLDS: Record<WorldId, WorldDef> = {
  orbite: { id: 'orbite', name: 'La Station', icon: '🛰', tech: 'fusees', gives: ['donnee', 'alliagez', 'cristalpur'], trip: 12, ship: 'fusee', sun: 1, wind: 0, liquid: 'vide',
    story: 'Au-dessus de tout. Le vide est grand, noir, et parfaitement calme. Des cailloux passent, pleins de métal.',
    rule: 'Rien ne refroidit dans le vide : une Forge ou un Four ne va qu\'à 40 %, plus 40 % par Radiateur à 3 cases au plus (jusqu\'à 200 %).',
    tip: 'Pose des Plateformes pour agrandir la station et rejoindre les astéroïdes. Le soleil ne se couche jamais : les grandes voilures donnent toujours tout.',
    found: { fusee: 1, ergol: 40, alu: 800, nanotube: 300, puce: 100 }, colors: ['#5a6274', '#7a8498', '#0a0c18', '#7adcc0'] },
  cendre: { id: 'cendre', name: 'Cendre', icon: '🌋', tech: 'cendre', gives: ['iridium'], trip: 40, ship: 'cargo', sun: 0.5, wind: 0.7, liquid: 'lave',
    story: 'Un monde qui n\'a jamais fini de cuire. Le ciel est rouge, le sol craque, et l\'iridium affleure au bord des coulées.',
    rule: 'À 2 cases de la lave, toute machine fond et s\'arrête. Sous un Bouclier thermique, au contraire, la chaleur aide : les récolteurs y vont deux fois plus vite.',
    tip: 'Les Puits de magma donnent un courant énorme : pose-les contre la lave. L\'eau ne coule pas ici : il faut des Condenseurs.',
    found: KIT, colors: ['#4a3430', '#6a4a40', '#ff7a30', '#c8d0e0'] },
  givre: { id: 'givre', name: 'Givre', icon: '❄', tech: 'givre', gives: ['helium3'], trip: 60, ship: 'cargo', sun: 0.9, wind: 1, liquid: 'crevasse',
    story: 'Une bille blanche où le vent n\'a personne à qui parler. L\'hélium 3 dort sous la glace.',
    rule: 'Tout gèle : une machine ne marche qu\'à 9 cases au plus d\'un Foyer allumé (ou à 12 cases de l\'avant-poste). Un Foyer brûle du deutérium ou du charbon.',
    tip: 'La glace se creuse : elle donne du deutérium, de quoi nourrir les Foyers sans rien faire venir.',
    found: KIT, colors: ['#a8c0d8', '#e0ecf4', '#2a4a78', '#80f0ff'] },
  foudre: { id: 'foudre', name: 'Foudre', icon: '⚡', tech: 'foudremonde', gives: ['eclair', 'orichalque'], trip: 80, ship: 'cargo', sun: 0, wind: 1, liquid: 'abîme',
    story: 'Des îles qui flottent dans un orage vieux de deux milliards d\'années. Personne n\'y dort.',
    rule: 'La foudre tombe sans arrêt : ce qu\'elle touche s\'arrête 25 secondes. Un Paratonnerre protège 8 cases autour de lui, et fait du courant ; deux paratonnerres trop proches se volent les éclairs.',
    tip: 'Relie les îles avec des Plateformes. Pas de soleil ici : tout le courant vient du ciel.',
    found: KIT, colors: ['#3a3a5a', '#54547a', '#14142c', '#fff080'] },
  verdance: { id: 'verdance', name: 'Verdance', icon: '🌿', tech: 'verdance', gives: ['biogel'], trip: 100, ship: 'cargo', sun: 0.8, wind: 0.5, liquid: 'eau turquoise',
    story: 'Tout y pousse, même ce qu\'on pose. Les murs ont des bourgeons au matin.',
    rule: 'Tout est vivant : près d\'une Jardinerie (9 cases), une machine grandit et finit deux fois plus rapide en 10 minutes. Loin d\'elle, les lianes la recouvrent et l\'étouffent, jusqu\'à 30 %.',
    tip: 'On y trouve du bois, des baies et de l\'eau à volonté : c\'est le seul autre monde qui peut nourrir son clan tout seul.',
    found: KIT, colors: ['#3a6a3a', '#5a9a4a', '#2a9aa0', '#ff90d0'] },
  selve: { id: 'selve', name: 'Selve', icon: '🌲', tech: 'selve', gives: ['seve', 'ambre'], trip: 160, ship: 'cargo', sun: 0.7, wind: 0.4, liquid: 'marais acide',
    story: 'Une forêt grande comme un monde. Elle a compté tes pas depuis l\'atterrissage, et elle commence à s\'énerver.',
    rule: 'Tes machines soufflent des spores. Quand le nuage touche un nid, il envoie ses bêtes. Rien n\'est jamais détruit : un bâtiment à bout s\'arrête, et tes villageois le réparent.',
    tip: 'Avant la première foreuse, pose deux Sentinelles et donne-leur de l\'acier. Les Filtres à spores retardent les attaques ; abattre les nids les arrête.',
    found: { cargo: 2, cle: 1, beton: 3000, alliagez: 600, robot: 60 }, colors: ['#3a4a22', '#5a6e30', '#a8b820', '#c8e040'] },
};
/**
 * Le grand péril de chaque monde : il revient, plus fort à chaque fois, annoncé une minute et demie à l'avance. Il arrête ce qui
 * est mal protégé, sans jamais rien détruire. Sa source est loin sur la carte : la dompter l'arrête pour toujours, et l'inverse en bienfait.
 */
export interface PerilDef { name: string; soon: string; now: string; how: string; end: string; color: number }
export const PERILS: Record<WorldId, PerilDef> = {
  orbite: { name: 'La pluie de débris', soon: 'Une pluie de débris approche', now: 'Les débris tombent : ce qu\'ils touchent s\'arrête une demi-minute', how: 'Pose des Gardiens : chacun abat tout ce qui tombe à 9 cases de lui.', end: 'Le ciel est de nouveau calme', color: 0xc0c8d8 },
  cendre: { name: 'L\'éruption', soon: 'Le sol gronde : une éruption se prépare', now: 'Éruption ! La chaleur s\'étend loin de la lave, et la cendre cache le soleil', how: 'Couvre tes machines de Boucliers thermiques, même celles qui semblent loin de la lave.', end: 'La montagne se rendort', color: 0xff6a30 },
  givre: { name: 'Le grand blizzard', soon: 'Le vent se lève : un blizzard arrive', now: 'Blizzard ! Les Foyers chauffent moins loin et brûlent trois fois plus', how: 'Rapproche tes Foyers et remplis leurs réserves avant qu\'il n\'arrive.', end: 'Le blizzard s\'éloigne', color: 0xe8f4ff },
  foudre: { name: 'L\'œil de l\'orage', soon: 'Le ciel se referme : l\'œil de l\'orage vient vers toi', now: 'L\'œil est sur toi ! La foudre tombe sans arrêt, et fait sauter les Paratonnerres', how: 'Double tes Paratonnerres : quand l\'un saute, l\'autre protège encore.', end: 'L\'œil est passé', color: 0xa090ff },
  verdance: { name: 'La Ronce', soon: 'Les feuilles frémissent : la Ronce s\'éveille', now: 'La Ronce avance ! Une seule Jardinerie ne suffit plus à la retenir', how: 'Il faut deux Jardineries autour de chaque machine pour lui tenir tête.', end: 'La Ronce se retire', color: 0xc040a0 },
  selve: { name: 'La colère de Selve', soon: 'Un nid s\'est réveillé', now: 'Selve attaque !', how: 'Garde tes tourelles pourvues en munitions, et abats les nids que ton nuage de spores touche.', end: 'La forêt reprend son souffle', color: 0xa8d030 },
};
export interface PerilState { t: number; on: number; n: number; warned?: 1 }
/** Force du péril (1 à 5) à sa n-ième venue, durée, et temps entre deux. */
export const perilLv = (n: number) => Math.min(5, 1 + Math.floor(n / 2)), perilDur = (n: number) => 60 + 15 * perilLv(n), PERIL_FIRST = 720, PERIL_EVERY = 900, PERIL_WARN = 90;
export const WORLD_IDS = Object.keys(WORLDS) as WorldId[];
export const placeName = (p: Place) => p === 'terre' ? 'La Terre' : WORLDS[p].name;
/** Une route de vaisseaux entre deux mondes : `go` part de `a` vers `b`, `back` revient. Pour chaque ressource, le niveau à tenir à l'arrivée. */
export interface Ship { t: number; back?: 1; load: Cost }
export interface Route { id: number; a: Place; b: Place; ships: number; go: Cost; back: Cost; cv: Ship[] }
/** Ce que la station et ses satellites donnent à tous les mondes. */
export interface Ext { extract: number; craft: number; path: number; research: number; beam: number; wonders: string[] }
export const ALL = 1e9; // « tout ce qui tient »
/** Quais : deux pour tout le monde, six de plus par pas de tir. */
export const DOCKS0 = 2, DOCKS = 6;
export const worldSeed = (home: number, id: WorldId) => (home * 31 + 7919 * (WORLD_IDS.indexOf(id) + 1)) % 999999937;
