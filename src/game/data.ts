/**
 * Données du jeu : objets, ressources de la carte, bâtiments, recettes et grands projets.
 * Prototype : l'âge de la préhistoire, avec son grand projet « Le Feu sacré ».
 */

export type ItemId = 'bois' | 'pierre' | 'silex' | 'baies' | 'fibres' | 'argile' | 'outil' | 'corde' | 'poterie';
export interface ItemDef { id: ItemId; name: string; color: string }
export const ITEMS: Record<ItemId, ItemDef> = {
  bois: { id: 'bois', name: 'Bois', color: '#8a6440' },
  pierre: { id: 'pierre', name: 'Pierre', color: '#8a8478' },
  silex: { id: 'silex', name: 'Silex', color: '#5a6470' },
  baies: { id: 'baies', name: 'Baies', color: '#8a2e4a' },
  fibres: { id: 'fibres', name: 'Fibres', color: '#9aa050' },
  argile: { id: 'argile', name: 'Argile', color: '#b06a44' },
  outil: { id: 'outil', name: 'Outil de silex', color: '#6a7480' },
  corde: { id: 'corde', name: 'Corde', color: '#b8a070' },
  poterie: { id: 'poterie', name: 'Poterie', color: '#c07a50' },
};
export const ITEM_ORDER: ItemId[] = ['bois', 'pierre', 'silex', 'baies', 'fibres', 'argile', 'outil', 'corde', 'poterie'];

/** Ressources posées sur la carte (inépuisables) : récolte à la main ou par un bâtiment voisin. */
export type NodeId = 'arbre' | 'rocher' | 'silex' | 'buisson' | 'herbes' | 'argile';
export const NODES: Record<NodeId, { name: string; gives: ItemId }> = {
  arbre: { name: 'Arbre', gives: 'bois' },
  rocher: { name: 'Rocher', gives: 'pierre' },
  silex: { name: 'Affleurement de silex', gives: 'silex' },
  buisson: { name: 'Buisson de baies', gives: 'baies' },
  herbes: { name: 'Hautes herbes', gives: 'fibres' },
  argile: { name: 'Glaise', gives: 'argile' },
};

export type Cost = Partial<Record<ItemId, number>>;
export interface Recipe { inputs: Cost; output: ItemId; n: number; seconds: number }

export type BuildingId = 'camp' | 'sentier' | 'bucheron' | 'carriere' | 'cueilleur' | 'glaisiere' | 'taille' | 'tresseur' | 'four';
export interface BuildingDef {
  id: BuildingId; name: string; desc: string; cost: Cost;
  kind: 'hub' | 'path' | 'extractor' | 'machine';
  /** Extracteur : ressources voisines exploitées, et temps (s) par objet pour UNE ressource voisine. */
  nodes?: NodeId[]; period?: number;
  recipe?: Recipe;
  size?: number;
  /** Étape du grand projet qui débloque ce bâtiment (0 = dès le début). */
  unlock: number;
}
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  camp: { id: 'camp', name: 'Camp du clan', desc: 'Tout ce qui arrive ici entre dans les réserves du clan.', cost: {}, kind: 'hub', size: 3, unlock: 99 },
  sentier: { id: 'sentier', name: 'Sentier', desc: 'Les porteurs y font avancer les objets dans le sens de la flèche.', cost: { pierre: 1 }, kind: 'path', unlock: 0 },
  bucheron: { id: 'bucheron', name: 'Hutte de bûcheron', desc: 'À poser à la lisière d\'un bois : plus il y a d\'arbres autour (jusqu\'à 4), plus elle produit.', cost: { bois: 6 }, kind: 'extractor', nodes: ['arbre'], period: 10, unlock: 0 },
  carriere: { id: 'carriere', name: 'Carrière', desc: 'À poser SUR un gisement de pierre ou de silex. Plus le gisement est riche, plus elle produit.', cost: { bois: 10 }, kind: 'extractor', nodes: ['rocher', 'silex'], period: 8, unlock: 0 },
  cueilleur: { id: 'cueilleur', name: 'Abri de cueilleur', desc: 'À poser SUR des buissons de baies ou une prairie de hautes herbes.', cost: { bois: 8 }, kind: 'extractor', nodes: ['buisson', 'herbes'], period: 7, unlock: 0 },
  glaisiere: { id: 'glaisiere', name: 'Glaisière', desc: 'À poser SUR la glaise, au bord de l\'eau.', cost: { bois: 12, pierre: 6 }, kind: 'extractor', nodes: ['argile'], period: 9, unlock: 1 },
  taille: { id: 'taille', name: 'Atelier de taille', desc: 'Taille le silex et l\'emmanche : 1 silex + 1 bois → 1 outil.', cost: { bois: 12, pierre: 12 }, kind: 'machine', recipe: { inputs: { silex: 1, bois: 1 }, output: 'outil', n: 1, seconds: 5 }, unlock: 1 },
  tresseur: { id: 'tresseur', name: 'Tresseur', desc: 'Tresse les fibres : 3 fibres → 1 corde.', cost: { bois: 16, outil: 4 }, kind: 'machine', recipe: { inputs: { fibres: 3 }, output: 'corde', n: 1, seconds: 4 }, unlock: 2 },
  four: { id: 'four', name: 'Four à poterie', desc: 'Cuit l\'argile au feu de bois : 2 argile + 1 bois → 1 poterie.', cost: { pierre: 24, argile: 10 }, kind: 'machine', recipe: { inputs: { argile: 2, bois: 1 }, output: 'poterie', n: 1, seconds: 7 }, unlock: 2 },
};
export const BUILD_ORDER: BuildingId[] = ['sentier', 'bucheron', 'carriere', 'cueilleur', 'glaisiere', 'taille', 'tresseur', 'four'];

