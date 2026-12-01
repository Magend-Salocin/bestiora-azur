// Usine Opale and Centrale abandonnée (Nord-Est industriel): mechanical ostinato in F major,
// like Vireval. Saw-wave machine loop, slow melody above, metallic 7-bit noise.
// Original melody (prompt 4).
import { chord, chordArp, times } from './patterns.js';

const CHORDS = ['F', 'F', 'F', 'F', 'Bb', 'Bb', 'C', 'C', 'F', 'F', 'F', 'F', 'Bb', 'C', 'Bb', 'C'];

/** Machine loop: root, fifth, octave, fifth, third, fifth, octave, fifth. */
const machine = (name) => {
  const { root, fifth } = chord(name);
  const [, third] = chord(name).tones;
  const octave = `${root.slice(0, -1)}${Number(root.slice(-1)) + 1}`;
  const lowThird = `${third.slice(0, -1)}${Number(third.slice(-1)) - 1}`;
  return `${root} ${fifth} ${octave} ${fifth} ${lowThird} ${fifth} ${octave} ${fifth}`;
};

export default {
  id: 'factory',
  tempo: 116,
  channels: {
    1: `P50 V9
      R:2 C5:4 F5:4 | A5:2. G5:4 | F5:4 E5:4 F5:4 G5:4 | C5:1
      D5:2 F5:4 Bb5:4 | A5:2 F5:2 | G5:4 E5:4 C5:4 E5:4 | G5:1
      R:2 A5:4 C6:4 | A5:2. F5:4 | G5:4 A5:4 G5:4 F5:4 | C5:2. R:4
      D5:4 F5:4 Bb5:4 A5:4 | G5:2 E5:2 | F5:4 D5:4 Bb4:4 D5:4 | C5:1`,
    2: `P12 V4 ${chordArp(CHORDS)}`,
    3: `W2 V10 ${CHORDS.map(machine).join(' ')}`,
    4: `N7 V5 S-3 ${times('X5 R X9 R X5 R X9 X9', 16)}`,
  },
};
