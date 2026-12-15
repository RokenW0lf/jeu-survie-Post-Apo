/**
 * Interface en HTML par-dessus le jeu : réserves, grand projet, dock (outils, catégories, bâtiments),
 * barres contextuelles, fiches, savoir du clan, production.
 * Règle d'or : ne jamais recréer un bouton sous le doigt (les mises à jour se font sur place).
 */
import { buildingSprite, itemIcon } from '../game/art';
import {
  BRANCHES, BUILD_ORDER, BUILDINGS, BuildingId, CAMP_CAP, CAMP_MAX, CATEGORIES, Category, Cost, ITEM_ORDER, ITEMS, ItemId, levelCap, MAX_LEVEL,
  PLACES, PlaceId, PROJECTS, RESERVE_CAP, speedOf, TECH, TECHS, TechId, upgradeCost,
} from '../game/data';
import { GameScene } from '../game/GameScene';
import { muted, setMuted, sfx } from '../game/sfx';
import { Building, hasAll, Sim } from '../game/sim';

const $ = (id: string) => document.getElementById(id)!;
const fmt = (n: number) => n >= 10000 ? `${(n / 1000).toFixed(1).replace('.', ',')} k` : String(Math.floor(n));
const dec = (n: number) => n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace('.', ',');
const costHtml = (c: Cost, stock: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) =>
  `<span class="cost ${(stock[k] || 0) >= v ? '' : 'miss'}" data-k="${k}" data-v="${v}"><i data-ic="${k}"></i>${fmt(v)}</span>`).join('');
