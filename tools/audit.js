// npm run audit: data audit of the recette (prompt 13).
//   1. Story flags: every flag written by a script is read somewhere (read-but-never-set is
//      already an error of npm run validate).
//   2. Reachability with every field item: each map from Hameau-de-Lys, each trainer (a tile from
//      which it can be talked to or spot the player), each ground and hidden item.
//   3. Progression: each field item can be obtained with the items obtained before it, and the
//      zone after it cannot be reached without it (no sequence break by the tiles). Story gates
//      (NPCs hidden by a flag, badge checks in scripts) are left open here: the autoplay pilot
//      plays them in order (npm run autoplay).
//   4. Forbidden words (game design, section 1) in every tracked text file, code included: an
//      error in the files of the game, a count elsewhere (see SHIPPED).
// Exit code 1 when a check fails.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_START, MAPS } from '../src/data/maps/index.js';
import { SCRIPTS } from '../src/data/scripts.js';
import { DIRECTIONS, step } from '../src/overworld/directions.js';
import { createGameState } from '../src/state/game-state.js';
import { createNavigator, nodeKey } from './autoplay/navigator.js';
import { findForbiddenWords } from './validators/texts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TILESETS = JSON.parse(readFileSync(path.join(ROOT, 'assets/atlas/tiles.json'), 'utf8')).meta.tilesets;

// ---- 1. Story flags ----------------------------------------------------------------------------

/** Calls visit(command) on every command of a script, nested lists included. */
function walk(commands, visit) {
  if (!Array.isArray(commands)) return;
  for (const command of commands) {
    visit(command);
    for (const value of Object.values(command ?? {})) if (Array.isArray(value)) walk(value, visit);
  }
}

function allScripts() {
  const scripts = Object.values(SCRIPTS);
  for (const map of Object.values(MAPS)) {
    scripts.push(...Object.values(map.scripts ?? {}));
    for (const entry of [...(map.npcs ?? []), ...(map.triggers ?? [])]) if (Array.isArray(entry.script)) scripts.push(entry.script);
  }
  return scripts;
}

/**
 * Flags written by set_flag or trade and never read by if_flag, showIf, hideIf, a light or the
 * engine. Flags the engine reads itself are not story flags: trainer_*, item and trigger flags.
 */
