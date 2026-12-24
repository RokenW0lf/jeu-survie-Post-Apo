/** Les univers (bouton 🔥) : aller de l'un à l'autre, et en allumer un nouveau sous une ou deux lois. */
import { PROJECTS } from '../game/data';
import { hash2 } from '../game/rng';
import { sfx } from '../game/sfx';
import { ECHO, LAW_IDS, LawId, LAWS, MAX_LAWS, MAX_UNI, MY, registry, uniName } from '../game/universe';
import type { OrbitHost } from './orbit';
const W = 380, H = 236, POS = [[96, 128], [276, 76], [300, 178], [190, 50], [182, 196]];
export function openUniverses(h: OrbitHost, go: (cmd: `uni:${string}`) => void) {
  const sim = h.sim, m = document.getElementById('modal')!, r = registry(), room = r.list.length < MAX_UNI, able = sim.s.dev || (sim.s.project >= 18 && sim.projectDone); let sel = r.list.findIndex(u => u.id === MY); const laws: LawId[] = [];
  m.innerHTML = `<div class="mbox wide orb"><h2>🔥 Les univers <span class="x" id="uClose">✕</span></h2><div class="orbw"><div class="orbl"><canvas id="orbC" width="${W * 2}" height="${H * 2}" style="image-rendering:auto"></canvas><p id="orbS" class="tiny"></p></div><div class="orbr" id="unI"></div></div></div>`;
  m.style.display = 'flex'; document.getElementById('uClose')!.onclick = () => h.close(); m.onclick = e => { if (e.target === m) h.close(); };
  const cv = document.getElementById('orbC') as HTMLCanvasElement, g = cv.getContext('2d')!, dur = (s: number) => s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`;
  cv.onclick = e => { const q = cv.getBoundingClientRect(), x = (e.clientX - q.left) / q.width * W, y = (e.clientY - q.top) / q.height * H; const n = Math.min(MAX_UNI, r.list.length + (room ? 1 : 0)); for (let i = 0; i < n; i++) if (Math.hypot(POS[i][0] - x, POS[i][1] - y) < 34) { sel = i; sfx.click(); info(); } };
  const info = () => {
    const el = document.getElementById('unI')!, u = r.list[sel];
    if (u) {
      const here = u.id === MY, done = here ? (sim.s.dev ? 0 : sim.s.project + (sim.projectDone ? 1 : 0)) : u.done, k = u.echo2 ? 2 : 1;
      el.innerHTML = `<b class="pn">${u.name}</b><p class="muted">${here ? 'Tu es ici.' : 'Il continue au ralenti pendant que tu es ailleurs.'}</p><p>${here ? PROJECTS[sim.s.project].age : PROJECTS[Math.min(PROJECTS.length - 1, u.done)].age} · ${h.fmt(here ? sim.s.pop.n : u.pop)} villageois · ${dur(here ? sim.s.playTime : u.t)} de vie</p>${u.laws.map(l => `<p class="tiny">${LAWS[l].icon} <b>${LAWS[l].name}</b> : ${LAWS[l].plus} <span class="warn2">${LAWS[l].minus}</span></p>`).join('')}<p class="unl tiny">Ses ${done} grands projets achevés résonnent dans tous les autres : récolteurs et ateliers + ${Math.round(done * ECHO * k * 100)} %.</p><div class="unib">${here ? '' : '<button class="main" id="unGo">Y aller</button>'}${u.id && !here ? '<button id="unOff">Laisser s\'éteindre</button>' : ''}</div>`;
      const a = document.getElementById('unGo'); if (a) a.onclick = () => go(`uni:go:${u.id}`);
      const o = document.getElementById('unOff'); if (o) o.onclick = () => { if (confirm(`Effacer « ${u.name} » pour toujours ?`)) { go(`uni:off:${u.id}`); r.list.splice(sel, 1); sel = 0; info(); } };
    } else {
      el.innerHTML = `<b class="pn">${uniName(r.next)}</b><p class="muted tiny">Un monde neuf, dès la préhistoire. Rien ne change ici : tu pourras revenir quand tu veux. Choisis une ou deux lois (ou aucune) ; elles ne changeront plus.</p><div class="laws">${LAW_IDS.map(l => `<button data-law="${l}" class="${laws.includes(l) ? 'on' : ''}"><b>${LAWS[l].icon} ${LAWS[l].name}</b><small>${LAWS[l].plus}</small><small class="mo">${LAWS[l].minus}</small></button>`).join('')}</div><div class="unib"><button class="main" id="unNew" ${able ? '' : 'disabled'}>Allumer (1 braise)</button>${able ? '' : '<span class="tiny muted">Il faut achever la Genèse dans cet univers.</span>'}</div>`;
      el.querySelectorAll<HTMLButtonElement>('[data-law]').forEach(b => b.onclick = () => { const l = b.dataset.law as LawId, i = laws.indexOf(l); if (i >= 0) laws.splice(i, 1); else { if (laws.length >= MAX_LAWS) laws.shift(); laws.push(l); } sfx.click(); const y = el.scrollTop; info(); el.scrollTop = y; });
      document.getElementById('unNew')!.onclick = () => { if ((sim.s.stock.braise || 0) < 1 && !sim.s.dev) { sfx.deny(); h.toast('Il faut une braise (Soufflet).'); return; } sfx.stage(); go(`uni:new:${laws.join(',')}`); };
    }
    document.getElementById('orbS')!.innerHTML = `${r.list.length} univers sur ${MAX_UNI}${sim.s.echo ? ` · ici, les autres te donnent <b class="unl">+ ${Math.round(sim.s.echo * 100)} %</b>` : ''}. Touche un feu${room ? ', ou la place vide pour en allumer un' : ''}.`;
  };
  const draw = () => {
    const t = performance.now() / 1000; g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#060509'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) { const v = hash2(k, 5, 31); g.fillStyle = `rgba(255,220,180,${0.05 + v * 0.18})`; g.fillRect(hash2(k, 6, 31) * W, hash2(k, 7, 31) * H, 1, 1); }
    r.list.forEach((_, i) => { for (let j = 0; j < i; j++) { const [ax, ay] = POS[j], [bx, by] = POS[i]; g.strokeStyle = 'rgba(255,170,80,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); for (let q = 0; q < 2; q++) { const u = (t * 0.12 + q / 2 + i * 0.3) % 1; g.fillStyle = `rgba(255,220,150,${Math.sin(u * 3.14) * 0.8})`; g.beginPath(); g.arc(ax + (bx - ax) * u, ay + (by - ay) * u, 1.3, 0, 7); g.fill(); } } });
    const n = Math.min(MAX_UNI, r.list.length + (room ? 1 : 0)); for (let i = 0; i < n; i++) {
      const [x, y] = POS[i], u = r.list[i], R = 26; if (u) {
        const fl = 1 + Math.sin(t * 7 + i * 2) * 0.05 + Math.sin(t * 11.3 + i) * 0.04, q = g.createRadialGradient(x, y, 2, x, y, R * 1.7 * fl); q.addColorStop(0, 'rgba(255,190,90,.75)'); q.addColorStop(0.4, 'rgba(230,90,30,.3)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R * 1.7 * fl, 0, 7); g.fill();
        const d = u.id === MY ? sim.s.project + (sim.projectDone ? 1 : 0) : u.done; for (let k = 0; k < 19; k++) { const a = k / 19 * 6.283 - 1.57; g.fillStyle = k < d ? `hsl(${k * 19},55%,66%)` : '#3a3640'; g.beginPath(); g.ellipse(x + Math.cos(a) * R, y + Math.sin(a) * R, 3, 2.5, 0, 0, 7); g.fill(); }
        for (let k = 0; k < 3; k++) { const w = 8 - k * 2.2, H2 = (22 - k * 6) * fl; g.fillStyle = ['#e8541c', '#ffa030', '#fff0b0'][k]; g.beginPath(); g.moveTo(x - w, y + 8); g.quadraticCurveTo(x - w, y - H2 * 0.3, x + Math.sin(t * 5 + k) * 2, y + 8 - H2); g.quadraticCurveTo(x + w, y - H2 * 0.3, x + w, y + 8); g.closePath(); g.fill(); } g.fillStyle = '#5a3a24'; g.fillRect(x - 9, y + 7, 18, 3);
      } else { g.strokeStyle = '#6a6070'; g.setLineDash([3, 4]); g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = `rgba(255,140,60,${0.4 + Math.sin(t * 2.4) * 0.3})`; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
      if (sel === i) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R + 7, 0, 7); g.stroke(); }
      g.fillStyle = u ? (u.id === MY ? '#ffd890' : '#c8c0d0') : '#8a8090'; g.font = '9px sans-serif'; g.textAlign = 'center'; g.fillText(u ? u.name : 'Allumer…', x, y + R + 16);
    }
  };
  const loop = () => { if (!cv.isConnected || m.style.display === 'none') return; draw(); setTimeout(loop, 50); }; h.tick(() => {}); info(); loop();
}
