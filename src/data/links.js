// Links: 7 random bonuses per player creature, active when another party member has the same one.
// Reference: docs/design/LIENS.md. Elemental links are generated from TYPE_IDS.
import { TYPES, TYPE_IDS } from './types.js';

export const LINK_CONFIG = {
  linksPerCreature: 7,
  startLevel: 1,
  maxLevel: 10,
  minValue: 5, // % at the bottom of a curve
  maxValue: 20, // % cap of a single link
  xpToNext: [20, 30, 40, 50, 60, 70, 90, 110, 130], // index = level − 1
  battleXp: { wild: 1, trainer: 4, levelGap: 5 }, // no XP when the foe is more than levelGap levels below
  regenerationInterval: 2, // the regeneration link heals at the end of every N-th battle turn (D5, option B)
};

/** Bonus in % for levels 1 to 10. */
export const LINK_CURVES = {
  standard: [5, 6, 8, 9, 11, 13, 14, 16, 18, 20],
  prudent: [5, 6, 7, 8, 9, 10, 11, 12, 13, 15],
};

export const LINK_CATEGORIES = {
  attack: 'Attaque',
  defense: 'Défense',
  care: 'Soin',
  resistance: 'Résistance',
  affinity: 'Affinité',
};

/** Closed list of effects; v = link value as a fraction. Formulas: docs/design/LIENS.md, section 3. */
export const LINK_EFFECTS = {
  stat: 'params.stat (atk, def, spa, spd, spe) × (1 + v) en combat.',
  max_hp: 'PV max × (1 + v) pendant le combat.',
  crit_chance: 'Chance de critique × (1 + v).',
  crit_damage: 'Multiplicateur critique 1,5 × (1 + v).',
  accuracy: 'Chance de toucher × (1 + v).',
  evasion: 'Chance d’être touché × (1 − v).',
  status_resistance: 'Chance de subir une altération × (1 − v).',
  dot_damage: 'Dégâts sur la durée infligés × (1 + v).',
  dot_resistance: 'Dégâts sur la durée reçus × (1 − v).',
  healing: 'Soins reçus en combat × (1 + v).',
  regeneration: 'Soigne v × PV max à la fin d’un tour sur LINK_CONFIG.regenerationInterval.',
  life_steal: 'Soigne v × dégâts directs infligés.',
  pp_recovery: 'Chance v de ne pas consommer de PP.',
  element_resistance: 'Dégâts reçus des attaques params.type × (1 − v).',
  element_affinity: 'Dégâts des attaques params.type super efficaces × (1 + v).',
};

export const LINK_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];

function link(id, name, category, effect, params, curve, description) {
  return { id, name, shortName: name, category, effect, params, curve, weight: 1, enabled: true, description };
}

const GENERAL_LINKS = [
  link('physical_power', 'Force', 'attack', 'stat', { stat: 'atk' }, 'standard', 'Augmente l’Attaque.'),
  link('special_power', 'Mystique', 'attack', 'stat', { stat: 'spa' }, 'standard', 'Augmente l’Attaque Spéciale.'),
  link('speed', 'Célérité', 'attack', 'stat', { stat: 'spe' }, 'standard', 'Augmente la Vitesse.'),
  link('critical_chance', 'Instinct', 'attack', 'crit_chance', null, 'standard', 'Augmente la chance de coup critique.'),
  link('critical_damage', 'Estocade', 'attack', 'crit_damage', null, 'standard', 'Augmente les dégâts des coups critiques.'),
  link('accuracy', 'Précision', 'attack', 'accuracy', null, 'standard', 'Augmente la chance de toucher.'),
  link('dot_damage', 'Usure', 'attack', 'dot_damage', null, 'standard', 'Augmente les dégâts sur la durée infligés.'),
  link('physical_defense', 'Carapace', 'defense', 'stat', { stat: 'def' }, 'standard', 'Augmente la Défense.'),
  link('special_defense', 'Barrière', 'defense', 'stat', { stat: 'spd' }, 'standard', 'Augmente la Défense Spéciale.'),
  link('max_health', 'Vitalité', 'defense', 'max_hp', null, 'standard', 'Augmente les PV max en combat.'),
  link('evasion', 'Esquive', 'defense', 'evasion', null, 'prudent', 'Les attaques adverses ratent plus souvent.'),
  link('status_resistance', 'Aplomb', 'defense', 'status_resistance', null, 'standard', 'Réduit la chance de subir une altération.'),
  link('dot_resistance', 'Endurance', 'defense', 'dot_resistance', null, 'standard', 'Réduit les dégâts sur la durée reçus.'),
  link('healing_received', 'Guérison', 'care', 'healing', null, 'standard', 'Augmente les soins reçus en combat.'),
  link('regeneration', 'Renouveau', 'care', 'regeneration', null, 'prudent', 'Rend des PV tous les deux tours.'),
  link('life_steal', 'Voracité', 'care', 'life_steal', null, 'prudent', 'Rend des PV selon les dégâts infligés.'),
  link('pp_recovery', 'Sobriété', 'care', 'pp_recovery', null, 'prudent', 'Chance de ne pas dépenser de PP.'),
];

function elementLinks(type) {
  const { name } = TYPES[type];
  return [
    {
      ...link(`element_resistance_${type}`, `Résistance ${name}`, 'resistance', 'element_resistance', { type }, 'standard', `Dégâts réduits des attaques ${name} reçues.`),
      shortName: name,
    },
    {
      ...link(`element_affinity_${type}`, `Affinité ${name}`, 'affinity', 'element_affinity', { type }, 'standard', `Dégâts accrus des attaques ${name} super efficaces.`),
      shortName: name,
    },
  ];
}

export const LINKS = [...GENERAL_LINKS, ...TYPE_IDS.flatMap(elementLinks)];

export const LINKS_BY_ID = Object.fromEntries(LINKS.map((entry) => [entry.id, entry]));

/** Bonus in % of a link at `level` (clamped to 1–maxLevel). Unknown link: 0. */
export function linkValue(linkId, level) {
  const definition = LINKS_BY_ID[linkId];
  if (!definition) return 0;
  const clamped = Math.max(1, Math.min(LINK_CONFIG.maxLevel, level));
  return LINK_CURVES[definition.curve][clamped - 1];
}
