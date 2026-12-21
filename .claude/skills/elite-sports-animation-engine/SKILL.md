---
name: elite-sports-animation-engine
description: Implement responsive locomotion, blend trees, foot planting and racket contact.
---

# elite sports animation engine

Measure stride duration against simulation speed; distinguish ready, split-step, shuffle, crossover, sprint, brake and recovery. Blend using actual vx/vz/yaw and time-to-contact; never override simulation x/z. Keep planted feet stable and avoid stretched limbs. Check real rigs at 30/60/120 Hz, both sides and handedness with athletic-ready-plant, athletic-contact-transition and candidate-contact-frame. Reject visible skating or delayed first step.

## Delivery gate
Reproduce the defect or establish a baseline, implement the smallest verified improvement, run relevant regression tests, and report the exact commit and remaining limitations. Read AGENTS.md for fixed project constraints. A skill file is not evidence of implementation.
