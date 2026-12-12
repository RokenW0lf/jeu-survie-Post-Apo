import './style.css';
import { ITEMS, ItemId, RECIPES, Recipe } from '../game/items';
import { bitmap } from '../game/sprites';
import { clock, GameState, has, phase, raining, weight } from '../game/state';
import { STRUCTS, StructType, Structure } from '../game/structures';
import { JOBS, Job, Npc, quote, SKILL_FR, SkillId, TRAITS } from '../game/npc';
import { CHAR } from '../game/sprites';
import { CARRY_MAX } from '../config';

export interface Action { id: string; label: string; key?: string; main?: boolean; disabled?: boolean; }
export interface HudCallbacks {
  action(id: string): void;
  useItem(id: ItemId): void;
  dropItem(id: ItemId): void;
  craft(r: Recipe): void;
  canCraft(r: Recipe): { ok: boolean; why?: string };
  menu(cmd: 'export' | 'import' | 'new' | 'save'): void;
  build(t: StructType): void;
  canBuild(t: StructType): { ok: boolean; why?: string };
  chestMove(st: Structure, id: ItemId, toChest: boolean, all: boolean): void;
  setSpeed(n: number): void;
  openNpcs(): void;
  npcAction(n: Npc, act: 'recruit' | 'gift' | 'dismiss' | 'job', job?: Job): void;
  drawWorldMap(ctx: CanvasRenderingContext2D, w: number, h: number): void;
}

