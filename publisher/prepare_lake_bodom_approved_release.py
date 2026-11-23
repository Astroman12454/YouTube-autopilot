#!/usr/bin/env python3
"""Reproduce the owner-approved Lake Bodom cut from the immutable saved GitHub artifact.

The original film is identified by SHA256. The edit is frame-accurate, matching
the actual approved local cut, and includes exactly its two surgical fixes:
- crop the floating-door artifact from s04
- end on the sourced tent/unsolved-question card, never nearly black
No fresh voice, scene generation or third-party asset fetch.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess

EPISODE = "2026-11-23-lake-bodom-1960-02-editorial-rebuild-en"
SOURCE_SHA256 = "1216bccfb27ce3394095b8d173f8573e165e806065e6619ddf720da18fc4f734"
APPROVED_LOCAL_SHA256 = "e45127b8994dceca57931a81e9a2505edf9ba3ea93a7a470da0e7ab6b1a8e958"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def run(*args: str, timeout: int = 360) -> None:
    subprocess.run(list(args), check=True, timeout=timeout, capture_output=True)


def render(source: Path, destination: Path) -> dict:
    if digest(source) != SOURCE_SHA256:
        raise RuntimeError("Incorrect source film. Refusing to publish a different cut.")
    if not Path(FONT).is_file():
        raise RuntimeError("Missing DejaVuSans-Bold font used by the approved outro")
    destination.parent.mkdir(parents=True, exist_ok=True)
    still = destination.parent / "approved_closing_visible.png"
    outro = destination.parent / "approved_question.mp4"
    run("ffmpeg", "-y", "-loglevel", "error", "-ss", "43.1", "-i", str(source),
        "-frames:v", "1", str(still), timeout=90)
    boxes = ("drawbox=x=45:y=220:w=990:h=350:color=0x061a27@0.88:t=fill,"
             "drawbox=x=68:y=546:w=930:h=7:color=0xd7a76a:t=fill")
    heading = (f"drawtext=fontfile={FONT}:text='CASE UNSOLVED':"
               "x=107:y=292:fontsize=71:fontcolor=0xf5d5aa:enable='gte(t,0.10)'")
    question = (f"drawtext=fontfile={FONT}:text='WHO ATTACKED THEM?':"
                "x=95:y=415:fontsize=58:fontcolor=white:enable='gte(t,0.52)'")
    foot = (f"drawtext=fontfile={FONT}:text='LAKE BODOM - FINLAND':"
            "x=125:y=1675:fontsize=36:fontcolor=0xffffff:enable='gte(t,1.0)'")
    vf = (f"zoompan=z='min(1.015+0.00040*on,1.05)':x='iw*0.018':y='ih*0.03':"
          f"d=1:s=1080x1920:fps=30,eq=brightness=0.045:contrast=1.08,"
          f"{boxes},{heading},{question},{foot},format=yuv420p")
    run("ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", "30",
        "-i", str(still), "-t", "2.54", "-vf", vf, "-an", "-c:v", "libx264",
        "-preset", "veryfast", "-crf", "20", "-movflags", "+faststart",
        str(outro), timeout=300)

    filters = ";".join([
        "[0:v]trim=start=0:end=15.27,setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p[v0]",
        "[0:v]trim=start=15.27:end=17.65,setpts=PTS-STARTPTS,crop=600:1067:25:450,scale=1080:1920:flags=lanczos,eq=brightness=0.03:contrast=1.08,fps=30,setsar=1,format=yuv420p[v1]",
        "[0:v]trim=start=17.65:end=20.04,setpts=PTS-STARTPTS,crop=600:1067:85:545,scale=1080:1920:flags=lanczos,eq=brightness=0.03:contrast=1.08,fps=30,setsar=1,format=yuv420p[v2]",
        "[0:v]trim=start=20.04:end=44.20,setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p[v3]",
        "[1:v]setpts=PTS-STARTPTS,fps=30,setsar=1,format=yuv420p[v4]",
        "[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0[v]",
    ])
    run("ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(source), "-i", str(outro), "-filter_complex", filters,
        "-map", "[v]", "-map", "0:a:0", "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "copy",
        "-movflags", "+faststart", str(destination), timeout=900)
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate",
        "-of", "json", str(destination)], text=True))
    streams = probe["streams"]
    video = next(s for s in streams if s.get("codec_type") == "video")
    audio = next(s for s in streams if s.get("codec_type") == "audio")
    seconds = float(probe["format"]["duration"])
    if (video.get("width"), video.get("height")) != (1080, 1920):
        raise RuntimeError("Wrong output resolution")
    if video.get("codec_name") != "h264" or audio.get("codec_name") != "aac":
        raise RuntimeError("Wrong output audio/video codec")
    if abs(seconds - 46.74) > 0.4:
        raise RuntimeError(f"Unexpected film duration {seconds}")
    return {
        "episode_id": EPISODE, "source_sha256": SOURCE_SHA256,
        "approved_local_sha256": APPROVED_LOCAL_SHA256,
        "sha256": digest(destination), "duration_s": round(seconds, 2),
        "resolution": "1080x1920", "video_codec": "h264", "audio_codec": "aac",
        "same_approved_edit_instructions": True,
        "byte_identical_to_owner_approved_file": digest(destination) == APPROVED_LOCAL_SHA256,
        "no_scene_rerender": True, "no_voice_regeneration": True,
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True)
    p.add_argument("--destination", required=True)
    p.add_argument("--report", required=True)
    a = p.parse_args()
    result = render(Path(a.source), Path(a.destination))
    Path(a.report).write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
