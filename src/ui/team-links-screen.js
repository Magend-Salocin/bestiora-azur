// Team links (party menu, LIENS): the links active in the party with their number of holders;
// A shows each holder with its level and bonus. B goes back. Layout: docs/design/INTERFACE.md.
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { LINKS_BY_ID } from '../data/links.js';
import { hooks } from '../overworld/hooks.js';
import {
  CONTENT_TOP, MARGIN, ROW_HEIGHT, clearScreen, drawHelpBar, drawTitleBar, textWidth, titleText,
} from './components/chrome.js';
import { ScrollList } from './components/scroll-list.js';
import { creatureName } from './creature-widgets.js';
import { holderLine, linkShortName, teamLinks } from './link-widgets.js';
import { PromiseScene } from './menu-cursor.js';
import { wrapParagraph } from './text-layout.js';

export const VISIBLE_ROWS = 7;
const EMPTY_HELP = 'Un lien s’active quand un autre membre de l’équipe le possède.';

export class TeamLinksScreen extends PromiseScene {
  constructor(party) {
    super();
    this.list = new ScrollList(teamLinks(party), { rows: VISIBLE_ROWS });
    this.detail = false;
  }

  get links() {
    return this.list.items;
  }

  get index() {
    return this.list.index;
  }

  update(dt, input) {
    if (this.detail) {
      if (input.justPressed('b') || input.justPressed('a')) this.detail = false;
      return;
    }
    this.list.update(input);
    if (input.justPressed('a') && !this.list.empty) {
      hooks.playSfx('confirm');
      this.detail = true;
    } else if (input.justPressed('b')) {
      this.done(null);
    }
  }

  render(ctx) {
    clearScreen(ctx);
    if (this.detail) this.renderHolders(ctx);
    else if (this.list.empty) this.renderEmpty(ctx);
    else this.renderList(ctx);
  }

  renderEmpty(ctx) {
    drawTitleBar(ctx, 'LIENS DE L’ÉQUIPE');
    drawText(ctx, 'Aucun lien actif.', MARGIN, CONTENT_TOP, 2);
    drawText(ctx, wrapParagraph(EMPTY_HELP, 18).join('\n'), MARGIN, CONTENT_TOP + 2 * ROW_HEIGHT);
    drawHelpBar(ctx, ['', 'Ⓑ retour']);
  }

  renderList(ctx) {
    drawTitleBar(ctx, 'LIENS DE L’ÉQUIPE');
    this.list.render(ctx, ({ id, holders }, y) => {
      drawSprite(ctx, 'ui', `link/${LINKS_BY_ID[id].category}`, MARGIN, y);
      drawText(ctx, linkShortName({ id }), 16, y);
      const count = `×${holders.length}`;
      drawText(ctx, count, 152 - textWidth(count), y);
    });
    drawHelpBar(ctx, ['Ⓐ voir', 'Ⓑ retour']);
  }

  renderHolders(ctx) {
    const { id, holders } = this.list.selected;
    drawTitleBar(ctx, titleText(LINKS_BY_ID[id].name), `×${holders.length}`);
    holders.forEach(({ creature, link }, row) => drawText(ctx, holderLine(creatureName(creature), link), MARGIN, CONTENT_TOP + row * ROW_HEIGHT));
    drawHelpBar(ctx, ['', 'Ⓑ retour']);
  }
}

export function showTeamLinks(manager, party) {
  return manager.push(new TeamLinksScreen(party)).promise;
}
