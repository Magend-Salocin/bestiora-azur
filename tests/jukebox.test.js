import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSequencer } from '../src/audio/sequencer.js';
import { parseTrack } from '../src/audio/track-parser.js';
import { TRACKS } from '../src/audio/tracks/index.js';
import { JUKEBOX_NAME_LENGTH, JUKEBOX_TRACKS } from '../src/data/jukebox.js';
import { hasGlyph } from '../src/gfx/font.js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../src/engine/constants.js';
import { channelBars, dancePose, formatElapsed, noteLevel } from '../src/ui/jukebox-scene.js';
import { TAB_HEIGHT, TABS } from '../src/ui/options-screen.js';
import { DEFAULT_OPTIONS } from '../src/state/options.js';

test('jukebox: every track of the game, once, with a displayable name', () => {
  const ids = JUKEBOX_TRACKS.map((track) => track.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), Object.keys(TRACKS).sort());
  for (const { name } of JUKEBOX_TRACKS) {
    assert.ok(Array.from(name).length <= JUKEBOX_NAME_LENGTH, name);
    for (const character of name) assert.ok(hasGlyph(character), `${name}: ${character}`);
  }
});

test('jukebox: a note fades along its length, side bars follow the pitch', () => {
  assert.equal(noteLevel(null), 0);
  assert.equal(noteLevel({ volume: 15, age: 0, length: 1 }), 1);
  assert.ok(noteLevel({ volume: 15, age: 0.5, length: 1 }) < 1);
  assert.equal(noteLevel({ volume: 15, age: 1, length: 1 }), 0);
  const bars = channelBars(0.8, { midi: 60 });
  assert.equal(bars.length, 3);
  assert.equal(bars[1], 0.8);
  assert.ok(bars.every((height) => height >= 0 && height <= 1));
  assert.notDeepEqual(channelBars(0.8, { midi: 61 }), bars);
});

test('jukebox: one hop per beat, turning around every two beats', () => {
  assert.equal(dancePose(0).hop, 0);
  assert.ok(dancePose(0.5).hop > 0);
  assert.equal(dancePose(1.5).flipX, false);
  assert.equal(dancePose(2.5).flipX, true);
  assert.equal(formatElapsed(0), '0:00');
  assert.equal(formatElapsed(125.9), '2:05');
});

test('sequencer: activity reports the last started note of each channel', () => {
  const ctx = { currentTime: 0 };
  const synth = {
    ctx,
    scheduleNote: (channel, event, time, end) => ({ end }),
    cut() {},
    musicFade: { gain: { cancelScheduledValues() {}, setValueAtTime() {}, value: 1 } },
  };
  const track = parseTrack({ id: 'x', tempo: 120, channels: { 1: 'V12 C4:4 E4:4', 2: 'V8 G3:2' } });
  const realSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => 0;
  try {
    const sequencer = createSequencer(synth);
    assert.equal(sequencer.activity(), null);
    sequencer.play(track); // schedules the notes of the first 100 ms
    ctx.currentTime = 0.06;
    const activity = sequencer.activity();
    assert.equal(activity.id, 'x');
    assert.equal(activity.tempo, 120);
    assert.deepEqual(activity.notes.map((note) => [note.channel, note.midi, note.volume]), [[1, 60, 12], [2, 55, 8]]);
    sequencer.stop();
    assert.equal(sequencer.activity(), null);
  } finally {
    globalThis.setInterval = realSetInterval;
  }
});

test('options: the four tabs hold every option once and fill the screen width', () => {
  const rows = TABS.flatMap((tab) => tab.rows);
  assert.equal(new Set(rows).size, rows.length);
  const settable = Object.keys(DEFAULT_OPTIONS).map((key) => (key === 'keyBindings' ? 'keys' : key === 'gamepadBindings' ? 'gamepad' : key));
  assert.deepEqual([...rows].filter((row) => row !== 'jukebox').sort(), settable.sort());
  const width = TABS.reduce((total, tab) => total + Array.from(tab.label).length * 8 + 4, 0);
  assert.equal(width, SCREEN_WIDTH);
  // drawWindowFrame only accepts sizes in whole 8-pixel tiles.
  assert.equal((SCREEN_HEIGHT - TAB_HEIGHT) % 8, 0);
});
