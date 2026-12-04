// Lot 4 of docs/design/LUMINAS.md: battle tiers, mastery XP after a battle, mastery.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LUMINA_CONFIG } from '../src/data/luminas.js';
import { TRAINERS } from '../src/data/trainers.js';
import { createBattle, resolveTurn } from '../src/battle/logic/engine.js';
import {
  applyBattleMastery, battleMasteryGains, battleTier, masteryXp, unequipLumina,
} from '../src/battle/logic/luminas.js';
import { createGameState } from '../src/state/game-state.js';
import { constantRng, makeCreature, move } from './helpers/battle.js';

function carrying(species, ids, level = 30) {
  const creature = makeCreature(species, level, ['egratignure']);
  creature.luminas = ids;
  return creature;
}

/** Battle against one foe; `collection` is the player's state.luminas. */
function battle(playerParty, collection, { foeLevel = 30, kind = 'wild', trainer = null, legendary = false } = {}) {
  return createBattle({ kind, trainer, legendary, playerParty, enemyParty: [makeCreature('poulpiquet', foeLevel, ['egratignure'])], luminas: collection });
}

const ended = (state, outcome) => ({ ...state, outcome });

// ---- Tiers ----------------------------------------------------------------------------------------

test('tiers: wild, legendary and each kind of trainer (decision B5)', () => {
  const trainer = (cls, extra = {}) => battleTier({ kind: 'trainer', trainer: { class: cls, ...extra } });
  assert.equal(battleTier({ kind: 'wild' }), 'facile');
  assert.equal(battleTier({ kind: 'wild', legendary: true }), 'boss');
  assert.equal(trainer('gamin'), 'normal');
  assert.equal(trainer('sbire_opale'), 'difficile');
  assert.equal(trainer('lieutenant_opale'), 'difficile');
  assert.equal(trainer('rival'), 'difficile');
  assert.equal(trainer('champion'), 'elite');
  assert.equal(trainer('gardienne'), 'boss');
  assert.equal(trainer('fondateur_opale'), 'boss');
  assert.equal(trainer('gamin', { tier: 'elite' }), 'elite'); // per-trainer exception
});

test('tiers: every trainer of the game gets a known tier', () => {
  for (const trainer of TRAINERS) {
    assert.ok(LUMINA_CONFIG.battleXp[battleTier({ kind: 'trainer', trainer })], trainer.id);
  }
  const state = battle([carrying('galtza', [])], {}, { kind: 'trainer', trainer: { id: 'x', class: 'champion' } });
  assert.equal(state.tier, 'elite');
});

// ---- XP of one battle -------------------------------------------------------------------------------

test('mastery XP: base XP of the tier, plus a capped trigger bonus', () => {
  assert.deepEqual(['facile', 'normal', 'difficile', 'elite', 'boss'].map((tier) => masteryXp(tier, 0, 30, 30)), [5, 10, 15, 20, 30]);
  assert.equal(masteryXp('normal', 1, 30, 30), 12);
  assert.equal(masteryXp('normal', 3, 30, 30), 16);
  assert.equal(masteryXp('normal', 10, 30, 30), 16); // bonus capped at 6, the base stays
});

test('mastery XP: none when the foes are more than 5 levels below the carrier', () => {
  assert.equal(masteryXp('boss', 2, 30, 25), 34);
  assert.equal(masteryXp('boss', 2, 30, 24), 0);
});

test('gains: only the Luminas acting on participants of a won battle', () => {
  const collection = { bravoure: { xp: 0 }, ecorce: { xp: 0 }, visee: { xp: 0 } };
  const state = battle([carrying('galtza', ['bravoure']), carrying('tarasquin', ['ecorce']), carrying('korrigan', [])], collection);
  // galtza fought; tarasquin stayed on the bench; visee is owned but carried by nobody.
  assert.deepEqual(battleMasteryGains(ended(state, 'win')), [{ id: 'bravoure', amount: 5, index: 0 }]);
  assert.deepEqual(battleMasteryGains(ended(state, 'caught')), [{ id: 'bravoure', amount: 5, index: 0 }]);
  assert.deepEqual(battleMasteryGains(ended(state, 'fled')), []);
  assert.deepEqual(battleMasteryGains(ended(state, 'lose')), []);
  assert.deepEqual(battleMasteryGains(state), []); // not over
});

test('gains: the trigger bonus is added to the base, never replaces it', () => {
  const collection = { econome: { xp: 0 }, bravoure: { xp: 0 } };
  const state = battle([carrying('galtza', ['econome', 'bravoure'])], collection, { kind: 'trainer', trainer: { id: 'x', class: 'gamin' } });
  state.sides[0].luminas[0].triggers.econome = 2;
  assert.deepEqual(battleMasteryGains(ended(state, 'win')), [
    { id: 'econome', amount: 14, index: 0 },
    { id: 'bravoure', amount: 10, index: 0 },
  ]);
});

test('gains: an over-capacity creature earns nothing (decision B6)', () => {
  const creature = carrying('korrigan', ['ardeur', 'mire'], 5); // 31 points for 20
  const state = battle([creature], { ardeur: { xp: 0 }, mire: { xp: 0 } }, { foeLevel: 5 });
  assert.deepEqual(battleMasteryGains(ended(state, 'win')), []);
});

// ---- Mastery --------------------------------------------------------------------------------------

test('mastery: XP is added to the collection, reaching 100 % masters the Lumina for good', () => {
  const game = createGameState({ luminas: { bravoure: { xp: 80 }, ecorce: { mastered: true } } });
  const state = battle([carrying('galtza', ['bravoure', 'ecorce'])], game.luminas);
  assert.deepEqual(applyBattleMastery(game, ended(state, 'win')), []);
  assert.deepEqual(game.luminas, { bravoure: { xp: 85 }, ecorce: { mastered: true } }); // mastered: no XP
  assert.deepEqual(applyBattleMastery(game, ended(state, 'win')), ['bravoure']); // 90 ≥ 88
  assert.deepEqual(game.luminas.bravoure, { mastered: true });
  assert.deepEqual(applyBattleMastery(game, ended(state, 'win')), []);
});

test('mastery: removing an unmastered Lumina keeps its progress', () => {
  const creature = carrying('galtza', ['bravoure']);
  const game = createGameState({ party: [creature], luminas: { bravoure: { xp: 0 } } });
  applyBattleMastery(game, ended(battle([creature], game.luminas), 'win'));
  unequipLumina(creature, 'bravoure');
  assert.deepEqual(game.luminas.bravoure, { xp: 5 });
  applyBattleMastery(game, ended(battle([creature], game.luminas), 'win'));
  assert.deepEqual(game.luminas.bravoure, { xp: 5 }); // not equipped: no XP
});

test('mastery: a real won battle gives the XP of its tier', () => {
  const game = createGameState({ luminas: { bravoure: { xp: 0 } } });
  let state = battle([carrying('galtza', ['bravoure'], 40)], game.luminas, { foeLevel: 36 });
  while (!state.outcome) state = resolveTurn(state, move(0), move(0), constantRng(0.99)).state;
  assert.equal(state.outcome, 'win');
  applyBattleMastery(game, state);
  assert.deepEqual(game.luminas.bravoure, { xp: LUMINA_CONFIG.battleXp.facile });
});
