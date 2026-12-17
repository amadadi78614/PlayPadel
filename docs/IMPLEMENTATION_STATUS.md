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
| 1 Critical engine repairs | Done in branch `elite-p0-fixes` (P0-01 to P0-08), 46 automated checks passing; **not deployed** |
| 2–10 | Not started |

## Tests
- `node tests/p0_regression.js [url]`: 41 checks (timers × 5 frame rates × 5 effects, pause, restart, NaN, 5 full auto matches through the real frame loop at 30/60/144 fps, score validity, feedback flow, retire confirm, settle-once).
- `node tests/webgl_fail.js [url]`: 5 checks (no-WebGL screen, low-graphics retry, context loss).
- Serve `web/` locally first: `cd web && python3 -m http.server 8765`.
- All tests are automated Chromium + SwiftShader. They prove the code paths, not device performance or enjoyment.

## Next unfinished requirements (in order)
1. Deploy P0 fixes (needs owner approval).
2. P1-01/P1-03: one scoring module + explicit match states.
3. P1-02: fixed-step player/AI update.
4. Section 9 test list (deuce chains, tie-break 6–6, service rotation) as unit tests.
5. Section 32 SEO metadata for /play/.
