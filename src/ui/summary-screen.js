// Creature summary, 5 pages: (1) identity and XP, (2) description, (3) stats, (4) moves, (5) links.
// Left/right: page. Up/down: previous/next creature. On pages 4 and 5, A selects a move or a link
// to read its details (up/down then browse them, B goes back). B closes.
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { CREATURES_BY_ID } from '../data/creatures.js';
import { expForLevel } from '../data/formulas.js';
import { MOVES_BY_ID } from '../data/moves.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { creatureName, drawHpBar, drawLevel, drawStatus, hpText } from './creature-widgets.js';
import {
  ACTIVE_MARK, LINK_ROW_HEIGHT, activeLinksOf, drawLinkRow, linkDetailLines,
} from './link-widgets.js';
import { PromiseScene } from './menu-cursor.js';
import { wrapParagraph } from './text-layout.js';
import { drawWindowFrame } from './window-frame.js';

const PAGES = 5;
const MOVES_PAGE = 3;
export const LINKS_PAGE = 4;
const STATS = [['atk', 'ATTAQUE'], ['def', 'DÉFENSE'], ['spa', 'ATT. SPÉ.'], ['spd', 'DÉF. SPÉ.'], ['spe', 'VITESSE']];

export class SummaryScreen extends PromiseScene {
  /** options: { party } — the player's party, to show which links are active (none in a box). */
  constructor(creatures, index = 0, { party = [] } = {}) {
    super();
    this.creatures = creatures;
    this.index = index;
    this.party = party;
    this.page = 0;
    this.moveCursor = null;
    this.linkCursor = null;
  }

  get creature() {
    return this.creatures[this.index];
  }

  update(dt, input) {
    if (this.linkCursor !== null) {
      const count = this.creature.links?.length ?? 0;
      if (input.repeat('up')) this.linkCursor = (this.linkCursor + count - 1) % count;
      if (input.repeat('down')) this.linkCursor = (this.linkCursor + 1) % count;
      if (input.justPressed('b')) this.linkCursor = null;
      return;
    }
    if (this.moveCursor !== null) {
      const count = this.creature.moves.length;
      if (input.repeat('up')) this.moveCursor = (this.moveCursor + count - 1) % count;
      if (input.repeat('down')) this.moveCursor = (this.moveCursor + 1) % count;
      if (input.justPressed('b')) this.moveCursor = null;
      return;
    }
    if (input.repeat('left')) this.page = (this.page + PAGES - 1) % PAGES;
    if (input.repeat('right')) this.page = (this.page + 1) % PAGES;
    if (input.repeat('up')) this.index = (this.index + this.creatures.length - 1) % this.creatures.length;
    if (input.repeat('down')) this.index = (this.index + 1) % this.creatures.length;
    if (input.justPressed('a') && this.page === MOVES_PAGE) this.moveCursor = 0;
    if (input.justPressed('a') && this.page === LINKS_PAGE && this.creature.links?.length) this.linkCursor = 0;
    if (input.justPressed('b')) this.done(null);
  }

  render(ctx) {
    const creature = this.creature;
    const species = CREATURES_BY_ID[creature.species];
    ctx.fillStyle = getColor(0);
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    drawText(ctx, `${this.page + 1}/${PAGES}`, 128, 0);
    if (this.page === 0) this.renderIdentity(ctx, creature, species);
    else if (this.page === 1) this.renderDescription(ctx, creature, species);
    else if (this.page === 2) this.renderStats(ctx, creature);
    else if (this.page === MOVES_PAGE) this.renderMoves(ctx, creature);
    else if (this.linkCursor === null) this.renderLinks(ctx, creature);
    else this.renderLinkDetail(ctx, creature);
  }

  renderLinks(ctx, creature) {
    drawText(ctx, creatureName(creature), 0, 0);
    const active = activeLinksOf(this.party, creature);
    (creature.links ?? []).forEach((link, index) => {
      drawLinkRow(ctx, link, LINK_ROW_HEIGHT * (index + 1), { active: active.includes(link.id) });
    });
    drawText(ctx, `${ACTIVE_MARK} actif  A : détails`, 0, 128);
  }

