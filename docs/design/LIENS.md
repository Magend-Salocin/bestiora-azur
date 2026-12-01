# Système de liens

Document de référence du système de liens de Bestiora Azur. Il adapte le [cahier des charges](cahier_des_charges_systeme_liens_bestoria.md) (v1.2) au jeu réel selon les décisions du [prompt 1 de la phase 3](../prompts/phase-3/prompt-1-liens.md). En cas d'écart, ce document et le prompt priment sur le cahier.

## Suivi des lots

| Lot | Contenu | État |
|---|---|---|
| 0 | Ce document, maquettes comprises | Fait, validé |
| 1 | Bibliothèque, paramètres, générateur, validation | Fait : `src/data/links.js`, `drawLinks`, `tools/validators/links.js`, `tests/links.test.js` |
| 2 | Attribution, sauvegarde v3, migration | Fait : `ensureLinks`, `addCreature(state, creature, rng)`, `tradeCreature`, `migrations[2]` |
| 3 | Résolution d'équipe, modificateurs, intégration combat | Fait : `resolveTeamLinks`, `linkModifiers`, `side.links`, stats, PV max, critique, précision, éléments, altérations, DOT |
| 4 | Régénération, vol de vie, dégâts critiques, PP, soins reçus | Fait : mécaniques, `npm run balance -- --links N`, rapport ci-dessous |
| 5 | XP de combat, objets d'XP | Fait : `addLinkXp`, `battleLinkXp`, événement `link_level_up`, Rubans et emplacements. Utilisation depuis le sac au lot 6 |
| 6 | Interface | Fait : page 5/5 de la fiche, LIENS dans le menu de l'équipe, Rubans depuis le sac, glyphe `◆`, icônes, réplique de la Pr Morvan. Captures dans [liens-rendus/](liens-rendus/) |
| 7 | Documentation, vérification finale | Fait : GAME_DESIGN, MECHANICS, SAVE_FORMAT, DATA_FORMATS, COMMANDS, PROGRESS |

## Décisions

Propositions validées telles quelles après le lot 0. Toutes restent configurables.

| # | Sujet | Décision | Section |
|---|---|---|---|
| D1 | Identifiant et nom du lien « Faiblesse E » | `element_affinity_<type>`, nom « Affinité Feu » | 2 |
| D2 | Noms courts limités à 9 caractères (au lieu de 11) | Nécessaire pour la marque d'activation et l'icône de catégorie | 7 |
| D3 | Courbe prudente | 5, 6, 7, 8, 9, 10, 11, 12, 13, 15 % | 3 |
| D4 | Liens sur la courbe prudente | Régénération, vol de vie, récupération de PP, esquive. Pas le critique, faible en unité relative | 3 |
| D5 | Régénération : 5 % des PV max par tour dès le niveau 1 est fort | Option B (après le lot 7) : courbe prudente, soin tous les deux tours (`LINK_CONFIG.regenerationInterval = 2`) | 3 |
| D6 | XP par niveau, XP de combat, anti-farm | Tableaux de la section 4 | 4 |
| D7 | Objets d'XP : noms, quantités, prix, sources | Ruban Simple, Ruban Tressé, Ruban d'Azur | 4 |
| D8 | PV courants à la sortie du combat | PV − bonus, minimum 1 si vivante | 5 |
| D9 | Migration : tirage déterministe par `uid` | Recharger une sauvegarde v2 non réenregistrée redonne les mêmes liens | 6 |
| D10 | Message de montée de niveau d'un lien en fin de combat | Oui, un message par niveau gagné | 4 |
| D11 | Message « Liens actifs : N » au début du combat | Non | 7 |
| D12 | Explication des liens au joueur | Une réplique de la Pr Morvan après le choix du starter (lot 6) | 7 |

## 1. Audit

### Points d'intégration

