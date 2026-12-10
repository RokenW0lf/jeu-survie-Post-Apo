import Phaser from 'phaser';
import { CHUNK, CHUNK_PX, GAME_MIN_PER_SEC, TILE, WALK_SPEED } from '../config';
import { hashStr, RNG } from '../core/rng';
import { Biome, biomeOf, fields, Poi, townsNear } from '../world/gen';
import { BIOME_LIST, ChunkData } from '../world/render';
import { CHUNK_PX as CPX } from '../config';
import { ITEMS, ItemId, LOOT, Recipe, SEARCH_MIN } from './items';
import { findPath } from './pathfind';
import { bitmap, campfireCanvas, CHAR_PAL, charFrames, radial } from './sprites';
import { add, darkness, GameState, has, overloaded, take, tickNeeds } from './state';
import type { Action, Hud } from '../ui/hud';
import { saveLocal } from '../save/save';

type Dir = 'down' | 'up' | 'left' | 'right';
interface Task { label: string; total: number; done: number; speed: number; sleeping?: boolean; onDone: () => void; }

const BIOME_FR: Record<Biome, string> = { grass: 'Prairie', forest: 'Forêt', pine: 'Forêt de pins', dry: 'Steppe sèche', swamp: 'Marais', rock: 'Rocaille',
  snow: 'Toundra enneigée', toxic: 'Zone contaminée', ash: 'Cratère', sand: 'Rivage', shallow: 'Eau peu profonde', deep: 'Eau profonde' };
const MINI: Record<Biome, string> = { grass: '#3a4a2a', forest: '#24341e', pine: '#1e2c22', dry: '#545232', swamp: '#2c3a30', rock: '#55524a', snow: '#a0a8ae',
  toxic: '#4a3024', ash: '#1a1510', sand: '#7a6c50', shallow: '#24485a', deep: '#10222e' };

export class WorldScene extends Phaser.Scene {
  s!: GameState; hud!: Hud;
  private chunks = new Map<string, { img: Phaser.GameObjects.Image; data: ChunkData }>();
  private pending = new Set<string>();
  private workers: Worker[] = [];
  private wi = 0;
  private ready = false;
  private biomeMaps = new Map<string, Uint8Array>();
  private pois = new Map<string, Poi>();
  private player!: Phaser.GameObjects.Sprite;
  private path: { x: number; y: number }[] = [];
  private walkDist = 0;
  private task: Task | null = null;
  private fires = new Map<string, { img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image }>();
  private light!: Phaser.GameObjects.RenderTexture;
  private lightImg!: Phaser.GameObjects.Image;
  private H0 = 360;
  private uiTimer = 0; private miniTimer = 0; private saveTimer = 0;
  private toxicWarned = false;
  private targetPoi: Poi | null = null;

  constructor() { super('world'); }

