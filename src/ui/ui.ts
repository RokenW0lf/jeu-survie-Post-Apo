/**
 * Interface en HTML par-dessus le jeu : réserves, grand projet, dock (outils, catégories, bâtiments),
 * barres contextuelles, fiches, savoir du clan, production.
 * Règle d'or : ne jamais recréer un bouton sous le doigt (les mises à jour se font sur place).
 */
import { aqueducSiteSprite, axleSprite, canalSprite, bigSprite, buildingSprite, cathedraleSprite, observatoireSprite, gareSprite, raffgeanteSprite, teslaSprite, coeurSprite, arbreSprite, calculateurSprite, arcologieSprite, ascenseurSprite, terraSiteSprite, groundRgb, dysonSprite, forgetempsSprite, nouveaufeuSprite, porteSprite, modernSprite, pipeSprite, railSprite, terraSprite, itemIcon, pathSprite, personSprite, shapeSprite } from '../game/art';
import {
  BUILD_ORDER, BUILDINGS, BuildingId, CAMP_LEVELS, canReplace, CATEGORIES, Category, Cost, HERO, ITEM_ORDER, ITEMS, ItemId,
    ageOfRank, AGE_NAMES, NODES, digK, HARD_NAMES, footprint, SUBCATS, PLACES, PlaceId, PROJECTS, rankLabel, rankOpen, RESERVE_CAP, LIQUIDS, TECH, TECH_PARENT, TECHS, TechId,
} from '../game/data';
import { GameScene } from '../game/GameScene';
import { muted, setMuted, sfx } from '../game/sfx';
import { CHALLENGES } from '../game/challenges';
import type { OrbitHost } from './host';
import { openWorlds } from './worlds';
import { FloraEvent, GRACE, Nest, NEST_HP, NEST_NAME } from '../game/flora';
import { LTech, treeOf } from '../game/localtech';
import { openLocalTech } from './localtech';
import { CHAPTERS, MAX_CH, OUVRAGE } from '../game/ouvrages';
import { conduitSprite, ouvrageSprite } from '../game/art18';
import { barrelSprite } from '../game/art16';
import type { Cosmos } from '../game/cosmos';
import { PERIL_WARN, perilDur, perilLv, PERILS, WORLDS } from '../game/worlds';
import { openDyson } from './dyson';
import { openGalaxy } from './galaxy';
import { openTime } from './time';
import { openUniverses } from './universe';
import { curKey, MY, registry } from '../game/universe';
import { RINGS } from '../game/dyson';
import { RUNES, RUNE_IDS, RUNE_MANA, RuneId, SPELLS } from '../game/arcane';
import { musicOn, setMusic } from '../game/music';
import { nightOn, setNight } from '../game/night';
import { lifeOn, setLife } from '../game/life';
import { AGE_INTRO, AGE_RANKS, BRANCHES, HIDDEN_BY, NodeId, LOCOS, Recipe, WAGON_CAP } from '../game/data';
import { OFFLINE_RATE, Rule, Building, Dir, haulOf, floors, outputsOf, STATION_CAP, hasAll, Sim } from '../game/sim';
import { BIOMES, BIOME_ORDER, BiomeId, H as MH, NODE_IDS, W as MW } from '../game/world';

const $ = (id: string) => document.getElementById(id)!;
const fmt = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace('.', ',')} M` : n >= 10000 ? `${(n / 1000).toFixed(1).replace('.', ',')} k` : String(Math.floor(n));
const dec = (n: number) => n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace('.', ',');
/** Coût : « dispo/demandé » façon Mindustry ; `short` (barre du bas, place comptée) : seulement le demandé, rouge s'il manque. */
const costHtml = (c: Cost, stock: Cost, short = false) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) =>
  `<span class="cost ${(stock[k] || 0) >= v ? '' : 'miss'}" data-k="${k}" data-v="${v}" title="${ITEMS[k].name} : ${fmt(stock[k] || 0)} au camp, ${fmt(v)} demandés"><i data-ic="${k}"></i>${short ? '' : `<small class="hv">${fmt(stock[k] || 0)}</small>/`}${fmt(v)}</span>`).join('');
const fillIcons = (root: HTMLElement) => root.querySelectorAll<HTMLElement>('i[data-ic]').forEach(e => { if (!e.firstChild) e.appendChild(itemIcon(e.dataset.ic as ItemId)); });
/** Met à jour sur place les coûts affichés (rouge s'il en manque). */
const markCosts = (root: HTMLElement, stock: Cost) => root.querySelectorAll<HTMLElement>('.cost[data-k], .hv[data-k]').forEach(c => {
  const have = stock[c.dataset.k as ItemId] || 0, h = c.classList.contains('hv') ? c : c.querySelector<HTMLElement>('.hv');
  if (c.dataset.v) c.classList.toggle('miss', have < +c.dataset.v);
  if (h) { const t = fmt(have); if (h.textContent !== t) h.textContent = t; }
});
export const dur = (s: number) => { s = Math.max(0, Math.ceil(s)); if (s < 60) return `${s} s`; const m = Math.floor(s / 60); if (m < 60) return `${m} min${s % 60 && m < 10 ? ` ${s % 60} s` : ''}`; const h = Math.floor(m / 60); return `${h} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
const setHtml = (el: HTMLElement | null, html: string) => { if (el && el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; fillIcons(el); } };

