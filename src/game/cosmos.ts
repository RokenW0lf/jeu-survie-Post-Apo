/**
 * Tous les mondes d'une partie, qui vivent en même temps : la Terre, la station, les planètes. On n'en regarde qu'un, les
 * autres continuent de tourner à la même vitesse. Des routes de vaisseaux portent les ressources de l'un à l'autre.
 */
import { BUILDINGS, Cost, ItemId, PLACES, PROJECTS } from './data';
import { OLD_MODS, OLD_PMODS, OldColony, OldOrbit } from './legacy';
import type { FloraEvent } from './flora';
import { planetWorld } from './planetgen';
import { add, applyWorldChanges, GameState, hasAll, newState, OFFLINE_RATE, pay, Sim } from './sim';
import { SPEEDS, timeCost } from './time';
import { CX, CY } from './world';
import { ALL, DOCKS, DOCKS0, Ext, Place, Route, WORLD_IDS, WorldId, WORLDS, worldSeed } from './worlds';
const entries = (c: Cost) => Object.entries(c) as [ItemId, number][];
export const newWorldState = (home: GameState, id: WorldId): GameState => {
  const s = newState(worldSeed(home.seed, id), { camp: { x: Math.round(CX) - 1, y: Math.round(CY) - 1 } } as Parameters<typeof newState>[1]);
  s.wid = id; s.size = home.size; s.worldKind = 'proc'; s.pop.n = 8; s.reveal[2] = 26;
  s.stock = { pain: 900, beton: 1500, acier: 1200, alu: 1200, nanotube: 300, verre: 600, supra: 260, puce: 80, silicium: 500, robot: 30, deuterium: 120, charbon: 200, orichalque: 300, elixir: 40, ...(id === 'selve' ? { acier: 5000, obus: 200, puce: 200, robot: 80, orichalque: 600 } : {}), ...(id === 'orbite' ? { ordi: 60, holo: 30 } : { alliagez: 260, cristalpur: 30 }) };
  if (home.dev) { s.dev = true; s.devInf = home.devInf; }
  return s;
};
export class Cosmos {
  sims = new Map<Place, Sim>(); view: Sim;
  constructor(public home: Sim) {
    this.sims.set('terre', home); this.upgrade(); for (const id of WORLD_IDS) if (home.s.worlds?.[id]) this.open(id);
    this.link(); this.view = this.sims.get(home.s.here || 'terre') || home; if (this.view === home) delete home.s.here; this.bonus(true);
  }
  get s() { return this.home.s; }
  of(p: Place) { return this.sims.get(p); }
  private open(id: WorldId) { const s = this.s.worlds![id]!, w = planetWorld(id, s.seed, s.gen || 1); applyWorldChanges(s, w); s.tech = this.s.tech; const sim = new Sim(s, w); sim.onPeril = f => this.onPeril?.(id, f); if (sim.flora) sim.flora.on = (e, x, y, n) => this.onFlora?.(e, x, y, n); this.sims.set(id, sim); return sim; }
  /** Savoir, âge et lois sont les mêmes partout : les autres mondes les lisent chez la Terre. */
  link() { for (const [p, sim] of this.sims) { if (p === 'terre') continue; const a = this.s, b = sim.s; b.tech = a.tech; b.laws = a.laws; b.echo = a.echo; b.stage = a.stage; b.research = null; if (b.project !== a.project) { b.project = a.project; sim.recountAll(); } } }

