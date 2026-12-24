import assert from 'node:assert/strict';
import test from 'node:test';

import { createFakeCanvas, installFakeDocument } from '../tools/fake-canvas.js';

installFakeDocument();
const { TYPE_IDS } = await import('../src/data/types.js');
const { TYPE_ANIMATIONS } = await import('../src/battle/ui/move-animations.js');

const PLAYER = { x: 40, y: 72 };
const FOE = { x: 128, y: 32 };
const CASES = [['player to foe', PLAYER, FOE], ['foe to player', FOE, PLAYER], ['on itself', PLAYER, PLAYER]];
const MOMENTS = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1];

test('every type has a short animation', () => {
  assert.deepEqual(Object.keys(TYPE_ANIMATIONS).sort(), [...TYPE_IDS].sort());
  for (const [type, animation] of Object.entries(TYPE_ANIMATIONS)) {
    assert.ok(animation.duration >= 0.4 && animation.duration <= 0.8, type);
  }
});

test('every animation draws in every direction without error', () => {
  for (const [type, animation] of Object.entries(TYPE_ANIMATIONS)) {
    for (const [label, from, to] of CASES) {
      let drawn = 0;
      for (const t of MOMENTS) {
        const ctx = createFakeCanvas(160, 144).getContext('2d');
        animation.draw(ctx, t, from, to);
        drawn += ctx.fillCount;
      }
      assert.ok(drawn > 0, `${type} ${label} draws nothing`);
    }
  }
});