| Besoin | Fichier, fonction | Intégration |
|---|---|---|
| Définitions | `src/data/links.js` (nouveau) | Catalogue, paramètres, courbes. Liens élémentaires générés depuis `TYPE_IDS` |
| Tirage, XP, résolution, modificateurs | `src/battle/logic/links.js` (nouveau, pur) | `drawLinks`, `ensureLinks`, `resolveTeamLinks`, `linkModifiers`, `addLinkXp` |
| Entrée en possession | `addCreature` (`game-state.js`), `tradeCreature` (`trade.js`) | `ensureLinks(creature, rng)` : tire seulement si `links` est absent. `addCreature` reçoit un `rng` |
| Appelants de `addCreature` | `battle-scene.js:621` (capture), `script-runner.js:104` et `:152` (don, starter), outils `debug/` | Passent leur `rng` |
| Modificateurs en combat | `createBattleState` (`battle-state.js`) | Calcule `side.links[index]` pour chaque membre au début du combat. Les adversaires, sans `links`, reçoivent des modificateurs nuls |
| Stats | `effectiveStat`, `effectiveSpeed` (`damage.js`) | Paramètre `mods` optionnel ; sans `mods`, résultat inchangé |
| Critique | `criticalChance`, `computeDamage` | Chance × (1 + v) ; multiplicateur 1,5 × (1 + v) |
| Précision, esquive | `rollHit` | Chance × max(0, 1 + précision − esquive) |
| Éléments | `computeDamage` | Multiplicateur unique (1 + affinité − résistance) |
| Altérations | `applyMajorStatus`, `applyConfusion` (`status.js`) | Tirage de résistance supplémentaire, seulement si v > 0 |
| DOT | `endOfTurnSide` (`status.js`) | Brûlure, poison, poison grave, piège, `leech` |
| Soins reçus | `heal` (`status.js`), `useItem` (`engine.js`) | Multiplicateur appliqué avant le plafond des PV max |
| Régénération | `endOfTurn` (`engine.js`) | Après les DOT du camp, un tour sur deux, si la bestiole est vivante |
| Vol de vie | `performMove` (`engine.js`), effets `drain` et `dream_drain` | Additionné à la fraction de drain, sinon soin séparé |
| Récupération de PP | `useMove` (`engine.js`), décrément des PP | Tirage avant le décrément, seulement si v > 0 |
| PV max | `createBattleState`, `distributeExperience`, `battle-scene.js:619` | Voir section 5 |
| XP de combat | `distributeExperience` (`engine.js`) | À chaque K.O. adverse, pour les participants vivants |
| Objets d'XP | `items.js` (données), `field-items.js`, `bag-menu.js` | Nouvel effet `link_xp` |
| Sauvegarde | `save-format.js` | `SAVE_VERSION = 3`, `migrations[2]` |
| Validation | `tools/validators/` (nouveau `links.js`), `texts.js` | Catalogue, courbes, textes, mots interdits |
| Interface | `summary-screen.js`, `party-menu.js`, `bag-menu.js`, `font-glyphs.js` | Page 5/5, écran des liens de l'équipe, progression, glyphe `◆` |

### Risques

1. Montée de niveau en combat : `gainExperience` appelle `recalculateStats`, qui efface le bonus de PV max. Il faut le réappliquer après chaque montée de niveau dans `distributeExperience`.
2. `heal` ne vérifie pas que la bestiole est vivante. Le vol de vie après `self_destruct` ranimerait le lanceur : le vol de vie exige un lanceur vivant.
3. Reproductibilité : chaque nouveau tirage aléatoire (altération, PP) n'a lieu que si le bonus est supérieur à 0. Les combats sans liens consomment le RNG comme aujourd'hui, donc les tests et `npm run simulate` restent identiques.
4. IA : `expectedDamage` (`ai.js`) appelle `computeDamage` sans `mods`. L'IA ne voit pas les liens du joueur et son comportement ne change pas. Elle sous-estime légèrement une bestiole liée, ce qui est accepté.
5. Vitesse : `effectiveSpeed` sert aussi au calcul de fuite (`tryRun`). Le lien `speed` améliore donc la fuite. Accepté et documenté.
6. Dégâts fixes (`fixed_damage`, `level_damage`, `half_hp_damage`, `ohko`, `counter`) : ils ne passent pas par `computeDamage` et ignorent les liens de stats, de critique et d'éléments. Ils restent des dégâts directs pour le vol de vie.
7. `npm run balance` utilise des bestioles sans liens : le rapport avant/après du lot 4 demande un scénario « avec liens » dans `tools/balance-check.js`.
8. Tirage uniforme : 30 liens élémentaires sur 47, soit 4,5 liens élémentaires par bestiole en moyenne. Ces liens sont étroits (un seul type). Le poids de tirage est configurable si le résultat déplaît en jeu.
9. Sauvegardes existantes : équipe, 12 boîtes de 30 et pension. Voir section 6.

### Écarts avec le cahier

| Cahier | Ce document |
|---|---|
| `is_negative`, `physical_weakness`, `magic_weakness` | Supprimés : aucun lien négatif |
| `element_weakness_E` : dégâts reçus augmentés | `element_affinity_E` : dégâts infligés augmentés par une attaque E super efficace (D1) |
| `magic_power`, `magic_defense` | `special_power`, `special_defense` (stats `spa`, `spd`) |
| `energy_recovery` | `pp_recovery` : chance de ne pas consommer de PP |
| Pourcentages de chance en points ou relatifs | Toujours relatifs |
| Liens sur toute instance | Bestioles du joueur uniquement |
| Recalcul à chaque changement d'équipe en combat | Inutile : l'équipe ne change pas pendant un combat |
| Graine optionnelle | Pas de graine stockée, sauf pour la migration, dérivée de `uid` (D9) |