const $ = (id: string) => document.getElementById(id)!;
const iconCache = new Map<string, HTMLCanvasElement>();
function icon(id: ItemId) {
  if (!iconCache.has(id)) iconCache.set(id, bitmap(ITEMS[id].icon, ITEMS[id].pal, 1));
  const src = iconCache.get(id)!, c = document.createElement('canvas');
  c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

export class Hud {
  private toastTimer = 0;
  private lastActions = '';
  private lastHotbar = '';
  private lastWx = '';
  private drawWeather(k: string) {
    const rows: Record<string, string[]> = {
      sd: ['....y....', '.y.yyy.y.', '..yyyyy..', '.yyYYYyy.', 'yyyYYYyyy', '.yyYYYyy.', '..yyyyy..', '.y.yyy.y.', '....y....'],
      sn: ['...mmm...', '..mm.....', '.mm......', '.mm......', '.mm......', '.mmm.....', '..mmmm...', '...mmmm..', '.........'],
      rd: ['..ggggg..', '.gGGGGGg.', 'gGGGGGGGg', 'ggggggggg', '.........', '.b..b..b.', 'b..b..b..', '.b..b..b.', '.........'],
      rn: ['..ggggg..', '.gGGGGGg.', 'gGGGGGGGg', 'ggggggggg', '.........', '.b..b..b.', 'b..b..b..', '.b..b..b.', '.........'],
    };
    const c = $('wx') as HTMLCanvasElement, g = c.getContext('2d')!;
    g.clearRect(0, 0, 9, 9);
    g.drawImage(bitmap(rows[k], { y: '#e8b040', Y: '#f8e070', m: '#c8d0dc', g: '#6a727c', G: '#8a929c', b: '#5aa8e0' }, 1), 0, 0);
  }
  modalOpen: '' | 'inv' | 'craft' | 'menu' | 'dead' | 'build' | 'chest' | 'map' | 'more' | 'npcs' | 'talk' = '';
  private chestSt: Structure | null = null;
  constructor(private cb: HudCallbacks, private getState: () => GameState) {
    const RC = ['#c8443a', '#c98a4a', '#4a8ec4', '#c8b040'], RN = ['Santé', 'Faim', 'Soif', 'Énergie'];
    $('hud').innerHTML = `
      <div id="clock" title="Vitesse du temps"><canvas id="wx" width="9" height="9"></canvas><b id="clk"></b><span class="muted" id="phase"></span>
        <span id="speed">${[0, 1, 2, 4].map(n => `<button data-sp="${n}" title="${n ? 'Vitesse ×' + n : 'Pause (Espace)'}">${['❚❚', '▶', '▶▶', '▶▶▶'][[0, 1, 2, 4].indexOf(n)]}</button>`).join('')}</span></div>
      <div id="log"></div>
      <div id="vitals">${RN.map((n, i) => `<div class="ring" id="r${i}" style="--c:${RC[i]};--v:100" title="${n}"><canvas id="si${i}" width="7" height="7"></canvas></div>`).join('')}<div id="effects"></div></div>
      <div id="topright"><div id="mapbox"><canvas id="minimap" width="120" height="120"></canvas><span class="north">N</span></div><div id="place"></div>
        <div id="iconbar">${[['bInv', 'Sac', 'I'], ['bCraft', 'Fabriquer', 'C'], ['bBuild', 'Construire', 'B'], ['bMap', 'Carte', 'M'], ['bNpc', 'Survivants', 'P'], ['bMenu', 'Menu', 'Échap']]
          .map(([id, t, k]) => `<button id="${id}" class="ib" title="${t} (${k})"><canvas width="9" height="9"></canvas><kbd>${k.length > 2 ? '' : k}</kbd></button>`).join('')}</div></div>
      <button id="bMore" class="ib" title="Menu">☰</button>
      <div id="hotbar"><div id="weight"></div></div>
      <div id="actions"></div>
      <div id="progress"><div id="plabel"></div><div class="bar"><i id="pbar" style="--c:#e2a852;width:0"></i></div></div>
      <div id="tooltip" class="panel"></div>
      <div id="modal" class="panel drawer"></div>`;
    // icônes pixel des jauges et des boutons
    const SI = [['.HH.HH.', 'HHHHHHH', 'HHHHHHH', '.HHHHH.', '..HHH..', '...H...', '.......'], ['....FF.', '...FFFF', '..FFFF.', '.FFFF..', 'ffFF...', 'ff.....', '.......'],
      ['...W...', '..WWW..', '.WWWWW.', 'WWWWWWW', 'WWWWWWW', '.WWWWW.', '..WWW..'], ['....YY.', '...YY..', '..YYYY.', '...YY..', '..YY...', '.YY....', '.Y.....']];
    const SP = { H: '#e8574c', F: '#d89a58', f: '#efe4c8', W: '#5aa8e0', Y: '#ecd050' };
    SI.forEach((rows, i) => ($(`si${i}`) as HTMLCanvasElement).getContext('2d')!.drawImage(bitmap(rows, SP, 1), 0, 0));
    const IB: Record<string, string[]> = {
      bInv: ['..aaaaa..', '.a.....a.', 'bbbbbbbbb', 'bBBBBBBBb', 'bBBccBBBb', 'bBBccBBBb', 'bBBBBBBBb', 'bBBBBBBBb', 'bbbbbbbbb'],
      bCraft: ['......mm.', '.....mMm.', '....mMm..', '...mMm...', '..LL.....', '.LL......', 'LL.......', 'L........', '.........'],
      bBuild: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.wwwwwww.', '.wnwwwnw.', '.wwwddww.', '.wwwddww.'],
      bMap: ['ppp.ppp..', 'pqp.pqp.p', 'ppqpppqpp', 'pqppxpppq', 'ppppxxppp', 'pqpppxppq', 'ppqpppqpp', 'pqp.pqp.p', 'ppp.ppp..'],
      bNpc: ['..h...h..', '.hhh.hhh.', '.sss.sss.', '..s...s..', '.ccc.jjj.', 'ccccjjjjj', 'ccccjjjjj', '.c.c.j.j.', '.c.c.j.j.'],
      bMenu: ['.........', 'ggggggggg', 'ggggggggg', '.........', 'ggggggggg', 'ggggggggg', '.........', 'ggggggggg', 'ggggggggg'],
    };
    const IP = { a: '#8a6a44', b: '#6a4a2a', B: '#8a6436', c: '#c8a050', m: '#c0c4c8', M: '#e8eaec', L: '#8a5a30', r: '#a84a2e', w: '#c8aa78', n: '#3a5a7a', d: '#4a3020',
      p: '#b8a47a', q: '#8a7a56', x: '#c84a3a', h: '#4a3020', s: '#d0a478', c2: '#4e5a36', j: '#5a6e8a', g: '#d6caac' } as Record<string, string>;
    IP['c'] = '#c8a050';
    for (const [id, rows] of Object.entries(IB)) {
      const pal = id === 'bNpc' ? { ...IP, c: '#5e6e3e' } : IP;
      ($(id).querySelector('canvas') as HTMLCanvasElement).getContext('2d')!.drawImage(bitmap(rows, pal, 1), 0, 0);
    }
    $('bMenu').onclick = () => this.openMenu();
    $('bInv').onclick = () => this.toggle('inv');
    $('bCraft').onclick = () => this.toggle('craft');
    $('bBuild').onclick = () => this.toggle('build');
    $('bMap').onclick = () => this.toggle('map');
    $('bNpc').onclick = () => this.toggle('npcs');
    $('bMore').onclick = () => this.openMore();
    $('clock').onclick = (e) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      const s = this.getState(), order = [1, 2, 4, 0];
      this.cb.setSpeed(order[(order.indexOf(s.speed) + 1) % order.length]);
    };
    document.querySelectorAll<HTMLButtonElement>('#speed button').forEach(b => b.onclick = () => this.cb.setSpeed(Number(b.dataset.sp)));
  }
  toggle(which: 'inv' | 'craft' | 'build' | 'map' | 'npcs') {
    if (this.modalOpen === which) return this.close();
    ({ inv: () => this.openInventory(), craft: () => this.openCraft(), build: () => this.openBuild(), map: () => this.openMap(), npcs: () => this.cb.openNpcs() })[which]();
  }
  openMore() {
    this.modalOpen = 'more';
    const m = $('modal');
    m.innerHTML = '<div class="title">Menu <span style="float:right;cursor:pointer" id="mclose">✕</span></div><div class="grid2"></div>';
    const g = m.querySelector('.grid2')!;
    for (const [lbl, fn] of [['Sac', () => this.openInventory()], ['Fabriquer', () => this.openCraft()], ['Construire', () => this.openBuild()],
      ['Carte', () => this.openMap()], ['Survivants', () => this.cb.openNpcs()], ['Options et sauvegarde', () => this.openMenu()]] as [string, () => void][]) {
      const b = document.createElement('button'); b.textContent = lbl; b.onclick = fn; g.appendChild(b);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  close() { this.modalOpen = ''; $('modal').style.display = 'none'; $('modal').style.width = ''; }

  update(s: GameState, place: string) {
    const st = s.stats, vals = [st.health, st.hunger, st.thirst, st.energy];
    vals.forEach((v, i) => { const r = $(`r${i}`); r.style.setProperty('--v', String(Math.round(v))); r.classList.toggle('low', v < 25); });
    const eff: string[] = [];
    if (st.sick > 0) eff.push('Malade'); if (st.hunger < 15) eff.push('Affamée'); if (st.thirst < 15) eff.push('Assoiffée'); if (st.energy < 15) eff.push('Épuisée');
    $('effects').textContent = eff.join(' · ');
    const c = clock(s);
    $('clk').textContent = c.label.replace('  ·  ', ' · '); $('phase').textContent = phase(s) + (raining(s) ? ' · pluie' : '') + (s.speed === 0 ? ' · PAUSE' : s.speed > 1 ? ` · ×${s.speed}` : '');
    const wkey = (raining(s) ? 'r' : 's') + (phase(s) === 'Nuit' ? 'n' : 'd');
    if (wkey !== this.lastWx) { this.lastWx = wkey; this.drawWeather(wkey); }
    document.querySelectorAll<HTMLButtonElement>('#speed button').forEach(b => b.classList.toggle('on', Number(b.dataset.sp) === s.speed));
    $('place').textContent = place;
    const w = weight(s);
    $('weight').innerHTML = `Sac ${w.toFixed(1).replace('.', ',')} / ${CARRY_MAX} kg${w > CARRY_MAX ? ' · <span style="color:var(--red)">surchargée</span>' : ''}`;
    // barre rapide : consommables possédés
    const quick = (Object.keys(s.inv) as ItemId[]).filter(id => ITEMS[id].use).slice(0, 6);
    const sig = quick.map(id => id + s.inv[id]).join('|');
    if (sig !== this.lastHotbar) {
      this.lastHotbar = sig;
      const hb = $('hotbar');
      hb.querySelectorAll('.slot').forEach(e => e.remove());
      quick.forEach((id, i) => {
        const b = document.createElement('button'); b.className = 'slot'; b.title = `${ITEMS[id].use!.verb} : ${ITEMS[id].name}`;
        b.appendChild(icon(id));
        b.insertAdjacentHTML('beforeend', `<span class="k">${i + 1}</span><span class="n">${s.inv[id]}</span>`);
        b.onclick = () => this.cb.useItem(id);
        hb.appendChild(b);
      });
      if (!quick.length) hb.insertAdjacentHTML('beforeend', '<div class="slot muted" style="width:auto;padding:0 10px">Rien à consommer</div>');
    }
    if (this.modalOpen === 'inv') this.renderInventory();
    if (this.modalOpen === 'map' && Math.random() < 0.1) this.renderMap();
  }
  quickItems(s: GameState) { return (Object.keys(s.inv) as ItemId[]).filter(id => ITEMS[id].use).slice(0, 6); }

  setActions(list: Action[]) {
    const sig = JSON.stringify(list);
    if (sig === this.lastActions) return;
    this.lastActions = sig;
    const el = $('actions');
    el.innerHTML = '';
    const sorted = [...list.filter(a => a.main), ...list.filter(a => !a.main)];
    for (const a of sorted) {
      const b = document.createElement('button');
      if (a.main) b.className = 'main';
      b.disabled = !!a.disabled;
      b.dataset.id = a.id;
      b.innerHTML = `${a.key ? `<kbd>${a.key}</kbd>` : ''}${a.label}`;
      b.onclick = () => this.cb.action(a.id);
      el.appendChild(b);
    }
  }
  toast(msg: string, ms = 3200) {
    const log = $('log'), e = document.createElement('div');
    e.className = 'msg'; e.innerHTML = msg; log.appendChild(e);
    while (log.children.length > 4) log.firstChild!.remove();
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 500); }, ms);
  }
  tooltip(html: string | null, x = 0, y = 0) {
    const t = $('tooltip');
    if (!html) { t.style.display = 'none'; return; }
    t.innerHTML = html; t.style.display = 'block';
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = `${Math.min(window.innerWidth - w - 8, x + 16)}px`; t.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, y - h - 10))}px`;
  }
  progress(label: string | null, p = 0) {
    const el = $('progress');
    if (label === null) { el.style.display = 'none'; return; }
    el.style.display = 'block'; $('plabel').textContent = label; ($('pbar') as HTMLElement).style.width = `${Math.round(p * 100)}%`;
  }
  drawMinimap(draw: (ctx: CanvasRenderingContext2D) => void) { draw(($('minimap') as HTMLCanvasElement).getContext('2d')!); }

  openInventory() { this.modalOpen = 'inv'; this.renderInventory(); $('modal').style.display = 'block'; }
  private renderInventory() {
    const s = this.getState(), m = $('modal');
    const ids = Object.keys(s.inv) as ItemId[];
    m.innerHTML = `<div class="title">Sac · ${weight(s).toFixed(1).replace('.', ',')} / ${CARRY_MAX} kg <span style="float:right;cursor:pointer" id="mclose">✕</span></div>` +
      (ids.length ? '' : '<div class="muted">Le sac est vide.</div>');
    for (const id of ids) {
      const d = ITEMS[id], row = document.createElement('div'); row.className = 'row';
      row.appendChild(icon(id));
      row.insertAdjacentHTML('beforeend', `<div class="grow"><b>${d.name}</b> × ${s.inv[id]}<div class="muted" style="font-size:.85em">${d.desc} · ${d.weight.toString().replace('.', ',')} kg</div></div>`);
      if (d.use) { const b = document.createElement('button'); b.textContent = d.use.verb; b.onclick = () => this.cb.useItem(id); row.appendChild(b); }
      const dr = document.createElement('button'); dr.textContent = 'Jeter'; dr.onclick = () => this.cb.dropItem(id); row.appendChild(dr);
      m.appendChild(row);
    }
    $('mclose').onclick = () => this.close();
  }
  openCraft() {
    this.modalOpen = 'craft';
    const s = this.getState(), m = $('modal');
    m.innerHTML = '<div class="title">Fabriquer <span style="float:right;cursor:pointer" id="mclose">✕</span></div>';
    for (const r of RECIPES) {
      const row = document.createElement('div'); row.className = 'row';
      const req = Object.entries(r.needs).map(([id, n]) => `<span class="req ${has(s, id as ItemId, n!) ? 'ok' : 'no'}">${ITEMS[id as ItemId].name} ×${n}</span>`)
        .concat((r.tools || []).map(t => `<span class="req ${has(s, t) ? 'ok' : 'no'}">outil : ${ITEMS[t].name}</span>`)).join(' · ');
      const chk = this.cb.canCraft(r);
      row.innerHTML = `<div class="grow"><b>${r.name}</b> <span class="muted">· ${r.minutes} min</span><div style="font-size:.85em">${req}</div><div class="muted" style="font-size:.85em">${chk.ok ? r.desc : chk.why}</div></div>`;
      const b = document.createElement('button'); b.textContent = 'Fabriquer'; b.disabled = !chk.ok;
      b.onclick = () => { this.cb.craft(r); this.openCraft(); };
      row.appendChild(b); m.appendChild(row);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  openMenu() {
    this.modalOpen = 'menu';
    const s = this.getState(), m = $('modal');
    m.innerHTML = `<div class="title">Menu <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <p class="muted">Version ${__APP_VERSION__} · mises à jour automatiques.<br>Partie : graine ${s.seed} · ${clock(s).label}. La partie est sauvegardée automatiquement sur cet appareil.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button id="mSave">Sauvegarder maintenant</button><button id="mExp">Exporter la sauvegarde</button>
        <button id="mImp">Importer une sauvegarde</button><button id="mNew">Nouvelle partie</button><button id="mFs">Plein écran</button></div>
      <p class="muted" style="font-size:.85em;margin-top:12px">Commandes PC : clic pour se déplacer, F fouiller / interagir, E récolter, R dormir, C fabriquer, B construire, M carte, P survivants, I sac, Espace pause, 1-6 objets rapides, Échap fermer.<br>
      Téléphone : toucher pour se déplacer, boutons d'action à droite.</p>`;
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
    $('mSave').onclick = () => this.cb.menu('save'); $('mExp').onclick = () => this.cb.menu('export');
    $('mImp').onclick = () => this.cb.menu('import');
    $('mFs').onclick = () => (window as any).__fullscreen?.();
    $('mNew').onclick = () => { if (confirm('Commencer une nouvelle partie ? La partie actuelle sera remplacée (exporte-la d\'abord si tu veux la garder).')) this.cb.menu('new'); };
  }
  openBuild() {
    this.modalOpen = 'build';
    const s = this.getState(), m = $('modal');
    m.innerHTML = '<div class="title">Construire <span style="float:right;cursor:pointer" id="mclose">✕</span></div><p class="muted" style="margin:0 0 6px">Choisis une construction, puis touche ou clique l\'endroit où la placer. Les matériaux sont pris au placement, le chantier se fait sur place.</p>';
    for (const d of Object.values(STRUCTS)) {
      const row = document.createElement('div'); row.className = 'row';
      const req = Object.entries(d.cost).map(([id, n]) => `<span class="req ${has(s, id as ItemId, n!) ? 'ok' : 'no'}">${ITEMS[id as ItemId].name} ×${n}</span>`).join(' · ');
      const chk = this.cb.canBuild(d.type);
      row.innerHTML = `<div class="grow"><b>${d.name}</b> <span class="muted">· chantier ${d.minutes} min</span><div style="font-size:.85em">${req}</div><div class="muted" style="font-size:.85em">${chk.ok ? d.desc : chk.why}</div></div>`;
      const b = document.createElement('button'); b.textContent = 'Placer'; b.disabled = !chk.ok;
      b.onclick = () => { this.close(); this.cb.build(d.type); };
      row.appendChild(b); m.appendChild(row);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  openChest(st: Structure) { this.modalOpen = 'chest'; this.chestSt = st; this.renderChest(); $('modal').style.display = 'block'; }
  renderChest() {
    const s = this.getState(), st = this.chestSt!, m = $('modal');
    st.store = st.store || {};
    const list = (inv: Partial<Record<ItemId, number>>, toChest: boolean) => {
      const box = document.createElement('div');
      const ids = Object.keys(inv) as ItemId[];
      if (!ids.length) box.innerHTML = '<div class="muted">Vide</div>';
      for (const id of ids) {
        const row = document.createElement('div'); row.className = 'row';
        row.appendChild(icon(id));
        row.insertAdjacentHTML('beforeend', `<div class="grow">${ITEMS[id].name} × ${inv[id]}</div>`);
        const one = document.createElement('button'); one.textContent = toChest ? '→ 1' : '← 1';
        one.onclick = () => { this.cb.chestMove(st, id, toChest, false); this.renderChest(); };
        const all = document.createElement('button'); all.textContent = toChest ? 'Tout →' : '← Tout';
        all.onclick = () => { this.cb.chestMove(st, id, toChest, true); this.renderChest(); };
        row.append(one, all); box.appendChild(row);
      }
      return box;
    };
    m.innerHTML = `<div class="title">Coffre <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div><div class="muted">Sac · ${weight(s).toFixed(1).replace('.', ',')} / ${CARRY_MAX} kg</div><div id="cSac"></div></div><div><div class="muted">Coffre</div><div id="cBox"></div></div></div>`;
    $('cSac').appendChild(list(s.inv, true)); $('cBox').appendChild(list(st.store, false));
    $('mclose').onclick = () => this.close();
  }
  openMap() {
    this.modalOpen = 'map';
    const m = $('modal');
    m.innerHTML = `<div class="title">Carte des zones explorées <span style="float:right;cursor:pointer" id="mclose">✕</span></div><canvas id="wmap" width="420" height="260" style="display:block;width:100%;max-height:68vh;object-fit:contain;image-rendering:pixelated;background:#0a0b0e"></canvas><div class="muted" style="font-size:.85em">1 pixel = 1 tuile · ● toi · ■ tes constructions · les noms de villes apparaissent quand tu les approches</div>`;
    m.style.display = 'block'; m.style.width = 'min(860px, 96vw)';
    $('mclose').onclick = () => this.close();
    this.renderMap();
  }
  private renderMap() {
    const c = document.getElementById('wmap') as HTMLCanvasElement | null;
    if (c) this.cb.drawWorldMap(c.getContext('2d')!, c.width, c.height);
  }
  private npcPortrait(n: Npc) { const c = bitmap(CHAR.down.slice(0, 13), n.pal, 1); c.className = 'npcp'; return c; }
  private npcBars(n: Npc) {
    return [['Faim', n.hunger, '#c48c46'], ['Soif', n.thirst, '#4682b0'], ['Moral', n.morale, '#8ab060'], ['Loyauté', n.loyalty, '#b08ac0']]
      .map(([l, v, c]) => `<div class="stat"><span>${l}</span><div class="bar"><i style="--c:${c};width:${Math.round(v as number)}%"></i></div></div>`).join('');
  }
  openTalk(n: Npc, resident: boolean, info: { chance: number; canAsk: boolean; why?: string; food: boolean }) {
    this.modalOpen = 'talk';
    const m = $('modal');
    const traits = n.traits.map(t => `<span title="${TRAITS[t].desc}">${TRAITS[t].name}</span>`).join(' · ');
    const skills = (Object.keys(n.skills) as SkillId[]).map(k => `${SKILL_FR[k]} ${'●'.repeat(n.skills[k])}${'○'.repeat(5 - n.skills[k])}`).join('<br>');
    m.innerHTML = `<div class="title">${n.name}, ${n.age} ans <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <div style="display:flex;gap:12px;align-items:flex-start"><div id="tp"></div><div class="grow" style="flex:1">
      <p style="margin:0 0 6px;font-style:italic">« ${quote(n, resident)} »</p>
      <div style="font-size:.9em">Traits : ${traits}</div><div class="muted" style="font-size:.85em;margin-top:4px">${skills}</div>
      ${resident ? `<div style="margin-top:6px">${this.npcBars(n)}</div>` : ''}</div></div><div id="tbtns" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px"></div>`;
    $('tp').appendChild(this.npcPortrait(n));
    const btns = $('tbtns');
    const mk = (label: string, fn: () => void, main = false, dis = false) => { const b = document.createElement('button'); b.textContent = label; b.className = main ? 'main' : ''; b.disabled = dis; b.onclick = fn; btns.appendChild(b); };
    if (!resident) {
      mk(`Proposer de rejoindre le camp (${Math.round(info.chance * 100)} %)`, () => this.cb.npcAction(n, 'recruit'), true, !info.canAsk);
      mk('Donner à manger', () => this.cb.npcAction(n, 'gift'), false, !info.food);
      if (info.why) btns.insertAdjacentHTML('beforeend', `<div class="muted" style="width:100%;font-size:.85em">${info.why}</div>`);
    } else {
      const sel = document.createElement('select');
      sel.innerHTML = (Object.keys(JOBS) as Job[]).map(j => `<option value="${j}" ${j === n.job ? 'selected' : ''}>${JOBS[j].name}</option>`).join('');
      sel.onchange = () => this.cb.npcAction(n, 'job', sel.value as Job);
      const lab = document.createElement('label'); lab.textContent = 'Tâche : '; lab.appendChild(sel); btns.appendChild(lab);
      mk('Donner à manger', () => this.cb.npcAction(n, 'gift'), false, !info.food);
      mk('Renvoyer du camp', () => { if (confirm(`Renvoyer ${n.name} ?`)) this.cb.npcAction(n, 'dismiss'); });
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  openNpcList(list: Npc[], onTalk: (n: Npc) => void) {
    this.modalOpen = 'npcs';
    const m = $('modal');
    m.innerHTML = `<div class="title">Survivants du camp · ${list.length} <span style="float:right;cursor:pointer" id="mclose">✕</span></div>` +
      (list.length ? '' : '<p class="muted">Personne pour l\'instant. Les survivants se cachent dans les maisons ou errent dans la nature : approche-toi et parle-leur. Construis un abri et un coffre pour les accueillir.</p>');
    for (const n of list) {
      const row = document.createElement('div'); row.className = 'row';
      row.appendChild(this.npcPortrait(n));
      row.insertAdjacentHTML('beforeend', `<div class="grow"><b>${n.name}</b> <span class="muted">· ${JOBS[n.job].name} · ${n.traits.map(t => TRAITS[t].name).join(', ')}</span><div style="max-width:320px">${this.npcBars(n)}</div></div>`);
      const sel = document.createElement('select');
      sel.innerHTML = (Object.keys(JOBS) as Job[]).map(j => `<option value="${j}" ${j === n.job ? 'selected' : ''}>${JOBS[j].name}</option>`).join('');
      sel.onchange = () => this.cb.npcAction(n, 'job', sel.value as Job);
      row.appendChild(sel);
      m.appendChild(row);
    }
    m.insertAdjacentHTML('beforeend', '<p class="muted" style="font-size:.85em">Les résidents mangent et boivent dans les coffres, travaillent de 7 h à 19 h et déposent leur récolte dans le premier coffre. Sans abri ni nourriture, leur moral baisse et ils finissent par partir.</p>');
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  showDeath(s: GameState) {
    this.modalOpen = 'dead';
    const m = $('modal');
    m.innerHTML = `<div class="title">Mira est morte</div><p>Elle a survécu ${clock(s).day} jour(s).</p><button class="main" id="mNew2">Nouvelle partie</button>`;
    m.style.display = 'block';
    $('mNew2').onclick = () => this.cb.menu('new');
  }
}
