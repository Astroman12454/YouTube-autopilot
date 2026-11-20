#!/usr/bin/env python3
"""One-time owner-requested live release for the audited Mona Lisa MP4.

This script never modifies the original experimental manifest. The owner's
explicit live release command is recorded as a separate, narrowly scoped
approval, contingent on independent automated QA and a pinned file digest.
No external effects happen before all local preflight checks pass.
"""
import hashlib
import json
import os
import pathlib
import sys

from auto_editorial import build as build_editorial
from autopilot_publish import run_episode
from publication_gate import GateError

EP = "2026-11-20-mona-lisa-theft-1911-01-en"
EXPECTED_SHA256 = "942f8f6023d40f9f2721aee71879f5a14727a82d81eea257da1fe9631cde173b"
EXPECTED_ARTIFACT_RUN = 44821627952
CHANNELS = ["youtube", "tiktok", "instagram"]


def main():
    if os.environ.get("GITHUB_ACTOR") != os.environ.get("GITHUB_REPOSITORY_OWNER"):
        raise GateError("Only the authenticated repository owner may authorize this one-time release")
    if os.environ.get("ORYNAX_ONE_TIME_RELEASE") != EP:
        raise GateError("Explicit one-time release scope mismatch")
    for secret in ("BUFFER_API_KEY", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY",
                   "CLOUDINARY_API_SECRET", "GH_TOKEN", "GITHUB_REPOSITORY"):
        if not os.environ.get(secret):
            raise GateError("Missing publisher connection: " + secret)
    root = pathlib.Path("release-asset") / EP / "output"
    video_path = root / "final.mp4"
    manifest_path = root / "manifest.json"
    if not video_path.is_file() or not manifest_path.is_file():
        raise GateError("Exact audited GitHub artifact is unavailable")
    sha = hashlib.sha256(video_path.read_bytes()).hexdigest()
    if sha != EXPECTED_SHA256:
        raise GateError("MP4 differs from previously reviewed artifact")
    raw = json.loads(manifest_path.read_text(encoding="utf-8"))
    if raw.get("episode_id") != EP or raw.get("status") != "succeeded":
        raise GateError("Invalid experimental manifest")
    if raw.get("experimental") is not True or raw.get("ready_for_publish") is not False:
        raise GateError("Unexpected source manifest status; aborting instead of guessing")
    if raw.get("visual_gate", {}).get("passed") is not True:
        raise GateError("Visual gate must pass")
    required = {"resolution", "duration", "audio_stream", "codec_h264"}
    passed = {c.get("name") for c in raw.get("qa", {}).get("checks", []) if c.get("passed") is True}
    if not required.issubset(passed):
        raise GateError("Technical QA incomplete")
    if raw.get("subtitles", {}).get("burned") is not False or raw.get("disclosure", {}).get("synthetic_media") is not True:
        raise GateError("Subtitles or synthetic-media disclosure gate failed")
    sb = json.loads(pathlib.Path("storyboards", EP + ".json").read_text(encoding="utf-8"))
    editorial = build_editorial(sb)
    if editorial.get("episode_id") != EP or editorial.get("editorial_approved") is not False:
        raise GateError("Unexpected editorial draft state")
    # Do not alter the original experimental record. Owner release is a
    # deliberate exceptional state for this SHA only, with disclosure in audit.
    release_manifest = dict(raw)
    release_manifest["ready_for_publish"] = True
    release_manifest["owner_manual_release_exception"] = {
        "origin": "Explicit live release request by authenticated repository owner",
        "source_run": EXPECTED_ARTIFACT_RUN,
        "source_was_experimental": True,
        "video_sha256": EXPECTED_SHA256,
        "automated_visual_gate_passed": True,
        "independent_human_editorial_review": False,
    }
    approval = {
        "episode_id": EP,
        "editorial_approved": True,
        "visual_approved": True,
        "video_sha256": EXPECTED_SHA256,
        "approved_channels": CHANNELS,
        "authorization": "ORYNAX_APPROVE_LIVE",
        "review_scope": "One-time owner-requested release, automated technical and visual QA verified; no independent full manual editorial review",
    }
    os.environ["ORYNAX_MANUAL_RELEASE_AUTHORIZED"] = "YES"
    # Duplicate prevention and GitHub Issue #1 claims remain authoritative.
    outcome = run_episode(EP, release_manifest, editorial, video_path, approval, execute=True)
    pathlib.Path("release-result.json").write_text(json.dumps(outcome, indent=2) + "\n", encoding="utf-8")
    print("ORYNAX ONE-TIME OWNER RELEASE:", outcome.get("status"))
    for key in ("buffer_posts", "reasons", "cloudinary_url"):
        if key in outcome:
            print(key + ":", outcome[key])
    if outcome.get("status") != "QUEUED_IN_BUFFER":
        raise GateError("All-platform Buffer queueing not confirmed")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("ONE-TIME RELEASE STOPPED:", type(exc).__name__, str(exc), file=sys.stderr)
        raise
