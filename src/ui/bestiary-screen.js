// Bestiaire: numbered list (« ----- » if never seen, capsule icon if caught), seen/caught
// counters, entry page (sprite, category, size, weight, types, description if caught) and a
// zones page (region map with the zones where the species appears).
// Layout: docs/design/INTERFACE.md (title bar, highlighted rows, labelled panel, help bar).
import { CREATURES } from '../data/creatures.js';
import { ALL_MAPS } from '../data/maps/index.js';
import { REGION_SIZE, placeLinks, regionPlaces, zonesOfSpecies } from '../data/region.js';
import { drawSprite } from '../gfx/draw.js';
import { drawText } from '../gfx/font.js';
import { PromiseScene, moveCursor, scrollOffset } from './menu-cursor.js';
import { drawRegionBackground, fillMarker } from './region-drawing.js';
import { wrapParagraph } from './text-layout.js';
import {
  CONTENT_TOP, LINE_COLUMNS, MARGIN, ROW_HEIGHT, clearScreen, drawHelpBar, drawHighlight, drawPanel, drawScrollMarks,
  drawStatusLine, drawTitleBar, titleText,
} from './components/chrome.js';
import { ROW_BAND } from './components/scroll-list.js';
import { hooks } from '../overworld/hooks.js';

/** Six rows: the counters take the status line. */
const VISIBLE_ROWS = 6;
const DESCRIPTION_LINES = 3;
const REGION_ORIGIN = { x: 0, y: 16 };
const PLACES = regionPlaces(ALL_MAPS);
const LINKS = placeLinks(PLACES, ALL_MAPS);
const UNKNOWN_TEXT = 'Capture-la pour en savoir plus.';

export function bestiaryCounts(bestiary) {
  return { seen: Object.keys(bestiary.seen).length, caught: Object.keys(bestiary.caught).length };
}

const formatMeasure = (value, unit) => `${String(value).replace('.', ',')} ${unit}`;
const numberText = (species) => `No ${String(species.number).padStart(3, '0')}`;

export class BestiaryScreen extends PromiseScene {
  constructor(state) {
    super();
    this.state = state;
    this.index = 0;
    this.offset = 0;
    this.view = 'list';
    this.page = 0;
    this.time = 0;
  }

  get species() {
    return CREATURES[this.index];
  }

  isSeen(species) {
    return Boolean(this.state.bestiary.seen[species.id]);
  }

  isCaught(species) {
    return Boolean(this.state.bestiary.caught[species.id]);
  }

  update(dt, input) {
    this.time += dt;
    if (this.view === 'list') {
      const previous = this.index;
      this.index = moveCursor(this.index, CREATURES.length, input, { wrap: false });
      if (input.repeat('right')) this.index = Math.min(CREATURES.length - 1, this.index + VISIBLE_ROWS);
      if (input.repeat('left')) this.index = Math.max(0, this.index - VISIBLE_ROWS);
      this.offset = scrollOffset(this.offset, this.index, VISIBLE_ROWS);
      if (previous !== this.index) hooks.playSfx('cursor');
      if (input.justPressed('a') && this.isSeen(this.species)) {
        this.view = 'entry';
        this.page = 0;
        hooks.playSfx(`cry_${this.species.id}`);
      }
      else if (input.justPressed('b')) this.done(null);
      return;
    }
    if (input.repeat('left') || input.repeat('right')) this.view = this.view === 'entry' ? 'zones' : 'entry';
    if (input.justPressed('a') && this.view === 'entry') this.page = (this.page + 1) % this.descriptionPages().length;
    if (input.justPressed('b')) this.view = 'list';
  }

  render(ctx) {
    clearScreen(ctx);
    if (this.view === 'list') this.renderList(ctx);
    else if (this.view === 'entry') this.renderEntry(ctx);
    else this.renderZones(ctx);
  }

  renderList(ctx) {
    const { seen, caught } = bestiaryCounts(this.state.bestiary);
    drawTitleBar(ctx, 'BESTIAIRE', `${caught}/${CREATURES.length}`);
    CREATURES.slice(this.offset, this.offset + VISIBLE_ROWS).forEach((species, row) => {
      const index = this.offset + row;
      const y = CONTENT_TOP + row * ROW_HEIGHT;
      if (index === this.index) drawHighlight(ctx, ROW_BAND.x, y, ROW_BAND.width);
      drawText(ctx, String(species.number).padStart(3, '0'), MARGIN, y);
      if (this.isCaught(species)) drawSprite(ctx, 'ui', 'capsule/full', 40, y);
      drawText(ctx, this.isSeen(species) ? species.name : '-----', 56, y, this.isSeen(species) ? 3 : 2);
    });
    drawScrollMarks(ctx, {
      up: this.offset > 0,
      down: this.offset + VISIBLE_ROWS < CREATURES.length,
      top: CONTENT_TOP,
      bottom: CONTENT_TOP + (VISIBLE_ROWS - 1) * ROW_HEIGHT,
    });
    drawStatusLine(ctx, `Vus ${seen}   Pris ${caught}`, 2);
    drawHelpBar(ctx, ['Ⓐ fiche', 'Ⓑ retour']);
  }

  /** Description split in pages of 3 lines; A turns the page. */
  descriptionPages() {
    const species = this.species;
    const text = this.isCaught(species) ? species.description : UNKNOWN_TEXT;
    const lines = wrapParagraph(text, LINE_COLUMNS);
    const pages = [];
    for (let start = 0; start < lines.length; start += DESCRIPTION_LINES) pages.push(lines.slice(start, start + DESCRIPTION_LINES));
    return pages;
  }

  renderEntry(ctx) {
    const species = this.species;
    drawTitleBar(ctx, titleText(species.name), numberText(species));
    drawSprite(ctx, 'creatures', `${species.id}/front`, MARGIN, 18);
    drawText(ctx, species.category.replace(/^Bestiole /, ''), 64, 22);
    species.types.forEach((type, index) => drawSprite(ctx, 'ui', `type/${type}`, 64 + index * 24, 36));
    drawText(ctx, `T ${formatMeasure(species.height, 'm')}`, 64, 48);
    drawText(ctx, `P ${formatMeasure(species.weight, 'kg')}`, 64, 58);
    drawPanel(ctx, 0, 70, 160, 60, { label: 'NOTES' });
    const pages = this.descriptionPages();
    pages[this.page % pages.length].forEach((line, index) => drawText(ctx, line, MARGIN, 84 + index * 14));
    drawHelpBar(ctx, pages.length > 1 ? ['Ⓐ suite', '◀▶ zones'] : ['◀▶ zones', 'Ⓑ retour']);
  }

  renderZones(ctx) {
    const { x: ox, y: oy } = REGION_ORIGIN;
    drawTitleBar(ctx, titleText(this.species.name), 'ZONES');
    drawRegionBackground(ctx, REGION_SIZE, LINKS, PLACES, ox, oy);
    for (const place of PLACES) fillMarker(ctx, place, 2, ox, oy);
    const names = new Set(zonesOfSpecies(this.species.id, ALL_MAPS).map((zone) => zone.name));
    const places = PLACES.filter((place) => names.has(place.name));
    if (Math.floor(this.time * 3) % 2 === 0) for (const place of places) fillMarker(ctx, place, 3, ox, oy, 1);
    const caption = places.length === 0 ? 'Zone inconnue.' : places[0].name;
    drawHelpBar(ctx, [caption.length <= LINE_COLUMNS ? caption : `${places.length} zones`]);
  }
}

export function openBestiary(manager, state) {
  return manager.push(new BestiaryScreen(state)).promise;
}
