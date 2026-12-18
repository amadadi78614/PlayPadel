# PlayPadel – notes for Claude

## Three.js skills (.claude/skills)
- Installed from cloudai-x/threejs-skills (MIT), commit 0e18186, with `npx skills add cloudai-x/threejs-skills`. Pinned in skills-lock.json; reviewed before install: markdown only, no scripts.
- The skills target three.js r186. PlayPadel ships three.js **r149** (`web/three.min.js`, global `THREE`, WebGLRenderer). Before using an API from a skill, check it exists in r149 (e.g. no `THREE.Timer`, no WebGPU/TSL, `renderer.compile` is synchronous, no `compileAsync`).
- Most relevant here: threejs-animation (Mixamo clips, blending), threejs-shaders (glass ripple, ball streak), threejs-lighting and threejs-materials (court look, shadows), threejs-performance (stalls on integrated GPUs), threejs-textures, threejs-postprocessing.
- threejs-react-three-fiber does not apply (no React).

## Ground rules
- Source of truth is `src/parts/*`; build with `src/build.py` then `src/make_web.py`.
- Nothing goes to lowveldpadel.co.za/play without the owner's explicit approval.
