"""ORYNAX speech-led, information-aware variable shot duration (no rendering).

Six seconds is not a cut rule. Narration establishes the absolute minimum;
legible on-screen sourced facts may require a longer shot. A simple atmospheric
shot should never be padded just to reach a round number.

Only the procedural provider with flexible_durations uses these real-valued
choices. Fixed-duration cloud providers keep their own capabilities and costs.
Does not synthesize audio, render frames, or authorize publication.
"""
from __future__ import annotations

from dataclasses import dataclass
import math
import re

MIN_SHOT_S = 2.2
MAX_SHOT_S = 15.0  # Matches the storyboard schema; not a six-second limit.
LEAD_S = 0.12
TAIL_S = 0.30
BETWEEN_SEGMENTS_S = 0.15
READING_WPS = 2.85
MAX_SINGLE_FACT_S = 3.2
OVERVIEW_HOLD_S = 1.45

# Physical choreography needs enough screen time to finish at natural speed.
COORDINATED_ACTION_SECONDS = {
    "actor_exchange": 1.8, "actor_meet": 2.4, "actor_handshake": 1.8,
    "actor_contact_reaction": 1.8, "actor_enter_vehicle": 2.8,
    "actor_exit_vehicle": 2.8,
}


def action_time_floor(scene: dict, spoken_s: float, narration: str, *, fiction_approved: bool = False) -> float:
    visual = (scene.get("staging") or {}).get("visual_action") or {}
    seconds = COORDINATED_ACTION_SECONDS.get(visual.get("type"))
    if not seconds or not (visual.get("source_checked") or fiction_approved):
        return 0.0
    tokens = re.findall(r"[a-z0-9]+", narration.lower())
    trigger = re.findall(r"[a-z0-9]+", str(visual.get("trigger") or "").lower())
    if not tokens or not trigger:
        return seconds + LEAD_S + TAIL_S
    index = next((i for i in range(len(tokens)-len(trigger)+1)
                  if tokens[i:i+len(trigger)] == trigger), None)
    offset = spoken_s * index / len(tokens) if index is not None else 0.0
    return LEAD_S + offset + seconds + TAIL_S


@dataclass(frozen=True)
class ShotPace:
    scene_id: str
    duration_s: float
    spoken_s: float
    narration_floor_s: float
    reading_floor_s: float
    author_floor_s: float
    extra_reading_hold_s: float
    reason: str

    def to_dict(self) -> dict:
        return {
            "scene_id": self.scene_id,
            "duration_s": self.duration_s,
            "spoken_s": self.spoken_s,
            "narration_floor_s": self.narration_floor_s,
            "reading_floor_s": self.reading_floor_s,
            "author_floor_s": self.author_floor_s,
            "extra_reading_hold_s": self.extra_reading_hold_s,
            "reason": self.reason,
        }


def _words(text: object) -> int:
    return len(re.findall(r"[A-Za-z0-9]+(?:'[A-Za-z]+)?", str(text or "")))


def _duration_for_fact(text: object) -> float:
    # A short date still needs >1s; a 15-word source-backed fact takes longer.
    return max(1.02, min(MAX_SINGLE_FACT_S, _words(text) / READING_WPS))


def _claim_texts(sb: dict, scene: dict) -> list[str]:
    """Use the same source-backed texts as the evidence compiler, NOT arbitrary
    dramatic labels or unsigned links supplied by an authoring model.
    """
    compiled = (scene.get("board") or {}).get("narrative_v2") or {}
    if compiled.get("version") == 2 and compiled.get("nodes"):
        return [str(n["label"]) for n in compiled["nodes"]
                if isinstance(n, dict) and isinstance(n.get("label"), str)]
    authored = scene.get("narrative_evidence") or {}
    source_ids = {s.get("source_id") for s in sb.get("sources") or []
                  if isinstance(s, dict)
                  and str(s.get("url") or "").startswith("https://")}
    facts = {c.get("claim_id") or c.get("id"): c
             for c in sb.get("claims") or [] if isinstance(c, dict)
             and c.get("status") == "verified_fact"
             and set(c.get("source_ids") or []) & source_ids}
    return [str(facts[n["claim_id"]].get("text") or "")
            for n in authored.get("nodes") or [] if isinstance(n, dict)
            and n.get("claim_id") in facts]


def _legacy_texts(scene: dict) -> list[str]:
    board = scene.get("board") or {}
    shot = scene.get("shot_type")
    if shot == "document":
        return [str(x) for x in board.get("lines") or [] if x]
    if shot == "timeline":
        return [str(x.get("date") or "") + " " + str(x.get("text") or "")
                for x in board.get("events") or [] if isinstance(x, dict)]
    if shot == "evidence_board":
        return [str(x.get("text") or "")
                for x in board.get("items") or []
                if isinstance(x, dict) and x.get("text")]
    if shot == "map":
        return [str(x.get("label") or x.get("name") or "")
                for x in board.get("points") or [] if isinstance(x, dict)]
    return []


