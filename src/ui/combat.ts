/**
 * Combat au tour par tour sur une petite grille (façon Day R).
 * La joueuse a 4 points d'action par tour : se déplacer d'une case = 1, frapper ou tirer = 2, se soigner = 1.
 * Ensuite chaque ennemi se rapproche et attaque. On peut tenter de fuir.
 */
import { FOES, FoeKind, foeCanvas } from '../game/fauna';
import { GUN, ITEMS, ItemId, Weapon, WEAPONS } from '../game/items';
import { add, GameState, has, take } from '../game/state';
import { bitmap, charBitmap, CHAR, CHAR_PAL, npcPal } from '../game/sprites';

interface Unit { id: number; kind: FoeKind | 'player' | 'ally'; name: string; hp: number; max: number; x: number; y: number; ally?: Ally; }
/** Compagnon qui combat aux côtés de la joueuse. */
export interface Ally { id: string; name: string; hp: number; max: number; dmg: [number, number]; acc: number; pal: Record<string, string>; }
const W = 9, H = 5, BASE_AP = 4;
export interface CombatMods { ap: number; acc: number; melee: number; gunAcc: number; gunRange: number; crit: number; armor: number; secondWind: boolean; }
const $ = (id: string) => document.getElementById(id)!;

export interface CombatEnd { result: 'win' | 'lose' | 'fled'; loot: string[]; hits: number; kills: number; secondWind: boolean; allies: { id: string; hp: number }[]; }

export class Combat {
  private units: Unit[] = [];
  private ap = BASE_AP;
  private AP = BASE_AP;
  private hits = 0; private usedSecondWind = false;
  private mode: 'act' | 'shoot' = 'act';
  private busy = false;
  private over = false; // combat terminé : on n'affiche plus que « Continuer »
  private log: string[] = [];
  private cv!: HTMLCanvasElement;
  private sprites = new Map<string, HTMLCanvasElement>();
  private hover: { x: number; y: number } | null = null;
  private flash = new Map<number, string>();