## 2. Catalogue

### Définition

```js
{
  id: 'physical_power',      // stable, snake_case
  name: 'Force',             // nom complet, 18 caractères au plus (détail, équipe, messages)
  shortName: 'Force',        // 9 caractères au plus (listes)
  category: 'attack',        // attack | defense | care | resistance | affinity
  effect: 'stat',            // clé de modificateur, voir section 3
  params: { stat: 'atk' },   // ou { type: 'feu' } pour les liens élémentaires
  curve: 'standard',         // standard | prudent
  weight: 1,                 // poids de tirage
  enabled: true,
  description: 'Augmente l’Attaque.', // 3 lignes de 18 caractères au plus
}
```

Catégories, chacune avec une icône 8 × 8 (`ui/link/<category>`, nouvelle au lot 6) :

| Catégorie | Nom affiché | Icône dans les maquettes |
|---|---|---|
| `attack` | Attaque | `A` |
| `defense` | Défense | `D` |
| `care` | Soin | `S` |
| `resistance` | Résistance | `R` |
| `affinity` | Affinité | `F` |

### Liens généraux (17)

| id | Nom | Cat. | Effet | Unité | Courbe | Point d'intégration |
|---|---|---|---|---|---|---|
| `physical_power` | Force | attack | Stat `atk` | Relatif | standard | `effectiveStat` |
| `special_power` | Mystique | attack | Stat `spa` | Relatif | standard | `effectiveStat` |
| `speed` | Célérité | attack | Stat `spe` | Relatif | standard | `effectiveSpeed` |
| `critical_chance` | Instinct | attack | Chance de critique | Relatif (1/16 × 1,10) | standard | `criticalChance` |
| `critical_damage` | Estocade | attack | Multiplicateur critique | Relatif (1,5 × 1,10) | standard | `computeDamage` |
| `accuracy` | Précision | attack | Chance de toucher | Relatif | standard | `rollHit` |
| `dot_damage` | Usure | attack | DOT infligés | Relatif | standard | `endOfTurnSide` |
| `physical_defense` | Carapace | defense | Stat `def` | Relatif | standard | `effectiveStat` |
| `special_defense` | Barrière | defense | Stat `spd` | Relatif | standard | `effectiveStat` |
| `max_health` | Vitalité | defense | PV max en combat | Relatif | standard | `createBattleState` |
| `evasion` | Esquive | defense | Chance d'être raté | Relatif | prudent | `rollHit` |
| `status_resistance` | Aplomb | defense | Chance de subir une altération | Relatif | standard | `status.js` |
| `dot_resistance` | Endurance | defense | DOT reçus | Relatif | standard | `endOfTurnSide` |
| `healing_received` | Guérison | care | Soins reçus en combat | Relatif | standard | `heal`, `useItem` |
| `regeneration` | Renouveau | care | Soin tous les deux tours | % des PV max | prudent | `endOfTurn` |
| `life_steal` | Voracité | care | Soin sur dégâts directs | % des dégâts | prudent | `performMove` |
| `pp_recovery` | Sobriété | care | Chance de ne pas consommer de PP | Chance absolue (v) | prudent | `useMove` |

Les noms ont été vérifiés contre `tools/forbidden-words.js` et ne recoupent aucun nom d'attaque ou d'objet.

### Liens élémentaires (30)

Générés pour chaque type de `TYPE_IDS` :

| Modèle | id | Nom | Nom court | Description |
|---|---|---|---|---|
| Résistance | `element_resistance_<type>` | `Résistance <Type>` | `<Type>` | Dégâts réduits des attaques `<Type>` reçues. |
| Affinité | `element_affinity_<type>` | `Affinité <Type>` | `<Type>` | Dégâts accrus des attaques `<Type>` super efficaces. |

Le type le plus long (Toxique, Insecte) donne « Résistance Toxique », 18 caractères. Dans les listes, le nom court est le nom du type et l'icône de catégorie distingue la résistance de l'affinité.

### Tirage

- 7 liens sans remise parmi les liens `enabled`, proportionnellement à `weight` (uniforme par défaut), avec `rng.weighted`.
- Moins de 7 liens éligibles : `Error('Not enough eligible links: N < 7')`.
- Probabilité qu'un lien donné soit actif dans une équipe de 6 : 1 − (1 − 7/47)^5 ≈ 55 %, soit environ 3,9 liens actifs par bestiole. Dans une équipe de 3 : environ 28 %, soit 1,9 lien actif.

## 3. Courbes et application

### Courbes

| Niveau | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| `standard` (§6) | 5 | 6 | 8 | 9 | 11 | 13 | 14 | 16 | 18 | 20 |
| `prudent` (D3) | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 15 |

Choix de courbe (D4) :

