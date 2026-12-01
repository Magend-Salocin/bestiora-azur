// Bourg-Sablon (Pays de la Loire): light round dance in 2/4 (two 2/4 measures per bar), F major.
// Voice 2 plays the offbeats, the wave voice alternates root and fifth on every beat.
// Original melody (prompt 4).
import { DRUMS, chord, times, walk } from './patterns.js';

const CHORDS = [
  'F', 'Bb', 'F', 'C', 'F', 'C', 'C', 'F',
  'F', 'C', 'F', 'C', 'Dm', 'C', 'C', 'F',
];

export default {
  id: 'town_sablon',
  tempo: 112,
  channels: {
    1: `P50 V11
      F5 G5 A5 F5 C6:4 A5:4 | Bb5 A5 G5 F5 G5:2 | A5 Bb5 C6 A5 F5:4 A5:4 | G5 F5 E5 G5 F5:2
      F5 G5 A5 F5 C6:4 A5:4 | Bb5 A5 G5 F5 G5:4 C6:4 | D6 C6 Bb5 A5 G5 A5 Bb5 G5 | F5:4 A5:4 F5:2
      C6:4 D6 C6 Bb5:4 A5:4 | G5 A5 Bb5 G5 C6:2 | A5:4 Bb5 A5 G5:4 F5:4 | E5 F5 G5 E5 C5:2
      F5 A5 C6 A5 D6:4 C6:4 | Bb5 G5 E5 G5 C6:4 Bb5:4 | A5 C6 Bb5 G5 E5 G5 F5 E5 | F5:2 R:2`,
    2: `P25 V5 ${CHORDS.map((name) => { const [, third, fifth] = chord(name).tones; return `R ${third} R ${fifth} R ${third} R ${fifth}`; }).join(' ')}`,
    3: `W1 V10 ${CHORDS.map((name) => walk(chord(name).root, chord(name).fifth, chord(name).root, chord(name).fifth)).join(' ')}`,
    4: `N15 V5 S-2 ${times(DRUMS.calm, 16)}`,
  },
};
