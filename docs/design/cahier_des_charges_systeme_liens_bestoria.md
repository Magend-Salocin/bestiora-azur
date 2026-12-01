# Bestoria --- Cahier des charges : système de liens

**Version : 1.2 --- Spécification fonctionnelle et technique à
transmettre à Claude**

> **Objectif :** concevoir et intégrer dans Bestoria un système de liens
> aléatoires propre à chaque Bestiole. Le système s'inspire du principe
> de liens de *Dragon Ball Z Dokkan Battle* (bonus activés par la
> présence d'un allié partageant un lien), sans reprendre ses contenus,
> noms ou interfaces. Il doit rester équilibré, configurable et
> compatible avec l'architecture existante.

------------------------------------------------------------------------

## 1. Consignes générales pour l'intégration

Avant toute modification :

1.  Examiner le dépôt et identifier le moteur, le langage,
    l'architecture, le système de sauvegarde, les données des Bestioles,
    la composition des équipes et le calcul des dégâts/soins/effets.
2.  Repérer les systèmes existants qui peuvent être réutilisés :
    statistiques, éléments, altérations d'état, DOT, énergie, soins,
    progression, inventaire et combats.
3.  Ne pas inventer une architecture parallèle si Bestoria possède déjà
    un système adapté.
4.  Ne pas casser les sauvegardes existantes. Prévoir une migration
    rétrocompatible.
5.  Ne pas remplacer ni réécrire des systèmes de combat entiers sans
    nécessité. Intégrer le calcul des liens au bon endroit dans le
    pipeline existant.
6.  Fournir un plan d'implémentation avant les changements importants,
    puis réaliser les modifications par étapes.
7.  Ajouter des tests automatisés pour les règles et les cas limites.
8.  Ne pas modifier l'équilibrage des autres mécaniques sans demande
    explicite.
9.  Si une règle de ce document est indiquée « à confirmer », ne pas la
    considérer comme une décision définitive : signaler le choix à faire
    et proposer une valeur par défaut configurable.

**Important :** ne pas prétendre que la fonctionnalité est intégrée tant
que le code, les sauvegardes et les tests n'ont pas réellement été
modifiés et vérifiés.

------------------------------------------------------------------------

## 2. Décisions validées

  -----------------------------------------------------------------------
  Sujet                               Décision
  ----------------------------------- -----------------------------------
  Nombre de liens par Bestiole        Exactement 7

  Attribution                         Aléatoire

  Doublons dans une même Bestiole     Interdits : les 7 identifiants de
                                      liens sont distincts

  Niveau maximum                      10

  Valeur des bonus                    De 5 % à 20 % selon le lien et son
                                      niveau

  Activation                          Par équipe : un lien est activé si
                                      au moins un autre membre de
                                      l'équipe possède le même lien

  Placement                           Pas besoin d'être côte à côte

  Progression                         Combats et objets d'expérience de
                                      lien

  Liens élémentaires                  Tous les éléments définis dans
                                      Bestoria peuvent être tirés, sans
                                      restriction d'espèce

  Faiblesses                          Plusieurs liens de faiblesse sont
                                      possibles sur une même Bestiole

  Résistances                         Plusieurs liens de résistance sont
                                      possibles sur une même Bestiole

  Cumul                               Individuel : les liens actifs se
                                      cumulent ; pas de plafond global de
                                      catégorie décidé

  Profil individuel                   Deux Bestioles de la même espèce
                                      peuvent avoir des liens différents
  -----------------------------------------------------------------------

### Interprétation exacte de l'activation d'équipe

-   Considérer uniquement les Bestioles présentes dans l'équipe engagée
    dans le combat, pas les Bestioles stockées ou les réserves non
    déployées.
-   Un lien détenu par une Bestiole est activé si **au moins une autre
    Bestiole de l'équipe engagée** détient le même identifiant de lien.
-   Une Bestiole ne peut pas activer son propre lien toute seule.
-   Si deux, trois ou davantage de partenaires possèdent le même lien,
    cela ne multiplie pas le bonus : le lien de la Bestiole est activé
    une seule fois.
-   Chaque Bestiole qui possède ce lien reçoit son propre bonus selon
    son propre niveau.
-   L'activation est recalculée lorsque la composition de l'équipe
    change et au début du combat. Si les changements d'équipe en combat
    sont possibles, recalculer après chaque changement.
-   Aucun placement ou voisinage n'est requis.

**Exemple :** A possède `force_brute` niveau 7, B possède `force_brute`
niveau 4 et C ne le possède pas. A et B activent chacun leur lien. A
reçoit le bonus correspondant au niveau 7 et B celui du niveau 4. C ne
reçoit rien. Si D rejoint l'équipe et possède aussi `force_brute`, A, B
et D restent chacun activés une seule fois.

------------------------------------------------------------------------

## 3. Objectifs de conception

Le système doit :

-   Donner une identité de build à chaque Bestiole.
-   Encourager la collection et la comparaison de plusieurs exemplaires
    d'une même espèce.
-   Récompenser la composition d'équipe et les synergies.
-   Ajouter de la profondeur sans rendre les liens obligatoires pour
    réussir le jeu.
-   Garder des bonus lisibles, prévisibles et faciles à équilibrer.
-   Être extensible : ajouter un lien ou un élément ne doit pas
    nécessiter de réécrire le système.

Le système de liens représente les affinités et caractéristiques
naturelles d'une Bestiole. Un futur système de Luminas pourra être
complémentaire : les liens donnent des synergies d'équipe, les Luminas
offrent une personnalisation choisie par le joueur. Ne pas développer
les Luminas dans cette tâche sauf demande explicite.

------------------------------------------------------------------------

## 4. Bibliothèque des liens

Créer une bibliothèque centrale de définitions de liens. Ne pas coder
les noms, effets et valeurs en dur dans plusieurs endroits du jeu.

Chaque définition devrait contenir au minimum :

-   `id` : identifiant technique stable et unique.
-   `name` : nom affiché.
-   `description` : description claire du bonus.
-   `category` : catégorie fonctionnelle.
-   `effect_type` : type de statistique ou d'effet modifié.
-   `value_by_level` : valeur du bonus pour chaque niveau 1 à 10, ou
    référence à une courbe configurable.
-   `element_id` : élément concerné, si applicable.
-   `is_negative` : indique s'il s'agit d'une faiblesse.
-   `enabled` : permet de désactiver un lien sans supprimer les
    sauvegardes qui le référencent.
-   `icon` ou `icon_key` : clé d'icône si le projet utilise un système
    d'icônes.

### 4.1 Catégories et exemples de liens

Les noms et effets ci-dessous constituent une première proposition de
catalogue. Réutiliser les statistiques et les éléments qui existent
réellement dans Bestoria. Ne pas inventer de nouveaux éléments si le jeu
en possède déjà une liste.

  ---------------------------------------------------------------------------
  Catégorie         Identifiant indicatif Nom affiché       Effet
  ----------------- --------------------- ----------------- -----------------
  Attaque           `physical_power`      Force brute       Augmente les
                                                            dégâts physiques
                                                            directs infligés

  Attaque           `magic_power`         Puissance magique Augmente les
                                                            dégâts magiques
                                                            directs infligés

  Critique          `critical_chance`     Instinct          Augmente les
                                          meurtrier         chances de coup
                                                            critique

  Critique          `critical_damage`     Frappe précise    Augmente les
                                                            dégâts critiques

  Précision         `accuracy`            Précision         Augmente la
                                                            précision si
                                                            cette statistique
                                                            existe

  Défense           `physical_defense`    Carapace          Augmente la
                                                            défense physique

  Défense           `magic_defense`       Barrière magique  Augmente la
                                                            défense magique

  Santé             `max_health`          Vitalité          Augmente les PV
                                                            maximum

  Récupération      `healing_received`    Soins renforcés   Augmente les
                                                            soins reçus

  Récupération      `regeneration`        Régénération      Augmente la
                                                            régénération de
                                                            PV

  Récupération      `energy_recovery`     Énergie vitale    Augmente la
                                                            récupération
                                                            d'énergie

  Récupération      `life_steal`          Vol de vie        Récupère une part
                                                            des dégâts
                                                            infligés, si
                                                            cette mécanique
                                                            existe

  DOT               `dot_damage`          Maîtrise DOT      Augmente les
                                                            dégâts des dégâts
                                                            sur la durée
                                                            infligés

  DOT               `dot_resistance`      Résistance aux    Réduit les dégâts
                                          DOT               des DOT reçus

  Vitesse           `speed`               Célérité          Augmente la
                                                            vitesse si cette
                                                            statistique
                                                            existe

  Défense spéciale  `evasion`             Esquive           Augmente
                                                            l'esquive si
                                                            cette statistique
                                                            existe

  Altérations       `status_resistance`   Résistance aux    Réduit
                                          altérations       l'application des
                                                            altérations si le
                                                            système le permet
  ---------------------------------------------------------------------------

Les liens élémentaires doivent être créés dynamiquement à partir du
registre des éléments existant dans Bestoria.

Pour chaque élément `E` existant, prévoir au minimum :

-   `element_resistance_E` : réduit les dégâts de l'élément E reçus.
-   `element_weakness_E` : augmente les dégâts de l'élément E reçus.

Exemples illustratifs si ces éléments existent : résistance au feu,
faiblesse au feu, résistance à l'eau, faiblesse à l'eau, etc. Les
éléments exacts doivent venir des données du jeu.

Prévoir aussi, si le système de dégâts le distingue : -
`physical_weakness` : augmente les dégâts physiques reçus. -
`magic_weakness` : augmente les dégâts magiques reçus.

Ne pas créer de liens sans effet réel dans le système de combat. Si une
statistique n'existe pas, la signaler et proposer son intégration plutôt
que de simuler un bonus inutile.

------------------------------------------------------------------------

## 5. Génération aléatoire des 7 liens

À la création/obtention d'une instance de Bestiole :

1.  Récupérer la liste des liens activés dans la bibliothèque.
2.  Vérifier que les liens proposés sont compatibles avec les systèmes
    de statistiques existants.
3.  Tirer exactement 7 liens **sans remise** : un même identifiant ne
    peut pas apparaître deux fois dans la liste d'une Bestiole.
4.  Autoriser les liens de faiblesse et de résistance dans le tirage.
5.  Ne pas filtrer les liens élémentaires selon l'espèce : tous les
    éléments du jeu sont éligibles.
6.  Enregistrer immédiatement le résultat dans les données persistantes
    de cette instance.
7.  Ne jamais régénérer les liens à chaque chargement, combat ou
    affichage.

### Important : aléatoire et équité

-   Utiliser un générateur aléatoire adapté à l'architecture du projet.
-   Si le jeu possède un serveur faisant autorité, effectuer le tirage
    côté serveur.
-   Conserver les résultats dans la sauvegarde ; ne pas dépendre du fait
    de refaire le même tirage.
-   Une graine (`seed`) peut être stockée pour le diagnostic ou la
    reproductibilité, mais elle ne remplace pas l'enregistrement des 7
    liens tirés.
-   Vérifier que la bibliothèque contient au moins 7 liens éligibles.
    Sinon, afficher une erreur explicite ou empêcher la génération : ne
    pas produire une Bestiole avec moins de 7 liens silencieusement.
-   Les probabilités de tirage sont **à définir/configurer**. À défaut,
    utiliser une probabilité uniforme entre les liens éligibles. Ne pas
    favoriser ou défavoriser secrètement une espèce.
-   Les niveaux initiaux des liens ne sont pas encore définitivement
    décidés. Proposition de départ : niveau 1 pour chaque lien. Rendre
    ce paramètre configurable et demander confirmation si le code
    nécessite une décision ferme.

### Une instance de Bestiole, pas seulement une espèce

Les liens doivent être attachés à l'identifiant unique de l'instance
possédée par le joueur, et non uniquement à l'identifiant de l'espèce.

Ainsi, deux exemplaires de `pyrofang` peuvent avoir chacun leurs propres
7 liens.

------------------------------------------------------------------------

## 6. Niveaux et bonus

Chaque lien possède un niveau de 1 à 10.

-   Niveau minimum : 1 (valeur proposée, à confirmer).
-   Niveau maximum : 10 (validé).
-   Chaque niveau donne une valeur de bonus définie dans la
    bibliothèque.
-   La valeur d'un lien ne peut pas dépasser 20 % en valeur absolue.
-   Les bonus positifs sont compris entre +5 % et +20 % sur l'échelle de
    progression complète.
-   Pour les faiblesses, la pénalité doit également être comprise entre
    +5 % et +20 % de dégâts reçus.
-   La progression exacte niveau par niveau reste configurable.

### Courbe illustrative proposée

Cette courbe est une proposition d'équilibrage, pas une décision
confirmée :

    Niveau   Bonus
  -------- -------
         1     5 %
         2     6 %
         3     8 %
         4     9 %
         5    11 %
         6    13 %
         7    14 %
         8    16 %
         9    18 %
        10    20 %

Il est préférable de permettre des courbes différentes selon le type de
lien. Par exemple, un lien de critique peut avoir une courbe plus
prudente qu'un lien de PV. Les effets qui ont des unités différentes
(points de vitesse, chance de critique, réduction de dégâts) doivent
être correctement distingués : ne pas interpréter automatiquement tous
les pourcentages comme des points de pourcentage.

### Clarification des pourcentages

La bibliothèque doit préciser si chaque bonus est : - un multiplicateur
relatif (`+10 %` de la valeur actuelle) ; - ou un ajout en points de
pourcentage (par exemple `+10 points` de chance de critique).

Par défaut, utiliser un multiplicateur relatif pour les dégâts, les
soins et les statistiques numériques. Pour les chances exprimées en
pourcentage, configurer explicitement le mode et les limites dans le
système existant.

------------------------------------------------------------------------

## 7. Règle de cumul individuel

Le choix validé est le cumul individuel :

-   Chaque lien activé applique son propre effet.
-   Il n'existe pas de plafond global de catégorie décidé à ce stade.
-   Deux liens différents qui améliorent le même domaine peuvent se
    cumuler s'ils sont tous les deux présents et activés.
-   Le niveau de chaque lien détermine son propre bonus.
-   Un partenaire supplémentaire possédant le même lien n'active pas une
    deuxième copie du bonus pour la Bestiole concernée.
-   Un même lien ne peut pas être présent deux fois sur la même
    Bestiole, car les doublons sont interdits.

**Exemple :** une Bestiole a `physical_power` niveau 8 et
`critical_damage` niveau 5. Si les deux liens sont activés, les deux
effets s'appliquent selon leurs définitions respectives.

### Attention à l'équilibrage

Le cumul individuel peut produire des builds puissants. Il faut donc : -
surveiller les combinaisons qui augmentent plusieurs fois la même
statistique ; - vérifier l'ordre d'application des multiplicateurs ; -
tester les valeurs extrêmes ; - conserver des valeurs par lien
configurables ; - ne pas ajouter un plafond global non validé sans le
signaler.

Le plafond de 20 % s'applique à **chaque lien individuellement**, pas au
total des bonus de la Bestiole.

------------------------------------------------------------------------

## 8. Faiblesses et résistances élémentaires

Tous les éléments existants dans Bestoria peuvent apparaître dans les
tirages, quelle que soit l'espèce.

Une Bestiole peut avoir : - plusieurs résistances élémentaires ; -
plusieurs faiblesses élémentaires ; - à la fois une faiblesse et une
résistance à des éléments différents ; - une faiblesse et une résistance
portant sur le même élément, si les deux liens sont tirés séparément et
que le catalogue le permet.

### Calcul recommandé

Pour un type de dégâts donné, additionner les modificateurs de faiblesse
et de résistance applicables, puis appliquer le résultat une seule fois
au multiplicateur de dégâts.

Exemple : - résistance au feu : `-20 %` de dégâts de feu reçus ; -
faiblesse au feu : `+10 %` de dégâts de feu reçus ; - résultat net pour
les dégâts de feu : `-10 %`.

Formule indicative :

`multiplicateur_elementaire = 1 + somme(faiblesses applicables) - somme(resistances applicables)`

Puis :

`degats_apres_liens = degats_avant_liens × multiplicateur_elementaire`

Exemple avec 100 dégâts de feu : `100 × (1 - 0,20 + 0,10) = 90 dégâts`.

Ne pas appliquer successivement deux multiplicateurs qui donneraient un
résultat différent, sauf si le système de dégâts existant impose déjà
une règle documentée. Utiliser une convention unique et la couvrir par
des tests.

Le résultat final doit être borné pour éviter un multiplicateur négatif
ou des valeurs absurdes. Les bornes globales éventuelles du
multiplicateur sont **à définir selon l'équilibrage du jeu** ; ne pas
les inventer comme règle validée.

Les résistances et faiblesses physiques, magiques et élémentaires
doivent être appliquées uniquement aux catégories de dégâts qu'elles
ciblent. Une résistance au feu ne doit pas réduire les dégâts d'eau,
physiques ou de poison, sauf si les règles de Bestoria le prévoient
explicitement.

------------------------------------------------------------------------

## 9. Dégâts sur la durée (DOT), soins et récupération

Séparer les différents types d'effets pour éviter les interactions
involontaires :

-   `dot_damage` améliore uniquement les dégâts DOT infligés par la
    Bestiole.
-   `dot_resistance` réduit uniquement les dégâts DOT reçus.
-   `regeneration` améliore uniquement la régénération prévue par le
    jeu.
-   `healing_received` améliore les soins reçus.
-   `energy_recovery` améliore la récupération d'énergie.
-   `life_steal` ne s'applique qu'aux dégâts admissibles et ne doit pas
    déclencher de vol de vie sur des soins, des dégâts indirects ou des
    DOT, sauf décision explicite.
-   Les liens de dégâts directs ne doivent pas augmenter les DOT par
    accident.
-   Les liens de DOT ne doivent pas augmenter les dégâts directs par
    accident.

Définir clairement dans le code quelles sources de dégâts sont éligibles
à chaque effet.

------------------------------------------------------------------------

## 10. Progression : combats et objets

La progression est validée par les deux moyens suivants.

### 10.1 Progression en combat

-   Une Bestiole peut gagner de l'expérience de lien en participant à un
    combat.
-   Définir si seuls les liens activés progressent ou si les 7 liens
    progressent. **Proposition recommandée : seuls les liens activés
    progressent**, afin de récompenser la synergie d'équipe. Cette règle
    reste à confirmer.
-   Éviter les abus de farm : combats répétés contre des adversaires
    très faibles, combats sans participation réelle, abandon volontaire
    ou combats automatisés.
-   La quantité d'expérience doit être configurable selon le
    niveau/difficulté du combat.
-   Les liens ne doivent jamais dépasser le niveau 10.

### 10.2 Objets d'expérience de lien

Prévoir des objets consommables donnant de l'expérience : - objet commun
: petite quantité ; - objet rare : quantité moyenne ; - objet précieux :
quantité importante.

Les noms, quantités, sources d'obtention et limites d'utilisation sont à
définir selon l'économie de Bestoria.

Le système doit vérifier : - que le joueur possède l'objet ; - que la
Bestiole cible existe ; - que le lien ciblé appartient bien à cette
Bestiole ; - que le lien n'est pas déjà niveau 10 ; - que l'objet est
consommé uniquement si l'opération réussit.

Prévoir une interface qui affiche le niveau actuel, l'expérience
actuelle, l'expérience nécessaire pour le niveau suivant et le bonus
après progression.

------------------------------------------------------------------------

## 11. Sauvegarde et modèle de données

Les données de liens appartiennent à chaque instance de Bestiole.

Exemple de structure indicative (à adapter au format et aux conventions
du projet) :

``` json
{
  "instance_id": "creature_instance_001",
  "species_id": "pyrofang",
  "links": [
    { "link_id": "physical_power", "level": 7, "xp": 0 },
    { "link_id": "fire_resistance", "level": 10, "xp": 0 },
    { "link_id": "water_weakness", "level": 4, "xp": 35 },
    { "link_id": "regeneration", "level": 3, "xp": 12 },
    { "link_id": "dot_damage", "level": 5, "xp": 20 },
    { "link_id": "physical_defense", "level": 2, "xp": 8 },
    { "link_id": "critical_chance", "level": 6, "xp": 0 }
  ]
}
```

Règles de persistance : - Sauvegarder exactement 7 liens distincts par
instance valide. - Sauvegarder les niveaux et l'expérience de chaque
lien. - Ne pas recalculer ou randomiser les liens au chargement. -
Ajouter une version de schéma pour les migrations. - Prévoir le cas des
Bestioles déjà présentes dans les anciennes sauvegardes.

### Migration des anciennes sauvegardes

Si Bestoria possède déjà des Bestioles sans liens : - ajouter les liens
une seule fois pendant une migration contrôlée ; - enregistrer le
résultat ; - ne jamais rerandomiser à chaque ouverture ; - ne pas perdre
les statistiques, l'inventaire, l'identité ou la progression
existante. - si une migration automatique est risquée, prévoir un script
ou une étape de migration explicite avec sauvegarde préalable.

------------------------------------------------------------------------

## 12. Interface utilisateur

Prévoir au minimum :

### Fiche de Bestiole

-   Afficher les 7 liens.
-   Afficher le niveau de chaque lien.
-   Afficher le bonus exact.
-   Distinguer visuellement les liens offensifs, défensifs,
    élémentaires, faiblesses et résistances.
-   Afficher la progression d'expérience.
-   Signaler clairement si un lien est activé par l'équipe.

### Écran d'équipe

-   Montrer les liens communs entre les membres de l'équipe.
-   Indiquer quelle Bestiole active quel lien.
-   Afficher le bonus individuel réellement appliqué.
-   Ne pas laisser croire qu'un lien est actif si aucun coéquipier ne le
    partage.

### Écran de progression

-   Choisir une Bestiole.
-   Choisir un de ses liens.
-   Voir l'expérience et le coût de l'objet.
-   Confirmer l'utilisation de l'objet.
-   Afficher le résultat du niveau gagné.

L'interface doit rester cohérente avec le design existant de Bestoria.
Ne pas créer un style graphique entièrement différent.

------------------------------------------------------------------------

## 13. Architecture technique recommandée

Séparer les responsabilités en modules/services adaptés au projet :

1.  **LinkRegistry** : bibliothèque des définitions et valeurs par
    niveau.
2.  **LinkGenerator** : tirage de 7 identifiants distincts.
3.  **CreatureLinkService** : lecture, niveau, expérience et progression
    des liens d'une instance.
4.  **TeamLinkResolver** : détermine les liens activés dans une équipe
    donnée.
5.  **LinkEffectCalculator** : calcule les modificateurs réellement
    applicables.
6.  **LinkPersistence/Migration** : sauvegarde, chargement et migration.
7.  **LinkUI** : affichage des liens et de leur progression.

Ces noms sont indicatifs : utiliser les conventions du dépôt et éviter
de multiplier les classes si le projet suit une architecture différente.

Le calcul des liens doit être centralisé et testable. Éviter de
disperser des conditions du type `if creature has link...` dans toutes
les compétences et tous les écrans.

------------------------------------------------------------------------

## 14. Tests indispensables

Écrire des tests unitaires et d'intégration pour au minimum les cas
suivants :

### Génération

-   Une nouvelle Bestiole reçoit exactement 7 liens.
-   Les 7 identifiants sont tous différents.
-   Les liens élémentaires de tous les éléments existants sont
    éligibles.
-   Les faiblesses et résistances peuvent être tirées.
-   Deux instances d'une même espèce peuvent avoir des tirages
    différents.
-   Un chargement de sauvegarde ne change pas les liens.
-   Une bibliothèque avec moins de 7 liens éligibles produit une erreur
    claire.

### Activation d'équipe

-   Un lien n'est pas actif si aucun autre coéquipier ne le possède.
-   Un lien devient actif si au moins un autre coéquipier le possède.
-   Le placement dans l'équipe n'a aucune incidence.
-   Trois partenaires partageant le lien ne multiplient pas le bonus.
-   Chaque propriétaire du lien reçoit son bonus correspondant à son
    propre niveau.
-   Les Bestioles hors de l'équipe engagée n'activent aucun lien.

### Valeurs et cumul

-   Le niveau 1 et le niveau 10 utilisent les bonnes valeurs
    configurées.
-   Aucun lien ne dépasse 20 % en valeur absolue.
-   Deux liens différents actifs se cumulent conformément à leurs
    définitions.
-   Un lien inactif n'applique aucun bonus.
-   Le même lien n'est jamais appliqué deux fois à cause de plusieurs
    partenaires.

### Faiblesses et résistances

-   Une résistance au feu ne modifie pas les dégâts d'eau.
-   Une faiblesse à l'eau ne modifie pas les dégâts de feu.
-   Une résistance feu de 20 % et une faiblesse feu de 10 % donnent le
    résultat net prévu par la formule.
-   Les dégâts physiques, magiques, élémentaires et DOT ciblent les bons
    liens.
-   Le multiplicateur final ne devient pas négatif.

### Progression et sauvegarde

-   L'expérience de combat progresse selon les règles configurées.
-   Un objet valide augmente le bon lien.
-   Un objet invalide n'est pas consommé.
-   Un lien niveau 10 ne progresse plus.
-   La sauvegarde et le rechargement conservent les 7 liens, leurs
    niveaux et leur XP.
-   La migration des anciennes sauvegardes ne perd aucune donnée.

------------------------------------------------------------------------

## 15. Paramètres d'équilibrage à centraliser

Tous ces paramètres doivent être modifiables sans devoir réécrire les
calculs :

-   nombre de liens par Bestiole : `7` ;
-   niveau maximum : `10` ;
-   bonus maximum individuel : `20 %` ;
-   bonus minimum sur la courbe : `5 %` ;
-   courbe de valeur par niveau ;
-   poids/probabilité de tirage de chaque lien ;
-   niveau initial des liens ;
-   XP nécessaire par niveau ;
-   XP accordée par combat ;
-   XP accordée par objet ;
-   limites éventuelles de dégâts/soins et multiplicateurs finaux.

Les valeurs déjà validées doivent être respectées. Les paramètres non
décidés doivent être signalés comme choix d'équilibrage à confirmer.

------------------------------------------------------------------------

## 16. Points encore à confirmer --- ne pas les inventer

Les décisions suivantes ne sont pas clairement verrouillées. Faire un
rapport avec une proposition pour chacune avant de les figer :

1.  **Niveau initial :** tous les liens commencent-ils au niveau 1 ?
    C'est la proposition recommandée.
2.  **Progression en combat :** seuls les liens activés gagnent-ils de
    l'XP, ou les 7 liens ?
3.  **Reroll :** les 7 liens sont-ils définitifs après obtention, ou un
    objet rare peut-il les remplacer ? Aucune règle de reroll n'a été
    validée.
4.  **Probabilités :** tirage uniforme ou poids différents selon la
    rareté/famille des liens ? Le choix par défaut proposé est uniforme.
5.  **Courbe des niveaux :** valider ou ajuster la courbe illustrative
    de la section 6.
6.  **Éligibilité des liens :** un lien ne doit être généré que si son
    effet est pris en charge par les systèmes actuels.
7.  **Cumul de plusieurs effets similaires :** le cumul individuel est
    validé, mais les formules exactes doivent être vérifiées avec le
    calcul des statistiques existant.
8.  **Bornes finales des dégâts :** déterminer si le jeu possède déjà
    des limites globales pour les multiplicateurs de dégâts.

------------------------------------------------------------------------

## 17. Livrables attendus de Claude

Procéder dans cet ordre :

### Étape A --- Audit

-   Résumer l'architecture actuelle.
-   Localiser les données des Bestioles, équipes, statistiques,
    éléments, dégâts, DOT, soins, inventaire et sauvegardes.
-   Identifier les fichiers à modifier.
-   Signaler les risques et les décisions manquantes.

### Étape B --- Plan

-   Proposer une intégration minimale compatible avec le code existant.
-   Décrire le modèle de données et la migration.
-   Décrire le calcul d'activation et des bonus.
-   Lister les tests à ajouter.

### Étape C --- Implémentation

-   Ajouter la bibliothèque de liens.
-   Ajouter la génération aléatoire sans doublons.
-   Persister les liens par instance de Bestiole.
-   Ajouter l'activation d'équipe.
-   Intégrer les effets aux bons endroits du calcul de combat.
-   Ajouter la progression par combat et par objets.
-   Ajouter l'interface nécessaire.
-   Préserver les anciennes sauvegardes.

### Étape D --- Vérification

-   Lancer les tests et les vérifications disponibles.
-   Corriger les régressions.
-   Vérifier qu'un chargement ne rerandomise jamais les liens.
-   Vérifier les cas extrêmes de cumul, faiblesses et résistances.
-   Fournir un résumé des fichiers créés/modifiés et des décisions
    restant à prendre.

**Ne pas se contenter de produire un exemple ou un pseudo-code si le
dépôt permet une implémentation réelle.** Si une information manque,
poser une question ciblée plutôt que d'inventer une règle métier.

------------------------------------------------------------------------

## 18. Résumé court des règles non négociables

-   7 liens aléatoires par instance de Bestiole.
-   Aucun doublon dans les 7 liens.
-   Chaque instance de la même espèce peut avoir une combinaison
    différente.
-   Tous les éléments de Bestoria sont éligibles aux liens de faiblesse
    et de résistance, sans restriction d'espèce.
-   Une Bestiole peut avoir plusieurs faiblesses et plusieurs
    résistances.
-   Un lien est actif si au moins un autre membre de l'équipe engagée le
    possède.
-   Aucun besoin d'être côte à côte.
-   Plusieurs partenaires ne multiplient pas l'activation du même lien.
-   Chaque lien progresse jusqu'au niveau 10.
-   Progression par combats et objets.
-   Bonus par lien de 5 % à 20 % selon le niveau et la définition.
-   Cumul individuel, sans plafond global de catégorie décidé.
-   Sauvegarde persistante : ne jamais relancer les tirages au
    chargement.
-   Les liens doivent s'intégrer au système existant sans casser le jeu.
