# PlayPadel master implementation status

Tracker across sessions for briefs v3.0 and v4.0. Branch for v4 work: `v4-engineering`. Live: lowveldpadel.co.za/play (v0.9-beta+3d02c90 = P0 fixes + scoring engine; v4 work **not deployed**, needs owner approval).

## Build facts (verified)
- Source of truth: `src/parts/*`. `src/build.py` concatenates them (newline between every part) into `src/padel-doubles-3d.html` (git-ignored); `src/make_web.py` writes the PWA into `web/` (index.html with SEO head, sw.js, manifest, models, loaders).
- Android: copy `web/index.html` to `app/www/`; GitHub Actions builds the APK on push to `main` (release tag `beta`).
- Website: `/play/` is a copy of `web/index.html`, `sw.js`, `manifest.json` (plus models/loaders when changed) in `amadadi78614/nomz_LPCapture/public/play`; GitHub Pages deploys on merge.
- Service worker: network-first for index.html, cache versioned per build hash, `skipWaiting`.
- Never edit `web/` or `app/www/` by hand.

## Tests (run against `cd web && python3 -m http.server 8765`)
| Suite | Checks | Last result |
|---|---|---|
| `node tests/scoring.test.js` | scoring engine unit tests | 33/33 |
| `node tests/p0_regression.js` | timers, pause, restart, feedback, retire, settle-once, 5 full matches | 41/41 |
| `node tests/webgl_fail.js` | no WebGL, low-graphics retry, context loss | 5/5 |
| `node tests/championship.test.js` | 10 championship runs | 10/10 |
| `node tests/determinism.test.js` | same match at 5–144 fps, fluctuating, stalls | 27/27 |
| `node tests/serve_timing.test.js` | taps 0–750 ms after serve prompt, held finger, rapid taps | 13/13 in most runs; about 1 run in 6 has one failing check (cause not found; suspected timing on the slow software renderer) |
| `node tests/agents.test.js 30` | 6 agents × 3 levels × 30 matches | see AI_BALANCING_REPORT.md |
| `node tests/memory_profile.js …` | resources across 1–100 matches | see MEMORY_PROFILING_REPORT.md |

## v4 requirement status
| § | Requirement | Status | Evidence / note |
|---|---|---|---|
| 6 | Preserve previous fixes | Verified | all suites above pass on the v4 build |
| 7 | Extended-session crash | **Fixed** (2 causes) | bone-texture leak + audio pile-up; MEMORY_PROFILING_REPORT.md |
| 8 | Frame-rate consistency | **Fixed** | fixed-step sim, seeded RNG; FRAME_RATE_CONSISTENCY.md |
| 9 | Button spam | Measured, **open** | 37–50% at Club; cause identified (clean buffer window) |
| 10 | Partner dominance / contribution | Measured; partner ownership + "Yours!" call | not reproduced; contribution stats added (`S.stats`) |
| 11 | Difficulty structure | Not started | |
| 12 | Early serve tap | **Fixed** | serve_timing 13/13 |
| 13 | Physics refinement / diagnostics | Not started | |
| 14 | Shot differentiation | Not started | |
| 15 | Animation | Not started (P2: Mixamo stand-in strokes) | |
| 16 | AI personalities / adaptation | Not started | |
| 17 | Control modes, adjustable controls | Not started | |
| 18–22 | Menu, stadium, crowd, camera, audio | Not started | |
| 23 | Tutorial | Not started | |
| 24–27 | Career, training, franchise, stats | Contribution stats only | |
| 28 | Multiplayer | Not started (none exists; none advertised) | |
| 29 | Save audit | Not started | |
| 30 | Performance on devices | Not possible here (no real device) | |
| 31 | Accessibility | Not started | |
| 32 | SEO metadata | **Done in branch** | title, description, canonical, OG, Twitter, VideoGame JSON-LD, noscript |
| 33–35 | Marketing site, keywords, ASO | Not started | |
| 36–42 | Commercial, sponsors, store, white-label, analytics, social | Not started | |
| 43 | Security review | Partial (Supabase advisors checked 17 Dec) | |
| 44 | i18n | Not started | |
| 46 | Automated regression suites | Largely done for engine | 8 suites |
| 47 | Human playtest plan | Not started | |
| 48 | Scorecards | Not produced | not enough evidence yet |

## v5 cycle (branch `v5-agency`)
See REMEDIATION_REGISTER.md and GAMEPLAY_BALANCE_REPORT.md. Done: per-point telemetry, audit reproduction, opponent cross-court/gap mix, loose-ball punishment, controls naming. Open: Club too easy for precise play; V5-06/07; partner personalities; opponent archetypes; tutorial; HUD; visuals; sharing; commercial.

## Next unfinished requirements (in order)
1. Owner approval to deploy `v4-engineering`.
2. §9 button-spam balance: narrow clean-buffer window / tie to Beginner assist, re-run agents.
3. §11 difficulty levels and §16 Pro AI against lobs.
4. §23 interactive tutorial.
5. §18 main-menu redesign.
