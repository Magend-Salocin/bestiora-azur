// Link progression (lot 5): XP curve, battle XP, XP items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partyAfterBattle } from '../src/battle/logic/battle-state.js';
import { addLinkXp, battleLinkXp } from '../src/battle/logic/links.js';
import { expForLevel } from '../src/data/formulas.js';
import { CREATURES_BY_ID } from '../src/data/creatures.js';
import { ITEMS_BY_ID } from '../src/data/items.js';
import { LINK_CONFIG } from '../src/data/links.js';
import { fieldItemProblem, fieldItemTarget, useItemOnCreature } from '../src/state/field-items.js';
import { addItem, createGameState, itemCount } from '../src/state/game-state.js';
import {
  eventsOf, makeBattle, makeCreature, move, player, turn,
} from './helpers/battle.js';

function linked(species, links, level = 20, moves = ['egratignure']) {
  const creature = makeCreature(species, level, moves);
  creature.links = links.map(([id, linkLevel, xp = 0]) => ({ id, level: linkLevel, xp }));
  return creature;
}

const linkOf = (creature, id) => creature.links.find((entry) => entry.id === id);

// ---- XP curve ---------------------------------------------------------------------------------

test('addLinkXp: levels up as many times as needed, XP kept within the level', () => {
  const link = { id: 'speed', level: 1, xp: 0 };
  assert.deepEqual(addLinkXp(link, 25), { levels: 1, lost: 0 });
  assert.deepEqual(link, { id: 'speed', level: 2, xp: 5 });
  assert.deepEqual(addLinkXp(link, 10), { levels: 0, lost: 0 });
  assert.equal(link.xp, 15);

  const fresh = { id: 'speed', level: 1, xp: 0 };
  const total = LINK_CONFIG.xpToNext.reduce((sum, xp) => sum + xp, 0);
  assert.deepEqual(addLinkXp(fresh, total), { levels: 9, lost: 0 });
  assert.deepEqual(fresh, { id: 'speed', level: 10, xp: 0 });
});

test('addLinkXp: never above level 10, the extra XP is lost', () => {
  const nearMax = { id: 'speed', level: 9, xp: 100 };
  assert.deepEqual(addLinkXp(nearMax, 100), { levels: 1, lost: 70 });
  assert.deepEqual(nearMax, { id: 'speed', level: 10, xp: 0 });
  assert.deepEqual(addLinkXp(nearMax, 30), { levels: 0, lost: 30 });
  assert.equal(nearMax.level, 10);
});

test('battleLinkXp: 1 wild, 4 trainer, nothing against a foe more than 5 levels below', () => {
  const participant = { level: 30 };
  assert.equal(battleLinkXp(participant, { level: 25 }, false), 1);
  assert.equal(battleLinkXp(participant, { level: 25 }, true), 4);
  assert.equal(battleLinkXp(participant, { level: 24 }, true), 0);
});

// ---- Battle XP --------------------------------------------------------------------------------

function knockOut({ trainer = null, foeLevel = 20, leadLinks, benchLinks }) {
  const foe = makeCreature('poulpiquet', foeLevel, ['egratignure']);
  foe.hp = 1;
  const state = makeBattle([linked('galtza', leadLinks), linked('tarasquin', benchLinks)], [foe], { trainer });
  return turn(state, move(0), move(0));
}

test('battle XP: only the active links of the participants progress', () => {
  const { state } = knockOut({
    leadLinks: [['speed', 1], ['evasion', 1], ['accuracy', 3]],
    benchLinks: [['speed', 1], ['evasion', 1]],
  });
  const [lead, bench] = state.sides[0].party;
  assert.equal(linkOf(lead, 'speed').xp, 1);
  assert.equal(linkOf(lead, 'evasion').xp, 1);
  assert.equal(linkOf(lead, 'accuracy').xp, 0, 'inactive link');
  assert.equal(linkOf(bench, 'speed').xp, 0, 'not a participant');
});

