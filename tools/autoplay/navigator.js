// Path planning across maps for the autoplay pilot. Same movement rules as OverworldScene:
// walking, ledges, ice and air currents, warps (with the step out of the door), map connections,
// ground items picked up on the way, and the field actions cut, surf, climb and push (strength)
// when the player can use them.
// Nodes are (map, x, y, surfing). Dijkstra, with a penalty on tiles holding an active trigger
// that is not the goal, so that the path avoids scripts it does not need.
import { getMapDefinition } from '../../src/data/maps/index.js';
import { evaluateTile, isWalkableLand } from '../../src/overworld/collision.js';
import { DIRECTIONS, EDGE_OF_DIRECTION, step } from '../../src/overworld/directions.js';
import { buildMap } from '../../src/overworld/map-loader.js';
import { toNeighborCoordinates } from '../../src/overworld/world.js';
import { hasFlag } from '../../src/state/game-state.js';

const TRIGGER_PENALTY = 40;
const ACTION_COST = 3;
const MAX_NODES = 400000;

export const nodeKey = (node) => `${node.map}|${node.x}|${node.y}|${node.surfing ? 1 : 0}`;

/** Small binary heap keyed on `cost`. */
class Heap {
  items = [];

  push(item) {
    const { items } = this;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent].cost <= items[i].cost) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }

  pop() {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && items[left].cost < items[smallest].cost) smallest = left;
        if (right < items.length && items[right].cost < items[smallest].cost) smallest = right;
        if (smallest === i) break;
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top;
  }

  get size() {
    return this.items.length;
  }
}

/**
 * `scene`: the running OverworldScene (its current map carries cut shrubs and moved actors).
 * `abilities`: { cut, surf, climb, strength } booleans.
 */
