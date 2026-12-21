# V9 integration candidate (Claude + ChatGPT)

Branch `v9-integration`, built on ChatGPT's `codex/v9-motion-presentation` (4b6178c, which already contains Claude's
work up to f9eaf9ed). ChatGPT's commit is preserved unchanged in history. Not merged to main, not deployed.

## What this branch adds on top of 4b6178c
| Priority | Change | Evidence |
|---|---|---|
| 5 Contact | Shared contact model (docs/CONTACT_MODEL.md): a hit counts only where the racket can really meet the ball; the animation applies the same solution before ChatGPT's arm IK | ChatGPT's test: racket face within ball radius 153/166 (92%), median 0.036 m, max 0.175 m (was 22/153, median 0.45 m, max 1.37 m) |
| 5 Positioning | Players stand where the racket meets the ball and choose a contact point they can reach in time; assist pulls to that stance | rallies 5-7 shots (were 2.5-4 after the strict contact rule alone) |
| 2 Balance | AI hits inside the real contact window (no per-step coin flip); realistic unforced errors for you (risk × timing × stretch × control); ball ownership no longer depends on assist | tests/balance_matrix_integration.txt: Pro now winnable with good timing (42% human mover, ±30 ms) |
| 1 Phone controls | Footwork help on by default on phones (your left thumb always overrides); quick tap anywhere = hit (one-thumb play); parked joystick hidden; new legend; Footwork and Vibration in Settings | tests/touch_controls.test.js (emulated touch) |
| 3 Glass play | Contrapared: a ball past you towards your own glass is played into the glass and rebounds over the net (you on a swing; AI by skill) | tests/contrapared.test.js: 12/12 played, over the net and in |
| 4 Feedback | Serve speed badge (km/h, as simulated); break point(s) / match point badge; "Match point" voice | in build |

## Tests (all on this build)
scoring 33/33 · P0 41/41 · determinism (20/60/144 fps) pass · prepoint pass · skeleton binding pass (all bodies) ·
render waste pass · split-step (ChatGPT) pass · ball FX/camera (ChatGPT) pass · lobs (deep 0 smashed, short 16/17 smashed) ·
contrapared pass · touch controls pass · stroke timing in range.
`candidate-match-regression.cjs` is a no-gameplay-change check against a baseline; this branch changes gameplay
on purpose (contact, errors, AI), so it does not apply.

## Performance (Phase 1 gains kept)
CPU per frame, SwiftShader sandbox (GPU not measured; "mobile" = Chrome emulation with 4× CPU slowdown, not a phone):
| | Phase 1 build | This build |
|---|---|---|
| Desktop p50 / p95 / p99 | 1.2 / 3.4 / 6.4 ms | 1.3 / 3.7 / 5.7 ms |
| Emulated phone p50 / p95 / p99 | 5.9 / 13.2 / 20.8 ms | 5.8 / 13.8 / 20.7 ms |
| Triangles / draw calls | 142k / 95-99 | 142k / 103-104 |
| Garbage per game second | 6.6 MB | 6.1 MB |

## Outstanding defects
1. Contact: 8% of hits still show the racket face up to 0.175 m from the ball (mostly overheads: jump height is approximated).
2. Rallies average 5-7 shots (more realistic than the old 9-12 that relied on the 1.2 m body reach, but shorter than amateur padel's 8-10). Needs AI anticipation tuning.
3. Aim assist (auto-aim to the gap) still wins less than aiming down the middle; the AI is weak to balls through the middle.
4. Not tested on a physical phone or GPU. Touch tests use Chrome emulation; frame timing in the sandbox is CPU only.
5. Tutorial is only the in-match legend; no step-by-step tutorial yet.
6. Contrapared has no dedicated turn animation: the body turns to the glass at contact and back over 0.25 s.
7. Classic (procedural) players use the realistic players' swing geometry for the contact model.

## Round 2 (commit 2696299, on top of ChatGPT c50ef10)

| Area | Change | Measured (automated, simulated input) |
|---|---|---|
| Middle-ball ownership | `ownerOf()` from shared contact model; forehand takes the middle on near-ties | middle_ball: 25/30 returned, both swung 2, forehand player took 23 |
| Difficulty / rallies | ownership + serve model | agents (10 matches/cell): timing bot wins club 100%, regional 100%, pro 50%; basic 50/20/0%; passive 0% everywhere; avg rally 7.5–9.6 for good play |
| Serve | flight time from shortest legal trajectory; skill-based pace and execution error | ~90 serves/level: speed p50 49–51 km/h, faults 10% / 17% / 2%, aces 6% / 4% / 16% (small samples, noisy) |
| Contrapared | body turns to the glass as the ball passes; contact uses the turned body | 12/12 played, over the net, in |
| Tutorial | Training > Beginner tutorial: run, hit, aim, lob, glass; advances only on success; footwork help after 3 misses | idle player stays on step 1; scripted player using real inputs finishes all 5 steps in ~55 s |
| Contact (ChatGPT tests) | CROUCH_MAX .45 → .6 | candidate-contact 120/121; contact-frame 36/36; sightlines 0/5265 occluded |

Windows hardware (Mohamed's laptop, Chrome 159, Intel HD Graphics 620, 1366×641, foreground, 70 s auto-played match): frame p50 16.7 ms, p95 16.9 ms, p99 17.9 ms, 13 hitches of 120–540 ms; game sim/anim p95 1.5/0.5 ms, so hitches are outside game logic (cause not isolated; a second run was invalidated when the window went to the background and Chrome throttled it to ~2 fps).

Not tested: physical phones (needs a person with a device). candidate-integration-regression fails by design (it asserts identical match outcomes; this round changes gameplay on purpose).
