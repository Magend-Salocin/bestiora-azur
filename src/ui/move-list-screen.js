// Lists a creature's moves with the details of the selected one (type, power, accuracy, PP).
// Used to forget a move for a new one, and to pick the move of a PP item.
// Resolves with the chosen slot (0-3), or null on B. With `newMove`, it is shown last (not selectable).
// Layout: docs/design/INTERFACE.md (title bar, highlighted rows, detail panel, help bar).
import { MOVES_BY_ID } from '../data/moves.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { creatureName } from './creature-widgets.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import { wrapParagraph } from './text-layout.js';
import {
  LINE_COLUMNS, MARGIN, clearScreen, drawHelpBar, drawPanel, drawSelection, drawTitleBar, titleText,
} from './components/chrome.js';
import { ROW_BAND } from './components/scroll-list.js';
import { hooks } from '../overworld/hooks.js';

const CATEGORY_LABELS = { physical: 'PHYS.', special: 'SPÉC.', status: 'STAT.' };
const FIRST_ROW_Y = 22;
const ROW_STEP = 12;
const DETAIL = { y: 82, height: 48 };

export class MoveListScreen extends PromiseScene {
  constructor(creature, { newMove = null, title = null } = {}) {
    super();
    this.creature = creature;
    this.newMove = newMove;
    this.title = title ?? creatureName(creature);
    this.index = 0;
  }

  get rows() {
    const rows = this.creature.moves.map((slot) => ({ id: slot.id, pp: slot.pp, maxPp: slot.maxPp }));
    if (this.newMove) rows.push({ id: this.newMove, pp: MOVES_BY_ID[this.newMove].pp, maxPp: MOVES_BY_ID[this.newMove].pp, isNew: true });
    return rows;
  }

  update(dt, input) {
    const previous = this.index;
    this.index = moveCursor(this.index, this.rows.length, input);
    if (previous !== this.index) hooks.playSfx('cursor');
    if (input.justPressed('a') && !this.rows[this.index].isNew) this.done(this.index);
    else if (input.justPressed('b')) this.done(null);
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, titleText(this.title).slice(0, LINE_COLUMNS));
    this.rows.forEach((row, index) => {
      const y = FIRST_ROW_Y + index * ROW_STEP;
      if (index === this.index) drawSelection(ctx, ROW_BAND.x, y, ROW_BAND.width, ROW_STEP + 2);
      drawText(ctx, MOVES_BY_ID[row.id].name, 16, y, row.isNew ? 2 : 3);
      if (row.isNew) drawText(ctx, 'NEW', 128, y, 2);
    });

    const row = this.rows[this.index];
    const move = MOVES_BY_ID[row.id];
    drawPanel(ctx, 0, DETAIL.y, 160, DETAIL.height, { label: `${CATEGORY_LABELS[move.category]} PRÉC. ${move.accuracy ?? '-'}` });
    drawSprite(ctx, 'ui', `type/${move.type}`, MARGIN, DETAIL.y + 13);
    drawText(ctx, `P${String(move.power > 0 ? move.power : '-').padStart(4, ' ')}`, 36, DETAIL.y + 12);
    drawText(ctx, `PP${`${row.pp}/${row.maxPp}`.padStart(6, ' ')}`, 88, DETAIL.y + 12);
    wrapParagraph(move.description, LINE_COLUMNS).slice(0, 2).forEach((line, index) => drawText(ctx, line, MARGIN, DETAIL.y + 24 + index * 11));
    drawHelpBar(ctx, row.isNew ? ['', 'Ⓑ retour'] : ['Ⓐ choisir', 'Ⓑ retour']);
  }
}

export function chooseMoveSlot(manager, creature, options) {
  return manager.push(new MoveListScreen(creature, options)).promise;
}
