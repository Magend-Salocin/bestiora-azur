# Refonte de l'interface

Document de référence de la refonte graphique de l'interface de Bestiora Azur : audit, charte, maquettes et suivi. En cas d'écart avec [ART_DIRECTION.md](ART_DIRECTION.md) sur l'interface, ce document prime.

Objectif : une identité visuelle propre au jeu, la même sur tous les écrans du périmètre, sans changer les contraintes techniques (160 × 144, 4 teintes, police 8 × 8, 5 palettes).

## Suivi des lots

| Lot | Contenu | État |
|---|---|---|
| 0 | Audit, grammaire commune, directions, découpage. Captures « avant » : `npm run screenshots -- --ui` | Fait, à valider |
| 1 | Prototype de la direction retenue sur 3 écrans (menu Start, fiche, Luminas), en captures | |
| 2 | Composants : cadres, bandeau de titre, barre d'aide, glyphes de touches, onglets, listes, indicateurs de défilement, états vides ; atlas ; tests | |
| 3 | Menus de l'équipe : Start, équipe, fiche (6 pages), attaques, sac | |
| 4 | Collections et services : bestiaire, Luminas, liens de l'équipe, boîtes, boutique, carte de dresseur, carte de la région | |
| 5 | Options, juke-box, sauvegarde | |
| 6 | Entrée et fin : titre, introduction, choix du starter, saisie du nom, évolution, salle d'honneur, crédits, diplôme | |
| 7 | `check-text`, contrôles tactiles, captures « après », documentation | |

## Périmètre

| Inclus | Exclus |
|---|---|
| Menus hors combat, écrans d'entrée et de fin | Combat (HUD, menus d'action, sac de combat), monde, boîte de dialogue et OUI/NON (voir décision R2) |

## 1. Audit

Captures de l'état actuel : [interface-rendus](interface-rendus/) (27 écrans, `npm run screenshots -- --ui`).

### Trois familles de mise en page

| Famille | Écrans | Particularités |
|---|---|---|
| Plein écran sans cadre | Équipe, fiche pages 5 et 6, Luminas, liens de l'équipe, carte de la région | Texte collé aux bords (x = 0, y = 0), titre sans séparation du contenu |
| Panneaux encadrés empilés | Fiche pages 1 à 4, sac, bestiaire, carte de dresseur, options, saisie du nom, salle d'honneur, diplôme | Numéro de page hors du cadre, hauteurs de panneaux variables |
| Fenêtre sur la carte | Menu Start, boutique, boîtes | Cohérentes entre elles |

### Écarts relevés

| Sujet | Constat | Exemples |
|---|---|---|
| Titres | Six traitements : texte nu en haut à gauche, texte encadré, guillemets, centré dans un cadre, inversé (onglets), absent | « LUMINAS 4/80 », « CHOISIS TA BESTIOLE », « « OBJETS » », « Salle d'honneur », options, fiche |
| Aide aux touches | Formulations différentes, souvent absente | « A détail   B retour », « A : détails », « ◆ actif   A : détails », « SELECT : ONGLET », « Flèches : choisir » |
| Casse | Menus en capitales, titres et invites en casse de phrase, sans règle | « ACHETER », « Boîte 1 », « Ton nom ? » |
| Marges | 0 px sur les écrans sans cadre, 8 px dans les cadres | Luminas, liens de l'équipe |
| Hauteur de ligne | 8, 12 ou 16 px selon l'écran | Menus de la boutique (12), listes (16), attaques de la fiche (8) |
| Défilement | `▼` de la police ou flèche dessinée | Luminas, `ListMenu` |
| Espace vide | Moitié inférieure vide | Équipe (3 bestioles), Luminas, liens de l'équipe |
| Ton | « APPUYEZ SUR START » au vouvoiement, le jeu tutoie | Titre |

### Défauts à corriger au passage

- Fiche, page 4 : les noms longs (« Ronde du Feu ») chevauchent les PP ; « PRÉC. 100 » touche le bord du cadre.
- Diplôme : « Pr Morvan 04/12/2026 » déborde du cadre intérieur.
- Bestiaire : « VUS 7 PRIS 4 » sous le cadre, collé au bord.
- Équipe : la fenêtre « Quelle bestiole ? » laisse 4 lignes vides au-dessus.

### Ce qui fonctionne

- Le curseur `▶`, les barres de PV, les icônes de famille (liens, Luminas), les sprites de bestioles.
- Les onglets inversés des options : seul écran qui sépare clairement titre et contenu.
- Les fenêtres sur la carte (Start, boutique, boîtes) : lisibles et cohérentes.

## 2. Grammaire commune

Règles valables quelle que soit la direction retenue (section 3).

### Anatomie d'un écran

```
y   0 ┌ Bandeau : titre à gauche, compteur ou page à droite (16 px)
y  16 │ Contenu : lignes de 16 px, marge de 8 px
y 128 │ Ligne d'état facultative (8 px) : avertissement, porteur…
y 136 └ Barre d'aide : 2 actions au plus (8 px)
```

