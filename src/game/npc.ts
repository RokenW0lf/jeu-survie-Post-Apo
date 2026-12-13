import { hash2, hashStr, RNG } from '../core/rng';
import type { ItemId } from './items';
import type { Structure } from './structures';
import { STRUCTS, bedCount, bedsOf, isStore } from './structures';

export type Job = 'repos' | 'bois' | 'pierre' | 'eau' | 'baies' | 'peche' | 'garde' | 'chantier';
export const JOBS: Record<Job, { name: string; skill: SkillId; desc: string }> = {
  repos: { name: 'Repos', skill: 'recolte', desc: 'Ne travaille pas, récupère du moral.' },
  bois: { name: 'Bûcheron', skill: 'recolte', desc: 'Rapporte du bois au coffre.' },
  pierre: { name: 'Carrier', skill: 'recolte', desc: 'Rapporte des pierres au coffre.' },
  eau: { name: 'Porteur d\'eau', skill: 'recolte', desc: 'Rapporte de l\'eau non traitée au coffre.' },
  baies: { name: 'Cueilleur', skill: 'recolte', desc: 'Rapporte des baies au coffre.' },
  peche: { name: 'Pêcheur', skill: 'recolte', desc: 'Rapporte du poisson frais au rangement.' },
  garde: { name: 'Garde', skill: 'garde', desc: 'Veille sur le camp : repousse les pillards la nuit, se bat à tes côtés.' },
  chantier: { name: 'Bâtisseur', skill: 'construction', desc: 'Fait avancer les chantiers en cours.' },
};
export type SkillId = 'recolte' | 'construction' | 'cuisine' | 'garde';
export const SKILL_FR: Record<SkillId, string> = { recolte: 'Récolte', construction: 'Construction', cuisine: 'Cuisine', garde: 'Garde' };
export type Trait = 'travailleur' | 'paresseux' | 'loyal' | 'mefiant' | 'optimiste' | 'pessimiste' | 'glouton' | 'robuste' | 'habile' | 'solitaire';
export const TRAITS: Record<Trait, { name: string; desc: string }> = {
  travailleur: { name: 'Travailleur', desc: '+25 % de production' }, paresseux: { name: 'Paresseux', desc: '−25 % de production' },
  loyal: { name: 'Loyal', desc: 'La loyauté monte deux fois plus vite' }, mefiant: { name: 'Méfiant', desc: 'Difficile à convaincre' },
  optimiste: { name: 'Optimiste', desc: '+10 de moral' }, pessimiste: { name: 'Pessimiste', desc: '−10 de moral' },
  glouton: { name: 'Glouton', desc: 'Mange 50 % de plus' }, robuste: { name: 'Robuste', desc: 'Ne tombe presque jamais malade' },
  habile: { name: 'Habile', desc: '+50 % sur les chantiers' }, solitaire: { name: 'Solitaire', desc: 'Moral en baisse si le camp dépasse 4 personnes' },
};
const OPPOSED: [Trait, Trait][] = [['travailleur', 'paresseux'], ['optimiste', 'pessimiste'], ['loyal', 'mefiant']];