/** Améliorations sur place : niveau max par âge, vitesse ×1,6 par niveau. Rien n'est jamais retiré. */
export const MAX_LEVEL = 3;
export const SPEED_PER_LEVEL = 1.6;
export function upgradeCost(b: BuildingId, level: number): Cost {
  const base = BUILDINGS[b].cost, out: Cost = {};
  for (const [k, v] of Object.entries(base) as [ItemId, number][]) out[k] = Math.ceil(v * (level === 1 ? 2 : 4));
  if (level === 1) out.outil = (out.outil || 0) + 4;
  if (level === 2) { out.outil = (out.outil || 0) + 10; out.corde = (out.corde || 0) + 6; }
  return out;
}
export const speedOf = (level: number) => Math.pow(SPEED_PER_LEVEL, level - 1);
export const PATH_SPEED = 1.1; // tuiles par seconde

/** Grand projet de l'âge : étapes de livraison, ou de feu à entretenir dans la durée. */
export interface Stage {
  title: string; story: string;
  deliver?: Cost;
  /** Consommation continue : `item` par minute, pendant `minutes` minutes cumulées. */
  sustain?: { item: ItemId; perMin: number; minutes: number };
  unlocks: string;
}
export interface Project { id: string; age: string; name: string; stages: Stage[]; done: string }
export const PROJECTS: Project[] = [{
  id: 'feu', age: 'Préhistoire', name: 'Le Feu sacré',
  stages: [
    { title: 'Rassembler le bois sacré', story: 'Le clan veut un feu qui ne s\'éteint jamais. Il faut d\'abord du bois et des pierres pour le cercle du foyer.',
      deliver: { bois: 80, pierre: 40 }, unlocks: 'Atelier de taille, Glaisière, niveau 2 des bâtiments' },
    { title: 'Tailler le foyer', story: 'Les anciens veulent un foyer taillé dans la pierre, avec des outils de silex.',
      deliver: { outil: 40, pierre: 150, silex: 30 }, unlocks: 'Tresseur, Four à poterie, niveau 3 des bâtiments' },
    { title: 'Le feu ne doit jamais s\'éteindre', story: 'Le feu est allumé. Il doit brûler une heure entière sans faiblir : apporte du bois en continu au camp.',
      sustain: { item: 'bois', perMin: 6, minutes: 60 }, unlocks: 'Les offrandes' },
    { title: 'Les offrandes', story: 'Pour honorer le feu, le clan prépare des offrandes : poteries, cordes tressées et baies.',
      deliver: { poterie: 40, corde: 40, baies: 200 }, unlocks: 'L\'âge du bronze (bientôt)' },
  ],
  done: 'Le Feu sacré brûle au cœur du camp. Le clan est prêt pour l\'âge du bronze.',
}];
/**
 * Améliorations du clan (façon Shapez) : permanentes, sans fin, de plus en plus chères.
 * Elles accélèrent toute l'usine d'un coup et servent de grand puits à ressources sur la durée.
 */
export type UpgradeId = 'path' | 'extract' | 'craft';
export interface UpgradeDef { id: UpgradeId; name: string; desc: string; per: number; unlock: number; cost: (n: number) => Cost }
const g = (b: number, n: number) => Math.round(b * Math.pow(1.75, n));
export const UPGRADES: UpgradeDef[] = [
  { id: 'path', name: 'Porteurs aguerris', desc: 'Les objets avancent plus vite sur tous les sentiers.', per: 0.2, unlock: 0,
    cost: n => n < 2 ? { pierre: g(25, n), bois: g(25, n) } : { pierre: g(25, n), outil: g(6, n - 2), ...(n >= 4 ? { corde: g(5, n - 4) } : {}) } },
  { id: 'extract', name: 'Gestes de récolte', desc: 'Toutes les huttes et carrières produisent plus.', per: 0.25, unlock: 1,
    cost: n => ({ bois: g(40, n), outil: g(6, n), ...(n >= 2 ? { poterie: g(4, n - 2) } : {}) }) },
  { id: 'craft', name: 'Savoir-faire', desc: 'Tous les ateliers travaillent plus vite.', per: 0.25, unlock: 2,
    cost: n => ({ outil: g(12, n), corde: g(6, n), ...(n >= 1 ? { poterie: g(5, n - 1) } : {}) }) },
];
/** Niveau d'amélioration autorisé selon l'avancée du projet. */
export const levelCap = (stage: number) => stage >= 2 ? 3 : stage >= 1 ? 2 : 1;
