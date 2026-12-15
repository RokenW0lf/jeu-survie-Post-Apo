import Phaser from 'phaser';
import './ui/style.css';
import { PROJECTS } from './game/data';
import { GameScene } from './game/GameScene';
import { exportSave, importSave, load, save, wipe } from './game/save';
import { sfx } from './game/sfx';
import { applyWorldChanges, Building, catchUp, GameState, newState, Sim } from './game/sim';
import { generate } from './game/world';
import { Ui } from './ui/ui';


const T0 = performance.now();
let state: GameState | null = load();
const fresh = !state;
if (!state) { const seed = Math.floor(Math.random() * 1e9); state = newState(seed, generate(seed)); }
const world = generate(state.seed);
state.felled = state.felled || []; state.up = state.up || {};
if (state.hints.migrated02 && !state.hints.migrated02done) { // ancienne carte : le camp prend sa place sur la nouvelle
  const c = state.buildings.find(b => b.type === 'camp'); if (c) { c.x = world.camp.x; c.y = world.camp.y; }
  state.hints.migrated02done = true;
}
applyWorldChanges(state, world);
const sim = new Sim(state, world);
const T1 = performance.now();

// production pendant l'absence (rattrapée avant d'afficher le jeu)
const away = fresh ? 0 : (Date.now() - state.lastSeen) / 1000;
const report = away > 30 ? catchUp(sim, away) : null;
const T2 = performance.now();

let resetting = false;
const scene = new GameScene();
let ui: Ui;
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#1c2014', pixelArt: true, roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [],
});
function onReady() {
  ui = new Ui(sim, scene, cmd => {
    if (cmd === 'export') { navigator.clipboard?.writeText(exportSave(state!)).then(() => ui.toast('Sauvegarde copiée dans le presse-papiers.'), () => prompt('Copie ce texte :', exportSave(state!))); }
    if (cmd === 'import') { const t = prompt('Colle ta sauvegarde :'); const s = t && importSave(t); if (s) { resetting = true; localStorage.setItem('ages-save', JSON.stringify(s)); location.reload(); } else if (t) ui.toast('Sauvegarde illisible.'); }
    if (cmd === 'reset') { resetting = true; wipe(); location.reload(); }
  });
  sim.onStage = () => {
    sfx.stage(); scene.syncBuildings(); ui.changed();
    const p = PROJECTS[sim.s.project], prev = p.stages[sim.s.stage - 1];
    if (sim.projectDone) ui.modal(`<h2>${p.name} : achevé !</h2><p>${p.done}</p>`, [['Magnifique', () => {}, true]]);
    else ui.stageDone(prev.title, p.stages[sim.s.stage].story, prev.unlocks);
    save(sim.s);
  };
  document.getElementById('loading')?.remove();
  console.log(`démarrage : monde ${(T1 - T0) | 0} ms, rattrapage ${(T2 - T1) | 0} ms, scène ${(performance.now() - T2) | 0} ms`);
  if (sim.s.hints.migrated02 && !sim.s.hints.migrated02seen) {
    sim.s.hints.migrated02seen = true;
    ui.modal(`<h2>Nouvelle carte</h2><p>Le monde a été refait : les ressources sont maintenant des gisements au sol, plus loin et plus riches. Tout ce que tu avais construit t'a été rendu dans les réserves, et ton avancée du Feu sacré est conservée.</p>`, [['Reconstruire', () => {}, true]]);
  } else if (report) ui.offlineReport(report.seconds, report.gained);
  else if (fresh) ui.modal(`<h2>Forge des Âges</h2><p>Ton clan vient de s'installer. Ramasse à la main, puis construis des huttes qui travaillent pour toi, relie-les au camp par des sentiers, et fais grandir ton usine à travers les âges.</p><p><b>Premier grand projet : le Feu sacré.</b></p><p class="muted">Ton usine continue de produire quand tu ne joues pas.</p>`, [['Commencer', () => {}, true]]);
}
game.scene.add('game', scene, true, {
  sim, world, ready: onReady,
  host: { select: (b: Building | null) => ui?.select(b), toast: (m: string) => ui?.toast(m), changed: () => ui?.changed() },
});
// sauvegarde régulière, et en quittant
setInterval(() => { if (!resetting) save(sim.s); }, 10000);
addEventListener('pagehide', () => { if (!resetting) save(sim.s); });
addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!resetting) save(sim.s); return; }
  // retour sur l'onglet : rattraper le temps passé
  const gone = (Date.now() - sim.s.lastSeen) / 1000;
  if (gone > 30) { const r = catchUp(sim, gone); sim.s.lastSeen = Date.now(); scene.syncBuildings(); ui?.offlineReport(r.seconds, r.gained); }
});
console.log(`Forge des Âges ${__APP_VERSION__}`);
(window as unknown as Record<string, unknown>).__g = { sim, scene }; // pour les tests automatiques

// hors ligne et mises à jour automatiques
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Une nouvelle version ne recharge plus la page en pleine partie (c'était l'écran de chargement qui « revenait pour
  // rien ») : elle est simplement prête, et s'applique au prochain lancement du jeu.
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
