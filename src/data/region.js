// Map of Brumeval, drawn on the outline of France (each zone sits in its French region, see
// docs/world-building/characters/PNJ_V2.md, section 2). Places and coastlines are given in
// longitude / latitude and projected on a 160 × 112 px area. Used by the region map (CARTE,
// Cerf-Volant) and by the Bestiaire zones page.

export const REGION_SIZE = { width: 160, height: 112 };

/** Land is rasterized in square blocks of this size, for a pixel-art outline. */
export const LAND_GRAIN = 2;

const PROJECTION = { west: -5.3, north: 51.6, scale: 10.5, lonFactor: 0.69, offsetX: 26 };

/** Pixel position of a longitude / latitude on the region area. */
export function project(lon, lat) {
  const { west, north, scale, lonFactor, offsetX } = PROJECTION;
  return { x: Math.round(offsetX + (lon - west) * lonFactor * scale), y: Math.round((north - lat) * scale) };
}

const MAINLAND = [
  [2.55, 51.08], [1.85, 50.95], [1.6, 50.7], [1.55, 50.2], [1.08, 49.93], [0.1, 49.5], [-0.3, 49.3],
  [-1.25, 49.65], [-1.95, 49.72], [-1.6, 49.2], [-1.5, 48.63], [-2.0, 48.65], [-2.75, 48.52],
  [-3.45, 48.83], [-4.78, 48.4], [-4.55, 48.2], [-4.73, 48.03], [-4.37, 47.8], [-3.37, 47.73],
  [-3.12, 47.48], [-2.75, 47.5], [-2.2, 47.27], [-2.2, 47.0], [-1.78, 46.5], [-1.15, 46.15],
  [-1.05, 45.6], [-1.25, 44.65], [-1.56, 43.48], [-1.78, 43.37], [-1.4, 43.25], [-0.7, 42.95],
  [0.0, 42.7], [0.7, 42.85], [1.45, 42.6], [2.1, 42.4], [3.17, 42.44], [3.04, 42.7], [3.05, 42.9],
  [3.15, 43.15], [3.7, 43.4], [4.0, 43.55], [4.6, 43.35], [5.35, 43.3], [5.93, 43.1], [6.65, 43.25],
  [7.27, 43.7], [7.5, 43.78], [7.65, 44.15], [6.9, 44.4], [7.05, 44.85], [6.65, 45.1], [7.15, 45.4],
  [6.8, 45.85], [6.15, 46.15], [6.1, 46.6], [6.95, 47.3], [7.6, 47.6], [7.55, 48.1], [7.8, 48.6],
  [8.2, 48.97], [7.0, 49.15], [6.4, 49.47], [5.8, 49.55], [4.85, 50.15], [4.2, 49.95], [3.7, 50.35],
];

const CORSICA = [
  [9.4, 43.0], [9.45, 42.7], [9.55, 42.1], [9.25, 41.4], [9.1, 41.37], [8.6, 41.75], [8.6, 42.25],
  [8.75, 42.6], [9.3, 42.7],
];

export const COASTLINES = [MAINLAND, CORSICA].map((outline) => outline.map(([lon, lat]) => project(lon, lat)));

/**
 * Map ids placed on the region, with the French region of their zone. Floors of one dungeon
 * share a name: they make a single place on the map.
 */
