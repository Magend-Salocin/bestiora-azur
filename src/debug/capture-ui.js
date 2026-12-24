// Dev only: every screen of the interface overhaul (npm run screenshots -- --ui), written to
// docs/design/interface-rendus/ to compare them before and after (docs/design/INTERFACE.md).
import { createCreature } from '../battle/logic/creature.js';
import { CREATURES_BY_ID } from '../data/creatures.js';
import { createRng } from '../engine/rng.js';
import { addCreature, createGameState, markCaught, markSeen, recordHallOfFame } from '../state/game-state.js';
import { BagScene } from '../ui/bag-menu.js';
import { BestiaryScreen } from '../ui/bestiary-screen.js';
import { CreditsScene, DiplomaScreen, HallOfFameScreen } from '../ui/ending-screens.js';
import { EvolutionScene } from '../ui/evolution-scene.js';
import { IntroScene } from '../ui/intro-scene.js';
import { JukeboxScene } from '../ui/jukebox-scene.js';
import { LuminaCollectionScreen } from '../ui/luminas-screen.js';
import { MoveListScreen } from '../ui/move-list-screen.js';
import { NameEntryScene } from '../ui/name-entry.js';
import { OptionsScene } from '../ui/options-screen.js';
import { PartyMenuScene } from '../ui/party-menu.js';
import { RegionMapScreen } from '../ui/region-map-screen.js';
import { openShop } from '../ui/shop-menu.js';
import { StarterChoiceScene } from '../ui/starter-choice.js';
import { openStorage } from '../ui/storage-menu.js';
import { SummaryScreen } from '../ui/summary-screen.js';
import { TeamLinksScreen } from '../ui/team-links-screen.js';
import { TrainerCardScene } from '../ui/trainer-card.js';

export const UI_STEPS = [
  'ui-title', 'ui-intro', 'ui-starter', 'ui-name', 'ui-start', 'ui-party',
  'ui-summary-1', 'ui-summary-2', 'ui-summary-3', 'ui-summary-4', 'ui-summary-5', 'ui-summary-6',
  'ui-moves', 'ui-bag', 'ui-bestiary', 'ui-bestiary-entry', 'ui-bestiary-zones', 'ui-luminas', 'ui-team-links', 'ui-shop', 'ui-storage',
  'ui-map', 'ui-card', 'ui-options', 'ui-jukebox', 'ui-evolution', 'ui-hall-of-fame', 'ui-credits', 'ui-diploma',
];

/** Bestiaire opened on the lead's species, in the given view. */
function bestiaryView(state, view) {
  const screen = new BestiaryScreen(state);
  screen.index = CREATURES_BY_ID[state.party[0].species].number - 1;
  screen.view = view;
  return screen;
}

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** Mid-game save: three creatures, a few items, badges, Luminas and bestiary entries. */
export function uiState() {
  const rng = createRng(12);
  const state = createGameState({
    player: { name: 'Elio', gender: 'boy' },
    flags: { has_bestiary: true },
    luminas: { bravoure: { mastered: true }, ecorce: { mastered: true }, seve_douce: { xp: 35 }, percant: { xp: 12 } },
  });
  for (const [species, level] of [['galtza', 24], ['farfadet', 18], ['tarasquin', 16]]) addCreature(state, createCreature(species, level, rng), rng);
  for (const species of ['farfandole', 'tarasque', 'korrigan', 'mandragot']) markSeen(state, species);
  markCaught(state, 'mandragot');
  state.party[0].luminas = ['bravoure', 'seve_douce'];
  state.bag = { potion: 4, potion_forte: 2, capsule: 10, ruban_simple: 1 };
  state.money = 3470;
  state.badges = ['roche', 'eau', 'foudre'];
  state.playTime = 4 * 3600 + 17 * 60;
  return state;
}

/** Closes the welcome message of a shop or the storage system, as if the player pressed A. */
async function skipMessage(scenes) {
  await wait(0.4);
  const dialog = scenes.top;
  if (dialog?.constructor.name !== 'DialogScene') return;
  scenes.pop();
  dialog.resolve();
}

/** ctx: { scenes, getOverworld, startGame }. */
export async function runUiStep(step, { scenes, getOverworld, startGame }) {
  if (step === 'ui-title') return wait(3);
  while (scenes.size > 1) scenes.pop();
  const state = uiState();
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.5);
  const [lead] = state.party;
  const summary = (page) => {
    const screen = new SummaryScreen(state.party, 0, { party: state.party, state });
    screen.page = page;
    return screen;
  };
  const screens = {
    'ui-intro': () => new IntroScene(),
    'ui-starter': () => new StarterChoiceScene(),
    'ui-name': () => new NameEntryScene({ title: 'Ton nom ?', defaultName: 'Elio' }),
    'ui-party': () => new PartyMenuScene(state),
    'ui-moves': () => new MoveListScreen(lead),
    'ui-bag': () => new BagScene(state),
    'ui-bestiary': () => new BestiaryScreen(state),
    'ui-bestiary-entry': () => bestiaryView(state, 'entry'),
    'ui-bestiary-zones': () => bestiaryView(state, 'zones'),
    'ui-luminas': () => new LuminaCollectionScreen(state),
    'ui-team-links': () => new TeamLinksScreen(state.party),
    'ui-map': () => new RegionMapScreen(state),
    'ui-card': () => new TrainerCardScene(state),
    'ui-options': () => new OptionsScene(),
    'ui-jukebox': () => new JukeboxScene(),
    'ui-evolution': () => new EvolutionScene(lead, CREATURES_BY_ID[lead.species].evolution.to),
    'ui-hall-of-fame': () => new HallOfFameScreen(state, recordHallOfFame(state, '2026-12-04')),
    'ui-credits': () => new CreditsScene(state),
    'ui-diploma': () => new DiplomaScreen(state, '2026-12-04'),
  };
  if (step.startsWith('ui-summary-')) {
    scenes.push(summary(Number(step.slice(-1)) - 1));
  } else if (screens[step]) {
    scenes.push(screens[step]());
  } else if (step === 'ui-start') {
    const overworld = getOverworld();
    overworld.runBusy(() => overworld.openStartMenu());
  } else if (step === 'ui-shop') {
    openShop(scenes, state, { stock: [{ item: 'potion' }, { item: 'capsule' }] });
    await skipMessage(scenes);
  } else if (step === 'ui-storage') {
    openStorage(scenes, state);
    await skipMessage(scenes);
  } else {
    throw new Error(`Unknown UI capture step: ${step}`);
  }
  return wait(step === 'ui-credits' || step === 'ui-evolution' ? 3 : 1.2);
}
