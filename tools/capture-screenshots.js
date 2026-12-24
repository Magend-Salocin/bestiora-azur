// npm run screenshots: launches the game in capture mode (electron/dev-tasks.js), which writes
// the 160 × 144 game canvas of each step to docs/screenshots/, then enlarges each image 4 times
// without smoothing for the README.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { ROOT, runElectron } from './run-electron.js';

import { CREATURES } from '../src/data/creatures.js';
import { TRAINER_CLASSES_BY_ID } from '../src/data/trainer-classes.js';
import { TRAINERS } from '../src/data/trainers.js';
import { PALETTES } from '../src/gfx/palette.js';
import { BATTLE_UI_STYLES } from '../src/state/options.js';

/** Folder of a species' captures: number and displayed name, e.g. « 022-dame-verte ». */
export function previewFolder(species) {
  const slug = species.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${String(species.number).padStart(3, '0')}-${slug}`;
}

// --preview <id | name | number>: bestiary V2 preview of one species, in
// docs/bestiaire-folklorique/rendus/<number>-<name>/ (see previewFolder).
const previewIndex = process.argv.indexOf('--preview');
const previewArgument = previewIndex >= 0 ? process.argv[previewIndex + 1] ?? 'korrigan' : null;
const previewSpecies = previewArgument === null ? null : CREATURES.find((creature) =>
  [creature.id, creature.name.toLowerCase(), String(creature.number), String(creature.number).padStart(3, '0')].includes(previewArgument.toLowerCase()));
if (previewArgument !== null && !previewSpecies) {
  process.stderr.write(`Espèce inconnue : ${previewArgument}\n`);
  process.exit(1);
}
/** Portrait id shown for a trainer: its own, or its class's. */
export const trainerPortrait = (trainer) => (trainer.portrait ?? TRAINER_CLASSES_BY_ID[trainer.class]?.portrait ?? '').replace('portrait/', '');

// --trainer <trainer id | portrait id>: battle portrait captures (start and defeat) in
// docs/world-building/characters/renders/<portrait id>/. A portrait id picks the first trainer that shows it.
const trainerIndex = process.argv.indexOf('--trainer');
const trainerArgument = trainerIndex >= 0 ? process.argv[trainerIndex + 1] : null;
const previewTrainer = trainerArgument === null ? null
  : TRAINERS.find((trainer) => trainer.id === trainerArgument) ?? TRAINERS.find((trainer) => trainerPortrait(trainer) === trainerArgument);
if (trainerArgument !== null && !previewTrainer) {
  process.stderr.write(`Dresseur ou portrait inconnu : ${trainerArgument}
`);
  process.exit(1);
}

let OUTPUT_DIR = path.join(ROOT, 'docs', 'screenshots');
if (previewSpecies) OUTPUT_DIR = path.join(ROOT, 'docs', 'bestiaire-folklorique', 'rendus', previewFolder(previewSpecies));
if (previewTrainer) OUTPUT_DIR = path.join(ROOT, 'docs', 'world-building', 'characters', 'renders', trainerPortrait(previewTrainer));
// --moves: battle move menu captures, four moves at a time, in docs/attaques/rendus/.
const previewMoves = process.argv.includes('--moves');
if (previewMoves) OUTPUT_DIR = path.join(ROOT, 'docs', 'attaques', 'rendus');
// --links: link screens, in docs/design/liens-rendus/ (compared with the mockups of LIENS.md).
const previewLinks = process.argv.includes('--links');
if (previewLinks) OUTPUT_DIR = path.join(ROOT, 'docs', 'design', 'liens-rendus');
// --luminas: Lumina screens, in docs/design/luminas-rendus/ (compared with the mockups of LUMINAS.md).
const previewLuminas = process.argv.includes('--luminas');
if (previewLuminas) OUTPUT_DIR = path.join(ROOT, 'docs', 'design', 'luminas-rendus');
// --ui: every screen of the interface, in docs/design/interface-proposition/ (INTERFACE.md;
// docs/design/interface-rendus/ keeps the screens before the overhaul).
const previewUi = process.argv.includes('--ui');
if (previewUi) OUTPUT_DIR = path.join(ROOT, 'docs', 'design', 'interface-proposition');
// --recette: visual checks of docs/RECETTE.md, in docs/recette-captures/, plus three contact sheets.
const previewRecette = process.argv.includes('--recette');
if (previewRecette) OUTPUT_DIR = path.join(ROOT, 'docs', 'recette-captures');
// Same lists as PALETTE_SCREENS and DARK_MAPS in src/debug/capture-recette.js.
const PALETTE_SCREENS = ['carte', 'dialogue', 'menu', 'equipe', 'fiche', 'sac', 'bestiaire', 'options', 'combat'];
const DARK_MAPS = ['tunnel_obscur', 'centrale_abandonnee', 'grotte_des_echos', 'arene_ombre'];
const SCALE = 4;

/** Nearest neighbor enlargement of a PNG buffer. */
export function enlargePng(buffer, scale) {
  const source = PNG.sync.read(buffer);
  const target = new PNG({ width: source.width * scale, height: source.height * scale });
  for (let y = 0; y < target.height; y += 1) {
    for (let x = 0; x < target.width; x += 1) {
      const from = (Math.floor(y / scale) * source.width + Math.floor(x / scale)) * 4;
      source.data.copy(target.data, (y * target.width + x) * 4, from, from + 4);
    }
  }
  return PNG.sync.write(target);
}

/**
 * Contact sheet of 160 × 144 captures: rows of file names (null leaves a cell empty), each image
 * enlarged `scale` times, separated by a grey gap.
 */
export function contactSheet(directory, rows, { scale = 2, gap = 6 } = {}) {
  const columns = Math.max(...rows.map((row) => row.length));
  const cellWidth = 160 * scale;
  const cellHeight = 144 * scale;
  const sheet = new PNG({ width: columns * cellWidth + (columns + 1) * gap, height: rows.length * cellHeight + (rows.length + 1) * gap });
  sheet.data.fill(0x80);
  rows.forEach((row, rowIndex) => row.forEach((file, columnIndex) => {
    if (!file) return;
    const image = PNG.sync.read(fs.readFileSync(path.join(directory, file)));
    const left = gap + columnIndex * (cellWidth + gap);
    const top = gap + rowIndex * (cellHeight + gap);
    for (let y = 0; y < cellHeight; y += 1) {
      for (let x = 0; x < cellWidth; x += 1) {
        const from = (Math.floor(y / scale) * image.width + Math.floor(x / scale)) * 4;
        image.data.copy(sheet.data, ((top + y) * sheet.width + left + x) * 4, from, from + 4);
      }
    }
  }));
  return PNG.sync.write(sheet);
}

/** The three sheets of --recette, built from the 160 × 144 captures before they are enlarged. */
function writeRecetteSheets(directory) {
  const sheets = {
    'planche-palettes.png': PALETTE_SCREENS.map((screen) => PALETTES.map((palette) => `palette-${palette.id}-${screen}.png`)),
    'planche-zones-sombres.png': DARK_MAPS.map((map) => [`sombre-${map}-sans.png`, `sombre-${map}-avec.png`]),
    'planche-styles-combat.png': [BATTLE_UI_STYLES.slice(0, 2), BATTLE_UI_STYLES.slice(2)].map((row) => row.map((style) => `combat-${style}.png`)),
    // One row per town, in the order of the captures: fly point, then centre.
    'planche-villes.png': [...new Set(fs.readdirSync(directory).filter((file) => file.startsWith('ville-')).map((file) => file.replace(/-\d\.png$/, '')))]
      .map((town) => [`${town}-1.png`, `${town}-2.png`]),
  };
  for (const [name, rows] of Object.entries(sheets)) fs.writeFileSync(path.join(directory, name), contactSheet(directory, rows));
}

if (previewRecette) fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
const result = runElectron(['--dev', `--capture=${OUTPUT_DIR}`, ...(previewSpecies ? [`--preview=${previewSpecies.id}`] : []), ...(previewTrainer ? [`--trainer=${previewTrainer.id}`] : []), ...(previewMoves ? ['--moves'] : []), ...(previewLinks ? ['--links'] : []), ...(previewLuminas ? ['--luminas'] : []), ...(previewUi ? ['--ui'] : []), ...(previewRecette ? ['--recette'] : [])], { timeout: previewMoves || previewRecette ? 600000 : undefined });
if (result.status !== 0) {
  process.stderr.write(`La capture a échoué (code ${result.status ?? result.signal}).\n`);
  process.exit(1);
}
if (previewRecette) writeRecetteSheets(OUTPUT_DIR);
const files = fs.readdirSync(OUTPUT_DIR).filter((file) => file.endsWith('.png') && !file.startsWith('planche-'));
for (const file of files) {
  const target = path.join(OUTPUT_DIR, file);
  const image = PNG.sync.read(fs.readFileSync(target));
  if (image.width === 160) fs.writeFileSync(target, enlargePng(fs.readFileSync(target), SCALE));
}
process.stdout.write(`${files.length} captures dans ${path.relative(ROOT, OUTPUT_DIR)}/\n`);
