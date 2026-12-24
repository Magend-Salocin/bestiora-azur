# Avancement

Chaque session d'implémentation ajoute une entrée en bas de ce fichier : prompt exécuté, ce qui est fait, ce qui reste, décisions prises hors du game design, problèmes connus.

| Prompt | Statut |
|---|---|
| 01 Socle Electron et moteur | fait |
| 02 Graphismes et atlas | fait |
| 03 Données de jeu | fait |
| 04 Moteur de carte | fait |
| 05 Logique de combat | fait |
| 06 Interface de combat | fait |
| 07 Menus et systèmes | fait |
| 08 Audio | fait |
| 09 Monde, partie 1 (arènes 1 à 4) | fait |
| 10 Monde, partie 2 (arènes 5 à 8) | fait (voir « Reste ») |
| 11 Ligue, post-jeu, fin | fait (voir « Reste ») |
| 12 Sauvegarde, finition, packaging | fait |
| 13 Recette complète | fait (recette humaine dans `docs/RECETTE.md`) |
| Bestiaire V2 (150 bestioles dessinées) | fait |
| Micro-animations et styles de combat | fait |
| PNJ 1 Villes, PNJ et dialogues régionaux | fait |
| PNJ 2 Portraits de combat dessinés | en cours (30 portraits, voir `ROADMAP-FIN.md`) |
| PNJ 3 Attaques | fait (lot 7 compris) |
| PNJ 4 Musiques régionales | fait (écoute validée le 2026-12-24) |
| Phase 3, prompt 1 : système de liens | fait (équilibrage à décider) |
| Phase 3 : système de Luminas | fait (lots 0 à 7, recette en jeu dans `docs/RECETTE.md`) |
| Refonte de l'interface hors combat | fait, fusionnée dans `main` (recette en jeu dans `docs/RECETTE.md`) |

## Journal

### 2026-11-12 : prompt 01, socle Electron, moteur et boîte de dialogue

Fait
- Projet : `package.json` (`type: module`), scripts `start`, `dev`, `test` ; `atlas`, `validate`, `dist` affichent « non implémenté » via `tools/not-implemented.js`. Electron 45, electron-builder 26, pngjs 7.
- Electron : fenêtre 640 × 576 redimensionnable, fond noir, sans menu hors dev, `contextIsolation`, `sandbox`, navigation et nouvelles fenêtres bloquées, CSP stricte. `F11` bascule le plein écran. Preload `window.bestiora` : `isDev`, `save`, `load` (canaux IPC `save:write` / `save:read` en stub), `toggleFullscreen`.
- Moteur (`src/engine/`) : constantes, boucle à pas fixe (5 mises à jour max par frame, pause sur perte de focus), rendu 160 × 144 à l'échelle entière mesurée en pixels physiques, entrées clavier + manette avec répétition (300 ms puis 80 ms), pile de scènes avec fondus, tween, timer, RNG mulberry32.
- Graphismes (`src/gfx/`) : 5 palettes, police 8 × 8 en sources texte (accents composés à partir des lettres de base), cache de glyphes par palette.
- UI (`src/ui/`) : `text-layout.js` (pur), cadre de fenêtre en tuiles 8 × 8, `DialogScene` avec `showDialog` et `askYesNo`.
- Démo (`src/demo/demo-scene.js`) : titre, échantillons de glyphes, palette active, dialogue de 3 pages avec question OUI/NON, réponse affichée. `Select` + `Start` change de palette.
- Tests : `rng`, `text-layout`, `font-glyphs`, `scene-manager` (30 tests).
- Vérifié en lançant Electron (normal et `--dev`) avec captures : rendu net à ×4 et après redimensionnement, accents, répétition auto dans OUI/NON, changement de palette, aucun message dans la console.

Reste
- Manette testée uniquement par le code (pas de manette physique pendant la session).
- Remappage des touches : API `setKeyBindings` prête, écran d'options au prompt 07.

