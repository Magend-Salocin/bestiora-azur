import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps/index.js';
import { REGION_SIZE, landRuns, nearestPlace, placeIndexOfMap, placeLinks, regionPlaces } from '../src/data/region.js';
import { startMenuEntries } from '../src/ui/start-menu.js';
import { createGameState } from '../src/state/game-state.js';

const places = regionPlaces(MAPS);
const indexOf = (name) => places.findIndex((place) => place.name === name);

test('carte : un lieu par nom, chaque ville avec point de vol est un lieu', () => {
  assert.equal(places.filter((place) => place.name === 'Tour de la Mémoire').length, 1);
  const towns = Object.values(MAPS).filter((map) => map.flyPoint).map((map) => map.id);
  for (const town of towns) assert.ok(places.some((place) => place.town === town), town);
});

test('carte : un intérieur ou un étage renvoie au lieu le plus proche', () => {
  assert.equal(placeIndexOfMap(places, 'halte_port_ondine', MAPS), indexOf('Port-Ondine'));
  assert.equal(placeIndexOfMap(places, 'tour_memoire_3', MAPS), indexOf('Tour de la Mémoire'));
  assert.equal(placeIndexOfMap(places, 'maison_joueur_2f', MAPS), indexOf('Hameau-de-Lys'));
  assert.equal(placeIndexOfMap(places, 'carte_inconnue', MAPS), -1);
});

test('carte : les flèches mènent au lieu voisin dans la direction', () => {
  const hameau = indexOf('Hameau-de-Lys');
  assert.equal(nearestPlace(places, hameau, 'left'), indexOf('Route 1'));
  assert.equal(nearestPlace(places, indexOf('Route 1'), 'right'), hameau);
  const corsica = indexOf('Bibliothèque Engloutie');
  assert.equal(nearestPlace(places, corsica, 'down'), corsica);
});

test('menu : CARTE toujours disponible', () => {
  const labels = startMenuEntries(createGameState()).map((entry) => entry.label);
  assert.ok(labels.includes('CARTE'));
});

test('carte : chaque lieu tient dans la zone dessinée et deux lieux ne se chevauchent pas', () => {
  for (const place of places) {
    assert.ok(place.x >= 3 && place.x < REGION_SIZE.width - 3 && place.y >= 3 && place.y < REGION_SIZE.height - 3, place.name);
  }
  places.forEach((a, i) => places.slice(i + 1).forEach((b) => {
    const gap = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    assert.ok(gap >= (a.town || b.town ? 6 : 5), `${a.name} / ${b.name}`);
  }));
});

test('carte : la terre est dessinée et les routes relient les lieux voisins', () => {
  assert.ok(landRuns().length > 40);
  const links = placeLinks(places, MAPS).map(([a, b]) => [places[a].name, places[b].name].sort().join(' / '));
  assert.ok(links.includes('Hameau-de-Lys / Route 1'));
  assert.ok(links.includes('Cendrelune / Tunnel Obscur'));
});
