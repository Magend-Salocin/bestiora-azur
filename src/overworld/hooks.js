// Hooks for systems built in later prompts (audio, battle, menus). The overworld calls them;
// later prompts replace them with setHooks({ ... }). Defaults are silent or provisional.

const defaults = {
  playSfx() {},
  playMusic() {},
  /** Stops the music; resolves when silent. */
  stopMusic: async () => {},
  /** Id of the music playing (or waiting for the audio to start), or null. */
  currentMusic: () => null,
  /** Notes playing right now, for the jukebox animations (see src/audio/sequencer.js activity). */
  musicActivity: () => null,
  /** Trainer battle. Resolves 'win' or 'lose'. Default: provisional screen, see overworld-scene. */
  startBattle: null,
  /** Wild battle. Resolves 'win' | 'lose' | 'caught' | 'fled'. */
  startWildBattle: null,
  /** Menus (shop, storage, nickname…). Resolves with the menu result. */
  openMenu: async () => null,
  /** Name entry for the rival. Resolves with the chosen name. */
  nameRival: async () => null,
  /** Starter choice. Resolves with a creature id. */
  chooseStarter: async () => 'korrigan',
  healParty() {},
  /** Volumes of the options, 0 to 1. */
  setVolumes() {},
  /**
   * Saves the game; resolves true on success. Options: { slot: 'manual' | 'auto' }, 'manual' by default.
   * main.js plugs in src/save/save-system.js.
   */
  saveGame: async () => false,
};

export const hooks = { ...defaults };

export function setHooks(partial) {
  Object.assign(hooks, partial);
}

export function resetHooks() {
  Object.assign(hooks, defaults);
}
