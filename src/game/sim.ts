/**
 * Simulation de l'usine : extraction, sentiers (tapis), ateliers, camp, grand projet.
 * Tout avance par pas de temps : la même boucle sert en jeu et pour rattraper le temps passé hors ligne.
 */
import { BUILDINGS, BuildingId, Cost, ITEMS, ItemId, levelCap, NODES, NodeId, PATH_SPEED, PROJECTS, speedOf, UPGRADES, UpgradeId, upgradeCost } from './data';
import { groundAt, H, isWater, nodeAt, richAt, W, World } from './world';

export type Dir = 0 | 1 | 2 | 3; // est, sud, ouest, nord
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

export interface Building {
  id: number; type: BuildingId; x: number; y: number; dir: Dir; level: number;
  prog: number; out: ItemId | null; buf: Cost;
  item?: ItemId | null; t?: number;   // sentier : objet porté et avancement sur la tuile
  res?: ItemId;                       // extracteur : ressource exploitée
}
export interface GameState {
  version: number; seed: number; created: number; lastSeen: number; playTime: number;
  stock: Cost; produced: Cost;
  buildings: Building[]; nextId: number;
  project: number; stage: number; delivered: Cost; sustained: number; flame: number;
  hints: Record<string, boolean>;
  felled: number[];                        // arbres abattus (index de tuile)
  up: Partial<Record<UpgradeId, number>>;  // améliorations du clan
}
export const SAVE_VERSION = 2;
/** Applique à la carte ce que la partie y a changé (arbres abattus). */
export function applyWorldChanges(s: GameState, w: World) { for (const i of s.felled) w.node[i] = 0; }

export function newState(seed: number, w: World): GameState {
  const s: GameState = {
    version: SAVE_VERSION, seed, created: Date.now(), lastSeen: Date.now(), playTime: 0,
    stock: {}, produced: {}, buildings: [], nextId: 1, project: 0, stage: 0, delivered: {}, sustained: 0, flame: 0, hints: {}, felled: [], up: {},
  };
  s.buildings.push({ id: s.nextId++, type: 'camp', x: w.camp.x, y: w.camp.y, dir: 1, level: 1, prog: 0, out: null, buf: {} });
  return s;
}

export const add = (c: Cost, id: ItemId, n: number) => { c[id] = (c[id] || 0) + n; };
export const hasAll = (stock: Cost, cost: Cost) => (Object.entries(cost) as [ItemId, number][]).every(([k, v]) => (stock[k] || 0) >= v);
export const pay = (stock: Cost, cost: Cost) => { for (const [k, v] of Object.entries(cost) as [ItemId, number][]) stock[k] = (stock[k] || 0) - v; };

