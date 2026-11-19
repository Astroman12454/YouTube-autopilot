#!/usr/bin/env python3
"""ORYNAX: platform-specific, sourced drafts for any English episode. NO publishing."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

CHANNELS = {"youtube": "Orynax", "tiktok": "orynaxx", "instagram": "orynaxx"}
LIMITS = {"youtube": 5000, "tiktok": 2200, "instagram": 2196}
EPISODE = "2026-11-18-jarabo-drycleaner-01-en"  # backward-compatible example only
DISCLAIMER = "Illustrated reconstruction based on public sources. AI-generated scenes are interpretations, not archival footage."

def counted_length(channel, text):
    return len(text.encode("utf-16-le")) // 2 + (text.count("\n") if channel == "instagram" else 0)

def validate_video_url(url):
    if not url:
        return False
    u = urlsplit(url)
    if u.scheme != "https" or not u.hostname or u.username or u.password or not u.path.endswith(".mp4") or u.query or u.fragment:
        raise ValueError("Direct, stable HTTPS MP4 URL required without query or credentials")
    return True

def prepare(manifest, episode_id, editorial=None, video_url=""):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{4,100}-en", episode_id):
        raise ValueError("English episode id required")
    if manifest.get("episode_id") not in (None, episode_id) or manifest.get("status") != "succeeded":
        raise ValueError("Manifest does not match successful episode")
    qa = {c.get("name"): c.get("passed") is True for c in manifest.get("qa", {}).get("checks", [])}
    if not all(qa.get(k) for k in ("resolution", "duration", "audio_stream", "codec_h264")):
        raise ValueError("Technical QA failed")
    video = manifest.get("video") or {}
    if (video.get("width"), video.get("height")) != (1080, 1920) or not 15 <= float(video.get("duration_s", 0)) <= 180:
        raise ValueError("Incorrect video dimensions or duration")
    if manifest.get("disclosure", {}).get("synthetic_media") is not True:
        raise ValueError("Missing AI media disclosure")
    if not isinstance(editorial, dict) or editorial.get("episode_id") != episode_id or editorial.get("brand") != "ORYNAX" or editorial.get("language") != "en":
        raise ValueError("Matching English ORYNAX editorial brief required")
    if editorial.get("editorial_approved") is True:
        raise ValueError("Approval must be issued independently of draft generation")
    summary = editorial.get("verified_summary")
    name = editorial.get("case_name")
    sources = editorial.get("sources")
    if not isinstance(summary, str) or not 20 <= len(summary) <= 600 or not isinstance(name, str) or not 3 <= len(name) <= 120:
        raise ValueError("Missing case name or verified summary")
    if not isinstance(sources, list) or not sources or not all(isinstance(s, str) and s.startswith("https://") for s in sources):
        raise ValueError("Missing HTTPS source references")
    hooks = editorial.get("hooks") or {}
    tags = editorial.get("hashtags") or {}
    if set(hooks) != set(CHANNELS) or set(tags) != set(CHANNELS) or len(set(hooks.values())) != 3:
        raise ValueError("Three distinct per-platform hooks and hashtag sets required")
    for p in CHANNELS:
        if not isinstance(hooks[p], str) or not hooks[p].strip() or len(hooks[p]) > 120:
            raise ValueError("Invalid platform hook " + p)
        h = tags[p]
        if not isinstance(h, list) or not 2 <= len(h) <= 8 or len(set(h)) != len(h) or any(not isinstance(t, str) or not re.fullmatch(r"#[A-Za-z0-9_]{2,35}", t) for t in h):
            raise ValueError("Invalid platform hashtags " + p)
    if counted_length("youtube", hooks["youtube"]) > 100 or any(c in hooks["youtube"] for c in "<>"):
        raise ValueError("Invalid YouTube title")
    has_video = validate_video_url(video_url)
    source_text = "Sources: " + " | ".join(sources)
    texts = {
        "youtube": f"{summary}\n\nAn illustrated historical documentary about {name}.\n\n{DISCLAIMER}\n\n{source_text}\n\n{' '.join(tags['youtube'])}",
        "tiktok": f"{hooks['tiktok']}\n{summary}\n{DISCLAIMER}\n{source_text}\n{' '.join(tags['tiktok'])}",
        "instagram": f"{hooks['instagram']}\n\n{summary}\n\n{DISCLAIMER}\n\n{source_text}\n\nSave this Reel to revisit the case.\n{' '.join(tags['instagram'])}",
    }
    if len(set(texts.values())) != 3:
        raise ValueError("Captions must be distinct")
    for p in CHANNELS:
        if counted_length(p, texts[p]) > LIMITS[p]:
            raise ValueError("Buffer caption limit exceeded for " + p)
    blockers = ["independent editorial approval", "final visual review", "duplicate post check", "approved first-live-post test"]
    blockers.append("validate public MP4 accessibility and expiry" if has_video else "public stable HTTPS MP4 URL")
    return {
        "schema_version": "2.0.0", "episode_id": episode_id, "brand": "ORYNAX", "language": "en",
        "source_urls": sources, "technical_qa_passed": True, "editorial_approved": False,
        "synthetic_media": True, "video_url": video_url, "status": "DRAFT_NOT_AUTHORIZED",
        "blockers": blockers,
        "channels": {p: {"account": account, "title": hooks[p], "text": texts[p],
                          "hashtags": tags[p], "character_limit": LIMITS[p],
                          "length_counted": counted_length(p, texts[p])} for p, account in CHANNELS.items()}
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--editorial", required=True)
    ap.add_argument("--episode-id", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--video-url", default="")
    args = ap.parse_args()
    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    editorial = json.loads(Path(args.editorial).read_text(encoding="utf-8"))
    package = prepare(manifest, args.episode_id, editorial, args.video_url)
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(package, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Generated editorial DRAFT; NOT PUBLISHED:", output)

if __name__ == "__main__":
    main()
