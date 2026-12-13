export type ItemId = 'conserve' | 'biscuits' | 'baies' | 'eau_sale' | 'eau_propre' | 'chiffon' | 'bandage' | 'medicaments' | 'bois' | 'pierre'
  | 'ferraille' | 'notes' | 'patate' | 'patate_cuite' | 'tisane' | 'manteau' | 'armure_cuir' | 'pioche' | 'viande_crue' | 'viande_cuite' | 'peau' | 'baton' | 'hache' | 'fusil' | 'munitions' | 'couteau_pierre' | 'couteau' | 'allumettes' | 'casserole' | 'lampe' | 'piles' | 'vodka' | 'poisson' | 'poisson_grille' | 'canne' | 'barque';

export interface ItemDef {
  id: ItemId; name: string; weight: number; cat: 'vivres' | 'soins' | 'materiaux' | 'outils';
  icon: string[]; pal: Record<string, string>;
  use?: { hunger?: number; thirst?: number; health?: number; energy?: number; sickChance?: number; cure?: boolean; verb: string };
  wear?: boolean;   // vêtement ou armure qu'on peut porter
  desc: string;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  conserve: { id: 'conserve', name: 'Boîte de conserve', weight: 0.4, cat: 'vivres', desc: 'Ragoût de bœuf, date dépassée depuis longtemps.',
    icon: ['..mmmm..', '.mMMMMm.', '.mllllm.', '.mRRRRm.', '.mRYYRm.', '.mRRRRm.', '.mllllm.', '..mmmm..'], pal: { m: '#4a4a4a', M: '#a0a0a0', l: '#7a7a7a', R: '#8a3a2a', Y: '#c8a040' },
    use: { hunger: 35, verb: 'Manger' } },
  biscuits: { id: 'biscuits', name: 'Biscuits secs', weight: 0.2, cat: 'vivres', desc: 'Rations militaires, durs comme la pierre.',
    icon: ['........', '.bbbbbb.', '.bBbbBb.', '.bbbbbb.', '.bBbbBb.', '.bbbbbb.', '........', '........'], pal: { b: '#b08a50', B: '#7a5a30' },
    use: { hunger: 20, thirst: -5, verb: 'Manger' } },
  baies: { id: 'baies', name: 'Baies sauvages', weight: 0.1, cat: 'vivres', desc: 'Myrtilles et airelles cueillies en forêt.',
    icon: ['........', '...g....', '..g.g...', '.BB.BB..', '.BbBBb..', '..BB.BB.', '....BbB.', '........'], pal: { g: '#4a6a2a', B: '#3a3a7a', b: '#6a6ab0' },
    use: { hunger: 8, thirst: 5, verb: 'Manger' } },
  eau_sale: { id: 'eau_sale', name: 'Eau non traitée', weight: 0.5, cat: 'vivres', desc: 'Peut rendre malade. Mieux vaut la faire bouillir.',
    icon: ['...kk...', '...bb...', '..bWWb..', '.bWWWWb.', '.bWwWWb.', '.bWWWWb.', '.bWWWWb.', '.bbbbbb.'], pal: { k: '#3a3a3a', b: '#6a7a6a', W: '#4a5a3a', w: '#8a9a7a' },
    use: { thirst: 25, sickChance: 0.35, verb: 'Boire' } },
  eau_propre: { id: 'eau_propre', name: 'Eau bouillie', weight: 0.5, cat: 'vivres', desc: 'Eau purifiée, sans danger.',
    icon: ['...kk...', '...bb...', '..bWWb..', '.bWWWWb.', '.bWwWWb.', '.bWWWWb.', '.bWWWWb.', '.bbbbbb.'], pal: { k: '#3a3a3a', b: '#6a8a9a', W: '#2f5f80', w: '#9ac0d0' },
    use: { thirst: 35, verb: 'Boire' } },
  vodka: { id: 'vodka', name: 'Vodka', weight: 0.6, cat: 'vivres', desc: 'Réchauffe, désinfecte, fait oublier.',
    icon: ['...kk...', '...ww...', '..wWWw..', '.wWWWWw.', '.wRRRRw.', '.wWWWWw.', '.wWWWWw.', '.wwwwww.'], pal: { k: '#8a2a22', w: '#9aaab0', W: '#d0dde2', R: '#8a2a22' },
    use: { thirst: 5, energy: -10, health: 3, verb: 'Boire' } },
  chiffon: { id: 'chiffon', name: 'Chiffon', weight: 0.1, cat: 'materiaux', desc: 'Tissu récupéré.',
    icon: ['........', '.cccc...', 'cCcccc..', '.cccCcc.', '..cccccc', '...ccCc.', '....cc..', '........'], pal: { c: '#8a8070', C: '#6a6050' } },
  bandage: { id: 'bandage', name: 'Bandage', weight: 0.1, cat: 'soins', desc: 'Arrête les saignements.',
    icon: ['........', '.wwwwww.', '.wWWWWw.', '.wwwwww.', '.wWWWWw.', '.wwwwww.', '........', '........'], pal: { w: '#d8d0c0', W: '#b0a898' },
    use: { health: 15, verb: 'Appliquer' } },
  medicaments: { id: 'medicaments', name: 'Médicaments', weight: 0.1, cat: 'soins', desc: 'Antibiotiques périmés, encore efficaces.',
    icon: ['........', '.kkkkkk.', '.kwwwwk.', '.kwXXwk.', '.kXXXXk.', '.kwXXwk.', '.kwwwwk.', '.kkkkkk.'], pal: { k: '#3a3428', w: '#c8c0a8', X: '#a83a2a' },
    use: { health: 35, verb: 'Prendre' } },
  bois: { id: 'bois', name: 'Bois', weight: 1.0, cat: 'materiaux', desc: 'Branches et bûches.',
    icon: ['........', '.lLLLLL.', 'lLLLLLLL', '.lLLLLL.', '..lLLLLL', '.lLLLLL.', '........', '........'], pal: { l: '#b08050', L: '#6a4428' } },
  pierre: { id: 'pierre', name: 'Pierre', weight: 0.8, cat: 'materiaux', desc: 'Silex et cailloux.',
    icon: ['........', '...ss...', '..sSSs..', '.sSSSss.', '.ssSSss.', '..ssss..', '........', '........'], pal: { s: '#5e5a54', S: '#8a857c' } },
  ferraille: { id: 'ferraille', name: 'Ferraille', weight: 0.6, cat: 'materiaux', desc: 'Métal tordu, rouillé.',
    icon: ['........', '.mm.....', '.mMm.rr.', '..mMMr..', '..rMMm..', '.rr.mMm.', '.....mm.', '........'], pal: { m: '#5a5a5a', M: '#9a9a9a', r: '#6a3a22' } },
  viande_crue: { id: 'viande_crue', name: 'Viande crue', weight: 0.5, cat: 'vivres', desc: 'À faire griller sur un feu. Crue, elle rend souvent malade.',
    icon: ['........', '..rrrr..', '.rRRRRr.', 'rRRwRRRr', 'rRRRRRr.', '.rRRrr..', '..rr....', '........'], pal: { r: '#7a2a24', R: '#b84a3e', w: '#e8d0c0' },
    use: { hunger: 15, sickChance: 0.5, verb: 'Manger cru' } },
  viande_cuite: { id: 'viande_cuite', name: 'Viande grillée', weight: 0.4, cat: 'vivres', desc: 'Nourrissante et sans danger.',
    icon: ['........', '..bbbb..', '.bBBBBb.', 'bBByBBBb', 'bBBBBBb.', '.bBBbb..', '..bb....', '........'], pal: { b: '#5a3418', B: '#8a5428', y: '#c89050' },
    use: { hunger: 40, health: 4, verb: 'Manger' } },
  peau: { id: 'peau', name: 'Peau de bête', weight: 0.8, cat: 'materiaux', desc: 'Pour se couvrir ou fabriquer.',
    icon: ['........', '.p....p.', '.pPPPPp.', '..PpPP..', '..PPpP..', '.pPPPPp.', '.p....p.', '........'], pal: { p: '#5a4030', P: '#8a6a4a' } },
  baton: { id: 'baton', name: 'Gourdin', weight: 1.2, cat: 'outils', desc: 'Arme simple : un bon bâton noueux.',
    icon: ['......LL', '.....LLL', '....LL..', '...LL...', '..LL....', '.LL.....', 'LL......', '........'], pal: { L: '#7a5030' } },
  hache: { id: 'hache', name: 'Hache', weight: 1.4, cat: 'outils', desc: 'Arme redoutable, et le bois se ramasse plus vite.',
    icon: ['....MM..', '...MMMM.', '...MLMM.', '....L...', '...L....', '..L.....', '.L......', '........'], pal: { M: '#a0a4a8', L: '#6a4428' } },
  fusil: { id: 'fusil', name: 'Fusil de chasse', weight: 3, cat: 'outils', desc: 'Tire à distance. Demande des munitions.',
    icon: ['........', '........', 'MMMMMMbb', '.....bbb', '....b.bb', '........', '........', '........'], pal: { M: '#4a4a4a', b: '#6a4428' } },
  munitions: { id: 'munitions', name: 'Cartouches', weight: 0.05, cat: 'materiaux', desc: 'Pour le fusil de chasse.',
    icon: ['........', '.r.r.r..', '.r.r.r..', '.r.r.r..', '.y.y.y..', '........', '........', '........'], pal: { r: '#a83a2a', y: '#c8a040' } },
  notes: { id: 'notes', name: 'Documents', weight: 0.1, cat: 'materiaux', desc: 'Manuels, plans, carnets. À étudier à l\'établi pour gagner des points de recherche.',
    icon: ['.pppppp.', '.pLLLLp.', '.pPPPPp.', '.pLLLLp.', '.pPPPPp.', '.pLLLLp.', '.pppppp.', '........'], pal: { p: '#8a7a5a', P: '#d8ccaa', L: '#6a6050' } },
  patate: { id: 'patate', name: 'Pommes de terre', weight: 0.4, cat: 'vivres', desc: 'À cuire au feu.',
    icon: ['........', '..pppp..', '.pPPPPp.', 'pPPdPPPp', 'pPPPPdPp', '.pPPPPp.', '..pppp..', '........'], pal: { p: '#6a4a2a', P: '#a8804a', d: '#5a3a20' },
    use: { hunger: 8, sickChance: 0.15, verb: 'Manger cru' } },
  patate_cuite: { id: 'patate_cuite', name: 'Pommes de terre cuites', weight: 0.35, cat: 'vivres', desc: 'Simple et nourrissant.',
    icon: ['........', '..pppp..', '.pYYYYp.', 'pYYwYYYp', 'pYYYYYYp', '.pYYYYp.', '..pppp..', '........'], pal: { p: '#5a3a1a', Y: '#d8b060', w: '#f0e0a0' },
    use: { hunger: 30, verb: 'Manger' } },
  tisane: { id: 'tisane', name: 'Tisane de plantes', weight: 0.3, cat: 'soins', desc: 'Soigne la maladie et réchauffe.',
    icon: ['........', '.m....m.', '.mGGGGm.', '.mGGGGmm', '.mGGGGm.', '..mmmm..', '........', '........'], pal: { m: '#8a8a84', G: '#7a9a4a' },
    use: { thirst: 15, health: 6, cure: true, verb: 'Boire' } },
  manteau: { id: 'manteau', name: 'Manteau de fourrure', weight: 2, cat: 'outils', desc: 'À porter : le froid fait 70 % de dégâts en moins.', wear: true,
    icon: ['..FFFF..', '.FPPPPF.', 'FPPPPPPF', 'FPPbPPPF', '.PPPbPP.', '.PPPPPP.', '.PP..PP.', '........'], pal: { F: '#c8b890', P: '#7a5a3a', b: '#3a2a1a' } },
  armure_cuir: { id: 'armure_cuir', name: 'Armure de cuir', weight: 3, cat: 'outils', desc: 'À porter : les coups font 30 % de dégâts en moins.', wear: true,
    icon: ['.MM..MM.', 'MLLLLLLM', '.LLMMLL.', '.LLLLLL.', '.LMLLML.', '.LLLLLL.', '..LLLL..', '........'], pal: { L: '#6a4a2a', M: '#9a9ea2' } },
  pioche: { id: 'pioche', name: 'Pioche', weight: 2.2, cat: 'outils', desc: 'Permet de creuser un passage à travers les hauts sommets.',
    icon: ['.MMMMM..', 'M..L..M.', '...L....', '...L....', '...L....', '...L....', '...L....', '........'], pal: { M: '#9a9ea2', L: '#6a4428' } },
  couteau_pierre: { id: 'couteau_pierre', name: 'Couteau de pierre', weight: 0.3, cat: 'outils', desc: 'Grossier mais tranchant.',
    icon: ['......ss', '.....sS.', '....sS..', '...sS...', '..LL....', '.LL.....', 'LL......', '........'], pal: { s: '#5e5a54', S: '#9a958c', L: '#6a4428' } },
  couteau: { id: 'couteau', name: 'Couteau', weight: 0.25, cat: 'outils', desc: 'Un vrai couteau en acier.',
    icon: ['.......M', '......MM', '.....MM.', '....MM..', '...LL...', '..LL....', '.LL.....', '........'], pal: { M: '#b0b4b8', L: '#5a3a24' } },
  allumettes: { id: 'allumettes', name: 'Allumettes', weight: 0.05, cat: 'outils', desc: 'Une boîte à moitié pleine.',
    icon: ['........', '.RRRRRR.', '.RyyyyR.', '.RyRRyR.', '.RyyyyR.', '.RRRRRR.', '........', '........'], pal: { R: '#8a2a22', y: '#d0a040' } },
  casserole: { id: 'casserole', name: 'Casserole', weight: 0.6, cat: 'outils', desc: 'Pour faire bouillir l\'eau.',
    icon: ['........', '.mmmmm..', 'mMMMMMm.', 'mMddMMmLL', 'mMMMMMm.', '.mmmmm..', '........', '........'], pal: { m: '#4a4a4a', M: '#8a8a8a', d: '#2a2a2a', L: '#3a2a1a' } },
  lampe: { id: 'lampe', name: 'Lampe torche', weight: 0.3, cat: 'outils', desc: 'Accélère les fouilles et éclaire la nuit.',
    icon: ['......Y.', '.mmmmMY.', '.mMMMMY.', '.mmmmMY.', '......Y.', '........', '........', '........'], pal: { m: '#3a3a3a', M: '#6a6a6a', Y: '#e8c860' } },
  piles: { id: 'piles', name: 'Piles', weight: 0.05, cat: 'materiaux', desc: 'Peut-être encore chargées.',
    icon: ['........', '..k..k..', '.cYc.cYc', '.cYc.cYc', '.cYc.cYc', '.ccc.ccc', '........', '........'], pal: { k: '#aaaaaa', c: '#3a3a3a', Y: '#c8a040' } },
  poisson: { id: 'poisson', name: 'Poisson frais', weight: 0.4, cat: 'vivres', desc: 'À griller sur un feu. Cru, il rend souvent malade.', icon: [], pal: {},
    use: { hunger: 12, sickChance: 0.35, verb: 'Manger cru' } },
  poisson_grille: { id: 'poisson_grille', name: 'Poisson grillé', weight: 0.3, cat: 'vivres', desc: 'Nourrissant et sain.', icon: [], pal: {},
    use: { hunger: 32, verb: 'Manger' } },
  canne: { id: 'canne', name: 'Canne à pêche', weight: 0.6, cat: 'outils', desc: 'Pour pêcher au bord de l\'eau ou depuis une barque.', icon: [], pal: {} },
  barque: { id: 'barque', name: 'Barque', weight: 0, cat: 'outils', desc: 'Tirée derrière toi : traverse rivières, lacs et mer. Les voyages sur la carte peuvent passer par l\'eau.', icon: [], pal: {} },
};

