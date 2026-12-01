// Links in battle (lot 3): team resolution, modifiers and their integration in the engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeMods, freshStages, partyAfterBattle } from '../src/battle/logic/battle-state.js';
import { recalculateStats } from '../src/battle/logic/creature.js';
import {
  computeDamage, criticalChance, effectiveStat, elementalLinkFactor, rollHit,
} from '../src/battle/logic/damage.js';
import {
  applyMaxHpBonus, linkModifiers, resolveTeamLinks,
} from '../src/battle/logic/links.js';
import { applyMajorStatus, endOfTurnSide } from '../src/battle/logic/status.js';
import { expForLevel } from '../src/data/formulas.js';
import { CREATURES_BY_ID } from '../src/data/creatures.js';
import { MOVES_BY_ID } from '../src/data/moves.js';
import {
  constantRng, enemy, makeBattle, makeCreature, move, player, scriptedRng, turn,
} from './helpers/battle.js';

/** Creature with the given links: [[id, level], …]. */
function linked(species, links, level = 30, moves = ['egratignure']) {
  const creature = makeCreature(species, level, moves);
  creature.links = links.map(([id, linkLevel]) => ({ id, level: linkLevel, xp: 0 }));
  return creature;
}

const ids = (party) => resolveTeamLinks(party).map((active) => active.join());

// ---- Team resolution -------------------------------------------------------------------------

test('activation: a link needs another member with the same link', () => {
  const a = linked('galtza', [['physical_power', 7], ['speed', 1]]);
  const b = linked('tarasquin', [['physical_power', 4]]);
  const c = linked('korrigan', [['regeneration', 3]]);
  assert.deepEqual(ids([a, b, c]), ['physical_power', 'physical_power', '']);
  assert.deepEqual(ids([a]), ['']);
});

test('activation: each holder gets its own level, extra partners add nothing', () => {
  const party = [
    linked('galtza', [['physical_power', 7]]),
    linked('tarasquin', [['physical_power', 4]]),
    linked('korrigan', [['physical_power', 10]]),
  ];
  const mods = resolveTeamLinks(party).map((active, index) => linkModifiers(party[index], active));
  assert.deepEqual(mods.map((entry) => entry.atk), [0.14, 0.09, 0.2]);
});

test('activation: position does not matter, a K.O. member counts, the storage does not', () => {
  const a = linked('galtza', [['evasion', 2]]);
  const b = linked('tarasquin', [['evasion', 2]]);
  const filler = linked('korrigan', []);
  assert.deepEqual(ids([a, filler, b]), ['evasion', '', 'evasion']);
  b.hp = 0;
  assert.deepEqual(ids([b, filler, a]), ['evasion', '', 'evasion']);
  // A creature stored in a box is not part of the party given to the resolution.
  assert.deepEqual(ids([a, filler]), ['', '']);
});

test('activation: unknown or disabled link ids have no effect', () => {
  const party = [linked('galtza', [['old_link', 5]]), linked('tarasquin', [['old_link', 5]])];
  assert.deepEqual(ids(party), ['', '']);
});

test('battle: links are resolved at the start for the player; opponents get none', () => {
  const state = makeBattle(
    [linked('galtza', [['physical_power', 10]]), linked('tarasquin', [['physical_power', 1]])],
    [makeCreature('korrigan', 30, ['egratignure'])],
  );
  assert.equal(activeMods(state, 0).atk, 0.2);
  assert.deepEqual(state.sides[1].links[0].active, []);
  assert.deepEqual(Object.keys(activeMods(state, 1)).sort(), ['affinity', 'resistance']);
});

// ---- Stats, critical, accuracy ---------------------------------------------------------------

test('stats: the bonus applies after the stages, inactive links change nothing', () => {
  const creature = makeCreature('galtza', 30, ['egratignure']);
  const stages = { ...freshStages(), atk: 2 };
  assert.equal(effectiveStat(creature, stages, 'atk', { atk: 0.2 }), Math.floor(creature.stats.atk * 2 * 1.2));
  assert.equal(effectiveStat(creature, stages, 'atk', {}), effectiveStat(creature, stages, 'atk'));
});

