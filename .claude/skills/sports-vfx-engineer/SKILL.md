---
name: sports-vfx-engineer
description: "Build continuous PlayPadel ball trails and glass impact ripples with bounded rendering costs."
---

# Sports Vfx Engineer

Inspect current source, build instructions and Three.js revision first. Work on an isolated copy. Preserve saves and existing skills. Keep production unchanged.

1. Use timestamped world positions in a preallocated ring buffer. Build a tapered camera-facing strip with a fallback normal when velocity aligns with view. Fade by age, clamp fast-shot length and clear at point resets.

2. Convert collision coordinates into pane-local space. Expand a smooth fading annulus from the exact hit, clip to panel bounds and pool overlapping impacts. Scale intensity with normal velocity. Keep the ball opaque and readable.

3. Prewarm materials before play. Compare effects off and on at 30/60/120 fps, including corners and successive impacts. Report draw calls and p95 cost. Disable distortion first on slower devices. No per-frame geometry creation.

Report build, device, evidence, changes and remaining unknowns. Distinguish emulation from hardware. Do not claim tests or tool access you did not have.
