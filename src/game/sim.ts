/**
 * Simulation de l'usine : bâtisseurs et chantiers, extraction, sentiers, carrefours, réserves, ateliers, camp,
 * grand projet, savoir du clan, éclaireurs et brouillard.
 * Tout avance par pas de temps : la même boucle sert en jeu et pour rattraper le temps passé hors ligne.
 */
import {
  BUILDER_RANGE, OUTPOSTS, POP, BUILDINGS, BuildingId, CAMP_LEVELS, NodeId, footprint, canReplace, Cost, HERO, ITEM_ORDER, ITEMS, ItemId, Mult, NODES, PlaceId, PLACES, placeSize, PROJECTS, rankOpen,
  RESERVE_CAP, Recipe, rankWhen, TECH, TechId, VEIN_AGE, digK, LOCOS, WAGON_CAP, HIDDEN_BY, LIQUIDS, BuildingDef,
} from './data';
import { Flora, FloraS } from './flora';
import { chapterFx, CHAPTERS, MAX_CH, OUVRAGE, OuvState } from './ouvrages';
import { earthReq, grandfather, inWorld, LFx, LT, LTech, nodeFor, treeOf } from './localtech';
import { canRise, FLOOR_NANO } from './data';
import { CHALLENGES } from './challenges';
import { nightAt } from './night';
import { Law, LawId, LAWS } from './universe';
import { betterThan, jokerOk, newTime, SPEEDS, timeCost, TimeS } from './time';
import { boostCost, Flow, flows, Galaxy, openCost, PeopleId, PEOPLES, starMap } from './galaxy';
import { ardor, Dyson, lightOf, newDyson, RINGS, sails } from './dyson';
import { Ext, PERIL_EVERY, PERIL_FIRST, PERIL_WARN, perilDur, perilLv, PerilState, Route, WorldId, WORLDS } from './worlds';
import { leyAround, leyAt, RUNE_MANA, RuneId, RUNES, SpellId, SPELLS } from './arcane';
import { BIOMES, BIOME_ORDER, BiomeId, Col, groundAt, H, heroBlocked, INFINITE, isMountain, isWater, NODE_IDS, nodeAt, placeAt, richAt, W, World, WorldKind } from './world';
const AW = 256; // fenêtre de recherche du chemin du chef

export type Dir = 0 | 1 | 2 | 3; // est, sud, ouest, nord
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/**
 * Travail en attente sur un bâtiment, fait par un bâtisseur : construction, remplacement par une machine plus
 * performante (`to` : l'ancienne continue de travailler jusqu'à la fin du chantier) ou démontage.
 */
export interface Job { k: 'build' | 'del' | 'up'; w: number; total: number; to?: BuildingId }
export interface Building {
  id: number; type: BuildingId; x: number; y: number; dir: Dir; level: number;
  prog: number; out: ItemId | null; buf: Cost;
  item?: ItemId | null; t?: number;   // sentier / carrefour : objet porté et avancement sur la tuile
  from?: Dir; rr?: number;            // carrefour : sens d'arrivée, tour de rôle ; réserve : tour de rôle
  ff?: (ItemId | null)[];              // carrefour : ressource réservée à chaque sortie (par sens absolu E, S, O, N ; null = le reste)
  res?: ItemId; n?: number;           // extracteur : ressource exploitée et nombre de ressources (mis en cache)
  job?: Job;
  hp?: number; br?: 1;                // Selve : solidité qui reste (absent : intact), hors service
  f?: ItemId;                         // sortie du camp, trieur : ressource choisie
  ja?: Slot | null; jb?: Slot | null; // croisement : un objet par axe (est-ouest, nord-sud)
  v?: number;                         // carrefour, trieur, passerelle : vitesse du sentier qui les alimente
  q?: ItemId[];                       // passerelle : objets en attente
  ruin?: PlaceId;                     // ruine : quel lieu des anciens
  ox?: Cost;                          // atelier : ce qu'il a fini et qui attend de sortir, en plus de `out` (recettes à plusieurs objets ou produits)
  h?: number;                         // fourneau : chaleur (0 froid à 1 brûlant)
  /** Comptoir : la caravane (en route vers le camp, au camp, ou de retour), sa charge et le temps qui reste. */
  car?: { ph: 'aller' | 'camp' | 'retour'; t: number; load: Cost; wait?: number; to?: number; dry?: boolean }; // comptoir : caravane ; gare : train (to = gare d'arrivée)
  st?: 'charge' | 'decharge';
  ob?: Cost;                           // gare : ce que les trains y ont déchargé (vers le camp ou la flèche)
  lv?: number;                         // réacteur : puissance réglée (0 à 4, par quarts)
  pw?: number;                         // réacteur : part de sa puissance qu'il donne en ce moment
  ru?: RuneId;                         // rune gravée (atelier ou récolteur)
  rx?: number;                         // rune : avance du bonus (abondance, sobriété)
  pl?: number;                         // portail : son jumeau
  scram?: number;                      // réacteur : arrêt d'urgence, secondes qui restent
  ri?: number;                         // atelier à plusieurs modèles : le modèle choisi
  o8?: number;                         // voie à sens unique : sens de la flèche (0 = est, sens des aiguilles d'une montre)          // gare de marchandises : chargement (par défaut) ou déchargement
  /** Pas de tir : la fusée au sol, qui monte ou qui redescend, ce qu'elle porte, et depuis quand elle attend. */
  rk?: { ph: 'sol' | 'monte' | 'descend'; t: number; load: Cost; w: number };
  lg?: Rule;                           // programme : règle de marche
  dr?: boolean;                        // servi par les drones d'une ruche
  au?: boolean;                        // choisit seul son modèle (servi par drones)
  off?: boolean;                       // mis en veille par son programme
  jo?: ItemId;
  vg?: number;                               // Verdance : -1 étouffé par les lianes, 1 grandi
  zap?: number;                              // Foudre : secondes d'arrêt qui restent
  stall?: number; why?: '' | 'full' | 'need'; // bâtiment à l'arrêt, et pourquoi (pour l'afficher)
}
/** Programme d'une machine : elle travaille seulement si le camp a moins (ou plus) de `p` % de sa place en `i`. */
export interface Rule { i: ItemId; w: '<' | '>'; p: number }
/** Vol d'un drone : de (x0, y0) à (x1, y1) puis retour à vide. `to` : bâtiment servi, ou 0 pour le camp. */
export interface Flight { h: number; x0: number; y0: number; x1: number; y1: number; to: number; it: ItemId; n: number; t: number; d: number; ok?: 1 }
/** Réglages d'un bâtiment qu'une copie garde. */
export interface Cfg { lg?: Rule; dr?: boolean; au?: boolean }
export const cfgOf = (b: Building): Cfg | undefined => b.lg || b.dr || b.au ? { ...(b.lg ? { lg: { ...b.lg } } : {}), ...(b.dr ? { dr: true } : {}), ...(b.au ? { au: true } : {}) } : undefined;
const TK = Symbol('tick'); // dernier pas où un objet est entré sur une case (un symbole n'est pas sauvegardé)
/** Étages d'un bâtiment (ère néo) : son niveau ; le camp a les siens à part. */
export const floors = (b: Building) => b.type === 'camp' ? 1 : b.level || 1;
/** Objet de passage dans un croisement. */
export interface Slot { i: ItemId; t: number; d: Dir; v?: number } // v : vitesse héritée de ce qui l'a apporté
/** Bâtisseur : marche jusqu'à un chantier, y travaille, puis passe au suivant ou rentre au camp. */
export interface Unit { x: number; y: number; job: number | null; ph: 'idle' | 'go' | 'work' | 'home' }
/** Un élément du schéma : ce que le joueur prévoit de construire, avant de lancer les travaux. */
export interface PlanItem { type: BuildingId; x: number; y: number; dir: Dir; f?: ItemId; ff?: (ItemId | null)[]; o8?: number; ri?: number; cfg?: Cfg }
export interface GameState {
  version: number; seed: number; created: number; lastSeen: number; playTime: number;
  dev?: boolean; devInf?: boolean; // mode développeur : tout débloqué ; ressources toujours pleines
  stock: Cost; produced: Cost; made: Cost; used: Cost;
  buildings: Building[]; nextId: number;
  project: number; stage: number; delivered: Cost;
  hints: Record<string, boolean>;
  felled: number[];                          // arbres abattus (index de tuile)
  mana?: number;                             // réserve commune de mana (arcanes)
  fx?: Partial<Record<SpellId, number>>;     // sorts en cours : secondes restantes
  // --- plusieurs mondes (3.0) : la Terre porte les autres dans sa sauvegarde
  worlds?: Partial<Record<WorldId, GameState>>; // la station et les planètes, chacune avec sa carte et son usine
  here?: WorldId;                            // le monde qu'on regarde (absent : la Terre)
  routes?: Route[];                          // routes de vaisseaux
  wid?: WorldId;                             // (sur un autre monde) lequel
  lt?: string[]; lr?: string | null; lpaid?: Record<string, Cost>; // savoir de ce monde : su, choisi, déjà payé
  ouv?: OuvState;                            // grand ouvrage de ce monde : chapitres achevés, ce qui est déjà apporté
  sv?: FloraS;                               // Selve : nids, bêtes, spores
  peril?: PerilState;                        // le péril de ce monde : temps avant, temps restant, combien de fois
  ext?: Ext;                                 // ce que les satellites et les merveilles donnent
  dy?: Dyson;                                // l'essaim de voiles autour du soleil
  laws?: LawId[]; echo?: number;            // lois de cet univers, résonance des autres univers
  tm?: TimeS;                               // vitesse du temps, matière programmable, germes
  gal?: Galaxy;                              // trous de ver ouverts, peuples rencontrés
  fl?: Flight[];                             // drones en vol
  chal?: string[];                           // grands défis accomplis
  far?: number;                              // plus grande distance du chef au camp
  trains?: Train[];                          // les trains (un par remise)
  dug?: number[];                            // terrassement : paires [index de tuile, nouveau sol] (percées, remblais)
  cut: { i: number; w: number }[];           // arbres marqués pour être abattus
  tech: TechId[];
  research: TechId | null;                   // découverte choisie : elle reçoit le surplus que le camp ne peut plus garder
  rpaid: Partial<Record<TechId, Cost>>;      // ce qui a déjà été apporté à chaque découverte
  units: Unit[];
  hero: { x: number; y: number };            // le chef du clan, qui découvre la carte
  reveal: number[];                          // cercles dévoilés : x, y, rayon, x, y, rayon…
  found: PlaceId[];                          // ruines découvertes
  restored: PlaceId[];                       // ruines restaurées (leur bonus est acquis)
  ruins: Partial<Record<PlaceId, Cost>>;     // ce qui a été apporté à chaque ruine
  pop: { n: number; eat: number; hunger: number; birth: number; bread?: number }; // villageois, repas, famine, naissance, repas restants du pain entamé
  plan?: PlanItem[];                         // schéma en cours (gardé dans la sauvegarde)
  mount?: 'pied' | 'cheval' | 'ballon' | 'avion' | 'dragon' | 'navette';      // monture choisie par le joueur
  size?: number;
  gen?: number;                              // façon de semer les gisements (absent : avant la 3.3)
  worldKind?: WorldKind;                     // sorte de monde (absent : vallée fermée, comme avant la 1.8)                             // côté de la carte (448, 576 ou 768)
  cols?: BiomeId[];                          // cols dégagés (régions ouvertes)
  legacyIron?: boolean;                      // partie d'avant la 1.6 : le fer de la vallée reste sous ses mines
}
const isRod = (t: BuildingId) => t === 'paratonnerre' || t === 'grandmat';
export const SAVE_VERSION = 9;
/** Comptoir : place, charge d'une caravane, vitesse (cases par seconde). */
export const DEPOT_CAP = 80, CARAVAN_LOAD = 40, CARAVAN_SPEED = 2.5;
/** Ce que transporte un dépôt : la charrette du comptoir par défaut, le camion d'un relais routier, l'avion d'un aérodrome. */
export const haulOf = (d: BuildingDef) => d.haul || { load: CARAVAN_LOAD, speed: CARAVAN_SPEED, cap: DEPOT_CAP } as NonNullable<BuildingDef['haul']>;
/** Gare de marchandises : place sur le quai, charge d'un train, vitesse (cases par seconde). */
export const STATION_CAP = 160;
/** Un train : rangé dans sa remise (`home`), sur sa ligne de la gare `a` (chargement) à la gare `b` (déchargement). */
export interface Train {
  id: number; home: number; loco: ItemId; wag: number; a?: number; b?: number;
  leg: 'remise' | 'versA' | 'aA' | 'versB' | 'aB' | 'retour'; // où il en est
  p: number[]; s: number;                                     // chemin en cours (cases) et distance parcourue
  load: Cost; wait: number;
  via?: number[]; vi?: number; full?: boolean;                // autres gares de chargement, celle où il en est, part seulement plein
  blocked?: boolean;                                          // attend à quai qu'un train venant en face soit passé
}
/** Sols créés par le terrassement : galerie creusée dans la montagne, remblai de pierre sur l'eau. */
export const G_GALERIE = 15, G_REMBLAI = 16;
/** Bâtisseurs suivis un par un au plus. */
export const UNIT_MAX = 300;
export const BUILDER_SPEED = 2.6; // cases par seconde
export const CUT_WORK = 2.5, CUT_WOOD = 3;
/** Applique à la carte ce que la partie y a changé (arbres abattus). */
export function applyWorldChanges(s: GameState, w: World) {
  for (const i of s.felled) w.node.set(i, 0);
  const dug = s.dug || []; for (let k = 0; k + 1 < dug.length; k += 2) w.ground.set(dug[k], dug[k + 1]); // percées et remblais
  if (s.dev) { s.cols = [...BIOME_ORDER]; w.hidden = []; } // mode développeur : tout ouvert (aussi ce qui arrive après coup)
  // partie d'avant la 1.6 : les veines de fer de la vallée restent autour des mines déjà posées (on ne perd jamais rien)
  if (s.legacyIron) {
    const mines = s.buildings.filter(b => b.type === 'mine' || b.type === 'mine2'), fe = NODE_IDS.indexOf('vfer') + 1;
    for (let k = 0; k < w.legacyIron.length; k += 2) {
      const i = w.legacyIron[k], x = i % W, y = Math.floor(i / W);
      if (mines.some(b => Math.abs(b.x - x) <= 3 && Math.abs(b.y - y) <= 3)) { w.node.set(i, fe); w.rich.set(i, w.legacyIron[k + 1]); }
    }
  }
  // gisements cachés que la partie a déjà découverts
  w.hidden = w.hidden.filter(n => !s.tech.includes(HIDDEN_BY[n]!));
  // une ancienne partie ne perd rien : sous un bâtiment, la montagne (apparue en 0.9) redevient de la terre
  for (const b of s.buildings) { if (!BUILDINGS[b.type] || BUILDINGS[b.type].terrain) continue; for (const [i, j] of footprint(b.type, b.dir).cells) { const k = (b.y + j) * W + b.x + i; if (isMountain(w.ground.get(k))) w.ground.set(k, 1); } }
}

export function newState(seed: number, w: World): GameState {
  const s: GameState = {
    version: SAVE_VERSION, seed, gen: w.gen || 2, created: Date.now(), lastSeen: Date.now(), playTime: 0,
    stock: { baies: 20 }, produced: {}, made: {}, used: {}, buildings: [], nextId: 1, project: 0, stage: 0, delivered: {}, hints: {},
    felled: [], cut: [], tech: [], research: null, rpaid: {}, units: [], hero: { x: w.camp.x + 1.5, y: w.camp.y + 3.5 }, reveal: [w.camp.x + 1.5, w.camp.y + 1.5, 22], found: [], restored: [], ruins: {}, pop: { n: POP.start, eat: 0, hunger: 0, birth: 0 },
  };
  s.buildings.push({ id: s.nextId++, type: 'camp', x: w.camp.x, y: w.camp.y, dir: 1, level: 1, prog: 0, out: null, buf: {} });
  return s;
}

export const add = (c: Cost, id: ItemId, n: number) => { c[id] = (c[id] || 0) + n; };
export const hasAll = (stock: Cost, cost: Cost) => (Object.entries(cost) as [ItemId, number][]).every(([k, v]) => (stock[k] || 0) >= v);
export const pay = (stock: Cost, cost: Cost) => { for (const [k, v] of Object.entries(cost) as [ItemId, number][]) stock[k] = (stock[k] || 0) - v; };
/** Tout ce que donne une fournée : le produit principal et les sous-produits (raffinage). */
export const outputsOf = (r: Recipe): [ItemId, number][] => [[r.output, r.n], ...(Object.entries(r.extra || {}) as [ItemId, number][])];
export const batchOf = (r: Recipe) => { let n = r.n; for (const k in r.extra) n += r.extra[k as ItemId] || 0; return n; };
const entries = (c: Cost) => Object.entries(c) as [ItemId, number][];

/**
 * Cases découvertes : un tableau plein pour un monde fini ; pour le monde infini, des morceaux de 64 × 64 créés
 * quand on découvre (une carte de 65 536 × 65 536 ne tiendrait pas en mémoire).
 */
export class SeenMap {
  private flat: Uint8Array | null = W === INFINITE ? null : new Uint8Array(W * H);
  private parts = new Map<number, Uint8Array>();
  get(x: number, y: number) {
    if (this.flat) return this.flat[y * W + x];
    const c = this.parts.get((y >> 6) * 4096 + (x >> 6)); return c ? c[((y & 63) << 6) | (x & 63)] : 0;
  }
  set(x: number, y: number) {
    if (this.flat) { this.flat[y * W + x] = 1; return; }
    const k = (y >> 6) * 4096 + (x >> 6); let c = this.parts.get(k); if (!c) this.parts.set(k, c = new Uint8Array(4096));
    c[((y & 63) << 6) | (x & 63)] = 1;
  }
  clear() { this.flat?.fill(0); this.parts.clear(); }
  /** Un rectangle de la carte (brouillard, carte du monde). */
  window(x0: number, y0: number, w: number, h: number) {
    const out = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) { const y = y0 + j; if (y < 0 || y >= H) continue; for (let i = 0; i < w; i++) { const x = x0 + i; if (x >= 0 && x < W && this.get(x, y)) out[j * w + i] = 1; } }
    return out;
  }
}

const ENV1 = { k: 1, why: '' };
export class Sim {
  /** Bâtiment de chaque case : un tableau pour un monde fini, une table pour le monde infini. */
  private grid: (Building | undefined)[] | Map<number, Building> = W === INFINITE ? new Map() : new Array(W * H);
  private gget(i: number) { return this.grid instanceof Map ? this.grid.get(i) : this.grid[i]; }
  private gset(i: number, b: Building | undefined) { if (this.grid instanceof Map) { if (b) this.grid.set(i, b); else this.grid.delete(i); } else this.grid[i] = b; }
  byId = new Map<number, Building>();
  seen = new SeenMap();
  private claimed = new Set<number>();
  private jobsDirty = true;
  private jobKeys: number[] = [];
  onStage: (() => void) | null = null;
  onFell: ((x: number, y: number) => void) | null = null;
  onBuilt: ((b: Building, k: Job['k']) => void) | null = null;
  onTech: ((id: TechId) => void) | null = null;
  onFound: ((id: PlaceId) => void) | null = null;
  onReveal: (() => void) | null = null;

  constructor(public s: GameState, public w: World) {
    this.init();
  }
  /** Recharge un état (après un rattrapage calculé dans un autre fil) : mêmes réglages qu'à la création. */
  load(s: GameState) { this.s = s; this.seen.clear(); this.claimed.clear(); this.heroPath = []; this.init(); }
  private init() {
    const s = this.s, w = this.w;
    this.reindex();
    for (let k = 0; k < s.reveal.length; k += 3) this.paintSeen(s.reveal[k], s.reveal[k + 1], s.reveal[k + 2]);
    for (const b of s.buildings) if (BUILDINGS[b.type].kind === 'extractor') this.recount(b);
    // 1.9 à 1.13 : un grenier relié gardait pour lui ce qu'on y apportait ; on le rend aux réserves
    for (const b of s.buildings) if (BUILDINGS[b.type].kind === 'grenier' && Object.keys(b.buf).length) { for (const [k, v] of entries(b.buf)) if (v > 0) add(s.stock, k, v); b.buf = {}; }
    for (const u of s.units) if (u.job !== null) this.claimed.add(u.job);
    for (const id of s.found) this.addRuin(id); // les ruines découvertes sont sur la carte
    if (s.wid && !s.lt) s.lt = grandfather(s.wid, s.buildings.map(b => b.type));
    if (s.wid === 'selve') this.flora = new Flora(this);
    if (s.dev) this.devTop();
    // un chef resté sur une case devenue montagne (0.9) revient au camp
    if (s.hero && isMountain(groundAt(w, Math.floor(s.hero.x), Math.floor(s.hero.y)))) { const c = this.camp; s.hero = { x: c.x + 1.5, y: c.y + 3.5 }; }
  }
  /** La forêt de Selve (absente ailleurs). */
  flora?: Flora;
  /** Un bâtiment s'est arrêté ou est reparti : les réseaux se refont. */
  netChanged() { this.waterDirty = true; this.powerDirty = true; this.steamDirty = true; this.routeVer++; }
  on(b: Building) { return this.active(b); }
  private gridUsed: number[] = [];
  reindex() {
    // la carte est grande : on n'efface que les cases occupées la dernière fois
    for (const i of this.gridUsed) this.gset(i, undefined);
    this.gridUsed = []; this.byId.clear(); this.linkCache = null; this.capCache = -1;
    for (const b of this.s.buildings) this.byId.set(b.id, b);
    for (const b of this.s.buildings) {
      // un remplacement par une machine plus grande réserve déjà ses cases
      const t = b.job?.to && (BUILDINGS[b.job.to].size || 1) > (BUILDINGS[b.type].size || 1) ? b.job.to : b.type;
      for (const [x, y] of this.tiles(t, b.x, b.y, b.dir)) { const i = y * W + x; this.gset(i, b); this.gridUsed.push(i); }
    }
    this.jobsDirty = true; this.waterDirty = true; this.powerDirty = true; this.steamDirty = true; this.routeVer++;
  }
  /** Cases du sol occupées par un bâtiment (carré, ou forme spéciale tournée selon `dir`). */
  tiles(type: BuildingId, x: number, y: number, dir = 0): [number, number][] {
    return footprint(type, dir).cells.map(([i, j]) => [x + i, y + j] as [number, number]);
  }
  at(x: number, y: number) { return x < 0 || y < 0 || x >= W || y >= H ? undefined : this.gget(y * W + x); }
  get camp() { return this.s.buildings.find(b => b.type === 'camp')!; }
  get stageDef() { return PROJECTS[this.s.project]?.stages[this.s.stage]; }
  get projectDone() { const p = PROJECTS[this.s.project]; return !p || this.s.stage >= p.stages.length; }
  has(t: TechId) { return this.s.tech.includes(t); }
  unlocked(t: BuildingId) {
    const d = BUILDINGS[t]; if (!this.worldHas(t)) return false;
    if (d.kind === 'site') { const st = this.stageDef; return !!st?.site && st.site.building === t; }
    if (d.chal) return !!this.s.dev || (this.s.chal || []).length >= d.chal;
    if (d.tech && !this.has(d.tech)) return false; const w = this.s.wid; if (!w) return true; const n = nodeFor(w, t); return !n || this.knows(n.id);
  }
  /** Pourquoi un bâtiment n'est pas encore disponible. */
  lockReason(t: BuildingId) {
    const d = BUILDINGS[t]; if (!this.worldHas(t)) return d.worlds ? `Se bâtit sur : ${d.worlds.map(w => w === 'terre' ? 'la Terre' : WORLDS[w].name).join(', ')}` : 'Pas sur ce monde';
    if (d.kind === 'site') {
      const pi = PROJECTS.findIndex(p => p.stages.some(st => st.site?.building === t)), i = pi < 0 ? -1 : PROJECTS[pi].stages.findIndex(st => st.site?.building === t);
      if (pi < this.s.project || (pi === this.s.project && this.s.stage > i)) return 'Achevé';
      return pi > this.s.project ? PROJECTS[pi].age : `Étape ${i + 1}`;
    }
    if (d.chal && (this.s.chal || []).length < d.chal) return `${d.chal} grand${d.chal > 1 ? 's' : ''} défi${d.chal > 1 ? 's' : ''} 🏆`;
    if (d.tech && !this.has(d.tech)) return `Savoir rang ${TECH[d.tech].rank}`;
    if (this.s.wid) { const n = nodeFor(this.s.wid, t); if (n && !this.knows(n.id)) return `Savoir d'ici : ${n.name}`; }
    if (d.nodes?.length && d.nodes.every(n => !this.veinOk(n))) return PROJECTS[Math.min(...d.nodes.map(n => VEIN_AGE[n] ?? 0))]?.age || 'Plus tard';
    return '';
  }

  // ------------------------------------------------------------------------------------------ savoir de ce monde
  knows(id: string) { return !!this.s.lt?.includes(id); }
  /** Somme d'un effet des découvertes de ce monde (0 sur Terre). */
  lfx(k: LFx) { const l = this.s.lt; if (!l) return 0; const lv = this.olv; if (this.lfxN !== l.length + lv * 1000) { this.lfxN = l.length + lv * 1000; this.lfxC = lv ? chapterFx(this.s.wid!, lv) : {}; for (const id of l) for (const [q, v] of Object.entries(LT[id]?.fx || {})) this.lfxC[q as LFx] = (this.lfxC[q as LFx] || 0) + v; } return this.lfxC[k] || 0; }
  /** Chapitres achevés du grand ouvrage de ce monde. */
  get olv() { return this.s.ouv?.lv || 0; }
  chapter() { return this.s.wid ? CHAPTERS[this.s.wid][this.olv] : undefined; }
  ouvrage() { const w = this.s.wid; return w ? this.s.buildings.find(b => b.type === OUVRAGE[w]) : undefined; }
  /** Ce qu'il manque au chapitre en cours. */
  ouvLeft(): Cost { const c = this.chapter(), o: Cost = {}, g = this.s.ouv?.got || {}; if (c) for (const [k, v] of entries(c.need)) if (v > (g[k] || 0)) o[k] = v - (g[k] || 0); return o; }
  ouvProgress() { const c = this.chapter(); if (!c) return 1; const g = this.s.ouv?.got || {}; let a = 0, t = 0; for (const [k, v] of entries(c.need)) { a += Math.min(1, (g[k] || 0) / v); t++; } return a / t; }
  private ouvGive(k: ItemId): boolean { const c = this.chapter(); if (!c) return false; const o = this.s.ouv ||= { lv: 0, got: {} }; if ((o.got[k] || 0) >= (c.need[k] || 0)) return false; add(o.got, k, 1); add(this.s.used, k, 1); if (!Object.keys(this.ouvLeft()).length) this.ouvNext(); return true; }
  private ouvNext() { const o = this.s.ouv!; if (o.lv >= MAX_CH) return; o.lv++; o.got = {}; this.envVer = -1; this.netChanged(); this.onChapter?.(o.lv); }
  onChapter: ((lv: number) => void) | null = null;
  private lfxN = -1; private lfxC: Partial<Record<LFx, number>> = {};
  localCost(id: string): Cost { const m = this.mult('research'), o: Cost = {}; for (const [k, v] of entries(LT[id].cost)) o[k] = Math.ceil(v / m); return o; }
  localState(id: string): 'done' | 'run' | 'ok' | 'locked' { if (this.knows(id)) return 'done'; const t = LT[id]; return !t.req.every(r => this.knows(r)) || !earthReq(t).every(r => this.has(r)) || (t.lv || 0) > this.olv ? 'locked' : this.s.lr === id ? 'run' : 'ok'; }
  /** Ce qui manque avant de pouvoir chercher (ici, ou sur Terre). */
  localNeeds(id: string): { text: string; ok: boolean }[] { const t = LT[id]; return [...t.req.map(r => ({ text: LT[r].name, ok: this.knows(r) })), ...(t.lv ? [{ text: `Chapitre ${t.lv} : ${CHAPTERS[t.w][t.lv - 1].name}`, ok: this.olv >= t.lv }] : []), ...earthReq(t).filter(r => !this.has(r)).map(r => ({ text: `Sur Terre : ${TECH[r].name}`, ok: false }))]; }
  localProgress(id: string) { const c = this.localCost(id), p = this.s.lpaid?.[id] || {}; let a = 0, t = 0; for (const [k, v] of entries(c)) { a += Math.min(v, p[k] || 0); t += v; } return t ? a / t : 0; }
  /** Ce qu'il reste à payer. */
  localLeft(id: string): Cost { const p = this.s.lpaid?.[id] || {}, o: Cost = {}; for (const [k, v] of entries(this.localCost(id))) if (v > (p[k] || 0)) o[k] = v - (p[k] || 0); return o; }
  localFocus(id: string) { const st = this.localState(id); if (st === 'ok') this.s.lr = id; }
  canLocal(id: string) { const st = this.localState(id); return (st === 'ok' || st === 'run') && entries(this.localLeft(id)).some(([k]) => (this.s.stock[k] || 0) >= 1); }
  /** Apporter ce que les réserves d'ici ont de ce qu'il lui faut ; elle devient la découverte choisie. */
  localPay(id: string): Cost { const moved: Cost = {}, st = this.localState(id); if (st !== 'ok' && st !== 'run') return moved; this.s.lr = id; const p = (this.s.lpaid ||= {})[id] ||= {}; for (const [k, v] of entries(this.localLeft(id))) { const n = Math.min(v, Math.floor(this.s.stock[k] || 0)); if (n > 0) { this.s.stock[k]! -= n; add(p, k, n); moved[k] = n; } } this.localDone(id); return moved; }
  private localDone(id: string) { if (Object.keys(this.localLeft(id)).length) return; this.s.lt!.push(id); delete this.s.lpaid![id]; if (this.s.lr === id) this.s.lr = null; this.envVer = -1; this.routeVer++; this.onLocal?.(LT[id]); }
  onLocal: ((t: LTech) => void) | null = null;
  /** Tout le savoir de ce monde (mode développeur). */
  private localAll() { const w = this.s.wid; if (!w) return; this.s.lt = treeOf(w).map(t => t.id); this.s.lr = null; this.s.ouv = { lv: MAX_CH, got: {} }; this.s.lpaid = {}; }

