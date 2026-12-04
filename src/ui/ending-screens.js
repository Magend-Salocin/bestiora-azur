// End of the game: Hall of Fame (records and shows the party), end credits (scrolling names over
// the places visited) and the Bestiary diploma. Opened by `open_menu` (see menu-hooks.js).
import { METATILE, SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { CREATURES_BY_ID } from '../data/creatures.js';
import { getMapDefinition } from '../data/maps/index.js';
import { CREDITS, CREDITS_AUTHOR } from '../data/texts/credits.js';
import { getAtlas } from '../gfx/atlas.js';
import { drawSprite } from '../gfx/draw.js';
import { GLYPH_LEVEL, drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { localDate } from '../overworld/script-runner.js';
import { buildMap } from '../overworld/map-loader.js';
import { createWorld } from '../overworld/world.js';
import { drawTiles } from '../overworld/world-renderer.js';
import { recordHallOfFame } from '../state/game-state.js';
import { PromiseScene } from './menu-cursor.js';
import { applyVariables, wrapParagraph } from './text-layout.js';
import {
  MARGIN, ROW_HEIGHT, clearScreen, drawCentered, drawHelpBar, drawPanel, drawRule, drawStatusLine, drawTitleBar, titleText,
} from './components/chrome.js';

const CREATURE_SIZE = 48;
const CREDITS_SPEED = 12; // pixels per second, x4 while A is held
const CREDITS_LINE_HEIGHT = 12;
const CREDITS_BAND = { y: 96, height: 48 };
const PLACE_DURATION = 6; // seconds per place in the background
export const FALLBACK_PLACES = ['hameau_de_lys', 'bourg_sablon', 'port_ondine', 'cendrelune', 'ombrecourt', 'givremont', 'citadelle_azur'];

const formatDate = (iso) => iso.split('-').reverse().join('/');

/** Hall of Fame: one page per creature of the party, then the whole team. */
export class HallOfFameScreen extends PromiseScene {
  constructor(state, entry) {
    super();
    this.state = state;
    this.entry = entry;
    this.page = 0;
  }

  get pageCount() {
    return this.entry.team.length + 1;
  }

  update(dt, input) {
    if (!input.justPressed('a') && !input.justPressed('b')) return;
    this.page += 1;
    if (this.page >= this.pageCount) this.done(this.entry);
  }

  render(ctx) {
    clearScreen(ctx);
    drawTitleBar(ctx, titleText('Salle d’honneur'));
    if (this.page < this.entry.team.length) this.renderMember(ctx, this.entry.team[this.page]);
    else this.renderTeam(ctx);
    drawHelpBar(ctx, [`${this.page + 1}/${this.pageCount}`, 'Ⓐ suite']);
  }

  renderMember(ctx, member) {
    drawSprite(ctx, 'creatures', `${member.species}/front`, (SCREEN_WIDTH - CREATURE_SIZE) / 2, 24);
    drawPanel(ctx, 24, 80, SCREEN_WIDTH - 48, 40);
    drawCentered(ctx, titleText(member.name ?? CREATURES_BY_ID[member.species]?.name ?? member.species), 90);
    drawCentered(ctx, `${GLYPH_LEVEL}${member.level}`, 104, 2);
  }

  renderTeam(ctx) {
    this.entry.team.forEach((member, index) => {
      const name = member.name ?? CREATURES_BY_ID[member.species]?.name ?? member.species;
      const y = 22 + index * ROW_HEIGHT;
      drawText(ctx, name, MARGIN, y);
      const level = `${GLYPH_LEVEL}${member.level}`;
      drawText(ctx, level, SCREEN_WIDTH - MARGIN - Array.from(level).length * 8, y);
    });
    drawStatusLine(ctx, `${this.state.player.name}  ${formatDate(this.entry.date)}`, 2);
  }
}

/** Credits text with names and blank lines, ready to scroll. */
export function creditLines(state) {
  const context = { CREDITS_AUTHOR, PLAYER: state.player.name, RIVAL: state.rival.name };
  return CREDITS.flatMap((line) => (line === '' ? [''] : wrapParagraph(applyVariables(line, context), 18)));
}

/** Places shown behind the credits: the towns visited, in the order of the journey. */
export function creditPlaces(state) {
  const visited = (state.visitedTowns ?? []).filter((id) => getMapDefinition(id));
  return visited.length > 0 ? visited : FALLBACK_PLACES.filter((id) => getMapDefinition(id));
}

/** Credits: names scroll in the bottom band while the visited places pan slowly above. */
export class CreditsScene extends PromiseScene {
  constructor(state) {
    super();
    this.lines = creditLines(state);
    this.places = creditPlaces(state);
    this.tilesets = getAtlas('tiles').meta.tilesets;
    this.scroll = 0;
    this.time = 0;
    this.worlds = new Map();
  }

  get totalHeight() {
    return this.lines.length * CREDITS_LINE_HEIGHT + CREDITS_BAND.height;
  }

  update(dt, input) {
    this.time += dt;
    this.scroll += CREDITS_SPEED * dt * (input.isDown('a') ? 4 : 1);
    if (this.scroll >= this.totalHeight) this.done(true);
  }

  world(id) {
    if (!this.worlds.has(id)) this.worlds.set(id, createWorld((mapId) => buildMap(getMapDefinition(mapId), this.tilesets), id));
    return this.worlds.get(id);
  }

  render(ctx) {
    clearScreen(ctx);
    this.renderPlace(ctx);
    this.renderNames(ctx);
  }

  renderPlace(ctx) {
    const index = Math.floor(this.time / PLACE_DURATION) % this.places.length;
    const progress = (this.time % PLACE_DURATION) / PLACE_DURATION;
    const world = this.world(this.places[index]);
    const { map } = world;
    const maxX = Math.max(0, map.width * METATILE - SCREEN_WIDTH);
    const camera = {
      x: Math.round(maxX * progress),
      y: Math.max(0, Math.round((map.height * METATILE - CREDITS_BAND.y) / 2)),
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, SCREEN_WIDTH, CREDITS_BAND.y);
    ctx.clip();
    drawTiles(ctx, world, camera, Math.floor(this.time * 2));
    ctx.restore();
    // Place name on a dark band, like a title bar, between the place and the names.
    ctx.fillStyle = getColor(3);
    ctx.fillRect(0, CREDITS_BAND.y - 8, SCREEN_WIDTH, 14);
    ctx.fillStyle = getColor(2);
    ctx.fillRect(0, CREDITS_BAND.y + 6, SCREEN_WIDTH, 1);
    drawCentered(ctx, titleText(map.name), CREDITS_BAND.y - 5, 0);
  }

  renderNames(ctx) {
    const top = CREDITS_BAND.y + 8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, SCREEN_WIDTH, SCREEN_HEIGHT - top);
    ctx.clip();
    this.lines.forEach((line, index) => {
      const y = Math.round(SCREEN_HEIGHT + index * CREDITS_LINE_HEIGHT - this.scroll);
      if (line && y > top - 8 && y < SCREEN_HEIGHT) drawCentered(ctx, line, y);
    });
    ctx.restore();
  }
}

/** Bestiary diploma, shown by Professor Morvan once the 150 species are caught. */
export class DiplomaScreen extends PromiseScene {
  constructor(state, date) {
    super();
    this.state = state;
    this.date = date;
  }

  update(dt, input) {
    if (input.justPressed('a') || input.justPressed('b')) this.done(true);
  }

  render(ctx) {
    clearScreen(ctx);
    drawPanel(ctx, 4, 4, SCREEN_WIDTH - 8, SCREEN_HEIGHT - 8);
    drawRule(ctx, 12, 12, SCREEN_WIDTH - 24);
    drawRule(ctx, 12, SCREEN_HEIGHT - 14, SCREEN_WIDTH - 24);
    drawCentered(ctx, 'DIPLÔME', 22);
    drawCentered(ctx, 'du Bestiaire', 34, 2);
    drawCentered(ctx, 'décerné à', 52, 2);
    drawCentered(ctx, titleText(this.state.player.name), 64);
    drawCentered(ctx, '150 bestioles', 82);
    drawCentered(ctx, 'capturées.', 94);
    drawCentered(ctx, 'Pr Morvan', 110, 2);
    drawCentered(ctx, formatDate(this.date), 120, 2);
    drawSprite(ctx, 'ui', 'capsule/full', 16, 20);
    drawSprite(ctx, 'ui', 'capsule/full', SCREEN_WIDTH - 24, 20);
  }
}

export function openHallOfFame(manager, state, date = localDate(new Date())) {
  const entry = recordHallOfFame(state, date);
  return manager.push(new HallOfFameScreen(state, entry)).promise;
}

export const openCredits = (manager, state) => manager.push(new CreditsScene(state)).promise;

export const openDiploma = (manager, state, date = localDate(new Date())) => manager.push(new DiplomaScreen(state, date)).promise;
