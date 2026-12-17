# Frame-rate consistency (brief v4 §8)

## Before
- Only the ball used a fixed 1/120 s step; players, AI planning, serve timers and effects advanced by frame time.
- `dt = min(.05, frameTime)`: below 20 fps, game time was silently dropped (10 fps ran the game at half speed).
- Physics, AI decisions and cosmetic effects all drew from `Math.random`; draw-loop effects consumed numbers at a rate tied to the frame rate.
- Per-match state (ball accumulator, player cooldowns/targets, input, rally) carried over from the previous match or the menu scene.

## Architecture now
- `stepFrame(frameDt)`: real time is accumulated, bounded to 0.25 s (a stall or backgrounding never fast-forwards a rally), and the whole simulation (`update`) runs in fixed 1/120 s steps, at most 30 per frame (on a very slow device the game slows down instead of spiralling).
- Hitstop/slow-motion tick inside the fixed step in real seconds and scale game time only.
- Random streams: `RNG.game` (mulberry32) for all gameplay (physics, AI shot choice, errors, positioning), seeded per match by `startMatch()` (`ctx.seed` for replays, recorded in `S.seed`); `Math.random` only for cosmetics (camera shake, crowd, particles, sound pitch). Menu-time randomness (opponent generation, coin toss) is outside the match.
- `startMatch()` resets every transient: players, ball, input, rally, accumulators, planning timer.
- Rendering stays per frame; with a 120 Hz simulation no interpolation was needed for smoothness at ≤120 Hz displays (interpolation for 144 Hz+ is a possible refinement).

## Evidence: `tests/determinism.test.js` (27/27)
Same seed, same scripted inputs (applied per simulation step through a test-only step hook): identical scoring sequences at 5, 10, 15, 20, 30, 45, 60, 90, 120 and 144 fps, fluctuating 20–144 fps and repeated 0.4 s stalls, for two seeds; a different seed gives a different match.

## Tolerance
Scoring decisions must be identical. Physics state is compared exactly (no tolerance) because the step sequence is identical; this holds on one engine (V8). Cross-browser floating-point differences were not tested.

## Remaining
- Human input arrives between frames and is applied at the next step; latency is ≤1 frame + ≤8.3 ms. Input-to-visible-action latency was not measured on a device.
- Online play would need input timestamps mapped to simulation steps (the step hook shows the mechanism).
