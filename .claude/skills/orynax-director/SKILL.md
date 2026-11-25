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

## BEFORE GENERATING ANY NEW VIDEO: SCRIPT -> REAL RESOURCES -> OWNER START

Read `video_engine/PREPRODUCTION_GATE.md` **before** calling any video
generation action, private preview, production workflow or TTS. This is the
owner's required order, not an optional editorial suggestion.

First generate, source-check and finish the NARRATION SCRIPT. Then prepare a
complete per-scene `visual_requirements` inventory with concrete locations,
models, cast, camera subjects, rigs/physical movements, evidence modules,
sound_cues and synchronized transitions. Do not silently replace requested
resources with generic scenery. A telephone ring, footstep or paper click
must be produced by a real supported sound generator AND motivated by a
visualized action or actual setting.

Run the **no-video** report:
`python -m video_engine.preproduction_gate check <storyboard.json> --report <out.resources.json>`.
Send the owner scene-by-scene `blocking` issues and work only on the missing
resources. An otherwise excellent narrative is BLOCKED until all needed
resources exist and the inspection reads `READY_FOR_OWNER_REVIEW`.
The check must not trigger video generation, pre-render voice, a scheduled
job, a GitHub render workflow or a social-media publication.

AFTER the owner explicitly authorizes START, separately issue the
`authorize` receipt bound to the unchanged script and engine, then and
only then call the generator with `--start-authorization <receipt.json>`.
The generator will independently re-check the available assets before any
production call. If the engine or script changed, repeat the review.
A production receipt does NOT authorize upload: final MP4 inspection and
owner release approval stay separate.

## New default: cinematic fear (What if…?)
For new ORYNAX episodes, set `editorial_flags.narrative_format = "cinematic_fear"` unless the owner explicitly requests a documentary. Aim for 85–90% animated reconstruction by runtime, and 0–15% standalone explanation. A factual object handled in a living scene is preferable to a card. Keep dates/essential clues embedded in the scene; use an evidence card only if genuinely clearer, never as padding. Open on a visually legible, frightening hypothetical question in the first two seconds, explicitly hypothetical; distinguish it from sourced historical events. Never invent offender actions, motives, or historical details. Dramatic sound, silhouette, close-up, lighting and reaction build tension without gore. Every ~2 seconds introduce a real change of action, expression, subject, or viewpoint rather than repetitive zoom. Use 3 spoken words/s, short English captions (2–4 words), white bold with dark outline in the lower safe area, and sound synchronized with actual visible action. Plan all required models and rigs before owner start; no test renders.

### Owner-selected editorial direction: fictional What if simulations
The next episode is a fictional second-person psychological suspense simulation, not a historical case retelling with a question at the start. Use an explicitly fictional label in the video/description; no real people, false source claims, or invented historical case. Narration puts the viewer in an ordinary situation and develops escalating events, consequences and a final unsettling question. Use physical character interactions, not evidence boards. For a perpetrator-perspective premise, focus on accountability, harm to others and consequences, not techniques, evasion or glorification. Retain 3 spoken words/s, one-word synchronized captions, native cinematic staging, and separate owner approvals for production and release.
The existing true-crime source lock must remain intact for factual episodes. A fictional episode must receive a compatible, explicitly typed fiction storyboard path before START; never fabricate verified claims or disable factual validation to pass fiction through it. The current simulation draft is not an authorization.

### Psychological suspense writing for fictional simulations
Use the narrative information gap (curiosity about an unknown fact) and outcome anticipation (suspense about what happens next) together. Second-person concrete perception and recognizable situations support identification; use them as creative hypotheses, not guaranteed psychological effects. Open on a meaningful visual contradiction at frame zero, establish the What if premise quickly, then develop consequences with changing questions. Answer an active question before or while raising the next; deliver the promised scenario rather than withholding everything. No generic "you won't believe" lines, fabricated statistics, claims about the viewer's mental health, forced comments, or misleading real-crime presentation. Use emotionally precise, idiomatic US English, concrete nouns and verbs; vary sentence length without sacrificing the three words/sec target. Every beat must change what the protagonist sees, knows, feels, or must decide, with a new action or composition. Use callbacks that reinterpret a previously shown visual. End with a meaningful consequence and optional genuine moral question, not a generic CTA. Make horror immersive without depicting attack methods or evasion. Test competing hooks as editorial drafts, not separate paid renders. Evaluate the resulting retention empirically after publication, comparing comparable duration, topics and traffic; do not claim guaranteed virality or a specific neurological mechanism.
Research references: https://doi.org/10.1016/j.poetic.2022.101664 ; https://doi.org/10.3389/fpsyg.2018.01392 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC10614840/ ; https://pmc.ncbi.nlm.nih.gov/articles/PMC5507957/ ; https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/ .

### Source-kit direction, applied to fear
Write the three-beat hook (context, lean, snapback), first frame on action, second visible event by 2.5s. Author distinct actions on measured words and a new visual development about every second. For every animated shot plan four meaningful layers: action or witnessed reaction, living environment, parallax, plus facial/body/physical prop motion. No random procedural gestures or invented historical reactions. Use real 3D environmental effects and grounded props. Use close-up/reveal, wide, reaction coverage, continuous world-space motion and selective focus, with no decorative hard cuts inside a continuous shot. Keep contrast legible at night. Prefer 1–2 word pop captions. Keep physically timed Foley dominant over a quiet dread/psychological bed. Do not borrow comedy, characters, or case-specific claims from the reference. No extra renders or gates.

