// Luminas of the player (pure): collection, mastery entries, capacity and equipment rules.
// Reference: docs/design/LUMINAS.md, sections 4 to 6. Every rule on costs and capacity lives here.
import {
  BATTLE_TIER_RULES, LUMINAS, LUMINAS_BY_ID, LUMINA_CAPS, LUMINA_CONFIG, masteryThreshold, speciesCapacity,
} from '../../data/luminas.js';
import { TRAINER_CLASSES_BY_ID } from '../../data/trainer-classes.js';
import { getSpecies } from './creature.js';
import { modifierKey } from './links.js';

// ---- Accessors: creatures saved before version 4 have no Lumina fields ------------------------

export const equippedLuminas = (creature) => creature.luminas ?? [];
export const luminaBonusOf = (creature) => creature.luminaBonus ?? 0;

/** Known and enabled definition, or null (unknown ids are kept but have no effect and no cost). */
export function usableLumina(luminaId) {
  const definition = LUMINAS_BY_ID[luminaId];
  return definition?.enabled ? definition : null;
}

// ---- Collection ---------------------------------------------------------------------------------

export const luminaEntry = (state, luminaId) => state.luminas?.[luminaId] ?? null;
export const ownsLumina = (state, luminaId) => luminaEntry(state, luminaId) !== null;
export const isMastered = (state, luminaId) => luminaEntry(state, luminaId)?.mastered === true;

/**
 * Adds mastery XP to a collection entry. Reaching the threshold masters the Lumina for good and
 * drops its XP; a mastered Lumina gains nothing. Returns true when it becomes mastered.
 */
export function addMasteryXp(state, luminaId, amount) {
  const entry = luminaEntry(state, luminaId);
  const threshold = masteryThreshold(luminaId);
  if (!entry || entry.mastered || threshold === null || amount <= 0) return false;
  const xp = entry.xp + amount;
  state.luminas[luminaId] = xp >= threshold ? { mastered: true } : { xp };
  return xp >= threshold;
}

/**
 * The player obtains a Lumina. New: added unmastered. Already owned: duplicateXp mastery XP, or
 * nothing once mastered. Returns { result: 'new' | 'xp' | 'none', mastered }.
 */
export function giveLumina(state, luminaId) {
  if (!usableLumina(luminaId)) throw new Error(`Unknown Lumina: ${luminaId}`);
  state.luminas ??= {};
  if (!ownsLumina(state, luminaId)) {
    state.luminas[luminaId] = { xp: 0 };
    return { result: 'new', mastered: false };
  }
  if (isMastered(state, luminaId)) return { result: 'none', mastered: false };
  return { result: 'xp', mastered: addMasteryXp(state, luminaId, LUMINA_CONFIG.duplicateXp) };
}

// ---- Capacity -----------------------------------------------------------------------------------

/** floor((level − fromLevel) × perLevel), never below 0. */
export function levelCapacityBonus(level) {
  const { fromLevel, perLevel } = LUMINA_CONFIG.levelBonus;
  return Math.max(0, Math.floor((level - fromLevel) * perLevel));
}

/** Rarity + species adjustment + level bonus + special bonus, capped at maxCapacity. */
export function luminaCapacity(creature) {
  const special = Math.min(LUMINA_CONFIG.specialBonus.max, luminaBonusOf(creature));
  const total = speciesCapacity(getSpecies(creature.species)) + levelCapacityBonus(creature.level) + special;
  return Math.min(LUMINA_CONFIG.maxCapacity, total);
}

/** Total cost of the equipped Luminas that still exist and are enabled. */
export function luminaCost(creature) {
  return equippedLuminas(creature).reduce((sum, id) => sum + (usableLumina(id)?.cost ?? 0), 0);
}

/** 'over_capacity' only after a game update changed costs or capacities (decision B6). */
export function configStatus(creature) {
  return luminaCost(creature) > luminaCapacity(creature) ? 'over_capacity' : 'valid';
}

// ---- Equipment ----------------------------------------------------------------------------------

/** Every creature the player owns: party, storage boxes, daycare. */
export function ownedCreatures(state) {
  return [
    ...state.party,
    ...(state.storage?.boxes ?? []).flatMap((box) => box.creatures),
    ...(state.daycare?.creature ? [state.daycare.creature] : []),
  ];
}

