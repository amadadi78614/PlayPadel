# Shared contact model (integration branch)

Problem (ChatGPT's measurement, reproduced): the game counted a hit whenever the ball came within ~1.2 m of the
player's body centre, in any direction. The racket is 0.4-1.0 m to one side and in front of the body, so the
animation could not meet the ball: 22 of 153 simulated hits had the racket face within the ball's radius, even
after the bounded arm IK.

## The model (one function for gameplay and animation)
`contactFit(player, ball)` in src/parts/c_game.js:
1. Swing arcs measured from the real clips (`tests/contact_arcs.cjs`): racket-head centre, hand and shoulder along the
   front part of the forehand, backhand and overhead (three bodies averaged, spread under 8 cm; mirrored for left-handers).
2. Movements a player really makes at contact, each bounded:
   - extra shoulder turn up to ±0.5 rad (prepared during the approach, so little snap at contact);
   - knee bend up to 0.45 m for low balls, small jump for overheads (0.35 m near the net, 0.15 m further back);
   - arm adjustment up to 0.30 m (AI 0.30-0.45 by reach; +0.05 with the assist setting). The hand may come in towards
     the shoulder or swing round it, never stretch beyond the arm's length (the arm is straight at contact).
3. A hit is legal only if the racket centre is within `CONTACT_TOL` = 0.13 m of the ball after those movements
   (the racket face is about 0.26 × 0.27 m). Checked at the ball's current and mid-step positions (swept).
4. The animation applies the same solution: the clip is set to the chosen point on the swing arc, the body turns by
   the chosen extra angle, the knees bend / body rises by the chosen amount (`applyStance`, same leg solver as the
   split-step), then ChatGPT's bounded arm IK (`solveContactArm`, unchanged) closes the remaining gap.
5. Positioning uses the same geometry: players move to where the racket (not the body) meets the ball
   (`strokeTarget`), choosing the playable point on the ball's path they can reach in time (`interceptFor`).
   The assist pulls you to that stance.

Not done: no hitbox enlargement, no teleporting, no effects hiding a miss. A ball the model cannot meet is a miss.

## Changes to ChatGPT's functions
- `animateReal` contact branch: uses the model's arc time instead of the fixed strike frame; applies the model's
  extra turn and stance before calling `solveContactArm`.
- `solveContactArm`, `applySplitRig`, `makeContactRig`, `courtCamera`, ball effects: unchanged.
- `shot()`: `p.visualHit` carries the model's solution (arc time, turn, lift, residual).

## Measured (tests/candidate-contact.cjs, ChatGPT's own test)
| | Before (4b6178c) | After |
|---|---|---|
| Hits with racket face within the ball's radius | 22 / 153 (14%) | 99 / 106 (93%) |
| Median racket-face error | 0.45 m | 0.003 m |
| 95th percentile | 1.04 m | 0.12 m |
| Worst | 1.37 m | 0.16 m |
