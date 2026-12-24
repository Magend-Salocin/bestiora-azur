// Luminas: fixed passive bonuses the player collects, masters in battle and equips on creatures.
// Reference: docs/design/LUMINAS.md. Effects reuse the link effects (LINK_EFFECTS) and their
// battle modifiers. Every number here is a starting value, tuned in lot 7.
import { LINK_EFFECTS } from './links.js';
import { TYPES, TYPE_IDS } from './types.js';

/** Species rarity (field `rarity` of src/data/creatures.js) and its base Lumina capacity. */
export const RARITIES = {
  commune: { name: 'Commune', base: 20 },
  peu_commune: { name: 'Peu commune', base: 24 },
  rare: { name: 'Rare', base: 28 },
  tres_rare: { name: 'Très rare', base: 32 },
  legendaire: { name: 'Légendaire', base: 40 },
};

export const LUMINA_CONFIG = {
  maxCapacity: 400,
  speciesAdjust: { min: -4, max: 4 }, // optional species field `luminaAdjust`
  levelBonus: { fromLevel: 5, perLevel: 3.4 }, // floor((level − fromLevel) × perLevel), minimum 0
  specialBonus: { step: 10, max: 40 }, // Prisme de Lumina, permanent
  cost: { min: 2, max: 50 },
  mastery: { base: 40, perCost: 4 }, // XP to master = base + perCost × cost
  battleXp: { facile: 5, normal: 10, difficile: 15, elite: 20, boss: 30 },
  triggerXp: { perTrigger: 2, maxPerBattle: 6 },
  levelGap: 5, // no XP when the highest foe level is more than levelGap below the creature
  duplicateXp: 30, // XP given by a Lumina obtained again
  wildDrawChance: 0.03,
  // Share of its capacity each creature of a trainer fills, by battle tier (absent: no Lumina).
  trainerLoadout: { difficile: 0.75, elite: 0.85, boss: 1 },
};

export const BATTLE_TIERS = Object.keys(LUMINA_CONFIG.battleXp);

/**
 * Tier of a battle (decision B5). Wild: facile, legendary: boss. Trainer: `trainer.tier` when set,
 * else bossClasses, else the musicIntro of its class.
 */
export const BATTLE_TIER_RULES = {
  wild: 'facile',
  legendary: 'boss',
  bossClasses: ['fondateur_opale'],
  byMusicIntro: { trainer: 'normal', villain: 'difficile', rival: 'difficile', leader: 'elite', gardien: 'boss' },
};

export const LUMINA_FAMILIES = {
  offense: 'Offensive',
  defense: 'Défensive',
  element: 'Élémentaire',
  care: 'Soin',
  status: 'Altérations',
  condition: 'Condition',
};

/**
 * Effects a Lumina may use: the link effects (docs/design/LIENS.md, section 3), plus three effects
 * of the Luminas only (docs/design/LUMINAS.md, section 3).
 */
export const LUMINA_EFFECTS = {
  ...LINK_EFFECTS,
  status_power: 'Chance d’effet secondaire des attaques offensives × (1 + v).',
  low_hp_foe: 'Dégâts × (1 + v) contre un adversaire sous 50 % de ses PV.',
  low_hp_self: 'Attaque et Att. Spé. × (1 + v) quand la bestiole est sous 33 % de ses PV.',
};

/**
 * Cap of the Lumina share of each battle modifier, as a fraction (docs/design/LUMINAS.md,
 * section 3). `resistance` and `affinity` are capped type by type.
 */
export const LUMINA_CAPS = {
  atk: 0.15,
  def: 0.15,
  spa: 0.15,
  spd: 0.15,
  spe: 0.1,
  maxHp: 0.15,
  critChance: 0.5,
  critDamage: 0.2,
  accuracy: 0.1,
  evasion: 0.05,
  statusResistance: 0.25,
  dotDamage: 0.25,
  dotResistance: 0.25,
  healing: 0.25,
  regeneration: 0.03,
  lifeSteal: 0.08,
  ppRecovery: 0.15,
  resistance: 0.15,
  affinity: 0.15,
  statusPower: 0.5,
  lowHpFoe: 0.2,
  lowHpSelf: 0.25,
};

/** Effects that happen as discrete events and earn the trigger XP bonus. */
const TRIGGERED_EFFECTS = [
  'crit_chance', 'crit_damage', 'status_resistance', 'healing', 'regeneration', 'life_steal', 'pp_recovery',
  'status_power', 'low_hp_foe', 'low_hp_self',
];

function lumina(id, name, family, effect, params, value, cost, description, shortName = name) {
  return {
    id, name, shortName, family, effect, params, value, cost, trigger: TRIGGERED_EFFECTS.includes(effect), enabled: true, description,
  };
}

const stat = (key) => ({ stat: key });

