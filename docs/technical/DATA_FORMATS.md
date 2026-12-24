# Formats techniques

## Sprite source

```js
export const NPC_GIRL = {
  width: 16,
  height: 16,
  frames: {
    down_0: [
      '.....3333.......',
      // 16 lignes de 16 caractères : '0'-'3' = index palette, '.' = transparent
    ],
  },
};
```

## Carte

```js
export default {
  id: 'bourg_sablon',
  name: 'Bourg-Sablon',
  width: 20,
  height: 18,
  tileset: 'town',
  music: 'town_1',
  layers: { ground: [], collision: [] },
  encounters: null,
  warps: [{ x, y, to: 'halte_bourg_sablon', toX, toY }],
  npcs: [{ id, sprite, x, y, facing, movement: 'static', script }],
  trainers: [{ id, sprite, x, y, facing, sight, trainer: 'gamin_leo' }],
  signs: [{ x, y, text: 'sign_bourg_sablon' }],
  items: [{ x, y, item: 'potion', flag: 'item_bourg_sablon_1' }],
  triggers: [{ x, y, w, h, script, once: true }],
  connections: { north: 'route_2', south: null, east: null, west: null },
};
```

Transitions (cartes `outdoor` et `town`, `src/overworld/transitions.js`) : au chargement, chaque case de chemin, de pavés ou d'eau reçoit des surcouches de bord (`edge_<type>_<côté>`) du côté où sa voisine est d'un autre type. Chemin face à tout sauf chemin et pont ; pavés face à la nature (herbe, arbres, fleurs, sable, falaise) ; eau face aux pavés (quai) ou au reste (rive). Les surcouches sont dessinées par-dessus la case et ne changent ni l'id, ni les drapeaux, ni les collisions. Conséquence pour le tracé : un panneau se pose sur les pavés, pas au milieu d'un chemin, et un chemin mène d'une sortie ou d'une porte à une autre.

## Script d'événement

Liste de commandes interprétée par `src/overworld/script-runner.js` :

```js
[
  { cmd: 'say', text: 'prof_intro_1' },
  { cmd: 'move', actor: 'prof', path: ['up', 'up'] },
  { cmd: 'if_flag', flag: 'has_starter', then: [], else: [] },
  { cmd: 'battle', trainer: 'rival_1' },
  { cmd: 'give_item', item: 'machette' },
  { cmd: 'set_flag', flag: 'route_5_machette' },
]
```

## Lien

Définitions dans `src/data/links.js` (liens élémentaires générés depuis `TYPE_IDS`), paramètres dans `LINK_CONFIG` et `LINK_CURVES`, contrôles dans `tools/validators/links.js` :

```js
{
  id: 'element_resistance_feu',
  name: 'Résistance Feu',     // 18 caractères au plus
  shortName: 'Feu',           // 9 caractères au plus (listes)
  category: 'resistance',     // attack | defense | care | resistance | affinity
  effect: 'element_resistance', // liste fermée LINK_EFFECTS
  params: { type: 'feu' },    // { stat } pour effect: 'stat', sinon null
  curve: 'standard',          // standard | prudent
  weight: 1,                  // poids de tirage
  enabled: true,
  description: 'Dégâts réduits des attaques Feu reçues.', // 3 lignes de 18 au plus
}
```

Instance : `creature.links = [{ id: 'element_resistance_feu', level: 1, xp: 0 }, …]` (7 entrées). Objet d'XP : `use: { context: 'field', effect: 'link_xp', params: { amount: 30 } }`.

En combat, `state.sides[side].links[index] = { active: [ids], mods, maxHpBonus }`, calculé une fois au début du combat (`battleLinks`). `mods` contient des fractions (`atk`, `critChance`, `dotDamage`… et `resistance` / `affinity` indexés par type). La source d'un dégât sur la durée est notée dans `status.by`, `volatile.trap.by` ou `volatile.leechBy`, seulement si elle a le lien d'usure. Événement de combat : `{ type: 'link_level_up', side, index, link, level }`.
