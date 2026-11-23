---
name: orynax-director
description: Plan camera, narrative actions, ambient, sound and rhythm for an ORYNAX episode from its script/storyboard, synced to the narration. Use when writing or reviewing a storyboard or library plan (library/<case>/plan.json, storyboards/*.json), deciding what each shot shows and does, or explaining why a scene got a given animation. Reuses video_engine/animation_director.py; never invents a parallel schema.
---

# ORYNAX Director

Plans *what happens* in each shot. The engine already has an automatic director — this skill uses it, reads its
output and, when needed, writes explicit overrides that respect its schema.

## Read first
- `video_engine/LIVING_SCENES.md` (architecture, limits) and `video_engine/INTERFACE.md` (storyboard contract).
- `video_engine/animation_director.py`: `RULES`, `ACTION_SOUND`, `WORLD_ACTIONS`, `SCREEN_ACTIONS`, `AMBIENTS`,
  `plan_scene`, `sanitize`, `direct`.
- `library/README.md` + `video_engine/story_builder.py` if the input is a ChatGPT library script.

- `references/direccion-cinematografica.md` — direction grammar distilled from Lemo-Opuscar (MIT): story
  structure, rhythm and reading times, camera, sound layers, delivery self-check, and style recipes
  (archive light table, silent film, satellite briefing, dossier) mapped to Remotion. Project rules win on conflict.

## Workflow
1. **Map sentences to shots.** One sentence = one shot (`timing: "audio_led"`). Most shots `reconstruction_3d`;
   at most 3 panels (title_card, calendar, document, evidence_board, map, timeline) and only with claim-backed text.
2. **Write visual cues the director can act on.** Concrete verbs and objects in the sentence and `visual_prompt`
   ("carved the vent", "launched a raft", "the letter demanded", "investigators traced the bills"). Abstract
   sentences only get camera + ambient. Check which `RULES` keyword will fire.
3. **Dry-run the automatic plan** (no TTS, no cost):
   ```python
   import json
   from video_engine import animation_director as ad
   sb = json.load(open("storyboards/<ep>.json"))
   segs = {g["scene_id"]: g["text"] for g in sb["narration"]["segments"]}
   words = {s: [[round(i * 0.36, 2), w] for i, w in enumerate(t.split())] for s, t in segs.items()}  # approx timing
   durs = {s: round(0.12 + len(t.split()) * 0.36 + 0.45, 2) for s, t in segs.items()}
   for sc in sb["scenes"]: sc["_text"] = segs.get(sc["scene_id"], "")
   sb, rep = ad.direct(sb, durs, words, "mystery")
   print(json.dumps(rep, indent=1))
   ```
   Real runs use Whisper word times (`work/words.json`), so `at` values shift slightly; patterns and actions match.
4. **Fix with intent, not noise.** If a shot gets the wrong action (e.g. a keyword inside another word), change the
   sentence's `visual_prompt` or add an explicit `scene.animation` (it wins over the automatic plan and is passed
   through `sanitize`). Explicit form:
   ```json
   "animation": {"version": 1,
     "camera": [{"t": 0, "zoom": 1.06}, {"t": 1.2, "zoom": 1.34, "x": 120, "y": 80, "ease": "inOut"}],
     "actions": [{"type": "grate_open", "at": 1.1, "x": 0.5, "y": 0.64}],
     "ambient": ["flicker"], "sfx": [{"sound": "metal_scrape", "at": 1.1, "gain_db": -4}], "bed": "prison_tone"}
   ```
   Only catalogue types; ≤2 actions per shot, ≥0.9 s apart; no action more than 3× per video; never the same camera
   pattern twice in a row; `date_stamp.text` only from the shot's `lower_third`.
5. **Rhythm targets.** Something meaningful changes every ~1–3 s (action, reveal, cut) — not a rule to force.
   First second: strongest image + hook title; mid-video: a re-hook (reveal); last shot: open or conclusive ending.

## Do not
- Do not add new action names here — that is `orynax-animator` work (TS + Python lists + test).
- Do not turn on `animation.enabled` in `video_engine/config.yaml`; Luis approves the pilot first.
- Do not touch `publisher/`, approvals, SHA files or `renders_out/` MP4s.

## Case-specific visual direction (required for new research plans)

For a NEW library plan, set "direction_contract_version": 2 at plan root.
Every physical shot must contain "visual_story" with:
- role: orientation / approach / action / absence / discovery / investigation / evidence / contrast / aftermath / judicial / turning_point / unresolved / transition
- subject: kind prop, cast, environment, board or negative_space, plus id
- claim_ids: facts verified by the narration in that exact scene
- why_this_image: one specific sentence explaining what the viewer learns from the real subject

Example for an established campsite: "visual_story": {"role":"orientation","subject":{"kind":"prop","id":"tent"},"claim_ids":["c01"],"why_this_image":"The pictured tent establishes the documented lakeside camp."}.

Use ONLY elements physically present in the locked recipe or scene. Never add
weapons, suspects, injuries or false evidential documents for visual variety.
A change from pan_left to pan_right is not a new dramatic image.
Three consecutive shots with the identical role and subject are blocked.
Existing real prop focus flows into composition_director for 9:16 framing QA.
Before production, inspect semantic_story.direction via story_builder's
preproduction report. If a subject is absent, build an actual model with its
appropriate provenance or redesign the shot; do not fall back to repeated offices.
No video generation or release without explicit owner instruction.

## Timed reveals (camera attention, not fabricated evidence)

For new *visually directed* plans optionally set "reveal_contract_version":1.
Use one or two "visual_story.reveal_beats" for the entire episode, only when
there is an existing distinctive modelled prop. More scenes need not have reveals.
Each beat must provide mode "camera_attention", trigger (an exact phrase in that
scene's narrated English words), subject {"kind":"prop","id":"tent"}, and a
claim_id verified by the same scene.
If the phrase appears more than once, set a 1-based "occurrence" (e.g. 2)
explicitly; otherwise preflight blocks the ambiguous cue. The camera starts
focusing only when the selected verified spoken words begin, never before.
The timing application is atomic: a failed cue anywhere leaves ALL camera
plans unchanged, so repair the complete report instead of accepting partial edits. Do not claim the object appears from
nowhere: the change is a timed shift of camera attention to an existing prop.
Never schedule an attention camera over an actor's real walk, take, run, or an
author-written camera animation. The film engine resolves cue onset using
real voice word alignment after narration, not text-length guesses. Too-early
cues, missing words, poor geometry or overlapping cues block new production.
Existing evidence_board/document animations remain handled by evidence_motion;
never overlay or double-sound a separate evidence module.

No new videos may be rendered or uploaded until explicitly requested.

## Continuity-aware cut planning

When two consecutive shots ACTUALLY depict the same physical room/lakeshore
at the same point in the story, assign the SAME nonempty
staging.continuity_id in both shot plans. Do not assign shared IDs merely
because scenes use the same generic recipe (e.g. two forest paths). Keep
lighting time, rain and physical practical light consistent unless sourced
narration establishes a change. Explicit continuity IDs allow the final
RGB-frame cut gate to identify unexplained black flashes and exposure jumps.
Do not smooth every visual cut by adding fades or dramatic whooshes: a hard
cut to another location can deliberately contrast color or light.
The model should NEVER claim a cut has been inspected before the MP4 exists.

## Required subtitle policy: clean visual master

ORYNAX never burns dialogue subtitles into the video image. Platform viewers
choose captions using YouTube, TikTok or Instagram's own controls where
available; availability and language accuracy depend on each platform.
Do not add repeating transcription text as lower_third, scene overlay, image
asset or storyboard decoration to work around the setting. Date cards, case
names, documentary exhibit labels and factual evidence annotations are
permitted only when they serve real visual storytelling, not as line-by-line
narration captions. Word timings may be used privately for timing QA and
external .srt sidecars, not for burning a caption layer into MP4.
Never override output.burn_subtitles: false. This is a pre-render invariant.
