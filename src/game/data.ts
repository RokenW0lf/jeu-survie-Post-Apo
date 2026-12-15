/**
 * Données du jeu : objets, ressources de la carte, bâtiments, recettes, grand projet, arbre du savoir, lieux à découvrir.
 * Âge actuel : la préhistoire, avec son grand projet « Le Feu sacré ».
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

/** Ressources posées sur la carte (inépuisables) : récolte à la main ou par un bâtiment. */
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

export type BuildingId = 'camp' | 'sentier' | 'carrefour' | 'reserve' | 'bucheron' | 'carriere' | 'cueilleur' | 'glaisiere' | 'taille' | 'tresseur' | 'four' | 'cercle';
export type Category = 'recolte' | 'transport' | 'ateliers' | 'clan';
export const CATEGORIES: { id: Category; name: string; icon: string }[] = [
  { id: 'recolte', name: 'Récolte', icon: '🪓' },
  { id: 'transport', name: 'Transport', icon: '👣' },
  { id: 'ateliers', name: 'Ateliers', icon: '⚒' },
  { id: 'clan', name: 'Clan', icon: '⛺' },
];
export interface BuildingDef {
  id: BuildingId; name: string; desc: string; cost: Cost; cat: Category | null;
  kind: 'hub' | 'path' | 'split' | 'store' | 'extractor' | 'machine' | 'site';
  /** Extracteur : ressources exploitées, et temps (s) par objet pour UNE ressource. */
  nodes?: NodeId[]; period?: number;
  recipe?: Recipe;
  size?: number;
  /** Temps de travail d'un bâtisseur sur le chantier (s). */
  build: number;
  /** Débloqué à cette étape du grand projet (0 = dès le début)… */
  unlock: number;
  /** … et/ou par cette découverte du savoir. */
  tech?: TechId;
}
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  camp: { id: 'camp', name: 'Camp du clan', desc: 'Tout ce qui arrive ici entre dans les réserves du clan, dans la limite de leur place.', cost: {}, cat: null, kind: 'hub', size: 3, build: 0, unlock: 99 },
  sentier: { id: 'sentier', name: 'Sentier', desc: 'Les porteurs y font avancer les objets dans le sens de la marche.', cost: { pierre: 1 }, cat: 'transport', kind: 'path', build: 0.6, unlock: 0 },
  carrefour: { id: 'carrefour', name: 'Carrefour', desc: 'Répartit ce qui arrive, à tour de rôle, entre les sentiers qui en partent.', cost: { pierre: 4, bois: 2 }, cat: 'transport', kind: 'split', build: 1.5, unlock: 0, tech: 'carrefour' },
  reserve: { id: 'reserve', name: 'Réserve', desc: 'Un tas de stockage : garde les objets qui arrivent et les renvoie dans le sens de sa flèche, à son rythme. Sert de tampon.', cost: { bois: 20, pierre: 12 }, cat: 'transport', kind: 'store', build: 6, unlock: 0, tech: 'reserve' },
  bucheron: { id: 'bucheron', name: 'Hutte de bûcheron', desc: 'À poser à la lisière d\'un bois : plus il y a d\'arbres autour (jusqu\'à 4), plus elle produit.', cost: { bois: 6 }, cat: 'recolte', kind: 'extractor', nodes: ['arbre'], period: 10, build: 4, unlock: 0 },
  carriere: { id: 'carriere', name: 'Carrière', desc: 'À poser SUR un gisement de pierre ou de silex. Plus le gisement est riche, plus elle produit.', cost: { bois: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['rocher', 'silex'], period: 8, build: 5, unlock: 0 },
  cueilleur: { id: 'cueilleur', name: 'Abri de cueilleur', desc: 'À poser SUR des buissons de baies ou une prairie de hautes herbes.', cost: { bois: 8 }, cat: 'recolte', kind: 'extractor', nodes: ['buisson', 'herbes'], period: 7, build: 4, unlock: 0 },
  glaisiere: { id: 'glaisiere', name: 'Glaisière', desc: 'À poser SUR la glaise, au bord de l\'eau.', cost: { bois: 12, pierre: 6 }, cat: 'recolte', kind: 'extractor', nodes: ['argile'], period: 9, build: 6, unlock: 1 },
  taille: { id: 'taille', name: 'Atelier de taille', desc: 'Taille le silex et l\'emmanche : 1 silex + 1 bois → 1 outil.', cost: { bois: 12, pierre: 12 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { silex: 1, bois: 1 }, output: 'outil', n: 1, seconds: 5 }, build: 7, unlock: 1 },
  tresseur: { id: 'tresseur', name: 'Tresseur', desc: 'Tresse les fibres : 3 fibres → 1 corde.', cost: { bois: 16, outil: 4 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { fibres: 3 }, output: 'corde', n: 1, seconds: 4 }, build: 8, unlock: 2 },
  four: { id: 'four', name: 'Four à poterie', desc: 'Cuit l\'argile au feu de bois : 2 argile + 1 bois → 1 poterie.', cost: { pierre: 24, argile: 10 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { argile: 2, bois: 1 }, output: 'poterie', n: 1, seconds: 7 }, build: 10, unlock: 2 },
  cercle: { id: 'cercle', name: 'Cercle de pierres', desc: 'Le chantier du grand projet. Il se remplit seulement par des sentiers : amène-lui ce qu\'il demande.', cost: {}, cat: 'clan', kind: 'site', size: 3, build: 0, unlock: 2 },
};
export const BUILD_ORDER: BuildingId[] = ['bucheron', 'carriere', 'cueilleur', 'glaisiere', 'sentier', 'carrefour', 'reserve', 'taille', 'tresseur', 'four', 'cercle'];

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
export const RESERVE_CAP = 30;  // objets par niveau de réserve

