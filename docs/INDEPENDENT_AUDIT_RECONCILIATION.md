# Independent audit reconciliation (brief v4, audit of v0.9-beta+3d02c90)

Branch: `v4-engineering`. Every row was re-checked in this session; "Evidence" names the test that proves it.
Tests run in Chromium + SwiftShader (software WebGL) on a 2-core cloud container: they prove code paths and resource behaviour, not real-device frame rates or human enjoyment.

| # | Audit finding | Status now | Root cause | Correction | Evidence |
|---|---|---|---|---|---|
| 6.1 | Hitstop / slow-motion timers | Preserved, re-verified | (fixed 17 Dec) decrement swallowed by a comment | `tickEffects()` now runs inside the fixed 1/120 s step | `tests/p0_regression.js` 41/41 after the timing rewrite |
| 6.2 | WebGL failure handling | Preserved, re-verified | — | — | `tests/webgl_fail.js` 5/5 (no WebGL, low-graphics retry, context loss/restore) |
| 6.3 | Feedback must never retire | Preserved, re-verified | — | — | `tests/p0_regression.js` feedback flow; network failure and mock-submit cases **not yet tested** |
| 6.4 | Championship scoring | Preserved | — | shared `SCORING` engine | `tests/scoring.test.js` 33/33, `tests/championship.test.js` 10/10 |
| 6.5 | Retirement rewards | Preserved | — | retirement earns only played-point XP; 0 prize | `tests/championship.test.js` (retire in final: +15 coins = one earlier win, no prize) |
| 7 | **Page crashed after 29 matches** | **Root cause found and fixed** | Each realistic-player rebuild cloned skeletons; three.js gives every skeleton a GPU bone texture and they were never freed: **+30 GPU textures per rebuild, ~60 per match** (6,052 after 100 matches). Also: shared Mixamo textures and the shared contact-shadow texture were being disposed on every rebuild | `disposeModel()` disposes the clone's skeletons and animation mixer; explicit ownership (`userData.shared`) so shared assets are never disposed | `tests/memory_profile.js`: 100 matches, textures flat at 52 (was 112 → 6,052), see MEMORY_PROFILING_REPORT.md |
| 8 | **Different results at different frame rates** | **Fixed** | (a) only the ball used a fixed step; players, AI, timers used frame time; (b) gameplay and cosmetics shared `Math.random`; (c) per-match state (accumulators, player timers, ball, input) carried over between matches; (d) `dt` capped at 50 ms dropped time on slow devices | Whole simulation now steps at fixed 1/120 s with a bounded accumulator (≤0.25 s catch-up, ≤30 steps/frame); gameplay RNG is a seeded stream (`RNG.game`, seeded per match, `ctx.seed` for replays); cosmetic effects keep `Math.random`; full transient reset in `startMatch()` | `tests/determinism.test.js` 27/27: identical scoring at 5, 10, 15, 20, 30, 45, 60, 90, 120, 144 fps, fluctuating 20–144 fps and 0.4 s stalls, two seeds |
| 9 | Button spam wins 50% at Club | **Open** | not yet investigated | — | player agents A–G not yet built |
| 10 | AI partner sustains rallies alone | **Open** | not yet investigated | — | contribution metrics not yet built |
| 12 | Early serve tap silently ignored (400 ms) | **Fixed** | `myServeReady()` rejected taps < 400 ms after the prompt; Pro serve button had a 500 ms guard | a touch that starts after the prompt (50 ms tolerance) is accepted at once; a finger already down from the previous point is ignored | `tests/serve_timing.test.js` 13/13 with real touch input: 0–750 ms all accepted, held finger ignored, rapid taps never fault (one earlier run had one unexplained failure; 3 reruns clean) |
| 32 | `<title>PlayPadel</title>` | **Fixed in branch** | title sat in the body; generic metadata | Title, description, canonical, Open Graph, Twitter card, VideoGame JSON-LD (no ratings or counts), `<noscript>` description; manifest no longer claims "world rankings" | built `web/index.html` (validation against Google's Rich Results Test still to do) |

## Found during this cycle (not in the audit)
- My own test scripts twice had code swallowed by an end-of-line comment, the same defect class as 6.1. The game sources are scanned (0 remaining); test files are now syntax-checked with `node --check`.
- A long blocking test loop can stop the browser delivering `webglcontextlost`, after which three.js throws while compiling a shader. That is how a test harness can "crash" a page that real frames would not. The played-match profile now yields to the browser every 120 steps.