const GENERAL_LUMINAS = [
  // Offensive
  lumina('vigueur', 'Vigueur', 'offense', 'stat', stat('atk'), 3, 5, 'Augmente un peu l’Attaque.'),
  lumina('bravoure', 'Bravoure', 'offense', 'stat', stat('atk'), 6, 12, 'Augmente l’Attaque.'),
  lumina('ardeur', 'Ardeur', 'offense', 'stat', stat('atk'), 12, 28, 'Augmente beaucoup l’Attaque.'),
  lumina('lucidite', 'Lucidité', 'offense', 'stat', stat('spa'), 3, 5, 'Augmente un peu l’Attaque Spéciale.'),
  lumina('sagesse', 'Sagesse', 'offense', 'stat', stat('spa'), 6, 12, 'Augmente l’Attaque Spéciale.'),
  lumina('transe', 'Transe', 'offense', 'stat', stat('spa'), 12, 28, 'Augmente beaucoup l’Attaque Spéciale.'),
  lumina('allant', 'Allant', 'offense', 'stat', stat('spe'), 2, 5, 'Augmente un peu la Vitesse.'),
  lumina('pas_leger', 'Pas Léger', 'offense', 'stat', stat('spe'), 4, 12, 'Augmente la Vitesse.'),
  lumina('fougue', 'Fougue', 'offense', 'stat', stat('spe'), 8, 28, 'Augmente beaucoup la Vitesse.'),
  lumina('flair', 'Flair', 'offense', 'crit_chance', null, 12, 4, 'Augmente un peu la chance de coup critique.'),
  lumina('percant', 'Perçant', 'offense', 'crit_chance', null, 25, 10, 'Augmente la chance de coup critique.'),
  lumina('lynx', 'Lynx', 'offense', 'crit_chance', null, 50, 24, 'Augmente beaucoup la chance de coup critique.'),
  lumina('tranchant', 'Tranchant', 'offense', 'crit_damage', null, 5, 5, 'Augmente un peu les dégâts critiques.'),
  lumina('coup_net', 'Coup Net', 'offense', 'crit_damage', null, 10, 14, 'Augmente les dégâts critiques.'),
  lumina('botte', 'Botte', 'offense', 'crit_damage', null, 20, 32, 'Augmente beaucoup les dégâts critiques.'),
  lumina('mire', 'Mire', 'offense', 'accuracy', null, 3, 3, 'Augmente un peu la chance de toucher.'),
  lumina('visee', 'Visée', 'offense', 'accuracy', null, 5, 8, 'Augmente la chance de toucher.'),
  lumina('justesse', 'Justesse', 'offense', 'accuracy', null, 8, 14, 'Augmente beaucoup la chance de toucher.'),
  lumina('rouille', 'Rouille', 'offense', 'dot_damage', null, 8, 2, 'Augmente un peu les dégâts sur la durée.'),
  lumina('erosion', 'Érosion', 'offense', 'dot_damage', null, 15, 5, 'Augmente les dégâts sur la durée.'),
  lumina('ravage', 'Ravage', 'offense', 'dot_damage', null, 25, 10, 'Augmente beaucoup les dégâts sur la durée.'),

  // Défensive
  lumina('cuir', 'Cuir', 'defense', 'stat', stat('def'), 3, 5, 'Augmente un peu la Défense.'),
  lumina('ecorce', 'Écorce', 'defense', 'stat', stat('def'), 6, 12, 'Augmente la Défense.'),
  lumina('rempart', 'Rempart', 'defense', 'stat', stat('def'), 12, 28, 'Augmente beaucoup la Défense.'),
  lumina('voile', 'Voile', 'defense', 'stat', stat('spd'), 3, 5, 'Augmente un peu la Défense Spéciale.'),
  lumina('calme', 'Calme', 'defense', 'stat', stat('spd'), 6, 12, 'Augmente la Défense Spéciale.'),
  lumina('egide', 'Égide', 'defense', 'stat', stat('spd'), 12, 28, 'Augmente beaucoup la Défense Spéciale.'),
  lumina('souffle', 'Souffle', 'defense', 'max_hp', null, 3, 6, 'Augmente un peu les PV max en combat.'),
  lumina('solidite', 'Solidité', 'defense', 'max_hp', null, 6, 15, 'Augmente les PV max en combat.'),
  lumina('colosse', 'Colosse', 'defense', 'max_hp', null, 12, 34, 'Augmente beaucoup les PV max en combat.'),
  lumina('furtif', 'Furtif', 'defense', 'evasion', null, 2, 10, 'Les attaques adverses ratent un peu plus.'),
  lumina('brume', 'Brume', 'defense', 'evasion', null, 3, 18, 'Les attaques adverses ratent plus souvent.'),
  lumina('tenace', 'Tenace', 'defense', 'dot_resistance', null, 8, 2, 'Réduit un peu les dégâts sur la durée reçus.'),
  lumina('endurci', 'Endurci', 'defense', 'dot_resistance', null, 15, 5, 'Réduit les dégâts sur la durée reçus.'),
  lumina('inaltere', 'Inaltéré', 'defense', 'dot_resistance', null, 25, 10, 'Réduit beaucoup les dégâts sur la durée reçus.'),

  // Altérations
  lumina('stoique', 'Stoïque', 'status', 'status_resistance', null, 5, 4, 'Réduit un peu la chance de subir une altération.'),
  lumina('sang_froid', 'Sang-Froid', 'status', 'status_resistance', null, 12, 10, 'Réduit la chance de subir une altération.', 'SangFroid'),
  lumina('placide', 'Placide', 'status', 'status_resistance', null, 20, 20, 'Réduit beaucoup la chance de subir une altération.'),
  lumina('malice', 'Malice', 'status', 'status_power', null, 15, 4, 'Effets des attaques un peu plus fréquents.'),
  lumina('emprise', 'Emprise', 'status', 'status_power', null, 30, 10, 'Effets des attaques plus fréquents.'),
  lumina('ascendant', 'Ascendant', 'status', 'status_power', null, 50, 20, 'Effets des attaques bien plus fréquents.'),

  // Condition
  lumina('traque', 'Traque', 'condition', 'low_hp_foe', null, 5, 5, 'Un peu plus de dégâts sur une cible affaiblie.'),
  lumina('curee', 'Curée', 'condition', 'low_hp_foe', null, 10, 12, 'Plus de dégâts sur une cible affaiblie.'),
  lumina('hallali', 'Hallali', 'condition', 'low_hp_foe', null, 20, 26, 'Bien plus de dégâts sur une cible affaiblie.'),
  lumina('sursaut', 'Sursaut', 'condition', 'low_hp_self', null, 8, 5, 'Attaques un peu plus fortes quand ses PV sont bas.'),
  lumina('hargne', 'Hargne', 'condition', 'low_hp_self', null, 15, 12, 'Attaques plus fortes quand ses PV sont bas.'),
  lumina('baroud', 'Baroud', 'condition', 'low_hp_self', null, 25, 26, 'Attaques bien plus fortes quand ses PV sont bas.'),

  // Soin
  lumina('douceur', 'Douceur', 'care', 'healing', null, 5, 3, 'Augmente un peu les soins reçus en combat.'),
  lumina('bienfait', 'Bienfait', 'care', 'healing', null, 10, 6, 'Augmente les soins reçus en combat.'),
  lumina('grace', 'Grâce', 'care', 'healing', null, 18, 12, 'Augmente beaucoup les soins reçus en combat.'),
  lumina('rosee', 'Rosée', 'care', 'regeneration', null, 1, 12, 'Rend un peu de PV tous les deux tours.'),
  lumina('seve_douce', 'Sève Douce', 'care', 'regeneration', null, 2, 20, 'Rend des PV tous les deux tours.', 'SèveDouce'),
  lumina('source', 'Source', 'care', 'regeneration', null, 3, 45, 'Rend beaucoup de PV tous les deux tours.'),
  lumina('appetit', 'Appétit', 'care', 'life_steal', null, 2, 8, 'Rend un peu de PV selon les dégâts infligés.'),
  lumina('avidite', 'Avidité', 'care', 'life_steal', null, 4, 18, 'Rend des PV selon les dégâts infligés.'),
  lumina('soif', 'Soif', 'care', 'life_steal', null, 6, 40, 'Rend beaucoup de PV selon les dégâts infligés.'),
  lumina('frugal', 'Frugal', 'care', 'pp_recovery', null, 4, 4, 'Petite chance de ne pas dépenser de PP.'),
  lumina('econome', 'Économe', 'care', 'pp_recovery', null, 8, 8, 'Chance de ne pas dépenser de PP.'),
  lumina('ascese', 'Ascèse', 'care', 'pp_recovery', null, 12, 16, 'Bonne chance de ne pas dépenser de PP.'),
];

