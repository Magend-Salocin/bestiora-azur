// Links of a creature instance (pure): random draw, attribution, team resolution, battle
// modifiers and max HP bonus. Reference: docs/design/LIENS.md.
import { LINKS, LINKS_BY_ID, LINK_CONFIG, linkValue } from '../../data/links.js';

/**
 * Draws LINK_CONFIG.linksPerCreature distinct enabled links, weighted by `weight`, without
 * replacement. Returns [{ id, level, xp }] in draw order. `catalog` is for tests.
 */
export function drawLinks(rng, catalog = LINKS) {
  const { linksPerCreature, startLevel } = LINK_CONFIG;
  const pool = catalog.filter((definition) => definition.enabled && definition.weight > 0);
  if (pool.length < linksPerCreature) {
    throw new Error(`Not enough eligible links: ${pool.length} < ${linksPerCreature}`);
  }
  const drawn = [];
  for (let count = 0; count < linksPerCreature; count += 1) {
    const picked = rng.weighted(pool);
    pool.splice(pool.indexOf(picked), 1);
    drawn.push({ id: picked.id, level: startLevel, xp: 0 });
  }
  return drawn;
}

/**
 * Gives links to a creature entering the player's possession, once: a creature that already has
 * links keeps them. Never called on opponents. Returns the creature.
 */
export function ensureLinks(creature, rng) {
  if (!creature.links) creature.links = drawLinks(rng);
  return creature;
}

// ---- Team resolution and modifiers -------------------------------------------------------------

/** Modifier key of each effect (element effects are indexed by type). */
const MODIFIER_KEYS = {
  max_hp: 'maxHp',
  crit_chance: 'critChance',
  crit_damage: 'critDamage',
  accuracy: 'accuracy',
  evasion: 'evasion',
  status_resistance: 'statusResistance',
  dot_damage: 'dotDamage',
  dot_resistance: 'dotResistance',
  healing: 'healing',
  regeneration: 'regeneration',
  life_steal: 'lifeSteal',
  pp_recovery: 'ppRecovery',
  // Luminas only (docs/design/LUMINAS.md, section 3).
  status_power: 'statusPower',
  low_hp_foe: 'lowHpFoe',
  low_hp_self: 'lowHpSelf',
};

export const NO_MODIFIERS = Object.freeze({ resistance: Object.freeze({}), affinity: Object.freeze({}) });

/**
 * Modifier key fed by an effect: a stat, 'resistance' or 'affinity' (indexed by params.type), or
 * a MODIFIER_KEYS entry. Shared with the Luminas (docs/design/LUMINAS.md, section 3).
 */
export function modifierKey(effect, params) {
  if (effect === 'stat') return params.stat;
  if (effect === 'element_resistance') return 'resistance';
  if (effect === 'element_affinity') return 'affinity';
  return MODIFIER_KEYS[effect];
}

/** Ids of the links that can have an effect: known and enabled. */
function usableLinkIds(creature) {
  return (creature.links ?? []).map((entry) => entry.id).filter((id) => LINKS_BY_ID[id]?.enabled);
}

/**
 * Active link ids of each party member, in party order. A link is active when at least one
 * other member has it; position, K.O. and the number of partners do not matter.
 */
export function resolveTeamLinks(party) {
  const holders = new Map();
  for (const creature of party) {
    for (const id of usableLinkIds(creature)) holders.set(id, (holders.get(id) ?? 0) + 1);
  }
  return party.map((creature) => usableLinkIds(creature).filter((id) => holders.get(id) >= 2));
}

/** Modifiers of a creature from its active links, as fractions (0.14 = 14 %). Absent key = 0. */
export function linkModifiers(creature, activeIds) {
  const mods = { resistance: {}, affinity: {} };
  for (const entry of creature.links ?? []) {
    if (!activeIds.includes(entry.id)) continue;
    const definition = LINKS_BY_ID[entry.id];
    const value = linkValue(entry.id, entry.level) / 100;
    const key = modifierKey(definition.effect, definition.params);
    if (key === 'resistance' || key === 'affinity') mods[key][definition.params.type] = value;
    else mods[key] = (mods[key] ?? 0) + value;
  }
  return mods;
}

/** Battle data of each party member: [{ active, mods, maxHpBonus }]. Opponents get no modifiers. */
export function battleLinks(party) {
  const active = resolveTeamLinks(party);
  return party.map((creature, index) => ({ active: active[index], mods: linkModifiers(creature, active[index]), maxHpBonus: 0 }));
}

// ---- Max HP during a battle (docs/design/LIENS.md, section 5) ---------------------------------

/** Adds the max HP bonus to a battle copy of the creature; current HP rises by the same amount. */
export function applyMaxHpBonus(creature, entry) {
  const bonus = Math.floor(creature.stats.hp * (entry.mods.maxHp ?? 0));
  entry.maxHpBonus = bonus;
  if (bonus <= 0) return;
  creature.stats.hp += bonus;
  if (creature.hp > 0) creature.hp += bonus;
}

/** Removes the bonus when the battle ends: a living creature keeps at least 1 HP. */
export function removeMaxHpBonus(creature, entry) {
  const bonus = entry.maxHpBonus;
  entry.maxHpBonus = 0;
  if (!bonus) return;
  creature.stats.hp -= bonus;
  if (creature.hp > 0) creature.hp = Math.max(1, Math.min(creature.stats.hp, creature.hp - bonus));
}

// ---- Progression (docs/design/LIENS.md, section 4) ------------------------------------------

/**
 * Adds XP to a link entry { id, level, xp }, levelling up as many times as needed. XP stays at 0
 * at the max level; the rest is lost. Returns { levels, lost }.
 */
export function addLinkXp(link, amount) {
  const { maxLevel, xpToNext } = LINK_CONFIG;
  let xp = link.xp + amount;
  let levels = 0;
  while (link.level < maxLevel && xp >= xpToNext[link.level - 1]) {
    xp -= xpToNext[link.level - 1];
    link.level += 1;
    levels += 1;
  }
  link.xp = link.level >= maxLevel ? 0 : xp;
  return { levels, lost: link.level >= maxLevel ? xp : 0 };
}

/** Link XP a participant earns for a K.O.: none when the foe is more than levelGap levels below. */
export function battleLinkXp(participant, defeated, isTrainer) {
  const { wild, trainer, levelGap } = LINK_CONFIG.battleXp;
  if (defeated.level < participant.level - levelGap) return 0;
  return isTrainer ? trainer : wild;
}