test('critical chance and accuracy are relative; the hit factor never goes below 0', () => {
  const tackle = MOVES_BY_ID.egratignure;
  assert.equal(criticalChance(tackle, false, { critChance: 0.2 }), (1 / 16) * 1.2);
  const stages = { acc: 0, eva: 0 };
  const hit = (attackerMods, defenderMods) => rollHit(tackle, stages, stages, scriptedRng([0.95]), attackerMods, defenderMods);
  assert.equal(hit(), true);
  assert.equal(hit({}, { evasion: 0.1 }), false);
  assert.equal(hit({ accuracy: 0.1 }, { evasion: 0.1 }), true);
  assert.equal(rollHit(tackle, stages, stages, scriptedRng([0]), {}, { evasion: 2 }), false);
  assert.equal(rollHit(MOVES_BY_ID.egratignure, stages, stages, scriptedRng([0.99]), {}, {}), true);
});

// ---- Elements ---------------------------------------------------------------------------------

const fighter = (species, mods = {}) => ({ creature: makeCreature(species, 30, ['egratignure']), stages: freshStages(), mods });
const damageOf = (moveId, attacker, defender) => computeDamage(MOVES_BY_ID[moveId], attacker, defender).damage;

test('resistance: reduces its own type only', () => {
  const resistsFire = { resistance: { feu: 0.2 } };
  const fire = damageOf('torche', fighter('poulpiquet'), fighter('tarasquin'));
  const resisted = damageOf('torche', fighter('poulpiquet'), fighter('tarasquin', resistsFire));
  assert.ok(Math.abs(resisted - fire * 0.8) <= 1, `${resisted} ≈ ${fire} × 0.8`);
  assert.equal(
    damageOf('nageoire', fighter('poulpiquet'), fighter('galtza', resistsFire)),
    damageOf('nageoire', fighter('poulpiquet'), fighter('galtza')),
  );
});

test('affinity: only a super effective move of its own type', () => {
  const fireAffinity = { affinity: { feu: 0.2 } };
  assert.ok(CREATURES_BY_ID.korrigan.types.includes('flore'));
  // Feu on Flore: super effective, boosted.
  assert.ok(damageOf('torche', fighter('galtza', fireAffinity), fighter('korrigan')) > damageOf('torche', fighter('galtza'), fighter('korrigan')));
  // Feu on Normal: neutral, unchanged.
  assert.equal(damageOf('torche', fighter('galtza', fireAffinity), fighter('poulpiquet')), damageOf('torche', fighter('galtza'), fighter('poulpiquet')));
  // Eau on Feu: super effective but another type, unchanged.
  assert.equal(damageOf('nageoire', fighter('tarasquin', fireAffinity), fighter('galtza')), damageOf('nageoire', fighter('tarasquin'), fighter('galtza')));
});

test('elemental factor: resistance and affinity add up once, never below 0', () => {
  assert.equal(elementalLinkFactor('feu', 2, { affinity: { feu: 0.1 } }, { resistance: { feu: 0.2 } }), 1 + 0.1 - 0.2);
  assert.equal(elementalLinkFactor('feu', 1, {}, { resistance: { feu: 3 } }), 0);
  assert.equal(elementalLinkFactor('feu', 2, undefined, undefined), 1);
});

// ---- Statuses and damage over time -------------------------------------------------------------

function battleWithPlayerMods(mods) {
  const state = makeBattle([makeCreature('poulpiquet', 30, ['egratignure'])], [makeCreature('poulpiquet', 30, ['egratignure'])]);
  state.sides[0].links[0].mods = { resistance: {}, affinity: {}, ...mods };
  return state;
}

test('status resistance: rolls only with the link and blocks the status on success', () => {
  const resisted = battleWithPlayerMods({ statusResistance: 0.2 });
  assert.equal(applyMajorStatus(resisted, 0, 'brl', scriptedRng([0.1]), []), false);
  assert.equal(player(resisted).status, null);
  const applied = battleWithPlayerMods({ statusResistance: 0.2 });
  assert.equal(applyMajorStatus(applied, 0, 'brl', scriptedRng([0.5]), []), true);

  const rng = scriptedRng([0.1, 0.7]);
  assert.equal(applyMajorStatus(battleWithPlayerMods({}), 0, 'brl', rng, []), true);
  assert.equal(rng.next(), 0.1, 'no RNG draw without the link');
});

