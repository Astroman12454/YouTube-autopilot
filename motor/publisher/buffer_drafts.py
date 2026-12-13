#!/usr/bin/env python3
"""Build or optionally submit Buffer **draft-only** video posts for ORYNAX.

Never schedules or publishes. Drafts use saveToDraft=true and request metadata
for Instagram Reels, YouTube Shorts (video, title/category) and TikTok.
Execute requires CLI --execute-drafts and env BUFFER_CREATE_DRAFTS=YES.
"""
import argparse
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.request

from buffer_check import get_channels
from buffer_preview import PLATFORMS, video_post_query
from channel_info import BRAND, BUFFER_NAMES

EXPECTED = BUFFER_NAMES
ENDPOINT = "https://api.buffer.com"

def identify_accounts(channels):
    result={}
    for channel in channels:
        service = str(channel.get("service","")).lower()
        name = str(channel.get("name") or channel.get("displayName") or "").lower().lstrip("@").strip()
        if service in EXPECTED and name in EXPECTED[service]:
            if service in result:
                raise ValueError("Duplicate matching Buffer channel for "+service)
            result[service] = str(channel.get("id",""))
    if set(result) != set(PLATFORMS) or any(not x for x in result.values()):
        raise ValueError("All three expected "+BRAND+" Buffer channels must match")
    return result

def validate_release(release):
    if release.get("status")!="DRAFT_NOT_AUTHORIZED" or release.get("editorial_approved") is not False:
        raise ValueError("Only unreleased publishing drafts accepted")
    if release.get("technical_qa_passed") is not True or release.get("synthetic_media") is not True:
        raise ValueError("Missing technical QA or AI disclosure")
    if set(release.get("channels",{})) != set(PLATFORMS):
        raise ValueError("Missing channel-specific metadata")
    url=release.get("video_url","")
    if not isinstance(url,str) or not url.startswith("https://res.cloudinary.com/") or not url.split("?")[0].endswith(".mp4"):
        raise ValueError("Public Cloudinary MP4 URL missing")
    return url

def graphql(query, api_key):
    request=urllib.request.Request(
        ENDPOINT,
        data=json.dumps({"query":query}).encode("utf-8"),
        headers={"Authorization":"Bearer "+api_key,"Content-Type":"application/json"},
        method="POST")
    try:
        with urllib.request.urlopen(request,timeout=50) as resp:
            data=json.load(resp)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"Buffer HTTP {exc.code}") from None
    except urllib.error.URLError:
        raise RuntimeError("Buffer unreachable") from None
    if data.get("errors"):
        raise RuntimeError("Buffer GraphQL error (details omitted to protect content)")
    action=(data.get("data") or {}).get("createPost")
    if not isinstance(action,dict) or not isinstance(action.get("post"),dict) or not action["post"].get("id"):
        msg=str((action or {}).get("message") or "")[:300] if isinstance(action,dict) else ""
        raise RuntimeError("Buffer did not return a created draft post ID"+(f": {msg}" if msg else ""))
    return str(action["post"]["id"])

def create_drafts(release, channel_ids, api_key, execute=False):
    url=validate_release(release)
    if set(channel_ids)!=set(PLATFORMS):
        raise ValueError("Buffer channels not all resolved")
    output={"episode_id":release["episode_id"],"mode":"BUFFER_DRAFTS_ONLY",
            "executed":execute,"posts":{}}
    for p in PLATFORMS:
        query=video_post_query(p,release["channels"][p],url,channel_ids[p],save_to_draft=True)
        # Never include GraphQL payload or secrets in stdout.
        output["posts"][p]={"channel_id":channel_ids[p],"status":"preview"}
        if execute:
            if not api_key:
                raise ValueError("No Buffer API secret")
            post_id=graphql(query,api_key)
            output["posts"][p]={"channel_id":channel_ids[p],"status":"created_draft","id":post_id}
    return output

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--release",required=True)
    ap.add_argument("--output",required=True)
    ap.add_argument("--execute-drafts",action="store_true")
    args=ap.parse_args()
    if args.execute_drafts and os.getenv("BUFFER_CREATE_DRAFTS")!="YES":
        ap.error("Creating drafts requires BUFFER_CREATE_DRAFTS=YES")
    release=json.loads(Path(args.release).read_text(encoding="utf-8"))
    # For dry run don't need API secret; but channel ids from env optional.
    api_key=os.getenv("BUFFER_API_KEY","").strip()
    if args.execute_drafts:
        if not api_key:raise ValueError("BUFFER_API_KEY missing")
        channel_ids=identify_accounts(get_channels(api_key))
    else:
        channel_ids={p:"offline-example-"+p for p in PLATFORMS}
    result=create_drafts(release,channel_ids,api_key,execute=args.execute_drafts)
    Path(args.output).write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
    print("Buffer:", "created 3 UNPUBLISHED drafts" if args.execute_drafts else "offline draft simulation; NO POSTS")

if __name__=="__main__":
    sys.exit(main())
