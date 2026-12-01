// Route 7 and Falaises de Bise (Bourgogne-Franche-Comté): two-beat bourrée, D major like
// Haute-Bise but faster. A four-bar tag lets the bise blow: falling glissandos on voice 1
// and a soft hiss on the noise voice. Original melody (prompt 4).
import { chord, drive, times } from './patterns.js';

const DANCE = ['D', 'A', 'D', 'A', 'D', 'G', 'A', 'D', 'D', 'G', 'D', 'D', 'G', 'D', 'A', 'D'];
const WIND = ['D', 'G', 'D', 'A'];

const offbeats = (name) => { const [, third, fifth] = chord(name).tones; return `R ${third} R ${fifth} R ${third} R ${fifth}`; };

export default {
  id: 'route_bise',
  tempo: 144,
  channels: {
    1: `P50 V11
      A4 D5 D5 E5 F#5:4 D5:4 | E5 F#5 G5 E5 F#5:4 D5:4 | A5 G5 F#5 E5 D5:4 F#5:4 | E5:2 A4:2
      A4 D5 D5 E5 F#5:4 A5:4 | B5 A5 G5 B5 A5:4 F#5:4 | G5 F#5 E5 D5 E5:4 C#5:4 | D5:2 D5:2
      F#5 A5 A5 B5 A5:4 F#5:4 | G5 B5 B5 C#6 D6:4 B5:4 | A5 F#5 D5 F#5 G5:4 E5:4 | F#5:2 A5:2
      D6 C#6 B5 A5 B5:4 G5:4 | A5 G5 F#5 E5 F#5:4 D5:4 | E5 F#5 G5 E5 C#5:4 E5:4 | D5:2. R:4
      H-7 A5:1 | R:1 | H-5 D6:1 | H0 R:2 A4:2`,
    2: `P50 V5 ${DANCE.map(offbeats).join(' ')} ${times('R:1', 4)}`,
    3: `W1 V9 ${DANCE.map((name) => drive(chord(name).root, chord(name).fifth)).join(' ')} ${WIND.map((name) => `${chord(name).root}:1`).join(' ')}`,
    4: `N15 V5 S-2 ${times('X12:4 X3:4 X12:4 X3:4', 16)} V5 S-1 ${times('X0:1', 4)}`,
  },
};
