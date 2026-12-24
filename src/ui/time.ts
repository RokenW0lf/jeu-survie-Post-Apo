/** Le temps (bouton ⏳) : la vitesse de la vallée, payée en instants ; la matière programmable et les Germes d'usine. */
import { sfx } from '../game/sfx';
import { SPEEDS, timeCost } from '../game/time';
import type { OrbitHost } from './orbit';
const W = 380, H = 236;
export function openTime(h: OrbitHost) {
  const sim = h.sim, m = document.getElementById('modal')!, t = sim.time(); if (!t) return; let last = '', ang = 0, prev = performance.now();
  m.innerHTML = `<div class="mbox wide orb"><h2>⏳ Le temps <span class="x" id="uClose">✕</span></h2><div class="orbw"><div class="orbl"><canvas id="orbC" width="${W * 2}" height="${H * 2}" style="image-rendering:auto"></canvas><p id="orbS" class="tiny"></p></div><div class="orbr"><div class="tms" id="tmS"></div><div id="tmT"></div></div></div></div>`;
  m.style.display = 'flex'; document.getElementById('uClose')!.onclick = () => h.close(); m.onclick = e => { if (e.target === m) h.close(); };
  const cv = document.getElementById('orbC') as HTMLCanvasElement, g = cv.getContext('2d')!;
  const dur = (s: number) => s >= 5400 ? `${String(Math.round(s / 360) / 10).replace('.', ',')} h` : s >= 90 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`;
  const info = () => {
    const st = Math.floor(sim.s.stock.instant || 0), F = sim.timeForge, mp = Math.floor(sim.s.stock.matprog || 0), key = JSON.stringify([t.k, t.jk, t.rang, t.et, st, F, mp, sim.tkMax, Math.round((t.saved || 0) / 5), t.jn, t.gn]); if (key === last) return; last = key;
    document.getElementById('tmS')!.innerHTML = SPEEDS.map(k => { const lock = k > 5 && !F; return `<button data-k="${k}" class="${t.k === k ? 'on' : ''}" ${lock ? 'disabled' : ''}><b>× ${k}</b><span class="tiny">${lock ? 'Forge du temps' : k === 1 ? 'l\'heure vraie' : `reste ${dur(st / timeCost(k, F))}`}</span></button>`; }).join('');
    m.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k!; if (k > 1 && st < 1) { sfx.deny(); h.toast('Plus d\'instants : fais-en avec un Sablier renversé.'); return; } t.k = k; sim.tkMax = 10; if (k > 1) sfx.stage(); else sfx.click(); info(); });
    const sw = (id: 'jk' | 'rang' | 'et', name: string, d: string, on: boolean) => on ? `<div class="dyu"><button class="gb ${t[id] ? 'yes' : ''}" data-sw="${id}">${t[id] ? 'Oui' : 'Non'}</button><b>${name}</b><br><span class="tiny muted">${d}</span></div>` : '';
    document.getElementById('tmT')!.innerHTML = `<p class="tiny muted">Tout va plus vite : machines, récoltes, trains, chantiers, naissances, repas, et même le soleil. Les Sabliers, eux, gardent l'heure vraie.</p>`
      + sw('jk', 'Matière programmable', `Prend la place d'un ingrédient qui manque, une pour une (sauf ce qui vient des étoiles). En réserve : ${h.fmt(mp)}${t.jn ? ` · déjà ${h.fmt(t.jn)} remplacements` : ''}.`, sim.has('matiere'))
      + sw('rang', 'Germes : meilleures machines', 'Ils remplacent les vieilles machines sur place, sans changer leur métier.', sim.has('germes')) + sw('et', 'Germes : étages', `Ils ajoutent des niveaux, si la moitié des réserves reste.${t.gn ? ` Déjà ${h.fmt(t.gn)} améliorations.` : ''}`, sim.has('germes'));
    m.querySelectorAll<HTMLButtonElement>('[data-sw]').forEach(b => b.onclick = () => { const k = b.dataset.sw as 'jk' | 'rang' | 'et'; t[k] = !t[k]; sfx.click(); info(); });
    document.getElementById('orbS')!.innerHTML = `<i data-ic="instant"></i> <b>${h.fmt(st)}</b> instants · temps gagné jusqu'ici : <b>${dur(t.saved || 0)}</b>${t.k > sim.tkMax ? `<br><span class="warn2">Ton appareil suit jusqu'à × ${sim.tkMax} : seul le temps qui passe vraiment est payé.</span>` : ''}`; h.icons(document.getElementById('orbS')!);
  };
  const draw = () => {
    const now = performance.now(), dt = (now - prev) / 1000; prev = now; const k = Math.min(t.k, sim.tkMax); ang += dt * k * 0.5; g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#0d0b16'; g.fillRect(0, 0, W, H);
    const cx = 128, cy = H / 2; // une spirale d'heures : le cadran n'a pas de bord
    for (let i = 0; i < 190; i++) { const u = i / 190, a = u * 25 - ang * (1.2 - u), r = 8 + u * u * 112, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.86; g.fillStyle = `hsla(${38 + u * 130},90%,${78 - u * 22}%,${0.25 + u * 0.6})`; g.beginPath(); g.arc(x, y, 0.8 + u * 1.7, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - Math.PI / 2 - ang * 0.12, r = 88; g.fillStyle = '#f0dca0'; g.font = 'bold 12px Georgia, serif'; g.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86); }
    for (const [L, v, w, c] of [[48, 1, 3.4, '#ffe9b0'], [72, 6, 2, '#90ffe0']] as const) { const a = ang * v * 0.35 - Math.PI / 2; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.86); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
    // le sablier : le sable remonte
    const st = sim.s.stock.instant || 0, f = Math.min(1, Math.log10(1 + st) / 5), sx = 312, sy = 44, sh = 148, mid = sy + sh / 2, half = (y: number) => 5 + Math.abs(y - mid) / (sh / 2) * 34;
    g.fillStyle = 'rgba(180,220,255,.1)'; g.beginPath(); g.moveTo(sx - 39, sy); g.lineTo(sx + 39, sy); g.lineTo(sx + 5, mid); g.lineTo(sx + 39, sy + sh); g.lineTo(sx - 39, sy + sh); g.lineTo(sx - 5, mid); g.closePath(); g.fill(); g.strokeStyle = '#c8b070'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#ffd878'; for (let y = 0; y < f * (sh / 2 - 8); y++) { const Y = sy + 3 + y, w = half(Y) - 3; g.fillRect(sx - w, Y, w * 2, 1.2); } for (let y = 0; y < (1 - f) * (sh / 2 - 8) * 0.8; y++) { const Y = sy + sh - 3 - y, w = half(Y) - 3; g.fillRect(sx - w, Y, w * 2, 1.2); }
    for (let i = 0; i < 9; i++) { const u = (now / 1000 * 0.5 * Math.max(1, k * 0.7) + i / 9) % 1; g.fillStyle = '#fff0b0'; g.fillRect(sx - 1 + Math.sin(i * 5) * 1.6, sy + sh - 14 - u * (sh - 22), 2, 2); } g.fillStyle = '#e0c480'; g.fillRect(sx - 45, sy - 7, 90, 7); g.fillRect(sx - 45, sy + sh, 90, 7); g.font = 'bold 17px sans-serif'; g.fillStyle = k > 1 ? '#90ffe0' : '#8a90a8'; g.fillText(`× ${k}`, sx, sy + sh + 24);
  };
  const loop = () => { if (!cv.isConnected || m.style.display === 'none') return; draw(); info(); setTimeout(loop, 40); }; h.tick(() => {}); loop();
}
