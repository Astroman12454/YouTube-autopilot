"""Private salvage for failed ORYNAX renders.

Never discards passed scenes. Produces a lightweight VISUAL-ONLY cut from
successfully rendered clips, a contact sheet and a checkpoint manifest.
This runs in an always() workflow step even when a later scene fails QA.
The result is never approved for publication.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import subprocess
from pathlib import Path


def _sha(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def checkpoint(run_dir: Path, dest: Path, *, ffmpeg: str = "ffmpeg") -> dict:
    run_dir = run_dir.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    state_file = run_dir / "state.json"
    output = {"version": 1, "kind": "PRIVATE_INCOMPLETE_VISUAL_PREVIEW",
              "publication_authorized": False, "has_narration": False,
              "clips_kept_in_artifact": True, "scenes": [],
              "passed": [], "failed": [], "preview_file": None,
              "all_shots_unapproved_file": None,
              "with_saved_voice_file": None,
              "contact_sheet": None, "errors": []}
    if not state_file.is_file():
        output["errors"].append("RunState unavailable: no render state found.")
    else:
        state = json.loads(state_file.read_text(encoding="utf-8"))
        scenes = state.get("scenes", {})
        for sid in sorted(scenes):
            row = scenes[sid]
            clip = row.get("clip")
            path = Path(clip).resolve() if clip else None
            # Never accept untrusted state paths outside this one private run.
            valid = bool(path and path.is_file() and
                         path.is_relative_to(run_dir) and
                         path.suffix.lower() == ".mp4" and path.stat().st_size)
            passed = bool(valid and row.get("status") == "passed"
                          and (row.get("qa") or {}).get("passed") is True)
            entry = {"scene_id": sid, "status": row.get("status"),
                     "clip_available": valid, "qa_passed": passed,
                     "render_fingerprint": row.get("render_fingerprint")}
            if valid:
                entry["clip_path"] = path.relative_to(run_dir).as_posix()
                entry["sha256"] = _sha(path)
            output["scenes"].append(entry)
            (output["passed"] if passed else output["failed"]).append(sid)
        selected = [
            run_dir / p["clip_path"] for p in output["scenes"]
            if p["qa_passed"] and p.get("clip_path")
        ]
        # Even a QA-rejected (but decodable) shot is useful for diagnosing
        # the exact visual defect. Offer a SEPARATELY named all-shots cut
        # alongside the QA-approved partial film; never mark it publishable.
        all_available = [
            run_dir / row["clip_path"] for row in output["scenes"]
            if row.get("clip_available") and row.get("clip_path")
        ]
        if len(all_available) > len(selected) and all_available:
            all_listing = dest / "all_shots_unapproved.txt"
            all_listing.write_text("".join(
                "file '" + str(p).replace("'", "'\\''") + "'\n"
                for p in all_available), encoding="utf-8")
            all_video = dest / "PRIVATE_ALL_SHOTS_UNAPPROVED.mp4"
            cmd = [ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                   "-f", "concat", "-safe", "0", "-i", str(all_listing),
                   "-vf", "fps=15,scale=360:640,format=yuv420p", "-an",
                   "-c:v", "libx264", "-preset", "ultrafast", "-crf", "28",
                   "-movflags", "+faststart", str(all_video)]
            try:
                subprocess.run(cmd, check=True, capture_output=True,
                               text=True, timeout=240)
                if all_video.exists() and all_video.stat().st_size > 1000:
                    output["all_shots_unapproved_file"] = all_video.name
            except (OSError, subprocess.SubprocessError) as err:
                output["errors"].append("All-shots draft failed: " + str(err)[:230])
        if selected:
            listing = dest / "passed_clips.txt"
            listing.write_text("".join(
                "file '" + str(p).replace("'", "'\\''") + "'\n" for p in selected),
                encoding="utf-8")
            video = dest / "PRIVATE_VISUAL_PREVIEW_INCOMPLETE.mp4"
            cmd = [ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                   "-f", "concat", "-safe", "0", "-i", str(listing),
                   "-vf", "fps=15,scale=360:640,format=yuv420p", "-an",
                   "-c:v", "libx264", "-preset", "ultrafast", "-crf", "28",
                   "-movflags", "+faststart", str(video)]
            try:
                subprocess.run(cmd, check=True, capture_output=True,
                               text=True, timeout=240)
                if video.is_file() and video.stat().st_size > 1000:
                    output["preview_file"] = video.name
                    sheet = dest / "VISUAL_CONTACT_SHEET.jpg"
                    subprocess.run(
                        [ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                         "-i", str(video), "-vf",
                         "fps=1/4,scale=216:384,tile=3x3:padding=5:margin=5",
                         "-frames:v", "1", str(sheet)],
                        check=True, capture_output=True, text=True, timeout=90)
                    if sheet.is_file():
                        output["contact_sheet"] = sheet.name
            except (OSError, subprocess.SubprocessError) as err:
                output["errors"].append("Visual preview assembly failed: " + str(err)[:350])
    # A late scene failure is not a reason to strip the narration.
    # The generator now renders the neural WAV before starting any expensive
    # clips; reuse that WAV and the all-shots draft whenever they both exist.
    saved_voice = run_dir / "work" / "narration.wav"
    video_file = (dest / output["all_shots_unapproved_file"]
                  if output.get("all_shots_unapproved_file") else
                  dest / output["preview_file"]
                  if output.get("preview_file") else None)
    if video_file and video_file.is_file() and saved_voice.is_file():
        voiced = dest / "PRIVATE_UNAPPROVED_WITH_SAVED_NARRATION.mp4"
        try:
            subprocess.run(
                [ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
                 "-i", str(video_file), "-i", str(saved_voice),
                 "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                 "-c:a", "aac", "-b:a", "160k",
                 "-movflags", "+faststart", "-shortest", str(voiced)],
                capture_output=True, text=True, check=True, timeout=140)
            if voiced.exists() and voiced.stat().st_size > 1000:
                output["with_saved_voice_file"] = voiced.name
                output["has_narration"] = True
        except (OSError, subprocess.SubprocessError) as err:
            output["errors"].append("Saved-voice mix failed: " + str(err)[:260])

    (dest / "PRIVATE_CHECKPOINT.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")
    return output


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--run-dir", required=True)
    p.add_argument("--output-dir", required=True)
    a = p.parse_args()
    result = checkpoint(Path(a.run_dir), Path(a.output_dir))
    print(json.dumps({k: result[k] for k in
                      ("passed", "failed", "preview_file", "errors")}))
    return 0  # Salvage must not mask the original job failure.


if __name__ == "__main__":
    raise SystemExit(main())
