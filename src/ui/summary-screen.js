// Creature summary, 6 pages: (1) identity and XP, (2) description, (3) stats, (4) moves, (5) links,
// (6) Luminas. Left/right: page. Up/down: previous/next creature. On pages 4 to 6, A selects a move,
// a link or a Lumina to read its details (up/down then browse them, B goes back). B closes.
// Layout: docs/design/INTERFACE.md (title bar with the name and the page, labelled panels).
import { configStatus, equippedLuminas } from '../battle/logic/luminas.js';
import { CREATURES_BY_ID } from '../data/creatures.js';
import { getGameState } from '../state/game-state.js';
import { expForLevel } from '../data/formulas.js';
import { MOVES_BY_ID } from '../data/moves.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import {
  CONTENT_TOP, MARGIN, ROW_HEIGHT, clearScreen, drawDetailScreen, drawHelpBar, drawHighlight, drawPanel,
  drawStatusLine, drawTitleBar, pageMark, titleText,
} from './components/chrome.js';
import { creatureName, drawHpBar, drawLevel, drawStatus, hpText } from './creature-widgets.js';
import {
  ACTIVE_MARK, activeLinksOf, drawLinkRow, linkDetailLines,
} from './link-widgets.js';
import {
  LUMINA_VISIBLE_ROWS, MASTERED_MARK, drawLuminaRow, luminaDetailLines, pointsText,
} from './lumina-widgets.js';
import { PromiseScene, scrollOffset } from './menu-cursor.js';
import { wrapParagraph } from './text-layout.js';

const PAGES = 6;
const MOVES_PAGE = 3;
export const LINKS_PAGE = 4;
export const LUMINAS_PAGE = 5;
/** Luminas visible on page 6: the status line (points) takes the seventh row. */
const LUMINA_ROWS = LUMINA_VISIBLE_ROWS - 1;
const STATS = [['atk', 'Attaque'], ['def', 'Défense'], ['spa', 'Att. Spé.'], ['spd', 'Déf. Spé.'], ['spe', 'Vitesse']];
const PAGE_HELP = ['◀▶ page', 'Ⓑ retour'];
const BROWSE_HELP = ['▲▼ autre', 'Ⓑ retour'];
/** Full-width panel under the title bar, ending above the help bar. */
const PANEL = { x: 0, y: 20, width: 160, height: 110 };
const PANEL_TEXT_Y = PANEL.y + 14;
const PANEL_LINE = 16;
const MOVE_LINE = 11;

export class SummaryScreen extends PromiseScene {
  /**
   * options: { party, state } — the player's party, to show which links are active (none in a
   * box), and the game state for the Lumina collection.
   */
  constructor(creatures, index = 0, { party = [], state = getGameState() } = {}) {
    super();
    this.creatures = creatures;
    this.index = index;
    this.party = party;
    this.state = state;
    this.page = 0;
    this.moveCursor = null;
    this.linkCursor = null;
    this.luminaCursor = null;
    this.luminaOffset = 0;
  }

  get creature() {
    return this.creatures[this.index];
  }

  update(dt, input) {
    if (this.luminaCursor !== null) {
      const count = equippedLuminas(this.creature).length;
      if (input.repeat('up')) this.luminaCursor = (this.luminaCursor + count - 1) % count;
      if (input.repeat('down')) this.luminaCursor = (this.luminaCursor + 1) % count;
      this.luminaOffset = scrollOffset(this.luminaOffset, this.luminaCursor, LUMINA_ROWS);
      if (input.justPressed('b')) this.luminaCursor = null;
      return;
    }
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
    if (input.repeat('up') || input.repeat('down')) this.luminaOffset = 0;
    if (input.justPressed('a') && this.page === MOVES_PAGE) this.moveCursor = 0;
    if (input.justPressed('a') && this.page === LINKS_PAGE && this.creature.links?.length) this.linkCursor = 0;
    if (input.justPressed('a') && this.page === LUMINAS_PAGE && equippedLuminas(this.creature).length) this.luminaCursor = this.luminaOffset;
    if (input.justPressed('b')) this.done(null);
  }

  render(ctx) {
    const creature = this.creature;
    const species = CREATURES_BY_ID[creature.species];
    if (this.page === LINKS_PAGE && this.linkCursor !== null) {
      const link = creature.links[this.linkCursor];
      drawDetailScreen(ctx, linkDetailLines(link, activeLinksOf(this.party, creature).includes(link.id)), BROWSE_HELP);
      return;
    }
    if (this.page === LUMINAS_PAGE && this.luminaCursor !== null) {
      drawDetailScreen(ctx, luminaDetailLines(this.state, equippedLuminas(creature)[this.luminaCursor]), BROWSE_HELP);
      return;
    }
    clearScreen(ctx);
    drawTitleBar(ctx, titleText(creatureName(creature)), pageMark(this.page + 1, PAGES));
    if (this.page === 0) this.renderIdentity(ctx, creature, species);
    else if (this.page === 1) this.renderDescription(ctx, species);
    else if (this.page === 2) this.renderStats(ctx, creature);
    else if (this.page === MOVES_PAGE) this.renderMoves(ctx, creature);
    else if (this.page === LINKS_PAGE) this.renderLinks(ctx, creature);
    else this.renderLuminas(ctx, creature);
  }

