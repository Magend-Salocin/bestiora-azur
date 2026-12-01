# Format de sauvegarde

JSON versionné (`SAVE_VERSION = 3`, `src/save/save-format.js`) :

```js
{
  version: 3,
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
- Le statut d'une bestiole peut porter `by` (index dans l'équipe de la bestiole qui l'a infligé) ; seules les bestioles adverses, jamais enregistrées, en ont un.

## Migrations

| De | Vers | Changement |
|---|---|---|
| 1 | 2 | Sauvegarde provisoire du navigateur : ajout de `version`, `savedAt`, `options` |
| 2 | 3 | Ajout de `links` aux bestioles de l'équipe, des boîtes et de la pension qui n'en ont pas. Tirage initialisé par un hash FNV-1a de l'`uid` : recharger la même sauvegarde v2 redonne les mêmes liens. Rien d'autre ne change |
- Pas de sauvegarde dans les cartes `league: true`.
- Le temps de jeu n'avance que lorsque la fenêtre est active.
