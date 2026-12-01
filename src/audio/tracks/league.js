// Citadelle d'Azur, League halls and Pic d'Azur (Provence): solemn march, E minor like the
// Col des Échos. Opens with the game motif (E B A C# B: up a fifth, down a step, up a third,
// down a step), with the dorian C#. Original melody (prompt 4).
import { DRUMS, chord, chordHalves, times, walk } from './patterns.js';

const CHORDS = ['Em', 'A', 'C', 'D', 'Em', 'B', 'Em', 'Em', 'G', 'G', 'Am', 'D', 'Em', 'G', 'B', 'Em'];

export default {
  id: 'league',
  tempo: 92,
  channels: {
    1: `P50 V11
      E5:4 B5:4 A5:4 C#6:4 | B5:2. R:4 | G5:4. A5 B5:4 E5:4 | F#5:2. R:4
      E5:4 B5:4 A5:4 C#6:4 | B5:4. A5 G5:4 F#5:4 | E5:4 G5:4 F#5:4 D5:4 | E5:2. R:4
      B5:4. C6 B5:4 A5:4 | G5:4. A5 B5:2 | C6:4. B5 A5:4 G5:4 | F#5:2. R:4
      E5:4 G5:4 B5:4 E6:4 | D6:4. C6 B5:4 A5:4 | G5:4 F#5:4 E5:4 D#5:4 | E5:2. R:4`,
    2: `P50 V6 ${chordHalves(CHORDS)}`,
    3: `W1 V10 ${CHORDS.map((name) => walk(chord(name).root, chord(name).fifth, chord(name).root, chord(name).fifth)).join(' ')}`,
    4: `N15 V6 S-2 ${times(DRUMS.march, 16)}`,
  },
};
