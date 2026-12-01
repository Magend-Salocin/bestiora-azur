# Statut des musiques régionales

État au 1er décembre 2026. Ce document suit le chantier décrit dans
[`prompt-4-musiques.md`](../../prompts/phase-2/prompt-4-musiques.md). Détail
piste par piste : [MUSIQUES_V2.md](MUSIQUES_V2.md).

## Résumé

- Les 24 pistes prévues sont composées et branchées, ainsi que la retouche
  bretonne de `forest`.
- `town_2` est retirée ; les autres anciennes pistes restent en service ou
  comme thème de scène (voir MUSIQUES_V2.md).
- `npm run validate`, `npm test` (259 tests) et `npm run check-docs` passent.

## Reste à faire

- Écoute de Nicolas dans le juke-box F2 (`npm run dev`, depuis la carte).
  Pistes à juger : `town_sablon`, `route_bretagne`, `forest`, `route_littoral`,
  `town_vireval`, `factory`, `town_cendrelune`, `town_haute_bise`,
  `route_bise`, `marsh`, `catacombs`, `sunken_library`, `town_forge`,
  `volcano`, `ice_cave`, `league`, `battle_gardien`, `battle_legendary`.
- Ajustements éventuels après écoute (tempo, volume, timbres).

## Choix faits pendant le chantier

- La Route 6 garde `route_2` : le plan ne lui attribue pas de piste.
- `opal_syndicate` ne sert plus de musique de carte mais reste le thème des
  scènes du Syndicat Opale.
- Les scènes d'apparition des légendaires gardent `cave` comme musique de
  tension avant le combat.
- La Grotte des Échos passe sur `route_ligue`, comme le Col des Échos.
