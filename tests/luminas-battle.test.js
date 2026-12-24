// Lot 3 of docs/design/LUMINAS.md: Lumina modifiers in battle, caps, sum with the links, triggers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeMods, partyAfterBattle } from '../src/battle/logic/battle-state.js';
import { createBattle, resolveTurn } from '../src/battle/logic/engine.js';
import {
  FULL_COLLECTION, appliedLuminas, autoLoadout, luminaCapacity, luminaCost, luminaModifiers, mergeModifiers,
} from '../src/battle/logic/luminas.js';
import { LUMINA_CAPS, LUMINA_CONFIG } from '../src/data/luminas.js';
import { applyMajorStatus } from '../src/battle/logic/status.js';
import { createRng } from '../src/engine/rng.js';
import {
  constantRng, makeCreature, move, player, scriptedRng,
} from './helpers/battle.js';

/** Creature level 30 (105 points for a common species) carrying `ids`. */
function carrying(species, ids, { level = 30, moves = ['egratignure'] } = {}) {
  const creature = makeCreature(species, level, moves);
  creature.luminas = ids;
  return creature;
}

const mastered = (ids) => Object.fromEntries(ids.map((id) => [id, { mastered: true }]));

/** Wild battle; the collection holds every id given, mastered. */
function battle(playerParty, ids, { enemy = makeCreature('poulpiquet', 30, ['egratignure']) } = {}) {
  return createBattle({ kind: 'wild', playerParty, enemyParty: [enemy], luminas: mastered(ids) });
}

const triggers = (state, index = 0) => state.sides[0].luminas[index].triggers;

// ---- Modifiers --------------------------------------------------------------------------------

test('modifiers: Luminas add up, each key capped, element caps type by type', () => {
  const mods = luminaModifiers(['vigueur', 'bravoure', 'ardeur', 'garde_feu', 'garde_eau', 'rosee', 'seve_douce', 'source']);
  assert.equal(mods.atk, 0.15); // 0.03 + 0.06 + 0.12 = 0.21, capped
  assert.deepEqual(mods.resistance, { feu: 0.08, eau: 0.08 });
  assert.equal(mods.regeneration, 0.03); // 0.01 + 0.02 + 0.03 = 0.06, capped
  assert.equal(luminaModifiers(['vigueur', 'bravoure']).atk, 0.09);
  assert.deepEqual(luminaModifiers([]), { resistance: {}, affinity: {} });
});

test('modifiers: links and Luminas add up, the Lumina cap leaves the links whole', () => {
  const links = { atk: 0.2, resistance: { feu: 0.1 }, affinity: {} };
  const merged = mergeModifiers(links, luminaModifiers(['bravoure', 'ardeur', 'garde_feu']));
  assert.equal(merged.atk, 0.35); // link 20 % + Luminas capped at 15 %
  assert.deepEqual(merged.resistance, { feu: 0.18 });
  assert.equal(links.atk, 0.2); // inputs untouched
  assert.deepEqual(links.resistance, { feu: 0.1 });
});

test('applied Luminas: only owned, known, within capacity; none without a collection', () => {
  const creature = carrying('galtza', ['bravoure', 'ecorce', 'retiree_du_jeu']);
  assert.deepEqual(appliedLuminas(creature, mastered(['bravoure', 'ecorce'])), ['bravoure', 'ecorce']);
  assert.deepEqual(appliedLuminas(creature, mastered(['ecorce'])), ['ecorce']);
  assert.deepEqual(appliedLuminas(creature, { bravoure: { xp: 10 } }), ['bravoure']); // unmastered acts too (B1)
  assert.deepEqual(appliedLuminas(creature, null), []);
  const overCapacity = carrying('korrigan', ['ardeur', 'mire'], { level: 5 }); // 31 points for 20
  assert.deepEqual(appliedLuminas(overCapacity, mastered(['ardeur', 'mire'])), []);
});

// ---- Battle state -----------------------------------------------------------------------------

test('battle: Luminas act only with the collection, never for a wild creature', () => {
  const state = battle([carrying('galtza', ['bravoure', 'garde_feu'])], ['bravoure', 'garde_feu']);
  assert.equal(activeMods(state, 0).atk, 0.06);
  assert.deepEqual(activeMods(state, 0).resistance, { feu: 0.08 });
  assert.deepEqual(state.sides[0].luminas[0].applied, ['bravoure', 'garde_feu']);
  assert.deepEqual(state.sides[1].luminas[0].applied, []);
  assert.equal(activeMods(state, 1).atk, undefined);

  const withoutCollection = createBattle({ kind: 'wild', playerParty: [carrying('galtza', ['bravoure'])], enemyParty: [makeCreature('poulpiquet', 30, ['egratignure'])] });
  assert.equal(activeMods(withoutCollection, 0).atk, undefined);
});

test('battle: a Lumina adds up with an active link of the same stat', () => {
  const linked = (species, ids) => {
    const creature = carrying(species, ids);
    creature.links = [{ id: 'physical_power', level: 10, xp: 0 }];
    return creature;
  };
  const state = battle([linked('galtza', ['bravoure']), linked('tarasquin', [])], ['bravoure']);
  assert.equal(activeMods(state, 0).atk, 0.26); // link 20 % + Lumina 6 %
  assert.equal(state.sides[0].links[1].mods.atk, 0.2);
});

