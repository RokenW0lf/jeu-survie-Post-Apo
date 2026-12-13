/**
 * Grande carte plein écran (façon Day R) : on y explore le monde, on choisit une destination,
 * on voit le coût du trajet puis on voyage. Toutes les informations importantes y figurent :
 * relief, rivières, routes, localités (toujours connues), lieux découverts, camp et survivants.
 */
import { MT, paintMapTile } from '../world/maptile';
import { planRoute, Route } from '../world/route';
import { markersIn, SET_FR, SetKind, SiteKind } from '../world/gen';
import { FOG_CELL, Fog } from '../game/fog';
import { TILE } from '../config';
import type { GameState } from '../game/state';

export interface Found { id: string; kind: SiteKind; name: string; x: number; y: number; n: number; }
export interface MapHost {
  getState(): GameState;
  fog(): Fog;
  playerTile(): { x: number; y: number };
  travelInfo(): { name: string; t: number; total: number; route: Route } | null;
  startTravel(r: Route, name: string): void;
  stopTravel(): void;
  placeName(): string;
  toast(msg: string): void;
}

const LVLS = [1, 2, 4, 8, 16, 32];
const $ = (id: string) => document.getElementById(id)!;
const fmtH = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
const km = (tiles: number) => (tiles * 5 / 1000).toFixed(tiles < 2000 ? 1 : 0).replace('.', ',') + ' km';

export class WorldMap {
  isOpen = false;
  private cv!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private cx = 0; private cy = 0; private scale = 0.7; // pixels écran par tuile
  private tiles = new Map<string, HTMLCanvasElement>();
  private pending = new Set<string>();
  private queue: { key: string; lvl: number; tx: number; ty: number; pri: number }[] = [];
  private worker: Worker | null = null;
  private workerOk = true;
  private dirty = true;
  private raf = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { x: number; y: number; cx: number; cy: number; moved: boolean; pinch?: { d: number; scale: number } } | null = null;
  private dest: { x: number; y: number; name: string } | null = null;
  private route: Route | null = null;
  private routeId = 0;
  private follow = true;
  private lastDragAt = 0;
  private markMode = false;
  private selMark: string | null = null;