export class Sim {
  grid = new Map<number, Building>();
  constructor(public s: GameState, public w: World) { this.reindex(); }
  reindex() {
    this.grid.clear();
    for (const b of this.s.buildings) for (const [x, y] of this.tiles(b.type, b.x, b.y)) this.grid.set(y * W + x, b);
  }
  tiles(type: BuildingId, x: number, y: number): [number, number][] {
    const n = BUILDINGS[type].size || 1, out: [number, number][] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([x + i, y + j]);
    return out;
  }
  at(x: number, y: number) { return this.grid.get(y * W + x); }
  get camp() { return this.s.buildings.find(b => b.type === 'camp')!; }
  get stageDef() { return PROJECTS[this.s.project]?.stages[this.s.stage]; }
  unlocked(t: BuildingId) { return BUILDINGS[t].unlock <= this.s.stage || this.s.project > 0; }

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
    const tally = new Map<NodeId, number>();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue;
      const n = nodeAt(this.w, x + i, y + j); if (n && ok.includes(n)) tally.set(n, (tally.get(n) || 0) + 1);
    }
    let best: NodeId | null = null, bc = 0;
    for (const [n, c] of tally) if (c > bc) { bc = c; best = n; }
    return { count: Math.min(4, bc), res: best ? NODES[best].gives : null };
  }
  canPlace(type: BuildingId, x: number, y: number): { ok: boolean; why?: string } {
    for (const [tx, ty] of this.tiles(type, x, y)) {
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return { ok: false, why: 'Hors de la carte' };
      if (isWater(groundAt(this.w, tx, ty))) return { ok: false, why: 'Dans l\'eau' };
      if (this.at(tx, ty)) return { ok: false, why: 'Case occupée' };
    }
    if (BUILDINGS[type].kind === 'extractor' && !this.nodesAround(type, x, y).count)
      return { ok: false, why: type === 'bucheron' ? 'Il faut des arbres tout autour' : `À poser sur un gisement : ${(BUILDINGS[type].nodes || []).map(n => NODES[n].name.toLowerCase()).join(' ou ')}` };
    if (!hasAll(this.s.stock, BUILDINGS[type].cost)) return { ok: false, why: 'Pas assez de ressources' };
    return { ok: true };
  }
  place(type: BuildingId, x: number, y: number, dir: Dir): Building | null {
    if (!this.canPlace(type, x, y).ok) return null;
    pay(this.s.stock, BUILDINGS[type].cost);
    // construire sur un arbre l'abat (et rend du bois) ; un gisement reste sous le bâtiment
    for (const [tx, ty] of this.tiles(type, x, y)) if (nodeAt(this.w, tx, ty) === 'arbre') {
      this.w.node[ty * W + tx] = 0; this.s.felled.push(ty * W + tx); add(this.s.stock, 'bois', 2); this.onFell?.(tx, ty);
    }
    const b: Building = { id: this.s.nextId++, type, x, y, dir, level: 1, prog: 0, out: null, buf: {} };
    if (BUILDINGS[type].kind === 'path') { b.item = null; b.t = 0; }
    if (BUILDINGS[type].kind === 'extractor') b.res = this.nodesAround(type, x, y).res || undefined;
    this.s.buildings.push(b);
    for (const [tx, ty] of this.tiles(type, x, y)) this.grid.set(ty * W + tx, b);
    return b;
  }
  /** Démolir rend tout ce qu'il a coûté (améliorations comprises) : on ne perd jamais rien. */
  remove(b: Building) {
    if (b.type === 'camp') return;
    const d = BUILDINGS[b.type];
    for (const [k, v] of Object.entries(d.cost) as [ItemId, number][]) add(this.s.stock, k, v);
    for (let l = 1; l < b.level; l++) for (const [k, v] of Object.entries(upgradeCost(b.type, l)) as [ItemId, number][]) add(this.s.stock, k, v);
    if (b.out) add(this.s.stock, b.out, 1);
    if (b.item) add(this.s.stock, b.item, 1);
    for (const [k, v] of Object.entries(b.buf) as [ItemId, number][]) add(this.s.stock, k, v);
    this.s.buildings = this.s.buildings.filter(x => x !== b);
    for (const [tx, ty] of this.tiles(b.type, b.x, b.y)) this.grid.delete(ty * W + tx);
  }
  canUpgrade(b: Building): { ok: boolean; why?: string; cost?: Cost } {
    if (b.type === 'camp') return { ok: false, why: 'Le camp grandira avec les âges' };
    if (b.level >= levelCap(this.s.stage)) return { ok: false, why: b.level >= 3 ? 'Niveau maximal de cet âge' : 'Avance le grand projet pour débloquer le niveau suivant' };
    const cost = upgradeCost(b.type, b.level);
    return hasAll(this.s.stock, cost) ? { ok: true, cost } : { ok: false, why: 'Pas assez de ressources', cost };
  }
  upgrade(b: Building) { const c = this.canUpgrade(b); if (!c.ok) return false; pay(this.s.stock, c.cost!); b.level++; return true; }

  /** Production par seconde d'un extracteur ou d'un atelier (à plein régime). */
  rate(b: Building): number {
    const d = BUILDINGS[b.type];
    if (d.kind === 'extractor') return this.nodesAround(b.type, b.x, b.y).count / d.period! * speedOf(b.level) * this.mult('extract');
    if (d.kind === 'machine') return d.recipe!.n / d.recipe!.seconds * speedOf(b.level) * this.mult('craft');
    return 0;
  }
  /** Un objet peut-il entrer dans la case (x, y), venant de la direction `from` ? */
  private accept(x: number, y: number, item: ItemId, from: Dir): boolean {
    const t = this.at(x, y); if (!t) return false;
    const d = BUILDINGS[t.type];
    if (d.kind === 'hub') { add(this.s.stock, item, 1); add(this.s.produced, item, 1); this.s.hints.hub = true; return true; }
    if (d.kind === 'path') {
      if (t.item || (t.dir + 2) % 4 === from) return false; // pas d'entrée par la sortie
      t.item = item; t.t = 0; return true;
    }
    if (d.kind === 'machine') {
      const need = d.recipe!.inputs[item]; if (!need) return false;
      if ((t.buf[item] || 0) >= need * 3) return false;
      t.buf[item] = (t.buf[item] || 0) + 1; return true;
    }
    return false;
  }
  private push(b: Building): boolean {
    if (!b.out) return false;
    const fx = b.x + DX[b.dir], fy = b.y + DY[b.dir];
    if (this.accept(fx, fy, b.out, b.dir)) { b.out = null; return true; }
    return false;
  }

  tick(dt: number) {
    const s = this.s;
    for (const b of s.buildings) {
      const d = BUILDINGS[b.type];
      if (d.kind === 'extractor') {
        if (!b.res) continue;
        if (!b.out) { b.prog += dt * this.rate(b); if (b.prog >= 1) { b.prog -= 1; b.out = b.res; } }
        else b.prog = Math.min(b.prog + dt * this.rate(b), 1);
        this.push(b);
      } else if (d.kind === 'machine') {
        const r = d.recipe!;
        if (!b.out) {
          const ready = (Object.entries(r.inputs) as [ItemId, number][]).every(([k, v]) => (b.buf[k] || 0) >= v);
          if (ready) {
            b.prog += dt * speedOf(b.level) * this.mult('craft') / r.seconds;
            if (b.prog >= 1) { b.prog = 0; for (const [k, v] of Object.entries(r.inputs) as [ItemId, number][]) b.buf[k]! -= v; b.out = r.output; }
          }
        }
        this.push(b);
      }
    }
    // sentiers : les objets avancent, et passent à la case suivante quand ils arrivent au bout
    for (const b of s.buildings) {
      if (!b.item) continue;
      b.t = Math.min(1, (b.t || 0) + dt * PATH_SPEED * speedOf(b.level) * this.mult('path'));
      if (b.t >= 1 && this.accept(b.x + DX[b.dir], b.y + DY[b.dir], b.item, b.dir)) { b.item = null; b.t = 0; }
    }
    this.tickProject(dt);
    s.playTime += dt;
  }
  /** Étape « feu à entretenir » : le camp nourrit le feu tout seul tant qu'il a du bois. */
  private tickProject(dt: number) {
    const st = this.stageDef, s = this.s;
    if (!st?.sustain) return;
    const { item, perMin, minutes } = st.sustain, per = 60 / perMin;
    while (s.flame < per * 2 && (s.stock[item] || 0) >= 1) { s.stock[item]! -= 1; s.flame += per; }
    if (s.flame > 0) { const use = Math.min(dt, s.flame); s.flame -= use; s.sustained += use; }
    if (s.sustained >= minutes * 60) this.nextStage();
  }
  /** Livrer au grand projet ce que le camp a en réserve. Renvoie ce qui a été livré. */
  deliver(): Cost {
    const st = this.stageDef, s = this.s, out: Cost = {};
    if (!st?.deliver) return out;
    for (const [k, v] of Object.entries(st.deliver) as [ItemId, number][]) {
      const missing = v - (s.delivered[k] || 0), n = Math.min(missing, Math.floor(s.stock[k] || 0));
      if (n > 0) { s.stock[k]! -= n; add(s.delivered, k, n); out[k] = n; }
    }
    if ((Object.entries(st.deliver) as [ItemId, number][]).every(([k, v]) => (s.delivered[k] || 0) >= v)) this.nextStage();
    return out;
  }
  onStage: (() => void) | null = null;
  onFell: ((x: number, y: number) => void) | null = null;
  private nextStage() {
    const s = this.s;
    s.stage++; s.delivered = {}; s.sustained = 0; s.flame = 0;
    this.onStage?.();
  }
  /** Multiplicateur d'une amélioration du clan. */
  mult(id: UpgradeId) { return 1 + (this.s.up[id] || 0) * UPGRADES.find(u => u.id === id)!.per; }
  canUpgradeClan(id: UpgradeId): { ok: boolean; why?: string; cost: Cost } {
    const u = UPGRADES.find(x => x.id === id)!, cost = u.cost(this.s.up[id] || 0);
    if (u.unlock > this.s.stage && this.s.project === 0) return { ok: false, why: `Débloqué à l'étape ${u.unlock + 1}`, cost };
    return hasAll(this.s.stock, cost) ? { ok: true, cost } : { ok: false, why: 'Pas assez de ressources', cost };
  }
  upgradeClan(id: UpgradeId) { const c = this.canUpgradeClan(id); if (!c.ok) return false; pay(this.s.stock, c.cost); this.s.up[id] = (this.s.up[id] || 0) + 1; return true; }
  get projectDone() { const p = PROJECTS[this.s.project]; return !p || this.s.stage >= p.stages.length; }
}

/** Avance la simulation du temps passé hors ligne (12 h au plus) et renvoie ce qui a été produit. */
export function catchUp(sim: Sim, seconds: number): { seconds: number; gained: Cost } {
  const sec = Math.min(Math.floor(seconds), 12 * 3600), before: Cost = { ...sim.s.produced };
  for (let i = 0; i < sec; i++) sim.tick(1);
  const gained: Cost = {};
  for (const k of Object.keys(sim.s.produced) as ItemId[]) { const d = (sim.s.produced[k] || 0) - (before[k] || 0); if (d > 0) gained[k] = d; }
  return { seconds: sec, gained };
}
export const itemName = (k: ItemId) => ITEMS[k].name;
