# Système de Luminas

Document de référence du système de Luminas de Bestiora Azur. Il adapte le [récapitulatif](../prompts/phase-3/recap_luminas_bestoria_prompt_claude_opus.md) (v1.0) au jeu réel. En cas d'écart, ce document prime.

Les Luminas sont des capacités passives à effet fixe, collectionnées par le joueur, maîtrisées en combat puis équipées librement. Elles complètent les [liens](LIENS.md) sans les modifier : un lien est propre à une Bestiole et tiré au hasard, une Lumina est un choix du joueur.

## Suivi des lots

| Lot | Contenu | État |
|---|---|---|
| 0 | Ce document, maquettes comprises | Fait, validé |
| 1 | Catalogue, paramètres, champ `rarity`, validateur | Fait : `src/data/luminas.js`, `rarity` sur les 150 espèces, `tools/validators/luminas.js`, `tests/luminas.test.js` |
| 2 | Collection, règles d'équipement, capacité, sauvegarde v4 | Fait : `src/battle/logic/luminas.js`, `state.luminas`, `SAVE_VERSION = 4`, `migrations[3]`, `tests/luminas-equipment.test.js` |
| 3 | Intégration au combat, plafonds, déclenchements | Fait : `battleLuminas`, `luminaModifiers`, `mergeModifiers`, `recordTrigger`, `config.luminas`, `tests/luminas-battle.test.js` |
| 4 | Maîtrise, paliers de combat, messages | Fait : `battleTier`, `masteryXp`, `battleMasteryGains`, `applyBattleMastery`, texte `lumina_mastered`, `tests/luminas-progress.test.js` |
| 5 | Obtention : tirage, dresseurs, objets, script | Fait : `drawLumina`, `trainerLuminaReward`, `wildLuminaReward`, `give_lumina`, entrées de carte `lumina`, Prisme de Lumina, répartition ci-dessous, `tests/luminas-rewards.test.js` |
| 6 | Interface | Fait : `src/ui/luminas-screen.js`, `src/ui/lumina-widgets.js`, page 6/6 de la fiche, entrées LUMINAS, `tests/luminas-ui.test.js`, captures dans [luminas-rendus](luminas-rendus/) |
| 7 | Équilibrage (`npm run balance -- --luminas`), documentation | Fait : valeurs et plafonds divisés par deux, Luminas des dresseurs (B8), `autoLoadout`, `TRAINER_LUMINA_SHARES`, rapport section 9, MECHANICS et SAVE_FORMAT |

## Décisions

| # | Sujet | Décision |
|---|---|---|
| B1 | Lumina non maîtrisée | Équipable sur une seule Bestiole à la fois. Elle coûte ses points et son effet est actif. Une fois maîtrisée, toutes les Bestioles peuvent l'équiper en même temps |
| B2 | Exemplaires | Un seul par Lumina. Un tirage pioche d'abord parmi les Luminas non possédées. Une Lumina déjà possédée donne de l'XP de maîtrise, ou rien si elle est maîtrisée |
| B3 | Rareté | Nouveau champ `rarity` sur les 150 espèces, prérempli depuis `catchRate` |
| B4 | Cumul | Addition de tous les bonus. La part des Luminas est plafonnée par clé de modificateur. Les liens ne sont pas plafonnés par ce mécanisme |
| B5 | Paliers de combat | Sauvage = Facile ; dresseur = Normal ; Syndicat Opale et rival = Difficile ; champion = Élite ; Gardien, Fondateur et légendaire = Boss |
| B6 | Configuration au-dessus de la capacité | Ne peut pas arriver en jeu (section 4). Après une mise à jour qui rééquilibre les valeurs : rien n'est retiré, la Bestiole est signalée, et aucune de ses Luminas ne s'applique en combat jusqu'à correction |
| B7 | Bonus spéciaux de capacité | Permanents uniquement |
| E1 | Échelle | Capacité de 20 environ au départ, 400 au plus. Coûts de 2 à 50 selon la puissance |
| E2 | Équipement | Hors combat uniquement. Une Lumina qui ferait dépasser la capacité n'est pas proposée |
| B8 | Puissance (lot 7) | Les rivaux, le Syndicat Opale, les champions et les Gardiens portent aussi des Luminas (section 3). Valeurs et plafonds environ deux fois plus bas que la proposition du lot 1, Vitesse plafonnée à 10 % |

## 1. Audit

### Ce qui existe

| Domaine | Réalité du code | Conséquence |
|---|---|---|
| Stats | `hp atk def spa spd spe`, crans `acc eva` | « Magique » = spécial (`spa`, `spd`). « Énergie » = PP |
| Éléments | 15 types (`TYPE_IDS`) | Bonus élémentaires par type uniquement |
| Modificateurs | `side.links[i].mods`, lus par `modsOf` et `activeMods` dans tout le moteur | Les Luminas produisent les mêmes clés : aucun nouveau calcul de combat pour les effets existants |
| Rareté | Absente. `catchRate` suit le stade d'évolution (190 ou 255 au stade 1, 120 au stade 2, 45 ou 75 au dernier, 3 pour les légendaires) | Champ `rarity` (B3) |
| Difficulté | `kind: wild / trainer`, `musicIntro` de la classe, `legendary` seulement dans `battle-setup.js` | `battleTier(config)` ; `legendary` transmis à l'état du combat |
| Objets tenus | Absents | Les Luminas ne passent pas par le sac |

