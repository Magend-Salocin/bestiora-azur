import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREATURES, CREATURES_BY_ID } from '../src/data/creatures.js';
import { TYPE_IDS } from '../src/data/types.js';
import {
  LUMINAS, LUMINAS_BY_ID, LUMINA_CONFIG, LUMINA_EFFECTS, RARITIES, masteryThreshold, speciesCapacity,
} from '../src/data/luminas.js';
import { loadGameData } from '../tools/validators/game-data.js';
import { checkLuminas } from '../tools/validators/luminas.js';
import { checkTexts } from '../tools/validators/texts.js';

// ---- Lot 1: catalogue, parameters, rarity -------------------------------------------------------

test('catalogue: 50 general Luminas and a Garde and a Ferveur per type', () => {
  assert.equal(LUMINAS.length, 50 + 2 * TYPE_IDS.length);
  assert.equal(new Set(LUMINAS.map((definition) => definition.id)).size, LUMINAS.length);
  for (const type of TYPE_IDS) {
    assert.equal(LUMINAS_BY_ID[`garde_${type}`].effect, 'element_resistance');
    assert.equal(LUMINAS_BY_ID[`ferveur_${type}`].effect, 'element_affinity');
  }
});

test('catalogue: every link effect is used, costs within 2-50, fixed values', () => {
  for (const effect of Object.keys(LUMINA_EFFECTS)) {
    assert.ok(LUMINAS.some((definition) => definition.effect === effect), effect);
  }
  for (const definition of LUMINAS) {
    assert.ok(definition.cost >= LUMINA_CONFIG.cost.min && definition.cost <= LUMINA_CONFIG.cost.max, definition.id);
    assert.ok(definition.value > 0, definition.id);
    assert.equal(definition.enabled, true);
  }
  // The whole catalogue costs more than twice the max capacity: the player has to choose.
  const total = LUMINAS.reduce((sum, definition) => sum + definition.cost, 0);
  assert.ok(total >= 2 * LUMINA_CONFIG.maxCapacity, `total ${total}`);
});

test('catalogue: only discrete effects earn the trigger bonus', () => {
  assert.equal(LUMINAS_BY_ID.bravoure.trigger, false);
  assert.equal(LUMINAS_BY_ID.garde_feu.trigger, false);
  assert.equal(LUMINAS_BY_ID.seve_douce.trigger, true);
  assert.equal(LUMINAS_BY_ID.econome.trigger, true);
});

test('mastery threshold: base + perCost × cost', () => {
  assert.equal(masteryThreshold('bravoure'), 40 + 4 * 12);
  assert.equal(masteryThreshold('rouille'), 48);
  assert.equal(masteryThreshold('unknown'), null);
});

test('rarity: every species has one, prefilled from catchRate', () => {
  for (const creature of CREATURES) assert.ok(RARITIES[creature.rarity], creature.id);
  assert.equal(CREATURES_BY_ID.korrigan.rarity, 'commune');
  assert.equal(CREATURES_BY_ID.korrigard.rarity, 'peu_commune');
  assert.equal(CREATURES_BY_ID.korriroi.rarity, 'tres_rare');
  assert.equal(CREATURES_BY_ID.mitreve.rarity, 'legendaire');
  // Exception: servan (catchRate 45) evolves into servarmure (120), kept at the same rarity.
  assert.equal(CREATURES_BY_ID.servarmure.rarity, 'tres_rare');
});

test('species capacity: rarity base + species adjustment', () => {
  assert.equal(speciesCapacity(CREATURES_BY_ID.korrigan), 20);
  assert.equal(speciesCapacity(CREATURES_BY_ID.mitreve), 40);
  assert.equal(speciesCapacity({ rarity: 'rare', luminaAdjust: -2 }), 26);
});

test('validation: real data passes, broken data is reported', () => {
  const data = loadGameData();
  assert.deepEqual(checkLuminas(data), []);
  assert.deepEqual(checkTexts(data).filter((error) => error.startsWith('lumina') || error.startsWith('rareté')), []);

  const korrigard = { ...CREATURES_BY_ID.korrigard, rarity: 'peu_commune', luminaAdjust: -5 };
  const broken = {
    ...data,
    luminas: [
      ...data.luminas.filter((definition) => definition.id !== 'ferveur_feu'),
      { ...data.luminas[0], id: 'trop_cher', name: 'Trop Cher', shortName: 'TropCher', cost: 60 },
      { ...data.luminas[0], id: 'doublon', name: 'Vigueur', shortName: 'Doublon' },
    ],
    creatures: data.creatures.map((creature) => (creature.id === 'korrigard' ? korrigard : creature)),
  };
  const errors = checkLuminas(broken);
  assert.ok(errors.some((error) => error.includes('element_affinity manquant pour le type feu')));
  assert.ok(errors.some((error) => error.includes('trop_cher : coût 60')));
  assert.ok(errors.some((error) => error.includes('doublon : nom « Vigueur »')));
  assert.ok(errors.some((error) => error.includes('korrigard : luminaAdjust')));
  assert.ok(errors.some((error) => error.includes('korrigard : capacité de Lumina inférieure à celle de korrigan')));

  const unknownRarity = { ...data, creatures: [{ ...data.creatures[0], rarity: 'mythique' }] };
  assert.ok(checkLuminas(unknownRarity).some((error) => error.includes('rareté inconnue')));

  const longName = { ...data, luminas: [{ ...data.luminas[0], shortName: 'Nom trop long' }] };
  assert.ok(checkTexts(longName).some((error) => error.includes('lumina vigueur (nom court)')));
});
