/**
 * Simulation de l'usine : bâtisseurs et chantiers, extraction, sentiers, carrefours, réserves, ateliers, camp,
 * grand projet, savoir du clan, éclaireurs et brouillard.
 * Tout avance par pas de temps : la même boucle sert en jeu et pour rattraper le temps passé hors ligne.
 */
import {
  BUILDINGS, BuildingId, CAMP_CAP, CAMP_MAX, campUpCost, campUpWork, Cost, ITEM_ORDER, ITEMS, ItemId, levelCap, Mult, NODES, NodeId,
  PATH_SPEED, PlaceId, PLACES, PROJECTS, RESERVE_CAP, speedOf, TECH, TechId, upgradeCost,
} from './data';
import { groundAt, H, isWater, nodeAt, placeAt, richAt, W, World } from './world';

export type Dir = 0 | 1 | 2 | 3; // est, sud, ouest, nord
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** Travail en attente sur un bâtiment : construction, amélioration ou démontage (fait par un bâtisseur). */
export interface Job { k: 'build' | 'up' | 'del'; w: number; total: number }
export interface Building {
  id: number; type: BuildingId; x: number; y: number; dir: Dir; level: number;
  prog: number; out: ItemId | null; buf: Cost;
  item?: ItemId | null; t?: number;   // sentier / carrefour : objet porté et avancement sur la tuile
  from?: Dir; rr?: number;            // carrefour : sens d'arrivée, tour de rôle ; réserve : tour de rôle
  res?: ItemId; n?: number;           // extracteur : ressource exploitée et nombre de ressources (mis en cache)
  job?: Job;
  stall?: number; why?: '' | 'full' | 'need'; // bâtiment à l'arrêt, et pourquoi (pour l'afficher)
}
/** Bâtisseur : marche jusqu'à un chantier, y travaille, puis passe au suivant ou rentre au camp. */
export interface Unit { x: number; y: number; job: number | null; ph: 'idle' | 'go' | 'work' | 'home' }
/** Éclaireur : part vers un point de la carte en dévoilant le brouillard, puis rentre. */
export interface Scout { x: number; y: number; tx: number; ty: number; ph: 'go' | 'back'; rx: number; ry: number }
export interface GameState {
  version: number; seed: number; created: number; lastSeen: number; playTime: number;
  stock: Cost; produced: Cost; made: Cost; used: Cost;
  buildings: Building[]; nextId: number;
  project: number; stage: number; delivered: Cost;
  hints: Record<string, boolean>;
  felled: number[];                          // arbres abattus (index de tuile)
  cut: { i: number; w: number }[];           // arbres marqués pour être abattus
  tech: TechId[]; research: { id: TechId; t: number } | null;
  units: Unit[]; scouts: Scout[];
  reveal: number[];                          // cercles dévoilés : x, y, rayon, x, y, rayon…
  found: PlaceId[];
}
export const SAVE_VERSION = 3;
export const BUILDER_SPEED = 2.6, SCOUT_SPEED = 0.35; // tuiles par seconde
export const CUT_WORK = 2.5, CUT_WOOD = 3;
/** Applique à la carte ce que la partie y a changé (arbres abattus). */
export function applyWorldChanges(s: GameState, w: World) { for (const i of s.felled) w.node[i] = 0; }

export function newState(seed: number, w: World): GameState {
  const s: GameState = {
    version: SAVE_VERSION, seed, created: Date.now(), lastSeen: Date.now(), playTime: 0,
    stock: {}, produced: {}, made: {}, used: {}, buildings: [], nextId: 1, project: 0, stage: 0, delivered: {}, hints: {},
    felled: [], cut: [], tech: [], research: null, units: [], scouts: [], reveal: [w.camp.x + 1.5, w.camp.y + 1.5, 22], found: [],
  };
  s.buildings.push({ id: s.nextId++, type: 'camp', x: w.camp.x, y: w.camp.y, dir: 1, level: 1, prog: 0, out: null, buf: {} });
  return s;
}

export const add = (c: Cost, id: ItemId, n: number) => { c[id] = (c[id] || 0) + n; };
export const hasAll = (stock: Cost, cost: Cost) => (Object.entries(cost) as [ItemId, number][]).every(([k, v]) => (stock[k] || 0) >= v);
export const pay = (stock: Cost, cost: Cost) => { for (const [k, v] of Object.entries(cost) as [ItemId, number][]) stock[k] = (stock[k] || 0) - v; };
const entries = (c: Cost) => Object.entries(c) as [ItemId, number][];

