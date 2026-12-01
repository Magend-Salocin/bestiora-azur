# Prompt 1 : système de liens

**Statut : fait (lots 0 à 7, 2026-12-01).** Suivi et décisions restantes : `docs/design/LIENS.md`.
**Référence :** [cahier_des_charges_systeme_liens_bestoria.md](../../design/cahier_des_charges_systeme_liens_bestoria.md) (v1.2). « Bestoria » y désigne Bestiora Azur.
**Livrable de référence :** `docs/design/LIENS.md`, créé au lot 0.

## Objectif

Donner à chaque bestiole du joueur 7 liens tirés au hasard, distincts et progressifs (niveaux 1 à 10). Un lien est actif quand un autre membre de l'équipe possède le même. Les liens actifs donnent des bonus de 5 % à 20 % en combat.

Le cahier des charges reste la référence pour tout ce que ce prompt ne modifie pas. Les décisions ci-dessous l'adaptent au jeu réel : combat en 1 contre 1 de type Gen 1, 15 types, stats `hp atk def spa spd spe`, critique fixe à ×1,5, PP sans jauge d'énergie.

## Décisions

| Sujet | Décision |
|---|---|
| Porteurs | Bestioles du joueur uniquement. Sauvages et dresseurs n'ont pas de liens. L'IA et l'équilibrage des adversaires ne changent pas. |
| Moment du tirage | Quand la bestiole entre en possession du joueur (`addCreature`, échange, don, starter, capture, pension), pas dans `createCreature`, qui sert aussi aux adversaires. |
| Équipe engagée | Les 6 membres de `state.party`, actifs, au banc ou KO. La boîte de stockage ne compte pas. L'activation est calculée au début du combat et sur l'écran d'équipe ; elle ne change pas en cours de combat. |
| Activation | Un lien est actif si au moins un autre membre de l'équipe possède le même `id`. Plusieurs partenaires n'activent le lien qu'une fois. Chaque porteur reçoit le bonus de son propre niveau. |
| Liens négatifs | Aucun. Tous les liens sont des bonus. Le champ `is_negative` du cahier est supprimé. |
| Résistance E | Réduit les dégâts reçus des attaques de type E. |
| Faiblesse E | Bonus offensif : augmente les dégâts de la bestiole quand elle utilise une attaque de type E super efficace sur la cible (efficacité > 1). Exemple : « Faiblesse Feu » s'applique à une attaque Feu contre une Flore, pas à une attaque Eau contre une Flore. Le nom affiché sera proposé au lot 0. |
| Liens élémentaires | Une résistance et une faiblesse pour chacun des 15 types de `src/data/types.js`, soit 30 liens, sans restriction d'espèce. Les liens `physical_weakness` et `magic_weakness` du cahier sont supprimés. |
| Nouvelles mécaniques | Ajoutées au combat : régénération (soin de fin de tour en % des PV max), vol de vie (soin en % des dégâts directs infligés), dégâts critiques (le ×1,5 devient augmentable), récupération de PP (remplace l'énergie : chance de ne pas consommer de PP). |
| Unités | Multiplicateur relatif par défaut, y compris pour les chances (critique, précision, esquive, altérations) : +10 % de critique donne 1/16 × 1,10. Chaque définition précise son unité. |
| Cumul | Individuel, sans plafond global. Les modificateurs d'un même calcul s'additionnent puis s'appliquent une seule fois. Chaque lien reste plafonné à 20 %. |
| Valeurs par défaut du §16 | Niveau initial 1. En combat, seuls les liens actifs gagnent de l'XP. Aucun reroll. Tirage uniforme. Courbe du §6 (5 % à 20 %). Tout reste configurable. |

## Catalogue de départ

À compléter et chiffrer au lot 0. Chaque lien doit avoir un effet réel en combat.

| id | Effet | Point d'intégration probable |
|---|---|---|
| `physical_power` | Stat `atk` | `effectiveStat` dans `damage.js` |
| `special_power` | Stat `spa` (remplace `magic_power`) | idem |
| `physical_defense` | Stat `def` | idem |
| `special_defense` | Stat `spd` (remplace `magic_defense`) | idem |
| `speed` | Stat `spe` | `effectiveSpeed` |
| `max_health` | PV max en combat | à proposer au lot 0 |
| `critical_chance` | Chance de critique | `criticalChance` |
| `critical_damage` | Multiplicateur critique | `computeDamage` (nouveau) |
| `accuracy` | Chance de toucher | `rollHit` |
| `evasion` | Chance d'être raté | `rollHit` |
| `status_resistance` | Chance de subir une altération | `status.js` |
| `dot_damage` | Dégâts de poison, brûlure et `leech` infligés | `endOfTurnSide` |
| `dot_resistance` | Mêmes dégâts reçus | `endOfTurnSide` |
| `healing_received` | Soins reçus en combat : attaques, objets, drain, vol de vie, régénération. Pas la Halte. | `heal` |
| `regeneration` | Soin de fin de tour (nouveau) | `endOfTurn` |
| `life_steal` | Soin sur dégâts directs (nouveau), cumulé additivement avec le drain de l'attaque. Pas sur les DOT ni le recul. | effets `after` |
| `pp_recovery` | Chance de ne pas consommer de PP (nouveau, remplace `energy_recovery`) | `engine.js`, décrément des PP |
| `element_resistance_E` × 15 | Dégâts reçus des attaques E | `computeDamage` |
| `element_weakness_E` × 15 | Dégâts infligés par une attaque E super efficace | `computeDamage` |

Les liens de dégâts directs n'affectent pas les DOT, et inversement.

## Sources

- [cahier des charges](../../design/cahier_des_charges_systeme_liens_bestoria.md) : règles, tests attendus (§14), paramètres (§15).
- [GAME_DESIGN.md](../../design/GAME_DESIGN.md), [ARCHITECTURE.md](../../technical/ARCHITECTURE.md), [CONVENTIONS.md](../../technical/CONVENTIONS.md), [DATA_FORMATS.md](../../technical/DATA_FORMATS.md), [SAVE_FORMAT.md](../../technical/SAVE_FORMAT.md).
- `src/battle/logic/` : `creature.js`, `damage.js`, `engine.js`, `status.js`, `effects/`, `experience.js`, `items.js`.
- `src/data/types.js`, `src/data/items.js`, `src/data/formulas.js`.
- `src/state/game-state.js` (`addCreature`, `PARTY_SIZE`), `trade.js`, `daycare.js`, `storage.js`.
- `src/save/save-format.js` (`SAVE_VERSION = 2`, `migrations`).
- `src/ui/summary-screen.js`, `party-screen.js`, `bag-menu.js`, `creature-widgets.js`.
- `tools/validate-data.js`, `tools/validators/texts.js`, `tools/balance-check.js`, `tools/simulate-battle.js`.

## Règles

- Une seule bibliothèque de définitions (`src/data/links.js` ou équivalent). Les liens élémentaires sont générés depuis `TYPE_IDS`.
- Calcul centralisé et pur : pas de `if (creature has link)` dispersé dans les attaques ou les écrans.
- Les liens ne modifient jamais `creature.stats` de façon persistante. Les bonus s'appliquent au moment du calcul de combat.
- Tirage sans remise avec le RNG du projet. Erreur explicite si moins de 7 liens éligibles. Jamais de nouveau tirage au chargement.
- Aucun rééquilibrage des mécaniques existantes. Les nouvelles mécaniques n'ont d'effet que via les liens.
- Textes conformes aux limites de `check-text` et à `tools/forbidden-words.js`. Aucun nom repris d'une franchise existante.
- Interface dans le style existant : pixel art 4 teintes, composants de `src/ui/components`.
- Ne rien présenter comme intégré tant que le code, la sauvegarde et les tests ne sont pas vérifiés.

## Interface

L'écran fait 160 × 144 pixels : 20 caractères de 8 px par ligne, lignes de 16 px, soit 9 lignes au plus. Une ligne de lien `Nom········ N10 +20%` tient en 20 caractères si le nom affiché fait 11 caractères au plus. Le lot 0 confirme cette limite ou propose une alternative (nom abrégé, icône de catégorie, détail sur sélection).

| Écran | Contenu attendu |
|---|---|
| Fiche (`summary-screen.js`) | Nouvelle page 5/5 « Liens » : les 7 liens avec niveau et bonus, marque d'activation (actif dans l'équipe actuelle ou non), catégorie distinguable. Sélection d'un lien : description, bonus exact, XP actuelle et XP du niveau suivant. |
| Équipe (`party-screen.js`) | Accès aux liens communs : pour chaque lien actif, les membres qui le portent et le bonus de chacun. Aucun lien affiché actif sans partenaire. |
| Progression (sac) | Objet d'XP → choix de la bestiole → choix du lien → aperçu (niveau, XP, bonus avant/après) → confirmation → résultat. Lien niveau 10 grisé et refusé. |
| Combat | Aucun ajout par défaut. Le lot 0 peut proposer un message discret (ex. « Liens actifs : 3 ») à valider. |

