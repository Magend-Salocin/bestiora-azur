// Lumina catalogue, parameters and species capacity (docs/design/LUMINAS.md). Texts are checked
// in texts.js.
import { modifierKey } from '../../src/battle/logic/links.js';
import { evolutionsOf } from './evolutions.js';

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

function checkConfig(config, data, errors) {
  const { maxCapacity, speciesAdjust, levelBonus, specialBonus, cost, mastery, battleXp, triggerXp, levelGap, duplicateXp, wildDrawChance } = config;
  if (!isPositiveInteger(maxCapacity)) errors.push(`luminas : maxCapacity invalide (${maxCapacity})`);
  if (!(Number.isInteger(speciesAdjust.min) && Number.isInteger(speciesAdjust.max) && speciesAdjust.min <= 0 && speciesAdjust.max >= 0)) {
    errors.push('luminas : speciesAdjust invalide');
  }
  if (!(isPositiveInteger(levelBonus.fromLevel) && levelBonus.perLevel > 0)) errors.push('luminas : levelBonus invalide');
  if (!(isPositiveInteger(specialBonus.step) && Number.isInteger(specialBonus.max) && specialBonus.max % specialBonus.step === 0)) {
    errors.push('luminas : specialBonus invalide (max doit être un multiple de step)');
  }
  if (!(isPositiveInteger(cost.min) && cost.max >= cost.min)) errors.push('luminas : bornes de coût invalides');
  if (!(isPositiveInteger(mastery.base) && Number.isInteger(mastery.perCost) && mastery.perCost >= 0)) errors.push('luminas : mastery invalide');
  for (const [tier, xp] of Object.entries(battleXp)) if (!isPositiveInteger(xp)) errors.push(`luminas : battleXp.${tier} invalide (${xp})`);
  const xps = Object.values(battleXp);
  if (xps.some((xp, index) => index > 0 && xp < xps[index - 1])) errors.push('luminas : battleXp doit croître de facile à boss');
  if (!(Number.isInteger(triggerXp.perTrigger) && triggerXp.perTrigger >= 0 && triggerXp.maxPerBattle >= triggerXp.perTrigger)) {
    errors.push('luminas : triggerXp invalide');
  }
  // The trigger bonus stays secondary (docs/design/LUMINAS.md, section 5).
  if (triggerXp.maxPerBattle > battleXp.facile * 2) errors.push('luminas : le bonus de déclenchement dépasse deux fois l’XP de base Facile');
  if (!(Number.isInteger(levelGap) && levelGap >= 0)) errors.push('luminas : levelGap invalide');
  if (!(Number.isInteger(duplicateXp) && duplicateXp >= 0)) errors.push('luminas : duplicateXp invalide');
  if (!(wildDrawChance >= 0 && wildDrawChance <= 1)) errors.push('luminas : wildDrawChance hors de [0, 1]');
  for (const [id, rarity] of Object.entries(data.rarities)) {
    if (!isPositiveInteger(rarity.base) || rarity.base > maxCapacity) errors.push(`rareté ${id} : base invalide`);
  }
}

function checkCaps(caps, data, errors) {
  for (const [key, cap] of Object.entries(caps)) if (!(cap > 0)) errors.push(`luminas : plafond ${key} invalide`);
  for (const definition of data.luminas) {
    const key = modifierKey(definition.effect, definition.params ?? {});
    if (key && caps[key] === undefined) errors.push(`lumina ${definition.id} : aucun plafond pour la clé ${key}`);
  }
}

function checkDefinition(definition, data, errors) {
  const label = `lumina ${definition.id}`;
  const { cost } = data.luminaConfig;
  if (!data.luminaFamilies[definition.family]) errors.push(`${label} : famille inconnue « ${definition.family} »`);
  if (!data.luminaEffects[definition.effect]) errors.push(`${label} : effet inconnu « ${definition.effect} »`);
  if (!(typeof definition.value === 'number' && definition.value > 0)) errors.push(`${label} : valeur invalide`);
  if (!(Number.isInteger(definition.cost) && definition.cost >= cost.min && definition.cost <= cost.max)) {
    errors.push(`${label} : coût ${definition.cost} hors de ${cost.min}-${cost.max}`);
  }
  if (typeof definition.trigger !== 'boolean') errors.push(`${label} : trigger doit être un booléen`);
  if (typeof definition.enabled !== 'boolean') errors.push(`${label} : enabled doit être un booléen`);
  if (definition.effect === 'stat' && !data.linkStats.includes(definition.params?.stat)) errors.push(`${label} : stat invalide`);
  if (definition.effect?.startsWith('element_') && !data.types[definition.params?.type]) errors.push(`${label} : type inconnu`);
}

/** No Lumina may share its name with a move, an item, a link or another Lumina. */
function checkNames(data, errors) {
  const taken = new Map();
  for (const move of data.moves) taken.set(move.name.toLowerCase(), `l’attaque ${move.id}`);
  for (const item of data.items) taken.set(item.name.toLowerCase(), `l’objet ${item.id}`);
  for (const link of data.links) taken.set(link.name.toLowerCase(), `le lien ${link.id}`);
  for (const definition of data.luminas) {
    for (const name of new Set([definition.name, definition.shortName])) {
      const owner = taken.get(name.toLowerCase());
      if (owner && owner !== `la lumina ${definition.id}`) errors.push(`lumina ${definition.id} : nom « ${name} » déjà pris par ${owner}`);
      taken.set(name.toLowerCase(), `la lumina ${definition.id}`);
    }
  }
}

