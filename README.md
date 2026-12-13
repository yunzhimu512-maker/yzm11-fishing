# Stillwater

A quiet morning on a mountain lake, made into a complete fishing game. Aim with the mouse, hold to charge the cast, release, then read the fish and reel it in. Every catch is weighed, priced and logged in the day's ledger, and the tackle shack sells a better rod, a heavier line and finer lures with what the day earns.

It runs in a desktop browser from its own files, offline, with no build step and no network request.

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yunzhimu512-maker/stillwater/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yunzhimu512-maker/stillwater/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

> If you fork or rename this repository, update the two `yunzhimu512-maker/stillwater` paths in the badge URLs above to the repository's actual owner and name.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open that address in desktop Chrome. `node serve.ts --port 8081` picks another port.

## The game

- **Cast** — point with the mouse, hold to charge power, release to throw. A weak tap drifts; a full cast flies straight.
- **Spots and times** — the lake has five named spots, shallow to deep, and the day runs from first light to last. Each species prefers its own water and hour.
- **Hook** — the bobber twitches, then dunks. Strike while it is under, or the fish is gone.
- **Fight** — hold to reel, but ease off when the fish pulls. The line's break point is marked; a taut line under a hard pull snaps. Bring it close and tired to lift it out.
- **Ledger and shop** — every catch is logged with its weight and value. The tackle shack spends today's earnings on a longer rod, a heavier line and lures that tempt rarer fish.

Nine species, each with its own look: bluegill, perch, bass, brown and rainbow trout, walleye, pike, channel catfish, and the rare ghost carp.

## Layout

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — make.fun's kit library, unchanged.
- `game/` — the static game, plain ES modules and canvas, no library and no network.
- `screenshots/` — four renders of the game's own code: the cover (a fish on the line), the cast, a landed catch, and the day's ledger.

## License

MIT — see [LICENSE](LICENSE).
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yunzkimu512-maker/yzm11-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yunzhimu512-maker/yzm11-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![foundation](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
