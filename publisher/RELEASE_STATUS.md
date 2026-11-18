# ORYNAX — automatic publication work in progress

## Completed (no outside login needed)
- The Buffer API key, YouTube, TikTok and Instagram **passed read-only connectivity verification** in GitHub Actions: run 44357431591, attempt 2.
- `prepare_release.py` creates distinct English texts for the three networks from the confirmed video manifest and rejects broken technical QA / non-English episodes.
- Tests and automatic GitHub Actions artifact for editorial and publishing review. This draft **does not post**.
- No changes to Claude's engine or renders.
- Official video is at `renders:renders_out/2026-11-18-jarabo-drycleaner-01-en/final.mp4`.

## Outstanding
1. Source and fact-check the Jarabo episode, inspect MP4 visually; do not imply a technical QA pass is editorial approval.
2. Set up a permanent public HTTPS direct-MP4 host (Buffer cannot read private GitHub links); this requires connecting a user-controlled provider such as Cloudinary or Cloudflare R2.
3. Build/test createPost integration with account-specific video requirements and retries, idempotency, reconciliation, privacy and disclosure flags.
4. Explicitly authorize the first real publication, check posting result on each social account.

Buffer official docs: https://developers.buffer.com/examples/create-video-post.html and https://developers.buffer.com/guides/hosting-media.html .