  renderLinkDetail(ctx, creature) {
    const link = creature.links[this.linkCursor];
    drawWindowFrame(ctx, 0, 8, SCREEN_WIDTH, 136);
    const active = activeLinksOf(this.party, creature).includes(link.id);
    linkDetailLines(link, active).forEach((line, index) => drawText(ctx, line, 8, 16 + index * LINK_ROW_HEIGHT));
  }

  renderIdentity(ctx, creature, species) {
    drawSprite(ctx, 'creatures', `${creature.species}/front`, 4, 8);
    drawText(ctx, `No ${String(species.number).padStart(3, '0')}`, 64, 10);
    drawText(ctx, creatureName(creature), 64, 22);
    drawLevel(ctx, creature.level, 64, 34);
    drawStatus(ctx, creature.status, 104, 35);
    species.types.forEach((type, index) => drawSprite(ctx, 'ui', `type/${type}`, 64 + index * 24, 46));
    drawWindowFrame(ctx, 0, 64, SCREEN_WIDTH, 80);
    drawHpBar(ctx, 8, 76, creature.hp, creature.stats.hp);
    drawText(ctx, hpText(creature.hp, creature.stats.hp), 72, 74);
    drawText(ctx, `D.O. ${creature.originalTrainer ?? '-'}`, 8, 88);
    drawText(ctx, `XP ${creature.exp}`, 8, 104);
    const next = creature.level >= 100 ? 0 : expForLevel(species.growth, creature.level + 1) - creature.exp;
    drawText(ctx, `Niv. suivant ${next}`, 8, 120);
  }

  renderDescription(ctx, creature, species) {
    drawWindowFrame(ctx, 0, 8, SCREEN_WIDTH, 136);
    drawText(ctx, creatureName(creature), 8, 16);
    drawText(ctx, wrapParagraph(species.description).join('\n'), 8, 40);
  }

  renderStats(ctx, creature) {
    drawWindowFrame(ctx, 0, 8, SCREEN_WIDTH, 136);
    drawText(ctx, creatureName(creature), 8, 16);
    drawText(ctx, 'PV', 8, 36);
    drawText(ctx, `${creature.hp}/${creature.stats.hp}`.padStart(7, ' '), 96, 36);
    STATS.forEach(([key, label], index) => {
      const y = 54 + index * 16;
      drawText(ctx, label, 8, y);
      drawText(ctx, String(creature.stats[key]).padStart(7, ' '), 96, y);
    });
  }

  renderMoves(ctx, creature) {
    drawWindowFrame(ctx, 0, 8, SCREEN_WIDTH, 72);
    creature.moves.forEach((slot, index) => {
      const move = MOVES_BY_ID[slot.id];
      const y = 16 + index * 14;
      if (index === this.moveCursor) drawText(ctx, '▶', 8, y);
      drawText(ctx, move.name, 16, y);
      drawText(ctx, `${slot.pp}/${slot.maxPp}`.padStart(5, ' '), 112, y + 6);
    });
    drawWindowFrame(ctx, 0, 80, SCREEN_WIDTH, 64);
    const slot = creature.moves[this.moveCursor ?? 0];
    if (!slot) return;
    const move = MOVES_BY_ID[slot.id];
    drawSprite(ctx, 'ui', `type/${move.type}`, 8, 88);
    drawText(ctx, `P ${move.power > 0 ? move.power : '-'}`, 40, 88);
    drawText(ctx, `PR ${move.accuracy ?? '-'}`, 96, 88);
    if (this.moveCursor === null) drawText(ctx, 'A : détails', 8, 112);
    else drawText(ctx, wrapParagraph(move.description).join('\n'), 8, 104);
  }
}

export function showSummary(manager, creatures, index, options) {
  return manager.push(new SummaryScreen(creatures, index, options)).promise;
}