  renderIdentity(ctx, creature, species) {
    drawSprite(ctx, 'creatures', `${creature.species}/front`, MARGIN, 20);
    drawText(ctx, `No ${String(species.number).padStart(3, '0')}`, 72, 26);
    drawLevel(ctx, creature.level, 72, 40);
    drawStatus(ctx, creature.status, 112, 41);
    species.types.forEach((type, index) => drawSprite(ctx, 'ui', `type/${type}`, 72 + index * 24, 54));
    drawPanel(ctx, 0, 72, 160, 58, { label: 'SUIVI' });
    drawHpBar(ctx, MARGIN, 88, creature.hp, creature.stats.hp);
    drawText(ctx, hpText(creature.hp, creature.stats.hp), 88, 86);
    const next = creature.level >= 100 ? 0 : expForLevel(species.growth, creature.level + 1) - creature.exp;
    drawText(ctx, `D.O.${(creature.originalTrainer ?? '-').padStart(14, ' ')}`, MARGIN, 97);
    drawText(ctx, `XP${String(creature.exp).padStart(16, ' ')}`, MARGIN, 107);
    drawText(ctx, `Suivant${String(next).padStart(11, ' ')}`, MARGIN, 117);
    drawHelpBar(ctx, PAGE_HELP);
  }

  renderDescription(ctx, species) {
    drawPanel(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, { label: 'NOTES' });
    wrapParagraph(species.description, 18).forEach((line, index) => drawText(ctx, line, MARGIN, PANEL_TEXT_Y + index * PANEL_LINE));
    drawHelpBar(ctx, PAGE_HELP);
  }

  renderStats(ctx, creature) {
    drawPanel(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, { label: 'STATS' });
    const rows = [['PV', `${creature.hp}/${creature.stats.hp}`], ...STATS.map(([key, label]) => [label, String(creature.stats[key])])];
    rows.forEach(([label, value], index) => {
      const y = PANEL_TEXT_Y + index * PANEL_LINE;
      drawText(ctx, label, MARGIN, y);
      drawText(ctx, value.padStart(7, ' '), 96, y);
    });
    drawHelpBar(ctx, PAGE_HELP);
  }

  renderMoves(ctx, creature) {
    drawPanel(ctx, 0, 20, 160, 60, { label: 'ATTAQUES' });
    const selected = this.moveCursor ?? 0;
    creature.moves.forEach((slot, index) => {
      const y = 33 + index * MOVE_LINE;
      if (index === this.moveCursor) {
        drawHighlight(ctx, 4, y, 150, 11);
        drawText(ctx, '▶', MARGIN, y);
      }
      drawText(ctx, MOVES_BY_ID[slot.id].name, 16, y);
    });
    const slot = creature.moves[selected];
    drawPanel(ctx, 0, 82, 160, 48);
    if (slot) {
      const move = MOVES_BY_ID[slot.id];
      drawSprite(ctx, 'ui', `type/${move.type}`, MARGIN, 91);
      drawText(ctx, `P${String(move.power > 0 ? move.power : '-').padStart(4, ' ')}`, 36, 90);
      drawText(ctx, `PP${`${slot.pp}/${slot.maxPp}`.padStart(6, ' ')}`, 88, 90);
      wrapParagraph(move.description, 18).slice(0, 2).forEach((line, index) => drawText(ctx, line, MARGIN, 104 + index * 12));
    }
    drawHelpBar(ctx, this.moveCursor === null ? ['Ⓐ choisir', '◀▶ page'] : BROWSE_HELP);
  }

  renderLinks(ctx, creature) {
    const active = activeLinksOf(this.party, creature);
    (creature.links ?? []).forEach((link, index) => {
      drawLinkRow(ctx, link, CONTENT_TOP + index * ROW_HEIGHT, { active: active.includes(link.id) });
    });
    drawHelpBar(ctx, [`${ACTIVE_MARK} actif`, 'Ⓐ voir']);
  }

  renderLuminas(ctx, creature) {
    const ids = equippedLuminas(creature);
    ids.slice(this.luminaOffset, this.luminaOffset + LUMINA_ROWS).forEach((id, row) => {
      drawLuminaRow(ctx, this.state, id, CONTENT_TOP + row * ROW_HEIGHT);
    });
    if (ids.length === 0) drawText(ctx, 'Aucune Lumina.', MARGIN, CONTENT_TOP, 2);
    if (this.luminaOffset + LUMINA_ROWS < ids.length) drawText(ctx, '▼', 153, CONTENT_TOP + (LUMINA_ROWS - 1) * ROW_HEIGHT);
    const over = configStatus(creature) === 'over_capacity';
    drawStatusLine(ctx, over ? `Dépassé ${pointsText(creature)}` : `Points ${pointsText(creature)}`);
    drawHelpBar(ctx, [`${MASTERED_MARK} maîtrisée`, 'Ⓐ voir']);
  }
}

export function showSummary(manager, creatures, index, options) {
  return manager.push(new SummaryScreen(creatures, index, options)).promise;
}
