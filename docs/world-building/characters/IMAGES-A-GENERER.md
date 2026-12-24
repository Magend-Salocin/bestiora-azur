# Portraits : images à générer

To-do de Nicolas pour finir les portraits de combat : 5 images à générer dans ChatGPT, soit les 30 portraits encore assemblés par le code. Le suivi portrait par portrait reste dans [TODO-portraits.md](TODO-portraits.md) ; les prompts individuels, si une case d'une grille rate, dans [references-portraits.md](references-portraits.md).

Une grille de 8 personnages par image : c'est ce qui a marché pour `lot-2.png`, et l'import sait couper une grille (`--grid 4x2`).

## Déroulé pour chaque image

1. Ouvrir une nouvelle conversation ChatGPT, joindre `references/lot-2.png` comme image de style et coller le prompt de la grille.
2. Contrôler l'image (liste plus bas). Si un seul personnage rate, demander « refais seulement le personnage n° X, garde les autres » plutôt que tout régénérer.
3. Enregistrer l'image dans `docs/world-building/characters/references/` sous le nom indiqué.
4. Me dire « grille X déposée » : je convertis, branche les classes, régénère l'atlas, la planche et les captures, et coche [TODO-portraits.md](TODO-portraits.md).

## Les 5 images

- [ ] 1. `grille-metiers-ville.png` : Motard, Maraîchin, Horloger, Cataphile, Scientifique, Chercheuse, Gentleman, Dame
- [ ] 2. `grille-intrigue.png` : Dresseur, Dresseuse, Sbire Opale, Sbire Opale (femme), Lieutenant, Corvin, la rivale, Pr Morvan
- [ ] 3. `grille-champions.png` : Brune, Garance, Maël, Sélène, Aubin, Ysolde, Lazare, Anselme
- [ ] 4. `grille-gardiens.png` : Aldebert, Ségolène, Florimond, Mathilde
- [ ] 5. `grille-dos.png` : joueur et joueuse, vus de dos

Avant l'image 4 : les Gardiens n'ont pas de province (leur description part de leur type, voir [references-portraits.md](references-portraits.md), lot 6). Me donner leurs provinces si tu en veux, sinon générer tel quel.

## Prompts

Coller le bloc entier. Le style est commun aux 5 images, seule la liste change.

### 1. `grille-metiers-ville.png`

```
Retro 16-bit RPG character portraits, pixel art style, matching the style of the attached reference image.
A grid of 4 columns and 2 rows: 8 separate characters, one per cell, all at the same scale, with a clear gap of empty background between them, nobody overlapping a neighbor.
Each character: bust shot from the top of the head to the waist, head in the upper third of the cell with a small margin above, three-quarter view turned toward the left of the image, looking at the viewer, the work tool held in hand, large and readable.
Monochrome green palette (Game Boy inspired), 4 to 5 clearly separated values from very light to very dark green, flat cel shading, crisp clusters, light coming from the top left, soft dark outline only on the shadow side. Natural human proportions, expressive faces with detailed eyes, eyebrows, nose and hair, clothes with folds and seams.
Plain uniform very light green background across the whole image, no cell borders, no scenery, no ground shadow, no text, no numbers, no logo, no frame.
Reading order, left to right, top row then bottom row:
1. A biker, leather jacket, open-face helmet and goggles of the 1960s, scarf, gloves.
2. A marsh boatman from the Marais poitevin, beret, waistcoat, long wooden punting pole.
3. A Jura watchmaker, magnifying loupe screwed in one eye, waistcoat, sleeve garters, a pocket watch open in his hand.
4. A Paris catacomb explorer, headlamp on the forehead, worn jacket, rope and an old map.
5. A scientist, round glasses, lab coat over a tie, test tube held up to the light.
6. A woman researcher, hair in a bun, glasses, lab coat, notebook and pencil.
7. An elegant older gentleman, top hat, mustache, three-piece suit, cane with a silver knob.
8. An elegant lady, hat with a ribbon, high-collared dress, gloves, folded fan.
```

### 2. `grille-intrigue.png`

Même bloc de style que l'image 1 (les 7 premières lignes), puis :

