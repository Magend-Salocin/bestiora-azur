// Damage, critical hits and accuracy (game design, section 5).
import { getEffectiveness } from '../../data/types.js';
import { getSpecies } from './creature.js';

export const STAB = 1.5;
export const CRITICAL_MULTIPLIER = 1.5;
export const BURN_MULTIPLIER = 0.5;
export const SCREEN_MULTIPLIER = 0.5;

/** Multiplier of a stat stage (−6 to +6) for atk, def, spa, spd, spe. */
export function stageMultiplier(stage) {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage);
}

/** Multiplier of a combined accuracy − evasion stage. */
export function accuracyMultiplier(stage) {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (3 + clamped) / 3 : 3 / (3 - clamped);
}

/** Stat after stages and the link bonus. `mods`: link modifiers (none = no bonus). */
export function effectiveStat(creature, stages, stat, mods) {
  return Math.max(1, Math.floor(creature.stats[stat] * stageMultiplier(stages[stat]) * (1 + (mods?.[stat] ?? 0))));
}

/** Speed used for turn order: stages and link bonus, then ÷4 when paralyzed. */
export function effectiveSpeed(creature, stages, mods) {
  const speed = effectiveStat(creature, stages, 'spe', mods);
  return creature.status?.id === 'par' ? Math.max(1, Math.floor(speed / 4)) : speed;
}

export function typesOf(creature) {
  return getSpecies(creature.species).types;
}

/** 1/16, 1/8 with a high-crit move or focus, 1/4 with both; × (1 + link bonus). */
export function criticalChance(move, critUp, mods) {
  const level = (move.highCrit ? 1 : 0) + (critUp ? 1 : 0);
  return [1 / 16, 1 / 8, 1 / 4][level] * (1 + (mods?.critChance ?? 0));
}

/**
 * Hit check. `accuracy: null` never misses. Links: the attacker's accuracy and the defender's
 * evasion add up into one factor, never below 0.
 */
export function rollHit(move, attackerStages, defenderStages, rng, attackerMods, defenderMods) {
  if (move.accuracy === null) return true;
  const links = Math.max(0, 1 + (attackerMods?.accuracy ?? 0) - (defenderMods?.evasion ?? 0));
  const chance = move.accuracy * accuracyMultiplier(attackerStages.acc - defenderStages.eva) * links;
  return rng.next() * 100 < chance;
}

/**
 * Elemental link factor: the attacker's affinity for a super effective move of its type, minus
 * the defender's resistance to that type. Never below 0.
 */
export function elementalLinkFactor(moveType, effectiveness, attackerMods, defenderMods) {
  const affinity = effectiveness > 1 ? (attackerMods?.affinity?.[moveType] ?? 0) : 0;
  return Math.max(0, 1 + affinity - (defenderMods?.resistance?.[moveType] ?? 0));
}

/** base = floor(floor(floor(2 × niveau / 5 + 2) × puissance × Att / Déf) / 50) + 2 */
export function baseDamage(level, power, attack, defense) {
  return Math.floor(Math.floor(Math.floor((2 * level) / 5 + 2) * power * attack / defense) / 50) + 2;
}

/** Below these HP shares, the Lumina effects low_hp_foe and low_hp_self apply. */
export const LOW_HP_FOE = 1 / 2;
export const LOW_HP_SELF = 1 / 3;

const belowShare = (creature, share) => creature.hp > 0 && creature.hp < creature.stats.hp * share;

/**
 * Full damage of one hit. attacker/defender: { creature, stages, screens?, mods? } (mods: link
 * modifiers, see links.js).
 * options: { critical, random (0.85 to 1), power (override) }.
 * Returns { damage, effectiveness, critical, lowHpFoe, lowHpSelf } (the last two: the Lumina
 * effect applied to this hit).
 */
export function computeDamage(move, attacker, defender, { critical = false, random = 1, power = move.power } = {}) {
  const effectiveness = getEffectiveness(move.type, typesOf(defender.creature));
  if (effectiveness === 0) return { damage: 0, effectiveness, critical: false };
  const physical = move.category === 'physical';
  const attackStat = physical ? 'atk' : 'spa';
  const defenseStat = physical ? 'def' : 'spd';
  // A critical hit ignores the attacker's drops and the defender's boosts.
  const attackStages = { ...attacker.stages, [attackStat]: critical ? Math.max(0, attacker.stages[attackStat]) : attacker.stages[attackStat] };
  const defenseStages = { ...defender.stages, [defenseStat]: critical ? Math.min(0, defender.stages[defenseStat]) : defender.stages[defenseStat] };
  const lowHpSelf = (attacker.mods?.lowHpSelf ?? 0) > 0 && belowShare(attacker.creature, LOW_HP_SELF);
  const lowHpFoe = (attacker.mods?.lowHpFoe ?? 0) > 0 && belowShare(defender.creature, LOW_HP_FOE);
  const attackBonus = lowHpSelf ? 1 + attacker.mods.lowHpSelf : 1;
  const attack = Math.floor(effectiveStat(attacker.creature, attackStages, attackStat, attacker.mods) * attackBonus);
  const defense = effectiveStat(defender.creature, defenseStages, defenseStat, defender.mods);

  let multiplier = typesOf(attacker.creature).includes(move.type) ? STAB : 1;
  multiplier *= effectiveness;
  if (critical) multiplier *= CRITICAL_MULTIPLIER * (1 + (attacker.mods?.critDamage ?? 0));
  if (physical && attacker.creature.status?.id === 'brl') multiplier *= BURN_MULTIPLIER;
  if (!critical && defender.screens?.[move.category] > 0) multiplier *= SCREEN_MULTIPLIER;
  multiplier *= elementalLinkFactor(move.type, effectiveness, attacker.mods, defender.mods);
  if (lowHpFoe) multiplier *= 1 + attacker.mods.lowHpFoe;

  const base = baseDamage(attacker.creature.level, power, attack, defense);
  const damage = Math.max(1, Math.floor(base * multiplier * random));
  return { damage, effectiveness, critical, lowHpFoe, lowHpSelf };
}

/** Random factor in [0.85, 1], in steps of 0.01. */
export function rollRandomFactor(rng) {
  return (85 + rng.int(0, 15)) / 100;
}
