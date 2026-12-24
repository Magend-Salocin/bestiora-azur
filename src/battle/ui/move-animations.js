// Short original move animations, one per type, drawn from tiny pixel patterns.
// Each animation: { duration (s), draw(ctx, t from 0 to 1, from {x, y}, to {x, y}) },
// where from/to are the centers of the attacker and the target sprites.
import { createCanvas, paintRows } from '../../gfx/bitmap.js';
import { getColor, getPaletteKey } from '../../gfx/palette.js';
import { getOptions } from '../../state/options.js';

const PATTERNS = {
  hoof: ['.333333.', '33111133', '31....13', '31....13', '31....13', '331..133', '.33..33.', '........'],
  flame: ['...3....', '..323...', '..3213..', '.32113..', '.321123.', '3211113.', '32111123', '.322223.'],
  logs: ['33..........33..', '3233......3323..', '.32233..33223...', '..3322332233....', '....332233......', '..3322332233....', '.32233..33223...', '3233......3323..'],
  wave: ['......3333......', '....33111133....', '...3110000113...', '..311033330013..', '.31103....3013..', '.3103......33...', '31113...........', '3333............'],
  drop: ['...3....', '...3....', '..313...', '..313...', '.31113..', '.31013..', '.31113..', '..333...'],
  leaf: ['......33', '....3213', '...32123', '..321233', '.321233.', '.32233..', '3333....', '3.......'],
  wisp: ['..33..', '.3003.', '300003', '300003', '.3003.', '..33..'],
  icicle: ['333333', '310113', '.3013.', '.3013.', '..313.', '..33..', '..3...', '..3...'],
  crystal: ['...3....', '..303...', '.30103..', '3011103.', '.30103..', '..303...', '...3....', '........'],
  fist: ['.3333...', '311113..', '3111133.', '31111113', '31111113', '.3111113', '..31113.', '...333..'],
  vial: ['...33...', '...33...', '..3003..', '..3003..', '.311113.', '31111113', '31111113', '.333333.'],
  bubble: ['..333...', '.31103..', '3110013.', '310001.3', '3100013.', '.311113.', '..3333..', '........'],
  menhir: [
    '..333...', '.32223..', '.322223.', '.321223.', '3222123.', '32222223', '32122223', '32222123',
    '32212223', '32222223', '32222213', '32122223', '32222223', '32222123', '32222223', '33333333',
  ],
  mushroom: ['.3333.', '310113', '311013', '333333', '.3003.', '.3333.'],
  star: ['...3....', '...3....', '.33133..', '3311133.', '.33133..', '...3....', '...3....', '........'],
  rock: ['..3333..', '.322223.', '32212223', '32222123', '32122223', '.322223.', '..3333..', '........'],
  chip: ['.33.', '3223', '3223', '.33.'],
  bell: [
    '.....33.....', '....3113....', '...311113...', '..31111113..', '..31111123..', '..31111123..',
    '..31111123..', '.3111111223.', '311111111223', '333333333333', '.....33.....', '.....33.....',
  ],
  arrowUp: ['...33...', '..3113..', '.311113.', '33311333', '..3113..', '..3113..', '..3113..', '..3333..'],
  arrowDown: ['..3333..', '..3113..', '..3113..', '..3113..', '33311333', '.311113.', '..3113..', '...33...'],
};

const cache = new Map();

function patternCanvas(name) {
  const key = `${name}|${getPaletteKey()}`;
  if (!cache.has(key)) {
    const rows = PATTERNS[name];
    const canvas = createCanvas(rows[0].length, rows.length);
    const context = canvas.getContext('2d');
    const image = context.createImageData(canvas.width, canvas.height);
    paintRows(image, rows, 0, 0, getColor);
    context.putImageData(image, 0, 0);
    if (cache.size > 64) cache.clear();
    cache.set(key, canvas);
  }
  return cache.get(key);
}

/** Draws a pattern centered on (x, y). `visible` (0 to 1) reveals it from the bottom up. */
function stamp(ctx, name, x, y, visible = 1) {
  const canvas = patternCanvas(name);
  const left = Math.round(x - canvas.width / 2);
  const top = Math.round(y - canvas.height / 2);
  if (visible >= 1) {
    ctx.drawImage(canvas, left, top);
    return;
  }
  const shown = Math.round(canvas.height * visible);
  if (shown <= 0) return;
  ctx.drawImage(canvas, 0, 0, canvas.width, shown, left, top + canvas.height - shown, canvas.width, shown);
}

function dot(ctx, x, y, size, color) {
  ctx.fillStyle = getColor(color);
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}

