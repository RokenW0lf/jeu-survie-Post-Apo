export type ItemId = 'conserve' | 'biscuits' | 'baies' | 'eau_sale' | 'eau_propre' | 'chiffon' | 'bandage' | 'medicaments' | 'bois' | 'pierre'
  | 'ferraille' | 'pioche' | 'couteau_pierre' | 'couteau' | 'allumettes' | 'casserole' | 'lampe' | 'piles' | 'vodka';

export interface ItemDef {
  id: ItemId; name: string; weight: number; cat: 'vivres' | 'soins' | 'materiaux' | 'outils';
  icon: string[]; pal: Record<string, string>;
  use?: { hunger?: number; thirst?: number; health?: number; energy?: number; sickChance?: number; verb: string };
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
};

export interface LootEntry { id: ItemId; p: number; n: [number, number]; }
export const LOOT: Record<string, LootEntry[]> = {
  house: [{ id: 'conserve', p: 0.45, n: [1, 2] }, { id: 'eau_sale', p: 0.3, n: [1, 1] }, { id: 'chiffon', p: 0.6, n: [1, 3] }, { id: 'allumettes', p: 0.2, n: [1, 1] },
    { id: 'casserole', p: 0.12, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'vodka', p: 0.12, n: [1, 1] }, { id: 'bois', p: 0.35, n: [1, 2] }, { id: 'couteau', p: 0.06, n: [1, 1] }, { id: 'piles', p: 0.12, n: [1, 2] }],
  shop: [{ id: 'conserve', p: 0.6, n: [1, 3] }, { id: 'biscuits', p: 0.5, n: [1, 2] }, { id: 'eau_propre', p: 0.35, n: [1, 2] }, { id: 'medicaments', p: 0.15, n: [1, 1] },
    { id: 'lampe', p: 0.1, n: [1, 1] }, { id: 'piles', p: 0.3, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }],
  car: [{ id: 'ferraille', p: 0.8, n: [1, 3] }, { id: 'chiffon', p: 0.3, n: [1, 1] }, { id: 'biscuits', p: 0.15, n: [1, 1] }, { id: 'eau_sale', p: 0.15, n: [1, 1] }, { id: 'lampe', p: 0.05, n: [1, 1] }],
  crate: [{ id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'bandage', p: 0.35, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }, { id: 'medicaments', p: 0.12, n: [1, 1] }, { id: 'eau_propre', p: 0.3, n: [1, 1] }],
  cabin: [{ id: 'bois', p: 0.9, n: [2, 4] }, { id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'couteau', p: 0.15, n: [1, 1] }, { id: 'allumettes', p: 0.4, n: [1, 1] }, { id: 'casserole', p: 0.25, n: [1, 1] }],
  apart: [{ id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'eau_sale', p: 0.25, n: [1, 1] }, { id: 'chiffon', p: 0.6, n: [1, 3] }, { id: 'medicaments', p: 0.1, n: [1, 1] },
    { id: 'vodka', p: 0.15, n: [1, 1] }, { id: 'piles', p: 0.15, n: [1, 2] }, { id: 'allumettes', p: 0.2, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'casserole', p: 0.1, n: [1, 1] }],
  factory: [{ id: 'pioche', p: 0.12, n: [1, 1] }, { id: 'ferraille', p: 0.9, n: [2, 4] }, { id: 'piles', p: 0.2, n: [1, 2] }, { id: 'lampe', p: 0.08, n: [1, 1] }, { id: 'couteau', p: 0.08, n: [1, 1] }, { id: 'chiffon', p: 0.3, n: [1, 2] }],
  medical: [{ id: 'medicaments', p: 0.55, n: [1, 2] }, { id: 'bandage', p: 0.7, n: [1, 3] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'eau_propre', p: 0.25, n: [1, 1] }],
  military: [{ id: 'biscuits', p: 0.6, n: [1, 3] }, { id: 'conserve', p: 0.4, n: [1, 2] }, { id: 'bandage', p: 0.4, n: [1, 2] }, { id: 'lampe', p: 0.2, n: [1, 1] },
    { id: 'couteau', p: 0.25, n: [1, 1] }, { id: 'piles', p: 0.3, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] }, { id: 'eau_propre', p: 0.3, n: [1, 2] }],
  farm: [{ id: 'pioche', p: 0.1, n: [1, 1] }, { id: 'bois', p: 0.6, n: [1, 3] }, { id: 'baies', p: 0.3, n: [1, 3] }, { id: 'conserve', p: 0.25, n: [1, 1] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'casserole', p: 0.15, n: [1, 1] }, { id: 'couteau', p: 0.1, n: [1, 1] }],
  church: [{ id: 'chiffon', p: 0.5, n: [1, 2] }, { id: 'allumettes', p: 0.35, n: [1, 1] }, { id: 'vodka', p: 0.2, n: [1, 1] }, { id: 'bandage', p: 0.2, n: [1, 1] }, { id: 'eau_propre', p: 0.2, n: [1, 1] }],
  wreck: [{ id: 'ferraille', p: 0.9, n: [2, 4] }, { id: 'chiffon', p: 0.4, n: [1, 2] }, { id: 'biscuits', p: 0.25, n: [1, 2] }, { id: 'medicaments', p: 0.1, n: [1, 1] }, { id: 'lampe', p: 0.1, n: [1, 1] }],
  gas: [{ id: 'biscuits', p: 0.45, n: [1, 2] }, { id: 'conserve', p: 0.35, n: [1, 2] }, { id: 'eau_propre', p: 0.35, n: [1, 2] }, { id: 'allumettes', p: 0.3, n: [1, 1] },
    { id: 'piles', p: 0.35, n: [1, 2] }, { id: 'lampe', p: 0.15, n: [1, 1] }, { id: 'ferraille', p: 0.4, n: [1, 2] }],
};
export const SEARCH_MIN: Record<string, number> = { house: 40, shop: 50, car: 15, crate: 5, cabin: 30, apart: 60, factory: 50, medical: 45, military: 50, farm: 35, church: 30, wreck: 30, gas: 35 };

export interface Recipe { id: string; name: string; needs: Partial<Record<ItemId, number>>; tools?: ItemId[]; gives?: { id: ItemId; n: number }; place?: 'campfire'; minutes: number; desc: string; }
export const RECIPES: Recipe[] = [
  { id: 'bandage', name: 'Bandage', needs: { chiffon: 2 }, gives: { id: 'bandage', n: 1 }, minutes: 10, desc: 'Deux chiffons propres.' },
  { id: 'pioche', name: 'Pioche', needs: { bois: 2, pierre: 2, ferraille: 3 }, gives: { id: 'pioche', n: 1 }, minutes: 45, desc: 'Pour creuser un passage dans la roche des hauts sommets.' },
  { id: 'couteau_pierre', name: 'Couteau de pierre', needs: { pierre: 2, bois: 1 }, gives: { id: 'couteau_pierre', n: 1 }, minutes: 30, desc: 'Silex taillé emmanché.' },
  { id: 'feu', name: 'Feu de camp', needs: { bois: 3, allumettes: 1 }, place: 'campfire', minutes: 15, desc: 'Lumière, chaleur, et permet de faire bouillir l\'eau.' },
  { id: 'eau', name: 'Faire bouillir de l\'eau', needs: { eau_sale: 1, bois: 1 }, tools: ['casserole'], gives: { id: 'eau_propre', n: 1 }, minutes: 20, desc: 'Demande une casserole et un feu à proximité.' },
];
