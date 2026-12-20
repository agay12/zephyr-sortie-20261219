// The aircraft: arcade flight model with throttle, pitch, roll and a banked
// turn. Speed is traded against climb; below stall speed the nose drops.

import { clamp, wrapAngle } from './math.js';
import { FLIGHT } from './config.js';

export function makeAircraft() {
  return {
    x: 0, y: FLIGHT.startAltitude, z: -200,
    pitch: 0, roll: 0, heading: 0,
    speed: FLIGHT.startSpeed,
    throttle: 0.65,
    vSpeed: 0,
    alive: true,
  };
}

// One integration step, dt in seconds. input is {pitch, roll, throttle} in [-1, 1].
export function stepAircraft(a, input, dt) {
  a.throttle = clamp(a.throttle + input.throttle * FLIGHT.throttleRate * dt, 0, 1);
  const targetSpeed = FLIGHT.speedMin + a.throttle * (FLIGHT.speedMax - FLIGHT.speedMin);
  a.speed += (targetSpeed - a.speed) * 0.55 * dt;

  a.roll = clamp(a.roll + input.roll * FLIGHT.rollRate * dt, -1.4, 1.4);
  if (input.roll === 0) a.roll *= Math.pow(0.4, dt); // wings level themselves
  const pitchDeflect = input.pitch;
  a.pitch = clamp(a.pitch + pitchDeflect * FLIGHT.pitchRate * dt, -0.75, 0.75);
  if (pitchDeflect === 0) a.pitch *= Math.pow(0.25, dt);

  // Banked turn: rolled wings swing the heading, inverted roll lifts the nose.
  a.heading += -a.roll * FLIGHT.yawFromRoll * dt * Math.min(1, a.speed / 80);
  a.pitch += -a.roll * a.roll * 0.04 * dt; // banked wings pitch the nose down a touch

  // Stall: too slow and the nose falls.
  if (a.speed < FLIGHT.stallSpeed) a.pitch -= (FLIGHT.stallSpeed - a.speed) * 0.004 * dt * 60 / 60;

  const climb = a.pitch * FLIGHT.climbPerSpeed * a.speed;
  a.speed -= Math.max(0, climb) * 0.06 * dt;
  a.speed += FLIGHT.gravity * Math.sin(-a.pitch) * 0.25 * dt;
  a.speed = clamp(a.speed, 0, FLIGHT.speedMax);
  if (a.speed < FLIGHT.stallSpeed) a.pitch -= (FLIGHT.stallSpeed - a.speed) * 0.01 * dt;

  const hr = a.heading * Math.PI / 180;
  const fwd = Math.cos(a.pitch) * a.speed;
  a.x += Math.sin(hr) * fwd * dt;
  a.z += Math.cos(hr) * fwd * dt;
  a.y += climb * dt - FLIGHT.gravity * 0.12 * dt * (1 - clamp(a.speed / FLIGHT.stallSpeed, 0, 1));
}

// Terrain height under the aircraft — the crash and scrape test.
export function groundClearance(a, terrain) {
  return a.y - terrain.height(a.x, a.z);
}

export function speedKnots(a) {
  return Math.round(a.speed * 2.4); // display units
}
