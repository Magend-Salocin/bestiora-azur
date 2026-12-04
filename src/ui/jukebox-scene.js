// Jukebox (Options, SON tab): every track of the game, with a turning record, a dancing bestiole,
// notes flying off the melody and a 4-channel equalizer, all driven by the notes being played.
// Up/down choose, left/right jump a page, A plays (A on the track playing stops it), B goes back
// and the music that played before opening comes back.
import { SCREEN_WIDTH } from '../engine/constants.js';
import { createRng } from '../engine/rng.js';
import { JUKEBOX_TRACKS } from '../data/jukebox.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText, measureText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { hooks } from '../overworld/hooks.js';
import { getGameState } from '../state/game-state.js';
import { PromiseScene, moveCursor, scrollOffset } from './menu-cursor.js';
import {
  LINE_COLUMNS, clearScreen, drawHelpBar, drawHighlight, drawPanel, drawTitleBar,
} from './components/chrome.js';

const LIST = { y: 86, height: 46, rows: 4, rowHeight: 10, firstRow: 92 };
const DISC = { x: 32, y: 38, radius: 22, label: 7 };
const DANCER = { x: 92, y: 20, size: 48, hop: 5 };
const EQUALIZER = { x: 70, bottom: 84, height: 20, barWidth: 5, gap: 2, barsPerChannel: 3 };
const CHANNELS = [1, 2, 3, 4];
/** The bestiole of the title screen, when the player has no team yet. */
const DEFAULT_DANCER = 'vouivre';

const NOTE = { life: 1.6, speedX: 18, speedY: -14, wobble: 2, max: 10 };
/** 5×7 pixel notes: one eighth note and two beamed ones. '#' = ink. */
const NOTE_SHAPES = [
  ['..##.', '..#.#', '..#..', '..#..', '###..', '###..', '.#...'],
  ['#####', '#...#', '#...#', '#...#', '#..##', '#.###', '#..#.'],
];

const LEVEL_FALL = 2.5; // per second
const PEAK_FALL = 0.8;

// Kept between openings: the jukebox reopens on the last chosen track.
let lastIndex = 0;

const clamp01 = (value) => Math.max(0, Math.min(1, value));

/** Loudness 0..1 of a channel note: its volume, fading along the note, 0 once it ended. */
export function noteLevel(note) {
  if (!note || note.age >= note.length) return 0;
  return clamp01((note.volume / 15) * (1 - 0.6 * (note.age / note.length)));
}

/**
 * Heights 0..1 of the bars of one channel. The middle bar follows the level, the side ones vary
 * with the pitch (or the noise) so that each note gives its own shape.
 */
export function channelBars(level, note, count = EQUALIZER.barsPerChannel) {
  const pitch = note?.midi ?? note?.noise ?? 0;
  return Array.from({ length: count }, (_, index) => {
    if (index === Math.floor(count / 2)) return level;
    return clamp01(level * (0.55 + 0.35 * Math.sin(pitch * 1.7 + index * 2.1)));
  });
}

/** Dance pose for a position in beats: one hop per beat, turning around every two beats. */
export function dancePose(beats) {
  const phase = beats - Math.floor(beats);
  return { hop: Math.round(Math.sin(phase * Math.PI) * DANCER.hop), flipX: Math.floor(beats / 2) % 2 === 1 };
}

