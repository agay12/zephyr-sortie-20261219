// Staged scenes: ?shot=title|play|rings|runway with &seed=N puts the sortie
// in a deterministic state so the screenshots reproduce exactly. Each scene
// steps the world to a known moment before the shot fires.

import { makeAircraft, stepAircraft } from './aircraft.js';
import { makeMissionState } from './missions.js';
import { terrain } from './terrain.js';

const SCENES = {
  title: { phase: 'title', seed: 1 },
  play: { phase: 'fly', seed: 1, pose: { x: 0, y: 150, z: 500, heading: 0, pitch: 0, throttle: 0.7 } },
  rings: { phase: 'fly', seed: 1, pose: { x: 260, y: 420, z: 1500, heading: 24, pitch: 0.06, throttle: 0.9 }, passRings: 2, steps: 1 },
  runway: { phase: 'fly', seed: 1, pose: { x: 0, y: 120, z: -520, heading: 0, pitch: -0.05, throttle: 0.45 }, passRings: 6, steps: 1 },
};

export function stageScene(game, params) {
  const scene = SCENES[params.get('shot')] || SCENES.title;
  const a = game.a;
  const seed = Number(params.get('seed') || scene.seed || 1);
  if (scene.pose) {
    Object.assign(a, makeAircraft(), scene.pose);
    a.groundY = terrain.height(a.x, a.z);
    game.mission = makeMissionState();
    if (scene.passRings) {
      for (let i = 0; i < scene.passRings; i++) {
        game.mission.rings[i].passed = true;
      }
      game.mission.next = scene.passRings;
      game.mission.ringsPassed = scene.passRings;
    }
  }
  game.phase = scene.phase;
  return scene;
}

export function isShotMode(params) {
  return params.has('shot');
}
