# ORYNAX · Visual QA v2 and retention fixes (Claude, 20 Nov 2026)

Response to Issue #1 (ChatGPT instructions of 19 Nov, 22:06) and to the independent audit
`publisher/BACKLOG_VISUAL_QA_REVIEW.md` / `ORYNAX_BACKLOG_VISUAL_QA_2026-11-19.json`.

## 1. Root causes found in the code

| Audit defect | Root cause | Fix |
|---|---|---|
| Black "CASE FILE 04" cards, mostly black frames (Nelson, Dillinger, Duquesne, Enron, Gardner) | `publisher/storyboard_candidates.py` produced **board-only** storyboards (title_card / document / evidence_board / timeline). Boards without data (`timeline` without `events`, `evidence_board` without `items`) were silently replaced by `scene_catalog.preflight` with a **black title card**. | Auto-director v2 makes most scenes illustrated reconstructions; empty boards now become reconstructions and are flagged `BLOCKING`. |
| Clipped text ("The FBI joi", "securi", "CASE FILE 08\|", "Octob") | (a) `board_for()` cut lines with `[:27]`/`[:28]`; (b) `Board2D` typed documents over 70 % of the shot and title cards over 60 %, with a blinking cursor, so most frames showed half-typed text. | Word-safe wrapping, no truncation; documents fully typed in ≤0.5 s; title card readable from frame 0, no cursor; font sizes auto-fit to the box. |
| Empty grey "photo" boxes on evidence boards | `photo_placeholder` was an empty gradient rectangle. | Illustrated pictograms chosen by keyword (bottle, cash, frame, ladder, raft, radio, camera, car, badge, gavel, bars, computer, boxes, theater, head, suit). |
| Black end slate | Final title card = black background. | Title card is now an illustrated case folder with a red status stamp. |
| Al Capone realistic monochrome look | Storyboard used `render_style: ai_illustrated` (AI stills), a different visual system. | Lint blocks `ai_illustrated` (`V01`) unless explicitly allowed; Capone rebuilt in `illustrated_2d`. |
| Alcatraz v03 missing raft / dummy heads / vents | The compositor had no such pieces and the visual director could replace scene contents freely. | New pieces: `raincoat_raft`, `dummy_bed`, `dummy_head`, `vent_grille`, `spoon_tools` (+ `ladder`, `shredder`, `file_boxes`, `camera_tripod`, `marquee`, `vault_door`, `ledger`, `headphones`, `magnifier`, `ransom_note`, `ticker_board`, `two_way_mirror`, `wanted_poster`). Storyboards can lock a scene (`staging.spec_locked`) and declare `required_props`, which the lint verifies. |
| Mirrored "TINTORERÍA" sign (Jarabo) | `Scene2D` drew the shop sign with `scale(-1 1)` on purpose (seen from inside). | Sign is drawn readable. |
| `ready_for_publish=true` on visually broken videos | Final QA only checked resolution, duration, audio and codec with ffprobe. | New blocking **visual gate** (below). |
| Weak openings (avg watch 3–7 s) | Hook title = generic case title; first line often context ("Enron was once celebrated…"). | `style.hook_text` (≤9 words, key word highlighted with `*…*`), readable at frame 0; first sentence ≤16 words carrying the strongest documented fact. |

## 2. The visual gate (`video_engine/visual_gate.py`)

Runs inside `generator.run()`; `ready_for_publish` now also requires `manifest.visual_gate.passed`.

**Storyboard lint (before render)** – blocking codes: `V01` AI-realistic style · `V02` missing/long hook ·
`V03` long or generic first sentence · `V04` first scene is a text card · `V06` <50 % illustrated scenes ·
`V07` >2 cards in a row · `V08` title card not only at the end · `V09` board without data ·
`V11` clipped on-screen word (last token is a strict prefix of an episode word) · `V13` required case props missing.
Preflight conversions of empty boards are blocking too (`P01`).

**Frame QA (after render)** – 4 frames/s analysed (grey 108×192): a frame is *empty* if >80 % near-black,
std <10 or edge density <1 % (see below). Blocking: ≥1 s of consecutive empty frames (`F01`), any empty frame in the
first 2 s (`F02`), >5 % empty frames overall (`F03`). A frame is empty if >80 % near-black with <3 % edges,
std <10, or <1 % edges (soft hazy night scenes with no readable shapes fail on purpose).

