# ORYNAX: production rollout checkpoints (2026-11-18)

## Implemented in this increment
- PR #2 merged to `main`: video engine's once-daily 09:40 UTC scheduled queue enabled **on the default branch** (the first scheduled run has not been observed yet). It produces one render per run; no social posting.
- `publisher/cloudinary_upload.py` implements signed Cloudinary `video/upload` for real MP4 files, deterministic public IDs derived from episode + SHA256, `overwrite=false`, data-integrity assertions, and checks that returned MP4 URL is readable without authentication.
- `.github/workflows/orynax-cloudinary-stage.yml`: fetches MP4 and manifest from the `renders` branch, verifies technical quality and original Gemini voice, then defaults to **dry-run**. An actual upload requires the user to select `execute_upload=true` in the manual workflow.
- `publisher/buffer_preview.py` generates correct per-platform GraphQL shape: YouTube title and category 24 and AI flag; Instagram Reel and share-to-feed and AI flag; TikTok AI flag. It remains entirely **offline** and uses `saveToDraft=true` when generating queries, so no Buffer post is created.

## Not ready yet
- Automated story discovery and per-episode research, editorial claim verification, and second-editor review (currently three director-produced storyboards).
- Creating a live post in Buffer: **not enabled** until manual approval flow, persistent idempotency ledger, platform-account readiness, check of scheduled posts, and creation of first supervised Buffer draft.
- 3–4 renders per day: **not enabled**. Require quotas/cost and performance/quality measurements.
- User-specific Instagram professional mode and TikTok direct-publishing capability not independently proven.
- Monitoring and analytics, thumbnails, social disclosure.

## Free-tier / safety
- One daily engine run may consume Gemini free voice quota and GitHub Actions minutes.
- Cloudinary upload *publicly exposes* a URL, but does not publish to social accounts. Use the manual flag only when an episode is ready for externally accessible storage.
- Do not commit or expose Cloudinary secrets, Buffer API key or GitHub tokens.
- Buffer documented APIs:
  https://developers.buffer.com/examples/create-video-post.html
  https://developers.buffer.com/types/YoutubePostMetadataInput.html
  https://developers.buffer.com/types/InstagramPostMetadataInput.html
  https://developers.buffer.com/types/TikTokPostMetadataInput.html
  https://developers.buffer.com/guides/hosting-media.html
- Cloudinary signature:
  https://cloudinary.com/documentation/authentication_signatures
