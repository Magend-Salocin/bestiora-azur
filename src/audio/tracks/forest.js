// Bois Murmurant (Bretagne intérieure): E dorian like the Routes 2 and 3, light and a little
// mysterious. The raised sixth (C#) and the A major chord give the Breton colour.
import { DRUMS, arp8, chord, chordBass, times } from './patterns.js';

const CHORDS = ['Em', 'A', 'D', 'Bm', 'Em', 'A', 'D', 'Em', 'Em', 'D', 'G', 'Em', 'A', 'D', 'D', 'Em'];

export default {
  id: 'forest',
  tempo: 108,
  channels: {
    1: `P25 V11
      E5 G5 B5 E6 D6:4 B5:4 | C#6:4 A5 E5 C#5:2 | D5 F#5 A5 D6 C#6:4 A5:4 | B5:2. R:4
      E6:4 D6 B5 G5:4 E5:4 | A5 C#6 E6 C#6 B5:4 A5:4 | G5 F#5 E5 D5 F#5:4 D5:4 | E5:2. R:4
      G5:4 E5 B4 E5:4 G5:4 | A5:4 F#5 D5 F#5:4 A5:4 | B5 D6 G6 D6 B5:4 G5:4 | E5:2. R:4
      C#6:4 B5 A5 G5:4 E5:4 | D6:4 C#6 B5 A5:4 F#5:4 | G5 F#5 E5 D5 B4:4 D5:4 | E5:2. R:4`,
    2: `P50 V6 ${CHORDS.map((name) => { const [a, b, c] = chord(name).tones; return arp8(a, b, c, b); }).join(' ')}`,
    3: `W1 V11 ${chordBass(CHORDS)}`,
    4: `N15 V7 S-2 ${times(DRUMS.calm, 16)}`,
  },
};
