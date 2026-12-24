/** L'essaim de Dyson (bouton ☀) : ranger les voiles sur cinq orbites, partager la lumière en dix parts. */
import { ardor, LUM, ringLight, RINGS, sails, shiftSails } from '../game/dyson';
import { hash2 } from '../game/rng';
import { sfx } from '../game/sfx';
import type { OrbitHost } from './orbit';
const CW = 380, CH = 236, CX = CW / 2, CY = CH / 2;
export function openDyson(h: OrbitHost) {
  const sim = h.sim, m = document.getElementById('modal')!, d = sim.dyson(); if (!d) return;
  m.innerHTML = `<div class="mbox wide orb"><h2>☀ L'essaim de Dyson <span class="x" id="uClose">✕</span></h2><div class="orbw"><div class="orbl"><canvas id="orbC" width="${CW}" height="${CH}"></canvas><p id="orbS" class="tiny"></p></div><div class="orbr"><p class="unl tiny prule">Près de l'étoile, une voile donne plus, mais elle fait de l'ombre à toutes les orbites derrière elle (jusqu'à 60 %).</p><div id="dyR"></div><div id="dyP"></div></div></div></div>`;
  m.style.display = 'flex'; document.getElementById('uClose')!.onclick = () => h.close(); m.onclick = e => { if (e.target === m) h.close(); };
  const cv = document.getElementById('orbC') as HTMLCanvasElement, g = cv.getContext('2d')!, rx = (i: number) => 38 + i * 34, ry = (i: number) => 19 + i * 19;
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CW - CX, y = (e.clientY - r.top) / r.height * CH - CY; let b = 0, bd = 9; for (let i = 0; i < RINGS.length; i++) { const q = Math.abs(Math.hypot(x / rx(i), y / ry(i)) - 1) * rx(i); if (q < bd * 3 && q < (bd === 9 ? 27 : bd)) { bd = q; b = i; } } d.tgt = b; sfx.click(); last = ''; info(); };
  let last = '';
  const info = () => {
    const full = sim.sphere, L = ringLight(d, full), tot = L.reduce((a, b) => a + b, 0), key = JSON.stringify([d, Math.round(tot), sim.sailRing(), sim.lumN]); if (key === last) return; last = key;
    const R = document.getElementById('dyR')!; R.innerHTML = RINGS.map((r, i) => `<div class="dyr ${d.tgt === i ? 'on' : ''}" data-tg="${i}"><b>${r.name}</b><span class="tiny">${h.fmt(d.r[i])} / ${h.fmt(r.cap)} · ${String(+(r.give * (full ? 2 : 1)).toFixed(1)).replace('.', ',')} ☀ par voile</span><span class="dyl">${h.fmt(Math.round(L[i]))} ☀</span><span class="pship"><button data-mv="${i}:-1" title="Vers l'étoile" ${i ? '' : 'disabled'}>◂</button><button data-mv="${i}:1" title="Vers le large" ${i < RINGS.length - 1 ? '' : 'disabled'}>▸</button></span></div>`).join('');
    R.querySelectorAll<HTMLElement>('[data-tg]').forEach(e => e.onclick = () => { d.tgt = +e.dataset.tg!; sfx.click(); info(); });
    R.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.onclick = e => { e.stopPropagation(); const [i, s] = b.dataset.mv!.split(':').map(Number), n = shiftSails(d, i, i + s, Math.max(20, Math.round(RINGS[i].cap / 10))); if (n) sfx.path(); else { sfx.deny(); h.toast(d.r[i] ? 'L\'orbite d\'à côté est pleine.' : 'Aucune voile sur cette orbite.'); } info(); });
    const P = document.getElementById('dyP')!, val = (k: number) => { const l = tot * d.part[k] / 10; return k === 0 ? `${h.fmt(Math.round(Math.min(l * 200, sim.lumN.phare * 100000)))} ⚡${sim.lumN.phare ? '' : ' (aucun Phare)'}` : k === 1 ? (sim.lumN.col ? `vitesse ${Math.round(sim.lumK() * 100)} % (${sim.lumN.col} collisionneur${sim.lumN.col > 1 ? 's' : ''})` : 'aucun Collisionneur') : `+${Math.round(ardor(l) * 100)} % partout`; };
    P.innerHTML = LUM.map((u, k) => `<div class="dyu"><b>${u.name}</b> <span class="pship"><button data-pt="${k}:-1">−</button> ${'●'.repeat(d.part[k])}<span class="muted">${'○'.repeat(10 - d.part[k])}</span> <button data-pt="${k}:1">+</button></span><br><span class="tiny muted">${u.desc}</span> <b class="unl tiny">${val(k)}</b></div>`).join('');
    P.querySelectorAll<HTMLButtonElement>('[data-pt]').forEach(b => b.onclick = () => { const [k, s] = b.dataset.pt!.split(':').map(Number), free = 10 - d.part[0] - d.part[1] - d.part[2]; if (s < 0 ? d.part[k] > 0 : d.part[k] < 10) { if (s > 0 && !free) { let o = -1; for (let j = 0; j < 3; j++) if (j !== k && d.part[j] > 0 && (o < 0 || d.part[j] > d.part[o])) o = j; if (o < 0) return; d.part[o]--; } d.part[k] += s; sfx.click(); } info(); });
    const free = 10 - d.part[0] - d.part[1] - d.part[2], nx = sim.sailRing();
    document.getElementById('orbS')!.innerHTML = `<b>${h.fmt(sails(d))}</b> voiles · <b>${h.fmt(Math.round(tot))}</b> ☀${full ? ' (Sphère achevée : × 2)' : ''}${free ? ` · <span class="warn2">${free} part${free > 1 ? 's' : ''} sans usage</span>` : ''}<br>${nx < 0 ? 'Toutes les orbites sont pleines.' : `Les canons visent <b>${RINGS[nx].name}</b>${nx !== d.tgt ? ` (${RINGS[d.tgt].name} est pleine)` : ''}. Touche une orbite pour changer.`}`;
  };
  const draw = () => {
    if (!cv.isConnected) return; const t = performance.now() / 1000; g.fillStyle = '#05060f'; g.fillRect(0, 0, CW, CH);
    for (let k = 0; k < 120; k++) { const v = hash2(k, 8, 3); g.fillStyle = `rgba(255,255,255,${0.2 + v * 0.5})`; g.fillRect(hash2(k, 1, 3) * CW | 0, hash2(k, 2, 3) * CH | 0, 1, 1); }
    const half = (front: boolean) => { for (let i = 0; i < RINGS.length; i++) {
      g.strokeStyle = d.tgt === i ? 'rgba(242,184,75,.8)' : 'rgba(120,140,220,.28)'; g.beginPath(); g.ellipse(CX, CY, rx(i), ry(i), 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke();
      const n = Math.min(90, Math.ceil(d.r[i] / RINGS[i].cap * 90)), sp = 0.22 / (1 + i * 0.55); for (let k = 0; k < n; k++) { const a = k / 90 * 6.283 * 1.0001 + t * sp + hash2(k, i, 7) * 0.07, s = Math.sin(a); if ((s > 0) !== front) continue; const x = CX + Math.cos(a) * rx(i), y = CY + s * ry(i) + (hash2(k, i, 9) - 0.5) * 3, z = front ? 2 : 1.5; g.fillStyle = (k + (t * 3 | 0)) % 7 ? (front ? '#ffd878' : '#b88a40') : '#ffffff'; g.fillRect(x - z / 2, y - z / 2, z, z); }
    } };
    half(false); const gr = g.createRadialGradient(CX, CY, 4, CX, CY, 46); gr.addColorStop(0, 'rgba(255,220,130,.9)'); gr.addColorStop(0.35, 'rgba(255,150,40,.45)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gr; g.fillRect(CX - 48, CY - 48, 96, 96);
    g.fillStyle = '#ffc850'; g.beginPath(); g.arc(CX, CY, 13 + Math.sin(t * 2) * 0.5, 0, 7); g.fill(); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(CX - 2, CY - 2, 8, 0, 7); g.fill(); half(true); info();
  };
  const loop = () => { if (!cv.isConnected || m.style.display === 'none') return; draw(); setTimeout(loop, 66); }; h.tick(() => {}); loop();
}
