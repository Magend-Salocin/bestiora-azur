// Options screen in four tabs (JEU, SON, ÉCRAN, TOUCHES). On the tab bar, left/right change the
// tab; SELECT changes it from anywhere. On a row, left/right change the value, A on CLAVIER /
// MANETTE remaps the keyboard or the gamepad (one press per button, in the order of BUTTONS),
// A on JUKEBOX opens the jukebox. B saves and closes.
import { SCREEN_WIDTH } from '../engine/constants.js';
import { BUTTONS } from '../engine/constants.js';
import { drawText } from '../gfx/font.js';
import { PALETTES, getColor, setActivePalette } from '../gfx/palette.js';
import {
  BATTLE_STYLES, BATTLE_UI_STYLES, OPTION_LIMITS, TEXT_SPEED_IDS, TOUCH_MODES, getOptions, normalizeOptions, setOptions,
} from '../state/options.js';
import { setTouchControlsMode } from './touch-controls.js';
import { setTextSpeed } from './dialog-box.js';
import { openJukebox } from './jukebox-scene.js';
import { hooks } from '../overworld/hooks.js';
import { PromiseScene, moveCursor } from './menu-cursor.js';
import {
  CONTENT_TOP, MARGIN, clearScreen, drawHelpBar, drawPanel, drawSelection, drawStatusLine, textWidth,
} from './components/chrome.js';
import { ROW_BAND } from './components/scroll-list.js';

const TEXT_SPEED_LABELS = { slow: 'LENT', medium: 'MOYEN', fast: 'RAPIDE', instant: 'INSTANT' };
const BUTTON_LABELS = { up: 'HAUT', down: 'BAS', left: 'GAUCHE', right: 'DROITE', a: 'A', b: 'B', start: 'START', select: 'SELECT' };
/** Tab labels are sized so that the four tabs fill the screen width exactly. */
export const TABS = [
  { label: 'JEU', rows: ['textSpeed', 'battleAnimations', 'battleStyle', 'battleUi', 'autosave'] },
  { label: 'SON', rows: ['musicVolume', 'sfxVolume', 'jukebox'] },
  { label: 'ÉCRAN', rows: ['palette', 'windowScale', 'fullscreen', 'reduceFlashes', 'touchControls'] },
  { label: 'TOUCHES', rows: ['keys', 'gamepad'] },
];
const ROW_LABELS = {
  textSpeed: 'TEXTE', battleAnimations: 'ANIMATIONS', reduceFlashes: 'FLASHS RÉDUITS', battleStyle: 'STYLE', battleUi: 'COMBAT',
  musicVolume: 'MUSIQUE', sfxVolume: 'EFFETS', jukebox: 'JUKEBOX', palette: 'PALETTE', windowScale: 'TAILLE',
  fullscreen: 'PLEIN ÉCRAN', touchControls: 'TACTILE', autosave: 'SAUV. AUTO', keys: 'CLAVIER', gamepad: 'MANETTE',
};
const TOUCH_LABELS = { auto: 'AUTO', on: 'OUI', off: 'NON' };
const BATTLE_UI_LABELS = { classique: 'CLASSIQUE', moderne: 'MODERNE', dynamique: 'DYNAMIQUE', epuree: 'ÉPURÉE' };
const TAB_PADDING = 2;
/** Multiple of 8: the window under the tabs must have a height in whole tiles. */
export const TAB_HEIGHT = 16;
const FIRST_ROW_Y = CONTENT_TOP;
const ROW_HEIGHT = 16;
const TAB_HINT = 'SELECT : onglet';
/** Rows opened with A rather than set with left/right. */
const OPEN_ROWS = new Set(['jukebox', 'keys', 'gamepad']);

let targets = { input: null };

/** main.js registers the input so key bindings can be applied. */
export function registerOptionTargets(next) {
  targets = { ...targets, ...next };
}

/** Applies options to the running game (text speed, palette, keys, window). */
export function applyOptions(options = getOptions()) {
  setTextSpeed(options.textSpeed);
  hooks.setVolumes(options.musicVolume / 10, options.sfxVolume / 10);
  if (PALETTES.some((palette) => palette.id === options.palette)) setActivePalette(options.palette);
  if (options.keyBindings) targets.input?.setKeyBindings(options.keyBindings);
  if (options.gamepadBindings) targets.input?.setGamepadBindings(options.gamepadBindings);
  window.bestiora?.setWindowScale?.(options.windowScale);
  window.bestiora?.setFullscreen?.(options.fullscreen);
  setTouchControlsMode(options.touchControls);
}

/** Loads userData/options.json (or browser storage). Resolves true when options were found. */
export async function loadAndApplyOptions() {
  let saved = null;
  try {
    saved = (await window.bestiora?.loadOptions?.()) ?? JSON.parse(localStorage.getItem('bestiora-options') ?? 'null');
  } catch {
    saved = null;
  }
  applyOptions(setOptions(saved ?? {}));
  return saved !== null;
}

