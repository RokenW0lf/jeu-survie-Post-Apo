import { hash2 } from '../core/rng';
import Phaser from 'phaser';
import { CHUNK, CHUNK_PX, GAME_MIN_PER_SEC, TILE, WALK_SPEED } from '../config';
import { hashStr, RNG } from '../core/rng';
import { Biome, BIOME_LIST, inBuilding, layout, Poi, SET_FR, settlementsNear, sitesIn, terrainAt } from '../world/gen';
import { setSeason, poiPixels, padded, PAL, orientedStruct, crateCanvas, ChunkData, FLAG_BRIDGE, FLAG_FIELD, FLAG_FRESH, FLAG_GRASS, FLAG_ROAD, FLAG_SOLID, FLAG_TALL, paintChunk, paintGrass, Prop, propPixels, Px, wallH } from '../world/render';
import { CHUNK_PX as CPX } from '../config';
import { Fog } from './fog';
import { Found, WorldMap } from '../ui/worldmap';
import type { Route } from '../world/route';
import { Band, chunkBand, FOES, FoeKind, foeCanvas, travelEncounter } from './fauna';
import { Combat } from '../ui/combat';
import { campMods, combatMods, gainXp, level, needsMods, perk, prog, recruitBonus, SKILLS, SkillKey, tech, timeMult } from './progress';
import { biomeOf, fields, roadDist, SEA } from '../world/gen';
import { ITEMS, ItemId, LOOT, Recipe, SEARCH_MIN } from './items';
import { findPath } from './pathfind';
import { bitmap, charBitmap, shadeSprite, campfireCanvas, CHAR_PAL, charFrames, npcPal, radial } from './sprites';
import { add, darkness, GameState, has, overloaded, raining, take, tickNeeds, fog, season, SEASON_DAYS, snowing, winter } from './state';
import { bedCount, bedsOf, isStore, ORIENTED, STRUCTS, StructType, Structure, structCanvas, structName, tickStructures } from './structures';
import { chunkWanderer, Job, JOBS, makeNpc, Npc, npcHour, recruitChance, assignHomes, chunkTrader, traderStock } from './npc';
import type { Action, Hud } from '../ui/hud';
import { saveLocal } from '../save/save';

type Dir = 'down' | 'up' | 'left' | 'right';
/** Bâtiments du monde où l'on peut s'installer. */
const HABITABLE: Poi['type'][] = ['house', 'apart', 'farm', 'cabin', 'shop', 'medical', 'military', 'church'];
interface Task { label: string; total: number; done: number; speed: number; sleeping?: boolean; onDone: () => void;
  skill?: SkillKey; xp?: number; kind?: 'craft' | 'build'; noScale?: boolean; }

const BIOME_FR: Record<Biome, string> = { grass: 'Prairie', forest: 'Forêt', pine: 'Forêt de pins', dry: 'Steppe sèche', swamp: 'Marais', rock: 'Rocaille',
  snow: 'Toundra enneigée', toxic: 'Zone contaminée', ash: 'Cratère', sand: 'Rivage', shallow: 'Eau peu profonde', deep: 'Eau profonde',
  peak: 'Haute montagne', field: 'Champs abandonnés', urban: 'Ruines', tundra: 'Toundra' };
