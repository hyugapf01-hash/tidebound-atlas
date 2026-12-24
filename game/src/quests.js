// The day's delivery ledger: eight parcels chained landmark to landmark across the isles.
// Each leg suggests a way to travel, pays coins, and pays more the faster it is carried.
import { landmarkById } from './world.js';
import { dist } from './config.js';

export const PARCELS = [
  { from: 'port', to: 'chapel', item: 'a crate of chapel candles', hint: 'Ride the coast road north-west.', pay: 40 },
  { from: 'chapel', to: 'mill', item: 'a sack of copperwind flour', hint: 'Sail north-west to Copperwind Isle.', pay: 65 },
  { from: 'mill', to: 'market', item: 'a jar of unshaken jam', hint: 'Cross the channel east to Lantern Market.', pay: 80 },
  { from: 'market', to: 'teahouse', item: 'a bundle of lantern wicks', hint: 'A short hop north-east. Mind the stalls.', pay: 45 },
  { from: 'teahouse', to: 'observatory', item: 'a polished star lens', hint: 'Sail far east to Mistral Isle.', pay: 95 },
  { from: 'observatory', to: 'brinewood', item: 'a chart of tomorrow\'s tides', hint: 'Drop south-west to Brinewood Village.', pay: 85 },
  { from: 'brinewood', to: 'docks', item: 'a barrel of pickled samphire', hint: 'Follow the road south-east to Saltpan.', pay: 50 },
  { from: 'docks', to: 'lighthouse', item: 'the Gullspire lamp oil', hint: 'Last run: sail west before the light is lit.', pay: 110 },
];

/** Fresh quest state: carrying nothing, first parcel waiting at Port Sable. */
export function newLedger() {
  return { index: 0, carrying: false, coins: 0, delivered: 0, legStartedAt: 0, lastPayout: 0, message: '' };
}

/** Where the courier must go next, and whether it is a pickup or a drop-off. */
export function currentTarget(ledger) {
  if (ledger.index >= PARCELS.length) return null;
  const parcel = PARCELS[ledger.index];
  const place = landmarkById(ledger.carrying ? parcel.to : parcel.from);
  return { parcel, place, kind: ledger.carrying ? 'deliver' : 'pickup' };
}

/** One-line task text for the HUD, e.g. "Deliver the star lens to Mistral Observatory". */
export function taskText(ledger) {
  const target = currentTarget(ledger);
  if (!target) return 'All eight parcels delivered. The isles owe you supper.';
  return target.kind === 'pickup'
    ? `Collect ${target.parcel.item} at ${target.place.name}`
    : `Deliver ${target.parcel.item} to ${target.place.name}`;
}

/**
 * Try to hand over / collect at the current target. Returns 'picked', 'delivered',
 * 'finished' or null when the courier is not close enough yet.
 */
export function tryHandover(ledger, player, elapsed) {
  const target = currentTarget(ledger);
  if (!target) return null;
  if (dist(player.x, player.y, target.place.x, target.place.y) > 120) return null;
  if (!ledger.carrying) {
    ledger.carrying = true;
    ledger.legStartedAt = elapsed;
    ledger.message = `Picked up ${target.parcel.item}. ${target.parcel.hint}`;
    return 'picked';
  }
  const legSeconds = Math.max(1, elapsed - ledger.legStartedAt);
  const speedBonus = Math.max(0, Math.round(60 - legSeconds * 0.45));
  ledger.lastPayout = target.parcel.pay + speedBonus;
  ledger.coins += ledger.lastPayout;
  ledger.delivered += 1;
  ledger.carrying = false;
  ledger.index += 1;
  ledger.message = `Delivered to ${target.place.name}: +${ledger.lastPayout} coins.`;
  return ledger.index >= PARCELS.length ? 'finished' : 'delivered';
}

/** Stars for the end screen from coins and time left when the last parcel lands. */
export function starRating(ledger, secondsLeft) {
  const score = ledger.coins + Math.max(0, secondsLeft) * 2;
  if (score >= 1050) return 3;
  if (score >= 780) return 2;
  return 1;
}