export class Sim {
  grid: (Building | undefined)[] = new Array(W * H);
  byId = new Map<number, Building>();
  seen = new Uint8Array(W * H);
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
    this.reindex();
    for (let k = 0; k < s.reveal.length; k += 3) this.paintSeen(s.reveal[k], s.reveal[k + 1], s.reveal[k + 2]);
    for (const b of s.buildings) if (BUILDINGS[b.type].kind === 'extractor') this.recount(b);
    for (const u of s.units) if (u.job !== null) this.claimed.add(u.job);
  }
  reindex() {
    this.grid = new Array(W * H); this.byId.clear();
    for (const b of this.s.buildings) this.byId.set(b.id, b);
    for (const b of this.s.buildings) for (const [x, y] of this.tiles(b.type, b.x, b.y)) this.grid[y * W + x] = b;
    this.jobsDirty = true;
  }
  tiles(type: BuildingId, x: number, y: number): [number, number][] {
    const n = BUILDINGS[type].size || 1, out: [number, number][] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([x + i, y + j]);
    return out;
  }
  at(x: number, y: number) { return x < 0 || y < 0 || x >= W || y >= H ? undefined : this.grid[y * W + x]; }
  get camp() { return this.s.buildings.find(b => b.type === 'camp')!; }
  get stageDef() { return PROJECTS[this.s.project]?.stages[this.s.stage]; }
  get projectDone() { const p = PROJECTS[this.s.project]; return !p || this.s.stage >= p.stages.length; }
  has(t: TechId) { return this.s.tech.includes(t); }
  unlocked(t: BuildingId) {
    const d = BUILDINGS[t];
    if (d.kind === 'site') { const st = this.stageDef; return !!st?.site && st.site.building === t; }
    return (d.unlock <= this.s.stage || this.s.project > 0) && (!d.tech || this.has(d.tech));
  }
  /** Pourquoi un bâtiment n'est pas encore disponible. */
  lockReason(t: BuildingId) {
    const d = BUILDINGS[t];
    if (d.kind === 'site') return this.s.stage > d.unlock ? 'Achevé' : `Étape ${d.unlock + 1}`;
    if (d.unlock > this.s.stage && this.s.project === 0) return `Étape ${d.unlock + 1}`;
    if (d.tech && !this.has(d.tech)) return `Savoir : ${TECH[d.tech].name}`;
    return '';
  }

  // ------------------------------------------------------------------------------------------ bonus
  /** Multiplicateur (découvertes du savoir + lieux trouvés). */
  mult(m: Mult) {
    let v = 1;
    for (const t of this.s.tech) { const x = TECH[t].mult; if (x && x[0] === m) v += x[1]; }
    for (const p of this.s.found) { const x = PLACES[p].mult; if (x && x[0] === m) v += x[1]; }
    return v;
  }
  builders() { let n = 2; for (const t of this.s.tech) n += TECH[t].builders || 0; for (const p of this.s.found) n += PLACES[p].builders || 0; return n; }
  scoutMax() { let n = 0; for (const t of this.s.tech) n += TECH[t].scouts || 0; return n; }
  walkMult() { let v = 1; for (const t of this.s.tech) v += TECH[t].scoutSpeed || 0; return v; }
  /** Place dans les réserves du camp, pour chaque ressource. */
  cap() { let v = 1; for (const t of this.s.tech) v += TECH[t].cap || 0; return Math.round(CAMP_CAP[Math.min(CAMP_MAX, this.camp.level) - 1] * v); }
  /** Ajoute au camp dans la limite de la place ; renvoie ce qui est entré. */
  store(it: ItemId, n: number) { const room = Math.max(0, this.cap() - (this.s.stock[it] || 0)), k = Math.min(n, room); if (k > 0) { add(this.s.stock, it, k); add(this.s.produced, it, k); } return k; }

  // ------------------------------------------------------------------------------------------ brouillard
  private paintSeen(cx: number, cy: number, r: number) {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.seen[y * W + x] = 1;
  }
  isSeen(x: number, y: number) { return x >= 0 && y >= 0 && x < W && y < H && this.seen[y * W + x] === 1; }
  reveal(cx: number, cy: number, r: number) {
    this.s.reveal.push(Math.round(cx * 10) / 10, Math.round(cy * 10) / 10, r);
    this.paintSeen(cx, cy, r);
    for (const p of this.w.places) if (!this.s.found.includes(p.id) && this.isSeen(p.x, p.y) && this.isSeen(p.x + 1, p.y + 1)) this.discover(p.id);
    this.onReveal?.();
  }
  private discover(id: PlaceId) {
    this.s.found.push(id);
    const g = PLACES[id].gift; if (g) for (const [k, v] of entries(g)) this.store(k, v);
    this.onFound?.(id);
  }

  // ------------------------------------------------------------------------------------------ construction
  /**
   * Ce qu'un extracteur exploiterait en (x, y) : la hutte de bûcheron compte les arbres autour (jusqu'à 4),
   * les autres exploitent le gisement SOUS elles (richesse 1 à 3).
   */
  nodesAround(type: BuildingId, x: number, y: number): { count: number; res: ItemId | null } {
    const ok = BUILDINGS[type].nodes || [];
    if (type !== 'bucheron') {
      const n = nodeAt(this.w, x, y);
      return n && ok.includes(n) ? { count: richAt(this.w, x, y), res: NODES[n].gives } : { count: 0, res: null };
    }
    let c = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && nodeAt(this.w, x + i, y + j) === 'arbre') c++;
    return { count: Math.min(4, c), res: c ? 'bois' : null };
  }
  private recount(b: Building) { const n = this.nodesAround(b.type, b.x, b.y); b.n = n.count; b.res = n.res || undefined; }
  canPlace(type: BuildingId, x: number, y: number, free = false): { ok: boolean; why?: string } {
    const d = BUILDINGS[type];
    if (!this.unlocked(type)) return { ok: false, why: this.lockReason(type) || 'Pas encore disponible' };
    if (d.kind === 'site' && this.s.buildings.some(b => b.type === type)) return { ok: false, why: 'Le chantier est déjà posé' };
    for (const [tx, ty] of this.tiles(type, x, y)) {
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return { ok: false, why: 'Hors de la carte' };
      if (!this.isSeen(tx, ty)) return { ok: false, why: 'Zone inconnue : envoie un éclaireur' };
      if (isWater(groundAt(this.w, tx, ty))) return { ok: false, why: 'Dans l\'eau' };
      if (this.at(tx, ty)) return { ok: false, why: 'Case occupée' };
      if (nodeAt(this.w, tx, ty) === 'arbre') return { ok: false, why: 'Un arbre gêne : abats-le avec Démolir' };
      if (placeAt(this.w, tx, ty)) return { ok: false, why: 'Un lieu des anciens : on n\'y construit pas' };
    }
    if (d.kind === 'extractor' && !this.nodesAround(type, x, y).count)
      return { ok: false, why: type === 'bucheron' ? 'Il faut des arbres tout autour' : `À poser sur un gisement : ${(d.nodes || []).map(n => NODES[n].name.toLowerCase()).join(' ou ')}` };
    if (!free && !hasAll(this.s.stock, d.cost)) return { ok: false, why: 'Pas assez de ressources' };
    return { ok: true };
  }
  place(type: BuildingId, x: number, y: number, dir: Dir): Building | null {
    if (!this.canPlace(type, x, y).ok) return null;
    const d = BUILDINGS[type];
    pay(this.s.stock, d.cost);
    const b: Building = { id: this.s.nextId++, type, x, y, dir, level: 1, prog: 0, out: null, buf: {} };
    if (d.kind === 'path' || d.kind === 'split') { b.item = null; b.t = 0; }
    if (d.kind === 'extractor') this.recount(b);
    if (d.build > 0) b.job = { k: 'build', w: d.build, total: d.build };
    this.s.buildings.push(b); this.byId.set(b.id, b);
    for (const [tx, ty] of this.tiles(type, x, y)) this.grid[ty * W + tx] = b;
    this.jobsDirty = true;
    return b;
  }
  /** Ce que rend un bâtiment démoli : tout ce qu'il a coûté (améliorations comprises) et ce qu'il contient. */
  refundOf(b: Building): Cost {
    const out: Cost = {}, d = BUILDINGS[b.type];
    for (const [k, v] of entries(d.cost)) add(out, k, v);
    for (let l = 1; l < b.level; l++) for (const [k, v] of entries(upgradeCost(b.type, l))) add(out, k, v);
    if (b.job?.k === 'up') for (const [k, v] of entries(upgradeCost(b.type, b.level))) add(out, k, v);
    if (b.out) add(out, b.out, 1);
    if (b.item) add(out, b.item, 1);
    for (const [k, v] of entries(b.buf)) if (v > 0) add(out, k, v);
    return out;
  }
  private removeNow(b: Building) {
    for (const [k, v] of entries(this.refundOf(b))) add(this.s.stock, k, v); // rendu même au-delà de la place : on ne perd jamais rien
    this.s.buildings = this.s.buildings.filter(x => x !== b); this.byId.delete(b.id);
    for (const [tx, ty] of this.tiles(b.type, b.x, b.y)) this.grid[ty * W + tx] = undefined;
    this.claimed.delete(b.id); this.jobsDirty = true;
  }
  canRemove(b: Building) { return b.type !== 'camp' && BUILDINGS[b.type].kind !== 'site'; }
  /** Marquer pour démolition : un chantier pas encore commencé est annulé tout de suite, le reste est démonté par un bâtisseur. */
  markRemove(b: Building) {
    if (!this.canRemove(b) || b.job?.k === 'del') return;
    if (b.job?.k === 'build') { this.removeNow(b); return; }
    if (b.job?.k === 'up') { for (const [k, v] of entries(upgradeCost(b.type, b.level))) add(this.s.stock, k, v); }
    const w = Math.max(0.5, BUILDINGS[b.type].build * 0.4);
    b.job = { k: 'del', w, total: w }; this.jobsDirty = true;
  }
  unmarkRemove(b: Building) { if (b.job?.k === 'del') { delete b.job; this.claimed.delete(b.id); this.jobsDirty = true; } }
  isCut(i: number) { return this.s.cut.some(c => c.i === i); }
  markCut(x: number, y: number) {
    const i = y * W + x;
    if (nodeAt(this.w, x, y) !== 'arbre' || !this.isSeen(x, y) || this.isCut(i)) return false;
    this.s.cut.push({ i, w: CUT_WORK }); this.jobsDirty = true; return true;
  }
  unmarkCut(x: number, y: number) { const i = y * W + x; this.s.cut = this.s.cut.filter(c => c.i !== i); this.claimed.delete(-(i + 1)); this.jobsDirty = true; }

  canUpgrade(b: Building): { ok: boolean; why?: string; cost?: Cost } {
    if (b.job) return { ok: false, why: b.job.k === 'build' ? 'En construction' : b.job.k === 'up' ? 'Amélioration en cours' : 'Marqué pour démolition' };
    if (b.type === 'camp') {
      if (b.level >= CAMP_MAX) return { ok: false, why: 'Réserves au maximum pour cet âge' };
      const cost = campUpCost(b.level);
      return hasAll(this.s.stock, cost) ? { ok: true, cost } : { ok: false, why: 'Pas assez de ressources', cost };
    }
    const k = BUILDINGS[b.type].kind;
    if (k === 'site') return { ok: false, why: 'Le chantier du grand projet' };
    if (b.level >= levelCap(this.s.stage)) return { ok: false, why: b.level >= 3 ? 'Niveau maximal de cet âge' : 'Avance le grand projet pour débloquer le niveau suivant' };
    const cost = upgradeCost(b.type, b.level);
    return hasAll(this.s.stock, cost) ? { ok: true, cost } : { ok: false, why: 'Pas assez de ressources', cost };
  }
  /** Commander une amélioration : payée tout de suite, faite sur place par un bâtisseur. */
  upgrade(b: Building) {
    const c = this.canUpgrade(b); if (!c.ok) return false;
    pay(this.s.stock, c.cost!);
    const w = b.type === 'camp' ? campUpWork(b.level) : BUILDINGS[b.type].build * (1 + b.level);
    b.job = { k: 'up', w, total: w }; this.jobsDirty = true;
    return true;
  }

  // ------------------------------------------------------------------------------------------ bâtisseurs
  private jobPos(key: number): [number, number] | null {
    if (key < 0) { const i = -key - 1; return [i % W + 0.5, Math.floor(i / W) + 0.9]; }
    const b = this.byId.get(key); if (!b || !b.job) return null;
    const n = BUILDINGS[b.type].size || 1;
    return [b.x + n / 2, b.y + n - 0.1];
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
    const s = this.s, want = this.builders();
    while (s.units.length < want) { const [hx, hy] = this.home(); s.units.push({ x: hx + (Math.random() - 0.5), y: hy, job: null, ph: 'idle' }); }
    const speed = BUILDER_SPEED * this.walkMult() * dt, jobs = this.jobList();
    for (const u of s.units) {
      if (u.job === null && jobs.length > this.claimed.size) { // choisir le travail libre le plus proche
        let best = -1, bd = 1e9;
        for (const k of jobs) {
          if (this.claimed.has(k)) continue;
          const p = this.jobPos(k); if (!p) continue;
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
          c.w -= dt;
          if (c.w <= 0) { this.fell(c.i); this.claimed.delete(key); u.job = null; u.ph = 'home'; }
        } else {
          const b = this.byId.get(key);
          if (!b || !b.job) { this.claimed.delete(key); u.job = null; u.ph = 'home'; continue; }
          b.job.w -= dt;
          if (b.job.w <= 0) { this.finish(b); this.claimed.delete(key); u.job = null; u.ph = 'home'; }
        }
      }
    }
  }
  private fell(i: number) {
    const x = i % W, y = Math.floor(i / W);
    this.w.node[i] = 0; this.s.felled.push(i); this.s.cut = this.s.cut.filter(c => c.i !== i);
    add(this.s.made, 'bois', CUT_WOOD); this.store('bois', CUT_WOOD);
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const b = this.at(x + k, y + j); if (b?.type === 'bucheron') this.recount(b); }
    this.jobsDirty = true;
    this.onFell?.(x, y);
  }
  private finish(b: Building) {
    const k = b.job!.k;
    if (k === 'del') { this.removeNow(b); this.onBuilt?.(b, k); return; }
    if (k === 'up') b.level++;
    delete b.job; this.jobsDirty = true;
    if (BUILDINGS[b.type].kind === 'extractor') this.recount(b);
    this.onBuilt?.(b, k);
  }

  // ------------------------------------------------------------------------------------------ production
  /** Production par seconde d'un extracteur ou d'un atelier (à plein régime). */
  rate(b: Building): number {
    const d = BUILDINGS[b.type];
    if (d.kind === 'extractor') return (b.n || 0) / d.period! * speedOf(b.level) * this.mult('extract');
    if (d.kind === 'machine') return d.recipe!.n / d.recipe!.seconds * speedOf(b.level) * this.mult('craft');
    return 0;
  }
  private active(b: Building | undefined) { return !!b && b.job?.k !== 'build'; }
  /** Un objet peut-il entrer dans la case (x, y), venant de la direction `from` ? */
  private accept(x: number, y: number, item: ItemId, from: Dir): boolean {
    const t = this.at(x, y); if (!t || !this.active(t)) return false;
    const d = BUILDINGS[t.type];
    switch (d.kind) {
      case 'hub':
        if ((this.s.stock[item] || 0) >= this.cap()) return false; // réserves pleines : le sentier attend
        add(this.s.stock, item, 1); add(this.s.produced, item, 1); this.s.hints.hub = true; return true;
      case 'path':
        if (t.item || (t.dir + 2) % 4 === from) return false; // pas d'entrée par la sortie
        t.item = item; t.t = 0; return true;
      case 'split':
        if (t.item) return false;
        t.item = item; t.t = 0; t.from = from; return true;
      case 'store': {
        if ((t.dir + 2) % 4 === from) return false;
        let n = 0; for (const v of Object.values(t.buf)) n += v || 0;
        if (n >= RESERVE_CAP * t.level) return false;
        add(t.buf, item, 1); return true;
      }
      case 'machine': {
        const need = d.recipe!.inputs[item]; if (!need) return false;
        if ((t.buf[item] || 0) >= need * 3) return false;
        add(t.buf, item, 1); return true;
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
    if (!b.out) return false;
    if (this.accept(b.x + DX[b.dir], b.y + DY[b.dir], b.out, b.dir)) { b.out = null; return true; }
    return false;
  }
  private stall(b: Building, dt: number, why: '' | 'full' | 'need') { if (why) { b.stall = (b.stall || 0) + dt; b.why = why; } else if (b.stall) { b.stall = 0; b.why = ''; } }

  tick(dt: number) {
    const s = this.s, ext = this.mult('extract'), craft = this.mult('craft'), pathV = PATH_SPEED * this.mult('path');
    for (const b of s.buildings) {
      if (b.job?.k === 'build') continue;
      const d = BUILDINGS[b.type];
      if (d.kind === 'extractor') {
        if (!b.res || !b.n) continue;
        const r = b.n / d.period! * speedOf(b.level) * ext;
        if (!b.out) { b.prog += dt * r; if (b.prog >= 1) { b.prog -= 1; b.out = b.res; add(s.made, b.res, 1); } }
        else b.prog = Math.min(b.prog + dt * r, 1);
        this.push(b);
        this.stall(b, dt, b.out && b.prog >= 1 ? 'full' : '');
      } else if (d.kind === 'machine') {
        const r = d.recipe!;
        let ready = true;
        if (!b.out) {
          for (const k in r.inputs) if ((b.buf[k as ItemId] || 0) < r.inputs[k as ItemId]!) { ready = false; break; }
          if (ready) {
            b.prog += dt * speedOf(b.level) * craft / r.seconds;
            if (b.prog >= 1) { b.prog = 0; for (const [k, v] of entries(r.inputs)) { b.buf[k]! -= v; add(s.used, k, v); } b.out = r.output; add(s.made, r.output, r.n); }
          }
        }
        this.push(b);
        this.stall(b, dt, b.out ? 'full' : !ready ? 'need' : '');
      } else if (d.kind === 'store') {
        let n = 0; for (const v of Object.values(b.buf)) n += v || 0;
        if (n > 0) {
          b.prog = Math.min(1, b.prog + dt * 2 * speedOf(b.level));
          if (b.prog >= 1) {
            const rr = b.rr || 0;
            for (let k = 0; k < ITEM_ORDER.length; k++) {
              const it = ITEM_ORDER[(rr + k) % ITEM_ORDER.length];
              if ((b.buf[it] || 0) > 0 && this.accept(b.x + DX[b.dir], b.y + DY[b.dir], it, b.dir)) { b.buf[it]!--; b.prog = 0; b.rr = (rr + k + 1) % ITEM_ORDER.length; break; }
            }
          }
        }
        this.stall(b, dt, n >= RESERVE_CAP * b.level ? 'full' : '');
      }
    }
    // sentiers et carrefours : les objets avancent, et passent à la case suivante quand ils arrivent au bout
    for (const b of s.buildings) {
      if (!b.item || b.job?.k === 'build') continue;
      b.t = Math.min(1, (b.t || 0) + dt * pathV * speedOf(b.level));
      if (b.t < 1) continue;
      if (b.type === 'carrefour') {
        const f = b.from ?? 0, outs = [f, (f + 1) % 4, (f + 3) % 4] as Dir[], rr = b.rr || 0;
        for (let k = 0; k < 3; k++) {
          const o = outs[(rr + k) % 3];
          if (this.accept(b.x + DX[o], b.y + DY[o], b.item, o)) { b.item = null; b.t = 0; b.rr = (rr + k + 1) % 3; break; }
        }
      } else if (this.accept(b.x + DX[b.dir], b.y + DY[b.dir], b.item, b.dir)) { b.item = null; b.t = 0; }
    }
    this.tickUnits(dt);
    this.tickScouts(dt);
    this.tickResearch(dt);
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

  // ------------------------------------------------------------------------------------------ savoir
  techState(id: TechId): 'done' | 'run' | 'ok' | 'locked' {
    if (this.has(id)) return 'done';
    if (this.s.research?.id === id) return 'run';
    const t = TECH[id];
    return t.req.every(r => this.has(r)) && (t.stage <= this.s.stage || this.s.project > 0) ? 'ok' : 'locked';
  }
  canResearch(id: TechId): { ok: boolean; why?: string } {
    const st = this.techState(id), t = TECH[id];
    if (st === 'done') return { ok: false, why: 'Déjà découvert' };
    if (st === 'run') return { ok: false, why: 'En cours' };
    if (st === 'locked') return { ok: false, why: t.stage > this.s.stage ? `Étape ${t.stage + 1} du grand projet` : `Il faut d'abord : ${t.req.filter(r => !this.has(r)).map(r => TECH[r].name).join(', ')}` };
    if (this.s.research) return { ok: false, why: 'Une seule découverte à la fois' };
    if (!hasAll(this.s.stock, t.cost)) return { ok: false, why: 'Pas assez de ressources' };
    return { ok: true };
  }
  research(id: TechId) { if (!this.canResearch(id).ok) return false; pay(this.s.stock, TECH[id].cost); this.s.research = { id, t: 0 }; return true; }
  /** Annuler une recherche en cours : tout est rendu. */
  cancelResearch() { const r = this.s.research; if (!r) return; for (const [k, v] of entries(TECH[r.id].cost)) add(this.s.stock, k, v); this.s.research = null; }
  private tickResearch(dt: number) {
    const r = this.s.research; if (!r) return;
    r.t += dt * this.mult('research');
    if (r.t >= TECH[r.id].time) { this.s.tech.push(r.id); this.s.research = null; this.jobsDirty = true; this.onTech?.(r.id); }
  }

  // ------------------------------------------------------------------------------------------ éclaireurs
  scoutCost(tx: number, ty: number): Cost { const c = this.camp, d = Math.hypot(tx - c.x - 1.5, ty - c.y - 1.5); return { baies: 5 + Math.round(d / 4) }; }
  /** Durée aller-retour (s) d'une expédition. */
  scoutTime(tx: number, ty: number) { const c = this.camp; return 2 * Math.hypot(tx - c.x - 1.5, ty - c.y - 1.5) / (SCOUT_SPEED * this.walkMult()); }
  canScout(tx: number, ty: number): { ok: boolean; why?: string } {
    if (!this.scoutMax()) return { ok: false, why: 'Découvre d\'abord « Éclaireurs » dans le savoir du clan' };
    if (this.s.scouts.length >= this.scoutMax()) return { ok: false, why: 'Tous les éclaireurs sont partis' };
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return { ok: false, why: 'Hors de la carte' };
    if (!hasAll(this.s.stock, this.scoutCost(tx, ty))) return { ok: false, why: 'Il faut des baies pour le voyage' };
    return { ok: true };
  }
  sendScout(tx: number, ty: number) {
    if (!this.canScout(tx, ty).ok) return false;
    pay(this.s.stock, this.scoutCost(tx, ty));
    const c = this.camp;
    this.s.scouts.push({ x: c.x + 1.5, y: c.y + 1.5, tx: tx + 0.5, ty: ty + 0.5, ph: 'go', rx: c.x + 1.5, ry: c.y + 1.5 });
    return true;
  }
  private tickScouts(dt: number) {
    const s = this.s; if (!s.scouts.length) return;
    const v = SCOUT_SPEED * this.walkMult() * dt, c = this.camp;
    for (const sc of s.scouts) {
      const [tx, ty] = sc.ph === 'go' ? [sc.tx, sc.ty] : [c.x + 1.5, c.y + 1.5];
      const dx = tx - sc.x, dy = ty - sc.y, d = Math.hypot(dx, dy);
      if (d > v) { sc.x += dx / d * v; sc.y += dy / d * v; } else { sc.x = tx; sc.y = ty; }
      if (sc.ph === 'go' && Math.hypot(sc.x - sc.rx, sc.y - sc.ry) >= 3) { sc.rx = sc.x; sc.ry = sc.y; this.reveal(sc.x, sc.y, 5); }
      if (d <= v) { if (sc.ph === 'go') { this.reveal(sc.x, sc.y, 13); sc.ph = 'back'; } else sc.tx = -1; } // tx = -1 : rentré au camp
    }
    if (s.scouts.some(sc => sc.tx === -1)) s.scouts = s.scouts.filter(sc => sc.tx !== -1);
  }

  // ------------------------------------------------------------------------------------------ récolte à la main
  harvest(x: number, y: number): ItemId | 'full' | null {
    if (!this.isSeen(x, y)) return null;
    const n = nodeAt(this.w, x, y); if (!n) return null;
    const it = NODES[n].gives;
    if (!this.store(it, 1)) return 'full';
    add(this.s.made, it, 1);
    return it;
  }
}

/** Avance la simulation du temps passé hors ligne (12 h au plus) et renvoie ce qui est arrivé au camp. */
export function catchUp(sim: Sim, seconds: number): { seconds: number; gained: Cost } {
  const sec = Math.min(Math.floor(seconds), 12 * 3600), before: Cost = { ...sim.s.produced };
  for (let i = 0; i < sec; i++) sim.tick(1);
  const gained: Cost = {};
  for (const k of Object.keys(sim.s.produced) as ItemId[]) { const d = (sim.s.produced[k] || 0) - (before[k] || 0); if (d > 0) gained[k] = d; }
  return { seconds: sec, gained };
}
export const itemName = (k: ItemId) => ITEMS[k].name;
