// Link screens (lot 6): line builders against the mockups of docs/design/LIENS.md and navigation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINKS, LINK_CONFIG } from '../src/data/links.js';
import { ITEMS_BY_ID } from '../src/data/items.js';
import { GLYPH_LEVEL } from '../src/gfx/font-glyphs.js';
import {
  LINK_LINE_WIDTH, activeLinksOf, holderLine, linkDetailLines, linkPreviewLines, teamLinks,
} from '../src/ui/link-widgets.js';
import { LinkChoiceScreen, MAX_LEVEL_MESSAGE } from '../src/ui/link-item-screens.js';
import { LINKS_PAGE, SummaryScreen } from '../src/ui/summary-screen.js';
import { TeamLinksScreen } from '../src/ui/team-links-screen.js';
import { addItem, createGameState, itemCount, setGameState } from '../src/state/game-state.js';
import { BagScene } from '../src/ui/bag-menu.js';
import { makeCreature } from './helpers/battle.js';

const width = (line) => Array.from(line).length;
const mockup = (lines) => lines.map((line) => line.replaceAll(GLYPH_LEVEL, 'N'));

function linked(species, links) {
  const creature = makeCreature(species, 20, ['egratignure']);
  creature.links = links.map(([id, level, xp = 0]) => ({ id, level, xp }));
  return creature;
}

// ---- Line builders ------------------------------------------------------------------------------

test('detail and preview lines fit the window for every link, level and item', () => {
  for (const { id } of LINKS) {
    for (let level = 1; level <= LINK_CONFIG.maxLevel; level += 1) {
      const link = { id, level, xp: level === LINK_CONFIG.maxLevel ? 0 : LINK_CONFIG.xpToNext[level - 1] - 1 };
      for (const active of [true, false]) {
        const lines = linkDetailLines(link, active);
        assert.equal(lines.length, 8);
        for (const line of lines) assert.ok(width(line) <= LINK_LINE_WIDTH, `${id} ${level} « ${line} »`);
      }
      for (const amount of [30, 100, 300]) {
        for (const line of linkPreviewLines(link, amount)) assert.ok(width(line) <= LINK_LINE_WIDTH, `${id} ${level} « ${line} »`);
      }
    }
  }
  assert.ok(width(holderLine('W'.repeat(10), { id: 'speed', level: 10 })) <= 20);
});

test('detail matches the mockup', () => {
  assert.deepEqual(mockup(linkDetailLines({ id: 'element_resistance_feu', level: 1, xp: 0 }, true)), [
    'Résistance Feu',
    'Résistance   actif',
    'Dégâts réduits des',
    'attaques Feu',
    'reçues.',
    'N 1  bonus     +5%',
    'XP            0/20',
    'Niveau suiv.   +6%',
  ]);
  const max = mockup(linkDetailLines({ id: 'physical_power', level: 10, xp: 0 }, false));
  assert.deepEqual(max.slice(-2), ['XP             MAX', 'Niveau maximal']);
});

test('preview matches the mockup and shows lost XP; the link is not changed', () => {
  const link = { id: 'physical_power', level: 7, xp: 35 };
  assert.deepEqual(mockup(linkPreviewLines(link, 100)), [
    'Force',
    'Avant   N 7   +14%',
    'XP           35/90',
    'Après   N 8   +16%',
    'XP          45/110',
  ]);
  assert.deepEqual(link, { id: 'physical_power', level: 7, xp: 35 });
  assert.equal(linkPreviewLines({ id: 'speed', level: 9, xp: 100 }, 100)[4], 'XP MAX (70 perdus)');
});

test('team links: most shared first, each holder with its own link; storage creatures inactive', () => {
  const a = linked('galtza', [['evasion', 3], ['speed', 1]]);
  const b = linked('tarasquin', [['evasion', 5], ['speed', 2]]);
  const c = linked('korrigan', [['speed', 7]]);
  const links = teamLinks([a, b, c]);
  assert.deepEqual(links.map(({ id, holders }) => [id, holders.length]), [['speed', 3], ['evasion', 2]]);
  assert.deepEqual(links[1].holders.map(({ link }) => link.level), [3, 5]);
  assert.deepEqual(activeLinksOf([a, b], c), []);
  assert.deepEqual(teamLinks([a]), []);
});

// ---- Navigation ---------------------------------------------------------------------------------

const TOUCH_INPUTS = ['up', 'down', 'left', 'right', 'a', 'b'];
const asked = new Set();

