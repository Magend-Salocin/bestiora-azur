// Dev only: puts the game in the state of each README screenshot (npm run screenshots).
// The main process (electron/capture.js) calls window.debugCapture(step), waits for it, then
// captures the window.
import { createCreature } from '../battle/logic/creature.js';
import { CREATURES } from '../data/creatures.js';
import { MOVES } from '../data/moves.js';
import { TYPE_IDS } from '../data/types.js';
import { TRAINERS_BY_ID } from '../data/trainers.js';
import { createRng } from '../engine/rng.js';
import { hooks } from '../overworld/hooks.js';
import { addCreature, createGameState, markCaught, markSeen } from '../state/game-state.js';
import { BestiaryScreen } from '../ui/bestiary-screen.js';
import { PartyScreen } from '../ui/party-screen.js';
import { STARTER_IDS, StarterChoiceScene } from '../ui/starter-choice.js';
import { ITEMS_BY_ID } from '../data/items.js';
import { getText } from '../data/texts/index.js';
import { askYesNo } from '../ui/dialog-box.js';
import { LINK_CHOICE_BOX, LinkChoiceScreen, LinkPreviewScene } from '../ui/link-item-screens.js';
import { LuminaCollectionScreen, LuminaEquipScreen } from '../ui/luminas-screen.js';
import { LINKS_PAGE, LUMINAS_PAGE, SummaryScreen } from '../ui/summary-screen.js';
import { TeamLinksScreen } from '../ui/team-links-screen.js';
import { RECETTE_STEPS, runRecetteStep } from './capture-recette.js';
import { UI_STEPS, runUiStep } from './capture-ui.js';

export const CAPTURE_STEPS = ['title', 'town', 'menu', 'battle'];

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

function demoState() {
  const rng = createRng(12);
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' }, flags: { has_bestiary: true } });
  for (const [species, level] of [['galtza', 24], ['farfadet', 18], ['tarasquin', 16]]) addCreature(state, createCreature(species, level, rng), rng);
  for (const species of ['farfandole', 'tarasque', 'korrigan']) markSeen(state, species);
  state.badges = ['roche', 'eau', 'foudre'];
  state.playTime = 4 * 3600 + 17 * 60;
  return state;
}