### Points d'intégration

| Besoin | Fichier, fonction | Intégration |
|---|---|---|
| Définitions | `src/data/luminas.js` (nouveau) | `LUMINA_CONFIG`, `LUMINAS`, `LUMINA_CAPS` |
| Règles | `src/battle/logic/luminas.js` (nouveau, pur) | Section 6 |
| Rareté | `src/data/creatures.js`, `tools/validators/creatures.js` | Champ `rarity`, ajustement `luminaAdjust` optionnel |
| Modificateurs | `createSide` (`battle-state.js`) | `side.luminas[i]`, fusion dans `side.mods[i]` lu par `modsOf` |
| PV max | `applyMaxHpBonus`, `keepMaxHpBonus` | Inchangés : ils lisent les modificateurs fusionnés |
| Déclenchements | `regenerate`, `applyLifeSteal`, `savesPp`, `applyMajorStatus`, `applyConfusion` | Compteur par Lumina, seulement si elle contribue à l'effet |
| Palier | `createBattleState`, `battle-setup.js` | `config.tier` |
| Maîtrise | `battle-scene.js`, après `partyAfterBattle` | `applyBattleMastery(gameState, summary)` |
| Collection | `game-state.js` | `state.luminas`, `giveLumina` |
| Obtention | `script-runner.js`, `trainers/*.js`, `items.js`, `validators/obtainability.js` | Section 5 |
| Sauvegarde | `save-format.js` | Section 7 |
| Interface | `start-menu.js`, `party-menu.js`, `summary-screen.js` | Section 8 |

### Risques

1. Reproductibilité : comme pour les liens, un nouveau tirage aléatoire n'a lieu que si un bonus est supérieur à 0. Sans Lumina, `npm run simulate` et les tests restent identiques.
2. IA : `expectedDamage` ignore les modificateurs du joueur, liens comme Luminas. Accepté, comme pour les liens.
3. Vitesse : un bonus `spe` améliore aussi la fuite (`tryRun`). Accepté.
4. Dégâts fixes : ils ignorent les bonus de stats, de critique et d'éléments, comme pour les liens.
5. Équilibrage : avec 400 points, une Bestiole de fin de partie porte de 10 à 25 Luminas. Le plafond par clé (section 3) limite leur effet, et les dresseurs importants en portent aussi (B8, section 9).
6. Échange : la Bestiole donnée emporte sa configuration. Si elle portait une Lumina non maîtrisée, celle-ci redevient libre. La collection n'est jamais modifiée.

## 2. Catalogue

### Définition

```js
{
  id: 'bravoure',            // stable, snake_case
  name: 'Bravoure',          // 18 caractères au plus
  shortName: 'Bravoure',     // 9 caractères au plus (listes)
  family: 'offense',         // offense | defense | element | care | status | condition | special
  effect: 'stat',            // effets des liens (LINK_EFFECTS), plus les nouveaux de la section 3
  params: { stat: 'atk' },
  value: 10,                 // en %, fixe
  cost: 12,                  // 2 à 50
  trigger: false,            // true si l'effet est ponctuel (bonus d'XP de déclenchement)
  enabled: true,
  description: 'Augmente l’Attaque.', // 3 lignes de 18 caractères au plus
}
```

Plusieurs Luminas peuvent porter le même effet avec des valeurs différentes (`Bravoure` +10 %, `Ardeur` +20 %). Elles se cumulent sous le plafond de la clé. C'est ce qui donne de la profondeur à l'échelle de 400 points sans niveaux d'amélioration.

### Familles

| Famille | Nom affiché | Effets | État |
|---|---|---|---|
| `offense` | Offensive | `stat` (`atk`, `spa`, `spe`), `crit_chance`, `crit_damage`, `accuracy`, `dot_damage` | Existants |
| `defense` | Défensive | `stat` (`def`, `spd`), `max_hp`, `evasion`, `dot_resistance` | Existants |
| `element` | Élémentaire | `element_resistance`, `element_affinity` (par type) | Existants |
| `care` | Soin | `healing`, `regeneration`, `life_steal`, `pp_recovery` | Existants |
| `status` | Altérations | `status_resistance`, `status_power` | Existants |
| `condition` | Condition | `low_hp_foe`, `low_hp_self` | Existants depuis le 2026-12-24 |
| `special` | Spéciale | Au cas par cas | À valider |

### Catalogue (lot 1)

