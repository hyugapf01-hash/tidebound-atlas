// The Sable Isles: five wobbled islands, named landmarks, roads, villages, docks and villagers.
// Everything is placed from a fixed seed, so the atlas the player unfolds matches the world.
import { WORLD, makeRandom, dist } from './config.js';

export const ISLANDS = [
  { name: 'Sable Isle', x: 1120, y: 2050, r: 800, squash: 0.82, seed: 11, tint: '#79b657' },
  { name: 'Lantern Isle', x: 2650, y: 1150, r: 680, squash: 0.86, seed: 23, tint: '#84bc5e' },
  { name: 'Brinewood Isle', x: 4000, y: 2280, r: 820, squash: 0.8, seed: 37, tint: '#6cab52' },
  { name: 'Gullspire Rock', x: 2050, y: 3050, r: 430, squash: 0.9, seed: 41, tint: '#93bd68' },
  { name: 'Mistral Isle', x: 4300, y: 820, r: 580, squash: 0.84, seed: 53, tint: '#7fb45f' },
  { name: 'Copperwind Isle', x: 760, y: 760, r: 500, squash: 0.88, seed: 67, tint: '#8ab964' },
];

/** Coastline radius of an island in one direction — a few sine wobbles over the base circle. */
export function coastRadius(island, angle) {
  const s = island.seed;
  return island.r * (1
    + 0.13 * Math.sin(angle * 3 + s)
    + 0.09 * Math.sin(angle * 5 + s * 1.7)
    + 0.05 * Math.sin(angle * 9 + s * 2.9));
}

/** True when a world point stands on dry land (inside any island's wobbled coast). */
export function isLand(x, y) {
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dy = (y - island.y) / island.squash;
    if (Math.hypot(dx, dy) < coastRadius(island, Math.atan2(dy, dx))) return true;
  }
  return false;
}

/** How far inside the coast a point sits: >0 inland, <0 out at sea. Used for sand and shallows. */
export function shoreDepth(x, y) {
  let best = -Infinity;
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dy = (y - island.y) / island.squash;
    best = Math.max(best, coastRadius(island, Math.atan2(dy, dx)) - Math.hypot(dx, dy));
  }
  return best;
}

export const LANDMARKS = [
  { id: 'port', name: 'Port Sable', kind: 'port', x: 1500, y: 2380, island: 0 },
  { id: 'market', name: 'Lantern Market', kind: 'market', x: 2450, y: 1280, island: 1 },
  { id: 'lighthouse', name: 'Gullspire Lighthouse', kind: 'lighthouse', x: 2050, y: 2960, island: 3 },
  { id: 'brinewood', name: 'Brinewood Village', kind: 'village', x: 3750, y: 2050, island: 2 },
  { id: 'mill', name: 'Copperwind Mill', kind: 'mill', x: 780, y: 700, island: 5 },
  { id: 'observatory', name: 'Mistral Observatory', kind: 'observatory', x: 4250, y: 760, island: 4 },
  { id: 'chapel', name: 'Ember Chapel', kind: 'chapel', x: 1080, y: 1680, island: 0 },
  { id: 'docks', name: 'Saltpan Docks', kind: 'docks', x: 4350, y: 2620, island: 2 },
  { id: 'teahouse', name: 'Driftwood Teahouse', kind: 'teahouse', x: 2900, y: 980, island: 1 },
];

export function landmarkById(id) { return LANDMARKS.find((place) => place.id === id); }

/** Docks sit on the shore near ports so a courier can step between boat and land. */
export const DOCKS = [
  { x: 1627, y: 2630 }, { x: 2350, y: 1563 }, { x: 4434, y: 2856 },
  { x: 2020, y: 2732 }, { x: 4133, y: 409 }, { x: 688, y: 383 },
];

/** Dirt roads joining the landmarks that share an island, drawn as gentle curves. */
export const ROADS = [
  ['port', 'chapel'], ['market', 'teahouse'], ['brinewood', 'docks'],
];

