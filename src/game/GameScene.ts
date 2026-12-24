import Phaser from 'phaser';
import {
  arrowSprite, B_FOOT, B_H, badgeSprite, buildingSprite, CAMP_OX, CAMP_W, CAMP_OY, CERCLE_OX, CERCLE_OY, cercleSprite, Folk, itemMini,
  arbreSprite, calculateurSprite, arcologieSprite, ascenseurSprite, terraSiteSprite, dysonSprite, outpostSprite, setTheme, forgetempsSprite, nouveaufeuSprite, porteSprite, starshipSprite, rocketSprite, shuttleSprite, stackSprite, droneSprite, progMark, beamSprite, citySprite, coeurSprite, dragonSprite, golemSprite, runeMark, grandeForgeSprite, rempartsSprite, eboulisSprite, caravanSprite, truckSprite, planeSprite, modernSprite, raffgeanteSprite, teslaSprite, balloonSprite, houseSprite, bigSprite, shapeSprite, canalSprite, aqueducSiteSprite, axleSprite, cathedraleSprite, observatoireSprite, gareSprite, pipeSprite, railSprite, railCarSprite, terraSprite, nodeSprite, paintGround, pathSprite, personSprite, ruinSprite, scaffoldSprite,
} from './art';
import { BUILDINGS, canRise, PLACES, BuildingId, footprint, ITEM_ORDER, ITEMS, ItemId, PlaceId, PROJECTS, RESERVE_CAP, TechId } from './data';
import { groundSig, fetchChunk, getChunk, putChunk, setGroundSig } from './groundCache';
import { setFire, sfx, sfxRain, startAmbience } from './sfx';
import { setMood, setWorldMood, startMusic } from './music';
import { Light, NightLayer, nightAt } from './night';
import { FloraLayer } from './floraLayer';
import { conduitSprite, ouvrageSprite } from './art18';
import type { Nest } from './flora';
import { LeyLayer } from './leyLayer';
import { Life, lifeOn, rainAt } from './life';
import { RUNES, RUNE_IDS } from './arcane';
import { Building, Dir, DX, DY, Job, PlanItem, Sim, floors, Cfg, cfgOf, haulOf, G_GALERIE, G_REMBLAI } from './sim';
import { PERILS } from './worlds';
import { BIOME_ORDER, BiomeId, FlatGrid, H, isMountain, isWater, nodeAt, richAt, TILE, W, World } from './world';
import type { ChunkSrc } from './procgen';
import { drawFog as drawFogTo, FogCache } from './fogDraw';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const FOG_SCALE = 2;
const hash01 = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** Bâtiments qui ont une sortie orientée (flèche). */
const HAS_DIR = (k: string) => k === 'extractor' || k === 'machine' || k === 'store' || k === 'unloader' || k === 'bridge' || k === 'station' || k === 'reactor' || k === 'portal';
const CH = 32;   // tuiles par morceau de sol
const TCH = 16;  // tuiles par morceau d'arbres (affichés seulement près de la caméra)
export type Mode = { kind: 'harvest' } | { kind: 'build'; type: BuildingId } | { kind: 'remove' } | { kind: 'rotate' } | { kind: 'move'; id: number } | { kind: 'copy' } | { kind: 'paste' };

/** Ce que la scène demande à l'interface. */
export interface SceneHost {
  /** Fait avancer tous les mondes. */
  play(dt: number): void;
  select(b: Building | null): void;
  toast(msg: string): void;
  changed(): void;
  removeSel(n: number): void;
  plan(n: number): void;
  found(id: PlaceId): void;
  col(id: BiomeId): void;
  nest(n: Nest): void;
  chapter(lv: number): void;
  region(id: BiomeId): void;
  restored(id: PlaceId): void;
  tech(id: TechId): void;
  pick(): void;
}
type BImg = { img: Phaser.GameObjects.Image; key: string; on?: boolean; f?: number; filt?: Phaser.GameObjects.Image; ffi?: Phaser.GameObjects.Image[]; arrow?: Phaser.GameObjects.Image; scaf?: Phaser.GameObjects.Image; badge?: Phaser.GameObjects.Image; had?: boolean };
type Walker = { img: Phaser.GameObjects.Image; x: number; y: number; tx: number; ty: number; wait: number; kind: Folk; v: number; home?: number }; // home : la maison autour de laquelle il se promène (-1 : en réserve)

export class GameScene extends Phaser.Scene {
  sim!: Sim; world!: World; host!: SceneHost;
  mode: Mode = { kind: 'harvest' };
  dir: Dir = 0;
  private bImgs = new Map<number, BImg>();
  private trees = new Map<number, Phaser.GameObjects.Image>();
  private treePool: Phaser.GameObjects.Image[] = [];
  private treeChunks = new Set<number>();
  private itemPool: Phaser.GameObjects.Image[] = [];
  private unitPool: Phaser.GameObjects.Image[] = [];
  private walkers: Walker[] = [];
  private ghost!: Phaser.GameObjects.Image;
  private ghostArrow!: Phaser.GameObjects.Image;
  private selected: Building | null = null;
  private selG!: Phaser.GameObjects.Graphics;
  private jobG!: Phaser.GameObjects.Graphics;
  private flame: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private grid!: Phaser.GameObjects.TileSprite;
  private fog!: Phaser.GameObjects.Image;
  private fogCanvas!: HTMLCanvasElement;
  private fogDirty = true;
  private fogAt = -1e9;
  private pathShape = new Map<number, 's' | 'l' | 'r'>();
  private pathFrame = 0;
  private texts: Phaser.GameObjects.Text[] = [];
  /** Démolition par zone : ce qui est sélectionné, en attente de validation. */
  remSel = { b: new Set<number>(), t: new Set<number>() };
  private remRect: { x0: number; y0: number; x1: number; y1: number } | null = null;

  constructor() { super('game'); }
  private ready?: () => void;
  init(d: { sim: Sim; world: World; host: SceneHost; ready?: () => void }) { this.sim = d.sim; this.world = d.world; this.host = d.host; this.ready = d.ready; }

  /** Crée une texture à la première demande (rien n'est fabriqué d'avance : démarrage rapide). */
  private tex(key: string, make: () => HTMLCanvasElement) { if (!this.textures.exists(key)) this.textures.addCanvas(key, make()); return key; }