/** Creature carrying a Lumina, other than `except`, or null. Used for unmastered Luminas (B1). */
export function holderOf(state, luminaId, except = null) {
  return ownedCreatures(state).find((creature) => creature !== except && equippedLuminas(creature).includes(luminaId)) ?? null;
}

/**
 * Why `creature` cannot equip `luminaId`, or null. Equipment happens outside battle only (E2).
 * 'held_elsewhere': unmastered and carried by another creature; equipLumina can move it.
 */
export function equipProblem(state, creature, luminaId) {
  const definition = usableLumina(luminaId);
  if (!definition) return 'unknown';
  if (!ownsLumina(state, luminaId)) return 'not_owned';
  if (equippedLuminas(creature).includes(luminaId)) return 'duplicate';
  if (luminaCost(creature) + definition.cost > luminaCapacity(creature)) return 'over_capacity';
  if (!isMastered(state, luminaId) && holderOf(state, luminaId, creature)) return 'held_elsewhere';
  return null;
}

/** Ids the creature can equip now, in order of acquisition; with `includeHeld`, also those to move. */
export function equipableLuminas(state, creature, { includeHeld = false } = {}) {
  return Object.keys(state.luminas ?? {}).filter((id) => {
    const problem = equipProblem(state, creature, id);
    return problem === null || (includeHeld && problem === 'held_elsewhere');
  });
}

/**
 * Equips a Lumina at the end of the list. With `move`, an unmastered Lumina carried by another
 * creature is taken from it first (free, mastery XP kept). Returns null or the problem.
 */
export function equipLumina(state, creature, luminaId, { move = false } = {}) {
  const problem = equipProblem(state, creature, luminaId);
  if (problem === 'held_elsewhere' && move) {
    unequipLumina(holderOf(state, luminaId, creature), luminaId);
  } else if (problem) {
    return problem;
  }
  creature.luminas = [...equippedLuminas(creature), luminaId];
  return null;
}

/** Removes a Lumina; always allowed, frees its points at once. Returns whether it was equipped. */
export function unequipLumina(creature, luminaId) {
  const list = equippedLuminas(creature);
  if (!list.includes(luminaId)) return false;
  creature.luminas = list.filter((id) => id !== luminaId);
  return true;
}

// ---- Battle (docs/design/LUMINAS.md, section 3) -------------------------------------------------

/** Sums of fractions are rounded so that 0.1 + 0.2 stays 0.3 next to a cap or a floor(). */
const round = (value) => Math.round(value * 1e6) / 1e6;

/**
 * Luminas that act in battle: known, enabled and in the collection (`collection` = state.luminas).
 * None at all when the configuration is over capacity (decision B6).
 */
export function appliedLuminas(creature, collection) {
  if (!collection || configStatus(creature) !== 'valid') return [];
  return equippedLuminas(creature).filter((id) => usableLumina(id) && collection[id]);
}

/** Battle modifiers of a list of Lumina ids, each key capped at LUMINA_CAPS (types one by one). */
export function luminaModifiers(luminaIds) {
  const mods = { resistance: {}, affinity: {} };
  for (const id of luminaIds) {
    const { effect, params, value } = LUMINAS_BY_ID[id];
    const key = modifierKey(effect, params);
    const add = (current) => Math.min(LUMINA_CAPS[key], round((current ?? 0) + value / 100));
    if (key === 'resistance' || key === 'affinity') mods[key][params.type] = add(mods[key][params.type]);
    else mods[key] = add(mods[key]);
  }
  return mods;
}

/** Link modifiers plus Lumina modifiers, key by key (decision B4: they add up). */
export function mergeModifiers(base, extra) {
  const merged = { ...base, resistance: { ...base.resistance }, affinity: { ...base.affinity } };
  for (const [key, value] of Object.entries(extra)) {
    if (key === 'resistance' || key === 'affinity') {
      for (const [type, amount] of Object.entries(value)) merged[key][type] = round((merged[key][type] ?? 0) + amount);
    } else {
      merged[key] = round((merged[key] ?? 0) + value);
    }
  }
  return merged;
}

