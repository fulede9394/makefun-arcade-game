# Ember Courier

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/fulede9394/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/fulede9394/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Pilot a courier skiff through a drifting asteroid field and deliver the glow.
Grab the amber parcels, chain pickups for a combo multiplier, and dodge the
rocks — one rule learned in ten seconds, a hundred waves to master.

## How to play

- **Collect parcels** — each glowing parcel is worth 50 points times your
  combo multiplier (up to x8). Pickups chained within 3 seconds raise the
  combo; letting it lapse resets it to x1.
- **Risk pays** — graze a rock without touching it for a **NEAR MISS +25**
  bonus, and grab a parcel with a rock close by for a **RISKY** bonus.
- **Dodge everything else** — rocks smash your skiff, mine-drones (from
  Wave 3) drift toward you and detonate on contact. You have 3 lives.
- **Waves escalate** — every wave needs more parcels, spawns rocks faster,
  and adds more mine-drones. Clear a wave to see the next one announced.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Steer the skiff |
| Mouse | The skiff chases the pointer |
| Space or click | Launch / start |
| R or click (after game over) | Instant restart |
| M | Mute sound |

The game runs from static files only: serve `game/` with any static server
and open `game/index.html` in desktop Chrome. No network requests, no
libraries — all art is drawn on canvas and all sounds are synthesized with
WebAudio.

## Screenshots

![Ember Courier title screen](screenshots/1-start.jpg)
![Ember Courier mid-play](screenshots/2-play.jpg)
![Ember Courier intense action](screenshots/3-action.jpg)
![Ember Courier game over](screenshots/4-over.jpg)

## Structure

- `game/src/config.js` — tuning numbers and wave table
- `game/src/rng.js` — seeded random numbers (deterministic replays)
- `game/src/input.js` — keyboard + mouse input
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/world.js` — skiff, parcels, rocks, mine-drones, waves, scoring
- `game/src/render.js` — canvas drawing and HUD
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|action|over`)
- `game/src/main.js` — game loop and screen state machine
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
