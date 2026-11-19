# ORYNAX · 19 Nov backlog audiovisual quality audit

Source of evidence: `renders:review_out/<episode>/contact_sheet.b64` and `review_out/backlog_review_index.json`, each sampled from original MP4 using ffmpeg; generated transcripts saved in `review_out/<episode>/transcript.srt`. The contact sheets are TEN time-spaced frames per video, not a substitute for watching every second. Renderer `ready_for_publish` means **technical readiness**, not editorial or visual approval.

## Result
- **One** episode passes independent *limited* visual and official-source review: Chicago Tylenol 1982. SHA-pinned live approval in `publisher/approvals/`; not queued or published by this review.
- **Nine** held for visual defects. **Do not schedule those MP4 hashes**. Rerendering must change their SHA; reassess the new hash before approval.
- Details: `publisher/ORYNAX_BACKLOG_VISUAL_QA_2026-11-19.json`.

## Prioritized fix for Claude
1. **Critical:** Baby Face Nelson, John Dillinger, Duquesne Spy Ring, Enron. Many scenes show placeholder "CASE FILE" title cards, black surfaces, letters clipped and unbound timeline/evidence board fallback. Use genuine ORYNAX illustrated sets (crime scene, vintage street, character, evidence, computing/financial office); reject fallback when main semantic scene is lost.
2. **High:** Gardner museum: black cards instead of museum/heist imagery; Lindbergh: several blank frames and text stubs; Alcatraz v03: key escape props still missing.
3. **Brand quality:** Al Capone rendered in dramatically different realistic monochrome look from ORYNAX flat illustration. Rebuild using consistent scene graphics while retaining useful era-specific detail.
4. **Minor:** Jarabo has mirror text on shop sign and tiny card captions; correct sign and framing.

## Safety requirement
No automatic approvals without review. The new daily policy targets TWO distinct videos mirrored to three platforms (six social posts total per campaign day); some TikTok/Instagram clock times are after midnight. Preserve Buffer Free's two-YouTube-upload-per-day cap and don't double-post already claimed episodes. Alcatraz v01/v02 remain obsolete.

## Why one approval only
The user wants consistent visual quality while Claude improves. Marking renderer-ready assets approved without checking visual meaning would ship visibly defective videos and damage the channel.