  // ------------------------------------------------------------------------------------------ bonus
  /** Multiplicateur (découvertes du savoir + lieux trouvés). */
  /** Multiplicateur venu des lieux des anciens découverts. */
  /** Lois de cet univers : somme d'un effet (0 sans loi) ou produit (1 sans loi). */
  lawSum(k: 'extract' | 'craft' | 'path' | 'research' | 'build') { let v = 0; for (const l of this.s.laws || []) v += LAWS[l][k] || 0; return v; }
  lawMul(k: 'cap' | 'birth' | 'eat' | 'house' | 'hero' | 'mana') { let v = 1; for (const l of this.s.laws || []) v *= LAWS[l][k] || 1; return v; }
  law(k: keyof Law) { return (this.s.laws || []).some(l => LAWS[l][k]); }
  mult(m: Mult) {
    let v = 1 + (m === 'extract' || m === 'craft' || m === 'path' || m === 'research' ? this.lawSum(m) : 0) + (m === 'extract' || m === 'craft' ? this.s.echo || 0 : 0);
    if (m === 'extract' || m === 'craft' || m === 'path') v += this.lfx(m);
    if (m === 'extract' && this.has('veines19')) v += 1;
    if (this.s.ext) { v += this.s.ext[m as 'extract'] || 0; for (const w of this.s.ext.wonders) { const x = PLACES[w as PlaceId].mult; if (x && x[0] === m) v += x[1]; } }
    for (const p of this.s.restored) { const x = PLACES[p].mult; if (x && x[0] === m) v += x[1]; }
    if (m === 'extract' && (this.s.project > 14 || (this.s.project === 14 && this.siteProgress('terraformeur') >= 1))) v += 0.3; // le Terraformeur réveille la terre
    if ((m === 'extract' || m === 'craft') && this.s.dy) v += ardor(this.lumUse(2));
    for (const p of this.s.gal?.met || []) { const x = PEOPLES[p].mult; if (x && x[0] === m) v += x[1]; }
    if (m === 'craft' && this.has('memoiredusable')) v += 0.5;
    if (m === 'craft') v += 0.02 * (this.s.chal || []).length; // grands défis accomplis
    return v;
  }
  /** Savoir des bâtisseurs : vitesse de travail, portée depuis le camp, vitesse de marche. */
  builderStats() { let build = 1 + this.lawSum('build'), range = BUILDER_RANGE, walk = 1; for (const t of this.s.tech) { const d = TECH[t]; build += d.build || 0; range += d.range || 0; walk += d.walk || 0; } if (this.s.dev) { build *= 4; range = 9999; walk *= 3; } return { build, range, walk }; }
  /** Un chantier est-il à portée des bâtisseurs ? */
  inBuilderRange(x: number, y: number) {
    // on compte depuis là où vivent les villageois : le camp, ou une hutte/maison (un avant-poste au loin étend la portée)
    const r = this.builderStats().range, [cx, cy] = this.campCenter();
    if (Math.hypot(x - cx, y - cy) <= r) return true;
    for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'house' && !(b.job?.k === 'build' && !b.job.to)) { const n = BUILDINGS[b.type].size || 1; if (Math.hypot(x - b.x - n / 2, y - b.y - n / 2) <= r) return true; }
    return false;
  }
  /** Les bâtisseurs sont les villageois. */
  builders() { return this.s.pop.n + this.golems(); }
  /** Golems réveillés : bâtisseurs de plus, qui ne mangent pas (ils dorment sans mana). */
  golems() { return this.manaK > 0.3 ? this.golemN : 0; }
  private golemN = 0;
  /** Logements : le camp, les huttes et maisons construites, les ruines restaurées. */
  /** Logements, lampadaires et fontaines : comptés une fois par demi-seconde (ou quand un bâtiment change), pas à chaque image. */
  private tally = { ver: -1, at: -1, project: -1, house: 0, lamps: 0, fountains: 0 };
  private count() {
    const t = this.tally; if (t.ver === this.routeVer && this.s.playTime - t.at < 0.5 && this.s.playTime >= t.at) return t;
    t.ver = this.routeVer; t.at = this.s.playTime; t.lamps = this.countLamps(); t.fountains = this.countFountains(); t.house = this.countHousing(t.lamps, t.fountains); return t;
  }
  housing() { return Math.round(this.count().house * this.lawMul('house')); }
  lamps() { return this.count().lamps; }
  fountains() { return this.count().fountains; }
  private countHousing(lamps: number, fountains: number) {
    let n = this.campDefs[this.campLevel() - 1].housing;
    for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'house' && !(b.job?.k === 'build' && !b.job.to)) n += (BUILDINGS[b.type].housing || 0) * floors(b);
    for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'decor' && this.active(b)) n += BUILDINGS[b.type].housing || 0;
    for (const p of this.s.restored) n += PLACES[p].housing || 0;
    if (!this.s.wid && (this.s.project > 12 || this.siteProgress('arcologie') >= 1)) n += 10000;
    n += fountains * 8 + lamps * 10; for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (d.kind === 'fountain' && d.housing && this.active(b) && this.waterSat(b) >= 0.5) n += d.housing; }
    if (this.s.dev) n += 200; // mode développeur : de la place pour un grand clan
    return n;
  }
  // ------------------------------------------------------------------------------------------ grands défis
  onChal: ((id: string) => void) | null = null;
  private chalT = 0;
  private tickChal(dt: number) {
    // un seul à la fois, et jamais pendant le rattrapage hors ligne (personne ne regarde : il est fêté au retour)
    this.chalT += dt; if (this.chalT < 3 || this.s.dev || !this.onChal) return; this.chalT = 0;
    const s = this.s, c = this.camp, done = s.chal ||= [];
    s.far = Math.max(s.far || 0, Math.hypot(s.hero.x - c.x - 1.5, s.hero.y - c.y - 1.5));
    for (const x of CHALLENGES) if (!done.includes(x.id) && x.val(this) >= x.target) { done.push(x.id); this.onChal(x.id); return; }
  }
  /** Le plus grand courant donné dans un réseau. */
  bestNet() { let m = 0; for (const n of this.elecNets) m = Math.max(m, n.supply); return m; }
  /** Lampadaires allumés : ils attirent des familles. */
  private countLamps() { let k = 0; for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'lamp' && this.active(b) && this.elecInfo(b).sat >= 0.5) k++; return k; }
  /** Fontaines arrosées (au moins à moitié) : elles attirent des familles. */
  private countFountains() { let k = 0; for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'fountain' && this.active(b) && this.waterSat(b) >= 0.5) k++; return k; }

  // ------------------------------------------------------------------------------------------ l'eau (réseaux de canaux)
  private waterDirty = true;
  private waterNet = new Map<number, { sat: number; supply: number; demand: number }>();
  private isWaterNode(b: Building) { const d = BUILDINGS[b.type]; return d.kind === 'canal' || d.kind === 'well' || !!d.water; }
  /** Piles d'aqueduc reliées à celle-ci : la première pile alignée, dans chaque direction, jusqu'à sa portée. */
  aqueductLinks(b: Building): Building[] {
    const r = BUILDINGS[b.type].range, fa = BUILDINGS[b.type].family; if (!r || BUILDINGS[b.type].kind !== 'canal') return [];
    const out: Building[] = [];
    for (let d = 0; d < 4; d++) for (let k = 1; k <= r; k++) { const o = this.at(b.x + DX[d] * k, b.y + DY[d] * k); if (o && BUILDINGS[o.type].family === fa && k <= BUILDINGS[o.type].range!) { if (this.active(o)) out.push(o); break; } }
    return out;
  }
  /** Réseaux d'eau : sources, canaux et bâtiments qui boivent, reliés en se touchant (ou par les arches des aqueducs). */
  private computeWater() {
    this.waterDirty = false; const net = new Map<number, { sat: number; supply: number; demand: number }>(); // l'ancien reste lisible pendant le calcul (moulins à eau)
    const nodes = this.s.buildings.filter(b => this.active(b) && this.isWaterNode(b)), seen = new Set<Building>(), towers = nodes.filter(b => BUILDINGS[b.type].kind === 'canal' && BUILDINGS[b.type].reach);
    this.wellsMoved = nodes.some(b => { const d = BUILDINGS[b.type]; return d.waterOut && (d.elec || d.steam || d.power); });
    const touch = (t: Building, o: Building) => { const r = BUILDINGS[t.type].reach!, n = BUILDINGS[t.type].size || 1, f = footprint(o.type, o.dir); return o.x + f.w > t.x - r && o.x < t.x + n + r && o.y + f.h > t.y - r && o.y < t.y + n + r; };
    for (const start of nodes) {
      if (seen.has(start)) continue;
      const comp: Building[] = [], todo = [start]; seen.add(start);
      while (todo.length) {
        const b = todo.pop()!; comp.push(b);
        const kb = BUILDINGS[b.type].kind, near: Building[] = [...this.aqueductLinks(b)];
        for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) for (let d = 0; d < 4; d++) {
          const o = this.at(x + DX[d], y + DY[d]); if (!o || o === b || !this.active(o) || !this.isWaterNode(o)) continue;
          const ko = BUILDINGS[o.type].kind; // deux bâtiments qui boivent ne se passent pas l'eau : il faut un canal, ou une source contre eux
          if (kb === 'canal' || ko === 'canal' || kb === 'well' || ko === 'well') near.push(o);
        }
        // châteaux d'eau : ils arrosent tout ce qui boit à leur portée
        for (const t of towers) if (t !== b && touch(t, b)) near.push(t);
        if (BUILDINGS[b.type].kind === 'canal' && BUILDINGS[b.type].reach) for (const o of nodes) if (!seen.has(o) && touch(b, o)) near.push(o);
        for (const o of near) if (!seen.has(o)) { seen.add(o); todo.push(o); }
      }
  let supply = 0, demand = 0, pipes = 0, flow = 0; for (const b of comp) { const dw = BUILDINGS[b.type]; if (dw.kind === 'canal' && !dw.range && !dw.reach) { pipes++; flow += dw.flow || 0; } supply += dw.waterOut ? dw.waterOut * this.wellK(b) : 0; demand += (BUILDINGS[b.type].water || 0) * floors(b); }
      if (pipes) supply *= 1 + flow / pipes; // des conduites fermées : moins de pertes
      const sat = demand > 0 ? Math.min(1, supply / demand) : supply > 0 ? 1 : 0;
      for (const b of comp) net.set(b.id, { sat, supply, demand });
    }
    this.waterNet = net;
  }
  /** Réseau d'eau d'un bâtiment : part de sa demande servie, et ce que donne / demande tout le réseau. */
  waterInfo(b: Building) { if (this.waterDirty) this.computeWater(); return this.waterNet.get(b.id) || { sat: 0, supply: 0, demand: 0 }; }
  /** Ce que rend une pompe : selon son courant, sa vapeur ou sa force (jamais moins de 15 %, pour qu'une centrale puisse démarrer). */
  wellK(b: Building) { const d = BUILDINGS[b.type]; return (d.elec || d.steam || d.power ? Math.max(0.15, this.elecK(b) * Math.min(1, this.steamK(b)) * this.powerK(b)) : 1) * (1 + this.lfx('well')); }
  private wellsMoved = false;
  waterSat(b: Building) { return this.waterInfo(b).sat; }
  /** Un bâtiment qui boit tourne à 10 % sans eau, à plein s'il en a assez. */
  waterK(b: Building) { return BUILDINGS[b.type].water ? 0.1 + 0.9 * this.waterSat(b) : 1; }

  // ------------------------------------------------------------------------------------------ la force (moulins, arbres)
  private powerDirty = true; private powerT = 0;
  private powerNet = new Map<number, { sat: number; supply: number; demand: number }>();
  private isPowerNode(b: Building) { const d = BUILDINGS[b.type]; return d.kind === 'axle' || d.kind === 'mill' || d.kind === 'spring' || !!d.power; }
  private powerAcc = 0; // temps écoulé depuis le dernier calcul des réseaux de force (pour remonter / détendre les ressorts)
  /** Le vent forcit et retombe lentement (un cycle de 5 minutes de jeu) : de 10 % à 100 % de la force des moulins à vent. */
  wind() { return (this.s.wid ? WORLDS[this.s.wid].wind : 1) * (0.55 + 0.45 * Math.sin(this.s.playTime * Math.PI * 2 / 300)); }
  /** Force que fournit un moulin en ce moment. */
  millOut(b: Building) {
    const d = BUILDINGS[b.type]; if (!d.powerOut || !this.active(b)) return 0;
    return d.powerOut * (d.wind ? this.wind() : 1) * (d.water ? this.waterSat(b) : 1) * (d.fuel ? b.h || 0 : 1);
  }
  private computePower() {
    this.powerDirty = false; this.powerNet.clear();
    const dtp = Math.min(this.powerAcc, 10); this.powerAcc = 0;
    const nodes = this.s.buildings.filter(b => this.active(b) && this.isPowerNode(b)), seen = new Set<Building>();
    for (const start of nodes) {
      if (seen.has(start)) continue;
      const comp: Building[] = [], todo = [start]; seen.add(start);
      while (todo.length) {
        const b = todo.pop()!; comp.push(b); const kb = BUILDINGS[b.type].kind;
        for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) for (let d = 0; d < 4; d++) {
          const o = this.at(x + DX[d], y + DY[d]); if (!o || o === b || seen.has(o) || !this.active(o) || !this.isPowerNode(o)) continue;
          const ko = BUILDINGS[o.type].kind; // deux machines ne se passent pas la force : il faut un arbre, ou un moulin contre elles
          if (kb === 'axle' || ko === 'axle' || kb === 'mill' || ko === 'mill' || kb === 'spring' || ko === 'spring') { seen.add(o); todo.push(o); }
        }
      }
      let supply = 0, demand = 0; for (const b of comp) { supply += this.millOut(b); if (!b.off) demand += (BUILDINGS[b.type].power || 0) * floors(b); }
      // grands ressorts : le surplus des moulins les remonte ; quand il manque de la force, ils la rendent
      const springs = comp.filter(b => BUILDINGS[b.type].kind === 'spring');
      let extra = 0;
      if (springs.length && dtp > 0) {
        if (supply > demand) {
          let give = (supply - demand) * dtp;
          for (const sp of springs) { const cap = BUILDINGS[sp.type].spring || 0, room = cap - (sp.prog || 0), k = Math.min(room, give / springs.length * 1.0); sp.prog = (sp.prog || 0) + Math.max(0, k); }
          give = 0;
        } else if (demand > supply) {
          let stored = 0; for (const sp of springs) stored += sp.prog || 0;
          extra = Math.min(demand - supply, stored / dtp);
          const used = extra * dtp; for (const sp of springs) sp.prog = Math.max(0, (sp.prog || 0) - (stored ? used * (sp.prog || 0) / stored : 0));
        }
      }
      const sat = demand > 0 ? Math.min(1, (supply + extra) / demand) : supply > 0 ? 1 : 0;
      for (const b of comp) this.powerNet.set(b.id, { sat, supply: supply + extra, demand });
    }
  }
  /** Réseau de force d'un bâtiment : part de sa demande servie, et ce que fournit / demande tout le réseau. */
  powerInfo(b: Building) { if (this.powerDirty || this.waterDirty) this.computePower(); return this.powerNet.get(b.id) || { sat: 0, supply: 0, demand: 0 }; }
  /** Une machine qui demande de la force s'arrête sans elle, et tourne d'autant qu'elle en reçoit. */
  powerK(b: Building) { return BUILDINGS[b.type].power ? this.powerInfo(b).sat : 1; }

  // ------------------------------------------------------------------------------------------ l'électricité (poteaux, centrales, batteries)
  private elecNets: { devs: Building[]; supply: number; demand: number; sat: number; extra: number }[] = [];
  private elecOf = new Map<number, number>();
  /** Fils entre poteaux (pour le dessin) : x0, y0, x1, y1… en cases. */
  wires: number[] = [];
  elecVer = 0; private elecTopoVer = -1; private elecT = 0;
  /** Relie poteaux et bâtiments : refait seulement quand un bâtiment change. */
  private elecTopo() {
    this.elecTopoVer = this.routeVer; this.elecVer++; this.elecNets = []; this.elecOf.clear(); this.wires = [];
    const poles = this.s.buildings.filter(b => BUILDINGS[b.type].kind === 'pole' && this.active(b));
    if (!poles.length) return;
    const CELL = 18, grid = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor(y / CELL) * 100000 + Math.floor(x / CELL);
    poles.forEach((p, i) => { const k = key(p.x, p.y); (grid.get(k) || grid.set(k, []).get(k)!).push(i); });
    const up = poles.map((_, i) => i), find = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
    const near = (x: number, y: number, fn: (i: number) => void) => { const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of grid.get((cy + j) * 100000 + cx + i) || []) fn(q); };
    // les fils : du plus court au plus long, on ne tend un fil que s'il relie deux morceaux séparés (pas de toile d'araignée)
    const pairs: [number, number, number][] = [];
    poles.forEach((p, i) => near(p.x, p.y, j => { if (j <= i) return; const o = poles[j], d = Math.hypot(o.x - p.x, o.y - p.y); if (d <= Math.min(CELL, Math.max(BUILDINGS[p.type].wire!, BUILDINGS[o.type].wire!)) + 0.01) pairs.push([d, i, j]); }));
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of pairs) { const a = find(i), b = find(j); if (a === b) continue; up[a] = b; this.wires.push(poles[i].x, poles[i].y, poles[j].x, poles[j].y); }
    const netOf = new Map<number, number>();
    poles.forEach((p, i) => { const r = find(i); let n = netOf.get(r); if (n === undefined) { n = this.elecNets.length; netOf.set(r, n); this.elecNets.push({ devs: [], supply: 0, demand: 0, sat: 0, extra: 0 }); } this.elecOf.set(p.id, n); });
    for (const b of this.s.buildings) {
      const d = BUILDINGS[b.type]; if (!(d.elec || d.elecOut || d.store) || !this.active(b)) continue;
      let best = -1, bd = 1e9;
      for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) near(x, y, i => { const p = poles[i], dd = Math.max(Math.abs(p.x - x), Math.abs(p.y - y)); if (dd <= BUILDINGS[p.type].reach! && dd < bd) { bd = dd; best = i; } });
      if (best < 0) continue;
      const n = netOf.get(find(best))!; this.elecOf.set(b.id, n); this.elecNets[n].devs.push(b);
    }
  }
  /** Deux paratonnerres trop proches se volent les éclairs. */
  private rodK(b: Building) { if (b.zap) return 0; if (b.type === 'magma' || b.type === 'coeurmagma') return this.s.wid && this.tamed ? 2 : 1; if (!isRod(b.type)) return 1; let n = 0; for (const o of this.s.buildings) if (o !== b && isRod(o.type) && this.active(o) && Math.max(Math.abs(o.x - b.x), Math.abs(o.y - b.y)) < 8) n++; return Math.max(0.1, 1 - 0.4 * n) * (this.tamed ? 2 : this.storm ? 1.5 : 1); }
  genOut(b: Building) { const d = BUILDINGS[b.type]; if (!d.elecOut) return 0; const sun = 1 + this.cityBonus('elec'); if (d.kind === 'reactor') return this.active(b) ? d.elecOut * (b.pw || 0) * sun : 0; return d.elecOut && this.active(b) ? sun * (1 + this.lfx('gen')) * this.rodK(b) * d.elecOut * (d.wind ? this.wind() : 1) * (d.sun ? this.sunK() : 1) * (d.lum ? Math.min(1, this.lumUse(0) * 200 / Math.max(1, this.lumN.phare) / d.elecOut) : 1) * (d.beam ? Math.min(1, (this.s.ext?.beam || 0) / Math.max(1, this.beams()) / d.elecOut) : 1) * (d.water ? this.waterSat(b) : 1) * (d.fuel ? b.h || 0 : 1) : 0; }
  /** Soleil : 1 en plein jour, 5 % la nuit ; sa moyenne pendant un long rattrapage. */
  sunAvg = false;
  sunK() { if (this.s.wid) return this.s.wid === 'cendre' && this.storm ? 0 : WORLDS[this.s.wid].sun * (this.s.wid === 'verdance' || this.s.wid === 'selve' ? 1 - 0.95 * nightAt(this.s.playTime) : 1); return this.law('night') ? 0.05 : this.sunAvg ? 0.7 : 1 - 0.95 * nightAt(this.s.playTime); }
  private computeElec(dt: number) {
    if (this.elecTopoVer !== this.routeVer) this.elecTopo();
    for (const n of this.elecNets) {
      n.supply = 0; n.demand = 0; n.extra = 0; let stored = 0, room = 0; const acc: Building[] = [];
      for (const b of n.devs) { const d = BUILDINGS[b.type]; n.supply += this.genOut(b); if (d.elec) n.demand += d.elec * floors(b) * (b.off || b.why === 'full' || b.why === 'need' ? 0.1 : 1); if (d.store) { acc.push(b); stored += b.prog || 0; room += d.store - (b.prog || 0); } }
      if (dt > 0 && acc.length) {
        if (n.supply > n.demand && room > 0) { const k = Math.min(1, (n.supply - n.demand) * dt / room); for (const b of acc) b.prog += (BUILDINGS[b.type].store! - (b.prog || 0)) * k; }
        else if (n.demand > n.supply && stored > 0) { const use = Math.min(stored, (n.demand - n.supply) * dt); n.extra = use / dt; for (const b of acc) b.prog = Math.max(0, b.prog - use * b.prog / stored); }
      }
      n.sat = n.demand > 0 ? Math.min(1, (n.supply + n.extra) / n.demand) : n.supply > 0 ? 1 : 0;
    }
  }
  /** Réseau électrique d'un bâtiment (sat = part de la demande servie ; linked = branché à un poteau). */
  elecInfo(b: Building) { const n = this.elecNets[this.elecOf.get(b.id) ?? -1]; return n ? { sat: n.sat, supply: n.supply + n.extra, demand: n.demand, linked: true } : { sat: 0, supply: 0, demand: 0, linked: false }; }
  /** Tension : une machine électrique ralentit fortement dès qu'il manque du courant (au carré), et s'arrête sans lui. */
  elecK(b: Building) { if (!BUILDINGS[b.type].elec) return 1; const k = this.elecInfo(b).sat; return k * k; }

  // ------------------------------------------------------------------------------------------ les arcanes (mana, runes, sorts, portails)
  /** Mana : part de la demande servie (1 tant que la réserve n'est pas vide), ce qui entre et ce qui sort par seconde. */
  manaK = 1; manaIn = 0; manaOut = 0; private manaT = 0; private manaCapV = 0; private manaCapVer = -1;
  /** Le clan voit-il les lignes telluriques ? */
  get arcane() { return this.has('telluriques'); }
  manaCap() { if (this.manaCapVer !== this.routeVer) { this.manaCapVer = this.routeVer; let v = 500, g = 0; for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (!this.active(b)) continue; v += d.manaCap || 0; g += d.golems || 0; } this.manaCapV = v; this.golemN = g; } return this.manaCapV; }
  /** Ce qu'une harpe tire du sol à cet endroit (1 = en plein sur une ligne). */
  ley(type: BuildingId, x: number, y: number) { return BUILDINGS[type].elec ? 1 : leyAround(x, y, BUILDINGS[type].size || 1, this.s.seed); }
  leyCell(x: number, y: number) { return leyAt(x, y, this.s.seed); }
  harpOut(b: Building) { const d = BUILDINGS[b.type]; return d.manaOut && this.active(b) && !b.off ? d.manaOut * (d.elec ? this.elecK(b) : (b.n ??= this.ley(b.type, b.x, b.y))) : 0; }
  private cells(b: Building) { return footprint(b.type, 0).cells.length; }
  /** Mana que boit un bâtiment en ce moment. */
  manaUse(b: Building) {
    const d = BUILDINGS[b.type]; if (!this.active(b)) return 0;
    const on = d.kind !== 'machine' && d.kind !== 'extractor' ? !b.off : !b.off && b.why !== 'full' && b.why !== 'need';
    return on ? ((d.mana || 0) + (b.ru ? RUNE_MANA * this.cells(b) : 0)) * floors(b) : 0;
  }
  private tickMana(dt: number) {
    const s = this.s; if (s.fx) for (const k of Object.keys(s.fx) as SpellId[]) { s.fx[k]! -= dt; if (s.fx[k]! <= 0) delete s.fx[k]; }
    if (!this.arcane) return;
    this.manaT += dt; if (this.manaT < 0.5) return; const t = this.manaT; this.manaT = 0;
    let inn = 0, out = 0; for (const b of s.buildings) { const d = BUILDINGS[b.type]; if (d.manaOut) inn += this.harpOut(b); else if (d.mana || b.ru) out += this.manaUse(b); }
    inn *= this.lawMul('mana'); this.manaIn = inn; this.manaOut = out; const cap = this.manaCap();
    s.mana = Math.min(cap, (s.mana || 0) + (inn - out) * t);
    if (s.mana <= 0) { s.mana = 0; this.manaK = out > 0 ? Math.min(1, inn / out) : 1; } else this.manaK = 1;
  }
  fxOn(k: SpellId) { return (this.s.fx?.[k] || 0) > 0; }
  /** Vitesse donnée par la magie : le mana qu'elle demande, sa rune de hâte. */
  /** Totem, beffroi, horloge… : ce qui travaille autour va plus vite. Le meilleur en marche compte seul. */
  boostK(b: Building) { this.boostScan(); if (!this.totems.length) return 1; let v = this.boostC.get(b.id); if (v === undefined) { const f = footprint(b.type, b.dir); v = 1; for (const t of this.totems) if (t.k > v && t.x0 < b.x + f.w && t.x1 > b.x && t.y0 < b.y + f.h && t.y1 > b.y) v = t.k; this.boostC.set(b.id, v); } return v; }
  private totems: { k: number; x0: number; x1: number; y0: number; y1: number }[] = []; private boostC = new Map<number, number>(); private boostVer = -1; private boostAt = -9;
  private boostScan() {
    if (this.boostVer === this.routeVer && Math.abs(this.s.playTime - this.boostAt) < 2) return; const same = this.boostVer === this.routeVer; if (same && !this.totemN) { this.boostAt = this.s.playTime; return; }
    this.boostVer = this.routeVer; this.boostAt = this.s.playTime; this.boostC.clear(); this.totems = []; this.totemN = 0;
    for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (!d.boost || !this.active(b)) continue; this.totemN++; const n = d.size || 1, k = 1 + d.boost * (d.elec ? Math.min(1, this.elecK(b)) : 1); if (k > 1.01) this.totems.push({ k, x0: b.x - d.radius!, x1: b.x + n + d.radius!, y0: b.y - d.radius!, y1: b.y + n + d.radius! }); }
  }
  private totemN = 0;
  magicK(b: Building) { const m = this.boostK(b) * (BUILDINGS[b.type].mana ? this.manaK : 1) * this.envK(b); return b.ru === 'hate' ? m * (1 + 0.5 * this.manaK) : m; }
  /** Peut-on graver cette rune ? (les ateliers et les récolteurs ; la sobriété n'a pas de sens pour qui ne consomme rien) */
  canRune(b: Building, r: RuneId) { const d = BUILDINGS[b.type]; return this.has('runes') && this.active(b) && b.ru !== r && (d.kind === 'extractor' ? r !== 'sobre' : d.kind === 'machine' && (r !== 'sobre' || Object.keys(this.rec(b).inputs).length > 0)); }
  /** Grave une rune prise au camp ; celle qu'elle remplace est rendue. `null` : l'enlever. */
  setRune(b: Building, r: RuneId | null): boolean {
    if (r) { if (!this.canRune(b, r) || (this.s.stock[RUNES[r].item] || 0) < 1) return false; this.s.stock[RUNES[r].item]! -= 1; }
    if (b.ru) add(this.s.stock, RUNES[b.ru].item, 1);
    if (r) b.ru = r; else delete b.ru; b.rx = 0; return true;
  }
  /** Fin d'une fournée avec une rune : ce qu'elle ajoute (abondance), ou si la fournée est offerte (sobriété). */
  private runeBatch(b: Building, n: number): { extra: number; free: boolean } {
    if (!b.ru || b.ru === 'hate') return { extra: 0, free: false };
    b.rx = (b.rx || 0) + (b.ru === 'abond' ? n * 0.25 : 0.25) * this.manaK;
    const k = Math.floor(b.rx + 1e-6); if (k < 1) return { extra: 0, free: false };
    b.rx -= k; return b.ru === 'abond' ? { extra: k, free: false } : { extra: 0, free: true };
  }
  /** Lier deux portails (l'un à l'autre) ; undefined : délier. */
  linkPortal(b: Building, id?: number) {
    const cut = (x?: Building) => { if (x) { const o = this.byId.get(x.pl ?? -1); if (o && o.pl === x.id) delete o.pl; delete x.pl; } };
    cut(b); const o = id === undefined ? undefined : this.byId.get(id); if (!o || o === b || BUILDINGS[o.type].kind !== 'portal') return; cut(o); b.pl = o.id; o.pl = b.id;
  }
  portals() { return this.s.buildings.filter(b => BUILDINGS[b.type].kind === 'portal' && this.active(b)); }
  onPortal: ((a: Building, b: Building, it: ItemId) => void) | null = null;
  private tickPortal(b: Building, dt: number) {
    b.prog = Math.min(1, b.prog + dt * 20 * (this.manaK > 0.05 ? 1 : 0.1)); if (!b.q?.length || b.prog < 1) return;
    const o = this.byId.get(b.pl ?? -1); if (!o || !this.active(o)) return;
    if (this.accept(o.x + DX[o.dir], o.y + DY[o.dir], b.q[0], o.dir, 20)) { this.onPortal?.(b, o, b.q.shift()!); b.prog = 0; this.s.mana = Math.max(0, (this.s.mana || 0) - 0.03); }
  }
  /** Lancer un sort. Renvoie pourquoi il ne marche pas, ou '' s'il est lancé. */
  cast(id: SpellId): string {
    const sp = SPELLS.find(x => x.id === id)!, s = this.s, h = s.hero, c = this.camp;
    if (!this.has(sp.tech)) return 'Ton chef ne connaît pas encore ce sort.';
    if ((s.mana || 0) < sp.mana && !s.devInf) return `Pas assez de mana (${sp.mana} demandés).`;
    if (sp.dur) { if (this.fxOn(id)) return 'Ce sort agit déjà.'; (s.fx ||= {})[id] = sp.dur; }
    else if (id === 'porte') { h.x = c.x + 1.5; h.y = c.y + 3.5; this.heroPath = []; }
    else if (id === 'oeil') this.reveal(h.x, h.y, 45);
    else if (id === 'mains') { const js = s.buildings.filter(b => b.job && b.type !== 'camp').slice(0, 60); if (!js.length) return 'Aucun chantier à achever.'; for (const b of js) { this.claimed.delete(b.id); this.finish(b); } for (const u of s.units) if (u.job !== null && !this.byId.get(u.job)?.job && u.job >= 0) { u.job = null; u.ph = 'home'; } }
    else if (id === 'vie') { const n = Math.min(20, this.housing() - s.pop.n); if (n <= 0) return 'Plus un logement libre.'; s.pop.n += n; this.onPop?.('naissance'); }
    else if (id === 'foret') {
      const keep: number[] = []; let n = 0; for (const i of s.felled) { const x = i % W, y = Math.floor(i / W); if (Math.hypot(x - h.x, y - h.y) <= 14 && !this.at(x, y) && !this.w.node.get(i)) { this.w.node.set(i, 1); n++; } else keep.push(i); }
      if (!n) return 'Aucune souche libre près de ton chef.'; s.felled = keep; for (const b of s.buildings) if (BUILDINGS[b.type].radius && Math.hypot(b.x - h.x, b.y - h.y) < 22) this.recount(b); this.onForest?.();
    } else if (id === 'montagne') {
      let n = 0; for (let y = Math.floor(h.y) - 4; y <= h.y + 4; y++) for (let x = Math.floor(h.x) - 4; x <= h.x + 4; x++) { if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2 || Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y) > 4.4 || !isMountain(groundAt(this.w, x, y)) || this.gateAt(x, y)) continue; const i = y * W + x; this.w.ground.set(i, G_GALERIE); (s.dug ||= []).push(i, G_GALERIE); this.onTerra?.(x, y); n++; }
      if (!n) return 'Pas de montagne à portée : approche ton chef des rochers.'; this.routeVer++; this.invalidateCap();
    }
    s.mana = Math.max(0, (s.mana || 0) - sp.mana); return '';
  }
  onForest: (() => void) | null = null;

  // ------------------------------------------------------------------------------------------ le numérique (calcul, programmes, drones)
  /** Calcul donné par les serveurs et pris par les programmes, les machines servies et les ruches. */
  calcIn = 0; calcOut = 0; private logicT = 0; private autoT = 0;
  get calcK() { return this.calcOut <= 0 ? 1 : Math.min(1, this.calcIn / this.calcOut); }
  /** Reste-t-il de quoi programmer une machine de plus ? */
  calcFree() { return Math.floor(this.calcIn - this.calcOut); }
  calcOf(b: Building) { const d = BUILDINGS[b.type]; return d.calcOut && this.active(b) ? d.calcOut * Math.min(1, this.elecK(b)) * (0.2 + 0.8 * this.waterSat(b)) : 0; }
  /** Bâtiments qu'on peut programmer (ce qui travaille, ce qui brûle, ce qui sort du camp). */
  canProgram(b: Building) { const d = BUILDINGS[b.type]; return this.has('logique') && this.active(b) && (d.kind === 'extractor' || d.kind === 'machine' || d.kind === 'unloader' || (d.kind === 'gen' && !!d.fuel) || (d.kind === 'harp' && !!d.elec)); }
  /** Bâtiments que des drones peuvent servir : ce qui consomme ou produit des objets. */
  canServe(b: Building) { const d = BUILDINGS[b.type]; return this.has('drones') && this.active(b) && (d.kind === 'machine' || d.kind === 'extractor' || d.kind === 'reactor' || d.kind === 'boiler' || d.kind === 'launcher' || d.kind === 'barracks' || !!d.gun?.ammo || ((d.kind === 'gen' || d.kind === 'mill' || d.kind === 'aura') && !!d.fuel)); }
  setRule(b: Building, r: Rule | null): string {
    if (r && !b.lg && this.calcFree() < 1) return 'Plus de calcul libre : pose une Salle des serveurs (💧 Énergie → Calcul).';
    if (r) b.lg = r; else { delete b.lg; delete b.off; } this.logicT = 1; this.tickLogic(0); return '';
  }
  setServed(b: Building, on: boolean): string {
    if (on && !this.netOf(b)) return 'Aucune ruche à drones assez proche : pose-en une (👣 Transport → Drones).';
    if (on && !b.dr && this.calcFree() < 1) return 'Plus de calcul libre : pose une Salle des serveurs (💧 Énergie → Calcul).';
    if (on) b.dr = true; else { delete b.dr; delete b.au; } this.netVer = -1; this.logicT = 1; this.tickLogic(0); return '';
  }
  private tickLogic(dt: number) {
    if (!this.has('logique')) return;
    this.logicT += dt; if (this.logicT < 0.5) return; this.autoT += this.logicT; this.logicT = 0; const auto = this.autoT >= 4; if (auto) this.autoT = 0;
    let inn = this.s.project > 11 || this.siteProgress('calculateur') >= 1 ? 400 : 0, out = 0; const cap = this.cap(), st = this.s.stock;
    for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (d.calcOut) inn += this.calcOf(b); if (d.calc) out += d.calc; if (b.lg) out++; if (b.dr) out++; }
    for (const p of this.s.gal?.met || []) inn += PEOPLES[p].calc || 0;
    this.calcIn = inn; this.calcOut = out;
    for (const b of this.s.buildings) {
      if (b.lg) { const k = (st[b.lg.i] || 0) / cap * 100, slack = b.off ? 3 : 0, go = b.lg.w === '<' ? k < b.lg.p - slack : k > b.lg.p + slack; if (go || this.calcK < 0.5) delete b.off; else b.off = true; } // un peu de marge : elle ne clignote pas
      if (auto && b.au && b.dr && this.has('autochoix')) this.autoPick(b, cap);
    }
  }
  /** Modèle dont le camp manque le plus, parmi ceux dont il a les matières. */
  private autoPick(b: Building, cap: number) {
    const rs = BUILDINGS[b.type].recipes; if (!rs) return; const st = this.s.stock, cur = b.ri ?? 0, lvl = (r: Recipe) => (st[r.output] || 0) / cap; let best = -1;
    rs.forEach((r, k) => { if (k !== cur && !entries(r.inputs).every(([i, n]) => (st[i] || 0) >= n * 4)) return; if (k === cur && b.why === 'need' && (b.stall || 0) > 8) return; if (best < 0 || lvl(r) < lvl(rs[best])) best = k; });
    if (best >= 0 && best !== cur && (lvl(rs[cur]) > lvl(rs[best]) * 1.4 + 60 / cap || (b.why === 'need' && (b.stall || 0) > 8))) this.setRecipe(b, best);
  }
  /** Réseaux de drones : les ruches dont les zones se touchent, ce qu'elles servent, et le camp s'il est dans la zone. */
  private nets: { hives: Building[]; camp: boolean; jobs: Building[]; offers: Building[]; rr: number }[] = []; private netVer = -1;
  private hiveOf = new Map<number, number>();
  private rect(b: Building, r = 0): [number, number, number, number] { const f = footprint(b.type, b.dir); return [b.x - r, b.y - r, b.x + f.w + r, b.y + f.h + r]; }
  private droneNets() {
    if (this.netVer === this.routeVer) return this.nets; this.netVer = this.routeVer; this.nets = []; this.hiveOf.clear();
    const hs = this.s.buildings.filter(b => BUILDINGS[b.type].kind === 'hive' && this.active(b)), up = hs.map((_, i) => i), find = (i: number): number => { while (up[i] !== i) i = up[i]; return i; };
    const hit = (a: number[], b: number[]) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3], R = hs.map(h => this.rect(h, BUILDINGS[h.type].reach!));
    for (let i = 0; i < hs.length; i++) for (let j = 0; j < i; j++) if (hit(R[i], R[j])) up[find(i)] = find(j);
    const of = new Map<number, number>(); hs.forEach((h, i) => { const r = find(i); let n = of.get(r); if (n === undefined) { of.set(r, n = this.nets.length); this.nets.push({ hives: [], camp: false, jobs: [], offers: [], rr: 0 }); } this.nets[n].hives.push(h); this.hiveOf.set(h.id, n); });
    if (!hs.length) return this.nets;
    const inNet = (b: Building) => { const q = this.rect(b), i = R.findIndex(r => q[0] < r[2] && r[0] < q[2] && q[1] < r[3] && r[1] < q[3]); return i < 0 ? -1 : of.get(find(i))!; };
    const cq = this.rect(this.camp); R.forEach((r, i) => { if (cq[0] < r[2] && r[0] < cq[2] && cq[1] < r[3] && r[1] < cq[3]) this.nets[of.get(find(i))!].camp = true; });
    for (const b of this.s.buildings) { const k = BUILDINGS[b.type].kind; if (!(b.dr || k === 'offer' || k === 'ask') || !this.active(b)) continue; const n = inNet(b); if (n < 0) continue; this.nets[n].jobs.push(b); if (k === 'offer') this.nets[n].offers.push(b); }
    return this.nets;
  }
  /** La ruche qui couvre un bâtiment, s'il y en a une. */
  netOf(b: Building): Building | null { const q = this.rect(b); for (const h of this.s.buildings) { const d = BUILDINGS[h.type]; if (d.kind !== 'hive' || !this.active(h)) continue; const r = this.rect(h, d.reach!); if (q[0] < r[2] && r[0] < q[2] && q[1] < r[3] && r[1] < q[3]) return h; } return null; }
  /** État du réseau d'une ruche (fiche). */
  hiveInfo(b: Building) { const n = this.droneNets()[this.hiveOf.get(b.id) ?? -1]; if (!n) return null; const ids = new Set(n.hives.map(h => h.id)); return { hives: n.hives.length, camp: n.camp, served: n.jobs.length, busy: (this.s.fl || []).filter(f => ids.has(f.h)).length, total: this.dronesOf(n.hives) }; }
  private dronesOf(hs: Building[]) { let t = 0; for (const h of hs) t += BUILDINGS[h.type].drones! * Math.min(1, this.elecK(h)); return Math.floor(t * this.calcK); }
  droneLoad() { return this.has('volrapide') ? 8 : 4; }
  private droneT = 0;
  private tickDrones(dt: number) {
    const s = this.s; if (s.fl?.length) {
      let end = false; for (const f of s.fl) { f.t += dt; if (!f.ok && f.t >= f.d) { f.ok = 1; this.landDrone(f); } if (f.t >= f.d * 2) end = true; }
      if (end) s.fl = s.fl.filter(f => f.t < f.d * 2);
    }
    if (!this.has('drones')) return;
    this.droneT += dt; if (this.droneT < 0.2) return; this.droneT = 0;
    const nets = this.droneNets(); if (!nets.length) return;
    const LOAD = this.droneLoad(), V = this.has('volrapide') ? 18 : 12, cap = this.cap(), cp = this.camp, st = s.stock, fl = s.fl ||= [];
    const inc = new Map<string, number>(), busy = nets.map(() => 0);
    for (const f of fl) { if (!f.ok) inc.set(`${f.to}:${f.it}`, (inc.get(`${f.to}:${f.it}`) || 0) + f.n); const n = this.hiveOf.get(f.h); if (n !== undefined) busy[n]++; }
    const mid = (b: Building): [number, number] => { const f = footprint(b.type, b.dir); return [b.x + f.w / 2, b.y + f.h / 2]; };
    nets.forEach((net, ni) => {
      let free = this.dronesOf(net.hives) - busy[ni]; if (free <= 0 || !net.jobs.length) return;
      const send = (a: Building, b: Building | null, it: ItemId, n: number) => { const [x0, y0] = mid(a), [x1, y1] = mid(b || cp), to = b ? b.id : 0; fl.push({ h: net.hives[fl.length % net.hives.length].id, x0, y0, x1, y1, to, it, n, t: 0, d: 0.5 + Math.hypot(x1 - x0, y1 - y0) / V }); inc.set(`${to}:${it}`, (inc.get(`${to}:${it}`) || 0) + n); free--; };
      /** Apporter à `b` jusqu'à `want` de `it` : d'un coffre d'offre proche, sinon du camp. */
      const bring = (b: Building, it: ItemId, want: number, min: number) => {
        want -= inc.get(`${b.id}:${it}`) || 0; let sent = false;
        while (free > 0 && want >= min) {
          let src: Building | null = null, bd = 1e9; for (const o of net.offers) if ((o.buf[it] || 0) >= 1) { const q = Math.hypot(o.x - b.x, o.y - b.y); if (q < bd) { bd = q; src = o; } }
          const from = src ? src.buf : net.camp ? st : null, have = Math.floor(from?.[it] || 0); if (!from || have < 1) break;
          const n = Math.min(LOAD, want, have); from[it]! -= n; if (src && !from[it]) delete from[it]; send(src || cp, b, it, n); want -= n; sent = true;
        }
        return sent;
      };
      /** Emporter ce qui attend dans `b` : vers un coffre de demande qui en veut, sinon vers le camp. */
      const take = (b: Building, src: Cost, k: ItemId, all: number) => {
        let sent = false; while (free > 0 && all >= 1) {
          let to: Building | null = null; for (const a of net.jobs) if (BUILDINGS[a.type].kind === 'ask' && a.f === k && BUILDINGS[a.type].cap! - (a.buf[k] || 0) - (inc.get(`${a.id}:${k}`) || 0) >= 1) { to = a; break; }
          if (!to && (!net.camp || (st[k] || 0) + (inc.get(`0:${k}`) || 0) >= cap && !this.wanted(k))) break;
          const n = Math.min(LOAD, all, to ? BUILDINGS[to.type].cap! - (to.buf[k] || 0) - (inc.get(`${to.id}:${k}`) || 0) : LOAD); let left = n;
          if (b.out === k) { b.out = null; left--; } if (left > 0) { src[k] = (src[k] || 0) - left; if (!(src[k]! > 0)) delete src[k]; }
          send(b, to, k, n); all -= n; sent = true;
        }
        return sent;
      };
      const J = net.jobs, start = net.rr % J.length;
      for (let q = 0; q < J.length && free > 0; q++) {
        const b = J[(start + q) % J.length], d = BUILDINGS[b.type]; net.rr = (start + q + 1) % J.length;
        if (d.kind === 'ask') { if (b.f) bring(b, b.f, d.cap! - (b.buf[b.f] || 0), LOAD); continue; }
        if (d.kind === 'offer') { for (const [k, v] of entries(b.buf)) take(b, b.buf, k, Math.floor(v)); continue; }
        if (d.kind === 'machine' && !b.off) { const m = 2 + 2 * floors(b) * Math.max(1, this.mult('craft')); for (const [k, v] of entries(this.rec(b).inputs)) bring(b, k, v * m + LOAD - (b.buf[k] || 0), Math.min(LOAD, v)); }
        else if (d.fuel && !b.off) { for (const k of Object.keys(d.fuel) as ItemId[]) { if (!(b.buf[k]! >= 1) && !((st[k] || 0) >= 1)) continue; bring(b, k, 16 - (b.buf[k] || 0), LOAD); break; } }
        else if (d.gun?.ammo) { const k = (Object.keys(d.gun.ammo) as ItemId[]).sort((p, q) => d.gun!.ammo![q]! - d.gun!.ammo![p]!).find(q => (st[q] || 0) >= LOAD || net.offers.some(o => (o.buf[q] || 0) >= 1)); let have = 0; for (const q in b.buf) have += b.buf[q as ItemId] || 0; if (k && have < 12) bring(b, k, 20 - have, Math.min(8, LOAD)); }
        else if (d.kind === 'barracks') bring(b, 'obus', 40 - (b.buf.obus || 0), Math.min(8, LOAD));
        else if (d.kind === 'launcher') { if (this.sailRing() >= 0) bring(b, 'voile', d.cap! - (b.buf.voile || 0), LOAD); }
        else if (d.kind === 'boiler') bring(b, (st.coke || 0) >= 20 ? 'coke' : 'charbon', 8 - (b.buf.charbon || 0) - (b.buf.coke || 0), LOAD);
        if (d.kind === 'machine' || d.kind === 'extractor' || d.kind === 'reactor') { const ox = b.ox ||= {}, ks = new Set(Object.keys(ox) as ItemId[]); if (b.out) ks.add(b.out); for (const k of ks) { const n = (ox[k] || 0) + (b.out === k ? 1 : 0); if (n >= Math.min(LOAD, 2) || (b.stall || 0) > 1) take(b, ox, k, n); } if (!Object.keys(ox).length) delete b.ox; }
      }
    });
  }
  /** Le camp est plein : la découverte choisie en veut-elle encore ? */
  private wanted(k: ItemId) { if (this.s.wid) { const l = this.s.lr; return !!l && (this.localLeft(l)[k] || 0) >= 1; } const id = this.s.research; return !!id && !this.has(id) && ((this.s.rpaid[id] || {})[k] || 0) < (this.techCost(id)[k] || 0); }
  private landDrone(f: Flight) {
    const b = f.to ? this.byId.get(f.to) : null;
    if (b) { const d = BUILDINGS[b.type]; if ((d.kind === 'machine' && this.rec(b).inputs[f.it]) || (d.kind === 'ask' && b.f === f.it) || (d.fuel && d.fuel[f.it]) || d.kind === 'boiler' || d.kind === 'pad' || d.kind === 'launcher' || d.kind === 'barracks' || d.gun?.ammo?.[f.it]) { add(b.buf, f.it, f.n); return; } add(this.s.stock, f.it, f.n); return; }
    const got = f.to ? 0 : this.store(f.it, f.n); if (got < f.n) add(this.s.stock, f.it, f.n - got); // rien ne se perd
  }

  // ------------------------------------------------------------------------------------------ l'espace (pas de tir, station en orbite)
  private beamN = 0; private beamVer = -1;
  private beams() { if (this.beamVer !== this.routeVer) { this.beamVer = this.routeVer; this.beamN = this.s.buildings.filter(b => BUILDINGS[b.type].beam && this.active(b)).length; } return this.beamN; }
  /** L'ascenseur est-il en marche ? */
  get elevator() { return this.s.project > 13 || this.siteProgress('ascenseur') >= 1; }
  /** L'œil du ciel : dévoile les alentours du camp et l'emplacement de toutes les cités perdues. */
  skyEye() { const c = this.camp; this.reveal(c.x, c.y, 200); for (const p of this.w.places) if (PLACES[p.id].city) this.reveal(p.x + 2, p.y + 2, 9); }
  /** Un vaisseau arrive ou s'en va : il se pose sur un pas de tir libre (pour le voir). */
  landed(up = false) { const l = this.s.buildings.filter(b => BUILDINGS[b.type].kind === 'pad' && this.active(b)), b = l.find(q => !q.rk || q.rk.ph === 'sol') || l[0]; if (b) b.rk = { ph: up ? 'monte' : 'descend', t: 0, load: {}, w: 0 }; }
  recountAll() { for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'extractor') this.recount(b); }

  // ------------------------------------------------------------------------------------------ les autres mondes : une règle chacun
  /** Se bâtit-il sur ce monde ? */
  worldHas(t: BuildingId) { const d = BUILDINGS[t], w = this.s.wid; return w ? inWorld(w, t) : !d.worlds || d.worlds.includes('terre'); }
  private envC = new Map<number, { k: number; why: string }>(); private envVer = -1; private envAt = -9; private auras: { b: Building; x: number; y: number; r: number }[] = [];
  /** Le péril de ce monde est-il dompté pour toujours ? */
  get tamed() { return this.s.restored.some(p => PLACES[p].source); }
  /** Force du péril en ce moment (0 : tout est calme). */
  get storm() { const p = this.s.peril; return p && p.on > 0 ? perilLv(p.n) : 0; }
  onPeril: ((phase: 'soon' | 'now' | 'end') => void) | null = null;
  /** Le péril va et vient (jamais pendant l'absence : personne n'est là pour y répondre). */
  private tickPeril(dt: number) {
    if (!this.s.wid || this.s.wid === 'selve' || this.tamed) { if (this.s.peril) delete this.s.peril; return; } const p = this.s.peril ||= { t: PERIL_FIRST, on: 0, n: 0 };
    if (p.on > 0) { p.on -= dt; if (p.on <= 0) { p.on = 0; p.n++; p.t = PERIL_EVERY; delete p.warned; this.envVer = -1; this.onPeril?.('end'); } return; }
    if (this.s.buildings.length < 6) return; p.t -= dt; if (!p.warned && p.t <= PERIL_WARN) { p.warned = 1; this.onPeril?.('soon'); } if (p.t <= 0) { p.on = perilDur(p.n); this.envVer = -1; this.onPeril?.('now'); }
  }
  /** Un bouclier, un foyer, une jardinerie… en marche ? */
  auraOn(b: Building) { const d = BUILDINGS[b.type]; return this.active(b) && !b.off && (!d.elec || this.elecK(b) > 0.3) && (!d.fuel || d.kind !== 'aura' || b.prog > 0); }
  /** Ce que la règle du monde fait à une machine : vitesse, et pourquoi elle est arrêtée ou lente. */
  env(b: Building): { k: number; why: string } {
    const w = this.s.wid; if (!w) return ENV1; if (b.zap && b.zap > 0) return { k: 0, why: w === 'orbite' ? 'Touché par un débris : il repart dans quelques secondes. Un Gardien à 9 cases l\'aurait protégé.' : 'Foudroyé : il repart dans quelques secondes. Un Paratonnerre à 8 cases l\'aurait protégé.' };
    if (w === 'verdance') { const v = b.vg || 0; return { k: v >= 0 ? 1 + v : 1 + 0.7 * v, why: v < -0.3 ? 'Les lianes l\'étouffent : pose une Jardinerie à 9 cases.' : '' }; }
    this.auraList(); let e = this.envC.get(b.id); if (!e) this.envC.set(b.id, e = this.envOf(b, w)); return e;
  }
  private auraList() {
    if (this.envVer === this.routeVer && Math.abs(this.s.playTime - this.envAt) <= 1) return; this.envVer = this.routeVer; this.envAt = this.s.playTime; this.envC.clear(); this.auras = [];
    for (const a of this.s.buildings) { const d = BUILDINGS[a.type]; if (d.radius && (d.kind === 'aura' || isRod(a.type)) && this.auraOn(a)) { const n = (d.size || 1) / 2, r = this.auraR(a.type); this.auras.push({ b: a, x: a.x + n, y: a.y + n, r: a.zap ? -99 : a.type === 'foyerg' || a.type === 'soleilglace' ? r + (this.tamed ? 4 : -this.storm) : r }); } }
  }
  /** Rayon d'un bâtiment à rayon, avec ce que ce monde a appris. */
  auraR(t: BuildingId) { const d = BUILDINGS[t]; return (d.radius || 0) + (d.kind === 'aura' && d.family === 'radiateur' ? 0 : this.lfx('aura')); }
  /** Bâtiments à rayon qui touchent celui-ci. */
  private under(b: Building) { this.auraList(); const f = footprint(b.type, b.dir), x = b.x + f.w / 2, y = b.y + f.h / 2, m = Math.max(f.w, f.h) / 2; return this.auras.filter(a => a.b !== b && Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= a.r + m); }
  /** À combien de cases la lave fait fondre : 2, plus loin pendant une éruption, au contact une fois le volcan dompté. */
  get heatR() { return Math.max(0, (this.tamed ? 1 : 2 + this.stormHeat) - this.lfx('heat')); }
  private get stormHeat() { return (this.s.wid === 'cendre' ? this.storm : 0); }
  hotSpot(t: BuildingId, x: number, y: number, dir = 0) { const R = this.heatR; return this.tiles(t, x, y, dir).some(([tx, ty]) => { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (isWater(groundAt(this.w, tx + i, ty + j))) return true; return false; }); }
  private envOf(b: Building, w: WorldId): { k: number; why: string } {
    const d = BUILDINGS[b.type], u = this.under(b).filter(a => w !== 'orbite' || BUILDINGS[a.b.type].family === 'radiateur').flatMap(a => a.b.type === 'radiateur2' ? [a, a] : [a]);
    if (w === 'selve') return this.tamed ? { k: 2, why: '' } : ENV1;
    if (w === 'orbite' && d.kind === 'extractor') return this.tamed ? { k: 2, why: '' } : ENV1;
    if (w === 'orbite') return d.hot ? { k: Math.min(2, 0.4 + this.lfx('cool') + 0.4 * u.length), why: u.length < 2 ? `Elle chauffe : ${u.length} Radiateur${u.length > 1 ? 's' : ''} à 3 cases. Il en faut 2 pour la vitesse normale, 4 pour le double.` : '' } : ENV1;
    if (w === 'cendre') { if (!this.hotSpot(b.type, b.x, b.y, b.dir)) return ENV1; return u.length ? { k: d.kind === 'extractor' ? 2 : 1, why: '' } : { k: 0, why: 'Il fond : la lave est à moins de ' + this.heatR + ' cases' + (this.storm ? ' (éruption)' : '') + '. Pose un Bouclier thermique à 7 cases.' }; }
    if (w === 'givre') { const [cx, cy] = this.campCenter(); return u.length || Math.max(Math.abs(b.x - cx), Math.abs(b.y - cy)) <= 12 + this.lfx('warm') - (this.lfx('warm') > 900 ? 0 : this.storm) ? ENV1 : { k: 0, why: 'Il gèle : pose un Foyer de glace allumé à 9 cases.' }; }
    return ENV1;
  }
  envK(b: Building) { return this.s.wid ? this.env(b).k : 1; }
  /** Vaudrait-il mieux ne pas poser `t` ici ? (avertissement, jamais une interdiction) */
  envWarn(t: BuildingId, x: number, y: number, dir = 0): string { const w = this.s.wid, d = BUILDINGS[t]; if (!w || (d.kind !== 'machine' && d.kind !== 'extractor')) return ''; const b = { id: -1, type: t, x, y, dir, level: 1, prog: 0, out: null, buf: {} } as Building; if (w === 'cendre' || w === 'givre') return this.envOf(b, w).why; if (w === 'verdance' || w === 'foudre') return this.under(b).length ? '' : w === 'foudre' ? 'Hors de portée d\'un Paratonnerre' : 'Hors de portée d\'une Jardinerie'; return ''; }
  /** À l'abri de l'Arbre-mère ? */
  private nearMother(b: Building) { const r = this.lfx('vine'); if (!r) return false; if (r > 900) return true; const o = this.ouvrage(); return !!o && Math.max(Math.abs(o.x + 2 - b.x), Math.abs(o.y + 2 - b.y)) <= r + 2; }
  onStrike: ((x: number, y: number, rod: boolean) => void) | null = null;
  private strikeT = 4; private vineT = 0;
  private tickEnv(dt: number) {
    const w = this.s.wid; if (!w) return;
    if (w === 'orbite' && this.storm) {
      this.strikeT -= dt; if (this.strikeT <= 0) { this.strikeT = (4 - this.storm * 0.5) * (0.6 + Math.random() * 0.8); const l = this.s.buildings.filter(b => { const k = BUILDINGS[b.type].kind; return (k === 'machine' || k === 'extractor' || k === 'gen' || k === 'sat') && this.active(b); }), b = l[Math.floor(Math.random() * l.length)]; if (b) { const g = this.under(b).find(a => a.b.type === 'gardien')?.b, f = footprint(b.type, 0); if (!g && !this.lfx('calm')) b.zap = 30; this.onStrike?.(b.x + f.w / 2, b.y + f.h / 2, !!g); } }
    }
    if (w === 'orbite') { for (const b of this.s.buildings) if (b.zap) b.zap = Math.max(0, b.zap - dt); return; }
    if (w === 'foudre') {
      for (const b of this.s.buildings) if (b.zap) b.zap = Math.max(0, b.zap - dt);
      this.strikeT -= dt; if (this.strikeT > 0) return; this.strikeT = this.storm ? 0.7 + Math.random() * 1.3 : 2.5 + Math.random() * 5; const l = this.s.buildings.filter(b => { const k = BUILDINGS[b.type].kind; return (k === 'machine' || k === 'extractor' || isRod(b.type)) && this.active(b); }); if (!l.length) return;
      const b = l[Math.floor(Math.random() * l.length)], rod = isRod(b.type) ? b : this.under(b).find(a => isRod(a.b.type))?.b; const f = footprint((rod || b).type, 0); if (this.lfx('pay')) this.store('eclair', this.lfx('pay')); if (!rod) b.zap = 25 * Math.max(0, 1 - this.lfx('zap')); else if (this.storm && Math.random() < 0.08 + 0.07 * this.storm) { rod.zap = 25; this.envVer = -1; } this.onStrike?.((rod || b).x + f.w / 2, (rod || b).y + f.h / 2, !!rod);
    } else if (w === 'verdance') {
      this.vineT += dt; if (this.vineT < 1) return; const t = this.vineT; this.vineT = 0;
      for (const b of this.s.buildings) { const k = BUILDINGS[b.type].kind; if ((k !== 'machine' && k !== 'extractor') || !this.active(b)) continue; const v = b.vg || 0, near = this.under(b).reduce((q, a) => q + (a.b.type === 'grandejardin' ? 2 : 1), 0), safe = this.nearMother(b), g1 = 1 + this.lfx('grow'), goal = this.storm && !safe ? (near >= 2 ? g1 : -1) : near || (safe && this.lfx('vine') > 900) ? g1 + (this.tamed ? 1 : 0) : safe ? 0.5 : -1; b.vg = Math.max(-1, Math.min(4, v + Math.sign(goal - v) * Math.min(Math.abs(goal - v), t / 600 * (goal > 0 && v < 0 ? 6 : this.storm && goal < 0 ? 2 + this.storm : 1)))); }
    }
  }

  // ------------------------------------------------------------------------------------------ les étoiles (essaim de Dyson)
  onSail: ((b: Building) => void) | null = null;
  dyson(): Dyson | null { if (!this.has('canons')) return null; return this.s.dy ||= newDyson(); }
  get sphere() { return this.s.project > 15 || this.siteProgress('dyson') >= 1; }
  /** Orbite où partent les voiles : celle qu'on a choisie, ou la suivante qui a de la place. */
  sailRing() { const o = this.s.dy; if (!o) return -1; for (let k = 0; k < RINGS.length; k++) { const i = (o.tgt + k) % RINGS.length; if (o.r[i] < RINGS[i].cap) return i; } return -1; }
  private lumC = { at: -1, n: -1, l: 0, a: 0 };
  /** Toute la lumière recueillie (recalculée quand une voile bouge). */
  light() { const o = this.s.dy; if (!o) return 0; const n = sails(o), a = o.r[0] + o.r[1] * 1.37 + o.r[2] * 2.11 + o.r[3] * 3.7; const c = this.lumC; if (c.n !== n || c.a !== a || this.s.playTime - c.at > 2 || this.s.playTime < c.at) { c.n = n; c.a = a; c.at = this.s.playTime; c.l = lightOf(o, this.sphere); } return c.l; }
  /** Lumière donnée à un usage : 0 le sol, 1 les collisionneurs, 2 la vallée. */
  lumUse(k: 0 | 1 | 2) { return this.s.dy ? this.light() * this.s.dy.part[k] / 10 : 0; }
  private lumCount = { ver: -1, phare: 0, col: 0 };
  get lumN() { const c = this.lumCount; if (c.ver !== this.routeVer) { c.ver = this.routeVer; c.phare = c.col = 0; for (const b of this.s.buildings) if (BUILDINGS[b.type].lum && this.active(b)) { if (BUILDINGS[b.type].kind === 'gen') c.phare++; else c.col += floors(b); } } return c; }
  /** Vitesse des collisionneurs selon la lumière qu'on leur donne (2 au plus). */
  lumK() { return Math.min(2, this.lumUse(1) / 250 / Math.max(1, this.lumN.col)); }

  // ------------------------------------------------------------------------------------------ la galaxie (trous de ver, peuples)
  private map_: ReturnType<typeof starMap> | null = null;
  get stars() { return this.map_ ||= starMap(this.s.seed); }
  galaxy(): Galaxy | null { if (!this.has('clefs')) return null; return this.s.gal ||= { open: {}, met: [], acc: {} }; }
  /** Ce qui élargit tous les trous de ver : la Porte des étoiles, la grande route, les Premiers. */
  galK() { let k = 1; if (this.s.project > 16 || this.siteProgress('porteetoiles') >= 1) k *= 2; if (this.has('granderoute')) k *= 1.5; for (const p of this.s.gal?.met || []) if (PEOPLES[p].flow) k *= 1 + PEOPLES[p].flow!; return k; }
  private flowC: { key: string; f: Flow } | null = null;
  galFlow(): Flow { const g = this.galaxy()!, key = JSON.stringify(g.open) + this.galK(); if (this.flowC?.key !== key) this.flowC = { key, f: flows(this.stars, g, this.galK()) }; return this.flowC.f; }
  /** Ouvrir un trou de ver (d'un système déjà relié), ou le renforcer. */
  galLink(i: number): string {
    const g = this.galaxy(); if (!g) return ''; const l = this.stars.links[i], lv = g.open[i] || 0, reach = this.galFlow().reach; if (!lv && !reach.has(l.a) && !reach.has(l.b)) return 'Trop loin : ouvre d\'abord un système voisin.';
    if (lv >= 5) return 'Ce trou de ver ne peut pas être plus large.'; const c = lv ? boostCost(lv) : openCost(this.stars, l); if (!hasAll(this.s.stock, c)) return 'Pas assez de ressources';
    pay(this.s.stock, c); g.open[i] = lv + 1; return '';
  }
  /** Offrir à un peuple ce qu'il aime : il donne un pacte, et un don pour toujours. */
  meet(p: PeopleId): string { const g = this.galaxy(); if (!g || g.met.includes(p)) return ''; if (!hasAll(this.s.stock, PEOPLES[p].ask)) return 'Pas assez de ressources'; pay(this.s.stock, PEOPLES[p].ask); g.met.push(p); add(this.s.stock, 'pacte', 1); add(this.s.made, 'pacte', 1); this.logicT = 1; this.invalidateCap(); return ''; }
  private galT = 0;
  private tickGal(dt: number) {
    const g = this.s.gal; if (!g) return; this.galT += dt; if (this.galT < 0.5) return; const t = this.galT; this.galT = 0;
    for (const [i, r] of this.galFlow().got) { if (r <= 0) continue; const k = this.stars.stars[i].item; add(g.acc, k, r / 60 * t); }
    for (const [k, v] of entries(g.acc)) { const n = Math.floor(v); if (n < 1) continue; const got = this.store(k, n); g.acc[k] = Math.min(5, v - got); add(this.s.made, k, got); }
  }

  // ------------------------------------------------------------------------------------------ l'atome (réacteurs)
  private reacVer = -1;
  private reacOf = new Map<number, { near: Building[]; cool: [Building, number][] }>();
  /** Réacteurs collés, tours de refroidissement collées (une tour se partage entre les réacteurs qu'elle touche). */
  private reacTopo() {
    this.reacVer = this.routeVer; this.reacOf.clear();
    const touch = (b: Building, kind: string) => { const out = new Set<Building>(); for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) for (let d = 0; d < 4; d++) { const o = this.at(x + DX[d], y + DY[d]); if (o && o !== b && BUILDINGS[o.type].kind === kind && this.active(o)) out.add(o); } return [...out]; };
    for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'reactor') this.reacOf.set(b.id, { near: touch(b, 'reactor'), cool: touch(b, 'cooler').map(c => [c, 1 / Math.max(1, touch(c, 'reactor').length)] as [Building, number]) });
  }
  /**
   * État d'un réacteur : réaction (chaleur produite), refroidissement, température vers laquelle il va, voisins.
   * Il chauffe avec la puissance réglée et ses voisins en marche ; son eau en emporte la moitié, chaque tour un bon tiers.
   */
  reactorInfo(b: Building) {
    if (this.reacVer !== this.routeVer) this.reacTopo();
    const r = this.reacOf.get(b.id) || { near: [], cool: [] }, p = (b.lv ?? 2) / 4;
    const near = r.near.filter(o => (o.pw || 0) > 0.02).length, react = p * (1 + 0.25 * near);
    let cool = 0.05 + 0.45 * this.waterSat(b); for (const [c, k] of r.cool) cool += 0.35 * k * this.waterSat(c);
    return { p, near, towers: r.cool.length, react, cool, target: react / cool };
  }
  /** Rendement selon la chaleur : un réacteur froid rend mal, un réacteur brûlant rend tout. */
  reactorEff(h: number) { return 0.55 + 0.45 * Math.min(1, h / 0.75); }
  onScram: ((b: Building) => void) | null = null;
  private tickReactor(b: Building, d: BuildingDef, dt: number) {
    const i = this.reactorInfo(b), full = this.waiting(b) >= 8;
    if ((b.scram || 0) > 0) b.scram = Math.max(0, b.scram! - dt);
    const want = i.p > 0 && !b.scram && !full;
    if (want && b.prog <= 0) for (const [k, sec] of entries(d.fuel!)) if ((b.buf[k] || 0) >= 1) { b.buf[k]! -= 1; if (!b.buf[k]) delete b.buf[k]; add(this.s.used, k, 1); add(this.s.made, 'dechet', 1); add(b.ox ||= {}, 'dechet', 1); b.prog += sec; break; }
    const on = want && b.prog > 0;
    if (on) b.prog = Math.max(0, b.prog - dt * i.p);
    const goal = on ? Math.min(3, i.target) : 0; // il met une vingtaine de secondes à chauffer ou à refroidir
    b.h = Math.max(0, (b.h || 0) + (goal - (b.h || 0)) * Math.min(1, dt / 22));
    if (on && b.h >= 1) { b.scram = 40; b.h = 1; this.onScram?.(b); } // trop chaud : les barres tombent, tout s'arrête (rien n'est perdu)
    const pw = on && !b.scram ? i.p * (1 + 0.2 * i.near) * this.reactorEff(b.h) : 0;
    b.pw = (b.pw || 0) + (pw - (b.pw || 0)) * Math.min(1, dt / 4); if (b.pw < 0.005) b.pw = 0;
    this.push(b);
    this.stall(b, dt, full ? 'full' : i.p > 0 && !b.scram && !on ? 'need' : '');
  }

  // ------------------------------------------------------------------------------------------ la pression (chaudières, tuyaux)
  private steamDirty = true; private steamT = 0;
  private steamNet = new Map<number, { sat: number; supply: number; demand: number }>();
  private isSteamNode(b: Building) { const d = BUILDINGS[b.type]; return d.kind === 'pipe' || d.kind === 'boiler' || !!d.steam; }
  /** Vapeur que donne une chaudière en ce moment : selon sa pression (b.h) et l'eau qu'elle reçoit. */
  boilerOut(b: Building) { const d = BUILDINGS[b.type]; return d.steamOut && this.active(b) ? d.steamOut * (b.h || 0) * this.waterSat(b) : 0; }
  /** Réseaux de vapeur : chaudières, tuyaux et machines, reliés en se touchant (deux machines ne se passent pas la vapeur). */
  private computeSteam() {
    this.steamDirty = false; this.steamNet.clear();
    const nodes = this.s.buildings.filter(b => this.active(b) && this.isSteamNode(b)), seen = new Set<Building>();
    for (const start of nodes) {
      if (seen.has(start)) continue;
      const comp: Building[] = [], todo = [start]; seen.add(start);
      while (todo.length) {
        const b = todo.pop()!; comp.push(b); const kb = BUILDINGS[b.type].kind;
        for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) for (let d = 0; d < 4; d++) {
          const o = this.at(x + DX[d], y + DY[d]); if (!o || o === b || seen.has(o) || !this.active(o) || !this.isSteamNode(o)) continue;
          const ko = BUILDINGS[o.type].kind;
          if (kb === 'pipe' || ko === 'pipe' || kb === 'boiler' || ko === 'boiler') { seen.add(o); todo.push(o); }
        }
      }
      let supply = 0, demand = 0; for (const b of comp) { supply += this.boilerOut(b); if (!b.off) demand += (BUILDINGS[b.type].steam || 0) * floors(b); }
      const sat = demand > 0 ? supply / demand : supply > 0 ? 1 : 0; // au-delà de 1 : surpression
      for (const b of comp) this.steamNet.set(b.id, { sat, supply, demand });
    }
  }
  /** Réseau de vapeur d'un bâtiment : pression (part de la demande servie, plus de 1 en surpression), vapeur donnée / demandée. */
  steamInfo(b: Building) { if (this.steamDirty || this.waterDirty) this.computeSteam(); return this.steamNet.get(b.id) || { sat: 0, supply: 0, demand: 0 }; }
  /** Une machine à vapeur s'arrête sans pression, tourne d'autant qu'elle en reçoit, et jusqu'à 25 % plus vite en surpression. */
  steamK(b: Building) { return BUILDINGS[b.type].steam ? Math.min(1.25, this.steamInfo(b).sat) : 1; }
  /** La recette d'une machine (le modèle choisi pour un atelier à plusieurs modèles). */
  rec(b: Building) { const d = BUILDINGS[b.type]; return d.recipes ? d.recipes[b.ri ?? 0] || d.recipes[0] : d.recipe!; }
  /** Choisir le modèle d'un atelier : ce qui attendait pour l'ancien retourne au camp. */
  setRecipe(b: Building, ri: number) {
    const d = BUILDINGS[b.type]; if (!d.recipes || !d.recipes[ri] || (b.ri ?? 0) === ri) return false;
    for (const [k, v] of entries(b.buf)) if (v > 0) add(this.s.stock, k, v);
    if (b.out) add(this.s.stock, b.out, 1); for (const [k, v] of entries(b.ox || {})) if (v > 0) add(this.s.stock, k, v);
    b.out = null; delete b.ox; b.buf = {}; b.prog = 0; b.ri = ri; return true;
  }
  /** Repas par villageois et par minute, naissances : selon le savoir du clan. */
  eatRate() { let k = 1; for (const t of this.s.tech) k -= TECH[t].eat || 0; k -= this.cityBonus('eat'); return Math.max(0.2, k) * this.lawMul('eat') / POP.eatEvery; }
  birthRate() { let k = 1; for (const t of this.s.tech) k += TECH[t].birth || 0; k += this.cityBonus('birth'); for (const p of this.s.gal?.met || []) k *= 1 + (PEOPLES[p].birth || 0); k += Math.min(3, this.fountains()) * 0.3 + Math.min(10, this.lamps()) * 0.05; return k / POP.birthEvery; }
  /** Vivres du clan, comptés en repas : une baie = un repas, un pain = trois. */
  meals() { return (this.s.stock[POP.food] || 0) + (this.s.stock[POP.bread] || 0) * POP.breadMeals + (this.s.pop.bread || 0); }
  /** Un repas : d'abord le pain entamé, puis un pain, sinon des baies. */
  private eatOne(): boolean {
    const p = this.s.pop, st = this.s.stock;
    if ((p.bread || 0) > 0) { p.bread!--; return true; }
    if ((st[POP.bread] || 0) >= 1) { st[POP.bread]! -= 1; add(this.s.used, POP.bread, 1); p.bread = POP.breadMeals - 1; return true; }
    if ((st[POP.food] || 0) >= 1) { st[POP.food]! -= 1; add(this.s.used, POP.food, 1); return true; }
    return false;
  }
  onPop: ((kind: 'naissance' | 'mort' | 'faim') => void) | null = null;
  private tickPop(dt: number) {
    const p = this.s.pop;
    // repas : chacun mange ; s'il n'y a plus rien, la faim monte
    p.eat += dt * p.n * this.eatRate();
    while (p.eat >= 1) { p.eat -= 1; if (this.eatOne()) p.hunger = Math.max(0, p.hunger - 60); else p.hunger += 60 / Math.max(1, p.n); }
    if (this.meals() < 1 && p.n > 0) p.hunger += dt;
    if (p.hunger >= POP.starve) { p.hunger = 0; if (p.n > 1) { p.n--; this.onPop?.('mort'); } }
    // naissances : un logement libre et de quoi nourrir l'enfant. Passé 120 villageois, plus on est nombreux, plus il en
    // naît ; mais un grand clan garde dix minutes de vivres d'avance avant de grandir encore : il ne se met pas en famine
    if (p.n < this.housing() && this.meals() >= POP.birthCost + 5 && (p.n <= 120 || this.meals() >= p.n * this.eatRate() * 600)) {
      p.birth += dt * this.birthRate() * this.lawMul('birth') * Math.max(1, p.n / 120);
      if (p.birth >= 1) { const n = Math.min(Math.floor(p.birth), this.housing() - p.n, 200, Math.max(1, Math.floor(this.meals() / POP.birthCost / 4))); p.birth = Math.min(1, p.birth - n); for (let k = 0; k < POP.birthCost * n; k++) this.eatOne(); p.n += n; this.onPop?.('naissance'); }
    }
  }
  private capCache = -1;
  private linkCache: Set<Building> | null = null;
  private invalidateCap() { this.steamDirty = true; this.routeVer++; this.capCache = -1; this.linkCache = null; this.waterDirty = true; this.powerDirty = true; }
  /** Greniers reliés au camp (collés au camp, ou à un grenier relié). */
  linkedGreniers(): Set<Building> {
    if (this.linkCache) return this.linkCache;
    const out = new Set<Building>(), c = this.camp, todo: Building[] = [c], seen = new Set<Building>([c]);
    while (todo.length) {
      const b = todo.pop()!, n = BUILDINGS[b.type].size || 1;
      for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
        if ((i === -1 || i === n) === (j === -1 || j === n)) continue; // les 4 côtés, sans les coins
        const o = this.at(b.x + i, b.y + j);
        if (o && !seen.has(o) && BUILDINGS[o.type].kind === 'grenier' && this.active(o)) { seen.add(o); out.add(o); todo.push(o); }
      }
    }
    this.linkCache = out; return out;
  }
  // ------------------------------------------------------------------------------------------ le camp grandit
  /** Les niveaux du camp ; ailleurs que sur Terre, ceux d'un avant-poste. */
  get campDefs() { return this.s.wid ? OUTPOSTS : CAMP_LEVELS; }
  campLevel() { return Math.max(1, Math.min(this.campDefs.length, this.camp.level || 1)); }
  campCenter(): [number, number] { const c = this.camp; return [c.x + 1.5, c.y + 1.5]; }
  /** Rayon du territoire : on construit et on explore jusque-là. */
  territory() { return this.campDefs[this.campLevel() - 1].radius; }
  /** Territoire : autour du camp (rayon selon son niveau) dans la vallée, et toute région dont le col est dégagé. */
  inTerritory(x: number, y: number) {
    if (this.s.dev) return true; // mode développeur : tout le monde est territoire
    if (this.w.kind === 'proc') return true; // monde procédural : on va où l'on veut (les bâtisseurs partent des maisons)
    // le couloir d'un col : on peut y aller dès que l'âge de la région est venu (pour atteindre l'éboulis)
    const p = x >= 0 && y >= 0 && x < W && y < H ? this.w.pass.get(Math.floor(y) * W + Math.floor(x)) : 0;
    if (p && BIOMES[this.w.cols[p - 1].id].age <= this.s.project) return true;
    const r = this.regionOf(x, y);
    if (r) return this.colOpen(r);
    const [cx, cy] = this.campCenter(); return Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= this.territory();
  }

  // ------------------------------------------------------------------------------------------ régions et cols
  regionOf(x: number, y: number): BiomeId | null { if (x < 0 || y < 0 || x >= W || y >= H) return null; const r = this.w.region.get(Math.floor(y) * W + Math.floor(x)); return r ? BIOME_ORDER[r - 1] : null; }
  colOpen(id: BiomeId) { return !!this.s.cols?.includes(id); }
  /** L'éboulis (fermé) qui occupe la case, s'il y en a un. */
  gateAt(x: number, y: number): Col | null {
    for (const c of this.w.cols) if (x >= c.x && x <= c.x + 2 && y >= c.y && y <= c.y + 2 && !this.colOpen(c.id)) return c;
    return null;
  }
  colAt(x: number, y: number): Col | null { return this.w.cols.find(c => x >= c.x && x <= c.x + 2 && y >= c.y && y <= c.y + 2) || null; }
  /** Peut-on dégager le col ? Il faut l'âge de la région, et payer le déblaiement. */
  canClear(id: BiomeId): { ok: boolean; why?: string } {
    const b = BIOMES[id];
    if (this.colOpen(id)) return { ok: false, why: 'Le col est déjà dégagé' };
    if (this.s.project < b.age) return { ok: false, why: `Il faudra attendre ${PROJECTS[b.age] ? PROJECTS[b.age].age.toLowerCase() : 'un âge à venir'}` };
    if (!Object.keys(b.clear).length) return { ok: false, why: 'Cette région s\'ouvrira dans une prochaine version du jeu' };
    if (!this.s.dev && !hasAll(this.s.stock, b.clear as Cost)) return { ok: false, why: 'Pas assez de ressources au camp' };
    return { ok: true };
  }
  clearCol(id: BiomeId) {
    if (!this.canClear(id).ok) return false;
    if (!this.s.dev) pay(this.s.stock, BIOMES[id].clear as Cost);
    (this.s.cols ||= []).push(id);
    const c = this.w.cols.find(k => k.id === id); if (c) this.reveal(c.x + 1.5, c.y + 1.5, 14);
    this.jobsDirty = true; return true;
  }
  /** Ce qui manque pour agrandir le camp (liste vide = possible). */
  campNeeds(): { ok: boolean; next?: typeof CAMP_LEVELS[number]; lines: { text: string; ok: boolean }[] } {
    const l = this.campLevel(), next = this.campDefs[l];
    if (!next) return { ok: false, lines: [] };
    if (this.s.wid) { const c = this.campCost(); return { ok: !this.camp.job && hasAll(this.s.stock, c), next: { ...next, cost: c }, lines: [{ text: 'Ressources, ici sur place', ok: hasAll(this.s.stock, c) }] }; }
    const lines = [
      { text: `${PROJECTS[next.project].age} : étape ${next.stage + 1} atteinte`, ok: this.s.project > next.project || (this.s.project === next.project && this.s.stage >= next.stage) },
      ...next.tech.map(t => ({ text: `Savoir : ${TECH[t].name}`, ok: this.has(t) })),
      { text: 'Ressources', ok: hasAll(this.s.stock, next.cost) },
    ];
    return { ok: !this.camp.job && lines.every(x => x.ok), next, lines };
  }
  /** Prix du prochain niveau d'un avant-poste : la part du monde est dans ce qu'il donne. */
  campCost(): Cost { const n = this.campDefs[this.campLevel()]; if (!n) return {}; const c = { ...n.cost }; if (this.s.wid && n.own) add(c, WORLDS[this.s.wid].gives[0], n.own); return c; }
  /** Agrandir le camp : payé tout de suite, fait par les bâtisseurs (long chantier). */
  upgradeCamp() {
    const n = this.campNeeds(); if (!n.ok || !n.next) return false;
    pay(this.s.stock, n.next.cost);
    this.camp.job = { k: 'up', w: n.next.work, total: n.next.work }; this.jobsDirty = true;
    return true;
  }
  /** Place dans les réserves du camp, pour chaque ressource. */
  cap() {
    if (this.capCache < 0) { let v = this.campDefs[this.campLevel() - 1].base; const ck = this.lawMul('cap'); for (const g of this.linkedGreniers()) v += (BUILDINGS[g.type].room || 0) * Math.min(1, ck); for (const p of this.s.gal?.met || []) v = Math.round(v * (1 + (PEOPLES[p].cap || 0))); this.capCache = Math.round(v * Math.max(1, ck)); } // (une loi ne touche jamais la place du camp lui-même : il doit pouvoir s'agrandir)
    return this.capCache;
  }
  /** Ajoute au camp dans la limite de la place ; renvoie ce qui est entré. */
  /** Compteurs du rattrapage : ce qui arrive au camp, et ce qui entre dans ses réserves. */
  meter: { offered: Cost; kept: Cost } | null = null;
  store(it: ItemId, n: number) {
    const room = Math.max(0, this.cap() - (this.s.stock[it] || 0)), k = Math.min(n, room);
    if (this.meter) { add(this.meter.offered, it, n); if (k > 0) add(this.meter.kept, it, k); }
    if (k > 0) { add(this.s.stock, it, k); add(this.s.produced, it, k); }
    let o = 0; while (k + o < n && this.overflow(it)) o++;
    return k + o;
  }
  /** Réserves pleines : le surplus va à la découverte choisie, si elle en a besoin. */
  private overflow(it: ItemId) {
    if (this.s.wid) { const l = this.s.lr; if (!l || this.localState(l) !== 'run' || !((this.localLeft(l)[it] || 0) >= 1)) return false; add((this.s.lpaid ||= {})[l] ||= {}, it, 1); add(this.s.produced, it, 1); this.localDone(l); return true; }
    const id = this.s.research; if (!id || this.has(id)) return false;
    const need = this.techCost(id)[it] || 0, paid = this.s.rpaid[id] || (this.s.rpaid[id] = {});
    if ((paid[it] || 0) >= need) return false;
    add(paid, it, 1); add(this.s.produced, it, 1);
    if (this.techPaidUp(id)) this.finishTech(id);
    return true;
  }

  // ------------------------------------------------------------------------------------------ brouillard
  private paintSeen(cx: number, cy: number, r: number) {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.seen.set(x, y);
  }
  isSeen(x: number, y: number) { return x >= 0 && y >= 0 && x < W && y < H && this.seen.get(x, y) === 1; }
  reveal(cx: number, cy: number, r: number) {
    this.s.reveal.push(Math.round(cx * 10) / 10, Math.round(cy * 10) / 10, r);
    this.paintSeen(cx, cy, r);
    for (const p of this.w.places) if (!this.s.found.includes(p.id) && this.isSeen(p.x + (placeSize(p.id) >> 1) - 1, p.y + (placeSize(p.id) >> 1) - 1) && this.isSeen(p.x + (placeSize(p.id) >> 1), p.y + (placeSize(p.id) >> 1))) this.discover(p.id);
    this.onReveal?.();
  }
  private discover(id: PlaceId) {
    this.s.found.push(id);
    this.addRuin(id);
    this.onFound?.(id);
  }
  /** Dons des cités perdues restaurées (repas, naissances, courant, heures d'absence). */
  cityBonus(k: 'eat' | 'birth' | 'elec' | 'offline') { let v = 0; for (const p of this.s.restored) v += PLACES[p][k] || 0; if (k !== 'offline') for (const p of this.s.ext?.wonders || []) v += PLACES[p as PlaceId][k] || 0; return v; }
  /** Rumeurs : chaque vestige restauré indique une cité perdue sur la carte. */
  rumors() { const n = this.s.restored.filter(p => !PLACES[p].city).length; return this.w.places.filter(p => PLACES[p.id].city).filter((p, k) => k < n && !this.s.found.includes(p.id)); }
  /** Pose la ruine d'un lieu découvert sur la carte (3 × 3, ou 5 × 5 pour une cité perdue). */
  addRuin(id: PlaceId) {
    const p = this.w.places.find(q => q.id === id); if (!p || this.s.buildings.some(b => b.ruin === id)) return;
    const ty0: BuildingId = PLACES[id].city ? 'cite' : 'ruine';
    for (const [tx, ty] of this.tiles(ty0, p.x, p.y)) if (this.at(tx, ty)) return;
    const b: Building = { id: this.s.nextId++, type: ty0, x: p.x, y: p.y, dir: 1, level: 1, prog: 0, out: null, buf: {}, ruin: id };
    this.s.buildings.push(b); this.byId.set(b.id, b);
    for (const [tx, ty] of this.tiles(ty0, p.x, p.y)) this.gset(ty * W + tx, b);
  }
  /** Avancement (0 à 1) de la restauration d'une ruine. */
  ruinProgress(id: PlaceId) {
    if (this.s.restored.includes(id)) return 1;
    const need = PLACES[id].need, got = this.s.ruins[id] || {}; let a = 0, t = 0;
    for (const [k, v] of entries(need)) { a += Math.min(v, got[k] || 0); t += v; }
    return t ? a / t : 1;
  }
  onRestored: ((id: PlaceId) => void) | null = null;
  private restore(id: PlaceId) {
    if (this.s.restored.includes(id)) return;
    this.s.restored.push(id);
    const g = PLACES[id].gift; if (g) for (const [k, v] of entries(g)) add(this.s.stock, k, v); // un trésor : rendu même au-delà de la place
    this.invalidateCap(); this.onRestored?.(id);
  }

  // ------------------------------------------------------------------------------------------ construction
  /**
   * Ce qu'un extracteur exploiterait en (x, y) : la hutte de bûcheron compte les arbres autour (jusqu'à 4),
   * les autres exploitent le gisement SOUS elles (richesse 1 à 3).
   */
  nodesAround(type: BuildingId, x: number, y: number): { count: number; res: ItemId | null; k?: number; hard?: boolean; node?: NodeId } {
    const d = BUILDINGS[type], ok = (d.nodes || []).filter(k => this.veinOk(k));
    if (!d.radius) {
      const n = nodeAt(this.w, x, y);
      return n && ok.includes(n) ? { count: richAt(this.w, x, y), res: NODES[n].gives } : { count: 0, res: null };
    }
    // rayon : on compte les ressources autour (arbres pour le bûcheron, veines pour la mine) ; on garde la plus présente
    const r = d.radius, n: Record<string, number> = {}; let c = 0; const own = nodeAt(this.w, x, y);
    if (own && own !== 'arbre' && ok.includes(own)) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (nodeAt(this.w, x + i, y + j) === own) c++; return { count: Math.min(d.maxN || 4, c), res: NODES[own].gives, k: 1, node: own }; } // posé SUR un gisement : il n'exploite que celui-là
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = nodeAt(this.w, x + i, y + j); if ((i || j) && k && ok.includes(k)) { n[k] = (n[k] || 0) + 1; c++; } }
    if (!c) return { count: 0, res: null };
    // une mine garde la veine qu'elle creuse le mieux (nombre de veines × vitesse selon la dureté)
    const kOf = (k: string) => d.dig ? digK(d.dig, NODES[k as NodeId].hard || 0) : 1;
    const best = Object.entries(n).map(([k, v]) => [k, Math.min(d.maxN || 4, v)] as [string, number]).sort((a, b) => b[1] * kOf(b[0]) - a[1] * kOf(a[0]))[0];
    if (!kOf(best[0])) return { count: 0, res: null, hard: true };
    return { count: best[1], res: NODES[best[0] as NodeId].gives, k: kOf(best[0]), node: best[0] as NodeId };
  }
  // ------------------------------------------------------------------------------------------ mode développeur
  /** Tout débloquer : dernier âge jouable, tout le savoir, camp au plus haut niveau, réserves pleines, carte dévoilée. */
  devUnlock(infinite: boolean) {
    const s = this.s;
    s.dev = true; s.devInf = infinite;
    s.project = PROJECTS.length - 1; s.stage = 0; s.delivered = {};
    for (const t of Object.values(TECH)) if (Object.keys(t.cost).length && !s.tech.includes(t.id)) s.tech.push(t.id);
    s.research = null; s.rpaid = {}; this.localAll();
    this.camp.level = this.campDefs.length;
    s.pop.n = Math.max(s.pop.n, this.housing()); s.pop.hunger = 0;
    this.reveal(this.camp.x, this.camp.y, 200);
    s.cols = [...BIOME_ORDER]; // toutes les régions ouvertes, même celles des âges à venir
    this.w.hidden = [];
    this.invalidateCap(); this.devFill();
  }
  /** Mode développeur : à chaque chargement, ce qu'une mise à jour a ajouté (nouvel âge, découvertes) est aussi débloqué. */
  private devTop() {
    const s = this.s;
    if (s.project < PROJECTS.length - 1) { s.project = PROJECTS.length - 1; s.stage = 0; s.delivered = {}; }
    for (const t of Object.values(TECH)) if (Object.keys(t.cost).length && !s.tech.includes(t.id)) s.tech.push(t.id);
    if (this.camp && this.camp.level < this.campDefs.length) this.camp.level = this.campDefs.length;
    this.localAll(); s.cols = [...BIOME_ORDER]; this.invalidateCap(); if (s.devInf) this.devFill();
  }
  /** Remplir toutes les réserves (ressources de tous les âges). */
  devFill() { const c = this.cap(); for (const k of ITEM_ORDER) this.s.stock[k] = c; }
  /** Une veine de montagne ne se creuse qu'à partir de son âge (le fer à l'âge du fer). */
  veinOk(n: NodeId) { return (VEIN_AGE[n] ?? 0) <= this.s.project; }
  private recount(b: Building) { const n = this.nodesAround(b.type, b.x, b.y); b.n = n.count; b.res = n.res || undefined; this.digKs.set(b.id, n.k ?? 1); }
  /** Vitesse d'une mine selon la dureté de la veine qu'elle creuse (1 pour les autres récolteurs). */
  private digKs = new Map<number, number>();
  digOf(b: Building) { return this.digKs.get(b.id) ?? 1; }
  /** Bâtiment que `type` remplacerait en (x, y) (machine plus performante posée par-dessus), s'il y en a un. */
  replaceTarget(type: BuildingId, x: number, y: number): Building | null {
    const o = this.at(x, y);
    if (!o || !canReplace(o.type, type) || o.job || o.x !== x || o.y !== y) return null;
    const nn = BUILDINGS[type].size || 1, no = BUILDINGS[o.type].size || 1;
    if (nn === no) return o;
    if (nn < no) return null;
    // une machine plus grande pousse sur l'ancienne (même coin en haut à gauche) : les cases en plus doivent être libres
    const ox = o.x; o.x = -999; this.reindex(); const why = this.tilesWhy(type, x, y); o.x = ox; this.reindex();
    return why ? null : o;
  }
  /** Case de sortie d'un bâtiment : devant lui, au milieu du côté (le premier des deux du milieu pour un 2 × 2). */
  outTile(b: Building, type: BuildingId = b.type, dir: Dir = b.dir): [number, number] {
    if (BUILDINGS[type].shape) { const o = footprint(type, dir).out; return [b.x + o[0] + DX[dir], b.y + o[1] + DY[dir]]; }
    const n = BUILDINGS[type].size || 1, c = (n - 1) / 2;
    return [Math.floor(b.x + c + DX[dir] * (c + 1)), Math.floor(b.y + c + DY[dir] * (c + 1))];
  }
  /** Les chantiers des grands projets se déplacent (tech « Rondins et leviers ») : ce qui a été livré reste acquis. */
  canMove(b: Building, x: number, y: number): { ok: boolean; why?: string } {
    if (BUILDINGS[b.type].kind !== 'site') return { ok: false, why: 'Seuls les grands chantiers se déplacent' };
    if (!this.s.tech.includes('rouleaux')) return { ok: false, why: 'Il faut la découverte « Rondins et leviers » (✦ Savoir)' };
    if (b.x === x && b.y === y) return { ok: false, why: 'Il est déjà là' };
    const ox = b.x, oy = b.y; b.x = -999; b.y = -999; this.reindex(); // on le soulève le temps de vérifier
    const why = this.tilesWhy(b.type, x, y);
    b.x = ox; b.y = oy; this.reindex();
    return why ? { ok: false, why } : { ok: true };
  }
  /** Tourner un bâtiment : une forme spéciale doit trouver ses nouvelles cases libres. */
  canRotate(b: Building): { ok: boolean; why?: string } {
    const d = BUILDINGS[b.type]; if (!d.shape) return { ok: true };
    const why = this.tilesWhy(b.type, b.x, b.y, (b.dir + 1) % 4, b);
    return why ? { ok: false, why: `Impossible de tourner : ${why.toLowerCase()}` } : { ok: true };
  }
  rotate(b: Building) {
    if (!this.canRotate(b).ok) return false;
    if (BUILDINGS[b.type].oneway) { b.o8 = ((b.o8 ?? 0) + 1) % 8; this.routeVer++; return true; } // la flèche tourne d'un huitième
    b.dir = ((b.dir + 1) % 4) as Dir; this.routeVer++; if (BUILDINGS[b.type].shape) this.reindex(); return true;
  }
  moveBuilding(b: Building, x: number, y: number) {
    if (!this.canMove(b, x, y).ok) return false;
    b.x = x; b.y = y; this.reindex(); return true;
  }
  tilesWhy(type: BuildingId, x: number, y: number, dir = 0, ignore?: Building): string | null {
    for (const [tx, ty] of this.tiles(type, x, y, dir)) {
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return 'Hors de la carte';
      if (!this.isSeen(tx, ty)) return 'Zone inconnue : emmène ton chef la découvrir';
      if (!this.inTerritory(tx, ty) && !this.inHeroSight(tx, ty)) return 'Hors du territoire : agrandis le camp, ou emmène ton chef (on construit là où il voit)';
      const ter = BUILDINGS[type].terrain, g0 = groundAt(this.w, tx, ty);
      if (ter === 'water') { if (!isWater(g0)) return this.s.wid ? 'La Plateforme se pose là où il n\'y a pas de sol' : 'Le remblai se pose sur l\'eau'; }
      else if (ter === 'mountain') { if (!isMountain(g0)) return 'La percée se creuse dans la montagne'; }
      else if (isWater(g0) && this.s.wid) return `Pas de sol ici (${WORLDS[this.s.wid].liquid}) : pose d\'abord une Plateforme (Transport → Orbite)`;
      else if (isWater(g0)) return this.has('rails') ? 'Dans l\'eau : pose d\'abord un Remblai (Transport → Terrassement)' : 'Dans l\'eau';
      else if (isMountain(g0)) return this.has('tunnels') ? 'Montagne : creuse d\'abord une Percée (Transport → Terrassement)' : 'Montagne : infranchissable à cet âge';
      if (this.flora && !this.tamed) { const n = this.flora.nestNear(tx + 0.5, ty + 0.5, 7); if (n) return 'Trop près d\'un nid : abats-le d\'abord'; }
      if (this.gateAt(tx, ty)) return 'Un éboulis bouche le col : touche-le pour le dégager';
      { const o = this.at(tx, ty); if (o && o !== ignore) return 'Case occupée'; }
      if (nodeAt(this.w, tx, ty) === 'arbre' && !BUILDINGS[type].terrain) return 'Un arbre gêne : abats-le avec Démolir';
      if (placeAt(this.w, tx, ty)) return 'Un lieu des anciens : on n\'y construit pas';
    }
    return null;
  }
  /** L'atome se tient loin des gens : distance minimale entre réacteurs, casemates, et maisons ou camp (dans les deux sens). */
  private awayWhy(type: BuildingId, x: number, y: number, dir: number): string | null {
    const d = BUILDINGS[type], home = d.kind === 'house'; if (!d.away && !home) return null;
    const f = footprint(type, dir);
    for (const b of this.s.buildings) {
      const o = BUILDINGS[b.type], need = d.away && (o.kind === 'house' || o.kind === 'hub') ? d.away : home && o.away ? o.away : 0; if (!need) continue;
      const g = footprint(b.type, b.dir), dx = Math.max(b.x - (x + f.w), x - (b.x + g.w), 0), dy = Math.max(b.y - (y + f.h), y - (b.y + g.h), 0);
      if (Math.max(dx, dy) < need) return d.away ? `Trop près de ${o.kind === 'hub' ? 'ton camp' : 'maisons'} : il faut ${need} cases d'écart` : `Trop près d'${o.kind === 'silo' ? 'une casemate' : 'un réacteur'} : il faut ${need} cases d'écart`;
    }
    return null;
  }
  canPlace(type: BuildingId, x: number, y: number, free = false, dir = 0): { ok: boolean; why?: string; replace?: Building } {
    const d = BUILDINGS[type];
    if (!this.unlocked(type)) return { ok: false, why: this.lockReason(type) || 'Pas encore disponible' };
    if ((d.kind === 'site' || d.kind === 'ouvrage') && this.s.buildings.some(b => b.type === type)) return { ok: false, why: 'Le chantier est déjà posé' };
    const rep = this.replaceTarget(type, x, y);
    if (rep) {
      if (d.kind === 'extractor' && !this.nodesAround(type, x, y).count) return { ok: false, why: this.nodesAround(type, x, y).hard ? 'Veines trop dures pour cette mine' : 'Rien à récolter ici' };
      if (!free && !hasAll(this.s.stock, d.cost)) return { ok: false, why: 'Pas assez de ressources' };
      return { ok: true, replace: rep };
    }
    const tw = this.tilesWhy(type, x, y, dir); if (tw) return { ok: false, why: tw };
    if (d.kind === 'harp' && !d.elec) {
      if (this.ley(type, x, y) < 0.25) return { ok: false, why: 'À poser sur une ligne tellurique (les traits de lumière au sol)' };
      if (this.s.buildings.some(b => BUILDINGS[b.type].kind === 'harp' && !BUILDINGS[b.type].elec && Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) < 7)) return { ok: false, why: 'Trop près d\'une autre harpe : elles se voleraient le mana (5 cases d\'écart)' };
    }
    { const aw = this.awayWhy(type, x, y, dir); if (aw) return { ok: false, why: aw }; }
    if (d.onNode && !this.tiles(type, x, y, dir).some(([tx, ty]) => nodeAt(this.w, tx, ty) === d.onNode)) return { ok: false, why: `À poser sur : ${NODES[d.onNode].name.toLowerCase()} (Terres de feu)` };
    if (d.nearWater && !this.tiles(type, x, y, dir).some(([tx, ty]) => [0, 1, 2, 3].some(k => isWater(groundAt(this.w, tx + DX[k], ty + DY[k]))))) return { ok: false, why: 'À poser contre l\'eau (rivière ou lac)' };
    if (d.kind === 'extractor' && this.nodesAround(type, x, y).hard) return { ok: false, why: 'Veines trop dures pour cette mine : il faut une mine plus forte' };
    if (d.kind === 'extractor' && !this.nodesAround(type, x, y).count)
      return { ok: false, why: d.family === 'bucheron' ? 'Il faut des arbres tout autour' : `À poser sur un gisement : ${(d.nodes || []).map(n => NODES[n].name.toLowerCase()).join(' ou ')}` };
    if (!free && !hasAll(this.s.stock, d.cost)) return { ok: false, why: 'Pas assez de ressources' };
    return { ok: true };
  }
  place(type: BuildingId, x: number, y: number, dir: Dir, free = false): Building | null {
    const c = this.canPlace(type, x, y, free, dir); if (!c.ok) return null;
    const d = BUILDINGS[type];
    pay(this.s.stock, d.cost);
    if (c.replace) { // remplacement : chantier sur l'ancienne machine, qui continue de travailler
      const o = c.replace; o.dir = dir; o.job = { k: 'build', w: d.build, total: d.build, to: type };
      this.reindex(); return o;
    }
    const b: Building = { id: this.s.nextId++, type, x, y, dir, level: 1, prog: 0, out: null, buf: {} };
    if (d.kind === 'path' || d.kind === 'split') { b.item = null; b.t = 0; }
    if (d.kind === 'extractor') this.recount(b);
    if (d.build > 0) b.job = { k: 'build', w: d.build, total: d.build };
    this.s.buildings.push(b); this.byId.set(b.id, b); this.invalidateCap();
    for (const [tx, ty] of this.tiles(type, x, y, dir)) { const i = ty * W + tx; this.gset(i, b); this.gridUsed.push(i); }
    this.jobsDirty = true; this.waterDirty = true; this.powerDirty = true; this.steamDirty = true; this.routeVer++;
    return b;
  }
  /** Ce qu'a coûté un bâtiment, étages compris. */
  bodyCost(b: Building): Cost { const n = floors(b) + (b.type !== 'camp' && b.job?.k === 'up' ? 1 : 0), c: Cost = {}; for (const [k, v] of entries(BUILDINGS[b.type].cost)) c[k] = v * n; if (n > 1) add(c, 'nanotube', FLOOR_NANO * this.cells(b) * (n - 1)); return c; }
  /** Étages (ère néo) : combien de niveaux au plus, ce que coûte le suivant, et pourquoi il ne peut pas se poser. */
  maxFloors() { return this.has('sansfin') ? 10 : this.has('hauteur') ? 6 : this.has('ossature') ? 3 : 1; }
  floorCost(b: Building): Cost { const c = { ...BUILDINGS[b.type].cost }; add(c, 'nanotube', FLOOR_NANO * this.cells(b)); return c; }
  canFloor(b: Building) { return canRise(b.type) && this.active(b) && !b.job && this.maxFloors() > 1; }
  addFloor(b: Building): string {
    if (!this.canFloor(b)) return b.job ? 'Un chantier est déjà en cours ici.' : 'Ce bâtiment ne peut pas monter.';
    if (floors(b) >= this.maxFloors()) return `Déjà ${floors(b)} niveaux : ${this.maxFloors() >= 10 ? 'c\'est le maximum' : 'il faut une découverte pour monter plus haut'}.`;
    const c = this.floorCost(b); if (!hasAll(this.s.stock, c)) return 'Pas assez de ressources';
    pay(this.s.stock, c); const w = Math.max(10, BUILDINGS[b.type].build); b.job = { k: 'up', w, total: w }; this.jobsDirty = true; return '';
  }
  /** Ce que rend un bâtiment démoli : tout ce qu'il a coûté (améliorations comprises) et ce qu'il contient. */
  refundOf(b: Building): Cost {
    const out: Cost = {}, d = BUILDINGS[b.type];
    for (const [k, v] of entries(this.bodyCost(b))) add(out, k, v); void d;
    if (b.job?.to) for (const [k, v] of entries(BUILDINGS[b.job.to].cost)) add(out, k, v);
    if (b.out) add(out, b.out, 1);
    if (b.ox) for (const [k, v] of entries(b.ox)) if (v > 0) add(out, k, v);
    if (b.item) add(out, b.item, 1);
    for (const sl of [b.ja, b.jb]) if (sl) add(out, sl.i, 1);
    for (const it of b.q || []) add(out, it, 1);
    for (const [k, v] of entries(b.buf)) if (v > 0) add(out, k, v);
    if (b.ru) add(out, RUNES[b.ru].item, 1);
    if (b.rk) for (const [k, v] of entries(b.rk.load)) if (v > 0) add(out, k, v);
    if (b.car) for (const [k, v] of entries(b.car.load)) if (v > 0) add(out, k, v); // la charge de la caravane ou du train
    if (b.ob) for (const [k, v] of entries(b.ob)) if (v > 0) add(out, k, v);
    if (BUILDINGS[b.type].kind === 'remise') { const t = this.remiseTrain(b); if (t) { add(out, t.loco, 1); if (t.wag) add(out, 'wagon', t.wag); for (const [k, v] of entries(t.load)) if (v > 0) add(out, k, v); } } // le train rangé dans la remise
    return out;
  }
  private removeNow(b: Building) {
    if (b.pl !== undefined) this.linkPortal(b);
    for (const [k, v] of entries(this.refundOf(b))) add(this.s.stock, k, v); // rendu même au-delà de la place : on ne perd jamais rien
    this.s.buildings = this.s.buildings.filter(x => x !== b); this.byId.delete(b.id);
    for (const [tx, ty] of this.tiles(b.type, b.x, b.y, b.dir)) this.gset(ty * W + tx, undefined);
    this.claimed.delete(b.id); this.jobsDirty = true; this.invalidateCap();
  }
  /** Terrassement achevé : la case change de sol pour toujours (galerie ou remblai) et le chantier disparaît. */
  onTerra: ((x: number, y: number) => void) | null = null;
  private terraform(b: Building) {
    const g = BUILDINGS[b.type].terrain === 'water' ? G_REMBLAI : G_GALERIE;
    this.s.buildings = this.s.buildings.filter(x => x !== b); this.byId.delete(b.id); this.claimed.delete(b.id);
    for (const [tx, ty] of this.tiles(b.type, b.x, b.y, b.dir)) {
      const i = ty * W + tx; this.gset(i, undefined); this.w.ground.set(i, g); (this.s.dug ||= []).push(i, g);
      this.onTerra?.(tx, ty);
    }
    this.jobsDirty = true; this.invalidateCap(); this.routeVer++;
  }
  canRemove(b: Building) { const k = BUILDINGS[b.type].kind; return b.type !== 'camp' && k !== 'site' && k !== 'ouvrage' && k !== 'ruin'; }
  /** Le camp (seul) a un niveau ; les autres bâtiments restent au niveau 1 depuis la 0.7. */
  /** Marquer pour démolition : un chantier pas encore commencé est annulé tout de suite, le reste est démonté par un bâtisseur. */
  markRemove(b: Building) {
    if (!this.canRemove(b) || b.job?.k === 'del') return;
    if (b.job?.to) { this.cancelReplace(b); return; }
    if (b.job?.k === 'build') { this.removeNow(b); return; }
    if (b.job?.k === 'up') { for (const [k, v] of entries(this.floorCost(b))) add(this.s.stock, k, v); delete b.job; this.claimed.delete(b.id); } // l'étage en chantier est rendu
    const w = Math.max(0.5, BUILDINGS[b.type].build * 0.4);
    b.job = { k: 'del', w, total: w }; this.jobsDirty = true;
  }
  /** Annuler un remplacement en cours : la machine nouvelle est remboursée, l'ancienne reste. */
  cancelReplace(b: Building) {
    if (!b.job?.to) return;
    for (const [k, v] of entries(BUILDINGS[b.job.to].cost)) add(this.s.stock, k, v);
    delete b.job; this.claimed.delete(b.id); this.reindex();
  }
  unmarkRemove(b: Building) { if (b.job?.k === 'del') { delete b.job; this.claimed.delete(b.id); this.jobsDirty = true; } }
  isCut(i: number) { return this.s.cut.some(c => c.i === i); }
  markCut(x: number, y: number) {
    const i = y * W + x;
    if (nodeAt(this.w, x, y) !== 'arbre' || !this.isSeen(x, y) || this.isCut(i)) return false;
    this.s.cut.push({ i, w: CUT_WORK }); this.jobsDirty = true; return true;
  }
  unmarkCut(x: number, y: number) { const i = y * W + x; this.s.cut = this.s.cut.filter(c => c.i !== i); this.claimed.delete(-(i + 1)); this.jobsDirty = true; }

  // ------------------------------------------------------------------------------------------ bâtisseurs
  private jobPos(key: number): [number, number] | null {
    if (key < 0) { const i = -key - 1; return [i % W + 0.5, Math.floor(i / W) + 0.9]; }
    const b = this.byId.get(key); if (!b || !b.job) return null;
    const f = footprint(b.type, b.dir);
    return [b.x + f.w / 2, b.y + f.h - 0.1];
  }
  private jobList() {
    if (this.jobsDirty) {
      this.jobKeys = [];
      for (const b of this.s.buildings) if (b.job) this.jobKeys.push(b.id);
      for (const c of this.s.cut) this.jobKeys.push(-(c.i + 1));
      this.jobsDirty = false;
    }
    return this.jobKeys;
  }
  /** Nombre de travaux en attente (chantiers, améliorations, démontages, arbres). */
  pendingJobs() { return this.jobList().length; }
  private home(): [number, number] { const c = this.camp; return [c.x + 1.5, c.y + 2.6]; }
  private tickUnits(dt: number) {
    const s = this.s, all = Math.floor(this.builders()), want = Math.min(UNIT_MAX, all); // au-delà, ils travaillent plus vite plutôt que d'être dessinés un par un
    while (s.units.length > want) { const u = s.units.pop()!; if (u.job !== null) this.claimed.delete(u.job); }
    while (s.units.length < want) { const [hx, hy] = this.home(); s.units.push({ x: hx + (Math.random() - 0.5), y: hy, job: null, ph: 'idle' }); }
    const bs = this.builderStats(), speed = BUILDER_SPEED * bs.walk * dt, jobs = this.jobList();
    for (const u of s.units) {
      if (u.job === null && jobs.length > this.claimed.size) { // choisir le travail libre le plus proche
        let best = -1, bd = 1e9;
        for (const k of jobs) {
          if (this.claimed.has(k)) continue;
          const p = this.jobPos(k); if (!p || !this.inBuilderRange(p[0], p[1])) continue; // trop loin : seul le chef peut y travailler
          const d = (p[0] - u.x) ** 2 + (p[1] - u.y) ** 2; if (d < bd) { bd = d; best = k; }
        }
        if (best !== -1) { u.job = best; u.ph = 'go'; this.claimed.add(best); }
      }
      let target: [number, number] | null = null;
      if (u.job !== null) {
        target = this.jobPos(u.job);
        if (!target) { this.claimed.delete(u.job); u.job = null; u.ph = 'home'; }
      }
      if (u.job === null) { if (u.ph === 'idle') continue; target = this.home(); u.ph = 'home'; }
      const [tx, ty] = target!, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (u.ph === 'go' || u.ph === 'home') {
        if (d > speed) { u.x += dx / d * speed; u.y += dy / d * speed; continue; }
        u.x = tx; u.y = ty;
        if (u.ph === 'home') { u.ph = 'idle'; continue; }
        u.ph = 'work';
      }
      if (u.ph === 'work' && u.job !== null) {
        const key = u.job;
        if (key < 0) {
          const c = s.cut.find(c => c.i === -key - 1);
          if (!c) { this.claimed.delete(key); u.job = null; u.ph = 'home'; continue; }
          c.w -= dt * bs.build;
          if (c.w <= 0) { this.fell(c.i); this.claimed.delete(key); u.job = null; u.ph = 'home'; }
        } else {
          const b = this.byId.get(key);
          if (!b || !b.job) { this.claimed.delete(key); u.job = null; u.ph = 'home'; continue; }
          b.job.w -= dt * bs.build * Math.max(1, all / UNIT_MAX);
          if (b.job.w <= 0) { this.finish(b); this.claimed.delete(key); u.job = null; u.ph = 'home'; }
        }
      }
    }
  }
  private fell(i: number) {
    const x = i % W, y = Math.floor(i / W);
    this.w.node.set(i, 0); this.s.felled.push(i); this.s.cut = this.s.cut.filter(c => c.i !== i);
    add(this.s.made, 'bois', CUT_WOOD); this.store('bois', CUT_WOOD);
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const b = this.at(x + k, y + j); if (b && BUILDINGS[b.type].radius) this.recount(b); }
    this.jobsDirty = true;
    this.onFell?.(x, y);
  }
  private finish(b: Building) {
    const k = b.job!.k;
    if (k === 'del') { this.removeNow(b); this.onBuilt?.(b, k); return; }
    if (k === 'up') { b.level = (b.level || 1) + 1; delete b.job; this.jobsDirty = true; this.powerDirty = true; this.waterDirty = true; this.invalidateCap(); this.onBuilt?.(b, k); return; }
    if (BUILDINGS[b.type].kind === 'terra') { this.terraform(b); this.onBuilt?.(b, k); return; }
    const to = b.job!.to;
    if (to) {
      const model = BUILDINGS[b.type].recipes ? this.rec(b).output : null;
      for (const [kk, v] of entries(this.bodyCost(b))) add(this.s.stock, kk, v); b.type = to; b.level = 1;
      const rs = BUILDINGS[to].recipes; if (rs) { const k = rs.findIndex(r => r.output === model); b.ri = k < 0 ? 0 : k; } // le modèle choisi reste le même
      this.reindex();
    } // l'ancienne machine est rendue
    delete b.job; this.jobsDirty = true; this.invalidateCap();
    if (BUILDINGS[b.type].kind === 'extractor') this.recount(b);
    if (BUILDINGS[b.type].kind === 'portal' && b.pl === undefined) { const o = this.portals().find(p => p !== b && p.pl === undefined); if (o) this.linkPortal(b, o.id); } // il se lie au dernier portail seul
    this.onBuilt?.(b, k);
  }

  // ------------------------------------------------------------------------------------------ production
  /** Production par seconde d'un extracteur ou d'un atelier (à plein régime). */
  rate(b: Building): number {
    const d = BUILDINGS[b.type];
    if (b.off) return 0;
    if (d.kind === 'extractor') return floors(b) * (b.n || 0) / d.period! * this.mult('extract') * this.digOf(b) * this.powerK(b) * this.steamK(b) * this.elecK(b) * this.magicK(b) * (b.ru === 'abond' ? 1.25 : 1) * (this.fxOn('moisson') ? 3 : 1);
    if (d.kind === 'machine') return floors(b) * this.rec(b).n / this.rec(b).seconds * this.mult('craft') * this.heatK(b) * this.waterK(b) * this.powerK(b) * this.steamK(b) * this.elecK(b) * this.magicK(b) * (b.ru === 'abond' ? 1.25 : 1) * (this.fxOn('temps') ? 2 : 1);
    return 0;
  }
  /** Un fourneau froid tourne à 15 %, brûlant à 100 %. */
  heatK(b: Building) { const d = BUILDINGS[b.type]; return (d.heat ? 0.15 + 0.85 * (b.h || 0) : 1) * (d.lum ? this.lumK() : 1); }
  /** Vitesse du sentier le plus rapide qui touche une pièce de logistique (quand ce qui l'alimente n'est pas un sentier : machine, camp…). */
  outSpeed(b: Building) {
    let v = 0;
    for (let k = 0; k < 4; k++) { const o = this.at(b.x + DX[k], b.y + DY[k]); if (o && BUILDINGS[o.type].kind === 'path') v = Math.max(v, BUILDINGS[o.type].speed || 1); }
    return v || BUILDINGS[b.type].speed || 1;
  }
  private active(b: Building | undefined) { return !!b && !b.br && !(b.job?.k === 'build' && !b.job.to); }
  /** Un objet peut-il entrer dans la case (x, y), venant de la direction `from` ? */
  /**
   * Donner un objet à la case (x, y), arrivant dans la direction `from`. `v` : vitesse de ce qui l'apporte. Les pièces de
   * logistique (carrefour, trieur, croisement, passerelle) la reprennent : elles vont toujours au rythme de leur entrée.
   */
  private carry = 0; private tickN = 0;
  private accept(x: number, y: number, item: ItemId, from: Dir, v = 0): boolean {
    const t = this.at(x, y); if (!t || !this.active(t)) return false;
    const d = BUILDINGS[t.type];
    if (!v && (d.kind === 'split' || d.kind === 'sorter' || d.kind === 'junction' || d.kind === 'bridge')) v = this.outSpeed(t);
    switch (d.kind) {
      case 'depot': { // comptoir : il garde jusqu'à 80 objets en attendant la caravane
        let n = 0; for (const k in t.buf) n += t.buf[k as ItemId] || 0;
        if (n >= haulOf(d).cap) return false;
        add(t.buf, item, 1); return true;
      }
      case 'grenier':
        if (!this.linkedGreniers().has(t)) return false;
      // un grenier relié au camp reçoit comme le camp
      // falls through
      case 'hub':
        if (this.meter) add(this.meter.offered, item, 1);
        if ((this.s.stock[item] || 0) >= this.cap()) return this.overflow(item); // réserves pleines : au savoir, sinon le sentier attend
        add(this.s.stock, item, 1); add(this.s.produced, item, 1); this.s.hints.hub = true; if (this.meter) add(this.meter.kept, item, 1); return true;
      case 'path':
        if (d.liquid && !LIQUIDS.includes(item)) return false; // oléoduc : les liquides seulement
        if (t.item || (t.dir + 2) % 4 === from) return false; // pas d'entrée par la sortie
        t.item = item; t.t = this.carry; (t as any)[TK] = this.tickN; return true; // eslint-disable-line @typescript-eslint/no-explicit-any
      case 'split': case 'sorter':
        if (t.item) return false;
        t.item = item; t.t = this.carry; (t as any)[TK] = this.tickN; t.from = from; t.v = v; return true; // eslint-disable-line @typescript-eslint/no-explicit-any
      case 'junction': {
        const k = from % 2 === 0 ? 'ja' : 'jb'; if (t[k]) return false;
        t[k] = { i: item, t: 0, d: from, v }; return true;
      }
      case 'bridge': {
        if ((t.dir + 2) % 4 === from) return false; // pas d'entrée par la sortie
        t.q = t.q || []; if (t.q.length >= 4) return false;
        t.q.push(item); t.v = v; return true;
      }
      case 'store': {
        if ((t.dir + 2) % 4 === from) return false;
        let n = 0; for (const v of Object.values(t.buf)) n += v || 0;
        if (n >= (d.cap || RESERVE_CAP) || (d.liquid && !LIQUIDS.includes(item))) return false;
        add(t.buf, item, 1); return true;
      }
      case 'station': { // gare : ce qu'on lui apporte par sentier attend les trains qui chargent ici
        let n = 0; for (const k in t.buf) n += t.buf[k as ItemId] || 0;
        if (n >= STATION_CAP) return false;
        add(t.buf, item, 1); return true;
      }
      case 'boiler': { // chaudière : charbon ou coke, jusqu'à 10 en réserve
        if (item !== 'charbon' && item !== 'coke') return false;
        if ((t.buf.charbon || 0) + (t.buf.coke || 0) >= 10) return false;
        add(t.buf, item, 1); return true;
      }
      case 'offer': { let n = 0; for (const k in t.buf) n += t.buf[k as ItemId] || 0; if (n >= d.cap!) return false; add(t.buf, item, 1); return true; }
      case 'portal': // ce qui entre part vers le jumeau (jamais par la flèche de sortie)
        if (t.pl === undefined || (t.dir + 2) % 4 === from) return false; t.q ||= []; if (t.q.length >= 6) return false;
        t.q.push(item); return true;
      case 'launcher': if (item !== 'voile' || (t.buf.voile || 0) >= d.cap!) return false; add(t.buf, item, 1); return true;
      case 'ouvrage': return this.ouvGive(item);
      case 'pad': return false;
      case 'wall': return !!this.flora?.feed(t, item);
      case 'barracks': return item === 'obus' && !!this.flora?.feed(t, item);
      case 'turret': { return !!d.gun?.ammo?.[item] && !!this.flora?.feed(t, item); }
      case 'silo': if (item !== 'dechet' || (t.buf.dechet || 0) >= d.cap!) return false; add(t.buf, item, 1); return true;
      case 'mill': case 'gen': case 'reactor': case 'aura': { // moteur fixe, centrale : leur carburant, jusqu'à 20 en réserve
        if (!d.fuel || !d.fuel[item]) return false;
        let n = 0; for (const k in t.buf) n += t.buf[k as ItemId] || 0;
        if (n >= 20) return false;
        add(t.buf, item, 1); return true;
      }
      case 'machine': {
        const need = this.rec(t).inputs[item]; if (!need) return false;
        if ((t.buf[item] || 0) >= need * (2 + floors(t))) return false;
        add(t.buf, item, 1); return true;
      }
      case 'ruin': {
        const id = t.ruin; if (!id || this.s.restored.includes(id) || (id === 'coeurselve' && this.flora && !this.flora.motherDead)) return false;
        const need = PLACES[id].need[item] || 0, got = this.s.ruins[id] || (this.s.ruins[id] = {});
        if ((got[item] || 0) >= need) return false;
        add(got, item, 1);
        if (this.ruinProgress(id) >= 1) this.restore(id);
        return true;
      }
      case 'site': {
        const st = this.stageDef; if (!st?.site || st.site.building !== t.type) return false;
        const need = st.site.need[item] || 0; if ((this.s.delivered[item] || 0) >= need) return false;
        add(this.s.delivered, item, 1); return true;
      }
    }
    return false;
  }
  private push(b: Building): boolean {
    this.nextOut(b);
    if (!b.out) return false;
    const [ox, oy] = this.outTile(b);
    if (this.accept(ox, oy, b.out, b.dir)) { b.out = null; this.nextOut(b); return true; }
    return false;
  }
  /** Fait passer à la sortie le prochain objet fini (à tour de rôle entre les produits). */
  private nextOut(b: Building) {
    if (b.out || !b.ox) return;
    const ks = Object.keys(b.ox) as ItemId[]; if (!ks.length) { delete b.ox; return; }
    const k = ks[(b.rr = ((b.rr || 0) + 1) % ks.length)];
    b.ox[k]! -= 1; if (!(b.ox[k]! > 0)) delete b.ox[k]; b.out = k;
  }
  /** Objets finis qui attendent de sortir d'un atelier. */
  waiting(b: Building) { let n = b.out ? 1 : 0; for (const k in b.ox) n += b.ox![k as ItemId] || 0; return n; }
  /** Passerelle de sortie reliée à celle-ci (même sens, jusqu'à 4 cases devant), s'il y en a une. */
  bridgeLink(b: Building): Building | null {
    const r = BUILDINGS[b.type].range || 4;
    for (let k = 1; k <= r; k++) {
      const o = this.at(b.x + DX[b.dir] * k, b.y + DY[b.dir] * k);
      if (o && BUILDINGS[o.type].kind === 'bridge' && BUILDINGS[o.type].family === BUILDINGS[b.type].family && o.dir === b.dir && this.active(o)) return o;
    }
    return null;
  }
  /** La sortie du camp (ou une gare) touche-t-elle le camp ou un grenier relié ? */
  touchesCamp(b: Building) {
    const g = this.linkedGreniers();
    for (const [x, y] of this.tiles(b.type, b.x, b.y, b.dir)) for (let d = 0; d < 4; d++) { const o = this.at(x + DX[d], y + DY[d]); if (o && o !== b && (o.type === 'camp' || g.has(o))) return true; }
    return false;
  }
  onBridge: ((from: Building, to: Building, item: ItemId) => void) | null = null;
  private stall(b: Building, dt: number, why: '' | 'full' | 'need') { if (why) { b.stall = (b.stall || 0) + dt; b.why = why; } else if (b.stall) { b.stall = 0; b.why = ''; } }

  /** Sentiers et aiguillages, de l'aval vers l'amont (refait quand un bâtiment change). */
  private flowL: Building[] = []; private flowVer = -1;
  private flow() {
    if (this.flowVer === this.routeVer) return this.flowL; this.flowVer = this.routeVer;
    const out: Building[] = [], state = new Map<Building, number>(), is = (b?: Building) => !!b && ['path', 'split', 'sorter'].includes(BUILDINGS[b.type].kind);
    const next = (b: Building) => BUILDINGS[b.type].kind === 'path' ? [b.dir] : [0, 1, 2, 3];
    for (const r of this.s.buildings) {
      if (!is(r) || state.has(r)) continue; const st: [Building, number[]][] = [[r, [...next(r)]]]; state.set(r, 1);
      while (st.length) { const [b, ds] = st[st.length - 1], d = ds.pop(); if (d === undefined) { out.push(b); st.pop(); continue; } const o = this.at(b.x + DX[d as Dir], b.y + DY[d as Dir]); if (o && is(o) && !state.has(o)) { state.set(o, 1); st.push([o, [...next(o)]]); } }
    }
    return this.flowL = out;
  }
  /** Cadence qu'il faut pour que rien ne soit bridé : le sentier (ou la machine) le plus rapide de la partie. */
  private fastV = 1; private fastVer = -1;
  fastest() { if (this.fastVer !== this.routeVer) { this.fastVer = this.routeVer; let v = 1; this.boostScan(); let tk = 1; for (const t of this.totems) tk = Math.max(tk, t.k); const ck = this.mult('craft') * tk, ek = this.mult('extract') * tk; for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (d.kind === 'path') v = Math.max(v, d.speed || 1); else if (d.kind === 'extractor' && !b.dr) v = Math.max(v, Math.min(30, floors(b) * (b.n || 0) * ek / d.period! * 1.2)); else if (d.kind === 'machine') v = Math.max(v, Math.min(30, floors(b) * this.rec(b).n * ck / this.rec(b).seconds * 1.2)); } this.fastV = v * this.mult('path'); } return this.fastV; }
  /** Avance d'une image : en plusieurs pas si l'image est trop longue pour les sentiers rapides. */
  step(dt: number) { const n = Math.min(4, Math.max(1, Math.ceil(dt * this.fastest() * 1.05))); for (let k = 0; k < n; k++) this.tick(dt / n); }
  // ------------------------------------------------------------------------------------------ le temps (âge de l'Impossible)
  time(): TimeS | null { if (!this.has('sabliers')) return null; return this.s.tm ||= newTime(); }
  get timeForge() { return this.s.project > 17 || this.siteProgress('forgetemps') >= 1; }
  /** Vitesse du temps en ce moment (1 = l'heure vraie), et ce que l'appareil arrive à suivre. */
  tk = 1; tkMax = 10;
  /** Avance de `D` secondes de ce monde, `k` fois plus vite que l'heure vraie (appelé par le cosmos). `far` : on ne le regarde pas. */
  advance(D: number, k = 1, far = false) { if (D <= 0) return; this.tickPeril(D); this.flora?.tick(D); const n = far ? Math.min(60, Math.max(1, Math.ceil(D * Math.max(10, this.fastest()) * 1.05))) : Math.min(4 * k, Math.max(1, Math.ceil(D * this.fastest() * 1.05))); this.tk = k; for (let i = 0; i < n; i++) this.tick(D / n); this.tk = 1; }
  onTimeOut?: () => void;
  /** Un ingrédient manque : la matière programmable prend sa place, si le clan le veut bien. */
  private joker(b: Building, k: ItemId, n: number) { const t = this.s.tm; if (!t || !t.jk || !jokerOk(k) || !this.has('matiere') || (this.s.stock.matprog || 0) < n) return false;
    if (b.dr) { if ((this.s.stock[k] || 0) >= n) return false; } // les drones arrivent avec le vrai
    else if (b.jo !== k) { if ((b.stall || 0) < 3) return false; b.jo = k; } // sur un sentier : trois secondes de retard, et jusqu'à ce que le vrai revienne
    this.s.stock.matprog! -= n; add(this.s.used, 'matprog', n); add(b.buf, k, n); t.jn = (t.jn || 0) + n; return true; }
  private germI = 0;
  /** Germe d'usine : une machine remplacée par la meilleure connue, ou un étage de plus. Il laisse la moitié des réserves. */
  private germGrow(): boolean {
    const t = this.time(); if (!t || (!t.rang && !t.et) || this.pendingJobs() > 40) return false; const B = this.s.buildings, half = (c: Cost) => entries(c).every(([k, v]) => (this.s.stock[k] || 0) >= v * 2); let seen = 0;
    const last = B.length; while (seen < last) {
      const b = B[this.germI++ % B.length]; seen++; if (b.job || b.off || b.type === 'camp' || !this.active(b)) continue;
      if (t.rang) for (const to of betterThan(b.type)) { if (!this.unlocked(to) || !half(BUILDINGS[to].cost) || !this.replaceTarget(to, b.x, b.y)) continue; if (!this.canPlace(to, b.x, b.y, false, b.dir).ok) continue; if (BUILDINGS[b.type].kind === 'extractor' && !this.better(b, to)) continue; if (this.place(to, b.x, b.y, b.dir)) { t.gn = (t.gn || 0) + 1; return true; } }
      if (t.et && (BUILDINGS[b.type].kind === 'machine' || BUILDINGS[b.type].kind === 'extractor' || BUILDINGS[b.type].kind === 'house') && this.canFloor(b) && floors(b) < this.maxFloors() && half(this.floorCost(b)) && this.addFloor(b) === '') { t.gn = (t.gn || 0) + 1; return true; }
    }
    return false;
  }
  /** Une mine ne change pas de minerai en s'améliorant. */
  private better(b: Building, to: BuildingId) { const r = this.nodesAround(to, b.x, b.y); return r.res === b.res && r.count >= (b.n || 0); }

  tick(dt: number) {
    const s = this.s, ext = this.mult('extract'), craft = this.mult('craft') * (this.fxOn('temps') ? 2 : 1), pathV = this.mult('path'), harvest = this.fxOn('moisson') ? 3 : 1;
    this.tickN++;
    // sentiers et carrefours : les objets avancent, et passent à la case suivante quand ils arrivent au bout. Du bout de la ligne vers
    // son début : une case se libère juste avant que l'objet de derrière n'arrive, et la file avance d'un seul bloc
    for (const b of this.flow()) {
      if (!b.item || (b.job?.k === 'build' && !b.job.to)) continue;
      const pv = BUILDINGS[b.type].kind === 'path' ? BUILDINGS[b.type].speed || 1 : b.v || BUILDINGS[b.type].speed || 1; // carrefour et trieur : vitesse de leur entrée
      if ((b as any)[TK] === this.tickN) continue; // arrivé pendant ce pas : il repart au suivant (eslint-disable-line @typescript-eslint/no-explicit-any)
      const inc = dt * pathV * pv, raw = Math.min(1 + inc, (b.t || 0) + inc); b.t = raw; // (un pas d'attente derrière un objet qui part est rattrapé)
      if (raw < 1) continue;
      this.carry = Math.min(0.95, raw - 1); // ce qui dépasse n'est pas perdu : la vitesse reste juste à toute cadence d'image
      if (b.type === 'trieur') { // la ressource choisie va tout droit, le reste sur les côtés (à tour de rôle)
        const f = b.from ?? 0, rr = b.rr || 0;
        const outs = (b.item === b.f ? [f] : [(f + 1) % 4, (f + 3) % 4]) as Dir[];
        for (let k = 0; k < outs.length; k++) {
          const o = outs[(rr + k) % outs.length];
          if (this.accept(b.x + DX[o], b.y + DY[o], b.item, o, pv)) { b.item = null; b.t = 0; b.rr = (rr + k + 1) % 2; break; }
        }
      } else if (b.type === 'tropplein') { // tout droit d'abord ; si c'est bouché, sur les côtés (à tour de rôle)
        const f = b.from ?? 0, rr = b.rr || 0, outs = [f, (f + (rr ? 1 : 3)) % 4, (f + (rr ? 3 : 1)) % 4] as Dir[];
        for (let k = 0; k < 3; k++) { const o = outs[k]; if (this.accept(b.x + DX[o], b.y + DY[o], b.item, o, pv)) { b.item = null; b.t = 0; if (k) b.rr = rr ? 0 : 1; break; } }
      } else if (b.type === 'carrefour') {
        const f = b.from ?? 0, rr = b.rr || 0;
        let outs = [f, (f + 1) % 4, (f + 3) % 4] as Dir[];
        // sorties réglées : une ressource va seulement vers les sorties qui la demandent ; sinon vers les sorties « le reste »
        if (b.ff?.some(x => x)) { const mine = outs.filter(o => b.ff![o] === b.item); outs = mine.length ? mine : outs.filter(o => !b.ff![o]); }
        for (let k = 0; k < outs.length; k++) {
          const o = outs[(rr + k) % outs.length];
          if (this.accept(b.x + DX[o], b.y + DY[o], b.item, o, pv)) { b.item = null; b.t = 0; b.rr = (rr + k + 1) % 3; break; }
        }
      } else if (this.accept(b.x + DX[b.dir], b.y + DY[b.dir], b.item, b.dir, pv)) { b.item = null; b.t = 0; }
    }
    this.carry = 0;
    for (const b of s.buildings) {
      if (b.job?.k === 'build' && !b.job.to) continue;
      const d = BUILDINGS[b.type];
      if (b.off && (d.kind === 'extractor' || d.kind === 'machine')) { this.push(b); if (d.heat) b.h = Math.max(0, (b.h || 0) - dt * 2 / d.heat); this.stall(b, dt, ''); continue; } // en veille : il vide seulement sa sortie
      if (d.kind === 'extractor') {
        if (!b.res || !b.n) continue;
        const r = floors(b) * b.n / d.period! * ext * this.digOf(b) * this.powerK(b) * this.steamK(b) * this.elecK(b) * this.magicK(b) * harvest;
        if (!b.out && b.ox) this.nextOut(b);
        if (b.dr) { b.prog += dt * r; const room = 12 * floors(b) + 4 - this.waiting(b), n = Math.min(Math.floor(b.prog), Math.max(0, room)); if (n > 0) { b.prog -= n; const x = b.ru ? this.runeBatch(b, n).extra : 0; add(b.ox ||= {}, b.res, n + x); add(s.made, b.res, n + x); } b.prog = Math.min(b.prog, 1.5); }
        else if (!b.out) { b.prog += dt * r; if (b.prog >= 1) { b.prog -= 1; b.out = b.res; add(s.made, b.res, 1); if (b.ru) { const x = this.runeBatch(b, 1).extra; if (x) { add(b.ox ||= {}, b.res, x); add(s.made, b.res, x); } } } }
        else b.prog = Math.min(b.prog + dt * r, 1);
        this.push(b);
        this.stall(b, dt, b.out && b.prog >= 1 ? 'full' : '');
      } else if (d.kind === 'station') {
        this.unloadStation(b, dt);
      } else if (d.kind === 'boiler') {
        // chaudière : elle brûle ce qu'on lui apporte (le coke dure 2,5 fois plus), et monte en pression s'il y a de l'eau
        if (b.prog <= 0) {
          if ((b.buf.coke || 0) >= 1) { b.buf.coke! -= 1; if (!b.buf.coke) delete b.buf.coke; add(s.used, 'coke', 1); b.prog += d.burn! * 2.5; }
          else if ((b.buf.charbon || 0) >= 1) { b.buf.charbon! -= 1; if (!b.buf.charbon) delete b.buf.charbon; add(s.used, 'charbon', 1); b.prog += d.burn!; }
        }
        const wet = this.waterSat(b), burning = b.prog > 0;
        if (burning) b.prog = Math.max(0, b.prog - dt);
        b.h = burning && wet > 0 ? Math.min(1, (b.h || 0) + dt / 30) : Math.max(0, (b.h || 0) - dt / 15);
        this.stall(b, dt, burning ? '' : 'need');
      } else if ((d.kind === 'mill' || d.kind === 'gen') && d.fuel) {
        // moteur ou centrale : brûle son carburant selon la charge du réseau (au ralenti, presque rien), et prend 6 s à se lancer
        if (b.prog <= 0 && !b.off) for (const [k, sec] of entries(d.fuel)) if ((b.buf[k] || 0) >= 1) { b.buf[k]! -= 1; if (!b.buf[k]) delete b.buf[k]; add(s.used, k, 1); b.prog += sec; break; }
        const on = b.prog > 0 && !b.off, ni = d.kind === 'gen' ? this.elecInfo(b) : this.powerInfo(b), load = ni.supply > 0 ? Math.min(1, Math.max(0.05, ni.demand / ni.supply)) : 0.05;
        if (on) b.prog = Math.max(0, b.prog - dt * load);
        b.h = Math.max(0, Math.min(1, (b.h || 0) + (on ? dt / (d.slow || 6) : -dt / 3)));
        this.stall(b, dt, on || b.off ? '' : 'need');
      } else if (d.kind === 'germe') {
        b.prog += dt / this.tk / 5 * this.elecK(b); if (b.prog >= 1) { b.prog = 0; if (this.germGrow()) b.h = 1; } b.h = Math.max(0, (b.h || 0) - dt / 6);
      } else if (d.kind === 'portal') {
        this.tickPortal(b, dt);
      } else if (d.kind === 'pad') {
        if (b.rk && b.rk.ph !== 'sol') { b.rk.t += dt; if (b.rk.t >= 12) { b.rk = b.rk.ph === 'descend' ? { ph: 'monte', t: -3, load: {}, w: 0 } : { ph: 'sol', t: 0, load: {}, w: 0 }; } }
      } else if (d.kind === 'aura' && d.fuel) {
        if (b.prog <= 0 && !b.off) for (const [k, sec] of entries(d.fuel)) if ((b.buf[k] || 0) >= 1) { b.buf[k]! -= 1; if (!b.buf[k]) delete b.buf[k]; add(s.used, k, 1); b.prog += sec; break; }
        b.prog = Math.max(0, b.prog - dt * (this.storm && s.wid === 'givre' ? 3 : 1) * (1 - this.lfx('fuel'))); this.stall(b, dt, b.prog > 0 || b.off ? '' : 'need');
      } else if (d.kind === 'launcher') {
        const o = this.dyson(), i = o ? this.sailRing() : -1, ok = i >= 0 && (b.buf.voile || 0) >= 1;
        this.stall(b, dt, i < 0 ? 'full' : ok ? '' : 'need'); if (!o || !ok) continue;
        b.prog += dt / d.period! * (this.has('salve') ? 4 : 1) * this.elecK(b); while (b.prog >= 1 && (b.buf.voile || 0) >= 1 && o.r[i] < RINGS[i].cap) { b.prog -= 1; b.buf.voile! -= 1; o.r[i]++; add(s.used, 'voile', 1); this.onSail?.(b); } if (!b.buf.voile) delete b.buf.voile; b.prog = Math.min(1, b.prog);
      } else if (d.kind === 'reactor') {
        this.tickReactor(b, d, dt);
      } else if (d.kind === 'silo') {
        // les déchets s'éteignent très lentement (un toutes les 2 min)
        const n = b.buf.dechet || 0; if (n > 0) { b.prog += dt / 120; while (b.prog >= 1) { b.prog -= 1; b.buf.dechet = Math.max(0, (b.buf.dechet || 0) - 1); } if (!b.buf.dechet) delete b.buf.dechet; }
        this.stall(b, dt, n >= d.cap! ? 'full' : '');
      } else if (d.kind === 'machine') {
        const r = this.rec(b);
        let ready = true;
        // il attaque la fournée suivante tant qu'il reste moins d'une fournée à sortir
        const batch = batchOf(r), free = this.waiting(b) < batch * floors(b) * (b.dr ? 2 : 1) + (b.dr ? 8 : 0); // (les drones passent prendre : on n'attend pas après eux)
        if (free) {
          for (const k in r.inputs) { const lack = r.inputs[k as ItemId]! - (b.buf[k as ItemId] || 0); if (lack > 0 && !this.joker(b, k as ItemId, lack)) { ready = false; break; } }
          if (ready) {
            b.prog += (d.real ? dt / this.tk : dt) * floors(b) * craft / r.seconds * this.heatK(b) * this.waterK(b) * this.powerK(b) * this.steamK(b) * this.elecK(b) * this.magicK(b);
            if (b.prog >= 1) {
              b.prog = Math.min(0.95, b.prog - 1); const ru = this.runeBatch(b, r.n), ox = b.ox ||= {};
              if (!ru.free) for (const [k, v] of entries(r.inputs)) { b.buf[k]! -= v; add(s.used, k, v); }
              for (const [k, v] of outputsOf(r)) { const n = v + (k === r.output ? ru.extra : 0); add(ox, k, n); add(s.made, k, n); } this.nextOut(b);
            }
          }
        }
        this.push(b);
        // fourneau : il chauffe en travaillant, refroidit à l'arrêt (deux fois plus vite qu'il ne chauffe)
        if (d.heat) { const on = free && ready; b.h = Math.max(0, Math.min(1, (b.h || 0) + (on ? dt / d.heat : -dt * 2 / d.heat))); }
        this.stall(b, dt, !free ? 'full' : !ready ? 'need' : '');
      } else if (d.kind === 'depot') {
        this.caravan(b, dt);
      } else if (d.kind === 'ask') {
        b.prog = Math.min(2, b.prog + dt * this.outSpeed(b)); const f = b.f;
        while (b.prog >= 1 && f && (b.buf[f] || 0) >= 1 && this.accept(b.x + DX[b.dir], b.y + DY[b.dir], f, b.dir, this.outSpeed(b))) { b.buf[f]! -= 1; b.prog -= 1; }
        b.prog = Math.min(1, b.prog); this.stall(b, dt, !f || !(b.buf[f]! >= 1) ? 'need' : '');
      } else if (d.kind === 'store') {
        let n = 0; for (const v of Object.values(b.buf)) n += v || 0;
        if (n > 0) {
          b.prog = Math.min(1, b.prog + dt * (d.cap ? 8 : 2));
          if (b.prog >= 1) {
            const rr = b.rr || 0;
            for (let k = 0; k < ITEM_ORDER.length; k++) {
              const it = ITEM_ORDER[(rr + k) % ITEM_ORDER.length];
              if ((b.buf[it] || 0) > 0 && this.accept(b.x + DX[b.dir], b.y + DY[b.dir], it, b.dir)) { b.buf[it]!--; b.prog = 0; b.rr = (rr + k + 1) % ITEM_ORDER.length; break; }
            }
          }
        }
        this.stall(b, dt, n >= (d.cap || RESERVE_CAP) ? 'full' : '');
      }
    }
    // sorties du camp, croisements, passerelles
    for (const b of s.buildings) {
      if (b.job?.k === 'build' && !b.job.to) continue;
      const d = BUILDINGS[b.type];
      if (d.kind === 'unloader') {
        if (b.off) { this.stall(b, dt, ''); continue; }
        const f = b.f, front = this.at(b.x + DX[b.dir], b.y + DY[b.dir]);
        const ok = !!f && this.touchesCamp(b) && (s.stock[f] || 0) >= 1 && !(front && (front.type === 'camp' || BUILDINGS[front.type].kind === 'grenier'));
        if (!ok) { this.stall(b, dt, 'need'); continue; }
        const uv = this.outSpeed(b); // la sortie du camp suit le sentier qu'elle remplit
        b.prog = Math.min(1 + Math.min(0.95, dt * uv), b.prog + dt * uv);
        if (b.prog >= 1) { this.carry = Math.min(0.95, b.prog - 1); if (this.accept(b.x + DX[b.dir], b.y + DY[b.dir], f!, b.dir, uv)) { s.stock[f!]! -= 1; b.prog -= 1; this.stall(b, dt, ''); } else this.stall(b, dt, 'full'); }
      } else if (d.kind === 'junction') {
        for (const k of ['ja', 'jb'] as const) {
          const sl = b[k]; if (!sl) continue;
          const sv = sl.v || d.speed!;
          sl.t = Math.min(1, sl.t + dt * sv * pathV);
          if (sl.t >= 1 && this.accept(b.x + DX[sl.d], b.y + DY[sl.d], sl.i, sl.d, sv)) b[k] = null;
        }
      } else if (d.kind === 'bridge' && b.q?.length) {
        const bv = b.v || d.speed!; // la passerelle va au rythme du sentier qui l'alimente
        b.prog = Math.min(1, b.prog + dt * bv * pathV);
        if (b.prog < 1) continue;
        const to = this.bridgeLink(b);
        if (to) { to.q = to.q || []; if (to.q.length < 4) { to.q.push(b.q.shift()!); to.v = bv; b.prog = 0; this.onBridge?.(b, to, to.q[to.q.length - 1]); } }
        else if (this.accept(b.x + DX[b.dir], b.y + DY[b.dir], b.q[0], b.dir, bv)) { b.q.shift(); b.prog = 0; }
      }
    }
    this.carry = 0; this.tickTrains(dt); this.tickChal(dt); this.tickMana(dt); this.tickLogic(dt); this.tickDrones(dt); this.tickEnv(dt); this.tickGal(dt);
    this.elecT += dt; if (this.elecT >= 0.5) { this.computeElec(this.elecT); this.elecT = 0; }
    this.steamT += dt; if (this.steamT > 1) { this.steamT = 0; this.steamDirty = true; if (this.wellsMoved) this.waterDirty = true; } // la pression des chaudières change
    this.powerAcc += dt; this.powerT += dt; if (this.powerT > 2) { this.powerT = 0; this.powerDirty = true; this.computePower(); if (s.devInf) this.devFill(); } // le vent change ; les grands ressorts se remontent même sans machine qui tourne
    this.tickPop(dt);
    this.tickUnits(dt);
    this.tickHeroWork(dt);
    const st = this.stageDef;
    if (st?.site && entries(st.site.need).every(([k, v]) => (s.delivered[k] || 0) >= v)) this.nextStage();
    s.playTime += dt;
  }

  // ------------------------------------------------------------------------------------------ grand projet
  /** Livrer au grand projet ce que le camp a en réserve. Renvoie ce qui a été livré. */
  deliver(): Cost {
    const st = this.stageDef, s = this.s, out: Cost = {};
    if (!st?.deliver) return out;
    for (const [k, v] of entries(st.deliver)) {
      const missing = v - (s.delivered[k] || 0), n = Math.min(missing, Math.floor(s.stock[k] || 0));
      if (n > 0) { s.stock[k]! -= n; add(s.delivered, k, n); out[k] = n; }
    }
    if (entries(st.deliver).every(([k, v]) => (s.delivered[k] || 0) >= v)) this.nextStage();
    return out;
  }
  private nextStage() { this.s.stage++; this.s.delivered = {}; this.onStage?.(); }
  /** L'âge suivant existe-t-il (et le grand projet de celui-ci est-il achevé) ? */
  canNextAge() { return this.projectDone && !!PROJECTS[this.s.project + 1]; }
  /** Passer à l'âge suivant : nouveau grand projet, nouveaux rangs du savoir, le chef va plus vite. */
  nextAge() {
    if (!this.canNextAge()) return false;
    this.s.project++; this.s.stage = 0; this.s.delivered = {};
    for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'extractor') this.recount(b); // de nouvelles veines se creusent
    this.onStage?.(); return true;
  }
  /** Avancement (0 à 1) du chantier `t` du grand projet, ou 1 s'il est achevé. */
  siteProgress(t: BuildingId) {
    const pi = PROJECTS.findIndex(p => p.stages.some(st => st.site?.building === t)); if (pi < 0) return 1;
    const i = PROJECTS[pi].stages.findIndex(st => st.site?.building === t);
    if (pi < this.s.project || (pi === this.s.project && this.s.stage > i)) return 1;
    if (pi > this.s.project || this.s.stage < i) return 0;
    let a = 0, tot = 0; for (const [k, v] of entries(PROJECTS[pi].stages[i].site!.need)) { a += Math.min(v, this.s.delivered[k] || 0); tot += v; }
    return a / tot;
  }

  // ------------------------------------------------------------------------------------------ savoir
  /** Coût d'une découverte (moins cher avec la Grotte ornée). */
  techCost(id: TechId): Cost { const m = this.mult('research'), out: Cost = {}; for (const [k, v] of entries(TECH[id].cost)) out[k] = Math.ceil(v / m); return out; }
  /** Part déjà apportée (0 à 1). */
  techProgress(id: TechId) { const c = this.techCost(id), p = this.s.rpaid[id] || {}; let a = 0, t = 0; for (const [k, v] of entries(c)) { a += Math.min(v, p[k] || 0); t += v; } return t ? a / t : 0; }
  private techPaidUp(id: TechId) { const p = this.s.rpaid[id] || {}; return entries(this.techCost(id)).every(([k, v]) => (p[k] || 0) >= v); }
  techState(id: TechId): 'done' | 'run' | 'ok' | 'locked' {
    if (this.has(id)) return 'done';
    const t = TECH[id];
    if (!(t.req.every(r => this.has(r)) && rankOpen(t.rank, this.s.stage, this.s.project))) return 'locked';
    return this.s.research === id ? 'run' : 'ok';
  }
  canResearch(id: TechId): { ok: boolean; why?: string } {
    const st = this.techState(id), t = TECH[id];
    if (st === 'done') return { ok: false, why: 'Déjà découvert' };
    if (st === 'locked') return { ok: false, why: !rankOpen(t.rank, this.s.stage, this.s.project) ? `Le rang ${t.rank} s'ouvre ${rankWhen(t.rank)}` : `Il faut d'abord : ${t.req.filter(r => !this.has(r)).map(r => TECH[r].name).join(', ')}` };
    return { ok: true };
  }
  /** Peut-on apporter quelque chose maintenant ? */
  canContribute(id: TechId) { if (!this.canResearch(id).ok) return false; const c = this.techCost(id), p = this.s.rpaid[id] || {}; return entries(c).some(([k, v]) => (p[k] || 0) < v && (this.s.stock[k] || 0) >= 1); }
  /** Apporter à une découverte tout ce que les réserves ont de ce qu'il lui faut. Elle devient la découverte choisie. */
  contribute(id: TechId): Cost {
    const moved: Cost = {}; if (!this.canResearch(id).ok) return moved;
    this.s.research = id;
    const c = this.techCost(id), p = this.s.rpaid[id] || (this.s.rpaid[id] = {});
    for (const [k, v] of entries(c)) { const n = Math.min(v - (p[k] || 0), Math.floor(this.s.stock[k] || 0)); if (n > 0) { this.s.stock[k]! -= n; add(p, k, n); moved[k] = n; } }
    if (this.techPaidUp(id)) this.finishTech(id);
    return moved;
  }
  /** Choisir la découverte qui reçoit le surplus (sans rien apporter). */
  focus(id: TechId | null) { if (!id || this.canResearch(id).ok) this.s.research = id; }
  /** Distance d'un comptoir au camp (en cases, à vol d'oiseau : les caravanes ont leurs pistes). */
  depotDist(b: Building) { const r = this.depotRoute(b); return r.ok ? Math.max(4, r.len) : Infinity; }
  /** Les pistes des caravanes (calculées à la demande, refaites quand la carte ou les bâtiments changent). */
  private routes = new Map<number, { key: string; ver: number; ok: boolean; len: number; pts: number[]; cum: number[] }>();
  routeVer = 0;
  /**
   * Piste d'une caravane, du comptoir au camp : elle contourne les montagnes, l'eau profonde (sauf sur un pont) et les
   * éboulis ; les sentiers la font aller plus vite, le gué la ralentit. len = durée du trajet en « cases de plaine ».
   */
  depotRoute(b: Building) {
    const c = this.camp, key = `${b.x},${b.y},${c.x},${c.y}`, old = this.routes.get(b.id);
    if (old && old.key === key && old.ver === this.routeVer) return old;
    if (haulOf(BUILDINGS[b.type]).fly) { // en avion : tout droit
      const L = Math.hypot(c.x - b.x, c.y - b.y), r = { key, ver: this.routeVer, ok: true, len: L, pts: [b.x + 1.5, b.y + 1.5, c.x + 1.5, c.y + 2.6], cum: [0, L] };
      this.routes.set(b.id, r); return r;
    }
    const sx = b.x, sy = b.y, gx = c.x + 1, gy = c.y + 1;
    const res = this.astarPath(sx, sy, gx, gy, (x, y) => this.caravanCost(x, y), 512, 120000, 2);
    const pts: number[] = [sx + 1, sy + 1], cum: number[] = [0];
    let len = 0;
    for (const [x, y, g] of res.path) { pts.push(x, y); cum.push(g); len = g; }
    pts.push(c.x + 1.5, c.y + 2.6); cum.push(len + 1);
    const r = { key, ver: this.routeVer, ok: res.ok, len: len + 1, pts, cum };
    this.routes.set(b.id, r); return r;
  }
  /** Position de la caravane sur sa piste (k = 0 au comptoir, 1 au camp), en cases. */
  routeAt(b: Building, k: number): [number, number] {
    const r = this.depotRoute(b), t = k * r.cum[r.cum.length - 1];
    let i = 1; while (i < r.cum.length - 1 && r.cum[i] < t) i++;
    const a = r.cum[i - 1], z = r.cum[i], f = z > a ? (t - a) / (z - a) : 0;
    return [r.pts[2 * i - 2] + (r.pts[2 * i] - r.pts[2 * i - 2]) * f, r.pts[2 * i - 1] + (r.pts[2 * i + 1] - r.pts[2 * i - 1]) * f];
  }
  private caravanCost(x: number, y: number) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return 0;
    if (this.gateAt(x, y)) return 0;
    const g = this.w.ground.get(y * W + x), on = this.at(x, y), k = on ? BUILDINGS[on.type].kind : '';
    if (k === 'bridge') return 0.8;
    if (isMountain(g) || g === 4) return 0;
    if (k === 'path') return 0.6; // sur un sentier, la caravane roule mieux
    return g === 3 ? 2 : 1;
  }
  /** Objets qu'un comptoir livre au camp par minute, au mieux (une caravane pleine à chaque voyage). */
  depotRate(b: Building) { const h = haulOf(BUILDINGS[b.type]); return h.load / (2 * this.depotDist(b) / h.speed + 4) * 60; }
  /** Durée (s) d'un trajet entre un dépôt et le camp, au rythme de son véhicule en ce moment (sans essence, trois fois plus long). */
  haulTrip(b: Building) { return this.depotDist(b) / haulOf(BUILDINGS[b.type]).speed * (b.car?.dry ? 3 : 1); }
  /** La caravane d'un comptoir : elle part pleine (ou au bout de 20 s s'il y a quelque chose), livre au camp et revient. */
  private caravan(b: Building, dt: number) {
    const c = b.car || (b.car = { ph: 'retour', t: 0, load: {} });
    c.t -= dt;
    if (c.t > 0) return;
    const hl = haulOf(BUILDINGS[b.type]), trip = this.haulTrip(b);
    if (!isFinite(trip)) { c.ph = 'retour'; c.t = 5; this.stall(b, dt, 'need'); return; } // pas de piste jusqu'au camp
    if (c.ph === 'aller') { c.ph = 'camp'; c.t = 0; }
    if (c.ph === 'camp') {
      // au camp : on décharge (ce qui ne rentre pas reste sur la caravane : rien n'est perdu)
      for (const k of Object.keys(c.load) as ItemId[]) { const n = Math.floor(c.load[k] || 0); if (!n) { delete c.load[k]; continue; } const got = this.store(k, n); c.load[k] = n - got; if (!c.load[k]) delete c.load[k]; }
      if (Object.keys(c.load).length) { c.t = 2; this.stall(b, dt, 'full'); return; }
      c.ph = 'retour'; c.t = trip; return;
    }
    // au comptoir : on charge
    let n = 0; for (const k in b.buf) n += b.buf[k as ItemId] || 0;
    c.wait = (c.wait || 0) + Math.max(dt, -c.t);
    if (n >= hl.load || (n > 0 && c.wait >= 20)) {
      let room = hl.load;
      if (hl.fuel) { // un camion ou un avion fait le plein avant de partir (essence des réserves)
        const st = this.s.stock; if ((st.essence || 0) >= hl.fuel) { st.essence! -= hl.fuel; add(this.s.used, 'essence', hl.fuel); delete c.dry; } else c.dry = true;
      }
      for (const k of Object.keys(b.buf) as ItemId[]) { const take = Math.min(room, b.buf[k] || 0); if (take > 0) { add(c.load, k, take); b.buf[k]! -= take; room -= take; if (!b.buf[k]) delete b.buf[k]; } if (!room) break; }
      c.ph = 'aller'; c.t = this.haulTrip(b); c.wait = 0; this.stall(b, dt, '');
    } else { c.t = 0; this.stall(b, dt, n ? '' : 'need'); }
  }
  // ------------------------------------------------------------------------------------------ chemin de fer
  // Un train vit dans une remise (une remise = un train). Le joueur lui donne une ligne : la gare A où il charge, la gare B
  // où il décharge ; il fait l'aller-retour sur les voies. Les voies à sens unique ne se parcourent que dans le sens de
  // leur flèche. Les trains ne se traversent jamais : chacun réserve les cases qu'il occupe plus une d'avance, et attend si
  // une autre est prise ; bloqué trop longtemps, il cherche un autre chemin.
  private pathCache = new Map<string, number[] | null>();
  private pathVer = -1;
  /** Peut-on aller de la case i à la case voisine j (dx, dy) sur une voie ? (sens unique respecté) */
  private railStepOk(i: number, j: number, dx: number, dy: number) {
    for (const k of [i, j]) {
      const o = this.gget(k); if (!o || !BUILDINGS[o.type].oneway) continue;
      const a = (o.o8 ?? 0) * Math.PI / 4; if (Math.cos(a) * dx + Math.sin(a) * dy <= 0.01) return false;
    }
    return true;
  }
  /**
   * Chemin sur les voies, des cases `from` jusqu'à une case du bâtiment `to` (gare ou remise) : Dijkstra sur 8 directions,
   * sans passer par les cases de `avoid`. Rend la liste des cases (départ et arrivée comprises), ou null.
   */
  railPath(from: number[], to: Building, avoid?: Set<number>): number[] | null {
    const key = avoid ? '' : `${from.join(',')}>${to.id}`;
    if (this.pathVer !== this.routeVer) { this.pathCache.clear(); this.pathVer = this.routeVer; }
    if (key && this.pathCache.has(key)) return this.pathCache.get(key)!;
    const goal = new Set(this.tiles(to.type, to.x, to.y, to.dir).map(([x, y]) => y * W + x)), start = new Set(from);
    const dist = new Map<number, number>(), prev = new Map<number, number>(), heap: [number, number][] = [];
    const push = (f: number, i: number) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    for (const i of from) { dist.set(i, 0); push(0, i); }
    let end = -1, n = 0;
    while (heap.length && n++ < 80000) {
      const [g, i] = pop(); if (g > (dist.get(i) ?? Infinity)) continue;
      if (goal.has(i) && !start.has(i)) { end = i; break; }
      const x = i % W, y = Math.floor(i / W), here = this.gget(i), onRail = !!here && BUILDINGS[here.type].kind === 'rail';
      if (!onRail && !start.has(i)) continue; // on ne traverse ni les gares ni les remises
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const j = (y + dy) * W + (x + dx); if (start.has(j) || avoid?.has(j)) continue;
        const o = this.gget(j); if (!o || !this.active(o)) continue;
        const ko = BUILDINGS[o.type].kind;
        if (ko !== 'rail' && !(goal.has(j) && onRail)) continue; // on entre dans le bâtiment d'arrivée depuis une voie
        if (ko === 'rail' && !onRail && start.has(i) === false) continue;
        if (!this.railStepOk(i, j, dx, dy)) continue;
        const g2 = g + (dx && dy ? 1.414 : 1);
        if (g2 < (dist.get(j) ?? Infinity)) { dist.set(j, g2); prev.set(j, i); push(g2, j); }
      }
    }
    let path: number[] | null = null;
    if (end >= 0) { path = []; for (let i: number | undefined = end; i !== undefined; i = prev.get(i)) path.push(i); path.reverse(); }
    if (key) this.pathCache.set(key, path);
    return path;
  }
  /** Les cases d'un bâtiment (point de départ d'un chemin). */
  private tilesIdx(b: Building) { return this.tiles(b.type, b.x, b.y, b.dir).map(([x, y]) => y * W + x); }
  private cumCache = new WeakMap<number[], number[]>();
  private cumOf(p: number[]) {
    let c = this.cumCache.get(p); if (c) return c;
    c = [0]; for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k]; c.push(c[k - 1] + Math.hypot(b % W - a % W, Math.floor(b / W) - Math.floor(a / W))); }
    this.cumCache.set(p, c); return c;
  }
  trainSpeed(t: Train) { return LOCOS[t.loco]?.speed || 5; }
  trainCap(t: Train) { return Math.min(t.wag, LOCOS[t.loco]?.wagons || 0) * WAGON_CAP; }
  trainLen(t: Train) { return (1 + t.wag) * 0.95; }
  /** Le train d'une remise. */
  remiseTrain(b: Building) { return (this.s.trains || []).find(t => t.home === b.id); }
  /** Atteler une locomotive dans une remise (prise au camp ; l'ancienne y retourne). Crée le train s'il n'existe pas. */
  attachLoco(b: Building, item: ItemId) {
    if (!LOCOS[item] || (this.s.stock[item] || 0) < 1) return false;
    let t = this.remiseTrain(b);
    if (t && t.loco === item) return false;
    if (t && t.leg !== 'remise') return false; // on change la locomotive quand le train est rangé
    this.s.stock[item]! -= 1;
    if (!t) { t = { id: this.s.nextId++, home: b.id, loco: item, wag: 0, leg: 'remise', p: [], s: 0, load: {}, wait: 0 }; (this.s.trains ||= []).push(t); }
    else add(this.s.stock, t.loco, 1);
    t.loco = item; const max = LOCOS[item]!.wagons; if (t.wag > max) { add(this.s.stock, 'wagon', t.wag - max); t.wag = max; }
    return true;
  }
  /** Ajouter (+1) ou rendre (−1) un wagon au train d'une remise (seulement quand il y est rangé). */
  addWagon(b: Building, d: number) {
    const t = this.remiseTrain(b); if (!t || t.leg !== 'remise') return false;
    const max = LOCOS[t.loco]!.wagons;
    if (d > 0) { if (t.wag >= max || (this.s.stock.wagon || 0) < 1) return false; this.s.stock.wagon! -= 1; t.wag++; return true; }
    if (t.wag <= 0) return false; add(this.s.stock, 'wagon', 1); t.wag--; return true;
  }
  /** Ranger le train : il rend sa locomotive et ses wagons au camp (seulement s'il est dans sa remise). */
  storeTrain(b: Building) {
    const t = this.remiseTrain(b); if (!t || t.leg !== 'remise') return false;
    add(this.s.stock, t.loco, 1); if (t.wag) add(this.s.stock, 'wagon', t.wag); for (const [k, v] of entries(t.load)) if (v > 0) add(this.s.stock, k, v);
    this.s.trains = this.s.trains!.filter(x => x !== t); return true;
  }
  /** Les gares du réseau, numérotées dans l'ordre où elles ont été posées (pour les choisir dans une ligne). */
  stations() { return this.s.buildings.filter(b => BUILDINGS[b.type].kind === 'station'); }
  stationName(b: Building) { return `Gare ${this.stations().indexOf(b) + 1}`; }
  /** Position (en cases), cap de la voie et visibilité d'un véhicule du train à `dist` cases derrière la tête. */
  trainCar(t: Train, back: number): [number, number, number] | null {
    if (t.leg === 'remise' || t.leg === 'aA' || t.leg === 'aB' || t.p.length < 2) return null;
    const c = this.cumOf(t.p), d = t.s - back, L = c[c.length - 1];
    if (d < 0.45 || d > L - 0.45) return null; // encore dans le bâtiment de départ, ou déjà dans celui d'arrivée
    let i = 1; while (i < c.length - 1 && c[i] < d) i++;
    const a = c[i - 1], z = c[i], f = z > a ? (d - a) / (z - a) : 0, p0 = t.p[i - 1], p1 = t.p[i];
    const x0 = p0 % W + 0.5, y0 = Math.floor(p0 / W) + 0.5, x1 = p1 % W + 0.5, y1 = Math.floor(p1 / W) + 0.5;
    return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, Math.atan2(y1 - y0, x1 - x0)];
  }
  /** Cases du chemin entre les distances d0 et d1. */
  private pathTiles(t: Train, d0: number, d1: number, out: number[]) {
    const c = this.cumOf(t.p);
    for (let k = 0; k < t.p.length; k++) if (c[k] >= d0 - 0.5 && c[k] <= d1 + 0.5) out.push(t.p[k]);
    return out;
  }
  /** Où le train repart : les cases du bâtiment où il se trouve. */
  private trainAt(t: Train): Building | undefined {
    const id = t.leg === 'aA' ? this.loadStop(t)?.id : t.leg === 'aB' ? t.b : t.leg === 'remise' ? t.home : undefined;
    return id !== undefined ? this.byId.get(id) : undefined;
  }
  /** Les tronçons que des trains en route vont parcourir (« u>v ») : un train ne part pas s'il devrait en prendre un à contresens. */
  private edges = new Set<string>();
  private trainGo(t: Train, from: Building, to: Building, leg: Train['leg']) {
    const p = this.railPath(this.tilesIdx(from), to); if (!p) return false;
    for (let j = 0; j + 1 < p.length; j++) if (this.edges.has(`${p[j + 1]}>${p[j]}`)) { t.blocked = true; return true; } // un train vient en face : il attend à quai
    t.blocked = false;
    for (let j = 0; j + 1 < p.length; j++) this.edges.add(`${p[j]}>${p[j + 1]}`);
    t.p = p; t.s = 0; t.leg = leg; t.wait = 0; return true;
  }
  /** La circulation : chaque train avance, charge, décharge, rentre à la remise. */
  private tickTrains(dt: number) {
    const ts = this.s.trains; if (!ts || !ts.length) return;
    // les trains dont la remise a disparu ont été rendus avec elle : on les retire
    for (let k = ts.length - 1; k >= 0; k--) if (!this.byId.has(ts[k].home)) ts.splice(k, 1);
    // cases occupées : un train en route occupe sa longueur plus une case d'avance
    const occ = new Map<number, number>();
    const mark = (t: Train) => { if (t.p.length < 2 || !this.moving(t)) return; for (const i of this.pathTiles(t, t.s - this.trainLen(t), t.s + 1, [])) if (!occ.has(i)) occ.set(i, t.id); };
    for (const t of ts) mark(t);
    this.edges.clear();
    for (const t of ts) if (this.moving(t)) { const c = this.cumOf(t.p); let k = 0; while (k < c.length - 1 && c[k + 1] <= t.s) k++; for (let j = Math.max(0, k - Math.ceil(this.trainLen(t))); j + 1 < t.p.length; j++) this.edges.add(`${t.p[j]}>${t.p[j + 1]}`); }
    for (const t of ts) {
      const A = t.a !== undefined ? this.byId.get(t.a) : undefined, B = t.b !== undefined ? this.byId.get(t.b) : undefined;
      const home = this.byId.get(t.home)!, line = !!A && !!B && A !== B && t.wag > 0;
      if (this.moving(t)) {
        const c = this.cumOf(t.p), L = c[c.length - 1];
        let want = Math.min(L, t.s + this.trainSpeed(t) * dt);
        // la case libre la plus loin devant : on s'arrête avant une case prise par un autre train
        for (let k = 0; k < t.p.length; k++) { if (c[k] <= t.s + 1 - 0.01 || c[k] > want + 1) continue; const o = occ.get(t.p[k]); if (o !== undefined && o !== t.id) { want = Math.min(want, Math.max(t.s, c[k] - 1.5)); break; } }
        if (want <= t.s + 1e-6 && t.s < L) {
          t.wait += dt;
          if (t.wait > 12) { // bloqué : un autre chemin, en évitant les cases des autres trains
            t.wait = 0; let k = 0; while (k < c.length - 1 && c[k + 1] <= t.s) k++;
            const target = this.byId.get(t.leg === 'versA' ? this.loadStop(t)?.id ?? t.a! : t.leg === 'versB' ? t.b! : t.home);
            const avoid = new Set<number>(); for (const [i, id] of occ) if (id !== t.id) avoid.add(i);
            const alt = target ? this.railPath([t.p[k]], target, avoid) : null;
            if (alt && alt.length > 1) { t.p = t.p.slice(0, k).concat(alt); }
          }
          continue;
        }
        t.wait = 0; t.s = want;
        for (const i of this.pathTiles(t, t.s - this.trainLen(t), t.s + 1, [])) if (!occ.has(i)) occ.set(i, t.id);
        if (t.s >= L - 1e-6) { // arrivé
          t.leg = t.leg === 'versA' ? 'aA' : t.leg === 'versB' ? 'aB' : 'remise'; t.s = 0; t.p = []; t.wait = 0;
        }
        continue;
      }
      const here = this.trainAt(t);
      if (!here) { if (!this.trainGo(t, home, home, 'retour')) { t.leg = 'remise'; } continue; } // la gare a disparu : il rentre
      t.wait += dt;
      if (t.leg === 'remise') {
        if (line && t.wait > 1) { t.vi = 0; if (!this.trainGo(t, home, A!, 'versA')) t.wait = -2; }
        continue;
      }
      if (!line) { if (!this.trainGo(t, here, home, 'retour')) t.wait = -3; continue; } // plus de ligne : il rentre
      if (t.leg === 'aA') { // il charge ce qui attend sur le quai
        let room = this.trainCap(t); for (const k in t.load) room -= t.load[k as ItemId] || 0;
        const S = this.loadStop(t) || A!, next = this.nextStop(t);
        for (const k of Object.keys(S.buf) as ItemId[]) { const take = Math.min(room, Math.floor(S.buf[k] || 0)); if (take > 0) { add(t.load, k, take); S.buf[k]! -= take; room -= take; if (!S.buf[k]) delete S.buf[k]; } if (!room) break; }
        const has = Object.keys(t.load).length > 0;
        if (room && next && t.wait >= 4) { const v = t.vi || 0; t.vi = next.i; const go = this.trainGo(t, S, next.b, 'versA'); if (!go || t.blocked) { t.vi = v; t.wait = go ? 3 : 0; } continue; } // il complète à la gare suivante
        if (room && t.via?.length && t.wait >= 20 && (!has || t.full)) { if (S === A) { t.wait = 0; continue; } const v = t.vi; t.vi = 0; const go = this.trainGo(t, S, A!, 'versA'); if (!go || t.blocked) { t.vi = v; t.wait = 15; } continue; } // rien à emporter (ou pas assez) : il refait le tour
        if ((!room || (has && t.wait >= 20 && !t.full)) && !this.trainGo(t, S, B!, 'versB')) t.wait = 15;
        continue;
      }
      if (t.leg === 'aB') { // il décharge sur le quai d'arrivée
        let n = 0; for (const k in B!.ob || {}) n += B!.ob![k as ItemId] || 0;
        const ob = B!.ob ||= {};
        for (const k of Object.keys(t.load) as ItemId[]) { const take = Math.min(STATION_CAP - n, Math.floor(t.load[k] || 0)); if (take > 0) { add(ob, k, take); t.load[k]! -= take; n += take; } if (!t.load[k]) delete t.load[k]; }
        if (!Object.keys(t.load).length) { t.vi = 0; if (!this.trainGo(t, B!, A!, 'versA')) t.wait = 0; }
      }
    }
  }
  /** La gare où ce train charge en ce moment (la première, ou une des suivantes). */
  loadStop(t: Train): Building | undefined { const v = t.vi || 0, b = v ? this.byId.get(t.via?.[v - 1] ?? -1) : undefined; return b || (t.a !== undefined ? this.byId.get(t.a) : undefined); }
  private nextStop(t: Train) { for (let i = (t.vi || 0) + 1; i <= (t.via?.length || 0); i++) { const b = this.byId.get(t.via![i - 1]); if (b && b.id !== t.b) return { i, b }; } return null; }
  private moving(t: Train) { return t.leg === 'versA' || t.leg === 'versB' || t.leg === 'retour'; }
  /** Gare : ce que les trains y ont déchargé entre dans les réserves (contre le camp) ou sort par la flèche. */
  private unloadStation(b: Building, dt: number) {
    const ob = b.ob || {}, keys = Object.keys(ob).filter(k => (ob[k as ItemId] || 0) > 0) as ItemId[];
    if (!keys.length) { this.stall(b, dt, ''); return; }
    if (this.touchesCamp(b)) {
      let moved = 0;
      for (const k of keys) { const n = Math.min(ob[k] || 0, Math.ceil(40 * dt) + 1); const got = this.store(k, n); ob[k]! -= got; moved += got; if (!ob[k]) delete ob[k]; }
      this.stall(b, dt, moved ? '' : 'full'); return;
    }
    if (!b.out) { const k = keys[(b.rr = ((b.rr || 0) + 1) % keys.length)] || keys[0]; ob[k]! -= 1; if (!ob[k]) delete ob[k]; b.out = k; }
    this.push(b); this.stall(b, dt, b.out ? 'full' : '');
  }
  /** Des gisements cachés apparaissent (la scène repeint le sol). */
  onReveal2: (() => void) | null = null;
  private finishTech(id: TechId) {
    this.s.tech.push(id); delete this.s.rpaid[id];
    if (this.w.hidden.some(n => HIDDEN_BY[n] === id)) { this.w.hidden = this.w.hidden.filter(n => HIDDEN_BY[n] !== id); for (const b of this.s.buildings) if (BUILDINGS[b.type].kind === 'extractor') this.recount(b); this.onReveal2?.(); }
    if (this.s.research === id) this.s.research = null;
    this.jobsDirty = true; this.onTech?.(id);
  }

  // ------------------------------------------------------------------------------------------ le chef du clan
  private heroLast: [number, number] | null = null;
  /** Où le chef bute, pour l'afficher : 'eau', 'montagne', 'frontiere' ou ''. */
  heroBump: '' | 'eau' | 'montagne' | 'frontiere' = '';
  heroWading = false;
  /** Ce que le savoir donne au chef : vitesse, vue, eau profonde (vitesse sur l'eau, 0 = interdit), cheval. */
  heroStats() {
    let speed = 1, sight = HERO.sight, deep = 0, horse = false, balloon = false, plane = false, dragon = false, shuttle = false;
    for (const t of this.s.tech) { const h = TECH[t].hero; if (!h) continue; speed += h.speed || 0; sight += h.sight || 0; deep += h.deepWater || 0; horse ||= !!h.horse; balloon ||= !!h.balloon; plane ||= !!h.plane; dragon ||= !!h.dragon; shuttle ||= !!h.shuttle; }
    if (this.s.wid && !this.s.dev) return { speed: HERO.speed * speed * this.lawMul('hero') * HERO.horse * (shuttle ? 4.2 : 2.2), sight: sight + 4, deep: 0, horse: false, hasHorse: false, hasBalloon: false, balloon: false, hasPlane: false, plane: false, hasDragon: false, dragon: false, hasShuttle: false, shuttle: true, fly: true }; // ailleurs que sur Terre, il vole : pas d'air, pas de routes
    // le cheval (et le ballon) débloqués, le joueur choisit sa monture : une seule à la fois
    const hasHorse = horse, hasBalloon = balloon, hasPlane = plane, hasDragon = dragon, hasShuttle = shuttle; shuttle = shuttle && this.s.mount === 'navette'; dragon = dragon && this.s.mount === 'dragon'; plane = plane && !dragon && this.s.mount === 'avion'; balloon = balloon && this.s.mount === 'ballon'; horse = horse && !balloon && !plane && !dragon && !shuttle && this.s.mount !== 'pied';
    // mode développeur : le chef vole, passe partout, très vite, et voit très loin
    if (this.s.dev) return { speed: HERO.speed * speed * 7, sight: 36, deep: 1.25, horse: false, hasHorse: false, hasBalloon: false, balloon: false, hasPlane: false, plane: false, hasDragon: false, dragon: false, hasShuttle: false, shuttle: false, fly: true };
    // en ballon : il survole montagnes et eaux, un peu plus vite qu'à cheval, mais les cols fermés l'arrêtent toujours
    return { speed: HERO.speed * speed * this.lawMul('hero') * (shuttle ? HERO.horse * 4.2 : dragon ? HERO.horse * 3.2 : plane ? HERO.horse * 2.2 : balloon ? HERO.horse * 1.2 : horse ? HERO.horse : 1), sight, deep: Math.min(1.25, deep), horse, hasHorse, hasBalloon, balloon, hasPlane, plane, hasDragon, dragon, hasShuttle, shuttle, fly: balloon || plane || dragon || shuttle };
  }
  heroBoat = false;
  private heroOk(x: number, y: number) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
    if (this.s.dev) return true; // en vol : rien ne l'arrête
    if (!this.inTerritory(Math.floor(x), Math.floor(y)) || this.gateAt(Math.floor(x), Math.floor(y))) { this.heroBump = 'frontiere'; return false; }
    const g = groundAt(this.w, Math.floor(x), Math.floor(y));
    if (isMountain(g) || (heroBlocked(g) && !this.heroStats().deep)) { this.heroBump = isMountain(g) ? 'montagne' : 'eau'; return false; }
    return true;
  }
  /** Le chef voit-il la case (x, y) ? On peut y construire, même hors du territoire. */
  inHeroSight(x: number, y: number) { const h = this.s.hero; return Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y) <= this.heroStats().sight; }
  /** Case praticable pour le chef (et son coût : l'eau ralentit). 0 = infranchissable. */
  private heroCost(x: number, y: number, deep: number) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return 0;
    if (!this.inTerritory(x, y) || this.gateAt(x, y)) return 0;
    const g = this.w.ground.get(y * W + x);
    if (isMountain(g)) return 0;
    if (g === 4) return deep ? 1 / deep : 0;
    return g === 3 ? 2 : 1;
  }
  private heroPath: [number, number][] = [];
  private heroGoal = -1;
  private heroRepath = 0;
  /**
   * Chemin du chef : A* sur les cases (montagne et frontière interdites, eau profonde seulement en bateau, eau peu
   * profonde lente). Si le but est inaccessible, il va au plus près.
   */
  private findPath(sx: number, sy: number, gx: number, gy: number, deep: number): [number, number][] {
    return this.astarPath(sx, sy, gx, gy, (x, y) => this.heroCost(x, y, deep), AW, 6000, 0).path.map(([x, y]) => [x, y] as [number, number]);
  }
  private bufs = new Map<number, { gS: Float32Array; from: Float64Array; mark: Uint32Array; closedM: Uint32Array; gen: number }>();
  /**
   * A* sur les cases, dans une fenêtre de win × win cases centrée entre le départ et le but. cost(x, y) = 0 pour
   * une case interdite. Rend le chemin (centres des cases et coût cumulé) ; ok = but atteint (à « près » cases près).
   * S'il est inaccessible, le chemin mène au plus près.
   */
  astarPath(sx: number, sy: number, gx: number, gy: number, cost: (x: number, y: number) => number, win: number, maxN: number, near: number): { ok: boolean; path: [number, number, number][] } {
    const start = sy * W + sx, goal = gy * W + gx;
    const AW = win;
    // tableaux gardés d'un appel à l'autre (la carte est grande) : une case n'est valide que si elle porte la marque de cet appel
    // la recherche se fait dans une fenêtre de 256 × 256 cases autour du chef (la carte peut être immense)
    let A = this.bufs.get(AW); if (!A) { A = { gS: new Float32Array(AW * AW), from: new Float64Array(AW * AW), mark: new Uint32Array(AW * AW), closedM: new Uint32Array(AW * AW), gen: 0 }; this.bufs.set(AW, A); }
    const gen = ++A.gen, gS = A.gS, from = A.from, mark = A.mark, closedM = A.closedM;
    const ox = Math.floor((sx + gx) / 2) - AW / 2, oy = Math.floor((sy + gy) / 2) - AW / 2;
    const L = (i: number) => { const x = i % W - ox, y = Math.floor(i / W) - oy; return x < 0 || y < 0 || x >= AW || y >= AW ? -1 : y * AW + x; };
    const G = (l: number) => mark[l] === gen ? gS[l] : Infinity;
    const heap: [number, number][] = []; // [f, i]
    const push = (f: number, i: number) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const hfn = (i: number) => Math.hypot(i % W - gx, Math.floor(i / W) - gy);
    { const l = L(start); gS[l] = 0; mark[l] = gen; from[l] = -1; } push(hfn(start), start);
    let best = start, bestH = hfn(start), n = 0;
    while (heap.length && n++ < maxN) {
      const [, i] = pop(), li = L(i); if (closedM[li] === gen) continue; closedM[li] = gen;
      if (i === goal) { best = i; break; }
      const hi = hfn(i); if (hi < bestH) { bestH = hi; best = i; }
      const x = i % W, y = Math.floor(i / W);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy, c = cost(nx, ny); if (!c) continue;
        if (dx && dy && (!cost(x + dx, y) || !cost(x, y + dy))) continue; // pas de coin coupé
        const j = ny * W + nx, lj = L(j); if (lj < 0) continue;
        const g2 = gS[li] + c * (dx && dy ? 1.414 : 1);
        if (g2 < G(lj)) { gS[lj] = g2; mark[lj] = gen; from[lj] = i; push(g2 + hfn(j), j); }
      }
    }
    const out: [number, number, number][] = [];
    for (let i = best; i !== -1 && i !== start; i = from[L(i)]) out.push([i % W + 0.5, Math.floor(i / W) + 0.5, gS[L(i)]]);
    return { ok: bestH <= near + 0.01 || best === goal, path: out.reverse() };
  }
  /** Le chef suit la vue en contournant les obstacles, et découvre la carte autour de lui. */
  moveHero(tx: number, ty: number, dt: number): boolean {
    const h = this.s.hero, st = this.heroStats();
    if (!this.heroLast) this.heroLast = [h.x, h.y];
    const gh = groundAt(this.w, Math.floor(h.x), Math.floor(h.y));
    this.heroWading = !st.fly && gh === 3; this.heroBoat = !st.fly && gh === 4;
    this.heroBump = '';
    if (st.fly) { // en vol : tout droit vers la cible, au-dessus des montagnes et de l'eau (en ballon, pas au-delà des cols fermés)
      const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy), step = Math.min(d, st.speed * dt);
      this.heroPath = [];
      if (d > 0.05) {
        const nx = Math.max(1, Math.min(W - 2, h.x + dx / d * step)), ny = Math.max(1, Math.min(H - 2, h.y + dy / d * step));
        if (!this.s.dev && (!this.inTerritory(Math.floor(nx), Math.floor(ny)) || this.gateAt(Math.floor(nx), Math.floor(ny)))) { this.heroBump = 'frontiere'; return false; }
        h.x = nx; h.y = ny;
      }
      if (Math.hypot(h.x - (this.heroLast?.[0] ?? 0), h.y - (this.heroLast?.[1] ?? 0)) >= 4) { this.heroLast = [h.x, h.y]; this.reveal(h.x, h.y, st.sight); }
      return d > 0.3;
    }
    const gx = Math.max(1, Math.min(W - 2, Math.floor(tx))), gy = Math.max(1, Math.min(H - 2, Math.floor(ty)));
    const far = Math.hypot(tx - h.x, ty - h.y) > 2.2;
    this.heroRepath -= dt;
    if (far && (gy * W + gx !== this.heroGoal || (!this.heroPath.length && this.heroRepath <= 0))) {
      if (this.heroRepath <= 0 || gy * W + gx !== this.heroGoal) {
        this.heroGoal = gy * W + gx; this.heroRepath = 0.6;
        this.heroPath = this.findPath(Math.floor(h.x), Math.floor(h.y), gx, gy, st.deep);
        const end = this.heroPath[this.heroPath.length - 1];
        if (!end || Math.hypot(end[0] - tx, end[1] - ty) > 3) { // but inaccessible : on dit pourquoi
          const g = groundAt(this.w, gx, gy);
          this.heroBump = !this.inTerritory(gx, gy) || this.gateAt(gx, gy) ? 'frontiere' : isMountain(g) ? 'montagne' : 'eau';
        }
      }
    }
    if (!far) this.heroPath = [];
    let moving = false, budget = st.speed * dt * (this.heroBoat ? st.deep || 0.4 : this.heroWading ? 0.5 : 1);
    while (budget > 0 && this.heroPath.length) {
      const [wx, wy] = this.heroPath[0], dx = wx - h.x, dy = wy - h.y, d = Math.hypot(dx, dy);
      if (d <= budget) { h.x = wx; h.y = wy; budget -= d; this.heroPath.shift(); moving = true; }
      else { h.x += dx / d * budget; h.y += dy / d * budget; budget = 0; moving = true; }
    }
    if (Math.hypot(h.x - this.heroLast[0], h.y - this.heroLast[1]) >= 2 || !this.isSeen(Math.floor(h.x), Math.floor(h.y))) {
      this.heroLast = [h.x, h.y];
      const r = st.sight; let fresh = false;
      for (let j = -r; j <= r && !fresh; j += 2) for (let i = -r; i <= r; i += 2) if (i * i + j * j <= r * r && !this.isSeen(Math.floor(h.x + i), Math.floor(h.y + j)) && h.x + i >= 0 && h.y + j >= 0 && h.x + i < W && h.y + j < H) { fresh = true; break; }
      if (fresh) this.reveal(h.x, h.y, r);
    }
    return moving;
  }
  /** Chantier sur lequel le chef donne un coup de main (à portée de vue), pour l'afficher. */
  heroJob: [number, number] | null = null;
  /** Le chef aide aux chantiers qu'il voit : il travaille comme un bâtisseur, sans marcher. */
  private tickHeroWork(dt: number) {
    this.heroJob = null;
    const h = this.s.hero, sight = this.heroStats().sight, jobs = this.jobList();
    if (!jobs.length) return;
    let best = -1, bd = sight + 0.01;
    for (const k of jobs) { const p = this.jobPos(k); if (!p) continue; const d = Math.hypot(p[0] - h.x, p[1] - h.y); if (d < bd) { bd = d; best = k; } }
    if (best === -1) return;
    const pos = this.jobPos(best)!; this.heroJob = pos;
    const bs = this.builderStats().build;
    if (best < 0) { const c = this.s.cut.find(c => c.i === -best - 1); if (c) { c.w -= dt * bs; if (c.w <= 0) { this.fell(c.i); this.claimed.delete(best); } } return; }
    const b = this.byId.get(best); if (!b?.job) return;
    b.job.w -= dt * bs;
    if (b.job.w <= 0) { this.finish(b); this.claimed.delete(best); for (const u of this.s.units) if (u.job === best) { u.job = null; u.ph = 'home'; } }
  }

  // ------------------------------------------------------------------------------------------ schéma
  /** Coût total d'un schéma. */
  planCost(plan: PlanItem[]): Cost { const c: Cost = {}; for (const p of plan) for (const [k, v] of entries(BUILDINGS[p.type].cost)) add(c, k, v); return c; }
  /**
   * Lancer les travaux d'un schéma : tout ce qui est payable est posé (dans l'ordre), le reste est rendu.
   * Renvoie ce qui reste à poser (faute de ressources ou de place).
   */
  buildPlan(plan: PlanItem[]): { placed: number; left: PlanItem[] } {
    let placed = 0; const left: PlanItem[] = [];
    for (const p of plan) { const b = this.place(p.type, p.x, p.y, p.dir); if (b) { placed++; if (p.f) b.f = p.f; if (p.ff) b.ff = [...p.ff]; if (p.ri) b.ri = p.ri; if (p.cfg) { b.lg = p.cfg.lg && { ...p.cfg.lg }; b.dr = p.cfg.dr; b.au = p.cfg.au; if (!b.lg) delete b.lg; if (!b.dr) delete b.dr; if (!b.au) delete b.au; this.netVer = -1; } if (BUILDINGS[p.type].oneway) b.o8 = p.o8 ?? p.dir * 2; } else left.push(p); } // une copie garde ses réglages
    return { placed, left };
  }

  // ------------------------------------------------------------------------------------------ récolte à la main
  harvest(x: number, y: number): ItemId | 'full' | 'locked' | null {
    if (!this.isSeen(x, y)) return null;
    const n = nodeAt(this.w, x, y); if (!n) return null;
    if (!this.veinOk(n)) return 'locked';
    const it = NODES[n].gives;
    if (!this.store(it, 1)) return 'full';
    add(this.s.made, it, 1);
    return it;
  }
}