Calibration on the 19 Nov MP4s: Enron 49 % empty, Baby Face Nelson 50 %, Gardner 24 %, Lindbergh 12 %,
Madoff 13 %, Alcatraz v03 11 %, Jarabo v04 8 % → all **blocked**. Even the approved Chicago Tylenol render is
flagged (11 %: black "CASE UNSOLVED" end slate + dark first frame), which the old QA could not see.

A `contact_sheet.jpg` (12 frames) is written next to every MP4 and copied to the `renders` branch.

**The gate never approves.** Every manifest carries `approval.status = PENDING_INDEPENDENT_REVIEW`; publishing
still requires the SHA-pinned file in `publisher/approvals/` (`publication_gate.py` unchanged).

## 3. The nine re-made storyboards (`publisher/backlog_v2_storyboards.py`)

Same episode IDs (the new MP4s change SHA, as the audit requires). All pass `validate_storyboard` and the lint.
Pacing: gaps between lines cut (lead 0.25→0.12 s, tail 0.45→0.30 s) and a brisker narrator prompt.

| Episode | Hook (0–3 s) | Illustrated scenes |
|---|---|---|
| Gardner Museum 1990 | 13 masterpieces. 81 minutes. *Never found.* | 6/10 |
| Duquesne Spy Ring 1941 | 33 Nazi spies walked into an *FBI trap* | 6/9 |
| Baby Face Nelson 1934 | He killed *three FBI agents* | 6/9 |
| John Dillinger 1934 | He broke out of an *escape-proof* jail | 6/9 |
| Enron 2001 | An *$80* stock that became worthless | 6/9 |
| Lindbergh 1932 (v02) | A *ladder* was left at the window | 5/10 |
| Al Capone 1931 | Not a gunfight. *Taxes* took him down | 9/10 |
| Alcatraz 1962 (v03) | Three men vanished from *Alcatraz* | 9/10 |
| Jarabo 1958 (v04) | A *stained suit* gave a killer away | 7/11 |

Facts: every narrated sentence references claims with sources (FBI history pages, FBI Hall of Honor, DOJ press
release, Britannica / PBS / Chicago History Museum for context). New claims carry an `evidence_quote`. The
"wooden gun" in Dillinger is marked `reported_allegation` with attribution ("reportedly"). Enron avoids the
vacated Ken Lay conviction and only states Skilling's conviction (19 of 28 counts, FBI Houston).

## 4. 14-day creative experiment plan (hypotheses, not conclusions)

Current evidence (snapshot 19 Nov 16:35 UTC): 3 videos, avg watch 3.1–7.2 s, ≤2 likes, 0 comments. That is far
too little to rank genres, hooks or time slots.

- **Unit of analysis:** same video, same platform, matched age (24 h and 72 h snapshots). Primary metric:
  `avg_watch_ratio = averageTimeWatched / video_duration_s` (now computed by `analytics_engine.py`, with
  `--manifests`). Secondary: views at 24 h, likes/comments/shares/saves per view.
- **Days 1–7 (hook format):** each day's two videos use different hook types — *number-led* ("13 masterpieces,
  81 minutes") vs *consequence/question-led* ("Three men vanished from Alcatraz"). Everything else constant.
- **Days 8–14 (pacing):** shorter shots (≈3 s, 12–13 scenes) vs current (≈4.5 s, 9–10 scenes), same hook type.
- **Time slots:** keep the configured hypotheses (YouTube 18:00/23:00, TikTok 19:00/00:00, Instagram 20:00/01:00
  Madrid) and alternate which genre goes first, so slot and genre are not confounded.
- **Decision rule:** no winner declared with fewer than 8 videos per arm per platform; report medians and
  ranges, never single best posts. Missing fields stay missing.

## 5. Still pending (not done by this change)

- Independent audiovisual/editorial review of each new MP4 + SHA-pinned approvals (ChatGPT / Luis).
- Per-platform metadata (titles, descriptions, 3–5 tags) for the re-made episodes.
- Retention curves / 3-second hold rate are not exposed by the Buffer API; they stay "missing".
- Buffer Free ceiling (2 YouTube uploads per Madrid day) and existing claims are untouched.