function burnDamage(state, side) {
  const events = [];
  endOfTurnSide(state, side, events);
  return events.find((event) => event.type === 'status_damage').amount;
}

test('DOT: resistance of the bearer and damage of the source, direct damage links ignored', () => {
  const base = battleWithPlayerMods({ atk: 0.2, def: 0.2 });
  player(base).status = { id: 'brl' };
  const normal = burnDamage(base, 0);

  const resistant = battleWithPlayerMods({ dotResistance: 0.2 });
  player(resistant).status = { id: 'brl' };
  assert.equal(burnDamage(resistant, 0), Math.max(1, Math.floor(normal * 0.8)));

  const source = battleWithPlayerMods({ dotDamage: 0.2 });
  enemy(source).status = { id: 'brl', by: 0 };
  assert.equal(burnDamage(source, 1), Math.floor(normal * 1.2));
  enemy(source).status = { id: 'brl' };
  assert.equal(burnDamage(source, 1), normal, 'no recorded source, no bonus');
});

test('DOT: trap and leech use the recorded source too', () => {
  const damageBy = (source, kind) => {
    const state = battleWithPlayerMods({ dotDamage: 0.2 });
    if (kind === 'trap') state.sides[1].volatile.trap = source === undefined ? { turns: 3 } : { turns: 3, by: source };
    else {
      state.sides[1].volatile.leech = true;
      if (source !== undefined) state.sides[1].volatile.leechBy = source;
    }
    const events = [];
    endOfTurnSide(state, 1, events);
    return events.find((event) => event.type === 'damage').amount;
  };
  for (const kind of ['trap', 'leech']) {
    assert.equal(damageBy(0, kind), Math.floor(damageBy(undefined, kind) * 1.2), kind);
  }
});

test('DOT: the inflicting creature is recorded only when it has the DOT link', () => {
  const state = makeBattle(
    [linked('poulpiquet', [['dot_damage', 10]], 30, ['braise_lente']), linked('galtza', [['dot_damage', 1]])],
    [makeCreature('tarasquin', 30, ['egratignure'])],
  );
  const { state: after } = turn(state, move(0), move(0), constantRng(0.01));
  assert.deepEqual(enemy(after).status, { id: 'brl', by: 0 });

  const plain = makeBattle([makeCreature('poulpiquet', 30, ['braise_lente'])], [makeCreature('tarasquin', 30, ['egratignure'])]);
  assert.deepEqual(enemy(turn(plain, move(0), move(0), constantRng(0.01)).state).status, { id: 'brl' });
});

test('direct damage: DOT links do not change it', () => {
  assert.equal(
    damageOf('egratignure', fighter('poulpiquet', { dotDamage: 0.2 }), fighter('galtza', { dotResistance: 0.2 })),
    damageOf('egratignure', fighter('poulpiquet'), fighter('galtza')),
  );
});

// ---- Max HP -------------------------------------------------------------------------------------

test('max HP: added for the battle, removed afterwards; damage taken is kept', () => {
  const lead = linked('galtza', [['max_health', 10]]);
  const normalMax = lead.stats.hp;
  const state = makeBattle([lead, linked('tarasquin', [['max_health', 1]])], [makeCreature('poulpiquet', 5, ['egratignure'])]);
  const bonus = Math.floor(normalMax * 0.2);
  assert.equal(player(state).stats.hp, normalMax + bonus);
  assert.equal(player(state).hp, normalMax + bonus);
  assert.equal(lead.stats.hp, normalMax, 'the game state creature is untouched');

  player(state).hp -= 7;
  const [back, second] = partyAfterBattle(state);
  assert.deepEqual({ max: back.stats.hp, hp: back.hp }, { max: normalMax, hp: normalMax - 7 });
  assert.equal(second.stats.hp, state.sides[0].party[1].stats.hp - Math.floor(second.stats.hp * 0.05));
});

