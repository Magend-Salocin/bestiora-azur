// npm run autoplay [-- --seed 1 --starter korrigan --verbose --until <step index>]
// Plays the game from NOUVELLE PARTIE to the credits without rendering or sound (route.js).
// Prints one line per step and a summary: levels at each important battle, blackouts, time.
// Exit code 1 on any blockage, with the map, position and step.
import { pathToFileURL } from 'node:url';
import { ROUTE } from './route.js';
import { PilotError, createPilot } from './pilot.js';

function parseArgs(argv) {
  const args = { seed: 1, starter: 'korrigan', verbose: false, until: ROUTE.length };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    if (key === 'verbose') args.verbose = true;
    else args[key] = argv[++i];
  }
  return { seed: Number(args.seed), starter: args.starter, verbose: args.verbose, until: Number(args.until) };
}

const MAX_ATTEMPTS = 10;

export async function runRoute({ seed = 1, starter = 'korrigan', verbose = false, until = ROUTE.length, out = console.log } = {}) {
  const pilot = createPilot({
    seed,
    starter,
    log: (entry) => {
      if (verbose || (entry.kind === 'trainer' && entry.outcome !== 'win')) out(`      ${entry.kind} ${entry.id} : ${entry.outcome} (${entry.map}, niveaux ${entry.levels.join('/')})`);
    },
  });
  const started = Date.now();
  try {
    for (const [index, step] of ROUTE.slice(0, until).entries()) {
      pilot.setStep(`${index + 1}. ${step.name}`, step.until);
      if (step.until?.(pilot.state)) continue;
      let done = false;
      for (let attempt = 0; attempt < (step.attempts ?? MAX_ATTEMPTS) && !done; attempt += 1) {
        // Two failed attempts in a row (lost to different trainers): train before the next one.
        if (attempt > 0 && attempt % 2 === 0) pilot.grindAfterLosses();
        pilot.trimParty();
        await pilot.healIfNeeded(0.8);
        pilot.strongestFirst();
        await step.run(pilot);
        await pilot.waitIdle();
        done = !step.until || step.until(pilot.state);
      }
      if (!done) pilot.fail('objectif non atteint');
      const levels = pilot.state.party.map((creature) => creature.level).join('/');
      out(`OK  ${String(index + 1).padStart(3)}. ${step.name}  [${pilot.state.position.map}, niveaux ${levels}]`);
    }
    return { ok: true, pilot, seconds: (Date.now() - started) / 1000 };
  } catch (error) {
    const details = error instanceof PilotError ? error.details : { ...pilot.position(), step: 'exception' };
    out(`ERR ${error.message}`);
    out(`    carte ${details.map} (${details.x},${details.y}), étape ${details.step}`);
    if (!(error instanceof PilotError)) out(error.stack);
    return { ok: false, pilot, error, details, seconds: (Date.now() - started) / 1000 };
  } finally {
    pilot.dispose();
  }
}

const KEY_BATTLES = /^(rival_|garance$|mael$|selene$|aubin$|ysolde$|lazare$|brune$|oswin$|lieutenant_|corvin_|gardien|rival_maitre)/;

export function summary({ pilot, seconds }, out = console.log) {
  const { stats, state } = pilot;
  const hours = Math.floor(state.playTime / 3600);
  const minutes = Math.floor((state.playTime % 3600) / 60);
  out('');
  out('Combats importants (première victoire, niveaux de l\'équipe ; défaites avant)');
  const losses = new Map();
  for (const battle of stats.battles) {
    if (!KEY_BATTLES.test(battle.id)) continue;
    if (battle.outcome !== 'win') {
      losses.set(battle.id, (losses.get(battle.id) ?? 0) + 1);
      continue;
    }
    const levels = [...battle.levels].sort((a, b) => b - a);
    out(`  ${battle.id.padEnd(22)} ${levels.join('/').padEnd(20)} ${losses.get(battle.id) ? `${losses.get(battle.id)} défaite(s)` : ''}`);
    losses.set(battle.id, 0);
  }
  out('');
  out(`Entraînement forcé (après 2 défaites contre le même dresseur) : ${stats.farm} combats`);
  for (const session of stats.farmSessions) {
    out(`  avant ${session.before} : ${session.battles} combats (${session.map}), niveau moyen ${session.from} → ${session.to}${session.counter ? `, recrue ${session.counter}` : ''}`);
  }
  out('');
  out(`Temps de jeu simulé ${hours} h ${String(minutes).padStart(2, '0')} (dialogues instantanés), calcul ${seconds.toFixed(0)} s`);
  out(`Combats de dresseurs ${stats.battles.length}, sauvages ${stats.wild}, captures ${stats.captures}, défaites ${stats.blackouts}`);
  out(`Équipe finale : ${state.party.map((creature) => `${creature.species} ${creature.level}`).join(', ')}`);
  out(`Crédits atteints : ${stats.credits ? 'oui' : 'non'}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = parseArgs(process.argv.slice(2));
  const result = await runRoute(options);
  summary(result);
  process.exitCode = result.ok ? 0 : 1;
}
