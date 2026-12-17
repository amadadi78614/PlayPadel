# PlayPadel implementation status

Brief: PlayPadel Elite v3.0 (53 sections). This file is the tracker across sessions.

## Build facts (verified)
- Source of truth: `src/parts/*` (JS parts, head.html, body.html). `src/build.py` concatenates them into `src/padel-doubles-3d.html`; `src/make_web.py` writes the PWA to `web/` (index.html, sw.js, manifest, models, loaders).
- Android: `app/www` is a copy of `web/index.html`; GitHub Actions builds the APK on push to `main` (release tag `beta`).
- Website: `/play/` on lowveldpadel.co.za is a **copy** of `web/` committed into `amadadi78614/nomz_LPCapture/public/play`. It does not update by itself.
- Service worker: network-first for index.html, versioned cache per build hash, `skipWaiting` → a fixed build reaches players on their next load.
- Never edit `web/index.html` or `app/www` by hand: rebuild from parts.

## Phase status
| Phase | Status |
|---|---|
| 0 Discovery | Done for P0 scope: build traced, P0 defects verified in source and in a running build |
| 1 Critical engine repairs | Done (P0-01 to P0-08), live on lowveldpadel.co.za/play since 17 Dec (PlayPadel PR #10) |
| 1b Shared scoring engine | Done in branch `scoring-engine` (P1-01) |
| 2–10 | Not started |

## Tests
- `node tests/p0_regression.js [url]`: 41 checks (timers × 5 frame rates × 5 effects, pause, restart, NaN, 5 full auto matches through the real frame loop at 30/60/144 fps, score validity, feedback flow, retire confirm, settle-once).
- `node tests/webgl_fail.js [url]`: 5 checks (no-WebGL screen, low-graphics retry, context loss).
- Serve `web/` locally first: `cd web && python3 -m http.server 8765`.
- `node tests/scoring.test.js`: 33 unit tests (deuce chains, advantage, golden point, 2-2, 3-2, 3-3, 4-2, 4-3, tie-breaks incl. 17-15, six-game 6-4/7-5/7-6, tie-break serve rotation, no points after match end, 20 000 simulated matches).
- `node tests/championship.test.js`: 10 championship runs across all four tiers (win, lose in each round, retire), bracket scores, titles, prize money, settle-once.
- All tests are automated Chromium + SwiftShader. They prove the code paths, not device performance or enjoyment.

## Next unfinished requirements (in order)
1. Deploy the scoring engine (needs owner approval). P0 fixes are live since 17 Dec.
2. P1-03: explicit match states with valid transitions.
3. P1-02: fixed-step player/AI update.
4. Section 32 SEO metadata for /play/.
5. Section 22 interactive tutorial.
