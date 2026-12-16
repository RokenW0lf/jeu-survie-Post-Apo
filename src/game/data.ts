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

export type BuildingId = 'camp' | 'sentier' | 'sentier2' | 'sentier3' | 'carrefour' | 'croisement' | 'pont' | 'trieur' | 'porte' | 'reserve' | 'grenier' | 'grenier2'
  | 'bucheron' | 'bucheron2' | 'carriere' | 'carriere2' | 'cueilleur' | 'cueilleur2' | 'glaisiere'
  | 'taille' | 'taille2' | 'tresseur' | 'four' | 'cercle';
export type Category = 'recolte' | 'transport' | 'ateliers' | 'clan';
export const CATEGORIES: { id: Category; name: string; icon: string }[] = [
  { id: 'recolte', name: 'Récolte', icon: '🪓' },
  { id: 'transport', name: 'Transport', icon: '👣' },
  { id: 'ateliers', name: 'Ateliers', icon: '⚒' },
  { id: 'clan', name: 'Clan', icon: '⛺' },
];
export interface BuildingDef {
  id: BuildingId; name: string; desc: string; cost: Cost; cat: Category | null;
  kind: 'hub' | 'path' | 'split' | 'junction' | 'bridge' | 'sorter' | 'unloader' | 'store' | 'grenier' | 'extractor' | 'machine' | 'site';
  /** Se règle sur une ressource (sortie du camp, trieur). */
  filter?: boolean;
  /** Passerelle : portée (cases). */
  range?: number;
  /** Extracteur : ressources exploitées, temps (s) par objet pour UNE ressource, rayon et maximum compté (bûcheron). */
  nodes?: NodeId[]; period?: number; radius?: number; maxN?: number;
  recipe?: Recipe;
  size?: number;
  /** Sentier : vitesse (cases par seconde). Grenier : place ajoutée au camp. */
  speed?: number; room?: number;
  /**
   * Famille et rang : une machine plus performante (rang plus haut) se pose PAR-DESSUS l'ancienne de la même famille
   * et la remplace (l'ancienne travaille jusqu'à la fin du chantier, son coût est rendu).
   */
  family: string; tier: number;
  /** Allure du dessin (1 simple, 2 socle de pierre, 3 totem). */
  look: number;
  /** Temps de travail d'un bâtisseur sur le chantier (s). */
  build: number;
  /** Découverte du savoir qui le débloque (aucune = connu dès le début). */
  tech?: TechId;
}
const B = (d: Omit<BuildingDef, 'family' | 'tier' | 'look'> & Partial<Pick<BuildingDef, 'family' | 'tier' | 'look'>>): BuildingDef => ({ family: d.id, tier: 1, look: 1, ...d });
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  camp: B({ id: 'camp', name: 'Camp du clan', desc: 'Tout ce qui arrive ici entre dans les réserves du clan, dans la limite de leur place. Des greniers collés au camp agrandissent les réserves.', cost: {}, cat: null, kind: 'hub', size: 3, build: 0 }),
  sentier: B({ id: 'sentier', name: 'Sentier', desc: 'Les porteurs y font avancer les objets dans le sens de la marche.', cost: { pierre: 1 }, cat: 'transport', kind: 'path', speed: 1.1, family: 'sentier', build: 0.6 }),
  sentier2: B({ id: 'sentier2', name: 'Sentier battu', desc: 'Un sentier tassé et bordé de pierres : les objets y vont presque deux fois plus vite. Se pose par-dessus un sentier.', cost: { pierre: 2 }, cat: 'transport', kind: 'path', speed: 2, family: 'sentier', tier: 2, look: 2, build: 0.8, tech: 'battu' }),
  sentier3: B({ id: 'sentier3', name: 'Chemin de rondins', desc: 'Des rondins posés en travers : le plus rapide des chemins de cet âge. Se pose par-dessus un sentier.', cost: { bois: 2, pierre: 1 }, cat: 'transport', kind: 'path', speed: 3, family: 'sentier', tier: 3, look: 3, build: 1, tech: 'rondins' }),
  carrefour: B({ id: 'carrefour', name: 'Carrefour', desc: 'Répartit ce qui arrive, à tour de rôle, entre les sentiers qui en partent.', cost: { pierre: 4, bois: 2 }, cat: 'transport', kind: 'split', speed: 1.6, build: 1.5, tech: 'chemins' }),
  croisement: B({ id: 'croisement', name: 'Croisement', desc: 'Deux sentiers s\'y croisent sans se mélanger : ce qui arrive d\'un côté ressort tout droit de l\'autre.', cost: { pierre: 6, bois: 2 }, cat: 'transport', kind: 'junction', speed: 2, build: 1.5, tech: 'chemins' }),
  pont: B({ id: 'pont', name: 'Passerelle', desc: 'Passe par-dessus tout ce qui est en dessous : pose une passerelle d\'entrée et une de sortie dans le même sens, jusqu\'à 4 cases plus loin. Les objets franchissent le passage.', cost: { bois: 12, pierre: 6 }, cat: 'transport', kind: 'bridge', range: 4, speed: 2, build: 4, tech: 'ponts' }),
  trieur: B({ id: 'trieur', name: 'Trieur', desc: 'Règle-le sur une ressource : elle continue tout droit, tout le reste part sur les côtés.', cost: { pierre: 8, bois: 6 }, cat: 'transport', kind: 'sorter', filter: true, speed: 1.6, build: 3, tech: 'tri' }),
  porte: B({ id: 'porte', name: 'Sortie du camp', desc: 'Collée au camp (ou à un grenier relié) : sort des réserves la ressource choisie et l\'envoie dans le sens de sa flèche. Pour fabriquer avec ce qui est en stock.', cost: { bois: 10, pierre: 10 }, cat: 'transport', kind: 'unloader', filter: true, speed: 2, build: 4 }),
  reserve: B({ id: 'reserve', name: 'Réserve', desc: 'Un tas de stockage : garde ce qui arrive et le renvoie dans le sens de sa flèche, à son rythme. Sert de tampon.', cost: { bois: 20, pierre: 12 }, cat: 'transport', kind: 'store', build: 6, tech: 'reserves' }),
  grenier: B({ id: 'grenier', name: 'Grenier', desc: 'Collé au camp (ou à un grenier qui le touche) : +250 de place dans les réserves pour chaque ressource. Reçoit aussi les sentiers, comme le camp.', cost: { bois: 40, pierre: 20 }, cat: 'clan', kind: 'grenier', room: 250, family: 'grenier', build: 10, tech: 'grenier' }),
  grenier2: B({ id: 'grenier2', name: 'Grand grenier', desc: 'Un grenier sur pilotis : +700 de place. Se pose par-dessus un grenier.', cost: { bois: 120, pierre: 60, corde: 10 }, cat: 'clan', kind: 'grenier', room: 700, family: 'grenier', tier: 2, look: 2, build: 18, tech: 'grenier2' }),
  bucheron: B({ id: 'bucheron', name: 'Hutte de bûcheron', desc: 'À poser à la lisière d\'un bois : plus il y a d\'arbres autour (jusqu\'à 4), plus elle produit.', cost: { bois: 6 }, cat: 'recolte', kind: 'extractor', nodes: ['arbre'], period: 10, radius: 1, maxN: 4, build: 4 }),
  bucheron2: B({ id: 'bucheron2', name: 'Camp de bûcherons', desc: 'Des haches de silex : abat dans un rayon de 2 cases (jusqu\'à 8 arbres), et plus vite. Se pose par-dessus une hutte de bûcheron.', cost: { bois: 30, outil: 8 }, cat: 'recolte', kind: 'extractor', nodes: ['arbre'], period: 7, radius: 2, maxN: 8, family: 'bucheron', tier: 2, look: 2, build: 9, tech: 'hache' }),
  carriere: B({ id: 'carriere', name: 'Carrière', desc: 'À poser SUR un gisement de pierre ou de silex. Plus le gisement est riche, plus elle produit.', cost: { bois: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['rocher', 'silex'], period: 8, build: 5 }),
  carriere2: B({ id: 'carriere2', name: 'Grande carrière', desc: 'Leviers et pics de silex : presque deux fois plus rapide. Se pose par-dessus une carrière.', cost: { bois: 40, pierre: 20, outil: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['rocher', 'silex'], period: 4.5, family: 'carriere', tier: 2, look: 2, build: 10, tech: 'pic' }),
  cueilleur: B({ id: 'cueilleur', name: 'Abri de cueilleur', desc: 'À poser SUR des buissons de baies ou une prairie de hautes herbes.', cost: { bois: 8 }, cat: 'recolte', kind: 'extractor', nodes: ['buisson', 'herbes'], period: 7, build: 4 }),
  cueilleur2: B({ id: 'cueilleur2', name: 'Grand abri de cueillette', desc: 'Des paniers tressés : deux fois plus de récolte. Se pose par-dessus un abri de cueilleur.', cost: { bois: 30, corde: 8 }, cat: 'recolte', kind: 'extractor', nodes: ['buisson', 'herbes'], period: 3.5, family: 'cueilleur', tier: 2, look: 2, build: 8, tech: 'paniers' }),
  glaisiere: B({ id: 'glaisiere', name: 'Glaisière', desc: 'À poser SUR la glaise, au bord de l\'eau.', cost: { bois: 12, pierre: 6 }, cat: 'recolte', kind: 'extractor', nodes: ['argile'], period: 9, build: 6, tech: 'glaise' }),
  taille: B({ id: 'taille', name: 'Atelier de taille', desc: 'Taille le silex et l\'emmanche : 1 silex + 1 bois → 1 outil.', cost: { bois: 12, pierre: 12 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { silex: 1, bois: 1 }, output: 'outil', n: 1, seconds: 5 }, build: 7, tech: 'silex' }),
  taille2: B({ id: 'taille2', name: 'Atelier du maître tailleur', desc: 'Un maître et ses apprentis : 1 silex + 1 bois → 1 outil, deux fois plus vite. Se pose par-dessus un atelier de taille.', cost: { bois: 40, pierre: 40, outil: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { silex: 1, bois: 1 }, output: 'outil', n: 1, seconds: 2.5 }, family: 'taille', tier: 2, look: 3, build: 14, tech: 'maitre' }),
  tresseur: B({ id: 'tresseur', name: 'Tresseur', desc: 'Tresse les fibres : 3 fibres → 1 corde.', cost: { bois: 16, outil: 4 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { fibres: 3 }, output: 'corde', n: 1, seconds: 4 }, build: 8, tech: 'fibres' }),
  four: B({ id: 'four', name: 'Four à poterie', desc: 'Cuit l\'argile au feu de bois : 2 argile + 1 bois → 1 poterie.', cost: { pierre: 24, argile: 10 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { argile: 2, bois: 1 }, output: 'poterie', n: 1, seconds: 7 }, build: 10, tech: 'four' }),
  cercle: B({ id: 'cercle', name: 'Cercle de pierres', desc: 'Le chantier du grand projet. Il se remplit seulement par des sentiers : amène-lui ce qu\'il demande.', cost: {}, cat: 'clan', kind: 'site', size: 3, build: 0 }),
};
export const BUILD_ORDER: BuildingId[] = ['bucheron', 'bucheron2', 'carriere', 'carriere2', 'cueilleur', 'cueilleur2', 'glaisiere', 'sentier', 'sentier2', 'sentier3', 'porte', 'carrefour', 'croisement', 'trieur', 'pont', 'reserve', 'taille', 'taille2', 'tresseur', 'four', 'grenier', 'grenier2', 'cercle'];
/** Le bâtiment `to` peut-il remplacer `from` sur place ? (même famille, rang différent) */
export const canReplace = (from: BuildingId, to: BuildingId) => from !== to && BUILDINGS[from].family === BUILDINGS[to].family;
export const RESERVE_CAP = 30;  // objets dans une réserve
/**
 * Le camp grandit avec les âges : on l'agrandit en le touchant, quand ses prérequis sont remplis (étape du grand
 * projet, découvertes, ressources). Chaque niveau élargit le territoire (où l'on peut construire et où le chef
 * peut aller), donne de la place dans les réserves et un bâtisseur.
 */
export interface CampLevel { name: string; radius: number; base: number; builders: number; stage: number; tech: TechId[]; cost: Cost; work: number }
export const CAMP_LEVELS: CampLevel[] = [
  { name: 'Campement', radius: 36, base: 150, builders: 0, stage: 0, tech: [], cost: {}, work: 0 },
  { name: 'Hameau', radius: 56, base: 300, builders: 1, stage: 1, tech: ['familles'], cost: { bois: 150, pierre: 100, outil: 20 }, work: 40 },
  { name: 'Village', radius: 80, base: 600, builders: 1, stage: 3, tech: ['grenier', 'fibres'], cost: { bois: 400, pierre: 300, outil: 60, corde: 30 }, work: 90 },
];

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
      deliver: { bois: 80, pierre: 40 }, unlocks: 'Rang 2 du savoir' },
    { title: 'Tailler le foyer', story: 'Les anciens veulent un foyer taillé dans la pierre, avec des outils de silex.',
      deliver: { outil: 40, pierre: 150, silex: 30 }, unlocks: 'Rang 3 du savoir, chantier du Cercle de pierres' },
    { title: 'Lever le cercle de pierres', story: 'Autour du feu, le clan veut un cercle de pierres levées. Pose le chantier (catégorie Clan), puis amène-lui les matériaux PAR DES SENTIERS : on ne remplit pas un tel chantier depuis les réserves.',
      site: { building: 'cercle', need: { pierre: 240, bois: 120, outil: 40, corde: 20 } }, unlocks: 'Rang 4 du savoir, les offrandes' },
    { title: 'Les offrandes', story: 'Pour honorer le feu, le clan prépare des offrandes : poteries, cordes tressées et baies.',
      deliver: { poterie: 40, corde: 40, baies: 200 }, unlocks: 'Rang 5 du savoir, l\'âge du bronze (bientôt)' },
  ],
  done: 'Le Feu sacré brûle au cœur du cercle de pierres. Le clan est prêt pour l\'âge du bronze.',
}];

