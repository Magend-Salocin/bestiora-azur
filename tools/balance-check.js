// npm run balance [-- --runs 200 --seed 1 --only garance --links 5 --luminas]
// Simulates each champion and rival battle against an "expected player" team (starter + 2 captures
// of the zones visited before, at the typical level) and prints the player's win rate.
// Targets: champions 55-75 %, rivals and Syndicat lieutenants 60-80 %, champion rematches 55-85 %. The League is simulated as
// one run (4 Guardians then the Master, no Halte) with an expected team of 6 at level 55: between
// rooms the player heals and revives with items bought at the Citadelle, but PP are never restored
// (no Halte, Elixirs not modelled). Target 45-75 % of full runs won. Rematch and League targets
// were widened so that teams with links stay in range (docs/design/LIENS.md).
// --links N: every player creature gets 7 random links at level N (own seeded draw, so the
// battle RNG is the same as without links); default: no links (docs/design/LIENS.md).
// --luminas: every player creature fills its capacity from the expected collection (fixed rewards
// of the earlier battles plus DRAWS_PER_BATTLE draws per earlier battle, all mastered). Own seeded
// draw too (docs/design/LUMINAS.md, section 9).
// Exit code 1 when a battle is out of its target.
import { CREATURES_BY_ID } from '../src/data/creatures.js';
import { TRAINERS_BY_ID, trainerParty } from '../src/data/trainers.js';
import { TRAINER_CLASSES_BY_ID } from '../src/data/trainer-classes.js';
import { chooseAction, chooseReplacement } from '../src/battle/logic/ai.js';
import { createCreature } from '../src/battle/logic/creature.js';
import { partyAfterBattle } from '../src/battle/logic/battle-state.js';
import { answerLearnMove, chooseSwitch, createBattle, currentPending, resolveTurn } from '../src/battle/logic/engine.js';
import { drawLinks } from '../src/battle/logic/links.js';
import { autoLoadout, drawLumina, giveLumina } from '../src/battle/logic/luminas.js';
import { pathToFileURL } from 'node:url';
import { createRng } from '../src/engine/rng.js';

const STARTERS = ['korrigan', 'galtza', 'tarasquin'];
const REMATCHES = ['garance', 'mael', 'selene', 'aubin', 'ysolde', 'lazare', 'brune', 'oswin'].map((id) => `${id}_revanche`);
/** Expected team for the League: starter 55 and 5 captures of the late zones. */
const LEAGUE_TEAM = ['bayard:54', 'blancelune:54', 'cabro_dor:54', 'follorage:54', 'dracrhodan:54'];
const LEAGUE_OPPONENTS = ['gardien_metal', 'gardienne_combat', 'gardien_givre', 'gardienne_terre', 'rival_maitre'];
/** Champion rematches: the League team, a few levels later. */
const POST_GAME_CAPTURES = ['bayard:59', 'blancelune:59', 'cabro_dor:59', 'follorage:59', 'dracrhodan:59'];
const MAX_TURNS = 200;
// Rematches and League widened for the links (docs/design/LIENS.md): valid with or without --links.
const TARGETS = { champion: [55, 75], rival: [60, 80], lieutenant: [60, 80], revanche: [55, 85], ligue: [45, 75] };

/**
 * Expected player team before each battle: starter level and the captures of the zones
 * already crossed ('espèce:niveau', evolved by level automatically).
 */
export const MATCHUPS = [
  { trainer: 'rival_1', starterLevel: 5, captures: [], playerAi: 'basic' },
  { trainer: 'garance', starterLevel: 12, captures: ['farfadet:10', 'mandragot:10'] },
  { trainer: 'rival_2', starterLevel: 14, captures: ['farfadet:12', 'fadet:12'] },
  { trainer: 'mael', starterLevel: 20, captures: ['farfandole:18', 'fadet:17'] },
  // Lieutenants (`extra`): measured, but left out of the expected Lumina collection so that the
  // reference of the other battles does not move.
  { trainer: 'lieutenant_brisac', starterLevel: 23, captures: ['bolegan:21', 'lougarou:21'], category: 'lieutenant', extra: true },
  { trainer: 'selene', starterLevel: 25, captures: ['bolegan:23', 'lougarou:23'] },
  { trainer: 'aubin', starterLevel: 30, captures: ['leberouge:28', 'lubinou:28'] },
  { trainer: 'rival_3', starterLevel: 29, captures: ['leberouge:27', 'lubinou:27'] },
  { trainer: 'lieutenant_gerfaut', starterLevel: 31, captures: ['leberouge:29', 'lubinou:29'], category: 'lieutenant', extra: true },
  { trainer: 'rival_4', starterLevel: 34, captures: ['serpvolin:31', 'lubinou:31'] },
  { trainer: 'ysolde', starterLevel: 36, captures: ['bayard:33', 'hellequet:33'] },
  { trainer: 'rival_5', starterLevel: 41, captures: ['leberouge:39', 'lubinou:39'] },
  { trainer: 'lazare', starterLevel: 40, captures: ['croquefrou:37', 'leberouge:37'] },
  { trainer: 'lieutenant_sorel', starterLevel: 41, captures: ['matagot:39', 'ankou:39'], category: 'lieutenant', extra: true },
  { trainer: 'corvin_qg', starterLevel: 42, captures: ['matagot:40', 'ankou:40'] },
  { trainer: 'brune', starterLevel: 44, captures: ['bayard:42', 'croquefrou:42'] },
  { trainer: 'lieutenant_aubane', starterLevel: 45, captures: ['moinbourru:43', 'ankou:43'], category: 'lieutenant', extra: true },
  { trainer: 'corvin_forge', starterLevel: 46, captures: ['moinbourru:44', 'ankou:44'] },
  { trainer: 'oswin', starterLevel: 49, captures: ['sotremage:47', 'blancelune:47'] },
  { trainer: 'rival_6', starterLevel: 50, captures: ['blancelune:48', 'cabro_dor:48'] },
  ...LEAGUE_OPPONENTS.map((trainer) => ({ trainer, starterLevel: 55, captures: LEAGUE_TEAM, category: 'salle' })),
  ...REMATCHES.map((trainer) => ({ trainer, starterLevel: 60, captures: POST_GAME_CAPTURES, category: 'revanche' })),
];

