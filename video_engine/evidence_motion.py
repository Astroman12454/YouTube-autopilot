"""Frame-accurate documentary motion markers shared with Remotion scene timing.

Every cue refers to a visible event. 30fps output: timestamps are frame / fps.
No fabricated scenes, photos, dates or locations.
"""
from __future__ import annotations

import math

FPS = 30
FAMILIES = {"case_file", "evidence_board", "timeline", "map_pins",
            "archive_newspaper", "person_sheet"}


def cues(scene: dict, duration: float, fps: int = FPS) -> list[dict]:
    board = scene.get("board") or {}
    family = board.get("evidence_family")
    if family not in FAMILIES:
        return []
    count_frames = max(1, round(max(duration, .1) * fps))
    result: list[dict] = []

    def add(frame: int, sound: str, gain: float = .16) -> None:
        if 0 <= frame < count_frames:
            result.append({"frame": frame, "at": frame / fps, "sound": sound, "gain": gain})

    if family == "case_file":
        add(0, "paper", .12)  # folder slide begins at frame 0
        if not board.get("type_reveal"):
            lines = board.get("lines") if scene.get("shot_type") == "document" else [
                it.get("text") for it in (board.get("items") or []) if isinstance(it, dict)]
            for i, line in enumerate((lines or [])[:7]):
                if line:
                    add(10 + i * 8, "pin", .09)
        if board.get("stamp"):
            add(math.floor(min(count_frames * .45, 48)), "stamp", .24)
    elif family == "evidence_board":
        for i, item in enumerate((board.get("items") or [])[:7]):
            if not isinstance(item, dict):
                continue
            # Board2D: appearAt(i) begins when frame + 4 - 4*i reaches zero.
            if item.get("type") == "stamp":
                add(max(0, 4 * i - 4), "stamp", .17)
            else:
                add(max(0, 4 * i - 4), "paper", .075)
                if item.get("type") in ("note", "photo_placeholder", "document"):
                    add(i * 4 + 2, "pin", .09)
    elif family == "timeline":
        entries = (board.get("events") or [])[:7]
        for i in range(len(entries)):
            # Board2D: spring starts at frame 4 + i * durationInFrames*.5/n
            add(math.ceil(4 + i * count_frames * .5 / max(1, len(entries))), "pin", .11)
    elif family == "map_pins":
        points = (board.get("points") or [])[:6]
        for i in range(len(points)):
            # EvidenceSpecials: spring({frame: f-(i+1)*5})
            add((i + 1) * 5, "pin", .10)
        valid_route = [i for i in (board.get("route") or list(range(len(points)))) if isinstance(i, int) and 0 <= i < len(points)]
        if len(valid_route) >= 2:
            add(round(fps * .2), "paper", .07)
    elif family == "archive_newspaper":
        add(0, "paper", .13)  # newspaper sheet appears immediately
        for i, line in enumerate((board.get("lines") or [])[:6]):
            if line:
                add(6 + i * 9, "paper", .06)
    elif family == "person_sheet":
        person = board.get("person") or {}
        if person.get("name"):
            add(0, "paper", .12)
            detail_count = sum(bool(person.get(k)) for k in ("role", "date", "place"))
            detail_count += len((board.get("lines") or [])[:3])
            for i in range(detail_count):
                add(10 + i * 6, "pin", .08)

    # At most one loud cue per frame; all can have a different screen position.
    return result[:24]
