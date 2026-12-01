// Link display shared by the summary page, the team links screen and the bag progression
// (docs/design/LIENS.md, section 7). Line builders are pure and return strings of at most
// LINK_LINE_WIDTH characters for framed windows; list rows use the 20 columns of the screen.
import { resolveTeamLinks } from '../battle/logic/links.js';
import { LINKS, LINKS_BY_ID, LINK_CATEGORIES, LINK_CONFIG, linkValue } from '../data/links.js';
import { drawSprite } from '../gfx/draw.js';
import { GLYPH_LEVEL, drawText } from '../gfx/font.js';
import { wrapParagraph } from './text-layout.js';

export const LINK_ROW_HEIGHT = 16;
export const LINK_LINE_WIDTH = 18; // inside a window frame
export const ACTIVE_MARK = '◆';
export const DESCRIPTION_LINES = 3;
const DIM_INK = 2;
const UNKNOWN = '???';

const definitionOf = (link) => LINKS_BY_ID[link.id] ?? null;
export const linkName = (link) => definitionOf(link)?.name ?? UNKNOWN;
export const linkShortName = (link) => definitionOf(link)?.shortName ?? UNKNOWN;
export const isMaxLevel = (link) => link.level >= LINK_CONFIG.maxLevel;
export const levelText = (level) => `${GLYPH_LEVEL}${String(level).padStart(2, ' ')}`;
export const bonusText = (id, level) => `+${linkValue(id, level)}%`;
const xpToNext = (level) => LINK_CONFIG.xpToNext[level - 1];

/** Left text and right text on one line of `width` characters. */
const spread = (left, right, width = LINK_LINE_WIDTH) => `${left}${right.padStart(width - Array.from(left).length, ' ')}`;

/** Active link ids of a creature; a creature outside the party has none. */
export function activeLinksOf(party, creature) {
  const index = party.indexOf(creature);
  return index < 0 ? [] : resolveTeamLinks(party)[index];
}

/**
 * Active links of the party, most shared first then in catalogue order:
 * [{ id, holders: [{ creature, link }] }].
 */
export function teamLinks(party) {
  const active = resolveTeamLinks(party);
  const byId = new Map();
  party.forEach((creature, index) => {
    for (const id of active[index]) {
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push({ creature, link: creature.links.find((entry) => entry.id === id) });
    }
  });
  const order = (id) => LINKS.indexOf(LINKS_BY_ID[id]);
  return [...byId].map(([id, holders]) => ({ id, holders }))
    .sort((a, b) => b.holders.length - a.holders.length || order(a.id) - order(b.id));
}

/** List row: cursor, category icon, short name, active mark, level, bonus (20 columns). */
export function drawLinkRow(ctx, link, y, { cursor = false, active = false, dim = false } = {}) {
  const ink = dim ? DIM_INK : undefined;
  const definition = definitionOf(link);
  if (cursor) drawText(ctx, '▶', 0, y);
  if (definition) drawSprite(ctx, 'ui', `link/${definition.category}`, 8, y);
  drawText(ctx, linkShortName(link), 16, y, ink);
  if (active) drawText(ctx, ACTIVE_MARK, 88, y);
  drawText(ctx, levelText(link.level), 96, y, ink);
  drawText(ctx, (definition ? bonusText(link.id, link.level) : '-').padStart(4, ' '), 128, y, ink);
}

/** Detail of a link (8 lines): name, category and state, description, level and XP. */
export function linkDetailLines(link, active) {
  const definition = definitionOf(link);
  if (!definition) return [UNKNOWN, 'Lien inconnu.'];
  const description = wrapParagraph(definition.description, LINK_LINE_WIDTH);
  while (description.length < DESCRIPTION_LINES) description.push('');
  const max = isMaxLevel(link);
  return [
    definition.name,
    spread(LINK_CATEGORIES[definition.category], active ? 'actif' : 'inactif'),
    ...description,
    spread(`${levelText(link.level)}  bonus`, bonusText(link.id, link.level)),
    spread('XP', max ? 'MAX' : `${link.xp}/${xpToNext(link.level)}`),
    max ? 'Niveau maximal' : spread('Niveau suiv.', bonusText(link.id, link.level + 1)),
  ];
}

/** Before/after preview of an XP item on a link (5 lines). Does not change the link. */
export function linkPreviewLines(link, amount) {
  const after = { ...link };
  let xp = after.xp + amount;
  while (!isMaxLevel(after) && xp >= xpToNext(after.level)) {
    xp -= xpToNext(after.level);
    after.level += 1;
  }
  const lost = isMaxLevel(after) ? xp : 0;
  after.xp = isMaxLevel(after) ? 0 : xp;
  const levelLine = (label, entry) => spread(`${label.padEnd(8, ' ')}${levelText(entry.level)}`, bonusText(entry.id, entry.level));
  const xpLine = (entry, lostXp = 0) => spread('XP', isMaxLevel(entry) ? (lostXp > 0 ? `MAX (${lostXp} perdus)` : 'MAX') : `${entry.xp}/${xpToNext(entry.level)}`);
  return [linkName(link), levelLine('Avant', link), xpLine(link), levelLine('Après', after), xpLine(after, lost)];
}

/** Holder row of the team links screen: name, level, bonus (19 columns). */
export function holderLine(name, link) {
  return `${name.padEnd(10, ' ')} ${levelText(link.level)} ${bonusText(link.id, link.level).padStart(4, ' ')}`;
}
