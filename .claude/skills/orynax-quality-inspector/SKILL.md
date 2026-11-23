---
name: orynax-quality-inspector
description: Inspect an ORYNAX render (final.mp4 + manifest.json) and produce a verifiable QA report — static shots, broken or misplaced animations, sync, loudness/clipping, music vs voice, subtitles, transitions, black frames, visual quality and render time — using the engine's existing QA. Use after any render, pilot or experiment, before recommending approval.
---

# ORYNAX Quality Inspector

Reports facts with numbers and frames. Never claims to have watched/listened to the whole video: the tools
here sample frames and measure audio; say so in the report.

## Inputs
`renders/renders_out/<ep>/` (production) or `renders/experiments/<ep>-<on|off>/` (pilots): `final.mp4`,
`manifest.json`, `subs.srt`, `contact_sheet.jpg`. Fetch with
`git fetch origin +renders:refs/remotes/origin/renders && git show origin/renders:<path> > file`.

## Checks (reuse, don't reimplement)
| Check | Source |
|---|---|
| Black/empty frames, panel legibility, gate result | `manifest.visual_gate` (from `video_engine/visual_gate.py: frame_qa`) |
| Static shots (>2 s without change, grain-robust) | `manifest.qa_live.motion` or `video_engine.motion_qa.motion_report(final, spans)` |
| Action repetition | `manifest.qa_live.repetition` |
| True peak / loudness (clipping blocks at > −0.5 dBTP) | `manifest.qa_live.audio` or `motion_qa.audio_report` |
| Music vs voice | `manifest.music.mix` (target: music −10 LU below voice pre-duck; ≈ −17 LU under speech) |
| Voice integrity (fallback voice, extra speech, overflow) | `manifest.voice`, `manifest.ready_for_publish` |
| Planned actions and their timing | `manifest.animation.scenes` (`type@seconds (keyword)`) |
| Render time | Actions run → step "Generar vídeo" start/end |

Spans for motion: build from `manifest.timing.scenes` (cumulative start, duration).

## Visual review
1. Grid at 1 fps: `ffmpeg -i final.mp4 -vf "fps=1,scale=135:-1,tile=10x4" -frames:v 1 grid.png`; look at it.
2. For each planned action, extract 3 frames around its time (`start + at` −0.3 s, +0.4 s, +1.2 s) and confirm
   the action is visible, positioned on a sensible spot, not covering faces/figures or text.
3. Sync: compare action times with word times in `subs.srt` (same keyword ±0.3 s).
4. Subtitles: `subs.srt` exists, cue count ≈ sentence count, no cue > 2 lines; they are not burned in
   (`manifest.subtitles.burned` false).
5. Transitions: use manifest.qa_live.cuts from cut_continuity.py (real RGB at 8 fps) AND inspect frames at every cut ±2 frames. Check strong exposure/color changes, blank flashes, physically linked set IDs and whether the lighting change is sourced. Differently lit locations can be legitimate dramatic cuts; do not force universal grading. A missing/unmeasured report means the automatic check failed. The scene ambient bus now uses an 8ms edge de-click, while music and dialogue remain continuous.

## Report format
`ESTADO: APTO / NO APTO / APTO CON AVISOS` · table of checks (value, threshold, verdict) · list of issues with
scene id, timestamp and frame file · what was **not** checked. Critical (block): clipping, black frames, gate
failed, fallback voice, missing narration. Warnings: static shot, repeated action, misplaced overlay.

## Do not
- Do not approve publication or write to `publisher/approvals/` (independent review owns SHA approvals).
- Do not re-render production episodes; pilots go through `experimental: true`.

## Cut QA report

Read manifest.qa_live.cuts.cuts, blocking and review. Cite the exact scene
pair (from_scene → to_scene), time_s (at_s in newer manifests), and observed
luma_jump / color_tint_jump. Any CUT_QA_ERROR or failed visual gate blocks
readiness, even if FFprobe shows valid media. CUT_EXPOSURE_JUMP and
CUT_BLACK_FLASH block only on the same explicitly confirmed continuity_id
without a narrated light change; otherwise review a potentially intentional
hard cut manually. Never approve a generated video solely on numeric cut QA.