- Un écran plein a toujours un bandeau et une barre d'aide. Une fenêtre sur la carte n'en a pas.
- Marge intérieure de 8 px ; aucun texte à x = 0 ou y = 0.
- Listes : 16 px par ligne, 7 lignes visibles au plus avec bandeau et barre d'aide.
- Nombres alignés à droite, colonnes fixes par écran.

### Textes

| Élément | Casse | Exemple |
|---|---|---|
| Titre de bandeau, entrée de menu | Capitales | `LUMINAS`, `ACHETER` |
| Invite, nom propre, contenu | Casse de phrase | `Quelle bestiole ?`, `Bravoure` |
| Barre d'aide | Glyphe de touche + verbe à l'infinitif | `Ⓐ équiper  Ⓑ retour` |

- Glyphes de touche `Ⓐ Ⓑ` (8 × 8, nouveaux) au lieu de « A : ». `◀▶` pour changer de page ou d'onglet.
- Tutoiement partout, titre compris (« Appuie sur START »).

### États

- Sélection : `▶` dans la marge de gauche, identique partout.
- Défilement : `▲` et `▼` de la police, à droite, en haut et en bas de la liste.
- Liste vide : une ligne en casse de phrase à la place de la première ligne (« Aucune Lumina. »).
- Pages : `◀ 2/6 ▶` dans le bandeau.

## 3. Directions

Trois propositions de nouvelle identité. Toutes respectent la grammaire de la section 2 ; elles diffèrent par les cadres, le bandeau et la sélection. Maquette commune : la collection de Luminas.

### A. Carnet de naturaliste (recommandée)

Le bestiaire et le folklore donnent le thème : pages de carnet, bandeau inversé (teinte 3, texte clair) comme une étiquette, cadre fin à coins arrondis, séparateurs en pointillés. Les pages de la fiche deviennent des onglets en haut, comme les options.

```
█ LUMINAS ███████████ 4/80 █
│                          │
│▶⚔ Bravoure     ★     12  │
│ ⚔ Perçant      ○     10  │
│ ⛨ Écorce       ★     12  │
│ ✚ Sève Douce   ○     20  │
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
│                          │
└ Ⓐ détail      Ⓑ retour ──┘
```

### B. Cartouches

Fenêtres à double trait, titre incrusté dans le trait du haut, fond en teinte 1 hors des fenêtres. Proche de l'existant, plus ornementé.

```
░░╔═ LUMINAS ═══════ 4/80 ═╗░
░░║▶⚔ Bravoure     ★    12 ║░
░░║ ⚔ Perçant      ○    10 ║░
░░║ ⛨ Écorce       ★    12 ║░
░░║ ✚ Sève Douce   ○    20 ║░
░░╚════════════════════════╝░
░░ Ⓐ détail      Ⓑ retour   ░
```

### C. Aplats

Pas de cadre : zones de teinte pleine (bandeau en teinte 2, contenu en teinte 0), sélection par une barre inversée sur toute la ligne au lieu de `▶`. La plus moderne, la plus éloignée de l'existant ; la barre inversée doit être vérifiée dans les 5 palettes.

```
▓ LUMINAS ▓▓▓▓▓▓▓▓▓▓▓▓ 4/80 ▓
█⚔ Bravoure     ★      12  █
 ⚔ Perçant      ○      10
 ⛨ Écorce       ★      12
 ✚ Sève Douce   ○      20

▓ Ⓐ détail      Ⓑ retour   ▓
```

## 4. Points d'intégration

| Besoin | Fichier | Intégration |
|---|---|---|
| Cadres | `src/ui/window-frame.js`, `src/gfx/sources/ui/frame.js` | Variante de cadre ; l'actuel reste pour le combat et les dialogues selon R2 |
| Bandeau, barre d'aide, onglets | `src/ui/components/` (nouveau `screen-chrome.js`) | Remplacent les `drawHeader`, pieds de page et `clear` propres à chaque écran |
| Listes | `src/ui/components/list-menu.js`, `LuminaList` | Une seule liste défilante, réutilisée par Luminas, liens, bestiaire, sac |
| Glyphes | `src/gfx/font-glyphs.js` | `Ⓐ Ⓑ ◀ ▲` |
| Textes | `src/data/texts/` | Titres et aides en données, vérifiés par `check-text` |
| Captures | `src/debug/capture-ui.js` | Mêmes 27 écrans avant et après |

## Décisions à prendre

| # | Sujet | Options |
|---|---|---|
| R1 | Direction | A (recommandée), B ou C, section 3 |
| R2 | Boîte de dialogue et OUI/NON | Elles s'affichent par-dessus les menus refaits. Garder l'ancien cadre (incohérent sur les nouveaux écrans) ou leur appliquer le nouveau cadre seulement, sans toucher au combat (recommandé) |
| R3 | Glyphes de touche `Ⓐ Ⓑ` | Nouveaux glyphes (recommandé) ou texte « A » et « B » |
