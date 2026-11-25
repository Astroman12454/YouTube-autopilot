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


def document_key_frames(label: str, total: int, fact: int, fps: int = FPS) -> list[tuple[int, int]]:
    """Same deterministic clock as documentKeyFrames in NarrativeEvidence.tsx.
    Index is a Unicode character index; whitespace uses no audible key.
    Reserve 0.85s at the end for the complete fact. No early factual reveal.
    In unusually short legacy shots several glyphs may share a frame.
    """
    indices = [i for i, ch in enumerate(label) if not ch.isspace()]
    if not indices:
        return []
    start = min(total - 1, max(0, fact))
    end = max(start, total - 1 - math.floor(.85 * fps + .5))
    # Aim at roughly 15 glyphs/s, faster only when the real narration needs it.
    span = min(end - start, math.floor((len(indices)-1)*fps/15 + .5))
    return [(start + math.floor(i*span/max(1,len(indices)-1) + .5), index)
            for i, index in enumerate(indices)]


def _display(value, limit):
    text = str(value or "").strip()
    return text[:limit-1].rstrip()+"…" if len(text)>limit else text


def evidence_typing_tracks(data: dict, duration: float, fps: int = FPS) -> dict:
    """Single authoring clock for the visible factual text and its key sounds.
    The exact text and frame indices are passed to Remotion by build_props.
    No additional media, no inferred facts, no changes to historical dates.
    """
    total = max(1, math.floor(max(duration,.1)*fps+.5))
    f0,f1,f2 = [max(3,math.floor(total*r+.5)) for r in (.12,.38,.65)]
    nodes = data.get("nodes") or []
    relations = data.get("relations") or []
    module = data.get("module")
    timed = {(c.get("node_id"),c.get("claim_id")):c["frame"]
             for c in data.get("narration_cues") or []
             if isinstance(c,dict) and type(c.get("frame")) is int and 0<=c["frame"]<total}
    def onset(n,fallback):
        return timed.get((n.get("id"),n.get("claim_id")),fallback)
    def relation_onset():
        return next((c["frame"] for c in data.get("narration_cues") or []
                     if c.get("relation_id") is not None and type(c.get("frame")) is int
                     and 0<=c["frame"]<total),f2)
    fields=[]
    def add(key,value,limit,start):
        text=_display(value,limit)
        indices=[i for i,ch in enumerate(text) if not ch.isspace()]
        if indices:
            fields.append((max(0,start),key,text,indices))
    def node(n,start,limit=90,value=None):
        add(n["id"],n.get("label") if value is None else value,limit,start)
    if module=="timeline_build":
        ordered=sorted(nodes,key=lambda n:(n.get("meta") or {}).get("order",999))[:4]
        for n,default in zip(ordered,timeline_reveal_frames(total,len(ordered))):
            start=onset(n,default)+7
            add(n["id"]+":date",(n.get("meta") or {}).get("date_label"),24,start)
            node(n,start,105)
    elif module=="document_reveal" and nodes:
        n=nodes[0];node(n,onset(n,f1)+3,95)
    elif module in ("call_trace","object_reveal") and nodes:
        n=nodes[0];node(n,onset(n,f0)+6)
    elif module=="map_route":
        for i,n in enumerate(nodes[:3]):
            node(n,onset(n,f0+i*13)+6,54,(n.get("meta") or {}).get("place_label") or n.get("label"))
    elif module=="distance_fact" and nodes:
        n=nodes[0];start=onset(n,f1)+6;meta=n.get("meta") or {}
        for key in ("from_label","to_label","distance_label"):
            add(n["id"]+":"+key,meta.get(key),32,start)
        node(n,start,130)
    elif module=="layout_explain":
        for i,n in enumerate(nodes[:3]):
            node(n,onset(n,f0+i*12)+6,50)
        rel=next((r for r in relations if r.get("type")=="spatial_relation"),None)
        if rel:add("relation",rel.get("label"),75,relation_onset()+6)
    elif module in ("real_connection_board","contradiction_compare"):
        for i,n in enumerate(nodes[:2]):
            node(n,onset(n,(f0,f1)[i])+6)
        rel=next((r for r in relations if r.get("type") in (("contradicts",) if module=="contradiction_compare" else ("calls","message_about","same_address","same_document","located_in","reported_by","mentioned_in","present_at"))),None)
        if rel:add("relation",rel.get("topic") or rel.get("label") if module=="contradiction_compare" else rel.get("label"),65 if module=="contradiction_compare" else 75,relation_onset()+6)
    elif module=="media_escalation":
        for i,n in enumerate(sorted(nodes,key=lambda n:(n.get("meta") or {}).get("order",999))[:3]):
            node(n,onset(n,f0+i*13)+6,64)
    elif module=="unsolved_questions":
        seen=set();shown=[]
        for n in nodes[:4]:
            key=" ".join(_display(n.get("label"),90).lower().split())
            if key and key not in seen:
                seen.add(key);shown.append(n)
        for i,n in enumerate(shown[:3]):
            node(n,onset(n,max(1,f0-4) if i==0 else f1+(i-1)*10)+6)
    # Stable sort preserves dates before their facts when they share an onset.
    fields.sort(key=lambda f:f[0])
    tracks={};cursor=0
    end=max(0,total-1-math.floor(.85*fps+.5))
    for i,(requested,key,text,indices) in enumerate(fields):
        remaining=sum(len(f[3]) for f in fields[i:])
        # In a constrained scene, compress progressively, never omit letters.
        # Respect the spoken cue even if a legacy scene lacks its reading hold.
        start=min(total-1,max(requested,cursor))
        limit=max(start,end)
        span=min(math.floor((len(indices)-1)*fps/15+.5),
                 max(0,math.floor((limit-start)*len(indices)/max(1,remaining))))
        frames=[start+math.floor(j*span/max(1,len(indices)-1)+.5)
                for j in range(len(indices))]
        tracks[key]={"text":text,"keys":[{"frame":f,"index":idx} for f,idx in zip(frames,indices)]}
        cursor=frames[-1]+1
    return tracks


