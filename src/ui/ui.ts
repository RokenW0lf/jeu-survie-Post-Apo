/**
 * Interface en HTML par-dessus le jeu : réserves, grand projet, barre de construction, fiche d'un bâtiment.
 */
import { itemIcon } from '../game/art';
import { BUILD_ORDER, BUILDINGS, BuildingId, Cost, ITEM_ORDER, ITEMS, ItemId, levelCap, MAX_LEVEL, PROJECTS, speedOf, UPGRADES, upgradeCost } from '../game/data';
import { GameScene } from '../game/GameScene';
import { muted, setMuted, sfx } from '../game/sfx';
import { Building, hasAll, Sim } from '../game/sim';
import { buildingSprite } from '../game/art';

const $ = (id: string) => document.getElementById(id)!;
const fmt = (n: number) => n >= 10000 ? `${(n / 1000).toFixed(1).replace('.', ',')} k` : String(Math.floor(n));
const costHtml = (c: Cost, stock: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) =>
  `<span class="cost ${(stock[k] || 0) >= v ? '' : 'miss'}"><i data-ic="${k}"></i>${v}</span>`).join('');
const fillIcons = (root: HTMLElement) => root.querySelectorAll<HTMLElement>('i[data-ic]').forEach(e => { if (!e.firstChild) e.appendChild(itemIcon(e.dataset.ic as ItemId)); });
const mins = (s: number) => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`; };

export class Ui {
  private sel: Building | null = null;
  private projOpen = window.innerWidth > 900;
  constructor(private sim: Sim, private scene: GameScene, private menu: (cmd: 'export' | 'import' | 'reset') => void) {
    $('hud').innerHTML = `
      <div id="stock"></div>
      <div id="proj"></div>
      <div id="hint"></div>
      <div id="toasts"></div>
      <div id="info"></div>
      <div id="bar"><div id="tools"></div><div id="builds"></div></div>
      <div id="modal"></div>`;
    this.renderTools(); this.renderBuilds(); this.refresh();
    setInterval(() => this.refresh(), 250);
  }
  // -------------------------------------------------------------------------------------- outils et constructions
  private renderTools() {
    const t = $('tools'), m = this.scene.mode;
    t.innerHTML = '';
    const mk = (id: string, label: string, on: boolean, fn: () => void, title = '') => { const b = document.createElement('button'); b.className = `tool ${on ? 'on' : ''}`; b.id = id; b.innerHTML = label; b.title = title; b.onclick = fn; t.appendChild(b); };
    mk('tHarvest', '<b>✋</b><span>Récolter</span>', m.kind === 'harvest', () => this.setMode({ kind: 'harvest' }), 'Toucher une ressource pour la ramasser, un bâtiment pour le voir');
    mk('tRotate', '<b>↻</b><span>Tourner</span>', false, () => { this.scene.rotate(); this.flash('tRotate'); }, 'R');
    mk('tRemove', '<b>✖</b><span>Démolir</span>', m.kind === 'remove', () => this.setMode(m.kind === 'remove' ? { kind: 'harvest' } : { kind: 'remove' }), 'Tout est rendu');
    mk('tUp', '<b>✦</b><span>Savoir</span>', false, () => this.openUpgrades(), 'Améliorations permanentes du clan');
    mk('tMenu', '<b>≡</b><span>Menu</span>', false, () => this.openMenu());
  }
  private flash(id: string) { const e = $(id); e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 150); }
  private setMode(m: GameScene['mode']) { this.scene.setMode(m); this.renderTools(); this.renderBuilds(); }
  private renderBuilds() {
    const box = $('builds'), s = this.sim.s, m = this.scene.mode;
    box.innerHTML = '';
    for (const t of BUILD_ORDER) {
      const d = BUILDINGS[t], unlocked = this.sim.unlocked(t);
      if (!unlocked && d.unlock > s.stage + 1) continue; // on ne montre que la prochaine nouveauté
      const b = document.createElement('button');
      b.className = `bld ${m.kind === 'build' && m.type === t ? 'on' : ''} ${unlocked ? '' : 'locked'}`;
      b.dataset.t = t;
      const ic = t === 'sentier' ? '<span class="pathic"></span>' : '';
      b.innerHTML = `<div class="bic">${ic}</div><div class="bn">${d.name}</div><div class="bc">${unlocked ? costHtml(d.cost, s.stock) : 'Étape ' + (d.unlock + 1)}</div>`;
      if (t !== 'sentier') { const c = buildingSprite(t, 1); b.querySelector('.bic')!.appendChild(c); }
      b.title = d.desc;
      b.onclick = () => {
        if (!unlocked) { this.toast(`Débloqué à l'étape ${d.unlock + 1} du grand projet.`); sfx.deny(); return; }
        this.setMode(m.kind === 'build' && m.type === t ? { kind: 'harvest' } : { kind: 'build', type: t });
        if (this.scene.mode.kind === 'build') this.toast(t === 'sentier' ? 'Glisse le doigt pour tracer le sentier : il suit ton geste.' : `${d.name} : ${d.desc}`);
      };
      box.appendChild(b);
    }
    fillIcons(box);
  }
  // -------------------------------------------------------------------------------------- rafraîchissement
  private lastSig = '';
  refresh() {
    const s = this.sim.s;
    // réserves
    const st = $('stock');
    st.innerHTML = ITEM_ORDER.filter(k => (s.stock[k] || 0) > 0 || (s.produced[k] || 0) > 0).map(k => `<span class="chip" title="${ITEMS[k].name}"><i data-ic="${k}"></i>${fmt(s.stock[k] || 0)}</span>`).join('') || '<span class="muted">Réserves vides : touche les ressources pour récolter</span>';
    fillIcons(st);
    // coûts de la barre : seulement si les réserves ont changé (évite de recréer les boutons sous le doigt)
    const sig = ITEM_ORDER.map(k => Math.floor(s.stock[k] || 0)).join(',') + '|' + s.stage + '|' + JSON.stringify(this.scene.mode);
    if (sig !== this.lastSig) { this.lastSig = sig; this.updateCosts(); }
    this.renderProject(); this.renderHint(); this.renderInfo();
  }
  private updateCosts() {
    const s = this.sim.s;
    $('builds').querySelectorAll<HTMLElement>('.bld').forEach(b => {
      const t = b.dataset.t as BuildingId; if (!this.sim.unlocked(t)) return;
      b.classList.toggle('cant', !hasAll(s.stock, BUILDINGS[t].cost));
      b.querySelectorAll<HTMLElement>('.cost').forEach((c, i) => { const [k, v] = Object.entries(BUILDINGS[t].cost)[i] as [ItemId, number]; c.classList.toggle('miss', (s.stock[k] || 0) < v); });
    });
  }
  changed() { this.renderBuilds(); this.refresh(); }
  private projSig = '';
  private renderProject() {
    const s = this.sim.s, p = PROJECTS[s.project], el = $('proj');
    if (!p) { el.innerHTML = ''; return; }
    const done = this.sim.projectDone, st = p.stages[s.stage];
    // ne reconstruire que si quelque chose a changé (sinon le bouton « Livrer » se recrée sous le doigt)
    const sig = `${s.stage}|${this.projOpen}|${JSON.stringify(s.delivered)}|${ITEM_ORDER.map(k => Math.floor(s.stock[k] || 0)).join(',')}|${Math.floor(s.sustained / 5)}|${Math.ceil(s.flame)}`;
    if (sig === this.projSig) return;
    this.projSig = sig;
    let body = '';
    if (done) body = `<p>${p.done}</p><p class="muted">L'âge du bronze arrive dans la prochaine version : continue d'agrandir et d'améliorer ton usine.</p>`;
    else if (st.deliver) {
      body = `<p class="story">${st.story}</p>` + (Object.entries(st.deliver) as [ItemId, number][]).map(([k, v]) => {
        const got = s.delivered[k] || 0, have = Math.floor(s.stock[k] || 0);
        return `<div class="req"><i data-ic="${k}"></i><div class="bar"><div style="width:${Math.min(100, got / v * 100)}%"></div><span>${got} / ${v}</span></div><span class="muted">${have ? '+' + fmt(have) : ''}</span></div>`;
      }).join('') + `<button id="pDeliver" class="main">Livrer depuis le camp</button>`;
    } else if (st.sustain) {
      const { item, perMin, minutes } = st.sustain;
      body = `<p class="story">${st.story}</p><div class="req"><i data-ic="${item}"></i><div class="bar fire"><div style="width:${Math.min(100, s.sustained / (minutes * 60) * 100)}%"></div><span>${mins(s.sustained)} / ${minutes} min</span></div></div>
        <p class="muted">${s.flame > 0 ? `🔥 Le feu brûle (réserve ${Math.ceil(s.flame)} s) · il consomme ${perMin} ${ITEMS[item].name.toLowerCase()} par minute` : `⚠ Le feu est éteint : il faut ${perMin} ${ITEMS[item].name.toLowerCase()}/min au camp`}</p>`;
    }
    el.className = this.projOpen ? 'open' : '';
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
    fillIcons(el);
  }
  private renderHint() {
    const s = this.sim.s, has = (t: BuildingId) => s.buildings.some(b => b.type === t);
    let h = '';
    if (!has('bucheron') && (s.stock.bois || 0) < 6) h = 'Touche les arbres pour ramasser du bois (il en faut 6 pour une hutte de bûcheron).';
    else if (!has('bucheron')) h = 'Choisis « Hutte de bûcheron » en bas, puis touche une case à la lisière d\'un bois (plus d\'arbres autour = plus de bois).';
    else if (!s.hints.hub) h = 'Relie la hutte au camp : choisis « Sentier » et glisse le doigt de la hutte jusqu\'au camp. La flèche jaune de la hutte doit donner sur le sentier (bouton Tourner).';
    else if (!has('carriere')) h = 'Il faut de la pierre : pose une Carrière SUR un gisement de pierres (taches grises au sol). Les gisements riches (★★★) sont plus loin.';
    else if (!this.sim.projectDone && this.sim.stageDef?.deliver && s.stage === 0) h = 'Quand le camp a assez de bois et de pierre, livre-les au grand projet (en haut à droite).';
    else if (s.stage === 1 && !has('taille')) h = 'Les outils : un Atelier de taille reçoit du silex ET du bois par des sentiers, et renvoie des outils.';
    else h = '';
    const el = $('hint'); el.textContent = h; el.style.display = h ? 'block' : 'none';
  }
  // -------------------------------------------------------------------------------------- fiche d'un bâtiment
  select(b: Building | null) { this.sel = b; this.renderInfo(true); }
  private infoKey = '';
  /** Fiche : la structure (boutons) n'est recréée que si le bâtiment, son niveau ou l'étape changent ; le reste est mis à jour sur place. */
  private renderInfo(force = false) {
    const el = $('info'), b = this.sel, s = this.sim.s;
    document.body.classList.toggle('sel', !!b && s.buildings.includes(b));
    if (!b || !s.buildings.includes(b)) { el.style.display = 'none'; this.sel = null; this.infoKey = ''; return; }
    const d = BUILDINGS[b.type], up = this.sim.canUpgrade(b);
    const key = `${b.id}|${b.level}|${s.stage}`;
    if (force || key !== this.infoKey) {
      this.infoKey = key;
      const lvl = b.type === 'camp' ? '' : `<span class="lv">Niv. ${b.level}${'★'.repeat(b.level)}</span>`;
      const upHtml = b.type === 'camp' ? '' : b.level >= MAX_LEVEL ? '<p class="muted">Niveau maximal de cet âge.</p>' :
        `<div class="uprow"><button id="iUp" class="main">Améliorer → niv. ${b.level + 1} (×${(speedOf(b.level + 1) / speedOf(b.level)).toFixed(1).replace('.', ',')} vitesse)</button><span id="iUpC"></span></div>`;
      el.innerHTML = `<div class="ih"><b>${d.name}</b> ${lvl}<span class="x" id="iClose">✕</span></div><p class="muted">${d.desc}</p><div id="iDetail"></div>${upHtml}
        ${b.type !== 'camp' ? `<div class="row"><button id="iRot">↻ Tourner</button><button id="iDel">✖ Démolir (tout est rendu)</button></div>` : ''}`;
      el.style.display = 'block';
      $('iClose').onclick = () => this.scene.select(null);
      const iu = document.getElementById('iUp'); if (iu) iu.onclick = () => { if (this.sim.upgrade(b)) { sfx.upgrade(); this.scene.syncBuildings(); this.scene.floatText(b.x * 16 + 8, b.y * 16 - 6, `Niveau ${b.level} !`, '#f0d070'); this.changed(); this.renderInfo(true); } else { sfx.deny(); this.toast(this.sim.canUpgrade(b).why || ''); } };
      const ir = document.getElementById('iRot'); if (ir) ir.onclick = () => { b.dir = ((b.dir + 1) % 4) as Building['dir']; this.scene.syncBuildings(); };
      const idl = document.getElementById('iDel'); if (idl) idl.onclick = () => { this.sim.remove(b); sfx.remove(); this.scene.syncBuildings(); this.scene.select(null); this.changed(); };
    }
    // parties qui bougent
    let detail = '';
    if (d.kind === 'extractor') {
      const n = this.sim.nodesAround(b.type, b.x, b.y);
      detail = `<p>${b.type === 'bucheron' ? `${n.count} arbre(s) autour` : `Gisement ${'★'.repeat(n.count)}`} · <b>${(this.sim.rate(b) * 60).toFixed(1).replace('.', ',')}</b> ${n.res ? ITEMS[n.res].name.toLowerCase() : ''} / min${b.out ? ' · <span style="color:var(--red)">sortie bloquée</span>' : ''}</p>`;
    } else if (d.kind === 'machine') {
      const r = d.recipe!;
      detail = `<p>${(Object.entries(r.inputs) as [ItemId, number][]).map(([k, v]) => `${v} <i data-ic="${k}"></i>`).join(' + ')} → ${r.n} <i data-ic="${r.output}"></i> · ${(this.sim.rate(b) * 60).toFixed(1).replace('.', ',')} / min</p>
        <p class="muted">En attente : ${(Object.keys(r.inputs) as ItemId[]).map(k => `${ITEMS[k].name} ${b.buf[k] || 0}`).join(' · ')}${b.out ? ' · sortie bloquée' : ''}</p>`;
    } else if (d.kind === 'path') detail = `<p>Vitesse ×${speedOf(b.level).toFixed(1).replace('.', ',')}${b.item ? ` · porte : ${ITEMS[b.item].name.toLowerCase()}` : ''}</p>`;
    else if (d.kind === 'hub') detail = `<p>Tout ce qui arrive ici entre dans les réserves. Relie tes huttes et ateliers au camp par des sentiers.</p>`;
    const det = document.getElementById('iDetail');
    if (det && det.dataset.h !== detail) { det.dataset.h = detail; det.innerHTML = detail; fillIcons(det); }
    const iu = document.getElementById('iUp') as HTMLButtonElement | null;
    if (iu) {
      iu.classList.toggle('dim', !up.ok);
      const c = document.getElementById('iUpC')!, html = b.level < levelCap(s.stage) ? costHtml(upgradeCost(b.type, b.level), s.stock) : `<span class="muted">${up.why}</span>`;
      if (c.dataset.h !== html) { c.dataset.h = html; c.innerHTML = html; fillIcons(c); }
    }
  }
  // -------------------------------------------------------------------------------------- messages, menus
  toast(msg: string, ms = 2800) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, ms);
    while ($('toasts').children.length > 3) $('toasts').firstChild!.remove();
  }
  modal(html: string, buttons: [string, () => void, boolean?][]) {
    const m = $('modal');
    m.innerHTML = `<div class="mbox">${html}<div class="row mb"></div></div>`;
    const row = m.querySelector('.mb')!;
    for (const [l, fn, main] of buttons) { const b = document.createElement('button'); b.textContent = l; if (main) b.className = 'main'; b.onclick = () => { m.style.display = 'none'; fn(); }; row.appendChild(b); }
    fillIcons(m); m.style.display = 'flex';
  }
  /** Bilan de la production pendant l'absence. */
  offlineReport(seconds: number, gained: Cost) {
    const list = (Object.entries(gained) as [ItemId, number][]);
    if (seconds < 60) return;
    this.modal(`<h2>Pendant ton absence</h2><p class="muted">Ton clan a travaillé ${mins(seconds)}${seconds >= 12 * 3600 ? ' (au plus 12 h comptées)' : ''}.</p>
      ${list.length ? `<div class="gain">${list.map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${fmt(v)}</span>`).join('')}</div>` : '<p>Rien n\'est arrivé au camp : relie tes bâtiments au camp par des sentiers.</p>'}`,
    [['Reprendre', () => {}, true]]);
  }
  stageDone(title: string, story: string, unlocks: string) {
    this.modal(`<h2>Étape franchie !</h2><p><b>${title}</b></p><p>${story}</p><p class="unl">Nouveau : ${unlocks}</p>`, [['Continuer', () => {}, true]]);
  }
  /** Améliorations du clan : permanentes, sans fin, de plus en plus chères. */
  private openUpgrades() {
    const m = $('modal'), s = this.sim.s;
    const render = () => {
      m.innerHTML = `<div class="mbox"><h2>Savoir du clan <span class="x" id="uClose" style="float:right;cursor:pointer">✕</span></h2>
        <p class="muted">Des améliorations permanentes qui accélèrent toute l'usine. Elles ne s'arrêtent jamais : chaque niveau coûte plus cher que le précédent.</p>
        ${UPGRADES.map(u => { const lv = s.up[u.id] || 0, c = this.sim.canUpgradeClan(u.id), locked = c.why?.startsWith('Débloqué');
          return `<div class="upg ${locked ? 'locked' : ''}"><div><b>${u.name}</b> <span class="lv">niv. ${lv}</span><div class="muted">${u.desc} Actuellement ×${this.sim.mult(u.id).toFixed(2).replace('.', ',')}.</div>
            <div>${locked ? `<span class="muted">${c.why}</span>` : costHtml(c.cost, s.stock)}</div></div>
            <button data-u="${u.id}" class="main ${c.ok ? '' : 'dim'}" ${locked ? 'disabled' : ''}>+${Math.round(u.per * 100)} %</button></div>`; }).join('')}
        </div>`;
      fillIcons(m);
      $('uClose').onclick = () => { m.style.display = 'none'; };
      m.querySelectorAll<HTMLButtonElement>('button[data-u]').forEach(b => b.onclick = () => {
        if (this.sim.upgradeClan(b.dataset.u as never)) { sfx.upgrade(); this.toast('Le clan progresse !'); this.changed(); } else { sfx.deny(); this.toast(this.sim.canUpgradeClan(b.dataset.u as never).why || ''); }
        render();
      });
    };
    render(); m.style.display = 'flex';
    m.onclick = e => { if (e.target === m) m.style.display = 'none'; };
  }
  private openMenu() {
    this.modal(`<h2>Menu</h2><p class="muted">La partie se sauvegarde toute seule sur cet appareil. Ton usine continue de produire quand tu ne joues pas (jusqu'à 12 h rattrapées).</p>`, [
      [muted ? 'Activer le son' : 'Couper le son', () => { setMuted(!muted); }],
      ['Exporter la sauvegarde', () => this.menu('export')],
      ['Importer une sauvegarde', () => this.menu('import')],
      ['Nouvelle partie', () => { if (confirm('Effacer cette partie et recommencer ?')) this.menu('reset'); }],
      ['Fermer', () => {}, true],
    ]);
  }
}
