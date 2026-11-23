"""Recover an upload-format 2D film with NEURAL voice from SAVED scene clips.

No Remotion, browser, GPU or AI image generation: each already paid-for
scene is reused. The broken last shot has a source-safe hold of its last
visible image, never a fabricated reenactment. Voice, ambience and score
are freshly mixed. Human approval remains required before publication.
"""
from __future__ import annotations
import argparse
import json
import subprocess
from pathlib import Path

from .config import load_config
from .editor import concat, final_mix, media_duration, music_gain_db
from .log import RunLogger
from .narration import _mix, _single_call_segments
from .quality_check import check_final, probe
from .validate import load_storyboard
from .voice import audio_duration

CLIP_DURATION = 5.0
END_VISIBLE_SEC = 2.72


def source_clips(root: Path, scenes: list[dict]) -> list[tuple[dict, Path]]:
    result = []
    for scene in sorted(scenes, key=lambda s: s["order"]):
        sid = scene["scene_id"]
        options = sorted((root / "clips").glob(f"{sid}_try*.mp4"))
        if not options:
            raise RuntimeError(f"Missing previously rendered scene {sid}: NO full rerender permitted")
        # Scene 9 failed aesthetic QA only; its actual MP4 is still valid.
        usable = []
        for path in options:
            data = probe(path)
            if any(stream.get("codec_type") == "video" for stream in data.get("streams", [])):
                if float(data.get("format", {}).get("duration", 0)) >= 3:
                    usable.append(path)
        if not usable:
            raise RuntimeError(f"No decodable existing clip for {sid}; no AI render attempted")
        result.append((scene, usable[-1]))
    return result


def picture_duration(audio_duration_s: float) -> float:
    # Keep the actual shot's five seconds except where a narrated detail
    # needs a little more screen time, then hold the existing frame.
    return round(max(CLIP_DURATION, audio_duration_s + .33), 3)


def visual_fix(sid: str, duration: float) -> tuple[float, float]:
    source_seconds = END_VISIBLE_SEC if sid == "s09" else CLIP_DURATION
    return source_seconds, max(0., duration - source_seconds)


def encode_scene(source: Path, target: Path, sid: str, duration: float) -> None:
    kept, extra = visual_fix(sid, duration)
    target.parent.mkdir(parents=True, exist_ok=True)
    filters = (f"trim=duration={kept:.3f},setpts=PTS-STARTPTS,"
               f"tpad=stop_mode=clone:stop_duration={extra:.3f},"
               "scale=1080:1920:flags=bicubic,fps=30,setsar=1,format=yuv420p")
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
           "-i", str(source), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
           "-map", "0:v:0", "-map", "1:a:0",
           "-vf", filters, "-t", f"{duration:.3f}",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
           "-c:a", "aac", "-b:a", "128k", str(target)]
    subprocess.run(cmd, check=True, capture_output=True, text=True, timeout=360)


def recover(storyboard: Path, old_run: Path, output: Path) -> dict:
    sb = load_storyboard(str(storyboard))
    cfg = load_config()
    output.mkdir(parents=True, exist_ok=True)
    log = RunLogger(output)
    scenes = source_clips(old_run, sb["scenes"])
    segments = sb["narration"]["segments"]
    id_to_seg = {x["scene_id"]: x for x in segments}
    if len(segments) != len(scenes) or any(s["scene_id"] not in id_to_seg for s,_ in scenes):
        raise RuntimeError("One-to-one spoken segments required for this salvage edit")
    ordered_segments = [id_to_seg[s["scene_id"]] for s,_ in scenes]
    work = output / "audio_work"
    work.mkdir(exist_ok=True)
    files, engine, timing_method = _single_call_segments(
        sb, cfg, work, ordered_segments, False, log, {})
    # Disallow robot voices and silent narration. This is an upload candidate,
    # not merely another unvoiced diagnostic.
    if not (engine.startswith("gemini") or engine == "kokoro"):
        raise RuntimeError(f"Neural voice is required; got {engine}")
    speech = [audio_duration(f) for f in files]
    durations = [picture_duration(d) for d in speech]
    total = round(sum(durations), 3)
    if not 30 <= total <= 60:
        raise RuntimeError(f"Narration-led film exceeds short-format range ({total}s)")
    start, starts, renders = 0., [], []
    for (sc, path), dur in zip(scenes, durations):
        starts.append(round(start + .09, 3))
        target = output / "normalized" / f"{sc['scene_id']}.mp4"
        encode_scene(path, target, sc["scene_id"], dur)
        renders.append(target)
        start += dur
    base = concat(renders, output / "visual_with_silent_audio.mp4")
    nar = _mix(files, starts, total, work / "narration.wav")
    sfx, music = None, None
    try:
        from .sfx import build_sfx_track
        timeline = []
        pos = 0.
        for (sc,_), dur in zip(scenes, durations):
            timeline.append((sc, pos, dur))
            pos += dur
        sfx = build_sfx_track(timeline, total, work / "sfx.wav")
    except Exception as e:
        log.log("salvage_sfx_warning", detail=str(e)[:220])
    try:
        from .music import write_track, pick_mood
        music = write_track(total, work / "music.wav",
                            style=pick_mood(sb),
                            cuts=[sum(durations[:i]) for i in range(len(durations))],
                            bpm=64)
    except Exception as e:
        log.log("salvage_music_warning", detail=str(e)[:220])
    gain = None
    if music:
        try:
            gain, _ = music_gain_db(nar, music)
        except Exception as e:
            log.log("salvage_music_gain_warning", detail=str(e)[:220])
    film = output / "ORYNAX_LAKE_BODOM_WITH_NEURAL_AUDIO_REVIEW.mp4"
    final_mix(base, nar, None, film, 0., .6, -14,
              burn_subs=False, sfx=sfx, music=music,
              music_gain=gain, music_volume=.3)
    technical = check_final(film, cfg)
    if not technical["passed"]:
        raise RuntimeError(f"Final media failed technical QA: {technical['checks']}")
    result = {
        "mode": "salvaged_previous_animation", "video": str(film),
        "original_render_seconds_repeated": 0, "original_clips_used": len(scenes),
        "neural_voice_engine": engine, "voice_timing": timing_method,
        "audio_tracks": {"narration": True, "music": bool(music), "effects": bool(sfx)},
        "duration_seconds": total, "1080x1920": True,
        "captions_burned": False, "s09_edit": "Hold last visible illustrated lake frame; no fabricated imagery",
        "technical": technical, "manual_editorial_review_required": True,
        "automatically_published": False,
    }
    (output / "DELIVERY_REPORT.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return result


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--storyboard", required=True)
    p.add_argument("--old-run", required=True)
    p.add_argument("--output", required=True)
    a = p.parse_args()
    result = recover(Path(a.storyboard), Path(a.old_run), Path(a.output))
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
