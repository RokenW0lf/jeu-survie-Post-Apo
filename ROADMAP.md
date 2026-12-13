# Feuille de route

Version en ligne : **0.15 — Monde vivant : commerce, raids, météo**

Liste de référence de tout ce qui reste à faire, tirée du document de conception.
Elle est mise à jour à chaque livraison : `[x]` fait, `[ ]` à faire. Les numéros (§) renvoient aux sections du document.

## 0. Fondations techniques (§15)
- [x] Projet TypeScript + Phaser + Vite
- [x] Mise en ligne automatique (GitHub Actions → GitHub Pages)
- [x] PWA installable, jouable hors ligne
- [x] Mises à jour automatiques de l'appli installée (vérification régulière, rechargement avec sauvegarde), version affichée dans le menu
- [x] Génération des chunks dans des Web Workers, avec génération de secours si l'appareil ne les supporte pas
- [x] Tuiles de la grande carte et calcul des itinéraires dans un worker (avec secours)
- [ ] Garder les tuiles de la carte en cache entre deux sessions (IndexedDB)
- [x] Écran de chargement : erreurs affichées, bouton de réinitialisation du cache
- [x] Sauvegarde locale versionnée + migrations + export/import
- [x] Nouvelle partie = nouveau monde (nouvelle graine) ; l'ancienne partie n'est plus réécrite pendant le rechargement
- [ ] Données de jeu (objets, recettes, butin) déplacées dans des fichiers JSON
- [ ] Simulation de la colonie dans un Web Worker dédié
- [ ] Tests automatiques (simulation, migrations de sauvegarde)
- [ ] Synchro cloud gratuite (Firebase) : compte, sauvegarde en ligne, conflits
- [ ] Réglages graphiques (lumière, brume) pour les téléphones modestes
- [ ] Mesure des performances sur un vrai téléphone

