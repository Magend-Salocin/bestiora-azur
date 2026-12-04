// Serializable battle state. Side 0 = player, side 1 = enemy.
import { NO_MODIFIERS, applyMaxHpBonus, battleLinks, removeMaxHpBonus } from './links.js';
import {
  battleLuminas, battleTier, equipTrainerLuminas, mergeModifiers, recordTrigger,
} from './luminas.js';

export const PLAYER = 0;
export const ENEMY = 1;
export const STAGE_KEYS = ['atk', 'def', 'spa', 'spd', 'spe', 'acc', 'eva'];
export const MIN_STAGE = -6;
export const MAX_STAGE = 6;

export const opponentOf = (side) => 1 - side;

export function freshStages() {
  return Object.fromEntries(STAGE_KEYS.map((key) => [key, 0]));
}

/** Volatile state, cleared when the creature leaves the field. */
export function freshVolatile() {
  return {
    confusion: 0,
    flinch: false,
    trap: null, // { turns }
    leech: false,
    critUp: false,
    protect: false,
    protectChain: 0,
    charging: null, // { moveIndex, semiInvulnerable }
    recharging: false,
    rampage: null, // { moveIndex, turns }
    damageTaken: null, // { amount, category } this turn
    acted: false,
  };
}

/** `collection`: the Luminas of the side (state.luminas, FULL_COLLECTION for a trainer), or null. */
function createSide(party, collection = null) {
  const active = party.findIndex((creature) => creature.hp > 0);
  // Links and Luminas are resolved once: the party does not change during a battle. links[i].mods
  // holds every battle modifier of the member, links and Luminas added up (docs/design/LUMINAS.md).
  const links = battleLinks(party);
  const luminas = battleLuminas(party, collection);
  links.forEach((entry, index) => { entry.mods = mergeModifiers(entry.mods, luminas[index].mods); });
  party.forEach((creature, index) => applyMaxHpBonus(creature, links[index]));
  return {
    party,
    links,
    luminas,
    active: Math.max(0, active),
    stages: freshStages(),
    volatile: freshVolatile(),
    screens: { physical: 0, special: 0 },
    potionsUsed: 0, // potions used by the AI of this side
  };
}

/**
 * config: { kind: 'wild' | 'trainer', playerParty, enemyParty, trainer?: { id, class, name, moneyBase, ai },
 *   luminas?: the player's collection (state.luminas); without it, no Lumina acts,
 *   legendary?: true for a legendary wild battle (tier boss) }
 * Parties hold creature instances (see creature.js); the battle works on its own copy.
 */
export function createBattleState(config) {
  const playerParty = structuredClone(config.playerParty);
  const enemyParty = structuredClone(config.enemyParty);
  const tier = battleTier(config);
  // Rivals, Opale, champions and Guardians equip Luminas too (copies only, docs/design/LUMINAS.md).
  const enemyLuminas = config.kind === 'trainer' ? equipTrainerLuminas(enemyParty, tier, config.trainer) : null;
  const state = {
    kind: config.kind,
    trainer: config.trainer ?? null,
    tier,
    turn: 0,
    sides: [createSide(playerParty, config.luminas ?? null), createSide(enemyParty, enemyLuminas)],
    runAttempts: 0,
    outcome: null,
    pending: [],
    // Player party indices that fought each enemy creature (for experience sharing).
    participants: enemyParty.map(() => []),
    leveledUp: [],
  };
  markParticipant(state);
  return state;
}

export const activeOf = (state, side) => state.sides[side].party[state.sides[side].active];

/** Link modifiers of a party member (docs/design/LIENS.md); none for a side without links. */
export const modsOf = (state, side, index) => state.sides[side].links?.[index]?.mods ?? NO_MODIFIERS;
export const activeMods = (state, side) => modsOf(state, side, state.sides[side].active);

/** A Lumina effect of a party member happened (heal, critical hit, PP saved…): counts it. */
export const noteTrigger = (state, side, index, effect) => recordTrigger(state.sides[side].luminas?.[index], effect);
export const noteActiveTrigger = (state, side, effect) => noteTrigger(state, side, state.sides[side].active, effect);

/** Player party to write back to the game state: battle-only max HP bonuses removed. */
export function partyAfterBattle(state) {
  const party = structuredClone(state.sides[0].party);
  party.forEach((creature, index) => removeMaxHpBonus(creature, { ...state.sides[0].links[index] }));
  return party;
}

export function markParticipant(state) {
  const enemyIndex = state.sides[ENEMY].active;
  const playerIndex = state.sides[PLAYER].active;
  const list = state.participants[enemyIndex];
  if (list && !list.includes(playerIndex) && activeOf(state, PLAYER).hp > 0) list.push(playerIndex);
}

export function resetOnSwitch(side) {
  side.stages = freshStages();
  side.volatile = freshVolatile();
}
