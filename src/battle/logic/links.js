// Links of a creature instance (pure): random draw and attribution. Team resolution, modifiers
// and XP come in later lots (docs/design/LIENS.md).
import { LINKS, LINK_CONFIG } from '../../data/links.js';

/**
 * Draws LINK_CONFIG.linksPerCreature distinct enabled links, weighted by `weight`, without
 * replacement. Returns [{ id, level, xp }] in draw order. `catalog` is for tests.
 */
export function drawLinks(rng, catalog = LINKS) {
  const { linksPerCreature, startLevel } = LINK_CONFIG;
  const pool = catalog.filter((definition) => definition.enabled && definition.weight > 0);
  if (pool.length < linksPerCreature) {
    throw new Error(`Not enough eligible links: ${pool.length} < ${linksPerCreature}`);
  }
  const drawn = [];
  for (let count = 0; count < linksPerCreature; count += 1) {
    const picked = rng.weighted(pool);
    pool.splice(pool.indexOf(picked), 1);
    drawn.push({ id: picked.id, level: startLevel, xp: 0 });
  }
  return drawn;
}

/**
 * Gives links to a creature entering the player's possession, once: a creature that already has
 * links keeps them. Never called on opponents. Returns the creature.
 */
export function ensureLinks(creature, rng) {
  if (!creature.links) creature.links = drawLinks(rng);
  return creature;
}
