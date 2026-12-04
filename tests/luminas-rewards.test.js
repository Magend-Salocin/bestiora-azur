// Lot 5 of docs/design/LUMINAS.md: draws, trainer and wild rewards, script command, map entries,
// Prisme de Lumina, content of the world.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LUMINAS, LUMINAS_BY_ID, LUMINA_CONFIG } from '../src/data/luminas.js';
import {
  drawLumina, luminaCapacity, rewardTexts, trainerLuminaReward, wildLuminaReward,
} from '../src/battle/logic/luminas.js';
import { createRng } from '../src/engine/rng.js';
import { createScriptRunner } from '../src/overworld/script-runner.js';
import { fieldItemProblem, fieldItemTarget, useItemOnCreature } from '../src/state/field-items.js';
import { addItem, createGameState } from '../src/state/game-state.js';
import { availableStock } from '../src/state/shop.js';
import { loadGameData } from '../tools/validators/game-data.js';
import { checkLuminas } from '../tools/validators/luminas.js';
import { checkMaps } from '../tools/validators/maps.js';
import { checkScript } from '../tools/validators/scripts.js';
import { makeCreature, scriptedRng } from './helpers/battle.js';

const pool = ['rouille', 'tenace', 'mire'].map((id) => LUMINAS_BY_ID[id]);

// ---- Draws --------------------------------------------------------------------------------------

test('draw: new Luminas first, then duplicates of unmastered ones, then nothing', () => {
  const state = createGameState();
  const rng = createRng(3);
  const first = [drawLumina(state, rng, pool), drawLumina(state, rng, pool), drawLumina(state, rng, pool)];
  assert.deepEqual(first.map((reward) => reward.result), ['new', 'new', 'new']);
  assert.deepEqual(new Set(first.map((reward) => reward.id)), new Set(['rouille', 'tenace', 'mire']));

  state.luminas.rouille = { mastered: true };
  state.luminas.tenace = { mastered: true };
  assert.deepEqual(drawLumina(state, rng, pool), { id: 'mire', result: 'xp', mastered: false });
  state.luminas.mire = { mastered: true };
  assert.equal(drawLumina(state, rng, pool), null);
});

test('draw: a disabled Lumina is never drawn', () => {
  const state = createGameState();
  const disabled = [{ ...LUMINAS_BY_ID.rouille, enabled: false }, LUMINAS_BY_ID.mire];
  for (let seed = 1; seed <= 5; seed += 1) {
    const reward = drawLumina(createGameState(), createRng(seed), disabled);
    assert.equal(reward.id, 'mire');
  }
  assert.equal(drawLumina(state, createRng(1), [disabled[0]]), null);
});

test('draw: every Lumina of the catalogue can come out of a draw', () => {
  const state = createGameState();
  const rng = createRng(9);
  for (let count = 0; count < LUMINAS.length; count += 1) assert.equal(drawLumina(state, rng).result, 'new');
  assert.equal(Object.keys(state.luminas).length, LUMINAS.length);
});

// ---- Battle rewards -----------------------------------------------------------------------------

test('trainer reward: fixed or drawn, given once per trainer', () => {
  const state = createGameState();
  const rng = createRng(1);
  assert.deepEqual(trainerLuminaReward(state, { id: 'garance', lumina: 'ecorce' }, rng), { id: 'ecorce', result: 'new', mastered: false });
  assert.equal(state.flags.lumina_garance, true);
  assert.equal(trainerLuminaReward(state, { id: 'garance', lumina: 'ecorce' }, rng), null);
  const drawn = trainerLuminaReward(state, { id: 'rival_1', lumina: 'draw' }, rng);
  assert.equal(drawn.result, 'new');
  assert.notEqual(drawn.id, 'ecorce');
  assert.equal(trainerLuminaReward(state, { id: 'gamin_leo' }, rng), null);
});