/** Input with one key pressed; records every key the screen reads. */
const press = (key) => ({
  repeat: (name) => asked.add(name) && name === key,
  justPressed: (name) => asked.add(name) && name === key,
});

function open(scene) {
  scene.enter({ get top() { return scene; }, pop() {} });
  return scene;
}

test('summary: page 5 lists the links, A opens the detail, B goes back', () => {
  const party = [linked('galtza', [['speed', 1], ['evasion', 2]]), linked('tarasquin', [['speed', 1]])];
  const summary = open(new SummaryScreen(party, 0, { party }));
  for (let count = 0; count < LINKS_PAGE; count += 1) summary.update(0, press('right'));
  assert.equal(summary.page, LINKS_PAGE);
  summary.update(0, press('a'));
  assert.equal(summary.linkCursor, 0);
  summary.update(0, press('down'));
  assert.equal(summary.linkCursor, 1);
  summary.update(0, press('b'));
  assert.equal(summary.linkCursor, null);
  summary.update(0, press('right'));
  assert.equal(summary.page, LINKS_PAGE + 1, 'Luminas page next');
  summary.update(0, press('right'));
  assert.equal(summary.page, 0, 'pages wrap around');
});

test('team links screen: list, holders, back, close', async () => {
  const party = [linked('galtza', [['speed', 1]]), linked('tarasquin', [['speed', 4]])];
  const screen = open(new TeamLinksScreen(party));
  screen.update(0, press('a'));
  assert.equal(screen.detail, true);
  screen.update(0, press('b'));
  assert.equal(screen.detail, false);
  screen.update(0, press('b'));
  assert.equal(await screen.promise, null);
});

test('link choice: starts on a link that can progress, refuses a level 10 link', async () => {
  const creature = linked('galtza', [['speed', 10], ['evasion', 3]]);
  const screen = open(new LinkChoiceScreen([creature], creature, ITEMS_BY_ID.ruban_simple));
  assert.equal(screen.index, 1);
  screen.update(0, press('up'));
  screen.update(0, press('a'));
  assert.equal(screen.error, MAX_LEVEL_MESSAGE);
  screen.update(0, press('down'));
  assert.equal(screen.error, null);
  screen.update(0, press('a'));
  assert.equal(await screen.promise, 1);
});

test('the link screens only use inputs the touch controls provide', () => {
  assert.ok([...asked].length > 0);
  for (const key of asked) assert.ok(TOUCH_INPUTS.includes(key), key);
});

// ---- Bag flow -----------------------------------------------------------------------------------

/**
 * Scene manager that answers each pushed scene: party → first creature, link choice → `link`,
 * OUI/NON → `confirm`, messages → closed. Records the texts shown.
 */
function scriptedManager({ link, confirm }) {
  const shown = [];
  const stack = [];
  const manager = {
    get top() { return stack.at(-1); },
    pop() { stack.pop(); },
    push(scene) {
      stack.push(scene);
      scene.enter?.(manager);
      queueMicrotask(() => {
        const name = scene.constructor.name;
        if (name === 'PartyScreen') scene.done(0);
        else if (name === 'LinkChoiceScreen') scene.done(link);
        else if (name === 'DialogScene') {
          shown.push(scene.pages.flat().join(' '));
          stack.splice(stack.indexOf(scene), 1);
          scene.resolve(scene.question ? confirm : undefined);
        }
      });
      return scene;
    },
  };
  return { manager, shown };
}

async function useRubanFromBag(confirm) {
  const state = createGameState();
  setGameState(state);
  state.party = [linked('galtza', [['speed', 10], ['physical_power', 7, 35]])];
  addItem(state, 'ruban_tresse', 1);
  const { manager, shown } = scriptedManager({ link: 1, confirm });
  const bag = new BagScene(state);
  bag.manager = manager;
  await bag.useLinkItem('ruban_tresse');
  return { state, shown };
}

test('bag: a Ruban raises the chosen link after confirmation and is consumed', async () => {
  const { state, shown } = await useRubanFromBag(true);
  assert.deepEqual(state.party[0].links[1], { id: 'physical_power', level: 8, xp: 45 });
  assert.equal(itemCount(state, 'ruban_tresse'), 0);
  assert.match(shown.at(-1), /Force/);
  assert.match(shown.at(-1), /niveau 8/);
});

test('bag: answering NON keeps the item and the link', async () => {
  const { state } = await useRubanFromBag(false);
  assert.deepEqual(state.party[0].links[1], { id: 'physical_power', level: 7, xp: 35 });
  assert.equal(itemCount(state, 'ruban_tresse'), 1);
});
