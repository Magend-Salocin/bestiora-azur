// Autoplay pilot: runs the real OverworldScene in Node, without rendering or audio, and plays the
// route of route.js. Dialogs are skipped, questions are answered by a policy, battles are played by
// headless-battle.js. Every blockage is thrown as a PilotError with the map, position and step.
import { readFileSync } from 'node:fs';
import { createRng } from '../../src/engine/rng.js';
import { autoLoadout } from '../../src/battle/logic/luminas.js';
import { createCreature } from '../../src/battle/logic/creature.js';
import { LEGENDARY_BATTLE_MUSIC } from '../../src/data/music.js';
import { GAME_START, HOME_RESPAWN, MAPS } from '../../src/data/maps/index.js';
import { ITEMS_BY_ID } from '../../src/data/items.js';
import { TRAINERS_BY_ID } from '../../src/data/trainers.js';
import { fieldAbilityStatus } from '../../src/data/field-abilities.js';
import { hooks, resetHooks, setHooks } from '../../src/overworld/hooks.js';
import { isMoving } from '../../src/overworld/actor.js';
import { OverworldScene } from '../../src/overworld/overworld-scene.js';
import { DELTAS, DIRECTIONS, OPPOSITE, step } from '../../src/overworld/directions.js';
import {
  createGameState, hasBadge, hasFlag, hasItem, healParty, isPartyAlive, setGameState,
} from '../../src/state/game-state.js';
import { availableStock, buyItem } from '../../src/state/shop.js';
import { storeCreature } from '../../src/state/storage.js';
import { setOptions } from '../../src/state/options.js';
import { buildTrainerParty, trainerBattleConfig } from '../../src/battle/ui/battle-setup.js';
import { applyItem } from '../../src/battle/logic/items.js';
import { pickEncounter } from '../../src/overworld/encounters.js';
import { CREATURES_BY_ID } from '../../src/data/creatures.js';
import { getEffectiveness } from '../../src/data/types.js';
import { trainerParty } from '../../src/data/trainers.js';
import { isCapsule, playBattle } from './headless-battle.js';
import { createNavigator, nodeKey } from './navigator.js';

const TILESETS = JSON.parse(readFileSync(new URL('../../assets/atlas/tiles.json', import.meta.url), 'utf8')).meta.tilesets;
const DT = 1 / 60;
const IDLE_TIMEOUT_FRAMES = 60 * 120; // two minutes of game time for one script
const STEP_TIMEOUT_FRAMES = 90;
const MAX_REPLANS = 400;

export class PilotError extends Error {
  constructor(message, details) {
    super(message);
    this.details = details;
  }
}

/** The overworld without screens: dialogs resolve at once, questions go to the pilot. */
class HeadlessOverworld extends OverworldScene {
  constructor(options, pilot) {
    super(options);
    this.pilot = pilot;
  }

  say(textId) {
    this.pilot.onText(textId);
    return Promise.resolve();
  }

  ask(textId) {
    this.pilot.onText(textId);
    return Promise.resolve(this.pilot.answer(textId));
  }

  scriptContext() {
    return {
      ...super.scriptContext(),
      trade: async () => false,
      setRivalName: async () => {},
    };
  }
}

const fakeManager = {
  fadeIn: async () => {},
  fadeOut: async () => {},
  push() {
    throw new Error('A screen was opened in headless mode');
  },
  pop() {},
};

function fakeInput() {
  return {
    held: null,
    run: false,
    pressA: false,
    isDown(key) {
      return key === this.held || (key === 'b' && this.run);
    },
    justPressed(key) {
      if (key === 'a' && this.pressA) {
        this.pressA = false;
        return true;
      }
      return false;
    },
  };
}