def legacy_document_tracks(scene: dict, duration: float, fps: int = FPS) -> dict:
    """Default for the remaining legacy document / case-file compositions."""
    board=scene.get("board") or {}
    if (board.get("narrative_v2") or {}).get("version")==2:
        return {}
    family=board.get("evidence_family")
    shot=scene.get("shot_type")
    if family=="case_file":
        lines=board.get("lines") if shot=="document" else [i.get("text") for i in board.get("items") or [] if isinstance(i,dict)]
        lines=[s for s in lines or [] if s][:7]
    elif shot=="document" and not family:
        lines=board.get("lines") or []
    else:
        return {}
    full="\n".join(lines)
    total=max(1,math.floor(max(duration,.1)*fps+.5))
    keys=document_key_frames(full,total,math.floor(.2*fps+.5),fps)
    return {"text":full,"keys":[{"frame":frame,"index":i} for frame,i in keys]} if keys else {}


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
            "timeline_build", "map_route", "distance_fact", "document_reveal", "call_trace",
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
        # Match the EXACT node-specific Remotion onset, not a generic
        # percentage of scene duration. Only source-compiled cues can play.
        timed = {
            (c.get("node_id"), c.get("claim_id")): c["frame"]
            for c in v2.get("narration_cues") or []
            if isinstance(c, dict) and type(c.get("frame")) is int
            and 0 <= c["frame"] < total}
        def node_frame(node, fallback):
            return timed.get((node.get("id"), node.get("claim_id")), fallback)
        def relation_frame():
            # A line/contradiction is a separate SOURCE-VERIFIED claim; it has
            # its own spoken cue, not just a 65%-of-shot generic reveal.
            for cue in v2.get("narration_cues") or []:
                if isinstance(cue, dict) and cue.get("relation_id") is not None:
                    frame = cue.get("frame")
                    if type(frame) is int and 0 <= frame < total:
                        return frame
            return f2
        if module == "timeline_build":
            # Match the real GSAP reveal onset, not the old 13-frame cascade.
            chronological = sorted(nodes, key=lambda n: (n.get("meta") or {}).get("order", 999))
            defaults = timeline_reveal_frames(total, len(chronological))
            for n, frame in zip(chronological[:4], defaults):
                emit(node_frame(n, frame), "pin", .08)
        elif module in ("map_route", "layout_explain", "media_escalation"):
            gap = 12 if module == "layout_explain" else 13
            ordered = (sorted(nodes, key=lambda n:(n.get("meta") or {}).get("order", 999))
                       if module == "media_escalation" else nodes)
            for i, n in enumerate(ordered[:3]):
                emit(node_frame(n, f0 + i * gap),
                     "pin" if module == "map_route" else "paper", .08)
            if module == "layout_explain" and v2.get("relations"):
                emit(relation_frame(), "pin", .07)
            if module == "map_route" and v2.get("draw_route"):
                emit(relation_frame(), "pin", .07)
        elif module == "distance_fact":
            emit(node_frame(nodes[0], f1), "pin", .08)
        elif module == "document_reveal":
            fact = node_frame(nodes[0], f1)
            emit(max(0, fact-10) if timed else f0, "paper", .11)
            emit(fact, "pin", .035)  # subtle accent at the first visible key
            # Typing is planned globally below, including this document.
        elif module == "call_trace":
            call = node_frame(nodes[0], f0)
            emit(call, "paper", .08)
            emit(call+5 if timed else f1, "pin", .08)  # visible waveform, no fake ring
        elif module == "object_reveal":
            obj = node_frame(nodes[0], f0)
            emit(obj, "paper", .07)
            emit(obj+8 if timed else f1, "pin", .08)  # visible focus ring
        elif module in ("real_connection_board", "contradiction_compare"):
            emit(node_frame(nodes[0], f0), "paper", .08)
            emit(node_frame(nodes[1], f1), "paper", .08)
            emit(relation_frame(), "pin", .09)
        elif module == "unsolved_questions":
            # The first sourced question now appears immediately after the
            # title rather than leaving a blank 1.5s stretch. Only sound
            # the *visible fact card*, not a decorative question-mark halo.
            for i, n in enumerate(nodes[:3]):
                default = max(1, f0 - 4) if i == 0 else f1 + (i-1)*10
                emit(node_frame(n, default), "pin", .08)
        # The same precomputed tracks are passed to the visual renderer.
        keys=[]
        for track in evidence_typing_tracks(v2,duration,fps).values():
            for key in track["keys"]:
                frame,index=key["frame"],key["index"]
                keys.append({"frame":frame,"at":frame/fps,"sound":"typewriter_key",
                             "gain":.46,"seed":ord(track["text"][index])+index})
        # Multiple glyphs in a cramped legacy shot must not clip the mix.
        counts={}
        for key in keys:counts[key["frame"]]=counts.get(key["frame"],0)+1
        for key in keys:key["gain"]/=max(1,counts[key["frame"]])**.5
        return sorted(events[:24]+keys,key=lambda x:x["frame"])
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
        can_type = bool(legacy_document_tracks(scene,duration,fps))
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
