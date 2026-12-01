// Vireval (Nord-Est industriel): carnival giants' march, F major. Heavy dotted steps on
// voice 1, a carillon of fast arpeggios on voice 2, bass drum on beats 1 and 3.
// Original melody (prompt 4).
import { chord, chordArp, times, walk } from './patterns.js';

const CHORDS = ['F', 'C', 'Bb', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'Bb', 'C', 'F', 'C', 'C', 'F'];

export default {
  id: 'town_vireval',
  tempo: 108,
  channels: {
    1: `P50 V11
      F4:4. A4 C5:4 F5:4 | E5:4. D5 C5:2 | Bb4:4. C5 D5:4 Bb4:4 | A4:2 C5:2
      F4:4. A4 C5:4 F5:4 | G5:4. F5 E5:4 D5:4 | C5:4 E5:4 G5:4 E5:4 | F5:2. R:4
      A5:4. G5 F5:4 A5:4 | G5:4. F5 E5:4 C5:4 | D5:4 E5 F5 G5:4 A5:4 | G5:2 C5:2
      A5:4. Bb5 C6:4 A5:4 | Bb5:4 G5:4 E5:4 C5:4 | F5:4 A5 G5 F5:4 E5:4 | F5:2. R:4`,
    2: `P12 V5 ${chordArp(CHORDS)}`,
    3: `W1 V10 ${CHORDS.map((name) => walk(chord(name).root, chord(name).fifth, chord(name).root, chord(name).fifth)).join(' ')}`,
    4: `N15 V6 S-2 ${times('X13:4 R:4 X12:4 X3 X3', 16)}`,
  },
};