export function persistOptions(options = getOptions()) {
  const json = JSON.stringify(options);
  try {
    if (window.bestiora?.saveOptions) window.bestiora.saveOptions(json);
    else localStorage.setItem('bestiora-options', json);
  } catch {
    // Options stay in memory and in the next game save.
  }
}

/** Indexes of the gamepad buttons pressed right now, on every connected gamepad. */
function pressedPadButtons() {
  const pressed = new Set();
  for (const pad of navigator.getGamepads?.() ?? []) {
    pad?.buttons.forEach((button, index) => {
      if (button.pressed) pressed.add(index);
    });
  }
  return pressed;
}

function cycle(list, value, delta) {
  const index = list.indexOf(value);
  return list[(index + delta + list.length) % list.length];
}

const clampStep = (value, [min, max], delta) => Math.max(min, Math.min(max, value + delta));

export class OptionsScene extends PromiseScene {
  constructor() {
    super();
    this.options = { ...getOptions() };
    this.tab = 0;
    this.index = 1; // 0 is the tab bar, then the rows of the tab
    this.busy = false; // while the jukebox is open
    this.time = 0;
    this.remapping = null; // index in BUTTONS while waiting for a key or a gamepad button
    this.remapDevice = null; // 'keys' | 'gamepad'
    this.onKey = null;
    this.heldPadButtons = new Set();
  }

  change(row, delta) {
    const o = this.options;
    if (row === 'textSpeed') o.textSpeed = cycle(TEXT_SPEED_IDS, o.textSpeed, delta);
    else if (row === 'battleAnimations') o.battleAnimations = !o.battleAnimations;
    else if (row === 'reduceFlashes') o.reduceFlashes = !o.reduceFlashes;
    else if (row === 'battleStyle') o.battleStyle = cycle(BATTLE_STYLES, o.battleStyle, delta);
    else if (row === 'battleUi') o.battleUi = cycle(BATTLE_UI_STYLES, o.battleUi, delta);
    else if (row === 'musicVolume') o.musicVolume = clampStep(o.musicVolume, OPTION_LIMITS.volume, delta);
    else if (row === 'sfxVolume') o.sfxVolume = clampStep(o.sfxVolume, OPTION_LIMITS.volume, delta);
    else if (row === 'palette') o.palette = cycle(PALETTES.map((palette) => palette.id), o.palette, delta);
    else if (row === 'windowScale') o.windowScale = clampStep(o.windowScale, OPTION_LIMITS.windowScale, delta);
    else if (row === 'fullscreen') o.fullscreen = !o.fullscreen;
    else if (row === 'touchControls') o.touchControls = cycle(TOUCH_MODES, o.touchControls, delta);
    else if (row === 'autosave') o.autosave = !o.autosave;
    else return;
    applyOptions(setOptions(o));
  }

  startRemap() {
    this.remapping = 0;
    this.remapDevice = 'keys';
    const bindings = targets.input?.getKeyBindings() ?? {};
    this.onKey = (event) => {
      event.preventDefault();
      bindings[BUTTONS[this.remapping]] = [event.code];
      this.remapping += 1;
      if (this.remapping >= BUTTONS.length) {
        window.removeEventListener('keydown', this.onKey, true);
        this.remapping = null;
        this.options.keyBindings = bindings;
        applyOptions(setOptions(this.options));
      }
    };
    window.addEventListener('keydown', this.onKey, true);
  }

  startGamepadRemap() {
    if (!(navigator.getGamepads?.() ?? []).some(Boolean)) {
      this.noGamepadTime = 1.5;
      return;
    }
    this.remapping = 0;
    this.remapDevice = 'gamepad';
    this.padBindings = {};
    this.heldPadButtons = pressedPadButtons(); // the A press that opened the remap is ignored
  }

  /** One newly pressed gamepad button per BUTTONS entry; buttons still held are ignored. */
  updateGamepadRemap() {
    const pressed = pressedPadButtons();
    const fresh = [...pressed].find((index) => !this.heldPadButtons.has(index));
    this.heldPadButtons = pressed;
    if (fresh === undefined) return;
    this.padBindings[BUTTONS[this.remapping]] = [fresh];
    this.remapping += 1;
    if (this.remapping < BUTTONS.length) return;
    this.remapping = null;
    this.options.gamepadBindings = this.padBindings;
    applyOptions(setOptions(this.options));
  }

  get rows() {
    return TABS[this.tab].rows;
  }

  /** Row under the cursor, or null on the tab bar. */
  get row() {
    return this.index === 0 ? null : this.rows[this.index - 1];
  }

  changeTab(delta) {
    this.tab = (this.tab + delta + TABS.length) % TABS.length;
    this.index = Math.min(this.index, this.rows.length);
  }

  async openJukebox() {
    this.busy = true;
    await openJukebox(this.manager);
    this.busy = false;
  }