  constructor(private s: GameState, kinds: FoeKind[], private title: string, private onEnd: (e: CombatEnd) => void, private md: CombatMods, allies: Ally[] = []) {
    this.AP = this.ap = BASE_AP + md.ap;
    this.units.push({ id: 0, kind: 'player', name: s.name, hp: s.stats.health, max: 100, x: 1, y: 2 });
    const rows = [2, 1, 3, 0, 4];
    kinds.forEach((k, i) => this.units.push({ id: i + 1, kind: k, name: FOES[k].name, hp: FOES[k].hp, max: FOES[k].hp, x: 7 + (i % 2), y: rows[i % 5] }));
    this.sprites.set('player', charBitmap(CHAR.right, CHAR_PAL));
    const arow = [1, 3, 0];
    allies.slice(0, 3).forEach((a, i) => { const id = 100 + i; this.units.push({ id, kind: 'ally', name: a.name, hp: a.hp, max: a.max, x: i === 2 ? 1 : 0, y: arow[i], ally: a }); this.sprites.set(`ally:${id}`, charBitmap(CHAR.right, npcPal(a.pal))); });
    for (const k of new Set(kinds)) { const c = foeCanvas(k), m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const g = m.getContext('2d')!; g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); this.sprites.set(k, m); }
    let root = document.getElementById('combat');
    if (!root) { root = document.createElement('div'); root.id = 'combat'; document.body.appendChild(root); }
    root.innerHTML = `<div class="cb-box panel"><div class="title">${title}</div>
      <canvas id="cbc" width="${W * 40}" height="${H * 40}"></canvas>
      <div class="cb-info"><span id="cb-ap"></span><span id="cb-wpn" class="muted"></span></div>
      <div class="cb-btns" id="cb-btns"></div><div class="cb-log" id="cb-log"></div></div>`;
    root.style.display = 'grid';
    this.cv = $('cbc') as HTMLCanvasElement;
    this.cv.addEventListener('pointerdown', e => this.click(e));
    this.cv.addEventListener('pointermove', e => { const c = this.cell(e); this.hover = c; this.draw(); });
    this.say(`${title}. À toi de jouer : touche une case pour avancer, un ennemi au contact pour frapper.`);
    this.refresh();
  }

  private get me() { return this.units[0]; }
  private isFoe(u: Unit) { return u.kind !== 'player' && u.kind !== 'ally'; }
  private friends() { return this.units.filter(u => (u.kind === 'player' || u.kind === 'ally') && u.hp > 0); }
  private foes() { return this.units.filter(u => this.isFoe(u) && u.hp > 0); }
  private weapon(): Weapon { return WEAPONS.find(w => w.id === 'poings' || has(this.s, w.id as ItemId))!; }
  private canShoot() { return has(this.s, 'fusil') && has(this.s, 'munitions'); }
  private at(x: number, y: number) { return this.units.find(u => u.hp > 0 && u.x === x && u.y === y); }
  private dist(a: { x: number; y: number }, b: { x: number; y: number }) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }
  private cell(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
    return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null;
  }
  private say(t: string) { this.log.unshift(t); this.log = this.log.slice(0, 5); const el = document.getElementById('cb-log'); if (el) el.innerHTML = this.log.map((l, i) => `<div style="opacity:${1 - i * 0.18}">${l}</div>`).join(''); }
  private roll(a: number, b: number) { return a + Math.floor(Math.random() * (b - a + 1)); }

  private refresh() {
    if (this.over) { this.draw(); return; }
    const w = this.weapon();
    $('cb-ap').innerHTML = `Points d'action : ${'<b class="apdot">●</b>'.repeat(this.ap)}${'<b class="apdot off">●</b>'.repeat(Math.max(0, this.AP - this.ap))}`;
    $('cb-wpn').textContent = `Arme : ${w.name}${has(this.s, 'fusil') ? ` · fusil (${this.s.inv.munitions || 0} cartouches)` : ''}`;
    const b = $('cb-btns');
    b.innerHTML = '';
    const mk = (label: string, fn: () => void, dis = false, cls = '') => { const e = document.createElement('button'); e.textContent = label; e.disabled = dis || this.busy; if (cls) e.className = cls; e.onclick = fn; b.appendChild(e); };
    if (has(this.s, 'fusil')) mk(this.mode === 'shoot' ? 'Viser… (touche un ennemi)' : 'Tirer', () => { this.mode = this.mode === 'shoot' ? 'act' : 'shoot'; this.refresh(); this.draw(); }, !this.canShoot() || this.ap < 2, this.mode === 'shoot' ? 'main' : '');
    for (const id of ['bandage', 'medicaments'] as ItemId[]) if (has(this.s, id)) mk(`${ITEMS[id].name} (${this.s.inv[id]})`, () => this.heal(id), this.ap < 1);
    mk('Fuir', () => this.flee());
    mk('Fin du tour', () => this.endTurn(), false, 'main');
    this.draw();
  }

  private click(e: PointerEvent) {
    if (this.busy || this.over) return;
    const c = this.cell(e); if (!c) return;
    const u = this.at(c.x, c.y);
    if (this.mode === 'shoot') {
      if (u && this.isFoe(u) && this.dist(this.me, u) <= GUN.range! + this.md.gunRange) { this.attack(u, GUN); this.mode = 'act'; }
      else this.say(`Hors de portée : touche un ennemi à ${GUN.range! + this.md.gunRange} cases au plus.`);
      this.refresh(); return;
    }
    if (u && u.kind === 'ally') { this.say(`${u.name} est à tes côtés.`); return; }
    if (u && this.isFoe(u)) {
      if (this.dist(this.me, u) > 1) { this.say('Trop loin : approche-toi d\'abord (ou tire, si tu as un fusil).'); return; }
      if (this.ap < 2) { this.say('Pas assez de points d\'action pour frapper : termine ton tour.'); return; }
      this.attack(u, this.weapon()); this.refresh(); return;
    }
    if (!u) {
      const d = this.dist(this.me, c);
      if (d > this.ap) { this.say('Trop loin pour ce tour.'); return; }
      this.me.x = c.x; this.me.y = c.y; this.ap -= d; this.refresh();
    }
  }
  private attack(target: Unit, w: Weapon) {
    this.ap -= 2;
    if (w.id === 'fusil') take(this.s, 'munitions');
    const acc = w.acc + this.md.acc + (w.id === 'fusil' ? this.md.gunAcc - (this.dist(this.me, target) - 1) * 0.04 : 0);
    if (Math.random() < acc) {
      this.hits++;
      const crit = Math.random() < this.md.crit;
      const dmg = (this.roll(w.dmg[0], w.dmg[1]) + (w.id === 'fusil' ? 0 : this.md.melee)) * (crit ? 2 : 1);
      target.hp = Math.max(0, target.hp - dmg);
      this.flash.set(target.id, '#ff3a2a');
      this.say(`${crit ? '<b>Critique !</b> ' : ''}${w.id === 'fusil' ? 'Tu tires' : 'Tu frappes'} : ${target.name} perd ${dmg} PV${target.hp <= 0 ? ' et s\'effondre !' : '.'}`);
    } else { this.flash.set(target.id, '#ffffff'); this.say(`${w.id === 'fusil' ? 'Ton tir manque' : 'Tu rates'} ${target.name}.`); }
    setTimeout(() => { this.flash.clear(); this.draw(); }, 220);
    if (!this.foes().length) this.finish('win');
  }
  private heal(id: ItemId) {
    if (this.ap < 1 || !take(this.s, id)) return;
    const v = id === 'medicaments' ? 35 : 15;
    this.me.hp = Math.min(100, this.me.hp + v); this.ap -= 1;
    this.say(`Tu utilises : ${ITEMS[id].name} (+${v} PV).`); this.sync(); this.refresh();
  }
  private flee() {
    const near = Math.min(...this.foes().map(f => this.dist(this.me, f)));
    const chance = Math.max(0.12, Math.min(0.9, 0.2 + 0.13 * near + (this.me.x === 0 ? 0.25 : 0)));
    if (Math.random() < chance) { this.say('Tu prends la fuite !'); this.finish('fled'); return; }
    this.say(`La fuite échoue (${Math.round(chance * 100)} % de chances). Éloigne-toi d'abord, le bord gauche aide.`);
    this.ap = 0; this.endTurn();
  }
  private sync() { this.s.stats.health = this.me.hp; }

  /** Rapproche une unité d'une cible, case par case (mv cases au plus), jusqu'à portée. */
  private approach(u: Unit, target: Unit, mv: number, range: number) {
    for (let k = 0; k < mv && this.dist(u, target) > range; k++) {
      let best: { x: number; y: number } | null = null, bd = this.dist(u, target);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = u.x + dx, ny = u.y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || this.at(nx, ny)) continue;
        const nd = this.dist({ x: nx, y: ny }, target) + Math.abs(ny - target.y) * 0.01;
        if (nd < bd) { bd = nd; best = { x: nx, y: ny }; }
      }
      if (!best) break;
      u.x = best.x; u.y = best.y;
    }
  }
  private nearest(u: Unit, list: Unit[]) { return list.slice().sort((a, b) => this.dist(u, a) - this.dist(u, b))[0]; }
  private endTurn() {
    if (this.busy || this.over) return;
    this.busy = true; this.mode = 'act'; this.refresh();
    // les compagnons jouent d'abord, puis les ennemis
    const order = [...this.units.filter(u => u.kind === 'ally' && u.hp > 0), ...this.foes()];
    let i = 0;
    const step = () => {
      if (this.me.hp <= 0 || this.over) return;
      if (!this.foes().length) { this.finish('win'); return; }
      if (i >= order.length) { this.busy = false; this.ap = this.AP; this.refresh(); return; }
      const u = order[i++];
      if (u.hp <= 0) return step();
      if (u.kind === 'ally') {
        const a = u.ally!, t = this.nearest(u, this.foes());
        this.approach(u, t, 2, 1);
        if (this.dist(u, t) <= 1) {
          if (Math.random() < a.acc) { const dmg = this.roll(a.dmg[0], a.dmg[1]); t.hp = Math.max(0, t.hp - dmg); this.flash.set(t.id, '#ff3a2a'); this.say(`${u.name} frappe ${t.name} : −${dmg} PV${t.hp <= 0 ? ', à terre !' : '.'}`); }
          else { this.flash.set(t.id, '#ffffff'); this.say(`${u.name} rate ${t.name}.`); }
        }
      } else {
        const d = FOES[u.kind as FoeKind], range = d.range || 1, t = this.nearest(u, this.friends());
        if (this.dist(u, t) > range) this.approach(u, t, d.mv, range);
        if (this.dist(u, t) <= range) {
          if (Math.random() < d.acc) {
            const dmg = Math.max(1, Math.round(this.roll(d.dmg[0], d.dmg[1]) * (t.kind === 'player' ? this.md.armor : 1)));
            t.hp = Math.max(0, t.hp - dmg); this.flash.set(t.id, '#ff3a2a');
            if (t.kind === 'player') {
              if (t.hp <= 0 && this.md.secondWind && !this.usedSecondWind) { this.usedSecondWind = true; t.hp = 15; this.say('<b>Second souffle !</b> Tu te relèves à 15 PV.'); }
              this.sync();
              this.say(`${u.name} ${d.range ? 'tire et te touche' : u.kind === 'raider' ? 'te frappe' : 'te mord'} : −${dmg} PV.`);
            } else this.say(`${u.name} ${d.range ? 'tire sur' : 'attaque'} ${t.name} : −${dmg} PV${t.hp <= 0 ? `. <b>${t.name} est à terre !</b>` : '.'}`);
          } else { this.flash.set(t.id, '#ffffff'); this.say(`${u.name} ${d.range ? 'tire et manque' : 'manque'} ${t.kind === 'player' ? 'sa cible' : t.name}.`); }
        }
      }
      this.draw();
      setTimeout(() => { this.flash.clear(); this.draw(); }, 200);
      if (this.me.hp <= 0) { setTimeout(() => this.finish('lose'), 500); return; }
      setTimeout(step, 380);
    };
    setTimeout(step, 250);
  }

  private finish(result: 'win' | 'lose' | 'fled') {
    if (this.over) return;
    this.over = true; this.busy = true; this.sync();
    const loot: string[] = [];
    if (result === 'win') for (const u of this.units) if (this.isFoe(u)) for (const e of FOES[u.kind as FoeKind].loot) if (Math.random() < e.p) {
      const n = this.roll(e.n[0], e.n[1]); add(this.s, e.id, n); loot.push(`+${n} ${ITEMS[e.id].name}`);
    }
    const box = $('cb-btns');
    const kills = this.units.filter(u => this.isFoe(u) && u.hp <= 0).length;
    const end = { result, loot, hits: this.hits, kills, secondWind: this.usedSecondWind, allies: this.units.filter(u => u.ally).map(u => ({ id: u.ally!.id, hp: u.hp })) };
    if (result === 'lose') { $('combat').style.display = 'none'; this.onEnd(end); return; }
    box.innerHTML = `<div style="flex:1">${result === 'win' ? `<b style="color:var(--green)">Victoire !</b> ${loot.join(' · ') || 'Rien à récupérer.'}` : '<b>Tu t\'es échappée.</b>'}</div>`;
    const b = document.createElement('button'); b.className = 'main'; b.textContent = 'Continuer';
    b.onclick = () => { $('combat').style.display = 'none'; this.onEnd(end); };
    box.appendChild(b);
    this.draw();
  }

  private draw() {
    const g = this.cv.getContext('2d')!, C = 40;
    g.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      g.fillStyle = (x + y) % 2 ? '#4a4a36' : '#525238'; g.fillRect(x * C, y * C, C, C);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * C, y * C + C - 2, C, 2);
    }
    // cases accessibles / cibles
    if (!this.busy) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = this.at(x, y), d = this.dist(this.me, { x, y });
        if (this.mode === 'shoot') { if (u && this.isFoe(u) && d <= GUN.range! + this.md.gunRange) { g.strokeStyle = '#ff6a4a'; g.lineWidth = 2; g.strokeRect(x * C + 2, y * C + 2, C - 4, C - 4); } continue; }
        if (!u && d <= this.ap && d > 0) { g.fillStyle = 'rgba(230,200,110,.16)'; g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2); }
        if (u && this.isFoe(u) && d <= 1 && this.ap >= 2) { g.strokeStyle = '#e8b04e'; g.lineWidth = 2; g.strokeRect(x * C + 2, y * C + 2, C - 4, C - 4); }
      }
      if (this.hover) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.strokeRect(this.hover.x * C + 0.5, this.hover.y * C + 0.5, C - 1, C - 1); }
    }
    for (const u of [...this.units].sort((a, b) => a.y - b.y)) {
      if (u.hp <= 0 && u.kind !== 'player') { g.globalAlpha = 0.3; }
      const sp = this.sprites.get(u.kind === 'ally' ? `ally:${u.id}` : u.kind)!, sc = u.kind === 'bear' ? 1.6 : u.kind === 'player' || u.kind === 'ally' || u.kind === 'raider' || u.kind === 'gunner' ? 1.6 : 2;
      const w = sp.width * sc, h = sp.height * sc;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(u.x * C + C / 2, u.y * C + C - 6, w / 2.4, 4, 0, 0, 7); g.fill();
      g.drawImage(sp, Math.round(u.x * C + C / 2 - w / 2), Math.round(u.y * C + C - 4 - h), w, h);
      const fl = this.flash.get(u.id);
      if (fl) { g.globalAlpha = 0.45; g.fillStyle = fl; g.fillRect(u.x * C + 4, u.y * C + 2, C - 8, C - 4); }
      g.globalAlpha = 1;
      if (u.hp > 0) { g.fillStyle = '#120f0c'; g.fillRect(u.x * C + 5, u.y * C + 2, C - 10, 4); g.fillStyle = u.kind === 'player' ? '#9cc066' : u.kind === 'ally' ? '#6ab0e0' : '#d9533e'; g.fillRect(u.x * C + 6, u.y * C + 3, (C - 12) * u.hp / u.max, 2); }
    }
  }
}
