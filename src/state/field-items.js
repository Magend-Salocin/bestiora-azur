// Items used from the bag outside battle (pure). The bag screen asks for the target, shows the
// messages and runs the evolution or move-learning scenes from the returned result.
import { ITEMS_BY_ID } from '../data/items.js';
import { MAX_LEVEL, expForLevel } from '../data/formulas.js';
import { getSpecies, recalculateStats } from '../battle/logic/creature.js';
import { gainExperience } from '../battle/logic/experience.js';
import { applyItem, itemProblem } from '../battle/logic/items.js';
import { addLinkXp } from '../battle/logic/links.js';
import { LINK_CONFIG } from '../data/links.js';
import { LUMINA_CONFIG } from '../data/luminas.js';
import { luminaBonusOf } from '../battle/logic/luminas.js';
import { hasItem, removeItem } from './game-state.js';

export const VITAMIN_LIMIT = 100;
const CREATURE_EFFECTS = ['heal_hp', 'revive', 'cure_status', 'restore_pp', 'level_up', 'evolve', 'add_training', 'lumina_capacity'];

/** What the item needs: 'creature', 'move' (creature then move), 'link' (creature then link), or 'none'. */
export function fieldItemTarget(itemId) {
  const { effect, params } = ITEMS_BY_ID[itemId].use;
  if (effect === 'restore_pp' && !params.allMoves) return 'move';
  if (effect === 'link_xp') return 'link';
  return CREATURE_EFFECTS.includes(effect) ? 'creature' : 'none';
}

/** Species reached by using an evolution item, or null. */
export function stoneEvolution(creature, itemId) {
  const evolutions = getSpecies(creature.species).evolution;
  const list = Array.isArray(evolutions) ? evolutions : evolutions ? [evolutions] : [];
  return list.find((evolution) => evolution.method === 'item' && evolution.value === itemId)?.to ?? null;
}

/**
 * Link XP item: without `linkIndex`, whether any link of the creature can still progress;
 * with it, whether that link exists and is below the max level.
 */
function linkXpProblem(creature, linkIndex) {
  const links = creature.links ?? [];
  if (linkIndex === undefined) return links.some((link) => link.level < LINK_CONFIG.maxLevel) ? null : 'max_level';
  const link = links[linkIndex];
  if (!link) return 'no_target';
  return link.level >= LINK_CONFIG.maxLevel ? 'max_level' : null;
}

/** Why the item cannot be used on this creature (null = usable). `moveIndex`: move, or link for a link XP item. */
export function fieldItemProblem(itemId, creature, moveIndex) {
  const item = ITEMS_BY_ID[itemId];
  const { effect, params } = item.use;
  if (item.use.context !== 'field' && item.use.context !== 'both') return 'not_here';
  if (['heal_hp', 'revive', 'cure_status', 'restore_pp'].includes(effect)) return itemProblem(item, creature, moveIndex);
  if (!creature) return 'no_target';
  if (effect === 'level_up') return creature.level >= MAX_LEVEL ? 'max_level' : null;
  if (effect === 'evolve') return stoneEvolution(creature, itemId) ? null : 'no_effect';
  if (effect === 'add_training') return creature.training[params.stat] >= VITAMIN_LIMIT ? 'no_effect' : null;
  if (effect === 'link_xp') return linkXpProblem(creature, moveIndex);
  if (effect === 'lumina_capacity') return luminaBonusOf(creature) >= LUMINA_CONFIG.specialBonus.max ? 'no_effect' : null;
  return null;
}

/**
 * Uses a creature item: consumes it and returns
 * { events, evolution (species id or null), learnPrompts (move ids), leveledUp, link }.
 * `moveIndex` is the link index for a link XP item (required). The item is only consumed on success.
 */
export function useItemOnCreature(state, itemId, partyIndex, moveIndex) {
  const item = ITEMS_BY_ID[itemId];
  const creature = state.party[partyIndex];
  if (!hasItem(state, itemId)) return { problem: 'no_item' };
  const needsSlot = fieldItemTarget(itemId) === 'link' && moveIndex === undefined;
  const problem = needsSlot ? 'no_target' : fieldItemProblem(itemId, creature, moveIndex);
  if (problem) return { problem };
  removeItem(state, itemId);
  const { effect, params } = item.use;
  const result = { events: [], evolution: null, learnPrompts: [], leveledUp: false };

  if (effect === 'level_up') {
    const species = getSpecies(creature.species);
    const gained = gainExperience(creature, expForLevel(species.growth, creature.level + 1) - creature.exp, partyIndex);
    result.events = gained.events;
    result.learnPrompts = gained.prompts.map((prompt) => prompt.move);
    result.leveledUp = true;
  } else if (effect === 'evolve') {
    result.evolution = stoneEvolution(creature, itemId);
  } else if (effect === 'link_xp') {
    const link = creature.links[moveIndex];
    const before = { level: link.level, xp: link.xp };
    const { levels, lost } = addLinkXp(link, params.amount);
    result.link = { id: link.id, before, after: { level: link.level, xp: link.xp }, levels, lost };
  } else if (effect === 'lumina_capacity') {
    creature.luminaBonus = Math.min(LUMINA_CONFIG.specialBonus.max, luminaBonusOf(creature) + params.amount);
  } else if (effect === 'add_training') {
    creature.training[params.stat] = Math.min(VITAMIN_LIMIT, creature.training[params.stat] + params.points);
    recalculateStats(creature);
    result.events.push({ type: 'training_up', index: partyIndex, stat: params.stat });
  } else {
    result.events = applyItem(item, creature, 0, partyIndex, moveIndex);
  }
  return result;
}

/** Starts a repel; returns false (item kept) when one is already active. */
export function useRepel(state, itemId) {
  if (state.repelSteps > 0) return false;
  removeItem(state, itemId);
  state.repelSteps = ITEMS_BY_ID[itemId].use.params.steps;
  return true;
}
