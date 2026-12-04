// Lot 2 of docs/design/LUMINAS.md: collection, capacity, equipment rules, save v4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LUMINA_CONFIG } from '../src/data/luminas.js';
import { createCreature } from '../src/battle/logic/creature.js';
import {
  addMasteryXp, configStatus, equipLumina, equipProblem, equipableLuminas, equippedLuminas, giveLumina, isMastered,
  levelCapacityBonus, luminaBonusOf, luminaCapacity, luminaCost, unequipLumina,
} from '../src/battle/logic/luminas.js';
import { createRng } from '../src/engine/rng.js';
import { SAVE_VERSION, migrateSave, parseSave, serializeSave } from '../src/save/save-format.js';
import { addCreature, createGameState } from '../src/state/game-state.js';

/** Party: Korrigan level 5 (20 points), Galtza and Tarasquin level 30 (105 points). */
function playerState() {
  const rng = createRng(7);
  const state = createGameState({ position: { map: 'bourg_sablon', x: 5, y: 5, facing: 'down' } });
  for (const [species, level] of [['korrigan', 5], ['galtza', 30], ['tarasquin', 30]]) {
    addCreature(state, createCreature(species, level, rng), rng);
  }
  return state;
}

function masterAll(state, ids) {
  for (const id of ids) state.luminas[id] = { mastered: true };
}

test('collection: a new Lumina, then mastery XP for a duplicate, then nothing once mastered', () => {
  const state = createGameState();
  assert.deepEqual(giveLumina(state, 'rouille'), { result: 'new', mastered: false });
  assert.deepEqual(state.luminas.rouille, { xp: 0 });
  assert.deepEqual(giveLumina(state, 'rouille'), { result: 'xp', mastered: false });
  assert.deepEqual(state.luminas.rouille, { xp: LUMINA_CONFIG.duplicateXp });
  assert.deepEqual(giveLumina(state, 'rouille'), { result: 'xp', mastered: true }); // 60 ≥ 48
  assert.deepEqual(state.luminas.rouille, { mastered: true });
  assert.deepEqual(giveLumina(state, 'rouille'), { result: 'none', mastered: false });
  assert.throws(() => giveLumina(state, 'inconnue'), /Unknown Lumina/);
});

test('mastery: XP adds up to the threshold, then the Lumina is mastered for good', () => {
  const state = createGameState({ luminas: { bravoure: { xp: 80 } } });
  assert.equal(addMasteryXp(state, 'bravoure', 5), false);
  assert.deepEqual(state.luminas.bravoure, { xp: 85 });
  assert.equal(addMasteryXp(state, 'bravoure', 30), true); // threshold 88, extra XP dropped
  assert.deepEqual(state.luminas.bravoure, { mastered: true });
  assert.equal(addMasteryXp(state, 'bravoure', 30), false);
  assert.equal(isMastered(state, 'bravoure'), true);
  assert.equal(addMasteryXp(state, 'ardeur', 10), false); // not owned
});

test('capacity: rarity, species adjustment, level and special bonus, capped at 400', () => {
  const rng = createRng(1);
  assert.equal(levelCapacityBonus(3), 0);
  assert.equal(levelCapacityBonus(5), 0);
  assert.equal(levelCapacityBonus(30), 85);
  assert.equal(levelCapacityBonus(100), 323);
  const korrigan = createCreature('korrigan', 5, rng);
  assert.equal(luminaCapacity(korrigan), 20);
  korrigan.level = 30;
  assert.equal(luminaCapacity(korrigan), 105);
  korrigan.luminaBonus = 10;
  assert.equal(luminaCapacity(korrigan), 115);
  korrigan.luminaBonus = 90; // capped at specialBonus.max
  assert.equal(luminaCapacity(korrigan), 145);
  assert.equal(luminaCapacity(createCreature('korriroi', 36, rng)), 32 + levelCapacityBonus(36));
  const legendary = createCreature('mitreve', 100, rng);
  legendary.luminaBonus = 40;
  assert.equal(luminaCapacity(legendary), LUMINA_CONFIG.maxCapacity); // 40 + 323 + 40 = 403
});

test('equipment: an unmastered Lumina is carried by one creature at a time and can be moved', () => {
  const state = playerState();
  const [, galtza, tarasquin] = state.party;
  assert.equal(equipProblem(state, galtza, 'bravoure'), 'not_owned');
  giveLumina(state, 'bravoure');
  assert.equal(equipLumina(state, galtza, 'bravoure'), null);
  assert.equal(equipProblem(state, tarasquin, 'bravoure'), 'held_elsewhere');
  assert.equal(equipLumina(state, tarasquin, 'bravoure'), 'held_elsewhere');
  addMasteryXp(state, 'bravoure', 50);
  assert.equal(equipLumina(state, tarasquin, 'bravoure', { move: true }), null);
  assert.deepEqual(equippedLuminas(galtza), []);
  assert.deepEqual(equippedLuminas(tarasquin), ['bravoure']);
  assert.deepEqual(state.luminas.bravoure, { xp: 50 }); // moving keeps the mastery XP
});

test('equipment: a carrier in a box or at the daycare still holds the unmastered Lumina', () => {
  const state = playerState();
  const [, galtza, tarasquin] = state.party;
  giveLumina(state, 'ecorce');
  equipLumina(state, galtza, 'ecorce');
  state.storage.boxes[3].creatures.push(state.party.splice(1, 1)[0]);
  assert.equal(equipProblem(state, tarasquin, 'ecorce'), 'held_elsewhere');
  state.daycare = { creature: state.storage.boxes[3].creatures.pop(), levelAtDeposit: 30 };
  assert.equal(equipProblem(state, tarasquin, 'ecorce'), 'held_elsewhere');
  state.daycare = null; // the carrier left the player: the Lumina is free again
  assert.equal(equipProblem(state, tarasquin, 'ecorce'), null);
});

