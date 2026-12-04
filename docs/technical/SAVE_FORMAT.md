# Format de sauvegarde

JSON versionné (`SAVE_VERSION = 4`, `src/save/save-format.js`) :

```js
{
  version: 4,
  savedAt: '2026-11-20T10:00:00.000Z',
  player,
  rival,
  party,
  storage,
  bag,
  money,
  badges,
  flags,
  bestiary,
  position,
  playTime,
  daycare,
  visitedTowns,
  escapePoint,
  lastHalte,
  repelSteps,
  daily,
  hallOfFame,
  luminas,
  options,
}
```

- Le renderer sérialise (`serializeSave`) et envoie le texte par IPC.
- `electron/save-store.js` écrit `userData/save.json` via un fichier temporaire, `fsync`, puis renommage.
- Avant chaque écriture, l'ancien `save.json` devient `save.bak.json`.
- Au chargement, le processus principal renvoie les fichiers principal et de secours.
- Les migrations transforment une sauvegarde de version `n` en version `n + 1`.
- Les champs absents prennent les valeurs par défaut de `createGameState`.
- Chaque bestiole du joueur (équipe, boîtes, pension) porte ses liens : `links: [{ id, level, xp }]`, 7 entrées d'`id` distincts, `xp` acquise dans le niveau actuel (0 au niveau 10). Un `id` inconnu est conservé et reste sans effet.
- `luminas` : collection du joueur, `{ [id]: { xp } }` en cours de maîtrise ou `{ [id]: { mastered: true } }`.
- Chaque bestiole du joueur peut porter `luminas: [id, ...]` (Luminas équipées, ids distincts) et `luminaBonus` (Prismes de Lumina utilisés, 40 au plus). Absents, ils valent `[]` et 0. La capacité n'est pas enregistrée. Un `id` inconnu est conservé, sans effet ni coût. Détails : [LUMINAS.md](../design/LUMINAS.md).
- Le statut d'une bestiole peut porter `by` (index dans l'équipe de la bestiole qui l'a infligé) ; seules les bestioles adverses, jamais enregistrées, en ont un.

## Migrations

| De | Vers | Changement |
|---|---|---|
| 1 | 2 | Sauvegarde provisoire du navigateur : ajout de `version`, `savedAt`, `options` |
| 2 | 3 | Ajout de `links` aux bestioles de l'équipe, des boîtes et de la pension qui n'en ont pas. Tirage initialisé par un hash FNV-1a de l'`uid` : recharger la même sauvegarde v2 redonne les mêmes liens. Rien d'autre ne change |
| 3 | 4 | Ajout de `luminas: {}`. Les bestioles ne sont pas réécrites. Rien d'autre ne change |
- Pas de sauvegarde dans les cartes `league: true`.
- Le temps de jeu n'avance que lorsque la fenêtre est active.

## Sauvegarde automatique

Emplacement séparé, même format : `autosave.json` et `autosave.bak.json` (navigateur : clé `bestiora-autosave`).

- Écrite à chaque changement de carte (porte, escalier, bord de carte, retour en Halte après une défaite), dès que le joueur est de nouveau libre : jamais pendant un script, un combat, une glissade ou un courant.
- Jamais dans les cartes `league: true`, ni au lancement d'une partie.
- Désactivable dans les options (`autosave`, activée par défaut). Un petit cadre `SAUVEGARDE…` s'affiche 1 seconde en bas à droite.
- L'écran titre propose `REPRISE AUTO` seulement si la sauvegarde automatique est plus récente (`savedAt`) que la manuelle. `CONTINUER` charge toujours la sauvegarde manuelle.
- `TOUT EFFACER` supprime les deux emplacements.
- La sauvegarde de fin de jeu (après les crédits) reste écrite dans l'emplacement manuel.