test('wild reward: a draw with wildDrawChance only', () => {
  const state = createGameState();
  assert.equal(wildLuminaReward(state, scriptedRng([LUMINA_CONFIG.wildDrawChance + 0.01])), null);
  assert.equal(wildLuminaReward(state, scriptedRng([LUMINA_CONFIG.wildDrawChance - 0.01, 0])).result, 'new');
});

test('reward messages: new, duplicate XP, duplicate that masters, already mastered', () => {
  assert.deepEqual(rewardTexts({ id: 'mire', result: 'new' }), [['got_lumina', { LUMINA: 'Mire' }]]);
  assert.deepEqual(rewardTexts({ id: 'mire', result: 'xp', mastered: false }), [['lumina_duplicate', { LUMINA: 'Mire', NUMBER: 30 }]]);
  assert.deepEqual(rewardTexts({ id: 'mire', result: 'xp', mastered: true }), [
    ['lumina_duplicate', { LUMINA: 'Mire', NUMBER: 30 }],
    ['lumina_mastered', { LUMINA: 'Mire' }],
  ]);
  assert.deepEqual(rewardTexts({ id: 'mire', result: 'none' }), [['lumina_known', { LUMINA: 'Mire' }]]);
  assert.deepEqual(rewardTexts(null), []);
});

// ---- Scripts and maps ---------------------------------------------------------------------------

test('script: give_lumina gives a fixed Lumina or a draw, with its messages', async () => {
  const state = createGameState();
  const log = [];
  const ctx = {
    state, rng: createRng(2), playSfx: () => {}, say: async (text, variables) => { log.push(`${text}:${variables.LUMINA}`); },
  };
  await createScriptRunner(ctx).run([{ cmd: 'give_lumina', lumina: 'ecorce' }, { cmd: 'give_lumina', lumina: 'ecorce' }, { cmd: 'give_lumina', lumina: 'draw' }]);
  assert.deepEqual(log.slice(0, 3), ['got_lumina:Écorce', 'lumina_first:undefined', 'lumina_duplicate:Écorce']);
  assert.match(log[3], /^got_lumina:/);
  assert.equal(Object.keys(state.luminas).length, 2);
});

test('validation: script commands, map entries and trainer rewards reference known Luminas', () => {
  const data = loadGameData();
  assert.deepEqual(checkScript([{ cmd: 'give_lumina', lumina: 'ecorce' }, { cmd: 'give_lumina', lumina: 'draw' }], data, {}), []);
  assert.ok(checkScript([{ cmd: 'give_lumina', lumina: 'inconnue' }], data, {}).some((error) => error.includes('Lumina inconnue')));

  const [id, map] = Object.entries(data.maps).find(([, entry]) => (entry.hiddenItems ?? []).length > 0);
  const hidden = map.hiddenItems[0];
  const withLumina = (lumina) => ({ ...data, maps: { [id]: { ...map, hiddenItems: [{ x: hidden.x, y: hidden.y, flag: hidden.flag, lumina }] } } });
  assert.deepEqual(checkMaps(withLumina('ecorce')).filter((error) => error.includes('Lumina') || error.includes('objet')), []);
  assert.deepEqual(checkMaps(withLumina('draw')).filter((error) => error.includes('Lumina') || error.includes('objet')), []);
  assert.ok(checkMaps(withLumina('inconnue')).some((error) => error.includes('Lumina inconnue')));

  const trainers = [{ ...data.trainers[0], lumina: 'inconnue' }];
  assert.ok(checkLuminas({ ...data, trainers }).some((error) => error.includes('Lumina inconnue')));
  const noDraw = { ...data, trainers: [], maps: {}, luminaConfig: { ...data.luminaConfig, wildDrawChance: 0 } };
  assert.ok(checkLuminas(noDraw).some((error) => error.includes('aucune source')));
});

// ---- Prisme de Lumina ---------------------------------------------------------------------------

