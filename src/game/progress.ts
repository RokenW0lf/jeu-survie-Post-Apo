/**
 * Évolution de la survivante et de la colonie :
 *  - 6 compétences qui progressent par la pratique (niveau 0 à 10) ;
 *  - chaque niveau gagné donne 1 point de talent, à dépenser dans un arbre à 5 branches (spécialisation) ;
 *  - des technologies à débloquer avec des points de recherche (documents étudiés à l'établi),
 *    qui ouvrent de nouvelles recettes et de nouveaux bâtiments ;
 *  - un emplacement d'équipement porté (vêtement ou armure).
 */
import type { GameState } from './state';
import type { ItemId } from './items';

export type SkillKey = 'survie' | 'recolte' | 'fouille' | 'combat' | 'artisanat' | 'commandement';
export const SKILLS: Record<SkillKey, { name: string; desc: string }> = {
  survie: { name: 'Survie', desc: 'Faim et soif baissent moins vite, le froid fait moins mal. Progresse en voyageant, en dormant, en mangeant.' },
  recolte: { name: 'Récolte', desc: 'Ramasser bois, pierres, baies et eau plus vite, avec parfois une unité de plus.' },
  fouille: { name: 'Fouille', desc: 'Fouiller plus vite et trouver un peu plus de choses.' },
  combat: { name: 'Combat', desc: 'Plus de précision et de dégâts. Progresse en combattant.' },
  artisanat: { name: 'Artisanat', desc: 'Fabriquer et construire plus vite.' },
  commandement: { name: 'Commandement', desc: 'Recruter plus facilement, moral des résidents plus haut. Progresse en parlant, en recrutant, en dirigeant le camp.' },
};
export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];
export const MAX_LVL = 10;
/** XP totale nécessaire pour atteindre un niveau. */
export const xpFor = (l: number) => 25 * l * (l + 1);

export interface Perk { id: string; branch: string; tier: number; cost: number; name: string; desc: string; }
export const BRANCHES = ['Survivante', 'Pisteuse', 'Combattante', 'Artisane', 'Meneuse'];
export const PERKS: Perk[] = [
  { id: 'estomac', branch: 'Survivante', tier: 1, cost: 1, name: 'Estomac de fer', desc: 'Viande crue et eau non traitée rendent 4 fois moins souvent malade.' },
  { id: 'endurance', branch: 'Survivante', tier: 2, cost: 1, name: 'Endurance', desc: 'L\'énergie baisse 25 % moins vite.' },
  { id: 'peau_dure', branch: 'Survivante', tier: 3, cost: 2, name: 'Peau dure', desc: 'Le froid fait deux fois moins de dégâts ; on guérit plus vite.' },
  { id: 'second_souffle', branch: 'Survivante', tier: 4, cost: 3, name: 'Second souffle', desc: 'Une fois par jour, un coup fatal en combat te laisse à 15 PV.' },
  { id: 'pas_leger', branch: 'Pisteuse', tier: 1, cost: 1, name: 'Pas léger', desc: 'Animaux et pillards te repèrent 35 % moins loin.' },
  { id: 'marcheur', branch: 'Pisteuse', tier: 2, cost: 1, name: 'Grande marcheuse', desc: 'Voyages sur la carte 20 % plus rapides (et donc moins coûteux).' },
  { id: 'oeil', branch: 'Pisteuse', tier: 3, cost: 2, name: 'Œil de lynx', desc: 'Tu explores la carte deux fois plus loin et repères les lieux de plus loin.' },
  { id: 'eclaireuse', branch: 'Pisteuse', tier: 4, cost: 3, name: 'Éclaireuse', desc: 'Deux fois moins d\'embuscades en voyage.' },
  { id: 'bagarreuse', branch: 'Combattante', tier: 1, cost: 1, name: 'Bagarreuse', desc: '+2 dégâts en mêlée.' },
  { id: 'reflexes', branch: 'Combattante', tier: 2, cost: 1, name: 'Réflexes', desc: '+1 point d\'action par tour de combat.' },
  { id: 'tireuse', branch: 'Combattante', tier: 3, cost: 2, name: 'Tireuse d\'élite', desc: 'Fusil : +15 % de précision et +2 cases de portée.' },
  { id: 'implacable', branch: 'Combattante', tier: 4, cost: 3, name: 'Implacable', desc: '20 % de coups critiques (dégâts doublés).' },
  { id: 'debrouillarde', branch: 'Artisane', tier: 1, cost: 1, name: 'Débrouillarde', desc: 'Fabrication 30 % plus rapide.' },
  { id: 'econome', branch: 'Artisane', tier: 2, cost: 1, name: 'Économe', desc: '30 % de chances de récupérer un matériau en fabriquant.' },
  { id: 'batisseuse', branch: 'Artisane', tier: 3, cost: 2, name: 'Bâtisseuse', desc: 'Chantiers 40 % plus rapides.' },
  { id: 'inventive', branch: 'Artisane', tier: 4, cost: 3, name: 'Inventive', desc: 'Chaque document étudié rapporte 50 % de recherche en plus.' },
  { id: 'charisme', branch: 'Meneuse', tier: 1, cost: 1, name: 'Charisme', desc: '+15 % de chances de recruter.' },
  { id: 'inspiration', branch: 'Meneuse', tier: 2, cost: 1, name: 'Inspiration', desc: 'Moral des résidents +10.' },
  { id: 'organisatrice', branch: 'Meneuse', tier: 3, cost: 2, name: 'Organisatrice', desc: 'Les résidents produisent 30 % de plus.' },
  { id: 'cheffe', branch: 'Meneuse', tier: 4, cost: 3, name: 'Cheffe reconnue', desc: 'Les résidents gagnent vite en loyauté et ne partent plus pour un coup de moral.' },
];

