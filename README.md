# STARLANTERN — Deep Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/MARUGAMIII/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/MARUGAMIII/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **SSV Pale Lantern** out of Lantern Anchorage into a seeded
sector of named worlds: verdant and ocean planets, mirror deserts, crystal spires,
ringed gas giants, waystations, silent derelicts, signal anomalies and old survey
beacons. Scan unknown worlds with a ping that answers in names, land for samples,
scoop volatiles from ice worlds, salvage fuel from derelicts, and read the discovery
log as it fills. Fuel makes every route a decision and the rich worlds are the far
ones — chart **12 worlds**, then bring the chart home before the tank or the hull
gives out.

## How to play

- **W / ↑** thrust · **A/D** turn · **Shift** boost · **S** reverse · **X** brake
- **Space** scan ping · **E** land / dock (slow down first) · **M** star chart
- **Mouse:** hold to fly toward the cursor, click a scanned world to set a waypoint,
  wheel to zoom. On the star chart, click a world to plot a course.
- **P** pause · **0** mute · **R** restart · **1–4** pick a landing choice
- Gravity wells bend your route, asteroid fields scar a fast hull, and hazard
  weather (radiation, storms, acid rain) worries you close to dangerous worlds.
  Waystations refuel, repair and buy samples; every landing offers one real choice.

## Run it

Static files, no build step, no network requests. Serve the game folder:

```sh
node serve.ts
# then open the printed local address in a desktop browser
```

Hand-in check (copies `game/` and `screenshots/` out and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; all art is canvas, all sound is WebAudio synth
- `game/src/galaxy.js` — seeded sector generation: worlds, hazards, asteroid fields
- `game/src/ship.js` — thrust, drift, gravity, scrapes, scan pulse
- `game/src/discoveries.js` — what landings find and the choices they offer
- `game/src/render.js` — nebulae, living planets, stations, the ship
- `game/src/hud.js` — resource rail, discovery log, minimap, star chart, screens
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|chart|discovery|end&seed=1`)
- `main.ts` — hand-in program; `vendor/makefun-game.ts` is the kit library, unchanged

MIT licensed; see `LICENSE`.
