# PlayPadel Game Design Blueprint (Directive V9.0, Part 49)

Status: for independent review. No new gameplay is implemented at this stage.
Prepared: 18 December 2026. Repository: amadadi78614/PlayPadel.

Labels used throughout:
**[Existing]** what the code does today · **[Verified]** checked by test or measurement, with the method named · **[Suspected]** likely, not yet proven · **[Proposed]** a design change · **[Measured]** a number from a run described here · **[Target]** a goal to be validated · **[Unknown]** · **[External]** needs a tool, asset, device or person outside this environment.

---

## 0. Baseline facts (verified before writing)

| Item | Value | How verified |
|---|---|---|
| Production build | `ca3a459` (v5, PlayPadel PR #14), deployed to lowveldpadel.co.za/play on 18 Dec 2026 09:39 UTC | `BUILD` constant in nomz_LPCapture `public/play/index.html`; deploy commit b7d4b9f |
| main | `70bb8a0` (PR #18 merged) | `git log` |
| Development branch | `prepoint-move` (open PR #16), head `32a64c9`, 10 commits ahead of production. Contains: before-point facing/movement, shader warm-up, no mid-rally slow-motion, quality fixed during a match, single-pass transparent materials, court colour first pass, lob/smash changes, test profiler | `git log main..prepoint-move` |
| Other open PR | #15 phone-as-racket (parked; not part of this programme) | GitHub API |
| Skills | 23 on main: 13 Three.js + 10 PlayPadel Studio; all discoverable in a Claude Code session | `ls .claude/skills`, `npx skills list`, session skill list |
| three.js | **r149**, global `THREE`, WebGLRenderer, loaded as `three.min.js` | `REVISION "149"` string in the bundle |
| r149 API notes | `forceSinglePass` present; `compileAsync` absent; `outputEncoding`/`sRGBEncoding` (not `colorSpace`); no `THREE.Timer`, no BatchedMesh, no WebGPU/TSL | string search of the bundle |
| Code size | 2,482 lines of JS in 12 source parts (`src/parts`), `c_game.js` 927 lines | `wc -l` |
| Build | `src/build.py` → `src/make_web.py` → `web/` (+ copy to `app/www` for Android) | repo |

Previously recorded "Three.js r149" is correct.

---

## 1. Three core gameplay pillars and cut list

**Pillar 1, authentic sporting movement.** Every stroke reads as padel technique; players run, plant and recover like athletes.
**Pillar 2, immediate and rewarding control.** Timing, position, aim and shot choice decide points; mistakes have visible causes.
**Pillar 3, premium uninterrupted presentation.** No freezes, a rich readable court, the ball always visible, on phone and desktop.

Every change in this programme must serve one pillar without damaging another.

**Cut list during remediation** [Proposed]: no new currencies, payment, tournament formats, fantasy characters, powers, adventure worlds, cosmetic stores, sponsor campaigns, account requirements, and no phone-as-racket (PR #15 stays parked).
**Existing features that stay but get no new work:** championships, challenges, training drills, partners, leaderboard, online code, career, skills, sponsors (Astron Energy, Vawda's Tyre Torque, Omar's Motor Den boards).
**Existing feature proposed for removal:** the 'super' shots (`superdrive`, `supersmash`, energy meter) [Existing, c_game.js `isSuper`]. They are an activated power inside Classic play, which Part 38 excludes from Classic. Recommendation: hide them in Classic and keep the code for a future Legends mode.

---

## 2. First 30 seconds

[Existing] The home screen shows nine cards: Championships, Quick Match, My Player, Partners, Challenges, Training, Leaderboard, Settings, Feedback. A first-time player must choose a mode, a partner and a level before playing.
[Proposed] The target sequence and the loop it teaches:

| Time | Player sees | Input | Game response | Feedback / reward |
|---|---|---|---|---|
| 0–3 s | PlayPadel wordmark over the live 3D court, one large PLAY NOW | none | court camera slowly orbits | identity |
| 3–6 s | PLAY NOW, with CONTINUE CAREER and LEARN TO PLAY smaller beneath | tap PLAY NOW | match starts with saved or default partner, Club level, first to 3 games | no setup screens |
| 6–10 s | camera behind your player, an orange marker under you, "You serve" | none | 1.5 s intro sweep, ends behind you | you know which player is you |
| 10–15 s | "Tap to bounce, swipe up to serve" (phone) or "Space" (desktop), shown once | tap then swipe | toss, bounce, serve | serve sound, ball streak, "In" |
| 15–20 s | ball returns; landing ring and timing circle on your side | swipe when the circle closes | stroke animation, contact | PERFECT / GOOD label, contact sound |
| 20–25 s | ball off the back glass | wait, then swipe | glass ripple, ghost path | "Off the glass" cue the first time |
| 25–30 s | point ends | none | banner ("Winner", "Rally of 6"), 2 s camera move | score updates, next serve prompt |

The fundamental loop, and what each step gives back:

| Step | Input | Action | Feedback | Consequence | Reward |
|---|---|---|---|---|---|
| Observe | none | ball leaves opponent racket | streak colour shows who hit it | none | none |
| Read trajectory | none | landing ring appears | ring on court | where to go | none |
| Move | stick, drag, keys (or auto-run) | player runs | footwork, shadow | position decides reach | none |
| Prepare | none (automatic when ball is near) | racket back, shoulder turn | prep pose | none | none |
| Select shot | swipe direction or button | shot type chosen | label after contact | shot kind | none |
| Aim | swipe angle | target chosen | none until contact | placement | none |
| Time | swipe/tap moment | contact quality | closing circle, PERFECT/GOOD/EARLY/LATE | pace and error rate | PERFECT label |
| Contact | none | ball struck | sound, streak, racket flash | trajectory | crowd on winners |
| Outcome | none | point continues or ends | banner | score | winner banner |
| Recover | move | back to position | none | readiness | none |

The timeline is a target. Point outcomes are never scripted to hit it.

---

## 3. Gap analysis: current implementation against intended product

| Area | Existing (production ca3a459) | Development branch | Verified findings | Gap |
|---|---|---|---|---|
| Freezes | 24 picture stops of 0.15 s or more in a 74 s clip on the owner's laptop, longest 3.6 s | 0 stalls over 100 ms in one clean minute, 4 of 51–83 ms | [Measured] frame-by-frame clip analysis; in-game profiler | owner's own unassisted run still needed (Part 34) |
| Causes found | shaders built mid-rally (2 s), shadow rebuild on quality change (1 s), 28 material rebuilds a frame from double-sided transparent materials, 0.22 s slow-motion on perfect hits | all four fixed | [Verified in browser] HD 620 laptop | none known |
| Backhand | clip `a_back.glb` is not a backhand (no take-back, no cross-body swing); its fastest motion is a forehand-side flick at 1.03 s, the contact time the game uses | unchanged | [Verified] frame renders and hand-speed trace | **asset replacement required** |
| Stroke playback | 0.7 s of clip squeezed into 0.32 s (2.19× speed) | unchanged | [Verified] code `animateReal` | timing redesign |
| Sophie | arm moves 0° in the forehand clip, no racket | unchanged | [Verified] `tests/skeleton_bind.test.js` | bone-name normalisation |
| Two character systems | realistic GLB used unless Classic chosen, quality Low, or loaders missing (`realWanted()`); otherwise procedural | unchanged | [Verified] code | two divergent stroke behaviours |
| Court | faded: sandy wear overlay, white flecks, haze beams, glass clips floating as black blocks | first pass: deeper blue, overlay/haze/clips removed | [Verified] before/after screenshots | full art direction not done |
| Ball trail | 7 spheres | unchanged | code | continuous ribbon |
| Glass impact | faint flash plane | unchanged | code | ripple shader |
| Crowd | 504 bottle-shaped instanced figures | unchanged | owner feedback, screenshot | redesign or remove |
| Balance | see section 6: perfect timing wins every Club match | same | [Measured] 600 matches | precision currently has no risk |
| Lobs | every lob smashable from the net (owner report) | higher, deeper lobs; full smash only inside 6.6 m; slower backpedal | [Suspected] fixed; bot test inconclusive | owner playtest |
| Home | nine equal cards | unchanged | code | PLAY NOW hierarchy |
| Mobile | three control schemes, touch tested via synthetic events only | same | [Unknown] on physical devices | physical-device QA |

**Why PlayPadel feels inferior to London Padel Club** (from both clips on the same laptop, 18 Dec):
1. It froze and they never did (largely fixed on the dev branch, pending owner run).
2. Their court and scene look finished; ours looked worn and dark.
3. Every one of their shots and glass hits gives visible feedback (streak, ring, ripple, banner); ours gives almost none.
4. Our player animation reads as wrong (backhand) or rushed (2.19× playback).
5. Their player moves faster and more decisively (service line in about 0.3 s after the serve in their clip; ours took 2.3 s from serve to the net in an in-game measurement on production).

| Fixable by | Items |
|---|---|
| Programming | freezes, timing/feedback systems, ball streak, glass ripple, camera, HUD, balance, AI, Sophie binding, playback timing, lob rules |
| Better animation assets | backhand, volleys, bandeja/víbora, split step, lateral shuffle with foot locking |
| Specialist art direction | stadium/club backdrop, crowd, lighting mood, logo work |
| External tools | Mixamo (owner's account), Blender (not confirmed installed), motion capture |
| Physical-device testing | all mobile touch, performance on Android and iPhone |
| Human judgement | feel, readability, "would I play again", the final 3/10 → ? rating |

---

## 4. Mechanics and physics specification

Units: metres, seconds, metres per second. Simulation: fixed 1/120 s step, at most 30 steps a frame, frame delta capped at 0.25 s [Existing, `stepFrame`]. Determinism across 20–144 fps and irregular frames [Verified, `tests/determinism.test.js`, 27 checks].

### 4.1 Court (official vs implementation)

| Item | Official (FIP) | PlayPadel today | Status |
|---|---|---|---|
| Court | 20 × 10 m inside | `COURT_Z = 10`, `COURT_X = 5` | matches |
| Net | 0.88 m centre, 0.92 m at posts | flat 0.90 m | arcade simplification, documented |
| Service line | 6.95 m from net | `SVC_Z = 6.95` | matches |
| Back walls | 3 m glass + 1 m mesh | glass 3 m, mesh to 4 m | matches |
| Side walls | glass panels near each back wall; 4 m height over the 2 m nearest the corner, 3 m elsewhere | glass for the last 4 m (`SIDE_GLASS_Z = 6`) at 3 m, mesh elsewhere at 3 m | simplified: no 4 m corner step |
| Ball | 6.32–6.77 cm diameter, 56–59 g | radius 0.035 m (7.0 cm) | slightly large; [Proposed] 0.033 m only if collision tests pass |

### 4.2 Ball

| Parameter | Value [Existing] | Note |
|---|---|---|
| Gravity | 9.81 m/s² | real |
| Air resistance | none | [Proposed] evaluate linear drag k = 0.02–0.04 /s for lobs only; keep off if it changes predictability |
| Floor restitution | e 0.72 vertical, 0.84 horizontal keep | spin variants: slice 0.46/0.66, drop 0.34/0.42, kick 1.04/0.95, top 0.80/0.90, víbora 0.50/0.80 + 2.4 m/s sideways, chiquita 0.55/0.75 |
| Glass restitution | 0.70 normal; slice/drop 0.50; víbora 0.55; kick 0.90 | tangential keep 0.92 |
| Mesh | 0.30 normal, 0.6 tangential damping, ±0.6 m/s random deflection | correct feel: dead and unpredictable |
| Net | ball crossing below 0.9 m: stopped, vz × −0.18 | net cord = let on serve [Existing] |
| Out | beyond 0.2 m outside the walls above wall height | por tres / por cuatro adjudicated [Existing] |

Every ball leaving play ends in a defined outcome [Verified: 10,000 simulated scores valid; P0 suite 41/41]. [Proposed] add invariant tests for NaN, tunnelling at 25 m/s (smash) at 20 fps, and infinite bounce (vy < 0.35 m/s is zeroed today).

### 4.3 Shots [Existing]

| Shot | Speed (m/s) | Depth target | Notes |
|---|---|---|---|
| Drive | 11 + 0.35·power attr (+2·swipe power) | 5–8.6 m | |
| Power drive | 14 + 0.45·power attr | 7–9.2 m | topspin |
| Lob | flight 2.05–2.4 s | 8.6–9.5 m | dev branch: higher, deeper |
| Drop | flight 0.7–1.3 s | 1.1–2.6 m | net error risk from deep |
| Bandeja | 12.5 | 6.3–8.6 m | slice |
| Víbora | 13–15 | 6.8–9 m, wide | sidespin |
| Smash | 17 + 0.8·smash attr | | full smash only inside 6.6 m (dev) |
| Kick smash | 25 | 4.2–5.6 m, kicks out | needs smash attr ≥ 4, ball above 2.2 m, inside 5.6 m |
| Chiquita | 9.5 | 2.4–4.2 m | |
| Serve | 9 + 0.45·serve attr | box | scatter 0.8 − 0.06·attr |

### 4.4 Player

| Parameter | Human [Existing dev] | AI | Proposed |
|---|---|---|---|
| Top speed | 6.3 + 0.3·speed attr m/s (≈6.6–7.5) | opponent 3.9 + 2.1·rating; partner 4.1 + 0.2·speed | keep; measure against reference clip |
| Accelerate / brake rate | 28 / 34 per s blend | 11 per s | add split-step (0.12 s) as the start of every move |
| Backpedal | 60% of top speed (dev) | 60% | keep |
| Reach | 1.06 + 0.055·reach attr (+0.1 with assist) | 0.92 + 0.18·rating | |
| Max contact height | 3.2 m within 7 m of net, 2.8 m deeper | same | |
| Reaction | none (human) | 0.1–0.3 s by rating | |

### 4.5 Timing and buffering [Existing], [Proposed]

| Parameter | Today | Proposed experiment |
|---|---|---|
| Ideal contact lead (`LEAD`) | 0.10 s before ball arrival | keep |
| Perfect | within ±0.06 s of ideal | test ±0.04 / ±0.06 / ±0.08 |
| Good | −0.07 to +0.20 s | split into slightly early / slightly late |
| Early | input 0.2–0.8 s ahead; 0.8–1.3 s = weak "early" shot (anti-mash) | test 100–180 ms buffer lifetime instead of up to 1.3 s |
| Too early | > 1.3 s: whiff | |
| Swing window | until ball passes contact + 0.15 s | |
| Contact eligibility | time-to-contact ≤ 0.17 s | |
| Swing duration | 0.32 s | 0.45–0.55 s with real-speed clips (section 7) |
| Hit-stop / slow motion | removed from rallies on dev | keep at 0 |
| Repeat input | ignored while a swing is active | keep; log rejected inputs |

**Key balance defect** [Measured]: perfect timing currently carries no execution risk (0 errors in 150 timed matches). Proposed: every shot has an error probability that rises with ball pace, contact height, how far you stretched and shot difficulty; timing quality reduces it but never to zero; aiming near the lines raises it.

---

## 5. Gameplay state machine

[Existing] states (`S.phase`): `menu`, `serveWait`, `humanServe`, `aiServe`, `rally`, `after`, `between`, `over`, `done`; drills add `feed`, `drillWait`. Pause is a flag (`S.paused`), not a phase.

| State | Entry | Permitted input | Exit | Timeout / recovery | Notes |
|---|---|---|---|---|---|
| menu | load, match end, leave | navigation | startMatch | none | 3D court idles |
| serveWait | newPoint, secondServe | move (dev: all schemes), aim, tap/serve | tap → humanServe; AI auto-serve after 2.2 s | none needed | server held on serving side |
| humanServe | tap | swipe/hold | doServe (toss auto) | auto-serve | |
| aiServe | AI serving | move | toss → rally | wait timer | |
| rally | doServe | move, swing | rules() → after | longest observed no-point gap 49 s; [Proposed] rally watchdog at 60 s | |
| after | point decided | none (camera) | 0.9 s (dev) → afterRally | timer | fault → secondServe |
| between | point scored | none | 1.1 s (dev) → newPoint | timer | |
| over | match decided | none | finishMatch | timer | settle-once [Verified] |
| done | finished | result screen | menu / rematch | none | |
| paused (flag) | pause button, tab hidden | resume, retire, feedback | resume | none | retire = loss, 0 XP [Verified] |

Directive states not separate today and how they map [Existing → Proposed]: loading (boot screen), player selection / match setup (menu screens), court preparation (startMatch), ball bounce / first and second serve (serveWait + `S.faults`), return (rally with serveState), shot preparation / swing / contact / follow-through / recovery (per-player sub-state inside rally, `p.swing`, `p.prep`), tie-break (`S.tie`), rewards / career (result screen), error recovery (`errBox`, WebGL failure screen [Verified]).

[Proposed] Add a per-player stroke sub-state machine: `ready → prepare → swing → contact → follow → recover`, with explicit durations from the real clips, so animation, contact and input buffering share one clock. Invalid transitions to block: swing while in `recover` (input buffered instead), a second contact in the same swing, any point award while paused (invariant 17).

---

## 6. AI and match design

### 6.1 Measured baseline [Measured, dev build `32a64c9`, 50 matches per cell, 600 total, `tests/agents.test.js`]

| Strategy | Club wins | Club points | Regional wins | Regional points | Pro wins | Pro points |
|---|---|---|---|---|---|---|
| Passive (never swings) | 0/50 | 25% | 0/50 | 23% | 0/50 | 15% |
| Button mashing (every 0.3 s) | 11/50 (22%) | 43% | 1/50 (2%) | 36% | 0/50 | 23% |
| Basic (swings when near, sloppy) | 48/50 (96%) | 62% | 42/50 (84%) | 57% | 9/50 (18%) | 43% |
| Timing only (well-timed taps, auto-run) | 50/50 (100%) | 75% | 50/50 (100%) | 66% | 35/50 (70%) | 53% |

Other measured facts: the human takes about two thirds of the team's shots when active; the timing bot made 0 errors in 150 matches; no stalled or invalid matches. Binomial uncertainty at n = 50 is about ±7–14 percentage points.

Against the directive's hypotheses (Club / Regional / Pro):

| Strategy | Hypothesis | Measured | Verdict |
|---|---|---|---|
| Random pressing | 5–15% / <5% / ~0% | 22% / 2% / 0% | Club slightly too generous |
| Correct timing | 40–60% / 15–30% / 5–15% | 100% / 100% / 70% | **far too easy** |

Not yet comparable: earlier audit numbers (ca3a459) used a different harness and opponent generation; Part 11 asks to reproduce them, so the next run must pin the full configuration (partner, opponents, attributes, server) per seed, not just the match seed [Proposed].

### 6.2 Partner [Existing] and [Proposed]
Today: the partner covers its half (`zone`), yields balls on your side with a "Yours!" call (v4), moves to net/back as a pair, and reacts in 0.08–0.22 s. [Proposed] personalities with measurable effects: attacker (net share +20%), defender (lob rate +15%), glass specialist (plays off glass instead of volleying), all-rounder. Partner never takes a ball inside your reach unless you are not moving towards it within 0.25 s.

### 6.3 Opponents [Existing] and [Proposed]
Today: rating 0–1 drives speed, reach, error, power and reaction; styles attacker/defender/balanced; they mix cross-court and gap shots and attack loose balls (v5). [Proposed] ten archetypes from Part 17, each a small set of weights over shot choice (lob, drop, chiquita, smash, víbora, wall play), target choice (weaker player, gap, feet), and risk. Difficulty comes from better decisions and lower error, never from reading uncommitted input, faster-than-human reaction (minimum 0.12 s) or physics changes.

### 6.4 Difficulty testing plan [Proposed]
Eight strategies × three levels × 100 matches, paired seeds with full configuration pinned, separate holdout seeds, Wilson intervals reported, inputs logged with timestamps. Targets in Part 18 are hypotheses for tuning, never hard-coded outcomes.

---

## 7. Sports biomechanics specification [Proposed]

Each stroke is defined by phases and checkable poses (right-hander; left-handers mirror the whole body):

| Stroke | Ready | Preparation | Contact | Follow-through | Recovery |
|---|---|---|---|---|---|
| Forehand | knees bent, racket in front at chest | shoulders turn ~70° right, racket back at shoulder height, weight on right foot | in front of the left hip line, arm extended, face square | racket finishes over left shoulder, weight to left foot | split step, racket in front |
| Backhand | same | shoulders turn ~70° left, racket taken back across the body to the left hip, non-hitting hand on throat | in front of the right foot, ahead of the body, face slightly open | across to the right, chest opens to net | same |
| Volley | racket up | short take-back (< 30°) | in front, punch | short | quick |
| Bandeja | sideways | racket up behind head, non-hitting arm up | in front of head, slice | across body, stays sideways | back to net |
| Víbora | sideways | as bandeja, more shoulder turn | to the side, sidespin | wrist across | |
| Smash / kick smash | sideways, step back | trophy position | high, in front | full follow-through, land on front foot | |
| Serve | behind service line | bounce ball | at or below waist | forward | move to net |

Pass/fail checks per clip: hitting arm clears the torso on the backhand; contact in front of the body; feet planted at contact (no slide > 3 cm); hips lead shoulders; no joint beyond anatomical limits; racket face direction within 25° of ball direction at contact.

---

## 8. Animation inventory and transition matrix

### 8.1 Inventory [Verified unless marked]

| Movement | File | What it actually does | Dedicated? | Suitability | Contact accuracy | Characters | Replacement |
|---|---|---|---|---|---|---|---|
| Idle / ready | a_idle.glb (4.63 s) | standing idle | yes | [Suspected] not athletic ready stance | n/a | Remy, Josh; **not Sophie** | athletic ready stance |
| Jog / forward | a_jog.glb (2.54 s) | jog cycle | yes | ok | n/a | same | add sprint |
| Lateral | a_side.glb (1.46 s) | side step | yes | [Unknown] foot sliding not measured | n/a | same | measure first |
| Backward | none (reuses jog/side) | | reused | poor | n/a | | backpedal clip |
| Split step | none | | missing | | | | new |
| Forehand | a_fore.glb (2.38 s) | high racket take-back then swing across; fastest at 0.98 s | yes | [Suspected] acceptable but played at 2.19× | 0.98 s = fastest hand speed, not measured against ball | same | review at real speed |
| Backhand | a_back.glb (3.17 s) | racket held up in front of face 0.4–0.75 s, forehand-side flick at 1.0 s, slow crouched second motion 1.5–2.1 s | named yes, **actually no** | **unsuitable** | contact marker lands on the forehand-side flick | same | **replace** |
| Smash | a_smash.glb (2.25 s) | overhead, fastest at 0.83 s | yes | [Unknown] | | same | review |
| Serve | reuses forehand, low and slow | | reused | poor | | | underarm serve clip |
| Volleys | reuse fore/back | | reused | poor | | | punch volleys |
| Bandeja, víbora, kick smash | reuse smash | | reused | partial | | | new or edited |
| Lob, drop, chiquita, bajada, rulo, glass recovery, low defence | reuse fore/back | | reused | poor | | | progressive |
| Celebrations | a_win.glb (8.5 s), a_cheer.glb (2.88 s) | | yes | ok | n/a | same | keep |

Bodies: remy.glb (0.68 MB), josh.glb (0.98 MB), sophie.glb (1.07 MB); clips 0.04–0.08 MB each. All clips target `mixamorig:` bones; Sophie's skeleton is `mixamorig2:` → **Sophie is not animated and has no racket** [Verified]. Fix: normalise bone names at load (strip the numeric suffix on the `mixamorig` prefix), with a test that every body binds every clip and moves the right arm (`tests/skeleton_bind.test.js`, currently failing for Sophie).

Procedural (classic) system: hand-posed arm/racket keyframes per swing type in `b_players.js` (lines 150–180); used for Classic players, Low quality and as fallback. [Proposed] after the GLB strokes are right, evaluate a low-poly skinned body on Low quality so both systems share the same clips; keep procedural only as the no-WebGL2 fallback.

### 8.2 Transition matrix [Proposed]

| From → To | idle | split | run | side | backpedal | stroke | recover |
|---|---|---|---|---|---|---|---|
| idle | | 0.10 s | via split | via split | via split | 0.08 s | |
| split | | | 0.10 s | 0.10 s | 0.10 s | 0.06 s | |
| run/side/back | 0.20 s | | 0.15 s | 0.15 s | 0.15 s | 0.08 s (plant) | |
| stroke | | | | | | locked until contact | 0.15 s |
| recover | 0.20 s | 0.10 s | 0.12 s | 0.12 s | 0.12 s | buffered | |

Ownership rule: the game moves the root; clips are rotations only (already true). Foot-lock during plant and contact; release before push-off.

### 8.3 Contact timing [Proposed]
Measure per clip the racket-face centre (not the wrist) closest-approach time to a ball placed at the contact point; play strokes at 1.0–1.3× real speed; start the clip earlier rather than speed it up, so that the predicted contact time equals the clip's contact mark. Development overlay: skeleton, racket plane, ball, and the gap at contact.

---

## 9. Technical art and VFX specification

### 9.1 Colour pipeline [Existing]
`renderer.outputEncoding = sRGBEncoding`, canvas textures `sRGBEncoding`, ACES Filmic tone mapping at exposure 1.0, hemisphere 0.75 + one shadowed directional light, fog 30–70 m.

### 9.2 Three treatments [Proposed], each judged with identical camera, players and quality

| | A. Royal Blue Championship | B. Midnight Electric | C. Lowveld Emerald |
|---|---|---|---|
| Court | #0b45d1 turf with fine grain | #1240e0, cyan-tinted line glow | #0f6b3a |
| Surround | midnight navy #0a1f4d | near-black #05070d | dark forest #0b2a18 |
| Light | warm key, cool fill, rim on players | cool key, strong rim | warm golden key |
| Ball | yellow #e6f53a, unlit 20% boost | same | same, checked against green |
| Backdrop | dark stadium, tidy | night arena with LED boards | Lowveld clubhouse picture behind the court |

For each: texture colour space, exposure, fog and glass opacity checked one at a time; crowd contrast reduced before court saturation is raised (Studio skill); lines stay white #f3f6fb; ball contrast measured against lines, shirts and back glass. Frame cost measured on Low and High.

### 9.3 Ball trail [Proposed]
A ring buffer of 24 timestamped positions → one camera-facing tapered strip (`BufferGeometry` allocated once, positions rewritten in place), width 0.06 m at the ball tapering to 0, life 80–150 ms by speed, colour by team (orange yours, blue theirs), additive, fades by age, cleared on point end, serve, restart and repositioning. Target cost: 1 draw call, no per-frame allocation.

### 9.4 Glass ripple [Proposed]
A pool of 6 quads aligned to the struck panel; a shader draws an expanding ring (radius 0→0.6 m over 250 ms) plus a fainter second ring, intensity from the normal speed, clipped to the panel rectangle, additive white at ≤ 0.35 opacity. Only `kind: 'glass'` impacts trigger it (mesh never). Shader warmed at match start. Sound: glass thud scaled by speed.

### 9.5 Stadium [Proposed]
Replace the 504 bottle figures: either (a) no crowd plus a painted club or stadium backdrop (cheapest, matches the reference), or (b) about 150 instanced low-poly seated figures with 6 clothing colours and two idle states. Recommendation: (a) for Lowveld Emerald, (b) for the night treatments, decided by owner screenshots.

---

## 10. Mobile experience specification

[Existing] Controls: Simple (swipe), Classic (stick + swing button), Console (stick + shot buttons). Touch handling via pointer events with capture; pointercancel detection with advice to use full screen; synthetic-touch tests only [Verified in emulation, not on device].
[Proposed]
- Touch targets ≥ 44–48 CSS px; swing button 96 px.
- Landscape is the primary game orientation; portrait gets its own camera (already exists) and a "rotate for best play" hint.
- Gestures: `touch-action: none` on the canvas, prevent pinch zoom on the playing surface, keep pause reachable at all times.
- Lost touches release movement (invariant 22); orientation change re-measures the canvas and clears stick state (invariant 21).
- Left-handed option mirrors the control layout.
- Diagnostics page from the pause menu (section 11).
- Viewport matrix from Part 32 rendered automatically on every build; physical devices [External]: one entry-level Android, one Samsung, one iPhone at minimum.

---

## 11. Performance budget

| Budget | Desktop (capable) | Phone (capable) | Low-end |
|---|---|---|---|
| Frame | 16.7 ms (60 fps) | 16.7 ms | 33.3 ms (30 fps) |
| Simulation | ≤ 2 ms | ≤ 3 ms | ≤ 4 ms |
| Animation | ≤ 2 ms | ≤ 3 ms | ≤ 4 ms |
| Draw submission | ≤ 6 ms | ≤ 8 ms | ≤ 10 ms |
| Draw calls | ≤ 200 | ≤ 150 | ≤ 100 |
| Shader builds during play | 0 | 0 | 0 |
| Garbage | ≤ 1 MB/s | ≤ 1 MB/s | ≤ 1 MB/s |
| Stalls > 100 ms in a match | 0 unexplained | 0 | 0 |

[Measured] on Intel HD 620, dev build, one minute, visible tab, automated play: p50 16.7 ms, p95 16.9 ms, p99 33.3 ms, 0 stalls > 100 ms between remote-control commands, 4 of 51–83 ms; simulation p95 1.8 ms, animation 1.9 ms, submission 11.4 ms; 173 draw calls; heap growth ~5 MB/s (was ~13 MB/s); 0 shader builds during play. Stalls over 400 ms observed only while the remote-control link was attached (2 fps throttling pattern) — must be confirmed by an unassisted owner run.
Loading: [Target] first playable frame ≤ 4 s on 4G for Classic players; realistic bodies stream after.
Diagnostics [Proposed]: the `?prof` profiler becomes a pause-menu "Performance report" (build, viewport, DPR, quality, character mode, frames, active time, average fps, p50/p95/p99, worst, stalls > 50/100 ms, memory where available), paused and hidden time excluded and reported separately, copy-to-clipboard.

---

## 12. Progression and future product design (not implemented now)

| Mode | Purpose | Gate |
|---|---|---|
| Classic | equal-conditions padel, no powers | now (core) |
| Career | existing: attributes, partners, championships, ranking | keep; no new systems until Gate 9 |
| Academy | technique drills per shot (sporting explanation, demo, input, positioning, objective, success criteria, failure feedback, five mastery levels) | after Gate 9 |
| Legends | original fantasy characters (Titan, Dash, Viper, Shadow, Storm, Echo, Blaze, Frost, Temba, Nyala) with one passive, one ability, one weakness, one counter; separate rankings | after Academy; one prototype first |

Existing career rules preserved [Verified]: retirement = loss with 0 XP, settle-once, cancel retirement keeps state, feedback keeps paused state, saves survive reload, 10,000 simulated scores valid.
Commercial (evaluated separately from gameplay score): sponsor boards stay; future presenting sponsor, sponsored challenge, real tournament registration and court-booking links; no interruptions during rallies, no loot boxes or pay-to-win. Social: WhatsApp result card with verified match data, challenge link reproducing the starting configuration; nothing sent automatically.

---

## 13. Competitive benchmark: PlayPadel vs London Padel Club

Evidence: owner's 57 s clip of London Padel Club and 74 s clip of PlayPadel (production build), both recorded on the same laptop in Chrome on 18 Dec 2026, analysed frame by frame; London Padel Club's CrazyGames page; the owner's own play. London Padel Club code could not be inspected.

| Dimension | London Padel Club | PlayPadel production | PlayPadel dev | Evidence |
|---|---|---|---|---|
| Picture stops ≥ 0.15 s in play | 0 | 24 in 74 s | 0 > 100 ms in a clean minute | clip analysis; profiler |
| Serve to service line / net | ~0.3 s to the service line | 2.3 s to the net (in-game, auto-run) | not re-measured | clip; in-game timer |
| Ball readability | long colour streak, landing ring, timing circle | 7-sphere trail | same | clips |
| Glass | white ripple ~0.25 s, landing ring jumps | faint flash | same | clips |
| Point end | banner + camera rise | still picture up to 3.6 s | moving, shorter | clips |
| Court look | saturated blue, reflections, sharp shadows, warm light | faded | first pass | screenshots |
| Footwork help | Auto-run / Full / Light / Off, default Full | auto-run off by default | same | their pause menu |
| Depth | singles/doubles, career, tournaments, online | real rules, golden point, doubles partner, league players, championships | same | menus |
| Player rating | 9.0 from 6,211 votes (CrazyGames) | none | none | their page |

Three largest gaps: (1) visual and shot feedback, (2) stroke animation quality, (3) presentation (court, scene, point-end). Release recommendation: not ready until Gates 2–7 pass and the owner's paired-clip comparison prefers PlayPadel or rates it close. No numeric overall rating is given here; the owner's 3/10 for production stands until re-tested by players.

---

## 14. Automated QA and release criteria

Existing suites [Verified passing on dev]: scoring 33/33, P0 regression 41/41, before-point 6/6, determinism 27 checks, serve timing, championship, WebGL failure, agents, allocation, lob, clip contact, skeleton binding (fails for Sophie: known defect).
The 30 invariants of Part 48 map to tests as follows [Proposed new tests in bold]:

| # | Invariant | Test |
|---|---|---|
| 1 | ball never NaN | **invariants.test.js: 1,000 random rallies, finite checks every step** |
| 2–5 | valid outcome, scored once, settled once, legal score | p0_regression + scoring (exists) |
| 6 | formats follow rules | scoring (golden point, advantage) |
| 7–8 | movement limits, no teleport | **per-step speed ≤ top speed × 1.05** |
| 9 | AI never reads uncommitted input | **AI decision inputs audited: only ball state and committed shots** |
| 10 | no deliberate freeze in rallies | **timeScale is 1 in every rally step** |
| 11, 16 | no endless buffered swing or stuck swing | **swing timers expire within 1 s** |
| 12–13 | no tunnelling, no double point from glass | **25 m/s smash at 20 fps into every wall** |
| 14–15 | racket attached, bindings resolve | skeleton_bind.test.js (exists, Sophie fails) |
| 17–20 | pause, feedback, retirement integrity | p0_regression (exists) |
| 21–22 | orientation and lost touch | **touch.test.js with real pointer events, rotate mid-drag** |
| 23–24 | closed match stops, no leaking resources | memory_profile (exists) + **100 menu round trips** |
| 25 | no shader builds in rallies | profiler marker in agents run |
| 26 | saves survive updates | **save migration fixtures from ca3a459** |
| 27 | test build never writes production data | **test build uses a separate storage prefix and disabled leaderboard submit** |
| 28 | no powers in Classic | **assert super shots disabled in Classic** |
| 29–30 | no dead ends | **challenge reachability + navigation graph walk** |

Acceptance gate per milestone: all suites green, no new console errors, performance budget met on the HD 620 laptop and one Android phone, owner sign-off on a paired clip. Production deploy only on explicit owner approval.

---

## 15. Vertical slice build order

| Gate | Work | Depends on | Done when | Risk |
|---|---|---|---|---|
| 1 Foundation | rebase dev branch onto main; test build with separate storage and no leaderboard submit; pause-menu diagnostics | none | test URL + QR live; diagnostics report from a phone | low |
| 2 Stability | owner's unassisted 1-minute and 15-minute runs; fix anything > 100 ms; long-session tests | 1 | 0 unexplained stalls > 100 ms; heap flat over 15 min | medium: device variety |
| 3 Sporting movement | Sophie binding fix; real-speed stroke timing with contact marks; replacement backhand (Mixamo via owner's session, else Blender/original); split step; foot locking | 1; [External] Mixamo or Blender | every clip passes the biomechanics checks at real speed; owner approves a front and rear clip | **high: asset quality** |
| 4 Gameplay | execution error model; timing windows experiment; partner/opponent personalities; 100-match balance runs | 3 for contact timing | timing-only bot within target bands ± CI; mashing ≤ 15% at Club | medium |
| 5 Technical art | three treatments, owner picks one; stadium redesign; lighting | 2 | screenshots approved; frame budget kept | medium: taste |
| 6 VFX | ball ribbon, glass ripple, bounce marker, audio sync | 2, 5 | effects visible in clip; ≤ 1 ms each; no allocation | low |
| 7 Camera and UX | camera damping and look-ahead; PLAY NOW home; progressive teaching; mobile controls | 6 | first-30-seconds script passes with 3 new players | medium |
| 8 QA | viewport matrix, physical devices, regressions, 30/60-minute sessions | all | release checklist green | medium: device access |
| 9 Acceptance | owner and independent review on test build | 8 | owner approval | — |
| 10 Future | Academy, Legends prototype, commercial, social | 9 | separate approval | — |

### What needs whom

| Needs | Items |
|---|---|
| Programming (Claude) | Gates 1, 2, 4, 6, 7 and most of 3, 5, 8 |
| Animation assets | backhand, serve, volleys, bandeja/víbora, split step, backpedal |
| Art direction | treatment choice, backdrop painting, logos (owner approval) |
| External tools | Mixamo (owner signed in; authorised in Part 22), Blender + Blender MCP (not confirmed installed; needs owner approval to install) |
| Physical devices | owner's phone(s) and laptop runs |
| Human judgement | feel, readability, paired-clip preference, final rating |

---

## Known unknowns
- Whether the remaining large stalls on the owner's laptop exist without the remote-control link (needs an unassisted run).
- Foot sliding amount (not yet measured).
- Physical-device touch reliability.
- Whether Mixamo has a usable padel/tennis backhand.
- Whether Blender is installed on the owner's laptop.

## Sources
- FIP Rules of Padel (application 01.01.2026): https://www.padelfip.com/wp-content/uploads/2025/12/FIP_Rules-of-Padel.pdf
- LTA Rules of Padel (IPF regulations): https://www.lta.org.uk/490bb5/siteassets/compete/padel/file/rules-of-padel.pdf
- London Padel Club on CrazyGames: https://www.crazygames.com/game/london-padel-club
- Measurements: repository tests listed in section 14; owner's clips of 18 Dec 2026.