## 1. Monde (§4)
- [x] Monde infini par graine, chunks 32 × 32 tuiles
- [x] Relief, climat, humidité ; 16 biomes (dont toundra, haute montagne, champs cultivés, ruines urbaines)
- [x] Relief façon Minecraft 1.18 (continentalité, érosion, pics et vallées combinés par des courbes) et déformation de l'espace façon No Man's Sky : côtes, massifs et lisières de biomes organiques
- [x] Continents et vrais océans, grandes chaînes de montagnes ; seuls les plus hauts sommets (falaises sombres) sont infranchissables
- [x] Pioche (fabrication ou butin d'usine/ferme) : creuser un passage dans les hauts sommets, aussi pris en compte par les itinéraires de la carte
- [x] Barque (tech Navigation) : naviguer sur rivières, lacs et mer, plus rapide sur l'eau ; les voyages sur la carte passent par l'eau
- [x] Réseau hydrographique réaliste : ruisseaux qui se rejoignent en rivières de plus en plus larges jusqu'à la mer, lacs dans les cuvettes
- [x] Routes entre localités (grandes routes, routes, chemins de terre) avec ponts sur les rivières, jamais à travers la mer
- [x] Cratères contaminés
- [x] Arbres, rochers, buissons, arbres morts, roseaux
- [x] Brouillard de guerre : seules les zones explorées apparaissent sur la carte
- [ ] Choix de la graine et réglages à la création du monde (océans, climat, ruines, danger)
- [ ] Plus de biomes : steppe, jungle, tourbière, falaises, glaciers, désert, canyon, zone industrielle
- [ ] Transitions soignées entre biomes (autotiling)
- [x] Lieux uniques (22 types) : station-service, relais routier, barrage militaire, phare, port de pêche, navire échoué, moulin, cabane de pêcheur, cabane de chasseur, tour de guet, campement, scierie, mine, station radio, kolkhoze, épave d'avion, église, poste électrique, base militaire, bunker, station météo, laboratoire
- [ ] Autres lieux uniques : barrage hydraulique, centrale, aéroport, prison, hôpital isolé, gare de triage
- [x] Peuplement hiérarchique : grandes villes rares et lointaines (~3 h 30 de marche entre deux villes voisines), bourgs (~1 h 30), villages (~35 min)
- [x] Villes organiques par quartiers (centre ancien, barres d'immeubles, pavillons, usines, parcs) aux orientations différentes, rues qui s'arrêtent à l'eau, bâtiments alignés sur les rues, espaces verts
- [x] Routes hiérarchisées (grandes routes entre villes, routes vers les bourgs, chemins entre villages), nombre de routes limité par localité, détours autour de la mer et des sommets
- [x] Les routes s'arrêtent à l'entrée des bourgs et des villes, prolongées par des avenues courbes jusqu'à une place centrale ; rues de quartier en T sur les avenues ; rocade pour les grandes villes
- [x] Bâtiments orientés le long des rues (n'importe quel angle) : façade, côtés, arrière et pignons dessinés, toits à deux pans éclairés, porte côté rue, collisions exactes
- [x] Hautes herbes : grandes taches dans les prairies, steppes, marais, toundras ; herbes qui ondulent devant les jambes au rythme des pas, un peu plus lent, moins repérée par les animaux
- [x] Embouchures en estuaire ; plus de rivière dessinée sur la mer
- [x] Champs cultivés = aménagement (plus un biome), pour pouvoir en créer plus tard
- [ ] États variés des localités (pillée, brûlée, inondée, occupée)
- [ ] Voies ferrées abandonnées entre les villes
- [ ] Noms des rivières, lacs et massifs sur la carte
- [ ] Vue de zone (intérieur des bâtiments) pour fouiller pièce par pièce
- [ ] Histoire générée des lieux (journaux, notes, traces)
- [ ] Ressources naturelles qui repoussent
- [x] Pluie (épisodes déterministes, particules, assombrissement, froid)
- [x] Saisons de 12 jours : printemps, été (peu de pluie), automne (feuillage roux, pluies), hiver (neige au sol et sur les toits, arbres nus, flocons, froid permanent sans manteau ni toit, rien ne pousse ni ne se cueille)
- [x] Rivières et lacs gelés l'hiver : glace dessinée, on marche dessus
- [x] Brouillard du matin (printemps, automne surtout) : nappes qui dérivent, les ennemis te repèrent moins loin
- [ ] Tempêtes, canicule
- [ ] Note de qualité d'un site d'installation

## 2. Survivant (§5)
- [x] Personnage 16 × 24 animé dans 4 directions
- [x] Santé, faim, soif, énergie, maladie
- [x] Jour/nuit avec éclairage, sommeil
- [x] Froid simple (nuit, neige, pluie) annulé par un feu ou un abri
- [ ] Température corporelle détaillée, vêtements
- [ ] Radiation (au lieu d'une simple perte de santé en zone contaminée)
- [ ] Blessures localisées, saignement, fractures
- [x] 6 compétences qui progressent par la pratique (Survie, Récolte, Fouille, Combat, Artisanat, Commandement), niveaux 0 à 10
- [x] Arbre de talents à 5 branches (Survivante, Pisteuse, Combattante, Artisane, Meneuse), 20 talents : 1 point par niveau gagné
- [ ] Plus de talents (tiers 5 et 6), talents croisés entre branches, respécialisation
- [x] Équipement porté : un emplacement vêtement/armure (manteau de fourrure, armure de cuir)
- [ ] Équipement complet (tête, torse, jambes, pieds, sac, lampe), sacs plus grands
- [ ] Création du personnage (nom, apparence, origine)
- [ ] Moral

## 3. Exploration, fouille, combat (§6)
- [x] Déplacement au clic/toucher avec recherche de chemin
- [x] Fouille des maisons, magasins, voitures, caisses, cabanes (temps + butin)
- [x] Fouille impossible de nuit sans lampe
- [x] Voyage façon Day R sur la grande carte : destination, itinéraire, coûts (distance, durée, faim, soif, énergie, heure d'arrivée), arrêt possible
- [x] Coûts du trajet affichés avant de partir
- [x] Bâtiments infranchissables : on fouille depuis la porte
- [x] Personnage à moitié dans l'eau peu profonde (remous)
- [x] Déplacement libre : trajets lissés à n'importe quel angle jusqu'au point exact, marche vers le doigt (ou la souris) maintenu, clavier ZQSD / WASD / flèches
- [x] Les ponts et les routes ne ralentissent plus la marche ; voyages sur la carte plus lents (~3,3 km/h)
- [x] Événements pendant les voyages : embuscades (loups, ours, pillards près des routes et des villes), caches trouvées, survivants croisés
- [x] Faune : meutes de loups, sangliers, ours, selon le biome ; plus agressifs la nuit ; reviennent quelques jours après avoir été vaincus
- [x] Pillards (dont pillards armés) dans les ruines des villes
- [ ] Mutants, chiens errants, animaux paisibles à chasser (cerfs, lièvres)
- [x] Combat au tour par tour sur grille 9 × 5 : 4 points d'action (avancer, frapper, tirer, se soigner), fuite, butin
- [x] Correctif 0.5.1 : on n'est plus bloquée sur l'écran de combat après la victoire
- [x] Armes : poings, couteaux, gourdin, hache, fusil de chasse et cartouches
- [ ] Armures et vêtements de protection ; durabilité des armes
- [x] Compagnons au combat (jouent avant les ennemis)
- [ ] Viser une partie du corps, couverts sur la grille
- [ ] Transports : charrette, vélo, bateau, moto, voiture, camion, train

## 4. Ressources et fabrication (§7)
- [x] Sac limité au poids, objets consommables
- [x] Récolte : bois, pierres, baies, eau
- [x] Fabrication : bandage, couteau de pierre, feu de camp, eau bouillie
- [x] Recherche : documents trouvés en fouillant, étudiés à l'établi → points de recherche ; 9 technologies en 5 branches qui débloquent recettes et bâtiments
- [ ] Arbre technologique complet (âges : survie → village → industrie → électricité → chemin de fer), plans rares à trouver
- [ ] Durabilité et réparation des objets
- [ ] Démontage d'objets
- [ ] Péremption de la nourriture
- [x] Viande crue (risque de maladie) et viande grillée au feu ; peaux de bêtes
- [x] Pêche (canne, bord de l'eau ou en barque, meilleure en eau profonde), poisson grillé, métier de pêcheur
- [ ] Cuisine élaborée, pièges de chasse

## 5. Construction (§8)
- [x] Constructions infranchissables (sauf potager et champ)
- [x] Placement avec aperçu (vert/rouge), chantier sur place, avancement conservé si interrompu
- [ ] Livraison des matériaux par des porteurs (pour l'instant pris au placement)
- [x] Premier refuge : abri, coffre, foyer en pierre, collecteur d'eau de pluie, potager
- [ ] Démolir / déplacer une construction
- [x] Premiers bâtiments débloqués par la recherche : établi, champ de pommes de terre, clapier, puits, dortoir, palissade, tour de guet, forge, radio
- [ ] Catalogue de bâtiments complet (logement, alimentation, eau, production, santé, défense…)
- [ ] Améliorations par niveaux, entretien, démolition
- [ ] Routes (terre → pavée), ponts
- [ ] Chemin de fer, gares, lignes
- [ ] Réseaux d'eau et d'électricité, zones de service

## 6. Survivants PNJ (§9)
- [x] Survivants errants (déterministes) et cachés dans les maisons fouillées
- [x] Dialogue, cadeaux de nourriture, recrutement avec chance (abri, traits, cadeaux)
- [x] Fiche : âge, 10 traits, 4 compétences, faim, soif, moral, loyauté, apparence générée
- [ ] Relations entre survivants, intérêts personnels
- [x] Tâches : bûcheron, carrier, porteur d'eau, cueilleur, bâtisseur, repos (7 h – 19 h, dépôt au coffre)
- [x] Besoins pris dans les coffres, moral (abri, feu, faim), départ si moral au plus bas
- [ ] Priorités automatiques, porteurs, cuisine
- [x] Compagnons d'exploration (jusqu'à 3) : suivent la joueuse, +8 kg de port chacun, fouille plus rapide, mangent et boivent dans le sac, combattent sur la grille, rentrent au camp blessés s'ils tombent
- [ ] Ordres aux compagnons (attendre ici, garder, porter un objet précis), équipement propre
- [ ] Expéditions sans le joueur
- [ ] Naissances, vieillissement, départs

## 7. Colonie et économie (§3, §7)
- [ ] Mode Colonie (interface, calques)
- [ ] Chaînes de production automatisées, quotas
- [ ] Entrepôts, porteurs, convois entre colonies
- [x] Journal du camp (onglet Journal) : arrivées, départs, chantiers, raids, caravanes, troc
- [ ] Rapport de la colonie (production, consommation)

## 8. Société (§10)
- [ ] Indicateurs : moral, ordre, confiance, inégalités, corruption, tensions
- [ ] Responsables nommés
- [ ] Corruption (détournements, marché noir, favoritisme…) et audits
- [ ] Lois et politiques
- [ ] Justice
- [ ] Factions internes et crises

## 9. Monde vivant (§11)
- [ ] Groupes (pacifiques, marchands, pillards, seigneurs de guerre, sectes)
- [ ] Réputation et diplomatie
- [x] Marchands ambulants dans le monde (près des routes) et caravanes qui font halte au camp tous les 5 jours ; troc par valeur, meilleur avec Commandement
- [ ] Commerce entre colonies, monnaie, comptoirs dans les villes
- [x] Raids de pillards sur le camp la nuit (dès 2 résidents, à partir du jour 5) : défense par les gardes (nouveau métier), palissades, tour ; combat réel si tu es au camp, sinon résultat calculé ; vols et blessés en cas d'échec
- [ ] Guerre, sièges, réputation auprès des groupes
- [ ] Catastrophes et épidémies

## 10. Temps et simulation (§12)
- [x] Temps de jeu, accéléré pendant les actions et le sommeil
- [x] Vitesses (pause, ×1, ×2, ×4), touche Espace
- [ ] Simulation abstraite des zones éloignées
- [ ] Monde qui évolue hors ligne (option, vitesse, plafond) + rapport d'absence
- [ ] Aléatoire à graine partout (déterminisme complet)

## 11. Interface (§13)
- [x] Interface refaite (repères : The Long Dark, Project Zomboid, jeux de survie mobiles) : jauges vitales circulaires sans chiffres qui virent au rouge, horloge et météo en pastille, messages empilés en haut, minicarte ronde, barre d'icônes avec raccourcis, action principale en grand, panneaux latéraux
- [x] Téléphone : menus derrière ☰, vitesse au toucher de l'horloge, zones sûres (encoche)
- [x] Plein écran de l'appli installée (Android : vrai plein écran + paysage verrouillé ; iPhone : barre d'état translucide)
- [ ] Indicateurs de tendance (jauge qui monte / descend)
- [x] Interface PC : état, horloge, minicarte, objets rapides, actions, info-bulles
- [x] Interface téléphone en paysage
- [x] Sac, fabrication, menu, écran de mort
- [ ] Police pixel et icônes d'interface dédiées
- [ ] Tutoriel par la pratique
- [x] Repères personnels sur la carte (⚑), noms des localités masquables (Aa)
- [x] Voyage interrompu : le trajet est gardé et peut être repris depuis la carte
- [x] Pendant un voyage, la carte ne peut pas être fermée (le monde ne peut pas s'afficher à cette vitesse) ; panneau de voyage stable, « Arrêter ici » toujours cliquable
- [x] Zoom à deux doigts corrigé (plus de saut quand on relève un doigt)
- [x] Grande carte plein écran (M ou toucher la minicarte) : zoom, déplacement, relief, rivières, routes, localités, lieux découverts, camp, échelle, légende
- [x] Brouillard d'exploration sur la carte (zones pâles non explorées), lieux ajoutés à la carte quand on les découvre
- [x] Boutons fiables : plus de bouton recréé pendant un appui (sac, actions, barre rapide)
- [x] Interface regroupée : 4 boutons (Personnage, Camp, Carte, Menu), fenêtres à onglets (Sac/Fabriquer/Compétences, Construire/Recherche/Survivants)
- [x] Interface façon Day R : jauges chiffrées, panneaux de métal brun, gros boutons, emplacements beiges
- [ ] Journal (quêtes, découvertes)
- [ ] Réglages : taille du texte, son, commandes
- [ ] Tiroirs du mode Colonie sur téléphone

## 12. Direction artistique et audio (§14)
- [x] Textures procédurales, relief, ombres, éclairage dynamique, vignettage
- [x] Bâtiments en vue 3/4 (isbas, maisons, immeubles, usines, église à bulbe…), toits abîmés selon l'état
- [x] Le personnage passe derrière les bâtiments, les arbres et les objets hauts (tri en profondeur)
- [x] Personnage refait façon Day R (chapka, veste matelassée, sac à dos)
- [ ] Variantes de personnages (villageois, gardes, pillards)
- [ ] Animations plus riches (marche complète, actions)
- [ ] Particules : fumée, pluie, neige, feu
- [ ] Évolution visuelle avec la civilisation (lumières électriques…)
- [ ] Sons d'ambiance, effets sonores, musique

## 13. À reprendre (découvert en route)
- [ ] Villes : encore un peu clairsemées par endroits ; places, marchés, voies ferrées urbaines
- [ ] Créer ses propres champs (labourer, semer) maintenant que les champs sont un aménagement
- [ ] Ancienne partie : vérifier que tout le camp replacé est bien sur la terre ferme (seule la position de la joueuse est contrôlée)
- [ ] Itinéraires : préférer les cols aux sommets, éviter les zones contaminées
- [ ] Carte : regrouper les noms quand on dézoome beaucoup
- [x] Relief lisible : terrasses d'altitude avec rebords éclairés, parois et ombres portées, terrain plus clair en hauteur
- [x] Hautes herbes en volume, bords doux sans coupure de tuile ; les touffes devant le personnage sont exactement celles du sol
- [ ] Relief aussi sur la grande carte (ombrage, courbes de niveau)
- [x] Arbres redessinés (touffes éclairées, troncs visibles, teintes variées, quelques arbres jaunis ou roux), plus grands
- [x] Sous-bois et variété : fougères, souches, troncs couchés, champignons, buissons à baies, broussailles sèches, lichens, parterres de fleurs
- [x] Frontières de biomes fondues (couleurs qui s'interpénètrent), bords de ville irréguliers, champs découpés en vraies parcelles avec haies
- [x] Échelles : étages de 13 px (une maison dépasse le personnage), portes à taille humaine, toits plus hauts
- [x] Relief adouci (talus légers plutôt que des creux)
- [x] Constructions du joueur orientables librement (abri, dortoir, forge, clapier, palissade) : « Tourner » ou T pendant le placement
- [ ] Orienter aussi les petites constructions (établi, puits, coffre, tour…) et les dessiner sous tous les angles
- [ ] Toits percés : dessin plus varié (tuiles arrachées, charpente)
- [x] Embouchures fluides : chenal qui s'éteint avant la côte, eau douce qui se mêle à la mer, dégradé continu vers le large
- [x] Icônes d'objets redessinées en 24 × 24 ombrées (32 objets) ; personnages et animaux ombrés, ombres au sol
- [ ] Redessiner entièrement les personnages (plus de détails, animations, variantes)
- [x] Performances : chargement anticipé dans la direction du déplacement, 4 fils de génération, chunks gardés en mémoire, aperçu immédiat (plus d'écran noir), bruits basse fréquence précalculés
- [x] Fluidité : images des chunks décodées dans les workers (ImageBitmap), affichage étalé une par image, zoom aligné sur les pixels (plus de ligne entre deux chunks), mémoire graphique réduite, voyage rapide qui prépare l'arrivée au lieu de générer le trajet survolé, couleurs mémorisées
- [x] Lignes parasites aux bords des chunks (GPU Mali, Redmi Note 14) : textures de 513 px, plus de répétition du bord opposé
- [ ] Garder les chunks générés entre deux sessions (IndexedDB)
- [x] Hautes herbes : fondu vers les tuiles voisines (plus d'escaliers)
- [x] Caches de survivants bien plus rares, et elles disparaissent une fois fouillées
- [x] Habitat, 1re étape : cabane, isba, maison de briques, grange et entrepôt constructibles (orientables), avec lits et rangement ; techs Charpente et Maçonnerie
- [x] S'installer dans un bâtiment du monde (maison, isba, immeuble, ferme…) : drapeau, lits selon sa taille, rangement ; réparation s'il est en ruine
- [x] Dormir dans n'importe quel logement ; les lits (et non plus le nombre d'abris) décident du moral et du recrutement
- [x] Lits attribués dès le recrutement, la fin d'un chantier ou d'une réparation (plus besoin d'attendre l'heure suivante) ; occupation affichée (bâtiment et panneau Survivants)
- [x] Lits attribués automatiquement à chaque résident ; la nuit, ils rentrent chez eux (disparaissent dans le logement) ; moral selon leur lit
- [x] Bâtiments occupés et réparés redessinés intacts (toit refait, fenêtres)
- [x] Immeuble (14 lits, tech Urbanisme), infirmerie (sommeil qui soigne et guérit, résidents soignés), atelier (fabrication 35 % plus rapide)
- [x] Rangements partagés : granges, entrepôts, maisons et coffres servent aux résidents
- [ ] **Tous les bâtiments existants doivent pouvoir être construits par le joueur, habitables et gérables** : reste usines productives, bâtiments publics (école, mairie, église…), intérieur

## 14. Questions ouvertes (§17)
- [ ] Titre du jeu
- [ ] Cause de la catastrophe
- [ ] Époque et style
- [ ] Mort du joueur : fin ou successeur
- [ ] Objectif final : bac à sable ou jalons
- [ ] Ton et difficulté
- [ ] Limites du contenu sensible
