# ORYNAX — Lake Bodom editorial rebuild (PRIVATE, NO RENDER)

**Status:** previous video REJECTED by owner. This document is a creative-direction
brief and edit blueprint, **not** a schema-valid production storyboard or a release
approval. No paid images, TTS, clip renders or publications are authorized by it.

## Why the previous candidate failed

The rejected 9x5-second storyboard contained nine `reconstruction_3d` shots and
zero information modules. Varying camera motion/forest geometry did not supply
investigative information; walking was sluggish; a salvage audio edit assigned
word-proportional offsets instead of matching actual spoken phrase boundaries.
The old technical MP4 pass did not establish narrative/AV quality.

## New narrative contract

- Target approximately **45–50 seconds**, subject to verified narration duration.
  English-language true crime, cinematic illustrated 2D. Use **audio-led** editing,
  never slow or hold an actor to fill time; shorten or split a shot instead.
- Five reconstructions, four explanatory visual modules (4/9 = 44%). Alternate
  reconstruction, geography, concrete facts, evidence, and a sourced timeline.
- Visually distinguish **verified fact**, **illustrative reconstruction**, and
  **unresolved question**; no fake police photos, faux historical documents,
  invented suspects, inferred murder weapon or proof connections.
- Never imply the acquitted survivor was guilty. Harm need not be sensationalized;
  retain the original case's factual uncertainty.
- Map must be limited to sourced general geography. Do not fabricate a precise
  tent position, trajectory, attacker route or GPS coordinates.

## Editorial sequence (times illustrative; actual cuts follow the real WAV)

| # | Approximate slot | Visual module | Spoken fact and claim ID | Concrete screen action and reason |
|---|---|---|---|---|
| 1 | 0–4.5s | **reconstruction_3d** | Four campers; three dead by dawn (c01, c05) | Start on a *recognizable tent*, cut to four anonymous **symbolic** silhouettes at campsite, then a sharp hard cut to the silent morning tent. Short, readable cuts; **not** a drifting empty lake. |
| 2 | 4.5–10s | **map** | Lake Bodom, Finland, June 1960 (c02, c03) | Geographic push-in Finland → Espoo / Lake Bodom with *general* labels only. Case date types in as narrator speaks. No invented route or exact crime-site pin. |
| 3 | 10–15s | **reconstruction_3d** | Campers set up the tent by the wooded shoreline (c03) | Human-paced purposeful arrival and tent establishing detail. Two dynamic framings; actors cannot cross trees, water, equipment or one another. |
| 4 | 15–20s | **reconstruction_3d** | Attack during the night (c04) | Moonlit tent detail → rapid shift of camera viewpoint → abrupt cut to dawn. No fabricated offender, weapon or first-person attack reenactment. |
| 5 | 20–25s | **evidence_board** | Three murdered, one survived injured (c05) | Four clear **illustrative icon slots**; three labeled 'KILLED', one 'SURVIVED'. Reveal each status on the exact corresponding spoken beat, with factual-source marker. Not false portraits. |
| 6 | 25–31s | **reconstruction_3d** | Search of nearby woods and shore (c06) | A moving search action with visible beginning/end; track from actual search area set to lake-edge view. No imaginary forensic find. |
| 7 | 31–37s | **document** | Weapon never recovered; original tent preserved (c06, c07) | Two contrasted source-backed cards: 'WEAPON: NOT RECOVERED' and 'TENT: PRESERVED'. Motion and sound follow each voice reveal. Illustrative case summary, **not** a photo or original police form. |
| 8 | 37–43s | **timeline** | 1960 murders → 2005 trial → acquittal (c02, c05, c08) | Dates and outcomes animate sequentially, with clear **ACQUITTED** conclusion and no insinuation of guilt. Narration and event reveal timestamps must match. |
| 9 | 43–49s | **reconstruction_3d** | Unsolved killings / final question (c09) | Return to a visually legible tent silhouette with a short purposeful retreat. End with 'WHO KILLED THEM?' as an editorial question, avoiding another static black frame. |

The new program uses informational shots **2, 5, 7, 8**, covering geographic
orientation, victim/survivor relationships, verified material facts and judicial
chronology. Render shot details only after source attribution and boards are
converted to the validated renderer schema. These are design directions, not
prepopulated evidence records or unverified animations.

## Source binding already available in the case file

- `c02` & `c03`: YLE context and People 2025 (date/place/campsite).
- `c04`: YLE coverage and acquittal reporting (night attack, no accused likeness).
- `c05`: YLE and independent reporting (three murdered; one survivor).
- `c06`: YLE search coverage (weapon not recovered).
- `c07`: Finnish Police Museum 2023 (preserved tent).
- `c08`: YLE acquittal coverage (2005 trial and acquittal).
- `c09`: YLE follow-up reporting (unsolved).

All sources and full claim text remain in
`storyboards/2026-11-23-lake-bodom-1960-01-en.json`. New content must go
through the existing `evidence_narrative_design` source/relationship checks.

## No-credit acceptance gates before production

1. Convert this blueprint into a **separate**, validated sourced storyboard;
   preserve the original rejected artifact unchanged for regression tests.
2. Existing `production_readiness` must pass, including visual asset, claim,
   physical geometry, informational-coverage and audio-led checks.
3. The synthetic 9-scene still storyboard must be inspected manually for
   informative, dynamic and varied visuals before any full-scene render.
4. Confirm real neural narration WAV and **at least 80% direct word matches** from
   aligned speech; reject proportional-only timing before rendering video.
5. Deliver private final film only after checking scene-level voice-to-image
   alignment, readable evidence, walking speed, transitions, audio and closing.
   Manual owner approval remains mandatory for publishing.

**Do not re-render the rejected version or silently release this plan.**
