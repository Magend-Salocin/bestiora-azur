import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';
import { TYPE_IDS } from '../src/data/types.js';
import {
  LINKS, LINKS_BY_ID, LINK_CONFIG, LINK_CURVES, linkValue,
} from '../src/data/links.js';
import { drawLinks } from '../src/battle/logic/links.js';
import { loadGameData } from '../tools/validators/game-data.js';
import { checkLinks } from '../tools/validators/links.js';
import { checkTexts } from '../tools/validators/texts.js';

test('catalogue: 17 general links and a resistance and an affinity per type', () => {
  assert.equal(LINKS.length, 17 + 2 * TYPE_IDS.length);
  for (const type of TYPE_IDS) {
    assert.equal(LINKS_BY_ID[`element_resistance_${type}`].params.type, type);
    assert.equal(LINKS_BY_ID[`element_affinity_${type}`].params.type, type);
  }
  assert.equal(new Set(LINKS.map((definition) => definition.id)).size, LINKS.length);
});

test('values: level 1 and 10 of each curve, every value within 5-20 %', () => {
  assert.equal(linkValue('physical_power', 1), 5);
  assert.equal(linkValue('physical_power', 10), 20);
  assert.equal(linkValue('regeneration', 1), 5);
  assert.equal(linkValue('regeneration', 10), 15);
  assert.equal(linkValue('unknown_link', 5), 0);
  for (const definition of LINKS) {
    for (let level = 1; level <= LINK_CONFIG.maxLevel; level += 1) {
      const value = linkValue(definition.id, level);
      assert.ok(value >= LINK_CONFIG.minValue && value <= LINK_CONFIG.maxValue, `${definition.id} ${level}`);
    }
  }
});

test('draw: 7 distinct links at the start level', () => {
  const links = drawLinks(createRng(1));
  assert.equal(links.length, 7);
  assert.equal(new Set(links.map((entry) => entry.id)).size, 7);
  for (const entry of links) {
    assert.ok(LINKS_BY_ID[entry.id]);
    assert.deepEqual({ level: entry.level, xp: entry.xp }, { level: LINK_CONFIG.startLevel, xp: 0 });
  }
});

test('draw: two creatures of the same species can get different links', () => {
  const ids = (seed) => drawLinks(createRng(seed)).map((entry) => entry.id).join();
  assert.notEqual(ids(1), ids(2));
  assert.equal(ids(3), ids(3));
});

test('draw: every link can be drawn, elemental resistances and affinities included', () => {
  const rng = createRng(42);
  const seen = new Set();
  for (let count = 0; count < 2000; count += 1) for (const entry of drawLinks(rng)) seen.add(entry.id);
  assert.equal(seen.size, LINKS.length);
});

test('draw: disabled links are never drawn, fewer than 7 eligible links is an error', () => {
  const catalog = LINKS.slice(0, 8).map((definition, index) => ({ ...definition, enabled: index !== 0 }));
  const rng = createRng(5);
  for (let count = 0; count < 50; count += 1) {
    assert.ok(!drawLinks(rng, catalog).some((entry) => entry.id === catalog[0].id));
  }
  assert.throws(() => drawLinks(rng, catalog.slice(0, 7)), /Not enough eligible links: 6 < 7/);
});

test('validation: the catalogue is valid, broken data is reported', () => {
  const data = loadGameData();
  assert.deepEqual(checkLinks(data), []);
  assert.deepEqual(checkTexts(data).filter((error) => error.startsWith('lien')), []);

  const broken = {
    ...data,
    linkCurves: { ...LINK_CURVES, standard: [...LINK_CURVES.standard.slice(0, 9), 25] },
    links: data.links.filter((definition) => definition.id !== 'element_affinity_feu'),
  };
  const errors = checkLinks(broken);
  assert.ok(errors.some((error) => error.includes('courbe standard')));
  assert.ok(errors.some((error) => error.includes('element_affinity manquant pour le type feu')));

  const tooFew = { ...data, links: data.links.map((definition, index) => ({ ...definition, enabled: index < 3 })) };
  assert.ok(checkLinks(tooFew).some((error) => error.includes('3 liens tirables')));

  const longName = { ...data, links: [{ ...data.links[0], shortName: 'Nom trop long' }] };
  assert.ok(checkTexts(longName).some((error) => error.includes('nom court')));
});
