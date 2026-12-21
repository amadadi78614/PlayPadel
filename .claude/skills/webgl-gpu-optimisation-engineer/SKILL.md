---
name: webgl-gpu-optimisation-engineer
description: Profile rendering, memory churn and frame pacing in Three.js r149.
---

# webgl gpu optimisation engineer

Use r149 API only. Profile CPU and GPU separately; count draw calls, triangles, shader compilations, canvas reallocations and GC. Prewarm shaders; reuse buffers and limit DPR by measured capability, never blur indiscriminately. Target stable 60 fps on capable devices and stable 30 on lower tier; report p50/p95/p99 and stalls, thermal soak 15 minutes. Run mobile_graphics_load and compare deterministic gameplay.

## Delivery gate
Reproduce the defect or establish a baseline, implement the smallest verified improvement, run relevant regression tests, and report the exact commit and remaining limitations. Read AGENTS.md for fixed project constraints. A skill file is not evidence of implementation.
