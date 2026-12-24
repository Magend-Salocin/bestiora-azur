// Battle without rendering for the autoplay pilot. Mirrors BattleScene (src/battle/ui/battle-scene.js):
// same engine calls, same writes to the game state (money, items used, party, capture, evolutions,
// Luminas). The player side is played by a simple policy: heal when low, catch when told to,
// otherwise the smart AI move choice.
import { CREATURES_BY_ID } from '../../src/data/creatures.js';
import { ITEMS_BY_ID } from '../../src/data/items.js';
import { MOVES_BY_ID } from '../../src/data/moves.js';
import { chooseAction, chooseReplacement } from '../../src/battle/logic/ai.js';
import { partyAfterBattle } from '../../src/battle/logic/battle-state.js';
import { evolveCreature } from '../../src/battle/logic/creature.js';
import {
  answerLearnMove, chooseSwitch, createBattle, currentPending, getAvailableActions, resolveTurn,
} from '../../src/battle/logic/engine.js';
import {
  applyBattleMastery, trainerLuminaReward, wildLuminaReward,
} from '../../src/battle/logic/luminas.js';
import { addCreature, addMoney, hasItem, markSeen, removeItem } from '../../src/state/game-state.js';

const MAX_TURNS = 300;
const HEAL_THRESHOLD = 0.3;
const HEAL_ITEMS = ['potion_totale', 'grande_potion', 'potion_forte', 'potion'];
const CAPSULES = ['hyper_capsule', 'super_capsule', 'capsule'];

/** Expected value of a move for the learn-move choice: power, accuracy and same-type bonus. */
export function moveValue(creature, moveId) {
  const move = MOVES_BY_ID[moveId];
  if (!move || !move.power) return 0;
  const stab = CREATURES_BY_ID[creature.species].types.includes(move.type) ? 1.5 : 1;
  return move.power * ((move.accuracy ?? 100) / 100) * stab;
}

/** Slot to forget for `moveId` (weakest attack), or null to keep the current moves. */
function slotToForget(creature, moveId) {
  const value = moveValue(creature, moveId);
  let weakest = null;
  creature.moves.forEach((slot, index) => {
    const slotValue = moveValue(creature, slot.id);
    if (weakest === null || slotValue < weakest.value) weakest = { index, value: slotValue };
  });
  return weakest && value > weakest.value ? weakest.index : null;
}

function healAction(battle, state) {
  const side = battle.sides[0];
  const active = side.party[side.active];
  if (active.hp <= 0 || active.hp >= active.stats.hp * HEAL_THRESHOLD) return null;
  const itemId = HEAL_ITEMS.find((id) => hasItem(state, id));
  return itemId ? { type: 'item', itemId, target: side.active } : null;
}

function catchAction(battle, state) {
  const enemy = battle.sides[1].party[battle.sides[1].active];
  if (enemy.hp > enemy.stats.hp * 0.5 && enemy.level > 4) return null;
  const itemId = CAPSULES.find((id) => hasItem(state, id));
  return itemId ? { type: 'item', itemId } : null;
}

function playerAction(battle, state, rng, wantsCapture) {
  const available = getAvailableActions(battle, 0);
  if (available.forced) return available.forced;
  const heal = healAction(battle, state);
  if (heal) return heal;
  if (wantsCapture) {
    const capture = catchAction(battle, state);
    if (capture) return capture;
  }
  const action = chooseAction(battle, 0, rng, 'smart');
  // The smart AI may drink a free potion: the player only uses what the bag holds.
  return action.type === 'item' ? chooseAction(battle, 0, rng, 'basic') : action;
}

/**
 * Plays one battle to the end. options: { kind, enemyParty, trainer?, legendary?, onLose, wantsCapture? }.
 * Returns { result: 'win' | 'lose' | 'run' | 'caught', turns, caught?, rewards }.
 */
export function playBattle(state, rng, { kind, enemyParty, trainer = null, legendary = false, onLose = 'blackout', wantsCapture = false }) {
  let battle = createBattle({
    kind,
    playerParty: state.party,
    luminas: state.luminas,
    legendary,
    enemyParty,
    trainer: trainer && { id: trainer.id, class: trainer.class, name: trainer.name, moneyBase: trainer.moneyBase, ai: trainer.ai, tier: trainer.tier },
  });
  for (const creature of enemyParty) markSeen(state, creature.species);
  const evolutions = new Map();
  let moneyGained = 0;

  const absorb = (events) => {
    for (const event of events) {
      if (event.type === 'item_used' && event.side === 0) removeItem(state, event.item);
      else if (event.type === 'evolution_pending') evolutions.set(event.index, event.target);
      else if (event.type === 'money_gain') moneyGained = event.amount;
      else if (event.type === 'switch_in' && event.side === 1) markSeen(state, event.species);
    }
  };

  while (!battle.outcome && battle.turn < MAX_TURNS) {
    const pending = currentPending(battle);
    let step;
    if (pending?.type === 'need_switch') {
      step = chooseSwitch(battle, chooseReplacement(battle, 0));
    } else if (pending?.type === 'learn_move') {
      const creature = battle.sides[0].party[pending.index];
      step = answerLearnMove(battle, slotToForget(creature, pending.move));
    } else {
      const action = playerAction(battle, state, rng, wantsCapture);
      step = resolveTurn(battle, action, chooseAction(battle, 1, rng), rng);
    }
    battle = step.state;
    absorb(step.events);
  }

  const outcome = battle.outcome ?? 'lose';
  const rewards = [];
  if (outcome === 'win' && kind === 'trainer' && moneyGained > 0) addMoney(state, moneyGained);
  if (outcome === 'lose' && onLose === 'blackout') addMoney(state, -Math.floor(state.money / 2));

  applyBattleMastery(state, battle);
  let reward = null;
  if (outcome === 'win' && kind === 'trainer') reward = trainerLuminaReward(state, trainer, rng);
  else if ((outcome === 'win' || outcome === 'caught') && kind === 'wild' && !legendary) reward = wildLuminaReward(state, rng);
  if (reward) rewards.push(reward);

  state.party = partyAfterBattle(battle);
  let caught = null;
  if (outcome === 'caught') {
    caught = structuredClone(battle.sides[1].party[battle.sides[1].active]);
    caught.originalTrainer = state.player.name;
    addCreature(state, caught, rng);
  }
  if (outcome !== 'lose') {
    for (const [index, target] of evolutions) if (state.party[index]) evolveCreature(state.party[index], target);
  }
  const result = { win: 'win', lose: 'lose', fled: 'run', caught: 'caught' }[outcome] ?? 'win';
  return { result, turns: battle.turn, caught, rewards, timedOut: !battle.outcome };
}

export const isHealItem = (id) => HEAL_ITEMS.includes(id);
export const isCapsule = (id) => CAPSULES.includes(id) || ITEMS_BY_ID[id]?.use?.effect === 'catch';
