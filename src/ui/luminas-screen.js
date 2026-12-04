// Lumina screens (docs/design/LUMINAS.md, section 8):
//   LuminaCollectionScreen  Start menu, LUMINAS: owned Luminas, A shows the detail of one.
//   LuminaEquipScreen       Party menu, LUMINAS: Luminas of one creature. A removes, right opens
//                           the Luminas it can equip (A adds, moving an unmastered one if needed).
import {
  configStatus, equipLumina, equipProblem, equipableLuminas, equippedLuminas, holderOf, unequipLumina,
} from '../battle/logic/luminas.js';
import { LUMINAS, LUMINAS_BY_ID } from '../data/luminas.js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { hooks } from '../overworld/hooks.js';
import { creatureName } from './creature-widgets.js';
import {
  LUMINA_ROW_HEIGHT, LUMINA_VISIBLE_ROWS, collectionCountText, collectionIds, drawLuminaRow, luminaDetailLines, pointsText,
} from './lumina-widgets.js';
import { PromiseScene, moveCursor, scrollOffset } from './menu-cursor.js';
import { ask, say } from './messages.js';
import { drawWindowFrame } from './window-frame.js';

const STATUS_Y = 124; // between the last row (112) and the footer
const FOOTER_Y = 136;

/** Scrolling list of Lumina ids: cursor, offset, rows and the ▼ arrow. */
class LuminaList {
  constructor(ids = []) {
    this.ids = ids;
    this.index = 0;
    this.offset = 0;
  }

  get selected() {
    return this.ids[this.index] ?? null;
  }

  setIds(ids, index = this.index) {
    this.ids = ids;
    this.index = Math.max(0, Math.min(index, ids.length - 1));
    this.offset = scrollOffset(Math.min(this.offset, this.index), this.index, LUMINA_VISIBLE_ROWS);
  }

  /** Moves the cursor; plays the cursor sound when it moved. */
  update(input) {
    if (this.ids.length === 0) return;
    const previous = this.index;
    this.index = moveCursor(this.index, this.ids.length, input, { wrap: this.ids.length <= LUMINA_VISIBLE_ROWS });
    this.offset = scrollOffset(this.offset, this.index, LUMINA_VISIBLE_ROWS);
    if (previous !== this.index) hooks.playSfx('cursor');
  }

  render(ctx, state, { cursor = true } = {}) {
    this.ids.slice(this.offset, this.offset + LUMINA_VISIBLE_ROWS).forEach((id, row) => {
      drawLuminaRow(ctx, state, id, LUMINA_ROW_HEIGHT * (row + 1), { cursor: cursor && this.offset + row === this.index });
    });
    if (this.offset + LUMINA_VISIBLE_ROWS < this.ids.length) drawText(ctx, '▼', 152, LUMINA_ROW_HEIGHT * LUMINA_VISIBLE_ROWS);
  }
}

function clear(ctx) {
  ctx.fillStyle = getColor(0);
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
}

/** Header line: text on the left, text on the right (20 columns). */
function drawHeader(ctx, left, right) {
  drawText(ctx, left, 0, 0);
  drawText(ctx, right, SCREEN_WIDTH - Array.from(right).length * 8, 0);
}

function drawDetail(ctx, state, id) {
  drawWindowFrame(ctx, 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  luminaDetailLines(state, id).forEach((line, index) => drawText(ctx, line, 8, 8 + index * LUMINA_ROW_HEIGHT));
}

export class LuminaCollectionScreen extends PromiseScene {
  constructor(state) {
    super();
    this.state = state;
    this.list = new LuminaList(collectionIds(state));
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
    clear(ctx);
    if (this.detail) {
      drawDetail(ctx, this.state, this.list.selected);
      return;
    }
    drawHeader(ctx, 'LUMINAS', collectionCountText(this.state));
    this.list.render(ctx, this.state);
    drawText(ctx, 'A détail   B retour', 0, FOOTER_Y);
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
    this.list = new LuminaList(equippedLuminas(creature));
    this.adding = null; // LuminaList of the Luminas to add, while choosing one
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
      this.list.setIds(equippedLuminas(this.creature));
    } else if (input.justPressed('right')) {
      hooks.playSfx('confirm');
      this.adding = new LuminaList(addableIds(this.state, this.creature));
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
    this.list.setIds(ids, ids.length - 1);
  }

  render(ctx) {
    clear(ctx);
    drawHeader(ctx, this.adding ? 'Ajouter ?' : creatureName(this.creature), pointsText(this.creature));
    if (this.adding) this.renderAdding(ctx);
    else this.renderEquipped(ctx);
  }

  renderEquipped(ctx) {
    this.list.render(ctx, this.state);
    if (this.list.ids.length === 0) drawText(ctx, 'Aucune Lumina.', 16, LUMINA_ROW_HEIGHT);
    if (configStatus(this.creature) === 'over_capacity') drawText(ctx, 'Capacité dépassée !', 0, STATUS_Y);
    drawText(ctx, this.list.ids.length > 0 ? 'A retirer  ▶ajouter' : '▶ajouter   B retour', 0, FOOTER_Y);
  }

  renderAdding(ctx) {
    this.adding.render(ctx, this.state);
    if (this.adding.ids.length === 0) drawText(ctx, 'Aucune possible.', 16, LUMINA_ROW_HEIGHT);
    const id = this.adding.selected;
    const holder = id && equipProblem(this.state, this.creature, id) === 'held_elsewhere' ? holderOf(this.state, id, this.creature) : null;
    if (holder) drawText(ctx, `Portée : ${creatureName(holder)}`, 0, STATUS_Y);
    drawText(ctx, 'A ajouter   B retour', 0, FOOTER_Y);
  }
}

export function openLuminaCollection(manager, state) {
  return manager.push(new LuminaCollectionScreen(state)).promise;
}

export function openLuminaEquipment(manager, state, creature) {
  return manager.push(new LuminaEquipScreen(state, creature)).promise;
}
