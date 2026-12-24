// Recette (prompt 13): the data audit stays clean and the autoplay pilot can play the opening.
import assert from 'node:assert/strict';
import test from 'node:test';
import { forbiddenWordHits, orphanFlags, progressionProblems, reachabilityProblems } from '../tools/audit.js';
import { runRoute } from '../tools/autoplay/run.js';
import { ROUTE } from '../tools/autoplay/route.js';

test('audit : aucun drapeau posé sans être lu', () => {
  assert.deepEqual(orphanFlags(), []);
});

test('audit : cartes, dresseurs et objets atteignables, progression sans séquence cassée', () => {
  assert.deepEqual(reachabilityProblems(), []);
  assert.deepEqual(progressionProblems(), []);
});

test('audit : aucun mot interdit dans les fichiers du jeu', () => {
  assert.deepEqual(forbiddenWordHits().shipped, []);
});

test('pilote automatique : de NOUVELLE PARTIE au premier badge, sans rendu ni son', async () => {
  const firstBadge = ROUTE.findIndex((step) => step.name.includes('garance')) + 1;
  const result = await runRoute({ until: firstBadge, out: () => {} });
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.pilot.state.badges, ['roche']);
  assert.ok(result.pilot.state.flags.has_bestiary);
});
