// Battles against the League Gardiens (E minor): between `battle_leader` and `battle_final`
// in tempo and weight. Original melody (prompt 4).
import { battleTrack } from './patterns.js';

export default battleTrack({
  id: 'battle_gardien',
  tempo: 168,
  duty: 75,
  wave: 2,
  melody: {
    intro: 'E5:16 B4:16 G4:16 E4:16 E5:16 B4:16 G4:16 E4:16 F#5:16 C5:16 A4:16 F#4:16 F#5:16 C5:16 A4:16 F#4:16 | B4:2 D#5:2 |',
    a: `E5 G5 B5 E6 D6:4 B5:4 | C6 B5 G5 E5 C6:4 E6:4 | D6 C6 A5 F#5 D6:4 A5:4 | B5:4 F#5:4 D#5:4 B4:4
      E5 F#5 G5 A5 B5:4 E6:4 | D6 C6 B5 A5 G5:4 E5:4 | F#5 G5 A5 B5 C6:4 A5:4 | B5:2. R:4 |`,
    b: `G5:4. B5 D6:4 G6:4 | F#6:4. D6 A5:4 F#5:4 | E6 D6 C6 B5 A5:4 C6:4 | B5:2 G5:2
      C6:4. E6 G6:4 E6:4 | D6:4. B5 G5:4 B5:4 | A5 C6 E6 C6 F#5:4 A5:4 | B5:4 D#6:4 F#6:4 B5:4 |`,
    c: `E5:16 E5:16 B4 E5:16 E5:16 B4 G5:4 F#5:4 | E5:16 E5:16 B4 E5:16 E5:16 B4 D5:4 B4:4
      C5 E5 G5 C6 B5 G5 E5 C5 | D5 F#5 A5 D6 C6 A5 F#5 D5 | E5:2. G5:4 | F#5:4. D#5 B4:4 D#5:4
      E5 G5 B5 E6 D6 B5 G5 E5 | F#5:4 A5:4 D#6:4 B5:4 |`,
  },
  chords: {
    intro: ['Em', 'B'],
    a: ['Em', 'C', 'D', 'B', 'Em', 'G', 'Am', 'B'],
    b: ['G', 'D', 'Am', 'Em', 'C', 'G', 'Am', 'B'],
    c: ['Em', 'Em', 'C', 'D', 'Em', 'B', 'Em', 'B'],
  },
});