test('max HP: a living creature keeps 1 HP, a K.O. one stays at 0', () => {
  const state = makeBattle(
    [linked('galtza', [['max_health', 10]]), linked('tarasquin', [['max_health', 10]])],
    [makeCreature('poulpiquet', 5, ['egratignure'])],
  );
  state.sides[0].party[0].hp = 3;
  state.sides[0].party[1].hp = 0;
  const [alive, fainted] = partyAfterBattle(state);
  assert.equal(alive.hp, 1);
  assert.equal(fainted.hp, 0);
});

test('max HP: a level-up during the battle keeps the bonus on the new max', () => {
  const lead = linked('galtza', [['max_health', 10]], 20);
  lead.exp = expForLevel(CREATURES_BY_ID.galtza.growth, 21) - 1;
  const foe = makeCreature('poulpiquet', 20, ['egratignure']);
  foe.hp = 1;
  const state = makeBattle([lead, linked('tarasquin', [['max_health', 1]])], [foe]);
  const { state: after } = turn(state, move(0), move(0), constantRng(0.5));
  const levelled = player(after);
  assert.equal(levelled.level, 21);
  const normal = recalculateStats(structuredClone({ ...levelled, stats: null })).stats.hp;
  assert.equal(levelled.stats.hp, normal + Math.floor(normal * 0.2));
  assert.equal(partyAfterBattle(after)[0].stats.hp, normal);
});

test('max HP: applyMaxHpBonus without the link changes nothing', () => {
  const creature = makeCreature('galtza', 30, ['egratignure']);
  const before = structuredClone(creature);
  const entry = { mods: {}, maxHpBonus: 0 };
  applyMaxHpBonus(creature, entry);
  assert.deepEqual(creature, before);
});

// ---- Unchanged battles -------------------------------------------------------------------------

test('inactive links leave a battle strictly identical', () => {
  const play = (withLinks) => {
    const lead = withLinks ? linked('galtza', [['physical_power', 10], ['evasion', 10]], 30, ['torche']) : makeCreature('galtza', 30, ['torche']);
    let state = makeBattle([lead], [makeCreature('korrigan', 30, ['egratignure'])]);
    const all = [];
    for (let count = 0; count < 4 && !state.outcome; count += 1) {
      const result = turn(state, move(0), move(0), scriptedRng([0.3, 0.6, 0.1, 0.9, 0.4], 0.5));
      state = result.state;
      all.push(...result.events);
    }
    return all;
  };
  assert.deepEqual(play(true), play(false));
});

// ---- Lot 4: new mechanics --------------------------------------------------------------------

/** Player creature with the given link modifiers; the enemy only uses a failing heal. hpLoss: share of max HP lost. */
function duel(mods, { species = 'poulpiquet', moves = ['egratignure'], hpLoss = 0, foe = 'galtza' } = {}) {
  const state = makeBattle([makeCreature(species, 30, moves)], [makeCreature(foe, 30, ['pansement'])]);
  state.sides[0].links[0].mods = { resistance: {}, affinity: {}, ...mods };
  player(state).hp -= Math.floor(player(state).stats.hp * hpLoss);
  return state;
}

const heals = (events, source) => events.filter((event) => event.type === 'heal' && event.source === source);
const moveDamage = (events) => events.find((event) => event.type === 'damage' && event.source === 'move').amount;

test('critical damage: the ×1.5 multiplier grows with the link', () => {
  const crit = (mods) => computeDamage(MOVES_BY_ID.torche, fighter('galtza', mods), fighter('poulpiquet'), { critical: true }).damage;
  const ratio = crit({ critDamage: 0.2 }) / crit({});
  assert.ok(Math.abs(ratio - 1.2) < 0.05, String(ratio));
  assert.equal(computeDamage(MOVES_BY_ID.torche, fighter('galtza', { critDamage: 0.2 }), fighter('poulpiquet')).damage, damageOf('torche', fighter('galtza'), fighter('poulpiquet')));
});