- Critique : en unité relative, 20 % donne 1/16 × 1,20 = 7,5 % de chance au lieu de 6,25 %, et un critique à ×1,8 au lieu de ×1,5. L'effet moyen est faible : courbe standard.
- Esquive : à 20 %, l'adversaire rate une attaque sur cinq, autant qu'un cran d'esquive. Courbe prudente.
- Vol de vie et récupération de PP : effets modérés, courbe prudente demandée par le prompt.
- Régénération (D5) : 5 % des PV max par tour au niveau 1, 15 % au niveau 10 avec la courbe prudente. C'est fort dans un combat en 1 contre 1, où un tour de soin gratuit pèse beaucoup. Option B retenue après la mesure du lot 4. Options étudiées :
  - A (par défaut) : garder la courbe prudente, mesurer avec `npm run balance` au lot 4 ;
  - B : changer l'unité en « v % des PV max tous les deux tours » ;
  - C : réserver la régénération aux tours où la bestiole n'a pas attaqué.

### Formules

v est la valeur du lien en fraction (0,14 pour 14 %). Les modificateurs d'un même calcul s'additionnent, puis s'appliquent une seule fois.

| Effet | Formule | Arrondi |
|---|---|---|
| Stats `atk def spa spd spe` | stat × cran × (1 + v) | `floor`, minimum 1 |
| Vitesse paralysée | (stat × cran × (1 + v)) ÷ 4 | comme aujourd'hui |
| Chance de critique | base × (1 + v) | aucun |
| Dégâts critiques | 1,5 × (1 + v) | dans le multiplicateur |
| Précision, esquive | précision × cran × max(0, 1 + précision_att − esquive_déf) | aucun ; `accuracy: null` ne rate jamais |
| Éléments | max(0, 1 + affinité_att[type si efficacité > 1] − résistance_déf[type]) | dans le multiplicateur |
| Altération | après les vérifications existantes, échec si `rng.next() < v` | aucun |
| DOT | base × max(0, 1 + usure_source − endurance_porteur) | `floor`, minimum 1 |
| Soins reçus | montant × (1 + v), puis plafond des PV max | `floor` |
| Régénération | PV max × v, puis soins reçus, à la fin des tours pairs du combat (2, 4, 6…) | `floor`, minimum 1 |
| Vol de vie | dégâts directs × (fraction de drain + v), puis soins reçus | `floor`, minimum 1 |
| Récupération de PP | PP non consommé si `rng.next() < v` | aucun |

Précisions :

- Les liens de stats s'appliquent aussi à l'auto-attaque de confusion, qui utilise l'Attaque et la Défense de la bestiole.
- Altérations concernées : brûlure, poison, paralysie, sommeil, gel et confusion infligés par l'adversaire. Pas le sommeil de `rest`, ni la confusion de fin de `rampage`, ni la peur, le piège ou `leech`.
- DOT : brûlure, poison, poison grave, piège (`trap`) et `leech`. La source est la bestiole qui a infligé l'effet, enregistrée dans `status.by` ou `volatile.trap.by` / `volatile.leech.by` (index dans l'équipe). Les dégâts de `leech` augmentés augmentent aussi le soin de `leech`.
- Dégâts directs pour le vol de vie : les coups d'une attaque, dégâts fixes compris. Exclus : DOT, recul, `struggle` sur soi, confusion. Le lanceur doit être vivant après l'attaque.
- Soins reçus : `heal_half`, `rest`, drain, `leech`, objets `heal_hp` en combat, vol de vie, régénération. Exclus : `revive`, soins hors combat, Halte.
- Messages : la régénération et le vol de vie réutilisent le texte `heal` (« récupère des PV »). La récupération de PP et la résistance aux altérations sont silencieuses : l'attaque d'altération échoue avec le message existant.

### Cumul et bornes

