# Consignes pour Claude

- Langue : français (code commenté en français, messages de commit en français).
- Avant toute tâche, lire `ROADMAP.md` : c'est la liste de référence de ce qui est fait et de ce qui reste.
  Après chaque livraison, cocher ce qui est terminé et ajouter ce qui a été découvert en route.
- Document de conception (vision, systèmes, interface, direction artistique) : Claude Doc
  https://claude.ai/artifact/4UK6oiRxdSEVbJrhR4ZsT1 (onglet « Mon jeu — conception »).
- Stack : TypeScript + Phaser 3 + Vite, PWA, GitHub Pages (déploiement à chaque push sur `main`).
- Contraintes : tout gratuit, jouable sur PC et téléphone en paysage, monde procédural déterministe (graine),
  sauvegardes versionnées avec migrations (ne jamais casser une ancienne partie).
- Vérifier avec `npm run build` avant chaque push.