Décisions
- `dt` est en secondes partout dans le moteur.
- `blocksInput: false` signifie que la scène du dessous est aussi mise à jour avec les entrées ; une scène bloquante gèle celles du dessous. Pendant un fondu, les scènes reçoivent `IDLE_INPUT`.
- Les fondus décalent les index de palette en 3 paliers (vers noir ou blanc) au lieu d'un fondu alpha, pour rester en 4 teintes. Les caches de bitmaps sont indexés par `getPaletteKey()`, qui inclut le niveau de fondu.
- Police monospace 8 px. Glyphes `PV` et `Nv` sur les caractères privés `GLYPH_HP` (``) et `GLYPH_LEVEL` (``). Majuscules accentuées sur un corps de 5 lignes pour garder l'accent lisible.
- Typographie française : l'espace avant `! ? : ; »` et après `«` devient insécable au découpage, la ponctuation ne commence jamais une ligne.
- Variables de texte inconnues laissées visibles (`{PLAYER}`) pour repérer les oublis.
- Touche B liée à `KeyZ` et `KeyW` (codes physiques) : `Z` annule en QWERTY comme en AZERTY.
- Question OUI/NON : le curseur boucle, ce qui rend la répétition auto visible ; `B` répond NON.
- Electron : `electron/package.json` force CommonJS pour le processus principal et le preload sandboxé, le reste du dépôt est en modules ES. Le script d'installation d'electron est approuvé dans `allowScripts` (npm 11+ le bloque sinon et le binaire n'est pas téléchargé).
- DevTools ouvertes sans activation en dev, sinon le jeu se met en pause au démarrage.

Problèmes connus
- Si la variable d'environnement `ELECTRON_RUN_AS_NODE` est définie (cas de certains terminaux intégrés à VS Code), `npm start` démarre Electron en mode Node et échoue. La supprimer avant de lancer.

### 2026-11-12 : prompt 02, graphismes, générateur de bestioles et atlas PNG

Fait
- Modules purs (Node et navigateur) : `src/gfx/sprite-utils.js` (`parseSprite`, `flipHorizontal`, `validateSprite`, `hashSprite`), `src/gfx/shape-renderer.js` (formes vectorielles → sprite 4 teintes avec contour, contours internes, ombrage bas-droite, reflets), `src/gfx/creature-generator.js`.
- Générateur : 11 plans, 14 caractéristiques, 4 motifs, vues `front` / `back`, déterministe. Une silhouette qui sort du cadre est réduite jusqu'à tenir dans 48 × 48.
- Sources : tuiles (5 tilesets, 160 métatuiles), 39 personnages + `capsule` et `rocher`, 39 portraits + 2 dos, 14 bestioles dessinées, interface.
- `npm run atlas` (`tools/build-atlas.js`) : 5 PNG en gris de référence + JSON, build déterministe, `--keep-edited`. Bestioles depuis `src/data/creatures.js` si présent, sinon `tools/sample-creatures.js` (20 exemples dont 2 lignées).
- Runtime : `src/gfx/atlas.js` (chargement, gris → index, cache par palette limité à 8 entrées par atlas), `src/gfx/draw.js` (`drawSprite`, `drawMetatile`, `getMetatile`), écran de chargement, visionneuse (`Select` depuis la démo).
- Tests : sources, générateur (déterminisme, contour fermé, cadre, symétrie), empaquetage, conversion des gris. 59 tests.
- Vérifié dans Electron : visionneuse sur les 5 atlas et la planche, changement de palette, retouche d'un PNG à la main visible au relancement, `--keep-edited` conserve le PNG retouché, rebuild sans option identique octet par octet à l'original.

Identifiants d'atlas (frame `id` dans les JSON)
- `tiles` : `<tileset>/<metatile>`, animées `<tileset>/<metatile>/<n>`. Tilesets `outdoor`, `town` (hérite de `outdoor`), `indoor`, `cave`, `special`. Bâtiments : `<prefix>_roof_top_l|m|r`, `<prefix>_roof_l|m|r`, `<prefix>_roof_emblem`, `<prefix>_wall_l|wall|wall_r`, `<prefix>_window`, `<prefix>_door` avec `prefix` ∈ `house_a`, `house_b`, `house_c`, `halte`, `comptoir`, `arena`, `lab`. Grands objets en 4 métatuiles `_tl/_tr/_bl/_br` (arbre, table). Liste complète et drapeaux dans `assets/atlas/tiles.json` (`meta.tilesets`).
- `characters` : `<id>/<down|up|left>/<0|1>` (0 = debout, 1 = pas ; droite = gauche en miroir, `flipX`) ; objets `capsule`, `rocher`. Ids : `joueur`, `joueuse`, `rival`, `professeure`, `maman`, `sbire_opale`, `corvin`, les 8 champions (`garance`, `mael`, `selene`, `aubin`, `ysolde`, `lazare`, `brune`, `oswin`), `gardien_1` à `gardien_4`, 18 PNJ (`gamin`, `fillette`, `randonneur`, `pecheur`, `scientifique`, `marin`, `vieil_homme`, `vieille_dame`, `infirmiere`, `vendeur`, `nageur`, `motard`, `dresseuse`, `montagnard`, `ouvrier`, `gentleman`, `campeuse`, `mystique`), `joueur_bouee`, `joueuse_bouee`.
- `trainers` : `portrait/<classe>` et `back/joueur`, `back/joueuse`. Classes : `gamin`, `fillette`, `ecolier`, `randonneur`, `randonneuse`, `campeur`, `campeuse`, `pecheur`, `marin`, `nageur`, `nageuse`, `motard`, `ouvrier`, `scientifique`, `chercheuse`, `dresseur`, `dresseuse`, `montagnard`, `gentleman`, `dame`, `mystique`, `danseuse`, `sbire_opale`, `sbire_opale_f`, plus `rival`, `professeure`, `corvin`, les 8 champions et les 4 gardiens.
- `creatures` : `<espèce>/front`, `<espèce>/back`. `meta.generated` liste les espèces générées, `meta.handDrawn` les 14 dessinées (`fenouillot`, `fenouvert`, `sylvenard`, `braisille`, `fournaise`, `pyrogrue`, `flaquin`, `ondeclat`, `marevor`, `azurel`, `glacerne`, `volcarde`, `fulgorine`, `mirelle`).
- `ui` : `frame/<partie>`, `hp/frame`, `hp/high|mid|low`, `xp/frame`, `xp/fill`, `status/brl|psn|par|som|gel`, `type/<type>` (15, ids sans accent : `metal`), `capsule/full|empty|ko`, `badge/roche|eau|foudre|flore|vent|ombre|feu|arcane`, `icon/<plan>/<0|1>`, `logo/bestiora`, `logo/azur`, `title/azurel`.

Reste
- Prompt 03 : `src/data/creatures.js` doit exporter un tableau (`CREATURES` ou `default`) d'objets `{ id, sprite: { plan, seed, size, features, pattern } }`, puis relancer `npm run atlas`. Les 14 espèces dessinées n'ont pas besoin de `sprite`. `src/data/trainer-classes.js` doit réutiliser les ids de portraits ci-dessus.
- Les noms des 4 Gardiens restent à choisir (prompt 11) ; leurs sprites sont `gardien_1` à `gardien_4`.

Décisions
- Les atlas stockent des métatuiles 16 × 16. Les sources sont écrites en tuiles 8 × 8 répétées (`quad`, `tileRows`), en lignes 16 × 16 ou en formes vectorielles, sans table de tuiles 8 × 8 séparée.
- `town` hérite de `outdoor` (`extends`) : une carte de ville utilise herbe, arbres, eau sans dupliquer les tuiles. `drawMetatile` et `getMetatile` suivent l'héritage.
- Les drapeaux des métatuiles sont copiés dans `tiles.json` : le jeu ne réexécute pas le code des sources au lancement. Drapeau ajouté : `slippery` (sol glacé).
- Les 14 bestioles « à la main » ont été composées forme par forme, retouchées après aperçu, puis figées en lignes de texte dans `src/gfx/sources/creatures/*.js`. Ce texte est la source de référence et se retouche pixel par pixel.
- Personnages : gabarit commun + coiffures (`short`, `spiky`, `long`, `ponytail`, `cap`, `hat`, `bald`, `helmet`, `hood`, `bandana`), tenues (`dress`, `coat`, `shorts`, `swimsuit`), accessoires (`beard`, `backpack`, `glasses`), dans `src/gfx/sources/characters/character-parts.js`.
- Les silhouettes de tous les plans symétriques sont réellement symétriques : les queues des plans symétriques apparaissent derrière le corps (flamme, feuilles, nageoires, piques), pas sur un côté.
- `size` des specs : 1 à 3 (stade d'évolution), échelle 0,62 à 0,98.
- Le cadre de fenêtre est lu depuis `src/gfx/sources/ui/frame.js` par `window-frame.js` (disponible avant le chargement des atlas) et copié dans l'atlas `ui`.
- Glyphe `_` ajouté à la police (les ids de la visionneuse en contiennent).
- Le JSON est lu par `fetch` et le PNG rechargé avec un paramètre anti-cache, ce qui suffit en `file://` (vérifié dans Electron).

Problèmes connus
- Certaines combinaisons générateur peu probables masquent la caractéristique (coquille derrière un fantôme, nageoires derrière les bras d'un golem). À éviter dans les specs du prompt 03.

### 2026-11-12 : prompt 03, données de types, attaques, bestioles et objets

Fait
- `src/data/types.js` : 15 types, icônes `type/<id>`, table commentée relation par relation, `getTypeMultiplier`, `getEffectiveness`. 4 immunités (Normal → Ombre, Foudre → Terre, Toxique → Métal, Terre → Vent), soldes entre −2 et +3.
- `src/data/move-effects.js` : 36 effets fermés, tous utilisés. `src/data/moves.js` : 166 attaques (160 apprenables, 34 de statut, 8 offensives ou plus par type, 6 signatures `exclusiveTo` pour les légendaires et le mythique, `baroud` en `learnable: false` pour le moteur).
- `src/data/creatures.js` : 150 bestioles, `HABITATS`, `CREATURES_BY_ID`. 18 lignées à 3 stades (dont les starters), 34 à 2 stades, 1 lignée à embranchement (Cocolet → Cocomarin / Cocorage par pierre), 20 bestioles sans évolution, 4 légendaires et 1 mythique. Les 5 pierres et 1 évolution par amitié (Toisonnet) sont utilisées.
- `src/data/items.js` (44 objets, effets fermés `ITEM_EFFECTS`), `src/data/trainer-classes.js` (30 classes), `src/data/formulas.js` (stats, `expForLevel`, `levelForExp`).
- `npm run validate` (`tools/validate-data.js`) : vérificateurs indépendants dans `tools/validators/` (ids, types, attaques, bestioles, évolutions, objets, classes, textes), enregistrés dans `tools/validators/index.js`. `tools/forbidden-words.js` : comparaison sans casse ni accents, par mot ou expression entière.
- `npm run bestiary` (`tools/export-bestiary-md.js`) génère `docs/world-building/creatures/BESTIAIRE.md`.
- Atlas régénéré depuis `src/data/creatures.js` : 136 bestioles générées, 14 dessinées. Planche relue face et dos dans l'ordre des numéros : aucun sprite vide ni cassé. Graines de Cristelan et Névéon changées (corps trop sombre pour des bestioles de neige).
- Tests : types (relations connues, contraintes de la section 5), formules de stats et d'XP calculées à la main, évolutions (cycle, niveau décroissant), validateur complet. 77 tests.

Reste
- Les learnsets ont été générés une fois (même logique pour toutes les espèces : attaques du type réparties du niveau 1 aux 50, attaques Normal selon la puissance, 3 attaques de statut), puis figés dans `creatures.js`. À retoucher à la main si l'équilibrage du prompt 05 le demande.
- La planche a été vérifiée sur le PNG de l'atlas, pas dans la visionneuse Electron.

Décisions
- Seul `GAME_DESIGN.md` fait foi pour les bestioles : le bestiaire folklorique (aujourd'hui hors du dépôt, dans `prive/`) est ignoré à la demande de l'utilisateur.
- Répartition : « 15 / 30 / 15 lignées » donne 120 bestioles, pas 150. Retenu : 18 lignées à 3 stades, 34 à 2 stades, 1 embranchement, 20 isolées, 5 légendaires et mythique (78 lignées).
- Champ ajouté `minLevel` sur chaque bestiole : plus bas niveau de rencontre (sauvage ou par évolution). Le validateur s'en sert pour « 4 attaques au niveau de rencontre » ; les tables de rencontres (prompts 09 à 11) doivent le respecter.
- Formules d'XP dans `src/data/formulas.js` (le prompt) au lieu de `src/battle/logic/experience.js` (game design) : rapide `4n³/5`, moyenne `n³`, lente `5n³/4`.
- `power: 0` pour les attaques à dégâts calculés (fixes, niveau, moitié des PV, K.O. direct, riposte). `accuracy: null` = ne rate jamais, `effectChance: null` = effet systématique.
- Légendaires et mythique : numéros 146 à 150, `catchRate` 3, totaux 590 à 680.
- Noms d'objets : les noms français trop marqués d'une franchise existante cités dans le prompt sont remplacés et ajoutés aux mots interdits : Potion Forte, Grande Potion, Potion Totale, Ranimant, Ranimant Max, Panacée, Infusion, Grande Infusion, Sucre d'Orge, Fil d'Ariane, Baume Froid, Dégivrant, Sel d'Éveil, Liniment. Capsule, Potion, Antidote, Répulsif et les pierres du game design sont gardés.
- Noms de bestioles écartés car trop proches d'espèces existantes : Coconet, Larvelle, Lumivelle, Miasmet, Chandelor, Cabrisson (remplacés par Nymphot, Feuillarve, Lumidanse, Pestelet, Lustrombre, Bouquetor).
- Limites d'affichage : nom d'attaque 12, nom de bestiole 10, catégorie 18, nom d'objet 17 (« Capsule Maîtresse »), nom de classe 12 ; descriptions d'attaque 2 lignes, de bestiole et d'objet 3 lignes de 18. Les caractères doivent exister dans la police : pas de majuscules Â, Ê, Î, Ô (attaques « Âcre » renommées « Fiel »).
- Classes de dresseurs : `portrait: null` pour champion·ne et gardien·ne (portrait propre à chaque dresseur), `name: ''` pour le rival. Corvin a la classe `fondateur_opale`.

Problèmes connus
- Aucun.

### 2026-11-12 : prompt 04, moteur de carte, PNJ, dresseurs et scripts

Fait
- Format de carte documenté dans `docs/world-building/maps/MAP_FORMAT.md` : couches en chaînes avec légende par tileset (complétée par carte), motifs 2 × 2 (arbres, tables), `structures` pour les bâtiments, couche `collision` optionnelle (`.` `#` `_`), entités, connexions, rencontres, scripts.
- Modules purs (`src/overworld/`) : `map-loader.js` (légende → métatuiles, drapeaux résolus depuis `tiles.json`), `collision.js` (pas, corniches, eau, bords, ligne de vue), `world.js` (cartes connectées, caméra), `encounters.js`, `actor.js`, `npc.js`, `script-runner.js` (31 commandes, dont `give_badge` en plus de la liste du prompt). `src/state/game-state.js` : drapeaux, sac, équipe, argent, badges, position, Répulsif.
- Scène `OverworldScene` : déplacement case par case (16 frames, course ×2 avec B et les Chaussures), pivot sur appui bref, glace, corniches avec arc et ombre, herbe haute sur les pieds, tuiles animées, grottes sombres, connexions sans transition, warps avec fondu et pas de sortie, PNJ (4 mouvements), panneaux, objets visibles et cachés, déclencheurs, objets de terrain (coupe, poussée, Grappin, surf), dresseurs (« ! », approche, dialogue, combat, drapeau `trainer_<id>`), rencontres sauvages avec Répulsif, transition de combat (3 flashs puis bandes alternées), écran de combat provisoire qui renvoie une victoire.
- Hooks (`src/overworld/hooks.js`) pour l'audio, les combats, les menus, le nom du rival et le choix du starter.
- Données : `src/data/texts/` (table de textes), `src/data/trainers.js` (stub, 1 dresseur de test), `src/data/scripts.js` (scripts globaux), `src/data/field-abilities.js` (objet et badge requis), objet clé `chaussures`.
- 4 cartes de test (`src/data/maps/test/`) : bourg, route, maison, grotte sombre. Le jeu démarre dessus avec `npm run dev` ; un PNJ « testeur » donne les objets de terrain, des badges et un Fenouillot.
- Validateur : cartes (couches, légende, métatuiles, warps, connexions réciproques et bords de même taille, entités, rencontres au-dessus du `minLevel` des espèces), scripts (commandes, champs, références), dresseurs, textes de dialogue. `npm run map-preview` (`tools/map-preview.js`) exporte les cartes en PNG dans `out/maps/`.
- Tests : collisions, corniches, eau, ligne de vue, légende et structures, connexions, caméra, rencontres, script runner avec faux contexte, cas d'erreur du validateur. 95 tests.
- Vérifié dans Electron en pilotant le jeu (Playwright, hors dépôt) : déplacement, entrée et sortie de la maison, déclencheur unique, passage bourg → route sans transition, saut de corniche, coupe, poussée, Grappin dans les deux sens, surf et descente de la Bouée, ramassage d'objets visibles et cachés, dresseur qui repère et combat, rencontre sauvage, grotte sombre et éclairée, glissade sur la glace, échelle de sortie. Aucune erreur dans la console.

Reste
- Course avec B, PNJ en mode `path` et effet de transition vérifiés seulement par le code et des captures ponctuelles, pas par un test automatisé.
- `startBattle` et `startWildBattle` restent provisoires jusqu'aux prompts 05 et 06. Le texte de défaite du dresseur sera affiché par le vrai combat.
- Menu Start, menu debug F1 : prompt 07.

Décisions
- `encounters.rate` est un pourcentage par pas (8 ≈ game design). Table `cave` : toute tuile praticable de la carte.
- Warp : déclenché à l'arrivée sur la case, jamais en y apparaissant. Le pas de sortie suit l'orientation du joueur à l'entrée, ce qui fonctionne pour les portes, paillassons et escaliers sans champ supplémentaire.
- Les PNJ de la carte voisine n'apparaissent qu'une fois la connexion franchie.
- Arbustes coupés et rochers poussés reviennent au rechargement de la carte (pas de persistance).
- Badges requis : Machette → Eau, Lanterne → Foudre, Grappin → Flore, Bouée et Gants de Force → Vent, Cerf-volant → Ombre (dates d'obtention de la section 4).
- Personnages dessinés 4 px au-dessus de leur case ; l'herbe haute recouvre leurs 6 derniers pixels.
- `window.debugGame` exposé en mode dev uniquement (scènes, overworld, état) pour le débogage et les tests pilotés.
- Les cartes hors écran à l'intérieur (plus petites que l'écran) sont centrées sur fond noir ; `border` sert aux cartes extérieures.

Problèmes connus
- Aucun.

### 2026-11-12 : prompt 05, moteur de combat pur et IA

Fait
- `src/battle/logic/` (aucun import de `gfx`, `ui`, `overworld` ni du DOM, vérifié par un test) :
  - `creature.js` : `createCreature(speciesId, level, rng, options)`, `recalculateStats`, `defaultMoves` (4 dernières attaques du learnset), `evolveCreature`.
  - `battle-state.js` : état sérialisable `{ kind, trainer, turn, sides: [joueur, ennemi], runAttempts, outcome, pending, participants, leveledUp }` ; chaque côté `{ party, active, stages (−6 à +6), volatile, screens, potionsUsed }`.
  - `damage.js` (formule de la section 5, STAB, critique, aléa, paliers de précision et d'esquive), `status.js` (altérations et fin de tour), `effects/` (un module par famille : `damage`, `status`, `stats`, `support` ; les 36 effets), `capture.js`, `experience.js`, `items.js`, `ai.js`, `engine.js`.
- API du moteur : `createBattle(config)`, `battleStartEvents(state)`, `getAvailableActions(state, side)`, `resolveTurn(state, playerAction, enemyAction, rng)` → `{ state, events }`, `answerLearnMove(state, slot | null)`, `chooseSwitch(state, index)`, `currentPending(state)`. L'état reçu n'est jamais modifié (copie par `structuredClone`).
- IA : `chooseAction(state, side, rng, level?)`, `chooseReplacement`, `aiLevel(state)` : `wild`, `basic`, ou `smart` pour champions, Gardiens et Corvin (surchargeable par `trainer.ai`).
- `npm run simulate -- --seed 42` (`tools/simulate-battle.js`) : deux équipes IA, journal lisible, reproductible. Options `--player` et `--enemy` (`espece:niveau,…`), `--ai`, `--player-ai`, `--kind`.
- Tests : 81 tests de combat (dégâts calculés à la main, chaque effet, chaque altération, ordre du tour, capture à seed fixe, fuite, XP sur plusieurs niveaux, apprentissage, fin de combat, objets, IA, Lutte, couverture des effets, pureté des imports). 176 tests au total.

Contrat des événements
Chaque événement est un objet `{ type, ... }`, dans l'ordre d'affichage. `side` vaut 0 (joueur) ou 1 (ennemi) ; `index` est un indice dans l'équipe de ce côté. Aucun texte formaté : seulement des ids (`move`, `species`, `item`, `status`) et des nombres.

| type | Champs | Sens |
|---|---|---|
| `switch_in` | side, index, species, level, hp, maxHp | Une bestiole entre (début, changement, remplacement) |
| `switch_out` | side, index | Une bestiole encore debout revient |
| `move_used` | side, move | Annonce de l'attaque |
| `move_failed` | side, move, reason | `no_effect`, `hp_full`, `target_awake`, `level_too_low`, `nothing_to_counter`, `no_target` |
| `charging` | side, move, semiInvulnerable | 1er tour d'une attaque en 2 tours |
| `miss` | side, move | L'attaque rate |
| `protected` | side | La cible se protège |
| `damage` | side, amount, hp, maxHp, source, move? | `source` : `move`, `recoil`, `struggle`, `self_destruct`, `confusion`, `trap`, `leech` |
| `critical` | side | Coup critique sur ce côté (après le `damage`) |
| `effectiveness` | side, value | 0, 0,25, 0,5, 2 ou 4 (absent si ×1) |
| `hits` | count | Nombre de coups d'une attaque multiple |
| `ohko` | side | K.O. en un coup |
| `heal` | side, amount, hp, maxHp, source, index? | `move`, `drain`, `leech`, `item` |
| `status_applied` | side, status, badly, rest? | `brl`, `psn` (`badly` = grave), `par`, `som`, `gel` |
| `status_cured` | side, status, reason, index? | `wake`, `thaw`, `rest`, `item` |
| `status_prevented` | side, reason | `asleep`, `frozen`, `paralyzed`, `flinch`, `recharging` |
| `status_damage` | side, status, amount, hp, maxHp | Brûlure ou poison en fin de tour |
| `confused` | side | Annonce de la confusion avant d'agir |
| `confusion_hit` | side | Se blesse dans sa confusion (suivi d'un `damage`) |
| `volatile_applied`, `volatile_ended` | side, volatile, move? | `confusion`, `leech`, `trap`, `focus`, `protect` |
| `stat_change` | side, stat, delta, stage, blocked | `blocked: true` quand le palier est déjà à ±6 |
| `stats_reset` | - | Grand Air |
| `screen_up`, `screen_down` | side, category | `physical` ou `special` |
| `faint` | side, index, species | K.O. |
| `need_switch` | side | Le joueur doit choisir une bestiole (`chooseSwitch`) |
| `item_used` | side, item, target | Objet consommé (l'appelant le retire du sac) |
| `item_failed` | side, item, target?, reason | Objet non consommé : `hp_full`, `no_status`, `wrong_status`, `not_fainted`, `fainted`, `pp_full`, `no_target`, `unusable` |
| `revive`, `pp_restored` | side, index, … | Effets d'objets |
| `capture_blocked` | item | Capsule contre un dresseur (non consommée) |
| `capture_shake` | count | Secousse 1 à 3 |
| `capture_success`, `capture_fail` | species, index / shakes | Résultat de la capture |
| `run_success`, `run_fail`, `run_blocked` | reason? | Fuite (`trainer`, `trapped`) |
| `exp_gain` | side, index, amount | XP gagnée |
| `level_up` | side, index, level, stats, previousStats | Montée de niveau |
| `move_learned` | side, index, move | Appris directement (moins de 4 attaques) |
| `learn_move_prompt` | side, index, move | Choix du joueur : l'UI met la lecture en pause et appelle `answerLearnMove` |
| `move_forgotten`, `move_not_learned` | side, index, move, oldMove? | Réponse à `answerLearnMove` |
| `evolution_pending` | side, index, species, target | À appliquer après le combat avec `evolveCreature` |
| `money_gain` | amount | Victoire contre un dresseur : niveau max × `moneyBase` |
| `battle_end` | outcome | `win`, `lose`, `caught`, `fled` |

Décisions
- Ordre du tour : fuite, puis changements et objets (joueur d'abord), puis priorité, puis vitesse (paralysie ÷ 4), égalité au hasard.
- Fin de tour, ordre fixe : côté joueur puis côté ennemi ; pour chaque côté brûlure ou poison, piège, vampirisme. Ensuite peur et protection sont effacées et les écrans décomptés.
- Sommeil 1 à 3 tours (Sieste : 2) ; au réveil, la bestiole agit. Gel : 20 % de dégel avant d'agir, ou dégel si touchée par une attaque Feu. Paralysie : 25 % d'échec. Confusion 1 à 4 tours, 1/3 de chances de se frapper (puissance 40, sans type). Poison grave : n/16 croissant, remis à 1 au changement. Piège 2 à 5 tours, 1/8 par tour (Cerceau Feu et Remous passent de [4, 5] à [2, 5]).
- Immunités de statut : Feu (brûlure), Givre (gel), Toxique et Métal (poison), Foudre (paralysie) ; Flore insensible à Germe Voleur.
- Ajouts au game design : brûlure = dégâts physiques ÷ 2 ; écrans = dégâts ÷ 2 sauf critique ; un critique ignore les baisses de l'attaquant et les hausses du défenseur.
- XP : floor(baseExp × niveau / 7), ×1,5 contre un dresseur, partagée entre les participants encore debout. Points d'entraînement de l'espèce battue à chaque participant (plafond 255). +3 d'amitié par niveau gagné.
- Fuite : floor(vitesse × 128 / vitesse sauvage) + 30 × tentatives précédentes, sur 256.
- Lutte : Baroud (Normal, puissance 50), recul de 1/4 des PV max du lanceur.
- IA `smart` : Grande Potion sous 25 % de PV (2 par combat et par côté) ; change de bestiole si elle est menacée à ×2 et ne peut pas infliger 30 % des PV adverses, vers un remplaçant qui ne craint pas les types adverses.

Reste
- L'équipe du joueur dans `game-state.js` (`{ creature, level }` créé par `give_creature`) n'utilise pas encore `createCreature` : à brancher avec l'interface de combat (prompt 06).
- Équilibrage fin (puissances, learnsets) à faire avec le simulateur.

Problèmes connus
- Aucun.

### 2026-11-12 : prompt 06, interface et animations de combat

Fait
- `src/battle/ui/` :
  - `battle-scene.js` : scène de combat (intro sauvage ou dresseur, menus ATTAQUE / SAC / ÉQUIPE / FUITE, menu d'attaque avec type et PP, lecture des événements, choix forcés, sortie, écriture dans `game-state`).
  - `event-player.js` : un gestionnaire par type d'événement du prompt 05 (texte, animation, son).
  - `battle-hud.js` (mise en page 160 × 144), `move-animations.js` (15 animations par type, hausse et baisse de stat, étoiles de capture), `bag-screen.js` (poches objets et capsules, objets de combat seulement), `battle-setup.js` (hooks `startBattle` et `startWildBattle` : transition, combat, évolutions).
- `src/ui/` : `party-screen.js` (écran d'équipe minimal, remplacé au prompt 07), `move-list-screen.js` (liste d'attaques avec détails), `name-entry.js` (grille de caractères, 10 max), `evolution-scene.js` (silhouettes qui alternent de plus en plus vite, B annule), `learn-move.js` (dialogue « oublier une attaque », partagé entre combat et évolution), `creature-widgets.js` (barres PV et XP, statut), `menu-cursor.js` (curseur et `PromiseScene`).
- Textes de combat : `src/data/texts/battle-fr.js` (une clé par événement ou variante), vérifiés par le validateur. Variables ajoutées : `{MOVE}`, `{TARGET}`, `{TRAINER}`, `{STAT}`.
- `game-state.js` : l'équipe contient de vraies instances de bestioles (`addCreature` vers l'équipe ou le stockage), `storage`, `bestiary` (`seen`, `caught`), `healParty`. `give_creature` crée l'instance avec `createCreature`.
- Menu debug F1 (mode dev, sur la carte) : combat contre n'importe quelle espèce et niveau, dresseur IA aléatoire (3 bestioles), équipe de test, soin.
- Le dresseur de test a 3 bestioles.
- Tests : helpers purs de l'interface (curseur, barres, saisie de nom, sac de combat, évolution, état du jeu). 184 tests.
- Vérifié dans Electron en pilotant le jeu : combat sauvage complet (intro, menus, attaque, barres de PV et d'XP), montée de niveau avec fenêtre de stats et évolution Pivelin → Grivelin, apprentissage d'une 5e attaque (Tambourin remplace Égratignure), capture avec la Capsule Maîtresse et surnom, Bestiaire mis à jour, combat de dresseur avec K.O. et changement forcé puis victoire et argent (+90), défaite avec message, argent divisé par deux et retour au point de départ des cartes de test.

Reste
- La question « Changer de bestiole ? » avant l'envoi suivant du dresseur, la fuite et les objets de soin en combat sont écrits mais n'ont pas été joués de bout en bout dans Electron.
- Musique et cris : seulement les hooks (`playMusic`, `playSfx('cry_<espèce>')`, `hit`, `faint`, `capsule_*`, `exp`, `level_up`, `evolution`), branchés au prompt 08.
- Écran d'équipe complet, sac hors combat : prompt 07.

Décisions
- Les textes de combat sont dans `src/data/texts/battle-fr.js` (dossier `texts/` existant) au lieu de `src/data/text/`.
- Boîte de texte de combat : messages d'action enchaînés automatiquement (0,6 s, A accélère), messages importants (super efficace, K.O., XP…) attendent A. Vitesse = vitesse de texte × 1,5.
- Menu principal en grille 2 × 2 sur toute la largeur de la boîte du bas ; le menu d'attaque masque le cadre du joueur et affiche type et PP au-dessus.
- L'animation de type d'une attaque n'est jouée que si elle touche (lecture anticipée des événements suivants).
- Défaite : le message et la perte de la moitié de l'argent sont dans la scène de combat (`onLose: 'blackout'`) ; l'overworld soigne et ramène à la dernière Halte. `onLose: 'continue'` : ni perte d'argent ni retour.
- Changement libre quand le dresseur annonce sa bestiole suivante : nouvelle fonction moteur `freeSwitch(state, index)`.
- Les évolutions sont jouées après la sortie du combat, avant le retour sur la carte. Les évolutions par pierre (`canCancel: false`) seront déclenchées depuis le sac (prompt 07).
- Pas de combat sans bestiole en forme : aucune rencontre ni dresseur, et un dresseur à qui l'on parle répond `no_healthy_creature`.
- `window.debugGame.hooks` exposé en mode dev pour les tests pilotés.

Problèmes connus
- Aucun.

### 2026-11-12 : prompt 07, menus, sac, Bestiaire, Halte, Comptoir et stockage

Fait
- Composants (`src/ui/components/`) : `MenuLayer` (pile de fenêtres au-dessus de la scène, `open`, `show` pour les fenêtres passives, `openAndKeep` pour garder un menu parent visible), `ListMenu` (défilement, flèches haut et bas), `GridMenu`, `ConfirmWindow`, `QuantityWindow` (±1, ±10, total), `MoneyWindow`.
- Logique pure (`src/state/`) : sac plafonné à 99 (`addItem` renvoie la quantité ajoutée), `storage.js` (12 boîtes de 30, dépôt avec au moins une bestiole en forme dans l'équipe, retrait, déplacement, libération, renommage), `field-items.js` (soins, Ranimant, pierres, Sucre d'Orge, vitamines plafonnées à 100, Répulsif), `shop.js`, `daycare.js`, `trade.js`, `options.js`. Nouveaux champs d'état : `storage`, `daycare`, `visitedTowns`, `escapePoint`, `playTime`.
- Écrans : menu Start (`start-menu.js`, entrées masquées tant que non débloquées : BESTIAIRE avec le drapeau `has_bestiary`, BESTIOLES avec une équipe), équipe avec icônes animées et actions RÉSUMÉ / ORDRE / CERF-VOLANT (`party-menu.js`), résumé sur 3 pages (`summary-screen.js`), sac à 3 poches avec UTILISER / JETER (`bag-menu.js`), Bestiaire avec fiche et carte des zones (`bestiary-screen.js`, `src/data/region.js`), carte de dresseur (`trainer-card.js`), Comptoir (`shop-menu.js`), stockage (`storage-menu.js`), Pension et échanges (`services.js`), options (`options-screen.js`), écran titre (`title-scene.js`).
- Overworld : START ouvre le menu, A face au terminal ouvre le stockage, 1 XP par pas à la Pension, Fil d'Ariane (point de sortie mémorisé en entrant dans une grotte ou un lieu `special`), Cerf-volant (villes avec `flyPoint` visitées), temps de jeu.
- Scripts : `call: 'halte_heal'` (infirmière, flash blanc, soin, point de retour), nouvelles commandes `set_respawn` et `trade` (`{ wanted, offer: { creature, level, nickname, originalTrainer }, flag }`), `open_menu` branché sur `shop` (avec `params.stock`, entrées conditionnées par badge), `storage`, `daycare`, `party`, `bag`, `bestiary`.
- Options appliquées en direct (vitesse du texte, animations et style de combat, palette, taille de fenêtre, plein écran, touches) et écrites dans `userData/options.json` par le processus principal (écriture via fichier temporaire puis renommage). Volumes stockés pour le prompt 08.
- Hors mode dev, le jeu démarre sur l'écran titre ; NOUVELLE PARTIE lance la carte de départ de test. En mode dev, le jeu démarre toujours sur la carte et le menu F1 gagne une entrée « Atlas » (la scène de démo du prompt 01 est supprimée).
- Cartes de test : Halte dans le bourg (infirmière, vendeur, terminal), pension sur la route, échangeur dans le bourg, point de vol du bourg. Le kit de test donne aussi Cerf-volant, potions, Pierre Lunaire, Sucre d'Orge, Fil d'Ariane, capsules, le badge Ombre et une Lumidanse.
- Tests : inventaire, stockage, objets de terrain, Comptoir, Pension, échange (12 nouveaux tests, 196 au total).
- Vérifié dans Electron en pilotant le jeu : menu Start, sac et Pierre Lunaire (Lumidanse évolue en Lumirande), Bestiaire (liste, fiche, zones), carte de dresseur, options, soin à la Halte avec point de retour, achat et vente au Comptoir, dépôt et retrait au stockage, ordre et résumé de l'équipe, Cerf-volant, Fil d'Ariane, dépôt et retrait à la Pension (300 pièces pour 2 niveaux), échange contre « Pipistrou », écran titre puis nouvelle partie.

Reste
- SAUVER écrit pour l'instant l'état dans le stockage du navigateur (hook `saveGame`) et CONTINUER le relit ; la vraie sauvegarde atomique sur disque arrive au prompt 12.
- Remappage des touches et options de fenêtre testés seulement par le code.

Décisions
- Libellés sans majuscules Î, Â, Ê, Ô (absentes de la police) : boîtes « Boîte 1 », LIBÉRER au lieu de RELÂCHER, CHANGER pour la boîte courante, TAILLE pour l'échelle de fenêtre.
- Le Super Bonbon et la Corde de Sortie du prompt sont le Sucre d'Orge et le Fil d'Ariane (noms choisis au prompt 03).
- Fil d'Ariane : utilisable dans les cartes `cave`, `special` ou marquées `dungeon: true` ; il ramène devant l'entrée par laquelle on est entré depuis l'extérieur.
- Cerf-volant : villes = cartes ayant un `flyPoint`, inscrites à la première visite ; requiert l'objet et le badge Ombre, impossible dans un donjon.
- Vitamines plafonnées à 100 points d'entraînement par stat (le combat peut aller jusqu'à 255).
- Une évolution inscrit la nouvelle espèce comme capturée au Bestiaire.
- La carte des zones du Bestiaire (`src/data/region.js`) liste déjà les ids de carte prévus pour les prompts 09 à 11.

Problèmes connus
- Aucun.

### 2026-11-13 : prompt 08, synthé chiptune, pistes originales et effets

Fait
- `src/audio/` : `synth.js` (Web Audio : 2 carrés à 12,5 / 25 / 50 / 75 %, table d’onde 32 × 4 bits, bruit LFSR 15 et 7 bits, enveloppes, glissando sur la voie 1, bus musique et effets, emprunt de voie par les effets), `sequencer.js` (ordonnancement 100 ms en avance sur l’horloge audio, bouclage, fondu, position pour reprendre), `track-parser.js` (format texte pur et testé, erreurs avec le symbole fautif, barres de mesure vérifiées), `cries.js` (cris procéduraux), `sfx.js` (28 effets), `audio-system.js` (musique, reprise de la piste de carte après un combat, jingles qui interrompent puis rendent la musique, volumes, démarrage au premier input, pause hors focus).
- 30 pistes originales dans `src/audio/tracks/` : 20 thèmes (pistes de carte de 31 à 46 s, combats de 48 à 51 s, `ending` de 50 s), 7 jingles (objet, objet clé, badge, Halte, capture, évolution, niveau), 3 boucles de repérage par un dresseur. Le motif du jeu (ré, la, sol, si, la) ouvre `title`, revient plus lent dans `hometown` et encadre `ending`.
- Format documenté dans `docs/world-building/audio/AUDIO_FORMAT.md`.
- Branchements : musique par carte, repérage (« ! » puis boucle selon `musicIntro`), thème de combat selon la classe (ou `trainer.music`), fanfare de victoire, sons de menus (curseur, validation, annulation), portes, escaliers, téléporteurs, herbe, saut, surf, coupe, rocher, achat, sauvegarde, coups (normal, super efficace, peu efficace), boost, baisse, K.O., capsule, fuite, XP, cris en combat et dans le Bestiaire, jingles d’objet, de badge, de soin, de capture, d’évolution et de niveau. Volumes des options appliqués aux bus.
- `src/data/music.js` : musiques de repérage, de combat et de victoire.
- Menu F1 : jukebox (pistes, effets, cri de l’espèce choisie).
- Validateur : toutes les pistes et tous les effets s’analysent, durées minimales, présence du motif, pistes référencées par les cartes, classes et dresseurs existantes.
- Tests : parser (notes, durées, réglages, répétitions imbriquées, bouclage, erreurs), minutage, enveloppe, LFSR, cris (déterminisme, durée, 150 cris distincts, évolution plus grave). 206 tests.
- Vérifié dans Electron : aucune erreur console, passage route_1 → battle_wild → cave.

Reste
- L’écoute (absence de craquement, stabilité du tempo sur 5 minutes, effet sans coupure audible) n’a pas pu être jugée à l’oreille pendant la session : à valider en jouant. La conception vise ces critères (rampes d’attaque et de relâche de 2 à 4 ms, ordonnancement sur l’horloge audio, emprunt limité aux voies de l’effet).
- `intro_professor` et `ending` seront appelées par les scripts des prompts 09 et 11.

Décisions
- Commandes du format choisies pour ne pas se confondre avec les notes : `P` rapport cyclique, `S` enveloppe, `H` glissando (`D`, `E`, `G` sont des noms de notes).
- 30 pistes au lieu de 18 : les 7 jingles et 3 boucles de repérage sont des pistes à part. La musique de la carte maison passe de `house` (inexistante) à `hometown`.
- La piste de carte reprend là où elle s’était arrêtée après un combat ; elle repart du début en changeant de carte.
- Pas de musique propre à la scène d’évolution : la musique en cours continue, puis le jingle d’évolution.
- `window.debugGame.audio` exposé en mode dev pour les vérifications automatiques.

Problèmes connus
- Aucun.

### 2026-11-14 : prompt 09, monde de l'introduction à l'arène 4

Fait
- Moteur :
  - scène d'introduction (`src/ui/intro-scene.js` : Pr Morvan, bestiole de présentation, garçon ou fille, nom du joueur et de la rivale saisis ou choisis parmi 3 propositions) ; NOUVELLE PARTIE démarre dans la chambre (`GAME_START`), réapparition devant Maman avant toute Halte (`HOME_RESPAWN`) ;
  - choix du starter (`src/ui/starter-choice.js`, sprite et confirmation) : `choose_starter` donne la bestiole niveau 5 et pose `starter_<espèce>` ;
  - commande `battle` avec branches `won` / `lost` ; la musique de la carte reprend après un combat scripté ;
  - dresseurs : `lastText` (réplique avant la dernière bestiole), `partyByStarter` (équipe de la rivale selon le starter du joueur), nom de la rivale dans le combat, variable `{TYPE}` ;
  - sprite d'objet `barriere` ; les objets (`rocher`, `barriere`) peuvent servir de PNJ immobiles (obstacles d'énigme) ;
  - menu F1 : téléportation vers n'importe quelle carte, badge suivant avec son objet de terrain ; `npm run dev -- --newgame` démarre sur l'écran titre.
- Données par zone : `src/data/maps/<zone>/`, `src/data/trainers/<zone>.js`, `src/data/texts/<zone>.js` (zones `debut`, `bois`, `port`, `cendrelune`), gabarits `halte`, `comptoir`, `house` (`src/data/maps/interiors.js`), aides `trainer` et `rival` (`src/data/trainers/helpers.js`).
- Contenu : 50 cartes (Hameau-de-Lys à la Tour de la Mémoire, intérieurs, 4 arènes, usine Opale, 5 étages de la Tour, cour de la Centrale fermée), 92 dresseurs, 63 objets au sol (dont 23 cachés), 71 espèces capturables, 2 échanges PNJ, pension. Scénario complet : professeure, starter, rivale 1, colis, Bestiaire, Syndicat dans le Bois, rivale 2, usine Opale, Lanterne, rivale 3, lieutenant Gerfaut, apparition de Corvin Halvard, Grappin. Détails, verrous et drapeaux dans `docs/world-building/maps/WORLD_MAP.md`.
- Énigmes d'arène : plaques qui écartent des rochers (Roche), dalles glissantes entre des bassins (Eau), interrupteurs qui coupent des barrières (Foudre), labyrinthe de haies à couper (Flore).
- Validateur : drapeaux lus mais jamais posés (`tools/validators/flags.js`), dresseurs utilisés par aucune carte ni aucun script, équipes par starter, attaques imposées, texte `lastText`.
- `npm run balance` (`tools/balance-check.js`) : 200 combats par starter et par champion ou rival, équipe « joueur attendu » = starter + 2 captures des zones traversées. Résultats (moyenne, puis Fenouillot / Braisille / Flaquin) : rivale 1 69 % (72/66/69), Garance 73 % (77/45/98), rivale 2 75 % (39/97/90), Maël 72 % (91/25/99), Sélène 73 % (62/73/83), Aubin 68 % (71/100/33), rivale 3 78 % (63/72/100).
- Région du Bestiaire : zones des nouvelles routes, du Tunnel, de l'usine et de la Tour ; zones de test retirées.
- Tests : `tests/world.test.js`, branches de combat et starter dans `tests/script-runner.test.js` (212 tests).
- Vérifié dans Electron en pilotant le jeu : intro complète jusqu'à la chambre ; sortie du Hameau arrêtée par la professeure, labo, choix du starter, combat contre la rivale ; colis au Comptoir, Bestiaire et 5 capsules ; les 4 champions (badge et pierre), Machette, usine Opale, Lanterne, rivale 3, sommet de la Tour (Corvin, Grappin) ; verrous de Bourg-Sablon, de la grotte, du tunnel et de la Tour sans la condition. Aucune erreur console. Énigme de glace de l'arène Eau vérifiée par parcours exhaustif (soluble, aucune position sans retour).

Reste
- Le parcours complet à la main, de bout en bout avec une équipe réaliste, n'a pas été fait : les étapes ont été jouées par téléportation avec une équipe de test, chaque carte relue sur son aperçu (`npm run map-preview`).
- L'équilibrage reste sensible au starter (Braisille face à la Roche et à l'Eau, Flaquin face à la Flore), comme attendu avec la table des types ; la moyenne est dans la cible.

Décisions
- Production des 4 zones en parallèle, à partir d'un contrat commun (`docs/world-building/maps/WORLD_MAP.md` : tailles, passages des connexions, coordonnées des liaisons entre zones).
- Textes dans `src/data/texts/<zone>.js` (dossier existant) au lieu de `src/data/text/fr/`. Format des dresseurs existant gardé (`creature`, `intro`, `defeat`, `after`), produit par `trainer()`.
- Les routes avec bâtiment utilisent le tileset `town` (`clearTile: 'grass'`), `outdoor` n'ayant pas les tuiles de bâtiments. L'arène Eau utilise le tileset `cave` (eau et glace), l'arène Flore `outdoor`.
- La Tour n'a pas d'escalier : dalles `X` entre les étages.
- Badges : Roche ouvre la Grotte des Cascades (garde de la Route 3), Eau la Machette, Foudre la Lanterne, Flore le Grappin et la Tour. Les bestioles échangées obéissent toujours. L'arène Foudre est fermée tant que l'usine Opale n'est pas libérée.
- Récompenses des champions : Pierre Lunaire, Pierre Marine, Pierre Orage, Pierre Solaire.
- Rivale 1 : son starter ne connaît que des attaques de base (sinon l'avantage de type décide seul du combat) et son niveau varie selon le starter du joueur. Le simulateur joue le joueur sans objet pour ce combat, avec l'IA `smart` (2 soins) ensuite.
- Classe ajoutée : `lieutenant_opale` (Brisac à l'usine, Gerfaut à la Tour).
- Les PNJ de cinématique sont affichés par un drapeau `*_visible` posé juste avant `show_actor`, et cachés ensuite par le drapeau de fin d'événement.

Problèmes connus
- Pour le prompt 10 : ouvrir la Route 7 (ouvrier du bord est de Cendrelune, à cacher par un drapeau) et la Centrale (porte scellée de la cour de la Route 6, à remplacer par un warp).

### 2026-11-17 : prompt 10, monde partie 2 (arènes 5 à 8)

Modèle : Sonnet 5.5 (les autres prompts utilisent Opus).

Fait
- Moteur : courants d'air (tuiles `wind_*` animées, drapeau de métatuile `current`, poussée dans `overworld-scene.js`), téléporteurs à symboles (`o a q d`), braseros (sprites `brasero` et `brasero_allume`, champ de carte `lights`, `dark: 'always'`, obscurité redessinée avec des trous), `wild_battle` légendaire (`legendary`, branches `won` et `caught`, musique `battle_final`, fuite impossible), drapeau calculé `bestiary_149` (`COMPUTED_FLAGS` dans `game-state.js`). Validateurs adaptés (drapeaux calculés ou prévus, `lights`, `dark`).
- Données par zone : `bise`, `marais`, `ombrecourt`, `mer`, `forge`, `givremont`, `centrale` (cartes, dresseurs, textes), plus `texts/reactions.js`. +50 cartes (100 au total), +109 dresseurs (201), +58 espèces capturables, +62 objets au sol.
- 4 arènes (Vent, Ombre, Feu, Arcane) avec énigmes, QG Opale sous le casino (3 niveaux de téléporteurs), Corvin deux fois, rivales 4 et 5, Cerf-volant, Bouée, Gants de Force, Cœur de la Forge, Volcarde, Fulgorine, Mirelle, Givremont, téléphérique, Centrale ouverte par un warp, Route 7 ouverte.
- `balance-check` étendu (rivales 4 et 5, Ysolde, Lazare, Brune, Oswin, Corvin x2) : toutes les moyennes sont dans les cibles (rivale 4 63 %, Ysolde 74 %, rivale 5 69 %, Lazare 70 %, Corvin QG 57 %, Brune 64 %, Corvin Forge 58 %, Oswin 70 %). Comme en partie 1, le résultat dépend fortement du starter.
- Tests : `tests/world-part2.test.js` (223 tests au total), `npm run validate` sans erreur.
- Les cartes ont été générées par des scripts hors dépôt qui vérifient l'accessibilité à pied (parcours en largeur avec les vraies règles de collision, graphe des warps pour le QG et l'arène Arcane, tanière de Volcarde inaccessible sans Bouée).

Reste
- Rien n'a été joué dans Electron pour cette partie : courants d'air, braseros et obscurité, sol de lave, téléporteurs, combats légendaires et cinématiques (Corvin, rivales 4 et 5) ont été vérifiés par les données, les tests et les aperçus de cartes uniquement. Un passage à la main est à faire (prompt 13).
- Fonderion, Frimastoc, Fangeroi, Azurel, Glacerne : prompt 11 (Col des Échos, Pic, grotte). Les gardes du Col des Échos à Givremont sont à retirer. `ligue_terminee` doit être posé par la Ligue.
- Les nouveaux dresseurs ont des équipes de 2 à 4 bestioles, sans attaques imposées ; à affiner avec le simulateur si le prompt 13 le demande.

Décisions
- Géographie : Haute-Bise, Route 8, Marais Gris et Ombrecourt s'enchaînent du nord au sud, puis les routes maritimes vers l'est ; Givremont est atteint par téléphérique (badge Feu), sans connexion de bord.
- Cœur de la Forge en tileset `cave` (eau pour la Bouée) ; sol de lave de l'arène Feu = tuiles de lave rendues praticables par la couche de collision, avec déclencheurs de retour.
- Mirelle apparaît si `bestiary_149` ; deux échanges PNJ donnent les starters non choisis pour que les 149 espèces soient atteignables.
- Les champions ont 4 à 5 bestioles à 2 à 4 niveaux sous le plafond (sinon l'équilibrage face à une équipe de 3 est hors cible).
- Le « Î » majuscule n'existe pas dans la police : « Ilots » sans accent circonflexe.

Problèmes connus
- Aucun connu, hors ce qui n'a pas été joué (voir « Reste »).

### 2026-11-20 : prompt 11, Col des Échos, Ligue, fin et post-jeu

Fait
- Données générées par les scripts hors dépôt (même méthode qu'en partie 2, accessibilité vérifiée par parcours en largeur) : zones `ligue` (Col des Échos, Grotte des Échos, Citadelle d'Azur, Halte, Comptoir, 4 salles, Salle du Maître, Salle d'honneur) et `postjeu` (Pic d'Azur, Grotte Boréale). +13 cartes, +51 dresseurs (dont 8 revanches et la Ligue renforcée), Fonderion, Frimastoc, Fangeroi, Azurel et Glacerne placés.
- Monde existant : Givremont relié au Col (gardes retirés) et à la Grotte Boréale (corniche à Grappin) ; revanche quotidienne dans les 8 arènes (scripts globaux `revanche_<id>`) ; diplôme chez la Pr Morvan ; dialogue de Maman après la fin.
- Moteur : commandes `if_daily`, `set_daily` (`state.daily`, date système locale) et `autosave` ; menus `hall_of_fame` (équipe enregistrée dans `state.hallOfFame`), `credits` (noms qui défilent sous les villes visitées rendues en fond, musique `ending`) et `diploma` (`src/ui/ending-screens.js`) ; drapeau calculé `bestiary_150` ; pas de Fil d'Ariane dans les cartes `league`. Crédits dans `src/data/texts/credits.js` avec `CREDITS_AUTHOR` (texte générique à remplacer).
- `tools/check-obtainability.js` et le contrôle « Obtention des 150 espèces » de `npm run validate` : pour chaque starter, 150/150 (140 captures dont Mirelle sous `bestiary_149`, 8 évolutions, 2 échanges).
- `npm run balance` : rivale 6 74 %, revanches 59 à 73 %, Ligue enchaînée 61 % (56 / 63 / 63 selon le starter, cible 45-65). Toutes les cibles des parties 1 et 2 restent atteintes.
- Tests : `tests/world-part3.test.js` (238 tests au total), `npm run validate` sans erreur.

Reste
- Rien n'a été joué dans Electron pour cette partie : Col, Ligue, Salle d'honneur, crédits, diplôme et revanches sont vérifiés par les données, les tests et l'aperçu de Givremont. À jouer au prompt 13 avec les étapes des parties 1 et 2.
- `autosave` utilise encore la sauvegarde provisoire (`localStorage`) ; le prompt 12 la remplace.

Décisions
- La rivale est Maître de la Ligue (textes accordés au féminin, comme dans le reste du jeu) ; son starter final passe en dernier (réplique `lastText`).
- Modèle d'équilibrage de la Ligue : équipe de 6 au niveau 55, soins et rappels par objets entre les salles, PP jamais rendus ; les salles seules sont affichées sans cible. Revanches : même équipe au niveau 59-60.
- Équipes modifiées par rapport aux générateurs : rivale 6 à 4 bestioles (45 à 48), Gardienne Combat 52-53, Maître 58 à 62 avec IA `smart` et équipes revues pour Fenouillot et Braisille, revanches de Maël, Aubin, Ysolde et Oswin recomposées sans formes intermédiaires (6 bestioles pour Aubin, Ysolde et Oswin), Brune ramenée sous 66.
- La sauvegarde automatique de fin est écrite dans la chambre, jamais dans la Salle d'honneur (sans sortie). Les légendaires mis K.O. reviennent à chaque victoire à la Ligue.
- Revanche : le jour n'est consommé que sur une victoire.

Problèmes connus
- Aucun connu, hors ce qui n'a pas été joué (voir « Reste »).

### 2026-11-20 : prompt 12, sauvegarde robuste, finitions et packaging

Fait
- Hors prompt, commit précédent : la Pr Morvan donne la Capsule Maîtresse après la Ligue.
- Sauvegarde : format versionné pur dans `src/save/save-format.js` (`SAVE_VERSION` 2, `migrations`, `parseSave`, `chooseSave`, `summarizeSave`), envoi par IPC (`src/save/save-system.js`), écriture atomique avec `fsync` et copie `save.bak.json` dans `electron/save-store.js`. La version 1 est l'ancienne sauvegarde provisoire de `localStorage`, importée une fois. Copie de secours chargée avec un message sur l'écran titre ; si les deux fichiers sont illisibles, message et nouvelle partie.
- SAUVER : fenêtre de résumé (joueur, badges, Bestiaire, temps), confirmation, « Sauvegarde… Ne pas éteindre. » affiché au moins 0,8 s, son `save`. Refusé dans les cartes `league: true`. Le menu START s'élargit à 104 px pour un nom de 10 lettres (il débordait de 8 px).
- Robustesse : exceptions de la boucle, `error` et `unhandledrejection` journalisées dans `userData/logs/` et remplacées par un écran d'erreur sans atlas (RECHARGER via `webContents.reload()`, QUITTER). Mode dev seulement si `--dev` et `!app.isPackaged` ; `src/debug/` est importé dynamiquement et exclu du paquet.
- Finitions : écran titre avec défilé de bestioles aléatoires (hors légendaires) et Azurel qui révèle ses couleurs toutes les 8 s ; icône générée par `npm run icon` (`build/icon.png`, `.ico`, `.icns`) ; `tools/check-text-fit.js` ajouté à `npm run validate` (dialogues avec la valeur la plus longue de chaque variable, crédits, villes, menu START).
- Accessibilité : texte INSTANT, palette Contraste, option FLASHS RÉDUITS (clignotement des coups remplacé par un décalage de 2 px, transition de combat et éclair sans flash), remappage de la manette (ligne MANETTE) en plus du clavier.
- Performances : `npm run perf` (`src/debug/perf-probe.js`) sur Ombrecourt et sur toutes les animations d'attaque. Écran titre prêt en 0,3 s, 0,35 ms de calcul par image (budget 16,7 ms), aucune image au-delà de 20 ms. Allocations par image retirées : clé de palette recalculée seulement au changement, glyphes des textes en cache, texte lettre à lettre sans nouvelle chaîne, pile de scènes réutilisée.
- Packaging : `npm run dist` (electron-builder) produit sur Windows `Bestiora Azur-Setup-1.0.0.exe` (NSIS) et `Bestiora Azur-1.0.0-portable.exe` ; cibles dmg et AppImage configurées. Version 1.0.0, `appId` `fr.bestiora.azur`.
- README racine avec captures générées par `npm run screenshots` (`docs/screenshots/`, canvas 160 × 144 agrandi 4 fois).
- Tests : `tests/save.test.js` (aller-retour complet, migration v1, copie de secours, processus tué par SIGKILL avant le renommage) et `tests/text-fit.test.js` : 249 tests, `npm run validate` sans erreur.

Vérifié dans Electron
- Sauvegarde puis lecture par l'IPC réel dans un `userData` temporaire ; `save.json` corrompu : la copie est chargée.
- `--simulate-save-crash` : processus tué pendant l'écriture, `save.json.tmp` reste, la sauvegarde précédente se recharge.
- Flux SAUVER au clavier (captures des trois étapes), écran d'erreur puis RECHARGER au clavier, journal écrit.
- Jeu empaqueté lancé avec `--dev` : une seule fenêtre, sans DevTools ; `app.asar` ne contient ni `src/debug/` ni `electron/dev-tasks.js`.

Reste
- L'installeur NSIS n'a pas été installé puis désinstallé à la main ; seul le jeu empaqueté (`win-unpacked`) a été lancé.
- dmg et AppImage non construits (à faire sur macOS et Linux). Installeurs non signés.
- Licence du code à choisir (README : « À définir »). `CREDITS_AUTHOR` contient toujours « Votre nom ici ».
- Le passage complet manette en main reste au prompt 13.

Décisions
- Le fichier `options.json` prime sur les options copiées dans la sauvegarde ; celles-ci ne servent que s'il manque.
- RECHARGER relance la page (écran titre, CONTINUER) plutôt que de recharger la sauvegarde en mémoire : c'est le seul chemin sûr quand l'état du jeu est corrompu.
- « Nuit en contraste maximal » est une palette à part, Contraste (teintes de Nuit poussées du blanc au noir), pour garder Nuit telle quelle.
- Le défilé du titre exclut les espèces d'habitat « inconnu » (4 légendaires et le mythique).

Problèmes connus
- Aucun connu.

### 2026-11-24 : Bestiaire V2, 150 bestioles folkloriques dessinées à la main

Fait
- Référentiel `docs/world-building/creatures/BESTIAIRE_V2.md` : décisions, charte graphique, correspondance des 150 emplacements, plan en 14 lots (0, starters, 1 à 12). Brouillons rangés dans `archives/`, concepts dans `concepts/`, 47 fiches de lignée dans `sheets/`.
- Chaque emplacement 001 à 150 reçoit une créature du folklore français : nom (10 caractères max), légende, description sur deux pages de bestiaire, sprites de face et de dos, icône d'équipe propre. Stats, attaques, évolutions, rencontres et dresseurs inchangés.
- Genre grammatical : `gender: 'f'` dans `creatures.js`, marqueurs `{CREATURE:Un|Une}` dans les textes de combat et des menus, surnoms compris (`src/data/grammar.js`).
- Outils : `tools/creature-painter.js` (formes, `iconFrom`), modules `tools/creature-designs/`, `npm run creature-design` (export vers `src/gfx/sources/creatures/`), `npm run planche` (planches `renders/planche-<de>-<à>.png`), `npm run screenshots -- --preview <id, nom ou numéro>` (captures par espèce dans `renders/<numéro>-<nom>/`).
- Dialogues citant les anciens noms mis à jour à chaque lot.
- Lot 12 : identifiants internes alignés sur les noms V2 (`korrigan`, `dame_noire`…), générateur de sprites et ses tests retirés, le validateur exige une source dessinée par espèce, icône de l'application régénérée avec la Vouivre, captures du README régénérées, `docs/learning/` à jour.
- Retouches après relecture : Basilin, Poulpifol, catégorie du Drapet (18 caractères), Ankou en corbeau, Vouivre dégagée du défilé de l'écran titre, textes de Mitrêve.

Vérifié
- `npm run validate` et `npm test` à chaque lot ; planche et captures de contrôle par lot (12 planches, de `planche-001-009.png` à `planche-142-150.png`).

Reste
- Origines marquées « à vérifier » (dont Truffandec et Warabouc) : à confirmer dans Sébillot, Tembouret ou Joisten.
- Créatures des brouillons hors table (Garache, Dauna d'Aygua…) : en réserve dans `archives/`.

Décisions
- 150 espèces, pas 151 : la « Mite des rêves » devient le mythique 150 (Mitrêve).
- Les types de l'emplacement font foi ; la créature s'adapte à ses types.
- Pas d'humains, de saints, de chevaliers ni de personnages littéraires. Le Lougarou et l'Ankou sont dessinés en bêtes, sans silhouette humaine.
- Identifiants renommés sans migration : les sauvegardes antérieures au lot 12 ne sont plus compatibles. Les clés de drapeaux et de textes des légendaires (`azurel_ko`, `mirelle_gone`) gardent leur nom.

Problèmes connus
- Aucun connu.

### 2026-11-25 : micro-animations, styles d'interface de combat et ambiance de la carte

Fait
- Option COMBAT (`battleUi`, défaut `classique`) : quatre interfaces de combat, CLASSIQUE, MODERNE, DYNAMIQUE et ÉPURÉE (`battle-hud.js`, `battle-menu.js`, aides de dessin dans `battle-pixels.js`). Décrites dans le README.
- Cadres de fenêtre unifiés entre le combat, la boîte de dialogue, l'évolution et l'apprentissage d'attaque ; cadre plat pour DYNAMIQUE et ÉPURÉE.
- Micro-animations de combat (`src/battle/ui/battle-motion.js`) : curseur qui glisse d'une entrée à l'autre (`CursorGlide`, 0,1 s), entrées de menu révélées en cascade, marques de statut au-dessus des bestioles, nuage de poussière au K.O. ; affichage des PV revu dans `event-player.js`.
- Ambiance de la carte (`src/overworld/ambience.js`) : rafales qui font pencher arbres et herbes, feuilles, oiseaux, papillons, libellules, poissons, reflets sur l'eau, gouttes en grotte, bulles de lave, fumée de cheminée ; poussière de course et d'atterrissage, herbes foulées, sillage en surf, traces de pas, éclaboussures, bulles d'humeur des PNJ, scintillement des objets au sol. Aucun effet ne modifie l'état du jeu ; 60 effets au plus.
- Tuiles extérieures retouchées (`outdoor.js`) pour accueillir ces effets.
- Tests : `tests/battle-ui.test.js` étendu, `tests/ambience.test.js` (arbres, rafales, bulles d'humeur).

Vérifié
- `npm test` : 251 tests verts au 2026-11-25.

Reste
- Pas de passe de performance (`npm run perf`) consignée depuis l'ajout de l'ambiance.
- Lisibilité des quatre styles avec les 6 palettes, dont Contraste : à vérifier pendant la recette (prompt 13).

Décisions
- FLASHS RÉDUITS coupe les effets qui clignotent : reflets sur l'eau en carte, pulsation de la barre de PV en combat.
- Les micro-animations communes (curseur, cascade, statuts, K.O.) ne dépendent pas du style choisi.

Problèmes connus
- Aucun connu.

### 2026-11-25 : PNJ, prompt 1, identité régionale des villes et des PNJ

Fait
- Référentiel `docs/world-building/characters/PNJ_V2.md` : région de chaque zone, fiches et glossaires, classes, réserves de prénoms, plan en 9 lots (0 à 8).
- Classes : 17 classes régionales ou féminines (`carrier`, `goemonier`, `cheminot`, `cataphile`, `gardian`…), 46 dresseurs reclassés. Le `moneyBase` propre au dresseur prime sur celui de la classe (`battle-setup.js`), donc les récompenses sont inchangées ; le validateur rejette un `moneyBase` invalide.
- Textes réécrits zone par zone (`src/data/texts/`), mêmes clés : parler marqué pour les anciens et les conteurs, touche légère pour les jeunes et les commerçants, un ou deux clins d'œil incarnés par zone (Gargantua, Roland, la mazzera, Guillaume au court nez…). Les messages système (`common.js`) et les scènes de l'intrigue gardent leur contenu.
- Prénoms des dresseurs tirés des réserves régionales ; trois doublons de sbires corrigés (Azalaïs, Émile, Fernande).
- Corrections : Brune en classe `championne` ; dresseuses sorties des classes masculines ; Oswin s'affiche « Anselme » partout (identifiants conservés).
- Police : caractères « ò » (« Aiò ! ») et « Ô » (« Ô bonne mère ! »).
- `docs/world-building/maps/WORLD_MAP.md` : section « Identité régionale ».

Vérifié
- `npm run validate`, `npm run check-text` et `npm test` (251 tests) à chaque lot.
- Captures Electron des dialogues clés et des intros de combat à chaque lot (« Champion Anselme », « Gardian Marius »…).
- Balayage final : aucun prénom en double hors revanches, aucun mot non vérifié, aucun « Oswin » affiché, aucune interjection plus de trois fois dans une zone.

Reste
- Mots marqués « à vérifier » dans les glossaires (dont « missiavu », « farga ») : à confirmer dans les ouvrages de la section 3.14 avant tout emploi.
- Portraits de combat (prompt 2) et attaques (prompt 3).

Décisions
- Réhabiller l'existant : mêmes PNJ, mêmes identifiants, même gameplay.
- Les figures folkloriques ne sont jamais montrées, seulement racontées ou incarnées par des humains.
- Les formes féminines douteuses (« Carrière », « Miquelotte ») sont écartées : ces dresseuses gardent leur classe générique.
- Les entrées passées de ce journal gardent « Oswin ».

### 2026-11-25 : PNJ, prompt 2, lot 0 (outils et portraits pilotes)

Fait
- Outils : `tools/trainer-designs/`, `npm run trainer-design` (`tools/export-trainer-design.js`), `HAND_DRAWN_PORTRAITS` dans `src/gfx/sources/trainers/index.js` (le portrait dessiné remplace l'assemblé sous le même cadre), `npm run planche -- --portraits` (`tools/portrait-sheet.js`, 6 palettes), `npm run screenshots -- --trainer` (apparition et défaite dans `docs/world-building/characters/renders/<portrait>/`).
- Pilotes dessinés : `portrait/goemonier` (nouveau cadre, classe Goémonier) et `portrait/brune`.
- Test : les portraits dessinés remplacent bien les assemblés dans l'atlas (252 tests).

Vérifié
- `npm run validate`, `npm test`, planche `docs/world-building/characters/renders/planche-portraits-0.png`, captures en combat des deux pilotes.

Reste
- Lots 1 à 7 ; répartition des classes régionales et du Lieutenant dans `docs/world-building/characters/prompt-2-portraits.md`.

Décisions
- Script d'export à part plutôt qu'une extension de `creature-design`.
- Les fenêtres des tâches de développement (`--capture`, `--perf`) désactivent `backgroundThrottling` : masquées par une autre fenêtre, leur boucle de rendu gelait.
- Chaque classe régionale et le Lieutenant auront leur portrait.

Problèmes connus
- Aucun connu.

### 2026-11-25 : PNJ, prompt 2, lot 1 (classes jeunes et génériques)

Fait
- Portraits dessinés : Gamin, Fillette, Écolier, Campeur, Campeuse, Sonneur et Sonneuse. Les classes Sonneur et Sonneuse ont leur propre cadre (elles empruntaient Campeur et Campeuse).
- `tools/trainer-designs/face.js` : yeux et lignes partagés par les dessins.

Vérifié
- `npm run validate`, `npm test` (252 tests), planche `docs/world-building/characters/renders/planche-portraits-1.png` dans les 6 palettes, captures d'apparition des 7 portraits et de défaite du Sonneur.

Reste
- Lots 2 à 7.

Problèmes connus
- Aucun connu.

### 2026-11-25 : PNJ, prompt 2, lot 1 v3 (portraits 64 × 64 depuis des références)

Fait
- Nouvelle méthode : images de référence générées (prompts dans `docs/world-building/characters/references-portraits.md`), converties par `npm run trainer-import` (`tools/import-portrait.js`) en base modifiable, puis exportées. Référence du lot 1 : `docs/world-building/characters/references/lot-1.png`.
- Les 7 portraits du lot 1 refaits en 64 × 64 à partir de cette référence ; v1 et prototypes v2 abandonnés.
- Portraits de 48 ou 64 px acceptés par l'export, la planche, le test et le combat (`portraitPosition` dans `battle-hud.js`). Le cadre de PV du joueur s'efface pendant la réplique de défaite du dresseur.
- Peintre : contour sélectif optionnel (`litOutline`, `outlineTone`), sans effet sur les sprites existants. `tools/trainer-designs/face.js` retiré (plus utilisé).
- Tests : `tests/import-portrait.test.js` (255 tests).

Vérifié
- `npm run validate`, `npm test`, planche du lot 1 dans les 6 palettes, captures d'apparition et de défaite des 7 portraits.

Reste
- Références des lots 2 à 7 à générer ; pilotes Goémonier et Brune (48 px) à refaire en v3.

Décisions
- 64 × 64, toujours 4 teintes par palette : plus de teintes casserait les 6 palettes.
- Les teintes d'une bande de références sont communes à ses portraits, pour une série homogène.

### 2026-11-27 : PNJ, prompt 3, lots 0 à 6 (attaques ancrées dans le folklore)

Fait
- `docs/world-building/creatures/ATTAQUES_V2.md` : les 166 attaques avec ancien et nouveau nom, effet, motif et statut (35 F, 107 A, 24 J).
- `src/data/moves.js` : noms et descriptions réécrits, type par type (lots 1 à 5). Identifiants, effets, valeurs et apprentissages inchangés. Signatures des légendaires : Aile Vouivre, Escarboucle, Roc Gaussier, Drac du Var, Grand Veneur, Mille Songes.
- Mots interdits : riposte, abime, roue de feu, brouillard, bourdon, devoreve, gonflette, repli, essaim. Repli et Gonflette étaient des noms d'une franchise.
- Lot 6 : message de Gui (`leech_damage`), titre du test de Va-Tout (ex-Baroud). « Glaçons ! » du Gardien Florimond reste : c'est une exclamation, pas une attaque.
- `npm run screenshots -- --moves` : menu des attaques en combat, quatre attaques par capture, dans `docs/world-building/creatures/renders/` (49 captures).
- Correctif audio : le séquenceur plantait quand une piste reprenait après la dernière note d'une voie (retour de combat). Test ajouté (256 tests).

Vérifié
- `npm run validate`, `npm run check-text`, `npm test` à chaque lot ; les 49 captures relues, tous les noms tiennent dans le menu.

Reste
- Lot 7 (optionnel, à confirmer) : animations de type retravaillées dans `move-animations.js`.

Décisions
- La police n'a pas de « Œ » majuscule : l'attaque s'écrit « Mauvais œil ».
- Avalanche et Fléau sont écartés comme noms d'attaque mais pas ajoutés aux mots interdits : ils apparaissent déjà dans des textes courants (description de Barbegazi, catégorie « Bestiole Fléau »).

Problèmes connus
- La capture `--moves` a une fois manqué le départ d'un combat (le message d'erreur indique maintenant la scène affichée) ; relancer suffit.

### 2026-11-27 : descriptions en jeu des bestioles et des attaques

Fait
- Résumé de l'équipe : nouvelle page 2/4 avec la description de la bestiole (statistiques en 3/4, attaques en 4/4).
- Combat, menu ATTAQUE : SELECT affiche la description de l'attaque sous le curseur à la place de la liste ; SELECT ou B revient. SELECT avec START maintenu change toujours la palette.

Vérifié
- `npm run validate`, `npm test`, captures des deux écrans (description de 5 lignes, attaque Tilleul).

### 2026-11-27 : PNJ, prompt 2, lot 2 (plein air)

Fait
- Référence `docs/world-building/characters/references/lot-2.png` (grille 4 × 2) convertie en 8 portraits 64 × 64 : Randonneur, Randonneuse, Montagnard, Nageur, Nageuse, Carrier, Fruitier, Gardian.
- `npm run trainer-import` lit les grilles (`--panel i/8 --grid 4x2`) : carré 1,4 fois plus large que la case à partir du haut du personnage, pour garder les mains et l'outil ; l'extérieur de la case devient du fond et les petits îlots détachés sont effacés. Tests ajoutés (258 tests).
- Retouche : un morceau du sac du Randonneur, collé à la carte de la Randonneuse, effacé à la main.
- Carrier, Fruitier et Gardian ont leur propre cadre (ils empruntaient celui du Montagnard).

Vérifié
- `npm run validate`, `npm test`, planche `docs/world-building/characters/renders/planche-portraits-2.png` dans les 6 palettes, captures d'apparition et de défaite des 8 portraits.

Reste
- Lots 3 à 7 et pilotes du lot 0 en v3.

### 2026-11-27 : PNJ, prompt 2, portraits en 48 × 48 et lot 1 refait

Fait
- Les portraits de dresseur passent de 64 × 64 à 48 × 48 : en 64, ils débordaient de l'emplacement adverse vers la gauche et le haut. `npm run trainer-import` produit du 48 par défaut ; le code du combat acceptait déjà cette taille.
- Lot 1 refait depuis une nouvelle grille en camaïeu de vert (`docs/world-building/characters/references/lot-1-vert.png`, 7 portraits) ; lot 2 réimporté depuis `lot-2.png`. Plus aucune retouche à la main.
- Import des grilles : les colonnes sont coupées aux creux entre les personnages (`figureColumns`), plus en cases égales, car les grilles générées ne sont pas régulières. Le carré garde la même échelle pour tous les portraits.

Vérifié
- `npm run validate`, `npm test` (259 tests), planches des lots 1 et 2 dans les 6 palettes, captures d'apparition et de défaite des 15 portraits.

Décisions
- 48 × 48 remplace 64 × 64 dans la charte du prompt 2 (choix de Nicolas après essai en combat).

### 2026-11-27 : prompt 4 (musiques régionales), premières pistes

Fait
- 7 nouvelles pistes, composées pour le jeu sur des formes traditionnelles : `town_port_ondine` (an dro, couple biniou et bombarde), `town_ombrecourt` (valse musette), `town_givremont` (bourrée en 3/8, bourdon de cabrette), `route_ligue` (farandole, galoubet et tambourin), `sea_corse` (chant à trois voix façon paghjella), `gym` (arènes), `house` (maisons).
- Cartes : Port-Ondine et bateau-musée, Ombrecourt et casino, Givremont, Col des Échos, Routes 9 et 10 et Ilots, les 5 arènes qui jouaient `town_2`, et les 28 maisons hors maison du joueur et de la rivale.
- Juke-box F2 (dev) pour écouter toutes les pistes.

Vérifié
- `npm run validate` (durées de 31 à 34 s, voies alignées), `npm test`. Écoute à faire par Nicolas (F2).

Reste
- Lot 0 du prompt 4 (`docs/world-building/audio/MUSIQUES_V2.md`) et les autres pistes. Les arènes Feu, Arcane et Ombre gardent leur musique d'ambiance.

### 2026-12-01 : prompt 4 (musiques régionales), fin du chantier

Fait
- 17 nouvelles pistes : `town_sablon`, `route_bretagne`, `route_littoral`, `town_vireval`, `factory`, `town_cendrelune`, `town_haute_bise`, `route_bise`, `marsh`, `catacombs`, `sunken_library`, `town_forge`, `volcano`, `ice_cave`, `league`, `battle_gardien`, `battle_legendary`. Retouche de `forest` en mi dorien.
- 35 cartes rebranchées ; les arènes Feu, Arcane et Ombre passent sur `gym`. Les Gardiens ont leur propre `musicIntro` (`gardien`), les légendaires utilisent `LEGENDARY_BATTLE_MUSIC`.
- `town_2` retirée. `opal_syndicate` reste comme thème des scènes du Syndicat Opale.
- Le validateur audio contrôle les pistes jouées par les scripts (`play_music`) ; il a détecté deux scripts d'arène qui rejouaient `town_2`, corrigés.
- Référence : `docs/world-building/audio/MUSIQUES_V2.md`.

Vérifié
- `npm run validate` (cartes de 31 à 46 s, combats de 48 à 54 s), `npm test` (259 tests), `npm run check-docs`.

Reste
- Écoute de Nicolas dans le juke-box F2.

### 2026-12-01 : phase 3, prompt 1, système de liens (lots 0 à 7)

Fait
- Référence et suivi : `docs/design/LIENS.md` (audit, catalogue, formules, progression, sauvegarde, maquettes, rapport d'équilibrage).
- 47 liens (17 généraux, une résistance et une affinité par type) dans `src/data/links.js`, 7 tirés sans remise par bestiole du joueur à l'entrée en possession. Les adversaires n'en ont pas.
- Activation par l'équipe (6 membres, K.O. compris), calculée au début du combat. Effets : stats, PV max (pendant le combat seulement), critique (chance et dégâts), précision, esquive, résistances et affinités élémentaires, résistance aux altérations, dégâts sur la durée infligés et reçus, soins reçus, régénération, vol de vie, récupération de PP.
- Progression : XP de combat des liens actifs, anti-farm, message de montée de niveau ; Ruban Simple, Tressé et d'Azur (vente et emplacements dans LIENS.md).
- Sauvegarde v3 : migration des bestioles de l'équipe, des boîtes et de la pension, tirage dérivé de l'`uid`.
- Interface : page 5/5 de la fiche, entrée LIENS du menu de l'équipe, utilisation des Rubans depuis le sac, réplique de la Pr Morvan après le starter. Captures : `npm run screenshots -- --links`.
- Outils : `npm run balance -- --links N`, validateur `tools/validators/links.js`.

Vérifié
- `npm run validate`, `npm run check-text`, `npm test` (318 tests), `npm run check-docs`. Sans liens, `npm run simulate` et `npm run balance` donnent la même sortie qu'avant le chantier.

Décisions
- Faiblesse E devient Affinité E (bonus offensif), aucun lien négatif ; décisions D1 à D12 dans LIENS.md.
- `DialogScene` accepte une position de la fenêtre OUI/NON (`choiceBox`), utilisée par l'aperçu des Rubans.

Reste
- Équilibrage avec liens : avec une équipe de 6, la Ligue passe de 61 % à 72 % (liens niveau 5) et 77 % (niveau 10), hors de la cible 45-65 %.

Suite (même jour)
- Option B de D5 : la régénération soigne tous les deux tours (`LINK_CONFIG.regenerationInterval = 2`). Ligue avec liens : 72 % au niveau 5, 71 % au niveau 10 (77 % avant).
- Cibles de `balance-check` élargies : revanches 55-85 % (catégorie `revanche`), Ligue 45-75 %. Toutes dans la cible sans liens et au niveau 5 ; au niveau 10, seule la revanche de Lazare dépasse (89 %).
- Essai en jeu des écrans et des Rubans par Nicolas.

### 2026-12-01 : PNJ, prompt 2, 14 portraits depuis les grilles des lots 3 à 5

Fait
- Les grilles `docs/world-building/characters/references/lot-3.png`, `lot-4.png` et `lot-5.png` (24 visages de métiers, hors prompts) sont attribuées aux classes les plus proches : Goémonier (refait en v3), Pêcheur, Marin, Ouvrier, Corailleur, Cheminot, Mineur, Forgeron, Maraîchine, Mystique, Danseuse, Jardinier, Jardinière, Miquelot. Correspondance et écarts : `TODO-portraits.md`.
- Cheminot, Mineur, Forgeron, Corailleur, Maraîchine, Jardinier, Jardinière et Miquelot ont leur propre cadre (ils empruntaient celui d'une classe générique).
- `npm run trainer-import` réduit par vote de teinte (chaque pixel de la référence vote pour sa teinte) au lieu de la moyenne, qui fondait yeux et contours dans une teinte moyenne. `--mean` garde l'ancienne réduction des lots 1 et 2.
- `npm run planche` et `npm run screenshots` écrivent dans `docs/world-building/characters/renders/` (ils visaient encore `docs/Pnj/rendus/`).

Vérifié
- `npm run atlas`, `npm run validate`, `npm test`, planches 0, 3 et 4 dans les 6 palettes, captures d'apparition et de défaite des 14 portraits.

Reste
- 10 visages des grilles sans classe ; Motard, Maraîchin, Horloger, Cataphile, classes de ville, Syndicat Opale, intrigue, champions, Gardiens et vues de dos sans référence.

### 2026-12-01 : PNJ, prompt 2, lots 1 et 2 réimportés par vote de teinte

Fait
- Les 15 portraits des lots 1 et 2 sont réimportés par vote de teinte depuis `lot-1-vert.png` et `lot-2.png`, comme les lots 3 à 5 : toute la série a les mêmes traits nets. Aucun ne portait de retouche à la main (un réimport par moyenne redonnait les fichiers à l'identique).

Vérifié
- `npm run atlas`, `npm run validate`, `npm test`, planches 1 et 2 dans les 6 palettes, captures d'apparition et de défaite des 15 portraits.

### 2026-12-04 : phase 3, système de Luminas (lots 0 à 7)

Fait
- Référence et suivi : `docs/design/LUMINAS.md` (audit, catalogue, effets, capacité, maîtrise, obtention, sauvegarde, maquettes, rapport d'équilibrage).
- 80 Luminas dans `src/data/luminas.js`, champ `rarity` sur les 150 espèces, capacité par rareté, niveau et Prismes de Lumina.
- Collection `state.luminas`, équipement hors combat, sauvegarde v4.
- Effets en combat fusionnés avec les liens, plafonnés par clé ; maîtrise par palier de combat.
- Obtention : 18 Luminas fixes (champions, Gardiens, rival final, légendaires), 39 tirages (rivaux, lieutenants, revanches, coffres, lieux secrets), 3 % après un combat sauvage ; 4 Prismes cachés puis en vente après la Ligue.
- Interface : entrée LUMINAS du menu Start et du menu de l'équipe, page 6/6 de la fiche. Captures : `npm run screenshots -- --luminas`.
- Équilibrage : valeurs et plafonds divisés par deux, Luminas des rivaux, du Syndicat Opale, des champions et des Gardiens (B8), `npm run balance -- --luminas`.

Vérifié
- `npm run validate`, `npm run check-text`, `npm test` (404 tests), `npm run check-docs`. Avec `--luminas`, 29 combats sur 30 dans leur cible.

Décisions
- B1 à B8 dans LUMINAS.md. B8 (Luminas des dresseurs) choisie le 2026-12-04, après mesure : sans elle, les Luminas rendaient la fin du jeu triviale.

Reste
- Recette en jeu : coffres, lieux secrets, écrans, difficulté pour un joueur qui équipe peu.
- Anselme à 78 % avec `--luminas` (cible 55-75).

### 2026-12-04 : refonte de l'interface hors combat (branche `refonte-interface`)

Fait
- Charte « Carnet de naturaliste » : `docs/design/INTERFACE.md` (audit, décisions R1 à R3, grammaire, composants) et rendus avant / après dans `docs/design/INTERFACE-PROPOSITION.md`.
- Composants `src/ui/components/chrome.js` (bandeau, panneau à étiquette, surligneur, barre d'aide, ligne d'état, défilement) et `scroll-list.js` ; `drawPanel` remplace `drawWindowFrame` hors combat.
- Glyphes `Ⓐ Ⓑ ◀ ▲ Œ` et capitales accentuées `Â Ê Ë Î Ï Ù Û`.
- Tous les écrans du périmètre refaits : menu Start, équipe, fiche, attaques, sac, bestiaire, Luminas, liens, boîtes, boutique, sauvegarde, carte de dresseur, carte de la région, options, juke-box, titre, starter, saisie du nom, salle d'honneur, crédits, diplôme. Boîte de dialogue et OUI/NON au nouveau cadre hors combat.
- Captures : `npm run screenshots -- --ui` (29 écrans dans `docs/design/interface-proposition/`).

Vérifié
- `npm test` (407 tests), `npm run validate`, `npm run check-text`, `npm run check-docs`.

Décisions
- R1 direction A, R2 nouveau cadre pour les dialogues hors combat seulement, R3 glyphes de touche. Prises sans arbitrage, sur demande (« applique tes propres recommandations »).

Reste
- Recette en jeu, contrôles tactiles, contrôle visuel des 5 palettes, combat hors périmètre.

### 2026-12-24 : prompt 13, recette complète et corrections (version 1.2.0)

Fait
- Pilote automatique `tools/autoplay/` (`npm run autoplay`) : `OverworldScene` sans rendu, combats complets (`headless-battle.js`), navigation sur tout le monde (`navigator.js` : connexions, portes, glace, courants, SURF, COUPE, GRAPPIN, rochers, objets au sol), feuille de route de NOUVELLE PARTIE aux crédits (`route.js`). Aucun son ni affichage.
- Audit des données `tools/audit.js` (`npm run audit`) : drapeaux posés jamais lus, cartes, dresseurs et objets atteignables, objets de terrain obtenus avant les zones qu'ils ouvrent, mots interdits dans les fichiers livrés.
- `docs/RECETTE.md` : checklist par zone et par système, cases cochées par les outils, instructions pour le testeur humain.
- `tests/recette.test.js` : audit propre et pilote jusqu'au premier badge, à chaque `npm test`.
- `--mute` pour Electron ; `tools/run-electron.js` le passe toujours, les outils ne font plus aucun son.

Corrections
- `src/debug/capture-ui.js` : objet inexistant `super_potion` remplacé par `potion_forte` dans le sac des captures.
- Maison du Marais Gris : drapeau `marais_bouee` posé mais jamais lu, retiré.
- Cendrelune : PNJ `ouvrier_eboulement` et texte `cendrelune_eboulement` renommés `ouvrier_rochers` et `cendrelune_rochers` (mot interdit dans un identifiant).
- `src/data/types.js` : commentaire contenant un mot interdit reformulé.
- Anselme : équipe 45/46/48/48/50 au lieu de 43/45/47/48/50, 66 % avec `--luminas` au lieu de 78 % (cible 55-75).
- Lieutenants du Syndicat ajoutés à `balance-check` (cible 60-80, entrées `extra` qui ne changent pas la collection attendue des autres combats). Mesurés à 7 % (Brisac), 8 % (Gerfaut) et 14 % (Sorel) avec `--luminas`, retouchés : Brisac basilin 22, veluchon 24, lubin 21 (72 %) ; Gerfaut lubinou 27, basilic 29, croquefrou 30 (74 %) ; Sorel velucorne 37, moinbourru 38, ankou 39 (69 %). Aubane inchangée (68 %).
- `tools/autoplay/run.js` : détection du lancement direct qui plantait à l'import.

Vérifié
- `npm run autoplay` : crédits atteints pour les 3 starters, graines 1 et 2.
- `npm run audit` : aucun problème.
- `npm run balance -- --luminas` : 34 combats sur 34 dans leur cible.
- `npm run validate`, `npm test` (411 tests), `npm run check-text`, `npm run check-docs`.

Décisions
- Version 1.2.0 et non 1.0.0 comme l'écrit le prompt : le dépôt était déjà en 1.1.0.
- Mots interdits : seuls les fichiers livrés (`src/`, `electron/`, `assets/`, `build/`, `package.json`, `README.md`) doivent être propres. Les docs et les tests sont comptés pour information. Les identifiants d'attaque `repli` et `gonflette` restent (internes, affichés Contrevent et Lève-Pierre ; les renommer demanderait une migration de sauvegarde).
- Le pilote ne vise pas « niveau 55 sans farm » : il joue moins bien qu'un humain et s'entraîne quand il perd deux fois. La difficulté de référence reste celle de `balance-check`.

Problèmes connus
- Le pilote a besoin d'environ 1 400 à 1 600 combats sauvages forcés et gagne la Ligue vers le niveau 68 à 77 ; ses entraînements tombent sur Brisac, Sélène, Sorel, Corvin à la Forge et les Gardiens.
- Le Grappin n'est requis par aucune étape du scénario (Centrale abandonnée et raccourcis seulement).
- Sans Lumina, le joueur perd la plupart des combats importants à partir de Lazare (inchangé, voir LUMINAS.md).

Reste
- Recette humaine : `docs/RECETTE.md`.
- Suite dans `docs/progress/ROADMAP-FIN.md`.
- Optionnel : PNJ 3 lot 7, familles de Luminas `condition` et `special`.

### 2026-12-24 : roadmap de fin de développement

Fait
- Crédits : `CREDITS_AUTHOR` vaut « Berger Nicolas ».
- `docs/progress/ROADMAP-FIN.md` : installeur Windows, portraits, `.dmg` macOS, recette humaine, version finale 1.3.0 ; le reste est gardé pour plus tard.
- `docs/world-building/characters/IMAGES-A-GENERER.md` : les 30 portraits restants regroupés en 5 images à générer dans ChatGPT, prompts prêts à coller.

Décisions
- Licence : tous droits réservés, comme le README (choix de Nicolas).
- Écoute des 18 pistes faite par Nicolas.
- Portraits générés en grilles de 8 plutôt qu'un par un : la grille `lot-2.png` a suivi ses prompts et l'import la découpe.

### 2026-12-24 : planches visuelles de la recette

Fait
- `npm run screenshots -- --recette` (`src/debug/capture-recette.js`) : 66 captures sans son et 3 planches dans `docs/recette-captures/` (9 écrans clés dans les 6 palettes, 4 zones sombres sans et avec la Lanterne, 4 styles de combat sur le menu d'action). Options changées en mémoire seulement, sans sauvegarde automatique.
- `docs/RECETTE.md` : section « Planches visuelles », 8 cases cochées après relecture des planches.
- `docs/progress/ROADMAP-FIN.md` : installeurs testés en dernier, sur la version 1.3.0.

Vérifié
- Planches relues : textes lisibles dans les 6 palettes, zones sombres éclairées par la Lanterne, arène de l'Ombre sombre même avec FLASH comme prévu.

Décisions
- La ligne de recette de l'arène de l'Ombre est corrigée : elle reste sombre avec FLASH (`dark: 'always'`), seuls les braseros l'éclairent.

### 2026-12-24 : transitions entre les sols et tracé des villes

Fait
- `src/overworld/transitions.js` : surcouches de bord calculées au chargement des cartes extérieures (chemin, pavés face à la nature, quai, rive, coins intérieurs), recalculées quand une case change (arbuste coupé). Dessins `edge_*` dans `src/gfx/sources/tiles/outdoor.js`. Visuel seulement : ids, drapeaux et collisions inchangés.
- Panneaux des villes posés sur les pavés (`sign` du jeu de tuiles `town`).
- Tracé retouché : Port-Ondine (une rue de terre continue, arbres à la place des falaises, quai complet), Vireval (rue en L sans impasses), Cendrelune (clairière vide comblée), Haute-Bise (arbres réalignés), Ombrecourt, Forge-Ardente, Givremont et Citadelle d'Azur (panneaux hors de la chaussée, chemins sans impasse, arbres alignés). Bourg-Sablon inchangé.
- Captures de recette : vue de chaque ville (`planche-villes.png`). `npm run map-preview` dessine les transitions.
- Tests : `tests/transitions.test.js` (6 tests).

Vérifié
- `npm run validate`, `npm test` (417 tests), `npm run audit`, `npm run autoplay` pour les 3 starters (crédits atteints).

Décisions
- Pilote montré sur Port-Ondine (avant / après), puis étendu aux 8 autres villes avec l'accord de Nicolas.
- Les routes profitent aussi des transitions ; leur tracé n'a pas été retouché.


### 2026-12-24 : effets propres aux Luminas

Fait
- Trois effets propres aux Luminas (`src/data/luminas.js`) : `status_power` (effets secondaires des attaques plus fréquents, plafond +50 %), `low_hp_foe` (dégâts contre une cible sous la moitié de ses PV, plafond +20 %), `low_hp_self` (attaque du porteur sous le tiers de ses PV, plafond +25 %). Appliqués dans `damage.js` et `engine.js`, comptés comme déclenchements.
- 9 Luminas : Malice, Emprise, Ascendant (famille Altérations) ; Traque, Curée, Hallali, Sursaut, Hargne, Baroud (nouvelle famille Condition, icône sablier). Catalogue de 89 Luminas, coût total 982.
- `autoLoadout` place les nouvelles clés dans `LOADOUT_ORDER`.
- Autoplay : étape « Halte de Givremont » après la visite de Givremont, pour qu'une défaite ne ramène plus le pilote à Ombrecourt, d'où le chemin vers Oswin est impossible.
- Tests : 4 tests de combat (déclenchements, effets, plafonds).

Vérifié
- `npm run validate`, `npm run check-text`, `npm test` (421 tests), `npm run autoplay` pour les 3 starters (crédits atteints).
- `npm run balance -- --luminas` : 34 combats dans leur cible. Avec `--links 5` : revanches de Lazare (89 %) et d'Anselme (86 %) au-dessus, comme avant.

Décisions
- `first_turn` (Vitesse au premier tour) est refusé : la Vitesse décide déjà la plupart des combats.

### 2026-12-24 : PNJ 3, lot 7, animations des attaques par type

Fait
- `src/battle/ui/move-animations.js` : une animation par type tirée des motifs de `ATTAQUES_V2.md`, durées inchangées. Normal : sabots du charivari. Feu : bûcher de la Saint-Jean. Eau : vague de la Garonne. Flore : tiges de gui et d'ajonc. Foudre : feux de Saint-Elme puis éclair (clignotement coupé avec l'option d'accessibilité, comme avant). Givre : glaçons du Barbegazi. Combat : prise de gouren en deux coups. Toxique : fiole de philtre. Terre : menhir qui sort du sol. Vent : rafales de mistral. Arcane : rond de champignons. Insecte : essaim. Roche : blocs de granit qui éclatent. Ombre : faux de l'Ankou. Métal : cloche de chapelle.
- `stamp` centre les motifs selon leur taille et peut les révéler de bas en haut.
- `npm run move-sheet` (`tools/move-animation-sheet.js`, `tools/fake-canvas.js`) : planche des 15 animations à 6 instants dans `out/move-animations.png`, sans Electron.
- Tests : `tests/move-animations.test.js` (2 tests, les 3 directions).

Vérifié
- Planche relue. `npm test`, `npm run check-docs`.
