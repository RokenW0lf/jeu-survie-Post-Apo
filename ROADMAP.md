# Feuille de route — Forge des Âges

Version en ligne : **3.3.0 — L'eau, les grands ouvrages, les mondes vastes**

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
- [x] Passerelles plus longues / souterrains (âges suivants), sortie du camp plus rapide
- [x] Panneau Production (par minute), pastilles sur les bâtiments à l'arrêt (sortie pleine / il manque quelque chose)
- [x] Annuler la dernière action (1.9) ; copier-coller de groupes de bâtiments (1.9.1)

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
- [x] Icônes de ressources dans le même style que les bâtiments (1.9.3) : même finition (grain, lumière du nord-ouest, bords à l'ombre, ombre au sol), lentille et pierre redessinées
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
- [x] Copier-coller de groupes de bâtiments (⧉ : glisser pour copier, toucher pour poser dans le schéma, Tourner pour pivoter), annuler la dernière action
- [x] Choisir ce que filtre un carrefour (1.9.3) : chaque sortie peut être réservée à une ressource (`b.ff`, sens absolus), les autres prennent le reste ; icônes sur les bords ; le copier-coller garde les réglages (`PlanItem.f` / `ff`)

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
- [x] Âge du fer — la Cité fortifiée (1.3) :
  - [x] veines de fer dans la roche (creusées par les mines à partir de l'âge du fer), sans toucher à la carte des anciennes parties
  - [x] nouvelle mécanique : **la chaleur**. Bas fourneau (chauffe en 40 s) et Haut fourneau (90 s, 3× plus rapide) : froids, ils tournent à 15 % ; ils refroidissent dès qu'ils manquent de minerai ou de charbon
  - [x] chaîne plus longue : minerai → loupe → barre (affinage) → outils de fer (taillanderie, avec des planches) et clous (clouterie) ; scierie (planches), taille de pierre (moellons)
  - [x] chaussée pavée (5,5 cases/s), pont de pierre (8 cases), entrepôt (+2 000), maison de pierre (24 villageois), camp « Cité »
  - [x] grand projet en 4 étapes avec le chantier des Remparts, rangs 10 à 13 (16 découvertes : grues, charrettes ferrées, saloirs, étriers, cartographes…)
  - [x] grands ateliers sur 2 × 2 cases (1.3.1) : Haut fourneau (pousse sur le bas fourneau, les cases en plus doivent être libres), Scierie, Entrepôt ; sortie au milieu du côté fléché
  - [ ] charrettes sur routes (vrai transport longue distance), forteresse qui change l'aspect du camp
  - [x] formes spéciales qui tournent avec le bâtiment (1.3.2) : `shape` dans data.ts (lignes, L…, 'O' = case de sortie). Corderie en ligne de 4 cases, Charronnerie en L de 3 cases avec la première recette à 4 matières (roues cerclées, demandées par le grand projet et les charrettes ferrées). Tourner une forme vérifie que ses nouvelles cases sont libres
  - [ ] formes à venir : croix, T, U, lignes de 5-6 (aqueducs, moulins, ateliers de montage), recettes à 4-6 matières
  - [ ] règle pour la suite : chaque âge a ses grands bâtiments, de plus en plus gros (3 × 3 aux empires et au Moyen Âge, 4 × 4 et plus à la vapeur et après)
- [x] Âge des empires — le Grand Aqueduc (1.4) :
  - [x] nouvelle mécanique : **l'eau qui coule**. Sources (noria contre l'eau : 4/s, puits partout : 1/s), canaux qui forment des réseaux, piles d'aqueduc reliées jusqu'à 6 cases par-dessus tout. Dans un réseau, si la demande dépasse les sources, tout ce qui boit ralentit (10 % sans eau)
  - [x] champ irrigué 3 × 3 (blé), meule (farine), boulangerie 2 × 2 (pain = 3 repas, mangé avant les baies), four à chaux (chauffe), briqueterie en ligne de 3, fosse à mortier en T, fontaine en croix (+8 logements, naissances +30 %)
  - [x] voie dallée (7,5 cases/s), insula (40 villageois), camp « Ville », grand projet en 4 étapes avec le chantier du Grand Aqueduc (forme 5 × 2), 15 découvertes (rangs 18 à 21)
  - [ ] canaux qui passent sous les sentiers (ponceaux), moulins à eau (Moyen Âge)
- [x] Logistique au rythme de son entrée (1.4.1) : carrefour, trieur, croisement, passerelle et pont de pierre reprennent la vitesse du sentier qui les alimente (la sortie du camp, celle du sentier qu'elle remplit) — plus de goulot à changer quand on améliore les sentiers
- [x] Moyen Âge — la Cathédrale (1.5) :
  - [x] nouvelle mécanique : **la force**. Moulin à vent (jusqu'à 12, suit le vent qui forcit et retombe sur 5 min), moulin à eau (10, régulier, s'il reçoit ses 2 d'eau/s : l'eau des empires sert ici), arbres de transmission en réseaux. Sans force, une machine qui en demande s'arrête ; avec une partie, elle tourne d'autant
  - [x] moulin à farine (sur la meule), scierie à force (sur la scierie), martinet (acier), verrerie (chauffe), loge des tailleurs en U (pierre sculptée), atelier des vitraux sur 2 cases, fonderie de cloches (le vieux bronze resservi)
  - [x] maison à colombages (60 villageois), camp « Cité épiscopale », la voile pour le chef, chantier de la Cathédrale en 4 × 4, 13 découvertes (rangs 26 à 29)
  - [ ] engrenages d'angle / courroies longues, foires et marchés
- [x] Mode développeur (1.5.1, Menu ≡) : tout débloquer (dernier âge, tout le savoir, camp au maximum, carte dévoilée, réserves pleines), ressources infinies, retour à la partie d'avant (mise de côté sous `ages-save-avant-dev`)
- [x] Savoir en frise chronologique (1.5.3) : une bande par âge, pointillés entre les âges, les âges pas encore ouverts restent cachés (seul le nom du suivant apparaît, avec un cadenas)
- [x] Menu de construction refait (1.5.4) : nouvelle catégorie « Eau, force », sous-catégories (`SUBCATS`), grandes cartes lisibles (nom en entier, taille 2×2…, coût, nouveauté), fiche du bâtiment en bas du menu ; sur PC le menu reste ouvert en bas à droite, sur téléphone il se replie après le choix

- [x] Le monde s'agrandit (1.6) :
  - [x] taille au choix en début de partie : petit (448), moyen (576), grand (768) ; les anciennes parties passent au moyen (tout glisse de 192 cases, migration v7)
  - [x] la vallée de départ est inchangée au centre ; au-delà d'une ceinture de montagnes, **six régions** tirées au hasard (ordre, largeur, bords, reliefs, lacs) : Collines rouges (fer, âge du fer), Forêt profonde (empires), Marais (tourbe, Moyen Âge), Steppe, Toundra, Terres de feu (âges à venir)
  - [x] des **cols** bouchés par des éboulis, à dégager (payé au camp) quand l'âge de la région est venu ; le couloir du col devient territoire dès cet âge ; une région ouverte est tout entière territoire
  - [x] jamais enfermé : à la génération, chaque col est relié au camp à pied (sinon le couloir est creusé), vérifié sur 60 mondes × 3 tailles ; massifs des régions en taches, jamais en murs
  - [x] le fer n'est plus dans la vallée (un massif garanti juste après le col des Collines rouges) ; les veines déjà creusées par les mines d'une ancienne partie restent
  - [x] **gisements cachés** : veines de houille dans les montagnes de la vallée, révélées par la découverte « Les prospecteurs » (le sol est repeint) ; tourbière dans les marais (tourbe → charbon)
  - [x] carte du monde (🗺) : découvert, régions, cols, toucher pour y aller ; présentation d'une région à la première visite
  - [x] sol en flux (seuls les morceaux près de la caméra et déjà vus existent), brouillard moins coûteux, A* et index des bâtiments sans grosses allocations
  - [x] montures : choix à pied / à cheval (bouton), une seule à la fois (dans le bateau sur l'eau profonde)
- [x] 1.6.1 :
  - [x] régions séparées par de vraies chaînes de montagnes (plus de « mur invisible ») ; frontières sinueuses qui ne dépendent que de la distance au centre (une région est toujours d'un seul tenant) ; la ceinture reste pleine (une rivière de la vallée ne la traverse plus)
  - [x] chaque col débouche là où sa région touche le plus la ceinture ; poches d'une région reliées par un passage creusé ; vérifié : aucune fuite entre vallée et régions ni entre régions, ≥ 97 % de chaque région atteignable (3 tailles × 15 à 60 mondes)
  - [x] style des bâtiments : finition commune (grain, liseré de lumière au nord-ouest, bords et pied à l'ombre), maisons et grands ateliers en vue de trois quarts (mur de côté, pan de toit, rangs de tuiles) ; le camp change d'aspect à chaque âge (tentes → huttes → maisons de bois → briques → colombages et clocher) ; sprite de la tourbière
  - [x] mode développeur au maximum : chef qui vole (passe montagnes, eau, éboulis, hors territoire, 7 × plus vite, voit à 36 cases), tout le monde est territoire, bâtisseurs partout et plus rapides, toutes les régions ouvertes, +200 places de logement
  - [x] sols des régions moins plats (terre rouge, dunes, neige, basalte, touffes d'herbe selon le sol) ; `?taille=moyen` dans l'adresse saute la question (tests)

- [x] Plusieurs fils de calcul (1.7) :
  - [x] rattrapage hors ligne dans un fil à part (`simWorker.ts`, `offline.ts`) avec barre d'avancement ; repli sur le fil principal si le navigateur ne sait pas
  - [x] rattrapage hybride : seconde par seconde pour une petite usine ; pour une grande, les premières minutes exactement puis le rythme mesuré (arrivées au camp, sorties des réserves, population), par pas d'une minute, réserves pleines et surplus vers la découverte respectés (6 h d'une usine de 4 000 bâtiments : ~2 s au lieu de ~20 s)
  - [x] brouillard dessiné dans un fil (`fogWorker.ts`, OffscreenCanvas), repli sur place
  - [x] peinture du sol par 1 à 3 fils selon les cœurs de l'appareil
  - [x] affichage : seuls les bâtiments à l'écran sont dessinés et animés ; profondeur changée seulement si elle change (plus de tri de toute la scène à chaque image) — mise à jour de la scène 4 ms → 2 ms avec 8 000 bâtiments
  - [ ] la simulation elle-même reste sur le fil principal : mesurée à ~1,5 ms par image pour 8 000 bâtiments, la passer dans un fil coûterait plus en échanges qu'elle ne rapporte ; à revoir avec le monde infini

- [x] 1.7.1 : en construction et en démolition, glisser au doigt déplace la vue (rester appuyé un instant puis glisser trace une ligne ; toucher pose un bâtiment) ; flèches / ZQSD / WASD au clavier dans tous les modes (Maj pour aller vite) ; fiche complète de chaque bâtiment (fabrique, consomme, rythme par minute, chaleur, eau, force, logement, réserves, vitesse, taille, chantier, ce qu'il remplace) : colonne à droite du menu sur PC, carte et bouton ⓘ sur téléphone

- [x] Mondes procéduraux et monde infini (1.8) :
  - [x] deux sortes de monde au choix en nouvelle partie : « Procédural » (nouveau) et « Vallée fermée » (l'ancien, inchangé) ; tailles petit / moyen / grand, et infini (procédural seulement)
  - [x] monde procédural (`procgen.ts`) : calculé case par case d'après la graine ; pays de départ autour du camp, puis biomes choisis par le climat (chaleur, humidité, relief) et de plus en plus rudes au loin ; chaînes de montagnes percées de passages, lacs, rivières à gué ; aucune ceinture, aucun éboulis, pas de frontière de territoire (les bâtisseurs partent des maisons) ; foyers garantis (Collines rouges vers 135 cases : le fer jamais à moins d'une centaine de cases ; Forêt profonde ; Marais) ; 97 à 99 % des terres atteignables à pied
  - [x] monde infini : 65 536 × 65 536 cases, morceaux de 64 × 64 générés à la demande (`ChunkSrc`, les changements faits en jeu sont gardés par morceau et réappliqués), couches de la carte derrière `Grid` (`get`/`set`), cases découvertes par morceaux (`SeenMap`), bâtiments dans une table, chemin du chef dans une fenêtre de 256 cases, brouillard dans une fenêtre de 384 cases qui suit la vue (nuages accrochés au monde), quadrillage qui suit la vue, carte du monde centrée sur le chef ; le fil du sol recalcule lui-même les morceaux

- [x] Renaissance (1.9), grand projet le Grand Observatoire (chantier 5 × 5), mécanique des **ressorts** :
  - [x] Grand ressort : se remonte avec le surplus des moulins et rend la force quand ils faiblissent (`spring`, calcul toutes les 2 s même sans machine qui tourne)
  - [x] laiton (cuivre + zinc) : le zinc vient des **steppes** (veines au pied des rochers, `vzinc`, VEIN_AGE 5 ; massif garanti ; dans la vallée fermée, le col de la Steppe s'ouvre à la Renaissance)
  - [x] papier (eau + force), imprimerie (livres), ressorts, rouages, horloges, lentilles, lunettes ; Hôtel particulier (80 villageois) ; camp « Cité marchande » ; 11 découvertes (rangs 34 à 37)
- [x] Âge de l'électricité (1.14), grand projet la Tour Tesla (5 × 5), mécanique du **réseau** :
  - [x] poteaux (7 cases), pylônes (18), bobines Tesla (sans fil, 10 cases) : se relient seuls (arbre des fils les plus courts, `elecTopo`), branchent ce qui est à portée (`reach`) ; `computeElec` toutes les 0,5 s ; tension = offre / demande, vitesse au carré (`elecK`) ; batteries (`store`) ; une machine à l'arrêt ne demande que 10 %
  - [x] centrale thermique (brûle selon la charge), turbine, éolienne ; bauxite (cachée, dureté 5) → aluminium, fil, bobines, ampoules, moteurs électriques, accumulateurs, four à arc, usine automatisée (5 modèles), tapis roulant, lampadaires, mine électrique, gratte-ciel, locomotive électrique
- [x] Âge du pétrole (1.14), grand projet la Raffinerie géante (7 × 7), mécanique du **raffinage** :
  - [x] recettes à plusieurs produits (`Recipe.extra`, file de sortie `b.ox`) : tout sort par la même flèche, si un produit n'est pas écoulé tout s'arrête ; craqueur pour les surplus ; oléoduc et citerne (liquides seulement)
  - [x] nappes de pétrole et bauxite dans `deposits.ts` (sur les cases laissées vides, cachées : `HIDDEN_BY`) ; moteurs, camions, moteur fixe (carburant `fuel`), relais routier et aérodrome (`haul`), diesel, chef en avion
- [x] `npm run progression` : vérifie que chaque étape, découverte et bâtiment est atteignable (a trouvé le blocage des vitraux, 1.13.1)
- [x] Âge de la vapeur (1.10), grand projet la Gare monumentale (chantier 6 × 6), mécanique de la **pression** :
  - [x] Chaudière (2 × 2, `kind: 'boiler'`) : brûle charbon ou coke (2,5 × plus durable) apporté par sentier, boit de l'eau, monte en pression en 30 s (`b.h`), donne 8 ♨ ; Tuyau (`kind: 'pipe'`) ; réseaux dans `computeSteam` (recalcul chaque seconde)
  - [x] surpression : si les chaudières donnent plus que la demande, les machines à vapeur vont jusqu'à +25 % (`steamK`) — mais les chaudières brûlent toujours à plein
  - [x] coke (cokerie), tôle (laminoir), rivets (riveterie), acier en masse (convertisseur), pistons (atelier de mécanique, 3 cases), rails (train de laminoir, 4 cases), machines à vapeur (atelier de montage, 2 × 3) ; Mine à vapeur (force 5) ; Immeuble ouvrier (120) ; camp « Ville industrielle » ; 12 découvertes (rangs 42 à 45)
  - [x] le chef en ballon (découverte « Le ballon ») : survole montagnes et eaux, jamais les cols fermés ; bouton de monture à pied / cheval / ballon
  - [x] chemin de fer (1.11) : Voie ferrée (droite ou en diagonale, raccord sur 8 directions)
  - [x] terrassement séparé de la voie (1.12) : Remblai sur l'eau (sol 16) et Percée dans la montagne (sol 15, découverte « Les percées ») changent le sol pour toujours (`s.dug`, `terraform`, repeint du morceau) ; on y pose ensuite une voie, un sentier ou un bâtiment ; le chef et les caravanes y passent
  - [x] trains construits (1.12) : Atelier des locomotives (locomotive à vapeur 5 cases/s, 4 wagons), Atelier des locomotives compound (8 cases/s, 6 wagons), Atelier des wagons (20 objets) ; on les attelle à une gare de chargement (`b.loco`, `b.wag`, `LOCOS`), l'ancienne locomotive retourne au camp ; dessinés de trois quarts dans 8 directions, chaque wagon suit la voie (`routePoint`)
  - [x] réseau de trains (1.13) : un seul Atelier ferroviaire à plusieurs modèles (`recipes`, `b.ri`, `setRecipe`), amélioré en Atelier ferroviaire compound ; Remise à trains (un train par remise, `s.trains`, `Train`) ; ligne gare A (chargement) → gare B (déchargement) choisie dans la remise ; chaque gare charge ce qu'on lui apporte (`buf`) et vide ce qu'on y décharge (`ob`)
  - [x] circulation (1.13) : Voie à sens unique (`oneway`, flèche `b.o8` en 8 directions, posée dans le sens du geste) ; les trains réservent leur longueur + 1 case et s'attendent ; un train ne part pas s'il devrait prendre un tronçon à contresens d'un train en route (`edges`) ; bloqué 12 s, il cherche un autre chemin
  - [ ] signaux et aiguillages manuels, plusieurs arrêts par ligne, horaires
  - [x] locomotives diesel et électrique (1.14)
  - [x] Gare de marchandises (2 × 2) : chargement (reçoit par sentier, envoie son train vers la gare de DÉCHARGEMENT la plus proche, Dijkstra sur les voies `trainRoute`) ou déchargement (contre le camp : dans les réserves ; sinon sortie par la flèche) ; trains dessinés sur la voie
  - [ ] aiguillages et horaires (choisir la gare d'arrivée, plusieurs trains par ligne), dirigeables de fret
- [x] Comptoirs et caravanes (1.9, âge du fer) : un avant-poste loin du camp, dont la caravane (40 objets, 2,5 cases/s) ramène au camp ce qu'on y apporte ; rien n'est perdu si le camp est plein
- [x] Annuler (1.9) : Ctrl+Z ou ↶ — tracé du schéma, « Construire » (chantiers pas commencés repris et remboursés), démolition, rotation
- [x] Mode développeur : à chaque chargement, ce qu'une mise à jour ajoute est débloqué aussi
- [x] Caravanes sur une vraie piste (1.9.2) : A* du comptoir au camp (`depotRoute`, `astarPath` fenêtre 512) — pas de montagne, d'eau profonde (sauf pont) ni d'éboulis ; sentiers plus rapides, gué lent ; piste refaite quand les bâtiments changent (`routeVer`) ; sans piste, la caravane ne part pas (message dans la fiche)
- [x] Dureté des minerais (1.9.2) : chaque veine a une dureté (`NODES.hard` : cuivre/étain 1, fer 2, houille 3, zinc 4), chaque mine une force (`dig`) ; `digK` : ×2 / ×1,5 / ×1 / ×0,25 / rien. Nouvelles mines : Mine à galeries (fer, rang 13, `galeries`) et Puits à treuil (force 2 ⚙, rayon 3, rang 29, `chevalements`). La mine garde la veine qu'elle creuse le mieux
- [x] Aide pour la houille : conseil au Moyen Âge tant que « Les prospecteurs » n'est pas découvert
- [ ] Idée : dureté aussi pour d'autres récolteurs si c'est utile (pierre de taille, bois dur des forêts du Nord…)

## À faire prochainement
- [x] Savoir : le zoom (molette et deux doigts) doit se faire autour du centre de l'écran (ou du point entre les doigts / sous la souris), pas autour du coin de l'arbre
- [ ] Optimiser avant les âges avancés : simulation dans un worker, objets d'un même sentier regroupés, rattrapage hors ligne surveillé (il s'allonge à chaque mécanique)

- [ ] Âges 6 à 18 (Renaissance → Genèse), Voie des arcanes (magie) et civilisations perdues facultatives : tout le détail, avec la nouvelle mécanique de chaque âge, est dans **`AGES.md`**.

## 3. Monde et durée
- [x] Carte qui s'agrandit avec les âges (régions à ouvrir, gisements lointains) — 1.6
- [x] Monde **infini** (généré par morceaux au fil de l'exploration) — 1.8
- [ ] Autres mécaniques de découverte : creuser la montagne (âge de la vapeur) et y trouver des filons de temps en temps, sourciers, géologues, épaves après les tempêtes
- [x] Ouvrir Steppe, Toundra et Terres de feu avec leurs âges (ressources propres : salpêtre, fourrures/gaz, soufre/obsidienne)
- [x] Comptoirs : un dépôt dans une région qui envoie au camp (caravanes) — 1.9 ; plus tard trains
- [x] Grands défis facultatifs (1.15) : 15 défis sans limite de temps, +2 % de vitesse d'atelier chacun, monuments débloqués
- [ ] Monuments décoratifs et embellissement du camp
- [ ] Synchronisation entre appareils

## 1.15 — Nuit, musique et grands défis
- [x] Jour et nuit (15 min de jeu, visuel seulement) : feu du camp, maisons, fourneaux, centrales, lampadaires, trains et phare éclairent ; se coupe dans le menu
- [x] Musique générée, une couleur par âge ; se coupe à part du son
- [x] 15 grands défis (bouton 🏆), 5 monuments et 4 décors (Clan → Embellir)
- [x] Encyclopédie des ressources (depuis Production) ; toucher « À l'arrêt » mène aux bâtiments bloqués un par un
- [x] Écran titre illustré avec les dessins du jeu
- [ ] Équilibrer les cibles des défis après de vraies parties

## 1.16 — L'âge de l'atome (le Cœur de l'atome, 7 × 7)
- [x] Mécanique de la réaction : réacteurs à régler (0 à 100 %), chaleur, tours de refroidissement collées et arrosées, réacteurs voisins qui se renforcent, arrêt d'urgence sans rien perdre, déchets à sortir, distance avec les maisons
- [x] Uranium (veines cachées, « La radioactivité »), béton, graphite, enrichissement, combustible, retraitement en plutonium, surgénérateur
- [x] Silicium (le silex resert), transistors, robots, usine et mine robotisées, serre à lampes, tapis magnétique (20 cases/s), locomotive atomique, cité atomique (480 villageois), camp niveau « Cité du futur »
- [ ] Équilibrer (puissances, coûts) après de vraies parties

## 1.17 — L'âge des arcanes (l'Arbre-Monde, 7 × 7)
- [x] Lignes telluriques (calculées depuis la graine, aucune partie ne change), harpes, bassins de lune, résonateur (courant → mana) ; le mana est une réserve commune
- [x] Runes à graver sur tout atelier ou récolteur, même des premiers âges : hâte, abondance, sobriété ; rendues si on les enlève
- [x] Athanor (déchets radioactifs → poussière d'étoile, transmutations), orichalque, élixirs, portails jumelés, golems bâtisseurs, rivière de lumière (28 cases/s), tour des mages (750 villageois)
- [x] 8 sorts (bouton ✨), dragon pour le chef
- [x] Graine du monde au choix à la nouvelle partie, affichée dans le menu (`?graine=` dans l'adresse)
- [ ] Équilibrer mana et coûts après de vraies parties

## 1.18 — Un monde vivant, une interface neuve
- [x] Savoir : onglets par âge, colonnes par étape, noms sous les cases, liens allumés autour de la case choisie
- [x] Carte du monde plein écran : glisser, zoomer, trois vues (terrain, gisements avec légende, mon usine)
- [x] Construction : recherche (nom ou produit), noms de familles lisibles, machines dépassées rangées à la fin, « ＋ Un autre » (touche E)
- [x] Mes plans : groupes copiés gardés d'une partie à l'autre, avec leur dessin et leurs réglages
- [x] Grand projet : temps restant estimé au rythme actuel ; toucher une ressource ouvre sa fiche, avec sa courbe de production
- [x] Écrans d'entrée dans un âge et d'achèvement d'un grand projet
- [x] Camp dessiné pour chaque âge moderne (vapeur, pétrole, électricité, atome, arcanes), feu sacré toujours au centre
- [x] Nuages, averses (neige dans la toundra), oiseaux, papillons, lucioles, habitants autour des maisons (coupable dans le menu)

## 1.19 — Cités perdues et vieux métiers
- [x] Six cités perdues (5 × 5), trois à six par monde, très loin, signalées par une colonne de lumière qui perce le brouillard ; chaque vestige restauré en indique une sur la carte ; dons durables (sentiers, mines, naissances, courant, 24 h d'absence, ateliers)
- [x] Toundra : gaz ; Terres de feu : soufre, obsidienne, géothermie. Recettes en plus (plastique, caoutchouc, verre, cristal, blé), jamais obligatoires
- [x] Bois, pierre, silex, argile, baies et fibres : machines à vapeur puis électriques qui exploitent tout un gisement autour d'elles
- [x] Trop-plein (tout droit, sinon sur les côtés), souterrains (12 puis 30 cases, sous l'eau et la montagne)
- [x] Portée dessinée sur la carte (récolteurs, poteaux, ponts, réacteurs)

## 1.20 — Équilibre
- [x] Heures de machine demandées par chaque étape et chaque âge calculées (projet 40 à 80, savoir 120 à 230 à partir des empires) ; les arcanes demandaient trois à quatre fois trop, coûts revus
- [x] Versions modernes des ateliers qui bouchaient tout : tuilerie, papeterie, rotative, four à bassin, cimenterie, scie à pierre, boulangerie industrielle
- [x] Simulation deux fois plus légère sur une usine de 8 000 bâtiments (logements comptés deux fois par seconde, plus à chaque image)
- [ ] Vérifier le rythme avec de vraies parties
- [x] Âge du numérique (1.21)

## 1.21 — L'âge du numérique (le Grand Calculateur, 7 × 7)
- [x] Calcul 🖥 : salle des serveurs (courant + eau), centre de calcul ; le Grand Calculateur achevé en donne 400
- [x] Programmes : toute machine, récolteur, sortie du camp ou centrale travaille « si le camp a moins (plus) de N % de… » ; en veille, elle ne consomme presque rien
- [x] Drones : ruches (zones qui se rejoignent), machines servies sans sentiers, coffres d'offre et de demande, choix automatique du modèle qui manque le plus
- [x] Puces, cartes, écrans, ordinateurs, drones, noyaux pensants ; champ solaire (suit le jour) ; fabrique numérique (12 modèles) ; tour connectée (1 200) ; camp « Cité numérique »
- [x] CORRIGÉ : hors ligne, un sentier ne livrait jamais plus d'un objet par seconde (une rivière de lumière produisait 28 fois moins pendant l'absence)
- [x] CORRIGÉ : les sentiers très rapides n'atteignaient pas leur vitesse (20 cases/s au lieu de 28) ; ils sont maintenant exacts à toute cadence d'image
- [x] CORRIGÉ : une usine remplacée par une plus moderne garde le modèle qu'on lui avait choisi

## 1.22 — L'ère néo (l'Arcologie, 7 × 7)
- [x] Étages : ateliers, maisons et serveurs montent sur place (3, 6 puis 10 niveaux), dessinés empilés ; chaque niveau travaille, consomme et loge autant que le premier ; tout est rendu
- [x] Nanotubes, eau lourde, supraconducteurs, hologrammes, androïdes ; tokamak (4 × 4, 6 000 ⚡), foreuse laser, ferme verticale, tube à vide (40 cases/s), mégabloc (2 000 par niveau), dortoir des androïdes, camp « Mégapole »
- [x] Pendant la construction, les hautes tours deviennent transparentes
- [x] Au-delà de 300 bâtisseurs, ils travaillent plus vite au lieu d'être suivis un par un
- [ ] Vérifier la lisibilité d'une ville très haute sur téléphone

## 1.23 — L'âge de l'espace (l'Ascenseur spatial, 7 × 7)
- [x] Station en orbite (bouton 🛰), grille 11 × 7 : cœur, panneaux (plus forts face au vide), soutes, laboratoires (s'entraident), forges et fours (à coller à des radiateurs), miroirs (courant pour le sol), œil du ciel (dévoile les cités perdues)
- [x] Pas de tir (4 × 4) : fusées réutilisables qui montent ce que la station demande et redescendent ses produits ; servis par sentiers ou par drones ; l'Ascenseur achevé fait le trajet sans ergol (40 objets/s)
- [x] Ergol, fusées, données stellaires, alliage d'apesanteur, cristaux parfaits ; rectennas, tour des nuages (5 000 par niveau), navette du chef, camp « Spatioport »
- [x] CORRIGÉ : le Champ solaire donnait autant la nuit que le jour

## 1.24 — L'âge des planètes (le Terraformeur, 7 × 7)
- [x] Quatre colonies (bouton 🪐), chacune sur sa grille 10 × 7 tirée de la graine, avec sa règle : Cendre (la lave nourrit et fait fondre), Givre (tout gèle loin d'un foyer), Foudre (les paratonnerres se volent les éclairs), Verdance (tout grandit et tout pourrit)
- [x] Convois de cargos (300 puis 600 objets) qui portent ce que la colonie demande et rapportent sa ressource ; dômes habités (4 000)
- [x] Iridium, hélium 3, éclairs en bouteille, biogel, graines de monde ; biodôme (12 000 par niveau), tokamak à hélium 3 (30 000 ⚡), bouteille à foudre, camp « Port des mondes »
- [x] Un camp plein ne bloque ni les convois ni les fusées qui apportent quelque chose de demandé
- [x] Menu de construction : une famille « ★ De cet âge » en tête de chaque catégorie
- [x] Hors ligne, l'usine tourne au ralenti : 15 % de sa production (avant : 100 %)
- [ ] Âge des étoiles (la Sphère de Dyson), galaxie, impossible, Genèse
- [ ] Vérifier l'équilibre des âges 11 à 15 avec de vraies parties

## 1.25 — L'âge des étoiles
- [x] Voiles solaires tirées par des canons sur cinq orbites : près de l'étoile elles donnent plus mais se gênent ; lumière partagée entre le sol, les collisionneurs et la vallée (panneau ☀).
- [x] Antimatière, neutronium, cœurs d'étoile ; grand projet la Sphère de Dyson.

## 1.26 — L'âge galactique
- [x] Carte de la galaxie (30 systèmes, une par graine) : trous de ver à ouvrir et à renforcer, chaque lien a un débit, les ressources des systèmes arrivent toutes seules (panneau 🌌).
- [x] Cinq peuples à rencontrer, un pacte et un don chacun.
- [x] Un seul bouton pour tout ce qui est au-delà du ciel (station, colonies, essaim, galaxie en onglets) : la barre du haut tient sur téléphone.
- [x] Grand clan : les naissances suivent la population ; il garde dix minutes de vivres d'avance avant de grandir.
- [x] Grand projet : la Porte des étoiles.

## 1.27 — L'âge de l'Impossible
- [x] Le temps se fabrique (Sablier renversé) et se dépense : toute la vallée à × 2, × 3, × 5, puis × 10 avec la Forge du temps (panneau ⏳). Les instants se gagnent en jouant : l'absence reste à 15 %.
- [x] Si l'appareil ne suit pas, la vitesse baisse toute seule et seul le temps passé est payé.
- [x] Matière programmable : elle remplace un ingrédient qui manque. Germe d'usine : il remplace les vieilles machines et ajoute des étages, en laissant la moitié des réserves.
- [x] Grand projet : la Forge du temps.

## 2.0 — La Genèse
- [x] Dernier âge du tronc : lois, étincelles, braises ; grand projet le Nouveau Feu (dix-neuf pierres, une par âge).
- [x] Autres univers (bouton 🔥, 5 au plus) : un monde neuf sous une ou deux lois parmi huit, chacun dans sa sauvegarde ; celui qu'on quitte continue au ralenti (15 %), rien n'est perdu.
- [x] Résonance : chaque grand projet achevé donne + 5 % (+ 10 % avec « Les échos ») aux récolteurs et ateliers de tous les autres univers.
- [x] Le jeu prévient si l'appareil n'a plus de place pour enregistrer.
- [ ] À voir en jouant : rythme des âges 12 à 19 (calculé, jamais joué), force de la résonance dans un second univers.
- [ ] Signaux et lignes à plusieurs arrêts pour les trains ; petits décors des cités perdues.

## 3.0 — De vrais mondes
Demande du joueur (24/12/2026) : sur une autre planète, on explore et on bâtit comme sur Terre, avec d'autres contraintes et des ressources qui circulent entre les mondes ; même la station ; et un gros problème à gérer par monde.
- [x] La station et les quatre planètes sont de vraies cartes (même moteur que la Terre) : chef, brouillard, gisements, sentiers, drones, courant, villageois, avant-poste en cinq niveaux. Tous les mondes tournent en même temps, et pendant l'absence (15 %).
- [x] Une règle par monde : la lave (Cendre), le gel (Givre), la foudre et les îles (Foudre), le vivant (Verdance), la chaleur dans le vide (Station) ; 21 bâtiments propres à ces mondes.
- [x] Routes de vaisseaux entre deux mondes quelconques, avec un niveau à tenir par ressource ; la Terre envoie d'elle-même ce qu'un schéma demande ; l'Ascenseur porte la route de la station.
- [x] La station sert à tous : satellites (récolte, sentiers, découvertes), miroirs, œil du ciel.
- [x] Un grand péril par monde (débris, éruption, blizzard, œil de l'orage, Ronce) : annoncé 90 s avant, plus fort à chaque retour, il arrête sans rien détruire. Sa source, loin sur la carte, se dompte pour toujours et devient un bienfait. Jamais pendant l'absence.
- [x] Une merveille à restaurer par monde : son don vaut partout.
- [x] Les stations et colonies d'avant la 3.0 sont converties : tout ce qu'elles avaient coûté est dans les réserves du nouvel avant-poste.
- [ ] À voir en jouant : force et rythme des périls, difficulté des premiers jours sur un monde, taille des sauvegardes avec cinq grandes usines.
- [ ] Idée : se poser aussi sur quelques systèmes de la galaxie.

## 3.1 — À chacun son monde
Demande du joueur (24/12/2026) : des technologies et des bâtiments différents sur chaque monde et sur la station ; une dernière planète, plus tardive, dont la flore se défend (à la Factorio) ; avancer à fond.
- [x] Chaque monde a son catalogue et son arbre de découvertes (`localtech.ts`, 77 en tout), payé avec ses réserves à lui ; la Terre envoie ce qui manque pour la découverte choisie. Presque aucun bâtiment de la Terre ne sert ailleurs, sauf l'essentiel commun (carrefours, poteaux, ruches, pas de tir…).
- [x] Environ 80 bâtiments nouveaux : sentier, logements, serre, courant, ateliers et décor propres à chaque monde, dans ses couleurs.
- [x] Parties d'avant : tout ce qui était posé reste, et ce qu'on savait bâtir là-bas reste su.
- [x] Selve (âge galactique) : spores, nids de six niveaux, cinq espèces de bêtes, colère qui monte ; murs, cinq tourelles, réparation, filtres, balise ; nids à abattre avec le vaisseau, le mortier ou les frelons ; la mère des nids, puis la paix pour toujours. Jamais de destruction, jamais d'attaque pendant l'absence.
- [x] L'ambre sert sur Terre : Tour d'ambre, Sablier d'ambre.
- [x] Trains : plusieurs gares de chargement par ligne, départ seulement plein.
- [x] Cinq grands défis de plus, une musique par monde et une pour les attaques.
- [ ] À voir en jouant : difficulté de Selve (rythme des attaques, prix des munitions), prix des arbres.
- [ ] Petits décors des cités perdues ; se poser sur quelques systèmes de la galaxie.

## 3.2 — Des âges plus pleins
Demande du joueur (24/12/2026) : améliorer tous les âges auxquels il manque quelque chose.
- [x] Audit âge par âge : le bronze était maigre, les réserves s'arrêtaient au fer, le bois, la pierre, le pétrole, le béton, le coke, le silicium et l'éther n'avaient plus de meilleure machine après l'électricité, et les âges 14 à 19 demandaient trois à cinq fois moins de travail que l'ère néo.
- [x] Cadence (bronze → Impossible) : totem, beffroi, horloge d'usine, salle de contrôle, esprit d'usine, diapason, moment parfait. Ateliers et récolteurs autour vont 10 à 100 % plus vite (le meilleur seul compte).
- [x] Réserves du Moyen Âge à la galaxie : halle, dock, hangar, entrepôt volant, coffre replié, poche d'espace.
- [x] 16 machines qui prennent la relève, le radiotélescope, et un décor pour chaque âge qui n'en avait pas.
- [x] Rythme des âges 14 à 19 relevé (`LATE` dans data.ts).
- [x] Selve : un mur passe les munitions à toutes les tourelles collées à lui ; force de la forêt au choix (paisible, normale, enragée), en touchant l'avant-poste.
- [x] Sauvegardes deux fois plus légères.
- [x] Encore lents d'après l'outil d'équilibre : pétrochimie, verrerie, laitonnerie après le numérique (fait en 3.3).

## 3.3 — L'eau, les grands ouvrages, les mondes vastes
Demandes du joueur (24/12/2026) : faire évoluer aussi l'eau ; donner à chaque planète un développement à elle, long ; moins de ressources, et moins serrées.
- [x] Eau : quatre générations de puits, quatre de pompes, trois conduites (+ 25, 50, 100 % de débit), siphon et conduite forcée (12 et 26 cases), châteaux d'eau (6, 10 et 18 cases, sans tuyau), puits de rang 2 sur les autres mondes.
- [x] Grands ouvrages (`ouvrages.ts`) : un par monde, cinq chapitres. Chacun adoucit la règle du monde et fait changer le sol de couleur ; les chapitres 2 et 4 ouvrent des bâtiments.
- [x] Deux chefs-d'œuvre par monde (12 ressources, 12 ateliers). Les derniers chapitres demandent ceux des autres mondes. Palais des mondes sur Terre, défi « Six mondes apprivoisés ».
- [x] Machines de relève : pétrochimie, verrerie, laitonnerie, forge d'orichalque, nanoforge, holographe.
- [x] Mondes vastes (`gen` = 2) : deux fois moins de cases de gisement sur Terre, trois fois moins sur les planètes, plus gros, plus loin, groupés en pays miniers ; au moins un filon garanti de chaque sorte (vérifié sur 98 mondes). Les parties et planètes déjà commencées gardent leur carte (`gen` absent = 1, vérifié identique).
- [ ] À voir en jouant : quantités des chapitres, distances du fer (130 à 205 cases) et du zinc (180 à 330).
