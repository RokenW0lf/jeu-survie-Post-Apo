// Vérificateur de progression : en ne partant que des ressources du sol, tout ce que demandent les étapes,
// découvertes, niveaux de camp et bâtiments est-il fabricable au moment où on le demande ?
import * as D from '../src/game/data';
import { MODS } from '../src/game/orbit';
import { PLANETS, PMODS } from '../src/game/planets';
const B = D.BUILDINGS as any, NODES = D.NODES as any, VA = D.VEIN_AGE as any;
const have = new Set<string>(), techs = new Set<string>(), builds = new Set<string>();
const log: string[] = []; let bad = 0;
const manual = ['bois', 'pierre', 'silex', 'baies', 'fibres', 'argile'];
manual.forEach(m => have.add(m));
const costOk = (c: any) => Object.keys(c || {}).every(k => have.has(k));
function grow(p: number, st: number) {
  let ch = true; while (ch) { ch = false;
    for (const t of D.TECHS as any[]) if (!techs.has(t.id) && D.rankOpen(t.rank, st, p) && (t.req || []).every((r: string) => techs.has(r)) && costOk(t.cost)) { techs.add(t.id); ch = true; }
    if (builds.has('pasdetir')) for (const m of Object.values(MODS) as any[]) if (techs.has(m.tech) && costOk(m.cost) && m.recipe && Object.keys(m.recipe.inputs).every((k: string) => have.has(k)) && !have.has(m.recipe.output)) { have.add(m.recipe.output); ch = true; } // station en orbite
    if (builds.has('chantiernaval') && have.has('cargo') && ['base', 'foreuse', 'source', 'garde'].every(t => costOk((PMODS as any)[t].cost))) for (const p of Object.values(PLANETS) as any[]) if (techs.has(p.tech) && !have.has(p.gives)) { have.add(p.gives); ch = true; } // colonies
    if (techs.has('clefs') && have.has('cle') && have.has('antimatiere')) for (const k of ['matnoire', 'pacte']) if (!have.has(k)) { have.add(k); ch = true; } // galaxie
    for (const b of Object.values(B) as any[]) {
      if (!builds.has(b.id) && (!b.tech || techs.has(b.tech)) && b.cat && costOk(b.cost)) { builds.add(b.id); ch = true; }
      if (!builds.has(b.id)) continue;
      if (b.kind === 'reactor' && have.has('combustible') && !have.has('dechet')) { have.add('dechet'); ch = true; } // une barre brûlée laisse un déchet
      if (b.kind === 'extractor' && !b.nodes) continue;
      if (b.kind === 'extractor') for (const n of b.nodes) if ((VA[n] === undefined || VA[n] <= p) && (!(D.HIDDEN_BY as any)[n] || techs.has((D.HIDDEN_BY as any)[n])) && (!b.dig || D.digK(b.dig, NODES[n].hard || 0) > 0) && !have.has(NODES[n].gives)) { have.add(NODES[n].gives); ch = true; }
      for (const r of (b.recipes || (b.recipe ? [b.recipe] : []))) { if (Object.keys(r.inputs).every(k => have.has(k))) for (const o of [r.output, ...Object.keys(r.extra || {})]) if (!have.has(o)) { have.add(o); ch = true; } }
    } }
}
(D.PROJECTS as any[]).forEach((pr, p) => pr.stages.forEach((s: any, st: number) => {
  grow(p, st);
  const need = Object.keys(s.deliver || s.site?.need || {}), miss = need.filter(k => !have.has(k));
  if (miss.length) { bad++; console.log(`BLOCAGE ${pr.name} étape ${st + 1} « ${s.title} » : ${miss.join(', ')} infabricable`); }
  if (s.site && !B[s.site.building]) { bad++; console.log('chantier inconnu', s.site.building); }
}));
const P = (D.PROJECTS as any[]).length; grow(P, 0);
for (const t of D.TECHS as any[]) if (!techs.has(t.id)) console.log(`découverte jamais ouverte : ${t.id} rang ${t.rank} (req ${(t.req || []).join(',')} ; coût ${Object.keys(t.cost).filter(k => !have.has(k)).join(',')})`);
for (const b of Object.values(B) as any[]) if (b.cat && !builds.has(b.id) && b.kind !== 'site') console.log('bâtiment jamais constructible :', b.id);
for (const i of D.ITEM_ORDER as string[]) if (!have.has(i)) console.log('objet jamais obtenu :', i);
for (const i of Object.keys(D.ITEMS)) if (!(D.ITEM_ORDER as string[]).includes(i)) console.log('objet hors ITEM_ORDER', i);
const listed = new Set((D.SUBCATS as any[]).flatMap(s => s.list)); for (const b of Object.values(B) as any[]) if (b.cat && !listed.has(b.id) && (D.BUILD_ORDER as string[]).includes(b.id)) console.log('hors sous-catégorie :', b.id);
console.log(bad ? `${bad} blocage(s)` : 'progression : aucun blocage');

if (bad) process.exit(1);
