// Transition overlays between ground types (pure): a path, a pavement or water tile gets an edge
// drawn on each side where its neighbor is of another kind, so that areas no longer meet in
// straight cuts. Overlays are visual only: tile ids, flags and collisions do not change.
// The overlay metatiles (edge_<kind>_<side>) are in src/gfx/sources/tiles/outdoor.js.

/** Tilesets whose maps get transitions (the overlays belong to outdoor, which town extends). */
export const TRANSITION_TILESETS = ['outdoor', 'town'];

const NATURAL = new Set([
  'grass', 'tall_grass', 'flowers', 'sand', 'shrub', 'boulder', 'fence', 'mailbox', 'cliff', 'grapple_ledge',
  'ledge_down', 'ledge_left', 'ledge_right', 'tree_tl', 'tree_tr', 'tree_bl', 'tree_br',
]);
const PATH_LIKE = new Set(['path', 'bridge_h', 'bridge_v']);
const WATER_LIKE = new Set(['water', 'bridge_h', 'bridge_v']);

const SIDES = [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]];
const CORNERS = [['nw', -1, -1], ['ne', 1, -1], ['sw', -1, 1], ['se', 1, 1]];

/** Kind of edge `id` draws toward `neighbor`, or null. Out of the map (null) never draws one. */
function edgeKind(id, neighbor) {
  if (neighbor === null) return null;
  if (id === 'path') return PATH_LIKE.has(neighbor) ? null : 'path';
  if (id === 'ground') return NATURAL.has(neighbor) ? 'ground' : null;
  if (id === 'water') {
    if (WATER_LIKE.has(neighbor)) return null;
    return neighbor === 'ground' ? 'quay' : 'shore';
  }
  return null;
}

/** Overlay metatile ids of cell (x, y): sides first, then inner corners. */
export function overlaysAt(tileAt, x, y) {
  const id = tileAt(x, y);
  if (id !== 'path' && id !== 'ground' && id !== 'water') return [];
  const overlays = [];
  const differs = {};
  for (const [side, dx, dy] of SIDES) {
    const kind = edgeKind(id, tileAt(x + dx, y + dy));
    differs[side] = kind !== null;
    if (kind) overlays.push(`edge_${kind}_${side}`);
  }
  for (const [corner, dx, dy] of CORNERS) {
    if (differs[corner[0]] || differs[corner[1]]) continue;
    const kind = edgeKind(id, tileAt(x + dx, y + dy));
    if (kind) overlays.push(`edge_${kind}_${corner}`);
  }
  return overlays;
}

/** Overlays of every cell, row by row (an empty array where there is none). */
export function computeOverlays(tileAt, width, height) {
  const overlays = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) overlays.push(overlaysAt(tileAt, x, y));
  }
  return overlays;
}
