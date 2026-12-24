import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMap } from '../src/overworld/map-loader.js';
import { computeOverlays, overlaysAt } from '../src/overworld/transitions.js';
import { TILESETS, buildMetatileIndex } from '../src/gfx/sources/tiles/index.js';

/** tileAt over rows of ids separated by spaces; null outside. */
function grid(rows) {
  const cells = rows.map((row) => row.split(' '));
  return (x, y) => cells[y]?.[x] ?? null;
}

test('transitions : bord de chemin du côté de l’herbe, rien du côté d’un autre chemin ou d’un pont', () => {
  const tileAt = grid(['grass path bridge_h', 'grass path path', 'grass grass grass']);
  assert.deepEqual(overlaysAt(tileAt, 1, 0), ['edge_path_w']);
  assert.deepEqual(overlaysAt(tileAt, 1, 1), ['edge_path_s', 'edge_path_w']);
});

test('transitions : coin intérieur seulement quand les deux côtés sont du même type', () => {
  const tileAt = grid(['grass path', 'path path']);
  assert.deepEqual(overlaysAt(tileAt, 1, 1), ['edge_path_nw']);
});

test('transitions : quai face aux pavés, rive face à l’herbe, trottoir face à la nature seulement', () => {
  const tileAt = grid(['ground grass', 'water water', 'ground path']);
  assert.deepEqual(overlaysAt(tileAt, 0, 1), ['edge_quay_n', 'edge_quay_s']);
  assert.deepEqual(overlaysAt(tileAt, 1, 1), ['edge_shore_n', 'edge_shore_s']);
  assert.deepEqual(overlaysAt(tileAt, 0, 0), ['edge_ground_e']);
  assert.deepEqual(overlaysAt(tileAt, 0, 2), []);
});

test('transitions : aucun bord au bord de la carte', () => {
  assert.deepEqual(computeOverlays(grid(['path']), 1, 1), [[]]);
});

test('transitions : chaque surcouche calculée sur les cartes existe dans le jeu de tuiles', async () => {
  const { ALL_MAPS } = await import('../src/data/maps/index.js');
  const index = buildMetatileIndex(TILESETS);
  const tilesets = Object.fromEntries([...index].map(([id, metatiles]) => [id, { metatiles: Object.fromEntries(metatiles) }]));
  for (const definition of Object.values(ALL_MAPS)) {
    const map = buildMap(definition, tilesets);
    for (let y = 0; y < map.height; y += 1) {
      for (let x = 0; x < map.width; x += 1) {
        for (const id of map.overlaysAt(x, y)) assert.ok(map.resolve(id), `${definition.id} ${x},${y} : ${id}`);
      }
    }
  }
});

test('transitions : couper un arbuste recalcule les bords voisins', async () => {
  const index = buildMetatileIndex(TILESETS);
  const tilesets = Object.fromEntries([...index].map(([id, metatiles]) => [id, { metatiles: Object.fromEntries(metatiles) }]));
  const map = buildMap({ id: 't', tileset: 'outdoor', layers: { ground: [':b'] } }, tilesets);
  assert.deepEqual(map.overlaysAt(0, 0), ['edge_path_e']);
  map.setTile(1, 0, 'path');
  assert.deepEqual(map.overlaysAt(0, 0), []);
});
