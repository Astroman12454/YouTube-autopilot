---
name: orynax-animator
description: Implement or fix reusable ORYNAX animations in the Remotion engine (Living.tsx actions/ambient, Scene2D/Still2D camera, Board2D panels) without breaking compatibility, performance or fallbacks. Use when adding a new action or ambient effect, changing camera behaviour, or debugging how a scene renders in video_engine/render3d.
---

# ORYNAX Animator

Builds animation *capabilities* for the existing engine. Remotion 4.0.545 (pinned — do not upgrade; the
`remotion` plugin skills are the reference for APIs: `remotion-markup`, `remotion-best-practices`).

## Map of the engine
- `video_engine/render3d/src/Living.tsx` — `cameraAt` (keyframes, clamped so no empty borders), `WORLD`
  (actions that move with the camera), `SCREEN` (graphic overlays), `AMBIENT`; exported `WorldActions`, `ScreenActions`.
- `Scene2D.tsx` — vector scenes; uses `cameraAt` (background zoom vs foreground ×1.25 = parallax), renders
  `WorldActions` inside the foreground group and `ScreenActions` above the scene, below `GradeOverlay`.
- `Still2D.tsx` — AI illustration + camera only (no automatic layer separation: it causes artefacts).
- `Board2D.tsx` — panels; own internal animations + slow continuous push.
- AV3 (experimental, `animation.av3`): `Atmos.tsx` (WebGL atmosphere: water, fog, volumetric beams, dust, rain),
  `Rig.tsx` (articulated silhouettes + `figures_cross`/`raft_launch`/`grate_stuck`), director `video_engine/av3.py`.
  Sounds for rig actions must use the same phase formula as the TSX clip (see `av3._cycle_times`).
- Python side: `video_engine/animation_director.py` lists (`WORLD_ACTIONS`, `SCREEN_ACTIONS`, `AMBIENTS`,
  `ACTION_SOUND`), `video_engine/sound_design.py` (`EVENTS`, `bed`), `video_engine/providers/render3d.py: build_props`.

## GSAP choreography (`@remotion/gsap`, pinned 4.0.545 + gsap 3.15.1)
- Use `useGsapTimeline` for multi-element choreography (staggered reveals, clip-path wipes, stroke drawing,
  focus/dim of earlier beats). Reference implementation: `TimelineBuild` in `NarrativeEvidence.tsx`.
- Positions in seconds = `frame / fps`; keep the same onset frames the Python side uses
  (`narrativeBeatFrames`, `evidence_motion.py`) so SFX cues still land on each reveal.
- Rules enforced by the hook: no callbacks, no `play/seek`, synchronous builder, DOM/SVG targets only,
  no unseeded randomness, no free `gsap.to`. `fromTo` on hidden-until-later elements needs `immediateRender:false`.
- Verify with `npx remotion still … --frame=N --browser-executable=<chromium>`; render the same frame twice to
  confirm determinism (pixel-identical).
- Direction rules (timing, holds, readable durations, camera grammar): `.claude/skills/orynax-director/references/direccion-cinematografica.md`.

## Adding an action (checklist)
1. Add a deterministic renderer to `WORLD` or `SCREEN` in `Living.tsx`: pure function of `(a: Action, t)`;
   use `prog(t, a, dur)`, `live(t, a)`, `Easing`; positions normalised (`a.x * W`, `a.y * H`); nothing random
   (use index-based pseudo-noise like `((Math.sin(i*91.3)*43758.5)%1+1)%1`). Return `null` before `a.at` when it
   should not be visible.
2. Add the name to the matching list in `animation_director.py`, a `RULES` entry (keywords + priority) and an
   `ACTION_SOUND` entry (or none: silence beats a wrong sound). New sound → function in `sound_design.EVENTS`,
   normalised with `_norm`.
3. Keep cost low: ≤ ~100 SVG nodes per action, no filters per frame except existing grain, no external assets.
   Budget measured on Actions: whole video 9–11 min; a single 4 s shot ~30–70 s. If a change pushes a shot past
   ~90 s, simplify.
4. Verify:
   ```bash
   cd video_engine/render3d && npx tsc -p .
   cd ../.. && python -m pytest -c video_engine/pytest.ini video_engine/tests -q -m "not slow"   # includes catalogue-sync tests
   ```
   Then render one shot locally with the action (props from `build_props`) and look at 4 frames:
   `npx remotion render src/index.ts Scene2D /tmp/x.mp4 --props=/tmp/p.json --browser-executable=$REMOTION_BROWSER_EXECUTABLE`
   (full renders only: partial `--frames` renders can come out black).

## Framing and safety rules
- Text/graphics stay inside the 9:16 safe area: nothing important below y≈0.75 (platform UI) or right of x≈0.86.
- Camera keys: zoom 1.02–1.6; offsets are clamped by `cameraAt`; never animate scale below 1.0 on full-bleed layers.
- Fallback must keep working: a scene with no `animation` must render exactly as before; `ORYNAX_ANIMATION=off`
  disables the director. Do not change props that the publisher or existing storyboards rely on.
- No gore, no readable fake documents (draw text as bars), no real logos or faces.