/** A resistance (Garde) and an affinity (Ferveur) Lumina per type. */
function elementLuminas(type) {
  const { name } = TYPES[type];
  return [
    lumina(`garde_${type}`, `Garde ${name}`, 'element', 'element_resistance', { type }, 8, 6, `Dégâts réduits des attaques ${name} reçues.`, `G.${name}`),
    lumina(`ferveur_${type}`, `Ferveur ${name}`, 'element', 'element_affinity', { type }, 8, 6, `Dégâts accrus des attaques ${name} super efficaces.`, `F.${name}`),
  ];
}

export const LUMINAS = [...GENERAL_LUMINAS, ...TYPE_IDS.flatMap(elementLuminas)];

export const LUMINAS_BY_ID = Object.fromEntries(LUMINAS.map((entry) => [entry.id, entry]));

/** Mastery XP needed by a Lumina. Unknown Lumina: null. */
export function masteryThreshold(luminaId) {
  const definition = LUMINAS_BY_ID[luminaId];
  if (!definition) return null;
  const { base, perCost } = LUMINA_CONFIG.mastery;
  return base + perCost * definition.cost;
}

/** Capacity given by the species alone: rarity base + species adjustment. */
export function speciesCapacity(species) {
  return RARITIES[species.rarity].base + (species.luminaAdjust ?? 0);
}
