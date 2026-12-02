# Bestoria --- Récapitulatif du système de Luminas

## Document de référence pour préparer un prompt destiné à Claude Opus

**Version :** 1.0 --- 2 décembre 2026\
**Statut :** décisions validées et points restant à concevoir

------------------------------------------------------------------------

## 1. Objectif du système

Les Luminas sont des capacités passives que le joueur découvre,
collectionne, maîtrise puis équipe sur ses Bestioles. Elles permettent
de créer des builds différents selon les Bestioles, les adversaires et
les stratégies recherchées.

Le système doit compléter celui des **Liens** de Bestoria, sans les
remplacer ni reproduire leur fonctionnement.

-   **Liens :** affinités propres à chaque instance de Bestiole,
    générées aléatoirement à son obtention et améliorées
    individuellement.
-   **Luminas :** capacités passives définies par le jeu, obtenues par
    le joueur, maîtrisées puis équipées librement sur ses Bestioles.

Les Liens représentent les affinités naturelles d'une Bestiole. Les
Luminas représentent les choix de personnalisation du joueur.

## 2. Décisions validées

### 2.1 Acquisition

Les Luminas peuvent être obtenues par : - Combats classiques. - Boss. -
Exploration : coffres, lieux secrets, découvertes. - Quêtes principales
et secondaires.

Certaines Luminas pourront être liées à des ennemis, boss, zones ou
récompenses spécifiques.

### 2.2 Maîtrise obligatoire

Une Lumina obtenue doit d'abord être maîtrisée avant de pouvoir être
utilisée librement de façon permanente.

Elle possède deux états : 1. **Non maîtrisée :** obtenue, mais pas
encore débloquée pour l'équipement permanent. 2. **Maîtrisée :**
définitivement débloquée et utilisable sur toutes les Bestioles.

Une fois maîtrisée, elle rejoint la collection permanente du joueur.

La maîtrise ne renforce pas son effet : elle sert uniquement à débloquer
son utilisation permanente.

### 2.3 Progression de la maîtrise

La maîtrise progresse en équipant la Lumina pendant les combats.

Règles validées : - Seules les Luminas équipées gagnent de l'expérience
de maîtrise. - Les Luminas non équipées ne progressent pas. - La
quantité d'expérience dépend de la difficulté du combat. - Un bonus
supplémentaire peut être accordé lorsque l'effet de la Lumina se
déclenche. - La progression est conservée si la Lumina est retirée avant
d'être maîtrisée. - À 100 % de maîtrise, elle est définitivement
débloquée. - Une Lumina maîtrisée ne gagne plus d'expérience.

Le bonus de déclenchement doit rester secondaire : la progression ne
doit pas dépendre exclusivement du déclenchement de l'effet.

#### Barème provisoire illustratif

  Type de combat     XP de base proposée
  ---------------- ---------------------
  Facile                               5
  Normal                              10
  Difficile                           15
  Élite                               20
  Boss                                30

Un bonus de déclenchement de l'ordre de +2 XP par activation a été
évoqué, avec un plafond par combat pour éviter les abus.

**Ces nombres sont des exemples de départ, pas des valeurs
définitivement validées.** Les conditions exactes de validation d'un
combat, les protections contre le farming et le plafond du bonus de
déclenchement restent à définir.

### 2.4 Déblocage permanent

À 100 % de maîtrise : - La Lumina est définitivement débloquée. - Elle
rejoint la collection des Luminas maîtrisées du joueur. - Elle peut être
équipée librement sur toutes les Bestioles. - Elle peut être retirée et
rééquipée sans coût. - Elle conserve toujours son effet et son coût en
points.

La maîtrise n'a pas plusieurs paliers de puissance.

### 2.5 Transfert libre et gratuit

Une Lumina maîtrisée peut être équipée ou retirée librement sur
n'importe quelle Bestiole : - Aucun coût en ressources. - Aucune perte
de progression. - Aucun verrouillage à une Bestiole. - Le joueur peut
modifier ses configurations pour adapter ses stratégies.

Une même Lumina peut être équipée simultanément sur plusieurs Bestioles.

### 2.6 Capacité d'équipement par points

Chaque Lumina possède un coût en points. Chaque Bestiole possède une
capacité maximale de points de Lumina.

Le total des coûts des Luminas équipées ne doit jamais dépasser la
capacité maximale.

**La limite est stricte :** - Si une Bestiole dispose de 12 points et en
utilise 10, elle ne peut équiper que des Luminas dont le coût
supplémentaire total est inférieur ou égal à 2. - Une Lumina ne peut pas
être équipée si son coût fait dépasser la capacité disponible. - Aucun
dépassement temporaire ni aucune pénalité de surcharge ne sont prévus. -
Retirer une Lumina libère immédiatement ses points.