test('Prisme de Lumina: +10 capacity for good, up to 40, consumed only when it works', () => {
  const state = createGameState();
  const creature = makeCreature('galtza', 30, ['egratignure']);
  state.party.push(creature);
  addItem(state, 'prisme_lumina', 5);
  assert.equal(fieldItemTarget('prisme_lumina'), 'creature');
  const before = luminaCapacity(creature);
  for (let count = 1; count <= 4; count += 1) {
    assert.equal(useItemOnCreature(state, 'prisme_lumina', 0).problem, undefined);
    assert.equal(luminaCapacity(creature), before + 10 * count);
  }
  assert.equal(fieldItemProblem('prisme_lumina', creature), 'no_effect');
  assert.equal(useItemOnCreature(state, 'prisme_lumina', 0).problem, 'no_effect');
  assert.equal(state.bag.prisme_lumina, 1);
  assert.equal(creature.luminaBonus, 40);
});

// ---- Content of the world -----------------------------------------------------------------------

/** Every give_lumina command of the map scripts. */
function scriptRewards(maps) {
  const found = [];
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      if (value.cmd === 'give_lumina') found.push(value);
      Object.values(value).forEach(walk);
    }
  };
  for (const map of Object.values(maps)) walk([map.scripts, map.npcs, map.triggers]);
  return found;
}

test('content: fixed Luminas from champions, Gardiens, rival and legendaries, each given once', () => {
  const data = loadGameData();
  const trainerFixed = data.trainers.filter((trainer) => trainer.lumina && trainer.lumina !== 'draw').map((trainer) => trainer.lumina);
  const legendary = scriptRewards(data.maps).filter((command) => command.lumina !== 'draw');
  // One give_lumina in `won` and one in `caught`, sharing the flag: a legendary gives its Lumina once.
  const legendaryFixed = [...new Map(legendary.map((command) => [command.flag, command.lumina])).values()];
  assert.ok(legendary.every((command) => command.flag));
  assert.equal(trainerFixed.length, 13);
  assert.equal(legendaryFixed.length, 5);
  assert.equal(new Set([...trainerFixed, ...legendaryFixed]).size, 18);
  for (const trainer of data.trainers.filter((entry) => ['champion', 'championne'].includes(entry.class))) {
    assert.ok(trainer.lumina, trainer.id); // first battle fixed, rematch drawn
    assert.equal(trainer.lumina === 'draw', trainer.id.endsWith('_revanche'), trainer.id);
  }
});

test('content: draws from 25 trainers, 8 chests and 6 secret places; 4 hidden Prismes', () => {
  const data = loadGameData();
  assert.equal(data.trainers.filter((trainer) => trainer.lumina === 'draw').length, 25);
  const maps = Object.values(data.maps);
  assert.equal(maps.flatMap((map) => map.items ?? []).filter((entry) => entry.lumina === 'draw').length, 8);
  assert.equal(maps.flatMap((map) => map.hiddenItems ?? []).filter((entry) => entry.lumina === 'draw').length, 6);
  assert.equal(maps.flatMap((map) => map.hiddenItems ?? []).filter((entry) => entry.item === 'prisme_lumina').length, 4);
});

test('script: give_lumina with a flag gives its Lumina once', async () => {
  const state = createGameState();
  const log = [];
  const ctx = { state, rng: createRng(2), playSfx: () => {}, say: async (text) => { log.push(text); } };
  const give = { cmd: 'give_lumina', lumina: 'lynx', flag: 'lumina_veneur' };
  await createScriptRunner(ctx).run([give, give]);
  assert.deepEqual(log, ['got_lumina', 'lumina_first']);
  assert.equal(state.flags.lumina_veneur, true);
});

test('shop: the Prisme de Lumina is sold at the Citadelle once the League is won', () => {
  const state = createGameState();
  const stock = [{ item: 'potion' }, { item: 'prisme_lumina', flag: 'ligue_terminee' }];
  assert.deepEqual(availableStock(stock, state), ['potion']);
  state.flags.ligue_terminee = true;
  assert.deepEqual(availableStock(stock, state), ['potion', 'prisme_lumina']);
});