  create() {
    const frames = charFrames();
    (Object.keys(frames) as Dir[]).forEach(d => frames[d].forEach((rows, i) => this.textures.addCanvas(`pl-${d}-${i}`, bitmap(rows, CHAR_PAL, 1))));
    this.textures.addCanvas('light', radial(64));
    this.textures.addCanvas('glow', radial(64, 'rgba(255,150,60,0.55)', 'rgba(255,120,40,0)'));
    this.textures.addCanvas('fire', campfireCanvas());
    this.player = this.add.sprite(this.s.player.x, this.s.player.y, `pl-${this.s.player.dir}-0`).setOrigin(0.5, 0.9).setDepth(10);
    this.lightImg = this.make.image({ key: 'light', add: false });
    this.H0 = window.matchMedia('(pointer: coarse)').matches ? 230 : 360;
    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    cam.startFollow(this.player, true, 0.2, 0.2);
    this.scale.on('resize', () => this.onResize());
    this.onResize();
    const nw = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    for (let k = 0; k < nw; k++) {
      const wk = new Worker(new URL('../world/chunkWorker.ts', import.meta.url), { type: 'module' });
      wk.onmessage = (e: MessageEvent<ChunkData & { cx: number; cy: number }>) => this.onChunk(e.data);
      this.workers.push(wk);
    }
    const pcx = Math.floor(this.s.player.x / CHUNK_PX), pcy = Math.floor(this.s.player.y / CHUNK_PX);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.requestChunk(pcx + i, pcy + j);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.onHover(p); });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.syncFires();
    this.refreshActions();
    this.drawMinimap();
  }

  private onResize() {
    const w = this.scale.width, h = this.scale.height, cam = this.cameras.main;
    cam.setZoom(Math.max(1, h / this.H0));
    const vw = Math.ceil(w / cam.zoom) + 8, vh = Math.ceil(h / cam.zoom) + 8;
    this.light?.destroy();
    this.light = this.add.renderTexture(0, 0, vw, vh).setOrigin(0).setDepth(1000);
  }

  // ---------------- monde ----------------
  private key(cx: number, cy: number) { return cx + ',' + cy; }
  private requestChunk(cx: number, cy: number) {
    const k = this.key(cx, cy);
    if (this.chunks.has(k) || this.pending.has(k)) return;
    this.pending.add(k);
    this.workers[this.wi++ % this.workers.length].postMessage({ cx, cy, seed: this.s.seed });
  }
  private onChunk(data: ChunkData & { cx: number; cy: number }) {
    const { cx, cy } = data, k = this.key(cx, cy);
    this.pending.delete(k);
    this.biomeMaps.set(k, data.biomes);
    for (const p of data.pois) this.pois.set(p.id, p);
    const v = this.cameras.main.worldView;
    if (cx * CPX > v.right + 2 * CPX || (cx + 1) * CPX < v.x - 2 * CPX || cy * CPX > v.bottom + 2 * CPX || (cy + 1) * CPX < v.y - 2 * CPX) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CPX;
    canvas.getContext('2d')!.putImageData(new ImageData(data.pixels as Uint8ClampedArray<ArrayBuffer>, CPX, CPX), 0, 0);
    const tex = `ch:${k}`;
    if (this.textures.exists(tex)) this.textures.remove(tex);
    this.textures.addCanvas(tex, canvas);
    const img = this.add.image(cx * CHUNK_PX, cy * CHUNK_PX, tex).setOrigin(0).setDepth(0);
    this.chunks.set(k, { img, data });
    if (!this.ready) {
      const pcx = Math.floor(this.player.x / CPX), pcy = Math.floor(this.player.y / CPX);
      if (this.chunks.has(this.key(pcx, pcy))) { this.ready = true; document.getElementById('loading')?.remove(); this.drawMinimap(); this.refreshActions(); }
    }
  }
  private streamChunks() {
    const v = this.cameras.main.worldView;
    const x0 = Math.floor((v.x - 64) / CHUNK_PX), x1 = Math.floor((v.right + 64) / CHUNK_PX);
    const y0 = Math.floor((v.y - 64) / CHUNK_PX), y1 = Math.floor((v.bottom + 64) / CHUNK_PX);
    if (this.pending.size < this.workers.length * 2) {
      const want: [number, number, number][] = [];
      const pcx = this.player.x / CHUNK_PX, pcy = this.player.y / CHUNK_PX;
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const k = this.key(cx, cy);
        if (this.chunks.has(k) || this.pending.has(k)) continue;
        want.push([cx, cy, (cx + 0.5 - pcx) ** 2 + (cy + 0.5 - pcy) ** 2]);
      }
      want.sort((a, b) => a[2] - b[2]).slice(0, 2).forEach(([cx, cy]) => this.requestChunk(cx, cy));
    }
    for (const [k, c] of this.chunks) {
      const [cx, cy] = k.split(',').map(Number);
      if (cx < x0 - 2 || cx > x1 + 2 || cy < y0 - 2 || cy > y1 + 2) { c.img.destroy(); this.textures.remove(`ch:${k}`); this.chunks.delete(k); }
    }
  }
  biomeAt(tx: number, ty: number): Biome {
    const cx = Math.floor(tx / CHUNK), cy = Math.floor(ty / CHUNK);
    const m = this.biomeMaps.get(this.key(cx, cy));
    if (m) return BIOME_LIST[m[(ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK)]];
    return biomeOf(fields(tx + 0.5, ty + 0.5, this.s.seed));
  }
  private walkable = (tx: number, ty: number) => this.biomeAt(tx, ty) !== 'deep';
  private tileCost = (tx: number, ty: number) => { const b = this.biomeAt(tx, ty); return b === 'shallow' || b === 'swamp' ? 2.2 : b === 'snow' ? 1.4 : 1; };
  private playerTile() { return { x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) }; }
  private poiAt(tx: number, ty: number, pad = 0): Poi | null {
    for (const p of this.pois.values()) if (tx >= p.x - pad && tx < p.x + p.w + pad && ty >= p.y - pad && ty < p.y + p.h + pad) return p;
    return null;
  }
  private nearWater() {
    const t = this.playerTile();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = this.biomeAt(t.x + i, t.y + j); if (b === 'shallow' || b === 'deep') return true; }
    return false;
  }
  private nearFire() {
    return this.s.camps.some(c => c.until > this.s.time && Math.hypot(c.x - this.player.x, c.y - this.player.y) < 56);
  }
  placeName() {
    const t = this.playerTile();
    for (const town of townsNear(t.x, t.y, this.s.seed)) if (Math.hypot(t.x - town.x, t.y - town.y) < town.r + 5) return `${town.name} · ville en ruines`;
    return BIOME_FR[this.biomeAt(t.x, t.y)];
  }

  // ---------------- entrées ----------------
  private onTap(p: Phaser.Input.Pointer) {
    if (this.hud.modalOpen && this.hud.modalOpen !== 'dead') this.hud.close();
    if (this.s.dead) return;
    if (this.task && !this.task.sleeping) { this.task = null; this.hud.progress(null); this.hud.toast('Action interrompue'); }
    else if (this.task) return;
    const tx = Math.floor(p.worldX / TILE), ty = Math.floor(p.worldY / TILE);
    const poi = this.poiAt(tx, ty);
    this.targetPoi = poi;
    if (poi && p.wasTouch) this.hud.tooltip(this.poiInfo(poi), p.event instanceof MouseEvent || (p.event as any)?.clientX ? (p.event as any).clientX : p.x, (p.event as any)?.clientY ?? p.y);
    const goal = poi ? { x: Math.floor(poi.x + poi.w / 2), y: poi.y + poi.h - 1 } : { x: tx, y: ty };
    this.goTo(goal.x, goal.y);
  }
  private goTo(gx: number, gy: number) {
    const st = this.playerTile();
    const path = findPath(st.x, st.y, gx, gy, this.walkable, this.tileCost, 6000);
    if (!path) { this.hud.toast('Impossible d\'aller là-bas'); return; }
    this.path = path.slice(1).map(n => ({ x: n.x * TILE + 8, y: n.y * TILE + 12 }));
  }
  private onHover(p: Phaser.Input.Pointer) {
    const poi = this.poiAt(Math.floor(p.worldX / TILE), Math.floor(p.worldY / TILE));
    this.hud.tooltip(poi ? this.poiInfo(poi) : null, (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY);
  }
  private poiInfo(p: Poi) {
    const done = this.s.searched.includes(p.id);
    const min = Math.round(SEARCH_MIN[p.type] * (has(this.s, 'lampe') ? 0.75 : 1));
    return `<b>${p.name}</b><br>${done ? '<span class="muted">Déjà fouillé</span>' : `Fouille ~${min} min`}${(p.type === 'house' || p.type === 'shop' || p.type === 'cabin') && darkness(this.s) > 0.6 && !has(this.s, 'lampe') ? '<br><span style="color:var(--red)">Trop sombre sans lampe</span>' : ''}`;
  }
  private onKey(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === 'escape') { this.hud.close(); return; }
    if (k === 'i' || k === 'tab') { e.preventDefault(); this.hud.toggle('inv'); return; }
    if (k === 'c') { this.hud.toggle('craft'); return; }
    if (this.s.dead || this.task) return;
    if (k === 'f') this.doAction('search');
    if (k === 'e') { const a = this.actions().find(x => x.key === 'E'); if (a) this.doAction(a.id); }
    if (k === 'r') this.doAction('sleep');
    if (/^[1-6]$/.test(k)) { const id = this.hud.quickItems(this.s)[Number(k) - 1]; if (id) this.useItem(id); }
  }

  // ---------------- actions ----------------
  actions(): Action[] {
    const out: Action[] = [];
    const t = this.playerTile(), b = this.biomeAt(t.x, t.y);
    const poi = this.poiAt(t.x, t.y, 1);
    if (poi) {
      const done = this.s.searched.includes(poi.id);
      out.push({ id: 'search', label: done ? `${poi.name} (fouillé)` : `Fouiller : ${poi.name}`, key: 'F', main: !done, disabled: done });
    }
    if (b === 'forest' || b === 'pine' || b === 'toxic' || (b === 'snow' && !poi)) out.push({ id: 'wood', label: 'Ramasser du bois', key: 'E' });
    else if (b === 'rock' || b === 'sand' || b === 'dry') out.push({ id: 'stone', label: 'Ramasser des pierres', key: 'E' });
    if (b === 'forest' || b === 'grass' || b === 'swamp') out.push({ id: 'berries', label: 'Chercher des baies' });
    if (this.nearWater()) out.push({ id: 'water', label: 'Puiser de l\'eau' });
    out.push({ id: 'sleep', label: this.nearFire() ? 'Dormir près du feu' : 'Dormir', key: 'R' });
    return out;
  }
  private refreshActions() { this.hud.setActions(this.actions()); }
  private startTask(t: Task) { this.path = []; this.task = t; this.hud.tooltip(null); }
  doAction(id: string) {
    if (this.s.dead || this.task) return;
    const s = this.s, t = this.playerTile();
    const rng = new RNG((Math.random() * 1e9) | 0);
    if (id === 'search') {
      const poi = this.poiAt(t.x, t.y, 1);
      if (!poi || s.searched.includes(poi.id)) return;
      if ((poi.type === 'house' || poi.type === 'shop' || poi.type === 'cabin') && darkness(s) > 0.6 && !has(s, 'lampe')) { this.hud.toast('Trop sombre pour fouiller à l\'intérieur sans lampe.'); return; }
      const min = SEARCH_MIN[poi.type] * (has(s, 'lampe') ? 0.75 : 1);
      this.startTask({ label: `Fouille : ${poi.name}`, total: min, done: 0, speed: 30, onDone: () => {
        s.searched.push(poi.id);
        const lr = new RNG(hashStr(poi.id) ^ s.seed);
        const got: string[] = [];
        for (const e of LOOT[poi.type]) if (lr.chance(e.p)) { const n = lr.int(e.n[0], e.n[1]); add(s, e.id, n); got.push(`+${n} ${ITEMS[e.id].name}`); }
        this.hud.toast(got.length ? got.join('   ') : 'Rien d\'utile ici.', 3500);
      } });
    } else if (id === 'wood') {
      this.startTask({ label: 'Ramasser du bois', total: has(s, 'couteau') || has(s, 'couteau_pierre') ? 14 : 20, done: 0, speed: 30, onDone: () => { const n = rng.int(1, 2); add(s, 'bois', n); this.hud.toast(`+${n} Bois`); } });
    } else if (id === 'stone') {
      this.startTask({ label: 'Ramasser des pierres', total: 15, done: 0, speed: 30, onDone: () => { const n = rng.int(1, 2); add(s, 'pierre', n); this.hud.toast(`+${n} Pierre`); } });
    } else if (id === 'berries') {
      this.startTask({ label: 'Chercher des baies', total: 25, done: 0, speed: 30, onDone: () => {
        if (rng.chance(0.45)) { const n = rng.int(1, 3); add(s, 'baies', n); this.hud.toast(`+${n} Baies sauvages`); } else this.hud.toast('Rien trouvé.');
      } });
    } else if (id === 'water') {
      this.startTask({ label: 'Puiser de l\'eau', total: 5, done: 0, speed: 20, onDone: () => { add(s, 'eau_sale', 1); this.hud.toast('+1 Eau non traitée'); } });
    } else if (id === 'sleep') {
      if (s.stats.energy > 92) { this.hud.toast('Pas assez fatiguée pour dormir.'); return; }
      this.startTask({ label: this.nearFire() ? 'Sommeil près du feu…' : 'Sommeil…', total: 8 * 60, done: 0, speed: 240, sleeping: true, onDone: () => this.hud.toast(`Réveil · énergie ${Math.round(s.stats.energy)} %`) });
    }
  }
  useItem(id: ItemId) {
    const s = this.s, d = ITEMS[id];
    if (!d.use || !take(s, id)) return;
    const u = d.use, st = s.stats;
    if (u.hunger) st.hunger = Math.min(100, Math.max(0, st.hunger + u.hunger));
    if (u.thirst) st.thirst = Math.min(100, Math.max(0, st.thirst + u.thirst));
    if (u.health) st.health = Math.min(100, st.health + u.health);
    if (u.energy) st.energy = Math.min(100, Math.max(0, st.energy + u.energy));
    if (id === 'medicaments') st.sick = 0;
    if (u.sickChance && Math.random() < u.sickChance) { st.sick = 10; this.hud.toast('Cette eau était contaminée… Mira est malade.', 3500); }
    else this.hud.toast(`${u.verb} : ${d.name}`);
  }
  dropItem(id: ItemId) { take(this.s, id, this.s.inv[id] || 0); this.hud.toast(`${ITEMS[id].name} jeté`); }
  canCraft(r: Recipe): { ok: boolean; why?: string } {
    for (const [id, n] of Object.entries(r.needs)) if (!has(this.s, id as ItemId, n!)) return { ok: false, why: `Il manque : ${ITEMS[id as ItemId].name}` };
    for (const t of r.tools || []) if (!has(this.s, t)) return { ok: false, why: `Outil requis : ${ITEMS[t].name}` };
    if (r.id === 'eau' && !this.nearFire()) return { ok: false, why: 'Il faut un feu de camp allumé à proximité.' };
    return { ok: true };
  }
  craft(r: Recipe) {
    if (!this.canCraft(r).ok || this.task) return;
    this.hud.close();
    this.startTask({ label: `Fabrication : ${r.name}`, total: r.minutes, done: 0, speed: 30, onDone: () => {
      for (const [id, n] of Object.entries(r.needs)) take(this.s, id as ItemId, n!);
      if (r.gives) { add(this.s, r.gives.id, r.gives.n); this.hud.toast(`+${r.gives.n} ${ITEMS[r.gives.id].name}`); }
      if (r.place === 'campfire') { this.s.camps.push({ x: this.player.x + 10, y: this.player.y + 2, until: this.s.time + 6 * 60 }); this.syncFires(); this.hud.toast('Feu de camp allumé (6 h)'); }
    } });
  }
  private syncFires() {
    const s = this.s;
    s.camps = s.camps.filter(c => c.until > s.time);
    const alive = new Set(s.camps.map(c => `${c.x},${c.y}`));
    for (const [k, f] of this.fires) if (!alive.has(k)) { f.img.destroy(); f.glow.destroy(); this.fires.delete(k); }
    for (const c of s.camps) {
      const k = `${c.x},${c.y}`;
      if (this.fires.has(k)) continue;
      const img = this.add.image(c.x, c.y, 'fire').setDepth(5);
      const glow = this.add.image(c.x, c.y, 'glow').setDepth(1001).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6);
      this.fires.set(k, { img, glow });
    }
  }

  // ---------------- boucle ----------------
  update(_t: number, delta: number) {
    const dt = Math.min(0.1, delta / 1000), s = this.s;
    if (!s.dead) {
      const t = this.playerTile(), b = this.biomeAt(t.x, t.y);
      const cold = darkness(s) > 0.5 || b === 'snow';
      if (this.task) {
        const adv = dt * this.task.speed;
        tickNeeds(s, adv, { sleeping: this.task.sleeping, nearFire: this.nearFire(), cold });
        this.task.done += adv;
        this.hud.progress(this.task.label, this.task.done / this.task.total);
        if (this.task.done >= this.task.total || (this.task.sleeping && s.stats.energy >= 100)) {
          const tk = this.task; this.task = null; this.hud.progress(null); tk.onDone(); this.refreshActions();
        }
      } else {
        let minutes = dt * GAME_MIN_PER_SEC;
        if (this.path.length) {
          const slow = (overloaded(s) ? 0.6 : 1) * (b === 'shallow' || b === 'swamp' ? 0.5 : b === 'snow' ? 0.75 : 1);
          let step = WALK_SPEED * slow * dt;
          while (step > 0 && this.path.length) {
            const n = this.path[0], dx = n.x - this.player.x, dy = n.y - this.player.y, d = Math.hypot(dx, dy);
            if (Math.abs(dx) > Math.abs(dy)) s.player.dir = dx > 0 ? 'right' : 'left'; else if (d > 0.1) s.player.dir = dy > 0 ? 'down' : 'up';
            if (d <= step) { this.player.setPosition(n.x, n.y); this.path.shift(); step -= d; this.walkDist += d; }
            else { this.player.x += dx / d * step; this.player.y += dy / d * step; this.walkDist += step; step = 0; }
          }
          minutes *= 1.15;
          const frame = Math.floor(this.walkDist / 6) % 4;
          this.player.setTexture(`pl-${s.player.dir}-${frame}`);
          if (!this.path.length) { this.player.setTexture(`pl-${s.player.dir}-0`); this.refreshActions(); }
        }
        tickNeeds(s, minutes, { nearFire: this.nearFire(), cold });
      }
      if (b === 'toxic' || b === 'ash') {
        s.stats.health = Math.max(0, s.stats.health - dt * GAME_MIN_PER_SEC * (this.task ? this.task.speed : 1) / 60 * 4);
        if (!this.toxicWarned) { this.hud.toast('Zone contaminée : la santé baisse tant que tu restes ici.', 4000); this.toxicWarned = true; }
      } else this.toxicWarned = false;
      s.player.x = this.player.x; s.player.y = this.player.y;
      if (s.stats.health <= 0) { s.dead = true; this.task = null; this.path = []; this.hud.progress(null); this.hud.showDeath(s); saveLocal(s); }
    }
    this.player.setDepth(10 + this.player.y / 10000);
    this.streamChunks();
    this.drawLight();
    this.uiTimer += dt; this.miniTimer += dt; this.saveTimer += dt;
    if (this.uiTimer > 0.15) { this.uiTimer = 0; this.hud.update(s, this.placeName()); if (!this.task) this.refreshActions(); if (s.camps.some(c => c.until <= s.time) ) this.syncFires(); }
    if (this.miniTimer > 1) { this.miniTimer = 0; this.drawMinimap(); }
    if (this.saveTimer > 15) { this.saveTimer = 0; if (!s.dead) saveLocal(s); }
  }

  private drawLight() {
    const v = this.cameras.main.worldView, s = this.s, d = darkness(s), rt = this.light;
    rt.setPosition(Math.floor(v.x) - 4, Math.floor(v.y) - 4);
    rt.clear();
    const flick = 1 + Math.sin(this.time.now / 90) * 0.04 + Math.sin(this.time.now / 37) * 0.03;
    for (const f of this.fires.values()) f.glow.setAlpha(0.2 + 0.3 * d).setScale(1.4 * flick);
    if (d <= 0.01) return;
    rt.fill(0x05080f, 0.86 * d);
    const lamp = has(s, 'lampe');
    const lights: [number, number, number][] = [[this.player.x, this.player.y - 8, lamp ? 95 : 42]];
    for (const c of s.camps) if (c.until > s.time) lights.push([c.x, c.y, 120 * flick]);
    for (const [x, y, r] of lights) {
      this.lightImg.setScale(r / 64);
      rt.erase(this.lightImg, x - rt.x, y - rt.y);
    }
  }

  private drawMinimap() {
    this.hud.drawMinimap(ctx => {
      const t = this.playerTile(), W = 120, half = W / 2;
      const img = ctx.createImageData(W, W);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const tx = t.x - half + i, ty = t.y - half + j;
        const cx = Math.floor(tx / CHUNK), cy = Math.floor(ty / CHUNK);
        const m = this.biomeMaps.get(cx + ',' + cy);
        const k = (j * W + i) * 4;
        if (!m) { img.data[k] = 10; img.data[k + 1] = 11; img.data[k + 2] = 14; img.data[k + 3] = 255; continue; }
        const hx = MINI[BIOME_LIST[m[(ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK)]]];
        img.data[k] = parseInt(hx.slice(1, 3), 16); img.data[k + 1] = parseInt(hx.slice(3, 5), 16); img.data[k + 2] = parseInt(hx.slice(5, 7), 16); img.data[k + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      for (const p of this.pois.values()) {
        const x = p.x - t.x + half, y = p.y - t.y + half;
        if (x < 0 || y < 0 || x >= W || y >= W) continue;
        ctx.fillStyle = this.s.searched.includes(p.id) ? '#5a5650' : (p.type === 'car' ? '#7a8a9a' : '#b89a6a');
        ctx.fillRect(x, y, Math.max(1, p.w), Math.max(1, p.h));
      }
      ctx.fillStyle = '#e2a852'; ctx.fillRect(half - 1, half - 1, 3, 3);
    });
  }
}
