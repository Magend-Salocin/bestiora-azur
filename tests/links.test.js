import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';
import { TYPE_IDS } from '../src/data/types.js';
import {
  LINKS, LINKS_BY_ID, LINK_CONFIG, LINK_CURVES, linkValue,
} from '../src/data/links.js';
import { drawLinks } from '../src/battle/logic/links.js';
import { createCreature } from '../src/battle/logic/creature.js';
import { buildTrainerParty } from '../src/battle/ui/battle-setup.js';
import { TRAINERS } from '../src/data/trainers.js';
import { SAVE_VERSION, migrateSave, parseSave, serializeSave } from '../src/save/save-format.js';
import { addCreature, createGameState } from '../src/state/game-state.js';
import { storeCreature } from '../src/state/storage.js';
import { tradeCreature } from '../src/state/trade.js';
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

// ---- Lot 2: attribution and saves -------------------------------------------------------------

const withoutLinks = (creature) => {
  const { links, ...rest } = creature;
  return rest;
};

/** A version 2 save: links removed from every creature of a v3 state. */
function versionTwoSave() {
  const rng = createRng(11);
  const state = createGameState({ position: { map: 'cendrelune', x: 1, y: 1, facing: 'down' } });
  for (const species of ['korrigan', 'farfadet']) addCreature(state, createCreature(species, 20, rng), rng);
  storeCreature(state.storage, createCreature('vouivre', 30, rng));
  state.storage.boxes[2].creatures.push(createCreature('lubin', 8, rng));
  state.daycare = { creature: createCreature('galtza', 12, rng), levelAtDeposit: 10 };
  const save = JSON.parse(serializeSave(state));
  save.version = 2;
  save.party = save.party.map(withoutLinks);
  return save;
}

const allCreatures = (state) => [
  ...state.party,
  ...state.storage.boxes.flatMap((box) => box.creatures),
  ...(state.daycare ? [state.daycare.creature] : []),
];

test('attribution: opponents never get links', () => {
  const rng = createRng(3);
  assert.equal(createCreature('farfadet', 10, rng).links, undefined);
  for (const trainer of Object.values(TRAINERS).slice(0, 20)) {
    for (const creature of buildTrainerParty(trainer, rng, 'galtza')) assert.equal(creature.links, undefined);
  }
});

test('attribution: capture, gift and trade give 7 links; existing links are kept', () => {
  const rng = createRng(4);
  const state = createGameState();
  addCreature(state, createCreature('farfadet', 5, rng), rng);
  assert.equal(state.party[0].links.length, 7);

  const kept = [{ id: 'speed', level: 6, xp: 12 }];
  addCreature(state, { ...createCreature('lubin', 5, rng), links: kept }, rng);
  assert.equal(state.party[1].links, kept);

  const { received } = tradeCreature(state, 0, 'farfadet', { creature: 'poulpiquet', level: 9, originalTrainer: 'Ana' }, rng);
  assert.equal(received.links.length, 7);
  assert.equal(new Set(received.links.map((entry) => entry.id)).size, 7);
});

test('migration v2 → v3: links added to party, boxes and daycare, nothing else changes', () => {
  const save = versionTwoSave();
  const { state } = parseSave(JSON.stringify(save));
  const creatures = allCreatures(state);
  assert.equal(creatures.length, 5);
  for (const creature of creatures) {
    assert.equal(creature.links.length, 7);
    assert.equal(new Set(creature.links.map((entry) => entry.id)).size, 7);
  }
  const original = [...save.party, ...save.storage.boxes.flatMap((box) => box.creatures), save.daycare.creature];
  assert.deepEqual(creatures.map(withoutLinks), original.map(withoutLinks));
  assert.equal(migrateSave(save).version, SAVE_VERSION);
});

test('migration v2 → v3: loading the same old save twice gives the same links', () => {
  const text = JSON.stringify(versionTwoSave());
  const links = (state) => allCreatures(state).map((creature) => creature.links);
  assert.deepEqual(links(parseSave(text).state), links(parseSave(text).state));
});

test('save v3: loading never draws links again, levels and XP are kept', () => {
  const { state } = parseSave(JSON.stringify(versionTwoSave()));
  state.party[0].links[0] = { ...state.party[0].links[0], level: 4, xp: 17 };
  const now = new Date('2026-12-01T10:00:00Z');
  const text = serializeSave(state, { now });
  const reloaded = parseSave(text).state;
  assert.deepEqual(allCreatures(reloaded).map((creature) => creature.links), allCreatures(state).map((creature) => creature.links));
  assert.equal(serializeSave(reloaded, { now }), text);
});
