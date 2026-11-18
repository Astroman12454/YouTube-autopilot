# ORYNAX — Publisher / distributor

**Current:** Buffer's three accounts are confirmed connected (YouTube Orynax, TikTok orynaxx, Instagram orynaxx). Connection check: GitHub Actions run 44357431591 attempt 2, SUCCESS.

## Supported now
- Prepare English episode drafts with distinct titles, hooks, copy and per-platform hashtags.
- Sourced editorial JSON must be in `publisher/editorials/<episode_id>.json`; the corresponding finished video manifest lives on `renders` branch in `renders_out/<episode_id>/manifest.json`.
- GitHub workflow `ORYNAX - Generate Publishing Draft` accepts any matching English episode ID and generates an artifact with all three tailored posts.
- Buffer `createPost` query construction can be previewed offline by `publisher/buffer_preview.py`; it does **not** submit posts.
- Fail closed if missing sources, invalid/differing episode IDs, wrong brand, wrong dimensions, failed audio checks or missing AI/synthetic-media disclosure.
- All drafts have `editorial_approved=false`. No publication automation is enabled.

## New episode process
1. Claude produces `final.mp4`, `manifest.json` on `renders`, including English episode ID and synthetic media disclosure.
2. Editorial director verifies claims and writes a sourced brief with independent `hooks` and `hashtags` objects for youtube/tiktok/instagram.
3. Run workflow with the episode ID; download artifact and review factual accuracy, style, video and platform metadata.
4. When a storage integration is configured, validate a **stable, public, direct HTTPS MP4**. An authenticated GitHub file URL cannot be passed to Buffer.
5. A future uploader may call Buffer only after independent editorial approval, final human visual review, duplicate verification and authorization of first live publishing.

## Existing Jarabo caution
Different sources give differing accounts of the precise role of the bloodstained suit in Jarabo's capture. Avoid portraying the dry cleaner as the **sole** cause of arrest pending final verification. Sources and editorial notes are recorded in the example brief.

## Platform details
- YouTube: up to 100-character title, 5,000-character caption.
- TikTok: up to 2,200 caption characters.
- Instagram: up to 2,196 (Buffer counts newlines differently).
- Captions are deliberately shorter than maximums. Hashtag efficacy is **not statistically known** until analytics exist.

## Official documentation
- Buffer post creation: https://developers.buffer.com/examples/create-video-post.html
- Buffer public media hosting: https://developers.buffer.com/guides/hosting-media.html

## Security / separation
- No credentials ever committed, printed or requested through chat. API key already in GitHub Actions secret `BUFFER_API_KEY`.
- Claude owns the audiovisual engine. Publisher owns editorial draft + distribution orchestration.
- **Current workflow is read-only and does not publish anything.**
