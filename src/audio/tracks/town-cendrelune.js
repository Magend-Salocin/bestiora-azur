// Cendrelune (Normandie): orchard round in 6/8, G mixolydian (F natural). Written without bar
// lines; one line holds four 6/8 measures. Form A B A. Original melody (prompt 4).
import { chord, times } from './patterns.js';

const A = `G5:4 A5 B5:4 D6 C6:4 B5 A5:4. G5:4 F5 G5 A5 B5 A5:4. D5:4.
  G5:4 A5 B5:4 D6 E6:4 D6 C6:4 A5 B5 A5 G5 F5:4 A5 G5:4. R:4.`;
const B = `D6:4 E6 F6:4 D6 C6:4 A5 F5:4. D6:4 C6 B5:4 G5 A5:4. D6:4.
  F6:4 E6 D6:4 C6 B5:4 C6 D6:4. C6 B5 A5 G5:4 F5 G5:4. R:4.`;
const CHORDS_A = ['G', 'C', 'G', 'Dm', 'G', 'C', 'Dm', 'G'];
const CHORDS_B = ['Dm', 'F', 'G', 'Dm', 'F', 'G', 'F', 'G'];
const CHORDS = [...CHORDS_A, ...CHORDS_B, ...CHORDS_A];

export default {
  id: 'town_cendrelune',
  tempo: 132,
  channels: {
    1: `P25 V11 ${A} ${B} ${A}`,
    2: `P50 V5 ${CHORDS.map((name) => { const [, third, fifth] = chord(name).tones; return `R ${third} ${fifth} R ${third} ${fifth}`; }).join(' ')}`,
    3: `W1 V10 ${CHORDS.map((name) => `${chord(name).root}:4 R ${chord(name).fifth}:4 R`).join(' ')}`,
    4: `N15 V4 S-2 ${times('X12:4 X3 X5:4 X3', 24)}`,
  },
};
