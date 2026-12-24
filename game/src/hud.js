// Heads-up display: task ledger, coins and sunset clock, compass, minimap with the
// dashed route, edge arrow to the target, dialog bubbles, title / atlas / end screens.
import { VIEW, WORLD, PALETTE, clamp } from './config.js';
import { ISLANDS, LANDMARKS, coastRadius } from './world.js';
import { currentTarget, taskText, PARCELS, starRating } from './quests.js';
import { sunLabel } from './render.js';

function panel(ctx, x, y, w, h, radius = 16) {
  ctx.fillStyle = 'rgba(255,246,221,0.94)';
  ctx.strokeStyle = 'rgba(23,48,60,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill(); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word; cursorY += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}

function drawTaskPanel(ctx, state) {
  const { ledger } = state;
  panel(ctx, 18, 16, 446, 122);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(`PARCEL ${Math.min(ledger.index + 1, PARCELS.length)} OF ${PARCELS.length}${ledger.carrying ? '  ·  CARRYING' : ''}`, 38, 44);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 20px Georgia, serif';
  const lastLineY = wrapText(ctx, taskText(ledger), 38, 71, 408, 24);
  const target = currentTarget(ledger);
  if (target) {
    const metres = Math.round(Math.hypot(target.place.x - state.player.x, target.place.y - state.player.y) / 5);
    ctx.font = '600 15px Georgia, serif';
    ctx.fillStyle = '#5a6d76';
    ctx.fillText(`${target.parcel.hint}  (${metres} m)`, 38, Math.max(112, lastLineY + 24));
  }
}

function drawClockAndCoins(ctx, state) {
  panel(ctx, VIEW.width - 318, 16, 300, 76);
  const left = Math.max(0, state.secondsLeft);
  const minutes = Math.floor(left / 60);
  const seconds = Math.floor(left % 60);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText(`◉ ${state.ledger.coins} coins`, VIEW.width - 296, 50);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = left < 45 ? PALETTE.coral : '#5a6d76';
  ctx.fillText(`${sunLabel(state.dayT)} · sunset in ${minutes}:${String(seconds).padStart(2, '0')}`, VIEW.width - 296, 78);
  // sun arc
  const cx = VIEW.width - 58; const cy = 66;
  ctx.strokeStyle = 'rgba(23,48,60,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 30, Math.PI, 0); ctx.stroke();
  const angle = Math.PI + state.dayT * Math.PI;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx + Math.cos(angle) * 30, cy + Math.sin(angle) * 30, 8, 0, 7); ctx.fill();
}

function drawCompass(ctx, state) {
  const target = currentTarget(state.ledger);
  panel(ctx, VIEW.width / 2 - 190, 14, 380, 46, 23);
  ctx.font = '800 19px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? '#8aa0aa' : PALETTE.ink;
    ctx.fillText(points[i], VIEW.width / 2 - 154 + i * 44, 44);
  }
  if (target) {
    const bearing = Math.atan2(target.place.x - state.player.x, -(target.place.y - state.player.y));
    const slot = ((bearing / (Math.PI / 4)) % 8 + 8) % 8;
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    const x = VIEW.width / 2 - 154 + slot * 44;
    ctx.moveTo(x - 8, 20); ctx.lineTo(x + 8, 20); ctx.lineTo(x, 32);
    ctx.closePath(); ctx.fill();
  }
}

