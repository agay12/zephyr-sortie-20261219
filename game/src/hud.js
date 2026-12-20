// HUD: altitude, speed and heading, an artificial horizon, a throttle bar,
// fuel and damage gauges, a next-ring pointer and banner cards for the
// title, touchdown and crash states. Instruments read like flown gauges.

import { VIEW, FLIGHT, MISSION } from './config.js';
import { speedKnots } from './aircraft.js';

export function drawHud(ctx, a, mission, time) {
  drawFrame(ctx);
  drawHorizon(ctx, a);
  drawTape(ctx, 'ALT', `${Math.round(a.y)} ft`, 96, 630, -a.pitch * 40);
  drawTape(ctx, 'SPD', `${speedKnots(a)} kt`, 96, 692, a.speed * 1.6);
  drawHeading(ctx, a);
  drawThrottle(ctx, a.throttle);
  drawFuelDamage(ctx, mission);
  drawNextRing(ctx, a, mission);
  drawStatus(ctx, mission);
}

// Cockpit edge: dark canopy frame with riveted posts at the sides.
function drawFrame(ctx) {
  ctx.fillStyle = '#15181e';
  // side pillars
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(150, 0);
  ctx.quadraticCurveTo(40, 200, 30, VIEW.height);
  ctx.lineTo(0, VIEW.height); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW.width, 0); ctx.lineTo(VIEW.width - 150, 0);
  ctx.quadraticCurveTo(VIEW.width - 30, 240, VIEW.width - 10, VIEW.height);
  ctx.lineTo(VIEW.width, VIEW.height); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height); ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(VIEW.width, VIEW.height - 70); ctx.quadraticCurveTo(VIEW.width / 2, VIEW.height - 40, 0, VIEW.height - 70);
  ctx.fill();
  // dashboard sill
  ctx.fillStyle = '#20242c';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, VIEW.height - 96);
  ctx.quadraticCurveTo(VIEW.width / 2, VIEW.height - 150, VIEW.width, VIEW.height - 96);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a4150';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// Artificial horizon: a pitch ladder inside a round instrument.
function drawHorizon(ctx, a) {
  const cx = 96, cy = 560, r = 52;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#3f6ea8';
  ctx.fillRect(cx - 50, cy - 50, 100, 100);
  ctx.fillStyle = '#8a6a3a';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-a.roll * 0.8);
  ctx.translate(0, a.pitch * 60);
  ctx.fillRect(-60, 0, 120, 60);
  ctx.fillStyle = '#7d90a8';
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    ctx.fillRect(-20, i * 12 - 1, 40, 2);
  }
  ctx.restore();
  ctx.strokeStyle = '#f4c93c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 10, cy);
  ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
  ctx.stroke();
  ctx.strokeStyle = '#232833';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Tape gauges: a ribbon of ticks with the current value boxed.
function drawTape(ctx, label, text, x, y, offset) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(x - 84, y - 16, 168, 34);
  ctx.strokeStyle = '#7de07d';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 84, y - 16, 168, 32);
  ctx.fillStyle = '#0f1a10';
  // ticks
  for (let t = -40; t <= 40; t += 10) {
    const tx = x + (((offset + t) % 80) + 80) % 80 - 40;
    ctx.fillRect(tx, y + 12, 1, 8);
  }
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = '#9dffa2';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 8);
}

function drawHeading(ctx, a) {
  const cx = VIEW.width / 2, y = 58;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(cx - 110, y - 22, 220, 40);
  ctx.strokeStyle = '#7de07d';
  ctx.strokeRect(cx - 110, y - 22, 220, 40);
  const deg = ((a.heading % 360) + 360) % 360;
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#9dffa2';
  ctx.textAlign = 'center';
  ctx.fillText(`HDG ${Math.round(deg).toString().padStart(3, '0')}°`, cx, y + 8);
}

function drawThrottle(ctx, a) {
  const x = 44, y = 300, h = 180;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(x - 12, y - 12, 28, h + 24);
  ctx.fillStyle = '#26303e';
  ctx.fillRect(x - 4, y, 8, h);
  const fill = h * a.throttle;
  ctx.fillStyle = a.throttle > 0.85 ? '#ff9d5c' : '#7dd0e0';
  ctx.fillRect(x - 4, y + h - fill, 8, fill);
  ctx.fillStyle = '#cfe3ee';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THR', x + 24, y + 14);
  ctx.fillText(`${Math.round((a.throttle ?? a) * 100)}%`, x + 24, y + h);
}

function drawFuelDamage(ctx, mission) {
  const x = VIEW.width - 220, y = 60;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(x, y, 190, 74);
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = mission.fuel < 25 ? '#ff6b6b' : '#ffd66b';
  ctx.fillText(`FUEL ${'▮'.repeat(Math.round(mission.fuel / 10))} ${Math.round(mission.fuel)}%`, x + 14, y + 26);
  ctx.fillStyle = mission.damage > 60 ? '#ff6b6b' : '#9fe3a0';
  ctx.fillText(`DMG  ${'▰'.repeat(Math.round(mission.damage / 10))} ${Math.round(mission.damage)}%`, x + 14, y + 52);
}

function drawRingsCounter(ctx, mission) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(VIEW.width / 2 - 90, 96, 180, 34);
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54a';
  ctx.fillText(`RINGS ${mission.ringsPassed}/${MISSION.ringCount}`, VIEW.width / 2, 120);
}

function drawNextRing(ctx, a, mission) {
  drawHeading(ctx, a);
  drawFuelDamage(ctx, mission);
  drawRingsCounter(ctx, mission);
  const ring = mission.rings[mission.next];
  if (!ring) return;
  const dx = ring.x - a.x, dz = ring.z - a.z;
  const bearing = Math.atan2(dx, dz) * 180 / Math.PI;
  let rel = bearing - a.heading;
  while (rel > 180) rel -= 360;
  while (rel < -180) rel += 360;
  // pointer arrow on a compass strip
  const cx = VIEW.width / 2;
  const px = cx + Math.max(-95, Math.min(95, rel / 60 * 95));
  ctx.fillStyle = '#ffd54a';
  ctx.beginPath();
  ctx.moveTo(px, 30); ctx.lineTo(px - 7, 16); ctx.lineTo(px + 7, 16);
  ctx.closePath();
  ctx.fill();
  ctx.font = '11px monospace';
  ctx.fillText(`${Math.round(Math.hypot(dx, dz))} m`, cx, 14);
}

function drawStatus(ctx, mission) {
  if (mission.verdict === 'landed') {
    banner(ctx, 'TOUCHDOWN — SORTIE COMPLETE', `${mission.ringsPassed} rings · landing grade ${mission.landingScore} · press ENTER for a new sortie`, '#9fe3a0');
  } else if (mission.verdict === 'crash') {
    banner(ctx, 'AIRCRAFT DOWN', `${mission.ringsPassed} rings flown · press ENTER to restart`, '#ff7b6b');
  } else if (mission.verdict === 'fuel') {
    banner(ctx, 'OUT OF FUEL', 'the sortie ends where the tanks ran dry — press ENTER', '#ffcf5c');
  }
}

function banner(ctx, title, sub, color) {
  ctx.fillStyle = 'rgba(8,12,20,0.82)';
  const w = 720;
  ctx.fillRect(VIEW.width / 2 - w / 2, VIEW.height / 2 - 70, w, 140);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(VIEW.width / 2 - w / 2, VIEW.height / 2 - 70, w, 140);
  ctx.font = 'bold 44px monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 14);
  ctx.font = '17px monospace';
  ctx.fillStyle = '#dbe6ee';
  ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 + 34);
}

export { banner, drawHeading };
