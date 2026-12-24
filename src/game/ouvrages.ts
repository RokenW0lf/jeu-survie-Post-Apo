/**
 * Le grand ouvrage de chaque monde : cinq chapitres, bâtis au même endroit, nourris par des sentiers. À chaque chapitre la règle
 * du monde s'adoucit, son sol change de couleur, et de nouvelles découvertes s'ouvrent. Les derniers chapitres demandent ce que
 * seuls d'autres mondes savent faire : les routes de vaisseaux servent enfin dans tous les sens.
 */
import type { BuildingId, Cost } from './data';
import type { LFx } from './localtech';
import type { WorldId } from './worlds';
export interface Chapter { name: string; story: string; need: Cost; gift: string; fx: Partial<Record<LFx, number>> }
export interface OuvState { lv: number; got: Cost }
export const OUVRAGE: Record<WorldId, BuildingId> = { orbite: 'couronne', cendre: 'refroidisseur', givre: 'coeurchaud', foudre: 'ancre', verdance: 'arbremere', selve: 'sanctuaire' };
const C = (name: string, story: string, need: Cost, gift: string, fx: Chapter['fx']): Chapter => ({ name, story, need, gift, fx });
export const CHAPTERS: Record<WorldId, Chapter[]> = {
  orbite: [
    C('Un premier arc', 'On pose une poutre, puis une autre au bout. Vue de la Terre, la Station a maintenant un sourcil.', { alu: 4000, alliagez: 600, donnee: 800 }, 'Ateliers de la Station : + 20 %', { craft: 0.2 }),
    C('La rotation', 'Quelqu\'un a lâché une cuillère, et elle est tombée. Tout le monde a applaudi.', { alliagez: 2500, verreciel: 500, supra: 1500 }, 'Un seul Radiateur suffit pour la vitesse normale. Ouvre le Jardin tournant.', { cool: 0.4 }),
    C('Les quais', 'Les vaisseaux n\'attendent plus. Ils se plaignent maintenant de ne plus avoir le temps de se plaindre.', { alliagez: 6000, verreciel: 1500, gyro: 120, acier: 20000 }, 'Dix-huit places à quai de plus à la Station', { dock: 18 }),
    C('Le ciel fermé', 'Les débris rebondissent sur la Couronne. De l\'intérieur, ça fait un bruit de pluie, et ça repose.', { verreciel: 3000, gyro: 400, fontenoire: 800 }, 'Les débris n\'arrêtent plus rien. Ouvre l\'Avaleur d\'astéroïdes.', { calm: 1, extract: 0.5 }),
    C('La Couronne fermée', 'Le dernier segment est arrivé un soir. On a fait le tour à pied, en se tenant la main, et on est revenu au départ.', { alliagez: 30000, gyro: 1200, flammefroide: 250, donnee: 20000 }, 'Sur TOUS les mondes : récolteurs et ateliers + 25 %', { all: 0.25, craft: 0.5 }),
  ],
  cendre: [
    C('La croûte', 'Une peau noire se forme sur la lave. Elle craque sous le pas, mais elle tient.', { iridium: 800, acier: 5000, beton: 4000 }, 'La lave fait fondre une case moins loin', { heat: 1 }),
    C('Un trou dans le ciel', 'La cendre retombe. Au milieu du rouge il y a une tache, et la tache est bleue.', { iridium: 2500, fontenoire: 500, verre: 6000 }, 'Le soleil passe : le courant de Cendre donne moitié plus. Ouvre la Vigne de cendre.', { gen: 0.5 }),
    C('La première pluie', 'Elle s\'évapore avant de toucher le sol. Celle du lendemain, non.', { fontenoire: 1500, coeurbasalte: 120, iridium: 6000 }, 'Les Condenseurs donnent deux fois plus d\'eau', { well: 1 }),
    C('Le volcan au travail', 'On lui a construit une cheminée. Depuis, il ronfle à heures fixes.', { fontenoire: 3000, coeurbasalte: 400, glacevive: 800 }, 'Le courant de Cendre donne encore deux fois plus. Ouvre la Forge de la planète.', { gen: 1, craft: 0.25 }),
    C('La terre noire', 'Une herbe. Une seule, entre deux pierres. Il y a eu une garde d\'honneur toute la nuit.', { iridium: 30000, coeurbasalte: 1200, tonnerre: 600, beton: 40000 }, 'La lave ne fait plus rien fondre. Récolteurs de Cendre + 100 %', { heat: 9, extract: 1 }),
  ],
  givre: [
    C('Une chaleur', 'On n\'enlève plus ses gants pour rien. On les enlève, c\'est déjà ça.', { helium3: 800, acier: 4000, beton: 3000 }, 'L\'avant-poste réchauffe 22 cases tout autour', { warm: 10 }),
    C('Le premier ruisseau', 'Un bruit que personne n\'avait jamais entendu ici : de l\'eau qui s\'en va quelque part.', { helium3: 2500, glacevive: 500, supra: 1500 }, '34 cases, et les Fondoirs donnent deux fois plus d\'eau. Ouvre les Thermes.', { warm: 12, well: 1 }),
    C('La toundra', 'De la mousse, sur le côté des pierres qui regarde le Cœur.', { glacevive: 1500, flammefroide: 120, deuterium: 8000 }, '52 cases, ateliers de Givre + 25 %', { warm: 18, craft: 0.25 }),
    C('Le dégel', 'Une montagne a lâché son manteau d\'un coup. Dessous il y avait des couleurs.', { glacevive: 3000, flammefroide: 400, fontenoire: 800 }, '80 cases. Ouvre la Colonne à hélium.', { warm: 28, extract: 0.5 }),
    C('Le printemps', 'Le vent a trouvé quelqu\'un à qui parler. Il ne s\'arrête plus.', { helium3: 25000, flammefroide: 1200, soievive: 600, verre: 30000 }, 'Plus rien ne gèle, nulle part. Ateliers et récolteurs + 50 %', { warm: 9999, craft: 0.5, extract: 0.5 }),
  ],
  foudre: [
    C('Une corde au ciel', 'On a lancé un câble vers le haut. Le ciel l\'a gardé.', { eclair: 800, orichalque: 1500, acier: 4000 }, 'Une machine foudroyée repart presque deux fois plus vite', { zap: 0.4 }),
    C('Le tribut', 'L\'orage paie son loyer. En éclairs, forcément.', { eclair: 2500, tonnerre: 500, supra: 1200 }, 'Chaque éclair qui tombe laisse 15 éclairs en bouteille dans tes réserves. Ouvre le Capteur de tempête.', { pay: 15 }),
    C('Les îles se rapprochent', 'On n\'a rien bougé. Un matin, le pont était trop long.', { tonnerre: 1500, voixorage: 120, orichalque: 6000 }, 'Tout le courant de Foudre + 50 %', { gen: 0.5 }),
    C('Le calme au milieu', 'Il y a un silence, au pied de l\'Ancre. Les enfants y vont pour écouter.', { tonnerre: 3000, voixorage: 400, verreciel: 800 }, 'La foudre n\'arrête plus aucune machine. Ouvre l\'Alambic d\'orage.', { zap: 9, craft: 0.25 }),
    C('L\'orage apprivoisé', 'Il tourne toujours. Mais maintenant il tourne autour de quelque chose.', { eclair: 25000, voixorage: 1200, flammefroide: 250, orichalque: 30000 }, 'Chaque éclair en laisse 100. Ateliers et récolteurs + 50 %', { pay: 85, craft: 0.5, extract: 0.5 }),
  ],
  verdance: [
    C('La germination', 'Le sol s\'est ouvert poliment.', { biogel: 800, elixir: 400, fibres: 4000 }, 'L\'Arbre-mère protège des lianes à 14 cases', { vine: 14 }),
    C('La sève monte', 'On l\'entend, l\'oreille contre l\'écorce. Ça ressemble à quelqu\'un qui fredonne en rangeant.', { biogel: 2500, soievive: 500, verre: 5000 }, 'Une machine bien entourée grandit jusqu\'à × 2,5. Ouvre la Ruche-mère.', { grow: 0.5 }),
    C('Les branches', 'La première ombre fait le tour du camp avant midi.', { soievive: 1500, grainedoree: 120, elixir: 3000 }, '30 cases, récolteurs + 50 %', { vine: 16, extract: 0.5 }),
    C('La floraison', 'Il a fleuri dans la nuit. Personne n\'a dormi, à cause de l\'odeur, et personne ne s\'en plaint.', { soievive: 3000, grainedoree: 400, verreciel: 800 }, 'Jusqu\'à × 3,5. Ouvre la Racine profonde.', { grow: 1 }),
    C('La canopée du monde', 'Il n\'y a plus un arbre sur Verdance : il y en a un.', { biogel: 25000, grainedoree: 1200, voixorage: 250, elixir: 12000 }, 'Les lianes n\'étouffent plus rien, nulle part, et tout grandit partout', { vine: 9999, craft: 0.5 }),
  ],
  selve: [
    C('Le cercle', 'On a posé des pierres en rond. Une bête s\'est arrêtée au bord, a reniflé, et s\'est assise.', { seve: 1500, acier: 6000, beton: 5000 }, 'À 12 cases du Sanctuaire, tes machines ne soufflent plus de spores', { quiet: 12 }),
    C('Les lanternes', 'La nuit, on les voit de loin. Les nids aussi, et ils baissent la voix.', { seve: 5000, resinedure: 500, ambre: 300 }, '20 cases, tourelles + 50 %. Ouvre la Ronce amie.', { quiet: 8, gun: 0.5 }),
    C('La trêve', 'Un matin, une Souche est venue, seule. Elle portait un caillou. On ne sait pas quoi en faire, on l\'a gardé.', { resinedure: 1500, lanterneame: 120, ambre: 1000 }, '30 cases, et la colère de la forêt monte deux fois moins vite', { quiet: 10, peace: 0.5 }),
    C('Le jardin gardé', 'À l\'intérieur du cercle, il y a maintenant des fleurs que personne n\'a plantées.', { resinedure: 3000, lanterneame: 400, soievive: 800 }, '44 cases, solidité doublée. Ouvre la Grande saignée.', { quiet: 14, hp: 1 }),
    C('Un seul pays', 'La lisière a disparu. On ne saurait plus dire où finit le camp et où commence la forêt.', { ambre: 8000, lanterneame: 1200, grainedoree: 250, coeurbasalte: 250 }, 'Plus aucune spore. Un nid abattu ne repousse plus. Ateliers et récolteurs + 50 %', { quiet: 9999, still: 1, craft: 0.5, extract: 0.5 }),
  ],
};
export const MAX_CH = 5;
/** Somme d'un effet des chapitres achevés. */
export function chapterFx(w: WorldId, lv: number): Partial<Record<LFx, number>> { const o: Partial<Record<LFx, number>> = {}; for (const c of CHAPTERS[w].slice(0, lv)) for (const [k, v] of Object.entries(c.fx)) o[k as LFx] = (o[k as LFx] || 0) + v; return o; }
