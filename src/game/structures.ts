import type { ItemId } from './items';

export type StructType = 'abri' | 'coffre' | 'foyer' | 'collecteur' | 'potager' | 'etabli' | 'champ' | 'clapier' | 'puits' | 'dortoir' | 'palissade' | 'tour' | 'forge' | 'radio'
  | 'cabane' | 'isba' | 'maison' | 'grange' | 'entrepot' | 'logis' | 'immeuble' | 'infirmerie' | 'atelier';
export interface Structure {
  id: string; type: StructType; x: number; y: number;   // x, y : pied de la structure, en pixels monde
  built: boolean; progress: number;                       // minutes de chantier déjà faites
  store?: Partial<Record<ItemId, number>>;                // coffre
  fuelUntil?: number;                                     // foyer : allumé jusqu'à (minutes de jeu)
  stock?: number;                                         // collecteur / potager : production accumulée
  ang?: number;                                           // construction orientée : angle (rad) ; x, y = centre au sol
  beds?: number;                                          // logis : places pour dormir (sinon celles du type)
  name?: string;                                          // logis : nom du bâtiment occupé
  poiId?: string;                                         // logis : bâtiment du monde occupé
}
/** Nom affiché d'une construction. */
export const structName = (st: Structure) => st.name || STRUCTS[st.type].name;
/** Places pour dormir d'une construction terminée. */
export const bedsOf = (st: Structure) => st.built ? (st.beds ?? STRUCTS[st.type].beds ?? 0) : 0;
/** Total des places pour dormir au camp et dans les bâtiments occupés. */
export const bedCount = (list: Structure[]) => list.reduce((a, st) => a + bedsOf(st), 0);
/** Construction qui sert de stockage (coffre, grange, entrepôt, maison occupée…). */
export const isStore = (st: Structure) => st.built && !!STRUCTS[st.type].store;
/** Constructions qu'on peut tourner librement, comme les bâtiments du monde (longueur, profondeur en tuiles). */
export const ORIENTED: Partial<Record<StructType, { len: number; dep: number; style: string; floors?: number }>> = {
  abri: { len: 2.6, dep: 1.8, style: 'shack' }, dortoir: { len: 3.8, dep: 2.4, style: 'izba' }, forge: { len: 2.6, dep: 1.9, style: 'brick' },
  clapier: { len: 1.9, dep: 1.2, style: 'hutch' },
  cabane: { len: 3, dep: 2.2, style: 'shack' }, isba: { len: 3.6, dep: 2.8, style: 'izba' }, maison: { len: 4.2, dep: 3, style: 'brick' },
  grange: { len: 4.6, dep: 3, style: 'barn' }, entrepot: { len: 5, dep: 3.2, style: 'warehouse' },
  immeuble: { len: 5, dep: 3, style: 'panel', floors: 3 }, infirmerie: { len: 4, dep: 2.8, style: 'hospital', floors: 1 }, atelier: { len: 4.4, dep: 3, style: 'factory', floors: 1 }, palissade: { len: 2.2, dep: 0.45, style: 'palisade' },
};
export interface StructDef {
  type: StructType; name: string; cost: Partial<Record<ItemId, number>>; minutes: number;
  w: number; h: number; desc: string; cap?: number; period?: number; product?: ItemId; tech?: string;
  beds?: number; store?: boolean; hidden?: boolean;
}
export const STRUCTS: Record<StructType, StructDef> = {
  abri: { type: 'abri', name: 'Abri de fortune', cost: { bois: 6, chiffon: 2 }, minutes: 90, w: 40, h: 28, beds: 2,
    desc: 'Dormir à l\'abri protège du froid et de la pluie, et repose mieux.' },
  coffre: { type: 'coffre', name: 'Coffre', cost: { bois: 4 }, minutes: 30, w: 14, h: 10, store: true,
    desc: 'Stocke des objets sans limite de poids.' },
  foyer: { type: 'foyer', name: 'Foyer en pierre', cost: { pierre: 5, bois: 2 }, minutes: 40, w: 18, h: 14,
    desc: 'Feu permanent : 1 bois = 3 h de feu. Lumière, chaleur, eau bouillie.' },
  collecteur: { type: 'collecteur', name: 'Collecteur d\'eau de pluie', cost: { bois: 3, chiffon: 2 }, minutes: 45, w: 14, h: 16,
    desc: 'Remplit 1 bouteille d\'eau propre toutes les 8 h, toutes les 2 h sous la pluie (4 max).', cap: 4, period: 480, product: 'eau_propre' },
  potager: { type: 'potager', name: 'Potager', cost: { bois: 2, pierre: 2, baies: 3 }, minutes: 60, w: 30, h: 20,
    desc: 'Des baies replantées : 1 récolte toutes les 12 h (6 max).', cap: 6, period: 720, product: 'baies' },
  etabli: { type: 'etabli', name: 'Établi', cost: { bois: 6, pierre: 2 }, minutes: 50, w: 26, h: 14,
    desc: 'Pour étudier les documents trouvés : chacun donne des points de recherche (onglet Recherche).' },
  champ: { type: 'champ', name: 'Champ de pommes de terre', cost: { bois: 4, pierre: 2 }, minutes: 80, w: 40, h: 24, tech: 'tubercules',
    desc: '2 pommes de terre toutes les 12 h (8 max).', cap: 8, period: 360, product: 'patate' },
  clapier: { type: 'clapier', name: 'Clapier', cost: { bois: 6, ferraille: 1, baies: 4 }, minutes: 70, w: 24, h: 14, tech: 'elevage',
    desc: '1 viande crue toutes les 16 h (3 max).', cap: 3, period: 960, product: 'viande_crue' },
  puits: { type: 'puits', name: 'Puits', cost: { pierre: 8, bois: 2 }, minutes: 120, w: 18, h: 16, tech: 'puits',
    desc: '1 bouteille d\'eau propre toutes les 90 min (10 max).', cap: 10, period: 90, product: 'eau_propre' },
  dortoir: { type: 'dortoir', name: 'Dortoir', cost: { bois: 14, chiffon: 4, pierre: 4 }, minutes: 180, w: 48, h: 30, tech: 'dortoir', beds: 4,
    desc: 'Loge 4 résidents. Recrutement plus facile, meilleur moral.' },
  palissade: { type: 'palissade', name: 'Palissade', cost: { bois: 4 }, minutes: 25, w: 32, h: 12, tech: 'palissade',
    desc: 'Section de mur en rondins pour clore le camp.' },
  tour: { type: 'tour', name: 'Tour de guet', cost: { bois: 10, pierre: 2 }, minutes: 120, w: 18, h: 18, tech: 'palissade',
    desc: 'Révèle la carte loin autour du camp.' },
  forge: { type: 'forge', name: 'Forge', cost: { pierre: 10, ferraille: 4, bois: 4 }, minutes: 150, w: 26, h: 18, tech: 'forge',
    desc: 'Permet de forger couteaux et cartouches.' },
  radio: { type: 'radio', name: 'Radio de fortune', cost: { ferraille: 6, piles: 2, bois: 3 }, minutes: 120, w: 18, h: 20, tech: 'radio',
    desc: 'Chaque jour : révèle des lieux lointains sur la carte et attire parfois un survivant.' },
  cabane: { type: 'cabane', name: 'Cabane en planches', cost: { bois: 12, chiffon: 2 }, minutes: 150, w: 48, h: 34, beds: 2, store: true,
    desc: 'Petite maison : 2 lits et un coin de rangement. On y dort à l\'abri.' },
  isba: { type: 'isba', name: 'Isba', cost: { bois: 26, pierre: 6, chiffon: 3 }, minutes: 280, w: 58, h: 44, beds: 4, store: true, tech: 'charpente',
    desc: 'Maison de rondins : 4 lits, rangement. Comme les isbas des villages.' },
  maison: { type: 'maison', name: 'Maison de briques', cost: { pierre: 34, bois: 14, ferraille: 3 }, minutes: 420, w: 66, h: 48, beds: 6, store: true, tech: 'maconnerie',
    desc: 'Grande maison : 6 lits, rangement, solide. Comme celles des bourgs.' },
  grange: { type: 'grange', name: 'Grange', cost: { bois: 22, pierre: 4 }, minutes: 240, w: 72, h: 48, store: true, tech: 'charpente',
    desc: 'Grand stockage pour les récoltes et les matériaux.' },
  entrepot: { type: 'entrepot', name: 'Entrepôt', cost: { ferraille: 12, pierre: 12, bois: 10 }, minutes: 360, w: 80, h: 52, store: true, tech: 'maconnerie',
    desc: 'Stockage sans limite pour toute la colonie.' },
  immeuble: { type: 'immeuble', name: 'Immeuble', cost: { pierre: 60, ferraille: 18, bois: 16 }, minutes: 720, w: 80, h: 60, beds: 14, store: true, tech: 'urbanisme',
    desc: 'Trois étages : 14 lits. De quoi loger une vraie colonie.' },
  infirmerie: { type: 'infirmerie', name: 'Infirmerie', cost: { pierre: 20, bois: 12, chiffon: 8, medicaments: 1 }, minutes: 300, w: 66, h: 48, beds: 2, store: true, tech: 'herbes',
    desc: 'Dormir ici soigne beaucoup mieux et guérit la maladie. Les résidents malades s\'y rétablissent.' },
  atelier: { type: 'atelier', name: 'Atelier', cost: { bois: 16, pierre: 10, ferraille: 6 }, minutes: 300, w: 72, h: 48, store: true, tech: 'forge',
    desc: 'Fabriquer à côté de l\'atelier va 35 % plus vite.' },
  logis: { type: 'logis', name: 'Bâtiment occupé', cost: { bois: 6, chiffon: 2 }, minutes: 120, w: 16, h: 20, store: true, hidden: true,
    desc: 'Bâtiment du monde réparé et habité : lits et rangement.' },
};

