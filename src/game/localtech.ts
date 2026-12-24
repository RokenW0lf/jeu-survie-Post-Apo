/**
 * Le savoir de chaque monde : ce qu'on sait faire sur Terre ne sert à rien là-bas. Chaque monde a ses bâtiments à lui, et son
 * propre arbre de découvertes, payé avec ce qu'il a dans SES réserves. Ce que le clan emporte partout (carrefours, poteaux,
 * pas de tir…) est dans `COMMON` ; ce qu'il sait bâtir en arrivant est dans `BASE`.
 */
import { BUILDINGS, BuildingId, Cost, TechId } from './data';
import type { WorldId } from './worlds';
/** Effets des découvertes locales (elles s'ajoutent). */
export type LFx = 'extract' | 'craft' | 'path' | 'aura' | 'house' | 'build' | 'zap' | 'fuel' | 'gun' | 'range' | 'hp' | 'unit' | 'spore' | 'chef'
  | 'cool' | 'dock' | 'calm' | 'all' | 'heat' | 'gen' | 'well' | 'warm' | 'pay' | 'vine' | 'grow' | 'quiet' | 'peace' | 'still'; // (grands ouvrages)
export interface LTech { id: string; w: WorldId; name: string; desc: string; col: number; req: string[]; cost: Cost; opens?: BuildingId[]; fx?: Partial<Record<LFx, number>>; icon?: string; lv?: number }
export const COMMON: BuildingId[] = ['plateforme', 'carrefour', 'croisement', 'trieur', 'tropplein', 'porte', 'pont', 'pontpierre', 'souterrain', 'souterrain2', 'reserve', 'canal', 'tuyauacier', 'tuyaunano', 'conduiteforcee', 'chateaueau2', 'brumisateur', 'poteau', 'pylone', 'relaistesla', 'batterie', 'batterie2',
  'lampadaire', 'pasdetir', 'coffreoffre', 'coffredemande', 'ruche', 'ruche2', 'antenne', 'soute', 'silomonde', 'foreuse'];
