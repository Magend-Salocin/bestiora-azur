import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LINE_COLUMNS, pageMark, titleText } from '../src/ui/components/chrome.js';

const UI_DIR = path.join(import.meta.dirname, '..', 'src', 'ui');
const HELP_PAIR = /\[\s*'([^']*)',\s*'([^']*)'\s*\]/g;

/** Every literal action pair given to the help bar, in src/ui (docs/design/INTERFACE.md). */
function helpPairs() {
  const pairs = [];
  for (const file of fs.readdirSync(UI_DIR).filter((name) => name.endsWith('.js'))) {
    const source = fs.readFileSync(path.join(UI_DIR, file), 'utf8');
    for (const line of source.split('\n').filter((text) => /drawHelpBar|_HELP = /.test(text))) {
      for (const [, left, right] of line.matchAll(HELP_PAIR)) pairs.push({ file, left, right });
    }
  }
  return pairs;
}

test('barre d’aide : les deux actions gardent au moins un blanc entre elles', () => {
  const pairs = helpPairs();
  assert.ok(pairs.length >= 10);
  for (const { file, left, right } of pairs) {
    const width = Array.from(left).length + Array.from(right).length;
    assert.ok(width < LINE_COLUMNS, `${file} : « ${left} » + « ${right} » (${width} colonnes)`);
  }
});

test('barre de titre : capitales françaises et repère de page', () => {
  assert.equal(titleText('Salle d’honneur'), 'SALLE D’HONNEUR');
  assert.equal(titleText('Écorce'), 'ÉCORCE');
  assert.equal(pageMark(2, 6), '◀2/6▶');
});

test('barre de titre : chaque nom mis en capitales a ses glyphes', async () => {
  const { hasGlyph } = await import('../src/gfx/font.js');
  const { CREATURES } = await import('../src/data/creatures.js');
  const { ALL_MAPS } = await import('../src/data/maps/index.js');
  const { LUMINAS } = await import('../src/data/luminas.js');
  const { regionPlaces } = await import('../src/data/region.js');
  const names = [
    ...CREATURES.map((species) => species.name),
    ...Object.values(ALL_MAPS).map((map) => map.name).filter(Boolean),
    ...regionPlaces(ALL_MAPS).map((place) => place.name),
    ...LUMINAS.map((lumina) => lumina.name),
    'Boîte 1', 'Nom de la boîte ?', 'Salle d’honneur', 'Liens de l’équipe',
  ];
  for (const name of names) {
    const missing = Array.from(titleText(name)).filter((character) => !hasGlyph(character));
    assert.deepEqual(missing, [], name);
  }
});
