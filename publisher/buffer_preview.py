#!/usr/bin/env python3
"""Safe OFFLINE Buffer createPost preview: never transmits a request."""
import argparse
import json
from pathlib import Path

PLATFORMS = ("youtube", "tiktok", "instagram")

def build_preview(release, channel_ids=None):
    channel_ids = channel_ids or {}
    if release.get("status") != "DRAFT_NOT_AUTHORIZED" or release.get("editorial_approved") is not False:
        raise ValueError("Only unapproved drafts may be previewed")
    if set(release.get("channels", {})) != set(PLATFORMS):
        raise ValueError("Unexpected channel set")
    result = {}
    for p in PLATFORMS:
        url = release.get("video_url", "")
        cid = channel_ids.get(p)
        if not url or not cid:
            result[p] = {"ready": False, "missing": ["public MP4 URL" if not url else "channel ID"]}
            continue
        # Escape content as GraphQL string literals, not template interpolation.
        text = json.dumps(release["channels"][p]["text"], ensure_ascii=True)
        vid = json.dumps(url, ensure_ascii=True)
        channel = json.dumps(cid, ensure_ascii=True)
        query = (
            "mutation CreatePost { createPost(input: { "
            f"text: {text} channelId: {channel} "
            "schedulingType: automatic mode: addToQueue "
            f"assets: [{{video: {{url: {vid}}}}}] "
            "}) { ... on PostActionSuccess { post { id } } "
            "... on MutationError { message } } }"
        )
        result[p] = {"ready": False, "operation": "OFFLINE_PREVIEW_ONLY", "graphql": query}
    return result

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--draft", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    release = json.loads(Path(args.draft).read_text(encoding="utf-8"))
    preview = build_preview(release)
    Path(args.output).write_text(json.dumps(preview, indent=2)+"\n", encoding="utf-8")
    print("Buffer preview created; NO API CALLED")

if __name__ == "__main__":
    main()