def reading_floor(sb: dict, scene: dict) -> float:
    """Estimate a scene's minimum *visual* comprehension time, no audio calls.

    These are conservative phone-display heuristics, not empirical retention
    claims. They never overwrite claims or require fixed durations per type.
    """
    shot = str(scene.get("shot_type") or "")
    authored = scene.get("narrative_evidence") or {}
    module = (scene.get("board") or {}).get("narrative_v2", {}).get("module") or authored.get("preferred_module")
    texts = _claim_texts(sb, scene) if authored or (scene.get("board") or {}).get("narrative_v2") else []
    if not texts:
        texts = _legacy_texts(scene)
    if not texts:
        return 0.0

    # Timeline: sequential events + space to re-read the full chronology.
    if module == "timeline_build" or shot == "timeline":
        return round(0.42 + sum(_duration_for_fact(t) for t in texts[:4])
                     + OVERVIEW_HOLD_S, 2)
    # Document: type each visible glyph and retain the completed text.
    if module == "document_reveal":
        glyphs=sum(not ch.isspace() for ch in texts[0][:95])
        return round(max(.64+_duration_for_fact(texts[0])+1.35,
                         .5+glyphs/30+.85+2/30),2)
    if shot == "document":
        return round(0.64 + sum(_duration_for_fact(t) for t in texts[:3])
                     + 1.35, 2)
    # Calls, comparisons and evidence: meaningful label stays on screen.
    if module in {"call_trace", "contradiction_compare", "real_connection_board",
                  "unsolved_questions", "media_escalation", "layout_explain",
                  "object_reveal", "map_route"} or shot in {"evidence_board", "map"}:
        return round(0.45 + sum(_duration_for_fact(t) for t in texts[:4])
                     + 1.15, 2)
    return 0.0


def choose_shot_pace(sb: dict, scene: dict, speech_durations_s: list[float],
                     *, cue_floor_s: float = 0.0) -> ShotPace:
    """Make an individual shot 3, 5, 7.5, 9s... when the content warrants it.

    The scene's previous duration_s is only a planning placeholder in
    audio_led mode. A deliberate min_readable_s can be used for a real
    informational focus, but can't shorten narration or force a fixed cut.
    """
    if any(not math.isfinite(float(x)) or float(x) < 0 for x in speech_durations_s):
        raise ValueError("Invalid speech segment duration")
    speech = sum(float(x) for x in speech_durations_s)
    if speech_durations_s:
        speech += BETWEEN_SEGMENTS_S * (len(speech_durations_s) - 1)
    narration_floor = (max(MIN_SHOT_S, speech + LEAD_S + TAIL_S)
                       if speech_durations_s else max(MIN_SHOT_S, float(scene.get("duration_s") or MIN_SHOT_S)))
    narration = " ".join(str(seg.get("text") or "") for seg in
                         (sb.get("narration") or {}).get("segments") or []
                         if seg.get("scene_id") == scene.get("scene_id"))
    from .fictional_simulation import action_approved
    motion_floor = action_time_floor(scene, speech, narration, fiction_approved=action_approved(sb,scene))
    reading = max(reading_floor(sb, scene), cue_floor_s, motion_floor)
    pace = scene.get("pacing") or {}
    authored = float(pace.get("min_readable_s") or 0.0)
    if authored and not 2 <= authored <= MAX_SHOT_S:
        raise ValueError(f"{scene.get('scene_id')}: min_readable_s must be 2–15")
    if authored and not reading and not pace.get("purpose"):
        raise ValueError(f"{scene.get('scene_id')}: long shot needs explicit pacing.purpose")
    target = max(narration_floor, reading, authored)
    if target > MAX_SHOT_S + 1e-7:
        raise ValueError(
            f"SHOT_DURATION_EXCEEDS_LIMIT: {scene.get('scene_id')} needs "
            f"{target:.2f}s (> {MAX_SHOT_S:.0f}s); split or edit, never truncate speech/evidence")
    # Never round DOWN below actual verified narration or visual reading need.
    chosen = math.ceil(target * 100 - 1e-9) / 100
    if authored >= target - 0.005 and authored > narration_floor + .01:
        reason = "editorial_visual_hold"
    elif reading > narration_floor + .01:
        reason = "source_readability"
    elif not speech_durations_s:
        reason = "silent_authored_duration"
    else:
        reason = "narration"
    return ShotPace(
        scene_id=str(scene.get("scene_id") or "?"), duration_s=chosen,
        spoken_s=round(speech, 2), narration_floor_s=round(narration_floor, 2),
        reading_floor_s=round(reading, 2), author_floor_s=round(authored, 2),
        extra_reading_hold_s=round(max(0.0, chosen - narration_floor), 2),
        reason=reason,
    )