/** Island silhouettes + landmarks + player + dashed route, shared by minimap and atlas. */
function drawChart(ctx, state, x, y, w, h, detailed) {
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = '#1d6f8e';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
  for (const island of ISLANDS) {
    ctx.beginPath();
    for (let step = 0; step <= 48; step += 1) {
      const angle = (step / 48) * Math.PI * 2;
      const radius = coastRadius(island, angle);
      const px = x + (island.x + Math.cos(angle) * radius) * sx;
      const py = y + (island.y + Math.sin(angle) * radius * island.squash) * sy;
      if (step === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#eed9a3'; ctx.fill();
    ctx.fillStyle = island.tint;
    ctx.save();
    ctx.translate(x + island.x * sx, y + island.y * sy);
    ctx.scale(0.9, 0.9);
    ctx.translate(-(x + island.x * sx), -(y + island.y * sy));
    ctx.fill();
    ctx.restore();
    if (detailed) {
      ctx.font = 'italic 700 19px Georgia, serif';
      ctx.fillStyle = 'rgba(23,48,60,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(island.name, x + island.x * sx, y + island.y * sy + island.r * sy * 0.55);
    }
  }
  const target = currentTarget(state.ledger);
  if (target) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = detailed ? 4 : 3;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + target.place.x * sx, y + target.place.y * sy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const place of LANDMARKS) {
    const px = x + place.x * sx;
    const py = y + place.y * sy;
    const isTarget = target && target.place.id === place.id;
    ctx.fillStyle = isTarget ? PALETTE.coral : '#fff6dd';
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py, isTarget ? 8 : 5, 0, 7); ctx.fill(); ctx.stroke();
    if (detailed) {
      ctx.font = '700 16px Georgia, serif';
      ctx.fillStyle = '#17303c';
      ctx.textAlign = 'left';
      ctx.fillText(place.name, px + 11, py + 5);
    }
  }
  const px = x + state.player.x * sx;
  const py = y + state.player.y * sy;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, detailed ? 9 : 7, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(px + Math.cos(state.player.facing) * 15, py + Math.sin(state.player.facing) * 15);
  ctx.lineTo(px + Math.cos(state.player.facing + 2.5) * 8, py + Math.sin(state.player.facing + 2.5) * 8);
  ctx.lineTo(px + Math.cos(state.player.facing - 2.5) * 8, py + Math.sin(state.player.facing - 2.5) * 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(23,48,60,0.6)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}

function drawMinimap(ctx, state) {
  const w = 300; const h = 220;
  const x = VIEW.width - w - 18; const y = VIEW.height - h - 18;
  panel(ctx, x - 8, y - 34, w + 16, h + 44, 18);
  ctx.font = '800 15px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.fillText('THE SABLE ISLES  ·  M = atlas', x + 2, y - 12);
  drawChart(ctx, state, x, y, w, h, false);
}

function drawEdgeArrow(ctx, state) {
  const target = currentTarget(state.ledger);
  if (!target) return;
  const screenX = target.place.x - state.cam.x;
  const screenY = target.place.y - state.cam.y;
  if (screenX > 60 && screenX < VIEW.width - 60 && screenY > 60 && screenY < VIEW.height - 60) return;
  const angle = Math.atan2(screenY - VIEW.height / 2, screenX - VIEW.width / 2);
  const x = clamp(screenX, 70, VIEW.width - 70);
  const y = clamp(screenY, 150, VIEW.height - 90);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(-14, -17); ctx.lineTo(-6, 0); ctx.lineTo(-14, 17);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font = '800 16px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(23,48,60,0.8)'; ctx.lineWidth = 4;
  ctx.textAlign = 'center';
  const label = target.place.name;
  const labelX = clamp(x, 118, VIEW.width - 118);
  ctx.strokeText(label, labelX, y + 40);
  ctx.fillText(label, labelX, y + 40);
}

function drawPromptAndDialog(ctx, state) {
  if (state.prompt) {
    ctx.font = '800 20px Georgia, serif';
    const width = ctx.measureText(state.prompt).width + 44;
    panel(ctx, VIEW.width / 2 - width / 2, VIEW.height - 76, width, 48, 24);
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW.width / 2, VIEW.height - 45);
  }
  if (state.dialog && state.time < state.dialog.until) {
    const { name, line } = state.dialog;
    panel(ctx, 18, VIEW.height - 132, 470, 104);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.coral;
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText(name.toUpperCase(), 40, VIEW.height - 100);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'italic 700 20px Georgia, serif';
    wrapText(ctx, `“${line}”`, 40, VIEW.height - 70, 426, 26);
  }
  if (state.toast && state.time < state.toast.until) {
    ctx.font = '800 22px Georgia, serif';
    const width = ctx.measureText(state.toast.text).width + 52;
    panel(ctx, VIEW.width / 2 - width / 2, 132, width, 52, 26);
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, VIEW.width / 2, 166);
  }
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / mouse steer · Shift sprint · E bike & boat · M atlas · P pause', 20, VIEW.height - 18);
}

