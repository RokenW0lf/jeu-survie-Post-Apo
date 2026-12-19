import Phaser from 'phaser';
import * as art from './game/art';
import './ui/style.css';
import { BUILDINGS, PlaceId, PROJECTS, TechId } from './game/data';
import { GameScene } from './game/GameScene';
import { clearGroundCache, preloadGround, setGroundSig } from './game/groundCache';
import { exportSave, importSave, load, save, wipe } from './game/save';
import { sfx } from './game/sfx';
import { applyWorldChanges, Building, GameState, newState, Sim } from './game/sim';
import { catchUpAsync, Report } from './game/offline';
import { BiomeId, generate, setWorldSize, WORLD_SIZES, WorldSize } from './game/world';
import { Ui } from './ui/ui';

/** Nouvelle partie : choix de la taille du monde (chaque monde est tiré au hasard). */
function pickSize(): Promise<number> {
  return new Promise(res => {
    const ld = document.getElementById('loading'); if (ld) ld.style.display = 'none';
    const el = document.createElement('div'); el.id = 'newgame';
    const opts: [WorldSize, string, string][] = [
      ['petit', 'Petit', 'Les régions sont proches : parties plus courtes.'],
      ['moyen', 'Moyen', 'L\'équilibre : de longs sentiers vers les régions.'],
      ['grand', 'Grand', 'Des régions immenses, loin du camp : pour bâtir en grand.'],
    ];
    el.innerHTML = `<div class="ngbox"><h1>FORGE DES ÂGES</h1><p>Nouvelle partie : chaque monde est tiré au hasard. Quelle taille ?</p>
      <div class="ngopts">${opts.map(([k, n, d]) => `<button data-s="${k}"><b>${n}</b><small>${WORLD_SIZES[k]} × ${WORLD_SIZES[k]} cases</small><span>${d}</span></button>`).join('')}
      <button disabled><b>Infini</b><small>bientôt</small><span>Un monde qui s'étend sans fin au fil de l'exploration.</span></button></div></div>`;
    document.body.appendChild(el);
    el.querySelectorAll<HTMLButtonElement>('button[data-s]').forEach(b => b.onclick = () => {
      el.remove(); if (ld) { ld.style.display = ''; const e = document.getElementById('lerr'); if (e) e.textContent = ''; const r = document.getElementById('lreset'); if (r) r.style.display = 'none'; }
      res(WORLD_SIZES[b.dataset.s as WorldSize]);
    });
  });
}
let state: GameState | null = load();
const fresh = !state;
if (!state) {
  const q = new URLSearchParams(location.search).get('taille') as WorldSize | null; // ?taille=petit|moyen|grand : pas de question
  const size = q && WORLD_SIZES[q] ? WORLD_SIZES[q] : await pickSize(); setWorldSize(size);
  const seed = Math.floor(Math.random() * 1e9); state = newState(seed, generate(seed)); state.size = size;
} else setWorldSize(state.size || 576);
const T0 = performance.now();
const world = generate(state.seed);
if (state.hints.migrated02 && !state.hints.migrated02done) { // ancienne carte : le camp prend sa place sur la nouvelle
  const c = state.buildings.find(b => b.type === 'camp'); if (c) { c.x = world.camp.x; c.y = world.camp.y; }
  state.hints.migrated02done = true;
}
applyWorldChanges(state, world);
const sim = new Sim(state, world);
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
  const r = await catchUpAsync(sim, away, f => loadingText(`Ton usine a tourné pendant ton absence… ${Math.round(f * 100)} %`));
  if (r.state) { applyWorldChanges(r.state, world); sim.load(r.state); state = r.state; }
  report = r.report;
}
const T2 = performance.now();

