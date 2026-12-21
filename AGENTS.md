# PlayPadel engineering instructions

Use the task-relevant SKILL.md files in .claude/skills (23 restored Three.js/Studio skills plus 20 project specialties). Read only the relevant files before work; apply actual tests rather than merely producing reports. Check existing instructions in CLAUDE.md. Prefer project-specific and r149-compatible guidance over newer Three.js APIs.

## Fixed constraints
- Three.js r149. Original or authorised assets only; no purchases. Blank character faces (keep blankFaces()). Preserve approved CAMC framing and FIP layout; no overhead frame or flashing court lights.
- Manual movement by default on phones; drag anywhere moves, tap service box serves. Do not introduce automatic player movement as a workaround.
- Keep scoring, formations and regression coverage. No test score writes to production. No main merge or deploy without explicit approval.
- Work from latest coordinated commit, use separate branch, identify stale branch conflicts and post changes on PR #21.

## Priority
P0: controls, physics, biomechanics, animation, Blender, art, GPU and real-device QA. P1: tactical AI, balance, sound, training, accessibility, release certification. P2: career, multiplayer, ranking, retention, commercialisation and operations only after the core is stable.

## Evidence
Run python src/build.py and python src/make_web.py where game source changes. Run relevant tests under tests/. Distinguish renderer-free simulation, browser emulation and actual GPU/hardware. Record failing or unavailable tests honestly. Do not loosen an invariant to make a failure disappear. Do not claim world-class quality or release readiness without real player evidence. Keep the user-approved original game identity.
