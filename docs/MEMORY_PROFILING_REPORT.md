# Memory profiling report (brief v4 §7)

Environment: Chromium (Playwright) + SwiftShader software WebGL, 2-core / 8 GB cloud container. Real-device GPU memory was not measured.
Tool: `tests/memory_profile.js <setup|played|menu|look> <matches> <real|classic>` samples, after a forced GC: JS heap (CDP), event listeners, DOM nodes, `renderer.info.memory` (geometries, textures), shader programs, scene objects, animation mixers.

## Finding 1: GPU bone textures leaked on every player rebuild (realistic players)
Before (100 match set-ups, realistic players): GPU textures **112 → 352 → 652 → 1,852 (30 matches) → 6,052 (100 matches)**, +60 per match. Geometries, programs, listeners, DOM flat.
Cause (traced with GL `createTexture`/`deleteTexture` counters): every `SkeletonUtils.clone()` gets new Skeletons; three.js creates a float "bone texture" per skeleton on first render. `disposeModel()` never called `skeleton.dispose()`: 30 textures per rebuild of four players, two rebuilds per match (match + menu scene). Separately, `disposeModel()` disposed the *shared* Mixamo textures and the shared contact-shadow texture, forcing re-uploads.
Fix: `disposeModel()` disposes the clone's skeletons and stops/uncaches its animation mixer; ownership tags (`userData.shared`) protect GEO, racket, cached `mat()` materials, `CONTACT_MAT` and every GLB geometry/material/texture.
After (100 set-ups): textures **52 at match 1 and 52 at match 100**; geometries 176–178; programs 20; listeners 143; heap 7.8–8.5 MB.

## Finding 2: native memory grew to ~6 GB in accelerated play ("Target crashed")
Reproduced with `tests/agents.test.js`: the page crashed during the button-spam run; JS heap stayed flat (12–22 MB), browser RSS reached **6,068 MB** and the kernel killed it.
Cause: `sfx()` scheduled Web Audio nodes for every bounce and hit. In accelerated play thousands of sounds per real second each live until their real-time end; and when the audio context is suspended (no user tap yet, or interrupted by a phone call) its clock is frozen, so scheduled nodes never end at all.
Fix: no sound is queued unless the audio context is running, and at most 40 effects per second.
After: the same 540-match run completed; browser RSS peaked at **928 MB**.
Real-device relevance: the suspended-context pile-up can happen on phones (call, background audio interruption) during play.

## Other scenarios
| Scenario | Result |
|---|---|
| 100 set-ups, classic players | flat: textures 20, geometries 203–206, heap 6.5–7.5 MB |
| 50 menu round trips (realistic) | flat: textures 52, listeners 142 |
| 50 player-look changes | re-measured after fixing a broken test (see below) |
| Rendered play, realistic players, 4–5 full matches (frame every 0.25 s game time) | flat: textures 52, programs 20, geometries 190–191, heap 8.5–8.8 MB |

## Test-harness pitfalls found (not game defects)
- A long blocking `page.evaluate` loop stops the browser delivering `webglcontextlost`; three.js then throws when compiling a shader. Tests now yield every 120 steps.
- The first "look" profile called the one-time `initPreview()` 50 times (50 WebGL contexts); the app calls it once.
- A test edit of mine had code swallowed by an end-of-line comment; tests are now checked with `node --check`.

## Not done
- 30-minute and 2-hour continuous rendered sessions: SwiftShader renders at ~2–7 fps on this machine, so a 30-minute session is ~5 matches; a meaningful endurance figure needs a real GPU device.
- Real Android memory and thermal behaviour.
