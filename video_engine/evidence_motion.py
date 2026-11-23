"""Frame-accurate documentary motion markers shared with Remotion scene timing.

Every cue refers to a visible event. 30fps output: timestamps are frame / fps.
No fabricated scenes, photos, dates or locations.
"""
from __future__ import annotations

import math

FPS = 30
FAMILIES = {"case_file", "evidence_board", "evidence_duo", "evidence_triptych",
            "timeline", "map_pins", "archive_newspaper", "person_sheet"}


def timeline_reveal_frames(total_frames: int, event_count: int) -> list[int]:
    """Readable documentary chronology: exact twin of TS timelineRevealFrames.

    Spread dated facts from 10% to 62% of the scene; the remaining 38%
    displays all facts for review, rather than flashing three dates at once.
    """
    frames = max(1, int(total_frames))
    n = max(0, min(4, int(event_count)))
    if n == 0:
        return []
    first = max(3, math.floor(frames * .10 + .5))
    last = max(first, math.floor(frames * .62 + .5))
    return [first if n == 1 else
            math.floor(first + (last - first) * i / (n - 1) + .5)
            for i in range(n)]


def cues(scene: dict, duration: float, fps: int = FPS) -> list[dict]:
    board = scene.get("board") or {}
    family = board.get("evidence_family")
    v2 = board.get("narrative_v2")
    if isinstance(v2, dict) and v2.get("version") == 2:
        # Identical onset formulas to NarrativeEvidence.tsx/narrativeBeatFrames.
        # Distinct semantics have distinct *visible* card / pin / highlight
        # entrances. Do not play an orphan ring, explosion or fake radio clip.
        total = max(1, math.floor(max(duration, .1) * fps + .5))
        f0, f1, f2 = [
            max(3, math.floor(total * ratio + .5)) for ratio in (.12, .38, .65)
        ]
        module = v2.get("module")
        valid = {
            "timeline_build", "map_route", "document_reveal", "call_trace",
            "object_reveal", "layout_explain", "real_connection_board",
            "contradiction_compare", "media_escalation", "unsolved_questions"
        }
        if module not in valid:
            return []
        events = []
        def emit(frame, sound, gain=.09):
            if 0 <= frame < total:
                events.append({"frame": frame, "at": frame / fps,
                               "sound": sound, "gain": gain})
        nodes = (v2.get("nodes") or [])
        if module == "timeline_build":
            # Match the real GSAP reveal onset, not the old 13-frame cascade.
            for frame in timeline_reveal_frames(total, len(nodes)):
                emit(frame, "pin", .08)
        elif module in ("map_route", "layout_explain", "media_escalation"):
            gap = 12 if module == "layout_explain" else 13
            for i in range(min(3, len(nodes))):
                emit(f0 + i * gap, "pin" if module == "map_route" else "paper", .08)
            if module == "layout_explain" and v2.get("relations"):
                emit(f2, "pin", .07)
            if module == "map_route" and v2.get("draw_route"):
                emit(f2, "pin", .07)
        elif module == "document_reveal":
            emit(f0, "paper", .11)
            emit(f1, "pin", .07)  # sourced quotation becomes visible
        elif module == "call_trace":
            emit(f0, "paper", .08)
            emit(f1, "pin", .08)  # on-screen phone waveform, not a fake ring
        elif module == "object_reveal":
            emit(f0, "paper", .07)
            emit(f1, "pin", .08)  # visible focus ring
        elif module in ("real_connection_board", "contradiction_compare"):
            emit(f0, "paper", .08)
            emit(f1, "paper", .08)
            emit(f2, "pin", .09)
        elif module == "unsolved_questions":
            # The first sourced question now appears immediately after the
            # title rather than leaving a blank 1.5s stretch. Only sound
            # the *visible fact card*, not a decorative question-mark halo.
            for i in range(min(3, len(nodes))):
                emit(max(1, f0 - 4) if i == 0 else f1 + (i-1)*10,
                     "pin", .08)
        return sorted(events[:24], key=lambda x: x["frame"])
    if family not in FAMILIES:
        return []
    count_frames = max(1, round(max(duration, .1) * fps))
    result: list[dict] = []

    def add(frame: int, sound: str, gain: float = .16) -> None:
        if 0 <= frame < count_frames:
            result.append({"frame": frame, "at": frame / fps, "sound": sound, "gain": gain})

    if family == "case_file":
        add(0, "paper", .12)  # folder slide begins at frame 0
        # EvidenceCaseFile.tsx filters empty rows and renders at most seven.
        # Only suppress line-arrival sounds when text REALLY animates: long
        # documents fail the typing fit condition and reveal rows instead.
        lines = board.get("lines") if scene.get("shot_type") == "document" else [
            it.get("text") for it in (board.get("items") or []) if isinstance(it, dict)]
        shown = [line for line in (lines or []) if line][:7]
        characters = len("\n".join(shown))
        window = math.floor(count_frames * .72) - round(fps * .2)
        can_type = (scene.get("shot_type") == "document" and bool(board.get("type_reveal"))
                    and 0 < characters <= window)
        if not can_type:
            for i, _ in enumerate(shown):
                add(10 + i * 8, "pin", .09)
        if board.get("stamp"):
            add(math.floor(min(count_frames * .45, 48)), "stamp", .24)
    elif family == "evidence_board":
        items = (board.get("items") or [])[:7]
        # Exact Board2D.tsx revealGap/appearAt formula. Previous fixed 4-frame
        # cadence triggered paper/stamps before a clue existed on-screen.
        reveal_gap = max(7, min(15, count_frames // max(5, len(board.get("items") or []) + 3)))
        for i, item in enumerate(items):
            if not isinstance(item, dict):
                continue
            reveal_frame = 5 + i * reveal_gap
            if item.get("type") == "stamp":
                add(reveal_frame, "stamp", .17)
            elif item.get("type") in ("note", "photo_placeholder", "document"):
                add(reveal_frame, "paper", .075)
                add(reveal_frame + 2, "pin", .09)
    elif family == "evidence_duo":
        # EvidenceDuo.tsx: the two sourced cards spring into view at .30/.90s.
        # A linked pair is already indicated visually; no invented extra clues.
        items = (board.get("items") or [])[:2]
        if len(items) == 2:
            for i in range(2):
                add(round(fps * (.30 + i * .60)), "paper", .08)
    elif family == "evidence_triptych":
        # EvidenceTriptych.tsx: three documented details appear in sequence.
        items = (board.get("items") or [])[:3]
        if len(items) == 3:
            for i in range(3):
                add(round(fps * (.16 + i * .55)), "paper", .07)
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
        # EvidenceNewspaper.tsx uses lines OR item text, filters blanks, caps at six.
        lines = board.get("lines") if board.get("lines") is not None else [
            it.get("text") for it in (board.get("items") or []) if isinstance(it, dict)]
        for i, _ in enumerate([line for line in (lines or []) if line][:6]):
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