export const LEAGUE_RUN = {
  trainers: LEAGUE_OPPONENTS,
  starterLevel: 55,
  captures: LEAGUE_TEAM,
};

/** Options with a value (--runs 200) or without (--luminas). */
function parseArgs(argv) {
  const args = { runs: 200, seed: 1, only: null, links: 0, luminas: false };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = value;
      i += 1;
    }
  }
  return { runs: Number(args.runs), seed: Number(args.seed), only: args.only, links: Number(args.links), luminas: Boolean(args.luminas) };
}

// ---- Luminas (docs/design/LUMINAS.md, section 9) -------------------------------------------------

/**
 * Draws per battle of MATCHUPS: rivals, lieutenants, chests, secret places and wild draws of the
 * zone crossed before it (39 draws placed in the world, plus the wild draw).
 */
export const DRAWS_PER_BATTLE = 2;

/**
 * Collection expected before MATCHUPS[index]: fixed rewards of the earlier battles and
 * DRAWS_PER_BATTLE draws per earlier battle, all mastered (the most a player can equip).
 */
export function expectedCollection(index, rng) {
  const state = { luminas: {} };
  const earlier = MATCHUPS.slice(0, index).filter((matchup) => !matchup.extra);
  for (const { trainer } of earlier) {
    const reward = TRAINERS_BY_ID[trainer]?.lumina;
    if (reward && reward !== 'draw') giveLumina(state, reward);
  }
  for (let i = 0; i < DRAWS_PER_BATTLE * earlier.length; i += 1) drawLumina(state, rng);
  for (const id of Object.keys(state.luminas)) state.luminas[id] = { mastered: true };
  return state.luminas;
}

const luminaSetup = (enabled, seed) => (enabled ? createRng(seed + 104729) : null);

/** Species reached by level-up evolutions at `level`. */
export function speciesAtLevel(speciesId, level) {
  let current = speciesId;
  for (;;) {
    const evolutions = [CREATURES_BY_ID[current].evolution ?? []].flat();
    const next = evolutions.find((evolution) => evolution.method === 'level' && evolution.value <= level);
    if (!next) return current;
    current = next.to;
  }
}

/**
 * links: { level, rng } or null. Links are drawn with their own RNG.
 * collection: expected Luminas (all mastered) or null; each creature gets autoLoadout.
 */
function playerTeam(matchup, starter, rng, links, collection = null) {
  const specs = [`${starter}:${matchup.starterLevel}`, ...matchup.captures];
  return specs.map((spec) => {
    const [species, level] = spec.split(':');
    const creature = createCreature(speciesAtLevel(species, Number(level)), Number(level), rng);
    if (links) creature.links = drawLinks(links.rng).map((entry) => ({ ...entry, level: links.level }));
    if (collection) creature.luminas = autoLoadout(creature, collection);
    return creature;
  });
}

const linkSetup = (level, seed) => (level > 0 ? { level, rng: createRng(seed + 7919) } : null);

/** One battle; returns the final battle state (player party in state.sides[0].party). */
function battle(trainer, starter, playerParty, matchup, rng, collection = null) {
  const enemyParty = trainerParty(trainer, starter).map((member) => createCreature(member.creature, member.level, rng, { moves: member.moves }));
  let state = createBattle({
    kind: 'trainer',
    playerParty,
    enemyParty,
    luminas: collection,
    trainer: {
      id: trainer.id, class: trainer.class, name: trainer.name, moneyBase: 0, ai: trainer.ai, tier: trainer.tier, luminaShare: trainer.luminaShare,
    },
  });
  while (!state.outcome && state.turn < MAX_TURNS) {
    const pending = currentPending(state);
    if (pending?.type === 'need_switch') state = chooseSwitch(state, chooseReplacement(state, 0)).state;
    else if (pending?.type === 'learn_move') state = answerLearnMove(state, null).state;
    else state = resolveTurn(state, chooseAction(state, 0, rng, matchup.playerAi ?? 'smart'), chooseAction(state, 1, rng), rng).state;
  }
  return state;
}

