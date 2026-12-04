// Scrolling list of a full screen (docs/design/INTERFACE.md, section 2): rows of 16 px from
// CONTENT_TOP, the selected row under the highlighter, ▲ ▼ when rows are hidden.
import { hooks } from '../../overworld/hooks.js';
import { moveCursor, scrollOffset } from '../menu-cursor.js';
import {
  CONTENT_TOP, MAX_ROWS, ROW_HEIGHT, drawHighlight, drawScrollMarks,
} from './chrome.js';

/** Highlighter of a list row: 4 px wider than the margins on each side. */
export const ROW_BAND = { x: 4, width: 152 };

export class ScrollList {
  /** options: { rows (visible), top (y of the first row) } */
  constructor(items = [], { rows = MAX_ROWS, top = CONTENT_TOP } = {}) {
    this.items = items;
    this.rows = rows;
    this.top = top;
    this.index = 0;
    this.offset = 0;
  }

  get selected() {
    return this.items[this.index] ?? null;
  }

  get empty() {
    return this.items.length === 0;
  }

  /** Replaces the items, keeping the cursor on `index` (clamped). */
  setItems(items, index = this.index) {
    this.items = items;
    this.index = Math.max(0, Math.min(index, items.length - 1));
    this.offset = scrollOffset(Math.min(this.offset, this.index), this.index, this.rows);
  }

  /** Moves the cursor; wraps when every row is visible. Plays the cursor sound when it moved. */
  update(input) {
    if (this.empty) return;
    const previous = this.index;
    this.index = moveCursor(this.index, this.items.length, input, { wrap: this.items.length <= this.rows });
    this.offset = scrollOffset(this.offset, this.index, this.rows);
    if (previous !== this.index) hooks.playSfx('cursor');
  }

  /** y of a visible row (0 = first visible). */
  rowY(row) {
    return this.top + row * ROW_HEIGHT;
  }

  /** drawRow(item, y, { selected, index }) draws one row; `cursor: false` hides the highlighter. */
  render(ctx, drawRow, { cursor = true } = {}) {
    this.items.slice(this.offset, this.offset + this.rows).forEach((item, row) => {
      const index = this.offset + row;
      const y = this.rowY(row);
      const selected = cursor && index === this.index;
      if (selected) drawHighlight(ctx, ROW_BAND.x, y, ROW_BAND.width);
      drawRow(item, y, { selected, index });
    });
    drawScrollMarks(ctx, {
      up: this.offset > 0,
      down: this.offset + this.rows < this.items.length,
      top: this.rowY(0),
      bottom: this.rowY(this.rows - 1),
    });
  }
}
