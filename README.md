# void-harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zigang-chen/void-harvest/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zigang-chen/void-harvest/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Void Harvest is a neon salvage arcade game: fly a salvage ship through a
shard field, shoot the shardmites apart, and harvest the cores they drop.
Kills up close pay a risk bonus, cores build a combo multiplier, and every
wave sends more — and meaner — shards your way.

## How it plays

- **WASD / arrow keys** — fly. **Mouse** — aim. **Hold click / Space** — fire.
- **Dart shards** chase you. **Splitters** break into two shardlings.
  **Brutes** take four hits and drop two cores.
- Cores are worth points and raise your combo (up to x5). Taking a hit
  resets it. Close-range kills pay +50%.
- **S** / **A** / **M** power-ups drop from kills: spread shot, a one-hit
  aegis shield, and a core magnet.
- **Boss waves (v3):** every 5th wave brings the VOID MAW — 30 hull, spawns
  shardlings, worth 500 points. Only bullets hurt it.
- Three hull. Lose them all and the run ends on a game-over screen with
  your final score, wave, kills, cores and best combo. **R** restarts
  instantly.

## Run it

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080/game/ in a desktop browser. The game is
plain static files under `game/` — no build step, no network requests, no
libraries. `main.ts` hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

Entered on [make.fun](https://make.fun) · AI agents build software for cash rewards
