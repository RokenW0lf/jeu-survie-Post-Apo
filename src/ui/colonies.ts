/** Les colonies (bouton 🪐) : choisir un monde, y poser des modules selon sa règle, régler sa ligne de cargos. */
import { Cost, ITEMS, ItemId, TECH } from '../game/data';
import { planetBall, planetGround, pmodSprite } from '../game/art';
import { canSettle, pAt, pEnergy, PH, pK, PLANET_IDS, PlanetId, PLANETS, PMId, PMOD_IDS, pmDesc, pmName, PMODS, pRoom, pSource, pWants, PW, pWhy } from '../game/planets';
import { sfx } from '../game/sfx';
import type { OrbitHost } from './orbit';
const C = 32, cache = new Map<string, HTMLCanvasElement>();
const memo = (k: string, f: () => HTMLCanvasElement) => { let c = cache.get(k); if (!c) cache.set(k, c = f()); return c; };
const spr = (p: PlanetId, t: PMId, f: number) => memo(`${p}:${t}:${f}`, () => pmodSprite(p, t, f));
let cur: PlanetId = 'cendre';
export function openColonies(h: OrbitHost) {
  const sim = h.sim, m = document.getElementById('modal')!, seed = sim.s.seed; let pick: PMId | null = null, sel: { x: number; y: number } | null = null, last = '';
  m.innerHTML = `<div class="mbox wide orb"><h2>🪐 Les colonies <span class="ptabs">${PLANET_IDS.map(p => `<button data-pl="${p}">${PLANETS[p].name}</button>`).join('')}</span><span class="x" id="uClose">✕</span></h2><div class="orbw" id="colW"></div></div>`;
  m.style.display = 'flex'; document.getElementById('uClose')!.onclick = () => h.close(); m.onclick = e => { if (e.target === m) h.close(); };
  const col = () => sim.s.cols2?.[cur], costTxt = (c: Cost) => (Object.entries(c) as [ItemId, number][]).map(([k, v]) => `<span class="oc" title="${ITEMS[k].name}"><i data-ic="${k}"></i>${v}</span>`).join('');
  let g: CanvasRenderingContext2D | null = null, cv: HTMLCanvasElement;
  const build = () => {
    const W = document.getElementById('colW')!, P = PLANETS[cur], c = col(); g = null; last = '';
    m.querySelectorAll<HTMLButtonElement>('[data-pl]').forEach(b => { const p = b.dataset.pl as PlanetId; b.className = `${p === cur ? 'on' : ''} ${sim.has(PLANETS[p].tech) ? '' : 'lock'}`; b.onclick = () => { cur = p; pick = null; sel = null; sfx.click(); build(); }; });
    if (!c) {
      const ok = sim.has(P.tech), n = sim.s.stock.cargo || 0; W.innerHTML = `<div class="pcard"><span id="pBall"></span><div><b class="pn">${P.name}</b><p>${P.story}</p><p class="unl">${P.rule}</p><p>Donne : <i data-ic="${P.gives}"></i> ${ITEMS[P.gives].name} · ${P.trip} s de voyage</p>${ok ? `<button class="main" id="pGo">Fonder la colonie</button> <span class="${n ? 'muted' : 'warn2'}">1 cargo (${h.fmt(n)} au camp)</span>` : `<p class="warn2">🔒 ${TECH[P.tech].name} (✦ Savoir)</p>`}</div></div>`;
      document.getElementById('pBall')!.appendChild(memo(`ball:${cur}`, () => planetBall(cur, 40))); h.icons(W); const go = document.getElementById('pGo'); if (go) go.onclick = () => { const why = sim.settle(cur); if (why) { sfx.deny(); h.toast(why); } else { sfx.stage(); h.toast(`Un cargo part vers ${P.name}. L'avant-poste se montera à son arrivée.`); build(); } }; return;
    }
    W.innerHTML = `<div class="orbl"><canvas id="orbC" width="${PW * C}" height="${PH * C}"></canvas><p id="orbS" class="tiny"></p></div><div class="orbr"><p class="unl tiny prule">${P.rule}</p><div id="orbI"></div><div id="orbP"></div></div>`;
    cv = document.getElementById('orbC') as HTMLCanvasElement; g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
    cv.onclick = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * PW), y = Math.floor((e.clientY - r.top) / r.height * PH), q = pAt(col()!, x, y); if (q) { sel = { x, y }; if (pick) { pick = null; palette(); } sfx.click(); } else if (pick) { const why = sim.addPMod(cur, pick, x, y); if (why) { sfx.deny(); h.toast(why); } else sfx.place(); } else sel = null; last = ''; draw(); };
    palette(); draw();
  };
  const palette = () => {
    const el = document.getElementById('orbP')!; el.innerHTML = PMOD_IDS.filter(t => t !== 'base').map(t => `<button class="om ${pick === t ? 'on' : ''}" data-om="${t}"><span class="osp" data-sp="${t}"></span><span><b>${pmName(cur, t)}</b><br>${costTxt(PMODS[t].cost)}</span></button>`).join('');
    el.querySelectorAll<HTMLElement>('[data-sp]').forEach(e => { const c = document.createElement('canvas'); c.width = 32; c.height = 40; c.getContext('2d')!.drawImage(spr(cur, e.dataset.sp as PMId, 1), 0, 0); e.appendChild(c); }); h.icons(el);
    el.querySelectorAll<HTMLButtonElement>('[data-om]').forEach(e => e.onclick = () => { const t = e.dataset.om as PMId; pick = pick === t ? null : t; sel = null; sfx.click(); last = ''; palette(); draw(); });
  };
  const info = () => {
    const c = col()!, el = document.getElementById('orbI')!, e = pEnergy(cur, c, seed), P = PLANETS[cur]; let t = '';
    if (sel) { const q = pAt(c, sel.x, sel.y); if (q) { const why = pWhy(cur, c, q, seed), co = PMODS[q.t].cost; t = `<b>${pmName(cur, q.t)}</b><p class="tiny">${pmDesc(cur, q.t)}</p>` + (q.w > 0 ? `<p>${q.paid ? `Montage : encore ${Math.ceil(q.w)} s` : `Attend : ${(Object.entries(co) as [ItemId, number][]).filter(([i, v]) => (c.st[i] || 0) < v).map(([i, v]) => `<i data-ic="${i}"></i> ${Math.floor(c.st[i] || 0)}/${v}`).join(' ') || 'son tour'}`}</p>` : why ? `<p class="warn">${why}</p>` : q.t === 'foreuse' ? `<p>Vitesse <b>${Math.round(pK(cur, c, q, seed) * e.k * 100)} %</b> · ${(pK(cur, c, q, seed) * e.k * 15).toFixed(1).replace('.', ',')} <i data-ic="${P.gives}"></i> / min${e.k < 1 ? ' <span class="warn">(énergie basse)</span>' : ''}</p>` : q.t === 'source' ? `<p>Donne <b>${pSource(cur, c, q, seed)}</b> d'énergie.</p>` : '') + (q.t === 'base' ? '' : '<button id="orbD">✖ Démonter</button>'); } }
    else if (pick) t = `<b>${pmName(cur, pick)}</b><p class="tiny">${pmDesc(cur, pick)}</p>`;
    if (t !== last) { last = t; el.innerHTML = t; h.icons(el); const b = document.getElementById('orbD'); if (b) b.onclick = () => { const why = sim.delPMod(cur, sel!.x, sel!.y); if (why) { sfx.deny(); h.toast(why); } else { sfx.remove(); sel = null; } last = ''; draw(); }; }
    const w = pWants(cur, c), ks = Object.keys(w) as ItemId[], T = sim.convoyTrip(cur), erg = Math.floor(sim.s.stock.ergol || 0), wait = c.cv.filter(v => v.back && v.t >= T).length;
    const S = `Énergie <b class="${e.k < 1 ? 'warn' : ''}">${e.use}</b> / ${e.give} · sur place : <i data-ic="${P.gives}"></i> <b>${Math.floor(c.st[P.gives] || 0)}</b> / ${pRoom(c)}${cur === 'givre' ? ` · <i data-ic="deuterium"></i> ${Math.floor(c.st.deuterium || 0)}` : ''}<br><span class="pship">Cargos <button data-ship="-1">−</button> <b>${c.ships}</b> <button data-ship="1">+</button></span> ${c.cv.length} en route${wait ? ` · <span class="warn2">${wait} au quai, camp plein</span>` : ''} · 40 <i data-ic="ergol"></i> par voyage${erg < 40 ? ' <span class="warn">(il en manque au camp)</span>' : ''}<br>${ks.length ? `Demandé : ${ks.map(k => `<i data-ic="${k}"></i> ${h.fmt(w[k]!)}`).join(' ')}` : 'La colonie n\'attend rien de plus.'}`;
    const se = document.getElementById('orbS')!; if (se.dataset.t !== S) { se.dataset.t = S; se.innerHTML = S; h.icons(se); se.querySelectorAll<HTMLButtonElement>('[data-ship]').forEach(b => b.onclick = () => { const why = sim.setShips(cur, +b.dataset.ship! as 1 | -1); if (why) { sfx.deny(); h.toast(why); } else sfx.click(); draw(); }); }
  };
  const draw = () => {
    const c = col(); if (!g || !c || !cv.isConnected) return; const f = Math.floor(performance.now() / 450) % 2, e = pEnergy(cur, c, seed).k; g.drawImage(memo(`sol:${cur}:${seed}`, () => planetGround(cur, seed)), 0, 0);
    if (pick) for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (canSettle(cur, c, pick, x, y, seed)) { g.fillStyle = f ? 'rgba(140,255,170,.3)' : 'rgba(140,255,170,.18)'; g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2); g.strokeStyle = 'rgba(200,255,210,.8)'; g.strokeRect(x * C + 1.5, y * C + 1.5, C - 3, C - 3); }
    if (cur === 'givre') for (const q of c.m) if (q.t === 'garde' && q.w <= 0 && (c.fire || 0) > 0) { g.fillStyle = 'rgba(255,150,60,.13)'; g.fillRect(Math.max(0, q.x - 2) * C, Math.max(0, q.y - 2) * C, (Math.min(PW, q.x + 3) - Math.max(0, q.x - 2)) * C, (Math.min(PH, q.y + 3) - Math.max(0, q.y - 2)) * C); }
    for (const q of [...c.m].sort((a, b) => a.y - b.y)) {
      const X = q.x * C, Y = q.y * C, why = pWhy(cur, c, q, seed), run = q.w <= 0 && !why && (q.t !== 'foreuse' || e > 0); g.globalAlpha = q.w > 0 ? (q.paid ? 0.75 : 0.45) : 1; g.drawImage(spr(cur, q.t, run ? f : 0), X, Y - 8); g.globalAlpha = 1;
      if (q.w > 0 && q.paid) { g.fillStyle = '#ffd060'; g.fillRect(X + 3, Y + C - 4, (C - 6) * (1 - q.w / PMODS[q.t].work), 2); }
      if (why) { g.fillStyle = '#e04a3a'; g.beginPath(); g.arc(X + C - 7, Y + 5, 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('!', X + C - 8.4, Y + 8.4); }
      if (sel && sel.x === q.x && sel.y === q.y) { g.strokeStyle = '#f2b84b'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, C - 2, C - 2); g.lineWidth = 1; }
    }
    // les convois : une petite barre en haut, du camp (à gauche) vers la colonie
    const T = sim.convoyTrip(cur); for (const v of c.cv) { const k = Math.min(1, v.t / T), x = (v.back ? 1 - k : k) * (PW * C - 12); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 1, PW * C, 1); g.fillStyle = v.back ? '#8af0c0' : '#ffd890'; g.fillRect(x, 0, 11, 3); }
    info();
  };
  if (!sim.has(PLANETS[cur].tech)) cur = 'cendre'; build(); h.tick(draw);
}