// ------------------------------------------------------------------------------------------------ savoir du clan
/**
 * Arbre du savoir, en rangs : chaque rang s'ouvre avec une étape du grand projet, et chaque découverte en demande
 * d'autres avant elle. Dans un rang, on choisit l'ordre (une semi-liberté), mais on avance toujours dans le même sens.
 * Chaque découverte débloque une machine (ou un bâtisseur) ; elle coûte des ressources et du temps réel, une à la fois,
 * et avance même quand on ne joue pas.
 */
export type Mult = 'extract' | 'path' | 'craft' | 'research';
export type TechId = 'chemins' | 'silex' | 'familles' | 'reserves' | 'ponts' | 'tri' | 'glaise' | 'fibres' | 'hache'
  | 'battu' | 'four' | 'grenier' | 'pic' | 'familles2' | 'paniers' | 'maitre' | 'grenier2' | 'rondins' | 'familles3';
export type Branch = 'transport' | 'recolte' | 'ateliers' | 'clan';
export interface TechDef { id: TechId; name: string; desc: string; branch: Branch; rank: number; cost: Cost; time: number; req: TechId[]; builders?: number }
const M = 60, HR = 3600;
export const TECHS: TechDef[] = [
  { id: 'chemins', name: 'Partage des chemins', desc: 'Débloque le Carrefour et le Croisement.', branch: 'transport', rank: 1, cost: { bois: 20, pierre: 20 }, time: 60, req: [] },
  { id: 'silex', name: 'Tailler le silex', desc: 'Débloque l\'Atelier de taille (outils).', branch: 'ateliers', rank: 1, cost: { bois: 30, pierre: 30 }, time: 90, req: [] },
  { id: 'familles', name: 'Familles nombreuses', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', rank: 1, cost: { bois: 40, baies: 20 }, time: 2 * M, req: [] },
  { id: 'reserves', name: 'Les réserves', desc: 'Débloque la Réserve (stock tampon).', branch: 'transport', rank: 2, cost: { bois: 60, pierre: 40 }, time: 5 * M, req: ['chemins'] },
  { id: 'ponts', name: 'Passerelles', desc: 'Débloque la Passerelle : un passage par-dessus les autres chemins.', branch: 'transport', rank: 2, cost: { bois: 80, pierre: 40 }, time: 6 * M, req: ['chemins'] },
  { id: 'tri', name: 'Le tri', desc: 'Débloque le Trieur : une ressource tout droit, le reste sur les côtés.', branch: 'transport', rank: 2, cost: { bois: 60, pierre: 60 }, time: 7 * M, req: ['chemins'] },
  { id: 'hache', name: 'Haches de silex', desc: 'Débloque le Camp de bûcherons.', branch: 'recolte', rank: 2, cost: { bois: 80, outil: 10 }, time: 6 * M, req: ['silex'] },
  { id: 'glaise', name: 'La glaise des berges', desc: 'Débloque la Glaisière.', branch: 'ateliers', rank: 2, cost: { bois: 50, pierre: 30 }, time: 4 * M, req: ['silex'] },
  { id: 'fibres', name: 'Tresser les fibres', desc: 'Débloque le Tresseur (corde).', branch: 'ateliers', rank: 2, cost: { bois: 60, outil: 6 }, time: 8 * M, req: ['silex'] },
  { id: 'battu', name: 'Sentier battu', desc: 'Débloque le Sentier battu, presque deux fois plus rapide.', branch: 'transport', rank: 3, cost: { pierre: 150, outil: 10 }, time: 15 * M, req: ['reserves'] },
  { id: 'pic', name: 'Pics et leviers', desc: 'Débloque la Grande carrière.', branch: 'recolte', rank: 3, cost: { bois: 150, outil: 30 }, time: 20 * M, req: ['hache'] },
  { id: 'four', name: 'Cuire l\'argile', desc: 'Débloque le Four à poterie.', branch: 'ateliers', rank: 3, cost: { pierre: 100, argile: 40, outil: 10 }, time: 15 * M, req: ['glaise'] },
  { id: 'grenier', name: 'Greniers', desc: 'Débloque le Grenier : plus de place dans les réserves du camp.', branch: 'clan', rank: 3, cost: { bois: 120, pierre: 60 }, time: 12 * M, req: ['familles'] },
  { id: 'familles2', name: 'Le clan grandit', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', rank: 3, cost: { bois: 150, baies: 80, outil: 10 }, time: 25 * M, req: ['familles'] },
  { id: 'paniers', name: 'Paniers tressés', desc: 'Débloque le Grand abri de cueillette.', branch: 'recolte', rank: 4, cost: { bois: 200, corde: 30 }, time: 45 * M, req: ['pic', 'fibres'] },
  { id: 'maitre', name: 'Maîtres tailleurs', desc: 'Débloque l\'Atelier du maître tailleur.', branch: 'ateliers', rank: 4, cost: { outil: 80, corde: 20, poterie: 5 }, time: HR, req: ['four'] },
  { id: 'grenier2', name: 'Greniers sur pilotis', desc: 'Débloque le Grand grenier.', branch: 'clan', rank: 4, cost: { bois: 400, pierre: 200, corde: 30 }, time: HR, req: ['grenier'] },
  { id: 'rondins', name: 'Chemins de rondins', desc: 'Débloque le Chemin de rondins, le plus rapide de l\'âge.', branch: 'transport', rank: 5, cost: { bois: 600, pierre: 300, corde: 60 }, time: 2 * HR, req: ['battu', 'paniers'] },
  { id: 'familles3', name: 'Un grand clan', desc: 'Un bâtisseur de plus au camp.', branch: 'clan', rank: 5, cost: { bois: 500, baies: 300, poterie: 30 }, time: 3 * HR, req: ['familles2', 'grenier2'] },
];
export const TECH: Record<TechId, TechDef> = Object.fromEntries(TECHS.map(t => [t.id, t])) as Record<TechId, TechDef>;
/** Place de chaque découverte dans l'arbre affiché (son « parent » visuel) ; les autres prérequis sont en pointillés. */
export const TECH_PARENT: Partial<Record<TechId, string>> = {
  chemins: 'b:sentier', silex: 'b:carriere', familles: 'root', hache: 'b:bucheron', paniers: 'b:cueilleur', rondins: 'battu', familles3: 'familles2',
};
export const BRANCHES: { id: Branch; name: string }[] = [
  { id: 'transport', name: 'Transport' }, { id: 'recolte', name: 'Récolte' }, { id: 'ateliers', name: 'Ateliers' }, { id: 'clan', name: 'Clan' },
];
export const RANKS = 5;
/** Un rang du savoir s'ouvre avec l'étape correspondante du grand projet (rang 1 dès le début). */
export const rankOpen = (rank: number, stage: number, project: number) => project > 0 || rank - 1 <= stage;

// ------------------------------------------------------------------------------------------------ le chef du clan
/** Le chef suit la caméra et découvre la carte. Il va plus vite à chaque âge (à pied, puis à cheval, en vélo…). */
export const HERO = [{ age: 'Préhistoire', how: 'à pied', speed: 2.4, sight: 7 }];

// ------------------------------------------------------------------------------------------------ lieux à découvrir
/** Lieux cachés sous le brouillard : ton chef les découvre en explorant ; ils donnent un bonus permanent ou un trésor. */
export type PlaceId = 'grotte' | 'campement' | 'source' | 'bosquet' | 'gue' | 'menhir';
export interface PlaceDef { id: PlaceId; name: string; desc: string; mult?: [Mult, number]; builders?: number; gift?: Cost }
export const PLACES: Record<PlaceId, PlaceDef> = {
  grotte: { id: 'grotte', name: 'Grotte ornée', desc: 'Des peintures d\'animaux couvrent les parois. Les anciens y trouvent l\'inspiration : le savoir avance 30 % plus vite.', mult: ['research', 0.3] },
  campement: { id: 'campement', name: 'Campement abandonné', desc: 'Un ancien campement, avec des réserves oubliées. Ton chef rapporte ce qu\'il peut porter.', gift: { bois: 120, pierre: 80, outil: 15, corde: 10 } },
  source: { id: 'source', name: 'Source chaude', desc: 'Une source fumante. Une famille vient s\'installer au camp : un bâtisseur de plus.', builders: 1 },
  bosquet: { id: 'bosquet', name: 'Bosquet sacré', desc: 'Des arbres immenses. Le clan apprend à mieux récolter : +15 % pour toutes les huttes et carrières.', mult: ['extract', 0.15] },
  gue: { id: 'gue', name: 'Gué des anciens', desc: 'Un passage de pierres plates sur la rivière. Les porteurs connaissent de meilleurs chemins : sentiers +15 %.', mult: ['path', 0.15] },
  menhir: { id: 'menhir', name: 'Pierre des ancêtres', desc: 'Une pierre dressée couverte de signes. Les artisans s\'en inspirent : ateliers +15 %.', mult: ['craft', 0.15] },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
