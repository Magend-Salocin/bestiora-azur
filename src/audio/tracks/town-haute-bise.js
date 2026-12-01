// Haute-Bise (Bourgogne-Franche-Comté): branle in 4/4, D major. The noise voice is the
// clockmaker's tick-tock on every beat. Original melody (prompt 4).
import { chord, chordHalves, times, walk } from './patterns.js';

const CHORDS = ['D', 'A', 'D', 'A', 'D', 'A', 'D', 'D', 'D', 'D', 'G', 'Em', 'D', 'A', 'A', 'D'];

export default {
  id: 'town_haute_bise',
  tempo: 116,
  channels: {
    1: `P50 V11
      D5:4 F#5:4 A5:4 F#5:4 | G5:4 E5:4 F#5:2 | A5:4 B5 A5 G5:4 F#5:4 | E5:2 A4:2
      D5:4 F#5:4 A5:4 D6:4 | C#6:4 B5 A5 B5:4 G5:4 | F#5:4 E5:4 D5:4 E5:4 | D5:2. R:4
      F#5:4 A5 F#5 G5:4 B5 G5 | A5:4 D6:4 A5:2 | B5:4 G5 B5 A5:4 F#5 A5 | G5:2 E5:2
      F#5:4 A5:4 D6:4 B5:4 | C#6:4 A5:4 B5:4 G5:4 | F#5 G5 A5 F#5 E5:4 C#5:4 | D5:2. R:4`,
    2: `P25 V5 ${chordHalves(CHORDS)}`,
    3: `W0 V11 ${CHORDS.map((name) => walk(chord(name).root, chord(name).fifth, chord(name).root, chord(name).fifth)).join(' ')}`,
    4: `N15 V4 S-6 ${times('X1:4 X4:4 X1:4 X4:4', 16)}`,
  },
};