  constructor(private host: MapHost) {
    const root = document.createElement('div');
    root.id = 'wmap';
    root.innerHTML = `<canvas id="wmc"></canvas>
      <div class="wm-top"><div class="wm-title"><b>CARTE</b> <span id="wm-place"></span></div>
        <div class="wm-btns"><button id="wm-zin" title="Zoom +">+</button><button id="wm-zout" title="Zoom −">−</button><button id="wm-me" title="Me centrer">◎</button><button id="wm-mark" title="Poser un repère">⚑</button><button id="wm-names" title="Afficher / masquer les noms">Aa</button><button id="wm-leg" title="Légende">?</button><button id="wm-close" title="Fermer (M)">✕</button></div></div>
      <div class="wm-info panel" id="wm-info"></div>
      <div class="wm-legend panel" id="wm-legend"></div>`;
    document.body.appendChild(root);
    this.cv = $('wmc') as HTMLCanvasElement;
    this.ctx = this.cv.getContext('2d')!;
    $('wm-close').onclick = () => this.close();
    $('wm-zin').onclick = () => this.zoomAt(1.6, innerWidth / 2, innerHeight / 2);
    $('wm-zout').onclick = () => this.zoomAt(1 / 1.6, innerWidth / 2, innerHeight / 2);
    $('wm-me').onclick = () => { this.follow = true; this.center(); };
    $('wm-mark').onclick = () => { this.markMode = !this.markMode; $('wm-mark').classList.toggle('on', this.markMode); this.refreshInfo(this.markMode ? 'Touche la carte pour poser un repère.' : undefined); };
    $('wm-names').onclick = () => { const s = this.host.getState(); s.mapNames = s.mapNames === false; $('wm-names').classList.toggle('on', s.mapNames === false); this.dirty = true; };
    $('wm-leg').onclick = () => { const l = $('wm-legend'); l.style.display = l.style.display === 'block' ? 'none' : 'block'; };
    $('wm-legend').innerHTML = this.legendHtml();
    this.cv.addEventListener('pointerdown', e => this.down(e));
    this.cv.addEventListener('pointermove', e => this.move(e));
    this.cv.addEventListener('pointerup', e => this.up(e));
    this.cv.addEventListener('pointercancel', e => { this.pointers.delete(e.pointerId); this.drag = null; });
    this.cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    addEventListener('resize', () => { if (this.isOpen) this.resize(); });
    try {
      this.worker = new Worker(new URL('../world/chunkWorker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent) => this.onWorker(e.data);
      this.worker.onerror = () => { this.workerOk = false; this.worker = null; this.pending.clear(); };
    } catch { this.workerOk = false; }
  }

  open() {
    this.isOpen = true;
    this.scale = Math.max(this.scale, 0.35);
    $('wmap').style.display = 'block';
    this.resize();
    this.follow = true;
    this.center();
    // voyage interrompu : on retrouve la destination et on recalcule l'itinéraire depuis ici
    const st = this.host.getState();
    if (!this.host.travelInfo() && !this.dest && st.tripDest) { this.dest = { ...st.tripDest }; this.route = null; this.requestRoute(); }
    $('wm-names').classList.toggle('on', st.mapNames === false);
    this.refreshInfo();
    cancelAnimationFrame(this.raf);
    const loop = () => { if (!this.isOpen) return; this.frame(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  close() {
    // pendant un voyage, la carte reste ouverte : le monde ne peut pas s'afficher à cette vitesse
    if (this.host.travelInfo()) { this.host.toast('Voyage en cours : arrête-toi (« Arrêter ici ») pour fermer la carte.'); return; }
    this.isOpen = false;
    $('wmap').style.display = 'none';
    $('wm-legend').style.display = 'none';
    cancelAnimationFrame(this.raf);
    if (!this.host.travelInfo()) { this.dest = null; this.route = null; }
  }
  toggle() { if (this.isOpen) this.close(); else this.open(); }
  /** Appelé par la scène à chaque pas de voyage. */
  travelTick() { if (this.isOpen) { if (this.follow && Date.now() - this.lastDragAt > 2500) this.center(); this.dirty = true; this.refreshInfo(); } }
  onArrive() { this.dest = null; this.route = null; this.refreshInfo(); }

  private resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(innerWidth * dpr); this.cv.height = Math.round(innerHeight * dpr);
    this.cv.style.width = innerWidth + 'px'; this.cv.style.height = innerHeight + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dirty = true;
  }
  private center() { const p = this.host.playerTile(); this.cx = p.x; this.cy = p.y; this.dirty = true; }
  private toWorld(sx: number, sy: number) { return { x: this.cx + (sx - innerWidth / 2) / this.scale, y: this.cy + (sy - innerHeight / 2) / this.scale }; }
  private toScreen(x: number, y: number) { return { x: (x - this.cx) * this.scale + innerWidth / 2, y: (y - this.cy) * this.scale + innerHeight / 2 }; }
  private zoomAt(k: number, sx: number, sy: number) {
    const before = this.toWorld(sx, sy);
    this.scale = Math.max(1 / 36, Math.min(2, this.scale * k));
    const after = this.toWorld(sx, sy);
    this.cx += before.x - after.x; this.cy += before.y - after.y;
    this.dirty = true;
  }

  // ---------------- entrées ----------------
  private down(e: PointerEvent) {
    this.cv.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) this.drag = { x: e.clientX, y: e.clientY, cx: this.cx, cy: this.cy, moved: false };
    else if (this.pointers.size === 2 && this.drag) {
      const [a, b] = [...this.pointers.values()];
      this.drag.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), scale: this.scale }; this.drag.moved = true;
    }
  }
  private move(e: PointerEvent) {
    if (!this.pointers.has(e.pointerId) || !this.drag) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.drag.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const target = Math.max(1 / 36, Math.min(2, this.drag.pinch.scale * d / this.drag.pinch.d));
      this.zoomAt(target / this.scale, mx, my);
      return;
    }
    const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) this.drag.moved = true;
    if (this.drag.moved) { this.cx = this.drag.cx - dx / this.scale; this.cy = this.drag.cy - dy / this.scale; this.dirty = true; this.follow = false; this.lastDragAt = Date.now(); }
  }
  private up(e: PointerEvent) {
    const d = this.drag;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 1 && d) {
      const [rest] = [...this.pointers.values()];
      this.drag = { x: rest.x, y: rest.y, cx: this.cx, cy: this.cy, moved: true };
    }
    if (this.pointers.size === 0) {
      this.drag = null;
      if (d && !d.moved) this.pick(e.clientX, e.clientY);
    }
  }
  private pick(sx: number, sy: number) {
    if (this.host.travelInfo()) return;
    const st0 = this.host.getState();
    st0.marks = st0.marks || [];
    const w0 = this.toWorld(sx, sy);
    if (this.markMode) {
      const name = (prompt('Nom du repère :', 'Repère') || '').trim();
      if (name) st0.marks.push({ id: `m${Date.now().toString(36)}`, x: Math.round(w0.x), y: Math.round(w0.y), name: name.slice(0, 40) });
      this.markMode = false; $('wm-mark').classList.remove('on'); this.dirty = true; this.refreshInfo(); return;
    }
    // un de mes repères ?
    const mk = st0.marks.find(m => { const p = this.toScreen(m.x, m.y); return Math.hypot(p.x - sx, p.y - sy) < 16; });
    this.selMark = mk ? mk.id : null;
    // un repère proche du toucher ?
    let best: { x: number; y: number; name: string } | null = null, bd = 18;
    for (const m of this.visibleMarkers()) { const p = this.toScreen(m.x, m.y), d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = { x: m.x, y: m.y, name: m.label }; } }
    const st = this.host.getState();
    const camp = st.structures[0];
    if (camp) { const p = this.toScreen(camp.x / TILE, camp.y / TILE); if (Math.hypot(p.x - sx, p.y - sy) < bd) best = { x: camp.x / TILE, y: camp.y / TILE + 1, name: 'Ton camp' }; }
    const w = this.toWorld(sx, sy);
    this.dest = mk ? { x: mk.x, y: mk.y, name: mk.name } : best || { x: Math.round(w.x), y: Math.round(w.y), name: 'Point choisi' };
    this.route = null;
    this.requestRoute();
  }
  private requestRoute() {
    const st = this.host.getState(), p = this.host.playerTile(), id = ++this.routeId, seed = st.seed;
    this.refreshInfo('Calcul de l\'itinéraire…');
    if (!this.dest) return;
    if (this.worker && this.workerOk)
    this.worker.postMessage({ t: 'route', sx: p.x, sy: p.y, gx: this.dest.x, gy: this.dest.y, seed, id, dig: !!st.inv.pioche, boat: !!st.inv.barque });
    else setTimeout(() => this.onWorker({ t: 'route', id, route: planRoute(p.x, p.y, this.dest!.x, this.dest!.y, seed, !!st.inv.pioche, !!st.inv.barque) }), 30);
    this.dirty = true;
  }
  private onWorker(m: any) {
    if (m.t === 'map') {
      this.pending.delete(m.key);
      const c = document.createElement('canvas'); c.width = c.height = MT;
      c.getContext('2d')!.putImageData(new ImageData(m.px, MT, MT), 0, 0);
      this.tiles.set(m.key, c);
      if (this.tiles.size > 500) { const first = this.tiles.keys().next().value; if (first) this.tiles.delete(first); }
      this.dirty = true;
    } else if (m.t === 'route') {
      if (m.id !== this.routeId) return;
      this.route = m.route.ok ? m.route : null;
      this.refreshInfo(m.route.ok ? undefined : m.route.why);
      this.dirty = true;
    }
  }

  // ---------------- panneau d'information ----------------
  private refreshInfo(msg?: string) {
    const el = $('wm-info'), tr = this.host.travelInfo();
    if (!tr) el.dataset.mode = '';
    $('wm-place').textContent = '· ' + this.host.placeName();
    if (tr) {
      const pct = Math.min(100, Math.round(tr.t / tr.total * 100));
      // déjà affiché : on ne met à jour que la barre et le temps (le bouton reste en place et cliquable)
      if (el.dataset.mode === 'travel') {
        (el.querySelector('.bar i') as HTMLElement).style.width = `${pct}%`;
        el.querySelector('.muted')!.textContent = `reste ${fmtH(Math.max(0, tr.total - tr.t))}`;
        return;
      }
      el.dataset.mode = 'travel';
      el.innerHTML = `<div class="wm-row"><b>En route : ${tr.name}</b><span class="muted">reste ${fmtH(Math.max(0, tr.total - tr.t))}</span></div>
        <div class="bar"><i style="--c:var(--amber);width:${pct}%"></i></div><div class="wm-row"><span class="muted">Le temps passe vite pendant le voyage.</span><button id="wm-stop">Arrêter ici</button></div>`;
      $('wm-stop').onclick = () => this.host.stopTravel();
      el.style.display = 'block';
      return;
    }
    if (!this.dest) { el.innerHTML = `<span class="${msg ? 'warn' : 'muted'}">${msg || 'Touche la carte pour choisir une destination. Glisse pour te déplacer, pince ou molette pour zoomer. ⚑ pose un repère, Aa masque les noms.'}</span>`; el.style.display = 'block'; return; }
    if (!this.route) { el.innerHTML = `<div class="wm-row"><b>${this.dest.name}</b></div><span class="${msg && msg.startsWith('Calcul') ? 'muted' : 'warn'}">${msg || ''}</span><div class="wm-row"><span></span>${this.selMark ? '<button id="wm-delmark">Supprimer le repère</button>' : ''}<button id="wm-cancel">Annuler</button></div>`;
      $('wm-cancel').onclick = () => { this.dest = null; this.host.getState().tripDest = null; this.selMark = null; this.refreshInfo(); this.dirty = true; };
      const dm = document.getElementById('wm-delmark');
      if (dm) dm.onclick = () => { const s2 = this.host.getState(); s2.marks = (s2.marks || []).filter(m => m.id !== this.selMark); this.selMark = null; this.dest = null; this.refreshInfo(); this.dirty = true; };
      el.style.display = 'block'; return; }
    const s = this.host.getState(), r = this.route, h = r.minutes / 60, k = 1.15;
    const hunger = h * 3.2 * k, thirst = h * 4.5 * k, energy = h * 3.2 * k;
    const arrive = s.time + r.minutes, ah = Math.floor((arrive % 1440) / 60), night = ah >= 21 || ah < 5;
    const warn: string[] = [];
    if (s.stats.thirst - thirst < 10) warn.push('pas assez d\'eau');
    if (s.stats.hunger - hunger < 10) warn.push('pas assez à manger');
    if (s.stats.energy - energy < 10) warn.push('tu seras épuisée');
    if (night) warn.push('arrivée de nuit');
    el.innerHTML = `<div class="wm-row"><b>${this.dest.name}</b><span>${km(r.dist)} · ${fmtH(r.minutes)}</span></div>
      <div class="wm-cost"><span>Faim <b>−${Math.round(hunger)}</b></span><span>Soif <b>−${Math.round(thirst)}</b></span><span>Énergie <b>−${Math.round(energy)}</b></span><span>Arrivée <b>${String(ah).padStart(2, '0')}:${String(Math.floor(arrive % 60)).padStart(2, '0')}</b></span></div>
      ${warn.length ? `<div class="warn">Attention : ${warn.join(', ')}.</div>` : ''}
      <div class="wm-row"><button id="wm-cancel">${s.tripDest ? 'Effacer le trajet' : 'Annuler'}</button>${this.selMark ? '<button id="wm-delmark">Supprimer le repère</button>' : ''}<button id="wm-go" class="main">${s.tripDest ? 'Reprendre' : 'Partir'}</button></div>`;
    $('wm-cancel').onclick = () => { this.dest = null; this.route = null; s.tripDest = null; this.selMark = null; this.refreshInfo(); this.dirty = true; };
    const dm = document.getElementById('wm-delmark');
    if (dm) dm.onclick = () => { s.marks = (s.marks || []).filter(m => m.id !== this.selMark); this.selMark = null; this.dest = null; this.route = null; this.refreshInfo(); this.dirty = true; };
    $('wm-go').onclick = () => { if (this.route && this.dest) { this.follow = true; this.host.startTravel(this.route, this.dest.name); this.refreshInfo(); } };
    el.style.display = 'block';
  }

  // ---------------- dessin ----------------
  private visibleMarkers() {
    const s = this.host.getState(), W = innerWidth, H = innerHeight;
    const a = this.toWorld(-40, -40), b = this.toWorld(W + 40, H + 40);
    const out: { x: number; y: number; label: string; kind: string; town: boolean; r: number; done?: boolean }[] = [];
    const span = (b.x - a.x);
    for (const m of markersIn(a.x, a.y, b.x, b.y, s.seed, false)) {
      const k = m.kind as SetKind;
      if (span > 9000 && k === 'village') continue;
      if (span > 20000 && k === 'town') continue;
      out.push({ x: m.x, y: m.y, label: m.name, kind: k, town: true, r: m.r });
    }
    for (const f of (s.found || []) as Found[]) {
      if (f.x < a.x || f.x > b.x || f.y < a.y || f.y > b.y) continue;
      const done = f.n > 0 && s.searched.filter(id => id.startsWith(`b:${f.id}:`)).length >= f.n;
      out.push({ x: f.x, y: f.y, label: f.name, kind: f.kind, town: false, r: 6, done });
    }
    return out;
  }
  private frame() {
    if (this.queue.length || this.pending.size) this.pump();
    if (!this.dirty) return;
    this.dirty = false;
    const ctx = this.ctx, W = innerWidth, H = innerHeight, s = this.host.getState();
    ctx.fillStyle = '#b9a67e'; ctx.fillRect(0, 0, W, H);
    // tuiles
    const want = 1 / this.scale;
    let lvl = LVLS[LVLS.length - 1];
    for (const l of LVLS) if (l >= want * 0.7) { lvl = l; break; }
    const span = MT * lvl, a = this.toWorld(0, 0), b = this.toWorld(W, H);
    const tx0 = Math.floor(a.x / span), tx1 = Math.floor(b.x / span), ty0 = Math.floor(a.y / span), ty1 = Math.floor(b.y / span);
    ctx.imageSmoothingEnabled = this.scale * lvl < 1;
    const keep = new Set<string>();
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const key = `${lvl}:${tx}:${ty}`; keep.add(key);
      const p = this.toScreen(tx * span, ty * span), sz = span * this.scale;
      const img = this.tiles.get(key);
      if (img) { ctx.drawImage(img, Math.floor(p.x), Math.floor(p.y), Math.ceil(sz) + 1, Math.ceil(sz) + 1); continue; }
      // en attendant : la tuile du niveau supérieur, agrandie
      const pl = lvl * 2, ps = MT * pl, ptx = Math.floor(tx * span / ps), pty = Math.floor(ty * span / ps), parent = this.tiles.get(`${pl}:${ptx}:${pty}`);
      if (parent) { const ox = (tx * span - ptx * ps) / pl, oy = (ty * span - pty * ps) / pl; ctx.drawImage(parent, ox, oy, MT / 2, MT / 2, Math.floor(p.x), Math.floor(p.y), Math.ceil(sz) + 1, Math.ceil(sz) + 1); }
      if (!this.pending.has(key) && !this.queue.some(q => q.key === key)) {
        const c = this.toScreen((tx + 0.5) * span, (ty + 0.5) * span);
        this.queue.push({ key, lvl, tx, ty, pri: Math.hypot(c.x - W / 2, c.y - H / 2) });
      }
    }
    this.queue = this.queue.filter(q => keep.has(q.key)).sort((x, y) => x.pri - y.pri);
    this.drawFog(ctx, W, H);
    this.drawGrid(ctx, W, H);
    // itinéraire
    const tr = this.host.travelInfo(), route = tr ? tr.route : this.route;
    if (route) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(30,20,10,.55)'; ctx.lineWidth = 5; this.pathRoute(ctx, route); ctx.stroke();
      ctx.strokeStyle = '#d23c28'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); this.pathRoute(ctx, route); ctx.stroke();
      ctx.restore();
    }
    // repères
    const ms = this.visibleMarkers();
    this.boxes = [];
    const rank: Record<string, number> = { metro: 0, city: 1, town: 2, village: 3 };
    for (const m of ms.filter(m => m.town).sort((a, b) => rank[a.kind] - rank[b.kind])) this.drawTown(ctx, m);
    for (const m of ms.filter(m => !m.town)) this.drawSite(ctx, m);
    // mes repères
    for (const mk of s.marks || []) {
      const p = this.toScreen(mk.x, mk.y);
      if (p.x < -30 || p.y < -30 || p.x > W + 30 || p.y > H + 30) continue;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 1, 5, 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a1208'; ctx.fillRect(p.x - 1, p.y - 20, 2, 20);
      ctx.fillStyle = mk.id === this.selMark ? '#ffd860' : '#4aa0e0'; ctx.beginPath(); ctx.moveTo(p.x + 1, p.y - 20); ctx.lineTo(p.x + 14, p.y - 15); ctx.lineTo(p.x + 1, p.y - 10); ctx.fill();
      ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1; ctx.stroke();
      this.label(ctx, mk.name, p.x, p.y + 14, 11.5, '#d8ecff', true);
    }
    // camp et constructions
    const camp = s.structures.find(x => x.type === 'abri') || s.structures[0];
    if (camp) {
      const p = this.toScreen(camp.x / TILE, camp.y / TILE);
      this.badge(ctx, p.x, p.y, 11, '#e2a852', '#3a2410');
      ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.moveTo(p.x - 6, p.y + 1); ctx.lineTo(p.x, p.y - 6); ctx.lineTo(p.x + 6, p.y + 1); ctx.fill(); ctx.fillRect(p.x - 4, p.y + 1, 8, 5);
      const res = s.npcs.filter(n => n.status === 'resident').length;
      this.label(ctx, `Ton camp${res ? ` · ${res} survivant${res > 1 ? 's' : ''}` : ''}`, p.x, p.y + 22, 12, '#fff1cc', true);
    }
    // destination
    if (this.dest) { const p = this.toScreen(this.dest.x, this.dest.y); ctx.fillStyle = '#d23c28'; ctx.fillRect(p.x, p.y - 18, 2, 18); ctx.beginPath(); ctx.moveTo(p.x + 2, p.y - 18); ctx.lineTo(p.x + 13, p.y - 14); ctx.lineTo(p.x + 2, p.y - 10); ctx.fill(); }
    // joueuse
    const pt = this.host.playerTile(), pp = this.toScreen(pt.x, pt.y);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(pp.x + 2, pp.y + 3, 9, 4, 0, 0, 7); ctx.fill();
    this.badge(ctx, pp.x, pp.y, 9, '#f0d070', '#1a1208');
    ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.arc(pp.x, pp.y - 3, 2.5, 0, 7); ctx.fill(); ctx.fillRect(pp.x - 3, pp.y, 6, 4);
    this.drawScale(ctx, H);
  }
  private pathRoute(ctx: CanvasRenderingContext2D, r: Route) {
    ctx.beginPath();
    for (let q = 0; q < r.pts.length; q += 2) { const p = this.toScreen(r.pts[q], r.pts[q + 1]); if (q) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
  }
  private fogCanvas = document.createElement('canvas');
  private drawFog(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const fog = this.host.fog(), a = this.toWorld(0, 0), b = this.toWorld(W, H);
    const cx0 = Math.floor(a.x / FOG_CELL) - 1, cy0 = Math.floor(a.y / FOG_CELL) - 1, cx1 = Math.ceil(b.x / FOG_CELL) + 1, cy1 = Math.ceil(b.y / FOG_CELL) + 1;
    const fw = cx1 - cx0 + 1, fh = cy1 - cy0 + 1;
    if (fw * fh > 250000) { ctx.fillStyle = 'rgba(205,186,146,.5)'; ctx.fillRect(0, 0, W, H); return; }
    const c = this.fogCanvas; c.width = fw; c.height = fh;
    const g = c.getContext('2d')!, img = g.createImageData(fw, fh);
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
      const k = (j * fw + i) * 4;
      img.data[k] = 212; img.data[k + 1] = 194; img.data[k + 2] = 152; img.data[k + 3] = fog.has(cx0 + i, cy0 + j) ? 0 : 140;
    }
    g.putImageData(img, 0, 0);
    const p = this.toScreen(cx0 * FOG_CELL, cy0 * FOG_CELL), sz = FOG_CELL * this.scale;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, p.x, p.y, fw * sz, fh * sz);
  }
  private drawGrid(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const step = this.scale > 0.2 ? 400 : this.scale > 0.05 ? 2000 : 10000;
    const a = this.toWorld(0, 0), b = this.toWorld(W, H);
    ctx.strokeStyle = 'rgba(70,50,30,.16)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = Math.ceil(a.x / step) * step; x < b.x; x += step) { const p = this.toScreen(x, 0); ctx.moveTo(Math.round(p.x) + 0.5, 0); ctx.lineTo(Math.round(p.x) + 0.5, H); }
    for (let y = Math.ceil(a.y / step) * step; y < b.y; y += step) { const p = this.toScreen(0, y); ctx.moveTo(0, Math.round(p.y) + 0.5); ctx.lineTo(W, Math.round(p.y) + 0.5); }
    ctx.stroke();
  }
  private drawScale(ctx: CanvasRenderingContext2D, H: number) {
    const opts = [100, 200, 400, 1000, 2000, 4000, 10000, 20000];
    let t = opts[0];
    for (const o of opts) if (o * this.scale < 130) t = o;
    const w = t * this.scale, x = 16, y = H - 22;
    ctx.fillStyle = 'rgba(30,22,14,.75)'; ctx.fillRect(x - 6, y - 18, w + 12, 26);
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y - 4, 2, 7); ctx.fillRect(x + w - 2, y - 4, 2, 7);
    ctx.font = '11px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(km(t), x, y - 6);
  }
  private badge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke: string) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
  }
  private boxes: number[][] = [];
  /** Étiquette avec halo ; ignorée si elle chevauche une étiquette déjà posée (sauf force). */
  private label(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, col: string, bold = false, italic = false, force = true) {
    ctx.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px Georgia, "Times New Roman", serif`;
    const w = ctx.measureText(t).width + 6, box = [x - w / 2, y - size, x + w / 2, y + 4];
    if (!force && this.boxes.some(b => b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1])) return false;
    this.boxes.push(box);
    ctx.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(25,18,10,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
    return true;
  }
  private drawTown(ctx: CanvasRenderingContext2D, m: { x: number; y: number; label: string; kind: string; r: number }) {
    const p = this.toScreen(m.x, m.y), k = m.kind as SetKind;
    const sz = k === 'metro' ? 7 : k === 'city' ? 5.5 : k === 'town' ? 4.5 : 3.2;
    ctx.fillStyle = '#2a1e14'; ctx.strokeStyle = '#f0e2c0'; ctx.lineWidth = 1.5;
    if (k === 'metro' || k === 'city') { ctx.fillRect(p.x - sz, p.y - sz, sz * 2, sz * 2); ctx.strokeRect(p.x - sz, p.y - sz, sz * 2, sz * 2); if (k === 'metro') { ctx.fillStyle = '#f0e2c0'; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); } }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, 7); ctx.fill(); ctx.stroke(); }
    const fs = k === 'metro' ? 17 : k === 'city' ? 15 : k === 'town' ? 13 : 11.5;
    const show = this.host.getState().mapNames !== false && (k === 'metro' || (k === 'city' && this.scale > 1 / 30) || (k === 'town' && this.scale > 1 / 9) || (k === 'village' && this.scale > 1 / 3.5));
    if (show && this.label(ctx, m.label, p.x, p.y - sz - 5, fs, k === 'village' ? '#efe2c4' : '#fff4d6', k !== 'village', k === 'village', false) && this.scale > 1 / 5 && k !== 'village')
      this.label(ctx, SET_FR[k], p.x, p.y + sz + 13, 10, '#d8c8a4', false, true, false);
  }
  private drawSite(ctx: CanvasRenderingContext2D, m: { x: number; y: number; label: string; kind: string; done?: boolean }) {
    const p = this.toScreen(m.x, m.y);
    this.badge(ctx, p.x, p.y, 9, m.done ? '#7a7264' : '#efe0b8', '#2a1e14');
    drawGlyph(ctx, m.kind, p.x, p.y, m.done ? '#3a342c' : '#3a2414');
    if (this.scale > 1 / 6 && this.host.getState().mapNames !== false) this.label(ctx, m.label + (m.done ? ' ✓' : ''), p.x, p.y + 21, 11, m.done ? '#c8bca4' : '#fff1cc', false, false, false);
  }
  private pump() {
    if (this.workerOk && this.worker) {
      while (this.pending.size < 3 && this.queue.length) {
        const q = this.queue.shift()!; this.pending.add(q.key);
        this.worker.postMessage({ t: 'map', lvl: q.lvl, tx: q.tx, ty: q.ty, seed: this.host.getState().seed, key: q.key });
      }
    } else if (this.queue.length) {
      const q = this.queue.shift()!;
      this.onWorker({ t: 'map', key: q.key, px: paintMapTile(q.lvl, q.tx, q.ty, this.host.getState().seed) });
    }
  }
  private legendHtml() {
    const items: [string, string][] = [['gas', 'Station-service'], ['farm', 'Ferme, moulin, scierie'], ['military', 'Militaire, bunker, barrage'], ['cabin', 'Cabane, camp, tour de guet'],
      ['lighthouse', 'Phare'], ['pier', 'Port, pêche, épave de navire'], ['mine', 'Mine'], ['radio', 'Radio, météo, poste électrique'], ['crash', 'Épave d\'avion'], ['church', 'Église'], ['lab', 'Laboratoire']];
    const rows = items.map(([k, t]) => { const c = document.createElement('canvas'); c.width = c.height = 22; const g = c.getContext('2d')!; this.badge(g, 11, 11, 9, '#efe0b8', '#2a1e14'); drawGlyph(g, k, 11, 11, '#3a2414'); return `<div><img src="${c.toDataURL()}" alt=""> ${t}</div>`; });
    return `<div class="title">Légende</div><div><b style="display:inline-block;width:22px;text-align:center">■</b> Ville · grande ville</div><div><b style="display:inline-block;width:22px;text-align:center">●</b> Village · bourg</div>
      <div><span style="display:inline-block;width:22px;border-top:3px solid #b0503a;vertical-align:middle"></span> Grande route · <span style="display:inline-block;width:16px;border-top:2px solid #c09a62;vertical-align:middle"></span> route</div>
      ${rows.join('')}<div class="muted" style="margin-top:6px">Les zones pâles n'ont pas encore été explorées. Les lieux apparaissent sur la carte quand tu les découvres.</div>`;
  }
}

