// The renderer: a chase-view pseudo-3D projection onto a 2D canvas. Terrain
// quads are drawn back to front in camera space, the runway and the mission
// rings are projected polygons, and the aircraft sits in frame ahead of the
// camera. No assets — every pixel is canvas 2D, so the game is fully offline
// and deterministic.

import { VIEW, CAMERA, COLORS, FLIGHT, MISSION } from './config.js';
import { clamp, lerp } from './math.js';
import { RUNWAY } from './terrain.js';

// Per-frame camera-space projector. Returns null for points behind the camera.
export function projector(cam) {
  const yaw = cam.yaw, pitch = cam.pitch;
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  const f = VIEW.fov, cx = VIEW.width / 2, cy = VIEW.height / 2 + cam.yOff;
  return function (x, y, z) {
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    const x1 = dx * cosY - dz * sinY;   // right
    const z1 = dx * sinY + dz * cosY;   // forward
    const y1 = dy;
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;
    if (z2 < 1) return null;
    const s = f / z2;
    return { x: cx + x1 * s, y: cy - y1 * s, s, z: z2 };
  };
}

const RGB_CACHE = new Map();
function hex2rgb(h) {
  let v = RGB_CACHE.get(h);
  if (!v) {
    v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    RGB_CACHE.set(h, v);
  }
  return v;
}
function blend(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
export function fogged(hex, dist) {
  if (dist <= VIEW.fogStart) return hex;
  const t = clamp((dist - VIEW.fogStart) / (VIEW.far - VIEW.fogStart), 0, 0.94);
  return blend(hex, COLORS.haze, t);
}

// Chase camera: eased toward a point behind and above the aircraft.
export function chaseCamera(a) {
  const hr = a.heading * Math.PI / 180;
  const back = CAMERA.back;
  return {
    x: a.x - Math.sin(hr) * back,
    y: a.y + CAMERA.up,
    z: a.z - Math.cos(hr) * back,
    yaw: hr,
    pitch: -a.pitch * 0.35,
    yOff: -40,
  };
}

export function updateCamera(cam, a, dt) {
  const hr = a.heading * Math.PI / 180;
  const tx = a.x - Math.sin(hr) * CAMERA.back;
  const tz = a.z - Math.cos(hr) * CAMERA.back;
  const ty = a.y + CAMERA.up;
  const k = 1 - Math.pow(1 - CAMERA.lag, dt * 60);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.z += (tz - cam.z) * k;
  cam.yaw += (hr - cam.yaw) * k;
  cam.pitch += (-a.pitch * 0.55 - cam.pitch) * k;
  cam.yOff += (-a.roll * 26 - cam.yOff) * k * 0.6;
}

// Sky: dusk gradient with a sun disc and a cloud band, deterministic.
export function drawSky(ctx, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, '#7f6fa0');
  g.addColorStop(0.78, COLORS.skyLow);
  g.addColorStop(1, COLORS.haze);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // sun
  const p = projector(cam);
  const sun = p(cam.x + Math.sin(cam.yaw) * 3000, cam.y + 260 + 300 * Math.tan(-cam.pitch), cam.z + Math.cos(cam.yaw) * 3000);
  if (sun) {
    const r = 60 * sun.s;
    const sg = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r * 3);
    sg.addColorStop(0, 'rgba(255,236,190,0.95)');
    sg.addColorStop(0.35, 'rgba(255,190,120,0.55)');
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sun.x - r * 3, sun.y - r * 3, r * 6, r * 6);
  }
  // a few far clouds
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#e9d9e2';
  const t = 0;
  for (let i = 0; i < 5; i++) {
    const cl = p(cam.x + ((i * 7919) % 2600 - 1300) + Math.sin(cam.yaw) * 2400, 240 + (i % 3) * 70, cam.z + Math.cos(cam.yaw) * 2400);
    if (cl) {
      ctx.beginPath();
      ctx.ellipse(cl.x, cl.y, 180 * cl.s, 26 * cl.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// Terrain: camera-relative quad grid, far to near. Grid is heading-aligned so
// the view ahead always resolves detail; heights come from the heightfield.
export function drawTerrain(ctx, cam, terrain) {
  const p = projector(cam);
  const proj = p;
  const hr = cam.yaw;
  const fx = Math.sin(hr), fz = Math.cos(hr);
  const rx = Math.cos(hr), rz = -Math.sin(hr);
  const ROWS = 34, COLS = 44, NEAR = 15, spanX = 3400;
  const rows = [];
  for (let i = 0; i <= ROWS; i++) {
    rows.push(NEAR * Math.pow(VIEW.far / NEAR, i / ROWS));
  }
  for (let r = rows.length - 1; r > 0; r--) {
    const d0 = rows[r - 1], d1 = rows[r];
    for (let c = 0; c < COLS; c++) {
      const l0 = (c / COLS - 0.5) * spanX;
      const l1 = ((c + 1) / COLS - 0.5) * spanX;
      const wx00 = cam.x + fx * d0 - fz * l0, wz00 = cam.z + fz * d0 + fx * l0;
      const wx10 = cam.x + fx * d0 - fz * l1, wz10 = cam.z + fz * d0 + fx * l1;
      const wx01 = cam.x + fx * d1 - fz * l0, wz01 = cam.z + fz * d1 + fx * l0;
      const wx11 = cam.x + fx * d1 - fz * l1, wz11 = cam.z + fz * d1 + fx * l1;
      const h00 = terrain.height(wx00, wz00), h10 = terrain.height(wx10, wz10);
      const h01 = terrain.height(wx01, wz01), h11 = terrain.height(wx11, wz11);
      const p00 = proj(wx00, h00, wz00), p10 = proj(wx10, h10, wz10);
      const p01 = proj(wx01, h01, wz01), p11 = proj(wx11, h11, wz11);
      if (!p00 || !p10 || !p01 || !p11) continue;
      const dist = (d0 + d1) / 2;
      const hAvg = (h00 + h10 + h01 + h11) / 4;
      const slope = (Math.abs(h00 - h11) + Math.abs(h10 - h01)) / (dist * 0.05);
      ctx.fillStyle = fogged(terrain.colorAt(hAvg, slope), dist);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Convenience: world position of a camera-space (lateral, dist) sample + height.
function pt(proj, terrain, cam, fx, fz, lat, dist) {
  const wx = cam.x + fx * dist - fz * lat;
  const wz = cam.z + fz * dist + fx * lat;
  return proj(wx, terrain.height(wx, wz), wz);
}

// The home runway: asphalt strip, centre dashes and threshold bars.
export function drawRunway(ctx, proj) {
  const corners = [
    [RUNWAY.x0, RUNWAY.z0], [RUNWAY.x1, RUNWAY.z0],
    [RUNWAY.x1, RUNWAY.z1], [RUNWAY.x0, RUNWAY.z1],
  ].map(([x, z]) => proj(x, RUNWAY.elevation, z));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = fogged(COLORS.runway, (RUNWAY.z0 + RUNWAY.z1) / 2);
  poly(ctx, corners);
  ctx.fill();
  // centreline dashes
  ctx.fillStyle = fogged(COLORS.stripe, (RUNWAY.z0 + RUNWAY.z1) / 2);
  for (let z = 20; z < RUNWAY.z1; z += 60) {
    const a = proj(-2, 0.2, z), b = proj(-2, 0.2, z + 30), c = proj(2, 0.2, z + 30), d = proj(2, 0.2, z);
    if (a && b && c && d) { poly(ctx, [a, b, c, d]); ctx.fill(); }
  }
}



export const FLIGHT_SPEED_NORM = 60;

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

let camX = 0, camY = 0, camZ = 0;
export function setCamRef(x, y, z) { camX = x; camY = y; camZ = z; }

// The mission rings: gold for the next one, brass for the rest.
export function drawRings(ctx, proj, mission, time) {
  mission.rings.forEach((ring, i) => {
    if (ring.passed) return;
    const R = MISSION.ringRadius;
    const dist = Math.hypot(ring.x - camX, ring.y - camY, ring.z - camZ);
    if (dist > VIEW.far) return;
    ctx.lineWidth = 5;
    ctx.strokeStyle = fogged(i === mission.next ? COLORS.ring : '#9a7b1e', dist);
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const th = k / 24 * Math.PI * 2;
      const wx = ring.x + Math.cos(th) * R;
      const wy = ring.y + Math.sin(th) * R * 0.28;
      const wz = ring.z + Math.sin(th) * R * 0.15;
      const q = proj(wx, wy, wz);
      if (!q) return;
      if (k === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.stroke();
    if (i === mission.next) {
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = COLORS.ring;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  });
}

// The aircraft in frame: fuselage, wings, tail and a spinning prop disc,
// with a soft shadow on the terrain below it.
export function drawAircraft(ctx, proj, a, time) {
  const hr = a.heading * Math.PI / 180;
  const c = proj(a.x, a.y - 2.5, a.z);
  if (!c) return;
  const u = 34; // fixed silhouette size: the chase camera keeps the aircraft constant in frame
  const sh = proj(a.x, a.groundY ?? 0, a.z);
  if (sh) {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#1e2a16';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, 28 * sh.s, 12 * sh.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(-a.roll * 0.7);
  // prop disc
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#888';
  ctx.beginPath();
  ctx.ellipse(u * 2.1, 0, u * 0.12, u * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // tail fin
  ctx.fillStyle = COLORS.aircraftDark;
  poly(ctx, [{ x: -u * 1.6, y: -u * 0.2 }, { x: -u * 1.9, y: -u * 1.1 }, { x: -u * 1.9, y: u * 0.2 }, { x: -u * 1.2, y: u * 0.15 }]);
  ctx.fill();
  // wings
  ctx.fillStyle = COLORS.aircraft;
  poly(ctx, [{ x: u * 1.7, y: u * 0.15 }, { x: -u * 1.5, y: u * 0.15 }, { x: -u * 1.15, y: u * 0.6 }, { x: u * 1.2, y: u * 0.6 }]);
  ctx.fill();
  // fuselage
  poly(ctx, [{ x: u * 2.1, y: u * 0.05 }, { x: -u * 2.2, y: u * 0.28 }, { x: -u * 1.4, y: -u * 0.32 }]);
  ctx.fill();
  // canopy
  ctx.fillStyle = '#bcd8e8';
  ctx.beginPath();
  ctx.ellipse(-u * 0.2, -u * 0.22, u * 0.5, u * 0.24, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
