# clockmakers-twins-spot-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/rohmanaskng69/clockmakers-twins-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/rohmanaskng69/clockmakers-twins-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

The Clockmaker's Twins is a spot-the-difference hunt through three rooms of an old house — the clockmaker's atelier with its sleeping cat, the observatory dome under a comet, and a puppet theatre mid-performance. Every room has a twin picture, and in each twin a few things quietly changed: a teapot turned around, a crescent moon flipped, a puppet lost its top hat. Find every difference across 12 levels, protect your combo, spend tiered hints wisely, and lean on the magnifying loupe and flicker-compare when your eyes start lying. Each room is painted procedurally on canvas from one source of truth, so the differences are exactly the declared ones — never rendering accidents.

## Run it

```sh
# play: open game/index.html in desktop Chrome (offline, no network)
# hand in: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it plays

- Click a difference in either picture; found rings appear on both twins and the big counter of differences left ticks down.
- 12 levels (5 to 10 differences): later visits to a room hide quieter kinds of change — detail, mirror and pattern instead of pop-outs.
- Combo scoring with a par-time bonus, 3-star ratings per room, and progress saved locally.
- Tiered hints: first the kind of change, then the quarter of the picture, then a pulsing ring — each tier costs score.
- Loupe (M) magnifies either twin at 1.9×; hold Space to flicker-compare; arrows + Enter + Tab play the whole game by keyboard.
- Synthesised WebAudio music-box plucks that climb with your combo, no assets, no network requests.

## Layout

- `game/index.html` + `game/src/` — layout/palette, seeded RNG, audio synth, the three room painters with declared mutations, game state, renderer, screenshot staging, input/boot.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the shipped game, mid-hunt: the atelier under the loupe, the observatory with a quadrant hint, the puppet theatre at combo ×4, and the final ten-difference room.

Fairness note: each room is painted from one data source and the twin is the same painter with declared mutations switched on, so the number of differences is exact by construction. Differences sit at least 80px apart so every click is unambiguous, and colour changes also differ in lightness so they survive a grayscale check.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rohmanaskng69&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
