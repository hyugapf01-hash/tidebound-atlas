// Tidebound Atlas — game loop and state. One delivery day across the Sable Isles:
// eight parcels, three ways to travel, a travelling rain shower and a setting sun.
import { VIEW, WORLD, DAY_SECONDS, clamp, dist } from './config.js';
import { buildWorld, stepVillagers } from './world.js';
import { newLedger, tryHandover } from './quests.js';
import { newCourier, stepCourier, nearbyVehicle, useVehicle } from './player.js';
import { drawWorld } from './render.js';
import { drawHud, drawAtlas, drawTitle, drawEnd, drawPaused } from './hud.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import * as sound from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = createInput(canvas);

function freshState() {
  return {
    world: buildWorld(),
    player: newCourier(),
    ledger: newLedger(),
    cam: { x: 760, y: 1780 },
    screen: 'title',
    time: 0,
    elapsed: 0,
    secondsLeft: DAY_SECONDS,
    dayT: 0.02,
    rain: { x: 3300, y: 700 },
    prompt: null,
    dialog: null,
    toast: null,
    dialogCooldown: 0,
    gullTimer: 7,
    stepTimer: 0,
    frozen: false,
  };
}

let state = freshState();
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageShot(shotName, state);

let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewOffsetX = (canvas.width - VIEW.width * viewScale) / 2;
  viewOffsetY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function announce(text) { statusLine.textContent = text; }

function startDay() {
  const keepFrozen = state.frozen;
  state = freshState();
  state.frozen = keepFrozen;
  state.screen = 'play';
  state.toast = { text: 'Dawn at Port Sable. First parcel waits by the hall.', until: 5 };
  announce('A new delivery day begins at Port Sable.');
}

function update(dt) {
  state.time += dt;
  if (state.screen === 'title') {
    // Slow drift over Port Sable behind the title panel.
    state.cam.x = 760 + Math.sin(state.time * 0.07) * 130;
    state.cam.y = 1780 + Math.cos(state.time * 0.05) * 90;
    stepVillagers(state.world, dt, state.time);
    if (input.pressedConfirm()) { sound.unlockAudio(); startDay(); }
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (input.pressedRestart() || input.pressedConfirm()) startDay();
    return;
  }
  if (input.pressedMute()) { sound.setMuted(!sound.isMuted()); }
  if (state.screen === 'paused') {
    if (input.pressedPause() || input.pressedConfirm()) state.screen = 'play';
    return;
  }
  if (input.pressedPause()) { state.screen = 'paused'; return; }
  if (input.pressedMap()) {
    state.screen = state.screen === 'atlas' ? 'play' : 'atlas';
    return;
  }
  if (state.screen === 'atlas') return;

  state.elapsed += dt;
  state.secondsLeft = DAY_SECONDS - state.elapsed;
  state.dayT = clamp(state.elapsed / DAY_SECONDS, 0, 1);
  if (state.secondsLeft <= 0) {
    state.screen = 'lose';
    sound.playLose();
    announce('The sun has set with parcels undelivered.');
    return;
  }

  const centreX = viewOffsetX + (VIEW.width / 2) * viewScale;
  const centreY = viewOffsetY + (VIEW.height / 2) * viewScale;
  const move = input.moveVector(centreX, centreY);
  const speed = stepCourier(state.player, move, dt);
  stepVillagers(state.world, dt, state.time);

  // The rain shower travels east and wraps around the archipelago.
  state.rain.x += 26 * dt;
  state.rain.y += Math.sin(state.time * 0.11) * 14 * dt;
  if (state.rain.x > WORLD.width + 500) { state.rain.x = -500; state.rain.y = 600 + (state.time * 37) % 2600; }

  const near = nearbyVehicle(state.player, state.world);
  state.prompt = near ? near.label : null;
  if (input.pressedInteract() && near) {
    const result = useVehicle(state.player, state.world);
    if (result === 'blocked') {
      state.toast = { text: 'No shore within reach — sail closer to land.', until: state.time + 3 };
    } else if (result) {
      sound.playMount();
      state.toast = {
        text: result === 'bike' ? 'On the bicycle. Roads are fastest.' : result === 'boat' ? 'Under sail. Mind the shallows.' : 'Back on foot.',
        until: state.time + 2.6,
      };
    }
  }

  const handover = tryHandover(state.ledger, state.player, state.elapsed);
  if (handover === 'picked') {
    sound.playPickup();
    state.toast = { text: state.ledger.message, until: state.time + 4 };
    announce(state.ledger.message);
  } else if (handover === 'delivered') {
    sound.playDelivery();
    state.toast = { text: state.ledger.message, until: state.time + 4 };
    announce(state.ledger.message);
  } else if (handover === 'finished') {
    sound.playWin();
    state.screen = 'win';
    announce('All eight parcels delivered before sunset.');
    return;
  }

  // Villager small talk when the courier passes close on foot.
  state.dialogCooldown -= dt;
  if (state.player.mode === 'foot' && state.dialogCooldown <= 0) {
    for (const villager of state.world.villagers) {
      if (dist(state.player.x, state.player.y, villager.x, villager.y) < 92) {
        state.dialog = { name: villager.name, line: villager.line, until: state.time + 4.5 };
        state.dialogCooldown = 14;
        break;
      }
    }
  }

  state.gullTimer -= dt;
  if (state.gullTimer <= 0) { sound.playGull(); state.gullTimer = 9 + Math.random() * 14; }
  if (state.player.mode === 'foot' && speed > 60) {
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) { sound.playStep(); state.stepTimer = 0.34; }
  }

  // Camera eases after the courier and stays inside the world.
  const targetX = clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
  const targetY = clamp(state.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
  state.cam.x += (targetX - state.cam.x) * Math.min(1, 4.5 * dt);
  state.cam.y += (targetY - state.cam.y) * Math.min(1, 4.5 * dt);
}

function draw() {
  ctx.fillStyle = '#0d2b3a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(viewOffsetX, viewOffsetY);
  ctx.scale(viewScale, viewScale);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
  drawWorld(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'atlas') drawAtlas(ctx, state);
  else if (state.screen === 'win') { drawHud(ctx, state); drawEnd(ctx, state, true); }
  else if (state.screen === 'lose') { drawHud(ctx, state); drawEnd(ctx, state, false); }
  else if (state.screen === 'paused') { drawHud(ctx, state); drawPaused(ctx); }
  else drawHud(ctx, state);
  ctx.restore();
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.frozen) update(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('pointerdown', () => sound.unlockAudio(), { once: true });
window.addEventListener('keydown', () => sound.unlockAudio(), { once: true });