Respecter la navigation existante (gauche/droite pour les pages, haut/bas pour la bestiole, A/B), les composants de `src/ui/components`, les 4 teintes et les contrôles tactiles.

## Livrable de référence : `docs/design/LIENS.md`

Créé au lot 0, avant tout code :

1. Audit : où brancher chaque effet, risques, écarts avec le cahier.
2. Catalogue complet : `id`, nom affiché, catégorie, effet, unité, courbe par niveau, point d'intégration.
3. Courbes : la courbe du §6 par défaut ; une courbe plus prudente proposée pour les liens puissants (critique, régénération, vol de vie, récupération de PP), toujours entre 5 % et 20 %. Si 5 % au niveau 1 paraît trop fort pour un lien, le signaler plutôt que descendre sous la borne.
4. Progression : XP par niveau, XP par combat (participants seulement, anti-farm contre les adversaires trop faibles), 3 objets d'XP (commun, rare, précieux) avec noms, quantités, prix et sources.
5. Traitement de `max_health` en combat (PV max temporaires, PV courants à la sortie).
6. Modèle de données et migration.
7. Maquettes de l'interface : une maquette texte à l'échelle (20 × 9 caractères) pour la page « Liens » de la fiche, son détail, l'écran des liens communs et chaque étape de la progression. Les noms affichés du catalogue sont validés contre ces maquettes.