/** ctx: { scenes, getOverworld, startGame }. Resolves when the screen is ready to capture. */
export async function runCaptureStep(step, { scenes, getOverworld, startGame }) {
  if (step === 'title') return wait(3);
  if (step === 'town') {
    startGame(demoState(), { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
    return wait(1.5);
  }
  if (step === 'menu') {
    const overworld = getOverworld();
    overworld.runBusy(() => overworld.openStartMenu());
    return wait(0.8);
  }
  if (step === 'battle') {
    scenes.pop(); // the start menu
    hooks.startWildBattle({ creature: 'farfandole', level: 17 });
    return wait(5.5);
  }
  if (PREVIEW_STEPS.includes(step)) return runPreviewStep(step, { scenes, startGame });
  if (TRAINER_STEPS.includes(step)) return runTrainerStep(step, { scenes, startGame });
  if (Object.hasOwn(MOVE_STEPS, step)) return runMoveStep(step, { scenes, startGame });
  if (LINK_STEPS.includes(step)) return runLinkStep(step, { scenes, startGame });
  if (LUMINA_STEPS.includes(step)) return runLuminaStep(step, { scenes, startGame });
  if (UI_STEPS.includes(step)) return runUiStep(step, { scenes, getOverworld, startGame });
  if (RECETTE_STEPS.includes(step)) return runRecetteStep(step, { scenes, getOverworld, startGame });
  throw new Error(`Unknown capture step: ${step}`);
}

// Bestiary V2 preview (npm run screenshots -- --preview <species>): the species in every
// screen where it is drawn, written to docs/bestiaire-folklorique/rendus/.
export const PREVIEW_STEPS = ['starter', 'bestiary', 'bestiary-2', 'party', 'battle-front', 'battle-back'];

let previewBestiary = null;

function previewState(species, lead) {
  const rng = createRng(7);
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' }, flags: { has_bestiary: true } });
  for (const [id, level] of [[lead, 12], ['farfadet', 9], ['tarasquin', 10]]) addCreature(state, createCreature(id, level, rng), rng);
  markSeen(state, species);
  markCaught(state, species);
  return state;
}

async function runPreviewStep(step, { scenes, startGame }) {
  const species = new URLSearchParams(window.location.search).get('preview') ?? 'korrigan';
  const index = CREATURES.findIndex((creature) => creature.id === species);
  const reset = (lead = species) => {
    while (scenes.size > 1) scenes.pop();
    const state = previewState(species, lead);
    startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
    return state;
  };
  if (step === 'starter') {
    reset();
    const starter = scenes.push(new StarterChoiceScene());
    starter.index = Math.max(0, STARTER_IDS.indexOf(species));
    return wait(1);
  }
  if (step === 'bestiary') {
    previewBestiary = new BestiaryScreen(reset());
    previewBestiary.index = index;
    previewBestiary.view = 'entry';
    scenes.push(previewBestiary);
    return wait(0.5);
  }
  if (step === 'bestiary-2') {
    previewBestiary.page = 1;
    return wait(0.6);
  }
  if (step === 'party') {
    scenes.push(new PartyScreen(reset().party));
    return wait(0.5);
  }
  if (step === 'battle-front') {
    reset('galtza');
    hooks.startWildBattle({ creature: species, level: 8 });
    return wait(5.5);
  }
  reset();
  hooks.startWildBattle({ creature: 'farfadet', level: 8 });
  await wait(5.5);
  await pressA(); // « Un Pivelin sauvage apparaît ! » → the player sends the species
  return wait(4);
}

// Battle portrait preview (npm run screenshots -- --trainer <trainer>): the trainer's portrait when
// the battle starts and when it is defeated, written to docs/world-building/characters/renders/.
export const TRAINER_STEPS = ['trainer-intro', 'trainer-defeated'];

// Strong lead whose only attack wins in one hit.
const TRAINER_LEAD = { species: 'tarasque', level: 60, moves: ['deferlante'] };

/** Resolves when `test()` is true, checking every 0.1 s; rejects after `seconds`. */
async function waitUntil(test, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.1) {
    if (test()) return;
    await wait(0.1);
  }
  throw new Error('Capture: state not reached in time');
}

async function runTrainerStep(step, { scenes, startGame }) {
  const id = new URLSearchParams(window.location.search).get('trainer');
  const trainer = TRAINERS_BY_ID[id];
  if (!trainer) throw new Error(`Unknown trainer: ${id}`);
  while (scenes.size > 1) scenes.pop();
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' }, flags: { has_bestiary: true } });
  addCreature(state, createCreature(TRAINER_LEAD.species, TRAINER_LEAD.level, createRng(7), { moves: TRAINER_LEAD.moves }), createRng(7));
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.5);
  // A single weak creature, so that the defeat comes after one attack.
  hooks.startBattle({ ...trainer, party: [{ creature: trainer.party[0].creature, level: 2 }], partyByStarter: undefined });
  const battle = () => (scenes.top?.view?.portraits ? scenes.top : null);
  const portrait = () => battle()?.view.portraits.trainer;
  if (step === 'trainer-intro') {
    await waitUntil(() => portrait()?.visible && portrait().dx === 0, 8);
    return wait(1.2);
  }
  // A through the intro, the attack menu and the messages, until the defeat portrait slides in.
  for (let presses = 0; !(battle()?.introDone && portrait().visible); presses += 1) {
    if (presses > 80) throw new Error('Capture: the trainer was not defeated');
    await pressA();
    await wait(0.4);
  }
  await waitUntil(() => portrait().dx === 0, 2);
  return wait(1.2);
}

// Battle move menu (npm run screenshots -- --moves): every move, four at a time, grouped by type
// (« feu-1 », « feu-2 »…), then the legendary signatures, written to docs/attaques/rendus/.
export const MOVE_STEPS = (() => {
  const groups = TYPE_IDS.map((type) => [type, MOVES.filter((entry) => entry.type === type && !entry.exclusiveTo)]);
  groups.push(['exclusives', MOVES.filter((entry) => entry.exclusiveTo)]);
  const steps = {};
  for (const [name, moves] of groups) {
    for (let start = 0; start < moves.length; start += 4) {
      steps[`${name}-${start / 4 + 1}`] = moves.slice(start, start + 4).map((entry) => entry.id);
    }
  }
  return steps;
})();

async function runMoveStep(step, { scenes, startGame }) {
  while (scenes.size > 1) scenes.pop();
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' }, flags: { has_bestiary: true } });
  addCreature(state, createCreature('korrigan', 50, createRng(7), { moves: MOVE_STEPS[step] }), createRng(7));
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.5);
  hooks.startWildBattle({ creature: 'farfadet', level: 2 });
  const battle = () => (scenes.top?.view?.portraits ? scenes.top : null);
  // A through the intro messages, then on « ATTAQUE », until the move menu hides the player HUD.
  await waitUntil(() => battle(), 8).catch(() => {
    throw new Error(`Capture ${step}: no battle, top scene ${scenes.top?.constructor.name}, ${scenes.size} scenes`);
  });
  for (let presses = 0; !battle().view.hidePlayerHud; presses += 1) {
    if (presses > 20) throw new Error('Capture: the move menu did not open');
    await pressA();
    await wait(0.5);
  }
  return wait(0.8);
}

/** Taps the A key (X), as the player would. */
async function pressA() {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' }));
  await wait(0.1);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' }));
}

// Link screens (npm run screenshots -- --links), written to docs/design/liens-rendus/ to compare
// with the mockups of docs/design/LIENS.md.
export const LINK_STEPS = ['links-page', 'links-detail', 'links-team', 'links-holders', 'links-choice', 'links-preview'];