export const BASE: Record<WorldId, BuildingId[]> = {
  orbite: ['glissiere', 'voilure', 'condenseur', 'gardien', 'laboorb', 'couronne'],
  cendre: ['chaine', 'magma', 'condenseur', 'bouclier', 'refroidisseur'],
  givre: ['piste', 'voilure', 'foyerg', 'fondoir', 'coeurchaud'],
  foudre: ['filporteur', 'paratonnerre', 'condenseur', 'ancre'],
  verdance: ['liane', 'arbrepile', 'voilure', 'jardinerie', 'gouttiere', 'mainverte', 'arbremere'],
  selve: ['convoi', 'tournesol', 'racinepompe', 'muracier', 'sentinelle', 'reparateur', 'sanctuaire'],
};
const N = (w: WorldId, id: string, col: number, name: string, desc: string, req: string[], cost: Cost, opens?: BuildingId[], fx?: LTech['fx'], icon?: string, lv?: number): LTech => ({ id, w, col, name, desc, req, cost, opens, fx, icon, lv });
export const LTECHS: LTech[] = [
  // la Station : des satellites, des cristaux, du froid
  N('orbite', 'o_habitat', 0, 'Vivre sans haut ni bas', 'Dormir sanglé, manger ce qui flotte.', [], { donnee: 60, alu: 300 }, ['module', 'aeroponie']),
  N('orbite', 'o_froid', 0, 'Où va la chaleur', 'Nulle part, justement. Il faut l\'y pousser.', [], { donnee: 100 }, ['radiateur', 'forgeorb']),
  N('orbite', 'o_grappin', 1, 'Attraper au vol', 'Les cailloux passent à trois kilomètres par seconde. C\'est une question de poignet.', ['o_froid'], { donnee: 200, alliagez: 60 }, ['grappin']),
  N('orbite', 'o_sat1', 1, 'Les premiers satellites', 'Un pour le temps qu\'il fait, un pour se parler.', ['o_froid'], { donnee: 250, alliagez: 80 }, ['satmeteo', 'satcom']),
  N('orbite', 'o_cristal', 1, 'Le cristal sans défaut', 'La pesanteur abîme tout. Sans elle…', ['o_froid'], { donnee: 200, alliagez: 100 }, ['fourorb']),
  N('orbite', 'o_ailes', 2, 'Des ailes contre la chaleur', 'Un radiateur qui vaut deux radiateurs, et qui porte deux fois plus loin.', ['o_cristal'], { cristalpur: 80, donnee: 400 }, ['radiateur2']),
  N('orbite', 'o_miroir', 2, 'Renvoyer le soleil', 'La Terre dort. On pourrait lui en garder un peu.', ['o_sat1'], { alliagez: 300, donnee: 500 }, ['miroirorb', 'voilemere']),
  N('orbite', 'o_sat2', 2, 'Voir et guider', 'Savoir où est chacun, et ce qu\'il y a derrière la colline.', ['o_sat1', 'o_cristal'], { cristalpur: 150, donnee: 600 }, ['satgps', 'oeilorb']),
  N('orbite', 'o_salle', 2, 'La poussière n\'existe pas', 'Pas ici, en tout cas.', ['o_grappin', 'o_cristal'], { cristalpur: 200, donnee: 600 }, ['salleorb']),
  N('orbite', 'o_roue', 3, 'La Grande roue', 'Tourner assez vite pour que la soupe reste dans l\'assiette.', ['o_habitat', 'o_miroir'], { alliagez: 800, donnee: 1000 }, ['anneau', 'hublot']),
  N('orbite', 'o_exca', 3, 'Mordre l\'astéroïde', 'Trois têtes au lieu d\'une.', ['o_salle'], { cristalpur: 400, alliagez: 800 }, ['excavatrice']),
  N('orbite', 'o_ballet', 4, 'Le ballet', 'Tout le monde connaît son pas : ateliers et foreuses de la Station + 50 %.', ['o_roue', 'o_exca'], { donnee: 4000, cristalpur: 1000 }, undefined, { craft: 0.5, extract: 0.5 }, '🩰'),
  // Cendre : le feu fait le travail
  N('cendre', 'c_abri', 0, 'La pierre tiède', 'Creuser là où l\'on peut poser la main.', [], { iridium: 60 }, ['abri', 'champignons']),
  N('cendre', 'c_coulee', 0, 'La lave travaille pour nous', 'Pourquoi allumer un feu ?', [], { iridium: 100 }, ['hautlave']),
  N('cendre', 'c_verre', 1, 'Souffler la lave', 'Du sable, une flamme de la taille d\'un lac.', ['c_coulee'], { iridium: 200, acier: 1000 }, ['verrelave']),
  N('cendre', 'c_trempe', 1, 'La trempe', 'Un métal qui a connu Cendre ne craint plus rien : ateliers de Cendre + 25 %.', ['c_coulee'], { iridium: 250 }, undefined, { craft: 0.25 }, '⚒'),
  N('cendre', 'c_ombrelle', 1, 'De plus grandes ombrelles', 'Boucliers et Dômes portent 2 cases plus loin.', ['c_abri'], { iridium: 250 }, undefined, { aura: 2 }, '☂'),
  N('cendre', 'c_noire', 2, 'Le noir absolu', 'L\'obsidienne est du carbone qui s\'ignore. On insiste.', ['c_verre'], { iridium: 400, obsidienne: 60 }, ['pressenoire']),
  N('cendre', 'c_exca', 2, 'Trois têtes dans la braise', 'L\'Excavatrice, en habit de feu.', ['c_trempe'], { iridium: 600 }, ['excavatrice']),
  N('cendre', 'c_dome', 2, 'Le Dôme', 'Une ombrelle pour tout un quartier.', ['c_ombrelle'], { iridium: 600, verre: 1000 }, ['dome', 'statuelave']),
  N('cendre', 'c_coeur', 3, 'Le cœur de magma', 'Descendre plus bas. Encore plus bas.', ['c_dome', 'c_noire'], { iridium: 1200, nanotube: 500 }, ['coeurmagma']),
  N('cendre', 'c_cite', 3, 'La ville sous la cloche', 'Un ciel rouge, vu de l\'intérieur.', ['c_dome'], { iridium: 1500, verre: 2000 }, ['citadelle']),
  N('cendre', 'c_forge', 4, 'La planète est une forge', 'Et nous, on tient le marteau : foreuses et ateliers de Cendre + 50 %.', ['c_coeur', 'c_exca'], { iridium: 5000 }, undefined, { craft: 0.5, extract: 0.5 }, '🌋'),
  // Givre : le froid est gratuit
  N('givre', 'g_igloo', 0, 'Deux peaux valent mieux qu\'une', 'Et entre les deux, de l\'air.', [], { helium3: 60 }, ['igloo', 'serreaurore']),
  N('givre', 'g_deut', 0, 'Trier les gouttes', 'Une goutte sur six mille est lourde. On a le temps.', [], { helium3: 80, deuterium: 60 }, ['distilgel']),
  N('givre', 'g_laine', 1, 'La laine de roche', 'Les Foyers brûlent deux fois moins.', ['g_igloo'], { helium3: 200 }, undefined, { fuel: 0.5 }, '🧶'),
  N('givre', 'g_vent', 1, 'Écouter le vent', 'Il a beaucoup à dire, et il le dit fort.', ['g_igloo'], { helium3: 180 }, ['eoliennegel']),
  N('givre', 'g_supra', 1, 'Le froid gratuit', 'Sur Terre, on paie cher pour avoir ce temps-là.', ['g_deut'], { helium3: 250, deuterium: 300 }, ['cryousine']),
  N('givre', 'g_ergol', 2, 'Brasser l\'ergol', 'Faire le plein avant de rentrer.', ['g_deut'], { helium3: 400, deuterium: 600 }, ['brasserie']),
  N('givre', 'g_braises', 2, 'Des braises qui portent', 'Foyers et Petits soleils chauffent 2 cases plus loin.', ['g_laine'], { helium3: 400 }, undefined, { aura: 2 }, '🔥'),
  N('givre', 'g_exca', 2, 'Trois têtes dans la glace', 'L\'Excavatrice, avec des moufles.', ['g_supra'], { helium3: 600 }, ['excavatrice']),
  N('givre', 'g_soleil', 3, 'Un soleil en laisse', 'Petit. Mais un vrai.', ['g_braises', 'g_supra'], { helium3: 1200, supra: 400 }, ['soleilglace']),
  N('givre', 'g_pile', 3, 'La fusion froide', 'Elle marche. Personne ne veut savoir pourquoi.', ['g_vent', 'g_ergol'], { helium3: 1500, supra: 400 }, ['pilehe3']),
  N('givre', 'g_palais', 3, 'Le Palais de glace', 'On ne chauffe pas, on décore.', ['g_vent'], { helium3: 1200, verre: 1500 }, ['palaisglace', 'sculpturegel']),
  N('givre', 'g_silence', 4, 'Le grand silence', 'Rien ne vibre, rien ne casse : foreuses et ateliers de Givre + 50 %.', ['g_soleil', 'g_exca'], { helium3: 5000 }, undefined, { craft: 0.5, extract: 0.5 }, '❄'),
  // Foudre : tout est courant
  N('foudre', 'f_cage', 0, 'La cage', 'La foudre fait le tour. Elle a toujours fait le tour.', [], { eclair: 60 }, ['cagemaison', 'jardinnuages']),
  N('foudre', 'f_arc', 0, 'Lancer d\'île en île', 'Viser. Tirer. Attraper.', [], { eclair: 80 }, ['arcporteur']),
  N('foudre', 'f_terre', 1, 'La mise à la terre', 'Ce que la foudre arrête repart trois fois plus vite.', ['f_cage'], { eclair: 200 }, undefined, { zap: 0.67 }, '⏚'),
  N('foudre', 'f_alu', 1, 'L\'éclair et le lingot', 'Un tas de terre rouge, un grand bruit, du métal.', ['f_arc'], { eclair: 200, orichalque: 200 }, ['electrolyseur']),
  N('foudre', 'f_cerf', 1, 'Le cerf-volant', 'Un enfant y avait pensé avant nous.', ['f_cage'], { eclair: 250, orichalque: 200 }, ['cerfvolant']),
  N('foudre', 'f_rods', 2, 'Des mâts plus hauts', 'Paratonnerres et Mâts protègent 2 cases plus loin.', ['f_terre'], { eclair: 400 }, undefined, { aura: 2 }, '📡'),
  N('foudre', 'f_jarre', 2, 'L\'éclair en pot', 'On ouvre, on attend, on referme.', ['f_alu', 'f_cerf'], { eclair: 600, orichalque: 600 }, ['jarre']),
  N('foudre', 'f_exca', 2, 'Trois têtes sous l\'orage', 'L\'Excavatrice, avec des bottes en caoutchouc.', ['f_alu'], { eclair: 600 }, ['excavatrice']),
  N('foudre', 'f_mat', 3, 'Le Grand mât', 'Que le ciel vienne. On l\'attend.', ['f_rods', 'f_cerf'], { eclair: 1500, orichalque: 1000 }, ['grandmat', 'lanterneorage']),
  N('foudre', 'f_cerveau', 3, 'Quelque chose réfléchit', 'On n\'est pas sûrs de quoi.', ['f_jarre'], { eclair: 1500, silicium: 600 }, ['cerveau']),
  N('foudre', 'f_ile', 3, 'Habiter un rocher', 'Le loyer est bas, la vue est haute.', ['f_terre'], { eclair: 1200, orichalque: 1500 }, ['ilevolante']),
  N('foudre', 'f_tempete', 4, 'Danser avec l\'orage', 'Il tape en rythme, il suffit de suivre : foreuses et ateliers de Foudre + 50 %.', ['f_mat', 'f_cerveau'], { eclair: 5000 }, undefined, { craft: 0.5, extract: 0.5 }, '⚡'),
  // Verdance : tout est vivant
  N('verdance', 'v_nid', 0, 'Emménager dans un arbre', 'Demander d\'abord.', [], { biogel: 40 }, ['maisonarbre', 'verger']),
  N('verdance', 'v_seve', 0, 'Presser doucement', 'Trop fort, elle se vexe.', [], { biogel: 80, baies: 200 }, ['pressoir']),
  N('verdance', 'v_soie', 1, 'Les Tisserandes', 'Elles travaillent la nuit. On ne les dérange pas.', ['v_seve'], { biogel: 200, fibres: 400 }, ['tisserande']),
  N('verdance', 'v_chant', 1, 'Le chant qui porte', 'Les Jardineries se font entendre 2 cases plus loin.', ['v_nid'], { biogel: 200 }, undefined, { aura: 2 }, '🎵'),
  N('verdance', 'v_engrais', 1, 'Le bon terreau', 'Récolteurs de Verdance + 25 %.', ['v_nid'], { biogel: 250 }, undefined, { extract: 0.25 }, '🌱'),
  N('verdance', 'v_matrice', 2, 'Le vivant fait du vivant', 'Il n\'a jamais fait que ça.', ['v_seve', 'v_engrais'], { biogel: 500, elixir: 200 }, ['matrice']),
  N('verdance', 'v_exca', 2, 'Trois têtes, une révérence', 'L\'Excavatrice, qui s\'excuse avant de creuser.', ['v_engrais'], { biogel: 600 }, ['excavatrice']),
  N('verdance', 'v_grande', 3, 'La Grande Jardinerie', 'Un orchestre entier.', ['v_chant'], { biogel: 1000, elixir: 400 }, ['grandejardin', 'fleurgeante']),
  N('verdance', 'v_foret', 3, 'Une seule racine', 'Douze arbres, et ils partagent tout.', ['v_matrice'], { biogel: 1200, elixir: 400 }, ['foretpile']),
  N('verdance', 'v_canopee', 3, 'La Cité-canopée', 'La ville pousse. On la suit.', ['v_soie', 'v_matrice'], { biogel: 1500, elixir: 500 }, ['canopee']),
  N('verdance', 'v_symbiose', 4, 'La symbiose', 'On ne sait plus qui abrite qui : récolteurs et ateliers de Verdance + 50 %.', ['v_grande', 'v_foret'], { biogel: 5000 }, undefined, { craft: 0.5, extract: 0.5 }, '🌿'),
  // Selve : tenir, puis avancer
  N('selve', 's_fortin', 0, 'Dormir derrière un mur', 'On dort mieux.', [], { seve: 60, acier: 200 }, ['fortin', 'potager']),
  N('selve', 's_feu', 0, 'Ce qui brûle bien', 'La forêt en est pleine.', [], { seve: 120 }, ['crachefeu']),
  N('selve', 's_obus', 0, 'La première armurerie', 'De l\'acier autour, de la sève dedans.', [], { seve: 150, acier: 400 }, ['armurerie']),
  N('selve', 's_filtre', 1, 'Respirer moins fort', 'Ce qu\'elle ne sent pas ne l\'énerve pas.', ['s_fortin'], { seve: 300 }, ['filtre', 'bruleseve']),
  N('selve', 's_tir1', 1, 'Viser entre les épines', 'Tourelles : dégâts + 30 %.', ['s_obus'], { seve: 300, obus: 200 }, undefined, { gun: 0.3 }, '🎯'),
  N('selve', 's_ambre', 1, 'L\'ambre', 'De la sève qui a pris son temps.', ['s_feu'], { seve: 500 }, ['ambrerie']),
  N('selve', 's_frelons', 1, 'Nos nids à nous', 'Six frelons d\'acier par base. Ils adorent leur travail.', ['s_obus'], { seve: 500, obus: 300 }, ['frelonniere']),
  N('selve', 's_mur', 2, 'Mordre l\'ambre', 'Les murs d\'ambre, et des bâtiments deux fois plus solides.', ['s_ambre'], { ambre: 80, seve: 600 }, ['murambre'], { hp: 1 }),
  N('selve', 's_rayon', 2, 'La lumière qui coupe', 'Pas de munitions, pas de pitié.', ['s_tir1', 's_filtre'], { ambre: 80, cristalpur: 40 }, ['rayonneur']),
  N('selve', 's_mortier', 2, 'Frapper loin', 'Un nid qu\'on ne voit pas est un nid qui se croit à l\'abri.', ['s_tir1', 's_ambre'], { ambre: 150, obus: 800 }, ['mortier']),
  N('selve', 's_exca', 2, 'Trois têtes, douze griffes', 'La forêt trouve l\'Excavatrice très bruyante.', ['s_ambre'], { ambre: 200 }, ['excavatrice']),
  N('selve', 's_essaim', 2, 'L\'essaim', 'Quatre frelons de plus par base, et deux fois plus coriaces.', ['s_frelons', 's_ambre'], { ambre: 200, obus: 600 }, undefined, { unit: 1 }, '🐝'),
  N('selve', 's_chef', 2, 'Le chef en première ligne', 'Les canons de ton vaisseau frappent trois fois plus fort.', ['s_frelons'], { ambre: 120, obus: 500 }, undefined, { chef: 2 }, '🚀'),
  N('selve', 's_arc', 3, 'L\'arc en cage', 'Un éclair, six bêtes.', ['s_rayon'], { ambre: 400, eclair: 200 }, ['arcforet']),
  N('selve', 's_tir2', 3, 'Le tir qui trouve', 'Tourelles : dégâts + 60 %, portée + 2 cases.', ['s_rayon', 's_mortier'], { ambre: 500, obus: 2000 }, undefined, { gun: 0.6, range: 2 }, '🎯'),
  N('selve', 's_balise', 3, 'La lumière de l\'aube', 'Ce qui a été repris reste repris.', ['s_mortier'], { ambre: 400, holo: 40 }, ['balise', 'trophee']),
  N('selve', 's_bastion', 3, 'La ville en étoile', 'Vivre ici, pour de bon.', ['s_mur'], { ambre: 600, beton: 4000 }, ['bastion']),
  N('selve', 's_souffle', 3, 'L\'usine qui respire', 'Tes machines soufflent moitié moins de spores.', ['s_filtre', 's_mur'], { ambre: 500, elixir: 400 }, undefined, { spore: 0.5 }, '🍃'),
  N('selve', 's_dard', 4, 'Le dard', 'Tourelles, frelons et vaisseau : dégâts doublés. La mère des nids le sait déjà.', ['s_arc', 's_tir2', 's_essaim'], { ambre: 2500, obus: 6000 }, undefined, { gun: 1, unit: 1, chef: 2 }, '⚔'),
  // les chaînes propres à chaque monde (3.3) : le dernier nombre est le chapitre du grand ouvrage qu'il faut avoir achevé
  N('orbite', 'o_eau', 1, 'La pluie des autres', 'L\'air qu\'on expire vaut de l\'or, ici.', ['o_habitat'], { donnee: 300, alliagez: 60 }, ['condenseur2']),
  N('orbite', 'o_verre', 2, 'Une bulle parfaite', 'Souffler, sans rien pour la faire tomber.', ['o_cristal'], { cristalpur: 120, donnee: 400 }, ['soufflerie']),
  N('orbite', 'o_gyro', 3, 'Ce qui tourne', 'Une toupie qui ne s\'arrête pas.', ['o_verre', 'o_grappin'], { verreciel: 120, donnee: 1000 }, ['ateliergyro']),
  N('orbite', 'o_jardin', 4, 'Marcher au plafond', 'Il fallait que la Couronne tourne. Maintenant on peut semer.', ['o_verre'], { verreciel: 300, donnee: 1500 }, ['jardintournant'], undefined, undefined, 2),
  N('orbite', 'o_avaleur', 5, 'La grande bouche', 'Pourquoi forer, quand on peut mâcher ?', ['o_gyro', 'o_exca'], { gyro: 60, donnee: 5000 }, ['avaleur'], undefined, undefined, 4),
  N('cendre', 'c_eau', 1, 'Boire l\'air', 'Il n\'y en a pas beaucoup. On en prend beaucoup.', ['c_abri'], { iridium: 220, acier: 800 }, ['condenseur2']),
  N('cendre', 'c_fonte', 2, 'La fonte noire', 'L\'acier, le volcan, et un secret entre les deux.', ['c_trempe', 'c_verre'], { iridium: 400, obsidienne: 60 }, ['fournoir']),
  N('cendre', 'c_basalte', 3, 'Un cœur qui bat', 'Posé sur l\'établi, il chauffe la pièce.', ['c_fonte'], { fontenoire: 120, iridium: 1200 }, ['coulecoeur']),
  N('cendre', 'c_vigne', 4, 'La vigne', 'Le trou dans le ciel a suffi.', ['c_fonte'], { fontenoire: 300, iridium: 1500 }, ['vigne'], undefined, undefined, 2),
  N('cendre', 'c_planete', 5, 'Le grand marteau', 'La planète forge. On tient la pince.', ['c_basalte', 'c_coeur'], { coeurbasalte: 60, iridium: 6000 }, ['forgeplanete'], undefined, undefined, 4),
  N('givre', 'g_eau', 1, 'La banquise en marche', 'On la pousse, elle fond, elle nourrit.', ['g_igloo'], { helium3: 220, supra: 60 }, ['fondoir2']),
  N('givre', 'g_vive', 2, 'La glace vive', 'Elle ne fond pas. Elle a décidé.', ['g_supra'], { helium3: 400, deuterium: 600 }, ['sculpteur']),
  N('givre', 'g_flamme', 3, 'La flamme froide', 'Une bougie qu\'on peut tenir par le feu.', ['g_vive'], { glacevive: 120, helium3: 1200 }, ['lampefroide']),
  N('givre', 'g_thermes', 4, 'Les thermes', 'Le ruisseau est arrivé jusqu\'au village.', ['g_vive'], { glacevive: 300, helium3: 1500 }, ['thermes'], undefined, undefined, 2),
  N('givre', 'g_colonne', 5, 'L\'air du dégel', 'L\'hélium sort tout seul de la glace qui fond. Il suffit d\'être là.', ['g_flamme', 'g_pile'], { flammefroide: 60, helium3: 6000 }, ['extracteurhe'], undefined, undefined, 4),
  N('foudre', 'f_eau', 1, 'Tordre les nuages', 'Comme un linge.', ['f_cage'], { eclair: 200, orichalque: 200 }, ['condenseur2']),
  N('foudre', 'f_tonnerre', 2, 'Le tonnerre en barre', 'Le bruit, une fois refroidi, est un métal.', ['f_alu'], { eclair: 500, alu: 2000 }, ['enclume']),
  N('foudre', 'f_voix', 3, 'La voix', 'Elle dit un mot, toujours le même. On ne sait pas lequel.', ['f_tonnerre'], { tonnerre: 120, eclair: 1200 }, ['orgue']),
  N('foudre', 'f_capteur', 4, 'Le Capteur', 'L\'orage paie, autant lui tendre un grand chapeau.', ['f_tonnerre'], { tonnerre: 300, orichalque: 3000 }, ['capteur'], undefined, undefined, 2),
  N('foudre', 'f_alambic', 5, 'Distiller le ciel', 'Première goutte : du bleu. Deuxième goutte : de l\'orichalque.', ['f_voix', 'f_mat'], { voixorage: 60, eclair: 6000 }, ['alambicorage'], undefined, undefined, 4),
  N('verdance', 'v_eau', 1, 'Le calice', 'Une fleur qui n\'oublie jamais la pluie.', ['v_nid'], { biogel: 200, elixir: 60 }, ['gouttiere2']),
  N('verdance', 'v_vive', 2, 'La soie vive', 'Elle se raccommode toute seule. Elle préfère qu\'on ne regarde pas.', ['v_soie'], { biogel: 400, fibres: 2000 }, ['metiervivant']),
  N('verdance', 'v_doree', 3, 'La graine dorée', 'Il y en a eu une, il y a longtemps. On a gardé la coquille.', ['v_vive'], { soievive: 120, elixir: 600 }, ['nidgraine']),
  N('verdance', 'v_ruche', 4, 'La Ruche-mère', 'Elles sont venues quand la sève est montée.', ['v_vive'], { soievive: 300, biogel: 1500 }, ['ruchevivante'], undefined, undefined, 2),
  N('verdance', 'v_racine', 5, 'La racine profonde', 'L\'Arbre a goûté le fer, et il a trouvé ça bon.', ['v_doree', 'v_foret'], { grainedoree: 60, biogel: 6000 }, ['racineprofonde'], undefined, undefined, 4),
  N('selve', 's_eau', 1, 'L\'eau du marais', 'Verte à l\'entrée, claire à la sortie.', ['s_fortin'], { seve: 300, acier: 800 }, ['racinepompe2']),
  N('selve', 's_resine', 2, 'La résine dure', 'La sève, l\'acier, et du soleil par-dessus.', ['s_ambre'], { seve: 1200, ambre: 40 }, ['sechoir']),
  N('selve', 's_lanterne', 3, 'Les lanternes d\'âme', 'Elles n\'éclairent pas grand-chose. Elles calment.', ['s_resine'], { resinedure: 120, ambre: 300 }, ['verriereame']),
  N('selve', 's_amie', 4, 'La ronce amie', 'Elle est venue s\'enrouler au pied du mur. Du bon côté.', ['s_resine', 's_tir1'], { resinedure: 300, ambre: 600 }, ['ronceamie'], undefined, undefined, 2),
  N('selve', 's_saignee', 5, 'La forêt qui donne', 'On ne prend plus. On tend un seau.', ['s_lanterne', 's_exca'], { lanterneame: 60, ambre: 2000 }, ['seveuse'], undefined, undefined, 4),
];
export const LT: Record<string, LTech> = Object.fromEntries(LTECHS.map(t => [t.id, t]));
export const treeOf = (w: WorldId) => LTECHS.filter(t => t.w === w);
const OPENS = new Map<string, LTech>(); for (const t of LTECHS) for (const b of t.opens || []) OPENS.set(`${t.w}:${b}`, t);
/** La découverte locale qui donne ce bâtiment (absente : on le sait en arrivant, ou il n'est pas de ce monde). */
export const nodeFor = (w: WorldId, b: BuildingId) => OPENS.get(`${w}:${b}`);
const CAT = Object.fromEntries(Object.entries(BASE).map(([w, l]) => [w, new Set<BuildingId>([...COMMON, ...l, ...treeOf(w as WorldId).flatMap(t => t.opens || [])])])) as Record<WorldId, Set<BuildingId>>;
/** Ce bâtiment est-il de ce monde ? */
export const inWorld = (w: WorldId, b: BuildingId) => CAT[w].has(b);
export const catalog = (w: WorldId) => CAT[w];
/** Ce que cette découverte demande de savoir sur Terre (les bâtiments qu'elle ouvre ont parfois leur propre rang). */
export const earthReq = (t: LTech): TechId[] => [...new Set((t.opens || []).map(b => BUILDINGS[b].tech).filter((x): x is TechId => !!x))];
/** Une partie d'avant la 3.1 : ce qui est déjà bâti là-bas reste su (avec ce qui y mène). */
export function grandfather(w: WorldId, built: Iterable<BuildingId>): string[] { const out = new Set<string>(), add = (t: LTech) => { if (out.has(t.id)) return; out.add(t.id); t.req.forEach(r => add(LT[r])); }; for (const b of built) { const t = nodeFor(w, b); if (t) add(t); } return [...out]; }
