// Trainer registry. Each zone file of src/data/trainers/ exports a list built with helpers.js.
// Texts are ids from src/data/texts/. `after` is said when talked to once defeated.
import debut from './trainers/debut.js';
import bois from './trainers/bois.js';
import port from './trainers/port.js';
import cendrelune from './trainers/cendrelune.js';
import bise from './trainers/bise.js';
import marais from './trainers/marais.js';
import ombrecourt from './trainers/ombrecourt.js';
import mer from './trainers/mer.js';
import forge from './trainers/forge.js';
import givremont from './trainers/givremont.js';
import centrale from './trainers/centrale.js';
import ligue from './trainers/ligue.js';
import postjeu from './trainers/postjeu.js';
import test from './trainers/test.js';

/**
 * Lumina given at the first win against a trainer (docs/design/LUMINAS.md, section 5): a fixed
 * id or 'draw'. Champions and Gardiens give a fixed Lumina, the others a draw.
 */
export const TRAINER_LUMINAS = {
  garance: 'ecorce',
  mael: 'bienfait',
  selene: 'pas_leger',
  aubin: 'rosee',
  ysolde: 'brume',
  lazare: 'percant',
  brune: 'bravoure',
  oswin: 'sagesse',
  gardien_metal: 'rempart',
  gardienne_combat: 'ardeur',
  gardien_givre: 'egide',
  gardienne_terre: 'colosse',
  rival_maitre: 'fougue',
  ...Object.fromEntries([
    'rival_1', 'rival_2', 'rival_3', 'rival_4', 'rival_5', 'rival_6',
    'lieutenant_brisac', 'lieutenant_gerfaut', 'lieutenant_sorel', 'lieutenant_aubane', 'corvin_qg', 'corvin_forge',
    'garance_revanche', 'mael_revanche', 'selene_revanche', 'aubin_revanche',
    'ysolde_revanche', 'lazare_revanche', 'brune_revanche', 'oswin_revanche',
    'gardien_metal_plus', 'gardienne_combat_plus', 'gardien_givre_plus', 'gardienne_terre_plus', 'rival_maitre_plus',
  ].map((id) => [id, 'draw'])),
};

/**
 * Share of their capacity the trainer's creatures fill with Luminas, instead of the share of the
 * battle tier (LUMINA_CONFIG.trainerLoadout). Set by `npm run balance -- --luminas` (lot 7).
 */
export const TRAINER_LUMINA_SHARES = {
  rival_1: 0, // the player has no Lumina yet
  rival_4: 0.25,
  rival_6: 0.5,
  aubin: 0.5,
  oswin: 1,
};

function withLumina(trainer) {
  const extra = {};
  if (TRAINER_LUMINAS[trainer.id]) extra.lumina = TRAINER_LUMINAS[trainer.id];
  if (TRAINER_LUMINA_SHARES[trainer.id] !== undefined) extra.luminaShare = TRAINER_LUMINA_SHARES[trainer.id];
  return { ...trainer, ...extra };
}

export const TRAINERS = [...debut, ...bois, ...port, ...cendrelune, ...bise, ...marais, ...ombrecourt, ...mer, ...forge, ...givremont, ...centrale, ...ligue, ...postjeu, ...test].map(withLumina);

export const TRAINERS_BY_ID = Object.fromEntries(TRAINERS.map((trainer) => [trainer.id, trainer]));

/** Party for this battle: rivals adapt to the player's starter. */
export function trainerParty(trainer, playerStarter) {
  return trainer.partyByStarter?.[playerStarter] ?? trainer.party;
}
