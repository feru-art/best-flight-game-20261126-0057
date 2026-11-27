# Skyward Sorties — best-flight-game-20261126-0057

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/feru-art/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/feru-art/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A small original flight game for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261126-0057).
Fly a little prop plane over an island in a chase or cockpit view: steer with
the mouse or arrow keys, throttle with Shift/Control, fly the target rings,
watch fuel and damage, and land on the home runway. Five sorties (Coast Rings,
Alpine Landing, Sunset Drop, Island Tour, Dawn Patrol) share one island with
different goals, handling and light.

## Run

Serve the game folder with any static HTTP server and open it in a desktop
browser, for example:

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080. Controls: mouse or arrow keys steer,
Shift/Control throttle, Space brakes, C toggles cockpit view, R restarts the
sortie, keys 1-5 switch sorties.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
