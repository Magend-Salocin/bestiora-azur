# Proposition de refonte de l'interface : rendus

Rendus de la refonte « Carnet de naturaliste » appliquée à tous les écrans hors combat. La charte (grammaire, composants, décisions) est dans [INTERFACE.md](INTERFACE.md).

Branche : `refonte-interface`. Captures : `npm run screenshots -- --ui` écrit les 29 écrans dans [interface-proposition](interface-proposition/) ; [interface-rendus](interface-rendus/) garde les 27 écrans d'avant la refonte.

![Planche des écrans refaits](interface-planche.png)

## Ce qui est proposé

1. Une seule anatomie pour les écrans pleins : bandeau sombre en haut (titre en capitales, compteur ou page à droite), contenu à 8 px des bords, ligne d'état, filet pointillé et barre d'aide en bas.
2. Un seul panneau pour tout ce qui s'affiche hors combat : trait fin, coins coupés, ombre d'un pixel, étiquette sombre facultative (« SUIVI », « NOTES », « BADGES », « ARGENT »). Les boîtes de dialogue et OUI/NON hors combat l'utilisent aussi ; le combat garde son cadre.
3. Une seule sélection : surligneur clair, avec `▶` dans les menus texte, sans `▶` dans les listes à icônes.
4. Une seule aide aux touches : `Ⓐ` et `Ⓑ` en glyphes, deux actions au plus, verbes courts (`Ⓐ détail`, `Ⓑ retour`, `◀▶ page`).
5. Un seul défilement : `▲` `▼` dans la marge de droite.
6. Un ton : tutoiement partout, capitales accentuées correctes dans les titres (« BOÎTE 1 », « SALLE D’HONNEUR », « CŒUR DE LA FORGE »).

## Avant / après

### Entrée

| Écran | Avant | Après | Changement |
|---|---|---|---|
| Titre | <img src="interface-rendus/ui-title.png" width="240" alt="ui-title"> | <img src="interface-proposition/ui-title.png" width="240" alt="ui-title"> | « APPUIE SUR START » au tutoiement ; menu de titre en panneau avec surligneur. |
| Introduction | <img src="interface-rendus/ui-intro.png" width="240" alt="ui-intro"> | <img src="interface-proposition/ui-intro.png" width="240" alt="ui-intro"> | Boîte de dialogue au nouveau cadre (R2). |
| Choix du starter | <img src="interface-rendus/ui-starter.png" width="240" alt="ui-starter"> | <img src="interface-proposition/ui-starter.png" width="240" alt="ui-starter"> | Bandeau « TON PARTENAIRE 1/3 », fiche du starter en panneau, aide `◀▶ voir` / `Ⓐ valider`. |
| Saisie du nom | <img src="interface-rendus/ui-name.png" width="240" alt="ui-name"> | <img src="interface-proposition/ui-name.png" width="240" alt="ui-name"> | Bandeau, champ en panneau, surligneur sur la grille, aide `Ⓑ efface` / `START fin`. |

### Équipe

| Écran | Avant | Après | Changement |
|---|---|---|---|
| Menu Start | <img src="interface-rendus/ui-start.png" width="240" alt="ui-start"> | <img src="interface-proposition/ui-start.png" width="240" alt="ui-start"> | Panneau à ombre, surligneur + `▶`. |
| Équipe | <img src="interface-rendus/ui-party.png" width="240" alt="ui-party"> | <img src="interface-proposition/ui-party.png" width="240" alt="ui-party"> | Bandeau avec effectif, lignes de 17 px, niveau aligné à droite, invite en ligne d'état. |
| Fiche, identité | <img src="interface-rendus/ui-summary-1.png" width="240" alt="ui-summary-1"> | <img src="interface-proposition/ui-summary-1.png" width="240" alt="ui-summary-1"> | Nom et page dans le bandeau, panneau « SUIVI » (PV, D.O., XP alignés). |
| Fiche, notes | <img src="interface-rendus/ui-summary-2.png" width="240" alt="ui-summary-2"> | <img src="interface-proposition/ui-summary-2.png" width="240" alt="ui-summary-2"> | Panneau « NOTES ». |
| Fiche, stats | <img src="interface-rendus/ui-summary-3.png" width="240" alt="ui-summary-3"> | <img src="interface-proposition/ui-summary-3.png" width="240" alt="ui-summary-3"> | Panneau « STATS », valeurs alignées à droite. |
| Fiche, attaques | <img src="interface-rendus/ui-summary-4.png" width="240" alt="ui-summary-4"> | <img src="interface-proposition/ui-summary-4.png" width="240" alt="ui-summary-4"> | Panneau « ATTAQUES » sans chevauchement, détail de l'attaque en dessous. |
| Fiche, liens | <img src="interface-rendus/ui-summary-5.png" width="240" alt="ui-summary-5"> | <img src="interface-proposition/ui-summary-5.png" width="240" alt="ui-summary-5"> | Lignes sur la page, légende `◆ actif` dans l'aide. |
| Fiche, Luminas | <img src="interface-rendus/ui-summary-6.png" width="240" alt="ui-summary-6"> | <img src="interface-proposition/ui-summary-6.png" width="240" alt="ui-summary-6"> | Points en ligne d'état, légende `★ maîtrisée`. |
| Attaques (oubli, objet PP) | <img src="interface-rendus/ui-moves.png" width="240" alt="ui-moves"> | <img src="interface-proposition/ui-moves.png" width="240" alt="ui-moves"> | Bandeau, surligneur, catégorie et précision en étiquette, 2 lignes de description. |
| Sac | <img src="interface-rendus/ui-bag.png" width="240" alt="ui-bag"> | <img src="interface-proposition/ui-bag.png" width="240" alt="ui-bag"> | Poche et page dans le bandeau, liste posée sur la page, description en panneau. |

