// Dev only: visual checks of docs/RECETTE.md (npm run screenshots -- --recette), written to
// docs/recette-captures/ and assembled into contact sheets by tools/capture-screenshots.js:
// key screens in every palette, dark maps without and with the Lanterne, the 4 battle styles,
// two views of each town (its fly point and its centre).
import { CREATURES_BY_ID } from '../data/creatures.js';
import { getMapDefinition } from '../data/maps/index.js';
import { getText } from '../data/texts/index.js';
import { PALETTES, setActivePalette } from '../gfx/palette.js';
import { hooks } from '../overworld/hooks.js';
import { BATTLE_UI_STYLES, getOptions, setOptions } from '../state/options.js';
import { BagScene } from '../ui/bag-menu.js';
import { BestiaryScreen } from '../ui/bestiary-screen.js';
import { showDialog } from '../ui/dialog-box.js';
import { OptionsScene } from '../ui/options-screen.js';
import { PartyMenuScene } from '../ui/party-menu.js';
import { SummaryScreen } from '../ui/summary-screen.js';
import { uiState } from './capture-ui.js';

export const PALETTE_SCREENS = ['carte', 'dialogue', 'menu', 'equipe', 'fiche', 'sac', 'bestiaire', 'options', 'combat'];
export const DARK_MAPS = ['tunnel_obscur', 'centrale_abandonnee', 'grotte_des_echos', 'arene_ombre'];
export const TOWNS = ['bourg_sablon', 'port_ondine', 'vireval', 'cendrelune', 'haute_bise', 'ombrecourt', 'forge_ardente', 'givremont', 'citadelle_azur'];

export const RECETTE_STEPS = [
  ...PALETTES.flatMap((palette) => PALETTE_SCREENS.map((screen) => `palette-${palette.id}-${screen}`)),
  ...DARK_MAPS.flatMap((map) => [`sombre-${map}-sans`, `sombre-${map}-avec`]),
  ...BATTLE_UI_STYLES.map((style) => `combat-${style}`),
  ...TOWNS.flatMap((town) => [`ville-${town}-1`, `ville-${town}-2`]),
];

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** Taps the A key (X), as the player would. */
async function pressA() {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' }));
  await wait(0.1);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' }));
}

/** Wild battle, A through the intro messages until the action menu waits for the player. */
async function showBattleMenu(scenes) {
  hooks.startWildBattle({ creature: 'farfandole', level: 17 });
  const battle = () => (scenes.top?.view?.portraits ? scenes.top : null);
  for (let elapsed = 0; !battle(); elapsed += 0.1) {
    if (elapsed > 8) throw new Error(`Capture: no battle, top scene ${scenes.top?.constructor.name}`);
    await wait(0.1);
  }
  for (let presses = 0; !battle().view.idle; presses += 1) {
    if (presses > 20) throw new Error('Capture: the action menu did not open');
    await wait(0.6);
    if (!battle().view.idle) await pressA();
  }
  return wait(0.8);
}

/** Options changed in memory only (never written to options.json); no autosave during captures. */
function useOptions(changes) {
  setOptions({ ...getOptions(), autosave: false, ...changes });
}

/** Cendrelune with the mid-game save of the interface captures. */
async function startTown(startGame) {
  const state = uiState();
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.6);
  return state;
}

async function showScreen(screen, { scenes, getOverworld, startGame }) {
  const state = await startTown(startGame);
  const screens = {
    equipe: () => new PartyMenuScene(state),
    fiche: () => new SummaryScreen(state.party, 0, { party: state.party, state }),
    sac: () => new BagScene(state),
    bestiaire: () => {
      const bestiary = new BestiaryScreen(state);
      bestiary.index = CREATURES_BY_ID[state.party[0].species].number - 1;
      bestiary.view = 'entry';
      return bestiary;
    },
    options: () => new OptionsScene(),
  };
  if (screen === 'carte') return wait(0.6);
  if (screen === 'dialogue') {
    showDialog(scenes, getText('cendrelune_rochers'));
    return wait(3);
  }
  if (screen === 'menu') {
    const overworld = getOverworld();
    overworld.runBusy(() => overworld.openStartMenu());
    return wait(0.8);
  }
  if (screen === 'combat') return showBattleMenu(scenes);
  scenes.push(screens[screen]());
  return wait(1.2);
}

/** A dark map at its first door, without or with the Lanterne and the Foudre badge (FLASH). */
async function showDarkMap(mapId, lit, startGame) {
  const state = uiState();
  if (lit) {
    state.bag.lanterne = 1;
    state.badges = [...new Set([...state.badges, 'foudre'])];
  }
  const door = getMapDefinition(mapId).warps[0];
  startGame(state, { map: mapId, x: door.x, y: door.y, facing: 'down' });
  return wait(1.2);
}

/** View 1: the fly point; view 2: the centre of the town, a little lower (streets, not roofs). */
async function showTown(mapId, view, startGame) {
  const definition = getMapDefinition(mapId);
  const width = Array.from(definition.layers.ground[0]).length;
  const height = definition.layers.ground.length;
  const at = view === '1' ? definition.flyPoint : { x: Math.floor(width / 2), y: Math.floor(height / 2) + 1 };
  startGame(uiState(), { map: mapId, x: at.x, y: at.y, facing: 'down' });
  return wait(1.5);
}

/** ctx: { scenes, getOverworld, startGame }. */
export async function runRecetteStep(step, ctx) {
  while (ctx.scenes.size > 1) ctx.scenes.pop();
  const [kind, ...rest] = step.split('-');
  if (kind === 'palette') {
    const [palette, screen] = rest;
    useOptions({ battleUi: 'classique' });
    setActivePalette(palette);
    await showScreen(screen, ctx);
    return;
  }
  setActivePalette('classique');
  if (kind === 'sombre') {
    useOptions({});
    const lit = rest.pop() === 'avec';
    await showDarkMap(rest.join('-'), lit, ctx.startGame);
    return;
  }
  if (kind === 'ville') {
    useOptions({});
    const view = rest.pop();
    await showTown(rest.join('-'), view, ctx.startGame);
    return;
  }
  if (kind === 'combat') {
    useOptions({ battleUi: rest[0] });
    await showScreen('combat', ctx);
    return;
  }
  throw new Error(`Unknown recette capture step: ${step}`);
}
