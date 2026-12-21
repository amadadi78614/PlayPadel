# PlayPadel defect register

Last updated: 17 Dec 2026 · branch `elite-p0-fixes`
Status key: FIXED (in branch, tested) · OPEN · PARTIAL · UNVERIFIED

## P0: critical gameplay, data loss or release blocker

| ID | Defect | Cause | Status | Evidence |
|---|---|---|---|---|
| P0-01 | After any smash or super shot the game ran at 4% speed forever (ball "frozen", players unresponsive) | `S.hitstop -= dt; S.slowmo -= dt;` was swallowed into a line comment by commit 97ae12c (lob fix, 17 Dec). **Live on lowveldpadel.co.za/play since then.** | FIXED | Before/after on real rAF loop: main build hitstop still 0.07 after 4 s, 0.05 s of game time; fix: 0, 0.97 s. `tests/p0_regression.js` 25 timer cases at 30/60/90/120/144 fps |
| P0-02 | Three more statements swallowed by comments the same way: post-hit cooldown (`p.cool`, `p.prep`), extra error on smash/power and less on bandeja, swipe-trail reset | Comment-appending edits in earlier sessions | FIXED | Comment scan over all parts: 0 remaining |
| P0-03 | No WebGL: renderer threw at startup, menu shown but nothing worked | `new THREE.WebGLRenderer` unguarded at top level | FIXED | `tests/webgl_fail.js`: error screen with Retry / Retry with low graphics / Back to Lowveld Padel; no uncaught error; screenshot `tests/shots/webgl_fail_portrait.png` |
| P0-04 | Pause → Send feedback in a championship match retired the player (loss, elimination) | Handler called `finishMatch(true)` | FIXED | Test: match phase, score, tour and record unchanged; back returns to pause; resume continues |
| P0-05 | Simulated AI matches produced impossible results (3–2) | `simMatch` drew 3–0/3–1/3–2 | FIXED | 20 000 draws: only 3–0, 3–1, 4–2, 4–3; validator rejects 3–2, 3–3 |
| P0-06 | Retiring still paid completion XP, placement XP and prize money for the round reached | `finishMatch(forfeit)` used normal formulas | FIXED | Test: retire → 0 coins, one loss, "no prize money" |
| P0-07 | A match could be settled twice | No guard in `finishMatch` | FIXED | Test: extra `finishMatch` calls change nothing |
| P0-08 | Test hook `advance()` bypassed the real frame loop, so P0-01 was never caught | Process defect | FIXED | New `frames(sec, fps)` hook drives `stepFrame()` |

## Found in v4 cycle
| ID | Defect | Status | Evidence |
|---|---|---|---|
| P0-09 | GPU bone textures leaked: +60 textures per match with realistic players (crash after ~30 matches) | FIXED in `v4-engineering` | memory_profile: textures 52 → 52 over 100 matches (was 6,052) |
| P0-10 | Audio nodes piled up when the audio context is suspended or under accelerated play: browser RSS ~6 GB, "Target crashed" | FIXED in `v4-engineering` | agents 540 matches, RSS peak 928 MB |
| P0-11 | Results depended on frame rate (variable-step sim, shared RNG, state carried between matches) | FIXED in `v4-engineering` | determinism 27/27 |
| P1-08 | Serve taps < 400 ms after the prompt silently ignored (Pro serve button 500 ms) | FIXED in `v4-engineering` | serve_timing 13/13 |
| P1-09 | `<title>` inside body, generic metadata, "world rankings" claim | FIXED in `v4-engineering` | built web/index.html |
| P1-10 | Shared Mixamo/contact textures disposed on each rebuild (re-uploads) | FIXED in `v4-engineering` | ownership tags |
| P2-07 | Button spam won 37–50% of Club matches | FIXED in `balance-early-taps`: taps 0.8–1.3 s early still play on time but as a weaker 'early' shot (pace ×0.86, pulled, 10% wide). Spam now 23% Club, 10% Regional, 0% Pro; basic play 93/90/27%, well-timed 100/100/83% | agents.test.js 30 per cell |
| P2-08 | Perfect-timing tactical bot beats Pro 30/30 | OPEN | AI_BALANCING_REPORT.md |

