// Lot 6 of docs/design/LUMINAS.md: Lumina screens, line builders and navigation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LUMINAS, LUMINA_CONFIG } from '../src/data/luminas.js';
import { createGameState, setGameState } from '../src/state/game-state.js';
import {
  LUMINA_LINE_WIDTH, collectionCountText, collectionIds, luminaDetailLines, pointsText,
} from '../src/ui/lumina-widgets.js';
import { LuminaCollectionScreen, LuminaEquipScreen } from '../src/ui/luminas-screen.js';
import { startMenuEntries } from '../src/ui/start-menu.js';
import { LUMINAS_PAGE, SummaryScreen } from '../src/ui/summary-screen.js';
import { makeCreature } from './helpers/battle.js';

const TOUCH_INPUTS = ['up', 'down', 'left', 'right', 'a', 'b'];
const asked = new Set();
const width = (line) => Array.from(line).length;

/** Input with one key pressed; records every key the screen reads. */
const press = (key) => ({
  repeat: (name) => asked.add(name) && name === key,
  justPressed: (name) => asked.add(name) && name === key,
});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Manager that closes messages and answers OUI/NON with `confirm`; records the texts shown. */
function scriptedManager(confirm = true) {
  const shown = [];
  const stack = [];
  const manager = {
    get top() { return stack.at(-1); },
    pop() { stack.pop(); },
    push(scene) {
      stack.push(scene);
      scene.enter?.(manager);
      queueMicrotask(() => {
        if (scene.constructor.name !== 'DialogScene') return;
        shown.push(scene.pages.flat().join(' '));
        stack.splice(stack.indexOf(scene), 1);
        scene.resolve(scene.question ? confirm : undefined);
      });
      return scene;
    },
  };
  return { manager, shown };
}

function open(scene, manager = scriptedManager().manager) {
  manager.push(scene);
  return scene;
}

function setup() {
  const galtza = makeCreature('galtza', 30, ['egratignure']);
  const tarasquin = makeCreature('tarasquin', 30, ['egratignure']);
  galtza.luminas = ['bravoure'];
  tarasquin.luminas = ['mire'];
  const state = createGameState({
    party: [galtza, tarasquin],
    luminas: { bravoure: { xp: 3 }, ecorce: { mastered: true }, mire: { xp: 0 } },
  });
  setGameState(state);
  return { state, galtza, tarasquin };
}

// ---- Line builders ------------------------------------------------------------------------------

test('detail lines fit the window for every Lumina, mastered or not, carried or not', () => {
  const { state, galtza } = setup();
  for (const { id } of LUMINAS) {
    for (const entry of [null, { xp: 120 }, { mastered: true }]) {
      state.luminas[id] = entry ?? undefined;
      if (!entry) delete state.luminas[id];
      galtza.luminas = entry ? [id] : [];
      const lines = luminaDetailLines(state, id);
      assert.equal(lines.length, 8, id);
      for (const line of lines) assert.ok(width(line) <= LUMINA_LINE_WIDTH, `${id} « ${line} »`);
    }
  }
});

test('detail of the mockup: family, cost, mastery and holder', () => {
  const { state } = setup();
  const lines = luminaDetailLines(state, 'bravoure');
  assert.equal(lines[0], 'Bravoure');
  assert.equal(lines[1], 'Offensive  coût 12');
  assert.match(lines[6], /^Maîtrise +3\/\d+$/);
  assert.equal(lines[7], 'Portée      Galtza');
  assert.equal(luminaDetailLines(state, 'ecorce')[6], 'Maîtrise         ★');
  assert.equal(luminaDetailLines(state, 'ecorce')[7], 'Portée           -');
});

test('collection: catalogue order, count, points with the over capacity mark', () => {
  const { state, galtza } = setup();
  assert.deepEqual(collectionIds(state), ['bravoure', 'mire', 'ecorce']);
  assert.equal(collectionCountText(state), `3/${LUMINAS.length}`);
  assert.match(pointsText(galtza), /^12\/\d+$/);
  galtza.luminas = LUMINAS.slice(0, 30).map((definition) => definition.id);
  assert.match(pointsText(galtza), / !$/);
  assert.ok(LUMINA_CONFIG.maxCapacity < 999);
});

