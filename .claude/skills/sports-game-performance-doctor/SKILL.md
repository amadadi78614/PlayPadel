---
name: sports-game-performance-doctor
description: "Diagnose PlayPadel freezes, slow rallies, garbage collection and rendering stalls."
---

# Sports Game Performance Doctor

Inspect current source, build instructions and Three.js revision first. Work on an isolated copy. Preserve saves and existing skills. Keep production unchanged.

1. Run a 60-second baseline and three repeats on the affected machine with the tab visible. Include point ends, first smash, glass and rematch. Record browser, GPU, build, quality, pixel ratio and remote control state. Repeat locally without automation.

2. Log frame intervals in a fixed-size buffer. Separate input, simulation, animation, draw submission and GPU timing when supported. Mark visibility changes, shader compilation, shadow reallocations and intentional time scaling. Capture a Chrome trace around the worst event.

3. Report p50/p95/p99 and maximum frame interval, counts over 50/100/400 ms per active minute and longest hidden gap separately. Isolate one subsystem per run. Recheck the fix over 30 minutes. Any unexplained visible rally stall over 100 ms stays open.

Report build, device, evidence, changes and remaining unknowns. Distinguish emulation from hardware. Do not claim tests or tool access you did not have.
