# Saltwind Post

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/morgy-stack/saltwind-post/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/morgy-stack/saltwind-post/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An entry in make.fun's [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) bounty.

A cosy open world delivery game for the browser. You are Wren Alder, the new courier of the Saltwind Isles: six islands
joined by causeways, rope bridges and a wading shoal. Collect letters at the red post boxes, choose a way across, and
deliver before the clock runs out.

- **Travel** on foot, on a three-wheeled post scooter, in the mail boat, or hanging from the letter kite:
  leap from a height or hop into an updraft, then dive, float and circle your way across.
- **Choose a route.** The road suits the scooter and fragile parcels. The foot shortcut crosses bridges, cliffs and the
  shoal, and leaving the scooter behind for a whole trip earns a walker's bonus.
- **Discover** six great landmarks, five addresses and ten hidden stamp stones. Finds lift the cloud from the map, fill
  your stamp book and unlock fast travel.
- **Spend coins** on a tuned engine, a bigger satchel, springy boots and wool padding.

## Play

Needs Node 22: `node serve.ts`, then open http://localhost:8080. Nothing is loaded from the network.

| Key | Does | Key | Does |
| --- | --- | --- | --- |
| W A S D | walk, ride, sail | M | map and fast travel |
| Shift | sprint | R | swap road and shortcut |
| Space | jump, or brake | T | open a post box |
| Drag, Q E | look around | B | stamp book |
| F | scooter or boat | Tab | next parcel |
| H | whistle for the scooter | N | sound |
| G | open or fold the letter kite | P, Esc | pause |

## Working on it

- `tools/capture.sh 8080` retakes the screenshots in `shots.json` from the game's own `?shot=` scenes.
- `node tools/playtest.mjs 8080` plays deliveries by keyboard in headless Chrome (needs `playwright-core`).
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in files.

All models, maps, stamps and sounds are made in code. The one library is three.js (MIT), vendored in `game/vendor/`.