export interface LootEntry { id: ItemId; p: number; n: [number, number]; }
export const LOOT: Record<string, LootEntry[]> = {
  house: [{ id: 'notes', p: 0.08, n: [1, 2] }, { id: 'conserve', p: 0.45, n: [1, 2] }, { id: 'eau_sale', p: 0.3, n: [1, 1] }, { id: 'chiffon', p: 0.6, n: [1, 3] }, { id: 'allumettes', p: 0.2, n: [1, 1] },
    { id: 'casserole', p: 0.12, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'vodka', p: 0.12, n: [1, 1] }, { id: 'bois', p: 0.35, n: [1, 2] }, { id: 'couteau', p: 0.06, n: [1, 1] }, { id: 'piles', p: 0.12, n: [1, 2] }],
  shop: [{ id: 'notes', p: 0.06, n: [1, 2] }, { id: 'conserve', p: 0.6, n: [1, 3] }, { id: 'biscuits', p: 0.5, n: [1, 2] }, { id: 'eau_propre', p: 0.35, n: [1, 2] }, { id: 'medicaments', p: 0.15, n: [1, 1] },
    { id: 'lampe', p: 0.1, n: [1, 1] }, { id: 'piles', p: 0.3, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }],
  car: [{ id: 'ferraille', p: 0.8, n: [1, 3] }, { id: 'chiffon', p: 0.3, n: [1, 1] }, { id: 'biscuits', p: 0.15, n: [1, 1] }, { id: 'eau_sale', p: 0.15, n: [1, 1] }, { id: 'lampe', p: 0.05, n: [1, 1] }],
  crate: [{ id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'bandage', p: 0.35, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }, { id: 'medicaments', p: 0.12, n: [1, 1] }, { id: 'eau_propre', p: 0.3, n: [1, 1] }],
  cabin: [{ id: 'notes', p: 0.1, n: [1, 2] }, { id: 'munitions', p: 0.3, n: [1, 4] }, { id: 'fusil', p: 0.06, n: [1, 1] }, { id: 'bois', p: 0.9, n: [2, 4] }, { id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'couteau', p: 0.15, n: [1, 1] }, { id: 'allumettes', p: 0.4, n: [1, 1] }, { id: 'casserole', p: 0.25, n: [1, 1] }],
  apart: [{ id: 'notes', p: 0.15, n: [1, 2] }, { id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'eau_sale', p: 0.25, n: [1, 1] }, { id: 'chiffon', p: 0.6, n: [1, 3] }, { id: 'medicaments', p: 0.1, n: [1, 1] },
    { id: 'vodka', p: 0.15, n: [1, 1] }, { id: 'piles', p: 0.15, n: [1, 2] }, { id: 'allumettes', p: 0.2, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'casserole', p: 0.1, n: [1, 1] }],
  factory: [{ id: 'notes', p: 0.2, n: [1, 2] }, { id: 'pioche', p: 0.12, n: [1, 1] }, { id: 'ferraille', p: 0.9, n: [2, 4] }, { id: 'piles', p: 0.2, n: [1, 2] }, { id: 'lampe', p: 0.08, n: [1, 1] }, { id: 'couteau', p: 0.08, n: [1, 1] }, { id: 'chiffon', p: 0.3, n: [1, 2] }],
  medical: [{ id: 'notes', p: 0.35, n: [1, 2] }, { id: 'medicaments', p: 0.55, n: [1, 2] }, { id: 'bandage', p: 0.7, n: [1, 3] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'eau_propre', p: 0.25, n: [1, 1] }],
  military: [{ id: 'notes', p: 0.4, n: [1, 2] }, { id: 'munitions', p: 0.45, n: [2, 6] }, { id: 'fusil', p: 0.1, n: [1, 1] }, { id: 'biscuits', p: 0.6, n: [1, 3] }, { id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'bandage', p: 0.4, n: [1, 2] }, { id: 'lampe', p: 0.2, n: [1, 1] },
    { id: 'couteau', p: 0.25, n: [1, 1] }, { id: 'piles', p: 0.3, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }, { id: 'eau_propre', p: 0.3, n: [1, 2] }],
  farm: [{ id: 'pioche', p: 0.1, n: [1, 1] }, { id: 'bois', p: 0.6, n: [1, 3] }, { id: 'baies', p: 0.3, n: [1, 3] }, { id: 'conserve', p: 0.25, n: [1, 1] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'casserole', p: 0.15, n: [1, 1] }, { id: 'couteau', p: 0.1, n: [1, 1] }],
  church: [{ id: 'notes', p: 0.25, n: [1, 2] }, { id: 'chiffon', p: 0.5, n: [1, 2] }, { id: 'allumettes', p: 0.35, n: [1, 1] }, { id: 'vodka', p: 0.2, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'eau_propre', p: 0.2, n: [1, 1] }],
  wreck: [{ id: 'notes', p: 0.15, n: [1, 2] }, { id: 'ferraille', p: 0.9, n: [2, 4] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'biscuits', p: 0.25, n: [1, 2] }, { id: 'medicaments', p: 0.1, n: [1, 1] }, { id: 'lampe', p: 0.1, n: [1, 1] }],
  gas: [{ id: 'biscuits', p: 0.45, n: [1, 2] }, { id: 'conserve', p: 0.35, n: [1, 2] }, { id: 'eau_propre', p: 0.35, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] },
    { id: 'piles', p: 0.35, n: [1, 2] }, { id: 'lampe', p: 0.15, n: [1, 1] }, { id: 'ferraille', p: 0.4, n: [1, 2] }],
};
export const SEARCH_MIN: Record<string, number> = { house: 40, shop: 50, car: 15, crate: 5, cabin: 30, apart: 60, factory: 50, medical: 45, military: 50, farm: 35, church: 30, wreck: 30, gas: 35 };

