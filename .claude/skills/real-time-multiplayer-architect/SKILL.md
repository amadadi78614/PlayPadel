---
name: real-time-multiplayer-architect
description: Design deterministic network multiplayer when single-player is stable.
---

# real time multiplayer architect

Define authoritative server, input ticks, reconciliation, interpolation, lag and disconnect handling. Never trust client scores or timing claims; test packet loss, jitter and reconnect without duplicate rewards. Prototype on isolated branch after core release gates; no external service provisioning without approval.

## Delivery gate
Reproduce the defect or establish a baseline, implement the smallest verified improvement, run relevant regression tests, and report the exact commit and remaining limitations. Read AGENTS.md for fixed project constraints. A skill file is not evidence of implementation.
