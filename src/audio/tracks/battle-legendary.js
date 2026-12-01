// Legendary battles (F minor): slower and lower than `battle_final`, broad dotted phrases.
// Original melody (prompt 4).
import { battleTrack } from './patterns.js';

export default battleTrack({
  id: 'battle_legendary',
  tempo: 150,
  duty: 50,
  wave: 1,
  melody: {
    intro: 'F4:2 C5:2 | Db5:2 E4:2 |',
    a: `F5:4. C5 F5:4 Ab5:4 | G5:4. Eb5 C5:2 | Db5:4. F5 Ab5:4 Db6:4 | C6:2 E5:2
      F5:4 Ab5 C6 F6:4 Eb6:4 | Db6:4 C6 Bb5 Ab5:4 G5:4 | Ab5 Bb5 C6 Db6 Eb6:4 Db6:4 | C6:2. R:4 |`,
    b: `Db6:2 C6:4 Bb5:4 | Ab5:2 F5:2 | Eb6:2 Db6:4 C6:4 | Bb5:2 G5:2
      C6:4. Db6 C6:4 Bb5:4 | Ab5:4. Bb5 Ab5:4 G5:4 | F5:4 G5 Ab5 Bb5:4 C6:4 | C6:2 E5:2 |`,
    c: `F5:16 F5:16 C5 F5:16 F5:16 C5 Ab5:4 G5:4 | F5:16 F5:16 C5 F5:16 F5:16 C5 Eb5:4 Db5:4
      Bb4 Db5 F5 Bb5 Ab5 F5 Db5 Bb4 | C5 E5 G5 C6 Bb5 G5 E5 C5 | F5:2. Ab5:4 | G5:4. Eb5 C5:4 Bb4:4
      Db5 F5 Ab5 Db6 C6 Ab5 F5 Db5 | C5:4 E5:4 G5:4 C6:4 |`,
  },
  chords: {
    intro: ['Fm', 'C'],
    a: ['Fm', 'Cm', 'Db', 'C', 'Fm', 'Bbm', 'Ab', 'C'],
    b: ['Bbm', 'Fm', 'Eb', 'Eb', 'Ab', 'Eb', 'Fm', 'C'],
    c: ['Fm', 'Fm', 'Bbm', 'C', 'Fm', 'Cm', 'Db', 'C'],
  },
});
