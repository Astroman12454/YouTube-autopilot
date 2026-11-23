"""No-credit historical reconstruction checks before rendering or publishing.

Scope: source-backed past events depicted with procedural sets, communications
and maps. This checks representational errors, not the truth of hypotheses.

- A historically NONEXISTENT address must never become a verified map pin.
- Modern gear cannot silently appear in a period scene.
- Consecutive reconstruction shots with one camera gesture are flagged.
- A verified spatial clue should have an explanatory option, not invented GPS.
- No render, voice call, external request, workflow dispatch or publication.
"""
from __future__ import annotations

from collections import Counter
import re

from .evidence_narrative_design import source_says_street_nonexistent

ANACHRONISTIC_PROPS_BEFORE_1950 = frozenset({
    "smartphone", "mobile_phone", "cell_phone", "laptop", "tablet",
    "flat_screen", "flatscreen", "digital_clock", "security_camera",
    "cctv_camera", "cctv", "computer_monitor", "desktop_computer",
    "usb_drive", "lcd_monitor",
})
# 1935 design; not a generic 1930s British telephone booth.
K6_TELEPHONE_KIOSKS = frozenset({"k6_red_telephone_kiosk", "k6_phone_box"})
# General illustrative geometry is K1-era, introduced in 1921, NOT an
# authentic claim about the exact kiosk present in a particular case.
INTRODUCED_YEAR = {"early_public_call_box": 1921}
DISTANCE_CLUE = re.compile(
    r"\b\d[\d,]*(?:\.\d+)?\s*(?:yards?|metres?|meters?|miles?|kilometres?|kilometers?)\b",
    re.I,
)


def _issue(code: str, sid: str, detail: str, fix: str) -> dict:
    return {"code": code, "scene_id": sid, "detail": detail, "fix": fix}


def _year(sb: dict) -> int | None:
    event_date = str((sb.get("case") or {}).get("event_date") or "")
    m = re.match(r"^(\d{4})", event_date)
    return int(m[1]) if m else None


def _verified_claims(sb: dict) -> list[dict]:
    source_ids = {s.get("source_id") for s in sb.get("sources") or []
                  if isinstance(s, dict)
                  and str(s.get("url") or "").startswith("https://")}
    return [c for c in sb.get("claims") or []
            if isinstance(c, dict)
            and c.get("status") == "verified_fact"
            and any(s in source_ids for s in c.get("source_ids") or [])]


def _nonexistent_streets(sb: dict) -> set[str]:
    names = set()
    for claim in _verified_claims(sb):
        text = str(claim.get("text") or "").strip()
        if not source_says_street_nonexistent(text):
            continue
        # Narrow extraction; no speculative missing addresses from prose.
        match = re.search(r"\b(?:there was no|no such)\s+(.+?)(?:\s+in\s+[^.]+|[.]|$)",
                          text, re.I)
        if match:
            name = match.group(1).strip(" ,.-").lower()
            if 7 <= len(name) <= 70 and re.search(
                    r"\b(street|road|gardens|avenue|lane|drive)\b", name):
                names.add(name)
    return names


def _scene_props(scene: dict) -> set[str]:
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    result = set()
    for item in spec.get("items") or []:
        if isinstance(item, dict) and isinstance(item.get("type"), str):
            result.add(item["type"].lower())
    for obj in st.get("props") or []:
        if isinstance(obj, str):
            result.add(obj.lower())
    return result


def _is_period_scene(scene: dict) -> bool:
    st = scene.get("staging") or {}
    env = scene.get("environment") or {}
    context = str(st.get("period_context") or env.get("period_context") or "").lower()
    return (scene.get("shot_type") == "reconstruction_3d"
            and context not in {"present", "modern", "retrospective"})


def audit(sb: dict) -> dict:
    """Pure historical media assessment; return actionable blocks and reviews."""
    year = _year(sb)
    blocks: list[dict] = []
    reviews: list[dict] = []
    if year is None or year >= 2000:
        return {"version": 1, "period_year": year, "blocking": blocks,
                "review": reviews, "ready_for_history": True}

    false_places = _nonexistent_streets(sb)
    reconstruction_cameras: list[tuple[str, str]] = []
    for scene in sb.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        sid = str(scene.get("scene_id") or "?")
        shot = scene.get("shot_type")
        st = scene.get("staging") or {}
        if _is_period_scene(scene):
            props = _scene_props(scene)
            forbidden = props & ANACHRONISTIC_PROPS_BEFORE_1950 if year < 1950 else set()
            if year < 1935:
                forbidden |= props & K6_TELEPHONE_KIOSKS
            forbidden |= {p for p in props if p in INTRODUCED_YEAR
                          and year < INTRODUCED_YEAR[p]}
            if forbidden:
                blocks.append(_issue(
                    "HISTORY_ANACHRONISM", sid,
                    f"Period scene {year} includes later-period props: {', '.join(sorted(forbidden))}.",
                    "Replace only with era-valid geometry or label scene as a verified modern retrospective."))
            movement = str((scene.get("camera") or {}).get("movement")
                           or st.get("camera") or "").lower().strip()
            if movement:
                reconstruction_cameras.append((sid, movement))
        if shot in ("map", "evidence_board"):
            # Modern diagrams may depict an actual street, but never pin an
            # explicitly nonexistent destination as a factual place.
            data = scene.get("narrative_evidence") or {}
            board = scene.get("board") or {}
            names = [str((n.get("meta") or {}).get("place_label") or "")
                     for n in data.get("nodes") or []
                     if isinstance(n, dict) and n.get("kind") == "place"
                     and (n.get("meta") or {}).get("location_approved") is True]
            names += [str(p.get("label") or p.get("name") or "")
                      for p in board.get("points") or [] if isinstance(p, dict)]
            for place in names:
                place_normal = " ".join(place.lower().split())
                if any(phantom in place_normal for phantom in false_places):
                    blocks.append(_issue(
                        "HISTORY_NONEXISTENT_PIN", sid,
                        f"Nonexistent sourced address shown as a real location: {place}.",
                        "Use an attributed nonexistence document/graphic, not a real map pin or fabricated route."))
    if len(reconstruction_cameras) >= 3:
        modes = Counter(mode for _, mode in reconstruction_cameras)
        most_common, repetitions = modes.most_common(1)[0]
        if repetitions >= 3 and repetitions == len(reconstruction_cameras):
            reviews.append(_issue(
                "HISTORY_CAMERA_VARIETY", reconstruction_cameras[-1][0],
                f"All {repetitions} physical scenes use '{most_common}' camera movement.",
                "Use grounded wide/detail/side coverage of existing props, never invent new evidence."))
    if any(DISTANCE_CLUE.search(str(c.get("text") or "")) for c in _verified_claims(sb)):
        if not any(
            sc.get("shot_type") == "map" or
            (sc.get("narrative_evidence") or {}).get("preferred_module") in {
                "map_route", "layout_explain"}
            for sc in sb.get("scenes") or [] if isinstance(sc, dict)
        ):
            reviews.append(_issue(
                "HISTORY_DISTANCE_EXPLANATION", "episode",
                "The source-backed investigation contains a distance but lacks a spatial explanation.",
                "Use a not-to-scale measured-distance comparison only if both endpoints and "
                "the distance are independently sourced; do not draw an actual offender route."))
    return {"version": 1, "period_year": year,
            "nonexistent_places": sorted(false_places), "blocking": blocks,
            "review": reviews, "ready_for_history": not blocks}