  create() {
    const w = this.world, sim = this.sim;
    setTheme(w.planet, this.sim.olv); this.cameras.main.setBackgroundColor(w.planet ? { orbite: '#070812', cendre: '#2a1c1a', givre: '#8ea6bc', foudre: '#0e0e22', verdance: '#1e4a3a', selve: '#2a3416' }[w.planet] : '#2e3a22');
    this.setupGround();
    this.textures.addCanvas('arrow', arrowSprite());
    for (const it of ITEM_ORDER) this.textures.addCanvas(`i:${it}`, itemMini(it));
    for (const k of ['full', 'need', 'cut', 'del'] as const) this.textures.addCanvas(`badge:${k}`, badgeSprite(k));
    this.textures.addCanvas('scaf', scaffoldSprite());
    // lieux des anciens
    // arbres abattus et chantiers terminés
    sim.onFell = (x, y) => {
      const img = this.trees.get(y * W + x); this.trees.delete(y * W + x);
      if (img) this.tweens.add({ targets: img, angle: 80, alpha: 0, duration: 450, ease: 'Quad.in', onComplete: () => { img.setVisible(false).setAngle(0).setAlpha(1).clearTint(); this.treePool.push(img); } });
      if (this.near(x, y)) { sfx.chop(); this.floatText(x * TILE + 8, y * TILE - 4, '+3', '#f0e0b0', 'bois'); }
    };
    sim.onBuilt = (b, k) => {
      this.syncBuildings();
      if (k !== 'del' && this.near(b.x, b.y)) { sfx.built(); this.dust.setParticleTint(0xc8b48a); this.dust.explode(8, b.x * TILE + 8, b.y * TILE + 14); }
      this.host.changed();
    };
    sim.onStrike = (x, y, rod) => this.strike(x, y, rod);
    sim.onReveal = () => { this.fogDirty = true; };
    // terrassement achevé : la case change de sol (on repeint son morceau, et ses voisins si elle est au bord)
    sim.onTerra = (x, y) => {
      for (const o of this.workers) o.w.postMessage({ setGround: [y * W + x, this.world.ground.get(y * W + x)] });
      const cs = new Set<number>(); for (const [dx, dy] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [-3, -3], [3, 3], [-3, 3], [3, -3]]) { const cx = Math.floor((x + dx) / CH), cy = Math.floor((y + dy) / CH); if (cx >= 0 && cy >= 0) cs.add(cy * 4096 + cx); }
      // on repeint une seule fois par morceau, même si plusieurs cases changent d'un coup
      const first = !this.terraPending.size; for (const k of cs) this.terraPending.add(k);
      if (first) this.time.delayedCall(0, () => {
        for (const k of this.terraPending) { const cx = k % 4096, cy = Math.floor(k / 4096); if (!this.chunks.has(k)) continue; const im = this.paintLocal(cx, cy); this.addChunk(cx, cy, im, true); putChunk(this.world.seed, cx, cy, im); }
        this.terraPending.clear();
      });
      if (this.near(x, y)) { this.dust.setParticleTint(0x9a8e7a); this.dust.explode(14, x * TILE + 8, y * TILE + 8); sfx.built(); }
      this.fogDirty = true;
    };
    sim.onFound = id => { sfx.discover(); this.syncBuildings(); this.host.found(id); };
    sim.onRestored = id => { sfx.stage(); this.syncBuildings(); this.host.restored(id); };
    sim.onPop = k => {
      const c = sim.camp;
      if (k === 'naissance') { if (this.time.now - this.bornAt < 1600) return; this.bornAt = this.time.now; sfx.deliver(); this.floatText(c.x * TILE + 24, c.y * TILE - 6, '+1 villageois', '#a8e890'); }
      else if (k === 'mort') { sfx.deny(); this.floatText(c.x * TILE + 24, c.y * TILE - 6, 'Un villageois est mort de faim', '#f08070'); this.host.toast('Famine : un villageois est mort. Il faut des baies au camp !'); }
      this.host.changed();
    };
    sim.onTech = id => { sfx.upgrade(); this.host.tech(id); this.host.changed(); };
    // grille de construction (visible seulement en construction)
    { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')!; g.fillStyle = 'rgba(255,240,200,0.10)'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); this.textures.addCanvas('grid', c); }
    // quadrillage de construction : un carré de 160 × 160 cases qui suit la vue (la carte peut être immense)
    this.grid = this.add.tileSprite(0, 0, 160 * TILE, 160 * TILE, 'grid').setOrigin(0).setDepth(1).setVisible(false);
    this.textures.addCanvas('dot', (() => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); return c; })());
    this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 8, max: 26 }, angle: { min: 200, max: 340 }, lifespan: 500, gravityY: 40, scale: { start: 1, end: 0.3 }, alpha: { start: 0.9, end: 0 }, emitting: false }).setDepth(30);
    this.selG = this.add.graphics().setDepth(1400);
    this.jobG = this.add.graphics().setDepth(1300);
    this.ghost = this.add.image(0, 0, 'arrow').setAlpha(0.65).setDepth(1350).setVisible(false);
    this.ghostArrow = this.add.image(0, 0, 'arrow').setDepth(1351).setVisible(false);
    this.syncBuildings();
    this.syncGates();
    sim.onChapter = lv => { sfx.stage(); setTheme(this.world.planet, lv); this.refreshGround(); this.syncBuildings(); const o = sim.ouvrage(); if (o) { this.dust.setParticleTint(0xffe8a0); this.dust.explode(40, (o.x + 2.5) * TILE, (o.y + 2) * TILE); } this.cameras.main.flash(700, 255, 244, 210); this.host.chapter(lv); };
    sim.onReveal2 = () => { this.refreshGround(); this.host.toast('De nouveaux gisements apparaissent sur la carte !'); };
    sim.onForest = () => { this.treeChunks.clear(); for (const [k, img] of this.trees) { img.setVisible(false).clearTint(); this.treePool.push(img); this.trees.delete(k); } this.streamTrees(true); };
    sim.onPortal = (a, b) => { for (const p of [a, b]) if (this.near(p.x, p.y) && Math.random() < 0.3) { this.dust.setParticleTint(p === a ? 0x80e0ff : 0xc0a0ff); this.dust.explode(2, p.x * TILE + 8, p.y * TILE - 2); } };
    sim.onScram = b => { if (this.time.now - this.scramAt < 90000) return; this.scramAt = this.time.now; sfx.deny(); this.host.toast('Un réacteur a surchauffé : arrêt d\'urgence ! Baisse sa puissance, ou colle-lui une tour de refroidissement de plus.'); if (this.near(b.x, b.y)) this.floatText(b.x * TILE + 24, b.y * TILE, 'Arrêt d\'urgence', '#ff9080'); };
    if (this.plan.length) this.time.delayedCall(50, () => { this.drawPlan(); this.host.plan(this.plan.length); });
    // feu sacré
    this.textures.addCanvas('spark', (() => { const c = document.createElement('canvas'); c.width = c.height = 3; const g = c.getContext('2d')!; g.fillStyle = '#ffd070'; g.fillRect(0, 0, 3, 3); return c; })());
    const cp = sim.camp;
    this.flame = this.add.particles(cp.x * TILE - CAMP_OX + 36, cp.y * TILE - CAMP_OY + 44, 'spark', { speedY: { min: -26, max: -12 }, speedX: { min: -6, max: 6 }, lifespan: 900, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 120, tint: [0xffd070, 0xf08030, 0xffffff] }).setDepth(20);
    // villageois qui vivent autour du camp
    for (let k = 0; k < 4; k++) this.walkers.push(this.newWalker(k % 2 ? 'villageoise' : 'villageois', k));
    // brouillard : une petite image (1 pixel par tuile) étirée et lissée
    // (monde infini : le brouillard ne couvre qu'une fenêtre de 384 × 384 cases autour de la vue, qui suit la caméra)
    this.FW = Math.min(W, 384);
    this.fogCanvas = document.createElement('canvas'); this.fogCanvas.width = this.FW * FOG_SCALE; this.fogCanvas.height = this.FW * FOG_SCALE;
    this.textures.addCanvas('fog', this.fogCanvas); this.textures.get('fog').setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.fog = this.add.image(0, 0, 'fog').setOrigin(0).setScale(TILE / FOG_SCALE).setDepth(1500);
    // caméra
    const cam = this.cameras.main;
    cam.setBounds(-TILE * 8, -TILE * 8, (W + 16) * TILE, (H + 16) * TILE); cam.setRoundPixels(true);
    cam.centerOn(cp.x * TILE + 24, cp.y * TILE + 24);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());
    this.setupInput();
    this.streamGround(true);
    this.streamTrees(true);
    this.ready?.();
  }
  private near(x: number, y: number) { const v = this.cameras.main.worldView; return x * TILE > v.x - 64 && x * TILE < v.right + 64 && y * TILE > v.y - 64 && y * TILE < v.bottom + 64; }

  // ------------------------------------------------------------------------------------------ sol
  /** Fils de peinture du sol : autant que l'appareil a de cœurs libres (1 à 3) ; aucun = peinture sur place. */
  private workers: { w: Worker; busy: boolean }[] = [];
  /** Morceaux de sol affichés (clé cy·4096+cx), avec la « génération » du dessin (elle change quand des gisements apparaissent). */
  private chunks = new Map<number, { img: Phaser.GameObjects.Image; key: string; gen: number }>();
  private chunkWait = new Set<number>();   // en cours de lecture dans le cache ou de peinture
  private paintQ: number[] = [];
  private groundGen = 0;
  private lastGround = 0;
  /**
   * Sol en morceaux de 32 × 32 tuiles (texture de 513 px : bord recopié, pas de ligne entre les morceaux).
   * La carte est grande : seuls les morceaux près de la caméra, et déjà en partie découverts, existent.
   * 1) déjà peints lors d'une partie précédente : relus dans le cache de l'appareil ;
   * 2) sinon, peints en tâche de fond (Worker), les plus proches d'abord ; ceux visibles au lancement, tout de suite.
   * Les morceaux loin de la caméra sont oubliés (la mémoire du téléphone ne suffirait pas pour toute la carte).
   */
  private setupGround() {
    const cores = navigator.hardwareConcurrency || 2, n = Math.max(1, Math.min(3, cores - 2));
    const w = this.world, raw = (g: unknown) => (g as FlatGrid).a;
    const world = w.infinite ? { infinite: true, planet: w.planet, gen: w.gen, seed: w.seed, hidden: w.hidden } : { seed: w.seed, kind: w.kind, ground: raw(w.ground), node: raw(w.node), rich: raw(w.rich), camp: w.camp, places: w.places, hidden: w.hidden };
    for (let k = 0; k < n; k++) try {
      const wk = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' }), slot = { w: wk, busy: false };
      wk.postMessage({ size: W, world, bloom: this.sim.olv });
      wk.onmessage = (e: MessageEvent) => {
        const { cx, cy, size, buf, gen } = e.data, im = new ImageData(new Uint8ClampedArray(buf), size, size);
        slot.busy = false; this.chunkWait.delete(cy * 4096 + cx);
        if (gen === this.groundGen) { this.addChunk(cx, cy, im, true); putChunk(this.world.seed, cx, cy, im); }
        this.nextChunk();
      };
      wk.onerror = () => { wk.terminate(); this.workers = this.workers.filter(o => o !== slot); }; // repli : peinture image par image
      this.workers.push(slot);
    } catch { break; }
  }
  /** Morceaux voulus autour de la caméra (vue + marge), seulement s'ils ont une case découverte. */
  private chunkSeen(cx: number, cy: number) {
    for (let y = cy * CH; y < (cy + 1) * CH; y += 2) for (let x = cx * CH; x < (cx + 1) * CH; x += 2) if (this.sim.isSeen(x, y)) return true;
    return false;
  }
  streamGround(first = false) {
    const now = this.time.now; if (!first && now - this.lastGround < 250) return; this.lastGround = now;
    const cam = this.cameras.main, v = cam.worldView, P = CH * TILE, NC = Math.ceil(W / CH);
    // au premier affichage, la vue n'est pas encore calculée : on part de la taille de l'écran
    const vw = first ? window.innerWidth / cam.zoom : v.width, vh = first ? window.innerHeight / cam.zoom : v.height;
    const mx = first ? cam.midPoint.x : v.centerX, my = first ? cam.midPoint.y : v.centerY;
    const ccx = mx / P, ccy = my / P;
    const x0 = Math.max(0, Math.floor((mx - vw / 2) / P - 0.5)), x1 = Math.min(NC - 1, Math.floor((mx + vw / 2) / P + 0.5));
    const y0 = Math.max(0, Math.floor((my - vh / 2) / P - 0.5)), y1 = Math.min(NC - 1, Math.floor((my + vh / 2) / P + 0.5));
    const want: number[] = [];
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const k = cy * 4096 + cx, c = this.chunks.get(k);
      if ((c && c.gen === this.groundGen) || this.chunkWait.has(k) || !this.chunkSeen(cx, cy)) continue;
      const cached = getChunk(this.world.seed, cx, cy);
      if (cached) { this.addChunk(cx, cy, cached, false); continue; }
      const inView = (cx + 1) * P > mx - vw / 2 && cx * P < mx + vw / 2 && (cy + 1) * P > my - vh / 2 && cy * P < my + vh / 2;
      if (first && inView) { const im = this.paintLocal(cx, cy); this.addChunk(cx, cy, im, false); putChunk(this.world.seed, cx, cy, im); continue; }
      want.push(k);
    }
    // lecture du cache, puis peinture si absent
    for (const k of want) {
      this.chunkWait.add(k); const cx = k % 4096, cy = Math.floor(k / 4096), gen = this.groundGen;
      fetchChunk(this.world.seed, cx, cy).then(bmp => {
        if (gen !== this.groundGen) { this.chunkWait.delete(k); return; }
        if (bmp) { this.chunkWait.delete(k); this.addChunk(cx, cy, bmp, true); return; }
        this.paintQ.push(k); this.nextChunk();
      });
    }
    // on oublie ce qui est loin (3 morceaux au-delà de la vue)
    for (const [k, c] of this.chunks) {
      const cx = k % 4096, cy = Math.floor(k / 4096);
      if (cx < x0 - 3 || cx > x1 + 3 || cy < y0 - 3 || cy > y1 + 3) { c.img.destroy(); this.textures.remove(c.key); this.chunks.delete(k); }
    }
    // la file de peinture : les plus proches de la caméra d'abord, et seulement ce qui est encore utile
    this.paintQ = this.paintQ.filter(k => { const cx = k % 4096, cy = Math.floor(k / 4096), keep = cx >= x0 - 1 && cx <= x1 + 1 && cy >= y0 - 1 && cy <= y1 + 1; if (!keep) this.chunkWait.delete(k); return keep; });
    const d = (k: number) => Math.hypot(k % 4096 + 0.5 - ccx, Math.floor(k / 4096) + 0.5 - ccy);
    this.paintQ.sort((p, q) => d(q) - d(p)); // le plus proche en dernier (pop)
  }
  /** Des gisements cachés viennent d'apparaître : le sol est repeint (l'ancien reste affiché en attendant). */
  refreshGround() {
    this.groundGen++; setGroundSig(groundSig(this.sim));
    for (const o of this.workers) { o.w.postMessage({ hidden: this.world.hidden }); o.w.postMessage({ bloom: this.sim.olv }); }
    for (const k of [...this.chunkWait]) this.chunkWait.delete(k);
    this.paintQ = []; this.streamGround(false); this.lastGround = 0;
  }
  private paintLocal(cx: number, cy: number) {
    const w = this.world;
    return paintGround((x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 7 : w.ground.get(y * W + x), cx * CH, cy * CH, CH, w.seed, (x, y) => nodeAt(w, x, y), (x, y) => richAt(w, x, y));
  }
  private nextChunk() {
    for (const o of this.workers) {
      if (o.busy) continue;
      const k = this.paintQ.pop(); if (k === undefined) return;
      o.busy = true;
      const cx = k % 4096, cy = Math.floor(k / 4096), src = (this.world as { src?: ChunkSrc }).src;
      o.w.postMessage({ chunk: [cx, cy, CH], gen: this.groundGen, mods: src ? src.modsAround(cx >> 1, cy >> 1, 1) : undefined });
    }
  }
  private chunkSerial = 0;
  /** Voie à sens unique : le sens du dernier geste (8 directions). */
  private railO8: number | undefined;
  private terraPending = new Set<number>();
  private addChunk(cx: number, cy: number, im: ImageData | CanvasImageSource, fade: boolean) {
    const k = cy * 4096 + cx, old = this.chunks.get(k);
    const c = document.createElement('canvas'); c.width = c.height = CH * TILE + 1;
    const g = c.getContext('2d')!;
    if (im instanceof ImageData) g.putImageData(im, 0, 0); else { g.drawImage(im, 0, 0); if ('close' in im) (im as ImageBitmap).close(); }
    const key = `g${cx},${cy}:${this.groundGen}:${++this.chunkSerial}`; // une clé neuve : l'ancienne image reste valable pendant le fondu
    if (this.textures.exists(key)) this.textures.remove(key);
    this.textures.addCanvas(key, c); this.textures.get(key).add('c', 0, 0, 0, CH * TILE, CH * TILE);
    const img = this.add.image(cx * CH * TILE, cy * CH * TILE, key, 'c').setOrigin(0).setDepth(old ? 0.01 : 0);
    if (fade) { img.setAlpha(0); this.tweens.add({ targets: img, alpha: 1, duration: 300, onComplete: () => { if (old && old.key !== key) { old.img.destroy(); this.textures.remove(old.key); } img.setDepth(0); } }); }
    else if (old && old.key !== key) { old.img.destroy(); this.textures.remove(old.key); }
    this.chunks.set(k, { img, key, gen: this.groundGen });
  }
  // ------------------------------------------------------------------------------------------ cols
  private gateImgs = new Map<BiomeId, Phaser.GameObjects.Image>();
  /** Les éboulis des cols encore fermés ; un col dégagé s'effondre en poussière. */
  syncGates() {
    const key = this.tex('eboulis', eboulisSprite);
    for (const c of this.world.cols) {
      const open = this.sim.colOpen(c.id), img = this.gateImgs.get(c.id);
      if (!open && !img) this.gateImgs.set(c.id, this.add.image(c.x * TILE + 24, (c.y + 3) * TILE + 6, key).setOrigin(0.5, 1).setDepth(10 + (c.y + 3) * TILE / 10000));
      if (open && img) {
        this.gateImgs.delete(c.id);
        this.dust.setParticleTint(0x9a8e7a); this.dust.explode(40, c.x * TILE + 24, c.y * TILE + 30);
        this.tweens.add({ targets: img, alpha: 0, scaleY: 0.3, duration: 700, ease: 'Quad.in', onComplete: () => img.destroy() });
      }
    }
  }
  /** Après un rattrapage : arbres abattus, brouillard, éboulis à jour. */
  refreshWorld() { this.streamTrees(true); this.fogDirty = true; this.syncGates(); this.cullView = ''; }
  private lastRegion: BiomeId | null | undefined = undefined;
  private flyShadow?: Phaser.GameObjects.Image;
  private nearGate() { const h = this.sim.s.hero; return this.world.cols.some(c => !this.sim.colOpen(c.id) && Math.hypot(c.x + 1.5 - h.x, c.y + 1.5 - h.y) < 12); }
  private baseZoom = 2;
  private fitZoom() {
    this.baseZoom = Math.max(1, Math.round(this.scale.height / 260 * 4) / 4);
    this.cameras.main.setZoom(this.baseZoom);
  }

  // ------------------------------------------------------------------------------------------ arbres (seulement près de la caméra)
  private lastStream = 0;
  private streamTrees(force = false) {
    const now = this.time.now; if (!force && now - this.lastStream < 200) return; this.lastStream = now;
    const v = this.cameras.main.worldView, w = this.world;
    const x0 = Math.max(0, Math.floor((v.x - 32) / TILE / TCH)), x1 = Math.min(W / TCH - 1, Math.floor((v.right + 32) / TILE / TCH));
    const y0 = Math.max(0, Math.floor((v.y - 32) / TILE / TCH)), y1 = Math.min(H / TCH - 1, Math.floor((v.bottom + 64) / TILE / TCH));
    const want = new Set<number>();
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) want.add(cy * 4096 + cx);
    for (const k of this.treeChunks) if (!want.has(k)) { // morceau sorti de la vue : ses arbres retournent dans la réserve
      const cx = k % 4096, cy = Math.floor(k / 4096);
      for (let y = cy * TCH; y < (cy + 1) * TCH; y++) for (let x = cx * TCH; x < (cx + 1) * TCH; x++) {
        const img = this.trees.get(y * W + x); if (img) { img.setVisible(false).clearTint(); this.treePool.push(img); this.trees.delete(y * W + x); }
      }
      this.treeChunks.delete(k);
    }
    for (const k of want) if (!this.treeChunks.has(k)) {
      const cx = k % 4096, cy = Math.floor(k / 4096);
      for (let y = cy * TCH; y < (cy + 1) * TCH; y++) for (let x = cx * TCH; x < (cx + 1) * TCH; x++) {
        if (w.node.get(y * W + x) !== 1) continue;
        const v2 = Math.floor((x * 7 + y * 13 + (x >> 2) * 5) % 6), key = this.tex(`n:arbre:${v2}`, () => nodeSprite('arbre', v2));
        const img = (this.treePool.pop() || this.add.image(0, 0, key)).setTexture(key).setVisible(true)
          .setPosition(x * TILE + 8 + (((x * 31 + y * 17) % 5) - 2), y * TILE + 16).setOrigin(0.5, 37 / 40).setDepth(10 + (y + 1) * TILE / 10000);
        if (this.sim.isCut(y * W + x) || this.remSel.t.has(y * W + x)) img.setTint(0xff8a7a); else if (w.planet === 'verdance') img.setTint((x * 7 + y * 3) % 5 < 2 ? 0xd890ff : 0x80ffd0);
        this.trees.set(y * W + x, img);
      }
      this.treeChunks.add(k);
    }
  }
  private tintTree(i: number) { const img = this.trees.get(i); if (!img) return; if (this.sim.isCut(i) || this.remSel.t.has(i)) img.setTint(0xff8a7a); else if (this.world.planet === 'verdance') img.setTint(0x80ffd0); else img.clearTint(); }

  // ------------------------------------------------------------------------------------------ brouillard
  /** Brouillard : la carte des cases vues (1 pixel par case), agrandie 4 fois avec un flou pour des bords doux. */
  private fogSmall?: HTMLCanvasElement;
  private clouds?: HTMLCanvasElement;
  private fogWorker?: Worker | null;
  private fogBusy = false; private fogAgain = false;
  /** Le brouillard est dessiné dans un autre fil quand le navigateur le permet (sinon ici, comme avant). */
  private FW = 384; private fogX = 0; private fogY = 0; private fogCache: FogCache = {};
  /** La fenêtre du brouillard se recentre quand la vue s'approche de son bord. */
  private fogFollow() {
    if (this.FW >= W) return;
    const cam = this.cameras.main, cx = cam.midPoint.x / TILE, cy = cam.midPoint.y / TILE, F = this.FW;
    if (Math.abs(cx - (this.fogX + F / 2)) > F / 4 || Math.abs(cy - (this.fogY + F / 2)) > F / 4 || !this.fogInit) {
      this.fogInit = true; this.fogX = Math.round(cx - F / 2); this.fogY = Math.round(cy - F / 2); this.fogDirty = true; this.fogAt = 0;
    }
  }
  private fogInit = false; private scramAt = -1e9;
  private showFog(src: CanvasImageSource, ox: number, oy: number) {
    const g = this.fogCanvas.getContext('2d')!; g.clearRect(0, 0, this.fogCanvas.width, this.fogCanvas.height); g.drawImage(src, 0, 0);
    (this.textures.get('fog') as Phaser.Textures.CanvasTexture).refresh();
    this.fog.setPosition(ox * TILE, oy * TILE);
  }
  /** Le brouillard est dessiné dans un autre fil quand le navigateur le permet (sinon ici). */
  private drawFog() {
    this.fogDirty = false;
    if (this.fogWorker === undefined) {
      this.fogWorker = null;
      if (typeof OffscreenCanvas !== 'undefined') try {
        const w = new Worker(new URL('./fogWorker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<{ bmp: ImageBitmap; ox: number; oy: number }>) => {
          this.fogBusy = false;
          this.showFog(e.data.bmp, e.data.ox, e.data.oy); e.data.bmp.close();
          if (this.fogAgain) { this.fogAgain = false; this.drawFog(); }
        };
        w.onerror = () => { w.terminate(); this.fogWorker = null; this.fogBusy = false; this.drawFog(); };
        this.fogWorker = w;
      } catch { this.fogWorker = null; }
    }
    const F = this.FW, ox = F >= W ? 0 : this.fogX, oy = F >= W ? 0 : this.fogY, seen = this.sim.seen.window(ox, oy, F, F);
    if (this.fogWorker) {
      if (this.fogBusy) { this.fogAgain = true; return; }
      this.fogBusy = true; this.fogWorker.postMessage({ seen, w: F, h: F, s: FOG_SCALE, ox, oy }, [seen.buffer]);
      return;
    }
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = F * FOG_SCALE;
    drawFogTo(tmp, (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; }, this.fogCache, seen, F, F, FOG_SCALE, ox, oy);
    this.showFog(tmp, ox, oy);
  }

  // ------------------------------------------------------------------------------------------ bâtiments
  private stageVisual() { return this.sim.s.project > 0 ? 4 : Math.min(4, this.sim.s.stage + (this.sim.projectDone ? 1 : 0)); }
  /** Texture d'un bâtiment pour l'image d'animation f (0 repos, 1 travail). */
  private keyOf(b: Building, f: number) {
    switch (b.type) {
      case 'camp': { const wd = this.sim.s.wid; if (wd) { const l = this.sim.campLevel(); return this.tex(`op:${wd}:${l}:${f}`, () => outpostSprite(wd, l, f)); } const st = this.stageVisual(), l = this.sim.campLevel(); return this.tex(`camp:${st}:${f}:${l}`, () => buildingSprite('camp', l, f, st)); }
      case 'cercle': { const p = Math.floor(this.sim.siteProgress('cercle') * 8); return this.tex(`cercle:${p}`, () => cercleSprite(p)); }
      case 'grandeforge': { const p = Math.floor(this.sim.siteProgress('grandeforge') * 8); return this.tex(`gforge:${p}`, () => grandeForgeSprite(p)); }
      case 'grandaqueduc': { const p = Math.floor(this.sim.siteProgress('grandaqueduc') * 8); return this.tex(`gaq:${p}`, () => aqueducSiteSprite(p)); }
      case 'cathedrale': { const p = Math.floor(this.sim.siteProgress('cathedrale') * 8); return this.tex(`cath:${p}`, () => cathedraleSprite(p)); }
      case 'observatoire': { const p = Math.floor(this.sim.siteProgress('observatoire') * 8); return this.tex(`obs:${p}`, () => observatoireSprite(p)); }
      case 'gare': { const p = Math.floor(this.sim.siteProgress('gare') * 8); return this.tex(`gare:${p}`, () => gareSprite(p)); }
      case 'raffgeante': { const p = Math.floor(this.sim.siteProgress('raffgeante') * 8); return this.tex(`rafg:${p}`, () => raffgeanteSprite(p)); }
      case 'tourtesla': { const p = Math.floor(this.sim.siteProgress('tourtesla') * 8), fr = p >= 8 ? Math.floor(this.time.now / 130) % 4 : 0; return this.tex(`tesla:${p}:${fr}`, () => teslaSprite(p, fr)); }
      case 'arbremonde': { const p = Math.floor(this.sim.siteProgress('arbremonde') * 8), fr = p >= 8 ? Math.floor(this.time.now / 420) % 4 : 0; return this.tex(`arbm:${p}:${fr}`, () => arbreSprite(p, fr)); }
      case 'nouveaufeu': { const p = Math.floor(this.sim.siteProgress('nouveaufeu') * 8), fr = p >= 8 ? Math.floor(this.time.now / 130) % 24 : 0; return this.tex(`nvf:${p}:${fr}`, () => nouveaufeuSprite(p, fr)); }
      case 'forgetemps': { const p = Math.floor(this.sim.siteProgress('forgetemps') * 8), fr = p >= 8 ? Math.floor(this.time.now / 160) % 24 : 0; return this.tex(`ftp:${p}:${fr}`, () => forgetempsSprite(p, fr)); }
      case 'porteetoiles': { const p = Math.floor(this.sim.siteProgress('porteetoiles') * 8), fr = p >= 8 ? Math.floor(this.time.now / 130) % 24 : 0; return this.tex(`pte:${p}:${fr}`, () => porteSprite(p, fr)); }
      case 'dyson': { const p = Math.floor(this.sim.siteProgress('dyson') * 8), fr = p >= 8 ? Math.floor(this.time.now / 160) % 24 : 0; return this.tex(`dys:${p}:${fr}`, () => dysonSprite(p, fr)); }
      case 'terraformeur': { const p = Math.floor(this.sim.siteProgress('terraformeur') * 8), fr = p >= 8 ? Math.floor(this.time.now / 300) % 4 : 0; return this.tex(`terra7:${p}:${fr}`, () => terraSiteSprite(p, fr)); }
      case 'ascenseur': { const p = Math.floor(this.sim.siteProgress('ascenseur') * 8), fr = p >= 8 ? Math.floor(this.time.now / 200) % 4 : 0; return this.tex(`asc:${p}:${fr}`, () => ascenseurSprite(p, fr)); }
      case 'arcologie': { const p = Math.floor(this.sim.siteProgress('arcologie') * 8), fr = p >= 8 ? Math.floor(this.time.now / 350) % 8 : 0; return this.tex(`arco:${p}:${fr}`, () => arcologieSprite(p, fr)); }
      case 'calculateur': { const p = Math.floor(this.sim.siteProgress('calculateur') * 8), fr = p >= 8 ? Math.floor(this.time.now / 260) % 4 : 0; return this.tex(`calc:${p}:${fr}`, () => calculateurSprite(p, fr)); }
      case 'coeuratome': { const p = Math.floor(this.sim.siteProgress('coeuratome') * 8), fr = p >= 8 ? Math.floor(this.time.now / 160) % 8 : 0; return this.tex(`coeur:${p}:${fr}`, () => coeurSprite(p, fr / 2)); }
      case 'voieferree': case 'voieunique': { const m = this.railMask(b), g = this.sim.w.ground.get(b.y * W + b.x), v = g === G_REMBLAI ? 1 : g === G_GALERIE ? 2 : 0, o = b.type === 'voieunique' ? b.o8 ?? 0 : -1; return this.tex(`rl:${v}:${m}:${o}`, () => railSprite(m, v, o)); }
      case 'tuyau': { const m = this.pipeMask(b), on = this.sim.steamInfo(b).supply > 0, fr = on ? Math.floor(this.time.now / 300 + b.id) % 4 === 0 ? 1 : 0 : 0; return this.tex(`tu:${m}:${+on}:${fr}`, () => pipeSprite(m, on, fr)); }
      case 'arbre': { const m = this.axleMask(b), on = this.sim.powerInfo(b).supply > 0, fr = on ? this.pathFrame % 3 : 0; return this.tex(`ax:${m}:${+on}:${fr}`, () => axleSprite(m, on, fr)); }
      case 'canal': { const m = this.canalMask(b), wet = this.sim.waterInfo(b).supply > 0, fr = wet ? this.pathFrame % 3 : 0; return this.tex(`cn:${m}:${+wet}:${fr}`, () => canalSprite(m, wet, fr)); }
      case 'remparts': { const p = Math.floor(this.sim.siteProgress('remparts') * 8); return this.tex(`remparts:${p}`, () => rempartsSprite(p)); }
      case 'cite': { const id = b.ruin!, p = Math.floor(this.sim.ruinProgress(id) * 4); return this.tex(`city:${id}:${p}`, () => citySprite(id, p)); }
      case 'ruine': { const id = b.ruin!, p = Math.floor(this.sim.ruinProgress(id) * 4); return this.tex(`ruin:${id}:${p}`, () => ruinSprite(id, p)); }
      case 'reserve': {
        let n = 0; for (const v of Object.values(b.buf)) n += v || 0;
        const fill = n ? Math.min(3, 1 + Math.floor(n / RESERVE_CAP * 3)) : 0;
        return this.tex(`b:reserve:1:${fill}`, () => buildingSprite('reserve', 1, fill));
      }
      default: {
        if (BUILDINGS[b.type].kind === 'ouvrage') { const lv = this.sim.olv, p = Math.floor(this.sim.ouvProgress() * 4) / 4 % 1, fr = lv ? Math.floor(this.time.now / 420) % 2 : 0; return this.tex(`ouv:${b.type}:${lv}:${p}:${fr}`, () => ouvrageSprite(b.type, lv, p, fr)); }
        if (BUILDINGS[b.type].flow) { const m = this.canalMask(b), wet = this.sim.waterInfo(b).supply > 0, fr = wet ? this.pathFrame % 3 : 0, l = BUILDINGS[b.type].look; return this.tex(`cd:${l}:${m}:${+wet}:${fr}`, () => conduitSprite(l, m, wet, fr)); }
        if (BUILDINGS[b.type].kind === 'path') { const sh = this.pathShape.get(b.id) || 's', l = BUILDINGS[b.type].look, pf = this.pathFrame; return this.tex(`p:${l}:${sh}:${pf}`, () => pathSprite(l, sh, pf)); }
        const key = this.spriteKey(b.type, f, b.dir), n = canRise(b.type) ? floors(b) : 1;
        return n > 1 ? this.tex(`fl${n}:${key}`, () => stackSprite(this.textures.get(key).getSourceImage() as HTMLCanvasElement, n)) : key;
      }
    }
  }
  /** Texture d'un type de bâtiment : les machines plus performantes reprennent le dessin de leur famille, en plus riche. */
  spriteKey(t: BuildingId, f = 0, dir = 0) {
    const d = BUILDINGS[t], base = d.family as BuildingId, look = d.look;
    if (t === 'grandaqueduc') return this.tex('gaq:0', () => aqueducSiteSprite(0));
    if (d.flow) return this.tex(`cd:${look}:5:0:0`, () => conduitSprite(look, 5, false, 0));
    if (t === 'canal') return this.tex('cn:5:0:0', () => canalSprite(5, false, 0));
    if (t === 'arbre') return this.tex('ax:5:0:0', () => axleSprite(5, false, 0));
    if (t === 'cathedrale') return this.tex('cath:0', () => cathedraleSprite(0));
    if (t === 'observatoire') return this.tex('obs:0', () => observatoireSprite(0));
    if (t === 'gare') return this.tex('gare:0', () => gareSprite(0));
    if (t === 'raffgeante') return this.tex('rafg:0', () => raffgeanteSprite(0));
    if (t === 'arbremonde') return this.tex('arbm:0:0', () => arbreSprite(0));
    if (t === 'nouveaufeu') return this.tex('nvf:0:0', () => nouveaufeuSprite(0));
    if (t === 'forgetemps') return this.tex('ftp:0:0', () => forgetempsSprite(0));
    if (t === 'porteetoiles') return this.tex('pte:0:0', () => porteSprite(0));
    if (t === 'dyson') return this.tex('dys:0:0', () => dysonSprite(0));
    if (t === 'terraformeur') return this.tex('terra7:0:0', () => terraSiteSprite(0));
    if (t === 'ascenseur') return this.tex('asc:0:0', () => ascenseurSprite(0));
    if (t === 'arcologie') return this.tex('arco:0:0', () => arcologieSprite(0));
    if (t === 'calculateur') return this.tex('calc:0:0', () => calculateurSprite(0));
    if (t === 'coeuratome') return this.tex('coeur:0:0', () => coeurSprite(0));
    if (t === 'tourtesla') return this.tex('tesla:0:0', () => teslaSprite(0));
    { const mk = `m:${t}:${f}:${d.shape ? dir : 0}`; if (this.textures.exists(mk)) return mk; const c = d.kind === 'path' ? null : modernSprite(t, f, d.shape ? dir : 0); if (c) return this.tex(mk, () => c); }
    if (t === 'tuyau') return this.tex('tu:5:0:0', () => pipeSprite(5, false, 0));
    if (d.kind === 'rail') return this.tex(`rl:0:17:${d.oneway ? 0 : -1}`, () => railSprite(17, 0, d.oneway ? 0 : -1));
    if (d.kind === 'terra') return this.tex(`terra:${t}`, () => terraSprite(t === 'remblai'));
    if (d.shape) return this.tex(`sh:${t}:${dir}:${f}`, () => { const fp = footprint(t, dir); return shapeSprite(t, fp.cells, fp.w, fp.h, fp.out, dir, f); });
    if (d.kind === 'path') return this.tex(`p:${look}:s:0`, () => pathSprite(look, 's', 0));
    if (t === 'cercle') return this.tex('cercle:0', () => cercleSprite(0));
    if (t === 'grandeforge') return this.tex('gforge:0', () => grandeForgeSprite(0));
    if (t === 'remparts') return this.tex('remparts:0', () => rempartsSprite(0));
    if ((d.size || 1) > 1 && (d.kind === 'machine' || d.kind === 'grenier' || d.kind === 'mill' || d.kind === 'depot' || d.kind === 'boiler' || d.kind === 'station')) return this.tex(`big:${t}:${f}`, () => bigSprite(t, f));
    if (d.kind === 'house') { const ht = (t === 'hutte' ? 'hutte' : 'maison') as 'hutte' | 'maison'; return this.tex(`h:${ht}:${look}:${f}`, () => houseSprite(ht, look, f)); }
    return this.tex(`b:${base}:${look}:${f}`, () => buildingSprite(base, look, f));
  }
  /** Bâtiment sur plusieurs cases (grand carré ou forme spéciale) ? */
  private multi(t: BuildingId, dir: number) { const fp = footprint(t, dir); return fp.w > 1 || fp.h > 1; }
  /** Place l'image d'un bâtiment sur plusieurs cases : le dessin déborde un peu autour, pied en bas. */
  private placeBig(img: Phaser.GameObjects.Image, t: BuildingId, x: number, y: number, dir: number) {
    const fp = footprint(t, dir), fw = img.frame.width, fh = img.frame.height;
    img.setOrigin(0, 0).setPosition(x * TILE - (fw - fp.w * TILE) / 2, y * TILE - (fh - fp.h * TILE - 2)).setDepth(10 + (y + fp.h) * TILE / 10000);
  }
  /** Canal : à quels voisins il se raccorde (est, sud, ouest, nord) — canaux, sources, bâtiments qui boivent. */
  private canalMask(b: Building) {
    let m = 0;
    for (let d = 0; d < 4; d++) { const o = this.sim.at(b.x + DX[d], b.y + DY[d]); if (!o) continue; const od = BUILDINGS[o.type]; if (od.kind === 'canal' || od.kind === 'well' || od.water) m |= 1 << d; }
    return m || 5;
  }
  /** Arbre de transmission : à quels voisins il se raccorde (arbres, moulins, machines qui demandent de la force). */
  private axleMask(b: Building) {
    let m = 0;
    for (let d = 0; d < 4; d++) { const o = this.sim.at(b.x + DX[d], b.y + DY[d]); if (!o) continue; const od = BUILDINGS[o.type]; if (od.kind === 'axle' || od.kind === 'mill' || od.power) m |= 1 << d; }
    return m || 5;
  }
  /** Voie ferrée : à quels voisins elle se raccorde, sur 8 directions (voies et gares). */
  private railMask(b: Building) {
    const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let m = 0;
    // une voie à sens unique ne se raccorde que devant et derrière elle (deux voies côte à côte restent séparées)
    const side = (o: Building, dx: number, dy: number) => { if (!BUILDINGS[o.type].oneway) return false; const an = (o.o8 ?? 0) * Math.PI / 4; return Math.abs(Math.cos(an) * dx + Math.sin(an) * dy) / Math.hypot(dx, dy) < 0.3; };
    D8.forEach(([dx, dy], k) => { const o = this.sim.at(b.x + dx, b.y + dy); if (o && ['rail', 'station', 'remise'].includes(BUILDINGS[o.type].kind) && !side(b, dx, dy) && !side(o, dx, dy)) m |= 1 << k; });
    // une diagonale n'est gardée que si elle ne double pas un coude droit (évite les triangles de rails)
    for (const [k, a, c] of [[1, 0, 2], [3, 2, 4], [5, 4, 6], [7, 6, 0]]) if ((m >> k) & 1 && ((m >> a) & 1 || (m >> c) & 1)) m &= ~(1 << k);
    return m;
  }
  /** Tuyau : à quels voisins il se raccorde (tuyaux, chaudières, machines qui demandent de la vapeur). */
  private pipeMask(b: Building) {
    let m = 0;
    for (let d = 0; d < 4; d++) { const o = this.sim.at(b.x + DX[d], b.y + DY[d]); if (!o) continue; const od = BUILDINGS[o.type]; if (od.kind === 'pipe' || od.kind === 'boiler' || od.steam) m |= 1 << d; }
    return m || 5;
  }
  private isPath(b: Building) { return BUILDINGS[b.type].kind === 'path'; }
  private working(b: Building) {
    if (b.job?.k === 'build') return false;
    const k = BUILDINGS[b.type].kind;
    if (k === 'extractor') return !!b.res && !b.out;
    if (k === 'gen') return this.sim.genOut(b) > 0.5;
    if (k === 'harp') return this.sim.harpOut(b) > 0.05;
    if (k === 'pool') return (this.sim.s.mana || 0) > 1;
    if (k === 'pad') return true;
    if (k === 'server') return this.sim.calcOf(b) > 1;
    if (k === 'hive') return this.sim.elecInfo(b).sat > 0.3;
    if (k === 'ask' || k === 'offer') return true;
    if (k === 'golems') return this.sim.manaK > 0.3;
    if (k === 'portal') return b.pl !== undefined;
    if (b.type === 'follets') return true;
    if (k === 'reactor') return (b.pw || 0) > 0.03;
    if (k === 'cooler') return this.sim.waterSat(b) > 0.1 && [0, 1, 2, 3].some(d => { for (let q = 0; q < 2; q++) { const o = this.sim.at(b.x + (d === 0 ? 2 : d === 2 ? -1 : q), b.y + (d === 1 ? 2 : d === 3 ? -1 : q)); if (o && (o.h || 0) > 0.15 && BUILDINGS[o.type].kind === 'reactor') return true; } return false; });
    if (k === 'silo') return (b.buf.dechet || 0) > 0;
    if (k === 'accu') return (b.prog || 0) > 1;
    if (k === 'pole' || k === 'lamp') return this.sim.elecInfo(b).sat >= 0.5 && this.sim.elecInfo(b).supply > 0;
    if (k === 'machine') return b.prog > 0 && b.why !== 'full' && b.why !== 'need';
    if (k === 'hub' || k === 'split' || k === 'sorter') return true;
    if (k === 'spring') return (b.prog || 0) > 1; // remonté
    if (k === 'boiler') return (b.h || 0) > 0.15; // sous pression : elle fume
    if (k === 'station') return !!b.car && b.car.ph !== 'retour' || Object.keys(b.buf).length > 0;
    if (k === 'depot') return !b.car || b.car.ph === 'retour' ? false : true; // la charrette est partie : la cour est vide
    if (k === 'unloader') return b.prog > 0 && !b.why;
    if (k === 'bridge') return !!b.q?.length;
    if (k === 'junction') return !!(b.ja || b.jb);
    if (k === 'well') return this.sim.waterInfo(b).demand > 0;
    if (k === 'fountain') return this.sim.waterSat(b) >= 0.5;
    if (k === 'mill') return this.sim.millOut(b) > 0.5;
    return false;
  }
  /** Forme d'un sentier : droit, ou virage si rien n'arrive par l'arrière mais par un côté. */
  private shapeOf(b: Building): 's' | 'l' | 'r' {
    const feeds = (d: number) => {
      const n = this.sim.at(b.x + DX[d], b.y + DY[d]); if (!n || n.type === 'camp') return false;
      const k = BUILDINGS[n.type].kind;
      if (k === 'split' || k === 'sorter') return true;
      if (k === 'junction') return d === (b.dir + 2) % 4;
      return (k === 'path' || k === 'extractor' || k === 'reactor' || k === 'portal' || k === 'machine' || k === 'store' || k === 'bridge' || k === 'unloader') && n.x + DX[n.dir] === b.x && n.y + DY[n.dir] === b.y;
    };
    if (feeds((b.dir + 2) % 4)) return 's';
    if (feeds((b.dir + 3) % 4)) return 'l';
    if (feeds((b.dir + 1) % 4)) return 'r';
    return 's';
  }
  syncBuildings() {
    const seen = new Set<number>(), s = this.sim.s;
    for (const b of s.buildings) if (this.isPath(b)) this.pathShape.set(b.id, this.shapeOf(b));
    for (const b of s.buildings) {
      seen.add(b.id);
      const d = BUILDINGS[b.type], key = this.keyOf(b, 0);
      let e = this.bImgs.get(b.id);
      if (!e) {
        const img = this.add.image(0, 0, key);
        e = { img, key }; this.bImgs.set(b.id, e);
        if (HAS_DIR(d.kind)) e.arrow = this.add.image(0, 0, 'arrow').setAlpha(0.85);
        this.tweens.add({ targets: img, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 0.7, to: 1 }, duration: 260, ease: 'Back.out' });
      }
      e.img.setTexture(key); e.key = key; e.f = 0;
      if (b.type === 'camp') e.img.setOrigin(0, 0).setPosition(b.x * TILE - CAMP_OX, b.y * TILE - CAMP_OY - (e.img.frame.height - CAMP_W)).setDepth(10 + (b.y + 3) * TILE / 10000);
      else if (this.multi(b.type, b.dir)) this.placeBig(e.img, b.type, b.x, b.y, b.dir);
      else if (this.isPath(b)) e.img.setOrigin(0.5).setPosition(b.x * TILE + 8, b.y * TILE + 8).setAngle(b.dir * 90).setDepth(2);
      else if (b.type === 'canal' || BUILDINGS[b.type].flow || b.type === 'arbre' || b.type === 'tuyau' || BUILDINGS[b.type].kind === 'rail') e.img.setOrigin(0.5).setPosition(b.x * TILE + 8, b.y * TILE + 8).setAngle(0).setDepth(2);
      else e.img.setOrigin(0.5, 1 - (B_H - B_FOOT) / e.img.frame.height).setPosition(b.x * TILE + 8, b.y * TILE + 16).setDepth(10 + (b.y + 1) * TILE / 10000);
      if (e.arrow) { const [ox, oy] = this.sim.outTile(b); e.arrow.setPosition(ox * TILE + 8 - DX[b.dir] * 7, oy * TILE + 8 - DY[b.dir] * 7).setAngle(b.dir * 90).setDepth(3); }
      this.styleJob(b, e);
      // ressource choisie (sortie du camp, trieur) : petite icône au-dessus
      // carrefour réglé : l'icône de chaque sortie réservée, sur le bord correspondant
      if (b.type === 'carrefour') {
        if (b.ff && !e.ffi) e.ffi = [0, 1, 2, 3].map(() => this.add.image(0, 0, 'dot').setScale(0.6).setVisible(false));
        e.ffi?.forEach((im, k) => { const it = b.ff?.[k]; if (it) im.setTexture(`i:${it}`).setVisible(true).setPosition(b.x * TILE + 8 + DX[k] * 7, b.y * TILE + 8 + DY[k] * 7).setDepth(1304); else im.setVisible(false); });
      }
      if (d.filter) { if (!e.filt) e.filt = this.add.image(0, 0, 'dot'); if (b.f) e.filt.setTexture(`i:${b.f}`).setVisible(true).setPosition(b.x * TILE + 8, b.y * TILE - 16).setDepth(1305); else e.filt.setVisible(false); }
    }
    this.drawSpans();
    for (const e of this.bImgs.values()) e.on = undefined; // tout est revu au prochain tri de la vue
    this.cullView = "";
    for (const [id, e] of this.bImgs) if (!seen.has(id)) { e.img.destroy(); e.arrow?.destroy(); e.scaf?.destroy(); e.badge?.destroy(); e.filt?.destroy(); e.ffi?.forEach(im => im.destroy()); this.bImgs.delete(id); }
  }
  /**
   * Seuls les bâtiments à l'écran sont affichés et animés : une grande usine coûte autant qu'une petite tant qu'on
   * n'en voit qu'un morceau (Phaser n'a plus à trier ni dessiner des milliers d'images hors de la vue).
   */
  private visB: Building[] = [];
  private cullAt = 0; private cullView = '';
  private cull(force = false) {
    const v = this.cameras.main.worldView, key = `${Math.round(v.x / 32)},${Math.round(v.y / 32)},${Math.round(v.width / 32)}`;
    if (!force && key === this.cullView && this.cullView && this.time.now - this.cullAt < 500) return;
    this.cullView = key; this.cullAt = this.time.now;
    const x0 = v.x - 96, x1 = v.right + 96, y0 = v.y - 64, y1 = v.bottom + 300, vis: Building[] = [];
    for (const b of this.sim.s.buildings) {
      const e = this.bImgs.get(b.id); if (!e) continue;
      const px = b.x * TILE, py = b.y * TILE, on = px > x0 && px < x1 && py > y0 && py < y1;
      if (on) vis.push(b);
      if (on === e.on) continue;
      e.on = on; e.img.setVisible(on); e.arrow?.setVisible(on); e.filt?.setVisible(on && !!b.f); e.ffi?.forEach((im, k) => im.setVisible(on && !!b.ff?.[k]));
      if (on) { this.styleJob(b, e); const k = this.keyOf(b, e.f || 0); if (k !== e.key) { e.img.setTexture(k); e.key = k; } }
      else { e.scaf?.setVisible(false); e.badge?.setVisible(false); }
    }
    this.visB = vis;
  }
  /** Change la profondeur seulement si elle change (sinon Phaser retrie toute la scène à chaque image). */
  private dep(o: Phaser.GameObjects.Image, d: number) { if (o.depth !== d) o.setDepth(d); return o; }
  /** Chantier : bâtiment transparent sous un échafaudage ; marqué pour démolition : teinté de rouge. */
  /** Pendant qu'on construit, les hautes tours s'effacent : on voit les cases qu'elles cachent. */
  private ghostOn = false;
  private ghosted(b: Building, e: BImg) { return this.ghostOn && b.type !== 'camp' && e.img.frame.height > footprint(b.type, b.dir).h * TILE + 46; }
  private styleJob(b: Building, e: BImg) {
    const j: Job | undefined = b.job, building = j?.k === 'build' && !j.to, marked = j?.k === 'del' || this.remSel.b.has(b.id);
    e.img.setAlpha(building ? 0.4 : this.ghosted(b, e) ? 0.35 : 1);
    if (marked) e.img.setTint(0xff8a7a); else e.img.clearTint();
    const scaf = j?.k === 'build' || j?.k === 'up';
    if (scaf && !this.isPath(b) && b.type !== 'carrefour' && b.type !== 'camp') {
      if (!e.scaf) e.scaf = this.add.image(0, 0, 'scaf').setOrigin(0.5, B_FOOT / B_H);
      const fp = footprint(b.type, b.dir);
      e.scaf.setVisible(true).setPosition(b.x * TILE + fp.w * 8, (b.y + fp.h) * TILE).setDepth(e.img.depth + 0.00001);
    } else e.scaf?.setVisible(false);
  }
  /** Un bâtiment vient de produire : petit rebond. */
  private bump(b: Building, e: BImg) {
    if (this.tweens.isTweening(e.img)) return;
    if (b.out) { this.dust.setParticleTint(parseInt(ITEMS[b.out].color.slice(1), 16)); this.dust.explode(4, b.x * TILE + 8, b.y * TILE + 10); }
    this.tweens.add({ targets: e.img, scaleY: { from: 0.9, to: 1 }, scaleX: { from: 1.08, to: 1 }, duration: 180 });
  }
  floatText(x: number, y: number, text: string, color = '#f0e0b0', icon?: ItemId) {
    if (this.texts.length > 14) return; // pas plus d'une poignée à la fois : ça reste fluide
    const t = this.add.text(x, y, text, { fontFamily: 'monospace', fontSize: '9px', color, stroke: '#1a1410', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(2000);
    this.texts.push(t);
    const done = () => { t.destroy(); this.texts = this.texts.filter(x => x !== t); };
    if (icon) { const i = this.add.image(x - t.width / 2 - 6, y, `i:${icon}`).setDepth(2000); this.tweens.add({ targets: i, y: y - 18, alpha: 0, duration: 900, onComplete: () => i.destroy() }); }
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, duration: 900, ease: 'Cubic.out', onComplete: done });
  }

  /** Planches tendues entre deux passerelles reliées. */
  private spanG?: Phaser.GameObjects.Graphics;
  private drawSpans() {
    if (!this.spanG) {
      this.spanG = this.add.graphics().setDepth(9);
      this.sim.onBridge = (a, b, it) => { // l'objet saute d'une passerelle à l'autre
        if (!this.near(a.x, a.y) || BUILDINGS[a.type].family === 'souterrain') return;
        const img = this.add.image(a.x * TILE + 8, a.y * TILE - 2, `i:${it}`).setDepth(1300);
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        this.tweens.add({ targets: img, x: b.x * TILE + 8, y: b.y * TILE - 2, duration: d * 220, ease: 'Sine.inOut', onComplete: () => img.destroy() });
      };
    }
    const g = this.spanG; g.clear();
    // arches des aqueducs : une rigole de pierre entre deux piles reliées, bleue si l'eau y coule
    for (const b of this.sim.s.buildings) {
      if (b.type !== 'aqueduc') continue;
      const wet = this.sim.waterInfo(b).supply > 0;
      for (const o of this.sim.aqueductLinks(b)) {
        if (o.x + o.y * 10000 < b.x + b.y * 10000) continue; // chaque arche une seule fois
        const x0 = b.x * TILE + 8, y0 = b.y * TILE - 18, x1 = o.x * TILE + 8, y1 = o.y * TILE - 18;
        g.lineStyle(7, 0x7a7468, 1).lineBetween(x0, y0 + 1, x1, y1 + 1);
        g.lineStyle(5, 0xc4bcac, 1).lineBetween(x0, y0, x1, y1);
        g.lineStyle(2, wet ? 0x5ab0e0 : 0x5a4a36, 1).lineBetween(x0, y0 - 1, x1, y1 - 1);
      }
    }
    for (const b of this.sim.s.buildings) {
      if (BUILDINGS[b.type].kind !== 'bridge') continue;
      const o = this.sim.bridgeLink(b); if (!o || BUILDINGS[b.type].family === 'souterrain') continue; // sous terre : rien ne se voit
      const x0 = b.x * TILE + 8, y0 = b.y * TILE - 2, x1 = o.x * TILE + 8, y1 = o.y * TILE - 2;
      g.lineStyle(5, 0x4a3020, 0.9).lineBetween(x0, y0 + 1, x1, y1 + 1);
      g.lineStyle(3, 0xa07a48, 1).lineBetween(x0, y0, x1, y1);
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 3);
      for (let k = 1; k < n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.fillStyle(0x5a3e22, 1).fillRect(x - (DY[b.dir] ? 2 : 0.5), y - (DX[b.dir] ? 2 : 0.5), DY[b.dir] ? 4 : 1, DX[b.dir] ? 4 : 1); }
    }
  }

  // ------------------------------------------------------------------------------------------ gens
  private newWalker(kind: Folk, v: number): Walker {
    const c = this.sim.camp, x = c.x + 1.5 + (Math.random() - 0.5) * 6, y = c.y + 2 + (Math.random() - 0.5) * 4;
    const img = this.add.image(0, 0, this.tex(`f:${kind}:${v}:0`, () => personSprite(kind, 0, v))).setOrigin(0.5, 1);
    return { img, x, y, tx: x, ty: y, wait: Math.random() * 3, kind, v };
  }
  private folkKey(kind: Folk, v: number, f: number) { return this.tex(`f:${kind}:${v}:${f}`, () => personSprite(kind, f, v)); }
  private drawPeople(dt: number) {
    const c = this.sim.camp, s = this.sim.s, step = Math.floor(this.time.now / 180) % 2;
    // villageois : vont et viennent entre les tentes et le feu
    // les gens se promènent aussi autour des maisons qu'on voit (une douzaine au plus)
    if (this.time.now - this.folkAt > 1500) {
      this.folkAt = this.time.now; const hs = this.visB.filter(b => BUILDINGS[b.type].kind === 'house' && b.job?.k !== 'build'), want = Math.min(12, hs.length ? 1 + Math.floor(hs.length * 1.5) : 0);
      for (const w of this.walkers) if (w.home !== undefined && !hs.some(h => h.id === w.home)) w.home = -1;
      const out = this.walkers.filter(w => w.home === -1); let have = this.walkers.filter(w => w.home !== undefined && w.home >= 0).length;
      while (have < want) { const h = hs[Math.floor(Math.random() * hs.length)], fp = footprint(h.type, h.dir); let w = out.pop(); if (!w) { const k = this.walkers.length; this.walkers.push(w = this.newWalker(k % 2 ? 'villageoise' : 'villageois', k)); } w.home = h.id; w.x = w.tx = h.x + fp.w / 2; w.y = w.ty = h.y + fp.h + 0.3; w.wait = Math.random() * 2; have++; }
    }
    for (const w of this.walkers) {
      if (w.home === -1) { w.img.setVisible(false); continue; }
      if (w.home !== undefined) {
        const h = this.sim.byId.get(w.home); if (!h) { w.home = -1; continue; } w.img.setVisible(true);
        if (Math.hypot(w.tx - w.x, w.ty - w.y) < 0.05 && w.wait <= dt) { const f = footprint(h.type, h.dir); for (let t = 0; t < 6; t++) { const x = h.x + f.w / 2 + (Math.random() - 0.5) * 7, y = h.y + f.h + 0.4 + (Math.random() - 0.35) * 4, o = this.sim.at(Math.floor(x), Math.floor(y)), g = this.world.ground.get(Math.floor(y) * W + Math.floor(x)); if ((!o || BUILDINGS[o.type].kind === 'path') && !isWater(g) && !isMountain(g)) { w.tx = x; w.ty = y; break; } } w.wait = 1 + Math.random() * 6; }
      }
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
      if (d < 0.05) { w.wait -= dt; if (w.wait <= 0 && w.home === undefined) { const a = Math.random() * 6.28, r = 2 + Math.random() * 4.5; w.tx = c.x + 1.5 + Math.cos(a) * r; w.ty = c.y + 2 + Math.sin(a) * r * 0.6; w.wait = 2 + Math.random() * 5; } }
      else { const v = Math.min(d, 1.1 * dt); w.x += dx / d * v; w.y += dy / d * v; if (Math.abs(dx) > 0.01) w.img.setFlipX(dx < 0); }
      w.img.setTexture(this.folkKey(w.kind, w.v % 8 + (s.project >= 6 ? 16 : s.project >= 3 ? 8 : 0), d >= 0.05 ? step : 0)).setPosition(w.x * TILE, w.y * TILE).setDepth(10 + w.y * TILE / 10000);
    }
    // bâtisseurs et éclaireurs (ils viennent de la simulation)
    let n = 0;
    const show = (kind: Folk, x: number, y: number, moving: boolean, flip: boolean, depth: number, v: number) => {
      let img = this.unitPool[n++];
      if (!img) { img = this.add.image(0, 0, 'dot').setOrigin(0.5, 1); this.unitPool.push(img); }
      img.setTexture(this.folkKey(kind, v, moving ? step : (kind === 'batisseur' ? Math.floor(this.time.now / 300) % 2 : 0))).setVisible(true).setPosition(x * TILE, y * TILE).setFlipX(flip).setDepth(depth);
    };
    s.units.forEach((u, k) => {
      if (u.ph === 'idle') return;
      show('batisseur', u.x, u.y, u.ph !== 'work', (k % 2) === 1, 10 + u.y * TILE / 10000 + 0.00002, k);
      if (k >= s.pop.n) { const f = step; this.unitPool[n - 1].setTexture(this.tex(`golem:${f}`, () => golemSprite(f))); } // les golems suivent les villageois dans la liste
    });
    for (let i = n; i < this.unitPool.length; i++) this.unitPool[i].setVisible(false);
  }

  /** Le chef du clan suit la caméra (lentement : à pied à la préhistoire) et découvre la carte autour de lui. */
  private hero?: Phaser.GameObjects.Image;
  private balloonImg?: Phaser.GameObjects.Image;
  private planeImg?: Phaser.GameObjects.Image;
  // ------------------------------------------------------------------------------------------ la nuit
  private night?: NightLayer; private life?: Life; private leys?: LeyLayer;
  private drawNight() {
    const wd = this.sim.s.wid, n0 = wd === 'orbite' ? 0 : wd === 'cendre' ? 0.22 : wd === 'givre' ? 0.04 : wd === 'foudre' ? 0.42 : this.sim.law('night') ? 0.86 : nightAt(this.sim.s.playTime), rain = !lifeOn ? 0 : wd === 'givre' ? 0.42 : wd && wd !== 'verdance' ? 0 : rainAt(this.sim.s.playTime), n = Math.max(n0, rain * 0.34); setMood(this.sim.s.project, n0); setWorldMood(this.sim.s.wid, !!this.sim.flora && this.sim.flora.s.foes.some(f => !f.gd)); sfxRain(wd === 'givre' ? 0 : rain);
    if (wd && wd !== 'verdance' && wd !== 'givre') this.life?.hide(); else
    { const L = this.life ||= new Life(this), cam = this.cameras.main.midPoint, w = this.world; L.draw(this.game.loop.delta, n0, this.sim.wind(), rain, wd === 'givre' || BIOME_ORDER[w.region.get(Math.floor(cam.y / TILE) * W + Math.floor(cam.x / TILE)) - 1] === 'toundra', (x, y) => { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), g = w.ground.get(ty * W + tx); return this.sim.isSeen(tx, ty) && (g === 0 || g === 5 || g === 9 || g === 13) && !this.sim.at(tx, ty); }); }
    this.night ||= new NightLayer(this);
    this.night.draw(n, () => {
      const out: Light[] = [], t = this.time.now, T = TILE, fl = (id: number) => 1 + 0.06 * Math.sin(t / 110 + id * 1.7) + 0.04 * Math.sin(t / 47 + id);
      for (const b of this.visB) {
        if (out.length > 220) break;
        const d = BUILDINGS[b.type], k = d.kind, fp = d.size || 1, x = (b.x + fp / 2) * T, y = (b.y + fp / 2) * T; if (b.job?.k === 'build') continue;
        if (k === 'hub') out.push({ x, y, r: 130 * fl(1), warm: 1 });
        else if (k === 'lamp') { if (this.working(b)) out.push({ x: x + 5, y: y + 2, r: 74, warm: 0.7 }); }
        else if (k === 'house') out.push({ x, y: y - 4, r: 22 + fp * 15, warm: 0.5 });
        else if (d.heat || k === 'boiler' || (k === 'gen' && !d.sun) || k === 'server' || k === 'hive') { if (this.working(b)) out.push({ x, y, r: (30 + fp * 16) * fl(b.id), warm: 1 }); }
        else if (k === 'harp' || k === 'portal' || k === 'pool' || b.type === 'follets') { if (this.working(b)) out.push({ x, y: y - 8, r: (b.type === 'follets' ? 46 : 34 + fp * 12) * (1 + 0.08 * Math.sin(t / 380 + b.id)), warm: b.type === 'follets' ? 0.6 : 0 }); }
        else if (k === 'reactor') { if (this.working(b)) out.push({ x, y: y - 10, r: 74 + 6 * Math.sin(t / 500) }); }
        else if (k === 'machine') { if (this.working(b)) out.push({ x, y, r: 26 + fp * 9, warm: 0.35 }); }
        else if (k === 'site') { const p = this.sim.siteProgress(b.type); if (p >= 1) out.push({ x, y: y - 10, r: (60 + fp * 14) * (b.type === 'cercle' || b.type === 'raffgeante' ? fl(b.id) : 1), warm: 0.8 }); }
        else if (b.type === 'phare') { const a = t / 1400 + b.id; out.push({ x, y: y - 26, r: 60, warm: 0.8 }); for (let q = 1; q < 6; q++) out.push({ x: x + Math.cos(a) * q * 34, y: y - 26 + Math.sin(a) * q * 22, r: 20 + q * 10 }); }
        else if (b.type === 'relaistesla' && this.working(b)) out.push({ x, y: y - 26, r: 70 * fl(b.id * 3) });
      }
      const h = this.sim.s.hero; out.push({ x: h.x * T, y: h.y * T - 8, r: 58, warm: 0.4 });
      for (const tr of this.sim.s.trains || []) { const c = this.sim.trainCar(tr, 0); if (c) out.push({ x: (c[0] + Math.cos(c[2]) * 1.6) * T, y: (c[1] + Math.sin(c[2]) * 1.6) * T, r: 44, warm: 0.5 }); }
      return out;
    });
  }
  // ------------------------------------------------------------------------------------------ fils électriques
  private wireG?: Phaser.GameObjects.Graphics; private wireKey = ''; private boltG?: Phaser.GameObjects.Graphics; private boltAt = 0;
  /** Les fils tendus entre les poteaux (redessinés quand le réseau ou la vue change), et les éclairs des bobines Tesla. */
  private drawWires() {
    const sim = this.sim, v = this.cameras.main.worldView, w = sim.wires;
    if (!w.length) { if (this.wireKey) { this.wireG?.clear(); this.wireKey = ''; } } else {
      const key = `${sim.elecVer}:${Math.floor(v.x / 128)}:${Math.floor(v.y / 128)}:${Math.floor(v.width / 128)}`;
      if (key !== this.wireKey) {
        this.wireKey = key; const g = this.wireG || (this.wireG = this.add.graphics().setDepth(10.9)); g.clear();
        const top = (x: number, y: number) => { const b = sim.at(x, y); return b?.type === 'pylone' ? 44 : b?.type === 'relaistesla' ? 36 : 28; };
        for (let k = 0; k < w.length; k += 4) {
          const x0 = w[k] * TILE + 8, y0 = w[k + 1] * TILE + 14 - top(w[k], w[k + 1]), x1 = w[k + 2] * TILE + 8, y1 = w[k + 3] * TILE + 14 - top(w[k + 2], w[k + 3]);
          if (Math.max(x0, x1) < v.x - 160 || Math.min(x0, x1) > v.right + 160 || Math.max(y0, y1) < v.y - 160 || Math.min(y0, y1) > v.bottom + 160) continue;
          const sag = 4 + Math.hypot(x1 - x0, y1 - y0) * 0.06, n = 8;
          for (const o of [-6, 6]) { g.lineStyle(1, 0x1c1a20, 0.75).beginPath(); g.moveTo(x0 + o, y0); for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(x0 + o + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)); } g.strokePath(); }
        }
      }
    }
    if (this.time.now - this.boltAt < 90) return; this.boltAt = this.time.now;
    const g = this.boltG || (this.boltG = this.add.graphics().setDepth(8000)); g.clear();
    for (const b of this.visB) {
      if (b.type !== 'relaistesla' || !this.working(b) || Math.random() < 0.45) continue;
      const near = this.visB.filter(o => BUILDINGS[o.type].elec && Math.max(Math.abs(o.x - b.x), Math.abs(o.y - b.y)) <= 10); if (!near.length) continue;
      const o = near[Math.floor(Math.random() * near.length)]; let x = b.x * TILE + 8, y = b.y * TILE - 22; const tx = o.x * TILE + 8, ty = o.y * TILE;
      g.lineStyle(1.2, 0xbfe4ff, 0.9).beginPath(); g.moveTo(x, y);
      for (let i = 1; i <= 6; i++) { const t = i / 6; x = b.x * TILE + 8 + (tx - b.x * TILE - 8) * t + (i < 6 ? (Math.random() - 0.5) * 14 : 0); y = b.y * TILE - 22 + (ty - b.y * TILE + 22) * t + (i < 6 ? (Math.random() - 0.5) * 14 : 0); g.lineTo(x, y); } g.strokePath();
    }
  }
  private drawHero(dt: number) {
    const cam = this.cameras.main, h = this.sim.s.hero;
    const moving = this.sim.moveHero(cam.midPoint.x / TILE, cam.midPoint.y / TILE + 1.5, dt);
    // une seule monture à la fois : sur l'eau profonde, le chef est dans son bateau (le cheval reste à terre)
    const kind: Folk = this.sim.heroStats().horse && !this.sim.heroBoat ? 'cavalier' : 'chef';
    if (!this.hero) this.hero = this.add.image(0, 0, this.folkKey(kind, 0, 0)).setOrigin(0.5, 1);
    const step = moving ? Math.floor(this.time.now / (kind === 'cavalier' ? 110 : 160)) % 2 : 0;
    this.hero.setTexture(this.folkKey(kind, 0, step)).setPosition(h.x * TILE, h.y * TILE); this.dep(this.hero, 10 + Math.round(h.y * 4) / 4 * TILE / 10000 + 0.00004);
    const dx = cam.midPoint.x / TILE - h.x; if (moving && Math.abs(dx) > 0.3) this.hero.setFlipX(dx < 0);
    // dans l'eau : on ne voit que le haut du corps, et des ronds dans l'eau
    // sur l'eau profonde : un radeau (ou une pirogue) sous le chef
    if (!this.raft) { const c = document.createElement('canvas'); c.width = 22; c.height = 8; const g = c.getContext('2d')!; g.fillStyle = '#3a2416'; g.beginPath(); g.moveTo(0, 1); g.lineTo(22, 1); g.lineTo(19, 7); g.lineTo(3, 7); g.closePath(); g.fill(); g.fillStyle = '#8a6038'; g.fillRect(1, 1, 20, 2); g.fillStyle = '#b08050'; g.fillRect(2, 1, 18, 1); g.fillStyle = '#5a3a22'; g.fillRect(4, 4, 14, 1); g.fillStyle = 'rgba(200,230,240,0.85)'; g.fillRect(2, 7, 18, 1); this.textures.addCanvas('raft', c); this.raft = this.add.image(0, 0, 'raft').setOrigin(0.5, 1); }
    // dans le bateau : la coque passe devant ses jambes (il est assis dedans)
    this.dep(this.raft.setVisible(this.sim.heroBoat).setPosition(h.x * TILE, h.y * TILE + 2), this.hero.depth + 0.000001);
    this.hero.setCrop(0, 0, 22, this.sim.heroWading ? (kind === 'cavalier' ? 14 : 11) : 22).setY(h.y * TILE - (this.sim.heroBoat ? 2 : 0));
    // en vol (mode développeur) : il plane au-dessus du sol, avec son ombre en dessous
    const fly = this.sim.heroStats().fly;
    if (fly) {
      if (!this.textures.exists('flyshadow')) { const c = document.createElement('canvas'); c.width = 16; c.height = 6; const g = c.getContext('2d')!; g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(8, 3, 7.5, 2.6, 0, 0, 7); g.fill(); this.textures.addCanvas('flyshadow', c); }
      if (!this.flyShadow) this.flyShadow = this.add.image(0, 0, 'flyshadow');
      const bob = Math.sin(this.time.now / 260) * 2;
      this.hero.setY(h.y * TILE - 16 + bob); this.dep(this.hero, 9000); // au-dessus de tout
      this.flyShadow.setVisible(true).setPosition(h.x * TILE, h.y * TILE - 1).setScale(1 - bob * 0.05).setDepth(10 + h.y * TILE / 10000);
      this.hero.setRotation(moving ? (this.hero.flipX ? -0.12 : 0.12) : 0);
    } else if (this.flyShadow) { this.flyShadow.setVisible(false); this.hero.setRotation(0); }
    // en ballon : la nacelle cache ses jambes, l'enveloppe au-dessus, la flamme du brûleur clignote
    const bal = this.sim.heroStats().balloon;
    if (bal) {
      const fr = Math.floor(this.time.now / 400) % 2, key = this.tex(`ballon:${fr}`, () => balloonSprite(fr));
      if (!this.balloonImg) this.balloonImg = this.add.image(0, 0, key).setOrigin(0.5, 1);
      this.hero.setCrop(0, 0, 22, 16).setRotation(0);
      this.balloonImg.setTexture(key).setVisible(true).setPosition(h.x * TILE, this.hero.y + 5).setDepth(this.hero.depth + 0.000002);
    } else this.balloonImg?.setVisible(false);
    if (this.sim.heroStats().plane) { // en avion : le chef est aux commandes, on ne voit que l'appareil
      const fr = Math.floor(this.time.now / 90) % 2, key = this.tex(`avion:${fr}`, () => planeSprite(fr, true));
      if (!this.planeImg) this.planeImg = this.add.image(0, 0, key).setOrigin(0.5, 0.5);
      this.planeImg.setTexture(key).setVisible(true).setFlipX(this.hero.flipX).setPosition(h.x * TILE, this.hero.y - 12).setRotation(this.hero.rotation).setDepth(this.hero.depth); this.hero.setVisible(false);
    } else if (this.sim.heroStats().shuttle) { // la navette
      const fr = moving ? Math.floor(this.time.now / 80) % 2 : -1, big = this.sim.has('grandvaisseau'), key = this.tex(`navette:${fr}:${big}`, () => big ? starshipSprite(fr) : shuttleSprite(fr));
      if (!this.planeImg) this.planeImg = this.add.image(0, 0, key).setOrigin(0.5, 0.5);
      this.planeImg.setTexture(key).setVisible(true).setFlipX(this.hero.flipX).setPosition(h.x * TILE, this.hero.y - 14 + Math.sin(this.time.now / 400) * 1.2).setRotation(this.hero.rotation * 0.4).setDepth(this.hero.depth); this.hero.setVisible(false);
    } else if (this.sim.heroStats().dragon) { // à dos de dragon : les ailes battent plus vite quand il avance
      const fr = Math.floor(this.time.now / (moving ? 170 : 320)) % 2, key = this.tex(`dragon:${fr}`, () => dragonSprite(fr));
      if (!this.planeImg) this.planeImg = this.add.image(0, 0, key).setOrigin(0.5, 0.5);
      this.planeImg.setTexture(key).setVisible(true).setFlipX(this.hero.flipX).setPosition(h.x * TILE, this.hero.y - 14 + (fr ? 1.5 : 0)).setRotation(this.hero.rotation * 0.5).setDepth(this.hero.depth); this.hero.setVisible(false);
    } else { this.planeImg?.setVisible(false); this.hero.setVisible(true); }
    if ((this.sim.heroWading || this.sim.heroBoat) && moving && Math.random() < dt * 6) {
      if (!this.textures.exists('ripple')) { const c = document.createElement('canvas'); c.width = 12; c.height = 6; const g = c.getContext('2d')!; g.strokeStyle = 'rgba(216,238,244,0.85)'; g.lineWidth = 1; g.beginPath(); g.ellipse(6, 3, 5.5, 2.5, 0, 0, 7); g.stroke(); this.textures.addCanvas('ripple', c); }
      const r = this.add.image(h.x * TILE, h.y * TILE - 4, 'ripple').setScale(0.5).setDepth(this.hero.depth - 0.000001);
      this.tweens.add({ targets: r, scaleX: 2.4, scaleY: 2.4, alpha: 0, duration: 700, onComplete: () => r.destroy() });
    }
    // il donne un coup de main sur un chantier qu'il voit : de la poussière sur le chantier
    const hj = this.sim.heroJob;
    if (hj && this.time.now - this.helpAt > 350) { this.helpAt = this.time.now; this.dust.setParticleTint(0xe8d8a8); this.dust.explode(3, hj[0] * TILE, hj[1] * TILE - 6); }
    // il bute sur un obstacle : on le dit (pas trop souvent)
    const bump = this.sim.heroBump;
    if (bump) { this.bumpT += dt; if (this.bumpT > 0.7 && this.time.now - this.bumpAt > 4000) { this.bumpAt = this.time.now; this.bumpT = 0;
      this.floatText(h.x * TILE, h.y * TILE - 22, bump === 'eau' ? 'Trop profond !' : bump === 'montagne' ? 'Infranchissable !' : 'Limite du territoire', '#f0c890');
      if (bump === 'frontiere') this.host.toast(this.nearGate() ? 'Un éboulis bouche le col : touche-le pour le dégager.' : 'Ton chef ne va pas plus loin que le territoire du clan : agrandis le camp (touche-le) pour aller plus loin.'); } }
    else this.bumpT = 0;
    // le chef entre dans une région : on la présente (une fois)
    const reg = this.sim.regionOf(h.x, h.y);
    if (reg !== this.lastRegion) { if (this.lastRegion !== undefined && reg) this.host.region(reg); this.lastRegion = reg; }
  }
  /** Un sort est lancé : un anneau de lumière part du chef, et la vue saute au camp s'il y est revenu. */
  castFx(id: string) {
    const h = this.sim.s.hero; if (id === 'porte') this.cameras.main.centerOn(h.x * TILE, h.y * TILE - 24);
    const key = this.tex('ring', () => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; for (const [r, w, col] of [[42, 6, 'rgba(120,200,255,.35)'], [42, 2, 'rgba(230,250,255,.95)']] as const) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(48, 48, r, 0, 7); g.stroke(); } return c; });
    for (let k = 0; k < 3; k++) { const im = this.add.image(h.x * TILE, h.y * TILE - 6, key).setScale(0.1).setDepth(8500).setBlendMode(1); this.tweens.add({ targets: im, scaleX: 3.4 - k * 0.6, scaleY: 2.4 - k * 0.4, alpha: 0, delay: k * 130, duration: 900, ease: 'Cubic.out', onComplete: () => im.destroy() }); }
    this.dust.setParticleTint(0xc0e8ff); this.dust.explode(24, h.x * TILE, h.y * TILE - 8); this.syncBuildings(); this.fogDirty = true;
  }
  private bumpT = 0; private folkAt = 0;
  private helpAt = 0;
  private raft?: Phaser.GameObjects.Image;
  private bumpAt = -1e9;
  /** Frontière du territoire : un cercle de piquets en pointillés. */
  private terrG?: Phaser.GameObjects.Graphics;
  private terrR = -1;
  drawTerritory() {
    if (this.world.kind === 'proc' || this.sim.s.dev) { this.terrG?.clear(); this.terrR = -1; return; } // pas de frontière
    const r = this.sim.territory(); if (r === this.terrR) return; this.terrR = r;
    if (!this.terrG) this.terrG = this.add.graphics().setDepth(1.5);
    const g = this.terrG, [cx, cy] = this.sim.campCenter(); g.clear();
    const n = Math.round(r * 2 * Math.PI / 1.5);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, x = (cx + Math.cos(a) * r) * TILE, y = (cy + Math.sin(a) * r) * TILE;
      if (k % 2 === 0) { const a2 = (k + 1) / n * Math.PI * 2; g.lineStyle(2, 0xe8d090, 0.55).lineBetween(x, y, (cx + Math.cos(a2) * r) * TILE, (cy + Math.sin(a2) * r) * TILE); }
    }
  }

  // ------------------------------------------------------------------------------------------ boucle
  private prevMade = new Map<ItemId, number>();
  private lastSlow = 0;
  update(_t: number, dtMs: number) {
    if (!this.workers.length && this.paintQ.length) { const k = this.paintQ.pop()!, cx = k % 4096, cy = Math.floor(k / 4096); this.chunkWait.delete(k); const im = this.paintLocal(cx, cy); this.addChunk(cx, cy, im, true); putChunk(this.world.seed, cx, cy, im); }
    this.streamGround();
    const dt = Math.min(0.25, dtMs / 1000), s = this.sim.s, sim = this.sim;
    if (this.keys.size) { // la vue se déplace au clavier, dans tous les modes
      const k = this.keys, cam = this.cameras.main, v = 520 * dt / cam.zoom * (k.has('shift') ? 2.5 : 1);
      const dx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('q') || k.has('a') ? 1 : 0);
      const dy = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('z') || k.has('w') ? 1 : 0);
      if (dx || dy) cam.setScroll(cam.scrollX + dx * v, cam.scrollY + dy * v);
    }
    const campBefore = s.produced;
    for (const k of ITEM_ORDER) this.prevMade.set(k, campBefore[k] || 0);
    const jobsBefore = sim.pendingJobs();
    this.host.play(dt); this.drawPeril();
    if (sim.pendingJobs() !== jobsBefore) this.syncBuildings();
    // objets arrivés au camp : petit chiffre qui monte (de temps en temps)
    if (Math.random() < 0.5) for (const k of ITEM_ORDER) {
      const d = (s.produced[k] || 0) - (this.prevMade.get(k) || 0);
      if (d > 0) { const c = sim.camp; if (this.near(c.x, c.y)) this.floatText(c.x * TILE + 24 + (Math.random() - 0.5) * 20, c.y * TILE + 8, `+${Math.round(d)}`, '#f0e0b0', k); break; }
    }
    // bâtiments : rebond quand ils produisent, deux images en alternance quand ils travaillent
    const wf = Math.floor(this.time.now / 240) % 2, v = this.cameras.main.worldView, slow = this.time.now - this.lastSlow > 120;
    this.cull(this.visB.length === 0);
    for (const b of this.visB) {
      const e = this.bImgs.get(b.id); if (!e || !e.on) continue;
      const has = !!b.out; if (has && !e.had && b.x * TILE > v.x - 32 && b.x * TILE < v.right + 32) this.bump(b, e); e.had = has;
      if (this.isPath(b)) continue;
      // la texture ne change que si l'image d'animation change (ou de temps en temps pour camp, cercle, réserve)
      const f = this.working(b) ? wf : 0, dyn = b.type === 'camp' || b.type === 'cercle' || b.type === 'grandeforge' || b.type === 'remparts' || b.type === 'grandaqueduc' || b.type === 'canal' || !!BUILDINGS[b.type].flow || BUILDINGS[b.type].kind === 'ouvrage' || b.type === 'arbre' || b.type === 'cathedrale' || b.type === 'observatoire' || b.type === 'gare' || b.type === 'raffgeante' || b.type === 'tourtesla' || b.type === 'coeuratome' || b.type === 'arbremonde' || b.type === 'calculateur' || b.type === 'arcologie' || b.type === 'ascenseur' || b.type === 'terraformeur' || b.type === 'dyson' || b.type === 'porteetoiles' || b.type === 'forgetemps' || b.type === 'nouveaufeu' || b.type === 'tuyau' || b.type === 'voieferree' || b.type === 'voieunique' || b.type === 'ressortier' || b.type === 'reserve' || b.type === 'ruine';
      if (f !== e.f || (dyn && slow)) { e.f = f; const key = this.keyOf(b, f); if (key !== e.key) { e.img.setTexture(key); e.key = key; } }
    }
    // sentiers animés : les traces de pas avancent
    const pf = Math.floor(this.time.now / 260 * sim.mult('path')) % 4;
    if (pf !== this.pathFrame) {
      this.pathFrame = pf;
      for (const b of this.visB) if (this.isPath(b)) { const e = this.bImgs.get(b.id); if (e) { const k = this.keyOf(b, 0); if (k !== e.key) { e.img.setTexture(k); e.key = k; } } }
    }
    this.drawItems();
    { const m = this.mode, L = this.leys ||= new LeyLayer(this, this.world.seed, TILE); L.draw(sim.arcane, m.kind === 'build' && BUILDINGS[m.type].kind === 'harp'); }
    this.drawCaravans(); this.drawTrains(); this.drawWires(); this.drawNight(); this.drawBeams(); this.drawDrones(); this.drawRockets();
    if (this.sim.flora) (this.forest ||= new FloraLayer(this, this.sim, (k, mk) => this.tex(k, mk))).draw(this.visB);
    this.drawPeople(dt);
    this.drawHero(dt);
    this.drawTerritory();
    // moins souvent : pastilles, barres de chantier, arbres, brouillard, ambiance
    if (this.time.now - this.lastSlow > 120) { this.lastSlow = this.time.now; this.drawStatus(); this.drawRunes(); this.drawMarks(); { const on = ['build', 'paste', 'move'].includes(this.mode.kind); if (on || this.ghostOn) { this.ghostOn = on; for (const b of this.visB) { const e = this.bImgs.get(b.id); if (e) e.img.setAlpha(b.job?.k === 'build' && !b.job.to ? 0.4 : this.ghosted(b, e) ? 0.35 : 1); } } } if (this.plan.length) this.drawPlan(); }
    this.drawJobs();
    this.streamTrees();
    this.fogFollow();
    if (this.grid?.visible) { const c = this.cameras.main.midPoint; this.grid.setPosition((Math.floor(c.x / TILE) - 80) * TILE, (Math.floor(c.y / TILE) - 80) * TILE); }
    if (this.fogDirty && this.time.now - this.fogAt > 350) { this.fogAt = this.time.now; this.drawFog(); }
    if (this.flame) this.flame.frequency = s.stage >= 2 || sim.projectDone ? 60 : 900;
    { const c = sim.camp, cam = this.cameras.main, d = Math.hypot(cam.midPoint.x - (c.x + 1.5) * TILE, cam.midPoint.y - (c.y + 1.5) * TILE) / TILE;
      setFire((s.stage >= 2 ? 1 : 0.35) * Math.max(0, 1 - d / 18) * Math.min(1, cam.zoom / this.baseZoom)); }
    this.drawSelection();
  }
  private forest?: FloraLayer;
  /** Cette case est-elle à l'écran ? */
  sees(x: number, y: number) { const v = this.cameras.main.worldView; return x * TILE > v.x && x * TILE < v.right && y * TILE > v.y && y * TILE < v.bottom; }
  private drawItems() {
    let n = 0;
    for (const b of this.visB) {
      if (!b.item) continue;
      let img = this.itemPool[n];
      if (!img) { img = this.add.image(0, 0, `i:${b.item}`).setDepth(6); this.itemPool.push(img); }
      const hub = b.type === 'carrefour' || b.type === 'trieur' || b.type === 'tropplein';
      const t = Math.min(1, b.t || 0), sh = hub ? 's' : this.pathShape.get(b.id) || 's', dir = hub ? (b.from ?? 0) : b.dir;
      let px: number, py: number;
      if (sh === 's') { px = b.x * TILE + 8 + DX[dir] * (t - 0.5) * TILE; py = b.y * TILE + 8 + DY[dir] * (t - 0.5) * TILE; }
      else { // quart de cercle : de l'entrée (côté) vers la sortie (avant)
        const side = sh === 'l' ? (dir + 3) % 4 : (dir + 1) % 4;
        const cxp = b.x * TILE + 8 + (DX[side] + DX[dir]) * 8, cyp = b.y * TILE + 8 + (DY[side] + DY[dir]) * 8;
        const ax = -DX[dir] * 8, ay = -DY[dir] * 8, bx = -DX[side] * 8, by = -DY[side] * 8, a = t * Math.PI / 2;
        px = cxp + ax * Math.cos(a) + bx * Math.sin(a); py = cyp + ay * Math.cos(a) + by * Math.sin(a);
      }
      if (hub) { px = b.x * TILE + 8 + (px - b.x * TILE - 8) * 0.6; py = b.y * TILE + 8 + (py - b.y * TILE - 8) * 0.6; }
      if (img.texture.key !== `i:${b.item}`) img.setTexture(`i:${b.item}`);
      this.dep(img.setVisible(true).setPosition(px, py), hub ? 10 + (b.y + 1) * TILE / 10000 + 0.00003 : 6);
      n++;
    }
    // croisements (un objet par axe) et passerelles (le premier objet qui attend)
    const put = (it: ItemId, x: number, y: number, depth: number) => {
      let img = this.itemPool[n]; if (!img) { img = this.add.image(0, 0, `i:${it}`); this.itemPool.push(img); }
      if (img.texture.key !== `i:${it}`) img.setTexture(`i:${it}`);
      this.dep(img.setVisible(true).setPosition(x, y), depth); n++;
    };
    for (const b of this.visB) {
      for (const sl of [b.ja, b.jb]) if (sl) put(sl.i, b.x * TILE + 8 + DX[sl.d] * (sl.t - 0.5) * TILE, b.y * TILE + 8 + DY[sl.d] * (sl.t - 0.5) * TILE - (sl.d % 2 ? 3 : 0), 10 + (b.y + 1) * TILE / 10000 + 0.00003);
      if (b.q?.length) put(b.q[0], b.x * TILE + 8, b.y * TILE - 2, 10 + (b.y + 1) * TILE / 10000 + 0.00003);
    }
    for (let i = n; i < this.itemPool.length; i++) { if (!this.itemPool[i].visible) break; this.itemPool[i].setVisible(false); }
  }
  /** Les caravanes des comptoirs, sur la piste entre le comptoir et le camp (seulement celles qu'on voit). */
  private carImgs = new Map<number, Phaser.GameObjects.Image>();
  private drawCaravans() {
    const s = this.sim.s, c = this.sim.camp, v = this.cameras.main.worldView, used = new Set<number>(), fr = Math.floor(this.time.now / 220) % 2;
    for (const b of s.buildings) {
      if (BUILDINGS[b.type].kind !== 'depot' || !b.car || b.job?.k === 'build') continue;
      const car = b.car; if (car.ph === 'camp' || (car.ph === 'retour' && car.t <= 0)) continue;
      const trip = this.sim.haulTrip(b), hl = haulOf(BUILDINGS[b.type]), f = Math.max(0, Math.min(1, 1 - car.t / trip)), k = car.ph === 'aller' ? f : 1 - f;
      if (!isFinite(trip)) continue;
      const [px, py] = this.sim.routeAt(b, k), [qx] = this.sim.routeAt(b, Math.min(1, k + 0.01));
      const x = px * TILE, y = py * TILE + TILE * 0.6, right = car.ph === 'aller' ? qx >= px : qx < px;
      if (x < v.x - 40 || x > v.right + 40 || y < v.y - 40 || y > v.bottom + 40) continue;
      used.add(b.id);
      const veh = hl.fly ? 'avion' : b.type === 'relais' ? 'camion' : 'boeuf', key = this.tex(`car:${veh}:${fr}`, () => veh === 'avion' ? planeSprite(fr) : veh === 'camion' ? truckSprite(fr) : caravanSprite(fr));
      let img = this.carImgs.get(b.id); if (!img) { img = this.add.image(0, 0, key).setOrigin(0.5, 1); this.carImgs.set(b.id, img); }
      img.setTexture(key).setVisible(true).setPosition(x, y).setFlipX(!right); this.dep(img, 10 + y / 10000);
      if (hl.fly) { // en vol : il monte au décollage, plane, redescend ; son ombre court au sol
        const alt = 34 * Math.min(1, Math.min(k, 1 - k) * 8), [q0x, q0y] = this.sim.routeAt(b, 0), [q1x, q1y] = this.sim.routeAt(b, 1), a = Math.atan2(q1y - q0y, Math.abs(q1x - q0x)) * (car.ph === 'aller' ? 1 : -1) * 0.5;
        img.setY(y - alt).setRotation(right ? a : -a); this.dep(img, 8990);
        const sk = this.tex('pshadow', () => { const c = document.createElement('canvas'); c.width = 34; c.height = 10; const g = c.getContext('2d')!; g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(17, 5, 16, 4, 0, 0, 7); g.fill(); return c; });
        let sh = this.carImgs.get(-b.id); if (!sh) { sh = this.add.image(0, 0, sk); this.carImgs.set(-b.id, sh); } used.add(-b.id); sh.setVisible(true).setPosition(x, y); this.dep(sh, 10 + y / 10000);
      }
    }
    for (const [id, img] of this.carImgs) if (!used.has(id)) img.setVisible(false);
  }
  /** Les trains en route : la locomotive et chacun de ses wagons suivent la voie (seulement ce qu'on voit). */
  private trainImgs = new Map<string, Phaser.GameObjects.Image>();
  private drawTrains() {
    const v = this.cameras.main.worldView, used = new Set<string>(), fr = Math.floor(this.time.now / 180) % 2;
    for (const t of this.sim.s.trains || []) {
      const loaded = Object.keys(t.load).length > 0;
      for (let n = 0; n <= Math.min(t.wag, 8); n++) {
        // chaque véhicule a sa place sur la voie, derrière la locomotive : il prend le virage quand il y arrive
        const c = this.sim.trainCar(t, n * 0.95); if (!c) continue;
        const [px, py, ang] = c, x = px * TILE, y = py * TILE;
        if (x < v.x - 40 || x > v.right + 40 || y < v.y - 40 || y > v.bottom + 40) continue;
        const kind = n ? 'wagon' : t.loco, d8 = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8, id = `${t.id}:${n}`; used.add(id);
        const f = n ? 0 : fr, key = this.tex(`rc:${kind}:${d8}:${+loaded}:${f}`, () => railCarSprite(kind, d8, loaded, f));
        let img = this.trainImgs.get(id); if (!img) { img = this.add.image(0, 0, key).setOrigin(0.5, 17 / 30); this.trainImgs.set(id, img); }
        img.setTexture(key).setVisible(true).setPosition(x, y); this.dep(img, 9.5 + y / 100000);
      }
    }
    for (const [id, img] of this.trainImgs) if (!used.has(id)) img.setVisible(false);
  }
  /** Colonnes de lumière des cités perdues pas encore restaurées : elles percent le brouillard, on les voit de loin. */
  private beams = new Map<string, Phaser.GameObjects.Image>();
  private drawBeams() {
    const v = this.cameras.main.worldView;
    for (const p of this.world.places) {
      if (!PLACES[p.id].city) continue; const x = (p.x + 2.5) * TILE, y = (p.y + 4) * TILE, on = !this.sim.s.restored.includes(p.id) && x > v.x - 60 && x < v.right + 60 && y > v.y - 20 && y < v.bottom + 420;
      let im = this.beams.get(p.id); if (!im) { if (!on) continue; im = this.add.image(x, y, this.tex('beam', beamSprite)).setOrigin(0.5, 1).setDepth(9600).setBlendMode(1); this.beams.set(p.id, im); }
      im.setVisible(on).setDisplaySize(70 + 6 * Math.sin(this.time.now / 700), 430).setAlpha(0.55 + 0.15 * Math.sin(this.time.now / 900 + p.x));
    }
  }
  /** Portée d'un bâtiment, sur la carte : cases récoltées, poteaux branchés, longueur d'un pont, distance à tenir avec les maisons. */
  private drawReach(g: Phaser.GameObjects.Graphics, t: BuildingId, x: number, y: number, dir: number) {
    const d = BUILDINGS[t], fp = footprint(t, dir), box = (r: number, col: number) => { const X = (x - r) * TILE, Y = (y - r) * TILE, w = (fp.w + 2 * r) * TILE, h = (fp.h + 2 * r) * TILE; g.fillStyle(col, 0.08).fillRect(X, Y, w, h); g.lineStyle(1, col, 0.6).strokeRect(X, Y, w, h); };
    if (d.radius && d.kind === 'extractor') box(d.radius, 0x8ad060);
    if (d.kind === 'pole') { box(d.reach!, 0x70c8ff); g.lineStyle(1, 0xf8e060, 0.35).strokeCircle(x * TILE + 8, y * TILE + 8, d.wire! * TILE); }
    if (d.away) box(d.away, 0xe07050);
    if (d.radius && (d.kind === 'aura' || t === 'paratonnerre' || t === 'grandmat')) box(this.sim.auraR(t), 0xffc060);
    if (d.gun) { const c = [(x + fp.w / 2) * TILE, (y + fp.h / 2) * TILE] as const, r = (this.sim.flora?.rangeOf(d) || d.gun.range) * TILE; g.fillStyle(0xff7050, 0.07).fillCircle(c[0], c[1], r).lineStyle(1, 0xff7050, 0.6).strokeCircle(c[0], c[1], r); if (d.gun.min) g.lineStyle(1, 0xff7050, 0.35).strokeCircle(c[0], c[1], d.gun.min * TILE); }
    if (d.kind === 'totem') box(d.radius!, 0xf0d060);
    if (d.kind === 'canal' && d.reach) box(d.reach, 0x50b0f0);
    if (d.kind === 'canal' && d.range) { g.lineStyle(1, 0x50b0f0, 0.7); for (let k = 0; k < 4; k++) g.lineBetween(x * TILE + 8, y * TILE + 8, (x + DX[k] * d.range) * TILE + 8, (y + DY[k] * d.range) * TILE + 8); }
    if (d.kind === 'ouvrage') { const r = this.sim.lfx('vine') || this.sim.lfx('quiet'); if (r && r < 900) box(r, 0x90f0a0); }
    if (d.kind === 'hive') box(d.reach!, 0x60f0d0);
    if (d.kind === 'bridge' && d.range) { g.lineStyle(1, 0xc8b890, 0.7).lineBetween(x * TILE + 8, y * TILE + 8, (x + DX[dir] * d.range) * TILE + 8, (y + DY[dir] * d.range) * TILE + 8); }
  }
  /** Fusées des pas de tir (au repos, qui montent, qui redescendent) et câble de l'Ascenseur, qui file hors de la vue. */
  private rkImgs = new Map<number, Phaser.GameObjects.Image>(); private cable?: Phaser.GameObjects.Graphics; private smokeAt = 0;
  private drawRockets() {
    const used = new Set<number>(), v = this.cameras.main.worldView; let lift: Building | null = null;
    for (const b of this.sim.s.buildings) {
      if (b.type === 'ascenseur') lift = b; if (BUILDINGS[b.type].kind !== 'pad' || b.job?.k === 'build') continue;
      const r = b.rk, x = (b.x + 2) * TILE, y0 = (b.y + 4) * TILE - 15, ph = r?.ph || 'sol', k = Math.min(1, (r?.t || 0) / 12), h = ph === 'monte' ? Math.pow(k * 1.25, 3) * 1500 : ph === 'descend' ? Math.pow(Math.max(0, (1 - k) * 1.25), 3) * 1500 : 0;
      if (x < v.x - 40 || x > v.right + 40 || y0 < v.y - 60 || y0 - h > v.bottom + 90) continue; used.add(b.id);
      const f = ph === 'sol' || (ph === 'descend' && k > 0.98) ? 0 : 1 + Math.floor(this.time.now / 70) % 2, key = this.tex(`rocket:${f}`, () => rocketSprite(f));
      let img = this.rkImgs.get(b.id); if (!img) { img = this.add.image(0, 0, key).setOrigin(0.5, 70 / 110); this.rkImgs.set(b.id, img); }
      img.setTexture(key).setVisible(true).setPosition(x + (f ? (Math.random() - 0.5) * 0.8 : 0), y0 - h); this.dep(img, h > 4 ? 8990 : 10 + (b.y + 4) * TILE / 10000 + 0.00002);
      if (f && h < 130 && this.time.now - this.smokeAt > 70) { this.smokeAt = this.time.now; this.dust.setParticleTint(0xf0f0f4); this.dust.explode(6, x + (Math.random() - 0.5) * 40, y0 + 4); }
    }
    for (const [id, img] of this.rkImgs) if (!used.has(id)) img.setVisible(false);
    const g = this.cable ||= this.add.graphics().setDepth(8800); g.clear();
    if (lift && this.sim.elevator) { const x = lift.x * TILE - 20 + 71, y = (lift.y + 7) * TILE - 222, t = this.time.now / 1000; if (x > v.x - 20 && x < v.right + 20 && y > v.y) { g.lineStyle(3, 0xe8f0f8, 0.9).lineBetween(x, y, x, v.y - 10); g.lineStyle(1, 0x60e0ff, 0.8).lineBetween(x, y, x, v.y - 10); for (let q = 0; q < 3; q++) { const u = ((t * 0.09 + q / 3) % 1) * 900, up = q % 2 === 0, cy = y + 40 - (up ? u : 900 - u); if (cy < y) { g.fillStyle(0x3a4660, 1).fillRect(x - 6, cy - 9, 12, 16); g.fillStyle(0xf8dc88, 1).fillRect(x - 4, cy - 6, 8, 4); g.fillStyle(0xf08040, 1).fillRect(x - 6, cy + 4, 12, 3); } } } }
  }
  /** Le péril se voit : l'air change de couleur, et des cendres, des flocons, des feuilles ou des éclats traversent la vue. */
  private bornAt = 0; private perilG?: Phaser.GameObjects.Graphics;
  private drawPeril() {
    const wd = this.sim.s.wid, st = wd ? this.sim.storm : 0; if (!st || !wd) { this.perilG?.clear(); return; }
    const g = this.perilG ||= this.add.graphics().setDepth(8990), v = this.cameras.main.worldView, t = this.time.now / 1000, C = { orbite: 0xd8dee8, cendre: 0x3a2c28, givre: 0xffffff, foudre: 0xb0a0ff, verdance: 0xd060b0, selve: 0xa8d030 }[wd]; g.clear(); g.fillStyle(PERILS[wd].color, 0.05 + 0.025 * st + 0.03 * Math.sin(t * 1.7)).fillRect(v.x, v.y, v.width, v.height);
    const n = Math.min(260, Math.floor(v.width * v.height / 2600)) * (0.5 + st * 0.12); for (let k = 0; k < n; k++) { const a = Math.sin(k * 127.1) * 43758.5, b = Math.sin(k * 311.7) * 24634.6, r1 = a - Math.floor(a), r2 = b - Math.floor(b), sp = wd === 'givre' ? 190 : wd === 'orbite' ? 420 : wd === 'foudre' ? 260 : 46, dx = wd === 'givre' ? 1.5 : wd === 'orbite' ? 0.7 : wd === 'foudre' ? -0.4 : 0.35, d = t * sp * (0.7 + r2 * 0.6), x = v.x + ((r1 * v.width + d * dx) % v.width + v.width) % v.width, y = v.y + (r2 * v.height + d) % v.height; if (wd === 'givre' || wd === 'foudre' || wd === 'orbite') g.lineStyle(wd === 'orbite' ? 1.6 : 1, C, wd === 'orbite' ? 0.35 : 0.5).lineBetween(x, y, x - dx * 7, y - 7); else g.fillStyle(C, 0.75).fillRect(x + Math.sin(t * 2 + k) * 4, y, 1 + r1 * 2, 1 + r1 * 1.6); }
    if (wd === 'cendre' && Math.random() < 0.02) this.cameras.main.shake(260, 0.0016 * st);
  }
  /** La foudre tombe : un éclair, et l'écran qui blanchit un instant. */
  private strike(tx: number, ty: number, rod: boolean) {
    if (this.sim.s.wid === 'orbite') { this.debris(tx, ty, rod); return; }
    const x = tx * TILE, y = ty * TILE - (rod ? 66 : 4), v = this.cameras.main.worldView; if (!v.contains(x, y)) return; const g = this.add.graphics().setDepth(9500); let px = x + (Math.random() - 0.5) * 60, py = v.y - 10; const pts: [number, number][] = [[px, py]]; for (let k = 1; k <= 9; k++) { const u = k / 9; px += (x - px) * (k === 9 ? 1 : 0.3) + (k === 9 ? 0 : (Math.random() - 0.5) * 26); py = v.y - 10 + (y - v.y + 10) * u; pts.push([px, py]); }
    for (const [w, c, a] of [[5, 0x9080ff, 0.35], [1.8, 0xffffff, 1]] as const) { g.lineStyle(w, c, a).beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.strokePath(); } this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    this.cameras.main.flash(90, 150, 150, 220); this.dust.setParticleTint(rod ? 0xfff080 : 0xff9060); this.dust.explode(rod ? 8 : 16, x, y);
  }
  /** Un débris tombe ; un Gardien le touche avant le sol. */
  private debris(tx: number, ty: number, shot: boolean) {
    const x = tx * TILE, y = ty * TILE, v = this.cameras.main.worldView; if (!v.contains(x, y)) return; const im = this.add.image(x + 150, y - 210, 'dot').setScale(4).setTint(0xffc080).setDepth(9500), stop = shot ? 0.62 : 1;
    this.tweens.add({ targets: im, x: x + 150 * (1 - stop), y: y - 210 * (1 - stop), angle: 300, duration: 520 * stop, ease: 'Quad.in', onComplete: () => { this.dust.setParticleTint(shot ? 0x80f0ff : 0xffa060); this.dust.explode(18, im.x, im.y); if (shot) { const g = this.add.graphics().setDepth(9499).lineStyle(1.6, 0x80f0ff, 0.9).lineBetween(x, y - 20, im.x, im.y); this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() }); } else this.cameras.main.shake(120, 0.002); im.destroy(); } });
  }
  /** Une voile quitte un canon : un trait d'or vers le ciel. */
  sailShot(b: Building) { const v = this.cameras.main.worldView, x = (b.x + 2.9) * TILE, y = (b.y + 3) * TILE - 82; if (!v.contains(x, y)) return; const key = this.tex('sailfx', () => { const c = document.createElement('canvas'); c.width = 9; c.height = 9; const g = c.getContext('2d')!; g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(4.5, 0); g.lineTo(9, 4.5); g.lineTo(4.5, 9); g.lineTo(0, 4.5); g.fill(); g.fillStyle = '#fff'; g.fillRect(4, 3, 2, 2); return c; }); const i = this.add.image(x, y, key).setDepth(8995); this.tweens.add({ targets: i, x: x + 190, y: y - 560, scale: 0.4, alpha: 0.2, duration: 900, ease: 'Quad.easeIn', onComplete: () => i.destroy() }); }
  /** Drones en vol : la caisse pend dessous à l'aller, ils rentrent à vide ; leur ombre court au sol. */
  private dronePool: { d: Phaser.GameObjects.Image; i: Phaser.GameObjects.Image; s: Phaser.GameObjects.Image }[] = [];
  private drawDrones() {
    const fl = this.sim.s.fl, v = this.cameras.main.worldView; let n = 0;
    if (fl?.length && this.cameras.main.zoom > 0.6) {
      const fr = Math.floor(this.time.now / 60) % 2, key = this.tex(`drone:${fr}`, () => droneSprite(fr)), sk = this.tex('dshadow', () => { const c = document.createElement('canvas'); c.width = 12; c.height = 5; const g = c.getContext('2d')!; g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(6, 2.5, 5.5, 2, 0, 0, 7); g.fill(); return c; });
      for (const f of fl) {
        const k = Math.min(2, f.t / f.d), go = k < 1, u = go ? k : 2 - k, e = u * u * (3 - 2 * u), x = (f.x0 + (f.x1 - f.x0) * e) * TILE, y = (f.y0 + (f.y1 - f.y0) * e) * TILE;
        if (x < v.x - 20 || x > v.right + 20 || y < v.y - 10 || y > v.bottom + 40) continue;
        let p = this.dronePool[n]; if (!p) { p = { d: this.add.image(0, 0, key).setDepth(8980), i: this.add.image(0, 0, `i:${f.it}`).setDepth(8979).setScale(0.8), s: this.add.image(0, 0, sk).setDepth(8900) }; this.dronePool.push(p); }
        n++; const alt = 12 + 12 * Math.min(1, Math.min(u, 1 - u) * 5) + Math.sin(this.time.now / 170 + f.h + n) * 1.2;
        p.d.setTexture(key).setVisible(true).setPosition(x, y - alt); p.s.setVisible(true).setPosition(x, y);
        if (go) { if (p.i.texture.key !== `i:${f.it}`) p.i.setTexture(`i:${f.it}`); p.i.setVisible(true).setPosition(x, y - alt + 7); } else p.i.setVisible(false);
      }
    }
    for (let i = n; i < this.dronePool.length; i++) { const p = this.dronePool[i]; if (!p.d.visible) break; p.d.setVisible(false); p.i.setVisible(false); p.s.setVisible(false); }
  }
  /** Marques des machines programmées ou servies par drones, au coin opposé des runes. */
  private markPool: Phaser.GameObjects.Image[] = [];
  private drawMarks() {
    let n = 0; const put = (k: 'lg' | 'dr' | 'off', x: number, y: number) => { const key = this.tex(`mark:${k}`, () => progMark(k)); let img = this.markPool[n++]; if (!img) { img = this.add.image(0, 0, key).setDepth(1307).setScale(0.72); this.markPool.push(img); } img.setTexture(key).setVisible(true).setPosition(x, y); };
    for (const b of this.visB) { if (!b.lg && !b.dr) continue; const fp = footprint(b.type, b.dir), y = (b.y + fp.h) * TILE - 5; if (b.lg) put(b.off ? 'off' : 'lg', b.x * TILE + 4, y); if (b.dr) put('dr', b.x * TILE + (b.lg ? 13 : 4), y); }
    for (let i = n; i < this.markPool.length; i++) this.markPool[i].setVisible(false);
  }
  /** Runes gravées : une petite marque lumineuse au coin des machines qu'on voit. */
  private runePool: Phaser.GameObjects.Image[] = [];
  private drawRunes() {
    let n = 0;
    for (const b of this.visB) {
      if (!b.ru) continue; const r = b.ru, fp = footprint(b.type, b.dir), key = this.tex(`rune:${r}`, () => runeMark(RUNES[r].color, RUNE_IDS.indexOf(r)));
      let img = this.runePool[n++]; if (!img) { img = this.add.image(0, 0, key).setDepth(1308); this.runePool.push(img); }
      img.setTexture(key).setVisible(true).setScale(0.72).setPosition((b.x + fp.w) * TILE - 4, (b.y + fp.h) * TILE - 5).setAlpha(this.sim.manaK > 0.3 ? 0.85 + 0.15 * Math.sin(this.time.now / 300 + b.id) : 0.35);
    }
    for (let i = n; i < this.runePool.length; i++) this.runePool[i].setVisible(false);
  }
  /** Pastilles au-dessus des bâtiments à l'arrêt (sortie pleine, il manque quelque chose) ou marqués. */
  private drawStatus() {
    for (const b of this.visB) {
      const e = this.bImgs.get(b.id); if (!e || !e.on) continue;
      let k: string | null = null;
      if (b.job?.k === 'del') k = 'del';
      else if (!b.job && b.why && (b.stall || 0) > 2.5) k = b.why;
      if (k) {
        if (!e.badge) e.badge = this.add.image(0, 0, `badge:${k}`).setDepth(1310);
        const top = this.isPath(b) ? b.y * TILE : b.y * TILE - 14;
        e.badge.setTexture(`badge:${k}`).setVisible(true).setPosition(b.x * TILE + 8 + 6, top + Math.sin(this.time.now / 300) * 1);
      } else e.badge?.setVisible(false);
    }
  }
  /** Barres d'avancement des chantiers, améliorations, démontages et arbres à abattre. */
  private drawJobs() {
    const g = this.jobG; g.clear();
    const bar = (x: number, y: number, f: number, col: number) => { g.fillStyle(0x14110d, 0.85).fillRect(x - 8, y, 16, 3); g.fillStyle(col, 1).fillRect(x - 7, y + 1, Math.max(1, 14 * f), 1); };
    for (const b of this.visB) if (b.job) {
      const n = footprint(b.type, b.dir).w, f = 1 - b.job.w / b.job.total;
      bar(b.x * TILE + n * 8, this.isPath(b) ? b.y * TILE + 2 : b.y * TILE - 12, f, b.job.k === 'del' ? 0xf06c5c : 0xf2b84b);
    }
    for (const c of this.sim.s.cut) { const x = c.i % W, y = Math.floor(c.i / W); if (c.w < 2.5) bar(x * TILE + 8, y * TILE - 22, 1 - c.w / 2.5, 0xf06c5c); }
  }
  private drawSelection() {
    const g = this.selG; g.clear();
    if (this.selected && this.sim.s.buildings.includes(this.selected)) {
      const b = this.selected; g.lineStyle(1, 0xf2b84b, 0.95);
      const ts = this.sim.tiles(b.type, b.x, b.y, b.dir), has = new Set(ts.map(([x, y]) => `${x},${y}`)); // seulement le tour du bâtiment
      for (const [x, y] of ts) { const X = x * TILE, Y = y * TILE, e = TILE; if (!has.has(`${x},${y - 1}`)) g.lineBetween(X, Y, X + e, Y); if (!has.has(`${x},${y + 1}`)) g.lineBetween(X, Y + e, X + e, Y + e); if (!has.has(`${x - 1},${y}`)) g.lineBetween(X, Y, X, Y + e); if (!has.has(`${x + 1},${y}`)) g.lineBetween(X + e, Y, X + e, Y + e); }
      this.drawReach(g, b.type, b.x, b.y, b.dir);
    }
    if (this.mode.kind === 'build' && this.lastHover && this.ghost.visible) this.drawReach(g, this.mode.type, this.lastHover.x, this.lastHover.y, this.dir);
    if (this.mode.kind === 'copy' && this.remRect) {
      const r = this.remRect, x0 = Math.min(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), x1 = Math.max(r.x0, r.x1), y1 = Math.max(r.y0, r.y1);
      g.fillStyle(0x6cb0f0, 0.14).fillRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
      g.lineStyle(1, 0x6cb0f0, 0.95).strokeRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
    }
    if (this.mode.kind === 'paste' && this.clip && this.lastHover) {
      for (const it of this.clipAt(this.lastHover.x, this.lastHover.y)) {
        const ok = this.sim.canPlace(it.type, it.x, it.y, true, it.dir).ok && !this.sim.tiles(it.type, it.x, it.y, it.dir).some(([a, b]) => !!this.planAt(a, b));
        for (const [x, y] of this.sim.tiles(it.type, it.x, it.y, it.dir)) g.fillStyle(ok ? 0x6cf08c : 0xf06c5c, 0.28).fillRect(x * TILE, y * TILE, TILE, TILE);
        if (HAS_DIR(BUILDINGS[it.type].kind)) { const [ox, oy] = this.sim.outTile({ x: it.x, y: it.y } as Building, it.type, it.dir); g.fillStyle(0xffffff, 0.6).fillRect(ox * TILE + 6 - DX[it.dir] * 6, oy * TILE + 6 - DY[it.dir] * 6, 4, 4); }
      }
    }
    if (this.mode.kind === 'remove') {
      for (const id of this.remSel.b) { const b = this.sim.byId.get(id); if (!b) continue; for (const [x, y] of this.sim.tiles(b.type, b.x, b.y, b.dir)) g.fillStyle(0xf06c5c, 0.25).fillRect(x * TILE, y * TILE, TILE, TILE); }
      for (const i of this.remSel.t) g.fillStyle(0xf06c5c, 0.25).fillRect((i % W) * TILE, Math.floor(i / W) * TILE, TILE, TILE);
      if (this.remRect) {
        const r = this.remRect, x0 = Math.min(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), x1 = Math.max(r.x0, r.x1), y1 = Math.max(r.y0, r.y1);
        g.fillStyle(0xf06c5c, 0.12).fillRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
        g.lineStyle(1, 0xf06c5c, 0.9).strokeRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
      }
    }
  }

  // ------------------------------------------------------------------------------------------ commandes
  setMode(m: Mode) {
    if (this.mode.kind === 'remove' && m.kind !== 'remove') this.clearRemove();
    this.mode = m;
    this.grid?.setVisible(m.kind === 'build' || m.kind === 'remove' || m.kind === 'copy' || m.kind === 'paste');
    if (m.kind !== 'paste') this.selG?.clear();
    this.ghost.setVisible(false); this.ghostArrow.setVisible(false);
    if (m.kind !== 'harvest') this.select(null);
    this.updateGhost();
  }
  /** Tourner le sens de pose (mode construction). */
  rotateDir() { this.dir = ((this.dir + 1) % 4) as Dir; this.updateGhost(); }
  select(b: Building | null) { this.selected = b; if (b) this.dir = b.dir; this.host.select(b); }
  centerOn(x: number, y: number) { this.cameras.main.pan(x * TILE + 8, y * TILE + 8, 400, 'Sine.easeInOut'); }
  // démolition par zone
  private toggleRemove(x: number, y: number, only?: boolean) {
    const b = this.sim.at(x, y), i = y * W + x;
    if (b && this.sim.canRemove(b)) { if (this.remSel.b.has(b.id) && only === undefined) this.remSel.b.delete(b.id); else this.remSel.b.add(b.id); this.styleJob(b, this.bImgs.get(b.id)!); return true; }
    if (!b && nodeAt(this.world, x, y) === 'arbre' && this.sim.isSeen(x, y)) { if (this.remSel.t.has(i) && only === undefined) this.remSel.t.delete(i); else this.remSel.t.add(i); this.tintTree(i); return true; }
    return false;
  }
  get removeCount() { return this.remSel.b.size + this.remSel.t.size; }
  confirmRemove() {
    let n = 0;
    this.pushUndo({ k: 'del', ids: [...this.remSel.b], trees: [...this.remSel.t] });
    for (const id of this.remSel.b) { const b = this.sim.byId.get(id); if (b) { this.sim.markRemove(b); n++; } }
    for (const i of this.remSel.t) { if (this.sim.markCut(i % W, Math.floor(i / W))) n++; }
    const trees = [...this.remSel.t];
    this.remSel.b.clear(); this.remSel.t.clear();
    for (const i of trees) this.tintTree(i);
    this.syncBuildings(); sfx.remove(); this.host.removeSel(0); this.host.changed();
    return n;
  }
  /** Garder : enlève les marques de démolition de ce qui est sélectionné. */
  keepRemove() {
    for (const id of this.remSel.b) { const b = this.sim.byId.get(id); if (b) this.sim.unmarkRemove(b); }
    const trees = [...this.remSel.t];
    for (const i of trees) this.sim.unmarkCut(i % W, Math.floor(i / W));
    this.remSel.b.clear(); this.remSel.t.clear();
    for (const i of trees) this.tintTree(i);
    this.syncBuildings(); this.host.removeSel(0); this.host.changed();
  }
  clearRemove() {
    const trees = [...this.remSel.t]; this.remSel.b.clear(); this.remSel.t.clear();
    for (const i of trees) this.tintTree(i);
    this.syncBuildings(); this.host.removeSel(0);
  }
  private lastHover: { x: number; y: number } | null = null;
  private updateGhost() {
    if (this.mode.kind === 'paste') this.drawSelection();
    const mv = this.mode.kind === 'move' ? this.sim.byId.get(this.mode.id) : undefined;
    if ((this.mode.kind !== 'build' && !mv) || !this.lastHover) { this.ghost.setVisible(false); this.ghostArrow.setVisible(false); return; }
    const { x, y } = this.lastHover, t = mv ? mv.type : (this.mode as { type: BuildingId }).type, d = BUILDINGS[t];
    const ok = mv ? this.sim.canMove(mv, x, y).ok : this.sim.canPlace(t, x, y, true, this.dir).ok;
    if (this.multi(t, this.dir)) { this.ghost.setTexture(this.spriteKey(t, 0, this.dir)).setAngle(0); this.placeBig(this.ghost, t, x, y, this.dir); }
    else if (d.kind === 'path' || t === 'canal' || !!d.flow || t === 'arbre' || t === 'tuyau' || d.kind === 'rail') this.ghost.setTexture(this.spriteKey(t)).setOrigin(0.5).setPosition(x * TILE + 8, y * TILE + 8).setAngle(d.kind === 'path' ? this.dir * 90 : 0);
    else { this.ghost.setTexture(this.spriteKey(t)); this.ghost.setOrigin(0.5, 1 - (B_H - B_FOOT) / this.ghost.frame.height).setPosition(x * TILE + 8, y * TILE + 16).setAngle(0); }
    this.ghost.setVisible(true).setTint(ok && !this.planAt(x, y) ? 0xb0ffb0 : 0xff7070);
    const hasOut = HAS_DIR(d.kind);
    const [gx, gy] = this.sim.outTile({ x, y } as Building, t, this.dir);
    this.ghostArrow.setVisible(hasOut).setPosition(gx * TILE + 8 - DX[this.dir] * 7, gy * TILE + 8 - DY[this.dir] * 7).setAngle(this.dir * 90);
  }
  // ------------------------------------------------------------------------------------------ copier-coller
  /** Groupe copié : chaque bâtiment par rapport au coin haut-gauche de la sélection. */
  clip: { items: { type: BuildingId; dx: number; dy: number; dir: Dir; f?: ItemId; ff?: (ItemId | null)[]; ri?: number; o8?: number; cfg?: Cfg }[]; w: number; h: number } | null = null;
  /** Copier les bâtiments d'un rectangle (pas le camp, les chantiers de grands projets ni les ruines). */
  private copyRect(x0: number, y0: number, x1: number, y1: number) {
    const items = this.sim.s.buildings.filter(b => b.x >= x0 && b.y >= y0 && b.x <= x1 && b.y <= y1 && b.type !== 'camp' && !['site', 'ruin', 'gate'].includes(BUILDINGS[b.type].kind))
      .map(b => ({ type: (b.job?.to || b.type) as BuildingId, dx: b.x - x0, dy: b.y - y0, dir: b.dir, f: b.f, ff: b.ff ? [...b.ff] : undefined, ri: b.ri, o8: b.o8, cfg: cfgOf(b) }));
    if (!items.length) { this.host.toast('Rien à copier ici (glisse sur des bâtiments)'); return; }
    this.clip = { items, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    this.setMode({ kind: 'paste' }); this.host.changed();
    this.host.toast(`${items.length} bâtiment${items.length > 1 ? 's' : ''} copié${items.length > 1 ? 's' : ''} : touche où poser la copie (Tourner pour la faire pivoter). Elle entre dans le schéma.`);
  }
  /** La copie posée avec son coin en (x, y). */
  clipAt(x: number, y: number) { return (this.clip?.items || []).map(it => ({ type: it.type, x: x + it.dx, y: y + it.dy, dir: it.dir, f: it.f, ff: it.ff, ri: it.ri, o8: it.o8, cfg: it.cfg })); }
  /** Faire pivoter la copie d'un quart de tour (dans le sens des aiguilles d'une montre). */
  rotateClip() {
    const c = this.clip; if (!c) return;
    const items = c.items.map(it => {
      const nd = ((it.dir + 1) % 4) as Dir;
      const cells = footprint(it.type, it.dir).cells.map(([i, j]) => [c.h - 1 - (it.dy + j), it.dx + i]);
      const ox = Math.min(...cells.map(q => q[0])), oy = Math.min(...cells.map(q => q[1]));
      const fp = footprint(it.type, nd), fx = Math.min(...fp.cells.map(q => q[0])), fy = Math.min(...fp.cells.map(q => q[1]));
      return { type: it.type, dx: ox - fx, dy: oy - fy, dir: nd, f: it.f, ff: it.ff ? [3, 0, 1, 2].map(k => it.ff![k]) : undefined, ri: it.ri, o8: it.o8 === undefined ? undefined : (it.o8 + 2) % 8, cfg: it.cfg };
    });
    this.clip = { items, w: c.h, h: c.w }; sfx.click(); this.drawSelection();
  }
  /** Poser la copie dans le schéma (ce qui ne peut pas se poser est laissé de côté). */
  private pasteAt(x: number, y: number) {
    this.snapPlan(); let n = 0, skip = 0;
    for (const it of this.clipAt(x, y)) {
      const c = this.sim.canPlace(it.type, it.x, it.y, true, it.dir), clash = this.sim.tiles(it.type, it.x, it.y, it.dir).some(([a, b]) => !!this.planAt(a, b));
      if (!c.ok || clash || !this.sim.unlocked(it.type)) { skip++; continue; }
      this.plan.push({ type: it.type, x: it.x, y: it.y, dir: it.dir, ...(it.f ? { f: it.f } : {}), ...(it.ff ? { ff: [...it.ff] } : {}), ...(it.ri ? { ri: it.ri } : {}), ...(it.o8 !== undefined ? { o8: it.o8 } : {}), ...(it.cfg ? { cfg: it.cfg } : {}) }); n++;
    }
    this.drawPlan(); this.host.plan(this.plan.length);
    if (n) sfx.place(); else sfx.deny();
    this.host.toast(n ? `Copie dans le schéma : ${n} bâtiment${n > 1 ? 's' : ''}${skip ? ` (${skip} impossible${skip > 1 ? 's' : ''} ici)` : ''}. ▶ Construire pour lancer les travaux.` : 'Impossible de poser la copie ici');
  }
  // ------------------------------------------------------------------------------------------ schéma
  /**
   * Poser ne construit pas tout de suite : on dessine un schéma (fantômes bleutés), puis on lance les travaux
   * avec le bouton « Construire ». On ne casse rien par erreur en glissant le doigt.
   */
  // ------------------------------------------------------------------------------------------ annuler
  /**
   * Annuler la dernière action (Ctrl+Z, ou le bouton ↶) : un tracé dans le schéma, un « Construire » (les chantiers
   * pas encore commencés sont repris et remboursés), une démolition demandée, un bâtiment tourné.
   */
  undoStack: ({ k: 'plan'; plan: PlanItem[] } | { k: 'built'; ids: number[]; plan: PlanItem[] } | { k: 'del'; ids: number[]; trees: number[] } | { k: 'rot'; id: number; dir: Dir })[] = [];
  private pushUndo(e: GameScene['undoStack'][number]) { this.undoStack.push(e); if (this.undoStack.length > 40) this.undoStack.shift(); this.host.changed(); }
  /** Avant de toucher au schéma (une fois par geste). */
  snapPlan() { this.pushUndo({ k: 'plan', plan: this.plan.map(p => ({ ...p })) }); }
  undo(): string | null {
    const e = this.undoStack.pop(); if (!e) return null;
    let msg = '';
    if (e.k === 'plan') { this.plan = e.plan; this.drawPlan(); this.host.plan(this.plan.length); msg = 'Schéma rétabli'; }
    else if (e.k === 'built') {
      let n = 0; const back: string[] = [];
      for (const id of e.ids) { const b = this.sim.byId.get(id); if (!b) continue; const pos = `${b.x},${b.y}`; if (b.job?.k === 'build' && b.job.w >= b.job.total - 0.01) { this.sim.markRemove(b); n++; back.push(pos); } else if (b.job?.to) { this.sim.cancelReplace(b); n++; back.push(pos); } }
      // seuls les chantiers repris reviennent dans le schéma
      this.plan = [...this.plan, ...e.plan.filter(p => back.includes(`${p.x},${p.y}`) && !this.plan.some(q => q.x === p.x && q.y === p.y))]; this.drawPlan(); this.host.plan(this.plan.length);
      msg = n ? `${n} chantier${n > 1 ? 's' : ''} repris (remboursés), remis dans le schéma` : 'Les chantiers ont déjà commencé : rien à reprendre';
    } else if (e.k === 'del') {
      for (const id of e.ids) { const b = this.sim.byId.get(id); if (b && b.job?.k === 'del') this.sim.unmarkRemove(b); }
      for (const i of e.trees) { this.sim.unmarkCut(i % W, Math.floor(i / W)); this.tintTree(i); }
      msg = 'Démolition annulée';
    } else if (e.k === 'rot') {
      const b = this.sim.byId.get(e.id); if (b) { let k = 0; while (b.dir !== e.dir && k++ < 4 && this.sim.canRotate(b).ok) this.sim.rotate(b); }
      msg = 'Rotation annulée';
    }
    this.syncBuildings(); sfx.click(); this.host.changed();
    return msg;
  }
  get plan(): PlanItem[] { return (this.sim.s.plan ||= []); }
  set plan(v: PlanItem[]) { this.sim.s.plan = v; }
  private planImgs: Phaser.GameObjects.Image[] = [];
  planAt(x: number, y: number) {
    return this.plan.find(p => this.sim.tiles(p.type, p.x, p.y, p.dir).some(([a, b]) => a === x && b === y));
  }
  /** Ajoute au schéma à la case (x, y). Renvoie vrai si ajouté. */
  private planSnapPending = false;
  private tryPlace(x: number, y: number, quiet = false): boolean {
    if (this.mode.kind !== 'build') return false;
    const take = () => { if (this.planSnapPending) { this.planSnapPending = false; this.snapPlan(); } };
    const t = this.mode.type, c = this.sim.canPlace(t, x, y, true, this.dir);
    const clash = this.sim.tiles(t, x, y, this.dir).some(([a, b]) => !!this.planAt(a, b));
    if (!c.ok || clash) { if (!quiet) { this.host.toast(clash ? 'Déjà dans le schéma' : c.why!); sfx.deny(); } return false; }
    if (BUILDINGS[t].kind === 'site' && this.plan.some(p => p.type === t)) { if (!quiet) this.host.toast('Le chantier est déjà dans le schéma'); return false; }
    take();
    this.plan.push({ type: t, x, y, dir: this.dir, ...(BUILDINGS[t].oneway ? { o8: this.railO8 } : {}) });
    BUILDINGS[t].kind === 'path' ? sfx.path() : sfx.click();
    this.drawPlan(); this.host.plan(this.plan.length);
    return true;
  }
  /** Lance les travaux : tout ce qui est payable est confié aux bâtisseurs ; le reste reste dans le schéma. */
  buildPlan() {
    const before = this.plan.length, snap = this.plan.map(p => ({ ...p })), known = new Set(this.sim.s.buildings.map(b => b.id)), r = this.sim.buildPlan(this.plan);
    const ids = this.sim.s.buildings.filter(b => !known.has(b.id) || b.job?.to).map(b => b.id);
    if (r.placed) this.pushUndo({ k: 'built', ids, plan: snap.filter(p => !r.left.includes(p)) });
    this.plan = r.left; this.drawPlan(); this.syncBuildings();
    if (r.placed) sfx.place(); else sfx.deny();
    this.host.plan(this.plan.length); this.host.changed();
    return { placed: r.placed, left: r.left.length, total: before };
  }
  clearPlan() { this.plan = []; this.drawPlan(); this.host.plan(0); }
  private planG?: Phaser.GameObjects.Graphics;
  private drawPlan() {
    let k = 0;
    if (!this.planG) this.planG = this.add.graphics().setDepth(1349);
    const g = this.planG; g.clear();
    for (const p of this.plan) {
      const d = BUILDINGS[p.type], ok = this.sim.canPlace(p.type, p.x, p.y, true, p.dir).ok;
      let img = this.planImgs[k]; if (!img) { img = this.add.image(0, 0, 'arrow'); this.planImgs.push(img); }
      img.setTexture(this.spriteKey(p.type, 0, p.dir)).setVisible(true).setAlpha(0.8).setTint(ok ? 0x8ac8ff : 0xff7070);
      for (const [cx, cy] of this.sim.tiles(p.type, p.x, p.y, p.dir)) { // case du schéma : fond bleuté et contour
        g.fillStyle(ok ? 0x4aa8ff : 0xff6050, 0.18).fillRect(cx * TILE, cy * TILE, TILE, TILE);
        g.lineStyle(1, ok ? 0x8ac8ff : 0xff7070, 0.85).strokeRect(cx * TILE + 0.5, cy * TILE + 0.5, TILE - 1, TILE - 1);
      }
      if (this.multi(p.type, p.dir)) { img.setAngle(0); this.placeBig(img, p.type, p.x, p.y, p.dir); }
      else if (d.kind === 'path' || p.type === 'canal' || !!d.flow || p.type === 'arbre' || p.type === 'tuyau' || d.kind === 'rail') img.setOrigin(0.5).setPosition(p.x * TILE + 8, p.y * TILE + 8).setAngle(d.kind === 'path' ? p.dir * 90 : 0).setDepth(2.5);
      else img.setOrigin(0.5, 1 - (B_H - B_FOOT) / img.frame.height).setPosition(p.x * TILE + 8, p.y * TILE + 16).setAngle(0).setDepth(10 + (p.y + 1) * TILE / 10000);
      k++;
      if (HAS_DIR(d.kind)) {
        let a = this.planImgs[k]; if (!a) { a = this.add.image(0, 0, 'arrow'); this.planImgs.push(a); }
        a.setTexture('arrow').setVisible(true).setAlpha(0.9).clearTint().setOrigin(0.5).setPosition(p.x * TILE + 8 + DX[p.dir] * 9, p.y * TILE + 8 + DY[p.dir] * 9).setAngle(p.dir * 90).setDepth(1352);
        k++;
      }
    }
    for (let i = k; i < this.planImgs.length; i++) this.planImgs[i].setVisible(false);
  }
  private harvest(x: number, y: number) {
    const r = this.sim.harvest(x, y); if (!r) return false;
    if (r === 'full') { this.floatText(x * TILE + 8, y * TILE - 2, 'Réserves pleines', '#f0a090'); sfx.deny(); return true; }
    if (r === 'locked') { this.floatText(x * TILE + 8, y * TILE - 2, 'Il faut l\'âge du bronze', '#f0c890'); sfx.deny(); return true; }
    sfx.harvest(r);
    this.floatText(x * TILE + 8, y * TILE - 2, '+1', '#f0e0b0', r);
    const img = this.trees.get(y * W + x);
    if (img && !this.tweens.isTweening(img)) this.tweens.add({ targets: img, angle: { from: -6, to: 0 }, duration: 220, ease: 'Back.out' });
    this.host.changed();
    return true;
  }

  // ------------------------------------------------------------------------------------------ entrées
  /**
   * Au doigt : un doigt pour l'outil en cours (tracer, sélectionner une zone…), deux doigts pour déplacer et zoomer.
   * En mode Récolter, Tourner et Explorer, un doigt déplace aussi la carte. À la souris : clic droit pour déplacer.
   */
  /** Touches du clavier enfoncées (déplacement de la vue au clavier : flèches ou ZQSD / WASD). */
  private keys = new Set<string>();
  /** Petit cercle qui s'ouvre là où l'on vient de commencer un tracé. */
  private pulse(x: number, y: number) {
    if (!this.textures.exists('pulse')) { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d')!; g.strokeStyle = 'rgba(242,184,75,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(8, 8, 6, 0, 7); g.stroke(); this.textures.addCanvas('pulse', cv); }
    const c = this.add.image(x * TILE + 8, y * TILE + 8, 'pulse').setDepth(1400);
    this.tweens.add({ targets: c, scale: 2.4, alpha: 0, duration: 380, onComplete: () => c.destroy() });
  }
  private setupInput() {
    const cam = this.cameras.main;
    addEventListener('keydown', (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); const m = this.undo(); if (m) this.host.toast(m); return; }
      if (e.ctrlKey || e.metaKey) return; this.keys.add(e.key.toLowerCase()); });
    addEventListener('keyup', (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
    this.input.mouse?.disableContextMenu();
    type Down = { x: number; y: number; sx: number; sy: number; moved: boolean; act: 'pan' | 'paint' | 'rect' | 'none'; last?: { x: number; y: number }; hold?: number; held?: boolean };
    let down: Down | null = null;
    let two: { d: number; z: number; wx: number; wy: number } | null = null;
    const tileAt = (px: number, py: number) => { const wp = cam.getWorldPoint(px, py); return { x: Math.floor(wp.x / TILE), y: Math.floor(wp.y / TILE) }; };
    const touches = () => [this.input.pointer1, this.input.pointer2].filter(q => q.isDown);
    const scrollFor = (wx: number, wy: number, sx: number, sy: number) => cam.setScroll(wx - (sx - cam.width / 2) / cam.zoom - cam.width / 2, wy - (sy - cam.height / 2) / cam.zoom - cam.height / 2);
    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.railO8 = undefined; // un nouveau geste : la flèche d'une voie à sens unique suivra ce geste-ci
      startAmbience(); startMusic();
      const ps = touches();
      if (ps.length >= 2) { // deux doigts : on annule le geste en cours et on passe en déplacement + zoom
        const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2, wp = cam.getWorldPoint(mx, my);
        two = { d: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), z: cam.zoom, wx: wp.x, wy: wp.y };
        down = null; this.remRect = null; return;
      }
      const m = this.mode.kind;
      let act: Down['act'] = 'pan';
      if (p.rightButtonDown() || p.middleButtonDown()) act = 'pan';
      else if (m === 'build') act = this.mode.kind === 'build' && BUILDINGS[this.mode.type].kind === 'site' ? 'pan' : 'paint';
      else if (m === 'remove' || m === 'copy') act = 'rect';
      // au doigt, en construction ou démolition : glisser déplace la vue ; rester appuyé un instant puis glisser pose
      // (ou sélectionne) en ligne ; toucher sans bouger pose un seul bâtiment
      const touch = p.wasTouch || (p.event as PointerEvent | undefined)?.pointerType === 'touch';
      const wanted = act;
      if (touch && (act === 'paint' || act === 'rect')) act = 'pan';
      down = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false, act };
      if (m === 'build') this.planSnapPending = true;
      const t = tileAt(p.x, p.y);
      if (touch && act !== wanted) {
        const dn = down;
        dn.hold = window.setTimeout(() => {
          if (down !== dn || dn.moved) return;
          dn.held = true; dn.act = wanted; navigator.vibrate?.(12);
          if (wanted === 'paint') { dn.last = t; this.tryPlace(t.x, t.y, true); this.drawPlan(); }
          else { this.remRect = { x0: t.x, y0: t.y, x1: t.x, y1: t.y }; }
          this.pulse(t.x, t.y);
        }, 280);
      }
      if (act === 'paint') { down.last = t; }
      if (act === 'rect') this.remRect = { x0: t.x, y0: t.y, x1: t.x, y1: t.y };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || !p.wasTouch) { this.lastHover = tileAt(p.x, p.y); this.updateGhost(); }
      const ps = touches();
      if (two && ps.length >= 2) {
        const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
        const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
        cam.setZoom(clamp(two.z * d / two.d, this.baseZoom * 0.5, this.baseZoom * 2.5));
        scrollFor(two.wx, two.wy, mx, my); return;
      }
      if (!down || !p.isDown) return;
      if (Math.hypot(p.x - down.x, p.y - down.y) > 8 && !down.moved) {
        down.moved = true; clearTimeout(down.hold);
        if (down.act === 'paint') { const t = down.last!; this.tryPlace(t.x, t.y, true); }
      }
      if (!down.moved) return;
      if (down.act === 'pan') { cam.setScroll(down.sx - (p.x - down.x) / cam.zoom, down.sy - (p.y - down.y) / cam.zoom); return; }
      const t = tileAt(p.x, p.y);
      if (down.act === 'rect' && this.remRect) { this.remRect.x1 = t.x; this.remRect.y1 = t.y; return; }
      if (down.act === 'paint') {
        // poser au doigt : les sentiers suivent le geste ; les autres bâtiments se posent en ligne, dans le sens choisi
        const l = down.last!; if (t.x === l.x && t.y === l.y) return;
        const path = this.mode.kind === 'build' && BUILDINGS[this.mode.type].kind === 'path';
        const rail = this.mode.kind === 'build' && BUILDINGS[this.mode.type].kind === 'rail'; // les rails vont aussi en diagonale
        const steps = Math.max(Math.abs(t.x - l.x), Math.abs(t.y - l.y));
        let cx = l.x, cy = l.y;
        for (let k = 0; k < steps; k++) {
          const dx = Math.sign(t.x - cx), dy = Math.sign(t.y - cy);
          const horiz = Math.abs(t.x - cx) >= Math.abs(t.y - cy);
          if (path) {
            const nd: Dir = horiz ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
            const prev = this.planAt(cx, cy); if (prev && BUILDINGS[prev.type].kind === 'path') prev.dir = nd;
            this.dir = nd;
          }
          let sx = 0, sy = 0;
          if (rail && dx && dy) { sx = dx; sy = dy; } else if (horiz) sx = dx; else sy = dy;
          if (rail) { const o8 = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)); this.railO8 = (o8 + 8) % 8; const prev = this.planAt(cx, cy); if (prev?.type === 'voieunique' && prev.o8 === undefined) prev.o8 = this.railO8; }
          cx += sx; cy += sy;
          this.tryPlace(cx, cy, true);
        }
        this.drawPlan(); down.last = { x: cx, y: cy };
      }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (two) { if (!touches().length) two = null; return; }
      if (!down) return;
      const d = down; down = null; clearTimeout(d.hold);
      if (this.mode.kind === 'copy' && d.act === 'rect' && this.remRect) {
        const r = this.remRect; this.remRect = null;
        this.copyRect(Math.min(r.x0, r.x1), Math.min(r.y0, r.y1), Math.max(r.x0, r.x1), Math.max(r.y0, r.y1)); return;
      }
      if (d.held && !d.moved) { if (d.act === 'rect' && this.remRect) { const r = this.remRect; this.remRect = null; this.toggleRemove(r.x0, r.y0, true); this.host.removeSel(this.removeCount); } else this.host.changed(); return; }
      if (d.act === 'rect' && this.remRect) {
        const r = this.remRect; this.remRect = null;
        if (d.moved) {
          const x0 = Math.min(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), x1 = Math.max(r.x0, r.x1), y1 = Math.max(r.y0, r.y1);
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.toggleRemove(x, y, true);
          this.host.removeSel(this.removeCount); return;
        }
      }
      if (d.moved) { if (d.act === 'paint') this.host.changed(); return; }
      if (p.rightButtonReleased?.() && this.mode.kind !== 'harvest') { this.setMode({ kind: 'harvest' }); this.host.changed(); return; }
      const t = tileAt(p.x, p.y);
      switch (this.mode.kind) {
        case 'build': {
          const pi = this.planAt(t.x, t.y); // toucher un élément du schéma l'enlève
          if (pi) { this.snapPlan(); this.plan = this.plan.filter(p => p !== pi); this.drawPlan(); this.host.plan(this.plan.length); sfx.click(); return; }
          this.tryPlace(t.x, t.y); return;
        }
        case 'remove': if (this.toggleRemove(t.x, t.y)) sfx.click(); this.host.removeSel(this.removeCount); return;
        case 'paste': {
          // au doigt (pas de survol) : un premier toucher montre où ira la copie, un second au même endroit la pose
          const touch = p.wasTouch;
          if (touch && (!this.lastHover || this.lastHover.x !== t.x || this.lastHover.y !== t.y)) { this.lastHover = t; this.drawSelection(); this.host.toast('Touche encore au même endroit pour poser la copie'); return; }
          this.pasteAt(t.x, t.y); return;
        }
        case 'copy': return;
        case 'move': {
          const b = this.sim.byId.get(this.mode.id); if (!b) { this.setMode({ kind: 'harvest' }); return; }
          const c = this.sim.canMove(b, t.x, t.y);
          if (!c.ok) { this.host.toast(c.why!); sfx.deny(); return; }
          this.sim.moveBuilding(b, t.x, t.y); this.syncBuildings(); sfx.place();
          const e = this.bImgs.get(b.id); if (e) this.tweens.add({ targets: e.img, scaleY: { from: 0.85, to: 1 }, duration: 220, ease: 'Back.Out' });
          this.setMode({ kind: 'harvest' }); this.host.changed(); this.select(b); return;
        }
        case 'rotate': {
          const pi = this.planAt(t.x, t.y);
          if (pi && BUILDINGS[pi.type].kind !== 'site') { pi.dir = ((pi.dir + 1) % 4) as Dir; this.drawPlan(); sfx.click(); return; }
          const b = this.sim.at(t.x, t.y);
          if (b && b.type !== 'camp' && BUILDINGS[b.type].kind !== 'site') { const r = this.sim.canRotate(b); if (!r.ok) { this.host.toast(r.why!); sfx.deny(); return; } this.pushUndo({ k: 'rot', id: b.id, dir: b.dir }); this.sim.rotate(b); this.syncBuildings(); sfx.click(); const e = this.bImgs.get(b.id); if (e && !this.isPath(b)) this.tweens.add({ targets: e.img, scaleX: { from: 0.8, to: 1 }, duration: 150 }); }
          return;
        }
      }
      const b = this.sim.at(t.x, t.y);
      if (b) { this.select(b); return; }
      { const n = this.sim.flora && !this.sim.tamed ? this.sim.flora.nestNear(t.x + 0.5, t.y, 1.5 + 0) || this.sim.flora.s.nests.find(q => Math.hypot(q.x - t.x, q.y - 1 - t.y) < 1.2 + q.lv * 0.35) : null; if (n && this.sim.isSeen(n.x, n.y)) { this.host.nest(n); return; } }
      { const g = this.sim.gateAt(t.x, t.y); if (g) { sfx.click(); this.host.col(g.id); return; } }
      if (this.harvest(t.x, t.y)) return;
      this.select(null);
    });
    this.input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      const wp = cam.getWorldPoint(p.x, p.y);
      cam.setZoom(clamp(cam.zoom * (dy > 0 ? 0.88 : 1.14), this.baseZoom * 0.5, this.baseZoom * 2.5));
      scrollFor(wp.x, wp.y, p.x, p.y);
    });
    // clavier (PC)
    const k = this.input.keyboard!;
    k.on('keydown-R', () => { if (this.mode.kind === 'build') this.rotateDir(); });
    k.on('keydown-X', () => { this.setMode({ kind: this.mode.kind === 'remove' ? 'harvest' : 'remove' }); this.host.changed(); });
    k.on('keydown-C', (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey) return; this.setMode({ kind: 'copy' }); this.host.changed(); });
    k.on('keydown-E', () => this.host.pick());
    k.on('keydown-ENTER', () => { if (this.plan.length) { this.buildPlan(); this.host.changed(); } });
    k.on('keydown-ESC', () => { this.setMode({ kind: 'harvest' }); this.host.changed(); });
    const pan = { W: [0, -1], Z: [0, -1], S: [0, 1], A: [-1, 0], Q: [-1, 0], D: [1, 0], UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] } as Record<string, [number, number]>;
    for (const [key, [x, y]] of Object.entries(pan)) k.on(`keydown-${key}`, () => cam.setScroll(cam.scrollX + x * 48 / cam.zoom, cam.scrollY + y * 48 / cam.zoom));
  }
}
