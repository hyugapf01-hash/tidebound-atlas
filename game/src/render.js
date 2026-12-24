// Canvas renderer: sea, wobbled islands, roads, villages, landmarks with name plates,
// the courier on foot / bicycle / sailboat, villagers, weather and the day's light.
import { VIEW, PALETTE, clamp, lerp } from './config.js';
import { ISLANDS, LANDMARKS, DOCKS, ROADS, coastRadius, landmarkById } from './world.js';
import { currentTarget } from './quests.js';

function islandPath(ctx, island, scale) {
  ctx.beginPath();
  for (let step = 0; step <= 72; step += 1) {
    const angle = (step / 72) * Math.PI * 2;
    const radius = coastRadius(island, angle) * scale;
    const x = island.x + Math.cos(angle) * radius;
    const y = island.y + Math.sin(angle) * radius * island.squash;
    if (step === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSea(ctx, cam, time) {
  const gradient = ctx.createLinearGradient(0, cam.y, 0, cam.y + VIEW.height);
  gradient.addColorStop(0, PALETTE.sea);
  gradient.addColorStop(1, PALETTE.deepSea);
  ctx.fillStyle = gradient;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.strokeStyle = 'rgba(207,238,242,0.35)';
  ctx.lineWidth = 2.4;
  const grid = 150;
  const startX = Math.floor(cam.x / grid) * grid;
  const startY = Math.floor(cam.y / grid) * grid;
  for (let gx = startX; gx < cam.x + VIEW.width + grid; gx += grid) {
    for (let gy = startY; gy < cam.y + VIEW.height + grid; gy += grid) {
      const wobble = Math.sin(time * 1.3 + gx * 0.01 + gy * 0.017) * 9;
      ctx.beginPath();
      ctx.arc(gx + wobble, gy + ((gx * 7 + gy * 13) % 60), 17, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
    }
  }
}

function drawIslands(ctx) {
  for (const island of ISLANDS) {
    islandPath(ctx, island, 1.045);
    ctx.fillStyle = PALETTE.shallow;
    ctx.fill();
    islandPath(ctx, island, 1.0);
    ctx.fillStyle = PALETTE.sand;
    ctx.fill();
    islandPath(ctx, island, 0.94);
    ctx.fillStyle = island.tint;
    ctx.fill();
    islandPath(ctx, island, 0.72);
    ctx.fillStyle = 'rgba(156,203,109,0.55)';
    ctx.fill();
    ctx.save();
    islandPath(ctx, island, 0.995);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 13]);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRoads(ctx) {
  ctx.lineCap = 'round';
  for (const [fromId, toId] of ROADS) {
    const a = landmarkById(fromId);
    const b = landmarkById(toId);
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.16;
    const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.16;
    for (const [width, colour] of [[30, 'rgba(160,120,70,0.55)'], [23, PALETTE.road]]) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + 30);
      ctx.quadraticCurveTo(mx, my + 30, b.x, b.y + 30);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 30);
    ctx.quadraticCurveTo(mx, my + 30, b.x, b.y + 30);
    ctx.strokeStyle = 'rgba(255,246,221,0.8)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 16]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawDock(ctx, dock) {
  ctx.save();
  ctx.translate(dock.x, dock.y);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(-64, -11, 128, 22);
  ctx.fillStyle = '#a37c50';
  for (let i = -3; i <= 3; i += 1) ctx.fillRect(i * 18 - 3, -11, 6, 22);
  ctx.fillStyle = '#6d5133';
  ctx.beginPath(); ctx.arc(-52, 16, 6, 0, 7); ctx.arc(52, 16, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawTree(ctx, tree, pine) {
  const s = tree.s;
  ctx.fillStyle = 'rgba(23,48,60,0.18)';
  ctx.beginPath(); ctx.ellipse(tree.x + 7 * s, tree.y + 4 * s, 20 * s, 7 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(tree.x - 3.4 * s, tree.y - 14 * s, 6.8 * s, 16 * s);
  if (pine) {
    ctx.fillStyle = PALETTE.pine;
    for (let tier = 0; tier < 3; tier += 1) {
      const w = (30 - tier * 7) * s;
      const y = tree.y - (16 + tier * 17) * s;
      ctx.beginPath();
      ctx.moveTo(tree.x - w / 2, y); ctx.lineTo(tree.x + w / 2, y); ctx.lineTo(tree.x, y - 30 * s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = tree.hue > 0.82 ? '#d98a4a' : tree.hue > 0.5 ? PALETTE.forest : '#4c8a52';
    ctx.beginPath(); ctx.arc(tree.x, tree.y - 30 * s, 21 * s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(tree.x - 7 * s, tree.y - 38 * s, 11 * s, 0, 7); ctx.fill();
  }
}

function drawHouse(ctx, house) {
  const roofs = [PALETTE.roofRed, PALETTE.roofTeal, PALETTE.roofPlum];
  ctx.fillStyle = 'rgba(23,48,60,0.18)';
  ctx.beginPath(); ctx.ellipse(house.x + 8, house.y + house.h / 2, house.w * 0.62, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(house.x - house.w / 2, house.y - house.h / 2, house.w, house.h);
  ctx.fillStyle = roofs[house.roof];
  ctx.beginPath();
  ctx.moveTo(house.x - house.w / 2 - 7, house.y - house.h / 2 + 4);
  ctx.lineTo(house.x, house.y - house.h / 2 - 26);
  ctx.lineTo(house.x + house.w / 2 + 7, house.y - house.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d5133';
  ctx.fillRect(house.x - 6, house.y + house.h / 2 - 22, 12, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(house.x - house.w / 2 + 8, house.y - 8, 10, 10);
  ctx.fillRect(house.x + house.w / 2 - 18, house.y - 8, 10, 10);
}

function namePlate(ctx, x, y, text) {
  ctx.font = '700 17px Georgia, serif';
  const width = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.strokeStyle = 'rgba(23,48,60,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 15, width, 29, 14);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

function drawLandmark(ctx, place, time, dayT) {
  const { x, y } = place;
  ctx.fillStyle = 'rgba(23,48,60,0.2)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + 44, 66, 14, 0, 0, 7); ctx.fill();
  if (place.kind === 'lighthouse') {
    const beam = dayT > 0.68 || dayT < 0.1;
    if (beam) {
      const angle = time * 0.55;
      const gradient = ctx.createRadialGradient(x, y - 128, 8, x, y - 128, 430);
      gradient.addColorStop(0, 'rgba(255,233,168,0.5)');
      gradient.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x, y - 128);
      ctx.arc(x, y - 128, 430, angle - 0.16, angle + 0.16);
      ctx.closePath(); ctx.fill();
    }
    for (let band = 0; band < 5; band += 1) {
      const w = 54 - band * 5;
      ctx.fillStyle = band % 2 ? '#f6efe0' : PALETTE.coral;
      ctx.fillRect(x - w / 2, y + 38 - (band + 1) * 34, w, 34);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x - 19, y - 152, 38, 24);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y - 140, 10, 0, 7); ctx.fill();
    ctx.fillStyle = PALETTE.roofRed;
    ctx.beginPath(); ctx.moveTo(x - 26, y - 152); ctx.lineTo(x, y - 182); ctx.lineTo(x + 26, y - 152); ctx.closePath(); ctx.fill();
  } else if (place.kind === 'mill') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 44); ctx.lineTo(x - 20, y - 78); ctx.lineTo(x + 20, y - 78); ctx.lineTo(x + 34, y + 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b87333';
    ctx.beginPath(); ctx.moveTo(x - 30, y - 78); ctx.lineTo(x, y - 116); ctx.lineTo(x + 30, y - 78); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(x, y - 92);
    ctx.rotate(time * 0.9);
    ctx.fillStyle = 'rgba(255,246,221,0.95)';
    for (let blade = 0; blade < 4; blade += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(6, -9, 84, 18);
      ctx.strokeStyle = '#8a6844'; ctx.strokeRect(6, -9, 84, 18);
    }
    ctx.restore();
    ctx.fillStyle = '#6d5133'; ctx.fillRect(x - 9, y + 12, 18, 32);
  } else if (place.kind === 'observatory') {
    ctx.fillStyle = '#dfe6ea';
    ctx.fillRect(x - 52, y - 30, 104, 74);
    ctx.fillStyle = '#9fb6c4';
    ctx.beginPath(); ctx.arc(x, y - 30, 54, Math.PI, 0); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.save(); ctx.translate(x, y - 62); ctx.rotate(-0.62);
    ctx.fillRect(0, -9, 92, 18);
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(84, -12, 12, 24);
    ctx.restore();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 36, y - 6, 14, 14); ctx.fillRect(x + 22, y - 6, 14, 14);
    ctx.fillStyle = '#6d5133'; ctx.fillRect(x - 9, y + 12, 18, 32);
  } else if (place.kind === 'market') {
    const awnings = [PALETTE.coral, PALETTE.gold, PALETTE.roofTeal, PALETTE.roofPlum];
    for (let stall = 0; stall < 4; stall += 1) {
      const sx = x - 96 + stall * 64;
      ctx.fillStyle = '#8a6844'; ctx.fillRect(sx - 24, y + 2, 48, 34);
      ctx.fillStyle = awnings[stall];
      ctx.beginPath();
      ctx.moveTo(sx - 32, y + 4); ctx.lineTo(sx, y - 34); ctx.lineTo(sx + 32, y + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.moveTo(sx - 11, y - 20); ctx.lineTo(sx, y - 34); ctx.lineTo(sx + 11, y - 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2b544';
      ctx.beginPath(); ctx.arc(sx - 12, y + 16, 6, 0, 7); ctx.arc(sx + 2, y + 20, 6, 0, 7); ctx.arc(sx + 14, y + 14, 6, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(23,48,60,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 130, y - 66); ctx.quadraticCurveTo(x, y - 30, x + 130, y - 66); ctx.stroke();
    for (let flag = 0; flag < 9; flag += 1) {
      const fx = x - 116 + flag * 29;
      const fy = y - 60 + Math.sin((flag / 8) * Math.PI) * 20;
      ctx.fillStyle = awnings[flag % 4];
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 14, fy + 2); ctx.lineTo(fx + 7, fy + 17); ctx.closePath(); ctx.fill();
    }
  } else if (place.kind === 'chapel') {
    ctx.fillStyle = '#f1e7d2'; ctx.fillRect(x - 42, y - 34, 84, 78);
    ctx.fillStyle = '#8a5a44';
    ctx.beginPath(); ctx.moveTo(x - 52, y - 34); ctx.lineTo(x, y - 82); ctx.lineTo(x + 52, y - 34); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 13, y - 122, 26, 62);
    ctx.beginPath(); ctx.moveTo(x - 19, y - 122); ctx.lineTo(x, y - 152); ctx.lineTo(x + 19, y - 122); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - 3, y - 178, 6, 30); ctx.fillRect(x - 12, y - 168, 24, 6);
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 9, y - 108, 18, 24);
    ctx.fillStyle = '#6d5133'; ctx.fillRect(x - 10, y + 8, 20, 36);
  } else if (place.kind === 'teahouse') {
    ctx.fillStyle = '#e5d3ae'; ctx.fillRect(x - 58, y - 26, 116, 66);
    ctx.fillStyle = '#5d7d4a';
    ctx.beginPath(); ctx.moveTo(x - 74, y - 26); ctx.quadraticCurveTo(x, y - 92, x + 74, y - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.coral;
    for (let lantern = 0; lantern < 5; lantern += 1) {
      ctx.beginPath(); ctx.ellipse(x - 48 + lantern * 24, y - 8 + Math.sin(time * 2 + lantern) * 2, 7, 9, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#6d5133'; ctx.fillRect(x - 10, y + 6, 20, 34);
  } else {
    // port, village, docks: a signpost hall with crates and barrels
    ctx.fillStyle = PALETTE.wall; ctx.fillRect(x - 56, y - 44, 112, 86);
    ctx.fillStyle = place.kind === 'docks' ? PALETTE.roofTeal : PALETTE.roofRed;
    ctx.beginPath(); ctx.moveTo(x - 68, y - 44); ctx.lineTo(x, y - 96); ctx.lineTo(x + 68, y - 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d5133'; ctx.fillRect(x - 11, y + 4, 22, 38);
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 42, y - 20, 16, 16); ctx.fillRect(x + 26, y - 20, 16, 16);
    ctx.fillStyle = '#a37c50';
    ctx.fillRect(x + 62, y + 12, 28, 28); ctx.fillRect(x + 68, y - 14, 24, 24);
    ctx.fillStyle = '#8a6844';
    ctx.beginPath(); ctx.ellipse(x - 72, y + 28, 14, 17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6d5133'; ctx.beginPath(); ctx.ellipse(x - 72, y + 28, 14, 17, 0, 0, 7); ctx.stroke();
  }
}

/** Name plates draw last so houses and trees never cover a landmark's name. */
export function drawNamePlates(ctx, cam) {
  for (const place of LANDMARKS) {
    if (place.x < cam.x - 200 || place.x > cam.x + VIEW.width + 200) continue;
    if (place.y < cam.y - 200 || place.y > cam.y + VIEW.height + 200) continue;
    namePlate(ctx, place.x, place.y + 72, place.name);
  }
}

function drawPerson(ctx, x, y, coat, facing, cycle, carrying) {
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  const bob = Math.abs(Math.sin(cycle)) * 3;
  ctx.fillStyle = 'rgba(23,48,60,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 15, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#33424e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const stride = Math.sin(cycle) * 9;
  ctx.beginPath();
  ctx.moveTo(x, y - 18 - bob); ctx.lineTo(x + stride * flip, y - 1);
  ctx.moveTo(x, y - 18 - bob); ctx.lineTo(x - stride * flip, y - 1);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.roundRect(x - 10, y - 42 - bob, 20, 27, 8); ctx.fill();
  if (carrying) {
    ctx.fillStyle = '#c99a5b';
    ctx.fillRect(x - 12 * flip - 8, y - 46 - bob, 17, 15);
    ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 2;
    ctx.strokeRect(x - 12 * flip - 8, y - 46 - bob, 17, 15);
    ctx.beginPath(); ctx.moveTo(x - 12 * flip, y - 46 - bob); ctx.lineTo(x - 12 * flip, y - 31 - bob); ctx.stroke();
  }
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x, y - 52 - bob, 10, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.ellipse(x, y - 59 - bob, 15, 5, 0, 0, 7); ctx.fill();
  ctx.fillRect(x - 8, y - 69 - bob, 16, 10);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(x + 4.5 * flip, y - 52 - bob, 1.8, 0, 7); ctx.fill();
}

function drawBike(ctx, x, y, facing, cycle, carrying) {
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  ctx.fillStyle = 'rgba(23,48,60,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 34, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 4;
  for (const wheelX of [-24, 24]) {
    ctx.beginPath(); ctx.arc(x + wheelX * flip, y - 13, 13, 0, 7); ctx.stroke();
    ctx.lineWidth = 2;
    const spin = cycle * 2.2;
    ctx.beginPath();
    ctx.moveTo(x + wheelX * flip - Math.cos(spin) * 12, y - 13 - Math.sin(spin) * 12);
    ctx.lineTo(x + wheelX * flip + Math.cos(spin) * 12, y - 13 + Math.sin(spin) * 12);
    ctx.stroke(); ctx.lineWidth = 4;
  }
  ctx.strokeStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(x - 24 * flip, y - 13); ctx.lineTo(x - 4 * flip, y - 34); ctx.lineTo(x + 24 * flip, y - 13);
  ctx.moveTo(x - 4 * flip, y - 34); ctx.lineTo(x + 14 * flip, y - 36); ctx.lineTo(x + 24 * flip, y - 13);
  ctx.stroke();
  drawPerson(ctx, x - 2 * flip, y - 22, '#1d6f8e', facing, cycle * 1.6, carrying);
}

function drawBoat(ctx, x, y, facing, time, carrying, withCourier) {
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  const bob = Math.sin(time * 1.8 + x * 0.01) * 3;
  ctx.fillStyle = 'rgba(13,43,58,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 58, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a4a34';
  ctx.beginPath();
  ctx.moveTo(x - 56 * flip, y - 6 + bob);
  ctx.quadraticCurveTo(x, y + 26 + bob, x + 62 * flip, y - 10 + bob);
  ctx.lineTo(x + 46 * flip, y - 20 + bob);
  ctx.lineTo(x - 42 * flip, y - 18 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98a5a';
  ctx.fillRect(Math.min(x - 44 * flip, x + 48 * flip), y - 22 + bob, 92, 7);
  ctx.strokeStyle = '#6d5133'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y - 18 + bob); ctx.lineTo(x, y - 112 + bob); ctx.stroke();
  const billow = Math.sin(time * 2.1) * 7;
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath();
  ctx.moveTo(x + 4 * flip, y - 108 + bob);
  ctx.quadraticCurveTo(x + (52 + billow) * flip, y - 66 + bob, x + 6 * flip, y - 26 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,60,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(x, y - 112 + bob); ctx.lineTo(x + 30 * flip, y - 104 + bob); ctx.lineTo(x, y - 96 + bob);
  ctx.closePath(); ctx.fill();
  if (withCourier) drawPerson(ctx, x - 24 * flip, y - 8 + bob, '#1d6f8e', facing, 0, carrying);
  if (carrying && !withCourier) { ctx.fillStyle = '#c99a5b'; ctx.fillRect(x - 34, y - 34 + bob, 18, 15); }
}

function drawRoute(ctx, state) {
  const target = currentTarget(state.ledger);
  if (!target || state.screen !== 'play') return;
  const { player } = state;
  const place = target.place;
  ctx.save();
  ctx.strokeStyle = 'rgba(242,181,68,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 15]);
  ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath();
  const mx = (player.x + place.x) / 2;
  const my = (player.y + place.y) / 2 - Math.min(180, Math.hypot(place.x - player.x, place.y - player.y) * 0.14);
  ctx.moveTo(player.x, player.y - 8);
  ctx.quadraticCurveTo(mx, my, place.x, place.y - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 1 + Math.sin(state.time * 4) * 0.14;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(place.x, place.y + 42, 62 * pulse, 19 * pulse, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  const flagY = place.y - 118 + Math.sin(state.time * 3) * 6;
  ctx.fillRect(place.x - 2, flagY, 4, 44);
  ctx.beginPath();
  ctx.moveTo(place.x + 2, flagY); ctx.lineTo(place.x + 38, flagY + 11); ctx.lineTo(place.x + 2, flagY + 22);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWeatherAndLight(ctx, state) {
  const { cam, dayT, time } = state;
  // drifting cloud shadows
  ctx.fillStyle = 'rgba(23,48,60,0.08)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 1730 + time * 34) % 6400) - 500;
    const cy = 300 + ((i * 911) % 3200);
    ctx.beginPath(); ctx.ellipse(cx, cy, 300, 92, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 180, cy + 26, 210, 70, 0, 0, 7); ctx.fill();
  }
  // one travelling rain shower
  const rain = state.rain;
  ctx.fillStyle = 'rgba(70,90,110,0.34)';
  ctx.beginPath(); ctx.ellipse(rain.x, rain.y - 90, 330, 96, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(rain.x - 180, rain.y - 64, 210, 70, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(210,235,250,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i += 1) {
    const rx = rain.x - 320 + ((i * 137 + Math.floor(time * 420)) % 640);
    const ry = rain.y - 60 + ((i * 89 + Math.floor(time * 560)) % 300);
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 24);
  }
  ctx.stroke();
  // day light: dawn warmth, clear noon, amber dusk
  let tint = null;
  if (dayT < 0.14) tint = `rgba(255,166,88,${0.24 * (1 - dayT / 0.14)})`;
  else if (dayT > 0.78) tint = `rgba(88,52,110,${0.34 * ((dayT - 0.78) / 0.22)})`;
  else if (dayT > 0.62) tint = `rgba(255,140,66,${0.2 * ((dayT - 0.62) / 0.16)})`;
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height); }
  if (dayT > 0.86) {
    ctx.fillStyle = 'rgba(255,246,221,0.9)';
    for (let i = 0; i < 70; i += 1) {
      const sx = cam.x + ((i * 331) % VIEW.width);
      const sy = cam.y + ((i * 197) % 300);
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
  }
}

/** Draw the whole world for one frame; camera is the world point at the view's top-left. */
export function drawWorld(ctx, state) {
  const { cam, world, player, time, dayT } = state;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawSea(ctx, cam, time);
  drawIslands(ctx);
  drawRoads(ctx);
  for (const dock of DOCKS) drawDock(ctx, dock);
  for (const flower of world.flowers) {
    if (flower.x < cam.x - 40 || flower.x > cam.x + VIEW.width + 40 || flower.y < cam.y - 40 || flower.y > cam.y + VIEW.height + 40) continue;
    ctx.fillStyle = flower.hue > 0.6 ? '#ef8fb0' : flower.hue > 0.3 ? '#fff3b0' : '#ffffff';
    ctx.beginPath(); ctx.arc(flower.x, flower.y, 3.4, 0, 7); ctx.fill();
  }
  for (const ripple of player.wake) {
    ctx.strokeStyle = `rgba(255,255,255,${0.34 * (1 - ripple.age / 2.4)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(ripple.x, ripple.y + 12, 13 + ripple.age * 19, 4.5 + ripple.age * 6, 0, 0, 7); ctx.stroke();
  }
  drawRoute(ctx, state);

  const drawables = [];
  const inView = (x, y, pad = 180) => x > cam.x - pad && x < cam.x + VIEW.width + pad && y > cam.y - pad && y < cam.y + VIEW.height + pad;
  for (const tree of world.trees) if (inView(tree.x, tree.y)) drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, false) });
  for (const pine of world.pines) if (inView(pine.x, pine.y)) drawables.push({ y: pine.y, draw: () => drawTree(ctx, pine, true) });
  for (const rock of world.rocks) if (inView(rock.x, rock.y)) drawables.push({ y: rock.y, draw: () => {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath(); ctx.ellipse(rock.x, rock.y, 17 * rock.s, 11 * rock.s, 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.ellipse(rock.x - 5 * rock.s, rock.y - 4 * rock.s, 8 * rock.s, 4 * rock.s, 0.4, 0, 7); ctx.fill();
  } });
  for (const house of world.houses) if (inView(house.x, house.y)) drawables.push({ y: house.y + 24, draw: () => drawHouse(ctx, house) });
  for (const place of LANDMARKS) if (inView(place.x, place.y, 320)) drawables.push({ y: place.y + 46, draw: () => drawLandmark(ctx, place, time, dayT) });
  for (const bike of world.bikes) if (!bike.taken && inView(bike.x, bike.y)) drawables.push({ y: bike.y, draw: () => drawBike(ctx, bike.x, bike.y, 0.3, 0, false) });
  for (const boat of world.boats) if (!boat.taken && inView(boat.x, boat.y, 260)) drawables.push({ y: boat.y, draw: () => drawBoat(ctx, boat.x, boat.y, boat.angle, time, false, false) });
  for (const villager of world.villagers) if (inView(villager.x, villager.y)) drawables.push({ y: villager.y, draw: () => drawPerson(ctx, villager.x, villager.y, villager.coat, Math.sin(time + villager.x) > 0 ? 0.4 : 2.7, time * 6 + villager.x, false) });
  drawables.push({ y: player.y + 2, draw: () => {
    if (player.mode === 'boat') drawBoat(ctx, player.x, player.y, player.facing, time, state.ledger.carrying, true);
    else if (player.mode === 'bike') drawBike(ctx, player.x, player.y, player.facing, player.walkCycle, state.ledger.carrying);
    else drawPerson(ctx, player.x, player.y, '#1d6f8e', player.facing, player.moving ? player.walkCycle : 0, state.ledger.carrying);
    // courier marker so the character reads at a glance
    const markerY = player.y - (player.mode === 'boat' ? 150 : 96) + Math.sin(time * 3.4) * 4;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x - 10, markerY); ctx.lineTo(player.x + 10, markerY); ctx.lineTo(player.x, markerY + 15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
  drawNamePlates(ctx, cam);

  drawWeatherAndLight(ctx, state);
  ctx.restore();
}

/** Sun position helper shared with the HUD clock. */
export function sunLabel(dayT) {
  if (dayT < 0.12) return 'Dawn';
  if (dayT < 0.42) return 'Morning';
  if (dayT < 0.62) return 'Midday';
  if (dayT < 0.82) return 'Afternoon';
  return 'Dusk';
}

export { clamp, lerp };
