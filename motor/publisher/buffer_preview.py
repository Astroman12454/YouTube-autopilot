#!/usr/bin/env python3
"""Buffer GraphQL preview; does not call API or create posts."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

PLATFORMS=("youtube","tiktok","instagram")

def graphql_string(s):
    if not isinstance(s,str):
        raise ValueError("GraphQL string required")
    return json.dumps(s,ensure_ascii=True)

def video_asset(platform, video_url, thumb_ms=None, thumb_url=None):
    """Vídeo para Buffer con su portada (Luis, 14-12-2026: el fotograma con el título en grande).
    Las tres redes: metadata.thumbnailOffset (ms dentro del vídeo). Buffer RECHAZA thumbnailUrl en vídeo (probado el 14-12-2026:
    «social networks do not accept custom video thumbnail images»), así que thumb_url no se envía."""
    parts = ["url: " + graphql_string(video_url)]
    if thumb_ms is not None:
        parts.append("metadata: { thumbnailOffset: " + str(max(0, int(thumb_ms))) + " }")
    return "{ video: { " + " ".join(parts) + " } }"

def video_post_query(platform, data, video_url, channel_id, save_to_draft=True, due_at=None, share_now=False, category="24",
                     thumb_ms=None, thumb_url=None):
    if platform not in PLATFORMS:
        raise ValueError("Unsupported platform")
    u=urlsplit(video_url)
    if u.scheme!="https" or not u.hostname or u.username or u.password:
        raise ValueError("Buffer video URL must be public HTTPS")
    if not isinstance(channel_id,str) or not channel_id.strip():
        raise ValueError("Missing Buffer channel ID")
    if due_at is not None:
        from datetime import datetime, timezone
        if not isinstance(due_at,str) or not due_at.endswith("Z"):
            raise ValueError("UTC ISO 8601 dueAt required")
        dt=datetime.fromisoformat(due_at.replace("Z","+00:00"))
        if dt.tzinfo is None or dt<=datetime.now(timezone.utc):
            raise ValueError("Scheduled time must be in future")
    mode="shareNow" if share_now else (("customScheduled dueAt: "+graphql_string(due_at)) if due_at else "addToQueue")
    title=data.get("title","")
    if platform=="youtube":
        if not 1 <= len(title) <= 100 or any(c in title for c in "<>"):
            raise ValueError("Invalid YouTube title")
        if any(c in data["text"] for c in "<>"):
            raise ValueError("Invalid YouTube description")
        meta="youtube: { title: "+graphql_string(title)+", categoryId: "+graphql_string(category)+", madeForKids: false, isAiGenerated: true }"
    elif platform=="instagram":
        meta="instagram: { type: reel, shouldShareToFeed: true, isAiGenerated: true }"
    else:
        meta="tiktok: { isAiGenerated: true }"
    # YouTube title is metadata, NOT the first line of its description.
    return ("mutation CreatePost { createPost(input: { "
            "text: "+graphql_string(data["text"])+" "
            "channelId: "+graphql_string(channel_id)+" "
            "schedulingType: automatic mode: "+mode+" "
            "saveToDraft: "+("true" if save_to_draft else "false")+" needsApproval: false "
            "aiAssisted: true "
            "metadata: { "+meta+" } "
            "assets: ["+video_asset(platform, video_url, thumb_ms, thumb_url)+"] "
            "}) { ... on PostActionSuccess { post { id } } "
            "... on MutationError { message } } }")

def build_preview(release, channel_ids=None):
    channel_ids=channel_ids or {}
    if release.get("status")!="DRAFT_NOT_AUTHORIZED" or release.get("editorial_approved") is not False:
        raise ValueError("Only unapproved drafts may be previewed")
    if set(release.get("channels",{}))!=set(PLATFORMS):
        raise ValueError("Unexpected platform set")
    out={}
    for p in PLATFORMS:
        url=release.get("video_url","")
        cid=channel_ids.get(p)
        if not url or not cid:
            out[p]={"ready":False,"missing":["public MP4 URL" if not url else "channel ID"]}
        else:
            out[p]={"ready":False,"operation":"OFFLINE_PREVIEW_ONLY",
                    "graphql":video_post_query(p,release["channels"][p],url,cid)}
    return out

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--draft",required=True)
    ap.add_argument("--output",required=True)
    args=ap.parse_args()
    release=json.loads(Path(args.draft).read_text(encoding="utf-8"))
    preview=build_preview(release)
    Path(args.output).write_text(json.dumps(preview,indent=2)+"\n",encoding="utf-8")
    print("Buffer preview generated, NO API CALL")
if __name__=="__main__":
    main()
