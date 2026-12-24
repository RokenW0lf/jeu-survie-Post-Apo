/** La station en orbite : grille de modules à assembler (bouton 🛰), au-dessus de la planète. */
import { BUILDINGS, Cost, ITEMS, ItemId, TECH } from '../game/data';
import { modSprite } from '../game/art';
import { fbm, hash2 } from '../game/rng';
import { around, beamOut, canDock, MOD_IDS, modAt, modK, ModId, MODS, OH, orbEnergy, orbOrder, OW } from '../game/orbit';
import type { Sim } from '../game/sim';
import { sfx } from '../game/sfx';
export interface OrbitHost { sim: Sim; toast(t: string): void; close(): void; icons(el: HTMLElement): void; fmt(n: number): string; tick(fn: () => void): void }
const C = 32, sprites = new Map<string, HTMLCanvasElement>();
const spr = (t: ModId, f: number) => { const k = `${t}:${f}`; let c = sprites.get(k); if (!c) sprites.set(k, c = modSprite(t, f)); return c; };
let sky: HTMLCanvasElement | null = null;
/** Le fond : l'espace, quelques étoiles, et la planète qui tourne en bas. */
function backdrop() {
  if (sky) return sky; const c = sky = document.createElement('canvas'); c.width = OW * C; c.height = OH * C; const g = c.getContext('2d')!;
  g.fillStyle = '#080a18'; g.fillRect(0, 0, c.width, c.height);
  for (let k = 0; k < 170; k++) { const v = hash2(k, 3, 5); g.fillStyle = v > 0.92 ? '#ffe8b0' : v > 0.8 ? '#b0c8ff' : `rgba(255,255,255,${0.25 + v * 0.5})`; g.fillRect(Math.floor(hash2(k, 1, 5) * c.width), Math.floor(hash2(k, 2, 5) * c.height), v > 0.94 ? 2 : 1, v > 0.94 ? 2 : 1); }
  const cx = c.width * 0.62, cy = c.height + 330, R = 400;
  for (let y = Math.max(0, cy - R - 10); y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const d = Math.hypot(x - cx, y - cy); if (d > R + 9) continue; if (d > R) { g.fillStyle = `rgba(110,190,255,${0.5 * (1 - (d - R) / 9)})`; g.fillRect(x, y, 1, 1); continue; }
    const a = Math.atan2(x - cx, cy - y) * 400, q = Math.sqrt(Math.max(0, (R - d) * 60)), n = fbm(a / 46 + 20, q / 30, 9, 4), cl = fbm(a / 34 + 80, q / 9, 21, 3), sh = Math.min(1, 0.45 + (R - d) / 34);
    const [r, v, u] = cl > 0.6 ? [236, 242, 248] : n > 0.54 ? (n > 0.63 ? [150, 142, 92] : [74, 122, 72]) : n > 0.51 ? [70, 140, 170] : [34, 84, 140]; g.fillStyle = `rgb(${r * sh | 0},${v * sh | 0},${u * sh | 0})`; g.fillRect(x, y, 1, 1);
  }
  return c;
}
export function openOrbit(h: OrbitHost) {
  const sim = h.sim, m = document.getElementById('modal')!, o = sim.orbit(); if (!o) return;
  let pick: ModId | null = null, sel: { x: number; y: number } | null = null, last = '';
  m.innerHTML = `<div class="mbox wide orb"><h2>🛰 La station <span class="x" id="uClose">✕</span></h2><div class="orbw"><div class="orbl"><canvas id="orbC" width="${OW * C}" height="${OH * C}"></canvas><p id="orbS" class="tiny"></p></div><div class="orbr"><div id="orbI"></div><div id="orbP"></div></div></div></div>`;
  m.style.display = 'flex'; document.getElementById('uClose')!.onclick = () => h.close(); m.onclick = e => { if (e.target === m) h.close(); };
  const cv = document.getElementById('orbC') as HTMLCanvasElement, g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
  const costTxt = (c: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) => `<span class="oc" title="${ITEMS[k].name}"><i data-ic="${k}"></i>${v}</span>`).join('');
  const palette = () => {
    const el = document.getElementById('orbP')!; el.innerHTML = MOD_IDS.filter(t => t !== 'coeur').map(t => { const d = MODS[t], ok = sim.has(d.tech); return `<button class="om ${pick === t ? 'on' : ''} ${ok ? '' : 'lock'}" data-om="${t}"><span class="osp" data-sp="${t}"></span><span><b>${d.name}</b><br>${ok ? costTxt(d.cost) : `🔒 ${TECH[d.tech].name}`}</span></button>`; }).join('');
    el.querySelectorAll<HTMLElement>('[data-sp]').forEach(e => { const c = document.createElement('canvas'); c.width = c.height = C; c.getContext('2d')!.drawImage(spr(e.dataset.sp as ModId, 1), 0, 0); e.appendChild(c); }); h.icons(el);
    el.querySelectorAll<HTMLButtonElement>('[data-om]').forEach(e => e.onclick = () => { const t = e.dataset.om as ModId; if (!sim.has(MODS[t].tech)) { sfx.deny(); h.toast(`Découverte nécessaire : ${TECH[MODS[t].tech].name}`); return; } pick = pick === t ? null : t; sel = null; sfx.click(); last = ''; palette(); draw(); });
  };
  const info = () => {
    const el = document.getElementById('orbI')!, e = orbEnergy(o); let t = '';
    if (sel) {
      const q = modAt(o, sel.x, sel.y);
      if (q) { const d = MODS[q.t], a = around(o, q.x, q.y), k = modK(o, q); t = `<b>${d.name}</b><p class="tiny">${d.desc}</p>` + (q.w > 0 ? `<p>${q.paid ? `Montage : encore ${Math.ceil(q.w)} s` : `Attend : ${(Object.entries(d.cost) as [ItemId, number][]).filter(([i, v]) => (o.st[i] || 0) < v).map(([i, v]) => `<i data-ic="${i}"></i> ${Math.floor(o.st[i] || 0)}/${v}`).join(' ') || 'sa matière, déjà en orbite'}`}</p>` : `<p>${d.recipe ? `Vitesse <b>${Math.round(k * e.k * 100)} %</b>${e.k < 1 ? ' <span class="warn">(énergie basse)</span>' : ''} · ${Object.entries(d.recipe.inputs).map(([i]) => `<i data-ic="${i}"></i> ${Math.floor(o.st[i as ItemId] || 0)}`).join(' ')} en réserve` : q.t === 'panneau' ? `Donne <b>${6 + 2 * a.open}</b> d'énergie (${a.open} côté${a.open > 1 ? 's' : ''} sur le vide)` : q.t === 'miroir' ? (a.open >= 2 ? 'Envoie <b>4 000 ⚡</b> au sol' : '<span class="warn">Masqué : il lui faut 2 côtés sur le vide</span>') : ''}</p>`) + (q.t === 'coeur' ? '' : '<button id="orbD">✖ Démonter</button>'); }
    } else if (pick) t = `<b>${MODS[pick].name}</b><p class="tiny">${MODS[pick].desc}</p><p class="unl tiny">Touche une case éclairée, contre un autre module.</p>`;
    else t = '<p class="muted">Choisis un module ci-dessous, puis touche où l\'accrocher. Touche un module pour voir ce qu\'il fait.</p>';
    if (t !== last) { last = t; el.innerHTML = t; h.icons(el); const b = document.getElementById('orbD'); if (b) b.onclick = () => { const why = sim.delModule(sel!.x, sel!.y); if (why) { sfx.deny(); h.toast(why); } else { sfx.remove(); sel = null; } last = ''; draw(); }; }
    const pads = sim.s.buildings.filter(b => BUILDINGS[b.type].kind === 'pad' && b.job?.k !== 'build'), up = pads.filter(b => b.rk && b.rk.ph !== 'sol').length, ord = orbOrder(o).filter(k => sim.orbNeed(k) > 0), beam = beamOut(o);
    const S = `Énergie <b class="${e.k < 1 ? 'warn' : ''}">${e.use}</b> / ${e.give}${beam ? ` · ${h.fmt(beam)} ⚡ vers le sol` : ''} · ${sim.elevator ? 'Ascenseur en marche' : pads.length ? `${pads.length} pas de tir, ${up} fusée${up > 1 ? 's' : ''} en vol` : '<b class="warn2">aucun pas de tir : pose-en un (👣 Transport → Orbite)</b>'}<br>${ord.length ? `Demandé au sol : ${ord.slice(0, 9).map(k => `<i data-ic="${k}"></i> ${h.fmt(sim.orbNeed(k))}`).join(' ')}` : orbOrder(o).length ? 'Tout ce qu\'elle attend est en route.' : 'La station ne demande rien.'}`;
    const se = document.getElementById('orbS')!; if (se.dataset.t !== S) { se.dataset.t = S; se.innerHTML = S; h.icons(se); }
  };
  const draw = () => {
    if (!cv.isConnected) return; const f = Math.floor(performance.now() / 500) % 2, e = orbEnergy(o); g.drawImage(backdrop(), 0, 0);
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
      const q = modAt(o, x, y), X = x * C, Y = y * C;
      if (q) {
        const run = q.w <= 0 && (!MODS[q.t].recipe || ((q.p || 0) > 0 && e.k > 0)); g.globalAlpha = q.w > 0 ? (q.paid ? 0.75 : 0.4) : 1; g.drawImage(spr(q.t, run ? f : 0), X, Y); g.globalAlpha = 1;
        if (q.w > 0) { g.strokeStyle = q.paid ? '#ffd060' : '#8ab0ff'; g.setLineDash([3, 2]); g.strokeRect(X + 1.5, Y + 1.5, C - 3, C - 3); g.setLineDash([]); if (q.paid) { g.fillStyle = '#ffd060'; g.fillRect(X + 3, Y + C - 5, (C - 6) * (1 - q.w / MODS[q.t].work), 2); } }
      } else if (pick && canDock(o, x, y)) { g.fillStyle = f ? 'rgba(110,220,255,.26)' : 'rgba(110,220,255,.16)'; g.fillRect(X + 2, Y + 2, C - 4, C - 4); g.strokeStyle = 'rgba(140,230,255,.7)'; g.strokeRect(X + 2.5, Y + 2.5, C - 5, C - 5); }
      if (sel && sel.x === x && sel.y === y) { g.strokeStyle = '#f2b84b'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, C - 2, C - 2); g.lineWidth = 1; }
    }
    info();
  };
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * OW), y = Math.floor((e.clientY - r.top) / r.height * OH); if (modAt(o, x, y)) { sel = { x, y }; if (pick) { pick = null; palette(); } sfx.click(); } else if (pick) { const why = sim.addModule(pick, x, y); if (why) { sfx.deny(); h.toast(why); } else { sfx.place(); o.seen = 1; } } else sel = null; last = ''; draw(); };
  palette(); draw(); h.tick(draw);
}
