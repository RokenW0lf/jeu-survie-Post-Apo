import Phaser from 'phaser';
import { arrowSprite, B_FOOT, B_H, buildingSprite, CAMP_OX, CAMP_OY, itemMini, nodeSprite, paintGround, pathSprite } from './art';
import { BUILDINGS, BuildingId, ITEM_ORDER, ITEMS, ItemId, NODES } from './data';
import { sfx } from './sfx';
import { Building, Dir, DX, DY, Sim } from './sim';
import { H, nodeAt, richAt, TILE, W, World } from './world';

const CH = 32; // tuiles par morceau de sol
export type Mode = { kind: 'harvest' } | { kind: 'build'; type: BuildingId } | { kind: 'remove' };

/** Ce que la scène demande à l'interface. */
export interface SceneHost {
  select(b: Building | null): void;
  toast(msg: string): void;
  changed(): void;
}

export class GameScene extends Phaser.Scene {
  sim!: Sim; world!: World; host!: SceneHost;
  mode: Mode = { kind: 'harvest' };
  dir: Dir = 0;
  private bImgs = new Map<number, { img: Phaser.GameObjects.Image; key: string; arrow?: Phaser.GameObjects.Image }>();
  private nodeImgs = new Map<number, Phaser.GameObjects.Image>();
  private itemPool: Phaser.GameObjects.Image[] = [];
  private ghost!: Phaser.GameObjects.Image;
  private ghostArrow!: Phaser.GameObjects.Image;
  private selected: Building | null = null;
  private selRect!: Phaser.GameObjects.Graphics;
  private fx!: Phaser.GameObjects.Graphics;
  private flame: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private grid!: Phaser.GameObjects.TileSprite;
  private pathShape = new Map<number, 's' | 'l' | 'r'>();
  private pathFrame = 0;

  constructor() { super('game'); }
  private ready?: () => void;
  init(d: { sim: Sim; world: World; host: SceneHost; ready?: () => void }) { this.sim = d.sim; this.world = d.world; this.host = d.host; this.ready = d.ready; }

