// Player options (pure data). Saved in the game save and in a separate options file
// (electron: userData/options.json, through window.bestiora.saveOptions / loadOptions).

export const OPTION_LIMITS = { volume: [0, 10], windowScale: [2, 6] };
export const TEXT_SPEED_IDS = ['slow', 'medium', 'fast', 'instant'];
export const BATTLE_STYLES = ['choice', 'set'];
/** Battle screen layouts, drawn by src/battle/ui/battle-hud.js and battle-menu.js. */
export const BATTLE_UI_STYLES = ['classique', 'moderne', 'dynamique', 'epuree'];
/** On-screen buttons: 'auto' shows them on touch screens (phone, tablet). */
export const TOUCH_MODES = ['auto', 'on', 'off'];

export const DEFAULT_OPTIONS = {
  textSpeed: 'medium',
  battleAnimations: true,
  battleStyle: 'choice', // 'choice': offered to switch when the trainer sends its next creature
  battleUi: 'classique',
  musicVolume: 8,
  sfxVolume: 8,
  palette: 'classique',
  windowScale: 4,
  fullscreen: false,
  keyBindings: null, // null = defaults of src/engine/input.js
  gamepadBindings: null, // { button: [gamepad button index] }, null = defaults
  reduceFlashes: false, // battle blinks become a small shift, no flashing transition
  touchControls: 'auto',
  autosave: true, // saves in the automatic slot after each map change
};

let current = { ...DEFAULT_OPTIONS };

export const getOptions = () => current;

const clamp = (value, [min, max], fallback) => (Number.isInteger(value) ? Math.max(min, Math.min(max, value)) : fallback);

/** Fills missing or invalid values with the defaults (old saves, hand-edited files). */
export function normalizeOptions(raw = {}) {
  const options = { ...DEFAULT_OPTIONS };
  if (TEXT_SPEED_IDS.includes(raw.textSpeed)) options.textSpeed = raw.textSpeed;
  if (typeof raw.battleAnimations === 'boolean') options.battleAnimations = raw.battleAnimations;
  if (BATTLE_STYLES.includes(raw.battleStyle)) options.battleStyle = raw.battleStyle;
  if (BATTLE_UI_STYLES.includes(raw.battleUi)) options.battleUi = raw.battleUi;
  options.musicVolume = clamp(raw.musicVolume, OPTION_LIMITS.volume, DEFAULT_OPTIONS.musicVolume);
  options.sfxVolume = clamp(raw.sfxVolume, OPTION_LIMITS.volume, DEFAULT_OPTIONS.sfxVolume);
  if (typeof raw.palette === 'string') options.palette = raw.palette;
  options.windowScale = clamp(raw.windowScale, OPTION_LIMITS.windowScale, DEFAULT_OPTIONS.windowScale);
  if (typeof raw.fullscreen === 'boolean') options.fullscreen = raw.fullscreen;
  if (raw.keyBindings && typeof raw.keyBindings === 'object') options.keyBindings = raw.keyBindings;
  if (raw.gamepadBindings && typeof raw.gamepadBindings === 'object') options.gamepadBindings = raw.gamepadBindings;
  if (typeof raw.reduceFlashes === 'boolean') options.reduceFlashes = raw.reduceFlashes;
  if (TOUCH_MODES.includes(raw.touchControls)) options.touchControls = raw.touchControls;
  if (typeof raw.autosave === 'boolean') options.autosave = raw.autosave;
  return options;
}

export function setOptions(options) {
  current = normalizeOptions(options);
  return current;
}