- Un lien est plafonné à 20 %. Aucun plafond global.
- Les seules bornes ajoutées sont max(0, …) sur les multiplicateurs qui combinent deux sources. Avec une seule bestiole liée par calcul (les adversaires n'ont pas de liens), elles ne sont jamais atteintes en jeu.
- Cas extrême : une attaque super efficace avec `physical_power` et l'affinité au niveau 10 fait 1,2 × 1,2 = ×1,44 de dégâts, et ×1,73 avec un critique sous `critical_damage` niveau 10.

## 4. Progression

### XP par niveau

`xp` est l'XP acquise dans le niveau actuel. Elle repart à 0 à chaque niveau et reste à 0 au niveau 10.

| Passage | 1→2 | 2→3 | 3→4 | 4→5 | 5→6 | 6→7 | 7→8 | 8→9 | 9→10 | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| XP | 20 | 30 | 40 | 50 | 60 | 70 | 90 | 110 | 130 | 600 |

### XP de combat

| Paramètre | Valeur |
|---|---|
| Moment | À chaque K.O. adverse, dans `distributeExperience` |
| Bénéficiaires | Participants vivants (liste `winners` existante), liens actifs seulement |
| XP par K.O. de bestiole sauvage | 1 |
| XP par K.O. de bestiole de dresseur | 4 |
| Anti-farm | 0 XP si le niveau de l'adversaire est inférieur au niveau du participant − 5 |
| Fuite, défaite | Pas de K.O., donc pas d'XP. L'XP déjà gagnée pendant un combat perdu reste acquise |

Estimation : environ 680 bestioles de dresseurs dans le jeu, post-jeu compris. Une bestiole de l'équipe principale fait de l'ordre de 80 à 100 K.O. de dresseurs, soit 350 à 450 XP par lien actif. Ses liens actifs atteignent donc le niveau 7 ou 8 vers la Ligue sans objets. Estimation à vérifier en jeu.

Message (D10) : un message par niveau gagné, juste après les messages d'XP du K.O. qui l'a donné : « Lien Force de {CREATURE} : niveau 8 ! ». Les bonus du combat en cours ne changent pas : les modificateurs sont calculés au début du combat.

### Objets d'XP

Nouvel effet d'objet `link_xp` (`params.amount`), utilisable sur le terrain seulement.

| id | Nom | XP | Prix | Description | Sources proposées |
|---|---|---|---|---|---|
| `ruban_simple` | Ruban Simple | 30 | 1 000 | Donne 30 XP à un lien d’une bestiole. | Comptoirs dès le badge 2, 3 objets au sol, 1 caché |
| `ruban_tresse` | Ruban Tressé | 100 | 4 000 | Donne 100 XP à un lien d’une bestiole. | Comptoir de Haute-Bise et suivants, 3 objets cachés |
| `ruban_azur` | Ruban d’Azur | 300 | 0 | Donne 300 XP à un lien d’une bestiole. | Bibliothèque Engloutie, Cœur de la Forge, Col des Échos |

Emplacements (lot 5) :

| Objet | Vente | Au sol | Caché |
|---|---|---|---|
| Ruban Simple | Port-Ondine (badge Eau), Vireval, Cendrelune, Haute-Bise, Ombrecourt, Forge-Ardente, Givremont | Route 4 (2,2), Route 6 (13,16), Route 8 (13,2) | Tunnel Obscur (18,7) |
| Ruban Tressé | Haute-Bise, Ombrecourt, Forge-Ardente, Givremont | | Falaises de Bise (14,7), Marais Gris (16,25), Îlots (14,6) |
| Ruban d’Azur | | Bibliothèque Engloutie (6,1) | Cœur de la Forge (20,14), Col des Échos (13,14) |

Les objets au sol sont dans des impasses atteignables, pour ne bloquer aucun passage. Les objets cachés sont sur des obstacles bordant un chemin. Le Comptoir de la Citadelle ne vend pas de Ruban : la Ligue simulée par `npm run balance` reste comparable. Les dresseurs revanche ne donnent pas de Ruban (scripts inchangés).

Contrôles (§10.2) : l'objet est dans le sac, la bestiole existe, le lien appartient à la bestiole, le lien n'est pas au niveau 10. L'objet n'est retiré qu'après la confirmation et l'ajout d'XP. L'XP au-delà du niveau 10 est perdue ; l'aperçu l'indique.

## 5. PV max en combat

Règle alignée sur `recalculateStats`, qui fait déjà varier les PV courants de la variation des PV max :

1. Début du combat (`createBattleState`, sur la copie de l'équipe) : bonus = floor(PV max × v). `stats.hp += bonus`. Si la bestiole est vivante, `hp += bonus`. Le bonus est noté dans `side.links[index].maxHpBonus`.
2. Montée de niveau en combat : après `gainExperience`, réappliquer le bonus recalculé sur les nouveaux PV max.
3. Fin du combat (fonction pure appelée avant `battle-scene.js:619`) : `stats.hp -= bonus`. Si la bestiole est vivante, `hp = max(1, hp − bonus)`, plafonné aux PV max normaux. Une bestiole K.O. reste à 0 (D8).

Effet : les PV bonus servent de réserve qui disparaît à la sortie, sans soin gratuit et sans K.O. hors combat. L'écran de combat montre les PV augmentés, la fiche et l'équipe montrent toujours les PV normaux.

## 6. Modèle de données et migration

### Instance

```js
creature.links = [
  { id: 'physical_power', level: 7, xp: 35 },
  { id: 'element_resistance_feu', level: 1, xp: 0 },
  // 7 entrées, ids distincts, ordre du tirage = ordre d'affichage
];
```

- Un id inconnu ou un lien `enabled: false` est conservé dans la sauvegarde. Il n'a pas d'effet, n'active rien et s'affiche « ??? ».
- `creature.stats` n'est jamais modifié hors de la copie de combat.

### État de combat

```js
state.sides[side].links = [
  { active: ['physical_power'], mods: { atk: 0.14, resistance: { feu: 0.05 }, ... }, maxHpBonus: 12 },
  // un par membre de l'équipe ; modificateurs nuls pour l'adversaire
];
```

Clés de `mods` : `atk def spa spd spe maxHp critChance critDamage accuracy evasion statusResistance dotDamage dotResistance healing regeneration lifeSteal ppRecovery`, plus `resistance` et `affinity` indexés par type. Valeurs en fraction, absentes = 0.

### Fonctions (`src/battle/logic/links.js`)

| Fonction | Rôle |
|---|---|
| `drawLinks(rng)` | 7 liens distincts au niveau de départ |
| `ensureLinks(creature, rng)` | Tire seulement si `links` est absent |
| `resolveTeamLinks(party)` | Liste des liens actifs de chaque membre |
| `linkModifiers(creature, activeIds)` | Objet `mods` |
| `linkValue(linkId, level)` | Bonus en pourcentage selon la courbe |
| `addLinkXp(link, amount)` | XP, montées de niveau, plafond 10 ; retourne les niveaux gagnés |

### Sauvegarde v3

- `SAVE_VERSION = 3`. `migrations[2]` ajoute `links` à chaque bestiole de l'équipe, des 12 boîtes et de la pension (`daycare.creature`) qui n'en a pas.
- Le tirage de migration utilise `createRng(hash(uid))` (FNV-1a 32 bits). La migration reste pure et redonne les mêmes liens si une sauvegarde v2 est rechargée avant d'être réenregistrée (D9). Aucune autre donnée n'est modifiée.
- Le fichier de secours existant (`save.bak.json`) conserve la version précédente au premier enregistrement.
- Tests : migration v2 → v3 sans perte, deux chargements donnent les mêmes liens, le chargement d'une sauvegarde v3 ne relance jamais le tirage.

## 7. Maquettes

Écran de 160 × 144 pixels : 20 colonnes de 8 px, lignes de 16 px. Conventions des maquettes :

- `▶` curseur, `◆` lien actif (nouveau glyphe), `N` glyphe de niveau existant (`GLYPH_LEVEL`) ;
- `A D S R F` icônes de catégorie (section 2) ;
- les cadres `┌─┐` sont les fenêtres existantes (`drawWindowFrame`), bordures de 8 px ;
- une ligne de liste fait exactement 20 colonnes : curseur, icône, nom court (9), marque, niveau (3), espace, bonus (4). D'où la limite de 9 caractères (D2). La liste n'a pas de cadre, comme l'écran d'équipe.

### Fiche, page 5/5 « Liens »

Gauche/droite change de page, haut/bas change de bestiole, A entre dans la liste, B ferme.

```
Galtza          5/5
▶AForce    ◆N 7 +14%
 DCarapace  N 3  +8%
 RFeu      ◆N 1  +5%
 FToxique   N 2  +6%
 SRenouveau◆N 4  +8%
 ACélérité  N 1  +5%
 REau      ◆N10 +20%
◆ actif  A : détails
```

Le bonus affiché est celui du niveau actuel, actif ou non. L'activation est calculée sur `state.party`. Une bestiole de la boîte n'a pas de marque `◆`.

### Détail d'un lien

Après A sur la page 5. Haut/bas parcourt les 7 liens, B revient à la page.

```
                5/5
┌──────────────────┐
│Résistance Feu    │
│Résistance   actif│
│Dégâts réduits des│
│attaques Feu      │
│reçues.           │
│N 1  bonus     +5%│
│XP            0/20│
│Niveau suiv.   +6%│
└──────────────────┘
```

Au niveau 10 : `XP             MAX` et `Niveau maximal`.

### Liens de l'équipe

Nouvelle entrée LIENS dans le menu de l'équipe (RÉSUMÉ, ORDRE, LIENS, ANNULER). Seuls les liens actifs sont listés, avec le nombre de porteurs. `▼` en bas indique la suite.

```
LIENS DE L'ÉQUIPE
▶RFeu            ×3
 AForce          ×2
 SRenouveau      ×2
 FToxique        ×2



A détail   B retour
```

A sur un lien : les porteurs et le bonus de chacun.

```
Résistance Feu
Galtza     N 1  +5%
Farfadet   N 4  +9%
Tarasquin  N10 +20%




B retour
```

Sans lien actif : « Aucun lien actif. » puis, sur le même écran : « Un lien s’active quand un autre membre de l’équipe le possède. »

### Progression par le sac

1. Sac → Ruban Tressé → UTILISER.
2. Écran d'équipe « Sur qui ? ». Une bestiole dont les 7 liens sont au niveau 10 affiche « Aucun effet. ».
3. Choix du lien. Les liens au niveau 10 sont dessinés dans une teinte plus claire ; A affiche « Ce lien est au niveau maximal. ».

```
Quel lien ?
▶AForce    ◆N 7 +14%
 DCarapace  N10 +20%
 RFeu      ◆N 1  +5%
 FToxique   N 2  +6%
 SRenouveau◆N 4  +8%
 ACélérité  N 1  +5%
 REau      ◆N10 +20%
Ruban Tressé +100 XP
```

4. Aperçu en haut, confirmation dans la boîte de dialogue en bas : « Utiliser ? », avec la fenêtre OUI / NON placée dans la boîte de dialogue (option `choiceBox`). À sa place habituelle, elle cachait les valeurs « Après ». Si l'XP dépasse le niveau 10, la ligne XP « Après » indique `MAX (70 perdus)`.

```
┌──────────────────┐
│Force             │
│Avant   N 7   +14%│
│XP           35/90│
│Après   N 8   +16%│
│XP          45/110│
└──────────────────┘
```

5. Résultat en dialogue : « Le lien Force de {CREATURE} passe au niveau 8 ! », ou « Le lien Force de {CREATURE} gagne 30 XP. » sans changement de niveau. Ces textes utilisent la variable `{LINK}` (nom complet).

### Rendu réel (lot 6)

`npm run screenshots -- --links` écrit les six écrans dans [liens-rendus/](liens-rendus/) : [page Liens](liens-rendus/links-page.png), [détail](liens-rendus/links-detail.png), [liens de l'équipe](liens-rendus/links-team.png), [porteurs](liens-rendus/links-holders.png), [choix du lien](liens-rendus/links-choice.png), [aperçu et confirmation](liens-rendus/links-preview.png). Ils suivent les maquettes ; `N` y est le glyphe de niveau existant, qui s'affiche « Nv ». Les lignes des fenêtres sont vérifiées par `tests/links-ui.test.js` pour les 47 liens et les 10 niveaux.

### Combat

Aucun ajout d'affichage des liens (D11). Seuls les messages existants servent (soins, échecs), plus le message de montée de niveau de fin de combat (D10).

### Explication au joueur (D12)

Une réplique de la Pr Morvan après le choix du starter : « Chaque bestiole a 7 liens. Un lien s’active quand une autre bestiole de ton équipe a le même. » Texte vérifié par `check-text` au lot 6.

## Rapport d'équilibrage (lot 4)

Mesuré le 2026-12-01 avec `npm run balance` (200 combats par starter, graine 1). `--links N` donne à chaque bestiole simulée du joueur 7 liens tirés au hasard, tous au niveau N, sans forcer les liens communs. Le tirage utilise son propre RNG : les combats sont les mêmes qu'avec les liens désactivés, aux bonus près. Sans `--links`, la sortie est identique à celle d'avant le lot 3. Aucune correction d'équilibrage n'a été faite.

Taux de victoire moyen des trois starters :

| Combat | Équipe | Sans liens | Niveau 5 | Niveau 10 | Cible |
|---|---|---|---|---|---|
| rival_1 | 1 | 66 | 66 | 66 | 60-80 |
| garance | 3 | 76 | 80 | 78 | 55-75 |
| rival_2 | 3 | 75 | 79 | 78 | 60-80 |
| mael | 3 | 71 | 73 | 76 | 55-75 |
| selene | 3 | 77 | 77 | 81 | 55-75 |
| aubin | 3 | 69 | 72 | 76 | 55-75 |
| rival_3 | 3 | 77 | 82 | 81 | 60-80 |
| rival_4 | 3 | 61 | 64 | 64 | 60-80 |
| ysolde | 3 | 74 | 76 | 80 | 55-75 |
| rival_5 | 3 | 70 | 72 | 73 | 60-80 |
| lazare | 3 | 67 | 71 | 70 | 55-75 |
| corvin_qg | 3 | 59 | 66 | 65 | 55-75 |
| brune | 3 | 67 | 70 | 70 | 55-75 |
| corvin_forge | 3 | 61 | 68 | 71 | 55-75 |
| oswin | 3 | 75 | 77 | 76 | 55-75 |
| rival_6 | 3 | 74 | 74 | 76 | 60-80 |
| Revanches (8) | 6 | 67 en moyenne | 75 | 79 | 55-75 |
| Ligue complète | 6 | 61 | 72 | 77 | 45-65 |

Hors cible : garance et selene l'étaient déjà sans liens. Avec des liens au niveau 5 s'ajoutent rival_3, ysolde, oswin, 4 revanches et la Ligue. Au niveau 10, c'est la majorité des champions, les revanches et la Ligue.

Constats :

- Avec 3 bestioles, l'effet reste modéré : +3 points en moyenne au niveau 5, +4 au niveau 10. Environ 28 % des liens sont actifs (section 2).
- Avec 6 bestioles, l'effet double : +8 à +11 points au niveau 5, +12 à +16 au niveau 10. Environ 55 % des liens sont actifs.
- Régénération (D5), mesurée sur la Ligue en neutralisant seulement son effet, tirage inchangé : 72 % avec, 67 % sans au niveau 5 ; 77 % avec, 68 % sans au niveau 10. Elle représente à elle seule environ la moitié du gain de la Ligue.

Pistes : option B ou C de D5 pour la régénération, ou relever les cibles des revanches et de la Ligue, que l'équipe du joueur atteint avec des liens au niveau 7 ou 8 selon la section 4.

### Après l'option B de D5

Mesure refaite avec la régénération tous les deux tours (mêmes graines) :

| Combat | Sans liens | Niveau 5 | Niveau 10 |
|---|---|---|---|
| Champions et rivaux (équipe de 3), moyenne | 70 | 72 (73 avant) | 75 (74 avant) |
| Revanches (équipe de 6), moyenne | 67 | 74 (75 avant) | 79 (79 avant) |
| Ligue complète | 61 | 72 (72 avant) | 71 (77 avant) |

- Part de la régénération sur la Ligue, tirage inchangé : 72 % avec, 67 % sans au niveau 5 ; 71 % avec, 68 % sans au niveau 10. Au niveau 10, elle passe de 9 à 3 points.
- L'écart au niveau 5 ne bouge pas : la régénération y pesait déjà peu, et l'écart observé reste dans le bruit de la mesure (environ ±3 points sur 600 combats).
- La Ligue reste hors cible (71-72 % pour 45-65 %), comme 3 revanches sur 8 au niveau 5. L'écart restant vient de l'ensemble des liens, pas d'un lien isolé.

### Nouvelles cibles

Décision : les liens récompensent la composition d'équipe, la fin de partie peut donc être un peu plus facile. Les cibles de `tools/balance-check.js` sont élargies, avec ou sans `--links` :

| Combats | Avant | Après |
|---|---|---|
| Revanches des champions | 55-75 % | 55-85 % |
| Ligue complète | 45-65 % | 45-75 % |
| Champions, rivaux | inchangées | inchangées |

Résultat : toutes les revanches et la Ligue sont dans la cible sans liens et avec des liens au niveau 5. Au niveau 10, seule la revanche de Lazare (89 %) dépasse. Restent hors cible, sans lien avec ce changement : Garance et Sélène sans liens (76 et 77 %, déjà le cas avant les liens), et quelques champions de milieu de partie avec des liens, dont les cibles n'ont pas été modifiées.

## Décisions restantes

| Sujet | État | Options |
|---|---|---|
| Équilibrage de fin de partie avec liens | Réglé : option B de D5 et cibles élargies (revanches 55-85 %, Ligue 45-75 %) | Revoir la revanche de Lazare si des liens au niveau 10 deviennent courants |
| Champions de milieu de partie avec liens | Garance, Sélène, Ysolde, Oswin entre 77 et 80 % avec des liens (cible 55-75 %) | Laisser tel quel, ou élargir aussi la cible des champions |
| Courbe XP et gains de combat (D6) | Valeurs en place, non vérifiées en partie réelle | Ajuster `LINK_CONFIG` après un essai |
| Poids de tirage | Uniforme : 30 liens élémentaires sur 47 | Réduire le poids des liens élémentaires si les tirages paraissent trop étroits |

## Tests prévus

| Lot | Tests |
|---|---|
| 1 | 7 liens distincts ; 30 liens élémentaires présents et tirables ; deux tirages différents pour une même espèce ; erreur sous 7 liens éligibles ; courbes entre 5 et 20 % ; niveaux 1 et 10 |
| 2 | Pas de liens sur les adversaires ; liens après capture, échange, don, starter ; migration équipe, boîtes, pension sans perte ; deux chargements identiques |
| 3 | Lien inactif sans partenaire ; actif avec un partenaire ; trois partenaires = un seul bonus ; bonus selon le niveau de chaque porteur ; K.O. actif, boîte inactive ; position sans effet ; résistance Feu sans effet sur l'Eau ; affinité seulement si super efficace et du même type ; multiplicateurs jamais négatifs ; DOT et dégâts directs séparés |
| 4 | Vol de vie sans effet sur DOT et recul, additionné au drain ; pas de PP négatifs ; régénération après DOT ; soins reçus ; rapport `npm run balance` avant/après |
| 5 | XP de combat des seuls liens actifs et participants ; anti-farm ; objet valide, objet refusé non consommé, niveau 10 bloqué |
| 6 | `check-text`, contrôles tactiles, captures comparées aux maquettes |
