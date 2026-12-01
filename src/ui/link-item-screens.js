// Bag progression with a link XP item (docs/design/LIENS.md, section 7): choice of the link, then
// a before/after preview shown above the confirmation dialog.
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { hooks } from '../overworld/hooks.js';
import {
  LINK_ROW_HEIGHT, activeLinksOf, drawLinkRow, isMaxLevel, linkPreviewLines,
} from './link-widgets.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import { drawWindowFrame } from './window-frame.js';

const FOOTER_Y = 128;
export const MAX_LEVEL_MESSAGE = 'Niveau maximal.';
/** OUI/NON window inside the dialog box, right of the short question, so the preview stays visible. */
export const LINK_CHOICE_BOX = { x: 112, y: 100 };

/** Resolves with the chosen link index, or null on B. Links at the max level are refused. */
export class LinkChoiceScreen extends PromiseScene {
  constructor(party, creature, item) {
    super();
    this.creature = creature;
    this.item = item;
    this.active = activeLinksOf(party, creature);
    this.index = Math.max(0, creature.links.findIndex((link) => !isMaxLevel(link)));
    this.error = null;
  }

  update(dt, input) {
    const previous = this.index;
    this.index = moveCursor(this.index, this.creature.links.length, input);
    if (previous !== this.index) {
      this.error = null;
      hooks.playSfx('cursor');
    }
    if (input.justPressed('a')) {
      hooks.playSfx('confirm');
      if (isMaxLevel(this.creature.links[this.index])) this.error = MAX_LEVEL_MESSAGE;
      else this.done(this.index);
    } else if (input.justPressed('b')) {
      this.done(null);
    }
  }

  render(ctx) {
    ctx.fillStyle = getColor(0);
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    drawText(ctx, 'Quel lien ?', 0, 0);
    this.creature.links.forEach((link, index) => {
      drawLinkRow(ctx, link, LINK_ROW_HEIGHT * (index + 1), {
        cursor: index === this.index, active: this.active.includes(link.id), dim: isMaxLevel(link),
      });
    });
    drawText(ctx, this.error ?? `${this.item.name} +${this.item.use.params.amount} XP`, 0, FOOTER_Y);
  }
}

/** Before/after window drawn under the confirmation dialog; closed by the caller. */
export class LinkPreviewScene extends PromiseScene {
  constructor(link, amount) {
    super();
    this.lines = linkPreviewLines(link, amount);
  }

  render(ctx) {
    ctx.fillStyle = getColor(0);
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    drawWindowFrame(ctx, 0, 0, SCREEN_WIDTH, 96);
    this.lines.forEach((line, index) => drawText(ctx, line, 8, 8 + index * LINK_ROW_HEIGHT));
  }
}

export function chooseLink(manager, party, creature, item) {
  return manager.push(new LinkChoiceScreen(party, creature, item)).promise;
}