/** Seconds to "M:SS". */
export function formatElapsed(seconds) {
  const total = Math.floor(Math.max(0, seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function fillCircle(ctx, cx, cy, radius) {
  for (let dy = -radius; dy <= radius; dy += 1) {
    const half = Math.floor(Math.sqrt(radius * radius - dy * dy));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

function strokeCircle(ctx, cx, cy, radius) {
  for (let step = 0; step < 64; step += 1) {
    const angle = (step / 64) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(angle) * radius), Math.round(cy + Math.sin(angle) * radius), 1, 1);
  }
}

function drawShape(ctx, shape, x, y) {
  shape.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      if (row[dx] === '#') ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  });
}

export class JukeboxScene extends PromiseScene {
  constructor() {
    super();
    this.index = lastIndex;
    this.offset = scrollOffset(0, this.index, LIST.rows);
    this.previousMusic = hooks.currentMusic();
    this.dancer = getGameState().party[0]?.species ?? DEFAULT_DANCER;
    this.rng = createRng(Date.now());
    this.activity = null;
    this.angle = 0;
    this.spin = 0; // radians per second, eases to 0 when the music stops
    this.levels = new Map(CHANNELS.map((channel) => [channel, 0]));
    this.bars = [];
    this.peaks = [];
    this.notes = [];
    this.lastMelodyStart = -1;
    this.time = 0;
  }

  get playingId() {
    return this.activity?.id ?? null;
  }

  update(dt, input) {
    this.time += dt;
    this.handleInput(input);
    this.activity = hooks.musicActivity();
    this.updateDisc(dt);
    this.updateEqualizer(dt);
    this.updateNotes(dt);
  }

  handleInput(input) {
    const page = (input.repeat('right') ? LIST.rows : 0) - (input.repeat('left') ? LIST.rows : 0);
    if (page) this.index = Math.max(0, Math.min(JUKEBOX_TRACKS.length - 1, this.index + page));
    else this.index = moveCursor(this.index, JUKEBOX_TRACKS.length, input);
    this.offset = scrollOffset(this.offset, this.index, LIST.rows);
    lastIndex = this.index;
    if (input.justPressed('a')) {
      const { id } = JUKEBOX_TRACKS[this.index];
      if (id === this.playingId) hooks.stopMusic();
      else hooks.playMusic(id);
    }
    if (input.justPressed('b')) {
      if (this.previousMusic) hooks.playMusic(this.previousMusic);
      else hooks.stopMusic();
      this.done(null);
    }
  }

  /** A quarter turn per beat while playing; the record slows down to a stop afterwards. */
  updateDisc(dt) {
    const target = this.activity ? (this.activity.tempo / 60) * (Math.PI / 2) : 0;
    this.spin = target > 0 ? target : Math.max(0, this.spin - dt * 3);
    this.angle = (this.angle + this.spin * dt) % (Math.PI * 2);
  }

  updateEqualizer(dt) {
    const notes = this.activity?.notes ?? [];
    const bars = [];
    for (const channel of CHANNELS) {
      const note = notes.find((entry) => entry.channel === channel);
      const level = Math.max(noteLevel(note), this.levels.get(channel) - dt * LEVEL_FALL);
      this.levels.set(channel, level);
      bars.push(...channelBars(level, note));
    }
    this.bars = bars;
    this.peaks = bars.map((height, index) => Math.max(height, (this.peaks[index] ?? 0) - dt * PEAK_FALL));
  }

  /** A new melody note (channel 1) sends, one time in two, a note flying from the record. */
  updateNotes(dt) {
    for (const note of this.notes) note.age += dt;
    this.notes = this.notes.filter((note) => note.age < NOTE.life);
    const melody = this.activity?.notes.find((entry) => entry.channel === 1 && entry.midi !== null);
    if (!melody) return;
    const start = this.activity.elapsed - melody.age;
    if (start <= this.lastMelodyStart + 0.01) return;
    this.lastMelodyStart = start;
    if (this.notes.length >= NOTE.max || !this.rng.chance(0.5)) return;
    this.notes.push({
      x: DISC.x + DISC.radius - 6 + this.rng.int(0, 6),
      y: Math.max(14, DISC.y - 8 - Math.round((melody.midi - 60) / 2)),
      shape: this.rng.int(0, NOTE_SHAPES.length - 1),
      phase: this.rng.next() * Math.PI * 2,
      age: 0,
    });
  }

  render(ctx) {
    clearScreen(ctx);
    this.renderHeader(ctx);
    this.renderDisc(ctx);
    this.renderDancer(ctx);
    this.renderEqualizer(ctx);
    this.renderNotes(ctx);
    this.renderList(ctx);
    drawHelpBar(ctx, ['Ⓐ jouer', 'Ⓑ retour']);
  }

  renderHeader(ctx) {
    const name = JUKEBOX_TRACKS.find((track) => track.id === this.playingId)?.name ?? 'JUKEBOX';
    drawTitleBar(ctx, name.slice(0, LINE_COLUMNS));
    const time = this.activity ? formatElapsed(this.activity.elapsed) : '-:--';
    drawText(ctx, time, DISC.x - Math.floor(measureText(time) / 2), 64, 2);
  }

  /** Pixel record: dark vinyl, two grooves, light label, and two reflections that turn. */
  renderDisc(ctx) {
    const { x, y, radius, label } = DISC;
    ctx.fillStyle = getColor(3);
    fillCircle(ctx, x, y, radius);
    ctx.fillStyle = getColor(2);
    for (const groove of [radius - 5, radius - 10]) strokeCircle(ctx, x, y, groove);
    ctx.fillStyle = getColor(1);
    for (const offset of [0, Math.PI]) {
      for (const spread of [-0.12, 0, 0.12]) {
        const angle = this.angle + offset + spread;
        for (let distance = label + 3; distance < radius - 1; distance += 1) {
          ctx.fillRect(Math.round(x + Math.cos(angle) * distance), Math.round(y + Math.sin(angle) * distance), 1, 1);
        }
      }
    }
    fillCircle(ctx, x, y, label);
    ctx.fillStyle = getColor(2);
    ctx.fillRect(Math.round(x + Math.cos(this.angle) * 4) - 1, Math.round(y + Math.sin(this.angle) * 4) - 1, 2, 2);
    ctx.fillStyle = getColor(0);
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  renderDancer(ctx) {
    const beats = this.activity ? this.activity.tick / this.activity.ticksPerBeat : 0;
    const { hop, flipX } = this.activity ? dancePose(beats) : { hop: 0, flipX: false };
    const ground = DANCER.y + DANCER.size;
    const shadow = 24 - hop * 2;
    ctx.fillStyle = getColor(1);
    ctx.fillRect(DANCER.x + Math.floor((DANCER.size - shadow) / 2), ground - 1, shadow, 2);
    drawSprite(ctx, 'creatures', `${this.dancer}/front`, DANCER.x, DANCER.y - hop, { flipX });
  }

  renderEqualizer(ctx) {
    const { x, bottom, height, barWidth, gap, barsPerChannel } = EQUALIZER;
    this.bars.forEach((value, index) => {
      const left = x + index * (barWidth + gap) + Math.floor(index / barsPerChannel) * gap;
      const barHeight = Math.max(1, Math.round(value * height));
      ctx.fillStyle = getColor(3);
      ctx.fillRect(left, bottom - barHeight, barWidth, barHeight);
      ctx.fillStyle = getColor(2);
      ctx.fillRect(left, bottom - Math.round(this.peaks[index] * height) - 2, barWidth, 1);
    });
  }

  renderNotes(ctx) {
    for (const note of this.notes) {
      const fade = note.age / NOTE.life;
      ctx.fillStyle = getColor(fade < 0.6 ? 3 : fade < 0.85 ? 2 : 1);
      const left = Math.round(note.x + note.age * NOTE.speedX);
      const top = Math.round(note.y + note.age * NOTE.speedY + Math.sin(note.phase + note.age * 6) * NOTE.wobble);
      drawShape(ctx, NOTE_SHAPES[note.shape], left, top);
    }
  }

  renderList(ctx) {
    drawPanel(ctx, 0, LIST.y, SCREEN_WIDTH, LIST.height);
    JUKEBOX_TRACKS.slice(this.offset, this.offset + LIST.rows).forEach((track, row) => {
      const index = this.offset + row;
      const y = LIST.firstRow + row * LIST.rowHeight;
      const playing = track.id === this.playingId;
      if (index === this.index) {
        drawHighlight(ctx, 4, y, 150, LIST.rowHeight);
        drawText(ctx, '▶', 8, y);
      } else if (playing) {
        // Small note bouncing next to the track being played.
        ctx.fillStyle = getColor(3);
        drawShape(ctx, NOTE_SHAPES[0], 9, y - (Math.floor(this.time * 4) % 2));
      }
      drawText(ctx, track.name, 16, y, playing ? 2 : undefined);
    });
  }
}

export function openJukebox(manager) {
  return manager.push(new JukeboxScene()).promise;
}
