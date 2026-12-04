// Trainer card: name, money, play time, Bestiaire count and the 8 badge slots.
// Layout: docs/design/INTERFACE.md (title bar, labelled panels, help bar).
import { BADGE_NAMES } from '../data/field-abilities.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { formatPlayTime } from '../save/save-format.js';
import { bestiaryCounts } from './bestiary-screen.js';
import { PromiseScene } from './menu-cursor.js';
import {
  MARGIN, clearScreen, drawHelpBar, drawPanel, drawTitleBar, textWidth, titleText,
} from './components/chrome.js';

const VALUE_RIGHT = 100;
const BADGES_PANEL = { y: 74, height: 56 };

export class TrainerCardScene extends PromiseScene {
  constructor(state) {
    super();
    this.state = state;
  }

  update(dt, input) {
    if (input.justPressed('a') || input.justPressed('b')) this.done(null);
  }

  render(ctx) {
    const { state } = this;
    clearScreen(ctx);
    drawTitleBar(ctx, 'CARTE DRESSEUR');
    const rows = [
      ['Nom', titleText(state.player.name)],
      ['Argent', `${state.money}`],
      ['Temps', formatPlayTime(state.playTime)],
      ['Bestiaire', String(bestiaryCounts(state.bestiary).caught)],
    ];
    rows.forEach(([label, value], index) => {
      const y = 22 + index * 12;
      drawText(ctx, label, MARGIN, y, 2);
      drawText(ctx, value, VALUE_RIGHT - textWidth(value), y);
    });
    drawSprite(ctx, 'trainers', state.player.gender === 'girl' ? 'back/joueuse' : 'back/joueur', 108, 18, {});
    drawPanel(ctx, 0, BADGES_PANEL.y, 160, BADGES_PANEL.height, { label: 'BADGES' });
    Object.keys(BADGE_NAMES).forEach((badge, index) => {
      const x = 12 + (index % 4) * 36;
      const y = BADGES_PANEL.y + 14 + Math.floor(index / 4) * 20;
      if (state.badges.includes(badge)) drawSprite(ctx, 'ui', `badge/${badge}`, x, y);
      else {
        ctx.fillStyle = getColor(1);
        ctx.fillRect(x + 4, y + 4, 8, 8);
      }
    });
    drawHelpBar(ctx, ['', 'Ⓑ retour']);
  }
}

export function openTrainerCard(manager, state) {
  return manager.push(new TrainerCardScene(state)).promise;
}
