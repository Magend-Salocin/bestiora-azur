// QG Opale (Île-de-France): muffled steps, A phrygian (same tonic as Ombrecourt). Staccato
// bass steps, a held note on voice 2, soft footfalls on the noise voice.
// Original melody (prompt 4).
import { chord, times } from './patterns.js';

const CHORDS = ['Am', 'Am', 'Bb', 'Am', 'Dm', 'Dm', 'Am', 'Am', 'F', 'F', 'Bb', 'Bb', 'Am', 'Bb', 'Gm', 'Am'];

const steps = (name) => { const { root, fifth } = chord(name); return `${root} R ${fifth} R ${root} R ${root} R`; };

export default {
  id: 'catacombs',
  tempo: 104,
  channels: {
    1: `P25 V8
      R:2 E5:4 F5:4 | E5:2. D5:4 | C5:4 Bb4:4 A4:2 | R:1
      R:2 A5:4 Bb5:4 | A5:2 G5:4 F5:4 | E5:4 F5:4 E5:4 D5:4 | E5:1
      R:2 C6:4 Bb5:4 | A5:2. G5:4 | F5:4 G5 F5 E5:4 D5:4 | C5:2 Bb4:2
      A4:4 C5:4 E5:4 F5:4 | E5:2 Bb4:2 | C5:4 Bb4:4 G4:4 Bb4:4 | A4:1`,
    2: `P50 V3 ${CHORDS.map((name) => `${chord(name).tones[1]}:1`).join(' ')}`,
    3: `W0 V10 ${CHORDS.map(steps).join(' ')}`,
    4: `N15 V3 S-4 ${times('X10 R R:4 X10 R R:4', 16)}`,
  },
};
