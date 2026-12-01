// Grotte Boréale and cable cars (Auvergne-Rhône-Alpes): isolated notes on the soft wave, a
// faint high echo, a lot of silence. G major like Givremont. Original melody (prompt 4).
import { times } from './patterns.js';

export default {
  id: 'ice_cave',
  tempo: 72,
  channels: {
    1: `P12 V4
      R:2 D6:4 R:4 | R:1 | R:2 A5:4 R:4 | R:2. G5:4 | R:2 B5:4 R:4
      R:1 | R:2 F#5:4 R:4 | R:2. D5:4 | R:1 | R:2 B4:2`,
    2: `P50 V3 G3:1 G3:1 D3:1 D3:1 E3:1 C3:1 D3:1 D3:1 C3:1 G3:1`,
    3: `W0 V9
      D5:2 R:2 | R:4 G5:4 R:2 | F#5:2. R:4 | R:1 | B4:2 R:2
      R:4 E5:4 R:2 | D5:2. R:4 | R:1 | C5:2 R:4 A4:4 | G4:2. R:4`,
    4: `N15 V0 ${times('R:1', 10)}`,
  },
};
