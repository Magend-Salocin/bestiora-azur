// Bag progression with a link XP item (docs/design/LIENS.md, section 7): choice of the link, then
// a before/after preview shown above the confirmation dialog. Layout: docs/design/INTERFACE.md.
import { drawText } from '../gfx/font.js';
import { hooks } from '../overworld/hooks.js';
import {
  activeLinksOf, drawLinkRow, isMaxLevel, linkPreviewLines,
} from './link-widgets.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import {
  CONTENT_TOP, MARGIN, ROW_HEIGHT, clearScreen, drawHelpBar, drawHighlight, drawTitleBar, titleText,
} from './components/chrome.js';
import { ROW_BAND } from './components/scroll-list.js';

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
    clearScreen(ctx);
    drawTitleBar(ctx, 'QUEL LIEN ?', `+${this.item.use.params.amount} XP`);
    this.creature.links.forEach((link, index) => {
      const y = CONTENT_TOP + index * ROW_HEIGHT;
      if (index === this.index) drawHighlight(ctx, ROW_BAND.x, y, ROW_BAND.width);
      drawLinkRow(ctx, link, y, { active: this.active.includes(link.id), dim: isMaxLevel(link) });
    });
    // A refused link (max level) replaces the help bar until the cursor moves.
    drawHelpBar(ctx, this.error ? [this.error] : ['Ⓐ choisir', 'Ⓑ retour']);
  }
}

/** Before/after window drawn under the confirmation dialog; closed by the caller. */
export class LinkPreviewScene extends PromiseScene {
  constructor(link, amount) {
    super();
    this.lines = linkPreviewLines(link, amount);
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, titleText(this.lines[0]));
    this.lines.slice(1).forEach((line, index) => drawText(ctx, line, MARGIN, CONTENT_TOP + index * ROW_HEIGHT));
  }
}

export function chooseLink(manager, party, creature, item) {
  return manager.push(new LinkChoiceScreen(party, creature, item)).promise;
}