/** Part de la production normale quand le jeu est fermé : l'usine tourne au ralenti (choix du joueur : 10 à 20 %). */
export const OFFLINE_RATE = 0.15;
/** Avance la simulation du temps passé hors ligne (12 h au plus) et renvoie ce qui est arrivé au camp. */
/**
 * Production pendant l'absence (12 h au plus).
 * Petite usine : seconde par seconde, exactement. Grande usine (le calcul exact prendrait trop longtemps) : les
 * premières minutes exactement, le temps que tout se mette en régime, puis le reste au rythme mesuré pendant ces
 * minutes (par pas d'une minute : réserves pleines, surplus vers la découverte, nourriture, population).
 * `budgetMs` : temps de calcul accordé ; `onProgress` reçoit l'avancement (0 à 1).
 */
export function catchUp(sim: Sim, seconds: number, budgetMs = 1500, onProgress?: (f: number) => void, rate = OFFLINE_RATE): { seconds: number; gained: Cost; exact: number } {
  // au ralenti, c'est le temps lui-même qui est réduit : récoltes, repas, chantiers et carburant restent en proportion
  const away = Math.min(Math.floor(seconds), (12 + sim.cityBonus('offline')) * 3600), sec = Math.floor(away * rate), before: Cost = { ...sim.s.produced }, s = sim.s;
  const t0 = performance.now(); let i = 0, lastP = 0;
  const prog = (f: number) => { if (onProgress && f - lastP > 0.01) { lastP = f; onProgress(f); } };
  // combien coûte une seconde de simulation ? (sur les 30 premières)
  // le pas suit le sentier le plus rapide : à un pas d'une seconde, une route rapide ne livrerait qu'un objet par seconde
  const sub = Math.max(1, Math.min(40, Math.ceil(sim.fastest()))), one = () => { for (let k = 0; k < sub; k++) sim.tick(1 / sub); };
  for (; i < Math.min(sec, 20); i++) one();
  const per = (performance.now() - t0) / Math.max(1, i);
  let exactN = sec;
  if (per * sec > budgetMs) { exactN = Math.min(sec, Math.max(150, Math.floor(budgetMs / Math.max(per, 1e-3)))); sim.sunAvg = exactN < sec; }
  const win = Math.min(300, Math.floor(exactN / 2)), winStart = exactN - win;
  let snap: { stock: Cost; made: Cost; used: Cost; pop: number } | null = null;
  for (; i < exactN; i++) {
    if (i === winStart) { sim.meter = { offered: {}, kept: {} }; snap = { stock: { ...s.stock }, made: { ...s.made }, used: { ...s.used }, pop: s.pop.n }; }
    one(); if (i % 10 === 0) prog(i / sec);
  }
  sim.sunAvg = false;
  const m = sim.meter; sim.meter = null;
  if (exactN < sec && m && snap && win > 0) {
    // rythmes mesurés en régime (par seconde)
    const keys = new Set<ItemId>([...Object.keys(m.offered), ...Object.keys(snap.stock), ...Object.keys(s.stock)] as ItemId[]);
    const offer: Cost = {}, take: Cost = {}, made: Cost = {}, used: Cost = {};
    for (const k of keys) {
      offer[k] = (m.offered[k] || 0) / win;
      const delta = (s.stock[k] || 0) - (snap.stock[k] || 0);
      take[k] = Math.max(0, ((m.kept[k] || 0) - delta) / win); // ce qui est sorti des réserves (repas, sorties du camp…)
    }
    for (const k of Object.keys(s.made) as ItemId[]) made[k] = ((s.made[k] || 0) - (snap.made[k] || 0)) / win;
    for (const k of Object.keys(s.used) as ItemId[]) used[k] = ((s.used[k] || 0) - (snap.used[k] || 0)) / win;
    const popRate = (s.pop.n - snap.pop) / win, room = sim.housing();
    for (let t = exactN; t < sec; t += 60) {
      const dt = Math.min(60, sec - t);
      for (const k of keys) {
        if (take[k]) s.stock[k] = Math.max(0, (s.stock[k] || 0) - take[k]! * dt);
        if (offer[k]) sim.store(k, offer[k]! * dt);
      }
      for (const k in made) add(s.made, k as ItemId, made[k as ItemId]! * dt);
      for (const k in used) add(s.used, k as ItemId, used[k as ItemId]! * dt);
      if (popRate) s.pop.n = Math.max(1, Math.min(room, s.pop.n + popRate * dt));
      prog(t / sec);
    }
    s.pop.n = Math.round(s.pop.n); s.fx = {}; if (sim.arcane) s.mana = Math.max(0, Math.min(sim.manaCap(), (s.mana || 0) + (sim.manaIn - sim.manaOut) * (sec - exactN)));
    for (const k of keys) if (s.stock[k]) s.stock[k] = Math.floor(s.stock[k]!);
    sim.tick(1); // une découverte payée pendant l'absence se termine
  }
  onProgress?.(1);
  const gained: Cost = {};
  for (const k of Object.keys(sim.s.produced) as ItemId[]) { const d = (sim.s.produced[k] || 0) - (before[k] || 0); if (d > 0) gained[k] = d; }
  return { seconds: away, gained, exact: exactN };
}
export const itemName = (k: ItemId) => ITEMS[k].name;
