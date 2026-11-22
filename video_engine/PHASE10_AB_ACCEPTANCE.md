# ORYNAX — Phase 10 release candidate and A/B acceptance

**Branch under review:** \`feature/orynax-truecrime-evidence-icons\`

This document defines *proof of improvement*, not a claim that a successful Python/TypeScript test equals an improved film. All tests before A/B are **no-render** and do **not** approve any publication or merge.

## Order of operations

1. Pass the unified \`release_audit.collect\` gate on the actual episode: zero unresolved **blocking** issues. Review all warnings.
2. Pass the comprehensive GitHub CI regression on the **exact commit SHA**. Snapshot that SHA; do not compare moving heads.
3. Select the last existing ORYNAX video as the baseline. Preserve its output and metadata without re-encoding as a fake baseline.
4. Generate one **new** 9:16 test video with the release-candidate engine, using the same case/script, sequence, spoken timing, duration, language, fps and resolution as the baseline wherever supported. Reuse authorized existing audio to isolate visual changes where possible.
5. Export identical frame timecodes at opening hook, every scene entrance, each key physical action, document reveal and ending. Build a side-by-side contact sheet and 100%-zoom defect crops.
6. Evaluate synchronized sound while watching each action, not from peak levels alone. Compare exact visual onset to SFX cue in frame units.
7. Review on mobile at native scale. Playback in full once with audio, once silently, and inspect suspicious shots frame by frame.
8. Stop if a critical defect remains. Do not merge into \`main\`, queue publication, or claim a quality gain.
9. Merge only after the owner approves the final A/B comparison and independently verified video.

## Weighted manual rubric (0–100)

| Area | Weight | Evidence |
| --- | ---: | --- |
| Hook legibility and immediate visual clarity | 15 | 0–2 s mobile playback |
| Actions tied to narrated facts and visible evidence | 15 | Check each source claim and action |
| Human anatomy, feet, scale and pathing | 15 | Frame-by-frame key actions |
| Object anchoring, collisions and physical contact | 10 | Prop pickups, furniture edges, cast/prop overlap |
| Light sources and believable shadows | 10 | Verify fixture and shadow vector |
| Non-repetitive evidence and scene compositions | 10 | Whole-episode contact sheet |
| Audio / visual synchronization | 10 | Event frame / timestamp deltas |
| Cross-shot identity and object continuity | 10 | Linked-shot continuity sheet |
| Historical architecture and period correctness | 5 | Era/location reference check |
| **Total** | **100** | |

**Substantial improvement target:** candidate score at least **15 points** better than baseline *with the same rubric, reviewer and source case*, no newly introduced critical defect, and all release checks green. This is a target, not an achieved result.

## Critical disqualifiers (zero tolerance)

- Fictional source evidence portrayed as original historical evidence.
- A protagonist vanishes, teleports or changes identity without narrative justification.
- A prop floats, passes through solid furniture, duplicates, or changes physical owner unexpectedly.
- An isolated extra humanoid shadow with no supported light/cast source.
- A light/siren type inconsistent with its actual period or physical source.
- An essential text, date or verdict cropped, unreadable or contradicted by the narration.
- A sound cue that plainly precedes its corresponding visual gesture.
- An unresolved blocking issue in \`integrated_qa\`, \`visual_gate\`, or independent approval.

**Timing tolerance** for deliberately frame-synchronized editorial cues: ideally the same frame, hard target within ±1 rendered frame at 30 fps (≈33 ms). Changing fps requires recalculating using real output fps.

## Explicit limitations

- A \`passed\` GitHub job verifies implementation contracts, geometry and source-level logic, **not** the perceived visual quality of the finished movie.
- Passing \`integrated_qa\` only allows attempting a test render. It does not approve publication.
- A/B cannot be marked complete until the actual old and new video assets are both available and inspected.
- No images, voice credits, commercial video API calls, uploads, schedules or changes to \`main\` are authorized by this audit protocol alone.