## Workflow
1. **Map the exact spoken phrases to concrete visual beats.** Keep `timing: "audio_led"`,
   but do not force one sentence = exactly one shot or a six-second shot. A 3-second
   reconstruction may share a film with a 9-second evidence explanation. One
   shot may contain multiple sentences ONLY when each has its own
   `narration_visual_lock.beats[]` mapping. Long investigations need enough
   source-backed evidence, orientation and chronology; don't cap to three
   documentary panels or pad with unrelated background images.
2. **Write visual cues the director can act on.** Concrete verbs and objects in the sentence and `visual_prompt`
   ("carved the vent", "launched a raft", "the letter demanded", "investigators traced the bills"). Abstract
   sentences should use a sourced explanatory graphic instead of a long idle reconstruction. Check which `RULES` keyword will fire.
   Every reconstruction must show a meaningful source-backed action or a concrete case-specific object reveal.
   Never substitute empty furniture for a visit, or an idle person beside a desk for an investigation.
   For a cinema visit, show the authored visitors in the auditorium with a readable screen and seats; for
   an examination, bind the actual document to the actor's hands, with reach, handling, gaze and return.
   Internal two-second edits should reveal a different meaningful detail or phase of the same ongoing action,
   not rely on optical zoom alone. Preserve genuine evidence-reading holds and never invent case events.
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
5. **Permanent visual defaults (all future episodes).** Source-compiled evidence modules automatically type factual text with frame-synchronized mechanical keys, retaining a complete reading hold wherever timing permits. Do not type ornamental headings, legal disclosures or repeat the narrator as a second paragraph. Dates, calls, timelines, press and case facts use the same evidence clock, not separate random sound tracks. Cast identity/age/presentation, meaningful physical actions and relevant objects must be planned for every reconstruction. Check the compiled shot plan before starting GitHub Actions, not by producing test clips.
6. **Rhythm targets.** Something meaningful changes every ~1–3 s (action, reveal, cut) — not a rule to force.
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

## Mandatory narration-to-shot lock and spoken-word choreography

**Before approving any NEW true-crime production plan**, read
`video_engine/NARRATION_VISUAL_LOCK.md`,
`video_engine/narration_visual_lock.py` and
`video_engine/narration_choreography.py`. `story_builder.build` now
automatically enables `narration_visual_lock_required`; real strict
true-crime preflight enforces it even when the flag was omitted.

For each shot, supply `narration_visual_lock.beats` with exactly ONE entry
for EVERY SPOKEN SENTENCE in order (including sentences in the same scene).
Each entry uses the **literal narration sentence** in `quote`, the
verified claim IDs actually narrated in that segment, and one or more
`anchors` for the visible ideas. A scene's original environment, location
or era NEVER counts as an anchor.

- `evidence_node` anchors refer to exact `narrative_evidence.nodes[].id`;
  each visible factual card must be anchored to a spoken phrase. The engine
  dynamically animates that *real* card at the measured word onset.
- `evidence_relation` anchors refer to source-compiled connections with
  `id: "n1:n2"` (from:to) and the independently verified
  relationship `claim_id`. Every rendered link needs an explicit voiced
  moment rather than a fixed timeline percentage.
- `prop` anchors refer to ONE existing, uniquely drawable and narration-
  specific object in the locked scene geometry. The camera focuses on that
  object at its spoken-word onset, never inventing a new piece.
- `actor_action` anchors refer to an *already planned and delivered*
  supported action type such as `actor_walk`, `actor_phone` or
  `actor_write`. The action's real movement must begin at the spoken verb.
  Camera follow, collision safety and contact audio take precedence; a
  document or a random object is NOT an adequate substitute for the action.

Example (literal narrative phrase and verified scene claim IDs must be used):

```json
"narration_visual_lock": {
  "beats": [{
    "quote": "Menlove Gardens East did not exist.",
    "claim_ids": ["c05"],
    "anchors": [{
      "function": "nonexistent_address",
      "kind": "evidence_node",
      "id": "n_address",
      "claim_id": "c05",
      "trigger": "did not exist"
    }]
  }]
}
```

For two concepts in the SAME sentence, provide multiple independently
source-verified anchors with their exact `trigger` phrases, separated enough
for viewers to follow them. Do not invent audio timestamps, add vague
`"related to the case"` notes or substitute ambient scenery. The film
engine reads directly measured Whisper word onsets; unrecognized cues and
missing visual subjects BLOCK production before any scene render.

An evidence node, relation or gesture must already exist in the intended
renderer; if not, design and source the missing capability before authorizing
production. The code-level preflight does not replace watching the real
finished video.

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

## Cuts between scenes: narration first, effects second

The film engine now provides `video_engine/cut_director.py` +
`editor.concat_directed`. **Never** specify arbitrary fades to dress up
an uninformative shot or to hide an unsourced historical jump. Default
to a clean hard cut at the boundary between two *spoken* ideas.

The renderer may choose a **0.2-second real audio/video dissolve** only
when an explicit time change is directly supported by a verified claim
in that incoming narration segment, the incoming scene has word-measured
visual cues, and no evidence revelation/actor movement would be preempted.
A same-room linked set, an incoming document, an investigation timeline or
an ongoing physical gesture should cut cleanly. Do not invent film time,
characters or alternate locations to make a transition visually interesting.

Keep each storyboard sentence in its actual chronological spoken order.
Variable shot duration and word-aligned evidence entrances remain primary;
cross-shot effects must never move narration relative to its intended
image. Before saying the cut director is verified, run its no-render
regressions and insist on inspecting the actual final MP4 before approval.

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