89 Luminas dans `src/data/luminas.js` : 59 générales, en trois forces pour la plupart des effets, et 30 élémentaires générées depuis `TYPE_IDS`. Valeurs calibrées au lot 7 (section 9), coûts inchangés. Les 9 Luminas de `status_power`, `low_hp_foe` et `low_hp_self` sont ajoutées le 2026-12-24.

| Effet | Faible | Moyenne | Forte | Déclenchement |
|---|---|---|---|---|
| `atk` | Vigueur +3 % (5) | Bravoure +6 % (12) | Ardeur +12 % (28) | Non |
| `spa` | Lucidité +3 % (5) | Sagesse +6 % (12) | Transe +12 % (28) | Non |
| `spe` | Allant +2 % (5) | Pas Léger +4 % (12) | Fougue +8 % (28) | Non |
| `crit_chance` | Flair +12 % (4) | Perçant +25 % (10) | Lynx +50 % (24) | Oui |
| `crit_damage` | Tranchant +5 % (5) | Coup Net +10 % (14) | Botte +20 % (32) | Oui |
| `accuracy` | Mire +3 % (3) | Visée +5 % (8) | Justesse +8 % (14) | Non |
| `dot_damage` | Rouille +8 % (2) | Érosion +15 % (5) | Ravage +25 % (10) | Non |
| `def` | Cuir +3 % (5) | Écorce +6 % (12) | Rempart +12 % (28) | Non |
| `spd` | Voile +3 % (5) | Calme +6 % (12) | Égide +12 % (28) | Non |
| `max_hp` | Souffle +3 % (6) | Solidité +6 % (15) | Colosse +12 % (34) | Non |
| `evasion` | Furtif 2 % (10) | Brume 3 % (18) |  | Non |
| `dot_resistance` | Tenace 8 % (2) | Endurci 15 % (5) | Inaltéré 25 % (10) | Non |
| `status_resistance` | Stoïque 5 % (4) | Sang-Froid 12 % (10) | Placide 20 % (20) | Oui |
| `healing` | Douceur +5 % (3) | Bienfait +10 % (6) | Grâce +18 % (12) | Oui |
| `regeneration` | Rosée 1 % (12) | Sève Douce 2 % (20) | Source 3 % (45) | Oui |
| `life_steal` | Appétit 2 % (8) | Avidité 4 % (18) | Soif 6 % (40) | Oui |
| `pp_recovery` | Frugal 4 % (4) | Économe 8 % (8) | Ascèse 12 % (16) | Oui |
| `status_power` | Malice +15 % (4) | Emprise +30 % (10) | Ascendant +50 % (20) | Oui |
| `low_hp_foe` | Traque +5 % (5) | Curée +10 % (12) | Hallali +20 % (26) | Oui |
| `low_hp_self` | Sursaut +8 % (5) | Hargne +15 % (12) | Baroud +25 % (26) | Oui |
| `element_resistance` | Garde <Type> 8 % (6), nom court `G.<Type>` |  |  | Non |
| `element_affinity` | Ferveur <Type> 8 % (6), nom court `F.<Type>` |  |  | Non |

Entre parenthèses : le coût. Coût total du catalogue : 982 points, soit 2,5 fois la capacité maximale. Le joueur doit donc choisir, même avec toute la collection maîtrisée. La famille `special` reste vide.

Le validateur (`tools/validators/luminas.js`) refuse un nom déjà pris par une attaque, un objet, un lien ou une autre Lumina. La police n'a pas le caractère « Œ » : les noms n'en contiennent pas.

## 3. Effets en combat

### Fusion et plafond (B4)

Au début du combat, pour chaque Bestiole du joueur :

```
mods[clé] = liens[clé] + min(somme des Luminas[clé], LUMINA_CAPS[clé])
```

`resistance` et `affinity` sont plafonnés type par type. Les formules d'application sont celles des liens ([LIENS.md, section 3](LIENS.md#3-courbes-et-application)), appliquées une seule fois sur la valeur fusionnée.

Plafonds de la part des Luminas (`LUMINA_CAPS`, lot 7) :

| Clé | Plafond | Clé | Plafond |
|---|---|---|---|
| `atk def spa spd` | 15 % | `evasion` | 5 % |
| `spe` | 10 % | `statusResistance` | 25 % |
| `maxHp` | 15 % | `dotDamage`, `dotResistance` | 25 % |
| `critChance` | 50 % (soit 3/32) | `healing` | 25 % |
| `critDamage` | 20 % | `regeneration` | 3 % |
| `accuracy` | 10 % | `ppRecovery` | 15 % |
| `lifeSteal` | 8 % | `resistance[type]`, `affinity[type]` | 15 % |
| `statusPower` | 50 % | `lowHpFoe` | 20 % |
| `lowHpSelf` | 25 % | | |

Cas extrême : `atk` avec lien niveau 10 (20 %) et Luminas au plafond (15 %) donne ×1,35 sur l'Attaque. La Vitesse a le plafond le plus bas : au même niveau, quelques points suffisent à frapper en premier, ce qui décide la plupart des combats simulés (section 9).