/** One battle; returns true when the player wins. */
export function simulate(trainer, starter, matchup, rng, links = null, collection = null) {
  const party = playerTeam(matchup, starter, rng, links, collection);
  return battle(trainer, starter, party, matchup, rng, collection).outcome === 'win';
}

/** Whole League run; returns the number of battles won before the first loss (5 = champion). */
export function simulateLeague(starter, rng, links = null, collection = null) {
  let party = playerTeam(LEAGUE_RUN, starter, rng, links, collection);
  let won = 0;
  for (const id of LEAGUE_RUN.trainers) {
    const state = battle(TRAINERS_BY_ID[id], starter, party, LEAGUE_RUN, rng, collection);
    if (state.outcome !== 'win') break;
    won += 1;
    party = useItemsBetweenRooms(partyAfterBattle(state));
  }
  return won;
}

/** Items between rooms: every creature revived and healed, status cured; PP stay as they are. */
function useItemsBetweenRooms(party) {
  for (const creature of party) {
    creature.status = null;
    creature.hp = creature.stats.hp;
  }
  return party;
}

function runLeague({ runs, seed, links, luminas }) {
  const rng = createRng(seed);
  const linkRng = linkSetup(links, seed);
  const luminaRng = luminaSetup(luminas, seed);
  const leagueIndex = MATCHUPS.findIndex((matchup) => matchup.trainer === LEAGUE_RUN.trainers[0]);
  const reached = STARTERS.map((starter) => {
    const counts = Array(LEAGUE_RUN.trainers.length + 1).fill(0);
    for (let i = 0; i < runs; i += 1) {
      const collection = luminaRng && expectedCollection(leagueIndex, luminaRng);
      counts[simulateLeague(starter, rng, linkRng, collection)] += 1;
    }
    return counts;
  });
  const rates = reached.map((counts) => Math.round((counts.at(-1) * 100) / runs));
  const average = Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length);
  const [low, high] = TARGETS.ligue;
  const ok = average >= low && average <= high;
  const detail = STARTERS.map((starter, index) => `${starter} ${String(rates[index]).padStart(3)} %`).join('  ');
  console.log(`${ok ? 'OK ' : 'KO '} ${'ligue'.padEnd(8)} ${'Ligue complète'.padEnd(20)} ${String(average).padStart(3)} % (cible ${low}-${high})  ${detail}`);
  // Where runs stop: share of runs beaten by each opponent, all starters together.
  const stops = LEAGUE_RUN.trainers.map((id, index) => {
    const lost = reached.reduce((sum, counts) => sum + counts[index], 0);
    return `${id} ${Math.round((lost * 100) / (runs * STARTERS.length))} %`;
  });
  console.log(`    défaites : ${stops.join(', ')}`);
  return ok ? 0 : 1;
}

function category(trainer) {
  return trainer.class === 'rival' ? 'rival' : 'champion';
}

function run({ runs, seed, only, links, luminas }) {
  let failures = 0;
  for (const [index, matchup] of MATCHUPS.entries()) {
    if (only && matchup.trainer !== only) continue;
    const trainer = TRAINERS_BY_ID[matchup.trainer];
    if (!trainer) {
      console.log(`${matchup.trainer.padEnd(10)} absent de src/data/trainers.js`);
      continue;
    }
    const rng = createRng(seed);
    const linkRng = linkSetup(links, seed);
    const luminaRng = luminaSetup(luminas, seed);
    const rates = STARTERS.map((starter) => {
      let wins = 0;
      for (let i = 0; i < runs; i += 1) {
        const collection = luminaRng && expectedCollection(index, luminaRng);
        if (simulate(trainer, starter, matchup, rng, linkRng, collection)) wins += 1;
      }
      return Math.round((wins * 100) / runs);
    });
    const average = Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length);
    const target = TARGETS[matchup.category ?? category(trainer)];
    const [low, high] = target ?? [0, 100];
    const ok = average >= low && average <= high;
    if (!ok) failures += 1;
    const name = `${TRAINER_CLASSES_BY_ID[trainer.class]?.name ?? ''} ${trainer.name || 'Rivale'}`.trim();
    const detail = STARTERS.map((starter, index) => `${starter} ${String(rates[index]).padStart(3)} %`).join('  ');
    console.log(`${ok ? 'OK ' : 'KO '} ${matchup.trainer.padEnd(8)} ${name.padEnd(20)} ${String(average).padStart(3)} % ${target ? `(cible ${low}-${high})` : '(seul, sans cible)'}  ${detail}`);
  }
  return failures;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2));
  const failures = run(args) + (!args.only || args.only === 'ligue' ? runLeague(args) : 0);
  process.exitCode = failures > 0 ? 1 : 0;
}
