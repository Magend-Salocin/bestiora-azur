// Drawing of the region map shared by the CARTE screen and the Bestiaire zones page:
// sea, land outline, dotted routes between places, place markers (towns are bigger).
import { LAND_GRAIN, landRuns } from '../data/region.js';
import { getColor } from '../gfx/palette.js';

const LAND_RUNS = landRuns();
const ROUTE_DOT_SPACING = 2;

/** Square marker of a place: 5 px for a town, 3 px otherwise. */
export function placeMarker(place, ox = 0, oy = 0) {
  const half = place.town ? 2 : 1;
  return { x: ox + place.x - half, y: oy + place.y - half, size: 2 * half + 1 };
}

function drawDottedLine(ctx, from, to, ox, oy) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  for (let step = 0; step <= steps; step += ROUTE_DOT_SPACING) {
    const t = steps === 0 ? 0 : step / steps;
    ctx.fillRect(ox + Math.round(from.x + (to.x - from.x) * t), oy + Math.round(from.y + (to.y - from.y) * t), 1, 1);
  }
}

/** Sea, land and routes. `width` × `height` is the region area, drawn at (ox, oy). */
export function drawRegionBackground(ctx, { width, height }, links, places, ox = 0, oy = 0) {
  ctx.fillStyle = getColor(1);
  ctx.fillRect(ox, oy, width, height);
  ctx.fillStyle = getColor(0);
  for (const run of LAND_RUNS) ctx.fillRect(ox + run.x, oy + run.y, run.w, LAND_GRAIN);
  ctx.fillStyle = getColor(2);
  for (const [a, b] of links) drawDottedLine(ctx, places[a], places[b], ox, oy);
}

export function fillMarker(ctx, place, colorIndex, ox = 0, oy = 0, grow = 0) {
  const { x, y, size } = placeMarker(place, ox, oy);
  ctx.fillStyle = getColor(colorIndex);
  ctx.fillRect(x - grow, y - grow, size + 2 * grow, size + 2 * grow);
}

/** 1 px frame around a marker, `gap` px away from it. */
export function frameMarker(ctx, place, colorIndex, ox = 0, oy = 0, gap = 1) {
  const { x, y, size } = placeMarker(place, ox, oy);
  const left = x - gap - 1;
  const top = y - gap - 1;
  const side = size + 2 * gap + 2;
  ctx.fillStyle = getColor(colorIndex);
  ctx.fillRect(left, top, side, 1);
  ctx.fillRect(left, top + side - 1, side, 1);
  ctx.fillRect(left, top, 1, side);
  ctx.fillRect(left + side - 1, top, 1, side);
}