export const ZONES = [
  { map: 'hameau_de_lys', name: 'Hameau-de-Lys', region: 'Centre-Val de Loire', lon: 1.5, lat: 47.6 },
  { map: 'route_1', name: 'Route 1', region: 'Centre-Val de Loire', lon: 0.5, lat: 47.45 },
  { map: 'bourg_sablon', name: 'Bourg-Sablon', region: 'Pays de la Loire', lon: -0.5, lat: 47.3 },
  { map: 'route_2', name: 'Route 2', region: 'Bretagne', lon: -1.4, lat: 47.6 },
  { map: 'bois_murmurant', name: 'Bois Murmurant', region: 'Bretagne', lon: -1.85, lat: 48.08 },
  { map: 'route_3', name: 'Route 3', region: 'Bretagne', lon: -2.8, lat: 47.6 },
  { map: 'grotte_des_cascades', name: 'Grotte des Cascades', region: 'Bretagne', lon: -3.5, lat: 47.98 },
  { map: 'grotte_des_cascades_2', name: 'Grotte des Cascades', region: 'Bretagne', lon: -3.5, lat: 47.98 },
  { map: 'port_ondine', name: 'Port-Ondine', region: 'Bretagne', lon: -4.3, lat: 48.35 },
  { map: 'route_4', name: 'Route 4', region: 'Bretagne', lon: -3.35, lat: 48.75 },
  { map: 'route_5', name: 'Route 5', region: 'Bretagne', lon: -2.4, lat: 48.62 },
  { map: 'vireval', name: 'Vireval', region: 'Hauts-de-France', lon: 3.3, lat: 50.4 },
  { map: 'usine_opale_1', name: 'Usine Opale', region: 'Hauts-de-France', lon: 4.2, lat: 50.1 },
  { map: 'usine_opale_2', name: 'Usine Opale', region: 'Hauts-de-France', lon: 4.2, lat: 50.1 },
  { map: 'route_6', name: 'Route 6', region: 'Normandie', lon: 2.2, lat: 50.0 },
  { map: 'centrale_abandonnee', name: 'Centrale abandonnée', region: 'Normandie', lon: 0.6, lat: 49.75 },
  { map: 'tunnel_obscur', name: 'Tunnel Obscur', region: 'Normandie', lon: 1.6, lat: 49.5 },
  { map: 'cendrelune', name: 'Cendrelune', region: 'Normandie', lon: 0.8, lat: 49.2 },
  { map: 'tour_memoire_2', name: 'Tour de la Mémoire', region: 'Normandie', lon: -0.2, lat: 49.0 },
  { map: 'tour_memoire_3', name: 'Tour de la Mémoire', region: 'Normandie', lon: -0.2, lat: 49.0 },
  { map: 'tour_memoire_4', name: 'Tour de la Mémoire', region: 'Normandie', lon: -0.2, lat: 49.0 },
  { map: 'route_7', name: 'Route 7', region: 'Bourgogne', lon: 3.8, lat: 47.9 },
  { map: 'falaises_de_bise', name: 'Falaises de Bise', region: 'Franche-Comté', lon: 5.0, lat: 47.3 },
  { map: 'haute_bise', name: 'Haute-Bise', region: 'Franche-Comté', lon: 6.2, lat: 47.0 },
  { map: 'route_8', name: 'Route 8', region: 'Nouvelle-Aquitaine', lon: 1.2, lat: 46.4 },
  { map: 'marais_gris', name: 'Marais Gris', region: 'Nouvelle-Aquitaine', lon: -0.6, lat: 46.35 },
  { map: 'ombrecourt', name: 'Ombrecourt', region: 'Île-de-France', lon: 2.35, lat: 48.85 },
  { map: 'route_9', name: 'Route 9', region: 'Corse', lon: 7.4, lat: 43.2 },
  { map: 'route_10', name: 'Route 10', region: 'Corse', lon: 8.2, lat: 42.6 },
  { map: 'ilots', name: 'Îlots', region: 'Corse', lon: 9.1, lat: 42.3 },
  { map: 'bibliotheque_engloutie', name: 'Bibliothèque Engloutie', region: 'Corse', lon: 8.3, lat: 41.8 },
  { map: 'forge_ardente', name: 'Forge-Ardente', region: 'Occitanie', lon: 1.4, lat: 43.0 },
  { map: 'coeur_de_la_forge', name: 'Cœur de la Forge', region: 'Occitanie', lon: 2.3, lat: 42.75 },
  { map: 'givremont', name: 'Givremont', region: 'Auvergne-Rhône-Alpes', lon: 6.3, lat: 45.6 },
  { map: 'grotte_boreale', name: 'Grotte Boréale', region: 'Auvergne-Rhône-Alpes', lon: 6.95, lat: 46.25 },
  { map: 'col_des_echos', name: 'Col des Échos', region: 'Provence-Alpes', lon: 6.5, lat: 44.95 },
  { map: 'grotte_des_echos', name: 'Grotte des Échos', region: 'Provence-Alpes', lon: 5.8, lat: 44.6 },
  { map: 'citadelle_azur', name: 'Citadelle d’Azur', region: 'Provence-Alpes', lon: 6.2, lat: 43.95 },
  { map: 'pic_d_azur', name: 'Pic d’Azur', region: 'Provence-Alpes', lon: 7.05, lat: 44.45 },
];