## P1: major functional or UX defect (open)

| ID | Defect | Status |
|---|---|---|
| P1-01 | Rules lived in two places (`awardPoint()` and the AI-sim score picker) | FIXED: one engine `src/parts/a_scoring.js` (SCORING) used by played matches, AI v AI matches (now played out point by point), validation and labels; points after match end are ignored. `tests/scoring.test.js` 33/33, `tests/championship.test.js` 10 runs |
| P1-02 | Only the ball ran on a fixed step | FIXED (P0-11) |
| P1-03 | No explicit game-state machine; phases are strings changed in many places | OPEN |
| P1-04 | Leaderboard and cloud saves accept client-reported values (no server-side validation) | OPEN |
| P1-05 | Cloud save conflict handling (two devices) not verified | UNVERIFIED |
| P1-06 | Context loss/restore verified in Chromium only; not on real Android | UNVERIFIED |
| P1-07 | Human auto-play loses most matches 0–3 vs mid-level AI in simulation; balance at each level not measured with real players | UNVERIFIED |

## P2–P4: quality, enhancement, strategic (open)

| ID | Item | Priority |
|---|---|---|
| P2-01 | No interactive tutorial (learn by doing) | P2 |
| P2-02 | Shots have no spin model; topspin/slice/kick smash not simulated | P2 |
| P2-03 | AI "personalities" are style weights only; no adaptation to player tendencies | P2 |
| P2-04 | Strike animations are Mixamo axe moves, not padel strokes | P2 |
| P2-05 | Audio: basic synthesised effects, single volume switch | P2 |
| P2-06 | Game page title/description generic; no structured data | P2 |
| P3-01 | Spectators, stadium detail, broadcast presentation | P3 |
| P3-02 | Translations (all text hard-coded English) | P3 |
| P4-01 | Online multiplayer, friend challenges | P4 |
| P4-02 | Sponsor inventory model and reporting, cosmetic store (behind flag), white-label config | P4 |

## v10 pre-existing debt (logged 21 Dec 2026)
| ID | Defect | Status | Evidence |
|---|---|---|---|
| D10-01 | `tests/p0_regression.js` check "timers clear @30fps: perfect" fails (timer cleared after 5.033 s, effect 0.22 s). Pre-existing: fails identically on 0e2a627 (mobile-native clarity build) and on 2a5e0a0 without the v10 Step 1 changes. | OPEN · intermittent · scheduled for Wave 3 | p0_regression 40/41 on 0e2a627, 2a5e0a0 and v10 Step 1; passed (41/41) on v10 Step 2 9ba1ccf, same build |
| D10-02 | `tests/formation.test.js` intermittently fails "exposed side 73/98" (Chromium headless, SwiftShader). On v10 Step 2 9ba1ccf: 1st run FAIL, 2nd and 3rd runs PASS, with src/web/app byte-identical to Step 1, so not caused by Step 2. Likely timing-dependent. | OPEN · intermittent · scheduled for Wave 3 | 3 runs on 9ba1ccf, 21 Dec 2026 |
| D10-03 | `tests/determinism.test.js` check "a different seed gives a different match" fails intermittently: the test builds its opponent with unseeded `Math.random`, and some opponents give identical one-sided matches for seed and seed+1. Not a simulation defect: with `Math.random` pinned, 6 opponent sets gave byte-identical match sequences before and after the footwork IK patch, and set 6 fails the check on both builds. | OPEN · intermittent · scheduled for Wave 3 | 2 of 6 runs failed on the footwork IK build, 21 Dec 2026; pinned-opponent A/B |
| D10-04 | `tests/phone_control.test.js` (on your serve a tap on the box does not serve: `served:false`, landscape and portrait) and `tests/direct-serve-aim.cjs` (27 passed, 18 failed of 45; first failures "320x568 … click/drag freely targets T, body, wide and depths") fail identically on 443c146, before Wave 2B. Likely stale assertions against the current control rule (drag walks / continuous pre-serve steering, 612173a). Confirm the expected control contract, then fix the tests or the code. | OPEN · scheduled for Wave 3 | Same output on 443c146 and on Wave 2B build, 21 Dec 2026 |
