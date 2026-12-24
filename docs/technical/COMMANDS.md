# Commandes npm

| Commande | Rôle |
|---|---|
| `npm start` | Lance le jeu |
| `npm run dev` | Lance avec DevTools et menu debug |
| `npm test` | Tests unitaires |
| `npm run atlas` | Régénère `assets/atlas/*.png` et `*.json` |
| `npm run validate` | Valide les données |
| `npm run dist` | Construit les installeurs de la plateforme courante |
| `npm run icon` | Régénère les icônes de l'application |
| `npm run screenshots` | Régénère les captures du README (`-- --links` : écrans des liens dans `docs/design/liens-rendus/` ; `-- --luminas` : écrans des Luminas dans `docs/design/luminas-rendus/` ; `-- --ui` : écrans de l'interface dans `docs/design/interface-proposition/` ; `-- --recette` : planches de la recette dans `docs/recette-captures/`) |
| `npm run balance` | Taux de victoire simulés contre les champions, rivaux et la Ligue (`-- --links 5` : équipes avec liens au niveau 5 ; `-- --luminas` : équipes avec la collection de Luminas attendue, référence des cibles) |
| `npm run autoplay` | Joue le jeu de NOUVELLE PARTIE aux crédits sans rendu ni son, et rapporte chaque blocage (`-- --starter galtza`, `-- --seed 2`, `-- --verbose` : chaque combat) |
| `npm run audit` | Audit de recette : drapeaux orphelins, cartes, dresseurs et objets atteignables, progression des objets de terrain, mots interdits |
| `npm run perf` | Mesure les performances |
| `npm run creature-design -- <module>` | Génère une source de bestiole |
| `npm run planche -- 001-009` | Génère une planche face, dos et icône |
| `npm run check-text` | Vérifie que les textes tiennent dans leur fenêtre |