### Effets propres aux Luminas

Validés par Nicolas le 2026-12-24 ; les liens ne les utilisent pas.

| Effet | Application | Code |
|---|---|---|
| `status_power` | Chance d'effet secondaire des attaques offensives × (1 + v), au plus 100 ; un effet sûr reste sûr | `rollSecondaryEffect` (`engine.js`) |
| `low_hp_foe` | Dégâts × (1 + v) contre un adversaire sous 50 % de ses PV | `computeDamage` (`damage.js`, `LOW_HP_FOE`) |
| `low_hp_self` | Attaque ou Att. Spé. de l'attaque × (1 + v) quand la bestiole est sous 33 % de ses PV | `computeDamage` (`damage.js`, `LOW_HP_SELF`) |

Chacun compte comme un déclenchement (XP de maîtrise) quand il s'applique. `first_turn` (Vitesse au premier tour) est refusé : la Vitesse décide déjà la plupart des combats (section 9). La famille `special` reste vide.

### Déclenchements

Un effet compte comme déclenché quand il produit un événement : soin de régénération, vol de vie, PP économisé, altération évitée, coup critique, soin augmenté. Une Lumina de stat permanente ne se déclenche jamais : sa maîtrise repose sur l'XP de base. Si un lien et une Lumina contribuent au même effet, le déclenchement est compté pour chaque Lumina qui y contribue.

Points de comptage (lot 3) :

| Effet | Compté quand | Fichier |
|---|---|---|
| `crit_chance`, `crit_damage` | Chaque coup critique du porteur | `performMove` |
| `pp_recovery` | Un PP n'est pas dépensé | `savesPp` |
| `status_resistance` | Une altération est évitée par le tirage de résistance | `resistsStatus` |
| `regeneration` | Un soin de régénération rend des PV | `heal` |
| `life_steal` | Un soin de vol de vie, ou un drain augmenté par le vol de vie | `heal` |
| `healing` | Un soin du porteur est augmenté, objets compris | `heal`, `useItem` |

Aucun tirage aléatoire n'est ajouté : sans Lumina équipée, un combat avec la même graine est identique.

### Luminas des dresseurs (B8)

Au début d'un combat de dresseur, chaque bestiole adverse qui n'a pas de champ `luminas` reçoit `autoLoadout(bestiole, FULL_COLLECTION, budget)` : toutes les Luminas activées, maîtrisées, dans cet ordre de préférence : sa meilleure stat d'attaque, PV max, défenses, Vitesse, affinité de ses propres types, vol de vie, régénération, critique, puis le reste. Chaque Lumina est prise de la plus forte à la plus faible tant que le budget le permet et que la clé n'a pas atteint son plafond. Les résistances élémentaires ne sont jamais choisies.

| Palier | Budget (part de la capacité, `LUMINA_CONFIG.trainerLoadout`) |
|---|---|
| Facile, Normal | Aucune Lumina |
| Difficile (rival, Syndicat Opale) | 75 % |
| Élite (champion, revanches) | 85 % |
| Boss (Gardien, Fondateur) | 100 % |

