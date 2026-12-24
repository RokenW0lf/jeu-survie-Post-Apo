/**
 * L'âge des arcanes : lignes telluriques (calculées à partir de la graine, rien n'est écrit dans le monde), runes à graver
 * sur les machines, sorts du chef. Le mana est une réserve commune à toute la vallée : pas de tuyau, pas de fil.
 */
import { fbm } from './rng';
import type { ItemId, TechId } from './data';

const line = (x: number, y: number, s: number, scale: number) => { const v = Math.abs(fbm(x / scale, y / scale, s, 2) - 0.5); return v < 0.0075 ? 2 : v < 0.018 ? 1 : 0; };
/** Force tellurique d'une case : 0 rien, 1 et 2 une ligne, 3 un nœud (deux lignes qui se croisent). */
export const leyAt = (x: number, y: number, seed: number) => { const a = line(x, y, seed + 811, 58), b = line(x + 900, y - 700, seed + 877, 74); return a && b ? 3 : Math.max(a, b); };
/** Ce que capte une harpe de n × n cases posée en (x, y) : la moyenne sur les cases autour, 1 = en plein sur une ligne. */
export const leyAround = (x: number, y: number, n: number, seed: number) => { let t = 0, c = 0; for (let j = -2; j < n + 2; j++) for (let i = -2; i < n + 2; i++) { t += [0, 1, 1.8, 3.2][leyAt(x + i, y + j, seed)]; c++; } return t / c * 1.6; };

export type RuneId = 'hate' | 'abond' | 'sobre';
export const RUNES: Record<RuneId, { name: string; item: ItemId; glyph: string; color: string; desc: string }> = {
  hate: { name: 'Hâte', item: 'runehate', glyph: 'ᚱ', color: '#ff9a50', desc: 'Travaille 50 % plus vite.' },
  abond: { name: 'Abondance', item: 'runeabond', glyph: 'ᛃ', color: '#8af070', desc: 'Donne 25 % de plus, sans rien demander de plus.' },
  sobre: { name: 'Sobriété', item: 'runesobre', glyph: 'ᛁ', color: '#70d0ff', desc: 'Une fournée sur quatre ne consomme rien.' },
};
export const RUNE_IDS = Object.keys(RUNES) as RuneId[];
/** Mana qu'une rune boit par seconde et par case de la machine qui la porte (seulement quand elle travaille). */
export const RUNE_MANA = 0.03;

export type SpellId = 'porte' | 'oeil' | 'temps' | 'moisson' | 'mains' | 'vie' | 'foret' | 'montagne';
export const SPELLS: { id: SpellId; name: string; icon: string; desc: string; mana: number; tech: TechId; dur?: number }[] = [
  { id: 'porte', name: 'Le chemin du retour', icon: '🌀', desc: 'Ton chef réapparaît au camp, d\'où qu\'il soit.', mana: 30, tech: 'magie1' },
  { id: 'oeil', name: 'L\'œil du ciel', icon: '👁', desc: 'Dévoile la carte à 45 cases autour de ton chef.', mana: 120, tech: 'magie1' },
  { id: 'temps', name: 'Le souffle du temps', icon: '⏳', desc: 'Tous les ateliers vont deux fois plus vite pendant 90 s.', mana: 400, tech: 'magie2', dur: 90 },
  { id: 'moisson', name: 'La grande moisson', icon: '🌾', desc: 'Huttes, carrières, mines et derricks donnent trois fois plus pendant 90 s.', mana: 300, tech: 'magie2', dur: 90 },
  { id: 'mains', name: 'Les mains invisibles', icon: '🖐', desc: 'Achève d\'un coup jusqu\'à 60 chantiers (constructions, remplacements, démolitions).', mana: 350, tech: 'magie2' },
  { id: 'vie', name: 'Le souffle de vie', icon: '🌱', desc: 'Jusqu\'à 20 naissances d\'un coup, s\'il reste des logements.', mana: 250, tech: 'magie3' },
  { id: 'foret', name: 'La forêt soudaine', icon: '🌳', desc: 'Les arbres abattus repoussent à 14 cases autour de ton chef.', mana: 100, tech: 'magie3' },
  { id: 'montagne', name: 'Fendre la montagne', icon: '⛰', desc: 'La montagne s\'ouvre à 4 cases autour de ton chef : des galeries, pour toujours (les veines restent).', mana: 300, tech: 'magie3' },
];
