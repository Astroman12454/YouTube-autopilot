#!/usr/bin/env python3
"""One-off, owner-requested ORYNAX Baby Face Nelson scheduled release.

Only publishes the fresh MP4 produced in this workflow, after technical and
visual QA passes. Each social post gets an irrevocable GitHub claim before
the Buffer mutation, so failed/retried jobs cannot duplicate it.
"""
import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from autopilot_publish import claim, prior_claims, record_result
from buffer_check import get_channels
from buffer_drafts import identify_accounts, graphql
from buffer_preview import PLATFORMS, video_post_query
from cloudinary_upload import upload

EP = "2026-11-19-baby-face-nelson-1934-01-en"
SLOT = "2026-11-23T10:00:00Z"  # 11:00 Europe/Madrid (CET)
FBI = "https://www.fbi.gov/history/cases-and-criminals/lester-gillis-baby-face-nelson"
COWLEY = "https://www.fbi.gov/history/hall-of-honor/samuel-p-cowley"
DISCLAIMER = "Illustrated, AI-generated historical reconstruction; not archival footage."

POSTS = {
    "youtube": {
        "title": "The Gangster Who Killed Three FBI Agents | Baby Face Nelson",
        "text": "Baby Face Nelson was one of America's most violent gangsters. In 1934, a gun battle near Barrington, Illinois, left federal agents dead and Nelson mortally wounded. This is the story of the last shootout.\n\n"
                + DISCLAIMER + "\nSources: " + FBI + " | " + COWLEY
                + "\n\n#BabyFaceNelson #TrueCrime #CrimeHistory #FBI #ORYNAX #Shorts",
    },
    "tiktok": {
        "title": "Baby Face Nelson: The 1934 Shootout",
        "text": "A gangster nicknamed Baby Face. A deadly 1934 shootout with FBI agents. What happened to Lester Gillis?\n"
                + DISCLAIMER + "\nSources: " + FBI + " | " + COWLEY
                + "\n#BabyFaceNelson #TrueCrimeTok #CrimeHistory #ORYNAX",
    },
    "instagram": {
        "title": "Baby Face Nelson: The 1934 Shootout",
        "text": "THE GANGSTER WHO KILLED THREE FBI AGENTS.\n\nIn 1934, Lester Gillis—known as Baby Face Nelson—was mortally wounded after a violent shootout near Barrington, Illinois.\n\n"
                + DISCLAIMER + "\nSources: " + FBI + " | " + COWLEY
                + "\n#BabyFaceNelson #TrueCrime #HistoricalCrime #ORYNAX",
    },
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--result", required=True)
    args = ap.parse_args()

    dt = datetime.fromisoformat(SLOT.replace("Z", "+00:00"))
    if dt <= datetime.now(timezone.utc):
        raise RuntimeError("The 23 November 11:00 Madrid posting slot has already passed.")

    m = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    video = Path(args.video)
    if m.get("episode_id") != EP or m.get("status") != "succeeded":
        raise RuntimeError("This is not a successful new Baby Face Nelson episode.")
    if m.get("ready_for_publish") is not True or (m.get("visual_gate") or {}).get("passed") is not True:
        raise RuntimeError("Visual/technical publication gate blocked this render; nothing scheduled.")
    checks = {x.get("name"): x.get("passed") for x in (m.get("qa") or {}).get("checks", [])}
    if not all(checks.get(n) is True for n in ("resolution", "duration", "audio_stream", "codec_h264")):
        raise RuntimeError("Media failed technical QA.")
    if (m.get("disclosure") or {}).get("synthetic_media") is not True:
        raise RuntimeError("Synthetic media disclosure missing.")
    if not video.is_file() or video.stat().st_size < 100000:
        raise RuntimeError("Missing completed MP4.")
    if os.getenv("GITHUB_REPOSITORY") != "Astroman12454/YouTube-autopilot" or not os.getenv("GH_TOKEN"):
        raise RuntimeError("Missing GitHub ledger identity.")
    prior = prior_claims(os.environ["GITHUB_REPOSITORY"])
    if any("ORYNAX-PUBLISH-CLAIM:" + EP + ":" + platform + ":" in x
           for x in prior for platform in PLATFORMS):
        raise RuntimeError("Existing publication claim; no automatic retry.")

    digest = hashlib.sha256(video.read_bytes()).hexdigest()
    result = {"episode_id": EP, "sha256": digest, "scheduled_for_utc": SLOT,
              "status": "STAGING", "posts": {}}
    asset = upload(video, EP, os.environ["CLOUDINARY_CLOUD_NAME"],
                   os.environ["CLOUDINARY_API_KEY"], os.environ["CLOUDINARY_API_SECRET"], execute=True)
    if not asset.get("public_access_verified"):
        raise RuntimeError("Hosted MP4 not publicly downloadable.")
    result["video_url"] = asset["secure_url"]
    Path(args.result).write_text(json.dumps(result, indent=2), encoding="utf-8")
    channels = identify_accounts(get_channels(os.environ["BUFFER_API_KEY"]))
    for platform in PLATFORMS:
        marker = claim(os.environ["GITHUB_REPOSITORY"], EP, platform, digest)
        q = video_post_query(platform, POSTS[platform], asset["secure_url"],
                             channels[platform], save_to_draft=False, due_at=SLOT)
        post_id = graphql(q, os.environ["BUFFER_API_KEY"])
        record_result(os.environ["GITHUB_REPOSITORY"], marker, post_id)
        result["posts"][platform] = {"id": post_id, "status": "scheduled"}
        Path(args.result).write_text(json.dumps(result, indent=2), encoding="utf-8")
    result["status"] = "ALL_THREE_SCHEDULED"
    Path(args.result).write_text(json.dumps(result, indent=2), encoding="utf-8")
    print("Scheduled three social posts for 2026-11-23 11:00 Europe/Madrid.")


if __name__ == "__main__":
    main()