let resetting = false, catching = false;
const scene = new GameScene();
let ui: Ui;
function onReady() {
  ui = new Ui(sim, scene, cmd => {
    if (cmd === 'export') { navigator.clipboard?.writeText(exportSave(sim.s)).then(() => ui.toast('Sauvegarde copiée dans le presse-papiers.'), () => prompt('Copie ce texte :', exportSave(sim.s))); }
    if (cmd === 'import') { const t = prompt('Colle ta sauvegarde :'); const s = t && importSave(t); if (s) { resetting = true; localStorage.setItem('ages-save', JSON.stringify(s)); location.reload(); } else if (t) ui.toast('Sauvegarde illisible.'); }
    if (cmd === 'reset') { resetting = true; wipe(); clearGroundCache().finally(() => location.reload()); }
    // mode développeur : la partie d'avant est mise de côté (une seule fois), puis on recharge pour tout remettre à plat
    const keep = () => { try { if (!localStorage.getItem('ages-save-avant-dev')) localStorage.setItem('ages-save-avant-dev', JSON.stringify(sim.s)); } catch { /* stockage plein */ } };
    if (cmd === 'dev') { keep(); sim.devUnlock(true); save(sim.s); resetting = true; location.reload(); }
    if (cmd === 'devinf') { if (!sim.s.dev) keep(); sim.s.dev = true; sim.s.devInf = !sim.s.devInf; if (sim.s.devInf) sim.devFill(); save(sim.s); ui.changed(); ui.toast(sim.s.devInf ? 'Ressources infinies : les réserves restent pleines.' : 'Ressources normales.'); }
    if (cmd === 'undev') { const t = localStorage.getItem('ages-save-avant-dev'); if (t) { resetting = true; localStorage.setItem('ages-save', t); localStorage.removeItem('ages-save-avant-dev'); location.reload(); } }
  });
  sim.onStage = () => {
    sfx.stage(); scene.syncBuildings(); ui.changed();
    const p = PROJECTS[sim.s.project], prev = p.stages[sim.s.stage - 1];
    if (sim.s.stage === 0) ui.modal(`<h2>${p.age} !</h2><p>Le clan entre dans une nouvelle époque. Nouveau grand projet : <b>${p.name}</b>.</p><p>${p.stages[0].story}</p><p class="unl">Nouveaux rangs du savoir · ton chef part désormais à cheval, plus vite et plus loin du regard.</p>`, [['En avant', () => {}, true]]);
    else if (sim.projectDone) ui.modal(`<h2>${p.name} : achevé !</h2><p>${p.done}</p>${PROJECTS[sim.s.project + 1] ? `<p class="unl">Un nouvel âge t'attend : ouvre le grand projet (en haut à droite) quand tu es prêt.</p>` : ''}`, [['Magnifique', () => {}, true]]);
    else ui.stageDone(prev.title, p.stages[sim.s.stage].story, prev.unlocks);
    save(sim.s);
  };
  document.getElementById('loading')?.remove();
  console.log(`démarrage : monde ${(T1 - T0) | 0} ms, rattrapage ${(T2 - T1) | 0} ms, scène ${(performance.now() - T2) | 0} ms`);
  const refund = (sim.s.hints as unknown as Record<string, string>).refund07;
  if (sim.s.hints.migrated16 && !sim.s.hints.migrated16seen) {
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
  else if (fresh) ui.modal(`<h2>Forge des Âges</h2><p>Ton clan vient de s'installer. Ramasse à la main, puis fais construire des huttes qui travaillent pour toi, relie-les au camp par des sentiers, découvre le savoir et explore la carte.</p><p><b>Premier grand projet : le Feu sacré.</b></p><p class="muted">Ton usine continue de produire quand tu ne joues pas.</p>`, [['Commencer', () => {}, true]]);
}
// le sol déjà peint autour du camp est relu avant d'ouvrir la scène (instantané) ; le reste se lit en jouant
setGroundSig(world.hidden.join(','));
const camp0 = state.buildings.find(b => b.type === 'camp') || world.camp, around: [number, number][] = [];
for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) around.push([Math.floor(camp0.x / 32) + i, Math.floor(camp0.y / 32) + j]);
preloadGround(state.seed, around).finally(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#2e3a22', pixelArt: true, roundPixels: true, banner: false,
    render: { antialias: false, powerPreference: 'high-performance', batchSize: 4096 },
    input: { activePointers: 3 }, disableContextMenu: true,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    scene: [],
  });
  game.scene.add('game', scene, true, {
    sim, world, ready: onReady,
    host: {
      select: (b: Building | null) => ui?.select(b), toast: (m: string) => ui?.toast(m), changed: () => ui?.changed(),
      removeSel: (n: number) => ui?.removeSel(n), plan: (n: number) => ui?.plan(n),
      found: (id: PlaceId) => ui?.found(id), col: (id: BiomeId) => ui?.col(id), region: (id: BiomeId) => ui?.region(id), restored: (id: PlaceId) => ui?.restored(id), tech: (id: TechId) => ui?.tech(id),
    },
  });
});
// sauvegarde régulière, et en quittant
setInterval(() => { if (!resetting && !catching) save(sim.s); }, 10000);
addEventListener('pagehide', () => { if (!resetting && !catching) save(sim.s); });
addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!resetting && !catching) save(sim.s); return; }
  // retour sur l'onglet : rattraper le temps passé
  const gone = (Date.now() - sim.s.lastSeen) / 1000;
  if (gone > 30 && !catching) {
    // le jeu attend pendant le calcul (fait dans un autre fil), avec l'avancement à l'écran
    catching = true; scene.scene.pause(); ui?.progress('Rattrapage de l\'usine…');
    catchUpAsync(sim, gone, f => ui?.progress(`Rattrapage de l'usine… ${Math.round(f * 100)} %`)).then(r => {
      if (r.state) { applyWorldChanges(r.state, world); sim.load(r.state); state = r.state; }
      sim.s.lastSeen = Date.now(); catching = false; scene.scene.resume(); scene.syncBuildings(); scene.refreshWorld();
      ui?.progress(null); ui?.offlineReport(r.report.seconds, r.report.gained);
    });
  }
});
console.log(`Forge des Âges ${__APP_VERSION__}`);
(window as unknown as Record<string, unknown>).__g = { sim, scene, BUILDINGS, art }; // pour les tests automatiques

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
