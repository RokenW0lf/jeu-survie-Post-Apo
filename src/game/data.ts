/**
 * Données du jeu : objets, ressources de la carte, bâtiments, recettes, grand projet, arbre du savoir, lieux à découvrir.
 * Âges jouables : la préhistoire (le Feu sacré), le bronze (la Grande Forge), le fer (la Cité fortifiée) et les empires
 * (le Grand Aqueduc, avec l'eau qui coule dans les canaux), puis le Moyen Âge (la Cathédrale, avec la force des moulins
 * transmise par des arbres de bois).
 */

import type { Place } from './worlds';
export type ItemId = 'bois' | 'pierre' | 'silex' | 'baies' | 'fibres' | 'argile' | 'outil' | 'corde' | 'poterie'
  | 'cuivre' | 'etain' | 'charbon' | 'bronze' | 'outilb'
  | 'fer' | 'loupe' | 'barre' | 'clous' | 'outilf' | 'planche' | 'moellon' | 'roue'
  | 'ble' | 'farine' | 'pain' | 'chaux' | 'brique' | 'mortier'
  | 'acier' | 'verre' | 'vitrail' | 'taille' | 'cloche'
  | 'zinc' | 'laiton' | 'papier' | 'livre' | 'lentille' | 'rouage' | 'ressort' | 'horloge' | 'lunette'
  | 'coke' | 'tole' | 'rivet' | 'piston' | 'rail' | 'machvap' | 'loco1' | 'loco2' | 'wagon'
  | 'brut' | 'essence' | 'naphte' | 'goudron' | 'plastique' | 'caoutchouc' | 'moteur' | 'camion' | 'loco3' | 'bauxite' | 'alu' | 'fil' | 'bobine' | 'ampoule' | 'moteurel' | 'accu' | 'loco4'
  | 'uranium' | 'concentre' | 'enrichi' | 'graphite' | 'beton' | 'combustible' | 'dechet' | 'plutonium' | 'silicium' | 'transistor' | 'robot' | 'loco5'
  | 'cristal' | 'poussiere' | 'orichalque' | 'runev' | 'runehate' | 'runeabond' | 'runesobre' | 'elixir' | 'golem'
  | 'plaquette' | 'fibreo' | 'puce' | 'carte' | 'ecran' | 'ordi' | 'drone' | 'noyau'
  | 'nanotube' | 'deuterium' | 'supra' | 'holo' | 'androide'
  | 'ergol' | 'fusee' | 'donnee' | 'alliagez' | 'cristalpur'
  | 'iridium' | 'helium3' | 'eclair' | 'biogel' | 'cargo' | 'graine'
  | 'voile' | 'antimatiere' | 'neutronium' | 'coeuretoile'
  | 'cle' | 'matnoire' | 'filespace' | 'pacte'
  | 'instant' | 'matprog' | 'paradoxe' | 'eternite'
  | 'loi' | 'etincelle' | 'braise'
  | 'seve' | 'ambre' | 'obus'
  | 'gaz' | 'soufre' | 'obsidienne';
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
  cuivre: { id: 'cuivre', name: 'Minerai de cuivre', color: '#3a9a7a' },
  etain: { id: 'etain', name: 'Minerai d\'étain', color: '#a8b0b8' },
  charbon: { id: 'charbon', name: 'Charbon de bois', color: '#2a2622' },
  bronze: { id: 'bronze', name: 'Lingot de bronze', color: '#c08a3a' },
  outilb: { id: 'outilb', name: 'Outil de bronze', color: '#b07a30' },
  fer: { id: 'fer', name: 'Minerai de fer', color: '#8a4a32' },
  loupe: { id: 'loupe', name: 'Loupe de fer', color: '#5a4e48' },
  barre: { id: 'barre', name: 'Barre de fer', color: '#6a7078' },
  clous: { id: 'clous', name: 'Clous', color: '#7a8088' },
  outilf: { id: 'outilf', name: 'Outil de fer', color: '#7a8a98' },
  planche: { id: 'planche', name: 'Planche', color: '#c89a60' },
  moellon: { id: 'moellon', name: 'Moellon', color: '#a8a090' },
  roue: { id: 'roue', name: 'Roue cerclée', color: '#8a6038' },
  ble: { id: 'ble', name: 'Blé', color: '#d8b040' },
  farine: { id: 'farine', name: 'Farine', color: '#e8e0c8' },
  pain: { id: 'pain', name: 'Pain', color: '#c08040' },
  chaux: { id: 'chaux', name: 'Chaux', color: '#e8e4d8' },
  brique: { id: 'brique', name: 'Brique', color: '#b05a3a' },
  mortier: { id: 'mortier', name: 'Mortier', color: '#a8a49a' },
  acier: { id: 'acier', name: 'Acier', color: '#9ab0c0' },
  verre: { id: 'verre', name: 'Verre', color: '#a8d8d0' },
  vitrail: { id: 'vitrail', name: 'Vitrail', color: '#5a7ad0' },
  taille: { id: 'taille', name: 'Pierre sculptée', color: '#d8d0b8' },
  cloche: { id: 'cloche', name: 'Cloche', color: '#c8962e' },
  zinc: { id: 'zinc', name: 'Zinc', color: '#a8b4bc' },
  laiton: { id: 'laiton', name: 'Laiton', color: '#d8b040' },
  papier: { id: 'papier', name: 'Papier', color: '#efe6d0' },
  livre: { id: 'livre', name: 'Livre', color: '#8a3a2a' },
  lentille: { id: 'lentille', name: 'Lentille', color: '#bfe8f0' },
  rouage: { id: 'rouage', name: 'Rouage', color: '#c8a040' },
  ressort: { id: 'ressort', name: 'Ressort', color: '#8a98a8' },
  horloge: { id: 'horloge', name: 'Horloge', color: '#a0784a' },
  lunette: { id: 'lunette', name: 'Lunette', color: '#b08838' },
  coke: { id: 'coke', name: 'Coke', color: '#4a4a52' },
  tole: { id: 'tole', name: 'Tôle d\'acier', color: '#8a98a6' },
  rivet: { id: 'rivet', name: 'Rivets', color: '#6a7078' },
  piston: { id: 'piston', name: 'Piston', color: '#a0a8b0' },
  rail: { id: 'rail', name: 'Rail', color: '#5a6068' },
  machvap: { id: 'machvap', name: 'Machine à vapeur', color: '#3a4048' },
  loco1: { id: 'loco1', name: 'Locomotive à vapeur', color: '#2a2e34' },
  loco2: { id: 'loco2', name: 'Locomotive compound', color: '#2a4a3a' },
  wagon: { id: 'wagon', name: 'Wagon', color: '#7a5a3a' },
  brut: { id: 'brut', name: 'Pétrole brut', color: '#2a2430' },
  essence: { id: 'essence', name: 'Essence', color: '#d8a040' },
  naphte: { id: 'naphte', name: 'Naphte', color: '#8ab0a0' },
  goudron: { id: 'goudron', name: 'Bitume', color: '#24222a' },
  plastique: { id: 'plastique', name: 'Plastique', color: '#e0e4e8' },
  caoutchouc: { id: 'caoutchouc', name: 'Caoutchouc', color: '#34343a' },
  moteur: { id: 'moteur', name: 'Moteur', color: '#707a86' },
  camion: { id: 'camion', name: 'Camion', color: '#b04a3a' },
  loco3: { id: 'loco3', name: 'Locomotive diesel', color: '#c08030' },
  bauxite: { id: 'bauxite', name: 'Bauxite', color: '#b8603a' },
  alu: { id: 'alu', name: 'Aluminium', color: '#c8d0d8' },
  fil: { id: 'fil', name: 'Fil de cuivre', color: '#d08040' },
  bobine: { id: 'bobine', name: 'Bobine', color: '#c07030' },
  ampoule: { id: 'ampoule', name: 'Ampoule', color: '#f8e890' },
  moteurel: { id: 'moteurel', name: 'Moteur électrique', color: '#5a8ab0' },
  accu: { id: 'accu', name: 'Accumulateur', color: '#4a7a5a' },
  loco4: { id: 'loco4', name: 'Locomotive électrique', color: '#3a6ab0' },
  uranium: { id: 'uranium', name: 'Minerai d\'uranium', color: '#7a9a3a' },
  concentre: { id: 'concentre', name: 'Concentré d\'uranium', color: '#e0c030' },
  enrichi: { id: 'enrichi', name: 'Uranium enrichi', color: '#8af070' },
  graphite: { id: 'graphite', name: 'Graphite', color: '#3a3e46' },
  beton: { id: 'beton', name: 'Béton', color: '#b0aea6' },
  combustible: { id: 'combustible', name: 'Barre de combustible', color: '#5ad0a0' },
  dechet: { id: 'dechet', name: 'Déchet radioactif', color: '#d8b020' },
  plutonium: { id: 'plutonium', name: 'Plutonium', color: '#c060e0' },
  silicium: { id: 'silicium', name: 'Silicium', color: '#6a7a9a' },
  transistor: { id: 'transistor', name: 'Transistor', color: '#3a3a40' },
  robot: { id: 'robot', name: 'Robot', color: '#d05a40' },
  loco5: { id: 'loco5', name: 'Locomotive atomique', color: '#c0d8e0' },
  cristal: { id: 'cristal', name: 'Cristal d\'éther', color: '#80e0ff' },
  poussiere: { id: 'poussiere', name: 'Poussière d\'étoile', color: '#e0c8ff' },
  orichalque: { id: 'orichalque', name: 'Orichalque', color: '#f0a860' },
  runev: { id: 'runev', name: 'Rune vierge', color: '#a8a498' },
  runehate: { id: 'runehate', name: 'Rune de hâte', color: '#ff9a50' },
  runeabond: { id: 'runeabond', name: 'Rune d\'abondance', color: '#8af070' },
  runesobre: { id: 'runesobre', name: 'Rune de sobriété', color: '#70d0ff' },
  elixir: { id: 'elixir', name: 'Élixir', color: '#ff70b0' },
  golem: { id: 'golem', name: 'Golem', color: '#8a94a0' },
  plaquette: { id: 'plaquette', name: 'Plaquette de silicium', color: '#a0b0e0' },
  fibreo: { id: 'fibreo', name: 'Fibre optique', color: '#60f0d0' },
  puce: { id: 'puce', name: 'Puce', color: '#2e6a4a' },
  carte: { id: 'carte', name: 'Carte mère', color: '#3a9a5a' },
  ecran: { id: 'ecran', name: 'Écran', color: '#4ab0e8' },
  ordi: { id: 'ordi', name: 'Ordinateur', color: '#d8d4c4' },
  drone: { id: 'drone', name: 'Drone', color: '#5a6a80' },
  noyau: { id: 'noyau', name: 'Noyau pensant', color: '#ff70e0' },
  nanotube: { id: 'nanotube', name: 'Nanotube', color: '#4a5a6a' },
  deuterium: { id: 'deuterium', name: 'Deutérium', color: '#70b0ff' },
  supra: { id: 'supra', name: 'Supraconducteur', color: '#b0e8f8' },
  holo: { id: 'holo', name: 'Hologramme', color: '#50f0ff' },
  androide: { id: 'androide', name: 'Androïde', color: '#e8d0e0' },
  ergol: { id: 'ergol', name: 'Ergol', color: '#ffb060' },
  fusee: { id: 'fusee', name: 'Fusée', color: '#f0f0f4' },
  donnee: { id: 'donnee', name: 'Donnée stellaire', color: '#a0a8ff' },
  alliagez: { id: 'alliagez', name: 'Alliage d\'apesanteur', color: '#90e8d0' },
  cristalpur: { id: 'cristalpur', name: 'Cristal parfait', color: '#f0f8ff' },
  iridium: { id: 'iridium', name: 'Iridium', color: '#c8d0e0' },
  helium3: { id: 'helium3', name: 'Hélium 3', color: '#80f0ff' },
  eclair: { id: 'eclair', name: 'Éclair en bouteille', color: '#fff080' },
  biogel: { id: 'biogel', name: 'Biogel', color: '#ff90d0' },
  cargo: { id: 'cargo', name: 'Cargo', color: '#c0a070' },
  graine: { id: 'graine', name: 'Graine de monde', color: '#90ff90' },
  voile: { id: 'voile', name: 'Voile solaire', color: '#ffe8a0' },
  antimatiere: { id: 'antimatiere', name: 'Antimatière', color: '#d060ff' },
  neutronium: { id: 'neutronium', name: 'Neutronium', color: '#5a6090' },
  coeuretoile: { id: 'coeuretoile', name: 'Cœur d\'étoile', color: '#ffb040' },
  cle: { id: 'cle', name: 'Clé stellaire', color: '#80f0e0' },
  matnoire: { id: 'matnoire', name: 'Matière noire', color: '#4a3a7a' },
  filespace: { id: 'filespace', name: 'Fil d\'espace', color: '#b090ff' },
  pacte: { id: 'pacte', name: 'Pacte', color: '#f0e0b0' },
  instant: { id: 'instant', name: 'Instant', color: '#fff0b0' },
  matprog: { id: 'matprog', name: 'Matière programmable', color: '#ff90d0' },
  paradoxe: { id: 'paradoxe', name: 'Paradoxe', color: '#90ffe0' },
  eternite: { id: 'eternite', name: 'Éclat d\'éternité', color: '#ffffff' },
  loi: { id: 'loi', name: 'Loi', color: '#ffd9a0' },
  etincelle: { id: 'etincelle', name: 'Étincelle', color: '#ffb040' },
  braise: { id: 'braise', name: 'Braise', color: '#ff6a30' },
  seve: { id: 'seve', name: 'Sève', color: '#c8e040' },
  ambre: { id: 'ambre', name: 'Ambre', color: '#ffb020' },
  obus: { id: 'obus', name: 'Obus', color: '#5a6a50' },
  gaz: { id: 'gaz', name: 'Gaz naturel', color: '#70c8e8' },
  soufre: { id: 'soufre', name: 'Soufre', color: '#f0e040' },
  obsidienne: { id: 'obsidienne', name: 'Obsidienne', color: '#3a2e4a' },
};
export const ITEM_ORDER: ItemId[] = ['bois', 'pierre', 'silex', 'baies', 'fibres', 'argile', 'outil', 'corde', 'poterie', 'cuivre', 'etain', 'charbon', 'bronze', 'outilb', 'fer', 'loupe', 'barre', 'clous', 'outilf', 'planche', 'moellon', 'roue', 'ble', 'farine', 'pain', 'chaux', 'brique', 'mortier', 'acier', 'verre', 'vitrail', 'taille', 'cloche', 'zinc', 'laiton', 'papier', 'livre', 'lentille', 'rouage', 'ressort', 'horloge', 'lunette', 'coke', 'tole', 'rivet', 'piston', 'rail', 'machvap', 'loco1', 'loco2', 'wagon', 'brut', 'essence', 'naphte', 'goudron', 'plastique', 'caoutchouc', 'moteur', 'camion', 'loco3', 'bauxite', 'alu', 'fil', 'bobine', 'ampoule', 'moteurel', 'accu', 'loco4', 'uranium', 'concentre', 'enrichi', 'graphite', 'beton', 'combustible', 'dechet', 'plutonium', 'silicium', 'transistor', 'robot', 'loco5', 'cristal', 'poussiere', 'orichalque', 'runev', 'runehate', 'runeabond', 'runesobre', 'elixir', 'golem', 'plaquette', 'fibreo', 'puce', 'carte', 'ecran', 'ordi', 'drone', 'noyau', 'nanotube', 'deuterium', 'supra', 'holo', 'androide', 'ergol', 'fusee', 'donnee', 'alliagez', 'cristalpur', 'iridium', 'helium3', 'eclair', 'biogel', 'cargo', 'graine', 'voile', 'antimatiere', 'neutronium', 'coeuretoile', 'cle', 'matnoire', 'filespace', 'pacte', 'instant', 'matprog', 'paradoxe', 'eternite', 'loi', 'etincelle', 'braise', 'seve', 'ambre', 'obus', 'gaz', 'soufre', 'obsidienne'];
/** Ressources des terres lointaines (toundra, terres de feu) : utiles, jamais obligatoires. */
export const FAR_ITEMS: ItemId[] = ['gaz', 'soufre', 'obsidienne'];
/** Les liquides : seuls ils passent dans un oléoduc. */
export const LIQUIDS: ItemId[] = ['brut', 'essence', 'naphte', 'goudron', 'gaz'];

/** Ressources posées sur la carte (inépuisables) : récolte à la main ou par un bâtiment. */
export type NodeId = 'arbre' | 'rocher' | 'silex' | 'buisson' | 'herbes' | 'argile' | 'vcuivre' | 'vetain' | 'vfer' | 'tourbe' | 'vhouille' | 'vzinc' | 'nappe' | 'vbauxite' | 'vuranium' | 'pgaz' | 'solfatare' | 'coulee' | 'fumerolle'
  | 'viridium' | 'vhelium' | 'veclair' | 'vbiogel' | 'vorichalque' | 'vsilice' | 'vglace' | 'vseve';
export const NODES: Record<NodeId, { name: string; gives: ItemId; hard?: number }> = {
  arbre: { name: 'Arbre', gives: 'bois' },
  rocher: { name: 'Rocher', gives: 'pierre' },
  silex: { name: 'Affleurement de silex', gives: 'silex' },
  buisson: { name: 'Buisson de baies', gives: 'baies' },
  herbes: { name: 'Hautes herbes', gives: 'fibres' },
  argile: { name: 'Glaise', gives: 'argile' },
  vcuivre: { name: 'Veine de cuivre', gives: 'cuivre', hard: 1 },
  vetain: { name: 'Veine d\'étain', gives: 'etain', hard: 1 },
  vfer: { name: 'Veine de fer', gives: 'fer', hard: 2 },
  tourbe: { name: 'Tourbière', gives: 'charbon' },
  vhouille: { name: 'Veine de houille', gives: 'charbon', hard: 3 },
  vzinc: { name: 'Veine de zinc', gives: 'zinc', hard: 4 },
  nappe: { name: 'Nappe de pétrole', gives: 'brut' },
  vbauxite: { name: 'Veine de bauxite', gives: 'bauxite', hard: 5 },
  vuranium: { name: 'Veine d\'uranium', gives: 'uranium', hard: 6 },
  pgaz: { name: 'Poche de gaz', gives: 'gaz' },
  solfatare: { name: 'Solfatare', gives: 'soufre' },
  coulee: { name: 'Coulée d\'obsidienne', gives: 'obsidienne' },
  fumerolle: { name: 'Fumerolle', gives: 'soufre' },
  // autres mondes
  vseve: { name: 'Racines à sève', gives: 'seve' },
  viridium: { name: 'Affleurement d\'iridium', gives: 'iridium' },
  vhelium: { name: 'Poche d\'hélium 3', gives: 'helium3' },
  veclair: { name: 'Pierre à éclairs', gives: 'eclair' },
  vbiogel: { name: 'Source de biogel', gives: 'biogel' },
  vorichalque: { name: 'Filon d\'orichalque', gives: 'orichalque' },
  vsilice: { name: 'Sable de silicium', gives: 'silicium' },
  vglace: { name: 'Glace lourde', gives: 'deuterium' },
};
/** Les veines de la montagne et l'âge (index de grand projet) à partir duquel on sait les creuser. */
export const VEINS: NodeId[] = ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'];
/** Gisements cachés au début, et la découverte qui les fait apparaître. */
export const HIDDEN_BY: Partial<Record<NodeId, TechId>> = { vhouille: 'prospection', nappe: 'geologues', vbauxite: 'bauxite', vuranium: 'radio' };
/**
 * Dureté des veines et force des mines : une mine creuse à vitesse normale une veine de sa dureté, plus vite une veine
 * plus tendre (×1,5 pour un cran, ×2 pour deux et plus), très lentement une veine d'un cran plus dure (×0,25), et pas
 * du tout au-delà. Il faut donc la mine de son âge pour les minerais durs.
 */
/**
 * Locomotives : chacune a sa vitesse (cases par seconde) et le nombre de wagons qu'elle tire. Un wagon porte WAGON_CAP
 * objets. Les âges suivants ajouteront d'autres locomotives (diesel, électriques…) : une gare garde celle qu'on lui attelle.
 */
export const LOCOS: Partial<Record<ItemId, { speed: number; wagons: number; look: number }>> = {
  loco1: { speed: 5, wagons: 4, look: 1 },
  loco2: { speed: 8, wagons: 6, look: 2 },
  loco3: { speed: 11, wagons: 8, look: 3 },
  loco4: { speed: 15, wagons: 10, look: 4 },
  loco5: { speed: 20, wagons: 12, look: 5 },
};
export const WAGON_CAP = 20;
export const HARD_NAMES = ['', 'tendre', 'dure', 'très dure', 'extrêmement dure', 'à la limite du possible', 'inhumaine'];
export const digK = (dig: number, hard: number) => { const d = dig - hard; return d >= 2 ? 2 : d === 1 ? 1.5 : d === 0 ? 1 : d === -1 ? 0.25 : 0; };
export const VEIN_AGE: Partial<Record<NodeId, number>> = { vcuivre: 1, vetain: 1, vfer: 2, vhouille: 4, vzinc: 5, nappe: 7, vbauxite: 8, vuranium: 9, pgaz: 7, solfatare: 7, coulee: 7, fumerolle: 8, vsilice: 13, vglace: 13, viridium: 14, vhelium: 14, veclair: 14, vbiogel: 14, vorichalque: 14, vseve: 16 };
/** Gisements des autres mondes : la découverte qui y mène. */
export const NODE_TECH: Partial<Record<NodeId, TechId>> = { vsilice: 'fusees', vglace: 'fusees', viridium: 'cendre', vhelium: 'givre', veclair: 'foudremonde', vorichalque: 'foudremonde', vbiogel: 'verdance', vseve: 'selve' };

export type Cost = Partial<Record<ItemId, number>>;
/** `extra` : sous-produits qui sortent avec le produit principal (raffinage) ; si l'un n'est pas écoulé, tout s'arrête. */
export interface Recipe { inputs: Cost; output: ItemId; n: number; seconds: number; extra?: Cost }

export type BuildingId = 'camp' | 'sentier' | 'sentier2' | 'sentier3' | 'carrefour' | 'croisement' | 'pont' | 'trieur' | 'porte' | 'reserve' | 'grenier' | 'grenier2'
  | 'bucheron' | 'bucheron2' | 'carriere' | 'carriere2' | 'cueilleur' | 'cueilleur2' | 'glaisiere'
  | 'taille' | 'taille2' | 'tresseur' | 'four' | 'cercle'
  | 'mine' | 'mine2' | 'mine3' | 'mine4' | 'charbonniere' | 'fonderie' | 'fonderie2' | 'forge' | 'route' | 'grandeforge'
  | 'hutte' | 'maison' | 'grandemaison' | 'ruine'
  | 'basfourneau' | 'hautfourneau' | 'affinerie' | 'taillanderie' | 'clouterie' | 'scierie' | 'taillerie' | 'chaussee' | 'pontpierre' | 'entrepot' | 'maisonpierre' | 'remparts'
  | 'corderie' | 'charronnerie'
  | 'noria' | 'puits' | 'canal' | 'aqueduc' | 'champ' | 'meule' | 'boulangerie' | 'chaufour' | 'briqueterie' | 'gacheuse' | 'fontaine' | 'voie' | 'insula' | 'grandaqueduc'
  | 'arbre' | 'moulinvent' | 'moulineau' | 'minoterie' | 'scierie2' | 'martinet' | 'verrerie' | 'loge' | 'vitraux' | 'campanier' | 'colombage' | 'cathedrale'
  | 'tourbiere' | 'eboulis' | 'comptoir'
  | 'laitonnerie' | 'moulinpapier' | 'trefilerie' | 'ressortier' | 'tourneur' | 'horlogerie' | 'imprimerie' | 'optique' | 'lunetier' | 'hotel' | 'observatoire'
  | 'chaudiere' | 'tuyau' | 'cokerie' | 'laminoir' | 'riveterie' | 'convertisseur' | 'mecanique' | 'lamrails' | 'montage' | 'mine5' | 'immeuble' | 'gare'
  | 'voieferree' | 'remblai' | 'percee' | 'garemarch' | 'atelierloco' | 'atelierloco2' | 'atelierwagon' | 'remise' | 'voieunique'
  | 'derrick' | 'derrick2' | 'oleoduc' | 'citerne' | 'raffinerie' | 'craqueur' | 'petrochimie' | 'moteurfixe' | 'ateliermoteur' | 'chaineauto' | 'asphalte' | 'relais' | 'aerodrome' | 'atelierloco3' | 'mine6' | 'tour' | 'raffgeante' | 'centrale' | 'eolienne' | 'turbine' | 'poteau' | 'pylone' | 'relaistesla' | 'batterie' | 'cablerie' | 'bobineuse' | 'electrolyse' | 'ampoulerie' | 'usinemoteur' | 'usineaccu' | 'fourarc' | 'usinelec' | 'tapis' | 'lampadaire' | 'atelierloco4' | 'gratteciel' | 'mine7' | 'tourtesla'
  | 'parterre' | 'haie' | 'banc' | 'sapin' | 'statue' | 'obelisque' | 'phare' | 'globe' | 'arctriomphe'
  | 'betonniere' | 'graphiteur' | 'concentrateur' | 'centrifugeuse' | 'usinecombu' | 'reacteur' | 'surgenerateur' | 'refroid' | 'silodechet' | 'retraitement' | 'siliciere' | 'transistors' | 'usinerobot' | 'usinerobotisee' | 'mine8' | 'serre' | 'maglev' | 'citeatome' | 'atelierloco5' | 'coeuratome'
  | 'bucheron3' | 'bucheron4' | 'carriere3' | 'carriere4' | 'glaisiere2' | 'glaisiere3' | 'cueilleur3' | 'tropplein' | 'souterrain' | 'souterrain2' | 'puitsgaz' | 'soufriere' | 'geothermie' | 'cite'
  | 'briqueterie2' | 'moulinpapier2' | 'imprimerie2' | 'verrerie2' | 'chaufour2' | 'taillerie2' | 'boulangerie2'
  | 'harpe' | 'harpe2' | 'resonateur' | 'bassin' | 'cristalliere' | 'athanor' | 'forgeor' | 'graveur' | 'scriptorium' | 'alambic' | 'golemerie' | 'cairn' | 'portail' | 'riviere' | 'tourmage' | 'follets' | 'arbremonde'
  | 'salleblanche' | 'etireuse' | 'graveuse' | 'usinecarte' | 'ecranerie' | 'montageordi' | 'usinedrone' | 'noyauterie' | 'fabnum' | 'serveur' | 'serveur2' | 'panneau' | 'ruche' | 'ruche2' | 'coffreoffre' | 'coffredemande' | 'tourconnect' | 'ecrangeant' | 'calculateur'
  | 'nanoforge' | 'distillateur' | 'cryoforge' | 'holographe' | 'bioforge' | 'tokamak' | 'vactube' | 'megabloc' | 'mine9' | 'ferme' | 'cairn2' | 'neon' | 'arcologie'
  | 'ergolerie' | 'fuseerie' | 'pasdetir' | 'rectenna' | 'tournuage' | 'ascenseur'
  | 'chantiernaval' | 'semoir' | 'biodome' | 'tokamak2' | 'batterie2' | 'jardinmonde' | 'terraformeur'
  | 'voilerie' | 'canonvoile' | 'heliophare' | 'collisionneur' | 'pressestellaire' | 'forgeetoile' | 'tourastre' | 'petitsoleil' | 'dyson'
  | 'clefferie' | 'filature' | 'trounoir' | 'devoreuse' | 'citemonde' | 'orrery' | 'porteetoiles'
  | 'sablier' | 'matricier' | 'boucle' | 'perpetuel' | 'coeurfixe' | 'germe' | 'maisontoujours' | 'cadran' | 'forgetemps'
  | 'tablelois' | 'couveuse' | 'soufflet' | 'aurore' | 'foyer19' | 'galets' | 'nouveaufeu'
  | 'gardien' | 'plateforme' | 'voilure' | 'condenseur' | 'laboorb' | 'radiateur' | 'forgeorb' | 'fourorb' | 'satmeteo' | 'satcom' | 'satgps' | 'miroirorb' | 'oeilorb' | 'foreuse' | 'excavatrice' | 'bouclier' | 'magma' | 'foyerg' | 'paratonnerre' | 'jardinerie' | 'arbrepile'
  | 'soute' | 'silomonde' | 'antenne' | 'glissiere' | 'module' | 'anneau' | 'aeroponie' | 'voilemere' | 'radiateur2' | 'grappin' | 'salleorb' | 'hublot' | 'chaine' | 'abri' | 'citadelle' | 'champignons' | 'coeurmagma' | 'hautlave' | 'verrelave' | 'pressenoire' | 'dome' | 'statuelave' | 'piste' | 'igloo' | 'palaisglace' | 'serreaurore' | 'fondoir' | 'eoliennegel' | 'pilehe3' | 'distilgel' | 'cryousine' | 'brasserie' | 'soleilglace' | 'sculpturegel' | 'filporteur' | 'cagemaison' | 'ilevolante' | 'jardinnuages' | 'cerfvolant' | 'grandmat' | 'electrolyseur' | 'jarre' | 'cerveau' | 'arcporteur' | 'lanterneorage' | 'liane' | 'maisonarbre' | 'canopee' | 'verger' | 'gouttiere' | 'mainverte' | 'foretpile' | 'pressoir' | 'tisserande' | 'matrice' | 'grandejardin' | 'fleurgeante' | 'convoi' | 'fortin' | 'bastion' | 'potager' | 'racinepompe' | 'tournesol' | 'bruleseve' | 'muracier' | 'murambre' | 'sentinelle' | 'crachefeu' | 'rayonneur' | 'arcforet' | 'mortier' | 'armurerie' | 'ambrerie' | 'filtre' | 'reparateur' | 'frelonniere' | 'balise' | 'trophee' | 'sablierambre' | 'tourambre';
export type Category = 'recolte' | 'transport' | 'energie' | 'ateliers' | 'clan' | 'defense';
export const CATEGORIES: { id: Category; name: string; icon: string }[] = [
  { id: 'recolte', name: 'Récolte', icon: '🪓' },
  { id: 'transport', name: 'Transport', icon: '👣' },
  { id: 'energie', name: 'Eau, force', icon: '💧' },
  { id: 'ateliers', name: 'Ateliers', icon: '⚒' },
  { id: 'clan', name: 'Clan', icon: '⛺' },
  { id: 'defense', name: 'Défense', icon: '🛡' },
];
/**
 * Sous-catégories du menu de construction : chaque catégorie est rangée par familles de bâtiments, dans l'ordre du jeu.
 * Un bâtiment absent d'ici tombe dans « Autres » de sa catégorie.
 */
export const SUBCATS: { id: string; cat: Category; name: string; list: BuildingId[] }[] = [
  { id: 'bois', cat: 'recolte', name: 'Bois, pierre', list: ['bucheron', 'bucheron2', 'bucheron3', 'bucheron4', 'carriere', 'carriere2', 'carriere3', 'carriere4'] },
  { id: 'vivres', cat: 'recolte', name: 'Champs', list: ['cueilleur', 'cueilleur2', 'cueilleur3', 'champ', 'serre', 'ferme'] },
  { id: 'mines', cat: 'recolte', name: 'Mines, argile', list: ['glaisiere', 'glaisiere2', 'glaisiere3', 'mine', 'mine2', 'mine3', 'mine4', 'mine5', 'mine6', 'mine7', 'mine8', 'mine9', 'devoreuse', 'tourbiere'] },
  { id: 'petrole', cat: 'recolte', name: 'Pétrole', list: ['derrick', 'derrick2'] },
  { id: 'lointain', cat: 'recolte', name: 'Terres lointaines', list: ['puitsgaz', 'soufriere'] },
  { id: 'sentiers', cat: 'transport', name: 'Routes', list: ['sentier', 'sentier2', 'sentier3', 'route', 'chaussee', 'voie', 'asphalte', 'tapis', 'maglev', 'riviere', 'vactube'] },
  { id: 'liquides', cat: 'transport', name: 'Oléoducs', list: ['oleoduc', 'citerne'] },
  { id: 'aiguillages', cat: 'transport', name: 'Aiguillages', list: ['carrefour', 'croisement', 'trieur', 'tropplein'] },
  { id: 'ponts', cat: 'transport', name: 'Ponts, tunnels', list: ['pont', 'pontpierre', 'souterrain', 'souterrain2'] },
  { id: 'ferre', cat: 'transport', name: 'Chemin de fer', list: ['voieferree', 'voieunique', 'garemarch', 'remise'] },
  { id: 'terrassement', cat: 'transport', name: 'Terrassement', list: ['remblai', 'percee'] },
  { id: 'sorties', cat: 'transport', name: 'Sorties, dépôts', list: ['porte', 'reserve', 'comptoir', 'relais', 'aerodrome', 'portail'] },
  { id: 'drones', cat: 'transport', name: 'Drones', list: ['ruche', 'ruche2', 'coffreoffre', 'coffredemande'] },
  { id: 'orbite', cat: 'transport', name: 'Orbite', list: ['pasdetir', 'canonvoile', 'plateforme'] },
  { id: 'eau', cat: 'energie', name: 'Eau', list: ['noria', 'puits', 'canal', 'aqueduc'] },
  { id: 'force', cat: 'energie', name: 'Force', list: ['moulinvent', 'moulineau', 'arbre', 'ressortier', 'moteurfixe'] },
  { id: 'vapeur', cat: 'energie', name: 'Vapeur', list: ['chaudiere', 'tuyau'] },
  { id: 'elec', cat: 'energie', name: 'Électricité', list: ['centrale', 'turbine', 'eolienne', 'geothermie', 'panneau', 'tokamak', 'tokamak2', 'rectenna', 'heliophare', 'trounoir', 'coeurfixe', 'aurore', 'poteau', 'pylone', 'relaistesla', 'batterie', 'batterie2'] },
  { id: 'atome', cat: 'energie', name: 'Atome', list: ['reacteur', 'surgenerateur', 'refroid', 'silodechet'] },
  { id: 'mana', cat: 'energie', name: 'Mana', list: ['harpe', 'harpe2', 'resonateur', 'bassin'] },
  { id: 'calcul', cat: 'energie', name: 'Calcul', list: ['serveur', 'serveur2'] },
  { id: 'fibres', cat: 'ateliers', name: 'Bois, fibres', list: ['tresseur', 'corderie', 'scierie', 'scierie2'] },
  { id: 'pierre', cat: 'ateliers', name: 'Pierre', list: ['taille', 'taille2', 'taillerie', 'taillerie2', 'loge'] },
  { id: 'metal', cat: 'ateliers', name: 'Métal', list: ['charbonniere', 'fonderie', 'fonderie2', 'forge', 'basfourneau', 'hautfourneau', 'affinerie', 'martinet', 'campanier', 'laitonnerie', 'trefilerie'] },
  { id: 'outils', cat: 'ateliers', name: 'Outils', list: ['taillanderie', 'clouterie', 'charronnerie', 'tourneur', 'horlogerie'] },
  { id: 'industrie', cat: 'ateliers', name: 'Industrie', list: ['cokerie', 'convertisseur', 'laminoir', 'riveterie', 'mecanique', 'lamrails', 'montage', 'atelierloco', 'atelierloco2', 'atelierloco3', 'atelierloco4', 'atelierloco5'] },
  { id: 'chimie', cat: 'ateliers', name: 'Chimie', list: ['raffinerie', 'craqueur', 'petrochimie'] },
  { id: 'moteurs', cat: 'ateliers', name: 'Moteurs', list: ['ateliermoteur', 'chaineauto', 'usinemoteur'] },
  { id: 'electrique', cat: 'ateliers', name: 'Électriques', list: ['cablerie', 'bobineuse', 'electrolyse', 'ampoulerie', 'usineaccu', 'fourarc', 'usinelec', 'usinerobotisee', 'fabnum'] },
  { id: 'atomes', cat: 'ateliers', name: 'Uranium, béton', list: ['betonniere', 'graphiteur', 'concentrateur', 'centrifugeuse', 'usinecombu', 'retraitement'] },
  { id: 'electronique', cat: 'ateliers', name: 'Électronique', list: ['siliciere', 'transistors', 'usinerobot'] },
  { id: 'arcanes', cat: 'ateliers', name: 'Arcanes', list: ['cristalliere', 'athanor', 'forgeor', 'graveur', 'scriptorium', 'alambic', 'golemerie'] },
  { id: 'numerique', cat: 'ateliers', name: 'Numérique', list: ['salleblanche', 'etireuse', 'graveuse', 'usinecarte', 'ecranerie', 'montageordi', 'usinedrone', 'noyauterie'] },
  { id: 'neo', cat: 'ateliers', name: 'Ère néo', list: ['nanoforge', 'distillateur', 'cryoforge', 'holographe', 'bioforge'] },
  { id: 'espace', cat: 'ateliers', name: 'Espace', list: ['ergolerie', 'fuseerie', 'chantiernaval', 'semoir'] },
  { id: 'etoiles', cat: 'ateliers', name: 'Étoiles', list: ['voilerie', 'collisionneur', 'pressestellaire', 'forgeetoile'] },
  { id: 'mursd', cat: 'defense', name: 'Murs', list: ['muracier', 'murambre'] },
  { id: 'tourelles', cat: 'defense', name: 'Tourelles', list: ['sentinelle', 'crachefeu', 'rayonneur', 'arcforet', 'mortier'] },
  { id: 'soutien', cat: 'defense', name: 'Soutien', list: ['reparateur', 'filtre', 'frelonniere', 'balise'] },
  { id: 'orbitea', cat: 'ateliers', name: 'Orbite', list: ['laboorb', 'forgeorb', 'fourorb', 'radiateur'] },
  { id: 'mondes', cat: 'energie', name: 'Autres mondes', list: ['voilure', 'condenseur', 'magma', 'bouclier', 'foyerg', 'paratonnerre', 'arbrepile', 'jardinerie', 'miroirorb', 'antenne', 'voilemere', 'coeurmagma', 'dome', 'fondoir', 'eoliennegel', 'pilehe3', 'soleilglace', 'cerfvolant', 'grandmat', 'gouttiere', 'foretpile', 'grandejardin', 'racinepompe', 'tournesol', 'bruleseve'] },
  { id: 'foreuses', cat: 'recolte', name: 'Autres mondes', list: ['foreuse', 'excavatrice'] },
  { id: 'sats', cat: 'clan', name: 'Satellites', list: ['satmeteo', 'satcom', 'satgps', 'oeilorb', 'gardien'] },
  { id: 'galaxie', cat: 'ateliers', name: 'Galaxie', list: ['clefferie', 'filature'] },
  { id: 'temps', cat: 'ateliers', name: 'Temps', list: ['sablier', 'sablierambre', 'matricier', 'boucle', 'perpetuel'] },
  { id: 'genese', cat: 'ateliers', name: 'Genèse', list: ['tablelois', 'couveuse', 'soufflet'] },
  { id: 'savoir', cat: 'ateliers', name: 'Papier, livres', list: ['moulinpapier', 'moulinpapier2', 'imprimerie', 'imprimerie2', 'optique', 'lunetier'] },
  { id: 'argile', cat: 'ateliers', name: 'Argile, verre', list: ['four', 'chaufour', 'chaufour2', 'briqueterie', 'briqueterie2', 'gacheuse', 'verrerie', 'verrerie2', 'vitraux'] },
  { id: 'cuisine', cat: 'ateliers', name: 'Vivres', list: ['meule', 'minoterie', 'boulangerie', 'boulangerie2'] },
  { id: 'logements', cat: 'clan', name: 'Logements', list: ['tourambre', 'hutte', 'maison', 'grandemaison', 'maisonpierre', 'insula', 'colombage', 'hotel', 'immeuble', 'tour', 'gratteciel', 'citeatome', 'tourmage', 'tourconnect', 'megabloc', 'tournuage', 'biodome', 'tourastre', 'citemonde', 'maisontoujours', 'foyer19'] },
  { id: 'greniers', cat: 'clan', name: 'Réserves', list: ['grenier', 'grenier2', 'entrepot'] },
  { id: 'village', cat: 'clan', name: 'Village', list: ['fontaine', 'lampadaire', 'cairn', 'cairn2'] },
  { id: 'embellir', cat: 'clan', name: 'Embellir', list: ['parterre', 'haie', 'sapin', 'banc', 'follets', 'ecrangeant', 'neon', 'jardinmonde', 'petitsoleil', 'orrery', 'cadran', 'galets', 'germe', 'statue', 'obelisque', 'phare', 'globe', 'arctriomphe'] },
  { id: 'projets', cat: 'clan', name: 'Grands projets', list: ['cercle', 'grandeforge', 'remparts', 'grandaqueduc', 'cathedrale', 'observatoire', 'gare', 'raffgeante', 'tourtesla', 'coeuratome', 'arbremonde', 'calculateur', 'arcologie', 'ascenseur', 'terraformeur', 'dyson', 'porteetoiles', 'forgetemps', 'nouveaufeu'] },
];
/** Tourelle : portée (et portée minimale), dégâts, tirs par seconde, zone, rebonds, munitions (force de chacune), tirs par munition. `siege` : tire aussi sur les nids. */
export interface Gun { range: number; min?: number; dmg: number; rate: number; kind: 'balle' | 'flamme' | 'rayon' | 'arc' | 'obus'; aoe?: number; chain?: number; ammo?: Cost; shots?: number; siege?: boolean }
export interface BuildingDef {
  id: BuildingId; name: string; desc: string; cost: Cost; cat: Category | null;
  kind: 'turret' | 'wall' | 'barracks' | 'hub' | 'path' | 'split' | 'junction' | 'bridge' | 'sorter' | 'unloader' | 'store' | 'grenier' | 'extractor' | 'machine' | 'site' | 'house' | 'ruin'
    | 'germe' | 'canal' | 'well' | 'fountain' | 'axle' | 'mill' | 'gate' | 'depot' | 'spring' | 'boiler' | 'pipe' | 'rail' | 'station' | 'terra' | 'remise' | 'pole' | 'gen' | 'accu' | 'lamp' | 'decor' | 'reactor' | 'cooler' | 'silo' | 'harp' | 'pool' | 'golems' | 'portal' | 'server' | 'hive' | 'offer' | 'ask' | 'pad' | 'launcher' | 'aura' | 'sat';
  /** Mondes où il se construit (absent : partout). */
  worlds?: Place[];
  /** Selve : solidité (sinon d'après la taille), tourelle, frelons abrités. */
  hp?: number; gun?: Gun; units?: number;
  /** Satellite : ce qu'il donne à tous les mondes. */
  sat?: 'extract' | 'research' | 'path' | 'beam' | 'eye';
  /** Chauffe dans le vide : a besoin de Radiateurs. */
  hot?: boolean;
  /** Logement : nombre de villageois qu'il abrite. */
  housing?: number;
  /** Se règle sur une ressource (sortie du camp, trieur). */
  filter?: boolean;
  /** Passerelle : portée (cases). */
  range?: number;
  /** Extracteur : ressources exploitées, temps (s) par objet pour UNE ressource, rayon et maximum compté (bûcheron). */
  nodes?: NodeId[]; period?: number; radius?: number; maxN?: number;
  /** Mine : force de creusement (comparée à la dureté des veines, voir `digK`). */
  dig?: number;
  recipe?: Recipe;
  /** Machine à plusieurs modèles (atelier ferroviaire) : le joueur choisit lequel fabriquer (`b.ri`). */
  recipes?: Recipe[];
  /** Voie à sens unique : les trains ne la parcourent que dans le sens de sa flèche (`b.o8`, 8 directions). */
  oneway?: boolean;
  size?: number;
  /**
   * Forme spéciale (ligne, L, croix…), dessinée tournée vers l'est : 'X' une case, 'O' la case qui sort (vers l'avant),
   * '.' rien. Elle tourne avec le bâtiment. Sans forme : un carré de `size` cases.
   */
  shape?: string[];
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
  /**
   * Fourneau (âge du fer) : temps (s) pour monter en chauffe. Froid, il tourne à 15 % ; il chauffe tant qu'il travaille
   * et refroidit dès qu'il s'arrête (matières qui manquent, sortie bouchée) : il faut le nourrir sans interruption.
   */
  heat?: number;
  /**
   * L'eau (âge des empires) : `waterOut` = ce qu'une source (noria, puits) donne par seconde, `water` = ce qu'un bâtiment
   * demande. Les canaux relient sources et bâtiments en réseaux ; dans un réseau, si la demande dépasse ce que donnent
   * les sources, tous les bâtiments qui boivent ralentissent d'autant. `nearWater` : doit toucher l'eau (noria).
   */
  waterOut?: number; water?: number; nearWater?: boolean;
  /**
   * La force (Moyen Âge) : `powerOut` = ce qu'un moulin fournit, `power` = ce qu'une machine demande. Les arbres de
   * transmission relient moulins et machines en réseaux. Sans force, une machine qui en demande s'arrête ; avec une
   * partie seulement, elle tourne d'autant. Le moulin à vent suit le vent (il change lentement), le moulin à eau la part
   * d'eau qu'il reçoit de son réseau de canaux.
   */
  powerOut?: number; power?: number; wind?: boolean;
  /**
   * La pression (vapeur) : `steamOut` = vapeur que donne une chaudière à pleine pression, `steam` = ce qu'une machine
   * demande. Les tuyaux relient chaudières et machines. Une chaudière brûle du charbon (ou du coke, qui dure plus
   * longtemps, `burn` secondes par charbon), boit de l'eau, et monte en pression lentement. Dans un réseau, si les
   * chaudières donnent plus qu'il ne faut, la SURPRESSION fait tourner les machines plus vite (jusqu'à +25 %).
   */
  steamOut?: number; steam?: number; burn?: number;
  /** Carburants d'un moteur ou d'une centrale : secondes de marche à plein régime par unité. */
  fuel?: Cost;
  /** Monument débloqué par ce nombre de grands défis accomplis. */
  chal?: number;
  /** N'accepte que les liquides (oléoduc, citerne). */
  liquid?: boolean;
  /** Réserve, citerne : place. */
  cap?: number;
  /** Dépôt (comptoir, relais routier, aérodrome) : charge, vitesse, place, essence brûlée par voyage (prise au camp), vol. */
  haul?: { load: number; speed: number; cap: number; fuel?: number; fly?: boolean };
  /**
   * L'électricité : `elecOut` = ce que donne une centrale, `elec` = ce que demande une machine. Les poteaux se relient
   * tout seuls entre eux (`wire` cases) et branchent tout ce qui est à moins de `reach` cases. Dans un réseau, si on
   * demande plus que ce que donnent les centrales et les batteries, la tension chute et tout ralentit fortement.
   */
  elec?: number; elecOut?: number; wire?: number; reach?: number; store?: number;
  /** Se pose sur ce gisement-là (géothermie sur une fumerolle). */
  onNode?: NodeId;
  /** Arcanes : mana bu (`mana`) ou donné (`manaOut`) par seconde, réserve ajoutée (`manaCap`), golems qui aident à bâtir. */
  mana?: number; manaOut?: number; manaCap?: number; golems?: number;
  /**
   * Numérique : `calcOut` = calcul donné par un serveur, `calc` = ce qu'un bâtiment demande (une ruche). Chaque machine
   * programmée ou servie par drones en prend 1. Ruche : `drones` qu'elle abrite, dans un rayon `reach`.
   */
  calcOut?: number; calc?: number; drones?: number;
  /** Centrale : secondes pour monter à pleine puissance (6 par défaut). */
  slow?: number;
  /** Reçoit le courant des miroirs en orbite. */
  beam?: boolean;
  /** Vit de la lumière de l'essaim de Dyson. */
  /** Garde l'heure vraie : la vitesse du temps ne l'accélère pas. */
  real?: boolean;
  lum?: boolean;
  /** Panneau solaire : suit le soleil (nuit : presque rien). */
  sun?: boolean;
  /** Atome : à cette distance au moins des maisons et du camp. */
  away?: number;
  /** Terrassement : se pose seulement sur ce terrain, l'eau (remblai) ou la montagne (percée) ; achevé, il change le sol pour toujours. */
  terrain?: 'water' | 'mountain';
  /** Grand ressort (Renaissance) : force mise en réserve (force × secondes), rendue quand les moulins faiblissent. */
  spring?: number;
  /** Découverte du savoir qui le débloque (aucune = connu dès le début). */
  tech?: TechId;
}
const B = (d: Omit<BuildingDef, 'family' | 'tier' | 'look'> & Partial<Pick<BuildingDef, 'family' | 'tier' | 'look'>>): BuildingDef => ({ family: d.id, tier: 1, look: 1, ...d });
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  camp: B({ id: 'camp', name: 'Camp du clan', desc: 'Tout ce qui arrive ici entre dans les réserves du clan, dans la limite de leur place. Des greniers collés au camp agrandissent les réserves.', cost: {}, cat: null, kind: 'hub', size: 3, build: 0 }),
  sentier: B({ id: 'sentier', name: 'Sentier', desc: 'Les porteurs y font avancer les objets dans le sens de la marche.', cost: { pierre: 1 }, cat: 'transport', kind: 'path', speed: 1.1, family: 'sentier', build: 0.6 }),
  sentier2: B({ id: 'sentier2', name: 'Sentier battu', desc: 'Un sentier tassé et bordé de pierres : les objets y vont presque deux fois plus vite. Se pose par-dessus un sentier.', cost: { pierre: 2 }, cat: 'transport', kind: 'path', speed: 2, family: 'sentier', tier: 2, look: 2, build: 0.8, tech: 'battu' }),
  sentier3: B({ id: 'sentier3', name: 'Chemin de rondins', desc: 'Des rondins posés en travers : le plus rapide des chemins de cet âge. Se pose par-dessus un sentier.', cost: { bois: 2, pierre: 1 }, cat: 'transport', kind: 'path', speed: 3, family: 'sentier', tier: 3, look: 3, build: 1, tech: 'rondins' }),
  carrefour: B({ id: 'carrefour', name: 'Carrefour', desc: 'Répartit ce qui arrive, à tour de rôle, entre les sentiers qui en partent. Touche-le pour réserver une sortie à une ressource : elle n\'ira que là, et le reste partira par les autres sorties.', cost: { pierre: 4, bois: 2 }, cat: 'transport', kind: 'split', speed: 1.6, build: 1.5, tech: 'chemins' }),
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
  // ---- âge du bronze
  mine: B({ id: 'mine', name: 'Mine', desc: 'Au pied d\'une montagne : pics de pierre et de cuivre pour les veines tendres (cuivre, étain), dans un rayon d\'une case (jusqu\'à 4). Le fer, plus dur, ne vient qu\'au compte-gouttes : il faut une mine plus forte. Elle extrait le minerai qu\'elle creuse le mieux.', dig: 1, cost: { bois: 40, pierre: 30, outil: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc'], period: 9, radius: 1, maxN: 4, build: 12, tech: 'mines' }),
  mine2: B({ id: 'mine2', name: 'Mine étayée', desc: 'Galeries étayées et outils de bronze : rayon de 2 cases (jusqu\'à 8 veines), plus rapide ; creuse le fer à vitesse normale et le cuivre ou l\'étain encore plus vite. Se pose par-dessus une mine.', dig: 2, cost: { bois: 80, pierre: 60, outilb: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc'], period: 6, radius: 2, maxN: 8, family: 'mine', tier: 2, look: 2, build: 18, tech: 'etais' }),
  mine3: B({ id: 'mine3', name: 'Mine à galeries', desc: 'Pics et coins de fer, rails de bois et wagonnets : rayon de 2 cases (jusqu\'à 8 veines). Creuse la houille à vitesse normale, le fer une fois et demie plus vite, le cuivre et l\'étain deux fois plus vite. Se pose par-dessus une mine.', cost: { pierre: 150, planche: 60, outilf: 12, barre: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc'], dig: 3, period: 5, radius: 2, maxN: 8, family: 'mine', tier: 3, look: 3, build: 24, tech: 'galeries' }),
  mine4: B({ id: 'mine4', name: 'Puits à treuil', desc: 'Un chevalement et un treuil entraîné par la force (arbre de transmission) remontent le minerai du fond : rayon de 3 cases (jusqu\'à 12 veines). Creuse le zinc à vitesse normale et tout le reste plus vite. Demande 2 ⚙ de force. Se pose par-dessus une mine.', cost: { planche: 150, barre: 60, corde: 40, moellon: 40 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc'], dig: 4, power: 2, period: 4, radius: 3, maxN: 12, family: 'mine', tier: 4, look: 4, build: 32, tech: 'chevalements' }),
  charbonniere: B({ id: 'charbonniere', name: 'Charbonnière', desc: 'Une meule de bois qui couve sous la terre : 3 bois → 1 charbon de bois.', cost: { bois: 30, pierre: 20, argile: 10 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { bois: 3 }, output: 'charbon', n: 1, seconds: 6 }, build: 10, tech: 'charbon' }),
  fonderie: B({ id: 'fonderie', name: 'Fonderie', desc: 'Fond le cuivre et l\'étain au charbon : 2 cuivre + 1 étain + 1 charbon → 1 lingot de bronze.', cost: { pierre: 60, argile: 30, outil: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { cuivre: 2, etain: 1, charbon: 1 }, output: 'bronze', n: 1, seconds: 8 }, build: 16, tech: 'fonte' }),
  fonderie2: B({ id: 'fonderie2', name: 'Grande fonderie', desc: 'Soufflets en peau et creusets doubles : deux fois plus rapide. Se pose par-dessus une fonderie.', cost: { pierre: 150, bronze: 30, corde: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { cuivre: 2, etain: 1, charbon: 1 }, output: 'bronze', n: 1, seconds: 4 }, family: 'fonderie', tier: 2, look: 2, build: 24, tech: 'soufflets' }),
  forge: B({ id: 'forge', name: 'Forge', desc: 'Martèle le bronze et l\'emmanche : 1 bronze + 1 bois → 1 outil de bronze.', cost: { pierre: 60, bronze: 10, bois: 30 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { bronze: 1, bois: 1 }, output: 'outilb', n: 1, seconds: 6 }, build: 16, tech: 'forge' }),
  route: B({ id: 'route', name: 'Route dallée', desc: 'Des dalles jointes, pour les chariots à bras : 4 cases par seconde. Se pose par-dessus un sentier.', cost: { pierre: 3 }, cat: 'transport', kind: 'path', speed: 4, family: 'sentier', tier: 4, look: 4, build: 1.2, tech: 'routes' }),
  grandeforge: B({ id: 'grandeforge', name: 'Grande Forge', desc: 'Le chantier du grand projet de l\'âge du bronze. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', size: 3, build: 0 }),
  // ---- le village : des logements pour les villageois (bâtiments sur plusieurs cases)
  hutte: B({ id: 'hutte', name: 'Hutte d\'habitation', desc: 'Abrite 3 villageois. Sans logement libre, le clan ne grandit plus. Bâtie au loin, elle sert d\'avant-poste : les bâtisseurs travaillent autour. (2 × 2 cases)', cost: { bois: 30, pierre: 10 }, cat: 'clan', kind: 'house', size: 2, housing: 3, build: 8 }),
  maison: B({ id: 'maison', name: 'Maison longue', desc: 'Une grande maison de bois et de chaume : abrite 8 villageois. (3 × 3 cases)', cost: { bois: 140, pierre: 60, corde: 15 }, cat: 'clan', kind: 'house', size: 3, housing: 8, family: 'maison', build: 20, tech: 'familles2' }),
  grandemaison: B({ id: 'grandemaison', name: 'Maison de maître', desc: 'Pierre et bronze : abrite 14 villageois. Se pose par-dessus une maison longue. (3 × 3 cases)', cost: { bois: 300, pierre: 250, bronze: 25, poterie: 20 }, cat: 'clan', kind: 'house', size: 3, housing: 14, family: 'maison', tier: 2, look: 2, build: 30, tech: 'familles4' }),
  ruine: B({ id: 'ruine', name: 'Ruine', desc: 'Les vestiges d\'un peuple ancien. Restaure-les en y amenant des ressources par des sentiers.', cost: {}, cat: null, kind: 'ruin', size: 3, build: 0 }),
  // ---- âge du fer
  basfourneau: B({ id: 'basfourneau', name: 'Bas fourneau', desc: 'Une tour d\'argile où le minerai rougit dans le charbon : 2 minerai de fer + 2 charbon → 1 loupe de fer. Il doit monter en chauffe (40 s) et refroidit s\'il manque de quoi travailler : nourris-le sans arrêt.', cost: { pierre: 120, argile: 80, outilb: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { fer: 2, charbon: 2 }, output: 'loupe', n: 1, seconds: 9 }, heat: 40, build: 20, tech: 'fourneau' }),
  hautfourneau: B({ id: 'hautfourneau', name: 'Haut fourneau', desc: 'Une tour de pierre et ses soufflets : 2 minerai + 1 charbon → 1 loupe, trois fois plus vite. Il met longtemps à chauffer (90 s) : un vrai monstre à garder allumé. Se pose par-dessus un bas fourneau et s\'étend sur 2 × 2 cases.', cost: { moellon: 160, barre: 40, argile: 120 }, cat: 'ateliers', kind: 'machine', size: 2, recipe: { inputs: { fer: 2, charbon: 1 }, output: 'loupe', n: 1, seconds: 3 }, heat: 90, family: 'basfourneau', tier: 2, look: 2, build: 40, tech: 'hautfourneau' }),
  affinerie: B({ id: 'affinerie', name: 'Forge d\'affinage', desc: 'On martèle la loupe brûlante pour en chasser les scories : 1 loupe + 1 charbon → 1 barre de fer.', cost: { pierre: 100, bronze: 30, outilb: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { loupe: 1, charbon: 1 }, output: 'barre', n: 1, seconds: 6 }, build: 18, tech: 'affinage' }),
  taillanderie: B({ id: 'taillanderie', name: 'Taillanderie', desc: 'L\'atelier des outils de fer : 1 barre + 1 planche → 1 outil de fer.', cost: { moellon: 60, barre: 20, planche: 30 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { barre: 1, planche: 1 }, output: 'outilf', n: 1, seconds: 7 }, build: 20, tech: 'taillanderie' }),
  clouterie: B({ id: 'clouterie', name: 'Clouterie', desc: 'Un cloutier tire et frappe le fer : 1 barre → 1 sac de clous.', cost: { moellon: 40, barre: 15, planche: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { barre: 1 }, output: 'clous', n: 1, seconds: 3 }, build: 14, tech: 'clous' }),
  scierie: B({ id: 'scierie', name: 'Scierie', desc: 'Un hangar, une grande scie de long et ses deux scieurs : 2 bois → 1 planche. (2 × 2 cases)', cost: { bois: 120, outilb: 15, corde: 20 }, cat: 'ateliers', kind: 'machine', size: 2, recipe: { inputs: { bois: 2 }, output: 'planche', n: 1, seconds: 3 }, build: 14, tech: 'scie' }),
  taillerie: B({ id: 'taillerie', name: 'Taille de pierre', desc: 'Des tailleurs équarrissent les blocs : 3 pierre → 1 moellon.', cost: { pierre: 150, outilb: 15 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { pierre: 3 }, output: 'moellon', n: 1, seconds: 4 }, build: 14, tech: 'moellons' }),
  chaussee: B({ id: 'chaussee', name: 'Chaussée pavée', desc: 'Pavés de moellons et caniveaux : 5,5 cases par seconde. Se pose par-dessus un sentier.', cost: { moellon: 1, pierre: 1 }, cat: 'transport', kind: 'path', speed: 5.5, family: 'sentier', tier: 5, look: 5, build: 1.4, tech: 'chaussees' }),
  pontpierre: B({ id: 'pontpierre', name: 'Pont de pierre', desc: 'Une arche de moellons : relie une autre arche jusqu\'à 8 cases plus loin, dans le même sens. Se pose par-dessus une passerelle.', cost: { moellon: 12, barre: 4 }, cat: 'transport', kind: 'bridge', range: 8, speed: 3, family: 'pont', tier: 2, look: 2, build: 8, tech: 'pontspierre' }),
  entrepot: B({ id: 'entrepot', name: 'Entrepôt', desc: 'Une halle de charpente clouée et de tuiles : +2 000 de place. Se pose par-dessus un grenier et s\'étend sur 2 × 2 cases.', cost: { planche: 200, moellon: 120, clous: 60 }, cat: 'clan', kind: 'grenier', size: 2, room: 2000, family: 'grenier', tier: 3, look: 3, build: 30, tech: 'charpente' }),
  maisonpierre: B({ id: 'maisonpierre', name: 'Maison de pierre', desc: 'Murs de moellons et charpente clouée : abrite 24 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { moellon: 220, planche: 160, clous: 80 }, cat: 'clan', kind: 'house', size: 3, housing: 24, family: 'maison', tier: 3, look: 3, build: 40, tech: 'maisonspierre' }),
  corderie: B({ id: 'corderie', name: 'Corderie', desc: 'Une longue allée où l\'on file et tord la corde en marchant : 2 fibres → 1 corde, bien plus vite qu\'au tresseur. En ligne sur 4 cases : la corde sort au bout.', cost: { planche: 60, bois: 80, barre: 6 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], recipe: { inputs: { fibres: 2 }, output: 'corde', n: 1, seconds: 1.5 }, build: 18, tech: 'corderie' }),
  charronnerie: B({ id: 'charronnerie', name: 'Charronnerie', desc: 'Le charron assemble moyeu, rayons et jante, puis le forgeron cercle la roue de fer : 2 planches + 1 barre + 2 clous + 1 corde → 1 roue cerclée. En L sur 3 cases.', cost: { planche: 80, moellon: 40, barre: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XO', 'X.'], recipe: { inputs: { planche: 2, barre: 1, clous: 2, corde: 1 }, output: 'roue', n: 1, seconds: 8 }, build: 22, tech: 'charron' }),
  // ---- âge des empires : l'eau
  noria: B({ id: 'noria', name: 'Noria', desc: 'Une grande roue à godets au bord de l\'eau : elle monte 4 d\'eau par seconde dans les canaux. À poser contre l\'eau.', cost: { planche: 40, barre: 6, clous: 20 }, cat: 'energie', kind: 'well', waterOut: 4, nearWater: true, build: 14, tech: 'irrigation' }),
  puits: B({ id: 'puits', name: 'Puits', desc: 'Un puits maçonné, n\'importe où : 1 d\'eau par seconde, pour un réseau loin de la rivière.', cost: { moellon: 30, corde: 10 }, cat: 'energie', kind: 'well', waterOut: 1, build: 10, tech: 'puits' }),
  canal: B({ id: 'canal', name: 'Canal', desc: 'Une rigole de pierre. Les canaux qui se touchent forment un réseau : l\'eau des sources y va à tous les bâtiments qui boivent et qui les touchent. On ne marche pas dessus (pas d\'objets).', cost: { pierre: 2, argile: 1 }, cat: 'energie', kind: 'canal', build: 0.8, tech: 'irrigation' }),
  aqueduc: B({ id: 'aqueduc', name: 'Pile d\'aqueduc', desc: 'Une arche porte l\'eau par-dessus tout : deux piles alignées, jusqu\'à 6 cases l\'une de l\'autre, se relient. Elles touchent aussi les canaux à leur pied.', cost: { moellon: 8, mortier: 4 }, cat: 'energie', kind: 'canal', range: 6, build: 6, tech: 'aqueducs' }),
  champ: B({ id: 'champ', name: 'Champ irrigué', desc: 'Du blé qui pousse tout seul s\'il est arrosé : 1 blé toutes les 5 s, avec 1 d\'eau par seconde (sans eau, presque rien). (3 × 3 cases)', cost: { bois: 40, outilf: 4 }, cat: 'recolte', kind: 'machine', size: 3, water: 1, recipe: { inputs: {}, output: 'ble', n: 1, seconds: 5 }, build: 12, tech: 'irrigation' }),
  meule: B({ id: 'meule', name: 'Meule à grain', desc: 'Un âne tourne la meule : 2 blé → 1 farine.', cost: { pierre: 80, planche: 20, corde: 10 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { ble: 2 }, output: 'farine', n: 1, seconds: 4 }, build: 12, tech: 'meunerie' }),
  boulangerie: B({ id: 'boulangerie', name: 'Boulangerie', desc: 'Pétrin et four à pain : 1 farine + 1 bois → 1 pain, avec un peu d\'eau (0,5/s). Un pain nourrit un villageois trois repas. (2 × 2 cases)', cost: { brique: 80, planche: 40, barre: 10 }, cat: 'ateliers', kind: 'machine', size: 2, water: 0.5, recipe: { inputs: { farine: 1, bois: 1 }, output: 'pain', n: 1, seconds: 5 }, build: 20, tech: 'boulangerie' }),
  chaufour: B({ id: 'chaufour', name: 'Four à chaux', desc: 'On cuit la pierre calcaire jusqu\'à la chaux : 2 pierre + 1 charbon → 1 chaux. Il doit chauffer (30 s), comme un fourneau.', cost: { moellon: 50, argile: 40, barre: 4 }, cat: 'ateliers', kind: 'machine', heat: 30, recipe: { inputs: { pierre: 2, charbon: 1 }, output: 'chaux', n: 1, seconds: 5 }, build: 16, tech: 'chaux' }),
  briqueterie: B({ id: 'briqueterie', name: 'Briqueterie', desc: 'Moules, séchoir et four en ligne sur 3 cases : 2 argile → 1 brique, avec un peu d\'eau (0,5/s). La brique sort au bout.', cost: { planche: 50, moellon: 30, outilf: 6 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], water: 0.5, recipe: { inputs: { argile: 2 }, output: 'brique', n: 1, seconds: 3 }, build: 18, tech: 'briques' }),
  gacheuse: B({ id: 'gacheuse', name: 'Fosse à mortier', desc: 'On gâche la chaux, l\'argile et l\'eau en T sur 4 cases : 1 chaux + 1 argile → 1 mortier, avec 1 d\'eau par seconde.', cost: { moellon: 40, planche: 30, outilf: 4 }, cat: 'ateliers', kind: 'machine', shape: ['X.', 'XO', 'X.'], water: 1, recipe: { inputs: { chaux: 1, argile: 1 }, output: 'mortier', n: 1, seconds: 3 }, build: 16, tech: 'mortier' }),
  fontaine: B({ id: 'fontaine', name: 'Fontaine publique', desc: 'Une fontaine en croix au cœur du village : arrosée (1 d\'eau/s), elle attire des familles (+8 logements) et les naissances vont 30 % plus vite.', cost: { moellon: 60, mortier: 30, brique: 30 }, cat: 'clan', kind: 'fountain', shape: ['.X.', 'XOX', '.X.'], water: 1, build: 20, tech: 'fontaines' }),
  voie: B({ id: 'voie', name: 'Voie dallée', desc: 'Une voie bâtie sur un lit de mortier : 7,5 cases par seconde. Se pose par-dessus un sentier.', cost: { moellon: 1, mortier: 1 }, cat: 'transport', kind: 'path', speed: 7.5, family: 'sentier', tier: 6, look: 6, build: 1.6, tech: 'voies' }),
  insula: B({ id: 'insula', name: 'Insula', desc: 'Un immeuble de briques à étages : abrite 40 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { brique: 400, mortier: 200, planche: 150 }, cat: 'clan', kind: 'house', size: 3, housing: 40, family: 'maison', tier: 4, look: 4, build: 50, tech: 'insulae' }),
  grandaqueduc: B({ id: 'grandaqueduc', name: 'Grand Aqueduc', desc: 'Le chantier du grand projet de l\'âge des empires : des arches sur 5 × 2 cases. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', shape: ['XXXXX', 'XXXXX'], build: 0 }),
  // ---- Moyen Âge : la force des moulins
  arbre: B({ id: 'arbre', name: 'Arbre de transmission', desc: 'Un long axe de bois sur ses paliers : les arbres qui se touchent relient moulins et machines en un réseau de force. On ne marche pas dessus.', cost: { planche: 2, barre: 1 }, cat: 'energie', kind: 'axle', build: 1, tech: 'engrenages' }),
  moulinvent: B({ id: 'moulinvent', name: 'Moulin à vent', desc: 'Ses ailes donnent jusqu\'à 12 de force, selon le vent qui forcit et retombe. (2 × 2 cases)', cost: { planche: 120, barre: 20, corde: 40, moellon: 60 }, cat: 'energie', kind: 'mill', size: 2, powerOut: 12, wind: true, build: 30, tech: 'moulins' }),
  moulineau: B({ id: 'moulineau', name: 'Moulin à eau', desc: 'Une roue à aubes : 10 de force, régulière, s\'il reçoit ses 2 d\'eau par seconde d\'un réseau de canaux. (2 × 2 cases)', cost: { planche: 140, barre: 30, moellon: 80 }, cat: 'energie', kind: 'mill', size: 2, powerOut: 10, water: 2, build: 30, tech: 'moulins' }),
  minoterie: B({ id: 'minoterie', name: 'Moulin à farine', desc: 'Les meules tournent à la force des moulins (3) : 1 blé → 1 farine, très vite. Se pose par-dessus une meule et s\'étend sur 2 × 2 cases.', cost: { moellon: 80, planche: 60, barre: 10 }, cat: 'ateliers', kind: 'machine', size: 2, power: 3, recipe: { inputs: { ble: 1 }, output: 'farine', n: 1, seconds: 1.2 }, family: 'meule', tier: 2, look: 2, build: 24, tech: 'minoterie' }),
  scierie2: B({ id: 'scierie2', name: 'Scierie à force', desc: 'Une lame qui monte et descend à la force des moulins (4) : 2 bois → 1 planche, trois fois plus vite. Se pose par-dessus une scierie. (2 × 2 cases)', cost: { planche: 80, barre: 20, moellon: 40 }, cat: 'ateliers', kind: 'machine', size: 2, power: 4, recipe: { inputs: { bois: 2 }, output: 'planche', n: 1, seconds: 1 }, family: 'scierie', tier: 2, look: 2, build: 26, tech: 'scieries' }),
  martinet: B({ id: 'martinet', name: 'Martinet', desc: 'Un énorme marteau soulevé par la force (6) bat le fer au charbon jusqu\'à l\'acier : 2 barres + 2 charbon → 1 acier. (2 × 2 cases)', cost: { moellon: 100, planche: 60, barre: 40 }, cat: 'ateliers', kind: 'machine', size: 2, power: 6, recipe: { inputs: { barre: 2, charbon: 2 }, output: 'acier', n: 1, seconds: 4 }, build: 30, tech: 'acier' }),
  verrerie: B({ id: 'verrerie', name: 'Verrerie', desc: 'Un four à verre qui doit chauffer (45 s) : 2 pierre + 1 chaux + 1 charbon → 1 verre.', cost: { brique: 80, moellon: 40, barre: 6 }, cat: 'ateliers', kind: 'machine', heat: 45, recipe: { inputs: { pierre: 2, chaux: 1, charbon: 1 }, output: 'verre', n: 1, seconds: 5 }, recipes: [{ inputs: { pierre: 2, chaux: 1, charbon: 1 }, output: 'verre', n: 1, seconds: 5 }, { inputs: { obsidienne: 1 }, output: 'verre', n: 3, seconds: 4 }], build: 22, tech: 'verre' }),
  loge: B({ id: 'loge', name: 'Loge des tailleurs', desc: 'L\'atelier des sculpteurs de la cathédrale, en U sur 5 cases. Les scies et les tours tournent à la force (4) : 2 moellons + 1 outil de fer → 1 pierre sculptée.', cost: { moellon: 120, planche: 80, barre: 20 }, cat: 'ateliers', kind: 'machine', shape: ['X.X', 'XOX'], power: 4, recipe: { inputs: { moellon: 2, outilf: 1 }, output: 'taille', n: 1, seconds: 4 }, build: 30, tech: 'sculpture' }),
  vitraux: B({ id: 'vitraux', name: 'Atelier des vitraux', desc: 'On peint le verre et on le sertit dans le fer : 2 verre + 1 barre + 1 chaux → 1 vitrail. Sur 2 cases.', cost: { planche: 60, verre: 20, barre: 10 }, cat: 'ateliers', kind: 'machine', shape: ['XO'], recipe: { inputs: { verre: 2, barre: 1, chaux: 1 }, output: 'vitrail', n: 1, seconds: 6 }, build: 20, tech: 'vitraux' }),
  campanier: B({ id: 'campanier', name: 'Fonderie de cloches', desc: 'Une fosse de coulée et son four (chauffe 60 s) : 6 bronze + 2 argile + 2 charbon → 1 cloche. Le vieux bronze sert encore ! (2 × 2 cases)', cost: { brique: 120, moellon: 60, acier: 10 }, cat: 'ateliers', kind: 'machine', size: 2, heat: 60, recipe: { inputs: { bronze: 6, argile: 2, charbon: 2 }, output: 'cloche', n: 1, seconds: 12 }, build: 30, tech: 'cloches' }),
  colombage: B({ id: 'colombage', name: 'Maison à colombages', desc: 'Trois étages de pans de bois sur un rez-de-chaussée de pierre : abrite 60 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { planche: 400, moellon: 200, clous: 200, brique: 100 }, cat: 'clan', kind: 'house', size: 3, housing: 60, family: 'maison', tier: 5, look: 5, build: 60, tech: 'colombages' }),
  cathedrale: B({ id: 'cathedrale', name: 'Cathédrale', desc: 'Le chantier du grand projet du Moyen Âge, sur 4 × 4 cases. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', size: 4, build: 0 }),
  // ---- Renaissance : laiton (zinc des steppes), papier et livres, ressorts et horloges, optique ; le Grand Observatoire
  laitonnerie: B({ id: 'laitonnerie', name: 'Fonderie de laiton', desc: 'Un four à creusets où le cuivre et le zinc fondent ensemble : 2 cuivre + 1 zinc → 2 laiton. Le zinc vient des veines des steppes. Fourneau : il doit chauffer. (2 × 2 cases)', cost: { brique: 120, moellon: 80, acier: 20 }, cat: 'ateliers', kind: 'machine', size: 2, heat: 40, recipe: { inputs: { cuivre: 2, zinc: 1 }, output: 'laiton', n: 2, seconds: 4 }, build: 30, tech: 'laiton' }),
  moulinpapier: B({ id: 'moulinpapier', name: 'Moulin à papier', desc: 'Des maillets battus par la force (3) réduisent le bois en pâte dans l\'eau (1) : 2 bois → 1 papier. (2 × 2 cases)', cost: { planche: 100, moellon: 60, acier: 10 }, cat: 'ateliers', kind: 'machine', size: 2, water: 1, power: 3, recipe: { inputs: { bois: 2 }, output: 'papier', n: 1, seconds: 2 }, build: 30, tech: 'papier' }),
  trefilerie: B({ id: 'trefilerie', name: 'Tréfilerie', desc: 'On étire l\'acier en fil puis on l\'enroule : 1 acier → 2 ressorts. Demande de la force (3).', cost: { moellon: 40, planche: 30, acier: 20 }, cat: 'ateliers', kind: 'machine', power: 3, recipe: { inputs: { acier: 1 }, output: 'ressort', n: 2, seconds: 3 }, build: 20, tech: 'ressorts' }),
  ressortier: B({ id: 'ressortier', name: 'Grand ressort', desc: 'Un énorme ressort d\'acier qu\'on remonte quand les moulins donnent plus de force qu\'il n\'en faut, et qui la rend quand le vent tombe : il garde jusqu\'à 600 de force × seconde. Se relie aux arbres de transmission.', cost: { acier: 60, ressort: 20, planche: 40 }, cat: 'energie', kind: 'spring', spring: 600, build: 24, tech: 'ressorts' }),
  tourneur: B({ id: 'tourneur', name: 'Tour à rouages', desc: 'Un tour de précision entraîné par la force (2) taille les dents dans le laiton : 1 laiton → 2 rouages.', cost: { planche: 40, acier: 10, laiton: 10 }, cat: 'ateliers', kind: 'machine', power: 2, recipe: { inputs: { laiton: 1 }, output: 'rouage', n: 2, seconds: 3 }, build: 20, tech: 'horlogerie' }),
  horlogerie: B({ id: 'horlogerie', name: 'Horlogerie', desc: 'Les horlogers assemblent rouages et ressorts dans une caisse de bois : 3 rouages + 1 ressort + 1 planche → 1 horloge. Force (4). (2 × 2 cases)', cost: { taille: 40, laiton: 30, verre: 20 }, cat: 'ateliers', kind: 'machine', size: 2, power: 4, recipe: { inputs: { rouage: 3, ressort: 1, planche: 1 }, output: 'horloge', n: 1, seconds: 8 }, build: 36, tech: 'horlogerie' }),
  imprimerie: B({ id: 'imprimerie', name: 'Imprimerie', desc: 'La presse, les casses de caractères et l\'encre de suie, sur une ligne de 3 cases : 3 papier + 1 charbon → 1 livre. Force (4). Les livres font avancer le savoir.', cost: { planche: 80, acier: 20, laiton: 10 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], power: 4, recipe: { inputs: { papier: 3, charbon: 1 }, output: 'livre', n: 1, seconds: 4 }, build: 30, tech: 'imprimerie' }),
  optique: B({ id: 'optique', name: 'Atelier d\'optique', desc: 'On meule et on polit le verre en lentilles, sur un tour entraîné par la force (2) : 2 verre → 1 lentille.', cost: { planche: 40, laiton: 10, verre: 10 }, cat: 'ateliers', kind: 'machine', power: 2, recipe: { inputs: { verre: 2 }, output: 'lentille', n: 1, seconds: 4 }, build: 20, tech: 'optique' }),
  lunetier: B({ id: 'lunetier', name: 'Lunetier', desc: 'Le lunetier monte les lentilles dans des tubes de laiton, avec des rouages pour viser : 2 lentilles + 2 laiton + 2 rouages → 1 lunette.', cost: { taille: 30, laiton: 20 }, cat: 'ateliers', kind: 'machine', recipe: { inputs: { lentille: 2, laiton: 2, rouage: 2 }, output: 'lunette', n: 1, seconds: 10 }, build: 24, tech: 'lunettes' }),
  hotel: B({ id: 'hotel', name: 'Hôtel particulier', desc: 'Une demeure de pierre sculptée à arcades et grandes fenêtres : abrite 80 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { taille: 60, brique: 120, verre: 30, laiton: 10 }, cat: 'clan', kind: 'house', size: 3, housing: 80, family: 'maison', tier: 6, look: 6, build: 70, tech: 'hotels' }),
  observatoire: B({ id: 'observatoire', name: 'Grand Observatoire', desc: 'Le chantier du grand projet de la Renaissance, sur 5 × 5 cases. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', size: 5, build: 0 }),
  // ---- Vapeur : chaudières et tuyaux (la pression), coke, tôle, rivets, pistons, rails, machines à vapeur ; la Gare monumentale
  chaudiere: B({ id: 'chaudiere', name: 'Chaudière', desc: 'Un foyer de briques sous une cuve d\'acier rivetée : elle brûle le charbon (ou le coke, deux fois et demie plus durable) qu\'on lui apporte par sentier, boit de l\'eau (1, par un canal) et donne 8 de vapeur quand elle est montée en pression (30 s). Les tuyaux portent la vapeur aux machines. (2 × 2 cases)', cost: { brique: 120, acier: 40, moellon: 40 }, cat: 'energie', kind: 'boiler', size: 2, water: 1, steamOut: 8, burn: 4, build: 30, tech: 'chaudieres' }),
  tuyau: B({ id: 'tuyau', name: 'Tuyau', desc: 'Porte la vapeur d\'une chaudière aux machines qui en demandent, de case en case.', cost: { acier: 2, brique: 1 }, cat: 'energie', kind: 'pipe', build: 1, tech: 'chaudieres' }),
  cokerie: B({ id: 'cokerie', name: 'Cokerie', desc: 'Des fours fermés cuisent la houille sans flamme : 3 charbon → 2 coke. Le coke brûle bien plus longtemps dans les chaudières et sert à faire l\'acier. Fourneau : il doit chauffer. (2 × 2 cases)', cost: { brique: 160, moellon: 60, acier: 20 }, cat: 'ateliers', kind: 'machine', size: 2, heat: 30, recipe: { inputs: { charbon: 3 }, output: 'coke', n: 2, seconds: 4 }, build: 30, tech: 'coke' }),
  laminoir: B({ id: 'laminoir', name: 'Laminoir', desc: 'De lourds cylindres entraînés par la vapeur (4) écrasent l\'acier en feuilles : 2 acier → 1 tôle. (2 × 2 cases)', cost: { brique: 100, acier: 60, planche: 60 }, cat: 'ateliers', kind: 'machine', size: 2, steam: 4, recipe: { inputs: { acier: 2 }, output: 'tole', n: 1, seconds: 3 }, build: 30, tech: 'laminoir' }),
  riveterie: B({ id: 'riveterie', name: 'Riveterie', desc: 'Une presse à vapeur (2) frappe les barres en rivets : 1 barre → 6 rivets.', cost: { brique: 30, acier: 20 }, cat: 'ateliers', kind: 'machine', steam: 2, recipe: { inputs: { barre: 1 }, output: 'rivet', n: 6, seconds: 3 }, build: 16, tech: 'laminoir' }),
  convertisseur: B({ id: 'convertisseur', name: 'Convertisseur', desc: 'Une cornue d\'acier où l\'on souffle de l\'air dans la fonte avec la vapeur (6) : 3 fer + 1 coke → 3 acier, bien plus vite que le martinet. Fourneau : il doit chauffer. (2 × 2 cases)', cost: { brique: 200, acier: 80, moellon: 60 }, cat: 'ateliers', kind: 'machine', size: 2, heat: 40, steam: 6, recipe: { inputs: { fer: 3, coke: 1 }, output: 'acier', n: 3, seconds: 4 }, build: 36, tech: 'convertisseur' }),
  mecanique: B({ id: 'mecanique', name: 'Atelier de mécanique', desc: 'Tours et perceuses à vapeur (4), sur une ligne de 3 cases : 1 tôle + 2 rouages + 4 rivets → 1 piston. Le piston sort au bout.', cost: { brique: 80, acier: 40, tole: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], steam: 4, recipe: { inputs: { tole: 1, rouage: 2, rivet: 4 }, output: 'piston', n: 1, seconds: 6 }, build: 30, tech: 'pistons' }),
  lamrails: B({ id: 'lamrails', name: 'Train de laminoir à rails', desc: 'Une longue ligne de cylindres à vapeur (6) sur 4 cases : 3 acier → 2 rails.', cost: { brique: 150, acier: 80, tole: 30 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], steam: 6, recipe: { inputs: { acier: 3 }, output: 'rail', n: 2, seconds: 5 }, build: 40, tech: 'rails' }),
  montage: B({ id: 'montage', name: 'Atelier de montage', desc: 'Une grande halle sur 2 × 3 cases, ponts roulants à vapeur (8) : 2 pistons + 3 tôles + 10 rivets + 1 horloge (le régulateur) → 1 machine à vapeur.', cost: { brique: 300, acier: 120, tole: 60, verre: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XXX', 'XXO'], steam: 8, recipe: { inputs: { piston: 2, tole: 3, rivet: 10, horloge: 1 }, output: 'machvap', n: 1, seconds: 12 }, build: 60, tech: 'machines' }),
  mine5: B({ id: 'mine5', name: 'Mine à vapeur', desc: 'Une maison des machines de briques et sa haute cheminée : la pompe à vapeur (4) vide l\'eau du fond et le treuil remonte le minerai. Rayon de 3 cases (jusqu\'à 12 veines), creuse toutes les veines connues plus vite. Se pose par-dessus une mine.', cost: { brique: 200, acier: 60, tole: 20, moellon: 60 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite'], dig: 5, steam: 4, period: 3, radius: 3, maxN: 12, family: 'mine', tier: 5, look: 5, build: 40, tech: 'minesvap' }),
  immeuble: B({ id: 'immeuble', name: 'Immeuble ouvrier', desc: 'Quatre étages de briques, balcons de fonte et toits de tôle : abrite 120 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { brique: 400, tole: 40, acier: 60, verre: 60 }, cat: 'clan', kind: 'house', size: 3, housing: 120, family: 'maison', tier: 7, look: 7, build: 80, tech: 'immeubles' }),
  voieferree: B({ id: 'voieferree', name: 'Voie ferrée', desc: 'Des rails sur des traverses : les trains y roulent, tout droit ou en diagonale. Une voie se raccorde aux voies et aux gares qui la touchent, même par un coin. Sur l\'eau, pose d\'abord un Remblai ; dans la montagne, creuse d\'abord une Percée.', cost: { rail: 1, planche: 2 }, cat: 'transport', kind: 'rail', build: 2, tech: 'rails' }),
  remblai: B({ id: 'remblai', name: 'Remblai', desc: 'Des piles et un tablier de pierre sur l\'eau, même profonde : la case devient une terre ferme pour toujours. On y pose ensuite ce qu\'on veut (une voie ferrée, un sentier, un atelier…). Ton chef et les caravanes y passent.', cost: { moellon: 10, acier: 2 }, cat: 'transport', kind: 'terra', terrain: 'water', build: 8, tech: 'rails' }),
  percee: B({ id: 'percee', name: 'Percée', desc: 'On creuse la montagne au pic et à la poudre : la case devient une galerie pour toujours. On y pose ensuite ce qu\'on veut (une voie ferrée, un sentier…). Ton chef et les caravanes y passent.', cost: { outilf: 2, coke: 6 }, cat: 'transport', kind: 'terra', terrain: 'mountain', build: 14, tech: 'tunnels' }),
  garemarch: B({ id: 'garemarch', name: 'Gare de marchandises', desc: 'Un quai, une halle et une grue. Ce qu\'on lui apporte par sentier attend les trains qui chargent ici ; ce que les trains y déchargent entre dans les réserves si elle touche le camp (ou un grenier relié), sinon sort par sa flèche. Les lignes se règlent dans les remises à trains. (2 × 2 cases)', cost: { brique: 120, tole: 30, rail: 10 }, cat: 'transport', kind: 'station', size: 2, build: 30, tech: 'trains' }),
  atelierloco: B({ id: 'atelierloco', name: 'Atelier ferroviaire', desc: 'Une longue halle sur 4 cases, fosse et pont roulant à vapeur (6) : on y construit les trains. Touche-le pour choisir le modèle : locomotive à vapeur (5 cases/s, 4 wagons) ou wagon (20 objets). Amélioré, il saura faire d\'autres locomotives.', cost: { brique: 250, acier: 100, tole: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], steam: 6, recipe: { inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, recipes: [{ inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }], family: 'atelierloco', tier: 1, build: 50, tech: 'trains' }),
  atelierloco2: B({ id: 'atelierloco2', name: 'Atelier ferroviaire compound', desc: 'L\'atelier ferroviaire amélioré (vapeur 8) : en plus de la locomotive à vapeur et des wagons, il construit la locomotive compound (8 cases/s, 6 wagons). Se pose par-dessus l\'atelier ferroviaire.', cost: { brique: 300, acier: 150, tole: 80, verre: 30 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], steam: 8, recipe: { inputs: { machvap: 2, tole: 8, piston: 4, horloge: 1 }, output: 'loco2', n: 1, seconds: 24 }, recipes: [{ inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, { inputs: { machvap: 2, tole: 8, piston: 4, horloge: 1 }, output: 'loco2', n: 1, seconds: 24 }, { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }], family: 'atelierloco', tier: 2, look: 2, build: 60, tech: 'compound' }),
  atelierwagon: B({ id: 'atelierwagon', name: 'Atelier des wagons (ancien)', desc: 'L\'ancien atelier des wagons : il marche encore, mais l\'Atelier ferroviaire fait maintenant les wagons aussi.', cost: { brique: 120, acier: 40, planche: 80 }, cat: 'ateliers', kind: 'machine', size: 2, steam: 4, recipe: { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }, build: 30, tech: 'trains' }),
  remise: B({ id: 'remise', name: 'Remise à trains', desc: 'Un abri de briques au bout d\'une voie : il range UN train. Touche-la pour atteler une locomotive et des wagons (pris au camp), puis choisir sa ligne : la gare où il charge et la gare où il décharge. Autant de remises, autant de trains. (2 cases)', cost: { brique: 80, planche: 60, rail: 4 }, cat: 'transport', kind: 'remise', shape: ['XX'], build: 24, tech: 'trains' }),
  voieunique: B({ id: 'voieunique', name: 'Voie à sens unique', desc: 'Une voie ferrée où les trains ne roulent que dans le sens de la flèche (tracée dans le sens du geste ; l\'outil Tourner la fait pivoter). Avec deux voies à sens unique côte à côte, les trains se croisent sans s\'attendre.', cost: { rail: 1, planche: 2 }, cat: 'transport', kind: 'rail', oneway: true, build: 2, tech: 'trains' }),
  gare: B({ id: 'gare', name: 'Gare monumentale', desc: 'Le chantier du grand projet de l\'âge de la vapeur, sur 6 × 6 cases. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', size: 6, build: 0 }),
  // ---- Pétrole : le raffinage (un brut donne plusieurs produits, il faut tous les écouler), moteurs, camions, avions ; la Raffinerie géante
  derrick: B({ id: 'derrick', name: 'Derrick', desc: 'Une tour de bois et d\'acier au-dessus d\'une nappe : le pétrole jaillit. Rayon de 2 cases (jusqu\'à 8 cases de nappe). Le pétrole est un liquide : il voyage par oléoduc, mais aussi en barils sur n\'importe quel sentier.', cost: { planche: 80, acier: 60, tole: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['nappe'], period: 9, radius: 2, maxN: 8, build: 26, tech: 'derricks' }),
  derrick2: B({ id: 'derrick2', name: 'Pompe à balancier', desc: 'Un balancier entraîné par la force (4) hoche la tête jour et nuit. Rayon de 3 cases (jusqu\'à 14 cases de nappe), plus rapide. Se pose par-dessus un derrick.', cost: { acier: 100, tole: 40, moteur: 2 }, cat: 'recolte', kind: 'extractor', nodes: ['nappe'], period: 6, radius: 3, maxN: 14, power: 4, family: 'derrick', tier: 2, look: 2, build: 30, tech: 'foreuses' }),
  oleoduc: B({ id: 'oleoduc', name: 'Oléoduc', desc: 'Un gros tuyau d\'acier : il porte seulement les liquides (pétrole brut, essence, naphte, bitume), mais à toute vitesse. Il se pose comme un sentier.', cost: { tole: 1, acier: 1 }, cat: 'transport', kind: 'path', speed: 12, liquid: true, look: 20, build: 1.4, tech: 'oleoducs' }),
  citerne: B({ id: 'citerne', name: 'Citerne', desc: 'Une cuve de 240 places pour les liquides : elle absorbe les surplus d\'une raffinerie. Elle rend ce qu\'elle contient dans le sens de sa flèche.', cost: { tole: 20, acier: 10 }, cat: 'transport', kind: 'store', liquid: true, cap: 240, build: 14, tech: 'oleoducs' }),
  raffinerie: B({ id: 'raffinerie', name: 'Raffinerie', desc: 'Des colonnes de distillation séparent le pétrole : 6 bruts → 3 essence + 2 naphte + 1 bitume. Les trois sortent par la même flèche (trie-les) : si un seul n\'est pas écoulé, TOUT s\'arrête. Fourneau, demande de la vapeur (6). (3 × 3 cases)', cost: { brique: 200, acier: 120, tole: 80, verre: 20 }, cat: 'ateliers', kind: 'machine', size: 3, heat: 30, steam: 6, recipe: { inputs: { brut: 6 }, output: 'essence', n: 3, seconds: 4, extra: { naphte: 2, goudron: 1 } }, build: 60, tech: 'raffinage' }),
  craqueur: B({ id: 'craqueur', name: 'Craqueur', desc: 'Sous la chaleur et la pression (vapeur 3), les produits lourds se cassent en essence : de quoi écouler ce que tu as en trop. Touche-le pour choisir : bitume ou naphte. (2 × 2 cases)', cost: { brique: 100, acier: 80, tole: 40 }, cat: 'ateliers', kind: 'machine', size: 2, heat: 20, steam: 3, recipe: { inputs: { goudron: 2 }, output: 'essence', n: 2, seconds: 3 }, recipes: [{ inputs: { goudron: 2 }, output: 'essence', n: 2, seconds: 3 }, { inputs: { naphte: 3 }, output: 'essence', n: 2, seconds: 3 }], build: 36, tech: 'craquage' }),
  petrochimie: B({ id: 'petrochimie', name: 'Usine pétrochimique', desc: 'Des cuves et des serpentins (vapeur 4). Touche-la pour choisir : 2 naphte + 1 charbon → 2 plastique, ou 2 naphte + 1 bitume → 2 caoutchouc. (2 × 2 cases)', cost: { brique: 120, acier: 80, tole: 40, verre: 20 }, cat: 'ateliers', kind: 'machine', size: 2, steam: 4, recipe: { inputs: { naphte: 2, charbon: 1 }, output: 'plastique', n: 2, seconds: 4 }, recipes: [{ inputs: { naphte: 2, charbon: 1 }, output: 'plastique', n: 2, seconds: 4 }, { inputs: { naphte: 2, goudron: 1 }, output: 'caoutchouc', n: 2, seconds: 4 }, { inputs: { naphte: 2, soufre: 1 }, output: 'caoutchouc', n: 4, seconds: 4 }, { inputs: { gaz: 3 }, output: 'plastique', n: 2, seconds: 3 }], build: 40, tech: 'petrochimie' }),
  moteurfixe: B({ id: 'moteurfixe', name: 'Moteur fixe', desc: 'Un gros moteur à essence qui entraîne les arbres de transmission : 24 de force, sans vent ni rivière. Il brûle 1 essence toutes les 6 s. (2 × 2 cases)', cost: { acier: 80, tole: 40, moteur: 2, brique: 40 }, cat: 'energie', kind: 'mill', size: 2, powerOut: 24, fuel: { essence: 6 }, build: 30, tech: 'moteurs' }),
  ateliermoteur: B({ id: 'ateliermoteur', name: 'Atelier des moteurs', desc: 'On assemble les moteurs à explosion (force 6), sur 3 cases en ligne : 2 pistons + 2 tôles + 2 rouages + 1 essence → 1 moteur.', cost: { brique: 120, acier: 80, tole: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], power: 6, recipe: { inputs: { piston: 2, tole: 2, rouage: 2, essence: 1 }, output: 'moteur', n: 1, seconds: 7 }, build: 40, tech: 'moteurs' }),
  chaineauto: B({ id: 'chaineauto', name: 'Chaîne de montage', desc: 'Cinq postes en ligne, un châssis qui avance de l\'un à l\'autre (force 10) : 1 moteur + 4 caoutchouc + 4 tôles + 1 verre → 1 camion.', cost: { brique: 250, acier: 160, tole: 80, moteur: 4 }, cat: 'ateliers', kind: 'machine', shape: ['XXXXO'], power: 10, recipe: { inputs: { moteur: 1, caoutchouc: 4, tole: 4, verre: 1 }, output: 'camion', n: 1, seconds: 14 }, build: 70, tech: 'automobile' }),
  asphalte: B({ id: 'asphalte', name: 'Route goudronnée', desc: 'Du bitume lissé au rouleau : 10 cases par seconde. Se pose par-dessus un sentier.', cost: { goudron: 1, moellon: 1 }, cat: 'transport', kind: 'path', speed: 10, family: 'sentier', tier: 7, look: 7, build: 1.6, tech: 'asphaltes' }),
  relais: B({ id: 'relais', name: 'Relais routier', desc: 'Des camions remplacent la charrette : 120 objets par voyage à 7 cases/s vers le camp. Chaque voyage brûle 1 essence des réserves (sans essence, le camion roule trois fois moins vite). Se pose par-dessus un comptoir. (2 × 2 cases)', cost: { brique: 120, tole: 40, camion: 2, goudron: 40 }, cat: 'transport', kind: 'depot', size: 2, haul: { load: 120, speed: 7, cap: 300, fuel: 1 }, family: 'comptoir', tier: 2, look: 2, build: 40, tech: 'automobile' }),
  aerodrome: B({ id: 'aerodrome', name: 'Aérodrome', desc: 'Un avion-cargo relie l\'aérodrome au camp en ligne droite, par-dessus les montagnes et l\'eau : 160 objets par vol à 16 cases/s. Chaque vol brûle 4 essence des réserves. (3 × 3 cases)', cost: { goudron: 200, tole: 150, moteur: 12, plastique: 60 }, cat: 'transport', kind: 'depot', size: 3, haul: { load: 160, speed: 16, cap: 400, fuel: 4, fly: true }, build: 70, tech: 'aerodromes' }),
  atelierloco3: B({ id: 'atelierloco3', name: 'Atelier ferroviaire diesel', desc: 'L\'atelier ferroviaire, outillé pour les moteurs (vapeur 8) : en plus des modèles d\'avant, il construit la locomotive diesel (11 cases/s, 8 wagons). Se pose par-dessus l\'atelier ferroviaire.', cost: { brique: 350, acier: 200, tole: 120, moteur: 8 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], steam: 8, recipe: { inputs: { moteur: 3, tole: 10, rivet: 20 }, output: 'loco3', n: 1, seconds: 24 }, recipes: [{ inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, { inputs: { machvap: 2, tole: 8, piston: 4, horloge: 1 }, output: 'loco2', n: 1, seconds: 24 }, { inputs: { moteur: 3, tole: 10, rivet: 20 }, output: 'loco3', n: 1, seconds: 24 }, { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }], family: 'atelierloco', tier: 3, look: 3, build: 70, tech: 'diesel' }),
  mine6: B({ id: 'mine6', name: 'Mine à marteaux-piqueurs', desc: 'Des marteaux-piqueurs et des tapis entraînés par la force (8). Rayon de 4 cases (jusqu\'à 18 veines). Creuse toutes les veines plus vite. Se pose par-dessus une mine.', cost: { acier: 120, tole: 60, moteur: 4, caoutchouc: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'], dig: 6, power: 8, period: 2.6, radius: 4, maxN: 18, family: 'mine', tier: 6, look: 6, build: 46, tech: 'foreuses' }),
  tour: B({ id: 'tour', name: 'Tour d\'habitation', desc: 'Dix étages de béton et de baies vitrées, avec ascenseur : abrite 180 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { moellon: 400, acier: 160, verre: 120, plastique: 80 }, cat: 'clan', kind: 'house', size: 3, housing: 180, family: 'maison', tier: 8, look: 8, build: 100, tech: 'tours' }),
  raffgeante: B({ id: 'raffgeante', name: 'Raffinerie géante', desc: 'Le chantier du grand projet de l\'âge du pétrole, sur 7 × 7 cases. Il se remplit seulement par des sentiers.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Électricité : le réseau (poteaux, centrales, batteries, tension), aluminium, bobines, moteurs électriques ; la Tour Tesla
  centrale: B({ id: 'centrale', name: 'Centrale thermique', desc: 'Une grande salle des machines : elle brûle du charbon, du coke ou de l\'essence, boit de l\'eau (4) et donne jusqu\'à 60 ⚡. Elle ne brûle que ce qu\'il faut pour la demande. (3 × 3 cases)', cost: { brique: 400, acier: 160, machvap: 4, bobine: 10 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 60, water: 4, fuel: { charbon: 4, coke: 10, essence: 8, gaz: 14 }, build: 80, tech: 'electricite' }),
  eolienne: B({ id: 'eolienne', name: 'Éolienne', desc: 'Trois pales au bout d\'un mât : jusqu\'à 8 ⚡, selon le vent, sans rien brûler.', cost: { acier: 40, alu: 30, bobine: 4, moteurel: 1 }, cat: 'energie', kind: 'gen', elecOut: 8, wind: true, build: 24, tech: 'turbines' }),
  turbine: B({ id: 'turbine', name: 'Turbine hydraulique', desc: 'L\'eau qui coule fait tourner la turbine : 20 ⚡ en continu, sans rien brûler. À poser contre l\'eau. (2 × 2 cases)', cost: { moellon: 200, acier: 80, bobine: 12, moteurel: 2 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 20, nearWater: true, build: 50, tech: 'turbines' }),
  poteau: B({ id: 'poteau', name: 'Poteau électrique', desc: 'Se relie tout seul aux poteaux à moins de 7 cases, et branche tout ce qui est à moins de 3 cases (centrales, machines, batteries).', cost: { planche: 4, fil: 2 }, cat: 'energie', kind: 'pole', wire: 7, reach: 3, build: 2, tech: 'electricite' }),
  pylone: B({ id: 'pylone', name: 'Pylône', desc: 'Un treillis d\'acier pour les longues distances : se relie aux poteaux à moins de 18 cases, et branche ce qui est à moins de 3 cases.', cost: { acier: 12, fil: 8 }, cat: 'energie', kind: 'pole', wire: 18, reach: 3, build: 8, tech: 'turbines' }),
  relaistesla: B({ id: 'relaistesla', name: 'Bobine Tesla', desc: 'L\'énergie sans fil : branche tout ce qui est à moins de 10 cases, sans un poteau, dans un crépitement d\'éclairs. Se relie aux poteaux à moins de 18 cases.', cost: { alu: 40, bobine: 20, accu: 4 }, cat: 'energie', kind: 'pole', wire: 18, reach: 10, build: 30, tech: 'tesla' }),
  batterie: B({ id: 'batterie', name: 'Salle des batteries', desc: 'Garde l\'électricité en trop (2 400 ⚡ × s) et la rend quand les centrales faiblissent ou que la demande monte. (2 × 2 cases)', cost: { brique: 60, accu: 12, fil: 20 }, cat: 'energie', kind: 'accu', size: 2, store: 2400, build: 30, tech: 'accus' }),
  cablerie: B({ id: 'cablerie', name: 'Câblerie', desc: 'On étire le cuivre et on le gaine de caoutchouc (force 4), sur 2 cases : 2 cuivre + 1 caoutchouc → 4 fils.', cost: { brique: 60, acier: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XO'], power: 4, recipe: { inputs: { cuivre: 2, caoutchouc: 1 }, output: 'fil', n: 4, seconds: 3 }, build: 20, tech: 'cablage' }),
  bobineuse: B({ id: 'bobineuse', name: 'Bobineuse', desc: 'Le fil s\'enroule autour d\'un noyau d\'acier (force 2) : 6 fils + 1 acier → 1 bobine.', cost: { acier: 30, brique: 20 }, cat: 'ateliers', kind: 'machine', power: 2, recipe: { inputs: { fil: 6, acier: 1 }, output: 'bobine', n: 1, seconds: 3 }, build: 16, tech: 'cablage' }),
  electrolyse: B({ id: 'electrolyse', name: 'Cuves d\'électrolyse', desc: 'Le courant sépare l\'aluminium de la bauxite (⚡ 16) : 3 bauxites + 1 charbon → 2 aluminium. (2 × 2 cases)', cost: { brique: 120, acier: 80, bobine: 10 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 16, recipe: { inputs: { bauxite: 3, charbon: 1 }, output: 'alu', n: 2, seconds: 3 }, build: 40, tech: 'bauxite' }),
  ampoulerie: B({ id: 'ampoulerie', name: 'Atelier des ampoules', desc: 'Des souffleurs et un filament (⚡ 4), sur 2 cases : 1 verre + 1 fil → 2 ampoules.', cost: { brique: 60, acier: 20, verre: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XO'], elec: 4, recipe: { inputs: { verre: 1, fil: 1 }, output: 'ampoule', n: 2, seconds: 3 }, build: 20, tech: 'ampoules' }),
  usinemoteur: B({ id: 'usinemoteur', name: 'Usine de moteurs électriques', desc: 'Trois postes en ligne (⚡ 10) : 2 bobines + 1 acier + 1 rouage → 1 moteur électrique.', cost: { brique: 120, acier: 80, bobine: 6 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 10, recipe: { inputs: { bobine: 2, acier: 1, rouage: 1 }, output: 'moteurel', n: 1, seconds: 5 }, build: 40, tech: 'moteursel' }),
  usineaccu: B({ id: 'usineaccu', name: 'Usine d\'accumulateurs', desc: 'Des plaques de zinc dans des bacs de plastique (⚡ 8) : 2 zinc + 1 plastique + 1 cuivre → 1 accumulateur. (2 × 2 cases)', cost: { brique: 120, acier: 60, alu: 20 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 8, recipe: { inputs: { zinc: 2, plastique: 1, cuivre: 1 }, output: 'accu', n: 1, seconds: 4 }, build: 36, tech: 'accus' }),
  fourarc: B({ id: 'fourarc', name: 'Four à arc', desc: 'Un éclair entre deux électrodes fond le fer (⚡ 24) : 4 fers → 4 acier, sans coke ni vapeur, et sans montée en chauffe. (2 × 2 cases)', cost: { brique: 200, acier: 100, bobine: 16 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 24, recipe: { inputs: { fer: 4 }, output: 'acier', n: 4, seconds: 3 }, build: 44, tech: 'arcs' }),
  usinelec: B({ id: 'usinelec', name: 'Usine automatisée', desc: 'Une grande halle de machines-outils électriques (⚡ 20) : touche-la pour choisir ce qu\'elle fabrique, bien plus vite que les anciens ateliers. (3 × 3 cases)', cost: { brique: 300, alu: 80, moteurel: 8, verre: 60 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 20, recipe: { inputs: { laiton: 2 }, output: 'rouage', n: 8, seconds: 3 }, recipes: [{ inputs: { laiton: 2 }, output: 'rouage', n: 8, seconds: 3 }, { inputs: { tole: 2, rouage: 2, rivet: 4 }, output: 'piston', n: 3, seconds: 4 }, { inputs: { acier: 4 }, output: 'tole', n: 3, seconds: 3 }, { inputs: { barre: 2 }, output: 'rivet', n: 16, seconds: 3 }, { inputs: { piston: 2, tole: 2, rouage: 2, essence: 1 }, output: 'moteur', n: 2, seconds: 5 }], build: 70, tech: 'usines' }),
  tapis: B({ id: 'tapis', name: 'Tapis roulant', desc: 'Une bande de caoutchouc sur des rouleaux d\'aluminium : 14 cases par seconde. Se pose par-dessus un sentier.', cost: { caoutchouc: 1, alu: 1 }, cat: 'transport', kind: 'path', speed: 14, family: 'sentier', tier: 8, look: 8, build: 1.6, tech: 'tapis' }),
  lampadaire: B({ id: 'lampadaire', name: 'Lampadaire', desc: 'L\'éclairage public (⚡ 1) : branché, il attire du monde (+10 logements) et rend les naissances plus fréquentes.', cost: { acier: 6, ampoule: 2, fil: 4 }, cat: 'clan', kind: 'lamp', elec: 1, build: 6, tech: 'ampoules' }),
  atelierloco4: B({ id: 'atelierloco4', name: 'Atelier ferroviaire électrique', desc: 'Le dernier cri (⚡ 16) : en plus de tous les modèles d\'avant, il construit la locomotive électrique (15 cases/s, 10 wagons). Se pose par-dessus l\'atelier ferroviaire.', cost: { brique: 400, alu: 120, moteurel: 10, verre: 60 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], elec: 16, recipe: { inputs: { moteurel: 4, alu: 10, fil: 20 }, output: 'loco4', n: 1, seconds: 24 }, recipes: [{ inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, { inputs: { machvap: 2, tole: 8, piston: 4, horloge: 1 }, output: 'loco2', n: 1, seconds: 24 }, { inputs: { moteur: 3, tole: 10, rivet: 20 }, output: 'loco3', n: 1, seconds: 24 }, { inputs: { moteurel: 4, alu: 10, fil: 20 }, output: 'loco4', n: 1, seconds: 24 }, { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }], family: 'atelierloco', tier: 4, look: 4, build: 80, tech: 'tramways' }),
  gratteciel: B({ id: 'gratteciel', name: 'Gratte-ciel', desc: 'Trente étages d\'acier et de verre, illuminés la nuit : abrite 300 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { acier: 400, alu: 120, verre: 200, ampoule: 60, moteurel: 4 }, cat: 'clan', kind: 'house', size: 3, housing: 300, family: 'maison', tier: 9, look: 9, build: 120, tech: 'gratteciels' }),
  mine7: B({ id: 'mine7', name: 'Mine électrique', desc: 'Haveuses, wagonnets et ventilation électriques (⚡ 14). Rayon de 5 cases (jusqu\'à 26 veines) : la plus puissante des mines. Se pose par-dessus une mine.', cost: { acier: 160, alu: 60, moteurel: 6, ampoule: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'], dig: 7, elec: 14, period: 2.2, radius: 5, maxN: 26, family: 'mine', tier: 7, look: 7, build: 54, tech: 'usines' }),
  tourtesla: B({ id: 'tourtesla', name: 'Tour Tesla', desc: 'Le chantier du grand projet de l\'âge de l\'électricité, sur 5 × 5 cases. Il se remplit seulement par des sentiers.', cost: {  }, cat: 'clan', kind: 'site', size: 5, build: 0 }),
  // ---- Atome : la réaction (chaleur à refroidir, réacteurs qui se renforcent, déchets à confiner), béton, électronique, robots ; le Cœur de l'atome
  betonniere: B({ id: 'betonniere', name: 'Centrale à béton', desc: 'Des silos et un grand malaxeur (⚡ 6, eau 1) : 3 pierres + 1 chaux → 3 béton. Les bâtiments de l\'atome sont tous en béton. (2 × 2 cases)', cost: { acier: 60, tole: 40, moteurel: 2 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 6, water: 1, recipe: { inputs: { pierre: 3, chaux: 1 }, output: 'beton', n: 3, seconds: 3 }, build: 30, tech: 'betons' }),
  graphiteur: B({ id: 'graphiteur', name: 'Four à graphite', desc: 'Le coke, chauffé à blanc par le courant (⚡ 20), devient du graphite : 3 cokes → 2 graphites. C\'est lui qui apprivoise la réaction. (2 × 2 cases)', cost: { brique: 160, beton: 60, bobine: 16 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 20, recipe: { inputs: { coke: 3 }, output: 'graphite', n: 2, seconds: 4 }, build: 36, tech: 'betons' }),
  concentrateur: B({ id: 'concentrateur', name: 'Usine de concentration', desc: 'On broie le minerai et on le lave (⚡ 12, eau 1), sur 3 cases : 5 uraniums → 2 concentrés, une poudre jaune vif.', cost: { beton: 80, acier: 60, moteurel: 3 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 12, water: 1, recipe: { inputs: { uranium: 5 }, output: 'concentre', n: 2, seconds: 4 }, build: 36, tech: 'radio' }),
  centrifugeuse: B({ id: 'centrifugeuse', name: 'Cascade de centrifugeuses', desc: 'Des dizaines de cylindres qui tournent plus vite que le son (⚡ 40) : 3 concentrés → 1 uranium enrichi. (2 × 2 cases)', cost: { alu: 120, beton: 100, moteurel: 12 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 40, recipe: { inputs: { concentre: 3 }, output: 'enrichi', n: 1, seconds: 3 }, build: 50, tech: 'enrichissement' }),
  usinecombu: B({ id: 'usinecombu', name: 'Atelier du combustible', desc: 'Des bras télécommandés derrière une vitre au plomb (⚡ 16), sur 3 cases : 2 uraniums enrichis + 1 aluminium + 2 graphites → 2 barres de combustible.', cost: { beton: 120, alu: 60, verre: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 16, recipe: { inputs: { enrichi: 2, alu: 1, graphite: 2 }, output: 'combustible', n: 2, seconds: 5 }, build: 44, tech: 'enrichissement' }),
  reacteur: B({ id: 'reacteur', name: 'Réacteur nucléaire', desc: 'Une énorme cuve sous un dôme de béton : jusqu\'à 400 ⚡. Il brûle des barres de combustible et rend un déchet par barre (s\'ils s\'entassent, il s\'arrête). Touche-le pour régler sa puissance. Plus il est chaud, mieux il rend, mais à 100 % de chaleur il se coupe tout seul : refroidis-le avec de l\'eau (4) et des tours de refroidissement COLLÉES à lui. Deux réacteurs collés se renforcent (+20 % de courant, +25 % de chaleur chacun). À plus de 10 cases des maisons et du camp. (3 × 3 cases)', cost: { beton: 600, acier: 200, graphite: 150, transistor: 40 }, cat: 'energie', kind: 'reactor', size: 3, elecOut: 400, water: 4, fuel: { combustible: 40, plutonium: 100 }, away: 10, build: 120, tech: 'fission' }),
  surgenerateur: B({ id: 'surgenerateur', name: 'Surgénérateur', desc: 'Un réacteur au sodium : jusqu\'à 800 ⚡, et ses barres durent deux fois plus longtemps. Même chaleur, mêmes règles. Se pose par-dessus un réacteur. (3 × 3 cases)', cost: { beton: 1000, acier: 400, plutonium: 40, robot: 10 }, cat: 'energie', kind: 'reactor', size: 3, elecOut: 800, water: 4, fuel: { combustible: 80, plutonium: 200 }, away: 10, family: 'reacteur', tier: 2, look: 2, build: 160, tech: 'surgen' }),
  refroid: B({ id: 'refroid', name: 'Tour de refroidissement', desc: 'Un grand voile de béton où l\'eau (3) retombe en pluie et s\'envole en nuage. Collée à un réacteur, elle emporte sa chaleur ; collée à plusieurs, elle se partage. (2 × 2 cases)', cost: { beton: 240, acier: 40 }, cat: 'energie', kind: 'cooler', size: 2, water: 3, build: 50, tech: 'fission' }),
  silodechet: B({ id: 'silodechet', name: 'Casemate à déchets', desc: 'Un sarcophage de béton : il garde 1 200 déchets radioactifs, qui s\'éteignent très lentement. À plus de 6 cases des maisons et du camp. (2 × 2 cases)', cost: { beton: 300, acier: 60 }, cat: 'energie', kind: 'silo', size: 2, cap: 1200, away: 6, build: 40, tech: 'fission' }),
  retraitement: B({ id: 'retraitement', name: 'Usine de retraitement', desc: 'On trie les déchets dans des cellules blindées (⚡ 40) : 4 déchets + 2 verres → 1 plutonium, qui brûle bien plus longtemps dans un réacteur. Le reste est coulé dans le verre, inoffensif. (3 × 3 cases)', cost: { beton: 500, acier: 200, transistor: 80, alu: 100 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 40, recipe: { inputs: { dechet: 4, verre: 2 }, output: 'plutonium', n: 1, seconds: 6 }, build: 90, tech: 'retraitement' }),
  siliciere: B({ id: 'siliciere', name: 'Four à silicium', desc: 'Le silex des premiers jours revient : fondu avec du charbon (⚡ 24), il donne un cristal gris et pur. 3 silex + 1 charbon → 1 silicium. (2 × 2 cases)', cost: { beton: 80, brique: 80, bobine: 12 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 24, recipe: { inputs: { silex: 3, charbon: 1 }, output: 'silicium', n: 1, seconds: 3 }, build: 36, tech: 'semicond' }),
  transistors: B({ id: 'transistors', name: 'Atelier des transistors', desc: 'Des blouses blanches et des microscopes (⚡ 10), sur 2 cases : 1 silicium + 1 fil + 1 plastique → 3 transistors.', cost: { beton: 60, verre: 40, alu: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XO'], elec: 10, recipe: { inputs: { silicium: 1, fil: 1, plastique: 1 }, output: 'transistor', n: 3, seconds: 4 }, build: 30, tech: 'semicond' }),
  usinerobot: B({ id: 'usinerobot', name: 'Chaîne des robots', desc: 'Quatre postes (⚡ 30) où des robots montent d\'autres robots : 2 moteurs électriques + 6 transistors + 2 aluminiums + 1 accumulateur → 1 robot.', cost: { beton: 200, alu: 120, transistor: 60 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], elec: 30, recipe: { inputs: { moteurel: 2, transistor: 6, alu: 2, accu: 1 }, output: 'robot', n: 1, seconds: 8 }, build: 60, tech: 'robots' }),
  usinerobotisee: B({ id: 'usinerobotisee', name: 'Usine robotisée', desc: 'L\'Usine automatisée, servie par des robots (⚡ 60) : tôle, fil, bobines, moteurs, ampoules, pistons… au choix, à une cadence folle. Se pose par-dessus une usine automatisée. (3 × 3 cases)', cost: { beton: 300, robot: 12, transistor: 80 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 60, recipe: { inputs: { acier: 4 }, output: 'tole', n: 6, seconds: 3 }, recipes: [{ inputs: { acier: 4 }, output: 'tole', n: 6, seconds: 3 }, { inputs: { cuivre: 4, caoutchouc: 1 }, output: 'fil', n: 12, seconds: 3 }, { inputs: { fil: 12, acier: 2 }, output: 'bobine', n: 4, seconds: 3 }, { inputs: { bobine: 4, acier: 2, rouage: 2 }, output: 'moteurel', n: 4, seconds: 5 }, { inputs: { verre: 2, fil: 2 }, output: 'ampoule', n: 8, seconds: 3 }, { inputs: { tole: 4, rouage: 4, rivet: 8 }, output: 'piston', n: 8, seconds: 4 }, { inputs: { piston: 4, tole: 4, rouage: 4, essence: 1 }, output: 'moteur', n: 5, seconds: 5 }], family: 'usinelec', tier: 2, look: 2, build: 80, tech: 'robots' }),
  mine8: B({ id: 'mine8', name: 'Mine robotisée', desc: 'Des foreuses sans mineurs, guidées depuis la surface (⚡ 40). Rayon de 6 cases (jusqu\'à 40 veines). Se pose par-dessus une mine.', cost: { beton: 200, robot: 8, alu: 80 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'], dig: 9, elec: 40, period: 2, radius: 6, maxN: 40, family: 'mine', tier: 8, look: 8, build: 70, tech: 'robots' }),
  serre: B({ id: 'serre', name: 'Serre à lampes', desc: 'Du blé sous des soleils artificiels (⚡ 30, eau 2), jour et nuit : 12 blés toutes les 3 s, autant que douze champs irrigués et plus. Se pose par-dessus un champ. (3 × 3 cases)', cost: { verre: 200, alu: 60, ampoule: 60, beton: 60 }, cat: 'recolte', kind: 'machine', size: 3, elec: 30, water: 2, recipe: { inputs: {  }, output: 'ble', n: 12, seconds: 3 }, recipes: [{ inputs: {  }, output: 'ble', n: 12, seconds: 3 }, { inputs: { soufre: 1 }, output: 'ble', n: 30, seconds: 3 }], family: 'champ', tier: 2, look: 2, build: 40, tech: 'serres' }),
  maglev: B({ id: 'maglev', name: 'Tapis magnétique', desc: 'Les objets glissent sans rien toucher, portés par des bobines : 20 cases par seconde. Se pose par-dessus un sentier.', cost: { alu: 1, bobine: 1 }, cat: 'transport', kind: 'path', speed: 20, family: 'sentier', tier: 9, look: 9, build: 1.6, tech: 'magnetique' }),
  citeatome: B({ id: 'citeatome', name: 'Cité atomique', desc: 'Une soucoupe de verre au sommet d\'un pied de béton, comme on rêvait l\'an 2000 : abrite 480 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { beton: 600, verre: 300, alu: 160, robot: 6 }, cat: 'clan', kind: 'house', size: 3, housing: 480, family: 'maison', tier: 10, look: 10, build: 140, tech: 'cites' }),
  atelierloco5: B({ id: 'atelierloco5', name: 'Atelier ferroviaire atomique', desc: 'Le train du futur (⚡ 30) : en plus de tous les modèles d\'avant, il construit la locomotive atomique (20 cases/s, 12 wagons). Se pose par-dessus l\'atelier ferroviaire.', cost: { beton: 300, alu: 200, transistor: 60, robot: 6 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], elec: 30, recipe: { inputs: { combustible: 4, moteurel: 8, alu: 20, transistor: 10 }, output: 'loco5', n: 1, seconds: 30 }, recipes: [{ inputs: { machvap: 1, tole: 6, rail: 2, rivet: 10 }, output: 'loco1', n: 1, seconds: 20 }, { inputs: { machvap: 2, tole: 8, piston: 4, horloge: 1 }, output: 'loco2', n: 1, seconds: 24 }, { inputs: { moteur: 3, tole: 10, rivet: 20 }, output: 'loco3', n: 1, seconds: 24 }, { inputs: { moteurel: 4, alu: 10, fil: 20 }, output: 'loco4', n: 1, seconds: 24 }, { inputs: { combustible: 4, moteurel: 8, alu: 20, transistor: 10 }, output: 'loco5', n: 1, seconds: 30 }, { inputs: { planche: 6, tole: 2, rail: 1, rivet: 8 }, output: 'wagon', n: 1, seconds: 8 }], family: 'atelierloco', tier: 5, look: 5, build: 90, tech: 'trainatome' }),
  coeuratome: B({ id: 'coeuratome', name: 'Cœur de l\'atome', desc: 'Le chantier du grand projet de l\'âge de l\'atome, sur 7 × 7 cases. Il se remplit seulement par des sentiers.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- les anciens métiers rejoignent les nouveaux âges (bois, pierre, argile, cueillette), logistique, terres lointaines, cités perdues
  bucheron3: B({ id: 'bucheron3', name: 'Scierie forestière', desc: 'Une locomobile traîne les troncs et une grande scie les débite (♨ 3). Rayon de 3 cases (jusqu\'à 16 arbres). Se pose par-dessus un camp de bûcherons.', cost: { brique: 60, acier: 30, planche: 60 }, cat: 'recolte', kind: 'extractor', nodes: ['arbre'], steam: 3, period: 6, radius: 3, maxN: 16, family: 'bucheron', tier: 3, look: 3, build: 26, tech: 'scievap' }),
  bucheron4: B({ id: 'bucheron4', name: 'Abatteuse', desc: 'Un engin électrique (⚡ 10) qui coupe, ébranche et empile. Rayon de 5 cases (jusqu\'à 36 arbres). Se pose par-dessus une scierie forestière.', cost: { acier: 100, moteurel: 4, alu: 40 }, cat: 'recolte', kind: 'extractor', nodes: ['arbre'], elec: 10, period: 5, radius: 5, maxN: 36, family: 'bucheron', tier: 4, look: 4, build: 40, tech: 'excavatrices' }),
  carriere3: B({ id: 'carriere3', name: 'Carrière à vapeur', desc: 'Une pelle à vapeur (♨ 3) mord dans tout le gisement : elle exploite les cases à 2 cases autour d\'elle (jusqu\'à 12). Se pose par-dessus une carrière.', cost: { brique: 60, acier: 40, corde: 40 }, cat: 'recolte', kind: 'extractor', nodes: ['rocher', 'silex'], steam: 3, period: 8, radius: 2, maxN: 12, family: 'carriere', tier: 3, look: 3, build: 26, tech: 'scievap' }),
  carriere4: B({ id: 'carriere4', name: 'Excavatrice à godets', desc: 'Une roue géante (⚡ 16) qui avale la colline : cases à 4 cases autour d\'elle (jusqu\'à 30). Se pose par-dessus une carrière à vapeur.', cost: { acier: 160, moteurel: 6, caoutchouc: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['rocher', 'silex'], elec: 16, period: 7, radius: 4, maxN: 30, family: 'carriere', tier: 4, look: 4, build: 46, tech: 'excavatrices' }),
  glaisiere2: B({ id: 'glaisiere2', name: 'Drague', desc: 'Une chaîne de godets entraînée par la force (3) racle la berge : cases à 2 cases autour d\'elle (jusqu\'à 10). Se pose par-dessus une glaisière.', cost: { planche: 80, barre: 20, corde: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['argile'], power: 3, period: 8, radius: 2, maxN: 10, family: 'glaisiere', tier: 2, look: 2, build: 18, tech: 'dragues' }),
  glaisiere3: B({ id: 'glaisiere3', name: 'Drague électrique', desc: 'Une barge et sa pompe à boue (⚡ 10) : cases à 4 cases autour d\'elle (jusqu\'à 24). Se pose par-dessus une drague.', cost: { acier: 100, moteurel: 4, caoutchouc: 20 }, cat: 'recolte', kind: 'extractor', nodes: ['argile'], elec: 10, period: 7, radius: 4, maxN: 24, family: 'glaisiere', tier: 3, look: 3, build: 36, tech: 'excavatrices' }),
  cueilleur3: B({ id: 'cueilleur3', name: 'Ferme fruitière', desc: 'Des rangs taillés, des échelles et des hottes, puis des tapis (⚡ 6) : baies ou fibres, cases à 3 cases autour d\'elle (jusqu\'à 24). Se pose par-dessus un grand abri de cueillette.', cost: { planche: 80, acier: 40, moteurel: 2 }, cat: 'recolte', kind: 'extractor', nodes: ['buisson', 'herbes'], elec: 6, period: 9, radius: 3, maxN: 24, family: 'cueilleur', tier: 3, look: 3, build: 26, tech: 'excavatrices' }),
  tropplein: B({ id: 'tropplein', name: 'Trop-plein', desc: 'Tout va tout droit tant que la voie est libre ; quand elle bouche, le surplus part sur les côtés. Rien ne s\'arrête jamais.', cost: { pierre: 8, bois: 6 }, cat: 'transport', kind: 'sorter', speed: 1.6, build: 3, tech: 'tri' }),
  souterrain: B({ id: 'souterrain', name: 'Souterrain', desc: 'Une rampe qui plonge sous terre : pose une entrée et une sortie dans le même sens, jusqu\'à 12 cases plus loin. Il passe sous les bâtiments, les rivières et les montagnes.', cost: { moellon: 30, planche: 20 }, cat: 'transport', kind: 'bridge', range: 12, speed: 6, build: 14, tech: 'souterrains' }),
  souterrain2: B({ id: 'souterrain2', name: 'Grand souterrain', desc: 'Une galerie de béton éclairée, jusqu\'à 30 cases sous terre. Se pose par-dessus un souterrain (les deux bouts).', cost: { acier: 40, moellon: 40, ampoule: 10 }, cat: 'transport', kind: 'bridge', range: 30, speed: 14, family: 'souterrain', tier: 2, look: 2, build: 24, tech: 'metros' }),
  puitsgaz: B({ id: 'puitsgaz', name: 'Puits de gaz', desc: 'Dans la toundra gelée, un puits capte le gaz sous la glace : une poche à 2 cases autour (jusqu\'à 10 cases). Le gaz passe dans les oléoducs, nourrit les centrales et devient du plastique.', cost: { acier: 80, tole: 30 }, cat: 'recolte', kind: 'extractor', nodes: ['pgaz'], period: 8, radius: 2, maxN: 10, build: 26, tech: 'expeditions' }),
  soufriere: B({ id: 'soufriere', name: 'Carrière volcanique', desc: 'Dans les Terres de feu : le soufre jaune et l\'obsidienne noire, à 2 cases autour (jusqu\'à 10 cases).', cost: { acier: 80, brique: 60 }, cat: 'recolte', kind: 'extractor', nodes: ['solfatare', 'coulee'], period: 8, radius: 2, maxN: 10, build: 26, tech: 'expeditions' }),
  geothermie: B({ id: 'geothermie', name: 'Centrale géothermique', desc: 'Posée sur une fumerolle des Terres de feu, elle prend la chaleur du volcan : 50 ⚡ pour toujours, sans rien brûler ni rien boire. (2 × 2 cases)', cost: { acier: 200, bobine: 20, tole: 60 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 50, onNode: 'fumerolle', build: 50, tech: 'turbines' }),
  cite: B({ id: 'cite', name: 'Cité perdue', desc: 'Les ruines d\'une civilisation entière. Restaure-la en y amenant des ressources par des sentiers, des trains ou des portails.', cost: {  }, cat: null, kind: 'ruin', size: 5, build: 0 }),
  briqueterie2: B({ id: 'briqueterie2', name: 'Tuilerie à feu continu', desc: 'Un four annulaire qui ne s\'éteint jamais (♨ 3) : 6 argiles → 4 briques en 2 s, avec un peu d\'eau (0,5). Se pose par-dessus une briqueterie.', cost: { brique: 120, acier: 30, tole: 10 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], water: 0.5, steam: 3, recipe: { inputs: { argile: 6 }, output: 'brique', n: 4, seconds: 2 }, family: 'briqueterie', tier: 2, look: 2, build: 28, tech: 'fourstunnel' }),
  moulinpapier2: B({ id: 'moulinpapier2', name: 'Papeterie à vapeur', desc: 'La pâte coule en une seule feuille sans fin (♨ 4, eau 1) : 6 bois → 4 papiers en 2 s. Se pose par-dessus un moulin à papier. (2 × 2 cases)', cost: { brique: 120, acier: 60, tole: 20 }, cat: 'ateliers', kind: 'machine', size: 2, water: 1, steam: 4, recipe: { inputs: { bois: 6 }, output: 'papier', n: 4, seconds: 2 }, family: 'moulinpapier', tier: 2, look: 2, build: 34, tech: 'rotatives' }),
  imprimerie2: B({ id: 'imprimerie2', name: 'Rotative', desc: 'Le papier file entre les cylindres (♨ 4) : 8 papiers + 2 charbons → 4 livres en 3 s. Se pose par-dessus une imprimerie.', cost: { acier: 80, laiton: 40, tole: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], steam: 4, recipe: { inputs: { papier: 8, charbon: 2 }, output: 'livre', n: 4, seconds: 3 }, family: 'imprimerie', tier: 2, look: 2, build: 36, tech: 'rotatives' }),
  verrerie2: B({ id: 'verrerie2', name: 'Four à bassin', desc: 'Le verre flotte sur un bain de métal, toujours en fusion (⚡ 10) : 4 pierres + 1 chaux + 1 charbon → 4 verres en 3 s, sans attendre qu\'il chauffe. Se pose par-dessus une verrerie.', cost: { brique: 120, acier: 60, bobine: 6 }, cat: 'ateliers', kind: 'machine', elec: 10, recipe: { inputs: { pierre: 4, chaux: 1, charbon: 1 }, output: 'verre', n: 4, seconds: 3 }, recipes: [{ inputs: { pierre: 4, chaux: 1, charbon: 1 }, output: 'verre', n: 4, seconds: 3 }, { inputs: { obsidienne: 1 }, output: 'verre', n: 6, seconds: 3 }], family: 'verrerie', tier: 2, look: 2, build: 30, tech: 'fourselec' }),
  chaufour2: B({ id: 'chaufour2', name: 'Cimenterie', desc: 'Un long four qui tourne sur lui-même (⚡ 10) : 4 pierres + 1 charbon → 4 chaux en 3 s. Se pose par-dessus un four à chaux.', cost: { brique: 120, acier: 60, moteurel: 1 }, cat: 'ateliers', kind: 'machine', elec: 10, recipe: { inputs: { pierre: 4, charbon: 1 }, output: 'chaux', n: 4, seconds: 3 }, family: 'chaufour', tier: 2, look: 2, build: 30, tech: 'fourselec' }),
  taillerie2: B({ id: 'taillerie2', name: 'Scie à pierre', desc: 'Un fil d\'acier sans fin tranche les blocs (⚡ 8) : 6 pierres → 3 moellons en 2 s. Se pose par-dessus une taille de pierre.', cost: { acier: 60, moteurel: 1, moellon: 40 }, cat: 'ateliers', kind: 'machine', elec: 8, recipe: { inputs: { pierre: 6 }, output: 'moellon', n: 3, seconds: 2 }, family: 'taillerie', tier: 2, look: 2, build: 24, tech: 'fourselec' }),
  boulangerie2: B({ id: 'boulangerie2', name: 'Boulangerie industrielle', desc: 'Pétrins, tapis et four tunnel (⚡ 10, eau 0,5) : 6 farines + 2 bois → 6 pains en 3 s. Se pose par-dessus une boulangerie. (2 × 2 cases)', cost: { brique: 160, acier: 60, moteurel: 2 }, cat: 'ateliers', kind: 'machine', size: 2, water: 0.5, elec: 10, recipe: { inputs: { farine: 6, bois: 2 }, output: 'pain', n: 6, seconds: 3 }, family: 'boulangerie', tier: 2, look: 2, build: 34, tech: 'fourselec' }),
  // ---- Arcanes : le mana des lignes telluriques (réserve commune), cristaux, alchimie, runes à graver, portails, golems ; l'Arbre-Monde
  harpe: B({ id: 'harpe', name: 'Harpe tellurique', desc: 'Des cordes d\'aluminium qui vibrent au passage des lignes telluriques et en tirent du mana. Pose-la SUR une ligne de lumière ; là où deux lignes se croisent, elle en tire bien plus. À 5 cases au moins d\'une autre harpe. (2 × 2 cases)', cost: { alu: 200, fil: 200, plutonium: 10 }, cat: 'energie', kind: 'harp', size: 2, manaOut: 4, build: 40, tech: 'telluriques' }),
  harpe2: B({ id: 'harpe2', name: 'Grande harpe', desc: 'Des cordes d\'orichalque, tendues entre deux cristaux : deux fois et demie plus de mana. Se pose par-dessus une harpe. (2 × 2 cases)', cost: { orichalque: 120, cristal: 80 }, cat: 'energie', kind: 'harp', size: 2, manaOut: 10, family: 'harpe', tier: 2, look: 2, build: 60, tech: 'resonance' }),
  resonateur: B({ id: 'resonateur', name: 'Résonateur', desc: 'L\'atome et la magie se répondent : il change le courant (⚡ 120) en mana (4 par seconde), même loin de toute ligne. (2 × 2 cases)', cost: { orichalque: 80, cristal: 60, transistor: 100, beton: 200 }, cat: 'energie', kind: 'harp', size: 2, manaOut: 4, elec: 120, build: 60, tech: 'resonance' }),
  bassin: B({ id: 'bassin', name: 'Bassin de lune', desc: 'Une eau immobile où le mana s\'endort : +2 000 de réserve pour toute la vallée. (2 × 2 cases)', cost: { taille: 80, verre: 120, alu: 60 }, cat: 'energie', kind: 'pool', size: 2, manaCap: 2000, build: 36, tech: 'telluriques' }),
  cristalliere: B({ id: 'cristalliere', name: 'Cristallière', desc: 'Le verre et le silicium chantent ensemble jusqu\'à devenir cristal (✨ 1) : 2 verres + 1 silicium → 1 cristal d\'éther. (2 × 2 cases)', cost: { beton: 120, alu: 100, verre: 100 }, cat: 'ateliers', kind: 'machine', size: 2, mana: 1, recipe: { inputs: { verre: 2, silicium: 1 }, output: 'cristal', n: 1, seconds: 3 }, recipes: [{ inputs: { verre: 2, silicium: 1 }, output: 'cristal', n: 1, seconds: 3 }, { inputs: { obsidienne: 2 }, output: 'cristal', n: 2, seconds: 3 }], build: 40, tech: 'cristaux' }),
  athanor: B({ id: 'athanor', name: 'Athanor', desc: 'Le four des alchimistes (✨ 2) : il change une matière en une autre. Touche-le pour choisir : les déchets radioactifs deviennent de la poussière d\'étoile, la pierre devient du fer, le bois du charbon… (2 × 2 cases)', cost: { brique: 300, cristal: 30, laiton: 100 }, cat: 'ateliers', kind: 'machine', size: 2, mana: 2, recipe: { inputs: { dechet: 2 }, output: 'poussiere', n: 2, seconds: 3 }, recipes: [{ inputs: { dechet: 2 }, output: 'poussiere', n: 2, seconds: 3 }, { inputs: { plutonium: 1 }, output: 'poussiere', n: 6, seconds: 4 }, { inputs: { pierre: 6 }, output: 'fer', n: 3, seconds: 3 }, { inputs: { bois: 6 }, output: 'charbon', n: 4, seconds: 3 }, { inputs: { fer: 4 }, output: 'cuivre', n: 3, seconds: 3 }, { inputs: { cuivre: 4 }, output: 'zinc', n: 3, seconds: 3 }, { inputs: { argile: 6 }, output: 'bauxite', n: 3, seconds: 3 }, { inputs: { charbon: 6 }, output: 'uranium', n: 1, seconds: 4 }], build: 44, tech: 'alchimie' }),
  forgeor: B({ id: 'forgeor', name: 'Forge d\'orichalque', desc: 'Le métal des légendes, qui garde le mana comme une éponge (✨ 2) : 2 laitons + 1 aluminium + 1 cristal → 2 orichalques. (2 × 2 cases)', cost: { brique: 300, acier: 200, cristal: 60 }, cat: 'ateliers', kind: 'machine', size: 2, mana: 2, recipe: { inputs: { laiton: 2, alu: 1, cristal: 1 }, output: 'orichalque', n: 2, seconds: 4 }, build: 50, tech: 'orichalques' }),
  graveur: B({ id: 'graveur', name: 'Table des graveurs', desc: 'On taille la pierre et on y couche la poussière d\'étoile, sur 2 cases : 1 pierre sculptée + 1 poussière → 2 runes vierges.', cost: { taille: 60, planche: 80, cristal: 10 }, cat: 'ateliers', kind: 'machine', shape: ['XO'], recipe: { inputs: { taille: 1, poussiere: 1 }, output: 'runev', n: 2, seconds: 4 }, build: 30, tech: 'runes' }),
  scriptorium: B({ id: 'scriptorium', name: 'Scriptorium', desc: 'Les moines-savants écrivent les runes (✨ 1), sur 3 cases. Touche-le pour choisir : hâte, abondance ou sobriété. Une rune se grave ensuite sur n\'importe quel atelier ou récolteur, même des premiers âges : touche-le.', cost: { taille: 100, cristal: 40, livre: 200 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], mana: 1, recipe: { inputs: { runev: 2, orichalque: 1, ressort: 1 }, output: 'runehate', n: 1, seconds: 6 }, recipes: [{ inputs: { runev: 2, orichalque: 1, ressort: 1 }, output: 'runehate', n: 1, seconds: 6 }, { inputs: { runev: 2, cristal: 1, ble: 20 }, output: 'runeabond', n: 1, seconds: 6 }, { inputs: { runev: 2, cristal: 1, livre: 2 }, output: 'runesobre', n: 1, seconds: 6 }], build: 44, tech: 'runes' }),
  alambic: B({ id: 'alambic', name: 'Alambic', desc: 'Des baies et des herbes du premier jour, une pincée d\'étoile (✨ 1) : 6 baies + 4 fibres + 1 poussière → 2 élixirs. (2 × 2 cases)', cost: { verre: 200, laiton: 80, cristal: 20 }, cat: 'ateliers', kind: 'machine', size: 2, mana: 1, recipe: { inputs: { baies: 6, fibres: 4, poussiere: 1 }, output: 'elixir', n: 2, seconds: 4 }, build: 36, tech: 'elixirs' }),
  golemerie: B({ id: 'golemerie', name: 'Atelier des golems', desc: 'On taille un corps, on y coule de l\'orichalque, on écrit la vie dessus (✨ 3) : 10 moellons + 3 orichalques + 1 rune de hâte + 4 transistors → 1 golem. (3 × 3 cases)', cost: { beton: 400, taille: 200, orichalque: 100 }, cat: 'ateliers', kind: 'machine', size: 3, mana: 3, recipe: { inputs: { moellon: 10, orichalque: 3, runehate: 1, transistor: 4 }, output: 'golem', n: 1, seconds: 12 }, build: 80, tech: 'golems' }),
  cairn: B({ id: 'cairn', name: 'Cercle des golems', desc: 'Douze golems y dorment debout, et se lèvent dès qu\'il y a un chantier : 12 bâtisseurs de plus, qui ne mangent rien et ne logent nulle part (✨ 0,5). (2 × 2 cases)', cost: { golem: 12, taille: 60, cristal: 20 }, cat: 'clan', kind: 'golems', size: 2, golems: 12, mana: 0.5, build: 40, tech: 'golems' }),
  portail: B({ id: 'portail', name: 'Portail', desc: 'Ce qui entre dans un portail sort aussitôt par la flèche de son jumeau, où qu\'il soit : montagnes, mers et distances n\'existent plus. Pose-en deux : ils se lient tout seuls (touche-les pour changer). ✨ 0,03 par objet.', cost: { orichalque: 30, cristal: 30, taille: 20 }, cat: 'transport', kind: 'portal', build: 30, tech: 'portails' }),
  riviere: B({ id: 'riviere', name: 'Rivière de lumière', desc: 'Un ruisseau de mana où les objets voguent : 28 cases par seconde. Se pose par-dessus un sentier.', cost: { cristal: 1, poussiere: 1 }, cat: 'transport', kind: 'path', speed: 28, family: 'sentier', tier: 10, look: 10, build: 1.6, tech: 'rivieres' }),
  tourmage: B({ id: 'tourmage', name: 'Tour des mages', desc: 'Une tour qui a oublié de toucher le sol : ses étages flottent les uns au-dessus des autres. Abrite 750 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { taille: 400, orichalque: 120, cristal: 200, elixir: 50 }, cat: 'clan', kind: 'house', size: 3, housing: 750, family: 'maison', tier: 11, look: 11, build: 160, tech: 'mages' }),
  follets: B({ id: 'follets', name: 'Lanterne aux follets', desc: 'Des feux follets apprivoisés tournent dans un bocal. Pour la beauté des nuits.', cost: { verre: 4, poussiere: 1 }, cat: 'clan', kind: 'decor', build: 3, tech: 'elixirs' }),
  // ---- Numérique : le calcul (serveurs), les programmes, les drones qui portent tout ; le Grand Calculateur
  salleblanche: B({ id: 'salleblanche', name: 'Salle blanche', desc: 'Pas un grain de poussière, des combinaisons blanches (⚡ 60, eau 1) : 2 siliciums + 1 cristal d\'éther → 3 plaquettes, si pures qu\'on s\'y voit. (2 × 2 cases)', cost: { beton: 200, verre: 200, alu: 120 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 60, water: 1, recipe: { inputs: { silicium: 2, cristal: 1 }, output: 'plaquette', n: 3, seconds: 4 }, build: 50, tech: 'puces' }),
  etireuse: B({ id: 'etireuse', name: 'Étireuse de fibre', desc: 'Une goutte de verre fondu tombe de très haut et devient un fil de lumière (⚡ 30), sur 3 cases : 3 verres + 1 plastique → 6 fibres optiques.', cost: { beton: 120, alu: 80, bobine: 40 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 30, recipe: { inputs: { verre: 3, plastique: 1 }, output: 'fibreo', n: 6, seconds: 3 }, build: 44, tech: 'optronique' }),
  graveuse: B({ id: 'graveuse', name: 'Graveuse de puces', desc: 'La lumière écrit des runes trop petites pour l\'œil (⚡ 120, ✨ 2) : 2 plaquettes + 1 orichalque + 6 transistors → 4 puces. (3 × 3 cases)', cost: { beton: 500, orichalque: 80, transistor: 300, verre: 200 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 120, mana: 2, recipe: { inputs: { plaquette: 2, orichalque: 1, transistor: 6 }, output: 'puce', n: 4, seconds: 4 }, build: 90, tech: 'puces' }),
  usinecarte: B({ id: 'usinecarte', name: 'Ligne des cartes', desc: 'Des bras posent mille pièces à la minute (⚡ 40), sur 3 cases : 2 puces + 2 cuivres + 1 plastique → 2 cartes mères.', cost: { beton: 160, robot: 6, alu: 80 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 40, recipe: { inputs: { puce: 2, cuivre: 2, plastique: 1 }, output: 'carte', n: 2, seconds: 3 }, build: 50, tech: 'informatique' }),
  ecranerie: B({ id: 'ecranerie', name: 'Usine à écrans', desc: 'Deux verres, et entre eux des millions de points de couleur (⚡ 40) : 2 verres + 1 aluminium + 3 transistors → 2 écrans. (2 × 2 cases)', cost: { beton: 160, alu: 100, transistor: 100 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 40, recipe: { inputs: { verre: 2, alu: 1, transistor: 3 }, output: 'ecran', n: 2, seconds: 3 }, build: 50, tech: 'informatique' }),
  montageordi: B({ id: 'montageordi', name: 'Montage des ordinateurs', desc: 'Quatre postes (⚡ 40) : 1 carte mère + 1 écran + 1 accumulateur + 2 plastiques → 1 ordinateur.', cost: { beton: 240, robot: 10, carte: 20 }, cat: 'ateliers', kind: 'machine', shape: ['XXXO'], elec: 40, recipe: { inputs: { carte: 1, ecran: 1, accu: 1, plastique: 2 }, output: 'ordi', n: 1, seconds: 3 }, build: 60, tech: 'ordinateurs' }),
  usinedrone: B({ id: 'usinedrone', name: 'Usine à drones', desc: 'Ils sortent en vol de la chaîne (⚡ 80) : 1 carte mère + 2 moteurs électriques + 2 aluminiums + 1 accumulateur → 2 drones. (3 × 3 cases)', cost: { beton: 400, alu: 200, robot: 20, carte: 30 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 80, recipe: { inputs: { carte: 1, moteurel: 2, alu: 2, accu: 1 }, output: 'drone', n: 2, seconds: 5 }, build: 80, tech: 'drones' }),
  noyauterie: B({ id: 'noyauterie', name: 'Berceau des noyaux', desc: 'On y couche une rune dans un nid de puces, et on attend qu\'elle ouvre les yeux (⚡ 100, ✨ 4) : 6 puces + 1 rune de hâte + 4 fibres optiques → 1 noyau pensant. (2 × 2 cases)', cost: { beton: 400, orichalque: 200, ordi: 40 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 100, mana: 4, recipe: { inputs: { puce: 6, runehate: 1, fibreo: 4 }, output: 'noyau', n: 1, seconds: 6 }, build: 90, tech: 'ia' }),
  fabnum: B({ id: 'fabnum', name: 'Fabrique numérique', desc: 'Elle imprime ce qu\'on lui demande, couche par couche (⚡ 160) : douze modèles, du rouage au robot, deux fois plus vite que l\'Usine robotisée. Servie par des drones, elle peut choisir seule ce qui manque le plus. Se pose par-dessus une usine automatisée. (3 × 3 cases)', cost: { beton: 500, ordi: 20, robot: 30, fibreo: 100 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 160, recipe: { inputs: { acier: 8 }, output: 'tole', n: 14, seconds: 3 }, recipes: [{ inputs: { acier: 8 }, output: 'tole', n: 14, seconds: 3 }, { inputs: { cuivre: 8, caoutchouc: 2 }, output: 'fil', n: 30, seconds: 3 }, { inputs: { fil: 24, acier: 4 }, output: 'bobine', n: 10, seconds: 3 }, { inputs: { bobine: 8, acier: 4, rouage: 4 }, output: 'moteurel', n: 10, seconds: 5 }, { inputs: { verre: 4, fil: 4 }, output: 'ampoule', n: 20, seconds: 3 }, { inputs: { tole: 8, rouage: 8, rivet: 16 }, output: 'piston', n: 20, seconds: 4 }, { inputs: { piston: 8, tole: 8, rouage: 8, essence: 2 }, output: 'moteur', n: 12, seconds: 5 }, { inputs: { laiton: 4 }, output: 'rouage', n: 20, seconds: 3 }, { inputs: { barre: 4 }, output: 'rivet', n: 40, seconds: 3 }, { inputs: { silicium: 3, fil: 3, plastique: 3 }, output: 'transistor', n: 12, seconds: 4 }, { inputs: { zinc: 6, alu: 2, plastique: 2 }, output: 'accu', n: 6, seconds: 4 }, { inputs: { moteurel: 4, transistor: 12, alu: 4, accu: 2 }, output: 'robot', n: 3, seconds: 6 }], family: 'usinelec', tier: 3, look: 3, build: 100, tech: 'fabnums' }),
  serveur: B({ id: 'serveur', name: 'Salle des serveurs', desc: 'Des armoires qui réfléchissent (⚡ 80, eau 2 pour les refroidir) : +40 de calcul 🖥 pour toute la vallée. Chaque machine programmée ou servie par des drones en prend 1. (2 × 2 cases)', cost: { beton: 200, puce: 60, fibreo: 60, alu: 60 }, cat: 'energie', kind: 'server', size: 2, elec: 80, water: 2, calcOut: 40, build: 50, tech: 'logique' }),
  serveur2: B({ id: 'serveur2', name: 'Centre de calcul', desc: 'Des noyaux pensants en grappe (⚡ 240, eau 4) : +200 de calcul 🖥. Se pose par-dessus une salle des serveurs. (2 × 2 cases)', cost: { noyau: 8, ordi: 30, fibreo: 200, beton: 300 }, cat: 'energie', kind: 'server', size: 2, elec: 240, water: 4, calcOut: 200, family: 'serveur', tier: 2, look: 2, build: 80, tech: 'grappes' }),
  panneau: B({ id: 'panneau', name: 'Champ solaire', desc: 'Du silicium tourné vers le soleil : 60 ⚡ en plein jour, presque rien la nuit, et rien à lui donner, jamais. Des batteries gardent le courant du jour pour la nuit. (2 × 2 cases)', cost: { silicium: 40, alu: 30, verre: 40, puce: 4 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 60, sun: true, build: 24, tech: 'solaire' }),
  ruche: B({ id: 'ruche', name: 'Ruche à drones', desc: 'Vingt drones y dorment et s\'y rechargent (⚡ 40, 🖥 4). Dans un rayon de 16 cases, touche une machine et choisis « Servie par drones » : ils lui apportent tout ce qu\'il lui faut depuis le camp, et rapportent ce qu\'elle fabrique. Plus un seul sentier. Deux ruches dont les zones se touchent travaillent ensemble. (2 × 2 cases)', cost: { drone: 20, beton: 150, fibreo: 40, carte: 10 }, cat: 'transport', kind: 'hive', size: 2, elec: 40, calc: 4, drones: 20, reach: 16, build: 50, tech: 'drones' }),
  ruche2: B({ id: 'ruche2', name: 'Grande ruche', desc: 'Soixante drones, un rayon de 26 cases (⚡ 120, 🖥 10). Se pose par-dessus une ruche. (2 × 2 cases)', cost: { drone: 40, noyau: 4, alu: 200, fibreo: 100 }, cat: 'transport', kind: 'hive', size: 2, elec: 120, calc: 10, drones: 60, reach: 26, family: 'ruche', tier: 2, look: 2, build: 80, tech: 'essaim' }),
  coffreoffre: B({ id: 'coffreoffre', name: 'Coffre d\'offre', desc: 'Ce qui y arrive par sentier est à la disposition des drones de la ruche voisine : ils le portent au camp, aux machines servies ou aux coffres de demande. Garde 120 objets.', cost: { alu: 20, puce: 2, planche: 20 }, cat: 'transport', kind: 'offer', cap: 120, build: 10, tech: 'drones' }),
  coffredemande: B({ id: 'coffredemande', name: 'Coffre de demande', desc: 'Touche-le pour choisir une ressource : les drones de la ruche voisine l\'en remplissent, et il la sort dans le sens de sa flèche. Garde 60 objets.', cost: { alu: 20, puce: 4, planche: 20 }, cat: 'transport', kind: 'ask', filter: true, cap: 60, build: 10, tech: 'drones' }),
  tourconnect: B({ id: 'tourconnect', name: 'Tour connectée', desc: 'Des jardins à chaque étage, des façades qui parlent : abrite 1 200 villageois. Se pose par-dessus une maison. (3 × 3 cases)', cost: { beton: 1500, verre: 800, ordi: 60, fibreo: 200 }, cat: 'clan', kind: 'house', size: 3, housing: 1200, family: 'maison', tier: 12, look: 12, build: 180, tech: 'connectees' }),
  ecrangeant: B({ id: 'ecrangeant', name: 'Écran géant', desc: 'Les nouvelles du clan, en couleurs, jour et nuit. Attire 50 villageois. (2 × 2 cases)', cost: { ecran: 40, alu: 40, puce: 10 }, cat: 'clan', kind: 'decor', size: 2, housing: 50, build: 30, tech: 'informatique' }),
  calculateur: B({ id: 'calculateur', name: 'Le Grand Calculateur', desc: 'Le chantier du grand projet de l\'âge du numérique, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevé, il donne 400 de calcul 🖥.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Ère néo : les étages (toute machine ou maison monte), nanotubes, fusion, hologrammes, androïdes ; l'Arcologie
  nanoforge: B({ id: 'nanoforge', name: 'Nanoforge', desc: 'Elle file le carbone atome par atome (⚡ 120) : 3 graphites + 1 cristal d\'éther → 4 nanotubes, cent fois plus solides que l\'acier. C\'est l\'ossature de tous les étages. (2 × 2 cases)', cost: { beton: 300, puce: 60, orichalque: 60 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 120, recipe: { inputs: { graphite: 3, cristal: 1 }, output: 'nanotube', n: 4, seconds: 3 }, build: 60, tech: 'nanotubes' }),
  distillateur: B({ id: 'distillateur', name: 'Distillerie d\'eau lourde', desc: 'Une goutte sur six mille est différente, et c\'est elle qu\'on garde (⚡ 100, eau 8) : 1 deutérium toutes les 3 s, sans rien d\'autre que de l\'eau. (2 × 2 cases)', cost: { acier: 300, alu: 200, puce: 40 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 100, water: 8, recipe: { inputs: {  }, output: 'deuterium', n: 1, seconds: 3 }, build: 60, tech: 'cryogenie' }),
  cryoforge: B({ id: 'cryoforge', name: 'Cryoforge', desc: 'À deux cents degrés sous zéro, le courant ne rencontre plus rien (⚡ 120), sur 3 cases : 1 orichalque + 2 cuivres + 1 nanotube → 2 supraconducteurs.', cost: { beton: 300, alu: 160, puce: 60 }, cat: 'ateliers', kind: 'machine', shape: ['XXO'], elec: 120, recipe: { inputs: { orichalque: 1, cuivre: 2, nanotube: 1 }, output: 'supra', n: 2, seconds: 3 }, build: 60, tech: 'cryogenie' }),
  holographe: B({ id: 'holographe', name: 'Atelier des hologrammes', desc: 'De la lumière qui tient debout toute seule (⚡ 80, ✨ 1) : 1 écran + 1 cristal d\'éther + 1 puce → 2 hologrammes. (2 × 2 cases)', cost: { beton: 300, verre: 300, ordi: 20 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 80, mana: 1, recipe: { inputs: { ecran: 1, cristal: 1, puce: 1 }, output: 'holo', n: 2, seconds: 3 }, build: 60, tech: 'holos' }),
  bioforge: B({ id: 'bioforge', name: 'Berceau des androïdes', desc: 'Un corps de robot, un noyau qui pense, une peau de nanotubes et une goutte d\'élixir (⚡ 200) : 1 robot + 1 noyau pensant + 6 nanotubes + 1 élixir → 1 androïde. (3 × 3 cases)', cost: { beton: 800, supra: 200, holo: 100, ordi: 60 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 200, recipe: { inputs: { robot: 1, noyau: 1, nanotube: 6, elixir: 1 }, output: 'androide', n: 1, seconds: 6 }, build: 120, tech: 'androides' }),
  tokamak: B({ id: 'tokamak', name: 'Tokamak', desc: 'Un soleil dans un anneau (eau 8) : 6 000 ⚡ avec un deutérium toutes les 12 s, sans déchet, sans danger, au milieu des maisons s\'il le faut. Il met une demi-minute à s\'allumer. (4 × 4 cases)', cost: { supra: 600, beton: 2500, bobine: 1000, nanotube: 600 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 6000, water: 8, fuel: { deuterium: 12 }, slow: 30, build: 240, tech: 'fusion' }),
  vactube: B({ id: 'vactube', name: 'Tube à vide', desc: 'Un tube sans air où les capsules filent sans un bruit : 40 cases par seconde. Se pose par-dessus un sentier.', cost: { nanotube: 2, verre: 2, supra: 1 }, cat: 'transport', kind: 'path', speed: 40, family: 'sentier', tier: 11, look: 11, build: 2, tech: 'vactubes' }),
  megabloc: B({ id: 'megabloc', name: 'Mégabloc', desc: 'Une ville dans un seul immeuble, ses rues sont des couloirs, son ciel un plafond d\'hologrammes : abrite 2 000 villageois par étage construit. Se pose par-dessus une maison. (3 × 3 cases)', cost: { beton: 3000, nanotube: 600, holo: 100, verre: 1000 }, cat: 'clan', kind: 'house', size: 3, housing: 2000, family: 'maison', tier: 13, look: 13, build: 220, tech: 'megablocs' }),
  mine9: B({ id: 'mine9', name: 'Foreuse laser', desc: 'Un trait de lumière qui fend la montagne (⚡ 250). Rayon de 8 cases (jusqu\'à 70 veines), et plus rien n\'est trop dur. Se pose par-dessus une mine.', cost: { supra: 60, nanotube: 200, robot: 30, noyau: 2 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'], dig: 12, elec: 250, period: 1.6, radius: 8, maxN: 70, family: 'mine', tier: 9, look: 9, build: 90, tech: 'lasers' }),
  ferme: B({ id: 'ferme', name: 'Ferme verticale', desc: 'Des champs empilés sous des soleils roses (⚡ 120, eau 6). Touche-la pour choisir : blé, baies ou fibres. Se pose par-dessus une serre ou un champ. (3 × 3 cases)', cost: { nanotube: 300, verre: 600, puce: 60, beton: 600 }, cat: 'recolte', kind: 'machine', size: 3, elec: 120, water: 6, recipe: { inputs: {  }, output: 'ble', n: 40, seconds: 3 }, recipes: [{ inputs: {  }, output: 'ble', n: 40, seconds: 3 }, { inputs: {  }, output: 'baies', n: 40, seconds: 3 }, { inputs: {  }, output: 'fibres', n: 40, seconds: 3 }], family: 'champ', tier: 3, look: 3, build: 80, tech: 'fermes' }),
  cairn2: B({ id: 'cairn2', name: 'Dortoir des androïdes', desc: 'Quarante androïdes rangés debout, les yeux fermés, qui s\'éveillent au premier chantier : 60 bâtisseurs de plus, sans repas ni logement (✨ 0,5). Se pose par-dessus un cercle des golems. (2 × 2 cases)', cost: { androide: 40, beton: 300, holo: 20 }, cat: 'clan', kind: 'golems', size: 2, golems: 60, mana: 0.5, family: 'cairn', tier: 2, look: 2, build: 80, tech: 'androides' }),
  neon: B({ id: 'neon', name: 'Enseigne au néon', desc: 'Personne ne sait ce qu\'elle vend, mais elle clignote. Attire 60 villageois.', cost: { verre: 20, holo: 4, puce: 2 }, cat: 'clan', kind: 'decor', housing: 60, build: 12, tech: 'holos' }),
  arcologie: B({ id: 'arcologie', name: 'L\'Arcologie', desc: 'Le chantier du grand projet de l\'ère néo, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevée, elle abrite 10 000 villageois.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Espace : les pas de tir, la station en orbite (orbit.ts), le courant qui tombe du ciel ; l'Ascenseur spatial
  ergolerie: B({ id: 'ergolerie', name: 'Usine à ergols', desc: 'Ce qui brûle là où il n\'y a pas d\'air (⚡ 100, eau 2) : 4 essences + 1 deutérium → 6 ergols. (2 × 2 cases)', cost: { acier: 400, nanotube: 100, puce: 40 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 100, water: 2, recipe: { inputs: { essence: 4, deuterium: 1 }, output: 'ergol', n: 6, seconds: 3 }, build: 70, tech: 'ergols' }),
  fuseerie: B({ id: 'fuseerie', name: 'Hall des fusées', desc: 'On les couche pour les construire, on les lève pour partir (⚡ 200) : 12 nanotubes + 20 aluminiums + 2 supraconducteurs + 1 ordinateur → 1 fusée. Chaque pas de tir en demande une ; elle revient se poser à chaque voyage. (3 × 3 cases)', cost: { beton: 1500, robot: 60, nanotube: 300, androide: 6 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 200, recipe: { inputs: { nanotube: 12, alu: 20, supra: 2, ordi: 1 }, output: 'fusee', n: 1, seconds: 10 }, build: 140, tech: 'fusees' }),
  pasdetir: B({ id: 'pasdetir', name: 'Pas de tir', desc: 'Un quai pour les vaisseaux. Chaque pas de tir fait place à 6 vaisseaux de plus sur les routes entre tes mondes (bouton 🌍) ; ils se chargent dans les réserves et s\'y déchargent tout seuls. (4 × 4 cases)', cost: { fusee: 1, beton: 4000, acier: 1500, supra: 100 }, cat: 'transport', kind: 'pad', size: 4, build: 200, tech: 'fusees' }),
  rectenna: B({ id: 'rectenna', name: 'Rectenna', desc: 'Un champ de fils tendus vers le ciel : il reçoit ce que lui envoient les miroirs de la station, jusqu\'à 12 000 ⚡, jour et nuit. (3 × 3 cases)', cost: { alu: 800, supra: 200, alliagez: 60 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 12000, beam: true, build: 90, tech: 'miroirs' }),
  tournuage: B({ id: 'tournuage', name: 'Tour des nuages', desc: 'Son sommet dort au-dessus de la pluie : abrite 5 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { alliagez: 200, beton: 6000, nanotube: 1500, holo: 300 }, cat: 'clan', kind: 'house', size: 3, housing: 5000, family: 'maison', tier: 14, look: 14, build: 260, tech: 'tournuages' }),
  ascenseur: B({ id: 'ascenseur', name: 'L\'Ascenseur spatial', desc: 'Le chantier du grand projet de l\'âge de l\'espace, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevé, il porte la route de la Terre à la Station : 40 objets par seconde dans chaque sens, sans fusée ni ergol.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Planètes : les colonies (planets.ts) et leurs convois, l'hélium 3, les graines de monde ; le Terraformeur
  chantiernaval: B({ id: 'chantiernaval', name: 'Chantier astral', desc: 'On y construit des navires qui ne toucheront jamais l\'eau (⚡ 300) : 12 alliages d\'apesanteur + 10 supraconducteurs + 40 nanotubes + 4 ordinateurs → 1 cargo. Il en faut un pour se poser sur un monde, et d\'autres pour ouvrir des routes (bouton 🌍). (3 × 3 cases)', cost: { beton: 3000, alliagez: 200, androide: 20, robot: 100 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 300, recipe: { inputs: { alliagez: 12, supra: 10, nanotube: 40, ordi: 4 }, output: 'cargo', n: 1, seconds: 12 }, build: 160, tech: 'navires' }),
  semoir: B({ id: 'semoir', name: 'Semoir des mondes', desc: 'Un peu de chaque monde dans une coque pas plus grosse qu\'une noix (⚡ 400, ✨ 4) : 2 iridiums + 2 héliums 3 + 2 éclairs + 2 biogels + 1 élixir → 1 graine de monde. (3 × 3 cases)', cost: { iridium: 200, helium3: 200, biogel: 100, cristalpur: 200 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 400, mana: 4, recipe: { inputs: { iridium: 2, helium3: 2, eclair: 2, biogel: 2, elixir: 1 }, output: 'graine', n: 1, seconds: 6 }, build: 160, tech: 'semences' }),
  biodome: B({ id: 'biodome', name: 'Biodôme', desc: 'Une forêt sous cloche, et des maisons dans les branches : abrite 12 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { iridium: 300, biogel: 200, verre: 4000, alliagez: 300 }, cat: 'clan', kind: 'house', size: 3, housing: 12000, family: 'maison', tier: 15, look: 15, build: 300, tech: 'biodomes' }),
  tokamak2: B({ id: 'tokamak2', name: 'Tokamak à hélium 3', desc: 'La réaction la plus propre qui soit : 30 000 ⚡ avec un hélium 3 toutes les 15 s (eau 8). Se pose par-dessus un tokamak. (4 × 4 cases)', cost: { iridium: 400, helium3: 200, supra: 2000, alliagez: 400 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 30000, water: 8, fuel: { helium3: 15 }, slow: 30, family: 'tokamak', tier: 2, look: 2, build: 280, tech: 'helium' }),
  batterie2: B({ id: 'batterie2', name: 'Bouteille à foudre', desc: 'Un orage entier, tenu en cage : garde 600 000 ⚡ × s. De quoi passer toutes les nuits. Se pose par-dessus une salle des batteries. (2 × 2 cases)', cost: { eclair: 120, iridium: 80, orichalque: 400 }, cat: 'energie', kind: 'accu', size: 2, store: 600000, family: 'batterie', tier: 2, look: 2, build: 120, tech: 'foudrecage' }),
  jardinmonde: B({ id: 'jardinmonde', name: 'Jardin des quatre mondes', desc: 'Une fleur de lave, une fougère de givre, un lierre d\'orage et un arbre qui respire. Attire 200 villageois. (2 × 2 cases)', cost: { iridium: 20, helium3: 20, eclair: 20, biogel: 20 }, cat: 'clan', kind: 'decor', size: 2, housing: 200, build: 60, tech: 'biodomes' }),
  terraformeur: B({ id: 'terraformeur', name: 'Le Terraformeur', desc: 'Le chantier du grand projet de l\'âge des planètes, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevé, il réveille aussi ta propre terre : toutes les récoltes donnent 30 % de plus.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Étoiles : l'essaim de Dyson (dyson.ts), l'antimatière, le neutronium
  voilerie: B({ id: 'voilerie', name: 'Voilerie', desc: 'Une toile plus fine qu\'une pensée, large comme un champ (⚡ 500) : 1 iridium + 4 nanotubes + 1 cristal parfait → 6 voiles solaires. (3 × 3 cases)', cost: { iridium: 300, alliagez: 300, graine: 4, robot: 100 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 500, recipe: { inputs: { iridium: 1, nanotube: 4, cristalpur: 1 }, output: 'voile', n: 6, seconds: 4 }, build: 160, tech: 'voiles' }),
  canonvoile: B({ id: 'canonvoile', name: 'Canon à voiles', desc: 'Il ne tire sur personne : il tire vers le soleil (⚡ 2 000). Envoie une voile toutes les 2 s sur l\'orbite choisie (bouton ☀). Une voile lancée ne se perd jamais. (3 × 3 cases)', cost: { iridium: 500, supra: 2000, eclair: 200, beton: 5000 }, cat: 'transport', kind: 'launcher', size: 3, elec: 2000, period: 2, cap: 60, build: 200, tech: 'canons' }),
  heliophare: B({ id: 'heliophare', name: 'Phare du soleil', desc: 'Un rayon descend, droit comme un fil à plomb : jusqu\'à 100 000 ⚡, jour et nuit, selon la lumière que l\'essaim envoie vers le sol. (3 × 3 cases)', cost: { iridium: 400, cristalpur: 400, supra: 1500 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 100000, lum: true, build: 160, tech: 'phares' }),
  collisionneur: B({ id: 'collisionneur', name: 'Collisionneur', desc: 'Un anneau où la lumière se cogne à elle-même jusqu\'à devenir son contraire (⚡ 3 000, et 250 ☀ de l\'essaim) : 1 hélium 3 + 1 éclair → 2 antimatières. (4 × 4 cases)', cost: { supra: 4000, iridium: 800, eclair: 300, beton: 8000 }, cat: 'ateliers', kind: 'machine', size: 4, elec: 3000, lum: true, recipe: { inputs: { helium3: 1, eclair: 1 }, output: 'antimatiere', n: 2, seconds: 4 }, build: 260, tech: 'collision' }),
  pressestellaire: B({ id: 'pressestellaire', name: 'Presse stellaire', desc: 'Elle serre l\'acier jusqu\'à ce qu\'il n\'y ait plus de vide dedans (⚡ 2 000) : 60 aciers + 2 iridiums + 1 antimatière → 2 neutroniums. Une cuillère pèse une montagne. (3 × 3 cases)', cost: { iridium: 1000, antimatiere: 60, beton: 8000 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 2000, recipe: { inputs: { acier: 60, iridium: 2, antimatiere: 1 }, output: 'neutronium', n: 2, seconds: 5 }, build: 220, tech: 'neutron' }),
  forgeetoile: B({ id: 'forgeetoile', name: 'Berceau d\'étoiles', desc: 'Ça tient dans la main, et ça éclairerait un monde (⚡ 4 000, ✨ 10) : 4 neutroniums + 4 antimatières + 4 biogels + 10 cristaux parfaits → 1 cœur d\'étoile. (3 × 3 cases)', cost: { neutronium: 200, antimatiere: 200, graine: 20 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 4000, mana: 10, recipe: { inputs: { neutronium: 4, antimatiere: 4, biogel: 4, cristalpur: 10 }, output: 'coeuretoile', n: 1, seconds: 8 }, build: 260, tech: 'coeurs' }),
  tourastre: B({ id: 'tourastre', name: 'Tour des astres', desc: 'Elle ne touche presque plus le sol : abrite 30 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { neutronium: 60, iridium: 1500, biogel: 600, holo: 2000 }, cat: 'clan', kind: 'house', size: 3, housing: 30000, family: 'maison', tier: 16, look: 16, build: 340, tech: 'astres' }),
  petitsoleil: B({ id: 'petitsoleil', name: 'Petit soleil', desc: 'Il flotte à hauteur d\'épaule et ne brûle personne. Les enfants lui parlent. Attire 600 villageois. (2 × 2 cases)', cost: { coeuretoile: 1, iridium: 40 }, cat: 'clan', kind: 'decor', size: 2, housing: 600, build: 60, tech: 'coeurs' }),
  dyson: B({ id: 'dyson', name: 'La Sphère de Dyson', desc: 'Le chantier du grand projet de l\'âge des étoiles, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevée, elle tend un fil entre toutes les voiles : l\'essaim donne deux fois plus de lumière.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Galaxie : les trous de ver et les peuples (galaxy.ts), la matière noire
  clefferie: B({ id: 'clefferie', name: 'Serrurerie stellaire', desc: 'Chaque trou de ver a sa serrure, et elle change tout le temps (⚡ 6 000) : 1 cœur d\'étoile + 6 neutroniums + 20 puces → 1 clé stellaire. (3 × 3 cases)', cost: { neutronium: 400, coeuretoile: 10, noyau: 200 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 6000, recipe: { inputs: { coeuretoile: 1, neutronium: 6, puce: 20 }, output: 'cle', n: 1, seconds: 8 }, build: 260, tech: 'clefs' }),
  filature: B({ id: 'filature', name: 'Filature d\'espace', desc: 'On tire un brin dans le vide entre deux choses, et on l\'enroule (⚡ 5 000, ✨ 6) : 3 matières noires + 8 supraconducteurs → 3 fils d\'espace. (3 × 3 cases)', cost: { neutronium: 400, antimatiere: 200, matnoire: 60 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 5000, mana: 6, recipe: { inputs: { matnoire: 3, supra: 8 }, output: 'filespace', n: 3, seconds: 5 }, build: 240, tech: 'filaments' }),
  trounoir: B({ id: 'trounoir', name: 'Puits de nuit', desc: 'Un trou noir gros comme une bille, qu\'on nourrit à la petite cuillère : 400 000 ⚡ avec une matière noire toutes les 20 s. Il met une minute à s\'éveiller. (4 × 4 cases)', cost: { matnoire: 200, neutronium: 800, supra: 8000 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 400000, fuel: { matnoire: 20 }, slow: 60, build: 320, tech: 'puitsnuit' }),
  devoreuse: B({ id: 'devoreuse', name: 'Dévoreuse', desc: 'Elle n\'extrait pas : elle fait tomber (⚡ 4 000). Rayon de 9 cases, jusqu\'à 90 veines d\'un coup. Se pose par-dessus une mine.', cost: { matnoire: 60, filespace: 40, neutronium: 100 }, cat: 'recolte', kind: 'extractor', nodes: ['vcuivre', 'vetain', 'vfer', 'vhouille', 'vzinc', 'vbauxite', 'vuranium'], dig: 20, elec: 4000, period: 1, radius: 9, maxN: 90, family: 'mine', tier: 10, look: 10, build: 160, tech: 'devoreuses' }),
  citemonde: B({ id: 'citemonde', name: 'Cité-monde', desc: 'Chaque porte donne sur une autre planète, et le loyer dépend de la vue : abrite 100 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { filespace: 200, matnoire: 200, neutronium: 400, holo: 5000 }, cat: 'clan', kind: 'house', size: 3, housing: 100000, family: 'maison', tier: 17, look: 17, build: 400, tech: 'citesmonde' }),
  orrery: B({ id: 'orrery', name: 'Planétaire', desc: 'Toute la galaxie en laiton, avec un petit feu rouge là où est le clan. Attire 1 500 villageois. (2 × 2 cases)', cost: { filespace: 20, matnoire: 20, laiton: 400 }, cat: 'clan', kind: 'decor', size: 2, housing: 1500, build: 80, tech: 'filaments' }),
  porteetoiles: B({ id: 'porteetoiles', name: 'La Porte des étoiles', desc: 'Le chantier du grand projet de l\'âge galactique, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevée, elle double le débit de tous les trous de ver.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- L'Impossible : le temps, la matière programmable (time.ts)
  sablier: B({ id: 'sablier', name: 'Sablier renversé', desc: 'Le sable remonte (⚡ 10 000) : 3 fils d\'espace + 10 éclairs en bouteille → 1 instant. Il garde toujours l\'heure vraie : accélérer la vallée ne l\'accélère pas. (2 × 2 cases)', cost: { filespace: 200, neutronium: 200, verre: 5000 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 10000, real: true, recipe: { inputs: { filespace: 3, eclair: 10 }, output: 'instant', n: 1, seconds: 10 }, build: 220, tech: 'sabliers' }),
  matricier: B({ id: 'matricier', name: 'Matricier', desc: 'On lui dit ce qu\'il faut, il répond « d\'accord » (⚡ 12 000) : 2 antimatières + 4 matières noires → 24 matières programmables. (3 × 3 cases)', cost: { filespace: 300, matnoire: 300, noyau: 400 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 12000, recipe: { inputs: { antimatiere: 2, matnoire: 4 }, output: 'matprog', n: 24, seconds: 4 }, build: 260, tech: 'matiere' }),
  boucle: B({ id: 'boucle', name: 'Boucle', desc: 'Il y avait déjà un paradoxe à la sortie avant qu\'on ne l\'allume (⚡ 15 000, ✨ 20) : 20 matières programmables + 2 instants → 1 paradoxe. (3 × 3 cases)', cost: { matprog: 600, instant: 60, neutronium: 500 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 15000, mana: 20, recipe: { inputs: { matprog: 20, instant: 2 }, output: 'paradoxe', n: 1, seconds: 8 }, build: 300, tech: 'boucles' }),
  perpetuel: B({ id: 'perpetuel', name: 'Forge perpétuelle', desc: 'Elle a commencé avant le premier feu, et elle finira après le dernier (⚡ 25 000) : 3 paradoxes + 1 cœur d\'étoile + 10 matières noires → 1 éclat d\'éternité. (3 × 3 cases)', cost: { paradoxe: 40, matprog: 1500, neutronium: 1000 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 25000, recipe: { inputs: { paradoxe: 3, coeuretoile: 1, matnoire: 10 }, output: 'eternite', n: 1, seconds: 12 }, build: 340, tech: 'eternels' }),
  coeurfixe: B({ id: 'coeurfixe', name: 'Cœur immobile', desc: 'Tout tourne autour, lui non : 2 000 000 ⚡ avec un instant toutes les 30 s. Il met une minute à s\'arrêter tout à fait. (4 × 4 cases)', cost: { paradoxe: 30, matnoire: 1500, supra: 20000 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 2000000, fuel: { instant: 30 }, slow: 60, build: 360, tech: 'immobile' }),
  germe: B({ id: 'germe', name: 'Germe d\'usine', desc: 'Plante-le, et regarde : toutes les 5 secondes, il remplace une vieille machine par la meilleure que tu connaisses, ou lui ajoute un étage. Il ne touche jamais à la moitié de tes réserves. (2 × 2 cases)', cost: { matprog: 800, androide: 400, paradoxe: 10 }, cat: 'clan', kind: 'germe', size: 2, elec: 5000, build: 260, tech: 'germes' }),
  maisontoujours: B({ id: 'maisontoujours', name: 'Maison de toujours', desc: 'Par la porte d\'entrée, c\'est aujourd\'hui. Par celle du fond, c\'était hier : il reste toujours une chambre. Abrite 400 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { paradoxe: 30, matprog: 3000, filespace: 500 }, cat: 'clan', kind: 'house', size: 3, housing: 400000, family: 'maison', tier: 18, look: 18, build: 420, tech: 'toujours' }),
  cadran: B({ id: 'cadran', name: 'Cadran sans aiguilles', desc: 'Il est l\'heure. Attire 6 000 villageois. (2 × 2 cases)', cost: { instant: 40, matprog: 200, laiton: 500 }, cat: 'clan', kind: 'decor', size: 2, housing: 6000, build: 90, tech: 'sabliers' }),
  forgetemps: B({ id: 'forgetemps', name: 'La Forge du temps', desc: 'Le chantier du grand projet de l\'âge de l\'Impossible, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevée, elle ouvre la vitesse × 10, et chaque instant dure deux fois plus.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Genèse : les lois, les étincelles, les autres univers (universe.ts)
  tablelois: B({ id: 'tablelois', name: 'Table des lois', desc: 'On écrit ce qui sera vrai. On rature beaucoup (⚡ 30 000) : 1 éclat d\'éternité + 40 fils d\'espace + 20 livres → 1 loi. (3 × 3 cases)', cost: { eternite: 20, filespace: 1000, moellon: 5000 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 30000, recipe: { inputs: { eternite: 1, filespace: 40, livre: 20 }, output: 'loi', n: 1, seconds: 12 }, build: 360, tech: 'lois' }),
  couveuse: B({ id: 'couveuse', name: 'Couveuse', desc: 'Elle garde au chaud ce qui n\'a pas encore commencé (⚡ 40 000, ✨ 30) : 1 cœur d\'étoile + 1 instant + 200 bois → 2 étincelles. (3 × 3 cases)', cost: { eternite: 20, coeuretoile: 100, matprog: 3000 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 40000, mana: 30, recipe: { inputs: { coeuretoile: 1, instant: 1, bois: 200 }, output: 'etincelle', n: 2, seconds: 8 }, build: 360, tech: 'etincelles' }),
  soufflet: B({ id: 'soufflet', name: 'Soufflet', desc: 'Il faut souffler doucement, et longtemps (⚡ 20 000) : 6 étincelles + 1 loi + 1 paradoxe → 1 braise. (3 × 3 cases)', cost: { etincelle: 60, loi: 10, eternite: 20 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 20000, recipe: { inputs: { etincelle: 6, loi: 1, paradoxe: 1 }, output: 'braise', n: 1, seconds: 15 }, build: 380, tech: 'souffle' }),
  aurore: B({ id: 'aurore', name: 'Première aurore', desc: 'Un soleil qui se lève pour la première fois, tous les matins : 12 000 000 ⚡ avec une étincelle toutes les 30 s. (4 × 4 cases)', cost: { etincelle: 80, supra: 40000, neutronium: 3000 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 12000000, fuel: { etincelle: 30 }, slow: 60, build: 400, tech: 'souffle' }),
  foyer19: B({ id: 'foyer19', name: 'Le Foyer', desc: 'Une porte, une table, un feu. Il y a de la place pour tout le monde, il y en a toujours eu : abrite 2 000 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { braise: 6, matprog: 8000, bois: 50000 }, cat: 'clan', kind: 'house', size: 3, housing: 2000000, family: 'maison', tier: 19, look: 19, build: 440, tech: 'foyers' }),
  galets: B({ id: 'galets', name: 'Les dix-neuf galets', desc: 'Un galet par âge, posés en rond. Le premier est tout usé. Attire 20 000 villageois. (2 × 2 cases)', cost: { loi: 4, pierre: 1900 }, cat: 'clan', kind: 'decor', size: 2, housing: 20000, build: 100, tech: 'lois' }),
  nouveaufeu: B({ id: 'nouveaufeu', name: 'Le Nouveau Feu', desc: 'Le chantier du dernier grand projet, sur 7 × 7 cases. Il se remplit seulement par des sentiers. Achevé, il ouvre la porte d\'autres univers.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- Autres mondes (worlds.ts) : ce qui ne se bâtit que là-bas
  plateforme: B({ id: 'plateforme', name: 'Plateforme', desc: 'Une dalle d\'acier posée sur ce qui n\'est pas du sol : le vide, la lave, une crevasse, l\'abîme ou l\'eau. On bâtit dessus comme sur la terre ferme, pour toujours.', cost: { alu: 4, acier: 2 }, cat: 'transport', kind: 'terra', terrain: 'water', worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 1, tech: 'fusees' }),
  voilure: B({ id: 'voilure', name: 'Grande voilure', desc: 'Des ailes de silicium larges comme un champ : 900 ⚡ en plein soleil. En orbite, le soleil ne se couche jamais. (3 × 3 cases)', cost: { silicium: 120, alu: 80, supra: 20 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 900, sun: true, worlds: ['orbite', 'givre', 'verdance'], build: 40, tech: 'fusees' }),
  condenseur: B({ id: 'condenseur', name: 'Condenseur', desc: 'Il fait de l\'eau avec ce que respirent les gens : 30 d\'eau par seconde, là où aucune rivière ne coule. (2 × 2 cases)', cost: { alu: 120, supra: 20, puce: 10 }, cat: 'energie', kind: 'well', size: 2, waterOut: 30, worlds: ['orbite', 'cendre', 'foudre'], build: 40, tech: 'fusees' }),
  gardien: B({ id: 'gardien', name: 'Gardien', desc: 'Il ne dort jamais, il regarde en haut (⚡ 250) : pendant une pluie de débris, il abat tout ce qui tombe à 9 cases de lui. (2 × 2 cases)', cost: { acier: 400, puce: 60, supra: 40 }, cat: 'clan', kind: 'aura', size: 2, elec: 250, radius: 9, worlds: ['orbite'], build: 50, tech: 'fusees' }),
  laboorb: B({ id: 'laboorb', name: 'Laboratoire orbital', desc: 'On y regarde loin (⚡ 200) : 1 ordinateur + 1 deutérium → 4 données stellaires. (3 × 3 cases)', cost: { ordi: 20, verre: 80, holo: 10 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 200, worlds: ['orbite'], recipe: { inputs: { ordi: 1, deuterium: 1 }, output: 'donnee', n: 4, seconds: 5 }, build: 50, tech: 'fusees' }),
  radiateur: B({ id: 'radiateur', name: 'Radiateur', desc: 'Rien ne refroidit dans le vide, sauf lui : + 40 % de vitesse aux Forges et aux Fours à 3 cases au plus.', cost: { alu: 60, supra: 20 }, cat: 'ateliers', kind: 'aura', radius: 3, worlds: ['orbite'], build: 16, tech: 'apesanteur' }),
  forgeorb: B({ id: 'forgeorb', name: 'Forge sans poids', desc: 'Des métaux qui refusent de se mélanger sur terre s\'embrassent ici (⚡ 400) : 2 supraconducteurs + 2 orichalques → 3 alliages d\'apesanteur. Elle chauffe : entoure-la de Radiateurs. (3 × 3 cases)', cost: { nanotube: 200, supra: 60, robot: 6 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 400, hot: true, worlds: ['orbite'], recipe: { inputs: { supra: 2, orichalque: 2 }, output: 'alliagez', n: 3, seconds: 5 }, build: 70, tech: 'apesanteur' }),
  fourorb: B({ id: 'fourorb', name: 'Four à cristaux parfaits', desc: 'Sans poids, un cristal pousse sans un défaut (⚡ 600) : 2 cristaux d\'éther + 1 plaquette → 2 cristaux parfaits. Il chauffe autant que la Forge. (3 × 3 cases)', cost: { alliagez: 80, verre: 200, robot: 10 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 600, hot: true, worlds: ['orbite'], recipe: { inputs: { cristal: 2, plaquette: 1 }, output: 'cristalpur', n: 2, seconds: 5 }, build: 80, tech: 'cristauxp' }),
  satmeteo: B({ id: 'satmeteo', name: 'Satellite météo', desc: 'Il sait quand il va pleuvoir (⚡ 300) : les récolteurs de tous tes mondes vont 10 % plus vite. Trois au plus comptent. (2 × 2 cases)', cost: { alliagez: 60, puce: 60, alu: 200 }, cat: 'clan', kind: 'sat', size: 2, elec: 300, sat: 'extract', worlds: ['orbite'], build: 60, tech: 'apesanteur' }),
  satcom: B({ id: 'satcom', name: 'Satellite relais', desc: 'Une question posée ici, dix réponses là-bas (⚡ 300) : les découvertes coûtent 10 % de moins. Trois au plus comptent. (2 × 2 cases)', cost: { alliagez: 80, ordi: 40, holo: 40 }, cat: 'clan', kind: 'sat', size: 2, elec: 300, sat: 'research', worlds: ['orbite'], build: 60, tech: 'cristauxp' }),
  satgps: B({ id: 'satgps', name: 'Satellite guide', desc: 'Plus personne ne se perd (⚡ 300) : tous les sentiers de tous tes mondes vont 10 % plus vite. Trois au plus comptent. (2 × 2 cases)', cost: { cristalpur: 30, puce: 100, alu: 300 }, cat: 'clan', kind: 'sat', size: 2, elec: 300, sat: 'path', worlds: ['orbite'], build: 60, tech: 'satellites' }),
  miroirorb: B({ id: 'miroirorb', name: 'Miroir solaire', desc: 'Il renvoie le soleil vers les Rectennas de la Terre : 4 000 ⚡, de jour comme de nuit. (3 × 3 cases)', cost: { alliagez: 60, alu: 300, supra: 60 }, cat: 'energie', kind: 'sat', size: 3, sat: 'beam', worlds: ['orbite'], build: 70, tech: 'miroirs' }),
  oeilorb: B({ id: 'oeilorb', name: 'Œil du ciel', desc: 'Il voit tout d\'en haut (⚡ 800) : sur Terre, la carte se dévoile à 200 cases du camp, et toutes les cités perdues apparaissent. (3 × 3 cases)', cost: { cristalpur: 60, ordi: 60, verre: 200 }, cat: 'clan', kind: 'sat', size: 3, elec: 800, sat: 'eye', worlds: ['orbite'], build: 90, tech: 'satellites' }),
  foreuse: B({ id: 'foreuse', name: 'Foreuse de monde', desc: 'Elle creuse n\'importe quel sol qui n\'est pas celui de la Terre (⚡ 150) : pose-la sur un gisement, elle exploite tout ce qu\'il y a à 2 cases. (2 × 2 cases)', cost: { alliagez: 30, robot: 10, supra: 20 }, cat: 'recolte', kind: 'extractor', size: 2, nodes: ['viridium', 'vhelium', 'veclair', 'vbiogel', 'vorichalque', 'vsilice', 'vglace', 'vseve', 'vfer', 'vcuivre', 'vetain', 'vzinc', 'vbauxite', 'vuranium', 'rocher', 'solfatare', 'coulee'], dig: 30, elec: 150, period: 7, radius: 2, maxN: 12, family: 'foreuse', tier: 1, worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 50, tech: 'apesanteur' }),
  excavatrice: B({ id: 'excavatrice', name: 'Excavatrice astrale', desc: 'Trois têtes, douze griffes, aucune patience (⚡ 900) : 40 cases de gisement d\'un coup, à 5 cases. Se pose par-dessus une Foreuse de monde. (2 × 2 cases)', cost: { iridium: 200, eclair: 100, alliagez: 200, cristalpur: 40 }, cat: 'recolte', kind: 'extractor', size: 2, nodes: ['viridium', 'vhelium', 'veclair', 'vbiogel', 'vorichalque', 'vsilice', 'vglace', 'vseve', 'vfer', 'vcuivre', 'vetain', 'vzinc', 'vbauxite', 'vuranium', 'rocher', 'solfatare', 'coulee'], dig: 60, elec: 900, period: 5, radius: 5, maxN: 40, family: 'foreuse', tier: 2, look: 2, worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 90, tech: 'semences' }),
  bouclier: B({ id: 'bouclier', name: 'Bouclier thermique', desc: 'Une grande ombrelle d\'orichalque (⚡ 200) : à 7 cases autour de lui, la lave ne fait plus fondre les machines ; elle réchauffe les récolteurs, qui vont deux fois plus vite. (2 × 2 cases)', cost: { orichalque: 60, nanotube: 40, cristalpur: 6 }, cat: 'energie', kind: 'aura', size: 2, elec: 200, radius: 7, worlds: ['cendre'], build: 40, tech: 'cendre' }),
  magma: B({ id: 'magma', name: 'Puits de magma', desc: 'Il plonge un tuyau là où personne ne plongerait rien : 3 000 ⚡. À poser contre la lave ; lui ne craint pas la chaleur. (2 × 2 cases)', cost: { orichalque: 60, supra: 40, beton: 200 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 3000, nearWater: true, worlds: ['cendre'], build: 50, tech: 'cendre' }),
  foyerg: B({ id: 'foyerg', name: 'Foyer de glace', desc: 'Un feu qui ne fond pas la glace : garde au chaud tout ce qui est à 9 cases. Brûle 1 deutérium toutes les 40 s, ou 1 charbon toutes les 12 s. (2 × 2 cases)', cost: { orichalque: 40, nanotube: 40, supra: 20 }, cat: 'energie', kind: 'aura', size: 2, fuel: { deuterium: 40, charbon: 12 }, radius: 9, worlds: ['givre'], build: 40, tech: 'givre' }),
  paratonnerre: B({ id: 'paratonnerre', name: 'Paratonnerre', desc: 'Il attrape la foudre avant qu\'elle ne choisisse : protège 8 cases autour de lui, et donne 2 400 ⚡. À moins de 8 cases l\'un de l\'autre, deux paratonnerres se volent 40 % de leurs éclairs. (2 × 2 cases)', cost: { orichalque: 80, supra: 40, beton: 200 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 2400, radius: 8, worlds: ['foudre'], build: 40, tech: 'foudremonde' }),
  jardinerie: B({ id: 'jardinerie', name: 'Jardinerie', desc: 'Elle parle aux lianes, et les lianes écoutent (⚡ 100) : à 9 cases autour d\'elle, rien n\'est étouffé, et tout grandit. (2 × 2 cases)', cost: { robot: 20, elixir: 20, verre: 200 }, cat: 'energie', kind: 'aura', size: 2, elec: 100, radius: 9, worlds: ['verdance'], build: 40, tech: 'verdance' }),
  arbrepile: B({ id: 'arbrepile', name: 'Arbre-pile', desc: 'Un arbre dont la sève fait des étincelles : 1 800 ⚡, sans rien lui donner. (2 × 2 cases)', cost: { biogel: 20, supra: 40, elixir: 20 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 1800, worlds: ['verdance'], build: 40, tech: 'verdance' }),
  // ---- mondes : à chacun ses bâtiments (3.1)
  soute: B({ id: 'soute', name: 'Soute', desc: 'Une cave de métal sous l\'avant-poste : +60 000 de place. À coller à l\'avant-poste, ou à une autre soute. (2 × 2 cases)', cost: { beton: 400, acier: 400 }, cat: 'clan', kind: 'grenier', size: 2, room: 60000, family: 'soute', tier: 1, worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 40, tech: 'fusees' }),
  silomonde: B({ id: 'silomonde', name: 'Silo d\'outre-ciel', desc: 'Une tour creuse où tiendrait une colline : +1 500 000 de place. Se pose par-dessus une Soute. (2 × 2 cases)', cost: { alliagez: 200, nanotube: 800, beton: 3000 }, cat: 'clan', kind: 'grenier', size: 2, room: 1500000, family: 'soute', tier: 2, look: 2, worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 90, tech: 'apesanteur' }),
  antenne: B({ id: 'antenne', name: 'Antenne de calcul', desc: 'Elle emprunte aux ordinateurs de la Terre ce qu\'il faut pour penser ici : 40 🖥 (⚡ 60). (2 × 2 cases)', cost: { puce: 30, alu: 100 }, cat: 'energie', kind: 'server', size: 2, elec: 60, calcOut: 40, worlds: ['orbite', 'cendre', 'givre', 'foudre', 'verdance', 'selve'], build: 30, tech: 'fusees' }),
  glissiere: B({ id: 'glissiere', name: 'Glissière magnétique', desc: 'Un rail et des coupelles : sans poids, tout glisse à 40 cases par seconde.', cost: { alu: 1, acier: 1 }, cat: 'transport', kind: 'path', speed: 40, family: 'sentier', tier: 12, look: 12, worlds: ['orbite'], build: 1.4, tech: 'fusees' }),
  module: B({ id: 'module', name: 'Module d\'habitation', desc: 'Quatre boîtes vissées ensemble, un hublot chacune. Abrite 400 villageois. (2 × 2 cases)', cost: { alu: 200, verre: 60, nanotube: 20 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisonorbite', tier: 1, worlds: ['orbite'], build: 50, tech: 'fusees' }),
  anneau: B({ id: 'anneau', name: 'Grande roue', desc: 'Elle tourne, et dans ses murs on tient debout comme sur Terre. Abrite 3 500 villageois. Se pose par-dessus un Module. (3 × 3 cases)', cost: { alliagez: 300, alu: 1500, verre: 400 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisonorbite', tier: 2, look: 2, worlds: ['orbite'], build: 140, tech: 'fusees' }),
  aeroponie: B({ id: 'aeroponie', name: 'Aéroponie', desc: 'Des racines dans le brouillard : 40 pains toutes les 3 s, sans un gramme de terre (⚡ 120, eau 8). (3 × 3 cases)', cost: { alu: 200, verre: 200, puce: 20 }, cat: 'recolte', kind: 'machine', size: 3, elec: 120, water: 8, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['orbite'], build: 60, tech: 'fusees' }),
  voilemere: B({ id: 'voilemere', name: 'Voile mère', desc: 'Trois hectares de soleil, tenus par quatre câbles : 9 000 ⚡, jour et nuit. (4 × 4 cases)', cost: { alliagez: 200, silicium: 800, supra: 60 }, cat: 'energie', kind: 'gen', size: 4, elecOut: 9000, sun: true, worlds: ['orbite'], build: 90, tech: 'fusees' }),
  radiateur2: B({ id: 'radiateur2', name: 'Ailes de froid', desc: 'Des ailes de cristal qui boivent la chaleur : elles comptent comme deux Radiateurs, jusqu\'à 6 cases. (2 × 2 cases)', cost: { cristalpur: 20, alliagez: 60, supra: 40 }, cat: 'ateliers', kind: 'aura', size: 2, radius: 6, family: 'radiateur', tier: 2, look: 2, worlds: ['orbite'], build: 40, tech: 'fusees' }),
  grappin: B({ id: 'grappin', name: 'Grappin à astéroïdes', desc: 'Il attrape ce qui passe (⚡ 300). Touche-le pour choisir : fer, bauxite, silicium ou cuivre. (3 × 3 cases)', cost: { alliagez: 80, robot: 20, supra: 30 }, cat: 'recolte', kind: 'machine', size: 3, elec: 300, recipe: { inputs: {  }, output: 'fer', n: 30, seconds: 3 }, recipes: [{ inputs: {}, output: 'fer', n: 30, seconds: 3 }, { inputs: {}, output: 'bauxite', n: 24, seconds: 3 }, { inputs: {}, output: 'silicium', n: 16, seconds: 3 }, { inputs: {}, output: 'cuivre', n: 20, seconds: 3 }], worlds: ['orbite'], build: 60, tech: 'fusees' }),
  salleorb: B({ id: 'salleorb', name: 'Salle sans poussière', desc: 'Pas un grain de poussière à cent kilomètres (⚡ 300) : 2 siliciums + 1 orichalque → 8 puces. Elle chauffe : il lui faut des Radiateurs. (3 × 3 cases)', cost: { alliagez: 100, verre: 200, robot: 20 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 300, hot: true, recipe: { inputs: { silicium: 2, orichalque: 1 }, output: 'puce', n: 8, seconds: 3 }, worlds: ['orbite'], build: 70, tech: 'fusees' }),
  hublot: B({ id: 'hublot', name: 'Coupole d\'observation', desc: 'On s\'y assoit pour regarder tourner la Terre. Attire 60 villageois de plus. (2 × 2 cases)', cost: { verre: 200, alu: 60 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, worlds: ['orbite'], build: 20, tech: 'fusees' }),
  chaine: B({ id: 'chaine', name: 'Chaîne de fonte', desc: 'Des maillons gros comme la main, qui se moquent de la chaleur : 40 cases par seconde.', cost: { acier: 2 }, cat: 'transport', kind: 'path', speed: 40, family: 'sentier', tier: 13, look: 13, worlds: ['cendre'], build: 1.4, tech: 'cendre' }),
  abri: B({ id: 'abri', name: 'Abri sous roche', desc: 'Creusé là où la pierre est tiède. Abrite 400 villageois. (2 × 2 cases)', cost: { beton: 200, acier: 100 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisoncendre', tier: 1, worlds: ['cendre'], build: 50, tech: 'cendre' }),
  citadelle: B({ id: 'citadelle', name: 'Cité sous dôme', desc: 'Une ville entière sous une cloche de verre noir. Le ciel rouge y est presque joli. Abrite 3 500 villageois. Se pose par-dessus un Abri sous roche. (3 × 3 cases)', cost: { iridium: 300, verre: 1200, beton: 2000 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisoncendre', tier: 2, look: 2, worlds: ['cendre'], build: 140, tech: 'cendre' }),
  champignons: B({ id: 'champignons', name: 'Champignonnière', desc: 'Il fait chaud, il fait noir, et ça leur plaît : 40 pains toutes les 3 s (⚡ 120, eau 8). (3 × 3 cases)', cost: { beton: 300, verre: 60, puce: 20 }, cat: 'recolte', kind: 'machine', size: 3, elec: 120, water: 8, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['cendre'], build: 60, tech: 'cendre' }),
  coeurmagma: B({ id: 'coeurmagma', name: 'Cœur de magma', desc: 'Quatre puits, une seule bouche : 14 000 ⚡. À poser contre la lave ; il ne craint pas la chaleur. (3 × 3 cases)', cost: { iridium: 200, supra: 200, beton: 1500 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 14000, nearWater: true, worlds: ['cendre'], build: 120, tech: 'cendre' }),
  hautlave: B({ id: 'hautlave', name: 'Haut fourneau de lave', desc: 'La planète fait le feu : 6 fers → 12 aciers, sans charbon et sans courant. (3 × 3 cases)', cost: { beton: 600, orichalque: 60, iridium: 20 }, cat: 'ateliers', kind: 'machine', size: 3, recipe: { inputs: { fer: 6 }, output: 'acier', n: 12, seconds: 3 }, worlds: ['cendre'], build: 60, tech: 'cendre' }),
  verrelave: B({ id: 'verrelave', name: 'Verrerie de lave', desc: 'On plonge la pierre, on tire du verre (⚡ 60) : 4 pierres → 10 verres. (2 × 2 cases)', cost: { beton: 300, iridium: 20 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 60, recipe: { inputs: { pierre: 4 }, output: 'verre', n: 10, seconds: 3 }, worlds: ['cendre'], build: 50, tech: 'cendre' }),
  pressenoire: B({ id: 'pressenoire', name: 'Presse noire', desc: 'Elle serre l\'obsidienne jusqu\'à ce qu\'elle cède (⚡ 400) : 2 obsidiennes + 1 soufre → 10 nanotubes. (3 × 3 cases)', cost: { iridium: 80, supra: 60, robot: 20 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 400, recipe: { inputs: { obsidienne: 2, soufre: 1 }, output: 'nanotube', n: 10, seconds: 3 }, worlds: ['cendre'], build: 70, tech: 'cendre' }),
  dome: B({ id: 'dome', name: 'Dôme thermique', desc: 'Un Bouclier, en trois fois plus grand (⚡ 800) : 14 cases tout autour. (3 × 3 cases)', cost: { iridium: 200, orichalque: 300, cristalpur: 20 }, cat: 'energie', kind: 'aura', size: 3, elec: 800, radius: 14, worlds: ['cendre'], build: 90, tech: 'cendre' }),
  statuelave: B({ id: 'statuelave', name: 'Géant de basalte', desc: 'Personne ne l\'a sculpté. Personne n\'ose le dire. Attire 60 villageois de plus. (2 × 2 cases)', cost: { pierre: 600, iridium: 10 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, worlds: ['cendre'], build: 20, tech: 'cendre' }),
  piste: B({ id: 'piste', name: 'Piste de glace', desc: 'On pousse une fois, ça glisse tout seul : 44 cases par seconde.', cost: { acier: 1, alu: 1 }, cat: 'transport', kind: 'path', speed: 44, family: 'sentier', tier: 14, look: 14, worlds: ['givre'], build: 1.4, tech: 'givre' }),
  igloo: B({ id: 'igloo', name: 'Igloo double peau', desc: 'Dehors, moins cent vingt. Dedans, on joue aux cartes. Abrite 400 villageois. (2 × 2 cases)', cost: { beton: 120, verre: 120, nanotube: 20 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisongivre', tier: 1, worlds: ['givre'], build: 50, tech: 'givre' }),
  palaisglace: B({ id: 'palaisglace', name: 'Palais de glace', desc: 'Des couloirs bleus, des lustres qui ne fondent jamais. Abrite 3 500 villageois. Se pose par-dessus un Igloo. (3 × 3 cases)', cost: { helium3: 300, verre: 1200, nanotube: 200 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisongivre', tier: 2, look: 2, worlds: ['givre'], build: 140, tech: 'givre' }),
  serreaurore: B({ id: 'serreaurore', name: 'Serre des aurores', desc: 'Des choux qui poussent à la lumière du ciel : 40 pains toutes les 3 s (⚡ 120, eau 8). (3 × 3 cases)', cost: { verre: 300, alu: 200, puce: 20 }, cat: 'recolte', kind: 'machine', size: 3, elec: 120, water: 8, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['givre'], build: 60, tech: 'givre' }),
  fondoir: B({ id: 'fondoir', name: 'Fondoir', desc: 'Il lèche la glace jusqu\'à ce qu\'elle rende de l\'eau (⚡ 120) : 40 d\'eau par seconde. (2 × 2 cases)', cost: { alu: 100, supra: 10 }, cat: 'energie', kind: 'well', size: 2, elec: 120, waterOut: 40, worlds: ['givre'], build: 30, tech: 'givre' }),
  eoliennegel: B({ id: 'eoliennegel', name: 'Éolienne des neiges', desc: 'Le vent n\'a personne à qui parler ; elle, elle l\'écoute : jusqu\'à 2 600 ⚡. (2 × 2 cases)', cost: { alu: 200, supra: 30, helium3: 20 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 2600, wind: true, worlds: ['givre'], build: 50, tech: 'givre' }),
  pilehe3: B({ id: 'pilehe3', name: 'Pile à hélium 3', desc: 'Une fusion propre et froide : 16 000 ⚡. Brûle 1 hélium 3 toutes les 12 s. (3 × 3 cases)', cost: { helium3: 200, supra: 300, orichalque: 400 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 16000, fuel: { helium3: 12 }, worlds: ['givre'], build: 120, tech: 'givre' }),
  distilgel: B({ id: 'distilgel', name: 'Distillerie de glace', desc: 'Goutte à goutte, le lourd se sépare du léger (⚡ 150, eau 10) : 6 deutériums toutes les 2 s. (2 × 2 cases)', cost: { alu: 200, supra: 40, helium3: 20 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 150, water: 10, recipe: { inputs: {  }, output: 'deuterium', n: 6, seconds: 2 }, worlds: ['givre'], build: 50, tech: 'givre' }),
  cryousine: B({ id: 'cryousine', name: 'Usine cryogénique', desc: 'Ici, le froid est gratuit (⚡ 200) : 1 orichalque + 1 cuivre → 6 supraconducteurs. (3 × 3 cases)', cost: { helium3: 100, puce: 60, beton: 600 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 200, recipe: { inputs: { orichalque: 1, cuivre: 1 }, output: 'supra', n: 6, seconds: 3 }, worlds: ['givre'], build: 70, tech: 'givre' }),
  brasserie: B({ id: 'brasserie', name: 'Brasserie d\'ergol', desc: 'Le carburant des vaisseaux, brassé sur place (⚡ 200) : 2 deutériums + 1 hélium 3 → 30 ergols. (3 × 3 cases)', cost: { helium3: 80, acier: 600, supra: 40 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 200, recipe: { inputs: { deuterium: 2, helium3: 1 }, output: 'ergol', n: 30, seconds: 3 }, worlds: ['givre'], build: 60, tech: 'givre' }),
  soleilglace: B({ id: 'soleilglace', name: 'Petit soleil', desc: 'Un vrai, tenu en laisse : garde au chaud à 18 cases tout autour. Brûle 1 hélium 3 toutes les 30 s. (3 × 3 cases)', cost: { helium3: 300, supra: 200, orichalque: 200 }, cat: 'energie', kind: 'aura', size: 3, fuel: { helium3: 30 }, radius: 18, worlds: ['givre'], build: 90, tech: 'givre' }),
  sculpturegel: B({ id: 'sculpturegel', name: 'Ours de glace', desc: 'Il fond d\'un poil par siècle. Attire 60 villageois de plus. (2 × 2 cases)', cost: { verre: 100, helium3: 10 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, worlds: ['givre'], build: 20, tech: 'givre' }),
  filporteur: B({ id: 'filporteur', name: 'Fil porteur', desc: 'Un fil chargé, et les objets volent au-dessus : 42 cases par seconde.', cost: { alu: 1, orichalque: 1 }, cat: 'transport', kind: 'path', speed: 42, family: 'sentier', tier: 15, look: 15, worlds: ['foudre'], build: 1.4, tech: 'foudremonde' }),
  cagemaison: B({ id: 'cagemaison', name: 'Maison-cage', desc: 'Une cage de cuivre autour des murs : la foudre passe, les enfants dorment. Abrite 400 villageois. (2 × 2 cases)', cost: { orichalque: 60, beton: 120, alu: 100 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisonfoudre', tier: 1, worlds: ['foudre'], build: 50, tech: 'foudremonde' }),
  ilevolante: B({ id: 'ilevolante', name: 'Île habitée', desc: 'On a décroché un rocher, on l\'a habité, on l\'a rattaché. Abrite 3 500 villageois. Se pose par-dessus une Maison-cage. (3 × 3 cases)', cost: { eclair: 200, orichalque: 800, beton: 2000 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisonfoudre', tier: 2, look: 2, worlds: ['foudre'], build: 140, tech: 'foudremonde' }),
  jardinnuages: B({ id: 'jardinnuages', name: 'Jardin des nuages', desc: 'Il pleut tout le temps, au moins ça sert à ça : 40 pains toutes les 3 s (⚡ 60, eau 4). (3 × 3 cases)', cost: { alu: 200, verre: 120, orichalque: 60 }, cat: 'recolte', kind: 'machine', size: 3, elec: 60, water: 4, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['foudre'], build: 60, tech: 'foudremonde' }),
  cerfvolant: B({ id: 'cerfvolant', name: 'Cerf-volant d\'orage', desc: 'Il broute les nuages au bout d\'un câble : jusqu\'à 5 000 ⚡, selon le vent. (2 × 2 cases)', cost: { orichalque: 200, supra: 60, eclair: 40 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 5000, wind: true, worlds: ['foudre'], build: 60, tech: 'foudremonde' }),
  grandmat: B({ id: 'grandmat', name: 'Grand mât', desc: 'Le ciel entier finit par passer par lui : protège 14 cases, et donne 10 000 ⚡. (3 × 3 cases)', cost: { eclair: 200, orichalque: 800, supra: 200 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 10000, radius: 14, worlds: ['foudre'], build: 120, tech: 'foudremonde' }),
  electrolyseur: B({ id: 'electrolyseur', name: 'Électrolyseur d\'orage', desc: 'Un éclair, un lingot (⚡ 600) : 2 bauxites → 10 aluminiums, sans charbon. (3 × 3 cases)', cost: { orichalque: 100, puce: 40, beton: 300 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 600, recipe: { inputs: { bauxite: 2 }, output: 'alu', n: 10, seconds: 3 }, worlds: ['foudre'], build: 60, tech: 'foudremonde' }),
  jarre: B({ id: 'jarre', name: 'Jarre à éclairs', desc: 'On ouvre, on attend, on referme (⚡ 3 000) : 3 éclairs en bouteille toutes les 2 s, sans gisement. (2 × 2 cases)', cost: { orichalque: 400, verre: 300, eclair: 60 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 3000, recipe: { inputs: {  }, output: 'eclair', n: 3, seconds: 2 }, worlds: ['foudre'], build: 70, tech: 'foudremonde' }),
  cerveau: B({ id: 'cerveau', name: 'Cerveau d\'orage', desc: 'Un éclair tombe dans du silicium, et quelque chose se met à réfléchir (⚡ 800) : 1 éclair + 3 siliciums → 1 noyau. (3 × 3 cases)', cost: { eclair: 200, puce: 200, supra: 100 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 800, recipe: { inputs: { eclair: 1, silicium: 3 }, output: 'noyau', n: 1, seconds: 3 }, worlds: ['foudre'], build: 90, tech: 'foudremonde' }),
  arcporteur: B({ id: 'arcporteur', name: 'Arc porteur', desc: 'Il lance les objets d\'une île à l\'autre, à 24 cases, le long d\'un éclair. Pose-en deux face à face.', cost: { orichalque: 20, eclair: 10, supra: 6 }, cat: 'transport', kind: 'bridge', range: 24, speed: 40, worlds: ['foudre'], build: 20, tech: 'foudremonde' }),
  lanterneorage: B({ id: 'lanterneorage', name: 'Lanterne d\'orage', desc: 'Un éclair fatigué, qui préfère éclairer. Attire 60 villageois de plus.', cost: { eclair: 10, orichalque: 40 }, cat: 'clan', kind: 'decor', housing: 60, worlds: ['foudre'], build: 20, tech: 'foudremonde' }),
  liane: B({ id: 'liane', name: 'Liane porteuse', desc: 'Une liane dressée qui passe les objets de feuille en feuille : 40 cases par seconde.', cost: { acier: 1, verre: 1 }, cat: 'transport', kind: 'path', speed: 40, family: 'sentier', tier: 16, look: 16, worlds: ['verdance'], build: 1.4, tech: 'verdance' }),
  maisonarbre: B({ id: 'maisonarbre', name: 'Maison-arbre', desc: 'On la plante, on l\'arrose, on emménage. Abrite 400 villageois. (2 × 2 cases)', cost: { biogel: 20, beton: 60, verre: 60 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisonverdance', tier: 1, worlds: ['verdance'], build: 50, tech: 'verdance' }),
  canopee: B({ id: 'canopee', name: 'Cité-canopée', desc: 'Des rues de branches, des places de feuilles. Abrite 3 500 villageois. Se pose par-dessus une Maison-arbre. (3 × 3 cases)', cost: { biogel: 400, elixir: 200, verre: 600 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisonverdance', tier: 2, look: 2, worlds: ['verdance'], build: 140, tech: 'verdance' }),
  verger: B({ id: 'verger', name: 'Verger vivant', desc: 'Les branches se penchent pour qu\'on cueille : 40 pains toutes les 3 s, sans courant (eau 8). (3 × 3 cases)', cost: { biogel: 20, verre: 60, beton: 60 }, cat: 'recolte', kind: 'machine', size: 3, water: 8, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['verdance'], build: 60, tech: 'verdance' }),
  gouttiere: B({ id: 'gouttiere', name: 'Feuille-gouttière', desc: 'Une feuille grande comme un toit : 50 d\'eau par seconde, sans rien demander. (2 × 2 cases)', cost: { biogel: 10, alu: 60 }, cat: 'energie', kind: 'well', size: 2, waterOut: 50, worlds: ['verdance'], build: 25, tech: 'verdance' }),
  mainverte: B({ id: 'mainverte', name: 'Main verte', desc: 'Elle cueille sans casser une tige : bois, baies, fibres ou argile, à 7 cases tout autour (jusqu\'à 40). (2 × 2 cases)', cost: { robot: 6, verre: 60, alu: 60 }, cat: 'recolte', kind: 'extractor', size: 2, nodes: ['arbre', 'buisson', 'herbes', 'argile'], period: 8, radius: 7, maxN: 40, worlds: ['verdance'], build: 30, tech: 'verdance' }),
  foretpile: B({ id: 'foretpile', name: 'Forêt-pile', desc: 'Douze arbres, une seule racine, 13 000 ⚡. (3 × 3 cases)', cost: { biogel: 300, supra: 200, elixir: 200 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 13000, worlds: ['verdance'], build: 120, tech: 'verdance' }),
  pressoir: B({ id: 'pressoir', name: 'Pressoir à sève', desc: 'Il presse doucement (⚡ 100) : 4 baies + 4 fibres → 8 élixirs. (2 × 2 cases)', cost: { biogel: 60, orichalque: 60, robot: 10 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 100, recipe: { inputs: { baies: 4, fibres: 4 }, output: 'elixir', n: 8, seconds: 3 }, worlds: ['verdance'], build: 60, tech: 'verdance' }),
  tisserande: B({ id: 'tisserande', name: 'Tisserandes', desc: 'Mille araignées polies, payées en fibres (⚡ 60) : 4 fibres + 1 biogel → 12 fibres optiques. (2 × 2 cases)', cost: { biogel: 80, verre: 200 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 60, recipe: { inputs: { fibres: 4, biogel: 1 }, output: 'fibreo', n: 12, seconds: 3 }, worlds: ['verdance'], build: 60, tech: 'verdance' }),
  matrice: B({ id: 'matrice', name: 'Matrice à biogel', desc: 'Le vivant fait du vivant (⚡ 300, eau 10) : 1 biogel + 10 baies → 4 biogels. (3 × 3 cases)', cost: { biogel: 200, robot: 40, verre: 400 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 300, water: 10, recipe: { inputs: { biogel: 1, baies: 10 }, output: 'biogel', n: 4, seconds: 3 }, worlds: ['verdance'], build: 80, tech: 'verdance' }),
  grandejardin: B({ id: 'grandejardin', name: 'Grande Jardinerie', desc: 'Tout un orchestre pour parler aux lianes (⚡ 400) : 18 cases tout autour, et elle compte double contre la Ronce. (3 × 3 cases)', cost: { biogel: 300, elixir: 200, robot: 60 }, cat: 'energie', kind: 'aura', size: 3, elec: 400, radius: 18, worlds: ['verdance'], build: 90, tech: 'verdance' }),
  fleurgeante: B({ id: 'fleurgeante', name: 'Fleur géante', desc: 'Elle s\'ouvre quand on passe. Attire 60 villageois de plus. (2 × 2 cases)', cost: { biogel: 10, elixir: 10 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, worlds: ['verdance'], build: 20, tech: 'verdance' }),
  convoi: B({ id: 'convoi', name: 'Convoyeur blindé', desc: 'Une bande sous une carapace : 40 cases par seconde, et les bêtes l\'enjambent sans la voir.', cost: { acier: 2 }, cat: 'transport', kind: 'path', speed: 40, family: 'sentier', tier: 17, look: 17, worlds: ['selve'], build: 1.4, tech: 'selve' }),
  fortin: B({ id: 'fortin', name: 'Fortin', desc: 'Des murs épais, des fenêtres étroites, une soupe chaude. Abrite 400 villageois. (2 × 2 cases)', cost: { beton: 300, acier: 200 }, cat: 'clan', kind: 'house', size: 2, housing: 400, family: 'maisonselve', tier: 1, worlds: ['selve'], build: 50, tech: 'selve' }),
  bastion: B({ id: 'bastion', name: 'Bastion', desc: 'Une ville en étoile, qui ne tourne le dos à personne. Abrite 3 500 villageois. Se pose par-dessus un Fortin. (3 × 3 cases)', cost: { ambre: 200, beton: 4000, acier: 3000 }, cat: 'clan', kind: 'house', size: 3, housing: 3500, family: 'maisonselve', tier: 2, look: 2, worlds: ['selve'], build: 140, tech: 'selve' }),
  potager: B({ id: 'potager', name: 'Potager blindé', desc: 'Des salades sous dix centimètres de verre : 40 pains toutes les 3 s (⚡ 120, eau 8). (3 × 3 cases)', cost: { acier: 300, verre: 200, puce: 20 }, cat: 'recolte', kind: 'machine', size: 3, elec: 120, water: 8, recipe: { inputs: {  }, output: 'pain', n: 40, seconds: 3 }, worlds: ['selve'], build: 60, tech: 'selve' }),
  racinepompe: B({ id: 'racinepompe', name: 'Pompe à racines', desc: 'Elle boit là où boivent les arbres (⚡ 60) : 40 d\'eau par seconde. (2 × 2 cases)', cost: { acier: 100, alu: 60 }, cat: 'energie', kind: 'well', size: 2, elec: 60, waterOut: 40, worlds: ['selve'], build: 25, tech: 'selve' }),
  tournesol: B({ id: 'tournesol', name: 'Tournesol de verre', desc: 'Le seul soleil que la forêt n\'a pas mangé : 2 000 ⚡, le jour. Il ne fait aucune spore. (2 × 2 cases)', cost: { verre: 120, supra: 30, silicium: 80 }, cat: 'energie', kind: 'gen', size: 2, elecOut: 2000, sun: true, worlds: ['selve'], build: 40, tech: 'selve' }),
  bruleseve: B({ id: 'bruleseve', name: 'Brûleur de sève', desc: 'La sève brûle longtemps : 9 000 ⚡, 1 sève toutes les 3 s. La forêt sent la fumée de loin. (3 × 3 cases)', cost: { acier: 600, supra: 60, seve: 60 }, cat: 'energie', kind: 'gen', size: 3, elecOut: 9000, fuel: { seve: 3 }, worlds: ['selve'], build: 70, tech: 'selve' }),
  muracier: B({ id: 'muracier', name: 'Mur d\'acier', desc: 'Il ne sert qu\'à être là, entre elles et toi : 600 de solidité.', cost: { acier: 6, beton: 4 }, cat: 'defense', kind: 'wall', hp: 600, family: 'mur', tier: 1, worlds: ['selve'], build: 3, tech: 'selve' }),
  murambre: B({ id: 'murambre', name: 'Mur d\'ambre', desc: 'Les bêtes hésitent à mordre leur propre sang : 3 000 de solidité, et il se referme tout seul. Se pose par-dessus un Mur d\'acier.', cost: { ambre: 2, acier: 10 }, cat: 'defense', kind: 'wall', hp: 3000, family: 'mur', tier: 2, look: 2, worlds: ['selve'], build: 5, tech: 'selve' }),
  sentinelle: B({ id: 'sentinelle', name: 'Sentinelle', desc: 'Une tourelle simple et patiente : tire à 9 cases. Munitions : acier, orichalque (deux fois plus fort) ou obus (quatre fois). Par un sentier ou des drones. (2 × 2 cases)', cost: { acier: 120, puce: 10, robot: 2 }, cat: 'defense', kind: 'turret', size: 2, hp: 700, gun: { range: 9, dmg: 14, rate: 4, kind: 'balle', ammo: { acier: 1, orichalque: 2, obus: 4 }, shots: 10 }, worlds: ['selve'], build: 24, tech: 'selve' }),
  crachefeu: B({ id: 'crachefeu', name: 'Cracheur de feu', desc: 'Une langue de sève enflammée, à 5 cases : tout ce qui est devant brûle. Munition : la sève. (2 × 2 cases)', cost: { acier: 200, orichalque: 40, seve: 30 }, cat: 'defense', kind: 'turret', size: 2, hp: 1100, gun: { range: 5.5, dmg: 16, rate: 6, kind: 'flamme', aoe: 1.6, ammo: { seve: 1 }, shots: 30 }, worlds: ['selve'], build: 30, tech: 'selve' }),
  rayonneur: B({ id: 'rayonneur', name: 'Rayonneur', desc: 'Un trait de lumière qui ne manque jamais, à 12 cases (⚡ 500). Pas de munitions. (2 × 2 cases)', cost: { cristalpur: 20, supra: 60, puce: 40 }, cat: 'defense', kind: 'turret', size: 2, hp: 700, elec: 500, gun: { range: 12, dmg: 60, rate: 1.6, kind: 'rayon' }, worlds: ['selve'], build: 40, tech: 'selve' }),
  arcforet: B({ id: 'arcforet', name: 'Arc en cage', desc: 'L\'éclair saute de bête en bête, jusqu\'à six, à 8 cases, et les ralentit (⚡ 900). (2 × 2 cases)', cost: { eclair: 40, orichalque: 200, ambre: 10 }, cat: 'defense', kind: 'turret', size: 2, hp: 900, elec: 900, gun: { range: 8, dmg: 45, rate: 1.2, kind: 'arc', chain: 6 }, worlds: ['selve'], build: 50, tech: 'selve' }),
  mortier: B({ id: 'mortier', name: 'Mortier à obus', desc: 'Il frappe loin : tout ce qui bouge entre 8 et 32 cases, et les NIDS à sa portée, sans qu\'on lui demande. Munition : l\'obus. (3 × 3 cases)', cost: { ambre: 60, acier: 1500, robot: 30 }, cat: 'defense', kind: 'turret', size: 3, hp: 1500, gun: { range: 32, min: 8, dmg: 260, rate: 0.4, kind: 'obus', aoe: 2.4, ammo: { obus: 1 }, shots: 2, siege: true }, worlds: ['selve'], build: 90, tech: 'selve' }),
  armurerie: B({ id: 'armurerie', name: 'Armurerie', desc: 'Une coque d\'acier, une goutte de sève (⚡ 150) : 2 aciers + 1 sève → 6 obus. (2 × 2 cases)', cost: { acier: 400, puce: 30, seve: 40 }, cat: 'ateliers', kind: 'machine', size: 2, elec: 150, recipe: { inputs: { acier: 2, seve: 1 }, output: 'obus', n: 6, seconds: 3 }, worlds: ['selve'], build: 50, tech: 'selve' }),
  ambrerie: B({ id: 'ambrerie', name: 'Presse à ambre', desc: 'Elle fait en trois secondes ce que la forêt fait en mille ans (⚡ 400) : 8 sèves → 1 ambre. (3 × 3 cases)', cost: { seve: 200, supra: 60, iridium: 40 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 400, recipe: { inputs: { seve: 8 }, output: 'ambre', n: 1, seconds: 3 }, worlds: ['selve'], build: 70, tech: 'selve' }),
  filtre: B({ id: 'filtre', name: 'Filtre à spores', desc: 'Il avale l\'air sale avant que les nids ne le sentent (⚡ 200) : nettoie 12 cases tout autour. (2 × 2 cases)', cost: { acier: 300, puce: 30, seve: 40 }, cat: 'defense', kind: 'aura', size: 2, hp: 600, elec: 200, radius: 12, worlds: ['selve'], build: 40, tech: 'selve' }),
  reparateur: B({ id: 'reparateur', name: 'Atelier de réparation', desc: 'Des bras partout (⚡ 150) : répare tout ce qui est abîmé à 12 cases, même pendant une attaque. (2 × 2 cases)', cost: { robot: 20, acier: 300, puce: 20 }, cat: 'defense', kind: 'aura', size: 2, hp: 900, elec: 150, radius: 12, worlds: ['selve'], build: 40, tech: 'selve' }),
  frelonniere: B({ id: 'frelonniere', name: 'Nid de frelons', desc: 'Tes nids à toi (⚡ 200) : chaque base abrite 6 frelons d\'acier. Touche un nid de la forêt pour les envoyer l\'attaquer. Un frelon abattu rentre se faire réparer. Munition : 1 obus tous les 20 tirs. (3 × 3 cases)', cost: { robot: 40, puce: 60, seve: 100, acier: 800 }, cat: 'defense', kind: 'barracks', size: 3, hp: 1500, elec: 200, units: 6, worlds: ['selve'], build: 80, tech: 'selve' }),
  balise: B({ id: 'balise', name: 'Balise d\'aube', desc: 'Une lumière blanche que les pousses n\'osent pas traverser (⚡ 300) : aucun nid ne repousse à 40 cases. (2 × 2 cases)', cost: { ambre: 40, holo: 20, supra: 40 }, cat: 'defense', kind: 'aura', size: 2, hp: 600, elec: 300, radius: 40, worlds: ['selve'], build: 50, tech: 'selve' }),
  trophee: B({ id: 'trophee', name: 'Trophée d\'épines', desc: 'La plus grosse. On raconte qu\'elle a eu peur. Attire 60 villageois de plus. (2 × 2 cases)', cost: { ambre: 20, acier: 100 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, worlds: ['selve'], build: 20, tech: 'selve' }),
  sablierambre: B({ id: 'sablierambre', name: 'Sablier d\'ambre', desc: 'L\'ambre de Selve garde le temps mieux que personne : 2 ambres + 1 filament d\'espace → 2 instants. (3 × 3 cases)', cost: { ambre: 200, filespace: 100, verre: 3000 }, cat: 'ateliers', kind: 'machine', size: 3, elec: 2000, recipe: { inputs: { ambre: 2, filespace: 1 }, output: 'instant', n: 2, seconds: 8 }, build: 120, tech: 'tempsambre' }),
  tourambre: B({ id: 'tourambre', name: 'Tour d\'ambre', desc: 'Toute une ville prise dans la lumière du soir : abrite 60 000 villageois par niveau. Se pose par-dessus une maison. (3 × 3 cases)', cost: { ambre: 600, neutronium: 200, holo: 3000 }, cat: 'clan', kind: 'house', size: 3, housing: 60000, family: 'maison', tier: 16.5, look: 18, build: 320, tech: 'ambres' }),
  arbremonde: B({ id: 'arbremonde', name: 'L\'Arbre-Monde', desc: 'Le chantier du grand projet de l\'âge des arcanes, sur 7 × 7 cases. Il se remplit seulement par des sentiers.', cost: {  }, cat: 'clan', kind: 'site', size: 7, build: 0 }),
  // ---- embellir : décor sans effet, et monuments débloqués par les grands défis (ils attirent des familles)
  parterre: B({ id: 'parterre', name: 'Parterre fleuri', desc: 'Des fleurs des champs, juste pour le plaisir des yeux.', cost: { fibres: 10 }, cat: 'clan', kind: 'decor', build: 2 }),
  haie: B({ id: 'haie', name: 'Haie', desc: 'Une haie bien taillée.', cost: { bois: 6, fibres: 4 }, cat: 'clan', kind: 'decor', build: 2 }),
  sapin: B({ id: 'sapin', name: 'Jeune arbre', desc: 'Un arbre planté par le clan. Il ne se récolte pas : il est là pour faire joli.', cost: { bois: 10 }, cat: 'clan', kind: 'decor', build: 3 }),
  banc: B({ id: 'banc', name: 'Banc', desc: 'Un banc de bois, pour regarder passer les objets sur les sentiers.', cost: { bois: 12 }, cat: 'clan', kind: 'decor', build: 2 }),
  statue: B({ id: 'statue', name: 'Statue du chef', desc: 'Ton chef, taillé dans la pierre. Attire 15 villageois de plus.', cost: { pierre: 400, outil: 40 }, cat: 'clan', kind: 'decor', housing: 15, chal: 1, build: 20 }),
  obelisque: B({ id: 'obelisque', name: 'Obélisque', desc: 'Une aiguille de pierre qui touche le ciel. Attire 25 villageois de plus.', cost: { moellon: 300 }, cat: 'clan', kind: 'decor', housing: 25, chal: 3, build: 30 }),
  phare: B({ id: 'phare', name: 'Grand phare', desc: 'Sa lumière tourne toute la nuit. Attire 40 villageois de plus. (2 × 2 cases)', cost: { moellon: 600, verre: 80 }, cat: 'clan', kind: 'decor', size: 2, housing: 40, chal: 5, build: 50 }),
  globe: B({ id: 'globe', name: 'Globe des explorateurs', desc: 'Le monde entier, en laiton, qui tourne sur son axe. Attire 60 villageois de plus. (2 × 2 cases)', cost: { laiton: 300, moellon: 200 }, cat: 'clan', kind: 'decor', size: 2, housing: 60, chal: 8, build: 60 }),
  arctriomphe: B({ id: 'arctriomphe', name: 'Arc de triomphe', desc: 'La gloire de tout un peuple, gravée dans la pierre. Attire 100 villageois de plus. (3 × 3 cases)', cost: { moellon: 2000, taille: 400 }, cat: 'clan', kind: 'decor', size: 3, housing: 100, chal: 11, build: 90 }),
  // ---- régions : tourbe des marais ; éboulis qui bouchent les cols
  tourbiere: B({ id: 'tourbiere', name: 'Tourbière', desc: 'Dans les Marais : on découpe la tourbe en briques et on la fait sécher. Elle brûle comme du charbon. Sur des taches de tourbe.', cost: { planche: 40, outilf: 4, corde: 10 }, cat: 'recolte', kind: 'extractor', nodes: ['tourbe'], build: 14, tech: 'tourbe' }),
  comptoir: B({ id: 'comptoir', name: 'Comptoir', desc: 'Un avant-poste de commerce, loin du camp : ce qu\'on y apporte par sentier est chargé sur une caravane (40 objets) qui l\'emmène au camp, puis revient. Plus il est loin, plus le voyage est long. Pour les régions lointaines (le fer des Collines rouges…).', cost: { planche: 80, barre: 20, corde: 30, roue: 6 }, cat: 'transport', kind: 'depot', size: 2, build: 30, tech: 'caravanes' }),
  eboulis: B({ id: 'eboulis', name: 'Éboulis', desc: 'Un éboulement bouche ce col. Quand l\'âge de la région est venu, le clan peut le dégager.', cost: {}, cat: null, kind: 'gate', size: 3, build: 0 }),
  remparts: B({ id: 'remparts', name: 'Remparts', desc: 'Le chantier du grand projet de l\'âge du fer : les murailles de la cité. Il se remplit seulement par des sentiers.', cost: {}, cat: 'clan', kind: 'site', size: 3, build: 0 }),
  cercle: B({ id: 'cercle', name: 'Cercle de pierres', desc: 'Le chantier du grand projet. Il se remplit seulement par des sentiers : amène-lui ce qu\'il demande.', cost: {}, cat: 'clan', kind: 'site', size: 3, build: 0 }),
};
export const BUILD_ORDER: BuildingId[] = ['bucheron', 'bucheron2', 'carriere', 'carriere2', 'cueilleur', 'cueilleur2', 'glaisiere', 'sentier', 'sentier2', 'sentier3', 'porte', 'carrefour', 'croisement', 'trieur', 'pont', 'reserve', 'taille', 'taille2', 'tresseur', 'four', 'hutte', 'maison', 'grandemaison', 'grenier', 'grenier2', 'cercle', 'mine', 'mine2', 'charbonniere', 'fonderie', 'fonderie2', 'forge', 'route', 'grandeforge',
  'basfourneau', 'hautfourneau', 'affinerie', 'scierie', 'taillerie', 'taillanderie', 'clouterie', 'corderie', 'charronnerie', 'chaussee', 'pontpierre', 'entrepot', 'maisonpierre', 'remparts',
  'noria', 'puits', 'canal', 'aqueduc', 'champ', 'meule', 'boulangerie', 'chaufour', 'briqueterie', 'gacheuse', 'fontaine', 'voie', 'insula', 'grandaqueduc',
  'arbre', 'moulinvent', 'moulineau', 'minoterie', 'scierie2', 'martinet', 'verrerie', 'loge', 'vitraux', 'campanier', 'colombage', 'cathedrale', 'tourbiere', 'comptoir',
  'laitonnerie', 'moulinpapier', 'trefilerie', 'ressortier', 'tourneur', 'horlogerie', 'imprimerie', 'optique', 'lunetier', 'hotel', 'observatoire',
  'chaudiere', 'tuyau', 'cokerie', 'laminoir', 'riveterie', 'convertisseur', 'mecanique', 'lamrails', 'montage', 'mine5', 'immeuble', 'gare', 'voieferree', 'remblai', 'percee', 'garemarch', 'atelierloco', 'atelierloco2', 'remise', 'voieunique',
  'derrick', 'derrick2', 'oleoduc', 'citerne', 'raffinerie', 'craqueur', 'petrochimie', 'moteurfixe', 'ateliermoteur', 'chaineauto', 'asphalte', 'relais', 'aerodrome', 'atelierloco3', 'mine6', 'tour', 'raffgeante', 'centrale', 'eolienne', 'turbine', 'poteau', 'pylone', 'relaistesla', 'batterie', 'cablerie', 'bobineuse', 'electrolyse', 'ampoulerie', 'usinemoteur', 'usineaccu', 'fourarc', 'usinelec', 'tapis', 'lampadaire', 'atelierloco4', 'gratteciel', 'mine7', 'tourtesla',
  'betonniere', 'graphiteur', 'concentrateur', 'centrifugeuse', 'usinecombu', 'reacteur', 'surgenerateur', 'refroid', 'silodechet', 'retraitement', 'siliciere', 'transistors', 'usinerobot', 'usinerobotisee', 'mine8', 'serre', 'maglev', 'citeatome', 'atelierloco5', 'coeuratome',
  'bucheron3', 'bucheron4', 'carriere3', 'carriere4', 'glaisiere2', 'glaisiere3', 'cueilleur3', 'tropplein', 'souterrain', 'souterrain2', 'puitsgaz', 'soufriere', 'geothermie',
  'briqueterie2', 'moulinpapier2', 'imprimerie2', 'verrerie2', 'chaufour2', 'taillerie2', 'boulangerie2',
  'harpe', 'harpe2', 'resonateur', 'bassin', 'cristalliere', 'athanor', 'forgeor', 'graveur', 'scriptorium', 'alambic', 'golemerie', 'cairn', 'portail', 'riviere', 'tourmage', 'follets', 'arbremonde',
  'salleblanche', 'etireuse', 'graveuse', 'usinecarte', 'ecranerie', 'montageordi', 'usinedrone', 'noyauterie', 'fabnum', 'serveur', 'serveur2', 'panneau', 'ruche', 'ruche2', 'coffreoffre', 'coffredemande', 'tourconnect', 'ecrangeant', 'calculateur',
  'nanoforge', 'distillateur', 'cryoforge', 'holographe', 'bioforge', 'tokamak', 'vactube', 'megabloc', 'mine9', 'ferme', 'cairn2', 'neon', 'arcologie',
  'ergolerie', 'fuseerie', 'pasdetir', 'rectenna', 'tournuage', 'ascenseur',
  'chantiernaval', 'semoir', 'biodome', 'tokamak2', 'batterie2', 'jardinmonde', 'terraformeur',
  'parterre', 'haie', 'sapin', 'banc', 'statue', 'obelisque', 'phare', 'globe', 'arctriomphe',
  'voilerie', 'canonvoile', 'heliophare', 'collisionneur', 'pressestellaire', 'forgeetoile', 'tourastre', 'petitsoleil', 'dyson',
  'clefferie', 'filature', 'trounoir', 'devoreuse', 'citemonde', 'orrery', 'porteetoiles',
  'sablier', 'matricier', 'boucle', 'perpetuel', 'coeurfixe', 'germe', 'maisontoujours', 'cadran', 'forgetemps',
  'tablelois', 'couveuse', 'soufflet', 'aurore', 'foyer19', 'galets', 'nouveaufeu',
  'gardien', 'plateforme', 'voilure', 'condenseur', 'laboorb', 'radiateur', 'forgeorb', 'fourorb', 'satmeteo', 'satcom', 'satgps', 'miroirorb', 'oeilorb', 'foreuse', 'excavatrice', 'bouclier', 'magma', 'foyerg', 'paratonnerre', 'jardinerie', 'arbrepile',
  'soute', 'silomonde', 'antenne', 'glissiere', 'module', 'anneau', 'aeroponie', 'voilemere', 'radiateur2', 'grappin', 'salleorb', 'hublot', 'chaine', 'abri', 'citadelle', 'champignons', 'coeurmagma', 'hautlave', 'verrelave', 'pressenoire', 'dome', 'statuelave', 'piste', 'igloo', 'palaisglace', 'serreaurore', 'fondoir', 'eoliennegel', 'pilehe3', 'distilgel', 'cryousine', 'brasserie', 'soleilglace', 'sculpturegel', 'filporteur', 'cagemaison', 'ilevolante', 'jardinnuages', 'cerfvolant', 'grandmat', 'electrolyseur', 'jarre', 'cerveau', 'arcporteur', 'lanterneorage', 'liane', 'maisonarbre', 'canopee', 'verger', 'gouttiere', 'mainverte', 'foretpile', 'pressoir', 'tisserande', 'matrice', 'grandejardin', 'fleurgeante', 'convoi', 'fortin', 'bastion', 'potager', 'racinepompe', 'tournesol', 'bruleseve', 'muracier', 'murambre', 'sentinelle', 'crachefeu', 'rayonneur', 'arcforet', 'mortier', 'armurerie', 'ambrerie', 'filtre', 'reparateur', 'frelonniere', 'balise', 'trophee', 'sablierambre', 'tourambre',
];
/** Le bâtiment `to` peut-il remplacer `from` sur place ? (même famille, rang différent) */
/** Cases occupées par un bâtiment posé en (0, 0) tourné vers `dir` (0 est, 1 sud, 2 ouest, 3 nord), sa taille et sa case de sortie. */
export interface Foot { cells: [number, number][]; w: number; h: number; out: [number, number] }
const footCache = new Map<string, Foot>();
export function footprint(t: BuildingId, dir: number): Foot {
  const d = BUILDINGS[t], key = `${t}:${d.shape ? dir : 0}`;
  let f = footCache.get(key); if (f) return f;
  if (!d.shape) {
    const n = d.size || 1, cells: [number, number][] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) cells.push([i, j]);
    f = { cells, w: n, h: n, out: [0, 0] }; // la sortie d'un carré se calcule à part (milieu du côté)
  } else {
    let rows = d.shape;
    for (let r = 0; r < dir; r++) { const h = rows.length, w = rows[0].length; rows = Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => rows[h - 1 - x][y]).join('')); } // quart de tour horaire
    const cells: [number, number][] = []; let out: [number, number] = [0, 0];
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { cells.push([x, y]); if (ch === 'O') out = [x, y]; } }));
    f = { cells, w: rows[0].length, h: rows.length, out };
  }
  footCache.set(key, f); return f;
}
export const canReplace = (from: BuildingId, to: BuildingId) => from !== to && BUILDINGS[from].family === BUILDINGS[to].family;
export const RESERVE_CAP = 30;  // objets dans une réserve
/**
 * Population : les villageois sont les bâtisseurs. Chacun mange des baies ; une naissance coûte des baies et demande un
 * logement libre ; une longue famine fait perdre des villageois (jamais le dernier, jamais le chef).
 */
/**
 * Les bâtisseurs ne vont pas plus loin que cette distance de chez eux : le camp ou une hutte/maison. Une hutte bâtie loin
 * (par le chef) sert donc d'avant-poste. Le chef, lui, construit partout où il voit.
 */
export const BUILDER_RANGE = 30;
export const POP = { start: 2, eatEvery: 60, birthEvery: 90, birthCost: 20, starve: 300, food: 'baies' as const, bread: 'pain' as const, breadMeals: 3 };
/**
 * Le camp grandit avec les âges : on l'agrandit en le touchant, quand ses prérequis sont remplis (étape du grand
 * projet, découvertes, ressources). Chaque niveau élargit le territoire (où l'on peut construire et où le chef
 * peut aller), donne de la place dans les réserves et un bâtisseur.
 */
export interface CampLevel { name: string; radius: number; base: number; housing: number; project: number; stage: number; tech: TechId[]; cost: Cost; work: number; own?: number }
/** L'avant-poste d'un autre monde grandit aussi : ses niveaux demandent la ressource du monde (`own`). */
export const OUTPOSTS: CampLevel[] = [
  { name: 'Avant-poste', radius: 45, base: 5000, housing: 24, project: 0, stage: 0, tech: [], cost: {}, work: 0 },
  { name: 'Relais', radius: 80, base: 20000, housing: 80, project: 0, stage: 0, tech: [], cost: { beton: 3000, robot: 60, nanotube: 600 }, work: 200, own: 200 },
  { name: 'Colonie', radius: 130, base: 90000, housing: 300, project: 0, stage: 0, tech: [], cost: { beton: 12000, nanotube: 3000, holo: 400 }, work: 500, own: 1500 },
  { name: 'Cité lointaine', radius: 200, base: 500000, housing: 1500, project: 0, stage: 0, tech: [], cost: { alliagez: 3000, cristalpur: 800, androide: 200 }, work: 900, own: 8000 },
  { name: 'Monde habité', radius: 300, base: 3000000, housing: 8000, project: 0, stage: 0, tech: [], cost: { graine: 60, iridium: 6000, cristalpur: 3000 }, work: 1500, own: 40000 },
];
export const CAMP_LEVELS: CampLevel[] = [
  { name: 'Campement', radius: 36, base: 150, housing: 3, project: 0, stage: 0, tech: [], cost: {}, work: 0 },
  { name: 'Hameau', radius: 56, base: 300, housing: 5, project: 0, stage: 1, tech: ['familles'], cost: { bois: 150, pierre: 100, outil: 20 }, work: 40 },
  { name: 'Village', radius: 80, base: 600, housing: 7, project: 0, stage: 3, tech: ['grenier', 'fibres'], cost: { bois: 400, pierre: 300, outil: 60, corde: 30 }, work: 90 },
  { name: 'Bourg', radius: 90, base: 1200, housing: 10, project: 1, stage: 1, tech: ['fonte'], cost: { bois: 800, pierre: 600, bronze: 40, poterie: 40 }, work: 150 },
  { name: 'Cité', radius: 100, base: 2500, housing: 16, project: 2, stage: 1, tech: ['affinage', 'scie'], cost: { moellon: 300, planche: 300, barre: 80, outilb: 100 }, work: 240 },
  { name: 'Ville', radius: 110, base: 5000, housing: 24, project: 3, stage: 1, tech: ['briques', 'meunerie'], cost: { brique: 500, chaux: 200, ble: 600, roue: 40 }, work: 320 },
  { name: 'Cité épiscopale', radius: 120, base: 9000, housing: 32, project: 4, stage: 1, tech: ['moulins', 'acier'], cost: { acier: 200, planche: 1000, farine: 800, verre: 100 }, work: 400 },
  { name: 'Cité marchande', radius: 130, base: 14000, housing: 40, project: 5, stage: 1, tech: ['laiton', 'papier'], cost: { laiton: 300, papier: 800, taille: 400 }, work: 500 },
  { name: 'Ville industrielle', radius: 140, base: 20000, housing: 50, project: 6, stage: 1, tech: ['chaudieres', 'laminoir'], cost: { tole: 300, acier: 600, brique: 1500 }, work: 600 },
  { name: 'Métropole', radius: 150, base: 28000, housing: 60, project: 7, stage: 1, tech: ['raffinage', 'petrochimie'], cost: { plastique: 300, acier: 1500, goudron: 400 }, work: 700 },
  { name: 'Ville lumière', radius: 160, base: 40000, housing: 80, project: 8, stage: 1, tech: ['bauxite', 'ampoules'], cost: { alu: 400, ampoule: 400, moellon: 3000 }, work: 800 },
  { name: 'Cité du futur', radius: 175, base: 60000, housing: 120, project: 9, stage: 1, tech: ['betons', 'semicond'], cost: { beton: 5000, transistor: 800, alu: 2000 }, work: 900 },
  { name: 'Cité des arcanes', radius: 190, base: 90000, housing: 180, project: 10, stage: 1, tech: ['orichalques', 'runes'], cost: { cristal: 1500, orichalque: 800, taille: 6000 }, work: 1000 },
  { name: 'Cité numérique', radius: 205, base: 130000, housing: 260, project: 11, stage: 1, tech: ['puces', 'logique'], cost: { puce: 1500, fibreo: 3000, beton: 10000 }, work: 1100 },
  { name: 'Mégapole', radius: 225, base: 200000, housing: 400, project: 12, stage: 1, tech: ['nanotubes', 'holos'], cost: { nanotube: 4000, holo: 800, beton: 20000 }, work: 1200 },
  { name: 'Spatioport', radius: 250, base: 300000, housing: 600, project: 13, stage: 1, tech: ['fusees'], cost: { fusee: 6, ergol: 2000, supra: 3000 }, work: 1300 },
  { name: 'Port des mondes', radius: 280, base: 500000, housing: 900, project: 14, stage: 1, tech: ['navires', 'cendre'], cost: { iridium: 600, alliagez: 3000, cristalpur: 1000 }, work: 1400 },
  { name: 'Cité du soleil', radius: 310, base: 900000, housing: 1400, project: 15, stage: 1, tech: ['voiles', 'canons'], cost: { voile: 1000, iridium: 2000, graine: 60 }, work: 1500 },
  { name: 'Carrefour des étoiles', radius: 340, base: 1600000, housing: 2200, project: 16, stage: 1, tech: ['clefs'], cost: { cle: 6, neutronium: 1500, antimatiere: 1500 }, work: 1600 },
  { name: 'Camp de tous les jours', radius: 380, base: 4000000, housing: 4000, project: 17, stage: 1, tech: ['sabliers'], cost: { instant: 60, matnoire: 3000, filespace: 1500 }, work: 1800 },
  { name: 'Le camp', radius: 420, base: 10000000, housing: 8000, project: 18, stage: 1, tech: ['lois'], cost: { loi: 12, eternite: 30, bois: 50000 }, work: 2000 },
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
      deliver: { poterie: 40, corde: 40, baies: 200 }, unlocks: 'Rang 5 du savoir, l\'âge du bronze' },
  ],
  done: 'Le Feu sacré brûle au cœur du cercle de pierres. Le clan est prêt pour l\'âge du bronze.',
}, {
  id: 'forge', age: 'Âge du bronze', name: 'La Grande Forge',
  stages: [
    { title: 'Ouvrir les mines', story: 'Les montagnes cachent des veines vertes et grises : le cuivre et l\'étain. Le clan doit apprendre à les creuser.',
      deliver: { cuivre: 120, etain: 40, outil: 60 }, unlocks: 'Rang 7 du savoir (fonderie, routes)' },
    { title: 'Le premier bronze', story: 'Mêler le cuivre et l\'étain dans le feu du charbon : un métal doré, plus dur que la pierre.',
      deliver: { bronze: 60, charbon: 100 }, unlocks: 'Rang 8 du savoir, chantier de la Grande Forge' },
    { title: 'Bâtir la Grande Forge', story: 'Une forge plus grande que le camp, où tout le clan travaillera le métal. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'grandeforge', need: { pierre: 500, bronze: 150, poterie: 60, bois: 300 } }, unlocks: 'Rang 9 du savoir' },
    { title: 'Les armes du clan', story: 'Pour célébrer la Grande Forge, le clan forge des outils pour chaque famille et coule une statue de bronze.',
      deliver: { outilb: 150, bronze: 250, corde: 100 }, unlocks: 'L\'âge du fer' },
  ],
  done: 'La Grande Forge rugit jour et nuit. Le clan maîtrise le métal ; l\'âge du fer l\'attend au-delà des montagnes.',
}, {
  id: 'cite', age: 'Âge du fer', name: 'La Cité fortifiée',
  stages: [
    { title: 'Le fer rouge des montagnes', story: 'Le fer n\'affleure pas près du camp : il faut aller le chercher dans les Collines rouges, au pied de leurs rochers (🗺 la carte du monde aide à les trouver ; dans une vallée fermée, on y passe par un col bouché d\'un éboulis qu\'il faut dégager). Bâtis une hutte là-bas comme avant-poste, puis ramène le fer : il ne fond pas comme le bronze, il faut des fourneaux brûlants.',
      deliver: { fer: 300, charbon: 400, outilb: 80 }, unlocks: 'Rang 11 du savoir (affinage, chaussées, charpente)' },
    { title: 'Barres, planches et moellons', story: 'Une cité se bâtit avec du fer forgé, des planches sciées et des pierres taillées. Le clan apprend les métiers des bâtisseurs.',
      deliver: { barre: 150, planche: 300, moellon: 300 }, unlocks: 'Rang 12 du savoir, chantier des Remparts' },
    { title: 'Lever les remparts', story: 'Autour du bourg, une muraille de moellons, des portes cloutées et des tours. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'remparts', need: { moellon: 900, barre: 200, planche: 400, clous: 400 } }, unlocks: 'Rang 13 du savoir' },
    { title: 'La porte de fer', story: 'Pour couronner la cité, une porte bardée de fer et une armurerie pleine d\'outils pour chaque métier.',
      deliver: { outilf: 300, clous: 800, barre: 400, roue: 120 }, unlocks: 'L\'âge des empires' },
  ],
  done: 'Les remparts de la Cité dominent la vallée. Au-delà des montagnes, des empires se lèvent : leurs aqueducs t\'attendent.',
}, {
  id: 'aqueduc', age: 'Âge des empires', name: 'Le Grand Aqueduc',
  stages: [
    { title: 'Faire couler l\'eau', story: 'Les empires ont dompté l\'eau : des norias la montent de la rivière, des canaux la portent jusqu\'aux champs. Arrose les champs de blé, et cuis la pierre en chaux.',
      deliver: { ble: 500, chaux: 200, roue: 60 }, unlocks: 'Rang 19 du savoir (meules, briques, aqueducs)' },
    { title: 'Le pain et la brique', story: 'Une ville se nourrit de pain et se bâtit en briques. Meules à grain, briqueteries : la ville s\'organise.',
      deliver: { brique: 400, farine: 300, planche: 400 }, unlocks: 'Rang 20 du savoir, chantier du Grand Aqueduc' },
    { title: 'Lever le Grand Aqueduc', story: 'Une file d\'arches de briques et de mortier, longue de cinq cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'grandaqueduc', need: { brique: 1500, mortier: 600, moellon: 800, barre: 200 } }, unlocks: 'Rang 21 du savoir' },
    { title: 'Le pain pour tous', story: 'L\'eau coule au cœur de la ville. Pour fêter l\'aqueduc, la ville distribue le pain et bâtit un forum de briques.',
      deliver: { pain: 1500, brique: 800, outilf: 300 }, unlocks: 'Le Moyen Âge' },
  ],
  done: 'L\'eau de la montagne coule jusqu\'aux fontaines de la ville. Les empires passent ; viendront les moulins et les cathédrales du Moyen Âge.',
}, {
  id: 'cathedrale', age: 'Moyen Âge', name: 'La Cathédrale',
  stages: [
    { title: 'La force du vent et de l\'eau', story: 'Les moulins tournent sur les collines et au bord des rivières. Leur force court le long des arbres de transmission jusqu\'aux meules et aux scies.',
      deliver: { farine: 1500, planche: 2000, verre: 150 }, unlocks: 'Rang 27 du savoir (acier, sculpture, vitraux)' },
    { title: 'L\'acier et la pierre sculptée', story: 'Le martinet bat le fer jusqu\'à l\'acier, les tailleurs sculptent la pierre. Les compagnons arrivent de partout pour le grand chantier.',
      deliver: { acier: 300, taille: 400, vitrail: 60 }, unlocks: 'Rang 28 du savoir, chantier de la Cathédrale' },
    { title: 'Bâtir la Cathédrale', story: 'Des générations y travailleront : piliers de pierre sculptée, voûtes, rosaces de vitraux. Pose le chantier (catégorie Clan, 4 × 4 cases) et remplis-le PAR DES SENTIERS.',
      site: { building: 'cathedrale', need: { taille: 1800, vitrail: 300, acier: 250, planche: 1500 } }, unlocks: 'Rang 29 du savoir' },
    { title: 'Que sonnent les cloches', story: 'Il ne manque que les cloches dans les tours. Le jour où elles sonnent, toute la vallée vient fêter la Cathédrale.',
      deliver: { cloche: 24, pain: 4000, vitrail: 200 }, unlocks: 'La Renaissance' },
  ],
  done: 'Les cloches de la Cathédrale sonnent sur toute la vallée. Les savants arrivent : la Renaissance commence.',
}, {
  id: 'observatoire', age: 'Renaissance', name: 'Le Grand Observatoire',
  stages: [
    { title: 'Les savants arrivent', story: 'Des savants s\'installent : ils veulent du papier pour leurs calculs, et du laiton pour leurs instruments. Le zinc du laiton se trouve dans les steppes (dans une vallée fermée, le col de la Steppe s\'ouvre maintenant). Les grands ressorts gardent la force des moulins quand le vent tombe.',
      deliver: { papier: 1500, laiton: 400, verre: 500 }, unlocks: 'Rang 35 du savoir (horlogerie, imprimerie, optique)' },
    { title: 'L\'horloge et la lunette', story: 'Les horlogers assemblent rouages et ressorts ; les imprimeurs tirent les premiers livres ; les opticiens polissent les lentilles.',
      deliver: { horloge: 60, lentille: 300, livre: 300 }, unlocks: 'Rang 36 du savoir, chantier du Grand Observatoire' },
    { title: 'Bâtir le Grand Observatoire', story: 'Une tour de pierre sculptée et une coupole qui s\'ouvre sur le ciel, sur 5 × 5 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'observatoire', need: { taille: 2000, laiton: 800, horloge: 120, livre: 600, verre: 800 } }, unlocks: 'Rang 37 du savoir' },
    { title: 'La grande lunette', story: 'Il ne manque que la grande lunette sous la coupole. La nuit où elle se tourne vers les étoiles, toute la cité vient regarder le ciel.',
      deliver: { lunette: 60, livre: 1500, pain: 6000 }, unlocks: 'L\'âge de la vapeur' },
  ],
  done: 'Sous la coupole, la grande lunette regarde les étoiles. Les savants dessinent déjà des machines qui marchent à la vapeur.',
}, {
  id: 'gare', age: 'Âge de la vapeur', name: 'La Gare monumentale',
  stages: [
    { title: 'Allumer les chaudières', story: 'La vapeur arrive : des chaudières brûlent le charbon, boivent l\'eau des canaux et montent en pression ; des tuyaux portent la vapeur aux machines. La cokerie cuit la houille en coke, qui brûle bien plus longtemps. Astuce : plus de chaudières que n\'en demandent les machines, et la surpression les fait tourner plus vite.',
      deliver: { coke: 1500, brique: 3000, acier: 800 }, unlocks: 'Rang 43 du savoir (laminoir, convertisseur, mine à vapeur)' },
    { title: 'La tôle et les rivets', story: 'Le laminoir écrase l\'acier en tôles, la riveterie frappe les rivets ; le convertisseur fait l\'acier en masse. Tout ce qui viendra est fait de tôle rivetée.',
      deliver: { tole: 500, rivet: 3000, acier: 2000 }, unlocks: 'Rang 44 du savoir (pistons, rails, immeubles), chantier de la Gare monumentale' },
    { title: 'Bâtir la Gare monumentale', story: 'Une halle de fer et de verre, une horloge en façade, des quais pour les premiers trains : sur 6 × 6 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'gare', need: { tole: 1500, rail: 800, piston: 200, brique: 4000, verre: 1000 } }, unlocks: 'Rang 45 du savoir (machines à vapeur)' },
    { title: 'La première locomotive', story: 'Sous la grande verrière, il ne manque que les locomotives. Le jour où la première siffle, toute la ville vient la voir partir.',
      deliver: { machvap: 40, rail: 1500, pain: 8000 }, unlocks: 'L\'âge du pétrole' },
  ],
  done: 'La première locomotive quitte la Gare monumentale dans un nuage de vapeur. Déjà, des ingénieurs parlent d\'un liquide noir qui brûle mieux que le charbon.',
}, {
  id: 'raffinerie', age: 'Âge du pétrole', name: 'La Raffinerie géante',
  stages: [
    { title: 'L\'or noir', story: 'Les géologues cherchent des nappes de pétrole, loin du camp. Un derrick au-dessus, et le liquide noir jaillit. Il voyage en barils sur les sentiers et les trains, bientôt dans des oléoducs.',
      deliver: { brut: 800, acier: 2500, tole: 800 }, unlocks: 'Rang 51 du savoir (oléoducs, pétrochimie, moteurs, routes goudronnées)' },
    { title: 'Rien ne se perd', story: 'La raffinerie donne trois produits à la fois : essence, naphte et bitume. Si l\'un des trois s\'entasse, tout s\'arrête ! Trie-les, trouve un usage à chacun : l\'essence pour les moteurs, le naphte pour le plastique et le caoutchouc, le bitume pour les routes (ou craque-le en essence).',
      deliver: { essence: 2000, naphte: 1200, goudron: 600 }, unlocks: 'Rang 52 du savoir (automobile, diesel, avion), chantier de la Raffinerie géante' },
    { title: 'Bâtir la Raffinerie géante', story: 'Des colonnes hautes comme des cathédrales, des sphères d\'acier, des kilomètres de tuyaux et une torche qui brûle jour et nuit : sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'raffgeante', need: { acier: 3000, tole: 2000, brique: 4000, plastique: 1200, moteur: 120 } }, unlocks: 'Rang 53 du savoir (aérodromes, grands chantiers)' },
    { title: 'Tout le monde sur la route', story: 'La torche est allumée, on la voit de toute la région. Il ne reste qu\'à remplir les réservoirs et à lancer les camions sur les routes.',
      deliver: { camion: 40, essence: 6000, caoutchouc: 2000 }, unlocks: 'L\'âge de l\'électricité' },
  ],
  done: 'La torche de la Raffinerie géante brille dans la nuit, et les camions roulent sans fin. Dans un atelier, quelqu\'un vient de faire jaillir un éclair entre deux fils de cuivre.',
}, {
  id: 'tesla', age: 'Âge de l\'électricité', name: 'La Tour Tesla',
  stages: [
    { title: 'Les premiers fils', story: 'Une centrale brûle du charbon ou de l\'essence, des poteaux portent le courant : ils se relient tout seuls et branchent ce qui les entoure. Attention à la tension : si on demande plus que ce que donnent les centrales, tout ralentit fortement.',
      deliver: { fil: 2500, bobine: 250, caoutchouc: 1000 }, unlocks: 'Rang 59 du savoir (bauxite, ampoules, moteurs électriques)' },
    { title: 'La ville lumière', story: 'La bauxite, minerai rouge des montagnes, donne l\'aluminium grâce au courant. Les premières rues s\'éclairent : la nuit recule.',
      deliver: { alu: 1500, ampoule: 2000, moteurel: 150 }, unlocks: 'Rang 60 du savoir (turbines, accumulateurs, fours à arc, usines automatisées), chantier de la Tour Tesla' },
    { title: 'Bâtir la Tour Tesla', story: 'Un treillis d\'aluminium coiffé d\'un dôme de cuivre, pour envoyer l\'énergie à travers les airs : sur 5 × 5 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'tourtesla', need: { alu: 2500, bobine: 1200, moellon: 5000, accu: 200, moteurel: 200 } }, unlocks: 'Rang 61 du savoir (bobines Tesla)' },
    { title: 'L\'énergie sans fil', story: 'Il ne manque que la charge. Quand le dôme s\'illuminera, toutes les ampoules de la région s\'allumeront d\'un coup, sans un seul fil.',
      deliver: { accu: 500, ampoule: 5000, moteurel: 400 }, unlocks: 'L\'âge de l\'atome' },
  ],
  done: 'Un éclair immense monte du dôme, et toutes les lampes de la région s\'allument ensemble. Au fond d\'un laboratoire, une pierre qui brille toute seule intrigue les savants.',
}, {
  id: 'atome', age: 'Âge de l\'atome', name: 'Le Cœur de l\'atome',
  stages: [
    { title: 'La pierre qui brille', story: 'Une pierre verte luit toute seule au fond des montagnes : l\'uranium. Il est dur, il faut une bonne mine. En attendant de comprendre, on coule du béton, beaucoup de béton.',
      deliver: { uranium: 2500, beton: 4000, graphite: 800 }, unlocks: 'Rang 67 du savoir (enrichissement, transistors, réacteur)' },
    { title: 'La première réaction', story: 'Un réacteur donne autant de courant que sept centrales, mais il chauffe : colle-lui des tours de refroidissement et donne-leur de l\'eau. Et ses déchets doivent partir, vers une casemate, loin des maisons. S\'il devient trop chaud, il se coupe tout seul : rien n\'explose, mais tout s\'éteint.',
      deliver: { combustible: 300, transistor: 2500, dechet: 100 }, unlocks: 'Rang 68 du savoir (retraitement, robots, lévitation, cités atomiques), chantier du Cœur de l\'atome' },
    { title: 'Bâtir le Cœur de l\'atome', story: 'Un anneau d\'aimants géants autour d\'une sphère : on y lancera la matière contre elle-même pour voir ce qu\'elle cache. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'coeuratome', need: { beton: 9000, alu: 4000, bobine: 2500, graphite: 2000, robot: 150 } }, unlocks: 'Rang 69 du savoir (surgénérateur, robots bâtisseurs, réacteur dorsal)' },
    { title: 'Ce que cache la matière', story: 'Tout est prêt. Il faut du plutonium pour nourrir l\'anneau, et des robots pour l\'approcher. Les savants veulent briser un atome et regarder dedans.',
      deliver: { plutonium: 250, robot: 300, combustible: 1200 }, unlocks: 'L\'âge des arcanes' },
  ],
  done: 'L\'atome s\'ouvre, et dedans il n\'y a pas de matière : seulement des fils de lumière, tressés comme une écriture. Les vieux du clan les reconnaissent. Leurs grands-parents appelaient ça la magie.',
}, {
  id: 'arbre', age: 'Âge des arcanes', name: 'L\'Arbre-Monde',
  stages: [
    { title: 'Les lignes de lumière', story: 'Depuis que l\'atome s\'est ouvert, on les voit : des lignes de lumière courent sous le sol, partout, depuis toujours. Pose des harpes dessus pour en tirer du mana. Le mana est à toute la vallée : pas de fil, pas de tuyau, juste une réserve commune.',
      deliver: { cristal: 500, poussiere: 300, livre: 6000 }, unlocks: 'Rang 75 du savoir (orichalque, runes, élixirs, premiers sorts)' },
    { title: 'L\'écriture du monde', story: 'La magie est une écriture, et on peut l\'apprendre. Une rune gravée sur une machine, même sur une vieille hutte des premiers jours, lui donne un pouvoir. Tes anciens ateliers valent soudain de l\'or.',
      deliver: { orichalque: 1000, runev: 1500, elixir: 500 }, unlocks: 'Rang 76 du savoir (portails, golems, tours des mages, sorts de l\'usine), chantier de l\'Arbre-Monde' },
    { title: 'Planter l\'Arbre-Monde', story: 'Au premier jour, le clan a coupé des arbres pour survivre. Aujourd\'hui il en plante un, dont les racines toucheront toutes les lignes à la fois. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'arbremonde', need: { bois: 20000, cristal: 2500, orichalque: 1800, poussiere: 1000, elixir: 600 } }, unlocks: 'Rang 77 du savoir (sorts du monde, le dragon)' },
    { title: 'Ce qui marche sans vivre', story: 'L\'Arbre respire. Pour veiller sur lui, il faut des gardiens qui ne dorment pas, et des runes de chaque sorte à ses branches.',
      deliver: { golem: 80, runehate: 200, runeabond: 200, runesobre: 200 }, unlocks: 'L\'âge du numérique' },
  ],
  done: 'L\'Arbre-Monde touche les nuages, et la nuit ses feuilles éclairent toute la vallée. Un enfant remarque que les runes suivent des règles : si ceci, alors cela. Il se demande si une machine pourrait les lire toute seule.',
}, {
  id: 'calcul', age: 'Âge du numérique', name: 'Le Grand Calculateur',
  stages: [
    { title: 'Des runes sous le microscope', story: 'Si ceci, alors cela. Une rune, c\'est une règle. On en grave maintenant des millions sur un ongle de silicium. Il faut des salles où même la poussière n\'entre pas, et du verre étiré jusqu\'à devenir un fil de lumière.',
      deliver: { plaquette: 1200, fibreo: 2500, puce: 800 }, unlocks: 'Rang 83 du savoir (cartes, écrans, soleil, drones)' },
    { title: 'L\'usine qui sait', story: 'Tu peux maintenant PROGRAMMER tes machines : touche-en une et donne-lui une règle (« travaille seulement si le camp en manque »). Et des drones peuvent tout porter à ta place, sans un seul sentier. Chaque règle et chaque machine servie demande un peu de calcul 🖥.',
      deliver: { carte: 1200, ecran: 800, drone: 100 }, unlocks: 'Rang 84 du savoir (ordinateurs, fabrique numérique, essaims, tours connectées), chantier du Grand Calculateur' },
    { title: 'Bâtir le Grand Calculateur', story: 'Une cathédrale de cartes et de fibres, refroidie par une rivière, pour poser la plus vieille question du clan : qu\'y a-t-il après ? Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'calculateur', need: { beton: 12000, fibreo: 6000, carte: 2000, ordi: 600, orichalque: 1500 } }, unlocks: 'Rang 85 du savoir (noyaux pensants, choix automatique, centres de calcul), +400 de calcul 🖥' },
    { title: 'La question', story: 'Le Calculateur attend, mais il ne fait que compter. Pour qu\'il pense, il lui faut des noyaux, et des drones pour lui servir d\'yeux. Quand il se réveillera, il n\'aura qu\'une chose à dire.',
      deliver: { noyau: 200, ordi: 800, drone: 500 }, unlocks: 'L\'ère néo' },
  ],
  done: 'Les écrans de toute la vallée s\'allument, et une seule phrase s\'affiche : « IL N\'Y A PLUS DE PLACE AU SOL. REGARDEZ EN HAUT. » Le clan lève la tête.',
}, {
  id: 'arcologie', age: 'Ère néo', name: 'L\'Arcologie',
  stages: [
    { title: 'Vers le haut', story: 'Le Calculateur a raison : le sol est plein. Mais le carbone, filé atome par atome, porte tout ce qu\'on veut. Touche une machine ou une maison et AJOUTE-LUI UN ÉTAGE : elle travaille deux fois, trois fois plus, sur les mêmes cases.',
      deliver: { nanotube: 3000, beton: 15000, noyau: 60 }, unlocks: 'Rang 91 du savoir (froid absolu, hologrammes, laser)' },
    { title: 'La ville qui brille', story: 'Entre les tours, il fait nuit à midi. Alors on allume tout. Des images flottent dans les rues, des tubes sifflent au-dessus des toits, et quelqu\'un parle de mettre un soleil dans une bouteille.',
      deliver: { holo: 1500, supra: 1500, deuterium: 600 }, unlocks: 'Rang 92 du savoir (fusion, tubes à vide, mégablocs, six étages), chantier de l\'Arcologie' },
    { title: 'Bâtir l\'Arcologie', story: 'Une seule tour pour tout un peuple : ses champs, ses rues, ses forêts, ses ateliers. La première hutte tenait sur une case ; elle aussi, presque. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'arcologie', need: { beton: 20000, nanotube: 9000, supra: 2500, holo: 2000, ordi: 800 } }, unlocks: 'Rang 93 du savoir (androïdes, dix étages), et 10 000 logements' },
    { title: 'Ceux qui iront', story: 'Du sommet, on voit que l\'horizon se courbe. Au-dessus, le ciel est noir, même le jour. Personne ne peut y respirer. Personne de vivant.',
      deliver: { androide: 120, holo: 3000, deuterium: 2500 }, unlocks: 'L\'âge de l\'espace' },
  ],
  done: 'Une nuit, toutes les enseignes s\'éteignent d\'un coup, exprès. Dix mille personnes montent sur le toit de l\'Arcologie, et regardent les étoiles pour la première fois depuis longtemps. Elles ont l\'air proches.',
}, {
  id: 'ascenseur', age: 'Âge de l\'espace', name: 'L\'Ascenseur spatial',
  stages: [
    { title: 'Quitter le sol', story: 'Le premier radeau avait fait rire tout le monde. Cette fois personne ne rit. Il faut de quoi brûler sans air, un pas de tir, et des androïdes pour monter les premiers, parce qu\'eux n\'ont pas besoin de respirer.',
      deliver: { ergol: 2500, fusee: 12, androide: 60 }, unlocks: 'Rang 99 du savoir (forge sans poids, navette)' },
    { title: 'La première maison du ciel', story: 'Pose un Pas de tir, ouvre 🌍, et fonde la Station. Puis va y vivre : pose des plateformes sur le vide, des voilures au soleil, et va chercher le métal des astéroïdes. Ce que ton schéma demande, les fusées le montent.',
      deliver: { donnee: 1000, alliagez: 600 }, unlocks: 'Rang 100 du savoir (cristaux parfaits, miroirs solaires, tour des nuages), chantier de l\'Ascenseur' },
    { title: 'Tendre le fil', story: 'Trente-six mille kilomètres de nanotubes, ancrés ici, tenus là-haut par la seule envie de la Terre de tourner. Une corde, comme celle des premiers jours. Juste un peu plus longue. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'ascenseur', need: { nanotube: 15000, beton: 20000, alliagez: 1500, supra: 3000, cristalpur: 500 } }, unlocks: 'Rang 101 du savoir (œil du ciel, grands cargos), et l\'Ascenseur se met en marche' },
    { title: 'Le port entre deux mondes', story: 'Ce qui montait en flammes monte maintenant en silence. Les télescopes de la station ont trouvé quelque chose : d\'autres terres, très loin, chacune avec son caractère. Il faut tout savoir d\'elles avant de partir.',
      deliver: { donnee: 4000, cristalpur: 2500, alliagez: 2500 }, unlocks: 'L\'âge des planètes' },
  ],
  done: 'La cabine monte sans bruit. À mi-chemin, un vieil homme demande qu\'on s\'arrête, et cherche du doigt, tout en bas, un point minuscule qui brille : le feu sacré n\'a jamais cessé de brûler.',
}, {
  id: 'terraforme', age: 'Âge des planètes', name: 'Le Terraformeur',
  stages: [
    { title: 'La première terre étrangère', story: 'Elle s\'appelle Cendre, et elle brûle. Construis des cargos, ouvre 🌍 et pose-toi. C\'est un monde entier, à explorer comme le premier. Là-bas les règles changent : près de la lave tout fond, sauf sous un bouclier, où tout va plus vite.',
      deliver: { cargo: 8, donnee: 3000, iridium: 1200 }, unlocks: 'Rang 107 du savoir (Givre et Foudre)' },
    { title: 'Le froid et l\'orage', story: 'Givre gèle tout ce qui n\'a pas de foyer. Foudre n\'a que des îles, et un ciel qui frappe : à toi d\'espacer tes paratonnerres. Aucun de ces mondes ne pardonne la même erreur.',
      deliver: { iridium: 4000, helium3: 3500, eclair: 3500 }, unlocks: 'Rang 108 du savoir (Verdance, biodômes, hélium 3), chantier du Terraformeur' },
    { title: 'Bâtir le Terraformeur', story: 'Au premier jour, on prenait à la terre ce qu\'elle voulait bien donner. Cette machine fait l\'inverse : elle rend. Un ciel, une pluie, une première mousse. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'terraformeur', need: { beton: 30000, iridium: 6000, helium3: 5000, eclair: 5000, alliagez: 5000 } }, unlocks: 'Rang 109 du savoir (graines de monde, la flotte), et 30 % de récolte en plus' },
    { title: 'Semer', story: 'Une graine par monde mort. Elles partiront dans toutes les directions, et la plupart se perdront. Le clan le sait. Il a commencé comme ça, lui aussi.',
      deliver: { graine: 300, biogel: 5000, cargo: 12 }, unlocks: 'L\'âge des étoiles' },
  ],
  done: 'Trois semaines plus tard, une image arrive de Cendre. Elle est floue. Entre deux rochers noirs, il y a une tache verte, large comme la main. Dans toute la vallée, personne ne dort cette nuit-là.',
}, {
  id: 'dyson', age: 'Âge des étoiles', name: 'La Sphère de Dyson',
  stages: [
    { title: 'Tisser la lumière', story: 'Le premier feu tenait dans un cercle de pierres. Le clan veut maintenant celui du ciel. Pas l\'éteindre, pas le voler : tendre des voiles autour, des milliers, et garder ce qui se perdait dans le noir.',
      deliver: { voile: 2000, graine: 40, cargo: 10 }, unlocks: 'Rang 115 du savoir (Phares du soleil, Collisionneurs)' },
    { title: 'L\'essaim', story: 'Ouvre ☀ : cinq orbites. Près de l\'étoile, chaque voile donne beaucoup, mais elle fait de l\'ombre à toutes celles qui sont derrière. À toi de les ranger, puis de partager la lumière entre le sol, la matière et la vallée.',
      deliver: { antimatiere: 500, voile: 3000 }, unlocks: 'Rang 116 du savoir (neutronium, tour des astres, vaisseau), chantier de la Sphère' },
    { title: 'Bâtir la Sphère de Dyson', story: 'D\'ici on ne construit pas la sphère : on construit la main qui la tient. Un nœud de matière si lourde que l\'espace se penche un peu vers lui, et d\'où partent tous les fils. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'dyson', need: { beton: 40000, neutronium: 1500, iridium: 3000, antimatiere: 600, cristalpur: 3000 } }, unlocks: 'Rang 117 du savoir (cœurs d\'étoile), et deux fois plus de lumière' },
    { title: 'Allumer', story: 'Avec un cœur d\'étoile, on peut rallumer un soleil mort. Le clan en fabrique cent, sans trop savoir pour qui. Et puis un soir, au fond d\'un télescope, l\'une des étoiles se met à clignoter. Trois coups, une pause, trois coups.',
      deliver: { coeuretoile: 100, antimatiere: 1500 }, unlocks: 'L\'âge galactique' },
  ],
  done: 'Le soleil se lève, un peu plus doré qu\'avant. Personne ne le remarque, sauf la plus vieille du clan : elle met la main en visière et dit qu\'il a l\'air bien gardé.',
}, {
  id: 'galaxie', age: 'Âge galactique', name: 'La Porte des étoiles',
  stages: [
    { title: 'Trois coups, une pause', story: 'Quelqu\'un frappe. Le clan connaît ce rythme : c\'est celui des galets, au tout début, quand on voulait dire « viens voir ». Il faut une clé pour ouvrir l\'espace, et un cœur d\'étoile dans chaque clé.',
      deliver: { cle: 6, coeuretoile: 60 }, unlocks: 'Rang 123 du savoir (fil d\'espace, puits de nuit)' },
    { title: 'Les voisins', story: 'Ouvre 🌌. Chaque étoile a sa richesse, chaque trou de ver son débit. La route la plus courte sera vite bouchée : renforce-la, ou passe par ailleurs. Et par endroits, quelqu\'un habite.',
      deliver: { matnoire: 800, filespace: 300 }, unlocks: 'Rang 124 du savoir (cités-mondes, Dévoreuse), chantier de la Porte' },
    { title: 'Bâtir la Porte des étoiles', story: 'Deux huttes, puis un sentier entre les deux : tout a commencé comme ça. La Porte n\'est qu\'un sentier d\'une seule case, avec l\'univers des deux côtés. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'porteetoiles', need: { beton: 50000, neutronium: 3000, filespace: 1200, matnoire: 1500, coeuretoile: 80 } }, unlocks: 'Rang 125 du savoir (la grande route), et des trous de ver deux fois plus larges' },
    { title: 'Le congrès', story: 'Quatre peuples sur cinq suffisent, dit la règle, que personne n\'a écrite. Va les voir, donne-leur ce qu\'ils aiment, et rapporte un pacte de chacun. Les derniers, tout au bout, sont ceux qui frappaient.',
      deliver: { pacte: 4, matnoire: 3000 }, unlocks: 'L\'âge de l\'Impossible' },
  ],
  done: 'Ils sont tous assis autour du feu sacré, chacun à sa façon. Les Premiers regardent longtemps les flammes, puis disent : « Il est jeune, celui-ci. Le nôtre s\'est éteint. Voulez-vous savoir comment ? » Et ils parlent du temps.',
}, {
  id: 'impossible', age: 'Âge de l\'Impossible', name: 'La Forge du temps',
  stages: [
    { title: 'Le sable remonte', story: 'Les Premiers ont laissé un sablier sur la table. Le clan l\'a retourné ; rien n\'est tombé. Il l\'a retourné encore, et l\'enfant du premier jour est entré en demandant s\'il restait des baies.',
      deliver: { instant: 40, filespace: 800 }, unlocks: 'Rang 131 du savoir (matière programmable, cœur immobile)' },
    { title: 'Ce qui n\'existe pas encore', story: 'Ouvre ⏳ et dépense tes instants : toute la vallée vivra plus vite. Et si une pièce manque, demande à la matière programmable de faire semblant. Elle fait très bien semblant.',
      deliver: { matprog: 20000, paradoxe: 60 }, unlocks: 'Rang 132 du savoir (Germe d\'usine, Forge perpétuelle), chantier de la Forge du temps' },
    { title: 'Bâtir la Forge du temps', story: 'La Grande Forge battait le bronze. Celle-ci bat les heures, avec le même marteau : on l\'a retrouvé dans la cendre, exactement où il sera posé demain. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'forgetemps', need: { beton: 50000, neutronium: 2500, matprog: 16000, instant: 300, paradoxe: 120 } }, unlocks: 'Rang 133 du savoir (hier, aujourd\'hui), la vitesse × 10, et des instants deux fois plus longs' },
    { title: 'Garder une braise', story: 'Les Premiers l\'avaient dit : tout feu s\'éteint. Mais le clan a maintenant une forge qui bat les heures. Il prélève sur le foyer sacré la plus petite des braises, et l\'enferme dans de l\'éternité, pour plus tard. Pour ailleurs.',
      deliver: { eternite: 60, instant: 300, pacte: 1 }, unlocks: 'La Genèse' },
  ],
  done: 'Dans la main de l\'enfant, une braise qui ne refroidit pas. « On en fait quoi ? » Personne ne répond. Tout le monde regarde le ciel, à l\'endroit où il n\'y a rien.',
}, {
  id: 'genese', age: 'La Genèse', name: 'Le Nouveau Feu',
  stages: [
    { title: 'Écrire les lois', story: 'Avant d\'allumer, il faut décider : est-ce que les choses tombent ? Est-ce que le matin revient ? Le clan en parle pendant trois jours. L\'enfant propose que les baies repoussent. Adopté à l\'unanimité.',
      deliver: { loi: 20, livre: 3000 }, unlocks: 'Rang 139 du savoir (les étincelles)' },
    { title: 'Souffler sur une étincelle', story: 'Tout le monde sait faire du feu : du bois sec, de la patience, et quelqu\'un à côté. Pour celui-ci, le bois est le même.',
      deliver: { etincelle: 200, bois: 50000 }, unlocks: 'Rang 140 du savoir (les braises, la première aurore), chantier du Nouveau Feu' },
    { title: 'Bâtir le Nouveau Feu', story: 'Dix-neuf pierres en rond, une par âge, et au milieu une place vide. C\'est le premier plan du clan, celui du premier soir. On n\'a rien trouvé de mieux depuis. Sur 7 × 7 cases. Pose le chantier (catégorie Clan) et remplis-le PAR DES SENTIERS.',
      site: { building: 'nouveaufeu', need: { pierre: 100000, bois: 80000, loi: 30, etincelle: 200, braise: 12 } }, unlocks: 'Rang 141 du savoir (le Foyer, les échos)' },
    { title: 'Laisser partir', story: 'Il reste à poser la braise, et à reculer d\'un pas. Quelqu\'un doit rester pour garder le feu ici ; quelqu\'un doit partir pour l\'allumer là-bas. Vous faites les deux.',
      deliver: { braise: 19 }, unlocks: 'D\'autres univers (bouton 🔥) : un monde neuf, des lois choisies, et tout ce que tu as bâti ici reste ici' },
  ],
  done: 'Quelque part où il n\'y avait rien, il fait un peu moins noir. Un clan vient de s\'installer. Il y a des baies, du bois, des pierres. Quelqu\'un ramasse deux silex.',
}];

// ------------------------------------------------------------------------------------------------ savoir du clan
/**
 * Arbre du savoir, en rangs : chaque rang s'ouvre avec une étape du grand projet, et chaque découverte en demande
 * d'autres avant elle. Pas d'attente : comme dans Mindustry, une découverte se paie en ressources, qu'on lui apporte
 * en plusieurs fois (bouton « Apporter »), et le surplus qui ne rentre plus dans les réserves du camp va tout seul
 * à la découverte choisie (même hors ligne). Les coûts dépassent donc la place des réserves.
 */
export type Mult = 'extract' | 'path' | 'craft' | 'research';
export type TechId = 'chemins' | 'silex' | 'familles' | 'reserves' | 'ponts' | 'tri' | 'glaise' | 'fibres' | 'hache'
  | 'battu' | 'four' | 'grenier' | 'pic' | 'familles2' | 'paniers' | 'maitre' | 'grenier2' | 'rondins' | 'familles3'
  | 'mines' | 'charbon' | 'fonte' | 'routes' | 'forge' | 'etais' | 'soufflets' | 'familles4'
  | 'chantier1' | 'chantier2' | 'chariots' | 'rouleaux'
  | 'fourneau' | 'scie' | 'moellons' | 'etriers' | 'affinage' | 'chaussees' | 'charpente' | 'chantier3' | 'taillanderie' | 'clous'
  | 'pontspierre' | 'maisonspierre' | 'cartes' | 'hautfourneau' | 'chariots2' | 'conserves' | 'corderie' | 'charron'
  | 'irrigation' | 'puits' | 'chaux' | 'char' | 'meunerie' | 'briques' | 'aqueducs' | 'chantier4' | 'boulangerie' | 'mortier' | 'voies' | 'fontaines'
  | 'insulae' | 'annone' | 'chariots3'
  | 'moulins' | 'engrenages' | 'minoterie' | 'scieries' | 'acier' | 'verre' | 'sculpture' | 'vitraux' | 'cloches' | 'colombages' | 'chantier5' | 'assolement'
  | 'prospection' | 'tourbe' | 'caravanes'
  | 'chaudieres' | 'coke' | 'laminoir' | 'convertisseur' | 'minesvap' | 'pistons' | 'rails' | 'immeubles' | 'chantier7' | 'machines' | 'vapeurs2' | 'trains' | 'tunnels' | 'compound'
  | 'geologues' | 'derricks' | 'raffinage' | 'oleoducs' | 'petrochimie' | 'moteurs' | 'asphaltes' | 'craquage' | 'automobile' | 'diesel' | 'foreuses' | 'tours' | 'aerodromes' | 'chantier8' | 'autocars'
  | 'electricite' | 'cablage' | 'bauxite' | 'ampoules' | 'turbines' | 'moteursel' | 'accus' | 'arcs' | 'usines' | 'tapis' | 'tramways' | 'gratteciels' | 'tesla' | 'chantier9' | 'telegraphe'
  | 'radio' | 'betons' | 'enrichissement' | 'semicond' | 'fission' | 'retraitement' | 'robots' | 'magnetique' | 'trainatome' | 'cites' | 'serres' | 'surgen' | 'chantier10' | 'television' | 'jetpack'
  | 'dragues' | 'souterrains' | 'scievap' | 'expeditions' | 'excavatrices' | 'metros'
  | 'fourstunnel' | 'rotatives' | 'fourselec'
  | 'telluriques' | 'cristaux' | 'alchimie' | 'orichalques' | 'runes' | 'elixirs' | 'magie1' | 'portails' | 'rivieres' | 'golems' | 'mages' | 'resonance' | 'magie2' | 'magie3' | 'dragon' | 'chantier11' | 'benediction'
  | 'optronique' | 'puces' | 'logique' | 'informatique' | 'solaire' | 'drones' | 'realite' | 'ordinateurs' | 'fabnums' | 'volrapide' | 'connectees' | 'reseau' | 'ia' | 'autochoix' | 'grappes' | 'essaim' | 'chantier12'
  | 'nanotubes' | 'ossature' | 'cryogenie' | 'holos' | 'lasers' | 'fusion' | 'vactubes' | 'megablocs' | 'fermes' | 'hauteur' | 'exosquelette' | 'androides' | 'sansfin' | 'immersion' | 'chantier13'
  | 'ergols' | 'fusees' | 'apesanteur' | 'cristauxp' | 'miroirs' | 'tournuages' | 'satellites' | 'cargos' | 'chantier14' | 'vuedenhaut'
  | 'navires' | 'cendre' | 'givre' | 'foudremonde' | 'foudrecage' | 'helium' | 'verdance' | 'biodomes' | 'semences' | 'flotte' | 'selve' | 'ambres' | 'tempsambre' | 'chantier15' | 'exil' | 'boussole'
  | 'galeries' | 'chevalements' | 'laiton' | 'papier' | 'ressorts' | 'horlogerie' | 'imprimerie' | 'optique' | 'lunettes' | 'hotels' | 'cartes2' | 'chantier6' | 'caravanes2'
  | 'pas1' | 'regard1' | 'radeau' | 'pas2' | 'cheval' | 'pirogue' | 'regard2' | 'voile' | 'ballon' | 'avion' | 'vaisseau'
  | 'voiles' | 'canons' | 'phares' | 'collision' | 'neutron' | 'astres' | 'grandvaisseau' | 'coeurs' | 'salve' | 'chantier16' | 'aurore'
  | 'clefs' | 'filaments' | 'puitsnuit' | 'citesmonde' | 'devoreuses' | 'comete' | 'granderoute' | 'chantier17' | 'concorde'
  | 'sabliers' | 'matiere' | 'immobile' | 'boucles' | 'germes' | 'eternels' | 'hier' | 'toujours' | 'chantier18' | 'memoiredusable'
  | 'lois' | 'etincelles' | 'trace' | 'souffle' | 'veines19' | 'foyers' | 'echos';
export type Branch = 'transport' | 'recolte' | 'ateliers' | 'clan' | 'chef';
/** Ce qu'une découverte apporte au chef : vitesse (+%), vue (+cases), eau profonde, cheval. */
export interface HeroBonus { speed?: number; sight?: number; deepWater?: number; horse?: boolean; balloon?: boolean; plane?: boolean; dragon?: boolean; shuttle?: boolean }
export interface TechDef {
  id: TechId; name: string; desc: string; branch: Branch; rank: number; cost: Cost; req: TechId[]; hero?: HeroBonus; birth?: number; eat?: number;
  /** Bâtisseurs : travail plus rapide (+%), portée depuis le camp (+cases), marche plus rapide (+%). */
  build?: number; range?: number; walk?: number;
}
export const TECHS: TechDef[] = [
  // --- préhistoire (rangs 1 à 5)
  { id: 'chemins', name: 'Partage des chemins', desc: 'Débloque le Carrefour et le Croisement.', branch: 'transport', rank: 1, cost: { bois: 80, pierre: 80 }, req: [] },
  { id: 'silex', name: 'Tailler le silex', desc: 'Débloque l\'Atelier de taille (outils).', branch: 'ateliers', rank: 1, cost: { bois: 100, pierre: 100 }, req: [] },
  { id: 'familles', name: 'Familles nombreuses', desc: 'Les naissances sont deux fois plus fréquentes.', branch: 'clan', rank: 1, cost: { bois: 120, baies: 80 }, req: [], birth: 1 },
  { id: 'pas1', name: 'Pas sûrs', desc: 'Ton chef marche 25 % plus vite.', branch: 'chef', rank: 1, cost: { baies: 60, bois: 40 }, req: [], hero: { speed: 0.25 } },
  { id: 'rouleaux', name: 'Rondins et leviers', desc: 'On sait faire rouler les grandes pierres : les chantiers des grands projets (et ce qu\'ils deviennent) peuvent être déplacés, sans rien perdre.', branch: 'clan', rank: 2, cost: { bois: 300, pierre: 200 }, req: ['familles'] },
  { id: 'chantier1', name: 'Échafaudages', desc: 'Les bâtisseurs travaillent 30 % plus vite.', branch: 'clan', rank: 2, cost: { bois: 400, outil: 30 }, req: ['familles'], build: 0.3 },
  { id: 'reserves', name: 'Les réserves', desc: 'Débloque la Réserve (stock tampon).', branch: 'transport', rank: 2, cost: { bois: 300, pierre: 200 }, req: ['chemins'] },
  { id: 'ponts', name: 'Passerelles', desc: 'Débloque la Passerelle : un passage par-dessus les autres chemins.', branch: 'transport', rank: 2, cost: { bois: 350, pierre: 200 }, req: ['chemins'] },
  { id: 'tri', name: 'Le tri', desc: 'Débloque le Trieur : une ressource tout droit, le reste sur les côtés.', branch: 'transport', rank: 2, cost: { bois: 300, pierre: 300 }, req: ['chemins'] },
  { id: 'hache', name: 'Haches de silex', desc: 'Débloque le Camp de bûcherons.', branch: 'recolte', rank: 2, cost: { bois: 400, outil: 40 }, req: ['silex'] },
  { id: 'glaise', name: 'La glaise des berges', desc: 'Débloque la Glaisière.', branch: 'ateliers', rank: 2, cost: { bois: 250, pierre: 200 }, req: ['silex'] },
  { id: 'fibres', name: 'Tresser les fibres', desc: 'Débloque le Tresseur (corde).', branch: 'ateliers', rank: 2, cost: { bois: 300, outil: 30, fibres: 100 }, req: ['silex'] },
  { id: 'regard1', name: 'Regard perçant', desc: 'Ton chef voit 2 cases plus loin.', branch: 'chef', rank: 2, cost: { baies: 200, outil: 15 }, req: ['pas1'], hero: { sight: 2 } },
  { id: 'battu', name: 'Sentier battu', desc: 'Débloque le Sentier battu, presque deux fois plus rapide.', branch: 'transport', rank: 3, cost: { pierre: 1200, outil: 80 }, req: ['reserves'] },
  { id: 'pic', name: 'Pics et leviers', desc: 'Débloque la Grande carrière.', branch: 'recolte', rank: 3, cost: { bois: 900, outil: 150 }, req: ['hache'] },
  { id: 'four', name: 'Cuire l\'argile', desc: 'Débloque le Four à poterie.', branch: 'ateliers', rank: 3, cost: { pierre: 700, argile: 250, outil: 60 }, req: ['glaise'] },
  { id: 'grenier', name: 'Greniers', desc: 'Débloque le Grenier : plus de place dans les réserves du camp.', branch: 'clan', rank: 3, cost: { bois: 700, pierre: 400 }, req: ['familles'] },
  { id: 'familles2', name: 'Maisons longues', desc: 'Débloque la Maison longue (8 villageois).', branch: 'clan', rank: 3, cost: { bois: 800, baies: 500, outil: 60 }, req: ['familles'] },
  { id: 'radeau', name: 'Le radeau', desc: 'Ton chef traverse l\'eau profonde sur un radeau (lentement).', branch: 'chef', rank: 3, cost: { bois: 600, corde: 60 }, req: ['regard1'], hero: { deepWater: 0.45 } },
  { id: 'pas2', name: 'Marcheur infatigable', desc: 'Ton chef marche encore 25 % plus vite.', branch: 'chef', rank: 3, cost: { baies: 400, corde: 40 }, req: ['pas1'], hero: { speed: 0.25 } },
  { id: 'paniers', name: 'Paniers tressés', desc: 'Débloque le Grand abri de cueillette.', branch: 'recolte', rank: 4, cost: { bois: 1500, corde: 250 }, req: ['pic', 'fibres'] },
  { id: 'maitre', name: 'Maîtres tailleurs', desc: 'Débloque l\'Atelier du maître tailleur.', branch: 'ateliers', rank: 4, cost: { outil: 600, corde: 150, poterie: 60 }, req: ['four'] },
  { id: 'grenier2', name: 'Greniers sur pilotis', desc: 'Débloque le Grand grenier.', branch: 'clan', rank: 4, cost: { bois: 2000, pierre: 1200, corde: 200 }, req: ['grenier'] },
  { id: 'rondins', name: 'Chemins de rondins', desc: 'Débloque le Chemin de rondins, le plus rapide de l\'âge.', branch: 'transport', rank: 5, cost: { bois: 3500, pierre: 2000, corde: 400 }, req: ['battu', 'paniers'] },
  { id: 'familles3', name: 'Conserver les vivres', desc: 'Pots et fumage : chaque villageois mange 30 % de moins.', eat: 0.3, branch: 'clan', rank: 5, cost: { bois: 2500, baies: 2000, poterie: 250 }, req: ['familles2', 'grenier2'] },
  // --- âge du bronze (rangs 6 à 9)
  { id: 'mines', name: 'Creuser la montagne', desc: 'Débloque la Mine (cuivre et étain).', branch: 'recolte', rank: 6, cost: { outil: 400, bois: 2000, corde: 200 }, req: ['pic'] },
  { id: 'charbon', name: 'La meule à charbon', desc: 'Débloque la Charbonnière (charbon de bois).', branch: 'ateliers', rank: 6, cost: { bois: 2500, argile: 400 }, req: ['four'] },
  { id: 'cheval', name: 'Dompter le cheval', desc: 'Ton chef part à cheval : bien plus rapide.', branch: 'chef', rank: 6, cost: { baies: 1500, corde: 300, bois: 1000 }, req: ['pas2'], hero: { horse: true } },
  { id: 'chantier2', name: 'Treuils et poulies', desc: 'Les bâtisseurs travaillent encore 40 % plus vite (les machines de bronze sont longues à monter).', branch: 'clan', rank: 7, cost: { bois: 2500, corde: 500, bronze: 60 }, req: ['chantier1'], build: 0.4 },
  { id: 'chariots', name: 'Chariots à bras', desc: 'Les bâtisseurs vont 25 cases plus loin de chez eux et marchent 50 % plus vite.', branch: 'clan', rank: 8, cost: { bois: 3000, bronze: 120, corde: 300 }, req: ['chantier2'], range: 25, walk: 0.5 },
  { id: 'fonte', name: 'La fonte du bronze', desc: 'Débloque la Fonderie (lingots de bronze).', branch: 'ateliers', rank: 7, cost: { cuivre: 400, etain: 150, charbon: 200, poterie: 100 }, req: ['mines', 'charbon'] },
  { id: 'routes', name: 'Routes dallées', desc: 'Débloque la Route dallée (4 cases/s).', branch: 'transport', rank: 7, cost: { pierre: 5000, outil: 500 }, req: ['rondins'] },
  { id: 'pirogue', name: 'La pirogue', desc: 'Sur l\'eau profonde, ton chef va presque aussi vite qu\'à terre.', branch: 'chef', rank: 7, cost: { bois: 2500, outil: 300 }, req: ['radeau'], hero: { deepWater: 0.4 } },
  { id: 'forge', name: 'Le marteau et l\'enclume', desc: 'Débloque la Forge (outils de bronze).', branch: 'ateliers', rank: 8, cost: { bronze: 300, pierre: 3000 }, req: ['fonte'] },
  { id: 'galeries', name: 'Les galeries', desc: 'Débloque la Mine à galeries : les outils de fer attaquent les veines dures (houille, et le fer bien plus vite).', branch: 'recolte', rank: 13, cost: { barre: 500, outilf: 200, planche: 2000 }, req: ['etais', 'taillanderie'] },
  { id: 'chevalements', name: 'Les puits de mine', desc: 'Débloque le Puits à treuil : la force des moulins remonte le minerai du fond. Lui seul creuse vite le zinc.', branch: 'recolte', rank: 29, cost: { planche: 5000, barre: 2000, corde: 2500 }, req: ['galeries', 'engrenages'] },
  { id: 'etais', name: 'Galeries étayées', desc: 'Débloque la Mine étayée.', branch: 'recolte', rank: 8, cost: { bronze: 250, bois: 5000 }, req: ['mines', 'fonte'] },
  { id: 'regard2', name: 'Le regard du cavalier', desc: 'Ton chef voit encore 3 cases plus loin.', branch: 'chef', rank: 8, cost: { bronze: 100, baies: 3000 }, req: ['cheval', 'regard1'], hero: { sight: 3 } },
  { id: 'soufflets', name: 'Soufflets de peau', desc: 'Débloque la Grande fonderie.', branch: 'ateliers', rank: 9, cost: { outilb: 300, corde: 600, bronze: 500 }, req: ['forge'] },
  { id: 'familles4', name: 'Maisons de maître', desc: 'Débloque la Maison de maître (14 villageois).', branch: 'clan', rank: 9, cost: { baies: 5000, poterie: 600, outilb: 150 }, req: ['familles3'] },
  // --- âge du fer (rangs 10 à 13)
  { id: 'fourneau', name: 'Le bas fourneau', desc: 'Débloque le Bas fourneau : le minerai de fer devient une loupe. Il faut le garder chaud.', branch: 'ateliers', rank: 10, cost: { outilb: 400, charbon: 1500, argile: 1000 }, req: ['forge'] },
  { id: 'scie', name: 'La scie de long', desc: 'Débloque la Scierie (planches).', branch: 'recolte', rank: 10, cost: { outilb: 300, bois: 6000 }, req: ['forge'] },
  { id: 'moellons', name: 'Tailler la pierre', desc: 'Débloque la Taille de pierre (moellons).', branch: 'recolte', rank: 10, cost: { outilb: 250, pierre: 7000 }, req: ['etais'] },
  { id: 'etriers', name: 'Les étriers', desc: 'Bien calé sur sa monture, ton chef va 30 % plus vite.', branch: 'chef', rank: 10, cost: { bronze: 400, corde: 1000 }, req: ['cheval'], hero: { speed: 0.3 } },
  { id: 'affinage', name: 'L\'affinage', desc: 'Débloque la Forge d\'affinage (barres de fer).', branch: 'ateliers', rank: 11, cost: { loupe: 200, charbon: 2000 }, req: ['fourneau'] },
  { id: 'chaussees', name: 'Chaussées pavées', desc: 'Débloque la Chaussée pavée (5,5 cases/s).', branch: 'transport', rank: 11, cost: { moellon: 1000, outilb: 400 }, req: ['routes', 'moellons'] },
  { id: 'charpente', name: 'La charpente', desc: 'Débloque l\'Entrepôt (+2 000 de place).', branch: 'clan', rank: 11, cost: { planche: 1000, moellon: 500 }, req: ['grenier2', 'scie'] },
  { id: 'chantier3', name: 'Grues à roue', desc: 'Les bâtisseurs travaillent encore 50 % plus vite : les bâtiments du fer sont longs à monter.', branch: 'clan', rank: 11, cost: { planche: 800, corde: 1500, bronze: 300 }, req: ['chariots'], build: 0.5 },
  { id: 'corderie', name: 'La corderie', desc: 'Débloque la Corderie : une allée de 4 cases qui fait la corde à toute vitesse.', branch: 'ateliers', rank: 11, cost: { planche: 500, corde: 800, fibres: 1500 }, req: ['fibres', 'scie'] },
  { id: 'charron', name: 'Le charron', desc: 'Débloque la Charronnerie (roues cerclées), en L, avec une recette à 4 matières.', branch: 'ateliers', rank: 12, cost: { barre: 250, planche: 700, corde: 400 }, req: ['affinage'] },
  { id: 'taillanderie', name: 'Les taillandiers', desc: 'Débloque la Taillanderie (outils de fer).', branch: 'ateliers', rank: 12, cost: { barre: 300, planche: 600 }, req: ['affinage'] },
  { id: 'clous', name: 'Le cloutier', desc: 'Débloque la Clouterie (clous).', branch: 'ateliers', rank: 12, cost: { barre: 250, moellon: 400 }, req: ['affinage'] },
  { id: 'pontspierre', name: 'Ponts de pierre', desc: 'Débloque le Pont de pierre (jusqu\'à 8 cases).', branch: 'transport', rank: 12, cost: { moellon: 1800, barre: 200 }, req: ['ponts', 'chaussees'] },
  { id: 'maisonspierre', name: 'Maisons de pierre', desc: 'Débloque la Maison de pierre (24 villageois).', branch: 'clan', rank: 12, cost: { moellon: 1200, planche: 900, baies: 8000 }, req: ['familles4', 'charpente'] },
  { id: 'cartes', name: 'Les cartographes', desc: 'Ton chef lit les cartes : il voit 3 cases plus loin.', branch: 'chef', rank: 12, cost: { planche: 600, poterie: 1000 }, req: ['regard2'], hero: { sight: 3 } },
  { id: 'hautfourneau', name: 'Le haut fourneau', desc: 'Débloque le Haut fourneau : trois fois plus de loupes, mais long à chauffer.', branch: 'ateliers', rank: 13, cost: { barre: 900, moellon: 2000, outilf: 200 }, req: ['affinage', 'taillanderie'] },
  { id: 'caravanes', name: 'Les caravanes', desc: 'Débloque le Comptoir : un avant-poste dont les caravanes ramènent au camp tout ce qu\'on y apporte, même de très loin.', branch: 'transport', rank: 12, cost: { barre: 200, planche: 600, corde: 300 }, req: ['charron'] },
  // --- Renaissance (rangs 34 à 37)
  { id: 'laiton', name: 'Le laiton', desc: 'Débloque la Fonderie de laiton (cuivre + zinc). Les veines de zinc se trouvent dans les montagnes des steppes, et se creusent à la mine dès la Renaissance.', branch: 'ateliers', rank: 34, cost: { acier: 800, brique: 4000, verre: 500 }, req: ['acier'] },
  { id: 'papier', name: 'Le moulin à papier', desc: 'Débloque le Moulin à papier (force et eau).', branch: 'ateliers', rank: 34, cost: { planche: 6000, farine: 3000 }, req: ['minoterie'] },
  { id: 'ressorts', name: 'Les ressorts', desc: 'Débloque la Tréfilerie (ressorts) et le Grand ressort, qui garde la force des moulins pour quand le vent tombe.', branch: 'recolte', rank: 34, cost: { acier: 1200, planche: 4000 }, req: ['acier', 'engrenages'] },
  { id: 'horlogerie', name: 'Les horlogers', desc: 'Débloque le Tour à rouages et l\'Horlogerie.', branch: 'ateliers', rank: 35, cost: { laiton: 1500, ressort: 800, verre: 600 }, req: ['laiton', 'ressorts'] },
  { id: 'imprimerie', name: 'L\'imprimerie', desc: 'Débloque l\'Imprimerie : les livres font avancer le savoir.', branch: 'ateliers', rank: 35, cost: { papier: 3000, laiton: 600 }, req: ['papier'] },
  { id: 'optique', name: 'L\'optique', desc: 'Débloque l\'Atelier d\'optique (lentilles).', branch: 'ateliers', rank: 35, cost: { verre: 3000, laiton: 800 }, req: ['verre', 'laiton'] },
  { id: 'lunettes', name: 'Les lunettes', desc: 'Débloque le Lunetier.', branch: 'ateliers', rank: 36, cost: { lentille: 600, rouage: 1200, livre: 200 }, req: ['optique', 'horlogerie'] },
  { id: 'hotels', name: 'Les hôtels particuliers', desc: 'Débloque l\'Hôtel particulier (80 villageois).', branch: 'clan', rank: 36, cost: { taille: 3000, brique: 8000, laiton: 1000 }, req: ['colombages'] },
  { id: 'cartes2', name: 'Les grandes cartes', desc: 'Les livres de cartes : ton chef voit 3 cases plus loin et va 15 % plus vite.', branch: 'chef', rank: 36, cost: { livre: 400, papier: 2000 }, req: ['voile'], hero: { sight: 3, speed: 0.15 } },
  { id: 'chantier6', name: 'Les architectes', desc: 'Plans imprimés et grues à ressort : les bâtisseurs travaillent encore 50 % plus vite et vont 30 cases plus loin.', branch: 'clan', rank: 37, cost: { livre: 800, horloge: 100, taille: 2000 }, req: ['chantier5', 'imprimerie'], build: 0.5, range: 30 },
  { id: 'caravanes2', name: 'Les académies', desc: 'Écoles et académies : les naissances sont 50 % plus fréquentes et chacun mange 20 % de moins.', branch: 'clan', rank: 37, cost: { livre: 1000, pain: 6000, laiton: 800 }, req: ['hotels'], birth: 0.5, eat: 0.2 },
  { id: 'chariots2', name: 'Charrettes ferrées', desc: 'Roues cerclées de fer : les bâtisseurs vont 30 cases plus loin et marchent 50 % plus vite.', branch: 'clan', rank: 13, cost: { barre: 500, planche: 1200, clous: 600, roue: 150 }, req: ['chantier3', 'charron'], range: 30, walk: 0.5 },
  { id: 'conserves', name: 'Saloirs et fumoirs', desc: 'Le sel et la fumée gardent les vivres : chaque villageois mange encore 25 % de moins.', branch: 'clan', rank: 13, cost: { poterie: 2000, planche: 800, baies: 10000 }, req: ['maisonspierre'], eat: 0.25 },
  // --- âge des empires (rangs 18 à 21)
  { id: 'irrigation', name: 'L\'irrigation', desc: 'Débloque la Noria, le Canal et le Champ irrigué : l\'eau coule dans des réseaux.', branch: 'recolte', rank: 18, cost: { planche: 2000, barre: 400, roue: 80 }, req: ['scie', 'charron'] },
  { id: 'puits', name: 'Les puits', desc: 'Débloque le Puits : de l\'eau partout, même loin de la rivière.', branch: 'recolte', rank: 18, cost: { moellon: 1500, corde: 1500 }, req: ['moellons'] },
  { id: 'chaux', name: 'La chaux', desc: 'Débloque le Four à chaux.', branch: 'ateliers', rank: 18, cost: { moellon: 1500, charbon: 3000, argile: 1500 }, req: ['fourneau'] },
  { id: 'char', name: 'Le char', desc: 'Ton chef mène un char léger : 30 % plus vite.', branch: 'chef', rank: 18, cost: { roue: 60, planche: 800, bronze: 600 }, req: ['etriers'], hero: { speed: 0.3 } },
  { id: 'meunerie', name: 'La meule', desc: 'Débloque la Meule à grain (farine).', branch: 'ateliers', rank: 19, cost: { ble: 1500, pierre: 6000 }, req: ['irrigation'] },
  { id: 'briques', name: 'Les briques', desc: 'Débloque la Briqueterie, en ligne sur 3 cases.', branch: 'ateliers', rank: 19, cost: { argile: 4000, planche: 1000, chaux: 300 }, req: ['chaux', 'irrigation'] },
  { id: 'aqueducs', name: 'Les aqueducs', desc: 'Débloque la Pile d\'aqueduc : l\'eau passe par-dessus tout, jusqu\'à 6 cases.', branch: 'transport', rank: 19, cost: { moellon: 3000, chaux: 500, barre: 400 }, req: ['irrigation', 'pontspierre'] },
  { id: 'chantier4', name: 'Les ingénieurs', desc: 'Les bâtisseurs travaillent encore 50 % plus vite.', branch: 'clan', rank: 19, cost: { planche: 2000, roue: 150, chaux: 400 }, req: ['chantier3'], build: 0.5 },
  { id: 'boulangerie', name: 'Le pain', desc: 'Débloque la Boulangerie : un pain vaut trois repas.', branch: 'ateliers', rank: 20, cost: { farine: 1500, brique: 800 }, req: ['meunerie', 'briques'] },
  { id: 'mortier', name: 'Le mortier', desc: 'Débloque la Fosse à mortier, en T.', branch: 'ateliers', rank: 20, cost: { chaux: 1200, brique: 1000 }, req: ['briques'] },
  { id: 'voies', name: 'Les voies dallées', desc: 'Débloque la Voie dallée (7,5 cases/s).', branch: 'transport', rank: 20, cost: { moellon: 4000, chaux: 800 }, req: ['chaussees', 'chaux'] },
  { id: 'fontaines', name: 'Les fontaines', desc: 'Débloque la Fontaine publique, en croix.', branch: 'clan', rank: 20, cost: { brique: 1200, moellon: 2000, ble: 2000 }, req: ['aqueducs'] },
  { id: 'insulae', name: 'Les insulae', desc: 'Débloque l\'Insula (40 villageois).', branch: 'clan', rank: 21, cost: { brique: 3000, mortier: 1500, pain: 1000 }, req: ['maisonspierre', 'mortier'] },
  { id: 'annone', name: 'L\'annone', desc: 'Des greniers publics distribuent les vivres : chaque villageois mange encore 20 % de moins.', branch: 'clan', rank: 21, cost: { pain: 2000, brique: 1500 }, req: ['boulangerie', 'conserves'], eat: 0.2 },
  { id: 'chariots3', name: 'Les relais de poste', desc: 'Les bâtisseurs vont 35 cases plus loin et marchent 50 % plus vite.', branch: 'clan', rank: 21, cost: { roue: 400, pain: 800, mortier: 600 }, req: ['chariots2', 'voies'], range: 35, walk: 0.5 },
  // --- Moyen Âge (rangs 26 à 29)
  { id: 'moulins', name: 'Les moulins', desc: 'Débloque le Moulin à vent et le Moulin à eau : la force des éléments.', branch: 'recolte', rank: 26, cost: { planche: 4000, barre: 800, corde: 2000 }, req: ['irrigation'] },
  { id: 'engrenages', name: 'Engrenages et arbres', desc: 'Débloque l\'Arbre de transmission : la force voyage de case en case.', branch: 'transport', rank: 26, cost: { planche: 3000, barre: 1000 }, req: ['charron'] },
  { id: 'minoterie', name: 'Le moulin à farine', desc: 'Débloque le Moulin à farine (sur une meule).', branch: 'ateliers', rank: 26, cost: { ble: 4000, moellon: 2000 }, req: ['meunerie'] },
  { id: 'verre', name: 'Le verre', desc: 'Débloque la Verrerie.', branch: 'ateliers', rank: 26, cost: { chaux: 2000, brique: 2000, charbon: 4000 }, req: ['chaux'] },
  { id: 'scieries', name: 'Les scieries à force', desc: 'Débloque la Scierie à force (sur une scierie).', branch: 'ateliers', rank: 27, cost: { planche: 5000, barre: 1000 }, req: ['scie', 'engrenages'] },
  { id: 'acier', name: 'L\'acier', desc: 'Débloque le Martinet : le fer devient acier.', branch: 'ateliers', rank: 27, cost: { barre: 3000, charbon: 6000 }, req: ['affinage', 'engrenages'] },
  { id: 'sculpture', name: 'Les tailleurs de pierre', desc: 'Débloque la Loge des tailleurs, en U.', branch: 'ateliers', rank: 27, cost: { moellon: 6000, outilf: 800 }, req: ['moellons', 'engrenages'] },
  { id: 'voile', name: 'La voile', desc: 'Un bateau à voile pour ton chef : bien plus rapide sur l\'eau, et plus vite partout (+20 %).', branch: 'chef', rank: 27, cost: { planche: 2500, corde: 3000, verre: 100 }, req: ['pirogue', 'char'], hero: { deepWater: 0.35, speed: 0.2 } },
  { id: 'vitraux', name: 'Les vitraux', desc: 'Débloque l\'Atelier des vitraux.', branch: 'ateliers', rank: 27, cost: { verre: 1200, barre: 800 }, req: ['verre'] },
  { id: 'cloches', name: 'Les fondeurs de cloches', desc: 'Débloque la Fonderie de cloches.', branch: 'ateliers', rank: 28, cost: { bronze: 3000, acier: 300, brique: 2000 }, req: ['acier'] },
  { id: 'colombages', name: 'Les colombages', desc: 'Débloque la Maison à colombages (60 villageois).', branch: 'clan', rank: 28, cost: { planche: 6000, clous: 3000, pain: 3000 }, req: ['insulae'] },
  { id: 'chantier5', name: 'Les compagnons', desc: 'Les bâtisseurs travaillent encore 50 % plus vite.', branch: 'clan', rank: 28, cost: { acier: 400, planche: 4000, pain: 2000 }, req: ['chantier4'], build: 0.5 },
  { id: 'prospection', name: 'Les prospecteurs', desc: 'Des prospecteurs fouillent les montagnes : ils y trouvent des veines de HOUILLE (du charbon de terre, en noir sur la roche), cachées jusque-là. La houille est très dure : il faut la Mine à galeries (ou mieux) pour la creuser à bon rythme.', branch: 'recolte', rank: 26, cost: { outilf: 600, planche: 2000, pain: 1500 }, req: ['mines'] },
  { id: 'tourbe', name: 'Les tourbières', desc: 'Débloque la Tourbière : dans les Marais, la tourbe séchée brûle comme du charbon.', branch: 'recolte', rank: 27, cost: { planche: 2500, outilf: 400 }, req: ['prospection'] },
  { id: 'assolement', name: 'L\'assolement', desc: 'On fait tourner les cultures : chaque villageois mange encore 20 % de moins.', branch: 'clan', rank: 29, cost: { ble: 8000, farine: 4000, acier: 200 }, req: ['annone', 'minoterie'], eat: 0.2 },
  // --- âges à venir (visibles en « ? » : de quoi rêver)
  { id: 'ballon', name: 'Le ballon', desc: 'Un ballon à air chaud pour ton chef : il survole les montagnes, les lacs et la mer (mais pas les cols fermés), voit 4 cases plus loin. Le bouton de monture passe à pied, à cheval ou en ballon.', branch: 'chef', rank: 44, cost: { tole: 200, corde: 4000, charbon: 3000 }, req: ['voile'], hero: { sight: 4, balloon: true } },
  // --- âge de la vapeur (rangs 42 à 45)
  { id: 'chaudieres', name: 'Les chaudières', desc: 'Débloque la Chaudière et le Tuyau : la pression de la vapeur fait tourner les machines.', branch: 'ateliers', rank: 42, cost: { acier: 1500, brique: 5000, charbon: 4000 }, req: ['acier'] },
  { id: 'coke', name: 'Le coke', desc: 'Débloque la Cokerie : la houille cuite brûle bien plus longtemps.', branch: 'ateliers', rank: 42, cost: { charbon: 6000, brique: 3000 }, req: ['prospection'] },
  { id: 'laminoir', name: 'Le laminoir', desc: 'Débloque le Laminoir (tôle) et la Riveterie (rivets).', branch: 'ateliers', rank: 43, cost: { acier: 3000, coke: 1500 }, req: ['chaudieres'] },
  { id: 'convertisseur', name: 'Le convertisseur', desc: 'Débloque le Convertisseur : l\'acier en masse, avec du fer et du coke.', branch: 'ateliers', rank: 43, cost: { acier: 2500, coke: 2000, brique: 4000 }, req: ['chaudieres', 'coke'] },
  { id: 'minesvap', name: 'Les mines à vapeur', desc: 'Débloque la Mine à vapeur : la pompe vide le fond, toutes les veines se creusent plus vite.', branch: 'recolte', rank: 43, cost: { acier: 2000, coke: 1500, brique: 3000 }, req: ['chevalements', 'chaudieres'] },
  { id: 'pistons', name: 'Les pistons', desc: 'Débloque l\'Atelier de mécanique (pistons).', branch: 'ateliers', rank: 44, cost: { tole: 600, rivet: 3000, rouage: 1000 }, req: ['laminoir', 'horlogerie'] },
  { id: 'rails', name: 'Les rails', desc: 'Débloque le Train de laminoir à rails, la Voie ferrée (droite ou en diagonale) et le Remblai (pour passer l\'eau).', branch: 'transport', rank: 44, cost: { tole: 500, acier: 4000 }, req: ['laminoir'] },
  { id: 'trains', name: 'Le chemin de fer', desc: 'Débloque la Gare de marchandises, la Remise à trains, la Voie à sens unique et l\'Atelier ferroviaire : des trains portent tes marchandises d\'une gare à l\'autre sur les lignes que tu choisis.', branch: 'transport', rank: 45, cost: { rail: 800, tole: 600, machvap: 10 }, req: ['rails', 'machines'] },
  { id: 'compound', name: 'Les locomotives compound', desc: 'Débloque l\'Atelier ferroviaire compound (il se pose par-dessus l\'atelier ferroviaire) : il construit des locomotives plus rapides (8 cases/s) qui tirent 6 wagons.', branch: 'transport', rank: 45, cost: { machvap: 40, piston: 400, horloge: 200 }, req: ['trains'] },
  { id: 'tunnels', name: 'Les percées', desc: 'Débloque la Percée : on creuse la montagne case par case, puis on y pose une voie ferrée ou un sentier (ton chef et les caravanes y passent aussi).', branch: 'transport', rank: 44, cost: { coke: 3000, outilf: 1200, moellon: 3000 }, req: ['rails'] },
  { id: 'immeubles', name: 'Les immeubles', desc: 'Débloque l\'Immeuble ouvrier (120 villageois).', branch: 'clan', rank: 44, cost: { brique: 12000, tole: 400, verre: 2000 }, req: ['hotels'] },
  { id: 'chantier7', name: 'Les grues à vapeur', desc: 'Les bâtisseurs travaillent encore 50 % plus vite et vont 30 cases plus loin.', branch: 'clan', rank: 44, cost: { tole: 800, rivet: 4000, brique: 6000 }, req: ['chantier6', 'laminoir'], build: 0.5, range: 30 },
  { id: 'machines', name: 'Les machines à vapeur', desc: 'Débloque l\'Atelier de montage : les machines à vapeur, cœur des locomotives.', branch: 'ateliers', rank: 45, cost: { piston: 400, tole: 1500, horloge: 200 }, req: ['pistons'] },
  { id: 'vapeurs2', name: 'Les cités ouvrières', desc: 'Écoles, bains et cantines : les naissances sont 50 % plus fréquentes et chacun mange 20 % de moins.', branch: 'clan', rank: 45, cost: { pain: 10000, brique: 8000, tole: 600 }, req: ['immeubles'], birth: 0.5, eat: 0.2 },
  // --- âge du pétrole (rangs 50 à 53)
  { id: 'geologues', name: 'Les géologues', desc: 'Des géologues sondent le sol : les nappes de PÉTROLE apparaissent sur la carte (mares noires et irisées).', branch: 'recolte', rank: 50, cost: { livre: 1500, outilf: 1000, acier: 2000 }, req: ['prospection', 'minesvap'] },
  { id: 'derricks', name: 'Les derricks', desc: 'Débloque le Derrick : le pétrole jaillit.', branch: 'recolte', rank: 50, cost: { acier: 3000, tole: 1200, planche: 5000 }, req: ['geologues'] },
  { id: 'raffinage', name: 'Le raffinage', desc: 'Débloque la Raffinerie : un brut donne essence, naphte et bitume.', branch: 'ateliers', rank: 50, cost: { brique: 8000, acier: 4000, machvap: 20 }, req: ['chaudieres', 'laminoir'] },
  { id: 'oleoducs', name: 'Les oléoducs', desc: 'Débloque l\'Oléoduc (12 cases/s, liquides seulement) et la Citerne.', branch: 'transport', rank: 51, cost: { tole: 2000, acier: 4000, rivet: 5000 }, req: ['derricks'] },
  { id: 'petrochimie', name: 'La pétrochimie', desc: 'Débloque l\'Usine pétrochimique : plastique et caoutchouc.', branch: 'ateliers', rank: 51, cost: { naphte: 800, verre: 2000, acier: 3000 }, req: ['raffinage'] },
  { id: 'moteurs', name: 'Le moteur à explosion', desc: 'Débloque l\'Atelier des moteurs et le Moteur fixe (24 de force).', branch: 'ateliers', rank: 51, cost: { essence: 1500, piston: 600, rouage: 2000 }, req: ['raffinage', 'pistons'] },
  { id: 'asphaltes', name: 'Le bitume', desc: 'Débloque la Route goudronnée (10 cases/s).', branch: 'transport', rank: 51, cost: { goudron: 800, moellon: 6000 }, req: ['voies', 'raffinage'] },
  { id: 'craquage', name: 'Le craquage', desc: 'Débloque le Craqueur : les surplus de bitume ou de naphte deviennent de l\'essence.', branch: 'ateliers', rank: 51, cost: { goudron: 500, acier: 3000, brique: 4000 }, req: ['raffinage'] },
  { id: 'automobile', name: 'L\'automobile', desc: 'Débloque la Chaîne de montage (camions) et le Relais routier.', branch: 'transport', rank: 52, cost: { moteur: 120, caoutchouc: 1000, tole: 3000 }, req: ['moteurs', 'petrochimie', 'caravanes'] },
  { id: 'diesel', name: 'Les locomotives diesel', desc: 'Débloque l\'Atelier ferroviaire diesel : 11 cases/s, 8 wagons.', branch: 'transport', rank: 52, cost: { moteur: 150, tole: 4000, rail: 2000 }, req: ['moteurs', 'compound'] },
  { id: 'foreuses', name: 'Les marteaux-piqueurs', desc: 'Débloque la Mine à marteaux-piqueurs et la Pompe à balancier.', branch: 'recolte', rank: 52, cost: { moteur: 120, acier: 5000, caoutchouc: 600 }, req: ['moteurs', 'derricks'] },
  { id: 'tours', name: 'Les tours d\'habitation', desc: 'Débloque la Tour d\'habitation (180 villageois).', branch: 'clan', rank: 52, cost: { plastique: 1200, acier: 5000, verre: 4000 }, req: ['immeubles', 'petrochimie'] },
  { id: 'avion', name: 'L\'avion', desc: 'Un petit avion pour ton chef : presque deux fois plus rapide que le ballon, il survole tout sauf les cols fermés et voit 5 cases plus loin.', branch: 'chef', rank: 52, cost: { moteur: 60, plastique: 600, essence: 3000 }, req: ['ballon', 'moteurs'], hero: { sight: 5, plane: true } },
  { id: 'aerodromes', name: 'Les aérodromes', desc: 'Débloque l\'Aérodrome : du fret par les airs, en ligne droite.', branch: 'transport', rank: 53, cost: { moteur: 300, goudron: 4000, plastique: 2000 }, req: ['avion', 'automobile'] },
  { id: 'chantier8', name: 'Les bulldozers', desc: 'Les bâtisseurs travaillent encore 50 % plus vite et vont 40 cases plus loin.', branch: 'clan', rank: 53, cost: { camion: 30, acier: 6000, essence: 4000 }, req: ['chantier7', 'automobile'], build: 0.5, range: 40 },
  { id: 'autocars', name: 'Les autocars', desc: 'Les villageois circulent : naissances 50 % plus fréquentes, et les bâtisseurs marchent 50 % plus vite.', branch: 'clan', rank: 53, cost: { camion: 20, essence: 4000, pain: 10000 }, req: ['tours', 'automobile'], birth: 0.5, walk: 0.5 },
  // --- âge de l'électricité (rangs 58 à 61)
  { id: 'electricite', name: 'L\'électricité', desc: 'Débloque la Centrale thermique et le Poteau électrique.', branch: 'ateliers', rank: 58, cost: { machvap: 40, cuivre: 8000, livre: 3000 }, req: ['machines', 'raffinage'] },
  { id: 'cablage', name: 'Le câblage', desc: 'Débloque la Câblerie (fil) et la Bobineuse (bobines).', branch: 'ateliers', rank: 58, cost: { cuivre: 6000, caoutchouc: 2000, acier: 3000 }, req: ['petrochimie'] },
  { id: 'bauxite', name: 'La bauxite', desc: 'Des veines rouges de BAUXITE apparaissent au pied des montagnes (très dures : Mine à vapeur ou mieux). Débloque les Cuves d\'électrolyse (aluminium).', branch: 'recolte', rank: 59, cost: { fil: 2000, livre: 2000, bobine: 100 }, req: ['geologues', 'electricite'] },
  { id: 'ampoules', name: 'L\'ampoule', desc: 'Débloque l\'Atelier des ampoules et le Lampadaire.', branch: 'ateliers', rank: 59, cost: { verre: 5000, fil: 2000, livre: 2000 }, req: ['electricite', 'cablage'] },
  { id: 'moteursel', name: 'Le moteur électrique', desc: 'Débloque l\'Usine de moteurs électriques.', branch: 'ateliers', rank: 59, cost: { bobine: 300, acier: 4000, rouage: 3000 }, req: ['cablage', 'electricite'] },
  { id: 'turbines', name: 'Turbines et éoliennes', desc: 'Débloque la Turbine hydraulique, l\'Éolienne et le Pylône.', branch: 'recolte', rank: 60, cost: { moteurel: 60, alu: 800, moellon: 6000 }, req: ['moteursel', 'bauxite'] },
  { id: 'accus', name: 'Les accumulateurs', desc: 'Débloque l\'Usine d\'accumulateurs et la Salle des batteries.', branch: 'ateliers', rank: 60, cost: { zinc: 6000, plastique: 2000, fil: 3000 }, req: ['moteursel'] },
  { id: 'arcs', name: 'Le four à arc', desc: 'Débloque le Four à arc : l\'acier sans coke ni vapeur.', branch: 'ateliers', rank: 60, cost: { bobine: 400, alu: 600, acier: 8000 }, req: ['electricite', 'convertisseur'] },
  { id: 'usines', name: 'L\'usine automatisée', desc: 'Débloque l\'Usine automatisée et la Mine électrique.', branch: 'ateliers', rank: 60, cost: { moteurel: 120, alu: 1500, verre: 4000 }, req: ['moteursel', 'bauxite'] },
  { id: 'tapis', name: 'Les tapis roulants', desc: 'Débloque le Tapis roulant (14 cases/s).', branch: 'transport', rank: 60, cost: { moteurel: 60, caoutchouc: 4000, alu: 800 }, req: ['asphaltes', 'moteursel'] },
  { id: 'tramways', name: 'La traction électrique', desc: 'Débloque l\'Atelier ferroviaire électrique : 15 cases/s, 10 wagons.', branch: 'transport', rank: 60, cost: { moteurel: 120, rail: 3000, alu: 1500 }, req: ['diesel', 'moteursel'] },
  { id: 'gratteciels', name: 'Les gratte-ciel', desc: 'Débloque le Gratte-ciel (300 villageois).', branch: 'clan', rank: 60, cost: { acier: 12000, alu: 1500, ampoule: 2000 }, req: ['tours', 'ampoules'] },
  { id: 'tesla', name: 'L\'énergie sans fil', desc: 'Débloque la Bobine Tesla : tout ce qui est à moins de 10 cases est branché, sans poteau.', branch: 'recolte', rank: 61, cost: { accu: 200, bobine: 1500, alu: 3000 }, req: ['turbines', 'accus'] },
  { id: 'chantier9', name: 'Les grues électriques', desc: 'Les bâtisseurs travaillent encore 50 % plus vite et vont 60 cases plus loin.', branch: 'clan', rank: 61, cost: { moteurel: 200, acier: 8000, alu: 2000 }, req: ['chantier8', 'usines'], build: 0.5, range: 60 },
  { id: 'telegraphe', name: 'Le téléphone', desc: 'Ton chef sait tout ce qui se passe au loin : il voit 6 cases plus loin et va 30 % plus vite.', branch: 'chef', rank: 61, cost: { fil: 8000, accu: 100, plastique: 2000 }, req: ['avion', 'accus'], hero: { sight: 6, speed: 0.3 } },
  // --- âge de l'atome (rangs 66 à 69)
  { id: 'radio', name: 'La radioactivité', desc: 'Des veines d\'URANIUM apparaissent dans les montagnes : elles luisent en vert. Débloque l\'Usine de concentration.', branch: 'recolte', rank: 66, cost: { livre: 4000, ampoule: 4000, accu: 200 }, req: ['bauxite', 'tesla'] },
  { id: 'betons', name: 'Le béton armé', desc: 'Débloque la Centrale à béton et le Four à graphite.', branch: 'ateliers', rank: 66, cost: { chaux: 8000, acier: 12000, moteurel: 200 }, req: ['usines'] },
  { id: 'enrichissement', name: 'L\'enrichissement', desc: 'Débloque la Cascade de centrifugeuses et l\'Atelier du combustible.', branch: 'ateliers', rank: 67, cost: { concentre: 1500, alu: 4000, moteurel: 300 }, req: ['radio'] },
  { id: 'semicond', name: 'Les semi-conducteurs', desc: 'Débloque le Four à silicium et l\'Atelier des transistors : l\'électronique commence.', branch: 'ateliers', rank: 67, cost: { silex: 10000, livre: 5000, fil: 8000 }, req: ['arcs', 'ampoules'] },
  { id: 'fission', name: 'La fission', desc: 'Débloque le Réacteur nucléaire, la Tour de refroidissement et la Casemate à déchets.', branch: 'recolte', rank: 67, cost: { combustible: 60, beton: 6000, graphite: 1500 }, req: ['enrichissement', 'betons', 'semicond'] },
  { id: 'retraitement', name: 'Le retraitement', desc: 'Débloque l\'Usine de retraitement : les déchets redeviennent du combustible.', branch: 'ateliers', rank: 68, cost: { dechet: 200, beton: 8000, transistor: 1500 }, req: ['fission'] },
  { id: 'robots', name: 'La robotique', desc: 'Débloque la Chaîne des robots, l\'Usine robotisée et la Mine robotisée.', branch: 'ateliers', rank: 68, cost: { transistor: 3000, moteurel: 500, accu: 400 }, req: ['semicond'] },
  { id: 'magnetique', name: 'La lévitation', desc: 'Débloque le Tapis magnétique (20 cases/s).', branch: 'transport', rank: 68, cost: { bobine: 3000, transistor: 1000, alu: 4000 }, req: ['tapis', 'semicond'] },
  { id: 'trainatome', name: 'Le train atomique', desc: 'Débloque l\'Atelier ferroviaire atomique : 20 cases/s, 12 wagons.', branch: 'transport', rank: 68, cost: { combustible: 200, rail: 5000, robot: 40 }, req: ['tramways', 'fission', 'robots'] },
  { id: 'cites', name: 'Les cités atomiques', desc: 'Débloque la Cité atomique (480 villageois).', branch: 'clan', rank: 68, cost: { beton: 12000, verre: 8000, robot: 30 }, req: ['gratteciels', 'robots'] },
  { id: 'serres', name: 'Les serres à lampes', desc: 'Débloque la Serre à lampes : du blé sans saison.', branch: 'recolte', rank: 68, cost: { ampoule: 8000, verre: 6000, transistor: 800 }, req: ['ampoules', 'betons'] },
  { id: 'surgen', name: 'La surgénération', desc: 'Débloque le Surgénérateur : 800 ⚡.', branch: 'recolte', rank: 69, cost: { plutonium: 80, beton: 15000, transistor: 4000 }, req: ['retraitement'] },
  { id: 'chantier10', name: 'Les robots bâtisseurs', desc: 'Les bâtisseurs travaillent deux fois plus vite et vont 100 cases plus loin.', branch: 'clan', rank: 69, cost: { robot: 150, beton: 10000 }, req: ['chantier9', 'robots'], build: 1, range: 100, walk: 0.5 },
  { id: 'television', name: 'La télévision', desc: 'Toute la vallée regarde le même rêve : naissances 60 % plus fréquentes.', branch: 'clan', rank: 69, cost: { transistor: 5000, verre: 6000, ampoule: 5000 }, req: ['cites'], birth: 0.6 },
  { id: 'jetpack', name: 'Le réacteur dorsal', desc: 'Ton chef va 60 % plus vite, quelle que soit sa monture, et voit 6 cases plus loin.', branch: 'chef', rank: 69, cost: { plutonium: 40, alu: 3000, transistor: 2000 }, req: ['telegraphe', 'retraitement'], hero: { speed: 0.6, sight: 6 } },
  // --- âge des arcanes (rangs 74 à 77)
  { id: 'telluriques', name: 'Les lignes telluriques', desc: 'Des LIGNES DE LUMIÈRE apparaissent sur le sol, partout dans le monde : le mana y coule. Débloque la Harpe tellurique et le Bassin de lune.', branch: 'recolte', rank: 74, cost: { plutonium: 60, livre: 5000, transistor: 3000 }, req: ['fission', 'surgen'] },
  { id: 'cristaux', name: 'Les cristaux d\'éther', desc: 'Débloque la Cristallière.', branch: 'ateliers', rank: 74, cost: { silicium: 4000, verre: 10000, livre: 4000 }, req: ['telluriques', 'semicond'] },
  { id: 'alchimie', name: 'L\'alchimie', desc: 'Débloque l\'Athanor : il change les déchets en poussière d\'étoile, la pierre en fer…', branch: 'ateliers', rank: 74, cost: { dechet: 400, cristal: 200, laiton: 3000 }, req: ['cristaux', 'retraitement'] },
  { id: 'orichalques', name: 'L\'orichalque', desc: 'Débloque la Forge d\'orichalque.', branch: 'ateliers', rank: 75, cost: { cristal: 1000, laiton: 5000, alu: 5000 }, req: ['cristaux'] },
  { id: 'runes', name: 'L\'écriture des runes', desc: 'Débloque la Table des graveurs et le Scriptorium. Une rune gravée sur une machine, de n\'importe quel âge, la rend plus rapide, plus généreuse ou plus sobre.', branch: 'ateliers', rank: 75, cost: { poussiere: 400, taille: 2500, livre: 4000 }, req: ['alchimie'] },
  { id: 'elixirs', name: 'Les élixirs', desc: 'Débloque l\'Alambic et la Lanterne aux follets.', branch: 'clan', rank: 75, cost: { poussiere: 300, baies: 15000, fibres: 8000 }, req: ['alchimie'] },
  { id: 'magie1', name: 'Premiers sorts', desc: 'Ton chef apprend deux sorts (bouton ✨) : revenir au camp d\'un coup, et l\'œil du ciel, qui dévoile la carte.', branch: 'chef', rank: 75, cost: { cristal: 500, livre: 5000 }, req: ['telluriques', 'jetpack'] },
  { id: 'portails', name: 'Les portails', desc: 'Débloque le Portail : deux lieux qui n\'en font plus qu\'un.', branch: 'transport', rank: 76, cost: { orichalque: 1200, cristal: 2000, transistor: 5000 }, req: ['orichalques'] },
  { id: 'rivieres', name: 'Les rivières de lumière', desc: 'Débloque la Rivière de lumière (28 cases/s).', branch: 'transport', rank: 76, cost: { cristal: 1500, poussiere: 700 }, req: ['magnetique', 'cristaux', 'alchimie'] },
  { id: 'golems', name: 'Les golems', desc: 'Débloque l\'Atelier et le Cercle des golems : des bâtisseurs qui ne mangent pas.', branch: 'clan', rank: 76, cost: { orichalque: 1000, runehate: 60, robot: 200 }, req: ['orichalques', 'runes'] },
  { id: 'mages', name: 'Les tours des mages', desc: 'Débloque la Tour des mages (750 villageois).', branch: 'clan', rank: 76, cost: { elixir: 400, taille: 4000, cristal: 1500 }, req: ['cites', 'elixirs', 'orichalques'] },
  { id: 'resonance', name: 'La résonance', desc: 'Débloque la Grande harpe et le Résonateur, qui change le courant en mana.', branch: 'recolte', rank: 76, cost: { orichalque: 1000, plutonium: 80, cristal: 1200 }, req: ['orichalques'] },
  { id: 'magie2', name: 'Sorts de l\'usine', desc: 'Trois sorts : le souffle du temps (ateliers × 2), la grande moisson (récolteurs × 3), les mains invisibles (achève les chantiers).', branch: 'chef', rank: 76, cost: { elixir: 250, runev: 600, cristal: 1000 }, req: ['magie1', 'runes', 'elixirs'] },
  { id: 'magie3', name: 'Sorts du monde', desc: 'Trois sorts : le souffle de vie, la forêt soudaine, et fendre la montagne.', branch: 'chef', rank: 77, cost: { elixir: 600, orichalque: 1500, poussiere: 1000 }, req: ['magie2'] },
  { id: 'dragon', name: 'L\'ami des dragons', desc: 'Un dragon accepte ton chef sur son dos : la plus rapide des montures, il survole tout et voit 6 cases plus loin.', branch: 'chef', rank: 77, cost: { elixir: 500, pain: 10000, cristal: 1500 }, req: ['magie1', 'avion'], hero: { sight: 6, dragon: true } },
  { id: 'chantier11', name: 'La main qui pense', desc: 'Les bâtisseurs travaillent encore deux fois plus vite, et vont où tu veux, sans limite de distance.', branch: 'clan', rank: 77, cost: { golem: 40, elixir: 600 }, req: ['chantier10', 'golems'], build: 1.5, range: 9999, walk: 1 },
  { id: 'benediction', name: 'La bénédiction de l\'Arbre', desc: 'Les villageois mangent 20 % de moins et les naissances sont 80 % plus fréquentes.', branch: 'clan', rank: 77, cost: { elixir: 800, pain: 15000 }, req: ['mages', 'television'], birth: 0.8, eat: 0.2 },
  // --- âge du numérique (rangs 82 à 85)
  { id: 'optronique', name: 'La fibre optique', desc: 'Débloque l\'Étireuse de fibre.', branch: 'ateliers', rank: 82, cost: { verre: 12000, cristal: 1500, plastique: 5000 }, req: ['cristaux', 'alchimie'] },
  { id: 'puces', name: 'Les circuits gravés', desc: 'Débloque la Salle blanche et la Graveuse de puces.', branch: 'ateliers', rank: 82, cost: { transistor: 10000, orichalque: 1500, livre: 8000 }, req: ['runes', 'orichalques', 'robots'] },
  { id: 'logique', name: 'La logique', desc: 'Débloque la Salle des serveurs, et tu peux PROGRAMMER : touche une machine et donne-lui une règle (« seulement si le camp a moins de la moitié de… »).', branch: 'recolte', rank: 82, cost: { puce: 400, fibreo: 800, livre: 6000 }, req: ['puces', 'optronique'] },
  { id: 'informatique', name: 'L\'informatique', desc: 'Débloque la Ligne des cartes, l\'Usine à écrans et l\'Écran géant.', branch: 'ateliers', rank: 83, cost: { puce: 1500, transistor: 12000, plastique: 8000 }, req: ['puces'] },
  { id: 'solaire', name: 'L\'énergie du soleil', desc: 'Débloque le Champ solaire : du courant sans carburant, le jour.', branch: 'recolte', rank: 83, cost: { silicium: 8000, puce: 600, alu: 8000 }, req: ['logique'] },
  { id: 'drones', name: 'Les drones', desc: 'Débloque l\'Usine à drones, la Ruche et les Coffres d\'offre et de demande : des machines servies par les airs, sans sentiers.', branch: 'transport', rank: 83, cost: { carte: 200, robot: 300, moteurel: 2000 }, req: ['logique', 'informatique', 'rivieres'] },
  { id: 'realite', name: 'La réalité augmentée', desc: 'Ton chef voit 8 cases plus loin et va 50 % plus vite.', branch: 'chef', rank: 83, cost: { ecran: 400, puce: 1000 }, req: ['dragon', 'informatique'], hero: { sight: 8, speed: 0.5 } },
  { id: 'ordinateurs', name: 'Les ordinateurs', desc: 'Débloque le Montage des ordinateurs.', branch: 'ateliers', rank: 84, cost: { carte: 1200, ecran: 1200, accu: 2000 }, req: ['informatique'] },
  { id: 'fabnums', name: 'La fabrication numérique', desc: 'Débloque la Fabrique numérique : douze modèles, deux fois plus vite.', branch: 'ateliers', rank: 84, cost: { ordi: 200, robot: 400, fibreo: 3000 }, req: ['ordinateurs'] },
  { id: 'volrapide', name: 'Les nuées', desc: 'Chaque drone porte deux fois plus (8 objets) et vole moitié plus vite.', branch: 'transport', rank: 84, cost: { drone: 300, puce: 4000 }, req: ['drones'] },
  { id: 'connectees', name: 'Les tours connectées', desc: 'Débloque la Tour connectée (1 200 villageois).', branch: 'clan', rank: 84, cost: { ordi: 300, beton: 20000, verre: 15000 }, req: ['mages', 'ordinateurs'] },
  { id: 'reseau', name: 'Le réseau', desc: 'Tout le monde parle à tout le monde : naissances 80 % plus fréquentes.', branch: 'clan', rank: 84, cost: { ordi: 400, fibreo: 6000 }, req: ['benediction', 'ordinateurs'], birth: 0.8 },
  { id: 'ia', name: 'Les noyaux pensants', desc: 'Débloque le Berceau des noyaux.', branch: 'ateliers', rank: 85, cost: { ordi: 500, runehate: 200, orichalque: 3000 }, req: ['fabnums'] },
  { id: 'autochoix', name: 'La machine qui choisit', desc: 'Une machine à plusieurs modèles, servie par des drones, peut choisir seule le modèle dont le camp manque le plus.', branch: 'recolte', rank: 85, cost: { noyau: 20, puce: 6000 }, req: ['ia', 'drones'] },
  { id: 'grappes', name: 'Les grappes de noyaux', desc: 'Débloque le Centre de calcul (200 🖥).', branch: 'recolte', rank: 85, cost: { noyau: 40, fibreo: 8000 }, req: ['ia'] },
  { id: 'essaim', name: 'Les grandes ruches', desc: 'Débloque la Grande ruche : 60 drones, 26 cases.', branch: 'transport', rank: 85, cost: { noyau: 30, drone: 400 }, req: ['volrapide', 'ia'] },
  { id: 'chantier12', name: 'Les drones bâtisseurs', desc: 'Les bâtisseurs travaillent encore deux fois et demie plus vite.', branch: 'clan', rank: 85, cost: { drone: 400, noyau: 30 }, req: ['chantier11', 'drones'], build: 3, walk: 1.5 },
  // --- ère néo (rangs 90 à 93)
  { id: 'nanotubes', name: 'Les nanotubes', desc: 'Débloque la Nanoforge.', branch: 'ateliers', rank: 90, cost: { graphite: 15000, noyau: 40, puce: 5000 }, req: ['ia', 'grappes'] },
  { id: 'ossature', name: 'L\'ossature', desc: 'Tes ateliers, tes maisons et tes serveurs MONTENT : touche-les et ajoute-leur jusqu\'à deux étages (trois niveaux en tout). Chaque niveau travaille autant que le premier.', branch: 'recolte', rank: 90, cost: { nanotube: 1200, beton: 12000 }, req: ['nanotubes'] },
  { id: 'cryogenie', name: 'Le froid absolu', desc: 'Débloque la Distillerie d\'eau lourde et la Cryoforge.', branch: 'ateliers', rank: 91, cost: { nanotube: 1500, orichalque: 3000, puce: 4000 }, req: ['nanotubes'] },
  { id: 'holos', name: 'Les hologrammes', desc: 'Débloque l\'Atelier des hologrammes et l\'Enseigne au néon.', branch: 'ateliers', rank: 91, cost: { ecran: 4000, cristal: 5000, noyau: 40 }, req: ['nanotubes'] },
  { id: 'lasers', name: 'La foreuse laser', desc: 'Débloque la Foreuse laser : 70 veines d\'un coup.', branch: 'recolte', rank: 91, cost: { nanotube: 2000, robot: 500, cristal: 4000 }, req: ['nanotubes', 'cryogenie'] },
  { id: 'fusion', name: 'La fusion', desc: 'Débloque le Tokamak : 6 000 ⚡, sans déchet.', branch: 'recolte', rank: 92, cost: { supra: 2000, deuterium: 400, noyau: 60 }, req: ['cryogenie'] },
  { id: 'vactubes', name: 'Les tubes à vide', desc: 'Débloque le Tube à vide (40 cases/s).', branch: 'transport', rank: 92, cost: { supra: 1000, nanotube: 3000 }, req: ['essaim', 'cryogenie'] },
  { id: 'megablocs', name: 'Les mégablocs', desc: 'Débloque le Mégabloc (2 000 villageois par niveau).', branch: 'clan', rank: 92, cost: { nanotube: 4000, holo: 800, beton: 30000 }, req: ['connectees', 'holos', 'ossature'] },
  { id: 'fermes', name: 'Les fermes verticales', desc: 'Débloque la Ferme verticale.', branch: 'recolte', rank: 92, cost: { nanotube: 2500, ordi: 500, ampoule: 15000 }, req: ['serres', 'ossature'] },
  { id: 'hauteur', name: 'Les hautes tours', desc: 'Jusqu\'à six niveaux par bâtiment.', branch: 'recolte', rank: 92, cost: { nanotube: 5000, supra: 800 }, req: ['ossature', 'cryogenie'] },
  { id: 'exosquelette', name: 'L\'exosquelette', desc: 'Ton chef va encore 70 % plus vite, et voit 6 cases plus loin.', branch: 'chef', rank: 92, cost: { nanotube: 1500, supra: 600, noyau: 30 }, req: ['realite', 'cryogenie'], hero: { speed: 0.7, sight: 6 } },
  { id: 'androides', name: 'Les androïdes', desc: 'Débloque le Berceau et le Dortoir des androïdes.', branch: 'ateliers', rank: 93, cost: { holo: 1500, noyau: 120, elixir: 1000 }, req: ['holos', 'fusion'] },
  { id: 'sansfin', name: 'La ville sans fin', desc: 'Jusqu\'à dix niveaux par bâtiment.', branch: 'recolte', rank: 93, cost: { nanotube: 10000, supra: 3000 }, req: ['hauteur'] },
  { id: 'immersion', name: 'Les mondes rêvés', desc: 'Chaque famille vit deux vies : naissances deux fois plus fréquentes, et 10 % de repas en moins.', branch: 'clan', rank: 93, cost: { holo: 2500, ordi: 1000 }, req: ['reseau', 'holos'], birth: 1, eat: 0.1 },
  { id: 'chantier13', name: 'Les grues qui pensent', desc: 'Les bâtisseurs travaillent encore trois fois plus vite.', branch: 'clan', rank: 93, cost: { androide: 30, noyau: 80 }, req: ['chantier12', 'androides'], build: 6, walk: 2 },
  // --- âge de l'espace (rangs 98 à 101)
  { id: 'ergols', name: 'Les ergols', desc: 'Débloque l\'Usine à ergols.', branch: 'ateliers', rank: 98, cost: { deuterium: 1500, essence: 20000, supra: 1000 }, req: ['fusion', 'cryogenie'] },
  { id: 'fusees', name: 'Les fusées', desc: 'Débloque le Hall des fusées et le Pas de tir. Une STATION s\'ouvre en orbite (bouton 🌍) : une vraie carte, dans le vide, où bâtir et explorer.', branch: 'transport', rank: 98, cost: { ergol: 800, androide: 40, nanotube: 5000, ordi: 800 }, req: ['ergols', 'androides', 'vactubes'] },
  { id: 'apesanteur', name: 'La forge sans poids', desc: 'En orbite : la Forge sans poids, ses Radiateurs, la Foreuse de monde pour les astéroïdes, et le Satellite météo.', branch: 'ateliers', rank: 99, cost: { donnee: 200, supra: 2500, robot: 800 }, req: ['fusees'] },
  { id: 'cristauxp', name: 'Les cristaux parfaits', desc: 'En orbite : le Four à cristaux parfaits et le Satellite relais (découvertes moins chères).', branch: 'ateliers', rank: 100, cost: { alliagez: 500, donnee: 600, cristal: 10000 }, req: ['apesanteur'] },
  { id: 'miroirs', name: 'Le soleil captif', desc: 'En orbite : le Miroir solaire. Sur Terre : la Rectenna. 4 000 ⚡ par miroir, jour et nuit.', branch: 'recolte', rank: 100, cost: { alliagez: 400, donnee: 500, alu: 15000 }, req: ['apesanteur'] },
  { id: 'tournuages', name: 'Les tours des nuages', desc: 'Débloque la Tour des nuages (5 000 villageois par niveau).', branch: 'clan', rank: 100, cost: { alliagez: 600, nanotube: 10000, holo: 2500 }, req: ['megablocs', 'apesanteur'] },
  { id: 'satellites', name: 'L\'œil du ciel', desc: 'En orbite : l\'Œil du ciel (toute la région se dévoile, et les cités perdues avec elle) et le Satellite guide.', branch: 'chef', rank: 101, cost: { cristalpur: 200, donnee: 1200 }, req: ['vaisseau', 'cristauxp'] },
  { id: 'cargos', name: 'Les grands cargos', desc: 'Chaque fusée emporte deux fois plus (400 objets) et brûle deux fois moins d\'ergol.', branch: 'transport', rank: 101, cost: { alliagez: 800, donnee: 1000, fusee: 20 }, req: ['fusees', 'cristauxp'] },
  { id: 'chantier14', name: 'Bâtir sans poids', desc: 'Les bâtisseurs travaillent encore quatre fois plus vite.', branch: 'clan', rank: 101, cost: { alliagez: 600, androide: 150, donnee: 1200 }, req: ['chantier13', 'apesanteur'], build: 12, walk: 3 },
  { id: 'vuedenhaut', name: 'La vue d\'en haut', desc: 'Voir la Terre entière d\'un seul regard change les gens : naissances deux fois plus fréquentes, 10 % de repas en moins.', branch: 'clan', rank: 101, cost: { donnee: 1500, holo: 4000 }, req: ['immersion', 'fusees'], birth: 1.2, eat: 0.1 },
  // --- âge des planètes (rangs 106 à 109)
  { id: 'navires', name: 'Les cargos', desc: 'Débloque le Chantier astral et ses cargos : de quoi aller vivre sur d\'autres PLANÈTES (bouton 🌍), des cartes entières, chacune avec sa règle.', branch: 'transport', rank: 106, cost: { alliagez: 1500, donnee: 2000, cristalpur: 800 }, req: ['cargos', 'satellites'] },
  { id: 'cendre', name: 'Cendre, le monde de lave', desc: 'Une première planète où se poser. L\'iridium y affleure au bord de la lave. Avec elle : le Bouclier thermique et le Puits de magma.', branch: 'recolte', rank: 106, cost: { cargo: 2, donnee: 1200 }, req: ['navires'] },
  { id: 'givre', name: 'Givre, le monde de glace', desc: 'L\'hélium 3 dort sous sa glace. Avec elle : le Foyer de glace, sans lequel rien ne marche.', branch: 'recolte', rank: 107, cost: { cargo: 3, iridium: 200, deuterium: 3000 }, req: ['cendre'] },
  { id: 'foudremonde', name: 'Foudre, le monde d\'orage', desc: 'Des îles dans un orage : on y met les éclairs en bouteille. Avec elle : le Paratonnerre.', branch: 'recolte', rank: 107, cost: { cargo: 3, iridium: 300, orichalque: 6000 }, req: ['cendre'] },
  { id: 'foudrecage', name: 'La foudre en cage', desc: 'Débloque la Bouteille à foudre : 600 000 ⚡ × s de réserve.', branch: 'recolte', rank: 108, cost: { eclair: 400, iridium: 400 }, req: ['foudremonde'] },
  { id: 'helium', name: 'L\'hélium 3', desc: 'Débloque le Tokamak à hélium 3 : 30 000 ⚡.', branch: 'recolte', rank: 108, cost: { helium3: 500, supra: 8000 }, req: ['givre', 'fusion'] },
  { id: 'verdance', name: 'Verdance, le monde vivant', desc: 'Tout y pousse, même ce qu\'on pose : le biogel. Avec elle : la Jardinerie et l\'Arbre-pile.', branch: 'recolte', rank: 108, cost: { cargo: 5, helium3: 300, elixir: 3000 }, req: ['givre', 'foudremonde'] },
  { id: 'biodomes', name: 'Les biodômes', desc: 'Débloque le Biodôme (12 000 villageois par niveau) et le Jardin des quatre mondes.', branch: 'clan', rank: 108, cost: { biogel: 300, iridium: 600, alliagez: 2000 }, req: ['tournuages', 'verdance'] },
  { id: 'semences', name: 'Les graines de monde', desc: 'Débloque le Semoir des mondes, et l\'Excavatrice astrale.', branch: 'ateliers', rank: 109, cost: { biogel: 600, eclair: 600, helium3: 600, iridium: 600 }, req: ['verdance', 'cristauxp'] },
  { id: 'flotte', name: 'La grande flotte', desc: 'Les convois portent deux fois plus (600 objets) et vont deux fois plus vite.', branch: 'transport', rank: 109, cost: { cargo: 20, eclair: 800 }, req: ['navires', 'foudremonde'] },
  { id: 'chantier15', name: 'Les bâtisseurs de mondes', desc: 'Les bâtisseurs travaillent encore cinq fois plus vite.', branch: 'clan', rank: 109, cost: { iridium: 1000, androide: 300 }, req: ['chantier14', 'cendre'], build: 25, walk: 4 },
  { id: 'exil', name: 'Ceux de là-bas', desc: 'Des enfants naissent sous quatre ciels : naissances deux fois et demie plus fréquentes.', branch: 'clan', rank: 109, cost: { biogel: 500, holo: 6000, cargo: 6 }, req: ['vuedenhaut', 'biodomes'], birth: 1.5 },
  { id: 'boussole', name: 'La boussole des étoiles', desc: 'Ton chef va deux fois plus vite, et voit 10 cases plus loin.', branch: 'chef', rank: 109, cost: { eclair: 500, cristalpur: 1000 }, req: ['vaisseau', 'foudremonde'], hero: { speed: 1, sight: 10 } },
  // --- âge des étoiles (rangs 114 à 117)
  { id: 'voiles', name: 'Les voiles solaires', desc: 'Débloque la Voilerie.', branch: 'ateliers', rank: 114, cost: { iridium: 1500, cristalpur: 2000, graine: 20 }, req: ['semences', 'cendre'] },
  { id: 'canons', name: 'Les canons à voiles', desc: 'Débloque le Canon à voiles, et ouvre l\'ESSAIM (bouton ☀) : cinq orbites autour du soleil, trois usages de sa lumière.', branch: 'transport', rank: 114, cost: { voile: 600, eclair: 600, supra: 6000 }, req: ['voiles', 'flotte'] },
  { id: 'phares', name: 'Les phares du soleil', desc: 'Débloque le Phare : jusqu\'à 100 000 ⚡.', branch: 'recolte', rank: 115, cost: { voile: 1200, iridium: 1000 }, req: ['canons', 'miroirs'] },
  { id: 'collision', name: 'Le collisionneur', desc: 'Débloque le Collisionneur : l\'antimatière.', branch: 'ateliers', rank: 115, cost: { voile: 1500, helium3: 1500, eclair: 1000 }, req: ['canons'] },
  { id: 'neutron', name: 'La matière sans vide', desc: 'Débloque la Presse stellaire.', branch: 'ateliers', rank: 116, cost: { antimatiere: 400, iridium: 2000 }, req: ['collision'] },
  { id: 'astres', name: 'Les tours des astres', desc: 'Débloque la Tour des astres (30 000 villageois par niveau).', branch: 'clan', rank: 116, cost: { antimatiere: 200, biogel: 2000, iridium: 2000 }, req: ['biodomes', 'collision'] },
  { id: 'grandvaisseau', name: 'Le vaisseau d\'or', desc: 'La navette de ton chef devient un vaisseau : encore 2 fois plus vite, et il voit 12 cases plus loin.', branch: 'chef', rank: 116, cost: { antimatiere: 300, cargo: 10 }, req: ['boussole', 'collision'], hero: { speed: 2, sight: 12 } },
  { id: 'coeurs', name: 'Les cœurs d\'étoile', desc: 'Débloque le Berceau d\'étoiles et le Petit soleil.', branch: 'ateliers', rank: 117, cost: { neutronium: 400, antimatiere: 600 }, req: ['neutron'] },
  { id: 'salve', name: 'Les salves', desc: 'Les Canons tirent quatre fois plus vite.', branch: 'transport', rank: 117, cost: { neutronium: 200, voile: 4000 }, req: ['canons', 'neutron'] },
  { id: 'chantier16', name: 'Bâtir avec des étoiles', desc: 'Les bâtisseurs travaillent encore cinq fois plus vite.', branch: 'clan', rank: 117, cost: { neutronium: 300, androide: 500 }, req: ['chantier15', 'neutron'], build: 120, walk: 5 },
  { id: 'aurore', name: 'L\'aurore éternelle', desc: 'Il ne fait plus jamais vraiment froid : naissances trois fois plus fréquentes, 10 % de repas en moins.', branch: 'clan', rank: 117, cost: { coeuretoile: 10, biogel: 3000 }, req: ['exil', 'coeurs'], birth: 2, eat: 0.1 },
  // --- âge galactique (rangs 122 à 125)
  { id: 'clefs', name: 'Les clés stellaires', desc: 'Débloque la Serrurerie stellaire, et ouvre la carte de la GALAXIE (bouton 🌌) : trente systèmes, cinq peuples, et des trous de ver à ouvrir.', branch: 'transport', rank: 122, cost: { coeuretoile: 40, neutronium: 800 }, req: ['coeurs', 'salve'] },
  { id: 'filaments', name: 'Le fil d\'espace', desc: 'Débloque la Filature d\'espace, qui sert à renforcer les trous de ver, et le Planétaire.', branch: 'ateliers', rank: 123, cost: { matnoire: 200, cle: 6 }, req: ['clefs'] },
  { id: 'puitsnuit', name: 'Le puits de nuit', desc: 'Débloque le Puits de nuit : 400 000 ⚡.', branch: 'recolte', rank: 123, cost: { matnoire: 300, antimatiere: 1000 }, req: ['clefs', 'helium'] },
  { id: 'selve', name: 'Selve, la forêt qui se défend', desc: 'Derrière la première porte, une planète verte, et elle n\'aime pas les visites. Ouvre SELVE (bouton 🌍) : des nids, des bêtes d\'épines, des tourelles, et l\'ambre.', branch: 'transport', rank: 123, cost: { cle: 4, graine: 60, neutronium: 400, cargo: 10 }, req: ['clefs'] },
  { id: 'ambres', name: 'L\'ambre de Selve', desc: 'Débloque la Tour d\'ambre (60 000 villageois par niveau).', branch: 'clan', rank: 124, cost: { ambre: 400, seve: 4000 }, req: ['selve'] },
  { id: 'citesmonde', name: 'Les cités-mondes', desc: 'Débloque la Cité-monde (100 000 villageois par niveau).', branch: 'clan', rank: 124, cost: { filespace: 200, matnoire: 500 }, req: ['astres', 'filaments'] },
  { id: 'devoreuses', name: 'La Dévoreuse', desc: 'Débloque la Dévoreuse : 90 veines d\'un coup.', branch: 'recolte', rank: 124, cost: { filespace: 150, matnoire: 400 }, req: ['lasers', 'filaments'] },
  { id: 'comete', name: 'La comète apprivoisée', desc: 'Ton chef va encore 3 fois plus vite, et voit 14 cases plus loin.', branch: 'chef', rank: 124, cost: { filespace: 200, cle: 10 }, req: ['grandvaisseau', 'filaments'], hero: { speed: 3, sight: 14 } },
  { id: 'granderoute', name: 'La grande route', desc: 'Tous les trous de ver laissent passer moitié plus.', branch: 'transport', rank: 125, cost: { filespace: 500, cle: 15 }, req: ['filaments', 'clefs'] },
  { id: 'chantier17', name: 'Bâtir plié', desc: 'Les bâtisseurs plient l\'espace entre eux et le chantier : quatre fois plus vite.', branch: 'clan', rank: 125, cost: { filespace: 400, androide: 1000 }, req: ['chantier16', 'filaments'], build: 500, walk: 6 },
  { id: 'concorde', name: 'La concorde', desc: 'Des enfants de cinq peuples jouent sur la même place : naissances trois fois plus fréquentes.', branch: 'clan', rank: 125, cost: { pacte: 1, matnoire: 1000 }, req: ['aurore', 'clefs'], birth: 3 },
  // --- âge de l'Impossible (rangs 130 à 133)
  { id: 'tempsambre', name: 'Le temps dans l\'ambre', desc: 'Débloque le Sablier d\'ambre : l\'ambre garde le temps, il suffit de le lui redemander.', branch: 'ateliers', rank: 131, cost: { ambre: 1500, instant: 100 }, req: ['ambres', 'sabliers'] },
  { id: 'sabliers', name: 'Le sablier renversé', desc: 'Débloque le Sablier renversé et le Cadran, et ouvre le TEMPS (bouton ⏳) : dépense des instants, et toute la vallée va jusqu\'à cinq fois plus vite.', branch: 'ateliers', rank: 130, cost: { filespace: 800, matnoire: 1500, pacte: 1 }, req: ['granderoute', 'devoreuses'] },
  { id: 'matiere', name: 'La matière programmable', desc: 'Débloque le Matricier. Quand un ingrédient manque dans un atelier, la matière programmable en prend la place, une pour une (sauf ce qui vient des étoiles).', branch: 'ateliers', rank: 131, cost: { instant: 60, filespace: 600 }, req: ['sabliers'] },
  { id: 'immobile', name: 'Le cœur immobile', desc: 'Débloque le Cœur immobile : 2 000 000 ⚡.', branch: 'recolte', rank: 131, cost: { instant: 80, matnoire: 1500 }, req: ['sabliers', 'puitsnuit'] },
  { id: 'boucles', name: 'Les boucles', desc: 'Débloque la Boucle, qui fait des paradoxes.', branch: 'ateliers', rank: 131, cost: { instant: 80, matnoire: 2000 }, req: ['sabliers'] },
  { id: 'germes', name: 'L\'usine qui se construit', desc: 'Débloque le Germe d\'usine : il améliore tes machines tout seul.', branch: 'clan', rank: 132, cost: { paradoxe: 30, matprog: 8000 }, req: ['matiere', 'boucles'] },
  { id: 'eternels', name: 'La forge perpétuelle', desc: 'Débloque la Forge perpétuelle et ses éclats d\'éternité.', branch: 'ateliers', rank: 132, cost: { paradoxe: 40, instant: 200 }, req: ['boucles'] },
  { id: 'hier', name: 'Partir hier', desc: 'Ton chef arrive avant d\'être parti : 3 fois plus vite, et il voit 16 cases plus loin.', branch: 'chef', rank: 132, cost: { instant: 250, paradoxe: 20 }, req: ['comete', 'boucles'], hero: { speed: 3, sight: 16 } },
  { id: 'toujours', name: 'La maison de toujours', desc: 'Débloque la Maison de toujours (400 000 villageois par niveau).', branch: 'clan', rank: 133, cost: { paradoxe: 80, eternite: 10 }, req: ['citesmonde', 'eternels'] },
  { id: 'chantier18', name: 'Déjà bâti', desc: 'Les bâtisseurs se souviennent d\'avoir fini : cinq fois plus vite.', branch: 'clan', rank: 133, cost: { instant: 400, paradoxe: 60 }, req: ['chantier17', 'germes'], build: 800, walk: 6 },
  { id: 'memoiredusable', name: 'La mémoire du sable', desc: 'Tous les ateliers vont moitié plus vite.', branch: 'ateliers', rank: 133, cost: { eternite: 30, instant: 400 }, req: ['eternels', 'matiere'] },
  // --- la Genèse (rangs 138 à 141)
  { id: 'lois', name: 'Les lois', desc: 'Débloque la Table des lois et les Dix-neuf galets.', branch: 'clan', rank: 138, cost: { eternite: 25, instant: 300, livre: 3000 }, req: ['memoiredusable', 'chantier18'] },
  { id: 'etincelles', name: 'Les étincelles', desc: 'Débloque la Couveuse.', branch: 'ateliers', rank: 139, cost: { loi: 12, eternite: 25 }, req: ['lois'] },
  { id: 'trace', name: 'Suivre la fumée', desc: 'Ton chef sait toujours où est le feu : 3 fois plus vite, et il voit 18 cases plus loin.', branch: 'chef', rank: 139, cost: { loi: 8, instant: 300 }, req: ['hier', 'lois'], hero: { speed: 3, sight: 18 } },
  { id: 'souffle', name: 'Le souffle', desc: 'Débloque le Soufflet et la Première aurore (12 000 000 ⚡).', branch: 'ateliers', rank: 140, cost: { etincelle: 80, loi: 15 }, req: ['etincelles'] },
  { id: 'veines19', name: 'Rien ne s\'épuise', desc: 'Tous les récolteurs vont deux fois plus vite.', branch: 'recolte', rank: 140, cost: { loi: 20, etincelle: 60 }, req: ['etincelles', 'lois'] },
  { id: 'foyers', name: 'Le Foyer', desc: 'Débloque le Foyer (2 000 000 villageois par niveau).', branch: 'clan', rank: 141, cost: { braise: 4, loi: 15 }, req: ['toujours', 'souffle'] },
  { id: 'echos', name: 'Les échos', desc: 'Chaque grand projet achevé ici résonne deux fois plus fort dans tes autres univers (+ 10 % au lieu de + 5 %).', branch: 'clan', rank: 141, cost: { braise: 5, etincelle: 120 }, req: ['souffle'] },
  // --- anciens métiers, terres lointaines
  { id: 'dragues', name: 'Les dragues', desc: 'Débloque la Drague : l\'argile par la force des moulins.', branch: 'recolte', rank: 27, cost: { planche: 1500, corde: 800, barre: 400 }, req: ['engrenages'] },
  { id: 'souterrains', name: 'Les souterrains', desc: 'Débloque le Souterrain : 12 cases sous terre, même sous une rivière ou une montagne.', branch: 'transport', rank: 35, cost: { moellon: 6000, planche: 3000, laiton: 200 }, req: ['pontspierre', 'laiton'] },
  { id: 'scievap', name: 'Scies et pelles à vapeur', desc: 'Débloque la Scierie forestière et la Carrière à vapeur : bois, pierre et silex en grand.', branch: 'recolte', rank: 43, cost: { acier: 1200, brique: 3000, coke: 600 }, req: ['chaudieres'] },
  { id: 'expeditions', name: 'Les expéditions', desc: 'Débloque le Puits de gaz (toundra) et la Carrière volcanique (Terres de feu) : ces terres ont enfin quelque chose à offrir.', branch: 'recolte', rank: 51, cost: { livre: 1500, outilf: 1200, essence: 800 }, req: ['geologues', 'derricks'] },
  { id: 'excavatrices', name: 'Les excavatrices', desc: 'Débloque l\'Abatteuse, l\'Excavatrice à godets, la Drague électrique et la Ferme fruitière.', branch: 'recolte', rank: 60, cost: { moteurel: 80, caoutchouc: 2000, acier: 6000 }, req: ['moteursel', 'scievap'] },
  { id: 'metros', name: 'Le métro', desc: 'Débloque le Grand souterrain : 30 cases sous terre.', branch: 'transport', rank: 60, cost: { moteurel: 60, ampoule: 1500, moellon: 8000 }, req: ['souterrains', 'moteursel', 'ampoules'] },
  { id: 'fourstunnel', name: 'Le feu continu', desc: 'Débloque la Tuilerie à feu continu : les briques par milliers.', branch: 'ateliers', rank: 43, cost: { brique: 2500, coke: 500, acier: 600 }, req: ['chaudieres'] },
  { id: 'rotatives', name: 'La rotative', desc: 'Débloque la Papeterie à vapeur et la Rotative : le papier et les livres en masse.', branch: 'ateliers', rank: 44, cost: { papier: 3000, livre: 800, tole: 300 }, req: ['laminoir'] },
  { id: 'fourselec', name: 'Les fours électriques', desc: 'Débloque le Four à bassin, la Cimenterie, la Scie à pierre et la Boulangerie industrielle.', branch: 'ateliers', rank: 59, cost: { bobine: 200, brique: 4000, acier: 3000 }, req: ['electricite', 'cablage'] },
  { id: 'vaisseau', name: 'La navette', desc: 'Ton chef a sa navette : elle survole tout, la plus rapide des montures, et voit 8 cases plus loin.', branch: 'chef', rank: 99, cost: { fusee: 6, ergol: 1500, supra: 800 }, req: ['exosquelette', 'fusees', 'dragon'], hero: { sight: 8, shuttle: true } },
];
export const TECH: Record<TechId, TechDef> = Object.fromEntries(TECHS.map(t => [t.id, t])) as Record<TechId, TechDef>;
/** Place de chaque découverte dans l'arbre affiché (son « parent » visuel) ; les autres prérequis sont en pointillés. */
export const TECH_PARENT: Partial<Record<TechId, string>> = {
  selve: 'clefs', ambres: 'selve', tempsambre: 'ambres',
  lois: 'chantier18', etincelles: 'lois', trace: 'hier', souffle: 'etincelles', veines19: 'immobile', foyers: 'toujours', echos: 'souffle',
  sabliers: 'granderoute', matiere: 'sabliers', immobile: 'puitsnuit', boucles: 'sabliers', germes: 'matiere', eternels: 'boucles', hier: 'comete', toujours: 'citesmonde', chantier18: 'chantier17', memoiredusable: 'eternels',
  clefs: 'salve', filaments: 'coeurs', puitsnuit: 'phares', citesmonde: 'astres', devoreuses: 'lasers', comete: 'grandvaisseau', granderoute: 'clefs', chantier17: 'chantier16', concorde: 'aurore',
  voiles: 'semences', canons: 'flotte', phares: 'miroirs', collision: 'voiles', neutron: 'collision', astres: 'biodomes', grandvaisseau: 'boussole', coeurs: 'neutron', salve: 'canons', chantier16: 'chantier15', aurore: 'exil',
  optronique: 'cristaux', puces: 'orichalques', logique: 'resonance', informatique: 'puces', solaire: 'logique', drones: 'rivieres', realite: 'dragon', ordinateurs: 'informatique', fabnums: 'ordinateurs', volrapide: 'drones', connectees: 'mages', reseau: 'benediction', ia: 'fabnums', autochoix: 'logique', grappes: 'solaire', essaim: 'volrapide', chantier12: 'chantier11',
  nanotubes: 'ia', ossature: 'autochoix', cryogenie: 'nanotubes', holos: 'nanotubes', lasers: 'grappes', fusion: 'grappes', vactubes: 'essaim', megablocs: 'connectees', fermes: 'serres', hauteur: 'ossature', exosquelette: 'realite', androides: 'holos', sansfin: 'hauteur', immersion: 'reseau', chantier13: 'chantier12',
  ergols: 'androides', fusees: 'vactubes', apesanteur: 'ergols', cristauxp: 'apesanteur', miroirs: 'fusion', tournuages: 'megablocs', satellites: 'vaisseau', cargos: 'fusees', chantier14: 'chantier13', vuedenhaut: 'immersion', vaisseau: 'exosquelette',
  navires: 'cargos', cendre: 'miroirs', givre: 'cendre', foudremonde: 'cendre', foudrecage: 'foudremonde', helium: 'givre', verdance: 'givre', biodomes: 'tournuages', semences: 'cristauxp', flotte: 'navires', chantier15: 'chantier14', exil: 'vuedenhaut', boussole: 'satellites',
  fourstunnel: 'chaudieres', rotatives: 'laminoir', fourselec: 'electricite', dragues: 'glaise', souterrains: 'pontspierre', scievap: 'chaudieres', expeditions: 'derricks', excavatrices: 'scievap', metros: 'souterrains',
  telluriques: 'fission', cristaux: 'semicond', alchimie: 'cristaux', orichalques: 'cristaux', runes: 'alchimie', elixirs: 'cites', magie1: 'jetpack', portails: 'magnetique', rivieres: 'magnetique', golems: 'cites', mages: 'cites', resonance: 'telluriques', magie2: 'magie1', magie3: 'magie2', dragon: 'magie1', chantier11: 'chantier10', benediction: 'television',
  radio: 'bauxite', betons: 'usines', enrichissement: 'radio', semicond: 'arcs', fission: 'turbines', retraitement: 'enrichissement', robots: 'semicond', magnetique: 'tapis', trainatome: 'tramways', cites: 'gratteciels', serres: 'assolement', surgen: 'fission', chantier10: 'chantier9', television: 'cites', jetpack: 'telegraphe',
  geologues: 'minesvap', derricks: 'geologues', raffinage: 'laminoir', oleoducs: 'rails', petrochimie: 'raffinage', moteurs: 'pistons', asphaltes: 'voies', craquage: 'raffinage', automobile: 'trains', diesel: 'compound', foreuses: 'derricks', tours: 'immeubles', avion: 'ballon', aerodromes: 'automobile', chantier8: 'chantier7', autocars: 'tours', electricite: 'machines', cablage: 'petrochimie', bauxite: 'geologues', ampoules: 'electricite', moteursel: 'moteurs', turbines: 'bauxite', accus: 'cablage', arcs: 'convertisseur', usines: 'moteursel', tapis: 'asphaltes', tramways: 'diesel', gratteciels: 'autocars', tesla: 'turbines', chantier9: 'chantier8', telegraphe: 'avion',
  galeries: 'etais', chevalements: 'galeries',
  chaudieres: 'acier', coke: 'prospection', laminoir: 'chaudieres', convertisseur: 'chaudieres', minesvap: 'chevalements', pistons: 'laminoir', rails: 'laminoir', immeubles: 'hotels', chantier7: 'chantier6', machines: 'pistons', trains: 'rails', tunnels: 'rails', compound: 'trains', vapeurs2: 'immeubles', ballon: 'voile',
  pas1: 'root', cheval: 'pas2', regard2: 'regard1', pirogue: 'radeau',
  mines: 'pic', routes: 'rondins', etais: 'mines', charbon: 'four', fonte: 'charbon',
  prospection: 'mines', tourbe: 'prospection', moulins: 'irrigation', engrenages: 'charron', minoterie: 'meunerie', verre: 'chaux', scieries: 'scie', acier: 'affinage', sculpture: 'moellons', voile: 'pirogue',
  vitraux: 'verre', cloches: 'acier', colombages: 'insulae', chantier5: 'chantier4', assolement: 'annone',
  corderie: 'fibres', charron: 'affinage', caravanes: 'charron',
  laiton: 'acier', papier: 'minoterie', ressorts: 'engrenages', horlogerie: 'ressorts', imprimerie: 'papier', optique: 'verre', lunettes: 'optique', hotels: 'colombages', cartes2: 'voile', chantier6: 'chantier5', caravanes2: 'hotels', irrigation: 'charron', puits: 'moellons', chaux: 'fourneau', char: 'etriers', meunerie: 'irrigation', briques: 'chaux',
  aqueducs: 'irrigation', chantier4: 'chantier3', boulangerie: 'meunerie', mortier: 'briques', voies: 'chaussees', fontaines: 'aqueducs', insulae: 'maisonspierre', annone: 'conserves', chariots3: 'chariots2', fourneau: 'forge', scie: 'b:bucheron', moellons: 'etais', etriers: 'cheval', chaussees: 'routes', charpente: 'grenier2', chantier3: 'chariots',
  pontspierre: 'ponts', maisonspierre: 'familles4', cartes: 'regard2', hautfourneau: 'affinage', chariots2: 'chantier3', conserves: 'maisonspierre',
  chemins: 'b:sentier', silex: 'b:carriere', familles: 'root', hache: 'b:bucheron', paniers: 'b:cueilleur', rondins: 'battu', familles3: 'familles2',
};
export const BRANCHES: { id: Branch; name: string }[] = [
  { id: 'transport', name: 'Transport' }, { id: 'recolte', name: 'Récolte' }, { id: 'ateliers', name: 'Ateliers' }, { id: 'clan', name: 'Clan' }, { id: 'chef', name: 'Chef' },
];
export const RANKS = 37;
/** Rangs de chaque âge : la préhistoire a les rangs 1 à 5, l'âge du bronze 6 à 9, puis 8 rangs par âge (le fer : 10 à 17). */
export const AGE_RANKS = [{ first: 1, last: 5 }, { first: 6, last: 9 }, ...Array.from({ length: 17 }, (_, i) => ({ first: 10 + i * 8, last: 17 + i * 8 }))];
export const AGE_NAMES = ['la préhistoire', 'l\'âge du bronze', 'l\'âge du fer', 'l\'âge des empires', 'le Moyen Âge', 'la Renaissance', 'l\'âge de la vapeur', 'l\'âge du pétrole', 'l\'âge de l\'électricité', 'l\'âge de l\'atome', 'l\'âge des arcanes', 'l\'âge du numérique', 'l\'ère néo', 'l\'âge de l\'espace', 'l\'âge des planètes', 'l\'âge des étoiles', 'l\'âge galactique', 'l\'âge de l\'impossible', 'la Genèse'];
export const ageOfRank = (rank: number) => AGE_RANKS.findIndex(a => rank >= a.first && rank <= a.last);
/** Ce que chaque âge apporte de neuf, en une phrase (écran d'entrée dans un âge). */
export const AGE_INTRO: string[] = [
  'Tout se fait à la main. Puis une hutte, un sentier, et le premier objet arrive tout seul.',
  'La montagne s\'ouvre : deux minerais, un feu de charbon, et le métal coule. Ton chef monte à cheval.',
  'La chaleur. Un fourneau froid ne vaut rien : garde-les brûlants, sans jamais les laisser manquer.',
  'L\'eau qui coule. Norias, canaux et aqueducs arrosent les champs et font tourner la ville.',
  'La force. Le vent et la rivière entraînent des arbres de bois qui font tourner les machines.',
  'Les ressorts. La force se garde, les horloges battent, les livres circulent.',
  'La pression. Des chaudières, des tuyaux, et bientôt des trains sur tes propres voies.',
  'Le raffinage. Un seul liquide noir, trois produits à la fois, et aucun ne doit rester en plan.',
  'Le réseau. Des fils, une tension à tenir, et la nuit recule enfin.',
  'La réaction. Une chaleur énorme à dompter, des déchets à emmener loin, et des robots pour t\'aider.',
  'Le mana. Des lignes de lumière sous tes pieds, des runes à graver jusque sur tes plus vieilles huttes.',
  'La logique. Donne des règles à tes machines, et laisse les drones porter le reste : les sentiers s\'envolent.',
  'La hauteur. Ajoute des étages à tes ateliers et à tes maisons : la ville monte, et le sol respire.',
  'L\'orbite. Assemble une station module par module, là où ni le poids ni la nuit n\'existent.',
  'Les mondes. Quatre planètes, quatre règles : ce qui marche sur l\'une tue sur l\'autre.',
  'Le soleil. Range tes voiles autour de lui, puis décide où va chaque rayon.',
  'Les routes. Ouvre des trous de ver, mais compte : chacun ne laisse passer qu\'un certain débit.',
  'Le temps. Fais des instants, puis dépense-les : toute la vallée vit plus vite. Au clan de choisir quand.',
  'Allumer. Il faut des lois, une étincelle, et du bois. Surtout du bois.',
];
/** Étages : nanotubes par case et par niveau ajouté, et ce qui peut monter. */
export const FLOOR_NANO = 8;
export const canRise = (t: BuildingId) => { const k = BUILDINGS[t].kind; return k === 'machine' || k === 'house' || k === 'server'; };
/** Un rang du savoir s'ouvre avec l'étape correspondante du grand projet (rang 1 dès le début). */
export const rankOpen = (rank: number, stage: number, project: number) => {
  const a = ageOfRank(rank); if (a < 0) return false;
  return project > a || (project === a && rank - AGE_RANKS[a].first <= stage);
};
/** « étape 3 de la préhistoire », « début de l'âge du bronze »… */
export const rankLabel = (rank: number) => {
  const a = Math.max(0, ageOfRank(rank)), k = rank - AGE_RANKS[a].first, age = AGE_NAMES[a];
  const de = age.startsWith('le ') ? `du ${age.slice(3)}` : `de ${age}`; // « du Moyen Âge »
  return k === 0 ? `début ${de}` : `étape ${k + 1} ${de}`;
};
/** « au début de l'âge du bronze », « à l'étape 3 de la préhistoire ». */
export const rankWhen = (rank: number) => { const l = rankLabel(rank); return l.startsWith('début') ? `au ${l}` : `à l'${l}`; };

// ------------------------------------------------------------------------------------------------ le chef du clan
/** Le chef suit la caméra et découvre la carte. Il va plus vite à chaque âge (à pied, puis à cheval, en vélo…). */
/** Le chef de base (à pied) ; le savoir (branche Chef) le rend plus rapide, lui donne un radeau, un cheval… */
export const HERO = { speed: 2.4, sight: 7, horse: 2.0 };

// ------------------------------------------------------------------------------------------------ lieux à découvrir
/**
 * Vestiges des anciens (assez courants, dans la vallée), cachés sous le brouillard. Ce ne sont PAS les civilisations
 * perdues d'AGES.md : celles-là sont rarissimes et très loin, au-delà des montagnes (régions ouvertes plus tard). Les trouver ne donne rien d'emblée : il faut les
 * restaurer en y amenant des ressources par des sentiers (comme les chantiers des grands projets). Elles viennent
 * d'époques très différentes — certaines bien plus avancées que le clan…
 */
export type CityId = 'atlantide' | 'nains' | 'sylvains' | 'soleil' | 'temps' | 'monolithes';
export type WonderId = 'premierjardinier' | 'vieuxsat' | 'templelave' | 'dormeur' | 'phareciel' | 'meregraine';
export type SourceId = 'coeurselve' | 'grandeepave' | 'grandvolcan' | 'oeilblizzard' | 'coeurorage' | 'mereronce';
export type PlaceId = SourceId | WonderId | CityId | 'grotte' | 'campement' | 'source' | 'bosquet' | 'gue' | 'menhir';
export interface PlaceDef { id: PlaceId; name: string; era: string; desc: string; done: string; need: Cost; mult?: [Mult, number]; housing?: number; gift?: Cost;
  /** Cité perdue (5 × 5) et ses dons : repas et naissances, courant des centrales, heures d'absence comptées. */
  city?: boolean;
  /** Merveille d'un autre monde : son don vaut pour tous les mondes. */
  wonder?: boolean;
  /** Source du péril de ce monde : la dompter y met fin. */
  source?: boolean; eat?: number; birth?: number; elec?: number; offline?: number }
export const PLACES: Record<PlaceId, PlaceDef> = {
  grandeepave: { id: 'grandeepave', name: 'La grande épave', era: 'un vaisseau trop grand', desc: 'Il se défait depuis mille ans, et ses morceaux retombent sur ta station. Il faut l\'amarrer, et le recoudre.', done: 'L\'épave ne perd plus rien : plus jamais de pluie de débris. Et ses soutes étaient pleines : les foreuses de la station vont deux fois plus vite.', need: { alu: 8000, nanotube: 3000, robot: 200, alliagez: 800 }, source: true },
  grandvolcan: { id: 'grandvolcan', name: 'Le grand volcan', era: 'le cœur de Cendre', desc: 'C\'est lui qui gronde. On peut lui apprendre à respirer doucement, avec du froid et beaucoup de tuyaux.', done: 'Le volcan ronronne : plus jamais d\'éruption. Tes Puits de magma donnent le double, et la lave ne fait plus fondre que ce qui la touche.', need: { helium3: 2000, orichalque: 2000, beton: 15000, alliagez: 1000 }, source: true },
  oeilblizzard: { id: 'oeilblizzard', name: 'La porte du vent', era: 'le pôle de Givre', desc: 'Une fente dans la glace, d\'où sort tout le vent du monde. Elle ferme mal.', done: 'La porte est fermée : plus jamais de blizzard. Tes Foyers chauffent 4 cases plus loin.', need: { iridium: 2500, eclair: 1000, charbon: 10000, supra: 4000 }, source: true },
  coeurorage: { id: 'coeurorage', name: 'Le cœur de l\'orage', era: 'deux milliards d\'années de colère', desc: 'Une boule de lumière prise dans un cercle de pierres. Elle ne demande qu\'à être écoutée.', done: 'L\'orage a trouvé son rythme : l\'œil ne viendra plus. Tes Paratonnerres donnent le double.', need: { iridium: 2000, helium3: 1500, cristalpur: 1000, laiton: 5000 }, source: true },
  coeurselve: { id: 'coeurselve', name: 'Le Cœur de Selve', era: 'la forêt elle-même', desc: 'Tout ce qui mord ici obéit à ce cœur. Tant que le nid mère le garde, il n\'écoute personne. Après, il voudra bien parler.', done: 'La forêt t\'a reconnu. Les nids se sont ouverts en fleurs, plus rien n\'attaque, et tes machines y vont deux fois plus vite.', need: { ambre: 1500, seve: 12000, biogel: 6000, elixir: 4000 }, source: true },
  mereronce: { id: 'mereronce', name: 'La mère des ronces', era: 'la première plante', desc: 'Elle a poussé pour protéger ce monde, et ne sait plus s\'arrêter. Il faut lui expliquer.', done: 'La Ronce vous a reconnus : elle n\'attaquera plus. Près d\'une Jardinerie, tes machines grandissent jusqu\'à trois fois leur vitesse.', need: { eclair: 2500, elixir: 2000, helium3: 1500, robot: 500 }, source: true },
  vieuxsat: { id: 'vieuxsat', name: 'Le vieux satellite', era: 'personne ne se souvient', desc: 'Il tourne là depuis plus longtemps que le clan. Son voyant clignote encore, une fois par an.', done: 'Il retrouve la voix, et ses cartes du ciel : tous tes sentiers vont 20 % plus vite, sur tous les mondes.', need: { alu: 2000, puce: 400, supra: 300 }, mult: ['path', 0.2], wonder: true },
  templelave: { id: 'templelave', name: 'Le temple sous la lave', era: 'ceux qui aimaient la chaleur', desc: 'Des marches de basalte descendent dans le rouge. En bas, une porte tiède.', done: 'Leurs forgerons avaient des secrets : tous tes ateliers vont 25 % plus vite, sur tous les mondes.', need: { iridium: 1500, orichalque: 600, beton: 3000 }, mult: ['craft', 0.25], wonder: true },
  dormeur: { id: 'dormeur', name: 'Le dormeur de glace', era: 'une bête sans nom', desc: 'Quelque chose de très grand dort sous la glace. On entend son cœur : un coup toutes les dix minutes.', done: 'Il a ouvert un œil, a trouvé le clan sympathique, et s\'est rendormi. Repas : 15 % de moins, sur tous les mondes.', need: { helium3: 1200, elixir: 400, charbon: 5000 }, eat: 0.15, wonder: true },
  phareciel: { id: 'phareciel', name: 'Le phare du ciel', era: 'des marins sans mer', desc: 'Une tour au bord de l\'abîme, faite pour guider des bateaux qui ne flottaient sur rien.', done: 'Son feu éclaire de nouveau l\'orage : toutes tes centrales donnent 25 % de plus, sur tous les mondes.', need: { eclair: 1500, verre: 2000, laiton: 1500 }, elec: 0.25, wonder: true },
  premierjardinier: { id: 'premierjardinier', name: 'Le premier jardinier', era: 'avant les épines', desc: 'Une statue de bois, un arrosoir à la main. Quelqu\'un a essayé de vivre ici, bien avant toi, et sans se battre.', done: 'Il a relevé la tête. Sur tous les mondes, tes ateliers vont 25 % plus vite.', need: { ambre: 600, elixir: 3000, bois: 20000 }, mult: ['craft', 0.25], wonder: true },
  meregraine: { id: 'meregraine', name: 'La mère des graines', era: 'le tout premier jardin', desc: 'Une graine grande comme une maison. Elle attend qu\'on lui dise qu\'il fait beau.', done: 'Elle a germé dans la nuit : tous tes récolteurs vont 25 % plus vite, sur tous les mondes.', need: { biogel: 1500, elixir: 600, bois: 10000 }, mult: ['extract', 0.25], wonder: true },
  grotte: { id: 'grotte', name: 'Sanctuaire peint', era: 'une préhistoire oubliée', desc: 'Une grotte effondrée aux parois couvertes de peintures.', done: 'Les anciens y retrouvent l\'inspiration : les découvertes coûtent 25 % de moins.', need: { pierre: 300, bois: 200 }, mult: ['research', 0.33] },
  campement: { id: 'campement', name: 'Comptoir englouti', era: 'un âge du bronze disparu', desc: 'Les restes d\'un comptoir marchand à moitié enterré, plein de jarres scellées.', done: 'Les jarres retrouvées sont rapportées au camp.', need: { bois: 300, pierre: 150, corde: 20 }, gift: { bois: 400, pierre: 300, outil: 60, corde: 40, poterie: 30 } },
  source: { id: 'source', name: 'Thermes oubliés', era: 'un empire ancien', desc: 'Des bassins de pierre où coule encore une source chaude.', done: 'Des familles viennent s\'installer près des thermes : 6 logements de plus.', need: { pierre: 500, argile: 120 }, housing: 6 },
  bosquet: { id: 'bosquet', name: 'Jardin suspendu', era: 'un peuple de jardiniers oublié', desc: 'Des terrasses de pierre envahies par des arbres immenses.', done: 'Le clan apprend à mieux récolter : +15 % pour les huttes, carrières et mines.', need: { bois: 300, baies: 300, fibres: 150 }, mult: ['extract', 0.15] },
  gue: { id: 'gue', name: 'Pont des géants', era: 'un âge du fer légendaire', desc: 'Les piles d\'un pont de pierre gigantesque, effondré dans la rivière.', done: 'Les porteurs connaissent de meilleurs chemins : sentiers +15 %.', need: { pierre: 600, bois: 300 }, mult: ['path', 0.15] },
  menhir: { id: 'menhir', name: 'Machine des anciens', era: 'un âge que personne ne connaît', desc: 'Des engrenages de métal rongés, enfouis sous une pierre dressée. D\'où viennent-ils ?', done: 'Les artisans comprennent quelques rouages : ateliers +15 %.', need: { pierre: 400, outil: 80, corde: 40 }, mult: ['craft', 0.15] },
  atlantide: { id: 'atlantide', city: true, name: 'Cité engloutie', era: 'un peuple de la mer', desc: 'Des coupoles de nacre à moitié enfouies, comme si la mer s\'était retirée d\'un coup en les oubliant là.', done: 'Les courants d\'autrefois coulent de nouveau sous tes chemins : tous les sentiers, routes et tapis vont 25 % plus vite.', need: { moellon: 2000, corde: 800, bronze: 400, verre: 300 }, mult: ['path', 0.25] },
  nains: { id: 'nains', city: true, name: 'Halls des profondeurs', era: 'un royaume sous la montagne', desc: 'Une porte de vingt coudées, gravée de marteaux. Derrière, des escaliers qui descendent sans fin.', done: 'Les anciens maîtres mineurs partagent leurs galeries : récolteurs et mines vont 30 % plus vite.', need: { barre: 1000, outilf: 500, moellon: 1500, charbon: 1200 }, mult: ['extract', 0.3] },
  sylvains: { id: 'sylvains', city: true, name: 'Sanctuaire vivant', era: 'un peuple qui faisait pousser ses maisons', desc: 'Des arbres ont été tressés en salles, en ponts, en berceaux. Ils ont soif depuis des siècles.', done: 'Les villageois mangent 20 % de moins, les naissances sont 50 % plus fréquentes, et 100 familles peuvent s\'installer ici.', need: { bois: 4000, fibres: 2000, baies: 3000, poterie: 400 }, eat: 0.2, birth: 0.5, housing: 100 },
  soleil: { id: 'soleil', city: true, name: 'Ville du soleil', era: 'une cité qui vivait de lumière', desc: 'Des miroirs ternis, tous tournés vers le même point du ciel. Un seul brille encore.', done: 'Les miroirs renvoient la lumière sur toute la vallée : toutes tes centrales, de l\'éolienne au réacteur, donnent 25 % de courant de plus.', need: { brique: 2500, verre: 1000, laiton: 400 }, elec: 0.25 },
  temps: { id: 'temps', city: true, name: 'Tour des heures', era: 'des gardiens qui comptaient les siècles', desc: 'Une horloge haute comme une colline, arrêtée à midi. Ou à minuit.', done: 'L\'horloge repart, et elle veille pour toi : ton usine travaille maintenant jusqu\'à 24 h pendant ton absence, au lieu de 12.', need: { rouage: 600, horloge: 80, livre: 600, moellon: 2000 }, offline: 12 },
  monolithes: { id: 'monolithes', city: true, name: 'Cercle des monolithes', era: 'personne ne sait qui, ni d\'où', desc: 'Des blocs noirs, parfaitement lisses, que la poussière évite. Ils bourdonnent quand on s\'approche.', done: 'Ils parlent enfin : ateliers 15 % plus rapides, et découvertes moins chères.', need: { taille: 1500, acier: 1500, lentille: 300 }, mult: ['craft', 0.15] },
};
/** Les vestiges de la vallée (6), et les cités perdues, très loin du camp (quelques-unes seulement par monde). */
export const PLACE_IDS = (Object.keys(PLACES) as PlaceId[]).filter(p => !PLACES[p].city && !PLACES[p].wonder && !PLACES[p].source);
export const SOURCE_IDS = (Object.keys(PLACES) as PlaceId[]).filter(p => PLACES[p].source);
export const WONDER_IDS = (Object.keys(PLACES) as PlaceId[]).filter(p => PLACES[p].wonder);
export const CITY_IDS = (Object.keys(PLACES) as PlaceId[]).filter(p => PLACES[p].city) as CityId[];
export const placeSize = (id: PlaceId) => PLACES[id].city ? 5 : 3;