export function createNavigator(scene, tilesets) {
  const cache = new Map();

  function mapOf(id) {
    if (id === scene.map.id) return scene.map;
    if (!cache.has(id)) cache.set(id, buildMap(getMapDefinition(id), tilesets));
    return cache.get(id);
  }

  function isShown(definition) {
    return scene.isShown(definition);
  }

  /** Tiles blocked by actors and ground items. Current map: live positions; others: definitions. */
  function occupancy(map) {
    if (map.id === scene.map.id) return (x, y) => scene.isOccupied(x, y, scene.player);
    const blocked = new Set();
    for (const actor of [...(map.npcs ?? []), ...(map.trainers ?? [])]) if (isShown(actor)) blocked.add(`${actor.x},${actor.y}`);
    for (const item of map.items ?? []) if (!hasFlag(scene.state, item.flag)) blocked.add(`${item.x},${item.y}`);
    return (x, y) => blocked.has(`${x},${y}`);
  }

  function activeTrigger(map, x, y) {
    return (map.triggers ?? []).some((trigger, index) => {
      const inside = x >= trigger.x && x < trigger.x + (trigger.w ?? 1) && y >= trigger.y && y < trigger.y + (trigger.h ?? 1);
      const flag = trigger.flag ?? `trigger_${map.id}_${index}`;
      return inside && !(trigger.once && hasFlag(scene.state, flag));
    });
  }

  const warpAt = (map, x, y) => (map.warps ?? []).find((warp) => warp.x === x && warp.y === y);

  /** Where the player ends after arriving on (x, y) by a normal move (warps, ice, currents). */
  function settle(map, x, y, direction, surfing) {
    let current = { map, x, y, direction };
    for (let guard = 0; guard < 200; guard += 1) {
      const warp = warpAt(current.map, current.x, current.y);
      if (warp) {
        const target = mapOf(warp.to);
        let node = { map: target, x: warp.toX, y: warp.toY };
        const out = step(node.x, node.y, current.direction);
        if (target.inBounds(out.x, out.y) && evaluateTile(target, out.x, out.y, current.direction, { occupied: occupancy(target) }).type === 'walk') {
          node = { map: target, x: out.x, y: out.y };
        }
        return { ...node, surfing: Boolean(target.metatileAt(node.x, node.y)?.water) };
      }
      const tile = current.map.metatileAt(current.x, current.y);
      const slide = tile?.current ?? (tile?.slippery && !surfing ? current.direction : null);
      if (!slide) break;
      const next = step(current.x, current.y, slide);
      if (!current.map.inBounds(next.x, next.y)) break;
      const result = evaluateTile(current.map, next.x, next.y, slide, { surfing, occupied: occupancy(current.map) });
      if (result.type !== 'walk') break;
      current = { map: current.map, x: next.x, y: next.y, direction: slide };
    }
    return { map: current.map, x: current.x, y: current.y, surfing };
  }

  /** Ground item (not picked up yet) on (x, y): picking it up frees the tile. */
  function groundItemAt(map, x, y) {
    if (map.id === scene.map.id) return scene.objects.some((object) => object.x === x && object.y === y);
    return (map.items ?? []).some((item) => item.x === x && item.y === y && !hasFlag(scene.state, item.flag));
  }

  /** Moves from a node: [{ direction, action, to, cost }]. */
  function moves(node, abilities, isGoalTile) {
    const map = mapOf(node.map);
    const occupied = occupancy(map);
    const actorOnly = map.id === scene.map.id
      ? (x, y) => scene.actorAt(x, y) !== null
      : (x, y) => [...(map.npcs ?? []), ...(map.trainers ?? [])].some((actor) => isShown(actor) && actor.x === x && actor.y === y);
    const result = [];
    for (const direction of DIRECTIONS) {
      const target = step(node.x, node.y, direction);
      const options = { surfing: node.surfing, occupied };
      if (!map.inBounds(target.x, target.y)) {
        const neighborId = map.connections?.[EDGE_OF_DIRECTION[direction]];
        if (!neighborId) continue;
        const neighbor = mapOf(neighborId);
        const local = toNeighborCoordinates(map, neighbor, EDGE_OF_DIRECTION[direction], target.x, target.y);
        if (!neighbor.inBounds(local.x, local.y)) continue;
        const inside = evaluateTile(neighbor, local.x, local.y, direction, { surfing: node.surfing, occupied: occupancy(neighbor) });
        if (inside.type !== 'walk') continue;
        const end = settle(neighbor, local.x, local.y, direction, node.surfing && !inside.disembark);
        result.push({ direction, action: 'walk', to: end, cost: 1 });
        continue;
      }
      const evaluation = evaluateTile(map, target.x, target.y, direction, options);
      const tile = map.metatileAt(target.x, target.y);
      if (evaluation.type === 'walk' || evaluation.type === 'jump') {
        const landing = evaluation.type === 'jump' ? { x: evaluation.x, y: evaluation.y } : target;
        const surfing = node.surfing && !evaluation.disembark;
        const end = settle(map, landing.x, landing.y, direction, surfing);
        const penalty = activeTrigger(map, landing.x, landing.y) && !isGoalTile(map.id, landing.x, landing.y) ? TRIGGER_PENALTY : 0;
        result.push({ direction, action: 'walk', to: end, cost: 1 + penalty });
      } else if (evaluation.reason === 'water' && !node.surfing && abilities.surf && !occupied(target.x, target.y)) {
        result.push({ direction, action: 'surf', to: { map, x: target.x, y: target.y, surfing: true }, cost: ACTION_COST });
      } else if (tile?.cuttable && abilities.cut && !occupied(target.x, target.y)) {
        const end = settle(map, target.x, target.y, direction, node.surfing);
        result.push({ direction, action: 'cut', to: end, cost: ACTION_COST });
      } else if (evaluation.reason === 'actor' && groundItemAt(map, target.x, target.y) && !actorOnly(target.x, target.y)) {
        const free = evaluateTile(map, target.x, target.y, direction, { surfing: node.surfing });
        if (free.type === 'walk') result.push({ direction, action: 'pickup', to: settle(map, target.x, target.y, direction, node.surfing && !free.disembark), cost: ACTION_COST });
      } else if (tile?.pushable && abilities.strength && !occupied(target.x, target.y)) {
        // The boulder moves one tile further, then the player walks into its place.
        const behind = step(target.x, target.y, direction);
        const free = map.inBounds(behind.x, behind.y) && isWalkableLand(map, behind.x, behind.y)
          && !occupied(behind.x, behind.y) && !warpAt(map, behind.x, behind.y);
        if (free) result.push({ direction, action: 'push', to: settle(map, target.x, target.y, direction, false), cost: ACTION_COST });
      } else if (tile?.climbable && abilities.climb) {
        const landing = step(target.x, target.y, direction);
        if (map.inBounds(landing.x, landing.y) && isWalkableLand(map, landing.x, landing.y) && !occupied(landing.x, landing.y)) {
          result.push({ direction, action: 'climb', to: { map, x: landing.x, y: landing.y, surfing: false }, cost: ACTION_COST });
        }
      }
    }
    return result.map((move) => ({ ...move, to: { map: move.to.map.id, x: move.to.x, y: move.to.y, surfing: move.to.surfing } }));
  }

  /**
   * Cheapest path from `start` to a node for which `isGoal(node)` is true.
   * Returns [{ direction, action, to }] (empty when already there) or null.
   */
  function findPath(start, isGoal, abilities, { isGoalTile = () => false } = {}) {
    const startKey = nodeKey(start);
    const best = new Map([[startKey, 0]]);
    const previous = new Map();
    const heap = new Heap();
    heap.push({ cost: 0, node: start });
    let visited = 0;
    while (heap.size > 0 && visited < MAX_NODES) {
      const { cost, node } = heap.pop();
      const key = nodeKey(node);
      if (cost > best.get(key)) continue;
      visited += 1;
      if (isGoal(node)) {
        const path = [];
        let cursor = key;
        while (previous.has(cursor)) {
          const entry = previous.get(cursor);
          path.unshift(entry.move);
          cursor = entry.from;
        }
        return path;
      }
      for (const move of moves(node, abilities, isGoalTile)) {
        const nextKey = nodeKey(move.to);
        const nextCost = cost + move.cost;
        if (nextCost < (best.get(nextKey) ?? Infinity)) {
          best.set(nextKey, nextCost);
          previous.set(nextKey, { from: key, move });
          heap.push({ cost: nextCost, node: move.to });
        }
      }
    }
    return null;
  }

  /** Maps reachable from `start` (for reports). */
  function reachableMaps(start, abilities) {
    const seen = new Set([nodeKey(start)]);
    const maps = new Set([start.map]);
    const queue = [start];
    while (queue.length > 0 && seen.size < MAX_NODES) {
      const node = queue.shift();
      for (const move of moves(node, abilities, () => false)) {
        const key = nodeKey(move.to);
        if (seen.has(key)) continue;
        seen.add(key);
        maps.add(move.to.map);
        queue.push(move.to);
      }
    }
    return maps;
  }

  return { findPath, reachableMaps, mapOf, clearCache: () => cache.clear() };
}
