// Bibliothèque Engloutie (Corse): slow, A minor like the Corsican sea. Voice 2 echoes voice 1
// one eighth later; a drop of water falls every other bar. Original melody (prompt 4).
import { chord } from './patterns.js';

const CHORDS = ['Am', 'Em', 'Am', 'E', 'Am', 'G', 'Dm', 'E', 'F', 'G', 'E', 'Am'];

/** Eleven bars; the last bar (A4:2. then a rest) is written per voice. */
const BODY = `E5:2 A5:4 G5:4 | E5:2. D5:4 | C5:4 D5:4 E5:4 C5:4 | B4:1
  C5:2 E5:4 A5:4 | G5:2. F5:4 | E5:4 F5:4 D5:4 B4:4 | E5:1
  F5:2 A5:4 C6:4 | B5:2. G5:4 | A5:4 E5:4 D5:4 B4:4 |`;

export default {
  id: 'sunken_library',
  tempo: 76,
  channels: {
    1: `P50 V9 ${BODY} A4:2. R:4`,
    2: `P50 V4 R ${BODY.replace(/\|/g, '')} A4:2. R`,
    3: `W0 V9 ${CHORDS.map((name) => `${chord(name).root}:1`).join(' ')}`,
    4: `N15 V3 S-6 ${Array.from({ length: 12 }, (_, bar) => (bar % 2 ? 'R:2 X2:16 R:16 R:8 R:4' : 'R:1')).join(' ')}`,
  },
};