export function createPilot({ seed = 1, starter = 'korrigan', log = () => {} } = {}) {
  const rng = createRng(seed);
  const state = createGameState({ player: { name: 'Elio', gender: 'boy' } });
  setGameState(state);
  setOptions({ autosave: false });
  const input = fakeInput();
  const stats = {
    frames: 0, battles: [], blackouts: 0, texts: 0, steps: 0, credits: false, events: [], wild: 0, captures: 0, farm: 0, farmSessions: [],
  };
  const lossesByTrainer = new Map();
  let lastLoss = null;
  let lastEncounterMap = null;
  const visitedEncounterMaps = new Map();
  let currentStep = null;
  let stepDone = null; // `until` of the current step: travels stop as soon as it holds
  let healing = false;
  let eventCounter = 0;

  const pilot = {
    onText() {
      stats.texts += 1;
    },
    answer(textId) {
      // Never give away a creature or start a trade; everything else: yes.
      if (/nickname|surnom|release|relach/i.test(textId)) return false;
      return true;
    },
  };

  const scene = new HeadlessOverworld({ start: GAME_START, tilesets: TILESETS, state, respawn: HOME_RESPAWN }, pilot);
  scene.rng = createRng(seed + 1);
  scene.manager = fakeManager;
  const navigator = createNavigator(scene, TILESETS);

  // ---- Hooks ---------------------------------------------------------------------------

  const CAPTURE_CAPSULES = ['capsule', 'super_capsule', 'hyper_capsule'];
  const strongestLevel = () => Math.max(0, ...state.party.map((creature) => creature.level));
  const weakestIndex = () => state.party.reduce((low, creature, index) => (creature.level < state.party[low].level ? index : low), 0);

  /**
   * Team size of the balance model (tools/balance-check.js): the starter and two captures until the
   * fourth badge, then one more creature every two badges, six for the League.
   */
  const PARTY_CAP_BY_BADGES = [3, 3, 3, 3, 4, 4, 5, 5, 6];
  const partyCap = () => PARTY_CAP_BY_BADGES[Math.min(8, state.badges.length)];

  /** A normal player: new species near the team's level, or one that beats the weakest member. */
  function wantsCapture(species, level) {
    if (!CAPTURE_CAPSULES.some((id) => hasItem(state, id)) || state.bestiary.caught[species]) return false;
    if (state.party.length < 2) return true;
    if (level < strongestLevel() - 8) return false;
    return state.party.length < partyCap() || level > state.party[weakestIndex()].level + 2;
  }

  /** Above the team size, the weakest creatures go to the boxes. */
  function trimParty() {
    while (state.party.length > partyCap()) {
      const [weakest] = state.party.splice(weakestIndex(), 1);
      storeCreature(state.storage, weakest);
    }
  }

  /** A capture sent to the boxes replaces the weakest party member when it is stronger. */
  function promoteCapture(caught) {
    trimParty();
    if (!caught || state.party.includes(caught)) return;
    const box = state.storage.boxes.find((entry) => entry.creatures.includes(caught));
    if (!box) return;
    if (state.party.length < partyCap()) {
      box.creatures.splice(box.creatures.indexOf(caught), 1);
      state.party.push(caught);
      return;
    }
    const weakest = weakestIndex();
    if (caught.level <= state.party[weakest].level) return;
    box.creatures.splice(box.creatures.indexOf(caught), 1, state.party[weakest]);
    state.party[weakest] = caught;
  }

  /** Wild battle lead: the weakest healthy creature that can still hold its own. */
  function leadForWild(level) {
    const candidates = state.party.filter((creature) => creature.hp > creature.stats.hp / 3 && creature.level >= level - 3);
    if (candidates.length === 0) return;
    const lead = candidates.reduce((low, creature) => (creature.level < low.level ? creature : low));
    state.party.splice(state.party.indexOf(lead), 1);
    state.party.unshift(lead);
  }

  function wildBattle(creature, level, legendary = false) {
    leadForWild(level);
    const capture = legendary ? hasItem(state, 'capsule_maitresse') || wantsCapture(creature, level) : wantsCapture(creature, level);
    const outcome = playBattle(state, rng, {
      kind: 'wild', enemyParty: [createCreature(creature, level, rng)], legendary, wantsCapture: capture,
    });
    if (outcome.result === 'caught') {
      stats.captures += 1;
      promoteCapture(outcome.caught && state.storage.boxes.flatMap((box) => box.creatures).find((entry) => entry.uid === outcome.caught.uid));
    }
    return outcome;
  }

  const topLevels = () => [...state.party].map((creature) => creature.level).sort((a, b) => b - a).slice(0, 3);
  const meanTopLevel = () => topLevels().reduce((sum, level) => sum + level, 0) / Math.max(1, topLevels().length);

  /** How well a species fares against a trainer's team: its attacks minus theirs, by type. */
  function matchupScore(species, trainerId) {
    const types = CREATURES_BY_ID[species].types;
    return trainerParty(TRAINERS_BY_ID[trainerId], state.starter).reduce((score, member) => {
      const enemyTypes = CREATURES_BY_ID[member.creature].types;
      const offense = Math.max(...types.map((type) => getEffectiveness(type, enemyTypes)));
      const defense = Math.max(...enemyTypes.map((type) => getEffectiveness(type, types)));
      return score + offense - defense;
    }, 0);
  }

  const encounterTables = (map) => ['grass', 'cave', 'water'].filter((kind) => map.encounters[kind]).map((kind) => map.encounters[kind]);

  /** Best species of the zones already visited against this trainer, with the table to find it. */
  function findCounter(trainerId) {
    const teamScore = Math.min(...state.party.map((creature) => matchupScore(creature.species, trainerId)));
    let best = null;
    for (const map of visitedEncounterMaps.values()) {
      for (const table of encounterTables(map)) {
        for (const entry of table) {
          if (entry.maxLevel < meanTopLevel() - 6) continue;
          if (state.party.some((creature) => creature.species === entry.creature)) continue;
          const score = matchupScore(entry.creature, trainerId);
          if (score > teamScore && (!best || score > best.score)) best = { species: entry.creature, table, map: map.id, score };
        }
      }
    }
    return best;
  }

  /**
   * Fallback after two losses against the same trainer, as a player would do: catch a species of
   * the zones already visited that counters this trainer, then wild battles of the last zone until
   * the newcomer is near the team's level and the team gained two levels. Counted apart
   * (stats.farm): a sign of a difficulty spike for a player who does not farm.
   */
  function grind(trainerId) {
    const map = lastEncounterMap;
    if (!map) return;
    const counter = findCounter(trainerId);
    const start = meanTopLevel();
    let battles = 0;
    let recruit = null;
    const fight = (table) => {
      healParty(state);
      const encounter = pickEncounter(table, rng);
      battles += 1;
      if (counter && !recruit && encounter.creature === counter.species && CAPTURE_CAPSULES.some((id) => hasItem(state, id))) {
        const outcome = playBattle(state, rng, { kind: 'wild', enemyParty: [createCreature(counter.species, encounter.level, rng)], wantsCapture: true });
        if (outcome.result === 'caught') {
          stats.captures += 1;
          recruit = replaceWorstMatchup(outcome.caught.uid, trainerId);
        }
        return;
      }
      wildBattle(encounter.creature, encounter.level);
    };
    while (counter && !recruit && battles < 120) {
      if (!CAPTURE_CAPSULES.some((id) => hasItem(state, id))) addItemsBought('capsule', 5);
      fight(counter.table);
    }
    const table = encounterTables(map)[0];
    while (battles < 200 && (meanTopLevel() < start + 2 || (recruit && state.party.includes(recruit) && recruit.level < meanTopLevel() - 6))) {
      fight(table);
    }
    healParty(state);
    stats.farm += battles;
    stats.farmSessions.push({ before: trainerId, map: map.id, battles, from: Math.round(start), to: Math.round(meanTopLevel()), counter: recruit?.species ?? null });
    lossesByTrainer.set(trainerId, 0);
  }

  /** Capsules bought during a farm session (the player walks back to a Comptoir). */
  function addItemsBought(itemId, count) {
    if (state.money >= ITEMS_BY_ID[itemId].price * count) buyItem(state, itemId, count);
  }

  /** The new counter takes the place of the party member with the worst matchup. */
  function replaceWorstMatchup(uid, trainerId) {
    const box = state.storage.boxes.find((entry) => entry.creatures.some((creature) => creature.uid === uid));
    const inParty = state.party.find((creature) => creature.uid === uid);
    if (inParty) return inParty;
    if (!box) return null;
    const caught = box.creatures.find((creature) => creature.uid === uid);
    const worst = state.party.reduce((low, creature, index) => (
      matchupScore(creature.species, trainerId) < matchupScore(state.party[low].species, trainerId) && creature.species !== state.starter ? index : low
    ), state.party.findIndex((creature) => creature.species !== state.starter) === -1 ? 0 : state.party.findIndex((creature) => creature.species !== state.starter));
    box.creatures.splice(box.creatures.indexOf(caught), 1, state.party[worst]);
    state.party[worst] = caught;
    return caught;
  }


  function record(kind, id, outcome, extra = {}) {
    eventCounter += 1;
    const entry = { kind, id, outcome, map: scene.map.id, levels: state.party.map((creature) => creature.level), ...extra };
    if (kind === 'trainer') stats.battles.push(entry);
    if (outcome === 'lose') stats.blackouts += 1;
    log(entry);
  }

  setHooks({
    playSfx() {},
    playMusic() {},
    stopMusic: async () => {},
    saveGame: async () => true,
    healParty: () => healParty(state),
    chooseStarter: async () => starter,
    nameRival: async () => null,
    startBattle: async (trainer, { onLose = 'blackout' } = {}) => {
      if (!isPartyAlive(state)) return 'run';
      if ((lossesByTrainer.get(trainer.id) ?? 0) >= 2) grind(trainer.id);
      equipLuminas();
      strongestFirst();
      const outcome = playBattle(state, rng, {
        kind: 'trainer',
        enemyParty: buildTrainerParty(trainer, rng, state.starter),
        trainer: trainerBattleConfig(trainer, state),
        onLose,
      });
      lossesByTrainer.set(trainer.id, outcome.result === 'lose' ? (lossesByTrainer.get(trainer.id) ?? 0) + 1 : 0);
      if (outcome.result === 'lose') lastLoss = trainer.id;
      record('trainer', trainer.id, outcome.result, { turns: outcome.turns });
      return outcome.result;
    },
    startWildBattle: async ({ creature, level, legendary = false }) => {
      if (!isPartyAlive(state)) return 'run';
      equipLuminas();
      stats.wild += 1;
      const outcome = wildBattle(creature, level, legendary);
      record('wild', creature, outcome.result, { level });
      return outcome.result;
    },
    openMenu: async (menu, params = {}) => {
      eventCounter += 1;
      if (menu === 'shop') shop(params.stock ?? []);
      if (menu === 'credits') stats.credits = true;
      stats.events.push(`menu:${menu}`);
      return null;
    },
  });
  // Unused by headless mode but must not be the audio defaults.
  void LEGENDARY_BATTLE_MUSIC;

  // ---- Team policy ------------------------------------------------------------------------

  /** Each creature fills its capacity from what the others do not hold (unmastered Luminas once). */
  function equipLuminas() {
    const taken = new Set();
    for (const creature of state.party) {
      const collection = Object.fromEntries(Object.entries(state.luminas).filter(([id, entry]) => entry.mastered || !taken.has(id)));
      creature.luminas = autoLoadout(creature, collection);
      for (const id of creature.luminas) if (!state.luminas[id]?.mastered) taken.add(id);
    }
  }

  /**
   * Comptoir: keeps a stock of healing items and capsules, spends at most 60 % of the money.
   * Before the League (no Halte inside), up to 90 % and twice the healing items.
   */
  function shop(stock) {
    const items = availableStock(stock, state);
    const league = scene.map.id === 'comptoir_citadelle';
    const budget = () => state.money * (league ? 0.9 : 0.6);
    const heals = league ? 2 : 1;
    const wanted = [
      ['potion_totale', 4 * heals], ['grande_potion', 8 * heals], ['potion_forte', 8], ['potion', 8],
      ['ranimant', 4 * heals], ['hyper_capsule', 6], ['super_capsule', 6], ['capsule', 8],
    ];
    const bestHeal = ['potion_totale', 'grande_potion', 'potion_forte', 'potion'].find((id) => items.includes(id) && ITEMS_BY_ID[id].price * 4 <= budget());
    const bestCapsule = ['hyper_capsule', 'super_capsule', 'capsule'].find((id) => items.includes(id) && ITEMS_BY_ID[id].price * 3 <= budget());
    for (const [id, count] of wanted) {
      if (id !== bestHeal && id !== bestCapsule && id !== 'ranimant') continue;
      if (!items.includes(id)) continue;
      const missing = count - (state.bag[id] ?? 0);
      const affordable = Math.floor(budget() / ITEMS_BY_ID[id].price);
      const quantity = Math.min(missing, affordable);
      if (quantity > 0) buyItem(state, id, quantity);
    }
  }

  /** Between League rooms: revive and heal with the bag, like the balance model. */
  function useItemsOnParty() {
    for (const [index, creature] of state.party.entries()) {
      if (creature.hp <= 0) {
        const revive = ['ranimant_max', 'ranimant'].find((id) => hasItem(state, id));
        if (!revive) continue;
        applyItem(ITEMS_BY_ID[revive], creature, 0, index);
        state.bag[revive] -= 1;
        if (!state.bag[revive]) delete state.bag[revive];
      }
      while (creature.hp > 0 && creature.hp < creature.stats.hp) {
        const heal = ['potion_totale', 'grande_potion', 'potion_forte', 'potion'].find((id) => hasItem(state, id));
        if (!heal) break;
        applyItem(ITEMS_BY_ID[heal], creature, 0, index);
        state.bag[heal] -= 1;
        if (!state.bag[heal]) delete state.bag[heal];
      }
    }
  }

  // ---- Frame pump -----------------------------------------------------------------------

  async function frame() {
    scene.update(DT, input);
    if (scene.map.encounters) {
      lastEncounterMap = scene.map;
      visitedEncounterMaps.set(scene.map.id, scene.map);
    }
    state.playTime += DT;
    stats.frames += 1;
    await new Promise((resolve) => setImmediate(resolve));
  }

  const isIdle = () => !scene.busy && !isMoving(scene.player) && !scene.sliding && !scene.current;

  async function waitIdle(reason = 'script') {
    for (let i = 0; i < IDLE_TIMEOUT_FRAMES; i += 1) {
      if (isIdle()) {
        // One more frame: an arrival may start a script on the next update.
        await frame();
        if (isIdle()) return;
      }
      await frame();
    }
    fail(`${reason} ne se termine pas`);
  }

  function where() {
    return { map: scene.map.id, x: scene.player.x, y: scene.player.y, step: currentStep };
  }

  function fail(message, extra = {}) {
    throw new PilotError(message, { ...where(), ...extra });
  }

  const position = () => ({ map: scene.map.id, x: scene.player.x, y: scene.player.y, surfing: scene.surfing });

  function abilities() {
    const ok = (ability) => fieldAbilityStatus(ability, { hasItem: (item) => hasItem(state, item), hasBadge: (badge) => hasBadge(state, badge) }) === 'ok';
    return { cut: ok('cut'), surf: ok('surf'), climb: ok('climb'), strength: ok('strength') };
  }

  // ---- Movement ---------------------------------------------------------------------------

  /** One move of a planned path. Returns false when the player did not move as planned. */
  async function perform(move) {
    const before = eventCounter;
    if (move.action === 'walk') {
      input.held = move.direction;
      input.run = hasItem(state, 'chaussures');
      let moved = false;
      for (let i = 0; i < STEP_TIMEOUT_FRAMES; i += 1) {
        await frame();
        if (isMoving(scene.player) || scene.busy) {
          moved = true;
          break;
        }
      }
      input.held = null;
      input.run = false;
      if (!moved) return false;
    } else if (move.action === 'push' || move.action === 'pickup') {
      scene.player.facing = move.direction;
      input.pressA = true;
      await frame();
      await waitIdle(move.action === 'push' ? 'pousser un rocher' : 'ramasser un objet');
      return perform({ ...move, action: 'walk' });
    } else {
      scene.player.facing = move.direction;
      input.pressA = true;
      await frame();
      if (!scene.busy && !isMoving(scene.player)) return false;
    }
    await waitIdle(`déplacement ${move.action}`);
    stats.steps += 1;
    return eventCounter === before && nodeKey(position()) === nodeKey(move.to);
  }

  /** Walks until `isGoal(node)`; replans after any surprise (battle, script, blocked step). */
  async function travel(isGoal, label, { isGoalTile, stopIf } = {}) {
    let blockedTries = 0;
    for (let attempt = 0; attempt < MAX_REPLANS; attempt += 1) {
      await waitIdle();
      if (isGoal(position()) || stopIf?.() || (!healing && stepDone?.(state))) return;
      if (!healing) await healIfNeeded(0.4);
      const path = navigator.findPath(position(), isGoal, abilities(), { isGoalTile });
      if (!path) {
        blockedTries += 1;
        if (blockedTries > 12) fail(`chemin impossible vers ${label}`);
        // A wandering NPC may be in the way: let it move.
        for (let i = 0; i < 120; i += 1) await frame();
        continue;
      }
      blockedTries = 0;
      for (const move of path) {
        if (!(await perform(move))) break;
      }
    }
    fail(`trop de détours vers ${label}`);
  }

  // ---- Goals ------------------------------------------------------------------------------

  function liveActor(mapId, actorId) {
    if (scene.map.id === mapId) return scene.actors.find((actor) => actor.id === actorId || actor.trainerId === actorId) ?? null;
    return null;
  }

  function actorDefinition(mapId, actorId) {
    const map = MAPS[mapId];
    if (!map) fail(`carte inconnue ${mapId}`);
    return [...(map.npcs ?? []), ...(map.trainers ?? [])].find((actor) => actor.id === actorId || actor.trainer === actorId) ?? null;
  }

  /** Tiles from which pressing A talks to the actor, with the direction to face. */
  function talkSpots(mapId, actorId) {
    const live = liveActor(mapId, actorId);
    const definition = actorDefinition(mapId, actorId);
    if (!definition) fail(`PNJ ${actorId} absent de ${mapId}`);
    if (live && !live.visible) fail(`PNJ ${actorId} caché sur ${mapId}`);
    if (!live && !scene.isShown(definition)) fail(`PNJ ${actorId} caché sur ${mapId}`);
    const { x, y } = live ?? definition;
    const map = navigator.mapOf(mapId);
    const spots = [];
    for (const direction of DIRECTIONS) {
      const facing = OPPOSITE[direction];
      const near = step(x, y, direction);
      spots.push({ x: near.x, y: near.y, facing });
      if (map.inBounds(near.x, near.y) && map.metatileAt(near.x, near.y)?.counter) {
        const far = step(x, y, direction, 2);
        spots.push({ x: far.x, y: far.y, facing });
      }
    }
    return spots;
  }

  async function talk(mapId, actorId) {
    const spots = talkSpots(mapId, actorId);
    const isGoal = (node) => node.map === mapId && spots.some((spot) => spot.x === node.x && spot.y === node.y);
    await travel(isGoal, `${actorId} (${mapId})`);
    if (scene.map.id !== mapId) return false;
    // The NPC may have moved meanwhile: recompute from the live position.
    const fresh = talkSpots(mapId, actorId).find((spot) => spot.x === scene.player.x && spot.y === scene.player.y);
    if (!fresh) return false;
    scene.player.facing = fresh.facing;
    input.pressA = true;
    await frame();
    await waitIdle(`dialogue avec ${actorId}`);
    return true;
  }

  /** `stopIf()`: ends the walk early (a script warped the player, a battle was lost…). */
  async function reach(mapId, x, y, { stopIf } = {}) {
    await travel((node) => node.map === mapId && node.x === x && node.y === y, `${mapId} (${x},${y})`, {
      isGoalTile: (id, tx, ty) => id === mapId && tx === x && ty === y,
      stopIf,
    });
  }

  async function goToMap(mapId) {
    await travel((node) => node.map === mapId, mapId);
  }

  function findTrainer(trainerId) {
    for (const map of Object.values(MAPS)) {
      if ((map.trainers ?? []).some((entry) => entry.trainer === trainerId)) return map.id;
    }
    return null;
  }

  async function fightTrainer(trainerId) {
    const mapId = findTrainer(trainerId);
    if (!mapId) fail(`dresseur ${trainerId} introuvable`);
    for (let attempt = 0; attempt < 6 && !hasFlag(state, `trainer_${trainerId}`); attempt += 1) {
      await talk(mapId, trainerId);
    }
    if (!hasFlag(state, `trainer_${trainerId}`)) fail(`dresseur ${trainerId} jamais battu`);
  }

  /** Nearest Halte nurse: heals the party and sets the respawn point. */
  async function healAtHalte() {
    const haltes = Object.values(MAPS).filter((map) => map.id.startsWith('halte_'));
    const spotsByMap = new Map(haltes.map((map) => [map.id, talkSpots(map.id, 'infirmiere')]));
    const isGoal = (node) => spotsByMap.get(node.map)?.some((spot) => spot.x === node.x && spot.y === node.y);
    healing = true;
    try {
      await travel(isGoal, 'une Halte');
      await talk(scene.map.id, 'infirmiere');
      await restock(scene.map.id.replace('halte_', 'comptoir_'));
    } finally {
      healing = false;
    }
  }

  const stockOf = (ids) => ids.reduce((sum, id) => sum + (state.bag[id] ?? 0), 0);

  /** After a Halte: the Comptoir next door when capsules or healing items run low. */
  async function restock(comptoirId) {
    if (!MAPS[comptoirId] || state.money < 1000) return;
    if (stockOf(CAPTURE_CAPSULES) >= 4 && stockOf(['potion', 'potion_forte', 'grande_potion', 'potion_totale']) >= 4) return;
    await talk(comptoirId, 'vendeur');
  }

  function partyHealth() {
    const total = state.party.reduce((sum, creature) => sum + creature.stats.hp, 0);
    const current = state.party.reduce((sum, creature) => sum + Math.max(0, creature.hp), 0);
    return total > 0 ? current / total : 1;
  }

  async function healIfNeeded(threshold = 0.6) {
    if (state.party.length === 0 || scene.map.league) return;
    const fainted = state.party.some((creature) => creature.hp <= 0);
    if (partyHealth() >= threshold && !fainted) return;
    await healAtHalte();
  }

  /** Strongest healthy creature leads (trainer battles, scripted fights). */
  function strongestFirst() {
    state.party.sort((a, b) => (b.hp > 0) - (a.hp > 0) || b.level - a.level);
  }

  /** Weakest healthy creature leads (wild battles while walking share the experience). */
  function weakestFirst() {
    state.party.sort((a, b) => (b.hp > 0) - (a.hp > 0) || a.level - b.level);
  }

  return {
    scene, state, stats, navigator, input,
    talk, reach, goToMap, fightTrainer, healAtHalte, healIfNeeded, waitIdle, frame, useItemsOnParty,
    strongestFirst, weakestFirst, equipLuminas, position, fail, trimParty,
    /** Farm session against the last trainer that won (after repeated failures of a step). */
    grindAfterLosses() {
      if (lastLoss) grind(lastLoss);
    },
    setStep(stepName, until = null) {
      currentStep = stepName;
      stepDone = until;
    },
    async press(direction) {
      if (direction) scene.player.facing = direction;
      input.pressA = true;
      await frame();
      await waitIdle('interaction');
    },
    async walk(direction, count = 1) {
      for (let i = 0; i < count; i += 1) {
        const target = step(scene.player.x, scene.player.y, direction);
        const ok = await perform({ direction, action: 'walk', to: { ...position(), ...target } });
        if (!ok && nodeKey(position()) !== nodeKey({ ...position(), ...target })) return false;
      }
      return true;
    },
    dispose() {
      resetHooks();
    },
    hooks,
    DELTAS,
  };
}