/** Fait avancer la production des structures de `minutes`. */
export function tickStructures(list: Structure[], minutes: number, raining: boolean, isWinter = false) {
  for (const st of list) {
    const d = STRUCTS[st.type];
    if (!st.built || !d.period || !d.cap) continue;
    if (isWinter && (st.type === 'potager' || st.type === 'champ')) continue; // rien ne pousse l'hiver
    const period = st.type === 'collecteur' && raining ? 120 : d.period;
    st.stock = Math.min(d.cap, (st.stock || 0) + minutes / period);
  }
}

// ---------------- sprites ----------------
function cv(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function px(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function shadow(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.45) {
  g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill();
}
/** Dessine une structure. stage : 0..1 avancement (chantier), ou état (foyer allumé, stock). */
export function structCanvas(type: StructType, opt: { built: boolean; lit?: boolean; stock?: number }): HTMLCanvasElement {
  const d = STRUCTS[type];
  const [c, g] = cv(d.w + 8, d.h + 8);
  const W = d.w, H = d.h;
  g.translate(2, 2);
  if (!opt.built) {
    shadow(g, W / 2 + 2, H / 2 + 3, W / 2, H / 2.4, 0.3);
    // chantier : cadre de planches et piquets
    px(g, 0, 0, W, 1, '#7a5a3a'); px(g, 0, H - 1, W, 1, '#5a4030'); px(g, 0, 0, 1, H, '#7a5a3a'); px(g, W - 1, 0, 1, H, '#5a4030');
    for (const [x, y] of [[0, 0], [W - 2, 0], [0, H - 2], [W - 2, H - 2]]) px(g, x, y, 2, 2, '#3a2a1c');
    px(g, 3, H - 5, Math.min(10, W - 6), 2, '#8a6440'); px(g, 3, H - 8, Math.min(8, W - 6), 2, '#6e5034');
    return c;
  }
  if (type === 'abri') {
    shadow(g, W / 2 + 4, H / 2 + 4, W / 2 + 1, H / 2, 0.45);
    // bâche tendue sur une perche (vue de dessus) : pan clair au nord-ouest, pan sombre au sud-est
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = (y / H);
      let col = t < 0.5 ? '#5e6a3e' : '#3e4628';
      if ((x + y * 3) % 7 === 0) col = t < 0.5 ? '#54603a' : '#353c22';
      px(g, x, y, 1, 1, col);
    }
    px(g, 0, Math.floor(H / 2), W, 1, '#7a8650'); px(g, 0, H - 1, W, 1, '#22281a');
    for (const x of [1, W - 3]) { px(g, x, Math.floor(H / 2) - 1, 2, 3, '#4a3424'); }
    px(g, Math.floor(W / 2) - 3, H - 2, 6, 2, '#141210');
    // couchage visible
    px(g, W - 9, H - 6, 6, 3, '#6a4a3a');
  } else if (type === 'coffre') {
    shadow(g, W / 2 + 2, H / 2 + 2, W / 2, H / 2.2, 0.45);
    px(g, 0, 0, W, H, '#5a4028'); px(g, 0, 0, W, 2, '#7a5a38'); px(g, 0, 0, 1, H, '#7a5a38'); px(g, 0, H - 1, W, 1, '#2e2016');
    px(g, 0, 4, W, 1, '#3a2a1a'); px(g, Math.floor(W / 2) - 1, 3, 3, 3, '#a08a50');
    px(g, 2, 0, 1, H, '#4a3420'); px(g, W - 3, 0, 1, H, '#4a3420');
  } else if (type === 'foyer') {
    shadow(g, W / 2 + 2, H / 2 + 2, W / 2, H / 2.2, 0.4);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 6.283, x = Math.round(W / 2 + Math.cos(a) * (W / 2 - 2)), y = Math.round(H / 2 + Math.sin(a) * (H / 2 - 2));
      px(g, x - 1, y - 1, 3, 3, '#5a5650'); px(g, x - 1, y - 1, 2, 1, '#7a766e');
    }
    px(g, W / 2 - 4, H / 2 - 1, 8, 2, '#3a2a1c'); px(g, W / 2 - 1, H / 2 - 3, 2, 6, '#2e2016');
    if (opt.lit) {
      px(g, W / 2 - 3, H / 2 - 3, 6, 4, '#ff7a20'); px(g, W / 2 - 2, H / 2 - 2, 4, 3, '#ffb040'); px(g, W / 2 - 1, H / 2 - 1, 1, 1, '#fff0b0');
    } else px(g, W / 2 - 3, H / 2 - 2, 6, 3, '#24201c');
  } else if (type === 'collecteur') {
    shadow(g, W / 2 + 2, H - 3, W / 2, 3, 0.45);
    // tonneau + entonnoir en bâche
    px(g, 2, 4, W - 4, H - 5, '#4a3a2a'); px(g, 2, 4, 2, H - 5, '#6a5038');
    px(g, 2, 7, W - 4, 1, '#2a2420'); px(g, 2, H - 5, W - 4, 1, '#2a2420');
    px(g, 0, 0, W, 5, '#5e6a3e'); px(g, 0, 0, W, 1, '#7a8650'); px(g, 3, 1, W - 6, 3, '#2a4a5a');
    const lvl = Math.round(Math.min(1, (opt.stock || 0) / 4) * (W - 8));
    if (lvl > 0) px(g, 4, 2, lvl, 1, '#6aa0bf');
  } else if (type === 'etabli') {
    shadow(g, W / 2 + 3, H - 2, W / 2, 3, 0.45);
    px(g, 0, 3, W, 6, '#7a5a38'); px(g, 0, 3, W, 1, '#9a7a50'); px(g, 0, 8, W, 1, '#4a3420');
    px(g, 1, 9, 2, H - 9, '#4a3420'); px(g, W - 3, 9, 2, H - 9, '#4a3420');
    px(g, 4, 1, 6, 3, '#d8ccaa'); px(g, 5, 2, 4, 1, '#6a6050'); px(g, 14, 2, 6, 2, '#8a8e92');
  } else if (type === 'champ' || type === 'potager') {
    shadow(g, W / 2 + 2, H / 2 + 2, W / 2, H / 2.2, 0.3);
    px(g, 0, 0, W, H, '#3a2e22');
    for (let y = 1; y < H; y += 4) { px(g, 1, y, W - 2, 2, '#4a3a2a'); px(g, 1, y + 2, W - 2, 1, '#2a2018'); }
    const n = Math.min(1, (opt.stock || 0) / (type === 'champ' ? 8 : 6));
    for (let y = 1; y < H - 1; y += 4) for (let x = 2; x < W - 2; x += 4) {
      px(g, x, y, 2, 2, '#3e5a2c'); px(g, x, y, 1, 1, '#5e8240');
      if (n > ((x * 7 + y * 3) % 10) / 10) px(g, x + 1, y + 1, 1, 1, type === 'champ' ? '#c8a060' : '#5a5ab0');
    }
    px(g, 0, 0, W, 1, '#5a4630'); px(g, 0, H - 1, W, 1, '#2a2018');
  } else if (type === 'clapier') {
    shadow(g, W / 2 + 3, H - 2, W / 2, 3, 0.45);
    px(g, 0, 2, W, H - 2, '#6a4a2a'); px(g, 0, 0, W, 3, '#4a4038'); px(g, 0, 0, W, 1, '#6a5e50');
    for (let x = 2; x < W - 2; x += 3) px(g, x, 4, 1, H - 6, '#3a2a1a');
    px(g, 5, 7, 3, 2, '#c8c0b0'); px(g, 14, 8, 3, 2, '#8a7a6a');
  } else if (type === 'puits') {
    shadow(g, W / 2 + 3, H - 3, W / 2, 3, 0.45);
    px(g, 2, 7, W - 4, H - 7, '#6a665e'); for (let x = 2; x < W - 2; x += 4) px(g, x, 7, 1, H - 7, '#4a4640');
    px(g, 4, 8, W - 8, 3, '#1a2a34');
    px(g, 2, 0, 2, 8, '#5a4030'); px(g, W - 4, 0, 2, 8, '#5a4030'); px(g, 0, 0, W, 2, '#7a5a38'); px(g, W / 2, 2, 1, 6, '#8a8a84');
  } else if (type === 'dortoir') {
    shadow(g, W / 2 + 4, H / 2 + 4, W / 2 + 1, H / 2, 0.45);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(g, x, y, 1, 1, y < H / 2 ? ((x >> 1) % 2 ? '#6a5438' : '#5e4a32') : ((x >> 1) % 2 ? '#4a3a26' : '#42341f'));
    px(g, 0, Math.floor(H / 2), W, 1, '#8a6a48'); px(g, 0, H - 1, W, 1, '#1e160e');
    px(g, W / 2 - 3, H - 7, 6, 7, '#2a1e14'); px(g, 6, H - 8, 4, 3, '#2b3a44'); px(g, W - 10, H - 8, 4, 3, '#2b3a44');
  } else if (type === 'palissade') {
    shadow(g, W / 2 + 3, H - 2, W / 2, 2, 0.4);
    for (let x = 0; x < W; x += 4) { px(g, x, 0, 4, H, '#6a4a2a'); px(g, x, 0, 1, H, '#8a6a42'); px(g, x + 1, 0, 2, 2, '#3a2a1a'); }
    px(g, 0, 4, W, 1, '#3a2a1a'); px(g, 0, H - 4, W, 1, '#3a2a1a');
  } else if (type === 'tour') {
    shadow(g, W / 2 + 6, H - 2, W / 2 + 2, 3, 0.4);
    px(g, 2, 6, 2, H - 6, '#5a4030'); px(g, W - 4, 6, 2, H - 6, '#5a4030');
    for (let y = 8; y < H; y += 4) px(g, 3, y, W - 6, 1, '#4a3424');
    px(g, 0, 0, W, 7, '#6a5038'); px(g, 2, 2, W - 4, 3, '#1a1612'); px(g, 0, 0, W, 1, '#8a6a48');
  } else if (type === 'forge') {
    shadow(g, W / 2 + 3, H - 2, W / 2, 3, 0.45);
    px(g, 0, 4, W, H - 4, '#5e5a52'); for (let y = 5; y < H; y += 3) px(g, 0, y, W, 1, '#4a4640');
    px(g, 3, 8, 8, 6, '#1a1210'); px(g, 4, 10, 6, 3, opt.lit === false ? '#3a1a10' : '#ff7a20'); px(g, 5, 11, 4, 1, '#ffd080');
    px(g, W - 9, 0, 5, 8, '#4a4640'); px(g, 14, 9, 8, 3, '#3a3a3a'); px(g, 15, 8, 6, 1, '#6a6a6a');
  } else if (type === 'radio') {
    shadow(g, W / 2 + 3, H - 2, W / 2, 3, 0.45);
    px(g, 2, H - 9, W - 4, 9, '#5a6058'); px(g, 4, H - 7, 6, 4, '#2a3a2a'); px(g, 5, H - 6, 2, 1, '#8aff8a'); px(g, 12, H - 7, 2, 2, '#c8a040');
    px(g, W / 2, 0, 1, H - 9, '#8a8e92'); px(g, W / 2 - 3, 2, 7, 1, '#8a8e92'); px(g, W / 2 - 2, 5, 5, 1, '#8a8e92'); px(g, W / 2, 0, 1, 1, '#e83a2a');
  }
  return c;
}
