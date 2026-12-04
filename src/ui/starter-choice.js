// Starter choice at the lab: the three starters side by side, left/right to browse,
// A asks for confirmation. Resolves with the chosen species id (B does nothing: a choice is required).
import { SCREEN_WIDTH } from '../engine/constants.js';
import { CREATURES_BY_ID } from '../data/creatures.js';
import { TYPES } from '../data/types.js';
import { getText } from '../data/texts/index.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { hooks } from '../overworld/hooks.js';
import { askYesNo } from './dialog-box.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import {
  clearScreen, drawCentered, drawHelpBar, drawPanel, drawTitleBar, titleText,
} from './components/chrome.js';

export const STARTER_IDS = ['korrigan', 'galtza', 'tarasquin'];
const SLOT_X = [4, 56, 108];
const SPRITE_Y = 24;

export class StarterChoiceScene extends PromiseScene {
  constructor() {
    super();
    this.index = 0;
    this.busy = false;
    this.time = 0;
  }

  get species() {
    return CREATURES_BY_ID[STARTER_IDS[this.index]];
  }

  update(dt, input) {
    this.time += dt;
    if (this.busy) return;
    const previous = this.index;
    this.index = moveCursor(this.index, STARTER_IDS.length, input, { columns: STARTER_IDS.length });
    if (previous !== this.index) {
      hooks.playSfx('cursor');
      hooks.playSfx(`cry_${this.species.id}`);
    }
    if (input.justPressed('a')) this.confirm();
  }

  async confirm() {
    this.busy = true;
    const { species } = this;
    const text = getText('starter_confirm');
    const yes = await askYesNo(this.manager, text, { context: { CREATURE: species.name, TYPE: TYPES[species.types[0]].name } });
    this.busy = false;
    if (yes) this.done(species.id);
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, getText('starter_title'), `${this.index + 1}/${STARTER_IDS.length}`);
    STARTER_IDS.forEach((id, slot) => {
      const bob = slot === this.index && Math.floor(this.time * 3) % 2 === 0 ? -2 : 0;
      drawSprite(ctx, 'creatures', `${id}/front`, SLOT_X[slot], SPRITE_Y + bob);
    });
    drawText(ctx, '▲', SLOT_X[this.index] + 20, SPRITE_Y + 50);
    const { species } = this;
    drawPanel(ctx, 0, 90, SCREEN_WIDTH, 40);
    drawCentered(ctx, titleText(species.name), 100);
    drawCentered(ctx, `Type ${TYPES[species.types[0]].name}`, 114, 2);
    if (!this.busy) drawHelpBar(ctx, [getText('starter_hint'), getText('starter_hint_2')]);
  }
}

export function chooseStarter(manager) {
  return manager.push(new StarterChoiceScene()).promise;
}