test('battle: the max HP bonus is applied once, then removed after the battle', () => {
  const creature = carrying('galtza', ['solidite']);
  const normalMax = creature.stats.hp;
  const state = battle([creature], ['solidite']);
  const bonus = Math.floor(normalMax * 0.06);
  assert.equal(player(state).stats.hp, normalMax + bonus);
  assert.equal(player(state).hp, normalMax + bonus);
  const [after] = partyAfterBattle(state);
  assert.equal(after.stats.hp, normalMax);
  assert.equal(after.hp, normalMax);
  assert.equal(creature.stats.hp, normalMax); // the game state copy is never touched
});

test('battle: an over-capacity creature fights with no Lumina, its links still act', () => {
  const creature = carrying('korrigan', ['ardeur', 'mire'], { level: 5 });
  const state = battle([creature], ['ardeur', 'mire']);
  assert.deepEqual(state.sides[0].luminas[0].applied, []);
  assert.equal(activeMods(state, 0).atk, undefined);
});

// ---- Trainer Luminas (lot 7) ------------------------------------------------------------------

/** Trainer battle against one level 40 Galtza; `trainer` completes { id, class }. */
function trainerBattle(trainer) {
  const enemyParty = [makeCreature('galtza', 40, ['egratignure'])];
  const state = createBattle({
    kind: 'trainer',
    playerParty: [makeCreature('tarasquin', 40, ['egratignure'])],
    enemyParty,
    trainer: { id: 'test', class: 'dresseur', name: 'Test', moneyBase: 0, ...trainer },
  });
  return { state, enemyParty };
}

test('trainers: elite and boss trainers fill a share of the capacity, others carry nothing', () => {
  const { state, enemyParty } = trainerBattle({ tier: 'elite' });
  const foe = state.sides[1].party[0];
  const { applied } = state.sides[1].luminas[0];
  assert.ok(applied.length > 0);
  assert.ok(luminaCost(foe) <= Math.floor(luminaCapacity(foe) * LUMINA_CONFIG.trainerLoadout.elite));
  assert.ok(activeMods(state, 1).maxHp > 0);
  assert.equal(enemyParty[0].luminas, undefined); // the trainer data is never touched

  assert.deepEqual(trainerBattle({}).state.sides[1].luminas[0].applied, []); // tier normal
  assert.deepEqual(trainerBattle({ tier: 'boss', luminaShare: 0 }).state.sides[1].luminas[0].applied, []);
  assert.deepEqual(state.sides[0].luminas[0].applied, []); // the player still needs a collection
});

test('auto loadout: best attack stat first, within the budget and the caps', () => {
  const creature = makeCreature('galtza', 60, ['egratignure']);
  const offense = creature.stats.atk >= creature.stats.spa ? 'atk' : 'spa';
  const ids = autoLoadout(creature, FULL_COLLECTION);
  const mods = luminaModifiers(ids);
  assert.equal(mods[offense], LUMINA_CAPS[offense]);
  assert.equal(mods[offense === 'atk' ? 'spa' : 'atk'], undefined);
  assert.deepEqual(mods.resistance, {});
  creature.luminas = ids;
  assert.ok(luminaCost(creature) <= luminaCapacity(creature));
  assert.deepEqual(autoLoadout(creature, FULL_COLLECTION, 0), []);
  assert.deepEqual(autoLoadout(creature, {}), []);
});

test('reproducibility: without equipped Luminas, the same seed gives the same battle', () => {
  const play = (luminas) => {
    let state = createBattle({
      kind: 'wild',
      playerParty: [makeCreature('galtza', 20, ['egratignure'])],
      enemyParty: [makeCreature('poulpiquet', 20, ['egratignure'])],
      luminas,
    });
    const rng = createRng(11);
    const log = [];
    while (!state.outcome && log.length < 30) {
      const result = resolveTurn(state, move(0), move(0), rng);
      state = result.state;
      log.push(result.events);
    }
    return log;
  };
  assert.deepEqual(play(mastered(['bravoure', 'econome'])), play(undefined));
});

// ---- Triggers -----------------------------------------------------------------------------------

test('triggers: PP saved and critical hits are counted for the matching Luminas only', () => {
  const ids = ['econome', 'lynx', 'coup_net', 'bravoure'];
  const state = battle([carrying('galtza', ids)], ids);
  // 0.01: PP saved (< 0.08), critical hit (< 1/8), every hit lands.
  const { state: next } = resolveTurn(state, move(0), move(0), constantRng(0.01));
  assert.equal(player(next).moves[0].pp, player(state).moves[0].pp);
  assert.deepEqual(triggers(next), { econome: 1, lynx: 1, coup_net: 1 });
});

test('triggers: nothing is counted without the effect happening', () => {
  const ids = ['econome', 'lynx'];
  const state = battle([carrying('galtza', ids)], ids);
  const { state: next } = resolveTurn(state, move(0), move(0), constantRng(0.99));
  assert.deepEqual(triggers(next), {});
});