/** Battle data of each party member: [{ applied, mods, triggers }]. No collection: no Lumina. */
export function battleLuminas(party, collection = null) {
  return party.map((creature) => {
    const applied = appliedLuminas(creature, collection);
    return { applied, mods: luminaModifiers(applied), triggers: {} };
  });
}

// ---- Automatic loadouts: trainers and balance tool (docs/design/LUMINAS.md, section 3) ---------

/** Equip order: the best attack stat, then bulk, speed and sustain. Not listed: never equipped. */
const LOADOUT_ORDER = [
  'offense', 'maxHp', 'def', 'spd', 'spe', 'affinity', 'lifeSteal', 'regeneration', 'critChance', 'critDamage',
  'lowHpFoe', 'accuracy', 'lowHpSelf', 'statusResistance', 'statusPower', 'ppRecovery', 'healing', 'evasion',
  'dotResistance', 'dotDamage',
];

/** Every enabled Lumina, mastered: the collection of the trainers. */
export const FULL_COLLECTION = Object.freeze(Object.fromEntries(
  LUMINAS.filter((definition) => definition.enabled).map((definition) => [definition.id, { mastered: true }]),
));

/**
 * Luminas a player would equip on `creature` from `collection` within `budget` points:
 * LOADOUT_ORDER, strongest first, never past a cap. Element affinity: its own types only.
 */
export function autoLoadout(creature, collection, budget = luminaCapacity(creature)) {
  const offense = creature.stats.atk >= creature.stats.spa ? 'atk' : 'spa';
  const { types } = getSpecies(creature.species);
  const rank = (definition) => {
    const key = modifierKey(definition.effect, definition.params);
    if (key === 'atk' || key === 'spa') return key === offense ? 0 : -1;
    if (key === 'affinity' && !types.includes(definition.params.type)) return -1;
    return LOADOUT_ORDER.indexOf(key);
  };
  const candidates = LUMINAS.filter((definition) => definition.enabled && collection[definition.id] && rank(definition) >= 0)
    .sort((a, b) => rank(a) - rank(b) || b.value - a.value);
  const totals = {};
  let cost = 0;
  const ids = [];
  for (const definition of candidates) {
    const key = modifierKey(definition.effect, definition.params);
    const slot = definition.params?.type ? `${key}:${definition.params.type}` : key;
    if (cost + definition.cost > budget || (totals[slot] ?? 0) >= LUMINA_CAPS[key] * 100) continue;
    totals[slot] = (totals[slot] ?? 0) + definition.value;
    cost += definition.cost;
    ids.push(definition.id);
  }
  return ids;
}

/**
 * Trainer Luminas: each enemy creature without Luminas of its own gets autoLoadout within a share
 * of its capacity: the trainer's `luminaShare`, else LUMINA_CONFIG.trainerLoadout[tier].
 * Returns the collection the enemy side uses, or null (no Lumina).
 */
export function equipTrainerLuminas(enemyParty, tier, trainer = null) {
  const share = trainer?.luminaShare ?? LUMINA_CONFIG.trainerLoadout[tier];
  if (!share) return null;
  for (const creature of enemyParty) {
    if (creature.luminas === undefined) creature.luminas = autoLoadout(creature, FULL_COLLECTION, Math.floor(luminaCapacity(creature) * share));
  }
  return FULL_COLLECTION;
}

/** Counts one trigger for each applied Lumina of `entry` whose effect is `effect` (section 5). */
export function recordTrigger(entry, effect) {
  for (const id of entry?.applied ?? []) {
    if (LUMINAS_BY_ID[id].effect === effect) entry.triggers[id] = (entry.triggers[id] ?? 0) + 1;
  }
}

// ---- Mastery after a battle (docs/design/LUMINAS.md, section 5) --------------------------------

/** Tier of a battle config { kind, trainer?, legendary? } (decision B5). */
export function battleTier({ kind, trainer = null, legendary = false }) {
  const rules = BATTLE_TIER_RULES;
  if (kind === 'wild') return legendary ? rules.legendary : rules.wild;
  if (trainer?.tier) return trainer.tier;
  if (rules.bossClasses.includes(trainer?.class)) return 'boss';
  return rules.byMusicIntro[TRAINER_CLASSES_BY_ID[trainer?.class]?.musicIntro] ?? 'normal';
}