export interface Npc {
  id: string; name: string; age: number; female: boolean;
  traits: Trait[]; skills: Record<SkillId, number>;
  pal: Record<string, string>;
  status: 'wild' | 'resident';
  x: number; y: number;                     // position en pixels (errant) ; résidents : près du camp
  hunger: number; thirst: number; morale: number; loyalty: number;
  job: Job; acc: number; lowMoraleH: number;
  gifts: number; lastAsk: number;
  follow?: boolean;   // compagnon : suit la joueuse en exploration
  hp?: number;        // santé (combat), 100 par défaut
  home?: string;      // logement attribué (id de la construction)
  trader?: { stock: Partial<Record<ItemId, number>>; day: number; leaveAt?: number };   // marchand ambulant
}
/** Stock d'un marchand, renouvelé chaque jour (déterministe). */
export function traderStock(id: string, day: number, seed: number): Partial<Record<ItemId, number>> {
  const r = new RNG(hashStr(id) ^ (day * 7919) ^ seed), out: Partial<Record<ItemId, number>> = {};
  const pool: [ItemId, number, number][] = [['conserve', 0.8, 4], ['biscuits', 0.6, 4], ['eau_propre', 0.8, 5], ['medicaments', 0.45, 2], ['bandage', 0.6, 3], ['munitions', 0.5, 8],
    ['allumettes', 0.6, 3], ['piles', 0.5, 4], ['ferraille', 0.6, 8], ['chiffon', 0.6, 6], ['vodka', 0.4, 2], ['lampe', 0.2, 1], ['couteau', 0.2, 1], ['hache', 0.15, 1],
    ['casserole', 0.3, 1], ['manteau', 0.12, 1], ['fusil', 0.06, 1], ['pioche', 0.1, 1], ['notes', 0.35, 2], ['canne', 0.25, 1], ['peau', 0.4, 3]];
  for (const [it, p, mx] of pool) if (r.chance(p)) out[it] = 1 + r.int(0, mx - 1);
  return out;
}
/** Marchand ambulant posté dans ce chunk (près des routes), ou rien. */
export function chunkTrader(cx: number, cy: number, seed: number): { id: string; tx: number; ty: number } | null {
  if (hash2(cx, cy, seed + 911) > 0.035) return null;
  return { id: `m:${cx}:${cy}`, tx: cx * 32 + 6 + Math.floor(hash2(cx, cy, seed + 912) * 20), ty: cy * 32 + 6 + Math.floor(hash2(cx, cy, seed + 913) * 20) };
}
/** Attribue un lit à chaque résident (garde son logement s'il y a encore de la place). */
export function assignHomes(list: Npc[], structures: Structure[]) {
  const homes = structures.filter(s => bedsOf(s) > 0), used = new Map<string, number>();
  const res = list.filter(n => n.status === 'resident');
  for (const n of res) { const h = homes.find(s => s.id === n.home); if (h && (used.get(h.id) || 0) < bedsOf(h)) used.set(h.id, (used.get(h.id) || 0) + 1); else n.home = undefined; }
  for (const n of res) if (!n.home) { const h = homes.find(s => (used.get(s.id) || 0) < bedsOf(s)); if (h) { n.home = h.id; used.set(h.id, (used.get(h.id) || 0) + 1); } }
}

const F_NAMES = ['Anya', 'Galina', 'Katya', 'Marta', 'Olga', 'Rina', 'Tanya', 'Zoya', 'Vera', 'Lidia', 'Nadia', 'Irina', 'Polina', 'Darya', 'Sveta', 'Inna'];
const M_NAMES = ['Boris', 'Dima', 'Igor', 'Lev', 'Nikolai', 'Pavel', 'Sasha', 'Viktor', 'Yuri', 'Arkady', 'Fyodor', 'Oleg', 'Stepan', 'Grisha', 'Misha', 'Timur'];
const HAIR = ['#3a2a1e', '#6a4a2a', '#8c6a3c', '#2a2a2a', '#9a9a8a', '#5a3020'];
const COAT = ['#4e5a36', '#6a4a3a', '#3e4a5a', '#5a3a34', '#5a5a4a', '#3a4636', '#6a5a3a'];
const SKIN = ['#c49a72', '#b08060', '#d8b090', '#8a6448'];

