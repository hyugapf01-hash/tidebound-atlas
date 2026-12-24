// Staged screenshot scenes behind ?shot=cover|boat|village|atlas. Each one puts the real
// courier, ledger, weather and clock into a moment of an actual delivery day, then freezes
// the frame so the render is exactly what a player would see standing there.
import { DAY_SECONDS } from './config.js';

const SCENES = {
  // On the bicycle east of Lantern Market, star lens aboard, gold route running to Mistral.
  cover(state) {
    state.ledger.index = 4;
    state.ledger.carrying = true;
    state.ledger.coins = 318;
    state.ledger.delivered = 4;
    state.player.x = 2740; state.player.y = 1046;
    state.player.mode = 'bike'; state.player.facing = -0.18; state.player.moving = true;
    state.player.walkCycle = 2.1;
    state.elapsed = DAY_SECONDS * 0.34;
    state.rain.x = 4700; state.rain.y = 2400;
    state.cam.x = 2040; state.cam.y = 690;
    state.toast = { text: 'Picked up a polished star lens.', until: Infinity };
  },
  // Sailing the channel home from Mistral with the tide chart, rain shower astern.
  boat(state) {
    state.ledger.index = 5;
    state.ledger.carrying = true;
    state.ledger.coins = 512;
    state.ledger.delivered = 5;
    state.player.x = 3560; state.player.y = 1560;
    state.player.mode = 'boat'; state.player.facing = 2.55; state.player.moving = true;
    state.elapsed = DAY_SECONDS * 0.58;
    state.rain.x = 3980; state.rain.y = 1180;
    state.cam.x = 2920; state.cam.y = 1180;
    for (let i = 0; i < 12; i += 1) {
      state.player.wake.push({ x: state.player.x + i * 34, y: state.player.y - i * 22, age: i * 0.16 });
    }
  },
  // On foot in Brinewood Village, taking local advice before collecting the samphire.
  village(state) {
    state.ledger.index = 6;
    state.ledger.carrying = false;
    state.ledger.coins = 604;
    state.ledger.delivered = 6;
    state.player.x = 3636; state.player.y = 2164;
    state.player.mode = 'foot'; state.player.facing = 0.5; state.player.moving = true;
    state.player.walkCycle = 1.4;
    state.elapsed = DAY_SECONDS * 0.7;
    state.rain.x = 900; state.rain.y = 3200;
    state.cam.x = 3060; state.cam.y = 1760;
    const fen = state.world.villagers.find((villager) => villager.name === 'Fen');
    if (fen) { fen.x = 3736; fen.y = 2156; }
    state.dialog = { name: 'Fen of Brinewood', line: 'Saltpan crabs race at dusk. Place no bets.', until: Infinity };
  },
  // The unfolded atlas mid-crossing: every island and landmark named, route in gold.
  atlas(state) {
    state.ledger.index = 4;
    state.ledger.carrying = true;
    state.ledger.coins = 318;
    state.ledger.delivered = 4;
    state.player.x = 3420; state.player.y = 980;
    state.player.mode = 'boat'; state.player.facing = -0.1;
    state.elapsed = DAY_SECONDS * 0.4;
    state.rain.x = 1500; state.rain.y = 900;
    state.cam.x = 2780; state.cam.y = 620;
    state.screen = 'atlas';
  },
};

/** Stage a named scene; returns true when the name matched (the frame then stays frozen). */
export function stageShot(name, state) {
  const scene = SCENES[name];
  if (!scene) return false;
  state.screen = 'play';
  scene(state);
  state.secondsLeft = DAY_SECONDS - state.elapsed;
  state.dayT = state.elapsed / DAY_SECONDS;
  state.time = 42;
  state.frozen = true;
  return true;
}
