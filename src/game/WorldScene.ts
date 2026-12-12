import Phaser from 'phaser';
import { CHUNK, CHUNK_PX, GAME_MIN_PER_SEC, TILE, WALK_SPEED } from '../config';
import { hashStr, RNG } from '../core/rng';
import { Biome, biomeOf, fields, Poi, townsNear } from '../world/gen';
import { BIOME_LIST, ChunkData, paintChunk } from '../world/render';
import { CHUNK_PX as CPX } from '../config';
import { ITEMS, ItemId, LOOT, Recipe, SEARCH_MIN } from './items';
import { findPath } from './pathfind';
import { bitmap, campfireCanvas, CHAR_PAL, charFrames, radial } from './sprites';
import { add, darkness, GameState, has, overloaded, raining, take, tickNeeds } from './state';
import { STRUCTS, StructType, Structure, structCanvas, tickStructures } from './structures';
import { chunkWanderer, Job, JOBS, makeNpc, Npc, npcHour, recruitChance } from './npc';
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
  private noWorker = false;
  private firstAsk = 0;
  private gotAny = false;
  private fallbackQueue: [number, number][] = [];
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
  private structImgs = new Map<string, { img: Phaser.GameObjects.Image; key: string; glow?: Phaser.GameObjects.Image }>();
  private placing: StructType | null = null;
  private ghost: Phaser.GameObjects.Image | null = null;
  private ghostOk = false;
  private rainGfx!: Phaser.GameObjects.Graphics;
  private seenTowns = new Set<string>();
  private wild = new Map<string, Npc>();
  private npcSpr = new Map<string, { spr: Phaser.GameObjects.Sprite; tx: number; ty: number; wait: number; walk: number; dir: Dir; hx: number; hy: number }>();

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
    try {
      for (let k = 0; k < nw; k++) {
        const wk = new Worker(new URL('../world/chunkWorker.ts', import.meta.url), { type: 'module' });
        wk.onmessage = (e: MessageEvent<ChunkData & { cx: number; cy: number }>) => { this.gotAny = true; this.onChunk(e.data); };
        wk.onerror = () => this.useFallback('erreur du worker');
        this.workers.push(wk);
      }
    } catch { this.noWorker = true; }
    const pcx = Math.floor(this.s.player.x / CHUNK_PX), pcy = Math.floor(this.s.player.y / CHUNK_PX);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.requestChunk(pcx + i, pcy + j);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onTap(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) { if (this.placing) this.moveGhost(p.worldX, p.worldY); else this.onHover(p); } });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.rainGfx = this.add.graphics().setDepth(1002);
    this.syncFires();
    this.syncStructures();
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
    if (!this.firstAsk) this.firstAsk = performance.now();
    if (this.noWorker || !this.workers.length) { this.fallbackQueue.push([cx, cy]); return; }
    this.workers[this.wi++ % this.workers.length].postMessage({ cx, cy, seed: this.s.seed });
  }
  /** Si les workers ne marchent pas sur cet appareil, on génère le monde dans le fil principal (un chunk par image). */
  private useFallback(why: string) {
    if (this.noWorker) return;
    this.noWorker = true;
    console.warn('Génération de secours :', why);
    this.workers.forEach(w => w.terminate()); this.workers = [];
    for (const k of this.pending) { const [cx, cy] = k.split(',').map(Number); this.fallbackQueue.push([cx, cy]); }
  }
  private runFallback() {
    if (!this.noWorker && !this.gotAny && this.firstAsk && performance.now() - this.firstAsk > 6000) this.useFallback('aucune réponse des workers');
    if (!this.noWorker || !this.fallbackQueue.length) return;
    const pcx = this.player.x / CHUNK_PX, pcy = this.player.y / CHUNK_PX;
    this.fallbackQueue.sort((a, b) => ((a[0] + 0.5 - pcx) ** 2 + (a[1] + 0.5 - pcy) ** 2) - ((b[0] + 0.5 - pcx) ** 2 + (b[1] + 0.5 - pcy) ** 2));
    const [cx, cy] = this.fallbackQueue.shift()!;
    this.onChunk({ cx, cy, ...paintChunk(cx, cy, this.s.seed) });
  }
  private onChunk(data: ChunkData & { cx: number; cy: number }) {
    const { cx, cy } = data, k = this.key(cx, cy);
    this.pending.delete(k);
    this.biomeMaps.set(k, data.biomes);
    for (const p of data.pois) this.pois.set(p.id, p);
    const w = chunkWanderer(cx, cy, this.s.seed);
    if (w && !this.wild.has(w.id) && !this.s.npcs.some(n => n.id === w.id) && !this.s.gone.includes(w.id)) {
      const b = this.biomeAt(w.tx, w.ty);
      if (b !== 'deep' && b !== 'shallow' && b !== 'ash' && b !== 'toxic') this.wild.set(w.id, makeNpc(w.id, w.tx * TILE + 8, w.ty * TILE + 12));
    }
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
    if (this.pending.size < Math.max(2, this.workers.length * 2)) {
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
    const s = this.s, near = (x: number, y: number) => Math.hypot(x - this.player.x, y - this.player.y) < 56;
    return s.camps.some(c => c.until > s.time && near(c.x, c.y)) || s.structures.some(st => st.type === 'foyer' && st.built && (st.fuelUntil || 0) > s.time && near(st.x, st.y));
  }
  private nearStruct(): Structure | null {
    let best: Structure | null = null, bd = 26;
    for (const st of this.s.structures) { const d = Math.hypot(st.x - this.player.x, st.y - this.player.y); if (d < bd) { bd = d; best = st; } }
    return best;
  }
  private allNpcs(): Npc[] { return [...this.wild.values(), ...this.s.npcs]; }
  private residents() { return this.s.npcs.filter(n => n.status === 'resident'); }
  private campCenter(): { x: number; y: number } | null {
    const st = this.s.structures.find(x => x.type === 'abri' && x.built) || this.s.structures.find(x => x.type === 'foyer') || this.s.structures[0];
    return st ? { x: st.x, y: st.y + 10 } : null;
  }
  private nearNpc(): Npc | null {
    let best: Npc | null = null, bd = 24;
    for (const [id, e] of this.npcSpr) {
      const d = Math.hypot(e.spr.x - this.player.x, e.spr.y - this.player.y);
      if (d < bd) { const n = this.wild.get(id) || this.s.npcs.find(x => x.id === id); if (n) { bd = d; best = n; } }
    }
    return best;
  }
  private npcTextures(n: Npc) {
    if (this.textures.exists(`npc:${n.id}:down:0`)) return;
    const frames = charFrames();
    (Object.keys(frames) as Dir[]).forEach(d => frames[d].forEach((rows, i) => this.textures.addCanvas(`npc:${n.id}:${d}:${i}`, bitmap(rows, n.pal, 1))));
  }
  private updateNpcs(dt: number) {
    const v = this.cameras.main.worldView, camp = this.campCenter(), night = darkness(this.s) > 0.5;
    const keep = new Set<string>();
    for (const n of this.allNpcs()) {
      const resident = n.status === 'resident';
      const hx = resident && camp ? camp.x : n.x, hy = resident && camp ? camp.y : n.y;
      let e = this.npcSpr.get(n.id);
      const px = e ? e.spr.x : hx, py = e ? e.spr.y : hy;
      if (px < v.x - 200 || px > v.right + 200 || py < v.y - 200 || py > v.bottom + 200) continue;
      keep.add(n.id);
      if (!e) {
        this.npcTextures(n);
        const sx = resident && camp ? camp.x + (Math.random() - 0.5) * 50 : n.x, sy = resident && camp ? camp.y + (Math.random() - 0.5) * 30 : n.y;
        e = { spr: this.add.sprite(sx, sy, `npc:${n.id}:down:0`).setOrigin(0.5, 0.9), tx: sx, ty: sy, wait: Math.random() * 3, walk: 0, dir: 'down', hx, hy };
        this.npcSpr.set(n.id, e);
      }
      e.hx = hx; e.hy = hy;
      if (e.wait > 0) { e.wait -= dt; e.spr.setTexture(`npc:${n.id}:${e.dir}:0`); }
      else {
        const dx = e.tx - e.spr.x, dy = e.ty - e.spr.y, d = Math.hypot(dx, dy);
        if (d < 1) {
          const R = resident ? (night ? 26 : 70) : 30;
          e.tx = e.hx + (Math.random() - 0.5) * 2 * R; e.ty = e.hy + (Math.random() - 0.5) * 1.4 * R;
          const tb = this.biomeAt(Math.floor(e.tx / TILE), Math.floor(e.ty / TILE));
          if (tb === 'deep' || tb === 'shallow') { e.tx = e.spr.x; e.ty = e.spr.y; }
          e.wait = 1 + Math.random() * 4;
        } else {
          const step = Math.min(d, 20 * dt);
          e.spr.x += dx / d * step; e.spr.y += dy / d * step; e.walk += step;
          e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          e.spr.setTexture(`npc:${n.id}:${e.dir}:${Math.floor(e.walk / 6) % 4}`);
        }
      }
      e.spr.setDepth(10 + e.spr.y / 10000);
      if (resident) { n.x = e.spr.x; n.y = e.spr.y; }
    }
    for (const [id, e] of this.npcSpr) if (!keep.has(id)) { e.spr.destroy(); this.npcSpr.delete(id); }
  }
  private persistWild(n: Npc) {
    if (this.wild.has(n.id)) { this.wild.delete(n.id); this.s.npcs.push(n); }
  }
  private foodInInv(): ItemId | null { for (const id of ['conserve', 'biscuits', 'baies'] as ItemId[]) if (has(this.s, id)) return id; return null; }
  private talk(n: Npc) {
    this.persistWild(n);
    const resident = n.status === 'resident';
    const shelter = this.s.structures.some(x => x.type === 'abri' && x.built);
    const wait = this.s.time - n.lastAsk < 720;
    this.hud.openTalk(n, resident, {
      chance: recruitChance(n, shelter, this.residents().length), canAsk: !wait, food: !!this.foodInInv(),
      why: wait ? 'Tu lui as déjà demandé récemment : reviens dans quelques heures.' : !shelter ? 'Sans abri construit au camp, peu de survivants acceptent de venir.' : undefined,
    });
  }
  npcAction(n: Npc, act: 'recruit' | 'gift' | 'dismiss' | 'job', job?: Job) {
    const s = this.s;
    if (act === 'gift') {
      const f = this.foodInInv(); if (!f || !take(s, f)) return;
      n.gifts++; n.hunger = Math.min(100, n.hunger + (f === 'conserve' ? 35 : f === 'biscuits' ? 20 : 8)); n.morale = Math.min(100, n.morale + 5);
      this.hud.toast(`Tu donnes : ${ITEMS[f].name}. ${n.name} te remercie.`); this.talk(n); return;
    }
    if (act === 'job' && job) { n.job = job; this.hud.toast(`${n.name} : ${JOBS[job].name}`); return; }
    if (act === 'dismiss') {
      s.npcs = s.npcs.filter(x => x.id !== n.id); s.gone.push(n.id);
      this.npcSpr.get(n.id)?.spr.destroy(); this.npcSpr.delete(n.id);
      this.hud.close(); this.hud.toast(`${n.name} quitte le camp.`); return;
    }
    if (act === 'recruit') {
      const shelter = s.structures.some(x => x.type === 'abri' && x.built);
      if (Math.random() < recruitChance(n, shelter, this.residents().length)) {
        n.status = 'resident'; n.job = 'repos'; n.loyalty = 20;
        const c = this.campCenter(); if (c) { n.x = c.x; n.y = c.y; }
        this.npcSpr.get(n.id)?.spr.destroy(); this.npcSpr.delete(n.id);
        this.hud.close();
        this.hud.toast(c ? `${n.name} rejoint ton camp ! Donne-lui une tâche dans « Survivants ».` : `${n.name} te suivra dès que tu auras construit un camp.`, 4500);
      } else {
        n.lastAsk = s.time;
        this.hud.toast(`${n.name} refuse pour l'instant.`); this.talk(n);
      }
    }
  }
  openNpcs() { this.hud.openNpcList(this.residents(), n => this.talk(n)); }
  private simulateCamp() {
    const s = this.s, H = Math.floor(s.time / 60);
    let k = 0;
    const before = new Set(s.npcs.map(n => n.id));
    while (s.lastHour < H && k++ < 240) {
      s.lastHour++;
      const fire = s.structures.some(x => x.type === 'foyer' && (x.fuelUntil || 0) > s.lastHour * 60);
      s.npcs = npcHour(s.npcs, s.lastHour % 24, s.structures, fire, { msg: m => this.hud.toast(m, 4500) });
    }
    if (s.lastHour < H) s.lastHour = H;
    for (const id of before) if (!s.npcs.some(n => n.id === id)) { s.gone.push(id); this.npcSpr.get(id)?.spr.destroy(); this.npcSpr.delete(id); }
  }
  private sheltered() { return this.s.structures.some(st => st.type === 'abri' && st.built && Math.hypot(st.x - this.player.x, st.y - this.player.y) < 26); }
  placeName() {
    const t = this.playerTile();
    for (const town of townsNear(t.x, t.y, this.s.seed)) {
      const d = Math.hypot(t.x - town.x, t.y - town.y);
      if (d < town.r + 40) this.seenTowns.add(town.id);
      if (d < town.r + 5) return `${town.name} · ville en ruines`;
    }
    return BIOME_FR[this.biomeAt(t.x, t.y)];
  }

  // ---------------- entrées ----------------
  private onTap(p: Phaser.Input.Pointer) {
    if (this.hud.modalOpen && this.hud.modalOpen !== 'dead') { this.hud.close(); return; }
    if (this.s.dead) return;
    if (this.placing) {
      this.moveGhost(p.worldX, p.worldY);
      if (!p.wasTouch && this.ghostOk) this.confirmPlace();
      return;
    }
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
    const st = this.s.structures.find(x => Math.abs(x.x - p.worldX) < STRUCTS[x.type].w / 2 + 2 && p.worldY < x.y + 2 && p.worldY > x.y - STRUCTS[x.type].h - 2);
    if (st) { this.hud.tooltip(this.structInfo(st), (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY); return; }
    const poi = this.poiAt(Math.floor(p.worldX / TILE), Math.floor(p.worldY / TILE));
    this.hud.tooltip(poi ? this.poiInfo(poi) : null, (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY);
  }
  private structInfo(st: Structure) {
    const d = STRUCTS[st.type], s = this.s;
    if (!st.built) return `<b>${d.name}</b><br>Chantier : ${Math.round(st.progress)} / ${d.minutes} min`;
    let extra = d.desc;
    if (st.type === 'foyer') extra = (st.fuelUntil || 0) > s.time ? `Allumé encore ${Math.round(((st.fuelUntil || 0) - s.time) / 60 * 10) / 10} h` : 'Éteint';
    if (d.cap) extra = `${Math.floor(st.stock || 0)} / ${d.cap} prêt(s) à récupérer`;
    if (st.type === 'coffre') extra = `${Object.values(st.store || {}).reduce((a, b) => a + (b || 0), 0)} objet(s)`;
    return `<b>${d.name}</b><br>${extra}`;
  }
  private poiInfo(p: Poi) {
    const done = this.s.searched.includes(p.id);
    const min = Math.round(SEARCH_MIN[p.type] * (has(this.s, 'lampe') ? 0.75 : 1));
    return `<b>${p.name}</b><br>${done ? '<span class="muted">Déjà fouillé</span>' : `Fouille ~${min} min`}${(p.type === 'house' || p.type === 'shop' || p.type === 'cabin') && darkness(this.s) > 0.6 && !has(this.s, 'lampe') ? '<br><span style="color:var(--red)">Trop sombre sans lampe</span>' : ''}`;
  }
  private onKey(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (this.placing) this.cancelPlace(); this.hud.close(); return; }
    if (k === 'i' || k === 'tab') { e.preventDefault(); this.hud.toggle('inv'); return; }
    if (k === 'c') { this.hud.toggle('craft'); return; }
    if (k === 'b') { this.hud.toggle('build'); return; }
    if (k === 'm') { this.hud.toggle('map'); return; }
    if (k === 'p') { this.hud.toggle('npcs'); return; }
    if (k === ' ') { e.preventDefault(); this.setSpeed(this.s.speed === 0 ? 1 : 0); return; }
    if (this.placing && k === 'enter') { this.confirmPlace(); return; }
    if (this.s.dead || this.task) return;
    if (k === 'f') { const a = this.actions().find(x => x.key === 'F' && !x.disabled); if (a) this.doAction(a.id); }
    if (k === 'e') { const a = this.actions().find(x => x.key === 'E'); if (a) this.doAction(a.id); }
    if (k === 'r') this.doAction('sleep');
    if (/^[1-6]$/.test(k)) { const id = this.hud.quickItems(this.s)[Number(k) - 1]; if (id) this.useItem(id); }
  }

  // ---------------- actions ----------------
  actions(): Action[] {
    const out: Action[] = [];
    if (this.placing) {
      return [{ id: 'place-confirm', label: `Construire ici : ${STRUCTS[this.placing].name}`, main: true, disabled: !this.ghostOk, key: 'Entrée' },
        { id: 'place-cancel', label: 'Annuler', key: 'Échap' }];
    }
    const t = this.playerTile(), b = this.biomeAt(t.x, t.y), s = this.s;
    const npc = this.nearNpc();
    if (npc) out.push({ id: 'talk', label: `Parler à ${npc.name}${npc.status === 'resident' ? '' : ' (survivant)'}`, key: 'F', main: true });
    const st = this.nearStruct();
    if (st) {
      const d = STRUCTS[st.type];
      if (!st.built) out.push({ id: 'site', label: `Construire : ${d.name} (${Math.round(d.minutes - st.progress)} min)`, key: 'F', main: true });
      else if (st.type === 'coffre') out.push({ id: 'chest', label: 'Ouvrir le coffre', key: 'F', main: true });
      else if (st.type === 'foyer') {
        const lit = (st.fuelUntil || 0) > s.time;
        out.push(lit ? { id: 'fuel', label: 'Ajouter du bois (+3 h)', key: 'F', main: true, disabled: !has(s, 'bois') }
          : { id: 'fuel', label: 'Allumer le foyer (1 bois, 1 allumette)', key: 'F', main: true, disabled: !has(s, 'bois') || !has(s, 'allumettes') });
      } else if (d.cap) {
        const n = Math.floor(st.stock || 0);
        out.push({ id: 'collect', label: st.type === 'potager' ? `Récolter (${n} baies)` : `Récupérer l'eau (${n})`, key: 'F', main: n > 0, disabled: n < 1 });
      }
    }
    const poi = st ? null : this.poiAt(t.x, t.y, 1);
    if (poi) {
      const done = this.s.searched.includes(poi.id);
      out.push({ id: 'search', label: done ? `${poi.name} (fouillé)` : `Fouiller : ${poi.name}`, key: 'F', main: !done, disabled: done });
    }
    if (b === 'forest' || b === 'pine' || b === 'toxic' || (b === 'snow' && !poi)) out.push({ id: 'wood', label: 'Ramasser du bois', key: 'E' });
    else if (b === 'rock' || b === 'sand' || b === 'dry') out.push({ id: 'stone', label: 'Ramasser des pierres', key: 'E' });
    if (b === 'forest' || b === 'grass' || b === 'swamp') out.push({ id: 'berries', label: 'Chercher des baies' });
    if (this.nearWater()) out.push({ id: 'water', label: 'Puiser de l\'eau' });
    out.push({ id: 'sleep', label: this.sheltered() ? 'Dormir dans l\'abri' : this.nearFire() ? 'Dormir près du feu' : 'Dormir', key: 'R' });
    return out;
  }
  private refreshActions() { this.hud.setActions(this.actions()); }
  private startTask(t: Task) { this.path = []; this.task = t; this.hud.tooltip(null); }
  doAction(id: string) {
    if (this.s.dead || this.task) return;
    const s = this.s, t = this.playerTile();
    const rng = new RNG((Math.random() * 1e9) | 0);
    if (id === 'place-confirm') { this.confirmPlace(); return; }
    if (id === 'place-cancel') { this.cancelPlace(); return; }
    const near = this.nearStruct();
    if (id === 'site' && near && !near.built) {
      const d = STRUCTS[near.type];
      this.startTask({ label: `Chantier : ${d.name}`, total: d.minutes - near.progress, done: 0, speed: 30, onDone: () => {
        near.built = true; near.progress = d.minutes; this.syncStructures(); this.hud.toast(`${d.name} terminé !`);
      } });
      const tk = this.task!; const base = near.progress;
      const prev = tk.onDone; tk.onDone = prev;
      (tk as any).onTick = (done: number) => { near.progress = Math.min(d.minutes, base + done); };
      return;
    }
    if (id === 'chest' && near) { this.hud.openChest(near); return; }
    if (id === 'talk') { const n = this.nearNpc(); if (n) this.talk(n); return; }
    if (id === 'fuel' && near) {
      const lit = (near.fuelUntil || 0) > s.time;
      if (!take(s, 'bois')) return;
      if (!lit) { if (!take(s, 'allumettes')) { add(s, 'bois'); return; } near.fuelUntil = s.time; }
      near.fuelUntil = Math.max(near.fuelUntil || 0, s.time) + 180;
      this.syncStructures(); this.hud.toast(lit ? 'Bois ajouté (+3 h)' : 'Foyer allumé (3 h)'); this.refreshActions(); return;
    }
    if (id === 'collect' && near && near.built) {
      const d = STRUCTS[near.type], n = Math.floor(near.stock || 0);
      if (n < 1 || !d.product) return;
      near.stock = (near.stock || 0) - n; add(s, d.product, n);
      this.syncStructures(); this.hud.toast(`+${n} ${ITEMS[d.product].name}`); this.refreshActions(); return;
    }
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
        const hid = `h:${poi.id}`;
        if (poi.type !== 'car' && poi.type !== 'crate' && hashStr(hid + s.seed) % 100 < 10 && !s.gone.includes(hid) && !s.npcs.some(n => n.id === hid)) {
          const n = makeNpc(hid, this.player.x + 14, this.player.y + 4);
          this.wild.set(hid, n);
          setTimeout(() => this.hud.toast(`Quelqu'un se cachait ici : ${n.name}. Parle-lui.`, 4500), 1500);
        }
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
      this.startTask({ label: this.sheltered() ? 'Sommeil dans l\'abri…' : this.nearFire() ? 'Sommeil près du feu…' : 'Sommeil…', total: 8 * 60, done: 0, speed: 240, sleeping: true, onDone: () => this.hud.toast(`Réveil · énergie ${Math.round(s.stats.energy)} %`) });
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
  // ---------------- construction ----------------
  canBuild(t: StructType): { ok: boolean; why?: string } {
    for (const [id, n] of Object.entries(STRUCTS[t].cost)) if (!has(this.s, id as ItemId, n!)) return { ok: false, why: `Il manque : ${ITEMS[id as ItemId].name} ×${n}` };
    return { ok: true };
  }
  build(t: StructType) {
    if (!this.canBuild(t).ok || this.task) return;
    this.placing = t;
    const key = `ghost:${t}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, structCanvas(t, { built: true, lit: false, stock: 0 }));
    this.ghost?.destroy();
    this.ghost = this.add.image(this.player.x + 30, this.player.y, key).setOrigin(0.5, 1).setAlpha(0.7).setDepth(1003);
    this.moveGhost(this.player.x + 30, this.player.y);
    this.hud.toast('Touche ou clique l\'endroit où construire', 3000);
    this.refreshActions();
  }
  private moveGhost(x: number, y: number) {
    if (!this.ghost || !this.placing) return;
    const d = STRUCTS[this.placing];
    x = Math.round(x); y = Math.round(y + d.h / 2);
    this.ghost.setPosition(x, y);
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 2) / TILE);
    const b = this.biomeAt(tx, ty);
    const ok = b !== 'deep' && b !== 'shallow' && b !== 'ash' && !this.poiAt(tx, ty, 0)
      && !this.s.structures.some(st => Math.abs(st.x - x) < (STRUCTS[st.type].w + d.w) / 2 + 2 && Math.abs(st.y - y) < (STRUCTS[st.type].h + d.h) / 2 + 2)
      && Math.hypot(x - this.player.x, y - this.player.y) < 260;
    this.ghostOk = ok;
    this.ghost.setTint(ok ? 0xb0ffb0 : 0xff7070);
    this.refreshActions();
  }
  private confirmPlace() {
    if (!this.placing || !this.ghost || !this.ghostOk) return;
    const t = this.placing, d = STRUCTS[t];
    if (!this.canBuild(t).ok) { this.cancelPlace(); return; }
    for (const [id, n] of Object.entries(d.cost)) take(this.s, id as ItemId, n!);
    const st: Structure = { id: `s${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, type: t, x: this.ghost.x, y: this.ghost.y, built: false, progress: 0 };
    if (t === 'coffre') st.store = {};
    this.s.structures.push(st);
    this.cancelPlace();
    this.syncStructures();
    this.goTo(Math.floor(st.x / TILE), Math.floor((st.y + 6) / TILE));
    this.hud.toast(`Chantier posé : ${d.name}. Approche-toi et lance la construction.`, 3500);
  }
  private cancelPlace() { this.placing = null; this.ghost?.destroy(); this.ghost = null; this.refreshActions(); }
  chestMove(st: Structure, id: ItemId, toChest: boolean, all: boolean) {
    st.store = st.store || {};
    const from = toChest ? this.s.inv : st.store, to = toChest ? st.store : this.s.inv;
    const n = all ? (from[id] || 0) : 1;
    if ((from[id] || 0) < n || n <= 0) return;
    from[id] = (from[id] || 0) - n; if (!from[id]) delete from[id];
    to[id] = (to[id] || 0) + n;
    this.syncStructures();
  }
  setSpeed(n: number) { this.s.speed = n; this.hud.update(this.s, this.placeName()); }
  private syncStructures() {
    const s = this.s, seen = new Set<string>();
    for (const st of s.structures) {
      seen.add(st.id);
      const lit = st.type === 'foyer' && (st.fuelUntil || 0) > s.time;
      const stock = Math.floor(st.stock || 0);
      const key = `st:${st.type}:${st.built ? 1 : 0}:${lit ? 1 : 0}:${STRUCTS[st.type].cap ? stock : 0}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, structCanvas(st.type, { built: st.built, lit, stock }));
      let e = this.structImgs.get(st.id);
      if (!e) { e = { img: this.add.image(st.x, st.y, key).setOrigin(0.5, 1), key }; this.structImgs.set(st.id, e); }
      if (e.key !== key) { e.img.setTexture(key); e.key = key; }
      e.img.setPosition(st.x, st.y + 2).setDepth(10 + st.y / 10000);
      if (lit && !e.glow) e.glow = this.add.image(st.x, st.y - 6, 'glow').setDepth(1001).setBlendMode(Phaser.BlendModes.ADD);
      if (!lit && e.glow) { e.glow.destroy(); e.glow = undefined; }
    }
    for (const [id, e] of this.structImgs) if (!seen.has(id)) { e.img.destroy(); e.glow?.destroy(); this.structImgs.delete(id); }
  }
  drawWorldMap(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const t = this.playerTile();
    const img = ctx.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const tx = t.x - (W >> 1) + i, ty = t.y - (H >> 1) + j;
      const cx = Math.floor(tx / CHUNK), cy = Math.floor(ty / CHUNK);
      const m = this.biomeMaps.get(cx + ',' + cy), k = (j * W + i) * 4;
      if (!m) { img.data[k] = 10; img.data[k + 1] = 11; img.data[k + 2] = 14; img.data[k + 3] = 255; continue; }
      const hx = MINI[BIOME_LIST[m[(ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK)]]];
      img.data[k] = parseInt(hx.slice(1, 3), 16); img.data[k + 1] = parseInt(hx.slice(3, 5), 16); img.data[k + 2] = parseInt(hx.slice(5, 7), 16); img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    for (const p of this.pois.values()) {
      const x = p.x - t.x + (W >> 1), y = p.y - t.y + (H >> 1);
      ctx.fillStyle = this.s.searched.includes(p.id) ? '#5a5650' : (p.type === 'car' ? '#7a8a9a' : '#b89a6a');
      ctx.fillRect(x, y, Math.max(1, p.w), Math.max(1, p.h));
    }
    for (const st of this.s.structures) { ctx.fillStyle = '#e2a852'; ctx.fillRect(Math.floor(st.x / TILE) - t.x + (W >> 1) - 1, Math.floor(st.y / TILE) - t.y + (H >> 1) - 1, 3, 3); }
    ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    for (const town of townsNear(t.x, t.y, this.s.seed).concat(townsNear(t.x + 120, t.y, this.s.seed), townsNear(t.x - 120, t.y, this.s.seed))) {
      if (!this.seenTowns.has(town.id)) continue;
      const x = town.x - t.x + (W >> 1), y = town.y - t.y + (H >> 1) - town.r - 3;
      ctx.fillStyle = '#000'; ctx.fillText(town.name, x + 1, y + 1); ctx.fillStyle = '#e8dcc0'; ctx.fillText(town.name, x, y);
    }
    ctx.fillStyle = '#e2a852'; ctx.beginPath(); ctx.arc(W >> 1, H >> 1, 3, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.stroke();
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
    const rdt = Math.min(0.1, delta / 1000), s = this.s;
    const dt = rdt * s.speed;
    const t0 = s.time;
    if (!s.dead) {
      const t = this.playerTile(), b = this.biomeAt(t.x, t.y);
      const rain = raining(s), shelter = this.sheltered();
      const cold = !shelter && (darkness(s) > 0.5 || b === 'snow' || rain);
      if (this.task) {
        const adv = dt * this.task.speed;
        tickNeeds(s, adv, { sleeping: this.task.sleeping, nearFire: this.nearFire() || (this.task.sleeping && shelter), cold });
        this.task.done += adv;
        (this.task as any).onTick?.(this.task.done);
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
      if (s.time > t0) tickStructures(s.structures, s.time - t0, rain);
      if (Math.floor(s.time / 60) > s.lastHour) { this.simulateCamp(); this.syncStructures(); }
      if (s.stats.health <= 0) { s.dead = true; this.task = null; this.path = []; this.hud.progress(null); this.hud.showDeath(s); saveLocal(s); }
    }
    this.player.setDepth(10 + this.player.y / 10000);
    this.updateNpcs(dt);
    this.runFallback();
    this.streamChunks();
    this.drawLight();
    this.drawRain(rdt);
    this.uiTimer += rdt; this.miniTimer += rdt; this.saveTimer += rdt;
    if (this.uiTimer > 0.15) {
      this.uiTimer = 0; this.hud.update(s, this.placeName());
      if (!this.task) this.refreshActions();
      if (s.camps.some(c => c.until <= s.time)) this.syncFires();
      this.syncStructures();
      if (this.hud.modalOpen === 'chest') { /* coffre ouvert : rien à rafraîchir automatiquement */ }
    }
    if (this.miniTimer > 1) { this.miniTimer = 0; this.drawMinimap(); }
    if (this.saveTimer > 15) { this.saveTimer = 0; if (!s.dead) saveLocal(s); }
  }

  private drawLight() {
    const v = this.cameras.main.worldView, s = this.s, d = darkness(s), rt = this.light;
    rt.setPosition(Math.floor(v.x) - 4, Math.floor(v.y) - 4);
    rt.clear();
    const flick = 1 + Math.sin(this.time.now / 90) * 0.04 + Math.sin(this.time.now / 37) * 0.03;
    for (const f of this.fires.values()) f.glow.setAlpha(0.2 + 0.3 * d).setScale(1.4 * flick);
    for (const e of this.structImgs.values()) e.glow?.setAlpha(0.2 + 0.3 * d).setScale(1.3 * flick);
    const rain = raining(s);
    if (d <= 0.01 && !rain) return;
    rt.fill(0x05080f, Math.min(0.9, 0.86 * d + (rain ? 0.22 : 0)));
    const lamp = has(s, 'lampe');
    const lights: [number, number, number][] = [[this.player.x, this.player.y - 8, lamp ? 95 : 42]];
    for (const c of s.camps) if (c.until > s.time) lights.push([c.x, c.y, 120 * flick]);
    for (const st of s.structures) if (st.type === 'foyer' && st.built && (st.fuelUntil || 0) > s.time) lights.push([st.x, st.y - 6, 130 * flick]);
    for (const [x, y, r] of lights) {
      this.lightImg.setScale(r / 64);
      rt.erase(this.lightImg, x - rt.x, y - rt.y);
    }
  }

  private drawRain(rdt: number) {
    const g = this.rainGfx;
    g.clear();
    if (!raining(this.s)) return;
    const v = this.cameras.main.worldView, now = this.time.now / 1000;
    g.lineStyle(1, 0x9ab4c8, 0.35);
    const n = Math.floor(v.width * v.height / 900);
    for (let k = 0; k < n; k++) {
      const sx = (k * 97.13) % 1, sy = (k * 57.71) % 1;
      const x = v.x + ((sx * v.width + now * 40) % v.width), y = v.y + ((sy * v.height + now * 260 * (0.8 + (k % 5) * 0.08)) % v.height);
      g.lineBetween(x, y, x - 2, y + 6);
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
      for (const n of this.allNpcs()) {
        const x = Math.floor(n.x / TILE) - t.x + half, y = Math.floor(n.y / TILE) - t.y + half;
        if (x >= 0 && y >= 0 && x < W && y < W) { ctx.fillStyle = n.status === 'resident' ? '#8ab060' : '#f0e8d0'; ctx.fillRect(x, y, 2, 2); }
      }
      ctx.fillStyle = '#e2a852'; ctx.fillRect(half - 1, half - 1, 3, 3);
    });
  }
}