/** Zones where a species appears, from the encounter tables of the given maps. */
export function zonesOfSpecies(species, maps) {
  return ZONES.filter((zone) => {
    const encounters = maps[zone.map]?.encounters;
    if (!encounters) return false;
    return Object.entries(encounters).some(([kind, table]) => kind !== 'rate' && table.some((entry) => entry.creature === species));
  });
}

/** Horizontal runs of land, [{ x, y, w }] in blocks of LAND_GRAIN px (scanline fill, even-odd). */
export function landRuns(outlines = COASTLINES, { width, height } = REGION_SIZE, grain = LAND_GRAIN) {
  const runs = [];
  for (let y = 0; y < height; y += grain) {
    const scanY = y + grain / 2;
    const crossings = [];
    for (const outline of outlines) {
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length];
        if ((a.y <= scanY) !== (b.y <= scanY)) crossings.push(a.x + ((scanY - a.y) / (b.y - a.y)) * (b.x - a.x));
      });
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const start = Math.max(0, Math.round(crossings[i] / grain) * grain);
      const end = Math.min(width, Math.round(crossings[i + 1] / grain) * grain);
      if (end > start) runs.push({ x: start, y, w: end - start });
    }
  }
  return runs;
}

/**
 * Places shown on the region map: zones merged by name. `x`, `y` is the projected position,
 * `maps` the map ids of the place, `town` the map id with a flyPoint, if any.
 */
export function regionPlaces(maps) {
  const places = [];
  for (const zone of ZONES) {
    let place = places.find((other) => other.name === zone.name);
    if (!place) {
      place = { name: zone.name, region: zone.region, ...project(zone.lon, zone.lat), maps: [], town: null };
      places.push(place);
    }
    place.maps.push(zone.map);
    if (maps[zone.map]?.flyPoint) place.town = zone.map;
  }
  return places;
}

/** Pairs of place indexes joined by a map connection or a warp, each pair once. */
export function placeLinks(places, maps) {
  const placeOf = new Map(places.flatMap((place, index) => place.maps.map((id) => [id, index])));
  const links = new Map();
  for (const [id, from] of placeOf) {
    const map = maps[id];
    if (!map) continue;
    const targets = [...Object.values(map.connections ?? {}), ...(map.warps ?? []).map((warp) => warp.to)];
    for (const target of targets) {
      const to = placeOf.get(target);
      if (to === undefined || to === from) continue;
      const [a, b] = from < to ? [from, to] : [to, from];
      links.set(`${a}-${b}`, [a, b]);
    }
  }
  return [...links.values()];
}

/** Index of the place holding a map, or of the nearest one through warps and connections (-1 if none). */
export function placeIndexOfMap(places, mapId, maps) {
  const queue = [mapId];
  const visited = new Set(queue);
  while (queue.length > 0) {
    const id = queue.shift();
    const index = places.findIndex((place) => place.maps.includes(id));
    if (index >= 0) return index;
    const map = maps[id];
    if (!map) continue;
    const neighbours = [...(map.warps ?? []).map((warp) => warp.to), ...Object.values(map.connections ?? {})];
    for (const next of neighbours) {
      if (next && !visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return -1;
}

const DIRECTION_VECTORS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Nearest place in a direction from the place at `index` (sideways distance counts double), or `index`. */
export function nearestPlace(places, index, direction) {
  const [dx, dy] = DIRECTION_VECTORS[direction];
  const from = places[index];
  let best = index;
  let bestScore = Infinity;
  places.forEach((place, candidate) => {
    const ahead = (place.x - from.x) * dx + (place.y - from.y) * dy;
    if (candidate === index || ahead <= 0) return;
    const sideways = Math.abs((place.x - from.x) * dy) + Math.abs((place.y - from.y) * dx);
    const score = ahead + 2 * sideways;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  });
  return best;
}
