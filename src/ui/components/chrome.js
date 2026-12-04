// "Carnet" interface style (docs/design/INTERFACE.md, sections 2 and 5): the pieces every
// out-of-battle screen is built from. A full screen has a title bar, content rows and a help
// bar; a window over the map is a panel.
//
//   y   0  title bar (dark label, light text), 16 px
//   y  24  content: rows of 16 px, 8 px margins, 7 rows at most
//   y 120  status line (only when the list keeps 6 rows)
//   y 132  dotted rule, then the help bar at y 136
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../engine/constants.js';
import { drawText } from '../../gfx/font.js';
import { getColor } from '../../gfx/palette.js';

export const MARGIN = 8;
export const GLYPH = 8;
export const TITLE_HEIGHT = 16;
export const CONTENT_TOP = 24;
export const ROW_HEIGHT = 16;
export const MAX_ROWS = 7;
export const STATUS_Y = 120;
export const RULE_Y = 132;
export const HELP_Y = 136;
/** Characters on a line between the two margins. */
export const LINE_COLUMNS = (SCREEN_WIDTH - 2 * MARGIN) / GLYPH;

const INK = 3;
const PAPER = 0;

export const textWidth = (text) => Array.from(text).length * GLYPH;

function fill(ctx, color, x, y, width, height) {
  ctx.fillStyle = getColor(color);
  ctx.fillRect(x, y, width, height);
}

/** Paper background of a full screen. */
export function clearScreen(ctx) {
  fill(ctx, PAPER, 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
}

/**
 * Title bar: a dark label across the top, `title` on the left and `right` (counter, page) on the
 * right, both in light text. A light line under it separates it from the content.
 */
export function drawTitleBar(ctx, title, right = '') {
  fill(ctx, INK, 0, 0, SCREEN_WIDTH, TITLE_HEIGHT - 2);
  fill(ctx, 2, 0, TITLE_HEIGHT - 2, SCREEN_WIDTH, 1);
  drawText(ctx, title, MARGIN, 3, PAPER);
  if (right) drawText(ctx, right, SCREEN_WIDTH - MARGIN - textWidth(right), 3, PAPER);
}

/** Page mark of a title bar: ◀2/6▶. */
export const pageMark = (page, count) => `◀${page}/${count}▶`;

/** Dotted rule, one pixel out of two, in the mid tone. */
export function drawRule(ctx, x, y, width) {
  ctx.fillStyle = getColor(2);
  for (let dx = 0; dx < width; dx += 2) ctx.fillRect(x + dx, y, 1, 1);
}

/**
 * Help bar: a dotted rule and one or two actions ('Ⓐ détail', 'Ⓑ retour'): the first on the
 * left margin, the second against the right margin.
 */
export function drawHelpBar(ctx, actions) {
  drawRule(ctx, MARGIN, RULE_Y, SCREEN_WIDTH - 2 * MARGIN);
  const [left, right] = actions;
  if (left) drawText(ctx, left, MARGIN, HELP_Y);
  if (right) drawText(ctx, right, SCREEN_WIDTH - MARGIN - textWidth(right), HELP_Y);
}

/** Status line above the help bar (warning, holder, prompt). */
export function drawStatusLine(ctx, text, color = INK) {
  drawText(ctx, text, MARGIN, STATUS_Y, color);
}

/**
 * Panel: a paper card with a thin rounded outline and a drop shadow on the right and bottom
 * (the last pixel column and row). `label`: dark tab on the top edge, text drawn in light.
 * Contents start at x + 8 and y + 8 (y + 12 under a label), like the windows they replace.
 */
export function drawPanel(ctx, x, y, width, height, { label = null } = {}) {
  const right = x + width - 2; // outline column
  const bottom = y + height - 2; // outline row
  fill(ctx, PAPER, x + 1, y + 1, width - 3, height - 3);
  // Shadow, one pixel right and below the outline.
  fill(ctx, 2, x + width - 1, y + 3, 1, height - 4);
  fill(ctx, 2, x + 3, y + height - 1, width - 4, 1);
  fill(ctx, 2, right, bottom, 1, 1);
  // Outline with cut corners.
  fill(ctx, INK, x + 2, y, width - 5, 1);
  fill(ctx, INK, x + 2, bottom, width - 5, 1);
  fill(ctx, INK, x, y + 2, 1, height - 5);
  fill(ctx, INK, right, y + 2, 1, height - 5);
  for (const [cornerX, cornerY] of [[x + 1, y + 1], [right - 1, y + 1], [x + 1, bottom - 1], [right - 1, bottom - 1]]) {
    fill(ctx, INK, cornerX, cornerY, 1, 1);
  }
  if (label) drawLabel(ctx, label, x + 6, y);
}

/** Dark tab with light text, 10 px high (panel labels). */
export function drawLabel(ctx, text, x, y) {
  fill(ctx, INK, x, y, textWidth(text) + 4, 10);
  drawText(ctx, text, x + 2, y + 1, PAPER);
}

/**
 * Highlighter behind the selected row of text drawn at `y`: a light-tone band from `x` over
 * `width` pixels, `height` at most 12 (2 px above the glyphs, 2 below).
 */
export function drawHighlight(ctx, x, y, width, height = 12) {
  fill(ctx, 1, x, y - 2, width, height);
}

/** Selected menu row: highlighter from `x` over `width`, ▶ 4 px further (the cursor column). */
export function drawSelection(ctx, x, y, width, rowHeight = ROW_HEIGHT) {
  drawHighlight(ctx, x, y, width, Math.min(12, rowHeight - 2));
  drawText(ctx, '▶', x + 4, y);
}

/** ▲ and ▼ in the right margin, beside the first (`top`) and last (`bottom`) visible rows. */
export function drawScrollMarks(ctx, { up, down, top, bottom, x = SCREEN_WIDTH - MARGIN + 1 }) {
  if (up) drawText(ctx, '▲', x, top);
  if (down) drawText(ctx, '▼', x, bottom);
}

/** Title bar text: capitals (docs/design/INTERFACE.md, section 2). */
export const titleText = (text) => text.toLocaleUpperCase('fr-FR');

/**
 * Detail screen of a list item: lines[0] in the title bar, the other lines (18 columns at most)
 * on the content rows, then the help bar.
 */
export function drawDetailScreen(ctx, lines, help = ['', 'Ⓑ retour']) {
  clearScreen(ctx);
  drawTitleBar(ctx, titleText(lines[0]));
  lines.slice(1).forEach((line, index) => drawText(ctx, line, MARGIN, CONTENT_TOP + index * ROW_HEIGHT));
  drawHelpBar(ctx, help);
}

/** Light text centred on the screen. */
export function drawCentered(ctx, text, y, color = INK) {
  drawText(ctx, text, Math.floor((SCREEN_WIDTH - textWidth(text)) / 2), y, color);
}