test('triggers: status resisted, regeneration, life steal and boosted healing', () => {
  const resisting = battle([carrying('galtza', ['sang_froid'])], ['sang_froid']);
  assert.equal(applyMajorStatus(resisting, 0, 'psn', scriptedRng([0.1]), []), false);
  assert.deepEqual(triggers(resisting), { sang_froid: 1 });

  const ids = ['seve_douce', 'avidite', 'bienfait'];
  const hurt = carrying('galtza', ids);
  hurt.hp = hurt.stats.hp - 5; // below max, enough to survive two turns
  let state = battle([hurt], ids);
  state = resolveTurn(state, move(0), move(0), constantRng(0.99)).state; // turn 1: life steal
  state = resolveTurn(state, move(0), move(0), constantRng(0.99)).state; // turn 2: + regeneration
  const counted = triggers(state);
  assert.ok(counted.avidite >= 1);
  assert.equal(counted.seve_douce, 1);
  assert.equal(counted.bienfait, counted.avidite + counted.seve_douce); // every heal was boosted
});

test('triggers: a potion boosted by a healing Lumina counts for the target', () => {
  const hurt = carrying('galtza', ['bienfait']);
  hurt.hp = 10;
  const state = battle([hurt], ['bienfait'], { enemy: makeCreature('poulpiquet', 5, ['egratignure']) });
  const { state: next, events } = resolveTurn(state, { type: 'item', itemId: 'potion', target: 0 }, move(0), constantRng(0.99));
  assert.ok(events.some((event) => event.type === 'item_used'));
  assert.deepEqual(triggers(next), { bienfait: 1 });
});

// ---- Effects of the Luminas only: status_power, low_hp_foe, low_hp_self ----------------------

test('status_power : la chance d’effet secondaire est multipliée, un tirage à 14 brûle avec Ascendant', () => {
  // escarbille: burn 10 %. Every roll returns 0.14: hit, no critical, effect roll 14 (< 15 only with +50 %).
  const foe = () => makeCreature('poulpiquet', 30, ['egratignure']);
  const without = battle([carrying('galtza', [], { moves: ['escarbille'] })], [], { enemy: foe() });
  assert.equal(resolveTurn(without, move(0), move(0), constantRng(0.14)).state.sides[1].party[0].status, null);
  const withLumina = battle([carrying('galtza', ['ascendant'], { moves: ['escarbille'] })], ['ascendant'], { enemy: foe() });
  const { state } = resolveTurn(withLumina, move(0), move(0), constantRng(0.14));
  assert.equal(state.sides[1].party[0].status?.id, 'brl');
  assert.equal(triggers(state).ascendant, 1);
});

test('low_hp_foe : dégâts accrus seulement contre un adversaire sous la moitié de ses PV', async () => {
  const { computeDamage } = await import('../src/battle/logic/damage.js');
  const { MOVES_BY_ID } = await import('../src/data/moves.js');
  const tackle = MOVES_BY_ID.egratignure;
  const stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 };
  const attacker = { creature: makeCreature('galtza', 40, ['egratignure']), stages, mods: { lowHpFoe: 0.2 } };
  const target = makeCreature('poulpiquet', 40, ['egratignure']);
  const full = computeDamage(tackle, attacker, { creature: target, stages });
  target.hp = Math.floor(target.stats.hp / 2) - 1;
  const weak = computeDamage(tackle, attacker, { creature: target, stages });
  assert.equal(full.lowHpFoe, false);
  assert.equal(weak.lowHpFoe, true);
  assert.ok(weak.damage > full.damage);
});

test('low_hp_self : Attaque accrue seulement sous un tiers de ses propres PV', async () => {
  const { computeDamage } = await import('../src/battle/logic/damage.js');
  const { MOVES_BY_ID } = await import('../src/data/moves.js');
  const tackle = MOVES_BY_ID.egratignure;
  const stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 };
  const creature = makeCreature('galtza', 40, ['egratignure']);
  const target = { creature: makeCreature('poulpiquet', 40, ['egratignure']), stages };
  const healthy = computeDamage(tackle, { creature, stages, mods: { lowHpSelf: 0.25 } }, target);
  creature.hp = Math.floor(creature.stats.hp / 3) - 1;
  const cornered = computeDamage(tackle, { creature, stages, mods: { lowHpSelf: 0.25 } }, target);
  const noLumina = computeDamage(tackle, { creature, stages }, target);
  assert.equal(healthy.lowHpSelf, false);
  assert.equal(cornered.lowHpSelf, true);
  assert.ok(cornered.damage > noLumina.damage);
});

test('nouveaux effets : plafonds 50 %, 20 % et 25 %', () => {
  const mods = luminaModifiers(['malice', 'emprise', 'ascendant', 'traque', 'curee', 'hallali', 'sursaut', 'hargne', 'baroud']);
  assert.equal(mods.statusPower, LUMINA_CAPS.statusPower);
  assert.equal(mods.lowHpFoe, LUMINA_CAPS.lowHpFoe);
  assert.equal(mods.lowHpSelf, LUMINA_CAPS.lowHpSelf);
});