/**
 * Réserves du camp : place par ressource, qui grandit en agrandissant le camp.
 * Sans place, rien ne s'accumule à l'infini pendant une longue absence : les sentiers se remplissent et attendent.
 */
export const CAMP_CAP = [150, 400, 1000, 2500, 6000];
export const CAMP_MAX = CAMP_CAP.length;
export function campUpCost(level: number): Cost {
  return [
    { bois: 60, pierre: 60 },
    { bois: 200, pierre: 150, outil: 20 },
    { bois: 500, pierre: 400, outil: 60, corde: 30 },
    { pierre: 1200, outil: 150, corde: 100, poterie: 80 },
  ][level - 1] || {};
}
export const campUpWork = (level: number) => 8 + level * 8;

/** Grand projet de l'âge : étapes de livraison au camp, ou chantier à remplir par des sentiers. */
export interface Stage {
  title: string; story: string;
  deliver?: Cost;
  /** Chantier posé sur la carte (un bâtiment « site ») qu'il faut remplir PAR DES SENTIERS. */
  site?: { building: BuildingId; need: Cost };
  unlocks: string;
}
export interface Project { id: string; age: string; name: string; stages: Stage[]; done: string }
export const PROJECTS: Project[] = [{
  id: 'feu', age: 'Préhistoire', name: 'Le Feu sacré',
  stages: [
    { title: 'Rassembler le bois sacré', story: 'Le clan veut un feu qui ne s\'éteint jamais. Il faut d\'abord du bois et des pierres pour le cercle du foyer.',
      deliver: { bois: 80, pierre: 40 }, unlocks: 'Atelier de taille, Glaisière, niveau 2 des bâtiments' },
    { title: 'Tailler le foyer', story: 'Les anciens veulent un foyer taillé dans la pierre, avec des outils de silex.',
      deliver: { outil: 40, pierre: 150, silex: 30 }, unlocks: 'Tresseur, Four à poterie, chantier du Cercle de pierres, niveau 3' },
    { title: 'Lever le cercle de pierres', story: 'Autour du feu, le clan veut un cercle de pierres levées. Pose le chantier (catégorie Clan), puis amène-lui les matériaux PAR DES SENTIERS : on ne remplit pas un tel chantier depuis les réserves.',
      site: { building: 'cercle', need: { pierre: 240, bois: 120, outil: 40, corde: 20 } }, unlocks: 'Les offrandes' },
    { title: 'Les offrandes', story: 'Pour honorer le feu, le clan prépare des offrandes : poteries, cordes tressées et baies.',
      deliver: { poterie: 40, corde: 40, baies: 200 }, unlocks: 'L\'âge du bronze (bientôt)' },
  ],
  done: 'Le Feu sacré brûle au cœur du cercle de pierres. Le clan est prêt pour l\'âge du bronze.',
}];
/** Niveau d'amélioration autorisé selon l'avancée du projet. */
export const levelCap = (stage: number) => stage >= 2 ? 3 : stage >= 1 ? 2 : 1;

// ------------------------------------------------------------------------------------------------ savoir du clan
/**
 * Arbre du savoir : chaque découverte coûte des ressources ET du temps réel (de la minute à plusieurs heures).
 * Une seule recherche à la fois ; elle avance aussi quand on ne joue pas : en revenant, il y a du neuf.
 */