export interface Tech { id: string; branch: string; cost: number; req: string[]; name: string; desc: string; }
export const TECH_BRANCHES = ['Agriculture', 'Eau et santé', 'Artisanat', 'Habitat et défense', 'Savoir'];
export const TECHS: Tech[] = [
  { id: 'etabli', branch: 'Savoir', cost: 0, req: [], name: 'Établi', desc: 'Connu dès le départ : l\'établi sert à étudier les documents trouvés pour gagner des points de recherche.' },
  { id: 'tubercules', branch: 'Agriculture', cost: 15, req: [], name: 'Culture des tubercules', desc: 'Bâtiment : champ de pommes de terre. Recette : pommes de terre cuites.' },
  { id: 'elevage', branch: 'Agriculture', cost: 30, req: ['tubercules'], name: 'Élevage', desc: 'Bâtiment : clapier (viande régulière).' },
  { id: 'puits', branch: 'Eau et santé', cost: 15, req: [], name: 'Puits', desc: 'Bâtiment : puits (beaucoup d\'eau propre).' },
  { id: 'herbes', branch: 'Eau et santé', cost: 20, req: [], name: 'Herboristerie', desc: 'Recettes : tisane qui soigne la maladie, médicaments artisanaux.' },
  { id: 'tannerie', branch: 'Artisanat', cost: 15, req: [], name: 'Tannerie', desc: 'Recettes : manteau de fourrure (froid), armure de cuir (combat).' },
  { id: 'forge', branch: 'Artisanat', cost: 35, req: ['tannerie'], name: 'Forge', desc: 'Bâtiment : forge. Recettes : couteau d\'acier, cartouches artisanales.' },
  { id: 'dortoir', branch: 'Habitat et défense', cost: 20, req: [], name: 'Dortoir', desc: 'Bâtiment : dortoir (loge 4 résidents, moral et recrutement en hausse).' },
  { id: 'charpente', branch: 'Habitat et défense', cost: 20, req: [], name: 'Charpente', desc: 'Bâtiments : isba (4 lits) et grange (stockage).' },
  { id: 'maconnerie', branch: 'Habitat et défense', cost: 40, req: ['charpente'], name: 'Maçonnerie', desc: 'Bâtiments : maison de briques (6 lits) et entrepôt.' },
  { id: 'navigation', branch: 'Savoir', cost: 25, req: [], name: 'Navigation', desc: 'Recette : barque (traverser rivières, lacs et mer, voyages par l\'eau).' },
  { id: 'urbanisme', branch: 'Habitat et défense', cost: 60, req: ['maconnerie'], name: 'Urbanisme', desc: 'Bâtiment : immeuble (14 lits).' },
  { id: 'palissade', branch: 'Habitat et défense', cost: 25, req: [], name: 'Fortifications', desc: 'Bâtiments : palissade et tour de guet (explore la carte autour du camp).' },
  { id: 'radio', branch: 'Savoir', cost: 50, req: ['forge'], name: 'Radio de fortune', desc: 'Bâtiment : radio. Chaque jour, révèle des lieux lointains et attire des survivants.' },
];