Une Lumina non maîtrisée n'est pas disponible pour l'équipement
permanent.

### 2.7 Calcul de la capacité maximale

La capacité maximale repose sur une progression hybride : - Capacité de
base déterminée par la rareté et l'espèce. - Augmentations obtenues en
montant de niveau. - Bonus éventuels provenant d'objets ou d'événements.

Formule conceptuelle :

`Capacité totale = capacité de base + bonus de niveau + bonus spéciaux`

La capacité de base dépend de deux paramètres : - **Rareté :** définit
une valeur de référence. - **Espèce :** apporte un ajustement
particulier.

`Capacité de base = valeur liée à la rareté + ajustement de l'espèce`

Les barèmes exacts ne sont pas encore validés. Les exemples précédemment
évoqués (raretés donnant 5 à 10 points, ajustements d'espèce, etc.) sont
uniquement illustratifs.

### 2.8 Gestion d'une baisse de capacité

Si la capacité maximale diminue et devient inférieure au coût total des
Luminas déjà équipées, le système ne doit pas supprimer automatiquement
des Luminas ni effacer leur maîtrise.

La configuration devient temporairement invalide. Le joueur doit retirer
suffisamment de Luminas pour revenir sous la limite.

Le comportement exact en combat et dans les menus devra être précisé en
fonction des systèmes existants de Bestoria.

### 2.9 Unicité d'une Lumina sur une Bestiole

Une Bestiole ne peut équiper qu'un seul exemplaire d'une même Lumina. -
Impossible d'équiper deux fois la même Lumina sur une Bestiole. -
Plusieurs Bestioles peuvent équiper simultanément la même Lumina. -
Posséder plusieurs exemplaires d'une même Lumina ne permet pas de
contourner cette restriction. - Des Luminas différentes peuvent se
cumuler si leurs effets le permettent.

### 2.10 Effets fixes

Chaque Lumina possède un effet défini dès sa création. - Son effet ne
progresse pas avec la maîtrise. - Elle ne possède pas de niveaux
d'amélioration. - Son coût en points reste fixe. - La maîtrise sert
uniquement à débloquer son utilisation permanente.

Exemples purement illustratifs :

  Lumina                Effet illustratif                            Coût illustratif
  --------------------- ------------------------------------------ ------------------
  Régénération          Récupère 3 % des PV max par tour                            3
  Force accrue          Augmente les dégâts physiques de 10 %                       4
  Peau résistante       Réduit les dégâts physiques reçus de 8 %                    3
  Énergie élémentaire   Augmente les dégâts élémentaires de 10 %                    4

Ces effets et valeurs ne sont pas validés. Ils doivent être adaptés aux
statistiques, éléments et mécaniques qui existent réellement dans le
code de Bestoria.

## 3. Familles de Luminas envisagées

Les familles suivantes sont des pistes, pas une liste définitive.

  -----------------------------------------------------------------------
  Famille                             Exemples de passifs
  ----------------------------------- -----------------------------------
  Offensive                           Bonus de dégâts physiques, magiques
                                      ou critiques

  Défensive                           Bonus de défense, de PV ou
                                      réduction de dégâts

  Élémentaire                         Bonus de dégâts ou résistance
                                      élémentaire

  Régénération                        Récupération de PV ou d'énergie

  Altérations                         Application ou résistance aux
                                      altérations

  Conditionnelle                      Bonus contre un ennemi affaibli,
                                      après une esquive, etc.

  Spéciale                            Effets rares modifiant certaines
                                      mécaniques de combat
  -----------------------------------------------------------------------

Les Luminas doivent être conçues à partir des systèmes et statistiques
réellement présents dans Bestoria. Ne pas inventer de statistiques ou de
mécaniques qui n'existent pas dans le projet sans les signaler comme
nouvelles propositions.

## 4. Points encore à décider

Ces sujets n'ont pas encore reçu de validation explicite. Ils doivent
rester ouverts.

### 4.1 Cumul des effets

Une question a été posée, mais la réponse n'a pas encore été donnée : -
**A :** cumul libre, sauf exceptions définies explicitement. - **B :**
certaines Luminas de la même famille sont incompatibles. - **C :** cumul
autorisé avec des plafonds pour certaines statistiques.

L'option C a été recommandée, mais **elle n'a pas été validée par
l'utilisateur**.

### 4.2 Autres paramètres à préciser

-   Nombre total de Luminas disponibles dans le jeu.
-   Nombre de Luminas obtenables et éventuelles conditions d'obtention.
-   Seuil d'expérience nécessaire pour maîtriser une Lumina.
-   Barème définitif d'expérience selon la difficulté.
-   Valeur et plafond du bonus d'expérience lors d'un déclenchement.
-   Règles anti-farming et validation d'un combat.
-   Barème de capacité selon la rareté.
-   Ajustements de capacité par espèce.
-   Paliers de niveau donnant des points supplémentaires.
-   Objets et événements pouvant augmenter la capacité.
-   Possibilité ou non de perdre des bonus temporaires de capacité.
-   Règles précises lorsqu'une configuration dépasse sa capacité après
    une modification.
-   Catégories de Luminas et éventuelles incompatibilités.
-   Équilibrage des coûts en points.
-   Écran de collection, maîtrise et équipement des Luminas.

## 5. Principes techniques et contraintes pour l'implémentation

Claude doit d'abord examiner le projet Bestoria et son code existant
avant de proposer des modifications.

### Règles impératives

1.  Ne pas inventer les statistiques, éléments, effets, systèmes de
    combat ou structures de données déjà existants.
2.  Identifier les mécaniques réelles du projet avant de définir les
    effets des Luminas.
3.  Réutiliser autant que possible l'architecture, les conventions et
    les systèmes déjà en place.
4.  Ne pas casser le système des Liens ni les autres fonctionnalités
    existantes.
5.  Préserver la compatibilité avec les sauvegardes existantes.
6.  Prévoir une migration de sauvegarde si le nouveau système l'exige.
7.  Éviter les doublons de données et les états incohérents entre
    collection, maîtrise et équipement.
8.  Séparer clairement les données permanentes du joueur, la progression
    de maîtrise et la configuration de chaque Bestiole.
9.  Centraliser les règles de calcul des coûts, capacités et effets afin
    d'éviter des calculs contradictoires.
10. Prévoir des contrôles empêchant l'équipement d'une Lumina non
    maîtrisée, d'un doublon ou d'une configuration dépassant la
    capacité.
11. Ne pas modifier le code directement avant d'avoir présenté une
    analyse de l'architecture et un plan d'implémentation, sauf demande
    explicite contraire.
12. Signaler les hypothèses, les risques et les décisions qui
    nécessitent une validation.

### Données conceptuelles à prévoir

Sans imposer de noms de classes ou de fichiers avant inspection du
projet, le système devra probablement distinguer : - **Définition d'une
Lumina :** identifiant stable, nom, description, effet, coût en points,
paramètres et conditions éventuelles. - **Collection du joueur :**
Luminas obtenues, état de maîtrise et expérience de maîtrise. -
**Configuration d'une Bestiole :** identifiants des Luminas équipées. -
**Capacité de la Bestiole :** valeur de base, bonus liés à la rareté et
à l'espèce, bonus de niveau et bonus spéciaux. - **Progression de
maîtrise :** expérience obtenue par combat et bonus éventuels de
déclenchement.

Il s'agit d'une séparation logique recommandée, à adapter à
l'architecture réelle du jeu.

## 6. Tests indispensables

Claude devra prévoir des tests couvrant au minimum les cas suivants :

1.  Une Lumina obtenue mais non maîtrisée ne peut pas être équipée.
2.  Une Lumina équipée gagne de l'expérience à la fin d'un combat
    validé.
3.  Une Lumina non équipée ne gagne aucune expérience.
4.  La difficulté du combat influence l'expérience de base.
5.  Un déclenchement peut donner le bonus prévu sans remplacer
    l'expérience de base.
6.  Une Lumina atteint 100 % et devient définitivement maîtrisée.
7.  Une Lumina maîtrisée peut être équipée sur plusieurs Bestioles.
8.  Le transfert est gratuit et ne fait perdre aucune progression.
9.  Une Bestiole ne peut pas équiper deux fois la même Lumina.
10. Une Bestiole ne peut pas dépasser sa capacité maximale.
11. Le retrait d'une Lumina libère correctement les points.
12. La capacité évolue correctement selon la rareté, l'espèce, le niveau
    et les bonus spéciaux.
13. Une baisse de capacité ne supprime pas automatiquement les Luminas
    équipées ou maîtrisées.
14. Les effets de Lumina sont appliqués une seule fois et au bon moment
    du combat.
15. Les sauvegardes anciennes restent compatibles.
16. Les Liens et les autres systèmes existants continuent de
    fonctionner.

## 7. Prompt prêt à transmettre à Claude Opus

Tu interviens sur mon jeu **Bestoria**. Je souhaite concevoir puis
intégrer un système de **Luminas**, des capacités passives que le joueur
peut obtenir, maîtriser et équiper sur ses Bestioles.

Je vais te fournir le projet et son code. Ta première mission est
d'analyser l'architecture existante : système de Bestioles, raretés,
espèces, niveaux, statistiques, éléments, combats, récompenses, objets,
sauvegardes, interface et système de Liens.

**Ne commence pas par modifier le code.** Commence par identifier les
systèmes réellement présents, les fichiers concernés et les contraintes
techniques. N'invente aucune statistique, mécanique ou structure
supposée exister. Si une mécanique nécessaire n'existe pas, signale-la
comme une proposition à valider.

Voici les décisions déjà validées pour les Luminas :

1.  Les Luminas sont des capacités passives fixes, collectionnées par le
    joueur.
2.  Elles peuvent être obtenues par les combats, les boss, l'exploration
    et les quêtes.
3.  Une Lumina obtenue doit être maîtrisée avant de devenir utilisable
    de façon permanente.
4.  La maîtrise progresse pendant les combats. Seules les Luminas
    équipées gagnent de l'expérience.
5.  L'expérience de base dépend de la difficulté du combat.
6.  Un bonus d'expérience supplémentaire peut être attribué lorsque
    l'effet de la Lumina se déclenche. Ce bonus doit rester secondaire.
7.  À 100 % de maîtrise, la Lumina est définitivement débloquée et peut
    être équipée sur toutes les Bestioles.
8.  La maîtrise ne renforce pas l'effet de la Lumina. Chaque Lumina
    possède un effet fixe, sans niveaux d'amélioration.
9.  Le transfert entre Bestioles est libre et gratuit.
10. Chaque Lumina possède un coût en points et chaque Bestiole une
    capacité maximale.
11. Le dépassement de capacité est interdit.
12. La capacité maximale est hybride : capacité de base liée à la rareté
    et à l'espèce, bonus liés au niveau et éventuels bonus d'objets ou
    d'événements.
13. Si la capacité diminue et que la configuration dépasse la nouvelle
    limite, ne supprime automatiquement ni les Luminas équipées ni leur
    maîtrise. La configuration doit être signalée comme invalide et le
    joueur devra l'ajuster.
14. Une Bestiole ne peut équiper qu'un seul exemplaire d'une même
    Lumina. Plusieurs Bestioles peuvent équiper simultanément la même
    Lumina.
15. Les effets de Luminas différentes peuvent se cumuler, mais les
    règles précises de cumul et les plafonds ne sont pas encore validés.

Les barèmes d'expérience, les coûts en points, les effets précis, les
capacités de base, les ajustements par espèce et les plafonds éventuels
sont encore à équilibrer. Les chiffres évoqués dans le document de
référence sont des exemples, pas des valeurs imposées.

**Important : le système de Liens est distinct.** Les Liens sont des
affinités propres à chaque instance de Bestiole ; les Luminas sont une
collection de capacités maîtrisées par le joueur et équipables
librement. Le système de Luminas doit compléter les Liens et ne pas les
remplacer.

### Travail demandé --- première phase

1.  Analyse le projet et résume son architecture pertinente.
2.  Identifie les systèmes et données réutilisables.
3.  Indique précisément où et comment le système de Luminas pourrait
    s'intégrer.
4.  Propose un modèle de données adapté au projet réel.
5.  Décris le déroulement complet : obtention, maîtrise, déblocage,
    collection, équipement, calcul de capacité et application des effets
    en combat.
6.  Identifie les risques de compatibilité avec les sauvegardes et
    propose une migration sûre si nécessaire.
7.  Propose une stratégie de tests.
8.  Liste les décisions encore ouvertes, en distinguant celles qui
    bloquent l'implémentation de celles qui peuvent être paramétrées
    plus tard.

Présente d'abord ton analyse et ton plan, sans modifier les fichiers.
Attends ma validation avant de passer à l'implémentation.

### Exigences pour la suite

Lorsque je validerai le plan, implémente le système par étapes, en
respectant l'architecture existante. Préserve les fonctionnalités déjà
présentes, notamment le système de Liens et les sauvegardes. Évite les
refontes inutiles. Explique les fichiers modifiés, les nouvelles
données, les migrations et les tests effectués. Ne considère jamais une
hypothèse comme une décision validée sans me le demander.

## 8. Consigne générale

Ce document constitue la base fonctionnelle du système de Luminas de
Bestoria. Les décisions explicitement validées doivent être respectées.
Les exemples chiffrés et les sujets encore ouverts doivent rester
modifiables.

La priorité est de concevoir un système cohérent avec le code réel de
Bestoria, simple à maintenir, équilibrable et suffisamment flexible pour
permettre de nombreuses stratégies de personnalisation.
