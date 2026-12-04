// Lumina screens (docs/design/LUMINAS.md, section 8; layout: docs/design/INTERFACE.md):
//   LuminaCollectionScreen  Start menu, LUMINAS: owned Luminas, A shows the detail of one.
//   LuminaEquipScreen       Party menu, LUMINAS: Luminas of one creature. A removes, right opens
//                           the Luminas it can equip (A adds, moving an unmastered one if needed).
import {
  configStatus, equipLumina, equipProblem, equipableLuminas, equippedLuminas, holderOf, unequipLumina,
} from '../battle/logic/luminas.js';
import { LUMINAS, LUMINAS_BY_ID } from '../data/luminas.js';
import { drawText } from '../gfx/font.js';
import { hooks } from '../overworld/hooks.js';
import {
  CONTENT_TOP, MARGIN, clearScreen, drawDetailScreen, drawHelpBar, drawStatusLine, drawTitleBar, titleText,
} from './components/chrome.js';
import { ScrollList } from './components/scroll-list.js';
import { creatureName } from './creature-widgets.js';
import {
  collectionCountText, collectionIds, drawLuminaRow, luminaDetailLines, pointsText,
} from './lumina-widgets.js';
import { PromiseScene } from './menu-cursor.js';
import { ask, say } from './messages.js';

/** Rows of the equipment lists: the status line takes the seventh. */
const EQUIP_ROWS = 6;

export class LuminaCollectionScreen extends PromiseScene {
  constructor(state) {
    super();
    this.state = state;
    this.list = new ScrollList(collectionIds(state));
    this.detail = false;
  }

  update(dt, input) {
    if (this.detail) {
      if (input.justPressed('a') || input.justPressed('b')) this.detail = false;
      return;
    }
    this.list.update(input);
    if (input.justPressed('a') && this.list.selected) {
      hooks.playSfx('confirm');
      this.detail = true;
    } else if (input.justPressed('b')) {
      this.done(null);
    }
  }

  render(ctx) {
    if (this.detail) {
      drawDetailScreen(ctx, luminaDetailLines(this.state, this.list.selected));
      return;
    }
    clearScreen(ctx);
    drawTitleBar(ctx, 'LUMINAS', collectionCountText(this.state));
    this.list.render(ctx, (id, y) => drawLuminaRow(ctx, this.state, id, y));
    drawHelpBar(ctx, ['Ⓐ détail', 'Ⓑ retour']);
  }
}

/** Ids a creature can add, in catalogue order (those to move from another creature included). */
const addableIds = (state, creature) => {
  const ids = new Set(equipableLuminas(state, creature, { includeHeld: true }));
  return LUMINAS.filter((definition) => ids.has(definition.id)).map((definition) => definition.id);
};

export class LuminaEquipScreen extends PromiseScene {
  constructor(state, creature) {
    super();
    this.state = state;
    this.creature = creature;
    this.list = new ScrollList(equippedLuminas(creature), { rows: EQUIP_ROWS });
    this.adding = null; // ScrollList of the Luminas to add, while choosing one
    this.busy = false;
    this.warned = false; // over capacity message, shown once on opening (decision B6)
  }

  async runBusy(task) {
    this.busy = true;
    await task();
    this.busy = false;
  }

  update(dt, input) {
    if (this.busy) return;
    if (!this.warned) {
      this.warned = true;
      if (configStatus(this.creature) === 'over_capacity') {
        this.runBusy(() => say(this.manager, 'lumina_over_capacity', { CREATURE: creatureName(this.creature) }));
        return;
      }
    }
    if (this.adding) {
      this.updateAdding(input);
      return;
    }
    this.list.update(input);
    if (input.justPressed('a') && this.list.selected) {
      hooks.playSfx('confirm');
      unequipLumina(this.creature, this.list.selected);
      this.list.setItems(equippedLuminas(this.creature));
    } else if (input.justPressed('right')) {
      hooks.playSfx('confirm');
      this.adding = new ScrollList(addableIds(this.state, this.creature), { rows: EQUIP_ROWS });
    } else if (input.justPressed('b')) {
      this.done(null);
    }
  }

  updateAdding(input) {
    this.adding.update(input);
    const id = this.adding.selected;
    if (input.justPressed('a') && id) {
      hooks.playSfx('confirm');
      if (equipProblem(this.state, this.creature, id) === 'held_elsewhere') this.runBusy(() => this.moveFromHolder(id));
      else this.add(id);
    } else if (input.justPressed('b') || input.justPressed('left')) {
      hooks.playSfx('cancel');
      this.adding = null;
    }
  }

  async moveFromHolder(id) {
    const holder = holderOf(this.state, id, this.creature);
    if (await ask(this.manager, 'lumina_move_ask', { LUMINA: LUMINAS_BY_ID[id].name, CREATURE: creatureName(holder) })) this.add(id, { move: true });
  }

  add(id, options) {
    if (equipLumina(this.state, this.creature, id, options)) return;
    this.adding = null;
    const ids = equippedLuminas(this.creature);
    this.list.setItems(ids, ids.length - 1);
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, this.adding ? 'AJOUTER' : titleText(creatureName(this.creature)), pointsText(this.creature));
    if (this.adding) this.renderAdding(ctx);
    else this.renderEquipped(ctx);
  }

  renderEquipped(ctx) {
    this.list.render(ctx, (id, y) => drawLuminaRow(ctx, this.state, id, y));
    if (this.list.empty) drawText(ctx, 'Aucune Lumina.', MARGIN, CONTENT_TOP, 2);
    if (configStatus(this.creature) === 'over_capacity') drawStatusLine(ctx, 'Capacité dépassée !');
    drawHelpBar(ctx, this.list.empty ? ['▶ ajouter', 'Ⓑ retour'] : ['Ⓐ retirer', '▶ajouter']);
  }

  renderAdding(ctx) {
    this.adding.render(ctx, (id, y) => drawLuminaRow(ctx, this.state, id, y));
    if (this.adding.empty) drawText(ctx, 'Aucune possible.', MARGIN, CONTENT_TOP, 2);
    const id = this.adding.selected;
    const holder = id && equipProblem(this.state, this.creature, id) === 'held_elsewhere' ? holderOf(this.state, id, this.creature) : null;
    if (holder) drawStatusLine(ctx, `Portée : ${creatureName(holder)}`);
    drawHelpBar(ctx, ['Ⓐ ajouter', 'Ⓑ retour']);
  }
}

export function openLuminaCollection(manager, state) {
  return manager.push(new LuminaCollectionScreen(state)).promise;
}

export function openLuminaEquipment(manager, state, creature) {
  return manager.push(new LuminaEquipScreen(state, creature)).promise;
}
