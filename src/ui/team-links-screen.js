// Team links (party menu, LIENS): the links active in the party with their number of holders;
// A shows each holder with its level and bonus. B goes back. Layout: docs/design/LIENS.md, section 7.
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { LINKS_BY_ID } from '../data/links.js';
import { hooks } from '../overworld/hooks.js';
import { creatureName } from './creature-widgets.js';
import { LINK_ROW_HEIGHT, holderLine, linkShortName, teamLinks } from './link-widgets.js';
import { PromiseScene, moveCursor, scrollOffset } from './menu-cursor.js';
import { wrapParagraph } from './text-layout.js';

export const VISIBLE_ROWS = 7;
const FOOTER_Y = 128;
const EMPTY_HELP = 'Un lien s’active quand un autre membre de l’équipe le possède.';

export class TeamLinksScreen extends PromiseScene {
  constructor(party) {
    super();
    this.links = teamLinks(party);
    this.index = 0;
    this.offset = 0;
    this.detail = false;
  }

  update(dt, input) {
    if (this.detail) {
      if (input.justPressed('b') || input.justPressed('a')) this.detail = false;
      return;
    }
    const previous = this.index;
    if (this.links.length > 0) {
      this.index = moveCursor(this.index, this.links.length, input, { wrap: this.links.length <= VISIBLE_ROWS });
      this.offset = scrollOffset(this.offset, this.index, VISIBLE_ROWS);
    }
    if (previous !== this.index) hooks.playSfx('cursor');
    if (input.justPressed('a') && this.links.length > 0) {
      hooks.playSfx('confirm');
      this.detail = true;
    } else if (input.justPressed('b')) {
      this.done(null);
    }
  }

  render(ctx) {
    ctx.fillStyle = getColor(0);
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    if (this.detail) this.renderHolders(ctx);
    else if (this.links.length === 0) this.renderEmpty(ctx);
    else this.renderList(ctx);
  }

  renderEmpty(ctx) {
    drawText(ctx, 'LIENS DE L’ÉQUIPE', 0, 0);
    drawText(ctx, 'Aucun lien actif.', 0, 16);
    drawText(ctx, wrapParagraph(EMPTY_HELP, 20).join('\n'), 0, 40);
    drawText(ctx, 'B retour', 0, FOOTER_Y);
  }

  renderList(ctx) {
    drawText(ctx, 'LIENS DE L’ÉQUIPE', 0, 0);
    this.links.slice(this.offset, this.offset + VISIBLE_ROWS).forEach(({ id, holders }, row) => {
      const y = LINK_ROW_HEIGHT * (row + 1);
      if (this.offset + row === this.index) drawText(ctx, '▶', 0, y);
      drawSprite(ctx, 'ui', `link/${LINKS_BY_ID[id].category}`, 8, y);
      drawText(ctx, linkShortName({ id }), 16, y);
      drawText(ctx, `×${holders.length}`, 136, y);
    });
    if (this.offset + VISIBLE_ROWS < this.links.length) drawText(ctx, '▼', 152, FOOTER_Y - 8);
    drawText(ctx, 'A détail   B retour', 0, FOOTER_Y);
  }

  renderHolders(ctx) {
    const { id, holders } = this.links[this.index];
    drawText(ctx, LINKS_BY_ID[id].name, 0, 0);
    holders.forEach(({ creature, link }, row) => drawText(ctx, holderLine(creatureName(creature), link), 0, LINK_ROW_HEIGHT * (row + 1)));
    drawText(ctx, 'B retour', 0, FOOTER_Y);
  }
}

export function showTeamLinks(manager, party) {
  return manager.push(new TeamLinksScreen(party)).promise;
}
