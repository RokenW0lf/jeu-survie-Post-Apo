# Feuille de route — Forge des Âges

Version en ligne : **1.1.1 — Montagnes en terrasses**

## 1. Cœur du jeu (prototype)
- [x] Carte procédurale (graine) : sol, eau, arbres, rochers, silex, baies, hautes herbes, glaise ; ressources de départ près du camp
- [x] Récolte à la main en touchant les ressources (+1, son, rebond)
- [x] Extracteurs posés à côté des ressources (plus il y en a autour, plus ils produisent)
- [x] Sentiers tracés au doigt : les objets circulent et arrivent au camp
- [x] Ateliers à recette (2 entrées possibles), tampons d'entrée, sortie orientable
- [x] ~~Améliorations par niveaux~~ remplacées (0.7) par des machines plus performantes posées par-dessus les anciennes ; démolition qui rend tout
- [x] Grand projet « Le Feu sacré » en 4 étapes (livraisons, chantier du Cercle de pierres rempli par sentiers, offrandes), visible sur la carte
- [x] Production hors ligne (12 h rattrapées) avec bilan au retour
- [x] Sauvegarde locale, export / import, sons synthétisés, guide pas à pas
- [x] Carrefour (répartit à tour de rôle), fusions par le côté, Réserve tampon
- [x] Croisement (deux flux se croisent sans se mélanger), Passerelle (passe par-dessus, jusqu'à 4 cases), Trieur (une ressource tout droit, le reste sur les côtés)
- [x] Sortie du camp : sortir une ressource choisie des réserves pour alimenter les ateliers
- [ ] Passerelles plus longues / souterrains (âges suivants), sortie du camp plus rapide
- [x] Panneau Production (par minute), pastilles sur les bâtiments à l'arrêt (sortie pleine / il manque quelque chose)
- [ ] Annuler la dernière action, copier-coller de groupes de bâtiments

## 1 bis. Ce qu'on reprend des grands jeux du genre (0.2)
- [x] Gisements au sol, sur lesquels on construit (Mindustry, Shapez) ; richesse 1 à 3 visible
- [x] Grande clairière autour du camp ; ressources en taches, de plus en plus loin et riches (Factorio, Shapez)
- [x] Arbres abattus en construisant dessus (le bois est rendu) : plus de chemin bloqué
- [x] Sentiers animés avec virages automatiques, objets qui suivent les courbes
- [x] Améliorations du clan sans fin (Shapez) : sentiers, récolte, ateliers
- [x] Sol texturé (brins, touffes, massifs de fleurs, nappes de teintes), rivages organiques, écume, plusieurs essences d'arbres, poussière de production, grille en mode construction
- [x] Dérivations / fusions de sentiers
- [x] Machines animées, sons d'ambiance
- [x] Statistiques de production

## 1 ter. Direction artistique (0.3)
- [x] Jeu en pixel art fin et chaleureux (esprit Forager / Stardew), bâtiments détaillés animés au travail
- [x] Améliorations visibles : socle (niv. 2), totem (niv. 3) ; camp agrandi, foyer animé
- [x] Interface nette façon Shapez / Mindustry (panneaux sombres, accent ambré, barres fines)
- [x] Logo de l'appli et écran de chargement
- [x] Lancement rapide : sol peint en tâche de fond (Worker), plus de rechargement en pleine partie
- [ ] Icônes de ressources redessinées dans le même style que les bâtiments
- [x] Petits personnages du clan : villageois au camp, bâtisseurs, éclaireurs
- [x] Sons d'ambiance (vent, feu, oiseaux)

## 1 quater. Construire, savoir, explorer (0.4 → 0.6)
- [x] Bâtisseurs : chaque construction, amélioration ou démolition est un chantier ; ils partent du camp, marchent et travaillent (2 au départ)
- [x] On ne construit plus sur les arbres : on les abat en mode Démolir (bois rendu)
- [x] Menu de construction par catégories (Récolte, Transport, Ateliers, Clan) avec fiche du bâtiment
- [x] Démolition par zone avec validation (Démolir / Garder / Annuler), pose en ligne au doigt, déplacement à deux doigts
- [x] Mode Tourner : on touche les bâtiments pour les faire pivoter
- [x] Réserves du camp limitées, agrandies par des greniers (0.7)
- [x] Arbre du savoir (une découverte à la fois, temps réel, avance hors ligne) — réorganisé en rangs en 0.7
- [x] Brouillard et 6 lieux des anciens à découvrir (bonus permanents ou trésor) — découverts par le chef depuis la 0.7
- [x] Optimisation : sol gardé sur l'appareil (IndexedDB), arbres affichés seulement près de la caméra, Phaser allégé (−40 %), pas de flou d'interface, mise à jour des textures seulement quand elles changent
- [ ] Copier-coller de groupes de bâtiments, annuler la dernière action
- [ ] Choisir ce que filtre un carrefour (tri par ressource)

## 1 quinquies. Machines, schémas, chef (0.7)
- [x] Plus d'améliorations par niveau ni de bonus globaux : des machines plus performantes (Sentier battu, Chemin de rondins, Camp de bûcherons, Grande carrière, Grand abri, Atelier du maître tailleur, Grand grenier) qui remplacent l'ancienne sur place, sans arrêt de production
- [x] Greniers collés au camp (ou en chaîne) : plus de place dans les réserves, et ils reçoivent les sentiers comme le camp
- [x] Savoir en 5 rangs ouverts par les étapes du grand projet, avec prérequis ; chaque découverte débloque une machine ou un bâtisseur
- [x] Schéma : on dessine, puis « ▶ Construire » ; toucher un élément du schéma l'enlève, Tourner agit aussi sur le schéma
- [x] Le chef du clan suit la caméra et découvre la carte (à pied, lent à la préhistoire) ; éclaireurs et outil Explorer supprimés
- [x] Chef à cheval à l'âge du bronze ; [ ] véhicules des âges suivants
- [x] Garder le schéma en cours dans la sauvegarde

## 1 sexies. Le monde et le camp (0.9)
- [x] Montagnes infranchissables : murs de la vallée (rayon 84) et chaînes intérieures ; rivières en gorges
- [x] Le chef ne traverse ni la montagne ni l'eau profonde, passe l'eau peu profonde à gué (lentement), longe les obstacles, le dit quand il bute
- [x] Les lieux des anciens sont toujours atteignables à pied
- [x] Camp en niveaux (Campement → Hameau → Village) avec prérequis (étape, savoir, ressources) : territoire 36 → 56 → 80 cases, réserves, bâtisseur ; frontière visible
- [x] Savoir façon Mindustry : arbre de cases-icônes depuis le camp, glisser/zoomer, fiche avec prérequis et bouton Rechercher, « ? » pour les rangs pas encore ouverts
- [ ] Âges suivants : le col à franchir (grand projet du bronze), monde plus grand généré par morceaux avec de nouveaux biomes (forêt dense, marais, steppe, désert, toundra…) au-delà des montagnes
- [ ] Véhicule du chef à chaque âge (radeau pour l'eau profonde, cheval, vélo…)

## 1 septies. Savoir et chef (1.1)
- [x] Savoir sans temps d'attente : chaque découverte se paie en ressources (coûts bien plus élevés), apportées en plusieurs fois ; la découverte choisie reçoit le surplus que le camp ne peut plus garder (même hors ligne)
- [x] Branche « Chef » : Pas sûrs, Regard perçant, Radeau (eau profonde), Marcheur infatigable, Dompter le cheval, Pirogue, Regard du cavalier ; Voile, Ballon, Avion, Vaisseau visibles en « ? » pour les âges à venir
- [x] Montagnes redessinées (1.1.1) : vues du dessus en terrasses (paliers clairs, hautes falaises dégradées et fissurées, ombre portée), neige sur les plus hauts paliers ; plus de pics dessinés de profil
- [ ] Équilibrage des coûts du savoir à affiner avec de vraies parties

## 1 octies. Le village et les ruines (1.2)
- [x] Population : les bâtisseurs deviennent des villageois. Max = logements (camp, huttes, maisons longues, maisons de maître), naissances payées en baies, consommation de baies, famine longue = perte de villageois (jamais le chef, jamais sous 1).
- [x] Techs du clan : familles (naissances), maisons longues, ration (−30 % de nourriture), maisons de maître ; « plus de bâtisseurs » retiré.
- [x] Portée des bâtisseurs : ils ne vont pas plus loin que 30 cases de chez eux (camp ou hutte/maison). Une hutte bâtie au loin sert d'avant-poste. Techs : chantiers (+30 %, +40 % de vitesse de construction), chariots (+25 cases, marche +50 %).
- [x] Lieux = ruines de civilisations perdues (3 × 3 cases) à restaurer en y amenant des ressources ; le bonus ne vient qu'une fois restaurée.
- [x] Chef : vrai chemin (A*) autour de l'eau et des montagnes ; on peut construire partout où il voit, et il aide sur les chantiers en vue.
- [x] Bâtiments sur plusieurs cases (huttes 2 × 2, maisons et ruines 3 × 3).
- [x] Réserves repliées derrière un bouton 📦 (pastille rouge si une ressource est pleine) ; coûts affichés « dispo/demandé », et stock du camp à côté de chaque matière des recettes (1.2.1).
- [x] Grands chantiers déplaçables (découverte « Rondins et leviers », Clan rang 2) : ce qui a été livré reste acquis (1.2.2).
- [ ] Carte plus large : aujourd'hui 192 × 192 avec une vallée ronde. Idée : chaque âge ouvre un col dans la muraille de montagnes vers de nouvelles régions (autres biomes, nouveaux gisements). Le monde doit rester identique sous les anciennes parties (version de génération dans la sauvegarde).
- [ ] Recettes de plus en plus complexes à chaque âge, à la Satisfactory : produits intermédiaires (plaques, engrenages, tiges…), recettes à 2-3 entrées, chaînes longues ; recettes alternatives à découvrir (ruines ?).
- [ ] Creuser les montagnes aux âges modernes : tunnels (vapeur, dynamite), puis percer et aplanir ; les mines profondes donnent de nouveaux minerais.
- [ ] Réseaux de véhicules pour les longues distances, en plus des sentiers : charrettes et routes (fer / Moyen Âge), trains avec rails, gares et aiguillages (vapeur), camions, oléoducs et premiers avions (pétrole), trains électriques (électricité), drones (numérique), fusées (espace). Ils relient les avant-postes et les régions ouvertes par les cols.
- [ ] Plus tard : vrais nouveaux camps (avant-postes avec leur propre stock et territoire) si le besoin se fait sentir ; transports des villageois aux âges suivants (bateau, rail…).
- [ ] Plus tard : machines de production sur plusieurs cases aux âges avancés.

## 2. Les âges (chacun : nouvelles ressources, machines, améliorations sur place, grand projet)
- [x] Préhistoire — le Feu sacré
- [x] Âge du bronze — la Grande Forge (1.0) :
  - [x] veines de cuivre et d'étain au pied des montagnes, Mine et Mine étayée
  - [x] Charbonnière, Fonderie, Grande fonderie, Forge (outils de bronze), Route dallée (4 cases/s)
  - [x] grand projet en 4 étapes avec le chantier de la Grande Forge, rangs 6 à 9 du savoir, camp « Bourg », chef à cheval
  - [ ] chariots, ponts de pierre plus longs, embellissement du bourg
- [ ] Âge du fer — la cité fortifiée
- [ ] Moyen Âge — la cathédrale (moulins à eau, guildes)
- [ ] Renaissance — le grand observatoire (horlogerie, imprimerie, engrenages de précision)
- [ ] Vapeur (steampunk) — la première locomotive (chaudières, laiton, rails, dirigeables)
- [ ] Pétrole (dieselpunk) — la raffinerie (derricks, moteurs à explosion, camions, oléoducs, premiers avions)
- [ ] Électricité — la centrale et le réseau électrique
- [ ] Atome — le réacteur
- [ ] Numérique — le grand calculateur (usine pilotée par programmes)
- [ ] Ère néo (cyberpunk) — l'arcologie (robots, drones, nanomatériaux, mégastructures)
- [ ] Espace — satellite, base orbitale, puis vaisseau qui quitte la planète
- [ ] Âge des étoiles (sci-fi) — la sphère de Dyson (énergie d'une étoile, antimatière, téléporteurs de marchandises)
- [ ] Âge de l'impossible — la porte du temps (matière programmable, portails, l'usine qui se construit seule ; fin du jeu ouverte)

### Âges annexes (facultatifs)
Des civilisations perdues, découvertes par leurs ruines. On les étudie à côté de l'âge en cours : elles donnent des bâtiments, des recettes alternatives ou des bonus utiles, jamais indispensables pour avancer.
- [ ] Les Automates (clockpunk) — machines à ressorts sans carburant, ouvriers mécaniques
- [ ] L'Alchimie — transmutations, recettes alternatives (convertir un surplus en ressource rare)
- [ ] L'Atlantide — technologie de l'eau : construire sur l'eau, courants qui transportent
- [ ] Le Biopunk — bâtiments vivants qui poussent et se réparent, nourriture abondante
- [ ] Le Solarpunk — énergie propre, jardins productifs, villages plus heureux
- [ ] Les Bâtisseurs de monolithes (sci-fi ancienne) — artefacts qui annoncent l'âge de l'impossible

## 3. Monde et durée
- [ ] Carte qui s'agrandit avec les âges (régions à ouvrir, gisements lointains)
- [ ] Grands défis facultatifs (relier deux régions, produire 1 000 lingots/heure, explorer tous les biomes)
- [ ] Monuments décoratifs et embellissement du camp
- [ ] Synchronisation entre appareils
