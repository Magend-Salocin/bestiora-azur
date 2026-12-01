// Route 8 and Marais Gris (Nouvelle-Aquitaine): slow maraîchine in 6/8, E minor. The bass
// rocks like a flat-bottomed boat; water laps softly on the noise voice. Written without
// bar lines; one line holds four 6/8 measures. Original melody (prompt 4).
import { chord, times } from './patterns.js';

const CHORDS = [
  'Em', 'Em', 'D', 'Am', 'Bm', 'Em', 'G', 'Am', 'G', 'Bm',
  'Em', 'Em', 'C', 'Bm', 'Em', 'D', 'Em', 'Em', 'Em', 'Em',
];

export default {
  id: 'marsh',
  tempo: 108,
  channels: {
    1: `P25 V10
      B4:4. E5:4 F#5 G5:4 F#5 E5:4. D5:4 E5 F#5:4 G5 A5:4. G5:4.
      F#5:4 E5 D5:4 B4 E5:4. R:4. G5:4. A5:4 B5 C6:4 B5 A5:4.
      G5:4 A5 B5:4 G5 F#5:4. B4:4. E5:4 G5 B5:4 A5 G5:4 F#5 E5:4 D5
      C5:4. D5:4 E5 B4:4. R:4. E5:4. F#5:4 G5 A5:4 G5 F#5:4 D5
      E5:4 D5 B4:4 D5 E5:4. R:4. R:4. B4:4 D5 E5:4. R:4.`,
    2: `P25 V4 ${CHORDS.map((name) => `R:4 ${chord(name).tones[1]} R:4 ${chord(name).tones[2]}`).join(' ')}`,
    3: `W0 V10 ${CHORDS.map((name) => `${chord(name).root}:4. ${chord(name).fifth}:4.`).join(' ')}`,
    4: `N15 V3 S-1 ${times('X13:4. X11:4.', 20)}`,
  },
};
