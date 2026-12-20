// World: the game itself — title, the flying sortie and the result states.
// stepGame advances the simulation one tick; drawGame renders a frame.
// main.js only boots the loop and hands it here.

import { FLIGHT, MISSION, VIEW } from './config.js';
import { makeAircraft, stepAircraft } from './aircraft.js';
import { makeMissionState, stepMission } from './missions.js';
import { terrain } from './terrain.js';
import { updateCamera, projector, drawSky, drawTerrain, drawRunway, drawRings, drawAircraft, setCamRef } from './render.js';
import { drawHud, drawHeading } from './hud.js';
import { banner } from './hud.js';
import { readInput, isDown } from './input.js';

export const PHASE = { TITLE: 'title', FLY: 'fly', RESULT: 'result' };

export function makeGame() {
  const game = {
    phase: PHASE.TITLE,
    a: makeAircraft(),
    cam: null,
    mission: makeMissionState(),
    time: 0,
    flash: [],
  };
  game.cam = cameraFor(game.a);
  game.a.groundY = terrain.height(game.a.x, game.a.z);
  return game;
}

function cameraFor(a) {
  return { x: a.x, y: a.y + 10, z: a.z - 26, yaw: a.heading * Math.PI / 180, pitch: 0, yOff: 0 };
}

function relaunch(game) {
  game.a = makeAircraft();
  game.mission = makeMissionState();
  game.phase = PHASE.FLY;
  game.time = 0;
}

export function stepGame(game, dt) {
  const a = game.a;
  game.time += dt;

  if (isDown('Enter')) {
    if (game.phase !== PHASE.FLY) {
      game.a = makeAircraft();
      game.mission = makeMissionState();
      game.phase = PHASE.FLY;
    }
  }

  if (game.phase === PHASE.TITLE) {
    // A gentle scripted pass so the title screen still shows a living world.
    a.throttle = 0.6;
    stepAircraft(a, { pitch: 0, roll: Math.sin(game.time * 0.3) * 0.12, throttle: 0 }, dt);
    if (a.z > 1600) game.a = makeAircraft();
    a.groundY = terrain.height(a.x, a.z);
  } else {
    const input = readInput();
    stepAircraft(a, input, dt);
    if (game.phase === PHASE.FLY) {
      const evts = stepMission(game.mission, a, dt);
      if (game.mission.done) game.phase = PHASE.RESULT;
    }
    a.groundY = terrain.height(a.x, a.z);
  }
  updateCamera(game.cam, a, dt);
}

export function drawGame(ctx, game) {
  const cam = game.cam;
  setCamRef(cam.x, cam.y, cam.z);
  drawSky(ctx, cam);
  drawTerrain(ctx, cam, terrain);
  const proj = projector(cam);
  drawRunway(ctx, proj);
  drawRings(ctx, proj, game.mission, game.time);
  drawAircraft(ctx, proj, game.a, game.time);
  if (game.phase === PHASE.TITLE) {
    drawHeading(ctx, game.a);
    banner(ctx, "ZEPHYR SORTIE '26",
      '8 rings over the ridge, then land on the strip · W/S throttle · arrows fly · ENTER launch',
      '#ffd54a');
  } else {
    drawHud(ctx, game.a, game.mission, game.time);
  }
}