export type Mult = 'extract' | 'path' | 'craft' | 'research';
export type TechId = 'geste1' | 'geste2' | 'geste3' | 'geste4' | 'geste5'
  | 'carrefour' | 'porteurs1' | 'reserve' | 'porteurs2' | 'porteurs3' | 'porteurs4'
  | 'savoir1' | 'savoir2' | 'savoir3' | 'savoir4'
  | 'batisseur1' | 'eclaireurs' | 'grenier1' | 'batisseur2' | 'marche' | 'grenier2' | 'batisseur3' | 'eclaireur2';
export type Branch = 'recolte' | 'transport' | 'ateliers' | 'clan';
export interface TechDef {
  id: TechId; name: string; desc: string; branch: Branch; cost: Cost; time: number; req: TechId[]; stage: number;
  mult?: [Mult, number]; builders?: number; cap?: number; scouts?: number; scoutSpeed?: number;
}
const M = 60, HR = 3600;
export const TECHS: TechDef[] = [
  { id: 'geste1', name: 'Gestes de récolte I', desc: 'Huttes et carrières : +25 %.', branch: 'recolte', cost: { bois: 30, pierre: 20 }, time: 90, req: [], stage: 0, mult: ['extract', 0.25] },
  { id: 'geste2', name: 'Gestes de récolte II', desc: 'Huttes et carrières : +25 %.', branch: 'recolte', cost: { bois: 120, outil: 10 }, time: 10 * M, req: ['geste1'], stage: 1, mult: ['extract', 0.25] },
  { id: 'geste3', name: 'Gestes de récolte III', desc: 'Huttes et carrières : +25 %.', branch: 'recolte', cost: { bois: 300, outil: 40, corde: 10 }, time: 45 * M, req: ['geste2'], stage: 2, mult: ['extract', 0.25] },
  { id: 'geste4', name: 'Gestes de récolte IV', desc: 'Huttes et carrières : +25 %.', branch: 'recolte', cost: { bois: 600, outil: 80, poterie: 20 }, time: 2 * HR, req: ['geste3'], stage: 3, mult: ['extract', 0.25] },
  { id: 'geste5', name: 'Gestes de récolte V', desc: 'Huttes et carrières : +25 %.', branch: 'recolte', cost: { bois: 1500, outil: 200, poterie: 60 }, time: 6 * HR, req: ['geste4'], stage: 4, mult: ['extract', 0.25] },
  { id: 'carrefour', name: 'Carrefours', desc: 'Débloque le Carrefour : un sentier qui se partage.', branch: 'transport', cost: { bois: 20, pierre: 20 }, time: 60, req: [], stage: 0 },
  { id: 'porteurs1', name: 'Porteurs aguerris I', desc: 'Sentiers : +20 % de vitesse.', branch: 'transport', cost: { pierre: 40, bois: 20 }, time: 2 * M, req: [], stage: 0, mult: ['path', 0.2] },
  { id: 'reserve', name: 'Réserves', desc: 'Débloque la Réserve : un tas de stockage qui sert de tampon.', branch: 'transport', cost: { bois: 60, pierre: 40 }, time: 5 * M, req: ['carrefour'], stage: 0 },
  { id: 'porteurs2', name: 'Porteurs aguerris II', desc: 'Sentiers : +20 % de vitesse.', branch: 'transport', cost: { pierre: 150, outil: 10 }, time: 15 * M, req: ['porteurs1'], stage: 1, mult: ['path', 0.2] },
  { id: 'porteurs3', name: 'Porteurs aguerris III', desc: 'Sentiers : +20 % de vitesse.', branch: 'transport', cost: { pierre: 400, corde: 20 }, time: HR, req: ['porteurs2'], stage: 2, mult: ['path', 0.2] },
  { id: 'porteurs4', name: 'Porteurs aguerris IV', desc: 'Sentiers : +20 % de vitesse.', branch: 'transport', cost: { pierre: 900, corde: 60, poterie: 20 }, time: 3 * HR, req: ['porteurs3'], stage: 3, mult: ['path', 0.2] },
  { id: 'savoir1', name: 'Savoir-faire I', desc: 'Ateliers : +25 % de vitesse.', branch: 'ateliers', cost: { bois: 40, outil: 10 }, time: 5 * M, req: [], stage: 1, mult: ['craft', 0.25] },
  { id: 'savoir2', name: 'Savoir-faire II', desc: 'Ateliers : +25 % de vitesse.', branch: 'ateliers', cost: { outil: 50, corde: 20 }, time: 30 * M, req: ['savoir1'], stage: 2, mult: ['craft', 0.25] },
  { id: 'savoir3', name: 'Savoir-faire III', desc: 'Ateliers : +25 % de vitesse.', branch: 'ateliers', cost: { outil: 120, corde: 60, poterie: 30 }, time: 2 * HR, req: ['savoir2'], stage: 3, mult: ['craft', 0.25] },
  { id: 'savoir4', name: 'Savoir-faire IV', desc: 'Ateliers : +25 % de vitesse.', branch: 'ateliers', cost: { outil: 300, corde: 150, poterie: 100 }, time: 6 * HR, req: ['savoir3'], stage: 4, mult: ['craft', 0.25] },
  { id: 'batisseur1', name: 'Bâtisseurs I', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', cost: { bois: 40, baies: 20 }, time: 2 * M, req: [], stage: 0, builders: 1 },
  { id: 'eclaireurs', name: 'Éclaireurs', desc: 'Envoie un éclaireur découvrir la carte (outil Explorer).', branch: 'clan', cost: { bois: 20, baies: 30 }, time: 3 * M, req: [], stage: 0, scouts: 1 },
  { id: 'grenier1', name: 'Greniers I', desc: 'Réserves du camp : +25 % de place.', branch: 'clan', cost: { bois: 100, pierre: 60 }, time: 10 * M, req: ['batisseur1'], stage: 0, cap: 0.25 },
  { id: 'batisseur2', name: 'Bâtisseurs II', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', cost: { bois: 150, baies: 80, outil: 10 }, time: 20 * M, req: ['batisseur1'], stage: 1, builders: 1 },
  { id: 'marche', name: 'Longue marche', desc: 'Éclaireurs et bâtisseurs marchent 50 % plus vite.', branch: 'clan', cost: { baies: 120, corde: 10 }, time: 30 * M, req: ['eclaireurs'], stage: 2, scoutSpeed: 0.5 },
  { id: 'grenier2', name: 'Greniers II', desc: 'Réserves du camp : +25 % de place.', branch: 'clan', cost: { bois: 400, pierre: 300, poterie: 10 }, time: HR, req: ['grenier1'], stage: 2, cap: 0.25 },
  { id: 'batisseur3', name: 'Bâtisseurs III', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', cost: { bois: 400, baies: 200, corde: 30 }, time: 90 * M, req: ['batisseur2'], stage: 2, builders: 1 },
  { id: 'eclaireur2', name: 'Éclaireurs II', desc: 'Un éclaireur de plus.', branch: 'clan', cost: { baies: 300, corde: 40, poterie: 20 }, time: 2 * HR, req: ['marche'], stage: 3, scouts: 1 },
];
export const TECH: Record<TechId, TechDef> = Object.fromEntries(TECHS.map(t => [t.id, t])) as Record<TechId, TechDef>;
export const BRANCHES: { id: Branch; name: string }[] = [
  { id: 'recolte', name: 'Récolte' }, { id: 'transport', name: 'Transport' }, { id: 'ateliers', name: 'Ateliers' }, { id: 'clan', name: 'Clan' },
];

// ------------------------------------------------------------------------------------------------ lieux à découvrir
/** Lieux cachés sous le brouillard : les découvrir avec un éclaireur donne un bonus permanent ou un trésor. */
export type PlaceId = 'grotte' | 'campement' | 'source' | 'bosquet' | 'gue' | 'menhir';
export interface PlaceDef { id: PlaceId; name: string; desc: string; mult?: [Mult, number]; builders?: number; gift?: Cost }
export const PLACES: Record<PlaceId, PlaceDef> = {
  grotte: { id: 'grotte', name: 'Grotte ornée', desc: 'Des peintures d\'animaux couvrent les parois. Les anciens y trouvent l\'inspiration : le savoir avance 30 % plus vite.', mult: ['research', 0.3] },
  campement: { id: 'campement', name: 'Campement abandonné', desc: 'Un ancien campement, avec des réserves oubliées. Ton éclaireur rapporte ce qu\'il peut.', gift: { bois: 120, pierre: 80, outil: 15, corde: 10 } },
  source: { id: 'source', name: 'Source chaude', desc: 'Une source fumante. Une famille vient s\'installer au camp : un bâtisseur de plus.', builders: 1 },
  bosquet: { id: 'bosquet', name: 'Bosquet sacré', desc: 'Des arbres immenses. Le clan apprend à mieux récolter : +15 % pour toutes les huttes et carrières.', mult: ['extract', 0.15] },
  gue: { id: 'gue', name: 'Gué des anciens', desc: 'Un passage de pierres plates sur la rivière. Les porteurs connaissent de meilleurs chemins : sentiers +15 %.', mult: ['path', 0.15] },
  menhir: { id: 'menhir', name: 'Pierre des ancêtres', desc: 'Une pierre dressée couverte de signes. Les artisans s\'en inspirent : ateliers +15 %.', mult: ['craft', 0.15] },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
