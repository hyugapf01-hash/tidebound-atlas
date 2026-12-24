// The courier: walks, cycles and sails. Land vehicles refuse the sea, the boat refuses
// the shore, and E steps between them wherever the coast allows.
import { SPEEDS, WORLD, clamp, dist } from './config.js';
import { isLand, landmarkById } from './world.js';

export function newCourier() {
  const port = landmarkById('port');
  return {
    x: port.x - 40, y: port.y + 90, vx: 0, vy: 0, facing: -Math.PI / 2,
    mode: 'foot', walkCycle: 0, moving: false, wake: [],
  };
}

function passable(mode, x, y) {
  if (x < 60 || y < 60 || x > WORLD.width - 60 || y > WORLD.height - 60) return false;
  return mode === 'boat' ? !isLand(x, y) : isLand(x, y);
}

/**
 * Move the courier one step. `input` is {x, y} in -1..1 plus sprint; movement eases
 * toward the wanted velocity so the bike and boat carry a little weight.
 */
export function stepCourier(player, input, dt) {
  const base = SPEEDS[player.mode] * (input.sprint && player.mode !== 'boat' ? SPEEDS.sprintBonus : 1);
  const ease = player.mode === 'boat' ? 1.6 : player.mode === 'bike' ? 4.2 : 9;
  player.vx += (input.x * base - player.vx) * Math.min(1, ease * dt);
  player.vy += (input.y * base - player.vy) * Math.min(1, ease * dt);
  const nx = player.x + player.vx * dt;
  const ny = player.y + player.vy * dt;
  if (passable(player.mode, nx, player.y)) player.x = nx; else player.vx *= 0.25;
  if (passable(player.mode, player.x, ny)) player.y = ny; else player.vy *= 0.25;
  player.x = clamp(player.x, 60, WORLD.width - 60);
  player.y = clamp(player.y, 60, WORLD.height - 60);
  const speed = Math.hypot(player.vx, player.vy);
  player.moving = speed > 24;
  if (player.moving) {
    player.facing = Math.atan2(player.vy, player.vx);
    player.walkCycle += dt * speed * 0.055;
  }
  if (player.mode === 'boat' && player.moving) {
    player.wake.push({ x: player.x, y: player.y, age: 0 });
    if (player.wake.length > 46) player.wake.shift();
  }
  for (const ripple of player.wake) ripple.age += dt;
  player.wake = player.wake.filter((ripple) => ripple.age < 2.4);
  return speed;
}

/**
 * What E would do right now: mount a nearby bike or boat, or step off the current one.
 * Returns a label for the HUD prompt, or null when nothing is in reach.
 */
export function nearbyVehicle(player, world) {
  if (player.mode !== 'foot') return { action: 'dismount', label: player.mode === 'boat' ? 'Step ashore (E)' : 'Park the bicycle (E)' };
  for (const bike of world.bikes) {
    if (!bike.taken && dist(player.x, player.y, bike.x, bike.y) < 78) return { action: 'bike', label: 'Ride the bicycle (E)', bike };
  }
  for (const boat of world.boats) {
    if (!boat.taken && dist(player.x, player.y, boat.x, boat.y) < 150) return { action: 'boat', label: 'Board the sailboat (E)', boat };
  }
  return null;
}

/** Apply an E press: swap modes, parking the vehicle where it was left for later. */
export function useVehicle(player, world) {
  const near = nearbyVehicle(player, world);
  if (!near) return null;
  if (near.action === 'dismount') {
    if (player.mode === 'boat') {
      // Step ashore: nudge toward the nearest land within reach, else stay aboard.
      let landed = false;
      for (let ring = 30; ring <= 210 && !landed; ring += 30) {
        for (let step = 0; step < 16; step += 1) {
          const angle = (step / 16) * Math.PI * 2;
          const x = player.x + Math.cos(angle) * ring;
          const y = player.y + Math.sin(angle) * ring;
          if (isLand(x, y)) {
            world.boats.push({ x: player.x, y: player.y, angle: player.facing, taken: false });
            player.x = x; player.y = y; landed = true; break;
          }
        }
      }
      if (!landed) return 'blocked';
    } else {
      world.bikes.push({ x: player.x + 26, y: player.y + 18, taken: false });
    }
    player.mode = 'foot'; player.vx = 0; player.vy = 0;
    return 'foot';
  }
  if (near.action === 'bike') {
    near.bike.taken = true;
    player.mode = 'bike';
    return 'bike';
  }
  near.boat.taken = true;
  player.x = near.boat.x; player.y = near.boat.y;
  player.mode = 'boat'; player.vx = 0; player.vy = 0;
  return 'boat';
}