export interface Prog {
  xp: Record<SkillKey, number>;
  points: number;                 // points de talent à dépenser
  perks: string[];
  techs: string[];
  rp: number;                     // points de recherche disponibles
  wear?: ItemId;                  // vêtement ou armure porté
  secondWindDay?: number;
}
export function prog(s: GameState): Prog {
  if (!s.prog) s.prog = { xp: { survie: 0, recolte: 0, fouille: 0, combat: 0, artisanat: 0, commandement: 0 }, points: 0, perks: [], techs: ['etabli'], rp: 0 };
  return s.prog;
}
export function level(s: GameState, k: SkillKey): number {
  const x = prog(s).xp[k];
  let l = 0;
  while (l < MAX_LVL && x >= xpFor(l + 1)) l++;
  return l;
}
/** Ajoute de l'XP ; renvoie le nouveau niveau s'il a augmenté. */
export function gainXp(s: GameState, k: SkillKey, n: number): number | null {
  const before = level(s, k);
  prog(s).xp[k] += n;
  const after = level(s, k);
  if (after > before) { prog(s).points += after - before; return after; }
  return null;
}
export const perk = (s: GameState, id: string) => prog(s).perks.includes(id);
export const tech = (s: GameState, id: string | undefined) => !id || prog(s).techs.includes(id);

export function canLearn(s: GameState, p: Perk): { ok: boolean; why?: string } {
  if (perk(s, p.id)) return { ok: false, why: 'Déjà appris' };
  const prev = PERKS.find(q => q.branch === p.branch && q.tier === p.tier - 1);
  if (prev && !perk(s, prev.id)) return { ok: false, why: `Il faut d'abord : ${prev.name}` };
  if (prog(s).points < p.cost) return { ok: false, why: `${p.cost} point${p.cost > 1 ? 's' : ''} de talent requis` };
  return { ok: true };
}
export function learn(s: GameState, p: Perk) { if (!canLearn(s, p).ok) return false; prog(s).points -= p.cost; prog(s).perks.push(p.id); return true; }
export function canResearch(s: GameState, t: Tech): { ok: boolean; why?: string } {
  if (tech(s, t.id)) return { ok: false, why: 'Déjà connu' };
  const miss = t.req.filter(r => !tech(s, r));
  if (miss.length) return { ok: false, why: `Il faut d'abord : ${miss.map(m => TECHS.find(x => x.id === m)!.name).join(', ')}` };
  if (prog(s).rp < t.cost) return { ok: false, why: `${t.cost} points de recherche requis` };
  return { ok: true };
}
export function research(s: GameState, t: Tech) { if (!canResearch(s, t).ok) return false; prog(s).rp -= t.cost; prog(s).techs.push(t.id); return true; }

// ---------------------------------------------------------------- effets
/** Multiplicateur de durée d'une action selon la compétence et les talents. */
export function timeMult(s: GameState, k: SkillKey, kind?: 'craft' | 'build') {
  let m = 1 - 0.04 * level(s, k);
  if (kind === 'craft' && perk(s, 'debrouillarde')) m *= 0.7;
  if (kind === 'build' && perk(s, 'batisseuse')) m *= 0.6;
  return Math.max(0.3, m);
}
export function needsMods(s: GameState) {
  const sv = level(s, 'survie');
  let cold = 1 - 0.05 * sv;
  if (perk(s, 'peau_dure')) cold *= 0.5;
  if (prog(s).wear === 'manteau') cold *= 0.3;
  return { food: 1 - 0.03 * sv, energy: perk(s, 'endurance') ? 0.75 : 1, cold, regen: perk(s, 'peau_dure') ? 1.5 : 1 };
}
export function combatMods(s: GameState) {
  const c = level(s, 'combat');
  return {
    ap: perk(s, 'reflexes') ? 1 : 0, acc: 0.015 * c, melee: Math.floor(c * 0.4) + (perk(s, 'bagarreuse') ? 2 : 0),
    gunAcc: perk(s, 'tireuse') ? 0.15 : 0, gunRange: perk(s, 'tireuse') ? 2 : 0, crit: perk(s, 'implacable') ? 0.2 : 0,
    armor: prog(s).wear === 'armure_cuir' ? 0.7 : prog(s).wear === 'manteau' ? 0.9 : 1,
    secondWind: perk(s, 'second_souffle') && prog(s).secondWindDay !== Math.floor(s.time / 1440),
  };
}
export function recruitBonus(s: GameState) { return 0.02 * level(s, 'commandement') + (perk(s, 'charisme') ? 0.15 : 0); }
export function campMods(s: GameState) {
  return { morale: (perk(s, 'inspiration') ? 10 : 0) + level(s, 'commandement'), prod: perk(s, 'organisatrice') ? 1.3 : 1, loyal: perk(s, 'cheffe') };
}
