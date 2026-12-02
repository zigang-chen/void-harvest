# Void Harvest v3 — notes

Target: make.fun best-arcade-game round 3 (closes 2026-12-02 22:00 CST).
v2 ranked #438 / 5,768 in round 2 — v3 is a visual-first upgrade plus one
gameplay headline, built for blind pairwise screenshot judging.

## Gameplay headline (the one new thing): BOSS WAVES

Every 5th wave is a boss wave. The **VOID MAW** enters from the top centre:
a twelve-spiked crimson sun with a gold heart and a turning orbit ring,
30 hull, slow chase, and it sheds 2 shardlings every 5 seconds while alive.
It has its own gold health bar under the score (plus a health ring around
the body). Ramming it hurts *you*, never it — only bullets dent it.
Killing it pays 500 base points (× combo), drops 3 cores plus a guaranteed
power-up, and fires the biggest burst in the game. Boss waves get their own
`BOSS WAVE N` banner and a red flash on entry.

## Visual upgrades

- **Brighter neon palette**: deeper void background (`#05081a`) with a
  brighter violet-blue heart; hotter dart red, amber splitter (now clearly
  distinct from the dart), orange shardlings; 300 stars (was 170) with
  cross-sparkles on the biggest ones; 5 nebula clouds instead of 3, all
  stronger; brighter arcade grid.
- **Enemies read at a glance**: dart = red needle with white-hot tip and
  pale outline; splitter = amber diamond with a bold white crack and glowing
  heart; shardling = small orange spark with a white heart; brute = violet
  hex with armour spikes on every vertex; boss = spiked crimson sun with
  gold core and rotating dashed ring.
- **Denser particles**: cap raised 420 → 650; engine trail embers drip off
  the ship while it moves; boss death is a 3-colour 84-particle burst.
- **Title screen rebuilt as a cover**: gradient title (cyan → sky → pink)
  with neon glow, gold eyebrow, tagline pill, four bestiary cards
  (DART 50 / SPLITTER 80 / BRUTE 150 / VOID MAW 500 with a red BOSS frame),
  clean controls lines, and a real gold LAUNCH button with a pulsing glow.
- **HUD**: boss health bar (gold frame, gradient fill, `hp / maxHp`) under
  the score while a boss lives; boss health ring around the boss itself.

## What did NOT change

1280×720, WASD/arrows + mouse aim + hold-to-fire, 3 hull, combo up to x5,
close-kill +50%, 3 power-ups (S/A/M), waves, scoring. No network requests,
no libraries, plain static files under `game/`.

## Demo scenes (screenshots)

`?demo=title` title cover · `?demo=play` mid-fight · `?demo=wave` wave 7
brawl · `?demo=boss` (new) wave 5 boss fight at 17/30 hull ·
`?demo=over` game-over screen.

## Verification (2026-12-02, headless Chromium)

See `V3_TESTS.md` for the full checklist and results.
