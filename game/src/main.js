// Boot: canvas, fixed-timestep loop, the staged screenshot hook, and the
// HUD title. This is the page's single entry point.

import { makeGame, stepGame, drawGame } from './world.js';
import { attachInput } from './input.js';
import { stageScene } from './shots.js';
import { VIEW } from './config.js';

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  attachInput(canvas);

  const params = new URLSearchParams(location.search);
  const game = makeGame();
  const shotMode = params.has('shot');
  if (shotMode) stageScene(game, params);

  // In shot mode the world advances a fixed number of settle ticks to a
  // deterministic frame, then reports SHOT_READY for the screenshot runner.
  if (shotMode) {
    const settle = Number(params.get('settle') || 60);
    let settled = 0;
    const steady = setInterval(() => {
      settled += 1;
      if (settled < settle) stepGame(game, 1 / 60);
      if (settled >= settle) {
        clearInterval(steady);
        drawGame(ctx, game);
        document.title = 'SHOT_READY';
      }
    }, 16);
    return;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepGame(game, dt);
    drawGame(ctx, game);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

boot();