/** Petits pictogrammes des lieux (dessinés en vectoriel). */
export function drawGlyph(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, c: string) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  const tri = (a: number[]) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]); ctx.closePath(); ctx.fill(); };
  switch (kind) {
    case 'gas': case 'cafe': ctx.fillRect(-4, -5, 5, 10); ctx.beginPath(); ctx.moveTo(1, -3); ctx.lineTo(4, -1); ctx.lineTo(4, 3); ctx.stroke(); break;
    case 'farm': case 'mill': case 'sawmill': tri([-5, -1, 0, -6, 5, -1]); ctx.fillRect(-4, -1, 8, 6); break;
    case 'military': case 'checkpoint': case 'bunker': tri([0, -6, 1.8, -1.8, 6, -1.8, 2.6, 1, 3.8, 5.5, 0, 2.8, -3.8, 5.5, -2.6, 1, -6, -1.8, -1.8, -1.8]); break;
    case 'lighthouse': tri([-2, 5, -1, -4, 1, -4, 2, 5]); ctx.fillRect(-2.5, -6, 5, 2); break;
    case 'pier': case 'fishing': case 'shipwreck': ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 5); ctx.moveTo(-3, -2); ctx.lineTo(3, -2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 1, 4.5, 0.2, Math.PI - 0.2); ctx.stroke(); break;
    case 'cabin': case 'camp': case 'watchtower': tri([-6, 5, 0, -5, 6, 5]); break;
    case 'mine': ctx.beginPath(); ctx.moveTo(-5, 5); ctx.lineTo(4, -4); ctx.stroke(); ctx.beginPath(); ctx.arc(2, -2, 5, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke(); break;
    case 'radio': case 'weather': ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -3); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -3, 3.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -3, 6, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
    case 'substation': tri([1, -6, -4, 1, 0, 1, -1, 6, 4, -1, 0, -1]); break;
    case 'crash': ctx.fillRect(-1, -6, 2, 12); ctx.fillRect(-6, -1, 12, 2.5); ctx.fillRect(-3, 4, 6, 1.6); break;
    case 'church': ctx.fillRect(-1, -6, 2, 12); ctx.fillRect(-4, -3, 8, 2); break;
    case 'lab': ctx.beginPath(); ctx.arc(0, 0, 2, 0, 7); ctx.fill(); for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; ctx.beginPath(); ctx.arc(Math.cos(a) * 4, Math.sin(a) * 4, 2, 0, 7); ctx.fill(); } break;
    default: ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
  }
  ctx.restore();
}
