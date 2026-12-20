// ZEPHYR SORTIE '26 — tuning constants. One clear job: every number the flight
// model, terrain, camera and HUD read lives here so a tweak never hunts the code.

export const VIEW = {
  width: 1280,
  height: 720,
  fov: 620,            // pixels per world unit at 1 unit distance
  far: 5200,           // draw distance in world units
  fogStart: 2600,      // distance where terrain fades into the sky band
};

// Chase camera: parked behind and above the aircraft, easing toward it.
export const CAMERA = {
  back: 26,
  up: 9,
  lag: 0.085,          // fraction of the gap the camera closes each frame
  lookahead: 140,      // how far ahead of the nose the camera aims
};

// Arcade flight model. z is forward, x is right, y is up.
export const FLIGHT = {
  speedMin: 30,
  speedMax: 150,
  throttleRate: 0.55,   // speed units per second at full stick
  pitchRate: 1.05,      // radians per second at full deflection
  rollRate: 2.1,
  yawFromRoll: 0.9,     // bank the wings and the nose swings
  climbPerSpeed: 0.55,  // how strongly nose-up trades speed for altitude
  stallSpeed: 38,       // below this the nose drops
  gravity: 9.0,
  startSpeed: 85,
  startAltitude: 120,
  startHeading: 0,      // degrees, 0 = north = +z
};

// The sortie: fly the rings in order, then line up and land on the runway.
export const MISSION = {
  ringCount: 8,
  ringRadius: 26,
  ringGap: 380,
  fuelStart: 100,
  fuelBurn: 0.35,       // percent per second at full throttle
  fuelPerRing: 9,       // a ring refunds fuel — the sortie is a decision
  crashDamage: 100,     // one hard hit ends the sortie
  scrapeDamage: 22,     // clipping a ring post
  landingVSpeed: 6,     // max descent rate for a clean touchdown
};

export const COLORS = {
  skyTop: '#1c3a6e',
  skyLow: '#f4b876',
  haze: '#c9d6df',
  grass1: '#5d7a3a',
  grass2: '#6f8a45',
  rock: '#8a7f6d',
  snow: '#eef2f4',
  water: '#2f6d8e',
  runway: '#4c4f55',
  stripe: '#e8e4d8',
  aircraft: '#d9502a',
  aircraftDark: '#7a2812',
  ring: '#ffcf3f',
};