/** Party of the mockups: Galtza and two partners sharing some of its links. */
function linkState() {
  const rng = createRng(12);
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' }, flags: { has_bestiary: true } });
  const team = {
    galtza: [['physical_power', 7, 35], ['physical_defense', 3], ['element_resistance_feu', 1], ['element_affinity_toxique', 2], ['regeneration', 4], ['speed', 1], ['element_resistance_eau', 10]],
    farfadet: [['element_resistance_feu', 4], ['physical_power', 2], ['regeneration', 1], ['evasion', 2], ['accuracy', 1], ['life_steal', 1], ['dot_damage', 1]],
    tarasquin: [['element_resistance_feu', 10], ['element_resistance_eau', 3], ['critical_chance', 1], ['healing_received', 1], ['pp_recovery', 1], ['status_resistance', 1], ['max_health', 1]],
  };
  for (const [species, links] of Object.entries(team)) {
    const creature = createCreature(species, 24, rng);
    creature.links = links.map(([id, level, xp = 0]) => ({ id, level, xp }));
    addCreature(state, creature, rng);
  }
  return state;
}

async function runLinkStep(step, { scenes, startGame }) {
  while (scenes.size > 1) scenes.pop();
  const state = linkState();
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.5);
  const [lead] = state.party;
  if (step === 'links-page' || step === 'links-detail') {
    const summary = new SummaryScreen(state.party, 0, { party: state.party });
    summary.page = LINKS_PAGE;
    if (step === 'links-detail') summary.linkCursor = 2;
    scenes.push(summary);
  } else if (step === 'links-team' || step === 'links-holders') {
    const screen = new TeamLinksScreen(state.party);
    screen.detail = step === 'links-holders';
    scenes.push(screen);
  } else if (step === 'links-choice') {
    lead.links[1].level = 10;
    scenes.push(new LinkChoiceScreen(state.party, lead, ITEMS_BY_ID.ruban_tresse));
  } else {
    scenes.push(new LinkPreviewScene(lead.links[0], ITEMS_BY_ID.ruban_tresse.use.params.amount));
    askYesNo(scenes, getText('bag_link_ask'), { choiceBox: LINK_CHOICE_BOX });
  }
  return wait(1.2);
}

// Lumina screens (npm run screenshots -- --luminas), written to docs/design/luminas-rendus/ to
// compare with the mockups of docs/design/LUMINAS.md, section 8.
export const LUMINA_STEPS = ['luminas-collection', 'luminas-detail', 'luminas-equip', 'luminas-add', 'luminas-move', 'luminas-over', 'luminas-summary', 'luminas-summary-detail'];

/** Galtza and Tarasquin with a few Luminas, mastered or not. */
function luminaState() {
  const rng = createRng(12);
  const state = createGameState({
    player: { name: 'Elio', gender: 'boy' },
    flags: { has_bestiary: true },
    luminas: {
      bravoure: { mastered: true }, ecorce: { mastered: true }, seve_douce: { xp: 35 }, garde_feu: { mastered: true },
      percant: { xp: 12 }, econome: { mastered: true }, solidite: { xp: 0 }, mire: { xp: 4 }, rouille: { mastered: true },
    },
  });
  for (const species of ['galtza', 'tarasquin']) addCreature(state, createCreature(species, 24, rng), rng);
  state.party[0].luminas = ['bravoure', 'seve_douce'];
  state.party[1].luminas = ['percant', 'ecorce'];
  return state;
}

async function runLuminaStep(step, { scenes, startGame }) {
  while (scenes.size > 1) scenes.pop();
  const state = luminaState();
  startGame(state, { map: 'cendrelune', x: 3, y: 9, facing: 'down' });
  await wait(0.5);
  const [galtza] = state.party;
  if (step === 'luminas-collection' || step === 'luminas-detail') {
    const screen = new LuminaCollectionScreen(state);
    screen.list.index = screen.list.items.indexOf('seve_douce');
    screen.detail = step === 'luminas-detail';
    scenes.push(screen);
  } else if (step === 'luminas-summary' || step === 'luminas-summary-detail') {
    const summary = new SummaryScreen(state.party, 0, { party: state.party, state });
    summary.page = LUMINAS_PAGE;
    if (step === 'luminas-summary-detail') summary.luminaCursor = 1;
    scenes.push(summary);
  } else {
    if (step === 'luminas-over') galtza.luminas.push('colosse', 'soif');
    const screen = new LuminaEquipScreen(state, galtza);
    screen.warned = true;
    if (step !== 'luminas-equip' && step !== 'luminas-over') {
      screen.update(0, { repeat: () => false, justPressed: (key) => key === 'right' });
      if (step === 'luminas-move') screen.adding.index = screen.adding.items.indexOf('percant');
    }
    scenes.push(screen);
    if (step === 'luminas-move') askYesNo(scenes, getText('lumina_move_ask'), { context: { LUMINA: 'Perçant', CREATURE: 'Tarasquin' } });
  }
  return wait(1.2);
}
