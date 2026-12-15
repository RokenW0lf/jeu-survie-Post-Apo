# Feuille de route — Forge des Âges

Version en ligne : **0.6 — Bâtisseurs, savoir et exploration**

## 1. Cœur du jeu (prototype)
- [x] Carte procédurale (graine) : sol, eau, arbres, rochers, silex, baies, hautes herbes, glaise ; ressources de départ près du camp
- [x] Récolte à la main en touchant les ressources (+1, son, rebond)
- [x] Extracteurs posés à côté des ressources (plus il y en a autour, plus ils produisent)
- [x] Sentiers tracés au doigt : les objets circulent et arrivent au camp
- [x] Ateliers à recette (2 entrées possibles), tampons d'entrée, sortie orientable
- [x] Améliorations sur place (niveaux 1 à 3 dans cet âge, ×1,6 vitesse), démolition qui rend tout
- [x] Grand projet « Le Feu sacré » en 4 étapes (livraisons, chantier du Cercle de pierres rempli par sentiers, offrandes), visible sur la carte
- [x] Production hors ligne (12 h rattrapées) avec bilan au retour
- [x] Sauvegarde locale, export / import, sons synthétisés, guide pas à pas
- [x] Carrefour (répartit à tour de rôle), fusions par le côté, Réserve tampon
- [ ] Passages souterrains (âge du bronze), ponts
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
- [x] Réserves du camp limitées, agrandissables (5 niveaux, visibles sur le camp)
- [x] Arbre du savoir (4 branches, 23 découvertes, de 1 min à 6 h, une à la fois, avance hors ligne)
- [x] Brouillard, éclaireurs, 6 lieux des anciens à découvrir (bonus permanents ou trésor)
- [x] Optimisation : sol gardé sur l'appareil (IndexedDB), arbres affichés seulement près de la caméra, Phaser allégé (−40 %), pas de flou d'interface, mise à jour des textures seulement quand elles changent
- [ ] Copier-coller de groupes de bâtiments, annuler la dernière action
- [ ] Choisir ce que filtre un carrefour (tri par ressource)

## 2. Les âges (chacun : nouvelles ressources, machines, améliorations sur place, grand projet)
- [x] Préhistoire — le Feu sacré
- [ ] Âge du bronze — le cercle de menhirs (cuivre, étain, fonderie, chariots)
- [ ] Âge du fer — la cité fortifiée
- [ ] Moyen Âge — la cathédrale (moulins à eau, guildes)
- [ ] Steampunk — la première locomotive (vapeur, charbon, rails)
- [ ] Électricité — le dirigeable géant / la centrale
- [ ] Atome, numérique, espace — satellite, puis vaisseau qui quitte la planète

## 3. Monde et durée
- [ ] Carte qui s'agrandit avec les âges (régions à ouvrir, gisements lointains)
- [ ] Grands défis facultatifs (relier deux régions, produire 1 000 lingots/heure, explorer tous les biomes)
- [ ] Monuments décoratifs et embellissement du camp
- [ ] Synchronisation entre appareils
