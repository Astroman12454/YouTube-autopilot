# ORYNAX — One-time three-network release (19 November 2026)

## What is deployed
- The existing `ORYNAX - Safe Automated Publishing Pipeline` has a one-time **owner-dispatched** live option, with no need to turn on the global `ORYNAX_PUBLISH_ENABLED` variable.
- Workflow source: `.github/workflows/orynax-autopilot-publish.yml`; Python: `publisher/autopilot_publish.py`.
- The global unattended setting remains **NO**. The manual override is only passed to the exact GitHub Actions run if its initiator equals the repository owner, `execute=true`, and `confirm_episode_id` equals `episode_id`.
- The gate still requires completed technical QA, `subtitles.burned=false`, synthetic media disclosure, explicit editorial **and visual** approval, exact matching final MP4 SHA256, each approved platform and an approval file with `authorization: ORYNAX_APPROVE_LIVE`.
- The Issue #1 claims are checked before uploading any media; previously claimed episodes are never auto-retried even if an external API timed out. Post ID is persisted per platform.
- **Important:** Buffer's current integration queues posts to each network's configured schedule. **Queued in Buffer is not the same as published online immediately.** For immediate sends, check the existing queue using Buffer's Send Now action and verify public URLs.
- Never activate this while manually handling the same episode in Buffer; duplication may otherwise occur outside GitHub's claim ledger.

## First real test
1. In Buffer, inspect any existing posts for the episode and ensure it has no earlier attempt. **D.B. Cooper already has three Buffer post IDs on Issue #1. Do not dispatch it again.** Check/send those existing posts from Buffer instead.
2. In GitHub, review the actual final MP4 and `subs.srt` and source claims. For the new-format four renders, **no signed approvals exist yet**; Alcatraz -01 additionally needs the raft-vs-sailboat correction.
3. Create `publisher/approvals/<episode_id>.json` only after reviewing the actual video bytes, linking the current SHA256 of `renders:renders_out/<episode_id>/final.mp4`, and authorize exactly the allowed platforms.
4. Go to GitHub → Actions → `ORYNAX - Safe Automated Publishing Pipeline` → Run workflow. Choose `main`; specify exact `episode_id`, select `execute=true`, and enter the **exact same episode ID** in `confirm_episode_id`.
5. Read the Actions artifact `orynax-publish-control-result` and Issue #1. Check the three Buffer IDs, their state and ultimately the public YouTube/TikTok/Instagram links. Never confuse QUEUED_IN_BUFFER with SENT. If the run fails after claiming one network, reconcile manually; do not rerun blindly.

## Why this is not 4/day hands-free yet
- Individual videos still require independent editorial + visual signoff; the global automatic switch is intentionally off.
- The pipeline does not currently send an immediate post when its Buffer operation is queue-based, nor directly attach `subs.srt` as a YouTube caption track. Those remain follow-up integrations.
- No credentials are stored here; GitHub Actions uses existing Repository secrets.