const VILLAGER_LINES = [
  'Mind the gulls — they audit every parcel.',
  'The mill turns fastest when the tide is leaving.',
  'Sail east at dawn and Mistral smells of rain.',
  'Lantern Market pays extra for unshaken jam.',
  'I once delivered soup to the lighthouse. Once.',
  'Bicycles hate sand. Boats hate fences. Choose well.',
  'The observatory swears the stars move. I believe them.',
  'Saltpan crabs race at dusk. Place no bets.',
];

function scatterOnLand(random, count, minDepth, avoid) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 60) {
    guard += 1;
    const x = 120 + random() * (WORLD.width - 240);
    const y = 120 + random() * (WORLD.height - 240);
    if (shoreDepth(x, y) < minDepth) continue;
    if (avoid.some((spot) => dist(x, y, spot.x, spot.y) < spot.r)) continue;
    points.push({ x, y, s: 0.75 + random() * 0.7, hue: random() });
  }
  return points;
}

/** Build the whole static world once: trees, houses, rocks, flowers, villagers, parked bikes. */
export function buildWorld() {
  const random = makeRandom(20261224);
  const clearings = LANDMARKS.map((place) => ({ x: place.x, y: place.y, r: 190 }));
  const trees = scatterOnLand(random, 620, 70, clearings);
  const pines = scatterOnLand(random, 260, 150, clearings);
  const rocks = scatterOnLand(random, 130, -40, []);
  const flowers = scatterOnLand(random, 420, 45, clearings);
  const houses = [];
  for (const place of LANDMARKS) {
    const count = place.kind === 'village' || place.kind === 'port' ? 9 : place.kind === 'market' ? 6 : 3;
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 90 + random() * 150;
      const x = place.x + Math.cos(angle) * radius;
      const y = place.y + Math.sin(angle) * radius * 0.8;
      if (isLand(x, y)) houses.push({ x, y, w: 52 + random() * 30, h: 40 + random() * 22, roof: Math.floor(random() * 3), flip: random() > 0.5 });
    }
  }
  const villagers = LANDMARKS.map((place, i) => ({
    name: ['Maren', 'Tobias', 'Ilsa', 'Fen', 'Odette', 'Caspar', 'Wren', 'Bram', 'Suki'][i],
    home: place.id, x: place.x + 60, y: place.y + 70, tx: place.x + 60, ty: place.y + 70,
    wait: random() * 3, line: VILLAGER_LINES[i % VILLAGER_LINES.length], coat: ['#c2503e', '#2e7f86', '#7a4a72', '#d98a2b'][i % 4],
  }));
  const bikes = LANDMARKS.map((place) => ({ x: place.x + 86, y: place.y + 46, taken: false }));
  const boats = DOCKS.map((dock, i) => ({ x: dock.x, y: dock.y, angle: i * 1.1, taken: false }));
  return { trees, pines, rocks, flowers, houses, villagers, bikes, boats };
}

/** Villagers amble around their landmark and pause; returns nothing, mutates in place. */
export function stepVillagers(world, dt, time) {
  for (const villager of world.villagers) {
    const home = landmarkById(villager.home);
    if (villager.wait > 0) { villager.wait -= dt; continue; }
    const d = dist(villager.x, villager.y, villager.tx, villager.ty);
    if (d < 8) {
      villager.wait = 1.5 + ((Math.sin(time * 0.7 + villager.x) + 1) * 1.4);
      villager.tx = home.x + Math.sin(time * 0.31 + villager.y) * 150;
      villager.ty = home.y + Math.cos(time * 0.27 + villager.x) * 105;
      if (!isLand(villager.tx, villager.ty)) { villager.tx = home.x + 40; villager.ty = home.y + 50; }
    } else {
      villager.x += ((villager.tx - villager.x) / d) * 42 * dt;
      villager.y += ((villager.ty - villager.y) / d) * 42 * dt;
    }
  }
}