  update(dt, input) {
    this.time += dt;
    this.noGamepadTime = Math.max(0, (this.noGamepadTime ?? 0) - dt);
    if (this.busy) return;
    if (this.remapping !== null) {
      if (this.remapDevice === 'gamepad') this.updateGamepadRemap();
      return;
    }
    if (input.justPressed('select')) this.changeTab(1);
    this.index = moveCursor(this.index, this.rows.length + 1, input);
    const { row } = this;
    const delta = (input.repeat('right') ? 1 : 0) - (input.repeat('left') ? 1 : 0);
    if (delta) {
      if (row === null) this.changeTab(delta);
      else this.change(row, delta);
    }
    if (input.justPressed('a')) {
      if (row === null) this.changeTab(1);
      else if (row === 'keys') this.startRemap();
      else if (row === 'gamepad') this.startGamepadRemap();
      else if (row === 'jukebox') this.openJukebox();
      else this.change(row, 1);
    }
    if (input.justPressed('b')) {
      persistOptions(normalizeOptions(this.options));
      this.done(getOptions());
    }
  }

  value(row) {
    const o = this.options;
    switch (row) {
      case 'textSpeed': return TEXT_SPEED_LABELS[o.textSpeed];
      case 'battleAnimations': return o.battleAnimations ? 'OUI' : 'NON';
      case 'reduceFlashes': return o.reduceFlashes ? 'OUI' : 'NON';
      case 'battleStyle': return o.battleStyle === 'choice' ? 'CHOIX' : 'DÉFINI';
      case 'battleUi': return BATTLE_UI_LABELS[o.battleUi];
      case 'musicVolume': return String(o.musicVolume);
      case 'sfxVolume': return String(o.sfxVolume);
      case 'palette': return PALETTES.find((palette) => palette.id === o.palette)?.name.toUpperCase() ?? '';
      case 'windowScale': return `×${o.windowScale}`;
      case 'fullscreen': return o.fullscreen ? 'OUI' : 'NON';
      case 'touchControls': return TOUCH_LABELS[o.touchControls];
      case 'autosave': return o.autosave ? 'OUI' : 'NON';
      default: return '';
    }
  }

  render(ctx) {
    clearScreen(ctx);
    this.renderTabs(ctx);
    this.rows.forEach((row, index) => {
      const y = FIRST_ROW_Y + index * ROW_HEIGHT;
      if (index + 1 === this.index) drawSelection(ctx, ROW_BAND.x, y, ROW_BAND.width);
      drawText(ctx, ROW_LABELS[row], 16, y);
      const value = this.value(row);
      drawText(ctx, value, SCREEN_WIDTH - MARGIN - textWidth(value), y);
    });
    drawStatusLine(ctx, TAB_HINT, 2);
    drawHelpBar(ctx, [this.helpAction(), 'Ⓑ retour']);
    if (this.remapping !== null) {
      drawPanel(ctx, 0, 96, SCREEN_WIDTH, 36, { label: 'TOUCHES' });
      const prompt = this.remapDevice === 'gamepad' ? 'Bouton' : 'Touche';
      drawText(ctx, `${prompt} pour ${BUTTON_LABELS[BUTTONS[this.remapping]]}`, MARGIN, 112);
    } else if (this.noGamepadTime > 0) {
      drawPanel(ctx, 0, 96, SCREEN_WIDTH, 36);
      drawText(ctx, 'Aucune manette.', MARGIN, 108);
    }
  }

  helpAction() {
    if (this.index === 0) return '◀▶ onglet';
    return OPEN_ROWS.has(this.rows[this.index - 1]) ? 'Ⓐ ouvrir' : '◀▶ régler';
  }

  /**
   * Tabs in the title bar: inactive tabs light text on the dark bar, the active one a paper tab
   * joined to the page; underlined (blinking) when the cursor is on the tab bar.
   */
  renderTabs(ctx) {
    ctx.fillStyle = getColor(3);
    ctx.fillRect(0, 0, SCREEN_WIDTH, TAB_HEIGHT - 2);
    let x = 0;
    TABS.forEach((tab, index) => {
      const width = Array.from(tab.label).length * 8 + TAB_PADDING * 2;
      const active = index === this.tab;
      if (active) {
        ctx.fillStyle = getColor(0);
        ctx.fillRect(x, 2, width, TAB_HEIGHT - 2);
      }
      drawText(ctx, tab.label, x + TAB_PADDING, 4, active ? 3 : 0);
      if (active && this.index === 0 && Math.floor(this.time * 2.5) % 2 === 0) {
        ctx.fillStyle = getColor(3);
        ctx.fillRect(x + TAB_PADDING, TAB_HEIGHT - 3, width - TAB_PADDING * 2, 1);
      }
      x += width;
    });
  }
}

export function openOptions(manager) {
  return manager.push(new OptionsScene()).promise;
}