export function orphanFlags() {
  const written = new Set();
  const read = new Set();
  for (const commands of allScripts()) {
    walk(commands, (command) => {
      if (command.cmd === 'set_flag' || command.cmd === 'clear_flag' || (command.cmd === 'trade' && command.flag)) written.add(command.flag);
      if (command.cmd === 'give_lumina' && command.flag) read.add(command.flag);
      if (command.cmd === 'if_flag') read.add(command.flag);
    });
  }
  for (const map of Object.values(MAPS)) {
    for (const actor of [...(map.npcs ?? []), ...(map.trainers ?? [])]) {
      if (actor.showIf) read.add(actor.showIf);
      if (actor.hideIf) read.add(actor.hideIf);
    }
    for (const light of map.lights ?? []) if (light.flag) read.add(light.flag);
    for (const trigger of map.triggers ?? []) if (trigger.flag && trigger.once) read.add(trigger.flag);
  }
  // Read by the code (shops, menus, scripts by name): any quoted occurrence outside the data counts.
  const code = execFileSync('git', ['grep', '-h', '-o', "'[a-z0-9_]*'", '--', 'src/ui', 'src/state', 'src/battle', 'src/overworld', 'src/data/maps/ligue/comptoir-citadelle.js'], { cwd: ROOT, encoding: 'utf8' });
  for (const token of code.split('\n')) read.add(token.replace(/'/g, ''));
  return [...written].filter((flag) => !read.has(flag)).sort();
}

// ---- 2 and 3. Reachability -------------------------------------------------------------------------

/**
 * Navigator over the map definitions only. Actors hidden or shown by a flag are left out (they
 * stand somewhere only for a part of the story); trainers and plain NPCs block their tile.
 */
function staticNavigator() {
  const scene = {
    map: { id: null },
    state: createGameState(),
    objects: [],
    isShown: (definition) => !definition.showIf && !definition.hideIf,
    isOccupied: () => false,
    actorAt: () => null,
    player: null,
  };
  return createNavigator(scene, TILESETS);
}

const navigator = staticNavigator();
const START = { map: GAME_START.map, x: GAME_START.x, y: GAME_START.y, surfing: false };
const ALL_ABILITIES = { cut: true, surf: true, climb: true, strength: true };

/** Script of an NPC or trigger, with the map scripts it calls by name. */
function expandScript(map, script, seen = new Set()) {
  const commands = typeof script === 'string' ? (map.scripts?.[script] ?? SCRIPTS[script]) : script;
  const all = [];
  walk(commands, (command) => {
    all.push(command);
    if (command.cmd === 'call' && !seen.has(command.script)) {
      seen.add(command.script);
      all.push(...expandScript(map, command.script, seen));
    }
  });
  return all;
}

/**
 * Teleports done by scripts (cable car, story scenes): { map, tiles: [{ x, y }], to: node }.
 * NPC: from the tiles where it can be talked to; trigger: from its tiles.
 */
const SCRIPT_WARPS = Object.values(MAPS).flatMap((map) => {
  const warps = [];
  const add = (tiles, script) => {
    for (const command of expandScript(map, script)) {
      if (command.cmd === 'warp') warps.push({ map: map.id, tiles, to: { map: command.map, x: command.x, y: command.y, surfing: false } });
    }
  };
  for (const npc of map.npcs ?? []) add(talkTiles(map, npc.x, npc.y), npc.script);
  for (const trigger of map.triggers ?? []) {
    const tiles = [];
    for (let dy = 0; dy < (trigger.h ?? 1); dy += 1) for (let dx = 0; dx < (trigger.w ?? 1); dx += 1) tiles.push({ x: trigger.x + dx, y: trigger.y + dy });
    add(tiles, trigger.script);
  }
  return warps;
});

/** Every node reachable from the start with these abilities, script teleports included. */
function reachableNodes(abilities) {
  const seen = new Set();
  const starts = [START];
  const used = new Set();
  while (starts.length > 0) {
    // findPath with a goal that never holds explores the whole reachable graph; keep its nodes.
    navigator.findPath(starts.pop(), (node) => {
      seen.add(nodeKey(node));
      return false;
    }, abilities);
    for (const [index, warp] of SCRIPT_WARPS.entries()) {
      if (used.has(index) || !warp.tiles.some(({ x, y }) => seen.has(nodeKey({ map: warp.map, x, y, surfing: false })))) continue;
      used.add(index);
      if (!seen.has(nodeKey(warp.to))) starts.push(warp.to);
    }
  }
  return seen;
}

const nodesWith = (abilities) => {
  const nodes = reachableNodes(abilities);
  const has = (map, x, y) => nodes.has(nodeKey({ map, x, y, surfing: false })) || nodes.has(nodeKey({ map, x, y, surfing: true }));
  const maps = new Set([...nodes].map((key) => key.split('|')[0]));
  return { has, maps };
};

/** Tiles from which an entity on (x, y) can be reached: its four neighbors (and across a counter). */
function talkTiles(map, x, y) {
  const runtime = navigator.mapOf(map.id);
  const tiles = [];
  for (const direction of DIRECTIONS) {
    const near = step(x, y, direction);
    tiles.push(near);
    if (runtime.inBounds(near.x, near.y) && runtime.metatileAt(near.x, near.y)?.counter) tiles.push(step(x, y, direction, 2));
  }
  return tiles;
}

/** Line of sight of a trainer: the tiles from which it spots the player. */
function sightTiles(trainer) {
  const tiles = [];
  for (let distance = 1; distance <= (trainer.sight ?? 0); distance += 1) tiles.push(step(trainer.x, trainer.y, trainer.facing ?? 'down', distance));
  return tiles;
}

export function reachabilityProblems() {
  const problems = [];
  const all = nodesWith(ALL_ABILITIES);
  for (const map of Object.values(MAPS)) {
    if (!all.maps.has(map.id) && map.id !== 'salle_honneur' && !map.id.startsWith('ligue_')) problems.push(`carte ${map.id} inatteignable`);
    if (!all.maps.has(map.id)) continue;
    for (const trainer of map.trainers ?? []) {
      const tiles = [...talkTiles(map, trainer.x, trainer.y), ...sightTiles(trainer)];
      if (!tiles.some(({ x, y }) => all.has(map.id, x, y))) problems.push(`${map.id} : dresseur ${trainer.trainer} inatteignable`);
    }
    for (const item of [...(map.items ?? []), ...(map.hiddenItems ?? [])]) {
      if (!talkTiles(map, item.x, item.y).some(({ x, y }) => all.has(map.id, x, y))) problems.push(`${map.id} : objet ${item.item ?? item.lumina} (${item.x},${item.y}) inatteignable`);
    }
  }
  return problems;
}

/**
 * Field items in the order of the game: where each one is given, and the first map of the zone
 * that needs it. The giver must be reachable with the items before it; the zone must not.
 */
export const PROGRESSION = [
  { ability: 'cut', item: 'machette', giver: 'maison_route_5', zone: 'vireval' },
  // The Grappin opens no zone of the main story: only the optional Centrale (and shortcuts).
  { ability: 'climb', item: 'grappin', giver: 'tour_memoire_5', zone: 'centrale_abandonnee' },
  { ability: 'surf', item: 'bouee', giver: 'maison_marais_gris', zone: 'ilots' },
  { ability: 'strength', item: 'gants_de_force', giver: 'maison_haute_bise_1', zone: 'citadelle_azur' },
];

export function progressionProblems() {
  const problems = [];
  const owned = {};
  for (const { ability, item, giver, zone } of PROGRESSION) {
    const before = nodesWith(owned);
    if (!before.maps.has(giver)) problems.push(`${item} : ${giver} inatteignable avec ${Object.keys(owned).join(', ') || 'aucun objet'}`);
    const without = nodesWith({ ...ALL_ABILITIES, [ability]: false });
    if (without.maps.has(zone)) problems.push(`${item} : ${zone} atteignable sans ${ability} (séquence cassée)`);
    owned[ability] = true;
  }
  return problems;
}

// ---- 4. Forbidden words ----------------------------------------------------------------------------

/**
 * Files shipped with the game (package.json "build.files", src/debug included) and the README:
 * no forbidden word at all. The docs, tests and tools are listed for information only: they quote
 * these names on purpose (originality rules, replaced names, detector tests) or use ordinary words
 * of the list (brouillard, bourdon, feu follet in the folklore notes).
 */
const SHIPPED = /^(src\/|electron\/|assets\/|build\/|package\.json$|README\.md$)/;
const TEXT_EXTENSIONS = /\.(js|mjs|cjs|json|md|html|css|yml|yaml|txt|webmanifest)$/;

/**
 * Exceptions in shipped files, each with its reason. Move ids `repli` and `gonflette` are internal
 * keys kept from the first data set: the names shown are Contrevent and Lève-Pierre
 * (docs/world-building/creatures/ATTAQUES_V2.md). Renaming them would need a save migration.
 */
const ALLOWED_IDS = { repli: /'repli'|\brepli:/, gonflette: /'gonflette'|\bgonflette:/ };

/**
 * Whole words or phrases of the list in the tracked text files. Identifiers in code are split on
 * '_' and case changes first, so `repliMove` or `move_repli` count as words too.
 * Returns { shipped, other } lists of { file, line, word, text }.
 */
export function forbiddenWordHits() {
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter((file) => TEXT_EXTENSIONS.test(file) && file !== 'package-lock.json' && file !== 'tools/forbidden-words.js');
  const shipped = [];
  const other = [];
  for (const file of files) {
    const lines = readFileSync(path.join(ROOT, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      for (const word of findForbiddenWords(line.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' '))) {
        const hit = { file, line: index + 1, word, text: line.trim().slice(0, 100) };
        if (!SHIPPED.test(file)) other.push(hit);
        else if (!ALLOWED_IDS[word]?.test(line)) shipped.push(hit);
      }
    });
  }
  return { shipped, other };
}

// ---- Report ----------------------------------------------------------------------------------------

function report(title, problems, format = (entry) => entry) {
  process.stdout.write(`${problems.length ? 'ERR' : 'OK '} ${title}${problems.length ? ` (${problems.length})` : ''}\n`);
  for (const problem of problems.slice(0, 60)) process.stdout.write(`    ${format(problem)}\n`);
  if (problems.length > 60) process.stdout.write(`    … ${problems.length - 60} de plus\n`);
  return problems.length === 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const words = forbiddenWordHits();
  const formatHit = (hit) => `${hit.file}:${hit.line} « ${hit.word} » : ${hit.text}`;
  const results = [
    report('Drapeaux posés et jamais lus', orphanFlags()),
    report('Cartes, dresseurs et objets atteignables', reachabilityProblems()),
    report('Progression des objets de terrain', progressionProblems()),
    report('Mots interdits dans les fichiers du jeu', words.shipped, formatHit),
  ];
  const byFolder = {};
  for (const hit of words.other) byFolder[hit.file.split('/')[0]] = (byFolder[hit.file.split('/')[0]] ?? 0) + 1;
  process.stdout.write(`    pour information, hors jeu : ${Object.entries(byFolder).map(([folder, count]) => `${folder} ${count}`).join(', ') || 'aucun'} (citations voulues ou mots courants)\n`);
  process.exitCode = results.every(Boolean) ? 0 : 1;
}
