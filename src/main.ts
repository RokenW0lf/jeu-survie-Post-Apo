import { fields } from './world/gen';
import { learn, research } from './game/progress';
import Phaser from 'phaser';
import { WorldScene } from './game/WorldScene';
import { Hud } from './ui/hud';
import { newGame, GameState } from './game/state';
import { exportFile, importFile, loadLocal, saveLocal, clearLocal } from './save/save';
import { heightAt, inBuilding, layout, Poi, SEA, settlementsIn, settlementsNear, sitesIn, terrainAt } from './world/gen';
import { TILE } from './config';
import { makeNpc } from './game/npc';

/** Point de départ : à la sortie d'un village ou d'un bourg proche de l'origine, sur un sol praticable. */
function findSpawn(seed: number) {
  for (let R = 600; R <= 6000; R *= 2) {
    const towns = settlementsIn(-R, -R, R, R, seed).filter(t => t.kind === 'village' || t.kind === 'town')
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    for (const t of towns) {
      // pas de départ sur une île : il faut beaucoup de terre ferme tout autour
      let land = 0;
      for (const d of [500, 1200]) for (let k = 0; k < 12; k++) if (heightAt(t.x + Math.cos(k * 0.5236) * d, t.y + Math.sin(k * 0.5236) * d, seed) >= SEA) land++;
      if (land < 18) continue;
      const p = safeSpot(t.x + t.r + 4, t.y, seed, 24);
      if (p) return { x: p.x * TILE + 8, y: p.y * TILE + 12 };
    }
  }
  const p = safeSpot(0, 0, seed, 400);
  return p ? { x: p.x * TILE + 8, y: p.y * TILE + 12 } : { x: 0, y: 0 };
}
/** Case praticable (hors eau, sommets et bâtiments) la plus proche de (x, y). */
export function safeSpot(x: number, y: number, seed: number, maxR: number): { x: number; y: number } | null {
  x = Math.round(x); y = Math.round(y);
  for (let r = 0; r <= maxR; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    const tx = x + i, ty = y + j, b = terrainAt(tx, ty, seed);
    if (b === 'deep' || b === 'shallow' || b === 'peak' || b === 'ash' || b === 'toxic') continue;
    const inB = (B: Poi) => inBuilding(B, tx + 0.5, ty + 0.5, 1);
    if (settlementsNear(tx, ty, seed).some(S => layout(S, seed).buildings.some(inB))) continue;
    if (sitesIn(tx - 30, ty - 30, tx + 30, ty + 30, seed).some(S => S.buildings.some(inB))) continue;
    return { x: tx, y: ty };
  }
  return null;
}
function freshState(): GameState {
  const seed = Math.floor(Math.random() * 1e6);
  return newGame(seed, findSpawn(seed));
}

let resetting = false; // vrai pendant le rechargement vers une nouvelle partie : on ne sauvegarde plus l'ancienne
let state: GameState = loadLocal() ?? freshState();
if (state.dead) state = freshState();
if (state.relocate) {
  // ancienne partie : le monde a changé, on replace la joueuse (et son camp avec elle) sur la terre ferme
  const tx = Math.floor(state.player.x / TILE), ty = Math.floor(state.player.y / TILE);
  const p = safeSpot(tx, ty, state.seed, 200);
  if (p) {
    const dx = (p.x - tx) * TILE, dy = (p.y - ty) * TILE;
    state.player.x += dx; state.player.y += dy;
    for (const st of state.structures) { st.x += dx; st.y += dy; }
    for (const c of state.camps) { c.x += dx; c.y += dy; }
    for (const n of state.npcs) { n.x += dx; n.y += dy; }
  }
  delete state.relocate;
}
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
  openMap: () => scene.map.open(),
  learn: p => { if (learn(state, p)) hud.toast(`Talent acquis : <b>${p.name}</b>`); },
  research: t => { if (research(state, t)) hud.toast(`Découverte : <b>${t.name}</b>. ${t.desc}`, 5500); },
  wear: id => scene.wear(id),
  trade: n => scene.trade(n),
  menu: async cmd => {
    if (cmd === 'save') { saveLocal(state); hud.toast('Partie sauvegardée'); }
    if (cmd === 'export') exportFile(state);
    if (cmd === 'import') { try { const s = await importFile(); resetting = true; saveLocal(s); location.reload(); } catch { hud.toast('Fichier de sauvegarde invalide'); } }
    if (cmd === 'new') { resetting = true; scene.s.dead = true; clearLocal(); saveLocal(freshState()); location.reload(); }
  },
}, () => state);
scene.s = state; scene.hud = hud;
(window as any).__state = state; // aide au débogage (console)
(window as any).__debug = { scene, makeNpc, fields, terrainAt };

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#23281c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [scene],
});
addEventListener('visibilitychange', () => { if (document.hidden && !state.dead && !resetting) saveLocal(state); });
addEventListener('pagehide', () => { if (!state.dead && !resetting) saveLocal(state); });

// Mises à jour automatiques : l'appli installée vérifie régulièrement s'il existe une nouvelle version
// et se recharge toute seule (la partie est sauvegardée juste avant). Aucune réinstallation nécessaire.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    if (!state.dead && !resetting) saveLocal(state);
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
