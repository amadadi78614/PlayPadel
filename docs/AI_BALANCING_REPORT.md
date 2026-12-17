# AI balancing and player contribution (brief v4 §9–§10)

Tool: `tests/agents.test.js [matches] [levels] [agents]`, accelerated (no rendering), real simulation via `stepFrame`, inputs applied per simulation step. 30 matches per cell, seeds 1000–1029, opponents drawn from each level's rating band (club .12–.38, regional .30–.58, pro .70–.95). "Before" = partner takes every ball it can reach; "after" = partner leaves balls on your half that you can reach and calls "Yours!".

Agents: passive (serves only), spam (normal shot every 0.3 s, no movement), random (random movement and shots), basic (game's positioning assist + swing when the ball is within 0.5 s), timing (assist + swing 0.06–0.14 s before contact), tactical (timing + lob when both opponents are at the net, otherwise aim away from them). Agents D–F use machine-perfect reactions: they show the ceiling of the mechanics, not how a human plays.

| Level | Agent | Win % before | Win % after | Points % after | Your share of team shots | Rallies you never hit | Avg rally |
|---|---|---|---|---|---|---|---|
| club | passive | 0 | 0 | 32 | 0% | 100% | 2.7 |
| club | spam | 37 | 50 | 49 | 33% | 55% | 4.7 |
| club | random | 3 | 0 | 33 | 53% | 55% | 3 |
| club | basic | 97 | 97 | 68 | 59% | 32% | 8.4 |
| club | timing | 100 | 100 | 81 | 60% | 37% | 8 |
| club | tactical | 100 | 100 | 83 | 56% | 37% | 6.3 |
| regional | passive | 0 | 0 | 24 | 0% | 100% | 2.9 |
| regional | spam | 17 | 13 | 40 | 32% | 56% | 4.9 |
| regional | random | 0 | 0 | 28 | 53% | 56% | 2.9 |
| regional | basic | 90 | 83 | 60 | 60% | 30% | 8.8 |
| regional | timing | 100 | 100 | 75 | 60% | 33% | 9.8 |
| regional | tactical | 100 | 100 | 79 | 56% | 36% | 7.3 |
| pro | passive | 0 | 0 | 16 | 0% | 100% | 3.2 |
| pro | spam | 0 | 0 | 26 | 29% | 59% | 5.7 |
| pro | random | 0 | 0 | 14 | 53% | 59% | 3.1 |
| pro | basic | 27 | 13 | 41 | 61% | 24% | 11.5 |
| pro | timing | 83 | 77 | 56 | 62% | 25% | 13.1 |
| pro | tactical | 100 | 100 | 72 | 61% | 25% | 9.7 |

## Findings
1. **Deliberate play is rewarded strongly.** At every level win rate rises with decision quality: passive 0%, random 0–3%, spam 0–50%, basic 13–97%, timing 77–100%, tactical 100%.
2. **A passive human does not get carried.** Passive players lose every match (16–32% of points); rallies average ~3 shots. The audit concern that the partner sustains long rallies alone is not reproduced here (the audit's passive runs had longer rallies; its harness and build differed).
3. **Button spam at Club: 37% (before) / 50% (after) of matches**, falling to 13–17% at Regional and 0% at Pro. Cause: a tap 0.8–1.3 s before contact is buffered and played on time as a clean shot, so tapping every 0.3 s always lands one tap in that window. Open (P2): narrow the clean-buffer window or tie it to the Beginner assist, then re-run.
4. **The partner change has no measurable effect on results** (differences are within the noise of 30 matches) and the human's share of team shots stays ~55–63% for skilled agents. Kept because it is correct doubles behaviour, with an on-screen call.
5. **Pro is beatable every time by a perfect-timing tactical bot.** Human reaction time and precision were not modelled, so this does not prove Pro is too easy for people; it does show Pro's AI has no answer to well-placed lobs (P2: smarter Pro positioning against lobs).
6. Zero stalled matches and zero invalid scores in 1,080 matches.

## Not done
Agent G (advanced planning), per-shot accuracy, forced/unforced error split, court-coverage maps, human playtest data.
