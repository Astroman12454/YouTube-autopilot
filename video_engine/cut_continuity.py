"""Inspect REAL RGB frames at cuts, without triggering video production.

Complements the existing factual, physical and light-source continuity audit.
Only exposure/black flashes in explicitly linked SAME-location shots can block
readiness; legitimate location/style jumps remain for human editorial review.
"""
from __future__ import annotations
import subprocess
import math
from pathlib import Path
import numpy as np

FPS, W, H = 8, 48, 86
LUMA_JUMP, COLOR_JUMP = 70., .22
BLACK_LUMA, EXPOSURE_MIN = 17., 48.


def _feature(frames):
    rgb = frames.astype(np.float32).mean(axis=(0, 1, 2))
    luminance = .2126*rgb[0] + .7152*rgb[1] + .0722*rgb[2]
    return float(luminance), rgb/max(float(rgb.sum()), 1.)


def _linked(one, two):
    first = (one.get("staging") or {}).get("continuity_id")
    last = (two.get("staging") or {}).get("continuity_id")
    return bool(isinstance(first, str) and first.strip() and first == last)


def _narrated_change(sb, sid):
    from .shot_continuity import LIGHT_CHANGE
    text = " ".join(str(s.get("text") or "") for s in
                    (sb.get("narration") or {}).get("segments") or []
                    if isinstance(s, dict) and s.get("scene_id") == sid)
    return bool(LIGHT_CHANGE.search(text))


def analyze_frames(frames, timeline, sb, *, fps=FPS):
    """Pure, deterministic NumPy function for measured cut QA and unit tests."""
    if frames.ndim != 4 or frames.shape[-1] != 3 or fps <= 0:
        raise ValueError("Expected RGB frames [time,height,width,3].")
    scenes = {sc.get("scene_id"): sc for sc in sb.get("scenes") or []}
    intended_cuts = {
        (c.get("from_scene"), c.get("to_scene")): c
        for c in sb.get("montage_cuts") or [] if isinstance(c, dict)}
    cuts, blocking, review = [], [], []
    for before_span, after_span in zip(timeline, timeline[1:]):
        old, start, duration = before_span
        new, cut, _ = after_span
        if old not in scenes or new not in scenes:
            continue
        transition = intended_cuts.get((old, new)) or {}
        overlap = float(transition.get("overlap_s") or 0)
        expected_gap = -overlap  # a 0.2s dissolve intentionally overlaps shots
        actual_gap = cut - (start + duration)
        if abs(actual_gap - expected_gap) > .12:
            review.append({"code":"CUT_TIMELINE_GAP", "scene_id":new,
                           "detail":"Shot start does not agree with the documented hard/dissolve edit."})
        # Use the first sampled frame AT OR AFTER the cut. Rounding to the
        # nearest can pull a pre-cut frame into the 'after' window on scenes
        # with fractional durations and suppress real exposure flashes.
        idx = int(math.ceil(cut * fps - 1e-7))
        if idx < 2 or idx+4 > len(frames):
            review.append({"code":"CUT_NO_SAMPLES", "scene_id":new,
                           "detail":"Cannot inspect the cut with actual frame samples."})
            continue
        prev_l, prev_rgb = _feature(frames[idx-2:idx])
        next_l, next_rgb = _feature(frames[idx:idx+2])
        later_l, _ = _feature(frames[idx+2:idx+4])
        exposure = abs(next_l-prev_l)
        color = float(np.abs(next_rgb-prev_rgb).sum())
        flash = bool(next_l<BLACK_LUMA and prev_l>EXPOSURE_MIN
                     and later_l>EXPOSURE_MIN)
        same_set = _linked(scenes[old], scenes[new])
        narrated = _narrated_change(sb,new)
        cuts.append({"from_scene":old,"to_scene":new,"at_s":round(cut,3),
                     "transition":transition.get("style") or "hard",
                     "intended_overlap_s":round(overlap,3),
                     "same_confirmed_set":same_set,"narrated_light_change":narrated,
                     "before_luma":round(prev_l,1),"after_luma":round(next_l,1),
                     "luma_jump":round(exposure,1),
                     "color_tint_jump":round(color,3),"black_flash":flash})
        critical = same_set and not narrated
        if flash:
            item={"code":"CUT_BLACK_FLASH","scene_id":new,
                  "detail":f"Brief black flash entering {new} at {cut:.2f}s."}
            (blocking if critical else review).append(item)
        if exposure >= LUMA_JUMP:
            item={"code":"CUT_EXPOSURE_JUMP","scene_id":new,
                  "detail":f"Exposure changes {exposure:.1f}/255 at {cut:.2f}s."}
            (blocking if critical else review).append(item)
        elif color >= COLOR_JUMP:
            review.append({"code":"CUT_COLOR_JUMP","scene_id":new,
                           "detail":f"Unexplained-looking color tint change {color:.2f}."})
    return {"version":1,"measured":True,"cuts":cuts,"blocking":blocking,
            "review":review,"passed":not blocking,
            "requires_human_review":True,"publication_authorized":False}


def _decode_rgb(video, fps=FPS):
    cmd=["ffmpeg","-hide_banner","-loglevel","error","-i",str(video),
         "-an","-vf",f"fps={fps},scale={W}:{H},format=rgb24",
         "-f","rawvideo","-pix_fmt","rgb24","-"]
    raw=subprocess.run(cmd,check=True,capture_output=True,timeout=180).stdout
    size=W*H*3
    if not raw or len(raw)%size:
        raise ValueError("Missing/incomplete decoded RGB frames.")
    return np.frombuffer(raw,dtype=np.uint8).reshape(-1,H,W,3)


def inspect(video:Path,timeline,sb):
    """Runs ONLY on an already rendered MP4, no second pass of generation."""
    return analyze_frames(_decode_rgb(video),timeline,sb)
