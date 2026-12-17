# Consignes pour Claude

- Langue : français (code commenté en français, messages de commit en français).
- Jeu : **Forge des Âges** — jeu d'usine et d'automatisation en vue de dessus, à travers les âges (18 âges, de la préhistoire à la Genèse, plus la Voie des arcanes et des civilisations perdues facultatives : voir `AGES.md`, à lire avant de créer un âge ; chaque âge apporte une nouvelle mécanique).
- Avant toute tâche, lire `ROADMAP.md` (référence de ce qui est fait et de ce qui reste). Après chaque livraison, cocher ce qui est terminé et ajouter ce qui a été découvert.
- Piliers non négociables :
  1. **De gros objectifs** : chaque âge a un grand projet en plusieurs étapes (jours/semaines), construit visiblement sur la carte. Pas de petites quêtes quotidiennes.
  2. **On ne perd jamais rien** : les bâtiments s'améliorent sur place, démolir rend tout, pas de remise à zéro.
  3. **Progression qui se sent** : d'abord tout à la main, puis chaque tâche automatisée disparaît ; l'usine change d'aspect à chaque âge.
  4. **Plaisant à manipuler** : retours visuels et sonores, objets qui circulent, poses rapides au doigt.
  5. **L'usine tourne hors ligne** (rattrapage au retour, avec bilan).
- Stack : TypeScript + Phaser 3 + Vite, PWA, GitHub Pages (déploiement à chaque push sur `main`). Jouable sur PC et sur téléphone en paysage (Redmi Note 14 : textures non puissance de 2, voir `paintGround`).
- Systèmes en place : schéma puis « Construire », bâtisseurs (chantiers), machines par rangs qui se remplacent sur place (pas d'améliorations par niveau), greniers qui agrandissent le camp, arbre du savoir en rangs, payé en ressources sans attente (le surplus du camp va à la découverte choisie), branche Chef (vitesse, vue, radeau, cheval), brouillard + chef du clan qui suit la caméra (bloqué par montagne et eau profonde) + lieux, montagnes, camp en niveaux qui donne le territoire, carrefours et réserves, population (villageois = bâtisseurs, logements, baies, famine ; `POP`), portée des bâtisseurs depuis le camp ou une maison (`BUILDER_RANGE`), ruines 3 × 3 à restaurer (`PLACES`), chemin du chef en A* (`findPath`), bâtiments sur plusieurs cases (`size` pour un carré, `shape` pour une forme spéciale qui tourne ; toujours passer par `footprint(type, dir)` / `sim.tiles(type, x, y, dir)`). Le joueur aime l'esprit Mindustry / Factorio. Phaser est allégé via `src/vendor/phaser-lite.js` (ajouter ici tout nouvel objet Phaser utilisé). Le sol peint est gardé en IndexedDB (`groundCache.ts` : changer `VERSION` si le dessin du sol change).
- Âges faits : préhistoire (Feu sacré), bronze (Grande Forge), fer (Cité fortifiée, mécanique de la chaleur : `heat` des fourneaux), empires (Grand Aqueduc, mécanique de l'eau : `waterOut` / `water`, réseaux calculés dans `computeWater`, pain = `POP.breadMeals` repas). Une veine de montagne s'ouvre avec son âge (`VEIN_AGE`) ; tout nouveau gisement se pose seulement sur des cases que l'ancienne génération laissait vides. Les rangs du savoir sont par âge (`AGE_RANKS`), le camp a un niveau par âge (`CAMP_LEVELS`), le chef une vitesse par âge (`HERO`).
- Contraintes : tout gratuit, monde déterministe (graine), sauvegardes versionnées avec migrations (ne jamais casser une ancienne partie).
- Vérifier avec `npm run build` avant chaque push.
- L'ancien jeu (survie type Day R) est conservé dans la branche `ancien-jeu-day-r`.