test('battle XP: trainer K.O. gives more, a much weaker foe gives nothing', () => {
  const trainer = { id: 'test', class: 'gamin', name: 'Test', moneyBase: 0 };
  const trainerWin = knockOut({ trainer, leadLinks: [['speed', 1]], benchLinks: [['speed', 1]] });
  assert.equal(linkOf(player(trainerWin.state), 'speed').xp, 4);
  const farmed = knockOut({ foeLevel: 10, leadLinks: [['speed', 1]], benchLinks: [['speed', 1]] });
  assert.equal(linkOf(player(farmed.state), 'speed').xp, 0);
});

test('battle XP: one link_level_up event per level, XP kept after the battle', () => {
  const { state, events } = knockOut({ leadLinks: [['speed', 1, 19]], benchLinks: [['speed', 1]] });
  assert.deepEqual(eventsOf(events, 'link_level_up'), [{ type: 'link_level_up', side: 0, index: 0, link: 'speed', level: 2 }]);
  assert.deepEqual(linkOf(partyAfterBattle(state)[0], 'speed'), { id: 'speed', level: 2, xp: 0 });
});

test('level_up event shows the max HP bonus of the battle', () => {
  const lead = linked('galtza', [['max_health', 10]]);
  lead.exp = expForLevel(CREATURES_BY_ID.galtza.growth, 21) - 1;
  const foe = makeCreature('poulpiquet', 20, ['egratignure']);
  foe.hp = 1;
  const { state, events } = turn(makeBattle([lead, linked('tarasquin', [['max_health', 1]])], [foe]), move(0), move(0));
  const [levelUp] = eventsOf(events, 'level_up');
  assert.equal(levelUp.stats.hp, player(state).stats.hp);
});

// ---- XP items ---------------------------------------------------------------------------------

function stateWithItem(itemId, links) {
  const state = createGameState();
  state.party = [linked('galtza', links)];
  addItem(state, itemId, 2);
  return state;
}

test('items: three link XP items target a link', () => {
  for (const [id, amount] of [['ruban_simple', 30], ['ruban_tresse', 100], ['ruban_azur', 300]]) {
    assert.equal(ITEMS_BY_ID[id].use.effect, 'link_xp');
    assert.equal(ITEMS_BY_ID[id].use.params.amount, amount);
    assert.equal(fieldItemTarget(id), 'link');
  }
});

test('items: a valid use raises the chosen link and consumes the item', () => {
  const state = stateWithItem('ruban_tresse', [['speed', 1], ['evasion', 7, 35]]);
  const result = useItemOnCreature(state, 'ruban_tresse', 0, 1);
  assert.deepEqual(result.link, { id: 'evasion', before: { level: 7, xp: 35 }, after: { level: 8, xp: 45 }, levels: 1, lost: 0 });
  assert.equal(linkOf(state.party[0], 'speed').xp, 0);
  assert.equal(itemCount(state, 'ruban_tresse'), 1);
});

test('items: an invalid use changes nothing and keeps the item', () => {
  const state = stateWithItem('ruban_simple', [['speed', 10], ['evasion', 3]]);
  const before = structuredClone(state.party);
  assert.equal(useItemOnCreature(state, 'ruban_simple', 0, 0).problem, 'max_level');
  assert.equal(useItemOnCreature(state, 'ruban_simple', 0, 7).problem, 'no_target');
  assert.equal(useItemOnCreature(state, 'ruban_simple', 0).problem, 'no_target');
  assert.equal(useItemOnCreature(state, 'ruban_simple', 3, 1).problem, 'no_target');
  assert.equal(useItemOnCreature(state, 'ruban_azur', 0, 1).problem, 'no_item');
  assert.deepEqual(state.party, before);
  assert.equal(itemCount(state, 'ruban_simple'), 2);
});

test('items: a creature whose 7 links are at level 10 cannot be chosen', () => {
  const maxed = linked('galtza', Array.from({ length: 7 }, (_, index) => [['speed', 'evasion', 'accuracy', 'regeneration', 'life_steal', 'pp_recovery', 'max_health'][index], 10]));
  assert.equal(fieldItemProblem('ruban_simple', maxed), 'max_level');
  maxed.links[3].level = 9;
  assert.equal(fieldItemProblem('ruban_simple', maxed), null);
});
