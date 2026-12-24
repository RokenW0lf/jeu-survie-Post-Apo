// Heures de machine demandées par chaque étape et par le savoir de chaque âge, avec les meilleures machines ouvertes (npm run equilibre).
import * as D from '../src/game/data';
import { MODS } from '../src/game/orbit';
import { PLANETS } from '../src/game/planets';
const B = D.BUILDINGS as any;
function best(item: string, p: number, st: number) { // meilleur producteur ouvert : secondes de machine par objet
  let r: any = null;
  for (const b of Object.values(B) as any[]) { if (b.chal || !b.cat) continue; if (b.tech && !D.rankOpen((D.TECH as any)[b.tech].rank, st, p)) continue;
    if (b.kind === 'extractor') { for (const n of b.nodes) if ((D.NODES as any)[n].gives === item && ((D.VEIN_AGE as any)[n] ?? 0) <= p) { const k = b.dig ? D.digK(b.dig, (D.NODES as any)[n].hard || 0) : 1; if (!k) continue; const s = b.period / ((b.maxN ? b.maxN * 0.5 : 2) * k); if (!r || s < r.s) r = { s, b: b.id, i: {} }; } }
    for (const rc of b.recipes || (b.recipe ? [b.recipe] : [])) { const o = rc.output === item ? rc.n : rc.extra?.[item] || 0; if (!o) continue; const s = rc.seconds / o; if (item !== 'gaz' && Object.keys(rc.inputs).some(q => (D.FAR_ITEMS as string[]).includes(q))) continue; if (b.id === 'athanor' && item !== 'poussiere') continue; if (!r || s < r.s) r = { s, b: b.id, i: Object.fromEntries(Object.entries(rc.inputs).map(([k, v]: any) => [k, v / o])) }; } }
  for (const m of Object.values(MODS) as any[]) if (m.recipe?.output === item) r = { s: m.recipe.seconds / m.recipe.n / (m.cool ? 1.2 : 1), b: 'orbite:' + m.id, i: Object.fromEntries(Object.entries(m.recipe.inputs).map(([k, v]: any) => [k, v / m.recipe.n])) };
  for (const q of Object.values(PLANETS)) if (q.gives === item) r = { s: 2.7, b: 'colonie:' + q.id, i: {} };
  if (item === 'matnoire') r = { s: 0.6, b: 'galaxie', i: {} }; if (item === 'pacte') r = { s: 1, b: 'galaxie:peuples', i: {} };
  if (item === 'dechet') r = { s: 40, b: 'reacteur', i: { combustible: 1 } }; return r; }
function cost(item: string, n: number, p: number, st: number, acc: any, d = 0) { const r = best(item, p, st); if (!r || d > 14) { acc['?' + item] = (acc['?' + item] || 0) + n; return; } acc[r.b] = (acc[r.b] || 0) + r.s * n; for (const k in r.i) cost(k, r.i[k] * n, p, st, acc, d + 1); }
D.PROJECTS.forEach((pr, p) => { let tot = 0; pr.stages.forEach((s, st) => { const acc: any = {}; for (const [k, v] of Object.entries(s.deliver || s.site!.need)) cost(k, v as number, p, st, acc); const h = Object.values(acc).reduce((a: any, b: any) => a + b, 0) as number / 3600; tot += h; console.log(`${pr.id} ${st + 1}: ${h.toFixed(1)} h-machine · ${Object.entries(acc).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4).map(([k, v]: any) => `${k} ${(v / 3600).toFixed(1)}`).join(', ')}`); });
  const t: any = {}; for (const q of D.TECHS) if (D.ageOfRank(q.rank) === p) for (const [k, v] of Object.entries(q.cost)) cost(k, v as number, p, 3, t); console.log(`   projet ${tot.toFixed(0)} h-machine, savoir ${(Object.values(t).reduce((a: any, b: any) => a + b, 0) as number / 3600).toFixed(0)} · ${Object.entries(t).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5).map(([k, v]: any) => `${k} ${(v / 3600).toFixed(0)}`).join(', ')}`); });
