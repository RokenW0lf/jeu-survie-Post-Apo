import type { Nest } from './game/flora';
import Phaser from 'phaser';
import * as art from './game/art';
import './ui/style.css';
import { BUILDINGS, ITEM_ORDER, footprint, PlaceId, PROJECTS, TechId } from './game/data';
import { GameScene } from './game/GameScene';
import { groundSig, clearGroundCache, preloadGround, setGroundSig } from './game/groundCache';
import { exportSave, importSave, load, save, wipe } from './game/save';
import { sfx } from './game/sfx';
import { applyWorldChanges, Building, GameState, newState, Sim } from './game/sim';
import { catchUpAsync, Report } from './game/offline';
import { Cosmos } from './game/cosmos';
import { planetBall } from './game/art';
import { PERILS, WorldId, WORLDS } from './game/worlds';
import { BiomeId, generate, setWorldSize, WORLD_SIZES, WorldKind, WorldSize } from './game/world';
import { titleBanner } from './ui/title';
import { Ui } from './ui/ui';
import { curKey, MY, echoOf, forget, goTo, LAWS, lightUniverse, LawId, registry } from './game/universe';

/** Graine du monde : un nombre, ou n'importe quel mot (le même mot donne le même monde) ; vide = au hasard. */
function seedOf(t: string): number {
  t = t.trim(); if (!t) return Math.floor(Math.random() * 1e9); if (/^\d{1,9}$/.test(t)) return +t;
  let h = 7; for (const c of t.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 999999937; return h;
}
/** Nouvelle partie : sorte de monde et taille (chaque monde est tiré au hasard). */
function pickWorld(): Promise<{ kind: WorldKind; size: number; seed?: string }> {
  return new Promise(res => {
    const ld = document.getElementById('loading'); if (ld) ld.style.display = 'none';
    const el = document.createElement('div'); el.id = 'newgame';
    let kind: WorldKind = 'proc';
    const kinds: [WorldKind, string, string][] = [
      ['proc', 'Procédural', 'Un vrai monde ouvert : tu nais dans le pays de départ, les biomes se mêlent tout autour, de plus en plus rudes au loin. Aucune barrière : montagnes percées de passages, lacs, rivières à gué.'],
      ['cercle', 'Vallée fermée', 'Ta vallée est entourée de montagnes ; six régions attendent derrière des cols bouchés par des éboulis, qui s\'ouvrent au fil des âges.'],
    ];
    const sizes: [WorldSize, string, string][] = [
      ['petit', 'Petit', 'Tout est proche : parties plus courtes.'],
      ['moyen', 'Moyen', 'L\'équilibre : de longs sentiers.'],
      ['grand', 'Grand', 'Des distances immenses : pour bâtir en grand.'],
      ['infini', 'Infini', 'Le monde s\'étend sans fin, généré au fil de l\'exploration.'],
    ];
    let seed = '';
    let ban: HTMLCanvasElement | null = null; const reg = registry(), me = reg.list.find(u => u.id === MY)!;
    const render = () => {
      el.innerHTML = `<div class="ngbox"><div class="ngban"></div><h1>${me.id ? me.name.toUpperCase() : 'FORGE DES ÂGES'}</h1><p>${me.id ? `Un univers neuf${me.laws.length ? `, sous ${me.laws.length > 1 ? 'les lois' : 'la loi'} ${me.laws.map(l => `<b>${LAWS[l].icon} ${LAWS[l].name}</b>`).join(' et ')}` : ''}. Tes autres univers t'attendent, intacts. <button id="ngback" class="nglink">Revenir au Premier Feu</button>` : 'Du premier feu aux autres mondes : bâtis une usine qui traverse le temps. Chaque monde est tiré au hasard.'}</p>
        <div class="ngkinds">${kinds.map(([k, n, d]) => `<button data-k="${k}" class="${k === kind ? 'on' : ''}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
        <p class="ngq">Quelle taille ? <label class="ngseed">Graine (facultatif) <input id="ngseed" maxlength="24" placeholder="au hasard" value="${seed}"></label></p>
        <div class="ngopts">${sizes.map(([k, n, d]) => { const off = k === 'infini' && kind === 'cercle'; return `<button data-s="${k}" ${off ? 'disabled' : ''}><b>${n}</b><small>${k === 'infini' ? (off ? 'monde procédural seulement' : 'sans bord') : `${WORLD_SIZES[k]} × ${WORLD_SIZES[k]} cases`}</small><span>${d}</span></button>`; }).join('')}</div></div>`;
      const si = el.querySelector<HTMLInputElement>('#ngseed')!; si.oninput = () => { seed = si.value.replace(/["<>&]/g, ''); };
      const bk = el.querySelector<HTMLButtonElement>('#ngback'); if (bk) bk.onclick = () => { goTo(0); location.reload(); };
      ban ||= titleBanner(); el.querySelector('.ngban')!.appendChild(ban);
      el.querySelectorAll<HTMLButtonElement>('button[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k as WorldKind; render(); });
      el.querySelectorAll<HTMLButtonElement>('button[data-s]').forEach(b => b.onclick = () => {
        el.remove(); if (ld) { ld.style.display = ''; const e = document.getElementById('lerr'); if (e) e.textContent = ''; const r = document.getElementById('lreset'); if (r) r.style.display = 'none'; }
        res({ kind, size: WORLD_SIZES[b.dataset.s as WorldSize], seed });
      });
    };
    render(); document.body.appendChild(el);
  });
}
let state: GameState | null = load();
const fresh = !state;
if (!state) {
  // ?taille=petit|moyen|grand|infini&monde=proc|cercle : pas de question (tests, liens)
  const q = new URLSearchParams(location.search), qs = q.get('taille') as WorldSize | null, qk = q.get('monde') as WorldKind | null;
  const pick: { size: number; kind: WorldKind; seed?: string } = qs && WORLD_SIZES[qs] ? { size: WORLD_SIZES[qs], kind: qk === 'proc' ? 'proc' as WorldKind : 'cercle' as WorldKind } : await pickWorld();
  setWorldSize(pick.size);
  const seed = seedOf(q.get('graine') || pick.seed || ''), w0 = generate(seed, pick.kind);
  state = newState(seed, w0); state.size = pick.size; state.worldKind = pick.kind;
  { const r = registry(), u = r.list.find(x => x.id === MY)!; state.laws = u.laws; state.echo = echoOf(r, MY); if (u.id) Object.assign(state.stock, { baies: 200, bois: 150, pierre: 150, silex: 40 }); } // la braise n'arrive pas les mains vides
} else setWorldSize(state.size || 576);
const T0 = performance.now();
const world = generate(state.seed, state.worldKind || 'cercle', state.gen || 1);
if (state.hints.migrated02 && !state.hints.migrated02done) { // ancienne carte : le camp prend sa place sur la nouvelle
  const c = state.buildings.find(b => b.type === 'camp'); if (c) { c.x = world.camp.x; c.y = world.camp.y; }
  state.hints.migrated02done = true;
}
applyWorldChanges(state, world);
const home = new Sim(state, world), cosmos = new Cosmos(home), sim = cosmos.view, here = sim.s.wid; // `sim` : le monde qu'on regarde ; `home` : la Terre, qui porte toute la partie
const T1 = performance.now();

// production pendant l'absence (rattrapée avant d'afficher le jeu)
const away = fresh ? 0 : (Date.now() - state.lastSeen) / 1000;
/** Avancement du rattrapage sur l'écran de chargement (le calcul tourne dans un autre fil : la page reste vivante). */
function loadingText(t: string) {
  let el = document.getElementById('lprog');
  if (!el) { el = document.createElement('div'); el.id = 'lprog'; el.style.cssText = 'margin-top:10px;font-size:12px;letter-spacing:0;opacity:.8'; document.getElementById('lbar')?.after(el); }
  el.textContent = t;
}
let report: Report | null = null;
if (away > 30) {
  report = await catchUpAsync(cosmos, away, f => loadingText(`Ton usine a tourné pendant ton absence… ${Math.round(f * 100)} %`));
  state = home.s;
}
const T2 = performance.now();

let resetting = false, catching = false;
const scene = new GameScene();
let ui: Ui;
function onReady() {
  ui = new Ui(sim, scene, cmd => {
    if (cmd === 'export') { navigator.clipboard?.writeText(exportSave(home.s)).then(() => ui.toast('Sauvegarde copiée dans le presse-papiers.'), () => prompt('Copie ce texte :', exportSave(home.s))); }
    if (cmd === 'import') { const t = prompt('Colle ta sauvegarde :'); const s = t && importSave(t); if (s) { resetting = true; localStorage.setItem(curKey(), JSON.stringify(s)); location.reload(); } else if (t) ui.toast('Sauvegarde illisible.'); }
    if (cmd.startsWith('monde:')) { // aller sur un autre monde : la page se recharge là-bas, tout continue de tourner
      const to = cmd.slice(6) as WorldId | 'terre'; if (!cosmos.of(to) || to === (here || 'terre')) return; if (to === 'terre') delete home.s.here; else home.s.here = to;
      if (!save(home.s)) { ui.toast('Plus de place sur cet appareil : exporte une sauvegarde d\'abord.', 6000); if (here) home.s.here = here; else delete home.s.here; return; } resetting = true;
      const el = document.createElement('div'); el.id = 'voyage'; if (to !== 'terre' && to !== 'orbite') el.appendChild(planetBall(to, 40)); const t = document.createElement('div'); t.textContent = to === 'terre' ? 'Retour sur Terre…' : `En route vers ${WORLDS[to].name}…`; el.appendChild(t); document.body.appendChild(el); sfx.stage(); setTimeout(() => location.reload(), 700); return;
    }
    if (cmd.startsWith('uni:')) { // allumer un univers (lois séparées par des virgules), ou aller dans un autre
      if (!save(home.s)) { ui.toast('Plus de place sur cet appareil : exporte une sauvegarde d\'abord, rien n\'a été changé.', 6000); return; }
      const [, what, arg] = cmd.split(':'); const before = MY;
      if (what === 'new') { const cost = 1; if ((home.s.stock.braise || 0) < cost && !home.s.dev) { ui.toast('Il faut une braise.'); return; } home.s.stock.braise = Math.max(0, (home.s.stock.braise || 0) - cost); save(home.s); if (!lightUniverse((arg ? arg.split(',') : []) as LawId[])) { home.s.stock.braise! += cost; save(home.s); ui.toast('Impossible d\'allumer un univers de plus.'); return; } }
      else if (what === 'go') { if (+arg === before || !goTo(+arg)) return; }
      else if (what === 'off') { forget(+arg); return; }
      resetting = true; location.reload(); return;
    }
    if (cmd === 'reset') { resetting = true; const cu = MY; if (cu) { forget(cu); location.reload(); return; } wipe(); clearGroundCache().finally(() => location.reload()); }
    // mode développeur : la partie d'avant est mise de côté (une seule fois), puis on recharge pour tout remettre à plat
    const keep = () => { try { if (!localStorage.getItem(curKey() + '-avant-dev')) localStorage.setItem(curKey() + '-avant-dev', JSON.stringify(home.s)); } catch { /* stockage plein */ } };
    if (cmd === 'dev') { keep(); home.devUnlock(true); for (const w of Object.values(home.s.worlds || {})) { w!.dev = true; w!.devInf = true; } save(home.s); resetting = true; location.reload(); }
    if (cmd === 'devinf') { if (!home.s.dev) keep(); const inf = !home.s.devInf; for (const q of cosmos.sims.values()) { q.s.dev = true; q.s.devInf = inf; if (inf) q.devFill(); } save(home.s); ui.changed(); ui.toast(home.s.devInf ? 'Ressources infinies : les réserves restent pleines.' : 'Ressources normales.'); }
    if (cmd === 'undev') { const t = localStorage.getItem(curKey() + '-avant-dev'); if (t) { resetting = true; localStorage.setItem(curKey(), t); localStorage.removeItem(curKey() + '-avant-dev'); location.reload(); } }
  }, cosmos);
  home.onStage = () => {
    sfx.stage(); scene.syncBuildings(); ui.changed();
    const p = PROJECTS[home.s.project], prev = p.stages[home.s.stage - 1];
    if (home.s.stage === 0) ui.ageScreen(home.s.project, false, () => {});
    else if (home.projectDone) ui.ageScreen(home.s.project, true, () => { if (PROJECTS[home.s.project + 1]) ui.toast('Un nouvel âge t\'attend : ouvre le grand projet (en haut à droite) quand tu es prêt.', 6000); });
    else ui.stageDone(prev.title, p.stages[home.s.stage].story, prev.unlocks);
    save(home.s);
  };
  home.onTimeOut = () => ui.toast('Plus d\'instants : le temps reprend son pas normal.', 5000);
  home.onSail = b => { if (!here) scene.sailShot(b); };
  if (here) home.onTech = id => { sfx.upgrade(); ui.tech(id); ui.changed(); };
  cosmos.onPeril = (p, f) => { const d = PERILS[p], mine = p === here; if (f === 'soon') { sfx.deny(); if (!mine) ui.toast(`${WORLDS[p].icon} ${mine ? '' : `${WORLDS[p].name} : `}${d.soon} (dans une minute et demie).`, 7000); } else if (f === 'now') { if (mine) sfx.stage(); else ui.toast(`⚠ ${mine ? '' : `${WORLDS[p].name} : `}${d.now}.`, 6000); } else ui.toast(`${WORLDS[p].icon} ${mine ? '' : `${WORLDS[p].name} : `}${d.end}. Rien n'est perdu ; la prochaine fois sera plus rude.`, 5000); ui.changed(); };
  if (here) sim.onLocal = t => { sfx.upgrade(); ui.local(t); ui.changed(); };
  let shotAt = 0; cosmos.onFlora = (e, x, y, n) => { if (e === 'tir') { if (here === 'selve' && performance.now() - shotAt > 70 && scene.sees(x, y)) { shotAt = performance.now(); sfx.shoot(n); } return; } ui.flora(e, x, y, n, here === 'selve'); if (e === 'casse' && here === 'selve') scene.syncBuildings(); };
  cosmos.onShip = (p, up) => { if (p === (here || 'terre')) sim.landed(up); };
  document.getElementById('loading')?.remove();
  console.log(`démarrage : monde ${(T1 - T0) | 0} ms, rattrapage ${(T2 - T1) | 0} ms, scène ${(performance.now() - T2) | 0} ms`);
  const refund = (sim.s.hints as unknown as Record<string, string>).refund07;
  if (here && !sim.s.hints.arrive) {
    sim.s.hints.arrive = true; sim.s.hints.savoir31 = true; const w = WORLDS[here];
    ui.modal(`<h2>${w.icon} ${w.name}</h2><p>${w.story}</p><p><b>La règle de ce monde :</b> ${w.rule}</p><p>${w.tip}</p><p class="muted">Ici tout marche comme sur Terre : explore, pose, relie à l'avant-poste. Si un schéma demande ce que tu n'as pas, laisse-le en place : la Terre l'envoie toute seule. Pour voyager : bouton 🌍.</p>`, [['Se poser', () => {}, true]]);
  } else if (here && !sim.s.hints.savoir31) {
    sim.s.hints.savoir31 = true;
    ui.modal(`<h2>${WORLDS[here].icon} ${WORLDS[here].name} a son propre savoir</h2><p>Chaque monde a maintenant <b>ses bâtiments à lui</b>, et son arbre de découvertes, payé avec ce qu'on trouve sur place. Ce qu'on bâtit sur Terre ne sert plus ici.</p><p>Tout ce que tu avais posé reste en place et continue de tourner${sim.s.lt?.length ? ', et ce que tu savais déjà faire ici reste su' : ''}. Ouvre <b>✦</b>.</p>`, [['Voir', () => {}, true]]);
  } else if (home.s.hints.monde3 && !home.s.hints.monde3seen) {
    home.s.hints.monde3seen = true;
    ui.modal(`<h2>Forge des Âges 3.0 : de vrais mondes</h2><p>La station et les colonies étaient des petites grilles. Ce sont maintenant des <b>mondes entiers</b> : tu t'y poses, tu explores, tu bâtis comme sur Terre, chacun avec sa règle. Tous tournent en même temps.</p><p>Tes avant-postes t'attendent là-bas, et <b>tout ce que tes modules avaient coûté est dans leurs réserves</b>. Tes vaisseaux sont toujours sur leurs routes. Ouvre 🌍.</p>`, [['Compris', () => {}, true]]);
  } else if (sim.s.hints.migrated16 && !sim.s.hints.migrated16seen) {
    sim.s.hints.migrated16seen = true;
    ui.modal(`<h2>Forge des Âges 1.6 : le monde s'agrandit</h2><p>Ta vallée est maintenant au centre d'un monde <b>neuf fois plus grand</b>. Au-delà de la ceinture de montagnes, <b>six régions</b> (collines rouges, forêt profonde, marais, steppe, toundra, terres de feu) ont chacune leurs ressources. On y passe par des <b>cols</b> bouchés par des éboulis, qu'on dégage quand l'âge de la région est venu.</p><p>Le <b>fer</b> n'est plus dans la vallée : il affleure dans les Collines rouges.${sim.s.project >= 2 ? ' Ton clan, déjà à l\'âge du fer, trouve le col ouvert.' : ''} Les veines déjà exploitées par tes mines restent là : rien n'est perdu.</p><p>Nouveau aussi : la <b>carte du monde</b> (🗺, en haut à gauche), et des gisements cachés que le savoir fait apparaître.</p>`, [['Explorer', () => {}, true]]);
  } else if (sim.s.hints.migrated12 && !sim.s.hints.migrated12seen) {
    sim.s.hints.migrated12seen = true;
    ui.modal(`<h2>Forge des Âges 1.2 : le village</h2><p>Tes bâtisseurs sont maintenant des <b>villageois</b> : ils ont besoin de <b>logements</b> (huttes, maisons) et mangent des <b>baies</b>. Avec de la place et des vivres, le clan grandit ; sans nourriture, une longue famine fait perdre des villageois (jamais le chef).</p><p>Les lieux découverts sont des <b>ruines de civilisations perdues</b> à restaurer. Ceux que tu avais déjà trouvés restent acquis.</p><p>Ton chef contourne maintenant les obstacles, et peut construire et aider partout où il voit.</p>`, [['Découvrir', () => {}, true]]);
  } else   if (sim.s.hints.migrated07 && !sim.s.hints.migrated07seen) {
    sim.s.hints.migrated07seen = true;
    const r = refund ? Object.entries(JSON.parse(refund) as Record<string, number>).filter(([, v]) => v > 0) : [];
    ui.modal(`<h2>Forge des Âges 0.7</h2><p>Plus d'améliorations par niveau : le savoir débloque maintenant des <b>machines plus performantes</b> (sentier battu, grande carrière…) qu'on pose par-dessus les anciennes. L'arbre du savoir avance <b>par rangs</b>. On construit d'abord un <b>schéma</b>, puis on lance les travaux. Et ton <b>chef</b> suit la caméra pour découvrir la carte.</p>${r.length ? `<p>Ce que tu avais payé pour les anciennes améliorations t'est rendu :</p><div class="gain">${r.map(([k, v]) => `<span class="chip big"><i data-ic="${k}"></i>+${Math.round(v)}</span>`).join('')}</div>` : ''}<p class="muted">Ce que tu avais déjà débloqué reste disponible.</p>`, [['Découvrir', () => {}, true]]);
  } else if (report) ui.offlineReport(report.seconds, report.gained);
  else if (fresh && MY) ui.modal(`<h2>${registry().list.find(u => u.id === MY)!.name}</h2><p>Ton clan vient de s'installer. Ici, personne n'a jamais vu de feu ; mais dans la poche de l'enfant, il y a une braise.</p>${sim.s.echo ? `<p class="unl">Tes autres univers résonnent : récolteurs et ateliers vont ${Math.round(sim.s.echo * 100)} % plus vite.</p>` : ''}${(sim.s.laws || []).map(l => `<p>${LAWS[l].icon} <b>${LAWS[l].name}</b> : ${LAWS[l].plus} ${LAWS[l].minus}</p>`).join('')}<p class="muted">Pour changer d'univers : bouton 🔥, en haut.</p>`, [['Commencer', () => {}, true]]);
  else if (fresh) ui.modal(`<h2>Forge des Âges</h2><p>Ton clan vient de s'installer. Ramasse à la main, puis fais construire des huttes qui travaillent pour toi, relie-les au camp par des sentiers, découvre le savoir et explore la carte.</p><p><b>Premier grand projet : le Feu sacré.</b></p><p class="muted">Ton usine continue de produire quand tu ne joues pas.</p>`, [['Commencer', () => {}, true]]);
}
// le sol déjà peint autour du camp est relu avant d'ouvrir la scène (instantané) ; le reste se lit en jouant
const vs = sim.s, vw = sim.w; setGroundSig(groundSig(sim));
const camp0 = vs.buildings.find(b => b.type === 'camp') || vw.camp, around: [number, number][] = [];
for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) around.push([Math.floor(camp0.x / 32) + i, Math.floor(camp0.y / 32) + j]);
preloadGround(vs.seed, around).finally(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#2e3a22', pixelArt: true, roundPixels: true, banner: false,
    render: { antialias: false, powerPreference: 'high-performance', batchSize: 4096 },
    input: { activePointers: 3 }, disableContextMenu: true,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    scene: [],
  });
  game.scene.add('game', scene, true, {
    sim, world: vw, ready: onReady,
    host: {
      play: (dt: number) => cosmos.play(dt),
      select: (b: Building | null) => ui?.select(b), toast: (m: string) => ui?.toast(m), changed: () => ui?.changed(), pick: () => ui?.pick(),
      removeSel: (n: number) => ui?.removeSel(n), plan: (n: number) => ui?.plan(n),
      found: (id: PlaceId) => ui?.found(id), col: (id: BiomeId) => ui?.col(id), nest: (n: Nest) => ui?.nest(n), chapter: (lv: number) => ui?.chapter(lv), region: (id: BiomeId) => ui?.region(id), restored: (id: PlaceId) => ui?.restored(id), tech: (id: TechId) => ui?.tech(id),
    },
  });
});
// sauvegarde régulière, et en quittant
let full = false; setInterval(() => { if (!resetting && !catching && !save(home.s) && !full) { full = true; ui?.toast('Plus de place sur cet appareil : la partie ne s\'enregistre plus. Exporte-la (☰), ou laisse s\'éteindre un univers.', 12000); } }, 10000);
addEventListener('pagehide', () => { if (!resetting && !catching) save(home.s); });
addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!resetting && !catching) save(home.s); return; }
  // retour sur l'onglet : rattraper le temps passé
  const gone = (Date.now() - home.s.lastSeen) / 1000;
  if (gone > 30 && !catching) {
    // le jeu attend pendant le calcul (fait dans un autre fil), avec l'avancement à l'écran
    catching = true; const lv0 = sim.olv; scene.scene.pause(); ui?.progress('Rattrapage de l\'usine…');
    catchUpAsync(cosmos, gone, f => ui?.progress(`Rattrapage de l'usine… ${Math.round(f * 100)} %`)).then(r => {
      state = home.s;
      home.s.lastSeen = Date.now(); catching = false; scene.scene.resume(); scene.syncBuildings(); scene.refreshWorld();
      ui?.progress(null); ui?.offlineReport(r.seconds, r.gained);
      if (sim.olv > lv0) sim.onChapter?.(sim.olv); // un chapitre s'est achevé pendant l'absence
    });
  }
});
console.log(`Forge des Âges ${__APP_VERSION__}`);
(window as unknown as Record<string, unknown>).__g = { sim, home, cosmos, scene, get ui() { return ui; }, BUILDINGS, art, ITEM_ORDER, footprint }; // pour les tests automatiques

// hors ligne et mises à jour : une nouvelle version ne recharge jamais la page en pleine partie,
// elle s'applique au prochain lancement du jeu.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let told = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || told) return;
    told = true; ui?.toast('Nouvelle version prête : elle s\'appliquera au prochain lancement du jeu.');
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => reg.update().catch(() => {});
    setInterval(check, 30 * 60 * 1000);
    addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }).catch(() => {});
}
