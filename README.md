# Survie post-apo — prototype

Jeu de survie solo en 2D pixel art, jouable dans le navigateur sur PC et téléphone (paysage).
On commence seul dans un monde post-apocalyptique généré à l'infini ; à terme, on recueille des survivants
et on reconstruit une civilisation.

**Jouer :** https://rokenw0lf.github.io/jeu-survie-Post-Apo/ (après activation de GitHub Pages)

## Nouveautés 0.15 — Monde vivant : commerce, raids, météo
- Marchands ambulants près des routes et caravanes au camp tous les 5 jours : troc objet contre objet selon leur valeur.
- Raids de pillards la nuit sur le camp : nomme des gardes, construis palissades et tour de guet. Si tu es au camp, tu te bats avec tes gardes.
- Rivières et lacs gelés l'hiver (on marche dessus), brouillard du matin qui cache aussi des ennemis.
- Onglet Journal : tout ce qui se passe au camp.

## Nouveautés 0.14.1
- Les bâtiments occupés et réparés logent les survivants immédiatement ; le panneau Survivants affiche les lits occupés et les bâtiments encore à réparer.

## Nouveautés 0.14 — Saisons
- Quatre saisons de 12 jours. L'hiver : neige au sol et sur les toits, arbres nus, flocons, froid permanent dehors sans manteau, potagers et champs à l'arrêt, plus de baies. L'automne : feuillages roux et pluies fréquentes. L'été : peu de pluie.

## Nouveautés 0.13 — Pêche, barque et colonie vivante
- Pêche avec une canne au bord de l'eau ou en barque (plus de prises en eau profonde) ; poisson grillé ; métier de pêcheur pour les résidents.
- Barque (technologie Navigation) : on navigue sur les rivières, les lacs et la mer, et les voyages sur la carte peuvent passer par l'eau.
- Chaque résident reçoit un lit ; la nuit, il rentre dormir chez lui. Les bâtiments occupés et réparés retrouvent leur toit.
- Nouveaux bâtiments : immeuble (14 lits), infirmerie (soins), atelier (fabrication plus rapide). Granges, entrepôts et maisons servent de rangement commun.

## Nouveautés 0.12 — Habiter
- Nouvelles constructions orientables : cabane (2 lits), isba (4 lits), maison de briques (6 lits), grange et entrepôt (rangement). Techs : Charpente, Maçonnerie.
- « S'installer » dans un bâtiment du monde : il devient ton logement (drapeau devant la porte), avec des lits selon sa taille et un rangement. S'il est en ruine, il faut d'abord le réparer.
- On dort à l'abri dans n'importe quel logement ; le nombre de lits compte pour le moral et le recrutement.

## Nouveautés 0.11.2
- Correction des fines lignes (souvent bleues) aux bords des morceaux du monde sur certains téléphones.

## Nouveautés 0.11.1 — Fluidité
- Plus de ligne parasite entre deux morceaux du monde ; chargement plus fluide (images préparées hors du fil principal, affichage étalé, moins de mémoire graphique).
- Pendant un voyage rapide, le jeu prépare directement la zone d'arrivée.

## Nouveautés 0.11 — Embouchures, icônes et fluidité
- Les rivières se jettent dans la mer sans coupure, avec un dégradé continu jusqu'aux eaux profondes.
- Nouvelles icônes d'objets ombrées ; personnages et animaux ombrés, avec une ombre au sol.
- Chargement du monde anticipé (plus de zones noires en ×4) et aperçu instantané des zones pas encore prêtes.

## Nouveautés 0.10 — Nature et échelles
- Arbres redessinés et plus grands, sous-bois (fougères, souches, troncs, champignons, baies), fleurs, lichens.
- Biomes qui se fondent les uns dans les autres, villes aux bords irréguliers, champs en parcelles.
- Bâtiments plus hauts par rapport au personnage ; relief plus doux.
- Tes constructions (abri, dortoir, forge, clapier, palissade) se tournent librement : bouton « Tourner » ou touche T.

## Nouveautés 0.9.1 — Relief et hautes herbes
- Le relief se voit : terrasses d'altitude avec rebords, petites falaises et ombres ; plus on monte, plus le sol s'éclaircit.
- Hautes herbes refaites : touffes en volume, bords organiques, et les herbes devant les jambes sont les mêmes que celles du sol.

## Nouveautés 0.9 — Compagnons
- Emmène jusqu'à 3 habitants du camp (fenêtre de dialogue → « Emmener avec moi ») : ils te suivent, portent 8 kg chacun, accélèrent les fouilles et se battent à tes côtés.
- Ils mangent et boivent dans ton sac ; s'ils tombent au combat, ils rentrent au camp se soigner.
- Caches de survivants bien plus rares ; elles disparaissent une fois fouillées.
- Nouvel effet des hautes herbes : des brins qui ondulent devant les jambes au rythme des pas.

## Nouveautés 0.8 — Bâtiments orientés