## Déroulé par lots

Avant chaque lot, présenter le contenu du lot et attendre mon feu vert ; après, faire un commit et un retour.

| Lot | Contenu |
|---|---|
| 0 | `LIENS.md` complet, maquettes d'interface comprises. Aucun code. |
| 1 | Bibliothèque, paramètres centralisés, générateur (7 liens distincts), validation dans `validate-data`. Tests de génération. |
| 2 | Attribution à l'entrée en possession, sauvegarde v3 et migration des bestioles existantes (équipe, boîte, pension) en une seule fois. Tests de sauvegarde et de migration. |
| 3 | Résolution d'équipe et calcul des modificateurs. Intégration aux stats, dégâts, précision, critique, résistances, faiblesses, altérations et DOT. Tests d'activation, de cumul et d'éléments. |
| 4 | Nouvelles mécaniques : régénération, vol de vie, dégâts critiques, récupération de PP, soins reçus. Tests et rapport `npm run balance` avant/après, sans correction d'équilibrage. |
| 5 | Progression : XP de combat et objets d'XP (contrôles du §10.2, objet consommé seulement en cas de succès). Tests. |
| 6 | Interface conforme aux maquettes validées : page « Liens » de la fiche, liens communs sur l'écran d'équipe, écran de progression via le sac. `check-text`, contrôles tactiles et captures comparées aux maquettes. |
| 7 | Documentation (`GAME_DESIGN.md`, `SAVE_FORMAT.md`, `DATA_FORMATS.md`, `PROGRESS.md`) et vérification finale. |

Chaque lot se termine par `npm run validate`, `npm run check-text` et `npm test`.

## Tests

Couvrir au minimum la liste du §14 du cahier, adaptée :

- Pas de liens sur les adversaires, liens présents après capture, échange et don.
- Un membre KO active toujours ses liens ; un membre de la boîte n'active rien.
- Faiblesse E : bonus sur une attaque E super efficace, aucun bonus sur une attaque E neutre ou sur une attaque d'un autre type.
- Résistance E : aucun effet sur les autres types.
- Vol de vie sans effet sur les DOT et le recul ; récupération de PP sans PP négatifs.
- Chargement et migration sans nouveau tirage ni perte de données.

## Conditions de reprise

1. Lire ce prompt, le cahier des charges et `LIENS.md` s'il existe.
2. Vérifier l'état des lots dans `LIENS.md` et `git log`.
3. Ne pas modifier l'équilibrage existant ni les `id` des bestioles, attaques et objets.
4. Ne pas figer une valeur marquée à confirmer sans la signaler.
5. Exécuter `npm run validate`, `npm run check-text`, `npm test` et `npm run check-docs`.
