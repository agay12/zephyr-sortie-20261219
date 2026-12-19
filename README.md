# ZEPHYR SORTIE '26

A chase-view flight game for the [make.fun best-flight-game bounty](https://make.fun/bounty/best-flight-game-20261219-1200). Fly a prop sortie over a deterministic dusk terrain: thread 8 rings across the ridge, watch the fuel gauge (rings refund fuel), then line up and land on the home strip. Banked turns trade altitude for speed; below stall the nose drops.

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/agay12/zephyr-sortie-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/agay12/zephyr-sortie-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

## Play

Static files, no build step, no network:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome (or serve it with any static server). Keyboard and mouse:

- `W` / `S` — throttle up / down
- `←` `→` (or `A` `D`) — bank and turn
- `↑` `↓` — pitch
- `ENTER` — launch / restart

HUD: altitude, speed, heading tapes, artificial horizon, throttle bar, fuel and damage, next-ring pointer.

## Layout

- `game/` — the playable game, plain ES modules, no build step, fully offline
- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json` via the unchanged `vendor/makefun-game.ts`)
- `screenshots/` — real renders of the game in headless Chromium
- `serve.ts` — tiny local static server for play-testing

## License

MIT — see [LICENSE](LICENSE).