  // ------------------------------------------------------------------------------------------ fonder, voyager
  canFound(id: WorldId): string { const d = WORLDS[id]; if (this.s.worlds?.[id]) return 'Déjà fondée.'; if (!this.home.has(d.tech)) return 'Il manque la découverte qui y mène.'; if (id === 'orbite' && !this.pads('terre') && !this.s.dev) return 'Pose d\'abord un Pas de tir sur Terre.'; if (!this.s.dev && !hasAll(this.s.stock, d.found)) return 'Pas assez de ressources sur Terre.'; return ''; }
  found(id: WorldId, free = false): string {
    if (!free) { const why = this.canFound(id); if (why) return why; if (!this.s.dev) pay(this.s.stock, WORLDS[id].found); }
    (this.s.worlds ||= {})[id] = newWorldState(this.s, id); const sim = this.open(id); this.link(); sim.recountAll();
    if (this.s.dev) sim.devUnlock(!!this.s.devInf);
    const back: Cost = {}; for (const k of WORLDS[id].gives) back[k] = ALL;
    this.addRoute('terre', id, id === 'orbite' ? { pain: 1000, ordi: 200, deuterium: 300 } : id === 'selve' ? { pain: 1000, acier: 3000 } : { pain: 1000 }, back, 1); this.bonus(true); return '';
  }
  // ------------------------------------------------------------------------------------------ routes
  get routes(): Route[] { return this.s.routes ||= []; }
  pads(p: Place) { const s = this.of(p); let n = 0; if (s) for (const b of s.s.buildings) if (BUILDINGS[b.type].kind === 'pad' && b.job?.k !== 'build') n++; return n; }
  docks(p: Place) { return DOCKS0 + DOCKS * this.pads(p) + (this.of(p)?.lfx('dock') || 0); }
  usedDocks(p: Place) { return this.routes.reduce((a, r) => a + (r.a === p || r.b === p ? r.ships : 0), 0); }
  shipOf(r: Route): ItemId { return r.a === 'orbite' || r.b === 'orbite' ? 'fusee' : 'cargo'; }
  /** L'Ascenseur porte la route de la Terre à la station. */
  lift(r: Route) { return this.home.elevator && (r.a === 'orbite' || r.b === 'orbite') && (r.a === 'terre' || r.b === 'terre'); }
  load(r: Route) { const fast = this.home.has('flotte') ? 2 : 1; return this.shipOf(r) === 'fusee' ? (this.home.has('cargos') ? 400 : 200) : 300 * fast; }
  trip(r: Route) { const t = (p: Place) => p === 'terre' ? 0 : WORLDS[p].trip; return Math.max(12, r.a === 'terre' || r.b === 'terre' ? t(r.a) + t(r.b) : Math.abs(t(r.a) - t(r.b)) + 25) / (this.home.has('flotte') ? 2 : 1); }
  fuel(r: Route) { return this.shipOf(r) === 'fusee' ? (this.home.has('cargos') ? 10 : 20) : 40; }
  addRoute(a: Place, b: Place, go: Cost, back: Cost, ships = 0): Route { const old = this.routes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a)); if (old) return old; const r: Route = { id: 1 + this.routes.reduce((m, q) => Math.max(m, q.id), 0), a, b, ships, go, back, cv: [] }; this.routes.push(r); return r; }
  /** Un vaisseau de plus (pris sur Terre) ou de moins (rendu à la Terre). */
  setShips(r: Route, d: 1 | -1): string {
    const it = this.shipOf(r), st = this.s.stock;
    if (d > 0) { if (!this.s.dev && (st[it] || 0) < 1) return it === 'fusee' ? 'Plus de fusée sur Terre (Hall des fusées).' : 'Plus de cargo sur Terre (Chantier astral).'; for (const p of [r.a, r.b]) if (this.usedDocks(p) >= this.docks(p)) return `Plus de place à quai sur ${p === 'terre' ? 'la Terre' : WORLDS[p].name} : pose un Pas de tir de plus.`; if ((st[it] || 0) >= 1) st[it]! -= 1; r.ships++; }
    else { if (r.ships < 1) return ''; if (r.cv.length >= r.ships) return 'Tous les vaisseaux sont en route : attends que l\'un d\'eux rentre.'; r.ships--; add(st, it, 1); } return '';
  }
  delRoute(r: Route): string { if (r.cv.length) return 'Des vaisseaux sont encore en route.'; add(this.s.stock, this.shipOf(r), r.ships); this.s.routes = this.routes.filter(q => q !== r); return ''; }
  /** Ce que le schéma d'un monde demande et qu'il n'a pas (avec ce que veulent ses merveilles) : la Terre l'envoie d'elle-même. */
  orders(p: Place): Cost { const s = this.of(p)!.s, c: Cost = {}; for (const q of s.plan || []) for (const [k, v] of entries(BUILDINGS[q.type].cost)) add(c, k, v); for (const id of s.found) if (!s.restored.includes(id)) for (const [k, v] of entries(PLACES[id].need)) add(c, k, Math.max(0, v - (s.ruins[id]?.[k] || 0))); if (s.lr) for (const [k, v] of entries(this.of(p)!.localLeft(s.lr))) if (!WORLDS[p as WorldId]?.gives.includes(k)) add(c, k, v); { const q = this.of(p)!; if (q.ouvrage()) for (const [k, v] of entries(q.ouvLeft())) if (!WORLDS[p as WorldId]?.gives.includes(k)) add(c, k, v); } return c; }
  /** Ce qui doit partir de `from` vers `to` sur cette route : niveaux voulus, moins ce qui est là, moins ce qui vole déjà. */
  wants(r: Route, way: 'go' | 'back'): Cost {
    const from = this.of(way === 'go' ? r.a : r.b)!, to = this.of(way === 'go' ? r.b : r.a)!, lv: Cost = { ...(way === 'go' ? r.go : r.back) }, out: Cost = {}; const cap = to.cap();
    if (way === 'go' && r.a === 'terre') for (const [k, v] of entries(this.orders(r.b))) lv[k] = Math.max(lv[k] || 0, v);
    for (const [k, v] of entries(lv)) { let n = Math.min(v, cap) - (to.s.stock[k] || 0); for (const q of this.routes) for (const c of q.cv) if (this.of(c.back ? q.a : q.b) === to) n -= c.load[k] || 0; const have = Math.floor(from.s.stock[k] || 0) - (way === 'back' ? this.keep(from, k) : 0); n = Math.min(Math.floor(n), have); if (n > 0) out[k] = n; }
    return out;
  }
  /** Un monde garde pour lui ce que son schéma attend. */
  private keep(s: Sim, k: ItemId) { let n = 0; for (const q of s.s.plan || []) n += BUILDINGS[q.type].cost[k] || 0; if (s.s.lr) n += s.localLeft(s.s.lr)[k] || 0; if (s.s.wid) n += Math.min(s.campCost()[k] || 0, s.cap()); if (k === 'seve') n += 200; if (s.s.wid && s.ouvrage()) n += Math.min(s.ouvLeft()[k] || 0, s.cap()); return n; }
  private take(from: Sim, w: Cost, L: number): Cost { const load: Cost = {}; let room = L, tot = 0; for (const k of ['pain', 'baies'] as ItemId[]) if (w[k]) { const n = Math.min(room, w[k]!); load[k] = n; room -= n; } // les vivres d'abord
    for (const [, v] of entries(w)) tot += v; const k0 = Math.min(1, L / Math.max(1, tot)); for (const pass of [k0, 1]) for (const [k, v] of entries(w)) { const n = Math.min(room, Math.ceil(v * pass) - (load[k] || 0)); if (n > 0) { add(load, k, n); room -= n; } } for (const [k, v] of entries(load)) from.s.stock[k]! -= v; return load; }
  onPeril: ((p: WorldId, phase: 'soon' | 'now' | 'end') => void) | null = null;
  onFlora: ((e: FloraEvent, x: number, y: number, n: number) => void) | null = null;
  onShip: ((p: Place, up: boolean) => void) | null = null;
  private routeT = 0;
  tickRoutes(dt: number) {
    this.routeT += dt; if (this.routeT < 0.5) return; const t = this.routeT; this.routeT = 0;
    for (const r of this.routes) {
      const A = this.of(r.a), B = this.of(r.b); if (!A || !B) continue;
      if (this.lift(r)) { // l'Ascenseur : 40 objets par seconde dans chaque sens
        for (const way of ['go', 'back'] as const) { const [f, g] = way === 'go' ? [A, B] : [B, A], l = this.take(f, this.wants(r, way), Math.ceil(40 * t)); for (const [k, v] of entries(l)) { add(g.s.stock, k, v); if (way === 'back') add(g.s.produced, k, v); } }
        if (!r.cv.length) continue;
      }
      const L = this.load(r), T = this.trip(r), F = this.fuel(r);
      for (const c of r.cv) {
        c.t += t; if (c.t < T) continue; const to = c.back ? A : B; for (const [k, v] of entries(c.load)) { add(to.s.stock, k, v); add(to.s.produced, k, v); } to.landed(); this.onShip?.(c.back ? r.a : r.b, false);
        if (c.back) c.t = -1; else { c.load = this.take(B, this.wants(r, 'back'), L); c.back = 1; c.t = 0; this.onShip?.(r.b, true); }
      }
      if (r.cv.some(c => c.t < 0)) r.cv = r.cv.filter(c => c.t >= 0);
      if (r.cv.length >= r.ships || this.lift(r)) continue; if ((r.a === 'terre' || r.b === 'terre') && !this.pads('terre') && !this.s.dev) continue;
      const tank = [A, B].find(q => (q.s.stock.ergol || 0) >= F); if (!tank) continue; const go = this.wants(r, 'go'), bk = this.wants(r, 'back'); let n = 0, m = 0; for (const [, v] of entries(go)) n += v; for (const [, v] of entries(bk)) m += v; const fly = r.cv.length * L;
      if (n < 1 && m - fly < L * 0.4) continue; if (n > 0 && n < 40 && m - fly < L * 0.4 && !Object.keys(this.orders(r.b)).length) continue;
      tank.s.stock.ergol! -= F; add(tank.s.used, 'ergol', F); r.cv.push({ t: 0, load: this.take(A, go, L) }); this.onShip?.(r.a, true);
    }
  }
  /** Pourquoi une route ne part pas (pour l'afficher). */
  routeWhy(r: Route): string { if (this.lift(r)) return ''; if (!r.ships) return 'Aucun vaisseau sur cette route.'; if ((r.a === 'terre' || r.b === 'terre') && !this.pads('terre') && !this.s.dev) return 'Il faut un Pas de tir sur Terre.'; if (!r.cv.length && ![r.a, r.b].some(p => (this.of(p)!.s.stock.ergol || 0) >= this.fuel(r))) return `Pas assez d'ergol (${this.fuel(r)} par voyage).`; return ''; }

  // ------------------------------------------------------------------------------------------ ce que chaque monde donne aux autres
  private bonusT = 0;
  bonus(now = false, dt = 0) {
    this.bonusT += dt; if (!now && this.bonusT < 1) return; this.bonusT = 0; const e: Ext = { extract: 0, craft: 0, path: 0, research: 0, beam: 0, wonders: [] }, o = this.of('orbite'), n = { extract: 0, research: 0, path: 0, beam: 0, eye: 0 };
    if (o) for (const b of o.s.buildings) { const d = BUILDINGS[b.type]; if (d.kind === 'sat' && b.job?.k !== 'build' && (!d.elec || o.elecK(b) > 0.5)) n[d.sat!]++; }
    e.extract = 0.1 * Math.min(3, n.extract); e.research = 0.111 * Math.min(3, n.research); e.path = 0.1 * Math.min(3, n.path); e.beam = 4000 * n.beam; for (const [p, q] of this.sims) if (p !== 'terre') { const a = q.lfx('all'); e.extract += a; e.craft += a; }
    for (const [p, s] of this.sims) if (p !== 'terre') for (const id of s.s.restored) if (PLACES[id].wonder) e.wonders.push(id);
    if (n.eye && !this.s.hints.oeil) { this.s.hints.oeil = true; this.home.skyEye(); }
    for (const [p, s] of this.sims) s.s.ext = { ...e, wonders: p === 'terre' ? e.wonders : e.wonders.filter(w => !s.s.restored.includes(w as never)) };
  }

  // ------------------------------------------------------------------------------------------ le temps
  private lag = new Map<Sim, number>(); private turn = 0; private ms = 4;
  /** Une image du jeu : le monde qu'on regarde avance, les autres suivent à tour de rôle ; tous à la même vitesse. */
  play(dt: number) {
    const h = this.home, t = h.s.tm; let k = t && h.has('sabliers') ? Math.min(t.k, h.tkMax, h.timeForge ? 10 : 5) : 1;
    if (k > 1 && t) { t.acc += timeCost(k, h.timeForge) * dt; const n = Math.floor(t.acc); if (n > 0) { if ((h.s.stock.instant || 0) >= n) { h.s.stock.instant! -= n; add(h.s.used, 'instant', n); t.acc -= n; } else { t.k = 1; t.acc = 0; k = 1; h.onTimeOut?.(); } } t.saved = (t.saved || 0) + (k - 1) * dt; }
    const t0 = performance.now(), D = dt * k; this.link(); this.view.advance(D, k);
    const rest = [...this.sims.values()].filter(q => q !== this.view); for (const q of rest) this.lag.set(q, Math.min(20, (this.lag.get(q) || 0) + D));
    if (rest.length) { const q = rest[this.turn++ % rest.length], L = this.lag.get(q)!; this.lag.set(q, 0); q.advance(L, k, true); } // les autres : des pas un peu plus longs, sans rien perdre
    this.tickRoutes(D); this.bonus(false, D);
    if (k <= 1) { if (h.tkMax < 10 && (!t || t.k <= 1)) h.tkMax = 10; return; }
    // l'appareil ne suit pas : on ralentit le temps plutôt que l'image (et on ne paie que ce qui passe)
    this.ms += (performance.now() - t0 - this.ms) * 0.05; if (this.ms > 16 && h.tkMax > 2) { const i = SPEEDS.findIndex(x => x >= k); h.tkMax = SPEEDS[Math.max(1, i - 1)]; this.ms = 6; }
  }
  /** Les routes pendant l'absence : les réserves d'arrivée se remplissent au rythme des vaisseaux. */
  catchRoutes(seconds: number) { const sec = Math.min(seconds, 12 * 3600) * OFFLINE_RATE; for (let t = 0; t < sec; t += 2) this.tickRoutes(2); this.bonus(true); }

  // ------------------------------------------------------------------------------------------ parties d'avant la 3.0
  /** La station et les colonies d'avant deviennent de vrais mondes : tout ce qu'elles avaient coûté les y attend. */
  private upgrade() {
    const s = this.s as GameState & { orb?: OldOrbit; cols2?: Record<string, OldColony> }; if (!s.orb && !s.cols2) return;
    const move = (id: WorldId, m: OldOrbit['m'], st: Cost, costs: Record<string, Cost>) => { const w = (s.worlds ||= {})[id] ||= newWorldState(s, id); for (const q of m) if (q.paid) for (const [k, v] of entries(costs[q.t] || {})) add(w.stock, k, v); for (const [k, v] of entries(st)) add(w.stock, k, v); const back: Cost = {}; for (const k of WORLDS[id].gives) back[k] = ALL; return this.addRoute('terre', id, id === 'orbite' ? { pain: 1000, ordi: 200, deuterium: 300 } : { pain: 1000 }, back); };
    if (s.orb && (s.orb.m.length > 1 || s.orb.m[0]?.paid)) { move('orbite', s.orb.m, s.orb.st, OLD_MODS); s.hints.monde3 = true; } delete s.orb;
    for (const [p, c] of Object.entries(s.cols2 || {})) { const r = move(p as WorldId, c.m, c.st, OLD_PMODS); r.ships = c.ships; for (const v of c.cv) for (const [k, n] of entries(v.load)) add(v.back ? s.stock : s.worlds![p as WorldId]!.stock, k, n); s.hints.monde3 = true; } delete s.cols2;
    for (const b of s.buildings) if (BUILDINGS[b.type].kind === 'pad') { for (const c of [b.buf, b.rk?.load || {}, b.ob || {}]) for (const [k, v] of entries(c)) if (v > 0) add(s.stock, k, v); b.buf = {}; delete b.rk; delete b.ob; } // ce que portaient les pas de tir retourne au camp
  }
}
export const ageOf = (s: GameState) => PROJECTS[s.project]?.age || '';
