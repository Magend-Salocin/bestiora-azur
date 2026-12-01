// Forge-Ardente (Occitanie): Pyrenean sardana in 6/8, D minor. The thin square plays the
// tenora of the cobla, voice 2 the brass, the 7-bit noise strikes the anvil on each measure.
// Written without bar lines; one line holds four 6/8 measures. Form A B A.
// Original melody (prompt 4).
import { chord, times } from './patterns.js';

const A = `A4:4 D5 F5:4 A5 G5:4 F5 E5:4 D5 C#5:4 D5 E5:4 G5 F5:4. E5:4.
  A4:4 D5 F5:4 A5 Bb5:4 A5 G5:4 F5 E5:4 F5 G5:4 E5 D5:4. R:4.`;
const B = `F5:4 G5 A5:4 C6 Bb5:4 A5 G5:4. E5:4 F5 G5:4 Bb5 A5:4. F5:4.
  D6:4 C6 Bb5:4 A5 G5:4 A5 Bb5:4 G5 E5:4 F5 G5 E5 C#5 D5:4. R:4.`;
const CHORDS_A = ['Dm', 'Gm', 'A', 'Dm', 'Dm', 'Gm', 'A', 'Dm'];
const CHORDS_B = ['F', 'Gm', 'C', 'F', 'Bb', 'Gm', 'A', 'Dm'];
const CHORDS = [...CHORDS_A, ...CHORDS_B, ...CHORDS_A];

export default {
  id: 'town_forge',
  tempo: 126,
  channels: {
    1: `P12 V11 ${A} ${B} ${A}`,
    2: `P25 V5 ${CHORDS.map((name) => `${chord(name).tones[1]}:4. ${chord(name).tones[2]}:4.`).join(' ')}`,
    3: `W1 V10 ${CHORDS.map((name) => `${chord(name).root}:4 R ${chord(name).fifth}:4 R`).join(' ')}`,
    4: `N7 V6 S-4 ${times('X3 R:4 R:4 R', 24)}`,
  },
};
