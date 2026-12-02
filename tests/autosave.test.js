import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { OverworldScene } from '../src/overworld/overworld-scene.js';
import { hooks, setHooks } from '../src/overworld/hooks.js';
import { DEFAULT_OPTIONS, normalizeOptions, setOptions } from '../src/state/options.js';
import { hasGlyph } from '../src/gfx/font.js';

const require = createRequire(import.meta.url);
const { SLOTS, deleteSave, readSave, writeSave } = require('../electron/save-store.js');

const tempDirectory = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bestiora-autosave-'));

test('save files: manual and automatic slots are separate files, each with its backup', () => {
  const directory = tempDirectory();
  writeSave(directory, '{"n":1}');
  writeSave(directory, '{"a":1}', { slot: 'auto' });
  writeSave(directory, '{"a":2}', { slot: 'auto' });
  assert.deepEqual(readSave(directory), { main: '{"n":1}', backup: null });
  assert.deepEqual(readSave(directory, 'auto'), { main: '{"a":2}', backup: '{"a":1}' });
  assert.ok(fs.existsSync(path.join(directory, SLOTS.auto.main)));
  assert.throws(() => writeSave(directory, '{}', { slot: 'other' }));
});

test('save files: TOUT EFFACER deletes every slot', () => {
  const directory = tempDirectory();
  writeSave(directory, '{"n":1}');
  writeSave(directory, '{"a":1}', { slot: 'auto' });
  deleteSave(directory);
  assert.deepEqual(readSave(directory), { main: null, backup: null });
  assert.deepEqual(readSave(directory, 'auto'), { main: null, backup: null });
});

test('options: the automatic save is on by default and kept when turned off', () => {
  assert.equal(DEFAULT_OPTIONS.autosave, true);
  assert.equal(normalizeOptions({}).autosave, true);
  assert.equal(normalizeOptions({ autosave: false }).autosave, false);
  assert.equal(normalizeOptions({ autosave: 'yes' }).autosave, true);
});

/** The fields flushAutosave reads, with a player standing still on a normal map. */
function fakeScene(extra = {}) {
  return {
    autosavePending: true,
    autosaveIndicator: 0,
    player: { movement: null },
    sliding: false,
    current: null,
    map: { league: false },
    state: { id: 'state' },
    ...extra,
  };
}

function captureSaves(run) {
  const saves = [];
  const previous = hooks.saveGame;
  setHooks({ saveGame: async (state, options) => saves.push({ state, options }) });
  try {
    run();
  } finally {
    setHooks({ saveGame: previous });
  }
  return saves;
}

const flush = (scene) => OverworldScene.prototype.flushAutosave.call(scene);

test('autosave: after a map change, saves once in the automatic slot', () => {
  setOptions({});
  const scene = fakeScene();
  const saves = captureSaves(() => {
    flush(scene);
    flush(scene);
  });
  assert.deepEqual(saves, [{ state: scene.state, options: { slot: 'auto' } }]);
  assert.equal(scene.autosavePending, false);
  assert.ok(scene.autosaveIndicator > 0);
});

test('autosave: waits while the player moves, slides or rides a current', () => {
  setOptions({});
  for (const extra of [{ player: { movement: {} } }, { sliding: true }, { current: 'up' }]) {
    const scene = fakeScene(extra);
    assert.deepEqual(captureSaves(() => flush(scene)), []);
    assert.equal(scene.autosavePending, true);
  }
});

test('autosave: never in the League, nor when the option is off', () => {
  setOptions({});
  const league = fakeScene({ map: { league: true } });
  assert.deepEqual(captureSaves(() => flush(league)), []);
  assert.equal(league.autosavePending, false);
  setOptions({ autosave: false });
  assert.deepEqual(captureSaves(() => flush(fakeScene())), []);
  setOptions({});
});

test('autosave: indicator text uses only glyphs of the font', () => {
  for (const character of 'SAUVEGARDE…REPRISE AUTO') assert.ok(hasGlyph(character), character);
});