const MINI: Record<Biome, string> = { grass: '#3a4a2a', forest: '#24341e', pine: '#1e2c22', dry: '#545232', swamp: '#2c3a30', rock: '#55524a', snow: '#a0a8ae',
  toxic: '#4a3024', ash: '#1a1510', sand: '#7a6c50', shallow: '#2e5466', deep: '#15303e', peak: '#a8a6a0', field: '#5e5434', urban: '#4e4a44', tundra: '#605e48' };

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
  private flagMaps = new Map<string, Uint8Array>();
  private propMaps = new Map<string, Prop[]>();
  private overlays = new Map<string, Phaser.GameObjects.Image>();
  private ovTimer = 0; private fogTimer = 0;
  fog!: Fog;
  map!: WorldMap;
  private travel: { route: Route; name: string; t: number; lastHour: number } | null = null;
  private arriving = false;
  private dugSet = new Set<string>();
  private solidStruct = new Set<string>();
  private crateImgs = new Map<string, Phaser.GameObjects.Image>(); // cases occupées par les constructions de la joueuse
  // déplacement libre : appui maintenu (doigt ou souris) et clavier
  private press: { t0: number; x: number; y: number; hold: boolean; tap: Phaser.Input.Pointer } | null = null;
  private keysDown = new Set<string>();
  private freeMoving = false;
  private inTallGrass = false;
  private wade: Phaser.GameObjects.Graphics | null = null;
  private grassFront: Phaser.GameObjects.Image | null = null;
  /** Personnage à moitié dans l'eau (jambes cachées, remous) ou dans les hautes herbes (herbes devant les jambes). */
  private shadowGfx: Phaser.GameObjects.Graphics | null = null;
  private boatImg: Phaser.GameObjects.Image | null = null;
  /** Bâtiments du monde réparés (occupés et remis en état) : redessinés intacts par-dessus le sol. */
  private repaired = new Set<string>();
  private repairedImgs = new Map<string, Phaser.GameObjects.Image>();
  private syncRepaired() {
    this.repaired = new Set(this.s.structures.filter(x => x.type === 'logis' && x.built && x.poiId).map(x => x.poiId!));
    for (const [id, img] of this.repairedImgs) if (!this.repaired.has(id)) { img.destroy(); this.repairedImgs.delete(id); }
    for (const id of this.repaired) {
      if (this.repairedImgs.has(id)) continue;
      const poi = this.pois.get(id); if (!poi) continue;
      const r = poiPixels({ ...poi, ruin: 0.04 }), key = `rep:${id}:${this.shownSeason}`;
      if (!this.textures.exists(key)) { const c = document.createElement('canvas'); c.width = r.bw; c.height = r.bh; c.getContext('2d')!.putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.bw, r.bh), 0, 0); this.textures.addCanvas(key, c); }
      this.repairedImgs.set(id, this.add.image(r.bx, r.by, key).setOrigin(0).setDepth(10 + r.foot / 10000));
    }
  }
  /** Ombres douces au sol sous les personnages (comme les arbres et les bâtiments). */
  private drawShadows(water: boolean) {
    if (!this.shadowGfx) this.shadowGfx = this.add.graphics().setDepth(5);
    const g = this.shadowGfx; g.clear();
    const fh = 24 * 0.1;
    if (!water && !this.travel) { g.fillStyle(0x000000, 0.22); g.fillEllipse(this.player.x + 1, this.player.y + fh, 15, 5); g.fillStyle(0x000000, 0.24); g.fillEllipse(this.player.x + 1, this.player.y + fh, 10, 3); }
    for (const e of this.npcSpr.values()) if (e.spr.visible) { g.fillStyle(0x000000, 0.22); g.fillEllipse(e.spr.x + 1, e.spr.y + fh, 15, 5); g.fillStyle(0x000000, 0.24); g.fillEllipse(e.spr.x + 1, e.spr.y + fh, 10, 3); }
  }
  private updateImmersion() {
    const t = this.playerTile(), fl = this.flagAt(t.x, t.y), b = this.biomeAt(t.x, t.y);
    const onWater = (b === 'shallow' || b === 'deep') && !(fl & FLAG_BRIDGE) && !this.iceAt(t.x, t.y);
    const boat = onWater && this.hasBoat();
    const water = b === 'shallow' && !(fl & FLAG_BRIDGE) && !this.travel && !boat && !this.iceAt(t.x, t.y);
    if (!this.boatImg) this.boatImg = this.add.image(0, 0, 'boat').setOrigin(0.5, 0.5);
    this.boatImg.setVisible(boat);
    if (boat) {
      const bob = Math.sin(this.time.now / 380) * 0.6, side = this.s.player.dir === 'left' || this.s.player.dir === 'right';
      this.boatImg.setTexture(side ? 'boat' : 'boatV').setFlipX(this.s.player.dir === 'left').setPosition(Math.round(this.player.x), Math.round(this.player.y + bob - 3)).setDepth(this.player.depth + 0.00001);
    }
    this.inTallGrass = !water && (fl & FLAG_TALL) !== 0;
    const fh = this.player.frame.height;
    this.drawShadows(water || boat);
    if (boat) this.player.setCrop(0, 0, 16, fh - 9);
    else if (water) this.player.setCrop(0, 0, 16, fh - 10);
    else if (this.player.isCropped) this.player.setCrop();
    if (!this.wade) this.wade = this.add.graphics();
    this.wade.clear();
    if (water) {
      const wy = this.player.y - 24 * 0.9 + fh - 10, k = (this.time.now / 300) % 1;
      this.wade.setDepth(this.player.depth + 0.00001);
      this.wade.lineStyle(1, 0xbfe0ee, 0.7); this.wade.strokeEllipse(this.player.x, wy, 13 + k * 4, 3 + k);
      this.wade.fillStyle(0x2c4c58, 0.55); this.wade.fillEllipse(this.player.x, wy + 1, 12, 2.5);
    }
    // hautes herbes : on redessine exactement les touffes du sol dont le pied est devant les pieds du personnage
    const footY = Math.floor(this.player.y - 24 * 0.9 + fh), ox = Math.round(this.player.x) - 14, oy = footY - 14;
    const near = !water && !this.travel && ((fl | this.flagAt(t.x, t.y + 1) | this.flagAt(t.x - 1, t.y) | this.flagAt(t.x + 1, t.y)) & FLAG_GRASS) !== 0;
    if (near) {
      if (!this.grassFront) this.grassFront = this.add.image(0, 0, 'grassOv').setOrigin(0, 0);
      const key = ox + ',' + footY + ',' + this.player.texture.key;
      if (key !== this.grassKey) {
        this.grassKey = key;
        const P = new Px(28, 26), seed = this.s.seed;
        paintGrass(P, ox, oy, ox - 3, footY, ox + 31, footY + 13, seed, (tx, ty) => {
          if (!(this.flagAt(tx, ty) & FLAG_GRASS)) return 0;
          const bb = this.biomeAt(tx, ty); return bb === 'dry' || bb === 'tundra' ? 2 : bb === 'swamp' ? 3 : 1;
        }, footY, false);
        // on ne garde que ce qui recouvre le personnage : ailleurs, le sol montre déjà ces mêmes brins (sinon double ombre)
        const sp = this.playerAlpha(this.player.texture.key), fw = this.player.frame.width, sl = Math.round(this.player.x - fw * 0.5) - ox, stp = Math.round(this.player.y - fh * 0.9) - oy;
        for (let yy = 0; yy < 26; yy++) for (let xx = 0; xx < 28; xx++) {
          const sx = xx - sl, sy = yy - stp, o = (yy * 28 + xx) * 4;
          if (sx < 0 || sy < 0 || sx >= fw || sy >= fh || !sp[(sy * fw + sx) * 4 + 3]) P.d[o + 3] = 0;
        }
        const ct = this.textures.get('grassOv') as Phaser.Textures.CanvasTexture;
        ct.context.clearRect(0, 0, 28, 26); ct.context.putImageData(new ImageData(P.d as Uint8ClampedArray<ArrayBuffer>, 28, 26), 0, 0); ct.refresh();
      }
      this.grassFront.setVisible(true).setPosition(ox, oy).setDepth(this.player.depth + 0.00001);
    } else { this.grassFront?.setVisible(false); this.grassKey = ''; }
  }
  private grassKey = '';
  private alphaCache = new Map<string, Uint8ClampedArray>();
  private playerAlpha(key: string) {
    let a = this.alphaCache.get(key);
    if (!a) { const c = this.textures.get(key).getSourceImage() as HTMLCanvasElement; a = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; this.alphaCache.set(key, a); }
    return a;
  }
  private bands = new Map<string, { band: Band; sprs: Phaser.GameObjects.Image[]; x: number; y: number; tx: number; ty: number; wait: number; cool: number }>();
  private combat: Combat | null = null;
  private evClock = 0;
  private travelXp = 0;
  private dugImgs = new Map<string, Phaser.GameObjects.Image>();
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
  private wild = new Map<string, Npc>();
  private npcSpr = new Map<string, { spr: Phaser.GameObjects.Sprite; tx: number; ty: number; wait: number; walk: number; dir: Dir; hx: number; hy: number }>();

  constructor() { super('world'); }

  create() {
    const frames = charFrames();
    (Object.keys(frames) as Dir[]).forEach(d => frames[d].forEach((rows, i) => this.textures.addCanvas(`pl-${d}-${i}`, charBitmap(rows, CHAR_PAL))));
    this.textures.addCanvas('light', radial(64));
    this.textures.addCanvas('glow', radial(64, 'rgba(255,150,60,0.55)', 'rgba(255,120,40,0)'));
    this.textures.addCanvas('fire', campfireCanvas());
    for (const k of Object.keys(FOES) as FoeKind[]) this.textures.addCanvas(`foe:${k}`, foeCanvas(k));
    this.textures.addCanvas('crate', crateCanvas());
    { // barque vue de côté et vue de face (le personnage est assis dedans)
      const mk = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); return shadeSprite(c); };
      this.textures.addCanvas('boat', mk(30, 12, g => {
        g.fillStyle = 'rgba(20,40,50,.45)'; g.beginPath(); g.ellipse(15, 9, 15, 3, 0, 0, 7); g.fill();
        g.fillStyle = '#1e1610'; g.beginPath(); g.moveTo(0, 2); g.lineTo(30, 2); g.lineTo(25, 10); g.lineTo(5, 10); g.closePath(); g.fill();
        g.fillStyle = '#7a5634'; g.beginPath(); g.moveTo(1, 3); g.lineTo(29, 3); g.lineTo(24, 9); g.lineTo(6, 9); g.closePath(); g.fill();
        g.fillStyle = '#a07a50'; g.fillRect(2, 3, 26, 1); g.fillStyle = '#5a3e24'; g.fillRect(5, 6, 20, 1); g.fillStyle = '#4a3420'; g.fillRect(9, 2, 2, 2); g.fillRect(19, 2, 2, 2);
        g.fillStyle = 'rgba(200,230,240,.6)'; g.fillRect(0, 10, 3, 1); g.fillRect(27, 10, 3, 1);
      }));
      this.textures.addCanvas('boatV', mk(16, 16, g => {
        g.fillStyle = 'rgba(20,40,50,.45)'; g.beginPath(); g.ellipse(8, 12, 8, 4, 0, 0, 7); g.fill();
        g.fillStyle = '#1e1610'; g.beginPath(); g.ellipse(8, 9, 7, 6, 0, 0, 7); g.fill();
        g.fillStyle = '#7a5634'; g.beginPath(); g.ellipse(8, 9, 6, 5, 0, 0, 7); g.fill();
        g.fillStyle = '#4a3420'; g.beginPath(); g.ellipse(8, 9, 4, 3, 0, 0, 7); g.fill(); g.fillStyle = '#a07a50'; g.fillRect(3, 6, 10, 1);
      }));
    }
    for (const [k, cl] of [['flag', ['#b8402e', '#d8604a']], ['flagG', ['#7a746a', '#9a948a']]] as [string, string[]][]) {
      const c = document.createElement('canvas'); c.width = 10; c.height = 22; const g = c.getContext('2d')!;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(1, 20, 6, 2); g.fillStyle = '#3a2a1c'; g.fillRect(1, 2, 2, 19); g.fillStyle = '#5a4430'; g.fillRect(1, 2, 1, 19);
      g.fillStyle = cl[0]; g.fillRect(3, 3, 6, 5); g.fillStyle = cl[1]; g.fillRect(3, 3, 6, 1); g.fillRect(3, 3, 1, 5);
      this.textures.addCanvas(k, c);
    }
    this.textures.createCanvas('grassOv', 28, 26); // hautes herbes devant les jambes
    this.player = this.add.sprite(this.s.player.x, this.s.player.y, `pl-${this.s.player.dir}-0`).setOrigin(0.5, 0.9).setDepth(10);
    this.lightImg = this.make.image({ key: 'light', add: false });
    this.H0 = window.matchMedia('(pointer: coarse)').matches ? 230 : 360;
    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    cam.startFollow(this.player, true, 0.2, 0.2);
    this.scale.on('resize', () => this.onResize());
    this.onResize();
    const nw = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    try {
      for (let k = 0; k < nw; k++) {
        const wk = new Worker(new URL('../world/chunkWorker.ts', import.meta.url), { type: 'module' });
        wk.onmessage = (e: MessageEvent<ChunkData & { cx: number; cy: number; t: string }>) => { this.gotAny = true; if (e.data.t === 'chunk') this.onChunk(e.data); };
        wk.onerror = () => this.useFallback('erreur du worker');
        this.workers.push(wk);
      }
    } catch { this.noWorker = true; }
    this.checkSeason();
    const pcx = Math.floor(this.s.player.x / CHUNK_PX), pcy = Math.floor(this.s.player.y / CHUNK_PX);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.requestChunk(pcx + i, pcy + j);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // fenêtre ouverte, placement, mort : réaction immédiate ; sinon on attend de savoir si c'est un toucher ou un appui maintenu
      if ((this.hud.modalOpen && this.hud.modalOpen !== 'dead') || this.placing || this.s.dead || this.combat) { this.onTap(p); return; }
      this.press = { t0: this.time.now, x: p.x, y: p.y, hold: false, tap: p };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const pr = this.press; this.press = null;
      if (pr && !pr.hold) this.onTap(p);
      if (pr?.hold) { this.freeMoving = false; this.player.setTexture(`pl-${this.s.player.dir}-0`); this.refreshActions(); }
    });
    this.input.keyboard?.on('keyup', (e: KeyboardEvent) => this.keysDown.delete(e.key.toLowerCase()));
    this.game.events.on('blur', () => { this.keysDown.clear(); this.press = null; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) { if (this.placing) this.moveGhost(p.worldX, p.worldY); else this.onHover(p); } });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.rainGfx = this.add.graphics().setDepth(1002);
    this.fog = new Fog(this.s.explored);
    this.s.dug = this.s.dug || [];
    this.s.dug.forEach(k => this.dugSet.add(k));
    { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')!;
      g.fillStyle = '#4a4540'; g.fillRect(0, 0, 16, 16);
      for (let k = 0; k < 40; k++) { g.fillStyle = ['#5e5850', '#3a3632', '#6e685e'][k % 3]; g.fillRect((k * 7) % 16, (k * 11) % 16, 2, 1 + (k % 2)); }
      this.textures.addCanvas('dug', c); }
    this.syncDug();
    this.map = new WorldMap({
      getState: () => this.s, fog: () => this.fog, playerTile: () => this.playerTile(), placeName: () => this.placeName(),
      travelInfo: () => this.travel ? { name: this.travel.name, t: this.travel.t, total: this.travel.route.minutes, route: this.travel.route } : null,
      startTravel: (r, name) => this.startTravel(r, name), stopTravel: () => this.stopTravel('Voyage interrompu. Le trajet reste sur la carte : « Reprendre » pour repartir.'),
      toast: m => this.hud.toast(m, 3500),
    });
    this.revealAround();
    this.syncFires();
    this.syncStructures();
    this.refreshActions();
    this.drawMinimap();
  }

  private onResize() {
    const w = this.scale.width, h = this.scale.height, cam = this.cameras.main;
    cam.setZoom(Math.max(1, Math.round(h / this.H0 * 16) / 16));
    const vw = Math.ceil(w / cam.zoom) + 8, vh = Math.ceil(h / cam.zoom) + 8;
    this.light?.destroy();
    this.light = this.add.renderTexture(0, 0, vw, vh).setOrigin(0).setDepth(1000);
  }

  // ---------------- monde ----------------
  private key(cx: number, cy: number) { return cx + ',' + cy; }
  /** Chunks déjà générés gardés en mémoire (retour en arrière instantané). */
  private chunkCache = new Map<string, ChunkData & { cx: number; cy: number }>();
  private placeholders = new Map<string, Phaser.GameObjects.Image>();
  private lastPos = { x: 0, y: 0, vx: 0, vy: 0 };
  /** Aperçu immédiat d'un chunk pas encore prêt : couleurs du terrain tuile par tuile, lissées (jamais d'écran noir). */
  private placeholder(cx: number, cy: number) {
    const k = this.key(cx, cy);
    if (this.placeholders.has(k) || this.chunks.has(k)) return;
    const c = document.createElement('canvas'); c.width = c.height = CHUNK / 2;
    const g = c.getContext('2d')!, im = g.createImageData(CHUNK / 2, CHUNK / 2);
    for (let j = 0; j < CHUNK / 2; j++) for (let i = 0; i < CHUNK / 2; i++) {
      const f = fields(cx * CHUNK + i * 2 + 1, cy * CHUNK + j * 2 + 1, this.s.seed), b = f.e < SEA ? 'deep' : biomeOf(f), col = PAL[b === 'field' || b === 'urban' ? 'grass' : b][0], o = (j * CHUNK / 2 + i) * 4;
      im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const tex = `ph:${k}`;
    if (this.textures.exists(tex)) this.textures.remove(tex);
    this.textures.addCanvas(tex, c)?.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.placeholders.set(k, this.add.image(cx * CHUNK_PX, cy * CHUNK_PX, tex).setOrigin(0).setScale(32).setDepth(-1));
  }
  private dropPlaceholder(k: string) { const p = this.placeholders.get(k); if (p) { p.destroy(); this.textures.remove(`ph:${k}`); this.placeholders.delete(k); } }
  private requestChunk(cx: number, cy: number) {
    const k = this.key(cx, cy);
    if (this.chunks.has(k) || this.pending.has(k)) return;
    const cached = this.chunkCache.get(k);
    if (cached) { this.onChunk(cached); return; }
    this.pending.add(k);
    if (!this.firstAsk) this.firstAsk = performance.now();
    if (this.noWorker || !this.workers.length) { this.fallbackQueue.push([cx, cy]); return; }
    this.workers[this.wi++ % this.workers.length].postMessage({ cx, cy, seed: this.s.seed, season: this.shownSeason });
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
    setSeason(this.shownSeason);
    this.onChunk({ cx, cy, ...paintChunk(cx, cy, this.s.seed) });
  }
  private showQueue: (ChunkData & { cx: number; cy: number })[] = [];
  private onChunk(data: ChunkData & { cx: number; cy: number }) {
    const { cx, cy } = data, k = this.key(cx, cy);
    this.pending.delete(k);
    const ds = (data as { season?: number }).season;
    if (ds !== undefined && ds !== this.shownSeason) return; // dessiné pour une autre saison : on le redemandera
    this.chunkCache.delete(k); this.chunkCache.set(k, data);
    if (this.chunkCache.size > 24) this.chunkCache.delete(this.chunkCache.keys().next().value!);
    this.biomeMaps.set(k, data.biomes);
    this.flagMaps.set(k, data.flags);
    this.propMaps.set(k, data.props);
    for (const p of data.pois) {
      if (p.type === 'crate' && this.s.searched.includes(p.id)) continue; // cache vidée : disparue
      this.pois.set(p.id, p);
      if (p.type === 'crate' && !this.crateImgs.has(p.id)) this.crateImgs.set(p.id, this.add.image(p.x * TILE + 2, p.y * TILE + 3, 'crate').setOrigin(0).setDepth(10 + (p.y * TILE + 14) / 10000));
    }
    if (data.pois.some(p => this.s.structures.some(x => x.poiId === p.id))) this.syncRepaired();
    const w = chunkWanderer(cx, cy, this.s.seed);
    if (w && !this.wild.has(w.id) && !this.s.npcs.some(n => n.id === w.id) && !this.s.gone.includes(w.id)) {
      const b = this.biomeAt(w.tx, w.ty);
      if (b !== 'deep' && b !== 'shallow' && b !== 'ash' && b !== 'toxic' && b !== 'peak' && this.walkable(w.tx, w.ty)) this.wild.set(w.id, makeNpc(w.id, w.tx * TILE + 8, w.ty * TILE + 12));
    }
    const tr = chunkTrader(cx, cy, this.s.seed);
    if (tr && !this.wild.has(tr.id) && !this.s.npcs.some(n => n.id === tr.id)) {
      let { tx, ty } = tr;
      for (let k = 0; k < 40 && !(this.flagAt(tx, ty) & FLAG_ROAD); k++) { tx = tr.tx + ((k * 7) % 13) - 6; ty = tr.ty + ((k * 5) % 11) - 5; } // près d'une route si possible
      const b = this.biomeAt(tx, ty);
      if (b !== 'deep' && b !== 'shallow' && b !== 'peak' && this.walkable(tx, ty)) {
        const n = makeNpc(tr.id, tx * TILE + 8, ty * TILE + 12);
        n.name = `${n.name} (marchand)`;
        n.trader = { stock: traderStock(tr.id, Math.floor(this.s.time / 1440), this.s.seed), day: Math.floor(this.s.time / 1440) };
        this.wild.set(tr.id, n);
      }
    }
    const band = chunkBand(cx, cy, this.s.seed, (x, y) => this.biomeAt(x, y), (x, y) => this.walkable(x, y));
    if (band && !this.bands.has(band.id) && !(this.s.cleared[band.id] && this.s.time < this.s.cleared[band.id] + 4 * 1440)) {
      const sprs = band.kinds.map(k => this.add.image(band.x, band.y, `foe:${k}`).setOrigin(0.5, 0.9));
      this.bands.set(band.id, { band, sprs, x: band.x, y: band.y, tx: band.x, ty: band.y, wait: 2, cool: 0 });
    }
    const v = this.cameras.main.worldView;
    if (cx * CPX > v.right + 4 * CPX || (cx + 1) * CPX < v.x - 4 * CPX || cy * CPX > v.bottom + 4 * CPX || (cy + 1) * CPX < v.y - 4 * CPX) return;
    if (this.ready) { if (!this.showQueue.includes(data)) this.showQueue.push(data); this.pending.add(k); return; }
    this.showChunk(data);
  }
  /** Envoie l'image d'un chunk à la carte graphique (étalé : une par image affichée, la plus proche d'abord). */
  private flushShowQueue() {
    if (!this.showQueue.length) return;
    const pcx = this.player.x / CPX, pcy = this.player.y / CPX;
    this.showQueue.sort((a, b) => ((a.cx + 0.5 - pcx) ** 2 + (a.cy + 0.5 - pcy) ** 2) - ((b.cx + 0.5 - pcx) ** 2 + (b.cy + 0.5 - pcy) ** 2));
    const d = this.showQueue.shift()!;
    this.pending.delete(this.key(d.cx, d.cy));
    this.showChunk(d);
  }
  private showChunk(data: ChunkData & { cx: number; cy: number }) {
    const { cx, cy } = data, k = this.key(cx, cy);
    if (this.chunks.has(k)) return;
    const tex = `ch:${k}`;
    if (this.textures.exists(tex)) this.textures.remove(tex);
    if (data.bmp && data.bmp.width) this.textures.addImage(tex, data.bmp as unknown as HTMLImageElement);
    else {
      if (!data.pixels.length) { this.chunkCache.delete(k); this.requestChunk(cx, cy); return; } // image libérée : on régénère
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = CPX + 1;
      canvas.getContext('2d')!.putImageData(padded(data.pixels), 0, 0);
      this.textures.addCanvas(tex, canvas);
    }
    // texture de 513 px (pas une puissance de 2 → bords « collés ») dont on n'affiche que les 512 premiers pixels
    this.textures.get(tex).add('c', 0, 0, 0, CPX, CPX);
    const img = this.add.image(cx * CHUNK_PX, cy * CHUNK_PX, tex, 'c').setOrigin(0).setDepth(0);
    this.chunks.set(k, { img, data });
    this.dropPlaceholder(k);
    if (!this.ready) {
      const pcx = Math.floor(this.player.x / CPX), pcy = Math.floor(this.player.y / CPX);
      if (this.chunks.has(this.key(pcx, pcy))) { this.ready = true; document.getElementById('loading')?.remove(); this.drawMinimap(); this.refreshActions(); }
    }
  }
  private streamChunks() {
    if (this.travel) {
      // voyage rapide : inutile de générer ce qu'on survole (trop rapide) ; on prépare l'arrivée
      const r = this.travel.route, n = r.pts.length, dx = r.pts[n - 2] * TILE, dy = r.pts[n - 1] * TILE;
      const acx = Math.floor(dx / CHUNK_PX), acy = Math.floor(dy / CHUNK_PX);
      if (this.pending.size < Math.max(3, this.workers.length * 2 + 1))
        for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) this.requestChunk(acx + i, acy + j);
      return;
    }
    const v = this.cameras.main.worldView;
    // vitesse lissée : on charge en avance dans la direction du déplacement (indispensable en ×4 et en voyage)
    const dtv = Math.max(1, this.game.loop.delta) / 1000, L = this.lastPos, jx = this.player.x - L.x, jy = this.player.y - L.y;
    if (Math.abs(jx) > 1500 || Math.abs(jy) > 1500) { L.vx = 0; L.vy = 0; } // téléportation (nouvelle partie, déplacement du camp)
    else { L.vx = L.vx * 0.85 + jx / dtv * 0.15; L.vy = L.vy * 0.85 + jy / dtv * 0.15; }
    L.x = this.player.x; L.y = this.player.y;
    const ax = Math.max(-3 * CHUNK_PX, Math.min(3 * CHUNK_PX, L.vx * 2.5)), ay = Math.max(-3 * CHUNK_PX, Math.min(3 * CHUNK_PX, L.vy * 2.5));
    const x0 = Math.floor((Math.min(v.x, v.x + ax) - 64) / CHUNK_PX), x1 = Math.floor((Math.max(v.right, v.right + ax) + 64) / CHUNK_PX);
    const y0 = Math.floor((Math.min(v.y, v.y + ay) - 64) / CHUNK_PX), y1 = Math.floor((Math.max(v.bottom, v.bottom + ay) + 64) / CHUNK_PX);
    // aperçus immédiats pour ce qui est visible et pas encore prêt
    let made = 0;
    for (let cy = Math.floor(v.y / CHUNK_PX); cy <= Math.floor(v.bottom / CHUNK_PX) && made < 2; cy++)
      for (let cx = Math.floor(v.x / CHUNK_PX); cx <= Math.floor(v.right / CHUNK_PX) && made < 2; cx++)
        if (!this.chunks.has(this.key(cx, cy)) && !this.placeholders.has(this.key(cx, cy))) { this.placeholder(cx, cy); made++; }
    if (this.pending.size < Math.max(3, this.workers.length * 2 + 1)) {
      const want: [number, number, number][] = [];
      const pcx = (this.player.x + ax * 0.4) / CHUNK_PX, pcy = (this.player.y + ay * 0.4) / CHUNK_PX;
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const k = this.key(cx, cy);
        if (this.chunks.has(k) || this.pending.has(k)) continue;
        want.push([cx, cy, (cx + 0.5 - pcx) ** 2 + (cy + 0.5 - pcy) ** 2]);
      }
      want.sort((a, b) => a[2] - b[2]).slice(0, 3).forEach(([cx, cy]) => this.requestChunk(cx, cy));
    }
    for (const k of [...this.placeholders.keys()]) { const [cx, cy] = k.split(',').map(Number); if (this.chunks.has(k) || cx < x0 - 2 || cx > x1 + 2 || cy < y0 - 2 || cy > y1 + 2) this.dropPlaceholder(k); }
    for (const [k, c] of this.chunks) {
      const [cx, cy] = k.split(',').map(Number);
      if (cx < x0 - 1 || cx > x1 + 1 || cy < y0 - 1 || cy > y1 + 1) { c.img.destroy(); this.textures.remove(`ch:${k}`); this.chunks.delete(k); }
    }
    // les données de terrain des chunks lointains sont libérées aussi
    if (this.biomeMaps.size > 120) for (const k of [...this.biomeMaps.keys()]) {
      const [cx, cy] = k.split(',').map(Number);
      if (cx < x0 - 6 || cx > x1 + 6 || cy < y0 - 6 || cy > y1 + 6) {
        this.biomeMaps.delete(k); this.flagMaps.delete(k); this.propMaps.delete(k);
        for (const [id, p] of this.pois) if (Math.floor(p.x / CHUNK) === cx && Math.floor(p.y / CHUNK) === cy) { this.pois.delete(id); this.crateImgs.get(id)?.destroy(); this.crateImgs.delete(id); }
      }
    }
  }
  biomeAt(tx: number, ty: number): Biome {
    const cx = Math.floor(tx / CHUNK), cy = Math.floor(ty / CHUNK);
    const m = this.biomeMaps.get(this.key(cx, cy));
    if (m) return BIOME_LIST[m[(ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK)]];
    return terrainAt(tx, ty, this.s.seed);
  }
  flagAt(tx: number, ty: number): number {
    const cx = Math.floor(tx / CHUNK), cy = Math.floor(ty / CHUNK);
    const m = this.flagMaps.get(this.key(cx, cy));
    return m ? m[(ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK)] : 0;
  }
  private walkable = (tx: number, ty: number) => {
    const fl = this.flagAt(tx, ty);
    if (fl & FLAG_SOLID) return false;
    if (this.solidStruct.has(tx + ',' + ty)) return false;
    if (this.dugSet.has(tx + ',' + ty)) return true;
    if (fl & FLAG_BRIDGE) return true;
    const b = this.biomeAt(tx, ty);
    if (b === 'deep' && this.iceAt(tx, ty)) return true;
    return (b !== 'deep' || this.hasBoat()) && b !== 'peak';
  };
  /** L'hiver, rivières et lacs (eau douce) sont gelés : on marche dessus. */
  iceAt(tx: number, ty: number) { return winter(this.s) && this.shownSeason === 3 && (this.flagAt(tx, ty) & FLAG_FRESH) !== 0; }
  /** Barque possédée : l'eau profonde devient praticable, et rapide. */
  hasBoat() { return (this.s.inv.barque || 0) > 0; }
  private tileCost = (tx: number, ty: number) => {
    if (this.flagAt(tx, ty) & FLAG_ROAD) return 0.8;
    const b = this.biomeAt(tx, ty);
    if ((b === 'shallow' || b === 'deep') && this.iceAt(tx, ty)) return 1.2;
    if ((b === 'shallow' || b === 'deep') && this.hasBoat()) return 0.85;
    return b === 'shallow' ? 2.6 : b === 'swamp' ? 2.2 : b === 'snow' || b === 'rock' ? 1.4 : b === 'forest' || b === 'pine' ? 1.15 : 1;
  };
  private playerTile() { return { x: Math.floor(this.player.x / TILE), y: Math.floor(this.player.y / TILE) }; }
  private poiAt(tx: number, ty: number, pad = 0): Poi | null {
    for (const p of this.pois.values()) if (tx >= p.x - pad && tx < p.x + p.w + pad && ty >= p.y - pad && ty < p.y + p.h + pad) return p;
    return null;
  }
  /** Lieu sous un point de l'écran : tient compte du toit et de la façade des bâtiments (vue 3/4). */
  private poiAtPx(wx: number, wy: number): Poi | null {
    let best: Poi | null = null;
    for (const p of this.pois.values()) {
      const top = p.solid ? p.y * TILE - wallH(p) : p.y * TILE;
      if (wx >= p.x * TILE && wx < (p.x + p.w) * TILE && wy >= top && wy < (p.y + p.h) * TILE && (!best || p.y + p.h > best.y + best.h)) best = p;
    }
    return best;
  }
  /** Case où se placer pour fouiller un lieu : devant la porte, sinon la plus proche autour. */
  private poiGoal(p: Poi): { x: number; y: number } | null {
    if (!p.solid) return { x: Math.floor(p.x + p.w / 2), y: p.y + p.h - 1 };
    if (p.ob) {
      // bâtiment orienté : devant la porte (côté rue), sinon la case libre la plus proche autour
      const o = p.ob, vx = -Math.sin(o.ang), vy = Math.cos(o.ang);
      const dx = o.cx + vx * o.front * (o.dep / 2 + 0.9), dy = o.cy + vy * o.front * (o.dep / 2 + 0.9);
      for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const tx = Math.floor(dx) + i, ty = Math.floor(dy) + j;
        if (Math.max(Math.abs(i), Math.abs(j)) === r && this.walkable(tx, ty)) return { x: tx, y: ty };
      }
    }
    const door = { x: p.x + Math.floor(p.w / 2), y: p.y + p.h };
    if (this.walkable(door.x, door.y)) return door;
    const t = this.playerTile(), c: { x: number; y: number }[] = [];
    for (let i = p.x - 1; i <= p.x + p.w; i++) c.push({ x: i, y: p.y - 1 }, { x: i, y: p.y + p.h });
    for (let j = p.y; j < p.y + p.h; j++) c.push({ x: p.x - 1, y: j }, { x: p.x + p.w, y: j });
    return c.filter(q => this.walkable(q.x, q.y)).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0] || null;
  }
  private nearWater() {
    const t = this.playerTile();
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = this.biomeAt(t.x + i, t.y + j); if ((b === 'shallow' || b === 'deep') && !(this.flagAt(t.x + i, t.y + j) & FLAG_BRIDGE)) return true; }
    return false;
  }
  private nearFire() {
    const s = this.s, near = (x: number, y: number) => Math.hypot(x - this.player.x, y - this.player.y) < 56;
    return s.camps.some(c => c.until > s.time && near(c.x, c.y)) || s.structures.some(st => st.type === 'foyer' && st.built && (st.fuelUntil || 0) > s.time && near(st.x, st.y));
  }
  // ---------- constructions orientées (tournées librement comme les bâtiments du monde)
  private ghostAng = 0;
  private ghostPos = { x: 0, y: 0 };
  private obCache = new Map<string, { key: string; dx: number; dy: number; foot: number; bw: number; bh: number }>();
  private isOb(st: Structure) { return st.ang !== undefined && !!ORIENTED[st.type]; }
  private obTex(t: StructType, ang: number) {
    const sp = ORIENTED[t]!, key = `ob:${t}:${Math.round(ang * 180 / Math.PI)}`;
    let e = this.obCache.get(key);
    if (!e) {
      const r = orientedStruct(sp.style, 0, 0, sp.len, sp.dep, ang, 0.37, sp.floors || 1);
      const c = document.createElement('canvas'); c.width = r.bw; c.height = r.bh;
      c.getContext('2d')!.putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.bw, r.bh), 0, 0);
      if (!this.textures.exists(key)) this.textures.addCanvas(key, c);
      e = { key, dx: r.bx, dy: r.by, foot: r.foot, bw: r.bw, bh: r.bh }; this.obCache.set(key, e);
    }
    return e;
  }
  /** Tuiles occupées par une construction. */
  private structTiles(t: StructType, x: number, y: number, ang?: number): string[] {
    if (t === 'logis') return [];
    const out = new Set<string>(), sp = ORIENTED[t];
    if (ang !== undefined && sp) {
      const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
      for (let u = -sp.len / 2 + 0.15; u <= sp.len / 2 - 0.15; u += 0.3) for (let v = -sp.dep / 2 + 0.1; v <= sp.dep / 2 - 0.1 + 1e-6; v += 0.3)
        out.add(Math.floor(x / TILE + ux * u + vx * v) + ',' + Math.floor(y / TILE + uy * u + vy * v));
      if (sp.dep < 0.6) for (let u = -sp.len / 2 + 0.15; u <= sp.len / 2 - 0.15; u += 0.3) out.add(Math.floor(x / TILE + ux * u) + ',' + Math.floor(y / TILE + uy * u));
    } else {
      const d = STRUCTS[t];
      for (let ty = Math.floor((y - d.h + 4) / TILE); ty <= Math.floor((y - 3) / TILE); ty++)
        for (let tx = Math.floor((x - d.w / 2 + 3) / TILE); tx <= Math.floor((x + d.w / 2 - 3) / TILE); tx++) out.add(tx + ',' + ty);
    }
    return [...out];
  }
  /** Point d'accès : devant la porte pour une construction orientée. */
  private anchor(st: Structure) {
    if (!this.isOb(st)) return { x: st.x, y: st.y };
    const sp = ORIENTED[st.type]!, a = st.ang!, d = (sp.dep / 2 + 0.7) * TILE;
    return { x: st.x - Math.sin(a) * d, y: st.y + Math.cos(a) * d };
  }
  private nearStruct(): Structure | null {
    let best: Structure | null = null, bd = 26;
    for (const st of this.s.structures) { const a = this.anchor(st), d = Math.hypot(a.x - this.player.x, a.y - this.player.y); if (d < bd) { bd = d; best = st; } }
    return best;
  }
  private allNpcs(): Npc[] { return [...this.wild.values(), ...this.s.npcs]; }
  private residents() { return this.s.npcs.filter(n => n.status === 'resident'); }
  private campCenter(): { x: number; y: number } | null {
    const st = this.s.structures.find(x => bedsOf(x) > 0 && x.type !== 'logis') || this.s.structures.find(x => x.type === 'foyer') || this.s.structures.find(x => x.type !== 'logis') || this.s.structures[0];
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
    (Object.keys(frames) as Dir[]).forEach(d => frames[d].forEach((rows, i) => this.textures.addCanvas(`npc:${n.id}:${d}:${i}`, charBitmap(rows, npcPal(n.pal)))));
  }
  /** Un compagnon suit la joueuse à quelques pas, en file. */
  private followStep(n: Npc, idx: number, dt: number) {
    let e = this.npcSpr.get(n.id);
    const ang = Math.PI / 2 + (idx - 1) * 0.9, back = 18 + idx * 6;
    const dir = this.s.player.dir, bx = dir === 'left' ? 1 : dir === 'right' ? -1 : 0, by = dir === 'up' ? 1 : dir === 'down' ? -1 : 0;
    const tx = this.player.x + (bx ? bx * back : Math.cos(ang) * 14 * (idx - 1)), ty = this.player.y + (by ? by * back : Math.sin(ang) * 8 + 6);
    if (!e) {
      this.npcTextures(n);
      e = { spr: this.add.sprite(tx, ty, `npc:${n.id}:down:0`).setOrigin(0.5, 0.9), tx, ty, wait: 0, walk: 0, dir: 'down', hx: tx, hy: ty };
      this.npcSpr.set(n.id, e);
    }
    const dx = tx - e.spr.x, dy = ty - e.spr.y, d = Math.hypot(dx, dy);
    if (d > 260) e.spr.setPosition(tx, ty); // trop loin (après un voyage) : il rejoint
    else if (d > 4) {
      const step = Math.min(d, (d > 40 ? 70 : 54) * dt), nx = e.spr.x + dx / d * step, ny = e.spr.y + dy / d * step;
      if (this.walkable(Math.floor(nx / TILE), Math.floor((ny - 2) / TILE))) e.spr.setPosition(nx, ny); else e.spr.setPosition(nx, ny);
      e.walk += step; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      e.spr.setTexture(`npc:${n.id}:${e.dir}:${Math.floor(e.walk / 6) % 4}`);
    } else e.spr.setTexture(`npc:${n.id}:${e.dir}:0`);
    e.spr.setDepth(10 + e.spr.y / 10000);
    n.x = e.spr.x; n.y = e.spr.y;
  }
  private updateNpcs(dt: number) {
    const v = this.cameras.main.worldView, camp = this.campCenter(), night = darkness(this.s) > 0.5;
    const keep = new Set<string>();
    const fol = this.followers();
    for (const n of this.allNpcs()) {
      const resident = n.status === 'resident';
      if (n.follow && resident) { keep.add(n.id); this.followStep(n, fol.indexOf(n), dt); continue; }
      // logement : la nuit on rentre dormir (on disparaît dans la maison) ; un logement loin du camp devient le lieu de vie
      const home = resident && n.home ? this.s.structures.find(x => x.id === n.home) : undefined, ha = home ? this.anchor(home) : null;
      const sleepy = night || (this.s.time / 60 % 24) < 6;
      const homeLife = ha && camp && Math.hypot(ha.x - camp.x, ha.y - camp.y) > 400;
      const hx = ha && (sleepy || homeLife) ? ha.x : resident && camp ? camp.x : n.x, hy = ha && (sleepy || homeLife) ? ha.y : resident && camp ? camp.y : n.y;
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
      if (ha && sleepy) { // rentrer : on vise la porte, puis on disparaît à l'intérieur
        const dx = ha.x - e.spr.x, dy = ha.y - e.spr.y, d = Math.hypot(dx, dy);
        if (d > 200) { e.spr.setPosition(ha.x, ha.y); }
        if (d < 4) { e.spr.setVisible(false); e.tx = ha.x; e.ty = ha.y; e.wait = 0.5; }
        else { const step = Math.min(d, 24 * dt); e.spr.setVisible(true); e.spr.x += dx / d * step; e.spr.y += dy / d * step; e.walk += step; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); e.spr.setTexture(`npc:${n.id}:${e.dir}:${Math.floor(e.walk / 6) % 4}`); }
        e.spr.setDepth(10 + e.spr.y / 10000); n.x = e.spr.x; n.y = e.spr.y;
        continue;
      }
      if (!e.spr.visible) e.spr.setVisible(true);
      if (e.wait > 0) { e.wait -= dt; e.spr.setTexture(`npc:${n.id}:${e.dir}:0`); }
      else {
        const dx = e.tx - e.spr.x, dy = e.ty - e.spr.y, d = Math.hypot(dx, dy);
        if (d < 1) {
          const R = resident ? (night ? 26 : 70) : 30;
          e.tx = e.hx + (Math.random() - 0.5) * 2 * R; e.ty = e.hy + (Math.random() - 0.5) * 1.4 * R;
          const tb = this.biomeAt(Math.floor(e.tx / TILE), Math.floor(e.ty / TILE));
          if (tb === 'deep' || tb === 'shallow' || !this.walkable(Math.floor(e.tx / TILE), Math.floor(e.ty / TILE))) { e.tx = e.spr.x; e.ty = e.spr.y; }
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
  /** Troc : prix de reprise selon la compétence Commandement. */
  trade(n: Npc) {
    if (!n.trader) return;
    const day = Math.floor(this.s.time / 1440);
    if (n.trader.day !== day) { n.trader.stock = traderStock(n.id, day, this.s.seed); n.trader.day = day; } // nouvel arrivage chaque jour
    const rate = Math.min(0.85, 0.6 + 0.025 * level(this.s, 'commandement'));
    this.hud.openTrade(n, rate, (gave, got) => { this.xp('commandement', 2 + Math.round((gave + got) / 15)); this.log(`Troc avec ${n.name} : ${gave} contre ${got}.`, 2500); this.hud.update(this.s, this.placeName()); });
  }
  private talk(n: Npc) {
    this.persistWild(n);
    const resident = n.status === 'resident';
    const shelter = bedCount(this.s.structures) > 0;
    const wait = this.s.time - n.lastAsk < 720;
    this.hud.openTalk(n, resident, {
      chance: recruitChance(n, shelter, this.residents().length, recruitBonus(this.s)), canAsk: !wait, food: !!this.foodInInv(), followers: this.followers().length,
      why: wait ? 'Tu lui as déjà demandé récemment : reviens dans quelques heures.' : !shelter ? 'Sans lit (abri, cabane, maison…), peu de survivants acceptent de venir.' : undefined,
    });
  }
  followers() { return this.s.npcs.filter(n => n.status === 'resident' && n.follow); }
  npcAction(n: Npc, act: 'recruit' | 'gift' | 'dismiss' | 'job' | 'follow' | 'unfollow', job?: Job) {
    const s = this.s;
    if (act === 'follow') {
      if (this.followers().length >= 3) return;
      n.follow = true; this.hud.close(); this.xp('commandement', 3);
      this.hud.toast(`${n.name} t'accompagne : il porte 8 kg, aide à fouiller et se bat à tes côtés.`, 4500); return;
    }
    if (act === 'unfollow') { n.follow = false; const c = this.campCenter(); if (c) { n.x = c.x; n.y = c.y; } this.hud.close(); this.hud.toast(`${n.name} rentre au camp.`); return; }
    if (act === 'gift') {
      const f = this.foodInInv(); if (!f || !take(s, f)) return;
      n.gifts++; n.hunger = Math.min(100, n.hunger + (f === 'conserve' ? 35 : f === 'biscuits' ? 20 : 8)); n.morale = Math.min(100, n.morale + 5);
      this.xp('commandement', 4);
      this.hud.toast(`Tu donnes : ${ITEMS[f].name}. ${n.name} te remercie.`); this.talk(n); return;
    }
    if (act === 'job' && job) { n.job = job; this.hud.toast(`${n.name} : ${JOBS[job].name}`); return; }
    if (act === 'dismiss') {
      s.npcs = s.npcs.filter(x => x.id !== n.id); s.gone.push(n.id);
      this.npcSpr.get(n.id)?.spr.destroy(); this.npcSpr.delete(n.id);
      this.hud.close(); this.log(`${n.name} quitte le camp.`); return;
    }
    if (act === 'recruit') {
      const shelter = bedCount(s.structures) > 0;
      if (Math.random() < recruitChance(n, shelter, this.residents().length, recruitBonus(this.s))) {
        n.status = 'resident'; n.job = 'repos'; n.loyalty = 20; this.xp('commandement', 25); assignHomes(s.npcs.includes(n) ? s.npcs : [...s.npcs, n], s.structures);
        const c = this.campCenter(); if (c) { n.x = c.x; n.y = c.y; }
        this.npcSpr.get(n.id)?.spr.destroy(); this.npcSpr.delete(n.id);
        this.hud.close();
        this.log(c ? `${n.name} rejoint ton camp ! Donne-lui une tâche dans « Survivants ».` : `${n.name} te suivra dès que tu auras construit un camp.`, 4500);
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
      const cm = campMods(s);
      s.npcs = npcHour(s.npcs, s.lastHour % 24, s.structures, fire, { msg: m => this.log(m), morale: cm.morale, prod: cm.prod, loyal: cm.loyal });
      for (const n of s.npcs.filter(x => x.follow && x.status === 'resident')) {
        n.hunger = Math.max(0, n.hunger - 3.2); n.thirst = Math.max(0, n.thirst - 4.5);
        if (n.hunger < 45) for (const [id, v] of [['conserve', 35], ['viande_cuite', 40], ['patate_cuite', 30], ['biscuits', 20], ['baies', 8]] as [ItemId, number][]) if (take(s, id)) { n.hunger = Math.min(100, n.hunger + v); break; }
        if (n.thirst < 45) { if (take(s, 'eau_propre')) n.thirst = Math.min(100, n.thirst + 35); else if (take(s, 'eau_sale')) n.thirst = Math.min(100, n.thirst + 25); }
        n.morale = Math.max(0, Math.min(100, n.morale + (n.hunger < 20 || n.thirst < 20 ? -3 : 0.5)));
        if ((n.hp ?? 100) < 100) n.hp = Math.min(100, (n.hp ?? 100) + 2);
        if (n.hunger <= 0 && n.thirst <= 0) { n.follow = false; this.hud.toast(`${n.name}, affamé et assoiffé, rentre au camp.`, 4500); }
      }
      for (const n of s.npcs) if (n.trader?.leaveAt && s.lastHour * 60 > n.trader.leaveAt) { s.npcs = s.npcs.filter(x => x !== n); this.log(`${n.name} reprend la route.`, 3000); break; }
      if (s.lastHour % 24 === 0) this.newDay();
      if (s.lastHour % 24 === 2) this.nightRaid(k === 1 && H === s.lastHour);
    }
    if (s.lastHour < H) s.lastHour = H;
    for (const id of before) if (!s.npcs.some(n => n.id === id)) { s.gone.push(id); this.npcSpr.get(id)?.spr.destroy(); this.npcSpr.delete(id); }
  }
  /**
   * Raid de pillards sur le camp (la nuit). Défense : gardes, palissades, tour de guet.
   * Si la joueuse est au camp et éveillée, c'est un vrai combat avec les gardes à ses côtés ; sinon le résultat est calculé.
   */
  private nightRaid(live: boolean) {
    const s = this.s, res = this.residents().filter(n => !n.follow), day = Math.floor(s.time / 1440), c = this.campCenter();
    if (!c || res.length < 2 || day < 5) return;
    const p = Math.min(0.28, 0.05 + 0.025 * res.length) * (s.structures.some(x => x.type === 'tour' && x.built) ? 0.7 : 1);
    if (hash2(day, 77, s.seed + 990) > p) return;
    const guards = res.filter(n => n.job === 'garde');
    const walls = s.structures.filter(x => x.type === 'palissade' && x.built).length;
    const defense = guards.reduce((a, n) => a + 4 + n.skills.garde * 1.5, 0) + (res.length - guards.length) * 0.8 + Math.min(12, walls * 1.5) + (s.structures.some(x => x.type === 'tour' && x.built) ? 3 : 0);
    const attack = 3 + day / 8 + hash2(day, 78, s.seed + 991) * 5;
    const n = Math.min(4, 2 + Math.floor(day / 12));
    const kinds: FoeKind[] = (['raider', 'raider', 'gunner', 'raider'] as FoeKind[]).slice(0, n);
    const near = Math.hypot(this.player.x - c.x, this.player.y - c.y) < 500;
    if (live && near && !this.task && !this.travel && !this.combat && !s.dead) {
      this.log('Alerte ! Des pillards attaquent le camp !', 3000);
      this.startCombat(kinds, `Raid sur le camp : ${kinds.length} pillards`, null, { allies: guards.slice(0, 3), after: r => {
        if (r === 'win') { this.storeAdd('ferraille', 2); this.storeAdd('munitions', 3); this.log('Le raid est repoussé ! Les pillards laissent de la ferraille et des cartouches au camp.'); }
        else this.raidLoss(guards);
      } });
      return;
    }
    if (defense >= attack) {
      this.storeAdd('ferraille', 1 + Math.floor(defense / 8));
      for (const g of guards) g.skills.garde = Math.min(5, g.skills.garde + (Math.random() < 0.15 ? 1 : 0));
      this.log(`Cette nuit, des pillards ont tenté un raid : ${guards.length ? `tes gardes (${guards.map(g => g.name).join(', ')}) les ont repoussés` : 'les palissades les ont arrêtés'}.`, 5000);
    } else this.raidLoss(guards);
  }
  /** Raid perdu : une partie des réserves est volée, quelqu'un est blessé, le moral baisse. */
  private raidLoss(guards: Npc[]) {
    const s = this.s, stores = s.structures.filter(x => isStore(x));
    let stolen = 0;
    for (const st of stores) for (const [id, q] of Object.entries(st.store || {}) as [ItemId, number][]) {
      const k = Math.floor(q * 0.3); if (k > 0) { st.store![id] = q - k; if (!st.store![id]) delete st.store![id]; stolen += k; }
    }
    const res = this.residents().filter(n => !n.follow), hurt = (guards[0] || res[Math.floor(Math.random() * res.length)]);
    if (hurt) { hurt.hp = Math.max(10, (hurt.hp ?? 100) - 45); }
    for (const n of res) n.morale = Math.max(0, n.morale - 12);
    this.log(`Raid de pillards ! ${stolen ? `${stolen} objet${stolen > 1 ? 's' : ''} volé${stolen > 1 ? 's' : ''} dans les réserves` : 'Ils n\'ont rien trouvé à voler'}${hurt ? `, ${hurt.name} est blessé(e)` : ''}. Des gardes et des palissades aideraient.`, 6000);
  }
  /** Dépose des objets dans le premier rangement du camp (sinon dans le sac). */
  private storeAdd(id: ItemId, n: number) {
    const st = this.s.structures.find(x => isStore(x));
    if (st) { st.store = st.store || {}; st.store[id] = (st.store[id] || 0) + n; } else add(this.s, id, n);
  }
  /** Chaque jour : expérience de commandement, radio, tour de guet. */
  private newDay() {
    const s = this.s, res = this.residents().length;
    if (res) this.xp('commandement', 3 * res);
    if (s.structures.some(x => x.type === 'radio' && x.built)) {
      const c = this.campCenter()!, found = s.found as Found[];
      let n = 0;
      for (const st of sitesIn(c.x / TILE - 1500, c.y / TILE - 1500, c.x / TILE + 1500, c.y / TILE + 1500, s.seed)) {
        if (n >= 2 || found.some(f => f.id === st.id) || Math.random() > 0.08) continue;
        found.push({ id: st.id, kind: st.kind, name: st.name, x: st.x, y: st.y, n: st.buildings.length }); n++;
      }
      if (n) this.hud.toast(`La radio capte des messages : ${n} lieu${n > 1 ? 'x' : ''} ajouté${n > 1 ? 's' : ''} à la carte.`, 5000);
      if (Math.random() < 0.3) {
        const nn = makeNpc(`r:${Math.floor(s.time)}`, c.x + 30, c.y + 20); this.wild.set(nn.id, nn);
        this.hud.toast(`Un survivant a entendu ton appel radio : ${nn.name} attend au camp.`, 5000);
      }
    }
    for (const t of s.structures) if (t.type === 'tour' && t.built) this.fog.reveal(t.x / TILE, t.y / TILE, 160);
    const day = Math.floor(s.time / 1440), c = this.campCenter();
    if (c && res >= 1 && day % 5 === 2 && !s.npcs.some(n => n.trader?.leaveAt)) {
      const n = makeNpc(`caravane:${day}`, c.x + 40, c.y + 24);
      n.name = `${n.name} (caravane)`;
      n.trader = { stock: traderStock(n.id, day, s.seed), day, leaveAt: s.time + 30 * 60 };
      // une caravane apporte plus de choses
      for (const [id, q] of [['conserve', 3], ['eau_propre', 4], ['munitions', 6], ['medicaments', 1]] as [ItemId, number][]) n.trader.stock[id] = (n.trader.stock[id] || 0) + q;
      s.npcs.push(n);
      this.log(`Une caravane de marchands fait halte au camp jusqu'à demain : ${n.name.replace(' (caravane)', '')} propose du troc.`, 6000);
    }
  }
  private onBuilt(t: StructType) {
    if (t === 'tour') { const st = this.s.structures.find(x => x.type === 'tour' && x.built)!; this.fog.reveal(st.x / TILE, st.y / TILE, 160); this.hud.toast('Depuis la tour, tu découvres les environs (carte).', 4000); }
  }
  /** Logement (abri, maison construite ou occupée) tout proche : on y dort à l'abri. */
  private homeNear(): Structure | null {
    let best: Structure | null = null, bd = 36;
    for (const st of this.s.structures) { if (bedsOf(st) <= 0) continue; const a = this.anchor(st), d = Math.hypot(a.x - this.player.x, a.y - this.player.y); if (d < bd) { bd = d; best = st; } }
    return best;
  }
  private sheltered() { return !!this.homeNear(); }
  private placeCache = { k: '', v: '' };
  placeName() {
    const t = this.playerTile(), k = `${t.x >> 2},${t.y >> 2}`;
    if (this.placeCache.k === k) return this.placeCache.v;
    let v = BIOME_FR[this.biomeAt(t.x, t.y)];
    const town = settlementsNear(t.x, t.y, this.s.seed).find(s => Math.hypot(t.x - s.x, t.y - s.y) < s.r + 6);
    if (town) v = `${town.name} · ${SET_FR[town.kind]}`;
    else { const site = sitesIn(t.x - 40, t.y - 40, t.x + 40, t.y + 40, this.s.seed).find(s => Math.hypot(t.x - s.x, t.y - s.y) < s.r + 4); if (site) v = site.name; }
    this.placeCache = { k, v };
    return v;
  }
  /** Révèle la carte autour de la joueuse et découvre les lieux proches. */
  private revealAround() {
    const t = this.playerTile();
    const eye = perk(this.s, 'oeil') ? 2 : 1;
    this.fog.reveal(t.x, t.y, (this.travel ? 48 : 40) * eye);
    const found = this.s.found as Found[];
    for (const st of sitesIn(t.x - 70, t.y - 70, t.x + 70, t.y + 70, this.s.seed)) {
      if (found.some(f => f.id === st.id) || Math.hypot(st.x - t.x, st.y - t.y) > st.r + 40 * eye) continue;
      found.push({ id: st.id, kind: st.kind, name: st.name, x: st.x, y: st.y, n: st.buildings.length });
      this.hud.toast(`Lieu découvert : <b>${st.name}</b> (ajouté à la carte)`, 4000);
    }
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
    const poi = this.poiAtPx(p.worldX, p.worldY);
    this.targetPoi = poi;
    if (poi && p.wasTouch) this.hud.tooltip(this.poiInfo(poi), p.event instanceof MouseEvent || (p.event as any)?.clientX ? (p.event as any).clientX : p.x, (p.event as any)?.clientY ?? p.y);
    const goal = poi ? this.poiGoal(poi) : { x: tx, y: ty };
    if (!goal) { this.hud.toast('Impossible d\'approcher de ce bâtiment'); return; }
    this.goTo(goal.x, goal.y, poi ? undefined : { x: p.worldX, y: p.worldY + 4 });
  }
  private goTo(gx: number, gy: number, exact?: { x: number; y: number }) {
    const st = this.playerTile();
    const path = findPath(st.x, st.y, gx, gy, this.walkable, this.tileCost, 6000);
    if (!path) { this.hud.toast('Impossible d\'aller là-bas'); return; }
    const pts = path.map(n => ({ x: n.x * TILE + 8, y: n.y * TILE + 12 }));
    pts[0] = { x: this.player.x, y: this.player.y };
    if (exact && Math.floor(exact.x / TILE) === gx && Math.floor((exact.y - 4) / TILE) === gy) pts[pts.length - 1] = exact;
    // lissage : on saute les étapes intermédiaires quand la ligne droite est praticable (trajets à n'importe quel angle)
    const clear = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
      for (let k = 1; k < n; k++) {
        const x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n, tx = Math.floor(x / TILE), ty = Math.floor((y - 2) / TILE);
        if (!this.walkable(tx, ty) || this.tileCost(tx, ty) > 1.5) return false;
      }
      return true;
    };
    const out: { x: number; y: number }[] = [];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !clear(pts[i], pts[j])) j--;
      out.push(pts[j]); i = j;
    }
    this.path = out;
  }
  private onHover(p: Phaser.Input.Pointer) {
    const st = this.s.structures.find(x => {
      if (this.isOb(x)) { const e = this.obTex(x.type, x.ang!); return p.worldX > x.x + e.dx && p.worldX < x.x + e.dx + e.bw && p.worldY > x.y + e.dy && p.worldY < x.y + e.foot + 2; }
      return Math.abs(x.x - p.worldX) < STRUCTS[x.type].w / 2 + 2 && p.worldY < x.y + 2 && p.worldY > x.y - STRUCTS[x.type].h - 2;
    });
    if (st) { this.hud.tooltip(this.structInfo(st), (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY); return; }
    const poi = this.poiAtPx(p.worldX, p.worldY);
    this.hud.tooltip(poi ? this.poiInfo(poi) : null, (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY);
  }
  private structInfo(st: Structure) {
    const d = STRUCTS[st.type], s = this.s;
    if (!st.built) return `<b>${structName(st)}</b><br>${st.type === 'logis' ? 'Réparation' : 'Chantier'} : ${Math.round(st.progress)} / ${d.minutes} min`;
    let extra = d.desc;
    if (st.type === 'foyer') extra = (st.fuelUntil || 0) > s.time ? `Allumé encore ${Math.round(((st.fuelUntil || 0) - s.time) / 60 * 10) / 10} h` : 'Éteint';
    if (d.cap) extra = `${Math.floor(st.stock || 0)} / ${d.cap} prêt(s) à récupérer`;
    const nObj = Object.values(st.store || {}).reduce((a, b) => a + (b || 0), 0);
    if (st.type === 'coffre') extra = `${nObj} objet(s)`;
    else if (bedsOf(st) > 0 || isStore(st)) extra = [bedsOf(st) ? `Lits : ${s.npcs.filter(n => n.home === st.id).length} / ${bedsOf(st)} occupés${s.npcs.some(n => n.home === st.id) ? ` (${s.npcs.filter(n => n.home === st.id).map(n => n.name).join(', ')})` : ''}` : '', isStore(st) ? `rangement : ${nObj} objet(s)` : ''].filter(Boolean).join(' · ');
    return `<b>${structName(st)}</b><br>${extra}`;
  }
  private poiInfo(p: Poi) {
    const done = this.s.searched.includes(p.id);
    const min = Math.round(SEARCH_MIN[p.type] * (has(this.s, 'lampe') ? 0.75 : 1));
    return `<b>${p.name}</b><br>${done ? '<span class="muted">Déjà fouillé</span>' : `Fouille ~${min} min`}${p.solid && darkness(this.s) > 0.6 && !has(this.s, 'lampe') ? '<br><span style="color:var(--red)">Trop sombre sans lampe</span>' : ''}`;
  }
  private static MOVE_KEYS: Record<string, [number, number]> = { arrowup: [0, -1], z: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], q: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  /** Direction voulue par le clavier ou l'appui maintenu (vecteur normalisé), ou null. */
  private moveIntent(): { x: number; y: number } | null {
    let x = 0, y = 0;
    for (const k of this.keysDown) { const v = WorldScene.MOVE_KEYS[k]; if (v) { x += v[0]; y += v[1]; } }
    if (this.press) {
      const p = this.input.activePointer;
      if (!this.press.hold && (this.time.now - this.press.t0 > 260 || Math.hypot(p.x - this.press.x, p.y - this.press.y) > 14)) this.press.hold = true;
      if (this.press.hold) {
        const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
        x = w.x - this.player.x; y = w.y - this.player.y;
        if (Math.hypot(x, y) < 6) return { x: 0, y: 0 };
      }
    }
    const L = Math.hypot(x, y);
    return L > 0 ? { x: x / L, y: y / L } : null;
  }
  /** Marche directe dans une direction, en glissant le long des obstacles. */
  private freeStep(v: { x: number; y: number }, step: number) {
    const ok = (x: number, y: number) => this.walkable(Math.floor(x / TILE), Math.floor((y - 2) / TILE));
    const nx = this.player.x + v.x * step, ny = this.player.y + v.y * step;
    if (ok(nx, ny)) this.player.setPosition(nx, ny);
    else if (v.x && ok(nx, this.player.y)) this.player.x = nx;
    else if (v.y && ok(this.player.x, ny)) this.player.y = ny;
    else return 0;
    return step;
  }
  private onKey(e: KeyboardEvent) {
    const mk = e.key.toLowerCase();
    if (WorldScene.MOVE_KEYS[mk] && !this.hud.modalOpen && !this.map.isOpen) { this.keysDown.add(mk); return; }
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (this.map.isOpen) { this.map.close(); return; } if (this.placing) this.cancelPlace(); this.hud.close(); return; }
    if (this.map.isOpen) return;
    if (k === 'i' || k === 'tab') { e.preventDefault(); this.hud.toggle('inv'); return; }
    if (k === 'c') { this.hud.toggle('craft'); return; }
    if (k === 'b') { this.hud.toggle('build'); return; }
    if (k === 'm') { this.map.toggle(); return; }
    if (k === 'p') { this.hud.toggle('npcs'); return; }
    if (k === 'k') { this.hud.toggle('perso'); return; }
    if (this.placing && k === 't') { this.rotateGhost(e.shiftKey ? -1 : 1); return; }
    if (k === 't') { this.hud.toggle('tech'); return; }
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
      const rot: Action[] = ORIENTED[this.placing] ? [{ id: 'place-rotl', label: '↺ Tourner', key: 'Maj+T' }, { id: 'place-rotr', label: 'Tourner ↻', key: 'T' }] : [];
      return [{ id: 'place-confirm', label: `Construire ici : ${STRUCTS[this.placing].name}`, main: true, disabled: !this.ghostOk, key: 'Entrée' }, ...rot,
        { id: 'place-cancel', label: 'Annuler', key: 'Échap' }];
    }
    const t = this.playerTile(), b = this.biomeAt(t.x, t.y), s = this.s;
    const npc = this.nearNpc();
    if (npc) out.push({ id: 'talk', label: `Parler à ${npc.name}${npc.status === 'resident' ? '' : ' (survivant)'}`, key: 'F', main: true });
    const st = this.nearStruct();
    if (st) {
      const d = STRUCTS[st.type];
      if (!st.built) out.push({ id: 'site', label: `${st.type === 'logis' ? 'Réparer' : 'Construire'} : ${structName(st)} (${Math.round(d.minutes - st.progress)} min)`, key: 'F', main: true });
      else if (isStore(st) && (st.type === 'coffre' || !STRUCTS[st.type].cap)) out.push({ id: 'chest', label: st.type === 'coffre' ? 'Ouvrir le coffre' : `Rangement : ${structName(st)}`, key: 'F', main: true });
      else if (st.type === 'foyer') {
        const lit = (st.fuelUntil || 0) > s.time;
        out.push(lit ? { id: 'fuel', label: 'Ajouter du bois (+3 h)', key: 'F', main: true, disabled: !has(s, 'bois') }
          : { id: 'fuel', label: 'Allumer le foyer (1 bois, 1 allumette)', key: 'F', main: true, disabled: !has(s, 'bois') || !has(s, 'allumettes') });
      } else if (d.cap) {
        const n = Math.floor(st.stock || 0);
        out.push({ id: 'collect', label: `Récupérer : ${ITEMS[d.product!].name} (${n})`, key: 'F', main: n > 0, disabled: n < 1 });
      } else if (st.type === 'etabli') {
        out.push({ id: 'study', label: has(s, 'notes') ? `Étudier des documents (${s.inv.notes})` : 'Étudier (il faut des documents)', key: 'F', main: has(s, 'notes'), disabled: !has(s, 'notes') });
      }
    }
    const poi = st && st.type !== 'logis' ? null : this.poiAt(t.x, t.y, 1);
    if (poi) {
      const done = this.s.searched.includes(poi.id);
      out.push({ id: 'search', label: done ? `${poi.name} (fouillé)` : `Fouiller : ${poi.name}`, key: 'F', main: !done, disabled: done });
      if (HABITABLE.includes(poi.type) && poi.solid && !this.s.structures.some(x => x.poiId === poi.id))
        out.push({ id: 'claim', label: `S'installer : ${poi.name}${(poi.ruin ?? 0) > 0.62 ? ' (à réparer)' : ''}` });
    }
    if (b === 'forest' || b === 'pine' || b === 'toxic' || b === 'swamp' || (b === 'snow' && !poi)) out.push({ id: 'wood', label: 'Ramasser du bois', key: 'E' });
    else if (b === 'rock' || b === 'sand' || b === 'dry' || b === 'tundra' || b === 'peak') out.push({ id: 'stone', label: 'Ramasser des pierres', key: 'E' });
    else if (b === 'urban') out.push({ id: 'scrap', label: 'Récupérer de la ferraille', key: 'E' });
    const field = (this.flagAt(t.x, t.y) & FLAG_FIELD) !== 0;
    if (b === 'forest' || b === 'grass' || b === 'swamp' || field) out.push({ id: 'berries', label: field ? 'Glaner dans les champs' : 'Chercher des baies' });
    if (this.nearWater()) { out.push({ id: 'water', label: 'Puiser de l\'eau' }); out.push({ id: 'fish', label: has(s, 'canne') ? 'Pêcher' : 'Pêcher (il faut une canne)', disabled: !has(s, 'canne') }); }
    if (this.peakNear().length) out.push(has(s, 'pioche') ? { id: 'dig', label: 'Creuser la roche (pioche)', key: 'E' } : { id: 'dig', label: 'Montagne infranchissable : il faut une pioche', disabled: true });
    out.push({ id: 'sleep', label: this.homeNear() ? `Dormir : ${structName(this.homeNear()!)}` : this.nearFire() ? 'Dormir près du feu' : 'Dormir', key: 'R' });
    return out;
  }
  private refreshActions() { this.hud.setActions(this.actions()); }
  private startTask(t: Task) {
    if (t.skill) {
      if (!t.noScale) t.total *= timeMult(this.s, t.skill, t.kind);
      if (t.kind === 'craft' && this.s.structures.some(x => x.type === 'atelier' && x.built && Math.hypot(this.anchor(x).x - this.player.x, this.anchor(x).y - this.player.y) < 90)) t.total *= 0.65;
      const od = t.onDone, k = t.skill, xp = t.xp || 3;
      t.onDone = () => { od(); this.xp(k, xp); };
    }
    this.path = []; this.task = t; this.hud.tooltip(null);
  }
  /** Événement marquant : message à l'écran et ligne dans le journal du camp. */
  log(msg: string, ms = 4500) {
    const j = this.s.journal = this.s.journal || [];
    j.push({ t: this.s.time, msg }); if (j.length > 80) j.splice(0, j.length - 80);
    this.hud.toast(msg, ms);
  }
  /** Gagne de l'expérience ; annonce les niveaux gagnés. */
  xp(k: SkillKey, n: number) {
    const up = gainXp(this.s, k, n);
    if (up) this.hud.toast(`<b>${SKILLS[k].name} niveau ${up} !</b> +1 point de talent (onglet Personnage, touche K)`, 5000);
  }
  /** Une unité de plus, selon le niveau de récolte. */
  private bonus(n: number) { return n + (Math.random() < 0.05 * level(this.s, 'recolte') ? 1 : 0); }
  doAction(id: string) {
    if (this.s.dead || this.task) return;
    const s = this.s, t = this.playerTile();
    const rng = new RNG((Math.random() * 1e9) | 0);
    if (id === 'place-confirm') { this.confirmPlace(); return; }
    if (id === 'place-rotl' || id === 'place-rotr') { this.rotateGhost(id === 'place-rotr' ? 1 : -1); return; }
    if (id === 'place-cancel') { this.cancelPlace(); return; }
    const near = this.nearStruct();
    if (id === 'site' && near && !near.built) {
      const d = STRUCTS[near.type], mult = timeMult(s, 'artisanat', 'build');
      this.startTask({ label: `Chantier : ${d.name}`, total: (d.minutes - near.progress) * mult, done: 0, speed: 30, skill: 'artisanat', xp: 6 + Math.round(d.minutes / 15), noScale: true, onDone: () => {
        near.built = true; near.progress = d.minutes; this.syncStructures(); this.log(`${structName(near)} terminé !`); this.onBuilt(near.type);
      } });
      const tk = this.task!; const base = near.progress;
      (tk as any).onTick = (done: number) => { near.progress = Math.min(d.minutes, base + done / mult); };
      return;
    }
    if (id === 'chest' && near) { this.hud.openChest(near); return; }
    if (id === 'claim') {
      const t = this.playerTile(), poi = this.poiAt(t.x, t.y, 1);
      if (!poi || this.s.structures.some(x => x.poiId === poi.id)) return;
      const broken = (poi.ruin ?? 0) > 0.62, cost = STRUCTS.logis.cost;
      if (broken && !Object.entries(cost).every(([k, n]) => has(s, k as ItemId, n!))) { this.hud.toast(`Pour réparer ce bâtiment il faut : ${Object.entries(cost).map(([k, n]) => `${ITEMS[k as ItemId].name} ×${n}`).join(', ')}`, 4000); return; }
      if (broken) for (const [k, n] of Object.entries(cost)) take(s, k as ItemId, n!);
      const area = poi.ob ? poi.ob.len * poi.ob.dep : poi.w * poi.h;
      const beds = Math.max(2, Math.min(10, Math.round(area / 3) * Math.max(1, Math.min(3, poi.floors || 1))));
      // drapeau et point d'accès devant la porte
      let dx = (poi.x + poi.w / 2) * TILE, dy = (poi.y + poi.h) * TILE + 6;
      if (poi.ob) { const o = poi.ob, k = (o.dep / 2 + 0.5) * o.front; dx = (o.cx - Math.sin(o.ang) * k) * TILE; dy = (o.cy + Math.cos(o.ang) * k) * TILE + 4; }
      if (!this.walkable(Math.floor(dx / TILE), Math.floor((dy - 2) / TILE))) { dx = this.player.x; dy = this.player.y; }
      s.structures.push({ id: `lg:${poi.id}`, type: 'logis', x: Math.round(dx), y: Math.round(dy), built: !broken, progress: 0, beds, name: poi.name, poiId: poi.id, store: {} });
      this.syncStructures(); this.refreshActions();
      this.hud.toast(broken ? `${poi.name} t'appartient. Répare-le (bouton « Réparer ») pour y dormir : ${beds} lits.` : `Tu t'installes : ${poi.name} · ${beds} lits et un rangement.`, 4500);
      return;
    }
    if (id === 'study' && near) {
      if (!has(s, 'notes')) return;
      this.startTask({ label: 'Étude des documents', total: 30, done: 0, speed: 30, skill: 'artisanat', xp: 5, onDone: () => {
        if (!take(s, 'notes')) return;
        const rp = Math.round(10 * (perk(s, 'inventive') ? 1.5 : 1));
        prog(s).rp += rp; this.hud.toast(`+${rp} points de recherche (${prog(s).rp} disponibles, onglet Recherche, touche T)`, 4500); this.refreshActions();
      } });
      return;
    }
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
      if (poi.solid && darkness(s) > 0.6 && !has(s, 'lampe')) { this.hud.toast('Trop sombre pour fouiller à l\'intérieur sans lampe.'); return; }
      const min = (SEARCH_MIN[poi.type] ?? 40) * (has(s, 'lampe') ? 0.75 : 1) * (poi.floors && poi.floors > 2 ? 1.5 : 1) * (1 - 0.12 * this.followers().length);
      const fb = 0.03 * level(s, 'fouille');
      this.startTask({ label: `Fouille : ${poi.name}`, total: min, done: 0, speed: 30, skill: 'fouille', xp: poi.solid ? 8 : 4, onDone: () => {
        s.searched.push(poi.id);
        if (poi.type === 'crate') { this.crateImgs.get(poi.id)?.destroy(); this.crateImgs.delete(poi.id); this.pois.delete(poi.id); }
        const lr = new RNG(hashStr(poi.id) ^ s.seed);
        const got: string[] = [];
        for (const e of LOOT[poi.type] || LOOT.house) if (lr.chance(Math.min(0.95, e.p + fb))) { const n = lr.int(e.n[0], e.n[1]); add(s, e.id, n); got.push(`+${n} ${ITEMS[e.id].name}`); }
        this.hud.toast(got.length ? got.join('   ') : 'Rien d\'utile ici.', 3500);
        const hid = `h:${poi.id}`;
        if (poi.type !== 'car' && poi.type !== 'crate' && hashStr(hid + s.seed) % 100 < 10 && !s.gone.includes(hid) && !s.npcs.some(n => n.id === hid)) {
          const n = makeNpc(hid, this.player.x + 14, this.player.y + 4);
          this.wild.set(hid, n);
          setTimeout(() => this.hud.toast(`Quelqu'un se cachait ici : ${n.name}. Parle-lui.`, 4500), 1500);
        }
      } });
    } else if (id === 'wood') {
      this.startTask({ label: 'Ramasser du bois', total: has(s, 'hache') ? 9 : has(s, 'couteau') || has(s, 'couteau_pierre') ? 14 : 20, done: 0, speed: 30, skill: 'recolte', xp: 4, onDone: () => { const n = this.bonus(rng.int(1, 2)); add(s, 'bois', n); this.hud.toast(`+${n} Bois`); } });
    } else if (id === 'dig') {
      const cells = this.peakNear();
      if (!cells.length || !has(s, 'pioche')) return;
      this.startTask({ label: 'Creuser la roche', total: 50, done: 0, speed: 30, skill: 'recolte', xp: 6, onDone: () => {
        for (const c of cells) { const k = c.x + ',' + c.y; if (!this.dugSet.has(k)) { this.dugSet.add(k); s.dug.push(k); } }
        add(s, 'pierre', 2); s.stats.energy = Math.max(0, s.stats.energy - 6);
        this.syncDug(); this.hud.toast(`Passage creusé (+2 Pierre). Avance et recommence pour traverser la montagne.`, 3500);
      } });
    } else if (id === 'scrap') {
      this.startTask({ label: 'Récupérer de la ferraille', total: 20, done: 0, speed: 30, skill: 'recolte', xp: 4, onDone: () => { if (rng.chance(0.75)) { const n = this.bonus(rng.int(1, 2)); add(s, 'ferraille', n); this.hud.toast(`+${n} Ferraille`); } else this.hud.toast('Rien d\'utilisable.'); } });
    } else if (id === 'stone') {
      this.startTask({ label: 'Ramasser des pierres', total: 15, done: 0, speed: 30, skill: 'recolte', xp: 3, onDone: () => { const n = this.bonus(rng.int(1, 2)); add(s, 'pierre', n); this.hud.toast(`+${n} Pierre`); } });
    } else if (id === 'berries') {
      if (winter(s)) { this.hud.toast('Plus rien à cueillir en hiver.'); return; }
      this.startTask({ label: 'Chercher des baies', total: 25, done: 0, speed: 30, skill: 'recolte', xp: 4, onDone: () => {
        if (rng.chance(0.45 + 0.02 * level(s, 'recolte'))) { const n = this.bonus(rng.int(1, 3)); add(s, 'baies', n); this.hud.toast(`+${n} Baies sauvages`); } else this.hud.toast('Rien trouvé.');
      } });
    } else if (id === 'fish') {
      if (!has(s, 'canne')) { this.hud.toast('Il faut une canne à pêche (atelier : 2 bois, 1 chiffon).'); return; }
      const t = this.playerTile(), deep = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => this.biomeAt(t.x + i, t.y + j) === 'deep');
      this.startTask({ label: deep ? 'Pêche en eau profonde' : 'Pêche', total: 40, done: 0, speed: 30, skill: 'recolte', xp: 5, onDone: () => {
        const p = (deep ? 0.75 : 0.55) + 0.02 * level(s, 'recolte');
        if (rng.chance(p)) { const n = this.bonus(rng.int(1, deep ? 3 : 2)); add(s, 'poisson', n); this.hud.toast(`+${n} Poisson frais`); } else this.hud.toast('Ça ne mord pas…');
      } });
    } else if (id === 'water') {
      this.startTask({ label: 'Puiser de l\'eau', total: 5, done: 0, speed: 20, skill: 'recolte', xp: 1, onDone: () => { add(s, 'eau_sale', 1); this.hud.toast('+1 Eau non traitée'); } });
    } else if (id === 'sleep') {
      if (s.stats.energy > 92) { this.hud.toast('Pas assez fatiguée pour dormir.'); return; }
      this.startTask({ label: this.sheltered() ? 'Sommeil dans l\'abri…' : this.nearFire() ? 'Sommeil près du feu…' : 'Sommeil…', total: 8 * 60, done: 0, speed: 240, sleeping: true, skill: 'survie', xp: 4, noScale: true, onDone: () => {
        if (this.homeNear()?.type === 'infirmerie') { s.stats.health = Math.min(100, s.stats.health + 30); s.stats.sick = 0; this.hud.toast(`Réveil à l'infirmerie : soignée et guérie · énergie ${Math.round(s.stats.energy)} %`); }
        else this.hud.toast(`Réveil · énergie ${Math.round(s.stats.energy)} %`);
      } });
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
    if (id === 'medicaments' || u.cure) st.sick = 0;
    if (u.hunger && u.hunger > 0) this.xp('survie', 1);
    if (u.sickChance && Math.random() < u.sickChance * (perk(s, 'estomac') ? 0.25 : 1)) { st.sick = 10; this.hud.toast(`Ça ne passe pas… ${s.name} tombe malade.`, 3500); }
    else this.hud.toast(`${u.verb} : ${d.name}`);
  }
  /** Porter / retirer un vêtement ou une armure. */
  wear(id: ItemId | null) {
    const p = prog(this.s);
    if (p.wear) { add(this.s, p.wear); this.hud.toast(`Tu retires : ${ITEMS[p.wear].name}`); p.wear = undefined; }
    if (id && take(this.s, id)) { p.wear = id; this.hud.toast(`Tu portes : ${ITEMS[id].name}`); }
  }
  dropItem(id: ItemId) { take(this.s, id, this.s.inv[id] || 0); this.hud.toast(`${ITEMS[id].name} jeté`); }
  canCraft(r: Recipe): { ok: boolean; why?: string } {
    for (const [id, n] of Object.entries(r.needs)) if (!has(this.s, id as ItemId, n!)) return { ok: false, why: `Il manque : ${ITEMS[id as ItemId].name}` };
    for (const t of r.tools || []) if (!has(this.s, t)) return { ok: false, why: `Outil requis : ${ITEMS[t].name}` };
    if (!tech(this.s, r.tech)) return { ok: false, why: 'Technologie à découvrir dans l\'onglet Recherche.' };
    if ((r.id === 'eau' || r.id === 'viande' || r.fire) && !this.nearFire()) return { ok: false, why: 'Il faut un feu de camp allumé à proximité.' };
    if (r.at === 'forge' && !this.s.structures.some(x => x.type === 'forge' && x.built && Math.hypot(x.x - this.player.x, x.y - this.player.y) < 60)) return { ok: false, why: 'À faire près de la forge.' };
    return { ok: true };
  }
  craft(r: Recipe) {
    if (!this.canCraft(r).ok || this.task) return;
    this.hud.close();
    this.startTask({ label: `Fabrication : ${r.name}`, total: r.minutes, done: 0, speed: 30, skill: 'artisanat', kind: 'craft', xp: 3 + Math.round(r.minutes / 8), onDone: () => {
      for (const [id, n] of Object.entries(r.needs)) take(this.s, id as ItemId, n!);
      if (perk(this.s, 'econome') && Math.random() < 0.3) { const ids = Object.keys(r.needs) as ItemId[]; const back = ids[Math.floor(Math.random() * ids.length)]; add(this.s, back); this.hud.toast(`Économe : ${ITEMS[back].name} récupéré`); }
      if (r.gives) { add(this.s, r.gives.id, r.gives.n); this.hud.toast(`+${r.gives.n} ${ITEMS[r.gives.id].name}`); }
      if (r.place === 'campfire') { this.s.camps.push({ x: this.player.x + 10, y: this.player.y + 2, until: this.s.time + 6 * 60 }); this.syncFires(); this.hud.toast('Feu de camp allumé (6 h)'); }
    } });
  }
  // ---------------- construction ----------------
  canBuild(t: StructType): { ok: boolean; why?: string } {
    if (!tech(this.s, STRUCTS[t].tech)) return { ok: false, why: 'Technologie à découvrir dans l\'onglet Recherche.' };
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
    this.moveGhost(this.player.x + 34, this.player.y - 10);
    this.hud.toast(ORIENTED[t] ? 'Touche l\'endroit où construire · « Tourner » (ou T) pour l\'orienter' : 'Touche ou clique l\'endroit où construire', 3500);
    this.refreshActions();
  }
  private rotateGhost(dir: number) {
    this.ghostAng = ((this.ghostAng + dir * Math.PI / 12) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    this.moveGhost(this.ghostPos.x, this.ghostPos.y, true);
  }
  private moveGhost(x: number, y: number, raw = false) {
    if (!this.ghost || !this.placing) return;
    const t = this.placing, d = STRUCTS[t], ob = !!ORIENTED[t];
    if (!ob && !raw) y = y + d.h / 2;
    x = Math.round(x); y = Math.round(y);
    this.ghostPos = { x, y };
    if (ob) { const e = this.obTex(t, this.ghostAng); this.ghost.setTexture(e.key).setOrigin(0, 0).setPosition(x + e.dx, y + e.dy); }
    else this.ghost.setPosition(x, y);
    const taken = new Set<string>();
    for (const st of this.s.structures) for (const k of this.structTiles(st.type, st.x, st.y, st.ang)) taken.add(k);
    const tiles = this.structTiles(t, x, y, ob ? this.ghostAng : undefined);
    const ok = tiles.every(k => {
      const [tx, ty] = k.split(',').map(Number), b = this.biomeAt(tx, ty);
      return b !== 'deep' && b !== 'shallow' && b !== 'ash' && b !== 'peak' && this.walkable(tx, ty) && !(this.flagAt(tx, ty) & FLAG_ROAD) && !this.poiAt(tx, ty, 0) && !taken.has(k);
    }) && Math.hypot(x - this.player.x, y - this.player.y) < 260;
    this.ghostOk = ok;
    this.ghost.setTint(ok ? 0xb0ffb0 : 0xff7070);
    this.refreshActions();
  }
  private confirmPlace() {
    if (!this.placing || !this.ghost || !this.ghostOk) return;
    const t = this.placing, d = STRUCTS[t];
    if (!this.canBuild(t).ok) { this.cancelPlace(); return; }
    for (const [id, n] of Object.entries(d.cost)) take(this.s, id as ItemId, n!);
    const st: Structure = { id: `s${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, type: t, x: this.ghostPos.x, y: this.ghostPos.y, built: false, progress: 0 };
    if (ORIENTED[t]) st.ang = this.ghostAng;
    if (t === 'coffre') st.store = {};
    this.s.structures.push(st);
    this.cancelPlace();
    this.syncStructures();
    const a = this.anchor(st);
    this.goTo(Math.floor(a.x / TILE), Math.floor((a.y + (this.isOb(st) ? 0 : 6)) / TILE));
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
    assignHomes(s.npcs, s.structures); // les lits sont attribués tout de suite (pas seulement à l'heure suivante)
    this.syncRepaired();
    // emprise au sol des constructions terminées (les champs et potagers restent praticables)
    this.solidStruct.clear();
    for (const st of s.structures) {
      if (!st.built || st.type === 'potager' || st.type === 'champ') continue;
      for (const k of this.structTiles(st.type, st.x, st.y, st.ang)) this.solidStruct.add(k);
    }
    if (this.player) { const pt = this.playerTile(); if (this.solidStruct.has(pt.x + ',' + pt.y)) { let y = pt.y; while (this.solidStruct.has(pt.x + ',' + y)) y++; this.player.y = y * TILE + 12; } }
    for (const st of s.structures) {
      seen.add(st.id);
      if (st.type === 'logis') { // drapeau devant la porte d'un bâtiment occupé
        const key = st.built ? 'flag' : 'flagG';
        let e = this.structImgs.get(st.id);
        if (!e) { e = { img: this.add.image(st.x - 9, st.y + 2, key).setOrigin(0.5, 1), key }; this.structImgs.set(st.id, e); }
        e.img.setTexture(key).setDepth(10 + st.y / 10000); e.key = key;
        continue;
      }
      if (this.isOb(st)) {
        const o = this.obTex(st.type, st.ang!);
        let e = this.structImgs.get(st.id);
        if (!e) { e = { img: this.add.image(0, 0, o.key), key: o.key }; this.structImgs.set(st.id, e); }
        e.img.setTexture(o.key).setOrigin(0, 0).setPosition(st.x + o.dx, st.y + o.dy).setDepth(10 + (st.y + o.foot) / 10000)
          .setAlpha(st.built ? 1 : 0.5); if (st.built) e.img.clearTint(); else e.img.setTint(0xd8b080);
        e.key = o.key;
        continue;
      }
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
  /** Cases de haute montagne non creusées autour de la joueuse. */
  private peakNear(): { x: number; y: number }[] {
    const t = this.playerTile(), out: { x: number; y: number }[] = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const x = t.x + i, y = t.y + j;
      if (this.biomeAt(x, y) === 'peak' && !this.dugSet.has(x + ',' + y)) out.push({ x, y });
    }
    return out;
  }
  private syncDug() {
    for (const k of this.dugSet) if (!this.dugImgs.has(k)) {
      const [x, y] = k.split(',').map(Number);
      this.dugImgs.set(k, this.add.image(x * TILE, y * TILE, 'dug').setOrigin(0).setDepth(1));
    }
  }
  // ---------------- voyage sur la carte ----------------
  startTravel(route: Route, name: string) {
    if (this.s.dead || this.task) { this.hud.toast('Termine d\'abord ton action en cours.'); return; }
    this.path = []; this.cancelPlace();
    if (perk(this.s, 'marcheur')) route = { ...route, minutes: route.minutes * 0.8, mins: route.mins.map(m => m * 0.8) };
    this.travel = { route, name, t: 0, lastHour: Math.floor(this.s.time / 60) };
    this.s.tripDest = { x: route.pts[route.pts.length - 2], y: route.pts[route.pts.length - 1], name };
    if (this.s.speed === 0) this.setSpeed(1);
  }
  stopTravel(msg: string) {
    if (!this.travel) return;
    this.travel = null;
    this.hud.toast(msg, 4000);
    this.arrive();
  }
  /** Pose la joueuse sur une case praticable à l'endroit atteint, puis attend que le terrain soit chargé. */
  private arrive() {
    const t = this.playerTile();
    for (let r = 0; r < 14; r++) {
      let done = false;
      for (let j = -r; j <= r && !done; j++) for (let i = -r; i <= r && !done; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const b = terrainAt(t.x + i, t.y + j, this.s.seed);
        if (b === 'deep' || b === 'peak' || b === 'shallow') continue;
        const x = t.x + i, y = t.y + j;
        if (settlementsNear(x, y, this.s.seed).some(S => layout(S, this.s.seed).buildings.some(B => inBuilding(B, x + 0.5, y + 0.5, 1)))) continue;
        if (sitesIn(x - 30, y - 30, x + 30, y + 30, this.s.seed).some(S => S.buildings.some(B => inBuilding(B, x + 0.5, y + 0.5, 1)))) continue;
        this.player.setPosition(x * TILE + 8, y * TILE + 12); done = true;
      }
      if (done) break;
    }
    this.s.player.x = this.player.x; this.s.player.y = this.player.y;
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.arriving = true;
    this.map.onArrive();
    this.revealAround();
    saveLocal(this.s);
  }
  private stepTravel(rdt: number) {
    const tr = this.travel!, s = this.s, r = tr.route;
    const step = rdt * 50 * Math.max(1, s.speed);
    const prev = tr.t;
    tr.t = Math.min(r.minutes, tr.t + step);
    const minutes = tr.t - prev;
    // position le long de l'itinéraire
    let q = 1;
    while (q < r.mins.length - 1 && r.mins[q] < tr.t) q++;
    const m0 = r.mins[q - 1], m1 = r.mins[q], k = m1 > m0 ? (tr.t - m0) / (m1 - m0) : 1;
    const x = r.pts[(q - 1) * 2] + (r.pts[q * 2] - r.pts[(q - 1) * 2]) * k, y = r.pts[(q - 1) * 2 + 1] + (r.pts[q * 2 + 1] - r.pts[(q - 1) * 2 + 1]) * k;
    this.player.setPosition(x * TILE + 8, y * TILE + 12);
    s.player.x = this.player.x; s.player.y = this.player.y;
    s.player.dir = Math.abs(r.pts[q * 2] - r.pts[(q - 1) * 2]) > Math.abs(r.pts[q * 2 + 1] - r.pts[(q - 1) * 2 + 1]) ? (r.pts[q * 2] > r.pts[(q - 1) * 2] ? 'right' : 'left') : (r.pts[q * 2 + 1] > r.pts[(q - 1) * 2 + 1] ? 'down' : 'up');
    const t0 = s.time;
    tickNeeds(s, minutes * 1.15, { cold: raining(s) || snowing(s) || winter(s) || darkness(s) > 0.5, mods: needsMods(s) });
    s.time = t0 + minutes;
    tickStructures(s.structures, minutes, raining(s), winter(s));
    if (Math.floor(s.time / 60) > s.lastHour) this.simulateCamp();
    this.fogTimer += minutes;
    if (this.fogTimer > 6) { this.fogTimer = 0; this.revealAround(); }
    this.evClock += minutes;
    this.travelXp = (this.travelXp || 0) + minutes;
    if (this.travelXp > 60) { this.travelXp = 0; this.xp('survie', 3); }
    if (this.evClock > 45 && tr.t > 20 && tr.t < r.minutes - 10) {
      this.evClock = 0;
      const b = biomeOf(fields(x, y, s.seed));
      const near = settlementsNear(x, y, s.seed, 30).length > 0 || roadDist(x, y, s.seed).d < 15;
      const ev = travelEncounter(b, near, Math.random);
      if (ev && !(ev.foes && perk(s, 'eclaireuse') && Math.random() < 0.5)) { this.travelEvent(ev, tr.name); return; }
    }
    this.map.travelTick();
    if (s.stats.health <= 0) { this.travel = null; return; }
    if (tr.t >= r.minutes) { this.travel = null; s.tripDest = null; this.hud.toast(`Arrivée : <b>${tr.name}</b>`, 4000); this.arrive(); return; }
    if (s.stats.health < 15) this.stopTravel('Tu es trop faible pour continuer : repose-toi et soigne-toi.');
    else if (s.stats.energy <= 1) this.stopTravel('Épuisée, tu dois t\'arrêter pour dormir.');
  }

  private travelEvent(ev: { foes?: FoeKind[]; cache?: boolean; survivor?: boolean }, dest: string) {
    const s = this.s;
    if (ev.cache) {
      const lr = new RNG((Math.random() * 1e9) | 0), got: string[] = [];
      for (const e of LOOT.crate) if (lr.chance(e.p)) { const n = lr.int(e.n[0], e.n[1]); add(s, e.id, n); got.push(`+${n} ${ITEMS[e.id].name}`); }
      this.hud.toast(`En chemin, tu trouves une cache abandonnée : ${got.join(' · ') || 'vide, hélas.'}`, 5000);
      return;
    }
    this.travel = null;
    this.arrive();
    if (ev.survivor) {
      const n = makeNpc(`t:${Math.floor(s.time)}`, this.player.x + 18, this.player.y + 4);
      this.wild.set(n.id, n);
      this.hud.toast(`En route vers ${dest}, tu croises un survivant : ${n.name}. Va lui parler.`, 5000);
      return;
    }
    const foes = ev.foes!, d = FOES[foes[0]];
    this.startCombat(foes, `Embuscade en chemin : ${foes.length > 1 ? `${foes.length} ${d.plural.toLowerCase()}` : d.name.toLowerCase()}`, null);
  }
  /** Lance un combat ; le temps du monde s'arrête pendant l'affrontement. */
  startCombat(kinds: FoeKind[], title: string, bandId: string | null, extra?: { allies?: Npc[]; after?: (r: 'win' | 'lose' | 'fled') => void }) {
    if (this.combat || this.s.dead) return;
    this.path = []; this.task = null; this.hud.progress(null); this.hud.close();
    this.combat = new Combat(this.s, kinds, title, e => {
      this.combat = null;
      if (e.secondWind) prog(this.s).secondWindDay = Math.floor(this.s.time / 1440);
      if (e.result !== 'lose') this.xp('combat', e.hits * 3 + e.kills * 12);
      for (const a of e.allies) {
        const n = this.s.npcs.find(x => x.id === a.id); if (!n) continue;
        n.hp = a.hp;
        if (a.hp <= 0) { n.hp = 10; n.follow = false; n.morale = Math.max(0, n.morale - 20); const c = this.campCenter(); if (c) { n.x = c.x; n.y = c.y; } this.npcSpr.get(n.id)?.spr.destroy(); this.npcSpr.delete(n.id); this.hud.toast(`${n.name} est gravement blessé et rentre au camp se soigner.`, 5000); }
      }
      this.s.time += 10;
      const bd = bandId ? this.bands.get(bandId) : null;
      if (e.result === 'win') {
        if (bandId) { this.s.cleared[bandId] = this.s.time; bd?.sprs.forEach(x => x.destroy()); this.bands.delete(bandId); }
        this.hud.toast(`Victoire. ${e.loot.join(' · ')}`, 4500);
      } else if (e.result === 'fled') {
        if (bd) bd.cool = 15;
        this.hud.toast('Tu t\'es échappée. Éloigne-toi vite.', 3500);
      } else {
        this.s.dead = true; this.hud.showDeath(this.s); saveLocal(this.s);
      }
      extra?.after?.(e.result);
      this.refreshActions();
    }, combatMods(this.s), (extra?.allies || this.followers()).filter(n => (n.hp ?? 100) > 0).map(n => {
      const g = n.skills.garde;
      return { id: n.id, name: n.name, hp: Math.min(n.hp ?? 100, 60 + 8 * g), max: 60 + 8 * g, dmg: [3 + g, 6 + 2 * g] as [number, number], acc: 0.68 + 0.04 * g, pal: n.pal };
    }));
  }
  /** Bandes d'animaux et de pillards : errent autour de leur repaire, poursuivent la joueuse si elle s'approche. */
  private updateBands(dt: number) {
    const v = this.cameras.main.worldView, px = this.player.x, py = this.player.y;
    for (const [id, e] of this.bands) {
      const far = e.x < v.x - 600 || e.x > v.right + 600 || e.y < v.y - 600 || e.y > v.bottom + 600;
      if (far) { if (Math.hypot(e.x - px, e.y - py) > 4000) { e.sprs.forEach(x => x.destroy()); this.bands.delete(id); } continue; }
      const lead = FOES[e.band.kinds[0]];
      const aggro = Math.max(...e.band.kinds.map(k => FOES[k].aggro)) * TILE * (darkness(this.s) > 0.5 ? 1.3 : 1) * (perk(this.s, 'pas_leger') ? 0.65 : 1) * (this.inTallGrass ? 0.6 : 1) * (1 - 0.45 * fog(this.s));
      const d = Math.hypot(px - e.x, py - e.y);
      e.cool = Math.max(0, e.cool - dt);
      let speed = 14;
      if (!this.s.dead && e.cool <= 0 && d < aggro && dt > 0) {
        e.tx = px; e.ty = py; speed = lead.speed; e.wait = 0;
        if (d < 14) {
          const n = e.band.kinds.length, nm = n > 1 ? `${n} ${lead.plural.toLowerCase()}` : lead.name.toLowerCase();
          this.startCombat(e.band.kinds, `Attaque : ${nm}`, id);
          return;
        }
      } else if (e.wait > 0) { e.wait -= dt; }
      else if (Math.hypot(e.tx - e.x, e.ty - e.y) < 2) { e.tx = e.band.x + (Math.random() - 0.5) * 120; e.ty = e.band.y + (Math.random() - 0.5) * 90; e.wait = 2 + Math.random() * 5; }
      const dx = e.tx - e.x, dy = e.ty - e.y, dd = Math.hypot(dx, dy);
      if (dd > 1 && e.wait <= 0 && dt > 0) {
        const st = Math.min(dd, speed * dt), nx = e.x + dx / dd * st, ny = e.y + dy / dd * st;
        if (this.walkable(Math.floor(nx / TILE), Math.floor(ny / TILE))) { e.x = nx; e.y = ny; } else { e.tx = e.x; e.ty = e.y; e.wait = 1; }
      }
      e.sprs.forEach((sp, i) => {
        const ox = i === 0 ? 0 : (i % 2 ? -12 : 12), oy = i === 0 ? 0 : -6 - (i >> 1) * 6;
        sp.setPosition(Math.round(e.x + ox), Math.round(e.y + oy)).setFlipX(dx < -0.5).setDepth(10 + (e.y + oy) / 10000);
      });
    }
  }

  // ---------------- passer derrière les objets ----------------
  /** Redessine par-dessus les personnages les arbres et bâtiments situés devant eux. */
  private updateOverlays() {
    const chars: { x: number; y: number }[] = [{ x: this.player.x, y: this.player.y }];
    for (const e of this.npcSpr.values()) chars.push({ x: e.spr.x, y: e.spr.y });
    for (const b of this.bands.values()) for (const sp of b.sprs) if (Math.abs(sp.x - this.player.x) < 300 && Math.abs(sp.y - this.player.y) < 200) chars.push({ x: sp.x, y: sp.y });
    const need = new Map<string, Prop>();
    const near = (pr: Prop, c: { x: number; y: number }) => pr.y > c.y && c.x + 7 > pr.bx && c.x - 7 < pr.bx + pr.bw && c.y > pr.by && c.y - 22 < pr.by + pr.bh;
    const cand: Prop[] = [];
    const pcx = Math.floor(this.player.x / CHUNK_PX), pcy = Math.floor(this.player.y / CHUNK_PX);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const l = this.propMaps.get(this.key(pcx + i, pcy + j)); if (l) cand.push(...l); }
    for (const pr of cand) for (const c of chars) if (near(pr, c)) { need.set(pr.id, pr); break; }
    // les objets encore plus devant qui chevauchent ceux-ci doivent rester devant
    for (const a of [...need.values()]) for (const pr of cand) if (!need.has(pr.id) && pr.y > a.y && pr.bx < a.bx + a.bw && pr.bx + pr.bw > a.bx && pr.by < a.by + a.bh && pr.by + pr.bh > a.by) need.set(pr.id, pr);
    for (const [id, img] of this.overlays) if (!need.has(id)) { img.destroy(); this.overlays.delete(id); }
    for (const [id, pr] of need) {
      if (this.overlays.has(id)) continue;
      const fixed = !!pr.poi && this.repaired.has(pr.poi.id), key = `ov:${id}${fixed ? ':r' : ''}:${this.shownSeason}`;
      if (!this.textures.exists(key)) {
        const c = document.createElement('canvas'); c.width = pr.bw; c.height = pr.bh;
        c.getContext('2d')!.putImageData(new ImageData(propPixels(fixed ? { ...pr, poi: { ...pr.poi!, ruin: 0.04 } } : pr) as Uint8ClampedArray<ArrayBuffer>, pr.bw, pr.bh), 0, 0);
        this.textures.addCanvas(key, c);
      }
      this.overlays.set(id, this.add.image(pr.bx, pr.by, key).setOrigin(0).setDepth(10 + pr.y / 10000));
    }
    if (this.textures.getTextureKeys().length > 900) for (const k of this.textures.getTextureKeys()) if (k.startsWith('ov:') && !this.overlays.has(k.slice(3))) this.textures.remove(k);
  }

  update(_t: number, delta: number) {
    const rdt = Math.min(0.1, delta / 1000), s = this.s;
    if (this.combat) return;
    if (this.travel && !s.dead) {
      this.stepTravel(rdt);
      this.uiTimer += rdt;
      if (this.uiTimer > 0.15) { this.uiTimer = 0; this.hud.update(s, this.placeName()); }
      if (s.stats.health <= 0) { s.dead = true; this.hud.showDeath(s); saveLocal(s); }
      return;
    }
    if (this.arriving) {
      const pcx = Math.floor(this.player.x / CPX), pcy = Math.floor(this.player.y / CPX);
      if (this.chunks.has(this.key(pcx, pcy))) { this.arriving = false; this.map.close(); this.refreshActions(); this.drawMinimap(); }
    }
    const dt = rdt * (this.map.isOpen ? 0 : s.speed);
    const t0 = s.time;
    if (!s.dead) {
      const t = this.playerTile(), b = this.biomeAt(t.x, t.y);
      const rain = raining(s), shelter = this.sheltered();
      const cold = !shelter && (darkness(s) > 0.5 || b === 'snow' || rain || snowing(s) || (winter(s) && !has(s, 'manteau')));
      if (this.task) {
        const adv = dt * this.task.speed;
        tickNeeds(s, adv, { sleeping: this.task.sleeping, nearFire: this.nearFire() || (this.task.sleeping && shelter), cold, mods: needsMods(s) });
        this.task.done += adv;
        (this.task as any).onTick?.(this.task.done);
        this.hud.progress(this.task.label, this.task.done / this.task.total);
        if (this.task.done >= this.task.total || (this.task.sleeping && s.stats.energy >= 100)) {
          const tk = this.task; this.task = null; this.hud.progress(null); tk.onDone(); this.refreshActions();
        }
      } else {
        let minutes = dt * GAME_MIN_PER_SEC;
        const intent = this.moveIntent();
        if (intent) {
          // déplacement libre (clavier ou appui maintenu) : on oublie le trajet en cours
          this.path = []; this.targetPoi = null;
          const onRoad = (this.flagAt(t.x, t.y) & (FLAG_ROAD | FLAG_BRIDGE)) !== 0;
          const slow = (overloaded(s) ? 0.6 : 1) * (onRoad ? 1 : (b === 'shallow' || b === 'deep') && this.iceAt(t.x, t.y) ? 0.8 : (b === 'shallow' || b === 'deep') && this.hasBoat() ? 1.25 : b === 'shallow' || b === 'swamp' ? 0.5 : b === 'snow' ? 0.75 : this.inTallGrass ? 0.85 : 1);
          const moved = intent.x || intent.y ? this.freeStep(intent, WALK_SPEED * slow * dt) : 0;
          if (Math.abs(intent.x) > Math.abs(intent.y)) s.player.dir = intent.x > 0 ? 'right' : 'left'; else if (intent.y) s.player.dir = intent.y > 0 ? 'down' : 'up';
          if (moved) { this.walkDist += moved; minutes *= 1.15; this.freeMoving = true; this.player.setTexture(`pl-${s.player.dir}-${Math.floor(this.walkDist / 6) % 4}`); }
          else this.player.setTexture(`pl-${s.player.dir}-0`);
        } else if (this.freeMoving) { this.freeMoving = false; this.player.setTexture(`pl-${s.player.dir}-0`); this.refreshActions(); }
        if (!intent && this.path.length) {
          const onRoad = (this.flagAt(t.x, t.y) & (FLAG_ROAD | FLAG_BRIDGE)) !== 0; // routes et ponts : jamais ralentis
          const slow = (overloaded(s) ? 0.6 : 1) * (onRoad ? 1 : (b === 'shallow' || b === 'deep') && this.iceAt(t.x, t.y) ? 0.8 : (b === 'shallow' || b === 'deep') && this.hasBoat() ? 1.25 : b === 'shallow' || b === 'swamp' ? 0.5 : b === 'snow' ? 0.75 : 1);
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
        tickNeeds(s, minutes, { nearFire: this.nearFire(), cold, mods: needsMods(s) });
      }
      if (b === 'toxic' || b === 'ash') {
        s.stats.health = Math.max(0, s.stats.health - dt * GAME_MIN_PER_SEC * (this.task ? this.task.speed : 1) / 60 * 4);
        if (!this.toxicWarned) { this.hud.toast('Zone contaminée : la santé baisse tant que tu restes ici.', 4000); this.toxicWarned = true; }
      } else this.toxicWarned = false;
      s.player.x = this.player.x; s.player.y = this.player.y;
      if (s.time > t0) tickStructures(s.structures, s.time - t0, rain, winter(s));
      if (Math.floor(s.time / 60) > s.lastHour) { this.simulateCamp(); this.syncStructures(); }
      if (s.stats.health <= 0) { s.dead = true; this.task = null; this.path = []; this.hud.progress(null); this.hud.showDeath(s); saveLocal(s); }
    }
    this.player.setDepth(10 + this.player.y / 10000);
    this.updateNpcs(dt);
    this.updateBands(dt);
    this.updateImmersion();
    this.ovTimer += rdt; this.fogTimer += rdt;
    if (this.ovTimer > 0.08) { this.ovTimer = 0; this.updateOverlays(); }
    if (this.fogTimer > 1) { this.fogTimer = 0; this.revealAround(); }
    this.runFallback();
    this.checkSeason();
    this.streamChunks();
    this.flushShowQueue();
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
    const rain = raining(s) || snowing(s);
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

  /** Saison dont le décor est actuellement dessiné ; quand elle change, les chunks sont régénérés. */
  shownSeason = -1;
  private checkSeason() {
    const se = season(this.s);
    if (se === this.shownSeason) return;
    const first = this.shownSeason < 0;
    this.shownSeason = se; setSeason(se);
    if (first) return;
    this.chunkCache.clear(); this.showQueue = [];
    for (const [k, c] of this.chunks) { c.img.destroy(); this.textures.remove(`ch:${k}`); }
    this.chunks.clear(); this.pending.clear();
    for (const [, img] of this.overlays) img.destroy(); this.overlays.clear();
    for (const [, img] of this.repairedImgs) img.destroy(); this.repairedImgs.clear(); this.syncRepaired();
    this.hud.toast(['Le printemps arrive : la neige fond.', 'L\'été est là.', 'L\'automne : les feuilles roussissent, la pluie revient.', 'L\'hiver tombe : froid, neige, plus rien ne pousse. Un manteau et un toit deviennent vitaux.'][se], 5000);
  }
  private seasonRect: Phaser.GameObjects.Rectangle | null = null;
  /** Teinte de saison posée sur le sol (au-dessus du décor peint, sous les personnages) : neige l'hiver, roux à l'automne. */
  private drawSeason() {
    const se = season(this.s), v = this.cameras.main.worldView, day = (this.s.time / 1440) % SEASON_DAYS;
    // transitions douces sur les 2 premiers jours de la saison
    const fade = Math.min(1, day / 2);
    if (!this.seasonRect) this.seasonRect = this.add.rectangle(0, 0, 10, 10, 0xffffff, 0).setOrigin(0).setDepth(0.5);
    const r = this.seasonRect.setPosition(v.x - 20, v.y - 20).setSize(v.width + 40, v.height + 40);
    if (se === 0 && day < 1 && this.s.time > 1440) r.setFillStyle(0xe6edf3, 0.25 * (1 - day)); // la neige finit de fondre
    else r.setFillStyle(0xffffff, 0);
    void fade;
  }
  private fogSpr: Phaser.GameObjects.TileSprite | null = null;
  /** Bancs de brouillard qui dérivent (au-dessus du décor et de la nuit, sous la pluie). */
  private drawFog() {
    const f = fog(this.s);
    if (!this.fogSpr) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
      let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let k = 0; k < 46; k++) { // nappes douces, répétées sur les bords pour que la texture se raccorde
        const x = rnd() * 256, y = rnd() * 256, r = 30 + rnd() * 70;
        for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256], [256, 256], [-256, -256], [256, -256], [-256, 256]]) {
          const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, 'rgba(222,228,232,0.26)'); gr.addColorStop(1, 'rgba(222,228,232,0)');
          g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }
      }
      this.textures.addCanvas('fogtex', c);
      this.fogSpr = this.add.tileSprite(0, 0, 10, 10, 'fogtex').setOrigin(0).setDepth(1001);
    }
    const v = this.cameras.main.worldView, sp = this.fogSpr;
    sp.setVisible(f > 0.01);
    if (f <= 0.01) return;
    // posé sur le monde (le brouillard reste en place quand on marche) et qui dérive lentement avec le vent
    sp.setPosition(Math.floor(v.x) - 4, Math.floor(v.y) - 4).setSize(Math.ceil(v.width) + 8, Math.ceil(v.height) + 8);
    sp.setTilePosition(Math.floor(v.x) - 4 + this.time.now / 160, Math.floor(v.y) - 4 + this.time.now / 400);
    sp.setAlpha(Math.min(0.85, f * 0.85));
  }
  private drawRain(rdt: number) {
    const g = this.rainGfx;
    g.clear();
    this.drawSeason();
    this.drawFog();
    if (snowing(this.s)) { // flocons qui tombent en tourbillonnant
      const v = this.cameras.main.worldView, now = this.time.now / 1000, n = Math.floor(v.width * v.height / 1300);
      g.fillStyle(0xf4f8fc, 0.85);
      for (let k = 0; k < n; k++) {
        const sx = (k * 97.13) % 1, sy = (k * 57.71) % 1, sp = 18 + (k % 7) * 4;
        const x = v.x + ((sx * v.width + Math.sin(now * 0.9 + k) * 6 + now * 10) % v.width + v.width) % v.width, y = v.y + ((sy * v.height + now * sp) % v.height);
        g.fillRect(x, y, k % 3 ? 1 : 2, k % 3 ? 1 : 2);
      }
      return;
    }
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
        const m = this.biomeMaps.get(cx + ',' + cy), fm = this.flagMaps.get(cx + ',' + cy);
        const k = (j * W + i) * 4;
        if (!m) { img.data[k] = 10; img.data[k + 1] = 11; img.data[k + 2] = 14; img.data[k + 3] = 255; continue; }
        const li = (ty - cy * CHUNK) * CHUNK + (tx - cx * CHUNK), fl = fm ? fm[li] : 0;
        const hx = fl & FLAG_SOLID ? '#2a2420' : fl & FLAG_ROAD ? '#7a6a52' : fl & FLAG_FIELD ? '#6e5e3a' : MINI[BIOME_LIST[m[li]]];
        img.data[k] = parseInt(hx.slice(1, 3), 16); img.data[k + 1] = parseInt(hx.slice(3, 5), 16); img.data[k + 2] = parseInt(hx.slice(5, 7), 16); img.data[k + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      for (const p of this.pois.values()) {
        const x = p.x - t.x + half, y = p.y - t.y + half;
        if (x < -p.w || y < -p.h || x >= W || y >= W) continue;
        ctx.fillStyle = this.s.searched.includes(p.id) ? '#4a4640' : (p.type === 'car' ? '#7a8a9a' : p.solid ? '#a07a52' : '#c8a86a');
        ctx.fillRect(x, y, Math.max(1, p.w), Math.max(1, p.h));
      }
      for (const st of this.s.structures) { ctx.fillStyle = '#e2a852'; ctx.fillRect(Math.floor(st.x / TILE) - t.x + half - 1, Math.floor(st.y / TILE) - t.y + half - 1, 3, 3); }
      for (const n of this.allNpcs()) {
        const x = Math.floor(n.x / TILE) - t.x + half, y = Math.floor(n.y / TILE) - t.y + half;
        if (x >= 0 && y >= 0 && x < W && y < W) { ctx.fillStyle = n.status === 'resident' ? '#8ab060' : '#f0e8d0'; ctx.fillRect(x, y, 2, 2); }
      }
      ctx.fillStyle = '#e2a852'; ctx.fillRect(half - 1, half - 1, 3, 3);
    });
  }
}
