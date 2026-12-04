// Lumina display shared by the collection, the equipment screen and the summary page
// (docs/design/LUMINAS.md, section 8). Line builders are pure: detail lines have at most
// LUMINA_LINE_WIDTH characters (inside a window frame), list rows use the 20 columns of the screen.
import {
  configStatus, equippedLuminas, holderOf, isMastered, luminaCapacity, luminaCost, luminaEntry, ownedCreatures,
} from '../battle/logic/luminas.js';
import { LUMINAS, LUMINAS_BY_ID, LUMINA_FAMILIES, masteryThreshold } from '../data/luminas.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { creatureName } from './creature-widgets.js';
import { wrapParagraph } from './text-layout.js';

export const LUMINA_ROW_HEIGHT = 16;
export const LUMINA_VISIBLE_ROWS = 7;
export const LUMINA_LINE_WIDTH = 18;
export const MASTERED_MARK = '★';
export const LEARNING_MARK = '○';
export const OVER_MARK = '!';
const DESCRIPTION_LINES = 3;
const DIM_INK = 2;
const UNKNOWN = '???';

const spread = (left, right, width = LUMINA_LINE_WIDTH) => `${left}${right.padStart(width - Array.from(left).length, ' ')}`;

/** Known and enabled definition, or null. */
const definitionOf = (id) => (LUMINAS_BY_ID[id]?.enabled ? LUMINAS_BY_ID[id] : null);

/** Owned Luminas of the collection, in catalogue order. */
export function collectionIds(state) {
  return LUMINAS.filter((definition) => definition.enabled && luminaEntry(state, definition.id)).map((definition) => definition.id);
}

/** « 12/80 »: owned and enabled Luminas over the catalogue. */
export function collectionCountText(state) {
  return `${collectionIds(state).length}/${LUMINAS.filter((definition) => definition.enabled).length}`;
}

/** « 32/47 », followed by « ! » when over capacity (decision B6). */
export function pointsText(creature) {
  const over = configStatus(creature) === 'over_capacity';
  return `${luminaCost(creature)}/${luminaCapacity(creature)}${over ? ` ${OVER_MARK}` : ''}`;
}

/** List row: cursor, family icon, short name, mastery mark, cost (20 columns). */
export function drawLuminaRow(ctx, state, id, y, { cursor = false, dim = false } = {}) {
  const definition = definitionOf(id);
  const ink = dim || !definition ? DIM_INK : undefined;
  if (cursor) drawText(ctx, '▶', 0, y);
  if (definition) drawSprite(ctx, 'ui', `lumina/${definition.family}`, 8, y);
  drawText(ctx, definition?.shortName ?? UNKNOWN, 16, y, ink);
  if (definition && luminaEntry(state, id)) drawText(ctx, isMastered(state, id) ? MASTERED_MARK : LEARNING_MARK, 104, y);
  drawText(ctx, (definition ? String(definition.cost) : '-').padStart(3, ' '), 128, y, ink);
}

/** Who carries a Lumina: the holder of an unmastered one, the number of holders once mastered. */
export function holderText(state, id) {
  if (!isMastered(state, id)) {
    const holder = holderOf(state, id);
    return holder ? creatureName(holder) : '-';
  }
  const count = ownedCreatures(state).filter((creature) => equippedLuminas(creature).includes(id)).length;
  return count > 0 ? `×${count}` : '-';
}

/** Detail of a Lumina (8 lines): name, family and cost, description, bonus, mastery, holder. */
export function luminaDetailLines(state, id) {
  const definition = definitionOf(id);
  if (!definition) return [UNKNOWN, 'Lumina inconnue.'];
  const description = wrapParagraph(definition.description, LUMINA_LINE_WIDTH);
  while (description.length < DESCRIPTION_LINES) description.push('');
  const mastery = isMastered(state, id) ? MASTERED_MARK : `${luminaEntry(state, id)?.xp ?? 0}/${masteryThreshold(id)}`;
  return [
    definition.name,
    spread(LUMINA_FAMILIES[definition.family], `coût ${definition.cost}`),
    ...description,
    spread('Bonus', `+${definition.value}%`),
    spread('Maîtrise', mastery),
    spread('Portée', holderText(state, id)),
  ];
}