```
Reading order, left to right, top row then bottom row:
1. A confident young creature trainer, spiky hair, travel jacket, capture capsule held up in one hand.
2. A confident young woman trainer, long hair, travel jacket, capture capsule held up in one hand.
3. A henchman of an industrial syndicate, grey jumpsuit, helmet, plain diamond-shaped badge without any letter, arms crossed.
4. A woman henchman of an industrial syndicate, grey jumpsuit, helmet, ponytail, plain diamond-shaped badge, hand on the hip.
5. An officer of an industrial syndicate, grey uniform with shoulder boards, cap with a visor, plain diamond-shaped badge, gloved hands.
6. A stern ironworks owner in his sixties, short grey beard, long dark coat, light scarf, gloved hand on a cane.
7. A lively teenage girl, the player's neighbor and rival, short messy hair, travel jacket, confident smirk, capture capsule spinning on a finger.
8. A woman botanist professor, long hair, round glasses, lab coat over a gardening apron, a potted plant in her hands.
```

### 3. `grille-champions.png`

Même bloc de style que l'image 1, puis :

```
Reading order, left to right, top row then bottom row:
1. Fire gym leader, a broad woman blacksmith of a Catalan forge, beret, braid, rolled sleeves, leather apron, flannel sash, sledgehammer on the shoulder.
2. Rock gym leader, a woman quarry worker of the Loire tufa caves, light smock dusted with stone, bandana, stone hammer on the shoulder.
3. Water gym leader, a young Breton seaweed harvester, strong build, striped sailor shirt, rolled trousers, seaweed fork.
4. Electric gym leader, a woman engineer of a northern industrial town, ponytail, glasses, work jacket, large wrench crackling with sparks.
5. Grass gym leader, a Norman apple grower, smock, cap, basket of apples.
6. Wind gym leader, a woman guardian of the Jura ridges, long hair blown by the wind, thick scarf and shawl flying.
7. Shadow gym leader, a Paris catacomb explorer, hooded dark coat, pale face, old lantern.
8. Arcane gym leader, a Savoy crystal hunter, wool sweater with patterns, pompom hat, large crystal in his hand.
```

### 4. `grille-gardiens.png`

Même bloc de style que l'image 1, en remplaçant « A grid of 4 columns and 2 rows: 8 separate characters » par « A single row of 4 separate characters », puis :

```
Reading order, left to right:
1. Steel League guardian, an armored-looking older man, high-collared coat with metal buttons, stern face.
2. Fighting League guardian, an athletic woman, short hair, sleeveless tunic, wrapped forearms, fighting stance.
3. Ice League guardian, a tall man with a white beard, fur-lined mountain coat, frosty breath.
4. Ground League guardian, an older woman, hooded earth-colored cloak, walking staff of gnarled wood.
```

### 5. `grille-dos.png`

```
Retro 16-bit RPG characters seen from behind, pixel art style, matching the style of the attached reference image.
A single row of 2 separate characters, same scale, with a clear gap of empty background between them.
Each character: bust shot from the top of the head to the waist, three-quarter back view turned toward the right of the image, face not visible.
Monochrome green palette (Game Boy inspired), 4 to 5 clearly separated values from very light to very dark green, flat cel shading, crisp clusters, light coming from the top left, soft dark outline only on the shadow side. Natural human proportions, detailed hair, clothes with folds and seams.
Plain uniform very light green background across the whole image, no scenery, no ground shadow, no text, no logo, no frame.
Left to right:
1. A teenage boy, cap, short hair, travel jacket, small rucksack.
2. A teenage girl, sun hat, long hair, travel jacket, small rucksack.
```

## Contrôle d'une image avant de la déposer

- Le bon nombre de personnages, dans l'ordre demandé, aucun qui touche son voisin.
- Tous tournés de trois quarts vers la gauche (vers la droite pour les vues de dos).
- Fond vert clair uni d'un bord à l'autre, sans cadre ni case dessinée.
- Uniquement des verts : aucune autre couleur.
- Accessoires entiers, mains correctes, aucun texte ni lettre sur les insignes.
- Chaque personnage se reconnaît encore en tout petit (dézoomer l'image pour vérifier).
