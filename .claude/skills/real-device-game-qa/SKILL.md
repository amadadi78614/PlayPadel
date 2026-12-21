---
name: real-device-game-qa
description: Certify real Android, iOS and desktop gameplay and rendering.
---

# real device game qa

Separate real hardware from emulation and renderer-free simulation. Record build SHA, hardware, browser, orientation, quality, frame timings and manual inputs. Cover first launch, cached upgrade, rotations, background/resume, full matches, glass, timing, controls and accessibility. Require evidence of no control lock or crash; mark untested hardware explicitly. Never certify from passing scripts alone.

## Delivery gate
Reproduce the defect or establish a baseline, implement the smallest verified improvement, run relevant regression tests, and report the exact commit and remaining limitations. Read AGENTS.md for fixed project constraints. A skill file is not evidence of implementation.
