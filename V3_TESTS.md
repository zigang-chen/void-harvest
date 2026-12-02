# Void Harvest v3 — test record (2026-12-02, ~17:00 CST)

Driver: `~/workspace/makefun-work/vh_test2.mjs` — puppeteer-core against
`/opt/meta-chromium/chrome` (headless=new, 1280×720), game bundled with the
v2 `test-bundle.mjs` and injected via `page.setContent`, because this
machine's Hatch Chromium build blocks loopback navigation (Local Network
Access checks). Same code, same files — only the delivery path differs.

## Result: 23/23 checks passed, zero console errors, zero failed requests,
## zero external requests

1. page loads, title not ERR
2. mode is title
3. title backdrop has drifting shards (≥6)
4. Enter starts game
5. wave 1 started (after the 1.2s between-wave pause)
6. shooting kills enemies and scores (kills=1, score=150 in the final run)
7. power-up drop is collected and applies
8. P pauses
9. P resumes
10. wave 5 is a boss wave
11. VOID MAW spawns with 30 hull
12. boss sheds shardlings while alive (4 in 6s)
13. boss dies to bullets, pays 500+ base, drops cores (delta +1010 at
    combo x2, 8 cores on the field)
14. lethal ram ends the run
15. R restarts instantly with fresh score
16. demo=title renders READY
17. demo=play renders READY
18. demo=wave renders READY
19. demo=boss renders READY
20. demo=over renders READY
21. zero failed network requests
22. zero external requests
23. zero console errors / page errors

## Visual inspection (all 5 demo frames eyeballed)

- title: gradient title, 4 bestiary cards, gold LAUNCH button — clean.
  Fixed during review: the ★ BOSS ★ tag overlapped the boss icon ring;
  moved to a ribbon straddling the card's top edge.
- play / wave: dense neon field, distinct enemy shapes, floaters, cores,
  power-up letters, spread timer — clean.
- boss: VOID MAW with gold health ring + HUD boss bar (10/30), RISKY
  floaters, escorts — clean. Fixed during review: the "— VOID MAW —"
  label crossed the combo meter; bar moved down to y=122.
- over: SIGNAL LOST + final score + stats — clean.

Final screenshots (1280×720 JPEG, all < 256 KiB):
`screenshots-v3/1-title.jpg` (85,368 B), `2-play.jpg` (60,243 B),
`3-boss.jpg` (65,874 B), `4-gameover.jpg` (40,540 B).
Same four frames also refresh `screenshots/` (the dossier dir).