- **Bâtiments tournés le long des rues**, à n'importe quel angle : on voit leurs côtés, leur arrière, leurs pignons ; la porte donne sur la rue.
- **Hautes herbes** où l'on disparaît jusqu'aux genoux (et où l'on est moins repérée), **eau peu profonde** où l'on est à moitié immergée.
- **Constructions solides** : on ne traverse plus son abri.
- **Carte** : repères personnels, noms masquables, trajet interrompu repris plus tard ; la carte reste ouverte pendant un voyage.
- **Embouchures** en estuaire.

## Nouveautés 0.7 — Monde vivant

- **Relief et biomes plus organiques**, en s'inspirant de Minecraft (plusieurs cartes de bruit combinées) et de No Man's Sky (déformation de l'espace).
- **Distances réalistes** : grandes villes rares et éloignées (plusieurs heures de marche), bourgs et villages entre les deux.
- **Villes organiques** découpées en quartiers (centre ancien, immeubles, pavillons, usines, parcs) qui s'adaptent aux rivières et au relief.
- **Routes hiérarchisées** qui ne convergent plus toutes au centre des villes.
- **Champs** devenus un aménagement (et non plus un biome).
- **Interface regroupée** : 4 boutons, fenêtres à onglets.
- Les ponts ne ralentissent plus.

## Nouveautés 0.6 — Évolution

- **Compétences** qui progressent en pratiquant : Survie, Récolte, Fouille, Combat, Artisanat, Commandement.
- **Talents** (touche K) : chaque niveau gagné donne un point à dépenser dans 5 branches (Survivante, Pisteuse, Combattante, Artisane, Meneuse). À toi de choisir ta spécialisation.
- **Recherche** (touche T) : trouve des documents, étudie-les à l'établi, puis choisis ce que ta colonie découvre : agriculture, puits, herboristerie, tannerie, forge, dortoir, fortifications, radio.
- **Nouveaux bâtiments** : établi, champ de pommes de terre, clapier, puits, dortoir, palissade, tour de guet, forge, radio.
- **Équipement** : manteau de fourrure contre le froid, armure de cuir en combat.

## Nouveautés 0.5 — Dangers

- **Faune** : meutes de loups, sangliers et ours selon le biome, plus agressifs la nuit.
- **Pillards** dans les ruines des villes, certains armés de fusils.
- **Combat au tour par tour** sur une grille : 4 points d'action pour avancer, frapper, tirer ou se soigner ; on peut tenter de fuir.
- **Événements en voyage** sur la grande carte : embuscades, caches abandonnées, survivants croisés.
- **Armes** : gourdin, hache (récolte du bois plus rapide), fusil de chasse et cartouches. **Viande** à faire griller au feu, **peaux** de bêtes.

## Nouveautés 0.4 — Nouveau monde

- **Monde plus réaliste** : continents et océans, grandes chaînes de montagnes, rivières qui naissent en ruisseaux et grossissent jusqu'à la mer, lacs, champs cultivés autour des villages.
- **Vraies localités** : villages le long des routes, bourgs, villes et grandes villes avec rues, barres d'immeubles, quartier d'usines, hôpital, commissariat, école, église, gare.
- **Routes** entre les localités (grandes routes, routes, chemins), avec ponts sur les rivières.
- **22 types de lieux uniques** à découvrir : stations-service, fermes, bases militaires, phares, mines, épaves d'avion…
- **Grande carte façon Day R** (touche M ou toucher la minicarte) : on choisit une destination, on voit la distance, la durée et ce que le trajet coûtera, puis on voyage.
- **Nouveau style** : bâtiments en vue 3/4, personnage à chapka, interface en métal brun avec jauges chiffrées. Le personnage passe derrière les bâtiments et les arbres.
- Les anciennes parties sont conservées : la joueuse et son camp sont replacés sur la terre ferme du nouveau monde.

## Version 0.3 — Survivants
- Survivants à rencontrer (errants ou cachés dans les maisons), dialogue, cadeaux, recrutement.
- Résidents avec traits, compétences et besoins ; tâches au camp (bois, pierre, eau, baies, chantiers).
- Interface téléphone allégée.

## Version 0.2 — Premier refuge
- Construction : abri, coffre, foyer en pierre, collecteur d'eau de pluie, potager (placement, chantier, production).
- Vitesse du temps (pause, ×1, ×2, ×4), pluie, carte des zones explorées.

## Version 0.1 (prototype)
- Monde infini généré à partir d'une graine : relief, climat, forêts, rivières, routes, villes en ruines, cratères contaminés.
- Déplacement au clic ou au toucher, avec calcul de trajet.
- Faim, soif, énergie, santé, maladie ; cycle jour/nuit avec éclairage.
- Fouille des maisons, magasins, voitures, caisses ; récolte de bois, pierres, baies, eau.
- Sac au poids, objets à consommer, fabrication (bandage, couteau, feu de camp, eau bouillie).
- Sauvegarde automatique sur l'appareil, export/import de sauvegarde.
- Installable comme une application (PWA) et jouable hors ligne.

## Commandes
PC : clic pour se déplacer · F fouiller/interagir · E récolter · R dormir · C fabriquer · B construire · M carte · P survivants · I sac · Espace pause · 1-6 objets rapides · Échap fermer.
Téléphone : toucher pour se déplacer, boutons d'action à droite.

## Développement
```
npm install
npm run dev      # serveur local
npm run build    # version de production dans dist/
```
Chaque push sur `main` met le jeu en ligne automatiquement (GitHub Actions → GitHub Pages).

## Structure
- `src/world` : génération du monde (bruit, biomes, villes, lieux) et rendu texturé des chunks
- `src/game` : scène principale, objets, état du joueur, sprites, recherche de chemin
- `src/ui` : interface (HTML/CSS)
- `src/save` : sauvegarde, migrations, export/import
