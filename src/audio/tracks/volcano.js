// Cœur de la Forge (Occitanie): low ostinato in D minor like Forge-Ardente, sparks above,
// rumble of the volcano on the noise voice. Original melody (prompt 4).
import { chord, times } from './patterns.js';

const CHORDS = ['Dm', 'Dm', 'Dm', 'Dm', 'Bb', 'Bb', 'A', 'A', 'Dm', 'Dm', 'Dm', 'Dm', 'Bb', 'Gm', 'A', 'A'];

/** Root, root, low fifth, root, third, root, low fifth, root. */
const ostinato = (name) => {
  const { root, fifth } = chord(name);
  const [, third] = chord(name).tones;
  const lowFifth = `${fifth.slice(0, -1)}${Number(fifth.slice(-1)) - 1}`;
  const lowThird = `${third.slice(0, -1)}${Number(third.slice(-1)) - 2}`;
  return `${root} ${root} ${lowFifth} ${root} ${lowThird} ${root} ${lowFifth} ${root}`;
};

export default {
  id: 'volcano',
  tempo: 92,
  channels: {
    1: `P50 V8
      D4:1 | F4:2 E4:2 | D4:2. A3:4 | C#4:1
      D4:2 F4:2 | A4:2. G4:4 | F4:4 E4:4 F4:4 G4:4 | A4:1
      D5:1 | C5:2 A4:2 | Bb4:2. A4:4 | G4:2 F4:2
      F4:2 G4:2 | Bb4:2 G4:2 | A4:2 C#5:2 | A4:1`,
    2: `P12 V4 ${times('R:1 R:2 R:4 A5:16 R:16 R', 8)}`,
    3: `W2 V10 ${CHORDS.map(ostinato).join(' ')}`,
    4: `N15 V5 S-2 ${times('X14:4 R:4 X15:4 R:4', 16)}`,
  },
};