  create() {
    const w = this.world;
    // sol en morceaux de 32 × 32 tuiles (texture de 513 px : bord recopié, pas de ligne entre les morceaux).
    // Peindre toute la carte prend plusieurs secondes sur téléphone : seuls les morceaux visibles au lancement sont
    // peints tout de suite ; les autres sont peints en tâche de fond (Worker), du plus proche au plus lointain.
    const cp0 = this.sim.camp, ccx = Math.floor(cp0.x / CH), ccy = Math.floor(cp0.y / CH);
    const viewW = window.innerWidth / 1.5 / TILE / 2 + 4, viewH = window.innerHeight / 1.5 / TILE / 2 + 4; // demi-vue en tuiles (zoom minimal)
    const visible = (cx: number, cy: number) => (cx + 1) * CH > cp0.x - viewW && cx * CH < cp0.x + viewW && (cy + 1) * CH > cp0.y - viewH && cy * CH < cp0.y + viewH;
    for (let cy = 0; cy < Math.ceil(H / CH); cy++) for (let cx = 0; cx < Math.ceil(W / CH); cx++) {
      if (visible(cx, cy)) this.addChunk(cx, cy, this.paintLocal(cx, cy), false); else this.groundTodo.push([cx, cy]);
    }
    const dist = (c: number[]) => Math.hypot(c[0] - ccx, c[1] - ccy);
    this.groundTodo.sort((p, q) => dist(q) - dist(p)); // le plus proche en dernier (pop)
    try {
      this.worker = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' });
      this.worker.postMessage({ world: { seed: w.seed, ground: w.ground, node: w.node, rich: w.rich, camp: w.camp } });
      this.worker.onmessage = (e: MessageEvent) => {
        const { cx, cy, size, buf } = e.data; this.addChunk(cx, cy, new ImageData(new Uint8ClampedArray(buf), size, size), true); this.nextChunk();
      };
      this.worker.onerror = () => { this.worker?.terminate(); this.worker = undefined; }; // repli : peinture image par image
      this.nextChunk();
    } catch { this.worker = undefined; }
    // textures
    for (let v = 0; v < 6; v++) this.textures.addCanvas(`n:arbre:${v}`, nodeSprite('arbre', v));
    for (const t of Object.keys(BUILDINGS) as BuildingId[]) for (let l = 1; l <= 3; l++) for (let f = 0; f < 2; f++) if (t !== 'camp' && t !== 'sentier') this.textures.addCanvas(`b:${t}:${l}:${f}`, buildingSprite(t, l, f));
    for (let st = 0; st <= 4; st++) for (let f = 0; f < 2; f++) this.textures.addCanvas(`camp:${st}:${f}`, buildingSprite('camp', 1, f, st));
    for (let l = 1; l <= 3; l++) for (const sh of ['s', 'l', 'r'] as const) for (let f = 0; f < 4; f++) this.textures.addCanvas(`p:${l}:${sh}:${f}`, pathSprite(l, sh, f));
    this.textures.addCanvas('arrow', arrowSprite());
    for (const it of ITEM_ORDER) this.textures.addCanvas(`i:${it}`, itemMini(it));
    // ressources
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (nodeAt(w, x, y) !== 'arbre') continue; // les gisements sont peints au sol
      const v = Math.floor((x * 7 + y * 13 + (x >> 2) * 5) % 6);
      this.nodeImgs.set(y * W + x, this.add.image(x * TILE + 8 + (((x * 31 + y * 17) % 5) - 2), y * TILE + 16, `n:arbre:${v}`).setOrigin(0.5, 37 / 40).setDepth(10 + (y + 1) * TILE / 10000));
    }
    // arbre abattu en construisant : il disparaît en tombant
    this.sim.onFell = (x, y) => {
      const img = this.nodeImgs.get(y * W + x); this.nodeImgs.delete(y * W + x);
      if (img) this.tweens.add({ targets: img, angle: 80, alpha: 0, duration: 450, ease: 'Quad.in', onComplete: () => img.destroy() });
      this.floatText(x * TILE + 8, y * TILE - 4, '+2', '#f0e0b0', 'bois');
    };
    // grille de construction (visible seulement en mode construction)
    { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')!; g.fillStyle = 'rgba(255,240,200,0.10)'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); this.textures.addCanvas('grid', c); }
    this.grid = this.add.tileSprite(0, 0, W * TILE, H * TILE, 'grid').setOrigin(0).setDepth(1).setVisible(false);
    // poussière quand un bâtiment produit
    this.textures.addCanvas('dot', (() => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); return c; })());
    this.dust = this.add.particles(0, 0, 'dot', { speed: { min: 8, max: 26 }, angle: { min: 200, max: 340 }, lifespan: 500, gravityY: 40, scale: { start: 1, end: 0.3 }, alpha: { start: 0.9, end: 0 }, emitting: false }).setDepth(30);
    this.selRect = this.add.graphics().setDepth(5);
    this.fx = this.add.graphics().setDepth(4);
    this.ghost = this.add.image(0, 0, 'arrow').setAlpha(0.65).setDepth(900).setVisible(false);
    this.ghostArrow = this.add.image(0, 0, 'arrow').setDepth(901).setVisible(false);
    this.syncBuildings();
    // flammes du feu sacré
    this.textures.addCanvas('spark', (() => { const c = document.createElement('canvas'); c.width = c.height = 3; const g = c.getContext('2d')!; g.fillStyle = '#ffd070'; g.fillRect(0, 0, 3, 3); return c; })());
    const cp = this.sim.camp;
    this.flame = this.add.particles(cp.x * TILE - CAMP_OX + 36, cp.y * TILE - CAMP_OY + 44, 'spark', { speedY: { min: -26, max: -12 }, speedX: { min: -6, max: 6 }, lifespan: 900, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 120, tint: [0xffd070, 0xf08030, 0xffffff] }).setDepth(20);
    // caméra
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W * TILE, H * TILE); cam.setRoundPixels(true);
    cam.centerOn(cp.x * TILE + 24, cp.y * TILE + 24);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());
    this.setupInput();
    this.ready?.();
  }
  private baseZoom = 2;
  private groundTodo: number[][] = [];
  private worker?: Worker;
  private paintLocal(cx: number, cy: number) {
    const w = this.world;
    return paintGround((x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 4 : w.ground[y * W + x], cx * CH, cy * CH, CH, w.seed, (x, y) => nodeAt(w, x, y), (x, y) => richAt(w, x, y));
  }
  /** Demande le morceau suivant au peintre de fond. */
  private nextChunk() { const c = this.groundTodo.pop(); if (c && this.worker) this.worker.postMessage({ chunk: [c[0], c[1], CH] }); else if (c) this.groundTodo.push(c); }
  /** Ajoute un morceau de sol peint à la carte (fondu s'il arrive en cours de partie). */
  private addChunk(cx: number, cy: number, im: ImageData, fade: boolean) {
    const c = document.createElement('canvas'); c.width = c.height = im.width; c.getContext('2d')!.putImageData(im, 0, 0);
    const key = `g${cx},${cy}`; this.textures.addCanvas(key, c); this.textures.get(key).add('c', 0, 0, 0, CH * TILE, CH * TILE);
    const img = this.add.image(cx * CH * TILE, cy * CH * TILE, key, 'c').setOrigin(0).setDepth(0);
    if (fade) { img.setAlpha(0); this.tweens.add({ targets: img, alpha: 1, duration: 300 }); }
  }
  private fitZoom() {
    const h = this.scale.height;
    this.baseZoom = Math.max(1, Math.round(h / 260 * 4) / 4);
    this.cameras.main.setZoom(this.baseZoom);
  }

  // ------------------------------------------------------------------------------------------ dessin
  /** Texture d'un bâtiment pour l'image d'animation f (0 repos, 1 travail). */
  private keyOf(b: Building, f: number) {
    if (b.type === 'camp') return `camp:${Math.min(4, this.sim.s.stage + (this.sim.projectDone ? 1 : 0))}:${f}`;
    if (b.type === 'sentier') return `p:${b.level}:${this.pathShape.get(b.id) || 's'}:${this.pathFrame}`;
    return `b:${b.type}:${b.level}:${f}`;
  }
  /** Le bâtiment travaille-t-il (pour l'animer) ? */
  private working(b: Building) {
    const k = BUILDINGS[b.type].kind;
    if (k === 'extractor') return !!b.res && !b.out;
    if (k === 'machine') return b.prog > 0 && !b.out;
    if (k === 'hub') return true;
    return false;
  }
  /** Forme d'un sentier : droit, ou virage si rien n'arrive par l'arrière mais par un côté. */
  private shapeOf(b: Building): 's' | 'l' | 'r' {
    const feeds = (d: number) => { const nx = b.x + DX[d], ny = b.y + DY[d], n = this.sim.at(nx, ny); if (!n || n.type === 'camp') return false; const k = BUILDINGS[n.type].kind; return (k === 'path' || k === 'extractor' || k === 'machine') && n.x + DX[n.dir] === b.x && n.y + DY[n.dir] === b.y; };
    if (feeds((b.dir + 2) % 4)) return 's';
    if (feeds((b.dir + 3) % 4)) return 'l';
    if (feeds((b.dir + 1) % 4)) return 'r';
    return 's';
  }
  syncBuildings() {
    const seen = new Set<number>();
    for (const b of this.sim.s.buildings) if (b.type === 'sentier') this.pathShape.set(b.id, this.shapeOf(b));
    for (const b of this.sim.s.buildings) {
      seen.add(b.id);
      const d = BUILDINGS[b.type];
      const key = this.keyOf(b, 0);
      let e = this.bImgs.get(b.id);
      if (!e) {
        const img = this.add.image(0, 0, key);
        e = { img, key }; this.bImgs.set(b.id, e);
        if (d.kind === 'extractor' || d.kind === 'machine') e.arrow = this.add.image(0, 0, 'arrow').setAlpha(0.85);
        this.tweens.add({ targets: img, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 0.7, to: 1 }, duration: 260, ease: 'Back.out' });
        if (b.type !== 'sentier') { this.dust.setParticleTint(0xc8b48a); this.dust.explode(10, b.x * TILE + 8, b.y * TILE + 14); }
      }
      e.img.setTexture(key); e.key = key;
      if (b.type === 'camp') e.img.setOrigin(0, 0).setPosition(b.x * TILE - CAMP_OX, b.y * TILE - CAMP_OY).setDepth(10 + (b.y + 3) * TILE / 10000);
      else if (b.type === 'sentier') e.img.setOrigin(0.5).setPosition(b.x * TILE + 8, b.y * TILE + 8).setAngle(b.dir * 90).setDepth(2);
      else e.img.setOrigin(0.5, B_FOOT / B_H).setPosition(b.x * TILE + 8, b.y * TILE + 16).setDepth(10 + (b.y + 1) * TILE / 10000);
      if (e.arrow) e.arrow.setPosition(b.x * TILE + 8 + DX[b.dir] * 9, b.y * TILE + 8 + DY[b.dir] * 9).setAngle(b.dir * 90).setDepth(3);
    }
    for (const [id, e] of this.bImgs) if (!seen.has(id)) { e.img.destroy(); e.arrow?.destroy(); this.bImgs.delete(id); }
  }
  /** Un bâtiment vient de produire : petit rebond. */
  bump(b: Building) {
    const e = this.bImgs.get(b.id); if (!e || this.tweens.isTweening(e.img)) return;
    if (b.out) { this.dust.setParticleTint(Phaser.Display.Color.HexStringToColor(ITEMS[b.out].color).color); this.dust.explode(4, b.x * TILE + 8, b.y * TILE + 10); }
    this.tweens.add({ targets: e.img, scaleY: { from: 0.9, to: 1 }, scaleX: { from: 1.08, to: 1 }, duration: 180 });
  }
  floatText(x: number, y: number, text: string, color = '#f0e0b0', icon?: ItemId) {
    const t = this.add.text(x, y, text, { fontFamily: 'monospace', fontSize: '9px', color, stroke: '#1a1410', strokeThickness: 3, resolution: 3 }).setOrigin(0.5).setDepth(2000);
    if (icon) { const i = this.add.image(x - t.width / 2 - 6, y, `i:${icon}`).setDepth(2000); this.tweens.add({ targets: i, y: y - 18, alpha: 0, duration: 900, onComplete: () => i.destroy() }); }
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, duration: 900, ease: 'Cubic.out', onComplete: () => t.destroy() });
  }

  update(_t: number, dtMs: number) {
    if (!this.worker && this.groundTodo.length) { const c = this.groundTodo.pop()!; this.addChunk(c[0], c[1], this.paintLocal(c[0], c[1]), true); }
    const dt = Math.min(0.25, dtMs / 1000), s = this.sim.s;
    const before = new Map<number, boolean>();
    for (const b of s.buildings) if (b.out) before.set(b.id, true);
    const stockBefore = { ...s.stock };
    this.sim.tick(dt);
    for (const b of s.buildings) if (b.out && !before.get(b.id)) this.bump(b);
    // objets arrivés au camp : petit chiffre qui monte (au plus un par image)
    for (const k of ITEM_ORDER) if ((s.stock[k] || 0) > (stockBefore[k] || 0) && Math.random() < 0.6) {
      const c = this.sim.camp; this.floatText(c.x * TILE + 24 + (Math.random() - 0.5) * 20, c.y * TILE + 8, `+${Math.round((s.stock[k] || 0) - (stockBefore[k] || 0))}`, '#f0e0b0', k); break;
    }
    // bâtiments qui travaillent : deux images en alternance
    const wf = Math.floor(this.time.now / 240) % 2;
    for (const b of s.buildings) {
      if (b.type === 'sentier') continue;
      const e = this.bImgs.get(b.id); if (!e) continue;
      const key = this.keyOf(b, this.working(b) ? wf : 0);
      if (key !== e.key) { e.img.setTexture(key); e.key = key; }
    }
    // sentiers animés : les traces de pas avancent
    const pf = Math.floor(this.time.now / 260 * this.sim.mult('path')) % 4;
    if (pf !== this.pathFrame) {
      this.pathFrame = pf;
      for (const b of s.buildings) if (b.type === 'sentier') { const e = this.bImgs.get(b.id); if (e) e.img.setTexture(`p:${b.level}:${this.pathShape.get(b.id) || 's'}:${pf}`); }
    }
    // objets sur les sentiers
    let n = 0;
    for (const b of s.buildings) {
      if (!b.item) continue;
      let img = this.itemPool[n];
      if (!img) { img = this.add.image(0, 0, `i:${b.item}`).setDepth(6); this.itemPool.push(img); }
      const t = b.t || 0, sh = this.pathShape.get(b.id) || 's';
      let px: number, py: number;
      if (sh === 's') { px = b.x * TILE + 8 + DX[b.dir] * (t - 0.5) * TILE; py = b.y * TILE + 8 + DY[b.dir] * (t - 0.5) * TILE; }
      else { // quart de cercle : de l'entrée (côté) vers la sortie (avant)
        const side = sh === 'l' ? (b.dir + 3) % 4 : (b.dir + 1) % 4;
        const cxp = b.x * TILE + 8 + (DX[side] + DX[b.dir]) * 8, cyp = b.y * TILE + 8 + (DY[side] + DY[b.dir]) * 8; // coin
        const ax = -DX[b.dir] * 8, ay = -DY[b.dir] * 8, bx = -DX[side] * 8, by = -DY[side] * 8; // du coin vers l'entrée / vers la sortie
        const a = t * Math.PI / 2;
        px = cxp + ax * Math.cos(a) + bx * Math.sin(a); py = cyp + ay * Math.cos(a) + by * Math.sin(a);
      }
      img.setTexture(`i:${b.item}`).setVisible(true).setPosition(px, py);
      n++;
    }
    for (let i = n; i < this.itemPool.length; i++) this.itemPool[i].setVisible(false);
    // flamme du feu sacré : plus vive avec le projet
    if (this.flame) { const lit = s.stage >= 2 || this.sim.projectDone; this.flame.frequency = lit ? (s.flame > 0 || this.sim.projectDone ? 60 : 300) : 900; }
    // sélection
    this.selRect.clear();
    if (this.selected) {
      const sz = BUILDINGS[this.selected.type].size || 1;
      this.selRect.lineStyle(1, 0xf0d070, 0.9).strokeRect(this.selected.x * TILE - 0.5, this.selected.y * TILE - 0.5, sz * TILE + 1, sz * TILE + 1);
    }
  }

  // ------------------------------------------------------------------------------------------ commandes
  setMode(m: Mode) {
    this.mode = m;
    this.grid?.setVisible(m.kind !== 'harvest');
    this.ghost.setVisible(false); this.ghostArrow.setVisible(false);
    if (m.kind !== 'harvest') this.select(null);
  }
  rotate() { this.dir = ((this.dir + 1) % 4) as Dir; if (this.selected && this.mode.kind === 'harvest' && this.selected.type !== 'camp') { this.selected.dir = this.dir; this.syncBuildings(); this.host.changed(); } this.updateGhost(); }
  select(b: Building | null) { this.selected = b; if (b) this.dir = b.dir; this.host.select(b); }
  private lastHover: { x: number; y: number } | null = null;
  private updateGhost() {
    if (this.mode.kind !== 'build' || !this.lastHover) { this.ghost.setVisible(false); this.ghostArrow.setVisible(false); return; }
    const { x, y } = this.lastHover, t = this.mode.type, ok = this.sim.canPlace(t, x, y).ok;
    const key = t === 'sentier' ? 'p:1:s:0' : `b:${t}:1:0`;
    this.ghost.setTexture(key).setVisible(true).setTint(ok ? 0xb0ffb0 : 0xff7070);
    if (t === 'sentier') this.ghost.setOrigin(0.5).setPosition(x * TILE + 8, y * TILE + 8).setAngle(this.dir * 90);
    else this.ghost.setOrigin(0.5, B_FOOT / B_H).setPosition(x * TILE + 8, y * TILE + 16).setAngle(0);
    const hasOut = BUILDINGS[t].kind === 'extractor' || BUILDINGS[t].kind === 'machine' || t === 'sentier';
    this.ghostArrow.setVisible(hasOut && t !== 'sentier').setPosition(x * TILE + 8 + DX[this.dir] * 9, y * TILE + 8 + DY[this.dir] * 9).setAngle(this.dir * 90);
  }
  /** Poser à la case (x, y). Renvoie vrai si posé. */
  private tryPlace(x: number, y: number, quiet = false): boolean {
    if (this.mode.kind !== 'build') return false;
    const t = this.mode.type, c = this.sim.canPlace(t, x, y);
    if (!c.ok) { if (!quiet) { this.host.toast(c.why!); sfx.deny(); } return false; }
    const b = this.sim.place(t, x, y, this.dir)!;
    t === 'sentier' ? sfx.path() : sfx.place();
    this.syncBuildings(); this.host.changed();
    if (BUILDINGS[t].kind === 'extractor') { const na = this.sim.nodesAround(t, x, y); this.floatText(x * TILE + 8, y * TILE - 4, t === 'bucheron' ? `${na.count} arbre(s) autour` : `Gisement ${'★'.repeat(na.count)}`, '#d8f0b0'); }
    void b;
    return true;
  }
  private harvest(x: number, y: number) {
    const n = nodeAt(this.world, x, y); if (!n) return false;
    const it = NODES[n].gives, s = this.sim.s;
    s.stock[it] = (s.stock[it] || 0) + 1; s.produced[it] = (s.produced[it] || 0) + 1;
    sfx.harvest(it);
    this.floatText(x * TILE + 8, y * TILE - 2, '+1', '#f0e0b0', it);
    const img = this.nodeImgs.get(y * W + x);
    if (img && !this.tweens.isTweening(img)) this.tweens.add({ targets: img, angle: { from: -6, to: 0 }, duration: 220, ease: 'Back.out' });
    this.host.changed();
    return true;
  }

  // ------------------------------------------------------------------------------------------ entrées
  private setupInput() {
    const cam = this.cameras.main;
    let down: { x: number; y: number; sx: number; sy: number; moved: boolean; painting: boolean; last?: { x: number; y: number } } | null = null;
    let pinch: { d: number; z: number } | null = null;
    const tileAt = (p: Phaser.Input.Pointer) => { const wp = cam.getWorldPoint(p.x, p.y); return { x: Math.floor(wp.x / TILE), y: Math.floor(wp.y / TILE) }; };
    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const ps = [this.input.pointer1, this.input.pointer2].filter(q => q.isDown);
      if (ps.length >= 2) { pinch = { d: Phaser.Math.Distance.Between(ps[0].x, ps[0].y, ps[1].x, ps[1].y), z: cam.zoom }; down = null; return; }
      const painting = this.mode.kind === 'build' && this.mode.type === 'sentier';
      down = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false, painting };
      if (painting) { const t = tileAt(p); down.last = t; this.tryPlace(t.x, t.y, true); }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || p.wasTouch === false) { this.lastHover = tileAt(p); this.updateGhost(); }
      const ps = [this.input.pointer1, this.input.pointer2].filter(q => q.isDown);
      if (pinch && ps.length >= 2) {
        const d = Phaser.Math.Distance.Between(ps[0].x, ps[0].y, ps[1].x, ps[1].y);
        cam.setZoom(Phaser.Math.Clamp(pinch.z * d / pinch.d, this.baseZoom * 0.5, this.baseZoom * 2.5)); return;
      }
      if (!down || !p.isDown) return;
      if (Math.hypot(p.x - down.x, p.y - down.y) > 8) down.moved = true;
      if (down.painting) {
        // tracer un sentier au doigt : la direction suit le geste
        const t = tileAt(p), l = down.last!;
        if (t.x !== l.x || t.y !== l.y) {
          const steps = Math.max(Math.abs(t.x - l.x), Math.abs(t.y - l.y));
          let cx = l.x, cy = l.y;
          for (let k = 0; k < steps; k++) {
            const dx = Math.sign(t.x - cx), dy = Math.sign(t.y - cy);
            const nd: Dir = Math.abs(t.x - cx) >= Math.abs(t.y - cy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
            const prev = this.sim.at(cx, cy); if (prev && prev.type === 'sentier') { prev.dir = nd; }
            this.dir = nd;
            if (nd === 0 || nd === 2) cx += dx; else cy += dy;
            this.tryPlace(cx, cy, true);
          }
          this.syncBuildings(); down.last = { x: cx, y: cy };
        }
        return;
      }
      if (down.moved) cam.setScroll(down.sx - (p.x - down.x) / cam.zoom, down.sy - (p.y - down.y) / cam.zoom);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (pinch) { if (![this.input.pointer1, this.input.pointer2].some(q => q.isDown)) pinch = null; return; }
      if (!down) return;
      const d = down; down = null;
      if (d.painting) { this.host.changed(); return; }
      if (d.moved) return;
      const t = tileAt(p);
      if (this.mode.kind === 'build') { this.tryPlace(t.x, t.y); return; }
      const b = this.sim.at(t.x, t.y);
      if (this.mode.kind === 'remove') {
        if (b && b.type !== 'camp') { this.sim.remove(b); sfx.remove(); this.syncBuildings(); this.host.changed(); this.floatText(t.x * TILE + 8, t.y * TILE, 'Démoli : tout est rendu', '#f0c0a0'); }
        return;
      }
      if (b) { this.select(b); return; }
      if (this.harvest(t.x, t.y)) return;
      this.select(null);
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.88 : 1.14), this.baseZoom * 0.5, this.baseZoom * 2.5));
    });
    // clavier (PC)
    const k = this.input.keyboard!;
    k.on('keydown-R', () => this.rotate());
    k.on('keydown-ESC', () => { this.setMode({ kind: 'harvest' }); this.host.changed(); });
    const pan = { W: [0, -1], Z: [0, -1], S: [0, 1], A: [-1, 0], Q: [-1, 0], D: [1, 0], UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] } as Record<string, [number, number]>;
    for (const [key, [x, y]] of Object.entries(pan)) k.on(`keydown-${key}`, () => cam.setScroll(cam.scrollX + x * 48 / cam.zoom, cam.scrollY + y * 48 / cam.zoom));
  }
}
