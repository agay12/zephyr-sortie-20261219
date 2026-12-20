// Missions: the ring course out over the ridge, fuel as the decision the
// sortie turns, and the landing back on the strip that ends the run.

import { MISSION } from './config.js';
import { makeRng } from './math.js';

// Rings thread from the runway out over the hills, deterministic from seed.
export function buildRings(seed) {
  const rng = makeRng(seed + 77);
  const rings = [];
  let x = 0, z = 900;
  for (let i = 0; i < MISSION.ringCount; i++) {
    x += (rng() - 0.5) * 420;
    x = Math.max(-900, Math.min(900, x));
    z += MISSION.ringGap + rng() * 160;
    const ground = terrain.height(x, z);
    const y = Math.max(ground + 90, 110 + rng() * 120);
    rings.push({ x, y, z, passed: false, hit: false });
  }
  return rings;
}

import { terrain } from './terrain.js';

export function makeMissionState() {
  const rings = buildRings(20261219);
  return {
    rings,
    next: 0,
    fuel: MISSION.fuelStart,
    damage: 0,
    ringsPassed: 0,
    landed: false,
    landingScore: 0,
    done: false,
    verdict: null,
  };
}

// Per-frame mission update. Returns events for the renderer to flash.
export function stepMission(state, a, dt) {
  const events = [];
  if (state.done) return events;
  state.fuel -= MISSION.fuelBurn * dt * (0.4 + 0.6 * a.throttle);
  if (state.fuel <= 0 && !state.done) {
    state.done = true; state.verdict = 'fuel';
  }
  const ring = state.rings[state.next];
  if (ring) {
    const dx = a.x - ring.x, dy = a.y - ring.y, dz = a.z - ring.z;
    const dist = Math.hypot(dx, dy, dz);
    // Passed through when we cross the ring's z plane inside its radius.
    if (dist < MISSION.ringRadius && !ring.passed && !ring.hit) {
      ring.passed = true;
      state.next += 1;
      state.ringsPassed += 1;
      state.fuel = Math.min(100, state.fuel + MISSION.fuelPerRing);
    }
  } else if (!state.landed) {
    // Course complete: line up with the runway for the landing.
  }
  // Ground contact.
  const gh = terrain.height(a.x, a.z);
  if (a.y <= gh) {
    const overRunway = a.x > -22 && a.x < 22 && a.z > 0 && a.z < 620;
    if (overRunway && !state.landed && a.vSpeed > -MISSION.landingVSpeed && Math.abs(a.pitch) < 0.18) {
      state.landed = true; state.done = true;
      state.landingScore = Math.round(Math.max(0, 100 + a.vSpeed * 10));
      state.verdict = 'landed';
      events.push('touchdown');
    } else {
      state.done = true; state.verdict = 'crash';
      events.push('crash');
    }
  }
  return events;
}

function ground(x, z) { return terrain.height(x, z); }

// Distance to the next unpassed ring, for the HUD pointer.
export function nextRing(state) {
  return state.rings[state.next] || null;
}