/** Every species has a rarity; an evolution never lowers the species capacity (section 4). */
function checkSpecies(data, errors) {
  const { min, max } = data.luminaConfig.speciesAdjust;
  const byId = new Map(data.creatures.map((creature) => [creature.id, creature]));
  const capacity = (creature) => data.rarities[creature.rarity].base + (creature.luminaAdjust ?? 0);
  for (const creature of data.creatures) {
    const label = `bestiole ${creature.id}`;
    if (!data.rarities[creature.rarity]) {
      errors.push(`${label} : rareté inconnue « ${creature.rarity} »`);
      continue;
    }
    const adjust = creature.luminaAdjust;
    if (adjust !== undefined && !(Number.isInteger(adjust) && adjust >= min && adjust <= max)) errors.push(`${label} : luminaAdjust hors de ${min}-${max}`);
  }
  for (const creature of data.creatures) {
    for (const evolution of evolutionsOf(creature)) {
      const target = byId.get(evolution.to);
      if (!target || !data.rarities[creature.rarity] || !data.rarities[target.rarity]) continue;
      if (capacity(target) < capacity(creature)) {
        errors.push(`bestiole ${target.id} : capacité de Lumina inférieure à celle de ${creature.id}, qui évolue en elle`);
      }
    }
  }
}

/** Tier rules and the optional `tier` of a trainer use known tiers. */
function checkTiers(data, errors) {
  const tiers = Object.keys(data.luminaConfig.battleXp);
  const { wild, legendary, bossClasses, byMusicIntro } = data.battleTierRules;
  for (const tier of [wild, legendary, ...Object.values(byMusicIntro)]) {
    if (!tiers.includes(tier)) errors.push(`luminas : palier inconnu « ${tier} »`);
  }
  for (const intro of data.musicIntros) if (!byMusicIntro[intro]) errors.push(`luminas : aucun palier pour la musique ${intro}`);
  for (const id of bossClasses) {
    if (!data.trainerClasses.some((entry) => entry.id === id)) errors.push(`luminas : classe inconnue « ${id} »`);
  }
  const isShare = (share) => typeof share === 'number' && share >= 0 && share <= 1;
  for (const [tier, share] of Object.entries(data.luminaConfig.trainerLoadout)) {
    if (!tiers.includes(tier)) errors.push(`luminas : trainerLoadout, palier inconnu « ${tier} »`);
    if (!isShare(share)) errors.push(`luminas : trainerLoadout.${tier} hors de [0, 1]`);
  }
  for (const trainer of data.trainers) {
    if (trainer.tier !== undefined && !tiers.includes(trainer.tier)) errors.push(`dresseur ${trainer.id} : palier inconnu « ${trainer.tier} »`);
    if (trainer.luminaShare !== undefined && !isShare(trainer.luminaShare)) errors.push(`dresseur ${trainer.id} : luminaShare hors de [0, 1]`);
  }
  for (const id of Object.keys(data.trainerLuminaShares ?? {})) {
    if (!data.trainers.some((trainer) => trainer.id === id)) errors.push(`TRAINER_LUMINA_SHARES : dresseur inconnu « ${id} »`);
  }
}

/** Every enabled Lumina can be obtained: the wild draw covers the whole catalogue (section 5). */
function checkSources(data, errors) {
  if (data.luminaConfig.wildDrawChance > 0) return;
  const fixed = new Set(data.trainers.map((trainer) => trainer.lumina));
  for (const map of Object.values(data.maps)) {
    for (const entry of [...(map.items ?? []), ...(map.hiddenItems ?? [])]) fixed.add(entry.lumina);
  }
  for (const definition of data.luminas) {
    if (definition.enabled && !fixed.has(definition.id) && !fixed.has('draw')) errors.push(`lumina ${definition.id} : aucune source d’obtention`);
  }
}

/** A trainer's `lumina` is a known id or 'draw'; the reward table names known trainers. */
function checkTrainerRewards(data, errors) {
  for (const id of Object.keys(data.trainerLuminas ?? {})) {
    if (!data.trainers.some((trainer) => trainer.id === id)) errors.push(`TRAINER_LUMINAS : dresseur inconnu « ${id} »`);
  }
  for (const trainer of data.trainers) {
    if (trainer.lumina === undefined || trainer.lumina === 'draw') continue;
    if (!data.luminas.some((entry) => entry.id === trainer.lumina)) errors.push(`dresseur ${trainer.id} : Lumina inconnue « ${trainer.lumina} »`);
  }
}

export function checkLuminas(data) {
  const errors = [];
  checkTiers(data, errors);
  checkSources(data, errors);
  checkTrainerRewards(data, errors);
  checkConfig(data.luminaConfig, data, errors);
  checkCaps(data.luminaCaps, data, errors);
  for (const definition of data.luminas) checkDefinition(definition, data, errors);
  checkNames(data, errors);
  checkSpecies(data, errors);
  for (const type of Object.keys(data.types)) {
    for (const effect of ['element_resistance', 'element_affinity']) {
      if (!data.luminas.some((definition) => definition.effect === effect && definition.params?.type === type)) {
        errors.push(`luminas : ${effect} manquant pour le type ${type}`);
      }
    }
  }
  return errors;
}
