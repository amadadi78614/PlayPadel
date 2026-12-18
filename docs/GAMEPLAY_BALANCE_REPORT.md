# Gameplay balance report (brief v5)

## Audit-comparable table (audit harness: Math.random → LCG 1664525/1013904223, seeds 42–51, 60 Hz, fresh career, first to 3, player serves first, sound off; 10 matches per row: too small to conclude from)
| Metric | Audit (66b4fbe) | Re-run on live build | New build |
|---|---|---|---|
| Club mash wins | 3/10 | 1/10 | 4/10 |
| Regional mash wins | 0/10 | 2/10 | 0/10 |
| Pro mash wins | 0/10 | 0/10 | 0/10 |
| Club mash points | 46.9% | 44.1% | 47.8% |
| Regional mash points | 36.1% | 41.6% | 39.0% |
| Pro mash points | 26.5% | 28.1% | 27.4% |
| Club serve-only points | 30.1% | 32.3% | 26.4% |
| Regional serve-only points | 30.6% | 28.0% | 25.9% |
| Pro serve-only points | 18.6% | 16.3% | 16.4% |
| Club timed wins | 5/10 | 7/10 | 7/10 |
| Club timed points | 50.0% | 53.4% | 51.1% |
| Club timed winners | 8 | 12 | 23 |
| Club timed human shots | — | 237 | 359 |
The re-run on the live build does not reproduce the audit's numbers exactly (their harness consumed random numbers differently before the match), so compare the last two columns.

## Larger validation (tests/agents.test.js, 100 matches per cell, seeds 1000–1099, same seeds both builds)
| Level | Agent | Live build | New build | 95% CI (new) |
|---|---|---|---|---|
| Club | spam | 22% | 15% | ±7 |
| Club | basic (assist + swing when ball < 0.5 s) | 96% | 90% | ±6 |
| Club | timing (assist + swing 0.06–0.14 s before contact) | 100% | 99% | ±2 |
| Regional | spam | 10% | 5% | ±4 |
| Regional | basic | 82% | 67% | ±9 |
| Regional | timing | 100% | 98% | ±3 |
Human share of team shots (new): spam 30–31%, basic 58%, timing 60%; rallies without the human: spam 57–59%, basic/timing 32–34%.

## Against the brief's design hypotheses
- Serving only: 0% wins at all levels (target <5% / ~0) ✓
- Random/spam: Club 15% (target 5–15%) borderline ✓; Regional 5% (<5% target) borderline
- Timing only: Club 99% vs hypothesis 40–60%. The timing agent has machine-perfect reactions and uses the positioning assist, so it is closer to "timing and positioning" (65–80%) and still far above it. **Club is too easy for precise play.** Not changed yet: lowering Club difficulty for skilled players needs human playtest data first (beginners are the Club audience).

## Limitations
Agents are bots with perfect reactions. No human playtest data. Single engine (Chromium V8), software rendering.
