// Vertical list in a panel, with scrolling, highlighter and ▶ cursor, ▲ ▼ when more rows exist.
// Result: { value: index } on A, { value: null } on B (when cancellable).
import { TILE } from '../../engine/constants.js';
import { drawText } from '../../gfx/font.js';
import { moveCursor, scrollOffset } from '../menu-cursor.js';
import { drawPanel, drawSelection } from './chrome.js';
import { hooks } from '../../overworld/hooks.js';

export class ListMenu {
  /**
   * items: [{ label, detail?, disabled? }] — `detail` is drawn right-aligned on the next line.
   * options: { x, y, width, rows (visible), rowHeight, cancellable, index, onChange(index),
   *   framed (false: rows on the paper of a full screen), detailInline (detail on the label line) }
   */
  constructor(items, {
    x = 0, y = 0, width = 160, rows = Math.min(items.length, 6), rowHeight = 16, cancellable = true, index = 0, onChange = null,
    framed = true, detailInline = rowHeight < 16,
  } = {}) {
    this.items = items;
    this.x = x;
    this.y = y;
    this.width = width;
    this.rows = Math.max(1, rows);
    this.rowHeight = rowHeight;
    this.cancellable = cancellable;
    this.index = Math.min(index, Math.max(0, items.length - 1));
    this.offset = scrollOffset(0, this.index, this.rows);
    this.onChange = onChange;
    this.framed = framed;
    this.detailInline = detailInline;
  }

  get height() {
    return Math.ceil((this.rows * this.rowHeight + TILE) / TILE) * TILE + TILE;
  }

  update(dt, input) {
    const previous = this.index;
    if (this.items.length > 0) {
      this.index = moveCursor(this.index, this.items.length, input, { wrap: this.items.length <= this.rows });
      this.offset = scrollOffset(this.offset, this.index, this.rows);
    }
    if (previous !== this.index) {
      hooks.playSfx('cursor');
      this.onChange?.(this.index);
    }
    if (input.justPressed('a') && this.items.length > 0 && !this.items[this.index].disabled) {
      hooks.playSfx('confirm');
      return { value: this.index };
    }
    if (input.justPressed('b') && this.cancellable) {
      hooks.playSfx('cancel');
      return { value: null };
    }
    return undefined;
  }

  render(ctx) {
    if (this.framed) drawPanel(ctx, this.x, this.y, this.width, this.height);
    const visible = this.items.slice(this.offset, this.offset + this.rows);
    visible.forEach((item, row) => {
      const index = this.offset + row;
      const y = this.y + TILE + row * this.rowHeight;
      if (index === this.index) drawSelection(ctx, this.x + TILE - 4, y, this.width - 2 * TILE + 5, this.rowHeight);
      drawText(ctx, item.label, this.x + 2 * TILE, y, item.disabled ? 2 : 3);
      if (item.detail) {
        const detailX = this.x + this.width - TILE - Array.from(item.detail).length * 8;
        drawText(ctx, item.detail, detailX, y + (this.detailInline ? 0 : 8));
      }
    });
    const markX = this.x + this.width - TILE + 1;
    if (this.offset > 0) drawText(ctx, '▲', markX, this.y + TILE);
    if (this.offset + this.rows < this.items.length) drawText(ctx, '▼', markX, this.y + TILE + (this.rows - 1) * this.rowHeight);
  }
}