const fillIcons = (root: HTMLElement) => root.querySelectorAll<HTMLElement>('i[data-ic]').forEach(e => { if (!e.firstChild) e.appendChild(itemIcon(e.dataset.ic as ItemId)); });
/** Met à jour sur place les coûts affichés (rouge s'il en manque). */
const markCosts = (root: HTMLElement, stock: Cost) => root.querySelectorAll<HTMLElement>('.cost[data-k]').forEach(c => c.classList.toggle('miss', (stock[c.dataset.k as ItemId] || 0) < +c.dataset.v!));
export const dur = (s: number) => { s = Math.max(0, Math.ceil(s)); if (s < 60) return `${s} s`; const m = Math.floor(s / 60); if (m < 60) return `${m} min${s % 60 && m < 10 ? ` ${s % 60} s` : ''}`; const h = Math.floor(m / 60); return `${h} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
const setHtml = (el: HTMLElement | null, html: string) => { if (el && el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; fillIcons(el); } };

export class Ui {
  private sel: Building | null = null;
  private projOpen = window.innerWidth > 900;
  private cat: Category | null = null;
  constructor(private sim: Sim, private scene: GameScene, private menu: (cmd: 'export' | 'import' | 'reset') => void) {
    $('hud').innerHTML = `
      <div id="tl"><div id="mrow"><button class="mb" id="bMenu" title="Menu">≡</button><button class="mb" id="bTech" title="Savoir du clan">✦<span id="techBadge"></span></button><button class="mb" id="bProd" title="Production">▤</button></div><div id="stock"></div></div>
      <div id="proj"></div>
      <div id="hint"></div>
      <div id="toasts"></div>
      <div id="info"></div>
      <div id="ctx"></div>
      <div id="bar"><div id="tools"></div><div id="cats"></div><div id="builds"></div></div>
      <div id="modal"></div>`;
    $('bMenu').onclick = () => this.openMenu();
    $('bTech').onclick = () => this.openTech();
    $('bProd').onclick = () => this.openProd();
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
      mk('tRotate', '<b>↻</b><span>Tourner</span>', 'Mode Tourner : touche un bâtiment pour le faire pivoter', () => this.setMode(this.scene.mode.kind === 'rotate' ? { kind: 'harvest' } : { kind: 'rotate' }));
      mk('tRemove', '<b>✖</b><span>Démolir</span>', 'Sélectionne une zone, puis valide. Tout est rendu.', () => this.setMode(this.scene.mode.kind === 'remove' ? { kind: 'harvest' } : { kind: 'remove' }));
      mk('tExplore', '<b>⌖</b><span>Explorer</span>', 'Envoyer un éclaireur découvrir la carte', () => {
        if (!this.sim.scoutMax()) { sfx.deny(); this.toast('Découvre d\'abord « Éclaireurs » dans le savoir du clan (✦).'); return; }
        this.setMode(this.scene.mode.kind === 'explore' ? { kind: 'harvest' } : { kind: 'explore' });
      });
    }
    for (const [id, k] of [['tHarvest', 'harvest'], ['tRotate', 'rotate'], ['tRemove', 'remove'], ['tExplore', 'explore']]) $(id).classList.toggle('on', m === k);
    $('tExplore').classList.toggle('dim', !this.sim.scoutMax());
  }
  private renderCats() {
    const box = $('cats');
    if (!box.firstChild) for (const c of CATEGORIES) {
      const b = document.createElement('button'); b.className = 'cat'; b.dataset.c = c.id; b.title = c.name;
      b.innerHTML = `<b>${c.icon}</b><span>${c.name}</span><i class="new"></i>`;
      b.onclick = () => { this.cat = this.cat === c.id ? null : c.id; sfx.click(); this.renderCats(); this.renderBuilds(); };
      box.appendChild(b);
    }
    box.querySelectorAll<HTMLElement>('.cat').forEach(b => {
      const c = b.dataset.c as Category;
      b.classList.toggle('on', this.cat === c);
      const fresh = BUILD_ORDER.some(t => BUILDINGS[t].cat === c && this.sim.unlocked(t) && !this.sim.s.hints['vu:' + t]);
      b.querySelector('.new')!.classList.toggle('show', fresh);
    });
    $('bar').classList.toggle('open', !!this.cat);
  }
  private buildsSig = '';
  private renderBuilds() {
    const box = $('builds'), s = this.sim.s, m = this.scene.mode;
    const list = this.cat ? BUILD_ORDER.filter(t => BUILDINGS[t].cat === this.cat) : [];
    const sig = `${this.cat}|${list.map(t => `${t}${this.sim.unlocked(t) ? 1 : 0}${this.sim.lockReason(t)}`).join(',')}|${m.kind === 'build' ? m.type : ''}`;
    if (sig !== this.buildsSig) {
      this.buildsSig = sig; box.innerHTML = '';
      for (const t of list) {
        const d = BUILDINGS[t], unlocked = this.sim.unlocked(t);
        if (!unlocked && d.kind === 'site' && this.sim.lockReason(t) === 'Achevé') continue;
        const b = document.createElement('button');
        b.className = `bld ${m.kind === 'build' && m.type === t ? 'on' : ''} ${unlocked ? '' : 'locked'}`;
        b.dataset.t = t;
        b.innerHTML = `<div class="bic">${t === 'sentier' ? '<span class="pathic"></span>' : ''}</div><div class="bn">${d.name}</div><div class="bc">${unlocked ? costHtml(d.cost, s.stock) || '<span class="muted">gratuit</span>' : `<span class="muted">${this.sim.lockReason(t)}</span>`}</div>`;
        if (t !== 'sentier') b.querySelector('.bic')!.appendChild(this.spriteOf(t));
        b.title = d.desc;
        b.onclick = () => {
          if (!unlocked) { this.toast(`${d.name} : ${this.sim.lockReason(t).startsWith('Étape') ? `débloqué à l'${this.sim.lockReason(t).toLowerCase()} du grand projet` : `il faut la découverte « ${TECH[d.tech!].name} » (✦ Savoir)`}.`); sfx.deny(); return; }
          s.hints['vu:' + t] = true;
          this.setMode(m.kind === 'build' && m.type === t ? { kind: 'harvest' } : { kind: 'build', type: t });
        };
        box.appendChild(b);
      }
      if (this.cat && !box.firstChild) box.innerHTML = '<span class="muted empty">Rien pour l\'instant</span>';
      fillIcons(box);
    }
    box.querySelectorAll<HTMLElement>('.bld').forEach(b => { const t = b.dataset.t as BuildingId; b.classList.toggle('cant', this.sim.unlocked(t) && !hasAll(s.stock, BUILDINGS[t].cost)); });
    markCosts(box, s.stock);
  }
  private sprites = new Map<BuildingId, HTMLCanvasElement>();
  /** Dessin d'un bâtiment pour le dock (fabriqué une fois, recopié ensuite). */
  private spriteOf(t: BuildingId) {
    let c = this.sprites.get(t); if (!c) { c = buildingSprite(t, 1, 0, 0); this.sprites.set(t, c); }
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); return o;
  }
  private setMode(m: GameScene['mode']) {
    this.scene.setMode(m); sfx.click();
    this.renderTools(); this.renderCats(); this.renderBuilds(); this.renderCtx(); this.renderInfo(true);
  }

  // -------------------------------------------------------------------------------------- barre contextuelle
  private ctxKey = '';
  private renderCtx() {
    const el = $('ctx'), m = this.scene.mode, n = this.scene.removeCount;
    const key = `${m.kind}|${m.kind === 'build' ? m.type : ''}|${n}|${this.scene.dir}`;
    if (key === this.ctxKey) return; this.ctxKey = key;
    const arrows = ['→', '↓', '←', '↑'];
    let html = '';
    if (m.kind === 'build') {
      const k = BUILDINGS[m.type].kind, dirOk = k !== 'path' && k !== 'split' && k !== 'site';
      html = `<span class="cl">${BUILDINGS[m.type].name}</span>${dirOk ? `<button id="cRot">↻ Sortie ${arrows[this.scene.dir]}</button>` : `<span class="muted">${k === 'path' ? 'Glisse le doigt pour tracer' : ''}</span>`}<button id="cEnd">✕</button>`;
    } else if (m.kind === 'remove') html = n ? `<span class="cl">${n} sélectionné${n > 1 ? 's' : ''}</span><button id="cOk" class="danger">✓ Démolir</button><button id="cKeep">↺ Garder</button><button id="cClr">✕</button>`
      : `<span class="cl">Glisse pour choisir une zone, ou touche un à un</span><button id="cEnd">✕</button>`;
    else if (m.kind === 'rotate') html = `<span class="cl">Touche un bâtiment pour le tourner</span><button id="cEnd">✕</button>`;
    else if (m.kind === 'explore') html = `<span class="cl">Touche un endroit de la carte à explorer</span><button id="cEnd">✕</button>`;
    el.innerHTML = html; el.style.display = html ? 'flex' : 'none'; document.body.classList.toggle('ctx', !!html);
    const on = (id: string, fn: () => void) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
    on('cRot', () => { this.scene.rotateDir(); sfx.click(); this.renderCtx(); });
    on('cEnd', () => this.setMode({ kind: 'harvest' }));
    on('cOk', () => { const k = this.scene.confirmRemove(); this.toast(`${k} élément${k > 1 ? 's' : ''} à démolir : les bâtisseurs s'en occupent, tout sera rendu.`); this.renderCtx(); });
    on('cKeep', () => { this.scene.keepRemove(); this.toast('Gardé : les démolitions prévues sont annulées.'); this.renderCtx(); });
    on('cClr', () => { this.scene.clearRemove(); this.renderCtx(); });
  }
  removeSel(_n: number) { this.renderCtx(); }

  // -------------------------------------------------------------------------------------- rafraîchissement
  refresh() {
    this.renderStock();
    this.renderBuilds(); this.renderCats(); this.renderTools();
    this.renderProject(); this.renderHint(); this.renderInfo(); this.renderCtx();
    const r = this.sim.s.research;
    setHtml($('techBadge'), r ? `<span class="tb">${Math.floor(r.t / TECH[r.id].time * 100)} %</span>` : this.anyResearchable() ? '<span class="tb dot"></span>' : '');
  }
  private anyResearchable() { return TECHS.some(t => this.sim.canResearch(t.id).ok); }
  private renderStock() {
    const s = this.sim.s, st = $('stock'), cap = this.sim.cap();
    const shown = ITEM_ORDER.filter(k => (s.stock[k] || 0) > 0 || (s.produced[k] || 0) > 0 || (s.made[k] || 0) > 0);
    if (st.dataset.k !== shown.join()) {
      st.dataset.k = shown.join();
      st.innerHTML = shown.map(k => `<span class="chip" data-k="${k}" title="${ITEMS[k].name}"><i data-ic="${k}"></i><b></b><em><u></u></em></span>`).join('') || '<span class="chip muted">Réserves vides : touche les ressources pour récolter</span>';
      fillIcons(st);
    }
    st.querySelectorAll<HTMLElement>('.chip[data-k]').forEach(c => {
      const v = s.stock[c.dataset.k as ItemId] || 0, f = Math.min(1, v / cap), txt = fmt(v);
      const b = c.querySelector('b')!; if (b.textContent !== txt) b.textContent = txt;
      (c.querySelector('u') as HTMLElement).style.width = `${f * 100}%`;
      c.classList.toggle('full', v >= cap);
    });
  }
  changed() { this.refresh(); }
  private projSig = '';
  private renderProject() {
    const s = this.sim.s, p = PROJECTS[s.project], el = $('proj');
    if (!p) { el.innerHTML = ''; return; }
    const done = this.sim.projectDone, st = p.stages[s.stage];
    const siteB = st?.site ? s.buildings.find(b => b.type === st.site!.building) : undefined;
    const sig = `${s.stage}|${this.projOpen}|${!!siteB}`;
    if (sig !== this.projSig) {
      this.projSig = sig;
      let body = '';
      const reqs = (c: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) => `<div class="req" data-k="${k}" data-v="${v}"><i data-ic="${k}"></i><div class="bar"><div></div><span></span></div><span class="muted have"></span></div>`).join('');
      if (done) body = `<p>${p.done}</p><p class="muted">L'âge du bronze arrive dans une prochaine version : continue d'agrandir ton usine et d'explorer.</p>`;
      else if (st.deliver) body = `<p class="story">${st.story}</p>${reqs(st.deliver)}<button id="pDeliver" class="main">Livrer depuis le camp</button>`;
      else if (st.site) body = `<p class="story">${st.story}</p>${reqs(st.site.need)}${siteB ? '<button id="pSee">Voir le chantier</button>' : '<button id="pPlace" class="main">Poser le chantier</button>'}`;
      const dots = p.stages.map((_, i) => `<i class="${i < s.stage || done ? 'd' : i === s.stage ? 'c' : ''}"></i>`).join('');
      el.innerHTML = `<div class="ph" id="pHead"><span class="age">${p.age} · grand projet</span><b>${p.name}</b><span class="dots">${dots}</span><span class="tog">${this.projOpen ? '▾' : '▸'}</span></div>
        ${this.projOpen ? `<div class="pb">${done ? '' : `<div class="stt">${st.title}</div>`}${body}${done ? '' : `<div class="unl">Débloque : ${st.unlocks}</div>`}</div>` : (done ? '' : `<div class="pmini">${st.title}</div>`)}`;
      $('pHead').onclick = () => { this.projOpen = !this.projOpen; this.projSig = ''; this.renderProject(); };
      const btn = document.getElementById('pDeliver');
      if (btn) btn.onclick = () => {
        const before = s.stage, got = this.sim.deliver();
        const n = Object.values(got).reduce((a, b) => a + (b || 0), 0);
        if (s.stage > before) return; // l'étape suivante est annoncée par onStage
        if (n) { sfx.deliver(); this.toast(`Livré : ${(Object.entries(got) as [ItemId, number][]).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(', ')}`); } else { sfx.deny(); this.toast('Rien à livrer : le camp n\'a pas encore ce qu\'il faut.'); }
        this.refresh();
      };
      const pp = document.getElementById('pPlace'); if (pp) pp.onclick = () => { this.cat = 'clan'; this.setMode({ kind: 'build', type: st.site!.building }); this.toast('Choisis un endroit dégagé près du camp (3 × 3 cases).'); };
      const ps = document.getElementById('pSee'); if (ps && siteB) ps.onclick = () => this.scene.centerOn(siteB.x + 1, siteB.y + 1);
      fillIcons(el);
    }
    // valeurs qui bougent
    el.querySelectorAll<HTMLElement>('.req').forEach(r => {
      const k = r.dataset.k as ItemId, v = +r.dataset.v!, got = s.delivered[k] || 0, have = Math.floor(s.stock[k] || 0);
      (r.querySelector('.bar > div') as HTMLElement).style.width = `${Math.min(100, got / v * 100)}%`;
      const t = `${fmt(got)} / ${fmt(v)}`, sp = r.querySelector('.bar span')!; if (sp.textContent !== t) sp.textContent = t;
      const h = st?.deliver && have && got < v ? '+' + fmt(have) : '', hv = r.querySelector('.have')!; if (hv.textContent !== h) hv.textContent = h;
    });
  }
  private twoTimer = 0;
  private renderHint() {
    const s = this.sim.s, has = (t: BuildingId) => s.buildings.some(b => b.type === t && b.job?.k !== 'build'), placed = (t: BuildingId) => s.buildings.some(b => b.type === t);
    const m = this.scene.mode;
    let h = '';
    if (m.kind === 'build' && !s.hints.twoFingers) h = 'Pendant la construction, déplace la carte avec DEUX doigts (ou clic droit).';
    else if (!placed('bucheron') && (s.stock.bois || 0) < 6) h = 'Touche les arbres pour ramasser du bois (il en faut 6 pour une hutte de bûcheron).';
    else if (!placed('bucheron')) h = 'Ouvre 🪓 Récolte en bas, choisis la Hutte de bûcheron et pose-la à la lisière d\'un bois. Un bâtisseur viendra la construire.';
    else if (!has('bucheron')) h = 'Un bâtisseur part du camp construire la hutte…';
    else if (!s.hints.hub) h = 'Relie la hutte au camp : 👣 Transport → Sentier, puis glisse le doigt de la hutte jusqu\'au camp. La flèche de la hutte doit donner sur le sentier (outil Tourner).';
    else if (!placed('carriere')) h = 'Il faut de la pierre : pose une Carrière SUR un gisement de pierres (taches grises au sol). Les gisements riches (★★★) sont plus loin.';
    else if (!s.tech.length && !s.research) h = 'Ouvre ✦ (en haut à gauche) : le savoir du clan. Les découvertes avancent même quand tu ne joues pas.';
    else if (s.stage === 0 && this.sim.stageDef?.deliver) h = 'Quand le camp a assez de bois et de pierre, livre-les au grand projet (en haut à droite).';
    else if (s.stage === 1 && !placed('taille')) h = 'Les outils : un Atelier de taille (⚒ Ateliers) reçoit du silex ET du bois par des sentiers, et renvoie des outils.';
    else if (this.sim.stageDef?.site && !placed('cercle')) h = 'Grand chantier : pose le Cercle de pierres (⛺ Clan), puis amène-lui les matériaux par des sentiers.';
    const el = $('hint'); if (el.textContent !== h) el.textContent = h; el.style.display = h ? 'block' : 'none';
    if (m.kind === 'build' && !s.hints.twoFingers && !this.twoTimer) this.twoTimer = setTimeout(() => { s.hints.twoFingers = true; }, 6000);
  }

  // -------------------------------------------------------------------------------------- fiche
  select(b: Building | null) { this.sel = b; this.renderInfo(true); }
  private infoKey = '';
  private renderInfo(force = false) {
    const el = $('info'), s = this.sim.s, m = this.scene.mode;
    let b = this.sel; if (b && !s.buildings.includes(b)) { b = this.sel = null; }
    document.body.classList.toggle('sel', !!b || m.kind === 'build');
    // carte d'un bâtiment à poser
    if (!b && m.kind === 'build') {
      const d = BUILDINGS[m.type], key = `build|${m.type}`;
      if (force || key !== this.infoKey) {
        this.infoKey = key;
        el.innerHTML = `<div class="ih"><b>${d.name}</b></div><p class="muted">${d.desc}</p>${this.recipeHtml(m.type)}<div class="row">${costHtml(d.cost, s.stock) || '<span class="muted">Gratuit</span>'}${d.build ? `<span class="muted">· ${dur(d.build)} de travail</span>` : ''}</div>`;
        fillIcons(el); el.style.display = 'block';
      }
      markCosts(el, s.stock);
      return;
    }
    if (!b) { el.style.display = 'none'; this.infoKey = ''; return; }
    const d = BUILDINGS[b.type];
    const key = `${b.id}|${b.level}|${s.stage}|${b.job?.k || ''}`;
    if (force || key !== this.infoKey) {
      this.infoKey = key;
      const lvl = b.type === 'camp' ? `<span class="lv">Réserves niv. ${b.level}</span>` : d.kind === 'site' ? '' : `<span class="lv">Niv. ${b.level}${'★'.repeat(b.level)}</span>`;
      let up = '';
      if (b.type === 'camp') up = b.level >= CAMP_MAX ? '<p class="muted">Réserves au maximum pour cet âge.</p>' : `<div class="uprow"><button id="iUp" class="main">Agrandir les réserves → ${fmt(Math.round(CAMP_CAP[b.level] * this.sim.cap() / CAMP_CAP[b.level - 1]))}</button><span id="iUpC"></span></div>`;
      else if (d.kind !== 'site') up = b.level >= MAX_LEVEL ? '<p class="muted">Niveau maximal de cet âge.</p>' :
        `<div class="uprow"><button id="iUp" class="main">Améliorer → niv. ${b.level + 1} (×${(speedOf(b.level + 1) / speedOf(b.level)).toFixed(1).replace('.', ',')})</button><span id="iUpC"></span></div>`;
      const canDel = this.sim.canRemove(b);
      el.innerHTML = `<div class="ih"><b>${d.name}</b> ${lvl}<span class="x" id="iClose">✕</span></div><p class="muted">${d.desc}</p><div id="iJob"></div><div id="iDetail"></div>${b.job ? '' : up}
        ${canDel ? `<div class="row">${b.job?.k === 'del' ? '<button id="iKeep">↺ Garder</button>' : '<button id="iDel">✖ Démolir</button>'}</div>` : ''}`;
      el.style.display = 'block';
      $('iClose').onclick = () => this.scene.select(null);
      const iu = document.getElementById('iUp'); if (iu) iu.onclick = () => {
        if (this.sim.upgrade(b!)) { sfx.upgrade(); this.toast(b!.type === 'camp' ? 'Un bâtisseur va agrandir les réserves.' : 'Un bâtisseur va faire l\'amélioration.'); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); }
        else { sfx.deny(); this.toast(this.sim.canUpgrade(b!).why || ''); }
      };
      const idl = document.getElementById('iDel'); if (idl) idl.onclick = () => { this.sim.markRemove(b!); sfx.remove(); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); };
      const ik = document.getElementById('iKeep'); if (ik) ik.onclick = () => { this.sim.unmarkRemove(b!); this.scene.syncBuildings(); this.changed(); this.renderInfo(true); };
    }
    // parties qui bougent
    let job = '';
    if (b.job) {
      const f = Math.floor((1 - b.job.w / b.job.total) * 100), busy = s.units.some(u => u.job === b!.id && u.ph === 'work');
      job = `<p class="job">${{ build: 'Chantier', up: b.type === 'camp' ? 'Agrandissement' : 'Amélioration', del: 'Démolition' }[b.job.k]} : ${f} % · ${busy ? 'un bâtisseur travaille' : 'en attente d\'un bâtisseur'}</p>`;
    }
    setHtml(document.getElementById('iJob'), job);
    setHtml(document.getElementById('iDetail'), this.detailHtml(b));
    const c = document.getElementById('iUpC');
    if (c) setHtml(c, b.type === 'camp' || b.level < levelCap(s.stage) ? costHtml(this.sim.canUpgrade(b).cost || upgradeCost(b.type, b.level), s.stock) : `<span class="muted">${this.sim.canUpgrade(b).why}</span>`);
    document.getElementById('iUp')?.classList.toggle('dim', !this.sim.canUpgrade(b).ok);
    markCosts(el, s.stock);
  }
  private recipeHtml(t: BuildingId) {
    const d = BUILDINGS[t];
    if (d.recipe) return `<p>${(Object.entries(d.recipe.inputs) as [ItemId, number][]).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' + ')} → ${d.recipe.n} <i data-ic="${d.recipe.output}"></i> en ${d.recipe.seconds} s</p>`;
    if (d.kind === 'extractor') return `<p>Produit ${(d.nodes || []).map(n => `<i data-ic="${({ arbre: 'bois', rocher: 'pierre', silex: 'silex', buisson: 'baies', herbes: 'fibres', argile: 'argile' } as Record<string, ItemId>)[n]}"></i>`).join(' ou ')}</p>`;
    return '';
  }
  private detailHtml(b: Building) {
    const d = BUILDINGS[b.type], s = this.sim.s;
    const why = !b.job && b.why && (b.stall || 0) > 2.5 ? `<p class="warn">${b.why === 'full' ? '■ À l\'arrêt : la sortie est pleine (rien ne part, ou le camp est plein).' : '? À l\'arrêt : il manque des matières premières.'}</p>` : '';
    if (d.kind === 'extractor') return `<p>${b.type === 'bucheron' ? `${b.n || 0} arbre(s) autour` : `Gisement ${'★'.repeat(b.n || 0)}`} · <b>${dec(this.sim.rate(b) * 60)}</b> <i data-ic="${b.res || 'bois'}"></i> / min</p>${why}`;
    if (d.kind === 'machine') { const r = d.recipe!; return `${this.recipeHtml(b.type)}<p class="muted">${dec(this.sim.rate(b) * 60)} / min · en attente : ${(Object.keys(r.inputs) as ItemId[]).map(k => `${b.buf[k] || 0} <i data-ic="${k}"></i>`).join(' ')}</p>${why}`; }
    if (d.kind === 'path') return `<p>Vitesse ×${dec(speedOf(b.level) * this.sim.mult('path'))}${b.item ? ` · porte <i data-ic="${b.item}"></i>` : ''}</p>`;
    if (d.kind === 'split') return `<p>Répartit à tour de rôle entre les 3 autres côtés.${b.item ? ` Porte <i data-ic="${b.item}"></i>` : ''}</p>`;
    if (d.kind === 'store') { const n = Object.values(b.buf).reduce((a, v) => a + (v || 0), 0); return `<p>Contient ${n} / ${RESERVE_CAP * b.level} : ${(Object.entries(b.buf) as [ItemId, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' ') || 'rien'}</p>${why}`; }
    if (d.kind === 'site') { const st = this.sim.stageDef; return st?.site ? `<p>${(Object.entries(st.site.need) as [ItemId, number][]).map(([k, v]) => `<i data-ic="${k}"></i> ${s.delivered[k] || 0}/${v}`).join(' · ')}</p>` : '<p>Le cercle est levé. Le feu sacré y brûle.</p>'; }
    if (d.kind === 'hub') {
      const work = s.units.filter(u => u.ph === 'work' || u.ph === 'go').length;
      return `<p>Place : <b>${fmt(this.sim.cap())}</b> par ressource. Bâtisseurs : <b>${s.units.length}</b> (${work} au travail) · travaux en attente : ${this.sim.pendingJobs()}</p>`;
    }
    return '';
  }

  // -------------------------------------------------------------------------------------- messages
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
    this.modal(`<h2>Pendant ton absence</h2><p class="muted">Ton clan a travaillé ${dur(seconds)}${seconds >= 12 * 3600 ? ' (au plus 12 h comptées)' : ''}.</p>
      ${list.length ? `<div class="gain">${list.map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${fmt(v)}</span>`).join('')}</div>` : '<p>Rien n\'est arrivé au camp : relie tes bâtiments au camp par des sentiers.</p>'}
      ${full.length ? `<p class="warn">Réserves pleines : ${full.map(k => ITEMS[k].name.toLowerCase()).join(', ')}. Agrandis-les en touchant le camp.</p>` : ''}
      ${s.research ? `<p>✦ Découverte en cours : <b>${TECH[s.research.id].name}</b> (${Math.floor(s.research.t / TECH[s.research.id].time * 100)} %)</p>` : ''}`,
    [['Reprendre', () => {}, true]]);
  }
  stageDone(title: string, story: string, unlocks: string) {
    this.modal(`<h2>Étape franchie !</h2><p><b>${title}</b></p><p>${story}</p><p class="unl">Nouveau : ${unlocks}</p>`, [['Continuer', () => {}, true]]);
  }
  found(id: PlaceId) {
    const p = PLACES[id];
    this.modal(`<h2>Découverte : ${p.name}</h2><p>${p.desc}</p>${p.gift ? `<div class="gain">${(Object.entries(p.gift) as [ItemId, number][]).map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${v}</span>`).join('')}</div>` : ''}`, [['Formidable', () => {}, true]]);
  }
  tech(id: TechId) {
    const t = TECH[id], b = BUILD_ORDER.find(x => BUILDINGS[x].tech === id);
    this.toast(`✦ Découverte terminée : ${t.name}${b ? ` — ${BUILDINGS[b].name} disponible` : ''}`, 4500);
    if (this.modalTick) this.modalTick();
  }
  explore(x: number, y: number) {
    const c = this.sim.canScout(x, y);
    if (!c.ok) { sfx.deny(); this.toast(c.why!); return; }
    const cost = this.sim.scoutCost(x, y);
    this.modal(`<h2>Envoyer un éclaireur ?</h2><p>Il part du camp vers ce point en dévoilant la carte, puis revient. Aller-retour : <b>${dur(this.sim.scoutTime(x, y))}</b> (il continue même si tu quittes le jeu).</p><div class="row">${costHtml(cost, this.sim.s.stock)}</div>`,
      [['Envoyer', () => { if (this.sim.sendScout(x, y)) { sfx.deliver(); this.toast('L\'éclaireur est parti.'); this.setMode({ kind: 'harvest' }); this.changed(); } }, true], ['Annuler', () => {}]]);
  }

  // -------------------------------------------------------------------------------------- savoir du clan
  private openTech() {
    const m = $('modal'), s = this.sim.s;
    m.innerHTML = `<div class="mbox wide"><h2>Savoir du clan <span class="x" id="uClose">✕</span></h2>
      <p class="muted">Chaque découverte coûte des ressources et du temps. Une seule à la fois ; elle avance même quand tu ne joues pas.</p>
      <div id="tRun"></div>
      <div class="tree">${BRANCHES.map(br => `<div class="branch"><h3>${br.name}</h3>${TECHS.filter(t => t.branch === br.id).map(t => `
        <button class="tc" data-t="${t.id}"><b>${t.name}</b><span class="muted">${t.desc}</span><span class="tcost">${costHtml(t.cost, s.stock)}</span><span class="tt">⏱ ${dur(t.time)}</span><span class="ts"></span></button>`).join('')}</div>`).join('')}</div></div>`;
    fillIcons(m); m.style.display = 'flex';
    $('uClose').onclick = () => this.closeModal();
    m.onclick = e => { if (e.target === m) this.closeModal(); };
    m.querySelectorAll<HTMLButtonElement>('.tc').forEach(b => b.onclick = () => {
      const id = b.dataset.t as TechId, c = this.sim.canResearch(id);
      if (this.sim.research(id)) { sfx.upgrade(); this.toast(`Le clan commence : ${TECH[id].name}`); this.changed(); }
      else { sfx.deny(); this.toast(c.why || ''); }
      tick();
    });
    const tick = () => {
      const r = s.research;
      setHtml($('tRun'), r ? `<div class="trun"><span>En cours : <b>${TECH[r.id].name}</b> · reste ${dur((TECH[r.id].time - r.t) / this.sim.mult('research'))}</span><div class="bar"><div style="width:${r.t / TECH[r.id].time * 100}%"></div></div><button id="tCancel">Annuler (tout est rendu)</button></div>` : '<p class="muted">Aucune découverte en cours : choisis-en une.</p>');
      const cb = document.getElementById('tCancel'); if (cb) cb.onclick = () => { this.sim.cancelResearch(); this.changed(); tick(); };
      m.querySelectorAll<HTMLElement>('.tc').forEach(b => {
        const id = b.dataset.t as TechId, st = this.sim.techState(id);
        b.className = `tc ${st} ${st === 'ok' && !this.sim.canResearch(id).ok ? 'cant' : ''}`;
        const txt = st === 'done' ? '✓ Découvert' : st === 'run' ? `${Math.floor(s.research!.t / TECH[id].time * 100)} %` : st === 'locked' ? '🔒' : '';
        const e = b.querySelector('.ts')!; if (e.textContent !== txt) e.textContent = txt;
      });
      markCosts(m, s.stock);
    };
    this.modalTick = tick; tick();
  }

  // -------------------------------------------------------------------------------------- production
  private hist: { made: Cost; used: Cost; camp: Cost }[] = [];
  private sample() {
    const s = this.sim.s;
    this.hist.push({ made: { ...s.made }, used: { ...s.used }, camp: { ...s.produced } });
    if (this.hist.length > 61) this.hist.shift();
    this.modalTick?.();
  }
  /** Débit par minute sur la dernière minute (ou depuis l'ouverture du jeu). */
  private rates() {
    const h = this.hist, a = h[0], b = h[h.length - 1], secs = Math.max(1, h.length - 1), out: Record<string, [number, number, number]> = {};
    for (const k of ITEM_ORDER) out[k] = a ? [((b.made[k] || 0) - (a.made[k] || 0)) / secs * 60, ((b.used[k] || 0) - (a.used[k] || 0)) / secs * 60, ((b.camp[k] || 0) - (a.camp[k] || 0)) / secs * 60] : [0, 0, 0];
    return out;
  }
  private openProd() {
    const m = $('modal'), s = this.sim.s;
    m.innerHTML = `<div class="mbox wide"><h2>Production <span class="x" id="uClose">✕</span></h2>
      <p class="muted">Sur la dernière minute. « Fabriqué » compte tout ce que produisent huttes, carrières et ateliers ; « utilisé », ce que les ateliers consomment.</p>
      <table class="prod"><thead><tr><th></th><th>Fabriqué</th><th>Utilisé</th><th>Arrivé au camp</th><th>Réserve</th></tr></thead><tbody>${ITEM_ORDER.map(k => `<tr data-k="${k}"><td><i data-ic="${k}"></i> ${ITEMS[k].name}</td><td class="a"></td><td class="b"></td><td class="c"></td><td class="d"><span></span><em><u></u></em></td></tr>`).join('')}</tbody></table>
      <p class="muted" id="pStall"></p></div>`;
    fillIcons(m); m.style.display = 'flex';
    $('uClose').onclick = () => this.closeModal();
    m.onclick = e => { if (e.target === m) this.closeModal(); };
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
      $('pStall').textContent = st.length ? `À l'arrêt : ${st.filter(b => b.why === 'need').length} en manque de matières, ${st.filter(b => b.why === 'full').length} avec la sortie pleine.` : 'Aucun bâtiment à l\'arrêt.';
    };
    this.modalTick = tick; tick();
  }
  private openMenu() {
    this.modal(`<h2>Menu</h2><p class="muted">La partie se sauvegarde toute seule sur cet appareil. Ton usine continue de produire quand tu ne joues pas (jusqu'à 12 h rattrapées), dans la limite de la place des réserves.</p><p class="muted">Version ${__APP_VERSION__}</p>`, [
      [muted ? 'Activer le son' : 'Couper le son', () => { setMuted(!muted); }],
      ['Exporter la sauvegarde', () => this.menu('export')],
      ['Importer une sauvegarde', () => this.menu('import')],
      ['Nouvelle partie', () => { if (confirm('Effacer cette partie et recommencer ?')) this.menu('reset'); }],
      ['Fermer', () => {}, true],
    ]);
  }
}