// ---- Menus --------------------------------------------------------------------------------------

test('Start menu: LUMINAS appears with the first Lumina, after BESTIOLES', () => {
  const { state } = setup();
  const ids = startMenuEntries(state).map((entry) => entry.id);
  assert.equal(ids[ids.indexOf('party') + 1], 'luminas');
  state.luminas = {};
  assert.ok(!startMenuEntries(state).some((entry) => entry.id === 'luminas'));
});

test('collection screen: A shows the detail, B goes back, B closes', async () => {
  const { state } = setup();
  const screen = open(new LuminaCollectionScreen(state));
  screen.update(0, press('down'));
  screen.update(0, press('a'));
  assert.equal(screen.detail, true);
  assert.equal(screen.list.selected, 'mire');
  screen.update(0, press('b'));
  assert.equal(screen.detail, false);
  screen.update(0, press('b'));
  assert.equal(await screen.promise, null);
});

// ---- Equipment ----------------------------------------------------------------------------------

test('equipment: A removes, right lists what can be added, A adds it', () => {
  const { state, galtza } = setup();
  const screen = open(new LuminaEquipScreen(state, galtza));
  screen.update(0, press('a'));
  assert.deepEqual(galtza.luminas, []);
  screen.update(0, press('right'));
  assert.deepEqual(screen.adding.items, ['bravoure', 'mire', 'ecorce']); // mire is carried by Tarasquin
  screen.update(0, press('up')); // wraps to the last one
  screen.update(0, press('a'));
  assert.deepEqual(galtza.luminas, ['ecorce']);
  assert.equal(screen.adding, null);
  screen.update(0, press('right'));
  screen.update(0, press('left'));
  assert.equal(screen.adding, null);
});

test('equipment: an unmastered Lumina carried elsewhere moves after confirmation', async () => {
  for (const confirm of [true, false]) {
    const { state, galtza, tarasquin } = setup();
    const { manager, shown } = scriptedManager(confirm);
    const screen = open(new LuminaEquipScreen(state, galtza), manager);
    screen.update(0, press('right'));
    // Bravoure is equipped already: Mire comes first.
    screen.update(0, press('a'));
    await tick();
    assert.equal(shown[0], 'Prendre Mire à Tarasquin ?');
    assert.deepEqual(galtza.luminas, confirm ? ['bravoure', 'mire'] : ['bravoure']);
    assert.deepEqual(tarasquin.luminas, confirm ? [] : ['mire']);
  }
});

test('equipment: Luminas over the free points are not offered', () => {
  const { state, galtza } = setup();
  state.luminas.colosse = { xp: 0 };
  galtza.level = 5;
  const screen = open(new LuminaEquipScreen(state, galtza));
  screen.update(0, press('right'));
  assert.ok(!screen.adding.items.includes('colosse'));
});

test('equipment: an over capacity configuration is explained on opening', async () => {
  const { state, galtza } = setup();
  galtza.luminas = LUMINAS.slice(0, 30).map((definition) => definition.id);
  const { manager, shown } = scriptedManager();
  const screen = open(new LuminaEquipScreen(state, galtza), manager);
  screen.update(0, press('b'));
  await tick();
  assert.match(shown[0], /trop de Luminas/);
  screen.update(0, press('b'));
  assert.equal(await screen.promise, null);
});

// ---- Summary ------------------------------------------------------------------------------------

test('summary: page 6 lists the Luminas, A browses their details, B goes back', () => {
  const { state, galtza } = setup();
  galtza.luminas = ['bravoure', 'ecorce'];
  const summary = open(new SummaryScreen(state.party, 0, { party: state.party, state }));
  summary.update(0, press('left'));
  assert.equal(summary.page, LUMINAS_PAGE);
  summary.update(0, press('a'));
  assert.equal(summary.luminaCursor, 0);
  summary.update(0, press('down'));
  assert.equal(summary.luminaCursor, 1);
  summary.update(0, press('b'));
  assert.equal(summary.luminaCursor, null);
});

test('the Lumina screens only use inputs the touch controls provide', () => {
  assert.ok(asked.size > 0);
  for (const key of asked) assert.ok(TOUCH_INPUTS.includes(key), key);
});