/** Full in-play HUD over the world. */
export function drawHud(ctx, state) {
  drawTaskPanel(ctx, state);
  drawCompass(ctx, state);
  drawClockAndCoins(ctx, state);
  drawMinimap(ctx, state);
  drawEdgeArrow(ctx, state);
  drawPromptAndDialog(ctx, state);
}

/** The unfolded atlas: whole archipelago, every landmark named, route dashed in gold. */
export function drawAtlas(ctx, state) {
  ctx.fillStyle = 'rgba(13,43,58,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 90, 44, VIEW.width - 180, VIEW.height - 88, 22);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText('Tidebound Atlas — The Sable Isles', VIEW.width / 2, 96);
  ctx.font = 'italic 600 18px Georgia, serif';
  ctx.fillStyle = '#5a6d76';
  ctx.fillText('Gold dashes are your route. Red is the next hand-over. Press M to fold the chart.', VIEW.width / 2, 126);
  drawChart(ctx, state, 150, 146, VIEW.width - 300, VIEW.height - 260, true);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(taskText(state.ledger), VIEW.width / 2, VIEW.height - 76);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(13,43,58,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 430, 92, 860, 520, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText('AN OPEN-WORLD PARCEL RUN', VIEW.width / 2, 152);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 76px Georgia, serif';
  ctx.fillText('Tidebound Atlas', VIEW.width / 2, 232);
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillStyle = '#41565f';
  ctx.textAlign = 'left';
  wrapText(ctx, 'Eight parcels, six islands, one day of light. Walk the villages, cycle the coast roads and sail the channels of the Sable Isles — deliver every parcel before sunset.', VIEW.width / 2 - 360, 286, 720, 30);
  ctx.textAlign = 'left';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  const lines = [
    'WASD / arrows / hold mouse — move & steer      Shift — sprint',
    'E — ride a bicycle, board a sailboat, step ashore',
    'M — unfold the atlas      P — pause      N — sound',
    'Follow the gold route and compass. Fast legs pay bonus coins.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2 - 360, 404 + i * 36));
  const pulse = 0.72 + Math.sin(state.time * 3.2) * 0.28;
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(194,80,62,${pulse})`;
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('Press Enter or click to start the day', VIEW.width / 2, 578);
}

export function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(13,43,58,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 400, 130, 800, 440, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.coral : '#5a6d76';
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText(won ? 'THE LAST LIGHT IS LIT' : 'THE SUN HAS SET', VIEW.width / 2, 196);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 58px Georgia, serif';
  ctx.fillText(won ? 'Every parcel home' : 'The isles go dark', VIEW.width / 2, 262);
  if (won) {
    const stars = starRating(state.ledger, state.secondsLeft);
    ctx.font = '64px Georgia, serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), VIEW.width / 2, 344);
  }
  ctx.font = '700 24px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${state.ledger.delivered} of ${PARCELS.length} parcels delivered · ${state.ledger.coins} coins earned`, VIEW.width / 2, 404);
  ctx.font = 'italic 600 20px Georgia, serif';
  ctx.fillStyle = '#41565f';
  ctx.fillText(won ? 'Maren at Port Sable is already wrapping tomorrow\'s eight.' : 'The undelivered parcels keep till dawn. The gulls approve.', VIEW.width / 2, 444);
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText('Press R or Enter to run another day', VIEW.width / 2, 516);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(13,43,58,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 220, VIEW.height / 2 - 90, 440, 180, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 42px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2 - 12);
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('The tide waits. Press P to carry on.', VIEW.width / 2, VIEW.height / 2 + 34);
}
