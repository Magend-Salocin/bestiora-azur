// Region map of Brumeval (start menu CARTE, Cerf-Volant): France-shaped region, routes between
// places, the player's location blinking, visited towns filled. The cursor jumps from place to
// place with the arrows. With `canTravel`, A on a visited town resolves with its map id
// (fast travel); otherwise the screen resolves with null.
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../engine/constants.js';
import { LINE_COLUMNS, MARGIN, drawLabel, drawRule } from './components/chrome.js';
import { ALL_MAPS } from '../data/maps/index.js';
import { REGION_SIZE, nearestPlace, placeIndexOfMap, placeLinks, regionPlaces } from '../data/region.js';
import { drawText } from '../gfx/font.js';
import { getColor } from '../gfx/palette.js';
import { hooks } from '../overworld/hooks.js';
import { PromiseScene } from './menu-cursor.js';
import { drawRegionBackground, fillMarker, frameMarker } from './region-drawing.js';
import { wrapParagraph } from './text-layout.js';

// Caption strip under the full-bleed map: a dotted rule, then 3 lines at the margin.
const CAPTION_Y = REGION_SIZE.height + 4;
const CAPTION_LINE_HEIGHT = 10;
const CAPTION_LINES = 3;
const DIRECTIONS = ['up', 'down', 'left', 'right'];

export class RegionMapScreen extends PromiseScene {
  constructor(state, { canTravel = false } = {}) {
    super();
    this.state = state;
    this.canTravel = canTravel;
    this.places = regionPlaces(ALL_MAPS);
    this.links = placeLinks(this.places, ALL_MAPS);
    this.playerIndex = placeIndexOfMap(this.places, state.position.map, ALL_MAPS);
    this.index = Math.max(0, this.playerIndex);
    this.time = 0;
  }

  get place() {
    return this.places[this.index];
  }

  isVisited(place) {
    return Boolean(place.town) && this.state.visitedTowns.includes(place.town);
  }

  canTravelTo(place) {
    return this.canTravel && this.isVisited(place);
  }

  update(dt, input) {
    this.time += dt;
    const direction = DIRECTIONS.find((name) => input.repeat(name));
    if (direction) {
      const next = nearestPlace(this.places, this.index, direction);
      if (next !== this.index) hooks.playSfx('cursor');
      this.index = next;
    }
    if (input.justPressed('a') && this.canTravelTo(this.place)) this.done(this.place.town);
    else if (input.justPressed('b')) this.done(null);
  }

  render(ctx) {
    const blink = Math.floor(this.time * 3) % 2 === 0;
    drawRegionBackground(ctx, REGION_SIZE, this.links, this.places);
    this.places.forEach((place) => fillMarker(ctx, place, this.isVisited(place) ? 3 : 2));
    if (this.playerIndex >= 0 && blink) fillMarker(ctx, this.places[this.playerIndex], 0);
    frameMarker(ctx, this.place, 3);
    drawLabel(ctx, this.canTravel ? 'VOL' : 'CARTE', 0, 0);
    this.renderCaption(ctx);
  }

  renderCaption(ctx) {
    ctx.fillStyle = getColor(0);
    ctx.fillRect(0, REGION_SIZE.height, SCREEN_WIDTH, SCREEN_HEIGHT - REGION_SIZE.height);
    drawRule(ctx, MARGIN, REGION_SIZE.height + 1, SCREEN_WIDTH - 2 * MARGIN);
    const hint = this.captionHint(this.place);
    const lines = [...wrapParagraph(this.place.name, LINE_COLUMNS), ...wrapParagraph(this.place.region, LINE_COLUMNS), ...(hint ? [hint] : [])];
    lines.slice(0, CAPTION_LINES).forEach((line, row) => drawText(ctx, line, MARGIN, CAPTION_Y + row * CAPTION_LINE_HEIGHT, row === 0 ? 3 : 2));
  }

  captionHint(place) {
    if (!place.town) return null;
    if (!this.isVisited(place)) return 'Pas encore visitée';
    return this.canTravel ? 'Ⓐ s’y envoler' : null;
  }
}

/** Resolves with the map id of the town to fly to, or null. */
export function openRegionMap(manager, state, options) {
  return manager.push(new RegionMapScreen(state, options)).promise;
}
