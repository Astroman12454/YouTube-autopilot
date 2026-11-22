#!/usr/bin/env python3
"""One-time owner-requested Baby Face Nelson Buffer schedule, exact Cloudinary asset.

Uses claims before each platform mutation; refuses to retry a claimed platform.
The original renderer manifest and visual review are not altered.
"""
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from autopilot_publish import claim, prior_claims, record_result
from buffer_check import get_channels
from buffer_drafts import identify_accounts, graphql
from buffer_preview import PLATFORMS, video_post_query
from oneoff_babyface_nov23 import EP, SLOT, POSTS

def main():
    if datetime.fromisoformat(SLOT.replace("Z", "+00:00")) <= datetime.now(timezone.utc):
        raise RuntimeError("Scheduled slot already passed; refusing accidental immediate publishing.")
    asset = json.loads(Path("/tmp/babyface-stage-result.json").read_text())
    if asset.get("episode_id") != EP or asset.get("uploaded") is not True or asset.get("public_access_verified") is not True:
        raise RuntimeError("Staging did not return a verified asset for the exact episode.")
    digest = hashlib.sha256(Path("/tmp/orynax-babyface.mp4").read_bytes()).hexdigest()
    if asset.get("sha256") != digest:
        raise RuntimeError("Staged Cloudinary media differs from locally verified MP4.")
    repo = os.environ.get("GITHUB_REPOSITORY")
    if repo != "Astroman12454/YouTube-autopilot" or not os.environ.get("GH_TOKEN"):
        raise RuntimeError("GitHub duplicate-protection ledger unavailable.")
    ids = identify_accounts(get_channels(os.environ["BUFFER_API_KEY"]))
    old = prior_claims(repo)
    result = {"episode_id": EP, "slot": SLOT, "video_sha256": digest, "posts": {}}
    out = Path("/tmp/babyface-nov23-schedule.json")
    for platform in PLATFORMS:
        if any(line.startswith(f"ORYNAX-PUBLISH-CLAIM:{EP}:{platform}:") for line in old):
            result["posts"][platform] = {"status": "SKIPPED_ALREADY_CLAIMED"}
            out.write_text(json.dumps(result, indent=2) + "\n")
            continue
        query = video_post_query(platform, POSTS[platform], asset["secure_url"], ids[platform],
                                 save_to_draft=False, due_at=SLOT)
        marker = claim(repo, EP, platform, digest)
        post_id = graphql(query, os.environ["BUFFER_API_KEY"])
        record_result(repo, marker, post_id)
        result["posts"][platform] = {"status": "SCHEDULED", "id": post_id}
        out.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