/** Blocky filled circle (4 px cells), color index 0-3. */
function blockCircle(ctx, cx, cy, radius, color) {
  ctx.fillStyle = getColor(color);
  for (let dy = -radius; dy <= radius; dy += 4) {
    for (let dx = -radius; dx <= radius; dx += 4) {
      if (dx * dx + dy * dy <= radius * radius) ctx.fillRect(Math.round(cx + dx - 2), Math.round(cy + dy - 2), 4, 4);
    }
  }
}

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const lerp = (a, b, t) => a + (b - a) * t;
const along = (from, to, t) => ({ x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) });
const staggered = (t, index, count, span = 0.5) => clamp01((t - (index / count) * span) / (1 - span));
/** Local progress of a phase running from `start` to `end` of the animation. */
const phase = (t, start, end) => clamp01((t - start) / (end - start));
/** Fixed pseudo-random value in [0, 1) for an index: the same frame always draws the same way. */
const noise = (index) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function impact(ctx, x, y, size) {
  ctx.fillStyle = getColor(3);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.fillRect(Math.round(x + Math.cos(angle) * size) - 1, Math.round(y + Math.sin(angle) * size) - 1, 3, 3);
  }
}

function ring(ctx, x, y, radius, color, points = 12) {
  for (let i = 0; i < points; i += 1) {
    const angle = (i / points) * Math.PI * 2;
    dot(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.6, 2, color);
  }
}

