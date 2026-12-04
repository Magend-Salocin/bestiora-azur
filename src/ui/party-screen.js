// Party screen: 6 rows with animated icon, name, level, status, HP bar and HP.
// Used to choose a creature (battle, items, scripts) and by the Start menu.
// Resolves with the chosen index, or null on B (unless `forced`). Layout: docs/design/INTERFACE.md.
import { drawSprite } from '../gfx/draw.js';
import { GLYPH_LEVEL, drawText } from '../gfx/font.js';
import {
  MARGIN, clearScreen, drawHelpBar, drawHighlight, drawRule, drawStatusLine, drawTitleBar, textWidth,
} from './components/chrome.js';
import { ROW_BAND } from './components/scroll-list.js';
import {
  creatureName, drawHpBar, drawLevel, drawStatus, hpText,
} from './creature-widgets.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import { hooks } from '../overworld/hooks.js';

export const PARTY_ROW_HEIGHT = 17;
const FIRST_ROW_Y = 19;
const NAME_X = 28;

/** Icon frame: 2 frames, faster when HP is high. */
export function drawCreatureIcon(ctx, creature, x, y, time) {
  const ratio = creature.stats.hp > 0 ? creature.hp / creature.stats.hp : 0;
  const period = creature.hp <= 0 ? Infinity : ratio > 0.5 ? 0.25 : ratio > 0.2 ? 0.5 : 1;
  const frame = Number.isFinite(period) ? Math.floor(time / period) % 2 : 0;
  drawSprite(ctx, 'ui', `icon/${creature.species}/${frame}`, x, y);
}

export class PartyScreen extends PromiseScene {
  /**
   * options: { forced, message, canSelect(creature, index) → error message or null, startIndex, swapFrom }
   */
  constructor(party, { forced = false, message = 'Quelle bestiole ?', canSelect = () => null, startIndex = 0, swapFrom = null } = {}) {
    super();
    this.party = party;
    this.forced = forced;
    this.message = message;
    this.canSelect = canSelect;
    this.swapFrom = swapFrom;
    // Start on the first selectable creature (a forced switch never starts on a K.O. one).
    const selectable = party.findIndex((creature, index) => index >= startIndex && !canSelect(creature, index));
    this.index = selectable >= 0 ? selectable : startIndex;
    this.error = null;
    this.time = 0;
  }

  update(dt, input) {
    this.time += dt;
    const previous = this.index;
    this.index = moveCursor(this.index, this.party.length, input);
    if (this.index !== previous) {
      this.error = null;
      hooks.playSfx('cursor');
    }
    if (input.justPressed('a')) {
      hooks.playSfx('confirm');
      const error = this.canSelect(this.party[this.index], this.index);
      if (error) this.error = error;
      else this.done(this.index);
    } else if (input.justPressed('b') && !this.forced) {
      this.done(null);
    }
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, 'BESTIOLES', `${this.party.length}/6`);
    this.party.forEach((creature, index) => {
      const y = FIRST_ROW_Y + index * PARTY_ROW_HEIGHT;
      if (index === this.index) drawHighlight(ctx, ROW_BAND.x, y, ROW_BAND.width, 17);
      if (index === this.swapFrom) {
        drawRule(ctx, ROW_BAND.x, y - 2, ROW_BAND.width);
        drawRule(ctx, ROW_BAND.x, y + 14, ROW_BAND.width);
      }
      drawCreatureIcon(ctx, creature, MARGIN, y, index === this.index ? this.time : 0);
      drawText(ctx, creatureName(creature), NAME_X, y);
      drawStatus(ctx, creature.status, 108, y);
      drawLevel(ctx, creature.level, 152 - textWidth(`${GLYPH_LEVEL}${creature.level}`), y);
      drawHpBar(ctx, NAME_X, y + 10, creature.hp, creature.stats.hp);
      drawText(ctx, hpText(creature.hp, creature.stats.hp), 96, y + 8);
    });
    drawStatusLine(ctx, this.error ?? this.message);
    drawHelpBar(ctx, this.forced ? ['Ⓐ choisir'] : ['Ⓐ choisir', 'Ⓑ retour']);
  }
}

export function choosePartyMember(manager, party, options) {
  return manager.push(new PartyScreen(party, options)).promise;
}