### Collections et services

| Écran | Avant | Après | Changement |
|---|---|---|---|
| Bestiaire, liste | <img src="interface-rendus/ui-bestiary.png" width="240" alt="ui-bestiary"> | <img src="interface-proposition/ui-bestiary.png" width="240" alt="ui-bestiary"> | Compteur dans le bandeau, capsule pour les prises, `Vus` / `Pris` en ligne d'état. |
| Bestiaire, fiche | nouvelle capture | <img src="interface-proposition/ui-bestiary-entry.png" width="240" alt="ui-bestiary-entry"> | Nom et numéro dans le bandeau, panneau « NOTES » paginé par `Ⓐ suite`. |
| Bestiaire, zones | nouvelle capture | <img src="interface-proposition/ui-bestiary-zones.png" width="240" alt="ui-bestiary-zones"> | Carte sous le bandeau, lieu dans la barre d'aide. |
| Luminas | <img src="interface-rendus/ui-luminas.png" width="240" alt="ui-luminas"> | <img src="interface-proposition/ui-luminas.png" width="240" alt="ui-luminas"> | Liste défilante commune (`ScrollList`), marges de 8 px. |
| Liens de l'équipe | <img src="interface-rendus/ui-team-links.png" width="240" alt="ui-team-links"> | <img src="interface-proposition/ui-team-links.png" width="240" alt="ui-team-links"> | Même liste, multiplicateur aligné à droite. |
| Boutique | <img src="interface-rendus/ui-shop.png" width="240" alt="ui-shop"> | <img src="interface-proposition/ui-shop.png" width="240" alt="ui-shop"> | Étiquette « ARGENT », menus en panneaux. |
| Boîtes | <img src="interface-rendus/ui-storage.png" width="240" alt="ui-storage"> | <img src="interface-proposition/ui-storage.png" width="240" alt="ui-storage"> | Nom et remplissage de la boîte dans un bandeau. |
| Carte de la région | <img src="interface-rendus/ui-map.png" width="240" alt="ui-map"> | <img src="interface-proposition/ui-map.png" width="240" alt="ui-map"> | Étiquette « CARTE » / « VOL », légende sous un filet, région en teinte 2, `Ⓐ s’y envoler`. |
| Carte de dresseur | <img src="interface-rendus/ui-card.png" width="240" alt="ui-card"> | <img src="interface-proposition/ui-card.png" width="240" alt="ui-card"> | Bandeau, valeurs alignées, panneau « BADGES ». |

### Réglages

| Écran | Avant | Après | Changement |
|---|---|---|---|
| Options | <img src="interface-rendus/ui-options.png" width="240" alt="ui-options"> | <img src="interface-proposition/ui-options.png" width="240" alt="ui-options"> | Onglets dans le bandeau (onglet actif en papier), surligneur, aide selon la ligne. |
| Juke-box | <img src="interface-rendus/ui-jukebox.png" width="240" alt="ui-jukebox"> | <img src="interface-proposition/ui-jukebox.png" width="240" alt="ui-jukebox"> | Morceau en cours dans le bandeau, liste en panneau, aide `Ⓐ jouer`. |

### Fin

| Écran | Avant | Après | Changement |
|---|---|---|---|
| Évolution | <img src="interface-rendus/ui-evolution.png" width="240" alt="ui-evolution"> | <img src="interface-proposition/ui-evolution.png" width="240" alt="ui-evolution"> | Boîte de dialogue au nouveau cadre. |
| Salle d'honneur | <img src="interface-rendus/ui-hall-of-fame.png" width="240" alt="ui-hall-of-fame"> | <img src="interface-proposition/ui-hall-of-fame.png" width="240" alt="ui-hall-of-fame"> | Bandeau, nom en panneau, page et `Ⓐ suite` dans l'aide. |
| Crédits | <img src="interface-rendus/ui-credits.png" width="240" alt="ui-credits"> | <img src="interface-proposition/ui-credits.png" width="240" alt="ui-credits"> | Lieu sur une bande sombre en capitales. |
| Diplôme | <img src="interface-rendus/ui-diploma.png" width="240" alt="ui-diploma"> | <img src="interface-proposition/ui-diploma.png" width="240" alt="ui-diploma"> | Panneau unique et filets, date sur sa propre ligne (ne déborde plus). |
Les captures des Luminas ([luminas-rendus](luminas-rendus/), `-- --luminas`) et des liens ([liens-rendus](liens-rendus/), `-- --links`) sont régénérées dans le nouveau style.

## Garde-fous

| Vérification | Où |
|---|---|
| Les deux actions d'une barre d'aide ne se touchent pas | `tests/interface-chrome.test.js` |
| Tout nom de bestiole, de lieu ou de Lumina mis en capitales a ses glyphes | `tests/interface-chrome.test.js` |
| Les textes tiennent dans leurs fenêtres | `npm run check-text` |
| Les lignes de porteurs (liens) tiennent en 18 colonnes | `tests/links-ui.test.js` |

## Reste à faire

- Recette en jeu de bout en bout (les captures montrent des états figés : vérifier navigation, sons du curseur, écrans enchaînés).
- Contrôles tactiles : vérifier que la surcouche ne masque pas la barre d'aide (y = 132 à 144).
- Les 5 palettes : le surligneur utilise la teinte 1 sous du texte en teinte 3, lisible par construction ; à confirmer à l'œil sur chaque palette.
- Hors périmètre, à décider : appliquer la même charte au combat (HUD, menus d'action, sac de combat).