export interface Recipe { id: string; name: string; needs: Partial<Record<ItemId, number>>; tools?: ItemId[]; gives?: { id: ItemId; n: number }; place?: 'campfire'; minutes: number; desc: string;
  tech?: string; fire?: boolean; at?: 'forge'; }
export const RECIPES: Recipe[] = [
  { id: 'bandage', name: 'Bandage', needs: { chiffon: 2 }, gives: { id: 'bandage', n: 1 }, minutes: 10, desc: 'Deux chiffons propres.' },
  { id: 'viande', name: 'Faire griller de la viande', needs: { viande_crue: 1, bois: 1 }, gives: { id: 'viande_cuite', n: 1 }, minutes: 20, desc: 'Demande un feu allumé à proximité.' },
  { id: 'patate', name: 'Cuire des pommes de terre', needs: { patate: 2, bois: 1 }, gives: { id: 'patate_cuite', n: 2 }, minutes: 25, desc: 'Demande un feu.', tech: 'tubercules', fire: true },
  { id: 'tisane', name: 'Tisane de plantes', needs: { baies: 2, eau_propre: 1 }, gives: { id: 'tisane', n: 1 }, minutes: 20, desc: 'Soigne la maladie. Demande un feu.', tech: 'herbes', fire: true },
  { id: 'medoc', name: 'Médicaments artisanaux', needs: { baies: 3, vodka: 1 }, gives: { id: 'medicaments', n: 1 }, minutes: 40, desc: 'Macération de plantes dans l\'alcool.', tech: 'herbes' },
  { id: 'manteau', name: 'Manteau de fourrure', needs: { peau: 3, chiffon: 2 }, gives: { id: 'manteau', n: 1 }, minutes: 60, desc: 'À porter contre le froid.', tech: 'tannerie' },
  { id: 'armure', name: 'Armure de cuir', needs: { peau: 4, ferraille: 2 }, gives: { id: 'armure_cuir', n: 1 }, minutes: 80, desc: 'À porter en combat.', tech: 'tannerie' },
  { id: 'couteau', name: 'Couteau d\'acier', needs: { ferraille: 2, bois: 1 }, gives: { id: 'couteau', n: 1 }, minutes: 40, desc: 'Forgé : à faire près de la forge.', tech: 'forge', at: 'forge' },
  { id: 'cartouches', name: 'Cartouches artisanales', needs: { ferraille: 1, allumettes: 1 }, gives: { id: 'munitions', n: 4 }, minutes: 30, desc: 'À faire près de la forge.', tech: 'forge', at: 'forge' },
  { id: 'canne', name: 'Canne à pêche', needs: { bois: 2, chiffon: 1 }, gives: { id: 'canne', n: 1 }, minutes: 20, desc: 'Une branche, du fil tiré d\'un chiffon, un hameçon tordu.' },
  { id: 'poisson', name: 'Griller du poisson', needs: { poisson: 1, bois: 1 }, gives: { id: 'poisson_grille', n: 1 }, minutes: 15, desc: 'Demande un feu.', fire: true },
  { id: 'barque', name: 'Barque', needs: { bois: 24, chiffon: 6, peau: 2 }, gives: { id: 'barque', n: 1 }, minutes: 240, desc: 'Coque de planches calfatée. Permet de naviguer.', tech: 'navigation' },
  { id: 'baton', name: 'Gourdin', needs: { bois: 2 }, gives: { id: 'baton', n: 1 }, minutes: 15, desc: 'Arme de fortune.' },
  { id: 'hache', name: 'Hache', needs: { bois: 1, pierre: 1, ferraille: 2 }, gives: { id: 'hache', n: 1 }, minutes: 40, desc: 'Arme solide ; accélère la récolte du bois.' },
  { id: 'pioche', name: 'Pioche', needs: { bois: 2, pierre: 2, ferraille: 3 }, gives: { id: 'pioche', n: 1 }, minutes: 45, desc: 'Pour creuser un passage dans la roche des hauts sommets.' },
  { id: 'couteau_pierre', name: 'Couteau de pierre', needs: { pierre: 2, bois: 1 }, gives: { id: 'couteau_pierre', n: 1 }, minutes: 30, desc: 'Silex taillé emmanché.' },
  { id: 'feu', name: 'Feu de camp', needs: { bois: 3, allumettes: 1 }, place: 'campfire', minutes: 15, desc: 'Lumière, chaleur, et permet de faire bouillir l\'eau.' },
  { id: 'eau', name: 'Faire bouillir de l\'eau', needs: { eau_sale: 1, bois: 1 }, tools: ['casserole'], gives: { id: 'eau_propre', n: 1 }, minutes: 20, desc: 'Demande une casserole et un feu à proximité.' },
];

