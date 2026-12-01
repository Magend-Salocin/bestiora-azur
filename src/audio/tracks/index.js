// All tracks by id. Maps (`music`) and src/data/music.js refer to these ids.
import battleFinal from './battle-final.js';
import battleGardien from './battle-gardien.js';
import battleLeader from './battle-leader.js';
import battleLegendary from './battle-legendary.js';
import battleRival from './battle-rival.js';
import battleTrainer from './battle-trainer.js';
import battleWild from './battle-wild.js';
import catacombs from './catacombs.js';
import cave from './cave.js';
import { ENCOUNTERS } from './encounters.js';
import ending from './ending.js';
import factory from './factory.js';
import forest from './forest.js';
import gym from './gym.js';
import halte from './halte.js';
import hometown from './hometown.js';
import house from './house.js';
import iceCave from './ice-cave.js';
import introProfessor from './intro-professor.js';
import { JINGLES } from './jingles.js';
import league from './league.js';
import marsh from './marsh.js';
import memoryTower from './memory-tower.js';
import opalSyndicate from './opal-syndicate.js';
import route1 from './route-1.js';
import route2 from './route-2.js';
import routeBise from './route-bise.js';
import routeBretagne from './route-bretagne.js';
import routeLigue from './route-ligue.js';
import routeLittoral from './route-littoral.js';
import seaCorse from './sea-corse.js';
import sunkenLibrary from './sunken-library.js';
import title from './title.js';
import town1 from './town-1.js';
import townCendrelune from './town-cendrelune.js';
import townForge from './town-forge.js';
import townGivremont from './town-givremont.js';
import townHauteBise from './town-haute-bise.js';
import townOmbrecourt from './town-ombrecourt.js';
import townPortOndine from './town-port-ondine.js';
import townSablon from './town-sablon.js';
import townVireval from './town-vireval.js';
import { victoryTrainer, victoryWild } from './victory.js';
import volcano from './volcano.js';

/** Looping tracks of maps and scenes, in the order of the journey; then the shared ones. */
const MAP_THEMES = [
  hometown, route1, townSablon, routeBretagne, forest, townPortOndine, routeLittoral, townVireval, factory,
  route2, townCendrelune, memoryTower, townHauteBise, routeBise, marsh, townOmbrecourt, catacombs,
  seaCorse, sunkenLibrary, townForge, volcano, townGivremont, iceCave, routeLigue, league,
  town1, gym, house, halte, cave, opalSyndicate,
];

const BATTLE_THEMES = [battleWild, battleTrainer, battleLeader, battleRival, battleGardien, battleLegendary, battleFinal];

/** The 43 themes of the game (map, battle and story music). */
export const THEMES = [title, introProfessor, ...MAP_THEMES, ...BATTLE_THEMES, victoryWild, victoryTrainer, ending];

/** Map tracks must last at least 30 s before looping, battle themes at least 45 s. */
export const MAP_TRACKS = MAP_THEMES.map((track) => track.id);
export const BATTLE_TRACKS = BATTLE_THEMES.map((track) => track.id);
/** Tracks that restate the game motif. */
export const MOTIF_TRACKS = ['title', 'hometown', 'league', 'ending'];

export const TRACKS = Object.fromEntries([...THEMES, ...JINGLES, ...ENCOUNTERS].map((track) => [track.id, track]));
