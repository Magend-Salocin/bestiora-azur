// Loads every data module once, plus what checkers need to resolve references
// (atlas frame ids, hand-drawn sprites, displayable characters).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CHARACTER_ALIASES, buildGlyphTable } from '../../src/gfx/font-glyphs.js';
import { HAND_DRAWN_CREATURES } from '../../src/gfx/sources/creatures/index.js';
import { CREATURES, HABITATS } from '../../src/data/creatures.js';
import { ITEMS, ITEM_EFFECTS, FIELD_ABILITIES, POCKETS } from '../../src/data/items.js';
import {
  LINKS, LINK_CATEGORIES, LINK_CONFIG, LINK_CURVES, LINK_EFFECTS, LINK_STATS,
} from '../../src/data/links.js';
import {
  BATTLE_TIER_RULES, LUMINAS, LUMINA_CAPS, LUMINA_CONFIG, LUMINA_EFFECTS, LUMINA_FAMILIES, RARITIES,
} from '../../src/data/luminas.js';
import { MOVE_EFFECTS } from '../../src/data/move-effects.js';
import { MOVES } from '../../src/data/moves.js';
import { MUSIC_INTROS, TRAINER_CLASSES } from '../../src/data/trainer-classes.js';
import { TYPE_CHART, TYPES } from '../../src/data/types.js';
import { ALL_MAPS, MAPS } from '../../src/data/maps/index.js';
import { SCRIPTS } from '../../src/data/scripts.js';
import { BATTLE_TEXTS } from '../../src/data/texts/battle-fr.js';
import { TEXTS } from '../../src/data/texts/index.js';
import { TRAINERS, TRAINER_LUMINAS, TRAINER_LUMINA_SHARES } from '../../src/data/trainers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function readAtlasJson(name) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'atlas', `${name}.json`), 'utf8'));
}

function atlasFrameIds(name) {
  return new Set(Object.keys(readAtlasJson(name).frames));
}

export function loadGameData() {
  const glyphs = new Set([...buildGlyphTable().keys(), ...Object.keys(CHARACTER_ALIASES)]);
  return {
    types: TYPES,
    typeChart: TYPE_CHART,
    moves: MOVES,
    moveEffects: MOVE_EFFECTS,
    creatures: CREATURES,
    habitats: HABITATS,
    items: ITEMS,
    itemEffects: ITEM_EFFECTS,
    fieldAbilities: FIELD_ABILITIES,
    pockets: POCKETS,
    links: LINKS,
    linkConfig: LINK_CONFIG,
    linkCurves: LINK_CURVES,
    linkCategories: LINK_CATEGORIES,
    linkEffects: LINK_EFFECTS,
    linkStats: LINK_STATS,
    luminas: LUMINAS,
    luminaConfig: LUMINA_CONFIG,
    luminaCaps: LUMINA_CAPS,
    luminaEffects: LUMINA_EFFECTS,
    luminaFamilies: LUMINA_FAMILIES,
    rarities: RARITIES,
    battleTierRules: BATTLE_TIER_RULES,
    trainerClasses: TRAINER_CLASSES,
    musicIntros: MUSIC_INTROS,
    handDrawnCreatures: new Set(Object.keys(HAND_DRAWN_CREATURES)),
    atlas: { ui: atlasFrameIds('ui'), trainers: atlasFrameIds('trainers'), characters: atlasFrameIds('characters') },
    tilesets: readAtlasJson('tiles').meta.tilesets,
    maps: ALL_MAPS,
    worldMaps: MAPS, // without the test maps
    scripts: SCRIPTS,
    texts: TEXTS,
    battleTexts: BATTLE_TEXTS,
    trainers: TRAINERS,
    trainerLuminas: TRAINER_LUMINAS,
    trainerLuminaShares: TRAINER_LUMINA_SHARES,
    glyphs,
  };
}