function tint(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

export function makeNpc(id: string, x: number, y: number): Npc {
  const r = new RNG(hashStr(id));
  const female = r.chance(0.5);
  const traits: Trait[] = [];
  const all = Object.keys(TRAITS) as Trait[];
  while (traits.length < 2) {
    const t = r.pick(all);
    if (traits.includes(t) || OPPOSED.some(([a, b]) => (a === t && traits.includes(b)) || (b === t && traits.includes(a)))) continue;
    traits.push(t);
  }
  const hair = r.pick(HAIR), coat = r.pick(COAT), skin = r.pick(SKIN);
  const pal = { o: '#17130f', U: tint(hair, 1.25), u: hair, s: skin, S: tint(skin, 0.76), e: '#1a1410', M: tint(coat, 0.75),
    J: coat, j: tint(coat, 0.7), q: tint(coat, 0.55), B: r.pick(['#74593a', '#5a5a48', '#6a4a3a']), b: '#4e3c26', R: '#8e7e5c', r: '#6a5a40', L: '#2a221a', G: '#2e2a24',
    P: r.pick(['#45433e', '#3a3e48', '#4a4436']), p: '#2c2a27', K: '#33281c', k: '#1c1610' };
  return {
    id, name: female ? r.pick(F_NAMES) : r.pick(M_NAMES), age: r.int(17, 66), female, traits,
    skills: { recolte: r.int(1, 5), construction: r.int(1, 5), cuisine: r.int(1, 5), garde: r.int(1, 5) },
    pal, status: 'wild', x, y, hunger: r.int(30, 70), thirst: r.int(30, 70), morale: r.int(35, 60), loyalty: 10,
    job: 'repos', acc: 0, lowMoraleH: 0, gifts: 0, lastAsk: -9999,
  };
}

/** Survivant errant éventuel d'un chunk (déterministe). Position en tuiles. */
export function chunkWanderer(cx: number, cy: number, seed: number): { id: string; tx: number; ty: number } | null {
  if (hash2(cx, cy, seed + 901) > 0.07) return null;
  return { id: `w:${cx}:${cy}`, tx: cx * 32 + 4 + Math.floor(hash2(cx, cy, seed + 902) * 24), ty: cy * 32 + 4 + Math.floor(hash2(cx, cy, seed + 903) * 24) };
}

export function quote(n: Npc, resident: boolean): string {
  const t = n.traits;
  if (resident) {
    if (n.hunger < 20) return 'J\'ai faim. Il n\'y a plus rien dans les coffres ?';
    if (n.thirst < 20) return 'Il nous faut de l\'eau, vite.';
    if (n.morale < 25) return 'Je ne sais pas combien de temps je vais tenir ici…';
    if (n.morale > 70) return 'Pour la première fois depuis longtemps, j\'ai l\'impression qu\'on peut s\'en sortir.';
    return 'On fait aller. Dis-moi ce que tu attends de moi.';
  }
  if (t.includes('mefiant')) return 'Reste où tu es. Qu\'est-ce que tu me veux ?';
  if (t.includes('optimiste')) return 'Une autre personne vivante ! Je commençais à croire que j\'étais seul au monde.';
  if (t.includes('pessimiste')) return 'Encore un qui va mourir de faim. Comme nous tous.';
  if (t.includes('solitaire')) return 'Je préfère être seul. Mais je t\'écoute.';
  return 'Tu as l\'air moins dangereux que les autres. Tu cherches quoi ?';
}

/** Chance d'accepter de rejoindre le camp. */
export function recruitChance(n: Npc, hasShelter: boolean, campSize: number, bonus = 0) {
  let p = 0.3 + bonus + (hasShelter ? 0.25 : 0) + Math.min(2, n.gifts) * 0.15;
  if (n.traits.includes('mefiant')) p -= 0.2;
  if (n.traits.includes('optimiste')) p += 0.1;
  if (n.traits.includes('solitaire') && campSize >= 4) p -= 0.2;
  return Math.max(0.05, Math.min(0.95, p));
}

const FOODS: [ItemId, number][] = [['viande_cuite', 40], ['poisson_grille', 32], ['patate_cuite', 30], ['conserve', 35], ['biscuits', 20], ['poisson', 10], ['baies', 8]];

export interface CampEvents { msg: (s: string) => void; morale?: number; prod?: number; loyal?: boolean; }
/** Simulation d'une heure de jeu pour les résidents. */
export function npcHour(list: Npc[], hourOfDay: number, structures: Structure[], fireLit: boolean, ev: CampEvents): Npc[] {
  assignHomes(list, structures);
  // rangements : entrepôts et granges d'abord, puis coffres et logements
  const chests = structures.filter(s => isStore(s)).sort((a, b) => Number(b.type === 'entrepot' || b.type === 'grange') - Number(a.type === 'entrepot' || a.type === 'grange'));
  const beds = bedCount(structures);
  const take = (id: ItemId) => { for (const c of chests) if ((c.store?.[id] || 0) > 0) { c.store![id]! -= 1; if (!c.store![id]) delete c.store![id]; return true; } return false; };
  const put = (id: ItemId, n: number) => { const c = chests[0]; if (!c) return false; c.store = c.store || {}; c.store[id] = (c.store[id] || 0) + n; return true; };
  const residents = list.filter(n => n.status === 'resident');
  const stay: Npc[] = [];
  const night = hourOfDay < 7 || hourOfDay >= 21;
  for (const n of list) {
    if (n.status !== 'resident' || n.follow) { stay.push(n); continue; } // les compagnons sont gérés avec la joueuse
    const clinic = structures.some(s => s.type === 'infirmerie' && s.built);
    if ((n.hp ?? 100) < 100) n.hp = Math.min(100, (n.hp ?? 100) + (clinic ? 12 : 5));
    n.hunger = Math.max(0, n.hunger - (night ? 1.5 : 3.2) * (n.traits.includes('glouton') ? 1.5 : 1));
    n.thirst = Math.max(0, n.thirst - (night ? 2 : 4.5));
    if (n.hunger < 50) for (const [id, v] of FOODS) if (take(id)) { n.hunger = Math.min(100, n.hunger + v); break; }
    if (n.thirst < 50) {
      if (take('eau_propre')) n.thirst = Math.min(100, n.thirst + 35);
      else if (take('eau_sale')) { n.thirst = Math.min(100, n.thirst + 25); if (!n.traits.includes('robuste') && Math.random() < 0.25) { n.morale -= 10; ev.msg(`${n.name} a bu de l'eau sale et se sent mal.`); } }
    }
    // travail
    const working = hourOfDay >= 7 && hourOfDay < 19 && n.job !== 'repos' && n.hunger > 12 && n.thirst > 12;
    if (working) {
      const skill = n.skills[JOBS[n.job].skill];
      let eff = (0.6 + skill * 0.1) * (0.6 + n.morale / 125) * (ev.prod || 1);
      if (n.traits.includes('travailleur')) eff *= 1.25;
      if (n.traits.includes('paresseux')) eff *= 0.75;
      if (n.job === 'chantier') {
        const site = structures.find(s => !s.built);
        if (site) {
          const d = STRUCTS[site.type];
          site.progress = Math.min(d.minutes, site.progress + 40 * eff * (n.traits.includes('habile') ? 1.5 : 1));
          if (site.progress >= d.minutes) { site.built = true; ev.msg(`${n.name} a terminé : ${d.name}.`); }
        }
      } else if (n.job !== 'garde') {
        const rate: Record<string, [ItemId, number]> = { bois: ['bois', 0.5], pierre: ['pierre', 0.4], eau: ['eau_sale', 0.6], baies: ['baies', 0.35], peche: ['poisson', 0.3] };
        const [id, r] = rate[n.job];
        n.acc += r * eff;
        if (n.acc >= 1 && chests.length) { const k = Math.floor(n.acc); n.acc -= k; put(id, k); }
        n.acc = Math.min(n.acc, 5);
      }
    }
    // moral et loyauté
    let target = 50 + (ev.morale || 0) + (structures.some(s => s.type === 'dortoir' && s.built) ? 5 : 0) + (beds >= residents.length ? 8 : -10) + (n.home ? 4 : -8) + (fireLit ? 6 : 0) + (n.job === 'repos' ? 8 : 0);
    if (n.hunger < 20) target -= 20; if (n.thirst < 20) target -= 25;
    if (n.traits.includes('optimiste')) target += 10; if (n.traits.includes('pessimiste')) target -= 10;
    if (n.traits.includes('solitaire') && residents.length > 4) target -= 12;
    n.morale += (target - n.morale) * 0.06;
    n.morale = Math.max(0, Math.min(100, n.morale));
    n.loyalty = Math.max(0, Math.min(100, n.loyalty + (n.morale - 45) / 400 * (n.traits.includes('loyal') ? 2 : 1) + (ev.loyal ? 0.05 : 0)));
    n.lowMoraleH = n.morale < 12 ? n.lowMoraleH + 1 : 0;
    if (n.lowMoraleH >= 24 && n.loyalty < 60 && !ev.loyal) { ev.msg(`${n.name} a quitté le camp.`); continue; }
    if (n.hunger <= 0 && n.thirst <= 0 && Math.random() < 0.05) { ev.msg(`${n.name} est mort(e) de faim et de soif.`); continue; }
    stay.push(n);
  }
  return stay;
}