test('equipment: a mastered Lumina goes on several creatures, never twice on the same one', () => {
  const state = playerState();
  const [, galtza, tarasquin] = state.party;
  masterAll(state, ['bravoure']);
  assert.equal(equipLumina(state, galtza, 'bravoure'), null);
  assert.equal(equipLumina(state, tarasquin, 'bravoure'), null);
  assert.equal(equipLumina(state, galtza, 'bravoure'), 'duplicate');
  assert.deepEqual(equippedLuminas(galtza), ['bravoure']);
});

test('equipment: the capacity is a strict limit, removing a Lumina frees its points', () => {
  const state = playerState();
  const korrigan = state.party[0];
  masterAll(state, ['ardeur', 'bravoure', 'vigueur', 'lucidite', 'mire']);
  assert.equal(equipLumina(state, korrigan, 'ardeur'), 'over_capacity'); // 28 > 20
  assert.equal(equipLumina(state, korrigan, 'bravoure'), null); // 12
  assert.equal(equipLumina(state, korrigan, 'vigueur'), null); // 17
  assert.equal(equipLumina(state, korrigan, 'lucidite'), 'over_capacity'); // 22 > 20
  assert.equal(equipLumina(state, korrigan, 'mire'), null); // exactly 20
  assert.equal(luminaCost(korrigan), 20);
  assert.deepEqual(equipableLuminas(state, korrigan), []);
  assert.equal(unequipLumina(korrigan, 'bravoure'), true);
  assert.equal(luminaCost(korrigan), 8);
  assert.deepEqual(equipableLuminas(state, korrigan), ['bravoure', 'lucidite']);
  assert.equal(unequipLumina(korrigan, 'bravoure'), false);
});

test('equipable list: an unmastered Lumina held elsewhere only with includeHeld', () => {
  const state = playerState();
  const [, galtza, tarasquin] = state.party;
  giveLumina(state, 'visee');
  masterAll(state, ['ecorce']);
  equipLumina(state, galtza, 'visee');
  assert.deepEqual(equipableLuminas(state, tarasquin), ['ecorce']);
  assert.deepEqual(equipableLuminas(state, tarasquin, { includeHeld: true }), ['visee', 'ecorce']);
});

test('invalid configuration after an update: nothing is removed, the creature is flagged', () => {
  const state = playerState();
  const korrigan = state.party[0];
  masterAll(state, ['bravoure', 'ardeur']);
  korrigan.luminas = ['bravoure', 'ardeur', 'retiree_du_jeu']; // saved by an older version
  assert.equal(luminaCost(korrigan), 40); // unknown ids cost nothing
  assert.equal(configStatus(korrigan), 'over_capacity');
  assert.deepEqual(equippedLuminas(korrigan), ['bravoure', 'ardeur', 'retiree_du_jeu']);
  unequipLumina(korrigan, 'ardeur');
  assert.equal(configStatus(korrigan), 'valid');
  assert.deepEqual(equippedLuminas(korrigan), ['bravoure', 'retiree_du_jeu']);
});

test('creatures saved before version 4 read as carrying nothing', () => {
  const creature = createCreature('korrigan', 5, createRng(2));
  assert.equal(creature.luminas, undefined);
  assert.deepEqual(equippedLuminas(creature), []);
  assert.equal(luminaBonusOf(creature), 0);
  assert.equal(configStatus(creature), 'valid');
});

test('migration v3 → v4: an empty collection is added, nothing else changes', () => {
  const state = playerState();
  const { luminas, ...rest } = JSON.parse(serializeSave(state, { now: new Date('2026-12-04T10:00:00Z') }));
  const v3 = { ...rest, version: 3 };
  const migrated = migrateSave(v3);
  assert.equal(migrated.version, SAVE_VERSION);
  assert.deepEqual(migrated.luminas, {});
  const { luminas: added, version, ...others } = migrated;
  const { version: oldVersion, ...originals } = v3;
  assert.deepEqual(others, originals);
  const loaded = parseSave(JSON.stringify(v3)).state;
  assert.deepEqual(loaded.luminas, {});
  assert.deepEqual(loaded.party.map((creature) => creature.links), state.party.map((creature) => creature.links));
});

test('save v4: collection, equipment and special bonus survive a round trip', () => {
  const state = playerState();
  giveLumina(state, 'bravoure');
  addMasteryXp(state, 'bravoure', 20);
  masterAll(state, ['ecorce']);
  equipLumina(state, state.party[1], 'bravoure');
  equipLumina(state, state.party[1], 'ecorce');
  equipLumina(state, state.party[2], 'ecorce');
  state.party[2].luminaBonus = 10;
  const now = new Date('2026-12-04T10:00:00Z');
  const text = serializeSave(state, { now });
  const reloaded = parseSave(text).state;
  assert.deepEqual(reloaded.luminas, { bravoure: { xp: 20 }, ecorce: { mastered: true } });
  assert.deepEqual(equippedLuminas(reloaded.party[1]), ['bravoure', 'ecorce']);
  assert.deepEqual(equippedLuminas(reloaded.party[2]), ['ecorce']);
  assert.equal(reloaded.party[2].luminaBonus, 10);
  assert.equal(serializeSave(reloaded, { now }), text);
});