/** Armes : la meilleure arme de mêlée possédée est utilisée automatiquement ; le fusil sert à tirer à distance. */
export interface Weapon { id: ItemId | 'poings'; name: string; dmg: [number, number]; acc: number; range?: number; }
export const WEAPONS: Weapon[] = [
  { id: 'hache', name: 'Hache', dmg: [10, 16], acc: 0.75 },
  { id: 'couteau', name: 'Couteau', dmg: [7, 12], acc: 0.85 },
  { id: 'baton', name: 'Gourdin', dmg: [6, 11], acc: 0.8 },
  { id: 'couteau_pierre', name: 'Couteau de pierre', dmg: [5, 9], acc: 0.8 },
  { id: 'poings', name: 'Poings', dmg: [3, 6], acc: 0.85 },
];
export const GUN: Weapon = { id: 'fusil', name: 'Fusil de chasse', dmg: [18, 30], acc: 0.72, range: 6 };

/** Valeur de troc d'un objet (les marchands échangent selon ces valeurs, avec leur marge). */
export const VALUE: Record<ItemId, number> = {
  conserve: 6, biscuits: 4, baies: 1, eau_sale: 1, eau_propre: 3, vodka: 8, chiffon: 2, bandage: 4, medicaments: 12, bois: 1, pierre: 1, ferraille: 3,
  viande_crue: 3, viande_cuite: 5, peau: 4, baton: 3, hache: 14, fusil: 40, munitions: 3, notes: 6, patate: 2, patate_cuite: 3, tisane: 5, manteau: 18,
  armure_cuir: 22, pioche: 16, couteau_pierre: 4, couteau: 12, allumettes: 3, casserole: 6, lampe: 10, piles: 4, poisson: 3, poisson_grille: 5, canne: 4, barque: 60,
};
