// Routes 4 and 5 (Bretagne littorale): gavotte, D dorian like Port-Ondine. Asymmetric phrases
// of 3 and 5 bars; the noise voice is the swell on the shore. Original melody (prompt 4).
import { chord, chordBass, times } from './patterns.js';

const CHORDS = ['Dm', 'C', 'Dm', 'F', 'Dm', 'G', 'C', 'Dm', 'Am', 'C', 'Dm', 'G', 'C', 'Dm', 'G', 'Dm'];

export default {
  id: 'route_littoral',
  tempo: 120,
  channels: {
    1: `P50 V11
      A4 D5 D5 E5 F5:4 E5 D5 | C5 D5 E5 G5 F5 E5 D5 C5 | D5:4 A4:4 D5:2
      F5 G5 A5 C6 B5:4 A5 G5 | A5 G5 F5 E5 F5:4 D5:4 | G5 A5 B5 G5 A5:4 F5 E5 | D5 E5 F5 A5 G5 F5 E5 C5 | D5:2. R:4
      A5 A5 G5 F5 E5:4 F5 G5 | A5 C6 B5 A5 G5 E5 C5 E5 | D5:4 F5:4 D5:2
      D6:4 C6 A5 B5:4 G5 A5 | F5 E5 D5 F5 E5:4 C5:4 | D5 E5 F5 G5 A5 B5 C6 A5 | B5:4 A5 G5 F5:4 E5:4 | D5:2. R:4`,
    2: `P25 V5 ${CHORDS.map((name) => `${chord(name).tones[1]}:2 ${chord(name).tones[2]}:2`).join(' ')}`,
    3: `W1 V10 ${chordBass(CHORDS)}`,
    4: `N15 V4 S-1 ${times('X13:2. X10:4', 16)}`,
  },
};
