# Mécaniques

## Types

Normal, Feu, Eau, Flore, Foudre, Givre, Combat, Toxique, Terre, Vent, Arcane, Insecte, Roche, Ombre, Métal.

La table d'efficacité (×2, ×0,5, ×0) est définie dans `src/data/types.js` selon ces contraintes :

- chaque type a au moins 2 forces offensives et au moins 2 faiblesses défensives ;
- au plus 4 immunités au total dans la table ;
- relations intuitives (Eau > Feu, Feu > Flore, Flore > Eau, Foudre > Eau, Terre > Foudre, Givre > Vent, etc.) ;
- un test vérifie qu'aucun type n'a un solde (forces − faiblesses) supérieur à +3 ou inférieur à −3.

## Statistiques

PV, Attaque, Défense, Attaque Spéciale, Défense Spéciale, Vitesse. Chaque bestiole a des stats de base (total 250 à 600, légendaires 580 à 680), des **gènes** individuels (0 à 15 par stat, tirés à la capture) et de l'**entraînement** (points gagnés en battant des bestioles, plafonnés à 255 par stat).

```text
PV   = floor((2 × base + gène + floor(entr / 4)) × niveau / 100) + niveau + 10
Stat = floor((2 × base + gène + floor(entr / 4)) × niveau / 100) + 5
```

Niveau max : 100. Courbes d'expérience : rapide, moyenne, lente (formules dans `src/battle/logic/experience.js`).

## Dégâts

```text
base   = floor(floor(floor(2 × niveau / 5 + 2) × puissance × Att / Déf) / 50) + 2
dégâts = floor(base × STAB × efficacité × critique × aléa)
STAB = 1,5 si le type de l'attaque est celui de la bestiole ; critique = 1,5 ; aléa ∈ [0,85 ; 1]
```

Catégorie physique ou spéciale définie par attaque (pas par type). Taux de critique : 1/16, 1/8 pour les attaques à haut taux critique. Précision et esquive par paliers −6 à +6.

## Altérations

Majeures (une seule à la fois) : Brûlure, Poison, Poison grave, Paralysie, Sommeil (1 à 3 tours), Gel (20 % de dégel par tour). Volatiles : Confusion, Peur, Vampirisme, Piège. Les règles exactes sont dans le code et testées.

## Capture

```text
a = ((3 × PVmax − 2 × PV) × tauxEspèce × bonusCapsule) / (3 × PVmax) × bonusStatut
bonusStatut = 2 (sommeil, gel), 1,5 (paralysie, poison, brûlure), 1 sinon
```

4 tirages de secousse, probabilité de réussite par secousse `b = 65536 / (255 / a)^0,1875`. Si `a ≥ 255`, capture garantie.

Capsules : Capsule (×1), Super Capsule (×1,5), Hyper Capsule (×2), Capsule Maîtresse (capture garantie, 1 seul exemplaire dans le jeu).

## Équipe et stockage

Équipe de 6. Stockage illimité organisé en 12 boîtes de 30 accessibles depuis les terminaux des Haltes. Si l'équipe est pleine, la capture part dans le stockage.

## Évolution

Par niveau, par objet (Pierre Solaire, Pierre Marine, Pierre Orage, Pierre Lunaire, Pierre Braise) ou par amitié (valeur 0-255, augmentée en marchant et en combattant). Annulable avec Z sauf pour les objets.

## Liens

Chaque bestiole du joueur a 7 liens distincts, tirés au hasard quand elle entre en sa possession (capture, don, starter, échange) parmi 47 : 17 liens généraux (stats, critique, précision, esquive, altérations, dégâts sur la durée, soins, régénération, vol de vie, PP) et, pour chacun des 15 types, une résistance et une affinité. Les adversaires n'en ont pas.

- Un lien est actif quand un autre membre de l'équipe (les 6, K.O. compris, pas la boîte) possède le même. Plusieurs partenaires ne le comptent qu'une fois ; chaque porteur reçoit le bonus de son propre niveau.
- Niveaux 1 à 10, bonus de 5 % à 20 % (15 % au plus pour la régénération, le vol de vie, la récupération de PP et l'esquive). Les bonus s'appliquent pendant le combat, jamais aux stats enregistrées.
- Résistance E : moins de dégâts reçus des attaques E. Affinité E : plus de dégâts avec une attaque E super efficace.
- Progression : XP de combat pour les liens actifs des participants (1 par K.O. sauvage, 4 par K.O. de dresseur, rien contre un adversaire de plus de 5 niveaux de moins), et Rubans (Simple 30 XP, Tressé 100 XP, d'Azur 300 XP) utilisés depuis le sac.
- Interface : page 5/6 de la fiche, entrée LIENS du menu de l'équipe.

Règles détaillées, formules et valeurs : [LIENS.md](LIENS.md).

## Luminas

Capacités passives collectionnées par le joueur (80 : 50 générales, et pour chacun des 15 types une résistance et une affinité), équipées hors combat sur ses bestioles.

- Capacité d'une bestiole : rareté de l'espèce (20 à 40) + 3,4 points par niveau au-delà du 5 + 10 par Prisme de Lumina (4 au plus), 400 au plus. Chaque Lumina coûte de 2 à 45 points.
- Une Lumina non maîtrisée ne peut être équipée que sur une bestiole à la fois ; maîtrisée, sur toutes.
- Maîtrise : XP en fin de combat gagné selon le palier (sauvage 5, dresseur 10, rival et Syndicat Opale 15, champion 20, Gardien, Fondateur et légendaire 30), +2 par déclenchement (6 au plus). Rien contre un adversaire de plus de 5 niveaux de moins.
- En combat, les Luminas s'ajoutent aux liens ; leur part est plafonnée par effet (15 % pour les stats, 10 % pour la Vitesse). Au-delà de sa capacité, une bestiole n'a aucun effet de Lumina.
- Obtention : champions, Gardiens et légendaires (Lumina fixe), rivaux, lieutenants et revanches (tirage), coffres, lieux secrets, 3 % après un combat sauvage gagné.
- Les rivaux, le Syndicat Opale, les champions et les Gardiens portent aussi des Luminas : chaque bestiole en remplit une part de sa capacité (75 %, 85 %, 100 % selon le palier). Les dresseurs ordinaires et les bestioles sauvages n'en ont pas.
- Interface : entrée LUMINAS du menu Start (collection), du menu de l'équipe (équipement), page 6/6 de la fiche.

Règles détaillées, formules et valeurs : [LUMINAS.md](LUMINAS.md).

## Divers

- Rencontres sauvages : chaque tuile d'herbe ou de grotte a une probabilité de rencontre par pas définie par zone (≈ 8 %). Table de rencontres pondérée par zone, jour et nuit non gérés.
- Dresseurs : champ de vision en ligne droite (1 à 5 cases), « ! » au-dessus de la tête, le dresseur s'approche, dialogue, combat. Une fois battu, il ne combat plus.
- Argent : gagné contre les dresseurs (récompense = niveau max × base de la classe), perdu de moitié en cas de défaite, retour à la dernière Halte.
- Répulsif, Corde de sortie, potions, soins de statut, objets tenus non gérés (simplicité).
- Pension : une bestiole gagne de l'XP pendant que le joueur marche. Pas de reproduction.
- Échanges : uniquement avec des PNJ (échanges scriptés).
