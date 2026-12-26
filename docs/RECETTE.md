# Recette

Checklist de la recette complète (prompt 13). Les cases cochées sont validées par les outils automatiques ; les autres attendent un testeur humain, avec la manière de vérifier.

## Outils automatiques

| Outil | Ce qu'il valide | Résultat du 2026-12-24 |
|---|---|---|
| `npm run autoplay` | Une partie complète, de NOUVELLE PARTIE aux crédits, sans rendu ni son, avec les vraies cartes, scripts, combats et Luminas | Crédits atteints pour les 3 starters, graines 1 et 2 (6 parties) |
| `npm run audit` | Drapeaux posés jamais lus ; cartes, dresseurs, objets et objets cachés atteignables depuis le départ ; objets de terrain obtenus avant les zones qu'ils ouvrent ; mots interdits dans les fichiers livrés | Aucun problème |
| `npm run validate` | Références entre données, textes dans leur fenêtre, 150 espèces obtenables | Données valides |
| `npm run balance -- --luminas` | Taux de victoire des combats importants (champions, rivaux, lieutenants, Gardiens, Maître) | Voir [LUMINAS.md](design/LUMINAS.md), rapport d'équilibrage |
| `npm run screenshots -- --recette` | Planches de captures (sans son) : 9 écrans clés dans les 6 palettes, zones sombres sans et avec la Lanterne, 4 styles de combat, 9 villes. Voir [Planches visuelles](#planches-visuelles) | Relues le 2026-12-24, aucun défaut |
| `npm test` | Logique pure, dont `tests/recette.test.js` (audit propre, pilote jusqu'au premier badge) | 411 tests |

Le pilote joue moins bien qu'un humain : il choisit ses attaques avec l'IA « smart » des dresseurs, garde une équipe plafonnée comme le modèle d'équilibrage et, après deux défaites contre un dresseur, recrute une bestiole adaptée puis s'entraîne dans la dernière zone. Il lui faut environ 1 400 à 1 600 combats sauvages forcés et il gagne la Ligue vers le niveau 68 à 77. Ses séances d'entraînement tombent sur les pics connus (Brisac, Sélène, Sorel, Corvin à la Forge, Gardiens) ; les chiffres de difficulté de référence restent ceux de `balance-check`.

Le pilote ne lit pas les textes, ne regarde pas l'écran et n'entend rien : tout ce qui est visuel, sonore, tactile ou textuel reste à vérifier à la main.

## Préparer une session de test

- Lancer `npm start` (ou `npm run dev` pour le menu debug `F1`). Pour tester sans son : `node tools/run-electron.js` passe `--mute`.
- Pour tester une zone isolée, le menu debug (`F1`) téléporte et donne objets, badges et bestioles.
- Noter chaque anomalie avec la carte, la position (affichée dans le menu debug) et une capture d'écran.

## Par zone

Pour chaque zone, « entrée et sortie », « dresseurs », « objets » et « scénario » sont validés par l'audit et le pilote. Le testeur vérifie les PNJ (texte lu en entier, sans coupure ni faute), les panneaux, l'apparence des cartes et la musique.

| Zone | Cartes | PNJ | Dresseurs | Objets (cachés) |
|---|---|---|---|---|
| Bourg-Sablon, Hameau-de-Lys, route 1 | 12 | 33 | 6 | 5 (3) |
| Bois Murmurant, routes 2 et 3, Grotte des Cascades | 6 | 7 | 24 | 15 (6) |
| Port-Ondine, Vireval, routes 4 et 5, usine Opale | 19 | 44 | 28 | 12 (7) |
| Cendrelune, route 6, Tour de la Mémoire, tunnel | 13 | 27 | 23 | 13 (9) |
| Haute-Bise, route 7, Falaises de Bise | 11 | 20 | 18 | 7 (7) |
| Marais Gris, route 8 | 4 | 6 | 14 | 8 (7) |
| Ombrecourt, casino, QG Opale | 12 | 35 | 21 | 5 (2) |
| Forge-Ardente, Cœur de la Forge | 8 | 14 | 16 | 7 (6) |
| Routes 9 et 10, Îlots, Bibliothèque engloutie | 5 | 7 | 20 | 11 (8) |
| Givremont, téléphérique | 9 | 14 | 7 | 2 (2) |
| Centrale abandonnée | 1 | 1 | 4 | 4 (1) |
| Col et Grotte des Échos, Citadelle d'Azur, Ligue | 11 | 23 | 16 | 10 (7) |
| Post-jeu : Grotte Boréale, Pic d'Azur | 2 | 2 | 12 | 7 (5) |

### Début

- [x] Chambre, maman (chaussures de course), sortie nord bloquée par le rival jusqu'au premier combat.
- [x] Colis au Comptoir, Bestiaire chez la Pr Morvan, premiers achats.
- [x] Arène de la Roche : 3 dresseurs, Garance, badge Roche.
- [ ] Choix du starter : les 3 fiches s'affichent, le nom du rival se saisit, le rival prend le starter fort contre le nôtre.
- [ ] Hameau-de-Lys et les maisons : textes complets, aucun PNJ coincé dans un mur.

### Bois Murmurant et Grotte des Cascades

- [x] Combat du Syndicat au Bois, rival 2 dans la grotte, sortie vers Port-Ondine.
- [ ] Maison de la route 3 : échange ou cadeau proposé, refus bien géré.

### Port-Ondine et Vireval

- [x] Arène de l'Eau, Maël, badge Eau ; Machette donnée par le jardinier, arbuste coupé vers Vireval.
- [x] Usine Opale, lieutenant Brisac, arène de la Foudre et Sélène, Lanterne de l'ingénieure.
- [ ] Arène de l'Eau : dalles glissantes, aucune case où l'on reste bloqué.
- [ ] Pension de la route 4 : dépôt, reprise, niveaux gagnés.
- [ ] Bateau-musée : textes et panneaux.

### Cendrelune et Tour de la Mémoire

- [x] Arène Flore, Aubin ; rival 3 ; Tour libérée (5 étages), Grappin du gardien.
- [x] Les rochers de l'entrée du tunnel (PNJ `ouvrier_rochers`) bloquent puis libèrent le passage.
- [x] Tunnel obscur : sombre sans FLASH, éclairé avec (planche des zones sombres).
- [ ] Le Grappin n'est demandé par aucune étape du scénario : vérifier qu'il sert bien aux raccourcis annoncés par les PNJ et à la Centrale.

### Haute-Bise et Falaises

- [x] Rival 4 sur la route 7, arène du Vent et Ysolde, Gants de force de l'ancien.
- [x] Lieutenant Gerfaut.
- [ ] Arène du Vent : courants d'air, énigme résoluble, retour possible après une erreur.
- [ ] Coffre de Lumina des Falaises de Bise (celui du Marais Gris).

### Marais Gris et route 8

- [x] Bouée du pêcheur de la maison du marais, accès à la mer (SURF).
- [ ] Lieu secret du Marais Gris : tirage de Lumina reçu une seule fois.

### Ombrecourt

- [x] Quatre braseros, arène de l'Ombre et Lazare ; garde du casino, passage ouvert ; rival 5 et QG Opale vidé ; lieutenant Sorel.
- [x] Arène de l'Ombre : sombre même avec FLASH, comme prévu (`dark: 'always'`, planche des zones sombres).
- [ ] Arène de l'Ombre : chaque brasero allumé éclaire autour de lui.
- [ ] Casino : textes du croupier et des joueurs, garde du fond sans la clé.

### Forge-Ardente

- [x] Arène du Feu et Brune, Corvin dans le Cœur de la Forge, lieutenante Aubane.
- [ ] Cœur de la Forge : textes de Corvin, retour à la ville.

### Mer, Îlots, Bibliothèque engloutie

- [x] Cartes, dresseurs et objets atteignables en SURF (audit).
- [ ] Bibliothèque engloutie : textes de lore, objets cachés.

### Givremont

- [x] Téléphérique (conducteur), arène Arcane et Anselme, rocher à pousser dans la Grotte des Échos.
- [x] Grotte des Échos : sombre sans FLASH, éclairée avec (planche des zones sombres).
- [ ] Grotte des Échos : rocher poussé, puis sortie de carte et retour, sans blocage.

### Centrale abandonnée (optionnelle)

- [x] Atteignable avec le Grappin, 4 dresseurs et 4 objets atteignables (audit).
- [x] Sombre sans FLASH, éclairée avec (planche des zones sombres).

### Ligue

- [x] Citadelle d'Azur, rival 6, 4 Gardiens, Maître, salle d'honneur, crédits.
- [ ] Sauvegarde refusée une fois la porte franchie ; retour à la Citadelle après une défaite, argent divisé par deux.
- [ ] Salle d'honneur : équipe affichée avec ses noms et niveaux.

### Post-jeu

- [x] Grotte Boréale et Pic d'Azur atteignables, dresseurs et objets compris (audit).
- [ ] Azurel niveau 70 et Glacerne niveau 60 : combat, capture, fuite.
- [ ] Revanches des champions : équipes renforcées, Lazare avec liens.
- [ ] Diplôme de la Pr Morvan avec les 150 bestioles (menu debug pour remplir le Bestiaire).

## Par système

### Combat

- [x] Victoire, défaite, capture, évolution, apprentissage d'attaque, argent, Luminas : joués des milliers de fois par le pilote, sans erreur.
- [x] Les 4 styles d'interface (CLASSIQUE, MODERNE, DYNAMIQUE, ÉPURÉE) : menu d'action, barres de PV, bulles (planche des styles de combat).
- [ ] Les 4 styles d'interface : menu des attaques, sac et équipe en combat.
- [ ] Animations des attaques et micro-animations : rien ne reste à l'écran après le combat.
- [ ] Animations par type : chaque motif se lit sur la cible (sabots, bûcher, vague, tiges, feux follets et éclair, glaçons, poing, fiole, menhir, rafales, rond de champignons, essaim, blocs, faux, cloche), y compris quand l'adversaire attaque et dans les 6 palettes.
- [ ] Fuite, Capsule ratée, sac en combat, changement forcé quand une bestiole tombe K.O.
- [ ] Liens : affichage, effets annoncés en combat.

### Menus

- [ ] Menu START : chaque entrée s'ouvre et se ferme avec B.
- [ ] Équipe, fiche (6 pages), attaques, sac, Bestiaire, boîtes, carte de dresseur, carte de la région.
- [ ] Luminas : équiper, retirer, capacité pleine, maîtrise affichée, coffres et lieux secrets reçus une fois.
- [ ] Luminas Condition et Altérations (Traque, Sursaut, Malice et leurs paliers) : icône sablier de la famille Condition, effet ressenti en combat (dégâts accrus sur une cible affaiblie ou quand ses PV sont bas, brûlures et paralysies plus fréquentes).
- [ ] Boutique : achat, vente, argent insuffisant.

### Sauvegarde

- [ ] Sauver, quitter, relancer : position, équipe, Luminas, drapeaux identiques.
- [ ] `save.json` corrompu à la main : `save.bak.json` chargé, message affiché sur l'écran titre.
- [ ] Sauvegarde automatique activée puis coupée (onglet JEU).

### Audio

- [x] Écouter les 18 pistes au juke-box (onglet SON) : boucle sans coupure, volume homogène (fait par Nicolas le 2026-12-24).
- [ ] Effets sonores : menus, combats, capture, évolution.
- [ ] Volume musique et effets à 0 : silence complet.

### Options et affichage

- [x] Les 6 palettes, dont Contraste : texte lisible sur la carte, le dialogue, le menu START, l'équipe, la fiche, le sac, le Bestiaire, les options et le combat (planche des palettes).
- [ ] Les 6 palettes sur les autres écrans, en passant de l'une à l'autre avec SELECT + START pendant la recette.
- [ ] Réduction des flashs : aucun clignotement en combat, reflets de l'eau coupés.
- [ ] Texte instantané.
- [ ] Remappage clavier et manette (onglet TOUCHES), retour aux valeurs par défaut.
- [ ] Plein écran `F11`, redimensionnement : rendu net à l'échelle entière.

### Tactile et web

- [ ] `npm run web` puis un téléphone sur le même Wi-Fi : croix, A, B, START, SELECT.
- [ ] Option TACTILE : AUTO, OUI, NON.
- [ ] Version en ligne : démarrage sans écran de clé, démarrage hors ligne après une première visite.

### Installation

- [ ] Windows : installeur NSIS (`dist/Bestiora Azur-Setup-<version>.exe`), installation, raccourci, lancement, désinstallation qui garde les sauvegardes.
- [ ] Windows : version portable.
- [ ] macOS (`.dmg`) et Linux (AppImage) : à construire et tester sur ces systèmes.

## Planches visuelles

Produites par `npm run screenshots -- --recette` (fenêtre du jeu muette, environ 3 minutes), dans [docs/recette-captures/](recette-captures/). Une capture par case, agrandie 2 fois.

| Planche | Lignes | Colonnes |
|---|---|---|
| [planche-palettes.png](recette-captures/planche-palettes.png) | carte, dialogue, menu START, équipe, fiche, sac, Bestiaire, options, combat | Classique, Azur, Sépia, Gris, Nuit, Contraste |
| [planche-zones-sombres.png](recette-captures/planche-zones-sombres.png) | Tunnel obscur, Centrale abandonnée, Grotte des Échos, arène de l'Ombre | sans la Lanterne, avec la Lanterne et le badge Foudre |
| [planche-styles-combat.png](recette-captures/planche-styles-combat.png) | CLASSIQUE, MODERNE (en haut), DYNAMIQUE, ÉPURÉE (en bas) | |
| [planche-villes.png](recette-captures/planche-villes.png) | les 9 villes, par ordre alphabétique | point d'arrivée en vol, centre de la ville |

Les captures individuelles portent le nom de leur case, par exemple `palette-nuit-sac.png` ou `sombre-tunnel_obscur-avec.png`.

