// Routes 2 and 3 (Bretagne intérieure): an dro, E dorian. Short phrases of 8 beats, each
// played twice, as the dance loops. Faster and brighter than the Bois Murmurant.
// Original melody (prompt 4).
import { DRUMS, arp8, chord, chordBass, times } from './patterns.js';

/** Phrases of two 4/4 bars, with one chord per bar. */
const PHRASES = [
  [['B4 E5 E5 F#5 G5:4 F#5 E5', 'D5 E5 F#5 D5 B4:2'], ['Em', 'D']],
  [['G5 A5 B5 G5 A5 F#5 D5 F#5', 'G5 F#5 E5 D5 E5:2'], ['D', 'Em']],
  [['B5:4 A5 G5 A5:4 B5 C#6', 'D6 C#6 B5 A5 B5:2'], ['A', 'Bm']],
  [['G5 B5 A5 F#5 G5 E5 D5 F#5', 'E5 D5 B4 D5 E5:2'], ['G', 'Em']],
  [['E5:4 G5 E5 D5:4 F#5 D5', 'B4 D5 E5 F#5 E5:2'], ['Em', 'Em']],
];

const CHORDS = PHRASES.flatMap(([, chords]) => [...chords, ...chords]);

export default {
  id: 'route_bretagne',
  tempo: 132,
  channels: {
    1: `P50 V11 ${PHRASES.map(([[first, second]]) => `${first} ${second} ${first} ${second}`).join(' ')}`,
    2: `P25 V5 ${CHORDS.map((name) => { const [a, b, c] = chord(name).tones; return arp8(a, b, c, b); }).join(' ')}`,
    3: `W0 V11 ${chordBass(CHORDS)}`,
    4: `N15 V6 S-2 ${times(DRUMS.calm, 20)}`,
  },
};
