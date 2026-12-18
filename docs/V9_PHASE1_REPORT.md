# V9 Phase 1 report: performance and stability

Test build (separate from production; scores stay on the device):
https://raw.githack.com/amadadi78614/PlayPadel/db6aab2abd6a5df238e0b75b4e25d8f5a358f1f0/web/index.html
Profiler: same address with `?prof` (then `__prof.report()` in the console).

Commits on branch `v9-phase1` (on top of `prepoint-move`, PR #16): 7f98f47, db6aab2. Nothing merged, nothing deployed.

## What changed

| Area | Change | Phase |
|---|---|---|
| Crowd | 504 painted fan figures in one instanced quad mesh, arms up when cheering; was 504 capsules + 504 spheres ("bottles") | 1 (+3) |
| Draw calls | Static posts, frames, stand steps, trusses and court lines merged per material | 1 |
| Shadows | Medium and low: static shadow map drawn once; players and ball use contact shadows. High keeps live shadows | 1 |
| Garbage | Contact prediction, AI pre-swing and movement no longer allocate per simulation step | 1 |
| Quality auto-settle | Never ran (sat behind the in-match check); now settles on the menu only, as intended | 1 |
| Test builds | Online leaderboard and cloud save only on lowveldpadel.co.za and the app; TEST BUILD badge elsewhere | 1 |
| Ball trail | One tapering ribbon (0.3 s, frame-rate independent) replaces 7 spheres | 3 |
| Glass | Shader ripple at the impact point, about 0.28 s, stronger on harder hits | 3 |
| Court | One non-tiled turf texture, deeper blue, light falloff and shading along the glass | 3 |
| Sophie | Bone prefix `mixamorig2` normalised: she now animates and holds a racket | 2 |

Gameplay is unchanged: three fixed-seed matches give identical point sequences before and after (tests/same_outcome.js).
Regression suites: scoring 33/33, P0 41/41, determinism (20/60/144 fps), prepoint, skeleton binding (all three bodies) pass.

## Measurements

Sandbox measurements, Chrome with SwiftShader (software GPU). They cover CPU-side frame cost only; GPU time on a real
device is not measured here. "Mobile" is Chrome device emulation (touch, CPU slowed 4x): **not a physical phone test.**
Realistic players, medium quality, 1,200 frames per run, two runs each.

| | Before (ac46116) | After (db6aab2) |
|---|---|---|
| Triangles drawn per frame | 316,000 | 142,000 (-55%) |
| Draw calls per frame (main pass) | 157-163 | 95-99 (-40%) |
| Per-frame shadow pass (medium/low) | yes | no |
| Garbage created per game second | 9.1-9.3 MB | 6.5-6.6 MB (-29%) |
| Desktop frame CPU p50 / p95 / p99 | 1.6 / 4.4-4.5 / 6.9-7.1 ms | 1.2 / 3.3-3.4 / 6.2-6.4 ms |
| Emulated phone frame CPU p50 / p95 | 7.3-8.2 / 18.1-20.0 ms | 5.9-7.2 / 13.2-20.6 ms |
| Emulated phone frames over 16.7 ms | 82-88 of 1,200 | 26-97 of 1,200 |

The emulated-phone runs vary a lot between runs on this 2-core machine, so they show no reliable improvement either way;
the triangle, draw-call, shadow-pass and garbage reductions are exact. Raw files: tests/perf/final_*.json.

Before/after pictures at medium quality: tests/evidence/p1_compare_desktop.jpg and p1_compare_mobile.jpg.

## Difficulty test: corrected method

The old test gave its "timing" player the game's auto-positioning and a perfect clock. tests/balance_matrix.js now treats
movement and timing as separate factors: movement = auto-positioning or a scripted human mover (0.25 s reaction, position
error); assist setting on/off; timing error = press lands at ±Normal(0, σ) around the ideal moment, σ = 30 / 80 / 140 ms.
30 matches per cell; full table in tests/balance_matrix_phase1.txt.

Win % (points %), auto-positioning vs human movement, assist on:

| Level | Timing ±30 ms | ±80 ms | ±140 ms |
|---|---|---|---|
| Club, auto move | 97 (71) | 83 (58) | 33 (48) |
| Club, human move | 97 (63) | 83 (59) | 60 (53) |
| Regional, auto move | 97 (63) | 60 (52) | 17 (44) |
| Regional, human move | 80 (56) | 67 (53) | 37 (49) |
| Pro, auto move | 30 (47) | 3 (35) | 0 (30) |
| Pro, human move | 3 (35) | 3 (35) | 3 (33) |

What it shows (no balancing changes made yet):
1. Timing now carries real risk: at Club, going from ±30 ms to ±140 ms drops wins from 97% to 33%.
2. The assist setting hurts: with auto-positioning, assist off wins more at every level (Pro ±30 ms: 97% off vs 30% on).
   With assist on you take about 2.5 times as many shots (123 vs 48 a match at Pro), and lose more of them.
3. Pro is unwinnable for a human-style mover (0-3% at any timing).
4. Your own unforced errors are almost zero (0-0.5 a match): shots you reach and press never go wrong.

## Unresolved

- Backhand replacement: Mixamo needs an Adobe sign-in in Chrome; Chrome was signed out, and V9 forbids entering credentials.
- 30 small bone-texture uploads a frame with realistic players: each body part in the model files has its own skin with a
  different bind pose, so they cannot share one skeleton without re-exporting the models (Blender job for Phase 2).
- GPU time on the owner's laptop and on a real phone is still unmeasured: needs the owner's run with `?prof`.
- Balance items 2-4 above need a decision before any tuning.
