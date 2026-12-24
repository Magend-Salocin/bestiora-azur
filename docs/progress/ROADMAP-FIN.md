# Roadmap de fin de développement

Ce qui reste avant de considérer Bestiora Azur comme terminé, après la recette automatique du 2026-12-24 (version 1.2.0). Le détail de chaque prompt est dans [PROGRESS.md](PROGRESS.md).

Déjà réglé : écoute des 18 pistes, licence (tous droits réservés), nom dans les crédits (Berger Nicolas).

## Étapes

| # | Étape | Qui | Dépend de | Statut |
|---|---|---|---|---|
| 1 | Test de l'installeur Windows | Nicolas | rien | à faire |
| 2 | Génération des 5 images de portraits | Nicolas | rien | à faire |
| 3 | Conversion et branchement des portraits | Claude | 2, image par image | à faire |
| 4 | Construction et test du `.dmg` macOS | Nicolas, Claude | un Mac ou GitHub Actions | à faire |
| 5 | Recette humaine | Nicolas | 3 | à faire |
| 6 | Corrections de la recette | Claude | 5 | à faire |
| 7 | Version finale 1.3.0 | Claude, puis Nicolas | 6 | à faire |

Les étapes 1, 2 et 4 peuvent avancer en parallèle.

## 1. Installeur Windows

Fichiers : `dist/Bestiora Azur-Setup-1.2.0.exe` et `dist/Bestiora Azur-1.2.0-portable.exe` (reconstruire avec `npm run dist` si besoin).

- [ ] Lancer l'installeur : SmartScreen avertit (installeur non signé), « Informations complémentaires » puis « Exécuter quand même ».
- [ ] Changer le dossier d'installation, puis installer.
- [ ] Raccourcis du bureau et du menu Démarrer : icône du jeu, nom « Bestiora Azur ».
- [ ] Lancer le jeu : écran titre, NOUVELLE PARTIE, sauvegarder, quitter, relancer, CONTINUER.
- [ ] Désinstaller (Paramètres, Applications) : le dossier d'installation disparaît, `%APPDATA%\Bestiora Azur\save.json` reste.
- [ ] Réinstaller : la partie est retrouvée.
- [ ] Version portable : se lance sans installation et lit la même sauvegarde.

Me signaler toute anomalie avec une capture. Ce test sera refait rapidement sur la version 1.3.0 (étape 7).

## 2 et 3. Portraits

30 portraits sont encore assemblés par le code (champions, Gardiens, Syndicat Opale, rivale, Pr Morvan, classes de ville, vues de dos).

- Nicolas : les 5 images de [IMAGES-A-GENERER.md](../world-building/characters/IMAGES-A-GENERER.md), avec ChatGPT, déposées une par une dans `docs/world-building/characters/references/`.
- Claude, à chaque image : conversion en 48 × 48, branchement des nouvelles classes (Maraîchin, Horloger, Cataphile, Lieutenant), atlas, planche dans les 6 palettes, captures en combat, suivi dans [TODO-portraits.md](../world-building/characters/TODO-portraits.md).
- Claude, après la dernière image : finitions du lot 7 de [TODO-portraits.md](../world-building/characters/TODO-portraits.md) (retrait du générateur de portraits assemblés, planche complète, documentation).
- Décision de Nicolas avant l'image 4 : provinces des 4 Gardiens, ou génération telle quelle.

## 4. Installeur macOS (`.dmg`)

electron-builder ne construit le `.dmg` que sur macOS. Deux possibilités :

- Un Mac : `npm install`, puis `npm run dist` produit `dist/Bestiora Azur-1.2.0.dmg`.
- Sans Mac : un workflow GitHub Actions sur une machine macOS construit le `.dmg` et le met à disposition en téléchargement. Claude l'écrit ; il faut un push sur GitHub pour le lancer.

Test sur un Mac :

- [ ] Ouvrir le `.dmg`, glisser l'application dans Applications.
- [ ] Premier lancement : Gatekeeper refuse (application non signée), clic droit sur l'application puis « Ouvrir ».
- [ ] Même parcours que Windows : partie, sauvegarde, relance (`~/Library/Application Support/Bestiora Azur/`).

## 5 et 6. Recette humaine

Suivre [RECETTE.md](../RECETTE.md) sur la version qui contient les portraits : cases non cochées, zone par zone puis système par système. Noter chaque anomalie avec la carte, la position (menu debug `F1` en `npm run dev`) et une capture. Claude corrige par lots, avec un test de non-régression pour chaque bug de logique.

## 7. Version finale 1.3.0

- Claude : version 1.3.0, `npm run validate`, `npm test`, `npm run audit`, `npm run autoplay` pour les 3 starters, `npm run atlas`, `npm run dist`, PROGRESS.md, commit.
- Nicolas : test rapide de l'installeur 1.3.0 (étape 1 abrégée : installer, lancer, charger la partie).

## Gardé pour plus tard

Hors de cette roadmap, à reprendre si l'envie vient :

- AppImage Linux (se construit sur Linux ou macOS, même méthode que l'étape 4).
- PNJ 3, lot 7 : animations des attaques par type.
- Luminas : familles `condition` et `special`, nouveaux effets `status_power`, `low_hp_foe`, `low_hp_self`, `first_turn`.
- Portraits, lot 8 : sprites de carte aux couleurs des nouvelles tenues.
- Les 10 visages des grilles `lot-3.png` à `lot-5.png` qui n'ont pas de classe.