test('healing received: moves and items in battle, not revival', () => {
  const healed = duel({ healing: 0.2 }, { moves: ['pansement'], hpLoss: 0.6 });
  const max = player(healed).stats.hp;
  const { events } = turn(healed, move(0), move(0));
  assert.equal(heals(events, 'move')[0].amount, Math.min(Math.floor(max * 0.6), Math.floor(Math.floor(max / 2) * 1.2)));

  const potion = duel({ healing: 0.2 }, { hpLoss: 0.5 });
  const result = turn(potion, { type: 'item', itemId: 'potion', target: 0 });
  assert.equal(heals(result.events, 'item')[0].amount, 24);
  assert.equal(heals(turn(duel({}, { hpLoss: 0.5 }), { type: 'item', itemId: 'potion', target: 0 }).events, 'item')[0].amount, 20);
});

test('regeneration: every second turn, after damage over time, boosted by healing received', () => {
  const state = duel({ regeneration: 0.1, healing: 0.2 }, { hpLoss: 0.5 });
  player(state).status = { id: 'brl' };
  const max = player(state).stats.hp;
  const first = turn(state, move(0), move(0));
  assert.equal(heals(first.events, 'regeneration').length, 0, 'turn 1: no regeneration');
  const { events } = turn(first.state, move(0), move(0));
  const regen = heals(events, 'regeneration');
  assert.equal(regen.length, 1);
  assert.equal(regen[0].amount, Math.floor(Math.floor(max * 0.1) * 1.2));
  assert.ok(events.indexOf(regen[0]) > events.findIndex((event) => event.type === 'status_damage'));

  const full = duel({ regeneration: 0.1 });
  full.turn = 1;
  assert.equal(heals(turn(full, move(0), move(0)).events, 'regeneration').length, 0, 'full HP');
  const dying = duel({ regeneration: 0.2 }, { hpLoss: 0 });
  dying.turn = 1;
  player(dying).hp = 1;
  player(dying).status = { id: 'brl' };
  assert.equal(heals(turn(dying, move(0), move(0)).events, 'regeneration').length, 0, 'fainted by the burn');
});

test('life steal: direct damage only, added to a draining move, never on recoil or DOT', () => {
  const plain = turn(duel({ lifeSteal: 0.2 }, { hpLoss: 0.5 }), move(0), move(0)).events;
  assert.equal(heals(plain, 'life_steal')[0].amount, Math.max(1, Math.floor(moveDamage(plain) * 0.2)));

  const drain = turn(duel({ lifeSteal: 0.2 }, { species: 'korrigan', moves: ['seve_volee'], hpLoss: 0.6, foe: 'poulpiquet' }), move(0), move(0)).events;
  assert.equal(heals(drain, 'life_steal').length, 0);
  assert.equal(heals(drain, 'drain')[0].amount, Math.floor(moveDamage(drain) * 0.7));

  const recoil = turn(duel({ lifeSteal: 0.2 }, { species: 'galtza', moves: ['ruee_brasier'], hpLoss: 0.5, foe: 'poulpiquet' }), move(0), move(0)).events;
  assert.ok(recoil.some((event) => event.source === 'recoil'));
  assert.equal(heals(recoil, 'life_steal')[0].amount, Math.max(1, Math.floor(moveDamage(recoil) * 0.2)));

  const boom = turn(duel({ lifeSteal: 0.2 }, { moves: ['implosion'] }), move(0), move(0)).events;
  assert.equal(heals(boom, 'life_steal').length, 0, 'the user fainted');

  const dot = duel({ lifeSteal: 0.2 }, { moves: ['pansement'] });
  enemy(dot).status = { id: 'brl' };
  assert.equal(heals(turn(dot, move(0), move(0)).events, 'life_steal').length, 0);
});

test('PP recovery: chance to keep the PP, never below 0, no roll without the link', () => {
  const pp = (state) => player(state).moves[0].pp;
  const saved = duel({ ppRecovery: 0.15 });
  player(saved).moves[0].pp = 1;
  assert.equal(pp(turn(saved, move(0), move(0), constantRng(0.1)).state), 1);
  const spent = duel({ ppRecovery: 0.15 });
  player(spent).moves[0].pp = 1;
  assert.equal(pp(turn(spent, move(0), move(0), constantRng(0.5)).state), 0);
  const plain = duel({});
  player(plain).moves[0].pp = 1;
  assert.equal(pp(turn(plain, move(0), move(0), constantRng(0.1)).state), 0);
});
