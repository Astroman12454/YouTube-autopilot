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