// One motif per type, from the folklore of ATTAQUES_V2.md. Durations are unchanged.
export const TYPE_ANIMATIONS = {
  // Charivari of hooves: prints stamped left and right, then a shock.
  normal: {
    duration: 0.4,
    draw(ctx, t, from, to) {
      const prints = Math.min(4, Math.floor(t * 6));
      for (let i = 0; i < prints; i += 1) stamp(ctx, 'hoof', to.x + (i % 2 ? 8 : -8), to.y - 12 + i * 7);
      if (t > 0.65) impact(ctx, to.x, to.y, 6 + (t - 0.65) * 30);
    },
  },
  // Saint-Jean bonfire: a log pile catches, the flames grow and sparks rise.
  feu: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      stamp(ctx, 'logs', to.x, to.y + 14);
      const grow = phase(t, 0.1, 0.6);
      for (let i = 0; i < 3; i += 1) stamp(ctx, 'flame', to.x - 9 + i * 9, to.y + 6 - (i === 1 ? 6 : 0), grow);
      for (let i = 0; i < 5; i += 1) {
        const rise = (t * 1.6 + noise(i)) % 1;
        if (t > 0.3) dot(ctx, to.x - 12 + noise(i + 9) * 24, to.y + 4 - rise * 36, 2, 3);
      }
    },
  },
  // Tide of the Garonne: a curling wave sweeps across, then spray falls.
  eau: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      const sweep = phase(t, 0, 0.6);
      const direction = to.x >= from.x ? 1 : -1;
      if (sweep < 1) stamp(ctx, 'wave', to.x + direction * lerp(-28, 12, sweep), to.y + 6);
      const splash = phase(t, 0.5, 1);
      if (splash > 0) {
        for (let i = 0; i < 4; i += 1) {
          const x = to.x - 15 + i * 10;
          stamp(ctx, 'drop', x, to.y - 10 - Math.sin(splash * Math.PI) * 14 + (i % 2) * 6);
        }
      }
    },
  },
  // Mistletoe and gorse: two stems climb around the target and open their leaves.
  flore: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      const height = Math.round(phase(t, 0, 0.7) * 34);
      ctx.fillStyle = getColor(3);
      for (const side of [-1, 1]) {
        const x = to.x + side * 14;
        for (let y = 0; y < height; y += 2) ctx.fillRect(Math.round(x + Math.sin(y / 5) * 3 * side), to.y + 18 - y, 2, 2);
      }
      const leaves = Math.floor(phase(t, 0.2, 1) * 4);
      for (let i = 0; i < leaves; i += 1) stamp(ctx, 'leaf', to.x + (i % 2 ? 14 : -14), to.y + 10 - i * 8);
    },
  },
  // Saint Elmo's fire: wisps gather above the target, then the bolt strikes.
  foudre: {
    duration: 0.5,
    draw(ctx, t, from, to) {
      const gather = phase(t, 0, 0.45);
      for (let i = 0; i < 3; i += 1) {
        const angle = gather * Math.PI * 2 + (i * Math.PI * 2) / 3;
        if (gather < 1) stamp(ctx, 'wisp', to.x + Math.cos(angle) * 18 * (1 - gather * 0.6), to.y - 30 + Math.sin(angle) * 6);
      }
      if (t < 0.45) return;
      if (Math.floor(t * 16) % 2 === 1 && !getOptions().reduceFlashes) return;
      ctx.fillStyle = getColor(3);
      let x = to.x;
      for (let y = to.y - 30; y < to.y + 8; y += 6) {
        const next = x + (Math.floor(y / 6) % 2 === 0 ? 5 : -5);
        ctx.fillRect(Math.min(x, next), y, Math.abs(next - x) + 2, 2);
        ctx.fillRect(next, y, 2, 6);
        x = next;
      }
      impact(ctx, to.x, to.y + 6, 8);
    },
  },
  // Barbegazi's glacier: icicles fall onto the target, frost spreads where they land.
  givre: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      const drops = [[-12, 0], [10, 0.15], [0, 0.3]];
      drops.forEach(([dx, delay]) => {
        const fall = phase(t, delay, delay + 0.35);
        if (fall < 1) stamp(ctx, 'icicle', to.x + dx, to.y - 40 + fall * 40);
      });
      const spots = [[-14, -6], [12, -10], [-6, 12], [14, 8], [0, 2]];
      spots.forEach(([dx, dy], i) => {
        if (t > 0.35 + i * 0.1) stamp(ctx, 'crystal', to.x + dx, to.y + dy);
      });
    },
  },
  // Gouren hold: the fist closes in, then a double strike.
  combat: {
    duration: 0.5,
    draw(ctx, t, from, to) {
      const reach = phase(t, 0, 0.4);
      const start = along(from, to, 0.6);
      if (reach < 1) stamp(ctx, 'fist', lerp(start.x, to.x, reach), lerp(start.y, to.y, reach));
      if (t > 0.4) impact(ctx, to.x - 6, to.y - 4, 6 + phase(t, 0.4, 0.7) * 10);
      if (t > 0.65) impact(ctx, to.x + 8, to.y + 6, 4 + phase(t, 0.65, 1) * 12);
    },
  },
  // Marsh philtre: a vial arcs over, breaks and lets out poison bubbles.
  toxique: {
    duration: 0.8,
    draw(ctx, t, from, to) {
      const flight = phase(t, 0, 0.45);
      if (flight < 1) {
        const point = along(from, to, flight);
        stamp(ctx, 'vial', point.x, point.y - Math.sin(flight * Math.PI) * 24);
        return;
      }
      const bubbles = phase(t, 0.45, 1);
      if (bubbles < 0.2) impact(ctx, to.x, to.y, 6);
      for (let i = 0; i < 4; i += 1) {
        const rise = (bubbles * 1.4 + noise(i)) % 1;
        stamp(ctx, 'bubble', to.x - 15 + i * 10, to.y + 14 - rise * 30);
      }
    },
  },
  // Menhir: the ground cracks and a standing stone rises under the target.
  terre: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      const crack = phase(t, 0, 0.35);
      ctx.fillStyle = getColor(3);
      for (let i = 0; i < 3; i += 1) {
        const length = Math.round(crack * (14 + i * 4));
        for (const side of [-1, 1]) ctx.fillRect(Math.round(to.x + (side < 0 ? -length : 0)), to.y + 20 - i * 2 + (i % 2) * side, length, 2);
      }
      const rise = phase(t, 0.3, 0.8);
      if (rise > 0) stamp(ctx, 'menhir', to.x, to.y + 12 - rise * 8, rise);
      if (t > 0.8) for (let i = 0; i < 3; i += 1) stamp(ctx, 'chip', to.x - 12 + i * 12, to.y + 2 - phase(t, 0.8, 1) * 10);
    },
  },
  // Mistral: curved gusts cross the target, carrying a leaf.
  vent: {
    duration: 0.6,
    draw(ctx, t, from, to) {
      const direction = to.x >= from.x ? 1 : -1;
      ctx.fillStyle = getColor(2);
      for (let i = 0; i < 4; i += 1) {
        const progress = (t * 1.4 + i * 0.25) % 1;
        const x = to.x - direction * 30 + direction * progress * 60;
        const y = to.y - 12 + i * 8 + Math.sin(progress * Math.PI * 2) * 4;
        ctx.fillRect(Math.round(x) - 6, Math.round(y), 12, 2);
        ctx.fillRect(Math.round(x) + direction * 5, Math.round(y) - 2, 2, 2);
      }
      stamp(ctx, 'leaf', to.x - direction * 24 + direction * t * 48, to.y + Math.sin(t * 10) * 10);
    },
  },
  // Fairy ring: mushrooms come up around the target, then stars close in.
  arcane: {
    duration: 0.8,
    draw(ctx, t, from, to) {
      const count = 6;
      const shown = Math.floor(phase(t, 0, 0.5) * count);
      for (let i = 0; i < shown; i += 1) {
        const angle = (i / count) * Math.PI * 2 + Math.PI / 2;
        stamp(ctx, 'mushroom', to.x + Math.cos(angle) * 22, to.y + 8 + Math.sin(angle) * 10);
      }
      const close = phase(t, 0.5, 1);
      if (close <= 0) return;
      for (let i = 0; i < 4; i += 1) {
        const angle = close * Math.PI + (i * Math.PI) / 2;
        const radius = 22 * (1 - close) + 2;
        stamp(ctx, 'star', to.x + Math.cos(angle) * radius, to.y + Math.sin(angle) * radius * 0.7);
      }
    },
  },
  // Swarm: a cloud of insects zigzags to the target and buzzes around it.
  insecte: {
    duration: 0.6,
    draw(ctx, t, from, to) {
      for (let i = 0; i < 12; i += 1) {
        const local = staggered(t, i, 12, 0.4);
        const point = along(from, to, Math.min(1, local * 1.25));
        const buzz = local * 30 + i;
        const spread = 4 + 10 * noise(i);
        dot(ctx, point.x + Math.sin(buzz) * spread, point.y + Math.cos(buzz * 1.3) * spread, 2, i % 3 === 0 ? 2 : 3);
      }
    },
  },
  // Granite fall: blocks drop on the target and shatter.
  roche: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      for (let i = 0; i < 3; i += 1) {
        const local = staggered(t, i, 3);
        const x = to.x - 12 + i * 12;
        if (local < 0.75) {
          stamp(ctx, 'rock', x, to.y - 36 + (local / 0.75) * 36);
        } else {
          const burst = (local - 0.75) / 0.25;
          stamp(ctx, 'chip', x - 4 - burst * 6, to.y - burst * 6);
          stamp(ctx, 'chip', x + 4 + burst * 6, to.y - burst * 4);
        }
      }
    },
  },
  // Ankou's scythe: a shadow gathers, then the blade sweeps an arc through the target.
  ombre: {
    duration: 0.7,
    draw(ctx, t, from, to) {
      const gather = Math.sin(phase(t, 0, 0.5) * Math.PI);
      const radius = Math.round(gather * 18);
      if (radius >= 4) blockCircle(ctx, to.x, to.y, radius, 3);
      const sweep = phase(t, 0.35, 0.9);
      if (sweep <= 0 || sweep >= 1) return;
      // The blade is a crescent covering 0.9 rad behind its tip, thicker near the heel.
      const tip = Math.PI * (1.2 - sweep * 1.4);
      for (let step = 0; step <= 12; step += 1) {
        const share = step / 12;
        const angle = tip + share * 0.9;
        const thickness = Math.round(1 + share * 5);
        for (let k = 0; k < thickness; k += 1) {
          const radius = 21 - k;
          dot(ctx, to.x + Math.cos(angle) * radius, to.y + 8 - Math.sin(angle) * radius, 2, k === 0 ? 2 : 3);
        }
      }
      for (let step = 1; step <= 4; step += 1) {
        const angle = tip + 0.9 + step * 0.15;
        dot(ctx, to.x + Math.cos(angle) * 19, to.y + 8 - Math.sin(angle) * 19, 2, 1);
      }
    },
  },
  // Chapel bell: it swings above the target and its peals ring out.
  metal: {
    duration: 0.6,
    draw(ctx, t, from, to) {
      stamp(ctx, 'bell', to.x + Math.sin(t * Math.PI * 4) * 5, to.y - 22);
      for (let i = 0; i < 3; i += 1) {
        const wave = phase(t, i * 0.2, i * 0.2 + 0.5);
        if (wave > 0 && wave < 1) ring(ctx, to.x, to.y, 8 + wave * 22, wave < 0.6 ? 3 : 2);
      }
    },
  },
};

export const STAT_ANIMATIONS = {
  up: {
    duration: 0.6,
    draw(ctx, t, from, to) {
      for (let i = 0; i < 3; i += 1) stamp(ctx, 'arrowUp', to.x - 12 + i * 12, to.y + 16 - ((t + i * 0.3) % 1) * 32);
    },
  },
  down: {
    duration: 0.6,
    draw(ctx, t, from, to) {
      for (let i = 0; i < 3; i += 1) stamp(ctx, 'arrowDown', to.x - 12 + i * 12, to.y - 16 + ((t + i * 0.3) % 1) * 32);
    },
  },
};

/** Capture sparkle after a successful capture. */
export const CAPTURE_STARS = {
  duration: 0.6,
  draw(ctx, t, from, to) {
    for (let i = 0; i < 3; i += 1) stamp(ctx, 'star', to.x - 10 + i * 10, to.y - 8 - t * 12 + (i % 2) * 4);
  },
};