/**
 * Mastery XP of one Lumina for a battle: base XP of the tier + capped trigger bonus. None when the
 * highest foe level is more than levelGap below the carrier (anti-farm).
 */
export function masteryXp(tier, triggerCount, carrierLevel, highestFoeLevel) {
  const { battleXp, triggerXp, levelGap } = LUMINA_CONFIG;
  if (highestFoeLevel < carrierLevel - levelGap) return 0;
  return battleXp[tier] + Math.min(triggerCount * triggerXp.perTrigger, triggerXp.maxPerBattle);
}

/**
 * XP earned by the Luminas acting on the participants of a won battle (or a capture):
 * [{ id, amount, index }]. Fleeing or losing earns nothing.
 */
export function battleMasteryGains(battle) {
  if (battle.outcome !== 'win' && battle.outcome !== 'caught') return [];
  const side = battle.sides[0];
  const highestFoeLevel = Math.max(...battle.sides[1].party.map((creature) => creature.level));
  const participants = new Set(battle.participants.flat());
  const gains = [];
  side.party.forEach((creature, index) => {
    if (!participants.has(index)) return;
    const entry = side.luminas?.[index];
    for (const id of entry?.applied ?? []) {
      const amount = masteryXp(battle.tier, entry.triggers[id] ?? 0, creature.level, highestFoeLevel);
      if (amount > 0) gains.push({ id, amount, index });
    }
  });
  return gains;
}

/** Adds the battle gains to the collection; mastered ones gain nothing. Returns the ids mastered now. */
export function applyBattleMastery(state, battle) {
  return battleMasteryGains(battle).filter(({ id, amount }) => addMasteryXp(state, id, amount)).map(({ id }) => id);
}

// ---- Obtaining (docs/design/LUMINAS.md, section 5) ---------------------------------------------

/**
 * Draws a Lumina for the player (decision B2): first among the enabled ones not owned yet, then
 * among the unmastered ones (duplicate XP). Returns { id, result, mastered }, or null when every
 * Lumina of the pool is mastered.
 */
export function drawLumina(state, rng, pool = LUMINAS) {
  const enabled = pool.filter((definition) => definition.enabled);
  const unowned = enabled.filter((definition) => !ownsLumina(state, definition.id));
  const candidates = unowned.length > 0 ? unowned : enabled.filter((definition) => !isMastered(state, definition.id));
  if (candidates.length === 0) return null;
  const { id } = rng.pick(candidates);
  return { id, ...giveLumina(state, id) };
}

/** Fixed Lumina (`id`) or a draw (`'draw'`). */
export function obtainLumina(state, rng, source) {
  return source === 'draw' ? drawLumina(state, rng) : { id: source, ...giveLumina(state, source) };
}

/**
 * Reward of a trainer with `lumina` (id or 'draw'), once: the flag lumina_<trainer id> records it.
 * Returns the reward or null.
 */
export function trainerLuminaReward(state, trainer, rng) {
  if (!trainer?.lumina) return null;
  const flag = `lumina_${trainer.id}`;
  if (state.flags[flag]) return null;
  state.flags[flag] = true;
  return obtainLumina(state, rng, trainer.lumina);
}

/** After a won wild battle (not legendary): a draw with LUMINA_CONFIG.wildDrawChance. */
export function wildLuminaReward(state, rng) {
  return rng.next() < LUMINA_CONFIG.wildDrawChance ? drawLumina(state, rng) : null;
}

/** Messages of a reward: [[text id, variables]]. With `state`, the first Lumina adds a hint. */
export function rewardTexts(reward, state = null) {
  if (!reward) return [];
  const LUMINA = LUMINAS_BY_ID[reward.id].name;
  if (reward.result === 'new') {
    const first = state !== null && Object.keys(state.luminas ?? {}).length === 1;
    return first ? [['got_lumina', { LUMINA }], ['lumina_first', {}]] : [['got_lumina', { LUMINA }]];
  }
  if (reward.result === 'none') return [['lumina_known', { LUMINA }]];
  const texts = [['lumina_duplicate', { LUMINA, NUMBER: LUMINA_CONFIG.duplicateXp }]];
  if (reward.mastered) texts.push(['lumina_mastered', { LUMINA }]);
  return texts;
}