`TRAINER_LUMINA_SHARES` (`src/data/trainers.js`) remplace la part de quelques dresseurs : rival 1 sans Lumina (le joueur n'en a pas encore), rival 4 25 %, rival 6 50 %, Aubin 50 %, Anselme 100 %. Les bestioles sauvages, légendaires comprises, n'en ont pas. La configuration est calculée sur la copie de combat : les données des dresseurs ne changent pas. Aucun affichage : comme le joueur, l'adversaire n'annonce pas ses Luminas.

### Configuration invalide (B6)

Si le coût total dépasse la capacité, la Bestiole n'a aucun modificateur de Lumina pendant le combat. Une Lumina équipée mais absente de la collection n'agit pas non plus. Le combat ne reçoit la collection du joueur que par `config.luminas` : `npm run simulate` reste sans Lumina du joueur, `npm run balance` en donne avec `--luminas`. Ses liens restent actifs. Une Lumina non maîtrisée portée par cette Bestiole ne gagne pas d'XP.

## 4. Capacité

```
capacité = min(400, rareté + ajustement d'espèce + bonus de niveau + bonus spéciaux)
```

| Composante | Valeur |
|---|---|
| Rareté | `commune` 20 (`catchRate` 190, 255), `peu_commune` 24 (120), `rare` 28 (75), `tres_rare` 32 (45), `legendaire` 40 (3). Exception : Servarmure (120) est `tres_rare`, car Servan (45) évolue en elle |
| Ajustement d'espèce | `luminaAdjust` de −4 à +4, absent = 0 |
| Bonus de niveau | floor((niveau − 5) × 3,4), minimum 0 : 0 au niveau 5, 85 au niveau 30, 323 au niveau 100 |
| Bonus spéciaux | `creature.luminaBonus`, +10 par Prisme de Lumina, 4 au plus (40) |

Exemples : un starter niveau 5 a 20 points ; une Bestiole de dernier stade niveau 50 en a 32 + 153 = 185 ; une légendaire niveau 70 avec 4 Prismes en a 40 + 221 + 40 = 301.

La capacité ne baisse jamais en jeu :

- le bonus de niveau ne fait que monter ;
- les bonus spéciaux sont permanents (B7) ;
- le validateur vérifie que `rareté + ajustement` d'une évolution est supérieur ou égal à celui de l'espèce d'origine.

Seul un changement de ces valeurs dans une mise à jour peut produire une configuration invalide (B6).

## 5. Maîtrise et obtention

### XP de maîtrise

| Paramètre | Valeur |
|---|---|
| Moment | Fin d'un combat gagné, ou d'une capture contre une Bestiole sauvage |
| Bénéficiaires | Luminas non maîtrisées qui agissent (section 3) sur une Bestiole qui a combattu au moins un adversaire, même si elle a été mise K.O. ensuite |
| XP de base | Facile 5, Normal 10, Difficile 15, Élite 20, Boss 30 |
| Bonus de déclenchement | +2 par déclenchement, 6 au plus par combat |
| Anti-farm | 0 XP si le plus haut niveau adverse est inférieur de plus de 5 au niveau de la Bestiole |
| Seuil | 40 + 4 × coût : 48 XP pour un coût de 2, 240 XP pour un coût de 50 |
| Fuite, défaite | Aucune XP |

Exemple : une Lumina de coût 12 (88 XP) se maîtrise en 9 combats de dresseur, ou en 3 combats de champion.

Message en fin de combat, un par Lumina maîtrisée : « Lumina Bravoure maîtrisée ! ». Pas de message pour l'XP seule. Il s'affiche après les messages de victoire, de gain d'argent ou de capture.

Paliers (`BATTLE_TIER_RULES`, lot 4) :

| Combat | Palier |
|---|---|
| Sauvage | Facile |
| Sauvage légendaire (`wild_battle` avec `legendary`) | Boss |
| Dresseur de classe à musique `trainer` | Normal |
| Syndicat Opale (`villain`), rival | Difficile |
| Champion, championne (`leader`) | Élite |
| Gardien, gardienne, Fondateur Opale | Boss |
| Dresseur avec un champ `tier` | Ce palier |

L'anti-farm compare le niveau de la Bestiole en fin de combat au plus haut niveau de l'équipe adverse.

### Obtention (B2)

`giveLumina(state, id)` : nouvelle entrée `{ xp: 0 }` si la Lumina n'est pas possédée, sinon `duplicateXp` (30) d'XP de maîtrise si elle n'est pas maîtrisée, sinon rien.

`drawLumina(state, rng, pool)` : tire parmi les Luminas activées et non possédées du `pool`. Si toutes sont possédées, tire parmi les non maîtrisées et donne `duplicateXp`. Si toutes sont maîtrisées, ne donne rien.

| Source | Mécanisme |
|---|---|
| Dresseurs | `TRAINER_LUMINAS` (`src/data/trainers.js`) : id fixe ou `'draw'`, donné à la première victoire (drapeau `lumina_<dresseur>`) |
| Combats sauvages | `wildDrawChance` (3 %) de tirage après une victoire ou une capture, sauf légendaire |
| Scripts | `give_lumina { lumina, flag? }` : id fixe ou `'draw'` ; avec `flag`, donnée une seule fois |
| Coffres et lieux secrets | Entrée `items` ou `hiddenItems` d'une carte avec `lumina` (id ou `'draw'`) au lieu de `item` |
| Prisme de Lumina | Objet `prisme_lumina`, effet `lumina_capacity` (+10, 40 au plus par Bestiole) |

Le validateur vérifie que chaque Lumina activée a une source ; le tirage sauvage couvre tout le catalogue.

Répartition (lot 5) :

| Source | Lumina |
|---|---|
| Garance, Maël, Sélène, Aubin | Écorce, Bienfait, Pas Léger, Rosée |
| Ysolde, Lazare, Brune, Oswin | Brume, Perçant, Bravoure, Sagesse |
| Gardiens Métal, Combat, Givre, Terre | Rempart, Ardeur, Égide, Colosse |
| Rival, combat final de la Ligue | Fougue |
| Fulgorine, Volcarde, Mirelle, Glacerne, Azurel (victoire ou capture) | Lynx, Botte, Source, Soif, Transe |
| Rivaux 1 à 6, lieutenants Brisac, Gerfaut, Sorel, Aubane, Corvin ×2 | Tirage (12) |
| Revanches des 8 champions, Gardiens « plus », rival du post-jeu | Tirage (13) |
| Coffres : Grotte des Cascades, Tunnel Obscur, Tour Mémoire (3e étage), Centrale, Bibliothèque Engloutie, Cœur de la Forge, Col des Échos, Falaises de Bise | Tirage (8) |
| Lieux secrets : routes 6, 7, 8, Marais Gris, Îlots, Grotte des Échos | Tirage (6) |

Total : 18 Luminas fixes et 39 tirages. Les coffres sont sur des impasses : les retirer de la carte ne coupe aucun passage. Le Marais Gris, presque entièrement aquatique, n'a qu'un lieu secret ; son coffre est aux Falaises de Bise.

Prismes de Lumina : 4 cachés (Cœur de la Forge, Col des Échos, Pic d'Azur, Grotte Boréale), puis en vente au Comptoir de la Citadelle après la Ligue (10 000, entrée de stock avec `flag: 'ligue_terminee'`).

## 6. Modèle de données

### Collection du joueur

```js
state.luminas = {
  bravoure: { xp: 35 },           // possédée, en cours de maîtrise
  ecorce: { mastered: true },     // maîtrisée, pour toujours
};
```

### Bestiole

```js
creature.luminas = ['ecorce', 'bravoure'];   // ids distincts, ordre d'équipement
creature.luminaBonus = 10;                   // absent = 0
```

La capacité n'est jamais sauvegardée. Un id inconnu ou désactivé est conservé, n'a pas d'effet, ne compte pas dans le coût et s'affiche « ??? ».

### État de combat

```js
state.sides[0].luminas = [
  { applied: ['ecorce', 'bravoure'], mods: { def: 0.1, atk: 0.1 }, triggers: { seve_douce: 2 } },
];
// links[i].mods porte tous les modificateurs du membre : liens + part plafonnée des Luminas.
// modsOf et activeMods le lisent ; le moteur ne distingue pas l'origine d'un bonus.
state.sides[0].links[0].mods; // { atk: 0.3, def: 0.1, resistance: {}, affinity: {} }
state.tier = 'normal'; // lot 4
```

### Fonctions (`src/battle/logic/luminas.js`)

| Fonction | Rôle |
|---|---|
| `luminaCapacity(creature)` | Capacité, section 4 (lot 2) |
| `levelCapacityBonus(level)` | Bonus de niveau (lot 2) |
| `luminaCost(creature)` | Coût total des Luminas connues et activées (lot 2) |
| `configStatus(creature)` | `valid` ou `over_capacity` (lot 2) |
| `equippedLuminas(creature)`, `luminaBonusOf(creature)` | Accesseurs : un champ absent vaut `[]` ou 0 (lot 2) |
| `ownedCreatures(state)` | Équipe, boîtes et pension (lot 2) |
| `holderOf(state, id, except)` | Bestiole qui porte la Lumina, ou null (lot 2) |
| `equipProblem(state, creature, id)` | `null` ou `unknown`, `not_owned`, `duplicate`, `over_capacity`, `held_elsewhere` (lot 2) |
| `equipableLuminas(state, creature, { includeHeld })` | Luminas équipables, dans l'ordre d'obtention (lot 2) |
| `equipLumina(state, creature, id, { move })`, `unequipLumina(creature, id)` | Équipement ; `move` reprend une Lumina non maîtrisée portée ailleurs. Le retrait est toujours permis (lot 2) |
| `addMasteryXp(state, id, amount)` | XP, passage à `mastered` ; retourne `true` si maîtrisée (lot 2) |
| `giveLumina(state, id)` | Obtention, section 5 (lot 2) |
| `luminaModifiers(creature)` | Modificateurs, vides si la configuration est invalide (lot 3) |
| `mergeModifiers(links, luminas)` | Fusion avec plafonds (lot 3) |
| `battleTier(config)` | Palier B5 (lot 4) |
| `masteryXp(tier, triggers, participant, foes)` | XP d'un combat pour une Lumina (lot 4) |
| `drawLumina(state, rng, pool)` | Tirage, section 5 (lot 5) |
| `autoLoadout(creature, collection, budget)`, `equipTrainerLuminas(party, tier, trainer)` | Configuration automatique, Luminas des dresseurs (lot 7) |

`held_elsewhere` : l'écran d'équipement propose de la déplacer. Le déplacement la retire de l'autre Bestiole, gratuitement et sans perte d'XP.

## 7. Sauvegarde v4

- `SAVE_VERSION = 4`. `migrations[3]` ajoute `luminas: {}`. `'luminas'` rejoint `SAVED_STATE_KEYS`.
- Les Bestioles ne sont pas réécrites : `creature.luminas ?? []` et `creature.luminaBonus ?? 0` partout, via deux accesseurs.
- Migration pure, sans tirage. Les liens et les autres données ne changent pas.
- `save.bak.json` conserve la version précédente au premier enregistrement.

## 8. Maquettes

Mêmes conventions que [LIENS.md, section 7](LIENS.md#7-maquettes). `★` marque une Lumina maîtrisée, `○` une Lumina en cours de maîtrise (nouveaux glyphes). `O D E S A C X` : icônes de famille dans les maquettes. En jeu, les familles offensive, défensive, soin et élémentaire reprennent les icônes de lien attaque, défense, soin et affinité ; les altérations ont une spirale (`lumina/<famille>` dans l'atlas `ui`).

### Accès

Rendus du lot 6 : `npm run screenshots -- --luminas`, dans [luminas-rendus](luminas-rendus/).

Écarts avec les maquettes :

- Le détail d'une Lumina a 8 lignes : nom, famille et coût, description sur 3 lignes, bonus, maîtrise (`★` une fois maîtrisée), porteur. Le porteur est le nom de la Bestiole pour une Lumina non maîtrisée, `×N` pour une Lumina maîtrisée portée par N Bestioles, `-` sinon.
- Équipement : les points sont en haut à droite (`32/47`, `52/47 !` en dépassement). Dans la liste d'ajout, le porteur d'une Lumina à déplacer s'affiche sous la liste (`Portée : Galtza`), puis la question « Prendre Mire à Galtza ? ». Gauche ou B revient sans rien ajouter.
- Configuration invalide (B6) : le message s'affiche à l'ouverture de l'écran d'équipement, puis « Capacité dépassée ! » reste sous la liste.
- Fiche, page 6/6 : la liste, les points et « ★ maîtrisée A détail » ; A parcourt les détails comme la page des liens.
- Première Lumina obtenue : le message `lumina_first` indique où l'équiper (menu BESTIOLES, puis LUMINAS). C'est un message du jeu, pas une réplique de la Pr Morvan.

- Menu Start : nouvelle entrée `LUMINAS` (collection), après `BESTIOLES`, visible dès la première Lumina obtenue.
- Menu de l'équipe : `RÉSUMÉ`, `LIENS`, `LUMINAS`, `ORDRE` (équipement de la Bestiole choisie).
- Fiche : page 6/6 « Luminas », en lecture seule.

### Collection

```
LUMINAS       12/80
▶OBravoure   ★  12
 DÉcorce     ★  12
 SSèveDouce  ○  20
 EGarde Feu  ★   6
 OPerçant    ○  10
 SÉconome    ★   8
 DSolidité   ○  15
A détail   B retour
```

Détail d'une Lumina non maîtrisée :

```
┌──────────────────┐
│Sève Douce        │
│Soin       coût 20│
│Rend 3 % des PV   │
│max tous les deux │
│tours.            │
│Maîtrise    35/120│
│Portée : Galtza   │
└──────────────────┘
```

### Équipement

```
Galtza  Points 32/47
▶OBravoure   ★  12
 SSèveDouce  ○  20
 
 
 
 
 
A retirer  ▶ ajouter
```

Droite ouvre la liste des Luminas équipables. Celles qui feraient dépasser la capacité sont absentes (E2). Celles portées par une autre Bestiole sont suivies de son nom et demandent une confirmation de déplacement. La liste défile au-delà de 7 lignes.

Configuration invalide (B6) : la ligne des points s'affiche `Points 52/47 !` et un message explique que les Luminas de cette Bestiole sont inactives en combat jusqu'à correction.

### Combat

Aucun affichage nouveau pendant le combat. Les messages existants (soins, échecs) suffisent, plus le message de maîtrise en fin de combat.

## 9. Rapport d'équilibrage (lot 7)

Mesuré le 2026-12-04 avec `npm run balance` (200 combats par starter, graine 1).

`--luminas` donne à chaque bestiole simulée du joueur la collection attendue avant ce combat, puis `autoLoadout` dans toute sa capacité. Cette collection comprend les récompenses fixes des combats précédents de `MATCHUPS` et `DRAWS_PER_BATTLE` (2) tirages par combat précédent, qui représentent rivaux, lieutenants, coffres, lieux secrets et tirages sauvages. Tout est maîtrisé. C'est un joueur attentif : un joueur qui équipe moins ou maîtrise moins se situe entre les deux premières colonnes. Le tirage a son propre RNG : les combats restent ceux de la même graine, aux bonus près.

### Valeurs du lot 1

Avec les valeurs et plafonds proposés au lot 1, et sans Lumina pour les dresseurs, les champions passent de 59-75 % à 95-100 % dès Ysolde, les revanches à 98-100 %, la Ligue de 61 à 96 %. Essais faits pour en sortir (60 combats par starter, environ ±5 points) :

- Vitesse seule, une Lumina à +5 % : Lazare de 66 à 78 %, Anselme de 71 à 91 %. Au même niveau, frapper en premier décide le combat.
- Plafonds divisés par 4 : encore +15 à +30 points dès le milieu du jeu.
- Capacité presque trois fois plus faible (1,2 point par niveau au lieu de 3,4) et plafonds divisés par 3 : 77 à 96 % sur les combats mesurés.

Tant que seul le joueur en porte, des Luminas qui comptent rendent la fin du jeu triviale. D'où B8 : les dresseurs importants en portent aussi, avec des valeurs et des plafonds divisés par deux.

### Résultat

Taux de victoire moyen des trois starters, en % :

| Combat | Joueur sans Lumina | `--luminas` | `--luminas --links 5` | Cible |
|---|---|---|---|---|
| rival_1 | 66 | 66 | 66 | 60-80 |
| garance | 69 | 73 | 72 | 55-75 |
| rival_2 | 68 | 73 | 74 | 60-80 |
| mael | 55 | 64 | 67 | 55-75 |
| lieutenant_brisac | 67 | 74 | 75 | 60-80 |
| selene | 57 | 69 | 72 | 55-75 |
| aubin | 58 | 67 | 70 | 55-75 |
| rival_3 | 51 | 75 | 77 | 60-80 |
| lieutenant_gerfaut | 59 | 73 | 78 | 60-80 |
| rival_4 | 55 | 64 | 65 | 60-80 |
| ysolde | 63 | 70 | 70 | 55-75 |
| rival_5 | 65 | 71 | 73 | 60-80 |
| lazare | 17 | 56 | 58 | 55-75 |
| lieutenant_sorel | 35 | 69 | 72 | 60-80 |
| corvin_qg | 32 | 71 | 73 | 55-75 |
| brune | 39 | 59 | 61 | 55-75 |
| lieutenant_aubane | 14 | 68 | 72 | 60-80 |
| corvin_forge | 21 | 71 | 75 | 55-75 |
| oswin | 17 | 68 | 72 | 55-75 |
| rival_6 | 28 | 72 | 71 | 60-80 |
| Revanches (8) | 12 à 40 | 62 à 83 | 68 à 89 | 55-85 |
| Ligue complète | 1 | 56 | 64 | 45-75 |

- Avec `--luminas`, les 34 combats sont dans leur cible depuis la recette du 2026-12-24 : équipe d'Anselme montée de 43/45/47/48/50 à 45/46/48/48/50 (78 % à 66 %), lieutenants du Syndicat ajoutés à la mesure et retouchés (Brisac 7 % à 72 %, Gerfaut 8 % à 74 %, Sorel 14 % à 69 %). Ces lignes ont été mesurées après ces changements ; les autres sont celles du lot 7, inchangées.
- Mesure refaite après l'ajout des effets propres aux Luminas (`status_power`, `low_hp_foe`, `low_hp_self`) : les 34 combats restent dans leur cible avec `--luminas`, à 3 points près des valeurs précédentes.
- Avec des liens au niveau 5 en plus, les revanches de Lazare (89 %) et d'Anselme (86 %) dépassent de 1 à 4 points, comme les liens seuls avant l'élargissement des cibles.
- Sans Lumina, le joueur perd la plupart des combats importants à partir de Lazare. Les cibles se lisent désormais avec `--luminas` : c'est le joueur attendu. Le message `lumina_first` et l'entrée LUMINAS du menu de l'équipe guident vers l'équipement ; le ressenti reste à vérifier en recette.
- Les parts de `TRAINER_LUMINA_SHARES` corrigent les combats qui sortaient de la cible avec la part de leur palier : rival 1 (58 %, le joueur n'a encore rien), rival 4 (56 %), rival 6 (59 %), Aubin (48 %), Anselme (91 % à 85 %).

## Décisions restantes

| Sujet | Bloquant pour | Options |
|---|---|---|
| Ressenti en jeu de la difficulté avec et sans Luminas équipées | Recette | Section 9 : un joueur qui n'équipe rien perd la plupart des combats importants après Aubin |

## Tests prévus

| Lot | Tests |
|---|---|
| 1 | Catalogue valide ; noms et descriptions dans les limites ; coûts de 2 à 50 ; `rarity` sur les 150 espèces ; capacité d'une évolution supérieure ou égale à celle de l'espèce d'origine |
| 2 | Non maîtrisée équipable sur une seule Bestiole ; maîtrisée sur plusieurs ; doublon refusé ; dépassement refusé ; retrait qui libère les points ; déplacement sans perte d'XP ; capacité selon rareté, espèce, niveau, bonus ; migration v3 → v4 sans perte, liens compris |
| 3 | Effet appliqué une seule fois ; cumul avec les liens ; plafond par clé et par type ; configuration invalide sans effet ; combat sans Lumina identique à aujourd'hui, même graine ; compteur de déclenchements |
| 4 | XP selon le palier ; Lumina non équipée ou Bestiole non participante sans XP ; fuite et défaite sans XP ; bonus plafonné qui s'ajoute à la base ; anti-farm ; maîtrise à 100 % ; plus d'XP après maîtrise |
| 5 | Tirage parmi les non possédées ; doublon converti en XP ; rien quand tout est maîtrisé ; chaque Lumina obtenable |
| 6 | `check-text`, contrôles tactiles, captures comparées aux maquettes |
| 7 | Luminas des dresseurs selon le palier et `luminaShare`, données des dresseurs intactes ; `autoLoadout` dans le budget et les plafonds ; validateur de `trainerLoadout` et `TRAINER_LUMINA_SHARES` ; cibles de `npm run balance -- --luminas` |
| Tous | Tests des liens et suite complète inchangés |
