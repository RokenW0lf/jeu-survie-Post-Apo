import Phaser from 'phaser';
import { WorldScene } from './game/WorldScene';
import { Hud } from './ui/hud';
import { newGame, GameState } from './game/state';
import { exportFile, importFile, loadLocal, saveLocal, clearLocal } from './save/save';
import { biomeOf, fields, townOf, TOWN_CELL } from './world/gen';
import { TILE } from './config';
import { makeNpc } from './game/npc';

function findSpawn(seed: number) {
  // près d'une ville en ruines proche de l'origine, sur un sol praticable
  for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const t = townOf(i, j, seed);
    if (!t) continue;
    for (let k = 0; k < 200; k++) {
      const a = k * 0.7, d = t.r + 6 + (k % 7);
      const x = Math.round(t.x + Math.cos(a) * d), y = Math.round(t.y + Math.sin(a) * d);
      const b = biomeOf(fields(x + 0.5, y + 0.5, seed));
      if (b === 'grass' || b === 'dry' || b === 'forest') return { x: x * TILE + 8, y: y * TILE + 12 };
    }
  }
  for (let k = 0; k < 4000; k++) {
    const x = (k % 63) * 7 - 220, y = Math.floor(k / 63) * 7 - 220;
    const b = biomeOf(fields(x + 0.5, y + 0.5, seed));
    if (b === 'grass') return { x: x * TILE + 8, y: y * TILE + 12 };
  }
  return { x: TOWN_CELL * TILE, y: TOWN_CELL * TILE };
}
function freshState(): GameState {
  const seed = Math.floor(Math.random() * 1e6);
  return newGame(seed, findSpawn(seed));
}

let state: GameState = loadLocal() ?? freshState();
if (state.dead) state = freshState();
const scene = new WorldScene();
const hud = new Hud({
  action: id => scene.doAction(id),
  useItem: id => scene.useItem(id),
  dropItem: id => scene.dropItem(id),
  craft: r => scene.craft(r),
  canCraft: r => scene.canCraft(r),
  build: t => scene.build(t),
  canBuild: t => scene.canBuild(t),
  chestMove: (st, id, toChest, all) => scene.chestMove(st, id, toChest, all),
  setSpeed: n => scene.setSpeed(n),
  openNpcs: () => scene.openNpcs(),
  npcAction: (n, act, job) => scene.npcAction(n, act, job),
  drawWorldMap: (ctx, w, h) => scene.drawWorldMap(ctx, w, h),
  menu: async cmd => {
    if (cmd === 'save') { saveLocal(state); hud.toast('Partie sauvegardée'); }
    if (cmd === 'export') exportFile(state);
    if (cmd === 'import') { try { const s = await importFile(); saveLocal(s); location.reload(); } catch { hud.toast('Fichier de sauvegarde invalide'); } }
    if (cmd === 'new') { clearLocal(); saveLocal(freshState()); location.reload(); }
  },
}, () => state);
scene.s = state; scene.hud = hud;
(window as any).__state = state; // aide au débogage (console)
(window as any).__debug = { scene, makeNpc };

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#07080a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [scene],
});
addEventListener('visibilitychange', () => { if (document.hidden && !state.dead) saveLocal(state); });
addEventListener('pagehide', () => { if (!state.dead) saveLocal(state); });

// Mises à jour automatiques : l'appli installée vérifie régulièrement s'il existe une nouvelle version
// et se recharge toute seule (la partie est sauvegardée juste avant). Aucune réinstallation nécessaire.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    if (!state.dead) saveLocal(state);
    hud.toast('Nouvelle version installée, rechargement…', 2000);
    setTimeout(() => location.reload(), 600);
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => reg.update().catch(() => {});
    setInterval(check, 5 * 60 * 1000);
    addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('online', check);
  }).catch(() => {});
}

// Plein écran : sur Android (et PC), on passe en vrai plein écran au premier toucher et on verrouille le paysage.
// Sur iPhone, l'API n'existe pas : l'appli installée utilise la barre d'état translucide (voir index.html).
export function goFullscreen() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (document.fullscreenElement) return;
  const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions) : (el.webkitRequestFullscreen?.(), Promise.resolve());
  Promise.resolve(p).then(() => (screen.orientation as any)?.lock?.('landscape')).catch(() => {});
}
(window as any).__fullscreen = goFullscreen;
const coarse = matchMedia('(pointer: coarse)').matches;
if (coarse) addEventListener('pointerdown', () => goFullscreen(), { once: true });
