# Refonte de l'interface

Charte de l'interface de Bestiora Azur hors combat : audit de départ, décisions, grammaire, composants et suivi. En cas d'écart avec [ART_DIRECTION.md](ART_DIRECTION.md) sur l'interface, ce document prime. Les rendus avant / après, écran par écran, sont dans [INTERFACE-PROPOSITION.md](INTERFACE-PROPOSITION.md).

Objectif : une identité visuelle propre au jeu, la même sur tous les écrans du périmètre, sans changer les contraintes techniques (160 × 144, 4 teintes, police 8 × 8, 5 palettes).

## Suivi des lots

| Lot | Contenu | État |
|---|---|---|
| 0 | Audit, grammaire commune, directions, découpage, captures « avant » | Fait |
| 1 | Direction retenue : A, Carnet de naturaliste | Fait |
| 2 | Composants (`chrome.js`, `scroll-list.js`), glyphes `Ⓐ Ⓑ ◀ ▲ Œ` et capitales accentuées, tests | Fait |
| 3 | Menu Start, équipe, fiche (6 pages), attaques, sac | Fait |
| 4 | Bestiaire (liste, fiche, zones), Luminas, liens de l'équipe, boîtes, boutique, carte de dresseur, carte de la région | Fait |
| 5 | Options, juke-box, sauvegarde | Fait |
| 6 | Titre, introduction, choix du starter, saisie du nom, évolution, salle d'honneur, crédits, diplôme | Fait |
| 7 | `check-text`, captures « après », documentation | Fait. Reste : recette en jeu, contrôles tactiles, les 5 palettes (voir [INTERFACE-PROPOSITION.md](INTERFACE-PROPOSITION.md#reste-à-faire)) |

## Périmètre

| Inclus | Exclus |
|---|---|
| Menus hors combat, écrans d'entrée et de fin, boîte de dialogue et OUI/NON hors combat | Combat (HUD, menus d'action, sac de combat, dialogues de combat), rendu du monde |

## Décisions

| # | Sujet | Décision |
|---|---|---|
| R1 | Direction | A, Carnet de naturaliste (section 3) |
| R2 | Boîte de dialogue et OUI/NON | Nouveau cadre hors combat. Le combat garde son cadre : il passe `frame` à la boîte de dialogue, `drawWindowFrame` reste pour lui |
| R3 | Touches | Glyphes `Ⓐ Ⓑ` (8 × 8) au lieu de « A : » |

## 1. Audit de départ

Captures de l'état d'avant : [interface-rendus](interface-rendus/) (27 écrans, figées au commit de l'audit).

### Trois familles de mise en page

| Famille | Écrans | Particularités |
|---|---|---|
| Plein écran sans cadre | Équipe, fiche pages 5 et 6, Luminas, liens de l'équipe, carte de la région | Texte collé aux bords (x = 0, y = 0), titre sans séparation du contenu |
| Panneaux encadrés empilés | Fiche pages 1 à 4, sac, bestiaire, carte de dresseur, options, saisie du nom, salle d'honneur, diplôme | Numéro de page hors du cadre, hauteurs de panneaux variables |
| Fenêtre sur la carte | Menu Start, boutique, boîtes | Cohérentes entre elles |

### Écarts relevés

| Sujet | Constat |
|---|---|
| Titres | Six traitements : texte nu, encadré, entre guillemets, centré, inversé (onglets), absent |
| Aide aux touches | « A détail   B retour », « A : détails », « SELECT : ONGLET », « Flèches : choisir », souvent absente |
| Casse | Menus en capitales, titres et invites en casse de phrase, sans règle |
| Marges | 0 px sur les écrans sans cadre, 8 px dans les cadres |
| Hauteur de ligne | 8, 12 ou 16 px selon l'écran |
| Défilement | `▼` de la police ou flèche dessinée |
| Ton | « APPUYEZ SUR START » au vouvoiement alors que le jeu tutoie |

Défauts corrigés : chevauchement nom / PP sur la page 4 de la fiche, « PRÉC. 100 » contre le bord, date du diplôme hors du cadre, compteurs du bestiaire sous le cadre, fenêtre « Quelle bestiole ? » à moitié vide, « Capturez-la » au vouvoiement.

## 2. Grammaire commune

### Anatomie d'un écran plein

```
y   0  Bandeau : étiquette sombre (teinte 3), titre en capitales à gauche, compteur ou page à droite
y  14  Filet clair (teinte 2) sous le bandeau
y  24  Contenu : lignes de 16 px, marges de 8 px, 7 lignes au plus
y 120  Ligne d'état facultative (liste ramenée à 6 lignes) : avertissement, invite, compteurs
y 132  Filet pointillé
y 136  Barre d'aide : une action à gauche, une à droite
```

- Un écran plein a un bandeau et une barre d'aide. Une fenêtre sur la carte (menu Start, boutique, boîtes, sauvegarde) est un panneau, sans bandeau ni aide. Exception assumée : la boîte du PC porte un bandeau, car ses menus couvrent la largeur.
- Aucun texte à x = 0 ou y = 0 ; marge de 8 px.
- Nombres alignés à droite contre la marge (x = 152).
- Les écrans très graphiques (carte de la région, juke-box, crédits, diplôme, salle d'honneur) gardent leur mise en page propre mais reprennent le bandeau, les étiquettes et la barre d'aide.

### Textes

| Élément | Casse | Exemple |
|---|---|---|
| Bandeau, étiquette de panneau, entrée de menu | Capitales (`titleText`) | `LUMINAS`, `SALLE D’HONNEUR`, `ACHETER` |
| Invite, contenu, valeurs | Casse de phrase | `Quelle bestiole ?`, `Bravoure`, `Vus 7   Pris 4` |
| Barre d'aide | Glyphe de touche + verbe court | `Ⓐ détail`, `Ⓑ retour`, `◀▶ page` |

- Deux actions au plus, et au moins un blanc entre elles : 17 caractères à deux. Un test le vérifie (`tests/interface-chrome.test.js`).
- Tutoiement partout, titre compris (« APPUIE SUR START »).
- Tout nom mis en capitales doit avoir ses glyphes : `É È Ê Ë À Â Î Ï Ô Ù Û Ç Œ` existent. Un test parcourt bestioles, lieux et Luminas.

### États

| État | Rendu |
|---|---|
| Sélection dans un menu texte | Surligneur (bande en teinte 1) + `▶` dans la marge |
| Sélection dans une liste à icônes | Surligneur seul (l'icône occupe la marge) |
| Défilement | `▲` et `▼` dans la marge de droite (x = 153), à hauteur de la première et de la dernière ligne visibles |
| Pages | `◀2/6▶` à droite du bandeau |
| Liste vide | Une phrase en teinte 2 à la place de la première ligne (« Poche vide. ») |
| Élément indisponible | Texte en teinte 2 (`-----` dans le bestiaire, attaque nouvelle non sélectionnable) |
| Avertissement | Ligne d'état (« Capacité dépassée ! ») |

## 3. Direction retenue : Carnet de naturaliste

Le bestiaire et le folklore donnent le thème : pages de carnet, bandeau comme une étiquette collée, panneaux fins aux coins coupés avec une ombre portée d'un pixel, filets pointillés, surligneur pour la sélection.

```
█ LUMINAS ███████████ 4/80 █
                            
 ▒⚔Bravoure     ★      12▒  
  ⚔Perçant      ○      10   
  ⛨Écorce       ★      12   
  ✚SèveDouce    ○      20   
                            
 ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  
 Ⓐ détail         Ⓑ retour  
```

Directions écartées : B, Cartouches (doubles traits, proche de l'existant, plus chargé) ; C, Aplats (sans cadre, barre inversée, risquée dans les 5 palettes).

## 4. Composants

| Composant | Fichier | Rôle |
|---|---|---|
| Constantes de mise en page | `src/ui/components/chrome.js` | `MARGIN`, `CONTENT_TOP`, `ROW_HEIGHT`, `MAX_ROWS`, `STATUS_Y`, `RULE_Y`, `HELP_Y`, `LINE_COLUMNS` |
| `clearScreen`, `drawTitleBar`, `pageMark` | `chrome.js` | Fond papier, bandeau, repère de page |
| `drawHelpBar`, `drawStatusLine`, `drawRule` | `chrome.js` | Barre d'aide, ligne d'état, filet pointillé |
| `drawPanel(…, { label })`, `drawLabel` | `chrome.js` | Panneau avec ombre et étiquette sombre facultative ; remplace `drawWindowFrame` hors combat |
| `drawHighlight`, `drawSelection`, `drawScrollMarks` | `chrome.js` | Surligneur, surligneur + `▶`, marques de défilement |
| `drawDetailScreen`, `drawCentered`, `titleText` | `chrome.js` | Écran de détail d'un élément de liste, texte centré, capitales françaises |
| `ScrollList` | `src/ui/components/scroll-list.js` | Liste défilante (index, décalage, son du curseur, surligneur, marques) : Luminas, liens de l'équipe |
| `ListMenu` | `src/ui/components/list-menu.js` | Menus texte ; panneau par défaut, `framed: false` pour une liste posée sur la page (sac) |
| Glyphes | `src/gfx/font-glyphs.js` | `Ⓐ Ⓑ ◀ ▲ Œ` et les capitales accentuées |
| Captures | `src/debug/capture-ui.js` | `npm run screenshots -- --ui` : 29 écrans dans `interface-proposition/` |

`drawWindowFrame` (`src/ui/window-frame.js`) reste celui du combat et des outils de debug.
