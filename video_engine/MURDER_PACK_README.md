# ORYNAX — Twenty Murder Stories: Reusable Production Library

## Scope and honest status

Twenty historical homicide cases were researched as **production candidates**, excluding cases already used or reserved for a separate publication. The library contains **100 illustrative shot suggestions**, **32 modular 2D stage recipes**, **19 new drawn assets**, and **three claim-gated animation primitives**.

**This is not twenty final scripts or completed rendered videos.** Each case still requires 90–130 words of sourced narration, per-claim evidence references, current case status verification, an independently reviewed storyboard, and a finished MP4 visual/audio review. Publishing remains gated. Zero paid video or voice credits are consumed by the preparation.

## Key files

- `video_engine/murder_stories_20.json`: priority order, factual anchors, source URLs, five shot intents per case, evidentiary limits, courtroom/uncertainty caveats.
- `video_engine/murder_case_sets.py`: source-independent set geometry and all-recipe readiness audit. Run `python -m video_engine.murder_case_sets --check`.
- `video_engine/render3d/src/Composer.tsx`: actual drawn vector models for historic streetlamps, cart, cabins, shop fronts, cinema seating, dining booths, courtroom furniture, police equipment, evidence case props, etc.
- `video_engine/render3d/src/Living.tsx`: three additional illustrative inserts: `rotary_dial`, `cipher_reveal` (symbolic glyphs; not actual Zodiac cipher), `evidence_seal`.
- `video_engine/animation_director.py`: requires an explicit visual-action instruction, a matching verified claim ID, and the spoken trigger before any new action can be planned.
- `video_engine/tests/test_murder_case_pack.py`: evidence/provenance policy, 100 beat/32 recipe checks, renderer asset contract, support/collision/light, storyboard-to-animation integration.
- `.github/workflows/orynax-visual-three-errors-test.yml`: no-render CI across legacy and case-pack functionality.

## Preparation workflow for each new story

1. Select a case ID, retrieve two sources when available, check judicial developments and resolve discrepancies. Build explicit `sources`, `claims`, `sentences` with claim IDs. **No script is generated from the factual anchor alone.**
2. Build a scene plan with five beats chosen from that case's `visual_beats` list. Assign the relevant `recipe` to reconstruction shots. The source-backed editor must still choose exact facts and avoid misleading historical re-creations.
3. `story_builder.build(script, plan)` inserts a locked `staging.spec` from `recipe_spec`, preventing the visual director from silently replacing the location with generic decorations.
4. To request one of the new animations, use `visual_action` in an explicitly approved shot plan and refer to a claim ID already attributed to that sentence. Example:

```json
{
  "shots": {
    "s01": {
      "shot_type": "reconstruction_3d",
      "recipe": "telephone_desk",
      "visual_action": {
        "type": "rotary_dial",
        "claim_id": "c01",
        "trigger": "telephone"
      }
    }
  }
}
```

   A nonmatching claim or missing spoken trigger yields no special animation. An illustrative dialing insert is not a reconstruction of the real caller's actions.
5. Run `python -m video_engine.murder_case_sets --check`, narrative/source validation and all standard QA gates before using credits. Only then create a real video candidate, inspect it and seek owner approval before publishing.

## Editorial rules that cannot be skipped

- **Unsolved** does not mean any popular named suspect is guilty. An acquittal is not a conviction.
- Do not fabricate quotes, coded documents, fingerprints, evidence handling procedures, location pin positions or eyewitness observations.
- The famous Kitty Genovese “38 passive witnesses” narrative is not supported as originally reported.
- The Whitechapel `Jack the Ripper` letter preserved in The National Archives is described as a hoax; do not present it as authenticated communication.
- Do not depict violence against children, show graphic bodily injuries or create detailed real-person likenesses.
- Reusable architectural/scenery objects are illustrative, never asserted to be photogrammetric replicas of the precise crime location.
- An action/status in the catalog does not bypass the independent publication approval process.

## Candidate cases and visual focal point

| Priority | Case | Primary visual differentiator |
|---:|---|---|
| 1 | Villisca, 1912 | Old rural residence and period bedroom |
| 2 | Setagaya, 2000 | Suburban residence and modern investigation |
| 3 | Black Dahlia, 1947 | 1940s urban streets and case files |
| 4 | Zodiac, 1968–1969 | Ciphers and envelopes (symbolic, sourced) |
| 5 | Whitechapel, 1888 | Gaslit Victorian streets and press |
| 6 | Julia Wallace, 1931 | Chess club, telephone call, court |
| 7 | Texarkana, 1946 | Isolated car and rural road at night |
| 8 | Lake Bodom, 1960 | Lakeside tent and woods |
| 9 | Keddie Cabin, 1981 | Timber cabin and police archive |
| 10 | Cleveland Torso, 1930s | Rail yards and detective work |
| 11 | Axeman of New Orleans | Period storefront and city at night |
| 12 | Burger Chef, 1978 | Closing-time diner (no trademark logos) |
| 13 | Hall–Mills, 1922 | Church and orchard |
| 14 | Grimes sisters, 1957 | Cinema tickets and period neighborhood |
| 15 | Clutter family, 1959 | Kansas farm and trial |
| 16 | St. Valentine’s Day, 1929 | Brick garage and period vehicles |
| 17 | Austin Servant Girl Murders | Victorian homes and maps |
| 18 | Kitty Genovese, 1964 | Press reporting and fact-check correction |
| 19 | Lizzie Borden, 1892 | Parlor and courtroom; acquittal |
| 20 | Gatton, 1898 | Horse cart and Queensland country road |

The current implementation stays on `feature/orynax-truecrime-evidence-icons`, not `main`. No voice, render, post or schedule operation is authorized by this reference file.