const DIRS = ['l\'est', 'le sud-est', 'le sud', 'le sud-ouest', 'l\'ouest', 'le nord-ouest', 'le nord', 'le nord-est'];
export class Ui {
  /** La Terre : elle tient le grand projet, le savoir et les panneaux du ciel, où qu'on soit. */
  private home: Sim;
  private sel: Building | null = null;
  private projOpen = window.innerWidth > 900;
  private cat: Category | null = null;
  constructor(private sim: Sim, private scene: GameScene, private menu: (cmd: 'export' | 'import' | 'reset' | 'dev' | 'devinf' | 'undev' | `uni:${string}` | `monde:${string}`) => void, private cosmos: Cosmos) {
    this.home = cosmos.home;
    $('hud').innerHTML = `
      <div id="tl"><div id="mrow"><button class="mb" id="bMenu" title="Menu">≡</button><button class="mb" id="bTech" title="Savoir du clan">✦<span id="techBadge"></span></button><button class="mb" id="bProd" title="Production">▤</button><button class="mb" id="bMap" title="Carte du monde">🗺</button><button class="mb" id="bChal" title="Grands défis">🏆</button><button class="mb" id="bMana" title="Mana et sorts" style="display:none">✨</button><button class="mb" id="bOrb" title="Les autres mondes" style="display:none">🌍</button><button class="mb" id="bMount" title="Monture du chef" style="display:none"></button><button class="mb" id="bStock" title="Réserves du camp">📦<span id="stockBadge"></span></button></div><span class="chip popc" id="popChip" title="Villageois / logements"></span><div id="stock"></div></div>
      <div id="proj"></div>
      <div id="peril"></div>
      <div id="hint"></div>
      <div id="toasts"></div>
      <div id="info"></div>
      <div id="ctx"></div>
      <div id="bpanel"><div class="bsubs"><input id="bfind" placeholder="🔍 Chercher" autocomplete="off"><div id="bsubs"></div></div><div class="bgrid" id="builds"></div><div class="bdesc" id="bdesc"></div></div>
      <div id="bar"><div id="tools"></div><div id="cats"></div></div>
      <div id="modal"></div>`;
    $('bMenu').onclick = () => this.openMenu();
    $('bTech').onclick = () => this.openTech();
    { const f = $('bfind') as HTMLInputElement; f.oninput = () => { this.find = f.value.trim(); this.renderBuilds(); }; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { f.value = ''; this.find = ''; f.blur(); this.renderBuilds(); } }; }
    $('bProd').onclick = () => this.openProd();
    $('bMap').onclick = () => this.openMap();
    $('bMount').onclick = () => {
      const s = this.sim.s, st = this.sim.heroStats(), cur = st.shuttle ? 'navette' : st.dragon ? 'dragon' : st.plane ? 'avion' : st.balloon ? 'ballon' : st.horse ? 'cheval' : 'pied';
      const order = (['pied', 'cheval', 'ballon', 'avion', 'dragon', 'navette'] as const).filter(m => m === 'pied' || (m === 'navette' && st.hasShuttle) || (m === 'dragon' && st.hasDragon) || (m === 'avion' && st.hasPlane) || (m === 'cheval' && st.hasHorse) || (m === 'ballon' && st.hasBalloon));
      s.mount = order[(order.indexOf(cur) + 1) % order.length]; sfx.click();
      this.toast(s.mount === 'pied' ? 'Ton chef va à pied.' : s.mount === 'cheval' ? 'Ton chef monte à cheval.' : s.mount === 'navette' ? 'Ton chef s\'installe aux commandes de sa navette.' : s.mount === 'dragon' ? 'Le dragon déploie ses ailes : ton chef s\'accroche !' : s.mount === 'avion' ? 'Ton chef décolle en avion !' : 'Ton chef s\'envole en ballon : il survole montagnes et eaux.'); this.renderMount();
    };
    // remise : la ligne du train (gare de chargement, gare de déchargement)
    $('info').addEventListener('change', e => {
      const el = e.target as HTMLSelectElement, b = this.sel; if (!b) return;
      if (el.dataset.portal) { this.sim.linkPortal(b, el.value ? +el.value : undefined); sfx.click(); this.renderInfo(true); return; }
      if (!el.dataset.line) return;
      const t = this.sim.remiseTrain(b); if (!t) return;
      const v = el.value ? +el.value : undefined; if (el.dataset.line === 'a') t.a = v; else if (el.dataset.line === 'b') t.b = v; else { const i = +el.dataset.line.slice(1), l = [...(t.via || [])]; if (v === undefined) l.splice(i, 1); else l[i] = v; t.via = l.length ? l : undefined; t.vi = 0; }
      sfx.click(); this.renderInfo(true);
    });
    // boutons des fiches redessinées souvent : trains, modèles d'atelier
    $('info').addEventListener('click', e => {
      const b = this.sel; if (!b) return;
      const el = e.target as HTMLElement, q = (sel: string) => el.closest<HTMLButtonElement>(sel);
      const lo = q('button[data-loco]'), wg = q('button[data-wag]'), ri = q('button[data-ri]'), sto = q('button[data-store]');
      { const sd = q('button[data-sdiff]'); if (sd && this.sim.flora) { this.sim.flora.s.diff = +sd.dataset.sdiff!; sfx.click(); this.renderInfo(true); return; } }
      if (q('button[data-full]')) { const t = this.sim.remiseTrain(b); if (t) { if (t.full) delete t.full; else t.full = true; sfx.click(); this.renderInfo(true); } return; }
      if (lo) { if (this.sim.attachLoco(b, lo.dataset.loco as ItemId)) sfx.place(); else { sfx.deny(); this.toast('On change de locomotive quand le train est dans sa remise'); } this.renderInfo(true); return; }
      if (wg) { if (this.sim.addWagon(b, +wg.dataset.wag!)) sfx.click(); else { sfx.deny(); this.toast(+wg.dataset.wag! > 0 ? 'Plus de wagon au camp, train hors de sa remise, ou la locomotive n\'en tire pas plus' : 'Aucun wagon à rendre (ou le train roule)'); } this.renderInfo(true); return; }
      if (sto) { if (this.sim.storeTrain(b)) { sfx.click(); this.toast('Le train est rangé : sa locomotive et ses wagons retournent au camp.'); } else sfx.deny(); this.renderInfo(true); return; }
      const ru = q('button[data-ru]'), ra = q('button[data-ruall]');
      if (ru) { const r = (ru.dataset.ru || null) as RuneId | null; if (this.sim.setRune(b, r)) { this.sim.s.hints.rune = true; sfx.upgrade(); this.toast(r ? `Rune gravée : ${RUNES[r].desc}` : 'Rune effacée : elle retourne au camp.'); } else { sfx.deny(); this.toast('Aucune rune de cette sorte au camp (Scriptorium).'); } this.renderInfo(true); return; }
      if (q('button[data-dys]')) { this.openSky('dys'); return; }
      if (q('button[data-orb]')) { this.openOrb(); return; }
      const lg = q('button[data-lg]');
      if (lg) {
        const v = lg.dataset.lg!, cur = b.lg || this.defRule(b); let why = '';
        if (v === 'off') this.sim.setRule(b, null); else if (v === 'on') why = this.sim.setRule(b, cur);
        else if (v === 'w') why = this.sim.setRule(b, { ...cur, w: cur.w === '<' ? '>' : '<' }); else if (v[0] === 'p') why = this.sim.setRule(b, { ...cur, p: +v.slice(1) });
        else if (v === 'pick') { this.rulePick = !this.rulePick; } else if (v === 'all' && b.lg) { let n = 0; for (const o of this.sim.s.buildings) if (o !== b && o.type === b.type && (o.res === b.res) && (o.ri ?? 0) === (b.ri ?? 0) && this.sim.canProgram(o)) { why = this.sim.setRule(o, { ...b.lg }); if (why) break; n++; } this.toast(`${n} machine${n > 1 ? 's' : ''} pareille${n > 1 ? 's' : ''} programmée${n > 1 ? 's' : ''}.${why ? ' ' + why : ''}`); why = ''; }
        else if (v[0] === 'i') { why = this.sim.setRule(b, { ...cur, i: v.slice(1) as ItemId }); this.rulePick = false; }
        if (why) { sfx.deny(); this.toast(why); } else { sfx.click(); this.sim.s.hints.rule = true; } this.renderInfo(true); return;
      }
      const dr = q('button[data-dr]');
      if (dr) {
        if (dr.dataset.dr === 'au') { if (b.au) delete b.au; else b.au = true; sfx.click(); this.toast(b.au ? 'Elle fabriquera ce dont le camp manque le plus.' : 'Elle garde le modèle choisi.'); }
        else if (dr.dataset.dr === 'all') { let n = 0, why = ''; for (const o of this.sim.s.buildings) if (o.type === b.type && !o.dr && this.sim.canServe(o) && this.sim.netOf(o)) { why = this.sim.setServed(o, true); if (why) break; n++; } sfx.click(); this.toast(`${n} de plus servie${n > 1 ? 's' : ''} par drones.${why ? ' ' + why : ''}`); }
        else { const why = this.sim.setServed(b, !b.dr); if (why) { sfx.deny(); this.toast(why); } else { sfx.upgrade(); this.sim.s.hints.served = true; } } this.renderInfo(true); return;
      }
      if (ra && b.ru) { const r = b.ru; let n = 0; for (const o of this.sim.s.buildings) if (o.type === b.type && o.ru !== r && this.sim.setRune(o, r)) n++; if (n) sfx.upgrade(); else sfx.deny(); this.toast(n ? `${n} machine${n > 1 ? 's' : ''} gravée${n > 1 ? 's' : ''} de plus.` : 'Plus de rune au camp, ou elles l\'ont déjà toutes.'); this.renderInfo(true); return; }
      const lv = q('button[data-lv]'); if (lv) { b.lv = +lv.dataset.lv!; sfx.click(); this.renderInfo(true); return; }
      if (ri) { if (this.sim.setRecipe(b, +ri.dataset.ri!)) { sfx.click(); this.toast('Nouveau modèle : ce qui attendait pour l\'ancien retourne au camp.'); } this.renderInfo(true); return; }
    });
    $('bChal').onclick = () => this.openChal(); $('bMana').onclick = () => this.openMana(); $('bOrb').onclick = () => this.openSky(); 
    this.home.onChal = id => { const c = CHALLENGES.find(x => x.id === id)!; sfx.stage(); const n = (this.home.s.chal || []).length, mon = BUILD_ORDER.filter(t => BUILDINGS[t].chal === n); if ($('modal').style.display === 'flex') { this.toast(`${c.icon} Grand défi accompli : ${c.name} !`); return; } this.modal(`<h2>${c.icon} Grand défi accompli !</h2><p><b>${c.name}</b> — ${c.desc}</p><p class="unl">Tous tes ateliers vont 2 % plus vite, pour toujours (${n} défi${n > 1 ? 's' : ''} : +${n * 2} %).</p>${mon.map(t => `<p class="unl">Nouveau monument à poser : <b>${BUILDINGS[t].name}</b> (Clan → Embellir).</p>`).join('')}`, [['Continuer', () => {}, true]]); };
    $('bStock').onclick = () => { this.stockOpen = !this.stockOpen; try { localStorage.setItem('ages-stock', this.stockOpen ? '1' : '0'); } catch { /* rien */ } this.renderStock(); };
    this.renderTools(); this.renderCats(); this.renderBuilds(); this.refresh();
    setInterval(() => this.refresh(), 250);
    setInterval(() => this.sample(), 1000);
  }

  // -------------------------------------------------------------------------------------- dock
  private renderTools() {
    const t = $('tools'), m = this.scene.mode.kind;
    if (!t.firstChild) {
      const mk = (id: string, label: string, title: string, fn: () => void) => { const b = document.createElement('button'); b.className = 'tool'; b.id = id; b.innerHTML = label; b.title = title; b.onclick = fn; t.appendChild(b); };
      mk('tHarvest', '<b>✋</b><span>Récolter</span>', 'Toucher une ressource pour la ramasser, un bâtiment pour le voir', () => this.setMode({ kind: 'harvest' }));
      mk('tRotate', '<b>↻</b><span>Tourner</span>', 'Mode Tourner : touche un bâtiment (ou un élément du schéma) pour le faire pivoter', () => { if (this.scene.mode.kind === 'paste') { this.scene.rotateClip(); return; } this.setMode(this.scene.mode.kind === 'rotate' ? { kind: 'harvest' } : { kind: 'rotate' }); });
      mk('tRemove', '<b>✖</b><span>Démolir</span>', 'Sélectionne une zone, puis valide. Tout est rendu.', () => this.setMode(this.scene.mode.kind === 'remove' ? { kind: 'harvest' } : { kind: 'remove' }));
      mk('tCopy', '<b>⧉</b><span>Copier</span>', 'Copier un groupe de bâtiments : glisse sur eux, puis touche où poser la copie', () => this.setMode(this.scene.mode.kind === 'copy' || this.scene.mode.kind === 'paste' ? { kind: 'harvest' } : { kind: 'copy' }));
      mk('tUndo', '<b>↶</b><span>Annuler</span>', 'Annuler la dernière action (Ctrl+Z)', () => { const msg = this.scene.undo(); if (msg) this.toast(msg); this.changed(); });
    }
    for (const [id, k] of [['tHarvest', 'harvest'], ['tRotate', 'rotate'], ['tRemove', 'remove']]) $(id).classList.toggle('on', m === k);
    $('tCopy').classList.toggle('on', m === 'copy' || m === 'paste');
    $('tUndo').classList.toggle('off', !this.scene.undoStack.length);
  }
  private renderCats() {
    const box = $('cats');
    if (!box.firstChild) for (const c of CATEGORIES) {
      const b = document.createElement('button'); b.className = 'cat'; b.dataset.c = c.id; b.title = c.name;
      b.innerHTML = `<b>${c.icon}</b><span>${c.name}</span><i class="new"></i>`;
      b.onclick = () => { this.cat = this.cat === c.id ? null : c.id; sfx.click(); this.renderCats(); this.renderBuilds(); };
      b.querySelector('span')!.textContent = c.name;
      box.appendChild(b);
    }
    box.querySelectorAll<HTMLElement>('.cat').forEach(b => {
      const c = b.dataset.c as Category; if (c === 'defense') { b.style.display = this.sim.s.wid === 'selve' ? '' : 'none'; if (this.sim.s.wid !== 'selve') return; }
      b.classList.toggle('on', this.cat === c);
      const fresh = BUILD_ORDER.some(t => BUILDINGS[t].cat === c && this.sim.unlocked(t) && !this.sim.s.hints['vu:' + t]);
      b.querySelector('.new')!.classList.toggle('show', fresh);
    });
  }
  private buildsSig = '';
  /** Sous-catégorie choisie dans chaque catégorie (retenue pendant la partie). */
  private sub: Partial<Record<Category, string>> = {};
  private hover: BuildingId | null = null;
  private find = '';
  /** Recherche dans toutes les catégories : nom, ce que le bâtiment fabrique ou récolte. */
  private findList(q: string): BuildingId[] {
    const n = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), k = n(q), score = (t: BuildingId) => {
      const d = BUILDINGS[t], outs = (d.recipes || (d.recipe ? [d.recipe] : [])).flatMap(r => outputsOf(r).map(o => ITEMS[o[0]].name)).concat((d.nodes || []).map(x => ITEMS[NODES[x].gives].name));
      return n(d.name).startsWith(k) ? 3 : n(d.name).includes(k) ? 2 : outs.some(o => n(o).includes(k)) ? 1 : 0;
    };
    return BUILD_ORDER.filter(t => this.sim.worldHas(t) && !this.future(t) && BUILDINGS[t].cat && !(BUILDINGS[t].kind === 'site' && this.sim.lockReason(t) === 'Achevé')).map(t => [t, score(t)] as const).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 40);
  }
  /** Une machine plus performante de la même famille est déjà connue. */
  private outdated(t: BuildingId) { const d = BUILDINGS[t]; return BUILD_ORDER.some(o => o !== t && BUILDINGS[o].family === d.family && BUILDINGS[o].tier > d.tier && this.sim.unlocked(o)); }
  /** Bâtiment pas encore de cet âge : on ne le montre pas (le menu reste lisible). */
  private future(t: BuildingId) {
    const d = BUILDINGS[t], s = this.sim.s;
    if (d.tech && ageOfRank(TECH[d.tech].rank) > s.project) return true;
    if (d.kind === 'site') return PROJECTS.findIndex(p => p.stages.some(st => st.site?.building === t)) > s.project;
    return false;
  }
  /** Sous-catégories d'une catégorie, avec les bâtiments déjà de cet âge (« Autres » pour ceux qui ne sont rangés nulle part). */
  private subsOf(c: Category) {
    const shown = (t: BuildingId) => BUILDINGS[t].cat === c && this.sim.worldHas(t) && !this.future(t) && !(BUILDINGS[t].kind === 'site' && this.sim.lockReason(t) === 'Achevé');
    const subs = SUBCATS.filter(x => x.cat === c).map(x => ({ id: x.id, name: x.name, list: x.list.filter(shown) })).filter(x => x.list.length);
    const ranged = new Set(SUBCATS.flatMap(x => x.list)), rest = BUILD_ORDER.filter(t => shown(t) && !ranged.has(t) && !(this.sim.s.wid && BUILDINGS[t].worlds));
    if (rest.length) subs.push({ id: 'autres', name: 'Autres', list: rest });
    // en tête : ce que l'âge en cours apporte (à partir de l'âge du fer, quand les familles se multiplient)
    const pj = this.sim.s.project; if (pj >= 2) { const now = BUILD_ORDER.filter(t => shown(t) && ((BUILDINGS[t].tech && ageOfRank(TECH[BUILDINGS[t].tech!].rank) === pj) || (BUILDINGS[t].kind === 'site' && this.sim.unlocked(t)))); if (now.length && !this.sim.s.wid) subs.unshift({ id: 'age', name: '★ De cet âge', list: now }); }
    if (this.sim.s.wid) { const own = BUILD_ORDER.filter(t => shown(t) && BUILDINGS[t].worlds); if (own.length) subs.unshift({ id: 'ici', name: `★ ${WORLDS[this.sim.s.wid].name}`, list: own }); }
    return subs;
  }
  private renderBuilds() {
    const box = $('builds'), s = this.sim.s, m = this.scene.mode, panel = $('bpanel');
    panel.classList.toggle('open', !!this.cat);
    document.body.classList.toggle('bp', !!this.cat);
    if (!this.cat) { this.buildsSig = ''; return; }
    const subs = this.subsOf(this.cat);
    let cur = subs.find(x => x.id === this.sub[this.cat!]) || subs[0];
    if (this.find) cur = undefined as unknown as typeof cur;
    const base = this.find ? this.findList(this.find) : cur ? cur.list : [], old = new Set(base.filter(t => this.outdated(t))), list = this.find ? base : [...base.filter(t => !old.has(t)), ...base.filter(t => old.has(t))]; // les machines dépassées passent à la fin
    const sig = `${this.cat}|${this.find}|${cur?.id}|${subs.map(x => x.id + x.list.length).join()}|${list.map(t => `${t}${this.sim.unlocked(t) ? 1 : 0}${this.sim.lockReason(t)}`).join(',')}|${m.kind === 'build' ? m.type : ''}`;
    if (sig !== this.buildsSig) {
      this.buildsSig = sig;
      // sous-catégories
      const sb = $('bsubs'); sb.innerHTML = '';
      for (const x of subs) {
        const b = document.createElement('button'); b.className = `bsub ${x.id === cur?.id ? 'on' : ''}`; b.dataset.s = x.id;
        const fresh = x.list.some(t => this.sim.unlocked(t) && !s.hints['vu:' + t]);
        b.innerHTML = `<span>${x.name}</span><em>${x.list.length}</em>${fresh ? '<i class="new show"></i>' : ''}`;
        b.onclick = () => { this.find = ''; ($('bfind') as HTMLInputElement).value = ''; this.sub[this.cat!] = x.id; sfx.click(); this.renderBuilds(); };
        sb.appendChild(b);
      }
      // cartes des bâtiments
      box.innerHTML = '';
      for (const t of list) {
        const d = BUILDINGS[t], unlocked = this.sim.unlocked(t);
        const b = document.createElement('button');
        b.className = `bld ${m.kind === 'build' && m.type === t ? 'on' : ''} ${unlocked ? '' : 'locked'} ${old.has(t) ? 'old' : ''}`;
        b.dataset.t = t;
        const fp = footprint(t, 0), size = fp.w > 1 || fp.h > 1 ? `<span class="bsz">${fp.w}×${fp.h}</span>` : '';
        b.innerHTML = `<div class="bic"></div>${size}<span class="binfo" title="Fiche">ⓘ</span><div class="bn">${d.name}</div><div class="bc">${unlocked ? costHtml(d.cost, s.stock, true) || '<span class="muted">gratuit</span>' : `<span class="muted">🔒 ${this.sim.lockReason(t)}</span>`}</div>${unlocked && !s.hints['vu:' + t] ? '<i class="new show"></i>' : ''}`;
        const small = window.innerHeight < 460, ic = this.spriteOf(t), k = Math.min((small ? 50 : 64) / ic.width, (small ? 36 : 52) / ic.height, 2);
        ic.style.width = `${Math.round(ic.width * k)}px`; ic.style.height = `${Math.round(ic.height * k)}px`;
        b.querySelector('.bic')!.appendChild(ic);
        b.title = d.desc;
        b.onpointerenter = () => { this.hover = t; this.renderDesc(); };
        b.onpointerleave = () => { this.hover = null; this.renderDesc(); };
        b.onclick = (ev: MouseEvent) => {
          if ((ev.target as HTMLElement).classList.contains('binfo')) { this.openSpec(t); return; }
          if (!unlocked) { this.toast(`${d.name} : ${this.sim.lockReason(t).startsWith('Étape') ? `débloqué à l'${this.sim.lockReason(t).toLowerCase()} du grand projet` : `il faut la découverte « ${TECH[d.tech!].name} » (✦ Savoir)`}.`); sfx.deny(); return; }
          s.hints['vu:' + t] = true;
          const on = m.kind === 'build' && m.type === t;
          // sur un petit écran, le menu se replie pour laisser voir la carte ; sur PC il reste ouvert
          if (!on && window.innerHeight < 560) this.cat = null; // la fiche reste visible (carte à gauche)
          this.setMode(on ? { kind: 'harvest' } : { kind: 'build', type: t });
        };
        box.appendChild(b);
      }
      if (!box.firstChild) box.innerHTML = '<span class="muted empty">Rien pour l\'instant</span>';
      fillIcons(box);
      this.renderDesc();
    }
    box.querySelectorAll<HTMLElement>('.bld').forEach(b => { const t = b.dataset.t as BuildingId; b.classList.toggle('cant', this.sim.unlocked(t) && !hasAll(s.stock, BUILDINGS[t].cost)); });
    markCosts(box, s.stock);
  }
  /** Fiche d'un bâtiment en grand (ⓘ, ou la première fois qu'on le choisit sur téléphone). */
  openSpec(t: BuildingId, choosing = false) {
    sfx.click();
    this.modal(this.specHtml(t), choosing ? [['Poser', () => {}, true]] : [['Fermer', () => {}], ...(this.sim.unlocked(t) ? [['Poser', () => { this.sim.s.hints['vu:' + t] = true; if (window.innerHeight < 560) this.cat = null; this.setMode({ kind: 'build', type: t }); }, true] as [string, () => void, boolean]] : [])]);
    fillIcons($('modal'));
  }
  /** Bas du menu : la fiche du bâtiment survolé (ou de celui qu'on pose). */
  private descKey = '';
  private renderDesc() {
    const m = this.scene.mode, t = this.hover || (m.kind === 'build' ? m.type : null), el = $('bdesc');
    const key = `${t}|${t ? this.sim.unlocked(t) : ''}`;
    if (key === this.descKey) { markCosts(el, this.sim.s.stock); return; }
    this.descKey = key;
    if (!t) { el.innerHTML = '<span class="muted">Touche un bâtiment pour voir sa fiche et le poser · ⓘ pour la fiche seule</span>'; return; }
    const d = BUILDINGS[t], unlocked = this.sim.unlocked(t);
    void d; void unlocked;
    el.innerHTML = this.specHtml(t);
    fillIcons(el);
  }
  private sprites = new Map<BuildingId, HTMLCanvasElement>();
  /** Dessin d'un bâtiment pour le dock (fabriqué une fois, recopié ensuite). */
  private spriteOf(t: BuildingId) {
    let c = this.sprites.get(t);
    if (!c) {
      const d = BUILDINGS[t];
      if (d.kind === 'path') { c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(pathSprite(d.look, 's', 0), 8, 18); }
      else if (d.kind === 'rail') { c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(railSprite(17 | 34, 0), 4, 14); }
      else if (d.kind === 'terra') { c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(terraSprite(t === 'remblai'), 8, 12); }
      else if (d.flow) { c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(conduitSprite(d.look, 5, true, 0), 8, 18); }
      else if (d.kind === 'ouvrage') c = ouvrageSprite(t, 5, 0, 0);
      else if (t === 'canal' || t === 'arbre' || t === 'tuyau') { c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(t === 'canal' ? canalSprite(5, true, 0) : t === 'tuyau' ? pipeSprite(5, true, 0) : axleSprite(5, false, 0), 8, 18); }
      else if (t === 'grandaqueduc') c = aqueducSiteSprite(8);
      else if (t === 'cathedrale') c = cathedraleSprite(8);
      else if (t === 'observatoire') c = observatoireSprite(8);
      else if (t === 'gare') c = gareSprite(8);
      else if (t === 'raffgeante') c = raffgeanteSprite(8);
      else if (t === 'tourtesla') c = teslaSprite(8);
      else if (t === 'coeuratome') c = coeurSprite(8);
      else if (t === 'arbremonde') c = arbreSprite(8);
      else if (t === 'calculateur') c = calculateurSprite(8);
      else if (t === 'arcologie') c = arcologieSprite(8);
      else if (t === 'ascenseur') c = ascenseurSprite(8);
      else if (t === 'terraformeur') c = terraSiteSprite(8);
      else if (t === 'dyson') c = dysonSprite(8);
      else if (t === 'porteetoiles') c = porteSprite(8);
      else if (t === 'nouveaufeu') c = nouveaufeuSprite(8);
      else if (t === 'forgetemps') c = forgetempsSprite(8);
      else if (modernSprite(t, 0)) c = modernSprite(t, 0)!;
      else if (d.shape) { const fp = footprint(t, 0); c = shapeSprite(t, fp.cells, fp.w, fp.h, fp.out, 0, 0); }
      else if ((d.size || 1) > 1 && (d.kind === 'machine' || d.kind === 'grenier' || d.kind === 'mill' || d.kind === 'depot' || d.kind === 'boiler' || d.kind === 'station')) c = bigSprite(t, 1);
      else c = buildingSprite(t === 'cercle' ? t : d.family as BuildingId, d.look, 0, 0);
      if (d.gun) { const k = barrelSprite(t); if (k) { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const g = q.getContext('2d')!; g.drawImage(c, 0, 0); g.translate(c.width / 2 - 2, c.height - (t === 'rayonneur' ? 33 : t === 'mortier' ? 24 : 23)); g.rotate(-0.35); g.drawImage(k, -k.width * 0.45, -k.height / 2); c = q; } }
      this.sprites.set(t, c);
    }
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); return o;
  }
  private setMode(m: GameScene['mode']) {
    this.scene.setMode(m); sfx.click();
    document.body.classList.toggle('building', m.kind === 'build');
    this.renderTools(); this.renderCats(); this.renderBuilds(); this.renderCtx(); this.renderInfo(true);
  }

  // -------------------------------------------------------------------------------------- barre contextuelle
  private ctxKey = '';
  private renderCtx() {
    const el = $('ctx'), m = this.scene.mode, n = this.scene.removeCount, plan = this.scene.plan, s = this.sim.s;
    const pc = this.sim.planCost(plan), pcs = JSON.stringify(pc);
    const key = `${m.kind}|${m.kind === 'build' ? m.type : ''}|${n}|${this.scene.dir}|${plan.length}|${pcs}`;
    if (key !== this.ctxKey) {
      this.ctxKey = key;
      const arrows = ['→', '↓', '←', '↑'];
      let html = '';
      if (m.kind === 'build') {
        const k = BUILDINGS[m.type].kind, dirOk = ['extractor', 'machine', 'store', 'unloader', 'bridge', 'reactor', 'portal'].includes(k);
        html = `<span class="cl">${BUILDINGS[m.type].name}</span>${dirOk ? `<button id="cRot">↻ Sortie ${arrows[this.scene.dir]}</button>` : ''}`;
      } else if (m.kind === 'remove') html = n ? `<span class="cl">${n} sélectionné${n > 1 ? 's' : ''}</span><button id="cOk" class="danger">✓ Démolir</button><button id="cKeep">↺ Garder</button><button id="cClr">✕</button>`
        : `<span class="cl">Glisse pour choisir une zone, ou touche un à un</span>`;
      else if (m.kind === 'rotate') html = `<span class="cl">Touche un bâtiment pour le tourner</span>`;
      else if (m.kind === 'copy') html = `<span class="cl">Glisse sur des bâtiments pour les copier</span><button id="cPlans">📐 Mes plans (${this.plans().length})</button>`;
      else if (m.kind === 'paste') html = `<span class="cl">Touche où poser la copie</span><button id="cTurn">↻ Tourner</button><button id="cKeepPlan">💾 Garder</button><button id="cPlans">📐 Plans</button>`;
      else if (m.kind === 'move') html = `<span class="cl">Déplacer : ${BUILDINGS[this.sim.byId.get(m.id)?.type || 'cercle'].name}</span><span class="muted">Touche le nouvel emplacement</span>`;
      if (plan.length) html += `<span class="sep"></span><span class="cl">Schéma : ${plan.length}</span><span class="pcost">${costHtml(pc, s.stock) || '<span class="muted">gratuit</span>'}</span><button id="cBuild" class="main">▶ Construire</button><button id="cPlanClr" title="Effacer le schéma">🗑</button>`;
      else if (m.kind === 'build') html += `<span class="muted">${BUILDINGS[m.type].kind === 'path' ? 'Glisse le doigt pour tracer le schéma' : 'Touche pour placer dans le schéma'}</span>`;
      if (m.kind !== 'harvest' && !(m.kind === 'remove' && n)) html += `<button id="cEnd" title="Fermer l'outil">✕</button>`;
      el.innerHTML = html; el.style.display = html ? 'flex' : 'none'; document.body.classList.toggle('ctx', !!html);
      fillIcons(el);
      const on = (id: string, fn: () => void) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
      on('cRot', () => { this.scene.rotateDir(); sfx.click(); this.renderCtx(); });
      on('cPlans', () => this.openPlans()); on('cKeepPlan', () => this.savePlan()); on('cTurn', () => this.scene.rotateClip());
      on('cEnd', () => this.setMode({ kind: 'harvest' }));
      on('cOk', () => { const k = this.scene.confirmRemove(); this.toast(`${k} élément${k > 1 ? 's' : ''} à démolir : les bâtisseurs s'en occupent, tout sera rendu.`); this.renderCtx(); });
      on('cKeep', () => { this.scene.keepRemove(); this.toast('Gardé : les démolitions prévues sont annulées.'); this.renderCtx(); });
      on('cClr', () => { this.scene.clearRemove(); this.renderCtx(); });
      on('cBuild', () => {
        const r = this.scene.buildPlan();
        if (!r.placed) this.toast(this.sim.s.wid ? 'Il manque des ressources ici : garde le schéma, la Terre t\'envoie ce qu\'il lui faut par la prochaine route.' : 'Rien n\'a pu être lancé : il manque des ressources (ou la place est prise).', 5000);
        else this.toast(r.left ? `${r.placed} chantier${r.placed > 1 ? 's' : ''} lancé${r.placed > 1 ? 's' : ''} ; ${r.left} restent dans le schéma (ressources insuffisantes).` : `${r.placed} chantier${r.placed > 1 ? 's' : ''} lancé${r.placed > 1 ? 's' : ''} : les bâtisseurs arrivent.`);
        this.renderCtx();
      });
      on('cPlanClr', () => { this.scene.clearPlan(); sfx.remove(); this.renderCtx(); });
    }
    markCosts(el, s.stock);
    document.getElementById('cBuild')?.classList.toggle('dim', !hasAll(s.stock, pc));
  }
  // -------------------------------------------------------------------------------------- mes plans (groupes copiés, gardés d'une partie à l'autre)
  private plans(): { name: string; clip: NonNullable<GameScene['clip']> }[] { try { return JSON.parse(localStorage.getItem('ages-plans') || '[]'); } catch { return []; } }
  private putPlans(l: ReturnType<Ui['plans']>) { try { localStorage.setItem('ages-plans', JSON.stringify(l)); return true; } catch { return false; } }
  private savePlan() {
    const c = this.scene.clip; if (!c) return; const main = [...c.items].sort((a, b) => footprint(b.type, 0).cells.length - footprint(a.type, 0).cells.length)[0];
    this.modal(`<h2>Garder ce plan</h2><p>${c.items.length} bâtiment${c.items.length > 1 ? 's' : ''}, ${c.w} × ${c.h} cases. Tu le retrouveras dans « Mes plans », même dans une autre partie.</p><p><input id="planName" maxlength="40" value="${BUILDINGS[main.type].name}"></p>`,
      [['Annuler', () => {}], ['Garder', () => { const n = (($('planName') as HTMLInputElement).value.trim() || 'Plan').replace(/[<>&"]/g, ''), l = this.plans(); l.unshift({ name: n, clip: c }); const ok = this.putPlans(l.slice(0, 60)); this.toast(ok ? `Plan gardé : ${n}` : 'Plus de place sur cet appareil pour garder ce plan.'); this.ctxKey = ''; this.renderCtx(); }, true]]);
    const i = $('planName') as HTMLInputElement; i.onkeydown = e => e.stopPropagation(); i.select();
  }
  /** Petit dessin d'un plan : ses bâtiments vus de haut. */
  private planThumb(c: NonNullable<GameScene['clip']>) {
    const k = Math.min(2, 150 / (c.w * 16 + 16), 84 / (c.h * 16 + 24)), o = document.createElement('canvas'); o.width = Math.ceil((c.w * 16 + 16) * k); o.height = Math.ceil((c.h * 16 + 24) * k); const g = o.getContext('2d')!; g.imageSmoothingEnabled = k < 0.6; g.scale(k, k);
    for (const it of [...c.items].sort((a, b) => a.dy - b.dy)) { if (!BUILDINGS[it.type]) continue; const f = footprint(it.type, it.dir), d = BUILDINGS[it.type]; if (d.kind === 'path') { g.fillStyle = '#a08a60'; g.fillRect(8 + it.dx * 16 + 1, 20 + it.dy * 16 + 1, 14, 14); continue; } const s = this.spriteOf(it.type), w = f.w * 16, h = s.height * w / Math.max(w, s.width * w / (w + 14)); g.drawImage(s, 8 + it.dx * 16 - 6, 20 + (it.dy + f.h) * 16 - Math.min(h, s.height), w + 14, Math.min(h, s.height)); }
    return o;
  }
  private openPlans() {
    const l = this.plans(), m = $('modal'); sfx.click();
    m.innerHTML = `<div class="mbox wide"><h2>📐 Mes plans <span class="x" id="uClose">✕</span></h2><p class="chalp">Copie un groupe de bâtiments (⧉ Copier), puis « Garder ce plan ». Touche un plan pour le poser : il entre dans le schéma, réglages compris.</p>
      <div class="plans">${l.map((p, k) => `<div class="planc" data-k="${k}"><span class="pth"></span><b>${p.name}</b><small class="muted">${p.clip.items.length} bâtiments · ${p.clip.w} × ${p.clip.h}</small><button data-rm="${k}" title="Effacer ce plan">🗑</button></div>`).join('') || '<p class="muted">Aucun plan gardé pour l\'instant.</p>'}</div></div>`;
    m.style.display = 'flex'; $('uClose').onclick = () => this.closeModal(); m.onclick = e => { if (e.target === m) this.closeModal(); };
    m.querySelectorAll<HTMLElement>('.planc').forEach(e => { const p = l[+e.dataset.k!]; e.querySelector('.pth')!.appendChild(this.planThumb(p.clip)); e.onclick = ev => {
      if ((ev.target as HTMLElement).dataset.rm) { l.splice(+e.dataset.k!, 1); this.putPlans(l); this.openPlans(); return; }
      this.closeModal(); this.scene.clip = { ...p.clip, items: p.clip.items.filter(i => BUILDINGS[i.type]) }; this.setMode({ kind: 'paste' }); this.toast(`${p.name} : touche où le poser.`); }; });
  }
  /** Entrer dans un âge, ou achever son grand projet : un grand écran illustré. */
  ageScreen(p: number, done: boolean, btn: () => void) {
    const pr = PROJECTS[p], m = $('modal'), site = pr.stages.find(x => x.site)?.site?.building, own = BUILD_ORDER.filter(t => BUILDINGS[t].tech && ageOfRank(TECH[BUILDINGS[t].tech!].rank) === p && !['path', 'decor', 'rail', 'terra', 'pipe', 'canal', 'axle'].includes(BUILDINGS[t].kind)), show = done && site ? [site] : own.filter((_, i) => i % Math.max(1, Math.floor(own.length / 6)) === 0).slice(0, 6);
    m.onclick = null; m.innerHTML = `<div class="agev a${p}"><div class="agein"><div class="agek">${done ? 'Grand projet achevé' : 'Un nouvel âge commence'}</div><h1>${done ? pr.name : pr.age}</h1><div class="agesp ${done ? 'one' : ''}"></div><p>${done ? pr.done : AGE_INTRO[p] || ''}</p>${done ? '' : `<p class="muted">Grand projet : <b>${pr.name}</b>. ${pr.stages[0].story}</p>`}<button class="main" id="ageGo">${done ? 'Magnifique' : 'En avant'}</button></div></div>`;
    const box = m.querySelector('.agesp')!; for (const t of show) box.appendChild(this.spriteOf(t)); m.style.display = 'flex'; this.modalTick = null;
    $('ageGo').onclick = () => { this.closeModal(); btn(); };
  }
  plan(_n: number) { this.renderCtx(); }
  removeSel(_n: number) { this.renderCtx(); }

  // -------------------------------------------------------------------------------------- rafraîchissement
  refresh() {
    this.renderMount(); this.renderPeril();
    this.renderStock();
    this.renderBuilds(); this.renderCats(); this.renderTools();
    this.renderProject(); this.renderHint(); this.renderInfo(); this.renderCtx();
    const r = this.home.s.research, lo = this.sim.s.wid ? this.sim : null;
    if (lo) setHtml($('techBadge'), lo.s.lr ? `<span class="tb">${Math.floor(lo.localProgress(lo.s.lr) * 100)} %</span>` : treeOf(lo.s.wid!).some(t => lo.canLocal(t.id)) ? '<span class="tb dot"></span>' : ''); else setHtml($('techBadge'), r ? `<span class="tb">${Math.floor(this.home.techProgress(r) * 100)} %</span>` : this.anyResearchable() ? '<span class="tb dot"></span>' : '');
  }
  private anyResearchable() { return TECHS.some(t => this.home.canContribute(t.id)); }
  private renderPop() {
    const s = this.sim.s, p = s.pop, food = this.sim.meals(), eat = p.n * this.sim.eatRate() * 60;
    const starving = food < 1, low = !starving && food < eat * 3;
    setHtml($('popChip'), `<b>👥 ${p.n}/${this.sim.housing()}</b><span class="${starving ? 'bad' : low ? 'warn2' : 'muted'}">${starving ? '⚠ faim' : `🍓 −${dec(eat)}/min`}</span>`);
    $('popChip').classList.toggle('hungry', starving);
  }
  /** Mana : la réserve sur le bouton ✨. */
  private renderMana() {
    { const T = this.skyTabs(); const k = this.home.s.tm?.k || 1; if (T.length) $('bOrb').textContent = T[T.length - 1][1] + (k > 1 ? ` ×${Math.min(k, this.home.tkMax)}` : ''); }
    $('bOrb').style.display = this.skyTabs().length ? '' : 'none';
    const el = $('bMana'), on = this.sim.arcane; el.style.display = on ? '' : 'none'; if (!on) return;
    const m = this.sim.s.mana || 0, fx = Object.keys(this.sim.s.fx || {}).length; setHtml(el, `✨<span class="mv">${fmt(Math.floor(m))}</span>`); el.classList.toggle('low', this.sim.manaK < 1); el.classList.toggle('on', fx > 0);
  }
  /** La station en orbite. */
  private openOrb() { this.openSky('wo'); }
  /** Tout ce qui se passe au-delà du ciel, sous un seul bouton : station, colonies, essaim, galaxie (onglets). */
  private sky = '';
  private skyTabs(): [string, string, string, (h: OrbitHost) => void][] { const s = this.home, T: [string, string, string, (h: OrbitHost) => void, TechId][] = [['wo', '🌍', 'Mondes', openWorlds, 'fusees'], ['dys', '☀', 'Essaim', openDyson, 'canons'], ['gal', '🌌', 'Galaxie', openGalaxy, 'clefs'], ['tm', '⏳', 'Temps', openTime, 'sabliers']]; const R = T.filter(t => s.has(t[4])).map(t => [t[0], t[1], t[2], t[3]] as [string, string, string, (h: OrbitHost) => void]); if (this.uniOpen()) R.push(['uni', '🔥', 'Univers', h => openUniverses(h, this.menu)]); return R; }
  /** Les autres univers : après la Genèse, et partout dès qu'il y en a deux. */
  private uniOpen() { return (this.home.s.project >= 18 && (this.home.projectDone || !!this.home.s.dev)) || registry().list.length > 1; }
  openSky(k?: string) {
    const T = this.skyTabs(); if (!T.length) return; const t = T.find(x => x[0] === (k || this.sky)) || T[T.length - 1]; this.sky = t[0]; sfx.click(); t[3](this.orbHost());
    const h2 = $('modal').querySelector('h2'); if (!h2 || T.length < 2) return; const n = h2.firstChild; if (n?.nodeType === 3) n.remove();
    const sp = document.createElement('span'); sp.className = 'sky'; sp.innerHTML = T.map(x => `<button data-sky="${x[0]}" class="${x === t ? 'on' : ''}" title="${x[2]}">${x[1]}${x === t ? ` ${x[2]}` : ''}</button>`).join(''); h2.prepend(sp);
    sp.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => this.openSky(b.dataset.sky));
  }
  private orbHost() { return { sim: this.home, cosmos: this.cosmos, travel: p => this.menu(`monde:${p}`), toast: t => this.toast(t), close: () => this.closeModal(), icons: el => fillIcons(el), fmt, tick: fn => { this.modalTick = fn; const iv = setInterval(() => { if (this.modalTick !== fn) { clearInterval(iv); return; } fn(); }, 400); } } as OrbitHost; }
  /** Le mana de la vallée et les sorts du chef. */
  private openMana() {
    const m = $('modal'), sim = this.sim; sfx.click();
    m.innerHTML = `<div class="mbox wide"><h2>✨ Mana et sorts <span class="x" id="uClose">✕</span></h2><p id="mFlow"></p><div class="chals">${SPELLS.map(sp => { const ok = sim.has(sp.tech); return `<button class="chal spell ${ok ? '' : 'lock'}" data-sp="${sp.id}"><span class="ci">${sp.icon}</span><b>${sp.name}</b><span class="muted">${sp.desc}</span><span class="sc">${ok ? `✨ ${sp.mana}` : `🔒 ${TECH[sp.tech].name}`}</span></button>`; }).join('')}</div></div>`;
    m.style.display = 'flex'; $('uClose').onclick = () => this.closeModal(); m.onclick = e => { if (e.target === m) this.closeModal(); };
    const tick = () => {
      const s = sim.s, net = sim.manaIn - sim.manaOut;
      setHtml($('mFlow'), `<b>${fmt(Math.floor(s.mana || 0))}</b> / ${fmt(sim.manaCap())} de mana · harpes +${dec(sim.manaIn)}/s · machines et runes −${dec(sim.manaOut)}/s ${sim.manaK < 1 ? '<span class="warn">Plus de mana : tout ce qui en boit ralentit. Pose des harpes.</span>' : net < 0 && s.mana ? `<span class="warn2">vide dans ${dur(s.mana / -net)}</span>` : ''}`);
      m.querySelectorAll<HTMLElement>('[data-sp]').forEach(e => { const sp = SPELLS.find(x => x.id === e.dataset.sp)!, left = s.fx?.[sp.id]; e.classList.toggle('done', !!left); e.classList.toggle('dim', sim.has(sp.tech) && (s.mana || 0) < sp.mana && !s.devInf); if (sim.has(sp.tech)) { const t = left ? `agit encore ${Math.ceil(left)} s` : `✨ ${sp.mana}`, sc = e.querySelector('.sc')!; if (sc.textContent !== t) sc.textContent = t; } });
    };
    m.querySelectorAll<HTMLButtonElement>('[data-sp]').forEach(e => e.onclick = () => { const id = e.dataset.sp as typeof SPELLS[number]['id'], sp = SPELLS.find(x => x.id === id)!, why = sim.cast(id); if (why) { sfx.deny(); this.toast(why); return; } sfx.stage(); this.closeModal(); this.scene.castFx(id); this.toast(`${sp.icon} ${sp.name}`); this.changed(); });
    this.modalTick = tick; tick(); const iv = setInterval(() => { if (this.modalTick !== tick) { clearInterval(iv); return; } tick(); }, 300);
  }
  /** Règle proposée d'emblée : s'arrêter quand le camp a déjà la moitié de sa place de ce qu'elle donne. */
  private rulePick = false;
  private defRule(b: Building): Rule { const d = BUILDINGS[b.type], i = d.kind === 'extractor' ? b.res : d.kind === 'machine' ? this.sim.rec(b).output : d.kind === 'unloader' ? b.f : undefined; return d.kind === 'unloader' ? { i: i || 'bois', w: '>', p: 25 } : { i: i || 'charbon', w: i ? '<' : '>', p: i ? 50 : 10 }; }
  /** Programme et drones d'un bâtiment. */
  private logicHtml(b: Building) {
    const sim = this.sim; let h = ''; const s = sim.s, low = sim.calcK < 1 ? `<p class="warn tiny">Le calcul manque (${fmt(Math.floor(sim.calcIn))} pour ${sim.calcOut} demandés) : les drones ralentissent${sim.calcK < 0.5 ? ' et les programmes dorment' : ''}.</p>` : '';
    if (sim.canServe(b)) { const near = !!sim.netOf(b); h += near || b.dr ? `<div class="filt"><button data-dr="1" class="${b.dr ? 'on' : ''}">🛸 Servie par drones${b.dr ? ' ✓' : ''}</button>${b.dr && BUILDINGS[b.type].recipes && sim.has('autochoix') ? `<button data-dr="au" class="${b.au ? 'on' : ''}">🧠 Choix automatique${b.au ? ' ✓' : ''}</button>` : ''}${b.dr ? '<button data-dr="all">→ toutes les pareilles</button>' : ''}</div>${b.dr && !near ? '<p class="warn tiny">Hors de portée des ruches.</p>' : ''}` : ''; }
    if (sim.canProgram(b)) {
      const r = b.lg;
      h += r ? `<div class="filt rule"><span class="muted">Travaille si le camp a</span><button data-lg="w" class="on">${r.w === '<' ? 'moins de' : 'plus de'}</button>${[10, 25, 50, 75, 90].map(p => `<button data-lg="p${p}" class="${r.p === p ? 'on' : ''}">${p} %</button>`).join('')}<span class="muted">de</span><button data-lg="pick" class="on"><i data-ic="${r.i}"></i> ▾</button><button data-lg="all">→ toutes les pareilles</button><button data-lg="off">✕</button></div>${this.rulePick ? `<div class="filt">${ITEM_ORDER.filter(k => (s.made[k] || 0) > 0 || (s.stock[k] || 0) > 0).map(k => `<button data-lg="i${k}" title="${ITEMS[k].name}"><i data-ic="${k}"></i></button>`).join('')}</div>` : ''}<p class="muted tiny">${ITEMS[r.i].name} au camp : ${Math.floor((s.stock[r.i] || 0) / sim.cap() * 100)} % de la place. ${b.off ? '<b class="warn2">En veille</b> : elle ne consomme presque rien.' : 'Elle travaille.'}</p>`
        : `<div class="filt"><button data-lg="on">⟨⟩ Programmer</button><span class="muted tiny">1 🖥 · ${Math.max(0, sim.calcFree())} libre${sim.calcFree() > 1 ? 's' : ''}</span></div>`;
    }
    return h + (h ? low : '');
  }
  /** Runes : ce qu'une machine porte, et ce qu'on peut y graver. */
  private runeHtml(b: Building) {
    if (!this.sim.has('runes')) return ''; const st = this.sim.s.stock, fp = footprint(b.type, 0).cells.length;
    const opts = RUNE_IDS.filter(r => b.ru === r || this.sim.canRune(b, r)); if (!opts.length) return '';
    return `<div class="filt runes"><span class="muted">Rune</span>${opts.map(r => `<button data-ru="${b.ru === r ? '' : r}" class="${b.ru === r ? 'on' : ''} ${b.ru === r || (st[RUNES[r].item] || 0) >= 1 ? '' : 'dim'}" title="${RUNES[r].desc}"><i data-ic="${RUNES[r].item}"></i> ${RUNES[r].name}<small> ${b.ru === r ? '✕' : fmt(st[RUNES[r].item] || 0)}</small></button>`).join('')}${b.ru ? '<button data-ruall="1">→ toutes les pareilles</button>' : ''}</div>${b.ru ? `<p class="unl tiny">${RUNES[b.ru].desc} (✨ ${(RUNE_MANA * fp).toFixed(2).replace('.', ',')} par seconde${this.sim.manaK < 1 ? ' — <b class="warn">le mana manque</b>' : ''})</p>` : ''}`;
  }
  private stockOpen = (() => { try { return localStorage.getItem('ages-stock') === '1'; } catch { return false; } })();
  private renderStock() {
    this.renderPop(); this.renderMana();
    const s = this.sim.s, st = $('stock'), cap = this.sim.cap();
    const shown = ITEM_ORDER.filter(k => (s.stock[k] || 0) > 0 || (s.produced[k] || 0) > 0 || (s.made[k] || 0) > 0);
    // pastille sur le bouton : une réserve pleine
    const full = shown.some(k => (s.stock[k] || 0) >= cap);
    setHtml($('stockBadge'), full ? '<span class="tb dot red"></span>' : '');
    $('bStock').classList.toggle('on', this.stockOpen);
    st.classList.toggle('open', this.stockOpen);
    if (!this.stockOpen) return;
    const sig = shown.join();
    if (st.dataset.k !== sig) {
      st.dataset.k = sig;
      st.innerHTML = (shown.map(k => `<span class="chip" data-k="${k}" title="${ITEMS[k].name}"><i data-ic="${k}"></i><span class="nm">${ITEMS[k].name}</span><b></b><em><u></u></em></span>`).join('') || '<span class="muted">Réserves vides : touche les ressources pour récolter</span>') + `<div class="capl muted">Place par ressource : ${fmt(cap)}</div>`;
      fillIcons(st);
    }
    const cl = st.querySelector('.capl'); if (cl) { const t = `Place par ressource : ${fmt(cap)}`; if (cl.textContent !== t) cl.textContent = t; }
    st.querySelectorAll<HTMLElement>('.chip[data-k]').forEach(c => {
      const v = s.stock[c.dataset.k as ItemId] || 0, f = Math.min(1, v / cap), txt = fmt(v);
      const b = c.querySelector('b')!; if (b.textContent !== txt) b.textContent = txt;
      (c.querySelector('u') as HTMLElement).style.width = `${f * 100}%`;
      c.classList.toggle('full', v >= cap);
    });
  }
  changed() { this.refresh(); }
  private projSig = '';
  /** Sur un autre monde : son grand ouvrage, à la place du grand projet de la Terre. */
  private renderOuvrage() {
    const el = $('proj'), sim = this.sim, w = sim.s.wid!, c = sim.chapter(), o = sim.ouvrage(), t = OUVRAGE[w], lv = sim.olv, sig = `o${w}|${lv}|${this.projOpen}|${!!o}`;
    if (sig !== this.projSig) {
      this.projSig = sig; const dots = Array.from({ length: MAX_CH }, (_, i) => `<i class="${i < lv ? 'd' : i === lv ? 'c' : ''}"></i>`).join('');
      el.innerHTML = `<div class="ph" id="pHead"><span class="age">${WORLDS[w].name} · grand ouvrage</span><b>${BUILDINGS[t].name}</b><span class="dots">${dots}</span><span class="tog">${this.projOpen ? '▾' : '▸'}</span></div>${this.projOpen ? `<div class="pb">${c ? `<div class="stt">${c.name}</div>${(Object.entries(c.need) as [ItemId, number][]).map(([k, v]) => `<div class="req" data-k="${k}" data-v="${v}"><i data-ic="${k}"></i><div class="bar"><div></div><span></span></div><span class="muted have"></span></div>`).join('')}${o ? '<button id="pSee">Voir l\'ouvrage</button><p class="muted tiny">Il se remplit par des sentiers (Sortie du camp). La Terre envoie d\'elle-même ce qui ne se trouve pas ici, si elle en a.</p>' : '<button id="pPlace" class="main">Poser l\'ouvrage</button>'}<div class="unl">Donnera : ${c.gift}</div>` : `<p class="story">${CHAPTERS[w][MAX_CH - 1].story}</p>`}</div>` : `<div class="pmini">${c ? c.name : 'Achevé'}</div>`}`;
      $('pHead').onclick = () => { this.projOpen = !this.projOpen; this.projSig = ''; this.renderProject(); };
      const pp = document.getElementById('pPlace'); if (pp) pp.onclick = () => { this.cat = 'clan'; this.setMode({ kind: 'build', type: t }); this.toast('Choisis un endroit dégagé (5 × 5 cases).'); }; const ps = document.getElementById('pSee'); if (ps && o) ps.onclick = () => this.scene.centerOn(o.x + 2, o.y + 2); fillIcons(el);
    }
    el.querySelectorAll<HTMLElement>('.req[data-k]').forEach(r => { const k = r.dataset.k as ItemId, v = +r.dataset.v!, got = sim.s.ouv?.got[k] || 0, have = Math.floor(sim.s.stock[k] || 0); r.onclick = () => this.openItem(k); (r.querySelector('.bar > div') as HTMLElement).style.width = `${Math.min(100, got / v * 100)}%`; const tx = `${fmt(got)} / ${fmt(v)}`, sp = r.querySelector('.bar span')!; if (sp.textContent !== tx) sp.textContent = tx; const h = got < v && have ? fmt(have) : '', hv = r.querySelector('.have')!; if (hv.textContent !== h) hv.textContent = h; });
  }
  private renderProject() {
    if (this.sim.s.wid) { this.renderOuvrage(); return; }
    const s = this.home.s, p = PROJECTS[s.project], el = $('proj');
    if (!p) { el.innerHTML = ''; return; }
    const done = this.home.projectDone, st = p.stages[s.stage];
    const siteB = st?.site ? s.buildings.find(b => b.type === st.site!.building) : undefined;
    const sig = `${s.project}|${s.stage}|${this.projOpen}|${!!siteB}`;
    if (sig !== this.projSig) {
      this.projSig = sig;
      let body = '';
      const reqs = (c: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) => `<div class="req" data-k="${k}" data-v="${v}"><i data-ic="${k}"></i><div class="bar"><div></div><span></span></div><span class="muted have"></span></div>`).join('');
      if (done) body = `<p>${p.done}</p>${this.home.canNextAge() ? `<button id="pAge" class="main">Entrer dans : ${PROJECTS[s.project + 1].age}</button>` : '<button id="pUni" class="main">🔥 Allumer un autre univers</button><p class="muted">C\'était le dernier âge. Cette vallée reste ouverte aussi longtemps que tu veux.</p>'}`;
      else if (st.deliver) body = `<p class="story">${st.story}</p>${reqs(st.deliver)}<button id="pDeliver" class="main">Livrer depuis le camp</button>`;
      else if (st.site) body = `<p class="story">${st.story}</p>${reqs(st.site.need)}${siteB ? '<button id="pSee">Voir le chantier</button>' : '<button id="pPlace" class="main">Poser le chantier</button>'}`;
      const dots = p.stages.map((_, i) => `<i class="${i < s.stage || done ? 'd' : i === s.stage ? 'c' : ''}"></i>`).join('');
      el.innerHTML = `<div class="ph" id="pHead"><span class="age">${p.age} · grand projet</span><b>${p.name}</b><span class="dots">${dots}</span><span class="tog">${this.projOpen ? '▾' : '▸'}</span></div>
        ${this.projOpen ? `<div class="pb">${done ? '' : `<div class="stt">${st.title}</div>`}${body}${done ? '' : `<div class="muted tiny" id="pEta"></div><div class="unl">Débloque : ${st.unlocks}</div>`}</div>` : (done ? '' : `<div class="pmini">${st.title}</div>`)}`;
      $('pHead').onclick = () => { this.projOpen = !this.projOpen; this.projSig = ''; this.renderProject(); };
      const btn = document.getElementById('pDeliver');
      if (btn) btn.onclick = () => {
        const before = s.stage, got = this.home.deliver();
        const n = Object.values(got).reduce((a, b) => a + (b || 0), 0);
        if (s.stage > before) return; // l'étape suivante est annoncée par onStage
        if (n) { sfx.deliver(); this.toast(`Livré : ${(Object.entries(got) as [ItemId, number][]).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(', ')}`); } else { sfx.deny(); this.toast('Rien à livrer : le camp n\'a pas encore ce qu\'il faut.'); }
        this.refresh();
      };
      const pu = document.getElementById('pUni'); if (pu) pu.onclick = () => this.openSky('uni');
      const pa = document.getElementById('pAge'); if (pa) pa.onclick = () => { if (this.home.nextAge()) { this.projSig = ''; this.changed(); } };
      const pp = document.getElementById('pPlace'); if (pp) pp.onclick = () => { if (this.sim !== this.home) { this.toast('Le grand projet se bâtit sur Terre : ouvre 🌍 pour y retourner.'); return; } this.cat = 'clan'; this.setMode({ kind: 'build', type: st.site!.building }); this.toast('Choisis un endroit dégagé près du camp (3 × 3 cases).'); };
      const ps = document.getElementById('pSee'); if (ps && siteB) ps.onclick = () => this.sim !== this.home ? this.toast('Le chantier est sur Terre : ouvre 🌍 pour y retourner.') : this.scene.centerOn(siteB.x + 1, siteB.y + 1);
      fillIcons(el);
    }
    el.querySelectorAll<HTMLElement>('.req[data-k]').forEach(r => { r.onclick = () => this.openItem(r.dataset.k as ItemId); r.title = `${ITEMS[r.dataset.k as ItemId].name} : d'où ça vient, à quoi ça sert`; });
    const eta = document.getElementById('pEta');
    if (eta && st && this.projOpen && this.sim === this.home && Date.now() - this.etaAt > 2000) {
      this.etaAt = Date.now(); const need = st.deliver || st.site!.need, rt = this.rates(); let worst = 0, who: ItemId | null = null, none: ItemId | null = null;
      for (const [k, v] of Object.entries(need) as [ItemId, number][]) { const miss = v - (s.delivered[k] || 0) - (st.deliver ? s.stock[k] || 0 : 0); if (miss <= 0) continue; const per = st.deliver ? rt[k][2] : this.siteRate(k); if (per < 0.05) { none ||= k; continue; } const t = miss / per * 60; if (t > worst) { worst = t; who = k; } }
      const txt = none ? `Rien n'arrive encore : ${ITEMS[none].name.toLowerCase()}` : who ? `À ce rythme : encore ${dur(worst)} (le plus long : ${ITEMS[who].name.toLowerCase()})` : st.deliver ? 'Tout est prêt : livre !' : '';
      if (eta.textContent !== txt) eta.textContent = txt;
    }
    // valeurs qui bougent
    el.querySelectorAll<HTMLElement>('.req').forEach(r => {
      const k = r.dataset.k as ItemId, v = +r.dataset.v!, got = s.delivered[k] || 0, have = Math.floor(s.stock[k] || 0);
      (r.querySelector('.bar > div') as HTMLElement).style.width = `${Math.min(100, got / v * 100)}%`;
      const t = `${fmt(got)} / ${fmt(v)}`, sp = r.querySelector('.bar span')!; if (sp.textContent !== t) sp.textContent = t;
      const h = st?.deliver && have && got < v ? '+' + fmt(have) : '', hv = r.querySelector('.have')!; if (hv.textContent !== h) hv.textContent = h;
    });
  }
  private etaAt = 0; private siteHist: { t: number; d: Cost }[] = [];
  /** Ce qui arrive au chantier, par minute (sur la dernière minute). */
  private siteRate(k: ItemId) { const a = this.siteHist[0], b = this.siteHist[this.siteHist.length - 1]; return a && b.t > a.t ? Math.max(0, ((b.d[k] || 0) - (a.d[k] || 0)) / (b.t - a.t) * 60) : 0; }
  /** Conseils sur les autres mondes : l'essentiel de chaque règle, au bon moment. */
  /** L'alerte du péril, en haut de l'écran : combien de temps il reste pour se préparer, puis pour tenir. */
  /** Selve : ce que la forêt pense de nous. */
  private renderSelve() {
    const el = $('peril'), F = this.sim.flora!; if (F.calm) { el.style.display = 'none'; return; } const s = F.s, n = s.foes.filter(f => !f.gd).length, hot = s.nests.filter(q => q.a > 4).length, rest = Math.max(0, GRACE - s.t);
    el.style.display = 'block'; el.className = n ? 'now selve' : 'selve'; setHtml(el, `<b>${n ? `⚠ ${n} bête${n > 1 ? 's' : ''} sur la carte` : rest > 0 ? `🌲 La forêt t'observe encore ${Math.ceil(rest / 60)} min` : hot ? `🌲 ${hot} nid${hot > 1 ? 's sentent' : ' sent'} tes spores` : '🌲 La forêt est calme'}</b><span class="tiny">colère ${Math.round(s.evo * 100)} % · spores ${dec(F.emitted)} / s · ${s.felled} nid${s.felled > 1 ? 's' : ''} abattu${s.felled > 1 ? 's' : ''}${s.heroCd > 0 ? ' · tes canons refroidissent' : ''}</span>`);
  }
  private renderPeril() {
    if (this.sim.flora) { this.renderSelve(); return; }
    const s = this.sim.s, el = $('peril'), p = s.peril; if (!s.wid || !p || (p.on <= 0 && !p.warned)) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    const d = PERILS[s.wid], on = p.on > 0, left = on ? p.on : p.t, tot = on ? perilDur(p.n) : PERIL_WARN; el.style.display = 'block'; el.className = on ? 'now' : '';
    setHtml(el, `<b>${on ? '⚠' : '⏳'} ${on ? d.now : d.soon}</b><span class="tiny">force ${perilLv(p.n)} / 5 · ${on ? 'encore' : 'dans'} ${Math.ceil(left)} s</span><div class="pbar"><i style="width:${Math.max(0, Math.min(100, left / tot * 100)).toFixed(1)}%"></i></div><span class="tiny">${d.how}</span>`);
  }
  private selveHint(on: (t: BuildingId) => boolean): string {
    const F = this.sim.flora!, s = this.sim.s; if (F.calm) return '';
    if (!on('sentinelle')) return 'La forêt te laisse dix minutes. Pose deux Sentinelles (🛡 Défense), et relie-les à une Sortie du camp réglée sur l\'acier : ce sont leurs munitions.';
    const dry = s.buildings.find(b => BUILDINGS[b.type].gun?.ammo && b.job?.k !== 'build' && b.why === 'need'); if (dry) return `${BUILDINGS[dry.type].name} sans munitions : relie-la à une Sortie du camp (${Object.keys(BUILDINGS[dry.type].gun!.ammo!).map(k => ITEMS[k as ItemId].name.toLowerCase()).join(', ')}).`;
    const br = s.buildings.filter(b => b.br).length; if (br) return `${br} bâtiment${br > 1 ? 's' : ''} hors service : tes villageois réparent dès qu'il n'y a plus de bête à 9 cases. Un Atelier de réparation va bien plus vite.`;
    if (F.s.felled === 0 && !F.s.tgt && this.sim.knows('s_frelons') && on('frelonniere')) return 'Tes frelons sont prêts : touche un nid (sur la carte ou au sol), puis « Envoyer les frelons ».';
    if (F.s.felled >= 3 && !F.motherDead) { const m = F.mother()!, c = this.sim.camp; return `La mère des nids garde le Cœur de Selve, vers ${DIRS[((Math.round(Math.atan2(m.y - c.y, m.x - c.x) / (Math.PI / 4)) % 8) + 8) % 8]}, à ${Math.round(Math.hypot(m.x - c.x, m.y - c.y) / 10) * 10} cases. Quand elle tombera, tout s'arrêtera.`; }
    return '';
  }
  private worldHint(): string {
    const s = this.sim.s, w = s.wid!, on = (t: BuildingId) => s.buildings.some(b => b.type === t), bad = s.buildings.find(b => { const k = BUILDINGS[b.type].kind; return (k === 'machine' || k === 'extractor') && b.job?.k !== 'build' && this.sim.env(b).k < 0.1; }), pain = this.sim.meals();
    if (pain < 1) return 'Le clan a faim ici ! Ouvre 🌍 et fais venir du pain ou des baies par la route de la Terre.';
    if (this.scene.plan.length && !hasAll(s.stock, this.sim.planCost(this.scene.plan))) return 'Il manque de quoi bâtir ce schéma : la Terre l\'envoie par la prochaine route (🌍). Laisse-le en place.';
    if (bad) return `${BUILDINGS[bad.type].name} : ${this.sim.env(bad).why}`;
    if (w === 'selve') { const h = this.selveHint(on); if (h) return h; }
    if (s.lt!.length >= 4 && !this.sim.ouvrage()) return `Ce monde a son grand ouvrage : ${BUILDINGS[OUVRAGE[w]].name} (en haut à droite). Cinq chapitres, et chacun change la règle d'ici.`;
    if (!s.lt!.length && !s.lr && s.buildings.length > 3) return `Ce monde a son propre savoir : ouvre ✦ et choisis une première découverte. Elle se paie avec ce qu'on trouve ici (${ITEMS[WORLDS[w].gives[0]].name.toLowerCase()}).`;
    if (w === 'orbite' && !on('plateforme') && !(s.dug || []).length) return 'Tu flottes ! Pose des Plateformes (👣 Transport → ★ La Station) pour agrandir la station et rejoindre les astéroïdes : ils sont pleins de métal.';
    if (!s.buildings.some(b => BUILDINGS[b.type].kind === 'gen')) return w === 'cendre' ? 'Commence par un Puits de magma, contre la lave : il donnera tout le courant qu\'il faut.' : w === 'foudre' ? 'Commence par un Paratonnerre : il protège, et il donne le courant.' : w === 'verdance' ? 'Du courant d\'abord : un Arbre-pile, ou une Grande voilure.' : 'Du courant d\'abord : une Grande voilure, et des poteaux.';
    if (w === 'givre' && !on('foyerg')) return 'Tout gèle à 12 cases de l\'avant-poste : pose un Foyer de glace près des gisements, et nourris-le de glace lourde (deutérium).';
    if (w === 'cendre' && !on('bouclier')) return 'Le bel iridium est au bord de la lave. Sous un Bouclier thermique, les foreuses n\'y fondent plus : elles vont deux fois plus vite.';
    if (w === 'verdance' && !on('jardinerie')) return 'Les lianes montent déjà sur les murs : pose une Jardinerie à 9 cases de tes machines.';
    if (this.sim.has('apesanteur') && !on('foreuse') && !on('excavatrice')) return 'Pose une Foreuse de monde sur un gisement, et relie-la à l\'avant-poste. Ce qu\'elle donne part vers la Terre par la route.';
    if (s.peril && s.peril.n >= 1 && !this.sim.tamed) { const q = this.sim.w.places.find(p => PLACES[p.id].source), c = this.sim.camp; if (q && !s.found.includes(q.id)) return `${PERILS[w].name} a une source, vers ${DIRS[((Math.round(Math.atan2(q.y - c.y, q.x - c.x) / (Math.PI / 4)) % 8) + 8) % 8]}, à ${Math.round(Math.hypot(q.x - c.x, q.y - c.y) / 10) * 10} cases. Trouve-la : on peut y mettre fin pour toujours.`; if (q) return `${PLACES[q.id].name} : apporte sur place ce qui est demandé, par des sentiers (touche-la pour voir). ${PERILS[w].name} s\'arrêtera pour toujours.`; }
    if (!s.found.length && s.buildings.length > 6) return 'Quelque chose d\'ancien attend sur ce monde, au-delà du brouillard. Déplace la vue : ton chef volera jusque-là.';
    return '';
  }
  private twoTimer = 0;
  private renderHint() {
    const s = this.sim.s, fam = (b: Building, t: BuildingId) => BUILDINGS[b.type].family === BUILDINGS[t].family, has = (t: BuildingId) => s.buildings.some(b => fam(b, t) && !(b.job?.k === 'build' && !b.job.to)), placed = (t: BuildingId) => s.buildings.some(b => fam(b, t));
    const m = this.scene.mode;
    let h = '';
    if (s.wid) { h = this.worldHint(); const el = $('hint'); if (el.textContent !== h) el.textContent = h; el.style.display = h ? 'block' : 'none'; return; }
    if (m.kind === 'build' && !s.hints.twoFingers) h = 'Tu dessines un schéma : rien n\'est construit avant « ▶ Construire ». Déplace la carte avec DEUX doigts (ou clic droit).';
    else if (this.scene.plan.length && !s.hints.planned) h = 'Quand le schéma te plaît, touche « ▶ Construire » : les bâtisseurs partent du camp.';
    else if (this.sim.meals() < 1 && s.buildings.length > 4) h = 'Le village a faim ! Les villageois mangent des baies (ou du pain, à partir des empires) : pose un Abri de cueilleur sur des buissons et relie-le au camp.';
    else if (s.pop.n >= this.sim.housing() && !placed('hutte') && s.buildings.length > 6) h = 'Le village est plein : construis une Hutte d\'habitation (⛺ Clan) pour que le clan grandisse (plus de villageois = plus de bâtisseurs).';
    else if (!placed('bucheron') && (s.stock.bois || 0) < 6) h = 'Touche les arbres pour ramasser du bois (il en faut 6 pour une hutte de bûcheron).';
    else if (!placed('bucheron')) h = 'Ouvre 🪓 Récolte en bas, choisis la Hutte de bûcheron, place-la à la lisière d\'un bois, puis touche « ▶ Construire ».';
    else if (!has('bucheron')) h = 'Un bâtisseur part du camp construire la hutte…';
    else if (!s.hints.hub) h = 'Relie la hutte au camp : 👣 Transport → Sentier, puis glisse le doigt de la hutte jusqu\'au camp. La flèche de la hutte doit donner sur le sentier (outil Tourner).';
    else if (!placed('carriere')) h = 'Il faut de la pierre : pose une Carrière SUR un gisement de pierres (taches grises au sol). Les gisements riches (★★★) sont plus loin.';
    else if (!s.tech.length && !s.research) h = 'Ouvre ✦ (en haut à gauche) : le savoir du clan. Chaque découverte débloque une machine ; elle se paie en ressources, et le surplus du camp peut y aller tout seul.';
    else if (!s.hints.heroMoved) h = 'Ton chef (cape de fourrure) suit la vue : déplace la carte vers le brouillard pour qu\'il aille le découvrir.';
    else if (s.stage === 0 && this.sim.stageDef?.deliver) h = 'Quand le camp a assez de bois et de pierre, livre-les au grand projet (en haut à droite).';
    else if (s.stage >= 1 && !placed('taille') && this.sim.has('silex')) h = 'Les outils : un Atelier de taille (⚒ Ateliers) reçoit du silex ET du bois par des sentiers, et renvoie des outils.';
    else if (s.stage >= 1 && placed('taille') && !placed('porte') && (s.stock.silex || 0) >= 10) h = 'Pour fabriquer avec ce qui est en stock : pose une Sortie du camp (👣 Transport) collée au camp, choisis la ressource, et relie-la à l\'atelier.';
    else if (s.project >= 1 && !placed('mine') && this.sim.has('mines')) h = 'Âge du bronze : pose une Mine (🪓 Récolte) au pied d\'une montagne, près des veines vertes (cuivre) ou grises (étain).';
    else if (s.project >= 1 && !this.sim.has('mines') && !s.research) h = 'Âge du bronze : ouvre ✦ Savoir et découvre « Creuser la montagne » pour creuser le cuivre et l\'étain.';
    else if (s.project >= 4 && !s.tech.includes('prospection') && !s.dev && !s.research) h = 'Moyen Âge : la HOUILLE (charbon de terre) est cachée dans les montagnes. Ouvre ✦ Savoir → 🪓 Récolte et découvre « Les prospecteurs » pour la faire apparaître (veines noires), puis creuse-la avec une Mine à galeries.';
    else if (s.project >= 2 && !s.tech.includes('galeries') && placed('mine') && !placed('mine2') && !s.research) h = 'Le fer est dur : une simple Mine le creuse au compte-gouttes. Pose une Mine étayée par-dessus (ou mieux, une Mine à galeries).';
    else if (s.buildings.some(b => BUILDINGS[b.type].kind === 'reactor' && b.scram)) h = 'Un réacteur s\'est coupé : trop chaud. Touche-le et baisse sa puissance, ou colle-lui des tours de refroidissement arrosées.';
    else if (s.project === 10 && !this.sim.arcane && !s.dev && !s.research) h = 'Âge des arcanes : ouvre ✦ Savoir → 🪓 Récolte et découvre « Les lignes telluriques » : des lignes de lumière apparaîtront au sol.';
    else if (this.sim.arcane && !placed('harpe') && !s.dev) h = 'Suis les lignes de lumière au sol : pose une Harpe tellurique (💧 Eau, force → Mana) dessus. Là où deux lignes se croisent, elle donne bien plus.';
    else if (this.sim.has('runes') && !s.hints.rune && RUNE_IDS.some(r => (s.stock[RUNES[r].item] || 0) >= 1)) h = 'Tu as des runes ! Touche n\'importe quel atelier ou récolteur et grave-lui une rune : hâte, abondance ou sobriété.';
    else if (this.sim.has('sabliers') && (s.stock.instant || 0) >= 20 && !s.tm?.saved && !s.dev) h = 'Tu as des instants : ouvre ⏳ et choisis une vitesse. Toute la vallée la suivra, tant qu\'il en reste.';
    else if (this.sim.has('clefs') && !Object.keys(s.gal?.open || {}).length && (s.stock.cle || 0) >= 1 && !s.dev) h = 'Tu as une clé stellaire : ouvre 🌌, touche un système voisin du Foyer, et ouvre ton premier trou de ver.';
    else if (this.sim.has('canons') && !placed('canonvoile') && !s.dev) h = 'Pose un Canon à voiles (👣 Transport → Orbite) et nourris-le de voiles solaires, puis ouvre ☀ pour choisir leur orbite.';
    else if (this.sim.has('cendre') && !s.worlds?.cendre && (s.stock.cargo || 0) >= 1 && !s.dev) h = 'Tu as un cargo : ouvre 🌍 et pose un avant-poste sur Cendre. C\'est un monde entier, avec sa règle : lis-la avant de bâtir.';
    else if (this.sim.has('fusees') && !placed('pasdetir') && !s.dev) h = 'Pose un Pas de tir (👣 Transport → Orbite) : c\'est lui qui ouvre la route de l\'orbite.';
    else if (this.sim.has('fusees') && !s.worlds?.orbite && !s.dev) h = 'Ton pas de tir est prêt : ouvre 🌍 et fonde la Station. Tu pourras y aller, et y bâtir.';
    else if (this.sim.has('ossature') && !s.hints.floor && (s.stock.nanotube || 0) >= 100 && !s.dev) h = 'La ville peut monter : touche un atelier, une maison ou une salle des serveurs, puis « ＋ Un étage ». Il fera deux fois plus, sur les mêmes cases.';
    else if (this.sim.has('logique') && !placed('serveur') && !s.dev) h = 'Pose une Salle des serveurs (💧 Eau, force → Calcul), avec du courant et de l\'eau : elle donne du calcul 🖥, qu\'il faut pour programmer.';
    else if (this.sim.has('logique') && !s.hints.rule && this.sim.calcFree() >= 1 && !s.dev) h = 'Programme une machine : touche-la, puis « ⟨⟩ Programmer ». Elle s\'arrêtera seule quand le camp aura assez de ce qu\'elle donne.';
    else if (this.sim.has('drones') && placed('ruche') && !s.hints.served && !s.dev) h = 'Ta ruche est prête : touche une machine de sa zone, puis « 🛸 Servie par drones ». Plus besoin de sentiers.';
    else if (s.project === 9 && !s.tech.includes('radio') && !s.dev && !s.research) h = 'Âge de l\'atome : ouvre ✦ Savoir → 🪓 Récolte et découvre « La radioactivité » pour voir les veines d\'uranium (elles luisent en vert), puis creuse-les avec une Mine électrique.';
    else if (s.project === 9 && this.sim.has('fission') && !placed('reacteur') && !s.dev) h = 'Pose un Réacteur nucléaire à plus de 10 cases des maisons, colle-lui des Tours de refroidissement, donne de l\'eau à tous, amène-lui des barres de combustible, et relie sa flèche à une Casemate à déchets.';
    else if (s.project >= 8 && this.sim.has('electricite') && !placed('centrale') && !s.dev) h = 'Électricité : pose une Centrale thermique (💧 Eau, force → Électricité), donne-lui de l\'eau et du charbon (ou de l\'essence), puis des Poteaux : ils se relient tout seuls et branchent ce qui est à moins de 3 cases.';
    else if (s.project >= 7 && !s.tech.includes('geologues') && !s.dev && !s.research) h = 'Âge du pétrole : le PÉTROLE est caché sous terre. Ouvre ✦ Savoir → 🪓 Récolte et découvre « Les géologues » pour voir les nappes (mares noires irisées), puis pose un Derrick dessus.';
    else if (s.project >= 7 && s.buildings.some(b => b.type === 'raffinerie' && b.why === 'full' && (b.stall || 0) > 5)) h = 'Ta raffinerie est bloquée : un de ses trois produits n\'est pas écoulé. Mets un Trieur à la sortie, et trouve un usage à chacun (le Craqueur change le bitume ou le naphte en essence, la Citerne garde les surplus).';
    else if (s.project >= 6 && this.sim.has('chaudieres') && !placed('chaudiere')) h = 'Âge de la vapeur : pose une Chaudière (💧 Eau, force → Vapeur) contre un canal, nourris-la de charbon par un sentier, puis relie-la aux machines par des Tuyaux.';
    else if (s.project >= 6 && this.sim.has('trains') && (!placed('garemarch') || !placed('remise'))) h = 'Chemin de fer : pose deux Gares de marchandises et une Remise à trains, relie-les par une Voie ferrée (en diagonale si tu veux ; sur l\'eau, un Remblai d\'abord ; dans la montagne, une Percée). Touche la remise : attelle une locomotive et des wagons (faits à l\'Atelier ferroviaire), puis choisis la gare où le train charge et celle où il décharge.';
    else if (s.project >= 6 && !this.sim.has('chaudieres') && !s.research) h = 'Âge de la vapeur : ouvre ✦ Savoir et découvre « Les chaudières » (⚒ Ateliers).';
    else if (this.sim.stageDef?.site && !placed(this.sim.stageDef.site.building)) h = `Grand chantier : pose ${BUILDINGS[this.sim.stageDef.site.building].name} (⛺ Clan), puis amène-lui les matériaux par des sentiers.`;
    const el = $('hint'); if (el.textContent !== h) el.textContent = h; el.style.display = h ? 'block' : 'none';
    if (s.buildings.length > 3 && s.units.some(u => u.ph !== 'idle')) s.hints.planned = true;
    if (Math.hypot(s.hero.x - this.sim.camp.x - 1.5, s.hero.y - this.sim.camp.y - 3.5) > 12) s.hints.heroMoved = true;
    if (m.kind === 'build' && !s.hints.twoFingers && !this.twoTimer) this.twoTimer = setTimeout(() => { s.hints.twoFingers = true; }, 6000);
  }

  /** Ce que la règle du monde fait à ce bâtiment. */
  private hpHtml(b: Building) { const F = this.sim.flora; if (!F) return ''; const h = Math.ceil(F.hpOf(b)), m = F.maxHp(b); return `<p class="${b.br ? 'warn' : 'muted'}">${b.br ? 'Hors service, on le répare. ' : ''}Solidité ${fmt(h)} / ${fmt(m)}</p>`; }
  private boostHtml(b: Building) { const k = this.sim.boostK(b); return k > 1.01 ? `<p class="unl">🔔 + ${Math.round((k - 1) * 100)} % de cadence</p>` : ''; }
  private envHtml(b: Building) { const k = BUILDINGS[b.type].kind; if (!this.sim.s.wid || (k !== 'machine' && k !== 'extractor') || b.job?.k === 'build') return ''; const e = this.sim.env(b); return e.why ? `<p class="${e.k < 0.35 ? 'warn' : 'warn2'}">${e.why}</p>` : Math.abs(e.k - 1) > 0.04 ? `<p class="${e.k > 1 ? 'unl' : 'warn2'}">Ce monde : vitesse × ${dec(e.k)}</p>` : ''; }
  /** Barre de tension d'une machine électrique (rien pour les autres). */
  private elecHtml(b: Building) {
    const d = BUILDINGS[b.type]; if (!d.elec) return '';
    const e = this.sim.elecInfo(b), k = Math.round(e.sat * 100);
    return `<div class="req heat elec"><span>⚡ Tension</span><div class="bar"><div style="width:${k}%"></div><span>${e.linked ? `${k} % · réseau ${dec(e.supply)} pour ${dec(e.demand)}` : 'pas branché'}</span></div></div>${k < 100 ? `<p class="muted tiny">${e.linked ? 'Pas assez de courant : ajoute une centrale (et nourris-la), une turbine ou des batteries.' : 'Pose un poteau à moins de 3 cases, relié à une centrale.'} À ${k} % de tension, elle tourne à ${Math.round(e.sat * e.sat * 100)} %.</p>` : ''}`;
  }
  /** Barre de pression d'une machine à vapeur (rien pour les autres). */
  private steamHtml(b: Building) {
    const d = BUILDINGS[b.type]; if (!d.steam) return '';
    const si = this.sim.steamInfo(b), k = Math.min(1.25, si.sat), ps = Math.round(k * 100);
    return `<div class="req heat power"><span>♨ Vapeur</span><div class="bar"><div style="width:${Math.min(100, ps)}%"></div><span>${ps} %${si.demand ? ` · réseau ${dec(si.supply)} pour ${dec(si.demand)}` : ' · pas relié'}${k > 1 ? ' · surpression !' : ''}</span></div></div>${ps < 100 ? `<p class="muted tiny">${si.demand ? 'Pas assez de vapeur : ajoute une chaudière (et nourris-la) sur ce réseau.' : 'Relie-la à une chaudière par des tuyaux.'} Sans vapeur, elle s'arrête.</p>` : ''}`;
  }
  // -------------------------------------------------------------------------------------- fiche
  select(b: Building | null) { this.sel = b; this.renderInfo(true); }
  /** Pipette : reprendre le bâtiment choisi pour en poser un autre pareil (touche E). */
  pick() { const b = this.sel; if (!b || !this.sim.unlocked(b.type) || !BUILDINGS[b.type].cat || BUILDINGS[b.type].kind === 'site') return; const t = b.type, dir = b.dir; this.scene.select(null); this.scene.dir = dir; this.setMode({ kind: 'build', type: t }); }
  private infoKey = '';
  /** Carrefour : la sortie qu'on règle dans la fiche. */
  private crossDir: Dir = 0;
  private renderInfo(force = false) {
    const el = $('info'), s = this.sim.s, m = this.scene.mode;
    let b = this.sel; if (b && !s.buildings.includes(b)) { b = this.sel = null; }
    document.body.classList.toggle('sel', !!b || m.kind === 'build');
    // carte d'un bâtiment à poser
    if (!b && m.kind === 'build') {
      const d = BUILDINGS[m.type], key = `build|${m.type}`;
      if (force || key !== this.infoKey) {
        this.infoKey = key;
        void d; el.innerHTML = this.specHtml(m.type) + '<p class="muted hintb">Glisse pour te déplacer · reste appuyé puis glisse pour tracer une ligne</p>';
        fillIcons(el); el.style.display = 'block';
      }
      markCosts(el, s.stock);
      return;
    }
    if (!b) { el.style.display = 'none'; this.infoKey = ''; return; }
    const d = BUILDINGS[b.type];
    const key = `${b.id}|${b.type}|${b.ru || ''}|${b.off ? 1 : 0}|${b.level}|${s.stage}|${b.job?.k || ''}|${b.job?.to || ''}|${s.tech.length}|${b.f || ''}|${b.h !== undefined ? Math.round(b.h * 20) : ''}|${b.why || ''}|${b.type === 'camp' ? this.sim.campNeeds().lines.map(l => +l.ok).join('') : ''}`;
    if (force || key !== this.infoKey) {
      this.infoKey = key;
      const lvl = b.type === 'camp' ? `<span class="lv">${this.sim.campDefs[this.sim.campLevel() - 1].name}${this.sim.s.wid ? '' : ` · territoire ${this.sim.territory()} cases`}</span>` : d.tier > 1 ? `<span class="lv">${d.tier > 5 ? `★ ${d.tier}` : '★'.repeat(d.tier)}</span>` : '';
      // machines plus performantes de la même famille, déjà découvertes : on peut les poser par-dessus
      const better = BUILD_ORDER.filter(t => canReplace(b!.type, t) && BUILDINGS[t].tier > d.tier && this.sim.unlocked(t)).sort((x, y) => BUILDINGS[y].tier - BUILDINGS[x].tier).slice(0, 2);
      if (better.length > 1 && hasAll(s.stock, BUILDINGS[better[0]].cost)) better.length = 1; // la meilleure est à portée : inutile de montrer l'autre
      let up = b.job ? '' : better.map(t => `<div class="uprow"><button class="main" data-rep="${t}">↑ Remplacer par : ${BUILDINGS[t].name}</button>${costHtml(BUILDINGS[t].cost, s.stock)}</div>`).join('');
      if (!up && !b.job) { const next = BUILD_ORDER.find(t => canReplace(b!.type, t) && this.sim.worldHas(t) && BUILDINGS[t].tier > d.tier); if (next) up = `<p class="muted">Plus tard : ${BUILDINGS[next].name} (${this.sim.lockReason(next).replace(/^S/, 's')}).</p>`; }
      if (b.type === 'camp') {
        const cn = this.sim.campNeeds(), nx = cn.next;
        up = nx ? `<div class="campup"><b>Agrandir en ${nx.name}</b><span class="muted"> : ${this.sim.s.wid ? '' : `territoire ${nx.radius} cases, `}réserves ${fmt(nx.base)} de base, ${nx.housing} logements au camp</span>
          <ul class="treq2">${cn.lines.map(l => `<li class="${l.ok ? 'ok' : 'no'}">${l.ok ? '✓' : '✗'} ${l.text}</li>`).join('')}</ul>
          <div class="uprow"><button id="iCamp" class="main">Agrandir le camp</button>${costHtml(nx.cost, s.stock)}</div></div>` : '<p class="muted">Le camp est au plus grand pour cet âge.</p>';
        if (this.sim.flora && !this.sim.tamed) { const q = this.sim.flora.diff; up += `<div class="filt"><span class="muted">La forêt est</span>${([[0.6, 'paisible'], [1, 'normale'], [1.6, 'enragée']] as const).map(([v, n]) => `<button data-sdiff="${v}" class="${q === v ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
        up += `<p class="muted">${this.sim.has('grenier') ? 'Des Greniers collés au camp (⛺ Clan) donnent encore plus de place.' : 'Plus tard : des greniers pour agrandir les réserves.'}</p>`;
      }
      // étages (ère néo)
      if (this.sim.canFloor(b)) { const n = floors(b), mx = this.sim.maxFloors(); up = `<div class="uprow floor"><b>▤ ${n} niveau${n > 1 ? 'x' : ''}</b> <span class="muted">/ ${mx}${n > 1 ? ` · ${d.kind === 'house' ? 'loge' : d.kind === 'server' ? 'calcule' : 'travaille'} ${n} fois plus` : ''}</span>${n < mx ? `<button class="main" data-floor="1">＋ Un étage</button>${costHtml(this.sim.floorCost(b), s.stock)}` : ''}</div>` + up; }
      const canDel = this.sim.canRemove(b);
      // ressource choisie (sortie du camp, trieur)
      const filt = d.filter ? `<div class="filt"><span class="muted">${b.type === 'porte' ? 'Sortir :' : d.kind === 'ask' ? 'Demander :' : 'Tout droit :'}</span>${ITEM_ORDER.filter(k => (s.made[k] || 0) > 0 || (s.stock[k] || 0) > 0 || k === b!.f).map(k => `<button data-f="${k}" class="${b!.f === k ? 'on' : ''}" title="${ITEMS[k].name}"><i data-ic="${k}"></i></button>`).join('')}</div>` : '';
      let cross = '';
      if (b.type === 'carrefour') { // une ressource par sortie (sens absolus : → ↓ ← ↑)
        const ff = b.ff || [null, null, null, null], sd = this.crossDir, ARW = ['→', '↓', '←', '↑'];
        cross = `<div class="filt"><span class="muted">Sortie</span>${[3, 0, 1, 2].map(k => `<button data-cd="${k}" class="${sd === k ? 'on' : ''}">${ARW[k]} ${ff[k] ? `<i data-ic="${ff[k]}"></i>` : '<span class="tiny">reste</span>'}</button>`).join('')}</div>
          <div class="filt"><span class="muted">${ARW[sd]} reçoit :</span><button data-cf="" class="${!ff[sd] ? 'on' : ''}">le reste</button>${ITEM_ORDER.filter(k => (s.made[k] || 0) > 0 || (s.stock[k] || 0) > 0 || ff.includes(k)).map(k => `<button data-cf="${k}" class="${ff[sd] === k ? 'on' : ''}" title="${ITEMS[k].name}"><i data-ic="${k}"></i></button>`).join('')}</div>`;
      }
      el.innerHTML = `<div class="ih"><b>${b.ruin ? `${PLACES[b.ruin].city ? 'Cité perdue' : PLACES[b.ruin].source ? 'Source du péril' : PLACES[b.ruin].wonder ? 'Merveille' : 'Ruine'} : ${PLACES[b.ruin].name}` : d.name}</b> ${lvl}<span class="x" id="iClose">✕</span></div><p class="muted">${d.desc}</p>${filt}${cross}<div id="iJob"></div><div id="iDetail"></div>${up}
        ${canDel ? `<div class="row">${b.job?.k === 'del' ? '<button id="iKeep">↺ Garder</button>' : '<button id="iDel">✖ Démolir</button>'}${this.sim.unlocked(b.type) && d.kind !== 'site' ? '<button id="iAgain">＋ Un autre</button>' : ''}</div>` : ''}${d.kind === 'site' ? (this.sim.s.tech.includes('rouleaux') ? '<div class="row"><button id="iMove">✥ Déplacer</button><span class="muted">rien n\'est perdu</span></div>' : '<p class="muted">Pour le déplacer : découverte « Rondins et leviers » (✦ Savoir, Clan).</p>') : ''}`;
      el.style.display = 'block';
      $('iClose').onclick = () => this.scene.select(null);
      fillIcons(el);
      el.querySelectorAll<HTMLButtonElement>('button[data-f]').forEach(bt => bt.onclick = () => { b!.f = bt.dataset.f as ItemId; sfx.click(); this.scene.syncBuildings(); this.renderInfo(true); });
      el.querySelectorAll<HTMLButtonElement>('button[data-cd]').forEach(bt => bt.onclick = () => { this.crossDir = +bt.dataset.cd! as Dir; sfx.click(); this.renderInfo(true); });
      el.querySelectorAll<HTMLButtonElement>('button[data-cf]').forEach(bt => bt.onclick = () => {
        const ff = b!.ff || [null, null, null, null]; ff[this.crossDir] = (bt.dataset.cf || null) as ItemId | null;
        b!.ff = ff.some(x => x) ? ff : undefined; sfx.click(); this.scene.syncBuildings(); this.renderInfo(true);
      });
      const ic = document.getElementById('iCamp'); if (ic) ic.onclick = () => {
        if (this.sim.upgradeCamp()) { sfx.upgrade(); this.toast('Les bâtisseurs agrandissent le camp : c\'est un long chantier.'); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); }
        else { sfx.deny(); const l = this.sim.campNeeds().lines.find(x => !x.ok); this.toast(this.sim.camp.job ? 'Le camp est déjà en travaux.' : l ? `Il manque : ${l.text}` : ''); }
      };
      el.querySelectorAll<HTMLButtonElement>('button[data-rep]').forEach(bt => bt.onclick = () => {
        const t = bt.dataset.rep as BuildingId, c = this.sim.canPlace(t, b!.x, b!.y);
        if (!c.ok) { sfx.deny(); this.toast(c.why || ''); return; }
        this.sim.place(t, b!.x, b!.y, b!.dir); sfx.place(); this.toast(`Un bâtisseur va poser : ${BUILDINGS[t].name}. L'ancien travaille jusqu'au bout.`);
        this.scene.syncBuildings(); this.changed(); this.renderInfo(true);
      });
      el.querySelectorAll<HTMLButtonElement>('button[data-floor]').forEach(bt => bt.onclick = () => { const why = this.sim.addFloor(b!); if (why) { sfx.deny(); this.toast(why); return; } sfx.upgrade(); s.hints.floor = true; this.scene.syncBuildings(); this.changed(); this.renderInfo(true); });
      const iag = document.getElementById('iAgain'); if (iag) iag.onclick = () => this.pick();
      const imv = document.getElementById('iMove'); if (imv) imv.onclick = () => { this.select(null); this.setMode({ kind: 'move', id: b!.id }); this.toast('Touche le nouvel emplacement (3 × 3 cases dégagées). Clic droit ou Récolter pour annuler.'); };
      const idl = document.getElementById('iDel'); if (idl) idl.onclick = () => { this.sim.markRemove(b!); sfx.remove(); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); };
      const ik = document.getElementById('iKeep'); if (ik) ik.onclick = () => { this.sim.unmarkRemove(b!); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); };
    }
    // parties qui bougent
    let job = '';
    if (b.job) {
      const f = Math.floor((1 - b.job.w / b.job.total) * 100), busy = s.units.some(u => u.job === b!.id && u.ph === 'work');
      const fp2 = footprint(b.type, b.dir), farAway = !this.sim.inBuilderRange(b.x + fp2.w / 2, b.y + fp2.h / 2);
      job = `<p class="job">${b.job.to ? `Remplacement par ${BUILDINGS[b.job.to].name}` : b.job.k === 'up' && b.type !== 'camp' ? `Étage ${floors(b) + 1}` : b.job.k === 'up' ? `Agrandissement en ${this.sim.campDefs[this.sim.campLevel()]?.name}` : b.job.k === 'build' ? 'Chantier' : 'Démolition'} : ${f} % · ${busy ? 'un bâtisseur travaille' : farAway ? 'trop loin de chez les bâtisseurs : emmène ton chef (il construit là où il voit), ou bâtis une hutte près d\'ici comme avant-poste' : 'en attente d\'un bâtisseur'}</p>${b.job.to ? '<button id="iCancelRep">Annuler le remplacement</button>' : ''}`;
    }
    setHtml(document.getElementById('iJob'), job);
    const icr = document.getElementById('iCancelRep'); if (icr) icr.onclick = () => { this.sim.cancelReplace(b!); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); };
    setHtml(document.getElementById('iDetail'), this.boostHtml(b) + this.envHtml(b) + this.detailHtml(b) + (['gen', 'mill', 'reactor', 'boiler', 'harp'].includes(d.kind) ? this.logicHtml(b) : ''));
    markCosts(el, s.stock);
  }
  /**
   * Fiche complète d'un bâtiment à poser : à quoi il sert, ce qu'il consomme et produit (par minute), ce dont il a
   * besoin (chaleur, eau, force), sa taille, son coût, son temps de chantier, ce qu'il remplace.
   */
  specHtml(t: BuildingId) {
    const d = BUILDINGS[t], s = this.sim.s, rows: [string, string][] = [];
    const ic = (k: ItemId) => `<i data-ic="${k}"></i>`, fp = footprint(t, 0);
    if (d.recipes) rows.push(['Modèles', d.recipes.map(x => `${ic(x.output)} ${ITEMS[x.output].name} (${Object.entries(x.inputs).map(([k, v]) => `${v} ${ic(k as ItemId)}`).join(' + ')}, ${dec(x.seconds)} s)`).join('<br>') + '<br><span class="muted tiny">Touche l\'atelier pour choisir le modèle.</span>']);
    else if (d.recipe) {
      const r = d.recipe, per = 60 / r.seconds;
      const ins = (Object.entries(r.inputs) as [ItemId, number][]);
      rows.push(['Fabrique', outputsOf(r).map(([k, v]) => `${v} ${ic(k)} ${ITEMS[k].name}`).join(' + ') + ` en ${dec(r.seconds)} s${r.extra ? '<br><span class="muted tiny">Tout sort par la même flèche : trie les produits, et trouve un usage à chacun.</span>' : ''}`]);
      rows.push(['Consomme', ins.length ? ins.map(([k, v]) => `${v} ${ic(k)}`).join(' + ') : 'rien (pousse seul)']);
      rows.push(['Rythme', `${outputsOf(r).map(([k, v]) => `${dec(per * v)} ${ic(k)}`).join(' + ')} / min${ins.length ? ` · demande ${ins.map(([k, v]) => `${dec(per * v)} ${ic(k)}`).join(' + ')} / min` : ''}`]);
    }
    if (d.kind === 'extractor') {
      const gives = (d.nodes || []).map(n => `${ic(NODES[n].gives)} ${NODES[n].name.toLowerCase()}${this.sim.veinOk(n) ? '' : ' <span class="muted">(plus tard)</span>'}`).join(', ');
      rows.push(['Exploite', gives]);
      if (d.dig) rows.push(['Vitesse', (d.nodes || []).map(n => { const h = NODES[n].hard || 0, k = digK(d.dig!, h); return `${ic(NODES[n].gives)} ${k ? `<b>×${dec(k)}</b>` : '<span class="muted">trop dur</span>'}`; }).join(' · ') + `<br><span class="muted tiny">Force de creusement ${d.dig} : ×1 sur une veine ${HARD_NAMES[Math.min(4, d.dig)]}, plus vite sur plus tendre, ×0,25 un cran plus dur.</span>`]);
      if (d.period) rows.push(['Rythme', d.radius ? `${dec(60 / d.period)} / min par ${d.dig ? 'veine' : 'arbre'} autour (rayon ${d.radius}, ${d.maxN || '∞'} au plus)` : `${dec(60 / d.period)} / min par ★ de gisement sous lui`]);
    }
    if (d.spring) rows.push(['Réserve', `garde jusqu'à ${d.spring} de force × seconde (relié aux arbres de transmission)`]);
    if (d.kind === 'station') rows.push(['Quais', `${STATION_CAP} objets à charger, ${STATION_CAP} déchargés`]);
    if (d.kind === 'remise') rows.push(['Train', `un train par remise : une locomotive et ses wagons (${WAGON_CAP} objets chacun) — ${Object.entries(LOCOS).map(([k, l]) => `${ITEMS[k as ItemId].name} ${l!.speed} cases/s, ${l!.wagons} wagons`).join(' ; ')}`], ['Ligne', 'une gare de chargement et une gare de déchargement, au choix']);
    if (d.kind === 'rail') rows.push(['Terrain', 'sur la terre, un remblai ou une percée ; droite ou en diagonale'], ...(d.oneway ? [['Sens', 'les trains ne roulent que dans le sens de la flèche (celui du geste ; Tourner la fait pivoter)'] as [string, string]] : []));
    if (d.kind === 'terra') rows.push(['Terrain', d.terrain === 'water' ? 'sur l\'eau (même profonde) : devient une terre ferme pour toujours' : 'dans la montagne : devient une galerie pour toujours'], ['Ensuite', 'on y pose une voie ferrée, un sentier ou un bâtiment ; le chef et les caravanes y passent']);
    if (d.kind === 'depot') { const h = haulOf(d); rows.push([h.fly ? 'Avion' : d.haul ? 'Camion' : 'Caravane', `${h.load} objets par voyage, ${dec(h.speed)} cases/s ; à 100 cases du camp : ${dec(h.load / (2 * 100 / h.speed + 4) * 60)} objets / min`], ['Place', `${h.cap} objets en attente`]); if (h.fuel) rows.push(['Carburant', `${h.fuel} ${ic('essence')} par voyage, pris dans les réserves du camp`]); }
    if (d.liquid) rows.push(['Porte', `les liquides seulement : ${LIQUIDS.map(k => `${ic(k)} ${ITEMS[k].name}`).join(', ')}`]);
    if (d.cap) rows.push(['Place', `${d.cap} objets`]);
    if (d.fuel) rows.push(['Carburant', Object.entries(d.fuel).map(([k, v]) => `1 ${ic(k as ItemId)} = ${dec(v!)} s`).join(' ou ') + ' à pleine charge (moins si la demande est faible)']);
    if (d.elec) rows.push(['Courant', `demande ${dec(d.elec)} ⚡ (à portée d'un poteau branché) ; si la tension baisse, elle ralentit fortement`]);
    if (d.elecOut) rows.push(['Courant', `donne jusqu'à ${dec(d.elecOut)} ⚡${d.wind ? ', selon le vent' : ''}`]);
    if (d.wire) rows.push(['Fils', `se relie aux poteaux à moins de ${d.wire} cases, branche tout ce qui est à moins de ${d.reach} cases`]);
    if (d.mana) rows.push(['Mana', `boit ${dec(d.mana)} ✨ par seconde quand elle travaille (réserve commune)`]);
    if (d.manaOut) rows.push(['Mana', d.elec ? `donne ${dec(d.manaOut)} ✨ par seconde` : `donne jusqu'à ${dec(d.manaOut)} ✨ par seconde sur une ligne, bien plus à un croisement`]);
    if (d.manaCap) rows.push(['Mana', `+${fmt(d.manaCap)} ✨ de réserve`]);
    if (d.calcOut) rows.push(['Calcul', `+${d.calcOut} 🖥 pour toute la vallée (1 par machine programmée ou servie par drones)`]);
    if (d.calc) rows.push(['Calcul', `demande ${d.calc} 🖥`]);
    if (d.drones) rows.push(['Drones', `${d.drones}, qui servent tout à ${d.reach} cases à la ronde`]);
    if (d.sun) rows.push(['Soleil', 'plein courant le jour, 5 % la nuit']);
    if (d.golems) rows.push(['Bâtisseurs', `+${d.golems}, sans nourriture ni logement`]);
    if (d.onNode) rows.push(['Se pose', `sur une ${NODES[d.onNode].name.toLowerCase()}, dans les Terres de feu`]);
    if (d.kind === 'cooler') rows.push(['Refroidit', 'les réacteurs collés à elle (partagée s\'il y en a plusieurs)']);
    if (d.away) rows.push(['Distance', `au moins ${d.away} cases des maisons et du camp`]);
    if (d.store) rows.push(['Réserve', `${fmt(d.store)} ⚡ × seconde`]);
    if (d.speed) rows.push(['Vitesse', `${dec(d.speed)} case/s · ${dec(d.speed * 60)} objets / min au plus`]);
    if (d.range) rows.push(['Portée', `${d.range} cases`]);
    if (d.housing) rows.push(['Logement', `${d.housing} villageois`]);
    if (d.room) rows.push(['Réserves', `+${d.room} places au camp (collé au camp ou à un grenier relié)`]);
    if (d.heat) rows.push(['Chaleur', `fourneau : ${dec(d.heat)} s pour monter en chauffe ; froid, il tourne à 15 %`]);
    if (d.water) rows.push(['Eau', `boit ${dec(d.water)} 💧/s (canal relié à une noria ou un puits)`]);
    if (d.waterOut) rows.push(['Eau', `donne ${dec(d.waterOut)} 💧/s au réseau de canaux${d.nearWater ? ' (au bord de l\'eau)' : ''}`]);
    if (d.power) rows.push(['Force', `demande ${dec(d.power)} ⚙ (arbre de transmission relié à un moulin)`]);
    if (d.powerOut) rows.push(['Force', `fournit jusqu'à ${dec(d.powerOut)} ⚙${d.wind ? ', selon le vent' : ''}`]);
    if (d.steam) rows.push(['Vapeur', `demande ${dec(d.steam)} ♨ (tuyau relié à une chaudière) ; en surpression, jusqu'à +25 %`]);
    if (d.steamOut) rows.push(['Vapeur', `donne ${dec(d.steamOut)} ♨ sous pleine pression ; brûle 1 charbon toutes les ${dec(d.burn || 0)} s (1 coke : ${dec((d.burn || 0) * 2.5)} s)`]);
    if (d.filter) rows.push(['Réglage', 'se règle sur une ressource (touche-le une fois posé)']);
    rows.push(['Taille', fp.w > 1 || fp.h > 1 ? `${fp.w} × ${fp.h} cases${d.shape ? ' (forme qui tourne)' : ''}` : '1 case']);
    if (d.build) rows.push(['Chantier', `${dur(d.build)} de travail d'un bâtisseur`]);
    const older = BUILD_ORDER.filter(o => o !== t && canReplace(o, t) && BUILDINGS[o].tier < d.tier);
    if (older.length) rows.push(['Remplace', older.map(o => BUILDINGS[o].name).join(', ') + ' (se pose par-dessus, sans rien perdre)']);
    const unlocked = this.sim.unlocked(t);
    return `<div class="spec"><div class="sh"><b>${d.name}</b>${d.tier > 1 ? `<span class="lv">${d.tier > 5 ? `★ ${d.tier}` : '★'.repeat(d.tier)}</span>` : ''}</div>
      <p class="sd">${d.desc}</p>
      <table>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
      <div class="row">${unlocked ? (costHtml(d.cost, s.stock) || '<span class="muted">Gratuit</span>') : `<span class="warn">🔒 ${this.sim.lockReason(t)}</span>`}</div></div>`;
  }
  private recipeHtml(t: BuildingId, rr?: Recipe) {
    const d = { ...BUILDINGS[t], recipe: rr || BUILDINGS[t].recipe };
    const st = this.sim.s.stock, dispo = (k: ItemId) => `<small class="hv pill" data-k="${k}" title="au camp">${fmt(st[k] || 0)}</small>`;
    const wat = (d.water ? ` <span class="muted">+ 💧 ${dec(d.water)}/s</span>` : '') + (d.power ? ` <span class="muted">+ ⚙ ${dec(d.power)}</span>` : '') + (d.elec ? ` <span class="muted">+ ⚡ ${dec(d.elec)}</span>` : '');
    if (d.recipe) return `<p class="rcp">${(Object.entries(d.recipe.inputs) as [ItemId, number][]).map(([k, v]) => `${v} <i data-ic="${k}"></i>${dispo(k)}`).join(' + ') || 'Pousse seul'}${wat} → ${outputsOf(d.recipe).map(([k, v]) => `${v} <i data-ic="${k}"></i>${dispo(k)}`).join(' + ')} en ${d.recipe.seconds} s</p>`;
    if (d.kind === 'extractor') return `<p>Produit ${(d.nodes || []).filter(n => this.sim.veinOk(n)).map(n => `<i data-ic="${NODES[n].gives}"></i>`).join(' ou ')}</p>`;
    return '';
  }
  private detailHtml(b: Building) {
    const d = BUILDINGS[b.type], s = this.sim.s;
    const why = !b.job && b.why && (b.stall || 0) > 2.5 ? `<p class="warn">${b.why === 'full' ? '■ À l\'arrêt : la sortie est pleine (rien ne part, ou le camp est plein).' : '? À l\'arrêt : il manque des matières premières.'}</p>` : '';
    if (d.kind === 'spring') {
      const cap = d.spring || 1, pi = this.sim.powerInfo(b);
      return `<p>Remonté : <b>${Math.round((b.prog || 0) / cap * 100)} %</b> (${Math.round(b.prog || 0)} / ${cap})</p><p class="muted">Réseau : ${dec(pi.supply)} ⚙ disponibles pour ${dec(pi.demand)} ⚙ demandés. Il se remonte quand les moulins donnent plus qu'il ne faut, et rend la force quand ils faiblissent.</p>`;
    }
    if (d.kind === 'station') {
      const sum = (c?: Cost) => Object.values(c || {}).reduce((a, v) => a + (v || 0), 0), list = (c?: Cost) => (Object.entries(c || {}) as [ItemId, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' ');
      const ts = this.sim.s.trains || [], load = ts.filter(t => t.a === b.id || t.via?.includes(b.id)).length, un = ts.filter(t => t.b === b.id).length;
      const out = this.sim.touchesCamp(b) ? 'contre le camp : ce qui arrive entre dans les réserves' : 'ce qui arrive sort par la flèche (relie-la par un sentier)';
      return `<p><b>${this.sim.stationName(b)}</b> · ${load} train(s) chargent ici, ${un} y déchargent</p>
        <p class="muted">À charger : ${sum(b.buf)} / ${STATION_CAP} ${list(b.buf)}</p><p class="muted">Déchargé : ${sum(b.ob)} / ${STATION_CAP} ${list(b.ob)} — ${out}</p>
        ${load + un ? '' : '<p class="muted tiny">Pour faire rouler un train : pose une Remise à trains reliée aux voies, attelle-lui une locomotive et des wagons, et choisis sa ligne.</p>'}`;
    }
    if (d.kind === 'remise') {
      const t = this.sim.remiseTrain(b), st = this.sim.s.stock;
      const locos = (Object.keys(LOCOS) as ItemId[]).filter(k => (st[k] || 0) > 0 && k !== t?.loco);
      const atteler = `${locos.map(k => `<button data-loco="${k}"><i data-ic="${k}"></i> ${ITEMS[k].name}</button>`).join('')}${locos.length ? '' : '<span class="muted tiny">aucune locomotive au camp (Atelier ferroviaire)</span>'}`;
      if (!t) return `<p>Remise vide : attelle une locomotive pour créer son train.</p><div class="filt">${atteler}</div>`;
      const max = LOCOS[t.loco]!.wagons, home = t.leg === 'remise', gares = this.sim.stations();
      const opt = (sel?: number) => `<option value="">—</option>${gares.map(g => `<option value="${g.id}" ${g.id === sel ? 'selected' : ''}>${this.sim.stationName(g)} (${g.x}, ${g.y})</option>`).join('')}`;
      const where = { remise: 'rangé dans la remise', versA: 'en route vers la gare de chargement', aA: 'charge', versB: 'en route vers la gare de déchargement', aB: 'décharge', retour: 'rentre à la remise' }[t.leg];
      const A = t.a !== undefined ? this.sim.byId.get(t.a) : undefined, B = t.b !== undefined ? this.sim.byId.get(t.b) : undefined;
      const warn = !t.wag ? 'Ajoute au moins un wagon.' : !A || !B ? 'Choisis la gare de chargement et la gare de déchargement.' : A === B ? 'Les deux gares doivent être différentes.'
        : home && t.wait < -1 ? 'Pas de voie de la remise jusqu\'à la gare de chargement (attention au sens des voies à sens unique).' : t.blocked ? 'Le train attend à quai : un autre train vient en face sur la même voie (pose une seconde voie à sens unique pour qu\'ils se croisent).' : t.wait > 8 && !home && t.leg !== 'aA' ? 'Le train attend : la voie devant est prise par un autre train.' : '';
      const load = Object.values(t.load).reduce((a, v) => a + (v || 0), 0);
      return `<p><b>${ITEMS[t.loco].name}</b> · ${t.wag} wagon(s) · ${this.sim.trainCap(t)} objets, ${this.sim.trainSpeed(t)} cases/s · <i>${where}</i>${load ? ` · porte ${load}` : ''}</p>
        <div class="filt"><span class="muted">Wagons</span><button data-wag="-1">−</button><b>${t.wag} / ${max}</b><button data-wag="1">+</button><span class="muted tiny">${st.wagon || 0} au camp</span></div>
        ${home ? `<div class="filt"><span class="muted">Changer de locomotive</span>${atteler}<button data-store="1">Ranger le train</button></div>` : ''}
        <div class="filt"><span class="muted">⬆ Charge à</span><select data-line="a">${opt(t.a)}</select></div>
        ${(t.via || []).map((v, i) => `<div class="filt"><span class="muted">⬆ puis à</span><select data-line="v${i}">${opt(v)}</select></div>`).join('')}${A && (t.via || []).length < 4 && gares.length > 2 + (t.via || []).length ? `<div class="filt"><span class="muted">⬆ puis à</span><select data-line="v${(t.via || []).length}">${opt()}</select><span class="muted tiny">il complète son chargement de gare en gare</span></div>` : ''}
        <div class="filt"><button data-full="1" class="${t.full ? 'on' : ''}">${t.full ? '✓ ' : ''}Partir seulement plein</button></div>
        <div class="filt"><span class="muted">⬇ Décharge à</span><select data-line="b">${opt(t.b)}</select></div>
        ${warn ? `<p class="warn">${warn}</p>` : ''}`;
    }
    if (d.kind === 'reactor') {
      const i = this.sim.reactorInfo(b), h = Math.round((b.h || 0) * 100), lv = b.lv ?? 2, go = Math.round(Math.min(3, i.target) * 100), e = this.sim.elecInfo(b), ws = Math.round(this.sim.waterSat(b) * 100);
      const best = [4, 3, 2, 1].find(l => l / 4 * (1 + 0.25 * i.near) / i.cool < 0.97) || 0; // le plus fort réglage qui reste sûr
      return `<div class="filt"><span class="muted">Puissance</span>${[0, 1, 2, 3, 4].map(k => `<button data-lv="${k}" class="${lv === k ? 'on' : ''}">${k * 25} %</button>`).join('')}</div>
        <div class="req heat"><span>🌡 Cœur</span><div class="bar ${h >= 88 ? 'hot' : ''}"><div style="width:${Math.min(100, h)}%"></div><span>${b.scram ? `arrêt d'urgence, ${Math.ceil(b.scram)} s` : `${h} %${Math.abs(go - h) > 3 && i.p ? ` · va vers ${go} %` : ''}`}</span></div></div>
        ${go >= 97 && i.p && !b.scram ? `<p class="warn">Il va surchauffer et se couper. ${best ? `Baisse-le à ${best * 25} %` : 'Coupe-le'}, ou colle-lui une tour de refroidissement.</p>` : go < 60 && i.p && lv < 4 && best > lv ? `<p class="muted tiny">Il a de la marge : tu peux monter à ${best * 25} %. Plus il est chaud (sans dépasser 97 %), mieux il rend.</p>` : ''}
        <p>Donne <b>${dec(this.sim.genOut(b))}</b> ⚡ (jusqu'à ${d.elecOut}${i.near ? `, +${i.near * 20} % grâce à ${i.near} réacteur${i.near > 1 ? 's' : ''} voisin${i.near > 1 ? 's' : ''}` : ''}) · rendement ${Math.round(this.sim.reactorEff(b.h || 0) * 100)} %</p>
        <p class="muted">Barres : ${b.buf.combustible || 0} <i data-ic="combustible"></i> ${b.buf.plutonium || 0} <i data-ic="plutonium"></i>${b.prog > 0 ? ` · celle qui brûle : encore ${dur(b.prog / Math.max(0.25, i.p))}` : ' — <b>amène-lui des barres de combustible par sentier</b>'} · déchets à sortir : ${this.sim.waiting(b)}</p>
        <p class="muted">Eau ${ws} % · ${i.towers} tour${i.towers > 1 ? 's' : ''} de refroidissement collée${i.towers > 1 ? 's' : ''}. ${e.linked ? `Réseau : ${dec(e.supply)} ⚡ pour ${dec(e.demand)} ⚡ demandés.` : '<span class="warn">Pas branché : pose un poteau à moins de 3 cases.</span>'}</p>${b.why === 'full' ? '<p class="warn">Les déchets s\'entassent : relie sa flèche à une casemate, une usine de retraitement ou au camp.</p>' : ''}`;
    }
    if (d.kind === 'germe') { const t = this.sim.time(); return `<p>${t?.gn ? `Il a déjà amélioré <b>${fmt(t.gn)}</b> bâtiments.` : 'Il prend racine…'}</p><p class="muted">Rangs : ${t?.rang ? 'oui' : 'non'} · étages : ${t?.et ? 'oui' : 'non'} (à régler dans ⏳).</p>`; }
    if (d.kind === 'launcher') { const i = this.sim.sailRing(), o = this.sim.dyson(); return `<p>${b.buf.voile || 0} / ${d.cap} <i data-ic="voile"></i> prêtes · ${dec(60 / d.period! * (this.sim.has('salve') ? 4 : 1) * this.sim.elecK(b))} / min</p><p class="muted">${i < 0 ? 'Toutes les orbites sont pleines.' : `Vise l'orbite <b>${RINGS[i].name}</b> : ${o!.r[i]} / ${RINGS[i].cap}.`}</p>${this.elecHtml(b)}<button data-dys="1">☀ Voir l'essaim</button>${this.logicHtml(b)}`; }
    if (d.kind === 'gen' && d.lum) return `<p>Donne <b>${fmt(Math.round(this.sim.genOut(b)))}</b> / ${fmt(d.elecOut!)} ⚡</p><p class="${this.sim.lumUse(0) ? 'muted' : 'warn'}">${this.sim.lumUse(0) ? 'Selon la lumière envoyée vers le sol.' : 'Aucune lumière vers le sol : lance des voiles et partage-la.'}</p><button data-dys="1">☀ Partager la lumière</button><p class="muted">${this.sim.elecInfo(b).linked ? `Réseau : ${dec(this.sim.elecInfo(b).supply)} ⚡ pour ${dec(this.sim.elecInfo(b).demand)} ⚡ demandés.` : '<span class="warn">Pas branché : pose un poteau à moins de 3 cases.</span>'}</p>`;
    if (d.kind === 'pad') { const p = this.sim.s.wid || 'terre'; return `<p>Quais de ce monde : <b>${this.cosmos.usedDocks(p)}</b> vaisseaux pour ${this.cosmos.docks(p)} places.</p><p class="muted">Ergol en réserve ici : ${fmt(Math.floor(this.sim.s.stock.ergol || 0))} <i data-ic="ergol"></i>. Les vaisseaux prennent leur chargement droit dans les réserves.</p><button data-orb="1">🌍 Régler les routes</button>`; }
    if (d.kind === 'turret') { const F = this.sim.flora!, g = d.gun!, dmg = g.dmg * F.gunK() * (g.ammo ? b.lv || 1 : 1), n = g.ammo ? (Object.keys(g.ammo) as ItemId[]) : []; return `${this.hpHtml(b)}<p><b>${dec(dmg * g.rate)}</b> dégâts par seconde · portée ${F.rangeOf(d)} cases${g.min ? ` (pas à moins de ${g.min})` : ''}</p>${n.length ? `<p class="${n.some(k => (b.buf[k] || 0) > 0) || b.prog >= 1 ? 'muted' : 'warn'}">${n.some(k => (b.buf[k] || 0) > 0) || b.prog >= 1 ? '' : 'Plus de munitions ! '}Munitions : ${n.map(k => `${b.buf[k] || 0} <i data-ic="${k}"></i>${g.ammo![k]! > 1 ? ` (× ${g.ammo![k]})` : ''}`).join(' ')}</p>` : this.elecHtml(b)}${this.logicHtml(b)}`; }
    if (d.kind === 'wall') { const n = this.sim.flora!.group(b).length; return `${this.hpHtml(b)}<p class="muted">${n ? `Passe les munitions à ${n} tourelle${n > 1 ? 's' : ''}.` : 'Colle-lui des tourelles : un sentier de munitions qui touche le mur les nourrira toutes.'}</p>`; }
    if (d.kind === 'totem') { const w = this.sim.s.buildings.filter(o => (BUILDINGS[o.type].kind === 'machine' || BUILDINGS[o.type].kind === 'extractor') && Math.max(Math.abs(o.x - b.x), Math.abs(o.y - b.y)) <= d.radius! + 1 && this.sim.boostK(o) > 1).length; return `<p class="unl">+ ${Math.round(d.boost! * 100 * (d.elec ? Math.min(1, this.sim.elecK(b)) : 1))} % de vitesse, à ${d.radius} cases.</p><p class="muted">${w} machine${w > 1 ? 's' : ''} l'entend${w > 1 ? 'ent' : ''}.</p>${d.elec ? this.elecHtml(b) : ''}`; }
    if (d.kind === 'barracks') { const F = this.sim.flora!, mine = F.s.fr.filter(f => f.h === b.id), t = F.s.nests.find(q => q.k === F.s.tgt); return `${this.hpHtml(b)}<p><b>${mine.filter(f => f.st !== 2).length}</b> frelons prêts${mine.some(f => f.st === 2) ? ` · ${mine.filter(f => f.st === 2).length} en réparation` : ''}</p><p class="${(b.buf.obus || 0) > 0 || F.s.tir > 0 ? 'muted' : 'warn'}">${(b.buf.obus || 0) > 0 ? '' : 'Il leur faut des obus. '}${b.buf.obus || 0} <i data-ic="obus"></i></p><p class="muted">${t ? `En chasse : ${NEST_NAME[t.lv]}.` : 'Ils défendent à 20 cases. Pour attaquer, touche un nid sur la carte.'}</p>${this.elecHtml(b)}${this.logicHtml(b)}`; }
    if (d.kind === 'aura') { const on = this.sim.auraOn(b); return `<p class="${on ? 'unl' : 'warn'}">${on ? `En marche : ${this.sim.auraR(b.type)} cases tout autour.` : d.fuel ? 'Éteint : apporte-lui son carburant (sentier ou drones).' : 'Arrêté : il lui faut du courant.'}</p>${d.fuel ? `<p class="muted">Réserve : ${(Object.keys(d.fuel) as ItemId[]).map(k => `${b.buf[k] || 0} <i data-ic="${k}"></i>`).join(' ')}</p>` : ''}${d.elec ? this.elecHtml(b) : ''}`; }
    if (d.kind === 'sat') { const n = this.sim.s.buildings.filter(o => o.type === b.type).length; return `<p class="${!d.elec || this.sim.elecK(b) > 0.5 ? 'unl' : 'warn'}">${!d.elec || this.sim.elecK(b) > 0.5 ? 'Il veille, pour tous tes mondes.' : 'Il lui faut du courant.'}</p>${d.sat === 'beam' ? `<p>Envoie 4 000 ⚡ aux Rectennas de la Terre.</p>` : d.sat === 'eye' ? '' : `<p class="muted">${n} en orbite ; trois au plus comptent.</p>`}${d.elec ? this.elecHtml(b) : ''}`; }
    if (d.beam) return `<p>Reçoit <b>${dec(this.sim.genOut(b))}</b> / ${fmt(d.elecOut!)} ⚡ du ciel${this.sim.genOut(b) < 1 ? ' — <span class="warn">aucun Miroir solaire en orbite (🌍)</span>' : ''}</p><p class="muted">${this.sim.elecInfo(b).linked ? `Réseau : ${dec(this.sim.elecInfo(b).supply)} ⚡ pour ${dec(this.sim.elecInfo(b).demand)} ⚡ demandés.` : '<span class="warn">Pas branché : pose un poteau à moins de 3 cases.</span>'}</p>`;
    if (d.kind === 'server') { const w = Math.round(this.sim.waterSat(b) * 100); return `<p>Donne <b>${dec(this.sim.calcOf(b))}</b> / ${d.calcOut} 🖥${w < 100 ? ` · <span class="warn">eau ${w} % : il chauffe, relie-le à une source</span>` : ''}</p>${this.elecHtml(b)}<p class="muted">Toute la vallée : <b>${fmt(Math.floor(this.sim.calcIn))}</b> 🖥 pour ${this.sim.calcOut} demandés (1 par programme, 1 par machine servie, ${BUILDINGS.ruche.calc} par ruche).</p>`; }
    if (d.kind === 'hive') { const h = this.sim.hiveInfo(b); return `${h ? `<p><b>${h.busy}</b> / ${h.total} drones en vol · ${h.served} bâtiment${h.served > 1 ? 's' : ''} servi${h.served > 1 ? 's' : ''}${h.hives > 1 ? ` · ${h.hives} ruches ensemble` : ''}</p><p class="${h.camp ? 'muted' : 'warn2'}">${h.camp ? `Le camp est dans la zone : tout part de ses réserves et y revient. Chaque drone porte ${this.sim.droneLoad()} objets.` : 'Le camp est hors de la zone : les drones vont seulement des coffres d\'offre aux coffres de demande et aux machines. Pose des ruches de proche en proche pour le rejoindre.'}</p>${h.total && h.busy >= h.total ? '<p class="warn2 tiny">Tous les drones sont pris : une ruche de plus irait plus vite.</p>' : ''}` : ''}${this.elecHtml(b)}<p class="muted tiny">Touche une machine de la zone, puis « 🛸 Servie par drones ».</p>`; }
    if (d.kind === 'ask' || d.kind === 'offer') { const n = Object.values(b.buf).reduce((a, v) => a + (v || 0), 0); return `<p>Contient ${n} / ${d.cap} : ${(Object.entries(b.buf) as [ItemId, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' ') || 'rien'}</p>${!this.sim.netOf(b) ? '<p class="warn">Hors de portée d\'une ruche à drones.</p>' : d.kind === 'ask' && !b.f ? '<p class="warn">Choisis la ressource à demander.</p>' : ''}`; }
    if (d.sun) return `<p>Donne <b>${dec(this.sim.genOut(b))}</b> / ${d.elecOut} ⚡ · soleil ${Math.round(this.sim.sunK() * 100)} %</p><p class="muted">${this.sim.elecInfo(b).linked ? `Réseau : ${dec(this.sim.elecInfo(b).supply)} ⚡ pour ${dec(this.sim.elecInfo(b).demand)} ⚡ demandés.` : '<span class="warn">Pas branché : pose un poteau à moins de 3 cases.</span>'}</p>`;
    if (d.kind === 'harp') return `<p>Donne <b>${dec(this.sim.harpOut(b))}</b> ✨ par seconde${d.elec ? '' : ` · ligne captée : ${Math.round((b.n ?? this.sim.ley(b.type, b.x, b.y)) * 100)} %`}</p>${this.elecHtml(b)}<p class="muted">Réserve de la vallée : ${fmt(Math.floor(s.mana || 0))} / ${fmt(this.sim.manaCap())}.</p>`;
    if (d.kind === 'pool') return `<p>Réserve de la vallée : <b>${fmt(Math.floor(s.mana || 0))}</b> / ${fmt(this.sim.manaCap())} ✨ (dont +${fmt(d.manaCap!)} ici).</p>`;
    if (d.kind === 'golems') return `<p>${this.sim.manaK > 0.3 ? `<span class="unl">Éveillés : +${d.golems} bâtisseurs qui ne mangent rien.</span>` : '<span class="warn">Endormis : le mana manque.</span>'}</p>`;
    if (d.kind === 'portal') {
      const ps = this.sim.portals().filter(p => p !== b), nm = (p: Building) => `Portail en ${p.x}, ${p.y}${p.pl !== undefined && p.pl !== b.id ? ' (déjà lié)' : ''}`;
      return `<div class="filt"><span class="muted">Jumeau</span><select data-portal="1"><option value="">— aucun —</option>${ps.map(p => `<option value="${p.id}" ${b.pl === p.id ? 'selected' : ''}>${nm(p)}</option>`).join('')}</select></div><p>${b.pl === undefined ? '<span class="warn">Seul : pose un second portail, ou choisis son jumeau.</span>' : 'Ce qui entre ici sort par la flèche de son jumeau, et l\'inverse.'}${b.q?.length ? ` · ${b.q.length} en attente` : ''}</p>`;
    }
    if (d.kind === 'cooler') { const ws = Math.round(this.sim.waterSat(b) * 100); return `<p>Eau : <b>${ws} %</b>${ws < 100 ? ' — <span class="warn">relie-la à une source par des canaux</span>' : ''}</p><p class="muted">Elle refroidit tous les réacteurs qu'elle touche.</p>`; }
    if (d.kind === 'silo') return `<p>Contient <b>${fmt(b.buf.dechet || 0)}</b> / ${fmt(d.cap!)} <i data-ic="dechet"></i>. Un déchet s'éteint toutes les 2 minutes.</p>${why}`;
    if (d.kind === 'pole' || d.kind === 'gen' || d.kind === 'accu' || d.kind === 'lamp') {
      const e = this.sim.elecInfo(b), net = e.linked ? `Réseau : <b>${dec(e.supply)}</b> ⚡ disponibles pour <b>${dec(e.demand)}</b> ⚡ demandés${e.demand ? ` (tension ${Math.round(e.sat * 100)} %)` : ''}.` : '<span class="warn">Pas branché : pose un poteau à moins de 3 cases.</span>';
      const fuel = d.fuel ? `<p class="muted">Foyer : ${(Object.keys(d.fuel) as ItemId[]).map(k => `${b.buf[k] || 0} <i data-ic="${k}"></i>`).join(' ')}${b.prog <= 0 && !Object.keys(b.buf).length ? ' — <b>amène-lui du carburant (sentier ou drones)</b>' : ''}${d.water ? ` · eau ${Math.round(this.sim.waterSat(b) * 100)} %` : ''}</p>` : '';
      const me = d.kind === 'gen' ? `<p>Donne <b>${dec(this.sim.genOut(b))}</b> / ${d.elecOut} ⚡${d.wind ? ` (vent : ${Math.round(this.sim.wind() * 100)} %)` : ''}</p>` : d.kind === 'accu' ? `<p>Chargée à <b>${Math.round((b.prog || 0) / d.store! * 100)} %</b> (${fmt(Math.round(b.prog || 0))} / ${fmt(d.store!)})</p>` : d.kind === 'lamp' ? `<p>${e.sat >= 0.5 ? '<span class="unl">Allumé : +10 logements, naissances +5 %.</span>' : '<span class="warn">Éteint : il manque du courant.</span>'}</p>` : '';
      return `${me}${fuel}<p>${net}</p>`;
    }
    if (d.kind === 'boiler') {
      const h = Math.round((b.h || 0) * 100), wi = this.sim.waterInfo(b), si = this.sim.steamInfo(b), fuel = (b.buf.charbon || 0) + (b.buf.coke || 0);
      return `<div class="req heat"><span>♨ Pression</span><div class="bar"><div style="width:${h}%"></div><span>${h} % · donne ${dec(this.sim.boilerOut(b))} ♨</span></div></div>
        <p class="muted">Foyer : ${b.buf.charbon || 0} <i data-ic="charbon"></i> ${b.buf.coke || 0} <i data-ic="coke"></i>${fuel ? '' : ' — <b>amène-lui du charbon ou du coke par sentier</b>'} · eau ${Math.round(wi.sat * 100)} %${wi.sat < 1 ? ' (relie-la à un canal)' : ''}</p>
        <p class="muted">Réseau : ${dec(si.supply)} ♨ donnés pour ${dec(si.demand)} ♨ demandés${si.demand && si.sat > 1 ? ` · surpression ×${dec(Math.min(1.25, si.sat))}` : ''}</p>`;
    }
    if (d.kind === 'depot') {
      const c = b.car, n = Object.values(b.buf).reduce((a, v) => a + (v || 0), 0), load = c ? Object.values(c.load).reduce((a, v) => a + (v || 0), 0) : 0;
      const who = haulOf(d).fly ? 'L\'avion' : d.haul ? 'Le camion' : 'La caravane';
      const st = !c || (c.ph === 'retour' && c.t <= 0) ? (n ? `${who} charge.` : `${who} attend qu'on apporte quelque chose.`) : c.ph === 'aller' ? `${who} porte ${load} objets vers le camp (arrivée dans ${Math.ceil(c.t)} s).` : c.ph === 'camp' ? `${who} attend de la place au camp.` : `${who} revient (dans ${Math.ceil(c.t)} s).`;
      const dd = this.sim.depotDist(b);
      if (!isFinite(dd)) return `<p class="warn">Pas de piste jusqu'au camp : la caravane ne passe ni les montagnes, ni l'eau profonde (pose un pont), ni les éboulis.</p><p class="muted">En attente : ${n} / ${haulOf(d).cap}</p>`;
      return `<p>${st}</p><p class="muted">En attente : ${n} / ${haulOf(d).cap} · ${Math.round(dd)} cases ${haulOf(d).fly ? 'à vol d\'oiseau' : 'de piste (elle contourne les montagnes ; les sentiers l\'accélèrent)'}${c?.dry ? ' · <b class="warn">sans essence, trois fois plus lent</b>' : ''} · au mieux <b>${dec(this.sim.depotRate(b))}</b> objets / min</p>${(Object.entries(b.buf) as [ItemId, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' ')}`;
    }
    if (d.kind === 'extractor') {
      const dk = this.sim.digOf(b), pi = d.power ? this.sim.powerInfo(b) : null;
      const dig = d.dig && b.res ? `<p class="${dk < 1 ? 'warn' : 'muted'}">${dk < 1 ? `Veine trop dure pour cette mine : ×${dec(dk)}. Remplace-la par une mine plus forte (elle se pose par-dessus).` : `Vitesse selon la dureté : ×${dec(dk)}`}</p>` : '';
      const pw = pi ? `<p class="${pi.sat < 1 ? 'warn' : 'muted'}">Force : ${Math.round(pi.sat * 100)} %${pi.sat < 1 ? ' — relie-la à un moulin par des arbres de transmission' : ''}</p>` : '';
      return `<p>${d.family === 'bucheron' ? `${b.n || 0} arbre${(b.n || 0) > 1 ? 's' : ''} autour` : d.radius ? `${b.n || 0} case${(b.n || 0) > 1 ? 's' : ''} de gisement` : `Gisement ${'★'.repeat(b.n || 0)}`} · <b>${dec(this.sim.rate(b) * 60)}</b> <i data-ic="${b.res || 'bois'}"></i> / min</p>${dig}${pw}${this.steamHtml(b)}${this.elecHtml(b)}${this.runeHtml(b)}${this.logicHtml(b)}${why}`;
    }
    if (d.kind === 'machine') {
      const r = this.sim.rec(b), h = Math.round((b.h || 0) * 100);
      const pick = d.recipes ? `<div class="filt"><span class="muted">Modèle</span>${d.recipes.map((x, k) => `<button data-ri="${k}" class="${(b.ri ?? 0) === k ? 'on' : ''}" title="${ITEMS[x.output].name}"><i data-ic="${x.output}"></i>${d.recipes!.length <= 6 || (b.ri ?? 0) === k ? ` ${ITEMS[x.output].name}` : ''}</button>`).join('')}</div>` : '';
      const heat = d.heat ? `<div class="req heat"><span>🔥 Chaleur</span><div class="bar"><div style="width:${h}%"></div><span>${h} %${h < 100 ? (b.why === 'need' || b.why === 'full' ? ' · refroidit' : ' · chauffe') : ' · brûlant'}</span></div></div><p class="muted tiny">Froid, il tourne à 15 %. Ne le laisse jamais manquer de minerai ni de charbon.</p>` : '';
      const wi = d.water ? this.sim.waterInfo(b) : null, ws = wi ? Math.round(wi.sat * 100) : 0;
      const water = wi ? `<div class="req heat water"><span>💧 Eau</span><div class="bar"><div style="width:${ws}%"></div><span>${ws} %${wi.demand ? ` · réseau ${dec(wi.supply)}/s pour ${dec(wi.demand)}/s` : ' · pas relié'}</span></div></div>${ws < 100 ? `<p class="muted tiny">${wi.demand ? 'Pas assez d\'eau : ajoute une noria ou un puits sur ce réseau.' : 'Relie-le à une noria ou un puits par des canaux.'} Sans eau, il tourne à 10 %.</p>` : ''}` : '';
      const pi = d.power ? this.sim.powerInfo(b) : null, ps = pi ? Math.round(pi.sat * 100) : 0;
      const power = pi ? `<div class="req heat power"><span>⚙ Force</span><div class="bar"><div style="width:${ps}%"></div><span>${ps} %${pi.demand ? ` · réseau ${dec(pi.supply)} pour ${dec(pi.demand)}` : ' · pas relié'}</span></div></div>${ps < 100 ? `<p class="muted tiny">${pi.demand ? 'Pas assez de force : ajoute un moulin sur ce réseau.' : 'Relie-la à un moulin par des arbres de transmission.'} Sans force, elle s'arrête.</p>` : ''}` : '';
      return `${pick}${this.recipeHtml(b.type, r)}${heat}${water}${power}${this.steamHtml(b)}${this.elecHtml(b)}${d.mana ? `<p class="${this.sim.manaK < 1 ? 'warn' : 'muted'}">✨ Boit ${dec(d.mana)} de mana par seconde${this.sim.manaK < 1 ? ' : il en manque, elle ralentit' : ''}.</p>` : ''}${this.runeHtml(b)}${this.logicHtml(b)}<p class="muted">${dec(this.sim.rate(b) * 60)} / min${Object.keys(r.inputs).length ? ` · en attente : ${(Object.keys(r.inputs) as ItemId[]).map(k => `${b.buf[k] || 0} <i data-ic="${k}"></i>`).join(' ')}` : ''}</p>${why}`;
    }
    const lv = d.kind === 'split' || d.kind === 'sorter' || d.kind === 'junction' || d.kind === 'bridge'
      ? `<p class="muted">Va toujours au rythme du sentier qui l'alimente : ${dec(((d.kind === 'junction' ? (b.ja?.v || b.jb?.v) : b.v) || this.sim.outSpeed(b)) * this.sim.mult('path'))} case/s.</p>` : '';
    if (d.kind === 'path') return `<p>Vitesse : ${dec((d.speed || 1) * this.sim.mult('path'))} case/s${b.item ? ` · porte <i data-ic="${b.item}"></i>` : ''}</p>`;
    if (d.kind === 'split') return `<p>Répartit à tour de rôle entre les 3 autres côtés.${b.item ? ` Porte <i data-ic="${b.item}"></i>` : ''}</p>${lv}`;
    if (d.kind === 'unloader') return `<p>${!this.sim.touchesCamp(b) ? '<span class="warn">Pas collée au camp (ni à un grenier relié).</span>' : !b.f ? '<span class="warn">Choisis la ressource à sortir.</span>' : `Sort <i data-ic="${b.f}"></i> au rythme du sentier qu'elle remplit : ${dec(this.sim.outSpeed(b) * 60)} / min au plus.`}</p>${this.logicHtml(b)}${why}`;
    if (d.kind === 'junction') return `<p>Ce qui entre ressort tout droit en face.</p>${lv}`;
    if (b.type === 'tropplein') return `<p>Tout va tout droit ; si la voie est bouchée, le surplus part sur les côtés.</p>${lv}`;
    if (d.kind === 'sorter') return `<p>${b.f ? `<i data-ic="${b.f}"></i> tout droit, le reste sur les côtés.` : '<span class="warn">Choisis la ressource qui va tout droit (sinon tout part sur les côtés).</span>'}</p>${lv}`;
    if (d.kind === 'bridge') { const o = this.sim.bridgeLink(b); return `<p>${o ? `Reliée à la passerelle ${Math.abs(o.x - b.x) + Math.abs(o.y - b.y)} cases plus loin.` : 'Sortie de passage (ou pose une autre passerelle dans le même sens, jusqu\'à 4 cases devant).'}${b.q?.length ? ` · ${b.q.length} en attente` : ''}</p>${lv}`; }
    if (d.kind === 'grenier') return `<p>${this.sim.linkedGreniers().has(b) ? `Relié au camp : +${d.room} de place.` : '<span class="warn">Pas relié au camp : colle-le au camp ou à un grenier relié.</span>'}</p>`;
    if (d.kind === 'store') { const n = Object.values(b.buf).reduce((a, v) => a + (v || 0), 0); return `<p>Contient ${n} / ${d.cap || RESERVE_CAP} : ${(Object.entries(b.buf) as [ItemId, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' ') || 'rien'}</p>${why}`; }
    if (d.kind === 'site') { const st = this.sim.stageDef; return st?.site ? `<p>${(Object.entries(st.site.need) as [ItemId, number][]).map(([k, v]) => `<i data-ic="${k}"></i> ${s.delivered[k] || 0}/${v}`).join(' · ')}</p>` : '<p class="unl">Achevé : le monument se dresse, pour toujours.</p>'; }
    if (d.kind === 'mill' && d.fuel) { const pi = this.sim.powerInfo(b); return `<p>Fournit <b>${dec(this.sim.millOut(b))}</b> / ${d.powerOut} ⚙ · réservoir : ${b.buf.essence || 0} <i data-ic="essence"></i>${b.prog <= 0 && !b.buf.essence ? ' — <b>amène-lui de l\'essence</b>' : ''}</p><p class="muted">Réseau : ${dec(pi.supply)} ⚙ pour ${dec(pi.demand)} ⚙ demandés.</p>`; }
    if (d.kind === 'axle' || d.kind === 'mill') {
      const pi = this.sim.powerInfo(b), out = d.kind === 'mill' ? this.sim.millOut(b) : 0;
      const mill = d.kind === 'mill' ? `<p>Fournit <b>${dec(out)}</b> de force${d.wind ? ` (vent : ${Math.round(this.sim.wind() * 100)} %)` : d.water ? ` (eau : ${Math.round(this.sim.waterSat(b) * 100)} %${this.sim.waterSat(b) < 1 ? ' — relie-le à une noria par des canaux' : ''})` : ''}.</p>` : '';
      return `${mill}<p>${pi.supply || pi.demand ? `Réseau de force : les moulins fournissent <b>${dec(pi.supply)}</b>, les machines demandent <b>${dec(pi.demand)}</b>${pi.demand ? ` (${Math.round(pi.sat * 100)} % servi)` : ''}.` : 'Pas encore relié à un réseau de force.'}</p>`;
    }
    if (d.kind === 'ouvrage') { const c = this.sim.chapter(), lv = this.sim.olv, w = this.sim.s.wid!; return `<p><b>Chapitre ${Math.min(MAX_CH, lv + 1)} / ${MAX_CH}</b>${c ? ` : ${c.name}` : ' : achevé'}</p>${CHAPTERS[w].slice(0, lv).map(q => `<p class="unl tiny">✓ ${q.gift}</p>`).join('')}${c ? `<p class="muted">Il attend : ${(Object.entries(this.sim.ouvLeft()) as [ItemId, number][]).map(([k, v]) => `${fmt(v)} <i data-ic="${k}"></i>`).join(' ')}</p><p class="tiny">Ensuite : ${c.gift}</p>` : ''}`; }
    if (d.kind === 'canal' || d.kind === 'well' || d.kind === 'fountain') {
      const wi = this.sim.waterInfo(b);
      const link = d.kind === 'well' && (d.elec || d.steam || d.power) ? ` · elle donne ${dec(d.waterOut! * this.sim.wellK(b))} / ${d.waterOut}` : d.kind === 'canal' && d.reach ? ` · arrose tout à ${d.reach} cases` : d.kind === 'canal' && d.range ? ` · ${this.sim.aqueductLinks(b).length} arche(s)` : '';
      const net = wi.supply || wi.demand ? `Réseau : les sources donnent <b>${dec(wi.supply)}</b>/s, on demande <b>${dec(wi.demand)}</b>/s${wi.demand ? ` (${Math.round(wi.sat * 100)} % servi)` : ''}.` : 'Pas encore relié à un réseau d\'eau.';
      const fx = d.kind === 'fountain' ? `<p>${wi.sat >= 0.5 ? '<span class="unl">Arrosée : +8 logements, naissances +30 %.</span>' : '<span class="warn">Pas assez d\'eau : elle ne donne rien.</span>'}</p>` : '';
      return `<p>${net}${link}</p>${fx}`;
    }
    if (d.kind === 'house') return `<p>Abrite <b>${fmt((d.housing || 0) * floors(b))}</b> villageois. Le village : ${s.pop.n} / ${this.sim.housing()} logements.</p>`;
    if (d.kind === 'ruin' && b.ruin) {
      const pl = PLACES[b.ruin], got = s.ruins[b.ruin] || {}, done = s.restored.includes(b.ruin);
      return `<p><b>${pl.name}</b> — ${pl.city ? `œuvre d'un autre monde : ${pl.era}` : `vestige d'${pl.era}`}.</p><p class="muted">${pl.desc}</p>${done ? `<p class="unl">Restauré : ${pl.done}</p>` : `<p>À restaurer, en amenant par des sentiers :</p>${(Object.entries(pl.need) as [ItemId, number][]).map(([k, v]) => `<div class="req"><i data-ic="${k}"></i><div class="bar"><div style="width:${Math.min(100, (got[k] || 0) / v * 100)}%"></div><span>${fmt(got[k] || 0)} / ${fmt(v)}</span></div><span></span></div>`).join('')}<p class="muted">Une fois restauré : ${pl.done}</p>`}`;
    }
    if (d.kind === 'hub') {
      const work = s.units.filter(u => u.ph === 'work' || u.ph === 'go').length, p = s.pop, food = this.sim.meals();
      return `<p>Villageois : <b>${p.n}</b> / ${this.sim.housing()} logements · ils mangent ${dec(p.n * this.sim.eatRate() * 60)} repas/min (1 baie = 1 repas, 1 pain = 3) · vivres : ${fmt(this.sim.meals())} repas${this.sim.meals() < 1 ? ' — <span class="warn">plus rien à manger : la famine guette !</span>' : ''}. ${p.n >= this.sim.housing() ? 'Plus de logement libre : construis des huttes (⛺ Clan).' : food >= 25 ? 'Une naissance arrive bientôt.' : 'Il faut des vivres (baies ou pain) pour qu\'une famille s\'agrandisse.'}</p>
        <p>Bâtisseurs : <b>${s.units.length}</b> (${work} au travail), jusqu'à ${this.sim.builderStats().range} cases du camp ou d'une maison · travaux en attente : ${this.sim.pendingJobs()}</p>
        <p>Place : <b>${fmt(this.sim.cap())}</b> par ressource (${this.sim.linkedGreniers().size} grenier${this.sim.linkedGreniers().size > 1 ? 's' : ''}). Bâtisseurs : <b>${s.units.length}</b> (${work} au travail) · travaux en attente : ${this.sim.pendingJobs()}</p>`;
    }
    return '';
  }

  // -------------------------------------------------------------------------------------- messages
  /** Message qui reste affiché et se met à jour (avancement d'un calcul) ; null pour l'enlever. */
  private progEl?: HTMLDivElement;
  progress(msg: string | null) {
    if (msg === null) { this.progEl?.remove(); this.progEl = undefined; return; }
    if (!this.progEl) { this.progEl = document.createElement('div'); this.progEl.className = 'toast'; $('toasts').appendChild(this.progEl); }
    this.progEl.textContent = msg;
  }
  toast(msg: string, ms = 3000) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, ms);
    while ($('toasts').children.length > 3) $('toasts').firstChild!.remove();
  }
  modal(html: string, buttons: [string, () => void, boolean?][]) {
    const m = $('modal'); m.onclick = null;
    m.innerHTML = `<div class="mbox">${html}<div class="row brow"></div></div>`;
    const row = m.querySelector('.brow')!;
    for (const [l, fn, main] of buttons) { const b = document.createElement('button'); b.textContent = l; if (main) b.className = 'main'; b.onclick = () => { m.style.display = 'none'; this.modalTick = null; fn(); }; row.appendChild(b); }
    fillIcons(m); m.style.display = 'flex';
  }
  private modalTick: (() => void) | null = null;
  private closeModal() { $('modal').style.display = 'none'; this.modalTick = null; }
  /** Bilan de la production pendant l'absence. */
  offlineReport(seconds: number, gained: Cost) {
    if (seconds < 60) return;
    const list = (Object.entries(gained) as [ItemId, number][]), cap = this.sim.cap(), s = this.sim.s;
    const full = ITEM_ORDER.filter(k => (s.stock[k] || 0) >= cap);
    this.modal(`<h2>Pendant ton absence</h2><p class="muted">Tu es parti ${dur(seconds)}${seconds >= (12 + this.sim.cityBonus('offline')) * 3600 ? ` (au plus ${12 + this.sim.cityBonus('offline')} h comptées)` : ''}. Sans toi, l'usine tourne au ralenti : ${Math.round(OFFLINE_RATE * 100)} % de sa production.</p>
      ${list.length ? `<div class="gain">${list.slice(0, 12).map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${fmt(v)}</span>`).join('')}</div>` : '<p>Rien n\'est arrivé au camp : relie tes bâtiments au camp par des sentiers.</p>'}
      ${full.length && !s.devInf ? `<p class="warn">Réserves pleines : ${full.slice(0, 5).map(k => ITEMS[k].name.toLowerCase()).join(', ')}${full.length > 5 ? ` et ${full.length - 5} autres` : ''}. Des greniers collés au camp donnent plus de place.</p>` : ''}
      ${s.research ? `<p>✦ Découverte choisie : <b>${TECH[s.research].name}</b> (${Math.floor(this.sim.techProgress(s.research) * 100)} %) — le surplus du camp lui est allé.</p>` : full.length ? '<p class="muted">Astuce : choisis une découverte dans ✦ Savoir, le surplus du camp ira vers elle au lieu d\'être perdu.</p>' : ''}`,
    [['Reprendre', () => {}, true]]);
  }
  stageDone(title: string, story: string, unlocks: string) {
    this.modal(`<h2>Étape franchie !</h2><p><b>${title}</b></p><p>${story}</p><p class="unl">Nouveau : ${unlocks}</p>`, [['Continuer', () => {}, true]]);
  }
  found(id: PlaceId) {
    const p = PLACES[id];
    this.modal(`<h2>${p.city ? '🌟 Cité perdue' : p.source ? '⚠ La source du péril' : p.wonder ? '★ Merveille' : 'Ruine découverte'} : ${p.name}</h2><p class="muted">${p.city ? `Œuvre d'un autre monde : ${p.era}.` : `Vestige d'${p.era}.`}</p><p>${p.desc}</p><p>Pour ${p.source ? 'la dompter' : 'la restaurer'}, amène-lui par des sentiers : ${(Object.entries(p.need) as [ItemId, number][]).map(([k, v]) => `<span class="cost"><i data-ic="${k}"></i>${v}</span>`).join(' ')}</p><p class="unl">Une fois ${p.source ? 'domptée' : 'restaurée'} : ${p.done}</p>`, [['Compris', () => {}, true]]);
  }
  /** Bouton de monture : visible dès que le cheval est débloqué ; montre ce qu'on choisirait en le touchant. */
  renderMount() {
    const b = $('bMount'), st = this.sim.heroStats();
    b.style.display = st.hasHorse || st.hasBalloon ? '' : 'none';
    // le bouton montre la monture actuelle ; le toucher passe à la suivante
    const t = st.shuttle ? '🚀' : st.dragon ? '🐉' : st.plane ? '✈️' : st.balloon ? '🎈' : st.horse ? '🐎' : '🚶'; if (b.textContent !== t) { b.textContent = t; b.title = 'Monture : à pied, à cheval' + (st.hasBalloon ? ', en ballon' : '') + (st.hasPlane ? ', en avion' : '') + (st.hasDragon ? ', à dos de dragon' : '') + (st.hasShuttle ? ', en navette' : '') + ' (touche pour changer)'; }
  }
  /** Un éboulis bouche le col d'une région : le dégager quand l'âge est venu. */
  col(id: BiomeId) {
    const b = BIOMES[id], c = this.sim.canClear(id), cost = Object.entries(b.clear) as [ItemId, number][];
    const when = PROJECTS[b.age] ? PROJECTS[b.age].age : 'un âge à venir';
    this.modal(`<h2>Col vers ${b.name}</h2><p>Un éboulement bouche le passage. ${b.desc}</p>
      ${this.sim.s.project < b.age ? `<p class="warn">On ne pourra le dégager qu'à partir de ${when.toLowerCase()}.</p>` : ''}
      ${cost.length ? `<p>Pour déblayer : ${cost.map(([k, v]) => `<span class="cost" data-k="${k}" data-v="${v}"><i data-ic="${k}"></i><b class="have"></b>/${fmt(v)}</span>`).join(' ')}</p>` : '<p class="muted">Cette région s\'ouvrira dans une prochaine version du jeu.</p>'}
      <p class="muted">Une fois le col ouvert, toute la région devient le territoire du clan : ton chef peut y aller, et il faudra y bâtir une hutte pour que tes bâtisseurs y travaillent.</p>`,
      c.ok ? [['Plus tard', () => {}], ['Dégager le col', () => this.clearCol(id), true]] : [['Compris', () => {}, true]]);
  }
  private clearCol(id: BiomeId) {
    if (!this.sim.clearCol(id)) { this.toast(this.sim.canClear(id).why || 'Impossible'); sfx.deny(); return; }
    sfx.stage(); this.scene.syncGates(); this.changed();
    this.toast(`Le col est dégagé : en route vers ${BIOMES[id].name} !`, 4500);
  }
  /** Le chef entre dans une région : on la présente la première fois. */
  region(id: BiomeId) {
    const k = `reg_${id}`; if (this.sim.s.hints[k]) return; this.sim.s.hints[k] = true;
    const b = BIOMES[id];
    this.modal(`<h2>${b.name[0].toUpperCase() + b.name.slice(1)}</h2><p>${b.desc}</p><p class="muted">Pour exploiter la région, bâtis une hutte près des gisements : tes bâtisseurs partent des maisons. Puis ramène les ressources au camp par de longs sentiers (une réserve en chemin aide).</p>`, [['Explorer', () => {}, true]]);
  }
  /** Carte du monde : ce qui a été découvert, les régions, les cols ; toucher un endroit découvert y envoie la vue. */
  private mapLayer: 'terrain' | 'gisements' | 'usine' = 'terrain';
  /** Carte du monde : cadrée sur ce qui est découvert, qu'on fait glisser et qu'on zoome ; trois vues (terrain, gisements, usine). */
  openMap() {
    const sim = this.sim, w = sim.w, h = sim.s.hero, camp = sim.camp, m = $('modal');
    // fenêtre : ce qu'on a découvert (et le camp, le chef), avec une marge ; 768 cases au plus, autour du chef
    let x0 = Math.min(camp.x, h.x) - 30, x1 = Math.max(camp.x, h.x) + 30, y0 = Math.min(camp.y, h.y) - 30, y1 = Math.max(camp.y, h.y) + 30; const rv = sim.s.reveal;
    for (let k = 0; k < rv.length; k += 3) { const r = rv[k + 2] + 6; x0 = Math.min(x0, rv[k] - r); x1 = Math.max(x1, rv[k] + r); y0 = Math.min(y0, rv[k + 1] - r); y1 = Math.max(y1, rv[k + 1] + r); }
    for (const p of sim.rumors()) { x0 = Math.min(x0, p.x - 12); x1 = Math.max(x1, p.x + 17); y0 = Math.min(y0, p.y - 12); y1 = Math.max(y1, p.y + 17); }
    if (w.kind === 'cercle') { x0 = 0; y0 = 0; x1 = MW; y1 = MH; }
    const wide = Math.min(768, MW), cx0 = x1 - x0 > wide ? h.x : (x0 + x1) / 2, cy0 = y1 - y0 > wide ? h.y : (y0 + y1) / 2, nw = Math.floor(Math.min(wide, x1 - x0)), nh = Math.floor(Math.min(wide, y1 - y0));
    const ox = Math.round(Math.max(0, Math.min(MW - nw, cx0 - nw / 2))), oy = Math.round(Math.max(0, Math.min(MH - nh, cy0 - nh / 2)));
    const pal: Record<number, number[]> = w.planet ? Object.fromEntries(Array.from({ length: 17 }, (_, k) => [k, groundRgb(k)])) : { 0: [85, 105, 47], 1: [134, 118, 74], 2: [194, 176, 128], 3: [62, 116, 134], 4: [36, 80, 106], 5: [66, 90, 40], 6: [120, 110, 94], 7: [176, 172, 164], 8: [154, 90, 58], 9: [62, 74, 42], 10: [210, 184, 120], 11: [226, 232, 236], 12: [62, 58, 58], 13: [46, 68, 32], 14: [160, 154, 90], 15: [70, 62, 54], 16: [150, 146, 136] };
    const seen = sim.seen.window(ox, oy, nw, nh), hex3 = (c: string) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
    const nodeCol: number[][] = [[]]; for (const n of Object.keys(NODES) as NodeId[]) nodeCol[NODE_IDS.indexOf(n) + 1] = hex3(ITEMS[NODES[n].gives].color).map(v => Math.min(255, v * 1.2 + 24));
    const c = document.createElement('canvas'); c.width = nw; c.height = nh; const g = c.getContext('2d')!;
    const lab = new Map<number, [number, number, number]>(), found = new Set<number>(); // région → somme x, somme y, nombre de cases vues
    for (let y = 0; y < nh; y += 4) for (let x = 0; x < nw; x += 4) if (seen[y * nw + x]) { const r = w.region.get((oy + y) * MW + ox + x); if (r) { const l = lab.get(r) || [0, 0, 0]; l[0] += ox + x; l[1] += oy + y; l[2]++; lab.set(r, l); } }
    const paint = () => {
      const im = g.createImageData(nw, nh), d = im.data, L = this.mapLayer; found.clear();
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
        const o = (y * nw + x) * 4; let col = [24, 26, 31]; if ((x + y) % 7 === 0) col = [27, 30, 35];
        if (seen[y * nw + x]) {
          const i = (oy + y) * MW + ox + x, n = w.node.get(i); col = pal[w.ground.get(i)] || pal[0]; if (n === 1) col = [34, 64, 30];
          const k = 0.93 + 0.14 * ((x * 7 + y * 13) % 5) / 4, dim = L === 'terrain' ? k : 0.42 * k; col = col.map(v => v * dim);
          if (L === 'gisements' && n > 1 && !w.hidden.includes(NODE_IDS[n - 1])) { col = nodeCol[n]; found.add(n); }
          if (L === 'gisements' && sim.arcane) { const ly = sim.leyCell(ox + x, oy + y); if (ly) col = [col[0] * 0.6 + 30 * ly, col[1] * 0.6 + 50 * ly, Math.min(255, col[2] * 0.6 + 80 * ly)]; }
        }
        if (sim.flora && seen[y * nw + x]) { const sp = sim.flora.sporeAt(ox + x, oy + y), q = Math.min(0.55, sp / 260); if (q > 0.02) col = [col[0] * (1 - q) + 214 * q, col[1] * (1 - q) + 226 * q, col[2] * (1 - q) + 60 * q]; }
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
      }
      g.putImageData(im, 0, 0); const CC: Record<string, string> = { recolte: '#8ad060', transport: '#c8b890', energie: '#60c0f0', ateliers: '#f0a040', clan: '#f070a0' };
      for (const b of sim.s.buildings) { const bd = BUILDINGS[b.type]; if (b.x < ox || b.y < oy || b.x >= ox + nw || b.y >= oy + nh) continue; g.fillStyle = L === 'usine' ? CC[bd.cat || 'clan'] : bd.cat === 'transport' ? '#b8a880' : '#f4dc90'; const f = footprint(b.type, b.dir); g.fillRect(b.x - ox, b.y - oy, f.w, f.h); }
      const leg = document.getElementById('mapLeg'); if (leg) { leg.innerHTML = L === 'gisements' ? [...found].sort((a, b) => a - b).map(n => { const id = NODE_IDS[n - 1]; return `<span><i style="background:rgb(${nodeCol[n].map(Math.round).join()})"></i>${NODES[id].name.replace(/^Veine d(e |')/, '').replace(/^./, q => q.toUpperCase())}</span>`; }).join('') : L === 'usine' ? CATEGORIES.map(q => `<span><i style="background:${CC[q.id]}"></i>${q.name}</span>`).join('') : `<span class="muted">${w.kind === 'cercle' ? 'La vallée au centre, six régions derrière les montagnes.' : 'Touche un endroit découvert pour y aller.'}</span>`; }
    };
    const pct = (x: number, y: number) => `left:${((x - ox) / nw * 100).toFixed(2)}%;top:${((y - oy) / nh * 100).toFixed(2)}%`, inWin = (x: number, y: number) => x >= ox && y >= oy && x < ox + nw && y < oy + nh;
    const st = sim.stageDef?.site, site = st && sim.s.buildings.find(b => b.type === st.building);
    const marks = [
      `<span class="mk camp" style="${pct(camp.x + 1.5, camp.y + 1.5)}" title="Camp">🔥</span>`, `<span class="mk hero" style="${pct(h.x, h.y)}" title="Ton chef"></span>`,
      site ? `<span class="mk" style="${pct(site.x + 2, site.y + 2)}" title="Grand chantier">🏗️</span>` : '',
      ...sim.s.buildings.filter(b => b.ruin && inWin(b.x, b.y)).map(b => `<span class="mk" style="${pct(b.x + 1.5, b.y + 1.5)}" title="${PLACES[b.ruin!].name}">${PLACES[b.ruin!].source && !sim.s.restored.includes(b.ruin!) ? '⚠️' : sim.s.restored.includes(b.ruin!) ? '🏛️' : PLACES[b.ruin!].city ? '🌟' : '🗿'}</span>`),
      ...(sim.flora ? sim.flora.s.nests.filter(q => inWin(q.x, q.y) && sim.isSeen(q.x, q.y)).map(q => `<span class="mk nid" data-nest="${q.k}" style="${pct(q.x + 0.5, q.y + 0.5)}" title="${NEST_NAME[q.lv]}">${q.lv === 6 ? '👑' : '🌵'}</span>`) : []),
      ...sim.rumors().filter(p => inWin(p.x, p.y)).map(p => `<span class="mk rumor" style="${pct(p.x + 2.5, p.y + 2.5)}" title="Une rumeur : quelque chose d'immense dort ici">❓</span>`),
      ...w.cols.filter(k => inWin(k.x, k.y)).map(k => `<span class="mk col" style="${pct(k.x + 1.5, k.y + 1.5)}" title="Col vers ${BIOMES[k.id].name}">${sim.colOpen(k.id) ? '⛰' : '🔒'}</span>`),
    ];
    // nom de chaque région, au milieu de ce qu'on en a vu (vallée fermée : au milieu de son secteur, même non vue) ; jamais l'un sur l'autre
    const labs: { x: number; y: number; n: number; html: string }[] = [];
    for (const [k, id] of BIOME_ORDER.entries()) {
      const r = k + 1; let sx = 0, sy = 0, cnt = 0;
      if (w.kind === 'cercle') { for (let y = 0; y < MH; y += 8) for (let x = 0; x < MW; x += 8) if (w.region.get(y * MW + x) === r) { sx += x; sy += y; cnt++; } }
      else { const l = lab.get(r); if (l && l[2] > 6) { sx = l[0]; sy = l[1]; cnt = l[2]; } }
      if (!cnt || !inWin(sx / cnt, sy / cnt)) continue;
      const age = PROJECTS[BIOMES[id].age]?.age || 'bientôt', nm = BIOMES[id].name.replace(/^(les|la|le) /, ''), sub = w.kind === 'cercle' ? (sim.colOpen(id) ? 'ouverte' : age) : '';
      labs.push({ x: sx / cnt, y: sy / cnt, n: cnt, html: `${nm[0].toUpperCase() + nm.slice(1)}${sub ? `<small>${sub}</small>` : ''}` });
    }
    labs.sort((a, b) => b.n - a.n); const kept: typeof labs = [];
    for (const l of labs) { for (let t = 0; t < 6 && kept.some(o => Math.abs(o.x - l.x) < nw * 0.2 && Math.abs(o.y - l.y) < nh * 0.06); t++) l.y += nh * 0.065; if (inWin(l.x, l.y)) kept.push(l); }
    m.innerHTML = `<div class="mapv"><div class="tthead"><b>${w.planet ? WORLDS[w.planet].name : 'Carte du monde'}</b><div class="ttabs">${([['terrain', 'Terrain'], ['gisements', 'Gisements'], ['usine', 'Mon usine']] as const).map(([k, n]) => `<button data-lay="${k}">${n}</button>`).join('')}</div><button id="mHome">🔥 Camp</button><button id="mHero">● Chef</button><span class="x" id="uClose">✕</span></div>
      <div class="mview" id="mView"><div class="mworld" id="mWorld" style="width:${nw}px;height:${nh}px">${marks.join('')}${kept.map(l => `<span class="mlab" style="${pct(l.x, l.y)}">${l.html}</span>`).join('')}</div></div><div class="mleg" id="mapLeg"></div></div>`;
    m.style.display = 'flex'; m.onclick = null; $('uClose').onclick = () => this.closeModal();
    const view = $('mView'), world = $('mWorld'); world.prepend(c);
    const lay = () => { m.querySelectorAll<HTMLElement>('[data-lay]').forEach(e => e.classList.toggle('on', e.dataset.lay === this.mapLayer)); paint(); };
    m.querySelectorAll<HTMLElement>('[data-lay]').forEach(e => e.onclick = () => { this.mapLayer = e.dataset.lay as typeof this.mapLayer; sfx.click(); lay(); }); lay();
    let sc = Math.min(view.clientWidth / nw, view.clientHeight / nh), tx = (view.clientWidth - nw * sc) / 2, ty = (view.clientHeight - nh * sc) / 2; const min = sc * 0.8;
    const apply = () => { world.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; world.style.setProperty('--k', String(1 / sc)); };
    const zoomAt = (k: number, cx: number, cy: number) => { const r = view.getBoundingClientRect(), fx = cx - r.left, fy = cy - r.top, ns = Math.max(min, Math.min(12, sc * k)); tx = fx - (fx - tx) * ns / sc; ty = fy - (fy - ty) * ns / sc; sc = ns; apply(); };
    const go = (x: number, y: number) => { sc = Math.max(sc, 3); tx = view.clientWidth / 2 - (x - ox) * sc; ty = view.clientHeight / 2 - (y - oy) * sc; apply(); }; apply();
    $('mHome').onclick = () => { this.closeModal(); this.scene.centerOn(camp.x + 1, camp.y + 1); }; $('mHero').onclick = () => { if (inWin(h.x, h.y)) go(h.x, h.y); };
    const pts = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0;
    view.onpointerdown = e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) moved = 0; else { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
    view.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; if (pts.size === 2) { const [a, b] = [...pts.values()]; p.x = e.clientX; p.y = e.clientY; const q = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomAt(q / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = q; moved = 99; return; } tx += e.clientX - p.x; ty += e.clientY - p.y; moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; apply(); };
    view.onpointerup = view.onpointercancel = e => {
      const one = pts.size === 1; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!one || moved > 8 || e.type === 'pointercancel') return;
      const r = view.getBoundingClientRect(), x = ox + Math.floor((e.clientX - r.left - tx) / sc), y = oy + Math.floor((e.clientY - r.top - ty) / sc); if (!inWin(x, y)) return;
      { const q = sim.flora?.nestNear(x + 0.5, y + 0.5, Math.max(3, 14 / sc)); if (q && sim.isSeen(q.x, q.y)) { this.closeModal(); this.nest(q); return; } }
      if (!sim.isSeen(x, y)) { this.toast('Endroit encore inconnu : explore avec ton chef.'); return; } this.closeModal(); this.scene.centerOn(x, y);
    };
    view.onwheel = e => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 0.85 : 1.18, e.clientX, e.clientY); };
  }
  restored(id: PlaceId) {
    const p = PLACES[id];
    const ru = p.city || p.source || p.wonder ? null : this.sim.rumors().pop(), c = this.sim.camp; // chaque vestige restauré met sur la piste d'une cité perdue
    const dir = ru ? ['l\'est', 'le sud-est', 'le sud', 'le sud-ouest', 'l\'ouest', 'le nord-ouest', 'le nord', 'le nord-est'][((Math.round(Math.atan2(ru.y - c.y, ru.x - c.x) / (Math.PI / 4)) % 8) + 8) % 8] : '';
    this.modal(`<h2>${p.name} : ${p.city ? 'la cité revit !' : p.source ? 'domptée, pour toujours !' : 'restauré !'}</h2><p>${p.done}</p>${ru ? `<p class="warn2">Sur un mur, une carte gravée montre quelque chose d'immense vers <b>${dir}</b>, à ${Math.round(Math.hypot(ru.x - c.x, ru.y - c.y) / 10) * 10} cases du camp. Un ❓ est apparu sur la carte du monde.</p>` : ''}${p.gift ? `<div class="gain">${(Object.entries(p.gift) as [ItemId, number][]).map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${v}</span>`).join('')}</div>` : ''}`, [['Magnifique', () => {}, true]]);
  }
  /** Le savoir du monde qu'on regarde (sur Terre : l'arbre du clan). */
  private openLocal() { openLocalTech({ sim: this.sim, sprite: t => this.spriteOf(t), icons: fillIcons, fmt, toast: t => this.toast(t), close: () => this.closeModal(), changed: () => this.changed(), earth: () => { this.closeModal(); this.openTech(true); }, tick: f => { this.modalTick = f; } }); }
  local(t: LTech) { this.toast(`✦ ${t.name}${t.opens ? ` : ${t.opens.map(b => BUILDINGS[b].name).join(', ')}` : ''}`, 5000); if (this.modalTick) this.modalTick(); }
  /** Un chapitre du grand ouvrage s'achève : le monde a changé. */
  chapter(lv: number) { const w = this.sim.s.wid!, c = CHAPTERS[w][lv - 1], nx = CHAPTERS[w][lv]; this.projSig = ''; if ($('modal').style.display === 'flex') { this.toast(`${WORLDS[w].icon} ${c.name} : ${c.gift}.`); this.changed(); return; } this.modal(`<h2>${WORLDS[w].icon} ${c.name}</h2><p class="story">${c.story}</p><p class="unl">${c.gift}.</p><p class="muted">${nx ? `Regarde le sol : ce monde n'est déjà plus le même. Chapitre suivant : ${nx.name}.` : `${BUILDINGS[OUVRAGE[w]].name} est achevé. ${WORLDS[w].name} ne sera plus jamais ce que tu as trouvé en arrivant.`}</p>`, [['Continuer', () => {}, true]]); this.changed(); }
  /** Un nid de Selve, touché : l'abattre, y envoyer les frelons. */
  nest(n: Nest) {
    const F = this.sim.flora!, fr = F.ready(), on = F.s.tgt === n.k, c = this.sim.camp; sfx.click();
    this.modal(`<h2>🌲 ${NEST_NAME[n.lv]}</h2><p>${n.lv === 6 ? 'Elle est plus vieille que la forêt. Tant qu\'elle tient debout, le Cœur de Selve n\'écoute personne.' : n.a > 8 ? 'Il sent tes spores. Il s\'énerve.' : 'Il dort, ou fait semblant.'}</p><div class="nspec"><div><span>Solidité</span><b>${fmt(Math.ceil(n.hp))} / ${fmt(NEST_HP[n.lv])}</b></div><div><span>Distance de l'avant-poste</span><b>${Math.round(Math.hypot(n.x - c.x, n.y - c.y))} cases</b></div><div><span>Spores autour de lui</span><b>${Math.round(F.sporeAt(n.x, n.y))}</b></div><div><span>Ce qu'il garde</span><b>${n.lv === 6 ? '2 000' : 15 * n.lv * n.lv} <i data-ic="ambre"></i> · ${120 * n.lv} <i data-ic="seve"></i></b></div><div><span>Tes frelons prêts</span><b>${fr}</b></div></div>
      <p class="muted">Trois façons de l'abattre : <b>des frelons d'acier</b> (Nid de frelons), un <b>Mortier</b> à moins de ${F.rangeOf(BUILDINGS.mortier)} cases, ou <b>ton vaisseau</b> : reste à moins de 8 cases, il tire tout seul. Abattu, un nid repousse au bout d'un quart d'heure, sauf si tu bâtis à moins de 26 cases.</p>`,
      [['Fermer', () => {}], on ? ['Rappeler les frelons', () => { F.order(undefined); this.toast('Les frelons rentrent.'); }, true] : ['⚔ Envoyer les frelons', () => { if (!F.bases0) { sfx.deny(); this.toast(this.sim.unlocked('frelonniere') ? 'Il faut un Nid de frelons (🛡 Défense), avec du courant et des obus.' : 'Il faut la découverte « Nos nids à nous » (✦).'); return; } F.order(n.k); sfx.stage(); this.toast(`${fr} frelons en route !`); }, true]]); fillIcons($('modal'));
  }
  flora(e: FloraEvent, x: number, y: number, n: number, here: boolean) {
    const c = this.cosmos.of('selve')!.camp, dir = DIRS[((Math.round(Math.atan2(y - c.y, x - c.x) / (Math.PI / 4)) % 8) + 8) % 8], pre = here ? '' : '🌲 Selve : ';
    if (e === 'attaque') { sfx.alarm(); this.toast(`${pre}⚠ ${n} bêtes arrivent, vers ${dir}`, 6000); } else if (e === 'casse') { const b = this.cosmos.of('selve')!.byId.get(n); if (Date.now() - this.brokeAt > 4000) { this.brokeAt = Date.now(); sfx.deny(); this.toast(`${pre}${b ? BUILDINGS[b.type].name : 'Un bâtiment'} hors service : il sera réparé après l'attaque`, 4000); } }
    else if (e === 'nid') { sfx.discover(); this.toast(`${pre}Nid abattu ! + ${n} ambres`, 5000); } else if (e === 'camp') { sfx.deny(); this.toast(`${pre}L'avant-poste s'est barricadé. Les bêtes s'en vont, repues. Rien n'est perdu.`, 7000); }
    else if (e === 'mere') { sfx.stage(); if (here) this.modal('<h2>La mère des nids est tombée</h2><p>Un silence, puis des oiseaux. Tu ne savais pas qu\'il y en avait.</p><p>Le <b>Cœur de Selve</b> t\'écoute enfin. Apporte-lui ce qu\'il demande, par des sentiers : la forêt ne t\'attaquera plus jamais.</p>', [['Le trouver', () => { const p = this.sim.w.places.find(q => q.id === 'coeurselve'); if (p) this.scene.centerOn(p.x + 1, p.y + 1); }, true]]); else this.toast('🌲 La mère des nids est tombée : le Cœur de Selve t\'écoute.', 8000); }
    this.changed();
  }
  private brokeAt = 0;
  tech(id: TechId) {
    const t = TECH[id], b = BUILD_ORDER.find(x => BUILDINGS[x].tech === id);
    this.toast(`✦ Découverte terminée : ${t.name}${b ? ` — ${BUILDINGS[b].name} disponible` : ''}`, 4500);
    if (this.modalTick) this.modalTick();
  }
  // -------------------------------------------------------------------------------------- savoir du clan
  /**
   * Savoir du clan, à la façon de Mindustry : un arbre de cases-icônes qui part du camp, relié par des traits,
   * qu'on fait glisser et qu'on zoome. Toucher une case ouvre sa fiche (prérequis, coût, durée, bouton Rechercher).
   * Ce qui est découvert est en couleur ; ce qu'on peut chercher a un cadre doré ; le reste est dans l'ombre.
   */
  private openTech(earth = false) {
    if (this.sim.s.wid && !earth) { this.openLocal(); return; }
    const m = $('modal'), s = this.home.s;
    type Node = { id: string; req: string[]; tech?: TechId; build?: BuildingId; age: number; col: number; row: number; x: number; y: number };
    const cur = s.project, nodes: Node[] = [{ id: 'root', req: [], age: 0, col: 0, row: 2, x: 0, y: 0 }];
    (['sentier', 'porte', 'bucheron', 'carriere', 'cueilleur'] as BuildingId[]).forEach((t, k) => nodes.push({ id: 'b:' + t, req: ['root'], build: t, age: 0, col: 1, row: k, x: 0, y: 0 }));
    for (const t of TECHS) {
      const age = Math.max(0, ageOfRank(t.rank)); if (age > cur) continue; // on ne voit que les âges déjà ouverts ; le suivant n'est qu'un nom derrière un cadenas
      const base = TECH_PARENT[t.id], req = t.req.length ? [...t.req] : base && base.startsWith('b:') ? [base] : ['root'];
      nodes.push({ id: t.id, req, tech: t.id, age, col: t.rank - AGE_RANKS[age].first + (age ? 0 : 2), row: 0, x: 0, y: 0 });
    }
    const byId = new Map(nodes.map(n => [n.id, n])); for (const n of nodes) n.req = n.req.filter(r => byId.has(r));
    // frise : une bande par âge ; dans un âge, une colonne par étape du grand projet, et chaque case près de ce qu'elle demande
    const DX = 132, DY = 84, TOP = 84, GAP = 74, bandX: number[] = [], cols: number[] = []; let bx = 46, rows = 0;
    const BR = BRANCHES.map(x => x.id);
    for (let a = 0; a <= cur; a++) {
      const mine = nodes.filter(n => n.age === a && n.tech); cols[a] = Math.max(1, ...nodes.filter(n => n.age === a).map(n => n.col + 1)); bandX[a] = bx; bx += cols[a] * DX + GAP;
      for (let c = 0; c < cols[a]; c++) {
        const col = mine.filter(n => n.col === c), want = new Map(col.map(n => { const ps = n.req.map(r => byId.get(r)!).filter(p => p.age === a); return [n, ps.length ? ps.reduce((t, p) => t + p.row, 0) / ps.length : BR.indexOf(TECH[n.tech!].branch) * 1.5]; }));
        col.sort((x, y) => want.get(x)! - want.get(y)!); let r = 0; for (const n of col) { n.row = Math.max(r, Math.round(want.get(n)! - (col.length - 1) * 0.35)); r = n.row + 1; }
        const over = r - Math.max(8, col.length); if (over > 0) { let lim = r - over - 1; for (const n of [...col].reverse()) { n.row = Math.min(n.row, lim); lim = n.row - 1; } } // pas plus de huit lignes : on resserre
        rows = Math.max(rows, ...col.map(n => n.row + 1));
      }
    }
    for (const n of nodes) { n.x = bandX[n.age] + n.col * DX + 26; n.y = TOP + n.row * DY + 26; }
    const W = bx + 160, H = TOP + Math.max(6, rows) * DY + 20;
    const ageName = (a: number) => { const t = PROJECTS[a]?.age || AGE_NAMES[a] || ''; return t.charAt(0).toUpperCase() + t.slice(1); };
    const seps = Array.from({ length: cur + 1 }, (_, a) => {
      const x0 = bandX[a] - GAP / 2 - 8, heads = Array.from({ length: cols[a] - (a ? 0 : 2) }, (_, c) => `<div class="tstep ${a < cur || c <= s.stage ? 'open' : ''}" style="left:${bandX[a] + (c + (a ? 0 : 2)) * DX}px">${c ? `étape ${c + 1}` : 'début'}</div>`).join('');
      return `<div class="tband ${a === cur ? 'now' : ''}" style="left:${x0}px;width:${cols[a] * DX + GAP}px;height:${H}px"></div><div class="tage ${a === cur ? 'now' : ''}" style="left:${bandX[a]}px">${ageName(a)}</div>${heads}`;
    }).join('') + (AGE_NAMES[cur + 1] ? `<div class="tage lock" style="left:${bx - 10}px">🔒 ${ageName(cur + 1)}<br><span>se dévoilera quand le clan y entrera</span></div>` : '');
    const iconOf = (n: Node): HTMLCanvasElement => {
      if (n.id === 'root') return buildingSprite('camp', this.home.campLevel(), 0, 0);
      const b = n.build || BUILD_ORDER.find(t => BUILDINGS[t].tech === n.tech);
      if (b) return this.spriteOf(b);
      const t = TECH[n.tech!], h = t.hero, e = SPELLS.some(x => x.tech === t.id) ? '✨' : h?.shuttle ? '🚀' : h?.dragon ? '🐉' : h?.plane ? '✈️' : h?.balloon ? '🎈' : h?.horse ? '🐎' : h?.deepWater ? '🛶' : h?.speed ? '👢' : h?.sight ? '👁' : t.build ? '🔨' : t.range ? '🧭' : t.birth ? '👶' : t.eat ? '🍲' : Object.values(HIDDEN_BY).includes(t.id) ? '⛏' : '💡';
      const c = document.createElement('canvas'); c.width = c.height = 44; const g = c.getContext('2d')!; g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8dcc0'; g.fillText(e, 22, 26); return c;
    };
    const nameOf = (n: Node) => n.id === 'root' ? CAMP_LEVELS[this.home.campLevel() - 1].name : n.tech ? TECH[n.tech].name : BUILDINGS[n.build!].name;
    const lines = nodes.flatMap(n => n.req.map(r => {
      const p = byId.get(r)!, far = p.age !== n.age || p.col >= n.col, x0 = p.x + 26, x1 = n.x - 26, mx = far ? (x0 + x1) / 2 : x1 - 22 - (p.row % 4) * 5;
      return `<path d="${far ? `M${x0},${p.y} C${x0 + 60},${p.y} ${x1 - 60},${n.y} ${x1},${n.y}` : `M${x0},${p.y} H${mx} V${n.y} H${x1}`}" class="ln ${far ? 'far' : ''}" data-from="${p.id}" data-to="${n.id}"/>`;
    })).join('');
    m.innerHTML = `<div class="tt"><div class="tthead"><b>Savoir du clan</b><div class="ttabs">${Array.from({ length: cur + 1 }, (_, a) => `<button data-age="${a}" class="${a === cur ? 'on' : ''}">${ageName(a).replace(/^Âge (du |de la |de l'|des )/, '').replace(/^./, q => q.toUpperCase())}</button>`).join('')}</div><span class="x" id="uClose">✕</span></div>
      <div class="ttview" id="ttView"><div class="ttworld" id="ttWorld" style="width:${W + 60}px;height:${H}px">${seps}<svg width="${W + 60}" height="${H}" style="position:absolute;left:0;top:0;overflow:visible">${lines}</svg>
      ${nodes.map(n => `<button class="tn" data-n="${n.id}" style="left:${n.x - 26}px;top:${n.y - 26}px"><span class="ti"></span><span class="tp"><i></i></span></button><span class="tnm" data-nm="${n.id}" style="left:${n.x - 58}px;top:${n.y + 28}px">${nameOf(n)}</span>`).join('')}</div></div>
      <div class="ttinfo" id="ttInfo"></div></div>`;
    m.style.display = 'flex';
    m.querySelectorAll<HTMLElement>('.tn').forEach(el => { const n = byId.get(el.dataset.n!)!; const c = iconOf(n); el.querySelector('.ti')!.appendChild(c); el.title = nameOf(n); });
    $('uClose').onclick = () => this.closeModal();
    // déplacement (glisser) et zoom (molette, deux doigts)
    const view = $('ttView'), world = $('ttWorld');
    let sc = window.innerHeight < 460 ? 0.72 : Math.max(0.8, Math.min(1.15, view.clientHeight / H)), tx = 0, ty = 4;
    const goAge = (a: number) => { tx = 24 - bandX[a] * sc; ty = 4; m.querySelectorAll<HTMLElement>('[data-age]').forEach(e => e.classList.toggle('on', +e.dataset.age! === a)); apply(); };
    const apply = () => { world.style.transformOrigin = '0 0'; world.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; };
    /** Zoom autour d'un point de l'écran (sous la souris, entre les doigts) : ce point ne bouge pas. */
    const zoomAt = (k: number, cx: number, cy: number) => {
      const r = view.getBoundingClientRect(), fx = cx - r.left, fy = cy - r.top, ns = Math.max(0.4, Math.min(1.8, sc * k));
      tx = fx - (fx - tx) * ns / sc; ty = fy - (fy - ty) * ns / sc; sc = ns; apply();
    };
    goAge(cur); m.querySelectorAll<HTMLElement>('[data-age]').forEach(e => e.onclick = () => { sfx.click(); goAge(+e.dataset.age!); }); m.querySelector('.ttabs .on')?.scrollIntoView({ inline: 'end', block: 'nearest' });
    const pts = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0;
    view.onpointerdown = e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
    view.onpointermove = e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; } moved = 99; return; }
      tx += e.clientX - p.x; ty += e.clientY - p.y; moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; apply();
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
    view.onpointerup = up; view.onpointercancel = up;
    view.onwheel = e => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 0.9 : 1.1, e.clientX, e.clientY); };
    let sel: Node | null = null;
    m.querySelectorAll<HTMLButtonElement>('.tn').forEach(el => el.onclick = () => { if (moved > 8) return; sel = byId.get(el.dataset.n!)!; sfx.click(); infoKey = ''; tick(); });
    let infoKey = '';
    const stateOf = (n: Node) => n.tech ? this.home.techState(n.tech) : 'done';
    const tick = () => {
      // cases et traits
      m.querySelectorAll<HTMLElement>('.tn').forEach(el => {
        const n = byId.get(el.dataset.n!)!, st = stateOf(n);
        const hidden = st === 'locked' && n.tech && !rankOpen(TECH[n.tech].rank, s.stage, s.project);
        el.className = `tn ${st} ${hidden ? 'hid' : ''} ${sel === n ? 'sel' : ''} ${st === 'ok' && n.tech && !this.home.canResearch(n.tech).ok ? 'cant' : ''}`;
        const bar = el.querySelector('.tp i') as HTMLElement; bar.style.width = n.tech && st !== 'done' ? `${this.home.techProgress(n.tech) * 100}%` : '0';
      });
      m.querySelectorAll<SVGPathElement>('path[data-to]').forEach(p => { const n = byId.get(p.dataset.to!)!; p.classList.toggle('on', stateOf(n) === 'done'); p.classList.toggle('lit', !!sel && (p.dataset.to === sel.id || p.dataset.from === sel.id)); });
      m.querySelectorAll<HTMLElement>('[data-nm]').forEach(e => { const n = byId.get(e.dataset.nm!)!, hid = stateOf(n) === 'locked' && n.tech && !rankOpen(TECH[n.tech].rank, s.stage, s.project); e.className = `tnm ${stateOf(n)} ${hid ? 'hid' : ''}`; });
      // fiche de la case choisie
      const info = $('ttInfo');
      if (!sel) { const r = s.research; setHtml(info, (r ? `<div class="ttrun">✦ Choisie : <b>${TECH[r].name}</b> · ${Math.floor(this.home.techProgress(r) * 100)} %<div class="bar"><div style="width:${this.home.techProgress(r) * 100}%"></div></div><span class="muted">Le surplus que le camp ne peut plus garder va vers elle, même quand tu ne joues pas.</span></div>` : '') + '<p class="muted">Touche une case : une découverte se paie en ressources, en une ou plusieurs fois, sans attente.</p>'); return; }
      const n = sel, st = stateOf(n);
      const key = `${n.id}|${st}|${s.research || ''}`;
      if (key !== infoKey) {
        infoKey = key;
        let html = `<div class="tih"><b>${nameOf(n)}</b>${st === 'done' ? '<span class="ok">✓ Connu</span>' : ''}</div>`;
        if (n.id === 'root') html += `<p class="muted">Le cœur du clan. Touche le camp sur la carte pour l'agrandir.</p>`;
        else if (!n.tech) html += `<p class="muted">${BUILDINGS[n.build!].desc}</p>`;
        else {
          const t = TECH[n.tech], unl = BUILD_ORDER.filter(b => BUILDINGS[b].tech === t.id);
          html += `<p class="muted">${t.desc}</p>${unl.length ? `<div class="tunl">${unl.map(b => `<span>${BUILDINGS[b].name}</span>`).join('')}</div>` : ''}`;
          if (st !== 'done') {
            const req = [{ text: `Rang ${t.rank} : ${rankLabel(t.rank)}`, ok: rankOpen(t.rank, s.stage, s.project) }, ...t.req.map(r => ({ text: TECH[r].name, ok: this.home.has(r) }))];
            html += `<ul class="treq2">${req.map(r => `<li class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✓' : '✗'} ${r.text}</li>`).join('')}</ul>
              ${!Object.keys(t.cost).length ? `<p class="muted">Arrive avec ${AGE_NAMES[Math.max(0, ageOfRank(t.rank))]}.</p>` : `<div class="tpay" id="ttPay"></div>
              <div class="bar" id="ttBar"><div></div></div>
              <button id="ttGo" class="main">Apporter ce que j'ai</button>
              ${st === 'run' ? '<p class="muted" style="margin-top:6px">✦ Choisie : le surplus du camp va vers elle.</p>' : '<button id="ttFocus">Choisir (le surplus du camp ira ici)</button>'}`}`;
          }
        }
        info.innerHTML = html; fillIcons(info);
        const go = document.getElementById('ttGo'); if (go) go.onclick = () => {
          const c = this.home.canResearch(n.tech!);
          if (!c.ok) { sfx.deny(); this.toast(c.why || ''); return; }
          const moved = this.home.contribute(n.tech!), k = Object.keys(moved).length;
          if (!this.home.has(n.tech!)) { if (k) { sfx.deliver(); } else { sfx.deny(); this.toast('Les réserves n\'ont rien de ce qu\'il faut pour l\'instant.'); } }
          this.changed(); infoKey = ''; tick();
        };
        const fo = document.getElementById('ttFocus'); if (fo) fo.onclick = () => { const c = this.home.canResearch(n.tech!); if (!c.ok) { sfx.deny(); this.toast(c.why || ''); return; } this.home.focus(n.tech!); sfx.click(); this.changed(); infoKey = ''; tick(); };
      }
      if (n.tech && st !== 'done') {
        const bar = document.querySelector('#ttBar > div') as HTMLElement | null; if (bar) bar.style.width = `${this.home.techProgress(n.tech) * 100}%`;
        const c = this.home.techCost(n.tech), p = s.rpaid[n.tech] || {};
        setHtml(document.getElementById('ttPay'), (Object.entries(c) as [ItemId, number][]).map(([k, v]) => `<div class="tpr ${(p[k] || 0) >= v ? 'ok' : ''}"><i data-ic="${k}"></i><span>${fmt(Math.min(v, p[k] || 0))} / ${fmt(v)}</span><em>réserve ${fmt(s.stock[k] || 0)}</em></div>`).join(''));
      }
      document.getElementById('ttGo')?.classList.toggle('dim', !(n.tech && this.home.canContribute(n.tech)));
      markCosts(info, s.stock);
    };
    this.modalTick = tick; tick();
  }

  // -------------------------------------------------------------------------------------- production
  private hist: { made: Cost; used: Cost; camp: Cost }[] = [];
  private sample() {
    const s = this.sim.s;
    this.hist.push({ made: { ...s.made }, used: { ...s.used }, camp: { ...s.produced } });
    if (this.hist.length > 61) this.hist.shift();
    this.siteHist.push({ t: Date.now() / 1000, d: { ...s.delivered } }); if (this.siteHist.length > 61) this.siteHist.shift();
    if (++this.graphT >= 10) { this.graphT = 0; const r = this.rates(), g = this.graph; for (const k of ITEM_ORDER) if (r[k][0] || g[k]) { (g[k] ||= []).push(Math.round(r[k][0] * 10) / 10); if (g[k]!.length > 180) g[k]!.shift(); } }
    this.modalTick?.();
  }
  /** Débit par minute sur la dernière minute (ou depuis l'ouverture du jeu). */
  private graph: Partial<Record<ItemId, number[]>> = {}; private graphT = 0; // production par minute, un point toutes les 10 s, 30 min au plus
  private rates() {
    const h = this.hist, a = h[0], b = h[h.length - 1], secs = Math.max(1, h.length - 1), out: Record<string, [number, number, number]> = {};
    for (const k of ITEM_ORDER) out[k] = a ? [((b.made[k] || 0) - (a.made[k] || 0)) / secs * 60, ((b.used[k] || 0) - (a.used[k] || 0)) / secs * 60, ((b.camp[k] || 0) - (a.camp[k] || 0)) / secs * 60] : [0, 0, 0];
    return out;
  }
  private openProd() {
    const m = $('modal'), s = this.sim.s;
    m.innerHTML = `<div class="mbox wide"><h2>Production <span class="x" id="uClose">✕</span></h2>
      <p class="muted">Touche une ressource pour savoir d'où elle vient et à quoi elle sert. Sur la dernière minute. « Fabriqué » compte tout ce que produisent huttes, carrières et ateliers ; « utilisé », ce que les ateliers consomment.</p>
      <table class="prod"><thead><tr><th></th><th>Fabriqué</th><th>Utilisé</th><th>Arrivé au camp</th><th>Réserve</th></tr></thead><tbody>${ITEM_ORDER.map(k => `<tr data-k="${k}"><td><i data-ic="${k}"></i> ${ITEMS[k].name}</td><td class="a"></td><td class="b"></td><td class="c"></td><td class="d"><span></span><em><u></u></em></td></tr>`).join('')}</tbody></table>
      <p class="muted" id="pStall"></p></div>`;
    fillIcons(m); m.style.display = 'flex';
    $('uClose').onclick = () => this.closeModal();
    m.onclick = e => { if (e.target === m) this.closeModal(); };
    m.querySelectorAll<HTMLElement>('tr[data-k] td:first-child').forEach(td => { td.title = 'D\'où ça vient, à quoi ça sert'; td.onclick = () => this.openItem(td.parentElement!.dataset.k as ItemId); });
    // toucher la ligne « À l'arrêt » mène d'un bâtiment bloqué au suivant
    $('pStall').onclick = () => { const st = s.buildings.filter(b => !b.job && b.why && (b.stall || 0) > 2.5); if (!st.length) return; const b = st[this.stallAt++ % st.length]; this.closeModal(); this.scene.cameras.main.centerOn(b.x * 16 + 8, b.y * 16 + 8); this.select(b); };
    const tick = () => {
      const r = this.rates(), cap = this.sim.cap();
      m.querySelectorAll<HTMLElement>('tr[data-k]').forEach(tr => {
        const k = tr.dataset.k as ItemId, [a, b, c] = r[k], v = s.stock[k] || 0;
        tr.style.display = (s.made[k] || 0) > 0 || v > 0 ? '' : 'none';
        tr.querySelector('.a')!.textContent = a ? `+${dec(a)}/min` : '–';
        tr.querySelector('.b')!.textContent = b ? `−${dec(b)}/min` : '–';
        tr.querySelector('.c')!.textContent = c ? `+${dec(c)}/min` : '–';
        tr.querySelector('.d span')!.textContent = `${fmt(v)} / ${fmt(cap)}`;
        (tr.querySelector('.d u') as HTMLElement).style.width = `${Math.min(100, v / cap * 100)}%`;
        tr.classList.toggle('full', v >= cap);
      });
      const st = s.buildings.filter(b => !b.job && b.why && (b.stall || 0) > 2.5);
      $('pStall').textContent = st.length ? `À l'arrêt : ${st.filter(b => b.why === 'need').length} en manque de matières, ${st.filter(b => b.why === 'full').length} avec la sortie pleine. ➜ Touche ici pour aller les voir un par un.` : 'Aucun bâtiment à l\'arrêt.'; $('pStall').classList.toggle('go', !!st.length);
    };
    this.modalTick = tick; tick();
  }
  /** Grands défis facultatifs : où on en est de chacun. */
  private openChal() {
    const s = this.home.s, done = s.chal || [], n = done.length, m = $('modal'), next = BUILD_ORDER.filter(t => BUILDINGS[t].chal && BUILDINGS[t].chal! > n)[0];
    m.innerHTML = `<div class="mbox wide"><h2>🏆 Grands défis <span class="x" id="uClose">✕</span></h2>
      <p class="chalp">Facultatifs, sans limite de temps. Chaque défi accompli rend tous tes ateliers <b>2 % plus rapides</b> pour toujours (${n} / ${CHALLENGES.length} : +${n * 2} %).${next ? ` Prochain monument, <b>${BUILDINGS[next].name}</b>, à ${BUILDINGS[next].chal} défi${BUILDINGS[next].chal! > 1 ? 's' : ''}.` : ''}${s.dev ? ' <b>En mode développeur, ils ne comptent pas.</b>' : ''}</p>
      <div class="chals">${CHALLENGES.map(c => { const ok = done.includes(c.id), v = Math.min(c.target, c.val(this.home)); return `<div class="chal ${ok ? 'done' : ''}"><span class="ci">${c.icon}</span><b>${c.name}</b><span class="muted">${c.desc}</span><div class="bar"><div style="width:${ok ? 100 : v / c.target * 100}%"></div><span>${ok ? 'Accompli' : `${fmt(v)} / ${fmt(c.target)}`}</span></div></div>`; }).join('')}</div></div>`;
    m.style.display = 'flex'; $('uClose').onclick = () => this.closeModal(); m.onclick = e => { if (e.target === m) this.closeModal(); }; sfx.click();
  }
  /** Encyclopédie : d'où vient une ressource, et à quoi elle sert. */
  openItem(k: ItemId) {
    const m = $('modal'), s = this.sim.s, ic = (q: ItemId, n: number | string = '') => `<span data-item="${q}" title="${ITEMS[q].name}">${n} <i data-ic="${q}"></i></span>`;
    const row = (t: BuildingId, txt: string) => `<div class="er ${this.sim.unlocked(t) ? '' : 'lock'}"><b>${BUILDINGS[t].name}</b>${this.sim.unlocked(t) ? '' : ` <small>🔒 ${this.sim.lockReason(t)}</small>`}<br>${txt}</div>`;
    const from: string[] = [], use: string[] = [];
    for (const t of BUILD_ORDER) {
      const d = BUILDINGS[t]; if (this.future(t)) continue;
      const g = (d.nodes || []).filter(n => NODES[n].gives === k); if (g.length) from.push(row(t, `récolte : ${g.map(n => NODES[n].name.toLowerCase()).join(', ')}`));
      for (const r of d.recipes || (d.recipe ? [d.recipe] : [])) {
        const outs = outputsOf(r), txt = `${(Object.entries(r.inputs) as [ItemId, number][]).map(([q, v]) => ic(q, v)).join(' + ') || 'rien'} → ${outs.map(([q, v]) => ic(q, v)).join(' + ')} · ${dec(r.seconds)} s`;
        if (outs.some(([q]) => q === k)) from.push(row(t, txt)); if (r.inputs[k]) use.push(row(t, txt));
      }
      if (d.fuel?.[k]) use.push(row(t, `carburant : ${dec(d.fuel[k]!)} s par unité`));
      if (d.kind !== 'site' && d.cost[k]) use.push(row(t, `construction : ${ic(k, d.cost[k]!)}`));
    }
    m.innerHTML = `<div class="mbox wide"><h2><i data-ic="${k}"></i> ${ITEMS[k].name} <span class="x" id="uClose">✕</span></h2>
      <p class="muted">Au camp : ${fmt(s.stock[k] || 0)} · fabriqué depuis le début : ${fmt(s.made[k] || 0)}. Touche une ressource pour ouvrir sa page.</p>
      ${this.curve(k)}<div class="enc"><div><h3>D'où ça vient</h3>${from.join('') || '<p class="muted">Ramassé à la main.</p>'}</div><div><h3>À quoi ça sert</h3>${use.join('') || '<p class="muted">Pour les grands projets et le savoir.</p>'}</div></div>
      <div class="row"><button id="uBack">← Production</button></div></div>`;
    fillIcons(m); this.modalTick = null; m.style.display = 'flex'; sfx.click();
    m.querySelectorAll<HTMLElement>('[data-item]').forEach(e => e.onclick = () => this.openItem(e.dataset.item as ItemId));
    $('uClose').onclick = () => this.closeModal(); $('uBack').onclick = () => this.openProd(); m.onclick = e => { if (e.target === m) this.closeModal(); };
  }
  /** Courbe de production d'une ressource (30 minutes au plus, un point toutes les 10 s). */
  private curve(k: ItemId) {
    const v = this.graph[k]; if (!v || v.length < 4) return ''; const mx = Math.max(1, ...v), W = 600, H = 56, X = (i: number) => (i / (v.length - 1) * W).toFixed(1), Y = (q: number) => (H - 3 - q / mx * (H - 8)).toFixed(1), pts = v.map((q, i) => `${X(i)},${Y(q)}`).join(' ');
    return `<div class="curve"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polygon points="0,${H} ${pts} ${W},${H}" fill="rgba(242,184,75,.16)"/><polyline points="${pts}" fill="none" stroke="#f2b84b" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span class="muted">${dec(v[v.length - 1])} / min maintenant · ${dec(mx)} au plus sur ${dur(v.length * 10)}</span></div>`;
  }
  private stallAt = 0;
  private openMenu() {
    this.modal(`<h2>Menu</h2><p class="muted">La partie se sauvegarde toute seule sur cet appareil. Quand tu ne joues pas, ton usine tourne au ralenti (${Math.round(OFFLINE_RATE * 100)} % de sa production, jusqu'à ${12 + this.sim.cityBonus('offline')} h rattrapées), dans la limite de la place des réserves.</p><p class="muted">Version ${__APP_VERSION__} · graine de ce monde : <b>${this.sim.s.seed}</b></p>`, [
      [muted ? 'Activer le son' : 'Couper le son', () => { setMuted(!muted); }],
      [musicOn ? 'Couper la musique' : 'Mettre la musique', () => setMusic(!musicOn)],
      [nightOn ? 'Toujours le jour' : 'Jour et nuit', () => setNight(!nightOn)],
      [lifeOn ? 'Sans nuages ni pluie' : 'Nuages, pluie, oiseaux', () => setLife(!lifeOn)],
      ['Exporter la sauvegarde', () => this.menu('export')],
      ['Importer une sauvegarde', () => this.menu('import')],
      ['Mode développeur…', () => setTimeout(() => this.openDev(), 0)],
      ['Nouvelle partie', () => { if (confirm(registry().list.length > 1 ? `Effacer « ${registry().list.find(u => u.id === MY)!.name} » ? Tes autres univers restent.` : 'Effacer cette partie et recommencer ?')) this.menu('reset'); }],
      ['Fermer', () => {}, true],
    ]);
  }
  private openDev() {
    const s = this.sim.s, saved = (() => { try { return !!localStorage.getItem(curKey() + '-avant-dev'); } catch { return false; } })();
    const btns: [string, () => void, boolean?][] = [];
    if (!s.dev) btns.push(['Tout débloquer', () => this.menu('dev'), true]);
    btns.push([s.devInf ? 'Ressources normales' : 'Ressources infinies', () => this.menu('devinf')]);
    if (saved) btns.push(['Revenir à ma partie d\'avant', () => { if (confirm('Revenir à la partie telle qu\'elle était avant le mode développeur ?')) this.menu('undev'); }]);
    btns.push(['Fermer', () => {}]);
    this.modal(`<h2>Mode développeur</h2>${s.dev ? '<p class="unl">Activé sur cette partie.</p>' : ''}<p>« Tout débloquer » met la partie au <b>dernier âge jouable</b> (${PROJECTS[PROJECTS.length - 1].age}), avec <b>tout le savoir</b>, le camp à son plus haut niveau, 30 villageois, la carte dévoilée et les réserves pleines de tout.</p><p>« Ressources infinies » garde les réserves pleines en permanence.</p><p class="muted">Ta partie actuelle est d'abord mise de côté sur cet appareil : tu peux y revenir ici à tout moment.</p>`, btns);
  }
}
