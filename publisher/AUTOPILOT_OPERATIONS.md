# ORYNAX — Autopilot operational contract (18 November 2026)

## Six required areas: actual implementation

1. **Video engine**: PR #9 integrates 9 new illustrated 2D staging sets into main. Four UTC scheduler slots are configured, but the GitHub Actions repository variable `ORYNAX_DAILY_RENDER_LIMIT` defaults to **1**. Do not set 4 until quota, quality and consumption are measured.
2. **Publishing**: `publisher/autopilot_publish.py` orchestrates render QA -> independent editorial approval -> SHA256-locked per-channel authorization -> Cloudinary public MP4 -> Buffer's 3 automatic queues. Guarded by the repo Actions variable **`ORYNAX_PUBLISH_ENABLED=YES`** (default NO) and the per-episode review `publisher/approvals/<episode_id>.json`. No approvals have been issued. The initial supervised public post must be verified before turning the switch on.
3. **Research**: `publisher/research_scout.py` reads official FBI case pages and assembles a daily research inbox. These are source leads, **not independently checked scripts**. Automatic original claim verification and new storyboard generation remain next-stage work.
4. **Artwork**: `publisher/branding.py` generates an original ORYNAX logo, bespoke vertical thumbnail and story PNG from each editorial brief. Automated story **posting** is not yet implemented because social channel/API capabilities require a separate verified test.
5. **Monitoring**: `publisher/monitor.py` generates a weekly health and per-channel Buffer metrics report where API supports it. Only failures produce Issue #1 comments; it does not edit or publish.
6. **Scale & safeguards**: `publisher/publication_gate.py` pins each approval to the exact MP4 hash, approves each network separately, rejects repeated claims, and never allows missing QA or disclosure. Buffer queue posting is controlled by issue-based persistent attempt markers.

## Episode-specific approval (intentionally empty until human-reviewed)
File: `publisher/approvals/<episode_id>.json`
```json
{
  "episode_id": "2026-11-18-db-cooper-flight-305-01-en",
  "editorial_approved": true,
  "visual_approved": true,
  "video_sha256": "<64 lowercase hexadecimal characters of the final reviewed MP4>",
  "approved_channels": ["youtube", "tiktok", "instagram"],
  "authorization": "ORYNAX_APPROVE_LIVE"
}
```
**This is a format example, not an approval.** No such file should be created before the actual video has been reviewed and its bytes hashed.

## First public test gate
- Review script and shot-by-shot visual content against original FBI documents; verify `ready_for_publish=true`.
- Inspect channel's Instagram professional status and automatic posting capability; check TikTok and YouTube features.
- Preview the final metadata and branded assets, then explicitly authorize one controlled publication.
- Require the Buffer post IDs and confirm each platform posts automatically; resolve any failure in Buffer before attempting again.
- Only after this, consider `ORYNAX_PUBLISH_ENABLED=YES` for future separately approved episodes. Do not automate approvals simply because a file exists.

## Failure and idempotency
- Before calling Buffer, the pipeline writes `ORYNAX-PUBLISH-CLAIM:<episode>:<channel>:<sha256>` in Issue #1 via GitHub API. If an API call errors or times out after claiming, that channel stays blocked until manual reconciliation. This intentionally prefers a missed post to duplicates.
- GitHub workflow uses `concurrency.group=orynax-publisher-exclusive`, ensuring one pipeline job at a time. Always manually verify issue claims before retrying after a partial failure.
- Cloudinary assets are public by design; do not upload materials without necessary editorial authorization.
- Never store provider secrets in the repo or issue comments.

## Remaining real-world validations
- Actual MP4 upload into user's Cloudinary account (currently code validated offline only).
- Actual Buffer mutation against three accounts (not attempted yet), including auto-vs-notification.
- All GraphQL metadata fields in live Buffer API plus per-network content policy.
- End-to-end first monitored post, complete scheduling and three-platform completion.
- Reliable ongoing creation/verification of NEW case storyboards, and sustained 3–4/day quotas and free-tier costs.
