import { itemIcon } from './icons';
import './style.css';
import { ITEMS, ItemId, RECIPES, Recipe, VALUE } from '../game/items';
import { bitmap, charBitmap } from '../game/sprites';
import { add, take, capacity, clock, GameState, has, phase, raining, weight, fog, season, SEASONS, snowing } from '../game/state';
import { bedsOf, STRUCTS, StructType, Structure, structName } from '../game/structures';
import { JOBS, Job, Npc, quote, SKILL_FR, SkillId, TRAITS } from '../game/npc';
import { CHAR, npcPal } from '../game/sprites';
import { BRANCHES, canLearn, canResearch, level, MAX_LVL, Perk, PERKS, prog, SKILL_KEYS, SKILLS, Tech, TECH_BRANCHES, TECHS, xpFor } from '../game/progress';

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
  npcAction(n: Npc, act: 'recruit' | 'gift' | 'dismiss' | 'job' | 'follow' | 'unfollow', job?: Job): void;
  openMap(): void;
  learn(p: Perk): void;
  research(t: Tech): void;
  wear(id: ItemId | null): void;
  trade(n: Npc): void;
}

const $ = (id: string) => document.getElementById(id)!;
const icon = (id: ItemId) => itemIcon(id);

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
  modalOpen: '' | 'inv' | 'craft' | 'menu' | 'dead' | 'build' | 'chest' | 'map' | 'more' | 'npcs' | 'talk' | 'perso' | 'tech' | 'journal' | 'trade' = '';
  private chestSt: Structure | null = null;
  constructor(private cb: HudCallbacks, private getState: () => GameState) {
    const RC = ['#c8443a', '#c98a4a', '#4a8ec4', '#c8b040'], RN = ['Santé', 'Faim', 'Soif', 'Énergie'];
    $('hud').innerHTML = `
      <div id="clock" title="Vitesse du temps"><canvas id="wx" width="9" height="9"></canvas><b id="clk"></b><span class="muted" id="phase"></span>
        <span id="speed">${[0, 1, 2, 4].map(n => `<button data-sp="${n}" title="${n ? 'Vitesse ×' + n : 'Pause (Espace)'}">${['❚❚', '▶', '▶▶', '▶▶▶'][[0, 1, 2, 4].indexOf(n)]}</button>`).join('')}</span></div>
      <div id="log"></div>
      <div id="vitals">${RN.map((n, i) => `<div class="vit" id="r${i}" style="--c:${RC[i]}" title="${n}"><canvas id="si${i}" width="7" height="7"></canvas><div class="vbar"><i></i></div><b>100</b></div>`).join('')}<div id="effects"></div></div>
      <div id="topright"><div id="mapbox" title="Ouvrir la carte (M)"><canvas id="minimap" width="120" height="120"></canvas><span class="north">N</span><span class="maptag">CARTE</span></div><div id="place"></div>
        <div id="iconbar">${[['bPerso', 'Personnage : sac, fabrication, compétences', 'I'], ['bCamp', 'Camp : construction, recherche, survivants', 'B'], ['bMap', 'Carte', 'M'], ['bMenu', 'Menu', 'Échap']]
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
      bPerso: ['...hhh...', '..hsssh..', '..sssss..', '...sss...', '.ccccccc.', 'cc.ccc.cc', 'c..ccc..c', '...c.c...', '..cc.cc..'],
      bCamp: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.wwwwwww.', '.wnwwwnw.', '.wwwddww.', '.wwwddww.'],
      bMenu: ['.........', 'ggggggggg', 'ggggggggg', '.........', 'ggggggggg', 'ggggggggg', '.........', 'ggggggggg', 'ggggggggg'],
    };
    const IP = { a: '#8a6a44', b: '#6a4a2a', B: '#8a6436', c: '#c8a050', m: '#c0c4c8', M: '#e8eaec', L: '#8a5a30', r: '#a84a2e', w: '#c8aa78', n: '#3a5a7a', d: '#4a3020',
      p: '#b8a47a', q: '#8a7a56', x: '#c84a3a', h: '#4a3020', s: '#d0a478', c2: '#4e5a36', j: '#5a6e8a', g: '#d6caac' } as Record<string, string>;
    IP['c'] = '#c8a050';
    for (const [id, rows] of Object.entries(IB)) {
      if (!document.getElementById(id)) continue;
      const pal = id === 'bNpc' ? { ...IP, c: '#5e6e3e' } : IP;
      ($(id).querySelector('canvas') as HTMLCanvasElement).getContext('2d')!.drawImage(bitmap(rows, pal, 1), 0, 0);
    }
    // Boutons recréés souvent (actions, barre rapide) : on écoute le conteneur et on réagit au relâchement,
    // même si le bouton a été remplacé entre l'appui et le relâchement.
    const delegate = (id: string, fn: (b: HTMLElement) => void) => {
      let downAt = 0;
      $(id).addEventListener('pointerdown', () => { downAt = Date.now(); });
      $(id).addEventListener('pointerup', e => {
        const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
        if (!b || b.disabled || Date.now() - downAt > 1500) return;
        downAt = 0; fn(b);
      });
    };
    delegate('actions', b => { if (b.dataset.id) this.cb.action(b.dataset.id); });
    delegate('hotbar', b => { if (b.dataset.item) this.cb.useItem(b.dataset.item as ItemId); });
    $('bMenu').onclick = () => this.openMenu();
    $('bPerso').onclick = () => this.group('perso');
    $('bCamp').onclick = () => this.group('camp');
    $('bMap').onclick = () => this.toggle('map');
    $('mapbox').onclick = () => this.toggle('map');
    $('bMore').onclick = () => this.openMore();
    $('clock').onclick = (e) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      const s = this.getState(), order = [1, 2, 4, 0];
      this.cb.setSpeed(order[(order.indexOf(s.speed) + 1) % order.length]);
    };
    document.querySelectorAll<HTMLButtonElement>('#speed button').forEach(b => b.onclick = () => this.cb.setSpeed(Number(b.dataset.sp)));
  }
  // ---- deux fenêtres à onglets : Personnage (sac, fabrication, compétences) et Camp (construction, recherche, survivants)
  private static GROUPS = { perso: [['inv', 'Sac'], ['craft', 'Fabriquer'], ['perso', 'Compétences']], camp: [['build', 'Construire'], ['tech', 'Recherche'], ['npcs', 'Survivants'], ['journal', 'Journal']] } as const;
  private lastTab: Record<'perso' | 'camp', string> = { perso: 'inv', camp: 'build' };
  private groupOf(tab: string): 'perso' | 'camp' | null { for (const g of ['perso', 'camp'] as const) if (Hud.GROUPS[g].some(([t]) => t === tab)) return g; return null; }
  /** Bouton d'une fenêtre : la ferme si elle est ouverte, sinon rouvre son dernier onglet. */
  group(g: 'perso' | 'camp') {
    if (this.groupOf(this.modalOpen) === g) return this.close();
    this.toggle(this.lastTab[g] as 'inv');
  }
  /** Ajoute la barre d'onglets sous le titre de la fenêtre ouverte. */
  private addTabs() {
    const g = this.groupOf(this.modalOpen), m = $('modal');
    if (!g) return;
    this.lastTab[g] = this.modalOpen;
    m.querySelector('.tabs')?.remove();
    const bar = document.createElement('div'); bar.className = 'tabs';
    for (const [t, label] of Hud.GROUPS[g]) {
      const b = document.createElement('button'); b.textContent = label; if (t === this.modalOpen) b.className = 'on';
      b.onclick = () => { if (t !== this.modalOpen) this.toggle(t as 'inv'); };
      bar.appendChild(b);
    }
    m.insertBefore(bar, m.firstElementChild);
  }
  toggle(which: 'inv' | 'craft' | 'build' | 'map' | 'npcs' | 'perso' | 'tech' | 'journal') {
    if (this.modalOpen === which) return this.close();
    if (which === 'map') { this.close(); this.cb.openMap(); return; }
    ({ inv: () => this.openInventory(), craft: () => this.openCraft(), build: () => this.openBuild(), npcs: () => this.cb.openNpcs(), perso: () => this.openPerso(), tech: () => this.openTech(), journal: () => this.openJournal() })[which]();
  }
  /** Troc avec un marchand : on compose son offre et sa demande, l'échange se fait si la valeur suffit. */
  openTrade(n: Npc, sellRate: number, onDone: (gave: number, got: number) => void) {
    this.modalOpen = 'trade';
    const s = this.getState(), stock = n.trader!.stock, give: Partial<Record<ItemId, number>> = {}, get: Partial<Record<ItemId, number>> = {}, m = $('modal');
    const sum = (o: Partial<Record<ItemId, number>>, k: number) => Object.entries(o).reduce((a, [id, q]) => a + VALUE[id as ItemId] * (q || 0) * k, 0);
    const render = () => {
      const offer = Math.floor(sum(give, sellRate)), ask = sum(get, 1), ok = (offer > 0 || ask > 0) && offer >= ask;
      m.innerHTML = `<div class="title">Troc · ${n.name} <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
        <p class="muted" style="margin:0 0 6px">Le marchand reprend tes objets à ${Math.round(sellRate * 100)} % de leur valeur (mieux avec la compétence Commandement).</p>
        <div class="trade"><div><div class="muted">Ton sac</div><div id="tGive"></div></div><div><div class="muted">Marchand</div><div id="tGet"></div></div></div>
        <div style="display:flex;gap:10px;align-items:center;margin-top:10px;flex-wrap:wrap"><b>Ton offre : ${offer}</b><b>Sa marchandise : ${ask}</b>
        <span class="muted" style="flex:1">${ok ? (offer > ask ? 'Il garde la différence.' : '') : ask > offer ? `Il manque ${Math.ceil(ask - offer)} de valeur.` : ''}</span><button id="tOk" class="main" ${ok ? '' : 'disabled'}>Échanger</button></div>`;
      const col = (box: HTMLElement, inv: Partial<Record<ItemId, number>>, sel: Partial<Record<ItemId, number>>, k: number) => {
        const ids = (Object.keys(inv) as ItemId[]).filter(id => (inv[id] || 0) > 0 && VALUE[id] > 0);
        if (!ids.length) box.innerHTML = '<div class="muted">Rien</div>';
        for (const id of ids) {
          const row = document.createElement('div'); row.className = 'row';
          row.appendChild(itemIcon(id));
          const q = sel[id] || 0;
          row.insertAdjacentHTML('beforeend', `<div class="grow"><b>${ITEMS[id].name}</b> <span class="muted">×${inv[id]} · ${Math.round(VALUE[id] * k * 10) / 10}</span></div>`);
          const bm = document.createElement('button'); bm.textContent = '−'; bm.disabled = q <= 0; bm.onclick = () => { sel[id] = q - 1; if (!sel[id]) delete sel[id]; render(); };
          const lab = document.createElement('b'); lab.textContent = String(q); lab.style.minWidth = '18px'; lab.style.textAlign = 'center';
          const bp = document.createElement('button'); bp.textContent = '+'; bp.disabled = q >= (inv[id] || 0); bp.onclick = () => { sel[id] = q + 1; render(); };
          row.append(bm, lab, bp); box.appendChild(row);
        }
      };
      col($('tGive'), s.inv, give, sellRate); col($('tGet'), stock, get, 1);
      $('mclose').onclick = () => this.close();
      $('tOk').onclick = () => {
        if (!ok) return;
        for (const [id, q] of Object.entries(give) as [ItemId, number][]) { take(s, id, q); stock[id] = (stock[id] || 0) + q; }
        for (const [id, q] of Object.entries(get) as [ItemId, number][]) { stock[id] = (stock[id] || 0) - q; if (!stock[id]) delete stock[id]; add(s, id, q); }
        onDone(offer, ask);
        for (const k of Object.keys(give)) delete give[k as ItemId]; for (const k of Object.keys(get)) delete get[k as ItemId];
        render();
      };
    };
    render();
    m.style.display = 'block';
  }
  /** Journal du camp : les derniers événements, les plus récents en haut. */
  openJournal() {
    this.modalOpen = 'journal';
    const s = this.getState(), m = $('modal'), list = (s.journal || []).slice().reverse();
    m.innerHTML = `<div class="title">Journal <span style="float:right;cursor:pointer" id="mclose">✕</span></div>` +
      (list.length ? list.map(e => { const d = Math.floor(e.t / 1440) + 1, h = Math.floor(e.t % 1440 / 60), mi = Math.floor(e.t % 60);
        return `<div class="row"><span class="muted" style="min-width:92px">Jour ${d} · ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}</span><div class="grow">${e.msg}</div></div>`; }).join('')
        : '<p class="muted">Rien de notable pour l\'instant. Les événements du camp (arrivées, départs, raids, marchands, constructions) s\'inscrivent ici.</p>');
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
    this.addTabs();
  }
  openMore() {
    this.modalOpen = 'more';
    const m = $('modal');
    m.innerHTML = '<div class="title">Menu <span style="float:right;cursor:pointer" id="mclose">✕</span></div><div class="grid2"></div>';
    const g = m.querySelector('.grid2')!;
    for (const [lbl, fn] of [['Personnage', () => this.group('perso')], ['Camp', () => this.group('camp')],
      ['Carte', () => { this.close(); this.cb.openMap(); }], ['Options et sauvegarde', () => this.openMenu()]] as [string, () => void][]) {
      const b = document.createElement('button'); b.textContent = lbl; b.onclick = fn; g.appendChild(b);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  close() { this.modalOpen = ''; $('modal').style.display = 'none'; $('modal').style.width = ''; }

  update(s: GameState, place: string) {
    const st = s.stats, vals = [st.health, st.hunger, st.thirst, st.energy];
    vals.forEach((v, i) => { const r = $(`r${i}`); (r.querySelector('i') as HTMLElement).style.width = `${Math.round(v)}%`; r.querySelector('b')!.textContent = String(Math.round(v)); r.classList.toggle('low', v < 25); });
    const eff: string[] = [];
    if (st.sick > 0) eff.push('Malade'); if (st.hunger < 15) eff.push('Affamée'); if (st.thirst < 15) eff.push('Assoiffée'); if (st.energy < 15) eff.push('Épuisée');
    $('effects').textContent = eff.join(' · ');
    const c = clock(s);
    $('clk').textContent = c.label.replace('  ·  ', ' · '); $('phase').textContent = SEASONS[season(s)] + ' · ' + phase(s) + (raining(s) ? ' · pluie' : snowing(s) ? ' · neige' : '') + (fog(s) > 0.3 ? ' · brouillard' : '') + (s.speed === 0 ? ' · PAUSE' : s.speed > 1 ? ` · ×${s.speed}` : '');
    const wkey = (raining(s) || snowing(s) ? 'r' : 's') + (phase(s) === 'Nuit' ? 'n' : 'd');
    if (wkey !== this.lastWx) { this.lastWx = wkey; this.drawWeather(wkey); }
    document.querySelectorAll<HTMLButtonElement>('#speed button').forEach(b => b.classList.toggle('on', Number(b.dataset.sp) === s.speed));
    $('place').textContent = place;
    const w = weight(s);
    $('weight').innerHTML = `Sac ${w.toFixed(1).replace('.', ',')} / ${capacity(s)} kg${w > capacity(s) ? ' · <span style="color:var(--red)">surchargée</span>' : ''}`;
    // barre rapide : consommables possédés
    const quick = (Object.keys(s.inv) as ItemId[]).filter(id => ITEMS[id].use).slice(0, 6);
    const sig = quick.map(id => id + s.inv[id]).join('|');
    if (sig !== this.lastHotbar) {
      this.lastHotbar = sig;
      const hb = $('hotbar');
      hb.querySelectorAll('.slot').forEach(e => e.remove());
      quick.forEach((id, i) => {
        const b = document.createElement('button'); b.className = 'slot'; b.title = `${ITEMS[id].use!.verb} : ${ITEMS[id].name}`;
        b.appendChild(icon(id)); b.dataset.item = id;
        b.insertAdjacentHTML('beforeend', `<span class="k">${i + 1}</span><span class="n">${s.inv[id]}</span>`);
        hb.appendChild(b);
      });
      if (!quick.length) hb.insertAdjacentHTML('beforeend', '<div class="slot muted" style="width:auto;padding:0 10px">Rien à consommer</div>');
    }
    const isig = JSON.stringify(s.inv) + (s.prog?.wear || '');
    if (this.modalOpen === 'inv' && isig !== this.lastInvSig) this.renderInventory();
  }
  private lastInvSig = '';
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
    this.lastInvSig = JSON.stringify(s.inv) + (s.prog?.wear || '');
    const ids = Object.keys(s.inv) as ItemId[];
    m.innerHTML = `<div class="title">Sac · ${weight(s).toFixed(1).replace('.', ',')} / ${capacity(s)} kg <span style="float:right;cursor:pointer" id="mclose">✕</span></div>` +
      (prog(s).wear ? `<div class="row"><div class="grow">Porté : <b>${ITEMS[prog(s).wear!].name}</b> <span class="muted">· ${ITEMS[prog(s).wear!].desc}</span></div><button id="unwear">Retirer</button></div>` : '') +
      (ids.length ? '' : '<div class="muted">Le sac est vide.</div>');
    for (const id of ids) {
      const d = ITEMS[id], row = document.createElement('div'); row.className = 'row';
      row.appendChild(icon(id));
      row.insertAdjacentHTML('beforeend', `<div class="grow"><b>${d.name}</b> × ${s.inv[id]}<div class="muted" style="font-size:.85em">${d.desc} · ${d.weight.toString().replace('.', ',')} kg</div></div>`);
      if (d.use) { const b = document.createElement('button'); b.textContent = d.use.verb; b.onclick = () => this.cb.useItem(id); row.appendChild(b); }
      if (d.wear) { const b = document.createElement('button'); b.textContent = 'Porter'; b.onclick = () => { this.cb.wear(id); this.renderInventory(); }; row.appendChild(b); }
      const dr = document.createElement('button'); dr.textContent = 'Jeter'; dr.onclick = () => this.cb.dropItem(id); row.appendChild(dr);
      m.appendChild(row);
    }
    $('mclose').onclick = () => this.close();
    const uw = document.getElementById('unwear'); if (uw) uw.onclick = () => { this.cb.wear(null); this.renderInventory(); };
    this.addTabs();
  }
  openCraft() {
    this.modalOpen = 'craft';
    const s = this.getState(), m = $('modal');
    m.innerHTML = '<div class="title">Fabriquer <span style="float:right;cursor:pointer" id="mclose">✕</span></div>';
    const known = (t?: string) => !t || prog(s).techs.includes(t);
    for (const r of [...RECIPES].sort((a, b) => Number(!known(a.tech)) - Number(!known(b.tech)))) {
      const row = document.createElement('div'); row.className = 'row';
      if (!known(r.tech)) row.style.opacity = '.5';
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
    this.addTabs();
  }
  openMenu() {
    this.modalOpen = 'menu';
    const s = this.getState(), m = $('modal');
    m.innerHTML = `<div class="title">Menu <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <p class="muted">Version ${__APP_VERSION__} · mises à jour automatiques.<br>Partie : graine ${s.seed} · ${clock(s).label}. La partie est sauvegardée automatiquement sur cet appareil.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button id="mSave">Sauvegarder maintenant</button><button id="mExp">Exporter la sauvegarde</button>
        <button id="mImp">Importer une sauvegarde</button><button id="mNew">Nouvelle partie</button><button id="mFs">Plein écran</button></div>
      <p class="muted" style="font-size:.85em;margin-top:12px">Commandes PC : clic pour se déplacer (ou ZQSD / WASD / flèches, ou clic maintenu), F fouiller / interagir, E récolter, R dormir. Fenêtre Personnage : I sac, C fabriquer, K compétences. Fenêtre Camp : B construire, T recherche, P survivants. M carte, Espace pause, 1-6 objets rapides, Échap fermer.<br>
      Téléphone : toucher pour aller quelque part, ou garder le doigt appuyé pour marcher dans sa direction ; boutons d'action à droite.</p>`;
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
    const known = (t?: string) => !t || prog(s).techs.includes(t);
    for (const d of Object.values(STRUCTS).filter(d => !d.hidden).sort((a, b) => Number(!known(a.tech)) - Number(!known(b.tech)))) {
      const row = document.createElement('div'); row.className = 'row';
      if (!known(d.tech)) row.style.opacity = '.5';
      const req = Object.entries(d.cost).map(([id, n]) => `<span class="req ${has(s, id as ItemId, n!) ? 'ok' : 'no'}">${ITEMS[id as ItemId].name} ×${n}</span>`).join(' · ');
      const chk = this.cb.canBuild(d.type);
      row.innerHTML = `<div class="grow"><b>${d.name}</b> <span class="muted">· chantier ${d.minutes} min</span><div style="font-size:.85em">${req}</div><div class="muted" style="font-size:.85em">${chk.ok ? d.desc : chk.why}</div></div>`;
      const b = document.createElement('button'); b.textContent = 'Placer'; b.disabled = !chk.ok;
      b.onclick = () => { this.close(); this.cb.build(d.type); };
      row.appendChild(b); m.appendChild(row);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
    this.addTabs();
  }
  /** Personnage : compétences (par la pratique), talents (choix d'évolution), équipement. */
  openPerso() {
    this.modalOpen = 'perso';
    const s = this.getState(), p = prog(s), m = $('modal');
    m.style.width = 'min(640px, 96vw)';
    const skills = SKILL_KEYS.map(k => {
      const l = level(s, k), x = p.xp[k], a = xpFor(l), b = xpFor(l + 1), pct = l >= MAX_LVL ? 100 : Math.round((x - a) / (b - a) * 100);
      return `<div class="skill" title="${SKILLS[k].desc}"><span><b>${SKILLS[k].name}</b> <span class="muted">niv. ${l}</span></span><div class="bar"><i style="--c:var(--amber);width:${pct}%"></i></div><span class="muted" style="font-size:.8em">${SKILLS[k].desc}</span></div>`;
    }).join('');
    m.innerHTML = `<div class="title">${s.name} · Personnage <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <div class="muted" style="font-size:.85em;margin-bottom:6px">Les compétences progressent en pratiquant. Chaque niveau donne 1 point de talent : choisis ta spécialisation.</div>
      <div class="skills">${skills}</div>
      <div class="title" style="margin-top:10px">Talents · <span style="color:var(--ink)">${p.points} point${p.points > 1 ? 's' : ''} à dépenser</span></div>
      <div class="perks" id="perks"></div>
      <div class="title" style="margin-top:10px">Équipement</div>
      <div>${p.wear ? `Porté : <b>${ITEMS[p.wear].name}</b> · ${ITEMS[p.wear].desc}` : '<span class="muted">Rien. Les vêtements et armures se fabriquent après la recherche « Tannerie », puis se portent depuis le sac.</span>'}</div>`;
    const box = $('perks');
    for (const br of BRANCHES) {
      const col = document.createElement('div'); col.className = 'pcol';
      col.innerHTML = `<div class="pbr">${br}</div>`;
      for (const pk of PERKS.filter(q => q.branch === br).sort((a, b) => a.tier - b.tier)) {
        const owned = p.perks.includes(pk.id), chk = canLearn(s, pk);
        const b = document.createElement('button');
        b.className = 'perk' + (owned ? ' owned' : chk.ok ? ' ready' : '');
        b.innerHTML = `<b>${pk.name}</b><span>${pk.desc}</span><em>${owned ? 'Acquis' : `${pk.cost} pt${pk.cost > 1 ? 's' : ''}`}</em>`;
        b.title = chk.why || pk.desc;
        b.onclick = () => { if (chk.ok) { this.cb.learn(pk); this.openPerso(); } else this.toast(chk.why || ''); };
        col.appendChild(b);
      }
      box.appendChild(col);
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
    this.addTabs();
  }
  /** Recherche : technologies à débloquer avec les points gagnés en étudiant des documents à l'établi. */
  openTech() {
    this.modalOpen = 'tech';
    const s = this.getState(), p = prog(s), m = $('modal');
    m.style.width = 'min(640px, 96vw)';
    m.innerHTML = `<div class="title">Recherche · <span style="color:var(--ink)">${p.rp} point${p.rp > 1 ? 's' : ''}</span> <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <div class="muted" style="font-size:.85em;margin-bottom:6px">Trouve des <b>documents</b> en fouillant (écoles, hôpitaux, bases militaires, églises, usines…), puis étudie-les à un <b>établi</b> (onglet Construire) : chacun rapporte des points. Choisis ensuite ce que ta colonie apprend.</div>
      <div id="techs"></div>`;
    const box = $('techs');
    for (const br of TECH_BRANCHES) {
      const list = TECHS.filter(t => t.branch === br && t.cost > 0);
      if (!list.length) continue;
      box.insertAdjacentHTML('beforeend', `<div class="pbr" style="margin-top:8px">${br}</div>`);
      for (const t of list) {
        const owned = p.techs.includes(t.id), chk = canResearch(s, t);
        const row = document.createElement('div'); row.className = 'row';
        if (!owned && !chk.ok && chk.why?.startsWith('Il faut')) row.style.opacity = '.55';
        row.innerHTML = `<div class="grow"><b>${t.name}</b> ${owned ? '<span style="color:var(--green)">· connu</span>' : `<span class="muted">· ${t.cost} points</span>`}<div class="muted" style="font-size:.85em">${t.desc}${!owned && chk.why ? ` <span class="warn">${chk.why}</span>` : ''}</div></div>`;
        if (!owned) { const b = document.createElement('button'); b.textContent = 'Découvrir'; b.disabled = !chk.ok; b.className = chk.ok ? 'main' : ''; b.onclick = () => { this.cb.research(t); this.openTech(); }; row.appendChild(b); }
        box.appendChild(row);
      }
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
    this.addTabs();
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
    m.innerHTML = `<div class="title">${structName(st)} <span style="float:right;cursor:pointer" id="mclose">✕</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div><div class="muted">Sac · ${weight(s).toFixed(1).replace('.', ',')} / ${capacity(s)} kg</div><div id="cSac"></div></div><div><div class="muted">Rangement</div><div id="cBox"></div></div></div>`;
    $('cSac').appendChild(list(s.inv, true)); $('cBox').appendChild(list(st.store, false));
    $('mclose').onclick = () => this.close();
  }
  private npcPortrait(n: Npc) { const c = charBitmap(CHAR.down.slice(0, 14), npcPal(n.pal)); c.className = 'npcp'; return c; }
  private npcBars(n: Npc) {
    return [['Faim', n.hunger, '#c48c46'], ['Soif', n.thirst, '#4682b0'], ['Moral', n.morale, '#8ab060'], ['Loyauté', n.loyalty, '#b08ac0']]
      .map(([l, v, c]) => `<div class="stat"><span>${l}</span><div class="bar"><i style="--c:${c};width:${Math.round(v as number)}%"></i></div></div>`).join('');
  }
  openTalk(n: Npc, resident: boolean, info: { chance: number; canAsk: boolean; why?: string; food: boolean; followers: number }) {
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
    if (n.trader) {
      mk('Commercer', () => this.cb.trade(n), true);
      btns.insertAdjacentHTML('beforeend', '<div class="muted" style="width:100%;font-size:.85em">Marchand ambulant : il troque nourriture, munitions, outils… contre ce que tu portes.</div>');
    } else if (!resident) {
      mk(`Proposer de rejoindre le camp (${Math.round(info.chance * 100)} %)`, () => this.cb.npcAction(n, 'recruit'), true, !info.canAsk);
      mk('Donner à manger', () => this.cb.npcAction(n, 'gift'), false, !info.food);
      if (info.why) btns.insertAdjacentHTML('beforeend', `<div class="muted" style="width:100%;font-size:.85em">${info.why}</div>`);
    } else {
      const sel = document.createElement('select');
      sel.innerHTML = (Object.keys(JOBS) as Job[]).map(j => `<option value="${j}" ${j === n.job ? 'selected' : ''}>${JOBS[j].name}</option>`).join('');
      sel.onchange = () => this.cb.npcAction(n, 'job', sel.value as Job);
      const lab = document.createElement('label'); lab.textContent = 'Tâche : '; lab.appendChild(sel); btns.appendChild(lab);
      mk('Donner à manger', () => this.cb.npcAction(n, 'gift'), false, !info.food);
      if (n.follow) mk('Renvoyer au camp', () => this.cb.npcAction(n, 'unfollow'));
      else mk(`Emmener avec moi (${info.followers}/3)`, () => this.cb.npcAction(n, 'follow'), true, info.followers >= 3 || (n.hp ?? 100) < 40);
      mk('Renvoyer du camp', () => { if (confirm(`Renvoyer ${n.name} ?`)) this.cb.npcAction(n, 'dismiss'); });
    }
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();
  }
  openNpcList(list: Npc[], onTalk: (n: Npc) => void) {
    this.modalOpen = 'npcs';
    const m = $('modal');
    const sts = this.getState().structures, beds = sts.reduce((t, x) => t + bedsOf(x), 0), broken = sts.filter(x => x.type === 'logis' && !x.built).length;
    m.innerHTML = `<div class="title">Survivants du camp · ${list.length} <span style="float:right;cursor:pointer" id="mclose">✕</span></div>` +
      `<p class="muted" style="margin:0 0 6px">Lits : ${list.filter(n => n.home).length} occupés sur ${beds} (abris, maisons construites, bâtiments occupés et réparés)${broken ? ` · ${broken} bâtiment(s) occupé(s) à réparer avant d'y loger quelqu'un` : ''}</p>` +
      (list.length ? '' : '<p class="muted">Personne pour l\'instant. Les survivants se cachent dans les maisons ou errent dans la nature : approche-toi et parle-leur. Il leur faut des lits (abri, maison, bâtiment occupé) et de quoi manger.</p>');
    for (const n of list) {
      const row = document.createElement('div'); row.className = 'row';
      row.appendChild(this.npcPortrait(n));
      row.insertAdjacentHTML('beforeend', `<div class="grow"><b>${n.name}</b> <span class="muted">· ${n.follow ? 'Compagnon' : JOBS[n.job].name} · ${n.traits.map(t => TRAITS[t].name).join(', ')}</span> <span class="muted" style="font-size:.85em">· ${(() => { const h = this.getState().structures.find(x => x.id === n.home); return h ? `lit : ${structName(h)}` : '<span style="color:var(--red)">sans lit</span>'; })()}</span><div style="max-width:320px">${this.npcBars(n)}</div></div>`);
      const sel = document.createElement('select');
      sel.innerHTML = (Object.keys(JOBS) as Job[]).map(j => `<option value="${j}" ${j === n.job ? 'selected' : ''}>${JOBS[j].name}</option>`).join('');
      sel.onchange = () => this.cb.npcAction(n, 'job', sel.value as Job);
      row.appendChild(sel);
      m.appendChild(row);
    }
    m.insertAdjacentHTML('beforeend', '<p class="muted" style="font-size:.85em">Les résidents mangent et boivent dans les rangements (coffres, granges, entrepôts, maisons), travaillent de 7 h à 19 h et y déposent leur récolte. Chacun reçoit un lit dans un logement et y rentre dormir la nuit. Sans lit ni nourriture, leur moral baisse et ils finissent par partir.</p>');
    m.style.display = 'block';
    $('mclose').onclick = () => this.close();  this.addTabs();
  }
  showDeath(s: GameState) {
    this.modalOpen = 'dead';
    const m = $('modal');
    m.innerHTML = `<div class="title">Mira est morte</div><p>Elle a survécu ${clock(s).day} jour(s).</p><button class="main" id="mNew2">Nouvelle partie</button>`;
    m.style.display = 'block';
    $('mNew2').onclick = () => this.cb.menu('new');
  }
}
